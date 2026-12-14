# Rideable scooter: plan

Status (2026-12-14): **plan approved with its defaults** (A / D steer, scooters go back when Walk
Around ends, no falling off). **Steps 1-5 built and tested.** The Godot riding script is a later, separate step.

> **Step 1 as built** (`tools/scooter_import.py`, about 9 s):
>
> ```
> blender -b --factory-startup -P tools/scooter_import.py -- --addon "<scooter_generator-1.1.0.zip>"
> ```
>
> - **Output:** `assets/props/escooter-folding.glb` (2.35 MB), its preview, and a catalogue entry
>   (`"rideable": true`).
> - **The parts:** the add-on's own `Build` is run in the rest pose. That gives every vertex's rig
>   part, in the order the mesh is written, and the anchors. The mesh is split into body, steer,
>   fold, wheel_f, wheel_r and stand nodes, each with no rotation and sitting on its pivot. The
>   axes are in `extras.ride.parts`.
> - **Close version: the add-on's Medium detail, 18,502 triangles**, not the planned ~6,000.
>   Low's tyres are visibly polygonal from a rider's view, and simplifying tore them.
> - **Map version: 3,000 triangles** (not 1,200: below about 3,000 the tyres and fenders tear into
>   spikes). It is posed parked: bars 12°, stand down 56.9°, leaning 11.4° to the right onto it.
>   Placed objects draw a GLB's first detail level, which is the upright rest pose, so step 2 has
>   to draw this one for a parked scooter.
> - **The look:** one 1024 px texture set baked from the 20 materials through a second UV layout:
>   colour, metal/roughness, normal, glow, and a paint mask. The materials keep reading their own
>   layout while baking.
> - **Measured:**
>   - deck top 0.155 m, deck from -0.225 to +0.225 m, half width 0.064 m;
>   - grips at 1.12 m;
>   - wheelbase 0.823 m, wheel radius 0.108 m;
>   - stem rake 14°, fold 69°, steering limit ±40°.
> - **Tested:**
>   - Khronos validator: no errors. The warnings are the usual tangents left to the engine.
>   - The GLB read back into Blender and rendered rest, parked, steered 30° (from above) and
>     folded: every part turns about its real pivot.
>   - The map version rendered on its own.
>   - In the browser, `MB.assets` loads it: two detail levels, textured, standing on y = 0 at real
>     size, placeable, no console errors.

Goal: one folding electric scooter, made with the Scooter Generator add-on the user bought, placed
on the map with the Objects tool. In Walk Around you walk up to it, press **E** to get on, ride
it around the map, and press **E** again to get off. The web 3D view is the test platform; the
same model and settings go out in the export so the Godot template can do the same later.

## What we start from

- **The add-on** ("Scooter Generator" 1.1.0, Blender 4.2+, bought by the user; zip in Downloads).
  - It builds 46 designs headless in Blender 5.1, each in under 2 s.
  - Every piece is tagged with the rig part that moves it: BODY, STEER, FOLD, STAND, WHEEL_F, WHEEL_R.
  - While building it records the anchors a rider needs: the front and rear axles and wheel
    radii, the steering axis and its top, the fold hinge, and the kickstand pivot with its up and
    down angles.
  - Its own glTF export is clean (Khronos validator: no errors), with textured PBR materials.
- **Licence.** The add-on's code is GPL-3.0: none of it is copied into this repo, and the add-on
  itself is never committed. What it *generates* (the mesh) and its textures (CC0: Poly Haven and
  the author's generated sets) are fine to ship, the same rule as the CharacterCreator body. The
  import tool takes the path to the user's copy, as `tools/person_mh.mjs` does. In the app it is
  called a "folding e-scooter", never by a brand.
- **The design: "Commuter 8.5"**, the folding commuter e-scooter.
  - Size: 1.06 m long, 0.45 m wide, bars 1.15 m high.
  - Triangles: 8,252 at Low, 18,502 at Medium, 22,364 at High detail; 20 materials.
- **The app.**
  - `tools/asset_pipeline.py` already turns a model into a light GLB: detail levels, a preview,
    `assets/catalog.json`.
  - `js/assets.js` reads those GLBs into triangles that are merged into the map's geometry.
  - Placed objects export with `resolved.model = 'assets/props/<id>.glb'`.
  - Walk Around (`js/walk.js`) already has: W A S D, collision against the map's triangles,
    ground following, a third-person and first-person camera, and nothing on E.
  - People are the MakeHuman body on the retargeted animation clips. There is no riding pose.

## How it works, step by step

### 1. The import tool: `tools/scooter_import.py` (Blender, headless)

```
blender -b --factory-startup -P tools/scooter_import.py -- --addon "<path to scooter_generator zip or folder>" --preset COMMUTER_BLACK --id escooter-folding
```

1. **Load and build.** It loads the add-on from the given path (never copied into the repo) and
   builds the preset at High detail. The design is built in its rest pose: unfolded, kickstand
   up, bars straight.
2. **Split into moving parts.** The mesh is split by rig part into six separate objects, each
   with its origin on its own pivot:
   - `body` (deck, rear fender, the stem's lower part);
   - `steer` (stem, bars, front fork; turns about the steering axis);
   - `fold` (the stem above the hinge; folds about the hinge);
   - `wheel_f` and `wheel_r` (spin about their axles);
   - `stand` (swings about its pivot).
   If the add-on nests the fold part inside the steer part, the export keeps that: `fold` is a
   child of `steer`.
3. **Simplify each part on its own, two detail levels.**
   - Close (riding): about 6,000 triangles in all.
   - Map: about 1,200.
   Wheels stay round enough to spin without wobbling: at least 16 sides close, 10 on the map.
4. **Bake the look.**
   - The 20 materials are baked to one 1024 px colour texture plus one normal map, and the
     glossiness is kept per part.
   - Lamps and the display stay separate small glowing materials.
   - The body colour stays recolourable: a mask of the painted areas rides along, the same way
     the people's clothes take their colours.
5. **Write `assets/props/escooter-folding.glb`.**
   - Y up, front toward +Z, standing on y = 0, the same frame as the other props.
   - One node per part, parented so turning `steer` carries `fold` and `wheel_f`.
   - `MSFT_lod` links the map version.
   - Steering, folding and parking are rotations of the nodes, so Godot can drive the same file.
6. **The ride settings, in the file's `extras.ride` and in the catalogue entry:**
   - Pivots and axes: steering axis (point + direction), steering limit (±40°), fold hinge and
     its folded angle, kickstand pivot and its down angle, wheel radii.
   - Where the rider goes: deck top (height, front and back of the standing area), the two grip
     points measured from the mesh, and the bar height.
   - Handling: top speed 6.9 m/s (25 km/h), acceleration 2 m/s², braking 5 m/s², coast-down
     0.6 m/s², reverse none (you walk it back), wheelbase from the axles.
7. **A preview picture and a catalogue entry** (`"rideable": true`), like any other asset.

*Check:*
- The GLB passes the Khronos validator.
- It renders in Blender from its own GLB: parked, steered 30°, folded.
- Every part turns about its real pivot: no wheel wobble, and the fold closes without the stem
  passing through the deck.

### 2. On the map: an object you place

> **Step 2 as built:**
>
> - **`js/assets.js`:**
>   - Keeps a rideable asset's parts (parents first, in their own frames), its `ride` settings
>     and a per-triangle paint flag sampled from the mask (corners and middle vote).
>   - `A.partMatrices(a, pose)` and `A.posed(a, pose)` rebuild the close version in any pose:
>     steer, fold, stand, lean in degrees, wheel spin in radians.
>   - `A.parkedPose(a, folded)` gives the pose a placed scooter is drawn in.
>   - The rest pose rebuilt from the parts matches the flat close version exactly.
> - **The parked pose (corrected in the import tool):**
>   - The stand's foot pad reaches 3.6 cm past the anchor the add-on gives. Swung fully down
>     (56.9°), the stand is longer than the gap to the ground, so the scooter would lean *away*
>     from it.
>   - The tool now swings it only as far as gives a 7° lean onto it: 36.9°.
>   - The foot and both tyres touch y = 0.
> - **3D view:** a placed scooter draws the parked map version, or the close version posed folded
>   (`o.folded`). Textured objects now carry a colour per corner: white, or the chosen paint over
>   the texture's mean on the body (`A.paintK`).
> - **Inspector:** Paint (with "As made") and a Folded box.
> - **Export:**
>   - Each placed scooter gets `resolved.ride`, `resolved.paint` and `resolved.folded`.
>   - The package now carries every imported model placed on the map at `assets/props/<id>.glb`.
>     Before this, `resolved.model` named a file the package didn't have.
> - **Tested:** puppeteer (`sc2.mjs`): parts and parents, paint flags, rest = close version,
>   parked from the parts = the map version, folded height (0.53 m), five placed (as made, red,
>   folded, folded blue, yellow) with screenshots, inspector fields, export fields and file, no
>   console errors. The people tests (`mh1`, `mh4`) still pass.



- The scooter is listed in the Objects tool like the tanker (`js/assets.js` already reads the
  catalogue). It gets a paint picker for the body colour (the mask from step 1.4).
- **Parked look on the map:** kickstand down, leaning about 6° onto it, bars turned slightly.
- **Saved state:** a placed scooter can be saved folded (`o.folded`), for a scooter leaning
  against a wall.
- **Drawing:** the map version is merged into the map's geometry like every prop. Only the one
  being ridden is drawn live (see 3).

*Check:* place one on a sidewalk, see it parked on its stand in 3D; it exports with
`resolved.model` and `resolved.ride`.

### 3. Riding it in Walk Around (`js/walk.js`, a new `js/ride.js`)

> **Step 3 as built:**
>
> - **`js/ride.js`** (new) holds the scooters for one walk:
>   - Each placed scooter is drawn in the map until it is touched (E or F). Then the 3D view
>     hides its copy (`walkHost().hideObject`) and a live copy stands in.
>   - The live copy is a group with one mesh per part, each placed by `A.partMatrices`. Steering,
>     spinning wheels, the stand, the fold and the lean change matrices, not vertices.
>   - The bike model is as planned. The back wheel's contact is the reference point, and the
>     heading turns at v·tan(bar)/wheelbase. The bar's reach is 40° / (1 + v²/4), so about 3° at
>     top speed: a 15 m circle with a 17.7° lean.
>   - S slows to a stop. Held when stopped, it paddles back at up to 0.8 m/s, so you can back
>     away from a wall. The ride settings' `reverse: false` still means no motor reverse.
> - **`js/view3d.js`:** each placed rideable is now its own mesh (`userData.objId`), so one can
>   be hidden. Hidden meshes are left out of the walker's colliders. `walkHost` gains
>   `hideObject` and `objectMat`.
> - **`js/walk.js`:**
>   - E and F go to ride.js. While riding, the tick, the rider's matrix, the first-person eye
>     and the camera roll come from ride.js.
>   - The rider is a stand-in until step 4: the idle clip on the deck, no IK.
>   - The third-person camera swings back behind the scooter 1 s after the mouse stops.
>   - A prompt at the bottom shows "E: ride · F: fold", "F: unfold", "E: get off", or a refusal.
>   - Scooters left standing join the collision index. It is rebuilt at once whenever a scooter
>     is taken, put down or folded.
>   - `W.goTo(x, y)` for tests and the console.
> - **Collision:** three circles instead of the planned two: back wheel, deck with the rider
>   (sliced at body height), front wheel. Pushed more than 25 cm, or still stuck after two goes,
>   counts as blocked.
> - **Kerbs (changed from the plan):** the map's own kerbs are 0.14 m (road top +0.03, sidewalk
>   top +0.17). The 0.12 m allowance couldn't climb them, and a top just above the allowance was
>   ignored, so the scooter drove *through* the sidewalk. Now:
>   - The allowance is 0.15 m: the import tool, and the shipped GLB's ride settings (JSON chunk
>     only; catalogue stamp bumped).
>   - Any top above the allowance, up to 0.45 m, stops the scooter like a wall. Terrain steeper
>     than the allowance per step stops it too.
> - **Tested:** puppeteer (`sc3.mjs`), 20 checks:
>   - Getting on: the prompt, E mounts, the placed copy is hidden, the stand comes up, the rider
>     stands on the deck.
>   - Riding: W 3 s gives 6.0 m/s due north. The left-turn circle's radius is 15.20 m (model
>     15.20) with a -17.7° lean (atan(v²/rg) -17.7).
>   - Getting off: E stops, steps off 0.6 m left, the stand goes down (7° lean).
>   - Kerb: on the road, up onto the sidewalk (+0.14) and on.
>   - Folding: a folded scooter refuses E ("Unfold it first: F"); F unfolds and folds.
>   - Wall: head-on into a parked tanker at about 6.9 m/s stops it with a bump. The rider's body
>     meets the side tank, the front wheel under it. Then S paddles back.
>   - Ending Walk Around: every placed copy is shown again, no live copies are left and the map
>     is unchanged.
>   - No console errors. `sc2` and `mh1` still pass.
>   - Not tested: a dedicated 0.3 m step. It goes through the same "top above the allowance"
>     check as the kerb.

**Getting on.**
- Near an unfolded scooter (within 1.5 m, in front of you) the reticle says **E: ride**.
- E hides that scooter's merged copy and swaps in a live three.js group: the close version with
  its moving parts.
- The rider steps onto the deck: a 0.4 s blend from the walking pose to the riding stance.
- The kickstand swings up.

**Driving.** A simple bike model.
- **W** throttle (eases up to top speed); **S** brakes; letting go coasts.
- **A / D** turn the bars. The turn rate is speed × tan(bar angle) / wheelbase, so it turns tight
  when slow and wide when fast. The bar angle allowed shrinks with speed, so you can't flip it at
  25 km/h.
- **Shift** does nothing on the scooter.
- **Visuals:** the wheels spin by distance travelled over their radius. The scooter and rider
  lean into turns: lean = atan(speed² / (radius × g)), at most 25°, eased.
- **Ground:** each wheel finds the ground under it, so the scooter pitches on slopes and ramps.
  It rolls up a kerb up to 0.12 m (a dropped kerb, a low lip). Anything higher stops it like a
  wall: you have to ride to a ramp or get off.
- **Collision:** the walker's collision, with the scooter's outline as two circles (front wheel,
  back wheel) instead of the walker's one.
  - A gentle hit slides along the wall, as walking does.
  - A head-on hit at over 3 m/s stops you dead with a small bump of the camera.
  - No falling off for now.
- **Water:** deep water stops you, as on foot.

**Camera.**
- Third person: a chase camera behind and above, which follows the scooter's heading with a
  short lag. The mouse can still look around and swings back after a second.
- First person: from the rider's head, leaning with the scooter.
- V still swaps the two.

**Getting off.**
- E stops you (if you're moving it brakes first), the rider steps off to the left, and the
  kickstand goes down.
- The scooter stays where you left it for the rest of the walk.
- Nothing is saved to the map: when Walk Around ends, every scooter goes back to where it was
  placed. A later option is "leave it here" to save the new spot.

**Folding.** On foot next to a scooter, **F** folds or unfolds it (0.6 s, about the hinge). A
folded scooter can't be ridden ("Unfold it first: F").

*Check (headless puppeteer, on a copy of a map):*
- Walk up and get on with E.
- Hold W for 3 s: the speed nears top speed, the wheels spin, the rider stays on the deck.
- Steer in a circle and check the radius against the formula.
- Ride into a wall: stops. Ride up a dropped kerb: climbs. A 0.3 m step: stops.
- Get off with E: the scooter stays, kickstand down. F folds it; E on a folded scooter refuses.
- Leave Walk Around: the scooter is back where it was placed.
- No console errors.
- Screenshots at speed, mid-turn (lean) and parked.

### 4. The rider's stance

> **Step 4 as built:**
>
> - **`PD` (person-designs.js), generic for seated people and Godot later:**
>   - `PD.reach(frame, pose, [a, b, c], target, pole)` is two-bone IK. It works in the person's
>     model space (kit units, +X the person's left, +Z forward) and turns the two bones' local
>     rotations in the pose.
>   - Helpers: `PD.boneAt`, `PD.setTurn`, `PD.turnBy`, `PD.bones(frame)` (indices by name), and
>     `PD.Q` (quaternion helpers).
> - **`R.stance` (ride.js), run on the idle clip's pose each frame before skinning
>   (walk.js `animate(dt, adjust)`):**
>   1. **Hips:** 4 cm down, with a small sway that grows with speed.
>   2. **Shoulders:** squared to the bars. The idle clip stands turned, with the right shoulder
>      10 cm back, and that alone made tall riders fold 34°.
>   3. **Bend:** tall riders sink (up to 7 cm more) and bend forward (up to 40°, spread over the
>      three spine joints) until both wrists are in reach. Most riders need none; the 2.04 m man
>      needs a little.
>   4. **Feet:** the left foot 7 cm forward of the deck's middle, toes turned 8° in. The right
>      foot 15 cm back, toes turned 38° out. Leg IK puts the ankles there with the knees forward,
>      and the soles stay flat.
>   5. **Hands:** palms close on the grips, fingers forward and down, thumbs in, elbows down and a
>      little out. The grips are read each frame from the fold part, so the hands follow the bars.
>   6. **Head:** turns toward where you look (up to 70°, split over neck and head), and lifts back
>      by most of the bend so the eyes stay on the road.
>   7. **On and off:** getting on and off blends the stance in and out over 0.4 s.
> - **Not done:** the fingers keep the idle clip's relaxed curl; they don't wrap the grip.
> - **Tested** (`sc4.mjs`): man and woman at 0.8×, 1× and 1.18× frame height (1.27 m to 2.04 m).
>   - Each did a 10 s ride with left and right turns, sampled every 100 ms.
>   - Bones: the palms land on the grips and the ankles and toes on their deck points within
>     0.03 mm. That's analytic IK, and it checks the bones, not the skin.
>   - Screenshots from the side, front, left and behind mid-turn.
>   - `sc3`, `sc1` and `mh1` still pass.

The animation library has no riding clip, so the stance is made from the idle clip plus reach:

- **Feet:** front foot forward on the deck, back foot behind and turned out, as people stand on
  these.
- **Legs:** the hips lower 4 cm with knees soft. Two-bone IK puts each foot on its deck point.
- **Arms:** two-bone IK puts each hand on its grip. The elbows point out and down, and the
  wrists line up with the bar.
- **While riding:**
  - the grips move with the steering, and the hands follow;
  - the body leans with the scooter;
  - a little sway from speed bumps;
  - the head looks where you look, within its limits.
- **The IK helper** goes in `PD` (`PD.reach(skeleton, chain, target, pole)`), not in walk.js, so
  seated people (`SEATED_PEOPLE_PLAN.md`) and the Godot export can use it too.

*Check:*
- Hands within 2 cm of the grips and feet within 2 cm of the deck, for every frame of a 10 s ride
  with turns.
- Works for both frames (man, woman) at the height extremes.
- Screenshots from the side and front.

### 5. Export and Godot (after the web version works)

> **Step 5 as built:**
>
> - **Export** (done in step 2): the fields and the GLB in the package.
> - **`WORLD_FORMAT_V1.md`:** now documents `resolved.paint`, `folded` and `ride`, and section
>   12 item 6 says props ship.
> - **Godot template** (`mapbuilder-godot`):
>   - README section "Rideable props (scooters)": the node tree, axes, signs, frame (+Z
>     forward: turn it 180° for Godot's −Z), placing it parked, and `js/ride.js` as the
>     reference.
>   - `tools/ride_check.gd`, run by `test.bat`, loads the GLB with `GLTFDocument` and passes 12
>     checks: parts and parents, `extras.ride` readable, wheelbase, steering carries the grips
>     and front wheel, folding lowers the grips to 0.46 m, and the MSFT_lod map copy isn't
>     built.
> - **Still to do in Godot:** placing `objects[]` in the block-out world, and the riding script,
>   with E as "use what you're looking at".

- **Export:** the placed scooter goes out with `resolved.model`, `resolved.ride` (the settings
  from step 1.6) and `resolved.paint`.
- **README:** `README.txt` describes `ride`.
- **Godot:** the template imports the same GLB. Its node names (`steer`, `fold`, `wheel_f`,
  `wheel_r`, `stand`) are what a Godot script turns. The template's player already uses E for
  doors; E would become "interact with what you're looking at", with door or scooter, whichever
  is nearest the reticle.
- The Godot rideable script is a separate step, done after the web version is approved.

### 6. Carrying a folded scooter (added after step 5)

> **As built:**
>
> - **Pick up:** on foot by a folded scooter, the prompt says "E: pick up · F: unfold". E straps
>   it on your back.
> - **Carrying:**
>   - It's slung side-on like a guitar: its length up and tilted 15°, its side against the back,
>     a wheel over the shoulder.
>   - It rides on the upper spine bone (its turn from the idle pose), so it sways with the walk
>     and leans with a run.
>   - F while carrying says "Put it down first: E".
> - **Put down:** E sets it down 0.75 m in front of you, else to either side ("No room to put it
>   down here" if neither fits). It faces the way you do and unfolds onto its stand, ready to
>   ride: E rides it.
> - A carried scooter is left out of the collision index. Ending Walk Around puts it back where
>   it was placed, folded.
> - **Tested:** puppeteer (`sc6.mjs`): the prompts, pick up, the placed copy hidden, the pack on
>   the back at rest and running, F refused, put down in front (unfolded, stand down), ride it,
>   the map unchanged after stopping. Screenshots at rest, running and put down.

### Test phase settings (2026-12-14)

- **Spawn with a scooter:** Walk Around starts with a folded scooter on your back. It is not one
  of the map's: E puts it down, and it's gone when the walk ends. Turned off with
  `MB.walk.spawnScooter = false` (the tests do).
- **Twice as fast:** `BOOST = 2` in `js/ride.js` doubles top speed and acceleration (13.8 m/s,
  4 m/s²). The bars' reach shrinks with speed / BOOST, so turns keep their size at the same share
  of top speed: a 15 m circle at full speed, the lean at its 25° cap. The GLB's handling, and so
  the Godot export, keep the real numbers.
- Movement runs in steps of at most 10 cm so the faster scooter can't pass through thin walls.

## Order and size

| Step | What | Rough size |
| --- | --- | --- |
| 1 | Import tool: build, split into parts, simplify, bake, GLB with ride settings | the biggest step |
| 2 | Objects tool listing, parked look, paint, export fields | small |
| 3 | Riding: E on/off, bike model, collision, kerbs, chase camera, fold | medium |
| 4 | Rider stance with IK | medium |
| 5 | Export + Godot notes | small (Godot script later) |

Steps 1 and 2 are tested on their own before 3 starts. Step 3 can run with a stand-in stance (the
idle clip, hands not on the bars) so riding is tested before the IK lands.

## Open questions for the user

1. Steering on **A / D**, with the mouse only looking around? Or steer by the mouse (where you
   look is where you go, like walking)? Plan: A / D. It feels like a vehicle, and walking stays
   mouse-steered.
2. Should the spot where you leave a scooter be kept (saved to the map), or always go back on
   exit? Plan: go back, nothing saved, as Walk Around does for the walker.
3. Can you fall off (a hard crash, a kerb taken too fast)? Plan: not now; a stop and a camera
   bump.
