# Code audit: repairs

Audit of all of `js/` (about 36,000 lines), 2026-12-13. Five reviewers each read part of the code
in full; the riskiest claims were then checked by hand. Findings are grouped by what they do to
the user. ✅ = fixed, ⏸ = deliberately left (reason given).

## 1. Bugs (wrong output, lost work, leaks that grow)

| # | Where | Problem | Fix |
|---|---|---|---|
| ✅ 1 | view3d.js `rebuildFurniture` | Garden plant meshes are never removed: every furniture rebuild adds another full copy (GPU leak, shrubs drawn N times, walk raycasts slow down) | `dropKind('plants')` |
| ✅ 2 | view3d.js `dropTreeChunk` | Near-tree geometries (and their `aClose` GPU buffers) leak on every chunk rebuild (each terrain stroke) | strip shared attributes, then dispose |
| ✅ 3 | view3d.js `V3.preview`, `vehiclePreview` | Designer previews never release their WebGL context or materials; repeated open/close can push the browser past its context limit and kill the main 3D view | `forceContextLoss`, dispose materials |
| ✅ 4 | zones.js precommit | Adding to a Set while looping over it: one road edit dirties every zone on the whole connected network | loop over a snapshot |
| ✅ 5 | zones.js | A run on a 2 to 6 m stretch gets cells but no band: it is invisible, unpickable and re-laid out on every commit | one threshold for cells and stretch; empty-band zones dirty only when new or their road changed |
| ✅ 6 | store.js `openFile` | Opening another file drops the last ~2 s of edits to the current one; `newMap` can show "Saved to null" | flush before loading; ignore a finished write for a handle no longer open |
| ✅ 7 | doc.js redo | Redo of an add drops its index: redoing "Send card back" puts the card on top | `apply(op)` |
| ✅ 8 | rail.js dirty boxes | Deleting or moving track does not free the lots it had clipped | box the old geometry too; use `dirtyBoxFns` |
| ✅ 9 | mappy.js thumbnail | Opening map B after A can write A's thumbnail into B's file | clear on load |
| ✅ 10 | export.js save to folder | Throws when the package has `people/*.glb` (a `/` in a file name) | walk sub-folders |
| ✅ 11 | terrain.js `load` | A pending terrain save from the previous map can fire mid-load and squash the new map's heights | cancel the timer; read min/max before the await; ignore flush while loading |
| ✅ 12 | snapshots.js | Every editor open leaks a change listener with its canvas (`D.off` does not exist) | add `off` to the emitter; clear decoded images on load |
| ✅ 13 | walk.js | Opening a map while walking keeps the old map's water and ground | stop and mark dirty on load |
| ✅ 14 | landgen.js | The drawn generation area carries over to the next map | reset on load |
| ✅ 15 | refcards.js area picker | Cancel leaves a window keydown listener | remove on close |
| ✅ 16 | furniture.js | Fish pier and yard fence go stale when water or sea level changes | invalidate on water/terrain |
| ✅ 17 | view3d.js shop rows | A row of shops ignores most trade interiors (gifts, books, ice cream...) | use the one `tradeUse` map |
| ✅ 18 | view3d.js `V3.doors` | Estate houses: the front walk can aim at a wing, not the drawn door | use the built (massing) outline |
| ✅ 19 | view3d.js `capture` | A failure mid-snapshot leaves the live view black-shaded | restore in `finally` |
| ✅ 20 | designer.js | Every Building Designer open leaks two window listeners and a whole canvas | unbind on close |
| ✅ 21 | ui.js modal Esc | Esc on a confirm over a designer closes both; designer keys act behind the confirm | only the top modal takes keys |
| ✅ 22 | designer.js | Ctrl+Z / Ctrl+Y do nothing in the Building Designer | undo keys + Redo button |
| ✅ 23 | library.js | A building type used only by designs can be deleted | count designs too |
| ✅ 24 | zones.js preview | Zoning preview and Box hit-test use the default depth, painting the regional pack's | biome-aware spec |
| ✅ 25 | colour-picker.js | Committing on outside click re-renders the panel under that click | commit after the click |

## 2. Efficiency (hot paths)

| # | Where | Problem | Fix |
|---|---|---|---|
| ✅ 26 | treegen.js | Dragging an object, field or golf area re-grows every forest on every move | those only bump `blockVersion` |
| ✅ 27 | yard.js | Any op anywhere rebuilds every porch's geometry, each frame during a drag | invalidate on roads/lots/style only |
| ✅ 28 | surfaces.js | Deck cache dropped on every op | only surfaces/water/terrain |
| ✅ 29 | surfaces.js, access.js | Parking stripes and entries recompute after every commit anywhere | only surfaces/roads |
| ✅ 30 | garden.js | Every building op invalidates every garden | fences keep their own version |
| ✅ 31 | objects.js | Vehicle and person assets re-triangulated several times per object per frame | memoise `O.asset`, `O.placeable` |
| ✅ 32 | view3d.js `updateShadow` | Walks the whole scene every frame, even with shadows off | only after a rebuild or quality change |
| ✅ 33 | view3d.js render loop | `getBoundingClientRect` every frame | ResizeObserver |
| ✅ 34 | view3d.js ground | 256 identical index buffers | one shared index attribute |
| ✅ 35 | view3d.js water | One shader material kept per lake level ever seen | prune unused levels |
| ✅ 36 | terrain.js smooth brush | Copies the whole 4 MB heightfield every frame | copy only the brushed rectangle |
| ✅ 37 | terrain.js contours | Rebuilt every frame the terrain tool is open | cache on version + camera |
| ✅ 38 | terrain.js card water | Card picture decoded twice per stamp; flood fill written twice | memoise `cardBlue`; one flood fill |
| ✅ 39 | terrain/refcards | DEM cache, grading pads, ImageBitmaps never released | clear on load; `close()` bitmaps |
| ✅ 40 | refcards.js `edgeParts` | Hole rings rebuilt per terrain sample (~1M) | precompute per card |
| ✅ 41 | treegen.js `inBox` | New road bboxes and an area lookup per item per frame | cached `g.bbox`; Map |
| ✅ 42 | zones.js regenerate | Fronts of every zone and `lotsOf` scans per zone on any edit | region-limited fronts; one zone→lots map; clearance once |
| ✅ 43 | zones.js precommit | Regenerate's own polygon writes trigger a second regenerate; library.js regenerates explicitly too | ignore polygon-only zone ops; drop the explicit call |
| ✅ 44 | rail.js, features.js | Track and path buffers rebuilt per candidate lot | cache by geometry |
| ✅ 45 | zones.js tool `draw` | Per-cell paths, runs lookups and allocations every frame; box ranges twice | one path per use; per-frame run map; memoised box |
| ✅ 46 | zones.js `pick` | Scans every lot on every hover | early exit |
| ✅ 47 | zones.js | `corridorCache` keeps deleted segments | drop on removal |
| ✅ 48 | buildings.js | `byLot` rebuilt after every building op inside the derive loops; removed lots scan all buildings | keep the map up to date in place |
| ✅ 49 | buildings.js, access.js | Road bboxes recomputed per segment per building; one segment found by scanning all | cached `g.bbox`; `R.seg(id)` |
| ✅ 50 | furniture.js | Works-yard fence edges scan every lot | bbox prefilter |
| ✅ 51 | rail.js | Crossings invalidated by markings/lane/station edits | only node/segment paths |
| ✅ 52 | roundabouts.js | Ring nodes/segments found by scanning the whole graph, per roundabout per frame | index by roundabout |
| ✅ 53 | view.js roads | Dims looked up before culling; tapers rebuilt every frame | cull first; cache tapers |
| ✅ 54 | fences.js, features.js snaps | Bboxes recomputed per lot/segment on every move | shared box cache |
| ✅ 55 | designers | 3D preview rebuilt on every mousemove/input and on renders that change nothing in 3D | one rebuild per frame; skip when unchanged |
| ✅ 56 | vehicle-designer.js | Part bounds re-triangulated per part per hover | memoise |
| ✅ 57 | person/vehicle caches | Slider drafts clear the shared mesh caches | evict oldest, not all |
| ✅ 58 | walk.js placing | Full aim (raycasts, bisection, every building) every frame | only when pointer or camera moved; bbox prefilter |
| ✅ 59 | export.js glb | Quadratic node lookup | keep the index |

## 3. Redundancy and dead code

| # | What | Fix |
|---|---|---|
| ✅ 60 | CRC32 / base64 / zip in three files (terrain, mappy, export) | one copy in mappy, reused |
| ✅ 61 | mulberry32 copied in landgen and shrubgen; `smooth` twice | `U.mulberry32`, `U.smoothstep` |
| ✅ 62 | Polygon-bbox WeakMap cache written six times | `G.boxOf(ring, pad)` |
| ✅ 63 | `row` / `section` / `check` / `pretty` in designer.js and library.js | one copy in `MB.ui` |
| ✅ 64 | `clone` / `r2` re-declared in the designers; `keyView` bbox; `P.round` | shared helpers |
| ✅ 65 | `HARD` paving table in surfaces.js and access.js | `S.HARD` |
| ✅ 66 | `TRADE_USE` beside `tradeUse` (see 17) | one map |
| ✅ 67 | Dead: `V3.openingsOf`, `Z.zoneAt`, `Z.clearZone`, `U.lerp`, `A.summary`, `PD.NAMED`, `CP.close`, `has(D.redo)` guards, double `terrain`/`water` normalize, identical ternary in poly.js, two identical roads.js op handlers | delete or merge |
| ✅ 68 | `Z.dirtyBoxFor` single-slot hook duplicating `dirtyBoxFns` | removed (with 8) |

## Result

All 68 items in sections 1 to 3 are fixed. One optional part of 55 was skipped: merging runs of
arrow-key nudges into one undo step. Notes:
- 29: access.js rev also follows lots, buildings and the style library, because its list of
  driveways and pads depends on them.
- 43: library.js's explicit regenerate is gone; zones.js precommit already re-lays the lots of
  segments whose road type changed.
- 67: `A.summary` had one user, the park2 test, which now works out the same totals itself.

All regression tests pass on ?v=201. cne4 and cne5 log the known 502 from the tile server.

## 4. Larger refactors

Each one was checked against a before/after dump on a copy of Marblehead with `Math.random` seeded,
so the run is repeatable (two runs of the same code compare identical). The dump covers every
building's `resolved` outline (plus 25 synthetic designs with sections), driveways, yards, pads,
gardens, porches, parking and access, and a hash of every mesh in the 3D scene.

| What | Result |
|---|---|
| the lot frame (front edge, u/v, extents) built six ways across buildings, furniture, garden, access | ✅ `B.frontFrame(lot)`; identical |
| road station/side helpers across furniture and access | ✅ `R.stationAt(geo, x, y)` + furniture `frontage()`; identical |
| roof output and facade mapping copied in `B.resolveWith` | ✅ `roofOn()` (3 copies), `facadeOf()` (2); identical incl. design sections |
| `buildYards` / `buildPads` helpers; portico and awning twice; `objectStander` vs `standOn` | ✅ `frameSheet`, `gatewayIn`, `portico`, `shopAwning`, `onRoadTop`; 3D identical |
| one designer shell and one turntable for the previews | ✅ `MB.ui.designerShell`, view3d `turntable()`; preview pixels identical, listeners/Esc/undo keys as before |
| vehicle geometry plumbing across vehicles / vehicle-designs / vehicle-fits | ✅ `Ve.pack`, `Ve.emitShape`, `Ve.placer`, `Ve.frame`; float32-identical. Left alone: free-shape vs fitted primitives (they differ), the bonnet line (different formulas) |
| the polyline-tool code shared by fences and footpaths | ✅ `T.makePolylineTool`, `T.polylineKind` in tools.js; UI-driven before/after dump identical (−47 lines net) |
| card coverage and ring-distance helpers across terrain / landgen / refcards | ✅ `Ref.ringDist`, `Ref.stampedAt`, `Ref.feather`, `Ref.cover`; stamp/generate/preview identical |
| curved highway ramps split at the wrong place | ✅ fixed: graph.js keeps its own flattening (`R.baseGeo`) and maps the drawn ramp to `t` at the same distance along (was up to 5.7 m off; now under 3 mm). Other roads identical |
| the O(n²) neighbour scan in `rebuildRoads` | ✅ grid of road boxes, same roads in the same order; identical |
| per-item 3D caches for surfaces, fences, yards and pads | ⏸ measured on Marblehead: a surface or fence edit rebuilds in ~28 ms, so a cache buys nothing yet. A road edit costs ~690 ms (furniture ~290 ms of it); worth a look if road editing feels slow on a big map |
| media.js picture bytes held for the session | ✅ copies the open map and its undo history no longer use are let go on load and after edits; the shared store is never touched, and a copy whose store write failed is kept |
| native colour inputs in the Building and Vehicle designers | ✅ the shared colour picker (regional pack and classic colours, car paints, colours on the map, recent, custom, eyedropper); commits on close as before |
