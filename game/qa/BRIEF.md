# ONE NIGHT IN TOKYO: working brief

Single-file three.js r128 game, `game/index.html` (~11k lines). 1 unit = 1 m. Tokyo, 24 Nov 1989, clock 16:26 (sunset) to 18:00
(night). The player flies a US Army AH-64A, finds five lost crewmen through five shops, hoists them, drops them on rooftop LZs.

## What the owner has asked for (all of it still applies)
- Hyper-realistic, cinematic, period-true 1989 Tokyo; atmosphere and danger. Nothing generic, toy-like or template-looking.
- Crisp: no blur, no shimmer or moire. Smooth: "everything crawls a bit" was the last complaint. Light, fun flight.
- True scale for people, cars, buildings, signs, sky. Office towers must not look like a random checkerboard.
- Buildings grey/white/tile, not brown. Lit windows, sky and helicopter reflected in glass. Real asphalt; no trees in roads.
- Ads that look like real 1989 Japanese advertising. The owner loves the fire barrels, the new sky, the cockpit direction, the street mist.
- Realistic people (once boxes: "what is this supposed to be?"). American-looking crew; US Army paperwork look; the medal.
- HUD: small, tight, uncluttered, readable; it must always be clear what to do next, and never tell you to do what is already done.
- Brands are fictional. Period facts only (no LED, no post-1989 towers or cars).

## Rules
- Work only in your own worktree and your own area. Edit `game/index.html`; never `game/artifact.html` (the coordinator builds it).
- Commit after EVERY working step (the environment can vanish). Do not push, add remotes, or touch other branches.
- Keep hunks local: no reformatting, no moving code you don't own. Match the dense style; comments say why.
- Scanned CC0 textures and models are preferred over painted ones. Put them in `game/assets/`, name them in code as a plain literal
  through `__asset('assets/x.webp')` (dev: file; bundle: embedded), and list source and licence in `game/assets/CREDITS.md`.
  Hard limit for the whole published page is 16 MB including base64 overhead, so all assets together stay under 8 MB raw: use WebP.
- Never add/remove lights at runtime (recompiles every shader). Instance repeated things. Draw calls and program count must not rise overall.
- GLSL: `smoothstep(a,b,x)` needs a<b. Wide coverage: early-out by distance, filter detail by pixel footprint.
- End commit messages with:
  Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01BFYFFNFb4VSjyNkjYFo2UU

## Tools (`export NODE_PATH=/opt/node22/lib/node_modules`; software renderer, 1-4 min each; 4 shared cores, so one browser at a time)
- `node game/qa/shot.js <index.html> <outDir> --views=a,b [--tod=0.3|0.46|0.62] [--tag=x] [--size=WxH]`: same seeded city every run,
  so before/after compare 1:1. Views: menu descent chase chaseFast streetEye crowd tower towerUp high skyline barrel heliSide
  heliFront palace station cockpit fullhud interior phone. Add views in your own copy if you need others.
- `node game/qa/regress.js <index.html>` must end ALL CLEAN. `node game/qa/perf.js <index.html>`: draw calls, triangles, programs.
- READ your screenshots and judge them against real photographs. If it still looks like a game from 2005, it is not done.

## Report
What was wrong, what you changed (numbers), what is still weak (be blunt), regress and perf results, commit hashes, screenshot paths.
