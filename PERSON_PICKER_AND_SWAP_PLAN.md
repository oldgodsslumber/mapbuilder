# Person Builder: colour picker and swapping pieces between the man and woman

Status (2026-12-12): **part 1, the colour picker, is built** (js/colour-picker.js; the browser's
dialog and the named-colour dropdowns are gone; skin uses it too). "Recolour everyone" is held for
later, as planned. **Part 2, swapping, is built** (steps 1-3: shoes both ways, men's clothes on
the woman, hers on the man; the hair refit, step 4, is not). How it works and how it's checked:
PERSON_BUILDER_PLAN.md, "Clothes fitted across". Decisions taken: fitted clothes come up in Random
about a third of the time per slot; they keep the "(fitted)" label; the browser's own colour dialog
goes when the picker is built.

---

## 1. A colour picker for clothes and hair

### What's there now

Each colour role (hair, top, second colour, detail, bottom, shoes, socks) has two controls side by side:

- a wide bar that opens the browser's own colour dialog (`<input type="color">`);
- a dropdown of named colours (20 cloth colours, 10 hair colours).

Problems:

- The browser dialog looks different on every system, covers the preview, and adds one undo step for every drag.
- The dropdown hides the colours: you read names instead of seeing swatches.
- There's no quick way to match a colour another person on the map already wears, such as a uniform.

### What to build

A shared picker, `MB.colourPicker`, in a new `js/colour-picker.js`. Clicking a role's colour chip opens it as a small popover beside the chip, not over the preview.

| Part | What it does |
|---|---|
| Swatch grid | The role's named colours as clickable squares, with names on hover. **Hair** gets its own grid: natural shades (black to platinum, grey, white), then a "dyed" row (blue, pink, green, purple, red). **Clothes** use the 20 cloth colours. |
| On this map | Colours other people on the map already use for that kind of role, so outfits can match. |
| Recent | The last 8 colours you picked, kept in the browser between visits. |
| Custom | A saturation/brightness square, a hue strip and a hex field, all drawn by us rather than the browser. |
| Eyedropper | Where the browser supports it (Chrome, Edge), pick a colour from anywhere on screen, including the preview. |

How it behaves:

- **Live preview:** the person recolours as you drag. One undo step is recorded when you let go or close the popover. Esc puts the colour back.
- **Compact rows:** each role shrinks to a small chip plus its colour name ("Charcoal", or the hex for a custom colour). The rows get shorter, and the builder fits without scrolling on a laptop.
- **Hair:** the lighter second hair shade stays automatic. Facial hair still follows the hair colour.
- **Keyboard:** arrow keys move through the swatches, Enter picks, Esc cancels.
- **Reuse:** the Vehicle Designer's paint colours can switch to the same picker later. That's not part of this job.

### Steps

1. Build `js/colour-picker.js` and its CSS, then swap it in for `colourPick()` in `person-designer.js`.
2. Add the hair palette, including the dyed row. Random colours keep using the natural shades, with dyed hair only rarely.
3. Add the On this map and Recent rows.
4. Tests:
   - picking a colour, dragging, Esc;
   - one undo step per pick;
   - the keyboard;
   - no focus stealing while typing in the hex field.

About a day's work.

### For you to decide

- **Native dialog:** remove the browser's colour dialog entirely (my recommendation), or keep a "System picker…" button for people who like it?
- **Recolour everyone:** should the picker also offer "change this colour on everyone on the map who wears it"? That's useful for uniforms, but I'd hold it for later.

---

## 2. Swapping pieces between the man and woman

### What's there now

- **Hair and beards already swap.** They only follow the head, so the kit script fits each one onto the other head by matching the heads' bounding boxes. The builder marks them "(fitted)".
- **Clothes and shoes don't swap.** The two bodies come from different packs, with different skeletons, proportions and meshes:
  - the man has 4 tops, 4 bottoms and 2 shoes;
  - the woman has 1 of each.

  Swapping would roughly give her 5 tops, 5 bottoms and 3 shoes, and give him the dress top, the skirt and the flats.

### The approach: refit offline, in the kit script

Fitting happens once, in `tools/person_kit.py`, the same way hair is fitted today. At runtime a fitted garment is just another piece, so the builder and exports need no new code.

**Step A: match the two skeletons.**
- `tools/person_clips.py` already maps bones between the two bodies, for borrowing animations. The fitting reuses that map.
- Both bodies are in the same T-pose at rest, so a bone on one lines up with its partner on the other.

**Step B: move each garment vertex by its distance from the skin.** For each vertex of a source garment:
1. Find the bone it mostly follows.
2. Describe the vertex relative to that bone:
   - how far along the bone it is (0 to 1);
   - which direction it points out from the bone;
   - how far it sits outside the skin in that direction, found by a ray from the bone to the source body.
3. Rebuild it on the target body:
   - same position along the partner bone;
   - same direction;
   - the target's skin distance there plus the same offset.

So a T-shirt that sat 4 mm off his chest sits 4 mm off hers, and follows her shoulders, bust and waist. Bare skin that travels with a garment (forearms with a T-shirt, shins with shorts) is reshaped the same way and takes the target's skin colour.

**Step C: skin weights.**
- Each fitted vertex takes its skin weights from the nearest point on the target body, so it bends with her body, not his.
- This matters most at the shoulders and hips, where the skeletons differ most.

**Step D: close the seams.**
- A fitted garment's openings (neck, wrists, waist, ankles) won't land exactly on the target's.
- Openings within 1.5 cm of a target seam get snapped onto it and welded, and the vertices next to them are eased to follow.
- This is the same "every top meets every bottom" rule the men's pieces follow now. The suit-trouser fix earlier today made it hold for all of them.

**Step E: push out anything that clips.**
- Any target skin that pokes through a fitted garment pushes that garment outward by 3 mm.
- The check is run in the standing pose and in a few walk and run frames.

**Shoes:**
- Shoes are fitted by matching the feet's bounding boxes, the same method hair uses on the head.
- The ankle ring then snaps to the target's trouser cuff.
- This is quick and reliable, so it goes first.

**Hair:**
- Later, hair can use the skin-distance method from Step B too.
- That would close the small gaps the fitted styles leave round the hairline today.

### Order of work

1. **Shoes both ways:** the woman gets men's shoes and boots, the man gets flats. Small.
2. **Men's clothes onto the woman:** 4 tops and 4 bottoms. This is the biggest win, because her wardrobe is one outfit.
3. **The woman's clothes onto the man:** the dress top and the skirt.
4. **Hair refit:** move hair to the skin-distance method.

### How it gets checked

All of these run automatically, the same checks used today:

- **Open seams:** no fitted combination may have more open edges than the native pieces have (`seams.js`).
- **Overlapping faces:** no new overlapping faces between pieces (`zfight.js`).
- **Close-ups:** renders on a magenta background at the head, neck, waist, wrists and ankles (`pb8.mjs`). Any hole shows as magenta.
- **In motion:** the walk and run clips are played on every fitted combination, counting skin that pokes through the clothes.

### For you to decide

- **In Random:** should fitted pieces come up when you press Random? Fitted hair does about a third of the time. I'd do the same for clothes, so the woman isn't stuck in one outfit.
- **Mark as fitted:** should the man in a skirt or dress top be marked "(fitted)", like the hair? I'd keep the label, so you know where a piece came from.

### Risks

- **Loose garments:** the suit jacket's tails and the flared skirt hang away from the body, so skin distance means less there. Their hems may need easing by hand in the script.
- **Busts:** the woman's bust under a man's T-shirt will look boxy. That's acceptable at this level of detail, but worth a look.
- **Fit tuning:** each new garment pair may need one round of adjusting the snap distance or push-out amount.
