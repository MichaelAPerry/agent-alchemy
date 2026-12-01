const { test } = require("node:test");
const assert = require("node:assert/strict");
const { observerFixture } = require("./observer-fixture.cjs");
const snapshot = (page) => page.evaluate(() => officeArcade.snapshot());

test("closing the arcade stops native games and reopening requires explicit Resume", async () => {
  await observerFixture({}, async ({ page, state }) => {
    const before = await state();
    await page.evaluate(() => officeArcade.open());
    await page.locator("#arcade-game-breakout").click();
    await page.locator("#arcade-start").click();
    assert.equal((await snapshot(page)).frameActive, true);
    await page.locator("#sheet-arcade .close").click();
    await page.waitForFunction(() => !officeArcade.snapshot().sheetOpen);
    assert.equal((await snapshot(page)).paused, true);
    assert.equal((await snapshot(page)).frameActive, false);
    await page.evaluate(() => officeArcade.open());
    assert.equal((await snapshot(page)).paused, true);
    await page.locator("#arcade-pause").click();
    assert.equal((await snapshot(page)).paused, false);

    await page.locator("#arcade-exit").click();
    await page.locator("#arcade-game-snake").click();
    await page.locator("#arcade-start").click();
    await page.locator("#arcade-pause").click();
    await page.locator("#sheet-arcade .close").click();
    await page.waitForFunction(() => !officeArcade.snapshot().sheetOpen);
    await page.evaluate(() => officeArcade.open());
    assert.equal((await snapshot(page)).paused, true);
    assert.equal((await snapshot(page)).selected, "snake");
    assert.equal((await snapshot(page)).frameActive, false);
    await page.locator("#arcade-pause").click();
    assert.equal((await snapshot(page)).paused, false);

    const after = await state();
    assert.deepEqual(after.progress, before.progress);
    assert.deepEqual(after.usage, before.usage);
  });
});

test("a hidden tab stops the selected game without changing it", async () => {
  await observerFixture({}, async ({ page }) => {
    await page.evaluate(() => officeArcade.open());
    await page.locator("#arcade-game-snake").click();
    await page.locator("#arcade-start").click();
    assert.equal((await snapshot(page)).frameActive, true);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => true,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    assert.equal((await snapshot(page)).paused, true);
    assert.equal((await snapshot(page)).selected, "snake");
    assert.equal((await snapshot(page)).frameActive, false);
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", {
        configurable: true,
        get: () => false,
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    assert.equal((await snapshot(page)).paused, true);
    await page.locator("#arcade-pause").click();
    assert.equal((await snapshot(page)).paused, false);
  });
});
