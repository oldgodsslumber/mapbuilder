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
2. **Free parts**: primitives on top (box, wedge, cylinder, dome, wheel). Each has a position, a
   size, a rotation, a colour role and an optional **mirror** (it is built on the driver's side and
   copied across, so one part builds both sides). Use them for roof racks, scoops, bull bars, light
   bars and lift kits.

```
{ id, name, base: 'sedan' | null, paint, paint2,
  body: { ...vehicles.js spec, from: 'sedan' } | null,
  parts: [{ id, name?, kind, role, pos: [x,y,z], size, rot: [deg,deg,deg], mirror, hidden? }] }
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
| Wheels & stance | Wheel size (the arches follow), Tyre width, Ride height, Wheel arch top |
| Extras | Black cladding, Roof rails, Spare wheel on the back |

**Keeping the body consistent.** When the windscreen, roof end or back glass moves, the pillars,
door seams, handles and seats are remapped proportionally inside the cabin
(`remap()`). A longer roof spreads the windows out and a shorter one squeezes them together, so a
window never ends up outside the glass. `constrain()` keeps the body buildable: the windscreen
leans back from its foot, the roof ends behind the windscreen, the back glass starts at or behind
the roof's end, everything stays inside the length, and the heights stay in order. It also avoids
the one value where `vehicles.js` would divide by zero: a bonnet exactly 0.06 m long.

**Styles** set a matching group of values in one click, scaled to the car's length:

- **Nose:** Short nose, Saloon, Long bonnet, Upright, Cab forward, Flat front.
- **Tail:** Hatchback, Saloon boot, Fastback, Estate, Square back.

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
  every style, builds a finite body in the right order (1,296 combinations). Setting any control
  to its current value moves nothing.
- **Browser (puppeteer):** a 26-step check covering the picker, a sedan body, the fastback and
  long bonnet styles, a slider (live while dragging, saved on release; the rear overhang keeps the
  nose and the wheelbase), a typed roof height, adding a part, dragging it with the mouse, resizing
  it with a handle, M to mirror, Ctrl+Z, all three views, placing on the map, the 3D render, the
  export and the console (no errors).

## Next ideas

- Handles on the body in the drawing (drag the roof line, the nose or the tail) as well as the
  sliders.
- Rounded edges for box and wedge parts (a `round` setting like the body's shoulder).
- A starter shelf of saved designs (a pickup, a police car with a light bar, a taxi with a roof
  sign).
- Multi-select and group moves for parts.
