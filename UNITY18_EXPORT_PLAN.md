# Unity 18 export: a section of the map as an asset bundle for Unity 2018.1

Draw a box on the map, press Build, and the section is an asset bundle in the folder you chose. Written 2026-12-27.

## Built so far (2026-12-27)

Phases 1 to 3. `js/unitypack.js` (packer), `js/unity-export.js` (panel, key 9), `tools/unity18/`
(Unity project, server part, `build.bat`), `IL.units` / `IL.far` / `IL.forExport` in
`js/interiors-live.js`. Set the folder for finished bundles in `tools/unity18/unity18.local.json`:
`{ "out": "C:/path/to/MapBuilder" }`.

Checked in a Unity 2018.1 app on the desktop: a zoned street of 8 buildings and 6 furnished rooms loads, at the right
scale beside a person, 12 MB, about 100 seconds to build. **Not checked: the headset, frame rate,
collision in use, and a map with hills, water, vehicles or upstairs flats.**

Different from the plan below:
- **Furniture detail.** Every piece in full came to 10 million triangles for 30 rooms. Rooms within
  8 m of the marker are full, the rest simple; the panel can change that. Upstairs flats are off
  unless asked for.
- **Everything is merged by material** in 16 m blocks; repeated furniture isn't kept as shared meshes.
- **The weight shown before packing is a guess** from the box's size; real numbers show after.
- **The box is saved in the map's `meta.unity18`**, left out until there is one, so no version step.
- **Walls** already have the editor's crisp close-up edges; the pattern sheet is split into one
  picture a pattern, because it is taller than Unity takes.
- **The view beyond the box** (`s.beyond`, 300 m unless changed; layer `view`): the 3D view's far
  buildings, trees and parked cars, the ground, roads and water, with nothing to bump into and no
  shadows cast. Past 60 m walls lose their patterns, all in one material. Everything fades into the
  sky's horizon color before it ends (`_Haze*` in `MBOpaque.shader`, measured from the marker), so no
  edge shows. 71 buildings round a Marblehead street: 230,000 triangles in 101 meshes.
- **The sky** (`s.sky`: day, sunset, night or none; `V3.skyAt`, `MBSky.shader`): a ball kept round the
  eye, in the bundle. The baked light (below) is made from it.
- **What you see first**: the camera is taken to open looking back down z, so the marker's arrow is -z, and a new
  box's marker goes in the road, looking along it to its buildings (`UP.lookout`).
- **Next to the box** (70 m, `NEXT`) the view keeps the close trees (300,000 triangles of them at most,
  the nearest first), walls and painted windows; plain shapes only after that.
- **The editor's own surfaces**: `tools/unity18/port-shaders.mjs` turns its shader code
  (`js/view3d.js`) into Unity's for grass, asphalt, concrete, brick paving, painted surfaces, leaves and
  the rooms painted behind windows. It runs before every build, so they stay alike.
- **Reflections** (`s.reflect`): a picture all round from the road and from inside the dozen nearest
  rooms, made during the build. A shopfront's glass mirrors the street. They show in the app; Unity's own
  batch-mode pictures leave them black. Unity now needs the graphics card (no `-nographics`).
- **Walls close up**: the editor's `buildingDetail` is ported too (`MBWall.shader`): brick and stone grain, wood
  fibre, rubble drawn stone by stone, grime at the foot, streaked roofs. Each row of the pattern sheet is a
  material, and a wall's corners carry the ground's height under them (`gnd`).
- **Baked light** (`s.light`: `full` sun, sky and lamps; `soft` no sun, for people who place their own; `none`).
  The scene shows with no lights in it at all; the app's own lights still add to it, and people are lit only by
  those. Unity's lightmaps travel only in scene files, so this is our own (`BakeLight.cs`, `Bake.compute`): the
  graphics card follows paths of light among all the shapes, four bounces, with every lamp of the rooms (the
  same list the editor lights them by) and the street's once they are on. Broad flat parts get texels in one
  picture (6 cm in rooms, 11 cm in the box, 0.4 to 1.5 m beyond), small ones their corners' light
  (`MBLight.cginc`). The sun is kept apart from the rest, so a brick's relief still catches it.
- **Everything the editor shows close up** (layer `detail`): sign lettering, trim, railings, awnings, street
  pieces, grass tufts within 24 m of the marker (`LAWN`). `V3.nearParts` gives a building with its plain
  stand-ins left out, `C.lawn` the grass, and `cell.has` / `part.has` keep the rest to the box. Buildings next
  door keep their stand-ins in the view.
- Light texels grow with distance from the marker (`Fine()` in `BakeLight.cs`): rooms 6 to 16 cm, outside 11 to
  32 cm. A room's wall whose front looks into a gap under 35 cm is turned (`Tight`); outside walls never are.
- The light takes about 45 s on a free card. Busy or slow, it follows fewer paths and says so (`BUDGET`).
- **Not built:** the two real lights for *One building's rooms*, `check.bat`, and lessening the real-time
  shadows' light leaks.

## Decisions

1. **The file is an `.assetbundle`, not a `.unitypackage`.** An app loads that while it runs. A `.unitypackage` is for the Unity editor; it can be a later
   extra.
2. **It gets its own panel, "Unity 18 export".** The Export window covers the map, and this job needs
   the map in view to place the box. The Export window gets one short section with a button that
   closes it and opens the panel.
3. **Unity does the last step, unattended.** Only Unity can write a bundle, so the browser makes a
   plain data package and Unity 2018.1.9f1 turns it into the bundle in the background.
4. **One prefab per bundle, no scripts.** Bundles can't carry their own scripts. Doors are exported
   open or closed and don't move.

## Checked on this PC (2026-12-27)

| Question | Answer |
|---|---|
| Unity version | 2018.1.9 |
| Is that editor installed? | Yes, 2018.1.9f1, in `C:\Program Files\Unity` |
| Does it build a bundle with no window open? | Yes: a test cube came out as a 27 KB `.assetbundle` |
| What is in the bundle | one `.prefab` |
| Color space | Linear. A new Unity project is Gamma, so the build project must be set to Linear |
| VR mode | single-pass stereo, forward rendering: our shader must support both |
| Can Unity's baked lightmaps go along? | Only in `.scene` files, not in prefabs |
| Thumbnail | a `.jpg` with the bundle's name beside it |

Not checked: loading one of our bundles in an app. That is phase 1's first job.

## The panel

- **Area**: drag a box on the 2D map; handles resize and turn it. Its size shows in metres.
- **Stand here**: a marker with an arrow. It becomes the asset's zero point, where people stand. The
  arrow is what you see when the scene opens: the camera is taken to start 1.5 m in front of the middle looking
  back down z, so the arrow is the asset's -z. Default: in the road nearest the box's middle, looking
  along it to where more of the buildings are.
- **Preset**:
  - *Street*: outsides only.
  - *Street + rooms* (default): furnished rooms in the box too.
  - *One room*: pick a building; its room and shell only.
- **Include**: trees and plants, vehicles, street furniture, people (off by default).
- **Doors**: open or closed. **Collision**: on or off.
- **Budget**: triangles, materials, texture memory, and a green, amber or red mark, updated as the
  box changes.
- **Name**, then **Build asset**. Progress and errors show in the panel.

The box and settings are saved with the map, so a section can be rebuilt after edits. This is a new
stored field, so `js/doc.js` needs a version step.

### What happens at the box's edge

- Ground, roads, water and paving are cut cleanly at the edge.
- Buildings, trees and objects are never cut: a building comes in whole if any of it is inside.
- Ground is extended under a building that sticks out, so none of them floats.

## How it works

```
panel -> js/unitypack.js -> data package -> serve.mjs -> Unity (hidden) -> <your folder>\<name>.assetbundle
```

### 1. `js/unitypack.js` (browser)

Follows `js/enginepack.js`, which already packs the editor's scene for Godot: shapes stored once,
placements many. That file's output must stay byte-identical, so shared helpers are reused and its
behavior is not changed.

- **Buildings and scene**: from the 3D view, for the box only. All of the box's tiles are built first,
  at near detail.
- **Rooms**: the saved, baked rooms (`js/room-bake.js`), never rolled again. `I.engineRoom` gives the
  shell, doors, lights, solids and pieces; `F.grouped` gives each piece's triangles.
- **Cutting buildings open**: the editor hides walls in front of a room inside its shader
  (`V3.setCuts`). Unity needs real holes, so the building's triangles are clipped against those same
  boxes here. Openings the room replaces are left out.
- **Axes**: Unity x = east, y = up, z = north (three.js z negated). Unity's front faces are
  clockwise and three.js's anticlockwise, so each triangle's corners are reversed as well.
- **Format**: `pack.json` plus one `.bin`, and textures as PNG. Unity 2018.1 has no glTF importer, and
  a small format of our own is simpler than adding one.

### 2. `tools/unity18/` (the Unity build project)

- One editor script, `BuildSection.cs`: reads the package, makes meshes, materials and colliders, saves
  the prefab, builds the bundle. Reports each step and any error to a log the panel reads.
- Project set to Linear color, Windows 64-bit, single-pass stereo.
- Nearby meshes with the same material are merged into blocks, so the app draws less and can still skip
  what is out of view. Repeated furniture stays as shared meshes.
- `Library/` and all output are gitignored.

### 3. `serve.mjs` (starting Unity)

A browser can't start a program, so the local server gets three routes: send a package, read
progress, cancel. The server only serves files today, so this needs care:

- it stays on 127.0.0.1 and accepts requests only from the app's own page;
- the request carries a name and data, never a path or a command;
- Unity's place and the folder for bundles come from a gitignored `unity18.local.json`;
- names are reduced to safe characters, and a file is written only inside that folder;
- one build at a time.

A bundle is built elsewhere and moved in when finished. If another program has the old one open, it is saved as
`<name>-2` and the panel says so. Without the local server, the panel offers the package as a .zip
and `tools\unity18\build.bat` builds it.

## Making it look right

The editor's look comes partly from its shaders, which don't travel. Unity's Standard shader also
ignores vertex colors, and nearly everything here uses them.

| Part | First version | Later |
|---|---|---|
| Walls, roofs, trim | our own small Unity shader: vertex color x pattern sheet, plus its normal map | port the close-up brick, wood and stone detail from `buildingDetail` |
| Ground, roads, paving | vertex colors | one picture of the box baked from above, laid over the ground |
| Furniture | its real textures, normals, roughness and metal (`F.material`) | none needed |
| Glass | tinted, see-through where a room is behind | none needed |
| Windows with no room | dark reflective glass | port the painted-room window shader |
| Leaves | cut-out texture, two-sided | none needed |
| Lamps and signs | glowing materials | baked lighting (phase 5) |

The Godot project already generates its shaders from `js/view3d.js`; the ports start from that work.

**Lighting:** an app's quality settings limit how many lights are drawn per pixel (often 2). A bundle with every lamp as a real light would be slow. First version: lamps glow,
and the user lights the scene in the app. An option adds at most two real lights to a *One room* export.

## Budget

First guesses, to be corrected by measuring in phase 1:

| | Green | Amber | Red |
|---|---|---|---|
| Triangles | under 1 M | 1 to 3 M | over 3 M |
| Materials | under 60 | 60 to 150 | over 150 |
| Box side | under 80 m | 80 to 200 m | over 200 m |

Red warns but doesn't block.

## Phases

1. **Prove it in an app.** A fixed box from a copy of a test map, packed and built by hand: one shop
   front, its room, the street outside. Check scale, handedness, colors, VR in both eyes, shadows,
   collision and frame rate. *Stop and show the user.*
2. **The packer**: any box, clipped ground, building cuts, all rooms, objects, trees.
3. **The panel and one-press build**: box tool, marker, presets, budget, server routes, progress.
   *Usable from here.*
4. **Looks**: baked ground picture, wall detail, window rooms. Compare side by side with the editor.
5. **Extras, each only if wanted**: baked lighting as a `.scene`; a `.var` package for sharing; a `.unitypackage`.

## Tests

- `tests/unitypack.mjs`: package is valid; nothing outside the box except whole buildings; ground
  ends at the edge; triangles face outward; same map gives the same bytes; no rooms rolled again.
- `tests/unitypack-cuts.mjs`: walk rays through each exported doorway and shop window; none may hit
  leftover wall.
- `tests/unity-server.mjs`: refuses other origins, bad names and a second build.
- `tools/unity18/check.bat`: builds a small sample with Unity and reopens the bundle to count
  meshes, materials and missing shaders. Separate from the suite, because it needs Unity.
- The app itself: screenshots in a new scene, never a saved one.

## Risks

- **VR shader variants**: a shader can look right on the desktop and show in one eye only in VR.
  Phase 1 tests it in the headset, which needs the user.
- **Draw calls**: a furnished shop has many small pieces. Merging by material is the main lever.
- **Closed-in rooms are dark** without lamps. The *One room* light option covers the simple case.
- **Sharing**: some models are CC BY. A `credits.txt` is written beside each bundle. Exports for
  private use aren't affected.

## Open question for the user

Which first: streets you can stand in, or single furnished rooms? The plan does both, but the answer
picks phase 1's test scene and what gets polished in phase 4. Assumed: a street with one open shop.
