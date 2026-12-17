# Okinawa regional packs — plan

Okinawa is the library's first place outside the United States, and nothing in it comes close.
Honolulu is the nearest neighbour (a subtropical island, palms, US military next to resorts), but
Honolulu builds in wood on posts under hip roofs. Okinawa builds almost entirely in **reinforced
concrete**, because of typhoons. The result is white and cream flat-roofed boxes, each with a water
tank on the roof, breeze-block (hana-block) screens, typhoon shutters, and a pair of shisa lions on
the gate. In the villages and around the old capital there is a second look, older and
unmistakable: red clay-tile roofs mortared white, coral-stone walls, hinpun screen walls, lanes of
white sand and dark fukugi windbreaks. A third look runs along the west coast of the main island:
the base towns, with 1960s "foreign houses" on lawns, bar streets with English signs and resort
hotels. All of it uses Japanese planning rules and road furniture, and the traffic drives on the
**left**.

Status: **phases 1-7 built** (2026-12-16; phase 7, the close level: tests/okinawa-close.mjs, close pieces for the tanks, shisa, breeze blocks, amahaji, arched gate, Ferris wheel, monorail piers and stations, close models for the gajumaru (aerial roots) and pandanus (stilt roots); the castle hall, lighthouse and market hall have no close pieces of their own beyond the Ryukyu tile roofs and windows; save version 80: the five Okinawa landmarks, tests/okinawa-landmarks.mjs (the castle's gate is the stone arch standing in the wall's gap, not a separate two-tier gate building; the market hall is a plain block, the arcades are not joined to it); save version 79: Base Towns & Resort Coast, tests/okinawa-coast.mjs (no US-plated cars: number plates are not modelled); save version 78: Ryukyu Villages, tests/okinawa-village.mjs, and the tomb park layout, tests/okinawa-tombs.mjs; the monorail: tests/okinawa-monorail.mjs, no save version needed (a new rail type); save version 77: Naha City & Arcades, tests/okinawa-naha.mjs; save version 76: Okinawa Concrete Towns, tests/okinawa-packs.mjs). Plan written 2026-12-15. Written alongside TOKYO_PACKS_PLAN.md. Items marked
**(shared with Tokyo)** are Japan-wide engine work that both plans need. They are listed here so
this plan is complete, and the two plans settle who builds them before either starts. Generic
throughout: no real buildings, no businesses. Places are named only as research references.

## Four packs, and why

The guide asks for one pack per distinct look found a few miles apart. Okinawa's main island has
four such looks, and each needs different flags and lots:

| Pack | id | City (menu) | The look |
|---|---|---|---|
| Okinawa Concrete Towns | `oki-town` | Central Okinawa | The typhoon-built town fabric found everywhere outside the old centres: flat-roofed concrete houses with tanks and hana-block screens, owner-over-rental blocks, concrete corner shops, the roadside strip on the trunk road. The default. Pairs with all three others at its edges. |
| Naha City & Arcades | `oki-naha` | Naha | The dense capital: the main shopping street, the covered market arcades, the monorail over the avenues, mid-rise concrete apartment slabs, the new town's towers, the port. Shuri's walled hillside houses as its estate zone. |
| Ryukyu Villages | `oki-village` | (region-wide) | Red-tile houses in coral-walled compounds, hinpun, fukugi windbreaks, sand lanes, the village co-op shop, the sugar mill and the sugarcane at the edge. The Bise and Taketomi look. |
| Okinawa Base Towns & Resort Coast | `oki-coast` | Central Okinawa | The west-coast strip beside the bases: foreign houses on lawns, the gate street of A-sign bars, the seaside resort mall with its Ferris wheel, resort hotels on the coral coast. |

Considered and folded in:
- **Shuri** is too small and too residential to fill 13 zones as its own pack. It becomes Naha's
  estate and low zones (walled red-tile houses, under Shuri's 10 m scenic cap), plus the castle
  landmark.
- **Resort coast hotels** alone cannot fill residential, office and industry zones. They go into the
  Base Towns pack, which already has the coast, and the base towns and the resort coast sit next to
  each other on the same road in reality.
- **Outer islands** (Taketomi, Ishigaki) use the village pack. Their sand lanes and coral walls are
  its signature.

## What the engine already has (checked in defaults.js, view3d.js, treegen.js, buildings.js)

- **Walls:** `concrete`, `stucco`, `scored-stucco`, `stone`, `fieldstone`, `corrugated-metal`,
  `metal-panel`, `glass`, `wood-siding`, `board-and-batten`. Concrete is the backbone and already
  exists.
- **Roofs:** `flat`, `parapet`, `hip`, `pyramid`, `gable`, `shed`. `clay-tile` exists, but its
  painter and palette (`@clay-tile`: #b5553c…) are a Spanish barrel tile. Ryukyu tile reads
  differently: rows of half-round tiles with white mortar ribs. A new material is needed (below).
  `membrane` covers plain flat roofs.
- **Windows:** `casement`, `picture`, `ribbon`, `curtain-wall`, `storefront`, `small-punched`,
  `industrial-grid`, `double-hung-1over1`. No aluminium sliding sash and no jalousie. The West plan
  already listed jalousie as missing (PACK_AUDIT.md).
- **Type flags that carry over:** `streetWall` + `flush` (Naha's main street and the arcades),
  `court`, `deepEaves`, `wings`, `grand`, `minLot` / `bigLot`, `roadside`, `foundation`,
  `stepBack` + `tiers`, `unitWidth` / `maxUnits` / `trades`, `garages` (with `biome.garages: 0`
  for packs that build none), odds `balconies`, `porch`, `frontOverhang` (a bracketed hood over the
  door, buildings.js), `penthouse` (a storey set back on a flat roof, 6+ floors only), `waterTower`
  (a NYC cedar tank, **5+ floors only**: Okinawa's tanks sit on one-storey houses, so it is not
  reusable as is).
- **Characters:** `shop`, `strip`, `restaurant`, `hotel`, `office`, `warehouse`, `workshop`,
  `factory`, `bigbox`, `plaza`, `mall`, `walkup`, `apartments`, `convenience`, `bank`, `garage`.
- **Recyclable types:** `hnn-quonset` (Okinawa is full of postwar Quonset huts), `hnw-harbor-warehouse`,
  `hnn-auto-shop`, `warehouse`, `distribution-center`, `factory`, `gas-station`, `bank`.
- **Trees already in the library** (treegen.js `Tr.SPECIES`, view3d `TREE_FORM`, `PALMS`):
  `fan-palm`, `queen-palm`, `coconut-palm`, `palm`, `monkeypod` (planted in Okinawan parks too),
  `ficus` (dense round head), `plumeria`, `banana`, `crape-myrtle`, `palmetto` (bush). Palms draw as
  palms near and far. **Missing:** fukugi, gajumaru (banyan with aerial roots), Ryukyu pine, deigo,
  tropical almond, cycad, pandanus (adan), and the shrubs hibiscus and bougainvillea.
- **Fences** (fences.js): `block-wall` (1.85 m concrete block, close to Okinawa's garden walls),
  `stone-wall` (0.9 m dry stone: too low and too grey for coral walls), `hedge-low`, `chain-link`.
  `biome.frontFence` / `backFence` set them per pack as data.
- **Lamps** (view3d `lampPost`): `gas`, `acorn`, `globe`, `cobra`. With none set, a pack gets
  wooden poles with wires and cobra heads. Japan's concrete poles are not there.
- **Transit** (`biome.transit` = `{entrance, car, streetcar}`, view3d `TRANSIT_CARS`): subway cars
  (`steel`, `nyc`, `boston`, `dc`, `chicago`), streetcars (`perley`, `cable`, `pcc`, `lrv`, `max`),
  `hopper` freight, `coach`. Rail types (rail.js `Rail.TYPES`): commuter, subway, light-rail,
  freight, gondola, aerial-tram. Elevated track is a bridge style in levels.js `Lv.autoStyle`:
  `girder` for subways (the El), `beam` / `truss` for the rest. Elevated stations exist (rail.js
  `st.kind === 'elevated'`). **No monorail:** no single-beam guideway, no straddling car.
- **Traffic side: right, hard-coded.** `R.lanes` (roads.js:132) puts direction 1 at a negative
  offset. `RB.CIRCULATION = 'counterclockwise'` (roundabouts.js:20–21, "Traffic drives on the
  right"). The export writes `trafficSide: 'right'` (export.js:226). Parking is "the right-hand
  side" when there is one side (roads.js:59). Lane arrows (markings.js) and the 3D lane markings
  (view3d.js:1737) read from `R.lanes`. Left-hand traffic is new work (shared with Tokyo).
- **Farms:** furniture.js `CROPS` (orchard, pumpkins, corn, hay…) planted in rows on farm lots. No
  sugarcane.
- **Cemetery layout:** parks.js `cemetery` (New Orleans tombs in rows, wall vaults). It is the model
  for a hillside tomb layout.
- **Landmarks:** ready-made designs in landmark-designs.js, `MB.defaults.everyMapLandmarks`; part
  structures `shelter`, `light-tower`, `colonnade`, `water-tower`, `lookout`, `obelisk`.
- **Menus:** `PACK_REGIONS` and `packPlaces` in defaults.js know only `United States`, and the
  `place()` helper hard-codes the country (`US`). A second country needs a `country` argument.
- **Time periods:** TIME_PERIODS_PLAN.md is not built yet (no `years:` in defaults.js). Years are
  given here per type so they can be set when it lands.

## Heights (checked)

Japan sets heights nationally through the Building Standards Act: an absolute 10 m or 12 m cap in
the low-rise exclusive residential zones, and elsewhere floor-area ratios and slant planes. Cities
add height districts and scenic plans on top. The airport adds its own surfaces. The test checks
these caps (tallest building per zone at or under the cap, common storeys in range):

| Pack | Rule | Cap used (test `CAPS`) | Typical storeys |
|---|---|---|---|
| Okinawa Concrete Towns | Low-rise exclusive residential zones: 10 / 12 m absolute (BSA art. 55). Other zones: floor-area ratio plus slant planes. Neighbouring height districts at 18 m (Urasoe). Condo slabs of 10–14 storeys stand along the trunk roads. | **45 m / 14 storeys** | houses 1–3; owner-over-rental 3–4; walk-ups 4–5; mansions 8–14 |
| Naha City & Arcades | Naha airport horizontal surface: 45 m within about 4 km of the airport, rising beyond on the conical surface (Civil Aeronautics Act art. 49). Naha landscape plan: 15 m where zoning sets no height. The new town north of the centre (past the airport surfaces) has the prefecture's tallest residential tower, about 105 m / 30 floors. | **106 m / 30 storeys** (towers only on `minLot`, 30 storeys max) | arcade 2–3; main street 4–8; apartment slabs 7–14; new-town towers 18–30 |
| Naha: Shuri types (sub-cap) | Shuri Kinjo scenic district: 10 m high, eaves 7 m. Ryutan-dori and the historic area under the same standards. | **10 m / 2 storeys** for `okn-shuri-*` types | 1 (red-tile), 2 (concrete) |
| Ryukyu Villages | Taketomi preservation district (selected 1987, 38.3 ha): one-storey red-tile main houses, coral walls about 1.5 m. Coastal quasi-national park: 10 m in subdivisions, 13 m elsewhere. | **13.5 m / 4 storeys** | houses 1; concrete houses 1–2; co-op and teachers' housing 2–3; village office 3–4 |
| Okinawa Base Towns & Resort Coast | Okinawa Coast Quasi-National Park: 10 m (subdivisions) and 13 m. Resort accommodation to 40 m with prefectural approval (the Onna resort zone). Base-town fabric low: foreign houses one storey, bar streets 2–3. | **42 m / 13 storeys** | foreign houses 1; bars 2–3; off-base apartments 3–6; resort hotels 8–13 |

Floor heights: Japanese reinforced-concrete houses about 2.9–3.0 m floor to floor; apartments
2.9–3.0 m; shops 3.6–4.2 m on the ground floor; offices 3.6–3.9 m.

## Lots (real sizes; ordinary buildings true size, fewer of them)

Japanese lots are small. A town house sits on 165–260 m² (50–80 tsubo). Naha's narrow townhouses
sit on about 100 m². A Taketomi compound measured 14.5 × 12.3 ken (26.4 × 22.4 m, about 200
tsubo). The foreign houses were built under 100 m² of floor on lawns of 300–700 m². Lots are
frontage × depth in metres:

| Zone | `oki-town` | `oki-naha` | `oki-village` | `oki-coast` |
|---|---|---|---|---|
| residential estate | 22 × 28 | 20 × 26 | 30 × 26 | 24 × 30 |
| residential low | 13 × 18 | 7 × 15 | 26 × 22 | 18 × 22 |
| residential medium | 14 × 20 | 12 × 18 | 20 × 22 | 16 × 24 |
| residential high | 24 × 30 | 24 × 30 | 26 × 30 | 28 × 34 |
| commercial low | 10 × 18 | 6 × 14 | 16 × 20 | 8 × 16 |
| commercial medium | 12 × 20 | 10 × 20 | 18 × 22 | 12 × 20 |
| commercial high | 40 × 50 | 36 × 44 | 36 × 44 | 50 × 60 |
| office low | 12 × 20 | 10 × 18 | 20 × 24 | 18 × 22 |
| office medium | 18 × 26 | 18 × 25 | 26 × 30 | 20 × 28 |
| office high | 30 × 36 | 30 × 36 | 34 × 40 | 30 × 36 |
| industrial low | 18 × 26 | 16 × 24 | 24 × 28 | 20 × 28 |
| industrial medium | 28 × 36 | 26 × 36 | 32 × 40 | 30 × 40 |
| industrial high | 44 × 56 | 40 × 55 | 48 × 60 | 45 × 60 |

Big single buildings go to 50–75% (guide section 5): the shopping centre and resort mall at 60%,
resort hotels at 75% of a real wing, the department store at 70%, the sugar mill at 60%, the castle
compound at 60%. Their `minLot` keeps them on big lots and uncommon. The small landmarks (the
arched gate, the lighthouse, the market hall) stay at true size.

---

## 1. Okinawa Concrete Towns (`oki-town`, first)

The fabric between and around everything: Urasoe, Ginowan, Okinawa City, Nago, the outskirts of
Naha. Rebuilt after 1945, first as concrete-block "slab houses" (slab-yaa) under US administration,
then in reinforced concrete once wood had proved useless in typhoons. About 80% of homes had water
tanks by 2000, because the supply was cut so often. This pack carries most of the Okinawa-wide
engine work: tanks, hana-block, shisa, rolling shutters, roof terraces, rebar stubs.

**Look**
- **Walls:** concrete, painted. White and warm white (most), cream, pale grey, pale yellow, salmon
  pink, mint, sky blue. Weathered grey with black rain streaks on older houses (new material
  `weathered-concrete`). Some tile-faced fronts on 1990s houses.
  `wallColors: W('#f2f0ea:6,#ece6d8:4,#e8dcc0:3,#d8d8d2:3,#ede0a8:2,#e8c4b0:2,#cfe3d4:2,#c8dce4:2,#b8b6ae:2')`
- **Roofs:** flat with a parapet, about 80%. The slab is painted waterproof grey, green (#6f8f7a)
  or heat-shield white. The rest are concrete hips clad in Ryukyu red tile (new `ryukyu-tile`),
  more common after 1985. `roofTypes: W('parapet:6,flat:3,hip:3')`,
  `roofMaterials: W('membrane:7,ryukyu-tile:3')`, `roofColors: W('#9a9890:3,#6f8f7a:2,#e8e8e4:2,@ryukyu-tile:3')`.
- **Windows:** aluminium sliding sash (new `sliding`, shared with Tokyo), jalousie (new `jalousie`,
  stair halls and bathrooms), picture windows; aluminium roll-down typhoon shutters boxed over them
  (new `shutters: 'rolling'`, shared with Tokyo). Silver and bronze aluminium frames.
- **Trim:** aluminium silver (#b9bcbf), white, bronze (#5a4a3a).
- **Fronts:** a concrete-block garden wall about 1.2–1.5 m high. A band of hana-block runs along
  its top, with square gateposts and a shisa on each. The gate is a steel slide or none. A carport
  sits on a concrete apron, often under a cantilevered slab. Hibiscus and bougainvillea spill over
  the wall.
- **Street trees:** deigo, tropical almond, fan palm, Ryukyu pine; gajumaru in yards and on
  corners; hibiscus hedges.
  `treeSpecies: W('deigo:3,tropical-almond:3,fan-palm:3,ryukyu-pine:2,gajumaru:2,monkeypod,cycad')`,
  `shrubSpecies: W('hibiscus:4,bougainvillea:3,palmetto')`.
- **Fences:** `frontFence: { share: 0.8, styles: [['hana-block-wall', 4], ['block-wall', 2], ['hedge-hibiscus', 1]] }`,
  `backFence: { share: 0.7, styles: [['block-wall', 1]] }`, `garages: 0` (carports, never garages).
- **Street furniture:** concrete utility poles with dense wires (lamp kind `jp-pole`, shared with
  Tokyo); vending machines (shared with Tokyo); ishiganto at T-junctions (Okinawa only). Sidewalks
  plain concrete; narrow lanes without sidewalks (road type `jp-lane`, shared with Tokyo).

**Buildings by zone** (floors × floor height; setbacks front / side / rear in m; years built)

| Zone | Types |
|---|---|
| Residential estate | **Red-tile concrete villa** `okt-tile-villa`: 2 × 3.1; 6 / 2 / 6; 1985–; hip `ryukyu-tile`, `grand`, `wings` 0.5, `deepEaves`, odds `shisa` 1 (ridge), `roofTank` 0.5 (on a ground stand behind), frontFence coral-faced. **Landowner's courtyard house** `okt-court-house`: 1–2 × 3.0; 7 / 2.5 / 6; 1965–; flat, `court` (L or U round a garden), odds `hinpun` 0.6, `roofTerrace` 0.6, `roofTank` 0.9. Recycles `okv-old-compound` at weight 1. |
| Residential low | **Concrete-block slab house** `okt-slab-house`: 1 × 3.0; 4 / 1 / 3; 1952–1975; flat, `weathered-concrete` share, windows `jalousie` / `sliding`, odds `roofTank` 0.95, `rebarStubs` 0.35, `hanaBlock` 0.5. **Two-storey RC house** `okt-rc-house`: 2 × 2.9; 4 / 1 / 3; 1970–; parapet, odds `roofTank` 0.9, `roofTerrace` 0.5, `rebarStubs` 0.3, `shutters` rolling 0.6, `outsideStair` 0.3, carport apron. **RC house under a red-tile hip** `okt-tile-house`: 2 × 2.9; 4.5 / 1.2 / 3; 1985–; hip `ryukyu-tile`, odds `shisa` 0.9, `roofTank` 0.4. |
| Residential medium | **Owner-over-rental block** `okt-owner-rental`: 3–4 × 2.9; 3 / 1 / 3; 1975–; flat, owner's floor on top with a roof terrace, flats below reached by an open side stair behind a hana-block screen; odds `outsideStair` 0.9, `hanaBlock` 0.9, `roofTank` 1 (two or three), `rebarStubs` 0.25, `balconies` 0.6. **Terrace rental row** `okt-rental-row`: 2 × 2.8; 3 / 0 / 3; 1970–1995; `rowHouse`, flat, front doors in a run, a tank per unit. |
| Residential high | **Walk-up apartments (apaato)** `okt-walkup`: 4–5 × 2.9; 4 / 2 / 4; 1975–; character `walkup`, open stair core and corridors with hana-block parapets (`hanaBlock` 1), balconies 0.8, tanks on the roof 1, rolling shutters 0.5. **Mansion slab** `okt-mansion`: 8–14 × 2.95, `tallShare` 0.3; 6 / 3 / 5; 1990–; flat, `minLot` [24, 30], balconies 1 with glass or concrete fronts, open corridors at the back (`openCorridor`, shared with Tokyo), a roof sign frame 0.3. **Prefectural housing block** `okt-public-housing`: 4–5 × 2.8; 6 / 4 / 6; 1970–1990; flat, in pairs across a lawn, outside stairs, `weathered-concrete`. |
| Commercial low | **Concrete corner store** `okt-corner-store`: 1–2 × 3.6; 0 / 0.5 / 3; 1955–; character `shop`, trades `general:4,liquor,takeout,soba`, odds `frontOverhang` 0.7 (a flat canopy slab), vending machines 1. **Okinawa soba shop** `okt-soba-shop`: 1 × 3.6; 3 / 1 / 4; 1960–; character `restaurant`, flat or a red-tile hip front, noren, parking in front. **Convenience store** `jp-konbini` (shared with Tokyo; the generic `convenience-store` until it exists). |
| Commercial medium | **Shop-house** `okt-shop-house`: 3 × 3.4; 0 / 0 / 4; 1965–; `streetWall` + `flush`, shop under two floors of flats, rolling shutters on the shopfront 1, `hanaBlock` 0.5, a tank 1. **US-style drive-in diner** `okt-drive-in`: 1 × 4.2; 18 / 3 / 4; 1963–; character `restaurant`, `roadside`, flat with a long canopy over parking bays, a tall pole sign. **Pachinko hall** `jp-pachinko` (shared with Tokyo): 2 × 4.5, `roadside`, big fascia sign. |
| Commercial high | **Roadside shopping centre** `okt-shopping-center`: 1–2 × 5.0; 20 / 3 / 4; 1975–; character `bigbox`, `roadside`, `minLot` [40, 50], 60% of a real one. **Business hotel** `okt-business-hotel`: 8–11 × 3.0; 4 / 2 / 4; 1985–; character `hotel`, flat, narrow slab, roof sign. **Car dealer and showroom** `okt-car-dealer`: 1–2 × 5; 14 / 3 / 6; 1975–; `roadside`, glass front, cars on the lot. |
| Office low | **House turned office** `okt-house-office`: 2 × 2.9; 4 / 1 / 3; recycles the `okt-rc-house` look, character `office`, a sign board. **Farm co-op branch** `okt-coop-office`: 2 × 3.6; 6 / 2 / 5; 1975–; flat, ribbon windows, sun-screen fins (`sunScreen` 'fins'). |
| Office medium | **Concrete office block with sun screens** `okt-office-block`: 4–6 × 3.7; 4 / 2 / 4; 1970–2000; flat, `sunScreen` 'hana-block' or 'fins' (Okinawan modernism: a skin of breeze-block or deep concrete fins against the sun). **Clinic block** `okt-clinic`: 3–4 × 3.6; 5 / 2 / 5; 1980–; flat, parking in front. |
| Office high | **Civic office with deep eaves** `okt-civic-office`: 5–8 × 3.8; 10 / 5 / 8; 1975–; flat, `deepEaves`, `sunScreen` 'fins', a covered walk on the ground floor, 75% footprint. **Regional office tower** `okt-office-tower`: 9–12 × 3.8; 6 / 4 / 5; 1995–; flat, ribbon / curtain wall, `minLot` [30, 36]. |
| Industrial low | **Auto repair shop** `okt-auto-shop`: 1 × 4.8; 5 / 1.5 / 4; 1960–; concrete, roll-up doors, apron. **Block works** `okt-block-works`: 1 × 5; 6 / 2 / 4; 1955–; a shed with stacks of concrete block and hana-block in the yard (props). **Quonset workshop**: recycle `hnn-quonset` (1946–). |
| Industrial medium | **Concrete warehouse** `okt-warehouse`: 1–2 × 6; 6 / 3 / 4; flat, loading doors. **Awamori distillery (town)** `okt-distillery`: 2 × 5; 6 / 3 / 5; 1950–; flat concrete with a red-tile shop front, tanks behind. |
| Industrial high | **Food and drinks plant** `okt-factory`: 2–3 × 5.5; 8 / 5 / 10; 1960–; character `factory`, silos and tanks, 60%. **Port logistics shed**: recycle `hnw-harbor-warehouse` and `distribution-center`. |

## 2. Naha City & Arcades (`oki-naha`, second)

The prefectural capital: the main shopping street (about 1.6 km of shops, rebuilt from 1948 out of
the ruins), the covered market arcades running off it, the public market, the monorail along the
avenues and over the airport road, mid-rise concrete apartment slabs, the new town's towers north
of the centre, and the port. Shuri on its hill provides the walled estate zone and the castle.

**Look**
- **Walls:** concrete painted white, cream and grey; tile-clad and stone-clad shop blocks; glass
  and metal panel in the new town. Shuri: coral-stone walls (new `coral-stone`) round red-tile
  houses.
  `wallMaterials: W('concrete:7,weathered-concrete:2,stone:1,glass:2,metal-panel:1,coral-stone:1')`
- **Roofs:** flat almost everywhere. Ryukyu tile in Shuri and on a few old houses and restaurants.
  `roofTypes: W('flat:6,parapet:3,hip:1')`.
- **Windows:** sliding sash, ribbon, curtain wall in the new town, storefront under the arcades.
- **Signs:** the main street is a wall of signs. Vertical blade signs on every shop block, roof
  billboard frames (both shared with Tokyo), English and Japanese.
- **Street trees:** deigo and fan palms on the main avenues, tropical almond, Ryukyu pine in Shuri,
  gajumaru by the shrines. `treeSpecies: W('fan-palm:4,deigo:3,tropical-almond:3,ryukyu-pine:2,gajumaru:2,coconut-palm')`.
- **Street furniture:** the main avenues have no poles (cables are buried). Use a steel lamp
  (`jp-tall`, shared with Tokyo) and red-ochre paver sidewalks (`sidewalks: 'pavers'`). Side lanes
  get concrete poles.
- **Transit:** `transit: { car: 'monorail' }`. The monorail is the city's signature (Transport, below).

**Buildings by zone**

| Zone | Types |
|---|---|
| Residential estate | **Shuri walled house** `okn-shuri-house`: 1 × 3.2 (≤ 10 m, eaves ≤ 7 m); 5 / 3 / 6; 1890–1940 style, rebuilt 1950–; hip `ryukyu-tile`, `deepEaves`, front verandah, coral wall all round (frontFence `coral-wall`), odds `hinpun` 0.8, `shisa` 1. **Hillside RC villa** `okn-hill-villa`: 2–3 × 3.0; 6 / 2.5 / 6; 1975–; flat with roof terrace, `foundation` (a garage storey into the slope), bougainvillea. |
| Residential low | **Narrow three-storey townhouse** `okn-townhouse`: 3 × 2.9; 1 / 0.5 / 2; 1985–; flat, a carport under the house (`garageUnder` style open bay), rolling shutters, tank. **Shuri concrete house** `okn-shuri-rc`: 2 × 3.0 (≤ 10 m); 3 / 1 / 3; 1965–; hip `ryukyu-tile` 0.6 else flat, coral-faced front wall. Recycles `okt-slab-house`. |
| Residential medium | **Four-storey owner-over-rental** `okn-owner-rental`: 4 × 2.9; 2 / 0.5 / 3; 1975–; like `okt-owner-rental`, tighter. **Walk-up apartments**: recycle `okt-walkup`. |
| Residential high | **Apartment slab** `okn-slab`: 7–14 × 2.95; 5 / 3 / 5; 1980–; balconies 1, open corridors, roof tanks 0.6 (older) and roof sign frames. **New-town condo tower** `okn-condo-tower`: 18–30 × 3.0, `tallShare` 0.2; 8 / 5 / 8; 2005–; `minLot` [34, 40], `stepBack` 0.3, balconies 1. **Public housing estate** `okn-public-housing`: 6–11 × 2.85; 8 / 5 / 8; 1975–2000; flat, outside stair towers, `weathered-concrete`. |
| Commercial low | **Arcade shop row** `okn-arcade-shop`: 2–3 × 3.4; 0 / 0 / 3; 1950–; `streetWall` + `flush`, `unitWidth` 4.5, trades `gifts:3,general:2,clothes,market,soba,takeout`, rolling shutters on every shopfront, faces an arcade street (Transport). **Izakaya and bar** `okn-izakaya`: 2 × 3.3; 0 / 0 / 3; 1955–; `streetWall`, lanterns and blade signs, character `restaurant`. |
| Commercial medium | **Main-street shop block** `okn-main-street`: 4–8 × 3.4, `tallShare` 0.3; 0 / 0 / 4; 1955–; `streetWall` + `flush`, `unitWidth` 6, trades `gifts:4,general,clothes,takeout,soba,izakaya`, sidewalk canopy (`sidewalkCanopy`), blade signs 1, roof billboard 0.4. **Shop under offices** `okn-shop-office`: 4–6 × 3.5; 0 / 0 / 4; 1965–; `streetWall`, shop ground floor, ribbon windows above. |
| Commercial high | **Department store** `okn-department-store`: 7–9 × 4.4; 0 / 0 / 5; 1965–; `streetWall`, `minLot` [36, 44], 70% footprint, `bigLot`, roof sign. **Tourist hotel** `okn-hotel`: 10–14 × 3.1; 4 / 2 / 5; 1975–; character `hotel`, flat, balconies 0.5. **New-town duty-free mall** `okn-mall`: 3–4 × 5; 15 / 4 / 6; 2000–; character `mall`, `minLot` [44, 50], 60%. |
| Office low | **Small office over a shop** `okn-office-over-shop`: 3–4 × 3.5; 0 / 0 / 3; 1965–; `streetWall`, sign boards. **Shuri concrete office**: recycle `okt-coop-office`. |
| Office medium | **RC office with sun screens** `okn-office-block`: 6–9 × 3.7; 3 / 1.5 / 4; 1970–2000; flat, `sunScreen` 'fins' or 'hana-block'. **Bank branch** `okn-bank`: 3–5 × 4; 3 / 2 / 4; 1970–; character `bankhall`, stone-clad. |
| Office high | **Prefectural-office-style tower** `okn-civic-tower`: 12–15 × 4.0; 10 / 6 / 8; 1985–; flat, stepped podium, `deepEaves` on the podium, `minLot` [34, 40], 75%. **New-town office tower** `okn-office-tower`: 14–20 × 3.9; 8 / 5 / 6; 2000–; curtain wall, `stepBack`. |
| Industrial low | **Port workshop** `okn-port-shop`: 1 × 5; 5 / 2 / 4; corrugated metal and concrete. **Printing works** `okn-printworks`: 2–3 × 4; 3 / 1 / 4; 1960–; flat, concrete. |
| Industrial medium | **Port warehouse**: recycle `hnw-harbor-warehouse`. **Cold store** `okn-cold-store`: 3–4 × 5; 6 / 3 / 5; flat, windowless, `metal-panel`. |
| Industrial high | **Bus depot** `okn-bus-depot`: 1 × 6; 10 / 4 / 6; 1970–; sheds and a yard of buses. **Container port**: recycle `distribution-center` and `warehouse`. |

## 3. Ryukyu Villages (`oki-village`, third)

The northern villages (Bise's fukugi lanes), the old villages of the south and middle, and the
outer islands (Taketomi's preservation district of 109 protected buildings in 38 ha). Commoners
were allowed red tile only from 1889. Before that they used thatch. A household is a compound:
coral-stone wall (guk), an open gateway, the hinpun screen wall just inside, the main house (fuuya)
with the kitchen house (toora) on its west side, all inside a ring of fukugi trees. Lanes are swept
white coral sand. After the war, concrete houses went in beside the tile ones. Sugarcane grows to
the edge of every village. Okinawa grows more than half of Japan's cane, about 13,500 ha.

**Look**
- **Walls:** timber (dark-stained `wood-siding`) on the old houses, painted concrete on the newer
  ones, coral stone on walls and on the bases of public buildings.
  `wallMaterials: W('wood-siding:4,concrete:4,weathered-concrete:2,coral-stone:1')`
- **Roofs:** low hips in Ryukyu red tile with white mortar ribs, about 60%; flat concrete for the
  rest. `roofTypes: W('hip:6,flat:3,parapet:1')`, `roofMaterials: W('ryukyu-tile:6,membrane:3')`.
- **Windows:** sliding wooden shutters and glass doors right across the front verandah (new
  `sliding`, with the verandah as a `porch` of kind `amahaji`, the deep eave on posts along the
  front); jalousie and sliding sash on the concrete houses.
- **Trim:** natural dark timber (#4a3a2c), weathered grey, white on concrete.
- **Fronts:** a coral-stone wall about 1.5 m high all round, an opening with no gate, the hinpun
  behind it, shisa on the roof. `frontFence: { share: 0.95, styles: [['coral-wall', 6], ['hedge-hibiscus', 1]] }`,
  `backFence` the same, `garages: 0`.
- **Trees:** fukugi rows inside every wall (new `windbreak`), gajumaru on the village square,
  Ryukyu pine, deigo, cycads by the gate, pandanus at the beach, bananas and papaya in yards.
  `treeSpecies: W('fukugi:6,gajumaru:2,ryukyu-pine:2,deigo:2,cycad:2,banana:2,pandanus')`,
  `shrubSpecies: W('hibiscus:4,bougainvillea:2,palmetto')`, `windbreak: { species: 'fukugi', share: 0.8, spacing: 2.5 }`.
- **Lanes:** white coral sand (road type `sand-lane`, Okinawa only). No sidewalks or kerbs; a
  stone ishiganto set into the wall where a lane ends at a T.
- **Ground:** `ground: 'coral-sand'` near lanes (pale), lawns elsewhere.

**Buildings by zone**

| Zone | Types |
|---|---|
| Residential estate | **Old family compound** `okv-old-compound`: 1 × 3.4; 8 / 4 / 6; 1890–1940 (repaired since); hip `ryukyu-tile`, `deepEaves`, porch `amahaji`, `kitchenHouse` 1 (a second, smaller red-tile hip building on the west side), odds `hinpun` 1, `shisa` 1, `windbreak`. **Headman's house** `okv-headman-house`: 1 × 3.6; 9 / 5 / 8; 1890–1930; larger, `wings` 0.4, stone-faced base (`stoneBase` with `coral-stone`), same odds. |
| Residential low | **Red-tile village house** `okv-tile-house`: 1 × 3.2; 6 / 3 / 5; 1890–1965; hip `ryukyu-tile`, porch `amahaji`, `kitchenHouse` 0.7, `hinpun` 0.9, `shisa` 0.9. **Flat-roof concrete village house** `okv-rc-house`: 1–2 × 2.9; 5 / 2 / 4; 1960–; flat, `roofTank` 0.9, `rebarStubs` 0.3, coral wall kept from the old house, `shisa` 0.6 (gateposts). **Concrete house under red tile** `okv-rc-tile-house`: 1 × 3.0; 5 / 2 / 4; 1985–; hip `ryukyu-tile`, `shisa` 0.9, `hinpun` 0.5. |
| Residential medium | **Two-family concrete house** `okv-two-family`: 2 × 2.9; 4 / 1.5 / 4; 1975–; flat, outside stair 0.9, tanks. **Guest house in a red-tile house** `okv-guesthouse`: 1–2 × 3.1; 5 / 2 / 4; 1970–; hip `ryukyu-tile`, a sign, bicycles. |
| Residential high | **Teachers' and municipal housing** `okv-teachers-housing`: 3 × 2.8; 6 / 3 / 6; 1975–; flat, outside stairs, `hanaBlock` 0.8, a row of tanks. **Village rental apartments** `okv-rentals`: 2–3 × 2.8; 5 / 2 / 5; 1990–; flat or red-tile hip, balconies. |
| Commercial low | **Village co-op store** `okv-coop-store`: 1–2 × 3.6; 3 / 1.5 / 4; 1950–; character `shop`, trades `general:5,liquor`, flat concrete, canopy slab, vending machines 1, a bench out front. **Soba shop in a red-tile house** `okv-soba-house`: 1 × 3.2; 5 / 2 / 5; 1980–; character `restaurant`, hip `ryukyu-tile`, `amahaji`. |
| Commercial medium | **Shop under rooms** `okv-shop-house`: 2 × 3.3; 2 / 1 / 4; 1960–; flat, canopy. **Café in a red-tile house** `okv-tile-cafe`: 1 × 3.2; 6 / 3 / 5; 1990–; character `restaurant`, garden seating. |
| Commercial high | **Farmers' market** `okv-farm-market`: 1–2 × 5; 14 / 3 / 4; 1995–; character `strip`, `roadside`, red-tile hip over a concrete shed, `minLot` [36, 44]. **Red-tile resort lodge** `okv-resort-lodge`: 2–3 × 3.2; 8 / 4 / 8; 1990–; character `hotel`, hip `ryukyu-tile`, `wings` 0.6, 75%. |
| Office low | **Community hall** `okv-community-hall`: 1–2 × 3.8; 8 / 4 / 6; 1965–; hip `ryukyu-tile` on concrete, a flagpole, an open forecourt for festivals (also office medium at weight 1 since save 104, so the village office does not stand alone there). **Post office and agency** `okv-post-office`: 1 × 3.8; 6 / 2 / 5; 1970–; flat. |
| Office medium | **Village office** `okv-village-office`: 2–3 × 3.8; 10 / 5 / 8; 1975–; concrete with red-tile hips, `deepEaves`, coral-stone base. **Farm co-op office**: recycle `okt-coop-office`. |
| Office high | **Okinawan modernist town hall** `okv-town-hall`: 3–4 × 4.0; 12 / 6 / 10; 1980–; stepped concrete terraces under pergolas, red-tile accents, `sunScreen` 'hana-block', 75% footprint, `minLot` [34, 40]. **Agricultural research station** `okv-research-station`: 2–3 × 3.8; 10 / 5 / 8; 1970–; flat, greenhouses (props). |
| Industrial low | **Pottery with a climbing kiln** `okv-pottery`: 1 × 3.6; 6 / 3 / 6; 1950–; red-tile workshop, the kiln (a stepped tile-roofed tube up the slope, new prop `climbing-kiln`). **Farm shed and goat pen** `okv-farm-shed`: 1 × 4; 6 / 3 / 6; corrugated metal, a fenced pen. Recycle `hnn-quonset`. |
| Industrial medium | **Awamori distillery** `okv-distillery`: 1–2 × 5; 6 / 3 / 6; 1900–; red-tile hip sheds round a yard, clay jars stacked (props). **Cane collection yard** `okv-cane-yard`: 1 × 6; 10 / 4 / 6; 1960–; open shed, trucks, cane piles. |
| Industrial high | **Sugar mill** `okv-sugar-mill`: 2–3 × 6, a tall stack; 10 / 6 / 12; 1950–; character `factory`, `minLot` [48, 60], 60%, steam and cane trucks in season. **Feed and fertiliser plant**: recycle `factory`. |

Farmland at the edge (farm path, not ordinary lots): a new farm character `canefield` (furniture.js
CROPS), sugarcane in rows 1.2 m apart, 2.5–4 m tall, silver tassels in winter, a few pineapple
fields in the north (`pineapple`, optional).

## 4. Okinawa Base Towns & Resort Coast (`oki-coast`, fourth)

The west-coast strip beside the bases (Chatan, Kadena, Koza, Kitanakagusuku) and north up the coral
coast to the resort hotels. From the late 1950s private builders put up about 12,000 "foreign
houses" for US personnel by 1970. They were concrete-block, single-storey, flat-roofed and modelled
on the on-base houses. Many are now cafés and shops. The gate streets had "A-sign" bars and
restaurants, licensed by the US from 1953 (blue signs for bars, red for restaurants). The seaside
resort mall with its Ferris wheel and the resort hotels came later, on reclaimed land and the coral
coast. The bases themselves are not modelled; a base-fence fence style lets the user draw their
edge.

**Look**
- **Walls:** concrete block painted white, often repainted pastel (pale blue, mint, yellow, coral);
  the bars in strong colours; the resort mall in bright American-style colours; hotels white and
  sand. `wallColors: W('#f4f2ec:6,#c8dce4:2,#cfe3d4:2,#ede0a8:2,#e8c4b0:2,#d84a3a,#2f6f9a,#e8b040,#ece6d8:3')`
- **Roofs:** flat, very low parapets on the foreign houses; flat on everything else; red-tile hips on
  some resort hotels and villas. `roofTypes: W('flat:7,parapet:2,hip:2')`.
- **Windows:** jalousie and aluminium sliding on foreign houses; picture windows; glass on the
  hotels.
- **Fronts:** foreign houses stand back on open lawns with no front wall, a carport slab to one
  side, a low block wall at the back. Bars are built to the sidewalk with neon and English signs.
  `frontFence: { share: 0.3, styles: [['block-wall', 2], ['hedge-hibiscus', 2], ['chain-link', 1]] }`.
- **Trees:** fan palms in rows (the resort strip), coconut palms at the beach, pandanus and
  tropical almond on the shore, monkeypod on lawns.
  `treeSpecies: W('fan-palm:5,coconut-palm:3,tropical-almond:3,monkeypod:2,pandanus:2,deigo,cycad')`.
- **Street furniture:** `cobra` lamps along the coast road (the US-era look) and `jp-pole` behind.
  English and Japanese signs. Fence style `base-fence` (chain-link 2.5–3 m with barbed-wire
  outriggers) for base edges.

**Buildings by zone**

| Zone | Types |
|---|---|
| Residential estate | **Foreign house on a big lawn** `okc-foreign-house`: 1 × 3.0; 9 / 4 / 8; 1958–1972; flat, low parapet, carport slab (`frontOverhang`-like cantilever at the side), jalousie, a roof tank 0.6 (added later), open lawn (`yardTrees` [1, 3]). **Resort villa** `okc-resort-villa`: 2 × 3.2; 8 / 4 / 8; 1995–; hip `ryukyu-tile` or flat, pool (props), `wings` 0.5. |
| Residential low | **Foreign house (duplex)** `okc-foreign-duplex`: 1 × 3.0; 7 / 3 / 6; 1960–1972; flat, two front doors, two carports. Recycles `okt-rc-house`. |
| Residential medium | **Foreign-house terrace** `okc-foreign-terrace`: 1–2 × 3.0; 6 / 0 / 6; 1962–1975; `rowHouse`, flat. **Off-base family apartments** `okc-offbase-apartments`: 3 × 3.0; 6 / 3 / 6; 1990–; flat, large balconies, covered parking, `hanaBlock` 0.4. |
| Residential high | **Off-base mansion** `okc-mansion`: 6–10 × 3.0; 6 / 3 / 6; 1995–; ocean-facing balconies 1, `minLot` [28, 34]. **Resort condo** `okc-resort-condo`: 8–12 × 3.1; 10 / 5 / 8; 2005–; balconies 1, pool. |
| Commercial low | **A-sign bar** `okc-asign-bar`: 2 × 3.4; 0 / 0 / 3; 1953–1972 (still standing); `streetWall` + `flush`, character `restaurant`, trades `bar:4,diner,livehouse`, neon sign (new sign kind `neon`) 1, painted façade, rolling shutter. **Taco-rice and burger diner** `okc-diner`: 1 × 3.8; 4 / 1.5 / 4; 1960–; character `restaurant`, flat, pole sign. **Dive and surf shop** `okc-dive-shop`: 1 × 3.6; 3 / 1 / 4; 1975–; tanks and boards out front. |
| Commercial medium | **Gate-street shop block** `okc-gate-street`: 2–3 × 3.4; 0 / 0 / 4; 1955–; `streetWall` + `flush`, trades `clothes:2,bar:2,tattoo,gifts,surplus,takeout`, English signs, neon 0.5. **Foreign house turned café** `okc-foreign-cafe`: 1 × 3.0; 7 / 3 / 6; 1958–1972 built, a shop from 1990; character `restaurant`, pastel paint, terrace. |
| Commercial high | **Resort mall** `okc-resort-mall`: 2–3 × 5; 10 / 3 / 5; 1998–; character `plaza`, `minLot` [50, 60], bright colours, clock tower and Ferris wheel (landmark, below), 60%. **Resort hotel** `okc-resort-hotel`: 8–13 × 3.1; 15 / 6 / 10; 1975–; character `hotel`, `wings` 0.7, balconies 1, `minLot` [50, 60], 75%, `waterfront`. **Seaside business hotel**: recycle `okt-business-hotel`. |
| Office low | **Foreign house turned office** `okc-foreign-office`: 1 × 3.0; 7 / 3 / 6; character `office`, sign on the lawn. **Real-estate and rental office** `okc-rental-office`: 1–2 × 3.6; 4 / 1.5 / 4; 1970–; flat, English signs. |
| Office medium | **Off-base office block** `okc-office-block`: 3–5 × 3.7; 5 / 2 / 5; 1980–; flat, glass and concrete. Recycles `okt-office-block`. |
| Office high | **Hotel and office complex** `okc-office-complex`: 6–9 × 3.8; 8 / 4 / 6; 2000–; flat, curtain wall, podium, `minLot` [30, 36]. Recycles `okt-office-tower`. |
| Industrial low | **Used-car lot** `okc-car-lot`: 1 × 3.6; 4 / 2 / 4; 1960–; a small office cabin on a big apron of cars (props). Quonset hut: recycle `hnn-quonset`. |
| Industrial medium | **Surplus and supply warehouse** `okc-surplus-warehouse`: 1 × 6; 6 / 3 / 4; 1950–; corrugated metal and concrete, faded paint. **Commercial laundry**: recycle `hnw-hotel-laundry`. |
| Industrial high | **Fuel tank farm** `okc-tank-farm`: 1 × 4 (the office), `minLot` [45, 60], round storage tanks inside a bund (new prop `storage-tank`, 60%). **Port warehouse**: recycle `hnw-harbor-warehouse`. |

---

## The small things (and which are new)

| Detail | Where | Engine |
|---|---|---|
| **Rooftop water tank**: one to three cylinders, stainless or white/blue FRP, 1–2 m across, on a steel stand on flat roofs of any height, or on a ground stand beside a tile house | all four packs | **New** feature `roof-tank`, odds `roofTank` (flat roofs, any floors; ground stand when the roof is not flat). The NYC `water-tower` is 5+ floors only and cedar. Close-level model: banded cylinder, legs, pipes. |
| **Shisa**: a lion on the ridge above the door (tile roofs), or a pair on the gateposts | all | **New** feature `shisa`, odds `shisa`; gatepost pair drawn with the front wall (yard.js). Close-level model: squat glazed-clay lion, open and closed mouth, many varied instances. |
| **Hana-block screens**: breeze-block panels on stair walls, open corridors, balcony fronts, wall tops | town, Naha, coast | **New** feature `hana-block` (odds `hanaBlock`) for wall panels; fence `hana-block-wall` (a block wall with a hana-block band); `sunScreen: 'hana-block'` for a whole-façade skin. Painted as a pattern of square openings with depth at the close level. |
| **Rolling typhoon shutters** boxed over windows and shopfronts | town, Naha, coast | **New** `shutters: 'rolling'` beside louvered and batten (**shared with Tokyo**: Japanese shutters and amado). |
| **Flat roof used as a terrace**: parapet railing, a stair hut, laundry poles, potted plants | town, Naha | **New** feature `roof-terrace`, odds `roofTerrace`. |
| **Rebar stubs** left sticking up at the columns for the next storey | town, village | **New** feature `rebar-stubs`, odds `rebarStubs` (flat roofs, 1–3 floors). Small, very Okinawan. |
| **Open side stair** in concrete with a hana-block screen | town | **New** feature `outside-stair` (the guide's "outside stairs on employee housing" never got built either). |
| **Ishiganto**: an inscribed stone plaque set into the wall facing a road that ends at a T | all, most in Naha and villages | **New** junction prop: at a three-way node, the lot or wall where the stem's centre line meets the far side gets a plaque (furniture.js, from `biome.ishiganto: true`). |
| **Coral-stone walls** about 1.5 m, irregular grey-white porous blocks | village, Shuri | **New** fence `coral-wall` and wall material `coral-stone` (texture below). |
| **Hinpun**: a free-standing screen wall, 1.5–1.8 m high, 3–4 m long, just inside the gateway | village, Shuri, estates | **New** yard feature, odds `hinpun` (yard.js: between the gate and the front door; the path splits round it). |
| **Kitchen house** (toora) on the west side of the main house | village | **New** type flag `kitchenHouse` (odds): a small hip-roofed building beside the house, placed like a detached garage. (2026-12-17: tile houses, whose yards behind are under 8 m deep, never fitted one past the windbreak; they now get a smaller one, 3.0 x 3.4 m, 0.9 m behind the house, and the back row looks in from the west corner as far as the house's middle: about two thirds of the village homes have one, from under half.) |
| **Sand lanes** of white coral sand, no kerbs | village | **New** road type `sand-lane` (surface `sand`, 3–4 m, no markings, no sidewalk). |
| **Fukugi windbreaks** in rows inside the walls | village | **New** `biome.windbreak` {species, share, spacing}: a row of trees along the lot's edges inside the fence (treegen.js). |
| **Typhoon-built concrete**: weathered, with black rain and mould streaks | town, Naha | **New** wall material `weathered-concrete`. |
| **Red-tile roofs mortared white** | village, Shuri, villas | **New** roof material `ryukyu-tile` with its palette `@ryukyu-tile`. |
| **Amahaji**: a deep eave on wooden posts across the front of a tile house | village, Shuri | **New** porch kind `amahaji` (like `full`, but lower, with the roof continuing from the main hip). |
| **Bougainvillea and hibiscus** hedges and spill over walls | all | **New** shrubs `hibiscus`, `bougainvillea`; fence `hedge-hibiscus` (red-flecked hedge). |
| **Turtleback tombs** (kamekobaka) and gabled tombs (hafubaka) on hillsides, each with a walled forecourt | town edges, villages | **New** park layout `tombs` ("Hillside family tombs (Okinawa)") modelled on parks.js `cemetery`. Tombs 6–10 m wide, 2–3 m high, a low curved roof shell (turtleback) or a small gable, an arched door slab, a forecourt with low coral walls, all facing downhill, spread out rather than in rows. |
| **Sugarcane** at the rural edge | village | **New** crop `cane` and farm character `canefield` (furniture.js CROPS). |
| **Vending machines**: at every shop and alone on house walls and carports | all | **New** prop (**shared with Tokyo**). |
| **Concrete utility poles** with dense wires and transformers | town, village, coast lanes | **New** lamp kind `jp-pole` (**shared with Tokyo**). |
| **Covered market arcades** | Naha | **New** (below, Transport and streets). Arcades are Japan-wide shopping streets (**shared with Tokyo**). |
| **Blade signs and roof billboard frames** | Naha, town | **New** (**shared with Tokyo**). |
| **Neon signs** on bars | coast | **New** sign kind `neon` (also wanted by Las Vegas, PACK_AUDIT.md). |
| **Base fence**: chain-link with barbed-wire outriggers | coast | **New** fence `base-fence`. |
| Balconies, canopies over shopfronts, street walls, roof signs, `deepEaves`, `court`, palms | all | Existing: odds `balconies`, `frontOverhang`, `streetWall` + `flush`, feature `roof-sign`, `deepEaves`, `court`. |
| Sidewalk canopy along the main street (a cantilevered slab over the pavement) | Naha | **New** type flag `sidewalkCanopy` (the `ironGallery` builder without its kerb columns). |
| Okinawan modernist sun screens (deep fins, breeze-block skin) | offices | **New** type flag `sunScreen: 'fins' \| 'hana-block'`. |

## Trees to add

Checked against treegen.js `Tr.SPECIES` and view3d `TREE_FORM` / `PALMS`. Each new species gets an
entry in both, and a close-level look:

| Species | id | Form (`TREE_FORM`) | Notes |
|---|---|---|---|
| Fukugi (Garcinia subelliptica) | `fukugi` | `{ trunk: 0.5, h: 1.5, w: 0.5 }`, crown 2.4 | Tall dense dark-green column, 10–20 m, glossy leaves; planted in rows 2–3 m apart. The village signature. |
| Gajumaru (Ficus microcarpa, banyan) | `gajumaru` | `{ trunk: 0.6, h: 0.8, w: 1.5 }`, crown 6 | Same species as the library's `ficus`, but Okinawa grows it old and wide. New: aerial roots hanging from the limbs and gripping trunks (a curtain of thin cylinders at the close level, a dark skirt far off). |
| Ryukyu pine (Pinus luchuensis) | `ryukyu-pine` | `{ trunk: 1.2, h: 0.6, w: 1.4 }`, crown 4.5 | Irregular, flat-topped, layered, leaning trunk. The prefectural tree. Drawn with the conifer needles but an umbrella crown (not in `CONIFER` spires). |
| Deigo (Erythrina variegata, coral tree) | `deigo` | `{ trunk: 0.7, h: 0.7, w: 1.3 }`, crown 4.5, colour scarlet in flower | The prefectural flower: a spreading crown, scarlet blossom in spring (bare-ish in winter). A street tree. |
| Tropical almond (Terminalia catappa) | `tropical-almond` | `{ trunk: 0.9, h: 0.75, w: 1.4 }`, crown 5 | Pagoda layers of flat branch tiers; red leaves in winter; shore and street tree. |
| Cycad (Cycas revoluta, sotetsu) | `cycad` | palm-style, short (`PALMS`): `{ trunk: 0.25, h: 0.5, w: 0.8 }`, crown 1.6 | A stubby trunk and a stiff rosette, by gates and on tombs. Drawn with the palm code, short. |
| Pandanus (adan, screw pine) | `pandanus` | palm-style: `{ trunk: 0.5, h: 0.6, w: 1.0 }`, crown 2.5 | Stilt roots, branching trunks, tufts of long blades. Beaches and coral shores. |
| Hibiscus | `hibiscus` | shrub, crown 1.4, `#c8323c` flecked | Hedges and spills. |
| Bougainvillea | `bougainvillea` | shrub, crown 1.8, magenta `#c83c8c` | Spills over walls; at the close level, climbing over a wall top. |

Existing and reused: `fan-palm`, `coconut-palm`, `queen-palm`, `monkeypod`, `banana`, `plumeria`,
`palmetto`.

## Transport and streets

### The monorail (Naha)

The city's signature: a straddle-beam monorail, opened 2003 and extended in 2019, about 17 km with
19 stations. It runs 8–20 m above the avenues on a single concrete beam carried by T-shaped piers,
usually standing in the road's median. The cars are 2- and 3-car sets of a lead car 14.7 m long
(13.7 m middle), 2.98 m wide, 5.1 m from the bottom of the skirt to the roof, grey above and red
below with a black skirt line. A Japanese straddle-type beam is a prestressed concrete box about
0.85 m wide and 1.5 m deep in 20–22 m spans.

Engine work:
- **Rail type** `monorail` in `Rail.TYPES`: grades `['elevated']`, default level about 10 m (new
  preset), width 3.2, colour red. Like the aerial lines it passes over roads without crossings. Lots
  keep clear only of its piers, not a band of ground, so streets and lots under it build as usual.
- **Bridge style** `monorail-beam` in levels.js `Lv.autoStyle` (always for `railType === 'monorail'`):
  one 0.85 × 1.5 m concrete beam per track, two beams side by side for a double line. Piers are
  concrete T- or Y-shaped columns every 20–22 m (spaced out to about 30 m over junctions), standing
  in the median when the line follows a road (snap the pier to the road centre). Footings sit flush
  with the road.
- **Car** `TRANSIT_CARS.monorail`: `{ len: 14.7, wid: 2.98, hgt: 3.4, body: 0xa8adb2, trim: 0xc0282d, roof: 0x8d9196, doors: 2, straddle: true }`.
  `straddle` (new in `railCar`) drops the bogies and rails and instead draws a skirt down both sides
  of the beam to 1.6 m below the floor (it hides the rubber tyres), with rounded nose ends on the
  lead cars. Pack: `transit: { car: 'monorail' }`.
- **Stations:** elevated stations exist in rail.js. The monorail's needs a concrete box straddling
  the street: a platform under a curved roof on top, a concourse below it, stairs and escalators down
  to both sidewalks, and a pedestrian deck to the nearest big building on some. Built as a real
  building (`B.freeLot` + `B.resolveWith` with a type `okn-monorail-station`) so it gets walls,
  windows and a roof. Close-level version in close-structures.js.
- **Export and live link:** `railType: 'monorail'`, the beam centre line with its height, pier
  positions. WORLD_FORMAT_V1.md gets the new rail type and bridge style.
- **Better GFX:** beam joints and bearing plates on the pier caps, tapered piers, the car's window
  band, nose lights, door seams, the guide-wheel skirt, the station roof's ribs.
- Useful to Tokyo too (the Haneda line is a straddle-beam monorail); the Tokyo plan can take the
  same rail type.

### Driving on the left (shared with Tokyo)

Okinawa switched to the left in 1978 ("730"). The engine assumes the right in several places
(see What the engine already has). Proposal: a world setting `meta.driveSide: 'right' | 'left'` (named in JAPAN_FOUNDATION_PLAN.md),
not a pack setting (a map is in one country). The map offers to switch it when a Japanese pack
becomes the base pack. With `left`:
- `R.lanes` mirrors the offsets (direction 1 on the positive side), and everything that reads lanes
  follows: lane arrows (markings.js), 3D lane markings, turn lanes, lane connections, export.
- Roundabouts run clockwise (`RB.CIRCULATION` from the setting); the ring's yield markings and
  splitter islands mirror.
- One-side parking goes on the left; bus stops and highway ramps leave on the left.
- Export writes `trafficSide` from the setting (export.js:226), and `worldVersion` bumps.
- Vehicles: right-hand-drive steering on cars (vehicle designer), and the Japanese fleet (kei cars,
  boxy vans, small trucks) as vehicle designs. Okinawa adds US-plated left-hand-drive cars near the
  bases (a share of the coast pack's parked cars).
- Test: tests/kerb-sides.mjs gets a left-hand case.

### Streets (mostly shared with Tokyo)

- **Japanese road markings and signs** (shared with Tokyo): white lane lines, a solid
  yellow centre line where overtaking is banned, ladder crossings with no side bars, the
  inverted-triangle stop sign and the painted stop word.
- **Narrow lanes with no sidewalk** `jp-lane` (shared with Tokyo): 4 m, white edge lines, poles
  standing in the road edge.
- **Sand lanes** `sand-lane` (Okinawa only): see the village pack.
- **Covered arcade streets** (shared with Tokyo, shopping streets): a footpath type `arcade`, 6–8 m
  wide, with a translucent barrel or flat roof on steel frames at 7–9 m over its whole length, fixed
  to the shop fronts on both sides. Shop fronts face it (lots along it treat it as a street).
  Close-level: frames, gutters, hanging signs. Naha's arcades run off the main street to the public
  market.
- **Paver sidewalks** `sidewalks: 'pavers'` (Naha main streets, red-ochre interlocking blocks).
- **Lamps:** `jp-pole` (concrete utility pole with a lamp arm) and `jp-tall` (steel street lamp
  where cables are buried), both shared with Tokyo; `cobra` on the coast road.

## Landmarks (generic, "in the manner of"; every map, with a migration)

Built as ready-made designs in landmark-designs.js, listed in a new `MB.defaults.okinawaLandmarks`
and added to `everyMapLandmarks`:

1. **Ryukyu castle hall and gate on gusuku walls** `d-oki-castle-hall`: a two-storey main hall
   lacquered red, under hip roofs of Ryukyu tile with a curved front gable (karahafu) over the
   entrance, on a stone platform. It faces a paved courtyard inside curving coral-limestone walls,
   with a two-tier red-tile gate building on the approach. At 60% of a real compound (guide section
   5). New: the curved, battered gusuku wall as a wall design (`structure: 'gusuku-wall'`: a curve
   of `coral-stone`, tapering, with rounded corners).
2. **Stone arched castle gate** `d-oki-arch-gate`: an arched opening through a curved coral-stone
   wall with a small red-tile roof over it; true size; snaps to a footpath and faces down it, like
   the antler arch (`B.archSpot`).
3. **Seaside lighthouse on a coral headland** `d-oki-lighthouse`: a white concrete tower with a
   gallery and lantern, a small keeper's building in concrete; true size.
4. **Covered public market hall** `d-oki-market-hall`: a two-storey concrete market, stalls on the
   ground floor and eating counters above, arcade streets meeting at its doors; true size.
5. **Seaside resort Ferris wheel** `d-oki-ferris-wheel`: a big wheel on a roof deck beside a
   clock tower, for the resort mall; at 60%. New part structure `ferris-wheel` (rim, spokes,
   gondolas, A-frame legs).

Optional: a sacred grove (utaki) with a stone altar under gajumaru and Ryukyu pines, as a park
layout. It is not a building, and it is easy to place in any wooded lot.

Better GFX: close-level versions of all five (the hall's bracket sets, tile ridges, the gate's
voussoirs, the wheel's gondolas), plus the monorail, tanks and shisa.

## Textures (pattern sheet, `paintSheet`)

- `coral-stone`: irregular, rounded grey-white limestone blocks (nozura-zumi) with dark pores,
  lichen, deep joints. For gusuku walls the dressed version (aikata-zumi, fitted polygons) is a
  second variant.
- `weathered-concrete`: off-white render with vertical black streaks under sills and parapets and
  green-black mould at the base.
- `ryukyu-tile` (roof): red-orange half-round tiles alternating cover and pan, with thick white
  mortar ribs along the covers and on the ridges and hips. Palette `@ryukyu-tile`:
  `W('#b8553a:4,#c4643f:3,#a64a32:2,#9a5a48')`, mortar `#e8e4dc`.
- `hana-block`: a 4-petal or circle-in-square open pattern. Drawn as geometry with real openings at
  the close level, an alpha pattern far off.

## Menus, ids and helpers

- **Country and region:** add `const JP = 'Japan'` and `PACK_REGIONS[JP] = [..., 'Okinawa']`. The
  Tokyo plan adds its own region (Kanto or Tokyo) to the same list. Change `place()` to take the
  country: `place(region, city, ids, country = US)`.
  - `place('Okinawa', 'Naha', ['oki-naha'], JP)`
  - `place('Okinawa', 'Central Okinawa', ['oki-town', 'oki-coast'], JP)`
  - `place('Okinawa', '', ['oki-village'], JP)` (villages and islands, no one city)
  - Labels then read "Japan · Okinawa" once a second country is in the library (`packGroups`
    already does this).
- **Pack ids:** `oki-town`, `oki-naha`, `oki-village`, `oki-coast`. Colours: `#e8e0c8` (town),
  `#c04a3a` (Naha), `#b8553a` (village, tile red), `#3aa0b8` (coast).
- **Fill helpers** (checked against every `PF` const in defaults.js: none start with OK):
  `const OKT = PF('oki-town'), OKN = PF('oki-naha'), OKV = PF('oki-village'), OKC = PF('oki-coast')`.
- **Shared look helpers** (no collision with WHOUSE, SROW, WWALL, PLANT, ROW, WEST, LODGE, BROW, DROW,
  DBOX, GANG, QWALL, SHOT, OWN): `OKHOUSE` (a concrete house: `driveway` 3 as a carport apron,
  `yardTrees` [0, 1], odds `roofTank` 0.9, `shisa` 0.5), `OKWALL` (a shop street: `streetWall`,
  `flush`, setbacks 0 / 0 / 4, shutters rolling), `OKTILE` (a red-tile house: hip, `ryukyu-tile`,
  `deepEaves`, porch `amahaji`, odds `shisa` 0.9, `hinpun` 0.7).
- **Type prefixes:** `okt-`, `okn-`, `okv-`, `okc-` (none in use). Japan-wide generic types use
  `jp-` (`jp-konbini`, `jp-pachinko`, `jp-coin-parking`, `jp-parking-tower`). Agree the prefix with
  the Tokyo plan.
- **Defaults list:** `MB.defaults.okinawaPacks = ['oki-town', 'oki-naha', 'oki-village', 'oki-coast']`.
- **Auto-zone presets** (id, name):
  - `okt-res-low` "Okinawa Concrete Towns · residential · low (flat-roof concrete houses)"
  - `okt-res-medium` "Okinawa Concrete Towns · residential · medium (owner-over-rental blocks)"
  - `okn-com-medium` "Naha City & Arcades · commercial · medium (main-street shop blocks)"
  - `okn-com-low` "Naha City & Arcades · commercial · low (arcade shops)"
  - `okn-res-high` "Naha City & Arcades · residential · high (apartment slabs)"
  - `okv-res-low` "Ryukyu Villages · residential · low (red-tile houses in coral walls)"
  - `okv-ind-high` "Ryukyu Villages · industrial · high (sugar mill)"
  - `okc-res-estate` "Okinawa Base Towns & Resort Coast · residential · estate (foreign houses)"
  - `okc-com-low` "Okinawa Base Towns & Resort Coast · commercial · low (A-sign bars)"
  - `okc-com-high` "Okinawa Base Towns & Resort Coast · commercial · high (resort hotels)"
- **New trades** (sign colours and shop interiors): `soba`, `izakaya`, `bar`, `livehouse`, `diner`,
  `clothes`, `market`, `tattoo`, `surplus`, `dive`.

## Order

0. **Shared Japan base**: built once, before Tokyo; see JAPAN_FOUNDATION_PLAN.md, whose settled
   names win over this plan's (`meta.driveSide`, not `trafficSide`; `sliding-sash`). It covers left-hand
   traffic; `jp-pole` and `jp-tall` lamps; vending machines; `sliding` windows; `shutters: 'rolling'`;
   `jp-lane`; Japanese markings and signs; the `Japan` country in the menus; `jp-konbini` and
   `jp-pachinko`. Whichever plan builds first does this phase.
1. **Okinawa Concrete Towns** (data + `roof-tank`, `shisa`, `hana-block`, `roof-terrace`,
   `rebar-stubs`, `outside-stair`, `weathered-concrete`, `ryukyu-tile`, `jalousie`, fences
   `hana-block-wall` and `hedge-hibiscus`, trees deigo, tropical almond, gajumaru, Ryukyu pine,
   cycad, shrubs hibiscus and bougainvillea, ishiganto). Save version + migration, test, shots.
2. **Naha City & Arcades** (data + `sidewalkCanopy`, `sunScreen`, blade signs and billboards if not
   done in phase 0, paver sidewalks, `coral-stone` and `coral-wall` for Shuri, `hinpun`, `amahaji`).
3. **The monorail** (rail type, `monorail-beam`, `TRANSIT_CARS.monorail` with `straddle`, stations
   as buildings, export) and the **arcade streets**.
4. **Ryukyu Villages** (data + `kitchenHouse`, `windbreak`, fukugi, pandanus, `sand-lane`,
   `coral-sand` ground, `canefield`, `climbing-kiln`, the tomb layout).
5. **Base Towns & Resort Coast** (data + `neon` signs, `base-fence`, `storage-tank`, US-plated cars).
6. **Landmarks** (castle hall, arched gate, lighthouse, market hall, Ferris wheel) with
   `okinawaLandmarks` and a migration.
7. **Better GFX pass**: close versions of the tanks, shisa, hana-block, monorail, stations, the
   five landmarks, the new trees (gajumaru roots, pandanus stilts), close shots of each.

Each phase: data, engine, migration (`addPacks(w, okinawaPacks)` pattern in doc.js), test
(tests/okinawa-packs.mjs: every zone builds from the pack's own or recycled types, two or more
each; `CAPS = { 'oki-town': [45, 14], 'oki-naha': [106, 30], 'oki-village': [13.5, 4], 'oki-coast': [42, 13] }`
plus the Shuri sub-cap of 10 m; tanks on most flat roofs in the town pack; red-tile roofs with
shisa in the village pack; the monorail's cars straddle the beam; traffic on the left when set), a
row in tests/README.md, screenshots, `?v=` bump, suite, push. Save versions follow whatever is
current when building (64 today; the Tokyo work will also take numbers).

## Not in this plan

- The bases themselves (runways, hangars, on-base housing): not generic enough, and sensitive. The
  `base-fence` lets the user mark their edge.
- Outer-island ferries and the high bridges between islands (the bridge system could do them later).
- Japan's slant-plane height envelopes (road and north slant planes stepping the tops of buildings).
  They shape Tokyo more than Okinawa, so the Tokyo plan should decide on them; Okinawa can use them
  if they are built.
- Eisa festival props, the giant rope tug, and festival lanterns: possible later extras.

## Sources

- Naha City scenic standards, Shuri Kinjo district (10 m height, 7 m eaves):
  https://www.city.naha.okinawa.jp/kurasitetuduki/collabo/tosi/dezain/keikangyousei.files/kinjocho.pdf
- Naha City landscape plan and guidelines (15 m where zoning sets no height; Shuri historic area):
  https://www.city.naha.okinawa.jp/kurasitetuduki/collabo/tosi/dezain/keikangyousei.files/keikankeikaku.pdf ,
  https://www.city.naha.okinawa.jp/kurasitetuduki/collabo/tosi/dezain/keikangyousei.files/keikangaidorain16.pdf
- Naha City master plan, Shuri area:
  https://www.city.naha.okinawa.jp/kurasitetuduki/collabo/tosi/tosiplan/masterplan.files/s09_4syou_syuri.pdf
- Shuri Ishimine district plan (15 m / 17 m along roads):
  https://www.city.naha.okinawa.jp/kurasitetuduki/life/kentiku/todokede/tikukeikaku.files/isiminehokusyou.pdf
- Urasoe height district (18 m): https://www.city.urasoe.lg.jp/doc/60dabd01fd0cbe0821fa0e07/file_contents/20240531110211873.pdf
- Naha airport height restriction surfaces (MLIT Osaka Civil Aviation Bureau):
  https://www.cab.mlit.go.jp/wcab/file/20210101naha.pdf ;
  Okinawa Prefecture on airport surfaces (horizontal surface 45 m):
  https://www.pref.okinawa.jp/machizukuri/kowankuko/1012617/1023606/1012625.html
- Tallest buildings in Naha: https://www.skyscrapercenter.com/city/naha ,
  https://en.wikipedia.org/wiki/List_of_tallest_buildings_by_Japanese_prefecture
- Coastal park heights (10 m / 13 m, 40 m resort accommodation, Onna):
  https://ryukyushimpo.jp/news/entry-1035330.html
- Taketomi preservation district (Agency for Cultural Affairs; 38.3 ha, 1987):
  https://www.bunka.go.jp/seisaku/bunkazai/shokai/hozonchiku/pdf/94428201_129.pdf ;
  preservation plan: https://sitereports.nabunken.go.jp/138253 ;
  compound size and walls: https://tabi-mag.jp/on0099/
- Bise fukugi windbreaks (Okinawa Prefecture): https://www.pref.okinawa.jp/_res/projects/default_project/_page_/001/010/959/no72.pdf ,
  https://tabi-mag.jp/on0148/
- Ryukyuan architecture (red tile from 1889, hinpun, stone walls, shisa):
  https://en.wikipedia.org/wiki/Ryukyuan_architecture
- Postwar shift to concrete and typhoons: https://adaptation-platform.nies.go.jp/en/db/measures/report_109.html ,
  https://u-ryukyu.repo.nii.ac.jp/record/2017856/files/[193-207].pdf
- Water tanks on 80% of homes (2000): https://japantimes.co.jp/news/2000/07/21/national/once-needed-water-tanks-now-a-concern
- Hana-block history (Isobe, Ritsumeikan): https://www.ritsumei.ac.jp/acd/cg/lt/rb/643/643PDF/isobe.pdf ,
  https://ryukyushimpo.jp/column/prentry-238862.html
- Foreign houses (Agency for Cultural Affairs; about 12,000 built by 1970):
  https://www.bunka.go.jp/kindai/kenzoubutsu/research/okinawa/004/index.html ;
  University of the Ryukyus study of foreign houses: https://u-ryukyu.repo.nii.ac.jp/record/2009108/files/第3章3-1～3-3.pdf
- A-sign licences (1953): https://www.peace-museum.okinawa.jp/yogawari/us/?p=263 ;
  Koza gate street: https://en.kozaweb.jp/featurePages/show/41
- Turtleback tombs and ishiganto: https://pedia.3rd-in.co.jp/wiki/%E4%BA%80%E7%94%B2%E5%A2%93 ,
  https://obirin.repo.nii.ac.jp/record/2000153/files/24362689_04_217-232.pdf
- Monorail: https://en.wikipedia.org/wiki/Okinawa_Urban_Monorail ;
  car dimensions and livery: https://ja.wikipedia.org/wiki/沖縄都市モノレール1000形電車 ;
  Japanese straddle-type PC track beam (0.85 × 1.5 m, 22 m): https://www.pref.osaka.lg.jp/o130090/toshikotsu/monorail/track.html ;
  route height: https://www.monorails.org/tMspages/Naha.html
- Sugarcane (more than half of Japan's area; 13,484 ha harvested 2024/25):
  https://www.maff.go.jp/j/kanbo/tiho/15sonota/2026PDF/todouhuken_gaiyou2026-47.pdf ,
  https://www.pref.okinawa.jp/_res/projects/default_project/_page_/001/036/513/01_seisanjisseki2.pdf
- Japan's use zones and absolute height in low-rise residential zones (MLIT):
  https://www.mlit.go.jp/crd/city/plan/03_mati/04/index.htm
