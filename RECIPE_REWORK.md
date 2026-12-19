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

## Venue kinds

A trade's sub-kinds: `I.VENUES` in js/interiors.js (bars only for now; a cafe, diner, restaurant or
shop adds its own table the same way). Each kind has a label, the floor area it needs, and what it
implies: its bar and back-bar styles, food, the far wall's seating, the floor's sets, the drink rail,
games, its schemes, how dark it is.

- **Rolled once:** `I.venueOf(room)` from the room's seed (`F.rng(seed + 29)`), weighted by the
  room's regional look (`I.lookOfRoom`) and its area, unless the room names one (`room.venue`, an
  alias such as `cocktail`, `brewpub`, `shot-bar`, or the old `room.barStyle`). `I.plan` stores it as
  `room.venue` and `room.barStyle` (the same id). `I.venue(room)` gives the entry.
- **A pack pins a kind:** a trade `bar/beerhall`, `bar/sports`, `pub/...` in a type's `trades`
  (js/buildings.js splits it: `resolved.trade` the trade, `resolved.venue` the kind, each shop's
  too), or a type's own `venue: 'taproom'` (set on `pnw-brewpub`, the only pack change). A `pub` trade
  is a pub, a `jazz` trade a cocktail lounge. A US shop trade `bar` is now a bar (room 43).
- **What a kind must have:** `I.venueLacks(plan)` (MUST.bar): the bar and back bar, a sports bar's
  three screens, games for a kind with games, the kind's seating in a room of 50 sq m or more.

| Kind | Label | Area | Far wall | Floor | Other |
|---|---|---|---|---|---|
| dive | Dive bar | any | booths | high tables, stools | no food, pool 85%, games, darker (0.8) |
| pub | Pub | any | booths | dining four-tops and chairs | food in most big ones, service well, games |
| tavern | Tavern | any | booths | high tables by the bar, four-tops beyond | food in most big ones, games |
| sports | Sports bar | 50+, ceiling 3 m+ | booths | high tables | screens, food, games |
| lounge | Cocktail lounge | 30+ | sofa groups (sofa, low table, two club chairs) | loveseat groups | lit or cabinet back bar, padded bar, no rail, no games, club chairs on bare walls, downlights, dark (0.65) |
| beerhall | Beer hall | 90+ | none | long tables butted 3 deep, benches | tap-wall back bar, food, benches on bare walls, chandeliers |
| taproom | Taproom | 45+ | booths | single long tables, benches | tap-wall back bar, no food, games |
| snack | Snack bar | to 90 | box seats, bottle keep | high tables | karaoke set over the boxes, dark wood or black back bar of whisky and shochu, more bottle keep on bare walls, downlights |
| counter | Counter bar | to 70 | none | high tables | lit back bar, no games, bottle keep on bare walls, downlights, dark (0.75) |
| tachinomi | Standing bar (tachinomi) | to 60 | standing drink rails, paper menu tags over them | standing islands (two ledges back to back) or high tables and upturned barrels, 0.8 m aisles | standing counter as long as the room allows (two runs butted, its length weighed in the scheme's score), no stools anywhere, drink ledges with foot rails on every free wall, the drinks fridge, beer crates, tube battens with lanterns over the counter only, sealed or polished concrete |

Odds by look (weights; columns: dive, pub, tavern, sports, lounge, beerhall, taproom, snack,
counter, tachinomi):

| Look | dive | pub | tavern | sports | lounge | beerhall | taproom | snack | counter | tachinomi |
|---|---|---|---|---|---|---|---|---|---|---|
| colonial | 15 | 30 | 25 | 12 | 8 | 2 | 8 | 0 | 0 | 0 |
| nautical | 20 | 30 | 25 | 10 | 5 | 0 | 10 | 0 | 0 | 0 |
| urban | 15 | 15 | 10 | 15 | 30 | 3 | 12 | 0 | 0 | 0 |
| vintage | 25 | 20 | 25 | 12 | 8 | 5 | 5 | 0 | 0 | 0 |
| suburban | 15 | 10 | 25 | 35 | 3 | 5 | 7 | 0 | 0 | 0 |
| farm | 45 | 5 | 30 | 15 | 0 | 2 | 3 | 0 | 0 | 0 |
| gulf | 40 | 5 | 25 | 20 | 5 | 0 | 5 | 0 | 0 | 0 |
| lodge | 15 | 10 | 30 | 10 | 5 | 8 | 22 | 0 | 0 | 0 |
| southwest | 30 | 5 | 30 | 20 | 5 | 0 | 10 | 0 | 0 | 0 |
| vegas | 10 | 5 | 10 | 25 | 45 | 2 | 3 | 0 | 0 | 0 |
| socal | 15 | 10 | 10 | 20 | 25 | 2 | 18 | 0 | 0 | 0 |
| tropical | 25 | 5 | 25 | 20 | 20 | 0 | 5 | 0 | 0 | 0 |
| jp-urban | 3 | 4 | 0 | 2 | 12 | 6 | 4 | 30 | 22 | 17 |
| jp-old | 2 | 0 | 0 | 0 | 2 | 0 | 0 | 50 | 18 | 28 |
| okinawa | 12 | 0 | 0 | 0 | 2 | 0 | 3 | 45 | 18 | 20 |
| jp-snow | 3 | 0 | 0 | 0 | 2 | 3 | 0 | 52 | 20 | 20 |
| onsen | 0 | 0 | 0 | 0 | 3 | 0 | 0 | 55 | 25 | 17 |

(Okinawa's dives are the base towns' bars; jp-urban's lounges the hotel and Ginza bars, its beer
halls the 1930s-style halls; jp-snow's beer halls Sapporo's.) Kinds outside a room's area range drop
out and the rest share the odds. The small Japanese kinds stay apart from the izakaya trade (room
20): no cook line, no zashiki.

Light and floors, by kind: one family for the general light (the look's, or the kind's: downlights in
a lounge, a counter bar and a snack bar, tube battens in a tachinomi, chandeliers in a beer hall) and
one accent, the pendants over the bar (brass or black, never a green billiard shade: that hangs only
over a pool table; paper lanterns under the Japanese looks unless the kind names its pendants).
Sconces come last in a bar, only on a run of wall the decor left bare. Floors: dark walnut wood,
black-and-white checker or sealed concrete in a dive, walnut or oak in a pub, walnut, parquet or
checker in a tavern, walnut or cherry in a lounge, oak or walnut in a beer hall, concrete or wood in a
taproom, concrete in a tachinomi; no bright quarry tile in any bar (the izakaya: sealed concrete, the
buff quarry or walnut).

- Test: tests/venues.mjs. Review: `room-sheet.mjs bar --venue beerhall --W 12 --D 16 --views
  straight,oblique,raking,close --tag rev` (`--region jp` for the Japanese kinds).
- Not yet: no label shown to people anywhere (there is no building info panel that names a trade;
  `MB.interiorsLive.current()` returns `venue` and `label`); a beer hall stage (the `platform`
  family could carry one); a taproom's brewhouse glass (no tank piece); a diner's kinds.

## Restaurant kinds

One recipe, `RECIPES.restaurant`, for every sit-down and counter restaurant but the diner (11). Its
kinds are `I.VENUES.restaurant` (family, pizzeria, steakhouse, seafood, mexican, bistro, shokudo,
sushi), rolled per look by `VENUE_ODDS.restaurant`; room codes pin some (`I.CODE_VENUE`: 12 pizzeria,
44 mexican, 46 seafood, 21 shokudo; 7 rolls), and a trade's kind beats the code.

- **Shell:** the kitchen behind a pass on the partition (`BACK_SHARE` 0.36, 0.28 for the counter
  kinds in the US), the restroom hall at the other end; with no back zone the line stands open across
  the back and a corner restroom (US 1.6 x 1.9, Japan's small toilet room, often none in Japan).
- **Per kind:** `back` (pass, order counter, shokudo counter), `side` (booths, bar, raw bar, sushi
  counter), `far` and `front` seating, the floor's sets (four, four-wood, cloth, two, high, rect),
  then each kind's wall piece (meat case, drink bar, salsa bar, server station) placed explicitly,
  the grid of sets, then any gap filled with sets and turned two-tops while the room stays walkable.
- **Schemes:** a taqueria's counter or booths is rolled by seed (`seed + 31`), not scored; the
  other only when the rolled one does not fit. Okinawa's taco rice is always a counter.
- Test: tests/restaurants.mjs. Review: `room-sheet.mjs restaurant --venue sushi --W 10 --D 15 --views
  straight,oblique,raking,close` (`--region jp`).
- Not yet: small rooms (under 60 sq m) seat thinly next to a raw bar or a cloth floor; the gap fill can
  leave sets off the grid's rhythm.

### Cafe kinds

`I.VENUES.cafe`, the same machinery as the bars: rolled once from the room's seed, weighted by the
look and the area; a trade `cafe/kissaten` or a type's `venue: 'espresso'` (set on
`pnw-espresso-stand`) pins one; room 10 (coffee and donuts) is now the cafe recipe pinned to `donuts`,
and a Japanese `icecream` trade shop is the `icecream` parlor. What a kind must have
(`I.venueLacks`, MUST.cafe): its counter (an ice cream parlor's dipping cabinet), the register, and
the kind's piece: the espresso machine, donut racks, bread, cake stands, siphons and counter stools,
a chain's condiment station (50 sq m and more).

| Kind | Label | Area | Layout | Light, floor, walls | Seat |
|---|---|---|---|---|---|
| coffee | Coffee shop | any | order counter with pastry case, wall bench with two-tops, armchairs | the look's pendants plus brass or black accents | 3.8 sq m |
| espresso | Espresso bar | any | machine on the front counter facing guests, long bar, window ledge, communal table, 3 tables at most | track light, concrete, white | 5.4 |
| donuts | Coffee and donuts | any | short back line, donut racks behind, case counter, fast-food two-tops, coolers | troffers (battens in Japan), quarry, vinyl or checker, no accent | 4.6 |
| bakery | Bakery cafe | any | case counter, bread shelves and racks behind, a stepped bread table mid-floor, 3 tables at most, cake stand | schoolhouse, dome or drum pendants (paper in old Japan), hex, tile or wood, warm white | 7.5 |
| tearoom | Tea room | any | clothed tables, mismatched chairs, cake stands on every other table and the counter, wall bench | chandeliers and sconces, no accent | 4.6 |
| kissaten | Kissaten | to 100 | dark wood counter with a siphon row and stools, velvet booths on the far wall, two-tops | small bell/tin/dome pendants plus brass domes, dark walls, dimmed (0.75) | 3.8 |
| chain | Chain cafe | 40+ | counter run up to 5 m (two counters butted), condiment station, bench, armchairs, communal table | downlights, wood, concrete or tile | 3.8 |
| icecream | Ice cream parlor | any | dipping cabinet in the run, soft-serve (US) or shave-ice machine behind, 5 small tables at most, freezer | globe or schoolhouse pendants (ceiling fans on the Gulf, the tropics, Okinawa), checker, terrazzo, vinyl or penny tile, pastels, no accent | 5.8 |

Odds by look (weights):

| Look | coffee | espresso | donuts | bakery | tearoom | kissaten | chain | icecream |
|---|---|---|---|---|---|---|---|---|
| colonial | 30 | 8 | 15 | 15 | 15 | 0 | 10 | 7 |
| nautical | 30 | 5 | 18 | 8 | 8 | 0 | 8 | 23 |
| urban | 25 | 30 | 5 | 10 | 3 | 0 | 22 | 5 |
| vintage | 30 | 8 | 10 | 22 | 12 | 0 | 10 | 8 |
| suburban | 25 | 5 | 22 | 8 | 3 | 0 | 30 | 7 |
| farm | 40 | 2 | 25 | 15 | 5 | 0 | 8 | 5 |
| gulf | 30 | 3 | 15 | 8 | 14 | 0 | 12 | 18 |
| lodge | 35 | 28 | 8 | 10 | 4 | 0 | 10 | 5 |
| southwest | 40 | 10 | 12 | 10 | 5 | 0 | 15 | 8 |
| vegas | 25 | 15 | 8 | 5 | 2 | 0 | 38 | 7 |
| socal | 25 | 32 | 8 | 8 | 2 | 0 | 15 | 10 |
| tropical | 30 | 8 | 8 | 8 | 5 | 0 | 10 | 31 |
| jp-urban | 15 | 20 | 3 | 15 | 3 | 14 | 25 | 5 |
| jp-old | 10 | 5 | 2 | 15 | 3 | 55 | 5 | 5 |
| okinawa | 15 | 10 | 3 | 10 | 2 | 10 | 15 | 35 |
| jp-snow | 15 | 8 | 3 | 18 | 4 | 40 | 7 | 5 |
| onsen | 8 | 5 | 2 | 15 | 5 | 55 | 3 | 7 |

New pieces: equipment `siphon` (a row of 2-5 siphons on a tray), coolers `dipping` (2-4 units, curved
glass over tubs), dressing `cakestand` (tiered or a glass dome); shelving goods `bread` (loaves).
- Test: tests/cafes.mjs. Review: `room-sheet.mjs cafe --venue kissaten --region jp --W 6 --D 10
  --views straight,oblique,raking,close --tag rev`; `furniture.html?venue=` names the kind too.

## Checks

- tests: interiors-check, room-schemes, room-fill, room-lights; furniture-check only for families
  touched.
- Then one full suite on mb-snap.
- Push main if only okinawa-coast or rj-snow fail.
- Then regenerate the Godot rooms sample: tests/rooms-sample.mjs → cookbook.bat → test.bat
  samples\rooms. Commit it locally; never push mapbuilder-godot.
