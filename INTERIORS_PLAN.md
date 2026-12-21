# Interiors plan (2026-12-17, status 2026-12-19)

The furniture catalog is done (FURNITURE_GUIDE.md section 13). This plan turns it into rooms you can
walk into: rolled per building from recipes, swapped in near you, with doors that open, and
exported so Godot builds the same room. It follows FURNITURE_GUIDE.md section 11 and
ENGINE_BUILDINGS_PLAN.md step 3, and starts from INTERIORS_AUDIT.md, which lists today's painted rooms.

## What existed (2026-12-17, before this plan; see Status for today)

- Every interior is painted behind the glass by the `windowDetail` shader in js/view3d.js. Each
  window carries a room number from `roomUse` (`jpRoom`, `usRoom`, then the fallback).
- Buildings are merged into chunk meshes (`buildingChunks`). Walk Around (js/walk.js) collides with
  those meshes, so a building is solid.
- The catalog (js/furnish*.js) builds any piece at L0 or L1 from a seed and a style, with seats,
  surfaces, clearances and footprints. Today it is loaded only by furniture.html and the checker.

## Steps

### 1. Recipes (js/interiors.js, data only)

`MB.interiors.plan(building, room)` returns the room's layout from the building's seed, trade and
ground-floor outline:

- the floor pattern, wall finish and ceiling lights;
- the counter run along the back, the back-of-house door (or noren) and a short stub kitchen;
- the seating or selling zone toward the windows, the display along the side walls;
- every piece as `{ family, spec, x, y, angle }`. The recipe names the family and style for each
  slot; the catalog rolls the rest.

Rules: everything inside the room with its clearance kept; nothing overlapping; a clear path from
the front door to the counter and to every seat (a grid search); the windows not blocked above
sill height. A headless test (tests/interiors-check.mjs) rolls every recipe on many outlines and
checks these, as the furniture checker does for pieces.

Recipes first for the trades most packs share: diner, cafe, bar, pizzeria, takeout, konbini,
ramen, izakaya, shop shelves. Then the rest by room number (INTERIORS_AUDIT.md lists 56).

### 2. Room preview (furniture.html?room=)

The rolled room built on its own: shell, floor, lights and pieces, viewed from the door and from
above, with review sheets like the furniture ones. Recipes are tuned here before the city sees them.

### 3. The swap in the city (js/view3d.js, js/walk.js)

Within about 40 m of an enterable building in Walk Around:

- build its interior group: the inner faces of the outer walls, floor, ceiling, lights and the
  pieces (L0 near, L1 a little further);
- tell the window shader to stop painting that building's ground-floor windows, so you see the
  modelled room through clear glass;
- open a gap in the building's collision at the front door, and collide with the interior instead.

Beyond 40 m the painted room stays, from the same seed and trade, so the two agree.

### 4. Doors

**E** opens and closes a hinged door in Walk Around. Glass doors, automatic sliding doors and
konbini doors open by themselves as you walk up.

### 5. Export and Godot

The world format gains `interior` on each enterable building: the room, its doors, the recipe and
the pieces placed. The Godot importer builds the same room (mapbuilder-godot).

### 6. Later

An interior designer for moving pieces and picking options. Upper floors stay painted.

## First build

Steps 1 and 2 for the diner, cafe and konbini, then step 3 for those trades, then step 4.

## Status (2026-12-17)

- Steps 1 and 2: done for the diner, cafe and konbini. `node tests/interiors-check.mjs` passes on
  rooms 5-20 m wide and 6-18 m deep; `node tests/room-sheet.mjs <recipe>` makes review sheets
  (`--open 1` shows the doors open).
- Steps 3 and 4: done for those trades (js/interiors-live.js, tests/interior-walk.mjs).
  - The room comes from the building's own door and ground-floor windows (I.fromBuilding): the
    front, and the sides' glass; the back's windows stay painted.
  - Built over frames while you are still 40 m off, the materials painted in a worker
    (js/furnish-worker.js), then swapped in: no frame over about 70 ms.
  - The building's walls are cut at the modelled openings (V3.setCuts, a discard in the building
    shader), its painted windows hidden (V3.hideWins).
  - Walk Around collides with the room (W.setRoom: an index of its own) and passes the city's wall
    at the door (carves).
  - Glass front doors open as you walk up; E opens and shuts the nearest door (a scooter's E comes
    first when one is in reach).
  - Six point lights stay in the scene and move to each room (adding a light recompiles every
    material in the city).
- Narrow shops now get glass either side of a double door (view3d.js: a window narrowed to clear
  the door rather than dropped), so a konbini on a tight lot has its shop windows.
- Step 5: done.
  - The shell (walls cut round their openings, glass, frames, doors, ceiling, lights) is plain
    numbers, I.shell, shared by the browser (I.threeSteps) and engines.
  - world.json (revision 3) gives each enterable building `resolved.interior` (I.record: the
    room's frame, size, doors, windows and pieces with their catalog specs; WORLD_FORMAT_V1.md
    "Interiors").
  - The Godot cookbook ships the rooms ready-made (I.engineRoom; mapbuilder-godot
    `cookbook/interiors`, `WorldInteriors`).
    - Rooms are built near the player, and the building's wall, painted windows, door parts and
      collision are cut at the door.
    - Its doors are WorldDoors: glass doors open by themselves, E works on all of them.
    - `tests/rooms-sample.mjs` makes the sample map and package; mapbuilder-godot
      `tools/interiors_check.gd` checks it.
- Rooms filled (2026-12-18): no wall left bare.
  - After the recipe and the back rooms, every run of front-room wall with nothing against or on it
    (I.bareWalls) gets the trade's own pieces stood against it (the recipe's `fill.floor` list).
    Each is kept only when it overlaps nothing, keeps an aisle clear before it, stays off the glass
    and out of the doors' way, keeps off the staff's floor behind the counters (`plan.staff`), and
    leaves every seat and counter reachable.
  - Then whatever is still bare gets the trade's wall decor; deep pieces (heads, TVs) hang over the
    walkers' heads.
  - The konbini has its ATM and service terminal by the copier, and narrower aisles (0.9 m) round
    gondolas 0.85 m deep: three islands in a 10 m shop.
  - The bar has booths down its far wall, a drink rail with stools along the front glass, and
    four-stool high tables round the pool table.
  - The bank's banker desks start past the door instead of being dropped.
  - New family `fixture` (plants, brochure stands, garment rails, the trash station, the drink rail).
  - `node tests/room-fill.mjs` checks every recipe across sizes and seeds: no wall bare for more
    than 2.5 m, the konbini's ATM, the bar's booths and games and a seat per 3.2 sq m, nothing of
    the customers' behind a counter.
- Rooms lit (2026-12-18): every room lit by its own fixtures (ROOM_DETAILS_PLAN.md).
  - `room.look` (I.lookOf(pack id): the regional pack's look, set by I.fromBuilding) picks the
    fixtures' style. The lighting pass (`lightRoom`, before the fill) hangs the trade's general light
    over the front room on a grid (a konbini's batten rows, a bank's troffers or downlights and a
    lobby chandelier, a lodge bar's antler chandeliers, an izakaya's chochin, a Gulf diner's fans),
    nudging each spot clear of what hangs there (a downlight where nothing else fits); a bulkhead or
    battens in each back room; a candle on every bar table and a banker's lamp on each banker's
    desk; and sconces on the bare walls of a bar (and dining rooms and banks in the older looks),
    hung by the fill before its decor.
  - I.planLights(plan): the fixtures' lights in the room's frame (three's axes), merged when a metre
    apart. I.shell's lights are these; flat glowing panels only for a room with no fixture. The
    preview lights the strongest ten; the city's pool (js/interiors-live.js) the front room's
    strongest six; Godot each, with its color, power and range.
  - `node tests/room-lights.mjs`: every recipe in every look lit by fixtures, no panels, no
    walkable spot over 3.5 m from a light, the fixtures in the room's look, the looks distinct.
- Since 2026-12-18 (status 2026-12-19):
  - **Recipes built:** diner, cafe (and its kinds: espresso bar, kissaten, donut shop, ice cream...),
    konbini (Japan and the US), bank, bar (dive, pub, tavern, sports bar, lounge, beer hall, taproom,
    snack bar, counter bar, tachinomi), izakaya, dry cleaners, laundromat, and the restaurant with its
    kinds (family, Italian, steakhouse, seafood/oyster bar, pizzeria, taqueria, fast food, takeout,
    plate lunch, barbecue, buffet, shokudo, famires, and more; RECIPE_REWORK.md "Restaurant kinds").
    Walk-in room numbers (B.WALKIN, js/buildings.js): 6, 7, 10, 11, 12, 17, 18, 20, 21, 32, 36, 43,
    44, 46, 50.
  - **Rolled at generation:** what a building is inside (recipe + kind) and its back door are rolled
    when the building is made in 2D and kept on it (`b.interior`, B.rollInterior; INTERIORS_GUIDE.md
    1.7). The steel back door outside is the room's exit inside. The inspector sets both by hand
    (Inside, Back door), kept through Randomize.
  - **Building services:** one seeded plan (js/interior-kinds.js K.servicesPlan) read by the room and
    the exterior: HVAC (US rooftop units + diffusers/returns; Japan cassettes/splits + condensers),
    hoods and their roof fans / wall vents / grease ducts, walk-ins and their condensing units, water
    heater (flue when gas), panel + meter, sprinklers + FDC, detectors, emergency lights, pull
    stations, horn/strobes (INTERIORS_GUIDE.md 1.8; tests/building-services.mjs, exact).
  - **Rooms full:** kitchens with dish pit, walk-in, dry-goods and produce racks, bus stations
    (tests/kitchen-fill.mjs); stores merchandised wall to wall with modular racks (tests/shop-fill.mjs).

## Next (the master list, in order)

1. **Step 6, the interior designer: DONE (2026-12-19).** Walk Around, G in a room: the crosshair
   picks a piece (outlined); Del/X removes it with what stands on it, [ ] turn, M carries it, C another
   look; Esc frees the mouse for the panel (its options and sizes, add from the catalog where you
   look). Edits kept on the building (`b.interior.edits`, one per piece key `role#n`, js/interiors.js
   I.editRoom), one undo step each, kept through re-rolls of the same place; the inspector undoes them
   all. Test: tests/interior-edit.mjs.
   **Later (asked 2026-12-19):** add and delete walls; build interiors for custom buildings (designs
   and hand-drawn outlines, not just the walk-in trades); cellars.
2. **Diner basement stairs: DONE (2026-12-19).** No diner kitchen fits a flight (4.2 m of treads and
   a landing) beside its walk-in and hood, so a freestanding one (8 m and wider) gets a shut cellar
   hatch, flush and walked over, in the back hall's leg (tests/freestanding.mjs checks every one).
3. **Small leftovers: DONE (2026-12-19).** A small pressing room places its bagger first (tighter
   margins and a 0.75 m aisle when small, else down the dry wall) and its boiler on the partition
   when the line had no room. 5 x 7 cleaners are drop stores (conveyor and counter), so no spotter
   there is fine. Laundromat carts park against the back wall (clear of the service panel's place)
   when the gap behind them can't take a machine, and the decor adds a cork notice board; bare runs
   are now 0.75 m at most.
4. **More walk-in trades** (room numbers from js/buildings.js usRoom / jpRoom; INTERIORS_AUDIT.md
   lists what the painted rooms show today), by how often they appear:
   1. **General shops: DONE (2026-12-20).** Rooms 1, 9 and 14 are the `shop` recipe, with six kinds
      (I.VENUES.shop, odds by look): variety, general store, pharmacy, boutique, outfitter, gift
      shop. Room 9 in a convenience store or gas station is the konbini recipe; a big box has no
      walk-in. Every kind puts the cash wrap on the door's side wall past the 1.4 m decompression
      zone and keeps stock on every wall.
      - Variety and general stores: gondolas with end caps.
      - Pharmacy: dispensary counter and shelves across the back, with waiting chairs.
      - Clothing (boutique, outfitter): fitting rooms and a mirror past the staff door, then a
        display table and a rack grid.
      - Gift shop: tables and stepped displays.
      New catalog family: apparel (js/furnish-apparel.js). A kind is named by trade (boutique,
      gifts, gallery, outfitter, general, pharmacy) or by the pharmacy character.
      Not yet: a shop with a home over it (its doors are the house's, so there is no steel back
      door for the room), and a row of shops with no back wall for each shop's own door.
   2. Japan's food shops: **19 ramen and 25 takeout DONE (2026-12-20)**: restaurant kinds `ramen`
      (new: the counter and open line, a U where wide enough, tables beyond) and `takeout`
      (I.CODE_VENUE 19, 25). **23 sake shop, 24 greengrocer or fish shop, 33 liquor store,
      41 fish market DONE (2026-12-20)** as kinds of the shop recipe (K.namedVenue by room
      number). **22 counter shop DONE (2026-12-20)**: RECIPES.countershop (a stocked glass case across
      the room, the stock behind it); every display case now holds goods (counter `goods` slot).
   3. Personal services: **30 salon and 31 nail salon DONE (2026-12-20)**: RECIPES.salon, kinds hair and
      barber (rolled by look) and nails (room 31 or a nails trade). A hair salon puts a color bar (a
      mixing sink, shelves of tubes) and up to two hood dryers in its back half when there is wall
      for them (salon kinds colorbar, hooddryer). Not yet: Japan's barber with the basin in the
      station, the salon's own back room (laundry, dispensary).
   4. Specialty shops: **DONE (2026-12-20)**: 13 antiques, 35 books, 34 phones, 38 cards and party,
      39 mattresses, 40 gallery, 15 marine supply as kinds of RECIPES.shop (K.namedVenue by room
      number or trade); 42 ice cream is the cafe's icecream kind. New family: bed (furnish-beds.js).
      Revisited 2026-12-21 (family gearwall, js/furnish-gearwall.js): the phone shop shows two demo
      tables at least (handsets and tablets) and a headphone wall; the marine supply's islands are
      rope reel racks back to back with parts boards (propellers, boxed parts) or rod racks, its walls
      a rod rack, an outboard motor on its stand, an anchor board with fenders and foul-weather gear;
      the card and party shop has card spinners, a balloon bunch by the counter and gondolas of party
      goods. Not yet: big gallery art.
   5. Offices: **DONE (2026-12-20)**: RECIPES.office, kinds realtor (16), tax (37), open (2), jp (28).
      Not yet: private offices and a conference room (needs walls inside the room: see item 5).
   6. Hospitality and entertainment: **DONE (2026-12-20)** except karaoke: RECIPES.hall (49 hotel
      lobby, 45 banquet hall, 48 theatre lobby) and RECIPES.gaming (26 pachinko, 47 casino).
      Still to do: 27 karaoke (private rooms need walls inside the room: item 5).
   7. Civic and industrial: **DONE (2026-12-20)**: RECIPES.civic, kinds chapel (5), classroom (4),
      warehouse (3). Not yet: a forklift warehouse with pallet racking (needs a big box), a stage.
   8. Homes (8): **TURNED OFF (2026-12-20): houses are their own project, HOUSES_PLAN.md.** The first pass (kept for the probe tools, not walk-in): RECIPES.home, open plan (the kitchen run on the
      back wall, an island in a deep room, the dining table, the living room facing the TV wall, a
      fireplace in some US houses, the stairs up cutting the ceiling, a powder room in a back corner;
      Japan's shoe cabinet by the door). A house's solid front door is its way in (the garage door left
      out); no business's services (no exit signs, rooftop units, sprinklers, pull stations).
      New families: homekitchen, homegoods (js/furnish-home.js). An attached garage is left out of the
      room (it stops 0.5 m short of the garage door). Japan's: a koagari in half the big ones (a raised
      tatami corner, the platform family, a chabudai and cushions on it), wall splits not cassettes.
      The powder room is a house's (restroom style home: a pedestal or a vanity, no grab bars,
      dispensers or changer). Japan's 1.65 m sliding genkan doors count as a way in: every Tokyo house
      in the probe walks in.
      Not yet: bedrooms and the upper floor (need walls inside the room, item 5, and floors above);
      Japan's genkan step (needs a floor level change inside the room).
   Each one: research the real layout first (INTERIORS_GUIDE.md style, sources), the recipe, its
   services plan entries, fill and lights, a test, review sheets, then add its number to B.WALKIN.
5. **Walls inside the room (not started; waits on the user's design).** Item 4 is done everywhere it
   can be without them. What waits on them: 27 karaoke (private rooms), offices' private offices and
   conference room, a house's bedrooms, bath and closed kitchen, the salon's back room; with a floor
   level change, Japan's genkan step; with floors above, a house's upper floor. The user's own asks
   (item 1, "Later") come with it: add and delete walls by hand, interiors for custom buildings,
   cellars.
