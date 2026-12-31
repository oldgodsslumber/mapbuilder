# Farm buildings you can walk into

Every farm building round the yard and by the road gets a real inside. Today they are closed boxes with good outsides. Plans only so far: nothing here is loaded by the app, and no outside shape, door or window changes.

- `js/barn-rules.js`: the areas, sizes, layouts and things, as data. To change a place, change its row.
- `js/barn-carve.js`: lays out one building, both floors. The same seed gives the same plan.
- `tests/barn-plans.mjs`: every kind, size and layout over several seeds. Node only.
- `tests/data/barn-outsides.json`: the doors and windows of 95 farm buildings as the app draws them today, read from the running app. The check holds the plans to these.
- `tests/lib-barn-sheets.mjs <folder>`: draws the plan sheets, `barns-plan-1.png` to `barns-plan-9.png`.

Animals and vehicles are not modeled. Their stalls and bays are marked and stay empty.

## The buildings

Width by depth in meters. "Eaves" is floor to eaves.

| Building | Farms | Sizes | Eaves | Layouts | Loft | Sheet |
|---|---|---|---|---|---|---|
| Barn | orchard, pumpkins, berries, hay, grain | 14x26, 13x21, 12x17 | 6.2 to 7.4 | rooms in front, down one side, in the middle, at the back | yes, 4 kinds | 1, 2 |
| Ranch barn with a lean-to | ranch, dude ranch | 10.4x26, 9.4x21, 8.4x17, lean-to 3.6 | 6.0 to 7.0 | the same 4; a row on one side only under 9.8 wide | yes | 2 |
| Dairy barn | dairy | 17x34, 16x27, 14x21 | 6.2 to 7.4 | cows facing the middle, facing the walls, free stalls and a parlor, straw yard and tie stalls | yes, 4 kinds | 3 |
| Machine shed | most US farms | 24x10, 18x9, 13x8 | 4.7 | all machines, a workshop bay, a store bay, plows along the back | no | 5 |
| Machine shed, Japan and Okinawa | cane, rice, persimmons, tea | the same | 4.7 | all machines, a workshop bay, seedlings and tools, a store bay | no | 9 |
| Workshop | grain, tree farm, ranches | 10x8, 8x7 | 3.6 | bench at the back, bench at the side, welding corner, wood and steel | no | 5 |
| Milk house | dairy | 7x6 | 2.8 | tank in the middle, tank at the wall, wash side and tank side, with a desk | no | 6 |
| Cold store | orchard, berries | 9x7, 7x6 | 3.8 | bins in rows, racks round the walls, sorting in front, an aisle between two banks of bins | no | 6 |
| Potting shed | nursery | 14x8, 10x7 | 3.0 | bench under the windows, benches in the middle, soil at the door, with a seed room | no | 6 |
| Farm stand | orchard, pumpkins, berries | 11x8, 9x6, 8x6 | 3.6 | counter at the back, counter by the door, tables in the middle, stands round the walls | no | 7 |
| Barn shop | tree farm | 13x9 | 4.4 | store behind, warm corner, tables in rows, open to the roof | an attic, in 3 of 4 | 7 |
| Nursery shop | nursery | 13x9 | 3.8 | counter at the back, counter by the door, tables in rows, with a potting corner | no | 7 |
| Ranch office | dude ranch | 9x7 | 3.2 | desk facing the door, desk at the side, hats and gear, an office behind | no | 7 |
| Hay barn | hay | 15x11 | 6.0 | hay on both sides, with a wagon, with a workshop, with young stock | yes | 8 |
| Ranch hay barn | ranch | 14x9 | 5.5 | the same 4 | yes | 8 |
| Machine hall | grain | 20x14 | 6.0 | combine and truck, a workshop behind, seed along the side, two tractors | no, the combine needs the height | 8 |
| Cane shed | Okinawa | 12x9 | 4.5, flat | truck and cane, cane and bins, tools and bags, mending | no | 9 |
| Rice shed | rice | 12x9 | 4.5 | dryers at the side, dryers at the back, a cold keeper, bags in the middle | no, the dryers need it | 9 |
| Packing shed | persimmons | 10x8 | 4.0 | sorting in the middle, packing at the back, peeling and drying, a counter in front | no | 9 |
| Tea works | tea | 10x8 | 4.0 | a line round the walls, a line in the middle, with tasting, leaf at the door | no | 9 |
| Old rice-drying shed | farms in older saves | 10-13 x 12-16 | 5 to 6 | four, like the rice shed's | no | none |

Sizes that older saved farms have (stands from 6.9 wide, barns to 17x30) go through the same rules: a plan is made from the building's own footprint, never from the farm plan. The check runs the 95 real footprints as well as the table.

## How each is laid out

**Barn.** A drive floor 4.4 to 5.2 m wide runs from the big front doors to the back doors. A wider barn gets a wider one, with a place for a hay wagon. On both sides a row 3.8 to 4.8 m deep is cut into areas across the barn: box stalls 3 to 4 m long with a 1.2 m gate, pens, a boarded tack room and feed room, hay bays, tool bay, stair. What the rows hold follows the farm:

| Farm | Rooms, in order of need | The rest of the rows |
|---|---|---|
| Orchard | tools, crates, cider press, hay, wagon | box stalls, goats, fruit bins |
| Pumpkins | wagon, bins, tools, hay, feed | goats, box stalls |
| Berries | berry packing, crates, tools, hay, wagon | goats, box stalls, crates |
| Hay | hay, wagon, feed, tools | box stalls, hay |
| Grain | granary, seed, tools, plows, hay | box stalls, plows, goats |
| Ranch | tack, feed, wash stall, hay, tools | box stalls, calving pens |
| Dude ranch | two tack rooms, feed, wash stall, hay | box stalls, tie stalls |

**Lean-to.** It has no opening outside, so a 1.2 m way goes through the wall it shares with the barn. A walk runs along that wall, with hay, calves, plows or tie stalls on the far side.

**Dairy barn.** Feed room, medicine room and stair by the front doors. Tie stalls are 1.22 by 1.8 m with a 0.7 m manger and a 0.4 m gutter. The parlor has milking stalls on both sides of a pit 0.9 m down, a waiting yard before it and a feed drive beside it.

**Machine shed.** One bay to each big door, so the inside always matches the row of doors. Low things (plows, pallets, tires) stand by the posts between the bays.

**The one-room buildings.** What must be there goes in first, then things in turn along the walls, then rows in the middle with a way round. A counter always has 1.5 m behind it. By the road the big sliding leaves stay clear inside as well as the everyday door cut in them.

**Toilets.** In a boarded stall of their own in a corner of the back room (ranch office, barn shop store, potting corner), about 1.0 by 1.5 m, 2.45 m high, with a ceiling and a boarded door that opens into the room.

**Rows.** Bags, pallets, crates, cartons and bins stand in straight rows or blocks with ways between them, never singly over the floor. In the cold store's fourth layout the bins stand two and three deep on both sides of a 2.5 m aisle that runs straight in from the big door.

**Ways in.** Workshop, cold store and machine sheds by their big sliding doors; of a shed's several, only the nearest opens. The potting shed by its overhead door, which runs up in sections. The stands, shops, office and machine hall by the everyday door.

## Lofts

A loft goes in only where there is 1.7 m at its walls and 2.6 m under the ridge.

| Building | Loft floor | Clear under it | At the walls | Under the ridge |
|---|---|---|---|---|
| Barn, gambrel, 14 m wide, eaves 6.5 | 3.5 | 3.25 | 3.0 | 10.0 |
| Barn, gable, 13 m wide, eaves 6.3 | 3.5 | 3.25 | 2.8 | 7.5 |
| Ranch barn, 10.4 m wide, eaves 6.2 | 3.5 | 3.25 | 2.7 | 6.4 |
| Dairy barn, 17 m wide, eaves 6.8 | 3.5 | 3.25 | 3.3 | 11.8 |
| Hay barn, 11 m across, eaves 6.0 | 4.0 | 3.75 | 2.0 | 6.0 |
| Ranch hay barn, 9 m across, eaves 5.5 | 3.75 | 3.5 | 1.75 | 5.0 |
| Barn shop, 9 m across, eaves 4.4 | 4.4 | 4.15 | 0 | 3.2, an attic |

- 3.5 m lets the 3.2 m back door open under the loft. The front door is 4.0 m high and comes up in the open middle.
- At the hay barns the floor lies above the tops of the windows, so no window is cut in two.
- Four kinds: two mows and a bridge, round three sides, over the back half, down one side. The front of the drive floor is always open to the roof.
- A steep stair 1.2 m wide goes up from the drive floor to a landing at the outer wall. The open edge has a rail 1.07 m high and a walk 1.05 m wide. Hatches 0.8 m square drop hay to the row below.
- The hay door in the gable is high: its sill is 2 to 4 m above the loft floor. A small stage stands behind it with a ladder up, as the real ones were filled by a hoist from outside. In the barn shop the attic floor lies almost at its sill.

## The rules, and what the check holds

- Doors and windows are where the app draws them. `Q.outside()` says them again and is compared with the live ones.
- On foot, 0.75 m wide at least, to every area, every thing, every marked place and every part of the loft.
- At most 5% of the floor is unused: more than about 1 m from anything, and no way, door or place. No open patch over 2.6 m square outside the ways. No bare wall over 2.5 m.
- Nothing before a door. Nothing taller than the sill before a window; open rails and racks may stand there.
- No two things in one another, nothing outside the walls, no loft lower than a door it is over.
- The same seed gives the same plan twice. No `Math.random`, no random sort.
- A second walk, written apart from the carve's own, goes over each finished plan again.

## Furniture

**There already**, by family: jobbench, toolchest, bayshelf, hangboard, oildrums, metalmachine, garagemachine, tradebench, yardrack, lumber, tirestack, tablesaw, storerack, shopcrane, stoves, implement, ladderrack, craftfix, utility, wardfix, homefridge, palletstack, foldtable, depotline, market, kitchen, restroom, office, pottingbench, plantstand, hosereel, shopwall, shoptable, cooler, counter, flowerstand, xmastree, gasfix, merch, reception, lounge, coffeetable, restfix, floorkit, safetykit, canestack, canebasket, sacks, gearrack, quiltrack, dockfix, foodline, bulkline, yardpile, curio. `Q.THINGS` says which kind each thing uses.

**New**, 14 families:

| Family | Kinds |
|---|---|
| stallkit | stall front with a sliding door, with a swinging door, pen gate, hay rack, feed tub and pail, trough, hay feeder, calf pen, wash stall set |
| haykit | bales stacked, bales in steps, loose hay, round bales, straw on a floor |
| dairyline | tie stall, free stall, manger, gutter grate, milking stalls and pit, milk tank, compressor, vacuum pump, milking units, cans |
| feedkit | feed bins, boarded grain bin, soil bin, floor scale, feed cart, auger |
| tackkit | tack trunk, saddle stand, grooming box |
| barnwall | forks and shovels, bridles, hats and ropes, hand tools, sprayers, twine and hay hooks |
| harvestkit | fruit bins, crates in stacks, baskets, cider press, drying racks |
| loftkit | stair, ladder, rail and gate, hatch with a lid, hay door stage, hay track and fork |
| barnframe | posts, braces, beams and rafters for a gambrel, gable, pole and log barn |
| farmshop | air compressor, parts washer, welder and bottles, the cold store's evaporator |
| farmstand | produce stand, jars, preserves, bakery case, ice bin, cocoa bar, seed rack, trail map, till, tree stands, wreaths, berry trays, sorting table, seedling flats, potting bench |
| ricekit | grain dryer, husker, sorter and scale, cold keeper, seedling boxes |
| teakit | steamer, dryer, sieve |
| barndoor | the inner side of the big sliding leaves, everyday doors, a cold store's leaf, an overhead door |

No writing on any of them, only lines and emblems.

## How it hooks in

Farm sections are not zoned buildings and have no industry record, so they get a module of their own, `js/barn-live.js`, on the pattern of `js/industry-live.js`.

1. **Which sections.** For a farm building, go over its sections as drawn: `MB.barn3d.of` for the look, the section's footprint, eaves and roof. `Q.ROAD` gives the kind of the main building, and the section's own kind the rest. A section with no row in `Q.LAYOUTS` stays closed.
2. **Its openings.** `V3.openingsOf(b)` for windows and everyday doors, `MB.barn3d.doors` for the big ones, turned into the section's own frame (x left to right seen from outside, y inward). Nothing is written back to the section.
3. **The seed.** The building's saved seed and the section's place in the list, so a map gives the same barn everywhere.
4. **Laid out once, in the worker.** `js/furnish-worker.js` carves and builds the room. It is saved as one `b.baked` entry for each section, unit `farm:<section>`, with a key made of kind, size, eaves, doors and the format number: `{ k, fp: [], unit, cv, r: 'media:<hash>' }` through `MB.roomBake.packed` and `MB.media.put`, as the industry rooms are. After that the saved room is read and never rolled again. The key changes only if the footprint or the doors do.
5. **Two floors.** One zone each for ground and loft in the same record. The loft floor, the stair treads and the ladder rungs go into the walker's triangles, which `W.setRoom` already takes. The well is simply not floored.
6. **Doors.** Everyday doors and gates swing, as leaves do now. The big doors use the sliding kind `js/interiors-live.js` has. Their static leaves move to the near `fold` set, which gives way to live pieces up close: shut, the live leaf has the same shape and place, so far and near look the same. Moving that geometry between sets is the one touch to `js/barn-3d.js`, and `tests/barns.mjs` has to show the same outside before and after.
7. **Saved maps.** A saved farm has no `farm:` entry, so its rooms are made the first time it is near, then saved. `resolved`, the sections and the farm plan are not touched. Older farms without a farm plan go the same way, because only the footprint is read.
8. **Seen when near.** Rooms are fully shown when close enough, whatever the doors do, and all of one farm at once. Players never see through walls; the GM can.
9. **Exports.** The Unity and Godot exports read `b.baked`. **Checked in step 7:** the Unity 18 export carries every farm room, its furniture and its big doors, shut or open as asked (`tests/barn-export.mjs`). The Godot engine package takes only shops with a shop window, so farm rooms are not in it, as warehouse insides are not.

## Steps

1. This plan, approved. **Done.**
2. The barn shell inside: `barnframe`, `loftkit`, floors, stair and rails, with the hook-in for one kind (barn) behind a switch. **Done**; walked headless by `tests/barn-walk.mjs`.
3. Doors: the big sliding leaves live, outside pictures compared before and after. **Done.** The barns by the road swing only their everyday door.
4. `stallkit`, `haykit`, `feedkit`, `tackkit`, `barnwall`: the barn, ranch barn, lean-to and hay barns finished. **Done.** The crates, bins, baskets and press of `harvestkit` came with it, since orchard barns need them.
5. `dairyline`: dairy barn and milk house. **Done.** The parlor's pit is dug through the floor and walked down into; the milk house is a washable room of its own (`js/barn-rooms.js`), with no timber in it.
6. `farmshop` and `farmstand`, then the one-room US buildings: sheds, workshop, cold store, potting shed, stands, shops, office, machine hall. **Done.** Three changes asked for, all in:
   - toilets get their own boarded stall with a door
   - in the one-room sheds, shops and Japanese sheds, bags, pallets, crates and field bins stand in clear rows or stacks with aisles, never singly over the floor
   - a fourth cold store layout
7. `ricekit`, `teakit`, `kakikit`: Japan and Okinawa. Exports checked. **Done.** The rice shed, the old rice-drying shed, the packing shed, the tea works, the cane shed (poured walls, a flat roof) and the Japanese machine shed open. The kura stays shut.
8. Old saved maps opened and walked, sizes and times measured, the full suite once, then into the next batch. **Maps, sizes and times done; the full suite and the merge wait for batch 543.**
   - `tests/barn-oldmaps.mjs` opens farms saved before they had insides, with and without a farm plan (`tests/data/farms-*.mappy`): every room laid out, walked into at its door, saved and opened again. `TIMES=1` prints sizes and times.
   - Measured on a busy machine, to be repeated: about 0.1 s to lay a room out, 3 to 23 kB saved for each, 2 to 4 s until it stands, 5 to 13 s for the first after the map opens.

New furniture follows the room quality kits and has to pass `tests/plain-check.mjs` and `tests/furniture-check.mjs --kinds`.

## Choices

All four recommendations were taken.

1. **The hay shed.** It is an open pole shed stacked with hay to the roof, not a building with walls. Making it walk-in would mean taking hay out, which changes the outside. Recommended: leave it.
2. **The big doors by the road.** These barns have an everyday door cut in the big doors. Recommended: only the everyday door opens at first; the big ones later, if wanted.
3. **Workshop and cold store.** Outside they have only the big sliding door. A small door beside it was planned once but is never drawn. Recommended: go in by the big door and add nothing.
4. **The kura, the thick-walled storehouse on Japanese farms.** Not in the request, and still closed. Recommended: add it after step 7, as a small two-floor store.

## Noticed outside, left alone

- The workshop has a window half off its left corner, on every look but the metal one.
- The machine sheds (every look but the metal one) have a front window behind their second big door.
- Barns with a lean-to have windows in the wall the lean-to covers. Inside they are boarded over.
- On a hay farm the machine shed stands a few meters in front of the barn's big door.

## Sources

Looked up: stall, alley, door and parlor sizes, loft use, shop and milk house clearances, bale sizes, the order of a tea line. Ours: the mix of rooms by farm, the sizes of the Japanese sheds (no source with their floor sizes was found), fruit bin spacing, everything about the stands and shops.

- Tie stalls: https://extension.umaine.edu/publications/1021e , https://ontario.ca/page/dairy-cow-comfort-tie-stall-dimensions , https://archive.lib.msu.edu/DMC/extension_publications/e101/e101_1929.pdf
- Alleys and free stalls: https://ontario.ca/page/dairy-housing-layout-options , https://thedairylandinitiative.vetmed.wisc.edu/adult-cow-housing/alleyway-dimensions/ , https://extension.psu.edu/designing-and-building-dairy-cattle-freestalls , https://thedairylandinitiative.vetmed.wisc.edu/adult-cow-housing/freestall-design-and-dimensions/
- Parlors: https://www.ontario.ca/page/milking-centre-design-and-construction-parlour-milking , https://iastatedigitalpress.com/air/article/6886/galley/6751/view , https://www.canr.msu.edu/uploads/234/43267/Kansas_State_Dairy_Expansion.pdf
- Horse barns: https://extension.psu.edu/horse-stall-design , https://horses.extension.org/equine-facilities-stall-dimensions/ , https://files.ponyclub.org/resources/138/BARN_DESIGN , https://mortonbuildings.com/blog/your-guide-to-planning-the-perfect-stall-barn , https://publications.ca.uky.edu/sites/publications.ca.uky.edu/files/ID271.pdf
- Lofts and hay doors: https://www.dot.state.mn.us/culturalresources/docs/crunit/build.pdf , https://www.farmcollector.com/equipment/hoisting-with-hay-trolleys/ , https://www.farmcollector.com/farm-life/hay-fork-carriers/ , https://en.wikipedia.org/wiki/Wisconsin_dairy_barn , https://www.phmc.state.pa.us/portal/communities/agriculture/field-guide/barn-features.html
- Bank barns: https://www.phmc.state.pa.us/portal/communities/agriculture/field-guide/pennsylvania-barn.html . None is laid out: the barns that are live stand on level ground.
- Farm shops: https://publications.gc.ca/collections/collection_2021/aac-aafc/A53-1588-1980-eng.pdf , https://fwi.co.uk/news/anatomy-of-an-efficient-workshop , https://www.farmprogress.com/business/delve-into-details-when-planning-new-shop
- Milk houses: https://chfs.ky.gov/agencies/dph/dphps/msb/Documents/constructionrecsspecs.pdf , https://www.mda.state.mn.us/sites/default/files/docs/2022-04/AG-03178-Checklist-Milkhouse.pdf , https://www.michigan.gov/documents/DY-349_Installer_Manual_Cover_13216_7.pdf , https://law.cornell.edu/regulations/california/3-CCR-648
- Apple stores: https://ageconsearch.umn.edu/record/313301/files/mrr602.pdf
- Bales: https://ohioline.osu.edu/factsheet/anr-0223 , https://extension.psu.edu/how-much-does-that-bale-really-weigh-feeding-and-fertilizer-implications
- Japan: https://www.mlit.go.jp/tagengo-db/R6-00421.html , https://www.pref.nara.jp/secure/261590/4kakousisetudounyuusisin.pdf , https://www.city.settsu.osaka.jp/material/files/group/43/p92-93.pdf
