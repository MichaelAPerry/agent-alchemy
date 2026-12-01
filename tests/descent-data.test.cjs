const { test } = require("node:test");
const assert = require("node:assert/strict");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const run = promisify(execFile);
const path = require("node:path");
const data = require("../web/arcade/descent/descent-data.js");
const { ANSWERS, LABELS } = require("../web/arcade/descent/descent-model.js");

test("the data matches all 164 lab spirits and uses the fixed ability set", async () => {
  const { stdout } = await run(
    "python3",
    [
      "-B",
      "-c",
      "import json,progress as p; print(json.dumps(dict(names=[s['name'] for s in p.SPIRITS],pairs=p.SPIRIT_PAIRS,goetia=p.GOETIA)))",
    ],
    { cwd: path.resolve(__dirname, ".."), encoding: "utf8" },
  );
  const { names, pairs, goetia } = JSON.parse(stdout);
  assert.equal(names.length, 164);
  assert.equal(goetia.length, 72);
  assert.deepEqual(Object.keys(data).sort(), names.sort());
  assert.equal(Object.keys(LABELS).length, 14);
  assert.deepEqual(
    [...new Set(Object.values(data).map(({ ability }) => ability))].sort(),
    Object.keys(LABELS).sort(),
  );
  for (const [name, spirit] of Object.entries(data)) {
    assert.ok(spirit.office.length > 0 && spirit.office.length <= 60, name);
    assert.ok(Object.hasOwn(ANSWERS, spirit.element), name);
    assert.ok(Object.hasOwn(LABELS, spirit.ability), name);
  }
  for (const [base, form] of pairs)
    assert.equal(data[base].office, data[form].office);
  for (const name of goetia) assert.ok(data[name].office);

  const families = names.filter((name) =>
    /^(Pearl|Cinder|Tide|Thorn|Frost|Amber|Dusk|Star) /.test(name),
  );
  const orders = new Map();
  const mantles = new Map();
  for (const name of families) {
    const [mantle, order] = name.split(" ");
    if (!orders.has(order)) orders.set(order, data[name].ability);
    if (!mantles.has(mantle)) mantles.set(mantle, data[name].element);
    assert.equal(data[name].ability, orders.get(order));
    assert.equal(data[name].element, mantles.get(mantle));
  }
  assert.equal(new Set(orders.values()).size, 9);
  assert.equal(mantles.size, 8);
});
