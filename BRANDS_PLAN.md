# Brands: logos, signs, packaging and ads

Status: **plan, awaiting approval.** Part of the groundwork for roadmap step 5 ([VISION.md](VISION.md)):
a shop that "sells bread" needs to look like a place you'd go for bread, and a game where you
can buy or steal things needs things with names on them.

A **brand** is one made-up business or product, with its name, a few colors, a logo and the
places it shows up. Two kinds:

- **Businesses** have premises. A fried-chicken chain gets a storefront sign, a logo on the
  awning and the door, and its colors on the building's fascia. Later it also gets its own cups,
  bags and uniforms.
- **Products** have no building. A brand of potato chips gets bags on shop shelves, a vending
  machine slot, a poster in the shop window, a billboard by the highway and a delivery truck.

Some brands are both: a coffee chain sells its own bags of beans.

## What there is to build on

- **Shop names are already drawn, as geometry.** Each shop bay on a commercial building gets a
  painted name board (view3d.js, the `bays` loop). Its colors come from `B.tradeSign()` and its
  name from `B.shopName()` (buildings.js), for example "ROSA'S BAKERY". At the close level,
  `shopname` in close-props.js builds the letters as 3D strokes from a built-in line font
  (`FONT`, `paintText()`). That works, but it can't show a logo or a typeface, and every letter
  adds triangles.
- **Building colors already have a slot for a brand.** `B.brand(b)` picks one of 9 colors from
  the building's seed, used for fascias, roof signs and window frames.
- **Shelves are already stocked.** The stocker in furnish-shelving.js fills gondolas, end caps and
  displays with packaged goods, snack bags, bottles and cans. Each bag is a real foil pillow with
  crimped seals, colored from a fixed list (`PACK`). The vending machines in furnish-vending.js
  (drinks, snacks) and the coolers in furnish-coolers.js work the same way.
- **Furniture meshes already have texture coordinates.** meshkit.js writes UVs for every triangle
  (box-mapped by default, or given), and furnish.js keeps them through to the GPU.
- **The Godot export already carries UVs and textures.** enginepack.js packs a `uv` array when a
  mesh has one, and the cookbook already ships PNG textures (the nature pack's plant textures).
- **Posters exist in two places only:** a poster on an easel (furnish-floorkit.js) and a theater
  lobby's framed posters (view3d.js). There are no billboards.

## How it works

```
 brand pack (folder)            editor                                  Godot
 brand.json + logo.svg  ──►  bake the art the map uses  ──►  sign/bag/poster quads  ──►  same quads
 + product art (SVG)         into a shared sheet image        sample their patch         + the sheet
                             (canvas, once per change)        of the sheet               as a texture
```

1. **Brands are data.** Each brand is a small folder: `brand.json` plus SVG drawings. The colors
   are named slots (`c1`, `c2`, `c3`) that the drawings use as variables. So one drawing gives
   every color scheme: a chain's regional colors, a product's flavors.
2. **The editor bakes one shared image, the brand sheet.**
   - It draws each piece of art the map actually uses onto one 2048×2048 canvas, in its colors.
     Pieces are storefront boards, logos, product labels, posters and billboards. When one sheet
     fills, a second starts.
   - Each piece gets a rectangle on the sheet, with a few pixels of padding so neighbors don't
     bleed into each other at a distance.
   - The sheet is rebaked only when a brand changes or the map starts using a new piece.
3. **Everything branded is a flat face that samples its rectangle.**
   - A storefront sign is a quad 4 mm off the board, like the current lettering.
   - A chip bag's front is the bag's front faces, with UVs into its label's rectangle; its sides
     and seals take the brand's `c1`.
   - All of it uses one material per sheet, so a whole street of signs and a whole aisle of bags
     draw together.
4. **Godot gets the same thing.** The export writes each sheet as a PNG next to the tiles, and the
   branded meshes carry UVs and point at their sheet. Godot compresses the sheet for the graphics
   card on import: a 2048×2048 sheet takes about 5 MB there. The live link sends a sheet again only
   when it changes.

**Why not a 256-color image, CSS images or projected decals:**
- A palette is the right way to *make* the art: a few flat colors per brand. But graphics cards
  can't blend palette images smoothly, and their own compression is already about one byte a pixel.
- CSS only styles the editor's own page, never the 3D view or the engine.
- Projected decals cost a lot per decal and are only worth it on uneven ground. They're kept for
  later: graffiti, stains, worn road paint.

**Why bake the colors rather than tint in a shader:** baking each color scheme as its own patch
keeps the material plain, so any engine can use it with no custom shader. A map rarely uses more
than a handful of schemes per brand. If one ever needs dozens, a mask-and-tint shader can come later.

**Memory.** In the browser an uncompressed 2048×2048 sheet with mipmaps is about 21 MB. A map
with 30 brands needs one or two sheets. Approximate sizes for each piece of art:

| Piece | Size on the sheet | Seen at |
|---|---|---|
| Storefront board | 1024 × 256 | across the street |
| Logo | 256 × 256 | awnings, doors, cups, trucks |
| Product label (bag, box, can wrap) | 128 × 192 | arm's length on a shelf |
| Poster, window sticker | 256 × 384 | in the shop |
| Billboard | 1024 × 512 | from the road, at speed |

## The brand file

```json
{
  "id": "chicken-chain",
  "name": "Royal Chicken",
  "kind": ["business"],
  "trades": ["eatery"],
  "colors": { "c1": "#5B2A86", "c2": "#F4B41A", "c3": "#D7263D" },
  "colorNames": { "c1": "Royal Purple", "c2": "Crown Gold", "c3": "Bucket Red" },
  "logo": "logo.svg",
  "font": "slab-heavy",
  "sign": { "board": "c1", "border": "c2", "title": "ROYAL", "titleColor": "c2",
            "sub": "CHICKEN", "ribbon": "c3", "logos": "both-ends" },
  "variants": { "coastal": { "c1": "#1F6E74", "c2": "#F2D06B", "c3": "#E0633A" } },
  "tagline": "a line for ads and menus"
}
```

A product brand adds `products`. Each product is a package shape, the goods it stocks as, its art
and its flavors:

```json
{
  "id": "chip-brand",
  "kind": ["product"],
  "colors": { "c1": "#E8301E", "c2": "#FFD23F", "c3": "#1B3A8C" },
  "logo": "logo.svg",
  "products": [
    { "id": "chips", "package": "snack-bag", "goods": "snacks", "label": "bag-front.svg",
      "flavors": { "original": {}, "sour-cream": { "c1": "#2F8A4A" }, "bbq": { "c1": "#6B2C1A" } } }
  ],
  "ads": { "poster": "poster.svg", "billboard": "billboard.svg" },
  "livery": "truck.svg"
}
```

- **Package shapes** match what the stocker already builds: snack bag, box, can, bottle, cup,
  carton. The label wraps the shape's front (bag, box) or all the way round (can, bottle).
- **A sign's lettering** is drawn from the `sign` fields with a bundled font, so a brand doesn't
  need a hand-made sign drawing. A brand can still supply `sign.svg` to override it.
- **Fonts** ship with the editor as a few open-licensed (OFL) font files, named by style
  (`slab-heavy`, `script`, `condensed`, `rounded`). That way signs look the same on every machine.
  The game never needs them, because the lettering is baked into the sheet.

## Where brands live

The repository is public, and VISION.md says it doesn't ship brands. So:

- **The repo has the brand system** and two or three plain placeholder brands, for tests and for
  people who have none: "DONUTS" in a generic donut-shop style, a generic cola.
- **Your brands live in a brand pack outside the repo**, at `D:\claudecode\mapbuilder-brands\`
  (one folder per brand, the sample is already there). The editor opens a brand pack with the
  browser's folder picker, or from a single dropped `.json` file with the SVGs inside it.
- **A map carries the brands it uses.** When a map uses a brand, its data and drawings (a few KB of
  SVG text) are saved into the map file. A shared map then looks right on someone else's machine.
  The export puts only the baked sheet into the Godot package.

## Where brands show up, and how you choose

- **Storefronts.** In the building inspector each shop bay gets a **Brand** choice:
  - **Auto** (default): today's generated name;
  - one of your business brands whose trades fit the bay;
  - **None**.

  A map-level **Chains** list sets how common each business brand is. For example, "about 1 in 8
  eateries", spread out rather than clustered, the way a real chain places its branches. Picks are
  seeded, so the same map always gets the same shops.
- **Shelves, vending machines and coolers.** A map-level **On the shelves** list gives each product
  brand a share of its goods type: snacks, drinks, packaged goods. The stocker then picks from it by
  seed, and fills any unlisted share with today's plain colored packs.
- **Ads.** Posters in shop windows and on easels pick from the brands sold inside or nearby.
  Billboards are a new placeable object (roadside, rooftop, wall) with a **Brand** choice.
- **Vehicles.** A delivery truck or company car can carry a brand's livery. This waits for the
  vehicle work on the roadmap.
- **Far and near.** The far level keeps painting boards in the brand's `c1`, as it does now. The
  close level adds the baked art. Signs are single quads, so at a distance the sheet's mipmaps let
  them show cheaply, and the cut-off is a setting.

## For the game (roadmap step 5)

The package records which brand each storefront and product is. That's what later lets the game:

- put a chain's name on a map label or a quest;
- price a bag of chips;
- have NPCs carry a branded cup;
- know that the thing on the shelf you just stole is that bag of chips.

## Phases

Each phase is testable on its own.

1. **Brand format, loader and sheet baker.**
   - Read `brand.json` and the SVGs, bake a sheet in a canvas, and show the result in a
     **Brands** panel: logo, sign, products, colors, variants.
   - Load a brand pack by folder or file.
   - Bundle the fonts.
   - Test: the two samples (a chicken chain, a chip brand) bake the same sheet every time, and a
     color change rebakes only what it touches.
2. **Storefronts.**
   - Shop bays take a brand; the close level draws the baked sign; the fascia and awning take the
     brand colors; the Chains list places branches.
   - Export the sheet and the sign quads to Godot; the live link resends the sheet on change.
   - Test: Marblehead copy with one chain, checked in the editor and in a Godot screenshot.
3. **Products.**
   - Branded snack bags, boxes, cans and bottles on shelves, in vending machines and in coolers,
     from the On the shelves list.
   - Test: a convenience store at arm's length, editor and Godot, and the triangle budget unchanged.
4. **Ads.** Window posters, easel posters, and the new billboard object.
5. **Vehicle liveries,** with the vehicle work.
6. **Drafting brands with ComfyUI** (optional).
   - From a name and a line of description, generate logo drafts, reduce each to the brand's three
     colors, and trace it into an SVG to finish by hand.
   - A brand may also use a PNG logo directly; it just can't change colors.

## Open questions

1. **Brands outside the repo, saved into maps that use them** (recommended)? The alternative is
   putting your comedic brands in the public repo. That means changing the "won't ship brands" rule
   in VISION.md. Parodies of real chains could also draw complaints from those chains.
2. **Eras.** The time periods plan lets a map be set in 1975. Should a brand be able to carry an
   older logo and colors for older maps? Suggestion: an optional `eras` block, added when it's
   needed.
3. **Generated shops.** Should the plain auto-named shops ("ROSA'S BAKERY") also move to baked
   signs with real typefaces, so branded and unbranded shops look alike up close? Suggestion: yes,
   in phase 2, keeping the stroke font only for raised metal letters.
