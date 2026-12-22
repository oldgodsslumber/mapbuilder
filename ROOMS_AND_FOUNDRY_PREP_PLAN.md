# Rooms loading and Foundry preparation

What has to change in Map Builder, in order, so rooms stop popping in and the maps can later be
played in Foundry VTT (Outgunned). The Foundry side itself is described in the user's
`FOUNDRY_OUTGUNNED_PLAN.md`; nothing of the Foundry module is to be built yet.

**Status (2026-12-22): recorded, not started.** The venue priority batch (INTERIORS_GUIDE.md 1.7i)
is finished first. Then step 1. The steps after it wait for the user's go-ahead.

## Order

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
the hole in the floor above, walking between them, and hiding the roof and upper floors for an
orbiting camera.

## 6. People

A person's look is already separate, portable data (js/person-designs.js). Placed people only stand:
held poses are needed (see SEATED_PEOPLE_PLAN.md item 4). The MakeHuman library on disk is 1.4 GB:
export only the pieces in use.

## 7. Size

The 31 sample rooms are 25.7 MB packed, 434 MB unpacked, about 3 million triangles. A cafe should be
fine; a whole town needs loading by area.
