# Shapes once, placements many; and tiles everywhere

Two jobs that make bigger maps possible, in the editor and in the engine packages it feeds:

1. **Store each shape once and every place it stands**, not a copy of the shape at every place.
2. **Cut the world into tiles** that are built, kept and loaded on their own, so a map can grow
   without the editor or the engine holding all of it at once.

## Where the size goes today

The cookbook package for the Marblehead test map (268 buildings, a 2 km square) is 242 MB:

| What | MB | Why |
|---|---|---|
| Garden plants (round and cone shrubs, bed flowers) | 47 | every shrub is its own copy of the same 7-sided ball |
| Door and window parts (`js/openings.js`) | 53 | every sash, knob and hinge again for every window, though most windows on a house are the same |
| Building shells | 64 | unique shapes, but stored as 32-bit floats with normals and per-corner colours |
| Fences and hedges | 18 | every picket, post and rail its own copy of a box |
| Other furniture (benches, lamps, grills, paving) | 26 | the same: boxes copied into one big mesh |
| Ground | 17 | a full mesh where a height grid would do |
| Trees and close plants | 8 | already one shape plus placements |

The editor carries the same copies in memory and on the graphics card.

## Phase 1: shapes once, placements many

**1a. An instance channel in the 3D view's geometry builder (`Geo` in `js/view3d.js`).**
- `Geo.box`, the garden shrub (`ball`, round and cone) and `cyl` record *a placement*:
  - which unit shape;
  - a 3x4 matrix (position, turn, size);
  - a colour;
  - the close-level anchor where there is one.
  They no longer write triangles.
- Each unit shape carries its own per-corner shading. A shrub keeps its lighter top and darker
  underside, so the look does not change.
- The editor draws each (material, shape) pair as one `InstancedMesh`. Walking (`js/walk.js`),
  picking and the GLB export read instances as well as meshes.
- Applies to furniture, gardens, fences and hedges.
- Check: editor screenshots before and after match.

**1b. Door and window parts once per design.**
- `openings.js` builds each opening in its own frame. Openings with identical parts share one
  shape, and each opening is a placement of it.

**1c. The cookbook package.**
- Unit shapes and opening designs are written once, and placements as MultiMesh buffers.
- Building shells are written indexed:
  - positions in centimetres, relative to the building's centre (16-bit);
  - colours as bytes;
  - normals rebuilt on load (the shells are flat-shaded).
- Ground is written as a height grid and a colour grid per chunk.

**1d. Godot.** A MultiMesh per shape. Quantised arrays are decoded with packed-array calls, not
per-vertex loops.

Target: Marblehead under 40 MB, built at least as fast as now.

## Phase 2: the 3D view in tiles

- Tiles are 256 m squares, the grid `tiles.json` already uses (`WORLD_FORMAT_V1.md` section 10):
  tile `ix_iy`, where `ix = floor(x / 256)`.
- Every group in the 3D view is built per tile:
  - ground, roads, furniture, fences, trees, buildings and the close level;
  - a building, lot or garden belongs to the tile its centre is in;
  - roads and fences are cut at tile edges.
- An edit rebuilds only the tiles it touches.
- Tiles near the camera are built in full. Far tiles are built cheap: the far tree shapes,
  building shells, no furniture. Tiles past the far distance are not built at all.

## Phase 3: bigger maps in the editor

- Terrain becomes tiles of a fixed sample spacing (2 m, 129 x 129 samples per 256 m tile),
  made when first painted or loaded. The terrain no longer has to be one 1025 x 1025 grid that
  gets coarser as the map grows (16 m samples at 16 km).
- The map file keeps one 16-bit PNG per tile.
- Old maps are cut into tiles when they load, keeping their spacing.
- The 2D view draws the terrain picture per tile.
- Doc records stay world coordinates; nothing else in the format changes.

### Phase 3 design (user's choice, 2026-12-13: "fine where you build")

**Two levels.**
- **The base** is today's grid: 1025 x 1025 samples over the whole map, at whatever spacing the
  map size gives (2 m at 2 km, 16 m at 16 km). It keeps its file keys (`heightmapPng16`,
  `minHeight`, `maxHeight`), so older editors still read it.
- **Detail tiles** are 2 m samples, 128 a side per 256 m tile, on a world lattice: sample (i, j)
  is at (2i, 2j).
  - A tile exists only where something was painted, graded or imported.
  - It starts as a copy of the base under it.
  - Saved in `terrain.detail.tiles["ix,iy"]` as `{ png16, min, max }`.
- **Heights** come from a detail tile where there is one, else the base.
  - A base at 2 m lies on the same lattice, so old maps read exactly as before. They gain tiles
    only where they are edited.

**Edits.** An edit works on a dense window:
1. copy the range out of the tiles and base;
2. run the existing algorithm (brushes, ramps, water carving) with window-local offsets;
3. write back only the tiles that changed.

Undo records the window's differences.

**Grading** writes graded tiles (G) only where a road, track or pad changes the ground:
1. corridors, tile by tile, in road order, as before;
2. pads, building by building, as before.

A graded tile with no height tile under it reads its heights from the base. The 3D view asks
`Tn.gradedAt` instead of reading a dense array.

**3D ground.** One chunk per 256 m tile:
- a 4 m mesh where the tile has detail or the base is 2 m;
- otherwise the base's own spacing, which matches the base exactly along its edges, so no
  cracks where fine meets coarse.

`meshGroundAt` follows the same choice.

**Resizing to a coarser base** first turns the old 2 m base into detail tiles where it has
content, so nothing built loses detail.

**Steps.**
- 3.1: fields and windows in `terrain.js` (heights, brushes, undo); old maps unchanged.
- 3.2: grading on tiles.
- 3.3: save and load of detail tiles.
- 3.4: the 3D ground, `meshGroundAt`, surfaces and water depth.
- 3.5: the 2D picture and contours per tile; resize.
- 3.6: land generation, elevation import and water detection; the export heightmap and the
  Godot importer.

Built on branch `terrain-tiles` (worktree `D:/claudecode/mapbuilder-tiles`) and merged when all of
it passes.

### Phase 3 as built (main, 6ac8be2..73dc1f8, 2026-12-13)

- **Tiles:** `terrain.js` keeps `tiles` (Float32Array 128², row 0 south) on a coarse map
  (sampleMeters > 2). The base holds the tiles' heights at its own samples (put() writes both).
  `Tn.heightAt` reads tiles, else the base; `Tn.detail()`, `Tn.tileCount()`, `Tn.fineTiles()`.
- **Edits through windows:** `win(box, pad, ring)` is the base itself on a 2 m map (all old
  code paths run unchanged: brushes, ramp, water, grading and the elevation stamp hash the same
  as before) and a 2 m copy on a coarse one; `put(w, only?)` writes back changed tiles.
  Undo: a snapshot keeps each tile as it was the first time an edit touches it.
- **Resize** to a coarser base moves the old 2 m ground into tiles where it differs (Marblehead
  2 → 8 km: 28 tiles, 65 ms, heights unchanged to 1e-13).
- **Grading:** the base keeps its pass; detail maps add a 2 m pass per tile that a road, track or
  building reaches (`gtiles`, over the painted). Pads there take their height from the roads-only
  ground, so a few differ from the 2 m map's by up to 28 cm; the rest match to 1e-14.
- **Save:** `terrain.detail.tiles["ix,iy"] = {png16, min, max}`; .mappy packs them as
  `terrain/detail/ix_iy.png`. Only changed tiles are encoded again. 2 m maps save no detail key.
- **3D:** base chunks holed under detail tiles, a 4 m chunk per detail tile with its edges
  snapped to the base's straight edge (seam measured under 1 mm). meshGroundAt and surface
  cutting follow it. The cookbook carries the chunks to Godot unchanged.
- **2D:** a 2 m picture per tile over the base picture; contours on the 2 m lattice when zoomed in.
- **Stamp / generate / export:** the elevation stamp runs on the base and again at 2 m round each
  existing tile; land generation moves tiles with the base (`Tn.setBase`); the package has
  `terrain.detail` + `tiles.json terrainDetail` (format revision 2, WORLD_FORMAT_V1.md 5).
  Godot: `WorldPackage.detail`, `detail_height_at`; test.bat passes on an 8 km package.
- **Known gaps:** an elevation stamp makes no new tiles (outside existing ones it is base
  resolution); painting near roads on a detail map costs ~23 ms a frame (2 km: ~5 ms), mostly the
  2 m regrade and chunk rebuild; the Godot block-out terrain mesh is still the heightmap alone;
  the largest size is still 16 km (N is fixed, so a bigger one means a 32 m base).

## Phase 4: tiles in the engine package

- The cookbook writes `cookbook.json` (the index, shared shapes) and one `.bin` per tile.
- Godot loads tiles by distance from the player and frees them behind. Far tiles get the far
  build from phase 2.
- The live link (editor to engine without re-export) then sends only the tiles an edit touched.

### Phase 4 as built (mapbuilder-godot 96f30f1, 2026-12-13)

- **Package (cookbook version 4):** `bins` lists the files; each array ref is
  `[offset, count, type, zstd length (0 = raw), bin]`. `cookbook.bin` (bin 0) keeps what is drawn
  whole (ground, roads, rail, water, surfaces, far-off tree chunks) and every buffer more than one
  tile uses (a pre-pass counts users per shape). `tiles/<ix>_<iy>.bin` holds a 256 m tile's
  buildings (by centre), the tiled layers' meshes, other meshes up to 1.5 tiles across (by centre)
  and its close plants. `tiles["ix,iy"] = {bin, buildings, meshes, close}` in the index.
- **Godot:** `TileStreamer` builds tiles within 900 m of the player, nearest first, a step at a
  time (a mesh, a 4k-triangle collision piece, a building, a plant model) within 8 ms a frame, and
  frees them past 1.3 radii. A tile's bin is read for its build and dropped; only bin-0 meshes are
  cached. Version 3 packages still build whole.
- **Numbers:** Marblehead (2 km): 20 tiles, shared bin 7.3 MB, largest tile 1.92 MB, 15.8 MB in
  all. 8 km detail copy: 20 tiles, shared 8.0 MB, largest tile 1.88 MB, 16.5 MB. Streaming check
  (300 m reach): 8 of 20 tiles near the start over 89 frames, 885 ms of building, 24 ms the worst
  frame (one big building or plant model; the merged fence mesh's collision was 45 ms before it
  was split). Far away, every tile is freed; back again, the same ones return. `test.bat` passes
  on both; the 8 km copy's walker failures (4 of 40 steep front steps) are the same with v3.
- **Not yet:** far tiles get no far build (whole layers stay in bin 0, the far trees with them);
  the live link; per-tile surfaces, roads, rail and water (phase 2b).

## Order and checks

Phases 1 to 4 in order. Each step ends with:
- the editor comparison shots (`cmp1.mjs`) matching before and after;
- Godot's `test.bat` passing;
- the package size and build time recorded here.

## As built

**1a (2026-12-13).** `Geo.inst`, `UNIT_SHAPES` (box, ball, cone), `placedMeshes` and `mergeInst`
are in `js/view3d.js`. They are used by gardens, yards, poles, surfaces' solids and fences.

On Marblehead:
- furniture: 78k merged triangles plus 33,483 placements (516k triangles drawn);
- fences: 92k merged triangles plus 5,348 placements.

Checks:
- editor shots: no change beyond the run-to-run noise;
- walk1 and walk2 pass (bumping into shrubs; shrubs not standable).

`walk.js` indexes each placement's triangles.

**1b (2026-12-13).** `O.designs(wins, designs)` in `js/openings.js` builds each opening in its own
frame and shares a design among openings whose parts come out the same: 3,492 openings come
down to 80 designs. The editor's close level still uses `O.build`. The cookbook's `OPCHECK=1`
confirms the placed designs give back the drawn parts corner for corner (to 0.1 mm).

Package: 240 MB → 172 MB after 1a, → 122 MB after 1b.

**1c (2026-12-13), first pass.** Every array of 512 bytes or more in the cookbook `.bin` is
zstd-compressed, and Godot decompresses it natively. The package is now 15.7 MB (122.7 MB
unpacked), against 242 MB at the start, so the 40 MB target is met. Indexing, quantising and
ground-as-a-grid are no longer needed for size. They come back only if load time or memory
calls for them.

**2a (2026-12-13).** The small things are tiled: furniture (drives, yards, pads, gardens), placed
objects, poles and fences.
- Each layer's own builder runs per tile, with `tileNow` / `tileItems` set:
  - furniture and objects bucket their items by anchor;
  - poles bucket each road by its box (+80 m), and draw a pole or wire span only in its own tile;
  - fences bucket each stretch by its middle (a barrier by its first point).
- A tile's signature is:
  - the items in it and its eight neighbours;
  - the layer's epoch (ops on what it follows: roads, styles);
  - terrain changes over it.
- Tiles within 1100 m of the camera (plus its height) are built, nearest first, 6 ms a frame.
  Tiles past 1.3x that are let go.
- Exports and the engine cookbook set `V3.allTiles`; snapshots build everything they see at once.
- `V3.tileCheck()` (tile1.mjs) confirms that all tiles add up to the whole-map build exactly, in
  triangles and placements, for every layer.
- Renaming a building rebuilds 3 furniture tiles, not the map (tile2.mjs). Far from the map
  nothing small is built, and the near tiles come back on return.
- Still whole-map: surfaces, roads, rail, water. Buildings and trees were already in 256 m chunks.

**2b, first part (2026-12-13).** Roads, rail and surfaces are still built whole, but the finished
meshes are cut into one per 256 m tile (`tileMeshes` in view3d.js). Each triangle goes whole to the
tile its middle is in, so nothing drawn changes: the pieces add up exactly (t42split.mjs: 72,202
road triangles in 16 tiles). Pieces away from an edit come out byte-identical, so the live link
skips them, and the cookbook puts them in their tiles, so the engine streams roads like
everything else. On Marblehead:
- the live link's ground edit went from 12 MB to 4.3 MB;
- a road edit went from 53 MB to 47 MB; the rest is the buildings and gardens that the road
  move re-laid.

Still whole: the editor's own rebuild of these layers (its cost), water, and tunnels.
