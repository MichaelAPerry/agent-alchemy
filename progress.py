"""Achievement rules and progress snapshots for observed runtime activity.

EventStore owns transactional persistence; JSON helpers support legacy import
and the exported progress mirror.
"""
from __future__ import annotations

import json
import math
import secrets
from collections import Counter
import time
from pathlib import Path
from typing import Any, Dict, List, Set

RANKS = (
    (0, "intern"),
    (40, "junior"),
    (150, "staff"),
    (400, "principal"),
    (1200, "distinguished"),
)

CATALOG = [
    {"id": "first_shift", "name": "First Conjuration", "hint": "observe a session begin", "xp": 10},
    {"id": "open_floor", "name": "The Spore Brewer", "hint": "observe an OpenCode session", "xp": 25},
    {"id": "telegram_desk", "name": "Messenger Familiar", "hint": "observe a Telegram session", "xp": 15},
    {"id": "claude_desk", "name": "The Ink Warden", "hint": "observe a Claude Code session", "xp": 25},
    {"id": "two_houses", "name": "Twin Paths", "hint": "observe Hermes and OpenCode activity", "xp": 40},
    {"id": "three_houses", "name": "Threefold Working", "hint": "observe Hermes, OpenCode and Claude Code activity", "xp": 60},
    {"id": "polyglot", "name": "Many Tongues", "hint": "observe 3 distinct runtimes", "xp": 35},
    {"id": "pair_programming", "name": "Paired Adepts", "hint": "2 agents active at once", "xp": 15},
    {"id": "full_floor", "name": "Full Conclave", "hint": "5 agents active at once", "xp": 30},
    {"id": "gold_collar", "name": "Familiar Summoned", "hint": "observe a subagent start", "xp": 20},
    {"id": "swarm", "name": "Circle of Ten", "hint": "10 subagents over a lifetime", "xp": 40},
    {"id": "coffee_break", "name": "First Fifty Sigils", "hint": "50 observed tool calls", "xp": 20},
    {"id": "centurion", "name": "Hundredfold Invocation", "hint": "100 tool calls", "xp": 30},
    {"id": "thousand_cuts", "name": "A Thousand Runes", "hint": "1000 tool calls", "xp": 80},
    {"id": "five_k", "name": "Five Thousand Runes", "hint": "5000 tool calls", "xp": 120},
    {"id": "reader", "name": "The Scribe's Eye", "hint": "25 read or search tools", "xp": 15},
    {"id": "typer", "name": "Runes Inscribed", "hint": "25 write or edit tools", "xp": 15},
    {"id": "browser_tab", "name": "Far-Seeking Mirror", "hint": "15 browse tools", "xp": 15},
    {"id": "shell_jockey", "name": "The Brazen Vessel", "hint": "25 terminal or bash tools", "xp": 15},
    {"id": "toolkit", "name": "Ten Instruments", "hint": "use 10 distinct tools", "xp": 25},
    {"id": "specialist", "name": "Master of One", "hint": "use one tool 50 times", "xp": 25},
    {"id": "red_alert", "name": "Ward at the Threshold", "hint": "observe an approval request", "xp": 10},
    {"id": "fashion", "name": "Gilded Regalia", "hint": "reach Magister rank", "xp": 0},
    {"id": "corner_office", "name": "Inner Sanctum", "hint": "reach Hierophant rank", "xp": 0},
    {"id": "layout_bullpen", "name": "Ten Gatherings", "hint": "observe 10 sessions", "xp": 25},
    {"id": "pet_cat", "name": "The Familiar's Trust", "hint": "observe 50 sessions", "xp": 15},
    {"id": "pet_plant", "name": "Moonleaf Awakened", "hint": "observe your first session", "xp": 0},
    {"id": "pet_dog", "name": "Twilight Companion", "hint": "100 sessions and 50 tools", "xp": 30},
    {"id": "pet_fish", "name": "Scrying Pool", "hint": "25 browse tools", "xp": 20},
    {"id": "workhorse", "name": "Steadfast Hand", "hint": "500 tool calls", "xp": 50},
    {"id": "marathon", "name": "The Long Operation", "hint": "10,000 tool calls", "xp": 80},
    {"id": "codex_desk", "name": "The Brass Golem", "hint": "observe a Codex session", "xp": 25},
    {"id": "arcade_break", "name": "The Crystal Cabinet", "hint": "100 observed tool calls", "xp": 0},
    {"id": "listening_room", "name": "Reliquary Keeper", "hint": "5 recorded sessions", "xp": 0},
    {"id": "helping_hand", "name": "Homunculus Helper", "hint": "observe a subagent start", "xp": 0},
    {"id": "green_thumb", "name": "Living Terrarium", "hint": "25 read or search tool calls", "xp": 0},
    {"id": "measured_work", "name": "Measured Working", "hint": "receive a runtime usage report", "xp": 10},
]

# Each pair shares a silhouette. Its rarer aspect has a distinct palette.
SPIRIT_PAIRS = (
    ("Ophanim", "Eclipse Wheel"), ("Dawn Cub", "Aurora Lion"),
    ("Crystal Seraph", "Obsidian Seraph"), ("Owl Herald", "Midnight Oracle"),
    ("Eye Throne", "Violet Dominion"), ("Sun Swan", "Lunar Swan"),
    ("Brass Guardian", "Jade Sentinel"), ("Comet Cherub", "Nova Cherub"),
    ("Paimon", "Ashen Paimon"), ("Buer", "Verdant Buer"),
    ("Astaroth", "Crowned Astaroth"), ("Orobas", "Ember Orobas"),
)
# Stable save indexes: the original 24 bindings occupy the first slots.
SPIRITS = [dict(name=pair[aspect], rare=bool(aspect),
                house="Angelic" if i < 8 else "Infernal")
           for aspect in range(2) for i, pair in enumerate(SPIRIT_PAIRS)]
GOETIA = """Bael Agares Vassago Samigina Marbas Valefor Amon Barbatos Paimon
Buer Gusion Sitri Beleth Leraje Eligos Zepar Botis Bathin Sallos Purson
Marax Ipos Aim Naberius Glasya-Labolas Bune Ronove Berith Astaroth Forneus
Foras Asmoday Gaap Furfur Marchosias Stolas Phenex Halphas Malphas Raum
Focalor Vepar Sabnock Shax Vine Bifrons Uvall Haagenti Crocell Furcas
Balam Alloces Caim Murmur Orobas Gremory Ose Amy Orias Vapula Zagan
Valac Andras Haures Andrealphus Cimejes Amdusias Belial Decarabia Seere
Dantalion Andromalius""".split()
existing_names = {s["name"] for s in SPIRITS}
for number, name in enumerate(GOETIA, 1):
    if name not in existing_names:
        SPIRITS.append(dict(name=name, rare=number % 4 == 0, house="Infernal"))

# Original orders of the chamber. Order and epithet are part of each identity.
for order in ("Kite", "Vigil", "Chalice", "Moth", "Hart", "Heron", "Throne", "Cantor", "Drake"):
    for mantle in ("Pearl", "Cinder", "Tide", "Thorn", "Frost", "Amber", "Dusk", "Star"):
        SPIRITS.append(dict(name=f"{mantle} {order}", rare=mantle in ("Dusk", "Star"), house="Angelic"))
for index, spirit in enumerate(SPIRITS):
    spirit["sprite"] = index
SPIRIT_POOLS = {rare: [i for i, spirit in enumerate(SPIRITS) if spirit["rare"] == rare]
                for rare in (False, True)}
COLLECTION_GOALS = (("first_binding", "First Binding", 1),
                    ("spirit_circle", "Circle Keeper", 6),
                    ("grimoire", "Keeper of the Grimoire", 12),
                    ("complete_codex", "The Complete Codex", len(SPIRITS)))
for aid, name, target in COLLECTION_GOALS:
    CATALOG.append(dict(id=aid, name=name, hint=f"Collect {target} distinct spirits", xp=target * 5))

def _event_time(value):
    if type(value) not in (int, float):
        return None
    try:
        return float(value) if math.isfinite(value) else None
    except (TypeError, ValueError, OverflowError):
        return None


def _normalize_spirit_log(value):
    records = []
    for item in value if isinstance(value, list) else []:
        if not isinstance(item, dict):
            continue
        index = item.get("spirit")
        if type(index) is not int:
            try:
                index = int(str(index).strip())
            except (TypeError, ValueError):
                continue
        if not 0 <= index < len(SPIRITS):
            continue
        records.append({
            "spirit": index,
            "at": _event_time(item.get("at")),
            "platform": item.get("platform") if isinstance(item.get("platform"), str) else "",
            "session": item.get("session") if isinstance(item.get("session"), str) else "",
            "tool": item.get("tool") if isinstance(item.get("tool"), str) else "",
            "rare": bool(SPIRITS[index]["rare"]),
            "seal": bool(item.get("seal")),
        })
    return records[-200:]


def _normalize_spirit_seen(value):
    seen = {}
    for key, record in (value.items() if isinstance(value, dict) else []):
        try:
            index = int(str(key).strip())
        except (TypeError, ValueError):
            continue
        if not 0 <= index < len(SPIRITS) or not isinstance(record, dict):
            continue
        first = _event_time(record.get("first"))
        last = _event_time(record.get("last"))
        if first is not None and last is not None and first > last:
            first, last = last, first
        seen[str(index)] = {"first": first, "last": last}
    return seen


def _normalize_bestiary(data):
    log = _normalize_spirit_log(data.get("spirit_log"))
    seen = _normalize_spirit_seen(data.get("spirit_seen"))
    changed = data.get("spirit_log") != log or data.get("spirit_seen") != seen
    if changed:
        data["spirit_log"] = log
        data["spirit_seen"] = seen
    return changed


def observe_binding(data, event):
    sid = event.get("session_id")
    if not isinstance(sid, str) or not sid:
        return
    kind = event.get("event")
    active = data.setdefault("active_bindings", {})
    if kind in ("session_idle", "session_end", "session_error"):
        active.pop(sid, None)
        return
    if kind != "tool_start":
        return
    turn = event.get("turn_id") or ""
    if sid in active and (not turn or active[sid] == turn):
        return
    active[sid] = turn
    seals = len(data.get("unlocks", {})) // 5
    guaranteed = seals > data.get("spent_seals", 0)
    if guaranteed:
        data["spent_seals"] = data.get("spent_seals", 0) + 1
    pool = SPIRIT_POOLS[guaranteed or secrets.randbelow(5) == 0]
    index = pool[secrets.randbelow(len(pool))]
    counts = data.setdefault("spirit_counts", {})
    key = str(index)
    previous_count = counts.get(key, 0)
    counts[key] = previous_count + 1
    data["last_spirit"] = index
    at = _event_time(event.get("ts"))
    platform = event.get("platform") if isinstance(event.get("platform"), str) else ""
    tool = event.get("tool_name") if isinstance(event.get("tool_name"), str) else ""
    log = _normalize_spirit_log(data.get("spirit_log"))
    log.append({
        "spirit": index,
        "at": at,
        "platform": platform,
        "session": sid,
        "tool": tool,
        "rare": bool(SPIRITS[index]["rare"]),
        "seal": bool(guaranteed),
    })
    data["spirit_log"] = log[-200:]
    seen = _normalize_spirit_seen(data.get("spirit_seen"))
    previous = seen.get(key) or {"first": None, "last": None}
    if at is not None:
        if previous["first"] is None and previous_count == 0:
            previous["first"] = at
        elif previous["first"] is not None:
            previous["first"] = min(previous["first"], at)
        previous["last"] = at if previous["last"] is None else max(previous["last"], at)
    seen[key] = {"first": previous["first"], "last": previous["last"]}
    data["spirit_seen"] = seen
    for aid, _, target in COLLECTION_GOALS:
        if len(counts) >= target:
            _unlock(data, aid)

# Visible room rewards, kept alongside the event-driven achievement catalog.
REWARDS = {
    "fashion": "Gilded ritual vessels",
    "corner_office": "Gold leaf sanctuary trim",
    "layout_bullpen": "Expanded summoning chamber",
    "pet_cat": "A familiar asleep by the hearth",
    "pet_plant": "Moonleaf in the apothecary",
    "pet_dog": "A second interactive familiar",
    "pet_fish": "A scrying pool in the lounge",
    "coffee_break": "Warmth from the athanor",
    "arcade_break": "An enchanted crystal cabinet",
    "listening_room": "A spirit reliquary",
    "helping_hand": "A homunculus assistant",
    "green_thumb": "Fireflies in the living terrarium",
    "workhorse": "Focus alcove with task-board access",
    "toolkit": "A cabinet of instruments and saved history",
}


def _empty() -> Dict[str, Any]:
    return {
        "xp": 0,
        "stats": {
            "tools": 0,
            "sessions": 0,
            "subagents": 0,
            "approvals": 0,
            "reads": 0,
            "writes": 0,
            "browses": 0,
            "shells": 0,
            "max_concurrent": 0,
            "platforms": [],
            "errors": 0,
            "by_tool": {},
            "by_platform": {},
        },
        "unlocks": {},
        "legacy_cosmetics": [],
        "last_ts": 0.0,
        "active_bindings": {}, "spirit_counts": {}, "last_spirit": None, "spent_seals": 0,
        "spirit_log": [], "spirit_seen": {},
        "last_ts_counts": {},
        "recent": [],
    }


def normalize_achievements(data: Dict[str, Any]) -> bool:
    """Remove retired records without changing earned XP, stats or cursors.

    Active IDs remain earned even when an old display record is incomplete.
    Names and hints come from the current catalog; acquisition times are kept.
    A retired weather_storm unlock keeps its lamp appearance without granting
    the replacement work milestone. No other legacy cosmetic is admitted.
    The caller persists changes in its existing transaction.
    """
    catalog = {badge["id"]: badge for badge in CATALOG}
    previous = data.get("unlocks")
    previous_cosmetics = data.get("legacy_cosmetics")
    had_lamp = isinstance(previous, dict) and "weather_storm" in previous
    kept_lamp = isinstance(previous_cosmetics, list) and "storm_lamp" in previous_cosmetics
    legacy_cosmetics = ["storm_lamp"] if had_lamp or kept_lamp else []
    unlocks = {}
    for aid, record in (previous.items() if isinstance(previous, dict) else []):
        if aid not in catalog:
            continue
        at = record.get("at") if isinstance(record, dict) else None
        try:
            valid_time = type(at) in (int, float) and math.isfinite(at)
        except (ValueError, OverflowError):
            valid_time = False
        unlocks[aid] = {"at": at if valid_time else None, "name": catalog[aid]["name"]}

    recent = []
    seen = set()
    previous_recent = data.get("recent")
    for record in reversed(previous_recent if isinstance(previous_recent, list) else []):
        aid = record.get("id") if isinstance(record, dict) else None
        if not isinstance(aid, str) or aid not in unlocks or aid in seen:
            continue
        seen.add(aid)
        recent.append({"id": aid, "name": catalog[aid]["name"],
                       "hint": catalog[aid]["hint"], "at": unlocks[aid]["at"]})
        if len(recent) == 8:
            break
    recent.reverse()
    bestiary_changed = _normalize_bestiary(data)
    changed = (previous != unlocks or previous_recent != recent
               or previous_cosmetics != legacy_cosmetics or bestiary_changed)
    if changed:
        data["unlocks"] = unlocks
        data["recent"] = recent
        data["legacy_cosmetics"] = legacy_cosmetics
    return changed


def load(path: Path) -> Dict[str, Any]:
    try:
        if path.exists():
            data = json.loads(path.read_text(encoding="utf-8"))
            base = _empty()
            base.update({k: data.get(k, base[k]) for k in base})
            base["stats"] = {**_empty()["stats"], **(data.get("stats") or {})}
            if "last_ts_counts" not in data:
                base["last_ts_counts"] = None
            normalize_achievements(base)
            return base
    except Exception:
        pass
    return _empty()


def save(path: Path, data: Dict[str, Any]) -> None:
    try:
        data = dict(data)
        normalize_achievements(data)
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(data, indent=2), encoding="utf-8")
        tmp.replace(path)
    except Exception:
        pass


def rank_for(xp: int) -> str:
    name = RANKS[0][1]
    for need, label in RANKS:
        if xp >= need:
            name = label
    return name


def cosmetics_for(xp: int, unlocks: Dict[str, Any]) -> List[str]:
    out = []
    r = rank_for(xp)
    if r in ("staff", "principal", "distinguished"):
        out.append("mug")
    if r in ("principal", "distinguished"):
        out.append("gold_monitor")
    if r == "distinguished":
        out.append("crown")
    if "pet_plant" in unlocks:
        out.append("fern")
    if "pet_dog" in unlocks:
        out.append("gitcat")   # legacy badge id; reward is a second cat
    if "pet_fish" in unlocks:
        out.append("fish_tank")
    if "pet_cat" in unlocks:
        out.append("office_cat")
    if "coffee_break" in unlocks:
        out.append("storm_lamp")
    for badge, cosmetic in (("arcade_break", "arcade_glow"),
                            ("listening_room", "vinyl_spin"),
                            ("helping_hand", "robot_wave"),
                            ("green_thumb", "terrarium_glow")):
        if badge in unlocks:
            out.append(cosmetic)
    return out


def _unlock(data: Dict[str, Any], aid: str) -> None:
    if aid in data["unlocks"]:
        return
    meta = next((c for c in CATALOG if c["id"] == aid), None)
    if not meta:
        return
    now = time.time()
    data["unlocks"][aid] = {"at": now, "name": meta["name"]}
    data["xp"] = int(data.get("xp") or 0) + int(meta.get("xp") or 0)
    rec = data.setdefault("recent", [])
    rec.append({"id": aid, "name": meta["name"], "hint": meta["hint"], "at": now})
    data["recent"] = rec[-8:]


def _runtime_family(platform: str) -> str:
    platform = platform.strip().lower().replace("_", "-").replace(" ", "-")
    return {"cli": "hermes", "telegram": "hermes", "gateway": "hermes",
            "hermes-cli": "hermes", "claude-code": "claude", "codex-cli": "codex"}.get(platform, platform)


def ingest(data: Dict[str, Any], events: List[Dict[str, Any]], *,
           new_batch: bool = False) -> Dict[str, Any]:
    """Apply events; ``new_batch`` requires a transactional receipt cursor.

    The timestamp boundary is retained only for importing legacy progress.
    A durable inbox consumer already knows which records are new, so every
    record in its batch counts even when its producer clock goes backwards.
    """
    last = float(data.get("last_ts") or 0)
    stats = data["stats"]
    plats: Set[str] = set(stats.get("platforms") or [])
    newest = last
    previous_counts = data.get("last_ts_counts")
    boundary_counts = Counter()
    newest_counts = Counter()

    READ = {"read_file", "search_files", "skill_view", "read", "glob", "grep", "list", "Read", "Grep", "Glob"}
    WRITE = {"write_file", "patch", "skill_manage", "edit", "write", "apply_patch", "Edit", "Write"}
    BROWSE = {"web_search", "web_extract", "browser_navigate", "webfetch", "websearch", "WebFetch", "WebSearch"}
    SHELL = {"terminal", "execute_code", "process", "bash", "Bash"}

    # Tool names arrive with runtime-specific casing ("Read" vs "read");
    # fold stored counts into one lowercase bucket per tool so a single
    # tool is never listed twice.
    by_tool = {}
    for stored_name, stored_count in (stats.get("by_tool") or {}).items():
        stored_key = str(stored_name).strip().lower()
        if stored_key:
            by_tool[stored_key] = int(by_tool.get(stored_key) or 0) + int(stored_count or 0)
    by_plat = dict(stats.get("by_platform") or {})

    for ev in events:
        try:
            ts = float(ev.get("ts") or 0)
        except (TypeError, ValueError, OverflowError):
            continue
        if not math.isfinite(ts):
            continue
        if new_batch:
            # Durable receipts already own replay identity. Retaining serialized
            # bodies here would duplicate history outside its retention limit.
            newest = max(newest, ts)
        else:
            if ts < last:
                continue
            identity = json.dumps(ev, sort_keys=True, separators=(",", ":"))
            if ts > newest:
                newest = ts
                newest_counts.clear()
            if ts == newest:
                newest_counts[identity] += 1
            if ts == last:
                boundary_counts[identity] += 1
                # Existing stores without a boundary cursor have already counted
                # their final timestamp. Track it only for legacy ingestion.
                if previous_counts is None or boundary_counts[identity] <= previous_counts.get(identity, 0):
                    continue
        observe_binding(data, ev)
        kind = ev.get("event")
        if kind == "tasks_update":
            # A source plan is observation metadata, not performed work. Keep
            # the legacy replay cursor above, but do not count its runtime,
            # event totals, or award cross-runtime achievements and XP.
            continue
        plat = str(ev.get("platform") or "")
        if plat:
            plats.add(plat)
            by_plat[plat] = int(by_plat.get(plat) or 0) + 1
        if kind == "session_start":
            runtime = _runtime_family(plat)
            stats["sessions"] = int(stats.get("sessions") or 0) + 1
            data["xp"] = int(data.get("xp") or 0) + 5
            _unlock(data, "first_shift")
            if runtime == "opencode":
                _unlock(data, "open_floor")
            if plat.strip().lower() == "telegram":
                _unlock(data, "telegram_desk")
            if runtime == "claude":
                _unlock(data, "claude_desk")
            if runtime == "codex":
                _unlock(data, "codex_desk")
        elif kind == "tool_start":
            stats["tools"] = int(stats.get("tools") or 0) + 1
            data["xp"] = int(data.get("xp") or 0) + 1
            tool = str(ev.get("tool_name") or "")
            if tool:
                tool_key = tool.strip().lower()
                if tool_key:
                    by_tool[tool_key] = int(by_tool.get(tool_key) or 0) + 1
            if tool in READ:
                stats["reads"] = int(stats.get("reads") or 0) + 1
            elif tool in WRITE:
                stats["writes"] = int(stats.get("writes") or 0) + 1
            elif tool in BROWSE:
                stats["browses"] = int(stats.get("browses") or 0) + 1
            elif tool in SHELL:
                stats["shells"] = int(stats.get("shells") or 0) + 1
        elif kind == "tool_end" and ev.get("status") == "error":
            stats["errors"] = int(stats.get("errors") or 0) + 1
        elif kind == "subagent_start":
            stats["subagents"] = int(stats.get("subagents") or 0) + 1
            data["xp"] = int(data.get("xp") or 0) + 8
            _unlock(data, "gold_collar")
        elif kind == "approval_request":
            stats["approvals"] = int(stats.get("approvals") or 0) + 1
            data["xp"] = int(data.get("xp") or 0) + 3
            _unlock(data, "red_alert")

    stats["by_tool"] = by_tool
    stats["by_platform"] = by_plat
    stats["platforms"] = sorted(plats)
    runtimes = {_runtime_family(platform) for platform in plats} - {""}
    if {"hermes", "opencode"} <= runtimes:
        _unlock(data, "two_houses")
    if {"hermes", "opencode", "claude"} <= runtimes:
        _unlock(data, "three_houses")
    if len(runtimes) >= 3:
        _unlock(data, "polyglot")
    if int(stats.get("tools") or 0) >= 50:
        _unlock(data, "coffee_break")
    if int(stats.get("tools") or 0) >= 100:
        _unlock(data, "centurion")
    if int(stats.get("tools") or 0) >= 500:
        _unlock(data, "workhorse")
    if int(stats.get("tools") or 0) >= 1000:
        _unlock(data, "thousand_cuts")
    if int(stats.get("tools") or 0) >= 5000:
        _unlock(data, "five_k")
    if int(stats.get("reads") or 0) >= 25:
        _unlock(data, "reader")
    if int(stats.get("writes") or 0) >= 25:
        _unlock(data, "typer")
    if int(stats.get("browses") or 0) >= 15:
        _unlock(data, "browser_tab")
    if int(stats.get("browses") or 0) >= 25:
        _unlock(data, "pet_fish")
    if (int(stats.get("sessions") or 0) >= 100) and (int(stats.get("tools") or 0) >= 50):
        _unlock(data, "pet_dog")
    if int(stats.get("shells") or 0) >= 25:
        _unlock(data, "shell_jockey")
    if int(stats.get("subagents") or 0) >= 10:
        _unlock(data, "swarm")
    if len(by_tool) >= 10:
        _unlock(data, "toolkit")
    if any(int(v) >= 50 for v in by_tool.values()):
        _unlock(data, "specialist")
    rk = rank_for(int(data.get("xp") or 0))
    if rk in ("staff", "principal", "distinguished"):
        _unlock(data, "fashion")
    if rk in ("principal", "distinguished"):
        _unlock(data, "corner_office")
    if int(stats.get("sessions") or 0) >= 10:
        _unlock(data, "layout_bullpen")
    if int(stats.get("sessions") or 0) >= 50:
        _unlock(data, "pet_cat")
    if int(stats.get("tools") or 0) >= 10000:
        _unlock(data, "marathon")
    if int(stats.get("sessions") or 0) >= 1:
        _unlock(data, "pet_plant")
    for badge, stat, threshold in (("arcade_break", "tools", 100),
                                   ("listening_room", "sessions", 5),
                                   ("helping_hand", "subagents", 1),
                                   ("green_thumb", "reads", 25),
                                   ("measured_work", "usage_reports", 1)):
        if int(stats.get(stat) or 0) >= threshold:
            _unlock(data, badge)

    data["stats"] = stats
    data["last_ts"] = newest
    if new_batch:
        data["last_ts_counts"] = {}
    elif newest_counts:
        data["last_ts_counts"] = dict(newest_counts)
    return data


def apply_live(data: Dict[str, Any], live_count: int) -> None:
    stats = data["stats"]
    if live_count > int(stats.get("max_concurrent") or 0):
        stats["max_concurrent"] = live_count
    if live_count >= 2:
        _unlock(data, "pair_programming")
    if live_count >= 5:
        _unlock(data, "full_floor")


def snapshot(data: Dict[str, Any]) -> Dict[str, Any]:
    data = dict(data)
    normalize_achievements(data)
    xp = int(data.get("xp") or 0)
    nxt = None
    for need, label in RANKS:
        if xp < need:
            nxt = {"rank": label, "need": need}
            break
    stats = data.get("stats") or {}
    by_tool = stats.get("by_tool") or {}
    plats = set(stats.get("platforms") or [])
    cosmetics = cosmetics_for(xp, data.get("unlocks") or {})
    cosmetics.extend(item for item in data["legacy_cosmetics"] if item not in cosmetics)
    collection_progress = {aid: min(100, len(data.get("spirit_counts", {})) * 100 // target)
                           for aid, _, target in COLLECTION_GOALS}
    seen = data.get("spirit_seen") or {}
    spirits = []
    for i, spirit in enumerate(SPIRITS):
        record = seen.get(str(i)) if isinstance(seen, dict) else None
        first = record.get("first") if isinstance(record, dict) else None
        last = record.get("last") if isinstance(record, dict) else None
        spirits.append(dict(spirit, count=data.get("spirit_counts", {}).get(str(i), 0),
                            first=first, last=last))
    spirit_log = [
        {key: record.get(key) for key in
         ("spirit", "at", "platform", "tool", "rare", "seal")}
        for record in reversed((data.get("spirit_log") or [])[-50:])
    ]
    return {
        "spirits": spirits,
        "spirit_log": spirit_log,
        "last_spirit": data.get("last_spirit"),
        "seals": max(0, len(data["unlocks"]) // 5 - data.get("spent_seals", 0)),
        "xp": xp,
        "rank": rank_for(xp),
        "next": nxt,
        "stats": stats,
        "cosmetics": cosmetics,
        "unlocks": [
            {"id": k, "name": v.get("name") or k, "at": v.get("at")}
            for k, v in sorted((data.get("unlocks") or {}).items(), key=lambda kv: kv[1].get("at") or 0)
        ],
        "recent": data.get("recent") or [],
        "catalog": [
            {"id": c["id"], "name": c["name"], "hint": c["hint"],
             "xp": c["xp"], "reward": REWARDS.get(c["id"]),
             "have": c["id"] in (data.get("unlocks") or {}),
             "progress": 100 if c["id"] in (data.get("unlocks") or {}) else collection_progress.get(c["id"], _progress_for(c["id"], stats, xp, plats, by_tool))}
            for c in CATALOG
        ],
    }


def _progress_for(badge_id: str, stats: Dict[str, Any], xp: int,
                  plats: set, by_tool: dict) -> int:
    """Return 0..100 progress for a badge so the front-end can show a bar."""
    def pct(num: int, den: int) -> int:
        # Round down so 100% always means the stated threshold was reached.
        return min(100, max(0, num * 100 // max(1, den)))

    tools = int(stats.get("tools") or 0)
    sessions = int(stats.get("sessions") or 0)
    reads = int(stats.get("reads") or 0)
    writes = int(stats.get("writes") or 0)
    browses = int(stats.get("browses") or 0)
    shells = int(stats.get("shells") or 0)
    subs = int(stats.get("subagents") or 0)
    rk = rank_for(xp)
    runtimes = {_runtime_family(platform) for platform in plats} - {""}
    return {
        "first_shift": 100 if sessions >= 1 else 0,
        "open_floor": 100 if "opencode" in runtimes else 0,
        "telegram_desk": 100 if any(p.strip().lower() == "telegram" for p in plats) else 0,
        "claude_desk": 100 if "claude" in runtimes else 0,
        "two_houses": pct(len(runtimes & {"hermes", "opencode"}), 2),
        "three_houses": pct(len(runtimes & {"hermes", "opencode", "claude"}), 3),
        "polyglot": pct(len(runtimes), 3),
        "pair_programming": pct(int(stats.get("max_concurrent") or 0),2),
        "full_floor": pct(int(stats.get("max_concurrent") or 0),5),
        "gold_collar": pct(subs,1),
        "swarm": pct(subs,10),
        "coffee_break": pct(tools,50),
        "centurion": pct(tools,100),
        "thousand_cuts": pct(tools,1000),
        "five_k": pct(tools,5000),
        "reader": pct(reads,25),
        "typer": pct(writes,25),
        "browser_tab": pct(browses,15),
        "shell_jockey": pct(shells,25),
        "toolkit": pct(len(by_tool),10),
        "specialist": pct(max(int(v) for v in by_tool.values()) if by_tool else 0, 50),
        "red_alert": pct(int(stats.get("approvals") or 0),1),
        "fashion": 100 if rk in ("staff","principal","distinguished") else pct(xp,150),
        "corner_office": 100 if rk in ("principal","distinguished") else pct(xp,400),
        "layout_bullpen": pct(sessions,10),
        "pet_cat": pct(sessions,50),
        "pet_plant": 100 if sessions >= 1 else 0,
        "pet_dog": min(pct(sessions,100), pct(tools,50)),
        "pet_fish": pct(browses,25),
        "workhorse": pct(tools,500),
        "marathon": pct(tools,10000),
        "codex_desk": 100 if "codex" in runtimes else 0,
        "arcade_break": pct(tools,100),
        "listening_room": pct(sessions,5),
        "helping_hand": pct(subs,1),
        "green_thumb": pct(reads,25),
        "measured_work": pct(int(stats.get("usage_reports") or 0),1),
    }.get(badge_id, 0)
