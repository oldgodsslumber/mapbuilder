# Seated People: people sitting in vehicles

Put the map's people in the seats of its vehicles: drivers and passengers you can see through the
glass, saved with the car, exported for a game engine, and later used by Walk Around to get in and
out of a car.

**Status (2026-12-12): planned, not started.** Held until the clothing work
(`CLOTHING_PLAN.md`) settles, since it touches `js/person-designs.js`. Builds on the Person
Builder (`PERSON_BUILDER_PLAN.md`), Walk Around (`WALK_AROUND_PLAN.md`) and the Vehicle Designer
(`VEHICLE_BUILDER_PLAN.md`).

## What exists today

- **People:** the clips include `sitDown`, `sit` (Sitting_Idle_Loop), `standUp`, for the man and
  the woman. Walk Around already plays clips on a live, re-skinned person (`PD.live`,
  `PD.samplePose`, `PD.poseMatrices`).
- **Placed people only stand.** `PD.skinMatrices` (`js/person-designs.js`) knows the `stand` and
  `bind` poses only; `PD.build(pd, pose)` caches on the pose name.
- **The vehicle interior is shallow dressing.** In `js/vehicles.js` ("inside: floor at the belt,
  dash, wheel, seats") the floor is at the belt line (`yB`, about 0.9 m on the sedan); the seats
  are thin slabs standing on that floor and the dash is a box on it. It looks right through the
  glass, but a seated person would have their hips at the window line and their head through
  the roof.
- **Seats are build-time numbers only.** `seats: {front, rear, rearTop, rows, benches}` give z;
  x and height are worked out inside `make()` and never given out.
- **Roofs are low.** Sedan 1.32 m, hatchback 1.29 m (real cars about 1.45 m). A seated 1.75 m
  adult needs about 0.85 m from hip point to the top of the head; it only fits with a low seat
  and a leaned seatback. Tall people will hit the roof.
- **Parked cars** along streets use the lite build (no steering wheel).
- **Car glass** (`mats.carGlass`) is 74% opaque: occupants show dimly.
- **Doors** are painted seams; nothing opens.

## The list

1. **A real cabin in `vehicles.js`.**
   - Floor down near the sill (about 0.3 m), with footwells.
   - Seats with a cushion at hip height and a leaned-back seatback.
   - A dash with knee room under it.
   - Inner door panels, so first person doesn't look out through the bodywork.
   - Every built-in shape and Vehicle Designer body. Lift, the dropped rear seat
     (`VD.buildSpec`) and bus benches carry through.
2. **Seat anchors: `Ve.seats(spec)`.** Returns
   `[{id: 'driver' | 'passenger' | 'rear-L' | 'row3-R'…, hip: [x, y, z], back (angle), kind, wheel, foot}]`.
   Computed from the same numbers the mesh uses, so the anchors and the drawn seats can't drift.
   Designer bodies get it through their spec.
3. **Seated poses.**
   - Passenger: the `sit` clip, adjusted: spine leaned back, knees stretched forward to the floor.
   - Driver: the same, plus hands on the wheel (its centre is known in `make()`) and feet on the
     pedals.
   - Needs a small two-bone IK solver (none in the codebase yet). The pose format, a quaternion
     and translation per bone, takes it easily.
4. **Posed people in the map.** `PD.build` takes a sampled or custom pose, not just `'stand'`,
   cached by a pose key. This also unlocks people sitting on benches.
5. **Fit check.**
   - Per seat and person: head against the roof, knees against the dash, shoulders against the
     neighbour.
   - Fix it automatically: slide the seat back, lean it further, slouch the person. Flag it if
     it still doesn't fit.
   - Open decision: raise default roof heights to real proportions (about +0.1 m on cars)?
     It changes how every existing car looks.
6. **Data model.** Occupants live on the vehicle object, `occupants: [{seat, design}]`, so they
   move, rotate and delete with the car, and undo is one step. Probably a file version bump and
   a migrate step.
7. **Editor UI.**
   - When a vehicle is selected, its panel gets a seat list, each seat with "add person" (random
     or chosen).
   - Dropping a placed person on a car snaps them into the nearest free seat.
   - The 2D map shows a head dot per occupant.
   - The Vehicle Designer gets a "show passengers" mannequin toggle for checking fit.
8. **Rendering details.**
   - A car with a driver always uses the full build (it needs the steering wheel).
   - Check that occupants read through the glass tint; maybe a lighter tint.
9. **Export.** `world.json` vehicles carry their seat anchors and occupants
   (`resolved.occupants`), so an engine can attach the rigged person to the seat. The seated
   pose is named there, or the driving pose gets baked into the rigged glTF (`PD.riggedGlb`) as
   a clip.
10. **Walk Around: getting in and out (later).**
    - E near a door plays `sitDown` into a seat, with the camera at the driver's eye
      (`PD.eyeLocal`). E again plays `standUp` back out.
    - Collision is switched off while seated.
    - Doors stay shut at first: fade or teleport. Opening doors means splitting the door panels
      out as hinged pieces, which is a big job.
11. **Driving (out of scope).** Car physics, steering, turning wheels, a road-following camera.
    Only worth starting after step 10.
12. **Tests.**
    - A headless sweep over every vehicle type, man and woman, short, average and tall,
      measuring overlaps (head and roof, knees and dash, legs and floor).
    - Renders from outside and from the driver's seat in first person.

## Order

1. Steps 1, 2 and 4: cabin, seat anchors, posed `PD.build`. Nothing looks right without the
   cabin.
2. Steps 3 and 5: seated poses with IK, and the fit check.
3. Steps 6 to 9: occupants in the map file, the UI and export. After this, seated people are
   usable in maps.
4. Step 10: getting in and out in Walk Around.
5. Step 11: driving, if ever.
