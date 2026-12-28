# Prompt: how this game is built

Paste this at the start of a new conversation that works on `game/next`. It gives the technology only. State and tasks: `HANDOFF.md`. Look: `ART.md`. Story: `STORY.md`.

---

You are working on ONE NIGHT IN TOKYO, a browser game: an AH-64A attack helicopter over central Tokyo on the night of 24 November 1989. Seven missions, five weapons, flight from behind or from the cockpit.

## In one paragraph
Plain JavaScript modules on three.js 0.188 (WebGL2), no game engine and no physics library. esbuild makes one bundle; `pack.js` puts code and every asset into a single `page.html` of about 23 MB that loads nothing from the network. The city stands on the real street plan of Tokyo. Most of what is seen is made by shaders from small tables of numbers; Blender makes the parts, textures and interiors ahead of time. All sound is synthesised.

## The frame, in order (src/main.js)
1. Input -> `S.in`; `pilot.js` helps when flying with arrows only -> `flight.js` moves the aircraft in fixed small steps, with the chase camera on damped followers.
2. `game.js` update: missions, enemies, weapons, story. Then traffic, then people.
3. Extra views: reflection probe (one cube side a frame), street mirror (low altitude only), cached shadow map.
4. `city.cull`, then `post.js`: HDR scene with multisampling -> occlusion, contact shadows, lit air -> cockpit and sight -> glow -> grade -> grain.
No frame is blended with the one before (only the mist is) and nothing is scaled up. Sharpness is the first rule.

## The city
- `geo.js` reads `assets/tokyo.bin` (made by `tools/geo`): footprints, heights, roads, rails, water. Metres, x east, z south. Offices and blocks of flats are raised 1.35 to 2.4 times so streets are canyons; `KEEP` lists mission places that are not.
- `tokyo.js` decides what every building is (kind, skin, storeys, lit windows, shops, signs) from a fixed seed. `density()` says how busy a place is.
- `facade.js`: a far wall is one quad; its shader draws storeys, bays, relief and rooms behind the glass. `bays3d.js`: within about 105 m of the camera (HIGH) each bay is real geometry from `assets/bays.bin`, drawn first as depth only. Both share one hash, so the building does not change when you come near. `assets/skins.webp` holds six photographed surfaces.
- `store.js` keeps boxes, walls and so on in textures and draws each kind in one call; blocks hidden behind houses are skipped.
- `signs.js` one sign atlas; `shops.js` shopfronts with depth; `near.js` street detail built around the camera; `slice.js` one Ginza stretch lit in Blender; `lm-*.js` landmarks (Tower, trains, expressway, water).
- Life: `net.js` lanes, junctions, signals; `traffic.js` cars; `crowd.js` and `people.js` 27 characters skinned on the GPU.

## Light
Thousands of lamps and signs are not three.js lights. They are added into maps (`lightmap.js`) and a 3D volume (`lightvol.js`), and `lit()` in `world.js` lets any material read them. Explosions and muzzle flashes are four moving lights in uniforms (`U.fl`). A new surface must go through `lit()` or it will look pasted in. `surface.js` adds reflections and calms glints.

## Aircraft, fight, instruments
- `tools/heli-model.mjs` is the only source of the helicopter -> `assets/heli.bin`; `heli.js`, `airframe.js` paint and move it; `gunship.js` is the enemy; `cockpit.js` and `rig.js` the two seats.
- `town.js` answers every collision and line of sight from the footprints. `fx.js` fire, smoke, tracers; `punch.js` recoil, slow motion; `ruin.js` wrecks; `audio.js` sound.
- `places.js` holds the seven STAGES and the people met; `pace.js` keeps the night from going quiet.
- Instruments are HTML and CSS over the canvas in thin Oxanium type: `mission.js`, `arms.js`, `kneeboard.js`, `hud.js`. Aiming is drawn in WebGL: `sight.js`, `visor.js`.

## Quality (src/quality.js)
HIGH, MEDIUM, LOW, and AUTO. A computer always gets HIGH; when frames are late only hidden effects go, and at the very end pixels above 3.7 million. The small line at the upper right shows tier, pixels, frames a second. Speed on a real graphics card has never been measured by us.

## Build, look, test
- `export NM=<node_modules> NODE_PATH=$NM:/opt/node22/lib/node_modules; ./build.sh && node pack.js`
- See it: `node view.js <dir> back,ave2 q=high hud` (places also as x:height:z:heading). Cost: `perf.js`, compare columns only.
- Before an update: `play.js` (a bot flies the whole campaign), `keys.js` (real keys), `packed.js` (the packed page), `doctest.js`. Run them side by side in the background.
- Update: `publish_files` with the same slug (HANDOFF.md) and the live version.

## Traps already paid for
- The browser here has no graphics card: a picture takes seconds. Never report real speed from it.
- GLSL inside template strings: a backtick or `${` in it breaks the build. Lines in src are long; a `//` comment in the middle of one removes the rest of it.
- A change of heights or plan can leave `findPlaces()` without a roof to land on: load the page once right after it.
- Hiding a light rebuilds every shader; set its intensity to 0 instead.
- Page limit is about 23 MB: a new texture must be paid for with an old one.
