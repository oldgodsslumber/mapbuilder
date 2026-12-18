# Rural Japan regional packs — plan

Rural Japan is the third Japanese series after Tokyo and Okinawa, and nothing built so far
covers it. The Tokyo packs are a dense city of tiny lots. The Okinawa packs are typhoon concrete
and red tile. The American Rural Farmland pack has the wrong everything: barns, grain elevators,
clapboard, 60 × 90 m farmsteads. Rural Japan is a valley floor of **rice paddies** in small
rectangles with low earth levees. Farmhouses stand in clusters at the foot of hills planted in dark
**sugi cedar**, under big hip-and-gable roofs (tile, thatch, or thatch now covered in red or blue
tin). Each farmhouse keeps a white plastered **kura** storehouse and a shed for the kei truck. The
old towns keep their Edo and Meiji street fronts: latticed wooden machiya on deep, narrow plots,
black-plastered fireproof kura shops, samurai houses behind board fences, and a castle keep on a
stone base. Hot-spring towns stack wooden ryokan of three or four storeys along a river, with
concrete hotel slabs above them. Fishing ports have boathouses at the waterline, a fish market
shed and breakwaters armoured with tetrapods. Snow country (about half of Japan's land) builds for
2–3 m of snow: steep thatch (gassho) in the mountain villages, snow arcades (gangi) along the town
shop streets, houses raised on a concrete storey, Hokkaido's flat "no-fall" metal roofs, snow sheds
over the roads and red-and-white arrow poles along them. All of it uses the Japan foundation
(left-hand traffic, concrete poles, jp lanes, kawara, irimoya, konbini, koban), and the traffic
drives on the **left**.

Status: Plan written 2026-12-16; approved by the user 2026-12-16 with these decisions: **six
packs** (the regional roadside town is its own pack, `rj-roadside`); Onsen Towns stays its own
pack; all six filed under Japan > Nationwide; terraced paddies built now (phase 1b); Japanese FRP
fishing boats drawn inline (phase 4); snow banks a pack option, default off. Built 2026-12-17 (phases 1-8, see
each phase's As built). Written after the
Tokyo packs (built) and the Okinawa packs (built through phase 7, save version 80). It replaces
the six-pack sketch in TOKYO_PACKS_PLAN.md "Next: rural Japan", which had no research behind it.
Generic throughout: no real buildings, no businesses. Places are named only as research
references. Items marked **(unverified)** rest on general knowledge or secondary sources I could
not confirm against a primary source; check them before the tests hard-code them.

## Six packs, and why

The guide asks for one pack per distinct look, and each pack has to fill all 13 zones with its own
honest types. Rural Japan is not one region but a kind of place found all over the country, like
the American "Nationwide" Rural Farmland pack, so it can carry more packs than a single city. The
user chose six: the five looks below plus the regional roadside town as a pack of its own. The
shared `jp-roadside-*` types are still built (every rural pack recycles them), and the roadside
pack is the one that fills whole zones with them:

| Pack | id | Fill helper | Type prefix | The look | Pairs with |
|---|---|---|---|---|---|
| Satoyama Farm Villages | `rj-satoyama` | `RJS` | `rjs-` | Rice valley: paddies on the farm path, farmhouses (minka) under big irimoya roofs of tile, thatch or tin over thatch, kura storehouses, sugi on the hills, bamboo groves, persimmons, a shrine up stone steps, the farm co-op, the rice silo, the bypass at the valley mouth. **The default rural pack.** | all four others |
| Castle & Post Towns | `rj-oldtown` | `RJO` | `rjo-` | Latticed machiya wall to wall on deep narrow plots, black kura-zukuri shops, the post-town street with its overhanging upper floors and water channel, the samurai quarter behind black board fences and weeping cherries, the castle keep on its stone base and moat, the modern castle-town city round it | Satoyama, Onsen |
| Onsen Towns | `rj-onsen` | `RJH` | `rjh-` | A river in a narrow valley; wooden ryokan of 3–4 storeys with balconies over the water; concrete ryokan slabs of 6–12 storeys behind; public bathhouses, a hot-water field with steam, foot baths, souvenir streets, willows and gas lamps, a ropeway | Satoyama, Old Town, Snow Country |
| Fishing Port Towns | `rj-port` | `RJP` | `rjp-` | Two-storey wooden houses packed on a strip of shore under a steep hill; boathouses (funaya) with the boat inside at the waterline; net sheds, the fish market shed, ice plant and cold store; tetrapod breakwaters; black pine windbreaks; a lighthouse | Satoyama, Onsen |
| Snow Country | `rj-snow` | `RJY` | `rjy-` | Steep metal roofs and snow stops; houses on a raised concrete storey; gangi snow arcades along the shop street; gassho thatch houses in the mountain villages; Hokkaido flat and butterfly "no-fall" roofs; ski-resort condo towers; snow sheds, arrow poles and snow-melt pipes on the roads | Satoyama, Onsen |
| Regional Roadside Town | `rj-roadside` | `RJR` | `rjr-` | The bypass a few kilometres from the old centre: pachinko halls, family restaurants, home centres, drug stores and supermarkets on big car parks, car dealers, konbini, the michi-no-eki; behind it rows of two-storey siding houses with carports, small prefectural housing blocks, a rice-field edge, the logistics sheds and the town's industrial park | all five others |

Why these six:
- **Old castle towns and post towns merge** (as the sketch already had them). Both are Edo-period
  street fronts of machiya and kura on deep narrow plots. The post town is one long street, the
  castle town a grid. One pack carries both: the post-town street as its commercial low zone, the
  castle town's merchant quarter as commercial medium, the samurai quarter as residential estate.
- **The regional roadside town is its own pack** (the user's choice). Its look is the bypass:
  pachinko, family restaurants, home centres, car dealers, konbini with big car parks, a drug
  store, a supermarket. Many of those types already exist (`jp-konbini`, `tke-pachinko`,
  `tkr-famires`, `tkb-home-center`, `okt-car-dealer`, `okt-shopping-center`). The shared
  `jp-roadside-*` types (below) are recycled with `also()` into the commercial, office and
  industrial zones of every rural pack, because every real rural town has its bypass. The
  `rj-roadside` pack fills its commercial zones with them, and adds its own `rjr-` types for what
  the others lack: the siding-house rows with carports and a kei car (residential low and
  medium), the small three- and four-storey prefectural blocks (residential high), the town
  industrial park's sheds and logistics depots, the agricultural machinery dealer, the
  self-storage containers, the batting centre and the bowling-and-karaoke box.
- **Onsen stays its own pack** (the user's choice), though it is the thinnest. Hot-spring towns fill commerce and
  housing honestly; their offices and industry are small (the town office, bottling, the hotel
  laundry, a timber yard). The alternative is to fold the ryokan into Old Town as a commercial
  high type and the steam field into a landmark. That loses the tall concrete ryokan slabs in a
  valley, which is a look of its own.
- **Gassho villages go into Snow Country**, not Satoyama. They are the snow-country farmhouse (the
  steepest roof, for the deepest snow). Snow Country's estate and low zones carry them in the
  mountain-village variant; its town zones carry the gangi street and raised houses.
- **Hokkaido** is the snow pack's other variant (flat no-fall roofs, larch windbreaks, wide
  straight roads, Western-style farm buildings). It is not a pack of its own yet: its town fabric
  is close enough to the snow pack's, and its farms are large-field dairy and wheat that the
  American farm layout already draws well. A later Hokkaido pack could split out.

## What the engine already has (checked)

Checked in js/defaults.js, js/view3d.js, js/treegen.js, js/features.js, js/fences.js,
js/parks.js, js/buildings.js, js/furniture.js, js/zones.js, js/rail.js, js/landmark-designs.js.

- **Wall materials** (`vocab.wallMaterials`): the Japanese set from the foundation and Tokyo:
  `jp-plaster-timber` (white plaster between dark posts over a cedar-board skirt),
  `jp-cedar-board` (dark cedar weatherboard, oiled brown or charred), `tile-cladding`,
  `alc-panel`, `copper-front`, `weathered-concrete`, `coral-stone`; and from the American packs
  `stucco` (mortar), `fiber-cement` (ceramic siding), `corrugated-metal` (tin sheds), `concrete`,
  `metal-panel`, `glass`, `stone`, `fieldstone`, `wood-siding`, `board-and-batten`, `brick`.
  **Missing:** black plaster (kuro-shikkui) for kura-zukuri, the namako wall (square tiles set in
  raised white plaster joints on kura skirts), clay-and-straw earth wall (tsuchikabe) for barns.
- **Roof types**: `gable`, `hip`, `irimoya` (built in J0: hip to half the rise, set-in gables),
  `flat`, `parapet`, `shed`, `butterfly` (Hokkaido's inward-draining roof is close to it),
  `pyramid`, `cross-gable`, `mansard`, `gambrel`, `saltbox`, `jerkinhead`. **Roof materials**:
  `kawara` (with `@ibushi` silver-grey and `@glazed-kawara` palettes), `ryukyu-tile`,
  `standing-seam-metal` (with `@galvalume`), `slate`, `clay-tile`, `wood-shake`, `membrane`.
  **Missing:** thatch (kayabuki) of any kind; a per-type roof pitch (view3d `roofPitch` is fixed:
  1 for buildings, 0.38 for industrial sheds, and `roofCap` flattens wide house roofs, so a gassho
  roof at near 60° cannot be drawn today).
- **Window styles**: `sliding-sash`, `jp-lattice` (koshi), `jp-shoji`, `jalousie`, `storefront`,
  `small-punched`, `picture`, `ribbon`, `industrial-grid`. A house with `jp-lattice` or `jp-shoji`
  gets a sliding lattice door and small tiled hisashi pent roofs (view3d `jpTradF`). **Missing:**
  mushiko-mado (plastered slatted windows in a low upper storey), the kura's small iron-shuttered
  window.
- **Type flags that carry over:** `streetWall`, `flush`, `rowHouse`, `deepEaves`, `stoneBase`,
  `foundation`, `court`, `wings`, `grand`, `minLot`/`bigLot`, `roadside`, `waterfront`, `coast`,
  `inland`, `slant`, `carportUnder`, `frontPad`, `kura` (a white storehouse in the back yard,
  view3d yard prop `kura`), `kitchenHouse` (Okinawa: a second small building beside the house),
  `jpGarden` (`'traditional'` gives the engawa, stepping stones, lantern and basin), `frontFence`,
  `trimColors`, `sunScreen`, `shutters: 'rolling'`, `sidewalkCanopy` (Naha's concrete slab over
  the pavement), `podium`, `stepBack`. Odds: `jpBalconies`, `laundry`, `wallAc`,
  `outsideGallery`, `vending`, `bikeRack`, `noren`, `chochin`, `rojiPots`, `dryingDeck`,
  `smokestack` (on any character), `floorSigns`, `tateKanban`, `bigFascia`, `roofSign`,
  `roofTank`, `roofTerrace`, `outsideStair`, `amahaji`, `hinpun`, `neon`, `pool`,
  `storageTanks`, `truckRamp`, `frontOverhang`, `balconies`, `chimney`.
- **Pack keys:** `garden: 'japanese'`, `poles: 'jp-concrete'`, `trucks: 'jp' | 'jp-port'`,
  `shopLamps: 'suzuran'`, `sidewalks: 'pavers'`, `windbreak: {species, share, spacing}` (Okinawa
  phase 4: a row of trees inside the side and back lot lines; exactly the Tohoku igune and the
  Tonami kainyo house forests, with sugi), `ground` (`grass`, `desert`, `dry` ramps in view3d
  `GROUND_RAMPS`), `garages: 0`, `transit` with the commuter keys (`commuter`, `tracks`, `gauge`,
  `sleepers`, `overhead`, `lineFence`, `crossing: 'jp'`, `platform`, `station`).
- **Characters:** `shop`, `restaurant`, `hotel`, `office`, `warehouse`, `workshop`, `factory`,
  `bigbox`, `plaza`, `mall`, `walkup`, `apartments`, `bank`, `fishhouse` (Coastal NE fish pier),
  `carlot`, and the farms `B.FARMS` = orchard, pumpkins, treefarm, berries, nursery, haybarn,
  ranch, duderanch, canefield. A farm is an industrial-low zone whose pack has `inland` types: the
  inland run becomes farms 120–200 m wide and up to 180 m deep (zones.js `FARM_WIDTH`,
  `FARM_DEPTH`), the farmstead to one side, crops in fields (furniture.js `CROPS`, `farmyard`).
  **Missing:** rice. No paddy crop, no levees, no flooded field, no terraces.
- **Recyclable Japanese types** (all in defaults.js): `jp-konbini`, `jp-koban`,
  `jp-station-small` (placed by the railway, no fills), `tkr-wooden-house`, `tkr-showa-house`,
  `tkr-house`, `tkr-apato`, `tkr-danchi`, `tkr-famires`, `tkr-clinic`, `tkr-builders-yard`,
  `tkr-garage`, `tks-sento` (bathhouse with a chimney), `tks-temple-house`, `tks-merchant-house`
  (with its kura), `tks-izakaya`, `tks-machi-koba`, `tks-factory-shed`, `tke-pachinko`,
  `tke-business-hotel`, `tkb-home-center`, `tkb-fisher-house`, `tkb-shipyard`, `tkb-market`,
  `tkb-warehouse`, `tkb-sawtooth`, `okt-car-dealer`, `okt-shopping-center`, `okt-auto-shop`,
  `okv-cane-yard`, `okv-feed-plant`. `jp-shrine-small`, `jp-temple` and `jp-school` were named in
  the foundation plan but **never built**: this plan builds them.
- **Trees** (treegen.js `Tr.SPECIES`): Japanese already in: `zelkova`, `ginkgo`,
  `yoshino-cherry`, `camphor`, `japanese-black-pine`, `japanese-maple`, `trident-maple`,
  `hanamizuki`. Usable stand-ins: `cedar` (generic), `birch` (for Hokkaido white birch),
  `willow` (**a shrub only**, crown 2.2), `douglas-fir`, `maple`, `oak`. Shrubs: `rhododendron`
  (clipped azalea), `hydrangea`, `boxwood`, `fern`. **Missing:** sugi, hinoki, bamboo, persimmon,
  weeping cherry, weeping willow as a tree, Japanese red pine, konara oak, Japanese larch, Sakhalin
  fir, tea bushes.
- **Fences** (fences.js): `block-wall`, `block-wall-low`, `temple-wall` (tile-capped mud wall),
  `bamboo-fence`, `hedge-ikegaki` (holly), `aluminium-fence`, `stone-wall` (0.9 m dry stone),
  `hedge-tall`, `hedge-wild`, `chain-link`, `privacy` (board fence), `floodwall`,
  `concrete-barrier`. **Missing:** the black board fence (kuroita-bei) of samurai quarters, a
  stone-terrace retaining wall (ishigaki) for village terraces, snow fences.
- **Part structures** (`B.STRUCTURES`): `torii`, `temple-gate`, `ishigaki` (battered dressed-stone
  castle wall), `lighthouse`, `lattice-tower`, `water-tower`, `lookout`, `shelter`,
  `ferris-wheel`, `arch-gate`, `gusuku-wall`. **Landmarks:** `d-tky-castle-moat` (a 12 m
  ishigaki corner with a two-storey yagura turret), `d-tky-forest-shrine`, `d-tky-temple-gate`
  (with a five-storey pagoda), `d-oki-lighthouse`, `d-rfl-grain-elevator`. A castle keep can be
  stacked from irimoya sections on an ishigaki base, as the turret is.
- **Rail:** commuter, subway, light-rail, freight, gondola, aerial-tram, monorail. `TRANSIT_CARS`
  has `jp-commuter`, `jp-private`, `toden`, `tokyo-metro`, `agt`, `monorail`, and a diesel at the
  head of farm country's `hopper` grain train. **Missing:** a diesel railcar (kiha) for a
  non-electrified single-track line, and a passing loop at stations.
- **Boats:** only the four inline yard-prop styles (`power`, `sail`, `skiff`, `wrap`) and the
  fish pier (`cne-fish-pier`, character `fishhouse`). BOATS_PLAN.md is **on hold**. No Japanese
  fishing boat.
- **Vehicles:** `kei-wagon` and `Ve.PARKED_JP`. **The kei truck is still to come** (the
  foundation said so); rural Japan is where it matters most.
- **Parks:** `Pk.LAYOUTS` common, garden, cemetery, fieldhouse, tombs. No shrine grove, no
  Japanese graveyard.
- **Surfaces:** `gravel`, `dirt`, `concrete`, `cobble`, `mud`, `sand` patterns (surfaces.js).
- **Menus:** `PACK_REGIONS.Japan` = Hokkaido … Okinawa (nine regions). No "Nationwide" entry for
  Japan yet.
- **Save version** is 80 (doc.js `VERSION`).

## Heights (checked where marked)

Rural Japan is mostly **outside the use zones**. A town has use zones round its centre; the
farmland round it is an urbanization control area (shigaika chōsei kuiki, where building is held
back) or an unzoned "white" area. In an area with no use zone, the prefecture or city sets the
coverage, floor-area ratio and slant planes itself: for example Hamamatsu FAR 200%, BCR 60%, road
slant 1.5, adjacent slant 2.5; Fukuoka Prefecture's control areas FAR 80–200%, BCR 50–60%;
Yokohama's control areas BCR 50%, FAR 80%, road slant 1.25, adjacent 20 m + 1.25. There is **no
absolute height cap** in most of them; what keeps a village low is the FAR on a narrow road and
the fact that farm households build two storeys. Where a town does zone its housing, the Category
I/II low-rise exclusive zones and the 2018 rural residential zone (den'en jūkyo) have the absolute
**10 m or 12 m** cap (Building Standards Act art. 55). Preservation districts (the Agency for
Cultural Affairs' Important Preservation Districts for Groups of Traditional Buildings: about 130
districts by 2024, by type 29 merchant quarters, 15 mountain villages, 14 samurai quarters, 14
port quarters, 11 post towns, 5 farming villages, 4 castle towns, 3 fishing villages, 1 hot-spring
town) set their own height and form standards in each district's preservation plan, typically
keeping new building to the two storeys and eave line of the old houses **(unverified as a
general figure; checked per district only for the facts quoted below)**. National parks, where
many onsen and coasts lie, cap heights in their special zones (13 m is the common standard in the
class II/III special zones) **(unverified)**.

Snow changes the section, not the cap. Niigata's special standard for raised-floor houses in its
special heavy-snow areas lets the space under the floor stand **up to 1.8 m** (more where the
design snow depth demands) without counting as floor area, and **under 1.5 m** without counting as
a storey; the main structure under it should be reinforced concrete or steel (checked, Niigata
Prefecture). Heavy-snow areas cover **50.8% of Japan's land** in 532 municipalities; special
heavy-snow areas 19.8% in 201 (MLIT, April 2024; all of Hokkaido is a heavy-snow area).

| Pack | Rule | Cap used (test `CAPS`) | Typical storeys |
|---|---|---|---|
| Satoyama Farm Villages | Control / unzoned areas: no absolute cap; FAR and slant only. Village houses 1–2 storeys; the tall ends are the rice silo (country elevator) and the town hall. | **26 m / 5 storeys**; the silo is the one tall structure (75% of a real one, which is about 30–35 m **(unverified)**) | farmhouses 1 (+ the roof) or 2; co-op 2; school 2–3 (jp-school at 60%); town office 3–5 |
| Castle & Post Towns | Preservation-district types under their district's standard: 2 storeys, ridge about **10 m** (sub-cap for `rjo-` historic types). The castle-town city round them is ordinarily zoned, with landscape height limits near the castle **(unverified)**; business hotels and mansions of 8–14 storeys stand by the station. | **45 m / 14 storeys**, sub-cap **10.5 m / 2 storeys** for machiya, kura and samurai types | machiya 2 (a low upper floor); kura shops 2; samurai houses 1; city mansions 8–14; hotels 8–12 |
| Onsen Towns | Old wooden ryokan rebuilt 1920s–30s at 3–4 storeys (Ginzan: 3–4, some called 4–5 "layers"; Kinosaki: wooden three-storey ryokan on small plots, rebuilt after 1925). Concrete ryokan of the 1960s–80s boom stand 6–12 storeys in the big spa towns **(unverified)**. Many onsen sit in or next to national parks (13 m special zones). | **40 m / 12 storeys** (concrete ryokan on `minLot` only); sub-cap **15 m / 4 storeys** for wooden ryokan | wooden ryokan 3–4; souvenir shops 2; staff dorms 3; concrete ryokan 6–12 |
| Fishing Port Towns | Fishing villages unzoned or quasi-industrial at the port; houses 2 storeys on a cramped shore; funaya 2 storeys (Ine: rebuilt as two-storey tiled boathouses 1880–1950). Cold stores and ice plants are the tall ends. | **30 m / 9 storeys** | houses 2; funaya 2; fish market 1 tall floor; cold store 4–5 tall floors; harbour-town mansions 6–9 |
| Snow Country | Raised-floor houses: a concrete base up to 1.8 m plus two floors (reads as three). Gangi shop streets 2–3 storeys. Gassho houses: one storey of walls under a near-60° roof holding 2–3 attic levels (4 in large houses). Ski-resort condominium towers of the late-1980s boom stand 15–20 storeys in the resort towns **(unverified)**. | **62 m / 20 storeys** (resort condos only, `minLot`), houses and shops **13 m / 3 storeys** | houses 2 on a raised base; gangi rows 2–3; gassho 1 + 2–3 attic levels; ski lodges 3–4; resort condos 12–20 |

Floor heights: wooden houses and machiya 2.9 m (a machiya's upper floor low, 2.2–2.4 m:
`type.lowUpper`, below); the minka's single storey 3.2–3.6 m under a tall roof; kura 3.0 m per
floor; wooden ryokan 3.0 m; concrete ryokan 3.1 m; shops 3.4–3.8 m; town offices 3.6–3.9 m; fish
market 7–8 m; cold store 5.5 m; rice silo bins 25–30 m in one piece.

## Lots (real sizes; ordinary buildings true size, fewer of them)

Rural lots are larger than city ones. A farm household's house plot (yashiki) holds the house, a
kura, a barn or machine shed, a work yard and a vegetable patch: about 600–1,500 m², 25–40 m
on a side **(unverified range; typical published figures for village homesteads)**. A machiya plot
is the "eel's bed" (unagi no nedoko): a frontage of 2–3 ken (3.6–5.4 m) and a depth of 20–40 m,
because frontage was taxed **(general architectural-history figure; unverified per town)**. A
samurai house stood on a walled plot of several hundred to over a thousand m². Ryokan plots in an
onsen gorge are small and deep (Kinosaki's wooden three-storey ryokan rose because the plots were
small: checked). Paddies after land consolidation are standard plots of **30 a or more** (often laid
out about 30 × 100 m), with large plots of 1 ha and over now about 6% of paddy (checked, MAFF);
terraced paddies are smaller and follow the contours.

| Zone | `rj-satoyama` | `rj-oldtown` | `rj-onsen` | `rj-port` | `rj-snow` | `rj-roadside` |
|---|---|---|---|---|---|---|
| residential estate | 34 × 36 (farmhouse compound) | 28 × 36 (samurai house) | 24 × 30 | 18 × 22 (net owner's house) | 32 × 36 (gassho or old farmhouse) | 22 × 28 (newer two-storey on a big plot) |
| residential low | 22 × 26 (newer farmhouse) | 9 × 24 (machiya-plot house) | 12 × 18 | 8 × 13 (shore house) | 16 × 24 (raised house, room for snow) | 12 × 18 (siding house, carport) |
| residential medium | 16 × 22 | 12 × 20 | 14 × 20 | 10 × 15 | 16 × 24 | 11 × 16 |
| residential high | 24 × 30 | 24 × 30 | 22 × 28 | 20 × 26 | 26 × 32 | 24 × 34 (prefectural block) |
| commercial low | 14 × 20 | 5.4 × 26 (machiya shop) | 6 × 18 (souvenir shop) | 8 × 16 | 6 × 24 (gangi shop) | 26 × 34 (konbini, car park) |
| commercial medium | 16 × 24 | 7.2 × 28 (kura shop) | 10 × 22 (wooden ryokan) | 10 × 18 | 9 × 26 | 44 × 54 (drug store, family restaurant) |
| commercial high | 44 × 54 (roadside) | 34 × 40 | 36 × 44 (concrete ryokan) | 36 × 44 | 40 × 50 | 60 × 80 (home centre, pachinko) |
| office low | 14 × 20 | 9 × 22 | 12 × 20 | 12 × 18 | 14 × 22 | 14 × 20 |
| office medium | 22 × 28 | 18 × 26 | 18 × 24 | 18 × 24 | 20 × 28 | 22 × 30 |
| office high | 34 × 40 | 30 × 38 | 30 × 36 | 30 × 36 | 32 × 40 | 34 × 40 |
| industrial low | farm path (paddy farms) | 16 × 26 | 16 × 24 | 14 × 20 (net shed) | farm path (snow-country farms) | 30 × 40 (machinery dealer, storage) |
| industrial medium | 28 × 36 | 26 × 34 | 24 × 32 | 24 × 32 (on the quay) | 28 × 36 | 40 × 54 (logistics shed) |
| industrial high | 48 × 60 | 40 × 50 | 36 × 46 | 40 × 54 | 44 × 56 | 60 × 80 (industrial park) |

Big single buildings go to 50–75% (guide section 5): the rice silo at 75%, the castle compound at
60% (the keep itself at 70%), schools (`jp-school`) at 60%, the roadside shopping centre at 60%,
concrete ryokan at 75% of a real wing, the ski-resort condo towers at 75%, the fish market shed at
70%, the cold store at 70%. Their `minLot` keeps them on big lots and uncommon. Small landmarks
(the fire lookout, a village shrine, the bathhouse, the hot-water field, the lighthouse, a
boathouse) stay at true size.

---

## 1. Satoyama Farm Villages (`rj-satoyama`, first)

The ordinary rural Japan of the plains and valleys: Miyama's thatched hamlet in Kyoto Prefecture,
the Tonami plain's scattered farmhouses each in its ring of sugi (the kainyo), the Sendai plain's
igune house forests, terraced valleys in Shikoku and Kyushu. A valley floor of paddies; hamlets
along the foot of the hills; sugi and hinoki plantations climbing behind; a bamboo grove at the
edge of each hamlet; a persimmon by every house; the shrine up its stone steps in a grove of old
cedars; a fire lookout with a bell. The farmhouses are big: one storey of plaster and dark timber
under a tall irimoya or hip roof, once thatch, now mostly kawara, or the old thatch kept and
sheathed in tin painted red, blue or green (a very common rural sight). Postwar, the farm
households rebuilt in two storeys with big kawara irimoya roofs, and since 1990 in siding with
metal roofs. Farmland keeps the kei truck, the small tractor, a rice-drying shed and a
greenhouse tunnel. At the valley mouth runs the bypass (the shared roadside types).

**Look**
- **Walls:** `jp-plaster-timber` on old farmhouses and kura, `jp-cedar-board` on barns and
  skirts, `fiber-cement` siding on post-1990 houses, `stucco` on 1960s–80s houses,
  `corrugated-metal` on sheds. `wallMaterials: W('jp-plaster-timber:4,jp-cedar-board:3,fiber-cement:4,stucco:2,corrugated-metal:2')`,
  `wallColors: W('@jp-siding:4,@mortar:2,#ece6d8:3')`.
- **Roofs:** irimoya 5, hip 2, gable 2, shed (sheds) 1. Materials: `kawara` 6 (`@ibushi` 4,
  `@glazed-kawara` 2: glazed tiles are common on newer farmhouses, often brown or blue-black),
  new `kayabuki` thatch 1, `standing-seam-metal` 3 (`@galvalume` plus the tin-over-thatch
  colours below). `roofColors: W('@ibushi:4,@glazed-kawara:3,#8a3a2e:1,#2f4f6f:1,#3f5a48:1,@galvalume:2')`
  (the red, blue and green are the painted tin over old thatch).
- **Windows:** `sliding-sash` 5, `jp-shoji` 2, `jp-lattice` 2, `picture` 1.
- **Trim:** dark wood `#3a2e24`, aluminium grey `#9aa0a4`, bronze `#5a4a3a`. Never white.
- **Fronts and yards:** no front wall on most farmhouses: an open earth or gravel work yard
  (where rice was once dried) before the house, a holly or podocarpus hedge on the road side, a
  stone wall where the plot is terraced. A kura and a machine shed round the yard. A vegetable
  patch at the side. `garden: 'japanese'`, `frontFence: { share: 0.4, styles: [['hedge-ikegaki', 4], ['stone-terrace', 2], ['block-wall-low', 1]] }`,
  `backFence: { share: 0.3, styles: [['hedge-wild', 1]] }`, `garages: 0`.
- **Trees:** sugi in rows behind the houses (the igune and kainyo, `windbreak: { species: 'sugi', share: 0.5, spacing: 3 }`,
  thickest on the south-west and north-west), persimmon in every yard, bamboo groves at the edge,
  zelkova and camphor at the shrine. `treeSpecies: W('sugi:6,hinoki:3,persimmon:3,bamboo:3,konara-oak:2,japanese-red-pine:2,zelkova:2,yoshino-cherry,japanese-maple,camphor')`,
  `shrubSpecies: W('rhododendron:3,tea-bush:2,hydrangea:2,boxwood')`.
- **Ground:** new ramp `ground: 'paddy'` (wet green lowland, dry banks uphill, dark forest above).
- **Street furniture:** `poles: 'jp-concrete'`, `trucks: 'jp'`; narrow `jp-lane` farm roads
  with concrete irrigation channels beside them (new `biome.channels`); vending machines at the
  co-op and alone at a crossroads; a curve mirror at every blind corner; stone jizo and lanterns
  at the hamlet entrance (props); a fire lookout (new structure `hinomi`) with a bell or siren.

**Buildings by zone** (floors × floor height; setbacks front / side / rear in m; years built)

| Zone | Types |
|---|---|
| Residential estate | **Old farmhouse compound (minka)** `rjs-minka`: 1 × 3.4 under a tall roof; 12 / 5 / 8; 1750–1940 (repaired since); `irimoya` or hip, roof `kawara` 0.5 / `kayabuki` 0.2 / tin-over-thatch 0.3 (`standing-seam-metal` with the painted tin colours, steep: `roofPitch` 1.4), `jp-plaster-timber`, `deepEaves`, `foundation` 0.5, `jpGarden: 'traditional'` (an engawa), `kura` 1, new `farmYard` (open earth work yard in front, a machine shed beside, a kei truck), `wings` 0.4 (an L of the barn wing). **Headman's house** `rjs-headman`: 1–2 × 3.4; 14 / 6 / 10; 1800–1930; larger, a gatehouse with a roofed gate (nagaya-mon, new `type.gatehouse`) across the front, `temple-wall` round it, `kura` 1 (two). |
| Residential low | **Postwar farmhouse** `rjs-farm-house`: 2 × 2.9; 8 / 4 / 6; 1965–2000; big `irimoya` `kawara` (`@glazed-kawara` share), `jp-plaster-timber` or `stucco`, `sliding-sash`, `kura` 0.5, `farmYard` 0.8. **New farm-family house** `rjs-new-house`: 2 × 2.9; 6 / 3 / 5; 1995–; gable or hip `standing-seam-metal` / slate, `fiber-cement`, carport, `frontPad`. **Tin-roof cottage** `rjs-tin-cottage`: 1 × 3.2; 6 / 3 / 5; 1900–1960; old thatch shape under red or blue tin (`roofPitch` 1.4), `jp-cedar-board`, a lean-to shed. Recycles `tkr-wooden-house` at weight 1. |
| Residential medium | **Two-generation house** `rjs-two-gen`: 2 × 2.9; 6 / 3 / 5; 1985–; two front doors, a wide `irimoya` kawara roof, carport for three. **Teachers' / municipal housing** `rjs-municipal-row`: 1–2 × 2.8; 5 / 2 / 5; 1965–1990; `rowHouse`, gable `standing-seam-metal`, `stucco`, a row of four to six. |
| Residential high | **Prefectural housing walk-up** `rjs-pref-housing`: 3–4 × 2.8; 6 / 4 / 6; 1970–1995; flat or low gable, painted concrete, open stair, balconies 1, on `bigLot`. **Rural apāto** `rjs-apato`: 2 × 2.8; 5 / 2 / 5; 1985–; recycles `tkr-apato` with a big car park in front (`frontPad`). |
| Commercial low | **Village general store** `rjs-general-store`: 1–2 × 3.4; 3 / 1.5 / 4; 1950–; character `shop`, trades `general:4,liquor:2,rice`, kawara gable, a tin awning, vending 1, a bench and an ash-can. **Farm co-op store** `rjs-coop-store`: 1 × 4.0; 10 / 3 / 4; 1970–; character `shop`, flat, car park in front. Recycles `jp-konbini` (on the main road only: `roadside`). |
| Commercial medium | **Roadside station (michi-no-eki)** `jp-roadside-station`: 1–2 × 4.5; 20 / 4 / 6; 1993–; character `strip`, `roadside`, `minLot` [40, 50], a big irimoya or gable roof over a farm market, a restaurant and toilets, a car park; about 1,230 are registered nationwide (checked, MLIT). **Soba restaurant in a farmhouse** `rjs-soba-house`: 1 × 3.4; 8 / 4 / 6; 1980–; character `restaurant`, the minka look, noren 1, parking. Recycles `tkr-famires` (shared roadside). |
| Commercial high | **Roadside shopping centre**: recycle `okt-shopping-center`. **Home centre**: recycle `tkb-home-center`. **Drug store / supermarket** `jp-roadside-store`: 1 × 5.0; 22 / 3 / 4; 1990–; character `bigbox`, `roadside`, `minLot` [40, 50], 60%. **Pachinko**: recycle `tke-pachinko` with `roadside`. |
| Office low | **Agricultural co-op branch** `rjs-coop-office`: 2 × 3.6; 8 / 3 / 6; 1965–; flat, ribbon windows, a flag, car park. **Post office (rural)** `rjs-post-office`: 1 × 3.8; 6 / 2 / 5; 1970–; flat, a red post box. Recycles `jp-koban` (the chūzaisho: a police box with the officer's house behind, `rjs-chuzaisho` as a variant with a residence wing). |
| Office medium | **Community hall** `rjs-community-hall`: 1–2 × 3.8; 10 / 4 / 8; 1970–; `irimoya` kawara on a concrete hall, a forecourt, the fire-brigade shed beside it (new prop `fire-shed` with the lookout). **Small clinic**: recycle `tkr-clinic`. |
| Office high | **Town hall** `rjs-town-hall`: 3–5 × 3.9; 14 / 6 / 10; 1965–2000; flat concrete, ribbon windows, a council-chamber wing, 75% footprint, `minLot` [34, 40]. **School** `jp-school` (shared, new): 3 × 3.8; 20 / 10 / 20; 1960–; a long three-storey concrete wing with corridors on the north side, a gym, a dirt sports ground (props), at 60%, `minLot` [34, 40]. |
| Industrial low | **Paddy farm** `rjs-paddy-farm` (farm path, `inland`): character new `paddy`, the farmstead `rjs-farm-house` or `rjs-minka` to one side, fields of rice (new crop `rice`) in 30 × 100 m plots with earth levees and a concrete channel, one field in three a vegetable plot or a greenhouse tunnel (`greenhouses` crop reused). **Orchard farm** `rjs-orchard` (persimmon, pear or apple; farm path): character `orchard`. **Tea farm** `rjs-tea-farm` (farm path, optional): rounded rows of tea bushes (new crop `tea`). |
| Industrial medium | **Rice-drying and machine shed** `rjs-rice-shed`: 1 × 5.0; 8 / 3 / 5; 1970–; `corrugated-metal` gable, roll-up doors, a dryer stack. **Timber yard** `rjs-timber-yard`: 1 × 6; 10 / 4 / 6; 1950–; an open shed, sugi logs stacked in the yard (props). **Builder's yard**: recycle `tkr-builders-yard`. |
| Industrial high | **Rice silo (country elevator)** `rjs-rice-silo`: a cluster of four to eight round concrete or steel bins at 75% (bins 24 m, a headhouse 26 m) beside a shed, `minLot` [48, 60]; 1965–. **Food plant** `rjs-food-plant`: 2 × 5.5; 10 / 5 / 10; 1970–; character `factory`, flat, `smokestack` 0.3. Recycle `okv-feed-plant`. |

**Engine work:** paddies (crop `rice`, character `paddy`, levees, channels, terraces); thatch
`kayabuki`; `type.roofPitch`; tin-over-thatch colours; `farmYard`; `gatehouse`; fence
`stone-terrace`; `hinomi` fire lookout; shrine grove park layout; trees sugi, hinoki, bamboo,
persimmon, konara oak, red pine, tea bush; ground `paddy`; `biome.channels`; the kei truck and a
small tractor; shared `jp-school`, `jp-shrine-small`, `jp-roadside-*`.

## 2. Castle & Post Towns (`rj-oldtown`, second)

The Edo-period towns: the merchant quarters of Takayama (Sanmachi, 4.4 ha) and Kurashiki; the
kura-zukuri street of Kawagoe (rebuilt in black-plastered fireproof kura after the 1893 fire,
which burnt more than a third of the town; preservation district since 1999, 7.8 ha: checked);
the post towns of the Nakasendo (Narai, 17.6 ha; Tsumago) and the Aizu road (Ōuchi-juku, about 30
thatched houses facing the road over water channels, selected 1981: checked); the samurai quarters
of Kakunodate (6.9 ha) and Hagi; and the castle keep on its stone base, the moat, and the modern
castle-town city round it (station, hotels, mansions, offices).

**Look**
- **Walls:** `jp-plaster-timber` 4, `jp-cedar-board` 4, new `kuro-shikkui` (black polished
  plaster) 2, new `namako` (tile-and-plaster lattice, on kura skirts) 1, `stucco` 1 (Meiji and
  Taisho Western-style fronts), `tile-cladding` and `concrete` in the modern city.
  `wallColors: W('#ece6d8:4,#e6dfcf:2,@mortar:1')`.
- **Roofs:** gable with the eaves to the street (hirairi) 6, `irimoya` 2, hip 1; `kawara` 9
  (`@ibushi`), `kayabuki` for the post-town thatch variant, flat in the modern city.
  Kura-zukuri get the heavy ridge (new `type.heavyRidge`: a tall tiled ridge with big
  onigawara end tiles).
- **Windows:** `jp-lattice` 6 (koshi, in dark or bengara red-brown), new `mushiko` 2 (slatted
  plaster windows in a low upper floor), `jp-shoji` 1, `sliding-sash` 2, `small-punched` (the kura
  window with thick shutters) 1.
- **Trim:** dark wood `#3a2e24` 4, bengara red-brown `#6a3328` 2 (lattice), black `#1f2226`.
- **Fronts:** wall to wall (`streetWall`, `flush`), each house a sliding lattice front, noren
  over the shop door, a small hisashi pent roof on brackets over the ground floor, the low upper
  floor with mushiko windows, sometimes party-wall firewalls (udatsu: new `type.udatsu`) rising
  past the roof at each end. Post towns: the upper floor oversails the lower on beam ends
  (dashi-bari, new `type.overhang`); a stone water channel along one side of the street (new
  `biome.channels` beside the kerb); the sugi-ball (sakabayashi) over a sake brewer's door.
  Samurai quarter: black board fences (new `kuroita-bei`), a roofed gate, weeping cherries over
  the fence, wide gravel street.
- **Trees:** weeping cherry (samurai quarters), weeping willow (canal banks), black pine (castle
  grounds), zelkova, ginkgo, cherry along the moat.
  `treeSpecies: W('yoshino-cherry:4,weeping-cherry:3,weeping-willow:2,japanese-black-pine:3,ginkgo:2,zelkova:2,japanese-maple,camphor')`.
- **Street furniture:** buried cables on the preserved streets (lamp `jp-tall` in a dark-wood
  post variant: new lamp kind `jp-lantern`, a square wooden lantern on a post), `jp-concrete`
  poles elsewhere; stone-paved or earth-coloured asphalt streets (`sidewalks` none); fire
  buckets stacked by doors (prop); a fire tower or bell tower (landmark).

**Buildings by zone**

| Zone | Types |
|---|---|
| Residential estate | **Samurai house** `rjo-samurai-house`: 1 × 3.4 (≤ 10.5 m); 10 / 5 / 10; 1700–1900; `irimoya` `kawara` or `kayabuki`, `jp-plaster-timber`, `deepEaves`, `jpGarden: 'traditional'`, roofed gate (`gatehouse` 0.7), frontFence `kuroita-bei` 0.8 / `temple-wall` 0.2, a weeping cherry in front (`yardTrees` species override). **Merchant's villa** `rjo-merchant-villa`: 2 × 3.0; 6 / 3 / 8; 1880–1935; `kawara` gable, `kura` 1 (two), a walled garden. Recycles `tks-merchant-house`. |
| Residential low | **Machiya house** `rjo-machiya-house`: 2 × 2.9 (`lowUpper`); 0 / 0 / 4; 1850–1950; `streetWall` + `flush`, gable to the street side, `jp-lattice`, `mushiko` upstairs, `kura` 0.6 at the back of the deep plot. **Townhouse rebuild** `rjo-rebuild`: 2–3 × 2.9; 1 / 0.5 / 3; 1975–; siding, metal roof, `carportUnder`; recycles `tkr-house`. |
| Residential medium | **Nagaya row** `rjo-nagaya`: 1–2 × 2.8; 0 / 0 / 3; 1900–1960; `rowHouse`, `kawara` gable, lattice fronts. **Castle-town apāto**: recycle `tkr-apato`. |
| Residential high | **City mansion** `rjo-mansion`: 8–14 × 3.0, `tallShare` 0.3; 5 / 3 / 5; 1990–; `tile-cladding`, `jpBalconies` 1, `slant` road 1.25, `minLot` [24, 30]. **Prefectural housing**: recycle `rjs-pref-housing`. |
| Commercial low | **Machiya shop** `rjo-machiya-shop`: 2 × 3.0 (`lowUpper`); 0 / 0 / 4; 1800–1940; `streetWall` + `flush`, `unitWidth` 5.4, trades `sake:2,crafts:2,sweets:2,miso,tea,gifts,soba`, noren 1, `jp-lattice`, `mushiko`, hisashi; `udatsu` 0.3. **Post-town inn front** `rjo-post-inn`: 2 × 3.0; 0 / 0 / 4; 1750–1900; `overhang` (dashi-bari) 1, `jp-lattice`, a hanging sign, `kawara` or `kayabuki` (the thatched post-town variant at 0.3, hip roof, set back 3 m behind an open front yard), `chochin` 0.6. |
| Commercial medium | **Kura-zukuri shop** `rjo-kura-shop`: 2 × 3.2; 0 / 0 / 5; 1893–1925; `streetWall` + `flush`, `kuro-shikkui` walls, `heavyRidge`, deep eaves of thick plaster (`deepEaves`), the ground floor open as a shop with heavy fire doors folded back, `kawara`, trades `crafts:2,sweets:2,gifts,tea,lacquer`. **Taisho Western-style front** `rjo-taisho-front`: 2 × 3.4; 0 / 0 / 4; 1912–1935; `stucco` or `tile-cladding` facade, `falseFront`, `cornice`, a bank or pharmacy. **Sake brewery shop** `rjo-brewer`: 2 × 3.2; 0 / 0 / 4; 1850–; `jp-lattice`, a cedar ball over the door (new prop `sakabayashi`), the brewery sheds behind (industrial). |
| Commercial high | **Business hotel by the station** `rjo-business-hotel`: 8–12 × 3.0; 3 / 2 / 4; 1980–; recycles `tke-business-hotel`. **Castle-town department store** `rjo-dept-store`: 5–7 × 4.2; 0 / 0 / 5; 1960–1995; `streetWall`, `minLot` [34, 40], 70%, roof sign. Recycle `okt-shopping-center` on the bypass. |
| Office low | **Old bank in the Western manner** `rjo-old-bank`: 2 × 4.2; 2 / 1 / 4; 1900–1935; `stone` or `brick`, `cornice`, a pediment. **House-front office**: recycle `tks-shop-office`. |
| Office medium | **Credit union / chamber of commerce** `rjo-chamber`: 3–4 × 3.6; 3 / 2 / 4; 1965–; flat, `tile-cladding`, a kawara canopy over the entrance (preservation-zone fit). **Museum in a kura row** `rjo-kura-museum`: 2 × 3.2; 6 / 2 / 6; built 1880–1920, a museum from 1975; two or three kura side by side. |
| Office high | **City hall** `rjo-city-hall`: 5–8 × 3.9; 14 / 6 / 10; 1960–1995; flat concrete, `deepEaves` (Japanese modernist), 75%, `minLot` [30, 38]. **Regional office block** `rjo-office`: 6–10 × 3.8; 4 / 2 / 4; 1980–; recycles `tkr-arterial-office`. |
| Industrial low | **Craft workshop** `rjo-workshop`: 1–2 × 3.4; 2 / 1 / 4; 1900–; `jp-cedar-board`, a sliding front, lacquer, woodwork or paper (trades). **Family workshop**: recycle `tks-machi-koba`. |
| Industrial medium | **Sake brewery** `rjo-brewery`: 2 × 5.0; 4 / 2 / 6; 1850–; long `jp-plaster-timber` and `kuro-shikkui` sheds round a yard, a brick chimney (`smokestack` 0.8), cedar barrels and tanks (props). **Miso and soy works** `rjo-miso-works`: 1–2 × 4.5; 4 / 2 / 6; 1880–; the same family, wooden vats (props). |
| Industrial high | **Silk mill / spinning works** `rjo-silk-mill`: 2 × 5; 8 / 5 / 10; 1880–1960; long brick or timber sheds with a sawtooth or monitor roof, `smokestack` 0.7, 60%. **Warehouse**: recycle `tkb-warehouse`. |

**Engine work:** wall materials `kuro-shikkui` and `namako`; window `mushiko`; `type.lowUpper`
(the upper floor lower than the ground floor, and its eave line low); `type.overhang`
(dashi-bari: upper floor oversailing 0.6–0.9 m on beam ends); `type.udatsu` (firewalls past
the roof ends); `type.heavyRidge`; `type.gatehouse`; fence `kuroita-bei`; lamp `jp-lantern`;
`biome.channels` (street water channel); props `sakabayashi`, fire buckets; trees weeping
cherry, weeping willow; the castle keep landmark and moat; the post-town thatch variant
(`kayabuki` from phase 1).

## 3. Onsen Towns (`rj-onsen`, fifth)

Ginzan (wooden ryokan of three and four storeys rebuilt after the early-Taisho flood, protected by
the town's house-row ordinance of 1986, which also buried the cables and closed the lanes to cars:
checked), Kinosaki (wooden three-storey ryokan on small plots along the willow-lined river and seven
public baths, rebuilt after the 1925 earthquake with concrete bathhouses, town office and five
concrete bridges, the banks faced in local basalt: checked), Yunotsu (the one hot-spring town among
the preservation districts), Kusatsu (the hot-water field, yubatake), Shibu. Most bigger spa
towns are a mix: the old wooden core along the river, and concrete ryokan slabs of 6–12 storeys
from the 1960s–80s company-trip boom behind and above it, some now empty **(unverified heights)**.

**Look**
- **Walls:** `jp-cedar-board` 4, `jp-plaster-timber` 3, `stucco` 2 (Taisho Western touches:
  painted boards, decorated plaster), `concrete` and `tile-cladding` on the slab ryokan,
  `weathered-concrete` on the old ones. `wallColors: W('#ece6d8:3,@mortar:2,@jp-tile:2,#e8e0cc:2')`.
- **Roofs:** `irimoya` 4, gable 3, flat 3 (slab ryokan, sometimes with a big irimoya "crown" on
  top: new `type.crownRoof`); `kawara` 7, `standing-seam-metal` 2, membrane on flat roofs.
- **Windows:** `jp-lattice` 3, `jp-shoji` 3 (upper floors of wooden ryokan, behind railings),
  `sliding-sash` 3, `ribbon` on slab ryokan.
- **Trim:** dark wood, bengara red-brown, aluminium.
- **Fronts:** wooden ryokan face the river with a balcony railing on every upper floor (new odds
  `woodBalcony`: a timber rail along each upper floor with shoji behind), lanterns and noren at
  the door, a carved wooden signboard; souvenir shops open fully to the street.
- **Trees:** weeping willow along the river (the signature), Japanese maple on the slopes, sugi
  and red pine above, cherry along the banks, zelkova.
  `treeSpecies: W('weeping-willow:4,japanese-maple:4,sugi:3,yoshino-cherry:2,japanese-red-pine:2,zelkova:2,konara-oak,bamboo')`.
- **Street furniture:** gas-lamp posts along the river street (existing lamp `gas`; Ginzan's
  are gas lamps), stone-paved lanes, foot baths (new prop `ashiyu`: a timber-roofed bench over a
  shallow stone trough), steam vents (new prop `steam`), wooden and stone arch bridges, buried
  cables in the core, `jp-concrete` poles elsewhere.
- **Transit:** a ropeway up the mountain (existing `aerial-tram`, a station building as a pack
  type), a bus terminal.

**Buildings by zone**

| Zone | Types |
|---|---|
| Residential estate | **Owner's house behind the ryokan** `rjh-owner-house`: 2 × 2.9; 5 / 2 / 6; 1930–; `irimoya` kawara, `jpGarden: 'traditional'`. **Villa on the slope** `rjh-villa`: 2 × 3.0; 6 / 3 / 6; 1960–; `foundation` (a garage storey into the slope), `kawara`. |
| Residential low | **Townhouse** `rjh-house`: 2 × 2.9; 1 / 0.5 / 3; 1960–; siding, metal roof. Recycles `tkr-wooden-house`. |
| Residential medium | **Staff dormitory** `rjh-staff-dorm`: 2–3 × 2.8; 3 / 1 / 4; 1970–; `outsideGallery` 1, laundry 1. Recycles `tkr-apato`. |
| Residential high | **Resort mansion** `rjh-resort-mansion`: 6–10 × 3.0; 6 / 3 / 6; 1985–1995; `jpBalconies` 1, a big shared bath on the ground floor (an extra chimney), `minLot` [22, 28]. **Municipal housing**: recycle `rjs-pref-housing`. |
| Commercial low | **Souvenir shop** `rjh-souvenir`: 2 × 3.2; 0 / 0 / 4; 1950–; `streetWall` + `flush`, `unitWidth` 6, trades `gifts:4,sweets:3,crafts,eggs,soba`, noren 1, `chochin` 0.6, a steaming bun box at the front (prop `steam` small). **Public bathhouse (sotoyu)** `rjh-bathhouse`: 1–2 × 4.5; 4 / 2 / 4; 1930–; a temple-like `irimoya` kawara front with a karahafu gable over the door (new `type.karahafu`), `smokestack` 0.4, steam 1. |
| Commercial medium | **Wooden ryokan** `rjh-wooden-ryokan`: 3–4 × 3.0 (≤ 15 m); 1 / 0.5 / 3; 1920–1940; `streetWall` (river side), `jp-cedar-board` / `jp-plaster-timber`, `woodBalcony` 1, `jp-shoji` upstairs, `irimoya` or gable `kawara`, a carved sign board, chochin 1, `waterfront` share (faces the river). **Small inn (minshuku)** `rjh-minshuku`: 2 × 2.9; 2 / 1 / 3; 1965–; a house with a sign, slippers at the door. |
| Commercial high | **Concrete ryokan slab** `rjh-slab-ryokan`: 6–12 × 3.1, `tallShare` 0.3; 6 / 4 / 6; 1965–1990; flat with `crownRoof` 0.5 (an irimoya pavilion on top), `jpBalconies` 0.6, a porte-cochère (`frontOverhang` 1), a roof sign, `minLot` [36, 44], 75%, `weathered-concrete` share for the closed ones. **Resort hotel in the new manner** `rjh-resort-hotel`: 4–6 × 3.2; 10 / 5 / 8; 2000–; low and long, glass and timber louvres, `wings` 0.5, 75%. |
| Office low | **Tourist information centre** `rjh-info`: 1 × 4.0; 4 / 2 / 4; 1990–; timber, `irimoya`. **Onsen co-op office** `rjh-coop-office`: 2 × 3.4; 2 / 1 / 4; 1960–; flat. Recycles `jp-koban`. |
| Office medium | **Town office** `rjh-town-office`: 2–3 × 3.8; 8 / 3 / 6; 1930–1970; concrete (the 1930s fireproof rebuild), `deepEaves`. **Clinic**: recycle `tkr-clinic`. |
| Office high | **Spa-town civic hall** `rjh-civic-hall`: 3–4 × 4.0; 10 / 5 / 8; 1975–; concrete with an irimoya crown, 75%, `minLot` [30, 36]. **Regional office block**: recycle `rjo-office`. (The ropeway base station `rjh-ropeway-station`, 2–3 × 4.5, 1960–, steep metal roof, has no fills: the aerial line places it, like `jp-station-small`.) |
| Industrial low | **Spring pumping house** `rjh-pump-house`: 1 × 3.4; 3 / 1 / 3; 1950–; concrete, pipes along the wall, steam 1. **Timber workshop**: recycle `rjo-workshop`. |
| Industrial medium | **Hotel laundry** `rjh-laundry`: 1–2 × 4.5; 5 / 2 / 5; 1970–; flat, `smokestack` 0.6. **Hot-spring water tank yard** `rjh-tank-yard`: 1 × 4; 5 / 3 / 5; wooden or steel tanks (props), pipes. |
| Industrial high | **Bottling and food plant** `rjh-bottling`: 2 × 5.5; 8 / 4 / 8; 1970–; character `factory`, 60%. **Bus depot**: recycle `okn-bus-depot`. |

**Engine work:** props `steam` (a rising plume, drawn as layered soft billboards, animated in
the close level), `ashiyu`; `type.crownRoof` (an irimoya pavilion on a flat roof);
`type.karahafu` (the curved gable over a door); odds `woodBalcony`; the hot-water field landmark;
river-gorge placing (`waterfront` along a river, not only the coast); the ropeway station as a
building.

## 4. Fishing Port Towns (`rj-port`, fourth)

The small fishing towns of every coast: about 2,780 designated fishing ports (2,776 at the end of
2023: checked, Fisheries Agency). Houses packed on a narrow strip between the water and a steep
hill, lanes too narrow for cars climbing behind; the fish market shed on the quay; ice plant and
cold store; net sheds; breakwaters of concrete with tetrapods piled on the sea side; fishing boats
of fibreglass, white with coloured trim; a lighthouse on the breakwater end. Ine on the Sea of
Japan is the extreme case: about 230 boathouses (funaya) built right on the water, the boat kept in
the ground floor, rebuilt as two-storey tiled buildings in the yellowtail boom of 1880–1950 and
moved seaward when the prefectural road was widened; preservation district since 2005, 310.2 ha
including the bay (checked).

**Look**
- **Walls:** `jp-cedar-board` 5 (salt-greyed), `corrugated-metal` 3, `stucco` 2,
  `fiber-cement` 2, `concrete` (market, cold store). `wallColors: W('#4a3a2c:3,#6a645c:2,@mortar:2,@jp-siding:2,#8a8f93:2')`.
- **Roofs:** gable 6 (gable end to the water on funaya), `irimoya` 1, flat 2, shed 1; `kawara`
  5 (`@ibushi`, glazed brown and blue-black), `standing-seam-metal` 4, membrane.
- **Windows:** `sliding-sash` 6, `jp-lattice` 2, `small-punched` 2.
- **Trim:** dark wood, aluminium, faded blue.
- **Fronts and yards:** houses to the lane edge with no front yard; potted plants, floats and
  nets against the walls; laundry poles; a stone or concrete retaining wall where the lot steps up
  the hill (`stone-terrace`). `frontFence: { share: 0.1, styles: [['block-wall-low', 1]] }`,
  `garden: 'japanese'`, `garages: 0`.
- **Trees:** black pine windbreaks along the shore (existing `japanese-black-pine`, in rows:
  `windbreak` on coast types), camphor and sugi on the hill, persimmon, a few cherries at the
  shrine. `treeSpecies: W('japanese-black-pine:5,camphor:2,sugi:2,persimmon:2,yoshino-cherry,bamboo')`.
- **Street furniture:** `jp-concrete` poles, `trucks: 'jp'` (small refrigerated trucks), drink
  vending machines at the market, fish crates and blue tubs stacked on the quay (props), net
  drying racks, buoys, the curve mirror at each lane bend, stair lanes (new `jp-stair-lane`, a
  footpath of concrete steps up the hill).
- **Water:** concrete quays, slipways, breakwaters with tetrapods (new `tetrapod` armour along a
  breakwater line), a lighthouse at the end.

**Buildings by zone**

| Zone | Types |
|---|---|
| Residential estate | **Net owner's house** `rjp-net-owner`: 2 × 3.0; 2 / 1 / 4; 1890–1960; `irimoya` kawara, `jp-cedar-board` and plaster, `kura` 0.6, a walled garden on a stone terrace. **Hill house** `rjp-hill-house`: 2 × 2.9; 3 / 1.5 / 3; 1970–; `foundation` (a garage storey into the slope). |
| Residential low | **Shore house** `rjp-shore-house`: 2 × 2.9; 0 / 0.5 / 1; 1920–1980; gable `kawara` or tin, `jp-cedar-board`, floats and nets on the wall (props), `laundry`. **Rebuilt house** `rjp-rebuild`: 2 × 2.9; 1 / 0.5 / 2; 1980–; siding, metal. Recycles `tkb-fisher-house`. |
| Residential medium | **Boathouse (funaya)** `rjp-funaya`: 2 × 2.8; 0 / 0.4 / 0; 1880–1950; `waterfront`, built over the water's edge with the ground floor open to the sea as a boat garage (new `type.boathouse`: the floor slab stepping down to a slipway, the boat inside), gable end to the sea, `kawara`, `jp-cedar-board`, rooms upstairs. **Row of fishermen's houses** `rjp-fisher-row`: 2 × 2.8; 0 / 0 / 2; 1920–1970; `rowHouse`, tin gable. |
| Residential high | **Port-town mansion** `rjp-mansion`: 5–9 × 3.0; 4 / 2 / 4; 1990–; `jpBalconies` 1, sea view. **Fishermen's public housing** `rjp-public-housing`: 3–4 × 2.8; 5 / 3 / 5; 1970–1995; recycles `rjs-pref-housing`. |
| Commercial low | **Seafood shop and eatery** `rjp-seafood-shop`: 1–2 × 3.4; 0 / 0.5 / 3; 1960–; character `restaurant`, trades `fish:4,seafood-bowl:2,dried-fish`, noren, a tank of live fish at the front, drying racks of fish (props). **General store**: recycle `rjs-general-store`. |
| Commercial medium | **Minshuku inn** `rjp-minshuku`: 2–3 × 2.9; 1 / 0.5 / 3; 1965–; a house with a sign, `jpBalconies` 0.5. **Fishing co-op shop and market hall** `rjp-coop-shop`: 1–2 × 4.0; 6 / 2 / 5; 1980–; character `strip`, `roadside`, a fish market for visitors. |
| Commercial high | **Port hotel** `rjp-hotel`: 5–8 × 3.0; 5 / 3 / 5; 1975–; character `hotel`, `waterfront`, recycles `tke-business-hotel` shape. **Roadside shopping**: recycle `jp-roadside-store`. |
| Office low | **Fishing co-op office** `rjp-coop-office`: 2 × 3.6; 4 / 2 / 4; 1960–; flat concrete, a radio mast on the roof (prop). **Coast guard / harbour office** `rjp-harbour-office`: 2 × 3.6; 5 / 2 / 5; 1970–; flat, a lookout room on top. |
| Office medium | **Town branch office** `rjp-branch-office`: 3 × 3.8; 6 / 3 / 6; 1970–; flat. **Fisheries research station** `rjp-research`: 2–3 × 3.8; 8 / 4 / 6; 1975–; flat, tanks behind (`storageTanks`). |
| Office high | **Port authority building** `rjp-port-office`: 4–6 × 3.8; 8 / 4 / 8; 1980–; flat, a lookout tower, 75%. Recycles `rjo-city-hall` at weight 1. |
| Industrial low | **Net shed** `rjp-net-shed`: 1 × 4.0; 2 / 1 / 2; 1950–; `corrugated-metal` or `jp-cedar-board`, open front, nets, floats and crates (props), `coast`. **Boat repair yard** `rjp-boatyard`: 1 × 6; 4 / 2 / 4; 1960–; a slipway, boats on stands (yard boats; `jp-fishing` boat style when BOATS_PLAN lands). |
| Industrial medium | **Fish market shed** `rjp-fish-market`: 1 × 7.5; 6 / 3 / 6; 1965–; open-sided steel shed on the quay with a low-pitched roof, fish crates in rows, forklifts and small trucks, 70%, `waterfront`. **Ice plant** `rjp-ice-plant`: 3–4 × 4.5; 4 / 2 / 4; 1960–; concrete, a chute arm reaching out over the quay to the boats (new prop `ice-chute`). |
| Industrial high | **Cold store** `rjp-cold-store`: 4–5 × 5.5; 6 / 3 / 6; 1970–; windowless `metal-panel` box, 70%, `minLot` [36, 44]. **Fish processing plant** `rjp-processing`: 2 × 5.5; 6 / 4 / 8; 1970–; character `factory`, `smokestack` 0.3. **Shipyard**: recycle `tkb-shipyard`. |

**Engine work:** `type.boathouse` (funaya); `tetrapod` breakwater armour; `jp-stair-lane`; props
nets, floats, fish crates, drying racks, `ice-chute`; Japanese fishing boats (`jp-fishing` boat
style, small and mid-size FRP boats with a wheelhouse aft or amidships, the squid boat with its
row of lamps: needs BOATS_PLAN or a bought generator, see Order); `windbreak` of black pine on
coast types.

## 5. Snow Country (`rj-snow`, third)

The Sea of Japan side from Hokuriku to Tohoku, the mountains of Niigata and Nagano, and Hokkaido.
Two looks in one pack, chosen by zone: **the snow town** (gangi shop streets like Takada's, which
keeps about 16 km of wooden arcades 1.8 m wide, the longest in Japan; Kuroishi's komise; houses
raised on a concrete storey in Tōkamachi and Ojiya; steep metal roofs with snow stops; ski-resort
condominium towers at the resort towns) and **the mountain village** (gassho-zukuri: Ogimachi in
Shirakawa, 45.6 ha, preservation district since 1976 and World Heritage since 1995, with 114 gassho
houses; Ainokura 18 ha and Suganuma 4.4 ha in Gokayama: checked). A gassho roof stands **near 60°**
where most Japanese thatch is 45° or less; its attic holds 2–3 levels (4 in large houses) for
silkworm rearing; the gables face roughly north and south, with big windows in them; Shirakawa's
gable walls lean slightly outward, Gokayama's stand plumb (checked, Agency for Cultural Affairs).
Hokkaido adds the flat and butterfly "no-fall" metal roofs that keep snow on the roof (the
deformed-roof houses of the 1970s followed the triangular metal roofs of the 1950s–60s: partly
checked), wide straight roads, and windbreaks of larch.

Roads are the other signature: concrete **snow sheds** over the mountain roads; red-and-white
**arrow poles** (yabane, officially fixed sight-guide poles) on the roadside, set 5 m above the road
in Hokkaido so they show over drifts (checked); **snow-melt pipes** (shōsetsu pipe) down the centre
of town streets spraying groundwater, first laid in Nagaoka in 1961 (checked), which stain the
asphalt rust-orange along their line; snow fences along open roads; snow piled at the roadside.

**Look**
- **Walls:** `fiber-cement` siding 4 (pale and warm colours), `galvalume`-coloured
  `metal-panel` 3 (Hokkaido houses), `jp-cedar-board` 3, `jp-plaster-timber` 2 (gassho and old
  houses), `concrete` 2 (the raised base, gangi-street rebuilds), `stucco` 1.
  `wallColors: W('@jp-siding:4,@galvalume:2,#c8b8a0:2,#8a6a4a:1,#4a3a2c:2')`.
- **Roofs:** gable 5 (steep, `roofPitch` 1.25), `irimoya` 1, `butterfly` 2 and flat 2 (the
  no-fall roofs), hip 1. Materials: `standing-seam-metal` 7 (no tile: snow slides tear tiles
  off), `kayabuki` (gassho, on the mountain-village types only), `kawara` 1 (old gangi shops in
  the warmer Hokuriku towns). `roofColors: W('#8a2e2a:3,#2f4f6f:3,#3f5a48:2,@galvalume:3,#5a4a40:2')`
  (the red, blue and green painted metal roofs of snow country).
- **Windows:** `sliding-sash` 6 (double), `picture` 2, `jp-lattice` 1, `small-punched` 1.
- **Trim:** aluminium grey, dark brown, white on Hokkaido houses (the one Japanese pack where
  white trim is right).
- **Fronts and yards:** no front walls (snow has to be pushed off the lot); a raised house's
  front door up a covered outside stair (new odds `snowStair`); snow stops (yukidome) on the roof
  edge over the door (new odds `snowStops`); a snow-melting roof hose or heater on some; a car
  shelter of steel and polycarbonate (new prop `car-shelter`); the winter boards (yukigakoi) on
  ground-floor windows are seasonal and left out. `frontFence: { share: 0.05, styles: [['hedge-ikegaki', 1]] }`,
  `garden: 'japanese'`, `garages: 0` (the raised base is the garage).
- **Trees:** sugi windbreaks (igune) round farmhouses, Japanese larch rows in Hokkaido, beech
  and birch on the mountains, Sakhalin fir, persimmon in the south of the region, weeping cherry
  in the castle towns. `treeSpecies: W('sugi:5,japanese-larch:3,birch:3,beech:2,sakhalin-fir:2,persimmon:2,japanese-red-pine,zelkova')`
  (`beech` new or `maple` stand-in), `windbreak: { species: 'sugi', share: 0.4, spacing: 3 }`.
- **Street furniture:** `jp-concrete` poles; arrow poles on the open roads (new
  `biome.arrowPoles`); snow-melt pipe stains on town streets (new `biome.meltPipes`); snow sheds on
  mountain roads (new road feature); snow piles along the verges (new `biome.snowBanks`, optional:
  the map has no seasons, so it is a pack choice, default off).

**Buildings by zone**

| Zone | Types |
|---|---|
| Residential estate | **Gassho farmhouse** `rjy-gassho`: 1 × 3.6 under a `kayabuki` gable at `roofPitch` 1.9 (near 60°; ridge about 12–14 m on a 10–12 m span **(unverified)**); 12 / 6 / 8; 1700–1900; `jp-plaster-timber` and `jp-cedar-board` ground floor, gable windows in two or three tiers (new `type.gableWindows`), gable end facing about north–south regardless of the street (new `type.orient: 'ns'`), a fire pond and a small kura at the side (props), `yardTrees` sugi. **Old snow-country farmhouse** `rjy-farmhouse`: 1–2 × 3.4; 10 / 5 / 8; 1850–1960; `irimoya` in red or blue tin over thatch (`roofPitch` 1.4), `wings` 0.6 (the L-plan chūmon or magariya with the stable or entrance wing at right angles), `windbreak`. |
| Residential low | **Raised-base house** `rjy-raised-house`: 2 × 2.9 on a 1.8 m concrete base (new `type.snowBase`: the base a full storey of grey concrete with a garage door and a storeroom door, under 1.8 m clear so it is not a storey); 5 / 3 / 6; 1975–; steep gable `standing-seam-metal` in red or blue (`roofPitch` 1.25), siding, `snowStair` 0.8, `snowStops` 0.6. **Hokkaido no-fall house** `rjy-hokkaido-house`: 2 × 2.9; 6 / 3 / 6; 1975–; `butterfly` or flat with a low metal parapet, `metal-panel` or siding, triple glazing, a porch box (wind lobby) at the door (new odds `windLobby`), an oil tank on legs beside the house (new prop `oil-tank`). **Steep-roof house** `rjy-steep-house`: 2 × 2.9; 6 / 3 / 6; 1960–1995; gable at `roofPitch` 1.25 shedding snow to the side yards, `snowStops` 0.3. |
| Residential medium | **Two-family raised house** `rjy-two-family`: 2 × 2.9 + `snowBase`; 5 / 3 / 6; 1985–. **Hokkaido row housing** `rjy-row`: 1–2 × 2.8; 6 / 3 / 6; 1960–1990; `rowHouse`, flat or low gable metal, a windLobby per unit. |
| Residential high | **Snow-town apartments** `rjy-apartments`: 3–5 × 2.9; 6 / 4 / 6; 1980–; flat, a covered entrance, an enclosed stair (no open galleries in snow country), `minLot` [24, 30]. **Ski-resort condominium tower** `rjy-resort-condo`: 12–20 × 3.0, `tallShare` 0.3; 10 / 6 / 10; 1986–1995; flat, `jpBalconies` 1, a big shared bath, `minLot` [34, 40], 75%. |
| Commercial low | **Gangi shop row** `rjy-gangi-shop`: 2 × 3.2; 0 / 0 / 4; 1900–1970 (the custom from the early Edo period); `streetWall` + `flush`, `unitWidth` 5.4, a continuous wooden snow arcade (new `sidewalkCanopy: 'gangi'`: a timber lean-to roof on wooden posts at the kerb, 1.8 m deep, joined to the neighbours'), `jp-lattice` or `sliding-sash`, `kawara` or metal, trades `sake:2,general:2,sweets,rice,hardware,soba`. **Ski rental and lodge shop** `rjy-ski-shop`: 2 × 3.4; 3 / 1 / 4; 1970–; steep metal gable, skis in racks (props). |
| Commercial medium | **Gangi shop under rooms** `rjy-gangi-block`: 3 × 3.2; 0 / 0 / 4; 1960–; concrete rebuild with a concrete gangi (`sidewalkCanopy: 'gangi'` concrete variant on square columns). **Ski lodge (pension)** `rjy-pension`: 3 × 3.0; 5 / 3 / 6; 1970–1995; steep gable or gambrel (the 1970s "European" look), timber balconies, a sign. |
| Commercial high | **Ski-resort hotel** `rjy-ski-hotel`: 6–10 × 3.1; 10 / 5 / 8; 1975–; character `hotel`, steep gable or irimoya crown, `wings` 0.5, 75%, `minLot` [40, 50]. **Roadside shopping centre**: recycle `okt-shopping-center` with a snow-roofed car park. |
| Office low | **Snow-town post office / co-op branch** `rjy-post-office`: 1–2 × 3.8; 6 / 3 / 6; 1970–; flat, a windLobby. Recycles `rjs-coop-office`. |
| Office medium | **Community snow centre** `rjy-community-centre`: 2 × 3.8; 10 / 5 / 8; 1975–; a steep metal roof over a hall, a covered entrance. **Clinic**: recycle `tkr-clinic`. |
| Office high | **Town hall in snow country** `rjy-town-hall`: 3–5 × 3.9; 14 / 6 / 10; 1965–; flat, a covered drop-off, 75%, `minLot` [30, 38]. **School**: recycle `jp-school` (with a snow-shed walkway between wings). |
| Industrial low | **Snow-country farm** `rjy-farm` (farm path, `inland`): character `paddy` (rice in Niigata and Akita; in Hokkaido the American `haybarn` and a round-roof barn, see below), the farmstead `rjy-farmhouse` or `rjy-raised-house`. **Machine and snow-plough shed** `rjy-plough-shed`: 1 × 6; 6 / 3 / 6; 1970–; steep metal gable, a wheel loader and a snow blower (props). |
| Industrial medium | **Road maintenance depot** `rjy-road-depot`: 1 × 7; 10 / 4 / 8; 1970–; tall sheds of snow ploughs, a salt and sand dome (prop), `roadside`. **Hokkaido gambrel barn** `rjy-dairy-barn`: 1 × 6 with a `gambrel` metal roof, a round silo (prop), red or green; 10 / 5 / 10; 1920–. |
| Industrial high | **Sake brewery (snow country)**: recycle `rjo-brewery`. **Rice silo**: recycle `rjs-rice-silo`. **Dairy plant** `rjy-dairy-plant`: 2 × 5.5; 10 / 5 / 10; 1960–; character `factory`, 60%. |

**Engine work:** `type.roofPitch` and `kayabuki` (from phase 1); `type.snowBase`; odds
`snowStair`, `snowStops`, `windLobby`; `sidewalkCanopy: 'gangi'` (timber and concrete);
`type.gableWindows`, `type.orient`; props `car-shelter`, `oil-tank`, salt dome; road features
snow shed, arrow poles, melt-pipe stains, snow fences, snow banks; trees larch, Sakhalin fir,
beech; Hokkaido white trim allowed in the pack's list.

## Shared roadside types (`jp-roadside-*`)

New `jp-` types with no fills of their own, recycled with `also()` into every rural pack (and
available to Tokyo Residential's arterials). Each is `roadside`, on a big car park, and drawn at
60% where it is a big box:
- `jp-roadside-station` (michi-no-eki, above), `jp-roadside-store` (drug store or supermarket
  box), `jp-roadside-gas` (a Japanese petrol station: a flat canopy with hanging hose reels from
  the canopy, not standing pumps **(unverified share; common in Japan)**, `jp-roadside-dealer`
  (recycle `okt-car-dealer`), `jp-roadside-famires` (recycle `tkr-famires`), `jp-roadside-pachinko`
  (recycle `tke-pachinko` with `roadside`), `jp-roadside-coin-laundry`, `jp-roadside-love-hotel`
  is **left out** (not appropriate for an open-source asset set).
- `jp-school` and `jp-shrine-small` and `jp-temple`, named by the foundation and never built, are
  built here in phase 1 and recycled into every rural pack.

---

## The small things (and which are new)

| Detail | Where | Engine |
|---|---|---|
| **Rice paddies**: small rectangles of flooded or green rice, earth levees (aze) 0.3–0.5 m high and 0.4–0.6 m wide, a concrete irrigation channel along the farm road, a water gate at each plot | satoyama, snow | **New** crop `rice` and farm character `paddy` (furniture.js `CROPS`): plots about 30 × 100 m (smaller near the hills), levees as raised strips, the field surface a flat water-green; a `season` choice (flooded mirror, green, gold, stubble with drying racks) per pack, default green. |
| **Terraced paddies (tanada)** stepping up a slope with stone or earth risers | satoyama | **New**, phase 1b: a farm on a slope cuts its fields along the contours and levels each (terrain flattening per field, the riser as an earth bank or a `stone-terrace` wall). Needs terrain.js grading per field: the biggest single piece of engine work. |
| **Thatch (kayabuki)**: thick, soft-edged, a cut eave 0.6–0.9 m deep, a ridge of bundled thatch or a tiled ridge cap | satoyama, old town (post towns), snow (gassho) | **New** roof material `kayabuki` with its own painter (combed straw lines, darker with age and moss) and a thick eave edge in the roof builder (the edge drawn as a rounded slab, not a thin board). Palette `@kaya`: `W('#7a6a4e:3,#6a5c44:3,#8a7a58:2,#5a5040')`. |
| **Tin over old thatch**: the thatch roof's tall shape clad in corrugated tin painted red, blue or green | satoyama, snow | Existing `standing-seam-metal` with `roofPitch` 1.4 and the painted colours; a close-level piece adds the corrugation. |
| **Steep roofs** | snow (all), gassho | **New** `type.roofPitch` (a multiplier on the house pitch; skips `roofCap` when over 1). |
| **Kura storehouse**: white plaster, a namako-tiled skirt, a heavy tiled roof with a separate floating roof (okiyane) on some, a small shuttered window, a heavy door | all five | Existing yard `kura`; **new** look parts: `namako` skirt, the double roof as a close-level piece. |
| **Kura-zukuri shops**: black-plastered two-storey shops with thick eaves and a tall ridge | old town | **New** wall `kuro-shikkui`, `type.heavyRidge`. |
| **Machiya fronts**: lattice, a low upper floor with mushiko windows, a hisashi, noren, sometimes udatsu firewalls | old town | **New** window `mushiko`, `type.lowUpper`, `type.udatsu`; existing `jp-lattice`, hisashi (`jpTradF`), `noren`. |
| **Dashi-bari**: the post-town upper floor oversailing on beam ends | old town | **New** `type.overhang` (metres; the upper floors stepped forward, beam ends drawn under). |
| **Black board fence** (kuroita-bei) with a tiled or board cap | old town (samurai quarter) | **New** fence `kuroita-bei` (1.8 m, charred boards, a small roof cap: `capRoof` like `temple-wall`). |
| **Stone terrace walls** (ishigaki) under lots on slopes | satoyama, port | **New** fence `stone-terrace` (a retaining wall drawn on the low side of a lot that steps, from fieldstone). |
| **Roofed gate and gatehouse** (nagaya-mon, yakui-mon) | old town, satoyama estates | **New** `type.gatehouse` (a gate building across the front with the entry through it). |
| **Fire lookout** (hinomi-yagura): a steel ladder tower 8–12 m with a small roof and a bell or siren, by the fire-brigade shed | satoyama, port, snow | **New** part structure `hinomi` and prop `fire-shed`; one per hamlet (furniture.js, `biome.hinomi`). |
| **Village shrine**: torii at the foot of stone steps up a wooded slope, a small hall, stone lanterns, a pair of guardian dogs, old sugi | all | **New** park layout `shrine` ("Village shrine in its grove") and type `jp-shrine-small`; existing `torii`. |
| **Temple and graveyard**: a temple hall, a bell house, rows of stone grave posts | all | **New** type `jp-temple` and park layout `graves` ("Temple graveyard", modelled on parks.js `cemetery`, upright stone posts on stepped plots). |
| **Jizo, stone lanterns, roadside shrines** | satoyama, old town | **New** props `jizo`, `ishidoro`, `hokora` at hamlet entrances and crossroads (furniture.js, from `biome.wayside`). |
| **Irrigation channels** along the farm roads and the post-town street | satoyama, old town | **New** `biome.channels`: a concrete or stone channel 0.4–0.6 m wide along one road edge (old town: along the kerb with stone slab bridges at doors). |
| **Kei truck and small tractor** | all, mostly satoyama | **New** vehicle designs `kei-truck` (3.4 × 1.48 m, flatbed with drop sides) and `tractor-small`; parked at farmhouses and in fields (`Ve.PARKED_JP_RURAL`: half kei trucks). |
| **Gangi snow arcade** | snow | **New** `sidewalkCanopy: 'gangi'` (timber lean-to on posts at the kerb, continuous; a concrete variant). |
| **Raised snow base** | snow | **New** `type.snowBase` (a concrete storey under 1.8 m with garage doors). |
| **Snow stops, wind lobby, outside stair, oil tank, car shelter** | snow | **New** odds `snowStops`, `windLobby`, `snowStair`; props `oil-tank`, `car-shelter`. |
| **Snow sheds** over mountain roads | snow | **New** road segment flag `snowShed` (a concrete roof on columns, open on the valley side, a wall on the hill side; like the `arcade` roof builder but concrete; `noPoles`). |
| **Arrow poles (yabane)** | snow (open roads) | **New** `biome.arrowPoles`: a pole at the verge every 40–80 m **(unverified spacing)** with a red-and-white downward arrow 5 m up over the road edge. |
| **Snow-melt pipe stains** | snow (town streets) | **New** `biome.meltPipes`: a row of nozzles down the centre line and a rust-orange stain band (road texture decal). |
| **Snow fences** | snow | **New** fence `snow-fence` (steel louvre panels 3–5 m on posts, for open roads). |
| **Steam** from vents, baths and the hot-water field | onsen | **New** prop `steam` (soft billboards rising; animated at the close level). |
| **Foot bath** (ashiyu) | onsen | **New** prop `ashiyu`. |
| **Wooden ryokan balconies** with shoji behind | onsen | **New** odds `woodBalcony`. |
| **Karahafu** curved gable over a bathhouse door | onsen, old town | **New** `type.karahafu`. |
| **Funaya boathouse** | port | **New** `type.boathouse`. |
| **Tetrapods** on breakwaters | port | **New** linear feature `tetrapod` (instanced four-legged concrete units, 2–4 m, piled along the sea side of a breakwater or a wall). |
| **Nets, floats, fish crates, drying racks, ice chute** | port | **New** props. |
| **Sake brewer's cedar ball** (sakabayashi) | old town, snow | **New** prop over a brewer's door. |
| **Fire buckets** stacked by doors | old town | **New** prop. |
| Vending machines, curve mirrors, koban, konbini, noren, chōchin, kura, poles | all | Existing (foundation and Tokyo). |

## Trees to add

Checked against treegen.js `Tr.SPECIES` and view3d `TREE_FORM`. Each new species gets an entry
in both, and a close-level model in shrubgen.js / closeup.js `SPECIES`:

| Species | id | Form (`TREE_FORM`) | Notes |
|---|---|---|---|
| Sugi (Cryptomeria japonica) | `sugi` | conifer, `{ trunk: 1.0, h: 1.6, w: 0.45 }`, crown 2.6 | Tall straight trunk with reddish shaggy bark, a narrow dark cone, 25–40 m. Plantations in close rows on every hill; the windbreak and shrine tree. The most-planted tree in Japan (roughly four in ten plantation hectares **(unverified share)**). A plantation draws as dense regular rows (`biome.forestRows`, new: forest fill in rows on slopes). |
| Hinoki (Chamaecyparis obtusa) | `hinoki` | conifer, `{ trunk: 0.9, h: 1.4, w: 0.55 }`, crown 3 | Denser, rounder cone than sugi, softer green, scale leaves; about a quarter of plantations **(unverified share)**. |
| Bamboo (moso / madake) | `bamboo` | new grove form: many thin culms 10–18 m, feathery tops, `{ trunk: 0.1, h: 1.8, w: 0.3 }` per culm, crown 1.2, planted in groves | Pale green, dense; drawn as a clump of culms near, a soft bright mass far. Spreads at village edges. |
| Persimmon (kaki) | `persimmon` | `{ trunk: 0.7, h: 0.8, w: 1.1 }`, crown 3.5 | Spreading, irregular; orange fruit at the close level (a few orange dots far off). In every farmyard. |
| Weeping cherry (shidare-zakura) | `weeping-cherry` | new weeping form (branches falling to the ground), crown 4, pink | Samurai quarters, temples. |
| Weeping willow (shidare-yanagi) | `weeping-willow` | weeping form, `{ trunk: 0.9, h: 1, w: 1 }`, crown 4.5, yellow-green | River and canal banks in onsen and old towns. The library's `willow` is a bush. |
| Japanese red pine (akamatsu) | `japanese-red-pine` | pine, umbrella-topped, orange-red upper trunk, crown 3.5 | Dry ridges of satoyama hills. |
| Konara oak (Quercus serrata) | `konara-oak` | broadleaf, `{ trunk: 0.9, h: 0.9, w: 1.1 }`, crown 4 | The coppice oak of satoyama woods; often several trunks from one stool. |
| Japanese larch (karamatsu) | `japanese-larch` | conifer, narrow, light green (gold in autumn), crown 2.8 | Hokkaido and Nagano windbreaks and plantations. |
| Sakhalin fir (todomatsu) | `sakhalin-fir` | conifer spire, dark, crown 2.6 | Hokkaido forests. |
| Beech (buna) | `beech` | broadleaf, grey smooth trunk, crown 5 | Snow-country mountain forest. (Or the existing `maple` as a stand-in; decide in phase 3.) |
| Tea bush | `tea-bush` | shrub, clipped rounded rows, crown 1.2 | Tea farms (crop `tea`) and hedges. |

Existing and reused: `zelkova` (keyaki house forests and shrines), `camphor`, `ginkgo` (temples),
`yoshino-cherry`, `japanese-black-pine` (coastal windbreaks, castle grounds), `japanese-maple`,
`birch` (Hokkaido white birch), `cedar` (no longer used once `sugi` exists), shrubs
`rhododendron` (azalea), `hydrangea`, `hedge-ikegaki`.

## Transport and streets

### The single-track local line

The rural railway: a non-electrified single track of 1,067 mm gauge, one- or two-car diesel
railcars (kiha), passing loops only at some stations, unstaffed halts of one platform and a
shelter, level crossings with the Japanese striped posts and arms. Most of it is built already in
`biome.transit` (Tokyo phase 1b): `tracks: 1`, `gauge: 1.067`, `sleepers`, `crossing: 'jp'`,
`lineFence: false` (rural lines are mostly unfenced), no `overhead`.

New work:
- **Car** `TRANSIT_CARS['jp-dmu']`: `{ len: 20, wid: 2.9, hgt: 4.0, body: 0xe8e6e0, trim: <pack stripe>, doors: 2, diesel: true, cars: 2 }`
  **(dimensions typical of current 20 m railcars; unverified per model)**. `diesel` (new in
  `railCar`): no pantograph, an exhaust stack and a radiator grille on the roof, a cab at both ends
  (each car can run alone). Packs: `transit: { commuter: 'jp-dmu', tracks: 1, gauge: 1.067, sleepers: true, crossing: 'jp', platform: 44, station: 'rj-station-wood' }`.
- **Passing loop:** a single line widens to two tracks for a platform's length at a station
  flagged `loop` (rail.js `stationLayout`), with a platform on each side or an island, and a
  footbridge or a board crossing between them.
- **Stations:** `rj-station-wood` (a wooden one-storey station building in the Taisho-Showa
  manner: a gable or hip `kawara` or metal roof, `jp-cedar-board` and plaster, a canopy on
  wooden posts over the platform side, a waiting room with benches; true size) and `rj-halt`
  (a platform with a small shelter and a sign, no building). Placed by the railway like
  `jp-station-small` (no fills).
- Rural lines in snow country get snow-shed galleries over the track in cuttings (the same
  `snowShed` builder over rail).
- Export and live link: `railCar: 'jp-dmu'`, `tracks: 1`, loops as two-track stretches.
  WORLD_FORMAT_V1.md gets the car id and the loop.

### The castle and the moat

Moats are drawn with the existing water tools; the castle keep is a landmark (below). Old towns
also get stone arch bridges and wooden drum bridges over canals and moats (existing bridge styles
cover arches; a wooden arched footbridge is a new style `jp-wood-arch`, optional).

### The ropeway (onsen)

The existing `aerial-tram` and `gondola` rail types cover it. New only: the station building
types (`rjh-ropeway-station`), built as real buildings with steep metal roofs.

### Roads

- **Farm roads:** `jp-lane` with an irrigation channel on one side (`biome.channels`), no
  sidewalks; gravel or dirt farm tracks between paddies (existing `dirt-road`).
- **The bypass:** `jp-arterial` or a two-lane `jp-street` with wide verges, lined by the
  `jp-roadside-*` types with big car parks.
- **Mountain roads:** `jp-street` with snow sheds and arrow poles (snow pack), guard rails (an
  existing road option, or new white steel guard rails as a pack road setting
  **(check what exists)**).
- **Stair lanes** `jp-stair-lane` (port towns, onsen slopes): a footpath of concrete steps with a
  handrail; lots face it as a street.
- **Gravel streets** in samurai quarters: `jp-street` with a gravel surface option
  (`roadType.surface: 'gravel'`).

## Landmarks (generic, "in the manner of"; every map, with a migration)

Built as ready-made designs in landmark-designs.js, listed in a new
`MB.defaults.ruralJapanLandmarks` and added to `everyMapLandmarks`:

1. **Castle keep on its stone base** `d-rj-castle-keep`: a three-tier keep in the manner of the
   small surviving keeps (white plaster or black boarded walls, irimoya roofs in `kawara` with
   chidori gables and a karahafu on the faces, a pair of shachi ridge ornaments), on a battered
   `ishigaki` base about 8–12 m high, with a small attached turret; at 70% of a real small keep
   (the keep itself perhaps 18–22 m to the ridge before scaling **(unverified; the surviving
   keeps vary widely)**). New: `chidori` gable dormers (a triangular gable standing on a slope of
   the roof) as a section roof option, and the shachi ornament (close level). Draw the moat with
   the water tools; pairs with the existing `d-tky-castle-moat` corner turret.
2. **Village shrine on stone steps** `d-rj-village-shrine`: a torii at the foot, a long flight of
   stone steps up a slope between old sugi, a small worship hall and main hall under copper or
   bark-shingle irimoya roofs, stone lanterns, guardian dogs; true size. Snaps to a footpath
   facing up the steps (like the antler arch, `B.archSpot`).
3. **Gassho village house** `d-rj-gassho-house`: one large gassho house with its fire pond and
   kura, at true size (a design, so a map has one even without the snow pack).
4. **Hot-water field** `d-rj-yubatake`: a rectangular field of timber channels (seven or so long
   wooden troughs) running down a slope into a pool, steam rising, a stone rail round it, a
   lantern pavilion at one end; true size.
5. **Fire lookout and bell** `d-rj-fire-lookout`: the steel ladder tower with its bell and the
   fire-brigade shed; true size. (Also scattered by `biome.hinomi`.)
6. **Wooden station of a local line** `d-rj-wood-station`: the `rj-station-wood` building with
   its forecourt, a bus stop and a bicycle shed; true size.
7. **Breakwater lighthouse** `d-rj-breakwater-light`: a short round white (or red) tower on the
   end of a breakwater armoured with tetrapods; true size. (A sibling of `d-oki-lighthouse`,
   which stands on a headland.)
8. **Rice terraces viewpoint** (optional, after phase 1b): a hillside of terraced paddies as a
   park layout or a farm design, since terraces need terrain grading.

Better GFX: close-level versions of all of them (the keep's bracket sets, tile ridges, shachi and
window bars; the shrine's ropes, lanterns and dogs; the gassho thatch eaves and gable windows; the
hot-water field's timber troughs and steam; the lookout's ladder, bell and platform; the station's
canopy brackets and benches; the lighthouse gallery and the tetrapods).

## Better GFX (the close level, every new thing)

- **Thatch**: a thick eave edge with cut-straw texture, a ridge of bundled thatch or a tiled cap
  with cross pieces; moss patches; the gassho gable boards and windows.
- **Tin over thatch**: corrugations, rust at the eaves, the ridge capping.
- **Kura**: namako tile skirt in relief, the iron-shuttered window, the heavy door, the floating
  roof on its posts.
- **Machiya**: lattice bars in relief, mushiko slats, the hisashi brackets, udatsu walls with
  their small tile caps, dashi-bari beam ends.
- **Paddies**: levees as soft raised strips with grass, water gates, the concrete channel with
  its slab bridges, rice plants as instanced tufts in rows (close level only), rice-drying racks
  (hazakake) in the stubble season.
- **Gangi**: posts, brackets, rafters and the board or tin roof; the concrete version's columns.
- **Snow base, snow stops, car shelter, oil tank**: base seams and doors, the stop brackets, the
  shelter frame and polycarbonate, the tank's legs and pipe.
- **Snow shed**: concrete columns, beams, the roof slab, lights; arrow poles' arrows and
  brackets; melt-pipe nozzles.
- **Onsen**: wooden balconies and railings, the karahafu curve, steam plumes animated, foot-bath
  benches, the gas lamps.
- **Port**: tetrapods instanced (dense enough that no core shows), the funaya's slipway and boat,
  net piles, floats, crates, the ice chute, the fish market's open steel frame.
- **Diesel railcar**: the cab ends, window band, door seams, roof exhaust and radiators, bogies;
  the wooden station's canopy and benches.
- **Trees**: sugi bark and layered foliage, bamboo culms and leaf sprays, persimmon fruit,
  weeping cherry and willow curtains.
- **Vehicles**: kei truck, small tractor.
- Close screenshots (`gfx-rj-*`) of each, looked at before calling a phase done.

## Textures (pattern sheet, `paintSheet`)

- `kayabuki` (roof): combed straw lines down the slope, darker bands where old, moss green in
  patches; palette `@kaya`.
- `kuro-shikkui` (wall): polished black plaster with a soft sheen and faint trowel marks; the
  painter keeps the highlight so it does not read as a flat black box.
- `namako` (wall): grey square tiles set diagonally or square, each joint a raised white plaster
  ridge (half-round), at good resolution.
- `tsuchikabe` (optional wall): ochre clay with straw flecks, for barns and old sheds.
- Corrugated tin (roof, close level) over the existing `standing-seam-metal` palette for the
  tin-over-thatch roofs.

## Menus, ids and helpers

- **Region:** rural Japan is not one place. Add `'Nationwide'` at the front of
  `PACK_REGIONS.Japan` (as the United States has) and file all six there (the user's choice):
  `place('Nationwide', '', ['rj-satoyama', 'rj-oldtown', 'rj-onsen', 'rj-port', 'rj-snow', 'rj-roadside'], JP)`.
- **Pack ids:** `rj-satoyama`, `rj-oldtown`, `rj-onsen`, `rj-port`, `rj-snow`, `rj-roadside` (not `jp-…`, which
  is the prefix of the shared Japan-wide types). Colours: `#6f9a4a` (paddy green), `#3a2e24`
  (dark timber), `#c86a4a` (onsen lantern), `#2f6f9a` (sea), `#e8eef2` (snow), `#d8a23a` (roadside sign yellow).
- **Fill helpers** (checked against every `PF` const in defaults.js: OT CNE NYB NYO NYT JHT JHV
  JTV BBR BTD BDT DCR DCD DCF CHF CHB CHL NFQ NSG NGD SMW PNW DSW SGF CNU RFL LAF SDD TKR TKS TKE
  TKM TKB OKT OKN OKV OKCO; none collide): `const RJS = PF('rj-satoyama'), RJO = PF('rj-oldtown'), RJH = PF('rj-onsen'), RJP = PF('rj-port'), RJY = PF('rj-snow'), RJR = PF('rj-roadside')`. (`RJR` checked: no collision.)
- **Shared look helpers:** `MINKA` (old farmhouse: irimoya, `deepEaves`, `jp-plaster-timber`,
  `jpGarden: 'traditional'`, `kura` 0.8, `farmYard`), `MACHIYA` (`streetWall`, `flush`,
  setbacks 0 / 0 / 4, `jp-lattice`, `mushiko`, `lowUpper`, noren), `SNOWHOUSE` (`roofPitch` 1.25,
  metal roof, `snowStops` 0.5, no front fence). Check they do not collide with the existing
  helpers (WHOUSE, SROW, WWALL, PLANT, ROW, WEST, LODGE, BROW, DROW, DBOX, GANG, QWALL, SHOT, OWN,
  JWALL, JROW, OKHOUSE, OKWALL, OKTILE, VHOUSE, VOLD, VBLOCK) before building.
- **Type prefixes:** `rjs-`, `rjo-`, `rjh-`, `rjp-`, `rjy-`, `rjr-`; shared `jp-roadside-*`,
  `jp-school`, `jp-shrine-small`, `jp-temple` (none in use).
- **Defaults list:** `MB.defaults.ruralJapanPacks = ['rj-satoyama', 'rj-oldtown', 'rj-onsen', 'rj-port', 'rj-snow', 'rj-roadside']`.
- **Auto-zone presets** (id, name):
  - `rjs-res-estate` "Satoyama Farm Villages · residential · estate (farmhouse compounds)"
  - `rjs-ind-low` "Satoyama Farm Villages · industrial · low (paddy farms)"
  - `rjs-com-high` "Satoyama Farm Villages · commercial · high (the bypass)"
  - `rjo-com-low` "Castle & Post Towns · commercial · low (machiya shops)"
  - `rjo-com-medium` "Castle & Post Towns · commercial · medium (kura-zukuri street)"
  - `rjo-res-estate` "Castle & Post Towns · residential · estate (samurai quarter)"
  - `rjh-com-medium` "Onsen Towns · commercial · medium (wooden ryokan)"
  - `rjh-com-high` "Onsen Towns · commercial · high (concrete ryokan)"
  - `rjp-res-medium` "Fishing Port Towns · residential · medium (boathouses)"
  - `rjp-ind-medium` "Fishing Port Towns · industrial · medium (fish market and ice plant)"
  - `rjy-com-low` "Snow Country · commercial · low (gangi shop street)"
  - `rjy-res-estate` "Snow Country · residential · estate (gassho village)"
  - `rjy-res-low` "Snow Country · residential · low (raised-base houses)"
  - `rjr-com-high` "Regional Roadside Town · commercial · high (the bypass)"
  - `rjr-res-low` "Regional Roadside Town · residential · low (siding houses)"
- **New trades** (sign colours and shop interiors): `rice`, `sake`, `miso`, `tea`, `crafts`,
  `lacquer`, `sweets`, `eggs` (onsen eggs), `fish`, `seafood-bowl`, `dried-fish`, `hardware`.
  Existing: `general`, `liquor`, `gifts`, `soba`, `takeout`.
- **Pack keys new in this plan:** `channels`, `hinomi`, `wayside`, `arrowPoles`, `meltPipes`,
  `snowBanks`, `forestRows`, `ground: 'paddy'`, `season` (paddy look).

## Time periods

TIME_PERIODS_PLAN.md is not built; years are given per type for when it lands. The rough eras:
- **Before 1868 (Edo):** minka, gassho houses, samurai houses, machiya, post-town inns,
  temple and shrine; thatch on almost all farmhouses; kawara on town houses.
- **1868–1925 (Meiji, Taisho):** kura-zukuri shops (Kawagoe after 1893), silk mills and
  breweries in brick and timber, Western-style bank fronts, the funaya rebuilt in tile
  (1880–1950), wooden ryokan rebuilt (Ginzan after the early-Taisho flood, Kinosaki after 1925).
- **1925–1960:** wooden stations, concrete bathhouses and town offices (Kinosaki's 1930s
  rebuild), the first concrete fish markets; tin goes over thatch.
- **1960–1990:** land consolidation of paddies into 30 a plots; postwar farmhouses with big
  glazed-kawara irimoya roofs; concrete ryokan slabs; prefectural housing; snow-melt pipes (1961
  on); raised-base houses and Hokkaido no-fall roofs (1970s on); the roadside strip begins;
  ski-resort hotels and pensions.
- **1986–1995 (bubble):** ski-resort condo towers, resort mansions in onsen towns, roadside
  stations (from 1993).
- **1995–:** siding houses with metal roofs, home centres and drug stores on the bypass, closed
  ryokan weathering, new low resort hotels.

## Order

Each phase: data, engine work, migration, test, screenshots, suite, push (REGION_PACK_GUIDE.md
section 1). Save versions follow whatever is current when building (80 today).

1. **Satoyama Farm Villages** (built as save 93, see As built; planned as save 86; 81 went to New York's lamps, 82 to its slate sidewalks, 83 to Boston's back porches, 84 to the French Quarter's brick banquettes, 85 to LA's dingbats and Craftsman porches). Data for `rj-satoyama`; engine: `type.roofPitch`,
   `kayabuki` + `@kaya` + its painter, tin-over-thatch colours, crop `rice` and character
   `paddy` (flat fields, levees, channels, one season), `farmYard`, `gatehouse`, fence
   `stone-terrace`, `biome.channels`, `hinomi` + `fire-shed`, ground `paddy`, trees sugi, hinoki,
   bamboo, persimmon, konara oak, red pine, tea bush, the kei truck and small tractor; shared
   `jp-school`, `jp-shrine-small`, `jp-temple`, `jp-roadside-*`; park layouts `shrine` and
   `graves`; menus (`Nationwide` region). Migration: `addPacks(w, ruralJapanPacks)` pattern for the
   first pack and the shared types. Test tests/rj-satoyama.mjs: every zone builds two or more of
   the pack's own or recycled types; `CAPS` checked; paddy farms on a long lone street (farms need
   `FARM_DEPTH` 180), more than 60% with a farmstead; thatch and steep roofs present; kura on
   most estates; `clashAudit`.
1b. **Terraced paddies** (no save version if no new types: a farm option). Terrain grading per
   field on a slope, risers as banks or `stone-terrace`; tests/rj-terraces.mjs on a sloped test
   map. Can be deferred if it proves heavy; flat paddies stand alone.
2. **Castle & Post Towns** (built as save 94, see As built; planned as save 87). Data for `rj-oldtown`; engine: `kuro-shikkui`, `namako`,
   `mushiko`, `lowUpper`, `overhang`, `udatsu`, `heavyRidge`, `kuroita-bei`, `jp-lantern`, props
   `sakabayashi` and fire buckets, trees weeping cherry and weeping willow; the gravel street
   surface. Test tests/rj-oldtown.mjs (the 10.5 m sub-cap on historic types; street wall
   continuous on commercial low; mushiko on machiya).
3. **Snow Country** (built as save 95, see As built; planned as save 88). Data for `rj-snow`; engine: `snowBase`, `snowStair`, `snowStops`,
   `windLobby`, `sidewalkCanopy: 'gangi'`, `gableWindows`, `orient`, props `car-shelter`,
   `oil-tank`, salt dome, fence `snow-fence`, `arrowPoles`, `meltPipes`, `snowBanks` (a pack
   option, default off: the user's choice), the
   `snowShed` road flag, trees larch, Sakhalin fir, beech. Test tests/rj-snow.mjs (gassho at
   near 60°; raised bases under 1.8 m; gangi continuous along a gangi street; arrow poles placed;
   snow sheds clear of poles).
4. **Fishing Port Towns** (built as save 96, see As built; planned as save 89). Data for `rj-port`; engine: `boathouse`, `tetrapod`,
   `jp-stair-lane`, port props, `ice-chute`, black pine windbreak on coast types; boats: a
   simple Japanese FRP fishing boat drawn inline (white hull, sheer, small wheelhouse aft, mast
   and lamps) as yard boat `jp-fishing` (the user's choice; BOATS_PLAN.md can replace it later). Test tests/rj-port.mjs (funaya on the water edge
   with a boat inside; tetrapods on breakwater lines; market shed on the quay).
5. **Onsen Towns** (built as save 97, see As built; planned as save 90). Data for `rj-onsen`; engine: `steam`, `ashiyu`, `crownRoof`,
   `karahafu`, `woodBalcony`, river-side `waterfront` placing, ropeway station type. Test
   tests/rj-onsen.mjs (wooden ryokan ≤ 15 m; slab ryokan only on `minLot`; steam present).
5b. **Regional Roadside Town** (built as save 98, see As built; planned as save 90). Data for `rj-roadside`: the `jp-roadside-*` types
   fill its commercial zones; its own `rjr-` types fill housing, offices and industry (siding
   houses with carports, prefectural blocks, machinery dealer, self-storage, logistics sheds,
   batting centre). Test tests/rj-roadside.mjs (big car parks on every roadside type; every zone
   builds two or more types; CAPS; clashAudit).
6. **The local line** (built as save 99, see As built; planned without a save version or as 90). `TRANSIT_CARS['jp-dmu']` with `diesel`, passing loops, `rj-station-wood`, `rj-halt`,
   snow sheds over track, export. Test tests/rj-local-line.mjs (one track, loop at a flagged
   station, crossings `jp`, no overhead).
7. **Landmarks** (built as save 100, see As built; planned as save 92): castle keep, village shrine, gassho house, hot-water field, fire
   lookout, wooden station, breakwater lighthouse; `ruralJapanLandmarks` with a migration.
   tests/rj-landmarks.mjs (placed, facing right; the shrine snaps to a footpath up its steps).
8. **Better GFX pass** (first part built as save 101, see As built): close versions of everything in the Better GFX list; new close tree
   models (sugi, bamboo, weeping forms, persimmon); close shots `gfx-rj-*`. tests/rj-close.mjs.

Each phase also: a row in tests/README.md, `?v=` bump on every script tag, WORLD_FORMAT_V1.md
for new resolved fields (`roofPitch`, `snowBase`, `boathouse`, the railcar, `snowShed`), the
plan's **As built** section, and REGION_PACK_GUIDE.md section 9 notes for new shared flags.

## As built

**Phase 1, Satoyama Farm Villages (save 93, 2026-12-17).** `rj-satoyama`, filed Japan > Nationwide.
- Types (27 own + 11 recycled, 29 own with the tea farm and factory of save 108; every zone two or more): `rjs-minka`, `rjs-headman`, `rjs-farm-house`,
  `rjs-new-house`, `rjs-tin-cottage`, `rjs-two-gen`, `rjs-municipal-row`, `rjs-pref-housing`,
  `rjs-apato`, `rjs-general-store`, `rjs-coop-store`, `jp-roadside-station`, `rjs-soba-house`,
  `jp-roadside-store`, `rjs-coop-office`, `rjs-post-office`, `rjs-community-hall`, `rjs-town-hall`,
  `jp-school`, `jp-shrine-small` (a torii section in front, `type.torii`), `jp-temple` (behind a
  gatehouse), `rjs-paddy-farm`, `rjs-orchard`, `rjs-rice-shed`, `rjs-timber-yard`, `rjs-rice-silo`,
  `rjs-food-plant`; recycled via `also()`: tkr-wooden-house, tkr-apato, jp-konbini, tkr-famires,
  okt-shopping-center, tkb-home-center, tke-pachinko, jp-koban, tkr-clinic, tkr-builders-yard,
  okv-feed-plant.
- Roofs: `type.roofPitch` (view3d pitchedRoof's multiplier; minka 1.4, headman 1.25, soba house
  1.3); roof material `kayabuki` (palette `@kaya`, painter + relief, GRAIN/SHARP, a 42 cm cut edge
  along the eaves via `roofCtx.thatch`); `type.roofColors` (buildings.js, any type) gives the
  tin-over-thatch cottage its red, blue or green paint (`@tin-thatch`).
- Farms: character `paddy` (B.FARMS); buildings.js farmstead's Japanese branch (any `rj-` pack):
  a minka farmhouse under a tile irimoya, a corrugated rice-drying shed for the barn, no silo.
  furniture.js farmyard: one `season` per farm (flooded, green, gold, cut); paddies about 16 x 22 m
  between 1.2 m grass levees, `ricerow` props (rice hills) or `hazekake` drying racks; persimmon
  orchards (`persimmons`) on rj- orchards; kei trucks, no hay wagons, no fence, no customer cars.
- Yards: `type.farmYard` (garden.js japaneseYard): packed-earth work yard (patio mat `earth`) across
  the front, a `woodpile` against the house, a `hazekake` along one edge. `type.kura` may be a share.
  `type.gatehouse` (buildings.js gatehouse): a gable-roofed nagaya-mon section across the front with
  the gateway through it; `r.gatehouse = {poly}`; garden.js keeps it clear.
- Fence `stone-terrace`; ground ramp `paddy`; the rice silo reuses `elevator: true` (no lettering
  for rj- packs).
- Trees: sugi, hinoki, bamboo (close model `Gen_Bamboo`, shrubgen.js), persimmon, konara-oak,
  japanese-red-pine; shrub tea-bush (close: Gen_Boxwood). Windbreak: sugi.
- Test tests/rj-satoyama.mjs; shots `satoyama-*`.
- **Deferred to later phases:** `biome.channels` and paddy water channels, `hinomi` + `fire-shed`,
  the small tractor, park layouts `shrine` and `graves`, terraced
  paddies (1b).
- Terraced paddies (phase 1b, built 2026-12-17, no save version: a farm behaviour): a paddy
  farm's rice block on painted ground sloping 4 in 100 or more (furniture.js `TERRACE_SLOPE`) is
  cut into strips along the contour (the block's steeper axis), each deep enough for a riser of
  about 1.1 m (5.5-16 m) and 24 m long, each level at the painted ground's mean over it
  (`field.z`, listed in `yard.terraced` with its world outline; its rice rows and drying racks
  carry `z`). terrain.js `gradeTerraces` (both the base pass and the 2 m detail pass) sets the
  ground inside each terrace to its level and lowers it to that level within a mesh step and a
  half round it, so no triangle of the ground pokes through; a terraced farm reached by any regrade
  is regraded whole. view3d.js `terracePaddy` draws each terrace as a flat sheet, a grass levee
  rim round it, and a riser on every side where the ground falls away (an earth bank, or a
  fieldstone wall on one farm in three). Test tests/rj-terraces.mjs (hill farms terrace, flat ones
  don't; strips narrow, risers at most 2.2 m; ground never above a terrace; risers drawn; clash
  audit); shots `rj-terraces-*`. Curved terraces (2026-12-18, no save version): the strips now
  follow the contour exactly. The block's painted ground is sampled on a grid (0.5 m across the
  slope, 1 m along it, each column's profile a running maximum), cut at levels `dz` apart (1.1 m,
  or the old 5.5-16 m strip depth times the block's mean slope), and each band between two levels
  is a terrace whose edges are where the ground crosses them column by column: it bends with the
  hill, narrows where it steepens and pinches out at the block's edge (2.5 m of paddy at least),
  cut into paddies about 24 m long by cross levees. `field.lo` / `field.hi` (and the same on
  `out.terraced`, with `band` and `run`) are its two edges; the rice rows run across it from levee
  to levee; view3d.js `terraceCurved` draws the sheet as a strip of quads and a rim and riser
  along every segment of its outline; the map draws its outline (`F.yardShapes`). The test now
  also wants some terraces bent.
- Hillside tea farm (save 108, 2026-12-17; the non-paddy crop on a slope): type `rjs-tea-farm`
  (Satoyama industrial/low:1, character `orchard`, `crop: 'tea'`: a type's one crop, read by
  furniture.js farmyard), migration 107 -> 108 fills Satoyama's zones. Its fields (chabatake) are
  clipped tea hedges, 1.4 m wide and 0.8-0.95 m high, 1.8 m apart on bare ground; on a slope
  (2 % or more) the rows run along the contour, across the block's steeper axis, each hedge
  following the ground rather than terraced (as most hillside tea is). view3d.js yardProp
  `tearow` sweeps a rounded section (straight sides, a domed top in the lighter flush) from
  station to station every 2.5 m, each at the ground; `frostfan` a 6.5 m steel pole with a
  control box, a motor and a three-bladed fan in its guard tilted down 30 degrees along the rows,
  in the gap after every twelfth row and about every 30 m along it. Test tests/rj-terraces.mjs
  (a hill farm rebuilt as one: rows along the contour, inside the lot, fans); shots `rj-tea-*`.
  With it (the same save) the tea factory, `rjs-tea-factory` (Satoyama industrial/medium:2, a
  long low corrugated shed, `workshop`): `odds.ridgeVent` (buildings.js, its own roll) gives it
  feature `ridge-vent`, a louvred box along the middle of the ridge under a low gabled cap in the
  roof's colour (view3d.js `ridgeVent`), and most have the slim dryer flue (`odds.smokestack`).
  Test tests/rj-satoyama.mjs; shot `satoyama-tea-factory`.
  And the town petrol station, `jp-town-gas` (save 108, Satoyama commercial/low:0.8 and the
  ports' commercial/low:0.5, `bigLot`: a double lot is wide but no deeper, 28 x 20 m in Satoyama,
  16 x 16 m in a port): a small shop to one side, its forecourt down the other (the type's 14 m
  driveway strip) under the pump canopy beside the shop (view3d.js `SIDE_GAS`, `gasCanopy`, shared
  with the tests as `V3.gasCanopy`): from 1 m inside the lot's front to the shop's back, two islands
  where the strip is 11 m or more, one where it is narrower, none under 7 m; the hanging
  dispensers as the roadside station's. Test tests/rj-satoyama.mjs (canopy in the lot, clear of the
  shop and the yard); shot `satoyama-town-gas`.
  Like the terraces the rows lie on the block's axes, so on a diagonal fall they only roughly
  follow the contour. The same night a terraced paddy stopped being deeper than its step
  (`Math.ceil` where it was rounded, so no riser tops about 1.1 m by much).

**Phase 2, Castle & Post Towns (save 94, 2026-12-17).** `rj-oldtown`, filed Japan > Nationwide.
- Types (20 own + 10 recycled): `rjo-samurai-house`, `rjo-merchant-villa`, `rjo-machiya-house`,
  `rjo-rebuild`, `rjo-nagaya`, `rjo-mansion`, `rjo-machiya-shop`, `rjo-post-inn`, `rjo-kura-shop`,
  `rjo-taisho-front`, `rjo-brewer`, `rjo-dept-store`, `rjo-old-bank`, `rjo-chamber`,
  `rjo-kura-museum`, `rjo-city-hall`, `rjo-workshop`, `rjo-brewery`, `rjo-miso-works`,
  `rjo-silk-mill`; recycled: tks-merchant-house, tkr-house, tkr-apato, rjs-pref-housing,
  tke-business-hotel, okt-shopping-center, tks-shop-office, tkr-arterial-office, tks-machi-koba,
  tkb-warehouse. Lots are `[width, depth]` (machiya plots 6.5 x 18).
- Engine: wall materials `kuro-shikkui` and `namako` (painters, GRAIN/SHARP, material colours);
  window `mushiko` and `type.upperWindows` (a style for the front's upper floors);
  `type.hisashi` (a pent roof the width of the front over the ground floor); `type.udatsu` (the
  share with plastered firewalls rising past the eaves at the front's ends); `type.heavyRidge`
  (a stacked ridge with end tiles); `type.eavesFront` (buildings.js ridgeOf: the ridge along the
  street whatever the plot's shape); `type.sakabayashi` (the brewer's cedar ball beside the door);
  fence `kuroita-bei`; lamp `jp-lantern` (via `biome.shopLamps`); trees weeping-cherry,
  weeping-willow; trades crafts, sweets, miso, tea, lacquer.
- Test tests/rj-oldtown.mjs; shots `oldtown-*`.
- Fire buckets (2026-12-17, no save version): one machiya, kura shop or post-town inn in three
  stacks red fire buckets upside down, three, two and one, on a low wooden stand against its
  front at the end away from the door (view3d.js `fireBuckets`, `FIRE_BUCKETS`, a type-id set;
  the roji pots keep clear of it, `bucketSpan`; `V3.facadeOf(b).street`). The lanes leave half
  a metre between the wall and the roadway (`frontSpot`, shared with the onsen bun steamer).
  Test tests/rj-oldtown.mjs; shot `oldtown-fire-buckets`.
- Water channels (2026-12-17, no save version; the plan's `biome.channels`, built as a pack-id
  table in view3d.js, `CHANNEL_PACKS`, so no pack default changes): on a street with a shoulder of
  0.45 m or more (`jp-lane`) fronted by Castle & Post Towns or Satoyama lots (not industrial), a
  water channel is set in the shoulder down one side, outside the edge line: granite coping and
  dark water in the old town, plain concrete in the farm villages. The side is the one the pack's
  own lots front (`streetPack(seg, side)`), or a seeded one. A flat stone slab bridges it at each
  door facing the street on that side, and a run of slabs wherever a drive, farm gateway or lot
  entrance crosses (furniture.js `F.mouthsOn`). `V3.channels()` lists them for the tests. Tests
  tests/rj-oldtown.mjs, tests/rj-satoyama.mjs; shots `oldtown-channel`, `satoyama-channel`.
  Found doing it: a house built flush to a lane with no sidewalk ran its door steps out over the
  shoulder and the edge line on to the road (liftedDoors kept the full flight wherever the lot left
  under half a metre, meant for a city's row houses stepping down on to a sidewalk); the flight is
  now held to the room before the roadway's edge (`streetRoom`), a sidewalk counting as room.
- Dashi-bari (2026-12-17, no save version; built as a type-id table in view3d.js, `OVERHANG`
  (`rjo-post-inn`: 0.6 m), not a new type key, so no type default changes): a post-town inn's
  upper floor oversails the street: its front wall stands 0.6 m forward (drawn with the same
  wall material), the upper windows move out on to it, a sill beam forms its underside and the
  ends of the floor beams show under it every 1.8 m or so; the pent roof is left off, and the
  eaves deepen to 1.0 m to cover it. The footprint, lot and yard are unchanged (it is the
  ground floor's outline). `V3.facadeOf(b).street` lists `dashi-bari`. Test tests/rj-oldtown.mjs;
  shot `oldtown-inn-close` (eye height in the lane).
- Paddy channels (later the same night, no save version: a farm behaviour): a flat rice block of
  two or more paddy columns carries a concrete irrigation channel down its middle levee, beside
  each paddy of the column before it (furniture.js farmyard prop `channel`; view3d.js yardProp
  draws a concrete U set in the ground in 2 m pieces that follow it, dark water between walls a
  hand high). Terraces have none (they are fed down their risers). Test tests/rj-satoyama.mjs;
  shot `satoyama-paddy-channel`.
- Low upper floor (later the same night, no save version; buildings.js `LOW_UPPER`, a type-id
  table: `rjo-machiya-house` and `rjo-machiya-shop`, 2.3 m): a two-storey machiya's top storey is
  2.3 m under eaves brought down with it (resolve sets `r.lowUpper` and the lower `r.height`); its
  windows are sized and set to that height (view3d.js `lowTop`), the udatsu and the oversail take
  the wall's real top (`part.b`). Test tests/rj-oldtown.mjs (every two-storey machiya low; the
  facade audit keeps every window head under the soffit).
- **Not done:** nothing from this phase's list.

**Phase 3, Snow Country (save 95, 2026-12-17).** `rj-snow`, filed Japan > Nationwide.
- Types (24 own + 13 recycled): `rjy-gassho`, `rjy-farmhouse`, `rjy-raised-house`,
  `rjy-hokkaido-house`, `rjy-steep-house`, `rjy-two-family`, `rjy-row`, `rjy-apartments`,
  `rjy-resort-condo` (bigLot, 12-20 storeys), `rjy-gangi-shop`, `rjy-ski-shop`, `rjy-gangi-block`,
  `rjy-pension`, `rjy-ski-hotel`, `rjy-post-office`, `rjy-community-centre`, `rjy-town-hall`,
  `rjy-farm`, `rjy-plough-shed`, `rjy-road-depot`, `rjy-dairy-barn`, `rjy-dairy-plant`; recycled:
  tkr-apato, rjs-pref-housing, jp-konbini, okt-shopping-center, jp-roadside-store,
  tke-business-hotel, rjs-coop-office, tkr-clinic, jp-shrine-small, jp-school, tkr-arterial-office,
  rjo-brewery, rjs-rice-silo.
- Engine: the gassho roof is `roofPitch` 2.4 (a gable rises span x 0.36 x pitch: 2.4 is 60 deg,
  the plan's 1.9 was 54); `type.gableWindows` (shoji in up to three tiers narrowing up each
  gable); `type.snowBase` with `foundation: 1.75` (a concrete base, under 1.8 m, a steel shutter
  and a store door in its front at the end away from the stair, liftedDoors giving the stair);
  `type.snowStops` (a rail on brackets up the slope from both eaves); `type.windLobby` (a glazed
  box over the front door, `V3.windLobby`, kept clear by garden.js and treegen.js);
  `type.oilTank` (`V3.oilTank`, on legs by a side wall near the back); `type.gangi`
  ('timber' lean-to on posts, 'concrete' slab on columns) in a 1.8 m front setback on the lot's
  own land, so neighbours' arcades join; `biome.shopLampKerb` (with no sidewalk the shop-street
  lamps stand at the road's edge, clear of the arcades); `biome.arrowPoles`
  (furniture.js `arrowPolesOn`, every 15 m staggered, not on shop streets, clear of poles, trees
  and drives); `biome.meltPipes` (the rust-orange stain down the middle of the town streets);
  trees japanese-larch, sakhalin-fir, beech. `V3.facadeOf(b).snow` lists what was drawn.
- Test tests/rj-snow.mjs; shots `snow-*`.
- Car shelter (later, the same night): a Hokkaido or steep-roof house (view3d.js `SNOW_SHELTERS`, a
  type-id set) covers its parking pad 60% of the time with a car shelter built for the snow: four
  heavy posts, deep beams, a steep corrugated steel gable running front to back, open at the
  house end; none where it would meet the wind lobby or the oil tank (`V3.carportOf(b).snow`).
  Shot `snow-car-shelter`.
- Salt dome (the same night): a road depot (furniture.js `SALT_DOMES`, a type-id set) keeps a salt
  and grit dome out back behind the plough sheds, 5 to 12 m across as the lot allows: a low
  concrete ring wall, a shingled dome rising to a point, a gabled entrance toward the lane (yard
  prop `saltdome`, on the 2D map as a circle). Shot `snow-salt-dome`.
- Round silo (the same night): a Hokkaido dairy barn (furniture.js `SILO_BARNS`) gets a round
  silo, 11 to 15 m tall, concrete or brick-red staves in hoops under a steel dome with a vent, its
  door chute and ladder toward the barn: beside the barn on the side away from the lane where it
  fits, else behind it (yard prop `farmsilo`). Shot `snow-silo`.
- **Not done:** snow sheds on mountain roads (built later as the road type `jp-snowshed`, save 102, see phase 8), snow banks (seasonal, left out like the winter boards). `type.orient` (the
  gassho gables facing north-south whatever the street) built later the same night: buildings.js
  `orientNS(type)` (`type.orient: 'ns'` or `ORIENT_NS`, a type-id set: `rjy-gassho`); on a street
  running east-west computeFootprint trades the type's width and depth so the long side runs
  north-south, and the ridge goes along whichever side runs nearer north-south (`ridgeOf`'s
  `along`, as `type.eavesFront` uses it). Test rj-snow (every gassho ridge north-south on its
  east-west streets). (A covered `snowStair` built later the same
  night: view3d.js `coveredStair`, `COVERED_STAIRS` a type-id set (the raised house and the
  two-family), 0.6 of them: a lean-to of clear polycarbonate on a steel frame from the wall over
  the door out past the foot of the flight, two posts at its outer corners, a gutter, a handrail
  down each side on stanchions standing on the landing and the bottom step; left off where a post
  would stand within 40 cm of the drive. facadeOf `.snow` 'covered-stair'; facadePart
  'stair-roof'. Test rj-snow; shot `snow-covered-stair`.) Snow fences, the same night:
  furniture.js `snowFencesOn(seg)` (`SNOW_FENCE_PACKS`, a pack-id set: `rj-snow`), on the side of a
  street facing the winter wind off the Japan Sea (its outward normal within 70 degrees of north-
  west; none where the road runs that way), only where that side has no zone and no lot within 6 m,
  3 m past the road's edge, a post every 4 m, broken at driveways, other roads, water and the
  junctions, runs of three posts or more; view3d.js `snowFenceGeo`: H-section posts 4.6 m tall
  with a raking strut behind each, five louvred boards from 1.2 m up tipped toward the road, a cap
  rail. Test tests/rj-snowfence.mjs; shots `rj-snowfence`, `rj-snowfence-close`.

**Phase 4, Fishing Port Towns (save 96, 2026-12-17).** `rj-port`, filed Japan > Nationwide.
- Types (23 own + 10 recycled): `rjp-net-owner`, `rjp-hill-house` (foundation 1.2 on the slope),
  `rjp-shore-house`, `rjp-rebuild`, `rjp-funaya`, `rjp-fisher-row`, `rjp-mansion`,
  `rjp-seafood-shop`, `rjp-minshuku`, `rjp-coop-shop`, `rjp-hotel`, `rjp-business-hotel` (6-8
  floors: the station-front hotel is over the 30 m cap), `rjp-coop-office`,
  `rjp-harbour-office`, `rjp-branch-office`, `rjp-research`, `rjp-port-office`, `rjp-net-shed`,
  `rjp-boatyard`, `rjp-fish-market`, `rjp-ice-plant` (no stack), `rjp-cold-store`,
  `rjp-processing`; recycled: tkb-fisher-house, rjs-pref-housing, rjs-general-store, jp-konbini,
  tkr-clinic, jp-shrine-small, rjs-town-hall, tkr-arterial-office, tkb-shipyard.
- Engine: `type.boathouse` (furniture.js `boathouse`: a concrete slipway from the back wall down
  the bank, in metre steps riding over it, to a jp-fishing boat afloat at its foot; the back wall's
  open bay via `backDoors` `open`); `type.breakwater` on the fish market (an 8 m concrete
  breakwater 30-100 m out, tetrapods in two rows on the sea side and round the end, a lighthouse,
  bollards, fish crates, an ice box, up to three boats moored on the harbour side); boat style
  `jp-fishing` (white FRP hull, wheelhouse aft, mast and radar bar, blue gunwale band, squid
  lamps on 30%); rj- boatyards get a white kei truck, no mast rack, jp boats 5.6-9 m on jack
  stands; trades `fish`, `dried-fish`, `seafood`; buildings.js typeFor falls back on the zone's
  other types where a row run left only waterfront types on a dry lot (a bug in every pack).
- Net drying racks (later the same night): a net shed with a front court (furniture.js
  `NET_SHEDS`, a type-id set, so no migration) stands one or two `netrack` yard props at the end
  away from the gate: timber corner posts, a top rail, a net slung down both sides to the ground,
  orange floats along the foot. Shots `port-netshed`, `port-netrack`.
- Seaside black pines (the same night): a house, row or inn of the pack whose lot runs down to
  the sea (treegen.js `SEA_PINES`, a type-id set; `TG.seaPines(b)`) plants black pines in a row
  parallel to the street at the lot's last dry depth, each crown inside the lot, clear of the
  house; garden.js lays that back yard in gravel, not concrete. On the narrow fisher-row lots that
  is one or two pines each. Net sheds stand too close to the water to keep one. Shot `port-pines`.
- Ice chute (the same night): an ice plant (view3d.js `ICE_PLANTS`, a type-id set) runs a covered
  steel chute out of its front wall at the top floor's line, on a stretch clear of windows, the
  door and the dock doors, sloping 7 m down over the court to a lorry's height on one braced leg
  (recorded as a wall part, `ice-chute`, for the facade audit). Shot `port-ice-chute`.
- Test tests/rj-port.mjs; shots `port-*`.
- Black pine belt (2026-12-17, no save version): greenery kind `pine-belt` (areas.js; treegen.js
  `FILL`): painted anywhere, a dense stand of black pines whatever the pack (about 2.7 a 100 m²),
  grown to twice a garden pine's size, little undergrowth; the 2D map fills it as forest. Shot
  `port-pine-belt` (tests/rj-port.mjs).
- Funaya boat sheds (2026-12-17, no save version): each funaya's boathouse (furniture.js
  `boathouse`, `shed`) runs a boat shed out from its back wall over the slipway and the boat,
  inside the house's width: a lean-to of corrugated sheet from the ground floor's head down to the
  sea end, timber posts every 2 m down both sides standing in the water, cedar boards down the
  sides to a metre over the water, open to the sea (view3d.js `funayaShed`). Shots `port-funaya*`.
- Stair lanes (2026-12-17, no save version): footpath type `stair-lane` (features.js
  `Pa.TYPES`, 2.2 m, concrete, lots keep clear of it): view3d.js `stairLane` steps it up the
  ground, each tread running on until the ground has risen about 0.14 m (0.3-1.5 m, broken at the
  lane's corners), its top at the ground's highest along its run plus 6 cm and its block running
  down into the bank, runs within 3 cm made one level landing, a darker nosing at each step, a
  steel handrail down the middle on posts every 2 m (`V3.stairsOf(f)` for the tests). Test
  tests/rj-stairlane.mjs; shots `rj-stairlane*`. Lots facing a stair lane (2026-12-18, no save
  version: an optional field): a stair lane's `houses: {use, density}` (the inspector's "Houses
  along it, facing the steps") lays out lots down both sides of each leg (features.js
  `Pa.laneLots`; the zone's lot width and depth for that use, clamped 7-13 by 9-16 m; 1.5 m back
  from each bend; beyond each street's corridor and the depth its zones take; clear of every other
  lot, path and blocker), `lot.front` on the lane's edge and `lot.lane {path, use, density}`;
  buildings.js fills them as a zone of that use would (`B.laneZone`), with no driveway or garage
  (buildings.js footprint, furniture.js dress); zones.js lets them give way and features.js lays
  them out again after any street, zone or lot edit. Shots `rj-stairlane-houses*`.

**Phase 5, Onsen Towns (save 97, 2026-12-17).** `rj-onsen`, filed Japan > Nationwide. Prefix
`rjh-` (h for hot spring).
- Types (19 own + 8 recycled): `rjh-owner-house`, `rjh-villa`, `rjh-house`, `rjh-staff-dorm`,
  `rjh-resort-mansion`, `rjh-souvenir`, `rjh-bathhouse`, `rjh-wooden-ryokan` (3-4 storeys x 3.0),
  `rjh-minshuku`, `rjh-slab-ryokan` (6-12 storeys, `minLot` [36, 44]), `rjh-resort-hotel`,
  `rjh-info`, `rjh-coop-office`, `rjh-town-office`, `rjh-civic-hall`, `rjh-pump-house`,
  `rjh-laundry`, `rjh-tank-house` (the plan's tank yard as a building), `rjh-bottling`; recycled:
  tkr-wooden-house, tkr-apato, rjs-pref-housing, jp-koban, tkr-clinic, tkr-arterial-office (the
  plan's `rjo-office` does not exist), rjo-workshop, okn-bus-depot.
- Engine (all view3d): `type.woodBalcony` (a 0.9 m board deck on beam ends along each upper floor,
  `deckRailing` timber rail); `type.crownRoof` (a plastered pavilion under a hipped tile roof on a
  flat roof, not where a roof sign stands); `type.karahafu` (`V3.karahafu`: two posts and a tiled
  roof arched across the front of the door, its ends turned up, a bargeboard following the
  curve); `type.ashiyu` (`V3.ashiyu`: a stone trough between timber benches under a little gable
  roof on four posts, beside the door); `type.steam` (a vent on a flat roof's back corner or a
  louvred box on the ridge, recorded as cityRec 'steam'; each building chunk draws its plumes as
  see-through puffs in their own mesh, `mats.steam`). `V3.frontExtras(b)` lists the curved gable
  and foot bath for garden.js and treegen.js to keep clear. `V3.facadeOf(b)` returns `.steam` and
  `.onsen` (what was drawn). Shop lamps `gas` along the shopping streets.
- Test tests/rj-onsen.mjs; shots `onsen-*`.
- River placing (later, the same night): buildings.js typeFor gives a lot that backs on to the
  water to the inns (`RIVERSIDE`, a type-id set: the wooden and concrete ryokan, minshuku, resort
  hotel and mansion) 85% of the time, and a wooden ryokan with water behind it runs its timber
  balconies along the back wall too, over the river (`facadeOf(b).onsen` 'river-balcony'). The
  test map has a river behind the ryokan street. Shot `onsen-river`.
- Ropeway (2026-12-17, no save version): the ropeway is the existing aerial tram (rail type
  `aerial-tram`: two big cabins, a few tall towers). Its terminals (view3d.js `terminalBuilding`)
  now build, where the pack at the terminal is a Japanese one (`B.leftHandPack`), as ropeway
  stations: tile-clad concrete in cream under a flat roof, ribbon windows, the base station's
  entrance a flat-roofed glass porch, in place of the mountain timber look
  (`V3.terminalsBuilt` for the tests). Test tests/rj-ropeway.mjs; shots `rj-ropeway-*`.
- Gutter steam (2026-12-17, no save version): half the steaming bathhouses also set a steel
  grate in the road gutter in front of their lot, a third of the way along the front, with a
  small wisp of steam off it (view3d.js `steamVent`; `facadeRec.steam` entries with
  `gutter: true`). Test tests/rj-onsen.mjs; shot `onsen-gutter-steam`.
- Bun steamers (2026-12-17, no save version): two souvenir shops in three steam their buns out
  front: a steel burner box on legs beside the door, two or three bamboo steamer baskets under a
  woven lid, a wisp of steam (view3d.js `bunSteamer`, `BUN_SHOPS`; `facadeRec.steam` entries with
  `bun: true`). The lanes leave half a metre between the wall and the roadway, so it is compact
  and hugs the wall. Test tests/rj-onsen.mjs; shot `onsen-bun-steamer`.
- Stone lanes (2026-12-17, no save version; a pack-id table in view3d.js, `STONE_LANES`): the
  pack's narrow streets whose lots are mostly shops (the streets its gas lamps stand on) are
  paved in grey stone over the whole roadway, in courses across it with joints along, a kerb
  course of dressed stones at each edge, and no paint; a junction box stays the crossing streets'
  own. `V3.stoneLanes()` lists them. The cables there were already buried: furniture.js polesOn
  puts the pack's `shopLamps` (gas lamp posts) on those streets and no poles or wires. Test
  tests/rj-onsen.mjs; shot `onsen-stone-lane`.
- Animated steam (2026-12-17, no save version): every steam plume (the bathhouse roofs, the
  gutters, the bun steamers, the hot-water field) now moves: view3d.js `steamMesh` gives each of a
  plume's seven puffs its vent, drift and a phase, and the vertex shader carries it up the plume
  over about five and a half seconds (`STEAM_RISE`, U3.uTime), swelling and thinning, a new one
  rising from the vent as it fades; any one frame still shows the whole plume. An idle view
  redraws at the water's rate while there is steam (`steamShown`). Drawn at every distance, not
  only the close level.
- **Not done:** nothing left from this phase's list.

**Phase 5b, Regional Roadside Town (save 98, 2026-12-17).** `rj-roadside`, filed Japan > Nationwide.
- Types (23 own + 14 recycled): `rjr-new-house`, `rjr-show-house`, `rjr-siding-house`,
  `rjr-rental`, `rjr-pref-block`, `rjr-konbini`, `rjr-coin-laundry`, `jp-roadside-gas`,
  `rjr-ramen`, `rjr-drugstore`, `rjr-bowling`, `rjr-home-center`, `rjr-agency`, `rjr-dental`,
  `rjr-funeral-hall`, `rjr-coop-bank`, `rjr-regional-office`, `rjr-machinery`, `rjr-self-storage`,
  `rjr-logistics`, `rjr-precast`, `rjr-plant`, `rjr-distribution`; recycled: rjs-new-house,
  tkr-apato, rjs-pref-housing, tkr-famires, tke-pachinko, jp-roadside-store, okt-shopping-center,
  okt-car-dealer, jp-roadside-station, jp-koban, tkr-clinic, rjs-town-hall, jp-school,
  tkb-warehouse.
- Commercial high is all `roadside` types (a zone of nothing but roadside types builds them on
  ordinary lots; mixed with others they drop out). The smaller shops and offices carry
  `parking: true` (furniture.js F.pad: a paved car park in front, not a lawn).
- Engine: `type.carport` (with `frontPad`): `V3.carportOf` / view3d `carportOver`, two steel
  posts down one side of the paved front, a frame and a pale polycarbonate roof over the car.
- Test tests/rj-roadside.mjs; shots `roadside-*`.
- Self-storage containers (later, the same night): the self-storage (furniture.js `STORAGE_ROWS`,
  a type-id set) keeps one or two rows of rental containers behind its sheds, long side to the
  street, in one colour per site; a container lying across the lot now draws its end frames at
  its ends (they stood off it before). Shot `roadside-storage`.
- Hanging dispensers (the same night): the roadside petrol station (view3d.js `JP_GAS`, a type-id
  set) hangs its dispensers from the canopy, white boxes with a red band on short stems, two hoses
  each dropping to a nozzle at hand height, yellow bollards at the islands' ends, in place of the
  standing pumps. Shot `roadside-petrol`.
- Batting centre (2026-12-17, save 105): a new type `rjr-batting` (Regional Roadside Town,
  character shop, commercial medium; doc.js migration 104 -> 105 adds it to older maps). A low
  flat-roofed hall at the street with a 14 m car park before it and a 26 m rear setback; behind
  it a 14 m net cage on steel poles every 6 m (`type.nets`, view3d.js `battingNets`,
  `V3.netsOf(b)`), netted on three sides, over the top and above the hall's roof, a round target
  on the back net. The pad (furniture.js `pad`) keeps its back row of stalls and the dumpster
  out from under the cage. Shot `roadside-batting`.
- Recycling (save 107, 2026-12-17): the shared konbini now also fills the old town's commercial
  medium zone (its modern streets) and the onsen towns' commercial low; migration 106 -> 107
  (`fillZones`). Satoyama already builds the roadside station and the big store, Snow Country
  the store, the port and Satoyama the konbini.
- **Not done:** the petrol station recycled outside the roadside pack (it wants a lot of about
  26 x 34 m: the other packs' commercial lots are 14-24 m deep, so it would be squeezed off its
  forecourt; it needs a double-lot rule first, like the konbini's `bigLot`; built later as the
  town petrol station, below), famires and pachinko
  only build where the commercial medium zone cuts a double lot. Found in review, everywhere: trees (yard, pad and
  street) were not kept clear of utility poles and their wires. Fixed later the same night:
  treegen.js `offPoles` (a 40 m grid of furniture.js polesOn's poles and wire spans) shrinks a
  tree whose crown reaches a pole or rises into the lowest wire over it (view3d.js `V3.treeTop`),
  down to 0.6 of its size, or leaves it out; lib-clash.mjs `treeAtPole` audits it (335 such trees
  in the Midwest test before, none after). Parks' and woods' trees too (treegen.js
  `areaOffPoles` on forArea's output, copies so the layout keeps its sizes, redone when the poles
  change; the undergrowth left as it is); `treeAtPole` audits them in a whole-map audit.

**Phase 6, the local line (save 99, 2026-12-17).** Every `rj-` pack gets `transit` = `{ commuter:
'jp-dmu', tracks: 1, gauge: 1.067, sleepers: true, crossing: 'jp', lineFence: false, platform: 44,
station: 'rj-station-wood' }` (defaults.js `RJ_LINE`; migration 98 fills it into older maps).
- Car `TRANSIT_CARS['jp-dmu']`: 20 m x 2.9 m, cream with a green stripe, two doors a side, two to
  a train, `diesel` (railCarBody: an exhaust stack and a radiator housing with grille slats on
  the roof, the engine and fuel tank under the floor, no pantograph; the close-level record
  carries `diesel`).
- Station `rj-station-wood` (no fills; the railway places it): view3d stationBuilding gives it
  cedar boards, lattice windows and a tiled gable or hipped-gable roof (it was always flat tile
  cladding), the name board under the eaves.
- Fixed on the way: a Japanese yard's steel shed now keeps a tree trunk out of its middle, not
  only its corners (garden.js).
- Test tests/rj-local-line.mjs; shots `rj-line-*`.
- Later (save 103): `transit.platforms: 1`: a single-track station has one platform, on the side with
  the shortest walk to a road, which is its building's (rail.js stationLayout `sides`; view3d draws
  only those). Migration 102.
- **Halts** (later, save 103): a station's `halt` (a checkbox in its inspector): its platform as
  long as the train and no longer, one on a single track, no building, gates or departure signals;
  a timber shelter on the platform's back half (view3d.js haltShelter: boarded back and ends, a
  lean-to roof, a bench, a timetable), exported as `resolved.halt` and `shelters`. Shot
  `rj-line-halt`.
- Passing loops (2026-12-17, no save version): a station's `loop` (a checkbox in its inspector)
  on a single-track line: a second track swung out 3.8 m (`Rail.TRACK_SPACING`) on the side away
  from the building, easing out over a 30 m turnout (`Rail.LOOP_TURNOUT`) beyond each end of the
  platforms (`Rail.loopOffset(L, s)`, a smoothstep), and its platform beyond it; lots keep clear
  of its bed; a departure signal on its side stands beyond it. view3d lays its ballast, sleepers
  and rails (and hands it to the close level's track); exported as the station's
  `resolved.passingLoop`. Test tests/rj-local-line.mjs; shot `rj-line-loop`. The level walkway
  (kounai fumikiri, later the same night, no save version: rail.js stationLayout `walkway`) at the
  building's end: a concrete ramp down the back half of each platform's end (`Rail.WALK_RAMP` 3.8 m,
  from the platform's top to the rails'), a grey deck 1.2 m wide over both tracks flush with the
  rails' tops, a yellow line along each edge, 1 m short of the departure signals; kept out of lots;
  exported as `resolved.walkway`; shot `rj-line-walkway`. A fenced single-track line now stays open
  over a loop's turnouts too. A second train waits on the loop at half the loop stations
  (`Rail.loopWaits`, by the station's id; the pack's own railcar, `transitStats.trains` at 'loop').
  The footbridge (kosenkyo, 2026-12-18, no save version: a station's `footbridge`, the
  inspector's "Footbridge over the tracks", for a station with a platform each side): rail.js
  stationLayout `footbridge` takes the walkway's place, at the end away from the building, 3 m in
  from the platforms' ends: a covered deck across both tracks (`Rail.FOOTBRIDGE`: 2.4 m along the
  line, its floor 5.6 m over the rails' tops, 6.7 under overhead wires) on steel columns on the
  platforms, and a covered stair 1.5 m wide down each platform's middle (8 m run) toward the
  platforms' middle; view3d.js `stationFootbridge` (treads, stringers, panel balustrades, posts,
  roofs); the platform canopy stops short of the stair and the close level keeps its seats and
  boards off it (`skip`); exported as `resolved.footbridge`. Shots `rj-line-footbridge*`.
- Snow sheds over the track (2026-12-17, no save version): a rail segment's `snowShed` (a
  checkbox in its inspector, surface track only): view3d.js `snowShedRoof(..., rail)` builds the
  road shed's structure over the ballast bed, 1.6 m clear of it each side, its roof at 6.4 m (7.8 m
  under a Japanese overhead), its hill wall and valley columns left out where a road crosses at
  grade; the close level's bays are kept as `rail:<id>`. Shot `rj-snowshed-rail`
  (tests/rj-snowshed.mjs). (Done since, phase 8: the
  canopies' own colour, the export's car and canopy, one platform at a single-track station.)

**Phase 7, landmarks (save 100, 2026-12-17).** `MB.defaults.ruralJapanLandmarks`, in
`everyMapLandmarks`; migration 99 adds them to older maps. Test tests/rj-landmarks.mjs (all seven
placed, planned heights, steam over the hot-water field, clash audit, 99 -> 100); shots
`landmark-rj-*`.
- `d-rj-castle-keep`: the `ishigaki` base 7.5 m, three white plaster tiers under tile irimoya
  stepping in, a two-storey turret at its side; 20 m to the top tier's eaves (about 70%).
- `d-rj-village-shrine`: a red torii, a flight of stone steps (new structure `stone-steps`) up to a
  2.4 m stone terrace, oratory and main hall in cedar under green copper.
- `d-rj-gassho-house`: built on the `rjy-gassho` type (steep thatch, shoji up the gables).
- `d-rj-yubatake`: new structure `yubatake`: seven timber troughs on posts falling from a lantern
  pavilion to a green pool, a stone rail round it, five steam plumes (the onsen towns' steam).
- `d-rj-fire-lookout`: new structure `fire-ladder` (four leaning steel legs, X bracing, a ladder up
  the front, a railed platform, the bell under a pyramid hat), 12 m, with the brigade's shed.
- `d-rj-wood-station`: cedar station under tile irimoya, a bicycle shed and a bus shelter.
- `d-rj-breakwater-light`: a 12 m red lighthouse on the end of a 2.4 m concrete breakwater.
- Shared change: design sections keep their own `roofMaterial` and `windowStyle` (the Okinawa castle
  hall now gets its red Ryukyu tile, as its design always said).
- Later the same night: guardian dogs (structure `komainu`, a stepped pedestal and a seated
  lion-dog facing the approach, one open-mouthed) either side of the head of the shrine's steps;
  the keep's lower tiers carry chidori gables (section feature `chidori`: a plastered triangle
  under a little gable at the eave halfway along each long slope) and its top ridge gold shachi
  (feature `shachi`), both drawn by the irimoya roof while `roofFeat` holds the part's features.
  Shots `landmark-rj-shrine-dogs`, `landmark-rj-castle-top`.
- The gassho house keeps a white kura out back and a stone-curbed fire pond in its side yard: the
  design asks for its type's home yard (`homeYard`, `yardPack: 'rj-snow'`, `yardKura: 1`,
  `firePond`, `yardRoom: [7, 10]`; a kura a design asks for tries the back corners, further in, the middle, then beside the house, as the yard trees allow; yard.js isHome, garden.js prop `firepond`). Fixed on the way:
  `B.freeLot` (a design placed on open ground) made the lot the outline plus 2 m, so a design
  with a big setback stood past the back of its own lot; the lot now keeps the setback in front.
- Karahafu (later, the same night): roof feature `karahafu` (view3d.js, the irimoya branch beside
  chidori): the eave halfway along each long slope swept up into a bell-curved hood, plaster in the
  arch under it, a dark bargeboard along the curve, the hood's ends running down into the slope.
  The keep's second tier carries it in place of chidori. Shot `landmark-rj-castle-karahafu`.
- Shrine on its footpath (later, the same night): design field `pathEnd` (the village shrine has
  it): placed on open ground within 15 m of a footpath's end (`B.pathEndSpot`), `B.freeLot` turns
  the design to face down the path and sets it back so its furthest-out section, the torii, stands
  at the path's end. Old maps keep their own copy of the design (without the flag). Shot
  `landmark-rj-shrine-path`.
- Tetrapods round the breakwater lighthouse (the same night): structure `tetrapods` (view3d.js
  `tetrapodsGeo`), a bank of four-legged blocks piled along the part, a ground row and a row in
  its gaps on top; the breakwater design has a 4 m bank down each side. Shot
  `landmark-rj-breakwater-tetrapods`.
- Rice terraces viewpoint (2026-12-17, save 106): design `d-rj-terrace-view`, an open rest hut
  (structure `shelter`, hip roof, dark timber posts from the new part field `postColor`, benches
  along the back facing out) and a stone lantern. Design field `overlook`: `B.freeLot` turns it to
  face downhill on painted ground steeper than 2 in 100 (`B.downhill`). Migration 105 adds it to
  older maps. Shot `rj-terraces-viewpoint` (tests/rj-terraces.mjs).

**Phase 8, Better GFX, first part (save 101, 2026-12-17).** Test tests/rj-close.mjs; shots
`gfx-rj-*`.
- Thatch (`kayabuki`) close up (close-city.js `kaya`, from the roof faces view3d already gathers
  for kawara): the ridge as a thick bundle with a bound top, timber cross-pieces in an X every metre
  or so (their low ends let into the thatch at the face's pitch), an end board at each end; moss in
  clumps on north-facing slopes. Ribs down the slopes were tried and dropped: they read as planks.
- The diesel railcar close up (close-props.js car, `o.diesel`): exhaust stack with a flared cap and
  soot, radiator housing with two fans under round grilles, one air conditioner in the middle (the
  two at the quarter points stood on the stack and the radiator), the engine block with its fins,
  sump and pipes, the fuel tank with its filler and gauge (no boxes of electrical gear).
- `biome.transit.canopy`: the platform canopies' colour (else the line's). The rural packs' is a
  painted grey-green steel `#5e6b62`, and their platform benches take it too (they were the default
  line's purple). Migration 100.
- Koshi lattice (view3d koshiFront, close-city.js `koshi`), any building whose windows are
  `jp-lattice`: close up, upright bars 3.5 cm square every 7 cm standing proud over each
  ground-floor street window, rails, a tie and stiles. A town house (`type.hisashi`) has no
  ground-floor front windows, only its door: there the middle level lays a dark wood panel across
  the ground floor either side of the door, and the close level stands the lattice over it.
- Stone lanterns: a new part structure `stone-lantern` (hexagonal base, round post, platform,
  firebox with its openings, wide hexagonal cap, jewel finial; at the middle level, since it is
  geometry of its own and not a roof). The village shrine type sets a pair either side of the
  approach between its torii and hall where there is 3.2 m or more (buildings.js shrineTorii); the
  `d-rj-village-shrine` landmark has a pair at the foot of its steps again.
- Tetrapods (view3d furniture 'tetrapod', furniture.js breakwater): each leg a tapered strut with a
  blunt capped tip out of a small core (they were stacked cubes reading as stepped pyramids), laid in
  three staggered rows 1.75 m apart so their legs interlock.
- Snow sheds (save 102): a road type `jp-snowshed` (`snowShed: true`, a 6 m road, solid yellow
  centre line, no poles or arrow poles under it), view3d snowShedRoof: a 0.5 m concrete slab at
  5.2 m, a solid wall on the hill side (the higher ground 20 m off the road's middle; left when
  level), square columns every 5 m on the valley side with haunches, cross beams, a deep beam
  along the valley edge, a lamp under the roof every other bay; run to the nodes so two sheds
  meet in a bend. Migration 101. Test tests/rj-snowshed.mjs. (A snow shed over the railway: built
  later, see phase 6.) Later the same night: the hill side is decided once for a whole run of shed joined
  end to end (view3d.js `shedHill`: the ground 20 m either side all along every segment of the run,
  each segment's direction followed through the nodes), so a long shed never swaps its hill wall
  at a node; and the wedge a bend left open on its outer side is filled (the slab, the valley edge
  beam and the hill wall carried across on straight chords between the two ends; road and rail
  sheds alike). The test's road is now drawn as one road through shared nodes (its pieces had each
  started a node of their own). Test tests/rj-snowshed.mjs; shot `rj-snowshed-bend`.
- Rice hills (later the same night): a paddy's rows (view3d.js 'ricerow', drawn by buildYards)
  fold away inside the close radius (`yardFold`); close-props.js `rice` draws each row's stretch
  within 10 m of the camera as hills of blades every 30 cm (ripe ones bowing, a head hanging from
  every other blade), and the rest of the row as the ridge again, two boxes a stretch. A field of
  them costs about 20-40k triangles. Shot `gfx-rj-paddy-*`.
- Gangi close up (close-city.js `gangi`, recorded by gangiArcade): timber, a dressed stone under
  each post and a brace up to the beam either side, the roof sheet ribbed down its slope, a gutter
  along the edge with a downpipe, a lamp under every other bay; concrete, a plinth at each
  column, a drip edge and a lit soffit panel over each bay. Shot `gfx-rj-gangi`.
- Kura close up (close-props.js `kura`, over every yard's garden.js kura near the camera): namako
  tiling (white battens in a diagonal lattice on the dark footing), the door's surround stepped out
  in two with the thick fire doors standing open, iron bars over the upper windows, demon tiles at
  the ridge's ends. Shot `gfx-rj-kura`.
- Tin over thatch close up (close-city.js `tin`, from the roof faces; a type's `tinThatch`, or a
  steep deep-eaved farmhouse roofed in metal: the minka's): a rib every 25 cm down each slope, rust
  in patches along the true eaves (kept inside a hip face as it narrows), a rounded cap along the
  ridge and down every hip and rake. Shot `gfx-rj-tin`.
- The rural platform close up (close-props.js platform, `rural` from Rail.spec: the line's
  station is an `rj-` one): wooden benches, two planks on timber legs every 12 m, in place of the
  moulded seats, and a knee brace from each canopy post up to its beam either side. Shot
  `gfx-rj-platform`.
- Snow stops close up (close-city.js snowstop, a record per rail run from the snow-stops block):
  the two rails drawn round, with end caps; each bracket an upright plate square to the slope on a
  foot plate laid on the roof, two bolts, and a back strut. Shots `gfx-rj-snow-stops`,
  `gfx-rj-snow-stops-close`. (V3.cityRecsOf(b), for tests: one building's close-level records.)
- The raised base close up (close-city.js snowbase, a record from snowBaseFront): the car
  shutter's side guides, bottom rail, lock and handles, the end plates of its box; the store
  door's frame, louvre and handle; form-tie holes in two rows and a pour line across the bare
  concrete, kept off the shutter, door and stair. Shot `gfx-rj-snow-base`.
- The snow shed close up (close-city.js shedbay, a record per bay kept by segment in view3d's
  shedCity, dropped when the shed moves or goes): the valley columns' chamfered corners, footing,
  yellow-and-black guard band, reflector and number plate; the hill wall's board-form lines (to the
  shed's ends, no further) and weep holes; the lamps' housings and wire guards. Shots
  `rj-snowshed-close`, `rj-snowshed-column`.
- The wooden ryokan's balconies close up (close-city.js balcony-jp, a record per floor from
  woodBalcony, front and river side): the deck boards' seams, a fascia on the deck's edge, the
  beam ends' pale end grain and a short bracket under each (kept above the window heads and the
  lanterns), a towel or two hung over the handrail. The gas lamps along the shop streets already
  have their close version (close-city.js lamp, post `gas`, shared with the American packs).
  Shots `onsen-balcony-close`, `onsen-balcony-under`.
- The port's drying nets close up (close-props.js netrack, from the net sheds' yard props within
  40 m): the mesh as a diamond lattice over each sheet, round floats on a rope along the foot (big
  enough to cover the middle level's blocks), the head rope over the rail, lashings at the posts.
  Shot `port-netrack-close`.
- The landmarks close up (close-city.js, each a cityRec from its structure): the lighthouse's
  gallery balusters with top, middle and kick rails, the lantern's diamond astragals and band, the
  door at the foot under a hood, a lightning rod (`lighthouse`); the hot-water troughs' side-board
  seams, pale rims, iron bands every 1.5 m and the water spilling over each low end, the pavilion
  lantern's frame (`yubatake`); the fire ladder's round rungs, a safety cage of hoops with straps
  above head height, the bell's lip and band, lugs and a striker hung from the hat
  (`fire-ladder`); the gassho gable's battens on the board seams round the shoji and a tie beam
  under and over each tier (`gassho-gable`). Shots `landmark-rj-lighthouse-gallery`,
  `-yubatake-troughs`, `-fire-ladder-close`, `-gassho-gable`.
- The Better GFX list is done.

## Not in this plan

- A separate Hokkaido pack (its houses are in Snow Country; its big dairy and wheat farms use the
  American farm layout for now).
- Seasons (snow on roofs, autumn leaves, flooded vs golden paddies across the map): the map has
  no seasons. The paddy `season` and `snowBanks` are pack choices, not a clock.
- The Shinkansen and its viaducts (TOKYO_PACKS_PLAN.md also left it out).
- Festival floats, rice-planting events, the snow festivals' ice sculptures: possible extras.
- Love hotels on the bypass: left out on purpose.

## Sources

- Agency for Cultural Affairs, Preservation Districts for Groups of Traditional Buildings
  (system, list): https://www.bunka.go.jp/english/policy/cultural_properties/introduction/historic_buildings/ ,
  https://www.bunka.go.jp/english/policy/cultural_properties/introduction/historic_buildings/list.html ;
  counts by type and district areas (Tsumago, Narai 17.6 ha, Ōuchi-juku 11.3 ha, Kawagoe 7.8 ha,
  Takayama Sanmachi 4.4 ha, Kakunodate 6.9 ha, Ine-ura 310.2 ha, Ogimachi 45.6 ha, Ainokura 18 ha,
  Suganuma 4.4 ha): https://en.wikipedia.org/wiki/Groups_of_Traditional_Buildings
- Kawagoe preservation district (merchant quarter, 7.8 ha, selected 1999-12-01, black-plastered
  kura-zukuri after the 1893 fire): https://www.bunka.go.jp/seisaku/bunkazai/shokai/hozonchiku/pdf/94428201_15.pdf ;
  Kawagoe townscape guidelines: https://www.city.kawagoe.saitama.jp/_res/projects/default_project/_page_/001/004/111/gaidorain-ikkatu.pdf
- Ōuchi-juku (selected 1981, about 30 thatched hip-roofed houses on the Aizu road, water
  channels): https://www.bunka.go.jp/seisaku/bunkazai/shokai/hozonchiku/pdf/94428201_09.pdf ,
  https://www.mlit.go.jp/tagengo-db/R3-00507.html
- Ine-ura fishing village (selected 2005-07-22, 310.2 ha, boathouses rebuilt as two-storey tiled
  buildings 1880–1950): https://www.bunka.go.jp/seisaku/bunkazai/shokai/hozonchiku/pdf/94428201_64.pdf ,
  https://www.mlit.go.jp/tagengo-db/en/R2-01578.html , https://tabi-mag.jp/ky0364/
- Gassho-zukuri (roof near 60° against 45° or less for ordinary thatch; 2–3 attic levels, 4 in
  large houses; gable walls): https://online.bunka.go.jp/suisensyo/shirakawago/MAINTEXT/outline4-j.html ;
  MLIT overview: https://www.mlit.go.jp/tagengo-db/common/001780408.docx ;
  Ogimachi (preservation district 1976, World Heritage 1995): https://www.mlit.go.jp/tagengo-db/en/R2-00117.html ;
  114 gassho houses: https://www.ana.co.jp/ja/ch/japan-travel-planner/gifu/0000001.html ;
  UNESCO: https://whc.unesco.org/en/list/734
- Niigata Prefecture, special standard for raised-floor houses in special heavy-snow areas
  (1.8 m, 1.5 m, RC or steel): https://www.pref.niigata.lg.jp/sec/jutaku/1223229711334.html ,
  https://www.pref.niigata.lg.jp/sec/jutaku/1264971691376.html ; raised houses common in
  Tōkamachi and Ojiya: https://niigata-u.repo.nii.ac.jp/record/26646/files/7%282%29_319-324.pdf
- Heavy-snow areas (50.8% of land, 532 municipalities; special 19.8%, 201; April 2024, MLIT):
  https://www.mlit.go.jp/kokudoseisaku/chisei/content/001584511.pdf
- Snow-melt pipes (Nagaoka, 1961): https://www.pref.niigata.lg.jp/sec/nagaoka_seibi/1195402265145.html ,
  https://www.hrr.mlit.go.jp/road/toprunner/pdf/deve04_01.pdf
- Arrow poles (fixed sight-guide poles, 5 m above the road in Hokkaido): https://trafficnews.jp/post/129622 ,
  https://www.hkd.mlit.go.jp/ky/kn/dou_ken/ud49g70000001riu-att/splaat0000003utq.pdf
- Takada gangi (about 16 km, the longest; 1.8 m wide): https://www.tohokukanko.jp/en/attractions/detail_1417.html ,
  https://www.city.joetsu.niigata.jp/uploaded/attachment/258779.pdf ,
  https://joetsu-stories.jp/2021/11/30/gangi-dori-of-takada/
- Hokkaido roofs (triangular metal roofs 1950s–60s, then the deformed-roof decade; metal over
  tile because of snow slides): https://journal.eahn.org/article/9362/galley/33646/download ,
  https://www.jstage.jst.go.jp/article/aija/82/734/82_1115/_article/-char/ja
- Ginzan Onsen (house-row ordinance 1986; three- and four-storey wooden ryokan rebuilt after the
  Taisho flood; buried cables, no cars): https://www.soumu.go.jp/main_sosiki/jichi_gyousei/c-gyousei/2001/kaso/pdf/h16hyoushou-05.pdf ,
  https://www.mlit.go.jp/tagengo-db/en/R3-00448.html ,
  https://www.env.go.jp/nature/onsen/area/pdf/hoyo_074.pdf
- Kinosaki Onsen (wooden three-storey ryokan, willow-lined river, seven public baths, 1925
  earthquake and concrete rebuild, basalt banks): https://www.city.toyooka.lg.jp/_res/projects/default_project/_page_/001/003/054/shishin20-3.pdf ,
  https://www.bousai.go.jp/kohou/kouhoubousai/h30/93/bbb_01.html
- Tonami scattered village, kainyo house forests of sugi on the south-west, azumadachi houses:
  https://www.env.go.jp/nature/satoyama/16_toyama/no16-4.html ,
  https://www.maff.go.jp/j/nousin/keityo/kankyo/attach/pdf/keikan_jirei-6.pdf
- Paddy plots (standard 30 a and over; 1 ha large plots about 6.3%; ridge removal):
  https://www.maff.go.jp/j/council/seisaku/nousin/bukai/R0705/attach/pdf/siryou-7.pdf ,
  https://www.maff.go.jp/j/council/seisaku/nousin/bukai/h27_2/pdf/sankou3_10.pdf
- Fishing ports (2,776 designated at the end of 2023):
  https://www.jfa.maff.go.jp/j/gyoko_gyozyo/g_zyoho_bako/kousei/attach/pdf/index-25.pdf
- Roadside stations (1,231 registered, December 2025): https://www.mlit.go.jp/road/Michi-no-Eki/list.html
- Areas with no use zone: limits set by each prefecture or city (Fukuoka, Hamamatsu, Yokohama):
  https://www.pref.fukuoka.lg.jp/contents/kenpeiritu.html ,
  https://www.city.hamamatsu.shizuoka.jp/kensido/home_tochi/home/kensido/kisoku/seigensitei.html ,
  https://www.city.yokohama.lg.jp/business/bunyabetsu/kenchiku/tetsuduki/kuiki/chousei.html
- Japan's use zones and the 10 / 12 m absolute height in low-rise residential zones (MLIT):
  https://www.mlit.go.jp/crd/city/plan/03_mati/04/index.htm ; MLIT, *Introduction of Urban Land
  Use Planning System in Japan*: https://www.mlit.go.jp/common/001050453.pdf
- Forestry Agency, forest resources (plantation area by species; the sugi and hinoki shares
  quoted here are not confirmed against these tables): https://www.rinya.maff.go.jp/j/keikaku/genkyou/r4/
- Surviving castle keeps (list; heights not confirmed): https://tabi-mag.jp/tenshu12/

**Not verified** (general knowledge, to check before tests hard-code them): national-park special
zone 13 m cap; concrete ryokan heights (6–12 storeys) and ski-resort condo heights (15–20
storeys); rice silo height; homestead plot sizes; machiya frontage and depth ranges; castle keep
heights; arrow-pole spacing; sugi and hinoki plantation shares; diesel railcar dimensions; the
hanging-hose petrol station share; the 30 × 100 m layout of a 30 a paddy.
