# Drive-throughs as a module: banks and pharmacies (and the fast-food lane brought inside)

Status: approved 2026-12-20. Steps 1, 2 and 5 (fast food) built; donut shops and steps 3–4 open. See Progress.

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
3. The bank: lanes, kiosks, the ATM, the canopy, and inside the drive-up teller station and tube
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
- **Step 5, fast food done (2026-12-20, from the user's Marblehead save: the window opened onto a
  booth).** `K.drivePlan('fastfood')` puts the window on the staff's aisle, 1.4 m short of the front
  room's back (between the order counter's back and the line). `RECIPES.restaurant` puts the
  counter's kitchen end on the lane's wall, a `drivewindow` `food` station at the window, the
  staff's way round the counter's end 0.6 m wider and the kitchen door stepped in past the station.
  `I.fromBuilding` reads the back zone with the room's venue (without it, a fast-food room's
  front looked shallower and the window was dropped as behind the partition). Donut shops still
  use 0.38 D and have no station yet.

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
