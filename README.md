# Escape the Giant's Room

A browser-based 3D platform and escape-room game built with JavaScript and WebGL 2. The player is miniature-sized inside a giant's bedroom and must explore the room, collect three keys, and reach the exit before the six-minute countdown expires.

## Run the game

**Requirements**

- A modern desktop browser with WebGL 2 support (Chrome, Edge, or Firefox).
- No server, package installation, or external assets are required for the standalone build.

**Standalone build**

Open `escape-giants-room.html` in a WebGL 2-capable browser. This file contains the page and bundled JavaScript, so it can be run without the source folder.

**Source project**

1. Extract `giants-room.zip`.
2. Open `giants-room/index.html` in a supported browser.

The source page loads the JavaScript modules from `src/`, so keep the folder structure intact. If the browser blocks local scripts in your environment, serve the folder with a simple local HTTP server and open `index.html` through `localhost`.

For lower rendering cost, append `?low` to the page URL. This selects a smaller shadow map and disables high-DPI scaling.

## Gameplay

The room contains three keys, each placed in a different part of the level:

- **Gold key:** climb the stack of books to reach the top of the bookshelf. Press the red button there to open the pencil-case gate on the desk.
- **Silver key:** navigate the toy-brick maze and reach the key in its deepest section.
- **Ruby key:** cross the dust pit using the pencil or ruler, avoid the rolling ball, climb the brick steps, and reach the desk beyond the gate.

Collecting all three keys unlocks the giant door. Reach the door to finish the level.

The Giant returns after **6 minutes**. Footsteps begin as the timer reaches three minutes, and the room becomes more dangerous as the final minute approaches. The countdown stops while the game is paused or a note is open. Two checkpoints provide respawn locations; falling into the pit or colliding with a hazard sends the player back to the latest checkpoint, or to the starting position if none has been reached.

Four sticky notes are placed around the room. They provide clues about the keys and the route through the level.

## Controls

| Input | Action |
|---|---|
| `W` `A` `S` `D` | Move relative to the camera |
| `Shift` | Run |
| `Space` | Jump; releasing it early produces a shorter hop |
| Mouse movement | Rotate the follow camera while pointer lock is active |
| `Left click` | Read a nearby sticky note |
| `E` | Read a nearby sticky note; also close the note overlay |
| `Arrow keys` or `Q` / `E` | Rotate the camera |
| `Esc` or `P` | Pause or resume |
| `R` | Respawn at the latest checkpoint or starting position |

Note interaction is proximity-based: left-click and `E` open the note only when the player is close enough. The mouse click does not activate distant notes or general world objects.

## Implementation

The game uses a small custom WebGL 2 renderer rather than a third-party game engine. Scene geometry is generated in code; textures are drawn procedurally with the Canvas 2D API. Audio effects are synthesised in JavaScript, so there are no downloaded sound files.

Each rendered frame uses two passes:

1. A depth pass renders shadow-casting geometry from the light's point of view into a shadow map.
2. The scene pass renders the room, dynamic entities, and player using the camera matrices, materials, textures, lighting, fog, and shadow map.

Gameplay updates use a fixed simulation step of 1/60 second. Rendering runs through `requestAnimationFrame`; the simulation accumulator keeps physics updates separate from the display refresh rate.

Collision is handled with axis-aligned bounding boxes (AABBs). The player controller resolves movement per axis, while ray-versus-AABB tests support camera collision. Keys, checkpoints, notes, hazards, the gate, and the exit are represented as level entities or triggers and updated by the game state logic.

## Source layout

| Path | Responsibility |
|---|---|
| `index.html` | Game canvas, HUD, menus, note overlay, and script loading order |
| `src/main.js` | WebGL initialisation, fixed-step loop, shadow pass, and scene rendering |
| `src/gl.js` | WebGL shaders, uniforms, and shadow framebuffer setup |
| `src/math.js` | Matrix and vector operations used by the renderer and camera |
| `src/mesh.js` | Procedural cube, sphere, and frustum mesh generation |
| `src/textures.js` | Procedural material textures and texture-array setup |
| `src/level.js` | Room layout, platforms, maze, puzzle objects, checkpoints, and hazards |
| `src/entities.js` | Renderable parts and animation for keys, notes, checkpoints, hazards, gate, and door |
| `src/player.js` | Player movement, jump physics, and articulated character model |
| `src/physics.js` | AABB collision resolution and ray-box intersection |
| `src/camera.js` | Follow/orbit camera, smoothing, collision handling, and camera effects |
| `src/input.js` | Keyboard state, pointer lock, mouse movement, and left-click input |
| `src/game.js` | Game states, objectives, interactions, timer, checkpoints, and win/loss rules |
| `src/audio.js` | Synthesised sound effects |
| `build.py` | Bundles `index.html` and `src/*.js` into the standalone HTML file one directory above the source folder |
| `tests/run.js` | Headless checks for math, physics, controller behaviour, camera collision, and level validity |

## Build

Python 3 is required to run the bundler. From the `giants-room` directory:

```bash
python build.py
```

The script writes `escape-giants-room.html` to the parent directory. It does not install dependencies or download assets.

## Tests

The project includes a Node.js test script. From the `giants-room` directory, run:

```bash
node tests/run.js
```

The checks cover matrix operations, collision and ray casting, player movement and jump behaviour, camera collision, required level jumps, maze reachability, bridge traversal, hazard placement, and key/door state assumptions. These are headless logic checks; they do not replace testing the rendered game in a browser.

## Graphics topics demonstrated

- **3D transformations:** translation, rotation, and scaling are composed with matrix operations to place and size scene objects.
- **Hierarchical modelling:** the player character is assembled from parent-child body parts, allowing torso lean and limb animation.
- **Camera and projection:** a perspective projection and look-at view matrix produce the 3D view; the follow camera is smoothed and adjusted to avoid geometry.
- **Lighting and materials:** Blinn–Phong shading combines diffuse and specular response with ambient and point lighting. Material parameters control shininess and emissive appearance.
- **Texture mapping:** procedural textures are stored in a `TEXTURE_2D_ARRAY`; world-space planar mapping is used for box-like surfaces, with UV mapping for the ball.
- **Shadows:** a directional-light depth pass creates a shadow map, sampled with percentage-closer filtering (PCF) in the scene pass.
- **Animation:** the player, keys, hazards, gate, and door use time-based transforms and interpolation.
- **Collision and interaction:** AABB collision constrains movement, while proximity checks and trigger volumes drive notes, pickups, checkpoints, hazards, and the exit.

## Limitations

- WebGL 2 is required; browsers or devices without WebGL 2 cannot run the game.
- The game is designed for keyboard and mouse input on desktop. Touch controls are not implemented.
- The project does not use an external physics engine, game engine, asset pipeline, or package manager.
