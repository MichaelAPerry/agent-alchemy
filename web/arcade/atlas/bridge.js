/* Saved progress for the sandboxed Atlas, which has no storage of its own. */
"use strict";
(() => {
  const CHANNEL = "agent-alchemy-atlas";
  const items = new Map();
  let started = false;
  const send = (type, detail = {}) =>
    parent.postMessage({ channel: CHANNEL, type, ...detail }, "*");
  const storage = {
    getItem: (key) => (items.has(String(key)) ? items.get(String(key)) : null),
    setItem(key, value) {
      items.set(String(key), String(value));
      send("set", { key: String(key), value: String(value) });
    },
    removeItem(key) {
      items.delete(String(key));
      send("remove", { key: String(key) });
    },
    clear() {
      for (const key of [...items.keys()]) storage.removeItem(key);
    },
    key: (index) => [...items.keys()][index] ?? null,
    get length() {
      return items.size;
    },
  };
  Object.defineProperty(window, "localStorage", { value: storage });
  addEventListener("message", (event) => {
    if (event.source !== parent || started) return;
    const data = event.data;
    if (data?.channel !== CHANNEL || data.type !== "state") return;
    started = true;
    for (const [key, value] of Object.entries(data.items || {}))
      items.set(key, String(value));
    const script = document.createElement("script");
    script.src = "atlas.js";
    document.body.append(script);
  });
  send("ready");
})();
