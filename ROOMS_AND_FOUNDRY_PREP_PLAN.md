# Rooms loading and Foundry preparation

What has to change in Map Builder, in order, so rooms stop popping in and the maps can later be
played in Foundry VTT (Outgunned). The Foundry side itself is described in the user's
`FOUNDRY_OUTGUNNED_PLAN.md`; nothing of the Foundry module is to be built yet.

**Status (2026-12-22): recorded, not started.** The venue priority batch (INTERIORS_GUIDE.md 1.7i)
is finished first. Then step 1. The steps after it wait for the user's go-ahead.

## Decided by the user (2026-12-22): these win over anything below that differs

1. **Baked when placed.** What a place holds is finished and saved the moment it is placed, and stays
   exactly so until it is bulldozed, rezoned or rerolled. A code change never alters it. **Not so
   today:** the map saves the building's seed, trade and kind (`b.interior`), and js/interiors.js works
   the furniture out again on every visit with whatever the code is then (js/buildings.js, the note over
   `B.rollInterior`: "the furniture's layout still follows the code"). This is now step 0.
2. **Players never see through walls.** Not by orbiting, zooming, or the camera passing into a wall, a
   floor or a roof; nor people behind them. What a player sees is what their character could see: open
   doors and windows count. Rooms and people they can't see aren't drawn, and aren't sent.
3. **The GM sees everything, and from overhead.** Hiding roofs and upper floors is the GM's only.
4. **A Beat saves only what the GM picks for it.** Ninjas come in through a window: the Beat holds the
   ninjas, nothing else. Loading it changes only what it holds; everything else stays as it is at that
   moment (furniture, people, doors, the boundary). Furniture is in a Beat only when the GM picks
   it, whole room or single pieces, and then loading recreates picked pieces moved or gone since.
   Things to pick from: people (new ones coming in, or ones already there), furniture, doors, seats,
   the boundary. This replaces the Foundry plan's fixed list of what a Beat captures.
5. **The graphics card does the work** wherever it can; the processor only where it can't.

6. **Foundry's pause works in the 3D view.** Space, the GM's pause, pauses the 3D map as well, by Foundry's
   own pause state (check in 14.364: `game.paused`, the `pauseGame` hook, the core Pause keybinding);
   no second pause of ours.
   - Paused: players' characters stop where they are, routes and door swings hold, seat claims keep
     their time, and new moves, seats and poses from players are refused by the GM's client too.
     Unpaused: routes go on.
   - Still working: each player's camera, sheets, chat and rolls. The GM can still move people, open
     doors and load Beats, to set things up.
   - Space by who you are: the GM's is Foundry's pause (it must reach Foundry while the 3D view has the
     keyboard); a player's is jump, as in Walk Around (js/walk.js). Players can't pause. No jumping
     while paused.
   - Someone joining during a pause comes in paused.

### Step 0. Bake when placed

**Built 2026-12-22 for rooms** (js/room-bake.js, js/room-flat.js, js/catalogs.js): layouts, hand edits
over them, furniture versions. Still to do: the outsides (last point below).

- Saved in the map: the finished layout (each piece with a fixed id, its spec, place and turn; rooms,
  walls, doors, stairs, seats, lamps). Measured over 154 rooms, 8 x 12 m: 18.1 KB a room, 4.8 KB
  zipped.
- The shapes: not saved (31 rooms' came to 434 MB). Each baked room records the furniture catalog's
  version that made it, and the app keeps every older version's code (js/catalogs.js, js/catalog/), so
  a change to the chair code leaves a placed chair alone. A test fails when shapes change without a
  new version: `node tools/catalog-version.mjs --freeze`, before committing the change.
- Built in the background when a place is zoned, not when someone walks up.
- Maps made before this: frozen as they are the first time they open.
- The interior designer edits the baked room. Reroll is the only way to get the newer code's layout.
- Why it also helps the pop-in: today each visit costs the processor about 270 ms to work out the
  layout and 570 ms to build the shapes (same 154 rooms, with the full suite running alongside, so
  slower than usual). Baked, both are gone.
- The same check for everything else placed (building outsides, yards, props): list what is still
  worked out from code at load, and bake it.

### Step 0b. Bake the outsides (1 to 3 built 2026-12-22, 4 on 2026-12-23; 5 not)

**Built.** One rule for all of it: today's code is only asked what an edit changes; where it changes
nothing, what was placed stands.
- `resolved` (js/buildings.js `B.edited`, js/doc.js `D.before`; test look-kept): a building placed by
  another version of the app (`resolved.made`) is worked out as it was before the edit and after it,
  and only the difference is put on it. Rolled again or rezoned is a new building.
- Opening a map from file version 119 on never lays out or rolls anything again (`D.migrate`).
- Lots, streets, corners and parks (js/lot-bake.js; test lot-kept): driveways, yards, business lots,
  gardens, porches, yard and street trees, poles, lamps, signals, signs, corner props, park layouts and
  the services plan, saved with the map (about 1.2 KB a building, deflated) and shown as saved until an
  edit changes today's answer for them.
- Not kept yet: a forest's fill (from its saved seed and numbers), pad heights and the ground's grading,
  names on street signs, Okinawa's ishiganto.

What was found, and the order:

1. Freeze `resolved`: an edit to a building works all of it out again (js/buildings.js, the precommit
   hook), so one changed color can bring in newer results for the rest; and some migrations relook a
   whole map. Change only what was edited; never relook a placed building on opening.
2. What stands on each lot, small lists: driveways and walks (`F.dress`), work yards (`F.yard`), business
   lots (`F.pad`, `F.club`), gardens (`Gd.of`), porches, decks and extra doors (`Y.*`), yard trees, pad
   height, and the services plan. `K.servicesOf` plans again with today's code and never reads
   `b.baked`: a hood's fan on the roof can drift from the baked kitchen.
3. The street's and the parks', small lists: street trees, poles, lamps, signals, signs, corner props,
   park layouts. Trees need permanent ids (`treeRemovals` is by index).
4. Each building's finished shape (facade, roof, signs, windows): the output of `V3.buildingParts`, not
   its code (tangled in js/view3d.js).
   Built (js/shape-bake.js; test shape-kept): the near and far triangles, painted windows and
   close-level records of every building, about 4.2 KB a building. A newer version shows them; an edited
   building is drawn whole by today's code (undo brings the saved one back). "Redraw with today's
   version" is on a building's panel and, for every building, on the map's (nothing selected). A version
   is the `?v=` stamp, so both show after any update, whether or not the drawing changed. Ground moved
   more than 10 cm under a building redraws it. Not kept: antler arches, parks' fieldhouses, stations.
5. Versions, as js/catalogs.js does, for the drawing code that stands alone: plants, close-up props,
   openings, assets, vehicles, texture sheets.

1 to 3 keep what is there and where; 4 and 5 how it looks. Roads, rail and the ground's drawing come
last: their neighbours' edits rightly reshape them.

### The graphics card

- Today it draws everything (WebGL, high-performance adapter asked for), lamps included. The processor
  still builds every shape and paints the catalog's materials, in js/furnish-worker.js and on the page.
- Move to the card: which rooms and pieces are in view, detail switching and fades, painting materials,
  posing people. Look at WebGPU, with WebGL as the fallback.
- Show which graphics card is in use, and warn when the browser has fallen back to software.

## Order

0. Bake when placed (above)

1. Several rooms at once (fixes the pop-in; Foundry needs it too)
2. The baked format, with permanent ids, seats, doors and floors
3. Today's one-story cafe baked and opened in a bare viewer
4. Shared movement rules and route finding
5. The second floor
6. Held poses for people
7. Size limits and loading by area

## 1. Several rooms at once

### Why rooms pop in late (read from js/interiors-live.js; not timed on a real map)

- `NEAR` = 40 m, from the walker to the nearest point of the building's walls, only makes a room
  eligible. One room exists at a time (`cur`).
- Shop to shop, the next room takes over only when its door is more than 1.5 m nearer than the
  current one's (1 m within a row). With doors 8-10 m apart that is about 4-5 m from the door.
- Big boxes wait for `BIG_NEAR` = 4 m from the walls, on purpose: their rooms are heavy.
- `check()` tears the old room down before it builds the next, so the shop just passed goes back to
  painted windows first, and then the new one appears.
- It looks every 0.4 s, and the build comes after that, while the walker keeps going.

### The fix

1. Keep the nearest handful of rooms, and those ahead of the walker; build them early; keep the
   passed ones until they are well behind.
2. Never remove a room before its replacement is ready.
3. Fade from painted to real where the difference is small, the painted window's colors and
   brightness matched to the real room.
4. Big boxes in two steps: the front of the store from far off, the deep aisles on approach.

### What is made for one room today

- `V3.setCuts`: one list of 16 boxes (doors first, then windows). `V3.setPits`: 4.
- `V3.hideWins`: one set of hidden windows.
- `F.setRoomLights`: one room's lamps in shared uniforms, with one room matrix, bounce and wall level.
- `MB.walk.setRoom`: one set of collision triangles, carves and pits.
- The interior designer, the airlock and `V3.setWorldHidden` read `cur`: they need "the room you
  are in", apart from "the rooms that are standing".

Do not add three.js lights to the scene for this: a changed light count recompiles every material
in the city (a stall of ten seconds and more, js/interiors-live.js `lightRoom`).

### How (worked out from the code, 2026-12-22)

- Keep `cur` as the room you are at (doors, collision, the designer, indoor light, the airlock), and
  add a map of standing rooms by building and unit. Only which one is `cur` changes at a doorway;
  nothing is built or removed there.
- Lamps: the catalog's materials are shared between rooms, and so are their lamp uniforms. Give each
  standing room its own clones of the materials it uses, with its own uniform set
  (`F.roomLightShader`) and the same program cache key, so no shader is compiled again. Textures and
  geometry caches stay shared.
- Indoor dimming (`F.envDiffuse`) goes in that per-room set too, so a room seen from the street isn't
  dimmed because you stand in another.
- Cuts: a list for every standing room, each with a box round the whole room tested first, so a wall
  pixel away from every room costs one test a room. Pits the same way.
- Hidden windows: the union over the standing rooms, set once when a room is ready.
- Collision: only `cur`'s, as now; the others are out of reach.
- Swap order: build, show, then cut the walls and hide the painted windows in the same frame. Remove
  in the reverse order.
- js/walk.js holds the user's uncommitted changes: commit only the lines this work touches.

### Detail by distance (the user, 2026-12-22: far rooms don't need the lamps and the full detail)

Every catalog piece already builds at lod 1 (`F.build(spec, 1)`), and `I.threeSteps` and the worker
take a lod; the live rooms always ask for 0. Measured, 8 x 12 m rooms, seed 5, triangles at lod 0 and 1:
coffee shop 130,548 / 15,640; bookstore 154,392 / 12,456; pub 131,744 / 13,940; realtor 89,730 /
9,635. Lamps: 15 to 25 a room.

| Distance (to be tuned by measuring) | Room |
|---|---|
| beyond about 40 m | the painted window |
| about 12-40 m | lod 1, one simple overall light, no back rooms |
| under about 12 m, or inside | lod 0, every lamp, the back rooms too |

A room close enough always stands whole: nothing in it is hidden because a door is shut or you are in
another room (user, 2026-12-23; the old hiding of back-room furniture is gone, in the app and in Godot).

- lod 0 is loaded a little ahead and faded in; different distances up and down, so it doesn't flicker
  at the edge.
- The simple light's brightness and color come from the room's own lamps, so the change isn't seen.
- In Foundry each player's own viewer picks the level from their own camera, with a quality setting.
  Nothing of it is synced: movement, doors and seats use the shared walkable map.

First measure: distance to the door when a room appears, build time, and frame time and graphics
memory with several rooms standing. Set the limit on rooms from that. Reproduce in headed Chrome
(`MB_HEADED=1`) on the user's own map.

Done when: walking down a street of shops at a walk and at a run, no storefront is seen changing
close up, and none turns back to painted while still near.

## 2. The baked format

- A `.mappy` saves a place's recipe, not its finished room, so a generator change can move a chair
  that a Beat refers to. Bake the finished result.
- Extend the Godot cookbook export (`I.engineRoom`, `../mapbuilder-godot/spike/cookbook_node.mjs`),
  which already bakes buildings, rooms, materials and collision. It leaves out seats and cellars,
  and takes one shop of a row (`fromBuilding` is called without its `unit`).
- Permanent ids for rooms, doors, seats and floors. Buildings (`key`) and entrances have them.
- Seats: position, facing and height are already worked out (`p.seats`).
- Doors: open, closed or locked as shared state. Today it is in the live room only.
- Several floors allowed for from the first version, though the second floor is step 5.
- Both detail levels of every piece; the light one loads first.
- Versioned: a reader refuses a version it does not know.
- **Open, for the user:** is the baked copy saved inside the `.mappy`? Recommended: yes. The GM
  opens one file and the map can't change under a saved Beat; the file is bigger and is exported
  again after edits.

## 3. A bare viewer

Foundry loads baked files only, never the generator or the editor (js/view3d.js, 22,500 lines, is
tied to the editor). Smallest proof: one furnished one-story cafe on its street.

## 4. Shared movement rules and routes

- js/walk.js bumps into the drawn triangles, for one walker. The GM's client needs a walkable map it
  can check for anyone, with doors, boundaries and stairs, whatever is being drawn.
- Point-and-click needs route finding; there is none. `I.grid` / `I.flood`, the interior tests'
  reachability grid, is a start.

## 5. The second floor

The largest job, and the first Foundry milestone (a two-story cafe) needs it. Upstairs is painted on
the windows today; the only stairs go down to cellars. Needs: layouts for upper floors, stairs up,
the hole in the floor above, walking between them, and hiding the roof and upper floors for the
GM's overhead camera only.

**Apartments over shops (user, 2026-12-23): plan first, build nothing upstairs yet.** The colonial
shops, village rows and taverns are 2 to 3 stories (`character: 'shop'`, "Shop with rooms above"), and
nothing leads up: no street door to a stair, no stair at the back. Other packs' flats over shops likely
the same. They need a staircase up, and the flats are the place to use what the rooms taught us: a truly
modular layout, not one recipe per flat. Every apartment can be entered. The plan: APARTMENTS_PLAN.md.

## 6. People

A person's look is already separate, portable data (js/person-designs.js). Placed people only stand:
held poses are needed (see SEATED_PEOPLE_PLAN.md item 4). The MakeHuman library on disk is 1.4 GB:
export only the pieces in use.

## 7. Size

The 31 sample rooms are 25.7 MB packed, 434 MB unpacked, about 3 million triangles. A cafe should be
fine; a whole town needs loading by area.

## Found on a second look (2026-12-22)

### Bug, fix first: the walker is wider than the rooms are checked for

`I.grid` checks rooms for a walker of 0.25 m radius; js/walk.js `RADIUS` is 0.3. At 0.3, 96 of 462
rooms (every recipe but homes and big boxes, 7 x 11 and 10 x 14 m, 3 seeds a kind) had a target out of
reach: 811 of 11,202 targets, none at 0.25. Worst: restaurants (623), cleaners (58), diners (36). The
grid takes pieces as boxes, so the real number may be lower. Likely fix: 0.25 m indoors, and one
shared number for the walker, the room checks and the Foundry walkable map.

### Step 1 also needs

- The painted window shows the kind of room, not its actual furniture: match colors, brightness and
  the big shapes, or a fade still swaps one room for another.
- Loading ahead by speed: a scooter covers 40 m much faster than a walker.
- Checked at night as well as by day.
- A cap on graphics memory, and a rule for which room goes first.

### The Foundry steps also need

- **What players can see (decide before the baked format).** Free cameras could look into locked rooms
  or find hidden NPCs. The GM controls which rooms and NPCs each player gets; anything sent to a
  player's computer can be found there, so hidden things are not sent. Decided: players never see
  through walls; the GM sees everything.
- Outdoors baked and walkable too: streets, sidewalks, steps, trees, parked cars.
- Beats hold only what the GM picks (decided above): each thing in one is saved by its fixed id.
- The GM's upload speed: every player downloads from the GM's computer. The active area first.
- Foundry's own 2D canvas goes on using the graphics card behind the 3D view.
- Characters: lighter versions far off, and a rule for passing in narrow aisles.
- Credits and licenses of the assets in use go with the exported map (CREDITS.md).
- Ids: pieces have a key (`chair#3`), numbered in order, so a layout change shifts them. Fix them at
  the bake.
