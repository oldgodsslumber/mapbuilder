# Person Builder: base bodies, sliders, clothes as layers

> **2026-12-14: the base body is now MakeHuman (CC0), not Quaternius.** The user found the
> MakeHuman body from kblood/CharacterCreator "much, much better" and chose it as the base. As
> built (step 1: body, sliders, animations; step 2, same day: clothes and hair, from the same
> project's CC0 garment and hair GLBs, which are already fitted to this body and skinned to the
> same skeleton):
>
> - Run `node tools/person_mh.mjs --src "<CharacterCreator>/output"` (needs Python + Pillow for the
>   skin texture). It writes `js/person-kit.js` (kit format 3), `js/person-clips.js` and
>   `assets/people/*`. It reads only that project's generated CC0 files, none of its GPL code.
> - One body, two frames: man = gender_male 1, woman = gender_female 1 with the breasts at
>   their default. Each frame's skeleton is moved to follow its morphs (`base_body.joints.json`).
>   The body file ships with every morph weight at 1: zero them before using it anywhere else.
> - Sliders: weight, muscle, breasts (woman), as morph offsets with the frame's correctives baked
>   in, plus the weight x muscle cross-corrective. MakeHuman's extremes are mild, so weight goes 2.5x
>   and muscle 1.5x as far; the cross-corrective is NOT boosted (boosted, heavy + muscular
>   turned into a monster).
> - Look: the designer and Walk Around draw a textured, smooth-shaded mesh (`PD.textured`: the skin
>   texture times skin colour / the texture's mean, eye textures, alpha-tested eyebrows and lashes).
>   The map still draws flat colours (lod 1, ~4,000 triangles; lod 2, ~1,200), with a per-triangle
>   rgb `tint` baked from the skin texture. The rigged glTF export (`PD.riggedGlbTextured`, used by
>   the map export) is textured too: smooth normals, uvs, normal maps, alpha-masked hair, brows and
>   lashes, and each piece's colours baked into its image (glTF has one colour factor, at most 1,
>   per material, so colour / mean and the mask's second colour can't stay separate).
>   `PD.riggedGlb` is still the flat version (no browser needed).
> - Clips: `tools/ual/clips.js` (the Quaternius clips, as `tools/person_clips.py` made them) on
>   `tools/ual/skeleton.json` are retargeted per frame: each bone's world turn from the mannequin's
>   T-pose, applied to the MakeHuman A-pose after lining the bones up (direction; hands and fingers
>   also by the palm), hips by the hip-height ratio; speeds scaled the same way.
> - Clothes and hair: 8 hairstyles, t-shirt, shirt, hoodie, jeans, shorts, skirt, dress, shoes,
>   boots, jacket and trench coat, per frame, with CharacterCreator's own fitting data (`_CCZONE`
>   vertex zones, layers, `hides`). A body triangle is skipped when a worn piece of a higher layer
>   hides a zone all three of its corners carry. A dress `occupies` the bottom slot; the jacket
>   `conflicts` with the hoodie and dress and comes off. Dress, skirt, braid and bob are `rare` on
>   the man (4% of random rolls). Each piece has a texture (`assets/people/cloth_*`, `hair_*`),
>   optional normal map and a mask for the second colour (trim, sole); boots have no mask (their
>   white shafts read as socks). Jackets use their own trim role, `outer2`.
> - No cloth simulation: dress, skirt and trench coat were made for it and are only skinned here.
>   Walking is fine; running and sitting flare them into a stiff cone, and a thigh can poke through
>   mid-stride.
> - Old saved people keep their sliders and colours; their Quaternius clothes and hair ids no longer
>   exist, so they get the frame's default hair and outfit.
>
> Everything below describes the earlier Quaternius build.

Status (2026-12-12): plan agreed; **step 1 (base bodies + sliders) built and tested**; step 2
(clothing list) is `CLOTHING_PLAN.md`. Replaces the
"fit Quaternius outfits across frames" approach (shelved on branch `shelve/more-characters`):
cutting whole outfits apart and refitting them to another body gave disconnected heads,
distorted bodies and seams that never closed, and every new outfit needed hand fixes.

## The idea

Start from a complete body in underwear, the same way games do, and put everything else on top:

1. **Base bodies.** Quaternius' *Universal Base Characters* (CC0): a man (12.6k triangles) and a
   woman (12.8k), already in underwear, both on the 65-bone skeleton of the *Universal Animation
   Library* (CC0, 43 clips) — the same bone names, so the clips play on both with no retargeting.
   One rig, two meshes.
2. **Sliders** are morph shapes baked by the build tool, added to the bind-pose vertices before
   skinning: muscle (slim to muscular), breasts (smaller to larger, woman), height (a scale, as
   now). More (weight, shoulders, hips) can be added the same way later.
3. **Clothes are layers fitted to the base body**, never to each other. Each piece:
   - is made on (or fitted once, automatically, to) each base body;
   - lists the body regions it covers, and the app **hides those body triangles** when it is
     worn: no skin poking through, and fewer triangles;
   - follows the sliders: every clothing vertex is tied to the body surface under it, so the same
     morph moves it (a muscular arm stretches the sleeve);
   - is recoloured by colour roles (top, top2, trim...), like today.
4. **Levels of detail.** The build tool makes reduced copies of every body and piece: full
   (designer, close up), about 3,000 triangles (the map), about 800 (far off and crowds).

## Look and colour

The app draws people with flat colours per triangle, not textures. The base bodies' painted
texture is used once, at build time, to sort triangles into roles (skin, underwear, eyes, lips) and
to bake its shading (muscle lines, creases) into a per-triangle brightness, so the skin colour
stays one colour the user picks and the body keeps most of its definition.

## Steps

1. **Base bodies + sliders** (now). New kit (`tools/person_kit.py`) from the two bodies: roles,
   baked shading, morphs, LODs, the 6 hairstyles + beard + eyebrows. New clips
   (`tools/person_clips.py`) from the Universal Animation Library. The designer gets the sliders.
   Clothes slots are empty until step 3; saved people show in underwear until then.

   As built: run
   `blender -b --factory-startup -P tools/person_kit.py -- --bodies "<Universal Base Characters zip>" --anims "<Universal Animation Library zip>"`
   and `blender -b --factory-startup -P tools/person_clips.py -- --anims "<Universal Animation Library zip>"`.
   Shared helpers (import, retarget, ground) are in `tools/person_rig.py`. Notes:
   - Underwear is found from the paint (flat dark grey vs saturated tan, below the neck). The mesh
     is **cut along the painted border** first, so the edge is clean instead of saw-toothed; the
     border's vertices are held back when decimating, so the LODs stay clean too.
   - Muscle is a per-bone-region push along the normal; breasts a smooth bump at the chest tips.
     Both are int16 offsets per vertex, interpolated onto the LODs.
   - Hair: side parted (man; fitted to the woman too), long and two buns (woman; fitted to the
     man), buzz cut (each), beard (man), or none (bald). Each body's first native hair is its default.
   - Clips: 18, from the library's T-pose clips (strafe runs are the jog turned ±90°, the jump is
     start + loop + land). The kit is about 1.9 MB, the clips 0.85 MB.
2. **Clothing list and plan** (next): the basic garment types (t-shirt, tank top, collared shirt,
   hoodie, jeans, shorts, boots...), what can be reused, how each is made. Discussed before any
   building.
3. **Clothes**: built per the plan in step 2.

## Map: not drawing what can't be seen

Separate from the people work, and it doesn't wait on it. Already in the 3D view: buildings and
trees grouped into chunks, chunks off screen skipped, two detail levels (full within 450 m, a plain
copy beyond), instanced trees. To add:

- **Occlusion culling**: skip chunks / buildings / people hidden behind other buildings (the
  graphics card answers "would any of this be visible?" per chunk). The big win at street level
  in Walk Around and in dense towns.
- **A middle detail level** for buildings, and the three people levels above, chosen by distance.
- **Interiors** (if buildings get them): drawn only when you're in or next to that building.
