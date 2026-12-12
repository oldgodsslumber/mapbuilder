# Clothing plan (step 2 of PERSON_BASE_BODY_PLAN.md)

Status (2026-12-12): **first batch built**: t-shirt, long-sleeve tee, tank top, shorts, jeans,
sneakers. All are way A shells; sneakers are a convex hull of each foot (no toes) with a flat sole.
Second batch: sweatshirt, hoodie (hood roll, drawstrings, kangaroo pocket), collared shirt and polo
(collar + button strip), sweatpants (cuffed), skirt (A-line, way C), crew / ankle / knee socks (new
slot), ankle boots (hull up the shin).
Third batch: outerwear in a new optional `outer` slot (zip jacket, denim jacket, blazer, puffer,
long coat, vest, high-vis vest), V-neck, crop top, sweater, blouse, dress, coveralls, athletic and
cargo shorts, chinos, leggings / yoga pants, tall boots, dress shoes, fitted tee. Skirt, dress,
blouse and crop top are women-only for now (`frames`), so men never roll them.

Layers hide each other the way clothes hide skin: every garment triangle records the body
triangle under it (`over`), and when a garment of a higher layer (outer > top > shoes > bottom >
socks) hides that body triangle, the lower triangle isn't drawn. So a jacket hides the shirt
under it instead of the shirt's bumps showing through.

Fit is a style: loose garments are smoothed hard so they hang (jackets 24–36 passes, sweats
22–26, shirts and trousers 10–18). Fitted styles keep the body's shape on purpose and are listed
by name: tank top, fitted tee, crop top, dress, leggings / yoga pants (1–4 passes).

Parts made from scratch (collar, hood, strings, skirt) are generated in kit space from the garment's
own neckline (`neck_ring`) or the body's cross-sections, skinned from the body under them
(`add_part`) or by given weights (the skirt: pelvis at the waist, thighs at the hem), and joined
into the shell. Raised panels (pocket, button strip) are cut and lifted (`panels`). A top's
`coverAbove` hides the bottoms above its hem, so trousers never poke through a shirt.

Known: running, the knee can poke through the front of a skirt (hem weights split between the
thighs at the centre). The kit is 8.1 MB; it should load on demand or split soon.

Shell recipe details learnt on the first batch:
- Smoothing (with hems pinned) takes the muscle and knee detail out of the cloth; tops keep 15% of
  the skin's baked shading.
- Bone weights are averaged with the neighbours' (4 passes): shells copying the skin's sharp
  shoulder weights crease when the arms come down.
- Layers by offset: bottoms 4 mm at the waist, tops 11 mm, so a top hangs over the waistband.
- Bottoms rise to cover the underwear's highest point (bikini sides), not just the front.
- Coarse copies (lod 1, 2) hide every body triangle under them and are pushed out 3 / 6 mm.
- Seen through a scooped neckline, the inside of the back collar is drawn dark. That's correct.

As built (tank top), all in `tools/person_kit.py`:
- `GARMENTS` lists each shell: id, name, slot, and a function returning its region from the body's
  landmarks (`body_marks`: neck, waistband, shoulder joint, bra top). A region is a list of
  smooth fields; `make_shell` copies the body, welds its texture seams, cuts along each field's
  zero line (so hems are clean), keeps the inside and pushes it out 5 mm.
- The garment carries `hide`, one bit per body triangle at the same level of detail, for body
  triangles 1.5 cm or more inside it (`covered`). `PD.build`, `PD.live` and `PD.riggedGlb` skip them.
- Morphs come from the body under each vertex. On the woman the cloth bridges the bust
  (`bridge_bust`), and the breast slider's low end gets its own shape (`breasts_neg`), because one
  straight-line morph can't fit both ends there.
- Any slot can now be left empty ("None (underwear)"); people saved before keep what they had.

Every garment is made against the two base bodies, never against another garment, so it fits any
height and any slider setting. Wearing it hides the skin it covers, and it is recoloured by
colour roles, the way bodies and hair are today.

## Three ways a garment gets made

| Way | What it is | Fits the sliders because… | Good for |
|---|---|---|---|
| **A. Shell** | The body's own triangles in the covered regions, copied and pushed out a few mm, with the hem cut on a line | it *is* the body surface, so the muscle and breast morphs move it exactly | anything snug: tank tops, tees, leggings, jeans, socks |
| **B. Shell + parts** | A shell plus small modelled bits pinned to it: collar, cuffs, waistband, hood, pocket, buttons, laces | the parts ride on the shell point they're pinned to | collared shirts, polos, hoodies, cargo shorts |
| **C. Modelled piece** | A loose shape modelled once per base body; each vertex tied to the body point under it | each vertex moves with the body point it's tied to | things that hang away from the body: skirts, dresses, coats, shoes, hats |

A and B carry little risk: they can't come apart from the body. C is the kind of work that broke
before, but here it's fitted once to one known body, automatically, and checked in a render. It
is never cut apart and refitted to another frame by hand.

**Body regions** (painted once on each base body) are what garments list as covered: neck, chest,
belly, upper back, lower back, shoulder, upper arm, elbow, forearm, wrist, hand, hips, seat,
thigh, knee, shin, ankle, foot. Sleeve and leg lengths are hem lines measured along the bone
(for example, a tee's sleeve stops 45% down the upper arm).

**Layers**, from the skin out: underwear, socks, bottom, top, outerwear, shoes, hat. Each layer
sits a little further out than the one below it (about 3, 6 and 10 mm), so layers never flicker
through each other. A tucked top goes under the bottom's waistband; an untucked one goes over.

## The list

Roles: **main** is the garment colour; **2nd** is a second colour (a contrast panel, a lining);
**trim** is collars, cuffs, laces, buttons and stitching.

### Tops (slot: top)

| Garment | Covers | Way | Colours | Notes / reuse |
|---|---|---|---|---|
| Tank top | chest, belly, back | A | main, trim | narrow straps; a sports-bra cut for women |
| T-shirt | + shoulders, half upper arm | B | main, trim | crew neck rib as trim |
| V-neck tee | same | B | main, trim | neck hem cut lower |
| Long-sleeve tee | + full arms to the wrist | B | main, trim | ribbed cuffs |
| Crop top | chest, upper belly | A | main, trim | women's sets |
| Polo shirt | like a tee | B | main, trim | collar + 3-button placket |
| Collared shirt (button-up) | short or long sleeve | B | main, 2nd, trim | collar, placket, cuffs, pocket; tucked or untucked (untucked hangs over the hips). The shelved Casual/Business outfits give the collar shape. |
| Blouse | like a collared shirt | B | main, trim | softer collar, women |
| Sweatshirt | long sleeve, a little thicker | B | main, trim | ribbed cuffs and waist |
| Hoodie | sweatshirt + hood (down) | B | main, 2nd, trim | hood, kangaroo pocket, strings; Casual_Hoodie.fbx gives the hood shape |
| Sweater | like a sweatshirt | B | main, trim | crew or V neck |

### Outerwear (new slot: outer, over the top)

| Garment | Covers | Way | Colours | Notes / reuse |
|---|---|---|---|---|
| Zip jacket / windbreaker | top + arms | B | main, 2nd, trim | zip line as trim |
| Denim jacket | same | B | main, trim | collar, chest pockets |
| Blazer / suit jacket | to the hips | B+C | main, trim | lapels; the hem flares a little; Suit.fbx for the lapel shape |
| Puffer jacket | same, much thicker | B | main, trim | quilting lines baked into the shading |
| Long coat | to the knees | C | main, trim | hangs below the hips, so it's a modelled piece |
| Vest / waistcoat | chest, belly, back | B | main, trim | buttons |
| High-vis vest | chest, back | A | main, trim | reflective bands as trim; Worker.fbx |

### Bottoms (slot: bottom)

| Garment | Covers | Way | Colours | Notes / reuse |
|---|---|---|---|---|
| Shorts | hips, seat, upper thigh | A | main, trim | hem at mid thigh |
| Athletic shorts | same, a bit shorter | A | main, 2nd | side stripe as 2nd |
| Cargo shorts | to the knee | B | main, trim | side pockets |
| Jeans | hips to ankle | B | main, trim | waistband, belt loops, back pockets; stitching as trim |
| Chinos / trousers | hips to ankle | B | main, trim | front crease in the shading |
| Sweatpants | hips to ankle, cuffed | B | main, trim | ribbed ankle cuffs, drawstring |
| Leggings | hips to ankle, tight | A | main | thinnest offset |
| Skirt | hips to above the knee | C | main, trim | hangs, so it's modelled; short and knee-length |

### One-piece (fills top and bottom)

| Garment | Way | Colours | Notes / reuse |
|---|---|---|---|
| Dress | C (skirt) + A (bodice) | main, trim | sleeveless and short-sleeve |
| Overalls / dungarees | B | main, trim | bib and straps over a top; Farmer.fbx |
| Coveralls / jumpsuit | B | main, trim | worker look; Worker.fbx |
| Suit | blazer + trousers + collared shirt | main, 2nd, trim | a preset of three garments, not its own piece |

### Socks (new slot: socks)

| Garment | Way | Notes |
|---|---|---|
| Ankle / crew / knee socks | A | three hem heights; only seen with shorts, skirts and low shoes |

### Footwear (slot: shoes; hides the feet)

| Garment | Way | Colours | Notes / reuse |
|---|---|---|---|
| Barefoot | — | — | what we have now |
| Flip-flops / sandals | C | main, trim | the foot stays visible |
| Sneakers | C | main, 2nd, trim | sole as 2nd, laces as trim |
| Dress shoes | C | main | |
| Ankle boots | C | main, trim | |
| Work boots | C | main, trim | Worker.fbx |
| Tall boots | C | main | to below the knee |
| Heels | C | main | women; changes the stance, so later |

Feet hardly change with the sliders, so shoes are easy C pieces: they ride the foot and ball bones.

### Headwear (new slot: hat, later)

Baseball cap, beanie, sun hat, cowboy hat, hard hat (Worker.fbx), fedora. These are C pieces on
the head bone. Hair under a hat needs a squashed version or gets hidden, so they come after the
first clothes.

### Accessories (later)

Glasses, belt, tie, watch, gloves, backpack/bag, necklace.

## What gets reused

- **Most garments need no source art.** Shells (A and B) come from the base body itself. That's
  every tank top, tee, long-sleeve, sweatshirt, shorts, jeans, trousers, leggings and sock above.
- **The Quaternius packs we already have** (Ultimate Modular Men: Casual, Casual_Hoodie, Suit,
  Worker, Farmer, Adventurer, Beach, Punk, Swat; plus Medieval, Witch, Soldier, SciFi and the
  Animated Woman's Casual) are used only as **shape references** for parts and modelled pieces:
  collars, lapels, the hood, the bib of the overalls, shoes, boots, the hard hat. Each shape is
  taken once and fitted to each base body.
- **Colour palettes**: the existing cloth palette and the colour picker carry over unchanged.

## A first batch to prove it

Tank top, t-shirt, long-sleeve tee, shorts, jeans, sneakers. These cover all three ways
(sneakers are the one C piece) and are enough to dress a whole street. Then: collared shirt,
hoodie, sweatpants, skirt, boots.
