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
- **Freestanding buildings:** always a utility or janitor closet, and/or basement stairs or a cellar
  hatch (`stair` 6.36).
  - Floor and ceiling holes: nothing cuts them yet. The room shell must cut the floor at
    `meta.opening.rect`, and for `up` the ceiling.
  - `meta.wall` on sunk stairs and hatches is only the checker's exemption; interiors.js ignores it.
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
