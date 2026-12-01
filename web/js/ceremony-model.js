/* Binding playback state. All times are in seconds on the canvas clock. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.OfficeCeremonyModel = factory();
})(globalThis, () => {
  "use strict";

  const QUEUE_LIMIT = 3;
  const quarters = ["earth", "air", "fire", "water"];
  const houses = new Map([
    ["angelic", 1],
    ["infernal", 2],
  ]);

  function quarterFor(spirit) {
    const element = quarters.indexOf(String(spirit.element).toLowerCase());
    if (element !== -1) return element;
    return houses.get(String(spirit.house).toLowerCase()) ?? 0;
  }

  function initial() {
    return { seen: new Set(), baseline: true, active: null, queue: [] };
  }

  function observe(state, log, { suppressed = false } = {}) {
    if (!Array.isArray(log)) return interrupt(state, true);
    let seen = state.seen;
    const fresh = [];
    for (const entry of log) {
      if (
        !Number.isFinite(entry?.at) ||
        !Number.isInteger(entry.spirit) ||
        entry.spirit < 0
      )
        continue;
      const key = JSON.stringify([entry.at, entry.spirit]);
      if (seen.has(key)) continue;
      if (seen === state.seen) seen = new Set(seen);
      seen.add(key);
      fresh.push({
        spirit: entry.spirit,
        rare: entry.rare === true,
        seal: entry.seal === true,
      });
    }
    const queue =
      suppressed || state.baseline
        ? []
        : [...state.queue, ...fresh.reverse()].slice(-QUEUE_LIMIT);
    return {
      seen,
      baseline: false,
      active: suppressed ? null : state.active,
      queue,
    };
  }

  function interrupt(state, rebaseline = false) {
    return {
      ...state,
      baseline: state.baseline || rebaseline,
      active: null,
      queue: [],
    };
  }

  function duration(entry) {
    return entry.rare ? 6 : 4;
  }

  function advance(state, time) {
    const { active, queue } = state;
    if (active && time - active.start < duration(active.entry)) return state;
    if (!active && !queue.length) return state;
    return {
      ...state,
      active: queue.length ? { entry: queue[0], start: time } : null,
      queue: queue.slice(1),
    };
  }

  const unit = (value) => Math.max(0, Math.min(1, value));
  const ease = (value) => value * value * (3 - 2 * value);

  function frame(active, time) {
    if (!active) return null;
    const { entry } = active;
    const end = duration(entry);
    const elapsed = time - active.start;
    if (elapsed >= end) return null;
    const prelude = entry.seal ? 0.9 : 0;
    const ringEnd = prelude + (entry.rare ? 1.05 : 0.65);
    const descentEnd = ringEnd + (entry.rare ? 1.15 : 0.75);
    const riseEnd = descentEnd + (entry.rare ? 1.45 : 0.85);
    const ramp = (from, to) => ease(unit((elapsed - from) / (to - from)));
    const settle = ramp(end - 0.52, end);
    return {
      entry,
      seal: prelude ? unit(elapsed / prelude) : 1,
      ring: ramp(prelude, ringEnd),
      descent: ramp(ringEnd, descentEnd),
      sigil: ramp(descentEnd - 0.23, descentEnd + 0.22),
      rise: ramp(descentEnd, riseEnd),
      settle,
      dim: entry.rare ? 0.67 * ramp(0, 0.6) * (1 - settle) : 0,
    };
  }

  return { initial, observe, interrupt, advance, frame, quarterFor };
});
