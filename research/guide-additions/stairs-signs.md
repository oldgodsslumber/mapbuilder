Stairs and signs: the agent's report, saved for merging into FURNITURE_GUIDE.md.

Checker at 600 rolls: stair, sign and exitsign all pass. A stair check takes about 160 s at 200 rolls
and about 430 s at 600.

## Caveats for the recipes

- **Holes:** nothing in interiors.js cuts floor or ceiling holes yet. A recipe must cut the room floor
  at `meta.opening.rect`, and for `up` the ceiling.
- **`meta.wall`** on down stairs and open hatches is only the checker's F4/F5 exemption.
  interiors.js ignores it.
- **`up`** draws the whole flight. With `rail`, its handrails end in the air above the top landing.
- **No door leaf** in the `walls` enclosure.
- **No words** on any sign, so Japanese signs have no kanji.

## FURNITURE_GUIDE.md text

### 6.36 Stairs and hatches

As built (js/furnish-stairs.js), family `stair`, styles basement, pub, shop, jp. These are the pieces a
recipe drops in to say "there is another floor".

- Front is toward -y; the entry is always the -y edge.
- Pieces set into the floor carry:
  - `meta.wall`, which is only the checker's F4/F5 exemption for a piece below z = 0;
  - `meta.sunk` (depth);
  - `meta.opening` `{rect: [x0, y0, x1, y1], z, depth, up?}`, the hole the room must cut;
  - `meta.entry` `{side: 'front', y, x0, x1, door?}`;
  - `meta.flight` `{risers, rise, going, drawn}`.

**`down`:** a straight flight from z = 0 down `fh` (2.6–3.0 m).

- **Flight:**
  - Risers n = ceil(fh / 0.185), so 0.163–0.185 m each.
  - Going 0.26–0.29 m. `w` is 0.9–1.1 m, measured between the stringers' outer faces.
- **Opening:** from the top nosing to the tread where headroom under the floor's edge reaches 2.03 m.
  That is k = ceil(2.28 / rise) treads, about 3.4–4.1 m. Treads stop at its far end.
- **Fade:** the first 7 treads are in full color, then they fade toward black. Under the far header
  (0.25 m, the floor's thickness) is a black `void` panel.
- **Treads:** closed risers with nosings. The landing nosing at the entry edge stands 2 mm proud.
- **Stringers:** plumb-cut at both ends.
- **Shaft:** lined with concrete, lighter above 1.25 m and dark below, its top 2 mm under the floor.
- **Handrail:** on the +x side, 0.9 m over the nosings, on brackets from the lining.
- **`enclosure: rail`:** a 1.07 m guard round the two long sides and the far end, open at the entry.
  - Wood: balusters 0.12 m apart on a shoe.
  - Painted: 4×4 posts with top, mid and shoe rails.
  - Steel: pipe posts on foot plates, top and mid rails, a toe board.
- **`enclosure: walls`:**
  - A partition box (`wallH` 2.13–2.4 m, lidded) with a cased door opening, 0.76–0.91 m wide and
    2.03 m high.
  - Inside the door, a landing of max(w, 0.9) m before the top nosing.
  - The handrail runs on 0.3 m level over the landing, then returns to the wall.
- **Collision:** the guard or walls above the floor, open at the entry. Below, one box per step.
- **L1:** no risers or balusters.

**`hatch`:** a pub cellar hatch, `w` 0.9–1.2 m by `l` 1.0–1.5 m.

- **Leaves:** two, in a galvanized angle frame, resting on a lip.
  - `leaf: plate` is 6 mm treadplate; `leaf: wood` is boards on battens.
  - Each has a recessed lift handle near the seam and stiffeners underneath.
- **Closed:** flush, its highest point 3.2 mm. It carries `meta.floor` (walked over). L1 is one plate.
- **Open** (`meta.wall`):
  - The leaves stand up on hinge knuckles, each held by a stay.
  - A fold-up yellow safety rail (1.07 m) closes the sides and the far end, open at the entry.
  - Below: a collar, a dark cellar shaft, and a concrete floor at -`fh` (2.0–2.5 m).
  - A ship's ladder at 66° (open treads) comes up at the entry end.

**`up`:** the whole flight up to `fh` (2.7–3.3 m), with a 0.3 m landing nosing at the top.

- **Opening** (`up: true`, z = fh): the ceiling hole, from where headroom runs out to the top.
- **`rail`:** a newel at the foot and sloped balustrades each side.
- **`walls`:** side walls up to fh, with handrails that stop at the walls' top.

**`pitch: steep`** (style jp, wood only):

- Risers up to 0.22 m, going 0.21–0.24 m, `w` 0.76–0.9 m, open risers.
- The opening is 2.4–2.9 m long.

**Long outlines** (stringers, lining, ladder) are cut into pieces of 0.7 m at most, each its own part,
with corners snapped off the 0.1 mm weld grid.

### 6.37 Door and wayfinding signs

As built (js/furnish-signs.js), family `sign`, styles us, jp, modern, vintage (slot `look`).

- **Pictograms:** small plaques with pictograms only, no words.
  - Each is a convex slab 3 mm proud and 1 mm sunk into the plate. All strokes of one figure are in one
    part.
  - Figures are AIGA-style: a head disc plus a torso with arms and legs. The woman wears a dress; the
    all-gender figure is half man, half woman. The accessible symbol is rods and an open wheel.
- **Kinds:**
  - **`restroom`:**
    - `pict` men, women, allgender, accessible, or pair (man and woman with a divider).
    - The plate is 0.15–0.23 m across (a pair 0.25–0.32 m).
    - `plate: round` is only for a single figure on jp, modern or vintage.
    - US tactile signs (`braille: strip`, looks us and modern) carry four braille cells under the
      pictogram.
  - **`staff`:** a person in a red no-entry ring with a slash.
  - **`office`:** a person at a desk.
  - **`arrow`:** the hall sign, 0.3–0.6 m long: a `pict` at one end and an arrow (`dir` left, right,
    ahead) at the other.
    - `mount: flat`; `flag` (an arm off a wall plate); or `ceiling` (two stems to canopies, `drop`
      0.15–0.5 m).
    - Flag and ceiling plates are drawn on both faces, with the arrow keeping its physical direction.
  - **`open`:** a board on a suction hook and cord.
    - `face: open` is red with a white border and a warm lit panel.
    - `closed` is dark with a white border.
- **Colors by look:**
  - us: dark plate, white figures.
  - jp: light plate, blue men, red women.
  - modern: stainless or black.
  - vintage: brass, walnut or green with brass figures.
- **Mounting:**
  - Flat: back on y = t/2 (t 4–8 mm), z from the plate's bottom edge.
  - Flag: wall at y = (w + 0.05)/2, given in `meta.back`.
  - Ceiling: top at z = h + drop.
  - `meta.tactile`: the braille baseline's height above the plate's bottom edge.
- **L1:** each figure and arrow is one block, and the no-entry ring is four segments.

## Placement

- **down / rail:**
  - An open floor rect of about (w + 0.1) × 3.4–4.1 m (2.5–2.9 m steep), with 0.9 m clear in front of
    the -y entry.
  - Cut the floor at `meta.opening.rect`.
- **down / walls:**
  - A box (w + 0.2) × (opening + 0.9–1.1 landing + 0.1) × 2.13–2.4 m tall.
  - The door is on the -y face, with 0.9 m clear in front.
  - Cut the floor at `meta.opening.rect`. Keep the landing inside clear.
- **hatch:**
  - About 1.0–1.4 × 1.1–1.7 m; cut `meta.opening.rect`.
  - Closed: walkable, but keep furniture off it.
  - Open: needs 0.9 m clear at the -y end.
- **up:**
  - Footprint (w + 0.1–0.25) × 3.0–5.3 m, with 0.9 m clear at the entry.
  - Cut the ceiling at `meta.opening.rect` (the rear 2.5–4 m, z = fh).
- **sign restroom / staff / office (flat):**
  - On the door's latch-side wall, centered 0.3–0.45 m past the frame.
  - US tactile: plate bottom at z = 1.22 − `meta.tactile` (about 0.023) or a little higher, so the
    braille sits 1.22–1.52 m up.
  - Elsewhere: plate center about 1.5 m, or on the door itself.
- **sign arrow:**
  - Flat: center at 1.5–1.8 m.
  - Flag: bottom edge at 2.03 m or higher.
  - Ceiling: bottom at 2.1 m or higher, square to the hall.
- **sign open:** on the door glass, plate bottom at 1.3–1.5 m, back on the glass plane.
- **sign restroom (flag):** bottom edge at 2.03 m or higher, beside the restroom door.

### Section 7 rows

| Kit | Sizes |
|---|---|
| Stairs | down: risers 0.163–0.185, going 0.26–0.29, w 0.9–1.1, opening 3.4–4.1 long (steep: risers to 0.22, going 0.21–0.24, w 0.76–0.9); guard 1.07; handrail 0.9; hatch 0.9–1.2 × 1.0–1.5, cellar 2.0–2.5 deep |
| Signs | restroom plate 0.15–0.23 (pair 0.25–0.32); arrow 0.3–0.6; tactile braille baseline 1.22–1.52; projecting bottom edge ≥ 2.03 |
