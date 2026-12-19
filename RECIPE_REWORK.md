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
- **Signs (6.37):**
  - restroom and staff signs on the latch side of each door;
  - arrows in the back hall;
  - (open / closed boards on the door glass come later, as textures).
- **Walk-ins:**
  - Add walk-in fronts to c-stores and konbini.
  - `cooler` `walkin-front` `meta.clerk`/`box` are not wired in yet.
- **Snack bar and izakaya:**
  - the keep shelf (`liquor` keep, hung at z ≈ 0.95 over the back counter);
  - coffee tables at the box seats;
  - in a JP toilet room, the toilet centerline 0.42–0.45 m off one wall and the corner basin in the
    other corner.
- **Laundromat:**
  - the washer island on a `bulkhead`, with washers on `meta.surfaces`;
  - carts.
  - Fix the `laundromat` style, which pins `coin:['yes']` so non-machine kinds fall back to defaults.
- **Banks:** banker pods and the coin counter.
- **Cleaners:** finishing forms and the bagger.

## Checks

- tests: interiors-check, room-schemes, room-fill, room-lights; furniture-check only for families
  touched.
- Then one full suite on mb-snap.
- Push main if only okinawa-coast or rj-snow fail.
- Then regenerate the Godot rooms sample: tests/rooms-sample.mjs → cookbook.bat → test.bat
  samples\rooms. Commit it locally; never push mapbuilder-godot.
