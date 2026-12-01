const { test } = require("node:test");
const assert = require("node:assert/strict");
const { observerFixture } = require("./observer-fixture.cjs");

const tool = (n) => ({
  event: "tool_start",
  session_id: "bestiary-" + n,
  platform: "opencode",
  tool_name: "Read<b>" + n,
});

test("the Bestiary opens, tracks a live binding and keeps the viewer's place", async () => {
  await observerFixture(
    { events: [1, 2, 3].map(tool), oakFinish: false },
    async ({ page, publish, state }) => {
      const before = (await state()).progress;
      assert.equal(before.spirit_log.length, 3);
      assert.ok(!JSON.stringify(before).includes("bestiary-1"));
      await page.evaluate(() => openSheet("sheet-bestiary"));
      assert.equal(await page.locator(".bestiary-card").count(), 164);
      const missing = page.locator(".bestiary-card.missing").first();
      assert.equal(await missing.locator("h3").textContent(), "???");
      assert.match(await missing.textContent(), /Not yet bound/);
      assert.equal(await page.locator("#bestiary-log li").count(), 3);
      assert.equal(await page.locator("#bestiary-log b").count(), 0);

      await page.click('[data-bestiary-filter="found"]');
      const found = await page.locator(".bestiary-card").count();
      assert.equal(found, before.spirits.filter((s) => s.count).length);
      await page.click('[data-bestiary-filter="all"]');
      await page.evaluate(() => {
        document.getElementById("sheet-bestiary").scrollTop = 600;
        document
          .getElementById("bestiary-search")
          .focus({ preventScroll: true });
      });
      // The log above may grow, so compare what the viewer sees, not scrollTop.
      const anchor = await page.evaluate(() => {
        const top = document
          .getElementById("sheet-bestiary")
          .getBoundingClientRect().top;
        const card = [...document.querySelectorAll(".bestiary-card")].find(
          (item) => item.getBoundingClientRect().top >= Math.max(top, 0),
        );
        return card.dataset.spirit;
      });
      const seen = () =>
        page.evaluate(
          (id) => [
            Math.round(
              document
                .querySelector(`[data-spirit="${id}"]`)
                .getBoundingClientRect().top,
            ),
            document.activeElement.id,
          ],
          anchor,
        );
      const placeBefore = await seen();
      publish([tool(4)]);
      await page.waitForFunction(
        () => document.querySelectorAll("#bestiary-log li").length === 4,
      );
      assert.equal(await page.locator(".bestiary-new").count(), 1);
      assert.deepEqual(await seen(), placeBefore);
      if (process.env.SHOT) {
        await page.evaluate(
          () => (document.getElementById("sheet-bestiary").scrollTop = 0),
        );
        await page.screenshot({ path: process.env.SHOT + "/desk.png" });
        await page.setViewportSize({ width: 390, height: 844 });
        await page.screenshot({ path: process.env.SHOT + "/phone.png" });
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await page.setViewportSize({ width: 1440, height: 1000 });
      }
      await page.reload();
      await page.waitForFunction(
        () => initialized && opened === "sheet-bestiary",
      );
    },
  );
});
