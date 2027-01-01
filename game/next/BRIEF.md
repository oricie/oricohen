# One Night in Tokyo: new engine

`game/next/`. ES modules on three.js r188, bundled by `./build.sh` (`npm i` here once; `NM=$PWD/node_modules`), packed to one page by `node pack.js`.
Tokyo, 24 Nov 1989, dusk into night. The player flies a US Army AH-64A and brings home five lost crewmen. 1 unit = 1 m. North is -z.

## Files and owners (edit only yours; a tiny hook in another file is fine, say so in the commit)
| File | What |
|---|---|
| world.js | streets, buildings, facade material, signs, shops, lamps, light field `splat()`, `lit()` |
| ground.js | asphalt, pavers, markings, mirror reflection |
| traffic.js / crowd.js | cars and halos / people |
| heli.js | the Apache (fx.js: tracers, rockets, explosions, smoke; gunship.js: enemy aircraft) |
| main.js | loop, flight, camera, sky, light, post, quality |
| game.js, hud.js, audio.js, index.html | missions, combat, HUD, story, menus, sound |

`lit(material,{k,fall,spec,key})` makes a material receive the neon light field and reflections: use it on everything. `Inst` batches instances.

## The bar
The owner has rejected everything mediocre. Compare every shot with real photographs of Shinjuku/Shibuya in 1989 and with current high-end games.
Asked for so far: hyper-realism, period truth, true scale, crispness without shimmer, atmosphere and danger, smooth fast rendering, light and fun flight,
believable people and cars, a beautiful near-black olive Apache, small tight HUD with one clear next step, American crew, US Army paperwork look,
the medal, fire barrels, street mist, real period ads, no smartphones, LED or post-1989 things, fictional brands only.

## Rules
- Own worktree. Commit after every working step. No pushing, no other branches, no `page.html`/`bundle.js` commits (coordinator builds).
- Budget: about 120 draw calls, 2.5M triangles including mirror and shadow, 45 programs. Whole packed page under 15 MB (7.8 MB now): add at most 1.3 MB of assets each, WebP or quantised binaries.
- Scans: ambientcg.com and Poly Haven (api.polyhaven.com, dl.polyhaven.org) are reachable with a User-Agent, CC0. npm registry too. Reusable licences only; add each to assets/CREDITS.md.
- No `fetch` of data: addresses in the page: load binaries with `buf()` from util.js and images with `loadImage()`. Name assets as plain literals 'assets/x.webp'.
- No lights added or removed at runtime. No allocation in per-frame loops.
- Test: `NODE_PATH=/opt/node22/lib/node_modules node shot.js <outDir> street,eye,cross,tower,heli,alley,air,roofs` (about 1 min; add your own views) and `node fly.js <png>` after packing. Software renderer: judge pictures and counts, never fps. 4 shared cores: one browser at a time.
- LOOK at your screenshots and iterate at least three rounds.
- End commit messages with:
  Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01BFYFFNFb4VSjyNkjYFo2UU
