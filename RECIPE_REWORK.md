# Recipe rework: next steps

The families are done (commit c3872d7). Each one's placement rules are in FURNITURE_GUIDE.md 6.x,
under its Placement sub-list. Now rework the room recipes in js/interiors.js against INTERIORS_GUIDE.md.
Do it in one pass, not parallel agents: it is all one file.

## To do

- **Back hall:** DONE (stage 1: hallRooms in js/interiors.js, tests/back-hall.mjs). Rooms under ~8 m
  wide keep the old layout.
- **Back hall (as planned):**
  - The restrooms, office or closet open off it, and the rear exit is at its end.
  - Size back rooms per trade (guide section 1); store rooms are smaller than now.
  - Restroom counts follow occupant load.
- **Pub kitchens:** a bar serving food gets a kitchen with a pass. `kitchen` kind `pass` has
  `meta.window`, which is not wired in yet.
- **Sports bar recipe:**
  - Screens: a row over the back bar, plus ceiling and corner mounts, plus a feature wall
    (`screen` family, 6.38).
- **Bar fixtures:**
  - Every bar gets a service well: roll `well:['right']` and leave out the stools over `meta.well`
    x0..x1.
  - Stations: 6.39.
- **Freestanding buildings:** DONE (stage 3: wayDown, utilityCorner, I.freestanding in js/interiors.js;
  tests/freestanding.mjs).
  - Freestanding: `room.freestanding`, set by I.fromBuilding from I.freestanding(b): no other
    building's footprint within 0.3 m, not a row of shops (`resolved.shops`), the front 20 m or less.
  - The back keeps its closet (the closet before a second restroom when nothing else fits), and a
    way down when one fits: a bar's cellar hatch (open or shut) or stairs (pub wood), basement stairs
    for the rest (rail or a walled box), in the trade's room: along its back wall when wide, else in a
    back corner down a side wall, the room filled beside it. Japan: none. Neither closet nor way down:
    the water heater and panel (and mop sink) on a wall of the trade's room.
  - Holes: a placed piece's `p.hole` (stairs down, an open hatch), cut from I.shell's floors and
    I.solids' floor; a shut hatch keeps the floor. engineRoom carries `holes`. The open hatch's
    collision is rings round its hole and a box per ladder tread.
  - Review: `room-sheet.mjs <trade> --free --views ...,stair` (a freestanding room; the stair view).
  - Not yet: `up` stairs and ceiling holes. Nothing cuts the city's terrain or building under a
    hole (Godot's rays meet nothing at floor level in the shaft; not yet looked at in the city).
- **Stage 4:** DONE (js/interiors.js; review views `walkin` and `signs` in furniture.html).
  - **Signs (6.37):** doorSigns: a plaque on the latch side (the high end) of each door between
    rooms, centered 0.38 m past its gap, on the face it is come to from: restroom pictograms (women,
    men; a single-user room all-gender, Japan's the pair), office, the no-entry sign on staff doors.
    US plaques are tactile (braille 1.22 m up), the rest centered 1.5 m. Hall arrows: beside the way
    into the back hall on the front room's side, pointing to it, and on the hall's back wall across
    from it, pointing to the nearest restroom. Only on bare wall (no door gap, nothing before it).
    Open / closed boards stay out (textures, later).
  - **Walk-ins:** BACK.stock off a back hall's partition (ceiling 2.85 m or more): `cooler`
    `walkin-front` (konbini, 3-10 doors, clerk door `side`) with its glass doors in the partition (a
    fixed, leafless `walk-in` gap 2.38 m high), the box standing in the stock room, `meta.box` sizing
    the gap, `meta.clerk` placing the clerk-door target; a 0.95 m aisle kept along its right side and
    behind it (`m.keep`, which utilityCorner also stays off). The front room's reach-ins in front of it
    are taken out. Too small a stock room keeps the old kitchen walk-in. Not in the old (no-hall)
    layout yet.
  - **Snack bar:** a Japanese bar (isJP) seats box seats instead of booths when the floor is wide
    enough (sofa or loveseat, back to the far wall, `table` snack `coffee` 0.32 m before the seat,
    up to two), and hangs the `liquor` keep on that wall past them (0.45 m up, top 2.4 m at most).
    Narrow Japanese bars still get booths and no keep. No izakaya recipe yet (zashiki, open kitchen).
  - **JP toilet room:** the toilet's centerline 0.42-0.45 m off one side wall, the corner basin
    (`basin: corner`, 0.3-0.35) in the other back corner (centered toilet alone when it will not fit).
  - **Laundromat:** a washer island down the middle when the room is wide enough (2.1 m aisles):
    `laundry` island `bulkhead`, front loaders back to back on its `meta.surfaces`; folding tables on
    past its end; carts (one per seven machines, up to four) parked past the middle's far end. The
    folding table rolls `coin:['no']` (the laundromat style's pin no longer drops its options).
  - **Banks:** a modern bank shortens its teller line to two or three windows and stands 2-4
    universal-banker pods in a row beside it (fronts level with the windows, 0.6 m apart, 1.0 m off
    the far wall, the bankers' side kept as staff floor). The coin counter (most banks) beside the
    lobby ATM, 1.0 m clear before it.
  - **Cleaners:** the bagger, its back to the partition clear of the door (1.0 m before it); one to
    three finishing forms (shirt, jacket, pants) standing free before the pressing line's aisle.
  - **Stage 3 leftovers fixed:** the room beside corner stairs starts 0.23 m off their guard (0.08
    in a tight room); stairs along the back wall end the side runs at that end 0.25 m short of them
    (`c.backDeep`, endOf); a cellar's kegs / CO2 that miss the back wall go down the cold side.

- **Izakaya:** DONE (RECIPES.izakaya in js/interiors.js, room use 20; family `platform` in
  js/furnish-platform.js; tests/izakaya.mjs).
  - Always Japan's (region jp, the toilet room). The open kitchen down the side wall away from the
    door: the sake shelf, worktables with the yakitori grill and the rice cooker (the hood over the
    grill when the ceiling is 2.75 m or more), the stockpot, the reach-in, the hand sink; the counter
    (`counter` ramen, lengths of 3.6 m at most) across a 0.85 m staff aisle (0.7 under 3.7 m wide),
    its stools 0.62 m apart, red and white chochin over it.
  - Schemes: `back` (the zashiki across the back), `side` (down the far wall; rarely picked, it seats
    fewer), `counter` (no zashiki), `end` (a yokocho's: the cook line along the back wall, the counter
    across the room, a drink ledge down the far wall). A front room 4.5 x 8.4 m or more always has its
    zashiki (MUST); a zashiki needs a counter of five stools before it. Its seats count 1.3 in the
    scheme score.
  - The zashiki (`platform` zashiki, h 0.30-0.45, 12 m long at most): kamachi nosing on its free
    edges, the step stone where the doma's aisle meets it, the getabako before it; chabudai tables
    (or a horigotatsu table in its pit, 45% when the room is 9.2 m deep) with zabuton either side,
    lattice screens between the tables (private rooms) when two or more fit and the ceiling allows,
    menu tags over each table. Pieces on it are `on` it at z = its height.
  - The doma's tables: four-tops (two-tops on a strip under 1.25 m) and low stools, packed down
    columns from the far wall, 0.85 m between columns and 0.8 between sets.
  - Back zone (6.5 m deep fronts and up, 15%): the cellar (an izakaya's: kegs, CO2, the kegbox), the
    toilet room. Floor sealed concrete or quarry tile; dark timber or plaster walls; menu tags and
    menu boards on bare walls (`fill.decor.make`); the ceiling's downlights (paper pendants in the
    old-town looks, ryukyu lanterns in Okinawa).
  - Review: `room-sheet.mjs izakaya --W 5 --D 10 --views straight,oblique,raking,zashiki,close`.
  - Not yet: the side scheme's doma could pack more tables; tiny rooms (4 x 4-5) seat only 2-3.

## Checks

- tests: interiors-check, room-schemes, room-fill, room-lights; furniture-check only for families
  touched.
- Then one full suite on mb-snap.
- Push main if only okinawa-coast or rj-snow fail.
- Then regenerate the Godot rooms sample: tests/rooms-sample.mjs → cookbook.bat → test.bat
  samples\rooms. Commit it locally; never push mapbuilder-godot.
