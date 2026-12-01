/* Bestiary model and read-only sheet rendering. */
"use strict";
const OfficeBestiary = (() => {
  const FILTERS = Object.freeze([
    "all",
    "found",
    "missing",
    "rare",
    "Angelic",
    "Infernal",
  ]);
  const text = (value) => (typeof value === "string" ? value : "");
  const spiritList = (progress) =>
    Array.isArray(progress?.spirits) ? progress.spirits : [];
  const logList = (progress) =>
    Array.isArray(progress?.spirit_log) ? progress.spirit_log : [];
  const countOf = (spirit) => {
    const count = Number(spirit?.count);
    return Number.isFinite(count) && count > 0 ? count : 0;
  };
  const isRare = (spirit) => spirit?.rare === true;
  const houseOf = (spirit) => text(spirit?.house) || "Unknown";
  const finiteOrNull = (value) =>
    typeof value === "number" && Number.isFinite(value) ? value : null;

  function filterSpirits(spirits, { filter = "all", query = "" } = {}) {
    const needle = text(query).trim().toLowerCase();
    return (Array.isArray(spirits) ? spirits : []).filter((spirit) => {
      const count = countOf(spirit);
      const matchesFilter =
        filter === "found"
          ? count > 0
          : filter === "missing"
            ? count === 0
            : filter === "rare"
              ? isRare(spirit)
              : filter === "Angelic" || filter === "Infernal"
                ? houseOf(spirit).toLowerCase() === filter.toLowerCase()
                : true;
      return (
        matchesFilter &&
        // An undiscovered name stays hidden, so it cannot be searched for either.
        (!needle ||
          (count > 0 && text(spirit?.name).toLowerCase().includes(needle)))
      );
    });
  }

  function countSpirits(spirits) {
    const list = Array.isArray(spirits) ? spirits : [];
    const result = {
      total: list.length,
      found: 0,
      missing: 0,
      rare: { found: 0, total: 0 },
      houses: {},
    };
    for (const spirit of list) {
      const found = countOf(spirit) > 0;
      const house = houseOf(spirit);
      if (!result.houses[house]) result.houses[house] = { found: 0, total: 0 };
      result.houses[house].total++;
      if (isRare(spirit)) result.rare.total++;
      if (found) {
        result.found++;
        result.houses[house].found++;
        if (isRare(spirit)) result.rare.found++;
      } else result.missing++;
    }
    return result;
  }

  function newlyBound(previous, next) {
    if (!Array.isArray(previous) || !Array.isArray(next)) return [];
    const before = new Map();
    previous.forEach((spirit, index) => before.set(index, countOf(spirit)));
    const indexes = [];
    next.forEach((spirit, index) => {
      if (countOf(spirit) > (before.get(index) || 0)) indexes.push(index);
    });
    return indexes;
  }

  function logEntry(entry) {
    return {
      spirit: Number.isInteger(entry?.spirit) ? entry.spirit : null,
      at: finiteOrNull(entry?.at),
      platform: text(entry?.platform),
      tool: text(entry?.tool),
      rare: entry?.rare === true,
      seal: entry?.seal === true,
    };
  }

  function changeKey(progress) {
    const spirits = spiritList(progress).map((spirit, index) => [
      index,
      text(spirit?.name),
      houseOf(spirit),
      isRare(spirit),
      Number.isInteger(spirit?.sprite) ? spirit.sprite : index,
      countOf(spirit),
      finiteOrNull(spirit?.first),
      finiteOrNull(spirit?.last),
    ]);
    return JSON.stringify({ spirits, log: logList(progress).map(logEntry) });
  }

  return {
    FILTERS,
    filterSpirits,
    countSpirits,
    countOf,
    houseOf,
    isRare,
    newlyBound,
    changeKey,
    logEntry,
  };
})();
if (typeof module === "object" && module.exports)
  module.exports = OfficeBestiary;
if (typeof window !== "undefined" && typeof document !== "undefined") {
  window.OfficeBestiary = OfficeBestiary;
  (() => {
    const byId = (id) => document.getElementById(id);
    let filter = "all",
      query = "",
      currentProgress = null,
      previousSpirits = [],
      lastKey = null,
      pendingNew = new Set(),
      highlightTimer = 0;

    const finite = (value) =>
      typeof value === "number" && Number.isFinite(value);

    function timeText(value) {
      if (typeof value !== "number" || !Number.isFinite(value)) return "—";
      try {
        return new Date(value * 1000).toLocaleString([], {
          dateStyle: "medium",
          timeStyle: "short",
        });
      } catch {
        return new Date(value * 1000).toLocaleString();
      }
    }

    function portrait(spirit, index, missing) {
      const sprite = Number.isInteger(spirit?.sprite) ? spirit.sprite : index;
      const node = document.createElement("span");
      node.className =
        "spirit-portrait bestiary-portrait" +
        (missing ? " bestiary-silhouette" : "");
      node.style.backgroundPosition = `-${(sprite % 16) * 48}px -${Math.floor(sprite / 16) * 48}px`;
      node.setAttribute("aria-hidden", "true");
      return node;
    }

    function render() {
      const spirits = Array.isArray(currentProgress?.spirits)
        ? currentProgress.spirits
        : [];
      const counts = OfficeBestiary.countSpirits(spirits);
      const pct = counts.total
        ? Math.max(
            0,
            Math.min(100, Math.round((counts.found * 100) / counts.total)),
          )
        : 0;
      byId("bestiary-summary").textContent =
        `${counts.found}/${counts.total} spirits bound`;
      const houses = Object.keys(counts.houses)
        .sort((a, b) =>
          a === "Angelic" ? -1 : b === "Angelic" ? 1 : a.localeCompare(b),
        )
        .map((house) => {
          const item = counts.houses[house];
          return `${house} ${item.found}/${item.total}`;
        });
      byId("bestiary-stats").textContent =
        `${houses.join(" · ")} · Rare ${counts.rare.found}/${counts.rare.total}`;
      byId("bestiary-progress-fill").style.width = pct + "%";
      const track = byId("bestiary-progress-track");
      track.setAttribute("aria-valuenow", String(pct));
      track.setAttribute(
        "aria-valuetext",
        `${counts.found} of ${counts.total} spirits bound`,
      );

      const visible = OfficeBestiary.filterSpirits(spirits, { filter, query });
      byId("bestiary-filter-status").textContent =
        `${visible.length} spirit${visible.length === 1 ? "" : "s"} shown`;
      const grid = byId("bestiary-grid");
      const cards = document.createDocumentFragment();
      for (const spirit of visible) {
        const index = spirits.indexOf(spirit);
        const count = Math.max(0, Number(spirit?.count) || 0);
        const found = count > 0;
        const card = document.createElement("article");
        card.className =
          "bestiary-card " +
          (found ? "found" : "missing") +
          (pendingNew.has(index) ? " bestiary-new" : "");
        card.dataset.spirit = String(index);
        card.append(portrait(spirit, index, !found));
        const name = document.createElement("h3");
        name.textContent = found
          ? String(spirit?.name || "Unknown spirit")
          : "???";
        const meta = document.createElement("p");
        meta.className = "h";
        meta.textContent =
          `${OfficeBestiary.houseOf(spirit)}` + (spirit?.rare ? " · Rare" : "");
        const detail = document.createElement("p");
        detail.className = "bestiary-detail";
        const first = finite(spirit?.first)
          ? timeText(spirit.first)
          : "before tracking";
        const last = finite(spirit?.last)
          ? ` · Last ${timeText(spirit.last)}`
          : "";
        detail.textContent = found
          ? `Bound ×${count} · First ${first}${last}`
          : "Not yet bound";
        card.append(name, meta, detail);
        cards.append(card);
      }
      grid.replaceChildren(cards);
      if (!visible.length) {
        const empty = document.createElement("p");
        empty.className = "h";
        empty.textContent = "No spirits match this view.";
        grid.append(empty);
      }

      const log = Array.isArray(currentProgress?.spirit_log)
        ? currentProgress.spirit_log
        : [];
      const rows = document.createDocumentFragment();
      for (const entry of log.slice(0, 50)) {
        const index = Number.isInteger(entry?.spirit) ? entry.spirit : -1;
        const spirit = spirits[index];
        const row = document.createElement("li");
        row.append(portrait(spirit, index, false));
        const name = document.createElement("strong");
        name.textContent = spirit?.name || "Unknown spirit";
        const meta = document.createElement("span");
        meta.className = "bestiary-log-meta";
        meta.textContent = `${timeText(entry?.at)} · ${entry?.platform || "—"} · ${entry?.tool || "—"}`;
        row.append(name, meta);
        if (entry?.seal) {
          const seal = document.createElement("span");
          seal.className = "bestiary-seal";
          seal.textContent = "Seal";
          row.append(seal);
        }
        rows.append(row);
      }
      byId("bestiary-log").replaceChildren(rows);
      byId("bestiary-log-empty").hidden = log.length > 0;
    }

    function markNew(indexes) {
      pendingNew = new Set(indexes);
      clearTimeout(highlightTimer);
      if (!pendingNew.size) return;
      highlightTimer = setTimeout(() => {
        pendingNew.clear();
      }, 1800);
    }

    function refresh(progress) {
      const next = progress === undefined ? currentProgress : progress;
      const key = OfficeBestiary.changeKey(next);
      if (key === lastKey) {
        currentProgress = next;
        return false;
      }
      const spirits = Array.isArray(next?.spirits) ? next.spirits : [];
      const added =
        lastKey === null
          ? []
          : OfficeBestiary.newlyBound(previousSpirits, spirits);
      previousSpirits = spirits.map((spirit) => ({ ...spirit }));
      currentProgress = next;
      lastKey = key;
      markNew(added);
      render();
      return true;
    }

    function open() {
      if (typeof window.openSheet === "function")
        window.openSheet("sheet-bestiary");
      refresh();
    }

    byId("bestiary-search").addEventListener("input", (event) => {
      query = event.target.value;
      render();
    });
    for (const button of byId("bestiary-filters").querySelectorAll("button"))
      button.addEventListener("click", () => {
        filter = button.dataset.bestiaryFilter;
        for (const other of byId("bestiary-filters").children)
          other.setAttribute("aria-pressed", String(other === button));
        render();
      });

    window.officeBestiary = { open, refresh, render };
  })();
}
