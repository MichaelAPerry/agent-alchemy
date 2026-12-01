const { test } = require("node:test");
const assert = require("node:assert/strict");
const bestiary = require("../web/js/bestiary.js");

const spirits = [
  {
    name: "Ophanim",
    house: "Angelic",
    rare: false,
    sprite: 0,
    count: 2,
    first: 10,
    last: 20,
  },
  {
    name: "Eclipse Wheel",
    house: "Angelic",
    rare: true,
    sprite: 1,
    count: 1,
    first: 30,
    last: 30,
  },
  {
    name: "Paimon",
    house: "Infernal",
    rare: false,
    sprite: 2,
    count: 1,
    first: 40,
    last: 40,
  },
  {
    name: "Ashen Paimon",
    house: "Infernal",
    rare: true,
    sprite: 3,
    count: 0,
    first: null,
    last: null,
  },
];

test("filters cover status, rarity, houses and case-insensitive name search", () => {
  const names = (options) =>
    bestiary.filterSpirits(spirits, options).map((spirit) => spirit.name);
  assert.equal(names({ filter: "all" }).length, 4);
  assert.deepEqual(names({ filter: "found" }), [
    "Ophanim",
    "Eclipse Wheel",
    "Paimon",
  ]);
  assert.deepEqual(names({ filter: "missing" }), ["Ashen Paimon"]);
  assert.deepEqual(names({ filter: "rare" }), [
    "Eclipse Wheel",
    "Ashen Paimon",
  ]);
  assert.deepEqual(names({ filter: "Angelic" }), ["Ophanim", "Eclipse Wheel"]);
  assert.deepEqual(names({ filter: "Infernal" }), ["Paimon", "Ashen Paimon"]);
  assert.deepEqual(names({ query: "  PAIMON " }), ["Paimon"]);
  assert.deepEqual(names({ filter: "missing", query: "ashen" }), []);
  assert.deepEqual(names({ filter: "found", query: "paimon" }), ["Paimon"]);
});

test("counting reports found, missing, per-house and rare totals", () => {
  assert.deepEqual(bestiary.countSpirits(spirits), {
    total: 4,
    found: 3,
    missing: 1,
    rare: { found: 1, total: 2 },
    houses: {
      Angelic: { found: 2, total: 2 },
      Infernal: { found: 1, total: 2 },
    },
  });
  assert.equal(bestiary.countSpirits(undefined).total, 0);
});

test("newly bound detection only marks spirits whose count increased", () => {
  const previous = spirits.map((spirit) => ({ ...spirit }));
  const next = spirits.map((spirit) => ({ ...spirit }));
  next[1].count = 2;
  next[2].count = 2;
  assert.deepEqual(bestiary.newlyBound(previous, next), [1, 2]);
  assert.deepEqual(bestiary.newlyBound(null, next), []);
  assert.deepEqual(bestiary.newlyBound(previous, previous), []);
});

test("change keys are stable and ignore private session ids", () => {
  const first = {
    spirits,
    spirit_log: [
      {
        spirit: 0,
        at: 20,
        platform: "claude",
        tool: "Read",
        rare: false,
        seal: false,
        session: "a",
      },
    ],
  };
  const second = {
    spirits: spirits.map((spirit) => ({ ...spirit })),
    spirit_log: [
      {
        spirit: 0,
        at: 20,
        platform: "claude",
        tool: "Read",
        rare: false,
        seal: false,
        session: "b",
      },
    ],
  };
  assert.equal(bestiary.changeKey(first), bestiary.changeKey(second));
  second.spirits[0].count = 3;
  assert.notEqual(bestiary.changeKey(first), bestiary.changeKey(second));
  second.spirits[0].count = 2;
  second.spirit_log[0].seal = true;
  assert.notEqual(bestiary.changeKey(first), bestiary.changeKey(second));
});

test("old snapshots without bestiary keys are tolerated", () => {
  const old = {
    spirits: [
      { name: "Ophanim", house: "Angelic", rare: false, sprite: 0, count: 1 },
    ],
  };
  assert.equal(bestiary.changeKey(old).length > 0, true);
  assert.equal(
    bestiary.filterSpirits(old.spirits, { filter: "found" }).length,
    1,
  );
  assert.deepEqual(bestiary.countSpirits(old.spirits).rare, {
    found: 0,
    total: 0,
  });
  assert.deepEqual(bestiary.logEntry({ spirit: 0 }), {
    spirit: 0,
    at: null,
    platform: "",
    tool: "",
    rare: false,
    seal: false,
  });
});
