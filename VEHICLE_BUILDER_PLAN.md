# Vehicle Designer

Build your own vehicles, save them with the map, place them with the Objects tool and export
them, the same way the **Building Designer** works for buildings. Open it from the top bar
(**Vehicle Designer**), from the Objects tool bar (**Vehicle Designer…**), or with **Edit this
vehicle…** on a placed custom vehicle.

**Status (2026-12-11): built and tested.** The rest of this file describes how it works and what
is left to do.

## How a design is made: a body plus parts

A design (`world.vehicleDesigns[]`, file `js/vehicle-designs.js`) has two layers:

1. **Body**: a full `vehicles.js` shape spec, copied from a built-in type and then edited. It is
   built by the same code as the built-in cars (`MB.vehicles.make(spec)`), so it gets the lofted,
   rounded body with glass, pillars, doors, lamps, grille, bumpers, seats, dash and wheels. You
   reshape it with **sliders** and one-click **nose and tail styles** instead of moving pieces.
   `null` means no body: the vehicle is built from parts alone.
2. **Parts** on top, two sorts in one list:
   - **Fitted parts** (`kind: 'fit'`, catalogue in `js/vehicle-fits.js`). These are accessories
     that measure the body and fit themselves to it, like the fixtures in a car designer such as
     Automation.
     - The catalogue: roof rack (cross bars, basket, roof box, ladder rack), roof lights (light
       bar, spot pods, emergency bar, taxi sign, beacon), bull bar (full, nudge, grille guard),
       bonnet scoop (scoop, bulge, shaker, vents), spoiler (lip, wing, ducktail), side steps
       (board, tube, rock slider), snorkel, fog lamps, mud flaps, tow hitch, exhaust (single,
       twin, quad), rear ladder and aerial (whip, shark fin).
     - Each one reads the body: the roof's span and height, the bonnet's slope, the bumper and
       lamp heights, the gap between the wheel openings, and whether the back has a boot lid or a
       roof edge.
     - Reshaping the body moves every fitted part with it. A part's `pos` is an offset from where
       it fits and its `size` is a scale (`[1, 1, 1]` = as fitted). Parts that come in pairs are
       mirrored by default. **Refit to the body** clears the offset and the scale.
   - **Free shapes** (box, wedge, cylinder, dome, wheel), for anything the catalogue lacks. Each
     has a position, a size, a rotation, a colour role and an optional **mirror**: it is built on
     the driver's side and copied across, so one shape covers both sides.

```
{ id, name, base: 'sedan' | null, paint, paint2,
  body: { ...vehicles.js spec, from: 'sedan' } | null,
  parts: [{ id, name?, kind, role, pos: [x,y,z], size, rot: [deg,deg,deg], mirror, hidden? }
          | { id, kind: 'fit', fit: 'roofRack', style: 'basket', role, pos: offset, size: scale, rot, mirror }] }
```

The local frame is the same as `vehicles.js`: +x is the driver's side, +y is up, +z is forward,
units are metres, the middle of the vehicle is at x = z = 0 and the ground is at y = 0. Box,
wedge and cylinder sizes are half sizes and a dome's height is its full height; the inspector
shows whole sizes.

## Body controls (`VD.BODY_CONTROLS`)

The sliders change the spec's numbers, but they are arranged around how a car is described, not
around the raw fields. They also keep everything consistent while you change them:

| Group | Controls |
|---|---|
| Proportions | Length (stretches everything), **Front overhang** and **Rear overhang** (grow the nose or tail while the rest stays put), **Wheelbase** (stretches the middle like a stretch limo: the doors and windows grow), Width (the lamps keep their distance from the side), Roof height |
| Front | **Bonnet length** (moves the whole windscreen), Windscreen lean, Bonnet height, Nose slope, Front corner rounding, Bonnet crown, Grille, Headlamp shape, Headlamp spacing and height, Bumper height |
| Rear | Separate boot lid, **Boot length**, Back window lean, Rear corner rounding |
| Cabin | Window line, Glass height, Roof tuck-in, Roof edge bevel, Shoulder roundness, Two or four doors, Two-tone |
| Wheels & stance | Wheel size (the openings grow with it), Tyre width, **Ride height (lift)** (raises the whole body, including openings, lamps, bumpers and interior, off wheels that stay on the ground), Room round the tyres, Sill |
| Extras | Black cladding, Roof rails, Spare wheel on the back |

**Keeping the body consistent.** When the windscreen, roof end or back glass moves, the pillars,
door seams, handles and seats are remapped proportionally inside the cabin
(`remap()`). A longer roof spreads the windows out and a shorter one squeezes them together, so a
window never ends up outside the glass. `constrain()` keeps the body buildable: the windscreen
leans back from its foot, the roof ends behind the windscreen, the back glass starts at or behind
the roof's end, everything stays inside the length, and the heights stay in order. It also avoids
the one value where `vehicles.js` would divide by zero: a bonnet exactly 0.06 m long.

**The wheels drive the body** (as in Car Primitives and three.js's CarGenerator).
- Each wheel opening is a ring round its tyre: `archHalf` stays between the wheel radius + 3 cm
  and + 30 cm, and the opening's round top stays on or above the wheel's centre and below the
  window line. If the wheels are too big for the sides, the sides grow taller.
- The overhangs always leave room for the openings plus the bumper returns: at least 14 cm
  between the front opening and the nose (`VD.ROOM_F`) and 12 cm at the back (`ROOM_R`). The two
  openings stay 30 cm apart (`ROOM_WB`).
- The sliders' ranges follow from this. Front overhang can't go below `archHalf + 0.14`, and
  Length can't go below `VD.minLen()`. When another change (bigger wheels, a shorter length) would
  break a rule, the axles move inward.
- Down the front face, the bumper, lamps and bonnet edge stay in that order.
- In `vehicles.js` the bumper returns stop short of the wheel openings instead of always wrapping
  32 cm back. Before this, a short nose wrapped the bumper over the front wheel, and the stock
  hatchback, jeep and microbus already overlapped slightly.

**Styles** set a matching group of values in one click, scaled to the car's length:

- **Nose:** Short nose, Saloon, Long bonnet, Upright, Cab forward, Flat front.
- **Tail:** Hatchback, Saloon boot, Fastback, Estate, Square back, **Pickup**. The Pickup style
  gives an upright cab back and a long low deck, and adds the *Pickup bed* fitted part (open,
  tonneau cover, roll bar or canopy). Choosing another tail takes the bed away again. Estate and
  Square back switch on the extra side window behind the back doors (`quarter`, a vehicles.js key).

**Seats** ride with the windscreen, not the roof: a longer roof makes load space, not a gap
between the rows. The rear bench stays under the roof (or just behind it, under the back glass)
and at least 0.5 m behind the front seats. A cabin too short for two rows is built without its
rear seat (`VD.buildSpec`); the seat stays in the design and comes back when the cabin grows.
**Boot length** carries the back window with it, keeping its lean, so a long-roofed SUV can still
become a pickup.

So one sedan body becomes a fastback coupé, an estate, a hot hatch or a limo in a few clicks.

## The window (`js/vehicle-designer.js`)

- **Left:** your vehicles, and **+ New vehicle**, which opens a picker: start from any built-in
  body, or Blank (parts only).
- **Middle:** a flat drawing (**Side**, from the driver's side / **Top** / **Front**) beside a live
  3D turntable (`MB.view3d.vehiclePreview`). In the drawing:
  - click a part to choose it, and drag to move it (20 mm steps, Shift for 5 mm);
  - drag the white handles to resize it. The handles sit just outside the outline, so thin parts
    can still be grabbed, and the opposite edge stays put;
  - the mouse wheel zooms, right-drag or middle-drag pans, and clicking empty space goes back to
    the body.
- **Right:** the body panel (colours, Start again from, styles, slider groups and the parts list),
  or the chosen part's inspector (name, shape, colour, mirror, x/y/z position, size and turn).
- **Keys:** arrow keys nudge a part 1 cm (Shift: 5 cm), M mirrors it, Ctrl+D duplicates it,
  Delete removes it, Ctrl+Z undoes and Ctrl+Y redoes. Every edit is one undo step, and moving a
  slider saves once, when you let go.
- **Place on the map** picks the Objects tool with the design loaded.

## Map, 3D and export

- **Objects tool:** designs are listed first (marked "custom"), and get the paint, interior and
  second paint pickers like the built-in cars (`js/objects.js`).
- **3D map:** `MB.vehicleDesigns.emit()` uses the same sink contract as `MB.vehicles.emit()`, so
  custom vehicles get the real car materials. Editing a design redraws every placed copy (the
  `vehicleDesigns` path marks objects dirty).
- **Export:** `world.json` carries `vehicleDesigns` (the body spec and the parts), and each placed
  copy resolves to `resolved.vehicleDesign = {design, paint, interior, paint2}` with
  `model: null`. The engine can rebuild a custom vehicle from the spec plus the primitive list, or
  take the triangles from `blockout.glb`, which already contains them.
- **Saving:** designs are saved in the map file. Older files open without problems: `normalize()`
  adds an empty list, so the file format version did not need to change.

## Tested

- **Headless:** every built-in type, with every control at its minimum, middle and maximum and
  every style, builds a finite body in the right order and with room round every wheel opening
  (1,344 checks). Setting any control to its current value moves nothing, and the constraint pass
  leaves every built-in type unchanged. Every fitted part in every style is built on every type,
  stock, shortened and lifted (816 builds): all are finite and close to the body. A roof rack
  follows a steeper windscreen.
- **Browser (puppeteer):** a 26-step check covering the picker, a sedan body, the fastback and
  long bonnet styles, a slider (live while dragging, saved on release; the rear overhang keeps the
  nose and the wheelbase), a typed roof height, adding a part, dragging it with the mouse, resizing
  it with a handle, M to mirror, Ctrl+Z, all three views, placing on the map, the 3D render, the
  export and the console (no errors).

## Next ideas

- Handles on the body in the drawing (drag the roof line, the nose or the tail) as well as the
  sliders.
- Rounded edges for box and wedge parts (a `round` setting like the body's shoulder).
- A starter shelf of saved designs: a police car, a taxi and an overland jeep can now be built
  from fitted parts.
- More fitted parts: wheel styles, fender flares, bike racks.
- Multi-select and group moves for parts.
