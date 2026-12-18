# Brands: logos, signs, packaging, ads, uniforms and merch

Status: **plan, awaiting approval.** Part of the groundwork for roadmap step 5 ([VISION.md](VISION.md)):
a shop that "sells bread" needs to look like a place you'd go for bread, and a game where you
can buy or steal things needs things with names on them.

A **brand** is one made-up business or product, with its name, a few colors, a logo and the
places it shows up. Four kinds:

- **Businesses** have premises. A fried-chicken chain gets a storefront sign, a logo on the
  awning and the door, and its colors on the building's fascia.
- **Products** have no building. A brand of potato chips gets bags on shop shelves, a vending
  machine slot, a poster in the shop window, a billboard by the highway and a delivery truck.
- **Vehicle makers** get cars and dealerships. Their badge and model names go on the cars in
  traffic, and their dealerships are showrooms with a lot of their cars out front.
- **Casinos** get a whole branded building, inside and out: the sign and marquee, the carpet, the
  tables, the slot machines, the chips and cards, the cage and the gift shop.

A brand can be more than one kind: a coffee chain sells its own bags of beans. And any brand can
have two more things:

- **A staff wardrobe:** what its employees wear, by role.
- **Merch:** branded things it sells, such as T-shirts, caps and mugs. People out in the world can
  also be seen wearing them.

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
- **Casinos already exist as buildings and furniture.** The Las Vegas packs have casino building
  types (defaults.js `lvs-downtown-casino`, `lvs-casino-podium`, `lvv-locals-casino`). The roof
  sign already takes a casino name (`roofsign`). furnish-games.js has a casino family: slot
  machines, a bank of slots under a lit sign, blackjack tables.
- **Used-car lots already exist.** The lot kind `carlot` (furniture.js) packs its apron with rows
  of cars behind a single gate. There's no new-car dealership with a showroom yet.
- **Cars are built from body specs.** vehicles.js describes each body shape (bonnet, screen,
  grille style, lamps), and every shape shares the same parts. A maker's badge and a model name
  are two more small parts on the grille and the trunk lid.
- **Clothing is textured, with a second-color mask.** person-designs.js draws each garment from its
  own texture, tinted by the chosen color, with a mask marking where the second color goes.
  CLOTHING_PLAN.md lists the garments: tees, polos, collared shirts, hoodies, aprons through the
  one-pieces. Caps and other hats come later in that plan.
- **Gift displays already exist** (furnish-display.js towers and walls, shelving's `gifts` goods),
  stocked with figurines, crafts and gift boxes.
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
| Car badge, model script | 128 × 64 | parked next to it |
| Garment print (chest, back, cap) | 256 × 256 | across a room |

**Repeating patterns** are the exception to the shared sheet. A casino carpet, wallpaper or a
table's felt repeats across a whole floor, and a patch inside a sheet can't repeat cleanly. So each
pattern is its own small square image (512 × 512) that tiles. A casino might use two or three.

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

A brand can also have a staff wardrobe and merch (both explained in their own sections below):

```json
{
  "staff": {
    "counter": { "top": "polo:c1", "print": "logo@chest", "hat": "cap:c2", "apron": "c3", "nameTag": true },
    "cook":    { "top": "tee:white", "print": "logo@chest", "hat": "hairnet", "apron": "white" },
    "manager": { "top": "collared:white", "tie": "c1", "nameTag": true }
  },
  "merch": [
    { "item": "tee", "colors": ["c1", "white"], "print": "wordmark@chest" },
    { "item": "cap", "colors": ["c2"], "print": "logo@front" },
    { "item": "mug", "print": "logo" },
    { "item": "plush", "of": "mascot" }
  ]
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

## Vehicle makers

- **A maker has a lineup.** Each model is a body spec from the Vehicle Designer (vehicles.js) with
  a model name, its colors and a share of the maker's sales. Its badge goes on the grille and the
  trunk lid, and the model name goes on the trunk lid in the maker's script.
- **Traffic and parked cars draw from the makers.** A map-level **On the road** list gives each
  maker a share of the cars, the same way On the shelves works for products. Cars with no maker
  keep today's plain look.
- **Dealerships are a new building type.** A glass showroom with cars inside, a lot of new cars
  out front, flags, the maker's pylon sign and a service bay round the side. It fits into the
  commercial fills of the packs where it belongs: highway strips, suburban arterials. Used-car lots
  stay as they are, generic.
- **Liveries.** A company car, a delivery van or a chain's trucks can wear a brand's livery,
  whatever maker built the vehicle.

## Casinos

A casino is a business brand that also owns its interior. On top of the storefront treatment:

- **Outside:** the roof sign and the marquee take the brand's lettering and logo, the porte-cochère
  and the entrance doors take its colors, and the parking garage gets its signs.
- **The floor:** its own carpet pattern (a repeating image in the brand colors) and a ceiling with
  lights in its colors.
- **The games:** table felt with the logo printed on it, chip stacks and card backs with the logo,
  the slot machines' top boxes and screens with the brand's art, and the bank signs over the slots.
- **The rooms:** the cage, the bar, a buffet, a showroom with show posters, and the gift shop with
  the casino's merch.
- **The staff:** dealers, cocktail servers, security, cage cashiers and valets, each in the
  casino's wardrobe.

This builds on the interiors work (INTERIORS_PLAN.md) and the casino furniture family that
already exists. The brand supplies colors, art and patterns; it doesn't change the furniture
shapes.

## Staff wardrobe

What a brand's employees wear, by **role**: counter staff, cook, manager, driver, mechanic,
dealer, server, security, cashier, valet, and so on.

- **A role's outfit is garments from the clothing catalog** (CLOTHING_PLAN.md), each with a brand
  color slot (`c1`) or a plain color, plus **prints**: the logo or wordmark at a named spot such as
  the chest, the back or a cap front.
- **Prints are baked, not layered with a shader.**
  - Each garment lists its print spots as rectangles in its own texture.
  - When a brand's outfit is first used, the editor draws the garment's texture with the print
    pasted in and keeps it as that outfit's texture.
  - A brand has a handful of roles, so that's a handful of textures, and any engine can use them
    without a custom shader.
- **Who wears it:** the people placed inside or around a brand's premises, by role. A fried-chicken
  counter gets counter staff, its kitchen gets cooks. The Person Designer gets a **Works for**
  choice that dresses a person in a brand's outfit for their role.
- **Small extras:** name tags, a lanyard, a visor or hairnet for food service, a dealer's vest.
  These are accessories in CLOTHING_PLAN.md, which come after the first garments.

## Merch

Branded things the brand sells or gives away:
- worn: T-shirts, hoodies, caps, beanies, tote bags;
- carried or kept: mugs, cups, plush mascots, keychains, foam fingers, posters.

- **On sale:** in the brand's own premises (a casino gift shop, a chain's counter display), in gift
  and souvenir shops, and at stadium stands. They're stocked by the furniture that already holds
  goods: gift displays, shelving, a new apparel rack (folded tees, caps on a peg wall, hoodies on
  hangers).
- **Worn in the world:** a share of the people out in the world wear a brand's merch tee or cap.
  It's set per brand (for example, "popular": about 1 in 50 people), and higher near the brand's
  premises or its stadium.
- **Made the same way as staff wardrobe:** a merch tee is a catalog garment in a brand color with a
  baked print, and a mug is a small model with its print on the sheet. Merch prints can be different
  art from the staff logo, such as a slogan, the mascot or a retro logo.

## For the game (roadmap step 5)

The package records which brand each storefront and product is. That's what later lets the game:

- put a chain's name on a map label or a quest;
- price a bag of chips;
- have NPCs carry a branded cup;
- know which brand an NPC works for from their outfit, and who's a fan from their merch;
- sell a car at its maker's dealership, and know whose car you just took;
- run a casino's games, cage and staff;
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
5. **Staff wardrobe.**
   - Print spots on garments, baked outfit textures, outfits by role, and the Person Designer's
     Works for choice.
   - Needs the matching garments from CLOTHING_PLAN.md: polos, tees, aprons; caps and name tags
     come with that plan's hats and accessories.
   - Test: a chain's counter staff in the editor and in Godot.
6. **Merch.**
   - Merch items, the apparel rack, gift-shop stock, and people in the world wearing a brand.
7. **Vehicle makers.**
   - Badges and model names on cars, the On the road list, the dealership building type, and
     liveries.
   - This goes with the vehicle work on the roadmap.
8. **Casinos.**
   - Repeating patterns (carpet, felt), branded table and slot art, chips and cards, the gift shop
     and the staff roles.
   - Test: a Las Vegas casino podium walked through in Godot.
9. **Drafting brands with ComfyUI** (optional).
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
3. **Dealerships.** A new building type next to the generic used-car lots (suggested), or should some
   used-car lots become branded dealerships?
4. **Generated shops.** Should the plain auto-named shops ("ROSA'S BAKERY") also move to baked
   signs with real typefaces, so branded and unbranded shops look alike up close? Suggestion: yes,
   in phase 2, keeping the stroke font only for raised metal letters.
