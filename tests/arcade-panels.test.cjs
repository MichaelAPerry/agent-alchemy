const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { observerFixture } = require("./observer-fixture.cjs");
const tool = (n) => ({
  event: "tool_start",
  session_id: "p" + n,
  platform: "opencode",
  tool_name: "Read",
});

test("the Atlas bundle matches its notice", () => {
  const dir = path.join(__dirname, "../web/arcade/atlas");
  const hash = createHash("sha256")
    .update(fs.readFileSync(path.join(dir, "atlas.js")))
    .digest("hex");
  assert.ok(
    fs
      .readFileSync(path.join(dir, "UPSTREAM-NOTICE.md"), "utf8")
      .includes(hash),
  );
});

test("the Atlas plays in a frame that cannot reach the dashboard, and keeps its progress", async () => {
  await observerFixture({ oakFinish: false }, async ({ page, state }) => {
    const before = (await state()).progress;
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    const open = async () => {
      // Opening an open panel closes it, so only the first visit opens it.
      if (!(await page.evaluate(() => officeArcade.snapshot().sheetOpen)))
        await page.evaluate(() => officeArcade.open());
      await page.click("#arcade-game-atlas");
      const frame = page.locator("#arcade-atlas-frame");
      assert.equal(await frame.getAttribute("sandbox"), "allow-scripts");
      await frame.contentFrame().locator("#root button").first().waitFor();
      if (process.env.SHOT)
        await page.screenshot({ path: process.env.SHOT + "/atlas.png" });
      return page.frames().find((f) => f.url().includes("/arcade/atlas/"));
    };
    const frame = await open();
    const reach = await frame.evaluate(async () => {
      const result = {};
      try {
        parent.document.title;
        result.dom = "reached";
      } catch {
        result.dom = "blocked";
      }
      try {
        await fetch("/state");
        result.state = "reached";
      } catch {
        result.state = "blocked";
      }
      try {
        parent.localStorage.length;
        result.storage = "reached";
      } catch {
        result.storage = "blocked";
      }
      localStorage.setItem("probe", "kept");
      return result;
    });
    assert.deepEqual(reach, {
      dom: "blocked",
      state: "blocked",
      storage: "blocked",
    });
    await page.waitForFunction(() =>
      Object.entries(localStorage).some(
        ([k, v]) => k.endsWith(":arcade:atlas") && v.includes("probe"),
      ),
    );
    await page.click("#arcade-exit");
    assert.equal(await page.locator("#arcade-atlas-frame").count(), 0);
    const again = await open();
    assert.equal(
      await again.evaluate(() => localStorage.getItem("probe")),
      "kept",
    );
    // Forged saves from this page or an unrelated frame are ignored.
    await page.evaluate(() =>
      postMessage(
        {
          channel: "agent-alchemy-atlas",
          type: "set",
          key: "forged",
          value: "1",
        },
        "*",
      ),
    );
    await page.waitForTimeout(200);
    assert.equal(
      await page.evaluate(() =>
        JSON.stringify(localStorage).includes("forged"),
      ),
      false,
    );
    // Oversized saves are refused and leave the last good one.
    await again.evaluate(() =>
      localStorage.setItem("probe", "x".repeat(1 << 21)),
    );
    await page.waitForTimeout(200);
    assert.equal(
      await page.evaluate(() => JSON.stringify(localStorage).includes("kept")),
      true,
    );
    const base = new URL(page.url()).origin;
    assert.ok(
      requests.every(
        (url) =>
          url.startsWith(base) ||
          url.startsWith("data:") ||
          url.startsWith("blob:"),
      ),
      requests.join(),
    );
    assert.deepEqual((await state()).progress, before);
  });
});

test("The Descent uses only bound spirits, saves between visits and changes nothing", async () => {
  await observerFixture(
    { events: [tool(1), tool(2)], oakFinish: false },
    async ({ page, state }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      const before = (await state()).progress;
      const bound = before.spirits.filter((s) => s.count).map((s) => s.name);
      await page.evaluate(() => {
        let real;
        Object.defineProperty(window, "OfficeDescentModel", {
          configurable: true,
          get: () => real,
          set(model) {
            real = {
              ...model,
              create: (o) => (window.__run = model.create(o)),
            };
          },
        });
      });
      await page.evaluate(() => officeArcade.open());
      await page.click("#arcade-game-descent");
      await page.waitForFunction(() => window.__run);
      assert.equal(await page.locator("#arcade-descent-canvas").count(), 1);
      const text = await page.locator("#arcade-panel-stage").innerText();
      for (const s of before.spirits.filter((s) => !s.count))
        assert.ok(!text.includes(s.name), s.name);
      const saved = await page.evaluate(() => window.__run.serialize());
      for (const name of JSON.parse(JSON.parse(saved).payload)
        .enemies.map((e) => e.name)
        .filter(Boolean))
        assert.ok(bound.includes(name), name);
      const turn = () => page.evaluate(() => window.__run.view().turn);
      await page.locator("#arcade-descent-canvas").press(".");
      await page.locator("#arcade-descent-canvas").press(".");
      assert.equal(await turn(), 2);
      await page.click("#arcade-pause");
      await page.locator("#arcade-descent-canvas").press(".");
      assert.equal(await turn(), 2, "paused");
      await page.click("#arcade-pause");
      await page.locator("#arcade-descent-canvas").press(".");
      assert.equal(await turn(), 3);
      await page.click("#arcade-exit");
      await page.click("#arcade-game-descent");
      await page.waitForTimeout(400);
      assert.equal(await turn(), 3, "resumed the saved run");
      await page.click("#arcade-restart");
      await page.waitForTimeout(400);
      assert.equal(await turn(), 0, "Restart begins a new run");
      // A tap lands on the tile under it, through the following view.
      for (let tries = 0; tries < 4; tries++) {
        const before = await page.evaluate(() => {
          const v = window.__run.view();
          const open = [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].find(([x, y]) => {
            const t = v.player + x + y * v.width;
            return v.tiles[t] === "." && !v.enemies.some((e) => e.tile === t);
          });
          return {
            player: v.player,
            target: v.player + open[0] + open[1] * v.width,
          };
        });
        const point = await page.evaluate((tile) => {
          const c = document.getElementById("arcade-descent-canvas");
          const m = c.getContext("2d").getTransform(),
            b = c.getBoundingClientRect();
          const p = m.transformPoint({
            x: ((tile % 40) + 0.5) * 12,
            y: (Math.floor(tile / 40) + 0.5) * 15,
          });
          return {
            x: b.x + (p.x * b.width) / c.width,
            y: b.y + (p.y * b.height) / c.height,
          };
        }, before.target);
        await page.mouse.click(point.x, point.y);
        assert.equal(
          await page.evaluate(() => window.__run.view().player),
          before.target,
        );
      }
      for (const button of await page
        .locator("#arcade-panel-stage button:visible")
        .all()) {
        const box = await button.boundingBox();
        assert.ok(box.width >= 44 && box.height >= 44);
      }
      await page.setViewportSize({ width: 390, height: 844 });
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (process.env.SHOT) {
        await page.screenshot({
          path: process.env.SHOT + "/descent-phone.png",
        });
        await page.setViewportSize({ width: 1280, height: 1000 });
        await page.evaluate(async () => {
          OfficeArcadePanels.hide();
          progress.spirits = progress.spirits.map((s) => ({ ...s, count: 1 }));
          for (let i = 0; i < 40; i++) {
            await OfficeArcadePanels.show("descent", true);
            if (window.__run.view().enemies.some((e) => e.sprite !== undefined))
              break;
          }
          await new Promise((done) => setTimeout(done, 500));
        });
        await page.screenshot({ path: process.env.SHOT + "/descent-desk.png" });
      }
      assert.deepEqual((await state()).progress, before);
      assert.deepEqual(errors, []);
    },
  );
});
