# ONE NIGHT IN TOKYO: state on 31 Dec 2026

## LATEST, 1 Jan 2027: real things only (live version: see the artifact; 1 Jan 2027 evening)
- **Owner's rule:** "not hyper realistic enough, it must look like a real street, one to one"; "every real object there must be true to life and to its original, a bulldozer or a road sign". So: **no recognisable object is built from boxes any more.** Look for a scan or a true model first (free licence), for signs and markings the ordinance itself, and mind the year (Nov 1989).
- **How:** `src/real.js`: `real(kind,x,y,z,yaw)` before `buildReal`; near and far mesh, instanced. `tools/real/`: `find.py` (search in Objaverse metadata: huggingface.co/datasets/allenai/objaverse, `metadata/*.json.gz` into `meta/`), `dl.sh <uid>...`, `sheet.py` + `mont.py` (candidates on one sheet), `scan.py <item> <glb> <dir>` (level, true size, floor cut away, two meshes, one picture), `pack.py` -> `assets/real.bin`, `real-*.webp`, `signs.py` (road signs from the drawings inside laws.e-gov.go.jp/api/1/lawdata/335M50004002003: a zip in ImageData). Needs a Python 3.13 venv with bpy 5.3.1, pillow, numpy. Credits in CREDITS.md and on the start screen (CC BY demands it).
- **In the game:** excavator, two Super Cubs, Suzuki Carry, drums (scans or models); road signs all over the city on the left kerb (`traffic.js`, "road signs"; `G3.C.signs`); A-shaped barriers, cones, ground with real cracks and gravel in DUSTY's yard; neon sign 酒場 of real tubes at the end of the lane (`world/walk/neon.js`).
- **True since 1 Jan 2027, afternoon:** traffic signals (`real.js` list `LIVE`, kind `signal`; the lamps alone are `vehicles.js` K.signal), utility poles (kind `pole`, filled per cell by `near.js`; `props.js pole` keeps only what hangs on them), street trees (`src/trees.js`, leaves and bark from `tools/matter/twigs.py`; near shape under 34 m, lighter one to 310 m), road (`assets/road.webp`, `tools/matter/road.py`, `plan.js scan()`).
- **Materials are rendered, never photographed (owner, 29 Dec and again 1 Jan):** model the matter in true size (stones, cracks, leaves) in Blender and render it: `tools/matter/model.py`. Scans only for whole objects. Still from photo scans and to be replaced: `ground.webp`, `skins.webp`, `slice-*.webp`, `grit.webp`, much of the lane.
- **Quick look at a material:** `node bench.js out.png [assets dir]`: trees and road alone, 5 seconds, no city. Open the whole game once, at the end.
- **PBR of real things:** `scan.py` bakes colour, slope (`-n`) and shade, roughness, metal (`-m`) from the whole model (about 20 s a thing); scans (excavator, Cub) have no slope of their own, roughness from lightness in `pack.py`.
- **Look at one of them:** `node shot.js <dir> lv:<signal|pole>:x:z:n:side:distance:eye height:height looked at:fov`.
- **Also live:** cars from true models (`src/cars.js`, `tools/cars`: Crown taxi, police and company car, Corolla, Carry; kei, coupe, trucks and bus are still the old ones); gloved hands and M9 on foot (`world/walk`). Three designs for weapons and instructions in flight: artifact 502f9659-d00a-434d-88ff-a30ea87793c6 (`options/`), the owner has not chosen yet; number 2 is recommended.
- **Traps:** in `wg/run.js` the traffic is drawn for the eye of the last drawn frame (`wg/views_street.js` sets it by hand); `tools/matter/road.py` layers 0 and 1 need about 5 GB, one at a time.
- **Not true yet, in this order:** Vending machines: f1852e99093249f1acd23ad118615b09, a8a6874f62da478f8572554959d3c62e; most others show PET bottles, wrong for 1989 (cans). 4. Cars in traffic (`bodies.js`): Crown a0feb719f9c34f42ac79932331277a07 has tuned wheels, Honda Acty 58e7efac08a54a2b9a163bf194cb2a5c. 5. Chain link of the yard is a square grid, must be diamonds; people up close; fronts of houses.
- The excavator is a later CAT than 1989; no good scan of the period was found.
- **Shot of a sign:** `node shot.js <dir> sg:<kind>:x:z[:n]`. `S=<scratch> bash tools/real/shots.sh out.jpg w h cols "<views>" "<views>"`: two browsers, one sheet. `S=<scratch> bash tools/real/release.sh`: tours, bake, pack, list of changed files, all tests side by side.
- **Speed work of this night:** boxes draw only their three seen faces (`store.js threeFaces`): pictures equal, 9% fewer triangles, no gain in time that can be measured. About 70% of a frame is pixels, walls and boxes first (`EACH=1 node cost.js avenue 640x400`).
- **Passed on the live build:** tours 0 missing, packed, linktest both, keys, chapters, doctest, play to the medal; lane check, play, play_house; WebGPU and WebGL pictures alike in 9 places. **Not checked:** the live link itself, a real graphics card, phone, Safari, Firefox.

## 31 Dec 2026, night: both pages split, they open at once (version 1798736540-194e)
- **Why:** the owner's browser hung on a white "Still loading": `index.html` was one page of 28 MB. Now 2 MB, with 53 files (21 MB) beside it.
- **How:** `node pack.js` writes `page/index.html` and `page/assets/`; binaries are base64 in `.b.json` / `.z.json` (gzip). `util.js`: `fetchAll`, `buf`, `pic`. **Send all of `page/` with publish_files**, and list in `remove` any file that is no longer made. 
- **The alley too:** `world/walk/build.sh` writes `page.html` (1 MB, was 30; goes out as `lane.html`) and `lane/` (125 files, 26 MB). The house takes from it only what it needs. `lane.js warm()` fetches the files beforehand when DUSTY's mission starts. Send `lane.html` and all of `lane/` too. `house/` is as it was.
- **Start of the flight (owner: too fast, and some flying is needed before DUSTY):** `AT.START` is 215 m further back on the avenue, `AT.POSE` is the old place (start screen, second try). Clip shot 3 comes down at 30 m/s (`V0`), ends at 8 (`V1`), then gear 2 (11 m/s). Hands off: 22 s to the trucks, no bumps. Passed: packed, linktest, keys, chapters, doctest; play --order=c reaches the medal. Its "restart" check looked for marks (`.bf-st`) the new start screen no longer has; removed, restart after the medal checked by itself.
- The live hover on the start screen stays: the owner wants it dropped only if that is necessary.
- **Passed on this build:** packed, keys, chapters, doctest, linktest (both), walked (first `node pack.js street`), world/walk check, play, play_house. 20 Mbit line: start page in after 1.2 s, was 11.7. **Not checked:** the live link itself, WebGPU on this build, a real graphics card, phone. `cover.js` still opens the old single `page.html` and no longer works.
- The separate "Tokyo Streets" artifact (`street.html`) is still one big page and was not touched.

## 31 Dec 2026, evening: real aircraft, new cockpit, one text language, lighter city (live version 1798723748-c21b)
- **Keys, final rule (owner):** X gives gas, Z lowers gas, Z held stops.
- **Aircraft:** the outer airframe is a real model, "AH-64 Helicopter" by Arion Digital (CC BY 4.0, credit on the start screen; Sketchfab 56f54d38..., fetched from the Objaverse copy on Hugging Face). `tools/heli-import.mjs <glb>` writes `tools/heli-real.bin.gz`; `tools/heli-model.mjs` lays it on our measured model and adds our crew, cockpit, mast, rotors and paint. Do not go back to modelling the hull in code: the owner rejected that twice as "a model". The textured AH-64D in the same collection was left alone, its origin is doubtful. Needs a `node_modules` link to $NM.
- **Start screen:** `assets/start.webp` (picture of the same view) is on the glass at once and melts into the live view; retake it if light or framing change (hide the page, 1600x1000, t 0). Lamps are in `hover.js` `o`.
- **Texts:** `src/type.js` is the only source of colours, letters, roles and the always-on marks (rules in ART.md, TYPE). The glass key card and radio card are gone; the first card and the map stay.
- **Cockpit:** no hands; `src/engrave.js` letters, 4096 bake (about 85 MB on the card), gunner's picture four times the pixels.
- **City:** `facade.js wallFirst` draws flat walls as depth first; `tokyo.js gate()` hides rubble, weeds, slices and landmarks that are out of view, hidden or far; trees of the parks are in cells; `post.js` reads a small depth copy (`mLZ`) for the shade. `cost.js` measures it. In software: scene about 28% cheaper, triangles 20% fewer. Real card not measured.
- **Shaders:** any change: `wg/tour.js` warm and places (one at a time), `wg/bake.js`, `wg/pipes.js`, `pack.js`. The night tour was not rerun.
- **Passed on the live build:** keys, chapters, linktest, packed, 0 missing shaders on WebGPU.

## START SCREEN, 31 Dec 2026 (owner's order: reorganise, no physical button, beautiful type, the aircraft hovering live, relevant Japanese)
- Behind it: `src/hover.js`, the real game with the aircraft in a hover over the avenue; all framing in its `o`. Her own two lamps are borrowed as key and rim and given back when play starts (`off()`).
- Type in `index.html`: Shippori Mincho B1 (Japanese and the title), Archivo Narrow (the rest), subsets in `assets/type`, made by `tools/start-fonts.py`: a new Japanese character must be added there first. The big line reads "one night of Tokyo", beside it the date (Heisei 1, 24 November, Friday), the red seal is Zama, the red word is sortie, chapters carry Japanese numerals.
- While loading: the words on black, the red line under STAND BY fills.

## LATEST, 31 Dec 2026, later: WebGPU is the default on a computer
- **Owner:** "if we go to the new one make sure it is very fast, and the default", loading took very long, X/Z did not stop her on the slow picture, "it is all light".
- **Their numbers on the old WebGL build:** HIGH-8 at 2395x1544, 23 fps, 61 ms on the card (Mac, retina).
- **Loading:** `assets/pipes.bin` = 199 kinds of draws, all built side by side with `createRenderPipelineAsync` as soon as the device is there (`heat` in wgl.js). While playing, a missing kind leaves the thing out until built; only maps that are kept wait. **After a change to shaders or materials:** tours, `wg/bake.js`, then `node wg/pipes.js <out>.pipes ...` (names must hold `warm` for the start set).
- **Passes** are written down (`Rec`) and played when they end, so the 4x picture is smoothed in its own pass and its samples are never written to memory.
- **Clock:** `frameIn / mark / frameOut`, times per part under the numbers top right. On the software card the `scene` part is 99% of a picture; probe, shadow, occlusion, mist and glow are almost nothing. So the way to more speed is the city's own drawing (1.7 to 2.7M triangles, 670 to 1050 draws), not the effects.
- **Quality on computers:** ladder `DESK` in quality.js, pixels go before light, down to 1.3 Mpx; where it settles is remembered (`ont.L`).
- **Keys turned round (owner, 31 Dec):** FINAL rule from the owner: X gives gas, Z slows (a press is one step, held 0.2 s she stops, also over SHIFT). The SHIFT SPRINT prompt is gone on their word. `keys.js` speeds: not run again after its limit was changed.
- **Late pictures:** presses of X and Z are counted, and the controls run in steps of 34 ms at most.
- **Switch:** `onit-gfx` in storage; two failed starts in a row give WebGL; phones stay on WebGL.
- **Live: version 1798713917-2f1f.** Passed: keys, play --order=c, packed, doctest; seven places compared with WebGL, same picture. Not run on this build: linktest, walked, play --arrows, chapters. **Not checked:** any real graphics card.
- **Next:** read the owner's line of times top right; make the scene pass lighter; then real-time light, starting with one scene.

## 31 Dec 2026: gas on X/Z live, the game on WebGPU as a test switch
- **Live: version 1798676646-8dc2.** Gas in steps on X (more) and Z (less, hover), trembling gone (`node shake.js`: sprint had 238 engine reversals in 6 s, now 0 to 6). Tests passed on the last builds: doctest, keys, play --order=c, play --arrows, packed, linktest, walked, chapters, world/walk check. After the last small change (texture limit, one shader; WebGPU only) only packed, keys and the switch were run again.
- **Owner approved the move to WebGPU without stopping for approvals** ("start the move"). WebGL stays the default until it is seen on a real card.
- **How:** three.js and all game code stay. `src/wgl.js` (class `GL`) is a WebGL2 context made of WebGPU; every GLSL program is translated beforehand to WGSL and found by a hash of its source (`assets/wgsl.bin`, 133 programs). **Whoever changes a shader, or three.js, must bake again**, or that thing is not drawn on WebGPU.
- **Bake:** `node wg/tour.js <f1> places`, `<f2> night`, `<f3> warm` (drawing off, about 4 min side by side), then `node wg/bake.js <f1> <f2> <f3>`; repeat until all say `missing 0`. `FRESH=1 node wg/bake.js` translates all again. Needs `NAGA=<naga>` (`cargo install naga-cli`), apt glslang-tools, spirv-tools; npm as below plus postprocessing 6.39.6, n8ao 2.1.2.
- **Compare:** `EXP=$PWD/wg/views.js N=40 WAIT=280 node wg/run.js <dir> free 480 high`, the same with `GL=1`: eight places looked at, same picture apart from random smoke and sparks.
- **Switch:** `src/gpuswitch.js`, lower right of the start screen, desktop only; shows the frames per second when on; `?gpu` forces it. A lost device or an unfinished start goes back to WebGL by itself.
- **Traps:** names of our own uniforms are `_vp` and `_as` only (`_gl_DrawID` is three's: hiding it drew every prop at the place of the first). Uniform order and struct padding are checked in translate.js. The headless browser loses the device whenever a picture is shown, even for a bare red square: `__bot` or `__blind` reads it back instead.
- **The city was not the same on every card:** kerb distances were read back from the card, one step of 255 dealt out another city. Now `kerbMap()` in `src/plan.js` works them out. The canvas of parks in the same file may still differ between browsers.
- **Not checked:** a real graphics card, frames per second, showing the picture on a real screen, Safari, Firefox, phones.
- **Next:** 1. the owner's report from the switch (frames per second in both). 2. If good: WebGPU on by default. Likely work: hitches from pipelines made during play (`createRenderPipelineAsync`), many small draws of the props. 3. Light traced on the card (`gpu/shaders.js`, the trial: rays, probes, reflections, air) through compute on the same device, `G3.ren.getContext().dev`; see PLAN.md, "The look first".

## 29 Dec 2026, seventh session: from one mission to the next
- **Result page** (`src/result.js`): after each mission: who is home, `GIFTS` (name, what it does), points, the seven places ticked on the city by night, a time line, the next place and how far. SPACE or tap goes on to the story page. Called by `tell()` in game.js (`rep` = missions already told; mission 7 goes through `next()` to the end scene). Never shown to bots (`__bot`, `__shot`). While a page covers the city the city is not drawn (`covered`).
- **Gifts stay:** the friends' faces under the map, dark while they wait, lit with one sentence while they work (`GIFTS[..].now`, `GW` in game.js). Bare words in boxes were rejected: "what is this? not clear". Their words are on the TAB chart. On phones only the TAB chart has them.
- **Panel column** (owner, 29 Dec): one typography (Oxanium, 15 / 17 / 27), corners 5 px, every panel 320 wide, no orange letters. The rule stands at the end of the CSS in `src/mission.js`.
- **Flight** (owner, 29 Dec): climb and descent 11.5 m/s (was 8.5) with a soft start and stop (`li` in `src/flight.js`); SHIFT sprints at about 39 m/s (was 26).
- **KUROTATSU** is the gunship, BLACK DRAGON only the gang. She is shown once, 5 s at Tokyo Tower, after mission 1 (`pass()`, `G.out.pass`).
- **Last fight in three acts** (`boss.act`): pods at the tower; she runs for your roof, cut the tail (SPARKS and BULL help there); she comes back, hull open. Bot: 70 to 97 s, it was 17 to 21. Acts are kept when you are shot down. No person has played it: how hard it is, is a guess.
- **Look and test:** `node res.js <dir> desk|phone|tall 0,1,4`, `node gifts.js <dir>`, `node pass.js <dir>`, `node boss.js [skill] [seed] [dir]`.
- **Live: version 1798579201-42cb**, the nine tests and `chapters.js` passed (run that one alone, it loads slowly). Not checked: real graphics card, phone, Safari, Firefox.
- **Next:** the audit's order below without what is done here (van chase still short), sign H in the lane, lane walls.

## 29 Dec 2026, sixth session: review of stills as played, and what came of it
- **Owner:** "reach the level of an AAA game in every render". Worst first, seen in stills beside `../ref/city/J`:
- **Glass** (`mirrorCity`, `across` in `src/facade.js`): panes walk through last frame's picture and show the signs and traffic really there; where that ends a drawn street answers. The general mirror is off for these panes (`OWNGLASS` in `src/surface.js`). Unlit storeys keep a faint blue.
- **Light:** lamp points are soft close up (`src/kit.js`), marker beams have soft edges (`src/actors.js`, `src/fx.js`), no flat discs of light in the air, neon tints a wall less (`lit()` in `src/world.js`: .50 to .86).
- **Things:** rubble as broken hunks and real bricks (`heap` in `src/lot.js`), far walkers with a human outline (`farPeople` in `src/crowd.js`), lamps and small puddles on low roofs, cars sent elsewhere when they stand in one another (`apart` in `src/traffic.js`; count with `node overlap.js`: 32 near pairs at the start, 4 after 12 s).
- **Cost:** `node quickperf.js [folder of another build]`: 2241 ms a frame against 2254 ms before, software renderer, one street. Says nothing about a real graphics card.
- **Still weak:** people within 10 m (torn clothes), the plain mud between the yard's fence and the pavement, shop goods, flat near trees.
- **Live: version 1798566656-bf60** (29 Dec), all nine tests passed on it. Not checked: real graphics card, phone, Safari, Firefox.
- **Panel is frosted glass again** (owner: the dark one was "too bulky, not sexy; bring back the milkiness"): `--frost`, `--gls`, `--rim` in `src/mission.js`; map on clear glass (`GLASS` in `src/radar.js`). Flat, no tilt. Stills: `node panel.js <dir> [1]`.
- (old) **X** pressed once: full stop in the air, stays; X again or SHIFT: flies on (`I.halt`). Tested in `keys.js`.
- **ROSIE's van:** left high over a tower she never caught it; now she sinks by herself (`src/pilot.js`) and the prompt says so.
- **Audit done** (29 Dec): Hebrew report in `report/`, page slug 404a16ed-45a5-481c-85e9-77214225d48c. Order of work it gives: 1 two kinds of glass, never mixed (owner, 29 Dec): the frosted panel is the PILOT'S instrument and belongs to the aircraft only; windows, shops, the lane and the tea house have glass and air of their own. On foot only make the captions readable and of one family, no pilot's panel; 2 a longer Black Dragon and van chase (bot: 17 to 21 s, 10 s); 3 people within 10 m; 4 memory (991 MB textures + 66 multisample + 98 buffers at 1080p, JS heap 0.8 to 0.9 GB); 5 lane says SHOOT HIM while reloading; 6 house darker and shorter than it should be; 7 near trees, shop goods, mud strip; 8 phone: UP button on the map's corner; 9 very long code lines, documents that contradict each other.
- **Owner asked (29 Dec): is it clear how one moves from mission to mission and what one gets? NO.** Answered, see the seventh session above.
- `STORYLINE_PROMPT.md`: the whole story as one prompt for an image or video tool.
- **Tools:** `audit.js mem|rate|soak|tick|robust`, `ui.js <dir> desk|phone`, `ph.js <dir> phone|desk`, `panel.js`. `soak` stays in the first mission and does not draw: weak evidence. Do not pass `__shot` when the start page is wanted: it is removed then.
- **Phones:** anything in `#hud` wider than the screen made the page be laid out twice as wide; `#hud` is `overflow:clip` now, keep it.
- **Next:** those; sign H in the lane; lane walls.

## 29 Dec 2026, fifth session: the owner's list after playing
- **Flying:** gas is constant (17 m/s), X slows down, SHIFT sprints (`src/pilot.js`). Bots never set the gas any more.
- **DUSTY:** the yard is the only place: clear it, land on the painted H (`SPOT`), a short scene shows the pilot getting out and running to the green lamps (`MOUTH`, `onFoot()` in game.js, state `G.out`), then the lane; two men run back. BULL uses the same scene with a door on his roof (`HUT`). Stills: `node foot.js <dir> DUSTY|BULL`.
- **Panel:** flat cards one behind the other (`src/mission.js`); the owner rejected any tilt. The TAB map itself is the small map (`src/radar.js`, `src/pulse.js`), with the NEXT place on it after each man.
- **Sights** `src/sight.js`; **gunships** stay ahead at 48 to 62 m with a searchlight; SPARKS: hold the roof 60 s, then she sinks to him by herself.
- **Chapters:** row on the start screen (`#bfCh`) and the list in TAB, `chapter(id)` in game.js.
- **City after `../ref/city/J-glass-canyon-buildings-THE-GOAL.webp`** (he loves it; buildings only): glass towers = style 6 in `src/canyon.js`, material `wk` 6 in the wall shader of `src/facade.js`; `SIGHT` = lines kept clear to Tokyo Tower.
- **Stills:** `node threat.js <dir>` with PH=raid|tail|free, one phase per process.
- **Live before that: 1798557504-f5d0**, all tests passed on it, also `chapters.js`. Not checked: real graphics card, phone, Safari, Firefox.
- **Next:** hear the owner; sign H in the lane; lane walls.

## 29 Dec 2026, fourth session: DUSTY's yard and the glass panel
- **Reference:** `../ref/city/I-dusty-lot-and-panel-THE-GOAL.webp` (owner), for the panel upper left AND for the yard.
- **Yard:** `src/lot.js` (hoarding, chain link, lamps, hut, drums, tyres, rubble, weeds), its ground is a branch in the ground shader of `src/plan.js` (`lot`), measures `YARD`, `POSTS`, `GUNS`, `GUARDS` in `src/quiet.js`. Four army trucks (`armyTruck()` in `src/actors.js`, `e.army` in game.js), 48 hull each. DUSTY's roof has its own deck, kind `pad`: red lamps, worn paint.
- **Panel:** `src/mission.js` = two panes of frosted glass (backdrop-filter), `src/radar.js` draws the map inside the right pane; on phones the map stands alone at the right edge.
- **Look at it:** `node yard.js <dir> air:694:40:-518:676:0:-552:64,h:hud:3`, `python3 sheet.py`.
- **Sign H, begun:** paths of the glass tubes in `../world/neon/glyphs.js` (made by `../world/tools/neon_glyphs.py`, font M PLUS Rounded 1c, OFL). Nothing uses them yet. Plan: one module builds box, tubes, transformer, insulators; the end wall of the lane (u = 18) is dark and faces the walker, a good place. `node ../world/walk/look.js` takes stills of the lane.
- **Live: version 1798554732-bf0c** (only index.html changed; lane and house kept). All tests passed on it. Not checked: a real graphics card (the frosted glass costs something there), phone, Safari, Firefox.
- **Next:** sign H in the lane, then the city; lane walls.

## 29 Dec 2026, third session: the geisha house is in the game
- **DUSTY:** empty lot with the trucks lit (`src/quiet.js`), land on the roof (`PAD`), walk down steel stairs. No winch any more, for DUSTY or BULL.
- **Mission panel** (`src/mission.js`): slab of glass, neon reflection that slides with yaw, small flickering lamp dot. The owner has not reacted yet.
- **BULL:** phase `lights`: searchlights stand round a low roof (`PADB`, about 100 m from the old `FOOT`), land there, `lane.js` opens `lane.html#house`. Without its files BULL is simply aboard.
- **The house, authored:** `world/streets/geisha_house.py` (rooms), `world/figures.py` (posed people on Rocketbox heads), `world/art_house.py <out> <fonts> <rocketbox/Assets>` (silks, scrolls). Bake: `python streets/geisha_house.py <textures> <art> bake <out> 64` (about 2 min), then `python house_textures.py <out> <textures> <models> <art> <rocketbox/Assets>` writes `walk/house/`, then `walk/build.sh`.
- **The house, played:** `walk/house.js` (acts), `walk/main.js` (`HOUSE`: segments by `cuts`, floor heights by `floor.steps`, smoke `haze()`), `sol` = BULL in `tools/folk.mjs`.
- **The artifact now holds** `index.html`, `lane.html` and the folder `house/` (33 files, 7 MB; `geo.json` = the geometry as text, because binary files are not served to visitors). When the house changes, send its files too.
- **Live: version 1798549723-dd1b**, all tests passed on it. Not checked: a real graphics card, phone, Safari, Firefox.
- **Tests:** add `node linktest.js house` and `node play_house.js <out>` (in world/walk) to the set.
- **Next:** sign H as real tubes, realism round DUSTY, lane walls. The rest of this file is older; where it says the house is still to be built or he comes up on a cable, this part wins.

## START HERE: state after 29 Dec 2026
**Owner's pictures** are in `game/ref/city/` (look only, never paste as textures). THE GOAL = `A` (canyon of huge towers with the helicopter between them, not true to Tokyo on purpose), `C` looking down, `D` one tower, `E` the foot of a tower, `01b`/`G` = the light he wants (dark, a few pools of light), `F`/`G` the men, `H` a neon sign he loves.
**Lantern Lane (`game/world/walk`)**: people are Microsoft Rocketbox bodies with recorded movement (`folk.js`; made by `tools/folk.mjs` + `tools/folk.py` from a public clone of microsoft/microsoft-rocketbox; three yakuza have another man's head on a suit). Light in `main.js`: baked light made less red, 4 cold tubes, one shadow lamp (`shadow()`), half-size mirror for the wet ground (`mirror()`). One gloved hand on the pistol (`tools/hands.js`, `hands.pose.js`). Black cat `cat.js`, cigarettes and steam in `story.js`. Play it by bot: `node walk/play.js <dir>`.
**Lane in the game:** `next/src/lane.js`; the game artifact holds two files, `index.html` = `next/page.html` and `lane.html` = `world/walk/page.html` (each under 32 MiB, together under 64). Test: `node linktest.js`. If lane.html does not load, the old winch plays.
**DUSTY:** one order at a time with its key (`way()` in game.js); near him with the keys released she settles over him by herself.
**Texture packing (BC7)**: `next/tools/gpu-tex.patch`, 897 -> 748 MB, never tried on a real card: not merged.
**The game artifact is live, 29 Dec: version 1798546349-85a7** (canyon, lane as first chapter with the guide to DUSTY). The owner approved it. Tests on that build: keys, arrows, play, packed, linktest, walked, doctest pass. Do not run more than 3 browser tests at once: with 7, keys.js crashed. The owner asked how to take DUSTY INSIDE the lane (he had only played the old build): if he asks again now, the guide failed; try another approach. Never checked: a real graphics card, phone, Safari, Firefox.
**Next, in this order:** 1. the geisha house (below); 2. sign H as real tubes in a black box, transformer, porcelain insulators, red light on wet tiles, in the lane and the city; 3. realism round DUSTY; 4. the lane's walls towards G: dirty tiles, air conditioners, pole with transformer.
**Built 29 Dec, second session.** THE LANE IS THE FIRST CHAPTER (owner: "I do not want a separate lane, we are building the game"): trucks down, hold over the lane, down on the cable, walk to DUSTY, E takes him, back to the rope (`alley` in game.js, `lane.js`; BULL's mission is back on the winch). `guide()` in `world/walk/story.js`: one order at a time with its key, a green mark with distance over DUSTY and over the rope.
THE CANYON: `src/canyon.js`. `sites()` (called in geo.js) puts about 1000 towers of 70-335 m along the wide streets, removes what stood there, caps the rest of the city at 2-4 storeys (some 6-8); `dress()` hangs piers, ledges, ducts, coolers, lit stairs, red lamps, tall signs, roof plant on them. Six styles in `STYLES`. Places of the missions are kept free (KEEP). Dark streets with pools: the hash in `lights.add` in tokyo.js. With the hands off she swings round a tower instead of climbing it (pilot.js). Ceiling 380 m. Weak: street level in Ginza is still brighter than picture 01b; tall blank shafts are plain close up; the roof pipes are square.
**NEXT: THE GEISHA HOUSE** (owner): a second place to walk in, same method as the lane, in BULL's mission. Three steps DOWN from the alley to the door (in his picture the steps go up: build them down), hall with geisha, thick smoke, an old pimp; the soldier lies dazed from opium so that he cannot run and is the attraction of the place. Everyone adult and dressed. His pictures arrive in `game/ref/geisha/` (look only): 1 = the entrance; 2 = the hall (dark cedar beams, tatami, shoji lit from behind, low lacquer tables, paper floor lamps, red lamp over the alcove, brazier with kettle, one geisha pouring sake, an older woman standing at the shoji); 3 = the soldier (against a post on a cushion, wrists tied with rope, bruised, torn green flight jacket, dog tags; one yakuza crouching beside him, one standing in tinted glasses with a cigarette; low table with opium pipe and lamp; the hall seen through the open shoji). The old pimp is not in a picture yet. More may come, made with the prompts in MUSE.md. Start building from these three. File size: the game page and lane.html together are 55 of 64 MiB, so the house must share the lane's file, people and props.
**Not checked:** a real graphics card, phone, Safari, Firefox.

## NEXT TASK, 29 Dec 2026: the walls of the buildings (owner's choice), part 1 built
He loved the 3D render of the alley (`game/world`) and wants the whole city to look like that. He wants it in parts, following the story: finish one part, update the link so that he can play, then the next.
**No photographs as wall materials (owner, 29 Dec): "a render after a photograph, otherwise it is pixelated".** Model it in true size, render it, use photographs only to look at.
**Built:** 1. `tools/tokyo/skins.py <dir> 0 4` and `4 8` side by side, then `<dir> pack assets`: eight modelled surfaces (concrete, cast concrete, render, sprayed mortar, three tiles, profiled sheet) rendered in Cycles, about 1 mm a pixel -> `skins.webp`, 4 x 2 of 1024. Which wall gets which: `kl` in `src/facade.js`; sizes `ks` there must equal `SIZE`. Near side faces take their grain from the depth (`wq`). Ground the same way: `tools/tokyo/ground.py` (asphalt, flags, blocks, granite, setts) -> `ground.webp`, read as `tP` in `src/plan.js`. Photographs still inside: `grit.webp` and `detail.webp` (noise, aircraft and small props), shops, the Ginza slice, the story pages. The glass in flight speaks the language of the pause page (end of the CSS in `src/mission.js`, `src/radar.js`): phosphor green, amber for the order. `src/belly.js`: over someone to be picked up the picture looks down past the hook, cross = hook, ring = person; `rig.friend` in `src/actors.js` is the green column over whoever waits. The reflection probe no longer draws the real bays (`src/surface.js`). 2. Wall modules at 512 px a storey (256 on touch screens); small things (`fine`, `dress()` in `facades.py`: joints, hoods, cables, meters, trunking, bolts) are only in the pictures, no triangles: the near geometry reads the picture wherever its depth agrees (`on3`). 3. Rain marks from the depth pass (`rain()` in `facades.py`), in the shade channel. Fire brigade's red triangle on some windows, in the shader.
Remake: `TH=2 python facades.py <dir> 0 21` and `... 21 40` side by side (about 3 min), then `python facades.py <dir> pack <absolute path of assets>`; `bays3d.py` only when boxes change.
**Flying since 29 Dec:** X is held to fly (18 m/s at most, SHIFT 22), let go and she glides to a hover; arrows up and down 8.5 m/s. On touch the two buttons still set a speed that stays. `play.js --arrows` holds the gas through `I.gas`.
**Next parts:** mission names and the small map lie over the neon and are hard to read; small things on the walls are 6 mm a pixel, soft from closer than 5 m; roofs and blind walls; flat trees, plain pavements, the painted faces on the cinema board; then Lantern Lane inside the game for the BULL mission, with people.
**Look at it:** `node cover.js <dir>` opens the packed page as the owner does: c0 the menu, c1 the first street. Close up: `VW=960 VH=600 node shot.js <dir> 618:16:-440:632:15:-452:52`.
**Setup in a fresh container:** npm: three 0.188.0, esbuild 0.28.2, three-mesh-bvh 0.10.1, meshoptimizer 1.3.0 in some folder, then `export NM=<it>/node_modules NODE_PATH=$NM:/opt/node22/lib/node_modules; ./build.sh && node pack.js`. Python 3.13 venv: bpy 5.3.1, pillow, numpy, OpenEXR. Poly Haven files: `../world/tools/get.py`, `../world/tools/models.py`; pictures on one sheet: `../world/tools/sheet.py <out> <columns> <width> <files>`.
**Tests before an update goes out** (run together, about 5 minutes): `doctest.js`, `play.js --order=c`, `keys.js`, `WAIT=250000 packed.js`; for the alley `../world/walk/check.js`, which sets the site's own rules. The site refuses `fetch` of data: addresses; a page that opens from disk may still fail there.
**Links:** game artifact slug `95c84e13-6958-4647-add4-e43f5c6e3a50`, alley `a10fa974-ed26-49cb-b747-b19a56473fb5`; both are one `index.html` = `page.html`.

## State, 29 Dec 2026 (read this first)
- **Windows of the whole city:** `tools/tokyo/windows.py` renders 16 furnished rooms with the game's own people and 16 dressed windows (curtains, blinds, plants, bottles, someone at the glass) in Cycles -> `assets/rooms.webp`, `dress.webp`, `dress-a.webp` (512 each, one array `tR` of 32 layers in `src/facade.js`). Glass no longer throws back a flat orange: it stays dark and shows upright signs.
- **Neon:** `src/signs.js` bends open tubes (`rects.tv` vertical, `th` horizontal, `ti` pictures, `dir` floor boards); strength above 6.5 means "tube", black is not drawn. Placed in `src/tokyo.js`. Atlas is 4096 x 6144.
- **Flying:** arrows, X held = gas, Z held = brake (`src/pilot.js`, `src/game.js`). Small map upper right `src/radar.js`. Red blades at the screen edge are gone. The cover plays the opening flight live.
- **`game/world/`:** the street kit in Blender and Lantern Lane, a baked back street to walk in (own page, `walk/build.sh`). Next: a kit for the big avenue, the lane inside the game for the BULL mission, richer wall modules (`bays-*` are still 256 px and plain).
- Not checked: speed on a real graphics card, phones, Safari, Firefox.


**State, 28 Dec 2026 (evening). Read this first.**
- `src/story.js`: a page before each of the seven missions (still, what happened, what to do); `tell()` in game.js opens it and the night waits. Stills `assets/story-1..7.webp`, made by `tools/story.py` from Pexels (free licence) 30970419, 18439629, 28315328, 18868533, 11688877, 28608382, 3779201.
- Views: outside and OPEN now carry the same thin type; the boxes of rig.js are not drawn any more. SEAT keeps its own panel. The remembered view starts again from outside (`onit-view2`).
- Slower: cruise 27 -> 19 m/s, dash 37 -> 30, climb 14.5 -> 11.5. Grade in post.js: less grey-green, less vignette, more bloom.
- quality.js: a laptop with a low screen used to fall out of HIGH; now any computer with a mouse stays in it.
- NOT done: the full 3D alley (first a 5 m corner beside the photograph), the on-foot BULL mission, characters on the pages, speed on a real graphics card.

three.js game, US Army AH-64A over the real Tokyo, night of 24 Nov 1989. One packed page.

**What the owner wants:** dark, photoreal Tokyo (`../ref/REFERENCE_BRIEF.md`), perfect sharpness and no blur, calm speed, a tactile AAA cockpit of worn grey metal, reflections on metal and glass from the lights really in the scene, exciting sights, menus as glowing night vision graphics (not physical panels).

**Link:** https://claude.ai/artifact/KVknYAuH9aUuCAFwT5yVaf, always update this one. Slug `95c84e13-6958-4647-add4-e43f5c6e3a50`; get the live version first, then publish index.html.

**Build:** `NM=<node_modules with three and esbuild; install package.json with --legacy-peer-deps> NODE_PATH=/opt/node22/lib/node_modules ./build.sh && node pack.js` gives page.html (limit about 23 MB, now 23.1; over 16 MB it can only be published with `publish_files`, not `publish_version`).
**Tests:** `packed.js` (WAIT=600000), `keys.js`, `play.js --arrows`; pictures `shot.js`, `phases.js <dir> <names>`, `cockpit.js <dir>`. Browser work is slow here, minutes each.

**How it is built:** `TECH.md`, read it before touching code.

**Where things are:** flight and speed `src/pilot.js`, `src/flight.js`; sights `src/sight.js`; seat `src/cockpit.js`, `assets/pit*`, `tools/pit.py`; instruments in flight `src/kneeboard.js`, `src/arms.js`, stills `tools/kit/dash.py`; pause, TAB map and words on the visor `src/scope.js`, `src/map.js`; sky and grade `src/sky.js`, `src/post.js`; walls `src/facade.js`, `src/world.js`.


**AIRCRAFT REBUILT FROM PHOTOGRAPHS (28 Dec 2026), not published yet.** `tools/heli-model.mjs` is the only source: game, clip and start scene all read `assets/heli.bin`; the start scene also reads pivots, beacon and paint layout from `src/heli.js` and `src/airframe.js`.
- After any change of the model: `node tools/heli-model.mjs && node tools/heli-check/check.mjs` (exit 1 when the side outline, the windows, the hubs or the crew drift from `tools/heli-check/truth.json`; that file says what was measured and what was not: no widths). It needs `three` and `three-mesh-bvh` in node_modules.
- By eye: `python3 tools/heli-check/render.py <prefix>`, then `sheet.py <photo folder> <prefix> <out.png>`. The photographs are not in the repo. side.jpg is seen about 12 degrees from ahead of abeam: do not read positions off it without that correction (`view` in truth.json).
- The model hangs in flight with its legs out; `scene.py` presses them in for the pad. After a change of the painted lines: `node tools/start/skin.mjs <out.png>`, saved as `tools/start/skin.webp`.
- Still to do before publishing: `sh build.sh && node pack.js`, all four tests (packed.js, keys.js, play.js --arrows, doctest.js).

**ONE SESSION DOES EVERYTHING (owner, 28 Dec 2026: "work in the relevant conversation, do not split me between several").** Lines below about "own session" or "the other session" are void. Never open a further session beside it. Order:
1. Undo the fog that swallows houses (commit caf9b2d followed a wrong brief; the owner rejects it, ART.md 1b). Keep the colour, darker walls and neon spill if they hold up against Tokyo photographs.
2. The helicopter, which matters most: surface, wear, edges, gun, wing and pylons; it still looks like smooth plastic.
3. The city's mood and density, ART.md 1b.
4. The flight instruments, ART.md 2c.
5. People, then street and wall textures.

**NEXT TASK (owner, 28 Dec 2026): hyper-realism, "the highest level there is". The helicopter matters most, then people, then street textures.** The owner's words: textures and people in the streets "are not at a high level"; "research how people do it", "bring their repo and integrate it if needed", Blender or anything else. Also: never claim something is done or checked when it is not; do not ask for what can be found alone; this is an ENGINE: one source for every place, not picture by picture.

Look at it first: `node walk.js <dir> 0:0:0:5,1:0:0:6,2:0:-.3:12` (street, eye height; place:turn:tilt:metres:side), and `python3 tools/heli-check/render.py <prefix>`.

1. HELICOPTER. Model is right in side view (tools/heli-check/check.mjs, truth.json). Missing, seen beside the photographs: surface realism (real panel lines, rivets, dents, chipped and faded paint, oil and soot, dust; clean smooth plastic now), crisp edges of nose and cheek boxes, real chain gun and its cradle, thicker wing and pylons, hub and cables, glass with real reflections, cockpit seen through it. Wanted: a high-detail Blender source, baked to normal, roughness, occlusion and colour maps, one asset for start screen, clip, flight and seat.
2. PEOPLE. 27 characters (tools/cast.py, tools/bake.js, src/people.js). Seen up close: torn, jagged clothes (coat and skirt edges broken, skin or shirt through the cloth), stiff wide poses, crude hands, flat faces, no cloth detail. The nearest level needs real scanned or sculpted quality for the 10 or so people near the eye; the far levels are fine.
3. TEXTURES. Src/plan.js ground shader: dry road, repairs, cracks, covers, puddles in dips, pavements by district. Still wrong: Chuo-dori in Ginza is bare and too clean close up, washed by the light; paving joints too faint; scanned asphalt and concrete (Poly Haven, ambientCG, both reachable) should carry the close view. Walls and shop goods too clean. Leave the road dry: "It's highly unlikely that the roads are shiny in Tokyo."

The reference is TOKYO, the game pictures from the start of the project (`../ref/REFERENCE_BRIEF.md`), not the Berlin video the owner also sent: ART.md 1b. No fog that swallows buildings.

Research first, short, then choose: how others get photographic people, vehicles and streets in real time in the browser (WebGL and WebGPU three.js), and which free sources can be used. Check each licence before anything goes in and credit it in assets/CREDITS.md. Take nothing without a clear licence. Reachable: Hugging Face tools, Poly Haven, ambientCG, npm, PyPI, web search. Opened by the owner on 28 Dec: Wikimedia Commons (limits the rate: few, slow requests), the AH-64A manual on apachehelicopter.tpub.com, www.digitalcombatsimulator.com, www.youtube.com, i.ytimg.com. Photos of the AH-64: Hugging Face dataset Mistermango24/AH-64-datasets (001, 005, 006, 008, 013; for looking only, never commit).
Limits: page at most 23 MB (now 20.5), so quality near the eye must be paid for elsewhere; it must not get slower (`perf.js`; no real graphics card has ever been measured).

**CITY MOOD AND INSTRUMENTS, a task of its own (own session, 28 Dec 2026):** first the light, air, colour and density of the city by ART.md 1b (src/post.js, src/sky.js, src/tokyo-air.js, src/lightvol.js, wall colours in src/facade.js, signs in src/signs.js and src/ads.js); then replace the flight instruments by the method of ART.md 2c. Files: src/kneeboard.js, src/hud.js, src/arms.js, assets/kit-hud.webp (to go), a new module for the 3D pieces, tools/kit. The session on aircraft, people and textures leaves these alone.

**STREET PAGE:** `node pack.js street` makes street.html (src/walk.js, street.css.html), test `node walked.js`. Its own link: artifact cc02d6ed-f7fd-4d40-a41c-8c9cda7ead4f, version 1798477483-c051.

**FOURTH SESSION, 28 Dec 2026. The owner had said:** "The game seems to be very heavy, and all the graphics of the systems with the panels and the metals still look like complete shit, without an identified unique game art." and "Also, the beginning with the clipboard and the illustrations, they look so bad. This looks like an ugly art. It's not realistic. It doesn't look like the army. The initial clip also is cut in a funny way, and you see an old-style helicopter. It doesn't look like AAA super realistic game at all. Just fix all of it. Make no mistakes. Double-check yourself. Use the references."
- **One look, ART.md 2b:** grey paint, one slanted hard strip of light, one orange arc. Blender library `tools/kit/grey.py`. The rusty steel kit, the folder, portraits, helmet, foot locker, live steel reflections and the minimap in flight are deleted.
- **Instruments:** thin type, no pictures: `src/kneeboard.js` (speed, height, hull), `src/arms.js` (weapon, rounds, kill line `#kf`), `src/mission.js` (panel).
- **Quality:** on a computer always HIGH (`desk` in `src/quality.js`); late frames only take away hidden effects, and at the very end pixels above 3.7 million. The small line in the upper right corner shows tier, pixels and frames a second while the owner tests; remove it at release.
- **Start screen:** `python3 tools/start/scene.py out.png 128 1920` (reads `assets/heli.bin`; render again after a change of the aircraft, then save as `assets/start.webp`; if the camera moved, put the beacon from `out.json` into `--bx/--by` in index.html). Control: `tools/start/control.py`. Painted skin for it: `tools/start/skin.mjs`. Blender: `pip install bpy==5.3.1` works on Python 3.13. The city is not drawn while it is up.
- **Aircraft, `src/airframe.js`:** the "old helicopter" was mustard fill light, drawn black panel lines and a glassy rotor plate. Now near-black matt green, dark canopy.
- **Clip, `src/clip.js`:** three shots, 8.9 s, no black bars; the last ends in the chase camera at flight speed. `node clip.js <dir> [times]` takes pictures and prints roof clearance, blocked sight and the size of the hand-over step.
- **Speed:** the volume light spreads in 8 m cells first, then two fine steps. Measured on a quiet machine against the live version, software renderer: a frame is only about 2% faster (5476 to 5380 ms) and loading is not faster (15.5 s before, 16.3 s now). So "heavy" is NOT solved. Reading that volume with texelFetch was tried: 17.0 s, dropped. Ceilings: 5.6 / 4.0 / 2.4 million pixels (only screens above that are touched; 1920 x 1080 is not), street mirror and shadow map smaller. The scene pass is about 88% of a frame (`perf.js`); traffic is the largest part of the script time.
- **Not done:** the big cost left is the scene pass itself (wall shader, 2.2 million triangles). The Ginza slice is still 8.6 MB.

**LIVE NOW: version 1798477888-1d54 = new aircraft, dry streets, new start screen, clip and panels (28 Dec 2026).** packed.js, keys.js, play.js --arrows and doctest.js all exited 0 on exactly that file. The notes that follow are about the build before it: packed.js, keys.js and play.js --arrows all passed on it. The Tower upper ledge no longer traps the aircraft (`node doctest.js`: 13 of 13 approaches land, was 8). Frame time in the software renderer, medium, avenue view: 2126 ms before, 2068 ms now; page load there 11 s before, 17 s now. Never measured on a real graphics card; phones, Safari, Firefox never checked. Left: near trees are flat cards, plain pavements, simple people and shop goods, walls have no real depth at the edges. The sign atlas is full.

**Third session, 28 Dec 2026: the whole city relit and rebuilt in the shaders, not in one spot.** The owner had said: "Everything looks as before. You must build everything, and everything you build must apply to the whole city." Keep judging every picture from the START of the game and the first minute, never from a showpiece.
- **City light, `src/lightvol.js`:** 768 x 768 columns of 4 m, 12 heights to 110 m. Every lamp, shop, sign and lit front (`lights.add`, last number 2 = only for the volume) is put in where it hangs, then passed on 16 times from cell to cell; houses block it. Made at load on the graphics card (about 6 s in the software renderer). `lit()` in `src/world.js` reads it for every surface except ground and paint, which keep the finer flat map. Strength: `*.88*` in `lit()`; spread: `.80` and `.34` in `lightvol.js`.
- **Walls, `src/facade.js`:** torn noise gone, neutral greys, rooms with contrast instead of white panes, fewer blinds, dark glass that shows the street and the lit windows across it, each pane tilted a little.
- **Street:** black asphalt, long reflections (6 taps), lamps mirrored at true size, dim road paint, grey rails.
- **Signs and adverts:** upright signs differ in width, height and gaps; adverts go round (`turn()` in `src/tokyo.js`) so the same one does not repeat side by side; 12 new printed boards in `src/signs.js`. The sign sheet is now FULL: anything new must be small, or the page stops with "sign atlas full".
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
4. Frame rate on a real graphics card was never measured; phones, Safari and Firefox never checked.


## WebGPU trial (30 Dec 2026)
The owner asked for an estimate of moving to WebGPU and a small segment to compare. `gpu/` is that segment: the Ginza slice of the game in a raw WebGPU engine, own page, the game untouched.
- Link: https://claude.ai/artifact/SiaxsizMTGVCF8oacrM8N1 (slug d042e448-734c-4d06-a137-5ca86259210e). `street.bin` does not load for visitors on a public link: rename or change its form before the owner shares it.
- `node gpu/export.js` writes the street out of the game; `gpu/shaders.js` all light (box tree rays, lamps by lot + shadow ray, 4320 light probes, reflections, air, film); `gpu/main.js` the frame, tree, cameras; `node gpu/shot.js <out> street,low,walk|t=.. w=640 frames=8 [on=0] [boom=.8]` pictures on the software card (about 3.5 s a frame at 640 alone). `now-*.webp` = the game at the same places.
- Not checked: speed and noise in motion on a real card. No people in it; the first building on the left has a bare side wall.
- Waiting for the owner: how it runs on their computer (numbers top right) and whether to move the game over. If yes: keep game logic, replace the drawing, keep the WebGL picture for browsers without WebGPU.
