# Furniture catalog — guidebook

The furniture catalog is the kit that enterable interiors are rolled from. Build the catalog first,
each family modular and checked. Then an interior is a recipe that rolls existing pieces into a room,
with no modelling of its own.

Read this before adding or changing any catalog family. Tick the checklist (section 12) for every
family.

**Status (2026-12-21):** the catalog is built (section 13) and rolled into rooms by js/interiors.js
(INTERIORS_GUIDE.md, INTERIORS_PLAN.md). A new family or kind follows sections 3–12.

## 1. The order of work

1. **This guide:** the grammar every family follows (sections 2–8).
2. **The checker:** `tests/furniture-check.mjs`, built to section 9. It runs on every family, every
   option, and a batch of seeded rolls.
3. **The catalog:** the families in section 6, in the order of section 13. Each family must pass the
   checker and get a review shot set before the next is started.
4. **Enterable interiors:** recipes that roll the catalog into front-of-house rooms (section 11).
   Then doors (**E** opens; glass and automatic doors open by themselves), then sitting, then the
   engine export, then (eventually) an interior designer.

Commercial ground floors are enterable (INTERIORS_GUIDE.md). Homes and upper floors keep the painted
rooms behind the glass (HOUSES_PLAN.md).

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

- **Stock** (INTERIORS_GUIDE.md 1.7d): a family that carries goods (shelving, racks, coolers,
  display cases) draws them from a stock seed kept apart from the fixture's own choices
  (`colors.stock` in the rack family). A recipe rolls the fixture once and reuses it, changing only
  the stock seed per instance: one uniform fixture, different contents every bay. The rack family
  does this; shelving, coolers and display cases should follow (today some take their goods'
  order from the spec's seed, so a reused spec repeats its contents exactly).
  A family reads the stock seed first and its own seed second: `F.rng((s.colors.stock ?? s.colors.seed) | 0)`,
  so a spec without a stock seed builds as before. Families that do this so far: rack, fixture
  (brochure leaflets, plant leaves), office desk (its user's things: photo, nameplate, mug, files),
  bank teller line (each station's printer, nameplate, pen cup, "next window" tent), display
  cases, shelving (every `shelfRun` run its own goods), antique case goods (what stands on top).
  In a recipe, `varied(L, family, style, fix, dims)` is the maker for this: one roll, a fresh stock
  seed every call. `stocked(L, spec, i)` (also `I.stocked`) gives one spec a stock seed by hand.
- **Room palette** (INTERIORS_GUIDE.md 1.7h): a recipe sets `L.paint = { wood, stone, belt, ... }`
  before its rolls; every `L.roll` in that room then takes those colors for any `colors` key it
  has, so the counter, its desks and its stands are one wood and one stone whatever each family
  would roll alone. The bank does this.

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
| Other | Molded plastic, glossy plastic, rubber, felt, cardboard, paper (labels, menus), screen (lit), liquids (in bottles), cork (pitted granules), straw (pressed stalks, tinted), fiberglass (glossy resin, faint weave) |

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
- **`coffee` height** (0.45–0.5): the snack bar's box-seat table, a rectangle W 0.9–1.2, D 0.5–0.6, on
  four square wood legs.
- **Top** adds `lacquer` (black gloss, legs too) and `glass` (an 8 mm sheet on a dark wood top), both
  on coffee tables only.
- Style `snack`: dark walnut, oak or cherry; a wood, lacquer or glass top; square or rounded edge.
- The bar high-top is `height: bar` (1.02–1.07; 0.6–0.76 square or 0.6–0.8 round; style `bar`).
- **Placement:**
  - Snack table: `L.roll('table', 'snack', null)`, one per box seat, in front of the banquette and
    0.3–0.35 m from the seat front.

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
- **Service well** (`well`: none*, left, right; dim `wellW` 0.9–1.2): the end of the main run where
  servers pick up.
  - No foot rail, armrest or rail brackets along it.
  - Two chrome inverted-U rails (`service.rail`, 0.22 m) cross the top at its ends, and a ribbed
    rubber mat (`service.mat`) lies between them.
  - The underbar behind it is the bar's own, and the tap tower moves off it.
  - Only a straight bar or an L's free (right) end has one. With a well the bar is at least 2.4 m long.
  - Every style rolls `none`, so a recipe asks for it.
  - `meta.well = {side, x0, x1}` is its span along the customer face. The customers' surface stops at
    the well, and the well's own surface carries `well: true`.
- **Long tops:** a top over 4.9 m is two lengths butted at a seam (38% along), the second its own part
  (`<top>.seam`). L1 splits a top's long sides.
- **Collision** on L, U and island bars: each corner of the rail, armrest, tower and well extends the
  box of the nearest run.
- **Placement:**
  - Well: `L.roll('bar', bst, { plan: ['straight'], well: ['right'] }, { length, wellW: 1.0 })`, at the
    end nearest the kitchen or back door (only `right` on an L). Leave out the stools over
    `meta.well` x0..x1 and put the station/POS behind it.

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
- **`keep`** (style `snack`): a snack bar's bottle-keep shelf, hung on the wall.
  - Size: w 1.2–2.4, d 0.22–0.28, h 1.1–1.9, with 3–5 shelves (`floor((h - 0.022) / 0.36)`).
  - It is built with its bottom at z 0 and the recipe hangs it (`meta.wall`).
  - Its mix is bar (whisky) or izakaya (shochu and 720 ml, with some whisky).
  - Every bottle wears a name tag: a 3 mm card (mostly white, some pink, yellow, blue or green) on a
    string from its neck, in front of the label (`tag.*`, L0 only).
  - Budget 7,000 x shelves x w + 2,000 (L1 60 x shelves x w + 200).
- **Placement:**
  - Keep: `L.roll('liquor', 'snack', { kind: ['keep'] }, { w: 1.8, h: 1.45 })`, hung on the wall behind
    the counter at z about 0.95 over the back counter (`atWall`), or on a bare wall at z 0.3–0.5 with
    its top at 2.4 m or less.

### 6.12 Shelving

As built (js/furnish-shelving.js, id `shelving`), the first family from section 14.1:

Big-box goods (BIGBOX_PLAN.md): cereal, canned, pasta, baking, paper, cleaning, pet (a
supermarket's aisles), toys, housewares, linens (a discount store's), electronics (accessories);
each with its shelf pitch. `goodsB` stocks an island's back face with other goods.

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

### 6.12b Merchandising racks

As built (js/furnish-shelving.js, id `merch`): the bay-modular racks that fill a shop's walls to the
last centimeter (INTERIORS_GUIDE.md 4, "Filling the sales floor").

- **Slots:** kind (magazine, manga, news, impulse, filler), frame (white, black, wood, wire), goods
  (magazines, comics, papers, candy, sundries), header (none, sign). Dims: bays 1–4 (one for impulse
  and filler) and **bayW**, a continuous bay width per kind (magazine 0.6–1.2, manga 0.6–1.0, news
  0.35–0.6, impulse 0.45–0.65, filler 0.25–0.6), so n bays fill any run: the recipes' `I.fitBays`
  picks the fewest bays and widens them to the length.
- **Rules:** wire only on news and candy racks; a candy rack is wire or black; each kind its goods
  (magazine: magazines, or comics on its bottom tier; manga: comics; news: papers; impulse: candy or
  sundries; filler: sundries or candy).
- **Magazine and manga racks:** per bay a stair of solid steps, a tread and a glass lip on each, a
  back board on top; magazines (A4 and B5) and thick comic volumes (B6, 18–40 mm) lean back 0.2 rad,
  resting on their back-bottom edge, the back-top edge 0.5 mm off the riser. A manga rack's top tread
  holds volumes spine-out. Each cover carries a wordless masthead band (no titles, no marks).
- **News rack:** shelves pitched 0.3 rad toward the front with a lip, piles of folded papers in
  bundles (a dark masthead band on the top paper); a rod frame (posts, floor and top rails, a rail
  under each shelf end) or solid ends with a back panel.
- **Impulse (checkout candy) rack:** four posts, wire trays with front and back lips; candy on every
  tray (sundries on every other one when its goods are sundries).
- **Filler:** a slim wall shelf (plinth, back panel, shelves) for gaps under 0.6 m. With candy goods
  its top is a pegboard with one or two rows of hooks (`hook`, a steel prong every 0.1 m), carded
  candy (a blister bubble on the front card) or bags under a header strip hanging two or three deep
  on each (one part with its prong), candy and snack bags on the shelves under it.
- **Candy stock (the stocker's `candy` goods, shared):** per product one of an open display box of
  bars standing on end (base, low front lip, lid flap up behind), slim gum packs two deep, a lidded
  tub, a little bin with wrapped pieces heaped on top. Packaged boxes and sundries carry a printed
  band of a second color across their fronts (L0). No marks or words anywhere.
- **L1:** each part one plain box (the steps carry their treads; no lips or bands; one block of
  goods a tier per bay).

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
- **`walkin-front`** (new kind; goods `kegs`; new slot `clerk: side | back`): the customer face of a
  walk-in cooler, 3–10 doors; the box h 2.5–2.75 and 2.4–3.7 deep.
  - **Doors:** glass, 0.76 m each, a kick at 0.1 and the head at 2.12, in a frame with a lit or plain
    header up to 2.38.
  - **Racks:** a 0.9 m-deep rack behind each door, with dividers at the mullions, stocked like a
    reach-in (five lit levels). `goods: kegs`: half barrels on the floor and the first shelf, sixtels
    on the second.
  - **The box behind the door line:** insulated panel sides the full depth, outside the frame; a back,
    a roof, and a fascia over the header; a raised floor level with the sill; panel seams every 1.15 m.
  - **`clerk`:** where the clerk door goes (0.86 × 2.0, with frame strips, a kick plate, three hinges
    and a latch). `side`: in the right side wall, onto the aisle behind the racks. `back`: in the back
    wall, near the right end.
  - **Meta:** `clerk { face, at, w }`; `box { x0, x1, y0, y1 }`; clearance 1.2 in front, plus 1.0
    behind for a back clerk door. **Collision:** the box's outline.
  - **Rules:** kegs only in a walk-in; a walk-in holds no prepared goods; only a walk-in has a clerk
    choice; handles apply to every door kind.
  - **Styles:** konbini, grocery and liquor (a beer cave) gain `walkin-front`; a new `taproom` style is
    walk-in only, kegs or cans.
  - **Budget:** a keg level is a single block at L1.
  - Nothing in interiors.js uses `meta.clerk` / `meta.box` yet; hooking them up is recipe work.
  - **Placement:** on the back wall of a c-store, konbini, liquor store or taproom, front (-y) toward
    the sales floor. The box fills the back zone, the clerk door is reachable from the back hall, and
    1.2 m is clear in front.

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

**The glass of a case is `glass.case`, not `glass`.** `glass` is window glass: a case is looked at
through three or four panes, each drawn front and back, and window glass there turns the goods gray.

As built (js/furnish-display.js, id `display`), family 5 from section 14.1. It loads after
js/furnish-equipment.js and borrows its part tools (`F.kitTools`: box, lathe, rod, knob, foot,
corners, tslab).

Big-box additions (BIGBOX_PLAN.md): goods `games` in the wall and tower cases, video game cases
standing spine out with a console box every so often (one block a shelf at L1); style `games`.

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
- **`realty`** (js/furnish-decor.js; a real estate office's): areamap (a framed line drawing of a
  district, a pin at each listing), homepic (a framed house, five kinds), listings (cards on wires
  inside the front glass, facing the street; `card` photo, or plan for Japan). The print is
  one-sided shapes 0.4-1.5 mm off the sheet, each layer 0.35 mm or more over the last (F7);
  `colors.stock` draws each copy its own map, house or listings.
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
- **`drycleaner`:** an enclosed solvent machine.
  - **Front:** a cabinet on a dark skid; the round loading door low on the left (bezel, window, hinge
    block, latch with a rubber grip); the control panel high on the right (screen, buttons, a red
    emergency stop) and the button trap under it; a louvered vent; an accent band.
  - **Behind it, on the skid:** the solvent tank, with two sight gauges on its back; the still
    standing on the tank at the right, a flange ring around it; the filter canister at the left;
    pipes back into the cabinet.
- **`cart`:**
  - A chrome tube frame on four casters.
  - The basket: chrome wire (a grid floor, wires up the sides between the rims, a middle band), or
    canvas hung in the frame, picked by seed. Often laundry in it.
  - `shelf: yes` adds the rack: two uprights off the end rims, a rail, 3–5 empty wire hangers.
  - L1: the basket is one see-through block.
- **`bulkhead`:** the washer island's base.
  - A plinth 0.2–0.3 m high (by seed): tiled with stainless nosings along its long top edges, or all
    stainless.
  - A chase down its middle (d - 1.6 wide, 0.6–0.9) with a stainless cap.
  - Screwed access panels along the top of both long faces and on both ends.
  - `meta.surfaces` gives the two rows' decks at the plinth's height.
  - New style `island` (bulkhead, cart; coin no). Style `cleaners` gains drycleaner and cart.
  - The `laundromat` style fixes `coin: ['yes']`, so rolling a non-machine kind in it always falls
    back to F.defaults. Use style `island` or `cleaners`, or pass `coin: ['no']`.
- **Placement:**
  - drycleaner: `L.roll('laundry','cleaners',{kind:['drycleaner']})`, in the plant behind the solid
    partition, never at the front; 0.9 clear front and back.
  - cart: style island or cleaners; loose in the aisles by the folding tables or washers, about 1 per
    6–8 machines; `shelf:['yes']` sometimes.
  - bulkhead: `L.roll('laundry','island',{kind:['bulkhead']},{w: n*washerW})`, down the middle of the
    floor. Take the decks from `F.build(spec).meta.surfaces` and put the washers on them at
    `z = surface.z`, backs to the chase, facing ±y. 2.1 m aisles on both sides.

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
- **Show gear** (id `showgear`, js/furnish-party.js; kinds machine, mic, deck, host, dj, speaker; styles room,
  snack, stage, club, goth, loft): the karaoke machine, a microphone on its stand, a stage deck (pieces stand on
  it at z = h), the host's desk, the DJ's desk, speakers.
- **Party lights** (id `partylight`, on the ceiling; kinds bar, head, ball, cluster, tube; slots `gel`, `gel2`;
  styles club, goth, retro, room): colored lamps that light the room, the mirror ball.
- **Lit floor** (id `litfloor`; checker, scatter, rings; styles club, retro): panels lit from below, walked on.
- **Banquette** (id `banquette`; kinds run and corner; styles sing, snack, club, salon): padded benches that
  butt end to end, a corner with its backs on +y and +x.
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
  - Back-of-house goods (kitchen and storeroom styles): `produce` (lugs, kraft cases or plastic
    crates, the top lug heaped with vegetables; a dunnage takes them too); `dishes` (a drying rack:
    dish racks of glasses or plates on edge, or stacks of plates and bowls); `pantry` (the one rack
    of a small kitchen: cases on top, then sacks, produce, cans and cases a level each).
- **Pallet rack** (rack kind `pallet`, style `bigbox`; BIGBOX_PLAN.md, research/bigbox-interiors.md
  4-5): a selective rack bay 2.44-3.66 x 1.07-1.22, to 6.1 m; orange or blue (and only a pallet rack
  is); 76 mm uprights with foot plates and bracing, step beams and wire decks at 1.9 m and every
  1.5 m above; shoppable goods on the floor and the first level (cases, sacks, cans, crates, or
  `lumber`: strapped bundles of boards), shrink-wrapped pallets of overstock above (a gap where one
  was pulled). L1: one block a level.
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
- **`basin: corner`** (`lavatory`): a small hand basin for Japanese toilet rooms (where the basin on
  the toilet tank doesn't count) and tight US rooms. Only the konbini restroom style rolls it.
  - A wall-hung quarter round of side w 0.3–0.4 (d = w), in the corner of the back wall (+y) and the
    right wall (+x).
  - The bowl is a darker disc with its drain. A small faucet in the corner aims out along the
    diagonal, and a trap runs into the back wall.
  - A quarter turn puts it in the left corner. `meta.corner`.
  - **Placement:** `L.roll('restroom', st, { kind: ['lavatory'], basin: ['corner'] }, { w: 0.3 })`.
    In a 1.05 × 1.45 Japanese toilet room, set the toilet's centerline 0.42–0.45 m from one side
    wall. That leaves about 0.35 m beside it, so the basin (w <= 0.35) fits in the other back corner;
    a centered toilet leaves only about 0.27 m, too narrow. Angle 0 puts the basin in the right
    corner; a quarter turn puts it in the left.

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

New slots: `base` (charbroiler); `side` and `flow` (dishtable); `shelves` (overshelf). Each has a
placeholder option for the other kinds. When a slot that belongs to one kind is set off its
placeholder, the spec becomes that kind (`fix`), so the checker can force one slot at a time.
Styles: diner and bar get all four new kinds; cafe gets pass, dishtable, overshelf; noodle and
takeout get pass, overshelf; bakery gets overshelf.

- **`charbroiler`**
  - Size: w 0.6–0.9, d 0.76–0.86, h 1.1–1.25 to the top of the backguard.
  - **Build:** a countertop broiler on short legs: the burner box, and a front panel with a knob for
    every 0.3 m; a grease trough on top of the panel; side walls rising past the grates; steel
    radiants running side to side, with glowing burners (`lamp`) between them; cast grate bars
    running front to back on two rails; a backguard with a flue slot. Sometimes burgers on the grates.
  - **`base` slot:** `stand` is an open stand with an undershelf, grates at 0.94; `chef-base` is two
    refrigerated drawers on casters, grates at 0.99; `floor` is a cabinet with a door, on legs,
    grates at 0.91.
  - **Placement:** on the cook line under the hood, beside the fryers and flat-top, back to the wall.
    Use `chef-base` when the line needs cold drawers.
- **`pass`** (a piece set in a wall opening)
  - Size: w 0.9–2.4 is the trim's outer width; d 0.3–0.45 is the shelf; h 1.9–2.15 is the top of the
    trim.
  - **Frame:** the wall's mid-plane is y = 0, the kitchen toward -y and the floor toward +y. The wall
    is 0.12 thick (`PASS_WALL`, the same as interiors' `WALL_T`).
  - **Build:** a stainless shelf through the window, its top at 1.22, with a gusset under the overhang
    on each face; a trim flange around the opening on both faces, with liners through the wall; a
    heat-lamp strip with a glowing element 0.41 above the shelf, hung on two rods from the head; a
    ticket rail with clipped tickets on the kitchen side. Sometimes plates of food under the lamp.
  - **Meta:** `wall`, `mount: 'wall'`, `inWall: 0.12`; `window: { x0, x1, z0, z1, y: 0, t, clear }`,
    the hole to cut, where `clear` is the opening the trim leaves; `surfaces`: the shelf top;
    `lights`: a warm spot shining down from the lamp.
  - Interiors.js does not use `meta.window` yet; the recipe must cut it.
  - **Placement:** in the partition between kitchen and floor, on the cook line's axis, -y toward the
    kitchen, centered on the wall's mid-plane. Cut `meta.window` in the wall and keep 0.9 m clear on
    both sides. `inWall` makes the plan checks skip it.
- **`dishtable`**
  - Size: d 0.7–0.76. Soiled: w 1.4–2.4, h 1.9–2.05. Clean: w 0.6–2.1, h 1.0–1.1.
  - **Build (both sides):** the top at 0.86, the same height as the dish machine's; a raised rounded
    rim along the front and the outer end, the machine end left open; a splash, legs on bullet feet,
    an undershelf.
  - **`side: soiled`** adds a pre-rinse sink; the pre-rinse unit (a mixing valve on the splash, a
    riser to a wall bracket, an arm, a spring around the hose, the spray valve); and a rack shelf on
    two posts over the outer end, with dish racks on it. **`side: clean`** is plain.
  - **`flow: ltr | rtl`:** which way dishes travel, seen from the front.
  - **Meta:** `machine { end: '+x' | '-x', x, z }`.
  - **Placement:** soiled table, machine and clean table in one touching row, backs to the wall. For
    `ltr`, the soiled table goes left of the machine (`meta.machine.end` '+x') and the clean one
    right ('-x'). The soiled end goes nearest the door from the floor.
- **`overshelf`**
  - Size: w 0.6–2.4, d 0.3–0.46. Single h 0.25–0.32; double h 0.6–0.7.
  - **Build:** flat-bar standards on the wall; shelves with an upturned back lip, on gussets. A
    double's upper gussets are short so they clear the stock below. The gussets drop out at L1.
  - **Stock:** stacks of half or quarter sheet pans, nested hotel pans, food boxes with colored lids,
    stacks of plates and bowls (`china`).
  - **Mounting:** z = 0 is the bottom edge. **Meta:** `wall`, `mount: 'wall'`, and `atZ` (the usual
    mount height: 1.55 single, 1.35 double).
  - **Placement:** on the wall at z = `meta.atZ`, above a worktable, a prep table or the range shelf,
    no wider than the piece below it.

- **`rackdolly`**
  - Size: w and d 0.53–0.56 (one 500 mm dish rack), h 0.45–1.45.
  - **Build:** a low frame on four casters; dish racks stacked 0.1 m a layer up to h, the top one
    holding plates on edge or upturned glasses. L1: the frame, casters and one block of racks.
  - **Placement:** past the clean dishtable, where clean racks wait to go back to the line. Styles
    diner, cafe, bar.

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

Family `checkout` (styles grocery, staffed, self; BIGBOX_PLAN.md): the staffed checkstand (belt,
rails, rollers, divider bar, scanner bed under glass, the light tower, register, card reader,
bagging counter with its carousel and bags, the lane light) and the self-checkout (kiosk, scanner
bed, tower, screen, reader, bagging scale on its posts, bag rack, lane light). Details at L0 only.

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

- **`bank` `tube`:** the drive-up teller's pneumatic tube terminal (asked for by kind only; no
  style rolls it). A cabinet at desk height (stainless top at 0.9), a hollow steel housing on its
  back half behind a clear door with the carrier lying in its cradle (L0), a send panel with a
  display and buttons, and the tube from the housing straight up into the ceiling (`h` is the
  ceiling's height, 2.3-4.5).
- **`bank` `pod`:** the universal banker's standing pod. Slot `metal` (chrome: frosted glass fin;
  brass: walnut fin). Styles `bank` and `modern` gain pod and coin; `classic` gains coin.
  - **Body:** a stone top at 1.07 over a walnut body on a dark plinth. The customer face is straight
    or bowed, by seed. A lowered 0.86 section at the right end. The banker's cupboard doors on +y.
  - **Screens:** a monitor on an arm (its post clamped on the customer side) faces the banker (+y). A
    tablet on a stand faces the customer (-y).
  - **Fin:** a privacy fin with a raked front edge at the left end, in frosted glass, or walnut with
    brass.
  - **Surfaces:** the low section, and the banker's strip of the high top.
  - **Placement:** `L.roll('bank','modern',{kind:['pod']})`, in the lobby, -y toward customers; 1.2
    clear in front, 0.9 behind; 2–4 in a row, instead of or beside a short teller line.
- **`bank` `coin`:** the coin-counter kiosk.
  - A cabinet on a plinth, with a kick plate.
  - A stainless tray on top (0.78–0.9), the hopper grate at its back.
  - The tower behind: its screen, a lit sign and three buttons.
  - On the front: the coin-return cup and the voucher slot (with paper).
  - **Placement:** against a lobby wall near the ATM or vestibule, front out; 0.9 clear.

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
- **`cellar` `kegbox`:** a direct-draw keg cooler. Style `bar` gains kegbox and cooler; `izakaya` and
  `karaoke` gain kegbox.
  - **Box:** stainless or black, on stainless leveling feet; one to three doors by length, each with
    a bar pull and hinges, hinged at the outer ends; the condenser grille, with slats, under them; a
    stainless top at 0.91.
  - **On top:** a chrome T tower on its flange; 2–6 faucets (shank, body, lever, tap handles in mixed
    colors); a drip tray with its grate under the spouts.
  - L1: the faucets become two blocks.
  - **Placement:** `L.roll('cellar','bar',{kind:['kegbox']})`, under or beside the back bar or the bar
    end (its top is a 0.91 surface), front toward the bartender's aisle.
- **`cellar` `cooler`:** the keg walk-in. New slot `door: shut | open`; w includes a 0.29 m CO2 bay.
  - **Shell:** insulated panels on the room's floor (no floor panel); the door opening near its left
    end, with a strip curtain (lapped strips on a bar).
  - **Door:** solid, overlaid on three strap hinges with pins, a latch and lever, a kick plate. Open
    swings 90 degrees out along -y and shows the tapped half barrels along the back wall, their lines
    running up to the evaporator or the ceiling. A shut cooler has nothing inside.
  - **Inside and on it:** the evaporator, with two fans, hangs under the ceiling at the back; a
    thermometer by the door.
  - **CO2 bay:** in the 0.29 m bay on its right, two 50 lb CO2 cylinders strapped to a bracket on the
    side wall, the regulator's line running into the wall.
  - It carries its own `meta.collide`.
  - **Placement:** `{kind:['cooler'], door:['shut' | 'open']}`, in the back room, sharing a wall with
    the back bar or tap wall; 1.1 clear in front. An open door needs about 0.95 beside its hinge
    side. Read the footprint with L.fp.
- **`pressing` `form`:** a finishing form, new slot `form: shirt | jacket | pants`. Style `cleaners`
  gains form and bagger.
  - **Base:** a steam cabinet on a kick, with a vent; a control box with two buttons; a treadplate
    pedal.
  - **Column:** chrome, up to the bag.
  - **Bag** (lofted from level ellipses), by form: shirt, a torso with a placket clamp and a tail
    clamp; jacket, a torso with broader shoulders and a collar sleeve; pants, a topper with a
    waistband clamp and two leg clamps hanging on rods.
  - **Placement:** `{kind:['form'], form:[...]}` (style cleaners); 1–3 freestanding in the plant near
    the presses; 0.9 clear.
- **`pressing` `bagger`:**
  - **Frame:** two uprights on foot rails with a low rail between.
  - **Head:** across their tops, cantilevered forward, with buttons and a seal strip.
  - **Film:** the poly roll on brackets, its film running into the head.
  - **Chute:** four plates under the head. The film bag hangs from it, mostly with a bagged garment
    inside.
  - **Hanging bar:** through the chute, from a drop bracket.
  - **Sealer pedal.**
  - **Placement:** back to the wall between the pressing line and the conveyor; 1.0 clear.
- **`pressing` `orders`:** the finished-order (assembly) rack, w 0.6–3.2, d 0.55–0.65, h 2.0–2.3:
  square posts on foot rails (one every 1.5 m or less), two rails between each pair, bagged orders
  (a few garments bare, a few slots empty) on both, blank slot cards standing on the upper rail
  every 0.3 m. Fitted to a wall run by the cleaners' fill.
- **`pressing` `tagger`:** the tag station, w 0.8–1.3, d 0.5–0.65, counter height: a cabinet with an
  open shelf of soiled-order bins, the top with the tag printer (a tag on the top before its slot),
  the tag gun and a roll of tags. L1: the bins one block.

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
### 6.36 Stairs and hatches

As built (js/furnish-stairs.js), family `stair`, styles basement, pub, shop, jp. These are the pieces a
recipe drops in to say "there is another floor". interiors.js cuts the floor at `meta.opening.rect`
under stairs down and an open hatch (a placed piece's `p.hole`: I.shell's floors, I.solids), never
under a shut hatch; nothing cuts a ceiling for `up` yet. Down stairs and hatches lead into a real
cellar room (interiors.js cellarOf, INTERIORS_GUIDE 1.4): the piece draws only the flight or the
ladder and the shaft's lining, the cellar's floor, walls, ceiling and racks come from the plan.



- Front is toward -y; the entry is always the -y edge.
- Pieces set into the floor carry:
  - `meta.wall`, which is only the checker's F4/F5 exemption for a piece below z = 0 (interiors.js
    ignores it on down stairs and open hatches);
  - `meta.sunk` (depth);
  - `meta.opening` `{rect: [x0, y0, x1, y1], z, depth, up?}`, the hole the room must cut;
  - `meta.entry` `{side: 'front', y, x0, x1, door?}`;
  - `meta.flight` `{risers, rise, going, drawn}`;
  - `meta.below` (m): how far the flight's run and the landing at its foot reach past the opening's
    far end, under the floor. The room keeps that much free past the piece (wayDown), and
    I.footprint leaves those boxes out of the piece's floor footprint.
- **`down`:** a straight flight from z = 0 down `fh` (2.6–3.0 m).
  - **Flight:** risers n = ceil(fh / 0.185), so 0.163–0.185 m each. Going 0.26–0.29 m. `w` is
    0.9–1.1 m, measured between the stringers' outer faces.
  - **Opening:** from the top nosing to the tread where headroom under the floor's edge reaches 2.03
    m. That is ceil(2.28 / rise) treads, about 3.4–4.1 m.
  - **Run under the floor:** every tread down to the cellar floor, then a last riser; the flight
    goes on past the opening under the far header, `meta.below` = its run past the opening + 0.9 m
    landing.
  - **Fade:** the first 7 treads are in full color, then they fade toward black.
  - **Treads:** closed risers with nosings. The landing nosing at the entry edge stands 2 mm proud.
  - **Stringers:** plumb-cut at both ends.
  - **Shaft:** lined with concrete each side the whole run, lighter above 1.25 m and dark below, its
    top 2 mm under the floor. The far header is the floor's edge (0.25 m) over the flight.
  - **Handrail:** on the +x side, 0.9 m over the nosings, on brackets from the lining.
  - **`enclosure: rail`:** a 1.07 m guard round the two long sides and the far end, open at the
    entry. Wood: balusters 0.12 m apart on a shoe. Painted: 4x4 posts with top, mid and shoe rails.
    Steel: pipe posts on foot plates, top and mid rails, a toe board.
  - **`enclosure: walls`:** a partition box (`wallH` 2.13–2.4 m, lidded) with a cased door opening,
    0.76–0.91 m wide and 2.03 m high (no door leaf). Inside the door, a landing of max(w, 0.9) m
    before the top nosing. The handrail runs on 0.3 m level over the landing, then returns to the
    wall.
  - **Collision:** the guard or walls above the floor, open at the entry. Below, one box per step;
    the linings up to the floor in the opening, to the header's underside past it.
  - **L1:** no risers or balusters.
  - **Placement:**
    - rail: an open floor rect of about (w + 0.1) × 3.4–4.1 m (2.5–2.9 m steep), with 0.9 m clear in
      front of the -y entry; cut the floor at `meta.opening.rect`.
    - walls: a box (w + 0.2) × (opening + 0.9–1.1 landing + 0.1) × 2.13–2.4 m tall; the door on the
      -y face with 0.9 m clear in front; cut the floor at `meta.opening.rect` and keep the landing
      inside clear.
- **`hatch`:** a pub cellar hatch, `w` 0.9–1.2 m by `l` 1.0–1.5 m.
  - **Leaves:** two, in a galvanized angle frame, resting on a lip. `leaf: plate` is 6 mm treadplate;
    `leaf: wood` is boards on battens. Each has a recessed lift handle near the seam and stiffeners
    underneath.
  - **Closed:** flush, its highest point 3.2 mm. It carries `meta.floor` (walked over). L1 is one
    plate.
  - **Open** (`meta.wall`): the leaves stand up on hinge knuckles, each held by a stay. A fold-up
    yellow safety rail (1.07 m) closes the sides and the far end, open at the entry. Below: a collar,
    the collar and the ladder well. A ship's ladder at 66 degrees (open treads) comes up at the
    entry end from the cellar floor at -`fh` (2.35–2.6 m); `meta.below` is its foot plus 0.9 m past
    the opening. Interiors place hatches open: the way down to the plan's cellar.
  - **Collision:** closed, one plate (walked over). Open, nothing over the hole: rings of boxes round
    it (the frame, the collar), the rail, and a box per ladder tread, so a walker steps down the
    ladder.
  - **Placement:** about 1.0–1.4 × 1.1–1.7 m; cut `meta.opening.rect`. Closed: walkable, but keep
    furniture off it. Open: needs 0.9 m clear at the -y end.
- **`up`:** the whole flight up to `fh` (2.7–3.3 m), with a 0.3 m landing nosing at the top.
  - **Opening** (`up: true`, z = fh): the ceiling hole, from where headroom runs out to the top.
  - **`rail`:** a newel at the foot and sloped balustrades each side. Its handrails end in the air
    above the top landing.
  - **`walls`:** side walls up to fh, with handrails that stop at the walls' top.
  - **Placement:** footprint (w + 0.1–0.25) × 3.0–5.3 m, with 0.9 m clear at the entry. Cut the
    ceiling at `meta.opening.rect` (the rear 2.5–4 m, z = fh).
- **`pitch: steep`** (style jp, wood only): risers up to 0.22 m, going 0.21–0.24 m, `w` 0.76–0.9 m,
  open risers. The opening is 2.4–2.9 m long.
- **Long outlines** (stringers, lining, ladder) are cut into pieces of 0.7 m at most, each its own
  part, with corners snapped off the 0.1 mm weld grid.

### 6.37 Door and wayfinding signs

As built (js/furnish-signs.js), family `sign`, styles us, jp, modern, vintage (slot `look`). No words
on any sign, so Japanese signs have no kanji.

- **Pictograms:** small plaques with pictograms only.
  - Each is a convex slab 3 mm proud and 1 mm sunk into the plate. All strokes of one figure are in
    one part.
  - Figures are AIGA-style: a head disc plus a torso with arms and legs. The woman wears a dress; the
    all-gender figure is half man, half woman. The accessible symbol is rods and an open wheel.
- **Kinds:**
  - **`restroom`:** `pict` men, women, allgender, accessible, or pair (man and woman with a divider).
    The plate is 0.15–0.23 m across (a pair 0.25–0.32 m). `plate: round` is only for a single figure
    on jp, modern or vintage. US tactile signs (`braille: strip`, looks us and modern) carry four
    braille cells under the pictogram.
  - **`staff`:** a person in a red no-entry ring with a slash.
  - **`office`:** a person at a desk.
  - **`arrow`:** the hall sign, 0.3–0.6 m long: a `pict` at one end and an arrow (`dir` left, right,
    ahead) at the other. `mount: flat`; `flag` (an arm off a wall plate); or `ceiling` (two stems to
    canopies, `drop` 0.15–0.5 m). Flag and ceiling plates are drawn on both faces, with the arrow
    keeping its physical direction.
- Open / closed boards are not in this family: there are too many kinds, and their words need a
  typeface. They will be textures.
- **Colors by look:** us: dark plate, white figures. jp: light plate, blue men, red women. modern:
  stainless or black. vintage: brass, walnut or green with brass figures.
- **Mounting:** flat: back on y = t/2 (t 4–8 mm), z from the plate's bottom edge. Flag: wall at
  y = (w + 0.05)/2, given in `meta.back`. Ceiling: top at z = h + drop. `meta.tactile`: the braille
  baseline's height above the plate's bottom edge.
- **L1:** each figure and arrow is one block, and the no-entry ring is four segments.
- **Placement:**
  - restroom / staff / office (flat): on the door's latch-side wall, centered 0.3–0.45 m past the
    frame. US tactile: plate bottom at z = 1.22 - `meta.tactile` (about 0.023) or a little higher, so
    the braille sits 1.22–1.52 m up. Elsewhere: plate center about 1.5 m, or on the door itself.
  - restroom (flag): bottom edge at 2.03 m or higher, beside the restroom door.
  - arrow: flat, center at 1.5–1.8 m; flag, bottom edge at 2.03 m or higher; ceiling, bottom at 2.1 m
    or higher, square to the hall.

### 6.38 Screens

As built (js/furnish-screens.js), asked for by INTERIORS_GUIDE.md section 5. In recipes it replaces
walldecor's `tv`.

Big-box additions: the picture `demo` (a store's demo loop, a landscape of sky, sun, ridges and a
lake) and the style `store` (wall sets 43 to 85 inches): an electronics store's TV wall.

Mounting:
- Every piece sets `meta.wall` and marks its mounting part `wall` (F6 grounds the piece through it).
- `meta.mount` is `wall`, or `ceiling` for the ceiling and projector mounts.
- Wall pieces: the back is on the plane y = depth/2, the front faces -y, and z = 0 is the set's
  bottom edge.
- Ceiling pieces: the top is on the plane z = h (the ceiling) and z = 0 is the lowest point.
  `meta.hang` is the distance from the ceiling to the bottom edge.

**The set:**
- `screen` has slots `mount`, `sets` and `content`, and dims `size` (inches), `tilt` (degrees) and
  `drop` (m).
- Sets are 16:9, sized from the diagonal. A 55" set is 1.22 × 0.69 m, with a 1 cm bezel and a 1.4 cm
  chin.
- Depth is 3.8–6 cm: a back housing behind a thinner panel. The glass sits 1 mm proud of the bezel.

**Mounts:**

| Mount | Build | Sizes and tilt |
|---|---|---|
| `wall` | A low-profile plate and two straps; the set stands 3 cm off the wall. | |
| `tilt` | A plate, four level arms, straps on the set. The top leans out so the face looks down. | Tilt 5–8 degrees |
| `ceiling` | A canopy, a 25 mm pole, a tilt head, an adapter plate on the set's back. `drop` is 0.3–1.2 m, never less than half the set + 12 cm, so the set clears the ceiling. | Tilt 3–8 degrees |
| `corner` | A plate and two links with an elbow knuckle. The set is turned 45 degrees to face out of a corner on its +x side, its near end 5 cm off the wall. | 32–65" |
| `row` | Two to four sets (`sets`) side by side, 6 cm apart, each on two arms from one wall rail. | 43–65"; 60" max for three, 55" for four. Tilt 3–6 degrees |
| `videowall` | `sets` grid (2x2) or strip (1x3), 2 mm bezels and 1 mm seams, on aluminum rails. One picture runs across all the panels. | 46–55" panels |
| `projector` | A canopy and pole (`drop` 0.15–0.6), a cross cradle and hub on a 0.42 × 0.33 × 0.13 body, the lens barrel off-center at the front, vent slots, a lamp. `size` is the picture it throws. | |
| `rolldown` | An aluminum case with end caps on the wall; the cloth pulled down with black borders (a 22 cm drop above the picture), a weighted bar and a pull tab. | 80–120" |

**Content** is the picture: lit sharp blocks on the glass, in layers 0.6 mm apart, each a hair inside
its outline (no shared edges, no coplanar sides); no words, logos or brands; numbers are seven-segment
blocks.

| Content | What it shows |
|---|---|
| sports | Mown stripes, lines, two kits, a crowd, a score bar |
| menu | A header, three photo columns (burger, cup, fries), rows and prices |
| rates | A header with the time; rows of a label and two rates |
| queue | A big now-serving number, the next four by counter |
| karaoke | A sunset gradient with hills and a sliced sun; two lyric lines, the first wiped in cyan |
| news | A city shot, a red lower third, a clock box, a ticker, a live tag |

**Styles:**

| Style | Mounts | Content | Sizes |
|---|---|---|---|
| sportsbar | Any | sports, news | |
| pub | tilt, wall, corner, row | | 40–75" |
| diner | wall, tilt, corner, ceiling | | 32–65" |
| fastfood | row, wall, videowall | menu | |
| cafe | row, wall | menu | 43–55" |
| bank | wall, tilt, videowall, row | rates, queue, news | |
| laundromat | wall, tilt, ceiling, corner | news, sports | 32–55" |
| snackbar | corner, wall, tilt | karaoke | 32–55" |
| konbini | ceiling, wall | menu, news | 32–50" |

**L1:** drops the picture (the glass keeps its base color) and thickens thin plates to 1 cm so they
need no grid.

**Meta:** `meta.screen` gives the picture's w, h and bottom (the z of its lower edge).

**Placement:** recipes must pass `{ mount: [...] }`: the sportsbar style rolls all eight mounts.
- tilt / wall: on a side or feature wall, the bottom edge (z = 0) at 2.3 m. 55–65" where it's watched
  from the bar, 75–85" over the floor.
- ceiling: set `drop = ceilingH - 2.3 - (hang - drop)`, taking `meta.hang` from a trial build, so the
  bottom edge lands at 2.3 m. Skip it when the ceiling is under 2.3 m + the set's height + 0.35 m;
  use a wall mount instead.
- corner: the plate on one wall about 0.15 m from the corner, the set's +x side toward that corner,
  the bottom at 2.2–2.3 m. Mirror x for the other corner.
- row: centered over the back bar, the rail on the back bar's wall. z puts the bottom edge 0.6 m or
  more above the bar top (1.7 m or more); aim for 2.1–2.3 m. Width (n x the set's width + 0.06 x
  (n-1)) no more than the back bar's length.
- videowall: centered on the far feature wall, its bottom at 1.2–1.5 m, its top under the ceiling.
- projector: on the room's center line, about 1.5 x the picture's width out from the screen wall.
  `drop` puts the lens level with the screen's top, or just above it.
- rolldown: the case top under the ceiling (z offset = ceilingH - h), centered on the feature wall,
  facing the projector.

### 6.39 Service stations

As built (js/furnish-stations.js, id `station`); asked for by INTERIORS_GUIDE.md section 5. A
floor-standing service unit, modular by the kit on its top. Its back faces the wall at +y and its
user stands at -y. Loads after js/furnish-equipment.js (F.kitTools).

- **Slots:**
  - kind: server, condiment, coffee, water, host, pos, bus, buscart;
  - finish: wood, laminate, stainless, black;
  - top: laminate, stone, stainless, wood;
  - hutch: none, shelf.

  Dims w, d, h per kind (section 7). h is the top's height; for the host stand, its high front edge;
  for the POS, its overall height.
- **Rules:**
  - A POS is black or white plastic (finish black or laminate) and has no top (laminate as a
    placeholder).
  - A host stand is wood, laminate or black, with a wood, laminate or stone top.
  - A stainless station has a stainless or stone top.
  - Only the four cabinet kinds carry a hutch.
- **Styles:** diner, cafe, pub, sportsbar, restaurant, famires, konbini, cstore, shokudo, ramen,
  hotel. Wood is oak, walnut (hotel, restaurant) or hinoki (shokudo, ramen).
- **Cabinet** (server, condiment, coffee, water):
  - a recessed vinyl toe kick (stainless: round legs on bullet feet, the carcass 0.15 m up);
  - side, back and floor panels; dividers between bays;
  - overlay doors with chrome bar pulls;
  - a top overhanging the doors by 25 mm.
  - Bays by kind:
    - server: an open bay (a shelf with a gray bus tub on it, another tub with plates on the floor)
      plus one or two doors;
    - condiment: doors plus a trash bay (a door with a black push flap on a hinge rod);
    - coffee and water: doors every about 0.9 m.
- **Hutch:** a back panel on the wall (`wall`), two sides, and a shelf 5 cm over the tallest kit.
  On it: upturned glasses (server), lids (condiment), cup stacks (coffee) or upturned cups (water).
- **Kit:**
  - **server:** a POS terminal at the back right; a plastic glass rack at the back left (a grid, two
    rows of upturned glasses); a cutlery bin in front (3–4 wells of forks, knives, spoons) and a
    napkin stack; a bare landing between them when there is 0.2 m or more (`meta.surfaces`).
  - **condiment:** a stainless trash grommet with a black flap over the trash bay; at the back, a lid
    tray (2–3 stacks), a sleeve holder, stir sticks in a cup; at the front, two thermal carafes
    (black pour lids, spouts, handles) and a sweetener caddy (pink, blue, yellow and white packets).
  - **coffee:** 2 brewers (3 from 1.6 m), each a body with a head, brew funnel and panel over an
    airpot (base ring, pump head, plunger, spout); cups in three sizes on a steel plate; a lid tray;
    a creamer dispenser with two taps over a drip tray; a sweetener caddy and stirs; from 2.0 m, a
    hot case (glass on corner posts, a lit canopy, rolls on the deck).
  - **water:** a beverage dispenser (stand, drip tray, clear jar with water, lid, tap and red lever);
    a hot-water pot (stainless or white: lid, pump button, spout, panel); a steel cup rack of upturned
    tumblers in two rows; a stack of cups.
  - **host:** a plinth, trapezoid sides, a raised-panel front; an open back (the host's side) with a
    floor and a shelf holding menus in slots, plus a stack lying on the floor; a slanted top (drop up
    to 0.12 m) with a pencil ledge at its low edge, and a tablet and a reservation book on the slope.
  - **pos:** a weighted base, a neck up to a hinge; a tilted 15 in touchscreen (an order screen: top
    bar, ticket column, 3x3 keys); a card reader on its side. `meta.mount: 'counter'`; stands at z 0.
- **bus:** a cabinet (stainless, laminate or black, never wood) with an open bay and a trash bay;
  on its top two bus tubs, one of soiled plates, scraps, a glass and a mug, the other of gray soak
  water with cutlery standing in it. No hutch.
- **buscart:** a three-shelf utility cart (stainless or black) on casters with a push handle, a tub
  on each shelf between the corner posts (plates in the top one). L1: shelves only.
- **L1:** cabinet panels as plain boxes; each kit item one block or cylinder; contents of open boxes
  (glasses, cutlery, dividers, plates, packets) dropped; the POS keeps its screen face.
- **Meta:**
  - mount: floor (pos: counter);
  - clearance: front 0.9 (server, water), front 1.2 (condiment, coffee); host 1.2 front + 0.75 back;
    pos 0.45;
  - collideSplit at the top + 2 cm;
  - surfaces only over bare top (the server's landing);
  - `top` is the highest point (hutch or tallest kit).
- **Budget** per kind (L0 / L1): server 8,000 / 800; condiment 14,000 / 1,000; coffee 18,000 / 1,800;
  water 8,000 / 800; host 3,000 / 400; pos 600 / 100; bus 9,000 / 900; buscart 9,000 / 900.
- **Placement** (recipes should force `kind`):
  - server: back to a side or back wall of the dining room within about 3 m of the kitchen door, off
    the main aisle and out of the guests' path from the door; 0.9 m clear in front.
  - condiment: cafe, back to a wall 1.2–1.5 m past the register, off the queue line; 1.2 m clear in
    front; trash bay toward the exit.
  - coffee: US c-store, front and center in view of the door, back to a wall or end cap, outside the
    2.4–3.7 m entry zone. Konbini: beside the register counter. 1.2 m clear in front.
  - water: shokudo, ramen or famires, back to a wall near the seating or the counter end, where
    diners pass it on the way to their seats. Ramen: by the ticket machine. 0.9 m clear in front.
  - host: freestanding 1.5–2.5 m inside the entrance, facing the door; 1.2 m clear in front, 0.75 m
    behind.
  - pos: on a top via `meta.surfaces`, never on the floor; needs about 0.4 m of clear top and 0.45 m
    of reach in front. Bar: at the service-well end of the bar, or on the back-bar counter. Cafe:
    beside the espresso machine. Diner: at the end of the counter, by the register.
  - bus and buscart: sit-down dining rooms of about 60 sq m and up, back to the wall nearest the
    kitchen door (within 5 m), 0.9 m clear in front; a diner's on the back wall between the back
    line and the kitchen door. Styles `bus` (both kinds) and `wagon` (the cart, Japan).

### 6.40 Building services (js/furnish-services.js)

Family `services` covers what a working room has on its ceiling and walls besides its lights
(INTERIORS_GUIDE.md 1.8). Its slots are `kind`, `face`, `head`, `finish`, `sense`, `em` and `region`
(placeholder rules: only the kind that uses a slot varies it).

- **HVAC:**
  - `diffuser` (2×2 4-way, cones or plaque face);
  - `return` (perforated or bar grille);
  - `slot` (linear slot diffuser);
  - `round` (round ceiling diffuser);
  - `duct` (exposed spiral duct with drops and round diffusers; w is its length);
  - `cassette` (Japan's 4-way ceiling cassette);
  - `exhaust` (restroom fan grille);
  - `thermostat` (US thermostat or Japan's wall controller, by `region`).
  - Japan's wall split is wallkit `ac`.
- **Life safety:**
  - `sprinkler` (pendent or concealed; white, chrome or brass);
  - `detector` (smoke or heat);
  - `emergency` (US twin-head wall unit or Japan's round ceiling unit; `em` follows `region`);
  - `pull` (manual pull station);
  - `hornstrobe`;
  - `kclass` (class K extinguisher, its bracket and sign).
- **Frames:**
  - A ceiling kind's mounting part is on the plane z = h, its lowest point at z = 0, and it is
    placed at z = H − h.
  - A wall kind's back is on the plane y = d/2, its bottom at z = 0, and it is placed at its mounting
    height.
- **Styles:** `us` (everything but the cassette); `jp` (cassette, exhaust, detector, emergency,
  thermostat).

Family `panelbank` is the electrical panel bank: a panelboard, sub-panels (`subs` none, one, two), a
fused disconnect (`disconnect`), the wireway gutter over them, and conduits strapped up the wall to the
ceiling (h, set to the room's height). The panel tops sit at 1.95 m. `meta.clearance.front` is 0.9 m
(NEC 110.26).

**Budgets (L0 / L1):**
- diffuser, return, slot, cassette: 2,400 / 120;
- duct: 6,000 / 700;
- sprinkler: 700 / 80;
- detector: 1,200 / 100;
- emergency: 1,600 / 160;
- kclass: 4,000 / 300;
- panel bank: 9,000 / 900.

The material `perforated` (staggered 4.8 mm holes) is the return grille's face.

### Warehouse and parcel work (`js/furnish-ware.js`, family `warefix`)

What a warehouse, a cold store or a parcel depot works with that no other family has. Racks, shelves, pallets, roll
cages, cartons, pallet jacks, lockers, desks and mail boxes stay where they were (`rack`, `stock`, `utility`, `lockers`,
`office`, `dispatchdesk`, `boxwall`); lift trucks and trucks are never modeled.

- `dockdoor` (a sectional truck door shut in its tracks, seen from inside), `leveler` (the dock plate), `lane` (a place
  painted on the floor), `belt`, `rollers`, `chute` (the sorting line, a length each, set end to end), `charger`,
  `wrapper`, `mesh` (wire wall), `unitdoor` (a storage unit's door), `evaporator` (mount wall), `compressor`, `colddoor`,
  `strips` (walked through), `hamper`, `lettercase`, `camerawall` (mount wall).
- Four looks: depotblue, safetyorange, millgreen, bargered. A place keeps one (`js/industry-inside.js`).
- No words: a plate or a label is a bar or two. Budgets: 1,200 (lane) to 26,000 (lettercase).

### 6.41 Casino set (js/furnish-casino.js)

Family `casinofix`, made for the big casinos (the printed tables and small slots of 6.22 stay as they are). Slots:
`kind`, `theme` (royal, classic, deco, desert; also the four styles) and `base` for seats (swivel or fixed). A room
gives every piece the same theme. Tables: the dealer stands at +y, the players at -y. Felt and screens carry shapes and
numbers, never words.

- **Tables:** `blackjack` (half moon, six places), `baccarat` (seven places round an oval), `roulette` (a wheel of 37
  pockets and its layout), `craps` (a deep tub, two matching ends and a middle), `poker` (nine places, cups in a wooden
  track), `wheel` (the big wheel, 48 pegs, its own small counter).
- **Machines:** `slot`, `bank` (a row; over 2.15 m high it gets a lit sign), `island` (two rows back to back), `ring`
  (six or seven round a column with a lit drum). Games change along a row; most neighbors come in pairs.
- **Seats:** `chair` (seat 0.475) and `stool` (seat 0.63, for the machines).
- **Pit and cage:** `podium`, `chipcab`, `lamp`, `cage` (bars, an arch and a tray per window), `chipbank`,
  `counttable`, `dropcart`, `notes`, `players` (the club's desk), `kiosk`, `ropes`.
- `F.CASINO.seats(spec)` gives where a table's players sit; `F.CASINO.THEMES` its colors.

**Budgets (L0 / L1):** tables 26,000 to 34,000 / 420 to 620; slot 5,600 / 90 (a slot is about 3,500 / 76 as built);
bank and island by width; seats 7,000 / 150.

### 6.42 Palace set (js/furnish-royal.js)

Family `royalfix`, the French eighteenth century: white and gilt frames, fluted legs, crests of shell and scroll. Slots:
`kind`, `tone` (white, blue, crimson, green: its cloth and painted panels; also the four styles) and `art`, which only
`panel` shows. A room gives every piece one tone. No words. `F.ROYAL` lists the kinds, tones and arts. It is built with the
casino set's own kit (`F.CASINO.kit`) and loads after it.

- **Seats:** `chair` (an oval back), `armchair`, `bench`, `sofa`, `throne`.
- **Tables:** `console` (at a wall), `center` (round, an urn of flowers on it), `side`, `desk`.
- **Standing:** `clock`, `urn` (on a plinth), `column`, `screen` (four leaves).
- **Walls:** `panel` (base, low panel, rail, tall panels, cornice) and `pilaster` stand on the floor against the wall, `h`
  the room's own height; panels set side by side at one height and depth run on as one. `art`: `plain`, `silk`, `medal`, `trophy`; keep
  one along a wall. `mirror` and `sconce` hang (z = 0 is their lowest point).
- **Ceilings:** `ceilpanel` (a painted sky, seen from below) and `chandelier`: six candles under 1.05 m wide, sixteen under
  1.75, thirty-two over that. Its height follows its width. Chandeliers and sconces light their room (`royalfix` is in
  js/interiors.js's `LAMPS`), one lamp to each piece.
- **Doors and windows:** `overdoor` (one panel, 0.5 to 3.1 m high, over a door or under a window; as deep as `panel`) and
  `drape` (two curtains and a valance; stands at a window's side of the room, `w` past the opening; `art: 'silk'` puts cloth behind it).
- **Pictures:** `portrait`, one of four (the king, a lady, a rider, the gardens) by `colors.seed`; hangs, 1.1 to 2 m wide.
- **Bars:** `bar` (runs join side by side at one width), `backbar` (against the wall behind it, 1.1 m clear between),
  `roundbar` (4.8 m across, its stools about 0.3 m out) and `barstool` (seat 0.76 m).
- **Music:** `harpsichord` (its player at the front, the bench of the set before it; the long straight side, on the player's left,
  goes against a wall, and the lid is propped open from there).
- **Hotel:** `keys`, the pigeonholes behind a hotel desk.
- **Its carpet** is the floor material `floor.carpet-royal.0` to `.3` (crimson, blue, green, cream), not in the floor family's
  own slots: nothing rolls it by chance. `floor.wall-royal.0` and `.1` are a striped paper for walls (blue, crimson).
- **Bedroom and food:** `bed` (four posts, curtains), `cakes` (a glass counter, served from behind), `champagne` (a
  tower of glasses), `buffet` (an island, food on both sides).

`mirror` shows a painted room (windows, a floor running away, a chandelier), not a true reflection; it may be 1 to 2.4 m wide and up to 5 m high.

**Budgets (L0 / L1):** seats 8,000 to 16,000 / 220 to 320; tables 7,000 to 22,000 / 220 to 420; a panel by width, about 5,600
/ 180 per meter-wide piece and far less as built; chandelier 13,000, 28,000 or 52,000 / 560, 1,300 or 2,000; food by width.

### 6.43 Feast set (js/furnish-feast.js)

Family `feastfix`: what the guests of a palace eat, play and watch while the water comes up. It takes its `tone` from
`royalfix`, uses that set's kit (`F.ROYAL.kit`) and loads after it. `level` (ankle, knee, waist) shows only on `flood`. No
words: the joke is in the things.

- **Great rooms:** `borne` (a round settee), `topiary`, `hightable`.
- **Banquet:** `feast` (a long table laid; `F.FEAST.places` gives its seats), `cakepalace`, `fountain`, `relic`.
- **Fine dining:** `tiny` (a table for two), `trolley`, `blank` (a picture of nothing), `niche`, `domerack`.
- **Toy farm:** `cottage` (a counter, served from behind), `sheep`, `fence`, `mill`, `hay` (a seat), `pails`, `coop`,
  `trough`, `tea`.
- **Theater:** `arch`, `backcloth`, `waves`, `cloud` (hangs), `flood` (the tank and its boat), `loge`, `stalls` (a row of
  seats), `foot` (footlights), `gauge`, `omen` (a feast painted at higher and higher water).
- **Behind the scenes:** `prep` (work in hand; stands on a table), `coppers` (pans on a wall rail), `gowns`.

Parts with things standing inside them (a tank, a dome, a cloth to the floor) are listed in its `ROUND` map, which tells
the checker they are hollow.

**Budgets (L0 / L1):** most kinds 3,000 to 20,000 / 160 to 1,050; `arch` 30,000 / 1,300, `flood` 26,000 / 1,400, `cottage`
52,000 / 1,500; `feast`, `stalls`, `gowns`, `coppers`, `fence` and `waves` by width.

### 6.44 Old casino set (js/furnish-bourbon.js)

What an old downtown casino has kept since the twenties, for Jazz Age. Two families, no words on any of it.

- **`bourbonfix`**, on the casino set's kit (`F.CASINO.kit`), always its `classic` theme: `levers` (a row of slot machines
  with levers, one to each 0.62 m), `roundbar` (4 to 4.6 m across, copper top, a tower of bottles, a lit canopy; the staff's
  way in is at the back; `F.BOURBON.stools` gives the places round it), `pigeon` (the hotel desk's wall of keys and letters),
  `still` (a copper pot still and its barrel), `phone` (a wooden telephone booth, its door half folded), `shades` (glass
  shades on a brass bar, lit, hung low over a table of games), `trough` (a copper trough to wash coins off the hands),
  `buckets` (coin buckets on a stand), `oysters` (an oyster counter with a bed of ice and globe lamps), `barend` (a panel for
  the open end of a bar).
- **`billfix`**, on the museum's kit: `bills`, a row of framed pictures as wide as asked. Twelve pictures (four players, a
  house with an iron balcony, a cocktail, a hand of cards, a paddle steamer, a saxophone, piano keys, a dancer, a drum) in
  eight sets of colors, rolled from the piece's own seed.

### 6.45 Backstairs set (js/furnish-backstairs.js)

Family `backfix`: what the staff of a palace use that no other house has. Same `tone` and kit as `royalfix`; loads after
`feastfix`. No words.

- **Hung:** `camera` (a dark dome, on the ceiling), `bells` (the servants' bells, on springs), `bars` (gilt, for the
  opening of a cashier's window: set `w` and `h` to the opening).
- **On a top:** `till`.
- **Bell desk:** `bellcart`, `baggage` (a stack of trunks and boxes), `bagrack` (bags on shelves).

**Budgets (L0 / L1):** `camera` 1,500 / 120 to `bellcart` 13,000 / 760; `bells` and `bagrack` by width.

### 6.46 Cellar bar of the revolution (js/furnish-revolt.js)

Family `revoltfix`: the bar under Louis'. Its `tone` is its wood, paint and iron (`tavern`, `smoked`, `bleached`,
`oxblood`). Loads after `backfix`. No words, no blood.

- **The bar:** `barricade` (palace furniture piled against a counter; bar front toward the guests), `dresser` (jugs and
  bottles behind it), `tun` (a great cask with a tap).
- **To sit at:** `planktable`, `plankbench`, `candlebarrel`, `caskstool`.
- **To look at:** `scaffold` (a clean guillotine on its stage, roses in its basket), `press`, `sheets` (pamphlets on a
  wall: lines and small pictures), `banners`.
- **The vault:** `pillar`, `ribs` (hung from the ceiling; its foot at the pillar's top), `stonearch` (blind, at a wall).

Its room asks for `floor.wall-rubble.n` as its walls and `floor.flagstone.n` underfoot (js/furnish-floors.js `FINE`).

### 6.47 The Royal Getaway (js/furnish-getaway.js)

Family `getawayfix`: a carriage ride through a painted forest, and its gift shop. `tone`: `gilt`, `rose`, `celadon`,
`midnight`. No words, no real animals.

- **The ride:** `carriage`, `horse` (carousel, on its pole), `track` (5 cm high, walked over), `canopy` (hung) and `mast`.
- **Along it:** `flats` (painted scenery; slot `scene`: `forest`, `village`, `fields`, `palace`), `barrier`, `hut`, `coin`.
- **The shop:** `giftwall` and `gifttable` (slot `goods`: `crowns`, `fans`, `carriages`, `globes`), `gifttill`, `fanwall`.

### 6.48 Barns (js/furnish-barn.js, js/furnish-stable.js, js/furnish-dairy.js, js/furnish-farmshop.js)

What stands inside a farm barn. `look`: `hewn`, `gray`, `sawn`, `white`, `log`. In `white` only the wall and stall
boards are whitewashed; frame, rafters, roof boards and loft floor stay dark aged wood. No animals, no words.

- **The building:** `barnframe` (`bay`, `post`, `lamp`; slot `way: left` leaves the girts out where big doors are),
  `loftkit` (`stair`, `ladder`, `rail`, `gate`, `hatch`, `stage`, `track`, `trolley`), `barndoor` (`slide`, `leaf`, `metal`: the milk house's, `cold`: the cold
  store's, `section` and `track`: an overhead door, one section of it and the rails it runs in).
- **Stock and feed:** `stallkit` (`panel`, `door`, `doorway`, `doorwayr`, `rails`, `pengate`, `gateopen`, `hayrack`,
  `tub`, `trough`, `feeder`, `calfpen`, `wash`), `haykit` (`stack`, `steps`, `loose`, `round`, `bank`, `bed`),
  `feedkit` (`bins`, `grainbin`, `soilbin`, `scale`, `cart`, `auger`), `tackkit` (`trunk`, `tote`; saddles are
  `gearrack`).
- **Walls and harvest:** `barnwall` (`tools`, `bridles`, `hats`, `hand`, `sprayers`, `twine`, `ladders`, `lanterns`, `harness`), `harvestkit` (`crates`,
  `empties`, `bins`, `baskets`, `press`).
- **Cows and milk:** `dairyline` (`tie`, `tieend`, `free`, `freeend`, `manger`, `grate`, `milking`, `pitrail`, `pitstair`,
  `tank`, `chiller`, `vacuum`, `units`, `cans`). `tie` and `free` are one place each and stand side by side, the `end`
  closes the row. `grate` lies in a gutter and `pitstair` in the pit, both below the floor (js/barn-shell.js `S.sunk`).
  The milk house's walls, tile, ceiling and floor are js/barn-rooms.js, not a family.
- **The one-room buildings:** `farmshop` (`compressor`, `washer`, `welder`, `evaporator`) for the workshop, the sheds
  and the cold store; `farmstand` (`produce`, `jars`, `preserves`, `bake`, `icebin`, `cocoa`, `seeds`, `trailmap`, `till`,
  `stands`, `wreaths`, `trays`, `sorter`, `flats`, `potting`) for the stands, shops and the potting shed. `look` also picks
  how a piece is built: `hewn` stepped shelves, `gray` metal, and so on.
- **Japan and Okinawa (js/furnish-ricetea.js):** `ricekit` (`dryer`, `husker`, `sorter`, `keeper`, `nursery`, `bags`),
  `teakit` (`leafbox`, `steamer`, `dryer`, `sieve`, `chests`, `tasting`), `kakikit` (`drying`, `peel`, `packing`: the
  table where cartons are filled). `crop` on a spec (`kaki`, `berry`) picks the fruit in `harvestkit`, `farmstand` and `packing`.
- **Grain runs along the timber.** Round logs go through `c.wood`, which stretches the grain down the length; a plain
  cylinder shows rings around the log.
- **Shut doors are two layers of boards,** so no line of daylight shows between them.

### Trade shop machines (`js/furnish-tradeshops.js`, family `craftfix`)

What the repair and trade shops work with that no other family has. Lifts, tire machines, lathes, drills, saws, benches,
tool chests and racks stay where they were (`carlift`, `garagemachine`, `metalmachine`, `woodmachine`, `tradebench`,
`toolchest`, `storerack`, `yardrack`); cars and machines in the bays are the yard's own props, never modeled here.

- `mill`, `press`, `brake`, `tanks` (a plating line), `offset` (a printing press), `cutter`, `folder`, `cask` (a barrel
  being raised, or over its fire), `shapestand` and `boards` (surfboards), `nets`, `traps`, `blockmaker`, `mixer`,
  `blocks` (blocks curing), `panels` (car doors, hoods and bumpers),
  `table` (packing, or putting things together), `trays` (a rack on wheels: plated parts, doors, painted trim).
- Four looks: shopgreen, machinegray, safetyblue, oldcream. The look also picks how the thing is built: a `press` is a
  punch press or a hydraulic one, a `brake` a press brake or a shear, `boards` stand or lie. `js/trades-inside.js` asks
  for the look it needs.
- No words. Budgets: 12,000 (shapestand) to 34,000 (traps).

### Factory machines (`js/furnish-millkit.js`, then one family to a trade)

`F.millKit` is what they are all put together from: legs, belts, motors, control cabinets, pipes, tanks, hoppers, fences,
platforms and the goods that lie on them. It has no pieces of its own. `millFam` makes a family; `millOf` hands a machine
its parts. Sizes come from `MACHINES` in `js/factory-rules.js`. Work runs from left to right, the front is where people stand.

- Four looks: facsteel, facgreen, facblue, facwhite. What a machine makes goes with its look (fish, vegetables, meat,
  bread; hotel, hospital, workwear, restaurant linen), so one room keeps one look and changes the seed.
- `foodline` (`js/furnish-foodline.js`): icebins, fillet, rails, grinder, prep, kettles, oven, retort, freezer, canline,
  packline, palletizer, stall, lots, icetank, iceblocks.
- `linenline` (`js/furnish-linenline.js`): sorting, washers, tunnel, dryers, ironer.
- `tankline`: mill, brewhouse, tanks, vats, press, stills, steamer, koji, bottler, washerline, pasteur, jars.
- `printline`: rolls, webpress, sheetpress, plates, binding, bundler.
- `handline`: carding, spinning, looms, reeling, basins, cutting, sewing, lasting, pianos, strings.
- `assyline`: cnc, weld, assembly, inspect, stamping.
- `hallgear`: jig, sections, plasma, forms, batcher, lathe, veneer, glue, hotpress, trim. Stands and jigs only: the ship or
  the plane itself is not modeled.
- `bulkline`: bins, hammer, mixer, pellet, roller, sifter, bagger, crusher, pans, centrifuge, dryer, reactor, column, drums,
  tearoll.
- `cleanline`: servers, batteries, airunits, tools, pumps, testers.
- For utilities and depots (`F.plantKit` in `js/furnish-heatline.js` is what they share: mounds, ladders, rails, gratings,
  stairs, bolted shells; sizes in `js/utility-rules.js`, front a small walkway deep):
  `heatline`: coalheap, coalmill, boilers, oldboilers, turbine, ash, fans, bigpumps, softener, chillers, icetanks, heatex,
  hottank, towers. `wireline`: transformer, switchgear, relays, cableracks, frame, switches, operators.
  `wasteline`: bunker, heapwall, furnace, gasclean, sortbelt, baler, chute.
  `depotline`: filters, dosing, retorts, winding, trucksets, bodywork, sorttable. No vehicle is drawn.
- Large plates are never left bare. `c.dress(name, material, box, color, sides, {w, p, r})` gives a side what such a machine
  really has: joints with bolts, and in their cells what `w` lists (0 hatch with a handle, 1 louver, 2 cable box, 4 round
  cover, 6 steel door with hinges and latch, 9 corner bolts only). Concrete gets the joints of its formwork. `c.cover` is a
  round lid, `c.stays` the posts that hold a brick furnace, `c.bands` the joints of a round shell. Ends, backs and low tops
  of large boxes get it by themselves (not where the machine dressed that side, and not the sides named in `c.skip`: put
  `c.skip = 't'` where goods lie on the top).
- A machine over its triangle budget is built again with fewer fittings (`c.lite` 1, then 2). It should stay the exception.
- In the families after `linenline`, `millFam`'s last argument says which parts are one thing, by kind (`'*'`: by all):
  `'kettle leg stack; pipe valve'`. Their far forms draw valves and gauges as plain boxes, so both forms are as large.
- A floor holds many, so the far form stays under 2,600 triangles for a 13 m machine and near 300 for a washer.
- The checker sorts parts by name: parts that sink into each other share one.

- A long machine needs at least two real layouts among its four looks (another feed end, hood, number of modules, way of working), not four colors of one shape. Look at it with `node furniture-sheet.mjs <family> look --long --fix '{"kind":["oven"]}' --tag oven`: the whole machine in a wide frame, then its near end.

### 6.49 Airport kit

As built (js/furnish-airport.js), family `airfix`: what a small airport has indoors. Front toward -y, back at +y.
Looks: `tailblue`, `tailgray`, `tailgreen`, `tailred`.

| Kind | w × d × h (m) | Most triangles, near / far | What it is |
|---|---|---|---|
| `ticket` | 2.3–3.6 × 0.84–0.92 × 1.1–1.16 | 70000 / 1600 | The ticket counter, with a bag scale at its end. |
| `rental` | 1.5–2.6 × 0.84–0.92 × 1.1–1.16 | 60000 / 1300 | The car rental's counter. |
| `flightboard` | 1.5–2.6 × 0.1–0.12 × 0.95–1.2 | 26000 / 500 | What leaves and when. |
| `bagcart` | 1.7–2.1 × 0.86–0.95 × 1.25–1.35 | 30000 / 1300 | The cart that takes bags out to the airplane. |
| `bagshelf` | 1.1–2.4 × 0.52–0.6 × 1.95–2.05 | 60000 / 1300 | Bags on steel shelves. |
| `plantable` | 1.5–2.2 × 0.9–1 × 1.3–1.4 | 14000 / 900 | A table to plan a flight on: chart, ruler, flight computer. |
| `airchart` | 1.2–2.2 × 0.04–0.05 × 1–1.4 | 7000 / 300 | An air chart on the wall. |
| `weather` | 1.5–2.3 × 0.56–0.64 × 1.85–1.95 | 42000 / 900 | Radar and reports over a desk. |
| `simulator` | 2–2.2 × 2–2.2 × 1.78–1.86 | 70000 / 2600 | A trainer: seat, yoke, panel, three screens. |
| `cockpit` | 1.2–1.8 × 0.035–0.045 × 0.8–1 | 12000 / 300 | A big print of an instrument panel. |
| `headsets` | 0.9–1.6 × 0.2–0.24 × 0.95–1.1 | 46000 / 1200 | Headsets on pegs, checklists under them. |
| `regulator` | 0.72–3 × 0.66–0.74 × 2.2–2.4 | 32000 / 1300 | The cabinets that feed the runway's lights. |
| `lampshelf` | 1.1–2.4 × 0.5–0.58 × 1.95–2.05 | 60000 / 2900 | Spare field lights, cable, boxes. |
| `signrack` | 1.5–2.3 × 0.6–0.7 × 1.4–1.5 | 16000 / 900 | Spare field signs and cones. |
| `bombsight` | 0.7–0.78 × 0.7–0.78 × 1.42–1.5 | 22000 / 1400 | A wartime sight on its stand. |
| `radial` | 1.24–1.32 × 1.15–1.25 × 1.72–1.8 | 70000 / 4200 | A nine-cylinder engine on a stand. |
| `woodprop` | 2–2.5 × 0.16–0.2 × 0.26–0.32 | 7000 / 700 | A wooden propeller on the wall. |

### 6.50 Hangar kit

As built (js/furnish-hangar.js), family `hangfix`: what a hangar's floor and its shops have. Looks: `hangyellow`,
`hangblue`, `hanggreen`, `hangred`. There are no airplanes here: those come from a pack, and a bay stands empty until then.
Bays and trusses are placed by `bays8` and `trusses8` in js/venue-furnish.js, which face them to the building's own
outside doors wider than 3.4 m.

| Kind | w × d × h (m) | Most triangles, near / far | What it is |
|---|---|---|---|
| `planejack` | 0.95–1.05 × 0.95–1.05 × 1.05–1.25 | 14000 / 700 | A jack on three legs, its pump beside it. |
| `workstand` | 1–1.15 × 2.5–2.8 × 2.35–2.5 | 26000 / 1100 | Steps up to a deck with rails, on wheels. |
| `towbars` | 1.7–2.3 × 0.5–0.58 × 1.3–1.45 | 26000 / 900 | Tow bars on a rack, wheel chocks under them. |
| `powercart` | 0.72–0.8 × 1.2–1.35 × 0.98–1.06 | 30000 / 1100 | A starting cart: gauges, its cable coiled on top. |
| `wingframe` | 3.6–4.8 × 1.35–1.5 × 1.1–1.2 | 42000 / 1600 | A wing on two trestles, half of it still bare ribs. |
| `chutetable` | 3.6–6 × 1–1.1 × 0.98–1.04 | 42000 / 1100 | The long table a parachute is folded on. |
| `chuterack` | 1.2–2.4 × 0.46–0.52 × 1.9–2 | 52000 / 1700 | Packed parachutes on shelves. |
| `chutemast` | 1.5–1.7 × 1.5–1.7 × 2.75–3.4 | 24000 / 1200 | A parachute hung up to dry; its height follows the ceiling. |
| `metalfolder` | 1.5–2.4 × 0.8–0.9 × 1.25–1.35 | 20000 / 900 | Bends sheet metal. |
| `sheetrack` | 1.5–2.2 × 0.72–0.8 × 1.45–1.6 | 14000 / 700 | Sheets on edge, tubes under them. |
| `instbench` | 1.6–2.4 × 0.74–0.82 × 1.55–1.65 | 52000 / 1300 | A bench to test gauges and radios on. |
| `planebay` | 6.5–14 × 6.5–13 × 0.12 | 9000 / 500 | Where an airplane stands: floor lines, chocks, a drip pan. Counts as used floor. |
| `rooftruss` | 8–34 × 0.16–0.2 × 0.6–1.5 | 16000 / 1200 | Steel, wall to wall under the roof. |
| `timbertruss` | 8–34 × 0.16–0.2 × 0.6–1.5 | 16000 / 1200 | The same in timbers bolted together. |
| `warradio` | 1.6–2.2 × 0.7–0.78 × 1.6–1.7 | 40000 / 1300 | A wartime radio table: receiver, transmitter, speaker, key, headphones, log. |

### 6.51 Airport shed kit

As built (js/furnish-airshed.js), family `shedfix`: what stands in an airport's truck building and in its crop sprayers' shed.
Looks are the hangar kit's (`hangyellow`, `hangblue`, `hanggreen`, `hangred`). No trucks and no airplanes: those come from a
pack. The trucks' lanes, the exhaust hoses over them and the yellow posts are the fire station's, placed by `lanes8` in
js/venue-furnish.js, one behind each outside door wider than 3.4 m.

| Kind | w × d × h (m) | Most triangles, near / far | What it is |
|---|---|---|---|
| `plowblade` | 2.6–3.4 × 1.05–1.15 × 1.2–1.32 | 36000 / 1300 | A snow plow's curved blade off its truck: ribs, springs, hitch. |
| `brushrack` | 2–2.6 × 0.86–0.94 × 1.5–1.62 | 46000 / 1500 | Four round runway brushes on a rack. |
| `foamtote` | 1–1.05 × 1.18–1.24 × 1.18–1.24 | 32000 / 1100 | Fire foam in a caged tank on a pallet. |
| `chemtank` | 1.25–1.5 × 1.25–1.5 × 2.1–2.45 | 30000 / 1100 | A tall tank with a cone under it, on a steel stand. |
| `mixstation` | 1.75–2.1 × 0.86–0.95 × 1.62–1.72 | 46000 / 1500 | A hopper, pump, valves and meter where a load is mixed. |
| `sprayboom` | 3.6–4.8 × 0.82–0.9 × 1.06–1.14 | 46000 / 1700 | A sprayer's boom with its nozzles, on two trestles. |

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
| Merchandising racks (w a bay × d × h) | magazine 0.6–1.2 × 0.3–0.4 × 0.9–1.2; manga 0.6–1.0 × 0.35–0.5 × 0.9–1.4; news 0.35–0.6 × 0.33–0.45 × 1.0–1.4 (shelves pitched about 17°); checkout candy 0.45–0.65 × 0.3–0.45 × 1.2–1.5; filler 0.25–0.6 × 0.25–0.4 × 0.9–1.5 |
| Industrial shelving (w × d × h) | wire 0.61–1.83 × 0.36–0.61 × 1.37–2.13; mobile 0.61–1.52 × 0.46–0.61 × 1.40–1.90; boltless 0.91–1.83 × 0.46–0.61 × 1.52–2.13; dunnage 0.91–1.52 × 0.46–0.61 × 0.20–0.30 |
| Back stock (w × d × h) | case stack 0.4–1.2 × 0.3–0.8 × 0.3–1.6; pallet 1.10–1.22 × 1.00–1.10, deck 0.14; crate 0.33 × 0.33–0.46 × 0.27–0.28; folding tote 0.53 × 0.36 × 0.30; roll cage 0.65–0.85 × 0.60–0.80 × 1.60–1.80; hand truck 0.45–0.55 × 0.45–0.55 × 1.15–1.30; trash can 0.50–0.60 round × 0.75–0.85; mop bucket 0.40–0.45 × 0.60–0.65 × 0.90–1.00 |
| Restroom (m) | toilet seat 0.38–0.48, tank top 0.74–0.80, flush valve to 1.0–1.1, footprint 0.36–0.50 × 0.68–0.76; urinal rim 0.43–0.61, 0.36–0.46 × 0.30–0.36; lavatory rim 0.78–0.86 (vanity 0.6–2.4 × 0.53–0.6); mirror bottom 0.97, top 1.8–2.0; grab bar 0.84–0.91, paper holder 0.65; stall 0.86–1.52 × 1.45–1.6, panels 0.3 off the floor, top 1.75–1.85; changer 0.86–0.9 wide, 0.8–1.4 up; mop sink 0.6–0.9 square × 0.25–0.3 |
| Kitchen kit (w × d × h) | worktable 0.76–2.44 × 0.61–0.91 × 0.86–0.91; three-compartment sink 1.5–3.0 × 0.6–0.76, rim 0.9, splash 1.1–1.2; hand sink 0.3–0.45 × 0.3–0.4, rim 0.84–0.88; range 0.6–1.5 × 0.76–0.86, cook top 0.85–0.89, shelf 1.4–1.5; reach-in 0.7–2.1 × 0.76–0.86 × 2.0–2.1; prep table 1.2–1.8 × 0.76–0.86, board 0.86–0.88, lid 0.98–1.1; dish machine 0.64–0.7 × 0.7–0.76 × 1.5–1.7; walk-in front 1.8–3.0 × 0.1–0.15 × 2.2–2.4; rack dolly 0.53–0.56 × 0.53–0.56 × 0.45–1.45 |
| Back-room kit (m) | Sankey keg 0.41 round × 0.59 (half), × 0.35 (quarter), 0.24 round × 0.59 (sixtel), chime 0.06; CO2 cylinder 0.18 round × 0.62 (20 lb), 0.23 round × 1.25 (50 lb); utility press 1.1–1.3 × 0.8–0.95 × 1.35–1.5, buck 0.9 up; spotting board 1.1–1.35 × 0.6–0.72, board 0.82–0.86; exit sign (US) 0.30–0.36 × 0.05–0.07 × 0.19–0.24, legend 0.152; guide light (JP) 0.32–0.42 × 0.025–0.04 × 0.15–0.21 |
| Stairs | down: risers 0.163–0.185, going 0.26–0.29, w 0.9–1.1, opening 3.4–4.1 long (steep: risers to 0.22, going 0.21–0.24, w 0.76–0.9); guard 1.07; handrail 0.9; hatch 0.9–1.2 × 1.0–1.5, cellar 2.35–2.6 deep |
| Signs | restroom plate 0.15–0.23 (pair 0.25–0.32); arrow 0.3–0.6; tactile braille baseline 1.22–1.52; projecting bottom edge 2.03 or more |
| Service stations (w × d × h) | server 0.90–1.50 × 0.55–0.65 × top 0.90–0.95; condiment 0.90–1.20 × 0.55–0.65 × 0.84–0.91; self-serve coffee 1.20–2.40 × 0.60–0.76 × 0.86–0.91; water/tea 0.60–1.00 × 0.50–0.60 × 0.80–0.90; host stand 0.50–0.70 × 0.40–0.50 × 1.10–1.20 (front edge); POS terminal 0.36–0.42 × 0.26–0.34 × 0.36–0.45; bus station 1.1–1.5 × 0.55–0.65 × 0.86–0.91; bus cart 0.8–1.05 × 0.42–0.55 × 0.9–1.0 |
| Bank | pod 1.2–1.8 × 0.6–0.75 × 1.5–1.65 (top 1.07, low 0.86); coin counter 0.45–0.6 × 0.55–0.7 × 1.05–1.2 (tray 0.78–0.9); tube terminal 0.5–0.65 × 0.5–0.6, top 0.9, tube to the ceiling |
| Cellar | keg box 0.9–1.85 × 0.68–0.74, top 0.91, tower to 1.38–1.52; keg walk-in 1.8–2.4 × 1.8–2.4 × 2.2–2.45, door 0.86 × 2.0 (w adds a 0.29 CO2 bay) |
| Pressing | finishing form 0.56–0.7 × 0.6–0.75 × shirt 1.72–1.9 / jacket 1.78–1.95 / pants 1.5–1.68, cabinet 0.78; bagger 0.9–1.3 × 0.6–0.8 × 2.05–2.2 |
| Laundry | dry-cleaning machine 1.6–2.2 × 1.2–1.6 × 1.9–2.2; cart 0.6–0.95 × 0.45–0.65 × 0.85–1.0 (with rack 1.6–1.85); bulkhead 1.4–7.2 × 2.2–2.5 × 1.4–1.65, plinth 0.2–0.3, chase 0.6–0.9 |
| Casino (w × d × h) | blackjack 1.9–2.1 × 1.15–1.25 × 0.78–0.80; baccarat 2.7–3.1 × 1.35–1.5; roulette 2.6–2.9 × 1.3–1.45; craps 3.3–3.7 × 1.45–1.6 × 0.94–1.0; poker 2.4–2.6 × 1.15–1.25 × 0.76–0.78; big wheel 1.7–1.9 × 2.3–2.5 high; slot 0.62–0.66 × 0.74–0.80 × 1.82–1.92; ring 2.7–3.2 across; cage window 1.2 wide, counter 1.06 |
| Palace (w × d × h) | chair 0.50–0.54 × 0.54–0.58 × 0.98–1.04, seat 0.47; sofa 1.5–2.1 × 0.74–0.82, seat 0.45; throne seat 0.52; console 0.86–0.92 high; center table top 0.77; clock 2.15–2.4; mirror 1.0–1.5 × 2.0–3.0; panel 0.6–4.8 wide, 2.6–5.4 high; chandelier 0.7–2.7 wide; bed 1.9–2.1 × 2.2–2.35 × 2.5–2.8; buffet 2.4–3.8 × 1.2–1.35 |
| 2×2 lay-in diffuser, return grille | 0.59–0.61 square (return up to 1.22 long) |
| Sprinkler head below the ceiling (pendent) | 0.05–0.08 |
| Sprinkler spacing (light / ordinary hazard) | 4.6 max (app 4.2) / 4.6 at 12 m² (app 3.4) |
| Smoke detector spacing | 9.1 |
| Panel working space (NEC 110.26) | 0.9 deep × 0.76 wide × 2.0 high |
| Pull station handle | 1.07–1.22 |
| Horn/strobe lens | 2.03–2.44 |
| Extinguisher top (up to 18 kg) | 1.53 max |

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
| F2 | Facing | A stored normal is more than 90° from the triangle's own face normal, or a closed piece is inside out (all its triangles face inward, so the far wall shows instead of the near one), or has a wall or an end turned the wrong way (the inside of a pot, a lid's top) |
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

Flags: `--quick` (30 rolls), `--rolls N`, `--verbose` (every failure, not the first six), and
family names to check only those. **While a family is being worked on: `--quick`. Once it is finished:
the full 200 rolls, once** (no 600). A faulty shape in a hundred shows only there, so no family is called
done on `--quick` alone. A shape that has passed in any work folder is not inspected again in another: the
record is shared (`.git/furniture-passed`).

It ends with a table per family: specs built, triangles at L0 and L1 (smallest, median, largest), and
the failures. Run it `--quick` after every change to a family, and in full before the commit that finishes one.

### 9.1 Too plain, too simple

`node tests/plain-check.mjs <family>[:kind]` draws a piece flat from the front, sides and top and measures
what a player sees, which a triangle count does not tell. A new piece has to pass it; run it as soon as the
piece has a shape, not at the end.

| Mark | Fails when | The usual cure |
|---|---|---|
| blank | One surface has a bare square over 55 cm (wood and stone twice that; sides a little more) | Panels, seams, a kick plate, a label, something standing on it |
| bare | Eight or more goods are blocks with nothing on their faces, over a tenth of what shows | A shared kit, or a label on each |
| stiff | Over half of its cloth lies in big flat planes | `F.garments` (hang, folded), `F.pleats` for a curtain, a line in `PLUMP` or `HANG` (below) |
| lines | Under 9 m of edges, seams and color changes per square meter | Doors, rails, trim, hardware |
| boxy | Over 92% faces square-on, with under four small parts | Feet, handles, hinges, screws; round or slope something |
| back | People get behind it, and its back alone has a bare square over 55 cm (or one that is most of the back), or under 5 m of edges per square meter | One line in `BACKS` (below), or draw it: jacks, vents, a cord, a staff side |

**Hard edges.** "Sharp" is for glass panes and thin sheet, never a way past the rounded-edge check. A block over
2 cm each way with no rounding, marked sharp, counts as a hard edge; a new piece may have none, goods included.
Old ones are listed in `tests/hard-known.json` and may only go down. `--hard` runs this part alone, over every
kind and every sort of goods.

**A new material is not a redraw.** A piece is redrawn when its shapes are what the real thing is made of: a
shipping box has flaps, tape, hand holes and a label; a loaf has a crust and cuts opened by the oven. `F.larder`
(a smooth skin, a baker's cut, a round thing with a piece out, a basket, a price card), `F.shipBox` and
`F.gameBox` (js/furnish-shopfit.js) are there to be used.

**Every side people can reach is a side.** A piece's back is judged alone, so a good front cannot hide a bare one,
when any of these is so: it asks for half a meter or more behind it (`clearance.back`); its `meta.behind` is true (an
amp on a stage: it needs no floor behind it, but the band sees it); or rooms stand it with its back to open floor.
`tests/seen-behind.mjs` lays out rooms of every type and keeps that last list (`seen-behind.json`): run it with
`--write` after adding a type or a wall piece. A flat back is dressed by one line in `BACKS`
(js/furnish-softgoods.js): `panel` (rails, stiles, beads), `doors` (a counter's staff side), `vent` (louvers and a
service plate), `boards` (battens), `cloth` (welted seams). It finds the bare flat stretches itself and keeps clear of
what already hangs there. Draw a back by hand only where it has something to say, like the amps' jacks and cord.

Soft goods (js/furnish-softgoods.js): `F.build` ends by softening the near mesh of every family listed there.
`PLUMP` swells cushions, mattresses and padded backs out from their seams; `HANG` ripples cloth that hangs.
Build the piece as plain panels, then add a line to a table; do not model cushions by hand. A curtain is one call
to `F.pleats`. Look at the picture after adding a line: patches laid on cloth can sink into it, which the checks miss.

Any other draped cloth (a cape, a dust sheet, a flag) is `F.sheet`: one function gives the cloth's shape, the tool
gives it thickness, folds that shade round and a lining.

Anything carved, molded or stuffed into a living shape (a stone lion, a mascot, a toy bear) is `F.sculpt`: list its
lumps and limbs, and they come out as one smooth skin. Never stack balls for a figure. A model town or harbor takes its
houses, shops, homes and trees from `F.modelTown`. Bedding in a ward is `plump`, `spread` and `folded` in
js/furnish-ward.js: a pillow is never a rounded box, a blanket never a slab.

Masonry has its own materials: `stone`, `concrete`, `brick`, `gravel`, `soil`, and `blockwork` (a painted block wall,
its joints in the picture). Never draw stone in `felt`: it was, and it read as gray cloth.

Packages, bottles and toiletries take their fronts from js/furnish-pictures.js (`pack`, `bag`, `drink`, `care`): real
made-up names, never scribble. A new picture needs its names in `NAMES`, each with its Japanese; a piece in Japan takes
the Japanese sheet by itself, and tests/japan-signs.mjs checks both. Food by the pan or the tray is `F.meats` (`salad`,
`neta`): the pan is full of pieces, not a colored bed with a few on it.

Goods come from the shared kits, never redrawn flat: clothes `F.garments`, books and packs the prints,
pictures, flowers `F.blooms`, plants the foliage kit, screens the screens. Pieces that were weak when the check
was made are in `tests/plain-known.json` with their marks: they may stay but not get worse. `--rank` lists the
weakest first. After improving one, `--write <family>` takes it off the list (`--write` alone renews it all); never use it to let a new piece in.

## 10. Review shots

`node tests/furniture-sheet.mjs <family> [slot] [--from i --to j] [--style s] [--lod 1]` renders each option set on a plain floor, from the four
views of the review protocol: straight on, oblique, raking light, close. A contact sheet goes to
`tests/out/furniture-<family>.png`. Before calling a family done, look at every shot against
section 8 and the defect list: floating, clipping, missing sides, hard edges, wrong scale, texture
stretching, flat-looking normals, wrong grain direction.

## 11. From catalog to interiors

Built; INTERIORS_PLAN.md Status says what is left. The original outline:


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
- [ ] a new or changed material: its grain is as fine and as shallow as the real thing (paint 2 to 4 mm and almost flat, planed wood flat), seen from 0.5 m, and `node tests/material-relief.mjs` passes
- [ ] `node tests/plain-check.mjs <family>` passes, and nothing new was added to `plain-known.json`
- [ ] Review shots taken, close-ups too (the piece and the goods on it, from 0.5 to 1 m), and each line of section 8
      answered; anything that still looks weak is fixed now or named, never passed over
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
| 20b | Party places | Done: show gear (6 kinds), party lights (5), lit floor (3 patterns), banquettes (2); all pass at 600 rolls |
| 21 | Back-room storage | Done: rack (4 kinds, 4 styles) and stock (8 kinds, 3 styles) |
| 22 | Restroom fixtures | Done: 9 kinds, 4 styles, the `china` material |
| 23 | Kitchen kit | Done: 15 kinds, 7 styles; 650 specs pass at 600 rolls |
| 24 | Back office | Done: 10 kinds, 4 styles; 665 specs pass at 600 rolls |
| 25 | Building services and vaults | Done: utility (8 kinds, 4 styles; 633 specs) and vault (door, deposit, shelf, table; 615 specs) |
| 28 | Banking hall | Done: bank (teller line, check desk, stanchions; 624 specs) |
| 26 | Cellar and pressing room | Done: cellar (kegs, CO2; 626 specs) and pressing (press, spotter; 606 specs) |
| 27 | Exit signs | Done: US and Japan, wall or hung (629 specs); placed over every way out |
| 29 | Building services | Done: services (14 kinds, us and jp styles) and panelbank (subs, disconnect); pass at 600 rolls; placed by js/interiors.js `services` from the building's services plan |
| 30 | Stairs, signs, screens, stations, wall kit, floor kit, lights, plants | Done: sections 6.30–6.40 |
| 31 | Warehouse and parcel work | Done: warefix (17 kinds, 4 looks) |
| 32 | Casino set | Done: section 6.41, 23 kinds, 4 themes; pass at 600 rolls |
| 33 | Palace set | Done: section 6.42, 32 kinds, 4 tones; pass at 600 rolls |
| 34 | Feast set | Done: section 6.43, 33 kinds, 4 tones; pass at 600 rolls |
| 35 | Old casino set | Done: section 6.44, 6 kinds in 2 families; pass at 200 rolls |
| 36 | Backstairs set | Done: section 6.45, 7 kinds, 4 tones; pass at 600 rolls |
| — | Interiors | Built (14.2 data fixes done); see INTERIORS_PLAN.md |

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

### 14.1 Build order (done; kept as the record of what each pack asked for)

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

### 14.3 Home furniture (HOME_FURNITURE_LIST.md; for the flats over the shops, APARTMENTS_PLAN.md step 5)

Five tastes (`F.TASTES`), which are the families' styles: `colonial`, `farmhouse`, `midcentury`, `modern`, `dated`.
js/furnish-homekit.js holds what they share: `F.homeTools(m, hi)` (kitTools with `loft`, `sheet`, `curtain`,
`faucet`, `drape`, `pillow`, `legs`, `books`, `caseTools` for drawers and doors, and outlines to loft through) and the wall tiles (`walltile.subway`, `.square`, `.large`).

| Batch | Families | File |
|---|---|---|
| 1 Bath (built) | `hometub` (alcove, glass, claw, stall, walkin), `homewc`, `homesink`, `bathgoods` (27 kinds) | js/furnish-homebath.js |
| 2 Bedroom (built) | `homebed` (11 kinds, a water bed among them; 5 beddings), `kidbed` (bunk, loft, toddler, crib) | js/furnish-homebeds.js |
| | `nightstand` (7 kinds), `homedresser` (10), `homewardrobe` (6), `bedgoods` (18), `homerug` (7, for any room) | js/furnish-homebedroom.js |
| 3 Living room (built) | `homesofa` (10 kinds, 7 covers), `homechair` (10) | js/furnish-homesofas.js |
| | `coffeetable` (12), `sidetable` (11) | js/furnish-hometables.js |
| | `mediaconsole` (9), `hometv` (3 sizes, on a foot or the wall, off or on), `homebookcase` (10 kinds, 3 heights, 3 widths, 4 fills) | js/furnish-homemedia.js |
| | `homehearth` (brick, painted, stone, electric), `livinggoods` (22 kinds) | js/furnish-homeliving.js |
| 4 Kitchen (built) | `kitcab` (13 kinds, 5 fronts, 6 counters, 4 sinks) | js/furnish-homecabinets.js |
| | `homerange` (8), `homefridge` (6), `homehood` (5), `homedish` (3) | js/furnish-homeappliances.js |
| | `countermachines` (12), `counterthings` (18: counter, range top, fridge top), `kitchengoods` (11) | js/furnish-homecounter.js |
| 5 Dining (built) | `diningtable` (13 kinds, 3 sizes), `diningchair` (11, with bench and corner nook), `homehutch` (7), `homeserve` (6), `tablegoods` (8) | js/furnish-homedining.js |
| 6 Windows and heat (built) | `windowdress` (10 kinds: drapes, drapes over sheers, sheers, cafe curtains, wood, metal and vertical blinds, roller and roman shades, shutters; 5 rods, 3 valances), `homeheat` (9), `homecool` (6), `homeplate` (12: switches, outlets, thermostats, intercom, smoke alarm) | js/furnish-homewindows.js, js/furnish-homeheat.js |
| 7 Lamps (built) | `ceilinglamp` (16 kinds), `floorlamp` (10), `tablelamp` (14), `walllamp` (10); five cloth shades (drum, empire, cone, bell, pleated); each on or off (`lit`: only one that is on has meta.lights, read by I.planLights) | js/furnish-homelamps.js |
| 8 Walls and entry (built) | `homeart` (16 kinds: painted scenes, photos, maps, posters, samplers, textiles, plates, a sunburst), `homeentry` (12: coats, shoes, consoles, umbrellas, keys), `homecloset` (7: rods, linen, pantry) | js/furnish-homewalls.js |
| 9 Study and play (built) | `homedesk` (7), `deskchair` (6), `homeoffice` (8), `homeplay` (15: hobbies, toys, pets) | js/furnish-homestudy.js |

- `node tests/furniture-stage.mjs bath` (or `bedroom`, `living`) draws the pieces set out in a room, one picture per taste.
- Its `box` gives a deep case truly flat sides. The shared `F.boxer` makes a slab of one, whose sides shade as if
  they were bowed; changing that for the shops' pieces would be a catalog version change.
- `F.softTools(T, m, hi)` (js/furnish-homesofas.js) is upholstery: `soft`, `cushion`, `lean`, `roll`, `board`, `side`, `folded`.
  `F.homeSet(s, lod, m)` (js/furnish-hometables.js) gives a case piece all of these, its measures, and `openCase`, whose
  bays `F.fillShelf` (js/furnish-homemedia.js) fills with books and things.
- Wood pieces in one room take one `colors.wood`: a room of five different stains looks wrong.
- A shape that has passed is not inspected again until it changes: every piece is still built on every
  run and its fingerprint compared (.git/furniture-passed, one record for every work folder). `--all` inspects everything anew.
- `node tests/furniture-check.mjs <family> --digest` lists each kind of failure once, counted.
- A built-in tub or a walk-in shower stands between walls: its open end (away from the fittings) and its fittings'
  end both go against a wall, or a stub wall is built there.
- `spare: true` on a family: a slot that does not apply to the kind asked for takes its placeholder even when the style
  never offers it, so any kind can be asked for in any style. All the kitchen and dining families have it.
- `windowdress` is made to its window: set `ow`, `sill` and `head` (the opening's width, and heights over the floor),
  then take w, d and h from the family's `dims`. Blinds, shades, shutters and the window air conditioner reach past
  the wall's face into the window's reveal: `def.inset(s)` (`meta.inset`) is how far, so its middle stands
  d / 2 - inset out from the wall. `voile` (js/furnish-materials.js) is the sheer cloth.
- Floor-length drapes and a radiator don't share a window: sill-length, a blind or a shade goes over the heat.
- `diningtable` gives `meta.places` ([{ p, facing }]): where its chairs go, on the table's edge.
- A kitchen has one look: roll `face`, `finish`, `pull`, `top` and `colors` (`wood`, `top`, `pull`) once per room and hand the
  same to every `kitcab`, wall oven, cooktop, wood hood and panel dishwasher (tests/furniture-stage.mjs `kitchen()`).
- `--digest` on the checker leaves out builds that threw: trust the summary's count, not an empty digest.
- `T.ease(profile)` rounds a turned outline into a curve close up.
