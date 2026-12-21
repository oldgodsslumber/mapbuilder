# Drive-throughs as a module: banks and pharmacies (and the fast-food lane brought inside)

Status: approved 2026-12-20. Steps 1-5 built (fast food and donut stations); step 4 done for all three Northeast packs (village and city pads). See Progress.

## What exists today

- **Exterior.** `furniture.js F.pad` gives a lane to four pad characters: `fastfood`, `donut`, `bank`
  and `pharmacy`. The lane runs down the lot's wider side and round the back, with the window on
  that side. It is only built when the side gap is at least 4 m and the rear at least 4 m.
  `view3d.js` draws:
  - the lane's lines, arrows and curb;
  - a menu board and speaker post for food;
  - a canopy for a bank or pharmacy, plus a crude teller kiosk for a bank;
  - `driveWindow`: a window with a little awning in the wall.
- **Where it fills.**
  - The shared `bank` and `pharmacy` types (character `bank` / `pharmacy`, the shared look) fill
    commercial low and medium in the generic biome.
  - The same types are recycled (`also(...)`) into suburban-midwest, pacific-northwest and
    desert-southwest, plus `pharmacy` into la-flats.
  - The Northeast packs (coastal-new-england, northeast-colonial, classic-northeast-urban) have
    none. Their banks are main-street bank halls (`bankhall`, flush) and their pharmacies are
    storefront units in shop rows.
- **Interior.** No recipe knows about a drive-through, fast food included. A lot with a lane has a
  window on the outside and a blank wall inside. That breaks the inside-matches-outside rule today.

## The module

A drive-through is data on the type, rolled once per building, read by both sides. Shaped so the
planned business designer can switch it on for any business:

```js
drive: { odds: { low: 0.85, medium: 0.4 }, kind: 'bank' | 'pharmacy' | 'food', lanes: [1, 3] }
```

- **The roll.** It is made when the building is generated, on its own seed (`B.rng(b.id, 'drive')`),
  and stored as `b.resolved.drive = { lanes, side }`. It is identical on every load and changes only
  when the building is bulldozed or rezoned.
- **Precedence.** A lot too tight for the lane (side under 4 m, rear under 4 m) gets no drive. The
  roll still says yes, so a wider lot rebuilt later gets the lane.
- **The shared plan.** `K.drivePlan(room)` in interior-kinds.js (loaded eagerly) turns the pad's
  window into the room's frame: the wall (`left` or `right`), the position along it, the width, and
  the sill. `F.pad` and the interior both read it. Nothing rolls on one side only.
- **Existing types.** `fastfood` and `donut` keep a lane always (`odds 1`), as now. `bank` and
  `pharmacy` move from "always when it fits" to their odds.

## Where it applies (the right circumstances)

| Pack | Zone | Bank drive-up | Pharmacy drive-through |
|---|---|---|---|
| Suburban packs (Midwest, Northwest, Desert Southwest; Gulf to check) | commercial low | most | most chains |
| same | commercial medium | some (pads in plazas) | some |
| Coastal New England, Northeast Colonial, Northeast city | commercial **low** only (the roadside strip at the edge of town) | most | most |
| Northeast village centers and main streets (`nec-village-row`, `cne-main-street-row`, bank halls) | any | never: a flush building on a lot line has no lane | never |
| Boston, NYC, Chicago, DC cores; New Orleans Quarter | any | never | never |
| Japan | any | never (keep it so) | never |

Food (`fast-food`, `donut-shop`): the suburban packs as now; the three Northeast packs' commercial low
added (decision below); never on main streets or in the city cores.

For the Northeast:
- Add the shared `bank` and `pharmacy` types to the three Northeast packs' commercial low with
  `also(...)` and a `fillZones` migration. They get the shared look with the pack's own materials
  and flora (red brick, clapboard trim), which is what a colonial-styled roadside branch is.
- The main-street bank hall stays the bank of the village center. Main streets are untouched.

## Exterior, by kind

- **Bank.** One to three lanes under one canopy, from the building out:
  - the window lane: a teller window in the wall with a deal drawer and a speaker;
  - one or two remote lanes: island kiosks with a pneumatic tube that runs overhead or underground
    to the teller;
  - the outermost lane often a drive-up ATM.

  A bypass or escape lane beside them, plus a clearance bar at the canopy's entry. This replaces
  today's single canopy and crude kiosk.
- **Pharmacy.** One lane, sometimes two, under a canopy at the dispensary's corner: a pickup window
  with a drawer and speaker, and a clearance bar.
- **Food (later, same module).** The order point (the menu board and speaker that exist), then the
  pay window and the pickup window.

## Interior, by kind (inside = outside)

- **Bank.** The drive-up teller station is in the controlled zone, never the lobby. The teller
  line's staff area reaches the lane-side wall, or there is a small drive-up teller room behind the
  line on that wall, entered from the teller area. Inside it:
  - the teller counter at the window;
  - the deal drawer;
  - a pneumatic tube terminal per remote lane (a count that matches the outside).

  The vault stays as it is: out of sight, behind the strip.
- **Pharmacy.** The dispensary takes the back corner on the lane side. The pickup window is in its
  side wall, with a counter and drawer inside and a terminal for a second lane. The customer counter
  inside stays where it is.
- **Food.** A drive-through station on the lane-side wall by the kitchen's front: a POS, a headset
  rack and a pass-out shelf at the window.

## New pieces

- **Window unit** (wall-mounted, through the wall): a sliding glazed window, a deal drawer, a
  speaker grille, a sill shelf. One piece, with kind variants: `bank`, `pharmacy`, `food`.
- **Tube terminal**, inside: a desk-height unit with the carrier slot.
- **Remote kiosk**, outside: an island post with the tube, a speaker, a screen and a bollard.
- **Drive-up ATM** on an island.
- **Clearance bar** on two posts, with the height sign.
- **Canopy** spanning N lanes, with lane lights.

## Checks

- **New test, `drive-thru.mjs`:** every pad with a lane has an interior window unit at the same wall
  and position, within 0.3 m. The bank's terminal count equals its remote lanes. No lane is drawn
  without a window unit, and no window unit without a lane.
- **zone-mix:** banks and pharmacies show up in the Northeast packs' commercial low, and none on the
  main-street types.
- **Lot fit:** a lot under 4 m at the side gets no lane and no window, inside or out.
- **Existing suites:** interiors-check for bank, shop (pharmacy) and restaurant, building-services
  and trade-rooms.

## Order of work

0. **Research first** (INTERIORS_GUIDE practice): branch drive-up layouts (lane count, the tube
   systems, canopy clearance about 2.9 m), chain pharmacy drive-through layouts (dispensary at the
   window, single lane plus bypass), and drive-through window station clearances. Write the findings
   into INTERIORS_GUIDE.md with sources.
1. `drive` on the type and the roll. `K.drivePlan`. Move `F.pad` to read it, with no change for
   fast food and donut. A test that the lane is identical across loads.
2. The window unit piece, then the pharmacy pickup window inside, matched to the outside.
3. (Done.) The bank: lanes, kiosks, the ATM, the canopy, and inside the drive-up teller station and tube
   terminals.
4. The Northeast fills: `bank`, `pharmacy`, `fast-food`, `donut-shop` into the three Northeast
   packs' commercial low (`also` plus a migration, VERSION bump), then zone-mix.
5. Food: the drive-through station inside the fast-food and donut rooms (closes today's mismatch).

## Progress

- **Step 1, done (7eef1e0).** `B.DRIVE_ODDS` / `B.drives`, `K.drivePlan`, `tests/drive-thru.mjs`.
- **Step 2, done.** The `drivewindow` family (furnish-utility.js: `bank`, `pharmacy`, `food`). A
  pharmacy with a lane puts its dispensary on the lane's wall, 3.2 m deep, the unit on that wall
  between the counter's back and the staff door; the restroom goes across from the staff door.
  Found on the way:
  - The lot's window now sits on the building's own side wall, from its front corner
    (`out.window.n` carries the wall's normal). Before, it stood at the corner of the building's
    extent in the lot's frame, which put it off the wall wherever the two disagree. Food windows
    move too.
  - The room inside is at most 20 x 18 m (`I.fromBuilding`). `K.drivePlan` measures from the room,
    and a room in a building wider than 20 m now stands against the drive window's wall when the
    door still falls in it.
  - **Rebuilt after the user's review (2026-12-20):** the first dispensary was a bare counter, which
    is wrong. It is now a walled room (INTERIORS_GUIDE.md, Pharmacy), built from the new `pharmacy`
    family (js/furnish-pharmacy.js): service casework with drop-off and pick-up stations, the wall
    over it, a locked staff door, stock shelving in rows and on the back wall, will-call by the
    pick-up end and the drive unit, workstations, refrigerator, safe and hand sink, and a
    consultation room in a big store. A drive-through pharmacy's cash wrap moves across from the
    dispensary. Japan's version (調剤室) has seated medication counters open above to a bulkhead, drawer
    cabinets and a tablet packager, and waiting chairs facing the counters.
- **Step 3, done (2026-12-21).** The bank's drive-up:
  - **The roll** (`F.pad`, on `B.rng(seed, 'drivelanes')`): one lane 35%, two 45%, three 20%, as
    many as the side takes at 3.2 m each; with two or more, the outermost is a drive-up ATM's half
    the time. `lane.n`, `lane.atm`; the window lane is the one by the wall.
  - **Outside** (view3d): an island on each line between lanes, a bollard at its end toward the
    incoming cars and a canopy post at each end; on each island the next lane's tube kiosk (or on
    the last, the ATM); each kiosk's tube up its post and along under the canopy to the wall; the
    canopy over all the lanes; a striped clearance bar (2.9 m) before it on a post past the outer
    curb; a deal drawer and speaker at the window (pharmacies too).
  - **The plan:** `K.drivePlan('bank')` puts the window's middle 1.0 m before the hall's back, on
    the tellers' side of the line. The window's `lanes` and `atm` ride through `I.fromBuilding`.
  - **Inside** (`RECIPES.bank`): a booth 1.7 m wide at the lane's wall. On the vault's side the
    teller line starts past it and it opens off the tellers' aisle. On the far side, with a vault,
    it is a glass room of its own past the teller partition, its door from the back office
    (`bankBack`); without a vault the line runs to it. Inside: the `drivewindow` `bank` unit at the
    window and a tube terminal (`bank` `tube`, new) per remote lane along the wall before it, its
    tube up into the ceiling. The booth's glass runs forward of the line when the terminals need
    the wall.
  - Found on the way: a back office's staff table could put a chair in the office door's swing
    (fixed for every trade).
  - Known, not from this step: a bank about 8.3-8.6 m wide can put its vault in the day gate's swing
    (3 in 300 random rooms, with or without a drive-up).
- **Step 4, coastal New England done (2026-12-21).** `bank`, `fast-food`, `donut-shop` (1.5, the
  Northeast strip's own) and `pharmacy` (0.8) fill its commercial low (`also` + migration 116 -> 117).
  On a test strip of 300 lots: 24 donut shops, 21 banks, 16 fast food.
- **Step 4, Northeast Colonial and Classic Northeast urban done (2026-12-21; the user: "they can
  keep drive throughs, the problem was massive lots with nothing in them, not even parking").**
  Their lots are too small for a highway pad, so each pack has its own small-pad types on paired
  lots (`bigLot`, `bigLotShare` 0.1: `Z.bigLots` now takes the largest share among the zone's
  types). `hug: 5.0` keeps the building 5 m off one side line (picked by the seed), so the lane
  runs down that side and the parking takes the full depth of the other, a second row when it
  fits; the menu board or kiosk at a low monument sign. Colonial: `village-bank`,
  `village-donut-shop`, `village-fast-food` (27 x 21 minimum, about 20 pads in 318 buildings,
  11-12 stalls each). City: `city-pad-bank`, `city-pad-donut-shop` (narrow buildings on 26 x 24,
  9 stalls). New types only take new paired lots, so no migration.
  A pharmacy whose back door drew the restrooms to the dispensary's side now keeps its dispensary
  shelving off the back hall's doorway (the hall then the dispensary's, staff only).
- **Step 5, fast food done (2026-12-20, from the user's Marblehead save: the window opened onto a
  booth).** `K.drivePlan('fastfood')` puts the window on the staff's aisle, 1.4 m short of the front
  room's back (between the order counter's back and the line). `RECIPES.restaurant` puts the
  counter's kitchen end on the lane's wall, a `drivewindow` `food` station at the window, the
  staff's way round the counter's end 0.6 m wider and the kitchen door stepped in past the station.
  `I.fromBuilding` reads the back zone with the room's venue (without it, a fast-food room's
  front looked shallower and the window was dropped as behind the partition).
- **Step 5, donut shops done (2026-12-21).** `K.drivePlan('donut')` puts the window on the staff's
  aisle between the counter and the back line, 1.15 m short of the front room's back.
  `RECIPES.cafe` (venue `donuts`) with a drive window: the counter scheme always, the kitchen end
  on the lane's wall, the counter at that end, its end, the kitchen door and the racks stepped in
  0.6 m past a `drivewindow` `food` station at the window; the corner past the counter's end the
  staff's. tests/drive-thru.mjs zones one side of each road coastal New England for its donut
  shops and checks the station (and fast food's) at the outside window. Fast food's booth tables
  now count as at the window with their benches (they were flagged as blocking the glass).
  interiors-live.js: a row of shops is measured by its walls until the catalog loads (walking up
  to one first threw).

## Decisions (user, 2026-12-20)

- Suburban **medium** zones keep their drive-ups (plaza outparcels).
- Food drive-throughs are in scope and go to the Northeast too: the shared `fast-food` and
  `donut-shop` pads join the three Northeast packs' commercial low (the coffee-and-donut
  drive-through is the Northeast strip's own), in the same `also` + migration step as the banks and
  pharmacies. The food interior station is step 5, the same module.

## Pad sizes (2026-12-20)

The roadside pads were cut to fit a village's commercial lots and to stop paving acres for nothing
(REGION_PACK_GUIDE.md 5a): one row of stalls in front, minLot 22-23 m frontage for the small ones.
The lane still needs 4 m beside the building and 4 m behind it (furniture.js `pad`). A pad's paving
follows the lot's polygon, so reshaping the lot reshapes the parking.
