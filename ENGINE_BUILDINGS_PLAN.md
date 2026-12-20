# Buildings in the engine: parts, materials, interiors and mission hooks

*Draft for approval, 2026-12-13. Covers both repos: this one (the editor and the format) and
`mapbuilder-godot` (the Godot template and importer).*

## The problem

The Godot importer builds each building as **one closed shell with one flat vertex-colour
material**. The world isn't one model (every building, road and lot is its own node, named by
its id and carrying its data), but each building is a sealed box:
- no doors or windows, so nothing to walk through and no glass to reflect;
- no real materials: shingle, brick and slate are just colours;
- no floors or rooms inside, so nowhere for an interior to go;
- nothing a mission can point at smaller than "the building".

Part of the cause is the format: **the package doesn't say where the doors and windows are.** In
the Marblehead sample, 267 of 268 buildings have `facades: null` ("the generator's default
pattern"). The editor works the openings out in `view3d.js addBuilding` (the `wins` list:
position, size, facing, role, panes, use), but the export never writes them, so an engine can't
know where the front door is.

## The idea

A building in the engine is a **small scene made of parts**, not a mesh:

```
hb5s7si (Building: StaticBody3D, record attached)
├── Far        the simple shell of today, shown only from far away (LOD)
├── Walls      one mesh per wall, with real holes where the openings are
├── Glass      every pane, with a glass material (reflections)
├── Trim       frames, sills, corner boards, eaves
├── Roof       per roof piece, in its own material
├── Doors
│   └── front  a door that opens (hinged node), with an Area3D and a marker
├── Floors     a slab per storey
└── Interior   built when you come near, freed when you leave
    ├── Ground floor: hall, living room, kitchen (rooms, each an Area3D)
    ├── Stairs
    └── Floor 2 ...
```

Godot's visibility ranges handle the swap: `Far` from about 150 m out, the parts closer in, and the
interior only inside about 30 m. A map like Marblehead stays cheap from the air, and every house
can be walked into up close.

## What gets built

### 1. The format says where every opening and entrance is (editor side)

The export writes what the editor already computes, per building (section 7 of
WORLD_FORMAT_V1.md, as new optional fields):

- **`resolved.openings`:** every door and window, per piece and wall:
  `{ piece, wall, kind: "door" | "window", role, x, z, w, h, style, panes, doorType, use }`.
  - `x` is metres along the wall from its first corner.
  - `z` is the opening's centre height above the piece's base.
  - `role` is `front`, `back`, `side`, `garage` or `shop`.
  - `use` is the room behind a window (`living`, `kitchen`, `bed`, `shop`, `office`…), which is the
    editor's painted-room shader's input.
- **`resolved.entrances`:** the ways in, each with a stable id:
  `{ id, kind: "front" | "back" | "garage" | "shop" | "service", at: [x, y], facingDeg, door,
  servesFloor, path }`.
  - `door` is an index into `openings`.
  - `path` is the walkway to the street or driveway, when there is one.
- **`resolved.floorsDetail`:** each storey's base height, height and outline, so interiors line up
  with the windows outside.
- **A stable building `key`** (WORLD_FORMAT_V1.md section 12, item 8). Missions attach to buildings
  by id, so the id must survive a re-export.

The export bumps `formatRevision`. Older readers ignore the new fields.

### 2. Buildings as parts, with real materials (Godot)

- **Walls with holes.** Each wall is cut around its openings: solid quads around each rectangle,
  plus reveals (the wall's thickness, about 0.2 m) so a window sits in a depth.
- **Glass** as its own surface. Frames, sills and muntins follow `style` and `panes`, the way the
  editor's close-up openings (`js/openings.js`) build them.
- **Doors** are separate nodes hinged on one side, so a script can open them. Each entrance gets:
  - an `Area3D` (for "player is at the door");
  - a `Marker3D` named by the entrance id, in group `entrance`.
- **A StyleMap resource** maps the names in manifest.json to Godot materials:
  - `wallMaterial` → a textured material (shingle, clapboard, brick, stucco, stone…);
  - `roofMaterial` → a material;
  - `windowStyle` → a frame profile;
  - `doorType` → a door scene;
  - tree species → meshes.

  The template ships a default StyleMap built from free CC0 PBR textures (ambientCG / Poly Haven,
  1K, about 2 MB a material). A game replaces entries with its own art without touching the
  importer. Colours from the package (`wallColor`, `trimColor`, `roofColor`) tint the materials,
  so the editor's palette survives.
- **Reflections:** a ReflectionProbe per 256 m tile, plus screen-space reflections, so glass and
  wet roads reflect.
- **LOD:** today's shell stays as the far version.

### 3. Generated interiors (Godot, with data from step 1)

Every building gets an inside without anyone authoring it, built from its storeys, outline,
openings and building type:

- **Shell:** a slab and ceiling per storey, and the inner face of the outer walls with the same
  openings, so you see out of the windows and in from the street.
- **Rooms by building type:**
  - houses: a hall at the front door, living room and kitchen on the ground floor, bedrooms and a
    bath upstairs;
  - shops: a sales floor behind the shopfront and a back room by the back door;
  - offices: open floors round a core;
  - warehouses: one hall.

  Each room is chosen so its windows match the `use` the editor painted for them. Rooms are split
  with interior walls and doors, and a stair connects the storeys.
- **Every room is an `Area3D`** named `<building id>/<room>` in group `room`, with its use and floor
  in metadata.
- **Lights** per room, off by day and on at night, using the editor's lit-window pattern.
- **Furniture:** simple blocks to start (bed, table, counter, shelves). They're there so rooms read
  and characters have something to path round. Real furniture comes through the StyleMap like
  everything else.
- **Built on demand:** an interior is built when you come within about 30 m, or open its door, and
  freed when you leave. That costs a few milliseconds per building, so a whole town of interiors
  never sits in memory.

### 4. Authored interiors (Godot)

Some buildings need a designed inside: the café, the lighthouse, a mission location.
- The StyleMap maps a design id (`d-marblehead-light`) or building type (`donut-shop`) to an
  interior scene, which replaces the generated one.
- The scene is placed in the building's own frame: origin at the footprint's first corner, X along
  the front wall, and storeys at `floorsDetail` heights. So it fits behind the doors that the
  exterior already has.
- A small helper scene shows the building's outline, storeys and doors as guides while you design
  the interior in Godot.

**Later, in the editor:** room layouts drawn per storey in the Building Designer, exported as
`resolved.rooms`. This needs its own plan; the generated and authored routes above don't wait for
it.

### 5. Mission hooks (Godot)

A `World` autoload that game scripts talk to, so missions are written against ids and meanings,
not positions:

```gdscript
World.building("hb5s7si")                    # the node, its record, its entrances and rooms
World.find_buildings({ buildingType = "donut-shop" })
World.entrance("hb5s7si", "back")            # Marker3D: deliver here
World.room_at(player.global_position)        # "hb5s7si/kitchen"
World.parking_spaces_near(pos, 50)
signal entered_building(id)
signal entered_room(id, room)
signal left_building(id)
```

Doors, rooms, lots, parking spaces and points of interest all have stable ids, so mission data
like "the night watch walks from the lighthouse door to the harbour" survives re-exporting the
map. Mission data itself lives in the game, or in a companion file (an open question in VISION.md,
roadmap step 5).

### 6. Tiles and baking (Godot)

- The terrain and everything on it are cut into the package's 256 m tiles, and built and freed
  around the player.
- **Bake at import.** The editor import (**Project → Tools → Import World Package…**) saves one
  scene per tile, with meshes as resource files. The game then loads scenes instead of building
  at runtime, which is how a shipped game should work. The runtime builder stays for the live
  link (roadmap step 4).

## Decisions for you

1. **Which interiors come first:**
   - (a) generated insides for every building, then authored ones (recommended: every door works
     at once);
   - (b) authored only, for chosen buildings;
   - (c) both together.
2. **How doors behave:**
   - (a) seamless: walk straight in, with the interior loaded as you approach (recommended for an
     open world);
   - (b) load on the door: the interior is a separate scene with a short fade, the older RPG way,
     simpler and cheaper.
3. **Default art:** ship CC0 PBR textures in the template (recommended), or keep flat colours and
   let each game bring its own.

## Phases

1. **Format:** export `openings`, `entrances`, `floorsDetail` and the stable `key`; update
   WORLD_FORMAT_V1.md; add a checker test that the counts match what the editor draws.
2. **Parts:** walls with holes, glass, trim, doors that open, roof pieces, floor slabs, the
   far-LOD shell, the StyleMap with default CC0 materials, reflection probes.
3. **Generated interiors:** rooms by building type, stairs, interior doors, room areas, lights,
   block furniture, built and freed on demand.
4. **Mission hooks:** the `World` autoload, entrance and room signals, a sample mission ("take
   the parcel from the post office to a house's front door") to prove it end to end.
5. **Authored interiors:** StyleMap overrides, the guide scene, one sample interior (the
   Devereux Beach café).
6. **Tiles and baking:** per-tile scenes, streaming around the player.

Phases 1 and 2 can start straight away. Phase 3 waits on decision 1, and phase 4's door
behaviour on decision 2.

## As built (2026-12-13)

**Phase 1 (format), in `js/export.js`:** packages are `formatRevision` 1. Buildings carry `key`,
`resolved.openings`, `resolved.entrances` and `resolved.floorsDetail`, as documented in
WORLD_FORMAT_V1.md. On Marblehead:
- 3,486 openings, all on a wall;
- 647 entrances, at least one per building;
- 259 of the 268 front or shop entrances face the street within 45°; the rest are corner houses
  and mansions.

**Phase 2 (parts), in the Godot template (`addons/world_package/building_builder.gd`):** walls
with holes, reveals and inside faces, windows, glass, opening doors, steps, floors, roofs,
entrance markers, far-LOD shell, StyleMap, SSR.

Decisions taken while building it:
- **Art:** decision 3 is still open, so the default StyleMap uses generated textures
  (`procedural_textures.gd`), with no downloads in the repo. CC0 textures can replace them
  through the StyleMap, with no importer change.
- **Reflections:** screen-space reflections only for now. Probes per tile come with phase 6.
- **LOD:** the parts show within 160 m.
- **Doors:** the door's own leaf is what moves. An `AnimatableBody3D` doesn't tell the physics
  when its parent moves, so a hinge node alone would leave the collision behind.
- **Steps:** they stand on the graded ground in Godot, not on the entrance's painted `z`. That is
  up to 2 m lower on slopes, because the editor's grading isn't in the package (format item 13).

Tested: on Marblehead all 647 doors and 647 entrances are built. For all 279 front and shop doors,
a ray through the door hits the shut door and passes once it's open.

**Interiors (2026-12-13, your call):** stay with the exterior. The engine shows the editor's
interior mapping on the glass, not modelled rooms, so phases 3 and 5 are on hold.
`tools/port_window_shader.py` in the template copies the room code straight out of
`js/view3d.js`, so the editor and the engine show the same rooms. In this mode doors are locked,
because nothing is built inside. The modelled empty insides stay as `interiors = "hollow"`, for
when interiors come back.

Also: the export now names window use 12 `pizzeria`. It was exported as `dining`, the same as 7.

Still open: interiors (phases 3 and 5, on hold), hooks (4), tiles (6).

**Update (2026-12-19): phase 3 is back on and built for the walk-in trades.** The editor models
rooms (js/interiors.js) for the ground floors in B.WALKIN; world.json revision 3 carries each one as
`resolved.interior` (I.record), and the Godot cookbook ships them ready-made (I.engineRoom,
`cookbook/interiors`, `WorldInteriors`, WorldDoors). Every other window keeps the painted room
(`interiors = "hollow"` stays for those). What a building is inside and where its back door is are
rolled when it is generated (`b.interior`), and building services are one plan for the room and the
exterior (INTERIORS_GUIDE.md 1.7, 1.8). Next: INTERIORS_PLAN.md "Next". Hooks (4) and tiles (6) are
still open.

**The cookbook (2026-12-13, spike):** instead of the engine rebuilding the look from the data,
the engine runs the editor's own building code and draws what it makes. In the Godot template,
`spike/cookbook_node.mjs` loads the editor's scripts into Node, with no browser. The editor's
hooks for it:
- `MB.view3d.buildingParts(b)`: one building's arrays.
- `MB.view3d.cookbookScene(three, fakeRenderer)`: builds the whole 3D view without drawing it.
  `init()` takes a stand-in renderer for this.
- `MB.closeup.cookbook(host)` and `cookbookModel(id)`: every close-level plant on the map, and
  its nature pack model.

Godot gets the editor's ground, roads, yards, fences, furniture, trees, buildings, door and
window parts, and the close level with its cross-fade. Side-by-side shots with Close-up on match
the editor closely. Not yet ported: the detail shaders for ground, paving and tree crowns.
Cookbook buildings don't have opening doors yet.

## Tests

- **Format:** every Marblehead building has at least one entrance. The front entrance faces the
  street (its `facingDeg` is within 45° of the direction to the lot's front edge). The opening
  counts match what the editor's 3D view draws.
- **Parts:** a window has a real hole: a ray through its centre reaches the inside. Glass
  reflects (a probe captures the sky). Doors open and close.
- **Interiors:** walk from the street through a house's front door into the hall, up the stairs,
  and out of the back door, with no collision gaps. Every room's windows match its `use`.
- **Hooks:** `entered_building` and `entered_room` fire once each. `World.entrance()` finds the
  back door of the café.
- **Performance:** 60 fps flying over Marblehead with parts within 150 m. Building an interior
  takes under 10 ms. A tile loads in under 100 ms from baked scenes.
- **Snapshots:** the Marblehead package and its import are unchanged apart from the new fields.
