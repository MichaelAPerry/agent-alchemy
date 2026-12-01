const assert = require("node:assert/strict");
const test = require("node:test");
const model = require("../web/js/ceremony-model.js");

const binding = (at, spirit = 0, flags = {}) => ({ at, spirit, ...flags });

test("initial and reconnect snapshots become baselines even if the old log was empty", () => {
  const first = binding(1);
  const next = binding(2, 1);
  const initial = model.initial();
  const historical = model.observe(initial, [first]);
  assert.equal(initial.seen.size, 0);
  assert.equal(model.advance(historical, 0).active, null);

  const empty = model.observe(initial, []);
  const live = model.advance(model.observe(empty, [first]), 0);
  assert.equal(live.active.entry.spirit, 0);
  const disconnected = model.interrupt(live, true);
  const reconnected = model.observe(disconnected, [next, first]);
  assert.equal(model.advance(reconnected, 1).active, null);
  assert.equal(
    model.advance(model.observe(reconnected, [binding(3, 2), next]), 2).active
      .entry.spirit,
    2,
  );
});

test("capped logs are compared by both timestamp and spirit", () => {
  const baseline = model.observe(model.initial(), [
    binding(3, 1),
    binding(2, 1),
    binding(1),
  ]);
  const updated = model.observe(baseline, [
    binding(4, 1),
    binding(3, 2),
    binding(3, 1),
  ]);
  assert.deepEqual(
    updated.queue.map((row) => row.spirit),
    [2, 1],
  );
  const replay = model.observe(updated, [
    binding(4, 1, { seal: true }),
    binding(3, 2),
    binding(2, 1),
  ]);
  assert.deepEqual(replay.queue, updated.queue);
});

test("bursts keep the newest three waiting entries and play in arrival order", () => {
  const log = Array.from({ length: 5 }, (_, i) => binding(i + 1, i)).reverse();
  const baseline = model.observe(model.initial(), []);
  const firstBatch = model.observe(baseline, log);
  assert.deepEqual(
    firstBatch.queue.map((entry) => entry.spirit),
    [2, 3, 4],
  );
  let state = model.advance(firstBatch, 0);
  state = model.observe(state, [binding(7, 6), binding(6, 5), ...log]);
  assert.equal(state.active.entry.spirit, 2);
  assert.deepEqual(
    state.queue.map((entry) => entry.spirit),
    [4, 5, 6],
  );
  assert.equal(model.advance(state, 3.99), state);
  assert.equal(model.advance(state, 4).active.entry.spirit, 4);
});

test("suppressed snapshots consume arrivals and interrupt active and queued playback", () => {
  const first = binding(1);
  const second = binding(2, 1);
  const state = model.advance(
    model.observe(model.observe(model.initial(), []), [second, first]),
    0,
  );
  const muted = model.observe(state, [binding(3, 2), second, first], {
    suppressed: true,
  });
  assert.equal(muted.active, null);
  assert.deepEqual(muted.queue, []);
  const resumed = model.observe(muted, [binding(3, 2), second, first]);
  assert.equal(model.advance(resumed, 3).active, null);

  const hidden = model.interrupt(state, true);
  const visible = model.observe(hidden, [binding(4, 3), second, first]);
  assert.equal(model.advance(visible, 3).active, null);
});

test("ring, descending triangle, sigil and rise precede the smooth settle", () => {
  const frame = (time) =>
    model.frame({ entry: binding(1), start: 10 }, 10 + time);
  assert.ok(frame(0.3).ring > 0);
  assert.equal(frame(0.3).descent, 0);
  assert.ok(frame(1).descent > 0);
  assert.equal(frame(1).rise, 0);
  assert.ok(frame(1.3).sigil > 0);
  assert.ok(frame(1.8).rise > 0);
  assert.equal(frame(2.5).rise, 1);
  assert.equal(frame(2.5).dim, 0);
  assert.ok(frame(3.8).settle > 0);
  assert.equal(frame(4), null);
});

test("rare sealed bindings dim, break the seal first, and last six seconds", () => {
  const entry = binding(1, 2, { rare: true, seal: true });
  const frame = (time) => model.frame({ entry, start: 0 }, time);
  assert.ok(frame(0.65).seal > 0);
  assert.ok(frame(0.65).dim > 0.6);
  assert.equal(frame(0.65).ring, 0);
  assert.ok(frame(1.5).ring > 0);
  assert.equal(frame(4).settle, 0);
  assert.ok(frame(5.9).dim < 0.1);
  assert.equal(frame(6), null);
});

test("elements take precedence over the Angelic air and Infernal fire quarters", () => {
  assert.equal(model.quarterFor({ element: "Water", house: "Angelic" }), 3);
  assert.equal(model.quarterFor({ house: "Angelic" }), 1);
  assert.equal(model.quarterFor({ house: "Infernal" }), 2);
  assert.equal(model.quarterFor({}), 0);
});
