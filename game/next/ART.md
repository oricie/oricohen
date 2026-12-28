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
It is the US Army, about 1989: CW2, crew chief, "Zama", no Air Force words. Unit insignia are invented, never copied. Humour is soldier's humour.

### 1a. THE REFERENCE BY NAME, owner, 28 Dec 2026
The game he had in mind for the mood is **Ghostwire: Tokyo** ("I meant number 1"); **Cyberpunk 2077, Japantown** is "fine too". Yakuza 0 is not it, but he found it interesting (it is set in 1988: use it for period facts only). Mood only: no names, signs, characters or pictures are copied. The road stays mostly dry and the year stays in the 80s.
**The cover (start screen):** he likes its TYPOGRAPHY and layout ("it started to look like an AAA game"): keep them. The aircraft must be the rebuilt AH-64A, and the scene must be action film, "boom boom boom", not a parked aircraft. No helmet anywhere at the start or while loading. Mission pages and characters must reach the same level; the portraits in assets/faces.webp are puppets and have to go.
**Progress pictures:** he wants to see pictures while work goes on, after every step (this replaces "do not send pictures").

### 1a2. TACTILE GREY CITY, owner, 28 Dec 2026 (newest, wins over 1a and 1b where they differ)
- Benchmark: Neon Zenith (browser game). Take its proportions, scale, streets and crowding. Not its purple and not its comic look.
- Mega-urban and grey: raw concrete, mortar, tile, steel, soot, water stains, patched repairs. You must be able to feel the surface with your hand.
- **Loud on top of the grey (owner, 28 Dec 2026, later the same day; replaces "neon only a touch"):** grey is the base, and on it all the neon, all that glows, all the life. Packed, bursting Tokyo, never deserted. Walls stay grey; signs, lit windows, people and traffic are loud. Still no building and no aircraft that turns red or green all over.
- Streets are canyons: blocks of flats and offices are raised over their real height in `src/geo.js` (KEEP lists the places of the missions that are not).
- Instruments: thin, fine type (Oxanium) straight on the picture, as in Neon Zenith. No dials, no plates, no pictures of switches: rejected again and again.
- Cinema frame he loves (28 Dec, a still of an elevated train at blue hour): the SKY IS LIGHTER than the buildings, a flat luminous steel teal; buildings are blue-grey masses against it; the bottom of the picture falls to deep blue black; almost one hue; warm light is only small amber windows; fine film grain. So: no black sky, no coloured walls.
- Three more film stills, "a serious reference" (28 Dec; described here, the pictures stay out of the repo): (1) a tiny soba counter seen from a dark wet lane: the shop is a lit box, warm tungsten, steam, white tile, steel pots, one cook, one guest, one red lantern; (2) young people by a yellow 80s sedan against a stained concrete wall with graffiti, lit by its own tail lamps; (3) two people talking in front of yellow tiles through a dirty window, one red neon character. Their one language: most of the frame dark and quiet; ONE warm source inside it; ONE red accent; red halation round lights and a thin horizontal lens streak; skin and cloth true, never shiny; every surface used and dirty; real people doing small things. This is the target for mission pages, characters and shops as well as for the street.
- Near the camera every window, balcony, cooler and pipe is real geometry (src/bays3d.js), never a picture on a flat wall.

### 1b. THE CITY'S MOOD, owner, 28 Dec 2026 (wins over every older line about colour and air)
"The city is in the 80s, but it must not be all beige. Mysterious, super urban, busy, packed, and super, super, super realistic. That is the most important. Neon: green, blue, yellow."
- **Wrong now:** brown-beige walls everywhere, evenly lit, clear air, every window equally readable; dark brown light over the whole picture.
- **Colour:** night blue and near black carry the picture; concrete is grey, blue-grey, green-grey, dirty white tile, only sometimes brown. Colour comes from LIGHT: green, blue and yellow neon, then red and white, each spilling on its own wall, on steam, cars and faces. Mercury and fluorescent green-white in stairwells and shops. Sodium warmth only in places.
- **Density:** signs in layers from the pavement to the roof, cables, pipes, air units, stairs, people, bicycles, vans; narrow lanes. Mystery comes from deep shadow in alleys, behind signs and in doorways, next to strong light; not from fog and not from emptiness.
- **THE REFERENCE IS TOKYO: the game pictures the owner attached at the start of the project**, described in game/ref/REFERENCE_BRIEF.md (the pictures themselves are not in the repo): night Tokyo from the air, stacked legible kanji signs, big LED screens on towers, rusted neon cages with cables, dense traffic and crowds, a refined night-purple sky, warm shop light against cool screens. Read its sections on grade, signs, buildings, streets and street feeling. Newer words of the owner win over it: the road is mostly dry with puddles in places, not a mirror everywhere; the year is in the 80s; neon green, blue, yellow.
- **The Berlin video (youtube.com/watch?v=sM9MIg_solc) is NOT the reference.** The owner, 28 Dec 2026, correcting an earlier version of this section: "The reference is not Berlin, it is the games I attached at the start, for Tokyo. In general the atmosphere, mist and such, yes, but packed, super urban, as Tokyo knows how to be. I do not want fog that swallows the houses, and it is not exactly one to one." So: from it only a hint of damp air, halos round lamps, light with depth. **No fog that hides buildings:** far streets stay full of readable signs and lit windows, slightly softer and cooler with distance. Never empty, never lonely.
- Road: stays mostly dry with puddles in dips, as the owner asked; the soft sheen is allowed under strong lights.

### 2c. INSTRUMENTS IN FLIGHT, decided 28 Dec 2026 after the owner rejected 2b in flight. Where 2b and 2c differ, 2c wins
The owner, on a picture of the flight view: "I understand the direction of the new gauges, but it is really, really not good, it does not connect to the graphics. The graphics should be like at the beginning: modern, cool, tactile, with textures."
- **Why both kits failed** (black worn boxes, then grey plates): flat pictures glued on the screen, with a light of their own. No recolouring can fix that. Never again a pre-lit picture as an instrument.
- **The method:** real 3D objects in front of the camera, drawn by the game's own renderer: lit by the city light where the aircraft is, reflecting the real signs as they pass, in the same tone, grain and bloom. Everything that moves has weight: needles overshoot and settle, switches throw, drums roll, all of it trembles a little with the rotor and the gun.
- **The objects:** no plate and no filled corner behind them. A few small, separate, beautiful pieces with air between them: dark anodised and machined metal, knurled rings, fine engraved scales, thick curved glass with dust and fine scratches at its edge, numbers lit from inside. Scanned or baked surface detail that holds at real size. Modern in its making, 1989 in its parts.
- **References, helicopters only** (a spacecraft was used before; that was a mistake): the real pilot panel of the AH-64A, TM 1-1520-238-10, page apachehelicopter.tpub.com/TM-1-1520-238-10/css/TM-1-1520-238-10_049.htm (drawing: .../img/TM-1-1520-238-10_49_1.jpg): vertical tape instruments for the engines, square-cased round dials for flight, the video display unit in the middle, a row of caution lamps. And DCS: AH-64D for how such parts look when lit and used (its pictures on www.digitalcombatsimulator.com; not looked at yet). Look at them before modelling.
- **Little on the screen:** speed, height, weapon. Anything else comes when it matters and goes. Together under a tenth of the picture at 1280 x 720.
- **Words** never touch or go under an instrument (the radio line was cut off at the left by the dial plate).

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
- One glance: next step is seen without searching, in the upper middle, never at the foot of the screen, with a tight dark edge that holds against neon. Smallest text 15 px at 1280 x 720. Middle 60% clear.
- Things have weight: they snap, click, wear, catch light.
- Fun first. Dark, wet and a little cheeky; not grim.
