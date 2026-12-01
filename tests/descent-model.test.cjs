const { test } = require("node:test");
const assert = require("node:assert/strict");
const data = require("../web/arcade/descent/descent-data.js");
const Model = require("../web/arcade/descent/descent-model.js");
const ROT = require("../web/arcade/descent/rot.min.js");

const roster = (unlocked) =>
  Object.keys(data).map((name, sprite) => ({
    name,
    sprite,
    house:
      sprite < 8 || (sprite >= 12 && sprite < 20) || sprite >= 92
        ? "Angelic"
        : "Infernal",
    count: Number(sprite < unlocked),
    rare: sprite >= 12 && sprite < 24,
  }));
const payload = (model) => JSON.parse(JSON.parse(model.serialize()).payload);
function seal(run, version = 1) {
  const content = JSON.stringify(run);
  let checksum = 2166136261;
  for (let i = 0; i < content.length; i++)
    checksum = Math.imul(checksum ^ content.charCodeAt(i), 16777619);
  return JSON.stringify({
    version,
    payload: content,
    checksum: checksum >>> 0,
  });
}
function patch(model, edit) {
  const run = payload(model);
  edit(run);
  assert.ok(model.restore(seal(run)));
  return run;
}
const W = Model.WIDTH;
const H = Model.HEIGHT;
const xy = (tile) => [tile % W, Math.floor(tile / W)];
const distance = (a, b) =>
  Math.abs((a % W) - (b % W)) + Math.abs(Math.floor(a / W) - Math.floor(b / W));
function path(map, from, to, avoid = new Set()) {
  const result = [];
  const [x, y] = xy(to);
  new ROT.Path.AStar(
    x,
    y,
    (xx, yy) =>
      xx >= 0 &&
      xx < W &&
      yy >= 0 &&
      yy < H &&
      map[yy * W + xx] === "." &&
      !avoid.has(yy * W + xx),
    { topology: 4 },
  ).compute(...xy(from), (xx, yy) => result.push(yy * W + xx));
  return result;
}
function move(model, a, b) {
  const [x, y] = xy(a);
  const [xx, yy] = xy(b);
  return model.act({ type: "move", dx: xx - x, dy: yy - y });
}
function nearby(run) {
  return [-W, 1, W, -1]
    .map((offset) => run.player + offset)
    .filter((tile) => run.map[tile] === ".");
}
function arrange(model, edit = () => {}) {
  return patch(model, (run) => {
    run.enemies = [
      {
        id: 0,
        name: null,
        hp: 6,
        max: 6,
        weak: 0,
        burn: 0,
        ...run.enemies[0],
        tile: nearby(run)[0],
        energy: 0,
        speed: 45,
        still: 3,
      },
    ];
    edit(run, run.enemies[0]);
  });
}

test("all 2,400 generated floors are connected and have reachable exits", () => {
  for (let seed = 0; seed < 300; seed++) {
    const model = Model.create({ seed });
    for (let depth = 1; depth <= 8; depth++) {
      const run = payload(model);
      assert.equal(run.depth, depth);
      assert.equal(run.map.length, W * H);
      assert.notEqual(run.exit, run.player);
      const queue = [run.player];
      const seen = new Set(queue);
      for (let head = 0; head < queue.length; head++) {
        const tile = queue[head];
        for (const next of [tile - W, tile + W, tile - 1, tile + 1]) {
          if (run.map[next] === "." && !seen.has(next)) {
            seen.add(next);
            queue.push(next);
          }
        }
      }
      assert.ok(seen.has(run.exit));
      assert.equal(seen.size, run.map.replaceAll("#", "").length);
      if (depth < 8) {
        patch(model, (s) => {
          s.player = s.exit;
          s.seen[s.exit] = 1;
        });
        assert.ok(model.act({ type: "descend" }));
      }
    }
  }
});

test("seeded runs and restored continuations are deterministic and preserve ROT RNG", () => {
  const randomBefore = ROT.RNG.getState();
  const a = Model.create({ seed: 184, spirits: roster(29) });
  const b = Model.create({ seed: 184, spirits: roster(29) });
  const c = Model.create({ seed: 185, spirits: roster(29) });
  assert.notEqual(a.serialize(), c.serialize());
  for (let i = 0; i < 50; i++) {
    const type = ["wait", "guard", "mend", "bind"][i % 4];
    assert.equal(a.act({ type }), b.act({ type }));
    assert.equal(a.serialize(), b.serialize());
  }
  assert.ok(c.restore(a.serialize()));
  for (let i = 0; i < 20; i++) {
    a.act({ type: "wait" });
    c.act({ type: "wait" });
    assert.equal(a.serialize(), c.serialize());
  }
  assert.deepEqual(ROT.RNG.getState(), randomBefore);
});

test("zero, one and all unlocked preserve privacy and apply new unlocks on descent", () => {
  for (const count of [0, 1, 164]) {
    const spirits = roster(count);
    const model = Model.create({ seed: 57, spirits });
    arrange(model, (run, enemy) => {
      enemy.name = null;
      enemy.hp = 1;
      run.triangles = [enemy.tile];
    });
    assert.equal(model.act({ type: "bind" }), false);
    assert.equal(model.view().enemies[0].name, "Unnamed shade");
    assert.equal(Object.hasOwn(model.view().enemies[0], "sprite"), false);
    for (const { name } of spirits.slice(count)) {
      assert.ok(!model.serialize().includes(name), name);
      assert.ok(!JSON.stringify(model.view()).includes(name), name);
    }
  }
  const list = roster(0);
  const model = Model.create({ seed: 84, spirits: list });
  model.setSpirits(roster(1));
  assert.ok(payload(model).enemies.every(({ name }) => name === null));
  patch(model, (s) => {
    s.player = s.exit;
    s.seen[s.exit] = 1;
  });
  assert.ok(model.act({ type: "descend" }));
  assert.ok(payload(model).enemies.some(({ name }) => name === list[0].name));
  patch(model, (s) => {
    s.carried = [{ name: list[0].name, cooldown: 0 }];
  });
  const restored = Model.create({ spirits: roster(0) });
  assert.ok(restored.restore(model.serialize()));
  assert.equal(restored.view().carried.length, 0);
  assert.ok(!restored.serialize().includes(list[0].name));
  model.setSpirits(roster(0));
  assert.equal(model.view().carried.length, 0);
  assert.ok(!model.serialize().includes(list[0].name));
  assert.equal(list[0].count, 0);
});

test("binding thresholds, triangles, reagent costs, failure and fourth release", () => {
  const spirits = roster(164);
  const model = Model.create({ seed: 19, spirits });
  const setup = (edit) =>
    arrange(model, (s, enemy) => {
      enemy.name = "Buer";
      s.stock = { salt: 5, sulfur: 5, mercury: 5 };
      edit(s, enemy);
    });
  setup((s, enemy) => {
    enemy.max = 10;
    enemy.hp = 5;
  });
  assert.equal(model.act({ type: "bind" }), false);
  const original = model.view();
  assert.equal(model.act({ type: "triangle" }), true);
  assert.equal(model.act({ type: "bind" }), true);
  assert.equal(model.view().stock.salt, original.stock.salt - 2);
  assert.equal(model.view().stock.sulfur, original.stock.sulfur - 1);
  assert.equal(model.view().carried[0].name, "Buer");
  assert.deepEqual(payload(model).triangles, []);

  for (const [random, succeeds] of [
    [0, false],
    [0.5, true],
  ]) {
    const failed = Model.create({ seed: 2, spirits });
    arrange(failed, (run, enemy) => {
      enemy.name = "Buer";
      enemy.max = 10;
      enemy.hp = 4;
      run.rng = [Math.floor(random * 4294967296) / 4294967296, 0, 0, 0];
    });
    const before = failed.view();
    assert.ok(failed.act({ type: "bind" }));
    assert.equal(failed.view().turn, before.turn + 1);
    assert.equal(failed.view().stock.salt, before.stock.salt - 1);
    assert.equal(failed.view().carried.length, Number(succeeds));
  }

  setup((s, enemy) => {
    s.carried = ["Buer", "Bael", "Agares"].map((name) => ({
      name,
      cooldown: 0,
    }));
    s.triangles = [enemy.tile];
  });
  assert.ok(model.act({ type: "bind" }));
  assert.ok(model.view().pending);
  const restored = Model.create({ spirits });
  assert.ok(restored.restore(model.serialize()));
  assert.equal(restored.act({ type: "wait" }), false);
  assert.ok(restored.act({ type: "release", slot: 1 }));
  assert.deepEqual(
    restored.view().carried.map(({ name }) => name),
    ["Buer", "Agares", "Buer"],
  );
});

test("all 14 abilities have effects, cooldowns and stronger rare tiers", () => {
  for (const id of Object.keys(Model.LABELS)) {
    const name = Object.keys(data).find((key) => data[key].ability === id);
    const results = [];
    for (const rare of [false, true]) {
      const spirits = roster(164).map((item) => ({ ...item, rare }));
      const model = Model.create({ seed: 16, spirits });
      const run = arrange(model, (s, enemy) => {
        s.carried = [{ name, cooldown: 0 }];
        s.vitality = 10;
        s.stock = { salt: 1, sulfur: 1, mercury: 1 };
        enemy.max = enemy.hp = 10;
        if (id === "pull" || id === "gust") {
          const tile = path(s.map, s.player, s.exit)[2];
          enemy.tile = tile;
        }
      });
      const enemy = run.enemies[0];
      const tile =
        id === "step" ? nearby(run).find((t) => t !== enemy.tile) : enemy.tile;
      assert.ok(model.act({ type: "ability", slot: 0, tile }), id);
      const after = payload(model);
      assert.equal(after.carried[0].cooldown, 7);
      assert.equal(model.act({ type: "ability", slot: 0, tile }), false);
      const target = after.enemies[0];
      const effect = {
        ward: after.ward,
        mend: after.vitality - run.vitality,
        survey:
          after.seen.reduce((sum, bit) => sum + bit, 0) -
          run.seen.reduce((sum, bit) => sum + bit, 0),
        sound:
          after.sounded &&
          after.seen.reduce((sum, bit) => sum + bit, 0) -
            run.seen.reduce((sum, bit) => sum + bit, 0),
        still: target.still,
        veil: after.veil,
        surge: after.surge,
        step: Number(after.player === tile),
        kindle: enemy.hp - target.hp,
        wither: target.weak,
        truce: target.still,
        distill: Object.values(after.stock).reduce((a, b) => a + b) - 3,
        gust: target.still,
        pull: target.still,
      }[id];
      assert.ok(effect > 0, id);
      results.push(effect);
    }
    if (id !== "step") assert.ok(results[1] > results[0], id);
  }
});

test("rare Far Step reaches farther than the normal tier", () => {
  for (const rare of [false, true]) {
    const spirits = roster(164).map((item) => ({ ...item, rare }));
    const model = Model.create({ seed: 0, spirits });
    patch(model, (run) => {
      run.carried = [{ name: "Bathin", cooldown: 0 }];
    });
    const view = model.view();
    const tile = view.visible.find(
      (tile) =>
        view.tiles[tile] === "." &&
        distance(view.player, tile) === 6 &&
        !view.enemies.some((enemy) => enemy.tile === tile),
    );
    assert.ok(tile !== undefined);
    assert.equal(model.act({ type: "ability", slot: 0, tile }), rare);
    assert.equal(model.view().player, rare ? tile : view.player);
  }
});

test("combining reagents, end-circle eligibility, and permadeath", () => {
  for (const count of [0, 1]) {
    const model = Model.create({ seed: 17, spirits: roster(count) });
    const view = model.view();
    const destination = model
      .pathTo(
        view.visible.find(
          (tile) =>
            view.tiles[tile] === "." && distance(tile, view.player) === 1,
        ),
      )
      .at(-1);
    assert.ok(model.act({ type: "blink", tile: destination }));
    assert.equal(model.view().player, destination);
    patch(model, (run) => {
      run.vitality = 10;
    });
    assert.ok(model.act({ type: "mend" }));
    assert.equal(model.view().vitality, 17);
    patch(model, (run) => {
      run.depth = 8;
      run.turn = 7;
      run.player = run.exit;
      run.seen[run.exit] = 1;
    });
    assert.ok(model.act({ type: "wait" }));
    assert.equal(model.view().status, count ? "playing" : "won");
    if (count) {
      patch(model, (run) => {
        run.carried = [{ name: roster(1)[0].name, cooldown: 0 }];
      });
      assert.ok(model.act({ type: "wait" }));
      assert.equal(model.view().status, "won");
    }
  }
  const model = Model.create();
  arrange(model, (run, enemy) => {
    run.vitality = 1;
    enemy.still = 0;
    enemy.speed = 105;
  });
  assert.ok(model.act({ type: "wait" }));
  assert.equal(model.view().status, "dead");
  assert.equal(model.act({ type: "mend" }), false);
});

test("restore rejects 2,000 malformed saves without changing a live run", () => {
  const model = Model.create({ seed: 821, spirits: roster(29) });
  const good = model.serialize();
  const mutate = [
    (s) => {
      s.player = -1;
    },
    (s) => {
      s.map = "#".repeat(960);
    },
    (s) => {
      s.enemies[0].name = "__proto__";
    },
    (s) => {
      s.enemies[0].hp = 0;
    },
    (s) => {
      s.stock.mercury = -1;
    },
    (s) => {
      s.carried = Array(4).fill({ name: "Buer", cooldown: 0 });
    },
    (s) => {
      s.pending = 999;
    },
    (s) => {
      s.rng[3] = 9e9;
    },
    (s) => {
      s.seen.pop();
    },
    (s) => {
      s.status = "won";
    },
    (s, i) => {
      s.extra = i;
    },
    (s) => {
      s.triangles = [s.player, s.player];
    },
  ];
  for (let i = 0; i < 2000; i++) {
    const run = payload(model);
    let invalid;
    switch (i % 4) {
      case 0:
        invalid = good.slice(0, (i * 73) % good.length);
        break;
      case 1:
        invalid = seal(run, 2 + i);
        break;
      case 2:
        invalid = good.replace("checksum", `bad${i}`);
        break;
      default: {
        mutate[Math.floor(i / 4) % mutate.length](run, i);
        invalid = seal(run);
      }
    }
    assert.equal(model.restore(invalid), false, String(i));
  }
  for (const invalid of [null, {}, "null", "[]", " ".repeat(48001)])
    assert.equal(model.restore(invalid), false);
  assert.equal(model.serialize(), good);
});

test("careless bot terminates on 200 seeds per roster and usually reaches floor 3", (t) => {
  for (const count of [0, 29, 164]) {
    let wins = 0;
    let reachedThird = 0;
    const turns = [];
    const winningTurns = [];
    const spirits = roster(count);
    for (let seed = 0; seed < 200; seed++) {
      const model = Model.create({ seed, spirits });
      let view = model.view();
      let plan;
      let depth;
      let seekingBinding = false;
      for (
        let attempts = 0;
        view.status === "playing" && attempts < 5000;
        attempts++
      ) {
        if (depth !== view.depth) {
          depth = view.depth;
          plan = payload(model); // Give this bot directions, but no tactical lookahead.
        }
        const enemy = view.enemies.find(
          ({ tile }) => distance(view.player, tile) === 1,
        );
        if (view.vitality <= 10 && view.stock.salt && view.stock.mercury) {
          model.act({ type: "mend" });
        } else if (view.supplies.some(({ tile }) => tile === view.player)) {
          model.act({ type: "pickup" });
        } else if (enemy) {
          const stock = view.stock[Model.ANSWERS[enemy.element]];
          if (
            stock &&
            view.carried.length === 0 &&
            view.triangles.includes(enemy.tile)
          ) {
            model.act({ type: "bind", tile: enemy.tile });
          } else if (
            stock &&
            view.carried.length === 0 &&
            view.stock.salt >= 2 &&
            view.stock.sulfur
          ) {
            model.act({ type: "triangle", tile: enemy.tile });
          } else if (view.stock.sulfur && enemy.hp > 2) {
            model.act({ type: "strike", tile: enemy.tile });
          } else {
            move(model, view.player, enemy.tile);
          }
        } else if (
          view.player === plan.exit &&
          (view.depth < 8 || !payload(model).enemies.some(({ name }) => name))
        ) {
          model.act({ type: "descend" });
        } else {
          if (view.player === plan.exit) seekingBinding = true;
          const named =
            seekingBinding &&
            !view.carried.length &&
            payload(model).enemies.find(({ name }) => name);
          const next = path(
            plan.map,
            view.player,
            named ? named.tile : plan.exit,
          )[1];
          if (next === undefined) model.act({ type: "wait" });
          else move(model, view.player, next);
        }
        view = model.view();
      }
      assert.notEqual(view.status, "playing", `roster ${count}, seed ${seed}`);
      assert.ok(view.turn < 5000);
      reachedThird += Number(view.depth >= 3);
      if (view.status === "won") {
        wins++;
        winningTurns.push(view.turn);
      }
      turns.push(view.turn);
    }
    turns.sort((a, b) => a - b);
    winningTurns.sort((a, b) => a - b);
    t.diagnostic(
      `${count} unlocked: ${wins}/200 wins, ${reachedThird}/200 reached floor 3, ${turns[0]}–${turns.at(-1)} turns (median ${turns[99]}), winning median ${winningTurns[Math.floor(winningTurns.length / 2)] ?? "n/a"}`,
    );
    assert.ok(wins < 100 && reachedThird > 100);
  }
});
