# Japan foundation — shared work for the Tokyo, Okinawa and rural Japan packs

TOKYO_PACKS_PLAN.md and OKINAWA_PACKS_PLAN.md were researched side by side, and each lists a
"phase 0" of Japan-wide work. This file is the single copy of that phase: it is built once, before
either city, and both plans point here. Where the two plans named the same thing differently, the
name chosen here wins.

## Names settled

| Thing | Tokyo plan said | Okinawa plan said | Settled |
|---|---|---|---|
| Traffic side setting | `meta.driveSide` | `meta.trafficSide` | **`meta.driveSide: 'right' \| 'left'`**, default `right` (no old map changes). The export keeps writing `trafficSide` from it (export.js). |
| Country in the menus | `place(region, city, ids, country = US)` | same | **same**; `const JP = 'Japan'`, `PACK_REGIONS[JP] = ['Kanto', 'Okinawa']`, rural regions appended later (e.g. 'Chubu', 'Tohoku', 'Kyushu') |
| Tokyo region / city | Kanto / Tokyo | — | **Kanto / Tokyo** |
| Okinawa region / cities | — | Okinawa / Naha, Central Okinawa, none | **as proposed** |
| Japan-wide type prefix | `jp-` | `jp-` | **`jp-`** |
| Lamps | `poles: 'jp-concrete'` pack key | `jp-pole`, `jp-tall` lamp kinds | **pack key `poles: 'jp-concrete'`** (the utility line, wires, transformers, drops) plus **lamp kinds `jp-pole`** (a lamp arm on the concrete pole) and **`jp-tall`** (steel lamp, buried cables) in `lampPost` |
| Sliding windows | `sliding-sash` | `sliding` | **`sliding-sash`** |
| Rolling shutters | — | `shutters: 'rolling'` | **`shutters: 'rolling'`** (shop fronts in both cities) |
| Narrow lane | 4 m lane with edge lines | `jp-lane` 4 m | **`jp-lane`**; plus Tokyo's roji 2 m (`jp-roji`), 6 m street (`jp-street`) and arterial (`jp-arterial`) |
| Covered shopping street | arcade streets (Shitamachi) | footpath type `arcade` | **footpath type `arcade`**, built in the foundation since both cities use it |
| Red Okinawan tile | — | roof material `ryukyu-tile` | a **second roof material** beside Tokyo's `kawara`, sharing its painter (wave rows) with white mortar ribs and its own palette |
| Monorail | Bayside "guideway" | straddle `monorail` | **Okinawa builds `monorail`** (rail type, `monorail-beam`, `TRANSIT_CARS.monorail` with `straddle`); Tokyo's bayside line reuses it |

## The foundation phase (J0), built first

1. **Left-hand traffic** (`meta.driveSide`): lane offsets in `R.lanes`, lane arrows and 3D
   markings, turn lanes and connections, roundabout circulation, one-side and angle parking, ramp
   merges, bus stops, the driver's side of vehicles, export. The map offers to switch when a
   Japanese pack becomes the base pack. Test: tests/drive-side.mjs, plus a left-hand case in
   tests/kerb-sides.mjs.
2. **Menus**: `place(..., country)`, `PACK_REGIONS[JP]`; labels become "Japan · Kanto" once the
   library holds both countries (already handled by `packGroups`).
3. **Streets**: `jp-roji`, `jp-lane`, `jp-street`, `jp-arterial` road types (lanes without a
   service flag, so lots face them and auto-zone uses them), the 2 m-from-centre setback on roads
   under 4 m, Japanese markings (white lines, yellow no-overtaking centre, ladder crossings,
   inverted-triangle stop sign), paver sidewalks, the `arcade` footpath.
4. **Poles and lamps**: `poles: 'jp-concrete'` and lamp kinds `jp-pole` and `jp-tall`.
5. **Materials and palettes** (Tokyo plan, "The look"): `@ibushi`, `@glazed-kawara`, `@jp-tile`,
   `@jp-siding`, `@mortar`, `@galvalume`, `@copper-patina`; walls `tile-cladding`, `alc-panel`,
   `copper-front`, `weathered-concrete`; roofs `kawara`, `ryukyu-tile`; roof type `irimoya`;
   window `sliding-sash`; `shutters: 'rolling'`. Each painted at good resolution.
6. **Props and features**: vending machines, bicycle parking, curve mirrors, street pot plants,
   wall AC units, balcony laundry, noren and chōchin, vertical signboards, kei cars and Japanese
   vans and small trucks as vehicle designs.
7. **Shared `jp-` building types**: `jp-koban`, `jp-konbini`, `jp-shrine-small`, `jp-temple`,
   `jp-station-small`, `jp-viaduct-shop`, `jp-school` (at 50–75%), `jp-pachinko`,
   `jp-coin-parking`, `jp-parking-tower`. The city packs recycle them with `also()`.
8. **Trees used by both**: none overlap fully. Tokyo's (zelkova, ginkgo, somei-yoshino cherry,
   camphor, black pine, Japanese maple) come with Tokyo phase 1; Okinawa's subtropical set with
   Okinawa phase 1.

Save version: one bump for J0 (adds the shared types, materials and palettes to old maps). The city
phases then take the next numbers in build order.

## Build order

1. **J0 foundation** (this file).
2. **Tokyo**, phases 1–7 of TOKYO_PACKS_PLAN.md (Residential Wards → Shitamachi → Station Fronts →
   Business Core → Bayside → landmarks and transport → Better GFX).
3. **Okinawa**, phases 1–7 of OKINAWA_PACKS_PLAN.md (Concrete Towns → Naha → monorail → Villages →
   Base Towns & Resort Coast → landmarks → Better GFX).
4. **Rural Japan**: the six packs sketched at the end of TOKYO_PACKS_PLAN.md, researched next.

## Open questions for the user

- Tama new towns go to the rural/roadside series, not a sixth Tokyo pack (Tokyo plan).
- Trains at map scale: 6 cars rather than 10–15 (Tokyo plan).
- The lattice broadcast tower at 75% (about 250 m) (Tokyo plan).
- The coast pack pairs base towns with resort hotels; the bases themselves are left out (Okinawa plan).
- Some heights rest on secondary sources: Japan's slant-plane and coverage figures, Shitamachi
  ward caps, Naha's citywide heights, the Onna resort limits. Worth checking against the Building
  Standards Act text before the tests hard-code them.

## As built

**J0, part 1: traffic, menus, streets, poles (save version 65, `?v=300`).**
- `world.meta.driveSide` (Map panel: "Traffic keeps: Right / Left"); `R.driveSide()` and `R.keep()`
  (+1 / -1) in roads.js. Mirrored: two-way lane offsets, one-side parking and the lane shift, angle
  stall lean, stop lines (`M.stopSpan`), the stop-line tool, default turn lanes (the turn across
  traffic is the inner lane's), roundabouts (`RB.CIRCULATION` is a getter; rings are built and laid
  out clockwise and turned round when the setting changes), ramp merges, the steering wheel
  (`MB.vehicles.rhd()`), the export (`roads.driveSide`, roundabouts' `trafficSide`). No new map
  defaults to left yet; the Tokyo packs will offer the switch when one becomes the base pack.
- `place(region, city, ids, country)` and `PACK_REGIONS.Japan` (nine regions north to south).
- Road types `jp-roji` (2 m concrete footway lane, no poles), `jp-lane` (3 m lane + 0.5 m shoulders
  = 4 m with white edge lines), `jp-street` (2 × 2.75 m + 0.25 m shoulders = 6 m, white dashed
  centre line via `centerColor`), `jp-arterial` (4 × 3.25 m, 2 m median, 3.5 m sidewalks).
  `B.narrowRoadSetback(lot)` keeps buildings 2 m from the centre of any road under 4 m.
- `biome.poles: 'jp-concrete'`: 12.5 m concrete poles every 30 m down one side on the lot edge,
  a striped guard sleeve, address plate, two crossarms with insulators (three 6.6 kV wires), a
  transformer pair on one pole in four, the low-voltage pair and telecom bundle below, an LED arm
  on every other pole, and a drop wire from the nearest pole to every building on the street.
  Lamp `jp-tall` (slim steel, flat LED head) for streets with buried cables.
- Tests: tests/drive-side.mjs, tests/jp-streets.mjs.

**J0, part 2: materials (no save version change: vocabulary and palettes aren't saved; `?v=301`).**
- Shared palettes `@ibushi`, `@glazed-kawara`, `@jp-tile`, `@jp-siding`, `@mortar`, `@galvalume`,
  `@copper-patina`, `@ryukyu-red`.
- Wall materials (pattern-sheet painters, own colours): `tile-cladding` (fine mosaic courses, pale
  joints; masonry class), `alc-panel` (600 mm boards; masonry class), `copper-front` (diagonal
  pressed squares, rain streaks), `weathered-concrete` (rain streaks, tie holes).
- Roof materials: `kawara` (S-wave rows, a deep shadow under each course; colours `@ibushi` and
  `@glazed-kawara`), `ryukyu-tile` (pans between raised covers in mortar ribs; `@ryukyu-red`). The
  sheet multiplies by the roof colour, so the mortar reads as a paler red, not white: a close-level
  piece can add true white ribs when the Okinawa villages are built.
- Roof type `irimoya` (view3d quadRoof): a hip to half the rise, then the long slopes run on to a
  ridge whose ends stand as small gables set in from the hip ends; on wings and garages it falls
  back to a hip.
- Window `sliding-sash` ([1.65 × 1.15 m every 3.2 m], panes `[1, 1, 4]`): the shader draws the
  meeting stiles up the middle and no rail; the close level (openings.js) the pair of stiles.
- Still to come in J0: rolling shutters, props and features (vending machines, bike racks, curve
  mirrors, pots, wall AC, laundry, noren, chōchin, vertical signs), kei cars, the shared `jp-`
  building types. They land with Tokyo phase 1, where the first pack uses them.
- Test: tests/jp-materials.mjs.

### As built, part 3 (with Tokyo phase 1a, save version 66)

- Road slant plane (J5, road side only): type `slant: { road: 1.25 | 1.5 }`. buildings.js works
  out `r.slant` = `[[floors below the step, inset m], ...]` from the fronting road's full width
  (`B.frontRoadWidth`) plus twice the front setback: each floor that breaks the plane steps the
  front face back (to the next half metre); past three steps, or once a step would leave a building
  under 5 m deep, the floors stop. view3d clips the footprint behind the front wall
  (`clipBehind`) for each step and caps each terrace. The north-side slant is not built yet:
  houses that would get it use shed roofs.
- Building features, each from a type odds key and its own seeded roll: `jp-balconies`
  (`odds.jpBalconies`: concrete slabs across the front, solid parapet panels with a rail, a divider
  and an AC unit for every flat; skipped on a slant terrace), `laundry` (`odds.laundry`, needs the
  balconies: washing on two poles), `wall-ac` (`odds.wallAc`: AC units on the side and back walls
  with their ducts), `outside-gallery` (`odds.outsideGallery`: an apato's steel walkway at every
  upper floor and a stair up at one end), `vending` (`odds.vending`: one to three machines against
  the front and a can bin), `bike-rack` (`odds.bikeRack`: three to seven bicycles at the front).
- `type.carportUnder`: a skinny house's open car bay at one end of its front wall
  (`MB.yard.carportUnder`), with a paved apron in from the street. `type.frontPad`: a car's width
  of concrete in front of a house where a lawn would be (furniture.js `dress`).
- Fences `block-wall-low` (1.2 m grey block, a cap course), `aluminium-fence` and
  `aluminium-fence-bronze` (kind `alu`: flat slats under a broad flat top rail, 1.15 m) and
  `bamboo-fence` (kind `bamboo`: split bamboo on dark battens, 1.8 m).
- Japanese yards (`biome.garden: 'japanese'`, garden.js `japaneseYard`): no patio sets, grills,
  lawn chairs or flower borders, and no porches of the pack's own (yard.js `porches`; a porch chosen
  by hand still stands). In front: gravel more often than grass, a pine or holly clipped into
  cloud pads (a `niwaki` prop) or a low clipped `azalea` (often in flower), potted plants in a row
  by the door or on a stepped `potstand`, and for an older house often a holly hedge
  (`hedge-ikegaki`) instead of the pack's front fence; never the low box hedge. Out back gravel or concrete
  wall to wall, a pair of laundry stands with washing, a steel storage shed in a corner. An older
  house (`type.jpGarden: 'traditional'`, or `'some'` for about one in three) keeps a wooden veranda
  (an `engawa` patio) along the back wall, a flat stone before it, stepping stones to a stone
  lantern and a water basin in a back corner, a rock or two and clipped shrubs, and often a bamboo
  back fence. `type.backPorches: 'none'` turns off back decks on any type.
- Traditional houses: walls `jp-plaster-timber` (white plaster between dark posts and a top beam,
  over a dark board skirt) and `jp-cedar-board` (dark cedar weatherboard on battens); windows
  `jp-lattice` (close vertical wooden bars, `panes` `[9, 1, 0]`) and `jp-shoji` (a paper-screen
  grid, `[4, 2, 0]`), both barred in the trim colour. A house of either window style (not a
  design with facade rules) gets a sliding lattice entry door and a small tiled hisashi (a pent
  roof on brackets) over it and over each ground-floor window (view3d.js `jpTradF`).
  `type.trimColors` (a weighted list) picks the trim for a type that isn't designed: dark wood
  for the traditional types. New type `tkr-wooden-house` (one or two floors, irimoya or gable in
  kawara, residential low and estate); `tkr-showa-house` and `tkr-prewar-villa` now wear the
  traditional walls and windows. Tokyo trim is aluminium grey, charcoal or wood, never white.
- `type.odds.smokestack` (default 0.75 on a factory): the Tokyo laundry works says 0.
- An apato's outside stair (`MB.view3d.galleryStair`) keeps the bicycles clear of its foot.
- The skinny house over a car bay stands at grade (`foundation: 0`, no band across the bay) and
  puts its front door beside the bay (yard.js `Y.door`).
- Trees `hanamizuki`, `trident-maple`, `japanese-black-pine` (drawn as a pine; out of Tokyo's yard
  trees, where it read as a fir), `japanese-maple`, `camphor`.
- Vehicle `kei-wagon` (3.4 × 1.48 × 1.75 m). Parked cars on a map that keeps left draw from
  `Ve.PARKED_JP` (half kei wagons); the kei truck is still to come.
- Shared types so far: `jp-konbini` (a one-storey glass-fronted shop on a double lot) and `jp-koban`.
  `jp-shrine-small`, `jp-temple`, `jp-station-small`, `jp-school` and the rolling shutters, curve
  mirrors, pots, noren, chōchin and vertical signs come with the packs that need them.
- A Japanese base pack (`B.leftHandPack`: filed under Japan) offers "Switch traffic to the left"
  in the regional-pack brush while the map keeps right. It is offered, never switched by itself.
- Test: tests/tokyo-packs.mjs.

### As built, part 4 (with Tokyo phase 1b, save version 68)

- `biome.transit` grew the keys that say how a commuter line is built: `commuter`, `tracks`,
  `gauge`, `sleepers`, `overhead`, `lineFence`, `crossing`, `platform`, `station`
  (REGION_PACK_GUIDE.md lists them). Okinawa and rural Japan can reuse them: rural Japan's
  single-track lines are `tracks: 1` with the same crossings (`crossing: 'jp'`), the same
  narrow gauge and the same station building.
- The `jp-station-small` building type is shared (no fills; the railway places it).
- Level crossings are styled `jp` or `us`; every American pack now draws crossbucks with lamps and
  a raised arm where a line meets a road at grade.
