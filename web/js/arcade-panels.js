/* Arcade games that bring their own screen: The Descent and The Unwritten Atlas. */
"use strict";
window.OfficeArcadePanels = (() => {
  const CHANNEL = "agent-alchemy-atlas";
  const MAX_SAVE = 1 << 20;
  const games = {
    descent: {
      title: "The Descent",
      about: "Goetia roguelike · the spirits you have bound, and no others",
    },
    atlas: {
      title: "The Unwritten Atlas",
      about: "Combine the four roots · 311 recipes by NobleStripes",
    },
  };
  let stage = null,
    current = null,
    frame = null,
    descent = null,
    spirits = [],
    loading = null;
  const prefix = () =>
    `agent-office:${window._state?.mode === "demo" ? "preview" : "observer"}:arcade:`;

  function script(src) {
    return new Promise((resolve, reject) => {
      const element = document.createElement("script");
      element.src = src;
      element.onload = resolve;
      element.onerror = () => {
        element.remove();
        reject(new Error("load"));
      };
      document.head.append(element);
    });
  }
  function loadDescent() {
    loading ||= ["rot.min", "descent-data", "descent-model", "descent"]
      .reduce(
        (chain, name) => chain.then(() => script(`arcade/descent/${name}.js`)),
        Promise.resolve(),
      )
      .catch((error) => {
        loading = null;
        throw error;
      });
    return loading;
  }
  // The game sees only its own saved run, never the rest of this page's storage.
  const runs = {
    getItem: (key) => localStorage.getItem(prefix() + key),
    setItem: (key, value) => localStorage.setItem(prefix() + key, value),
    removeItem: (key) => localStorage.removeItem(prefix() + key),
  };

  async function show(name, fresh = false) {
    hide();
    current = name;
    stage.hidden = false;
    if (name === "atlas") {
      frame = document.createElement("iframe");
      frame.id = "arcade-atlas-frame";
      frame.title = games.atlas.title;
      frame.sandbox = "allow-scripts";
      frame.referrerPolicy = "no-referrer";
      frame.src = "arcade/atlas/play.html";
      stage.replaceChildren(frame);
      frame.focus({ preventScroll: true });
      return true;
    }
    try {
      await loadDescent();
    } catch {
      return false;
    }
    if (current !== name) return true;
    if (fresh)
      try {
        runs.removeItem("office.descent.v1");
      } catch {}
    const canvas = document.createElement("canvas");
    canvas.id = "arcade-descent-canvas";
    const panel = document.createElement("div");
    stage.replaceChildren(canvas, panel);
    // The dashboard's own snapshot decides who can be met.
    if (typeof progress !== "undefined" && Array.isArray(progress?.spirits))
      spirits = progress.spirits;
    descent = OfficeDescent.create({
      spirits,
      storage: runs,
      seed: crypto.getRandomValues(new Uint32Array(2)).join("-"),
    });
    descent.mount(canvas, panel);
    descent.start();
    canvas.focus({ preventScroll: true });
    return true;
  }
  function hide() {
    descent?.destroy();
    descent = null;
    frame?.remove();
    frame = null;
    current = null;
    if (!stage) return;
    stage.replaceChildren();
    stage.hidden = true;
  }

  const saveKey = () => `${prefix()}atlas`;
  function readSave() {
    try {
      const value = JSON.parse(localStorage.getItem(saveKey()) || "{}");
      return value && typeof value === "object" && !Array.isArray(value)
        ? value
        : {};
    } catch {
      return {};
    }
  }
  addEventListener("message", (event) => {
    const data = event.data;
    if (
      !frame ||
      event.source !== frame.contentWindow ||
      event.origin !== "null" ||
      data?.channel !== CHANNEL
    )
      return;
    if (data.type === "ready") {
      frame.contentWindow.postMessage(
        { channel: CHANNEL, type: "state", items: readSave() },
        "*",
      );
      return;
    }
    if (typeof data.key !== "string" || data.key.length > 200) return;
    const items = new Map(Object.entries(readSave()));
    if (data.type === "set" && typeof data.value === "string")
      items.set(data.key, data.value);
    else if (data.type === "remove") items.delete(data.key);
    else return;
    const saved = JSON.stringify(Object.fromEntries(items));
    if (saved.length > MAX_SAVE) return;
    try {
      localStorage.setItem(saveKey(), saved);
    } catch {}
  });

  return {
    games,
    attach(element) {
      stage = element;
    },
    show,
    hide,
    setSpirits(list) {
      spirits = Array.isArray(list) ? list : [];
      descent?.setSpirits(spirits);
    },
    pause: () => descent?.pause(),
    resume: () => descent?.resume(),
    get frame() {
      return frame;
    },
  };
})();
