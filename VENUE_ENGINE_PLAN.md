# Venue engine plan

Status: **design agreed with the user 2026-12-23. Part 1 works up to its last step; part 2 is built through phase 6, and the app builds with it since 2026-12-24.**

How the app uses it: `node tools/venue.mjs test <id>` then `add <id>` writes the type into
js/venue-defs.js; js/interior-kinds.js makes it a kind of bar with its regions' odds; js/interiors.js
`I.plan` has js/venue-furnish.js build it; js/room-bake.js saves it, with what its neighbors must differ
from. A bar the packs call only 'bar/tavern' rolls the new places too (`K.openBar`); one named a pub, a
sports bar or a type's own venue keeps its name. A room it can't build (the very smallest) becomes
another kind of bar. The old venues move over a trade at a time (phase 7, which says how).

## Two parts, one set of rules

**The rules are code: `js/venue-rules.js`.** This file says why and in what order; it holds no rule.
Where the two differ, the code is right.

| | Part 1: the maker | Part 2: the builder |
|---|---|---|
| **Does** | creates a new *type* of place | builds each place on the map from a finished type |
| **Runs** | when Claude adds a type | when a building is placed |
| **Is** | `tools/venue.mjs`, types in `venues/<id>.json` | js/venue-carve.js, js/venue-furnish.js (the second to write) |
| **On a broken rule** | refuses the type and says why | tries again, by the fallbacks below |
| **Test** | tests/venue-maker.mjs | to write |

`node tools/venue.mjs next <id>` names the one thing to do next: research, size, where, areas, must-haves,
style, extras, fits at every size, objects built, tested. `add` is the only way into the app, and it
refuses a type with any step undone.

"The order" below is part 2's.

Today each kind of place has its own layout code: 18 recipes in js/interiors.js, each explained at
length in INTERIORS_GUIDE.md. That is too slow and too unreliable for the number of venues wanted.
This replaces it with one engine. A venue becomes a short definition made of **areas** (a kitchen, a
bar, a dining area, a hostess area), and code applies the rules.

- **Code decides** everything with a right answer: what fits, spacing, access, counts, matching.
- **Judgment fills in a form:** what a place needs, its character, where it belongs. The form is
  checked by code too.
- INTERIORS_GUIDE.md becomes background reading: research and reasons, not the process.

## The order

| # | Step | What happens |
|---|---|---|
| 1 | **Region** | Load the region's rules and odds. |
| 2 | **Space** | Take the size, front door, windows, back door and stairs from the building. |
| 3 | **Venue** | Roll among the venues that fit, by the region's odds, steering away from what is next door. A purpose-built place (a drive-through) works the other way: the venue sets the building's size. |
| 4 | **Areas** | List the venue's areas: required, optional by size or chance, and repeats in a large place. |
| 5 | **Carve** | Divide the space into those areas. Put up walls and doors. Reserve the walkways. |
| 6 | **Style** | Roll the venue's overall style, then fit walls, floor and light to each area. |
| 7 | **Furnish** | Pick each area's layout and place its objects, must-haves first. |
| 8 | **Decorate** | Add decor and vary the contents. |
| 9 | **Check** | Every rule, then the neighbors. On a failure, use the fallbacks below. |

Everything is rolled from the building's seed, once, and saved.

## Areas

An area is a named, reusable piece. Each type is written once and used by every venue. It knows:

- its smallest useful size, and how it grows;
- where it can go: against the back wall, by the front door, along a side, anywhere;
- what it must be next to (a kitchen to its dining area) or kept away from (a restroom door from a
  kitchen);
- whether it is open to its neighbor or walled off, and who may enter (public or staff);
- its objects and their placement rules;
- two or more layouts.

First list:

| Group | Areas |
|---|---|
| **Front** | entry, hostess area, waiting, checkout |
| **Public** | dining, bar, lounge, stock aisles, display floor, workstations, rows facing a front, games, stage and dance floor |
| **Private** | private room (karaoke, office, treatment) |
| **Staff** | kitchen, prep, storage, office, utility |
| **Shared** | hall, restroom |

### Repeats

A place big enough for a second large area can have one, each with everything it needs. A huge
nightclub can have a square bar in one room and a straight bar in another: each has its own staff
space, back bar, stools and way to its stock. Because they are separate areas, they can look
different. The definition says what may repeat and from what size. There is no blanket limit.

## Objects

**Placement rules belong to the object,** so they hold in every layout and every venue:

- **Anchor:** wall, corner, middle of the floor, on another object, or hung. A stove goes against a wall
  under a hood.
- **Clear space:** what must stay open in front, behind and beside it.
- **Access:** who has to reach it, and from which side.
- **Count:** always, above a size, one per so many square meters, or by chance.

**Matching:**

- Connected objects match. A bar, its back bar and its end panels are always the same wood.
- Objects doing the same job in one area match by default (a run of shelves, the stools at one bar).
- Different jobs use different fixtures. A bookstore has wall shelves, floor shelves, spinners and
  tables.
- Different areas may differ.
- A venue can turn matching off (an antique shop, a tea room's odd chairs).

**Variety:** every object type needs several versions. Sets are varied, not single objects: the next
area, or the place next door, draws a different set. Contents vary on every copy.

## Building new objects

Areas come first, then the objects they need, then variations. Code works out the list and its order
from the venue definitions, so nobody has to guess what is missing.

### 1. Work out what is needed

`node tools/venue.mjs needs` reads every area and venue definition, compares them with the
furniture catalog, and lists each object with:

- whether an area can't work without it;
- how many areas, venues and regions use it, weighted by how often those venues appear;
- whether the catalog has it, and how many different looks it has in each region.

### 2. Set the priority

**Areas first,** ranked by how many venues each one makes possible. A bar or dining area serves dozens
of venues; a bowling lane serves one. **Then objects,** in this order:

| Priority | Object | Example |
|---|---|---|
| 1 | A must-have that doesn't exist: the area can't be built | a DJ booth for a dance floor |
| 2 | Exists, but with too few looks, and used widely | bar stools, dining chairs |
| 3 | Optional, but shared by several areas | a coat rack |
| 4 | Flavor for one venue | a mechanical bull |

Within a level, the most used comes first. The user can move anything up or down.

### 3. Build the core object

One good, plain version, finished before any variation starts:

- researched real dimensions and its parts;
- a base shape with fixed points where parts attach, so any variation fits (FURNITURE_GUIDE.md 3);
- its placement rules: anchor, clear space, access, count (see Objects above);
- its connection points, for objects that join (a bar's sections, corner and end), and which materials
  they share;
- near and far detail levels;
- it passes tests/furniture-check.mjs, and its review shots have been looked at.

An area can be laid out and tested with core objects alone.

### 4. Build the variations

| Kind | What changes | Example, a bar stool |
|---|---|---|
| **Shape** | swappable parts | back, seat, legs, footrest |
| **Size** | within real limits | low, counter and bar height |
| **Style** | parts and materials that belong together | dive, lounge, pub, izakaya |
| **Region** | what is found there | a low wooden stool in Japan |
| **Contents** | what it holds | bottles, glasses, menus |

**A new color alone doesn't count as a different look.** The shape or the material has to change.

**How many are enough:** a new place must differ from up to three others (one on each side and the
nearest of its kind). So a main object needs **at least four looks in every region and style that uses
it**, and more for the commonest venues. The script reports anything under that.

### 5. Until an object is ready

- **A must-have is missing:** venues that need it can't be rolled.
- **An optional one is missing:** it is left out and stays on the list.
- Never a stand-in that is the wrong thing.

A changed or added object needs a new catalog version (`node tools/catalog-version.mjs --freeze`), so
furniture already on maps stays as it is.

## Regional rules

One table per region, read by the engine. No venue contains its own "if Japan" code. A region sets:

- spacing (aisles, behind chairs, between tables) and floor area per seat;
- restrooms: how many, how big, or none needed;
- exits, heating and cooling, hoods and other building services;
- odds for venues, optional areas, styles, materials and decor.

Starting values come from INTERIORS_GUIDE.md section 1. For example:

| Rule | US | Japan |
|---|---|---|
| Customer restroom | needed where there is seating | not required; small places often have none |
| Single restroom | 1.7 x 2.2 m, or 1.6 x 1.9 m where tight | 1.05 x 1.45 m |
| Floor per seat, ordinary | 1.1-1.4 m² | 1.65-2.2 m² (about 1.3 m² in cheap places) |

A pack can override its region (Okinawa, a ski village).

## A venue's definition

A file, `venues/<id>.json`: `node tools/venue.mjs new <id>` writes the blank form, and venues/bar.json is a
finished one. `like` starts from another type and lists only what differs. A new area or object is
described under `new`, so a typo is an error and a real need goes on the list to build.

## The final check

**Rules:** must-haves present; nothing overlapping; every door, seat and counter reached from the
entrance; walkways clear; restrooms never reached through a kitchen; exits; no wasted floor; enough
fixtures for the size; no inner wall ending on a window or outside door (`wallHits` in
js/venue-rules.js, which the carver obeys as it places walls).

**Neighbors:** compared with the places on either side and the nearest place of the same kind. It fails
when the same kind of venue has the same arrangement of areas and the same main layout, or when any
neighbor uses the same furniture sets. Exceptions: branches of one chain, and identical units built
on purpose.

- The roll already avoids the neighbors' choices (steps 3, 5 and 7). This check confirms it.
- **Only the new place changes.** One already placed is never altered.

**When it fails,** in order, with a fixed number of tries for each:

1. another layout for the area at fault;
2. another way to carve the space;
3. optional areas dropped, last added first;
4. must-haves only.

**Changing the venue itself happens only in step 3.** The sign and storefront come from the venue, so
it can't change once they are drawn. Step 3 therefore tests that the must-have areas can be carved
from the space before it settles on a venue.

## What the code has today

Read on 2026-12-23:

- **Inner walls and their doors run either way** (since phase 1). A door's `x` is its place along its
  wall, `swing` 1 opens to the wall's higher side, `hinge: 'end'` is its high end.
- **The order is backwards.** `I.plan` furnishes the front room first, then lays out the back rooms
  behind a partition. Rooms inside the front (`extra.inset`, bank offices) are special cases.
- **Finishes are per area** (since phase 1): `plan.areas`, saved with the room. Each has its room, rect and
  `finish` (wall, lower wall, ceiling, floor, light). The recipes make none, and look as they did.
- **The venue roll is on the 2D side** (js/interior-kinds.js, `B.rollInterior`), without the furniture
  catalog. Hoods, roof fans and the back door are decided there too, so the outside matches.
- **The room is one rectangle,** at most 20 x 18 m (`K.roomBox`); big box stores are separate.
- **Placed rooms are saved** (js/room-bake.js), so new code never changes them.
- **Must-haves are checked three ways:** `I.tierLacks`, `I.venueLacks`, `I.restaurantLacks`.

What follows from that:

- Steps 1-5 go in a new file on the 2D side, js/venue-carve.js, with no catalog needed. The kitchen's
  place is then known before the roof fan is drawn.
- Steps 6-9 go in js/venue-furnish.js and return the same plan `I.plan` does now. Walk Around, saving,
  the Godot export and the interior designer keep working from it.
- The areas and choices are saved with the building, for each shop in a row, so neighbors can read them.

## Build order

Each phase ends with something to look at, and leaves the working venues alone.

0. **The maker** (part 1): rules, form, steps, needs list. **Done 2026-12-23,** but for its last step, the
   test build, which needs part 2.
1. **Inner walls and doors.** Doors in walls running either way; wall, floor and light per area.
   *Done when* a test room with doors in both directions can be walked, saved, reopened, edited and
   exported to Godot. **Done 2026-12-23** (tests venue-shell, venue-walk).
2. **Carving.** **Done 2026-12-23, plans approved** (`node tests/venue-plans.mjs bar <folder>`; not yet called by the app). The carver, reading js/venue-rules.js.
   *Done when* floor plans of colored, named areas pass every access rule across all sizes, in the US
   and Japan. No furniture yet. **The user reviews these plans.**
3. **Objects for bars.** (Built 2026-12-23, checks pass; the user's review of the sheets is next. Still under four
   looks: pool tables 3, dartboards 3 in the US and 2 in Japan, jukeboxes 3 in Japan.) What `needs bar` lists, then more looks where they are thin.
   *Done when* the script shows no missing must-have and nothing under four looks for bars. **The user
   reviews the sheets.**
4. **Furnishing, on bars.** (Built 2026-12-23, `js/venue-furnish.js`; checks pass at 15 sizes, US and Japan; the user approved the pictures. Not yet called by the app; HVAC, sprinklers and panels come with that.) Object rules, matching, layouts, styles. Bars come first because they
   cover the hard cases: small and huge, one bar or several, US and Japan.
   *Done when* bars pass the check and the user prefers them to today's.
5. **The final check and neighbors.** (Built 2026-12-23, `js/venue-check.js`; `tests/venue-row.mjs` passes, US and
   Japan; the user approved the row.) One checker for every rule, replacing the three above; the
   neighbor comparison and the fallbacks.
   *Done when* a row of six bars reads as six places.
6. **New venues** (Built 2026-12-24: karaoke-rooms, karaoke-bar, nightclub and upscale-bar in `venues/`; checks pass, US and
   Japan; the user's review of the pictures is next. Not yet called by the app.) As definitions: a nightclub and karaoke first (many rooms), then the user's list.
   Each batch runs the needs script first and builds its objects in priority order.
7. **Move the existing venues,** a recipe at a time. Each old recipe is deleted once its replacement
   passes the old recipe's tests. (Under way: the sit-down restaurants moved 2026-12-24: family
   restaurant, steakhouse, Italian, bistro, seafood, Mexican.)

   The move is general, not per type. A definition with `replaces: "trade/kind"` (such as
   `"restaurant/steakhouse"`) becomes the kind `place:<id>` of that trade, and every new building that
   would have rolled the old kind gets it when its space is big enough (`K.placeFor` in
   js/interior-kinds.js). The old kind stays for spaces too small for the new one and for rooms already
   saved with it. A definition without `replaces` is a kind of bar. Nothing else in the app names a type,
   so moving the next one is: write its definition, `tools/venue.mjs test`, then `add`.

   Next: order at the counter (fast food, pizzeria, takeout, plate lunch, BBQ, buffet); Japanese
   counters (ramen, soba, gyudon, sushi, kaiten); Japanese table places (shokudo, yakiniku, izakaya);
   then the other trades.

   **Japan, paused 2026-12-24** (Marblehead's shops come first). Done: 5 bar kinds, 6 sit-down, 6
   order-at-the-counter and 5 counter places (ramen, soba, gyudon, sushi, conveyor sushi). To pick up:

   1. Table places: shokudo, yakiniku, izakaya. The raised tatami seating (`zashiki`) is ready; the
      grill tables with their exhaust pipes for yakiniku are not.
   2. Shops under 34 m2: they still get the old interiors, and Japan has many of them.
   3. Then kissaten and cafes, konbini, and the small shops of a shotengai.

   **Marblehead first:** the shops of the colonial and nautical looks, starting with the bookstore.
   Bookstore: done 2026-12-25 (js/furnish-books.js, the `books` moods; 23 types tested and in the app).
   Real estate office: floor plans drawn 2026-12-25 (areas: agent desks, reception, sitting area, meeting
   room, private office, meeting table, listings wall, copy corner, break room); furnished the same day (js/furnish-agency.js, the `realty` moods, home listings in every
   front window). Approved; 24 types tested and in the app.
   Antiques shop: floor plans drawn 2026-12-25 (areas: furniture floor, room setting, glass cases, maps and
   prints, ship's corner, clock wall, dealer booths, furnished room, repair shop); furnished the same day (js/furnish-curios.js, the `antiques` moods). Tested and in the
   app: 25 types.
   Tests go in chunks (`node tools/venue.mjs chunk`): the first 23 types are one closed chunk, then every
   ten. A new type is tested alone; its chunk is tested whole when it is full.
   Gift shop, art gallery, clothing boutique, marine supply: furnished, tested and in the app 2026-12-25
   (js/furnish-shopfit.js, -boutique, -gallery, -chandlery; moods `gifts`, `gallery`, `clothes`, `marine`; shops
   that sell off fixtures: `sells` to `sellRest` in js/venue-furnish.js). Chunk 2 is at 6 of 10.

Until a venue moves, its old recipe keeps running. Tests to reuse: interiors-check, room-fill,
empty-floor, priority, venue-variety, room-lights, building-services.

## Later: bigger places and the designer

Not being built yet. The user expects both, so phases 2 and 4 must not block them:

- **Hospitals, jails and other large places** are the same engine with larger areas. No step may assume
  a small shop: sizes come from the rules, never from the carver's code.
- **The designer:** draw your own areas (the venue's first, then any other), then adjust the furniture.
  So the carver takes areas drawn by hand as well as rolled ones, and one area can be furnished again
  without touching the rest.

## Risks

- **Sameness.** Shared areas can make places alike. Several layouts per area are required, and
  venue-variety has to pass.
- **Catalog work.** Objects may be the biggest share of the job. The needs script shows how much
  before each batch starts.
- **Speed.** Retries cost time. Layouts are worked out in the background when a place is built; measure
  against today's in phase 4. (2026-12-24: about 1 s for most places, 2 to 6 s for the biggest. When one
  is slow, look for a shape that nearly always fails and stop the carver drawing it.)
- **Odd places.** A bowling alley needs an area type of its own. Once written, any venue can use it.

## Not included

Homes (HOUSES_PLAN.md), upper floors, rooms that aren't rectangles, outdoor places, named brands and
signs (BRANDS_PLAN.md).

**Jeweler, candy and ice cream shop, florist, toy store:** furnished, tested and in the app (js/furnish-jeweler.js, furnish-candy.js, furnish-florist.js, furnish-toys.js; US only). They fill the second chunk of ten. The florist starts at 34 m²: below that its cooler and workroom don't always fit. Checked on a street with `node tests/venue-street.mjs us --shops jeweler,florist`; `tests/venue-maker.mjs --part 1/8` runs a share of that test. A definition whose `replaces` names a trade alone (`"shop"`) is a new kind of that trade, rolled beside the others at its own odds.

**Cheese and wine shop, barber shop, yarn and quilt shop, tea and spice shop:** furnished, tested and in the app (js/furnish-provisions.js, js/furnish-barber.js; US only), each with five moods of its own. One shelf look runs through a whole shop (`WARES` in js/venue-furnish.js) and the stock varies by bay. A big barber gets stations back to back in the middle as well as along the walls. The barber takes the older barber's place. They open the third chunk of ten.

**Bakery, hardware store, pharmacy, bait and tackle shop, bank:** furnished, tested and in the app. One function lays every counter only the staff get behind (`staffLine` in js/venue-furnish.js): the pharmacy's has a gate at its end, the bank's teller line is shut off by a wall with the staff's own door. A drive-up window is reached from it. The bank's vault uses the vault door and day gate built earlier, on any wall (`vaultWall`; js/interiors.js turns its leaves to the wall). The bank and the pharmacy take the older kinds' places; the older ones stay for spaces they don't fit (a drive-up on under about 65 m2). Third chunk: 9 of 10. Fast food's drive-through window has its station in the kitchen behind it; a drive-up window with none is a fault (`V.lacks`).

## The lot as areas (in the app for new banks and pharmacies)

js/lot-rules.js has the rules, js/lot-carve.js lays a lot out by them, `node tests/lot-plans.mjs bank|pharmacy` draws a sheet and tests/lots.mjs checks every size. Only the bank and the pharmacy have a `KINDS` entry so far. js/lot-plan.js hooks them up: `F.pad` draws the areas and the building's place on its lot comes from them, for new buildings only (`b.lotPlan`; a saved map keeps its lots). tests/lot-app.mjs checks it in the app. Still to do: the other kinds (fast food, restaurants with the patio by the dining room).

## Chain drugstore, and the first four of chunk 4

**Chain drugstore** (venues/drugstore.json): furnished, tested and in the app (js/furnish-drugstore.js). A building that is a pharmacy rolls the town's own or the chain by the look's odds (`K.pharmacyKind`). It fills chunk 3, tested whole.

**Ice cream shoppe and deli, candy and fudge shoppe, dance studio, martial arts studio:** furnished, tested and in the app (js/furnish-sweets.js, js/furnish-studios.js; US only), each with its own moods. They start chunk 4 (4 of 10). The user's rule for studios: reception opens on a hall, never straight into a dance room, and no seats for watching. Mat floors have a mirror wall or banners, not framed prints. `brisk` on a definition makes the carver give up on an arrangement sooner. A piece whose build returns `meta.floor: true` is walked over.

**Tattoo parlor, laundromat, pet shop and groomer, bike shop:** furnished, tested and in the app (js/furnish-ink.js, js/furnish-washpets.js, js/furnish-bikes.js; US only), each with its own moods (`ink`, `coin`, `pets`, `bikes`). They make chunk 4 8 of 10. The laundromat takes the old coin laundry's part where it fits (`replaces: "laundromat/coin"`); Japan and the smallest ones keep the old one. Pet and bike shops stop at 260 m2: bigger ones took up to 50 s to carve. The biggest martial arts studios, and pharmacies with a drive-through lane, are still slow. A pharmacy its place can't be built in stays a pharmacy, of the older kind.

## Phone store, physical therapy, black box theater, comic shop

Furnished, tested and in the app (js/furnish-phones.js, js/furnish-rehab.js, js/furnish-blackbox.js, js/furnish-comics.js; US only). They fill chunk 9, tested whole, and start chunk 10 with the comic shop.

The theater's dressing rooms are backstage: a door shuts off the far end of the hall, and the actors have their own way onto the stage and out to the street behind (`wings` and `also` in js/venue-rules.js). A theater of 200 m2 or more in a building of its own has a marquee (`MB.buildings.playhouse`, drawn by js/view3d.js `usFront`). No lamp post, pole, tree or bench stands before any marquee (`MB.buildings.marquee`, js/furniture.js `allCuts`). The comic shop has the first window display; it and the theater hang fliers in their windows. The phone store uses the big box phone displays. The Pilates reformer is there for yoga studios to use. Therapy and comics stop at 240 m2, and therapy has one exam room: bigger ones were slow to carve.

An object's name belongs to one kind of thing: the yoga studio's "tea counter" had taken the tea shop's place in the table and stopped it building (now "tea corner counter").

## Later: the lot as areas

The user's idea (2026-12-25), not started: the outside is carved the same way as the inside, from named modular areas: the drive-through lane (order board, window, room to queue), parking, the front walk, a patio, loading, dumpsters. What the inside and outside share ties them together: the lane passes the window, and the window opens onto an area with `drives: true` in js/venue-rules.js (the teller line, the pharmacy counter); the patio is by the dining area's door, loading and dumpsters by the back door. Today the lot is laid out by js/furniture.js `F.pad`, and the window's place by `K.drivePlan` (js/interior-kinds.js).
