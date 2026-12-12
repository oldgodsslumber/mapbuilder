# Person Builder

> **Superseded in part (2026-12-12).** People are now built on the Quaternius Universal Base
> Characters, in underwear, with Muscle and Breasts sliders; the old clothes pieces and the
> cross-fitting (`tools/person_fit.py`, removed) are gone. Read `PERSON_BASE_BODY_PLAN.md` first.
> The document model, the designer, placing and the glb export described here still apply.

Make people for the map the way the Vehicle Designer makes vehicles. You pick a body (man or
woman), a height and a skin colour, then a piece for each slot (hair, facial hair, top, bottom,
shoes) and the colours each piece is painted in. Designs are saved with the map, placed with the
Objects tool, drawn in the 3D view, and exported as rigged glTF models for an engine or another
app.

**Status (2026-12-12): the base is built and tested; animation clips added for Walk Around
(see `WALK_AROUND_PLAN.md`: `js/person-clips.js`, and the glb export carries every clip).** Everything here works, with one standing
pose. Still to come: animation, more pieces, and filling the map with people automatically.

## Files

| File | What it is |
|---|---|
| `tools/person_kit.py` | Blender script: source FBX files → `js/person-kit.js` |
| `js/person-kit.js` | GENERATED. The kit: skeletons, pieces, weights, standing pose (~300 KB) |
| `js/person-designs.js` | `MB.personDesigns`: posing, design records, map drawing, rigged glTF |
| `js/person-designer.js` | `MB.personDesigner`: the window (top bar **Person Builder**) |

Hooks into the rest of the app:
- `doc.js`: `personDesigns` list, empty in older maps;
- `objects.js`: people listed first, **Person Builder…** chip, **Edit this person…**;
- `view3d.js`: `rebuildObjects` draws people; `vehiclePreview` accepts a fill function and
  `opts`;
- `export.js`: `world.personDesigns`, `resolved.person`, `people/<id>.glb`.

## Source models

The source models are Quaternius low-poly people (CC0); see `CREDITS.md`.

- **Men:** `Downloads\man pack`: Male_Casual, Male_LongSleeve, Male_Suit and Male_Shirt.
  - They share one base mesh, one 42-bone skeleton (`HumanArmature`) and 11 clips.
  - Each model is a single mesh. The shoes are painted with the "Eyes" material, so the kit
    sorts faces by body region as well as by material.
- **Woman:** `Downloads\Formal.fbx`, from a different pack with a different skeleton:
  `CharacterArmature`, 79 bones with full fingers, and 24 clips.
  - She comes as separate Head, Body, Legs and Feet meshes, which decide her slots.
  - She has about 6,100 triangles; her updo alone is about 2,100.
- **Rest poses:** both are T-poses. The standing pose is frame 1 of `Man_Idle` and of
  `Idle_Neutral`. The woman's plain `Idle` starts mid-stride.

To rebuild the kit:

```
blender -b --factory-startup -P tools/person_kit.py -- --man "<man pack dir>" --woman "<Formal.fbx>"
```

The script checks its own skinning of the standing pose against Blender's (5 mm worst for the
man, 2 mm for the woman, from keeping the four strongest bones). Then bump `?v=`.

## How it works

- **Two frames, man and woman.** Each frame has its own skeleton. A Man ↔ Woman slider is not
  possible, because the two packs share no topology.
- **Clothes are fitted across too (2026-12-12).** `tools/person_fit.py` refits every top,
  bottom and shoe onto the other frame (see "Clothes fitted across" below). The builder marks
  them "(fitted)", and Random picks one about a third of the time per slot.
- **Hair and facial hair are fitted across.** They hang off the head bone only, so the kit also
  fits each one onto the other frame's head, box to box in head space. The builder marks these
  "(fitted)".
- **Slot cutting for the men.**
  - Material decides the garment slot.
  - Bare skin goes with the garment that decides it: forearms go with the top, shins with the
    bottom.
  - Head and hands go to `body`.
  - The ankle ring is socks on one model and trouser cuff on another, so it always goes to
    `shoes` (as socks). Any bottom then meets any shoe without a gap.
- **Overlapping faces.** When two worn pieces have a face in exactly the same place (a cuff
  over the wrist, jeans over the sock ring), only the outer one is drawn. The order is top >
  bottom > shoes > hair > facialHair > body. This happens at build time in `PD.build` and
  `PD.riggedGlb`.
- **Posing.** `PD.build` poses the pieces on the CPU with the skin weights and emits
  flat-coloured triangles into the same sink as the vehicles. People cost no extra draw calls.

### Pieces today

| Slot | Man | Woman |
|---|---|---|
| Hair | short crop, swept back, spiky, bald, Friar Tuck (+ updo, fitted) | updo with ponytail (+ the 3 men's, fitted) |
| Facial hair | full beard | (beard, fitted) |
| Top | T-shirt, sweater, suit jacket with shirt and tie, raglan tee (+ dress top, fitted) | sleeveless dress top (+ the 4 men's, fitted) |
| Bottom | shorts, jeans, suit trousers, slim trousers (+ skirt, fitted) | flared skirt (+ the 4 men's, fitted) |
| Shoes | shoes and socks, ankle boots (+ flats, fitted) | flats (+ shoes, ankle boots, fitted) |

"Trainers" (Male_Shirt) turned out to be the same shoe as the casual one. The difference was
34 shoe faces painted with the eye material and weighted to the shin, which had landed in the
man's body as eyes. Since 2026-12-12 they go to the shoes, and the identical piece is kept once.
Designs that still name `trainers` fall back to the shoes.

All four men's models wear that same shoe, so the pack has one men's shoe. **Ankle boots** are made
by the kit script: the shoe, plus a shaft cut from the casual jeans' lower leg at 16 cm, pushed out
5 mm and painted as shoe. The shaft covers the ankle ring too, so it shows over any trousers
(tucked in) or bare shins.

**Bald styles (2026-12-12).** The man's head is open under his hair, so the kit script builds a
scalp: a dome of skin filling the hole, rings pushed onto an ellipsoid fitted to the hole and the
hair's top. **Bald** is the scalp; **Friar Tuck** is the scalp plus the short crop's faces less than
38° up the skull and more than 60° round from the front (a horseshoe over the ears and round the
back). Neither is fitted onto the woman, whose head is whole. Random gives a man one of them about
15% of the time.

**Clothes fitted across (2026-12-12).** `tools/person_fit.py`, run in place by the kit script:
1. *Skin distance.* Each vertex is placed against every bone it follows (how far along, which
   way round, how far off the source body's surface by a ray from the bone's axis) and rebuilt at
   the same place on the partner bone, the same distance off the target body; blended by the skin
   weights. Where a ray finds nothing (no legs under her skirt) the bone's median size ratio is
   used, and the ray-measured part is smoothed over the mesh. Shoes go foot box to foot box, the
   leg above tapering to the target's ankle.
2. *Weights* are renamed onto the partner bones (the man's Torso becomes her Torso or Chest).
3. *Seams.* At each seam ring the piece meets (neck, wrists, waist, ankles of the target's body
   model), whatever reaches past the ring is cut off, the opening is moved onto the ring (fading
   into the garment) and stitched to the ring's own vertices, so nothing tears in motion. Bare legs
   end at the ankle ring; trousers come down over the shoes. Men's tops on the woman keep their
   hip length over the trousers; her trousers' waistband comes up to her bodice's hem.
4. *Clipping.* Each fitted piece is pushed 5 mm clear of the pieces worn under or over it.

Checks (2026-12-12): no new open edges beyond the target's own (trouser hems over shoes are open,
as on the boots); no seam tears in walk, run, sit or jump (at most 4 edges over 1 mm); no
cross-colour overlaps except zero-width stitch strips; close-ups on magenta show no holes.

**Trouser waists (2026-12-12).** The suit's trousers came with a flared skirt round the hips, made
to sit inside the jacket's tails. Under any other top it stuck out below the hem and poked through
the sweater, which looked like tearing in the preview. The kit script now drops any face of a man's
bottom that sits above the hips (0.85 m) and isn't in the casual jeans. The waistband under it was
the jeans' own, so every bottom meets every top with no open seam. (The suit jacket's hem and
collar are open edges by design; nothing shows through them.)

The woman's wardrobe is thin because the source has one outfit. More women's clothes means
more source models, or porting the men's garments in Blender; see Next.

### Design record (`world.personDesigns[]`)

```
{ id, name,
  body:   { frame: 'man' | 'woman', height: 1.76 },        // top of the head, metres
  parts:  { hair, facialHair | null, top, bottom, shoes }, // kit piece ids
  colors: { skin, hair, top, top2, detail, bottom, socks, shoes },
  pose:   'stand' }
```

- **Colour roles:**
  - `skin`, `hair` (`hair2` is drawn a shade lighter), `top`, `top2` (a second panel or a
    shirt), `detail` (a tie or belt), `bottom`, `socks` and `shoes`;
  - `eyes` is fixed.
- **Missing pieces:** a piece id the frame lacks falls back to its first piece in that slot.

### For the separate app (or an engine)

Two ways in:

1. **Exported package.**
   - `world.json > personDesigns` holds the records, each with a `model` path.
   - `world.json > objects[]`: placed people have
     `resolved.person = {design, pose, facingDeg}` and `resolved.model = 'people/<id>.glb'`.
   - **`people/<id>.glb`** contains:
     - the skeleton, with joint nodes as TRS;
     - skin weights;
     - one primitive and one material per colour role, each material named after its role, so
       the app can recolour by material name;
     - a one-frame **Stand** animation;
     - the design in `extras`.
   - The bind pose is the T-pose, and height is a scale on the root node. It loads in Blender
     with the skeleton, an armature modifier and the Stand action.
2. **A `.mappy` file plus the kit.**
   - The map file carries `personDesigns`.
   - Load `js/person-kit.js` and `js/person-designs.js`; they need nothing else from the
     editor.
   - `PD.build(design)` gives posed triangles, `PD.palette(design)` the colours, and
     `PD.riggedGlb(design)` the model. `PD.skinMatrices(frame, pose)` and the kit's bone list
     are there for an animation system.

## Tested (2026-12-12)

- **Node:** every combination of pieces for both frames (264) builds finite, feet on the
  ground, 1.6–1.9 m tall. The default man matches the source casual model's 1,854 triangles
  exactly, so the overlap rule removes only true duplicates.
- **Blender:** the exported glb loads with its skeleton and the Stand clip; the bind and stand
  boxes are as expected.
- **Browser (puppeteer, `pb1.mjs`, 25 checks):**
  - the picker, the arrows wrapping, the facial hair dropdown, a named colour;
  - the height slider (live while dragging, saved on release), undo;
  - switching to the woman (her clothes, hair carried across, the fitted note);
  - Random with a kept slot;
  - placing two people, the 3D map, the export package (designs, resolved copies, two rigged
    glbs with skin and the Stand clip);
  - a reload round trip, and no console errors.

## Next

- **Animation:**
  - the kit gains clips (sampled local TRS per bone);
  - glTF export adds them as animations;
  - a `pose` choice on placed copies (walk, sit, wave...);
  - live animation in the 3D view if wanted (GPU skinning, per-person meshes).
- **More pieces:**
  - port the men's tops and bottoms onto the woman, and dresses and long hair onto the men,
    in Blender (surface transfer onto the other frame's body);
  - or add more Quaternius models as sources: the script takes any FBX with the same
    skeleton.
- **Crowds:** fill streets, shops and parks with random people per regional pack. This comes
  after the separate app.
