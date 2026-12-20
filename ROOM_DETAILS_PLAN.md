# Room details and lighting (plan, 2026-12-18)

> **Status 2026-12-19:** done (lighting pass, plants, wall kit, floor kit, schemes; tests/room-lights.mjs, room-schemes.mjs). Building services (HVAC, sprinklers, detectors) now share the ceiling: INTERIORS_GUIDE.md 1.8.

The filled rooms (INTERIORS_PLAN.md, "Rooms filled") use every wall, but they still read as sets:
- no plants but one kind of pot;
- none of the small, modular things a lived-in room collects;
- no practical lighting: the ceiling is flat glowing panels, or point lights hung under the few
  pendants.

This plan adds four catalog families of modular details and a lighting catalog with practical
sources. Every fixture's light comes from the fixture itself. Each family has a style per regional
look, so a room in a Jackson Hole lodge, a French Quarter bar, a Tokyo station street or an Okinawa
village dresses like its place.

## Looks: which region packs dress alike

A room carries `look` (I.lookOf(pack id), js/interiors.js), so pieces are rolled with the look as
their style. A family without that style falls back to its `base` style.

| Look | Packs | Character |
|---|---|---|
| `colonial` | northeast-colonial, bos-brick-rows, dc-rowhouse, dc-federal | painted wood, brass, Windsor chairs, framed prints |
| `nautical` | coastal-new-england | weathered wood, rope, ship's lamps, buoys |
| `urban` | dense-downtown, classic-northeast-urban, nyc-manhattan-towers, bos-downtown, dc-downtown, chi-loop, sf-downtown, sd-downtown, la-downtown | black steel, exposed bulbs, track lights, concrete planters |
| `vintage` | nyc-brownstone, nyc-outer-boroughs, bos-three-deckers, chi-flats, chi-bungalow, sf-rows | schoolhouse globes, pressed tin, bentwood, enamel signs |
| `suburban` | suburban-midwest, (default US) | troffers, laminate, silk plants, sports pennants |
| `farm` | rural-farmland | barn lights, mason jars, galvanized buckets, old tools |
| `gulf` | southern-gulf, nola-quarter, nola-shotgun, nola-garden | ceiling fans, gas-style lanterns, wrought iron, ferns, masks |
| `lodge` | jh-town, jh-valley, jh-village, pacific-northwest | antler chandeliers, timber, wood stove, snowshoes, plaid |
| `southwest` | desert-southwest, lv-valley | punched-tin lanterns, terracotta, cacti, chile ristras, rugs |
| `vegas` | lv-strip | chrome, neon, mirrored, glitz |
| `socal` | la-flats, sd-beach | mid-century globes, succulents, rattan, surfboards, palms |
| `tropical` | hnl-waikiki, hnl-neighborhoods | rattan fans, monstera, bamboo, ukulele, aloha prints |
| `jp-urban` | tky-residential, tky-ekimae, tky-marunouchi, tky-bayside | LED panels and downlights, white steel, lucky cat, calendars |
| `jp-old` | tky-shitamachi, rj-oldtown, rj-satoyama, rj-roadside, rj-port | paper lanterns, noren, kamidana, wood, daruma |
| `okinawa` | oki-town, oki-coast, oki-naha, oki-village | shisa, bashofu, Ryukyu glass, hibiscus, sanshin |
| `jp-snow` | rj-snow | kerosene heaters, boot racks, wood, warm paper lamps |
| `onsen` | rj-onsen | wood, paper, stone, ikebana |

## Lighting catalog: family `light` (js/furnish-lights.js)

A light fixture gives `meta.lights: [{ p: [x, y, z], color, power, range, spot?: { dir, angle } }]`
in its own frame. Its lit parts (the diffuser, the bulb, the tube) are in the glowing materials
`lamp` (opal diffuser) and `bulb` (bare filament). The room's lights are the fixtures' lights:
`I.shell` lists them, the preview hangs a point light at each (the brightest few when there are
many), and the city's fixed pool takes the strongest six near the player. The flat ceiling panels
go.

Ceiling:
- `troffer`: a 2x4 or 2x2 recessed panel, prismatic or opal lens.
- `downlight`: a recessed can, baffle trim.
- `batten`: a surface fluorescent or LED strip, a konbini's continuous rows; a wraparound lens.
- `track`: a rail with three to six spot heads.
- `linear`: a suspended LED bar on aircraft cables.
- `pendant`: a shade on a cord or stem. Shades: dome, cone, schoolhouse globe, cage with an Edison
  bulb, drum, bell, punched tin, rattan.
- `chandelier`: arms with candle bulbs, wagon wheel, antler.
- `fan`: a ceiling fan with a light kit; wood, rattan or metal blades.
- `lantern`: a Japanese paper lantern (chochin), red or white; a Ryukyu glass float lantern.
- `bulkhead`: a caged or oval light for back rooms and stairs.
- `festoon`: string lights, a run of bulbs on a catenary.

Wall:
- `sconce`: up/down cylinder, candle arm, gooseneck, lantern.
- `picture`: a picture light over a frame.

Table and floor:
- `table`: a table lamp, ceramic or brass base, drum or empire shade.
- `banker`: a banker's lamp with a green glass shade.
- `floor`: a floor lamp, torchiere or arc.
- `andon`: a Japanese floor lantern, paper on a wood frame.
- `candle`: a candle in a jar (warm, dim).

Strips:
- `undercab`: an LED strip under a shelf or counter edge.
- `cove`: a hidden strip lighting the ceiling's edge.

## Detail catalog

### Family `plant` (js/furnish-plants.js): pots and plants, modular

Plants (`kind`):
- trees: ficus, fiddle-leaf fig, rubber plant, kentia palm, areca palm, olive, bamboo
- upright: snake plant, dracaena (corn plant), bird of paradise, monstera, saguaro-like column
  cactus
- low: Boston fern, pothos, peace lily, barrel cactus, aloe, succulent bowl, herb trio
- table: orchid, bonsai, small succulent, flower arrangement (cut flowers in a vase), ikebana
- hanging: fern or pothos in a basket on a hanger
- window box: a trough of herbs or flowers

Pots (`pot`): terracotta, glazed ceramic, white fiberglass, concrete, wicker basket, half wine
barrel, galvanized tub, Japanese glazed (blue), planter box (long).

Mounts: floor, table (on a top), hanging (from the ceiling), window (on a sill or ledge).

### Family `wallkit` (js/furnish-wallkit.js): wall-mounted details

- `mirror`: framed, round or rectangular.
- `shelf`: a floating shelf with knick-knacks (bottles, books, jars, figures, plants).
- `hooks`: a coat hook rail with coats and bags.
- `board`: a cork board with notes, or a chalkboard with specials.
- `pennants`: sports pennants in a row.
- `plates`: license plates or enamel signs.
- `calendar`: a hanging calendar (Japan's every shop).
- `kamidana`: the Shinto god-shelf high on a wall, its small shrine and sakaki.
- `ristra`: a string of red chiles.
- `skull`: a cow skull.
- `snowshoes`: a crossed pair, or skis.
- `surfboard`: a board on wall brackets.
- `masks`: Mardi Gras masks on a board.
- `lifering`: in walldecor, nautical (as built).
- `fan-jp`: an uchiwa or sensu fan.
- `noren`: the split doorway curtain over a staff door.
- `ac`: a wall-mounted split air conditioner (Japan, Okinawa, Hawaii).

### Family `floorkit` (js/furnish-floorkit.js): standing and tabletop details

Floor:
- `umbrella`: an umbrella stand (Japan: a locking rack).
- `coatrack`: a standing coat rack.
- `trashcan`: a swing-lid or step can.
- `mat`: an entrance mat or a rug (a woven rug in the southwest).
- `aframe`: an A-frame chalk board.
- `wetfloor`: a yellow caution sign.
- `highchair`: a wood or plastic high chair.
- `gumball`: a gumball machine on a stand.
- `watercooler`: a bottled water cooler.
- `woodstove`: a wood stove and its flue (lodge).
- `kerosene`: a Japanese kerosene heater (jp-snow, winter).
- `floorfan`: a pedestal fan.
- `barrel`: a whiskey barrel stood as a table or planter base.
- `crates`: stacked wood crates.
- `cooler-chest`: an ice chest.
- `easel`: a display easel with a board.
- `tanuki`: a ceramic tanuki statue by a door (jp-old).
- `shisa`: a pair of shisa lions by a door (okinawa).

Tabletop:
- `vase`: a bud vase or flowers.
- `candlejar` (in `light`).
- `luckycat`: a maneki-neko on a counter.
- `daruma`: a red daruma.
- `tentcard`: a table tent card.
- `napkins`: a napkin dispenser (already in dressing).
- `tipjar`: a tip jar.
- `bell`: a service bell.
- `cashtray`: Japan's change tray.

## The room pass (js/interiors.js)

1. **Lighting** (`lightRoom` in I.plan, before the fill):
   - each recipe names its scheme: the kinds of fixture, by zone (over the counter, over the
     tables, the aisles, the walls, the back rooms);
   - the look picks their style;
   - fixtures are laid on a grid or along a run, clear of the other ceiling pieces;
   - the back rooms get battens or bulkheads.
2. **Details** (after the fill):
   - plants in corners and beside doors;
   - table details on tables and counters (`on` the top);
   - wall details on what wall is left, before the generic decor;
   - floor details by the door (umbrella stand, mat).
   - Each by the look.
3. **Checks** (tests/room-fill.mjs, tests/room-lights.mjs):
   - every room's lights come from fixtures, and its ceiling has no flat panels;
   - a room's floor is lit (no point of the walkable floor more than 3.5 m from a light);
   - every region look shows its own pieces;
   - nothing clips; the catalog checker passes every new family.

## Layout schemes (js/interiors.js `I.SCHEMES`, 2026-12-18)

A trade can lay its front room out in several ways. Each scheme is tried on its own Layout, and,
in a small venue, with a restroom in either back corner or none. Each candidate gets a score:
- seats laid out;
- minus pieces lost to the restroom;
- plus a bonus for having a restroom;
- minus a little per bare wall;
- for a bar, a penalty when it's seated under 3.2 sq m a seat (4.5 in a small one).

A candidate with problems is out, and so is one that lost a key piece (the bar, the back bar, a
counter, the back line). One of the near-best is kept, chosen by the room's seed.

- **bar**
  - `side`: the bar along a side wall, the back bar behind it;
  - `back`: the bar across the room, the back bar on the back wall;
  - `L`: a corner L, its long run along a side wall;
  - `island`: a free-standing bar of 5.2–6.4 × 4.4–5.0 m in rooms of 10 × 9.5 m and up, with stools all round but at its hatch; two stepped back bars stand back to back in its well, as the liquor display.
- **cafe**
  - `counter`: the original layout;
  - `window`: adds a drink ledge along the front glass;
  - `side`: the back line and counter along a side wall.
- **Every bar has liquor on show.** `MUST.bar` asks for the bar and a back bar. A tap-wall back bar also carries a liquor shelf over its taps.
- **Sparse is fine.** A cafe may seat few; that's allowed.

## Order

1. Register the four new families, write this plan.
2. Build the families (plants, wall kit, floor kit in parallel; lights here).
3. The lighting pass, then the details pass; looks from the pack.
4. Tests, review shots per look, the Godot rooms check, commit and push.
