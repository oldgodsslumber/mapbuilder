# Big-box interiors

Status: all five kinds built 2026-12-21 (supermarket, discount, electronics, home center, warehouse club). Waiting: the home center's fenced garden center outside, Japan's own big boxes. Research: research/bigbox-interiors.md (sourced; UNSOURCED items marked there).

## The user's direction (2026-12-21)

- **Single objects, goods built in.** Every merchandise fixture is one mesh with its goods baked
  into it, all fake: a produce stand is one mesh with its stack of oranges; a gondola section is one
  mesh with its cereal boxes (fewer, bigger boxes are fine); a glass case is one mesh with the video
  games on its shelves behind the glass. Big boxes first; the same trick serves elsewhere.
- **Reuse the home furniture as merchandise.** The sofas, beds, case goods and appliances built for
  homes (and the ones already here: `lounge`, `bed`, `homegoods`, `homekitchen`, `laundry`) appear
  as stock: a Target-style store has a furniture section of sofas and couches; a Best Buy-style store
  has rows of refrigerators, washers and dryers. Different stores show different things from one
  object budget.

- **The vestibule is the loading airlock.** Virtually every big box has an outer pair of double
  doors, a vestibule, and an inner pair. Walking into the vestibule loads the store and unloads the
  rest of the world (and the reverse on the way out): the store gets the whole frame budget while
  you are inside, and nothing outside needs to be seen through the inner doors (the vestibule's own
  glass shows the lot only from inside the vestibule). Build: the vestibule as a room of its own
  across the entry (about 3-4 m deep, the entrance's width), outer doors = the building's front
  door, inner doors into the sales floor; js/interiors-live.js swaps world <-> store on crossing
  the vestibule's midline, never while a door between is open in view.
- **Every store looks like the real thing.** A grocery store gets several real aisles, each its own
  category (cereal, canned goods, pasta and sauce, baking, snacks, drinks, paper goods, cleaning,
  pet), smaller than a real store but never generic. That is always the standard here.

## The problem

Big boxes (11 types, `character: 'bigbox'`) are 40-54 m wide, 34-48 deep, one storey, 7.5 m to the
deck. Interiors today cap a room at 20 x 18 m and 4.2 m high (js/interiors.js I.fromBuilding), so a
big box stays painted. Real stores are 4-6x bigger than ours (Target ~11,700 m2, Costco ~13,600, a
supermarket ~3,900); ours (1,360-2,590 m2) match the small formats (Walmart Neighborhood Market,
Target small, DOE's stand-alone retail reference building at 2,319 m2).

**Rule: fixtures and aisles at true size; fewer departments and lanes, never shrunk ones.**

## Kinds (rolled once per building, by pack odds)

| Kind | Share (suggested) | What a walk-around shows |
|---|---|---|
| supermarket | most (US has ~45k vs ~6.6k discount GM) | produce at the entry, refrigerated walls at the back and sides, 1.98 m center aisles of 1.83-2.13 m gondolas, deli/bakery service cases, 3-6 checkstands + self-checkout |
| discount general merchandise (Target style) | some | racetrack power aisle, apparel racks, gondolas, a home section of sofas and beds (the home furniture reused), a small grocery wall, 4-6 lanes |
| electronics and appliances (Best Buy style) | some | TV wall, glass cases of games, computers on tables, rows of refrigerators, washers, dryers (the home appliances reused) |
| home improvement | some (suburban/rural) | 4.5 m pallet racking with 3.66 m aisles, lumber, a fenced garden center outside a side wall |
| warehouse club | few, only on the largest lots | pallet racking throughout, pallets on the floor, coffin freezers, a cooler room |

## Building blocks

1. **The big room.** `I.fromBuilding` gets a big-box path: one sales floor up to 54 x 48, H to the
   deck (7.5), a back-of-house strip across the rear (12-15%: stockroom, receiving with the dock
   door, baler/compactor, break room, office, restrooms), joined by double impact doors.
   Inside = outside: dock door and compactor match js/view3d.js's rear; RTU count ties to the roof.
2. **Fixtures (new furniture families, F.family + furniture-check):** gondola runs with end caps
   (sections 1.22 m, heights 1.37/1.83/2.13), pallet racking (2.74-3.05 m bays, 1.07 m frames, beam
   levels), multideck open case (2.25 h, 1.09 d), glass-door reach-in run (0.76 m doors), island
   coffin freezer, produce table, apparel round/4-way, checkstand (3.5-4.5 x 1.25) with lane light,
   self-checkout unit, service case. Existing families reused where they fit (shelving, cooler).
3. **Performance (the real risk).** A store is thousands of shelf facings. Gondolas and racks are
   built as **runs** (one merged mesh per aisle, goods as a texture/instanced band at LOD1), lights
   as instanced high-bays on a 4-6 m grid, and the interior only builds when you are inside or at
   the door (interiors-live already does that). With the vestibule airlock the store has the frame to itself;
   target one frame under 16 ms on the user's machine (headed Chrome on Marblehead.mappy).
4. **Recipes** `RECIPES.bigbox` with the four kinds above, venue-style like the others.

## Steps

1. **Spike (go/no-go):** the big room + one gondola-run family + high-bay grid in one supermarket;
   measure walk frame time headed. If too slow, the merge/instancing approach changes before more.
2. Supermarket recipe complete (the most common), tests (layout clean, reachable lanes, BOH door,
   inside = outside dock).
3. Discount general merchandise.
4. Home improvement (+ garden center as an outdoor fenced yard on the lot).
5. Warehouse club.

## Progress

- **Supermarket built (2026-12-21)** `RECIPES.bigbox` (js/interiors.js), US only (a non-US big box
  has no room yet: Japan's roadside stores wait on their own kinds). The front: an entry vestibule
  (4.8 x 3.6, a low lidded box, glass auto-sliders both ends), self-checkout (two rows of three),
  staffed checkstands (family `checkout`, js/furnish-utility.js), produce bins and the bakery
  (deck ovens, pan racks, the cases) by the door, gondola aisles by category (drinks, snacks,
  cereal, pasta, canned, baking, paper, cleaning, pet; js/furnish-shelving.js goods kinds), the
  far wall's frozen reach-ins, dairy multidecks along the back partition. Back of house: stock
  racks, a pallet jack, the manager's office, a break room (kitchenette, lockers, vending, table),
  two unisex restrooms. Open steel deck, joists, girders, linear lights; window film.
  About 800 pieces; it builds in ~4.3 s spread over frames (longest frame ~33 ms).
- **Discount store built (2026-12-21)**, a kind of `RECIPES.bigbox` (js/interior-kinds.js
  I.VENUES.bigbox: supermarket 64 / discount 36 in most US looks, rolled once from the seed). The
  same front end and back of house; a 3.2 m racetrack round the middle's 1.8 m gondolas (toys,
  housewares, linens, health and beauty, snacks, drinks, paper, cleaning, pet); outside it on the
  door's side apparel (wall bays, round and four-way racks) at the front and the furniture corner
  behind (sofas against the wall with coffee tables and floor lamps, queen beds with nightstands
  facing the racetrack: the homes' own families as stock); health and beauty then the freezers on
  the far wall; dry grocery and the drink coolers along the back partition. New shelf goods:
  toys, housewares, linens.
- **Electronics store built (2026-12-21)**, the third kind (odds 14 in most US looks). Research
  was thin (a wall of TVs, appliances brought forward); the rest is UNSOURCED. The TV wall on the
  back partition (two rows of wall sets playing a demo landscape over media consoles), the
  appliances on the door's side (refrigerators down the wall; an island of ranges and dishwashers
  facing them, washers and dryers on its racetrack face), laptop and phone demo tables by the front
  (apparel `table` demo `laptops`), an island of locked video game cases (display goods `games`),
  accessory gondolas (goods `electronics`), staffed registers only.
- **Home center built (2026-12-21)**, the fourth kind (odds 14 suburban, 30 farm, 26 lodge, 2
  urban). Pallet racks (new rack kind `pallet`) the signature: double rows running back with 3.2 m
  aisles, bagged goods along the back partition, lumber down the far wall (stopping short of the
  back corner, the restrooms' doors); the appliances along the door's wall; a band of hardware
  gondolas (shelf goods `hardware`) across the front. The fenced garden center (outside the box,
  research 4) is not drawn yet: it needs the lot (inside = outside).
- **Warehouse club built (2026-12-21)**, the fifth kind, only on boxes of 1,800 m2 or more (odds 5-12).
  Polished concrete; pallet racks to 5 m in double rows with 3.7 m aisles; the walk-in coolers'
  glass fronts along the back partition (dairy, frozen); jewelry cases and laptop tables by the
  way in, island rows of coffin freezers behind them; low tables of folded apparel and books across
  the middle's front; a rack row down the far wall. Department order UNSOURCED.
- **The look:** the deck and joists painted white, cool-white strips, a department color round
  the walls to 4.2 m.
- **The airlock (js/interiors-live.js, js/view3d.js V3.setWorldHidden):** a big box's room is
  built only once you reach its walls (4 m) and let go once you step 6 m away; past the vestibule
  (3 m in, 5 m clear of every exit) the world outside is hidden, shown again as you come back.
  Headed walk: 8.3 ms a frame inside either way (the refresh cap).
- Scratch check: tests/walk-bigbox.mjs (not committed); interiors-check rolls big boxes at their
  own sizes, 40 rolls.

## Next (agreed 2026-12-21)

0. **Before more kinds (the lessons, INTERIORS_GUIDE.md 1.7d-1.7h):**
   - **A shared layout kit.** All five kinds are the same zones (the front end, the back
     partition, two side walls, a department zone on the door's side, rows of runs in the middle,
     the racetrack round them); the gondola-row loop is copied four times and the rack-row loop
     twice. Pull those into helpers so a kind is mostly a list of what goes in each zone, with the
     per-store variation (1.7e: zone order, mirror, department order, fixture style) rolled in the
     kit, so two stores of one kind never look like copies.
   - **Stock seeds** for shelving, coolers and display cases (FURNITURE_GUIDE.md 3, "Stock"), so
     one rolled fixture is reused with different contents per bay.
   - **A headed performance walk through the biggest home center** (~95 pallet-rack bays): measure
     before adding content. The supermarket walk only showed the refresh cap.
1. **The home center's garden center:** a fenced yard outside one end wall with its own checkout
   (research 4: 15-20% of the footprint), drawn on the lot so inside = outside (its door through
   the end wall, the fence and canopy in js/view3d.js / the pad).
2. **Japan's big boxes:** their own kinds (the roadside drug store, the home centre, the roadside
   supermarket, the bowling and karaoke box), researched first; until then a non-US big box has no
   room.

## Open questions for the user

- Approve the four kinds (or fewer: supermarket + discount only first)?
- Pack odds: one kind per region (e.g. Japan's big boxes are a different thing: a supermarket/
  home center — keep Japan out for now)?
- Mall/plaza tenant units and the other closed rooms come after this, as agreed.
