# Open World Map Builder — App Design Doc

Dec 6, 2026 · @Jason

## Audit Summary

**What was strong:** A clear core idea: a Cities: Skylines-style authoring tool for a modern open world, where buildings are described by type and regional pack rather than hand-modeled, and an engine handoff later.

**Filled in during drafting:**

- Split the tool into a 2D top-down editor first; terrain and the 3D view arrive together in M4.
- Made the world file (JSON) the single source of truth, so the browser app and any engine read the same data.
- Defined how a building's look is chosen: manual override, then building type, then regional pack, then global defaults.
- Broke the work into seven milestones, with the engine choice as a decision gate before M7.

**Assumptions made (please confirm or correct):**

- This is an authoring tool, not a game: no traffic, citizens or economy simulation.
- The browser stores style *intent* ("double-hung sash windows, brick, gable roof"); real textures and models live in the engine.
- Single user, desktop browser, local files only: after the first save, every change auto-saves to the map's file (Chrome on desktop). No Firebase and no server.
- Units are meters.

**Decided since the first draft:**

- Road creator with dirt, residential, one-way, collector, avenue and highway types; a marking tool for lane lines, crosswalks and parking.
- Zoning tool that auto-generates buildings along roads, plus an auto-zone toggle on the road tool.
- Flight Simulator-style generation: the lot shape drives the building.
- Compressed, variable scale, GTA-style: Boston and the North Shore at roughly Liberty City size, with Logan and Marblehead Harbor scaled up and filler like Marblehead Neck scaled down.
- Must-have places: Boston, East Boston, Logan, Revere, Lynn, Marblehead/Swampscott.
- Each map is its own file; some maps are regions of several towns.
- Gameplay data (lanes, speed limits, pedestrian paths, points of interest) is exported with the geometry.
- Terrain painted Cities: Skylines style, starting from resizable USGS elevation; approximate underwater depth.
- OpenStreetMap reference overlay inside the app, trace-only.
- Local files only, auto-saving after the first save; Chrome on desktop.
- Rail tool for commuter rail, subway, light rail and freight, with grades, named lines and stations; painted in 2D in M2, shown in 3D in M4.
- Snapshots: 2D or 3D views exported as PNG with building highlights, shapes and text, saved for re-editing; 2D has VTT grid and scale options. 2D in M3, 3D in M4.
- Trees: street trees from road types, yard trees from auto-fill, forests and parks fill themselves, plus hand placement; species by regional pack; edits to generated trees stick.
- Everything is 2D through M3; terrain and the live 3D view arrive together in M4.

**Still open (needs your call before Claude Code starts):**

- Map size in kilometers for the North Shore map, using Liberty City as the yardstick.
- How much extra terrain detail (rock, cliffs, erosion) the engine should add on top of the painted terrain.
- Starting list of regional packs and building types (a draft list is in this doc).

## Overview

Open World Map Builder (working name) is a browser app for laying out a modern town or city the way a city-builder game does: draw roads, paint greenery and zones, and drop in buildings. The output is a structured world file that a game engine (Unreal, Godot or Unity) can rebuild into a playable open world.

**Chief design goal:** bring what makes Cities: Skylines and SimCity satisfying into map authoring. Placing a road, zoning a street and watching it fill in should feel like playing a city builder, not like a world-building tool bolted onto an engine editor. When a feature choice is close, pick the one that keeps that feel.

Buildings are not hand-modeled by default. Each one carries a building type, a regional pack and a random seed, and those three things decide its color, windows, materials and roof. When the defaults aren't right, any building can be locked, tweaked or replaced with a custom design.

**World scale:** compressed, not 1:1. Real geography is the inspiration, not the template, because true-scale maps make travel slow and dull. The first target is Boston and the North Shore, with the whole North Shore about the size of GTA III's Liberty City. Each map is its own world file; some maps cover a single area, others are regions containing several towns.

**First map's must-have places:** Boston, East Boston, Logan Airport, Revere, Lynn, and Marblehead/Swampscott. These anchor the layout; the compression happens in the space between them.

**Variable scale, GTA-style.** There is no single compression ratio. Each area, even part of a town, gets the scale its gameplay and recognizability need, and the space between landmarks absorbs the difference.

- **Scaled up:** places that must feel big or can't be faked small. Logan Airport is far larger relative to its surroundings than in reality, because runways and terminals only read at near-true size. Marblehead Harbor and the causeway out to the Neck stay large enough that the harbor feels like a harbor.
- **Scaled down:** places that only need their essentials. Marblehead Neck keeps its recognizable houses and road, not every lot.
- **Never scaled:** objects. Roads, cars, doors and buildings stay true human size; only distances and area footprints compress.

In the tool this is handled by the reference cards: each OpenStreetMap or elevation card carries its own scale, so you trace Logan from a card scaled up and the Neck from one scaled down, then stitch them with your own roads and terrain.

**Done looks like:** Jason opens the app, lays out a compressed North Shore town in an evening, rerolls the houses on one street until the mix of colors looks right, hand-designs the town hall, previews it all in 3D, and exports a package that loads into the chosen engine with real assets swapped in.

## Core concepts

The map is built from eight kinds of objects, stacked as layers so each can be shown, hidden or locked.

| Layer | What it is | How it's placed |
| --- | --- | --- |
| Terrain and water | Heightmap, sea level, harbors, rivers and ponds with approximate depth | Terrain and water brushes, optionally starting from imported USGS elevation (M4) |
| Regional pack regions | Large painted areas that set the regional look (e.g. classic Northeast urban, coastal New England, dense downtown) | Brush or polygon; every point on the map belongs to exactly one regional pack |
| Roads | A graph of nodes and segments; each segment has a road type from the road creator (surface, lanes, direction, width, sidewalks, median), plus markings and speed limits | Click-to-place with straight and curved modes, snapping to existing nodes; intersections generated automatically |
| Greenery | Parks, lawns, forest, farmland and trees (street, yard, area fill and hand-placed) | Area brush or polygon for ground cover; scatter brush with density for trees |
| Zones | A use (residential, commercial, office, industrial, civic) and a density (low, medium, high) painted along roads; zoned lots fill with generated buildings automatically | Zoning tool along road frontage, or the road tool's auto-zone toggle; splits into lots automatically |
| Lots | Parcels with a road-facing edge, created from zones or drawn by hand | Auto-subdivided from zones, or drawn as a polygon |
| Buildings | One structure on a lot: type, regional pack, seed, overrides | Auto-filled into lots, placed by hand, or placed from a custom design |

Rail lines are an eighth layer, kept separate from roads: a node-and-segment graph with rail type, grade (underground, surface, elevated, trench), named colored lines and stations. See the rail tool below.

**Road creator.** Road types are defined in a road creator, not hard-coded, so new types can be added the way Cities: Skylines offers a menu of roads. Each type sets surface, lane count, one-way or two-way, lane width, sidewalks, parking, median and street trees. Starter set:

| Road type | Surface | Lanes | Direction | Extras |
| --- | --- | --- | --- | --- |
| Dirt road | Dirt/gravel | 1–2 | Two-way | No sidewalks or markings |
| Residential street | Asphalt | 2 | Two-way | Sidewalks, curbside parking |
| One-way street | Asphalt | 1–2 | One-way | Sidewalks, parking one side |
| Collector road | Asphalt | 2–4 | Two-way | Sidewalks, turn lanes |
| Avenue | Asphalt | 4–6 | Two-way | Median, street trees, wide sidewalks |
| Highway | Asphalt | 4–8 | Two-way, divided | Shoulders, on/off ramps |

**Marking tool.** Paints road markings and details on top of the road graph: lane lines, crosswalks, stop lines, parking spaces and turn arrows. Defaults come from the road type; the marking tool overrides them at specific spots.

**Zoning tool.** Paints zones on frontage cells: every road side carries a row of cells about 4 m long, shown while the tool is active. Each painted stretch (a run) has a use, a density and a depth. Brushes: Brush (drag along streets, three sizes), Box (drag a rectangle over a block), Street (a whole side) and Lot (one lot of the current use, placed where you click; `[` and `]` change its width). Right-drag dezones. A run's lots fall on a pattern fixed to its side, so repainting part of a street leaves the lots on the rest where they were. Each lot gets a generated building that fits its shape (see Building system). See ZONING_PLAN.md.

**Auto-zone while painting roads.** The road tool has an auto-zone toggle with a preset picker. A preset bundles a regional pack, a zone use and a density, for example "Classic Northeast urban, residential, medium density." With it on, painting a road zones both sides, stamps the preset's regional pack on those zones, splits the frontage into lots and fills them with generated houses in one stroke. Turn it off to lay bare roads; zones and buildings it created can still be edited, rerolled or deleted like any others.

**Rail tool.** Paints rail lines the same way roads are painted: a separate graph of nodes and segments with straight and curved modes, snapping and automatic junctions. Each segment has a rail type and a grade:

| Rail type | Grade options | Notes |
| --- | --- | --- |
| Commuter rail | Surface, elevated, trench | Wide curves; crosses roads at level crossings or bridges |
| Subway | Underground, surface, elevated | Underground track is drawn as a dashed line in 2D and hidden in 3D except for portals and stations |
| Light rail / streetcar | Street-running, surface | Street-running track rides inside a road segment's lanes |
| Freight | Surface | Sidings and yards |

**Stations** are placed on a line and come in surface, elevated and underground types; underground stations show an entrance building or headhouse on the surface. Each line has a name and color (for example a Blue Line to Revere, a commuter line to Lynn and Swampscott), and every station is exported as a point of interest. Where rail meets a road, the tool adds a level crossing, a bridge or an underpass based on the two grades. Trains are not simulated; lines, stations and grades are authored and exported for the engine.

**Trees.** Trees come from three generators plus hand placement, so a new street looks lived-in without extra work:

| Source | How trees are placed | Stored as |
| --- | --- | --- |
| Street trees | Road types with street trees (e.g. avenue, residential street) place them along the sidewalk at the type's spacing; gaps at driveways, intersections and crosswalks | Generated from the road segment and its seed |
| Yard trees | Auto-fill adds 0–3 trees per lot in setbacks and yards, from the lot's seed and the building type (none for downtown or office types) | Generated from the lot and its seed |
| Forest and park fill | Painted forest, park and lawn areas fill themselves at the area's density and clearing size | One area with density and seed, not individual trees |
| Hand-placed | Tree scatter brush or single placement | Individual trees |

**Species come from the regional pack.** Each regional pack has a weighted species list (coastal New England: maple, oak, pitch pine, birch), and each area or road type can override it. Size and rotation vary by seed.

**Editing generated trees.** Any generated tree can be moved or deleted; doing so turns it into a hand-placed tree or a recorded removal, so it stays that way when the road, lot or area regenerates. Rerolling a lot or area rerolls its trees with it.

**Terrain tool.** Works like Cities: Skylines: not a full sculpting suite. Real elevation can be imported as a starting point, then painted over. Brushes to raise, lower, smooth, level and slope; a water tool to set sea level and paint harbors, rivers and ponds, which forms the coastline. Roads grade to the terrain (cuts, fills, bridges over water), and lots flatten under buildings.

**Elevation import.** Real terrain comes from the USGS 3D Elevation Program (about 10 m resolution across the US) or another open elevation source; OpenStreetMap has no usable elevation. You pick an area, import it as a terrain card, then move, scale and rotate it to fit the compressed map, with a separate height scale so shrunken hills don't turn into cliffs. Imported terrain becomes ordinary heightmap data you can keep painting. Underwater depth is included but only needs to be approximate: a depth brush, optionally seeded from rough NOAA bathymetry. Sea level and where the shoreline falls are what must be right.

**Reference overlay.** OpenStreetMap data shown inside the editor as a tracing layer under your own streets, with opacity and show/hide. Because the map is compressed, the overlay isn't one fixed layer: you clip an area (say, downtown Lynn) into a reference card, then move, scale and rotate each card on its own to fit your version. Reference cards are saved in the map file so they're there next session, but are stripped on export; they only guide painting. Streets are trace-only: no snapping or auto-trace from OpenStreetMap, since your streets are your own version.

**Draft building types:** single-family house, townhouse/row house, small apartment (3–5 floors), mid-rise apartment, corner shop/mixed-use, strip retail, office low-rise, office tower, warehouse/industrial, gas station, civic (school, town hall, church, fire station).

**Draft regional packs:** classic Northeast urban (brick rowhouses, triple-deckers), coastal New England, suburban Midwest, desert Southwest, Pacific Northwest, Southern/Gulf, dense downtown, rural farmland.

## Views and tools

The app has six views; the Map Editor is the landing view.

| View | Purpose | Arrives in |
| --- | --- | --- |
| Map Editor | Top-down 2D canvas with pan/zoom, grid, layer panel, tool bar and an inspector for the selected object | M1 |
| 3D Preview | Orbit and fly camera over the same world; opens as a split pane or full screen | M4 |
| Snapshot | Frame a 2D or 3D view, highlight buildings, add shapes and text, export PNG (with VTT grid options in 2D) | M3 (2D), M4 (3D) |
| Building Designer | Draw a footprint, set floors and roof, assign facade rules; save as a reusable design | M5 |
| Style Library | Edit regional packs, building types and road types (the road creator): palettes, window styles, materials, roof options, lanes, weights | M3 |
| Project | New/open/save, autosave status, export | M1 (export in M6) |

**Map Editor tools:** select/move, road (straight, curve, delete) with auto-zone toggle, road type picker, marking tool, footpath tool, point-of-interest marker, rail tool and station placer, zoning tool, lot draw, greenery brush, tree scatter, regional pack brush, place building, reference cards, eraser, measure. From M4: terrain brush, water tool, elevation import.

**Everywhere:** undo/redo (Ctrl+Z / Ctrl+Shift+Z), keyboard shortcuts for every tool, snapping toggle, and a status bar showing cursor position in meters.

**Snapshots (PNG export).** A snapshot renders a view of the map to a flat image, then lets you mark up that image like an annotated screenshot, for meetings, discussions or use as a battle map on a VTT.

1. **Capture:** in the 2D editor drag a rectangle over the area; in 3D, set the camera and press Snapshot. Pick the output size. The view is rendered to a flat raster image; the map underneath is not touched.
2. **Mark up the image:** drop shapes on top of the rendered picture to call out important buildings and locations: circles, rectangles, frames and callout boxes, arrows, freeform lines, pins and text labels, each with stroke color, fill and opacity. Click a building in the image to tint it a highlight color; the snapshot knows which pixels belong to which building, so the tint follows its exact outline. Markup lives on its own layer above the image, in image pixel coordinates.
3. **Save:** export the flattened PNG (image plus markup). The snapshot, meaning the captured image and its markup layer, is saved in the map file so it can be reopened and the markup edited and re-exported. Recapture refreshes the image from the current map while keeping the markup in place, for when the map has changed but the framing hasn't.

**VTT options (2D only):** export at a set pixels-per-grid-square (default 100 px per 5 ft / 1.5 m square, the common VTT size), with an optional grid overlay, true top-down orthographic view and no perspective, so the image drops onto Foundry, Roll20 or Owlbear Rodeo at the right scale. The markup layer can be left off for a clean player map.

Snapshots are a presentation layer: markup sits on the image, never on the map, and snapshots are stripped from engine export.

## Building system

Every building is described by its type, its regional pack and a seed; the seed makes randomness repeatable, so the same building looks the same in the browser and in the engine.

**Shape drives the building.** Generation works the way Blackshark.ai populated Microsoft Flight Simulator: start from a footprint, then build up from it. Whatever shape a lot or drawn footprint has, the generator fits a building to it automatically.

1. **Footprint:** the lot polygon minus the type's setbacks (front, side, rear), or a footprint drawn by hand.
2. **Massing:** extrude to a floor count from the type's range; tall types may step back upper floors.
3. **Roof:** pick a roof type the regional pack and type allow, and fit it to the footprint (gable along the long axis, hip on near-square shapes, flat on large or irregular ones).
4. **Facades:** split each wall into floors and bays, then place windows, doors and trim from the style kit, with the front door on the road-facing side.
5. **Finish:** palette color, materials and small variations (porch, chimney, dormers, AC units) from the seed.

Irregular lots (corners, curved streets, wedges) are the point, not an edge case: odd shapes should produce odd but believable buildings.

**Three ways to get a building:**

1. **Auto-fill:** a zoned lot gets a building whose type is picked from the zone's use and density, and whose regional pack comes from the zone if a preset stamped one, otherwise from the regional pack region underneath.
2. **Place by hand:** pick a building type and click a lot; the regional pack is still inherited unless overridden.
3. **Custom design:** place a design made in the Building Designer (footprint, floors, roof, facade rules). It still inherits regional pack colors and materials unless they're locked.

**Randomize:** selecting a building and pressing Randomize (R) rolls a new seed, which picks a new color, window style, roof variant, floor count within the type's range, and setback. Randomize works on a multi-selection too, for rerolling a whole street. Any property can be locked so rerolls leave it alone.

**How a building's look is resolved** (first match wins, per property):

1. A locked or manually set value on that building.
2. The building type's rules (e.g. office towers: 8–30 floors, curtain-wall windows, flat roof).
3. The regional pack's style kit (e.g. coastal New England: clapboard and shingle, white/grey/navy/barn red palette, double-hung windows, gable roofs).
4. Global defaults.

When a type and regional pack both offer options, the generator picks from the overlap using weights in the Style Library (a house in desert Southwest gets stucco and flat or tile roofs; the same house type in coastal New England gets clapboard and gables).

**Style kits store intent, not textures.** A kit says `windowStyle: "double-hung-6over6"` and `wallMaterial: "clapboard"`; the 3D preview draws a simple color and pattern for each, and the engine importer maps each name to real meshes and materials.

## Data model

One world file (`world.json`) is the source of truth; the editor, the 3D preview and every engine importer read it, and nothing else holds world data.

&#91;embedded content: world file pipeline · 2 inputs, 3 outputs\]

The editor and Style Library write the file; the preview, glTF export and engine importer only read it.

**Coordinates:** meters, X = east, Y = north, Z = up, origin at map center. Each engine exporter converts (Unreal: centimeters, Z-up; Godot and Unity: meters, Y-up).

**Top-level shape:**

```json
{
  "version": 1,
  "meta": { "name": "North Shore", "kind": "region", "sizeMeters": null, "created": "2026-12-06" },
  "styleLibrary": { "biomes": [], "buildingTypes": [], "roadTypes": [], "autoZonePresets": [] },
  "terrain": { "sampleMeters": 2, "heightmapPng16": "<base64>", "seaLevel": 0, "heightScale": 0.6 },
  "water": [ { "id": "w1", "kind": "harbor", "polygon": [], "approxDepth": 8 } ],
  "biomeRegions": [ { "id": "b1", "biome": "coastal-new-england", "polygon": [[0,0],[400,0],[400,300]] } ],
  "roads": {
    "nodes": [ { "id": "n1", "x": 0, "y": 0 } ],
    "segments": [ { "id": "s1", "from": "n1", "to": "n2", "roadType": "residential-street", "curve": [[50,20]], "speedLimitMph": null } ],
    "laneConnections": [],
    "markings": [ { "kind": "crosswalk", "segment": "s1", "at": 0.95 } ]
  },
  "footpaths": [ { "id": "f1", "points": [] } ],
  "rail": {
    "nodes": [ { "id": "rn1", "x": 0, "y": 0, "z": -12 } ],
    "segments": [ { "id": "rs1", "from": "rn1", "to": "rn2", "railType": "subway", "grade": "underground", "line": "blue", "curve": [] } ],
    "lines": [ { "id": "blue", "name": "Blue Line", "color": "#1f4fa0" } ],
    "stations": [ { "id": "st1", "name": "Revere Beach", "segment": "rs1", "at": 0.5, "kind": "underground" } ]
  },
  "greenery": [ { "id": "g1", "kind": "park", "polygon": [] } ],
  "trees": [ { "x": 12.5, "y": 40.2, "species": "maple", "scale": 1.1 } ],
  "treeAreas": [ { "id": "ta1", "greenery": "g1", "density": 0.7, "seed": 9137, "species": null } ],
  "treeRemovals": [ { "source": "lot", "id": "l1", "index": 2 } ],
  "zones": [ { "id": "z1", "use": "residential", "density": "medium", "biome": null, "polygon": [] } ],
  "lots": [ { "id": "l1", "polygon": [], "frontageSegment": "s1", "zone": "z1" } ],
  "buildings": [
    {
      "id": "h1", "lot": "l1", "buildingType": "single-family", "seed": 48213,
      "designId": null,
      "overrides": { "wallColor": "#2b3a55" },
      "locked": ["wallColor"],
      "resolved": { "floors": 2, "roof": "gable", "wallMaterial": "clapboard", "windowStyle": "double-hung-6over6" }
    }
  ],
  "designs": [ { "id": "d1", "name": "Town hall", "footprint": [], "floors": 3, "roof": "hip", "facadeRules": [] } ],
  "pois": [ { "id": "p1", "name": "Marblehead Harbor", "type": "landmark", "x": 0, "y": 0, "tags": [] } ],
  "referenceCards": [ { "id": "r1", "source": "osm", "bbox": [], "x": 0, "y": 0, "scale": 1.4, "rotation": 0, "opacity": 0.5 } ],
  "snapshots": [ { "id": "sn1", "name": "Lynn waterfront pitch", "mode": "2d", "frame": [0, 0, 300, 200], "camera": null, "widthPx": 3000, "vtt": { "pxPerSquare": 100, "squareMeters": 1.5, "grid": true }, "hiddenLayers": ["trees"], "imagePng": "<base64>", "buildingMaskPng": "<base64>", "markup": [ { "kind": "tint", "building": "h1", "color": "#e4572e", "opacity": 0.6 }, { "kind": "circle", "xPx": 1240, "yPx": 860, "rPx": 140, "stroke": "#e4572e", "fill": null }, { "kind": "text", "text": "Proposed station", "xPx": 1300, "yPx": 1040, "sizePx": 48 } ] } ]
}
```

Null values mean "use the default" (a null speed limit uses the road type's; a null zone regional pack uses the region's). `sizeMeters` stays null until the map size is decided. `referenceCards` and snapshots are stripped on engine export.

Regional packs were first called biomes, and the file keeps that name for them: `styleLibrary.biomes`, `biomeRegions`, and the `biome` field on zones, fills, presets and buildings.

**Why `resolved` is stored:** the generator's output is written into the file, so an engine importer never has to re-run the browser's random logic to get the same result.

**Gameplay data travels with the geometry.** The world file carries what the game needs to run, not just what it looks like:

- **Traffic lanes:** per-lane direction, turn permissions at each intersection, and lane connections, derived from road type and editable with the marking tool.
- **Speed limits:** a default per road type, overridable per segment.
- **Pedestrian paths:** sidewalks and crosswalks from road types and markings, plus hand-drawn footpaths through parks.
- **Points of interest:** named markers (landmarks, shops, spawn points, mission locations) with a type and free-form tags.

Most of this is generated automatically from road types, so the default case needs no extra work; overrides are there for the spots that matter.

**Terrain** is stored as a heightmap (16-bit, one sample every 2 m) embedded in the world file as a base64 16-bit PNG so each map stays one file, plus a water layer with sea level, painted water bodies and approximate depth; every engine imports heightmaps natively.

**Regional pack and building-type entries** hold palettes, allowed materials, window styles, roof types, floor ranges, weights and a weighted tree species list. Road types hold street-tree spacing; building types hold yard-tree counts. Seed data for the draft lists above ships with the app as a default `styleLibrary`.

## Tech stack and storage

Vanilla HTML/CSS/JS, split files, no build step, hosted on GitHub Pages.

- **2D editor:** HTML Canvas 2D with a custom pan/zoom camera. No framework.
- **3D preview:** three.js loaded from a CDN as an ES module; buildings as extruded footprints with roofs, trees as instanced low-poly meshes, roads as flat ribbon meshes.
- **Geometry helpers:** a small polygon library for lot subdivision and offsets (e.g. clipper-lib or turf.js from a CDN). Curved roads use quadratic or cubic Bezier segments.
- **Randomness:** a seeded PRNG (e.g. mulberry32) so a seed always produces the same building.
- **Storage:** the project file on disk is the save. The first Save picks a file; from then on every change writes to that same file automatically (debounced about 2 s), with no Save button needed. Before that first Save, work autosaves to IndexedDB so nothing is lost. This uses the browser's File System Access API; Chrome on desktop is the only supported browser; the file is remembered, and on reopening the browser asks once to allow access again. Open loads `world.json` via the browser's file picker. Last-write-wins; single user.
- **Auth and permissions:** none. Local only: no Firebase, no sign-in, no server-side infrastructure.
- **External integrations:** OpenStreetMap, read-only, for the reference overlay. Raster tiles for quick tracing, plus vector streets fetched from the Overpass API for a chosen area. Both are called from the browser (no server needed), require OpenStreetMap attribution on screen, and are fetched once per card and cached in IndexedDB to stay within public usage policies. USGS elevation for terrain import, either fetched in the browser from an open elevation tile service or loaded from a downloaded GeoTIFF; which route works without a server is a spike at the start of M4.

## Milestones

Seven milestones; M1–M6 are the browser app, M7 is the engine importer. Each one can be built and tested on its own; the tool becomes truly usable at M4.

1. **M1 — Canvas and roads (2D).** Pan/zoom grid, OpenStreetMap reference overlay with movable reference cards, road tool (straight and curved), the six starter road types including one-way direction arrows, node snapping and auto-intersections, select/move/delete, undo/redo, auto-save to the project file after the first save.
   - *Test:* draw a small grid of streets with a curved road, reload the page, and it's all still there.
2. **M2 — Greenery, zones and rail (2D).** Ground-cover areas (park, lawn, forest, farmland), tree scatter brush, zoning tool with use and density, marking tool with lane connections and speed-limit overrides, footpaths, point-of-interest markers, rail tool with rail types, grades, named lines and stations (underground track dashed), automatic lot subdivision along road frontage, layer panel with show/hide/lock.
   - *Test:* zone both sides of a street residential and see evenly sized lots appear.
3. **M3 — Buildings, regional packs and Style Library (2D).** Regional pack brush, default style library (draft regional packs and types), road creator UI, footprint-driven generation that fits buildings to any lot shape, auto-fill lots, auto-zone toggle and presets on the road tool, manual placement, street, yard and area-fill trees with regional pack species, inspector with seed, Randomize, per-property locks, style resolution. Buildings drawn as colored footprints with a roof-type glyph. 2D snapshots: frame, building highlights, shapes, text, VTT grid options, PNG export, saved and re-editable.
   - *Test:* paint two regional packs, fill a street that crosses them, and see the style change at the border; reroll one house and lock its color.
4. **M4 — Terrain and 3D, together.** Terrain and the 3D view arrive in the same milestone so they always match; everything before this is flat 2D. Terrain brushes, USGS elevation import with move/scale/rotate, water and coastline, approximate depth brush; roads grade to terrain and lots flatten under buildings. A three.js view that updates live as you paint, so houses pop up the moment a road is zoned: plain flat shading, road ribbons, rail track with elevated viaducts, trenches and subway portals, extruded buildings with roofs and palette colors, simple window patterns, instanced trees. Orbit and WASD fly camera; split or full-screen. 3D snapshots from any camera angle, with the same highlights, shapes and text, exported as PNG. This is the first milestone where the tool is truly usable.
   - *Test:* import the Marblehead Harbor elevation, scale it, auto-zone a road along the water, and fly down it in 3D as the houses appear.
5. **M5 — Building Designer.** Footprint drawing, floor count and height, roof type, facade rules per side (window style and spacing, door position), live 3D preview, save to designs and place on the map.
   - *Test:* design a town hall and place it on a corner lot.
6. **M6 — Export.** glTF export of the 3D view (works as a quick block-out in any engine) plus an engine-ready package: world.json with gameplay data and heightmap, a style-name manifest listing every material, window, roof and tree species name used (each species maps to a real tree model in the engine), forest areas exported as density areas the engine can fill with its own foliage tools, and tiling metadata for streaming.
   - *Test:* import the glTF into each candidate engine and confirm scale and orientation.
7. **M7 — Engine importer.** After the engine decision, a plugin that reads world.json, builds terrain and roads, and spawns buildings from real asset kits keyed by style names.

M3 and M4 are the largest; either can split into a/b halves if a Claude Code session runs long.

## Engine decision gate

The engine is chosen after M6, using the exported glTF and `world.json` as a real test in each candidate. Nothing before M7 depends on the choice, because the world file is engine-neutral.

| Engine | Strongest case | Main cost |
| --- | --- | --- |
| Unreal | Photoreal open worlds; built-in world streaming and a procedural content framework suited to spawning buildings from rules | Heaviest to learn and iterate in; importer written in C++ or Python editor scripting |
| Godot | Free and open source; a JSON importer is a short GDScript plugin; fast iteration | Weaker out-of-the-box large-world streaming and high-end rendering |
| Unity | Already in use for the Quest 3 app, so existing skills and tooling carry over; good editor scripting for importers | Mid-tier on both fidelity and simplicity; licensing terms to check |

**Decide on:** target visual fidelity, whether the world must run on Quest/VR, map size (streaming needs), how much procedural generation should happen in-engine versus in the browser, and which engine already has the best modern-city asset kits.

These are general characteristics; check current engine versions and licensing before deciding.

## Scope edges, UX direction and gotchas

**Out of scope for this version:** traffic, citizens, economy or any other simulation (gameplay data like lanes and speed limits is authored and exported, not simulated); building interiors; final textures or models in the browser; multi-user editing; mobile use (Chrome on desktop only).

**UX direction:** feels like a city-builder, not a CAD tool. Dark UI with a muted map palette, a bottom tool bar with icons, a right-hand inspector, big readable labels, and instant feedback (ghost previews while placing roads and buildings).

**Gotchas to handle:**

- **Deletion:** deleting a road asks what to do with lots and buildings fronting it (delete them, or keep them orphaned and flagged). Undo covers every delete.
- **Editing roads under buildings:** moving a road re-subdivides affected zoned lots; hand-placed and custom buildings are kept and flagged if they now overlap a road.
- **Performance:** the 3D view must stay smooth while painting. Split the world into chunks (about 256 m square) and rebuild only the chunks an edit touches; run building generation in a Web Worker so the brush never stalls; draw repeated parts (windows, trees, cars) with instancing; show distant buildings as simple boxes and nearby ones with roofs and window patterns. Targets: 60 fps at street level in a dense district, 30 fps or better viewing the whole North Shore, and 5,000 buildings plus 50,000 trees in the 2D editor.
- **Loading state:** show a "Loading world…" overlay until the map file (or the unsaved draft in IndexedDB) has loaded, so an empty canvas never flashes.
- **File versioning:** `version` in `world.json` with a migration function per bump, so old worlds keep opening.

## Imported objects (assets)

Detailed models (Hunyuan3D exports, scans) become light map props through `tools/asset_pipeline.py`, run by Blender with no window (`tools/make-asset.bat model.glb --length 4.6 --replaces car`, or drag a model onto the .bat). It joins and cleans the mesh, sizes it in metres, cuts it to a triangle budget (Blender Decimate; optional left/right symmetry), reads the original texture under every face, reduces the colours to a small palette and writes a GLB with a close-up and a far version (`MSFT_lod`), plus a before/after preview PNG. Faces carry flat colours, matching the map's own props; the palette colour covering the most area is the *tint*, which the map repaints (a car's body takes each parked car's own colour).

`assets/catalog.json` lists the assets; the pipeline adds each one. `js/assets.js` (`MB.assets`) reads the GLBs itself (no loader library) and the 3D view merges copies into the prop geometry, so an asset costs triangles, not draw calls. An asset with `replaces: [kind]` stands in for that built-in prop kind (car, van, pickup, box-truck, pallets, dumpster, container, tank, enclosure, icebox, propane, bollard, table, flag), scaled to the prop's length; several assets for one kind are mixed per spot. Not built yet: placing assets freely on the map, using the far versions.
