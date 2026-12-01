/* Native Breakout model and real-browser arcade lifecycle checks. */
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { chromium } = require("playwright");
const {
  BreakoutGame,
  WIDTH,
  HEIGHT,
  PATTERNS,
} = require("../web/js/arcade.js");

const root = path.resolve(__dirname, ".."),
  baseURL = "http://127.0.0.1:18131",
  screenshots = path.join(root, "reports", "arcade");
let home,
  server,
  serverOutput = "";

before(async () => {
  home = fs.mkdtempSync(path.join(os.tmpdir(), "office-arcade-"));
  fs.mkdirSync(path.join(home, "pixel-office"));
  fs.writeFileSync(path.join(home, "pixel-office", "events.jsonl"), "");
  server = spawn(
    process.env.PYTHON || "python",
    ["run.py", "--port", "18131"],
    {
      cwd: root,
      env: { ...process.env, HERMES_HOME: home, AGENT_OFFICE_DEMO: "1" },
      stdio: ["ignore", "ignore", "pipe"],
    },
  );
  server.stderr.on("data", (chunk) => {
    serverOutput = (serverOutput + chunk.toString()).slice(-4000);
  });
  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      if ((await fetch(baseURL + "/state")).ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error("Arcade test observer did not start: " + serverOutput);
});

after(async () => {
  if (server) {
    const exited = new Promise((resolve) => server.once("exit", resolve));
    server.kill();
    await exited;
  }
  if (home) fs.rmSync(home, { recursive: true, force: true });
});

async function withPage(
  run,
  viewport = { width: 1180, height: 900 },
  pageOptions = {},
  initScript,
) {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--no-sandbox"],
  });
  try {
    const page = await browser.newPage({ viewport, ...pageOptions });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.stack || error.message));
    if (initScript) await page.addInitScript(initScript);
    await page.goto(baseURL);
    await page.waitForFunction(
      () =>
        typeof initialized !== "undefined" &&
        initialized &&
        window.officeArcade,
    );
    await run(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

test("Breakout uses bounded time, loses cleanly and advances every pattern", () => {
  const game = new BreakoutGame(() => 0.25);
  game.start();
  const initial = game.snapshot();
  assert.equal(initial.state, "playing");
  assert.equal(initial.lives, 3);
  assert.ok(initial.remaining > 0);

  const before = game.ball.x;
  game.step(60); // clamped rather than consuming a hidden-tab minute
  assert.ok(Math.abs(game.ball.x - before) < WIDTH / 2);

  game.lives = 1;
  game.ball.y = HEIGHT + 20;
  game.ball.vy = 100;
  game.step(1 / 60);
  assert.equal(game.state, "lost");
  assert.equal(game.lives, 0);

  const winner = new BreakoutGame(() => 0.25);
  winner.start();
  for (let level = 1; level <= PATTERNS.length; level++) {
    winner.bricks.forEach((brick) => {
      brick.hits = 0;
    });
    winner.step(1 / 120);
    if (level < PATTERNS.length) assert.equal(winner.level, level + 1);
  }
  assert.equal(winner.state, "won");
});

test("Breakout starts explicitly, scopes keys and pauses on panel close", () =>
  withPage(async (page) => {
    await page.evaluate(() => officeArcade.open());
    await page.click("#arcade-game-breakout");
    assert.equal(
      (await page.evaluate(() => officeArcade.snapshot())).paused,
      true,
    );
    await page.click("#arcade-start");
    const first = await page.evaluate(() => officeArcade.snapshot());
    await page.waitForTimeout(250);
    const second = await page.evaluate(() => officeArcade.snapshot());
    assert.equal(second.selected, "breakout");
    assert.equal(second.paused, false);
    assert.notDeepEqual(second.breakout.ball, first.breakout.ball);

    const bodyAllowed = await page.evaluate(() =>
      document.body.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "ArrowRight",
          bubbles: true,
          cancelable: true,
        }),
      ),
    );
    assert.equal(bodyAllowed, true, "the arcade does not hijack page arrows");
    const canvasAllowed = await page
      .locator("#arcade-canvas")
      .evaluate((canvas) =>
        canvas.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "ArrowRight",
            bubbles: true,
            cancelable: true,
          }),
        ),
      );
    assert.equal(canvasAllowed, false, "focused game arrows are consumed");

    fs.mkdirSync(screenshots, { recursive: true });
    await page.screenshot({
      path: path.join(screenshots, "breakout-playing.png"),
      fullPage: true,
    });
    await page.locator("#sheet-arcade .close").click();
    await page.waitForFunction(() => officeArcade.snapshot().paused);
    const closed = await page.evaluate(() => officeArcade.snapshot());
    assert.equal(closed.sheetOpen, false);
    assert.equal(closed.frameActive, false);
  }));
