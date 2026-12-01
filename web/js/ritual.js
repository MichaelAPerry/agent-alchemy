/* The Summoning Chamber and its resting circle. */
"use strict";
const OfficeRitual = (() => {
  const quarters = [
    {
      direction: "N",
      element: "EARTH",
      angle: -Math.PI / 2,
      color: "#b4c188",
      sprite: 4,
      art: "earth-gnome.svg",
    },
    {
      direction: "E",
      element: "AIR",
      angle: 0,
      color: "#ebce79",
      sprite: 5,
      art: "air-sylph.svg",
    },
    {
      direction: "S",
      element: "FIRE",
      angle: Math.PI / 2,
      color: "#ee947e",
      sprite: 6,
      art: "fire-salamander.svg",
    },
    {
      direction: "W",
      element: "WATER",
      angle: Math.PI,
      color: "#8cbdd8",
      sprite: 7,
      art: "water-undine.svg",
    },
  ];
  const images = new Map();
  const atlas = new Image();
  atlas.src = "assets/ritual/chamber-characters.png";
  const summonAtlas = new Image();
  summonAtlas.onload = () =>
    window.dispatchEvent(new Event("officealchemyassetsready"));
  summonAtlas.src = "assets/ritual/chamber-bestiary.png";
  function asset(name) {
    if (!images.has(name)) {
      const image = new Image();
      image.src = "assets/ritual/" + name;
      images.set(name, image);
    }
    const image = images.get(name);
    return image.complete && image.naturalWidth ? image : null;
  }

  function layout(assigned, narrow, visible) {
    const count = 1 + (assigned.at(-1)?.slot ?? -1);
    const rings = Math.max(1, Math.ceil(count / 8));
    const w = (narrow ? 340 : 440) + (rings - 1) * 116;
    const h = (narrow ? 350 : 334) + (rings - 1) * 104;
    const circle = { x: w / 2, y: h / 2 + 10, radius: narrow ? 57 : 68 };
    const seats = assigned
      .filter(({ a }) => visible(a))
      .map(({ a, slot }) => {
        const ring = Math.floor(slot / 8);
        const angle =
          (-Math.PI * 3) / 4 +
          (slot % 8) * (Math.PI / 4) +
          ((ring % 2) * Math.PI) / 8;
        const dx = Math.cos(angle),
          dy = Math.sin(angle);
        const x = circle.x + dx * ((narrow ? 96 : 121) + ring * 54);
        const y = circle.y + dy * ((narrow ? 94 : 104) + ring * 50);
        const facing =
          Math.abs(dx) > Math.abs(dy)
            ? dx > 0
              ? "left"
              : "right"
            : dy > 0
              ? "up"
              : "down";
        return { a, slot, x: x - 20, y: y - 13, facing };
      });
    return {
      w,
      h,
      circle,
      seats,
      workstations: seats,
      columns: 8,
      rows: rings,
    };
  }

  function ring(ctx, x, y, radius, color, width = 1) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  function emblem(ctx, x, y, size, quarter) {
    const up = ["AIR", "FIRE"].includes(quarter.element) ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(x, y + up * size);
    ctx.lineTo(x - size, y - up * size * 0.65);
    ctx.lineTo(x + size, y - up * size * 0.65);
    ctx.closePath();
    if (["AIR", "EARTH"].includes(quarter.element)) {
      ctx.moveTo(x - size * 0.74, y + up * 0.1);
      ctx.lineTo(x + size * 0.74, y + up * 0.1);
    }
    ctx.strokeStyle = quarter.color;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function visitor(ctx, name, x, y, width, opacity) {
    const image = asset(name);
    if (!image) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(image, x - width / 2, y - width * 1.25, width, width * 1.25);
    ctx.restore();
  }

  function elemental(ctx, index, x, y, width, opacity) {
    if (!atlas.complete || !atlas.naturalWidth) return;
    const cellW = atlas.naturalWidth / 4;
    const cellH = atlas.naturalHeight / 2;
    const column = index % 4;
    const row = Math.floor(index / 4);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      atlas,
      column * cellW,
      row * cellH,
      cellW,
      cellH,
      x - width / 2,
      y - width,
      width,
      width,
    );
    ctx.restore();
  }

  const pillarOffset = (room) => Math.min(138, room.w / 2 - 82);
  function fixtures(room) {
    const { x } = room.circle;
    const left = 44 - 24,
      right = room.w - 44 - 24;
    return [
      ...[-1, 1].map((side) => ({
        x: x + side * pillarOffset(room) - 12,
        y: 22,
        w: 24,
        h: 70,
      })),
      ...[left, right].flatMap((dx) =>
        [99, room.h - 74].map((ground) => ({
          x: dx,
          y: ground - 46,
          w: 48,
          h: 54,
        })),
      ),
    ];
  }

  function spiritArt(ctx, spirit, x, y, size) {
    if (!summonAtlas.naturalWidth) return;
    ctx.drawImage(
      summonAtlas,
      (spirit.sprite % 16) * 64,
      Math.floor(spirit.sprite / 16) * 64,
      64,
      64,
      Math.round(x - size / 2),
      Math.round(y - size / 2),
      size,
      size,
    );
  }

  // The latest binding holds the center. While agents work, bound spirits from
  // the collection take the six points of the seal and change every half minute.
  const CONCLAVE_SECONDS = 30;
  function conclave(active, time) {
    const spirits = progress?.spirits || [];
    const bound = spirits.filter(
      (s, i) => s.count && i !== progress.last_spirit,
    );
    const count = Math.min(6, bound.length, active * 2);
    const start = Math.floor(time / CONCLAVE_SECONDS) * count;
    return Array.from(
      { length: count },
      (_, i) => bound[(start + i) % bound.length],
    );
  }

  function summon(ctx, scene, room, active, binding) {
    if (!summonAtlas.naturalWidth) return;
    const { x, y, radius } = room.circle;
    const time = scene.time;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const fade = Math.min(
      1,
      (time % CONCLAVE_SECONDS) / 1.5,
      (CONCLAVE_SECONDS - (time % CONCLAVE_SECONDS)) / 1.5,
    );
    for (const [i, spirit] of conclave(active, time).entries()) {
      // Fill opposite points first so a small group still looks balanced.
      const point = [0, 3, 1, 4, 2, 5][i];
      const angle = -Math.PI / 2 + (point * Math.PI) / 3;
      ctx.globalAlpha = 0.9 * Math.max(0, fade);
      if (spirit === binding?.spirit) continue;
      spiritArt(
        ctx,
        spirit,
        x + Math.cos(angle) * radius * 0.6,
        y +
          Math.sin(angle) * radius * 0.6 +
          Math.round(Math.sin(time * 1.6 + i) * 1.5),
        25,
      );
    }
    ctx.globalAlpha = 1;
    const spirit = progress?.spirits?.[progress.last_spirit];
    if (spirit && !binding) {
      spiritArt(ctx, spirit, x, y + Math.round(Math.sin(time * 2) * 2), 46);
      if (!active)
        scene.text(
          spirit.name,
          x,
          y + 32,
          spirit.rare ? "#dac7ff" : "#efd59b",
          5,
          "center",
        );
    }
    ctx.restore();
  }

  // The screen-space pass follows agents and furniture, so the rare veil covers
  // the whole room while the waiting alerts still paint above it.
  let ceremonyLayer;
  function alerts(ctx, room, { scale, ox, oy }) {
    if (ceremonyLayer?.room === room) {
      const { scene, binding, active } = ceremonyLayer;
      OfficeCeremony.draw(
        ctx,
        scene,
        room,
        quarters[binding.quarter],
        binding,
        active,
        spiritArt,
      );
    }
    for (const { a, x, y } of room.seats) {
      if (a.status !== "waiting") continue;
      const px = ox + (x + 35) * scale,
        py = oy + (y - 8) * scale;
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, Math.PI * 2);
      ctx.fillStyle = "#ffd28c";
      ctx.fill();
      ctx.fillStyle = "#2a1c12";
      ctx.font = '700 14px "Geist", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", px, py + 1);
    }
  }

  function floor(scene, room) {
    const ctx = scene.ctx,
      { x, y, radius } = room.circle;
    const time = scene.time;
    const lit = scene.settings.room_lights !== false;
    const active = new Set(
      room.seats
        .filter(({ a }) => ["working", "thinking"].includes(a.status))
        .map(({ a }) => a.id),
    );
    const binding = OfficeCeremony.update(scene, progress);
    ceremonyLayer = binding
      ? { scene, room, binding, active: active.size }
      : null;
    ctx.save();
    const darkPillar = OfficeAlchemy.roomArt("column-dark");
    const lightPillar = OfficeAlchemy.roomArt("column-light");
    if (darkPillar && lightPillar) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(darkPillar, x - pillarOffset(room) - 11, 22, 23, 68);
      ctx.drawImage(lightPillar, x + pillarOffset(room) - 12, 22, 23, 68);
    } else {
      for (const [offset, body, highlight] of [
        [-33, "#1a1925", "#7f708e"],
        [33, "#a99d8a", "#ebd8ac"],
      ]) {
        const px = x + offset;
        scene.rect(px - 4, 24, 8, 1, "#d6b774");
        scene.rect(px - 6, 25, 12, 1, highlight);
        scene.rect(px - 7, 26, 14, 2, body);
        scene.rect(px - 6, 27, 12, 1, "#d6b774");
        scene.rect(px - 5, 28, 10, 2, body);
        scene.rect(px - 4, 29, 8, 1, highlight);
        scene.rect(px - 5, 31, 10, 27, body);
        scene.rect(px - 4, 33, 2, 22, highlight);
        scene.rect(px - 7, 30, 14, 3, "#b19461");
        scene.rect(px - 7, 56, 14, 3, "#806946");
      }
    }

    // The seal is the one luminous thing in a quiet room.
    const power = active.size ? 1 : 0.45;
    const breath = power * (0.85 + 0.15 * Math.sin(time * 1.5));
    const halo = ctx.createRadialGradient(x, y, 4, x, y, radius + 44);
    halo.addColorStop(0, `rgba(214, 138, 92, ${0.5 * breath})`);
    halo.addColorStop(0.5, `rgba(146, 72, 92, ${0.34 * breath})`);
    halo.addColorStop(1, "rgba(146, 72, 92, 0)");
    ctx.fillStyle = "#1b1722";
    ctx.beginPath();
    ctx.arc(x, y, radius + 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, radius + 44, 0, Math.PI * 2);
    ctx.fill();
    ring(ctx, x, y, radius + 11, "#e0b466", 1.5);
    ring(ctx, x, y, radius, "#b8955a");
    ring(ctx, x, y, radius * 0.4, "#8e7449");
    ctx.save();
    ctx.translate(x, y);
    // Planetary and zodiac glyphs travel between the two outer rings.
    const glyphs =
      "\u2644\u2643\u2642\u2609\u2640\u263f\u263d\u2648\u2649\u264a\u264b\u264c\u264d\u264e\u264f\u2650\u2651\u2652\u2653";
    ctx.font = "7px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#e9c98a";
    ctx.globalAlpha = 0.5 + 0.5 * breath;
    for (let i = 0; i < glyphs.length; i++) {
      ctx.save();
      ctx.rotate((i / glyphs.length) * Math.PI * 2 + time * 0.03);
      ctx.fillText(glyphs[i] + "\ufe0e", 0, -radius - 5.5);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    for (const rotation of [0, Math.PI]) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const angle = rotation + (i * Math.PI * 2) / 3 - Math.PI / 2;
        ctx.lineTo(
          Math.cos(angle) * (radius - 1),
          Math.sin(angle) * (radius - 1),
        );
      }
      ctx.closePath();
      ctx.strokeStyle = "#e0b466";
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = 0.45 + 0.5 * breath;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    for (const q of quarters) {
      const dx = Math.cos(q.angle),
        dy = Math.sin(q.angle);
      const px = x + dx * (radius + 20),
        py = y + dy * (radius + 20);
      ring(ctx, px, py, 7, q.color);
      emblem(ctx, px, py, 3.3, q);
      scene.text(
        q.direction,
        px,
        py + (dy < 0 ? -10 : 13),
        q.color,
        4,
        "center",
      );
    }

    for (const { a, x: sx, y: sy } of room.seats) {
      const px = sx + 20,
        py = sy + 13;
      const color = STATUS_COLORS[a.status] || "#b4a07d";
      ring(ctx, px, py, 13, scene.focus === a.id ? "#f4dab0" : color + "85");
      if (a.status === "waiting") {
        continue;
      }
      if (!active.has(a.id)) continue;
      const direction = Math.atan2(py - y, px - x);
      const endX = x + Math.cos(direction) * (radius - 5);
      const endY = y + Math.sin(direction) * (radius - 5);
      const phase = (time * 0.85 + (px + py) * 0.01) % 1;
      const reading = /read|brows|search/.test(
        String(a.activity || a.tool || "").toLowerCase(),
      );
      const delegated =
        a.kind === "subagent" || /delegat/.test(String(a.activity || ""));
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(
        (px + endX) / 2 + 8,
        (py + endY) / 2 - 9,
        endX,
        endY,
      );
      ctx.strokeStyle = color + "58";
      ctx.setLineDash(reading ? [1, 4] : delegated ? [4, 2, 1, 2] : [4, 3]);
      ctx.lineDashOffset = -phase * 14;
      ctx.stroke();
      ctx.setLineDash([]);
      const tipX = px + (endX - px) * phase;
      const tipY = py + (endY - py) * phase;
      if (reading) scene.text("✦", tipX, tipY, "#cbd3fa", 6, "center");
      else {
        scene.rect(tipX - 1, tipY - 1, 3, 3, color);
        if (delegated) scene.rect(tipX + 4, tipY + 3, 2, 2, color);
      }
    }

    const turn = binding ? binding.ring * (1 - binding.settle) : 0;
    for (const [i, q] of quarters.entries()) {
      // The four dancers keep their quarter's horizontal/vertical bias, in the corners.
      const side = i === 1 || i === 2 ? room.w - 44 : 44;
      const low = i === 2 || i === 3;
      const ground = low ? room.h - 74 : 99;
      const phase = time * 1.8 + (i * Math.PI) / 2;
      const inward = i === 1 || i === 2 ? -1 : 1;
      const sway = Math.round(
        Math.sin(phase) * 3 * (1 - turn) + inward * 8 * turn,
      );
      const hop = Math.round((1 + Math.cos(phase)) * 2 * (1 - turn));
      ctx.save();
      ctx.translate(side + sway, ground - hop);
      if (turn) {
        // The sylph and undine face out in the artwork's default pose.
        const mirror = i === 1 || i === 3;
        const facing = mirror ? 1 - 2 * turn : 1;
        ctx.transform(
          Math.sign(facing || 1) * Math.max(0.16, Math.abs(facing)),
          0,
          -inward * 0.13 * turn,
          1,
          0,
          0,
        );
      }
      if (atlas.complete && atlas.naturalWidth) {
        elemental(ctx, q.sprite, 0, 0, 42, lit ? 0.96 : 0.75);
      } else {
        visitor(ctx, q.art, 0, 0, 43, lit ? 0.96 : 0.75);
      }
      ctx.restore();
      scene.text(q.element, side, ground + 4, q.color, 4, "center");
    }
    summon(ctx, scene, room, active.size, binding);
    ctx.restore();
  }

  return { layout, floor, fixtures, alerts };
})();
