/* Regression flows for real user input in the native arcade games. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { observerFixture } = require("./observer-fixture.cjs");
const snapshot = (page) => page.evaluate(() => officeArcade.snapshot());
async function openGame(page, game) {
  await page.evaluate(() => officeArcade.open());
  await page.locator(`#arcade-game-${game}`).click();
}

test("Breakout stays paused when movement keys are pressed", async () => {
  await observerFixture({}, async ({ page }) => {
    await openGame(page, "breakout");
    await page.locator("#arcade-start").click();
    await page.locator("#arcade-pause").click();
    const before = await snapshot(page);
    await page.locator("#arcade-canvas").press("ArrowRight");
    assert.equal((await snapshot(page)).paused, true);
    assert.deepEqual((await snapshot(page)).breakout, before.breakout);
    await page.locator("#arcade-pause").click();
    assert.equal((await snapshot(page)).paused, false);
  });
});

test("Snake retains an accepted keyboard turn when focus moves to its direction pad", async () => {
  await observerFixture({}, async ({ page }) => {
    await openGame(page, "snake");
    await page.locator("#arcade-start").click();
    // Both inputs occur before one movement tick. The second turn is rejected,
    // not allowed to erase the already accepted first turn on canvas blur.
    await page.evaluate(() => {
      document
        .getElementById("arcade-canvas")
        .dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }),
        );
      const left = document.querySelector('[data-snake-turn="left"]');
      left.focus();
      left.click();
    });
    await page.waitForFunction(() => {
      const head = officeArcade.snapshot().snake.body[0];
      return head.x !== 12 || head.y !== 9;
    });
    assert.deepEqual((await snapshot(page)).snake.body[0], { x: 12, y: 8 });
  });
});

test("Breakout ignores right clicks but left clicks still position its paddle", async () => {
  await observerFixture({}, async ({ page }) => {
    await openGame(page, "breakout");
    await page.locator("#arcade-start").click();
    const playfield = page.locator("#arcade-canvas");
    const before = (await snapshot(page)).breakout.paddleX;
    await playfield.click({ button: "right", position: { x: 20, y: 20 } });
    assert.equal((await snapshot(page)).breakout.paddleX, before);
    await playfield.click({ position: { x: 20, y: 20 } });
    assert.ok((await snapshot(page)).breakout.paddleX < before);
  });
});

test("Snake keeps the first finger's swipe when another finger touches the canvas", async () => {
  await observerFixture({}, async ({ page }) => {
    // Install before reloading so all page timers use the same clock.
    // Independent host/browser wall clocks can make pauseAt(new Date()) go backwards.
    await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
    await page.reload();
    await page.waitForFunction(
      () => initialized && settingsReady && officeScene.sprites.petbed,
    );
    await openGame(page, "snake");
    await page.clock.pauseAt(new Date("2026-01-01T01:00:00Z"));
    await page.locator("#arcade-start").click();
    const box = await page.locator("#arcade-canvas").boundingBox();
    const cdp = await page.context().newCDPSession(page);
    try {
      await cdp.send("Emulation.setTouchEmulationEnabled", {
        enabled: true,
        maxTouchPoints: 5,
      });
      const first = { id: 1, x: box.x + 100, y: box.y + 150 };
      const second = { id: 2, x: box.x + 180, y: box.y + 150 };
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [first],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [first, second],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ ...first, y: first.y - 80 }, second],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [second],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await page.clock.runFor(500);
      assert.deepEqual((await snapshot(page)).snake.body[0], { x: 12, y: 8 });
    } finally {
      await cdp.detach();
    }
  });
});
