# Walk Around

Walk the map as one of its people, in first or third person. In the 3D view you press
**Walk around**, you get a random person, a reticle shows where you will land, and a click puts
you there. WASD walks, Shift runs, the mouse looks, **V** swaps between first and third person,
and **Esc** takes you back to the orbit camera where you left it.

**Status (2026-12-12): built, all five phases.** Builds on the Person Builder
(`PERSON_BUILDER_PLAN.md`); read that first.

## As built

| File | What it is |
|---|---|
| `tools/person_clips.py` | Blender script: source FBX clips → `js/person-clips.js` (run after `person_kit.py`) |
| `js/person-clips.js` | GENERATED. 14 clips per frame (~230 KB), loaded on demand by `PD.loadClips()` |
| `js/person-designs.js` | `PD.clipNames / clipInfo / samplePose / blendPose / poseMatrices / eyeLocal / live`; `PD.riggedGlb` writes every clip as a glTF animation |
| `js/walk.js` | `MB.walk`: placing, walking, collision index, cameras, HUD |
| `js/view3d.js` | hooks: `V3.walkHost()`, `applyCamera` / `frame` / input / `refreshHud` / `setMode` defer to `MB.walk` |

```
blender -b --factory-startup -P tools/person_clips.py -- --man "<man pack>/Man/Male_Casual.fbx" --woman "<Formal.fbx>"
```

- **Clips:** idle, walk, run, jump, runJump, sit, standUp, clap, runBack, runLeft, runRight,
  wave and interact, for both frames.
  - The woman borrows jump, runJump, sit, standUp and clap from the man. The man borrows
    runBack, runLeft, runRight, wave and interact from her.
  - Every frame of a borrowed clip is moved up or down so its lowest foot sits as far off the
    ground as the source's. Without that, the copied knee angles sank her feet up to 35 cm.
  - Roll was dropped: copied across it put the man 66 cm into the ground, and walking doesn't
    need it.
- **Measured speeds** at the kit height:
  - man: walk 1.58 m/s, run 5.09 m/s;
  - woman: walk 1.00 m/s, run 2.17 m/s.

  The clip rate bends (0.6–1.45×) toward the wanted 1.45 m/s walk and 4.2 m/s run. The ground
  speed then follows the clip, so feet never skate. The woman runs about 3 m/s.
- **Collision is against the drawn triangles**, not per-type data:
  - the groups are building chunks (detailed mesh), furniture, fences, roads and rail;
  - they are indexed in a 4 m grid within 150 m of the walker, rebuilt after 75 m or when the
    meshes change;
  - walls are found by slicing the triangles at +0.55 / 1.1 / 1.6 m;
  - you can stand on triangle tops that face up enough and are no higher than you can step;
  - trees come from the tree data, as circles.
- **Ground** = the terrain mesh height, decks, and the triangle tops above, so sidewalks,
  porches, docks and bridges all work. Under a bridge the deck is too high to step onto, so you
  walk under it. This fixed the "Known edges" bridge note below.
- **Third person, right button held:** the body faces the camera, and the back and side clips
  play.
- **First person:** the body is hidden, and the eye rides on the head bone (`PD.eyeLocal`).

## What exists today, and what doesn't

- **People:** `MB.personDesigns` (`js/person-designs.js`) builds any design as posed triangles on
  the CPU (`PD.build(pd, pose)`), and `PD.fresh` / `PD.randomize` already make random people.
- **Animation: in the source files only.** The kit (`js/person-kit.js`) holds one standing pose
  per frame. The clips are still in the source FBX files, and the walk needs them pulled out:

  | | Man (`HumanArmature`, 42 bones) | Woman (`CharacterArmature`, 79 bones) |
  |---|---|---|
  | Idle | `Man_Idle` (101 frames) | `Idle_Neutral` (51) |
  | Walk | `Man_Walk` (26) | `Walk` (41) |
  | Run | `Man_Run` (22) | `Run` (25), also `Run_Back`, `Run_Left`, `Run_Right` |
  | Jump | `Man_Jump` (26), `Man_RunningJump` (31) | **none** (`Roll` (41) is the nearest) |
  | Extras | Clapping, Sitting, Standing, Death, Punch, SwordSlash | Wave, Interact, Death, HitRecieve, Kick/Punch, gun and sword clips |

- **The 3D camera** (`js/view3d.js`): an orbit camera and a fly camera, sharing `cam`, `moveKeys`,
  `applyCamera` and the `frame()` loop. The HUD is the chip bar built in `refreshHud()`.
- **Standing on things:** `objectStander()` in view3d.js already gives the height at a point:
  ground, painted surfaces, decks, roadway, and sidewalks with their curbs. The walker uses the
  same rule, so feet land where placed people and cars already stand.

## How it works for the user

1. **Walk around** chip in the 3D HUD (next to Orbit / Fly). It switches the 3D view to full
   screen if it is in split mode.
2. **Placing:** the pointer becomes a reticle on the ground, with a ghost of your person standing
   on it, facing away from the camera. Orbit, pan and zoom still work, so you can go and find a
   spot. The reticle turns red where you can't stand: inside a building, in deep water, off the
   map. Click to drop in. Esc cancels.
3. **Walking:**
   - **Third person** (the default): the camera sits behind and above the shoulder. The mouse
     turns it, and the wheel zooms in and out from 1.5 to 12 m. The camera pulls in when a wall
     gets between it and you. Your person turns to face the way they walk.
   - **First person:** the eye is at the head bone, so the view bobs with the walk. Your own
     body isn't drawn. Zooming all the way in also switches to first person.
   - **Keys:** WASD / arrows move, Shift runs, Space jumps, V swaps view, R gives you another
     random person on the same spot, Esc stops.
   - **Mouse (decided 2026-12-12): game-style mouse look.** Once you land, the mouse is
     captured (pointer lock, no button held) and moving it turns your view. WASD moves relative
     to where you look: W walks the way the camera faces. In third person the character turns
     to face the way they move, and in first person the body turns with the view. A click on
     the view captures the mouse again after it has been let go. The first Esc lets the mouse
     go, the second one stops walking.
4. **Leaving** puts the orbit camera back exactly where it was before you pressed Walk around.

The HUD while walking: **First person / Third person** chips, **Another person**,
**Keep this person** (adds the design to the map's people so you can edit or place them),
**Stop**, and a one-line key help.

Nothing is written to the map unless you press Keep this person. The walk leaves no undo steps.
The view choice, mouse speed and invert-Y live in localStorage `mb.walk`.

## Building it

### Phase 1: clips in the kit (`tools/person_kit.py`)

- **Clips to sample** for each frame, at 30 fps: idle, walk, run and jump. The man also gets sit
  and clap, the woman wave. Each clip gets a common name in the kit (`idle`, `walk`, `run`,
  `jump`...), with the source name kept beside it.
- **What is stored:** local TRS per bone per frame, the same space as `bind` / `stand`.
  Quantise rotations to int16 quaternions and translations to int16 in `posUnit`, base64 like
  the pieces. The hips keep their up/down bob, but the forward and sideways translation is
  stripped. If the clips are not already in place, they are made in-place here.
- **Speed for each moving clip:** measure how far a planted foot travels in one cycle and store
  it as `metresPerCycle` at the frame's height. The game then plays walk and run at the rate that
  matches your ground speed (scaled by design height), so feet don't skate. This matters
  because the two walks differ: 26 frames for the man, 41 for the woman.
- **Sharing clips across the two frames (retargeting).** The skeletons differ (man 42 bones,
  woman 79), but the body bones have the same names on both: Hips, Abdomen, Torso, Neck, Head,
  Shoulder / UpperArm / LowerArm / UpperLeg / LowerLeg / Foot .L/.R. Both rest poses are
  T-poses. So the script copies a clip across by bone name, as each bone's rotation relative
  to its rest pose:
  - the man's Palm maps to the woman's Wrist;
  - her Chest holds still, and the man's Torso carries the bend;
  - her finger bones keep the rest pose;
  - the hips' height is scaled by leg length.

  Clips that cross:
  - **woman ← man:** jump, running jump, sit, clap, stand-up;
  - **man ← woman:** wave, interact, roll, run back / left / right (proper backing up and
    sidestepping in third person).

  Each borrowed clip is checked for feet sinking below or floating above the ground (worst mm
  reported), and the kit marks it `borrowed: true`. If one looks wrong, drop it.
- **Output:** a separate generated file, **`js/person-clips.js`**. It is loaded only when
  walking starts (or by export), so the editor doesn't load it on every start.
- **Check:** compare our skinning against Blender's for a few frames of each clip, like the
  existing stand check. Also check that each looping clip's last frame matches its first.

### Phase 2: a live person (`js/person-designs.js`)

- **`PD.sample(frame, clip, t)`** → local matrices for each bone. It interpolates between frames
  (lerp for translation, slerp for rotation).
- **`PD.blend(a, b, w)`:** crossfades over about 0.2 s, so walk → run → idle doesn't pop.
- **`PD.live(design)`** → `{geometry, update(locals), headWorld()}`.
  - It builds the chosen pieces once, with the overlap rule from `PD.build`, into one dynamic
    `BufferGeometry` with vertex colours from `PD.palette`.
  - `update()` re-skins the positions and normals on the CPU every frame.
  - One person is 2–6k triangles, which is trivial per frame. It also reuses the existing
    4-bone skinning code, so no new loader or `SkinnedMesh` path is needed.
  - GPU skinning only matters later, for crowds.
- **Height** is a uniform scale, as in `PD.build`.

### Phase 3: walk mode in the 3D view (`js/walk.js`, hooks in `view3d.js`)

A new file keeps view3d.js from growing. view3d.js gets a small hook surface:

- `V3.walk = { state: 'off' | 'placing' | 'walking' }`.
- In `frame()`: when walking, `MB.walk.tick(dt)` replaces `moveKeys`. It sets the camera itself,
  through a `V3.setEye(pos, dir, near)` that bypasses the orbit pivot logic.
- `wantsKeys` also takes Space, V, R and Esc while walking.
- `pick()` and the drag handlers stand aside while walking. While placing, a click places instead
  of selecting a building.
- The live mesh goes into a `walker` group. It casts shadows (it needs normals, see the shadow
  note in the project memory).
- The near plane drops to 0.05 m in first person. Today it is 0.5 when the camera is close, which
  clips walls you stand next to.
- `refreshHud()` shows the walk chips while walking.

**The reticle:** a ray against the ground chunks, roads and surfaces (`groups.ground`, `roads`,
`furniture`). Where it hits, x/y goes through `objectStander()` for the height. The reticle ring
lies flat at that height and the ghost is `PD.live` at idle, drawn see-through.

**The random person:** `PD.fresh(random frame, random seed)` then `PD.randomize`, the same as the
builder's Random button. The person stays out of `world.personDesigns` until it is kept.

### Phase 4: moving and colliding (`js/walk.js`)

- **Kinematic controller**, not physics:
  - capsule radius 0.3 m;
  - walk 1.4 m/s, run 4.5 m/s;
  - turns toward the movement direction at about 10 rad/s;
  - gravity and a jump with about 0.5 m of lift.
- **Feet:** the height comes from the same rules as `objectStander()`, so roads, curbs, sidewalks,
  decks, docks and surfaces all work. Steps up of 0.45 m or less are climbed (curbs, porch steps).
  Anything higher blocks you. Walking off a higher edge drops you with gravity.
- **Blockers:** a grid hash, built when walking starts and rebuilt when the doc changes (`MB.bus`):
  - building walls, from each building's resolved footprint, as segments;
  - fences, as segments;
  - tree trunks, as circles (`Tr.within`);
  - placed vehicles and props, as boxes from their asset size;
  - water deeper than 0.8 m, which blocks for now (no swimming);
  - the edge of the terrain (`Tn.extent()`).

  Collision pushes the capsule out of segments, then slides along them, so you glide along walls
  instead of sticking.
- **Third-person camera:** a spring arm from the head with a ray to the camera, against building
  meshes and ground. It is shortened to the first hit minus 0.2 m and eased back out.
- **Animation choice:** idle under 0.1 m/s, walk, then run. Clip rate = ground speed ÷
  `metresPerCycle`. Jump plays `jump` (the woman's copy is borrowed from the man). Moving
  backwards or sideways in third person plays `runBack` / `runLeft` / `runRight` (the man's copies
  are borrowed from the woman), at walking pace when Shift isn't held.

### Phase 5: export and tests

- **glTF export:** `PD.riggedGlb` adds the clips as glTF animations (Idle, Walk, Run, Jump...).
  The separate app gets moving people for free; this was already "Next" in the Person Builder plan.
- **Node:** every clip on both frames samples finite. Feet are on the ground through idle, and
  the walk cycle loops cleanly.
- **Puppeteer:** open 3D → Walk around → click the ground → hold W for 2 s.
  - It has moved, and the feet are at `objectStander` height.
  - Walking into a building stops at the wall.
  - V swaps view; R changes the person and keeps the spot.
  - Esc puts the orbit camera back to its saved values.
  - No console errors.
- Bump `?v=` on every script tag, and add `person-clips.js` and `walk.js` to index.html.

## Known edges

- **Bridges and overpasses:** solved. The walker's ground ignores tops higher than one step
  (see As built), so you walk under a deck.
- **Inside buildings:** walkable for the walk-in trades (2026-12-19): diners, cafes, konbini, banks,
  bars, izakaya, restaurants of every kind, cleaners and laundromats. The room is built as you walk
  up (js/interiors-live.js), front and back doors open with E, and the back door leads outside.
  Every other building is still solid with its rooms painted (INTERIORS_PLAN.md "Next").
- **Far LOD:** at eye height, `buildingLod` uses `cp.y`, so close buildings stay detailed. Check
  that the 2 km fog and the shadow cascade still look right at 1.7 m.
- **Placed people stay frozen.** Animating them (idle, wave) is the crowd work, which comes after.

## Decisions

- **Mouse:** game-style mouse look with pointer lock (decided 2026-12-12; see How it works).
- **Random person:** always new; Another person rerolls (decided 2026-12-12).
- **The woman's jump:** borrow the man's jump by retargeting (Phase 1); fall back to a
  procedural hop if it looks wrong.

## Open question (default in brackets)

- **Collide with trees and fences in the first version,** or buildings and water only?
  [all of them; they share the same segment and circle code]
