/* Canvas playback for new chamber bindings. */
"use strict";
const OfficeCeremony = (() => {
  const model = OfficeCeremonyModel;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const atlas = new Image();
  atlas.src = "assets/ritual/chamber-ceremony.png";
  const CELL = 64;
  const TAU = 2 * Math.PI;
  let state = model.initial();
  let previousProgress;
  let currentScene;
  let blocked = false;

  function interrupt(rebaseline = false) {
    state = model.interrupt(state, rebaseline);
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    interrupt(true);
    if (currentScene?.roomFinish === "alchemy") currentScene.draw(0);
  });
  window.addEventListener("pagehide", () => interrupt(true));
  window.addEventListener("officefinish", () => {
    if (document.documentElement.dataset.roomFinish !== "alchemy")
      interrupt(true);
  });
  reducedMotion.addEventListener("change", () => {
    if (!reducedMotion.matches) return;
    interrupt();
    if (currentScene?.roomFinish === "alchemy") currentScene.draw(0);
  });
  document.getElementById("pausebtn").addEventListener("click", () => {
    queueMicrotask(() => {
      if (currentScene?.paused && currentScene.roomFinish === "alchemy") {
        interrupt();
        currentScene.draw(0);
      }
    });
  });

  function update(scene, progress) {
    currentScene = scene;
    if (!scene.observerConnected || document.hidden) {
      if (!blocked) interrupt(true);
      blocked = true;
      return null;
    }
    blocked = false;
    const suppressed =
      scene.paused ||
      reducedMotion.matches ||
      document.body.dataset.agentOfficePreview === "1";
    // A redraw of the same snapshot must leave a reconnect baseline pending.
    if (progress !== previousProgress) {
      previousProgress = progress;
      state = model.observe(state, progress?.spirit_log, { suppressed });
    }
    if (suppressed) {
      if (state.active || state.queue.length) interrupt();
      return null;
    }
    state = model.advance(state, scene.time);
    const frame = model.frame(state.active, scene.time);
    const spirit = progress?.spirits?.[frame?.entry.spirit];
    return spirit
      ? { ...frame, spirit, quarter: model.quarterFor(spirit) }
      : null;
  }

  function tile(ctx, index, x, y, w, h, opacity) {
    if (opacity <= 0 || !atlas.naturalWidth) return;
    ctx.globalAlpha = opacity;
    ctx.drawImage(
      atlas,
      (index % 3) * CELL,
      Math.floor(index / 3) * CELL,
      CELL,
      CELL,
      Math.round(x - w / 2),
      Math.round(y - h / 2),
      Math.round(w),
      Math.round(h),
    );
  }

  function arc(ctx, x, y, radius, start, end, color, width, alpha) {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(x, y, radius, start, end);
    ctx.stroke();
  }

  function draw(ctx, scene, room, quarter, frame, activeAgents, spiritArt) {
    const { x, y, radius } = room.circle;
    const { entry, spirit, ring, descent, sigil, rise, settle, seal, dim } =
      frame;
    const rare = entry.rare;
    const opacity = 1 - settle;
    const light = rare ? "#edccff" : quarter.color;
    const accent = rare ? "#b580f2" : quarter.color;
    const origin = quarter.angle;

    ctx.save();
    if (dim) {
      ctx.save();
      ctx.resetTransform();
      ctx.fillStyle = "#10091d";
      ctx.globalAlpha = dim;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.restore();
    }
    const { scale, ox, oy } = scene.transform;
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = false;

    if (seal < 1) {
      const split = Math.max(0, Math.min(1, (seal - 0.36) / 0.23));
      tile(ctx, 2, x, y - 9, 59, 59, Math.min(1, seal * 9) * (1 - split));
      const burst = 62 + 35 * split;
      tile(
        ctx,
        3,
        x,
        y - 9,
        burst,
        burst,
        split * Math.min(1, (1 - seal) * 3.5),
      );
    }

    if (ring > 0) {
      const spread = Math.PI * ring;
      const band = rare ? 4 : 2;
      ctx.lineCap = "round";
      arc(
        ctx,
        x,
        y,
        radius + 11,
        origin - spread,
        origin + spread,
        accent,
        band + 5,
        opacity * 0.25,
      );
      arc(
        ctx,
        x,
        y,
        radius + 11,
        origin - spread,
        origin + spread,
        light,
        band,
        opacity,
      );
      if (rare) {
        arc(
          ctx,
          x,
          y,
          radius + 17,
          origin - spread,
          origin + spread,
          accent,
          1,
          opacity * 0.75,
        );
        arc(
          ctx,
          x,
          y,
          radius - 4,
          origin - spread,
          origin + spread,
          light,
          1,
          opacity * 0.65,
        );
      }

      const sparkRadius = radius + 11 - 15 * descent;
      const count = rare ? 12 : 4;
      ctx.fillStyle = light;
      for (let i = 0; i < count; i++) {
        const angle = origin + (((i + 0.5) / count) * 2 - 1) * spread;
        const px = Math.round(x + Math.cos(angle) * sparkRadius);
        const py = Math.round(y + Math.sin(angle) * sparkRadius - 11 * rise);
        ctx.globalAlpha = opacity * ring;
        ctx.fillRect(px - 2, py, 5, 1);
        ctx.fillRect(px, py - 2, 1, 5);
      }
      tile(
        ctx,
        5 + frame.quarter,
        x + Math.cos(origin) * sparkRadius,
        y + Math.sin(origin) * sparkRadius - 12 * descent,
        37,
        37,
        opacity * ring * 0.83,
      );
    }

    if (descent > 0) {
      const height = 67 * (1 - descent);
      tile(
        ctx,
        0,
        x,
        y - height - 16,
        62,
        62,
        Math.min(1, descent * 6) * (1 - sigil),
      );
      tile(
        ctx,
        1,
        x,
        y + 10,
        rare ? 108 : 84,
        rare ? 108 : 84,
        sigil * opacity * (1 - 0.56 * rise),
      );
      if (rare) {
        const halo = ctx.createRadialGradient(x, y, 6, x, y, radius + 9);
        halo.addColorStop(0, "#ad5fff75");
        halo.addColorStop(1, "#ad5fff00");
        ctx.fillStyle = halo;
        ctx.globalAlpha = sigil * opacity;
        ctx.fillRect(
          x - radius - 9,
          y - radius - 9,
          2 * radius + 18,
          2 * radius + 18,
        );
        for (const side of [-1, 1])
          tile(
            ctx,
            4,
            x + side * (radius * 0.6),
            y - 15,
            42,
            99,
            sigil * opacity * 0.58,
          );
      }
      tile(ctx, 4, x, y - 16, 49, rare ? 108 : 83, sigil * opacity * 0.89);
    }

    if (rise > 0) {
      const restY = y + Math.round(Math.sin(scene.time * 2) * 2);
      const top = restY + 25 * (1 - rise) - (rare ? 13 : 8) * rise * opacity;
      const size = Math.round(46 + (rare ? 16 : 6) * rise * opacity);
      ctx.globalAlpha = Math.min(1, rise * 3);
      spiritArt(ctx, spirit, x, top, size);
      const nameAlpha = Math.min(1, rise * 2) * (activeAgents ? opacity : 1);
      const labelY = y + 32 + 10 * opacity;
      ctx.textBaseline = "alphabetic";
      ctx.globalAlpha = nameAlpha * opacity * 0.9;
      ctx.fillStyle = "#191222";
      ctx.fillRect(x - radius + 4, labelY - 10, 2 * radius - 8, 14);
      ctx.globalAlpha = nameAlpha;
      scene.text(
        spirit.name,
        x,
        labelY,
        rare ? "#dac7ff" : "#efd59b",
        5 + 3 * opacity,
        "center",
        2 * radius - 16,
      );
    }
    ctx.restore();
  }

  return { update, draw };
})();
