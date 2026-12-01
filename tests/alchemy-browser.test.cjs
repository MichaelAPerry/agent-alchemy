const { test } = require("node:test");
const assert = require("node:assert/strict");
const { observerFixture } = require("./observer-fixture.cjs");

/* The alchemy finish is the product default, so these tests intentionally do
 * not seed the legacy oak preferences. */
const events = Array.from({ length: 6 }, (_, i) => ({
  event: "session_start",
  session_id: "alchemy-" + i,
  platform: i % 2 ? "opencode" : "claude",
  title: "Alchemy review " + i,
}));
const settings = { decorations: true, show_pets: false };

async function closePanel(page) {
  const panel = page.locator(".sheet:not([hidden])");
  if (await panel.count())
    await panel
      .getByRole("button", { name: "Close panel", exact: true })
      .click();
  await page.waitForFunction(() => opened === null);
}

async function clickProp(page, kind) {
  await closePanel(page);
  await page.waitForFunction(
    (kind) => officeScene.propHits.some((hit) => hit.kind === kind),
    kind,
  );
  const point = await page.evaluate((kind) => {
    const inside = (box, point) =>
        point.x >= box.x &&
        point.x <= box.x + box.w &&
        point.y >= box.y &&
        point.y <= box.y + box.h,
      hit = officeScene.propHits.findLast((item) => item.kind === kind),
      transform = officeScene.transform,
      rect = document.querySelector("#c").getBoundingClientRect();
    if (!hit) return null;
    // Agent labels paint over props. Use a visible part of the prop instead of
    // its centre when a nearby seat label covers the middle.
    for (let y = hit.y + 2; y <= hit.y + hit.h - 2; y += 2)
      for (let x = hit.x + 2; x <= hit.x + hit.w - 2; x += 2) {
        const world = { x, y },
          screen = {
            x: transform.ox + x * transform.scale,
            y: transform.oy + y * transform.scale,
          };
        if (
          officeScene.labelBoxes?.some((box) => inside(box, screen)) ||
          officeScene.actorHits?.some((box) => inside(box, world)) ||
          officeScene.hitBoxes.some((box) => inside(box, world)) ||
          officeScene.petHits.some((box) => inside(box, world))
        )
          continue;
        const client = { x: rect.left + screen.x, y: rect.top + screen.y };
        if (document.elementFromPoint(client.x, client.y)?.id !== "c") continue;
        return client;
      }
    return null;
  }, kind);
  assert.ok(point, `${kind} has a reachable interaction target`);
  await page.mouse.click(point.x, point.y);
}

test("the alchemy grid seats agents around its summoning circle", async () => {
  await observerFixture(
    { events, settings, oakFinish: false },
    async ({ page }) => {
      await page.waitForFunction(
        () => initialized && officeScene.grid?.circle,
      );
      const geometry = await page.evaluate(() => {
        const { circle, seats } = officeScene.grid;
        return {
          circle: { ...circle },
          seats: seats.map(({ a, x, y }) => ({
            id: a.id,
            x: x + 20,
            y: y + 13,
          })),
        };
      });
      assert.ok(
        geometry.circle,
        "the alchemy grid exposes its summoning circle",
      );
      assert.ok(geometry.seats.length >= 6, JSON.stringify(geometry));
      const { x, y, radius } = geometry.circle;
      for (const seat of geometry.seats) {
        const distance = Math.hypot(seat.x - x, seat.y - y);
        assert.ok(
          distance > radius,
          `seat ${seat.id} sits outside the circle (${distance} <= ${radius})`,
        );
      }
      assert.ok(
        geometry.seats.some((seat) => seat.x < x),
        "a seat sits left of the circle",
      );
      assert.ok(
        geometry.seats.some((seat) => seat.x > x),
        "a seat sits right of the circle",
      );
      assert.ok(
        geometry.seats.some((seat) => seat.y < y),
        "a seat sits above the circle",
      );
      assert.ok(
        geometry.seats.some((seat) => seat.y > y),
        "a seat sits below the circle",
      );
    },
  );
});

test("resolved furniture stays clear of the alchemy fixtures", async () => {
  await observerFixture(
    { events, settings, oakFinish: false },
    async ({ page }) => {
      await page.waitForFunction(
        () => initialized && officeScene.grid?.circle,
      );
      const count = await page.evaluate(async () => {
        const room = officeScene.grid,
          fixtures = OfficeRitual.fixtures(room),
          kinds = [
            "sofa",
            "coffee",
            "whiteboard",
            "arcade",
            "recordplayer",
            "terrarium",
          ],
          furniture = kinds.map((kind, i) => {
            const fixture = fixtures[i % fixtures.length],
              [, height] = PROP_SIZES[kind];
            return {
              kind,
              x: (fixture.x + fixture.w / 2) / room.w,
              y: (fixture.y + height) / room.h,
            };
          });
        await saveSettings({ furniture });
        return furniture.length;
      });
      await page.waitForFunction(
        (count) =>
          pendingSaves === 0 &&
          (officeScene.resolvedFurniture?.length || 0) >= count,
        count,
      );
      const result = await page.evaluate(() => {
        const overlaps = (a, b) =>
          a.x < b.x + b.w &&
          a.x + a.w > b.x &&
          a.y < b.y + b.h &&
          a.y + a.h > b.y;
        const fixtures = OfficeRitual.fixtures(officeScene.grid),
          props = (officeScene.resolvedFurniture || []).filter(
            (item) => item.bounds,
          ),
          clashes = [];
        for (const prop of props)
          for (const fixture of fixtures)
            if (overlaps(prop.bounds, fixture))
              clashes.push({
                kind: prop.kind,
                bounds: prop.bounds,
                fixture,
              });
        return { fixtures: fixtures.length, props: props.length, clashes };
      });
      assert.ok(result.fixtures > 0, "the alchemy room has fixtures");
      assert.ok(result.props > 0, "the saved furniture was resolved");
      assert.deepEqual(result.clashes, []);
    },
  );
});

test("the alchemy heading restores the studio name when oak is selected", async () => {
  await observerFixture(
    { events, settings, oakFinish: false },
    async ({ page }) => {
      await page.waitForFunction(
        () =>
          initialized &&
          document.documentElement.dataset.roomFinish === "alchemy",
      );
      assert.equal(
        await page.textContent("#room-name"),
        "The Summoning Chamber",
      );
      await page.click("#settingsbtn");
      await page.selectOption("#studio-room-finish", "oak");
      await page.waitForFunction(
        () => document.documentElement.dataset.roomFinish === "oak",
      );
      assert.equal(await page.textContent("#room-name"), "The studio");
    },
  );
});

test("the jukebox prop opens the spirit collection under alchemy and the jukebox under oak", async () => {
  await observerFixture(
    { events, settings, oakFinish: false },
    async ({ page }) => {
      await page.waitForFunction(
        () =>
          initialized &&
          officeScene.roomFinish === "alchemy" &&
          officeScene.propHits.some((hit) => hit.kind === "jukebox"),
      );
      await clickProp(page, "jukebox");
      assert.equal(await page.evaluate(() => opened), "sheet-unlocks");
      await closePanel(page);
      await page.click("#settingsbtn");
      await page.selectOption("#studio-room-finish", "oak");
      await page.waitForFunction(
        () =>
          officeScene.roomFinish === "oak" &&
          officeScene.propHits.some((hit) => hit.kind === "jukebox"),
      );
      await clickProp(page, "jukebox");
      assert.equal(await page.evaluate(() => opened), "sheet-jukebox");
    },
  );
});
