/* Load rot.min.js, descent-data.js, descent-model.js, then this file.
 * Mount with a canvas and a panel. start() resumes a restored run on its first
 * call, then starts a fresh run. The optional storage uses the Web Storage API.
 */
(function (root) {
  "use strict";
  const Model = root.OfficeDescentModel;
  const script = document.currentScript;
  const atlasURL = new URL(
    "../../assets/ritual/chamber-bestiary.png",
    script?.src || document.baseURI,
  );
  const artURL = new URL("descent-art.png", script?.src || document.baseURI);
  const iconURL = new URL("ability-icons.png", script?.src || document.baseURI);
  const ART = {
    south: 12,
    north: 13,
    east: 14,
    shade: 15,
    stairs: 17,
    circle: 18,
    triangle: 19,
    salt: 20,
    sulfur: 21,
    mercury: 22,
    vitality: 23,
    ring: 24,
    ward: 25,
    veil: 26,
    still: 27,
  };
  const SAVE_KEY = "office.descent.v1";
  const TILE_WIDTH = 12;
  const TILE_HEIGHT = 15;
  const FLOOR_COLORS = ["#472d3f", "#343749", "#464059", "#583340"];
  const MOVES = {
    ArrowUp: [0, -1],
    w: [0, -1],
    Numpad8: [0, -1],
    ArrowLeft: [-1, 0],
    a: [-1, 0],
    Numpad4: [-1, 0],
    ArrowDown: [0, 1],
    s: [0, 1],
    Numpad2: [0, 1],
    ArrowRight: [1, 0],
    d: [1, 0],
    Numpad6: [1, 0],
  };
  const COMMANDS = {
    b: "bind",
    t: "triangle",
    k: "blink",
    m: "mend",
    g: "pickup",
    ">": "descend",
    ".": "wait",
    f: "strike",
    q: "guard",
    Escape: "cancel",
  };
  const coordinates = (tile) => [
    tile % Model.WIDTH,
    Math.floor(tile / Model.WIDTH),
  ];
  // Sight reaches six tiles, so thirteen rows must fit the 360 pixel height.
  const ZOOM = 1.8;
  const SHARP = 3;
  const clampView = (value, shown, full) =>
    Math.max(0, Math.min(full - shown, value - shown / 2));
  const camera = (tile) => {
    const [x, y] = coordinates(tile);
    return [
      clampView((x + 0.5) * TILE_WIDTH, 480 / ZOOM, 480),
      clampView((y + 0.5) * TILE_HEIGHT, 360 / ZOOM, 360),
    ];
  };
  const gap = (a, b) => {
    const [x, y] = coordinates(a);
    const [xx, yy] = coordinates(b);
    return Math.abs(xx - x) + Math.abs(yy - y);
  };

  function create({ spirits, storage, seed = "The Descent" } = {}) {
    let model;
    let canvas;
    let ctx;
    let panel;
    let controls;
    let status;
    let log;
    let details;
    let slots;
    let cancelButton;
    let paused = false;
    let ended = false;
    let restored = false;
    let destroyed = false;
    let selected;
    let aiming;
    let cursor;
    let timer;
    let lastMessage;
    let ready = false;
    let artReady = false;
    let facing = ART.south;
    let mirror = false;
    let viewX = 0;
    let viewY = 0;
    const listeners = new Set();
    const atlas = new Image();
    atlas.onload = () => {
      ready = true;
      render();
    };
    atlas.src = atlasURL.href;
    const art = new Image();
    art.onload = () => {
      artReady = true;
      render();
    };
    art.src = artURL.href;

    function icon(ability) {
      const element = document.createElement("span");
      const index = Object.keys(Model.LABELS).indexOf(ability);
      element.setAttribute("aria-hidden", "true");
      element.dataset.ability = ability;
      Object.assign(element.style, {
        display: "inline-block",
        width: "24px",
        height: "24px",
        verticalAlign: "middle",
        backgroundImage: `url("${iconURL.href}")`,
        backgroundSize: "336px 24px",
        backgroundPosition: `${-index * 24}px 0`,
      });
      return element;
    }

    function save() {
      try {
        if (model.view().status === "playing")
          storage?.setItem(SAVE_KEY, model.serialize());
        else storage?.removeItem(SAVE_KEY);
      } catch {
        // Storage is optional and can be denied by the host.
      }
    }

    function stopWalking() {
      clearTimeout(timer);
      timer = undefined;
    }

    function addButton(parent, label, callback) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      Object.assign(button.style, {
        minWidth: "44px",
        minHeight: "44px",
        padding: "5px 9px",
        color: "#f6dda5",
        border: "1px solid #926b55",
        background: "#38233a",
        borderRadius: "4px",
        font: "inherit",
        touchAction: "manipulation",
      });
      button.addEventListener("click", callback);
      parent.append(button);
      return button;
    }

    function unmount() {
      if (!canvas) return;
      stopWalking();
      canvas.removeEventListener("keydown", keydown);
      canvas.removeEventListener("click", tap);
      panel.removeEventListener("keydown", keydown);
      controls.remove();
      canvas = ctx = panel = controls = undefined;
    }

    function mount(surface, host) {
      if (destroyed) return;
      unmount();
      canvas = surface;
      panel = host;
      canvas.width = 480 * SHARP;
      canvas.height = 360 * SHARP;
      canvas.tabIndex = 0;
      canvas.setAttribute("aria-label", "The Descent dungeon map");
      Object.assign(canvas.style, {
        width: "100%",
        maxWidth: "960px",
        height: "auto",
        touchAction: "manipulation",
      });
      ctx = canvas.getContext("2d");
      controls = document.createElement("section");
      controls.setAttribute("aria-label", "The Descent controls");
      Object.assign(controls.style, {
        background: "#241627",
        color: "#f6dda5",
        padding: "10px",
        font: "15px/1.45 system-ui, sans-serif",
      });
      panel.append(controls);
      const title = document.createElement("strong");
      title.textContent = "The Descent";
      status = document.createElement("div");
      details = document.createElement("div");
      log = document.createElement("div");
      log.setAttribute("role", "log");
      log.setAttribute("aria-live", "polite");
      log.style.minHeight = "2em";
      controls.append(title, status, details, log);

      function row() {
        const element = document.createElement("div");
        Object.assign(element.style, {
          display: "flex",
          flexWrap: "wrap",
          gap: "5px",
          marginTop: "5px",
        });
        controls.append(element);
        return element;
      }

      const movement = row();
      for (const [label, dx, dy] of [
        ["North", 0, -1],
        ["West", -1, 0],
        ["South", 0, 1],
        ["East", 1, 0],
      ]) {
        addButton(movement, label, () => perform({ type: "move", dx, dy }));
      }
      const actions = row();
      for (const [label, type] of [
        ["Bind", "bind"],
        ["Triangle", "triangle"],
        ["Blink", "blink"],
        ["Mend", "mend"],
        ["Strike", "strike"],
        ["Guard", "guard"],
        ["Gather", "pickup"],
        ["Stairs", "descend"],
        ["Wait", "wait"],
      ]) {
        addButton(actions, label, () => command(type));
      }
      const spiritsRow = row();
      slots = [0, 1, 2].map((slot) =>
        addButton(spiritsRow, "", () => invoke(slot)),
      );
      cancelButton = addButton(spiritsRow, "Cancel", () => command("cancel"));
      const help = document.createElement("details");
      const summary = document.createElement("summary");
      const instructions = document.createElement("p");
      summary.textContent = "Controls and binding";
      summary.style.minHeight = "44px";
      instructions.textContent =
        "Move with arrows, WASD or numpad. B binds, T draws a triangle, K blinks, M mends, G gathers, > descends and . waits. F strikes with sulfur and Q guards with salt. Use 1–3 to invoke your spirits. Tap enemies to select them. Bind adjacent spirits at 40% vitality or on a triangle. A triangle costs salt and sulfur, blink costs sulfur and mercury, and mend costs salt and mercury. The final circle needs a carried spirit unless you entered without any named spirits.";
      help.append(summary, instructions);
      controls.append(help);
      const lifecycle = row();
      addButton(lifecycle, "New descent", restart);
      canvas.addEventListener("keydown", keydown);
      canvas.addEventListener("click", tap);
      panel.addEventListener("keydown", keydown);
      render();
    }

    function start() {
      if (restored && !destroyed) {
        restored = false;
        paused = false;
        render();
      } else {
        restart();
      }
    }

    function restart() {
      if (destroyed) return;
      stopWalking();
      model = Model.create({ spirits, seed });
      paused = ended = restored = false;
      aiming = selected = lastMessage = undefined;
      facing = ART.south;
      mirror = false;
      if (log) log.replaceChildren();
      save();
      render();
    }

    function render() {
      if (!canvas) return;
      ctx.fillStyle = "#201423";
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (!model) {
        status.textContent = "Ready to enter.";
        details.textContent = "";
        for (const button of [...slots, cancelButton]) button.hidden = true;
        return;
      }
      const view = model.view();
      // Follow the player, close enough to show everything within sight.
      [viewX, viewY] = camera(aiming ? cursor : view.player);
      ctx.setTransform(
        SHARP * ZOOM,
        0,
        0,
        SHARP * ZOOM,
        -viewX * SHARP * ZOOM,
        -viewY * SHARP * ZOOM,
      );
      const lit = new Set(view.visible);
      const quarter = Math.floor((view.depth - 1) / 2);
      const color = FLOOR_COLORS[quarter];
      const scale = SHARP * ZOOM;
      const snap = (position, offset) =>
        Math.round((position - offset) * scale) / scale + offset;
      ctx.imageSmoothingEnabled = false;
      const blit = (
        image,
        cell,
        columns,
        x,
        y,
        width,
        height,
        flip = false,
      ) => {
        const left = snap(x, viewX);
        const top = snap(y, viewY);
        const w = snap(x + width, viewX) - left;
        const h = snap(y + height, viewY) - top;
        if (flip) {
          ctx.save();
          ctx.translate(left + w, top);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(
          image,
          (cell % columns) * 64,
          Math.floor(cell / columns) * 64,
          64,
          64,
          flip ? 0 : left,
          flip ? 0 : top,
          w,
          h,
        );
        if (flip) ctx.restore();
      };
      const sprite = (
        tile,
        cell,
        width = TILE_WIDTH,
        height = TILE_HEIGHT,
        lift = 0,
        flip = false,
      ) => {
        const [x, y] = coordinates(tile);
        blit(
          art,
          cell,
          7,
          (x + 0.5) * TILE_WIDTH - width / 2,
          (y + 0.5) * TILE_HEIGHT - height / 2 - lift,
          width,
          height,
          flip,
        );
      };
      const ground = (tile, cell) => {
        ctx.globalAlpha = lit.has(tile) ? 1 : 0.38;
        sprite(tile, cell);
        ctx.globalAlpha = 1;
      };
      const rectangle = (tile, fill, inset = 0) => {
        const [x, y] = coordinates(tile);
        ctx.fillStyle = fill;
        ctx.fillRect(
          x * TILE_WIDTH + inset,
          y * TILE_HEIGHT + inset,
          TILE_WIDTH - inset * 2,
          TILE_HEIGHT - inset * 2,
        );
      };
      const symbol = (tile, value, fill) => {
        const [x, y] = coordinates(tile);
        ctx.font = "bold 12px system-ui";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = fill;
        ctx.fillText(
          value,
          x * TILE_WIDTH + TILE_WIDTH / 2,
          y * TILE_HEIGHT + TILE_HEIGHT / 2,
        );
      };
      for (let tile = 0; tile < view.tiles.length; tile++) {
        const terrain = view.tiles[tile];
        if (terrain === "?") continue;
        if (artReady) {
          const variant = (Math.imul(tile, 0x9e3779b1) >>> 29) & 1;
          sprite(tile, quarter * 3 + (terrain === "#" ? 2 : variant));
          if (!lit.has(tile)) {
            const [x, y] = coordinates(tile);
            const left = snap(x * TILE_WIDTH, viewX);
            const top = snap(y * TILE_HEIGHT, viewY);
            ctx.fillStyle = "rgba(25, 14, 29, 0.72)";
            ctx.fillRect(
              left,
              top,
              snap((x + 1) * TILE_WIDTH, viewX) - left,
              snap((y + 1) * TILE_HEIGHT, viewY) - top,
            );
          }
          continue;
        }
        rectangle(
          tile,
          terrain === "#"
            ? lit.has(tile)
              ? "#694657"
              : "#392638"
            : lit.has(tile)
              ? color
              : "#2a1b2d",
        );
        if (terrain === "#" && lit.has(tile)) rectangle(tile, "#785364", 2);
      }
      if (
        artReady &&
        selected !== undefined &&
        view.enemies.some(({ tile }) => tile === selected)
      ) {
        const [x, y] = coordinates(selected);
        ctx.strokeStyle = "#c99471";
        ctx.strokeRect(
          x * TILE_WIDTH + 0.5,
          y * TILE_HEIGHT + 0.5,
          TILE_WIDTH - 1,
          TILE_HEIGHT - 1,
        );
      }
      if (view.exit !== null) {
        if (artReady)
          ground(view.exit, view.depth === 8 ? ART.circle : ART.stairs);
        else symbol(view.exit, view.depth === 8 ? "◉" : "≡", "#f4cc7d");
      }
      for (const tile of view.triangles) {
        if (artReady) ground(tile, ART.triangle);
        else symbol(tile, "△", "#e6b976");
      }
      for (const { tile, reagent } of view.supplies) {
        if (artReady) sprite(tile, ART[reagent], 7, 8);
        else
          symbol(
            tile,
            reagent === "vitality" ? "+" : "◆",
            {
              salt: "#f0dfc8",
              sulfur: "#f0b864",
              mercury: "#b9bde6",
              vitality: "#e6969f",
            }[reagent],
          );
      }
      const standingWidth = 16;
      const standingHeight = 18;
      const standingLift = 3;
      const actors = [...view.enemies, { tile: view.player, player: true }];
      if (artReady) actors.sort((a, b) => a.tile - b.tile);
      for (const enemy of actors) {
        const { tile } = enemy;
        const [x, y] = coordinates(tile);
        if (enemy.player) {
          if (artReady) {
            sprite(
              tile,
              facing,
              standingWidth,
              standingHeight,
              standingLift,
              mirror,
            );
            if (view.ward) sprite(tile, ART.ward, 5, 5, -3);
          } else {
            ctx.fillStyle = "#f0c96b";
            ctx.beginPath();
            ctx.arc(
              (x + 0.5) * TILE_WIDTH,
              (y + 0.5) * TILE_HEIGHT,
              5.2,
              0,
              Math.PI * 2,
            );
            ctx.fill();
            symbol(tile, "☿", "#2a1430");
          }
          continue;
        }
        if (!artReady && tile === selected) rectangle(tile, "#986350");
        if (enemy.sprite !== undefined && ready) {
          if (artReady) {
            const centerX = (x + 0.5) * TILE_WIDTH;
            const centerY = (y + 0.5) * TILE_HEIGHT - standingLift;
            if (enemy.rare) {
              const halo = ctx.createRadialGradient(
                centerX,
                centerY,
                2,
                centerX,
                centerY,
                10,
              );
              halo.addColorStop(0, "rgba(188, 127, 244, 0.34)");
              halo.addColorStop(1, "rgba(188, 127, 244, 0)");
              ctx.fillStyle = halo;
              ctx.fillRect(centerX - 10, centerY - 10, 20, 20);
            }
            blit(
              atlas,
              enemy.sprite,
              16,
              centerX - standingWidth / 2,
              centerY - standingHeight / 2,
              standingWidth,
              standingHeight,
            );
          } else {
            ctx.drawImage(
              atlas,
              (enemy.sprite % 16) * 64,
              Math.floor(enemy.sprite / 16) * 64,
              64,
              64,
              x * TILE_WIDTH,
              y * TILE_HEIGHT,
              TILE_WIDTH,
              TILE_WIDTH,
            );
          }
        } else if (artReady && enemy.name === "Unnamed shade") {
          sprite(
            tile,
            ART.shade + ((view.turn + enemy.id) & 1),
            standingWidth,
            standingHeight,
            standingLift,
          );
        } else {
          symbol(tile, enemy.sprite === undefined ? "●" : "✦", "#bfa2c5");
        }
        ctx.fillStyle = "#f2b477";
        ctx.fillRect(
          x * TILE_WIDTH + 1,
          y * TILE_HEIGHT + 13,
          (10 * enemy.hp) / enemy.max,
          1,
        );
      }
      if (aiming) {
        const [x, y] = coordinates(cursor);
        ctx.strokeStyle = "#fff5c6";
        ctx.strokeRect(
          x * TILE_WIDTH + 0.5,
          y * TILE_HEIGHT + 0.5,
          TILE_WIDTH - 1,
          TILE_HEIGHT - 1,
        );
      }
      const { salt, sulfur, mercury } = view.stock;
      status.textContent = `${paused ? "Paused · " : ""}${view.quarter} ${view.depth}/8 · Vitality ${view.vitality}/${view.maxVitality} · Ward ${view.ward} · Salt ${salt} · Sulfur ${sulfur} · Mercury ${mercury}`;
      const enemy = view.enemies.find(({ tile }) => tile === selected);
      if (enemy) {
        const binding = enemy.element
          ? ` · ${enemy.office} · Binding reagent ${Model.ANSWERS[enemy.element]}`
          : "";
        details.textContent = `${enemy.name} · Vitality ${enemy.hp}/${enemy.max}${binding}`;
      } else {
        details.textContent = "";
      }
      if (aiming) {
        const [x, y] = coordinates(cursor);
        const target =
          aiming.type === "triangle"
            ? "a nearby floor tile"
            : "a visible empty tile";
        details.textContent = `Choose ${target}. Tap or use arrows and Enter. Column ${x + 1}, row ${y + 1}.`;
      }
      if (view.message && view.message !== lastMessage) {
        const entry = document.createElement("div");
        entry.textContent = view.message;
        log.append(entry);
        while (log.children.length > 3) log.firstChild.remove();
      }
      lastMessage = view.message;
      slots.forEach((button, index) => {
        const spirit = view.carried[index];
        button.hidden = !spirit;
        if (!spirit) {
          button.textContent = "";
          return;
        }
        button.textContent = view.pending
          ? `Release ${spirit.name}`
          : `${index + 1} ${spirit.name} · ${spirit.label}${spirit.cooldown ? ` (${spirit.cooldown})` : ""}`;
        if (artReady) {
          button.prepend(icon(spirit.ability), " ");
        }
        button.disabled =
          paused ||
          view.status !== "playing" ||
          (!view.pending && spirit.cooldown > 0);
      });
      cancelButton.hidden = !view.pending && !aiming;
    }

    function perform(action, walking = false) {
      if (!walking) stopWalking();
      if (!model || paused) return false;
      const before = model.view();
      const moved = model.act(action);
      if (moved) {
        const after = model.view();
        if (after.depth !== before.depth) selected = undefined;
        if (action.type === "move" && after.player !== before.player) {
          facing =
            action.dy < 0 ? ART.north : action.dy > 0 ? ART.south : ART.east;
          mirror = action.dx < 0;
        }
        save();
      }
      render();
      const view = model.view();
      if (!ended && view.status !== "playing") {
        ended = true;
        stopWalking();
        for (const callback of listeners) callback(view);
      }
      return moved;
    }

    function command(type) {
      stopWalking();
      if (!model || paused) return;
      const view = model.view();
      const target = view.enemies.find(({ tile }) => tile === selected);
      if (type === "cancel" && aiming) {
        aiming = undefined;
        render();
        return;
      }
      if (
        !view.pending &&
        view.status === "playing" &&
        (type === "blink" || (type === "triangle" && !target))
      ) {
        aim({ type }, view);
        return;
      }
      aiming = undefined;
      perform({ type, tile: target?.tile });
    }

    function aim(action, view) {
      aiming = action;
      cursor = view.player;
      render();
    }

    function confirm(tile) {
      const attempt = aiming;
      aiming = undefined;
      perform({ ...attempt, tile });
    }

    function invoke(slot) {
      if (!model || paused) return;
      stopWalking();
      const view = model.view();
      if (view.pending) {
        perform({ type: "release", slot });
        return;
      }
      const spirit = view.carried[slot];
      if (!spirit || spirit.cooldown) return;
      if (spirit.target === "tile") {
        aim({ type: "ability", slot }, view);
      } else {
        perform({
          type: "ability",
          slot,
          tile: view.enemies.find(({ tile }) => tile === selected)?.tile,
        });
      }
    }

    function keydown(event) {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.defaultPrevented
      )
        return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const direction = Object.hasOwn(MOVES, event.code)
        ? MOVES[event.code]
        : MOVES[key];
      let action;
      if (direction) {
        const [dx, dy] = direction;
        action = () => {
          if (!aiming || paused) {
            perform({ type: "move", dx, dy });
            return;
          }
          const [x, y] = coordinates(cursor);
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < Model.WIDTH && ny >= 0 && ny < Model.HEIGHT) {
            cursor = ny * Model.WIDTH + nx;
            render();
          }
        };
      } else if (key === "Enter" && aiming && !paused)
        action = () => confirm(cursor);
      else if (event.code === "Numpad5") action = () => command("wait");
      else if (Object.hasOwn(COMMANDS, key))
        action = () => command(COMMANDS[key]);
      else if (/^[1-3]$/.test(key)) action = () => invoke(Number(key) - 1);
      if (!action) return;
      event.preventDefault();
      action();
    }

    function tap(event) {
      stopWalking();
      if (!model || paused) return;
      const bounds = canvas.getBoundingClientRect();
      const x = Math.floor(
        (viewX + ((event.clientX - bounds.left) * 480) / bounds.width / ZOOM) /
          TILE_WIDTH,
      );
      const y = Math.floor(
        (viewY + ((event.clientY - bounds.top) * 360) / bounds.height / ZOOM) /
          TILE_HEIGHT,
      );
      if (x < 0 || x >= Model.WIDTH || y < 0 || y >= Model.HEIGHT) return;
      const tile = y * Model.WIDTH + x;
      const view = model.view();
      if (
        !view.visible.includes(tile) ||
        view.status !== "playing" ||
        view.pending
      )
        return;
      if (aiming) {
        confirm(tile);
        return;
      }
      if (view.enemies.some((enemy) => enemy.tile === tile)) {
        if (selected === tile && gap(tile, view.player) === 1) {
          const [px, py] = coordinates(view.player);
          perform({ type: "move", dx: x - px, dy: y - py });
        } else {
          selected = tile;
          render();
        }
        return;
      }
      selected = undefined;
      render();
      const path = model.pathTo(tile);
      function walk() {
        const before = model.view();
        const next = path.shift();
        if (
          next === undefined ||
          before.status !== "playing" ||
          paused ||
          before.enemies.some((enemy) => enemy.tile === next)
        )
          return;
        const [fromX, fromY] = coordinates(before.player);
        const [toX, toY] = coordinates(next);
        if (!perform({ type: "move", dx: toX - fromX, dy: toY - fromY }, true))
          return;
        const after = model.view();
        const oldIDs = new Set(before.enemies.map(({ id }) => id));
        if (
          path.length &&
          after.status === "playing" &&
          !after.enemies.some(({ id }) => !oldIDs.has(id))
        ) {
          timer = setTimeout(walk, 90);
        }
      }
      walk();
    }

    try {
      const stored = storage?.getItem(SAVE_KEY);
      if (stored) {
        const candidate = Model.create({ spirits, seed });
        if (
          candidate.restore(stored) &&
          candidate.view().status === "playing"
        ) {
          model = candidate;
          restored = true;
          save();
        }
      }
    } catch {
      // The game also works without persistent storage.
    }

    return {
      mount,
      start,
      pause() {
        paused = true;
        stopWalking();
        render();
      },
      resume() {
        paused = false;
        render();
      },
      destroy() {
        destroyed = true;
        unmount();
        atlas.onload = art.onload = null;
        listeners.clear();
      },
      setSpirits(list) {
        spirits = list;
        if (!model) return;
        model.setSpirits(list);
        save();
        render();
      },
      onEnd(callback) {
        listeners.add(callback);
        return () => listeners.delete(callback);
      },
    };
  }

  root.OfficeDescent = { create };
})(globalThis);
