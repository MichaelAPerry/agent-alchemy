# Chamber sprite sheets

The bestiary has one transparent 64 × 64 cell per collection ID, with sixteen cells per row. The first 24 IDs keep their original names for existing collections. The remaining slots complete the Goetia and add nine original angelic orders with eight mantles each. A spirit's rarity belongs to its entry in progress.py.

The Goetic names follow the [Mathers and Crowley edition of the Goëtia](https://lo2.org/pdf/celepha%C3%AFs/mathers/Mathers-and-Crowley.Goetia.pdf). The angelic orders and creature interpretations are game designs.

Built-in image generation produced the creature sheets from prompts specifying six creatures per row, four rows, transparent padding and full-body 16-bit battle sprites. Goetic prompts specified individual forms such as Buer's wheel of legs, Stolas's owl and Amdusias's unicorn. Angelic prompts paired the nine orders with pearl, cinder, tide, thorn, frost, amber, dusk and star motifs. The legacy bindings received their own sheet. The game uses the packed result in chamber-bestiary.png.

The chamber-furnishings.png atlas contains six rows of six cells covering furniture, the familiar, columns, cabinet, plaque, switch and medallion. The generation prompt called for plum lacquer, patinated copper, moonstone and verdigris. The character prompt specified the four agents across the top and their four elemental dancers below. The repeatable slate floor and wall are separate 128 × 48 pixel tiles.

## Binding ceremony

`chamber-ceremony.png` is an original sheet made with built-in image generation using `chamber-bestiary.png` as the palette and pixel-scale reference. The prompt requested antique gold, warm ivory, muted gemstones, violet shadows, and nine isolated effects on transparent RGBA. The generated sprites were cropped individually, downsampled with alpha weighting, and packed into a transparent 192 × 192 PNG with nine 64 × 64 cells.

The rows contain the descending triangle, burning sigil and whole seal, then the breaking seal, column and earth sparks, then air, fire and water sparks.

Generation prompt

> Create one original transparent RGBA pixel-art effect spritesheet for Agent Alchemy, matching attached bestiary palette of antique gold, warm ivory, muted gemstones and violet shadows, crisp 64-native-pixel sprite clusters. Square canvas with exactly 3 equal columns and 3 equal rows, each isolated sprite centered in its own cell with generous clear gutters. Left to right, top to bottom: descending downward filigree triangle, circular burning occult sigil, closed wax-and-gold seal; cracked seal with outward flying fragments, single vertical ivory-gold light column, moss green earth sparks; yellow air sparks, coral fire sparks, cyan water sparks. Keep all sprites fully inside their cells, leave transparent space around and inside shapes. No text, no labels, no cell outlines, no backdrop. Effects should read at 48px.

## The Descent

`web/arcade/descent/descent-art.png` is an original 448 × 256 RGBA atlas with seven columns of 64 × 64 cells. The first 12 cells are painted in code so the masonry courses register across repeats and across both floor variants. Each quarter (earth, water, air, fire) has two floor cells and one wall cell. Built-in image generation supplied the remaining 16 sprites in one pass. The cutouts were cropped, sampled into the 64 × 64 cells, and packed with transparent backgrounds. The west-facing adept mirrors the east-facing sprite. Named spirits still use `chamber-bestiary.png`. Ward appears on the player when active. The Descent's renderer view does not expose active Veil or Still timers, so their artwork marks the corresponding invocation buttons.

Generation prompt

> Create an ORIGINAL 16-bit pixel art game sprite sheet for a top-down occult roguelike. Reference image ONLY for palette and pixel craftsmanship: antique gold, warm ivory, muted gems, plum shadows. Exact 4 by 4 evenly spaced square grid, all 16 icons separate, centered in their cells, generous transparent padding. Square canvas, true transparent background, no text, no frames, no grid lines. Row 1 left to right: same hooded plum-and-gold adept facing down (dark hood opening), facing up (hood back), facing right in profile, faceless shadow entity upright. Row 2: same faceless shadow entity crouching, stone stairs descending into darkness viewed from above, golden occult floor circle seen from above, thin open golden binding triangle seen from above. Row 3: ivory salt crystals, ochre sulfur shards, silver-blue mercury vial, antique red vitality crystal. Row 4: small hollow gold ring, teal ward shield, lavender veil eye, icy still snowflake. Crisp clusters of visible pixels, no blur, clear silhouettes, top-down three-quarter character perspective. Keep each design inside central 75% of its cell.

## Adepts, apprentices and ability icons

`chamber-adepts.png` (384 × 192) and `web/arcade/descent/ability-icons.png` (448 × 32) were made by Codex with built-in image generation, one image each, using `chamber-characters.png` and the Descent sheet as style references. The sheet has a herald, a courier, a diver and a hearth-keeper above, and an apprentice for each of the four masters below. The courier is not used: it is too close to the Ink Warden. The diver and hearth-keeper wait for platforms named `deepseek` and `local`. The icons follow the order of `LABELS` in `descent-model.js`.
