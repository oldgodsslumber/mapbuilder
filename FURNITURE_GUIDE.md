# Furniture catalog — guidebook

The furniture catalog is the kit that enterable interiors are rolled from. Build the catalog first,
each family modular and checked. Then an interior is a recipe that rolls existing pieces into a room,
with no modelling of its own.

Read this before adding or changing any catalog family. Tick the checklist (section 12) for every
family.

**Status (2026-12-17):** guide, checker, materials, chairs, tables and floors done; counters next (section 13).

## 1. The order of work

1. **This guide:** the grammar every family follows (sections 2–8).
2. **The checker:** `tests/furniture-check.mjs`, built to section 9. It runs on every family, every
   option, and a batch of seeded rolls.
3. **The catalog:** the families in section 6, in the order of section 13. Each family must pass the
   checker and get a review shot set before the next is started.
4. **Enterable interiors:** recipes that roll the catalog into front-of-house rooms (section 11).
   Then doors (**E** opens; glass and automatic doors open by themselves), then sitting, then the
   engine export, then (eventually) an interior designer.

Homes, offices and upper floors keep the painted rooms behind the glass (INTERIORS_AUDIT.md). Only
restaurants and shops with big windows and counters become enterable.

## 2. Files

| File | What it is |
|---|---|
| `js/meshkit.js` | The shared mesh builder: `Mesh` and the shapes (`rbox`, `revolve`, `tube`, `disc`, `ring`, `prism`, `sweep`, `frame`). close-props.js uses it too. A triangle carries a normal per corner, a color, a **material id**, **UVs in meters**, and the **part** it belongs to |
| `js/furnish-materials.js` | The material library (section 4): a painter, a relief and a finish for each material |
| `js/furnish.js` | `MB.furnish`: the family registry, `roll`, `build`, the metadata, the three.js materials, chairs and tables |
| `js/furnish-floors.js` | The floor materials (pattern by colorway) and the floor family |
| `tests/furniture-check.mjs` | The checker (section 9). Runs in Node with no browser |
| `tests/furniture-sheet.mjs` | The review shots (section 10) |
| `furniture.html` | The catalog browser: pick a family and style, roll, change any slot or dimension, flip L0/L1, orbit. `?sheet=...` is the contact-sheet mode the review shots use |

Every family is pure geometry. `build(spec, lod)` uses no three.js, so the checker and the engine
export can run it anywhere.

## 3. The grammar: families, slots, options

A **family** is one kind of thing (a stool, a booth). It has:

- **A skeleton:** the named points and planes every option hangs off. For a chair: the seat plane, four
  leg sockets, the back rail line, the arm line. Options attach at sockets, never at loose coordinates,
  so any back fits any seat.
- **Slots,** each with a list of **options.** The stool's `back` slot has `none`, `low`, `ladder`,
  `spindle`; its `frame` slot has `wood`, `chrome`, `black-steel`. Each option is a small builder that
  draws its part at the skeleton's sockets.
- **Dimensions:** continuous values (seat height, width, length) each with a real range (section 7).
  A spec picks a value in the range; the builder never draws outside it.
- **Rules:** combinations that don't exist (a spindle back on a chrome frame, a footrest ring on a
  low stool). `rules(spec)` returns the broken ones; `roll` never produces them.
- **Colors:** each material slot takes a color from the family's palette for that material (a vinyl
  red, an oak stain), or from the recipe.
- **Styles:** named presets that narrow the options and palettes. `diner` stools are chrome with
  padded vinyl seats; `izakaya` stools are bare wood; `bar` stools are tall. A recipe rolls within a
  style, so a ramen counter never gets a chrome diner stool.
- **Period** (TIME_PERIODS_PLAN.md): an option can carry the years it was made, and a period map
  only rolls options from its years.

```js
F.family({
  id: 'stool', name: 'Stool', kind: 'seat',
  slots: { back: ['none', 'low', 'ladder', 'spindle'], frame: ['wood', 'chrome', 'black-steel'],
           seat: ['round-wood', 'saddle', 'padded-round', 'padded-square'], footrest: ['none', 'ring', 'rungs'] },
  dims: { seatH: [0.44, 0.79], seatW: [0.33, 0.42] },
  rules: (s) => [s.back === 'spindle' && s.frame !== 'wood' && 'a spindle back is wood', ...].filter(Boolean),
  styles: { diner: { frame: ['chrome'], seat: ['padded-round'], seatH: [0.74, 0.78] }, ... },
  details: (s) => ['glides', s.footrest !== 'none' && 'footrest', ...],
  build(spec, lod, M) { ... return meta; },
});
```

A **spec** is the plain record of every choice: `{family, style, back, frame, seat, footrest, seatH,
seatW, colors: {...}, seed}`. The same spec always builds the same mesh, to the vertex. Specs are what
interiors and maps save.

## 4. Materials

Every surface is a material from the library, never a bare vertex color. A material is four things,
and a material isn't done until it has all four:

1. **A painter:** a tile of real structure at about 512 px per meter or more. Wood has grain and rays;
   vinyl has a faint pebble; tile has grout, edge chips and a glaze highlight; carpet has a pile. It
   wraps at the tile edges.
2. **A relief:** the height map the **normal map** is made from (the sheet's Sobel, as
   `sheetNormal`), kept in step with the paint. Grout lines are sunk, stitching is sunk, wood grain is
   lightly ridged.
3. **A finish:** roughness and metalness, and whether it is see-through (glass), mirrored (mirror,
   chrome) or lit (screens, menu boxes).
4. **Tinting:** whether the color slot tints it (one oak grain, many stains; one vinyl, many colors)
   or it keeps its own colors (marble, terrazzo).

The UVs are laid in meters as each triangle is made: flat faces are boxed from their main axis, and
turned and swept shapes are wrapped around them. Every material therefore shows at its true scale on
any size of piece. Grain runs along each piece of wood (the `grain` direction, as close-props has
today).

Metals and glass need something to reflect. Interiors share one environment map made from a simple
lit room, so chrome and mirrors show light and dark bands rather than flat grey.

The starting library:

| Group | Materials |
|---|---|
| Wood | Oak, walnut, maple, cherry, knotty pine, beech (bentwood), plywood edge, Japanese cypress (hinoki) |
| Laminate | Solid colors, the diner boomerang and cracked-ice patterns, woodgrain laminate |
| Metal | Chrome, brushed stainless, powder-coated steel, black iron, brass, aluminum, galvanized |
| Upholstery | Smooth vinyl, quilted vinyl, fabric (tweed), velvet, leather |
| Woven | Rattan and cane weave, tatami |
| Stone and tile | White marble, green marble, granite, terrazzo, ceramic tile, glazed subway tile, penny tile, quarry tile |
| Glass | Clear, frosted, tinted, mirror |
| Other | Molded plastic, glossy plastic, rubber, felt, cardboard, paper (labels, menus), screen (lit), liquids (in bottles) |

Floors are made from these too (section 6.1).

## 5. Levels of detail

| Level | Where it's drawn | What it is |
|---|---|---|
| **L0, close** | Inside the room, within about 12 m | The full model: rounded edges, every detail of section 8 |
| **L1, room** | Seen through the glass from the street, or past 12 m inside | The same silhouette in few triangles: boxes and low-sided tubes, the same materials, no small parts |
| **L2, painted** | Past the modelled-interior radius (about 40 m) | The existing painted room in the window shader (INTERIORS_AUDIT.md), set to the same trade, colors and seed |

L1 keeps L0's outline to within 2 cm on each axis and uses at most a quarter of its triangles. Both
levels come from the same builder (`build(spec, 0)` and `build(spec, 1)`); options decide what they
leave out at L1, so the two never drift apart.

Triangle budgets for L0 (the checker holds these):

| Family | L0 at most | L1 at most |
|---|---|---|
| Chair or stool | 3,000 | 400 |
| Table | 2,500 | 300 |
| Booth (one bench) | 4,000 | 500 |
| Counter or bar (per 2 m) | 6,000 | 600 |
| Vending, ATM, arcade cabinet | 8,000 | 800 |
| Clothing rack (with garments) | 6,000 | 700 |
| Bottle (one) | 300 | 24 |
| Shelf of bottles (per meter) | 9,000 | 600 |

## 6. The families

Each family below lists its slots. Options marked * are the defaults. Every family also has the
dimensions of section 7 and the details of section 8.

### 6.1 Floors

Floors are surfaces rather than models: a material, a pattern and a scale laid over the room's floor
polygon, plus the trims round it.

- **Material:** ceramic tile*, checkerboard, hex tile, penny mosaic, quarry tile, terrazzo, marble
  squares, wood strip, herringbone, parquet, vinyl/linoleum, sheet vinyl with a pattern, carpet,
  carpet tiles, polished concrete, sealed concrete (the Japanese doma), tatami.
- **Pattern scale and joint:** tile size, grout width and color.
- **Border:** none*, a band of a second tile, an inlaid stripe.
- **Wear:** none*, a traffic path (dulled toward the door and counter), stains.
- **Trims (models):** a skirting board or cove base round the walls, a threshold strip at the door,
  a step edge where floors change height (the izakaya's raised tatami).

As built (js/furnish-floors.js, loaded after furnish.js):

- 16 patterns: tile, checker, hex, penny, quarry, marble, terrazzo (brass divider strips), wood strip,
  basket-weave parquet, VCT, sheet vinyl, carpet, carpet tile (pile turned a quarter each tile),
  polished concrete (saw-cut joints), sealed concrete (the doma), tatami (borders along the long
  sides, every other column shifted half a mat). Each pattern and colorway is a library material
  `floor.<pattern>.<n>` with its grout, joints or borders painted and in the relief. Wood, vinyl,
  carpet and concrete are tinted; tile, stone and tatami carry their colorways.
- **Scale** (small, medium, large) scales the floor's UVs, so one material covers three tile sizes.
- **Border:** a band (a contrasting tile along the walls) or an inlaid stripe (brass in terrazzo).
- **Base:** wood skirting, vinyl cove (with its toe), tile base; **threshold:** aluminum, brass,
  wood; **level:** flush or raised (a platform over the back half on a wood body, the step nosing in
  front, the doma below).
- Herringbone and tile mosaic: later. Wear paths: later (they need decals).
- The family builds a sample corner (2.4 x 2.0 m, walls behind and to the left). Interiors will lay
  the same materials and trims over the room's own floor polygon.
- `meta.floor`: the checker skips F4 and F5 (a floor isn't a standing piece), compares L1's outline
  across the floor only, and treats anything within 6 cm of the ground as grounded. L1 is the floor's
  top only, with no trims.

### 6.2 Chairs and stools

- **Kind:** side chair*, armchair, stool. (Bench and office chair: later, with the booths.)
- **Back:** none (stools), low, ladder, spindle, solid panel, upholstered. (Bentwood loop and molded
  shell: later.)
- **Frame:** wood*, chrome tube, powder-coated steel, black steel.
- **Legs:** four straight*, four splayed, sled, swivel pedestal on a disc or star foot, three legs.
- **Seat:** flat wood*, saddle, padded round, padded square, rattan.
- **Upholstery:** none*, vinyl, fabric, leather, with piping or not.
- **Footrest:** none*, ring, rungs, a bar across the front.
- **Arms:** none*, wood, padded.
- **Feet:** plastic glides*, felt, metal caps.
- **Height:** low (table), counter, bar.

As built (js/furnish.js `buildChair`), the rules worth knowing:

- A chair's back legs run on up as the back posts. A stool's back stands on the seat, set back at
  least 10 cm from where you sit (F9).
- The sit point is at seatH. A saddle's dish and a padded crown are measured from it, and so is a
  rattan seat's cane panel, which stands 2 mm proud of its frame.
- Rungs alternate in height (sides lower than front and back), so no two meet a leg at one height.
- Arm posts start in the seat's top, never through the seat.
- Styles: diner, ramen, bar, izakaya, cafe, dining, fastfood, office.
- At L1 seats lose their rounded edge and their under-board, legs and posts go to four or five
  sides, slats to two segments, sled runners to a square tube on the floor (no shoes).

### 6.3 Tables

- **Top shape:** square*, rectangle, round, a booth's top with one end against the wall.
- **Top material:** wood*, laminate, marble, granite, terrazzo, a tablecloth. (Tile mosaic: with the
  floors, which bring the tile materials.)
- **Edge:** square*, rounded, a metal T-mold (laminate only), a bullnose (wood or stone).
- **Base:** four legs*, pedestal with an X foot (on levelers), pedestal with a disc, trestle, hairpin,
  wall bracket and one post (booths only; `meta.wall`).
- **Frame:** wood*, cast iron (pedestals), chrome, black steel, powder-coated.
- **Height:** dining*, counter, bar, low (the chabudai: wood, on short legs).
- **Styles:** diner, cafe, bistro, dining, restaurant, fastfood, bar, izakaya, chabudai.

As built (js/furnish.js `buildTable`):

- The top is a slab whose long sides are split every 0.25 m at L0, filled with a band in from the
  edge and a fan (`slab(..., {inset})`), so long tops make no slivers. The plan corner is always at
  least 15 mm more than the edge round.
- Long rails (aprons, trestle feet, stretchers, X-foot arms, spider arms) are `bar()` sweeps in
  lengths of at most 0.25 m, not rounded boxes.
- Crossed pieces (the X foot, the spider) are a millimeter apart in depth, so no faces share a plane.
- A tablecloth is `drape()`: a 2 mm sheet that flares toward the hem in folds about 0.2 m apart (L0),
  plain and 8 mm thick at L1. No apron under a cloth: it can't be seen.
- `meta.surfaces` is the top inset by 4 cm (round: the inscribed square).
- **Dressing (separate items placed on its surface):** a condiment set, a napkin dispenser, a menu
  stand, a table number.

### 6.4 Counters

Counters are built in modules (straight, corner, end, an end with a flip-up hatch) that join along
their skeleton line, so a counter of any length or L shape is a run of modules.

- **Body:** panelled wood*, laminate, stainless, tile front, a glass display case front.
- **Top:** laminate with a metal edge, butcher block, stone*, stainless.
- **Base:** recessed toe kick*, a foot rail.
- **Front:** plain*, fluted, panelled, glass case (lit, with trays inside).
- **Back side (staff):** open shelves*, cupboards, drawers, an undercounter fridge.
- **Fittings (separate items on its top):** a register or POS screen, a card terminal, a tip jar,
  napkins and straws, a cake dome, a bell.

As built (js/furnish-counters.js, id `counter`):

- **Slots:** shape (straight, L), body (wood, laminate, stainless), front (plain, fluted, panelled,
  tile, case), top (granite, marble, laminate, butcher-block, stainless), base (toe-kick,
  foot-rail), back (shelves, cupboards, drawers, fridge), leftEnd (finished, wall), rightEnd
  (finished, wall, hatch), species. Dims: length 1.2–3.6, returnL 0.9–1.8 (L only), depth
  0.6–0.76, topH 0.9–0.97.
- **Styles:** cafe, diner, bakery, konbini (light laminate, toe kick only), ramen, fastfood, store.
- **Layout:** one segment builder on a local frame (u along the run, v to the staff side, w up).
  The L's return runs back (+y) from the left end with its customer side facing -x; the main
  run's staff fittings skip the first D under the return, and the main run's left end is the
  outside corner (always finished, in the front's material).
- **Front case:** a pastry case from 0.45 m to under the top: front glass, sliding glass doors in
  two tracks on the staff side, a lit deck, a glass shelf, stainless posts at the bays, a light
  strip. Cases run straight and have no fridge under them.
- **Hatch:** the last 0.6 m, a flap of top split by a 2 mm joint with brass hinges, a half door
  under it, an end post; the case gets a glass side where it meets the hatch.
- **Foot rail:** a 50 mm tube 0.2 m up and 0.18 m out, domed end caps, brackets down from plates on
  the front; it has its own low collision box.
- **Geometry rules learned here:** any box longer than 0.25 m is swept in 0.25 m lengths at L0
  (at L1 in lengths up to 300 times its thin half-size, and a single length is a plain 12-triangle
  box); a flat cross-section (one side over 8 times the other) keeps square edges, since a rounded
  panel's end cap fans into slivers; long tubes are revolved in 0.25 m lengths; parts that share an
  end plane are inset 1–3 mm; the raised panels use the slab's inset fill.
- **Budget** is a function of the run: 3,000 triangles a meter plus 1,500 at L0, a tenth at L1.

### 6.5 Bars

The front bar is a counter with a bar's own parts; the back bar stands behind it.

- **Front:** panelled wood*, tufted, tile, corrugated metal.
- **Top:** wood*, zinc, stone, with a padded armrest or not, and a drink rail.
- **Foot rail:** brass* or steel tube on brackets.
- **Back bar:** mirror with shelves*, stepped liquor display, lit glass shelves, cabinet with doors.
- **Taps:** none, a tower with 2 to 8 handles, a drip tray.
- **Under the bar:** cooler doors, the speed rail, a sink.
- **Light:** none*, an LED strip under the shelves.

### 6.6 Seated booths

- **Layout:** single bench against a wall*, back-to-back double, corner (L), U.
- **Back:** plain, channel-tufted*, button-tufted, wood slat, high back with a coat hook.
- **Seat:** a padded cushion with piping*, a bench of wood.
- **Base:** wood kick*, chrome kick.
- **Top of the back:** plain*, a wood cap, a glass divider, a planter.
- **Length:** for 2 or 3 people a side.
- **Table:** chosen from 6.3 (wall bracket or pedestal) by the recipe, never built into the booth.

### 6.7 Clothing racks

- **Kind:** round rack*, two-way, four-way, straight rail on legs, rolling garment rack, wall rail,
  gondola with shelves and a top rail.
- **Finish:** chrome*, matte black, brass.
- **Base:** casters, glides, a disc.
- **Garments (separate items hung on its rails):** shirts, coats, dresses, trousers on hangers, in
  colors from the shop's palette; folded stacks on shelves.
- **Signs:** none*, a size divider ring, a sale card on top.

### 6.8 Vending machines

The existing close-props vending machine moves into the catalog as this family's first option.

- **Kind:** drinks with cans and bottles*, snacks on spiral coils behind glass, coffee in cups,
  capsule toys (Japan), ice, a cigarette machine (period-only).
- **Front panel:** the color of an unnamed brand, lit or not.
- **Payment:** coins*, coins and notes, coins and a card reader.
- **Extras:** a can bin beside it, a side ad panel.

### 6.9 ATMs

- **Kind:** through the wall (a fascia in the wall)*, a free-standing lobby kiosk, a drive-up.
- **Fascia:** the screen with its hood, the keypad with a privacy shield, the card slot with its
  light, the cash dispenser, the receipt slot, the deposit slot, the camera, a lit band in the
  bank's colors (no real brands).
- **Plinth and sides:** kiosk only.

### 6.10 Arcade machines

- **Kind:** upright cabinet*, sit-down Japanese candy cabinet, driving cabinet with a seat, crane
  (claw) machine, pinball, photo booth, medal pusher.
- **Cabinet:** side art color, a marquee (lit), the screen bezel, the control panel (one or two
  players, joystick and buttons, or a wheel and pedals), the coin door, the kick plate.
- **Crane:** the glass box, the claw on its gantry, prizes piled in the pit, the prize chute.

### 6.11 Alcohol on shelves

Two parts: a bottle library, and the shelf arrangements that fill shelves with it.

- **Bottles:** wine, square liquor, round liquor, decanter, gin, sake isshobin (1.8 l) and 720 ml,
  beer bottle, beer can, shochu jug.
- **Each bottle:** glass color (clear, green, brown, blue), the liquid color and how full, a cap
  (screw, cork, foil, wax), a label from the generated label sheet (shapes and colors, never a real
  brand).
- **Arrangements:** a wall of shelves*, stepped display, a lit back bar, a wine rack (diamond or
  cubby), crates (beer, sake), a cooler with doors.
- **Mix:** by style. A bar is mostly liquor; a liquor store adds wine and beer cases; a sake shop is
  isshobin and 720 ml; an izakaya shows a few big sake bottles. Shelves set facings, a few gaps and a
  few bottles turned.

### 6.12 Shelving

As built (js/furnish-shelving.js, id `shelving`), the first family from section 14.1:

- **Slots:** kind (wall, island, endcap, magazine, stepped, platform), frame (white, gray, black,
  wood), back (pegboard, solid, slatwall), module (90, 120), strip (white, yellow, none), goods
  (packaged, snacks, drinks, cans, sundries, books, magazines, gifts), topper (none, header), ends
  (panel, open), species. Dims: bays 1–4 (one for an end cap or a platform), and height and depth
  per kind (wall 1.35–2.1 by 0.35–0.55; island and end cap 1.35–1.8; magazine rack 0.9–1.2 by
  0.3–0.4; stepped 0.8–1.3 by 0.6–0.9; platform 0.4–0.6 by 0.6–1.0).
- **Styles:** konbini, drugstore, grocery, liquor (glass wine and spirit bottles on wood or black),
  bookstore, giftshop.
- **Gondolas:** uprights at the bay lines, a back panel between them floor to top, per face a kick
  plate, legs and a base deck, then shelves (shallower above half height) on brackets hooked at the
  uprights, a price strip standing 4 mm proud on each shelf's lip, a header sign, end panels.
  An island is the same with two faces on one spine.
- **Magazine rack and stepped display:** a stair of blocks (each front is a riser) with treads on
  top; the rack adds glass lips and a back board, and its magazines lean back 0.2 rad onto the next
  tier's lip. The platform is a hira-dai: a wood top on a plinth set in 60 mm.
- **Stock:** each run is laid out from its own seed (the spec's stock number hashed with the run's
  name), the same at L0 and L1. L0 draws every item; L1 draws one block exactly round them, so the
  outlines agree (F10). Items: carton boxes (new `carton` material: printed panels with no words,
  tinted per product), foil pillow bags with crimped seals (a lens section swept across the bag,
  `foil`), PET and glass bottles, cans two high, book spines, leaning magazines, stacked gift boxes
  and book stacks (each a little smaller up the stack, so no faces share a plane). One or two
  products a level, repeated in facings.
- **Anchors:** stocked levels go in `meta.shelves` (for restocking), not `surfaces`: a full shelf
  is not a free top.
- **Budget** is a function of the stocked levels: 2,500 + 2,000 a level at L0, 300 + 60 at L1.
- **New materials:** `pegboard` (25.4 mm hole grid), `slatwall` (76.2 mm slots), `carton`, `foil`.

### 6.13 Refrigerated cases

As built (js/furnish-coolers.js, id `cooler`), family 3 from section 14.1:

- **Slots:** kind (reach-in, multideck, chest, upright), frame (black, stainless, white), handle
  (bar, recessed), header (lit, plain), goods (drinks, cans, dairy, frozen, prepared), blind (none,
  night-blind). Dims: units (reach-in 2–6 doors, upright 1–2, multideck 1–3 bays, chest 1), and
  height and depth per kind (reach-in 2.05–2.3 by 0.75–0.95; upright 1.9–2.05 by 0.6–0.72;
  multideck 1.85–2.1 by 0.8–0.95; chest 0.82–0.9 by 0.85–1.0).
- **Rules:** handles only on door kinds; a chest has no header and holds frozen goods only; no
  frozen goods in an open multideck; a night blind only on a multideck.
- **Styles:** konbini (the drink wall), grocery, cafe (upright and small multideck), liquor.
- **Reach-in and upright:** a frame of mullions, sill and head, a lit or plain header, a grille at
  the kick; behind it the cold room (floor, back, top, sides, a divider behind each mullion). Each
  door is stiles, rails, glass and a bar or recessed handle; behind it stocked levels with a light
  strip under each shelf.
- **Multideck:** end panels, a tall back, base, kick and grille, a low front wall with a stainless
  bumper, the deck well, shelves from level 1, a canopy with its light, and the night-blind roller
  tube when chosen.
- **Chest freezer:** 80 mm walls on a plinth with a grille and bumpers; two sliding glass lids on
  rails along the outer walls (one at the rim, one 10 mm above on the rails, each with a frame
  bar). The well floor sits 0.34 below the rim so the stock shows through the lids.
- **Stock** comes from the shelving's stocker (`F.stocker`, section 6.12), so a cooler's milk is a
  shelf's milk. New goods for it: dairy (gable-top cartons and yogurt cups), frozen (stacked flat
  boxes and pint tubs, also laid flat in a well), prepared (onigiri in white film and sandwich
  wedges).
- **Budget** is a function of the stocked levels: 4,000 + 2,000 a level at L0, 400 + 70 at L1.

### 6.14 Food equipment and counter fittings

As built (js/furnish-equipment.js, id `equipment`), family 4 from section 14.1: one family of loose
kit, each kind its own builder.

- **Slots:** kind (espresso, grinder, slice-warmer, deck-oven, slicer, griddle, fryer, trompo,
  soft-serve, shaved-ice, popcorn, smoker, register, hot-snack, oden, bun-case, rice-cooker,
  noodle-boiler, yakitori, hood), finish (stainless, black, red, white, cream; each kind allows only
  its real ones). Dims w, d, h per kind (section 7).
- **Styles** are trades: cafe, pizzeria, deli, diner, taqueria, icecream, snackbar, bbq, konbini,
  ramen, izakaya, kakigori.
- **Mount:** `meta.mount` is `counter` (stands on its own feet at z 0; an interior sets it on a
  counter's top), `floor`, or `wall` (the hood: back at y = d/2, bottom edge 2.0 m up, `meta.wall`).
- **The warm cases** (slice warmer, hot-snack case, bun steamer) share one builder: glass sides cut
  to a flat, sloped or curved front, sliding doors behind, a canopy with its light, shelves; on each
  level pizzas (crust, cheese, pepperoni), trays of fried snacks, or steamed buns by the row.
- **Food** has its own material, `food` (mottled browning, a lumpy relief, a soft sheen), tinted per
  item: patties, the trompo's meat and pineapple, popcorn, shaved ice and syrup, oden in broth,
  yakitori on skewers over glowing charcoal.
- **L1:** a turned part becomes one cylinder at its widest (four sides when small), a thin rod a
  square bar, food inside glass one block a level; small parts wholly inside the outline are dropped.
  A lathe's centre is snapped just off the checker's 0.1 mm weld grid, so float noise never splits a
  corner in two.
- **Budget** per kind, from 2,000 / 400 (register) to 12,000 / 900 (hot-snack case).

## 7. Real dimensions

Every dimension comes from real furniture. The checker measures these from the geometry, not from the
spec.

| Thing | Range (m) |
|---|---|
| Dining chair seat height | 0.43–0.48 |
| Seat depth / width | 0.40–0.46 / 0.42–0.50 |
| Counter stool seat (for a 0.91 counter) | 0.61–0.66 |
| Bar stool seat (for a 1.05 bar) | 0.74–0.79 |
| Footrest below the seat | 0.40–0.50 |
| Dining table top | 0.72–0.76 |
| Counter-height table / bar table | 0.89–0.94 / 1.02–1.07 |
| Low table (chabudai) | 0.30–0.36 |
| Service counter top | 0.90–0.97 |
| Bar top | 1.04–1.10; foot rail 0.18–0.23 up, 0.15–0.22 out from the front |
| Booth seat height / depth | 0.43–0.47 / 0.43–0.50; back to 0.95–1.25 |
| Booth table width (between benches) | 0.60–0.76 |
| Two-top / four-top table | 0.60–0.76 square / 0.76–0.91 square |
| Vending machine | 1.83 high, about 1.0 wide, 0.76–0.90 deep |
| ATM card slot / screen middle | 1.00–1.20 / 1.15–1.40 |
| Arcade upright | 1.70–1.90 high; control panel 0.90–1.00 |
| Clothing rail | single 1.30–1.70; double 1.00 and 1.85 |
| Liquor shelf pitch | 0.30–0.40 |
| Refrigerated cases (h × d) | reach-in 2.05–2.30 × 0.75–0.95; upright 1.90–2.05 × 0.60–0.72; multideck 1.85–2.10 × 0.80–0.95; chest freezer 0.82–0.90 × 0.85–1.00 |
| Counter kit (w × d × h) | espresso 0.48–1.05 × 0.50–0.60 × 0.45–0.55; grinder 0.18–0.24 × 0.30–0.40 × 0.50–0.70; slicer 0.50–0.65 × 0.45–0.55 × 0.42–0.50; griddle 0.60–1.20 × 0.55–0.70 × 0.36–0.42; register 0.38–0.45 × 0.42–0.50 × 0.38–0.46 |
| Counter kit, warm cases | slice warmer 0.55–0.80 × 0.45–0.55 × 0.50–0.75; hot-snack case 0.60–0.90 × 0.45–0.55 × 0.55–0.70; bun steamer 0.50–0.70 × 0.40–0.50 × 0.50–0.65 |
| Counter kit, Japan | oden well 0.45–0.70 × 0.30–0.40 × 0.18–0.24; rice cooker 0.40–0.55 × 0.36–0.50 × 0.30–0.42; yakitori grill 0.60–1.00 × 0.22–0.30 × 0.18–0.25; shaved-ice machine 0.30–0.40 square × 0.45–0.60 |
| Floor kit (w × d × h) | deck oven 1.00–1.60 × 0.80–1.00 × 1.40–1.85; floor fryer 0.38–0.50 × 0.75–0.85 × 1.10–1.20 (tank 0.90); soft-serve 0.50–0.65 × 0.70–0.90 × 1.45–1.60; noodle boiler 0.45–0.75 × 0.60–0.75 × 1.00–1.10 (top 0.83); offset smoker 1.40–2.00 × 0.60–0.80 × 1.30–1.60 |
| Wall hood | 1.20–3.00 wide, 0.90–1.20 deep, 0.50–0.65 tall, bottom edge 2.00 up |

## 8. Little details: what L0 must have

Everything in REGION_PACK_GUIDE.md 8b applies: all sides, everything it is made of, facing the right
way, standing on something. For furniture also:

- **No hard box edges.** Every edge you can see is rounded or chamfered (2–6 mm on wood and metal,
  more on upholstery). Only glass panes and thin sheet metal may be sharp.
- **Joinery and fixings:** aprons and stretchers on wood tables and chairs; welds and end caps on
  metal tube; bolts where a seat meets its post; brackets under a foot rail.
- **Feet:** every leg ends in a glide, a cap or a caster.
- **Upholstery:** piping along the seams, stitch lines (in the relief), buttons in button tufting,
  channels in channel tufting, a little sag in the cushion's top.
- **Hardware:** handles, hinges, locks, coin slots, screws on panels.
- **Wear, lightly:** edge wear on wood and paint, a scuffed kick plate. Never dirt everywhere.
- **Each family's own list** (`details(spec)`): the checker fails a spec that is missing one.

## 9. The checker

`node tests/furniture-check.mjs` builds, for every family: every option of every slot (the rest at
the defaults), every style's defaults, and 200 seeded rolls; each at L0 and L1. It runs these checks
and fails on any breach, printing the family, spec, check and where:

| # | Check | Fails when |
|---|---|---|
| F1 | Finite, not degenerate | Any NaN, or a triangle under 1e-8 m² |
| F2 | Facing | A stored normal is more than 90° from the triangle's own face normal |
| F3 | Closed | A part marked solid has an edge used by other than two triangles (corners welded at 0.1 mm) |
| F4 | On the floor | The lowest point is not 0 ± 1 mm (wall-hung pieces: their back not on the wall plane) |
| F5 | Stable | The center of mass falls outside the feet's support polygon, or within 2 cm of its edge |
| F6 | Nothing floating | The parts don't form one connected piece that touches the floor or wall (touching: within 1.5 mm). A loose item (a bottle, a garment) must rest on a top or hang from a rail |
| F7 | No z-fighting, no buried parts | Two parts have overlapping faces facing the same way with every corner within 0.3 mm of the other's plane, or a part's corners lie deeper than 5 mm inside a solid part (20 mm at a declared joint) |
| F8 | Real size | Any dimension of section 7 falls outside its range, measured from the geometry (to 1 mm at L0, 1 cm at L1) |
| F9 | Honest anchors | A seat anchor has no upward face under it within 1 cm, or has something within 10 cm of it sideways and 5–60 cm above it; a surface or shelf anchor isn't over its top, or lacks headroom for what it holds |
| F10 | Levels agree | L1's bounds differ from L0's by more than 2 cm on any axis; L1 has more than a quarter of L0's triangles; either is over its budget (section 5) |
| F11 | Materials | A triangle has no material, a material is unknown, or a material lacks a painter, relief or finish |
| F12 | Thin and sliver | A solid part thinner than 3 mm (decals excepted), or a triangle with an aspect over 200:1 |
| F13 | Rounded edges | An L0 box over 2 cm in every direction is drawn with no rounding, unless marked sharp |
| F14 | Required details | A detail in the family's `details(spec)` has no part drawn under its name |
| F15 | Collision | The collision boxes miss more than 2% of the L0 corners by over 1 cm, or reach more than 2 cm past the bounds |
| F16 | Same spec, same mesh | Two builds of one spec differ by one vertex |
| F17 | Rules hold | A roll breaks a rule, a rule lets a known-bad combination through, or an option is never rolled in 2,000 rolls |

Flags: `--quick` (40 rolls), `--rolls N`, `--verbose` (every failure, not the first six), and
family names to check only those. Before a family is called done, run `--rolls 600` too: rare rolls
find what 200 miss.

It ends with a table per family: specs built, triangles at L0 and L1 (smallest, median, largest), and
the failures. Run it after every change to a family, and before every commit that touches one.

## 10. Review shots

`node tests/furniture-sheet.mjs <family> [slot] [--from i --to j] [--style s] [--lod 1]` renders each option set on a plain floor, from the four
views of the review protocol: straight on, oblique, raking light, close. A contact sheet goes to
`tests/out/furniture-<family>.png`. Before calling a family done, look at every shot against
section 8 and the defect list: floating, clipping, missing sides, hard edges, wrong scale, texture
stretching, flat-looking normals, wrong grain direction.

## 11. From catalog to interiors (after the catalog)

- **Recipes** per trade (diner, cafe, konbini, ramen, fast food, bar, pizzeria, takeout, ice cream,
  donuts, izakaya, and more): the floor, the wall finish, the counter run along the back, the seating
  zone toward the window, a clear path from the door to the counter, the back-of-house door. Each
  slot names a family and a style, and the recipe rolls the rest.
- **The shell:** real walls with thickness, the floor, a ceiling with its lights; the kitchen behind
  a door (or a noren) with a short stub room. Upper floors stay painted.
- **The swap:** modelled within about 40 m, painted beyond it, from the same seed and trade.
- **Doors:** **E** opens and closes a door in Walk Around; glass doors, automatic sliding doors and
  konbini doors open by themselves as you walk up.
- **Seats** carry sit anchors (F9) for Walk Around's sit and stand clips, and for placed people later.
- **Export:** the world format gains `interior` (room, door, recipe, the specs placed), so Godot
  builds the same room.
- **Later:** an interior designer for moving pieces and picking options.

## 12. Checklist for a family

- [ ] Real references gathered; dimensions in section 7 (add rows for the family)
- [ ] Skeleton, slots, options, rules, styles, palettes, `details(spec)`
- [ ] Every material it uses exists with painter, relief, finish and tinting
- [ ] L0 and L1 both built by the one builder; budgets met
- [ ] Metadata: footprint, height, anchors (seats, surfaces, shelves, rails), collision boxes, clearances
- [ ] `node tests/furniture-check.mjs <family>` passes with no failures
- [ ] Review shots taken and looked at against section 8
- [ ] Section 13 updated; tests/README.md updated if a test was added

## 13. Catalog status

| Order | Family | Status |
|---|---|---|
| 0 | meshkit (shared builder), materials, checker | Done |
| 1 | Chairs and stools | Done: 707 specs pass at 600 rolls; L0 1,344–2,984 triangles, L1 120–400 |
| 2 | Tables | Done: 688 specs pass at 600 rolls; L0 620–2,208 triangles, L1 136–288 |
| 3 | Floors | Done: 16 patterns, 696 specs pass at 600 rolls |
| 4 | Counters | Done: 7 styles; straight and L, hatch, pastry case, foot rail |
| 5 | Shelving | Done: 6 kinds, 8 kinds of stock, 6 styles |
| 6 | Refrigerated cases | Done: reach-in, multideck, chest, upright; 4 styles |
| 7 | Food equipment and counter fittings | Done: 20 kinds, 12 trade styles |
| — | Everything after food equipment | In the order in section 14.1 |
| 5 | Seated booths | Planned |
| 6 | Bars | Planned |
| 7 | Alcohol on shelves | Planned |
| 8 | Vending machines | Planned |
| 9 | ATMs | Planned |
| 10 | Arcade machines | Planned |
| 11 | Clothing racks | Planned |

## 14. What the regional packs need (audit 2026-12-17)

Every pack was gone through for what its enterable trades need: FURNITURE_PACK_NEEDS_US.md (17
US groups) and FURNITURE_PACK_NEEDS_JP.md (Tokyo, Okinawa, rural Japan). Both list pieces per
pack with slots and rough sizes, marking with (s) what the pack data doesn't carry yet. Their
dimensions are typical sizes, not checked: check them against references before they go into
section 7.

What they found: the largest gaps are not regional. Shop shelving, refrigerated cases and food
equipment are needed in nearly every pack on both sides, so they come before the regional sets.
The regional pieces are mostly new options on shared families (a log bar front, saddle stools,
rattan chairs, an awamori bottle), plus a handful of single-place families (slot machines,
pachinko islands, a bandstand).

### 14.1 Build order (replaces section 13's order after counters)

| # | Family | Packs (US + JP) | Notes |
|---|---|---|---|
| 1 | Counters (in progress) | all | later options: `checkout` (belt, basket rest), `standing` (top 1.00–1.05; new section 7 row), `ledge` (raised serving ledge), carry-out barrier with a turntable pass, walk-up window, teller grille |
| 2 | Shelving | 37 + 15 | gondola wall and island, end cap, drug-store tall bay, magazine rack, stepped display, hira-dai platform; goods as fill |
| 3 | Refrigerated cases | most + 15 | reach-in door wall, open multideck, chest freezer, one-door upright |
| 4 | Food equipment and counter fittings | 37 + 15 | one family of loose kit: espresso, grinder, slice warmer, deck oven, slicer, griddle, fryer, trompo, soft-serve, shaved ice, popcorn, smoker, register, hot-snack case, oden well, bun case, rice cooker, noodle boiler, yakitori grill, hood |
| 5 | Display cases | 25 + 13 | plastic-food sample case (seen from the street: L1 matters), jewelry case, gallery plinth, wall glass case. (Deli and pastry cases are the counter's `case` front.) |
| 6 | Seated booths | as planned | |
| 7 | Bars | 9 + Okinawa | fronts: carved mirrored back bar, log, tile; wall of taps; island and horseshoe layouts |
| 8 | Alcohol on shelves | as planned | bottles `awamori-1.8`, `kame-jar`, `komodaru` |
| 9 | Vending, ATMs and kiosks | as planned + 15 | vending `ticket` (meal tickets), `change`, `detergent`; kiosk copier and payment terminal |
| 10 | Table dressing | most + 14 | condiment caddies (US, Japanese, Okinawan), menu stand, napkin box, call button |
| 11 | Wall decor and ceiling fixtures | 25 + 9 | TV on a bracket, neon, menu board, mounted head, nautical gear, wall instruments; fans, antler chandelier, lanterns, billiard lamp, pendants |
| 12 | Lounge seating; chair kinds | 27 + 10 | sofa, club chair, Adirondack (replaces the garden.js one), peacock, log; chair kinds `floor` (zabuton, zaisu) and `bench`; frames wrought iron, rattan, log, equipal, captain's |
| 13 | Salon and laundry | 25 + 4 | barber and styling chair, shampoo bowl, manicure and pedicure; washers, dryers, folding table, cleaner's conveyor, massage chair |
| 14 | Lockers and partitions | JP 11 + 9 | getabako, slipper rack, coin and clothes lockers; noren, sudare, shoji, lattice |
| 15 | Floor options | JP 11 | `agari-kamachi` step edge with a step stone, `pit` (horigotatsu), pachinko carpet colorway |
| 16 | Games | 9 + 5 + LV | bar games (pool, shuffleboard, darts); arcade kinds (jukebox, rhythm, purikura, crane); pachinko islands (machine, island row, end cap, ball box, prize counter); slot machine banks and gaming tables (Las Vegas) |
| 17 | Single-place sets | 1–8 each | stage and instruments (New Orleans, Okinawa min'yo), hearth (Jackson Hole), gear racks (ski, surf, saddle, dive), bulk goods and market stands, live tank, dim sum carts, brewing tanks, bathhouse fittings |

### 14.2 Data to fix before recipes

The JP audit found buildings that would roll the wrong recipe today (the painted rooms in
js/view3d.js `jpRoom`): the roadside konbini, the sento and bathhouse, coin laundry, bowling,
Okinawa A-sign bars, Japanese bookshops and hotels. US data has no pub (Boston), jazz club,
juice bar or laundromat trade, so those pieces wait for a trade that carries them.
