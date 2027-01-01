# Credits
| Asset | Source | Licence |
|---|---|---|
| ground.webp, skins.webp, bays-*.webp | modelled and rendered here (tools/tokyo) | own work |
| detail.webp | ambientCG Concrete034, PaintedPlaster017, PaintedMetal006, Fabric026, Metal038, Leather026, Rust006, CorrugatedSteel005 (relief, roughness and light packed by tools/detail.py) | CC0 |
| sky.webp | Poly Haven belfast_sunset_puresky | CC0 |
| people.bin, people.webp | MakeHuman characters via ara3d (MIT tool, CC0 characters), helmets, vests and props modelled for this game (tools/cast.py, bake.js, bakerun.js); walk retargeted from mocap.cs.cmu.edu (NSF EIA-0196217) | CC0 / free use |
| heli.bin | modelled for this game (tools/heli-model.mjs) | own |
| smoke.webp | fluid simulation made for this game (tools/bake-smoke.py) | own |
| props.webp, props.bin | tools/props.py: simplified Poly Haven models (Barrel_01, cardboard_box_01, hand_truck, korean_public_payphone_01, metal_stool_03, metal_trash_can, old_tyre, planter_box_01, planter_pot_clay, plastic_crate_02, plastic_monobloc_chair_01, propane_tank, trashbag, utility_box_01, wooden_crate_02); vending machines, foliage, signs and plates made for this game | CC0 / own |
| shops-c.webp, shops-d.webp | path-traced for this game (tools/shops.py, shop-pack.py), set dressing from Poly Haven (CashRegister_01, ClassicConsole_01, anthurium_botany_01, bananas, boombox, brass_pot_01, brass_pot_02, carrot_cake, cassette_player, croissant, food_apple_01, food_lime_01, food_lychee_01, food_pears_asian_01, hand_truck, lemon, metal_stool_01, modern_arm_chair_01, pachira_aquatica_01, painted_wooden_chair_01, portable_cassette_player, potted_plant_01, potted_plant_02, round_wooden_table_01, strawberry_chocolate_cake, sweet_potato, tea_set_01, television_02, vintage_video_camera, wooden_stool_01, yellow_onion), people from people.bin | CC0 / own |

## Portraits (faces.webp)
Rendered for this game in Blender Cycles; sources in tools/dossier.
- Paper and card scans: ambientCG Paper001, 003, 005 (CC0); wear: Fingerprints002, Scratches005, SurfaceImperfections013 (CC0). Lighter: Poly Haven "vintage_lighter" (CC0).
- People: invented faces built with the ara3d character generator (built on MakeHuman CC0 bodies). Nobody real. Hair, brows and moustaches are grown strand by strand in tools/dossier/por.py.
- Lettering: Courier Prime, Homemade Apple, Libre Franklin, Noto Serif JP, Old Standard TT (OFL and Apache 2.0, via Fontsource).

## The plan of Tokyo (tokyo.bin)
Street plan, footprints, rails, water and parks: (c) OpenStreetMap contributors and the Overture Maps Foundation, ODbL 1.0, overturemaps.org, release 2026-11-18. Changed for this game: simplified, heights estimated where missing, buildings from after 1989 taken out and their plots refilled. The derived data file is offered under the ODbL too.

## The kit (kit-hud.webp, src/kit-fonts.js)
Modelled and rendered for this game in Blender Cycles; sources in tools/kit.
- Paper, leather, cloth, metal and scratch scans: ambientCG and Poly Haven (CC0). Wear: ambientCG Paper001, Fingerprints002, Smear007, Scratches003 and 005, SurfaceImperfections013, PaintedMetal004 (CC0).
- Engraved letters: Hershey fonts (public domain; originally by A. V. Hershey, U.S. National Bureau of Standards; data from the Hershey-Fonts Python package).
- The instruments in flight (dials, weapon plate, push button, caution lamp): tools/kit/dash.py, look and paint in tools/kit/grey.py.
- Lettering: Archivo Narrow, Covered By Your Grace, Barlow Semi Condensed (OFL, via Fontsource).

## Patches, memorabilia, helmet, jacket (patches, kit-gear, helmet, bunk .webp)
Designed, sewn, modelled and rendered for this game in Blender Cycles; sources in tools/kit (every stitch is a curve; the jacket is a cloth simulation). All units are invented.
- Blanket weave: ambientCG Fabric061 (CC0). Jacket cloth: ambientCG Fabric030 (CC0). Lettering in thread: Archivo Narrow, Noto Serif JP (OFL).
- pit.bin, pit-m.webp, pit-v.webp: the cockpit, own work, modelled by tools/pit.py; masks of wear and of sight of the windows baked there. `pit-g.webp`: one tile of chips, scratches, fingers and dust made by tools/pit-pack.py from ambientCG PaintedMetal004, Scratches001, Scratches005, Fingerprints009, SurfaceImperfections013 (CC0). Wear on rig-c: ambientCG PaintedMetal004, Scratches005, Fingerprints002, SurfaceImperfections013 (CC0).
- `rig.bin`, `rig-c.webp`, `rig-l.webp`, `visor-rim.webp`: the kit of the open view and the hardware of the flight helmet, own work, modelled and baked by `tools/rig.py` and `tools/helmet.py`.
- `grit.webp`: made from Concrete034 and Gravel022, ambientCG (https://ambientcg.com), CC0 1.0
- `bays-c.webp`, `bays-n.webp`, `bays-i.webp`, `rooms.webp`: modelled and baked for this game in Blender (tools/tokyo/facades.py, tools/tokyo/rooms.py), no outside material

The Ginza slice (tools/slice): slice-c/n/d.webp from Poly Haven surface scans, slice-p.webp and slice-p.bin from Poly Haven models (exterior_aircon_unit, trashbag, cardboard_box_01, plastic_crate_01, plastic_crate_02), all CC0. slice-l/f/g.webp and slice.bin: light and geometry made for this game in Blender. blast.webp: own gas simulation (tools/slice/blast.py).
- Start screen (start.webp, start-btn.webp, start-mist.webp): our own, rendered by tools/start/scene.py and tools/start/control.py. Its concrete (hangar_concrete_floor, concrete_wall_006) and night reflections (modern_buildings_night) are from Poly Haven, CC0.
- skins.webp: dirty_concrete, concrete_wall_006, precast_concrete_wall, damaged_plaster, rectangular_facade_tiles, square_tiled_wall, all Poly Haven, CC0 (lightness in red, normal in green and blue)
- Oxanium (src/kit-fonts.js): The Oxanium Project Authors, SIL Open Font License 1.1

## Real things (real.bin, real-*.webp; tools/real)
All CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), taken from the Objaverse copy on Hugging Face; changed: cut from their ground, set to true size, fewer triangles, colours burnt into one picture.
- Excavator, scan: "komatsu Excavator" by kaz003, https://sketchfab.com/3d-models/6ba452371a384b928900dfc1f70009ba
- Honda Super Cub, scan: "Honda Super Cub C70 Moped (Photogrammetry)" by Bandit.545, https://sketchfab.com/3d-models/33afed83974d4534bb2f4d43a593e530
- Suzuki Carry: "Suzuki Carry Minivan" by ProPolyModels, https://sketchfab.com/3d-models/5c0007c0c6ed4d298b8c80646efa09d2
- Oil drums: "Rusty oil barrels" by Helindu, https://sketchfab.com/3d-models/bf52d45575e7427988e482c0afaa36b4
- Traffic signal: "Japanese Traffic Light" by afx_cgmotion, https://sketchfab.com/3d-models/3e35c76a6ee24d759e39edc2f90677e1
- Utility pole: "Japanese Electric Pole" by LiliumLetifer, https://sketchfab.com/3d-models/f3dc37ced5d548ef98c7ee8bd2ad5491 (wires left out, materials our own)
- Road signs (real-signs.webp): own drawing after the Japanese ordinance on road signs (1960, no. 3), from laws.e-gov.go.jp

## Cars (cars.bin, cars-*.webp; tools/cars)
All CC BY (Sketchfab, by way of Objaverse), changed: resized, tuning parts and lettering removed, fewer triangles, baked anew.
- "toyota crown 90s" by fauziskecthfab, https://sketchfab.com/3d-models/a0feb719f9c34f42ac79932331277a07
- "Toyota Corolla (KE80)" by remtromol, https://sketchfab.com/3d-models/2b30faa611e64177a94a69098d27d1fb
- "Suzuki Carry Minivan" by ProPolyModels, https://sketchfab.com/3d-models/5c0007c0c6ed4d298b8c80646efa09d2

## Hands and pistol on foot (world/walk: vm.bin.gz, vm-*.webp)
Both CC BY 4.0, changed: scaled, posed, parts separated, painted anew.
- "FP Arms" by bumstrum, https://sketchfab.com/3d-models/8416c380544949bb9b224278819cbe6b
- "3D Beretta M9" by damkung13, https://sketchfab.com/3d-models/67a0596c99364e97ae15554cd30553e3

## Road and trees
- road.webp (tools/road/road.py): Asphalt022, Asphalt023S, Road013C, Road015C, ambientCG, CC0
- tree-c.webp, tree-n.webp (tools/trees/leaves.py): leaves of LeafSet007 and LeafSet022, ambientCG; bark tree_bark_03 and japanese_sycamore, Poly Haven, all CC0. The ginkgo leaf and the growth of the trees (src/trees.js) are our own.
