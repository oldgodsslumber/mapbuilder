Kitchen and cooler additions: the agent's report, saved for merging into FURNITURE_GUIDE.md.

## Append to 6.26 Kitchen kit

Added for INTERIORS_GUIDE.md section 6 (2026-12-18).

**New slots:**
- `base` (charbroiler);
- `side` and `flow` (dishtable);
- `shelves` (overshelf).

Each has a placeholder option for the other kinds. When a slot that belongs to one kind is set off
its placeholder, the spec becomes that kind (`fix`), so the checker can force one slot at a time.

**Styles:**
- diner, bar: all four new kinds;
- cafe: pass, dishtable, overshelf;
- noodle, takeout: pass, overshelf;
- bakery: overshelf.

- **`charbroiler`**
  - Size: w 0.6–0.9, d 0.76–0.86, h 1.1–1.25 to the top of the backguard.
  - **Build:**
    - A countertop broiler on short legs: the burner box, and a front panel with a knob for every
      0.3 m.
    - A grease trough on top of the panel; side walls rising past the grates.
    - Steel radiants running side to side, with glowing burners (`lamp`) between them.
    - Cast grate bars running front to back on two rails.
    - A backguard with a flue slot. Sometimes burgers on the grates.
  - **`base` slot:**
    - `stand`: an open stand with an undershelf; grates at 0.94.
    - `chef-base`: two refrigerated drawers on casters; grates at 0.99.
    - `floor`: a cabinet with a door, on legs; grates at 0.91.
- **`pass`** (a piece set in a wall opening)
  - Size: w 0.9–2.4 is the trim's outer width; d 0.3–0.45 is the shelf; h 1.9–2.15 is the top of the
    trim.
  - **Frame:** the wall's mid-plane is y = 0, the kitchen toward -y and the floor toward +y. The wall
    is 0.12 thick (`PASS_WALL`, the same as interiors' `WALL_T`).
  - **Build:**
    - A stainless shelf through the window, its top at 1.22, with a gusset under the overhang on each
      face.
    - A trim flange around the opening on both faces, with liners through the wall.
    - A heat-lamp strip with a glowing element 0.41 above the shelf, hung on two rods from the head.
    - A ticket rail with clipped tickets on the kitchen side. Sometimes plates of food under the lamp.
  - **Meta:**
    - `wall`, `mount: 'wall'`, `inWall: 0.12`;
    - `window: { x0, x1, z0, z1, y: 0, t, clear }`: the hole to cut, where `clear` is the opening the
      trim leaves;
    - `surfaces`: the shelf top;
    - `lights`: a warm spot shining down from the lamp.
- **`dishtable`**
  - Size: d 0.7–0.76. Soiled: w 1.4–2.4, h 1.9–2.05. Clean: w 0.6–2.1, h 1.0–1.1.
  - **Build (both sides):**
    - The top at 0.86, the same height as the dish machine's.
    - A raised rounded rim along the front and the outer end; the machine end left open.
    - A splash, legs on bullet feet, an undershelf.
  - **`side: soiled`** adds:
    - a pre-rinse sink;
    - the pre-rinse unit: a mixing valve on the splash, a riser to a wall bracket, an arm, a spring
      around the hose, the spray valve;
    - a rack shelf on two posts over the outer end, with dish racks on it.
  - **`side: clean`** is plain.
  - **`flow: ltr | rtl`:** which way dishes travel, seen from the front.
  - **Meta:** `machine { end: '+x' | '-x', x, z }`.
- **`overshelf`**
  - Size: w 0.6–2.4, d 0.3–0.46. Single h 0.25–0.32; double h 0.6–0.7.
  - **Build:**
    - Flat-bar standards on the wall.
    - Shelves with an upturned back lip, on gussets. A double's upper gussets are short so they clear
      the stock below. The gussets drop out at L1.
  - **Stock:** stacks of half or quarter sheet pans, nested hotel pans, food boxes with colored lids,
    stacks of plates and bowls (`china`).
  - **Mounting:** z = 0 is the bottom edge.
  - **Meta:** `wall`, `mount: 'wall'`, and `atZ` (the usual mount height: 1.55 single, 1.35 double).

## Append to 6.13 Refrigerated cases

New options: kind `walkin-front`, goods `kegs`, and a new slot `clerk: side | back`.

- **Walk-in front (`walkin-front`)**
  - The customer face of a walk-in cooler: 3–10 doors; the box h 2.5–2.75 and 2.4–3.7 deep.
  - **Doors:**
    - glass, 0.76 m each, a kick at 0.1 and the head at 2.12;
    - in a frame with a lit or plain header up to 2.38.
  - **Racks:**
    - a 0.9 m-deep rack behind each door, with dividers at the mullions;
    - stocked like a reach-in: five lit levels.
    - `goods: kegs`: half barrels on the floor and the first shelf, sixtels on the second.
  - **The box behind the door line:**
    - insulated panel sides the full depth, outside the frame;
    - a back, a roof, and a fascia over the header;
    - a raised floor level with the sill;
    - panel seams every 1.15 m.
  - **`clerk`:** where the clerk door goes (0.86 × 2.0, with frame strips, a kick plate, three hinges
    and a latch).
    - `side`: in the right side wall, onto the aisle behind the racks;
    - `back`: in the back wall, near the right end.
  - **Meta:**
    - `clerk { face, at, w }`;
    - `box { x0, x1, y0, y1 }`;
    - clearance: 1.2 in front, plus 1.0 behind for a back clerk door.
  - **Collision:** the box's outline.
- **Rules:**
  - kegs only in a walk-in;
  - a walk-in holds no prepared goods;
  - only a walk-in has a clerk choice;
  - handles apply to every door kind.
- **Styles:**
  - konbini, grocery and liquor (a beer cave) gain `walkin-front`;
  - a new `taproom` style: walk-in only, kegs or cans.
- **Budget:** a keg level is a single block at L1.

## Notes from the agent

- **Existing rolls changed.** The new slots each take a draw from the roll, so existing kitchen and
  cooler rolls come out with different sizes and colors for the same seed. Ranges, names and dims are
  unchanged.
- **Not wired yet:** `pass.meta.window` and the walk-in's `meta.clerk` / `meta.box` aren't used by
  interiors.js. Hooking them up is part of the recipe work.

## Placement

- **charbroiler:** on the cook line under the hood, beside the fryers and flat-top, back to the wall.
  Use `chef-base` when the line needs cold drawers.
- **pass:**
  - In the partition between kitchen and floor, on the cook line's axis, -y toward the kitchen,
    centered on the wall's mid-plane.
  - Cut `meta.window` in the wall.
  - Keep 0.9 m clear on both sides.
  - `inWall` makes the plan checks skip it.
- **dishtable:**
  - Soiled table, machine and clean table in one touching row, backs to the wall.
  - For `ltr`, the soiled table goes left of the machine (`meta.machine.end` '+x') and the clean one
    right ('-x').
  - The soiled end goes nearest the door from the floor.
- **overshelf:** on the wall at z = `meta.atZ`, above a worktable, a prep table or the range shelf, no
  wider than the piece below it.
- **walkin-front:**
  - On the back wall of a c-store, konbini, liquor store or taproom, its front (-y) toward the sales
    floor.
  - The box (`meta.box`) fills the back zone.
  - The clerk door (`meta.clerk`) reachable from the back hall.
  - 1.2 m clear in front.
