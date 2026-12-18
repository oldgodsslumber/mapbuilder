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
| Metal | Chrome, brushed stainless, powder-coated steel, black iron, brass, aluminum, galvanized (zinc spangle), treadplate (diamond lozenges in the relief) |
| Upholstery | Smooth vinyl, quilted vinyl, fabric (tweed), velvet, leather |
| Woven | Rattan and cane weave, tatami |
| Stone and tile | White marble, green marble, granite, terrazzo, ceramic tile, glazed subway tile, penny tile, quarry tile |
| Glass | Clear, frosted, tinted, mirror |
| Other | Molded plastic, glossy plastic, rubber, felt, cardboard, paper (labels, menus), screen (lit), liquids (in bottles), cork (pitted granules), fiberglass (glossy resin, faint weave) |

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

As built (js/furnish-bars.js; it borrows `F.kitTools` and the shelving's stocker), two families:

**The front bar** (id `bar`):

- **Slots:** plan (straight, L, U, island), front (panelled, tufted, tile, corrugated, log), top
  (wood, zinc, granite, marble), armrest (none, padded), rail (brass, steel), under (coolers,
  stations), taps (none, tower), species. Dims: length (the main run, 1.8–4.8; a U 3.0–4.8, so
  its underbars keep an aisle; an island 5.2–6.4, its well holding a liquor display), side (each
  side run: an L's 1.6–4.8, as long as its main run, a U's 1.6–2.8, an island's 4.4–5.0), topH
  (1.04–1.10), handles (2–8 on a tower).
- **Hollow:** an L, U or island returns `meta.hollow`. Its collision boxes are its runs' own,
  holding the rail and top, not one box round its outline, so the staff's well inside is floor.
- **Rules:** a log front has a wood top; a tin front has a wood or zinc top; a tufted front has a
  wood or stone top; a zinc top has no armrest.
- **Styles:** tavern, pub, dive, saloon, supperclub, cantina, sports.
- **Section:** the die wall at v 0 (the customer face) to 0.14; the top from 0.25 out over the
  customers' knees to 0.32 in; the underbar on the staff side to 0.95 deep, its work top at 0.84.
- **Plan:** each side is a segment on its own right-handed frame (u along it, v to the staff side).
  The main run owns its corners: a side's die starts behind the main die, and its top meets the
  main top's staff edge. An island's back run closes the sides, and its right side ends in a
  lift-up flap on brass hinges over a gap in the die.
- **Fronts:** raised panels between stiles and rails; a buttoned leather pad on a wood band; tile;
  galvanized ribs; half logs (one block at L1, since six-sided logs would meet flat on flat).
- **Underbar:** bays of 0.6 m. Either all cooler doors, or stations cycling along the whole bar:
  an ice well (stainless walls, ice), a sink with a gooseneck tap, a cooler. The speed rail of
  bottles hangs on a well's staff face.
- **Foot rail and armrest:** each is one mitered sweep round the customer side, so corners join;
  a closed loop on an island. Brackets run from a plate into the front's surface (the plate's
  depth depends on the front), or into a log.
- **Tap tower:** a post on a foot and a T bar on the main top. Faucets, spouts and handles face
  the staff side, over a drip tray.
- **Collision:** a box per segment, one for the rail, one for what stands on the top.
- **Budget:** 3,500 a meter of run, plus 2,000, plus 3,000 with a tower; L1 a tenth.

**The back bar** (id `backbar`), against the wall, front toward -y:

- **Slots:** kind (mirror, stepped, lit, cabinet, carved, taps), base (doors, coolers), finish
  (wood, black), counter (wood, granite, marble), light (none, led), species. Dims: length
  1.8–4.8, depth 0.5–0.6, height by kind (section 7).
- **Rules:** a carved bar is wood; lit shelves have the LED; no strip lights on a carved or tap
  back bar.
- **Styles:** tavern, saloon, cocktail, dive, sports, hotel.
- **Base:** a kick, a carcass, and doors with raised panels and brass knobs (or stainless cooler
  doors), under a counter at 0.92.
- **Kinds:** mirror is mirrored bays between stiles, with wood shelves; lit is a glowing back
  with glass shelves; stepped is three steps of bottles and a top shelf on two posts; cabinet is
  glass-door cabinets on the counter; carved is turned columns on plinths, arched mirrors framed
  by a mitered molding, and a cornice with dentils; taps is a stainless band of faucets over a
  drip trough, a shelf of liquor over the faucets, and a beer board above that where the height leaves room. The bottom row of bottles stands on the counter. Shelves stop
  at the mirror's face.
- **Bottles** come from the shelving's stocker (liquor) until the alcohol family (8) brings the
  bottle library.

### 6.6 Seated booths

- **Layout:** single bench against a wall*, back-to-back double, corner (L), U.
- **Back:** plain, channel-tufted*, button-tufted, wood slat, high back with a coat hook.
- **Seat:** a padded cushion with piping*, a bench of wood.
- **Base:** wood kick*, chrome kick.
- **Top of the back:** plain*, a wood cap, a glass divider, a planter.
- **Length:** for 2 or 3 people a side.
- **Table:** chosen from 6.3 (wall bracket or pedestal) by the recipe, never built into the booth.

As built (js/furnish-booths.js, id `booth`; it borrows `F.kitTools`):

- **Slots:** layout (single, double, corner, u), back (plain, channel, button, slat, high), seat
  (cushion, wood), kick (wood, chrome), cap (plain, wood, glass, planter), people (2, 3 on the main
  bench; a side bench of a corner or U seats 2), cover, piping, species. Dims: `per` (0.55–0.65 m of
  bench a person), `depth` (seat depth 0.43–0.50), `seatH` (0.43–0.47), `h` (the back: 0.95–1.10, a
  high back 1.15–1.25).
- **Rules:** a tufted back needs a cushion; slat backs only run straight (single or double); a glass
  divider or planter tops a back-to-back pair only, and never a high back; piping only on a vinyl or
  leather cushion.
- **Styles:** diner, fastfood, cafe, pub, steakhouse, izakaya, famires.
- **One section for every bench:** a recessed kick, a seat platform (upholstered under a cushion), a
  flat cushion with a rounded edge (a booth's cushion is taut: its top is the sit height), and a back
  pad leaning back 10 degrees from the seat to the back panel. The panel runs from the floor to the
  top. End panels, sloped at the front, close each free end of a bench.
- **Corners:** the main bench's seat runs into the corner, and the side bench's seat stops at its
  front. A padded block fills the corner between the two leaning pads.
- **Backs:** channel is vertical crowned rolls (one pad at L1); button is darker buttons in a diamond
  grid; slat is wood slats on two leaning posts; high is a taller pad with a brass coat hook on each
  end panel.
- **Long tops** (the cushion, the pad) are filled with the slab's `inset` band and fan, not rings,
  so a 2 m cushion makes no slivers. That is also why they are flat: a crown can't be drawn on a fan.
- **Meta:** one seat anchor a person, facing out from the back; a seat-height and a back-height
  probe; `collideSplit` just over the seat.
- **Budget:** 5,000 / 500 a bench.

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

As built (js/furnish-vending.js; it borrows `F.kitTools`), two families. The close-props machine stays
in close-props.js for now; the catalog's `vending` replaces it when interiors roll their own.

- **`vending`:** `kind` drinks, snacks, coffee, capsule, ice, ticket (meal tickets), change,
  detergent, cigarette; `lit`; `pay` coins, notes, card; `bin` (drinks only). Styles street, office,
  gacha, shokken, laundry, motel, period. A machine with goods behind glass is not a solid block:
  `shell()` builds walls round a real recess (sides, the part under and over it, a back), and the
  glass sits in the front's plane, 4 mm each way. The goods stand on shelves that touch the sides
  and the back. A snack coil starts 8 cm behind the glass and the bag stands in front of it, so the
  wire never runs through the bag. Capsule machines are a bank of units, 2 high, each hollow, with
  capsules piled in columns. The money column (`pay()`) takes any front plane: the ice machine's
  sits on its door. L1 keeps the outline and the big faces only (a name list, `KEEP`); small
  fittings that stand proud are kept short so L1's outline stays within 2 cm.
- **`kiosk`:** `kind` atm-wall (a fascia; its back is the wall), atm-lobby, atm-drive (on a curbed
  island with bollards), copier (paper trays, glass, lid, sloped panel, exit tray; `coinbox` beside
  it), terminal (ticket and payment), photo (printer with a tray and a card slot). Styles bank,
  konbini, photo.

### 6.10 Arcade machines

- **Kind:** upright cabinet*, sit-down Japanese candy cabinet, driving cabinet with a seat, crane
  (claw) machine, pinball, photo booth, medal pusher.
- **Cabinet:** side art color, a marquee (lit), the screen bezel, the control panel (one or two
  players, joystick and buttons, or a wheel and pedals), the coin door, the kick plate.
- **Crane:** the glass box, the claw on its gantry, prizes piled in the pit, the prize chute.

As built (js/furnish-arcade.js, id `arcade`), part of family 16 from section 14.1. The player stands
at -y. Slot `players` (one or two) sets the controls on the video cabinets. Art is shapes and glow
colors, never a real title. Styles arcade, gamecenter, bar, diner.

- `upright`: side panels shaped as one convex prism each (in the art color), a black body behind,
  the screen leaning back in its bezel from the control panel up into the lit marquee box, a coin
  door and a kick plate.
- `candy`: the Japanese sit-down cabinet, one shaped body with its screen face sloping back, a
  control deck in front and a coin door below it.
- `driving`: the cabinet at the back, a dash with the wheel and its column, pedals, and a bucket
  seat (an anchor in `meta.seats` facing +y), all on one platform.
- `crane`: the base cabinet, glass panes between four posts, a lit top, the claw hanging from its
  carriage, the chute in the front-left corner, prizes heaped on the pit floor (plush and boxes;
  one block at L1) and a control ledge.
- `pinball`: the cabinet sloping up toward the back on four legs, glass over the playfield, the
  lockdown bar, the backbox with its lit translite, plunger, flipper buttons and coin door.
- `purikura`: the booth with its curtained front, a lit header, side art and the editing station
  standing against its right side.
- `pusher`: a long base with a medal tray per station, sloping glass over the field, a lit canopy
  and a dome.
- `jukebox`: an arch-topped body (a slab in the front plane), two lit bubble tubes following the
  arch, the window, the grille and a row of selection buttons.
- `rhythm`: a stage with one or two pads (lit arrow panels), a safety bar behind each pad, and the
  cabinet with its screen between speaker columns under a marquee.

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

As built (js/furnish-alcohol.js; it borrows `F.kitTools`):

- **The bottle library** (`F.bottle(m, name, kind, foot, rng, axis, scale, lite)`), `F.BOTTLE`
  holding the kinds: wine, round, square, gin, decanter, isshobin, yongobin (720 ml), awamori,
  beer, can, shochu. Each kind is a profile (as fractions of its height and radius), its sides (4
  square, 6 for gin), the glass colors, the liquids and the cap (foil, screw, crown, stopper). A
  bottle is drawn as its glass (open, `solid: false`), a label band in the outer skin, the liquid
  to a fill line inside (1 mm off the foot, so it touches without a shared plane), and the cap.
  Labels are colors from a made-up palette, never a brand. `lite` draws glass and cap only, for a
  bottle seen end on.
- **`F.bottleRun`** fills a shelf with a mix (bar, liquor, wine, sake, izakaya, awamori, beer):
  three kinds a run in facings, a gap now and then, each scaled down to fit the shelf's height. A
  bottle too deep for the shelf is skipped. L1 is one block round the run. The back bar uses it
  when the library is loaded, and the stocker's bottles otherwise.
- **The arrangements** (id `liquor`): kind (wall, rack, crates, kame, komodaru), mix, frame (wood,
  black), crate (beer, sake), species. A wall of shelves at a 0.36 pitch; a cubby wine rack, its
  bottles lying neck out (lite, resting on their flats; at L1 the inner uprights go and each row
  is one block); beer or sake crates stacked two or three high, with hand holes, bottles in the top
  crate; awamori kame jars, lidded and labelled, on a platform; komodaru (straw barrels with rope
  rings) stacked 3, 2, 1 on a low rack.
- **Rules:** a rack holds wine; crates hold beer or sake, in their own crate; kame jars are awamori;
  komodaru are sake; beer never goes on a wall unit.
- **Styles:** bar, liquorstore, wineshop, sakaya, izakaya, okinawa.
- **Budget:** a rack 6,000 plus 200 a cell (L1 600 plus 12); the others by kind, scaled by width
  over 1.2 m.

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

### 6.15 Display cases

As built (js/furnish-display.js, id `display`), family 5 from section 14.1. It loads after
js/furnish-equipment.js and borrows its part tools (`F.kitTools`: box, lathe, rod, knob, foot,
corners, tslab).

- **Slots:** kind (sample, jewelry, tower, wall, plinth), base (wood, black, white, steel, stone),
  front (box, sloped), goods (food, jewelry, figurines, crafts, art), vitrine (none, acrylic),
  species. Rules: each kind shows only its own goods; only the sample case has a sloped front;
  only a plinth carries a vitrine, and a plinth is painted or wood; a sample case stands outside, so
  its base is never white. Deli and pastry cases are the counter's `case` front, not this family.
- **Styles:** shokudo (sample), pawn, jeweler, gifts, crafts, antiques, gallery.
- **Sample case:** the plastic-food window outside a Japanese restaurant. Colored risers stand side by
  side on the steps, and each carries a dish with a price card: ramen or udon bowls (soup, chashu, half
  an egg, nori), set meals on trays, parfaits. Seen from the street, so at L1 every dish is still
  there as one turned shape at its outline.
- **Jewelry:** the counter showcase of a jeweler or pawn shop. A glass top on a cloth deck, with ring
  trays, watches on cushions and busts with necklaces. Sliding doors at the back, with a lock on one
  door.
- **Tower and wall case:** glass shelves of vases, bowls, plates on wire stands and kokeshi dolls
  (body, big head, hair cap). The wall case has a cupboard below and a solid back, and stands on the
  floor against a wall. Every kind is `mount: floor`.
- **Plinth:** a gallery block (`D = W`) with one piece on top, under an optional acrylic vitrine.
- **Glass** panes are `solid: false`, so the goods behind them don't count as buried, and they stop
  1 mm short of the posts.
- **Budget** per kind, from 3,000 / 300 (plinth) to 16,000 / 1,500 (sample case).

### 6.16 Table dressing

As built (js/furnish-dressing.js, id `dressing`), family 10 from section 14.1: the small things on a
table or a counter, each standing on z = 0 (`meta.mount: 'surface'`, `meta.top`).

- **Kinds:** caddy, napkin (dispenser), menu (stand), call (button), tissue (box), jug (water jug and a
  stack of cups), chopsticks (box with its lid tipped back), roll (paper-towel holder), susan (lazy
  susan; `w` is its diameter), number (table number).
- **Caddy sets** (`set`): diner, us, japan, ramen, okinawa, bbq, taqueria, pizzeria; trays wire, wood,
  plastic, steel, lacquer. A caddy's w, d and h are rolled from its set (`setSize`), so the set
  always fits one row with 5–20 mm between pieces; US trays carry a center handle over the row.
- **Condiments** (`ITEM`): a body of revolution and a cap. Glass shows a fill inside it (1 mm above
  the foot, 1.5 mm in); caps are named `cap.N` because F14 matches names from the start.
- A stack of cups is one body with a rim every 12 mm, not nested cups. The paper roll is a ring whose
  core rests on its rod. L1 of the small pieces is one block in their outline (the 1:4 rule leaves
  nothing else for a 70-triangle piece).

### 6.17 Wall decor and ceiling fixtures

As built (js/furnish-decor.js), family 11 from section 14.1. Both families set `meta.wall` (no F4/F5)
and mark the mounting part `wall`, so F6 grounds through it; `meta.mount` is `wall` or `ceiling`.

- **`walldecor`** (back on the plane y = d/2; z from its bottom edge): tv (a dark screen on a bracket
  arm), neon (tubes on standoffs in front of a clear backer; `neon` shapes cocktail, star, arrow,
  wave, diamond, moon, mug: shapes, never words), menuboard (`board` chalk, lit, letter: lines and
  prices as 4 mm strips), head (`head` deer with antlers, longhorn, a sport fish on a long plaque),
  wheel (spokes stop in the rim, the handles start in it), lifering (eight arcs, white and red, 1 mm
  apart, each touching the wall), guitar and sanshin (hung by the head on a hook), clock (a back,
  a bezel ring, the face inside it), frame (a print with blocks of color on a grid). Round pieces take
  their height from their width.
- **`ceiling`** (top on the plane z = h, the ceiling; z = 0 its lowest point): fan, chandelier
  (antlers with candle lights), lantern (a ribbed paper lantern), billiard (a bar on two cords, three
  shades), pendant (`shade` dome, cone, globe, cage). Round fixtures take their depth from their width.
- The L1 mounted head uses a three-point cone for the neck, not the kit lathe (which turns into a
  cylinder at the widest radius and would swallow the horns).
- **Lit materials take the part's color** (furnish.js `F.material`): the emissive glow is multiplied
  by the vertex color, so a dark screen stays dark and a pink neon tube glows pink.

### 6.18 Lounge seating

As built (js/furnish-lounge.js, id `lounge`), family 12 from section 14.1. Every seat carries an
anchor (`meta.seats`) on its cushion or board; `sh` is the seat height.

- **Upholstered** (sofa 3 seats, loveseat 2, club 1): legs `taper`, `bun`, `metal` or a `skirt`; arms
  `rolled` (a roll sitting 16 mm into a lower arm block, never a box inside a cylinder) or `track`;
  seat and back cushions are rounded slabs (`cushion()`), the back cushion leaning on the back frame,
  its foot just on the seat cushion (6 mm at L0, 14 mm at L1, where its edges are square).
- **Adirondack:** sloping rails, seat slats riding on them, five back slats on one slope (an arched
  top), an upper rail and arm posts (L0), wide arms on the front legs; `finish` paints it. L1 is one
  seat board and one back board.
- **Peacock:** hourglass base, round seat and cushion, a fan leaning back 10 degrees with a cane rim
  (offset 12 mm out, open along the bottom) and ribs; L1 grows the fan to the rim's outline.
- **Log:** round logs whose rails sink 15 mm into the legs; side rails carry a split-log seat that
  spans them between the legs; L1 logs are boxes (they are all square to the axes).
- **Equipal:** a cedar drum, a leather seat, a curved leather back (a swept band round the rear).
- **Bench:** a plank on two slab legs with a stretcher; `back: slat` adds posts and two slats.
- **Zabuton** (a floor cushion with tufts) and **zaisu** (a lacquered floor frame, its back leaning
  18 degrees, a cushion on it).
- **Side-chair frames** (js/furnish-frames.js, id `frames`): the frames from row 12 are their own
  family, not `chair` options, because each frame is the whole design. `bistro` (wrought iron: round
  seat, splayed rod legs on small feet, a ring through them, a hoop back with three bars and two
  scrolls; `finish` black, white or green), `rattan` (bentwood: the rear legs and back hoop are one
  bent pole, a cane seat on a pole ring), `log` (pine logs, a split-log seat on side rails, two back
  rails), `equipal` (the drum chair with a taller back) and `captain` (a seat on turned splayed legs,
  an H stretcher, spindles carrying a horseshoe arm rail; `species`).

### 6.19 Salon and laundry

As built (js/furnish-salon.js), family 13 from section 14.1. Two families; unnamed brands only.

- **Salon** (id `salon`; slots `cover`, `metal`; styles barber, salon, nails, relax):
  - `barber` and `styling` share one hydraulic chair: a disc base, a column, a seat pan on two rails
    that carry the arm posts, a padded seat and a back leaning 12 degrees. The barber chair adds a
    headrest on a post and a footrest plate on struts; the styling chair has a footrest ring with
    spokes (their inner ends move out at L1, where the column is lathed to its widest radius).
  - `shampoo`: a cabinet with a tilted basin and its rubber neck rest on the rim, a faucet; the chair
    reclines toward the basin but stops 8 cm short of the cabinet.
  - `manicure`: a table with a drawer box, a clamp lamp on an arm and a hand rest.
  - `pedicure`: a raised base with a step, the foot basin in the step, an armchair on top (the back
    sits between the arms).
  - `station`: a drawer counter with a mirror panel above it.
  - `massage`: a plinth between two arm enclosures, a deep seat, a tall back and a sloping leg rest.
  - Every chair writes its seat anchor to `meta.seats`.
- **Laundry** (id `laundry`; slots `coin`, `shelf`; styles laundromat, home, cleaners):
  - `front`, `dryer` and `stack` (a washer with a dryer on it) share one machine: a cabinet on a toe
    kick, a control band, a round door bezel with its porthole glass, a knob and, at L0, a readout. A
    laundromat adds a coin box on the band.
  - `top`: a top loader with a lid and a rear console; with a coin box it has two knobs, not three.
  - `folding`: a laminate top on steel legs, either side rails or a wire shelf with laundry baskets.
  - `conveyor`: the dry cleaner's oval rail on two end posts, bagged garments on hooks along both
    straight runs (its straights are split every 15 cm so their triangles are not slivers). L1 draws
    each run of garments as one block.

### 6.20 Lockers and partitions

As built (js/furnish-lockers.js), family 14 from section 14.1. Two families.

- **Lockers** (id `lockers`, on the floor; slot `tier`; styles genkan, sento, station, gym): every
  kind but the slipper rack is a carcass on a set-back plinth with a plane of doors 5 mm apart.
  - `getabako`: a wooden grid of small doors, each with its wooden key tag and a brass number plate.
  - `slipper`: an open rack, the shelves sloping down to the front, pairs of slippers lying on them.
  - `coin`: steel, columns of mixed door sizes (0.3, 0.45 and 0.9 m) from a stream of their own, a
    lock with a coin box on each door.
  - `clothes`: tall vented doors, one tier or two (`tier`), each with a handle and a number plate.
  - L1 is the carcass and one panel for the doors.
- **Partitions** (id `partition`; slot `panels`; styles shop, washitsu, izakaya):
  - `noren` hangs on a wall (`meta.wall`): brackets, a rod, two to four cloth panels on loops, and an
    emblem: a disc on the middle panel, or two halves on the middle pair when the count is even.
  - `sudare` hangs on a wall: a valance, the blind, two cords and a bottom bar.
  - `shoji` (one leaf, or two past 1.1 m) and `lattice` stand on two feet. The shoji's kumiko are
    vertical bars deeper than the horizontal ones, so their fronts never share a plane.

### 6.21 Floor options

As built (js/furnish-floors.js, the `floor` family), family 15 from section 14.1:

- **`carpet-loud`**: the pachinko or slot-parlor carpet, a pattern with four colorways (crimson and
  gold, plum and teal, navy and orange, black and neon). A repeat of diamonds, rings and dots under
  pile noise. Its trims follow the carpet rules (a threshold strip; a cove or wood base). Style
  `pachinko`.
- **`stepstone: stone`** (raised floors only): the kutsunugi-ishi, a granite block on the doma in
  front of the kamachi (the step nosing), about half the rise high, with a surface on top.
- **`pit: horigotatsu`** (raised floors only): a 1.0 m by 0.6 m hole in the platform. The body and
  the floor over it become four pieces around the hole, a wood board lines the pit's floor up to
  0.42 m below the top, and the platform's surfaces are the pieces either side. The low table over
  it comes from the tables family. Style `zashiki`.

### 6.22 Bar games, pachinko and casino

As built (js/furnish-games.js), the rest of family 16 from section 14.1. Three families; the player
stands at -y; glow colors, never a real title or brand.

- **Bar games** (id `bargame`; styles bar, arcade, rec):
  - `pool`: a cloth bed, wood rails (the short rails 1 mm under the long ones so their tops never share
    a plane), felt cushions, six pocket mouths, sights, an apron, turned legs (six past 2.5 m), and a
    racked triangle with the cue ball.
  - `shuffleboard`: a long cabinet on legs, the playfield between dark gutters, scoring lines, pucks.
  - `airhockey`: a body on legs, a white rink inside its rails, goal slots, mallets and a puck.
  - `darts` (on a wall): a cabinet with its doors open flat against the wall, and the board. The board
    is rings of color, each a closed annulus with its caps off, 1.2 mm apart, so the black shows
    between them like the wire.
  - `edarts`: a tall cabinet with the board at 1.73 m to the bull, a screen, a coin panel and a marquee.
- **Pachinko** (id `pachinko`; styles parlor, corner):
  - `island` (and `machine`, one bay): a counter with its ball shelf, a bay of machines (frame, lit
    field behind round glass, the center LCD, trays, handle), a data lamp over each, a lit top band.
  - `endcap`: the lit sign column at an island's end.
  - `ballbox`: stacked crates, the top one full of balls.
  - `chair`: the parlor pedestal chair, with a seat anchor.
  - `prize`: a counter under a glass case of prize boxes.
- **Casino** (id `casino`; slot `cabinet`: classic or curve; styles floor, slots, tables):
  - `slot` and `bank` (slots side by side on one base, a lit sign above on two posts). A `classic`
    cabinet has a flat screen, a button deck and a candle topper. A `curve` cabinet has a tall
    portrait screen whose housing bows back in the middle (concave to the player), with straight
    ends so it stands level on its button deck, a cabinet behind it and a light bar on top.
  - `blackjack`: a half-ellipse top with the dealer's straight edge at +y, felt, a padded rail around
    the players' arc, a chip tray with stacks of chips, a pedestal. L1 draws the top in felt.
  - `roulette`: a long felt table, a padded rail, the wheel bowl with its rotor cone and turret.
  - `craps`: a tub on a base: walls, the sunken felt bed with its marks, a padded rail on top.

### 6.23 Single-place sets

As built (js/furnish-sets.js and js/furnish-sets2.js), family 17 from section 14.1. Eight families,
each a few kinds that belong to one or two kinds of place. Front toward -y.

- **Stage** (id `stage`; slot `deck`: wood or carpet; styles jazz, minyo): a low deck with its
  instruments. `jazz`: an upright piano and bench, an upright bass leaning back, a drum kit, a mic
  stand. `minyo`: floor cushions with a sanshin on a stand by each, a shime-daiko on its frame, a low mic.
- **Hearth** (id `hearth`, on a wall; slot `mantel`: log or beam): a stone or brick chimney breast round
  the firebox, a raised hearth slab, the mantel, a grate of logs over a glow.
- **Gear racks** (id `gearrack`): `ski` (pairs leaning on a top rail), `surf` (boards on edge between
  padded arms), `saddle` (saddles and blankets on arms off a back frame, two rows), `dive` (tanks in a row
  behind a strap rail).
- **Market stands** (id `market`): `bulk` (three tiers of scoop bins with clear lids), `produce`
  (crates on a stepped stand, heaped with fruit), `fish` (a stainless stand, a sloped bed of ice,
  fish in rows).
- **Live tanks** (id `livetank`): `lobster` and `fish` (one tank on a stand), `stack` (three tanks
  on posts). Water is a pane inside the glass; animals rest on the sand so nothing floats.
- **Dim sum carts** (id `dimsum`): `steamer` (stacks of bamboo baskets) and `plates`, on casters
  with a push handle.
- **Brewing** (id `brewing`): `fermenter` (a conical tank on four legs, manway, bottom valve),
  `row` (two to four on one floor), `brewhouse` (a platform, the mash tun and the copper kettle with
  their pipe).
- **Bathhouse** (id `bath`; slot `tile`: white, blue, stone): `wash` (a low counter on a tiled wall,
  a mirror, two taps and a shower at each place), `tub` (tiled walls, a wood rim, a step, the
  water), `stool` (the low wash stool and its wooden bucket, with a seat anchor).

### 6.24 Back-room storage

As built (js/furnish-backroom.js), phase A1 and A2 of BACK_ROOMS_PLAN.md. Two families. Back stock
is laid out from the spec's stock seed, one run per level or stack: L0 draws every item, L1 one
block round the run.

- **Industrial shelving** (id `rack`; slots `finish` and `goods`; styles kitchen, stockroom,
  konbini, storeroom):
  - `wire`: four 25 mm round posts on leveling feet; three to five wire decks, each a frame with
    the truss zigzag under its front and back bars, held by split sleeves.
  - `mobile`: the same on four casters.
  - `boltless`: angle posts with keyhole slots, step beams front and back, particle-board decks (or
    steel decks, in white) sitting in the beams' step.
  - `dunnage`: a low slotted platform on two or three runners.
  - Goods: cases (kraft or printed), shrink-wrapped flats of cans, trays of bottles, sacks lying
    flat, plastic crates, or mixed. Every stocked level is in `meta.shelves`.
- **Stock and handling** (id `stock`; slot `load` for pallets and cages; styles stockroom, konbini,
  kitchen):
  - `cartons`: a stack of cases in one to four cells.
  - `pallet`: a stringer pallet; it can be bare, part loaded, or full and wrapped in stretch film.
  - `crates` and `totes`: open crates or folding totes, stacked in one or two columns. The top
    crate of a stack can show bottles.
  - `cage`: a roll cage on casters with mesh on three sides and crates inside.
  - `handtruck`: a hand truck standing on its nose plate.
  - `bin`: a ribbed round can with its lid and handles.
  - `bucket`: a mop bucket on casters with its wringer and lever.

### 6.25 Restroom fixtures

As built (js/furnish-restroom.js), phase A3 of BACK_ROOMS_PLAN.md. One family, id `restroom`. Its
slots are finish, metal, flush, seat, basin, dry and frame, and its styles are diner, cafe, konbini
and staff. Each piece is built at its real height off the floor, its back on the wall at +y. The
wall-hung ones set `meta.wall`.

The china is the new `china` material: a glaze with a soft sheen.

- **`toilet`:** a foot, an elongated bowl, then the seat and the lid (down).
  - `flush: tank` adds a close-coupled tank with its lid and trip lever.
  - `flush: valve` adds a flushometer: the spud, the valve body and handle, and the supply into the
    wall.
  - `seat: washlet` (tank toilets only) adds the seat unit at the back of the bowl and its arm panel
    with buttons. The seat and lid stop short of the unit.
- **`urinal`:** a back plate, a trough below the rim, wings up the sides, a drain and its flush valve.
- **`lavatory`:**
  - `basin: wall` is a half-round basin with its trap.
  - `basin: pedestal` stands on a turned pedestal.
  - `basin: vanity` is a cabinet with doors and pulls, a stone top with a splash, and one to three
    basins.
  - The bowl shows as a darker ellipse with a drain. Every basin has a faucet with a lever.
- **`mirror`:** bottom at 0.97 m. It is either framed in metal, or plain on four clips.
- **`dispensers`:** a towel dispenser (slot and window) or a hand dryer with its nozzle, and a soap
  dispenser.
- **`grabbars`:** a 1.07 m side bar on flanges and a paper holder with its roll at 0.65 m.
- **`stall`:**
  - pilasters on shoes at the front corners, and side panels 0.3 m off the floor, on brackets to
    the back wall;
  - the door, closed, with its hinges, latch and coat hook;
  - the headrail.
- **`changer`:** a fold-down changing station, closed.
- **`mopsink`:** a terrazzo floor basin with a drain, a service faucet on its risers, and the hose
  down into the basin.

### 6.26 Kitchen kit

As built (js/furnish-kitchen.js), phase A4 of BACK_ROOMS_PLAN.md. One family, id `kitchen`. Its
slots are splash (worktable), doors (reach-in) and lid (prep table), and its styles are diner, cafe
and konbini. Everything stainless stands on round legs with bullet feet.

- **`worktable`:** a top with a rolled front edge, an undershelf, an optional splash, and sometimes
  a cutting board.
- **`sink3`:**
  - three open tubs (the first holds water) between two drainboards with lips;
  - a splash with a top fold;
  - two wall faucets with swing spouts.
- **`handsink`:** a small wall-hung tub with a gooseneck, its drain, a towel dispenser and soap
  above.
- **`range`:**
  - oven doors with bar handles over kick plates;
  - the manifold rail with a knob per burner;
  - iron grates over pairs of burners;
  - the backguard and the overshelf.
- **`reachin`:** one to three doors, or two rows of half doors. Each door has a bar handle and
  hinges. The louvered grille is on top and there is a display.
- **`prepfridge`:** the base with doors, a cutting board, the cold rail with pans of food, and the
  lid (closed, or open against its stop).
- **`dishmachine`:** the base and the hood (down) with its lifting handle, the panel and the motor
  box.
- **`walkin`:**
  - the front only: insulated panels with seams;
  - a stainless door frame;
  - the door with its kick plate, three hinges and a latch handle;
  - the temperature display.
  - `meta.door` gives the door's center and width.

Added for BACK_ROOMS_AUDIT.md (2026-12-18), with new styles bakery, noodle, takeout and bar:

- **`icemaker`:** a cuber head with its grille on the storage bin, which stands on legs with its door
  hinged at the top.
- **`mixer`:** a floor planetary mixer: base, column, head, the bowl lifted on its yoke with dough
  and the hook in it, the guard ring.
- **`stockpot`:** a low range, one or two burners under iron grates, each with a big pot of broth.
  The pots are true open vessels at L0 (`vessel()`: wall and inner wall in one revolve).
- **`convection`:** one oven on a stand or two stacked: split doors with windows and bar handles,
  the control panel. At L1 the handles are one bar, so the outline matches.
- **`panrack`:** an aluminum sheet-pan rack on casters, runners every 76 mm, pans on some, rows of
  dough, rolls or donuts on four at most.
- **`wok`:** a wok range with one or two holes: the deck with its water trough, each wok in its ring,
  a swing faucet per hole on the splash, a knee lever per burner.
- **`bins`:** a rolling ingredient bin: the body sloping down to the front, a clear lid on the
  slope and a flat lid behind, casters, a label.

Revolves placed by hand (not through kitTools' `lathe`) snap their centers to the millimeter: a
center on the checker's 0.1 mm rounding edge splits seam vertices and fails F3.

### 6.27 Back office

As built (js/furnish-office.js), family `office`: desk (steel or laminate, one or two pedestals,
monitor or papers), task chair, filer (two to four drawers, or lateral), safe (dial or drop slot),
kitchenette (wall uppers, `meta.wall`), microwave, mini fridge, coffee maker, time clock with its
card racks, notice board (cork or white). Styles office, store, breakroom, konbini.

### 6.28 Building services and vaults

As built (js/furnish-utility.js). Family `utility`: tank water heater (gas with draft hood and flue,
or electric), electrical panel (one or two), step ladder (fiberglass rails), broom rack with tools,
fire extinguisher with its sign, pallet jack, utility cart or platform truck (treadplate deck), the
cleaner's steam boiler. Styles utility, stockroom, kitchen, cleaners.

Family `vault` (styles bank, casino). The vault is its own small room behind thick walls
(`F.VAULT_WALL`, 0.4 m), never a picture on a wall:

- **`door`:** only the door, set in the vault wall's gap. The frame fills the gap: a face plate 5 cm
  proud of the hall's face, jamb blocks right through the wall, steel liners round the opening. The
  day gate is folded back against the left jamb on the vault side. The door stands open 90 degrees
  into the hall with its bolts, wheel and dials. Its `meta`: `inWall` (the wall's thickness),
  `through` (walked through: the interiors grid uses only its collision boxes, which leave the
  opening clear), `opening`.
- **`deposit`:** a wall of safe deposit boxes (steel or brass) in a grid of sizes, keys and plates.
- **`shelf`:** vault shelving: steel posts and shelves of coin boxes, canvas coin bags tied at the
  neck, and banded bricks of notes.
- **`table`:** the box table: stainless, with a rubber mat, a drawer and a foot rail.

Family `bank` (js/furnish-trades.js; styles bank, classic, modern): the teller line (stations about
1.5 m each, a stone top over panelled fronts, the tellers' desk a step lower with a cash drawer and
a monitor at each station, a brass deal tray at each window; open, behind glass, or behind a brass
grille with a window at each station), the check-writing stand (slips in a rack, pens on their
bases), and stanchions (a belt, or a velvet rope sagging between brass posts).

Long rails are cut into separately named lengths of 0.5 m at most at L0 (`strut()`), so their
chamfers never become slivers. Wheels are x-axis lathes with a vertex straight down; at L1 a block.

### 6.29 Cellar and pressing room

As built (js/furnish-trades.js).

- **`cellar` `kegs`:** half barrel, quarter or sixtel Sankey kegs in a row. Tapped: the coupler and
  its lever on each, the beer line and the red gas line up to the wall and up it (`meta.wall`).
  Stacked: two high with dust caps on the valves. The chime is a hollow ring at L0; at L1 the body
  runs up through it.
- **`cellar` `co2`:** one to three cylinders (20 lb or 50 lb) against a wall bracket with arms,
  held by round links laid round the front or a webbing strap with a buckle; the regulator with two
  gauges on the lead cylinder and its line up the wall.
- **`pressing` `press`:** the utility press, open: base cabinet, column and arm holding the head
  over the padded buck (a nose tapering out to a square end), two pedals, two palm buttons, the
  gauge.
- **`pressing` `spotter`:** the spotting board: cabinet with doors, the stainless board with its
  pointed nose out past the cabinet, the vacuum grille, the back panel (`meta.wall`) with a shelf of
  chemical bottles, two guns on hoses, the vacuum pedal.

### 6.30 Exit signs

As built (js/furnish-signs.js), family `exitsign`, styles us and jp. Wall signs hang like wall decor
(back at y = d/2, z from the bottom edge); ceiling signs hang on two stems from canopies, lettered
both sides.

- **`us`:** EXIT in lit strokes, red or green, 6 inch letters where the sign is wide enough
  (narrower signs scale them down), a chevron left or right, and on a wall sign two emergency lamp
  heads on top. At L1 the legend and chevron are lit bars.
- **`jp`:** the evacuation guide light, a thin lit panel. `door` (the exit): a white running figure
  and doorway on green. `passage` (the way to it): a green figure running the way its arrow points,
  on white. The figure and arrow mirror on the back face of a hung sign.

### 6.31 Room fixtures

As built (js/furnish-fixtures.js), family `fixture`: what a real room has along its walls besides
its trade's big pieces (the room fill, js/interiors.js, stands them). Back at +y, front toward -y.

- **`plant`:** a potted plant, its soil a disc on the pot's top. `tree`: a stem into a crown of
  foliage in tiers (one mass, its outline bulging at each tier). `bush`: the tiered mass straight
  from the soil.
- **`brochure`:** a weighted base, a back board, tiers of clear pockets with a leaflet standing in
  each (L1: one pocket block).
- **`garment`:** a rolling rail (H-frames on casters, the rail across), finished orders in bags and
  clothes on hangers (L1: one block along the rail).
- **`bins`:** the sorted trash station, three or four openings, each with its colored label band.
- **`ledge`:** a bar's drink rail, a wood top at standing height on posts with round foot plates;
  its top is a surface.

All strokes of one glyph are one part (the z-fighting check skips faces within a part), and they
overlap rather than abut: abutting corners in one part fail F3.

The furnished interiors (js/interiors.js `exitSigns`) put one over the front door and the back exit:
on the wall above the door, or hung 0.45 m inside when glass runs up over the door. `room.region`
('jp' when the building's pack is Japanese; with none, a konbini is Japanese) picks the design.
`I.problems` reports a way out with no sign. The painted rooms behind shop glass (view3d.js
`windowDetail`) carry one high on the back wall of every room that isn't a home.

### 6.32 Plants

As built (js/furnish-plants.js), family `plant`: the modular potted-plant catalog for filling
corners, counters, sills and ceilings. Here x is width, y is depth, and z runs up from the pot's
foot. Plants have no real front; the side facing -y is drawn as the front.
`meta.clearance` is front 0.2 m (0 when hanging), with no back or side clearance. There is no
`meta.surfaces`, because nothing sits on a plant.

- **`kind`** (24): ficus, fiddle, rubber, kentia, areca, olive, bamboo, snake, dracaena, paradise,
  monstera, column, fern, pothos, lily, barrel, aloe, succulents, herbs, orchid, bonsai, flowers,
  ikebana, window.
  - Floor trees are 1.2–2.2 m tall: ficus, fiddle, rubber, kentia, areca, olive, bamboo,
    dracaena, paradise.
  - Rosettes: snake, aloe, lily, monstera, paradise.
  - Cacti: column, barrel.
  - Table-only kinds: succulents (a shallow bowl), herbs, orchid (a staked, arching spike),
    bonsai and ikebana (a water bowl with a kenzan holding three lines).
  - `window` is a long, shallow box of mixed flowers, ivy and herbs. Floor size is
    0.6–1.2 m × 0.22–0.32 m; sill size is 0.28–0.35 m × 0.14–0.2 m.
- **`mount`:** `floor`, `table` (at most 0.35 m wide, for counters and sills) or `hanging`.
  - Only fern, pothos and flowers hang.
  - A hanging plant is a basket on three cords from a ceiling hook. Its lowest point (the trailing
    leaves) is at z = 0 and the hook is at the top (z = h).
  - Set `meta.mount: 'ceiling'` and `meta.wall: true`, and hang it so z = h meets the ceiling.
    The `drop` probe gives the hook height.
- **`pot`:** terracotta, glazed, fiberglass, concrete, basket, barrel, galvanized, jp-glazed, box.
  - Each kind lists the pots it takes. A hanging plant uses basket, terracotta, glazed or
    galvanized. A barrel only stands on the floor. `window` uses only box.
- **Styles:**
  - `floor`, `table` and `hanging` restrict both the mount and the kinds.
  - The other styles are looks, one per regional pack: colonial, nautical, urban, vintage,
    suburban, farm, gulf, lodge, southwest (cacti, aloe, terracotta), vegas, socal, tropical
    (paradise, monstera, areca), jp-urban, jp-old (bonsai, ikebana, jp-glazed), okinawa, jp-snow,
    onsen.
  - Each look restricts both kinds and pots, and sets its own pot glazes.
- **Palette:** pot, leaf, bloom, bloom2, bark, seed.
- **Details:** pot, soil (water for ikebana), cord and hook when hanging, then one name per kind,
  for example trunk, branch and pad for bonsai.

The plan is built as data first:

- **Structure** (pot, soil, trunks, stems, stake, cords, hook) is drawn at both LODs.
- **The crown** (leaves, fronds, puffs, blossoms) is L0 only.
- **At L1** the crown becomes one non-solid rounded block called `leaf`. It rests on a solid soil
  plug, or on stems cut exactly at its foot. A hanging basket's trailing leaves become a
  `leaf.trail` block, and the orchid spike becomes its own slim block.
- **Budgets:** L0 runs from 3k (snake, aloe, monstera, paradise) to 20k (window). L1 is 400 for
  every kind.

Leaf parts fail the z-fighting check unless they are kept from sharing planes:

- every blade gets a random roll and a height jitter;
- puffs get a tilt and a spin phase;
- stems start at staggered heights inside the soil band;
- each plant's leaves are merged into one part (herbs and flowers keep one part per clump).

Leaves are non-solid, so the closure and thinness checks skip them.
`node furniture-check.mjs plant --rolls 300` passes: 393 specs, 0 failures.

### 6.33 Wall kit

As built (js/furnish-wallkit.js), family `wallkit`: the small wall-mounted things a lived-in room
collects (ROOM_DETAILS_PLAN.md). Every piece hangs like wall decor: its back is the plane y = d/2
(the wall), its front faces -y, and z runs from its bottom edge. The recipe sets the hanging height,
and deep pieces hang with their bottom at 1.55 m or higher. Parts against the wall are marked
`wall`; meta.wall is set, meta.mount is 'wall', and the probe `height` is h. Slots that a kind
doesn't use are rolled but ignored.

| Kind | Slots it reads | w × d × h (m) | What it is |
|---|---|---|---|
| `mirror` | `shape` rect / round / arch, `frame` wood / black / gilt / rattan / chrome | 0.4–1.0 × 0.025–0.05 × 0.6–1.2 (round: h = w, 0.4–0.9; arch: h 1.25–1.6 w) | Rect: four moldings, plus a bead round the opening when gilt. Round or arch: a tube of frame round the pane. |
| `shelf` | `items` mixed / books / bottles / jars / figures / plants, `bracket` floating / iron / wood | 0.6–1.5 × 0.18–0.28 × 0.3–0.45 | A board (floating, or 0.13 m up on two brackets) with a row of knick-knacks: books, bottles, jars with lids, a daruma, a lucky cat, a trophy, potted plants. h includes the knick-knacks. |
| `hooks` | — | 0.6–1.5 × 0.1–0.14 × 0.9–1.2 | A rail of hooks, each going out and then up to a knob. Coats and totes (on straps) hang from some hooks, never overlapping; h runs from the rail top down to the longest coat. |
| `board` | `board` cork / chalk | 0.6–1.2 × 0.02–0.03 × 0.45–0.9 | Cork: notes in cells, each pinned. Chalk: a header, lines of dishes and prices, and a tray with a stick that reaches 3 cm in front of d. |
| `pennants` | — | 0.9–2.0 × 0.008–0.012 × 0.25–0.4 | Felt triangles drooping to their tips, each with a sleeve and blocks of lettering (shapes, never words). |
| `plates` | `plate` license / enamel | license 0.64–1.6 × 0.32–0.5; enamel 0.5–1.4 × 0.3–0.6; d 0.008–0.015 | License: a grid of 305 × 152 mm plates, each with a band, six embossed blocks and two bolts. Enamel: one to three signs, each a panel with a bar and a disc. |
| `calendar` | — | 0.28–0.45 × 0.016–0.024 × 0.42–0.75 | On a nail: a binding strip, a picture over a month tab, and a 7 × 5 grid of dates with Sundays in red. |
| `kamidana` | — | 0.6–0.9 × 0.28–0.36 × 0.45–0.6 | The god-shelf: a hinoki board on two brackets, then the miniature shrine (base, body, three doors, gabled roof) with a step and three offering dishes. Sakaki in a vase on each side, and the shimenawa rope with zigzag shide along the front. Hang it high (the top near the ceiling). |
| `ristra` | — | 0.14–0.2 × 0.14–0.2 × 0.6–1.0 | A wall hook, a string, and red chiles in rings round a core (all the chiles are one part). |
| `skull` | — | 0.4–0.6 × 0.16–0.22 × 0.36–0.5 | A steer's skull: the cranium tapering to the muzzle, eye and nose holes, horns sweeping out and up at the tips. |
| `snowshoes` | `gear` snowshoes / skis | snowshoes 0.48–0.64 × 0.05–0.06 × 0.92–1.1; skis 0.2–0.26 × 0.09–0.11 × 1.5–1.85 | Snowshoes: two teardrop frames laced across and crossed, hung on one peg through both. The tilt is solved so the pair spans w. Skis: a pair stood on a rack bar and foot, tips curling out, with bindings. |
| `surfboard` | — | 1.8–2.75 × 0.18–0.22 × 0.48–0.6 | Laid across the wall on two brackets (arm and lip, each set to the board's edge at that point). Deck to the wall; three fins and the stringer face out. |
| `masks` | — | 0.5–0.9 × 0.04–0.05 × 0.35–0.55 | A plaque with two or three Mardi Gras masks, each with eyes, a bead trim and fanned plumes. |
| `uchiwa` | `fan` uchiwa / sensu | uchiwa 0.24–0.32 × h w + 0.10–0.14; sensu 0.43–0.86 × h = w / √3; d 0.012–0.02 | Uchiwa: a round paper paddle on a bamboo handle, with a rim, a sun disc and a wave bar. Sensu: an open folding fan, a 120° paper sector over 11 ribs between two guard sticks, with a rivet. |
| `noren` | `cloth` indigo / red / white / brown / green | 0.75–1.8 × 0.04–0.06 × 0.45–1.4 | Built at its door's width, the bottom edge at z = 0 and the rod at the top on two wall hooks. Two to four split panels (by width), each with a crescent mon. |
| `ac` | — | 0.75–1.0 × 0.2–0.25 × 0.27–0.32 | A split air conditioner: mounting plate, rounded body, front panel, intake grille, outlet with an angled louver, a green LED. |

Styles (one per regional look; its `kind` list is what a room of that look hangs):

| Style | Kinds | Notable slot limits |
|---|---|---|
| `base` | mirror, shelf, hooks, board, calendar, plates, pennants | frame wood/black |
| `colonial` | mirror, shelf, hooks, board | gilt/wood rect or arch, chalk |
| `nautical` | mirror, shelf, hooks, board, plates | round wood/rattan, enamel |
| `urban` | mirror, shelf, hooks, board, plates | black/chrome, bottles/plants/books, chalk, enamel |
| `vintage` | mirror, shelf, plates, board, calendar, hooks | gilt/wood, iron brackets, enamel |
| `suburban` | pennants, board, mirror, shelf, calendar, plates | cork, license |
| `farm` | plates, shelf, hooks, board, skull | jars, chalk, license |
| `gulf` | masks, mirror, shelf, board, plates | gilt/black arch, enamel |
| `lodge` | snowshoes, mirror, shelf, hooks, skull | wood |
| `southwest` | ristra, skull, mirror, shelf, plates | wood/rattan round or arch, license |
| `vegas` | mirror, shelf, board, masks | chrome/gilt, bottles/figures |
| `socal` | surfboard, mirror, shelf, plates, board | rattan round/arch, plants |
| `tropical` | surfboard, mirror, shelf, ac, hooks | rattan |
| `jp-urban` | calendar, ac, board, mirror, shelf, kamidana, noren, uchiwa | black/chrome, cork, uchiwa |
| `jp-old` | kamidana, noren, calendar, uchiwa, shelf, hooks, mirror | wood, uchiwa or sensu |
| `okinawa` | ac, calendar, noren, shelf, mirror, kamidana | rattan/wood, cloth indigo/red/green |
| `jp-snow` | snowshoes (skis first), kamidana, noren, calendar, hooks, shelf | wood |
| `onsen` | noren, uchiwa, kamidana, mirror, calendar, hooks | wood, cloth indigo/red/white |

Budgets (L0 / L1 triangles): mirror 1200/180, shelf 3600/120, hooks 1600/200, board 2100/40,
pennants 640/40, plates 2800/40, calendar 760/40, kamidana 1600/280, ristra 6400/60, skull 800/120,
snowshoes 1200/100, surfboard 1400/200, masks 2400/80, uchiwa 760/80, noren 960/120, ac 480/40.
Each is about a quarter over the most any roll draws. At L1, most kinds become one or a few blocks
with the same outline: a shelf's row of knick-knacks is one block, and a ristra is one cylinder out
to the chile tips.

Construction notes:
- Outlines in the wall's plane and closed tubes are snapped 0.03 mm off the checker's 0.1 mm weld
  grid, the same trick as the kit lathe. A point exactly on a half step otherwise splits into two
  corners and fails F3.
- Every raised layer (lettering, chars, notes, dates, crests) is at least 4 mm thick. At exactly
  3 mm, float noise decides F12.
- Layers that overlap on one face sit at different depths: shide, plumes and bolts are staggered by
  0.6–2 mm.

### 6.34 Floor kit

As built (js/furnish-floorkit.js), family `floorkit`: the small standing and tabletop details that
fill out a room (ROOM_DETAILS_PLAN.md). Back toward +y, front toward -y. Dims are rolled `h`
first: the statues' footprints follow their height.

- **Standing** (`mount: 'floor'`, base at z = 0): `umbrella` (round ceramic or metal stand with
  two to four furled umbrellas; `rack: lock` is Japan's locking rack: tray, end frames, top rail
  with a lock and colored key per place, umbrellas in some places), `coatrack` (cross feet, pole,
  four hooks, a hat or a finial, one coat or two on opposite hooks), `trashcan` (`lid: swing`
  square with a domed top and flap; `step` round with a pedal), `mat` (`entry`: rubber edge round
  a ribbed pile; `rug`: woven field, border, bands, stepped diamond, fringes; both `meta.floor`,
  under 12 mm), `aframe` (chalk slates both faces), `wetfloor` (yellow, a stepped warning triangle
  with a mark, no words), `highchair` (`chair: wood` or `plastic` on chrome), `gumball`,
  `watercooler`, `woodstove` (legs, door with a `lamp` fire behind glass, flue up ~1.2 m),
  `kerosene` (Japanese fan heater; `kettle: kettle` adds a kettle on a steel top, h 0.62–0.7),
  `floorfan` (pedestal, three blades, wire guard), `barrel` (whiskey barrel on end, hoops; its head
  is a surface), `crates` (two or three stacked askew, produce in the top one), `icechest`,
  `easel` (tripod, tray, board with a poster), `tanuki` (straw hat, flask, ledger), `shisa`.
- **Shisa pair:** one lion per piece; `side: right` has the open mouth (dropped jaw, fangs),
  `left` the shut one. The head turns toward the middle and the outer paw rests on a ball, the
  tail on the outer side, so a right and a left set either side of a door read as a pair.
- **Tabletop** (`mount: 'table'`, base at z = 0, set on a top): `vase` (`bud`: one stem; `bunch`:
  a ring of blooms round a top one), `luckycat` (`side` picks the raised paw), `daruma`,
  `tentcard`, `tipjar`, `bell`, `cashtray`.
- **Slots and rules:** `side`, `lid`, `mat`, `rack`, `vase`, `kettle`, `chair` belong to the kinds
  above; any other kind holds the slot's first value. `fix` moves a spec forced to a non-first
  value onto the owning kind (so `kettle=kettle` rolls a kerosene heater).
- **Styles:** `base`, `floor`, `table`, and one per look (colonial, nautical, urban, vintage,
  suburban, farm, gulf, lodge, southwest, vegas, socal, tropical, jp-urban, jp-old, okinawa,
  jp-snow, onsen). A look lists kinds only; ask for `rack: lock` (Japan), `mat: rug` (lodge,
  southwest) or `chair` explicitly when placing.
- **Budgets:** L0 6,000 (woodstove and fan 9,000), L1 400 and at most a quarter of L0. At L1 the
  statues collapse to base, body and head cylinders (shisa: the head and mane one cylinder), with
  a box for anything that sticks out (the tanuki's flask).
- **Lessons:** keep every `R()` draw outside `if (hi)` when what follows uses `R` again (the levels
  then differ); give every touching piece of a handle, crate slat or post its own part name (pieces
  sharing corners in one part fail F3); a hoop or label round a body is an open band
  (`caps: [false, false]`, not solid) 1.2 mm off the surface; lathe profiles must never run back
  down their axis (F2); a plate standing on an edge (A-frame, tent card) gets small feet or an exact
  lift so its corner meets z = 0.

### 6.35 Light fixtures

As built (js/furnish-lights.js), family `light`: fixtures that give the room its light
(ROOM_DETAILS_PLAN.md). Each carries `meta.lights: [{ p, color, power, range, spot? }]` in its own
frame; its lit parts are drawn in the glowing materials `lamp` (an opal diffuser, a paper or fabric
shade, a lens: lit 1.0, in the glow color) and `bulb` (a bare filament, a flame: lit 1.6).

- **Slots:** `form` first (every form names its kind), then `kind`, `finish`, `glow` (white,
  cream, amber; red only for a paper or glass lantern, green for a banker's lamp or colored glass),
  `temp` (warm, soft, neutral, cool; a flame or a bare filament is always warm).
- **Mounts:** ceiling (top at z = h, the mounting part `wall`), wall (back at y = d/2), under (top
  against a shelf's underside), surface (on a top), floor.
- **Ceiling:** `troffer` (prismatic, opal, louver), `downlight` (baffle, reflector), `batten`
  (wraparound lens, bare tubes), `track` (cans or gimbals tipped front and back), `linear` (a bar on
  aircraft cables), `pendant` (dome, cone, schoolhouse, cage, drum, bell, punched tin, rattan, paper
  ball, colored glass), `chandelier` (candle arms, wagon wheel, antler), `fan` (wood, cane or metal
  blades with a light kit), `lantern` (chochin, Ryukyu glass float in a net, gas-style box),
  `bulkhead` (oval or caged), `festoon` (globes or Edison bulbs on a sagging wire).
- **Wall:** `sconce` (up/down cylinder, candle arm, gooseneck barn light, coach lantern),
  `picture` (a hood on two arms), `cove` (a ledge hiding an LED strip that washes the ceiling).
- **Table and floor:** `table` (ceramic or turned base, drum or empire shade), `banker`, `floor`
  (torchiere, column with drum), `andon` (square with a lattice, round on three legs), `candle`
  (jar or pillar). **Strip:** `undercab`.
- **Styles:** one per regional look (`F.LIGHT_LOOKS`); a look limits forms, finishes, glow and
  temperature, never the kind. `F.lightFix(kind, look, forms)` gives the fixed slots for a light of
  that kind in that look (the room's lighting pass rolls with it, no retries).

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
| Back bar | counter 0.90–0.95; height: mirror, lit, cabinet 2.1–2.4; stepped 1.6–1.9; carved 2.4–3.2; taps 2.0–2.3; depth 0.5–0.6 (upper 0.28) |
| Display cases (w × d × h) | sample 0.90–1.80 × 0.40–0.60 × 1.30–1.50; jewelry showcase 1.20–1.80 × 0.50–0.56 × 0.95–1.05; curio tower 0.45–0.90 × 0.40–0.50 × 1.60–2.00; wall case 0.90–2.00 × 0.35–0.50 × 1.80–2.10; plinth 0.30–0.60 square × 0.80–1.10 |
| Industrial shelving (w × d × h) | wire 0.61–1.83 × 0.36–0.61 × 1.37–2.13; mobile 0.61–1.52 × 0.46–0.61 × 1.40–1.90; boltless 0.91–1.83 × 0.46–0.61 × 1.52–2.13; dunnage 0.91–1.52 × 0.46–0.61 × 0.20–0.30 |
| Back stock (w × d × h) | case stack 0.4–1.2 × 0.3–0.8 × 0.3–1.6; pallet 1.10–1.22 × 1.00–1.10, deck 0.14; crate 0.33 × 0.33–0.46 × 0.27–0.28; folding tote 0.53 × 0.36 × 0.30; roll cage 0.65–0.85 × 0.60–0.80 × 1.60–1.80; hand truck 0.45–0.55 × 0.45–0.55 × 1.15–1.30; trash can 0.50–0.60 round × 0.75–0.85; mop bucket 0.40–0.45 × 0.60–0.65 × 0.90–1.00 |
| Restroom (m) | toilet seat 0.38–0.48, tank top 0.74–0.80, flush valve to 1.0–1.1, footprint 0.36–0.50 × 0.68–0.76; urinal rim 0.43–0.61, 0.36–0.46 × 0.30–0.36; lavatory rim 0.78–0.86 (vanity 0.6–2.4 × 0.53–0.6); mirror bottom 0.97, top 1.8–2.0; grab bar 0.84–0.91, paper holder 0.65; stall 0.86–1.52 × 1.45–1.6, panels 0.3 off the floor, top 1.75–1.85; changer 0.86–0.9 wide, 0.8–1.4 up; mop sink 0.6–0.9 square × 0.25–0.3 |
| Kitchen kit (w × d × h) | worktable 0.76–2.44 × 0.61–0.91 × 0.86–0.91; three-compartment sink 1.5–3.0 × 0.6–0.76, rim 0.9, splash 1.1–1.2; hand sink 0.3–0.45 × 0.3–0.4, rim 0.84–0.88; range 0.6–1.5 × 0.76–0.86, cook top 0.85–0.89, shelf 1.4–1.5; reach-in 0.7–2.1 × 0.76–0.86 × 2.0–2.1; prep table 1.2–1.8 × 0.76–0.86, board 0.86–0.88, lid 0.98–1.1; dish machine 0.64–0.7 × 0.7–0.76 × 1.5–1.7; walk-in front 1.8–3.0 × 0.1–0.15 × 2.2–2.4 |
| Back-room kit (m) | Sankey keg 0.41 round × 0.59 (half), × 0.35 (quarter), 0.24 round × 0.59 (sixtel), chime 0.06; CO2 cylinder 0.18 round × 0.62 (20 lb), 0.23 round × 1.25 (50 lb); utility press 1.1–1.3 × 0.8–0.95 × 1.35–1.5, buck 0.9 up; spotting board 1.1–1.35 × 0.6–0.72, board 0.82–0.86; exit sign (US) 0.30–0.36 × 0.05–0.07 × 0.19–0.24, legend 0.152; guide light (JP) 0.32–0.42 × 0.025–0.04 × 0.15–0.21 |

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
| 8 | Display cases | Done: 5 kinds, 7 styles |
| 9 | Seated booths | Done: 4 layouts, 5 backs, 7 styles |
| 10 | Bars | Done: front bar (4 plans, 5 fronts, 7 styles) and back bar (6 kinds, 6 styles) |
| 11 | Alcohol on shelves | Done: bottle library (11 kinds), 5 arrangements, 6 styles |
| 12 | Vending, ATMs and kiosks | Done: vending (9 kinds, 7 styles) and kiosk (6 kinds, 3 styles) |
| 13 | Table dressing | Done: 10 kinds, 8 caddy sets, 11 styles |
| 14 | Wall decor and ceiling fixtures | Done: wall decor (10 kinds, 9 styles) and ceiling (5 kinds, 6 styles) |
| 15 | Lounge seating | Done: lounge (10 kinds, 8 styles) and side-chair frames (5 kinds, 5 styles) |
| 16 | Salon and laundry | Done: salon (7 kinds, 4 styles) and laundry (6 kinds, 3 styles) |
| 17 | Lockers and partitions | Done: lockers (4 kinds, 4 styles) and partitions (4 kinds, 3 styles) |
| 18 | Floor options | Done: loud carpet (4 colorways), step stone, horigotatsu pit |
| 19 | Games | Done: arcade (9 kinds), bar games (5), pachinko (6), casino (5; slot cabinets classic or curved portrait) |
| 20 | Single-place sets | Done: stage, hearth, gear racks, market stands, live tanks, dim sum carts, brewing, bathhouse |
| 21 | Back-room storage | Done: rack (4 kinds, 4 styles) and stock (8 kinds, 3 styles) |
| 22 | Restroom fixtures | Done: 9 kinds, 4 styles, the `china` material |
| 23 | Kitchen kit | Done: 15 kinds, 7 styles; 650 specs pass at 600 rolls |
| 24 | Back office | Done: 10 kinds, 4 styles; 665 specs pass at 600 rolls |
| 25 | Building services and vaults | Done: utility (8 kinds, 4 styles; 633 specs) and vault (door, deposit, shelf, table; 615 specs) |
| 28 | Banking hall | Done: bank (teller line, check desk, stanchions; 624 specs) |
| 26 | Cellar and pressing room | Done: cellar (kegs, CO2; 626 specs) and pressing (press, spotter; 606 specs) |
| 27 | Exit signs | Done: US and Japan, wall or hung (629 specs); placed over every way out |
| — | Everything after the sets | The 14.2 data fixes, then interiors |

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

Done 2026-12-17 (js/defaults.js, js/buildings.js, js/view3d.js):

- The roadside konbini (`rjr-konbini`) gets the konbini room (18), as `jp-konbini` does.
- `bar` in a Japanese pack (only Okinawa's A-sign bars and gate-street blocks carry it) is the
  American bar (43), not the izakaya. `books` is the bookshop (35), `cafe` the cafe (50).
- Japanese hotels show a lobby (49) on the ground floor; the ski pension a dining room (7).
- New trades: `laundry` (the roadside coin laundry, and New York's shop rows; room 32 until a laundry
  room exists), `sento` on the onsen town's bathhouse, `bowling` on the bowling box, `pub` in
  Boston's shop rows and `jazz` in New Orleans' (bar room 43), `juice` in the West's shop rows (cafe
  50). Each has its sign colors and words. The sento and bowling box keep their painted rooms; their
  recipes will key on the trade.
