# Zoning: frontage cells, brushes and single lots

Status: **built 2026-12-13 (phases A to E).** See "As built" at the end.

## What's wrong today

A zone is one whole side of one road segment (`{segment, side, use, density, depth}`). The
Zoning tool can only switch a whole side on or off, and the side is always cut into evenly sized
lots. So you cannot:

- zone part of a street (the first 60 m commercial, the rest homes);
- put down one lot where you want it (a corner shop, one estate at the end of a lane);
- block out a neighbourhood in one gesture (SimCity's drag-a-rectangle);
- see where the zoning will go before you paint it.

## How the city builders do it

- **Cities: Skylines.** Every road grows a grid of 8 m cells along both sides, up to 4 deep. You
  paint cells with a brush, a fill or a marquee, and right-click dezones. Buildings take 1 to 4
  cells of frontage. The grid is visible while the tool is active.
- **SimCity 4.** Drag a rectangle; the zone fills it and auto-subdivides into lots along the
  streets inside it. Lot size follows the density, and Ctrl and Alt change the lot size and the
  orientation.

Both share one idea: **zoning is painted on a grid that belongs to the road, and lots are formed
from the painted cells.** That is what's built here, adapted to our larger and more varied lots
(12 to 170 m frontage).

## The model: frontage cells

- **Cells.** Each side of each road carries a row of **frontage cells**, about 4 m long. The
  usable length (between the corner clearances) is split into a whole number of equal cells, so
  the grid always fits the street exactly and follows its curve. Cells are derived, not saved.
- **Runs.** A zone becomes a **run**: a stretch of cells on one side with one use, density and
  depth.
  - Saved as `{segment, side, from, to, use, density, depth, single?}`, where `from` and `to` are
    fractions of the segment's length (like markings' `at`). A run therefore stretches with its
    road when the road is reshaped.
  - `from`/`to` missing means the whole side, so **every existing map loads unchanged**, with no
    migration.
  - A side can hold any number of runs. Runs never overlap.
- **Lots** are laid out per run exactly as today (even split at the density's target width,
  squeezed against streets behind, clipped against roads and other lots). A run shorter than one
  lot but at least half a lot wide makes one lot; shorter than that, it stays zoned but empty.
  - **`single: true`** runs make exactly one lot, whatever their length. That is how individual
    lots are placed.
- **Painting** a stretch of cells:
  - cuts the stretch out of the runs it overlaps (splitting a run in two if needed);
  - joins it with a neighbouring run of the same use and density;
  - reuses the zone id where a run is only shrunk or retyped.

  Lot ids carry over through the existing front-midpoint matching, so painting over part of a
  street keeps the buildings on the untouched part.
- **Road edits.**
  - **Split:** each run is cut at the split fractions (`cuts` from `graph-split`) and goes to the
    piece it lies on.
  - **Reverse:** `from`/`to` flip (`1 - to`, `1 - from`) along with `side`.
  - **Removal:** unchanged.

## The Zoning tool

A row of brush chips in the sub-bar, plus use and density as now:

| Brush | Gesture | Notes |
|---|---|---|
| **Brush** | drag along streets | zones the cells under the cursor; size S, M, L (about 8, 24 or 48 m of frontage); Shift does both sides |
| **Box** | drag a rectangle | SimCity: every cell on every street side whose front falls in the box |
| **Street** | click or drag | today's behaviour: the whole side; Shift does both sides |
| **Lot** | click | one lot of the current use and density, centred on the click, snapped to cells; `[` and `]` make it a cell narrower or wider; the ghost shows the lot before you click |

- **Dezone:** right-drag with any brush, or the Dezone chip as now.
- **The grid:** while the tool is active, the cells of the streets near the cursor are drawn as
  a row of small squares along each frontage, tinted where zoned. The cells the brush would
  change are highlighted, and lot ghosts show where the lots will fall.

## Inspector

- A zone shows its use, density, lots and **depth** (editable, in metres; empty means the
  density's own). A `single` run also shows its **width**.
- A lot from a run shows "Part of a … zone" and a **Make this a single lot** button, which turns
  its stretch into a `single` run so that it keeps its size.

## Phases

- **A. Runs.** `from`/`to`/`single` on zones; `Z.paint` / `Z.unpaint` with cutting and
  joining; `layout()` per run; split and reverse remapping; `setZone` keeps meaning the whole side
  (auto-zone on the road tool and presets are unchanged). Tests: paint a part, paint across two
  runs, retype a middle stretch (outer lots keep their ids), split a road under a run, reverse it,
  old maps unchanged.
- **B. Tool.** The cell grid display, the Brush, Box and Street brushes, right-drag dezone.
- **C. Single lots.** The Lot brush with its ghost and width keys; the single run in the
  inspector; Make this a single lot.
- **D. Depth.** Depth in the zone inspector; a drag handle on the back edge of a selected run.
- **E.** Export (`from`/`to` written out, README), the regression set, the design doc's zoning
  section brought up to date.

## Not changing

- Hand-drawn lots (Place building → Draw lot) stay as they are. They are free polygons off the
  grid.
- Building types still come from use, density and regional pack.
- Corner clearances and the shared-back logic between streets stay as they are.

## As built

- **Runs** (`js/zones.js`): `Z.paint`, `Z.unpaint`, `Z.retype`, `Z.makeSingle`, `Z.runsOn`,
  `Z.cellsOf`, `Z.snapRange`. `setZone` and `clearZone` mean the whole side, as before.
- **The lot pattern is fixed to the side**, not the run: the side's usable length is split evenly
  at the run's lot width, and a run takes the pattern lots inside it.
  - A zone of the whole side is laid out exactly as before (existing maps do not move).
  - Cutting a run leaves the lots it still holds where they were. In the test, retyping 40 m in
    the middle of a 200 m street left 20 of its 27 lots untouched; the 7 changed are the ones the
    new stretch covers or cuts.
- **Depth**: `ownDepth: true` marks a depth set by hand; empty in the inspector goes back to the
  density's own. The selected zone has a handle in the middle of its back edge.
- **Right button**: a tool with `takesRight` gets right-button drags (`view.js`). Middle-drag and
  Space still pan; a right-click without a drag no longer cancels in the Zoning tool (it dezones
  the cell under the cursor instead).
- **Box** takes a cell when the rectangle reaches anywhere into its lot ground (front to depth),
  so dragging over a block's interior zones the streets round it.
- **Tests** (scratch harness): zn1 (runs, split, reverse, undo), zn2 (brushes driven with the
  mouse), zn3 (single lot keeps its building, own depth), zn4 (depth handle).
