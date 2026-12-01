const { test } = require("node:test");
const assert = require("node:assert/strict");
const { observerFixture } = require("./observer-fixture.cjs");
const tool = (session_id, platform, extra = {}) => ({
  event: "tool_start",
  session_id,
  platform,
  tool_name: "Read",
  ...extra,
});

test("sub-agents wear their master's apprentice and other runtimes get their own adept", async () => {
  await observerFixture(
    {
      events: [
        tool("boss", "claude"),
        {
          event: "subagent_start",
          session_id: "boss",
          child_session_id: "helper",
          parent_session_id: "boss",
          platform: "claude",
        },
        tool("herald", "hermes"),
      ],
      oakFinish: false,
    },
    async ({ page, state }) => {
      await page.waitForFunction(() => OfficeAlchemy.adeptsReady());
      const pick = (agent) =>
        page.evaluate((a) => {
          const f = OfficeAlchemy.figure(a);
          return [f.sheet.src.split("/").pop(), f.column, f.row];
        }, agent);
      const helper = (await state()).agents.find((a) => a.id === "helper");
      assert.equal(helper.kind, "subagent");
      assert.deepEqual(await pick(helper), ["chamber-adepts.png", 0, 1]);
      for (const [i, platform] of [
        "claude",
        "codex",
        "opencode",
        "gemini",
      ].entries()) {
        assert.deepEqual(await pick({ platform, kind: "main" }), [
          "chamber-characters.png",
          i,
          0,
        ]);
        assert.deepEqual(await pick({ platform, kind: "subagent" }), [
          "chamber-adepts.png",
          i,
          1,
        ]);
      }
      assert.deepEqual(await pick({ platform: "hermes" }), [
        "chamber-adepts.png",
        0,
        0,
      ]);
      assert.deepEqual(await pick({ platform: "deepseek" }), [
        "chamber-adepts.png",
        2,
        0,
      ]);
      assert.deepEqual(await pick({ platform: "local" }), [
        "chamber-adepts.png",
        3,
        0,
      ]);
      for (const platform of ["telegram", "constructor", "", undefined])
        assert.deepEqual(await pick({ platform }), [
          "chamber-characters.png",
          3,
          0,
        ]);
      const key = (kind) =>
        page.evaluate(
          (k) => OfficeAlchemy.portraitKey({ platform: "claude", kind: k }),
          kind,
        );
      assert.notEqual(await key("main"), await key("subagent"));
      if (process.env.SHOT) {
        await page.waitForTimeout(1500);
        await page.screenshot({ path: process.env.SHOT + "/adepts.png" });
      }
    },
  );
});

test("a missing second sheet falls back to the first", async () => {
  await observerFixture({ oakFinish: false }, async ({ page }) => {
    await page.route("**/chamber-adepts.png", (route) => route.abort());
    await page.reload();
    await page.waitForFunction(() => OfficeAlchemy.avatarReady());
    const f = await page.evaluate(() => {
      const r = OfficeAlchemy.figure({ platform: "codex", kind: "subagent" });
      return [r.sheet.src.split("/").pop(), r.column, r.row];
    });
    assert.deepEqual(f, ["chamber-characters.png", 1, 0]);
  });
});

test("every Descent ability shows its own icon", async () => {
  await observerFixture({ oakFinish: false }, async ({ page }) => {
    await page.evaluate(() => {
      let real;
      Object.defineProperty(window, "OfficeDescentModel", {
        configurable: true,
        get: () => real,
        set(m) {
          real = {
            ...m,
            create(o) {
              const run = m.create(o);
              const view = run.view;
              run.view = () => ({
                ...view(),
                carried: (window.__show || []).map((ability) => ({
                  name: ability,
                  ability,
                  label: m.LABELS[ability],
                  cooldown: 0,
                  target: null,
                })),
              });
              return run;
            },
          };
        },
      });
    });
    await page.evaluate(() => officeArcade.open());
    await page.click("#arcade-game-descent");
    await page.waitForFunction(() => window.OfficeDescentModel?.LABELS);
    const order = await page.evaluate(() =>
      Object.keys(OfficeDescentModel.LABELS),
    );
    assert.equal(order.length, 14);
    const spots = new Set();
    for (let i = 0; i < order.length; i += 3) {
      await page.evaluate(
        (a) => {
          window.__show = a;
          OfficeArcadePanels.pause();
          OfficeArcadePanels.resume();
        },
        order.slice(i, i + 3),
      );
      await page.waitForSelector("[data-ability]");
      for (const [ability, position] of await page.$$eval(
        "[data-ability]",
        (e) => e.map((x) => [x.dataset.ability, x.style.backgroundPosition]),
      )) {
        assert.equal(
          Math.abs(Number.parseInt(position)),
          order.indexOf(ability) * 24,
        );
        spots.add(position);
      }
      if (process.env.SHOT && i === 0)
        await page.screenshot({ path: process.env.SHOT + "/icons.png" });
    }
    assert.equal(spots.size, 14);
  });
});
