# Arcade integration

The break-room Arcade action opens four local games; placing the earned arcade
cabinet provides the same entry point from the canvas. All are optional
recreation: they do not publish observer events, award XP, contact a model, or
make external runtime network requests.

## The Descent

An original turn-based roguelike in `web/arcade/descent/`. A spirit can be met, bound or carried only after the lab has bound it; everything else is an unnamed shade. It reads `progress.spirits` and changes nothing. Runs are saved in the browser.

## The Unwritten Atlas

A combining game by NobleStripes (MIT), bundled unmodified in `web/arcade/atlas/`. It runs in an `allow-scripts` frame with no access to this page, its storage or the network. `bridge.js` gives it saved progress, limited to 1 MiB.

## Breakout

Breakout is a native, dependency-free canvas module in `web/js/arcade.js`. Its
brick patterns and basic game structure adapt the MIT-licensed Breakout page in
[`mazipan/mini-games`](https://github.com/mazipan/mini-games/blob/a9421318e6f4644c5f144df78576114db60de8a6/src/games/breakout/index.njk),
pinned to commit
[`a9421318e6f4644c5f144df78576114db60de8a6`](https://github.com/mazipan/mini-games/commit/a9421318e6f4644c5f144df78576114db60de8a6).
The required MIT notice is preserved at `web/assets/arcade/LICENSE`.

The adaptation uses Agent Office styling and lifecycle rules. Physics use a
bounded delta-time step instead of frame-count movement. The game accepts
canvas-scoped arrow keys and pointer dragging, resizes through CSS, stores only
a browser-local best score, and stops its sole animation frame when the arcade
panel or page is hidden. Reduced-motion and the office pause control pause the
game; an explicit Start or Resume opts into essential game motion without
changing the office-wide preference.

Brick contacts first check the visible circular ball against the brick rectangle,
so passing outside a corner cannot damage a brick. A hit separates the ball from
the surface before the next physics substep, preventing repeated damage from one
contact. Deterministic regressions cover corner misses and armored-brick hits.

No upstream favicon is copied. The upstream favicon generator uses Twemoji
graphics, which have their own CC BY 4.0 terms separate from the game's MIT
code.

## Snake

Snake adapts the startup, turning, movement and scoring logic from the same
pinned MIT-licensed repository's
[`src/games/snake/index.njk`](https://github.com/mazipan/mini-games/blob/a9421318e6f4644c5f144df78576114db60de8a6/src/games/snake/index.njk).
Its attribution shares the existing MIT notice. It does not copy the upstream
site's global keyboard listeners, automatic AI attract mode, interval loop,
favicon, or confetti dependency.

The board uses 24 by 18 cells in the existing 480 by 360 canvas. Eating food
adds ten points, increases length, and advances a level every five foods.
Movement starts at 450 milliseconds per cell and speeds up by 25 milliseconds
per level, bounded at 100 milliseconds. The shared arcade animation loop drives
elapsed time; monitor refresh rate does not change the game's speed.

Only one direction change can be queued per movement tick. Reversals and
invalid directions are rejected. Moving into a departing tail cell is valid,
while occupied body cells and walls end the game. Food is selected from the
remaining free cells, and a full board wins instead of looping forever while
searching for a spawn location. The model is exported for deterministic tests.

The head's eyes face the movement direction, the body uses alternating pixel
segments, and food is drawn with the office palette. Canvas arrows and WASD,
swipes, and labeled 44-pixel-minimum direction buttons share the same model.
Direction buttons do not implicitly resume a paused game. Moving focus from the
canvas to the direction pad preserves an already accepted turn; pausing still
clears queued input. Selecting a game
focuses its visible Start or Resume control and paints its own title immediately.

## Controls and persistence

- **Breakout:** drag on the canvas or focus it and hold Left/Right. Start,
  Pause/Resume, Restart, and Choose another game are ordinary buttons. Movement
  keys never resume a paused round; use Resume explicitly.
- **Snake:** focus the canvas for arrows or WASD, swipe across the canvas, or
  use the labeled direction buttons. Start, Pause/Resume, Restart, and Choose
  another game use the same shared controls as Breakout.
- Breakout and Snake have separate best-score keys, each namespaced for
  `observer` or `preview`. Scores are saved when they increase, not only on game
  over. Invalid stored values are ignored. With storage unavailable, the
  currently selected game's best remains in memory.

All arcade actions are decorative. Tests must verify the main play controls,
panel and tab lifecycle, input scoping, and local asset delivery without
external requests. The model and host tests run with `npm test`; the Snake
desktop/mobile flows join `npm run test:browser`.
Enabling reduced motion during active play pauses even after an earlier local
motion opt-in. Start or Resume is required again and does not change the
system or office-wide preference.

## Pointer controls and paddle contacts

Breakout's paddle catches the circular ball only along its upper face. Empty
corner space and balls already below the paddle cannot trigger a return. Center
hits retain a small sideways component in the incoming direction so a cleared
column cannot trap play in an endless vertical bounce; edge angles are bounded.

Breakout and Snake track one active pointer at a time. A second finger cannot
replace the first swipe or drag, and cancellation releases the active input.
Right and middle mouse buttons do not steer the paddle; touch and keyboard
controls still work. The host Pause button preserves the action selected on
pointer press. Keyboard activation uses the current button state, and an
abandoned pointer press is cleared rather than carried into a later click.
