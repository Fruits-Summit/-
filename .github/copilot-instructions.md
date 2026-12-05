# Copilot Instructions

## Project overview

This is a small static browser game named **SKYBOUND**. There is no package manager, build pipeline, backend, or framework:

- `index.html` provides the page structure, HUD, canvas, start/finish overlay, and script/stylesheet links.
- `style.css` owns the responsive shell and the visual appearance of the HUD, overlay, controls, and canvas frame.
- `game.js` owns the complete game loop, input handling, physics, collision detection, camera, rendering, and game-state transitions.
- `README.md` contains only the project title and a short Japanese practice note.

## Run and validate

No build or dependency installation is required.

Run the site from a local static server from the repository root:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.

There is currently no test framework or lint configuration. Check the JavaScript syntax directly when editing `game.js`:

```bash
node --check game.js
```

The primary validation is a browser smoke test: load the page, start the game, test movement and jump controls, collect coins, fall/lose a life, and reach the goal. Keyboard bindings include `A/D`, arrow keys, `W`, `Up`, `Space`, and `Enter`.

## Architecture and game-loop conventions

The game uses one 960x540 HTML canvas and a 3600-unit logical world:

- `canvas.width` and `canvas.height` define the fixed rendering coordinate system.
- `WORLD_WIDTH` defines world bounds; `cameraX` translates world coordinates into canvas coordinates.
- `platforms` and `coinStarts` are static level data in `game.js`.
- `frame(time)` is the animation entry point. It normalizes frame delta, calls `update(delta)` only while playing, calls `draw(time)`, and schedules the next frame.
- `resetGame()` restores player, coin, life, collection, and camera state.
- `gameState` is `ready`, `playing`, `won`, or `lost`; state transitions are reflected through `showOverlay()`.

For code changes, keep world simulation and screen rendering separate:

- Collision and win/life logic use untransformed world coordinates.
- `draw*()` functions generally apply `cameraX` before rendering world objects.
- The camera target follows the player in `update()` and eases toward it.

The update function deliberately carries frame-rate normalization in `step = Math.min(delta / 16.67, 2)`. Preserve this shape when changing movement, gravity, camera smoothing, or timers so speed does not become frame-rate dependent.

## Key conventions

- DOM selectors and mutable element references are established near the top of `game.js`; HUD updates go through `updateHud()`.
- Overlay copy and button text are set in `showOverlay(kind)` rather than through separate HTML content.
- Input state is held in `keys`; `jumpRequested` is a one-frame edge request, and `blur` clears held keys.
- Entity rectangles use `{ x, y, w, h }` and collision checks use `intersects(a, b)`.
- Platform collision distinguishes descending landings from head bumps by comparing previous and current vertical positions.
- Coins are cloned from `coinStarts` by `resetGame()` and marked with `taken` instead of removed.
- Styling is plain CSS with no preprocessors or component system. The mobile breakpoint is `640px`.
- User-facing content is primarily Japanese, with short English labels and eyebrows. Preserve this mixed-language style.
- The canvas frame is 16:9 and the page is designed around a dark navy, lime, coral, and pale sky palette. Reuse existing CSS variables/design values when possible.
