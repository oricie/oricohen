# ONE NIGHT IN TOKYO: state on 28 Dec 2026

three.js game, US Army AH-64A over the real Tokyo, night of 24 Nov 1989. One packed page.

**What the owner wants:** dark, photoreal Tokyo (`../ref/REFERENCE_BRIEF.md`), perfect sharpness and no blur, calm speed, a tactile AAA cockpit of worn steel, reflections on metal and glass from the lights really in the scene, exciting sights, menus as glowing night vision graphics (not physical panels).

**Link:** https://claude.ai/artifact/KVknYAuH9aUuCAFwT5yVaf, always update this one. Slug `95c84e13-6958-4647-add4-e43f5c6e3a50`; get the live version first, then publish index.html.

**Build:** `NM=<node_modules with three and esbuild; install package.json with --legacy-peer-deps> NODE_PATH=/opt/node22/lib/node_modules ./build.sh && node pack.js` gives page.html (limit 23 MB, now 21; over 16 MB it can only be published with `publish_files`, not `publish_version`).
**Tests:** `packed.js` (WAIT=600000), `keys.js`, `play.js --arrows`; pictures `shot.js`, `phases.js <dir> <names>`, `cockpit.js <dir>`. Browser work is slow here, minutes each.

**Where things are:** flight and speed `src/pilot.js`, `src/flight.js`; sights `src/sight.js`; seat `src/cockpit.js`, `assets/pit*`, `tools/pit.py`; steel HUD `src/kneeboard.js`, its live reflections `src/steel-light.js`, `tools/kit/steel.py`; pause, TAB map and words on the visor `src/scope.js`, `src/map.js`; sky and grade `src/sky.js`, `src/post.js`; walls `src/facade.js`, `src/world.js`.

**Done on 28 Dec 2026:** steel HUD mirrors the real lights; seat sides, dials and gloves readable (two dim lamps, seat files from one matching bake); walls and roofs from above darker and neutral; sights looked at in a fight (`phases.js <dir> sgun,srkt,slock,skill`), overlaps removed.
**Checked (the version behind the link):** packed page opens and fires, all keys, the whole campaign with arrows. Same three passed with the Ginza slice, now behind the link (version 1798464717-5e64). Not checked: frame rate on a real graphics card or phone with the slice, whether the 21 MB page opens fast enough, `phases.js` pictures, seat in a turn, on fire or during a lock, other screen sizes.

**NEXT, owner on the live version, 28 Dec 2026:** "The game seems to be very heavy, and all the graphics of the systems with the panels and the metals still look like complete shit, without an identified unique game art, which we discussed earlier."
Second message, same day: "Also, the beginning with the clipboard and the illustrations, they look so bad. This looks like an ugly art. It's not realistic. It doesn't look like the army. The initial clip also is cut in a funny way, and you see an old-style helicopter. It doesn't look like AAA super realistic game at all. Just fix all of it. Make no mistakes. Double-check yourself. Activate agent. Be economic with the usage of tokens. Use the references."
0. **Start screen and opening clip** are as important as the panels. Pictures: `node phases.js <dir> brief,intro1,intro2,intro3` (slow, run in the background). Clip: `src/game.js` M==='intro' (7.2 s, one camera move). The start picture: `python3 tools/start/scene.py out.png 128 1920` (reads `assets/heli.bin`; render again after a change of the aircraft, then save as `assets/start.webp`; if the camera moved, put the beacon from `out.json` into `--bx/--by` in index.html). Control: `tools/start/control.py`. Painted skin for it: `tools/start/skin.mjs`. Blender: `pip install bpy==5.3.1` works on Python 3.13.
1. **Speed first.** Measure passes, resolution and samples per tier (`src/quality.js`), then cut. Start-up went from 11 to 17 s in the software renderer with the volume light: precompute it or spread it over frames. The Ginza slice (nine buildings) is about 8.6 of 20 MB of assets.
2. **Panels: the rusty steel kit is rejected. Do not polish it, throw it out.** The third session only shrank it by 30%. Why it fails: every panel has the same brown rust noise, three styles are mixed (rust boxes, amber web-like text, green visor marks), and at this size the wear reads as dirt. Take the lunar lander reference below: few things, matt grey paint, edges worn to metal, one hard light, two readings, one line of instruction, no frames. Then one signature of our own used everywhere. Judge on one sheet at real size before it goes in.

**LIVE NOW: version 1798467292-cc62 = the third-session build (whole city).** packed.js, keys.js and play.js --arrows all passed on it. The Tower upper ledge no longer traps the aircraft (`node doctest.js`: 13 of 13 approaches land, was 8). Frame time in the software renderer, medium, avenue view: 2126 ms before, 2068 ms now; page load there 11 s before, 17 s now. Never measured on a real graphics card; phones, Safari, Firefox never checked. Left: near trees are flat cards, plain pavements, simple people and shop goods, walls have no real depth at the edges. The sign atlas is full.

**Third session, 28 Dec 2026: the whole city relit and rebuilt in the shaders, not in one spot.** The owner had said: "Everything looks as before. You must build everything, and everything you build must apply to the whole city." Keep judging every picture from the START of the game and the first minute, never from a showpiece.
- **City light, `src/lightvol.js`:** 768 x 768 columns of 4 m, 12 heights to 110 m. Every lamp, shop, sign and lit front (`lights.add`, last number 2 = only for the volume) is put in where it hangs, then passed on 16 times from cell to cell; houses block it. Made at load on the graphics card (about 6 s in the software renderer). `lit()` in `src/world.js` reads it for every surface except ground and paint, which keep the finer flat map. Strength: `*.88*` in `lit()`; spread: `.80` and `.34` in `lightvol.js`.
- **Walls, `src/facade.js`:** torn noise gone, neutral greys, rooms with contrast instead of white panes, fewer blinds, dark glass that shows the street and the lit windows across it, each pane tilted a little.
- **Street:** black asphalt, long reflections (6 taps), lamps mirrored at true size, dim road paint, grey rails.
- **Signs and adverts:** upright signs differ in width, height and gaps; adverts go round (`turn()` in `src/tokyo.js`) so the same one does not repeat side by side; 12 new printed boards in `src/signs.js`. The sign sheet is now FULL: anything new must be small, or the page stops with "sign atlas full".
- **Instruments:** 30% smaller on a desktop, warning caps show only when lit.
- **Pictures:** `view.js <dir> start,ave,up,lane q=high|medium|low [hud]` loads once and takes the player's view in about a minute; places as x:height:z:heading. `phases.js` has f12, f30, f55 (the first minute, flown by the test pilot, low quality).
- Cost in the software renderer: the volume light costs the same per frame as the old one (2.10 s against 2.13 s, medium). The glass reflections came after and were not compared. Page still 21 MB.
- **Next:** trees up close are still flat cards; pavements are plain; people and shop goods simple; walls are still flat quads, so their edges have no depth; explosions other than the big one; seat. The FACADE KIT in Blender was not built: the shader way held.

**The Ginza slice (28 Dec 2026, second session): built.** Nine buildings of Chuo-dori at Ginza 4-chome (game x 966, z -826) and one explosion. Tools in `tools/slice`, game side `src/slice.js`, `src/fx.js` (hero blast).
- Remake: `scene.py bake <dir> <samples>` (6 min at 40), `pack.py <dir> assets light|tex|mesh`, `props.py <dir> assets`, `blast.py <workdir> assets 144 256` (2.5 min). Needs bpy 5.3.1, numba, Poly Haven files through `ATLAS`, `ATLASPNG`, `TEX`, `MDL`, `ROOMS`, `GRIME` (read the heads of the files). Atlas and textures are not in the repo: `dl.polyhaven.org` is open.
- Pictures: `shot.js <dir> sdrive,sstreet,swalk,swall`; explosion `tools/slice/boom.js <prefix>`.
- How the light works: Cycles light map (direct and bounced) + cage of light meters for grain, people, cars and loose things + three street pictures for box-true reflections + the old planar mirror on the wet ground + flashes on top.
- Blender's own fluid solver crashes in the bpy module, so the fire ball is our own gas simulation.
- Still unreal: shop goods and people inside are simple; walls and pavement too clean close up, few posters; shop people and walkers simple up close; parked things few; signs' light is in one layer, so a sign that flickers does not dim its light on the wall; the slice ends abruptly against old buildings. No real photographs of Tokyo were reachable (blocked), only European night panoramas.

**The brief for the slice, kept for what is not done yet:**
**FIRST, before anything below (owner, 28 Dec 2026: the last iterations are bad; "I said realistic a million times"):** REALISM is the whole demand. Stop polishing small things. Read all of `../ref/REFERENCE_BRIEF.md` before touching code; it holds the owner's full list of requests.
Rebuild ONE slice, a low flight down one Ginza street with one explosion, until it passes for a photograph next to real night photos of Tokyo; only then spread it to the city. What failed on 28 Dec, judged from pictures:
- Buildings up close are boxes with a texture: needs real depth, real materials, windows with rooms and people behind them.
- Explosions: hardly any black smoke; needs a white core, orange, deep red, thick rolling black smoke, debris, light on the walls.
- Streets nearly empty: dense traffic, people on the pavements.
- Too many instruments on the screen: he asked for small and tight with one clear next step.
- Gloves and hands look fake.
**The feeling to reach, in the owner's words (28 Dec 2026):** "I want to feel the city from the street, from its dirt and its details, the buildings and the shops and the advertisements and all of that." So judge the slice from street level, close up: grime, stains and streaks on walls, rubbish bags, crates, puddles, cables, vents, posters and stickers in layers, shops with goods and people inside, worn period advertisements.

**Lighting engine first (owner, 28 Dec 2026: "put the emphasis on the lighting engines"), then streets, buildings, materials:**
- Today light on walls and streets is a cheap light field (`splat()`, `lit()`), one reflection probe and one shadow map. That is why it looks flat. Replace it in the slice, do not tune it.
- Bake global illumination in Blender Cycles from the real sources (each sign, window, lamp, storefront) into light maps for direct and bounced light, with ambient occlusion; keep signs' colours in separate layers so they can flicker or go out.
- Real reflections: local probes corrected for position along the street, planar mirror on wet asphalt with roughness from the material, never one probe for the whole city.
- Moving light on top: explosions, tracers, headlights and rotor lamps light walls, smoke and wet ground, with contact shadows. Light count fixed at start (adding lights recompiles shaders).
- Volumetric light in haze and steam; filmic tone curve with real exposure, highlights that keep their colour.
- Buildings: grey, white, small tiles, bronze glass, not brown; windows not a random checkerboard, rooms behind them; city, sky and aircraft reflected in the glass. Real scanned worn asphalt, kerbs, drains, puddles, no visible tiling. True scale for people, cars, signs.
- Older requests are also in `../qa/BRIEF.md` (git history if missing). Ignore `../WORLD_MODEL_PROMPT.md`: it describes the old low-poly look and calls photorealism a failure, the opposite of what the owner wants.
- His original messages about the game engine live in the old conversation and were NOT found in the repo. If he repeats them, write them here word for word.
**How to work (the owner sent a Blender prompt for a snowboard game as the model, 28 Dec 2026), put into our game:**
- Build the slice in Blender (`bpy`), not from boxes in code: sculpted facades, storefronts, frames, pipes, signs in cages, high resolution PBR materials, ambient occlusion and contact shadows, global illumination baked into light maps, then into the game page.
- Layered depth: near signs, mid street, far towers in haze; smoke and steam with volume; wet asphalt; drifting particles.
- Smooth 24 mm chase camera: banking, slight inertia, strong parallax from passing close to things. Aircraft with weight, never robotic.
- Compare Blender frame, game frame and photograph on one sheet; name every unrealistic detail (flat light, repetition, floating things, toy scale), fix, repeat.
- Judge the slice first with no HUD and no overlays.
- Differences from that prompt: his asks for a rendered 15 second film; ours must be played live in a browser under 15.5 MB. And no motion blur: the owner wants perfect sharpness.
The reference picture itself is not in the repo, only its description: use it if the owner attaches it, otherwise work from real photographs.

**Reference the owner sent (28 Dec 2026, "a beautiful rendering of the inside of a spacecraft"): a lunar lander cabin in a playable game.** The bar for our seat and screen, after the street. What makes it real:
- ONE strong light, through the window. A hard, narrow strip of it falls across panel, cables and stick; everything else is nearly black but still readable. No even fill, no coloured glow everywhere.
- Few, large, real things: toggle switches with collars, slotted screws, two round dials with an orange arc, a cable bundle in clamps, a hand controller. Matt grey paint, edges worn to metal, dust in corners.
- The hand: a thick glove with sewn seams, a wrist ring with a red latch, cloth folds on the sleeve; fingers wrap the grip.
- Screen: only two readings (ALTITUDE, FUEL), one line of instruction ("On course, release stick") and a small ESC MENU. Plain white letters, no frames. This is "small and tight, one clear next step".
- Muted warm grey palette, one red, one orange; crisp, no blur or glow.

**Small leftovers, only after that:**
1. Gloves: fingers and thumbs look plain and a little like bone up close; wrists sink into the dark corners.
2. A very large roof seen from close by is almost black; low walls by bright streets are still slightly warm.
3. Small labels on the steel HUD (STEP, MHZ) lose contrast during a flash.
4. Frame rate on a real graphics card was never measured; phones, Safari and Firefox never checked.
