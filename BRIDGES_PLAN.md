# Bridges, raising and sinking: plan

*Approved 2026-12-13. Decisions:*
- *heights on points;*
- *all eight styles;*
- *a deeply sunk road becomes a tunnel;*
- *overpasses happen by height automatically, plus a Make overpass action.*

## Today

- **Roads become bridges only over water.** `terrain.js profileOf` marks samples under
  sea level + 0.4 m as wet and holds the road 2.5 m above the water (`BRIDGE_CLEAR`).
  `view3d deck()` draws one look: a slab 0.9 m thick with box piers every 22 m, and no
  railings.
- **Causeways** (a road on a thin strip of land) get granite sea walls.
- **Crossing roads always join.** `graph.js` splits both roads at every crossing and makes a
  junction, so there's no way to build an overpass.
- **Rail has fixed grades per segment** (`Rail.GRADES`): elevated is always +8 m, trench −6,
  underground −12. Where a grade changes between two segments, the track steps at the joint
  instead of ramping, and elevated track uses the same plain deck as roads.
- **The height can't be set by hand** on anything.

## What to build

### 1. Raise and sink (roads and rail, one model)

**Heights live on points.** Any road or rail node can carry `level`: metres above (+) or below
(−) the ground there. The default is 0, meaning it follows the ground as it does today.

- **While drawing:** `Page Up` / `Page Down` raises or lowers the next point in 2 m steps
  (`Shift` for 0.5 m). The ghost shows the height ("+6 m") and the slope.
- **Inspector, on a junction:** a Height field with − / + buttons.
- **Inspector, on one or more segments:** **Raise** and **Sink** buttons with a height. They
  move the segments' ends, so the roads beyond become the ramps up and down.
- **Slopes:** between its ends a segment runs a smooth line between the two heights. A ramp
  steeper than the type allows (about 8% for streets, 5% for highways, 3% for rail) shows red,
  with the percentage, so you know to lengthen it.

**What gets built is worked out from the height above the ground,** per stretch:

| Road height vs ground | Built as |
| --- | --- |
| water under it, or more than about 2.5 m clear | **bridge / viaduct**, with piers |
| within about ±2.5 m | **embankment or cutting**: the ground is graded to meet it, as today, with retaining walls where the bank would be too steep |
| sunk, with less than about 7 m of cover | **open cut**: retaining walls each side and a railing at the top |
| sunk deeper than that | **tunnel**: the road is hidden, the ground above is untouched, and portals mark the ends |

Each segment can also override this: **Auto / Bridge / Embankment / Cut / Tunnel**.

**Overpasses.** Where a road being drawn crosses another and their heights differ by at least
the clearance (about 5 m for roads, 5.5 m for rail), no junction is made: one goes over the
other. An existing junction where two roads cross straight through gets a **Make overpass**
action, which takes the junction apart and raises one road.

**Rail moves onto the same model.** The old grades become presets that set the height:
- elevated = +8 m;
- trench = cut;
- underground = tunnel.

A migration converts existing maps, and grade changes now ramp instead of stepping.

### 2. Bridge styles

Each bridge segment gets a **Style**. **Auto** picks one from the span length, the road type
and the regional pack.

| Style | Looks like | Auto uses it for |
| --- | --- | --- |
| Concrete beam | girders on round or hammerhead piers, concrete parapet | highways, ramps, overpasses |
| Steel truss | through-truss of girders and diagonals | rail, and older road bridges over rivers |
| Steel girder | plate girders on steel bents, lattice railing | elevated subway ("the El") |
| Stone arch | masonry arches, stone parapet | short spans in Northeast Colonial and New England packs, footpaths |
| Timber trestle | timber bents and a plank deck | dirt roads, rural packs, old rail |
| Covered bridge | timber trestle with walls and a roof | rural New England, by hand only |
| Drawbridge (bascule) | a lifting leaf over a channel, with a control house | harbours, by hand only |
| Suspension | towers and cables | spans over about 300 m, by hand only |

There's also a **Railing** choice, defaulting to the style's own: concrete parapet, steel rail,
stone wall, timber, or none.

Under every bridge:
- **abutments** where it meets the bank;
- piers are spaced by the style (stone arch 12–20 m, beam 25–40 m, truss 40–80 m);
- there are no piers in a channel marked as navigable (the bascule's opening).

Tunnels get portal faces (concrete or stone by pack). Cuts get retaining walls.

### 3. Export

- Each road and rail centre line point gains `structure`: `ground`, `bridge`, `cut`,
  `tunnel` or `causeway`.
- Segments gain `bridge: { style, railing, spans: [...] }` where they have one.
- WORLD_FORMAT_V1.md is updated to match.

## Phases

1. **Raise and sink:**
   - node `level` and the drawing keys;
   - inspector controls and slope warnings;
   - Auto structure, overpasses with no junction, and Make overpass;
   - tunnels and cuts in 2D (dashed / walled) and 3D;
   - the terrain corridor leaves bridges and tunnels alone.

   Today's plain deck gains a parapet. This is the big one.
2. **Bridge styles:**
   - concrete beam, steel truss, steel girder, stone arch and timber trestle;
   - railings, abutments, piers by style;
   - tunnel portals and cut walls.
3. **Rail on the same model**, with the migration from grades.
4. **Special bridges:** covered bridge, drawbridge, suspension.

Footbridges for footpaths can join in phase 2 if wanted. Their paths would need nodes, which
they don't have today.

## Tests

- Raise a street over another: the crossing has no junction, both roads draw, and the
  clearance holds.
- Sink a road under a hill: the tunnel is hidden, the portals are at the right ends, and the
  terrain above is unchanged.
- Slope warnings show at the right percentages.
- Every style renders on a short and a long span.
- Rail migration: an elevated segment keeps its height and ramps at the joints.
- The Marblehead copy is unchanged when nothing is raised (snapshot compare).
- Walk mode stands on bridges and doesn't fall into tunnels.

## As built: phase 1 (2026-12-13, ?v=203)

**Code:**
- `js/levels.js` (`MB.levels`): node `level`, `Lv.leveled`, `Lv.grade` / `Lv.steep`, `Lv.passes`
  (the overpass test for `graph.addPath`), `Lv.splitProps`, `Lv.setNodes` / `setSegs`,
  `Lv.crossingPairs` / `makeOverpass`, and the inspector pieces `nodeFields` / `segFields`.
- `terrain.js leveledProfile`: holds, a straight climb with rounded ends, and a per-sample
  `bridge` / `cut` / `tunnel` / `lev`.
- `Tn.nodeHeight` includes the node's level.
- `corridor()` skips tunnels and gives cuts a short shoulder.

**How it works:**
- **Drawing:** Page Up / Page Down set `tool.level` (Shift = 0.5 m steps). New free nodes get
  that level. Split nodes get the split segment's level (`splitProps`). Crossings 5 m or more
  apart (`Lv.CLEAR`) make no junction.
- **3D (view3d):**
  - every road bridge has a parapet (the water bridges too);
  - open cuts get `cutWalls()`, plus portals where the road enters a tunnel;
  - tunnels are drawn inside a lit tube (`tunnelTube`: tiled walls, a vault, two rows of
    lamps; the tube mesh is slightly self-lit, and the lamps are unlit so they glow);
  - the fly camera can enter a tunnel (`tunnelFloor` in `applyCamera`);
  - kerbs, sidewalks and barriers ignore a road more than 3 m above or below (`apart`);
  - raised junctions get their corners.
- **2D (view.js drawRoads):** raised roads are painted after the rest; a tunnel's road shows
  through faintly under a dashed outline.
- **Along the road:** street trees and poles skip bridges, cuts and tunnels
  (`Lv.groundTest`), and auto-zone skips raised or sunk roads.

**Tests** (scratch 635689530316/vdt):
- lv1.mjs: drawing with PgUp, overpass with no junction, ground crossing makes a junction,
  tunnel, undo, Make overpass, inspector.
- lv2.mjs: a road through the highest hill sunk 12 m, giving cuts, a tunnel and portals.
- The snapshot of Marblehead is identical except the 3D roads mesh (the parapets).

**Known gaps** (later phases or follow-ups):
- **Heights are relative to the ground at each end**, so an overpass whose ends sit higher
  than the road it crosses (a valley) clears it by less than its level. The ghost doesn't warn
  yet when a crossing is too low and will join.
- **Houses and lots under a new viaduct stay where they are.**
- **Terrain near cut walls and portals shows steep facets**, because of the terrain mesh
  resolution.
- Rail is still on fixed grades (phase 3), and the export has no `structure` field yet.

## As built: phase 2, bridge styles (2026-12-13, ?v=205)

**Data:** a segment may carry `bridgeStyle` (`beam` / `truss` / `girder` / `arch` / `trestle`)
and `railing` (`parapet` / `steel` / `stone` / `timber` / `none`). Missing means Auto.

**Auto** (`Lv.autoStyle`) looks at the whole bridge, not one segment: `Lv.bridgeSpan` follows
the bridge through plain two-way nodes into the next segments, so one bridge gets one style.
- a dirt road gets a timber trestle;
- divided roads, ramps, highways and roads of 4+ lanes get a concrete beam (a truss past 240 m);
- in the rural and Pacific Northwest regional packs, short bridges (45 m or less) are trestles;
- in the stone-built regional packs (Northeast Colonial, coastal New England, classic Northeast urban),
  bridges up to 90 m are stone arches, longer ones trusses;
- anywhere else a beam, or a truss past 160 m.
The railing follows the style unless set.

**3D (view3d `bridges()` / `bridgeRun()`):** each bridge stretch of a segment is built in its style:
- **beam:** slab on a box girder, hammerhead piers about every 32 m;
- **truss:** Pratt through-truss in 6 m panels with top bracing, concrete piers about every
  60 m; under 40 m it is a pony truss (low, no top bracing);
- **girder:** deep steel plate girders with stiffeners on steel bents every 15 m (the El);
- **arch:** stone spandrel walls down to round arches about 16 m apart, a lighter ring stone,
  stone piers;
- **trestle:** timber stringers on bents of four posts every 5 m, outer posts battered,
  X-braced when over 3 m tall.
Every style has abutments at the true ends of the bridge. Where a bridge carries on into the
next segment the end is left open: no abutment, and a truss's chord runs straight on.
Cut walls and tunnel portals are stone in the stone-built regional packs, concrete elsewhere.

**Inspector:** "Bridge style" (shows "Auto (steel truss)" etc.) and "Railing", shown for any
road that is a bridge somewhere.

**Tests:** bs1.mjs builds a 220 m road on open ground, its middle raised 11 m, in each style,
with side and close renders, a railing override and the inspector. lv1, lv2 and cw2 still pass.

**Known gaps:**
- The water bridges already on maps now take their Auto style too (Marblehead's four, all coastal New England and 4 to 58 m, become stone arches).
- Elevated rail still uses its own plain deck (phase 3).
- At a raised junction of 3 or more roads the arms are styled each on their own.
- Export `bridge: {style, railing, spans}` is still to do (section 3).

## As built: phase 3, rail on the same model (2026-12-13, ?v=206, world version 28)

**Data and migration (doc.js 27 -> 28):** rail nodes carry `level` like road nodes. Old grades
become node levels: elevated +8 m, trench -6 m, underground -12 m, and underground track is also
built as a tunnel throughout (`structure: 'tunnel'`). A node between two grades takes the one
furthest from the ground, so the track beyond now ramps instead of stepping. `grade` keeps only
`street` or `surface`; the unused node `z` is dropped.

**levels.js** helpers all take an optional graph (roads when left out): `maxGrade` (3% for
track), `grade`, `steep`, `zAlong`, `passesFor(graph)` (5.5 m clearance for track),
`bridgeRuns`, `bridgeSpan`, `autoStyle`, `bridgeOf`, `setNodes`, `setSegs`, `nodeFields`,
`segFields` (with one-click height presets).

**Auto bridge style for track:** subway gets the steel girder El (a truss past 120 m); light rail a
beam (a truss past 160 m); freight in the timber packs a trestle up to 60 m; in the stone-built
packs a stone viaduct up to 120 m; otherwise a beam, or a truss past 50 m. Railings are steel, or
stone / timber on those styles.

**rail.js:**
- `Rail.pieces(seg)` splits track by how it is built (for 2D: dashed tunnels, dark cuts, decked
  viaducts);
- `Rail.gradeAt(seg, s)` (station kind);
- `Rail.buried(seg)` (cheap, node-only: lots ignore buried track);
- road crossings are judged by the two heights (level / bridge / underpass);
- the tool's grade chips other than Street-running now set the drawing height (Elevated = +8,
  Trench = -6, Underground = -12), and Page Up / Page Down adjust it, with the chip following;
- the inspector shows Runs (own track / along the street, light rail only), the height
  controls, presets, Built as, bridge style and railing; the node inspector shows Height.

**3D:** track goes through the same `bridges()`, `cutWalls()` and `tunnelTube()` as roads, plus a
floor slab out to the walls in cuts and tunnels. The fly camera can now enter a rail-only tunnel
(`applyCamera` only looked for road tunnels).

**Tests:** rl1.mjs injects old graded commuter (elevated) and subway (underground) track into a
Marblehead copy before migration and checks the migration, profiles, the 3% slope warning,
drawing with the chips (+12 m over a ramp: no junction; surface across ground track: a
junction), both inspectors, and renders viaduct, portal, tunnel interior and 2D. lv1, lv2 and bs1
still pass.

**Known gaps:**
- Multi-span trusses meet at each pier with sloped end posts (each span is its own truss).
  That's true to life, but a continuous truss isn't available.
- Stations don't yet build elevated platforms or underground headhouses from the height.
- The export has no `structure` per centre-line point yet (section 3).

## As built: phase 4, special bridges (2026-12-13, ?v=210)

Three more styles, chosen by hand only (`Lv.HAND_STYLES`; Auto never picks them). Each is laid
out over the whole bridge, not one segment: `Lv.bridgeExtent(seg, run, graph)` gives
`{before, total}`, how much of the bridge lies before this run and its full length. The layouts
are symmetric, so a neighbouring segment drawn in the opposite direction agrees.

- **Covered bridge** (`covered`, railing none):
  - a timber deck on stone abutments, with a stone pier about every 40 m;
  - red board walls with battens, and an open strip under the eaves;
  - a shingled gable roof, and gable portals with trim at the true ends.
- **Drawbridge** (`bascule`, steel railing):
  - the opening is in the middle of the bridge, 35% of its length (14 to 45 m), with no pier in it;
  - a steel double leaf with plate girders, and a seam at mid-span;
  - a big bascule pier on each side, with a counterweight under the land end of each leaf;
  - red and white gate arms, and a control house on a ledge of the first pier;
  - concrete beam approaches beyond. It is always drawn closed.
- **Suspension** (`suspension`, steel railing):
  - two towers a fifth of the way in from each end, rising main span / 7 above the deck (16 to 120 m);
  - main cables from concrete anchorages over the tower saddles, with a parabolic sag;
  - hangers every 8 m, counted out from mid-span;
  - a steel stiffening girder for the deck.

The inspector adds a note for each, and for a suspension bridge under 150 m it warns that the
towers will look tall.

**Tests:** bs2.mjs raises a 320 m road across four segments (a 284 m bridge) and checks:
- every segment agrees on the bridge's length;
- side, close and portal renders of each new style;
- the inspector note and the three new options.

bs1 still passes.

**Known gaps:**
- The drawbridge can't be shown raised: the road surface is drawn the whole way across.
- A covered bridge over a two-lane road is drawn as wide as the road.
- Export `bridge: {style, railing, spans}` is still to do (section 3).
