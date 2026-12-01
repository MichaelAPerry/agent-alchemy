/* Pixel artwork for the Alchemy Lab room finish. */
"use strict";
const OfficeAlchemy = (() => {
  const names = {
    sofa: "Apothecary settle",
    server: "Arcane furnace",
    shelf: "Reagent cabinet",
    monstera: "Moonleaf specimen",
    coffee: "Copper alembic",
    cooler: "Essence dispenser",
    lamp: "Aether lantern",
    roundtable: "Transmutation table",
    stool: "Oak workshop stool",
    succulent: "Moon-seed vessel",
    planter: "Herbalist's trough",
    whiteboard: "Chalked grimoire",
    printer: "Sigil press",
    cart: "Reagent trolley",
    coatrack: "Cloak stand",
    arcade: "Crystal cabinet",
    recordplayer: "Divination wheel",
    robot: "Homunculus",
    terrarium: "Living menagerie",
    jukebox: "Spirit reliquary",
    focusbooth: "Contemplation alcove",
    filingcabinet: "Archive of formulae",
    taskterminal: "Conjuration console",
    statusbeacon: "Watchfire beacon",
    petbed: "Familiar's cushion",
    fern: "Moonfern",
    DOOR: "Sanctum door",
    FISH_TANK: "Scrying aquarium",
    clock: "Planetary clock",
  };
  const hints = {
    jukebox: "Inspect the spirit collection",
    recordplayer: "Inspect the spirit collection",
  };
  const paints = {
    D: "#23202c",
    W: "#594039",
    A: "#ad7950",
    G: "#d5aa69",
    T: "#6eb69c",
    M: "#335c59",
    L: "#bdd9c4",
    V: "#a386bc",
    R: "#c97966",
    P: "#68506d",
    S: "#9bb783",
  };
  function loadSprite(name) {
    const image = new Image();
    image.onload = () =>
      window.dispatchEvent(new Event("officealchemyassetsready"));
    image.src = "assets/ritual/chamber-" + name + ".png";
    return image;
  }
  const surfaces = { floor: loadSprite("floor"), wall: loadSprite("wall") };
  const furnishings = loadSprite("furnishings");
  const cells = [
    ...Object.keys(names),
    "familiar",
    "column-dark",
    "column-light",
    "cabinet",
    "plaque",
    "switch",
    "medallion",
  ];
  const atlasProps = new Map();
  function atlasProp(kind) {
    if (!furnishings.naturalWidth) return null;
    if (atlasProps.has(kind)) return atlasProps.get(kind);
    const i = cells.indexOf(kind);
    if (i < 0) return null;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    canvas
      .getContext("2d")
      .drawImage(
        furnishings,
        (i % 6) * 64,
        Math.floor(i / 6) * 64,
        64,
        64,
        0,
        0,
        64,
        64,
      );
    atlasProps.set(kind, canvas);
    return canvas;
  }
  function roomArt(kind) {
    const surface = surfaces[kind];
    return surface ? (surface.naturalWidth ? surface : null) : atlasProp(kind);
  }
  // Shape grids are scaled to the original furniture footprints.
  const furniture = {
    succulent: [
      "...T.T..",
      "..STST..",
      "...MT...",
      ".AGGGGA.",
      "..APPA..",
      "...AA...",
    ],
    planter: [
      "..S...T...S.",
      ".STS.STS.TST",
      "..M...M...M.",
      "AGGGGGGGGGGA",
      ".AWWWWWWWWA.",
      "..AAAAAAAA..",
    ],
    whiteboard: [
      ".AAAAAAAAAA.",
      "AGPPPPPPPPGA",
      "APPGPPPGLPPA",
      "APGPLPPGPPPA",
      "APPPGPPPPPPA",
      ".AAAAAAAAAA.",
      "..W......W..",
    ],
    printer: [
      "..AGGGGA..",
      "....AA....",
      ".AAAAAAA..",
      ".A..GG..A.",
      ".A..AA..A.",
      ".AGLLLLGA.",
      "WWWWWWWWWW",
    ],
    cart: [
      "...V...G..",
      "..PV..LT..",
      ".AGGGGGGA.",
      ".W......W.",
      ".AGGGGGGA.",
      "..D....D..",
    ],
    coatrack: [
      "....GG....",
      "..A.AA.A..",
      "...AAAA...",
      "..PPWP.V..",
      ".PPPWVVV..",
      ".PPPW.VV..",
      "....W.....",
      "..AWWWA...",
    ],
    arcade: [
      "...TTT...",
      "..LTTMT..",
      ".LTTMMMT.",
      "..TMMMT..",
      "...TMT...",
      "..AGGGA..",
      ".AWPPWGA.",
      "AAWWWWWAA",
    ],
    recordplayer: [
      ".....GGGG.",
      "....AGGG..",
      "....AGG...",
      ".....A....",
      "..GGGA....",
      ".APVVPPPA.",
      "AAWWWWWWAA",
    ],
    robot: [
      "...GG...",
      "..ALLA..",
      ".ADTTDA.",
      "..AGGA..",
      ".APGGPA.",
      "A.APPA.A",
      "..W..W..",
    ],
    terrarium: [
      "...GGG...",
      "..ALLLA..",
      ".LMTTMTL.",
      ".LTSSMTL.",
      ".LSSSTTL.",
      "..AGGGA..",
      ".AWWWWWA.",
    ],
    focusbooth: [
      "...GG...",
      "..APPA..",
      ".APVVPA.",
      "APVDDVPA",
      "APVDDVPA",
      "APVDDVPA",
      "AGGWWGGA",
    ],
    filingcabinet: [
      ".AGGGGGA.",
      "APVVAVVPA",
      "AGGGGGGGA",
      "APPPGPPPA",
      "AGGGGGGGA",
      "APPPGPPPA",
      ".WWWWWWW.",
    ],
    taskterminal: [
      "....VL....",
      "...VLLV...",
      "..VLPVPV..",
      "...VPPV...",
      "....VV....",
      "..AGGGGA..",
      ".AWWGGWWA.",
      "AAWWWWWWAA",
    ],
    statusbeacon: [
      "....R....",
      "...RGR...",
      "..RGGGR..",
      "..AGGGA..",
      "...AAA...",
      "...APA...",
      "..AWWWA..",
    ],
    petbed: [
      "..........",
      "..PPVVPP..",
      ".PVVVVVVP.",
      "APVPPPPVPA",
      ".AWWWWWWA.",
    ],
    fern: [
      "...S..T...",
      ".S.STST.T.",
      "..STTTST..",
      ".T.MMM.T..",
      "....MM....",
      "..AGGGGA..",
      "...APPA...",
    ],
    DOOR: [
      "...GGGG...",
      "..APPPPA..",
      ".APVVVVPA.",
      ".APVPPVPA.",
      ".APPPPGPA.",
      ".APPPPPPA.",
      ".AGGGGGGA.",
    ],
    FISH_TANK: [
      "...AGGA...",
      "..ALLLLA..",
      ".LTTTTTML.",
      "LTTMSTTTML",
      "LTTSSTMMML",
      ".LMMMMMML.",
      "..AGGGGA..",
      ".AWWWWWWA.",
    ],
    clock: [
      "...GGG...",
      ".AGPPPGA.",
      "AGPLPVPGA",
      "AGPPLPPGA",
      ".AGPPPGA.",
      "...GGG...",
    ],

    sofa: [
      "................",
      ".AAAAAAAAAAAAAA.",
      ".APPPPPPPPPPPPA.",
      ".APVVPPVVPPVVPA.",
      ".APPPPPPPPPPPPA.",
      "AAWWWWWWWWWWWWAA",
      "AWPPPPPPPPPPPPWA",
      "AWVVVVVPPVVVVVWA",
      "AAAAAAAAAAAAAAAA",
      ".WWWWWWWWWWWWWW.",
      ".WD..........DW.",
    ],
    server: [
      "....AAAA....",
      "....WGGA....",
      "...AAAAAA...",
      "..WWWWWWWW..",
      "..WADDDDAW..",
      "..WADRRDAW..",
      "..WARRGRAW..",
      "..WARGGRAW..",
      "..WADRRDAW..",
      "..AAAAAAAA..",
      "..WWWWWWWW..",
      "...GWWWWG...",
    ],
    shelf: [
      "AAAAAAAAAAAAAA",
      "ADDDDDDDDDDDDA",
      "ADLDDGDVDDLDDA",
      "ADTDDADPDDLDA",
      "ADTTDRDVDDTTDA",
      "AAAAAAAAAAAAAA",
      "ADDVDDTDDDGDDA",
      "ADPVDDTLDDADDA",
      "ADPVDDTTDDRRDA",
      "AAAAAAAAAAAAAA",
      "AWWGWWWWWWGWWA",
      "AAAAAAAAAAAAAA",
    ],
    monstera: [
      "....T.......",
      "..TTLS..S...",
      ".TTTTS.SSS..",
      "...MM.SLS...",
      "...MMSSS...T",
      "...MMS....TT",
      "....MM...TTT",
      "....MM..TTM.",
      "....MMMMMM..",
      "...AAAAAAAA.",
      "...WAAAAAAW.",
      "....WWWWWW..",
    ],
    coffee: [
      "....GG......",
      "....AGGGG...",
      "...AG...AG..",
      "..AG.....A..",
      ".AAAAA...A..",
      ".AGGGA..LLL.",
      ".AGARA..LTL.",
      ".ARRRA..TTT.",
      ".AAAAA..LLL.",
      "WWWWWWWWWWWW",
      ".AWWWWWWWWA.",
      ".W........W.",
    ],
    cooler: [
      "..GG..",
      ".LLLL.",
      ".LVVL.",
      ".LPVL.",
      ".LPPL.",
      ".LLLL.",
      ".AAAA.",
      "..GA..",
      "..T...",
      ".WWWW.",
      ".W..W.",
    ],
    lamp: [
      "...GG...",
      "..AAAA..",
      "..GLLG..",
      "..GLTG..",
      "..GTTG..",
      "..AAAA..",
      "...AA...",
      "...AA...",
      "...AA...",
      "..AAAA..",
      ".AWWWWA.",
    ],
    roundtable: [
      "..............",
      "...AAAAAAAA...",
      "..AWWWWWWWWA..",
      ".AWGWWWWWWGWA.",
      ".AWWGGGGGGWWA.",
      ".AWWGWTTWGWWA.",
      ".AWGWWWWWWGWA.",
      "..AAAAAAAAAA..",
      "...W......W...",
      "...W......W...",
    ],
    stool: [
      "..........",
      "..AAAAAA..",
      ".AWWWWWWA.",
      ".AGGGGGGA.",
      "..AAAAAA..",
      "..W....W..",
      "..WAAAAW..",
      "..W....W..",
    ],
  };
  const props = new Map();
  function prop(kind) {
    if (kind.startsWith("taskterminal-")) kind = "taskterminal";
    const special = atlasProp(kind === "sleepcat" ? "familiar" : kind);
    if (special) return special;
    if (!Object.hasOwn(furniture, kind)) return null;
    if (props.has(kind)) return props.get(kind);
    const rows = furniture[kind];
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(...rows.map((row) => row.length));
    canvas.height = rows.length;
    const ctx = canvas.getContext("2d");
    rows.forEach((row, y) =>
      [...row].forEach((pixel, x) => {
        if (pixel === ".") return;
        ctx.fillStyle = paints[pixel];
        ctx.fillRect(x, y, 1, 1);
      }),
    );
    props.set(kind, canvas);
    return canvas;
  }

  const roster = [
    { platform: "claude", name: "Claude Code", role: "The Ink Warden" },
    { platform: "codex", name: "Codex", role: "The Brass Golem" },
    { platform: "opencode", name: "OpenCode", role: "The Spore Brewer" },
    { platform: "gemini", name: "Gemini", role: "The Twin Astronomer" },
    { platform: "hermes", name: "Hermes", role: "The Winged Herald" },
  ];
  const avatarWidth = 28,
    avatarHeight = 32;
  const spriteSheet = new Image();
  spriteSheet.onload = () =>
    window.dispatchEvent(new Event("officealchemycharactersready"));
  spriteSheet.src = "assets/ritual/chamber-characters.png";
  const spriteIndex = { claude: 0, codex: 1, opencode: 2, gemini: 3 };
  // A second sheet: more adepts above, and below them an apprentice for each
  // of the four masters, worn by their sub-agents.
  const adeptSheet = new Image();
  adeptSheet.onload = () =>
    window.dispatchEvent(new Event("officealchemycharactersready"));
  adeptSheet.src = "assets/ritual/chamber-adepts.png";
  const adeptIndex = { hermes: 0, deepseek: 2, local: 3 };
  const adeptsReady = () => adeptSheet.complete && !!adeptSheet.naturalWidth;
  function figure(agent) {
    const master = Object.hasOwn(spriteIndex, agent.platform)
      ? spriteIndex[agent.platform]
      : undefined;
    if (adeptsReady()) {
      if (agent.kind === "subagent" && master !== undefined)
        return { sheet: adeptSheet, column: master, row: 1 };
      if (Object.hasOwn(adeptIndex, agent.platform))
        return {
          sheet: adeptSheet,
          column: adeptIndex[agent.platform],
          row: 0,
        };
    }
    return { sheet: spriteSheet, column: master ?? 3, row: 0 };
  }

  function avatar(
    ctx,
    agent,
    x,
    y,
    direction = "down",
    motion = 0,
    pose = "idle",
  ) {
    if (spriteSheet.complete && spriteSheet.naturalWidth) {
      const { sheet, column, row } = figure(agent);
      const cellW = sheet.naturalWidth / 4;
      const cellH = sheet.naturalHeight / 2;
      const bob = motion ? (motion % 2 ? -1 : 1) : 0;
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (direction === "left") {
        ctx.translate(Math.round(x) + avatarWidth, Math.round(y) + bob);
        ctx.scale(-1, 1);
        ctx.drawImage(
          sheet,
          column * cellW,
          row * cellH,
          cellW,
          cellH,
          -5,
          -3,
          38,
          38,
        );
      } else {
        ctx.drawImage(
          sheet,
          column * cellW,
          row * cellH,
          cellW,
          cellH,
          Math.round(x) - 5,
          Math.round(y) + bob - 3,
          38,
          38,
        );
      }
      if (pose === "attention") {
        ctx.fillStyle = "#ffd58c";
        ctx.fillRect(Math.round(x) - 4, Math.round(y) + 10, 2, 4);
        ctx.fillRect(Math.round(x) - 4, Math.round(y) + 15, 2, 1);
      }
      ctx.restore();
      return;
    }
    const front = direction === "down",
      back = direction === "up";
    const step = motion ? (motion % 2 ? 1 : -1) : 0;
    const reach = pose === "type" || pose === "cheer" ? -2 : 0;
    const r = (px, py, w, h, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(px, py, w, h);
    };
    const outline = "#201a29";
    ctx.save();
    ctx.translate(
      Math.round(x) + (direction === "left" ? avatarWidth : 0),
      Math.round(y),
    );
    if (direction === "left") ctx.scale(-1, 1);
    r(7, 28 + step, 5, 3, outline);
    r(15, 28 - step, 5, 3, outline);

    switch (agent.platform) {
      case "claude":
        // A raven mask, split feather mantle, and illuminated red grimoire.
        r(7, 14, 14, 15, outline);
        r(8, 15, 12, 13, "#58344c");
        r(5, 14, 18, 5, "#843c54");
        r(4, 16, 5, 6, "#a74c60");
        r(19, 16 + reach, 4, 6, "#a74c60");
        r(8, 18, 3, 9, "#c67771");
        r(16, 19, 3, 9, "#a65162");
        r(10, 20, 7, 2, "#eabb79");
        r(9, 4, 11, 11, outline);
        r(11, 2, 7, 6, "#473045");
        r(7, 6, 15, 3, "#694055");
        if (!back) {
          r(front ? 10 : 13, 9, front ? 8 : 6, 4, "#e1ba96");
          r(front ? 11 : 16, 10, 1, 1, "#2b2437");
          if (front) r(16, 10, 1, 1, "#2b2437");
          r(14, 12, front ? 3 : 8, 2, "#c7936d");
          r(16, 14, front ? 1 : 4, 1, "#9b6451");
          r(20, 19 + reach, 7, 7, "#542d45");
          r(21, 18 + reach, 6, 6, "#b35363");
          r(22, 19 + reach, 1, 4, "#f3db9d");
          r(24, 20 + reach, 2, 2, "#f3db9d");
        } else r(12, 16, 4, 8, "#a74c60");
        break;

      case "codex":
        // A squat clockwork body, a revolving lens, and a wrench instead of a wand.
        r(4, 13, 20, 14, outline);
        r(6, 13, 16, 12, "#775441");
        r(7, 14, 14, 3, "#d1a364");
        r(7, 24, 14, 3, "#aa784e");
        r(3, 15, 5, 7, "#9e7755");
        r(21, 15 + reach, 4, 8, "#9e7755");
        r(8, 25, 4, 4 + step, "#766358");
        r(16, 25, 4, 4 - step, "#766358");
        r(8, 4, 12, 10, "#a47a51");
        r(9, 5, 10, 2, "#f0cb8b");
        r(7, 9, 2, 3, "#7f594a");
        r(19, 8, 3, 4, "#d1a364");
        r(15, 2, 2, 3, "#bd9257");
        r(15, 1, 2, 1, "#b0ebcd");
        if (!back) {
          r(front ? 10 : 15, 8, front ? 8 : 6, 4, "#2c3841");
          r(front ? 12 : 17, 9, 3, 2, "#b0ebcd");
          r(11, 18, 6, 5, "#48323c");
          r(12, 19, 4, 3, "#9abfc8");
          r(24, 17 + reach, 2, 10, "#c1bd9f");
          r(23, 16 + reach, 4, 3, "#c1bd9f");
          r(24, 15 + reach, 2, 2, outline);
        } else {
          r(11, 16, 6, 7, "#4b3e43");
          r(12, 18, 4, 2, "#d1a364");
        }
        break;

      case "opencode":
        // A mushroom cap, patched apron, and a bubbling specimen jar.
        r(6, 13, 16, 16, outline);
        r(7, 15, 14, 13, "#375e56");
        r(10, 16, 9, 12, "#78956c");
        r(9, 19, 11, 2, "#c7af82");
        r(12, 22, 5, 3, "#b4ba80");
        r(5, 16, 4, 7, "#659480");
        r(20, 16 + reach, 3, 7, "#659480");
        r(10, 8, 9, 8, "#bc996f");
        r(3, 7, 22, 4, "#395c56");
        r(5, 4, 18, 5, "#6faa91");
        r(8, 2, 12, 4, "#91c4a5");
        r(10, 1, 7, 2, "#b3cba4");
        r(6, 6, 3, 2, "#e1dda9");
        r(16, 3, 3, 2, "#e1dda9");
        r(21, 7, 2, 2, "#e1dda9");
        if (!back) {
          if (front) r(11, 12, 1, 1, outline);
          r(16, 12, 1, 1, outline);
          r(22, 18 + reach, 5, 8, "#9ed2b2");
          r(22, 17 + reach, 5, 2, "#d1ac77");
          r(23, 22 + reach, 3, 3, "#459a70");
          r(24, 20 + reach, 1, 1, "#edf6c1");
        } else r(11, 16, 7, 8, "#9d754f");
        break;

      default:
        // Indigo observatory robes and a pair of stars orbiting an astrolabe.
        r(6, 14, 16, 15, outline);
        r(7, 15, 14, 13, "#403f75");
        r(9, 15, 10, 12, "#6175a8");
        r(7, 24, 14, 2, "#d3a765");
        r(5, 17, 4, 6, "#677db2");
        r(19, 16 + reach, 3, 6, "#677db2");
        r(10, 7, 9, 8, "#ac7c63");
        r(8, 3, 13, 7, "#43466f");
        r(9, 2, 10, 6, "#6378a9");
        r(7, 7, 15, 2, "#d9b677");
        r(12, 3, 2, 3, "#f4d796");
        if (!back) {
          if (front) r(11, 11, 1, 1, outline);
          r(16, 11, 1, 1, outline);
          r(23, 14 + reach, 3, 9, "#d9b677");
          r(21, 16 + reach, 7, 3, "#d9b677");
          r(23, 17 + reach, 3, 2, "#fff0ae");
        } else r(12, 16, 4, 9, "#91a1cf");
        r(3, 7, 2, 2, "#abd5ee");
        r(24, 4, 2, 2, "#f4d796");
        break;
    }
    if (pose === "attention") {
      r(1, 12, 2, 4, "#ffd58c");
      r(1, 17, 2, 1, "#ffd58c");
    }
    ctx.restore();
  }
  return {
    names,
    hints,
    prop,
    roomArt,
    avatarReady: () => !!spriteSheet.naturalWidth,
    portraitKey: (agent) =>
      [agent.platform, agent.kind === "subagent", adeptsReady()].join(":"),
    figure,
    adeptsReady,
    avatar,
    avatarWidth,
    avatarHeight,
    roster,
  };
})();
