# Back rooms: kitchens, stock rooms and restrooms

> **Status 2026-12-19:** done (phases A and B, every recipe). Kitchens since got the dish pit, walk-in, stores and bussing (tests/kitchen-fill.mjs) and building services (INTERIORS_GUIDE.md 1.8).

The diner, cafe and konbini rooms (INTERIORS_PLAN.md) stop at a back door that opens on a dark
passage. Real ones go on: a diner has its kitchen, a konbini its stock room behind the cooler
wall, and every one has restrooms. This plan adds them in two phases. The first is the objects
(families in the furniture catalog, built and checked the way FURNITURE_GUIDE.md asks). The
second is the rooms: interior walls with doors, then a recipe for each back room.

The user asked for it on 2026-12-17: "Convenience stores have store rooms. Diners have kitchens...
Industrial shelves, Boxes, Bathrooms. These need to be added in a new object phase."

## Phase A: the objects

Status (2026-12-17): built. rack, stock, restroom and kitchen are in the catalog (FURNITURE_GUIDE.md
sections 6.24 to 6.26), each clean at 600 rolls and reviewed on sheets. Phase B is next.

Four families, each through section 12's checklist:
- real sizes in section 7;
- L0 and L1 from one builder;
- `tests/furniture-check.mjs <family> --rolls 600` clean;
- a review sheet looked at.

The files are js/furnish-backroom.js (A1, A2), js/furnish-restroom.js (A3) and
js/furnish-kitchen.js (A4), loaded after js/furnish-sets2.js wherever the catalog is (furniture.html,
interiors-live SRC, the checker).

### A1. Industrial shelving (`rack`)

| Kind | What | Size (w × d × h, m) |
|---|---|---|
| `wire` | NSF wire shelving: four round posts with leveling feet, wire shelves on split sleeves, 3–5 levels | 0.61–1.83 × 0.36–0.61 × 1.37–2.13 |
| `mobile` | the same on casters (a speed rack's cousin) | 0.61–1.52 × 0.46–0.61 × 1.40–1.90 |
| `boltless` | steel angle posts, riveted beams, particle-board decks, 4–5 levels (also the Japanese steel rack) | 0.91–1.83 × 0.46–0.61 × 1.52–2.13 |
| `dunnage` | a low slotted platform for cases and sacks off the floor | 0.91–1.52 × 0.46–0.61 × 0.20–0.30 |

- **Slots:** finish (chrome, epoxy green, black, gray, white); goods (boxes, cans, sacks, bottles,
  crates, mixed, none).
- **Styles:** kitchen (wire or mobile in chrome or green; cans, sacks, boxes), stockroom (boltless or
  wire; boxes, crates, bottles), konbini (gray boltless, white wire; boxes, crates, bottles),
  storeroom (anything).
- **Stock:** the stock family's boxes and cans, laid out from the spec's seed the way shelving
  stocks its shelves. L1 is one block per level round the goods (F10). Stocked levels go in
  `meta.shelves`.

### A2. Stock and handling (`stock`)

| Kind | What | Size (w × d × h, m) |
|---|---|---|
| `cartons` | a stack of corrugated cases, mixed sizes, taped, a few with printed panels | 0.4–1.2 × 0.3–0.8 × 0.3–1.6 |
| `pallet` | a 1.22 × 1.02 wood pallet (0.14 high), cases stacked and wrapped, or bare | 1.02–1.22 × 1.02–1.22 × 0.14–1.6 |
| `crates` | stacked plastic crates: beverage cases (bottles showing), milk crates | 0.33–0.46 × 0.33–0.46 × 0.3–1.5 |
| `totes` | Japanese folding containers (orikon), stacked or nested | 0.53 × 0.36 × 0.3–1.2 |
| `cage` | a roll cage (the konbini's delivery cart): mesh sides, casters, crates in it | 0.65–0.85 × 0.6–0.8 × 1.6–1.8 |
| `handtruck` | a two-wheel hand truck standing on its nose plate | 0.45–0.55 × 0.45–0.55 × 1.15–1.30 |
| `bin` | a 32-gallon round can with a lid, or a recycling bin | 0.5–0.6 round × 0.75–0.85 |
| `bucket` | a mop bucket with its wringer and mop | 0.4–0.45 × 0.6–0.65 × 0.9–1.0 |

- **Slots:** brand colours for crates and totes; load (empty, part, full) for the pallet and cage.
- **Styles:** stockroom, konbini, kitchen.

### A3. Restroom fixtures (`restroom`)

| Kind | What | Size (m) |
|---|---|---|
| `toilet` | tank or flush valve (commercial), elongated bowl, seat and lid; `washlet` (Japan) adds the seat unit and its side panel | seat 0.38–0.48 high; 0.36–0.50 × 0.68–0.76; tank top 0.74–0.80; flush valve pipe to 1.0–1.1 |
| `urinal` | wall-hung, with its flush valve | 0.36–0.46 wide × 0.30–0.36 deep; rim 0.43–0.61 high |
| `lavatory` | wall-hung basin, pedestal, or a vanity top with one to three basins; faucet | rim 0.78–0.86; vanity 0.6–2.4 × 0.53–0.6 |
| `mirror` | framed or plain, on the wall over a basin | 0.45–1.8 wide; bottom 0.95–1.0, top 1.8–2.0 |
| `accessories` | paper towel dispenser or hand dryer, soap dispenser, paper holder, grab bars | wall: towel bottom 1.0–1.2; holder 0.6–0.7; bars 0.84–0.91 |
| `stall` | a toilet partition: two side panels on pilasters, the door with its latch, 0.3 m off the floor | 0.86–1.52 wide × 1.45–1.6 deep; top 1.75–1.85 |
| `changer` | a fold-down baby changing station, closed, on the wall | 0.86–0.9 × 0.1 (closed) × 0.55; bottom 0.8 |
| `mopsink` | a floor basin with a wall faucet and its hose | 0.6–0.9 square × 0.25–0.3 |

- **Slots:** finish (white vitreous china, almond); metal (chrome, stainless, black); panel colour
  for stalls; dryer or towels.
- **Styles:** diner, cafe, konbini (washlet, a baby seat in the stall), staff.
- **New material:** `china`, a vitreous glaze (very low roughness, a soft sheen, a faint
  craze-free relief).

### A4. Kitchen kit (`kitchen`)

| Kind | What | Size (w × d × h, m) |
|---|---|---|
| `worktable` | stainless prep table: top with a rolled front edge, an undershelf, legs with bullet feet, optional backsplash | 0.76–2.44 × 0.61–0.91 × top 0.86–0.91 |
| `sink3` | a three-compartment sink with two drainboards, backsplash and faucets | 1.5–3.0 × 0.6–0.76 × rim 0.9 (splash to 1.1–1.2) |
| `handsink` | a wall-mounted hand sink, its soap and towel dispenser | 0.3–0.45 × 0.3–0.4 × rim 0.86 |
| `range` | a 4–10 burner range on an oven, its backguard and shelf | 0.6–1.5 × 0.76–0.86 × top 0.91 (backguard to 1.4–1.5) |
| `reachin` | a solid-door stainless reach-in fridge, one to three doors | 0.7–2.1 × 0.76–0.86 × 2.0–2.1 |
| `prepfridge` | a sandwich prep table: a cold rail of pans under a lid, doors below | 1.2–1.8 × 0.76–0.86 × 0.9–1.1 |
| `dishmachine` | a door-type dish machine, the hood down | 0.64–0.7 × 0.7–0.76 × 1.5–1.7 |
| `walkin` | the front of a walk-in cooler: insulated panels, the door with its strip curtain and handle | 1.8–3.0 × 0.1–0.15 (front only) × 2.2–2.4 |

- **Styles:** diner, cafe, konbini (handsink, reachin, walkin only).
- The diner's griddle, fryer and hood stay in `equipment`.

## Phase B: the rooms

Status (2026-12-18): B1–B3 built for the diner, cafe and konbini, as one accessible restroom each.
Later the same day: the bank (the vault as its own room behind thick walls, its door the vault door
standing open in the hall's back wall; the back office; a staff restroom), the bar (the cellar; a
men's and women's pair when the zone is wide, else one), the dry cleaner (the pressing room) and the
coin laundry (no back zone). Not every place has a pair: only the bar asks for one
(`out.restroom.pair`). The diner keeps its back line as it is (no pass window), and the konbini keeps
its one customer restroom off the shop floor. interiors-check is clean at 200 rolls a recipe; room-sheet has a view in each back room.

Update (2026-12-18, later): restrooms cut to a person's size, by region.

- **America.** A restroom is 1.7 × 2.2 m off the partition (`REST_W`, `REST_D`). A deeper zone keeps a closed
  chase behind it, a doorless and unlit room of kind `chase` for the pipes. A small bar, diner or cafe
  with no back zone gets a 1.6 × 1.9 m restroom carved out of a back corner of its front room
  (`corner`, `WC_W`, `WC_D`). A compact restroom has no urinal, and its lavatory sits on the wall
  away from the door's swing.
- **Japan** (`room.region 'jp'`). A toilet room is 1.05 × 1.45 m (`JP_WC`), with a 0.7 m door and a
  washlet on a tank toilet, whose hand basin serves as the sink. There is no men's and women's pair.
- **How often.** An American bar or diner always has a restroom, and a small cafe about half the time.
  A small Japanese place (under 60 sq m) has one about half the time (`wantsWC`); its customers go
  to the station's or the konbini's. When a back zone has no restroom, the back room takes the
  zone's whole width.
- tests/room-schemes.mjs checks the rates, the sizes and the washlets.

What changed from the sketch below:

- `plan.walls` are boxes `{x0, y0, x1, y1, z0?, caps?}` (z0: a header, over the konbini's
  walk-in), not runs; inner doors carry `wi` (their wall), `swing` and `at` (every door's middle).
- The restroom opens off the front room through the partition; the back room is the other side
  of a cross wall, its own door also in the partition, the back exit on its back wall.
- Back-room walls are their own shell key (`backwall`, plain paint); floors per room as
  `floor:<material>`. The world package carries rooms, walls, door kind/at and piece room
  (formatRevision 4).
- Left: interior-walk through the kitchen door, the Godot side (floor keys, backwall, doors' at).

### B1. The plan gains rooms

`I.plan` splits the building's depth when there is room for it. The front room is the one the
recipes lay out today. The back zone is behind a partition wall at y = Df, its depth Db =
clamp(0.3 D, 2.6, 5.5), and only when Df stays at least the recipe's minimum (diner 7, cafe 5,
konbini 6). Otherwise the room stays one room with its back door on a passage, as now.

- `plan.rooms`: `[{ id, kind: 'front' | 'kitchen' | 'stock' | 'restroom', rect }]`.
- `plan.walls`: interior wall runs `{ a: [x, y], b: [x, y], doors: [index] }`. Their doors join
  `plan.doors` with `wall: 'inner'` and a position on the run.
- The back zone is cut across x: the kitchen or stock room, then one or two restrooms. Each
  restroom is about 1.7 × 2.2 m, or 2.2 × 2.4 accessible, opening off the front room near the
  back. In a konbini the staff restroom opens off the stock room. The back exit moves to the
  kitchen's or stock room's back wall.
- I.problems checks every room separately (pieces inside their own room). The reach check floods
  through doors: the restroom fixtures from the front door, the kitchen kit from the kitchen
  door.

### B2. The shell

- I.shell draws each interior wall as both faces with a top and its door holes. The door leaves
  come from the same door code: a plain door, swinging into the back room.
- A restroom's walls take a tile wainscot to 1.2 m (a new shell part, `tile`), with a tile floor:
  the room's floor material is per room now (`rooms[i].floorMat`).
- I.solids adds the interior walls, with gaps for open doors.
- interiors-live, the walker and the Godot export need nothing new beyond the doors: interior doors
  are E doors, never automatic.

### B3. The recipes

- **Diner kitchen:**
  - along the back wall: the range under the hood, the fryer, a worktable or two, the
    three-compartment sink and its dish machine;
  - a hand sink by the door, a reach-in and a prep fridge, wire racks of cans and sacks;
  - the floor is quarry tile.
  - The back line stays in the front room. Its pass looks through to the kitchen later (a pass
    window in the partition is a B2 option).
- **Konbini stock room:**
  - the walk-in behind the cooler wall: the reach-in run's back, as a walk-in front with its door
    in the stock room;
  - steel racks of boxes and crates, totes and a roll cage by the back door;
  - a desk corner (a worktable and the safe, later);
  - the staff restroom; the customer restroom opens off the shop floor.
- **Cafe back room:** wire racks, boxes of cups and beans, a three-compartment sink and a hand
  sink, a reach-in; one restroom.
- **Restrooms** (any recipe): one accessible single (toilet, grab bars, lavatory, mirror,
  dispensers, a changer in some), or a men's and women's pair when the room is wide (stalls and
  urinals in the men's when it is big enough).

### B4. Checks and review

- interiors-check rolls every recipe with back rooms: no problems, every room reachable.
- room-sheet shows the back rooms (a top view and one shot in each).
- interior-walk walks through the kitchen door.
- The Godot check walks into the back room.

## Order

A1 → A2 → A3 → A4 (each checked and reviewed), then B1 + B2 with the diner, then the konbini and
the cafe.
