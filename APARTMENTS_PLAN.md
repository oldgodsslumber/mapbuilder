# Apartments over shops: the plan

Status 2026-12-24: **steps 1 to 5 built: the stairs, the flats' walls and doors, and their furniture are in the
app.** (Steps 1 to 4 approved by the user.) The pieces: HOME_FURNITURE_LIST.md. How a flat is furnished: section 9.

The user's decisions:
- Every apartment can be walked into. No fake doors, none locked for lack of a room.
- They need a staircase up.
- The flats are laid out by a truly modular system that uses what the shops taught us, not by one
  recipe per kind of flat.
- As everywhere: laid out and saved once when placed; players never see through walls; inside matches
  outside; no wasted floor; places differ.

Flats come before houses: they are smaller, have no yard, cellar or roof rooms, and the same rooms and
rules then build the houses (HOUSES_PLAN.md, whose needs for walls, floors and household style this meets).

## 1. What there is today

- 153 building types have a shop front and can have two or more floors. The colonial ones
  (`northeast-colonial-shop`, `nec-village-row`, `nec-tavern`) are 2 or 3 floors, 10-24 m wide, 10-14 m
  deep, 3.5 m floor to floor, in shops about 6.5 m wide.
- Upstairs is painted windows. No street door to a stair, no stair at the back.
- Not all 153 are flats: department stores, malls, Tokyo's stacked bars and eateries, office blocks.
- Already working: cellar stairs you walk down (`I.cellarOf`, `W.setRoom`), an unused `up` stair piece
  (js/furnish-stairs.js), rooms inside rooms (`out.inset`: walls, doors, rooms), several rooms standing
  at once, layouts baked at placement, `BACK.*` rooms that fit any rectangle.
- Limits to lift: a layout is one floor (W x D x H); the 3D view cuts 16 openings and 4 pits at once, and
  a two-bedroom flat has about 6 windows; a room's key is its building and shop, with no floor or flat.

## 2. The stair comes first

One plan for the whole building, made in this order, so that upstairs and downstairs agree:

1. **The stair's strip.** A street door of its own (a solid or half-glass door, a number, bells and
   mailboxes) between two shops or at one end, and a straight flight along the party wall behind it. It
   takes 1.2-1.3 m of frontage, walls included.
   - At 3.5 m a floor and the code's step (0.178 m rise, 0.279 m tread) the flight is 20 risers, 5.3 m
     long; with a landing at each end about 7.5 m, which fits the 10-14 m depth. Older buildings are
     steeper and shorter (about 0.2 x 0.25 m, 4.3 m).
   - The third floor's flight stands over the first; a landing hall runs beside it to reach its foot.
2. **The shops** share what frontage is left. A shop that would fall under its smallest width gives up
   its place to a wider neighbor.
3. **The landing** on each floor, a flat's door each side.
4. **The way out at the back**, where the building has one: a rear stair or porch, by pack.

One street stair is right for these: the code allows a single exit for apartments up to 3 floors with no
more than 4 a floor.

## 3. How a floor is divided

- The landing splits the floor. Each flat should reach both the front and the back, for light at both
  ends: at 13 m wide, two flats of about 65 m2; at 24 m, two large ones, or four, front and back.
- Flats are cut from the real front and side windows. A wall never meets a window, and every flat gets
  enough of them. The back wall's windows follow the plan instead.
- The mix is rolled per building: studio, one, two or three bedrooms, by size. Some are the shopkeeper's
  own, joined to the shop by a back stair.

## 4. The modules

**A room module** is data, not a drawing. It says:

| It says | Example: bath |
|---|---|
| Sizes it works at (least, best, most) | 1.5 x 2.1 to 2.4 x 3.0 m |
| Light | none needed |
| Water | needs the plumbing wall |
| Joins | the hall or a bedroom; never the kitchen or living room straight on |
| Doors | one, 0.76 m |
| Must hold | toilet, basin, tub or shower |
| Furnishing | its own rules, from the wall lengths left |

The set: entry, living, kitchen (galley, one wall, L, eat-in), dining, bedroom, bath, half bath, hall,
closet, laundry closet, study, studio room. Japan's (genkan, LDK, tatami room, separate toilet and bath)
are more modules, not another system.

**Putting a flat together:**

1. List its rooms from its size and household.
2. Place the plumbing wall: kitchen and bath back to back, over the ones below, near the shop's own.
3. Rooms that need light take the window walls: living at the street or the back, bedrooms on the other.
   Entry, bath, closets and hall take the dark middle.
4. Join them with the least hall. Railroad flats, room through room, are allowed where the pack has them.
5. Stretch the rooms to fill the flat: every leftover becomes a closet, a deeper room or a nook, never a
   dead space.
6. Make several arrangements, throw out any that break a rule, and roll among the good ones.

**Furnishing** uses the home furniture there is, and the shops' lessons:

- a set is placed as a set (table and chairs, bed and nightstands);
- what a room cannot do without goes in first;
- one kitchen's cabinets, one bath's fixtures and one flat's trim match; what is on them varies;
- no bare walls;
- the household (who lives there, how tidy, what taste) is rolled per flat, so two flats with one outline
  still differ.

## 5. Drawing and walking

- A flat is a room like a shop's, with its floor's height and its own key (building, floor, flat). Its
  layout is baked when the building is placed.
- Only the flats near you stand; the others keep painted windows. Behind a closed door, a flat waits
  until you are on its landing. The floor above and below are not drawn from inside.
- The stairs and landing load with the building's nearest room, so the street door always opens.
- Walls, floors and ceilings block every player's view. The GM's overhead view hides floors above the
  one looked at.
- Painted windows show the same rooms the flat has behind them.

## 6. Checks (a test, before any furniture)

- Every flat is reached from the street on foot, and every room of it, at the walker's true width.
- Every bedroom and living room has a window; no wall meets one.
- Every flat has a kitchen and a full bath; the bath and kitchen share the plumbing wall.
- No room under its least size: 2.13 m (7 ft) the narrowest, 6.5 m2 (70 sq ft) for a bedroom, 11.1 m2
  (120 sq ft) for one main room.
- Nothing left over: every square meter is in a room.
- Head height 2.03 m everywhere on the stair.
- The shops below still pass all of theirs.
- 200 rolled buildings: the share of arrangements that repeat stays under a set limit.

## 7. Order

Each step is shown before the next begins.

1. **Finish the research:** real floor plans of flats over New England main-street shops, stair, bath
   and kitchen clearances. (Confirmed: the single-exit rule, the least room sizes, steps of 7 in at most
   by 11 in at least, 80 in of headroom, 36 in of width, a toilet's 15 in each side and 21 in front. Not
   confirmed: the 5 x 8 ft bath and how steep the older stairs are; 0.196 x 0.254 m is used.)
2. **Floor plans only, on paper:** the generator with no 3D, for the colonial types, drawn as flat plans
   for the user to look at. The cheapest place to get the layouts right. **Drawn:** js/flats.js
   (not loaded by the app), tools/flat-shells.mjs, tools/flat-plans.mjs. Over 120 buildings: 325 flats, all
   passing its rules, 258 arrangements, 7% of the floor in halls. A window in a hall is fine (user, 2026-12-23).
3. **The way up:** the street door and stair, an empty upper floor, walking up and down. Built (js/upstairs.js,
   `resolved.stair`, tests/upstairs.mjs) for buildings placed or rolled again from now on. The ground floor
   behind the flight is closed off for now, no shop's.
   **The flats' walls and doors** are built too (js/upstairs.js `dressFloor`): planned round the building's own
   windows at the back as well as the front and sides, saved with the building (js/room-bake.js `Bk.flats`, unit
   `up`), a color a flat, tile in its bath and most kitchens, every door opened with E. No furniture yet.
4. **Walls and doors of the flats,** every one walkable, bare. Done, approved 2026-12-23.
5. **Furnishing,** module by module: bath and kitchen, bedroom, living, the rest.
6. **The other US packs' flats,** then Japan's, with each type marked for what is over its shop: flats,
   offices, more store, or the shopkeeper's home.
7. **Taller blocks:** a lobby, an elevator, corridors.
8. **Houses,** on the same modules.

## 8. Existing buildings

The stair takes a strip of a shop, so it cannot be slipped into a building already placed: its shop has
to be laid out again. New, rerolled and rezoned buildings get an upstairs. For those standing, an "Add
the upstairs" button on the building's panel would lay out its ground floor again and keep its look
outside but for the new door. "Redraw with today's version" would not do it: that changes only the drawing.

## 9. How a flat is furnished (step 5)

js/flat-furnish.js is the engine, js/flat-rooms.js one function a kind of room. `MB.flatFurnish.floors(flats, sh)`
adds to each flat its `home` (who lives there: taste, household, how tidy, how rich, woods, metal, cloths), its
`pieces` and the short walls a built-in tub needs. It runs once, in the worker, when the building is placed, and is
saved with the plan (js/room-bake.js); flats saved before there was furniture get theirs inside the same walls.

- **Order:** bath, kitchen, living, bedrooms, dining, study, closets, hall; then every room's lights, curtains,
  switches, heat and walls. In a room: what it can't do without, then what goes with that, then the small things.
- **Every piece is tried on the room's own plan** (`free`, `joined`): no door blocked, no glass covered, and someone
  0.5 m wide still gets from every door to everything used.
- **Lights:** each room has its own, always on: no daylight comes in from the map.
- **Walking in:** js/interiors-live.js builds the floor you are on in the background, then the ones next to it, one
  mesh a material per flat, and lets go of floors two away.
- **To add a kind of piece:** its family in the catalog, then a line in the room's function in js/flat-rooms.js.
- **To add a kind of room:** a module in js/flats.js, its function in `FF.rooms`, its place in `ORDER`.
- **Checked by** tests/flat-furniture.mjs (no browser, about a minute) and tests/upstairs.mjs (walked).
