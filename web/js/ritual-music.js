/* Optional listening sources for the ritual room. */
"use strict";
(() => {
  const spotifyOrigin = "https://open.spotify.com";
  const resourceTypes = "track|album|artist|playlist|show|episode";
  const resourcePath = new RegExp(
    `^/(?:intl-[a-z-]+/)?(?:embed/)?(${resourceTypes})/([a-zA-Z0-9]{22})/?$`,
  );
  const resourceUri = new RegExp(
    `^spotify:(${resourceTypes}):([a-zA-Z0-9]{22})$`,
  );
  function spotifyResource(value) {
    const input = value.trim();
    let match = resourceUri.exec(input);
    if (!match) {
      let url;
      try {
        url = new URL(input);
      } catch {
        return null;
      }
      if (url.origin !== spotifyOrigin || url.username || url.password)
        return null;
      match = resourcePath.exec(url.pathname);
    }
    return match ? { kind: match[1], id: match[2] } : null;
  }

  function createOnsetClock() {
    let previous = 0,
      baseline = 0,
      last = -Infinity,
      interval = 0,
      strength = 0;
    return (time, energy) => {
      if (
        energy > 0.055 &&
        energy > baseline * 1.35 + 0.025 &&
        energy - previous > 0.016 &&
        time - last > 0.24
      ) {
        const gap = time - last;
        if (gap <= 1.55)
          interval = interval ? interval * 0.65 + gap * 0.35 : gap;
        else interval = 0;
        strength = Math.min(1, 0.3 + (energy - baseline) * 3);
        last = time;
      }
      previous = energy;
      baseline = baseline * 0.93 + energy * 0.07;
      const elapsed = time - last;
      return {
        source: "device",
        active: elapsed < Math.max(1.15, interval * 2),
        phase: Math.min(0.999, elapsed / (interval || 0.55)),
        pulse: strength * Math.pow(Math.max(0, 1 - elapsed / 0.3), 2),
        bpm: interval ? 60 / interval : null,
      };
    };
  }

  if (typeof module === "object" && module.exports)
    module.exports = { spotifyResource, createOnsetClock };
  if (typeof document === "undefined") return;

  const idle = (source = null) => ({
    source,
    active: false,
    phase: 0,
    pulse: 0,
    bpm: null,
  });
  let ui,
    spotifyFrame,
    fileUrl,
    bpm = null,
    anchor = 0,
    taps = [];
  let device = null,
    captureGeneration = 0;

  function removeSpotify(announce = false) {
    if (!spotifyFrame) return;
    spotifyFrame.remove();
    spotifyFrame = null;
    ui.spotifyPanel.hidden = true;
    if (announce) ui.spotifyStatus.textContent = "Spotify player disconnected.";
  }

  function releaseFile() {
    if (!fileUrl) return;
    ui.audio.pause();
    ui.audio.removeAttribute("src");
    ui.audio.load();
    URL.revokeObjectURL(fileUrl);
    fileUrl = null;
    bpm = null;
    taps = [];
    ui.tempo.value = "";
    ui.localPanel.hidden = true;
    ui.localStatus.textContent = "";
  }

  function calibrate(value, position) {
    if (value < 35 || value > 260 || !Number.isFinite(value)) return false;
    bpm = value;
    anchor = position;
    ui.localStatus.textContent = `Dance aligned at ${Math.round(bpm)} BPM.`;
    return true;
  }

  function stopDevice(message = "") {
    captureGeneration++;
    if (device) {
      const old = device;
      device = null;
      old.input.disconnect();
      for (const track of old.stream.getTracks()) track.stop();
      old.context.close().catch(() => {});
    }
    ui.deviceStart.disabled = false;
    ui.deviceStop.disabled = true;
    ui.deviceStatus.textContent = message;
  }

  function stopSharingIfOpen() {
    if (!ui.deviceStop.disabled) stopDevice("Audio sharing stopped.");
  }

  async function startDevice() {
    if (!navigator.mediaDevices?.getDisplayMedia) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      ui.deviceStatus.textContent =
        "Audio analysis is unavailable in this browser.";
      return;
    }
    const requested = ++captureGeneration;
    let stream, context;
    ui.deviceStart.disabled = true;
    ui.deviceStop.disabled = false;
    ui.deviceStatus.textContent =
      "In the browser picker, choose a source and enable audio sharing.";
    try {
      context = new AudioContextClass();
      const resumed = context.resume().catch(() => {});
      stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: { suppressLocalAudioPlayback: false },
        systemAudio: "include",
        selfBrowserSurface: "exclude",
        surfaceSwitching: "exclude",
      });
      await resumed;
      if (requested !== captureGeneration) {
        stream.getTracks().forEach((track) => track.stop());
        await context.close();
        return;
      }
      const [audioTrack] = stream.getAudioTracks();
      if (!audioTrack) {
        stream.getTracks().forEach((track) => track.stop());
        await context.close();
        stopDevice(
          "That source did not share audio. Try a browser tab or a screen with audio sharing enabled.",
        );
        return;
      }
      if (context.state !== "running") await context.resume();
      if (requested !== captureGeneration) {
        stream.getTracks().forEach((track) => track.stop());
        await context.close();
        return;
      }
      removeSpotify(true);
      ui.audio.pause();
      window.officeJukebox?.stop();
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.35;
      // getDisplayMedia needs a surface. Use only its audio, and connect
      // nothing to speakers or any recorder.
      const input = context.createMediaStreamSource(
        new MediaStream([audioTrack]),
      );
      input.connect(analyser);
      const bins = new Uint8Array(analyser.frequencyBinCount);
      const hzPerBin = context.sampleRate / analyser.fftSize;
      device = {
        stream,
        context,
        input,
        analyser,
        bins,
        audioTrack,
        clock: createOnsetClock(),
        from: Math.max(1, Math.ceil(35 / hzPerBin)),
        to: Math.max(2, Math.floor(190 / hzPerBin) + 1),
      };
      for (const track of stream.getTracks()) {
        track.addEventListener(
          "ended",
          () => {
            if (device?.stream === stream) stopDevice("Audio sharing ended.");
          },
          { once: true },
        );
      }
      ui.deviceStatus.textContent =
        "Listening to the shared audio locally. Stop sharing anytime.";
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      if (context && context.state !== "closed")
        context.close().catch(() => {});
      if (requested === captureGeneration)
        stopDevice(
          error?.name === "NotAllowedError"
            ? "Audio sharing was canceled."
            : "This browser could not start shared audio.",
        );
    }
  }

  function sampleDevice() {
    const { context, analyser, bins, audioTrack, clock, from, to } = device;
    if (audioTrack.muted || context.state !== "running") return idle("device");
    analyser.getByteFrequencyData(bins);
    let energy = 0;
    for (let i = from; i < to; i++) energy += (bins[i] / 255) ** 2;
    return clock(context.currentTime, Math.sqrt(energy / (to - from)));
  }

  function getPlayback() {
    if (document.hidden || window.officeScene?.paused) return idle();
    if (spotifyFrame) return idle("spotify");
    if (device) return sampleDevice();
    if (fileUrl && ui.audio && !ui.audio.paused && !ui.audio.ended) {
      if (!bpm || ui.audio.muted || ui.audio.volume === 0 || ui.audio.seeking)
        return idle("local-file");
      const elapsedBeats = ((ui.audio.currentTime - anchor) * bpm) / 60;
      const phase = ((elapsedBeats % 1) + 1) % 1;
      return {
        source: "local-file",
        active: true,
        phase,
        pulse: Math.pow(1 - phase, 3),
        bpm,
      };
    }
    return window.officeJukebox?.getBeat?.() || idle();
  }

  function mount() {
    if (ui) return;
    const sheet = document.getElementById("sheet-jukebox");
    if (!sheet) return;
    const block = document.createElement("details");
    block.className = "ritual-music";
    block.innerHTML = `
      <summary>More music sources</summary>
      <section aria-labelledby="ritual-spotify-heading">
        <h3 id="ritual-spotify-heading">Spotify player</h3>
        <p class="h">Paste a share link or Spotify URI. Playback availability depends on Spotify and your account. The Spotify player plays independently of the dancers.</p>
        <form class="ritual-music-row" id="ritual-spotify-form">
          <label for="ritual-spotify-input">Spotify link</label>
          <input class="txt" id="ritual-spotify-input" maxlength="500" required placeholder="https://open.spotify.com/track/…">
          <button class="btn" type="submit">Load Spotify</button>
        </form>
        <p class="h" id="ritual-spotify-status" role="status"></p>
        <div id="ritual-spotify-panel" hidden>
          <div id="ritual-spotify-host"></div>
          <div class="ritual-music-row">
            <a id="ritual-spotify-open" target="_blank" rel="noopener noreferrer">Open in Spotify</a>
            <button class="btn" id="ritual-spotify-stop" type="button">Disconnect player</button>
          </div>
        </div>
      </section>
      <section aria-labelledby="ritual-device-heading">
        <h3 id="ritual-device-heading">Dance to device audio</h3>
        <p class="h">Share a browser tab or screen with audio enabled. Only the audio signal drives the dancers. Nothing is recorded or uploaded.</p>
        <div class="ritual-music-row">
          <button class="btn" id="ritual-device-start" type="button">Share audio</button>
          <button class="btn" id="ritual-device-stop" type="button" disabled>Stop sharing</button>
        </div>
        <p class="h" id="ritual-device-status" role="status"></p>
      </section>
      <section aria-labelledby="ritual-local-heading">
        <h3 id="ritual-local-heading">Dance to a local file</h3>
        <p class="h">Choose an audio file. It stays in this browser. Enter its tempo or tap along to align the spirits.</p>
        <label for="ritual-audio-file">Audio file</label>
        <input id="ritual-audio-file" type="file" accept="audio/*">
        <div id="ritual-local-panel" hidden>
          <audio id="ritual-audio" controls preload="metadata"></audio>
          <div class="ritual-music-row">
            <label for="ritual-tempo">Tempo (BPM)</label>
            <input class="txt" id="ritual-tempo" type="number" min="35" max="260" step="1" inputmode="numeric">
            <button class="btn" type="button" id="ritual-tap">Tap the beat</button>
            <button class="btn" type="button" id="ritual-audio-clear">Clear file</button>
          </div>
          <p class="h" role="status" id="ritual-local-status"></p>
        </div>
      </section>
    `;
    sheet.append(block);
    const byId = (id) => block.querySelector("#ritual-" + id);
    ui = {
      spotifyInput: byId("spotify-input"),
      spotifyPanel: byId("spotify-panel"),
      spotifyHost: byId("spotify-host"),
      spotifyStatus: byId("spotify-status"),
      spotifyOpen: byId("spotify-open"),
      audio: byId("audio"),
      file: byId("audio-file"),
      localPanel: byId("local-panel"),
      tempo: byId("tempo"),
      localStatus: byId("local-status"),
      deviceStart: byId("device-start"),
      deviceStop: byId("device-stop"),
      deviceStatus: byId("device-status"),
    };

    byId("spotify-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const resource = spotifyResource(ui.spotifyInput.value);
      if (!resource) {
        ui.spotifyStatus.textContent =
          "Use an open.spotify.com link or a Spotify URI.";
        return;
      }
      window.officeJukebox?.stop();
      ui.audio.pause();
      stopSharingIfOpen();
      removeSpotify();
      const path = `${resource.kind}/${resource.id}`;
      spotifyFrame = document.createElement("iframe");
      spotifyFrame.title = "Spotify embedded player";
      spotifyFrame.allow =
        "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
      spotifyFrame.referrerPolicy = "strict-origin-when-cross-origin";
      spotifyFrame.src = `${spotifyOrigin}/embed/${path}`;
      ui.spotifyHost.replaceChildren(spotifyFrame);
      ui.spotifyOpen.href = `${spotifyOrigin}/${path}`;
      ui.spotifyPanel.hidden = false;
      ui.spotifyStatus.textContent =
        "Use the controls in the player to listen.";
    });
    byId("spotify-stop").addEventListener("click", () => removeSpotify(true));
    if (navigator.mediaDevices?.getDisplayMedia) {
      ui.deviceStart.addEventListener("click", startDevice);
    } else {
      ui.deviceStart.disabled = true;
      ui.deviceStatus.textContent =
        "Audio sharing is unavailable in this browser or on this page.";
    }
    ui.deviceStop.addEventListener("click", () =>
      stopDevice("Audio sharing stopped."),
    );

    ui.file.addEventListener("change", () => {
      const file = ui.file.files?.[0];
      if (!file) return;
      releaseFile();
      fileUrl = URL.createObjectURL(file);
      ui.audio.src = fileUrl;
      ui.localPanel.hidden = false;
    });
    ui.audio.addEventListener("play", () => {
      removeSpotify(true);
      stopSharingIfOpen();
      window.officeJukebox?.stop();
    });
    ui.audio.addEventListener("error", () => {
      if (fileUrl)
        ui.localStatus.textContent =
          "This browser could not play the audio file.";
    });
    ui.tempo.addEventListener("change", () => {
      taps = [];
      if (!calibrate(Number(ui.tempo.value), ui.audio.currentTime)) {
        bpm = null;
        ui.localStatus.textContent =
          "Enter a tempo between 35 and 260 BPM or tap along.";
      }
    });
    byId("tap").addEventListener("click", () => {
      if (ui.audio.paused) {
        ui.localStatus.textContent =
          "Play the file, then tap on successive beats.";
        return;
      }
      const now = ui.audio.currentTime;
      const previous = taps.at(-1);
      if (previous !== undefined && (now <= previous || now - previous > 2))
        taps = [];
      taps.push(now);
      taps = taps.slice(-6);
      if (taps.length < 3) {
        ui.localStatus.textContent = "Keep tapping at the same rate.";
        return;
      }
      const intervals = taps
        .slice(1)
        .map((time, index) => time - taps[index])
        .sort((a, b) => a - b);
      const middle = Math.floor(intervals.length / 2);
      const interval =
        intervals.length % 2
          ? intervals[middle]
          : (intervals[middle - 1] + intervals[middle]) / 2;
      if (calibrate(60 / interval, now))
        ui.tempo.value = String(Math.round(bpm));
    });
    byId("audio-clear").addEventListener("click", () => {
      releaseFile();
      ui.file.value = "";
    });
    // Capture before the original button starts its AudioContext.
    document.getElementById("jukebox-play")?.addEventListener(
      "click",
      () => {
        removeSpotify(true);
        stopSharingIfOpen();
        ui.audio.pause();
      },
      { capture: true },
    );
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) ui.audio.pause();
    });
    window.addEventListener("pagehide", releaseFile);
    window.addEventListener("pagehide", stopSharingIfOpen);
  }

  window.officeRitualMusic = { mount, getPlayback };
  mount();
})();
