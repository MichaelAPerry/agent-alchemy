(function (root, factory) {
  "use strict";
  if (typeof module === "object" && module.exports) {
    module.exports = factory(
      require("./rot.min.js"),
      require("./descent-data.js"),
    );
  } else {
    root.OfficeDescentModel = factory(root.ROT, root.OfficeDescentData);
  }
})(globalThis, function (ROT, data) {
  "use strict";

  const WIDTH = 40;
  const HEIGHT = 24;
  const SIZE = WIDTH * HEIGHT;
  const MAX_VITALITY = 34;
  const MAX_REAGENT = 9;
  const VERSION = 1;
  const QUARTERS = ["Earth", "Water", "Air", "Fire"];
  const REAGENTS = ["salt", "sulfur", "mercury"];
  const ANSWERS = Object.freeze({
    earth: "salt",
    water: "mercury",
    air: "mercury",
    fire: "sulfur",
    salt: "salt",
    sulfur: "sulfur",
    mercury: "mercury",
  });
  const LABELS = Object.freeze({
    ward: "Ward",
    mend: "Mend",
    survey: "Survey",
    sound: "Sound the Depths",
    still: "Still",
    veil: "Veil",
    surge: "Surge",
    step: "Far Step",
    kindle: "Kindle",
    wither: "Wither",
    truce: "Truce",
    distill: "Distill",
    gust: "Gust",
    pull: "Draw Near",
  });
  const DIRECTIONS = ROT.DIRS[4];
  const copy = (value) => JSON.parse(JSON.stringify(value));
  const xOf = (tile) => tile % WIDTH;
  const yOf = (tile) => Math.floor(tile / WIDTH);
  const tileAt = (x, y) =>
    x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT ? y * WIDTH + x : -1;
  const offset = (tile, dx, dy) => tileAt(xOf(tile) + dx, yOf(tile) + dy);
  const distance = (a, b) =>
    Math.abs(xOf(a) - xOf(b)) + Math.abs(yOf(a) - yOf(b));
  const integer = (n, low, high) =>
    Number.isInteger(n) && n >= low && n <= high;

  function hash(value) {
    let result = 2166136261;
    for (let i = 0; i < value.length; i++) {
      result = Math.imul(result ^ value.charCodeAt(i), 16777619);
    }
    return result >>> 0;
  }

  function catalog(list) {
    const result = new Map();
    for (const item of Array.isArray(list) ? list : []) {
      if (
        item &&
        typeof item.name === "string" &&
        Object.hasOwn(data, item.name) &&
        item.count > 0 &&
        integer(item.sprite, 0, 163) &&
        (item.house === "Infernal" || item.house === "Angelic")
      ) {
        result.set(item.name, {
          name: item.name,
          rare: item.rare === true,
          house: item.house,
          sprite: item.sprite,
          ...data[item.name],
        });
      }
    }
    return new Map(
      [...result].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
    );
  }

  function route(from, to, passable) {
    const result = [];
    new ROT.Path.AStar(xOf(to), yOf(to), (x, y) => passable(tileAt(x, y)), {
      topology: 4,
    }).compute(xOf(from), yOf(from), (x, y) => result.push(tileAt(x, y)));
    return result;
  }

  function distances(map, start) {
    const result = new Int16Array(SIZE).fill(-1);
    const queue = [start];
    result[start] = 0;
    for (let head = 0; head < queue.length; head++) {
      const tile = queue[head];
      for (const [dx, dy] of DIRECTIONS) {
        const next = offset(tile, dx, dy);
        if (map[next] === "." && result[next] < 0) {
          result[next] = result[tile] + 1;
          queue.push(next);
        }
      }
    }
    return result;
  }

  function dig(rng) {
    // Digger uses ROT's shared RNG. Swap its state only during synchronous generation.
    const previous = ROT.RNG.getState();
    try {
      ROT.RNG.setState(rng.getState());
      const tiles = Array(SIZE).fill("#");
      const digger = new ROT.Map.Digger(WIDTH, HEIGHT, {
        roomWidth: [4, 9],
        roomHeight: [3, 6],
        corridorLength: [2, 5],
        dugPercentage: 0.31,
        timeLimit: Infinity,
      });
      digger.create((x, y, wall) => {
        if (!wall) tiles[tileAt(x, y)] = ".";
      });
      const [x, y] = digger.getRooms()[0].getCenter();
      return { map: tiles.join(""), start: tileAt(x, y) };
    } finally {
      rng.setState(ROT.RNG.getState());
      ROT.RNG.setState(previous);
    }
  }

  function create({ spirits, seed = "The Descent" } = {}) {
    let unlocked = catalog(spirits);
    const rng = ROT.RNG.clone().setSeed(hash(String(seed)) || 1);
    let state = {
      depth: 0,
      turn: 0,
      vitality: MAX_VITALITY,
      status: "playing",
      carried: [],
      stock: { salt: 3, sulfur: 3, mercury: 3 },
      ward: 0,
      veil: 0,
      surge: 0,
    };
    let visible = new Set();
    let message = "";

    const floor = (tile) => state.map[tile] === ".";
    const enemyAt = (tile) =>
      state.enemies.find((enemy) => enemy.tile === tile);
    const free = (tile) =>
      floor(tile) && !enemyAt(tile) && tile !== state.player;
    const heal = (amount) => {
      state.vitality = Math.min(MAX_VITALITY, state.vitality + amount);
    };
    const gain = (reagent, amount = 1) => {
      state.stock[reagent] = Math.min(
        MAX_REAGENT,
        state.stock[reagent] + amount,
      );
    };
    const spend = (...reagents) => {
      if (reagents.some((key) => state.stock[key] < 1)) return false;
      for (const key of reagents) state.stock[key]--;
      return true;
    };

    function refresh() {
      visible = new Set();
      new ROT.FOV.PreciseShadowcasting((x, y) => floor(tileAt(x, y)), {
        topology: 8,
      }).compute(xOf(state.player), yOf(state.player), 6, (x, y) => {
        const tile = tileAt(x, y);
        if (tile < 0) return;
        visible.add(tile);
        state.seen[tile] = 1;
      });
    }

    function enter() {
      const { map, start } = dig(rng);
      const steps = distances(map, start);
      state.depth++;
      state.map = map;
      state.player = start;
      state.exit = steps.reduce(
        (best, length, tile) => (length > steps[best] ? tile : best),
        start,
      );
      state.seen = Array(SIZE).fill(0);
      state.enemies = [];
      state.supplies = [];
      state.triangles = [];
      state.pending = null;
      state.shadesOnly = unlocked.size === 0;
      state.sounded = false;
      const cells = rng.shuffle(
        Array.from(steps.keys()).filter(
          (tile) => steps[tile] >= 5 && tile !== state.exit,
        ),
      );
      const names = rng.shuffle([...unlocked.keys()]);
      const count = Math.min(6 + state.depth, Math.floor(cells.length / 2));
      for (let i = 0; i < count; i++) {
        const name =
          names.length && i % 3 !== 2 ? names[i % names.length] : null;
        const max =
          6 + Math.floor((state.depth - 1) / 2) + (i % 4 === 3 ? 1 : 0);
        state.enemies.push({
          id: i,
          tile: cells.pop(),
          name,
          hp: max,
          max,
          speed: [55, 75, 45, 105][i % 4],
          energy: 0,
          still: 0,
          weak: 0,
          burn: 0,
        });
      }
      for (const reagent of [
        ...REAGENTS,
        ...REAGENTS,
        "vitality",
        "vitality",
      ]) {
        if (cells.length) state.supplies.push({ tile: cells.pop(), reagent });
      }
      // Entry caches give a retreating player options even on an unpopulated Bestiary.
      for (const reagent of REAGENTS) gain(reagent);
      if (state.depth > 1) heal(4);
      message = `${QUARTERS[Math.floor((state.depth - 1) / 2)]} quarter, floor ${state.depth}.`;
      refresh();
    }

    function damage(enemy, amount) {
      enemy.hp -= amount;
      if (enemy.hp > 0) return;
      state.enemies = state.enemies.filter((other) => other !== enemy);
      if (!state.supplies.some(({ tile }) => tile === enemy.tile)) {
        state.supplies.push({
          tile: enemy.tile,
          reagent: REAGENTS[rng.getUniformInt(0, 2)],
        });
      }
    }

    function enemyTurn(enemy) {
      if (state.veil > 0 || !visible.has(enemy.tile)) return;
      if (distance(enemy.tile, state.player) === 1) {
        const strength =
          1 + Math.floor((state.depth - 1) / 2) + Number(state.depth >= 5);
        const hit = Math.max(0, strength - (enemy.weak > 0 ? 2 : 0));
        const blocked = Math.min(state.ward, hit);
        state.ward -= blocked;
        state.vitality = Math.max(0, state.vitality - hit + blocked);
        return;
      }
      const path = route(
        enemy.tile,
        state.player,
        (tile) => floor(tile) && !enemyAt(tile),
      );
      if (path.length > 1) enemy.tile = path[1];
    }

    function advance() {
      state.turn++;
      for (const spirit of state.carried)
        spirit.cooldown = Math.max(0, spirit.cooldown - 1);
      const playerSpeed = state.surge > 0 ? 155 : 100;
      const turns = [];
      for (const enemy of [...state.enemies]) {
        if (enemy.burn > 0) {
          enemy.burn--;
          damage(enemy, 1);
          if (enemy.hp <= 0) continue;
        }
        if (enemy.still > 0) {
          enemy.still--;
          continue;
        }
        // Schedule each activation at the fraction of the turn when its meter fills.
        const pace = Math.floor((enemy.speed * 100) / playerSpeed);
        for (let due = 100 - enemy.energy; due <= pace; due += 100) {
          turns.push({ enemy, time: due / pace });
        }
        enemy.energy = (enemy.energy + pace) % 100;
      }
      turns.sort(
        (a, b) =>
          a.time - b.time ||
          b.enemy.speed - a.enemy.speed ||
          a.enemy.id - b.enemy.id,
      );
      const before = state.vitality;
      for (const { enemy } of turns) {
        if (!state.vitality) break;
        enemyTurn(enemy);
      }
      for (const enemy of state.enemies)
        enemy.weak = Math.max(0, enemy.weak - 1);
      state.veil = Math.max(0, state.veil - 1);
      state.surge = Math.max(0, state.surge - 1);
      if (state.vitality === 0) {
        state.status = "dead";
        message = "Your light goes out.";
      } else if (state.vitality < before) {
        message += ` Lost ${before - state.vitality} vitality.`;
      }
      finish();
    }

    function finish() {
      if (
        state.status === "playing" &&
        state.depth === 8 &&
        state.player === state.exit &&
        (state.carried.length || state.shadesOnly)
      ) {
        state.status = "won";
        message = "The circle closes. You have completed the descent.";
      }
    }

    function targets(tile) {
      if (tile !== undefined) {
        const enemy = visible.has(tile) && enemyAt(tile);
        return enemy ? [enemy] : [];
      }
      return state.enemies
        .filter((enemy) => visible.has(enemy.tile))
        .sort(
          (a, b) =>
            distance(a.tile, state.player) - distance(b.tile, state.player) ||
            a.id - b.id,
        );
    }

    function bind(enemy) {
      if (!enemy?.name || !unlocked.has(enemy.name))
        return deny("An unnamed shade cannot be bound.");
      if (
        enemy.hp * 5 > enemy.max * 2 &&
        !state.triangles.includes(enemy.tile)
      ) {
        return deny(
          "Weaken the spirit to 40% vitality or draw a triangle beneath it.",
        );
      }
      const spirit = unlocked.get(enemy.name);
      const reagent = ANSWERS[spirit.element];
      if (!spend(reagent)) return deny(`Binding requires ${reagent}.`);
      const onTriangle = state.triangles.includes(enemy.tile);
      if (onTriangle)
        state.triangles = state.triangles.filter((tile) => tile !== enemy.tile);
      if (!onTriangle && rng.getUniform() < (spirit.rare ? 0.3 : 0.18)) {
        message = "The binding fails.";
        advance();
      } else if (state.carried.length === 3) {
        state.pending = enemy.id;
        message = "Choose a carried spirit to release.";
      } else {
        capture(enemy);
      }
      return true;
    }

    function capture(enemy) {
      state.enemies = state.enemies.filter((other) => other !== enemy);
      state.carried.push({ name: enemy.name, cooldown: 0 });
      state.pending = null;
      message = "The binding holds.";
      advance();
    }

    function deny(reason) {
      message = reason;
      return false;
    }

    function land(tile, range) {
      if (
        visible.has(tile) &&
        free(tile) &&
        distance(state.player, tile) <= range
      )
        return tile;
      return -1;
    }

    const powers = {
      ward: (tier) => {
        state.ward = Math.max(state.ward, 3 + tier * 2);
      },
      mend: (tier) => heal(4 + tier * 3),
      survey: (tier) => {
        const range = 7 + tier * 5;
        for (let tile = 0; tile < SIZE; tile++) {
          if (distance(state.player, tile) <= range) state.seen[tile] = 1;
        }
      },
      sound: (tier) => {
        state.sounded = true;
        for (const tile of route(state.player, state.exit, floor).slice(
          0,
          tier * 12 + 1,
        ))
          state.seen[tile] = 1;
      },
      still: (tier, enemy) => {
        enemy.still = 2 + tier;
      },
      veil: (tier) => {
        state.veil = 1 + tier;
      },
      surge: (tier) => {
        state.surge = 2 + tier * 2;
      },
      step: (tier, enemy, tile) => {
        state.player = tile;
      },
      kindle: (tier, enemy) => {
        enemy.burn = 2 + tier;
        damage(enemy, tier + 1);
      },
      wither: (tier, enemy) => {
        enemy.weak = 2 + tier * 2;
        damage(enemy, tier);
      },
      truce: (tier, enemy) => {
        for (const other of state.enemies) {
          if (distance(other.tile, enemy.tile) <= tier)
            other.still = Math.max(other.still, tier + 2);
        }
      },
      distill: (tier) => {
        for (let i = 0; i < tier; i++) {
          const reagent = REAGENTS.reduce((a, b) =>
            state.stock[a] <= state.stock[b] ? a : b,
          );
          gain(reagent);
        }
      },
      gust: (tier, enemy) => {
        const options = DIRECTIONS.map(([dx, dy]) =>
          offset(enemy.tile, dx, dy),
        ).filter(
          (tile) =>
            free(tile) &&
            distance(tile, state.player) > distance(enemy.tile, state.player),
        );
        if (options.length) enemy.tile = options[0];
        enemy.still = tier + 1;
      },
      pull: (tier, enemy) => {
        const path = route(
          enemy.tile,
          state.player,
          (tile) => floor(tile) && !enemyAt(tile),
        );
        if (path.length > 2)
          enemy.tile = path[Math.min(tier + 1, path.length - 2)];
        enemy.still = tier + 1;
      },
    };
    const enemyPowers = new Set([
      "still",
      "kindle",
      "wither",
      "truce",
      "gust",
      "pull",
    ]);

    function ability(slot, tile) {
      const carried = state.carried[slot];
      if (!carried || carried.cooldown)
        return deny("That ability is unavailable.");
      const { rare, ability: id } = unlocked.get(carried.name);
      const tier = rare ? 2 : 1;
      const [enemy] = targets(tile);
      if (enemyPowers.has(id) && !enemy) return deny("Choose a visible enemy.");
      const destination = id === "step" ? land(tile, 3 + tier * 2) : undefined;
      if (destination === -1)
        return deny("Choose a visible, empty tile within range.");
      powers[id](tier, enemy, destination);
      carried.cooldown = 8;
      message = `${LABELS[id]} invoked.`;
      return true;
    }

    function act(action) {
      if (!action || state.status !== "playing") return false;
      if (state.pending !== null) {
        if (action.type === "release" && integer(action.slot, 0, 2)) {
          const enemy = state.enemies.find(({ id }) => id === state.pending);
          state.carried.splice(action.slot, 1);
          capture(enemy);
          return true;
        }
        if (action.type === "cancel") {
          state.pending = null;
          message = "You let the binding unravel.";
          advance();
          return true;
        }
        return deny("Choose a spirit to release, or cancel the binding.");
      }
      const { type, tile } = action;
      const previousTile = state.player;
      let destination;
      const [adjacent] = targets(tile).filter(
        (enemy) => distance(state.player, enemy.tile) === 1,
      );
      switch (type) {
        case "move": {
          const { dx, dy } = action;
          if (
            !integer(dx, -1, 1) ||
            !integer(dy, -1, 1) ||
            Math.abs(dx) + Math.abs(dy) !== 1
          )
            return false;
          destination = offset(state.player, dx, dy);
          if (!floor(destination)) return deny("Stone blocks the way.");
          const enemy = enemyAt(destination);
          if (enemy) {
            damage(enemy, 2);
            message = "You strike.";
          } else {
            state.player = destination;
            message = "";
          }
          break;
        }
        case "strike":
          if (!adjacent) return deny("No adjacent target.");
          if (!spend("sulfur")) return deny("A sulfur strike requires sulfur.");
          damage(adjacent, 5);
          message = "Sulfur flares on the blow.";
          break;
        case "guard":
          if (!spend("salt")) return deny("Guarding requires salt.");
          state.ward = Math.max(state.ward, 4);
          message = "Salt takes the edge off incoming blows.";
          break;
        case "bind":
          return bind(
            tile === undefined
              ? targets().find(
                  (enemy) =>
                    enemy.name && distance(state.player, enemy.tile) === 1,
                ) || adjacent
              : adjacent,
          );
        case "triangle":
          destination = tile ?? adjacent?.tile ?? state.player;
          if (
            !floor(destination) ||
            distance(state.player, destination) > 1 ||
            state.triangles.includes(destination)
          )
            return deny("Choose your tile or an adjacent unmarked floor tile.");
          if (!spend("salt", "sulfur"))
            return deny("A triangle requires salt and sulfur.");
          state.triangles.push(destination);
          message = "You mark a binding triangle.";
          break;
        case "blink":
          destination = land(tile, 6);
          if (destination < 0)
            return deny("Choose a visible, empty tile within six steps.");
          if (!spend("sulfur", "mercury"))
            return deny("Blink requires sulfur and mercury.");
          state.player = destination;
          message = "You slip through the chamber.";
          break;
        case "mend":
          if (!spend("salt", "mercury"))
            return deny("Mending requires salt and mercury.");
          heal(7);
          message = "You recover vitality.";
          break;
        case "pickup": {
          const index = state.supplies.findIndex(
            (item) => item.tile === state.player,
          );
          if (index < 0) return deny("There is nothing to gather here.");
          const [{ reagent }] = state.supplies.splice(index, 1);
          if (reagent === "vitality") heal(6);
          else gain(reagent, 2);
          message = `You gather ${reagent}.`;
          break;
        }
        case "ability":
          if (!integer(action.slot, 0, 2) || !ability(action.slot, tile))
            return false;
          break;
        case "descend":
          if (state.player !== state.exit)
            return deny("Reach the stairs first.");
          if (state.depth === 8) {
            finish();
            if (state.status === "won") return true;
            if (state.enemies.some(({ name }) => name))
              return deny("Bind a spirit before entering the circle.");
            state.turn++;
            state.vitality = 0;
            state.status = "dead";
            message =
              "No spirit remains to close the circle. Your light goes out.";
            return true;
          }
          state.turn++;
          enter();
          return true;
        case "wait":
          message = "You hold your ground.";
          break;
        default:
          return false;
      }
      if (state.player !== previousTile) refresh();
      advance();
      return true;
    }

    function reconcile() {
      const hadNames =
        state.carried.length || state.enemies.some(({ name }) => name);
      state.carried = state.carried.filter(({ name }) => unlocked.has(name));
      for (const enemy of state.enemies)
        if (!unlocked.has(enemy.name)) enemy.name = null;
      if (!state.enemies.some(({ id, name }) => id === state.pending && name))
        state.pending = null;
      if (
        !unlocked.size ||
        (hadNames &&
          !state.carried.length &&
          !state.enemies.some(({ name }) => name))
      ) {
        state.shadesOnly = true;
      }
    }

    function view() {
      return {
        width: WIDTH,
        height: HEIGHT,
        depth: state.depth,
        turn: state.turn,
        status: state.status,
        quarter: QUARTERS[Math.floor((state.depth - 1) / 2)],
        player: state.player,
        vitality: state.vitality,
        maxVitality: MAX_VITALITY,
        ward: state.ward,
        stock: { ...state.stock },
        pending: state.pending !== null,
        message,
        exit: state.seen[state.exit] || state.sounded ? state.exit : null,
        tiles: Array.from(state.map, (tile, index) =>
          state.seen[index] ? tile : "?",
        ).join(""),
        visible: [...visible],
        enemies: state.enemies
          .filter(({ tile }) => visible.has(tile))
          .map(({ id, tile, name, hp, max }) => ({
            id,
            tile,
            hp,
            max,
            ...(name ? unlocked.get(name) : { name: "Unnamed shade" }),
          })),
        supplies: copy(state.supplies.filter(({ tile }) => visible.has(tile))),
        triangles: state.triangles.filter((tile) => state.seen[tile]),
        carried: state.carried.map(({ name, cooldown }) => {
          const spirit = unlocked.get(name);
          return {
            ...spirit,
            cooldown,
            label: LABELS[spirit.ability],
            target:
              spirit.ability === "step"
                ? "tile"
                : enemyPowers.has(spirit.ability)
                  ? "enemy"
                  : null,
          };
        }),
      };
    }

    function serialize() {
      const payload = JSON.stringify({ ...state, rng: rng.getState() });
      return JSON.stringify({
        version: VERSION,
        payload,
        checksum: hash(payload),
      });
    }

    function restore(save) {
      if (typeof save !== "string" || save.length > 48000) return false;
      try {
        const envelope = JSON.parse(save);
        if (
          !keys(envelope, "version payload checksum") ||
          envelope.version !== VERSION ||
          typeof envelope.payload !== "string" ||
          hash(envelope.payload) !== envelope.checksum
        )
          return false;
        const candidate = JSON.parse(envelope.payload);
        if (!valid(candidate)) return false;
        const { rng: random, ...run } = candidate;
        state = run;
        rng.setState(random);
        reconcile();
        refresh();
        message = "Descent restored.";
        return true;
      } catch {
        return false;
      }
    }

    enter();
    return {
      act,
      view,
      serialize,
      restore,
      setSpirits(list) {
        unlocked = catalog(list);
        reconcile();
      },
      pathTo(tile) {
        if (!integer(tile, 0, SIZE - 1) || !visible.has(tile) || !free(tile))
          return [];
        return route(
          state.player,
          tile,
          (pos) => floor(pos) && state.seen[pos] && !enemyAt(pos),
        ).slice(1);
      },
    };
  }

  function keys(value, fields) {
    const expected = fields.split(" ");
    return (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      Object.keys(value).length === expected.length &&
      expected.every((key) => Object.hasOwn(value, key))
    );
  }

  function valid(s) {
    if (
      !keys(
        s,
        "depth turn vitality status carried stock ward veil surge map player exit seen enemies supplies triangles pending shadesOnly sounded rng",
      )
    )
      return false;
    const tile = (pos) => integer(pos, 0, SIZE - 1) && s.map[pos] === ".";
    const name = (value) =>
      typeof value === "string" && Object.hasOwn(data, value);
    const list = (value, max, predicate) =>
      Array.isArray(value) && value.length <= max && value.every(predicate);
    const unique = (values) => new Set(values).size === values.length;
    if (
      !integer(s.depth, 1, 8) ||
      !integer(s.turn, s.depth - 1, Number.MAX_SAFE_INTEGER) ||
      !integer(s.vitality, 0, MAX_VITALITY) ||
      !["playing", "dead", "won"].includes(s.status) ||
      (s.status === "dead") !== (s.vitality === 0) ||
      !integer(s.ward, 0, 7) ||
      !integer(s.veil, 0, 3) ||
      !integer(s.surge, 0, 6) ||
      !keys(s.stock, REAGENTS.join(" ")) ||
      !REAGENTS.every((key) => integer(s.stock[key], 0, MAX_REAGENT)) ||
      typeof s.map !== "string" ||
      s.map.length !== SIZE ||
      /[^.#]/.test(s.map) ||
      !tile(s.player) ||
      !tile(s.exit) ||
      !list(s.seen, SIZE, (bit) => bit === 0 || bit === 1) ||
      s.seen.length !== SIZE ||
      !s.seen[s.player] ||
      typeof s.sounded !== "boolean" ||
      typeof s.shadesOnly !== "boolean"
    )
      return false;
    const reachable = distances(s.map, s.player);
    if (
      Array.from(s.map).some(
        (cell, pos) =>
          cell === "." &&
          (reachable[pos] < 0 ||
            xOf(pos) === 0 ||
            xOf(pos) === WIDTH - 1 ||
            yOf(pos) === 0 ||
            yOf(pos) === HEIGHT - 1),
      )
    )
      return false;
    if (
      !list(
        s.carried,
        3,
        (item) =>
          keys(item, "name cooldown") &&
          name(item.name) &&
          integer(item.cooldown, 0, 8),
      ) ||
      !list(
        s.enemies,
        14,
        (enemy) =>
          keys(enemy, "id tile name hp max speed energy still weak burn") &&
          integer(enemy.id, 0, 13) &&
          tile(enemy.tile) &&
          enemy.tile !== s.player &&
          (enemy.name === null || name(enemy.name)) &&
          integer(enemy.max, 6, 10) &&
          integer(enemy.hp, 1, enemy.max) &&
          [45, 55, 75, 105].includes(enemy.speed) &&
          integer(enemy.energy, 0, 99) &&
          integer(enemy.still, 0, 4) &&
          integer(enemy.weak, 0, 6) &&
          integer(enemy.burn, 0, 4),
      ) ||
      !unique(s.enemies.map(({ id }) => id)) ||
      !unique(s.enemies.map((enemy) => enemy.tile)) ||
      !list(
        s.supplies,
        24,
        (item) =>
          keys(item, "tile reagent") &&
          tile(item.tile) &&
          [...REAGENTS, "vitality"].includes(item.reagent),
      ) ||
      !unique(s.supplies.map((item) => item.tile)) ||
      !list(s.triangles, SIZE, tile) ||
      !unique(s.triangles)
    )
      return false;
    return (
      (s.pending === null ||
        (s.status === "playing" &&
          s.carried.length === 3 &&
          s.enemies.some(({ id, name }) => id === s.pending && name))) &&
      (s.status !== "won" || (s.depth === 8 && s.player === s.exit)) &&
      list(s.rng, 4, Number.isFinite) &&
      s.rng.length === 4 &&
      s.rng
        .slice(0, 3)
        .every((n) => n >= 0 && n < 1 && Number.isInteger(n * 4294967296)) &&
      integer(s.rng[3], 0, 2091638)
    );
  }

  return { create, WIDTH, HEIGHT, ANSWERS, LABELS };
});
