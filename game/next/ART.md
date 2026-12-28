# The look: A REAL TOKYO NIGHT, SEEN BY AN AMERICAN PILOT

One sentence decides everything: **a 1989 action film shot at night in Tokyo, remembered through the kit of the US Army aviator who flew it.**
Two worlds only. The CITY is film. YOU are gear. Anything that belongs to neither (plain panels, thin web lines, rounded cards, flat vector boxes) is thrown out.

## 1. The city is a real night
The reference is game/ref/REFERENCE_BRIEF.md. This section replaces the earlier bottle-green and amber look, which was wrong.
- Photoreal and cinematic, never stylised, never oversaturated. Realism over candy neon.
- Sky near black with a trace of desaturated purple, a little warmer at the horizon. No teal or olive wash, no green blacks.
- High contrast, little fill. Walls take the real light of their street (src/lightvol.js): bright and tinted by the shops, darker with height, never flat black. Facade colours are muted (src/facade.js).
- Wet black asphalt is the hero: it mirrors signs in long vertical streaks (src/plan.js).
- Warm lamps and fire against cool neon. A muted rose is allowed again, as neon only.
- Far city sinks into haze. A person is small and alone in the picture.
- SHARP: no motion blur, no softness from history or upscaling, no veil of glow over lettering.
- The enemy is vermilion, your own marks are amber. Use both seldom.
- Show the era, late Showa turned Heisei 1: small tiles, bronze glass, rooftop beer gardens, pachinko suns, hand painted film boards, snack bar lamps, CRT walls, salarymen, boxy sedans, green telephone boxes. No smartphone, no glass tower after 1989.

## 2. You are gear
Everything the player reads is a real object of US Army aviation, about 1989, worn, lit by the same city:
| What | Object |
|---|---|
| Instructions | In flight: a worn steel instrument from the panel with a deep window and lit characters, a real push button for the key. One step at a time. Paper belongs to the start and end screens only |
| Objective, stages | Grease pencil and punch tape labels on the acetate over the map; stage card as a mission patch that is sewn on, stitch by stitch, when the stage is done |
| Radio | A flight helmet earcup and a strip of tape with the call sign; portrait as a service photograph; squelch |
| Warnings | Caution and advisory lights: engraved caps that light, MASTER CAUTION, MASTER WARNING |
| Weapons | Armament panel with toggles, guarded MASTER ARM, engraved legends, mechanical counters |
| Score, kills | Kill marks stencilled below the canopy rail, one more with every aircraft |
| Rewards | Patches, tabs, aviator wings, rank, ribbons, challenge coins, a Zippo, zapped stickers, dog tags of those you bring home |
| You | A flight helmet with visor, monocle and boom microphone, your call sign on tape. You put it on when you press TAKE OFF; its rim, visor tint, breath and scratches frame first person |
- Type: stencil and engraved gothic for metal, typewriter for paper, grease pencil by hand, embroidered capitals for cloth, green stroke letters for the helmet display. Japanese signs in their own period lettering. Nothing else.
- Unit insignia are invented (RAVEN 2-1, NIGHT RAVENS, TOKYO NIGHT FLIERS, ZAMA AVIATION DET). Rank, badges and forms are drawn after the period's style, never copied from a scan of a real unit's emblem.
- It is the Army, so OD green, Nomex sage, CW2, crew chief, "Zama"; no Air Force ranks or words.
- Humour is soldier's humour: a patch for the worst landing, a coffee ring, a bad joke on tape.

### 2b. THE KIT, decided 28 Dec 2026: this replaces every older line about steel, rust, paper, folders, patches and amber lettering
One material, one light, one mark. Shared code: `tools/kit/grey.py` (run it for the reference sheet); everything of ours is made from it.
- **Material:** matt grey aircraft paint, linear (.052,.056,.057), never brown, never rust. Edges worn to bare bright metal, dust in the corners, slotted screws. Backs and recesses near black. Red only for danger and for the guard of the thing that starts the machine.
- **Light:** ONE hard lamp through a slot: a slanted band with sharp edges falls over the piece from the upper left (`strip()`), the rest is nearly black but readable. No even fill, no glow, no coloured haze.
- **OUR MARK, "the strip and the arc":** the slanted band of light, and ONE orange arc (`arc()`, #ff7a1a on the screen) that opens clockwise from the lower left (-130 to +130 degrees). The arc is the only gauge there is: speed, height, reload, lock, loading at the start, a held key, progress of a job. Never a bar, never a second orange thing beside it.
- **In flight:** two round dials (SPEED, HEIGHT) and ONE line of instruction in plain white letters without a frame. Everything else shows only while it matters.
- **Letters:** Kit Gothic, white #e9e6dc, plain, upper case for names; no glow, no typewriter, no stencil, no lit characters.
- **Start, pause and end screens:** the same material and light, as a real place or thing of US Army aviation, rendered in Cycles from the game's own aircraft. No drawn art, no portraits, no paper props, no clip art.
- **The aircraft:** near-black matt green (never mustard or olive drab yellow), worn and oily, seen by rim light and reflections, big sensor turret with coated glass, full racks.

## 3. Always
- One glance: next step is seen without searching, in the upper middle, never at the foot of the screen, over a backing that holds against neon. Smallest text 15 px at 1280 x 720. Middle 60% clear.
- Things have weight: they snap, click, swing, wear, catch light. They come in and leave; they do not fade like a web page.
- Fun first. Dark, wet and a little cheeky; not grim.
