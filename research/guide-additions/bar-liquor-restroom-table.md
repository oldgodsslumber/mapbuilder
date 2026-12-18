Bar, liquor, restroom and table additions: the agent's report, saved for merging into FURNITURE_GUIDE.md.

## Rolls that shift

- **bar:** the new `well` slot and `wellW` dim change the dims and colors of bar rolls. Every bar style
  pins `well: ['none']`, so styled rolls never get a well, but their dims and colors still move.
- **table, restroom, liquor:** set up so existing interiors rolls do not change. The new table options
  are fenced by rules, `corner` is only in the konbini restroom style, and the interiors code never
  rolls `liquor`.

## Bar problems that were there before, fixed in the same change

- F15 on L, U and island bars: the rail, armrest and tower were missing from the collision boxes.
- F12 slivers on long island tops: a top over 4.9 m is now two lengths butted at a seam.
- F12 at L1: the top's long sides are now split.
- F3 at L1: float noise left a rare open edge in the tufted pad; the pad is nudged 0.03 mm.

## FURNITURE_GUIDE.md text

Under 6.5, `bar` slots:

- **Service well** (`well`: none*, left, right; dim `wellW` 0.9–1.2): the end of the main run where
  servers pick up.
  - No foot rail, armrest or rail brackets along it.
  - Two chrome inverted-U rails (`service.rail`, 0.22 m) cross the top at its ends, and a ribbed
    rubber mat (`service.mat`) lies between them.
  - The underbar behind it is the bar's own, and the tap tower moves off it.
  - Only a straight bar or an L's free (right) end has one. With a well the bar is at least 2.4 m long.
  - Every style rolls `none`, so a recipe asks for it.
  - `meta.well = {side, x0, x1}` is its span along the customer face. The customers' surface stops at
    the well, and the well's own surface carries `well: true`.
- Long tops: a top over 4.9 m is two lengths butted at a seam (38% along), the second its own part
  (`<top>.seam`). L1 splits a top's long sides.
- Collision on L, U and island bars: each corner of the rail, armrest, tower and well extends the box
  of the nearest run.

Under 6.11, `liquor` kinds:

- **keep** (style `snack`): a snack bar's bottle-keep shelf, hung on the wall.
  - Size: w 1.2–2.4, d 0.22–0.28, h 1.1–1.9, with 3–5 shelves (`floor((h - 0.022) / 0.36)`).
  - It is built with its bottom at z 0 and the recipe hangs it (`meta.wall`).
  - Its mix is bar (whisky) or izakaya (shochu and 720 ml, with some whisky).
  - Every bottle wears a name tag: a 3 mm card (mostly white, some pink, yellow, blue or green) on a
    string from its neck, in front of the label (`tag.*`, L0 only).
  - Budget 7,000 × shelves × w + 2,000 (L1 60 × shelves × w + 200).

Under 6.25, `lavatory`:

- `basin: corner`: a small hand basin for Japanese toilet rooms (where the basin on the toilet tank
  doesn't count) and tight US rooms.
  - A wall-hung quarter round of side w 0.3–0.4 (d = w), in the corner of the back wall (+y) and the
    right wall (+x).
  - The bowl is a darker disc with its drain. A small faucet in the corner aims out along the diagonal,
    and a trap runs into the back wall.
  - A quarter turn puts it in the left corner. `meta.corner`.

Under 6.3, `table`:

- **Height** adds `coffee` (0.45–0.5): the snack bar's box-seat table, a rectangle W 0.9–1.2,
  D 0.5–0.6, on four square wood legs.
- **Top** adds `lacquer` (black gloss, legs too) and `glass` (an 8 mm sheet on a dark wood top), both
  on coffee tables only.
- Style `snack`: dark walnut, oak or cherry; a wood, lacquer or glass top; square or rounded edge.
- The bar high-top is `height: bar` (1.02–1.07; 0.6–0.76 square or 0.6–0.8 round; style `bar`).

## Placement

- **Bar well:**
  - Roll it with `L.roll('bar', bst, { plan: ['straight'], well: ['right'] }, { length, wellW: 1.0 })`.
  - Put the well at the end nearest the kitchen or back door (only `right` on an L).
  - Leave out the stools over the well's span (`meta.well` x0..x1, in room coordinates).
  - Put the station/POS behind it.
- **Keep shelf:**
  - Roll it with `L.roll('liquor', 'snack', { kind: ['keep'] }, { w: 1.8, h: 1.45 })`.
  - Hang it on the wall behind the counter at z about 0.95, over the back counter (`atWall`).
  - Or hang it on a bare wall at z 0.3–0.5, with its top at 2.4 m or less.
- **Corner basin:**
  - Roll it with `L.roll('restroom', st, { kind: ['lavatory'], basin: ['corner'] }, { w: 0.3 })`.
  - In a 1.05 × 1.45 Japanese toilet room, set the toilet's centerline 0.42–0.45 m from one side wall.
    That leaves about 0.35 m beside it, so the basin (w ≤ 0.35) fits in the other back corner.
  - A centered toilet leaves only about 0.27 m, which is too narrow.
  - Angle 0 puts the basin in the right corner; a quarter turn puts it in the left.
- **Snack table:**
  - Roll it with `L.roll('table', 'snack', null)`.
  - Put one per box seat, in front of the banquette and 0.3–0.35 m from the seat front.
