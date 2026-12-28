# ONE NIGHT IN TOKYO: state on 28 Dec 2026

three.js game, US Army AH-64A over the real Tokyo, night of 24 Nov 1989. One packed page.

**What the owner wants:** dark, photoreal Tokyo (`../ref/REFERENCE_BRIEF.md`), perfect sharpness and no blur, calm speed, a tactile AAA cockpit of worn steel, reflections on metal and glass from the lights really in the scene, exciting sights, menus as glowing night vision graphics (not physical panels).

**Link:** https://claude.ai/artifact/KVknYAuH9aUuCAFwT5yVaf, always update this one. Slug `95c84e13-6958-4647-add4-e43f5c6e3a50`; get the live version first, then publish index.html.

**Build:** `NM=<node_modules with three and esbuild> NODE_PATH=/opt/node22/lib/node_modules ./build.sh && node pack.js` gives page.html (limit 15.5 MB, now 14.4).
**Tests:** `packed.js` (WAIT=600000), `keys.js`, `play.js --arrows`; pictures `shot.js`, `phases.js <dir> <names>`, `cockpit.js <dir>`. Browser work is slow here, minutes each.

**Where things are:** flight and speed `src/pilot.js`, `src/flight.js`; sights `src/sight.js`; seat `src/cockpit.js`, `assets/pit*`, `tools/pit.py`; steel HUD `src/kneeboard.js`, `tools/kit/steel.py`; pause, TAB map and words on the visor `src/scope.js`, `src/map.js`; sky and grade `src/sky.js`, `src/post.js`; walls `src/facade.js`, `src/world.js`.

**Open:**
1. Reflections on the steel HUD: half done, branch `new-grit`, only in the old session's container.
2. Seat: later bake unfinished, branch `new-cockpit`, same place. Hands and grips need to be readable.
3. Walls and roofs from above may still be too light and yellow.
4. Frame rate on a real graphics card never measured.
