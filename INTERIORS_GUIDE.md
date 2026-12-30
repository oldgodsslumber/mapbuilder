# Interiors guide: how real venues are laid out

**Read this before changing any room recipe in js/interiors.js**, the way REGION_PACK_GUIDE.md is read
before a regional pack.

- The rules come from a research pass on 2026-12-18 covering design guides, equipment makers, the US
  model codes (IBC/IPC, ADA 2010), the FDA Food Code as adopted by the states, and Japanese
  prefectural food-sanitation checklists.
- Sources and raw numbers: [research/interiors-notes.md](research/interiors-notes.md).
- If a trade or room isn't covered here, research it and add it here first. Don't wing it.

Two kinds of rule appear below:

- **Code**: the law in most places. Recipes must never break these.
- **Practice**: what real venues usually do. Recipes follow these by default and vary within them.

## 1. Rules for every venue

### 1.1 Front and back

| Trade | Back of house | What the back is |
|---|---|---|
| Bar, drinks only | 10–20% | Keg cooler, stock closet, office nook, janitor closet |
| Pub / bar & grill (serves food) | 25–30% | Kitchen 12–20%, plus the bar's closets |
| Full-service restaurant, diner | 30–40% | Kitchen with dish and prep, dry store, walk-in in bigger ones |
| Cafe | 15–30% | Small prep and dish, storage 5–10% (30% if it bakes) |
| Convenience store (US) | 10–15% + walk-in | Walk-in behind the cooler wall, office/cash, utility, restroom hall |
| Konbini | 20–35% | Walk-in behind the drink wall, small office (safe, CCTV), stock corridor |
| Bank branch | about 40% | Several rooms: vault, cash/work room, break room, IT, staff restroom |
| Dry cleaner (plant) | 75–85% | The plant: machine, presses, conveyor, bagging. A drop store has almost none |
| Laundromat | 5–10% | Utility room, service chase behind the dryers, restroom |

**Practice**
- Empty floor in a back room is a corridor, nothing more. Everything else is shelving, a walk-in,
  equipment, or a small room.
- A back room as big as the front room and empty is wrong.

### 1.2 The back hall (practice; the parts marked code are code)

1. **Layout.** In a small venue the restrooms open off a **short back hall** entered from the customer
   floor. The office, storage or janitor closet also opens off it, and the **rear exit is at its end**.
2. **Route (code).** The way from the floor to a public toilet never passes through a kitchen, a
   storage room or a closet.
3. **No toilet into food prep (code).** No toilet room opens into a room where food is prepared.
   (Japan: no toilet door straight into the work area.)
4. **Kitchen door.** The kitchen has its own door from the floor, usually at the bar end or the
   counter end, next to the dish drop. It's separate from the hall, or opens off the hall past the
   restroom doors.
5. **Hall width.** 0.9 m under 50 occupants, 1.1–1.2 m at 50 and up.
   - A dead end is at most 6 m long (code).

### 1.3 Restrooms

**Occupant load (code, IBC):**
- tables and chairs: 1.4 m² each;
- standing at a bar: 0.46 m²;
- shop floor: 5.6 m²;
- kitchen: 18.6 m²;
- storage: 28 m².

**How many (code, IPC):**
- **Separate men's and women's rooms aren't needed** at 15 or fewer occupants (staff included). Shops
  are exempt to 100 and offices to 25.
- Bars: one water closet per 40 per sex.
- Restaurants: one per 75 per sex.
- Shops: one per 500.
- Single-user rooms are all-gender and count toward the totals.
- So:
  - a small cafe or bar has one room;
  - a 50-person bar has two single-user rooms (or a men's and a women's);
  - two rooms per sex only past about 80 per sex.

**A busy place's rooms (`BACK.restrooms`, js/interiors.js):** at 100 people or more (by the dining or
hall floor above), where the back zone is at least 3 m deep past the hall and the trade's room keeps 39% (45% in a building of its own)
of the width (a kitchen 7 m), and in every big box store: a women's and a men's room 2.5–3.4 m wide. A row of 0.92 m
stalls on the back wall, a 1.54 m one with grab bars at the end; the men's has urinals (0.78 m each) in
place of the others; one to three basins under a long mirror on the door's wall. One partition, toilet,
vanity and floor through the pair. Everywhere smaller keeps its single rooms.

**Who has none:**
- **Code:** a takeout or pickup counter with 28 m² or less of public floor and no seats needs no public
  toilet, only a staff one in the back (reached through staff space).
- **Health codes:** **any seating means a customer toilet** (US).
- **Practice:**
  - banks and dry cleaners: staff only;
  - laundromats: usually one;
  - US convenience stores: usually one.

**Sizes:**

| Room | Size |
|---|---|
| US single-user (ADA), door swinging out | 2.13 × 1.52 m minimum |
| US single-user (ADA), door swinging in | 2.13 × 1.98 m minimum |
| US single-user, as usually built | 1.8–2.1 × 2.1–2.4 m |
| A pair of single-user rooms off a hall | about 4.3 × 2.4 m |
| Small multi-user room (accessible stall + stall + lavatory) | about 2.4–3.0 × 3.0 m |
| Japan toilet room, minimum | 0.9 × 1.2 m |
| Japan toilet room, ideal | 1.2 × 1.5 m |

- **As built (the user's choice, 2026-12-18):** US rooms are 1.7 × 2.2 m (`REST_W/D`) or, where
  space is tight, 1.6 × 1.9 m (`WC_W/D`), a little under the ADA door-out minimum above; Japan's are
  1.05 × 1.45 m. The user found code-size rooms too big for the game; don't grow them back.

- A Japanese toilet room has a door of 0.75–0.8 m and **its own small hand basin inside**: the basin on
  top of the tank doesn't count (prefectural code).

**Fixtures (code, ADA):**
- water closet centerline 0.41–0.46 m from the side wall, clear floor 1.52 × 1.42 m;
- lavatory approach 0.76 × 1.22 m, rim no higher than 0.865 m, never inside the water closet's clear
  floor;
- the door swings out, or swings in over a 0.76 × 1.22 m clear space beyond its arc;
- urinals only in a multi-user men's room;
- self-closing doors (food codes).

**Japan:**
- No rule requires a customer toilet. Small shops have one unisex toilet shared with staff, or none.
- In a multi-tenant building the floor may have a shared pair by the stair core.

### 1.4 Building services

**Practice; the user's note.**
- **A freestanding building always has a utility closet**: water heater, electrical panel (0.9 m clear
  before it), mop sink. It often has **stairs down to a basement** (a pub's cellar, a store's stock).
- A unit in a row or strip shares services. It still keeps a janitor closet (code: one service sink
  per venue, except a shop or office of 15 or fewer).

**As built (the cellar):**
- A freestanding US building's back room tries stairs down (a basement flight, walled or railed),
  then an open floor hatch with a ship's ladder (a bar the hatch first). The way down leads into a
  **real, walkable cellar** under the back of the building (interiors.js cellarOf): a sealed concrete
  floor at the flight's foot, painted block walls, a low ceiling, a batten light, and wall runs of
  racks by trade (a bar's kegs first, then bottles and crates; a kitchen's cans, sacks and boxes;
  everyone else's boxes and crates), kept off the run, the landing at its foot and a 0.8 m front
  strip.
- **No way down:** Japan, any unit in a row, and buildings on a slab (room.slab): modern fast food,
  donut and drive-through pads, convenience stores, gas stations, strips, plazas, big boxes, malls,
  car lots, pharmacies. Those get the utility corner instead.
- In the live city the cellar's rect cuts the building and the ground over it (V3.setCuts,
  V3.setPits) and the walker's ground follows the stairs and the cellar floor (walk.setRoom pits).

**Janitor closet:** about 1.2 × 1.5 m. It holds a 0.6 × 0.6 m mop basin, a mop rack and a chemical
shelf, often with the water heater.

**Storage:**
- wire shelving 0.45–0.6 m deep on the long walls, with a 0.9 m aisle between;
- food 15 cm or more off the floor;
- chemicals below and away from food;
- no food storage in a toilet or mechanical room.

### 1.5 Exits

**Code:**
- One exit is enough up to 49 occupants. At 50 or more there are two, at least half the room's
  diagonal apart (a third when sprinklered).
- **The second exit is never through a kitchen or storage room.** It's a rear door at the end of the
  back hall, or a second street door. (Shops may exit through a stockroom.)
- Exit signs go up where two exits are required.

**Practice:** the kitchen's own delivery door is extra.

### 1.6 Seating density (practice)

| Venue | Floor per seat |
|---|---|
| Pub, dive | 1.1–1.3 m² |
| Full-service dining | 1.1–1.4 m² |
| Cafe seating area | 1.2–1.5 m² (whole cafe 2–2.5 m²) |
| Counter service | 1.7–1.9 m² |
| Sports bar | about 1.7 m² |
| Lounge, hotel bar | 1.6–1.9 m² |
| Japan, ordinary | 1.5–2 seats per tsubo (1.65–2.2 m² per seat) |
| Japan, cheap | 2.5 seats per tsubo (about 1.3 m² per seat) |

**Furniture spacing:**

| Item | Size |
|---|---|
| Two-top | 0.6 × 0.6 m |
| Four-top | 0.76 × 1.22 m |
| Between occupied chairs | 0.46–0.5 m |
| Between square tables | 1.07–1.52 m |
| Accessible route | 0.91 m |
| Booth | 0.61 m per person, 1.09 m deep; facing pair with a 0.76 m table at 1.83 m on center |
| Stools | 0.65 m on center |
| Behind stools, quiet wall | 1.12 m |
| Behind stools, main path | 1.22–1.52 m |
| Party mix | 40–50% pairs: two-tops that join into fours, against walls and windows |

### 1.7 Rolled with the building (how the app keeps it)

- **What a place is gets decided once, in 2D, when the building is generated** (js/buildings.js
  `B.rollInterior`, kept as `b.interior`: `{use, recipe, venue, back, key}`). The venue kind's data
  and roll (`VENUES`, their odds by look, `venueOf`, the looks, `RECIPE_BY_USE`) live in
  js/interior-kinds.js, loaded with the editor; js/interiors.js uses the same objects (`I.VENUES`...).
- **The back door is part of that roll:** js/yard.js `storeRoll` puts a steel door on the longest
  back wall near one end (`back: {i, d}`), drawn by the 3D view at any distance (its windows give way).
  The room takes it: `I.fromBuilding` finds it and sets `room.backAt`, and the back zone's exit goes
  there. A hall layout keeps the rear exit at the leg's end (1.5): when the door is not at the leg,
  the leg moves to the side wall nearer the door, widened to reach it, the restrooms going to that end
  (`plan.room.backPin` `'moved'`; `'at'` when it was already there). The old layout moves its
  restrooms to the other end; a bank puts its vault on the far side and the staff restroom beside it.
  When nothing works the layout keeps its own spot and the door is locked (`'own'`, rare).
- **Kept until the building changes what it is:** a new seed (Randomize), another type or design, or
  another room behind the glass rolls again; an outline redrawn rolls only the door again when its wall
  is gone. The furniture's layout is not kept: it follows the code, so improvements reach old maps.
- Only the building's own door opens out (js/interiors-live.js). A room short of the back wall (a
  building deeper than the 18 m room) or with no back zone has no exit there; the door outside stays
  shut. A map saved before rolls were kept is rolled on opening, the same way, and keeps it once saved.

### 1.7a Rows of small businesses: one door, one room (the user's rule)

- **Businesses side by side are the norm, not the exception**: New England main streets, New York
  avenues, Tokyo shotengai, New Orleans storefront rows, strip centers. Two or three small shops
  behind one facade, each with its own door, is everywhere.
- **Inside matches outside: one shop door, one room.** A building with `resolved.shops` (more than
  one) has one room per shop. The room spans only that shop's bay of the front (view3d `shopBays`:
  equal shares with a 0.34 m pilaster between them), and its kind comes from that shop's own trade
  (`B.roomUser(...).shop(k, trade)` and `shop.venue`). Its seed is `b.id + '#' + k`.
  (js/interiors.js `I.shopDoors`, and `I.fromBuilding`'s `unit`.) The building's single roll
  (`b.interior`) is no unit's.
- **The walker gets the room of the door they're nearest** (js/interiors-live.js `unitAt`). Walking
  outside to a neighbor's door, clearly nearer, builds that shop's room instead. Never while you
  stand inside.
- **A middle unit has party walls.** Only an end unit takes the building's side windows. A shop
  window that runs into the pilaster is clamped to the room's span instead of dropped, so every unit
  keeps its storefront glass.
- **Each unit's back door is its own** (js/yard.js `rowDoors`: one per shop, in its own span).
- Not yet: the interior designer's edits on a row (they're kept on the building, not per unit).

### 1.7b Doors (the user's rules)

- **Only sliding doors open by themselves.** A swing front door waits for E like any other door, and
  its prompt says so.
- **E near a door opens the door.** It never puts the scooter down there (js/walk.js asks
  `IL.doorNear` first).
- **A doorway shows floor, never ground.** The front door gets a threshold across the wall's
  thickness (from the facade to the room's floor); the back door its sill and steps.
- **What's on a door is attached to it.** A vault door's handle is a boss, a hub and four spokes
  with knobs, every part touching the slab, so it swings with the door and never reads as loose
  bits in the air.
- **A facade feature that covers the front covers the glass too.** A fast-food entry tower's
  ground floor is solid, so the storefront glass gives way to its span (view3d `towerKeep` in the
  ground floor's keep-out list). The room reads the same window list, so the inside has no window
  there either.

### 1.7c No wasted floor (the user's rule)

- **Empty floor that feels weird is a defect, in any room of any venue.** A real place uses its
  floor. What stays open is circulation (aisles, the way to each door, queue space where there's a
  queue), code clearances (before a panel, an exit, an accessible route) and the open floor a venue
  is for (a dance floor, a gym's mats). Everything else gets fixtures, seating, displays or storage.
- Measured, not eyeballed: the audit lays out every recipe and kind at real sizes and reports the
  largest empty square of floor in each room. A patch bigger than the venue's own allowance is a bug
  to fix in that layout.
- **Size first.** Before filling a room, check the building is the real size for its business
  (REGION_PACK_GUIDE.md 5a, its size table). A room too big for its business can't be filled
  honestly. Shrink the type to its real sourced size (never below it), or split it into storefronts.
- **Big rooms are partitioned the way real ones are.** More staff means private offices (a bank's
  bankers), not more open desks spread across the hall.
- **As built (interiors.js `fillOpen`, after the walls are filled):** the largest open patch of a
  front room, past the floor kept for doors, counters' customers (1.6 m) and the staff, takes
  another of the room's own islands, copied as it stands or turned a quarter: a table with its
  chairs, a gondola run (shortened a bay at a time when the patch is short), a rack, a check desk, a
  lobby's seating group. Never a lone chair. At most as many copies as the room already has of
  that island (one of a one-off). Every copy keeps 0.9 m clear round it and every target reached
  from the front door, or it is taken back. A salon with no island of its own gets a product
  table; a stock room a back-to-back rack pair down its middle. tests/room-fill.mjs holds front
  rooms to a 3.8 m open square (a building lobby 4.8, a salon's working floor 4.2) and stock rooms
  to 3 m.

### 1.7d Uniform fixtures, varied contents (the user's rule, 2026-12-21)

- **One venue, one model of each fixture.** A store's gondolas, its racks, its checkstands, a
  bank's teller stations, a bar's stools: each is one rolled model, repeated. A real place buys its
  fixtures as a set. Two kinds of teller station in one bank reads as a mistake, not variety.
  Known defect: banks currently mix teller station types (fix pending).
- **What is on the fixtures varies, every instance.** The same rack holds its goods in a different
  order bay by bay; the same gondola faces different products aisle by aisle. A family that carries
  goods takes them from a stock seed separate from the fixture (FURNITURE_GUIDE.md 3, "Stock"); a
  recipe rolls the fixture once and changes only the stock seed per instance. Identical contents
  repeated down an aisle look fake.
- This is the modularity rule: build one good object, reuse it, vary its contents. It also keeps
  the object budget down.

### 1.7e Same kind, different place (the user's note, 2026-12-21)

- **Two venues of one kind must not look like copies.** Bars and restaurants have drifted into the
  same layout over and over, with no personality. A shared layout kit (BIGBOX_PLAN.md "Next") makes
  this worse unless variation is part of the kit.
- Each venue rolls once, from its seed, the things that give it character: which zone goes on
  which wall, the department order, the mirror, the fixture style and palette (uniform within the
  venue, 1.7d), the accent and floor, and one or two signature pieces. Hold every kind to it: lay
  out several of one kind side by side and check they read as different places.

### 1.7f Measure what was rolled (2026-12-21)

- **Place pieces by their rolled footprint, never by the size asked for.** A roll can come out
  larger than requested (a cooler run of n units plus its ends; a range clamped to its family's
  dims). Every run is checked against its slot from `L.fp` of the actual spec, shortened a unit at
  a time until it fits, or dropped.
- **Runs stop short of what they must not block:** doors (the back-room double doors, the restrooms'
  doors), corners where two runs meet, and the aisles that reach them. Two big-box bugs were this:
  a dairy run overran its slot into the double doors, and lumber racks ran into the corner and
  shut off the restrooms.

### 1.7g Big rooms: paint and light by scale (2026-12-21)

- In a tall room (a big box, 6-8 m to the deck) the lights hang high and the walls below them get
  little light. Mid-value colors that work in a shop read nearly black there. Big rooms take lighter
  wall and accent palettes, light ceilings and decks (a big box's deck is painted white), and
  cool-white light where the trade uses it (a supermarket). Pick palettes by the room's size.

### 1.7h Furniture groupings are sets (2026-12-21)

- A sofa with its coffee table and lamp, a bed with its nightstands: arranged by hand in a big
  box's showroom, they are exactly the groupings homes will need. Build them once as reusable sets
  (js/furnish-sets.js) and use them in both places.

### 1.7i Priority: what a place cannot do without (the user's rule, 2026-12-22)

Every kind has a list in four tiers (`I.TIERS`, js/interior-kinds.js):

1. **Must:** it isn't that place without it, at any size. A bookshop: a checkout, however small, and
   a shelf of books. A bar: a bar, of any kind and shape. A realtor: a desk, its agent's chair and a
   client's chair.
2. **Expected:** most have it once there is room (`from` sq m of front room, `wide` m across, `deep` m back). A bar's tables; a
   realtor's front desk and somewhere to wait.
3. **Roomy:** only in a place big enough, and still by the roll. A realtor's private office, the
   closing room, a second office.
4. **Flavor:** by the odds, wherever there is space.

How a recipe uses it:

- **Reserve the space from the top down.** The extras get what the musts leave. (Rooms first, desks
  after, left a realtor with two private offices and one desk.)
- **Shrink before dropping.** A sofa set, then a sofa and its table, then a loveseat, then chairs.
- **A must fixes the role, not the shape.** The bar can be straight, an L or an island.
- **Fitting doesn't mean having.** Two big offices still differ: one has a closing room, one doesn't.
- **Left-over space goes back up the list:** more desks, more shelves, not empty floor (1.7c).
- **If the musts don't fit, it's the wrong tenant:** the trade should be rolled again. (Not in code
  yet: `minArea` is all that keeps a kind out of a small room.)

`I.tierLacks(plan)` names what a room is missing; tests/priority.mjs builds every listed kind from
tiny to large (`--wide` for every size). Listed: every office, shop, salon, civic room, hall and
gaming hall, the counter shop, the cleaners and the laundromat. Bars, cafes, restaurants and izakaya have checks of their own
(`I.venueLacks`, `I.restaurantLacks`). Not listed yet: banks, diners, konbini, big boxes, homes.

### 1.8 Building services in the room and outside (researched; js/interiors.js `services`)

**One plan for both sides.** js/interior-kinds.js `K.servicesPlan(room)` decides once, from the room's
seed, what serves the room: the air system and its units, the hoods, the walk-in, the water heater's
fuel, the electrical service's wall, sprinklers or not. `K.servicesOf(b)` runs it for a building from
its kept roll (`b.interior`) and the room box (`K.roomBox`, the same W/D/H `B.rollInterior` uses).
The room is laid out by it (`I.fromBuilding` carries it in as `room.services`), and the 3D view draws
the roof and walls from it (js/view3d.js `svcRoof`, `svcWalls`), so the outside matches the inside.

**Air.**
- US: packaged rooftop units, ducted. One per 110 m² or so, up to four, spread across the front room.
  Each has a return grille right under it and supply diffusers round it.
  - The diffuser kind:
    - a 2×2 lay-in 4-way diffuser (the usual);
    - a linear slot in a dressy room (a bank, a steakhouse, a lounge, a bistro);
    - a round diffuser in an old look;
    - an exposed spiral duct with drops in a tall bar or cafe.
  - A pitched roof has split condensers on pads instead.
  - A thermostat in the front room, its top 1.2–1.37 m up (ADA reach).
- Japan: ductless.
  - Ceiling 4-way cassettes, about one per 35 m².
  - Wall splits in an old shop, a low or small room, or 1 in 5 by chance.
  - Each unit has its own outdoor condenser on the back or side wall, on the ground or a bracket,
    with its line set up the wall in a cover. A wall controller sits in the front room.
- Restrooms have an exhaust fan.

**Kitchen.**
- The hood stands 2.2 m in from the kitchen's end: the side away from the front door, past the
  delivery door. The roof's upblast exhaust fan sits on a curb straight over it, with the make-up air
  unit beside the fan.
- Japan's hoods vent through the wall, so there is no roof fan. The vent is on the wall at the hood
  (within 0.2 m along it). Where the wall can't take it (a party wall, a window, a front wall, a hood
  away from the walls), a slim galvanized grease duct rises straight up through the roof over the
  hood, its outlet 1.0 m over the roof's surface there (a grease duct's 40 in, IMC 506.3.13.1, not a
  chimney's 2 ft over the ridge), under a rain cap (an upblast fan on a US one). On a setback the
  duct stands on the terrace over the hood.
- An izakaya's hood is the plan's (`K.izakayaLine`): over the grill on the cook's side wall, 3.13 m
  in (less in a short room), the grill's worktable centered under it, the sake shelf before it. A
  room under 3.2 m wide is the 'end' scheme's, its cook line and hood across the back wall.
- A big kitchen's walk-in has its condensing unit on the roof, or on a pad when the roof is pitched.
- A gas water heater (any kitchen or laundry in the US) has a flue cap on the roof. Japan's gas
  heater hangs outside on the back wall.

**Electrical.**
- The meter and a fused disconnect sit on the back wall near the back door, with conduit up to the
  roof.
- Inside, the panel bank (`panelbank`: a panelboard, sub-panels, the gutter, conduits to the
  ceiling) goes on a back-of-house wall near that service. A utility closet's panel counts.
- The panel needs a clear space before it [R3]: 0.9 m deep, 0.76 m wide, 2.0 m high, reached from
  the door. The water heater goes beside it, never in a closet that it would block.

**Fire and life safety.**
- **Sprinklers (US):**
  - Sprinklered at 465 m² or 100 people; below that, by odds (70%, 45% in an old building).
  - Pendent heads on a grid [R1][R2]:
    - 4.2 m apart (light hazard allows 4.6 m and 20.9 m² a head, at most 2.3 m from a wall and at
      least 0.1 m);
    - 3.4 m in a kitchen (ordinary hazard).
  - Concealed heads in a dressy room; brass in an old one.
  - A fire department connection sits on the front wall beside the door.
- **Detectors:**
  - Smoke detectors 9 m apart (30 ft nominal, NFPA 72); heat detectors in a kitchen [R4][R5].
  - None in a restroom or closet.
- **Emergency lights:** US twin-head wall units by each exit and one more for every 80 m²; Japan has
  round ceiling units.
- **Fire alarm (US, sprinklered or 140 m² and up):**
  - a pull station within 1.5 m of each exit, its handle 1.1–1.2 m up;
  - a horn/strobe 2.0 m up for every 100 m², and one in the kitchen.
- **Extinguishers:**
  - class A within 23 m of travel (75 ft), one by each exit, its top under 1.5 m [R7][R8];
  - a class K within 9 m (30 ft) of the cooking, by the hood [R9].
- **Japan** [R6]:
  - extinguishers in a restaurant from 150 m²;
  - an automatic fire alarm from 300 m²;
  - sprinklers only in far bigger buildings (6,000 m² for restaurants), so a small shop has none.

**Placement:**
- A ceiling piece sits flush at the ceiling height H.
- It stays 0.1 m in from the walls and clear of anything that reaches within 0.45 m of the ceiling
  under it: lights, hoods, a walk-in's top, signs. It is nudged up to 1.2 m from its spot.
- A wall piece stays clear of the glass, doors and their swings, and other pieces.
- The decorative wall air conditioners (wallkit `ac`) are taken out: the plan's units stand for them.

**Sources:**
- [R1] Sprinkler spacing and protection area, light and ordinary hazard: Engineering ToolBox, "Fire sprinklers, protection area" (engineeringtoolbox.com/fire-sprinkler-protection-area-d_1180.html).
- [R2] Distance from walls and obstructions: QRFS, "225 distance rules, part 2" (blog.qrfs.com).
- [R3] NEC 110.26 working space: IAEI Magazine, "Working space requirements for electrical panelboards" (July-August 2020); EC&M, "Electrical panel working space rules".
- [R4] Smoke detector spacing (30 ft nominal, 0.7 x spacing radius, half to walls): Electrical Contractor, "Good judgment and good practice: examining the smoke detector spacing guidelines".
- [R5] Commercial smoke detector requirements, NFPA 72: Safe and Sound, "Commercial smoke detector requirements".
- [R6] Japan's fire equipment thresholds by use and floor area: FDMA press release 270115 (fdma.go.jp).
- [R7] Extinguisher placement and travel distance: OSHA eTool, "Portable extinguishers: placement".
- [R8] Extinguisher mounting height: Cal. Code Regs. tit. 19, § 573.
- [R9] Class K extinguishers within 30 ft of cooking: Amerex, "What is a class K fire".

### 1.9 Drive-throughs (researched; plan: DRIVE_THRU_PLAN.md)

- **One plan, both sides.** A lane outside means a window unit inside, at the same wall and place,
  and the reverse: a blank wall inside a drive-through window is a defect.
- **Food.** The lane is a sequence: menu board and order point, then the pay window, then the
  pickup window. Separating pay from pickup is the usual cure for the bottleneck. A window near the
  building's end leaves more room between ordering, paying and collecting. Windows sit about
  32–36 inches (0.8–0.9 m) up on the outside. Inside, a drive-through station at each window: the
  POS, the headset rack, a pass-out shelf. [D3][D4]
- **Bank.** Drive-ups grew from one lane beside the building to several lanes served by pneumatic
  tube carriers. The tubes run overhead, under the canopy in a sealed housing, or underground. Each
  remote lane has a customer terminal on an island; inside, a teller terminal per tube. Outside wall
  space has gone more to ATMs than to teller windows, so a drive-up ATM often takes a lane. [D1]
- **Pharmacy.** A pickup window with a drawer, at the dispensary. The window must suit the driver
  and so often sits awkwardly for staff: pharmacists blame it for delays. A consultation window
  stays apart from drop-off. [D2]
- **The lot.** Lanes 10–12 ft (3.0–3.7 m) wide, by local rule; a bypass lane, at least 12 ft
  (3.7 m), lets a driver leave the queue. Stacking is measured back from the last window. [D2][D4]
  - [D1] Schmitz, "Banking Advancements" (2022): prarch.com/wp-content/uploads/2022/06/Banking-Advancements-Paper_2022_Ryan-Schmitz.pdf; US patent 4455112 (overhead tube enclosure under the canopy)
  - [D2] Henrico County, "Traffic Policies: Drive-Thru Lanes": henrico.gov/assets/Traffic-Policies-Drive-Thru-Lanes.pdf; Ohio State University on pharmacy drive-through windows: news.osu.edu/pharmacists-believe-drive-through-windows-contribute-to-delays-errors/; Bizfluent, "How to Design a Pharmacy"
  - [D3] Toast, "Drive-thru design ideas": pos.toasttab.com/blog/on-the-line/drive-thru-design-ideas
  - [D4] TouchBistro, "11 Drive-Thru Design Ideas"; LoopNet, "Modular Drive-Thrus: Costs and Configurations"

## 2. Bars

- **The bar**
  - **Form (practice):** a straight bar along a long wall, the back bar against that wall, or an L. An
    island only in a big room (bartenders don't like guests behind them).
  - **Dimensions:**

    | Part | Size |
    |---|---|
    | Top | 0.46–0.61 m deep, 1.07 m high |
    | Underbar | 0.61–0.71 m |
    | Bartender aisle | 0.9 m (1.0–1.1 m when busy) |
    | Back bar | 0.6–0.66 m deep, counter 0.91–1.07 m, liquor shelves to 1.5–1.75 m |
    | Back-bar coolers | 1–4 doors (0.91 / 1.52 / 2.13 / 2.74 m) in its base |

  - **Liquor is always on show:** tiered bottle shelves on the back bar, often lit or mirrored. A tap
    wall still has a liquor shelf.
  - **Taps:**
    - a tower on the bar, with a keg box under it;
    - or a remote draw from a keg cooler that **shares a wall with the back bar or tap wall**.
  - **Underbar:** a station is an ice bin with a speed rail on its face, glassware on the bartender's
    left, a hand sink by the POS, a glass washer (0.6 m) and a 3-compartment bar sink (1.5 m).
  - **Service well:** at the bar end nearest the kitchen or back door, 0.9–1.2 m with no stools. A
    rail gap, a POS and a mat.
  - **Lowered section (code, ADA):** a 1.52 m lowered stretch, or accessible tables nearby.
- **Kinds**

  | Kind | Plan |
  |---|---|
  | **Dive / neighborhood** | Drinks only. Bar seats are the core, with booths or tables on the opposite wall. Darts, pool, jukebox. The back is a keg cooler, a stock closet, a janitor closet, a restroom hall. |
  | **Pub / tavern / bar & grill** | Serves food. A kitchen (about 0.46 m² per seat; 22–37 m² for 50–80 seats) with its door beside the bar end. Cook line under a hood: 2 fryers, a flat-top, a charbroiler (2.5–3 m). A prep fridge facing it across 1.0–1.2 m. Dish (machine + 3-compartment sink) by the door. A pass/pickup shelf to the floor. Shelving over everything. |
  | **Sports bar** | See below. |
  | **Cocktail lounge** | Low tables, lounge chairs, lower density. A showcase back bar, more reach-ins. |
  | **Cocktail lounge / hotel bar (research)** | Seating meant to sink into for an hour: nooks of sofas, armchairs and coffee tables, mixed with a few high-tops and banquettes; standing-height tables by the bar shorten stays, low lounge seating lengthens them. The back bar is the room's character: lit or mirrored display shelving, a lockable liquor display, undercounter refrigeration. Warm light (2200–2700 K), the back bar spotlit as the focal point. Staff need 0.8–0.9 m clear behind the bar. [S1][S2][S3] |
  | **Beer hall (research)** | One big open room of long communal tables in rows, so strangers sit face to face across a narrow top: a beer-garden set is a table about 2.2 × 0.5 m (0.77 m high) with a bench each side about 0.25 m wide and 0.47 m high; halls butt tables into long runs. Some halls set shorter benches round square tables. A big tap wall or a central bar; food served (sausages, pretzels). Japan has them too: Ginza's 1934 beer hall (German-inspired, a vaulted ceiling, glass mosaic murals, still in use). [S4][S5][S6] |
  | **Taproom / brewpub** | A tap wall with the keg cold room directly behind it, glass into the brewhouse, communal tables. |
  | **Japan: izakaya** | A counter facing the open kitchen, plus tables, plus a raised tatami platform (zashiki) or private rooms for 2–6. Kitchen 20–35%. |
  | **Japan: snack bar (sunakku)** | 6–10 stools at a counter, the mama behind it. 1–2 box seats (banquette + low table). A **karaoke screen in a corner** and a bottle-keep shelf of named bottles. |
  | **Japan: tachinomi** | A standing counter (1.0–1.1 m high) for 5–6, in rooms down to about 10 m². Packed: the counter as long as the room allows (an L where it fits), drink ledges with a foot rail along every free wall, standing tables, long standing islands or upturned barrels and beer crates on the floor; about 0.5–0.6 m of counter a drinker and 0.8–0.9 m aisles; paper menu tags and a board on the walls, a drinks fridge (a kaku-uchi's self-serve case) or a beer server in view; bare tube lights. |
  | **Japan: small counter bar** | Counter only at 23–26 m²; tables become possible at 33–40 m². An I or L counter for one person working; a U counter for the most seats. Seats 0.6 m wide, top 0.45–0.5 m deep, 0.6 m aisle behind (0.8 m where staff pass). |

- **Kinds' sources (research, 2026-12):**
  - [S1] Hotel Designs, "Raising the bar: a practical guide to hotel bar design": https://hoteldesigns.net/guide_to_hotel_desig/raising-the-bar-a-practical-guide-to-hotel-bar-design/
  - [S2] TouchBistro, restaurant bar design ideas and layouts: https://www.touchbistro.com/blog/restaurant-bar-design-ideas-and-layouts/
  - [S3] Block Renovation, commercial bar design (clearances): https://www.blockrenovation.com/guides/bar-design-ideas-commercial
  - [S4] Wikipedia, Beer garden (the beer-garden table and bench): https://en.wikipedia.org/wiki/Biergarten ; RD+D, "Beer halls: an American translation of a European tradition": https://rddmag.com/design/2746-beer-halls-an-american-translation-of-a-european-tradition
  - [S5] Wikipedia, Oktoberfest tents (benches round square tables in one): https://en.wikipedia.org/wiki/Oktoberfest_tents ; dealer listings of German beer-hall sets (199 × 50 × 77 cm table, 199 × 24 × 47 cm benches): https://www.1stdibs.com/furniture/seating/benches/german-beer-hall-table-benches/id-f_685347
  - [S6] Sapporo Breweries, 1934 history (the Ginza beer hall): https://www.sapporobeer.jp/english/company/history/1934.html ; Time Out Tokyo on its heritage listing: https://www.timeout.com/tokyo/news/ginza-lion-building-is-the-oldest-beer-hall-in-japan-and-its-now-heritage-listed-120221
  - The recipe's kinds and their odds by region: RECIPE_REWORK.md "Venue kinds".
- **Sports bar**
  - **Layout:** an L or wraparound bar, high-tops clustered near the bar, corner booths that see two or
    more screens, 10–15% of the floor left for standing, 8–12 taps. A quieter dining side with fewer
    screens.
  - **Screens:**
    - a row above the back bar, over the bottles;
    - more screens hung from the ceiling or on corner swivel mounts at 45° over the floor;
    - side walls above the booths;
    - one feature wall at the far end (a big screen, a 2×2 or 1×3 video wall, or a projector).
  - **How many:** about one per 6–10 seats (at least 6 in a small room, 12+ in a large one). Every seat
    sees 2–3 screens without turning.
  - **Mounting:** bottom edge at about 2.3 m, tilted 5–8° down, at least 0.6 m above the bar top.
  - **Screen size by where it's watched from:**
    - from the bar: 55–65 in;
    - on the floor: 75–85 in;
    - the far wall: 85–100 in or a video wall.
  - **Games:**
    - pool: a 7 ft table needs 4.0 × 4.9 m;
    - shuffleboard: 2.7–6.7 m long along a wall, 0.9 m clear at each end;
    - darts: on a side wall out of the path, bull at 1.73 m, throw line 2.37 m out.

## 3. Restaurants, diners, cafes

**Kitchen (practice)**
- **Layout:**
  - **Kind:** a galley (two parallel lines) in small kitchens. Aisle 1.0–1.2 m, never under 0.9 m.
  - **Flow:** soiled dishes come in one side, plated food goes out the other. Dish sits beside the door
    from the floor. Storage and the walk-in are beside the back (delivery) door. A hand sink at each
    prep area.
  - **The pass:** a window on the line's axis, about 1.22 m high, a heat shelf 0.41 m above it, plus
    the kitchen door at one end.
- **Size:** about 0.46 m² per seat; 18.5–37 m² for a small restaurant.
- **Walk-ins:**
  - none under about 40 m²: use reach-ins;
  - coffee shop or bar: 1.8×1.8–2.4×1.8 m;
  - full service: 2.4×2.4–3.0×2.4 m.
- **Back rooms by venue size:**

  | Venue | Back rooms |
  |---|---|
  | Under 40 m² | Storage is shelving in the kitchen, a 1.5 m² janitor/water-heater closet, one WC |
  | 40–100 m² | Dry store 5–9 m², janitor closet 2 m², office nook 4–6 m², optional walk-in |
  | 100–220 m² | Dry store 9–14 m², walk-in, office 6–9 m², lockers on the corridor, rear exit at the end of the toilet hall |

**Back of house: dish pit, stores, bussing** (js/interiors.js BACK.kitchen; tests/kitchen-fill.mjs)
- **Dish pit:** by the door from the floor, so soiled dishes never cross the line. In order along the
  wall from that door: a soiled dishtable with a pre-rinse spray and a scrap hole, a door-type dish
  machine, a clean dishtable, then rack dollies or a wire rack where the clean racks wait to go back
  to the line. Racks are the standard 500 x 500 mm (20 x 20 in), 100 mm a layer stacked on a dolly
  [R11][R12]. A small kitchen washes by hand: a three-compartment sink (wash, rinse, sanitize) with
  drainboards and a wire drying rack beside it, dishes left to air-dry, never towel-dried [R13]. A
  kitchen with a machine still keeps a three-compartment pot sink on the line side.
- **Stores:** dry goods (sacks, cans, cases) and produce on wire shelving, the lowest shelf at least
  15 cm off the floor (or a dunnage rack), by the delivery door [R13][R12]. Produce in lugs or cases on
  its own shelving or in the walk-in. Cold: a walk-in when the kitchen is big enough (above), else
  one or two reach-ins; a very small kitchen's refrigerated prep table on the line may be its cold
  store. One rack doubles as the pantry (a shelf each of sacks, produce, cans, cases) when there is
  wall for only one.
- **Bussing:** a sit-down dining room of about 60 m² and up has a bus station (a side station with
  tubs for soiled plates and soaking cutlery, a trash bay) or a bus cart on the wall nearest the
  kitchen door; the dishes go from it straight to the soiled dishtable. Counter-service kinds (fast
  food, takeout, gyudon, conveyor sushi) bus to a tray return or have staff clear to the counter.
- **Sources:**
  - [R11] Dish rack and dolly sizes: WebstaurantStore, dish rack and dish dolly buying guides (20 x 20 in racks, dollies for 20 x 20 in racks).
  - [R12] Dishroom layout (soiled table, door-type machine, clean table, the flow from the dining-room door): WebstaurantStore, "How to Set Up a Dish Room"; Hobart, door-type dishwasher installation guides.
  - [R13] FDA Food Code 2022: 4-301.12 (manual warewashing: three compartments, wash, rinse, sanitize), 4-901.11 (air-drying, no towels), 3-305.11 (food stored at least 15 cm above the floor).

**Diner:** a long counter parallel to the long axis, the grill line on the wall right behind it in
sight of the stools (1.0–1.2 m aisle), booths along the window wall. Kitchen, dish, storage and toilets
sit behind or at one end.

**Restaurant (the dining room behind the kitchen, seventeen kinds; js/interiors.js RECIPES.restaurant)**
- **Split:** the kitchen and back rooms behind the pass take 30–40% of the floor (a 60/40 dining-to-
  kitchen split is the common rule; fast casual about 20–30%) [Total Food Service; LoopNet; Toast].
- **Density:** fine dining 18–20 sq ft (1.7–1.9 m²) a seat of dining floor, casual about 15 sq ft
  (1.4 m²) [Total Food Service; Bizfluent; Toast]. The front room with its host stand, stations and
  aisles comes out 2–3.3 m² a seat; a small room more.
- **Kinds:**

  | Kind | Layout |
  |---|---|
  | **Family** (US coffee shop chain, Japan famires) | Host stand by the door, booths on the walls, four-tops between, a server station by the kitchen. Japan: a self-serve drink bar (soft drinks, often soup) in a corner, booths [nippon.com; Coto Academy]. |
  | **Pizzeria** | Order counter across the back with the deck oven and a slice warmer behind it, booths on a wall, four-tops; a cooler and an arcade game. Kitchen share about 30%. |
  | **Steakhouse** | Host stand, tablecloth four-tops 0.85 m apart, booths, a bar in wide rooms, a dry-aged meat case where guests come in, low light with candles and sconces. |
  | **Seafood** | A raw bar on the service wall (ice well, shucking station 0.97 m high, stools before it) [Forbes Industries; Equipt listing]; high-tops; a live tank. |
  | **Mexican** (taqueria) | US: order at a counter with a salsa bar by the way in, or seated with booths and a pass. Okinawa's taco rice: order first at a counter, hot sauce on the tables, no salsa bar [Tabelog; Stripes Okinawa]. |
  | **Bistro** | A banquette down one wall with close two-tops 0.6 m apart, a zinc bar in wide rooms, low light. |
  | **Shokudo** (Japan only) | Plastic food samples in a case at the front glass [Wikipedia: food model; Tofugu], tables and a counter facing the kitchen, a water station. |
  | **Sushi** | An I or L counter with the chefs behind it and glass neta cases on top (cases 1.2–1.8 m long, 0.4 m deep) [Hoshizaki; Turbo Air specs]; customer counter about 0.36 m deep, bar height for casual, table height for formal [FES magazine]; tables besides. |
  | **Italian** (red sauce, phase 3) | Host stand, a bar down the service wall, booths on the far wall, checked tablecloths on square four-tops, candles and sconces, chandeliers in the old looks, a wine rack [R1]. |

  | **Buffet** (phase 3) | One or two islands of steam tables end to end down the middle of the floor (wells of pans under a double-sided sneeze guard, its low edge about 0.33 m over the food, plates at the end), guests round them on both sides with 1.2 m clear; a drink station and a soft-serve machine on the walls; booths round the edge [R2]. A small floor puts the steam tables against a wall. |
  | **Barbecue** (US, phase 3) | Order at a counter, the pit (an offset smoker) in sight behind it, a menu board over the line; picnic tables with benches and paper towels, a fixings bar, a cooler; a window counter with stools when the floor is shallow; fans in the hot country [R3]. |
  | **Plate lunch** (Hawaii, phase 3) | Order at a counter with registers and a menu board over the range and rice cooker; takeout-heavy, simple four-tops under fans, a bench to wait on [R4]. |
  | **Takeout counter** (US room 36: the corner Chinese takeout, the deli and grill) | Mostly kitchen: a lobby only 1.5-3 m deep before the order counter, the register on it, lit menu boards over the wok line in sight behind; a bench or two chairs to wait on, a drinks cooler, a window ledge with stools when the lobby is deep enough; no dining tables. The kitchen, prep and stores take the back 55-70% of the floor [R10]. A plate-lunch or barbecue building's room 36 is that kind instead. |
  | **Fast food** (US building type 6, phase 3; no brands) | Order counter with two or three registers, fryers and the griddle behind it; a self-serve drink fountain and a tray return (trash bins under a tray shelf) on the side walls beside the queue; booths on the walls and front glass, small tables between; about 1.0–1.3 m² a seat; a window counter in a small one [R5]. |
  | **Soba and udon** (Japan, phase 3) | A counter with stools before the noodle boiler, tables, a raised zashiki down the far wall of a wide, deep shop (getabako by it), a ticket machine at some, a sample case at half [R6]. |
  | **Yakiniku** (Japan, some US cities, phase 3) | A gas grill set in every table and booth table, a drop hood with its duct over each grill (rim about 1.3 m over the floor; up-draft ducts 100–175 mm), dark walls, downlights between the hoods [R7]. |
  | **Gyudon** (Japan, phase 3) | A horseshoe (U) counter round the staff well, its open end to the line or the kitchen door, stools all round its outside 0.62 m apart; two Us side by side in a shop 10.8 m wide; wall counters with stools down a side the U leaves room by; a ticket machine at most; a straight counter in a shop under 6.2 m wide [R8]. |
  | **Ramen shop** (Japan, room 19; researched 2026-12-20) | Counter seating dominates: about 7–15 stools facing the cooks across the counter, with the noodle boiler and stockpots in sight behind it, often counter only. Bigger shops add a few tables (Menya Inoichi Hanare, 16 seats, counter plus tables). Two or so waiting seats inside the door; a ticket machine by the door in most; water self-service. Code: restaurant kind `ramen` (back counter; a U in a room wide enough; tables beyond; the line kept in the front room even with a back zone; ticket machine 85%) [R11] |
  | **Conveyor sushi** (kaiten, phase 3) | A lane down the floor from the kitchen: the belt round a raised divider, guests' counters on both sides with a hot-water tap and a tea box at every seat; booths at right angles along one side in a wide shop, stools along the other; tables beyond [R9]. |

  Waiting nook: some sit-down rooms 7 m or more each way get a bench on the front wall beside the door, behind a partition. A room with a bar gets none, because guests wait at the bar.

- **Sources:** totalfood.com/how-to-create-a-restaurant-floor-plan; bizfluent.com/how-5020199-calculate-interior-space-restaurant-seatings.html;
  pos.toasttab.com/blog/on-the-line/average-restaurant-square-footage; loopnet.com/learn/six-considerations-for-your-new-restaurant-floor-plan/1772708744;
  nippon.com/en/features/jg00009/family-restaurants.html; cotoacademy.com (famiresu); forbesindustries.com custom raw bar;
  fesmag.com/topics/trends/21362-creating-efficiencies-in-sushi-stations; webstaurantstore.com Turbo Air SAK-70R-N;
  tabelog.com/en/matome/28148; okinawa.stripes.com (Hungry Tacos); en.wikipedia.org/wiki/Fake_food; tofugu.com/japan/sampuru.
- **Phase-3 sources:**
  - [R1] Mashed, red-sauce Italian restaurants: mashed.com/318573; Salon, red-sauce joints: salon.com/2021/10/13.
  - [R2] WebstaurantStore, foodservice layout design and the Delfield EHEI74C (5-well steam table, 74 x 31.5 x 36 in); KaTom, sneeze-guard rules (NSF: low edge 13 in or less over the food, overhang 3/4 of its height): katom.com/learningcenter/67770.
  - [R3] Austin Chronicle on central-Texas barbecue (counter or cut-to-order, picnic tables, pits in sight): austinchronicle.com 1999-05-21/522047.
  - [R4] Wikipedia: Plate lunch; hawaii.com, plate lunch.
  - [R5] FES magazine 23119 and 21283 (quick-service layout, about 11–14 sq ft a seat, 60/40 front to back, a 13 ft beverage counter); Modern Restaurant Management, 2026 openings.
  - [R6] japan-guide.com e2005 (soba and udon); nippon.com nipponblog m00040 (tachigui soba).
  - [R7] Wikipedia: Yakiniku; Tokyo Fire Department, exhaust ducts (tfd.metro.tokyo.lg.jp 000020990.pdf); ipros 2001508526 (down-draft roasters).
  - [R8] Wikipedia: Gyudon; SoraNews24 2016/04/10 (the U counter); nissyoku ogura20240729 (ticket machines).
  - [R9] Wikipedia: Conveyor belt sushi; japantravel 59037; phys.org 2013-08 sushi-go-round; gov-online hlj 20120201.
  - [R10] Wikipedia: Take-out; Wikipedia: American Chinese cuisine (the takeout storefront).
  - [R11] tryotter.com wiki "what is a ramen shop" (10–30 seats, the open kitchen); kimecopak.ca "optimizing seating in small ramen shops" (counter-only bars 8–15 seats, 15–25 typical); enprimeurclub.com Ichiyoken (11 counter seats), Menya Eita (7 counter seats, a couple of waiting seats), Menya Inoichi Hanare (16, counter and tables); arido.ca Misoya (13 seats in 51 sq m).

**Cafe**
- **Flow:** order and pay, then along the bar to a separate pickup 1.2–1.5 m past the register. The
  queue zone is 1.2–1.5 m deep and kept clear of the order point.
- **The bar:** grinder, espresso machine, rinser, then hand-off, in drink order. The work triangle is
  grinder, machine and milk fridge.
- **The counter:** espresso plus register take 3–4 m, 0.91 m high, 0.6–0.75 m deep.
- **Placement:** pastry case in the counter run before the register, menu board above the register,
  condiment station by the pickup and off the queue line.
- **Seating:** two-tops, a window ledge (1.07 m) with stools, a few soft seats. A **small cafe can be
  mostly to-go with very little seating**: 30–50 m² seats 10–20.
- **Kinds** (the cafe recipe's venue kinds, `I.VENUES.cafe`; odds by look in RECIPE_REWORK.md)

  | Kind | Plan |
  |---|---|
  | **Coffee shop** | The plan above: order counter with the pastry case, a wall bench with two-tops, a few armchairs. |
  | **Espresso bar / third wave (research)** | The machine on the front counter facing the guests, a long bar, a window ledge with stools, one big communal table; few tables, bright and sparse (track light, concrete) [C5]. |
  | **Coffee and donuts (practice)** | Donut racks and a case behind and in the counter; small fixed tables or counter only; bright battens; fast turnover. |
  | **Bakery cafe (research)** | The display cases are what the customer sees first on the way in; bread on shelves and racks behind the counter and a bread table in the middle; few seats (retail takes most of the front) [C4]. |
  | **Tea room (research)** | Tablecloths over small tables, mismatched chairs and china, a tiered cake stand as each table's centerpiece and another on the counter or sideboard; chandeliers and sconces [C3]. |
  | **Kissaten (research)** | A dark wood counter with a row of glass siphons facing its stools; velvet booths, wood paneling, chandeliers or small warm pendants, dim amber light; small two-tops [C1]. Common in Japan's old towns and onsen towns; none in the US. |
  | **Chain cafe (practice)** | A long counter run (order, pickup, case), a condiment station off the queue, mixed seating (bench, armchairs, communal table). No brand. |
  | **Ice cream parlor (research)** | The dipping cabinet is the counter: 4–16 tubs of 3 gal (about 25 cm square) under curved or straight glass, 0.7–0.8 m deep, about 1.3 m high with the glass; a few small tables; in Okinawa a shave-ice shop [C2]. |

  - [C1] Yokogao Magazine, "The nostalgic magic of kissaten": https://www.yokogaomag.com/editorial/the-nostalgic-magic-of-kissaten ; Metropolis, "The fascinating history behind Japanese kissaten": https://metropolisjapan.com/japanese-kissaten/ ; Tokyo Weekender, "Kissaten revival": https://www.tokyoweekender.com/2022/04/kissaten-revival/
  - [C2] Chef's Deal, commercial ice cream dipping cabinets: https://www.chefsdeal.com/blog/commercial-ice-cream-dipping-cabinets ; Avantco ADC-12 spec (71 in wide, 28 in deep, 52 in high): https://www.webstaurantstore.com/custom-360adc12hc/360ADC12C.html
  - [C3] Chairish, "Mismatched china": https://www.chairish.com/blog/mismatched-china/ ; Homes & Gardens, vintage afternoon tea essentials: https://www.homesandgardens.com/living/vintage-afternoon-tea-party-essentials
  - [C4] Toast, "How to design a bakery floor plan": https://pos.toasttab.com/blog/on-the-line/bakery-floor-plan ; WebstaurantStore, "Choosing a bakery floor plan": https://www.webstaurantstore.com/article/313/bakery-floor-plans.html
  - [C5] Toast, "How to design a coffee shop floor plan": https://pos.toasttab.com/blog/on-the-line/coffee-shop-floor-plans

**Japan**
- 10 m² is takeout; 23–26 m² is counter only; 33–40 m² is a counter plus a few tables.
- **Ramen:** counter only (about 15 m² seats 6), an open kitchen right behind an I, L or U counter, a
  ticket machine by the door, 0.6 m behind the stools.
- **Kissaten:** a wooden counter with a siphon or pour-over station facing 5–10 seats, plus small
  two-tops.
- **Shokudo:** tables with a counter to a visible kitchen.

## 4. Shops and services

**US convenience store**
- The register is at the front, the cashier facing the door. Keep 2.4–3.7 m inside the door clear.
- **The cooler wall** is glass doors (0.76 × 2.0 m each) along the back wall, the walk-in behind it,
  restocked from behind. Door order: water, sports, energy, soda, beer.
- 2–3 gondola runs (1.2–1.37 m high, so the cashier sees over) run perpendicular to the cooler wall.
  Aisles 0.91 m at least, 1.07–1.22 m is comfortable.
- **Food and coffee:** coffee front and center from the door, a roller grill and hot case near the
  center, the ATM mid-store or toward the back (not at the door).
- **The back:** office/cash, a utility/mop closet and the restroom, all off a short hall by the walk-in.

**Konbini**
- **Floor:** a 100–130 m² sales floor (77 m² rural).
- **Classic plan:** the register counter on the left as you enter, magazines along the right-hand
  window, bento and chilled food near the counter, the drink wall at the back with the walk-in behind
  it.
- **Newer plan:** the counter deeper and 1.3–1.5× longer, holding hot snacks, oden and coffee.
- **Copier and ATM:** near the window or entrance, in the cashier's sight.
- **Toilet:** usually one, at the back by the stock door, behind a short passage.

**Bank branch**
- **Front of house:** a vestibule with the ATM, then the lobby. A teller line (counter 1.07–1.12 m
  with one section at 0.91 m or lower, about 1.5–1.8 m per station), or universal-banker pods and a
  waiting lounge. Private offices along the side walls: glass-fronted, about 2.8 x 3.3 m, a desk
  with the banker's back to the wall and two guest chairs (interiors.js `officeRun`: down the
  door's side wall, then the vault's past the ATM; open desks only past the last office). In a hall
  10 m or wider the teller line is kept to its side so the offices and a 1.2 m aisle fit beside it.
- **Back of house (staff only):** the vault (about 4.3 × 4.9 m inside) behind the teller line, a cash
  or work room, a break room with lockers, an IT closet, and a staff restroom.
- **Three zones (security):** public (vestibule, lobby, ATM, check desk, the customer side of the
  line and the bankers' desks); controlled (the teller area: closed at its ends, the tellers come and
  go by a locked staff door behind the line, never a walk-round); restricted (the vault, the cash and
  work room, the staff areas). The vault and its door are **never in a customer's sight**: the door
  opens into a staff-only space (the work room or a corridor behind the teller area), not the lobby.
  A customer reaches the safe deposit boxes only escorted by staff, through that staff space. [B1][B2][B3]
- **The vault door:** a thick steel slab on an outboard hinge, swung out 90° (clear of the opening)
  in business hours; behind it the **day gate**, a barred steel gate across the opening, kept locked
  while the door stands open. At close the gate shuts, then the door. [B4][B5]
- **Built (js/interiors.js `RECIPES.bank`, `bankBack`; K.BANK_BACK 4.8 m of back zone):** a glass
  partition from the teller line's end to the hall's back wall, the tellers' `staff` door behind the
  line into the work strip; the vault behind the strip in the vault's corner, its door (plan door
  `vault`, a leaf on its hinge, the end away from the office) and its day gate (`daygate`, into the
  vault) working doors (E in walk mode; locks to come); the staff restroom beside the vault, the
  office past it with its door from the hall past the teller partition and the back exit. A bank
  too shallow or too narrow for that keeps the old plain back rooms, the cash in the office's safe
  and a way round the line's end.
  - [B1] ABA Banking Journal, "Avoid these branch design mistakes" (2016): bankingjournal.aba.com/2016/05/avoid-branch-design-mistakes/
  - [B2] BankersOnline Q&A, safe deposit access in the vault, and locating the customer viewing area: bankersonline.com/qa/safe-deposit-access-vault, bankersonline.com/qa/locating-safe-deposit-customer-viewing-area-vault
  - [B3] "Secure branch design" (bank security presentation, SlideShare); Steelcase retail banking and ANZ branch design guides
  - [B4] NY Office of General Services spec 083459, vault doors and day gates
  - [B5] Wikipedia, "Bank vault"

**Dry cleaner**
- **Order:** the counter across the front (2.4–3.7 m), the conveyor loop right behind it, the plant at
  the back.
- **Partition (code, local):** machines sit behind a solid partition, never in the front portion.
- **Plant equipment:**
  - cleaning machine (5.6–7.4 m², 0.9 m clear front and back);
  - pressing stations (4.6–7.4 m²) and spotting board;
  - finishing forms, bagging, an office, staff facilities.
- **Drop store:** a counter, a conveyor and bags only.
- **As built (RECIPES.cleaners):** the counter all across but a 1 m way round one end (butted
  lengths past 3.6 m), the register at the way round's end; behind it, wall to wall the staff's: the
  tag station by the way round, the conveyor of bagged orders on the back wall, finished-order racks
  (two rails of bagged orders, slot tags) and supplies shelving fitted to the side walls, a folding
  table. With no pressing room behind, the press, spotting board and boiler run down the counter's
  wall end and the bagger stands by the tag station; what the pressing room has no room for (its
  bagger, most often) comes out front. The customers' side: retail racks (garment bags, hangers,
  shoe care) wall to wall, waiting chairs, a bench by the door or the counter.

**Filling the sales floor (practice, all shops)**
- Empty wall is lost sales: every metre of customer-side wall carries merchandise. Wall runs end in
  a rack fitted to the gap (racks come in bays that widen to fill it); gaps under 0.6 m get a slim
  filler shelf. Only the ways to doors, the staff's floor and the queue before the counter stay clear.
- **Impulse racks** stand at the register, on the customer side of the counter where the queue
  waits (checkout candy racks: about 0.45–0.6 m wide, 0.35–0.55 m deep, 1.2–1.5 m tall, five tiers).
- **Konbini:** the magazine rack runs the whole width of the window wall left past the door and the
  copier and ATM (about 1.0–1.2 m tall, below the glass's line of sight; standing readers face the
  street); its bottom tier often the thick convenience-store comics. Spare wall takes manga racks.
- **US convenience store:** a wire or wood newspaper rack (2–4 pitched shelves, 0.3–0.45 m a bay,
  1.0–1.4 m tall) near the register, a magazine rack along a wall.
- **Narrow konbini (about 5 m):** the glass is still the magazine rack's; when the ATM beside it
  would leave the run under 0.6 m, the ATM goes to the side wall just behind the rack's end. With no
  room for an island beside the queue, one stands past the counter's end (an aisle from the
  freezers on the counter's wall).
- **Wide aisles:** when tightening aisles to 0.85 m (the queue to 1.05 m) fits one more gondola, the
  gondola goes in; a missed island is dead floor.
- **Loose fillers go where shops put them:** a plant, the trash bins, a gumball machine, a fan or a
  water cooler only by the front door (within 3 m) or the register (within 1.6 m of the counter);
  a dead corner past both takes a rack (racks shorten a few centimetres at a time to fit it), never
  a lone bin. A run whose start is blocked (a corner by the glass, a door's way) is tried on along
  its length.
- **Stock reads as packaging:** boxes carry a printed band; candy comes as open display boxes of
  bars, slim gum packs, lidded tubs and little bins of wrapped pieces; a candy filler's top is a
  pegboard of hooks, carded and bagged candy hanging on each.
- Sources: [research/interiors-notes.md](research/interiors-notes.md), "Shop fixtures".

**General shops (rooms 1, 9, 14; researched 2026-12-19; RECIPES.shop)**
- **Entrance:** keep the first 1.5–4.5 m inside the door open (the "decompression zone"); tables
  set right at the door turn shoppers back. The prime display ("power wall") is just right of the
  entrance; the main path runs counter-clockwise from there.
- **Cash wrap:** in a small shop with little staff, at the front, most often on the left as you enter
  (the end of the path), not in the doorway itself. Small impulse goods at the register. Don't crowd
  fixtures round it.
- **Aisles:** 0.9 m (36 in) is the ADA minimum and the usual browsing width, wider near the door;
  1.2 m where it fits.
- **Fixtures:** low in the middle, tall along the walls (the walls carry the stock, the middle stays
  see-through); in a free-flow boutique displays rise toward the back.
- **Boutique and outfitter:** loop or free-flow plan: garment racks (round racks, four-way racks) on
  the floor, wall bays of hanging clothes with folded stacks on a shelf above, a display table of
  folded goods near the front past the decompression zone; fitting rooms at the back (a mirror
  outside them, a seat for whoever waits); a floor mirror. An outfitter adds gear shelving.
- **Gift shop:** low tables and stepped displays in the middle, taller wall shelving round it, the
  cash wrap front left with impulse goods.
- **Pharmacy (researched again 2026-12-20, after the user's review: the first build was a bare
  counter at the back, which is wrong).** The pharmacy is a department of its own, closed to
  customers:
  - **Closed room, not a counter.** The dispensary is walled off from the sales floor. Customers
    reach it only through service windows in its front. Staff come in by a locked door. When the
    pharmacist is away, the front closes with a roll-down grille or shutter. Japan's rule: the
    dispensing room (調剤室) is partitioned from everything else, is never a passage, and is shut by
    shutter, partition or chain out of hours. [PH2][PH3]
  - **The front, customers' side.** Separate drop-off and pick-up stations (each a window with its
    register), a consultation window or a small private consultation and vaccination room, a queue
    line, waiting chairs. Japan: fixed medication counters (投薬カウンター), often seated with
    dividers for privacy, a waiting area of at least 6.6 m², and glass in the dispensing room's
    wall so the waiting area can see in. [PH1][PH2][PH3]
  - **Inside, a one-way workflow:** intake and data entry, filling, the pharmacist's
    verification, then bagging and will-call. [PH1]
    - Workstations along the front counter's back: computers, label printers, counting trays. This
      is built-in casework at standing height, not a shop counter. No foot rails.
    - Rows of tall stock shelving, alphabetical bottles, filling most of the room.
    - Will-call: hanging bag racks or bins, filed by name or number, next to the pick-up window and
      the drive-through. [PH1]
    - A pharmacy refrigerator (vaccines, insulin; refrigerated will-call inside it), a locked safe
      or cabinet for controlled drugs, a sink. [PH1]
  - **Size.** It takes a big share of the back of the store, many meters along the back wall and 4
    to 6 m deep in a chain store (CVS runs 11,000–15,000 sq ft; a pharmacy-only CVS is about 3,000,
    mostly pharmacy). Japan's legal minimum is 6.6 m² for the dispensing room (9.9 m² with two
    pharmacists, about 3 m² for each more), each side at least about 1.3 m, the ceiling at least
    2.1 m. [PH3][PH4]
  - **The drive-through** is a station on the dispensary's own wall, beside will-call, with its
    drawer, intercom and register (1.9).
  - **Japan** has no drive-through pharmacies to speak of. A drugstore with a dispensary (調剤併設)
    puts it at the back: a glass-fronted room, the medication counters before it, the waiting
    chairs. [PH2]
  - [PH1] PioneerRx, will-call bins (pioneerrx.com/blog/featured-feature-will-call-bins); Gondola
    Fixtures, pharmacy design by type (gondolafixtures.com/resources/blog/pharmacy-types-design-guide);
    Prestige 360, pharmacy design and layout (prestige360design.com/blog/pharmacy-design-layout/).
  - [PH2] Tanseisha, 調剤薬局のレイアウト (batohito.tanseisha.co.jp/wellness/pharmacy-layout/);
    Kumamoto City, 薬局構造 記載例 (city.kumamoto.jp/kiji0031017/3_1017_420995_up_8so6rgej.pdf);
    Takara Belmont, ちくさ調剤薬局 (me.takarabelmont.co.jp).
  - [PH3] Ota City, 薬局の構造設備 (city.ota.tokyo.jp/jigyousha/imu/yakkyoku_tetsuzuki.files/kouzou_yakkyoku.pdf);
    Nagasaki Prefecture, 区画の遮断 (pref.nagasaki.jp/shared/uploads/2021/07/1627444930.pdf).
  - [PH4] McMillanDoolittle, CVS pharmacy-only stores (mcmillandoolittle.com); HM Academy, CVS
    pharmacy-only visit (hmacademy.com).
  The older note, still true: an independent is 1,100–1,800 sq ft, and some states want at least
  10 ft (3 m) of working counter and about 250 sq ft of dispensary.
- **General and variety store:** gondolas of packaged goods, wall shelving, the counter by the
  door.
- **As built:** a convenience store or a gas station's shop (room 9 or 1 by its building) is the
  konbini recipe, US style; a big box is too big for one room and stays painted.
- Sources: [Shopify, retail store layouts](https://www.shopify.com/retail/the-ultimate-guide-to-retail-store-layouts),
  [Shopify, design for a small store](https://www.shopify.com/blog/design-for-small-store),
  [StoreSupply, boutique floor plans](https://www.storesupply.com/customer-connection/boutique-floor-plan-layouts-maximize-small-spaces),
  [Fit Small Business, fitting rooms](https://fitsmallbusiness.com/fitting-room-design-tips/),
  [PBA Health, retail pharmacy layouts](https://www.pbahealth.com/the-essential-guide-to-retail-pharmacy-layouts/),
  [49 Pa. Code 27.16](https://www.law.cornell.edu/regulations/pennsylvania/49-Pa-Code-SS-27-16).

**Liquor stores, sake shops, greengrocers, fish shops (rooms 33, 23, 24, 41; researched 2026-12-20; kinds of RECIPES.shop)**
- Liquor store (US, room 33): a neighborhood store is about 90–185 sq m (1,000–2,000 sq ft); a walk-in beer cave needs 280 sq m and up. Spirits carry the margin and sit by or behind the counter. Wine goes on wall racks, beer in cooler doors along the back. Code: the cash wrap with a wall of spirits behind it, reach-in cooler doors across the back wall, bottle gondolas with stacked beer cases at their ends, bottle walls and up to three wine racks. [L1]
- Sake shop (sakaya, Japan, room 23): the same frame in a sake shop's look: refrigerated cases of sake, wall shelves of isshobin and 720 ml bottles, sake crates. The izakaya grew out of sakaya that let customers drink on the premises; a standing kakuuchi corner is a later addition. [L2]
- Greengrocer (yaoya, Japan, room 24) and fish shop (room 41, and room 24 with a fish trade): stands of produce, or of fish on ice, along the walls and down the floor; a drinks cooler; the register by the door. Code: market family stands (produce, fish). [L3]
  - [L1] pos.toasttab.com "how to design a liquor store"; posnation.com "small liquor store interior design"; wineracksamerica.com wine store layout guide; cstoredive.com beer cave remodels.
  - [L2] Wikipedia: Izakaya (from sakaya, the sake shop).
  - [L3] japantimes.co.jp 2010/08/14 (yaoya on local shopping streets); spoon-tamago.com Vegeo Vegeco (a yaoya fitted out traditionally).

**Counter shop (Japan, room 22; 2026-12-29; RECIPES.countershop, js/furnish-jptrades.js)**
- The small family shop on a shopping street that sells over a glass case and makes what it sells in sight. Eight trades, each a kind of its own (I.VENUES.countershop, named by the building's trade): rice crackers, tofu, rice, sweets, folk crafts, miso, tea, lacquerware. Never boxed groceries.
- Two layouts: the case across the room with the work at the back, or (5.5 m wide and 6 m deep at least) down the far wall with the work from the front window in, so the grill or the roaster is seen from the street. The staff's strip 0.9 m.
- Customers' floor: what the trade is known for along the walls, turn about (cracker trays in three steps with glass jars on top, rice in open bins and sacks on a pallet, miso in cedar vats, tea in big canisters over small drawers), and a table to walk round where 0.9 m is left about it.
- Work behind the case: crackers a charcoal grill with its pot of soy sauce; tofu a tank of water, a kettle of soy milk and the molds; rice a polisher; sweets steaming boxes and a board of buns; tea a drum roaster; crafts and lacquer a painter's bench. One of each, then shelves.
- Light: paper lamps or plain globes, cream or white (never a red glow over the goods), no office tubes.

**Salons: hair, barber, nails (rooms 30, 31; researched 2026-12-20; RECIPES.salon)**
- Hair salon: 35–50 sq ft (3.3–4.6 sq m) a styling chair with its walkway; 5–6 ft (1.5–1.8 m) between stations, 5 ft clear before one; main aisles 4 ft (1.2 m), secondary 3 ft (0.9 m). The shampoo bowls are grouped on one plumbing wall, usually at the back. The front desk and the waiting seats are by the door, with retail shelves of product. Code: stations (mirror and counter) down both side walls at 1.6 m with the chair before each; the shampoo units side by side on the back wall between the rows; a back-to-back island of stations down the middle when the room is wide enough (0.9 m aisles). [S1]
- Barbershop: the barber chairs in a row down one wall facing their mirrors, the waiting chairs down the other wall facing them, the register on the first station, often no desk. Code: that, with a single shampoo unit at the back in a wider shop and a second row of chairs past the waiting chairs when it fits.
- Nail salon: manicure tables toward the front, pedicure chairs toward the back near the plumbing runs; tables 100–120 cm wide, 38–61 cm deep; about 20–30 sq ft (2–3 sq m) a manicure station. Every table and foot spa needs source-capture ventilation (Boston: 50 CFM a station). Code: manicure tables down the far wall (the tech's stool between the table and the wall, the client's chair before it), pedicure thrones down the door's wall with the tech's stool before each (on the back wall in a narrow room), the polish racks on the walls that are left. [S2]
  - [S1] homestyler.com "salon space planning standards"; minervabeauty.com station buying guide and 800/1,400 sq ft floor plans; glossgenius.com hair salon floor plan.
  - [S2] boston.gov "Ventilation source capture for salons" (2017); nailsmag.com 344321 (manicure area layout); biz.booksy.com (manicure table sizes); coohom.com hair, nail and spa layout standards.

**Specialty shops (rooms 13, 15, 34, 35, 38, 39, 40; 2026-12-20; kinds of RECIPES.shop)**
- Bookshop (35): wood bookcases on every wall and down the floor in gondola runs (1.0 m aisles), a reading chair, impulse goods at the register. Card and party shop (38): wire card racks along the walls, gondolas of party goods. Phone shop (34): demo tables spaced wide (1.1 m) with the accessory wall round them, no candy at the counter. Marine supply (15): gondolas and wall shelving of packaged gear (rope, hardware) like a general store.
- Art gallery (40): white walls hung with art, plinths spaced 1.8 m apart, a bench; no shelving, no filler racks. Antiques shop (13): a crowded mix of glass curio towers, armchairs and tables on wood floors, wood bookcases of old books, curio cabinets on the walls.
- Mattress store (39): mattresses on low frames in rows across the floor, 0.6 m between beds and 1.1 m at their feet, each with pillows and a price card; a chair or two, pillow shelves, carpet or wood floors. New catalog family: bed (js/furnish-beds.js: the showroom mattress and the made bed, twin to king).

**Offices (rooms 2, 16, 28, 37; researched 2026-12-20; RECIPES.office)**
- Storefront offices: a realtor (16) or a tax preparer (37), laid out by priority (1.7i). Always: an agent's desk with a client's chair. With some room: a front desk, more desks, and a waiting area at the window (a sofa with a coffee table before it, often an armchair; else a few chairs). In a bigger place, by the roll: a private office (a desk, two client chairs), a closing room (a table for six where papers are signed), a second office, across the back; never over 35% of the floor. The open desks stand in rows, along the walls, in stations or in a bullpen (the user's note, 2026-12-22: not a whole office of open desks).
- A realtor's walls and window (family `realty`; the user's note, 2026-12-22): a framed line drawing of the district with a pin at each listing, two to four pictures of homes, no two alike, and listing cards on wires across the front glass (a photo over its details; in Japan, sheets of floor plans).
- Open office (2): desks back to back in islands down the room (benching), a task chair outside each; pulling a chair out takes 0.45-0.5 m, and an aisle behind seated people is 1.0 m, better 1.2 m; filing on the walls, a kitchenette with its coffee. Many keep a table to meet at in place of part of an island (or, beside another island, all of one), by the door or at the back; Japan's offices too.
- Japan's office (28): the island layout (shima-gata), facing desks pushed together by section so the group can talk without standing; the section chief's desk across the head of the island facing down it (traditional firms seat staff where the manager can see them). Steel filing along the walls, a reception counter at the door, carpet tile. [O1]
  - [O1] japanintercultural.com "ogata heya or cubicles"; kddi.com smart-office column 09 (island layouts, 1,000-1,200 mm behind seats); japantimes.co.jp 2020/05/30 (managers watching rows).

**Pachinko and casinos (rooms 26, 47; 2026-12-20; RECIPES.gaming)**
- Pachinko parlor (Japan, 26): the prize counter by the entrance; islands (shima) of machines back to back down the hall, an end panel at each end, a chair before every machine, aisles behind the chairs. Code: that, aisles 1.2 m, islands in lengths of up to 3.2 m.
- Casino (47): slot banks along the walls with a stool at each machine, a pit of blackjack tables (a roulette table first in a big room) with stools round the players' side and the dealer's edge to the back, the cashier's cage at the back near the staff door; dark walls, carpet.

**Lobbies and halls (rooms 45, 48, 49; 2026-12-20; RECIPES.hall)**
- Hotel lobby (49): the front desk across the back (a marble or granite top), seating groups before it (a sofa, a coffee table 0.4 m in front of it and two club chairs facing it), club chairs and benches along the walls, plants; stone, terrazzo or carpet floors.
- Banquet hall (45): round tables in a grid with chairs all round, about 3 m between centers (60-inch rounds on 10-foot centers); a band stand at the back of a big room; buffet tables down one wall.
- Theatre lobby (48): the box office by the door, the concession stand across the back with its popcorn machine and register, high-top tables with stools in the middle, vending machines and benches along the walls, posters.
- Not yet: karaoke (27), whose private rooms need walls inside the room (INTERIORS_PLAN.md item 5).

**Civic and industrial (rooms 3, 4, 5; 2026-12-20; RECIPES.civic)**
- Chapel (5): the altar (a table under a cloth) across the far end with the lectern before it and chairs behind it; pews in two banks with a center aisle of about 1.5 m and rows about 0.95 m apart (36-39 inch pew spacing); wood floors.
- Classroom (4): the whiteboard on the far wall, the teacher's desk before it, two-seat student tables in rows facing the board with aisles between them; bookcases and cubbies along the side walls; vinyl tile floors.
- Warehouse (3): a shipping desk by the door, pallets across the back, boltless racks back to back in pairs with aisles of about 2.4 m (a hand-truck and walking aisle, not a forklift aisle), shelving along the walls, a hand truck; polished concrete.

**Homes (room 8; the ground floor; researched 2026-12-20)**
- Research only: homes are not walk-in (`K.recipeOf` returns null for room 8; HOUSES_PLAN.md). Kept for
  that project.
- US house, open plan (most built since about 1990; older center-hall houses split the same rooms with walls):
  - entry: the front door into a foyer or straight into the living room; a mat, a coat closet or hooks; the stairs up face the door or run along a side wall (0.9 m wide, rise 0.196 m max and tread 0.254 m min, IRC R311.7).
  - living room at the front: the sofa facing the TV wall or the fireplace, the coffee table 0.4-0.45 m before it, one or two armchairs, an end table and a lamp, a rug under the front legs; walkways 0.9 m.
  - dining between the living room and the kitchen: a table for 4-6 (0.9-1.0 x 1.5-1.8 m), 0.9-1.2 m clear behind the chairs; a sideboard on the wall.
  - kitchen at the back (the garden side): counters 0.91 m high (36 in), 0.635 m deep with the top; wall cabinets hung from 1.37 m (54 in, 18 in over the counter); the hood 0.6-0.76 m over the range. The work triangle sink-range-fridge, each leg 1.2-2.7 m and 4-7.9 m in all (NKBA). Landing space: 0.38 m beside the fridge, 0.3-0.38 m either side of the range, 0.6 and 0.45 m either side of the sink, the dishwasher beside the sink. Aisles 1.07 m (one cook), 1.2 m (two); an island 1.07 m clear all round, its seating overhang 0.3 m at counter height, 0.6 m a stool.
  - a powder room (toilet and sink) and the laundry or mudroom by the back door.
- Japanese house (kodate), the ground floor:
  - genkan: the tataki at ground level inside the door, a step up (agarikamachi, 0.1-0.2 m in new houses, higher in old ones) to the floor; the shoe cabinet (getabako) beside it.
  - LDK: the kitchen facing the dining room (taimen, a counter kitchen) or an I-type run on the wall (2.4-2.7 m, counters 0.85 m high, JIS 0.80/0.85/0.90, 0.65 m deep); a dining table for four; the living room with a sofa, a low table and a TV board; often a tatami room (washitsu, 6 mats) off the living room. A newer LDK often has a koagari instead: a raised tatami corner of 3 or 4.5 mats (1.8 or 2.7 x 2.7 m), 0.3-0.45 m up (sat on at its edge, drawers under it), a low table on it.
  - air: a wall-mounted split high on a wall in each room (its condenser outside), never ceiling cassettes.
  - the toilet apart from the bath; the bath with its wash room (senmenjo, the washing machine); steep stairs (rise up to 0.23 m, tread 0.15 m, Building Standards Act for houses).
- Not yet: rooms with walls of their own (bedrooms, the bath, a closed kitchen) wait for walls inside the room (INTERIORS_PLAN.md item 5); upstairs floors.

**Laundromat**
- **Machines:**
  - dryers stacked along the perimeter walls;
  - big washers along the walls too;
  - small washers back to back in the middle on plumbing bulkheads (a 0.6–0.9 m chase between rows);
  - a 0.6–0.9 m service chase behind the dryer wall, with its door from the utility room.
  - as built: the dryers run flush into the back corner (no door at their back end), the slack at
    the front by the door for the detergent, change and vending machines.
- **Aisles:** 1.5 m with machines on one side, 2.1 m with machines on both sides.
- **Folding tables:** one per 4 dryer pockets, across from the dryers.
- **Also:** seating, vending, change. Mostly unstaffed (at most a change counter).
- **Back:** utility room 9–14 m², one restroom.
- **Accessibility (code, ADA):** 2 accessible washers and 2 accessible dryers.

## 5. Objects these rules need

All built (2026-12-18 to 12-20). The families this guide asked for are in the catalog:
FURNITURE_GUIDE.md 6.36 stairs and hatches, 6.37 door and wayfinding signs, 6.38 screens, 6.39 service
stations, 6.40 building services; and the new kinds on existing families (charbroiler, pass, dish
tables, overshelf, bar wells, keg box, walk-in front, bottle keep, corner basin, banker pod, coin
counter, finishing forms, bagger, dry-cleaning machine, carts, washer bulkhead). A rule here that needs
a piece the catalog lacks: add the piece there first (FURNITURE_GUIDE.md section 12), then the rule.
