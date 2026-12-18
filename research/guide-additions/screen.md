### 6.36 Screens

As built (js/furnish-screens.js), INTERIORS_GUIDE.md section 6, family 1. In recipes it replaces
walldecor's `tv`.

Mounting:
- Every piece sets `meta.wall` and marks its mounting part `wall` (F6 grounds the piece through it).
- `meta.mount` is `wall`, or `ceiling` for the ceiling and projector mounts.
- Wall pieces: the back is on the plane y = depth/2, the front faces -y, and z = 0 is the set's
  bottom edge.
- Ceiling pieces: the top is on the plane z = h (the ceiling) and z = 0 is the lowest point.
  `meta.hang` is the distance from the ceiling to the bottom edge.

**The set:**
- `screen` has slots `mount`, `sets` and `content`, and dims `size` (inches), `tilt` (degrees) and
  `drop` (m).
- Sets are 16:9, sized from the diagonal. A 55" set is 1.22 × 0.69 m, with a 1 cm bezel and a 1.4 cm
  chin.
- Depth is 3.8–6 cm: a back housing behind a thinner panel. The glass sits 1 mm proud of the bezel.

**Mounts:**

| Mount | Build | Sizes and tilt |
|---|---|---|
| `wall` | A low-profile plate and two straps; the set stands 3 cm off the wall. | |
| `tilt` | A plate, four level arms, straps on the set. The top leans out so the face looks down. | Tilt 5–8° |
| `ceiling` | A canopy, a 25 mm pole, a tilt head, an adapter plate on the set's back. `drop` is 0.3–1.2 m, never less than half the set + 12 cm, so the set clears the ceiling. | Tilt 3–8° |
| `corner` | A plate and two links with an elbow knuckle. The set is turned 45° to face out of a corner on its +x side, its near end 5 cm off the wall. | 32–65" |
| `row` | Two to four sets (`sets`) side by side, 6 cm apart, each on two arms from one wall rail. | 43–65"; 60" max for three, 55" for four. Tilt 3–6° |
| `videowall` | `sets` grid (2×2) or strip (1×3), 2 mm bezels and 1 mm seams, on aluminum rails. One picture runs across all the panels. | 46–55" panels |
| `projector` | A canopy and pole (`drop` 0.15–0.6), a cross cradle and hub on a 0.42 × 0.33 × 0.13 body, the lens barrel off-center at the front, vent slots, a lamp. `size` is the picture it throws. | |
| `rolldown` | An aluminum case with end caps on the wall; the cloth pulled down with black borders (a 22 cm drop above the picture), a weighted bar and a pull tab. | 80–120" |

**Content** is the picture:
- lit sharp blocks on the glass, in layers 0.6 mm apart, each a hair inside its outline (no shared
  edges, no coplanar sides);
- no words, logos or brands; numbers are seven-segment blocks.

| Content | What it shows |
|---|---|
| sports | Mown stripes, lines, two kits, a crowd, a score bar |
| menu | A header, three photo columns (burger, cup, fries), rows and prices |
| rates | A header with the time; rows of a label and two rates |
| queue | A big now-serving number, the next four by counter |
| karaoke | A sunset gradient with hills and a sliced sun; two lyric lines, the first wiped in cyan |
| news | A city shot, a red lower third, a clock box, a ticker, a live tag |

**Styles:**

| Style | Mounts | Content | Sizes |
|---|---|---|---|
| sportsbar | Any | sports, news | |
| pub | tilt, wall, corner, row | | 40–75" |
| diner | wall, tilt, corner, ceiling | | 32–65" |
| fastfood | row, wall, videowall | menu | |
| cafe | row, wall | menu | 43–55" |
| bank | wall, tilt, videowall, row | rates, queue, news | |
| laundromat | wall, tilt, ceiling, corner | news, sports | 32–55" |
| snackbar | corner, wall, tilt | karaoke | 32–55" |
| konbini | ceiling, wall | menu, news | 32–50" |

**L1:** drops the picture (the glass keeps its base color) and thickens thin plates to 1 cm so they
need no grid.

**Meta:** `meta.screen` gives the picture's w, h and bottom (the z of its lower edge).

Placement:
- **tilt / wall:** on a side or feature wall, the bottom edge (z = 0) at 2.3 m. 55–65" where it's
  watched from the bar, 75–85" over the floor.
- **ceiling:**
  - Set `drop = ceilingH − 2.3 − (hang − drop)`, taking `meta.hang` from a trial build, so the bottom
    edge lands at 2.3 m.
  - Skip it when the ceiling is under 2.3 m + the set's height + 0.35 m; use a wall mount instead.
- **corner:** the plate on one wall ~0.15 m from the corner, the set's +x side toward that corner,
  the bottom at 2.2–2.3 m. Mirror x for the other corner.
- **row:**
  - Centered over the back bar, the rail on the back bar's wall.
  - z puts the bottom edge 0.6 m or more above the bar top (≥1.7 m); aim for 2.1–2.3 m.
  - Width (n × the set's width + 0.06 × (n−1)) no more than the back bar's length.
- **videowall:** centered on the far feature wall, its bottom at 1.2–1.5 m, its top under the
  ceiling.
- **projector:** on the room's center line, about 1.5 × the picture's width out from the screen wall.
  `drop` puts the lens level with the screen's top, or just above it.
- **rolldown:** the case top under the ceiling (z offset = ceilingH − h), centered on the feature
  wall, facing the projector.

Recipes must pass `{ mount: [...] }`: the sportsbar style rolls all eight mounts.
