# World Package format, v1

*Draft for review, 2026-12-13. Not frozen yet. This describes what the editor's
"Engine package" export writes today (`js/export.js`, `formatVersion: 1`) and lists the changes
to make before v1 is frozen ([section 12](#12-changes-before-freezing-v1)).*

This document is for anyone writing a reader for maps made in Open World Map Builder: an engine
importer, a game, a converter or a viewer. The engine package is the open contract. The editor's
own save file (`.mappy`) is not; [section 11](#11-the-mappy-save-file-is-not-this-format)
explains why.

---

## 1. The idea in one paragraph

A map is built in the editor from a few hand-made things (roads, zones, regional packs, terrain)
and a lot of generated things (lots, buildings, their looks, trees, driveways, parking). The
package carries **both, already resolved**. A reader never re-runs the editor's generators:
every building already has its footprint, floors, roof, colours and openings, and every road
already has its graded centre line, lanes and widths. A reader only has to turn records into
meshes, nodes and gameplay objects.

## 2. Files

A package is a folder, or a zip of one (`<name> export.zip`, entries stored uncompressed).

| Path | Required | What it is |
| --- | --- | --- |
| `world.json` | yes | The map. Everything in sections 4 to 10. |
| `manifest.json` | yes | Every style name the map uses, with counts ([section 9](#9-manifestjson-style-names)). |
| `tiles.json` | yes | 256 m streaming tiles and what each holds ([section 10](#10-tilesjson-streaming)). |
| `heightmap.png` | when the map has terrain | 16-bit greyscale heightmap ([section 5](#5-terrain-and-water)). |
| `terrain/detail/<ix>_<iy>.png` | maps over 2 km with shaped ground | 2 m heights for one 256 m tile, 16-bit greyscale ([section 5](#5-terrain-and-water)). |
| `blockout.glb` | optional | The editor's 3D view as one glTF, plain shapes at true size. For checking scale; not meant to be the game's geometry. |
| `people/<design id>.glb` | when the map has person designs | One rigged glTF per person design. |
| `README.txt` | yes | A short human-readable version of this document. |

Readers must ignore files they don't know about.

## 3. Conventions

### Versioning

- `world.json` starts with `format: "open-world-map-builder/engine-package"` and
  `formatVersion: 1`. A reader should refuse a different `format`, and refuse a
  `formatVersion` higher than the one it was written for.
- Within v1, new data only arrives as **new optional fields or new top-level sections**.
  Readers must ignore keys they don't know. Removing or changing the meaning of a field means
  v2.
- `worldVersion` is the editor's internal save version (63 today). It's information only;
  readers must not branch on it.
- `formatRevision` counts the optional additions made within v1 (missing = 0). Revision 1 added
  building `key`, `resolved.openings`, `resolved.entrances` and `resolved.floorsDetail`, and
  `generator`. Revision 2 added `terrain.detail` (2 m detail tiles on maps over 2 km) and the
  tiles' `terrainDetail`. Revision 3 added a building's `resolved.interior` (a room to walk into). Revision 4 added the
  interior's `rooms` and `walls` (a kitchen, stock room or back room and a restroom behind a
  partition), each door's `kind` and `at`, and each piece's `room`. Revision 5 added a building's
  `resolved.yard` (the furniture standing outside an industrial place).
- `generator: { app, build }` names the editor build that wrote the package, for tracing bugs.

### Coordinates and units

- Metres. **X = east, Y = north, Z = up**, right-handed. The origin (0, 0) is the map's centre.
- Points are `[x, y]` or `[x, y, z]` arrays. Numbers are rounded to 0.01 m in most places;
  readers must not rely on that.
- Angles are **degrees, anticlockwise from east** (0 = facing east, 90 = facing north), unless
  a field says otherwise. Exceptions today are listed in section 12.
- Engine conversions:

| Engine | Position from (x, y, z) | Notes |
| --- | --- | --- |
| Godot | `Vector3(x, z, -y)` | metres, Y up, right-handed; north is −Z |
| Unity | `Vector3(x, z, y)` | metres, Y up, left-handed |
| Unreal | `FVector(y*100, x*100, z*100)` | centimetres, Z up, left-handed |

`blockout.glb` and `people/*.glb` follow the glTF convention instead: Y up, east = +X,
north = −Z.

### Shapes

- **Polygon:** an array of `[x, y]` points, not closed (the last point does not repeat the
  first). **Winding is not guaranteed today**; readers should compute it (section 12, item 3).
- **Holes:** `holes` is an array of polygons cut out of the outer one. A missing `holes` means
  none.
- **Polyline:** an array of points in order, open.

### Identity

- Every record in a collection has an `id`: a short string unique within that collection
  (`"hb5s7si"`). Ids are saved with the map, so they stay the same from one export to the next
  as long as the thing exists.
- **Derived records** (lots and buildings made by zoning) keep their ids when the editor lays
  their zone out again, wherever a new lot sits where an old one was. A big road edit can still
  replace them with new ids. Readers that attach game data to ids should expect this
  (section 12, item 8).
- References are by id: `building.lot` → `lots[].id`, `lot.frontageSegment` →
  `roads.segments[].id`, and so on.

### Editor fields

Some records carry fields the editor uses to regenerate them: `seed`, `overrides`, `locked`,
`manual`, `flag`, `pin`, `yard`, `pendingRetype`. They're exported for completeness. **Readers
should ignore them**; the `resolved` object holds the answer they lead to.

### Traffic side

A map drives on the right unless `meta.driveSide` is `"left"` (Japan; set in the editor's Map
panel). `roads.driveSide` states it for every export: `"right"` or `"left"`. Lane offsets already
follow it (direction 1 of a two-way road is on the right half driving on the right, the left half
driving on the left), and so do one-side parking (`laneShift` is signed, metres to the left),
roundabout circulation (`circulation`: `"counterclockwise"` or `"clockwise"`, and `trafficSide` on
each roundabout), and ramp merges. Built-in cars are right-hand drive on a left-hand map.

## 4. world.json: top level

```jsonc
{
  "format": "open-world-map-builder/engine-package",
  "formatVersion": 1,
  "worldVersion": 63,
  "meta": { "name": "Marblehead", "kind": "area", "created": "2026-12-08",
            "baseBiome": "coastal-new-england", "exported": "2026-12-13T16:05:05.545Z" },
  "coordinates": { "units": "meters", "x": "east", "y": "north", "z": "up",
                   "origin": "map centre", "angles": "degrees, anticlockwise from east" },
  "bounds": [-768, -768, 768, 512],      // [minX, minY, maxX, maxY] of all tiles
  "styleLibrary": { ... },               // section 9
  "sharedPalettes": { "red-brick": [{ "v": "#8a4a3a", "w": 4 }, ...], ... }, // section 9
  "terrain": { ... }, "water": [ ... ], "biomeRegions": [ ... ],                  // section 5
  "roads": { ... }, "roundabouts": [ ... ], "footpaths": [ ... ], "rail": { ... }, // section 6
  "zones": [ ... ], "lots": [ ... ], "buildings": [ ... ], "designs": [ ... ],    // section 7
  "access": [ ... ],                                                              // section 7.5
  "trees": [ ... ], "forestAreas": [ ... ], "greenery": [ ... ], "golf": [ ... ],
  "surfaces": [ ... ], "sports": [ ... ], "fences": [ ... ],                      // section 8
  "objects": [ ... ], "pois": [ ... ], "vehicleDesigns": [ ... ], "personDesigns": [ ... ]
}
```

Every array may be empty. A reader must cope with any section being empty.

**"Biome" means regional pack.** The editor's interface calls them *regional packs* (Coastal
New England, Desert Southwest…): a set of styles that decides what generated buildings and
trees look like in an area. The data keys still say `biome` (section 12, item 10).
Since save version 35 the built-in packs include three New York ones (`nyc-brownstone`,
`nyc-outer-boroughs`, `nyc-manhattan-towers`) and the wall material `brownstone`.

## 5. Terrain and water

### terrain

```jsonc
"terrain": {
  "heightmapFile": "heightmap.png", "bitDepth": 16,
  "samples": 1025,          // the image is samples × samples pixels
  "sampleMeters": 2,        // distance between neighbouring pixels
  "originX": -1024, "originY": -1024,   // world position of the south-west corner
  "sizeMeters": 2048,       // (samples - 1) * sampleMeters
  "minHeight": -3.6, "maxHeight": 17.7,
  "seaLevel": 0,            // the water plane, in metres
  "realSeaLevel": 0,
  "firstRow": "north"
}
```

- **Decoding:** `height = minHeight + pixel / 65535 * (maxHeight - minHeight)`. Column 0 is the
  west edge (`x = originX`); row 0 is the **north** edge (`y = originY + sizeMeters`). So pixel
  `(col, row)` sits at `x = originX + col * sampleMeters`,
  `y = originY + sizeMeters - row * sampleMeters`.
- This is the **painted ground**. The editor grades roads, rail and building pads into it.
  Their heights are given on their own records (road `centerline` z, building `groundHeight`),
  and those win over the heightmap where they differ.
- A map with no terrain has `heightmapFile: null` and `flatHeight` (the ground height
  everywhere).

#### terrain.detail (revision 2)

The heightmap is always `samples × samples`, so a map wider than 2 km has one height every 4,
8 or 16 m. Where its ground was shaped (painted, dug, graded, imported) the editor also keeps
2 m heights, in 256 m tiles on the same grid as `tiles.json`. Missing on maps of 2 km or less.

```jsonc
"detail": {
  "sampleMeters": 2, "tileSamples": 128, "tileMeters": 256, "bitDepth": 16, "firstRow": "north",
  "tiles": [ { "ix": 1, "iy": -2, "file": "terrain/detail/1_-2.png", "minHeight": 3.2, "maxHeight": 11.9 } ]
}
```

- Each file is `tileSamples × tileSamples`. Pixel `(col, row)` of tile `(ix, iy)` is the height
  at `x = (ix * tileSamples + col) * sampleMeters`,
  `y = (iy * tileSamples + tileSamples - 1 - row) * sampleMeters`, decoded as the heightmap with
  the tile's own `minHeight` / `maxHeight`.
- Inside a listed tile these heights replace the heightmap. The samples on a tile's east and
  north edges belong to the next tile, or to the heightmap where that tile is not listed.
  Between samples, interpolate bilinearly on the 2 m lattice.
- The heightmap holds the same heights at its own samples (to 16-bit rounding), so a reader
  that ignores the tiles sees the same ground, coarser.

### water[]

`{ id, kind, polygon, holes?, level?, approxDepth? }`. `kind` is `harbor` (open sea, at
`terrain.seaLevel`), `river` or `pond` (lake). `level` is the water surface height in metres
when it differs from sea level. `approxDepth` is a hint in metres.

### biomeRegions[]

`{ id, biome, polygon, holes? }`: areas painted with a regional pack. Outside every region the
pack is `meta.baseBiome`. A building's own pack is already in `buildings[].resolved.biome`, so
readers need these only to dress things the package doesn't list one by one.

## 6. Roads, paths and rail

### roads.nodes[]

`{ id, x, y, z, segments: [segment ids] }`. Junctions and road ends. `z` is the painted ground
there, **not** the road surface (section 12, item 2); use the segment's `centerline` heights.

A junction may be a **scramble crossing** (`scramble: true`, Tokyo): every arm has a zebra just
outside the junction and a stop line behind it, and where four arms meet two diagonal zebras run
corner to corner across the middle; all ways are walked at once while traffic waits. The export
adds `scrambleLayout: { walks: [{ a, b, width, diagonal }], stopLines: [{ a, b }] }` (map metres;
a walk crosses from `a` to `b`, its stripes `width` long across that line).

### roads.segments[]

The stored fields: `{ id, from, to, curve, roadType, lanes, speedLimitMph, walk, park, trees }`.

- `from` / `to` are node ids. The segment's direction runs from → to.
- `curve` is the list of points the road was drawn through between the two nodes (may be
  empty). Readers should use `resolved.centerline` instead.
- `lanes`, `speedLimitMph`, `walk`, `park` and `trees` are hand overrides (`null` = the road
  type's default). The resolved values are below.

`resolved` holds everything a reader needs:

| Field | Meaning |
| --- | --- |
| `centerline` | `[[x, y, z], ...]` the graded centre line, roughly every few metres. **The road surface height is this z.** |
| `length` | metres along the centre line |
| `bridge` | `true` if any of it is raised over water or low ground |
| `oneWay`, `service` | service roads (alleys, ramps) take no zoning |
| `surface` | `asphalt`, `dirt`, … (a style name) |
| `speedLimitMph` | the speed limit in **miles per hour** |
| `laneCount`, `laneWidth` | travel lanes, and the width of each |
| `roadwayWidth` | kerb to kerb, metres |
| `totalWidth` | including sidewalks and verges |
| `sidewalkWidth`, `vergeWidth`, `medianWidth` | per side, metres (median: centre) |
| `laneShift` | sideways offset of the whole lane set from the centre line |
| `parking` | `none` / `one` / `both` sides of kerbside parking |
| `parkingStyle`, `parkingWidth`, `parkingSpaces` | `parallel` or angled, strip width, number of spaces |
| `streetTreeSpacing` | metres between street trees, or `null` |
| `lanes` | see below |

**Lanes:** `{ id, dir, index, offset }`.
- `id` is `"<segment id>:<dir>:<index>"`.
- `dir` is `1` (travels from → to) or `-1` (to → from).
- `index` counts outward from the centre, starting at 0.
- `offset` is metres to the **left** of the centre line, looking from → to (negative =
  right).
- A one-lane two-way road lists a shared lane twice, once in each direction.

### roads.laneConnections[]

`{ node, from, to: [lane ids], edited }`: at a junction node, which lanes a car in lane `from`
may continue into. Every junction with two or more segments is listed. `edited: true` means it
was set by hand rather than worked out by the editor. Together with the lanes, this is a
complete lane graph for traffic.

### roads.markings[]

Hand-painted road markings (crossings, stop lines…), as stored by the editor. The shape of
these records is not yet specified; readers may skip them.

### roundabouts[]

The ring is made of ordinary one-way segments, which are already in `roads.segments`. This
record says which pieces belong together:

`{ id, name, size, center: [x, y, z], outerDiameter, ringRadius, ringWidth, ringLanes,
islandRadius, island, circulation, trafficSide, ringSegments, ringNodes, arms }`

Each arm is `{ segment, node, bearing, twoWay, entersHere, exitsHere, yield, splitterIsland }`,
with `bearing` in degrees anticlockwise from east.

### footpaths[]

The stored path plus `pathType`, `heights` (ground z per point) and
`resolved: { type, name, width, surface, length }`. `type` is `trail`, `walkway`,
`promenade` or `stair-lane`. The points are in `points` (older maps may use `path` or `polyline`).
A stair lane may carry `houses: { use, density }`: it lays out lots of its own down both sides
(see `lots[].lane`).

### rail

`nodes` and `segments` work like roads; each segment has
`resolved: { centerline: [[x, y, z]], length }` and stored `railType` and `grade`. Since world
version 28, `grade` is only `street` (street-running, sharing the road) or `surface` (its own
track). Elevated, trench and underground track is now set by node `level` (metres above or below
the ground, as for roads) and an optional segment `structure`; the centre line z already includes
it. `lines` (named services) and `stations` are passed through as stored; their shape is not yet
specified.

A raised stretch is drawn in the segment's `bridgeStyle` (stored, or Auto from its pack). In the
Tokyo packs (save version 71) Auto is `jp-rc`, a concrete rigid-frame viaduct: square columns in
pairs about every 10 m (never on a road, track or water below), cross beams, a deck on deep edge
beams with a concrete parapet. Its bays over open level ground are closed in as single-storey
shops (gadoshita: an izakaya with a noren and lantern, a glass shopfront or a shutter, every so
often an open passage), drawn with the viaduct; they are not buildings or lots in the export.

Since save version 68 a segment's pack can say how its line is built (a regional pack's
`transit`, for now only Tokyo's). Such a segment's `resolved` also carries:
`tracks: { count, gauge, offsets }` (offsets: each track's centre, metres left of the centre
line), `bedHalfWidth`, `sleepers` (true: rails on concrete sleepers in ballast), and, under an
overhead line, `overhead: { style, contactHeight, portals: [{ at: [x, y], z, normal: [x, y],
mastOffset }] }`: a steel portal over the tracks, a mast `mastOffset` metres each side along
`normal`, the contact wire `contactHeight` metres over each track. A plain one-track line has none
of these keys. Since save v101 it also carries `car`, the pack's train as a car style name (`jp-dmu`
is the rural local line's two-car diesel railcar: no pantograph, an exhaust stack and a radiator on
the roof), and `platformCanopy` (`#rrggbb`) when the pack paints its platform canopies a colour of
its own rather than the line's.

`rail.crossings` (save v68) lists every level crossing, laid out:
`{ rail, road, at, style, reach, panel, stopLines, posts, arms, signs }`. `style` is `jp` (striped
posts with an X sign, two lamps each way, a bell, striped arms) or `us` (crossbuck posts).
`panel` is the four corners of the crossing deck; `stopLines` `[[a, b]]`; `posts` and `signs`
`{ at, face }` (face: the unit direction the lamps or sign look, toward oncoming traffic; a sign
has `kind`, `jp-crossing-ahead` or `us-rxr`); `arms` `{ at, dir, length, raised }`: the pivot,
the way the arm lowers across its lane, drawn raised. A Japanese lane under 4 m wide has no arms.
A surface station (not a street stop, not underground) carries, since save v68,
`resolved: { platformHalfLength, platforms: [poly, poly] }`: two side platforms, 1 m high, as long
as the train that stops there (since save v103 a single-track line whose pack says so, rural Japan's,
has one, on the side of its building). Where its pack builds one (Tokyo) it also has
`building: { type, center, footprint, face, floorHeight, forecourt }` (a one-storey station building
behind a platform at one end, its front `face` away from the line, its floor `floorHeight` metres
up at the platforms' height, `forecourt` the paving from its front to the road or null) and
`gates: [[x, y]]`, the ticket gate cabinets on the platform at its back door. Since save v74 a
Tokyo station also has `concourse: { footprint, floorAbovePlatform, columns: [[x, y]], stairs:
[{ top, bottom, width }] }`: a glazed concourse over the tracks (and over the station building),
its floor `floorAbovePlatform` metres over the platforms, on columns standing on the platforms,
with a stair up from each platform from `bottom` (at platform level) to `top` (at the floor).
A station may be a halt (`halt: true` on the station record, save v103: a country line's
unstaffed stop): its platforms are as long as the train and no longer (20 m at least), one on a
single track, with no building, gates or departure signals; `resolved` then has `halt: true` and
`shelters: [{ footprint, face }]`, a timber shelter on the back half of each platform's middle,
open toward the track (`face`).
A passing loop (`loop: true` on the station record, save v106: a single-track line's station where
trains pass) has `resolved.passingLoop: { side, trackSpacing, from, to, turnout }`: a second track
`trackSpacing` metres to `side` (+1 or -1, the line's left or right) from `from` to `to` metres
along the segment, easing across over `turnout` metres at each end, with a second platform beside it.
It also has `resolved.walkway: { ramps: [poly, poly], deck: poly }`, the level walkway across to it at
the building's end: a ramp down the back half of each platform's end, 1 m to the rails' tops over
3.8 m, and a deck 1.2 m wide over both tracks, its top 1 cm under the rails' heads.
A station with `footbridge` (and a platform each side) has `resolved.footbridge: { deck: poly,
floorAboveRail, stairs: [{ top, bottom, width }] }` instead: a covered deck over both tracks at the
end away from the building, its floor `floorAboveRail` metres over the rails' tops, and a stair down
each platform's middle from `top` (at the deck's edge, at its floor) to `bottom` (on the platform).
`rail.lineFences` `[{ rail, points, style, height }]` is the mesh fence a pack runs along both sides
of its lines, open at crossings and stations. It is not in the top-level `fences`.

A street-running segment may carry `trackbed`: `grass` (rails set in turf, the bed at the median's
height, about 0.2 m up) or `paved`. Without it the editor goes by the road: track lying down the
middle of a median 6 m or wider (road type `neutral-ground`, New Orleans) is drawn in grass.

Aerial lines (`railType` `gondola` or `aerial-tram`, `grade` `aerial`) hang from a cable on towers.
They don't grade the ground and don't cross roads, and node `level` is ignored. Their `centerline`
follows the ground under the cable. `resolved.aerial` gives the cable:
`{ cableSpacing, supports: [{ kind, at: [x, y], ground, cableZ }] }`, in order along the segment.
`kind` is `terminal` (a line's end or a station: a building, the cable 6 m up) or `tower`. The
lower of a segment's two end terminals has `base: true`: the bigger, two-storey station riders
come in at. The two
cables run `cableSpacing / 2` either side of the line through `at`, at `cableZ`, sagging between
supports.

A monorail (`railType` `monorail`, Naha's straddle-beam line) rides concrete beams, one per track,
usually about 10 m up (node `level`, preset 10). It makes no level crossings with the roads under it,
and lots keep clear only of a narrow band under the beams. Its `centerline` z is the top of the
beams. `resolved.tracks` gives the beams' offsets across the line (two tracks, ±1.9 m), and
`resolved.monorail` gives `{ beam: { width, depth }, piers: [{ at: [x, y], s, tangent }] }`. A pier
is a T: a column standing on the ground at `at` and a cap across under both beams. Its bridge style
is `monorail-beam`. A station on a monorail straddles the street up on the beams: a platform outside
each beam with a concourse under them. It has no `stationLayout` building.

## 7. Zones, lots, buildings and access

### zones[]

`{ id, segment, side, from?, to?, use, density, depth, polygon, biome, single? }`.

- A zone is a stretch of one side of a road: `side` 1 = left of the segment's direction,
  −1 = right.
- `from` and `to` are fractions of the segment's length; both missing means the whole side.
- `use` is `residential`, `commercial`, `office`, `industrial` or `civic` (older maps only).
  `density` is `estate`, `low`, `medium` or `high`.
- `polygon` is the band the zone covers.

### lots[]

`{ id, polygon, front: [[x, y], [x, y]], frontageSegment, zone, name? }`. `front` is the edge
that faces the street. `zone` is `null` for a lot drawn by hand.
`lane` (optional, `{ path, use, density, biome? }`): a lot a stair lane with houses lays out along
itself; `front` is then the edge on the lane, `frontageSegment` and `zone` are `null`, and its
building is chosen as for a zone of that use and density (no driveway).
`land` (optional) marks lots laid out for something bigger than one ordinary lot: in the
northeast packs' low industrial zones `farm` (a farm of several ordinary lots' width, up to 180 m
deep), `stop` (a roadside place: country store, delivery depot, last-stop gas) or `coast` (near
water: boatyards and fisheries); in the suburban packs' medium and high density commercial zones
`plaza` (a grocery-anchored strip plaza, up to 150 m deep), `mall` (an enclosed mall, up to 300 m
deep) or `stop` (a small strip of shops on a run too short for either); in their high density
residential zones `complex` (garden apartments or townhomes on a private drive, up to 150 m deep) or
`stop` (a small walk-up apartment building).
`big` (optional, `true`) marks a double lot: two ordinary lots' frontage joined, laid out for a
building type that needs the room (big works in high density industrial zones, and the New York
packs' prewar apartment houses, garden apartments and big stores).

### buildings[]

Top level: `{ id, key, lot, buildingType, designId, groundHeight, center: [x, y], tile, resolved }`,
plus editor fields.

A few buildings are worked out rather than stored, and have no `lot`: a park's fieldhouse (with
`park`, see greenery) and, since save v68, a station's building (with `station`, the
`rail.stations` id; its design is inline in `resolved`). Its floor stands on a foundation at the
platforms' height.

- `key` (revision 1) stays the same as long as the building stands on the same lot, even when the
  editor lays the zone out again and the `id` changes. It is made from the lot's street-front
  midpoint, to the metre (`"b584_-152"`). Attach game data (missions, owners) to `key`.

- `groundHeight` is the height of the building's flattened pad; **every z in `resolved` is
  relative to it**.
- `buildingType` is a style name (`cne-cape`, `warehouse`, `donut-shop`…) listed in
  `styleLibrary.buildingTypes`.
- `designId` names a hand-made design in `designs[]` when the building uses one.

`resolved`, the building as it should be built:

| Field | Meaning |
| --- | --- |
| `biome` | regional pack it was styled from |
| `footprint` | outline polygon of the whole building (all parts together) |
| `floors`, `floorHeight`, `height` | storeys, metres per storey, wall height |
| `frontDir` | `[dx, dy]` unit vector the front faces |
| `setback` | metres back from the lot's front edge |
| `foundation` | designed buildings only, when the design sets it: metres the ground floor stands up on its foundation wall (0–2.5); without it, houses of up to four floors stand 0.5 m up and anything else on a slab |
| `wallMaterial`, `wallColor` | style name and `#rrggbb` |
| `trimColor` | `#rrggbb`, for window frames, corner boards and eaves |
| `windowStyle` | style name (sizes are in `manifest.windowSizes`) |
| `made` | which build of the editor worked this look out; for the editor only, readers ignore it |
| `roof`, `roofMaterial`, `roofColor` | roof type (`gable`, `hip`, `flat`, `mansard`, …, `irimoya`: Japanese hip-and-gable, a hip below a break line and small gables over it), material (Japan adds `kawara`, J-tile, and `ryukyu-tile`, red tile in white mortar), colour. Japanese walls: `tile-cladding`, `alc-panel`, `copper-front`, `weathered-concrete`; window `sliding-sash` (two aluminium leaves; `panes` `[1, 1, 4]`). Traditional: walls `jp-plaster-timber`, `jp-cedar-board`; windows `jp-lattice` (`[9, 1, 0]`), `jp-shoji` (`[4, 2, 0]`) |
| `ridge` | `[[x, y], [x, y]]` the ridge line for ridged roofs, or `null` |
| (roof pitch) | not in `resolved`: a pitched roof's height follows the building type's `roofPitch` in `styleLibrary.buildingTypes` (1 = a house's; rural Japan's minka 1.25–1.4, the gassho house 2.4) |
| `roofSpan` | metres across the roof, perpendicular to the ridge |
| `roofParts` | for L, T and U plans: `[{ quad: 4 points, ridge: 2 points }]`, one roof piece per wing |
| `features` | `["porch", "chimney", …]` extras, each a style name. `fire-escape` is an iron fire escape down the front wall (a balcony at each floor above the ground one, stairs between them, a drop ladder under the lowest); `water-tower` a wooden water tank on a steel stand toward the back of a flat roof; `deco-crown` an Art Deco tower's crown, a few short stepped blocks above the roof and a mast; `balconies` a timber balcony at every floor above the ground on the front and back walls; `dome` / `gold-dome` a dome on a drum with a lantern in the middle of the roof (the roof's colour, or gold leaf); `great-dome` a dome filling most of its roof, its drum ringed by columns; `pediment` makes the `portico` a grand one, wider, its round columns up to three floors under a triangular pediment; `iron-gallery` a roofed iron gallery over the sidewalk the width of the front, on columns about 2.7 m out (`galleryDecks` decks); `iron-balcony` a shallow iron balcony across the front at the second floor; `porte-cochere` a hotel's canopy 8.4 m out over its drive on two columns, with its sign on the roof; `roof-sign` that sign alone (a hotel built to the sidewalk); Japan: `jp-balconies` concrete balconies across the front with solid parapets, a divider and an AC unit per flat, `laundry` washing on poles on them, `wall-ac` AC units on the side and back walls, `outside-gallery` an apato's steel walkway at each upper floor with a stair at one end, `vending` vending machines at the front, `bike-rack` bicycles at the front, `noren` split cloth curtains over the front doors, `chochin` red paper lanterns either side of the front door, `roji-pots` pots and plants along the front at the foot of the wall, `drying-deck` a steel drying deck with washing over the front of the roof; `smokestack` (on a factory, or a bathhouse's slimmer boiler stack); `floor-signs` a sign box on the front of every upper floor, `tate-kanban` a tall sign board standing out from the front near one end, `big-fascia` a lit band across the front over the ground floor, `roof-sign` a sign on a frame along the front of a flat roof; `screen` a big 16:9 video screen high on the front at its corner end (on a stepped tower, on the podium); `truck-ramp` a round spiral truck ramp, one turn a floor up to the roof, standing in the end of the footprint at its front wall's second corner (the walls stop short of it; its diameter is the footprint's depth up to 30 m); on an `irimoya` roof (a castle keep's tiers): `chidori` a small plastered gable at the eave halfway along each long slope, `karahafu` the eave halfway along each long slope swept up into a bell-curved hood over a plastered arch, `shachi` a gold fish on each end of the ridge; `ridge-vent` (a rural Japanese tea factory's) a louvred box along the middle 72 % of the ridge, 0.45 m above it, under a gabled cap 1.7 m wide in the roof's colour |
| `galleryDecks` | with `iron-gallery`: 1 or 2, the floors it has a deck at above the ground |
| `slant` | Japan's road slant plane, or null: `[[floors, inset], ...]`; from that many floors up the front face stands `inset` metres behind the footprint's front wall (the footprint's other walls run straight up), a flat terrace on each step |
| `lowUpper` | metres, or absent: the top storey's height when it is a low loft (rural Japan's machiya, 2.3); `height` already counts it. Its windows are short and sit low |
| `podium` | a podium tower's base, or null: `{ floors, inset, all, wallMaterial, wallColor, windowStyle }`; the first `floors` storeys fill the whole footprint in their own wall and windows, and the tower above stands `inset` metres behind the front wall (behind every wall when `all`) |
| `piers` | true when the floor stands on brick piers with lattice between (`foundation` is their height) |
| `shutters` | `louvered`, `batten` or `mixed` (batten on the ground floor): a leaf open each side of every window, coloured `shutterColor`; null for none |
| `facades` | per wall, see below; `null` means the generator's default pattern |
| `massing` | buildings made of parts, see below; `null` for a single block |
| `structure` | a part built as something other than walls and a roof (on the building or on a section; `height` is then the structure's): `shelter`, `light-tower`, `antler-arch`, `obelisk`, `colonnade`, `water-tower`, `lookout`, `lattice-tower`, `torii`, `temple-gate`, `ishigaki` (a battered stone castle base), `gusuku-wall`, `arch-gate`, `lighthouse`, `ferris-wheel`; rural Japan (save v100, v101): `yubatake` (a hot-water field: timber troughs falling into a pool inside a stone rail, `height` the rail's), `fire-ladder` (a steel fire-watch ladder with its bell, to the tip of its hat), `stone-steps` (a flight rising from the building's front edge of the outline to `height`), `stone-lantern` (to the finial's tip; a village shrine has a pair on its approach, sections `lantern-l`, `lantern-r`), `komainu` (a guardian dog on its pedestal, facing the building's front, to the top of its head), `tetrapods` (a bank of four-legged concrete blocks piled along the part, a row on the ground and one in the gaps on top, each block as wide as the part's height) |
| `sections` | extra parts: a design's sections, or a farm's farmhouse, barn and silo (ids `farmhouse`, `barn`, `silo`). Each is built like a massing piece and may carry its own `wallMaterial`, `wallColor`, `roofColor`, `trimColor`, `windowStyle`, `features` and `look` (`house` or `block`: how to dress its walls); a field it leaves out is the building's. `detached` ones stand on their own ground |
| `center` | shopping centres only (lots with `land: "plaza"` or `"mall"`): `{ kind, main, anchors: [{ u0, u1, v0, v1, color }], pads: [{ u0, u1, v0, v1, kind, color }] }` in the lot's street frame, the stores and pads being among `sections`; or `null` |
| `center` (housing) | housing complexes (lots with `land: "complex"`): `{ kind: "apartments" \| "townhomes", main, spine: { u, w, v1 }, paved: [rect], stallRows: [{ u0, u1, v0, v1, carport }], driveways: [{ u0, u1, v0, v1, gu }], pool: rect \| null, trees: [{ u, v }], lamps: [{ u, v }], homes: [rect] }` in the lot's street frame, a rect being `{ u0, u1, v0, v1 }`. `main` is the clubhouse or mail pavilion, `spine` the drive in from the street, `homes` the apartment buildings or townhome rows (each also among `sections`) |
| `farmstead` | farms only (lots with `land: "farm"`): where the farmhouse and barn stand, `{ side, u0, u1, v0, v1, house, barn }` in the lot's street frame (u along the street, v into the lot), or `null` |
| `gatehouse` | a rural Japanese headman's house only: `{ poly }`, the gatehouse section's footprint (the section itself is in `sections`, id `gatehouse`), or `null` |
| `elevator` | a grain elevator or rice silo only: `{ bins: [{ c: [x, y], r }], top }` (the bins are sections `elev-bin-N`, the headhouse `elev-head`) |
| `garage` | `{ kind: "attached" \| "detached", bays, polygon, drive }`, or `null` |
| `shops` | shopfront rows: `[{ trade, door: "left" \| "right" \| …, awning, sign }]` |
| `stair` | the way up to the floors over a colonial shop: `{ x, w, k, h }`, the strip of the front it takes, in meters along the front wall (corners counterclockwise) from its start (`x` to `x + w`), `k` shops before it, `h` the width of the hall beside it where there is another floor above; `null` where there is none, absent on a building from before there were any |
| `trade` | for single shops: what it sells (`realtor`, `antique`, …) |
| `design` | design id, when built from `designs[]` |
| `openings` | every door and window, as the editor draws them (revision 1, below) |
| `entrances` | the ways in, with stable ids (revision 1, below) |
| `floorsDetail` | each storey of every piece (as `openings` counts them, sections included): `{ piece, floor, base, height, section? }`, `base` above `groundHeight`. A house's ground floor stands on a foundation, so its `base` is about 0.5 (revision 1) |
| `interior` | a room to walk into behind the ground floor's glass (diners, cafes, konbini), or absent: see **Interiors** below (revision 3) |
| `yard` | the furniture standing outside an industrial place (boat stands, stone pallets, racks, tanks), or absent: see **Yards** below (revision 5) |

**Interiors** (revision 3): the room the editor builds behind a building's front door and ground
floor windows when you walk up to it (js/interiors.js). The furniture is the editor's catalog: each
piece names a spec, and the catalog's code (js/furnish.js `F.build(spec)`) builds it. An engine
can build the room from this data. It can also use the Godot template's cookbook, which ships the
rooms ready-made.

What the place is and where its back door goes are rolled when the building is generated and saved
on the building in the editor's map as `interior` (`{use, recipe, venue, back: {i, d} | null, key,
pick?}`, js/buildings.js B.rollInterior; `pick` is a hand-set override from the inspector). The
room's pieces include its building services (diffusers, cassettes, sprinklers, the panel, the water
heater...), and the building's exterior draws the matching rooftop units, condensers, hood fans,
meter and fire department connection from the same plan (INTERIORS_GUIDE.md 1.7 and 1.8).

```jsonc
{ "recipe": "diner",           // diner | cafe | konbini | bank | bar | izakaya | cleaners | laundromat | restaurant (js/interior-kinds.js RECIPE_BY_USE)
  "seed": 51234,
  "frame": {                   // the room's frame in map space
    "origin": [x, y],          //   its front-left inner corner
    "along": [ux, uy],         //   x: along the front, from the origin (a unit vector)
    "inward": [nx, ny],        //   y: into the building
    "floor": 4.0 },            //   z 0: the floor's height (the front door's sill), map metres
  "size": { "width": 12.4, "depth": 9.8, "height": 3.3 },
  "doors": [ { "wall": "front", "kind": "front", "x": 3.1, "width": 1.8, "height": 2.2, "leaves": 2, "open": "swing", "auto": true, "at": [3.1, 0] },
             { "wall": "inner", "kind": "kitchen", "x": 9.6, "width": 0.9, "height": 2.1, "leaves": 1, "open": "swing", "auto": false,
               "at": [9.6, 9.86], "wallIndex": 0, "swing": 1 },
             { "wall": "back", "kind": "back", "x": 10.7, "width": 0.9, "height": 2.1, "leaves": 1, "open": "swing", "auto": false, "at": [10.7, 14] } ],
                               // wall: front | back | left | right | inner; x: the centre along that wall
                               // (left and right run inward from the front; an inner door's x is along
                               // the room's x, its wall walls[wallIndex]); open: swing | slide;
                               // auto: glass that opens by itself as someone comes up; kind (revision 4):
                               // front | back | kitchen | staff | restroom; at (revision 4): the door's
                               // middle (x, y) in the room's frame; swing: 1 opens into the room behind
                               // (+y), -1 toward the front. An inner door is one leaf hinged at its low-x
                               // end (x - width/2, at[1]), the leaf lying along +x when shut, opening
                               // 90 degrees about up. Readers that don't know a door's wall (older
                               // readers meeting "inner") skip that door.
  "windows": [ { "wall": "front", "from": 0.4, "to": 2.6, "sill": 0.5, "head": 2.4 } ],
  "transom": { "bottom": 2.25, "top": 2.9 },   // glass over the front door, or null
  "wallColor": "#efe6d0", "floorMaterial": "floor.checker.1",  // a catalog material, or null
  "rooms": [ { "id": "front", "kind": "front", "rect": [0, 0, 12.4, 9.8], "floorMaterial": "floor.checker.1", "tiled": false },
             { "id": "kitchen", "kind": "kitchen", "rect": [0, 9.92, 10.1, 14], "floorMaterial": "floor.quarry.0", "tiled": false },
             { "id": "restroom", "kind": "restroom", "rect": [10.22, 9.92, 12.4, 14], "floorMaterial": "floor.hex.1", "tiled": true } ],
                               // (revision 4) front first; rect [x0, y0, x1, y1] in the room's frame;
                               // kind: front | kitchen | stock | backroom | restroom; tiled: a tile
                               // wainscot to 1.2 m. Only the front room when the building is shallow.
  "walls": [ { "from": [0, 9.8], "to": [12.4, 9.92], "bottom": 0 } ],
                               // (revision 4) the walls between rooms as boxes (corners from, to) up to
                               // the ceiling from bottom (above 0: a header, as over a walk-in cooler);
                               // inner doors are gaps in them
  "pieces": [ { "family": "booth", "spec": 0, "x": 1.2, "y": 0.7, "z": 0, "angle": 1.5708, "room": 0 } ],
                               // in the room's frame; angle: a turn about up, counterclockwise seen
                               // from above, 0 with the piece's front facing -y (toward the front wall);
                               // room (revision 4): its index in rooms
  "specs": [ { "family": "booth", ... } ] }    // the catalog specs pieces point at
```

A map point from the room's (x, y, z): `origin + along * x + inward * y`, height `floor + z`. The
room's walls stand just inside the building's own, 0.15 m in; the building's door and the windows
listed are the room's. Cut them out of the building's walls to see in.

**Yards** (revision 5): what stands outdoors on an industrial lot (boat shops, stone dealers, oil
depots, contractors...). As with rooms, each piece names a spec of the editor's catalog. The
template's cookbook ships yards ready-made, and `blockout.glb` has them as plain shapes.

```jsonc
{ "cv": 1,                     // the version of the furniture catalog that made it
  "specs": [ { "family": "stone-pallet", ... } ],   // the catalog specs pieces point at
  "pieces": [ { "spec": 0, "kind": "stone pallets", // kind: the part of the yard it belongs to, or null
                "at": [x, y, z],      // its middle, in map space, z on the ground
                "angle": 90 } ] }     // degrees about up, counterclockwise seen from above; 0 with its
                                      // front facing south (-y)
```

**Openings** (revision 1): every door and window, exactly as the editor's 3D view lays them out.
`facades` (below) is only the hand-set rules, and is `null` for most generated buildings, so read
this instead.

```jsonc
{ "kind": "window",            // window | door
  "side": "front",             // front | back | side: which way it faces, against resolved.frontDir
  "piece": 0, "wall": 3,       // piece and wall index: 0 = main (or the whole building without massing), then
                               // the massing wings, then resolved.sections in order
  "section": "ds12",           // when the piece is one of resolved.sections: that section's id
  "x": 3.92,                   // metres along that wall from its first corner, to the opening's centre
  "z": 1.55,                   // centre height above groundHeight
  "w": 1.1, "h": 2.1,
  "at": [590.2, -171.42],      // centre in map space (on the wall's face)
  "facingDeg": 145.6,          // the way it faces outward
  "floor": 0,                  // storey index
  "doorType": "panelled",      // doors: glass | glass-pair | plain | panelled | panelled-pair | garage | roll-up
  "use": "home",               // windows: the room behind it (home, bedroom, shop, office, dining, pizzeria, cafe, ...)
  "panes": [3, 2, 0] }         // windows, when set: lights across and down; a third number of 1 = a shopfront with a transom
```

**Entrances** (revision 1): `{ id, kind, door, at: [x, y], z, facingDeg, floor }`.
- `kind` is `front`, `back`, `side`, `garage`, `shop` or `service` (a roll-up door).
- `id` is the kind, numbered when there are several (`back`, `back-2`). Ids are stable for the same
  building, because the layout is seeded.
- `door` is the index of its opening in `openings`.
- `at` is a point on the ground 0.9 m outside the door, and `z` the ground there above
  `groundHeight`. That's where a character stands to go in.

**Massing** (mansions, winged houses, attached and detached garages):
`{ main: piece, wings: [piece] }`. Each piece is
`{ footprint, z, floors, floorHeight, height, roof, ridge, roofSpan, roofParts, facades,
detached? }`. Build each piece on its own footprint. A `detached` piece (a separate garage)
stands on its own ground, outside `resolved.footprint`.

**Facades:** one entry per wall. Entry `i` is the wall from `footprint[i]` to
`footprint[i + 1]` (wrapping round). An entry has:
- `windows`: a count, or `true` / `false` for "the style's default" / "none";
- `windowStyle`: optional per-wall style;
- `spacing`: metres between windows;
- `door`: the door's position along the wall as a fraction 0–1, or `null`;
- `doorType`: a style name;
- `openings`: optional explicit openings `[{ kind: "window" | "door", door?, x, z, w, h }]`,
  where `x` is the opening's centre in metres along the wall from its start, `z` is its centre
  height above the piece's base, and `w`, `h` are its size.

### designs[]

Hand-made building designs, as authored in the Building Designer. Buildings that use one
already have it resolved, so readers can treat `designs[]` as reference. Fields: `id`, `name`,
`footprint` (design-local metres), `frontSide`, `floors`, `floorHeight`, `roof`,
`roofMaterial`, colours, `windowStyle`, `features`, `facadeRules`, `sections` (extra parts),
`setback`, `parking`, `foundation` (metres the ground floor stands up, or `null` for the
building type's usual). A section's floors start where the part it stands `on` ends; the
designer's one-floor-at-a-time editing makes ordinary sections, so there is no per-floor record.
A `facadeRules` entry may carry `bulge`: that side is an arc, its middle that many metres out
from the straight line between its corners (negative: bent in; at most half the side's length).
Buildings resolved from a design have every curve already built as short straight facets (about
2.4 m and 10 degrees each), with a facade rule per facet, so readers never need to handle arcs.
Optional yard fields (save v103): `homeYard` (the design's building gets the garden, fences and
yard of a home of its `buildingType`, which a design otherwise never does), `yardPack` (the
regional pack whose yards it takes), `yardKura` (odds of a kura out back, 1 for always),
`firePond` (a stone-curbed fire pond in a side yard), `yardRoom` (`[side, rear]` metres of yard
the lot keeps beside and behind the building when the design is placed on open ground; the lot
always keeps the design's `setback` in front), `yardTrees` (`[least, most]` trees in its yard, in place of its type's). The garden itself is in the building's yard
record like any home's.
Optional `pathEnd` (save v103): placed on open ground within 15 m of a footpath's end, the design
stands at the head of that footpath, facing down it, the front of its furthest-out section (a
shrine's torii) at the path's end.

### access[]: where cars leave the road

Every place a car can park off the street (business lots, works yards, driveways, parking lots,
parking garages), ready for a traffic or parking system.

```jsonc
{
  "id": "sf7eyk6f", "kind": "lot",              // lot | pad | yard | driveway | garage
  "owner": "sf7eyk6f",                          // the building or surface it serves
  "entries": [{
    "seg": "ssrmozu", "s": 69.28, "side": -1,   // road segment, metres along it, side (+1 = left of its direction)
    "kerb": [x, y], "inner": [x, y],            // where the entry crosses the kerb, and its inner end
    "lanes": "both",                            // both | in | out
    "width": 6.5, "drive": 0.89,                // drive: metres from the kerb to the lot
    "node": 153,                                // index into aisles.nodes
    "via": "sfo4jrtw"                           // optional: the painted paving it comes in over
  }],
  "aisles": { "nodes": [[x, y], ...], "edges": [[i, j], ...] },  // driving graph inside the lot
  "spaces": [{ "at": [x, y], "deg": 102, "node": 154 }],          // deg: the way a car points when parked
  "capacity": 43, "unreached": 0, "noWay": false
}
```

`unreached` counts spaces with no route from an entry. `noWay: true` means the place has no way
in from a road at all.

## 8. Nature, ground cover and placed things

### trees[]

Single trees, one record each: `{ x, y, z, species, scale, source, ref, tile }`.
- `source` is `placed` (by hand), `street`, `yard`, `area` or `undergrowth`. The last two
  appear only when the export lists forest trees one by one.
- `ref` is the road, building or forest area the tree belongs to.
- `tall`, when present, multiplies the tree's height once more after `scale` (its width stays): trees in a forest grow taller
  than the same tree on a street.
- The list is sorted by tile ([section 10](#10-tilesjson-streaming)).

### forestAreas[]

Forests, parks and lawns as areas for an engine's own foliage scatter:

`{ id, greenery, kind, polygon, holes, areaM2, density, treesPer100m2, clearings, seed,
species: [{ v: name, w: weight }], biome, undergrowth, shrubsPer100m2, shrubSpecies,
editorTreeCount, treesListed }`.

`species` is a weighted mix. In a `forest` each entry also has `scale` (the usual size of that tree there) and `tall` (times its
height again). `editorTreeCount` is how many trees the editor draws there, so a
reader can match the density.

### greenery[]

`{ id, kind, polygon, holes?, layout? }` with `kind` one of `park`, `lawn`, `forest`, `meadow`, `farmland`. (A `meadow` is wild grass and flowers with no trees: its `wood` is the kind
of meadow, `meadow`, `tall`, `dry`, `dunes`, `marsh` or `lily`, its `woodFrom` the part of the world it is from, if not the one it lies in.) This is
the ground cover itself; its trees are the forest area of the same `greenery` id. A park's `layout`
(optional) is `common`, `garden`, `cemetery`, `fieldhouse` or `tombs`, written as laid out (a Chicago pack's park takes `fieldhouse` when none was chosen; `open` and none mean no layout): the editor lays it out from the outline (js/parks.js
`MB.parks.layout`). `common`: an iron fence with gates, gravel paths from the gates to a plaza with a
bandstand, a frog pond, a statue. `garden`: the fence and gates, a lagoon with a footbridge, a path
round it, flower beds, a statue. `cemetery`: wall vaults round it with one gate, rows of above-ground
tombs on crushed shell, no trees. `tombs`: Okinawan turtleback and gabled family tombs spread over it, each with a walled forecourt, facing downhill (out to the nearest edge on flat ground), trees between. `fieldhouse`: the park district's fieldhouse with a terrace, paths to a plaza and out to the edges; the fieldhouse itself is written in `buildings[]` with `park` (this greenery's id) and `designId`. The pieces are not written out; a reader that wants them works them out the same way or ignores the field.

### golf[]

`{ id, kind, polygon }` with `kind` one of `tee`, `fairway`, `green`, `rough`, `bunker`. A green
also has `pin: [x, y]`.

### surfaces[]

Painted ground (paving, grass, sand, rock, gravel, docks, boardwalks, parking lots):

`{ id, kind, polygon, holes?, resolved: { kind, name, group, pattern, color, raisedAboveWater,
patternAngleDeg, parking? } }`.

- `raisedAboveWater` > 0 means a deck on piles at that height above the water.
- A parking surface has `parking: { spaces, stallAngleDeg, stalls: [[x, y, deg]],
  lines: [[x1, y1, x2, y2]] }`.
- `pattern` is the look: paving `concrete`, `asphalt`, `cobble`, `brick`, `flag`, `plank`; loose ground
  `gravel`, `sand`, `beach`, `dirt`, `mud`, `mulch`, `flowers`, `grass`, `worn` (grass worn to bare earth), `rock`,
  `pebbles`, `forest` (fallen leaves), `cracked` (dried mud), `snow`. Loose ground meets the ground
  round it in a ragged edge, up to about 2.5 m of it; the polygon stays the exact outline.

### sports[]

Playing fields and play pieces: `{ id, kind, x, y, angle, z, resolved: { kind, name, size,
scale, outline, lines: [{ points, width, closed }] } }`.

### fences[]

`{ id, points, style, heights, resolved: { style, name, group, kind, height, width, length } }`.
`points` is a polyline and `heights` the ground z at each point. `kind: "barrier"` is a road
safety barrier; `alu` a Japanese aluminium fence (flat slats close together under a broad flat top
rail); `bamboo` a split-bamboo garden fence (upright strips held by three horizontal battens). The `base-fence` style (Okinawa) is `mesh` 2.7 m high with an arm at each post leaning out 0.42 m at 45 degrees carrying three strands of barbed wire. A `floodwall` also has `resolved.floodgates`: `[{ p, t, w, kind, a, b }]`, one for each
place a road or rail line crosses it, where the wall stops: `p` the opening's middle, `t` the wall's
direction there, `w` its width, `kind` `road` or `rail`, `a` and `b` its start and end in metres
along the wall. The editor draws a steel gate panel rolled clear beside each opening.

### objects[]

Things placed by hand: props, vehicles and people.

`{ id, asset, x, y, z, angle, scale, resolved: { name, model, scale, length, width, height,
outline, vehicle?, vehicleDesign?, person?, paint?, folded?, ride? } }`.

- `model` is a path to a glTF in the package (`assets/props/<id>.glb` for an imported model,
  shipped in the package), or `null` for built-in vehicles and vehicle designs (section 12,
  item 6).
- `paint` (`#rrggbb`) is the chosen body colour of a paintable model: multiply the texture
  where the model's paint mask is red by `paint / ride.paint.mean`, in linear colour.
- `ride` marks a rideable model (a folding e-scooter). It is the GLB's `extras.ride`:
  - `parts`: the nodes that move (`steer`, `fold`, `wheelF`, `wheelR`, `stand`), each with a
    right-handed `axis` and its limits (`limitDeg`, `foldedDeg`, `downDeg`, `radius`).
  - `lean.axis`: the whole model leans about the tyres' contact line.
  - `wheelbase`.
  - `rider`: the deck's top, front, back and half-width, and the two grips. The grips ride on
    the part named by `gripsOn`.
  - `parked`: the pose a placed one stands in (`steerDeg`, `standDeg`, `leanDeg`).
  - `handling`: `topSpeed`, `accel`, `brake`, `coast` (m/s, m/s²), `kerb` (metres it rolls up)
    and `reverse`.

  Model frame: +Y up, facing +Z, +X the rider's left. The node tree is
  `body > steer > (fold, wheel_f)` and `body > (wheel_r, stand)`, each node on its pivot and
  unturned. The parked map version is linked by `MSFT_lod` and is not in the scene.
- `folded: true`: a rideable placed folded (the stem down by `parts.fold.foldedDeg`).
- `vehicle: { shape, paint, interior, paint2? }` is one of the editor's built-in vehicle
  shapes.
- `vehicleDesign` names a design in `vehicleDesigns[]`.
- `person: { design, pose, facingDeg }` points at `people/<design>.glb`.

### pois[]

Points of interest: `{ id, name, type, x, y, z, tags, tile }`. `type` is `landmark`, `shop`,
`spawn`, `mission` or `other`. These are the hooks for gameplay.

### vehicleDesigns[], personDesigns[]

The authored designs. `personDesigns[].model` is the path of its rigged glTF in `people/`.
Vehicle designs carry the editor's body description (`body`), which is not specified here;
section 12, item 6 replaces it with meshes.

## 9. manifest.json: style names

`manifest.json` lists every style name the map uses, so a reader can map each one to a real
mesh, material or prefab:

```jsonc
{
  "format": "open-world-map-builder/style-manifest", "formatVersion": 1, "map": "Marblehead",
  "wallMaterials":    [{ "name": "shingle", "uses": 169 }, ...],
  "windowStyles":     [...], "roofTypes": [...], "roofMaterials": [...],
  "buildingFeatures": [...], "buildingTypes": [...], "biomes": [...],
  "treeSpecies":      [...], "roadSurfaces": [...], "roadTypes": [...],
  "railTypes": [...], "railGrades": [...], "waterKinds": [...],
  "greeneryKinds": [...], "golfKinds": [...], "poiTypes": [...], "designs": [...],
  "windowSizes": { "double-hung-6over6": { "width": 1, "height": 1.5, "spacing": 3 } }
}
```

- Lists are sorted by `uses`, most used first.
- `uses: 0` means the name appears only inside a forest species mix.

**styleLibrary** (in `world.json`) is the editor's full catalogue:
- `biomes`: regional packs with their palettes. A palette entry whose `v` starts with `@`
  (`{"v": "@red-brick", "w": 4}`) names a shared material in `sharedPalettes` and stands for all
  its colours at that weight, shared out as the palette weights them. A pack may carry
  `place: {country, region, city}`, where the editor files it in its menus (a library pack without
  one is filed by its id; an unfiled pack of the user's own goes under "Your own packs"). It only
  sorts menus and changes nothing on the map;
  `poles: "jp-concrete"` gives the pack's streets Japanese concrete utility poles (three tiers of
  wire, transformers, drop wires to buildings); `streetLamps` gains `"jp-tall"`;
- `buildingTypes`: sizes, floors, setbacks, fill rules;
- `roadTypes`: the default widths, lanes and speed limit behind each `roadType`. Japanese types
  (`jp-roji`, `jp-lane`, `jp-street`, `jp-arterial`, and Okinawa's `sand-lane`, 4 m of `coral-sand`) have no sidewalk but are zoned streets;
  `centerColor: "white"` paints the centre line white (default yellow); `noCars: true` (the roji)
  is a footway lane; a road under 4 m keeps buildings 2 m from its centre line; `arcade: true`
  (`jp-shotengai`, a covered shopping street) has an arcade roof over it: columns at both edges
  every 6 m, a pitched roof from 6.8 m at the edges to 8 m on the ridge (an importer builds it
  from the road's centre line and width);
- `autoZonePresets`.

Readers need it only for display names and road-type defaults; the generation rules in it are
information only.

## 10. tiles.json: streaming

The map is cut into square tiles, `tileSizeMeters` (256) on a side.

- Tile key: `"ix_iy"`, where `ix = floor(x / 256)` and `iy = floor(y / 256)`.
- Each tile is `{ key, ix, iy, bbox, buildings, lots, roadSegments, railSegments, pois, water,
  forestAreas, treeStart, treeCount }`.
- Buildings, lots and POIs belong to the one tile that holds their centre.
- Roads, rail, water and forest areas are listed in every tile they touch.
- The tile owns trees `world.trees[treeStart .. treeStart + treeCount)`.
- `terrain.samplesPerTile` gives the heightmap pixels per tile.
- `terrainDetail` (revision 2), on a tile that has 2 m heights: the path of its file (see
  `terrain.detail`).

## 11. The .mappy save file is not this format

`.mappy` is the editor's own save: a zip with `manifest.json`, `map.json`, the heightmap,
pictures and reference-map downloads ([MAPPY_PLAN.md](MAPPY_PLAN.md)). It stores the **inputs**
(roads, zones, seeds, overrides) and expects the editor's generators to fill in the rest. Its
inner layout changes whenever the editor needs it to (it is at save version 38).

Readers should use the engine package. The only exception is the live link (roadmap step 4),
which will define its own messages in terms of this format.

## 12. Changes before freezing v1

What the export does today that a frozen public format shouldn't do. Each item is a small
change in `js/export.js` unless noted. Numbers are referenced above.

1. **Per-object geometry.** `blockout.glb` merges meshes by 3D chunk, so a reader can't pick
   out one building to attach a script, collision or a door to. Two ways to fix it:
   - **(a)** Ship `meshes/<tile key>.glb` with one node per building, fence, road piece and
     so on, each named by its record id. Readers then get the editor's look for free and use
     the JSON for behaviour.
   - **(b)** Leave geometry entirely to each importer, which would then have to rebuild roofs,
     facades, porches and gardens from data.

   **Recommendation: (a)**, keeping the data complete so (b) stays possible. It makes the
   Godot importer small, and it makes every future importer small too.
2. **Road node heights.** `roads.nodes[].z` is the painted ground, so a node can sit 4 m under
   its own bridge. Make `z` the road surface and add `groundZ`.
3. **Winding.** Write every polygon anticlockwise (outer) and clockwise (holes), and say so
   here.
4. **Traffic side.** Done in another form: `roads.driveSide` (section 3, Traffic side).
5. **Angles.** `buildings[].pin.ang` is radians (an editor field, but exported). Either drop
   editor fields (item 7) or convert. Everything else is already degrees anticlockwise from
   east.
6. **Missing models.** Imported props now ship at `assets/props/<id>.glb`. Built-in vehicles
   and vehicle designs still have no mesh, only the editor's shape description: ship a glb for
   each vehicle shape and vehicle design used, as people already are.
7. **Editor fields.** Move `seed`, `overrides`, `locked`, `manual`, `flag`, `pin`, `yard` and
   the segment overrides into one `editor: {}` object per record, so the documented part is
   clean.
8. **Stable ids for generated records.** *(Done for buildings in revision 1: `key`.)* Lots and buildings usually keep their ids across
   edits, but not always. For the live link and for game data attached to buildings, add a
   `key` that stays put as long as the building is on the same lot: for example the lot's
   street-front midpoint, which is how the editor itself matches lots.
9. **One shape per field.**
   - `facades[].windows` is sometimes a count and sometimes `true` / `false`;
   - `facades[].door` is a fraction where `openings[].x` is metres;
   - forest `species` use `{ v, w }` where everything else uses words.

   Pick one form for each.
10. **Regional pack naming.** The format freezes once, so this is the cheap moment to rename
    `biome` to `regionalPack` (`biomeRegions` → `regionalPackRegions`, `meta.baseBiome` →
    `meta.basePack`, `manifest.biomes` → `manifest.regionalPacks`) **in the package only**.
    The editor's own data keeps its keys.
11. **Version fields.** *(Done in revision 1.)* Add `formatRevision` (0, 1, 2… as optional fields are added within v1)
    and `generator: { app, build }` so a bug can be traced to the editor version that wrote
    it.
12. **Specify the remaining pass-through records:** `roads.markings`, `rail.lines`,
    `rail.stations`. Until then they stay "may skip".
13. **A graded heightmap.** The heightmap is the painted ground, so every reader has to grade roads
    and pads into it again (the Godot importer does; without it a third of Marblehead's road points
    are buried). The editor already has the graded ground (`Tn.graded()`); ship it as
    `gradedHeightmapFile` too.
14. **A sample package and a checker.** Commit a small exported map as `samples/` and a script
    that checks a package against this document. Importers can test against both.

When these are done, this document drops "Draft" and v1 is frozen.
