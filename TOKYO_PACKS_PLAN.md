# Tokyo regional packs — plan

Tokyo is the first city outside the United States, and nothing in the library looks like it. Its
look comes from a few things: a national zoning code that allows mixed uses almost everywhere, very
small lots, houses rebuilt about every 30 years, lanes 4 m wide or less with no sidewalk, utility
poles and wire tangles along every street, and a rail network that shapes the city more than its
roads do. The neighbourhoods differ sharply within a few kilometres. Old wooden low-rise
*shitamachi* lanes stand a short walk from station fronts plastered in signs and from the 31 m
cornice line of the business core. This plan splits the city into **five regional packs**, paired at
their edges, and puts a **Japan foundation** phase first. That phase holds what every Japanese pack
will need: driving on the left, narrow lanes, concrete utility poles, tile and kawara materials,
vending machines, kei cars and shrines. Rural Japan and the separately planned Okinawa packs reuse
it.

Generic throughout: no real buildings or businesses are modelled or named. Landmarks are "in the
manner of" a type.

Status: **built**: the Japan foundation and all five packs are in js/defaults.js; see Order (section "Order") and the As built notes.

## The packs, and why these five

| Pack | id | Fill helper | Type prefix | Reads as | Pairs with |
|---|---|---|---|---|---|
| Tokyo Shitamachi Lanes | `tky-shitamachi` | `TKS` | `tks-` | Yanaka, Nezu, Kyojima, Tsukishima, Asakusa back streets: two-storey wooden row houses on roji alleys, copper-fronted shophouses, covered shopping streets, temples, little workshops | Residential (wooden fabric), Bayside (Koto/Sumida workshops) |
| Tokyo Residential Wards | `tky-residential` | `TKR` | `tkr-` | Setagaya, Suginami, Nakano, Meguro: detached houses on tiny lots, skinny three-storey houses, two-storey wooden *apāto*, tiled *mansion* blocks with stepped tops, a private line's level crossing and station street | Shitamachi, Station Fronts |
| Tokyo Station Fronts | `tky-ekimae` | `TKE` | `tke-` | Shinjuku, Shibuya, Ikebukuro: sign-covered *zakkyo* and pencil buildings, *yokochō* alleys, department-store terminals, pachinko, hotels, glass towers, shops under the viaduct | Residential (station street), Business Core (towers) |
| Tokyo Business Core | `tky-marunouchi` | `TKM` | `tkm-` | Marunouchi, Otemachi, Shiodome, Nishi-Shinjuku: 31 m stone podiums with glass towers set back above them, superblock towers on plazas, a red-brick terminal, moats | Station Fronts, Bayside (Shiodome/Toyosu waterfront) |
| Tokyo Bayside & Works | `tky-bayside` | `TKB` | `tkb-` | Ota, Koto, Shinagawa, the reclaimed islands: small family workshops, warehouses and logistics centres, canals, tower *mansion* clusters, five-storey *danchi* rows | Business Core, Shitamachi |

Why five and not four or six:
- **Shitamachi and Residential are both low and wooden, but they read differently.** Shitamachi is
  attached and street-facing: row houses wall to wall, shopfronts, potted plants spilling into
  lanes under 2.7 m wide. Residential is detached: little houses with a gap all round, block walls,
  hedges, a parked car nose-in under the upper floor, and tiled mansions. One pack could not set
  both `streetWall` and detached house rules without one look cancelling the other.
- **Station Fronts and Business Core are both tall, but they are opposites.** The station front is
  many owners on small lots, so you get a ragged skyline of narrow buildings each covered in signs.
  The business core is a few owners on superblocks, so you get a calm stone podium line at 31 m with
  towers set back above it and almost no signs.
- **Bayside carries Tokyo's industry and its newest housing** (tower mansions on old factory land,
  danchi estates). Putting factories into the other packs would muddy them.
- **Tama new towns and outer suburbs are not their own pack yet.** Their danchi go into Bayside and
  Residential's high zone. A suburban "new town / roadside" pack belongs with the rural-Japan series
  (see the last section), because it shares the bypass roads and big boxes of a regional city.

Each pack fills all 13 zones with 2–3 types (section 4 of the guide). Some zones are a stretch for
a place (Marunouchi has almost no housing; Shitamachi has no towers), so those zones take the
pack's honest nearest fit and say so.

## What the engine already has (checked)

Checked in js/defaults.js, js/view3d.js, js/treegen.js, js/features.js, js/buildings.js,
js/zones.js, js/roads.js, js/rail.js, js/levels.js, js/fences.js.

- **Wall materials** (`vocab.wallMaterials`): stucco, concrete, glass, metal-panel,
  corrugated-metal, fiber-cement, wood-siding, board-and-batten, brick, painted-brick, stone,
  granite, limestone, terra-cotta, scored-stucco and the rest. Reuse for Tokyo:
  - `fiber-cement`: Japanese ceramic *saidingu* siding, the cladding of most post-1990 houses.
  - `stucco`: mortar render (*mortaru*) on older houses and shops.
  - `corrugated-metal`: the *namitotan* sheet on old workshops and shop sides.
  - `wood-siding` and `board-and-batten` in dark colours: cedar boarding and charred *yakisugi*.
  - `concrete`: bare and painted RC.
  - `glass` and `metal-panel`: curtain walls and offices.
  - `granite` and `limestone`: the business core's podiums.
  - `brick`: Meiji-era warehouses and the station.
- **Roof types**: gable, hip, flat, parapet, shed, pyramid, butterfly, cross-gable, jerkinhead,
  mansard. No hip-and-gable (*irimoya*). **Roof materials**: asphalt-shingle, standing-seam-metal,
  slate, clay-tile, wood-shake, membrane. `clay-tile` is painted as round barrel courses (Spanish).
  It works as a stand-in for kawara at a distance, but not close up. `standing-seam-metal`
  stands in for galvalume and *gaiaru* metal roofs. `slate` in dark grey reads as the thin cement
  slate (*colorbest*) on 1980s–2000s houses.
- **Window styles**: picture, casement, ribbon, curtain-wall, small-punched, storefront,
  industrial-grid, double-hung variants. No sliding aluminium sash (the Japanese default).
- **Palettes** (`MB.defaults.palettes`): `@red-brick`, `@buff-brick`, `@slate`, `@asphalt`, `@tin`,
  `@white-trim`, `@dark-trim`, `@stone-trim`, `@granite`, `@limestone`, `@clay-tile` and the rest.
  None is Japanese; new shared ones are listed below.
- **Type flags**: `streetWall`, `flush`, `rowHouse`, `cornice`, `stepBack` + `tiers`, `court`,
  `foundation`, `grand`, `wings`, `bigLot`/`minLot`, `roadside`, `waterfront`, `semi`, `deepEaves`,
  `stoneBase`; odds `balconies`, `porch`, `chimney`, `penthouse`, `decoCrown`, `waterTower`.
- **Limits of `stepBack` + `tiers`** (view3d around line 3873): it applies only at 10 floors or
  more, and it insets **all four sides**. Tokyo's slant-plane steps are on the **road side** (and
  north side) of buildings of 4–10 floors, so a new rule is needed (Engine work, J5).
- **Characters**: shop, office, hotel (a street-wall hotel gets `roof-sign`), restaurant,
  convenience (`shop-canopy` + `fascia`), bank, pharmacy, bigbox, plaza, mall, walkup, apartments,
  townhomes, warehouse, workshop, factory (`smokestack`, `roof-monitors`), hall, hospital, police,
  school. Features rolled per building include `ac-units` on flat roofs, `blade-sign` on shops with
  a trade, `awnings`, `balconies`, `loading-doors`.
- **Trades and sign colours** (buildings.js `TRADE_SIGNS`): general, takeout, salon, cleaners,
  phones, pizza, liquor, books, cards and others. Japanese shops need their own trades (Engine
  work).
- **Trees** (treegen.js `Tr.SPECIES`, view3d `TREE_FORM`): **`zelkova`** (Japanese zelkova, already
  drawn as a vase on a tall trunk), **`ginkgo`**, **`yoshino-cherry`** (low, spreading, pink),
  **`london-plane`**, `saucer-magnolia`, `norway-maple`, `crape-myrtle`, `linden`. Shrubs:
  `boxwood`, `rhododendron` (stands in for clipped azalea), `hydrangea`. Missing: camphor, Japanese
  black pine, Japanese maple, flowering dogwood (*hanamizuki*), trident maple, bamboo (see Trees to
  add).
- **Fences** (fences.js): `block-wall` (1.85 m, close to the Japanese *burokku-bei*, which is
  usually lower, about 1.2–1.6 m), `hedge-low`, `hedge-tall`, `wrought-iron`, `chain-link`,
  `brick-wall`. Packs set `frontFence` and `backFence`.
- **Street lamps and poles** (view3d `rebuildPoles` / `lampPost`, furniture `polesOn`): a pack
  with no `streetLamps` gets **wooden poles, one crossarm, one wire, cobra heads**. So overhead
  wires already exist, but as a single American line. Lamp kinds: `gas`, `acorn`, `globe`, `cobra`.
- **Roads** (defaults `roadTypes`): residential street (2 × 3.0 m + 1.8 m sidewalks, parking both
  sides), one-way, collector, avenue, highway, ramp, roundabout ring, neutral ground, levee,
  `alley` (4.5 m, no sidewalk, but `service: true`, so auto-zone skips it and lots don't face it),
  `dirt-road` (no sidewalk). Nothing is a zoned paved lane without a sidewalk.
- **Lots** (zones.js): a pack's `lots[use][density] = [frontage, depth]` is used whenever both
  values are over 3 m. Lot widths are free (not snapped to the 4 m frontage cells).
  `MIN_LOT_AREA = 60` m² and `MIN_LOT_DEPTH = 12` m are hard floors. So a 5 × 12 m pencil lot works
  today, but a real 3.6 × 10 m row-house lot (36 m²) does not.
- **Rail** (rail.js, levels.js): commuter / subway / light-rail / freight types; grades surface,
  elevated (a viaduct: girder "El" for subways, beam or truss otherwise), trench, underground.
  **Level crossings are already derived** (`Rail.crossings()`, kind `level`), but they are drawn
  only as a 2D marker, with nothing in 3D. Commuter lines always run `TRANSIT_CARS.coach` (3 cars);
  subway cars come from `biome.transit.car`, streetcars from `biome.transit.streetcar`.
- **Transit cars** (`TRANSIT_CARS`): steel, nyc, boston, dc, chicago, perley, cable, lrv, pcc, max,
  hopper, coach. Nothing Japanese.
- **Traffic side**: **right-hand traffic is hard-coded.**
  - `R.lanes` puts direction 1 on the right half.
  - markings.js stop lines and arrows assume the right.
  - `R.parkStalls` leans angle parking for the right.
  - Highway ramps merge on the right.
  - roundabouts.js fixes `RB.CIRCULATION = 'counterclockwise'`.
  - vehicle-designs.js puts the driver on +x (left-hand drive).
  - export.js writes lane ids from `R.lanes`.
- **Pack menu filing**: `packPlaces` via `place(region, city, ids)`, which **hard-codes
  country `US`**. `PACK_REGIONS` has only the United States. `packGroups` already handles several
  countries ("Japan · Kanto" labels once there is more than one).
- **Vehicles**: hatchback, sedan, compact SUV, jeep, cargo van, microbus, school bus, oil truck,
  police cruiser, ambulance. No kei car or kei truck.
- **Landmark designs** (landmark-designs.js) and `B.STRUCTURES` include `light-tower` (a skeletal
  tower), `obelisk`, `colonnade`, `water-tower`, `lookout`, `shelter`.

## Heights (checked)

Japan's height rules are national (Building Standards Act, City Planning Act) and the wards add
local height districts.

**The 13 use zones (*yōto chiiki*)** and what they allow:

| Zone | Coverage (BCR) | Floor area (FAR) | Height rule |
|---|---|---|---|
| Category I exclusively low-rise residential | 30–60% | 50–200% | **absolute 10 m or 12 m**; north-side slant 5 m + 1.25 |
| Category II exclusively low-rise residential | 30–60% | 50–200% | absolute 10 m or 12 m; small shops allowed |
| Rural residential (*den'en jūkyo*, 2018) | 30–60% | 50–200% | absolute 10 m or 12 m |
| Category I / II mid-high-rise oriented residential | 30–60% | 100–500% | north-side slant 10 m + 1.25; ward height districts |
| Category I / II residential | 50–80% | 100–500% | road slant 1.25; ward height districts |
| Quasi-residential | 50–80% | 100–500% | road slant 1.25 |
| Neighbourhood commercial | 60–80% | 100–500% | road slant 1.5 |
| Commercial | 80% | 200–1300% | road slant 1.5; adjacent-boundary slant 31 m + 2.5 |
| Quasi-industrial / industrial | 50–80% / 50–60% | 100–500% | road slant 1.5 |
| Exclusively industrial | 30–60% | 100–400% | road slant 1.5 |

- **The road slant plane (*dōro shasen*)**: no part of a building may rise above a line climbing
  from the far side of the road at 1.25 (residential) or 1.5 (other zones) per metre. On a 4 m lane
  that is only 5–6 m at the front wall. This is why mid-rise blocks on narrow streets **step back
  or chamfer their top floors on the road side**, the typical Tokyo stepped top.
- **The adjacent-boundary slant**: 20 m + 1.25 (residential) or 31 m + 2.5 (others), measured from
  the side boundaries. It matters only for tall buildings.
- **The north-side slant (*kita-gawa shasen*)**: 5 m + 1.25 in the low-rise zones and 10 m + 1.25 in
  the mid-high-rise zones, protecting the southern sun of the lot to the north. This gives the
  **single-pitch roof sloping down to the north** on so many houses and small apartments.
- **Narrow roads cut FAR**: on a road under 12 m wide, FAR is capped at road width × 0.4
  (residential) or × 0.6 (others). A 4 m lane gives 160% or 240% whatever the zone says. So
  shitamachi lanes stay two or three storeys even where the zone allows more, and the tall buildings
  line the wide roads.
- **Lanes under 4 m (Article 42-2 roads, *nikō dōro*)**: buildings must stand 2 m back from the lane's
  centre line. Old houses sit at the lane edge and new ones stand back, so the street edge is a
  saw-tooth.
- **The 31 m line**: the 1919 Urban Building Act capped buildings at 100 *shaku* (about 30.3 m,
  written as 31 m). The 1950 Building Standards Act kept 31 m until it was replaced by FAR zoning in
  1963 (special blocks from 1961). Marunouchi's prewar and postwar office blocks all stopped at it,
  and today's towers there keep a podium at about 31 m with the tower set back above. That podium is
  the business core's signature.
- **Ward height districts (*kōdo chiku*)**: from 2004 the wards added absolute caps. Meguro has had
  them since 2004 and extended them to every zone in 2008. Setagaya revised its districts in 2019 to
  **16, 19, 25, 28, 31 and 45 m**, plus 30 or 45 m caps within district plans. So the residential
  wards top out at 16–25 m off the arterials (5–7 storeys) and 31–45 m along them.
- **Wooden three-storey houses** were allowed in quasi-fire-prevention districts from 1987. That
  started the skinny three-storey house on a 50–70 m² lot (*kyōshō jūtaku*), now everywhere.
- **Haneda** (Ota ward): aviation obstruction surfaces cap height near the airport. Bayside's
  Haneda end stays low; its tower clusters are on the islands further north (Toyosu, Kachidoki,
  Shinagawa).
- **Towers**: Nishi-Shinjuku's first towers date from 1971 (179 m). Today's tallest office towers
  are about 200–260 m; tower mansions on the bay are 150–200 m.

**Cap table** (what the pack's test checks: the tallest building per zone at or under the cap, and
the common storeys in range). Caps are storeys / metres to the roof, at the floor heights below.

| Pack | Residential est / low / med / high | Commercial low / med / high | Office low / med / high | Industrial low / med / high | Typical |
|---|---|---|---|---|---|
| Shitamachi | 3 / 3 / 3 / 11 (10 m / 10 m / 10 m / 34 m) | 3 / 4 / 9 (10 / 14 / 30 m) | 3 / 6 / 10 (11 / 22 / 36 m) | 3 / 4 / 5 (11 / 16 / 22 m) | houses and row houses 2, shop streets 2–3, main-road mansions 7–11 |
| Residential | 2 / 3 / 7 / 14 (10 m / 10 m / 22 m / 45 m) | 3 / 5 / 9 (11 / 17 / 31 m) | 3 / 6 / 9 (12 / 22 / 31 m) | 2 / 3 / 4 (9 / 13 / 18 m) | houses 2, skinny houses 3, apāto 2, mansions 4–7, arterial mansions 8–14 |
| Station Fronts | 3 / 5 / 12 / 45 (11 / 16 / 38 / 150 m) | 6 / 12 / 48 (24 / 46 / 220 m) | 8 / 14 / 52 (32 / 56 / 230 m) | 3 / 5 / 8 (14 / 22 / 34 m) | zakkyo 6–10, pencils 7–12, terminals 8–12 (with a tower 30–48), office towers 30–52 |
| Business Core | 3 / 6 / 12 / 45 (12 / 20 / 38 / 160 m) | 8 / 9 / 40 (31 / 34 / 180 m) | 8 / 9 / 45 (31 / 34 / 210 m) | 3 / 5 / 8 (14 / 24 / 38 m) | podiums at 31 m (8–9 floors), towers 30–45 above |
| Bayside | 3 / 3 / 14 / 55 (10 / 10 / 42 / 190 m) | 2 / 5 / 12 (9 / 20 / 45 m) | 4 / 10 / 30 (16 / 42 / 135 m) | 3 / 5 / 7 (14 / 30 / 42 m) | workshops 1–3, danchi 5 and 11–14, tower mansions 35–55, logistics 4–6 tall floors |

Floor heights used: wooden houses and apāto 2.9 m; RC mansions 3.0 m (2.5 m ceilings); zakkyo and
shop buildings 3.4 m; older offices 3.6 m; modern offices 4.2–4.4 m; logistics 6.0 m;
workshops 4.0–4.5 m. The Business Core's podiums are 8 floors × 3.8 m or 9 × 3.45 m, so they land on
31 m.

## Lots (real Japanese sizes; ordinary buildings true size, fewer of them)

Japanese lots are measured in m² (and *tsubo*, 3.3 m²). In the 23 wards a new detached-house lot is
usually 60–120 m². Frontages are often under 8 m, and lots are sold off in slivers of 50–70 m². The
packs use the real sizes and fewer of them (guide section 5): a Residential street has the true
houses, but a block holds a dozen rather than forty.

| Pack | Lots (frontage × depth, m) |
|---|---|
| Shitamachi | row-house unit 3.6–5.4 × 10–12 (one or two *ken* wide; 36–60 m²); shophouse 5.4 × 13; small house 6 × 11; main-road mansion 15 × 20; workshop 7 × 14; temple 30 × 40 |
| Residential | detached house 8 × 12 (≈ 100 m²); skinny house 5.5 × 11 (≈ 60 m²); estate 18 × 25 (≈ 450 m²); apāto 10 × 14; mansion 16 × 22; arterial mansion 24 × 28 |
| Station Fronts | pencil 5 × 15; zakkyo 9 × 18; yokochō bar-row stall 3 × 6 (built as one row-building on a 12 × 14 lot); tower 40 × 45; terminal 70 × 60 at 60% |
| Business Core | podium tower 60 × 60 (blocks here are about 100 × 110 m in reality; built at 70%); 31 m block 30 × 40; small office 12 × 20 |
| Bayside | workshop 7 × 13; warehouse 30 × 45; logistics 110 × 90 at 60%; danchi row 60 × 25 (one slab), estate superblock with `bigLot`; tower mansion 50 × 50 |

The engine's 60 m² floor (`MIN_LOT_AREA`) and 12 m depth floor stop the true row-house lot. Engine
work J6 makes them overridable per pack. Until then, Shitamachi's row houses use 4.5 × 13.5 m lots
(just over 60 m²).

## The look, shared Japanese parts (new shared palettes and materials)

These go into the shared library (`palettes`, `vocab`), not into one pack, because Okinawa and the
rural packs will name them too.

- **New palettes:**
  - `@ibushi`: smoked silver-grey kawara, `#5c6066:4,#6b6f75:3,#4f5358:2,#777b80`.
  - `@glazed-kawara`: glazed blue-black, brown and the occasional deep blue,
    `#2f3338:4,#4a3f38:2,#2c3a4f:2,#5a4a3e`.
  - `@jp-tile`: the 45 × 95 mm mosaic tile on mansions, beige, brown, grey and off-white,
    `#c9b9a0:4,#a8927a:3,#8a7a6a:2,#d8d2c6:2,#6f6a64`.
  - `@jp-siding`: ceramic siding, cream, white, grey, beige, a stone print in brown,
    `#e6e0d2:4,#f0ece4:3,#bdb7aa:2,#c8b8a0:2,#8a8580`.
  - `@mortar`: old render, grey and cream, stained, `#c4c0b6:3,#b0aa9e:3,#d6cfbf:2,#9a958a`.
  - `@galvalume`: metal roofs and walls, silver, dark grey, black, brown,
    `#9aa0a4:3,#4a4e52:3,#2e3134:2,#5a4a40`.
  - `@copper-patina`: kanban-kenchiku fronts, `#5f8f7a:3,#6f9a85:2,#4f7a68:2,#8a6a4a`.
- **New wall materials** (each with a painter in `paintSheet`, drawn at good resolution):
  - `tile-cladding`: small stacked tiles with fine joints, a slight tone per tile.
  - `alc-panel`: 600 mm wide autoclaved-concrete panels, thin vertical joints, faint texture.
  - `copper-front`: pressed copper sheet in small squares (*dōban*), patina streaks.
- **New roof material** `kawara`: the J-shaped *san-gawara* tile, rows of shallow waves with the
  heavy ridge (*munagawara*) and the round end tiles along the eaves.
- **New roof type** `irimoya`: hip below, gable above, the gable face set in from the hip. Used on
  temples, shrines, old houses, the koban-and-station landmarks and the odd postwar house.
- **New window style** `sliding-sash`: aluminium sliding windows, two or four leaves, a thin frame,
  frosted glass on the lower part of bathroom windows; with an optional `amado` shutter box on old
  houses.

## 1. Tokyo Shitamachi Lanes (`tky-shitamachi`)

The old low city east of the palace: Yanaka and Nezu (temple town), Kyojima (wooden
*mokumitsu* lanes), Tsukishima (row houses on a reclaimed island), Asakusa back streets. Burnt
in 1923 and 1945 and rebuilt small, on the old plots. Two-storey wooden houses wall to wall on lanes
of 1.8–4 m. Shophouses with mortar or copper false fronts (*kanban kenchiku*, "signboard
architecture", from the 1920s rebuild). Covered shopping streets. Temples with walled graveyards,
neighbourhood shrines, bathhouses, and the family workshop (*machi-kōba*) on the ground floor.

**Look**
- Walls: `fiber-cement` (siding) 4, `stucco` (mortar) 4, `corrugated-metal` 2, `wood-siding`
  (dark cedar) 2, `copper-front` 1 (on shophouses), `tile-cladding` 1 (mansions on main roads).
  Colours: `@mortar:4,@jp-siding:4,#3a3430:2` (charred cedar), `#8a8f93` (sheet metal).
- Roofs: gable 5, shed 2 (north-sloping), flat 2, `irimoya` 1. Materials: `kawara` 5 (`@ibushi`),
  `standing-seam-metal` 3 (`@galvalume`), `slate` 1, membrane on flat roofs.
- Windows: `sliding-sash` 7, `small-punched` 2, `storefront` on shop floors.
- Trim: `@dark-trim`, aluminium grey `#9aa0a4`, dark brown `#4a3a30`.
- Street trees: few (lanes have none). Where a street is wide enough: `yoshino-cherry` 3,
  `ginkgo` 2, `zelkova` 1, `london-plane` 1. Potted plants (the roji garden) stand in for trees in
  the lanes (Engine work J9).
- Fences: none on row houses. Small houses: `block-wall` low (new `block-wall-low`, 1.2 m) 0.3,
  `hedge-low` 0.1.
- Lamps: `jp-pole` (lamp on the utility pole); `suzuran` (lily-of-the-valley lamps) on shopping
  streets.

**Lots**: residential low 6 × 11; medium (row houses) 4.5 × 13.5 (3.6 × 10 once J6 lands); high
15 × 20; commercial low 5.4 × 13, medium 6 × 14, high 15 × 22; office low 6 × 13, medium 9 × 16,
high 15 × 22; industrial low 7 × 14, medium 12 × 20, high 24 × 30; estate 16 × 22.

**Buildings by zone** (years are construction periods; most standing houses are post-1960 because
of rebuilding)

| Zone | Buildings |
|---|---|
| Residential estate | **Merchant's house with a storehouse** (`tks-merchant-house`): 2 storeys × 2.9 m, `irimoya`/gable kawara, wood and mortar, a white plastered two-storey *kura* storehouse in the yard (a second small section), a garden behind a board fence, 1890–1960; setbacks front 1.5, side 1. **Temple residence** (`tks-temple-house`): 1–2 storeys × 3.0, `irimoya` kawara, deep eaves (`deepEaves`), behind a tile-capped mud wall (new fence `temple-wall`), 1900–1990. |
| Residential low | **Two-storey wooden house** (`tks-wooden-house`): 2 × 2.9 m, gable or shed, siding or mortar, sliding sash, `foundation: 0.4`, a potted-plant row at the front (`roji` props), a drain-pipe and gas meter, outdoor AC unit on the wall, 1955–2000; setbacks front 0 (2 m from a narrow lane's centre, J3), side 0.5, rear 1. **Skinny three-storey rebuild** (`tks-rebuild`): 3 × 2.9 m (8.7 m), siding, flat or shed roof, a car bay or bicycle space under the front of the ground floor, balcony with laundry (`laundry`), 1990 on. |
| Residential medium | **Row house** (`tks-nagaya`): 2 × 2.8 m, `rowHouse`, `streetWall`, `flush`, gable kawara or sheet metal running along the row, each unit a sliding door and a small window, a roof-level drying deck (*monohoshi-dai*, new feature) on 1 in 3, potted plants and a bicycle at every door, 1925–1965. **Mortar-fronted row** (`tks-mortar-row`): the same, rebuilt or re-clad with mortar and sheet metal, `corrugated-metal` sides, 1950–1980. **Wooden apāto** (`tks-apato`): 2 × 2.8 m, gable, siding, an open exterior steel stair and an upper walkway along the front (new feature `outside-gallery`), 6–8 units, 1960–1990. |
| Residential high | **Main-road mansion** (`tks-mansion`): 7–11 × 3.0 m, `tile-cladding`, flat, balconies (`balconies` 1.0) with laundry, road-side slant step (`slant: { road: 1.25 }`, J5), shops or an entrance on the ground floor, 1975 on; front 0.5, side 0.5. **Public housing block** (`tks-toei`): 5–8 × 2.9, painted concrete, balconies on the south face, an open stair, on `bigLot`, 1960–1985. |
| Commercial low | **Shophouse with a signboard front** (`tks-kanban-shop`): 2–3 × 3.0 m, `streetWall`, `flush`, a flat false front of mortar or copper (`falseFront`) hiding a gable, `cornice`, shop floor open to the street with a roll shutter and noren, trades sembei, tofu, sake, rice, greengrocer, 1924–1960. **Corner sweet shop / tobacco stand** (`tks-corner-shop`): 2 × 2.9, a tobacco window and vending machines out front, 1950–1990. **Neighbourhood bathhouse** (`tks-sento`): 1 tall storey × 6.0 m (a single high hall) under a big `irimoya` kawara roof with a temple-style gable front, a brick or steel chimney (`smokestack`), 1930–1970. |
| Commercial medium | **Covered shopping street block** (`tks-shotengai`): 2–4 × 3.2, `streetWall`, `flush`, under a continuous **arcade roof** over the street (new road/feature: `arcade`, J9), shop floors open, signs over each, 1955 on. **Izakaya house** (`tks-izakaya`): 2 × 3.0, a lantern (`chochin`) and noren at the door, a red-lit sign, wooden lattice front, 1950 on. **Coin laundry / small clinic block**: 3–4 × 3.2, tiled, 1980 on (recycle `tkr-clinic`). |
| Commercial high | **Shops-under-mansion block** (`tks-shop-mansion`): 6–9 × 3.0, a two-storey shop base, tiled flats above with balconies, road slant step, 1980 on. **Small business hotel** (`tks-ryokan-hotel`): 5–8 × 3.0, `character: 'hotel'` (roof sign), 1965 on. |
| Office low | **Workshop-house turned office** (`tks-shop-office`): 2–3 × 3.0, a sliding glass front with the firm's name, sheet metal sides, 1960 on. **Neighbourhood koban** (`jp-koban`, shared): 2 × 3.0, a red lamp over the door, a little square tower or gable, generic (Engine work J9). |
| Office medium | **Pencil office** (`tks-pencil-office`): 4–6 × 3.4, 6–8 m wide, tiled or painted, vertical sign, road slant step, 1975 on. **Credit-union branch** (`tks-shinkin`): 3–4 × 3.6, stone-faced ground floor, 1970 on. |
| Office high | **Ward branch office / union hall** (`tks-ward-office`): 7–10 × 3.6, concrete, ribbon windows, 1965–1995. **Mid-rise office on the main road** (`tks-main-road-office`): 8–10 × 3.6, tile or panel, 1985 on. |
| Industrial low | **Family workshop (machi-kōba)** (`tks-machi-koba`): 2–3 × 3.6, the shop floor open to the lane behind a roll shutter, the family living above, sheet metal and mortar, a small sign, offcuts and drums in the doorway, 1950–2000. **Printing or bookbinding shop**: same frame, `character: 'workshop'`. |
| Industrial medium | **Small factory shed** (`tks-factory-shed`): 1–2 × 4.5, `corrugated-metal`, sawtooth or gable roof, 1950–1990. **Leather / shoe works** (`tks-shoe-works`): 3–4 × 3.4, concrete, small windows, 1960–1990. |
| Industrial high | **Brick riverside warehouse** (`tks-brick-warehouse`): 2–3 × 4.5, `brick`, gable roof, by a canal (`waterfront` share), 1890–1930 (time periods: often gone). **Concrete warehouse** (`tks-warehouse`): 4–5 × 4.2, 1960 on. Recycle `warehouse`. |

Auto-zone presets: `Tokyo Shitamachi · residential · medium (row houses on roji)`,
`Tokyo Shitamachi · commercial · low (signboard shophouses)`,
`Tokyo Shitamachi · commercial · medium (covered shopping street)`,
`Tokyo Shitamachi · industrial · low (family workshops)`.

**Engine work for this pack**: row houses on real lots (J6); roji lanes (J3); potted plants,
drying decks, arcades, noren and lanterns (J9); `copper-front`, `kawara`, `irimoya`; the Toden
streetcar (Transport).

## 2. Tokyo Residential Wards (`tky-residential`)

The west and south wards: most of Tokyo's area. Category I low-rise residential zones (10 m) with
mid-rise zones along the arterials and round the stations. Small detached houses each with a gap
of half a metre to a metre all round, which you can barely walk down. Concrete-block walls, a
clipped hedge or one pine at the gate, a car parked nose-in under the house or in a carport.
Two-storey wooden apāto with open steel stairs. Tiled four-to-seven-storey mansions with stepped tops
on the road side. A shopping street from the station; a private railway at grade with level
crossings. Lanes 4–6 m, painted edge lines, no sidewalks.

**Look**
- Walls: `fiber-cement` (siding) 7, `stucco` (render) 3, `tile-cladding` 3 (mansions), `alc-panel` 2,
  `wood-siding` 1, `concrete` 1, `glass` 1 (architect houses). Colours: `@jp-siding:6,@mortar:2,@jp-tile:3`,
  white `#f0ece4`, dark grey `#4a4e52` and black `#2e3134` on newer houses (a modern minimal share).
- Roofs: gable 3, hip 2, shed 3 (north-sloping, from the north-side slant), flat 2. Materials:
  `slate` (thin cement slate) 3 `#3a3d42,#5a5148,#4f5a66`, `standing-seam-metal` 3 (`@galvalume`),
  `kawara` 2 (`@ibushi`, `@glazed-kawara`), membrane on flat roofs.
- Windows: `sliding-sash` 8, `picture` 1, `casement` 1. Many houses have a rolling shutter box over
  ground-floor windows.
- Trim: aluminium `#9aa0a4`, white, dark grey, brown.
- Street trees (arterials and parks only): `ginkgo` 3, `zelkova` 3, `hanamizuki` 3 (new), `yoshino-cherry` 2
  (river walks), `london-plane` 1, `trident-maple` 1 (new). Yard trees: `japanese-black-pine` (a
  pruned *niwaki* by the gate, new), `japanese-maple` (new), `camphor`, `yoshino-cherry`.
- Fences: `frontFence: { share: 0.7, styles: [['block-wall-low', 5], ['hedge-low', 2], ['aluminium-fence', 2]] }`
  (aluminium lattice fence is new, a simple bars kind), `backFence: block-wall`.
- Lamps: `jp-pole`.

**Lots**: estate 18 × 25; low 8 × 12; medium 5.5 × 11 (skinny houses) or 10 × 14 (apāto); high
16 × 22; commercial low 7 × 13, medium 9 × 15, high 20 × 24; office low 8 × 13, medium 12 × 18,
high 20 × 24; industrial low 8 × 14, medium 15 × 20, high 24 × 30.

**Buildings by zone**

| Zone | Buildings |
|---|---|
| Residential estate | **Prewar villa behind a stone wall** (`tkr-prewar-villa`): 2 × 3.0, `grand`, hip roof in `@glazed-kawara` or slate, render, a garden of pines and maples behind a stone or hedge wall, a gate roof, 1925–1960; setbacks front 6, side 3. **Architect-designed modern house** (`tkr-modern-house`): 2–3 × 3.0, flat or shed, concrete or dark metal, big picture windows to a court, `garages.attached`, 1990 on. |
| Residential low | **Two-storey detached house** (`tkr-house`): 2 × 2.9 (5.8 m + roof, under 10 m), gable/hip/shed, siding, sliding sash, a car nose-in on a paved front of 2.5 m (`driveway: 2.5`), `block-wall-low` with a gate, an AC unit on the wall, 1975 on; setbacks front 1.5, side 0.6, rear 1. **Postwar wooden house** (`tkr-showa-house`): 2 × 2.8, kawara gable, mortar, `amado` shutter boxes, a pine by the gate, 1955–1985. **Skinny three-storey house** (`tkr-kyosho`): 3 × 2.9 (8.7 m, under 10 m), 5–6 m wide, a car bay cut under the first floor, flat or shed roof, north slant (`slant: { north: [5, 1.25] }`), 1990 on. |
| Residential medium | **Wooden apāto** (`tkr-apato`): 2 × 2.8, gable/shed, siding, open steel stair and upper walkway (`outside-gallery`), a row of mailboxes and bikes, 1965 on. **Three-storey low-rise mansion** (`tkr-low-mansion`): 3 × 3.0 (9 m, fits the 10 m zones), tile or render, flat, balconies with laundry, 1985 on. **Paired skinny houses** (`tkr-kyosho-pair`): two 3-storey houses built as a pair (`semi`), one developer's design, 2000 on. |
| Residential high | **Tiled mansion** (`tkr-mansion`): 5–7 × 3.0 (15–21 m, inside 16–25 m districts), `tile-cladding`, flat, `balconies` 1.0 with laundry and AC units, **road-side slant step** (top 1–2 floors stepped back on the road face, J5), an entrance canopy and bicycle shed, 1975 on; front 1, side 1. **Arterial mansion** (`tkr-arterial-mansion`): 8–14 × 3.0 (24–42 m, inside 31–45 m), on the main roads, shops below, slant step, 1985 on. **Danchi walk-up row** (`tkr-danchi`, shared with Bayside): 4–5 × 2.8, painted concrete slab, balconies all along the south face, stair cores every two flats, set in parallel rows on a lawn with zelkova (`bigLot`), 1956–1975. |
| Commercial low | **Station-street shop** (`tkr-shop`): 2–3 × 3.2, `streetWall`, `flush`, shop floor with an awning, flat over it, trades greengrocer, bakery, pharmacy, florist, ramen, 1960 on. **Convenience store** (`jp-konbini`, shared): 1 × 4.0, `character: 'convenience'`, a glass front with a coloured band (generic, three-stripe fascia, no real brand), a small car park only on main roads (`roadside`), bike racks, 1975 on. **Coin parking + vending corner**: a lot with 3–5 paved bays, a pay machine and vending machines (furniture-only type, J9). |
| Commercial medium | **Shopping-street block** (`tkr-shotengai-block`): 3–5 × 3.2, tile or panel, signs, an arcade on some streets, 1965 on. **Family restaurant on the arterial** (`tkr-famires`): 2 × 4.0, `roadside`, dining room upstairs over parking (`foundation`/pilotis), a tall pole sign, 1975 on. **Clinic building** (`tkr-clinic`): 3–4 × 3.4, tiled, the clinics' signs stacked down the corner, 1985 on. |
| Commercial high | **Station building with a supermarket** (`tkr-station-mall`): 5–8 × 4.0, over or beside the station, at 70%, 1975 on. **Shops-under-mansion** (`tkr-shop-mansion`): 6–9 × 3.0, 1985 on. |
| Office low | **House turned office / small clinic** (`tkr-house-office`): 2 × 3.0, from `tkr-house` with a sign board, 1980 on. **Koban** (`jp-koban`). |
| Office medium | **Small office block** (`tkr-office`): 4–6 × 3.5, tile or ALC, slant step, 1980 on. **Real-estate / bank branch** (`tkr-branch`): 3–4 × 3.6, glass front, 1985 on. |
| Office high | **Arterial office** (`tkr-arterial-office`): 7–9 × 3.6 (25–31 m), panel and glass, 1985 on. **Ward office** (`tkr-ward-office`): 6–9 × 3.8, concrete, at 75%, 1965 on. |
| Industrial low | **Garage / car repair** (`tkr-garage`): 1–2 × 4.0, roll shutters, sheet metal, 1965 on. **Builder's yard**: sheds and a crane-truck bay, 1960 on. |
| Industrial medium | **Bus depot / delivery depot** (`tkr-depot`): 1 × 5.0, sheet metal, 1965 on. **Laundry factory**: 2–3 × 4.0, 1965 on. |
| Industrial high | **Private railway depot shed** (`tkr-rail-depot`): 1 × 7.0, long, metal, at 60%, beside the line. **Warehouse** (recycle `warehouse`). |

Auto-zone presets: `Tokyo Residential · residential · low (little detached houses)`,
`Tokyo Residential · residential · medium (apāto and skinny houses)`,
`Tokyo Residential · residential · high (tiled mansions)`,
`Tokyo Residential · commercial · low (station shopping street)`.

**Engine work for this pack**: the slant-plane step (J5); narrow lanes with edge lines (J3);
`block-wall-low`, `aluminium-fence`; the nose-in car bay under the house (`garageUnder` exists for
NYC; a carport-under variant without a door, `carportUnder`); the private-railway level crossing
(Transport).

## 3. Tokyo Station Fronts (`tky-ekimae`)

The sub-centres round the big terminals: Shinjuku, Shibuya, Ikebukuro. Commercial zones at
FAR 600–1000% on a pre-war plot pattern. The result is a forest of narrow 6–12 storey buildings,
each a different height and colour. Every floor of a *zakkyo* ("mixed occupancy") building is a
different bar, clinic, karaoke or restaurant, each with its sign. Signs are stacked on vertical
boards (*tate-kanban*) up the corner and lit at night. Between them run *yokochō*: alleys of tiny
two-storey bars under lanterns. On the plaza in front of the station stand department-store
terminals, pachinko parlours, a scramble crossing under big video screens, and the glass towers
of the redevelopments. The elevated line runs through with shops built into its arches.

**Look**
- Walls: `tile-cladding` 4, `metal-panel` 3, `glass` 3, `concrete` 2, `alc-panel` 2, `stucco` 1.
  Colours: `@jp-tile:4`, white `#ecebe6`, grey `#8a8d90`, black `#2a2c2e`, a few loud ones
  (`#c84a3a`, `#e3b52a`, `#2f6db3`) on 1 in 10.
- Roofs: flat 9 (membrane), with rooftop signs, water tanks, AC units and cooling towers; `shed` 1.
- Windows: `sliding-sash` 3, `ribbon` 3, `curtain-wall` 3, `small-punched` 2, `storefront` at
  street level.
- Street trees: `ginkgo` 3, `zelkova` 3, `london-plane` 2, `hanamizuki` 1. Plazas get
  `zelkova`.
- Lamps: tall steel `jp-avenue` lamps on the boulevards; `jp-pole` in the back streets; `suzuran`
  in arcades.
- Sidewalks: `pavers` (new: grey interlocking pavers with a yellow tactile strip, J9).
- `centerShare: 0.2` (station plazas).

**Lots**: residential estate 14 × 20, low 7 × 13, medium 10 × 16, high 40 × 45; commercial low
5 × 15 (pencils), medium 9 × 18, high 40 × 45; office low 7 × 15, medium 12 × 20, high 45 × 50;
industrial low 8 × 15, medium 15 × 20, high 25 × 30.

**Buildings by zone**

| Zone | Buildings |
|---|---|
| Residential estate | **Old garden house behind the station** (`tke-garden-house`): 2 × 3.0, kawara hip, render, behind a hedge and stone wall, 1930–1975 (rare; a survivor of the pre-boom streets). **Small design-apartment house** (`tke-design-flats`): 3 × 3.0, concrete, 2000 on. |
| Residential low | **Three-storey house on a back lane** (`tke-backlane-house`): 3 × 2.9, siding or render, 1985 on. Recycle `tkr-kyosho`. **Wooden apāto** (recycle `tkr-apato`). |
| Residential medium | **One-room mansion** (`tke-one-room`): 5–10 × 3.0, 6–9 m wide, tiled, narrow balconies, slant step, 1985 on. **Serviced apartments over shops** (`tke-flats-over-shops`): 6–12 × 3.0, 1990 on. |
| Residential high | **Tower mansion over a podium** (`tke-tower-mansion`): 30–45 × 3.2 (96–144 m), concrete with glass balcony rails (`balconies` 1.0), a 3–4 storey shop podium (`stepBack` + `tiers: [[0.1, 4]]`), `minLot: [36, 40]`, 2000 on. **Mid-rise mansion** (recycle `tkr-arterial-mansion`). |
| Commercial low | **Pencil building** (`tke-pencil`): 6–10 × 3.4 (≤ 34 m), 5–7 m wide, `streetWall`, `flush`, one window bay, a **vertical sign column** up the front (`tate-kanban`) and signs on every floor (`floor-signs`), external AC units on the side wall, 1975 on. **Yokochō bar row** (`tke-yokocho`): 2 × 2.6, a row-building of 3 m stalls on a back alley, `rowHouse`, sheet-metal roofs, lanterns and noren at every door, extract ducts on the roof, 1946–1960 (postwar black-market origin). **Ramen / standing-soba shop** (`tke-ramen`): 2–3 × 3.2, a ticket machine and a noren, 1960 on. |
| Commercial medium | **Zakkyo building** (`tke-zakkyo`): 7–12 × 3.4 (24–41 m), 8–12 m wide, tile, `floor-signs` on every floor, `tate-kanban` at the corner, a lift and a steel escape stair at the back, slant step on narrower roads, 1965 on. **Pachinko parlour** (`tke-pachinko`): 2–3 × 4.5, a windowless box with a huge lit fascia and a rooftop sign, `roadside` share, 1960 on. **Business hotel** (`tke-business-hotel`): 9–14 × 3.0, narrow, small windows, `character: 'hotel'`, 1975 on. |
| Commercial high | **Department-store terminal** (`tke-terminal`): 8–12 × 4.6, over the station (or `bigLot` beside it), stone or tile, a rooftop with a sign and a small garden, at 60%, 1930 on; in later periods with an office/hotel tower on top (`stepBack`, `tiers: [[0.25, 6]]`, to 48 floors, 2000 on). **Electronics / discount store** (`tke-big-store`): 7–9 × 4.2, covered in signs and banners, at 75%, 1975 on. **Glass shopping tower** (`tke-fashion-tower`): 10–14 × 4.4, glass and screens, 2000 on. |
| Office low | **Small office over a shop** (`tke-small-office`): 5–8 × 3.4, tiled, 1975 on. **Koban** (`jp-koban`, the station-front version with a square tower). |
| Office medium | **Mid-rise office** (`tke-office`): 9–14 × 3.8, panel and glass, 1980 on. **Cram school / clinic tower** (`tke-juku`): 7–10 × 3.4, banners on the front, 1980 on. |
| Office high | **Superblock office tower** (`tke-office-tower`): 30–52 × 4.2 (126–218 m), glass and stone, a plaza with zelkova, `minLot: [40, 45]`, 1971 on. **Tower with a hotel on top** (`tke-hotel-tower`): 30–45 × 4.0, 1975 on. |
| Industrial low | **Delivery depot in a back street** (`tke-depot`): 1–2 × 4.0, roll shutters, 1965 on. **Car park tower** (`tke-parking-tower`): 6–10 × 2.4, a mechanical car lift in a narrow box with a lit sign, 1975 on. |
| Industrial medium | **Multi-storey car park** (`tke-car-park`): 4–5 × 3.0, open decks, 1970 on. **Substation / telephone exchange** (`tke-exchange`): 3–5 × 4.5, windowless, 1965 on. |
| Industrial high | **District heating plant** (`tke-heating-plant`): 3–6 × 5.0, a stack, 1971 on. **Rail freight / goods shed under the viaduct** (`tke-goods-shed`): 1 × 6.0, long, 1925–1985. |

Auto-zone presets: `Tokyo Station Fronts · commercial · low (pencil buildings and yokochō)`,
`Tokyo Station Fronts · commercial · medium (zakkyo buildings)`,
`Tokyo Station Fronts · commercial · high (department-store terminals)`,
`Tokyo Station Fronts · office · high (superblock towers)`.

**Engine work for this pack**: `tate-kanban` and `floor-signs` (J9); pencil buildings (J6);
yokochō alleys (J3 roji with a bar-row type); shops under the viaduct, *gādoshita* (Transport);
the scramble crossing (new road marking `scramble`: diagonal zebra bands across a junction, plus
a `screen` feature, a big video screen on a building face at the junction).

## 4. Tokyo Business Core (`tky-marunouchi`)

The old company town between the palace and the main station, and the newer superblock districts
(Otemachi, Shiodome, Nishi-Shinjuku). Until 1963 everything here stopped at 31 m, granite-faced
eight-storey blocks in a level line. The redevelopments since 2000 keep that line as a stone
podium on the street and set the glass tower back above it. Wide sidewalks, plane and zelkova
rows, few signs, underground passages to the station, a moat and stone walls at the palace edge.

**Look**
- Walls: `granite` 4, `limestone` 2, `glass` 4, `metal-panel` 2, `terra-cotta` 1 (prewar),
  `brick` 1 (the station and a few Meiji survivors). Colours: `@granite:4,@limestone:2`, warm grey
  `#b8b2a6`, glass blue-grey.
- Roofs: flat 10 (membrane), with machine-room crowns on towers.
- Windows: `curtain-wall` 4, `ribbon` 3, `double-hung-1over1` 1 (prewar), `small-punched` 1.
- Street trees: `london-plane` 3, `zelkova` 3, `ginkgo` 3 (the ginkgo avenues), `camphor` 1 (new).
  Plaza trees `zelkova`, `camphor`.
- Lamps: `jp-avenue` (tall slim steel lamp, a cut-off head; generic).
- Sidewalks: `pavers` (stone-coloured).

**Lots**: residential estate 20 × 30, low 12 × 20, medium 20 × 30, high 45 × 50; commercial low
12 × 20, medium 30 × 40, high 50 × 55; office low 30 × 40 (31 m blocks), medium 40 × 45, high
60 × 60 (`bigLot`, at 70%); industrial low 12 × 20, medium 25 × 30, high 40 × 40.

**Buildings by zone**

| Zone | Buildings |
|---|---|
| Residential estate | **Embassy-style villa in a walled garden** (`tkm-walled-villa`): 2–3 × 3.4, render or stone, hip slate roof, `grand`, 1925–1980 (Bancho/Azabu edge). **Prewar concrete apartment house** (`tkm-dojunkai`, 1926–1934 style): 3 × 3.0, painted concrete, flat, a court (`court`), small windows. |
| Residential low | **Company housing block** (`tkm-shataku`): 4–6 × 2.9, painted concrete, balconies, 1955–1985. Recycle `tkm-dojunkai`. |
| Residential medium | **Postwar apartment slab** (`tkm-apartment-slab`): 8–12 × 3.0, white tile, 1965 on. **Serviced residence** (`tkm-serviced`): 10–12 × 3.1, glass and stone, 2000 on. |
| Residential high | **Luxury residential tower** (`tkm-residence-tower`): 30–45 × 3.4, glass, a hotel-like podium, `minLot`, 2000 on. Recycle the Station Fronts tower mansion (`tke-tower-mansion`). |
| Commercial low | **Ground-floor arcade in a 31 m block** (`tkm-arcade-block`): 8 × 3.8 (30.4 m), `streetWall`, granite, `cornice` at 31 m, shops at street level, 1920–1970. **Station-side kiosk row under the viaduct** (shared with `tke-` gādoshita, Transport). |
| Commercial medium | **Hotel in a 31 m block** (`tkm-classic-hotel`): 8–9 × 3.45, `character: 'hotel'`, stone, 1920–1970. **Shopping arcade over the moat edge**: 4–6 × 4.0, 1960 on. |
| Commercial high | **Department store on the main street** (`tkm-dept-store`): 8 × 3.8, granite, `cornice`, at 70%, 1930 on. **Podium-tower mixed use** (`tkm-podium-tower-shops`): 30–40 × 4.2 above a 31 m podium (`podium: 31`, J7), shops in the podium, 2002 on. |
| Office low | **Granite 31 m block** (`tkm-31m-block`): 8 × 3.8 or 9 × 3.45 (30.4–31.1 m), `streetWall`, `flush`, `cornice`, granite, punched windows, a heavy entrance, 1920–1975. **Prewar brick office** (`tkm-brick-office`): 3 × 4.0, red brick, slate mansard or gable, white stone bands, 1894–1923 (time periods only; the rebuilt replica in later periods). |
| Office medium | **Postwar 31 m office** (`tkm-postwar-office`): 9 × 3.45 (31 m), tile or panel, ribbon windows, `cornice` line, 1950–1975. **Modern 31 m infill** (`tkm-infill`): 8–9 × 3.8, glass and stone, 1990 on. |
| Office high | **Podium tower** (`tkm-podium-tower`): 30–45 × 4.4 (132–198 m) **over a 31 m stone podium** flush to the street, the tower set back 5–8 m (`podium: 31`, `podiumInset: 6`, J7), `bigLot`, 2002 on. **Superblock tower on a plaza** (`tkm-plaza-tower`): 25–40 × 4.2, glass, set back behind a planted plaza, 1971 on (Nishi-Shinjuku/Shiodome manner). **Twin-tower government seat** goes in landmarks. |
| Industrial low | **Service yard / loading dock building** (`tkm-service`): 2–3 × 4.5, 1960 on. **Substation**: windowless, 1960 on. |
| Industrial medium | **District heating and cooling plant** (`tkm-dhc`): 3–5 × 5.0, stack, 1975 on. **Car park building**: 5 × 3.0, 1965 on (recycle `tke-car-park`). |
| Industrial high | **Rail maintenance shed by the viaduct** (`tkm-rail-shed`): 1 × 7.0, 1910 on. **Mail sorting / freight terminal** (`tkm-mail-terminal`): 4–8 × 5.0, at 60%, 1930 on. |

Auto-zone presets: `Tokyo Business Core · office · low (31 m granite blocks)`,
`Tokyo Business Core · office · high (podium towers)`,
`Tokyo Business Core · commercial · high (main-street department stores)`.

**Engine work for this pack**: the podium rule (J7); the stone line at 31 m reads only if every
block keeps it, so `cornice` at the podium top; underground passage entrances (Transport); moat
and stone walls (Landmarks).

## 5. Tokyo Bayside & Works (`tky-bayside`)

The southern and eastern edge on the bay: Ota's thousands of small machine shops, Koto and
Shinagawa's warehouses and canals, the reclaimed islands. Logistics centres with spiral truck
ramps, a wholesale market, tower mansion clusters on old shipyard land (allowed from 1997 as
"high-rise residential attraction districts"), and the danchi estates. The guideway transit runs
on a concrete viaduct.

**Look**
- Walls: `corrugated-metal` 3, `metal-panel` 3, `alc-panel` 3, `concrete` 3, `tile-cladding` 2,
  `glass` 2, `fiber-cement` 1. Colours: grey `#9aa0a4`, cream `#e6e0d2`, factory blue-green
  `#5f8a8a`, white, `@jp-tile`.
- Roofs: flat 4, gable 3 (sheet metal), sawtooth 1 (new roof type `sawtooth`; `roof-monitors`
  covers it for now), shed 1.
- Windows: `industrial-grid` 3, `ribbon` 3, `sliding-sash` 3, `curtain-wall` 2.
- Street trees: `london-plane` 3, `zelkova` 2, `camphor` 2, `japanese-black-pine` 2 (seafront
  parks), `yoshino-cherry` 1 (canal banks).
- Lamps: `jp-pole` in works streets, `jp-avenue` on the islands. Ground: canals (the existing
  water tools).

**Lots**: residential estate 14 × 20, low 7 × 12, medium 60 × 25 (danchi slab), high 50 × 50;
commercial low 10 × 15, medium 20 × 25, high 50 × 55; office low 10 × 15, medium 25 × 30, high
45 × 50; industrial low 7 × 13 (*machi-kōba*), medium 30 × 45, high 110 × 90 (`bigLot`, at 60%).

**Buildings by zone**

| Zone | Buildings |
|---|---|
| Residential estate | **Old fishing-village house** (`tkb-fisher-house`): 2 × 2.8, kawara, wood, in a cluster on a lane by the water, `waterfront` share, 1925–1970 (Tsukudajima manner). **Canal-side townhouse** (`tkb-canal-townhouse`): 3 × 3.0, 2000 on. |
| Residential low | **Workshop-house** (`tkb-koba-house`): 2–3 × 2.9, the works on the ground floor, the family above, sheet metal, 1955 on. Recycle `tkr-kyosho`. |
| Residential medium | **Danchi walk-up row** (`tkr-danchi`, 4–5 × 2.8) in parallel rows on a lawn. **Wooden apāto** (recycle `tkr-apato`). |
| Residential high | **Tower mansion** (`tkb-tower-mansion`): 35–55 × 3.2 (112–176 m), glass balcony rails, a lit crown, a podium, `minLot: [45, 45]`, 2000 on. **Danchi high-rise slab** (`tkb-danchi-slab`): 11–14 × 2.9, long, open galleries on the north face and balconies on the south (`outside-gallery`), `bigLot`, 1970 on. |
| Commercial low | **Konbini** (`jp-konbini`, roadside version with a car park). **Workers' diner / set-meal shop** (`tkb-shokudo`): 2 × 3.0, noren, sheet metal, 1955 on. |
| Commercial medium | **Roadside supermarket / home centre** (`tkb-home-center`): 1–2 × 5.0, `character: 'bigbox'`, roof car park on some, 1980 on. **Pachinko on the bypass** (recycle `tke-pachinko`, `roadside`). |
| Commercial high | **Waterfront shopping mall** (`tkb-mall`): 3–5 × 5.0, `character: 'mall'`, at 60%, 1995 on. **Wholesale market hall** (`tkb-market`): 2–4 × 6.0, wide-span roof, at 50%, 1935 on (landmark-sized; also a design). |
| Office low | **Works office** (`tkb-works-office`): 2–3 × 3.4, ALC, 1965 on. **Koban** (`jp-koban`). |
| Office medium | **Logistics company office** (`tkb-office`): 6–10 × 3.8, panel, 1985 on. **Data centre** (`tkb-data-centre`): 5–8 × 5.0, windowless, cooling on the roof, 2005 on. |
| Office high | **Waterfront office tower** (`tkb-office-tower`): 20–30 × 4.4, glass, on a plaza, 1995 on. |
| Industrial low | **Machi-kōba machine shop** (`tkb-machi-koba`): 1–2 × 4.5, 6–8 m wide, roll shutter open to the street, lathes visible, sheet metal or ALC, wall to wall with its neighbours (`streetWall`, gap 0.3), 1955 on. **Sheet-metal / plating works** (`tkb-plating`): 1–2 × 5.0, ducts on the roof, 1960 on. |
| Industrial medium | **Warehouse** (`tkb-warehouse`): 2–4 × 5.5, ALC or metal, loading bays under a canopy, 1965 on. **Small factory with a sawtooth roof** (`tkb-sawtooth`): 1 × 6.0, 1950–1990. |
| Industrial high | **Multi-storey logistics centre** (`tkb-logistics`): 4–6 × 6.0 (24–36 m), a **spiral truck ramp** at one end (new feature `truck-ramp`), loading berths on every floor, at 60%, `bigLot`, 2005 on. **Steel works / shipyard shed** (`tkb-shipyard`): 1 × 14.0, crane rail, `waterfront`, 1920–1990. **Power plant / incinerator** (`tkb-incinerator`): 3–6 × 6.0, a tall stack (`smokestack`), at 60%, 1970 on. |

Auto-zone presets: `Tokyo Bayside · industrial · low (machi-kōba workshops)`,
`Tokyo Bayside · industrial · high (logistics centres)`,
`Tokyo Bayside · residential · high (tower mansions and danchi slabs)`.

## The small things (Japan-specific), and what exists

| Item | Engine has it? | Plan |
|---|---|---|
| Overhead utility poles and wire tangles | Wooden poles, one crossarm, one wire (no `streetLamps`) | **New pole kind `jp-concrete`** (J4): grey concrete poles 12–14 m, on one side of lanes, both on streets; 6.6 kV lines on top crossarms, a transformer can on 1 pole in 4, low-voltage and telecom bundles below, slack drop wires to every building, a pole-mounted LED lamp, a striped sleeve at the foot, an address plate. Wires sag between poles and cross the street at junctions. |
| Narrow streets without sidewalks, painted edge lines | `alley` (service, not zoned), `dirt-road` | **New road types** (J3): `jp-lane` 4 m, `jp-street` 6 m, `roji` 2 m, `jp-arterial`. |
| Curved traffic mirrors at lane corners | No | **New prop** `curve-mirror`: orange post, round convex mirror, at junctions of lanes (J9). |
| "Tomare" stop marking, school-zone colour | Stop lines exist | `stop-line` plus a painted triangle; a green or red-brown walking strip along lane edges (`edgeStrip` on `jp-lane`). |
| Vending machines | No | **New prop** `vending`: 1–3 machines, lit front, a can bin; outside shops, houses on corners, car parks, station plazas (J9). |
| Kei cars and kei trucks | No | **New vehicles** `kei-wagon` (tall box, 3.4 × 1.48 m, yellow plate), `kei-truck` (flatbed); also right-hand drive for every car in a Japanese pack (J1). Parked nose-in on house fronts, not on the street (street parking is rare). |
| Bicycle parking | No | **New prop** `bike-rack` (rows of bikes under a roof at stations; a few at every door). |
| Koban | No | **Shared type** `jp-koban` (small police box, red lamp; three variants). |
| Shrines | No | **Shared type** `jp-shrine-small` (a neighbourhood shrine: torii, a small hall under a gable roof with chigi/katsuogi, stone lanterns, a camphor, on a small lot) + the big one as a landmark. Torii as a structure (`B.STRUCTURES` `torii`) usable anywhere. |
| Temples | No | **Shared type** `jp-temple` (main hall under an `irimoya` kawara roof, a gate, a walled graveyard of stone markers, a bell house); the great temple as a landmark. |
| Noren, chōchin lanterns | No | **New features** `noren` (cloth over the door), `chochin` (red or white paper lantern by the door), odds per type. |
| Vertical signboards (tate-kanban) | `blade-sign` (one hanging sign) | **New features** `tate-kanban` (a tall vertical sign stack up a building corner, a lit box per floor, generic glyph-like stripes, never real names) and `floor-signs` (a sign band on every floor of a zakkyo). |
| Balconies with laundry | `balconies` odds | Add `laundry` (poles with hanging clothes and futons over the rail, on 30–60% of residential balconies). |
| Outdoor AC units | `ac-units` on flat roofs | **New feature** `wall-ac`: units on balconies and wall brackets, with the pipe duct running up the wall; every Japanese residential type. |
| Block walls and hedges | `block-wall` (1.85 m), hedges | `block-wall-low` (1.2–1.5 m, with a decorative pierced course); `aluminium-fence`. |
| Potted plants on the street (roji culture) | No | **New prop** `pots`: clusters of pots, styrofoam boxes, a bonsai shelf along house fronts in Shitamachi and lanes (J9). |
| Corrugated metal on old shops | `corrugated-metal` | Reuse; add rust streaks in the painter. |
| Pachinko parlours | No | Types `tke-pachinko` (big fascia sign, rooftop sign). |
| Konbini | `convenience` character | Shared type `jp-konbini` reusing `convenience` (fascia band, canopy off), bike racks and a bin station. |
| Station-front plazas | `plaza` character, `centerShare` | `centerShare` in Station Fronts; a bus/taxi rotary (a road shape: a one-way loop with island shelters; uses the existing roundabout tools with `jp` signage). |
| Fumikiri (level crossings) | Derived only, 2D marker | **New 3D crossing** (Transport). |
| Elevated lines with shops under the viaduct | Elevated rail, viaduct styles | **New viaduct style `jp-rc`** and **gādoshita** shops (Transport). |
| Covered shopping street (shōtengai arcade) | No | **New feature on a street**: an arcade roof over a whole segment (Transport/streets, J9). |
| Drying decks on roofs | No | **New feature** `monohoshi`: a railed deck on posts over a gable roof. |
| Sento chimney | `smokestack` | Reuse on `tks-sento`. |
| Manholes, drain covers (L-shaped gutters) | No | Close-level detail: the concrete *L-gata* gutter strip at lane edges (J3). |

## Trees

**In the library already**: `zelkova` (keyaki), `ginkgo`, `yoshino-cherry` (somei-yoshino),
`london-plane`, `saucer-magnolia`, `crape-myrtle` (sarusuberi grows in Tokyo gardens too). Use
them as they are.

**Trees to add** (treegen.js `Tr.SPECIES`, view3d `TREE_FORM`, `BARK`, the close level):
- `camphor` (kusunoki): a big evergreen with a dense, rounded, glossy crown on a stout trunk;
  shrine trees and parks. `{ trunk: 0.7, h: 1.0, w: 1.35 }`, colour `#4a7a42`, crown 6.
- `japanese-black-pine` (kuromatsu): a crooked dark trunk with flat cloud-pruned pads (*niwaki*)
  in gardens and at gates; tall, leaning and irregular on seafronts. Needs a new crown kind
  `cloud` (3–6 flat pads on branches). `CONIFER`. Colour `#2f4a36`.
- `japanese-maple` (iroha-momiji): small, layered, fine; green or red. `{ trunk: 0.5, h: 0.7, w: 1.2 }`,
  colour `#a8442f` on a share (autumn) / `#6f9a48`.
- `hanamizuki` (flowering dogwood): a common Tokyo street tree since the 1980s; small rounded crown,
  white or pink flowers. `{ trunk: 0.6, h: 0.75, w: 1.0 }`, colour `#e8d8d8`.
- `trident-maple` (tōkaede): an upright street tree with a narrow round crown. `{ trunk: 1.0, h: 1.05, w: 0.85 }`.
- `bamboo`: a shrub-like clump of tall thin culms (temple gardens, back fences); needs its own
  crown (`culms`). Planned here, built in the rural phase if time is short.
- Shrubs: `azalea` (tsutsuji, the clipped pink/white median and park hedge) as a shrub species and
  a hedge kind `hedge-azalea`.

Street tree mixes are weighted from the National Institute for Land and Infrastructure
Management's street-tree survey (ginkgo is Japan's most planted street tree, with cherry, zelkova,
hanamizuki, trident maple and plane close behind) and the Tokyo Bureau of Construction's road
greening pages.

## Transport

Tokyo's signature is rail: the loop and commuter lines (stainless cars with a coloured stripe), the
subway (entrances on the sidewalk under a square sign with a line-coloured circle), private
railways at grade with level crossings in the residential wards, elevated lines through the
station fronts with shops in the arches, one surviving streetcar line in the shitamachi, and a
rubber-tyred guideway on a concrete viaduct on the bay.

`biome.transit` per pack:

| Pack | `entrance` | `car` (subway) | `streetcar` | `commuter` (new key) |
|---|---|---|---|---|
| Shitamachi | `tokyo` | `tokyo-metro` | `toden` | `jp-commuter` |
| Residential | `tokyo` | `tokyo-metro` | — | `jp-private` |
| Station Fronts | `tokyo` | `tokyo-metro` | — | `jp-commuter` |
| Business Core | `tokyo` | `tokyo-metro` | — | `jp-commuter` |
| Bayside | `tokyo` | `tokyo-metro` | `agt` (on light-rail lines) | `jp-commuter` |

New `TRANSIT_CARS` (generic, no real liveries; the stripe is the line's own colour, which the engine
already uses):
- `tokyo-metro`: 20 m × 2.8 m × 4.1 m, stainless or white, 4 doors a side, a line-colour band at
  window level.
- `jp-commuter`: 20 m × 2.95 m × 4.1 m, stainless with a line-colour stripe, 4 doors, a pantograph.
- `jp-private`: 20 m × 2.8 m, painted body (cream, white, blue or silver), 4 doors, pantograph.
- `toden`: a single 13 m streetcar, 2.2 m wide, two doors, a pantograph, cream with a coloured band.
- `agt`: a rubber-tyred guideway car, 9 m × 2.5 m, rounded white body, wide windows, 6-car sets.

**Engine changes for transport**:
- `biome.transit.commuter`: `carsOf` uses it instead of always `coach`. A Japanese commuter train
  is 10–15 cars and 200–300 m long; at map scale use **6 cars** (120 m) at stations and on the line
  (a GTA-scale choice, noted). Platforms follow.
- **Subway entrance `tokyo`**: a stair down under a flat glass-and-steel canopy, a cube or pole
  sign with a line-colour circle and a white station-number badge; inside buildings it is a doorway
  in the ground floor with the same sign (new: an entrance can sit in a lot's frontage).
- **Level crossings in 3D (fumikiri)**: `Rail.crossings()` already finds kind `level`. Draw them:
  - a black-and-yellow striped boom each side;
  - the warning post with twin red lamps, an X sign and a direction arrow box;
  - the rails set in rubber or concrete panels across the road.
  - On `jp-lane` crossings: no boom on very narrow ones, just the lamp posts.
  - Export them as `crossing` objects (WORLD_FORMAT).
  - Close level: lamp hoods, the striped arms, bells.
- **Viaduct style `jp-rc`** (levels.js `autoStyle` for Japanese packs: a set `Lv.JP_PACKS`): a
  concrete rigid-frame viaduct, square columns every 10 m, a deck with a concrete parapet and
  overhead wire masts. Not the steel El.
- **Gādoshita** (shops under the viaduct): where an elevated track in a Japanese pack runs over
  open ground (not a road), its span between columns becomes **lots** (`viaductLots`). Each bay
  is a shop or izakaya filled in with a shutter, noren and sign, built from a short type
  (`jp-gadoshita-shop`, 1 storey × 4.5 m, its roof the deck). Needs rail.js to offer the ground
  under an elevated stretch as frontage, and the lot blocker to stop treating it as track land when
  the grade is elevated.
- **Station building**: an elevated (*hashigami*) station over the tracks, a concourse box on
  columns with stairs down each side, for private lines; a type the rail station tool uses in
  Japanese packs (`jp-station-small`).

## Engine work (all packs)

- **J1. Left-hand traffic.** Japan drives on the left, as will Okinawa and every rural pack.
  - Add `world.meta.driveSide: 'right' | 'left'`. It is **map-wide**, not per pack, because roads
    cross pack edges. A map whose packs are all Japanese defaults to left; the user can set it in
    map settings.
  - Places that change:
    - `R.lanes` (swap the sign of the lane offsets);
    - markings.js stop lines and lane arrows;
    - `R.parkStalls` lean;
    - highway ramp merge side;
    - roundabouts.js `CIRCULATION` (clockwise);
    - parked cars' side and heading;
    - right-hand drive on cars (mirror the cabin's driver side in vehicles.js);
    - bus stops on the left kerb;
    - export (`driveSide` in WORLD_FORMAT_V1.md; lane ids keep their `dir`, so the engine reads the
      side from `driveSide`);
    - the live link.
  - Default stays `right`, so no old map changes. This is the biggest single change. It touches
    roads, markings, roundabouts, vehicles and export, so it needs its own test (tests/drive-side.mjs).
- **J2. Pack filing.** Change `place(region, city, ids)` to take a country (`place(region, city, ids, country = US)`).
  Add `PACK_REGIONS['Japan'] = ['Kanto', 'Kansai', 'Chubu', 'Tohoku', 'Hokkaido', 'Chugoku', 'Shikoku', 'Kyushu', 'Okinawa']`.
  Then `place('Kanto', 'Tokyo', MB.defaults.tokyoPacks, 'Japan')`. The menus then show
  "Japan · Kanto › Tokyo" (packGroups already labels by country once there are two). The Okinawa
  packs file under region `Okinawa` with the same helper. **Coordinate with the Okinawa plan** so
  only one of the two adds `Japan` and the helper.
- **J3. Japanese road types.** In `roadTypes`:
  - `roji` (2.0 m, pedestrians and bicycles only, `surface: 'concrete'`, no sidewalk, lots face it,
    `noCars: true`, no poles);
  - `jp-lane` (1 lane 4.0 m shared, no sidewalk, **white edge lines 0.5 m in from each side** with
    an optional green or brown walking strip, no centre line, 20 mph, poles on the lot edge);
  - `jp-street` (2 × 3.0 m, 0.75 m edge strips or a 1.5 m raised sidewalk on one side, centre line
    dashed);
  - `jp-arterial` (4–6 lanes, 3.5 m sidewalks with tree pits and a planted azalea median).
  - Also needed:
    - lots and auto-zone work on `roji` and `jp-lane` (not `service`);
    - an **Article 42-2 setback**: on any road under 4 m, buildings (not walls) stand 2 m from its
      centre line, applied in buildings.js from the road width, whatever the type's front setback;
    - the concrete L-gutter along lane edges at the close level.
- **J4. Japanese poles and lamps.** A pack key `poles: 'jp-concrete'` (see the small-things table),
  and lamp kinds:
  - `jp-pole` (an LED head on an arm on the utility pole);
  - `jp-avenue` (a tall slim steel pole, flat head);
  - `suzuran` (twin hanging bell lamps, shopping streets).
  - Wires carry on across junctions, as now.
  - The pole count is what makes the scene read, so the drop wires to buildings matter as much as
    the poles.
- **J5. Slant-plane steps.** A type key `slant: { road: 1.25 | 1.5, north: [5, 1.25] | [10, 1.25] }`
  for any height:
  - From the fronting road's width (road + far sidewalk), cut away the floors that break the plane
    on the **front face only**, one storey at a time, with a flat roof terrace on each step.
  - The north-side rule cuts the north face (the lot face nearest grid north) the same way, or
    gives a single-pitch roof sloping down to the north on houses.
  - Mansions then get their stepped tops on narrow streets and straight fronts on wide ones,
    automatically.
  - Independent of `stepBack`/`tiers`.
- **J6. Small lots and pencil buildings.**
  - Per-pack `minLotArea` and `minLotDepth` (defaults 60 and 12) in zones.js, so Shitamachi row
    houses can stand on 3.6 × 10 m lots and yokochō stalls on 3 × 6 m.
  - Check that the building fitter keeps a 5 m wide, 15 m deep building (a stair or lift core, one
    bay of windows) rather than collapsing it (the `minWidth` path in buildings.js around line 823).
  - Check that a row of 5 m pencils with `streetWall` reads as separate buildings of different
    heights, not one block: give each its own seed-driven height inside the type's floors range
    and its own wall colour (they are separate owners).
- **J7. Podium towers.** A type key `podium: 31` (metres) and `podiumInset` (metres):
  - the building rises flush to the street to the podium height (rounded to whole floors), with a
    `cornice` there;
  - the tower above is inset on the street faces (or on every face if `podiumAll`);
  - unlike `tiers`, the cut is at a fixed height, not a fraction of floors, so every block lines up
    at 31 m.
- **J8. Shared Japanese materials** (see "The look"): `tile-cladding`, `alc-panel`, `copper-front`
  walls; `kawara` roof material; `irimoya` and `sawtooth` roof types; `sliding-sash` windows. Each
  needs a painter, a normal-map row, a close-level check and a WORLD_FORMAT vocabulary line.
- **J9. Props and features.**
  - Props: `vending`, `bike-rack`, `curve-mirror`, `pots`, `bin-station`.
  - Building features: `noren`, `chochin`, `tate-kanban`, `floor-signs`, `wall-ac`, `laundry`,
    `monohoshi`, `outside-gallery`, `truck-ramp`, `screen`.
  - Street pieces: the `arcade` (a roof over a whole street segment on posts at the shopfronts,
    translucent panels, `suzuran` lamps hung from it); `pavers` sidewalks.
  - New trades with sign colours: `ramen`, `izakaya`, `sembei`, `tofu`, `sake`, `greengrocer`,
    `bakery`, `pharmacy-jp`, `karaoke`, `game-centre`, `pachinko`, `clinic`, `real-estate`,
    `noodles`.
  - Signs are generic coloured boards with abstract stripes, never real names or real logos.
- **J10. Shared Japanese building types** (prefix `jp-`, used by Tokyo, Okinawa and rural):
  `jp-koban`, `jp-konbini`, `jp-shrine-small`, `jp-temple`, `jp-station-small`,
  `jp-gadoshita-shop`, `jp-school` (a three- or four-storey concrete school with a big sand
  playground, a pool on the roof or beside it, at 60%). Fill helper `JP = (s) => TOKYO.flatMap(...)`,
  the way `SUB` fills several packs.

## Landmarks (every map, ready-made designs, generic)

Built in landmark-designs.js, added to `MB.defaults.everyMapLandmarks` with a migration, with
close-level versions (Better GFX):

- **Lattice broadcast tower** (`d-tky-lattice-tower`), in the manner of the 1950s red-and-white
  steel towers: four splayed legs on concrete footings, a lattice that tapers, two observation
  decks as glazed boxes, an antenna mast. Built at **about 75%** (250 m) because its footprint is
  over 80 m square. Close level: the lattice members, decks with mullions, aircraft-warning
  striping. Easy to place on a park lot.
- **Great temple gate with a lantern** (`d-tky-temple-gate`): a two-storey red-lacquered gate under
  an `irimoya` kawara roof with a huge red paper lantern in the passage. A shopping arcade of
  souvenir stalls runs to it (`tks-nakamise` row type), then a main hall and a five-storey pagoda.
  At 60–70% for the compound, the gate true size. Snaps to face a street (`B.archSpot` pattern).
- **Forest shrine** (`d-tky-forest-shrine`): a huge plain wooden torii, a gravel approach through
  camphor woods, a hall under a sweeping copper roof (patina green, `@copper-patina`). At 60%.
- **Red-brick terminal station** (`d-tky-brick-station`): a long red-brick Renaissance-revival
  station with white stone bands and domed end pavilions, generic (not a copy of any station). At
  60%. It faces the Business Core's main street.
- **Castle moat and stone walls** (`d-tky-castle-moat`): a stretch of dressed-stone battered wall
  above a moat, a white plastered corner turret (*yagura*) under an `irimoya` roof, an old pine.
  Placed along a road edge.
- **Twin-tower government seat** (`d-tky-twin-towers`): a stone-grid twin tower joined by a
  podium, in the manner of postmodern civic towers. At 75%.
- **Scramble crossing** (not a building): the `scramble` marking plus screens on the corner
  buildings. A preset in the road tools, not a design.

## Time periods

- **Before 1923** (Meiji/Taishō): wooden row houses, brick warehouses and the first brick offices,
  kura storehouses, temples. Streetcars everywhere (Toden used on all city streets).
- **1923–1945** (after the earthquake): kanban-kenchiku shophouses, Dojunkai concrete apartments,
  31 m granite offices, department-store terminals, sento.
- **1945–1963** (rebuilding, the 31 m era): yokochō bar rows, mortar houses, the first danchi
  (1956), the lattice tower (1958).
- **1963–1990** (FAR era, high growth, the bubble): mansions, zakkyo, pencil buildings, wooden
  apāto, the first superblock towers (1971 on), pachinko, konbini (1974 on), big danchi slabs.
  Streetcars removed (1967–1972) except one line.
- **1990 on**: skinny three-storey houses (1987 rule), siding everywhere, tower mansions (1997 on),
  podium towers (2002 on), logistics centres, data centres.

## Phase 1b plan: the private railway (approved)

**Today** (probe on a Tokyo map, 2026-12-15): a commuter line in a Tokyo pack draws as a single
track (standard gauge, a line-coloured stripe down the middle) with the American three-car
`coach` on it, no overhead wires, no line fence; a level crossing is only a 2D marker, nothing in
3D; and the train placed out on the line can stand across a road. Lots keep 4.5 m off the track
(rail.js blocker), so houses on a road beside the line already back onto it.

**What 1b builds** (all keyed by the pack, so American packs keep their look unless noted):

1. **The train**: `TRANSIT_CARS['jp-private']`, 20 m × 2.8 m × 4.0 m, four doors a side, a
   pantograph on alternate cars, a painted body (cream, white, silver or blue, seeded per line)
   with a window band and the line's colour as a stripe. New `biome.transit.commuter` picks the
   car for commuter lines (`carsOf` today always gives `coach`); Tokyo's packs say `jp-private`.
   Six cars at a station and out on the line (GTA scale; a real one is 8–10).
2. **Two tracks**: `biome.transit.tracks` (Tokyo 2; default 1) draws a commuter line as two
   tracks 3.8 m apart on one wider ballast bed (about 9 m), with concrete sleepers at the close
   level; `biome.transit.gauge` (Tokyo 1.067 m, the narrow gauge most Tokyo private lines use;
   default 1.435). No new segment field and no migration of lines: the pack decides, so an old
   Tokyo map gets it on load. The lot blocker widens to the bed.
3. **Overhead line** (`biome.transit.overhead: 'jp'`): a steel portal over both tracks every
   ~40 m (two pipe masts and a beam, typical spacing, assumed), drop arms, the contact wire
   about 5.1 m over the rail with its messenger above, a feeder along the mast tops. American
   commuter lines stay unwired (diesel).
4. **Line fence**: a grey mesh fence (the `chain-link` kind) along both sides of the bed, broken
   at crossings and stations; houses back onto it.
5. **Level crossings in 3D (fumikiri)**, from `Rail.crossings()` kind `level`, styled by
   `biome.transit.crossing`:
   - `jp`: on each approach, on the side traffic keeps to, a warning post about 3.6 m tall with a
     yellow-and-black striped foot, the yellow-and-black X sign on top, two red lamps back to
     back, a direction-arrow box and a bell housing; a gate machine with a yellow-and-black
     striped arm across the approach lane. Lanes under 4 m (`jp-lane`, `jp-roji`) get the posts
     but no arms. Dark rubber or concrete panels across the road over the bed; a stop line on
     each approach (Japan stops before every crossing); a yellow "crossing ahead" diamond sign
     about 30 m out.
   - `us` (proposed in the same pass, since US crossings show nothing today either): crossbuck
     posts with flashing lights and a white-and-red striped gate arm.
   - Arms drawn **raised** (traffic flows; no train moves in the editor); export carries each
     arm's pivot, direction and length so an engine can lower it.
   - The line fence and overhead portals keep clear of the road; no train stands across a road
     (also fixes American maps).
   - Close level: lamp hoods, striped arms, sign boards, the bell.
6. **Small station** (`jp-station-small`): two side platforms either side of the double track,
   six cars long, a canopy over the middle third, yellow tactile strips, and a small ground-level
   station building at one end built as a real building (`B.freeLot` + a pack type) with ticket
   gates in its doorway. The bridge (hashigami) station over the tracks waits for phase 6.
7. **Export / live link**: a `crossings` list in WORLD_FORMAT v1 (additive: position, rail and
   road ids, style, posts, arms); the track's `tracks`, `gauge` and overhead portals in
   `rail.segments[].resolved`. The Godot cookbook shows them through the editor's own view; the
   blockout fallback draws the posts.
8. **Clash audit** (tests/lib-clash.mjs) grows: no train across a road, no lot or building inside
   the line fence, no crossing post on the road or in a building, no overhead mast in a building.

**Tests**: tests/tokyo-rail.mjs: crossings have posts and arms (none on narrow lanes, posts on
the keep-left side), six-car `jp-private` trains, two tracks at the narrow gauge, portals every
~40 m, no train across a road, an American map's crossings in the `us` style, the export lists
the crossings; the clash audit on a Tokyo map with a line; close shots `gfx-fumikiri`,
`gfx-jp-private`. Save version 68: the migration fills `biome.transit` on old Tokyo maps.

**Decisions (approved 2026-12-15)**: a. arms drawn raised; b. American packs get real crossings
(`us` style) in the same pass; c. a ground-level station now, the bridge station in phase 6;
d. narrow gauge for Tokyo.

**As built (1b, save version 68, ?v=324)**:
- rail.js: `Rail.transitAt`, `Rail.spec(seg)` (`{tracks, gauge, overhead, fence, sleepers}`, from
  the pack at the segment's middle; commuter, non-street lines only), `Rail.trackOffsets`,
  `Rail.bedHalf`, `Rail.crossingsOn`, `Rail.trainSpot` (a train 6 m clear of every crossing),
  `Rail.portals` (shared by the 3D view, export and audit), `Rail.lineFences()` (drawn with the
  map's fences in 2D and 3D, not stored), `Rail.crossingLayout(c)` (posts, arms, signs, panel, stop
  lines; the 3D view, export and audit read it), `Rail.platformHalf` (the train's length + 6 m,
  at least `transit.platform` or 30 m: view3d sets `Rail.trainLength`) and
  `Rail.stationLayout(st)` (platforms, the building's footprint, forecourt and gates, `keepOut`).
  The lot blocker widens to the bed and keeps lots off platforms and the station building; a
  station added or moved re-lays the lots along its track.
- The station building (`jp-station-small`, `fills: []`) stands behind a platform at the end with
  the shortest walk to a road, front away from the line, floor at platform height on a
  foundation (steps down), a paved forecourt to the road, a flat canopy over the front door and a
  name board with the line's colour. Built by view3d (`V3.stationBuildingFor`) and written by the
  export into `buildings[]` with `station`. Ticket gates: four cabinets on the platform at its back
  door.
- Crossing detail (lamp hoods, the bell, sign boards, striped arms) is drawn in the main 3D view,
  not a separate close level.
- Export: `rail.segments[].resolved.{tracks, bedHalfWidth, sleepers, overhead}`,
  `rail.crossings`, `rail.lineFences`, `rail.stations[].resolved`; WORLD_FORMAT_V1.md documents them.
- Not done in 1b: the Godot blockout fallback drawing posts (the cookbook shows the editor's own
  view, so crossings appear there). A segment with a station gets no train out on the line (as
  before: the station's train stands at the platform).
- Tests: tests/tokyo-rail.mjs (shots `tokyo-rail-*`); lib-clash.mjs's rail checks run wherever the
  audit runs.

## Order

0. **Japan foundation**: built once for Tokyo, Okinawa and rural Japan; see JAPAN_FOUNDATION_PLAN.md,
   whose settled names win over this plan's. It covers: J1 left-hand traffic, J2 pack filing, J3 road types and the 42-2 setback, J4 poles
   and lamps, J8 materials, J9 props (vending, bikes, mirrors, pots, AC, laundry, noren, lanterns),
   J10 shared types (koban, konbini, small shrine, temple), kei cars, the new trees. Save version
   bump + migration (adds the shared types and the new materials/palettes to old maps). Tests:
   tests/drive-side.mjs, tests/jp-foundation.mjs.
1. **Tokyo Residential Wards**: the biggest share of the city and the most foundation reuse; adds
   J5 (slant steps), the carport-under house, `block-wall-low`, the private-railway look and the
   3D level crossing.
   - **1a built** (save version 66): the pack, its 30 types (29 `tkr-`/`jp-` plus the recycled
     warehouse), presets and filing; J5 on the road side; the carport-under house and the paved
     house front; balconies with laundry, wall AC, apato walkways, vending machines and bicycles;
     the new fences, trees and the kei wagon; the left-hand offer. As built: JAPAN_FOUNDATION_PLAN.md
     part 3. Since then (save version 67): Japanese yards (`biome.garden: 'japanese'`: gravel fronts,
     clipped niwaki and azaleas, holly hedges, pots and pot stands; laundry stands, steel sheds; a veranda, stone lantern, basin and stepping stones behind
     older houses; no porches), the flat-slat aluminium fence in silver and bronze, the bamboo
     fence, parked kei wagons in house fronts; traditional houses (`jp-plaster-timber` and
     `jp-cedar-board` walls, `jp-lattice` and `jp-shoji` windows, a sliding entry door under a
     tiled hisashi, dark-wood `type.trimColors`, the new `tkr-wooden-house`). Left out for now: coin parking (a furniture-only
     type), the north-side slant, the kei truck, the shrine/temple/station/school shared types.
   - **1b built** (save version 68): the private-railway look and the 3D level crossing.
2. **Tokyo Shitamachi Lanes**: J6 (small lots), roji, row houses, kanban kenchiku, arcade streets,
   sento, `copper-front`; the Toden streetcar.
   - **Built** (save version 69, ?v=325): the pack, its 29 `tks-` types plus the recycled koban,
     clinic and warehouse, four presets, filed under Japan > Kanto > Tokyo. Row houses on 4.5 × 13.5
     lots (J6 is still not built: `MIN_LOT_AREA` keeps the 3.6 × 10 lot out). New: `odds.noren`
     (cloth over shop doors), `odds.chochin` (red lanterns either side of an izakaya door),
     `odds.rojiPots` (pots and plants along a house front built to the lane; none where vending,
     bicycles or a front garden stand), `odds.dryingDeck` (a steel deck with washing over the
     front of the roof); `type.kura` (a white storehouse in a back corner of the yard);
     `type.frontFence` (a type's own front fence, over the pack's); the `temple-wall` fence (a
     plastered wall under a tiled cap, `capRoof`); `odds.smokestack` on a non-factory (the
     bathhouse's slimmer, lower boiler stack); `biome.shopLamps: 'suzuran'` (a street where most
     zones are commercial gets lily-of-the-valley lamps instead of poles); the `jp-shotengai` road
     type (6 m, no cars, `arcade: true`: steel columns every 6 m, trusses, a closed pitched roof
     6.8–8 m with a raised ridge vent, lamps under the ridge); the `toden` streetcar (13 m, cream
     and rose, pantograph) via `transit.streetcar`. The hotel is `tks-business-hotel`, not
     `tks-ryokan-hotel`. Left out: J6 itself, signs over each arcade shop, drain-pipes and gas
     meters, the canal `waterfront` share for the brick warehouse. Test: tests/tokyo-shitamachi.mjs.
3. **Tokyo Station Fronts**: pencils and zakkyo with `tate-kanban` and `floor-signs`, yokochō,
   pachinko, terminals; the `jp-rc` viaduct and gādoshita shops; the scramble crossing.
   - **3a built** (save version 70, ?v=326): the pack, its 30 `tke-` types plus the recycled
     skinny house, apato, arterial mansion, koban, convenience store, clinic and car repair garage,
     four presets, filed under Japan > Kanto > Tokyo. New: `odds.floorSigns` (a sign box on the
     front of every upper floor, each a different tenant's colours), `odds.tateKanban` (a tall
     sign board standing 0.25–1.15 m out from the front near one end, from the first floor to near
     the roof, a tenant's panel per floor on both faces; it takes whichever end is clear of the
     street's poles, or is left off), `odds.bigFascia` (a pachinko parlour's lit band across the
     front), `odds.roofSign` (the hotel's roof sign on any flat-roofed type), `biome.sidewalks:
     'pavers'` (grey pavers with a yellow tactile strip 0.75 m in from the kerb); trades ramen,
     pachinko, karaoke, electronics, fashion. Differs from the plan: pencils are 5–6 storeys in
     commercial low (the cap table's 6 / 24 m) and a `tke-tall-pencil` of 7–10 storeys fills
     commercial medium; the department-store terminal is two types (`tke-terminal` 8–12 floors,
     `tke-terminal-tower` 30–45 with the tower stepped back); the mechanical parking tower went to
     industrial high (its 6–8 storeys are over the low and medium caps); no `centerShare` (it lays
     out American plazas and malls; the station plaza comes with 3b); the `jp-avenue` lamp is the
     foundation's wide-road light pole; "lit at night" is not drawn (the 3D view's hours stop at
     19:00). Test: tests/tokyo-ekimae.mjs.
   - **3b built** (save version 71, ?v=327): `biome.transit.viaduct: 'jp-rc'` on all three Tokyo
     packs makes Auto pick the concrete rigid-frame viaduct for their elevated lines (a truss still
     for a long crossing over water): paired square columns about every 10 m, moved or left out
     where they would stand on a road, track or water, cross beams, deep edge beams, a drainpipe on
     every other column. Gādoshita: its bays over open level ground (3–10 m under the beams) are
     closed in as izakaya (noren, red lantern), glass-fronted shops or shuttered units with a sign
     band, about one in six left open as a passage, an end wall where a run of shops stops.
     Street poles keep out from under any elevated deck and the wires break across it
     (`p.breakBefore`). The scramble crossing is a road node's `scramble` (the Markings tool's
     "Scramble crossing": click a junction of three or more roads; again to take it off):
     zebras across every arm just outside the corners, a stop line behind each, two diagonals
     corner to corner where four arms meet; drawn in 2D and 3D, exported as the node's
     `scrambleLayout`. `odds.screen`: a 16:9 video screen in a dark frame high on the front at the
     end nearer the junction, with a picture and caption band lit on it (fashion tower 0.7,
     terminal tower 0.5, terminal and big store 0.4, zakkyo 0.12). Fixed on the way: every
     station-front sign (and the screen) stops at the top of the front face, so none hangs in the
     air before a stepped-back tower or above the slant plane's first step. Differs from the plan:
     the shops under the viaduct are drawn with it, not laid out as lots (`viaductLots`), so they
     are not buildings in the export; the station plaza and bus rotary are left to the existing
     roundabout tools (no new code); the screens are a feature on the big types, not tied to a
     scramble node. Test: tests/tokyo-station.mjs.
4. **Tokyo Business Core**: J7 (podium towers), 31 m blocks; the red-brick station and moat.
   - **4 built** (save version 72, ?v=328): `tky-marunouchi` with 25 own types and five recycled
     (station-front ramen bar and car park, the convenience store, the koban, and the tower
     mansion as a second residential-high type), three presets, filed under Japan > Kanto > Tokyo.
     J7 is `type.podium` (metres, rounded to whole storeys of the type's floor height),
     `podiumInset` (default 6), `podiumAll` (set back from every face, not only the front),
     `podiumMaterials`, `podiumWindows`: on a building of 10+ floors buildings.js resolves
     `r.podium = {floors, inset, all, wallMaterial, wallColor, windowStyle}` and view3d builds it
     as two parts, the podium the full footprint in its own stone and windows up to the cut with a
     roof cap there, the tower the footprint clipped `inset` behind the front wall (or offset in
     on all sides) above it (V3.podiums lists the cuts for tests). The 31 m blocks are 8 × 3.8 m
     or 9 × 3.45 m with a cornice, so the street line lands at 30.4–31.1 m; the office podiums top
     out at 30.8 m, the shopping podiums at 29.4 m (7 × 4.2). Differs from the plan: the lamp is
     the foundation's `jp-tall` (no new `jp-avenue` lamp); the residential tower's podium is 13 m
     (4 floors) and set back on every side; the business hotel is not recycled (its storeys break
     the 9-floor commercial-medium cap); the kiosk row under the viaduct is the 3b gādoshita, not a
     type; the red-brick station, moat and stone walls wait for landmarks (phase 6). Test:
     tests/tokyo-business.mjs.
5. **Tokyo Bayside & Works**: machi-kōba, logistics with truck ramps, tower mansions, danchi,
   the guideway.
   - **5 built** (save version 73, ?v=328): `tky-bayside` with 22 own types and six recycled
     (the skinny house, the danchi walk-up and the apato, the convenience store, the pachinko
     parlour, the koban), three presets, filed under Japan > Kanto > Tokyo, concrete poles. New:
     `odds.truckRamp` (feature `truck-ramp`): the logistics centre gives up the end of its front
     (up to 30 m, the building's depth) to a round concrete ramp climbing one turn a floor round a
     solid core, from the street to the roof, a parapet on its rim and columns at a quarter turn
     (view3d `truckRamp`, V3.truckRamps for tests). The machi-kōba stand wall to wall on the lane
     (`streetWall`, `flush`, 6–7 m wide); the sawtooth factory is a `factory` with no stack, so
     it takes the existing north-light `roof-monitors` (no new `sawtooth` roof type); the
     incinerator has its stack; the tower mansion stands on a 3-storey podium (J7, `podiumAll`).
     Differs from the plan: a second office-high type, the bayside hotel tower (20–28 × 4.0),
     since every Tokyo office tower already built is over the 135 m cap; the waterfront shopping
     building is a `shop` (the `mall` character lays out an American mall and its parking); the
     fishing-village house and the shipyard shed are not `waterfront` (that keeps a type to lots
     running into the water, so they would never build on dry land); no `japanese-black-pine`
     (it reads as a fir; plane, zelkova, camphor and cherry); the lamp stays the concrete pole's
     own (no `jp-avenue`); the danchi slab's galleries are balconies (the apato's
     `outside-gallery` is a two-storey steel walkway); the guideway transit waits for transport
     extras (phase 6); the trailers at the docks still line the whole front, the ramp's end too.
     Test: tests/tokyo-bayside.mjs.
6. **Landmarks and transport extras** (lattice tower, temple gate, forest shrine, twin towers;
   `tokyo` subway entrances, the Japanese train cars, elevated stations), each with its close-level
   version.
   - **6 built** (save version 74, ?v=329). Transport: `TRANSIT_CARS` gains `jp-commuter`
     (stainless, the line's colour as its stripe, six cars), `tokyo-metro` (stainless or white, six
     cars; a style's own `cars` now wins for any kind of line) and `agt` (short rounded white
     guideway cars, six to a set); the packs' `transit` now carries `entrance: 'tokyo'`,
     `car: 'tokyo-metro'`, `concourse: true`, `commuter: 'jp-commuter'` (the residential wards keep
     `jp-private`) and, on the bay, `streetcar: 'agt'`. The `tokyo` entrance: a stair between low
     tiled parapets under a flat glass canopy on four posts, a cube sign on a pole with the line's
     colour round a white disc. The concourse (`transit.concourse`, rail.js `Rail.CONCOURSE`): a
     glazed bridge 10 m along the line over the tracks and the station building, its floor 6.8 m
     over the platforms, columns on the platforms, a stair up from each platform, in the export
     as the station's `resolved.concourse`. Landmarks (every map, `MB.defaults.tokyoLandmarks`):
     the lattice broadcast tower (new structure `lattice-tower`, 250 m at 75%), the great temple
     gate with its lantern (structure `temple-gate`) before a main hall and a five-storey pagoda,
     the forest shrine behind a great torii (structure `torii`), the red-brick terminal station
     with domed end pavilions, the castle wall and turret (structure `ishigaki`, a battered
     stone base), the twin-tower government seat (180 m). Differs from the plan: the close-level
     versions move to phase 7 (Better GFX) with the rest; the subway's train stands underground
     so it is not drawn (its cars are checked by name); the guideway runs on the light rail's
     concrete beam viaduct, on rails (no rubber-tyre guideway yet); no `tks-nakamise` stall row;
     the moat is drawn with the water tools; no gravel approach or camphor wood round the shrine
     (trees and surfaces do that). Tests: tests/tokyo-transit.mjs, tests/tokyo-landmarks.mjs.
7. **Better GFX pass** on everything new: poles and wires, vending machines, signs, crossings,
   viaduct, the new roofs and materials at the close level; `gfx-*` close screenshots.
   **Built** (js/close-city.js, records from view3d.js cityRec; the rail build's own in `railCity`
   and, per viaduct segment, `viaCity`): kawara roofs (`kawara`: every pitched kawara or Ryukyu
   roof records its faces as built, eave to ridge; the close level lays rolled tile lines 265 mm
   apart up each slope, course steps across, round eave tiles, the ridge's stacked tiles with a
   ridge-end tile at each end, hip ridges; Ryukyu red with white mortar lines; the temple gate's
   two roofs at temple scale); vending machines (sample cans, buttons, coin/note slots, return
   lever, drop handle, kick plate, light band); tate-kanban (steel frame on both faces, tenant
   dividers, three gooseneck lamps a face, stays to the wall) and floor signs (lip, two lamps);
   concrete poles (step bolts, porcelain insulators, arm braces, transformer bushings, leads and
   cutouts, telecom closure, sleeve band, lamp clamp and photocell); Japanese level crossings (lamp
   hoods and lens rims, bell dome, the X's centre plate, arm hubs, counterweights, reflectors, tip
   caps); the viaduct (`via-col`: chamfers, number plate, downpipe clamps and shoe) and its
   gadoshita lanterns (`chochin`); the torii (wedges, pillar rings, framed tablet, copper caps); the
   truck ramp (lane lines, kerb, handrail on posts, lamps); the concourse (glazing bars, waist
   rail, stair nosings, handrail posts); the `tokyo` entrance (tile joints, coping, handrails down
   the well, glazing bars, base plates, sign cap); the lattice tower's feet (base plates, anchor
   bolts, gussets). Differs from the plan: the trains (`jp-commuter`, `tokyo-metro`, `agt`) get no
   close-level parts yet (no train has any); the overhead wires keep the middle level's (they are
   thin already). Test: tests/tokyo-gfx.mjs (`gfx-tky-*` shots).
   After review (the user: the dock trailers looked far too big for Japan): `biome.trucks` 'jp' on
   every Tokyo pack, 'jp-port' on Bayside: cab-over wing trucks (10 t, 12 m; 4 t, 8.4 m) and 40 ft
   container chassis instead of the 14.6 m US trailer (view3d jpTruck; save v75). Vending machines
   now give way to the bicycles parked along a front. Tests: tokyo-bayside (trucks, migration),
   tokyo-gfx (vending/bikes).

Each phase: data, engine work, migration, test (tests/tokyo-packs.mjs, rows in tests/README.md,
checking every zone builds the pack's types, lots match, the cap table holds, flags show), review
shots (tests/pack-review.mjs), full suite, push.

Ids and names checked against defaults.js: no `tk*` type prefix, no `TKS`/`TKR`/`TKE`/`TKM`/`TKB`
/`JP` const, and no `jp-` ids exist today. Defaults list `MB.defaults.tokyoPacks`. Shared consts:
`TKY_TREES`, `TKY_SHOPS`, `JHOUSE` (a Japanese house on its lot: 0.6 m side gaps, a car bay, wall
AC), `JWALL` (street wall, flush, door porch), `JROW` (row houses).

## Not in this round

Night lighting of signs (the engine has no night mode yet; lit signs read as bright colours by
day), the Shinkansen, the Yamanote loop as a named preset, rainbow-style suspension bridge
(BRIDGES_PLAN.md has the tools), sumo hall and baseball stadium (at 50–60% when wanted), interiors
of shops.

## Next: rural Japan

The user goes there after Tokyo. A sketch only, no research yet. Every pack reuses the Japan
foundation (left traffic, poles, lanes, kawara, irimoya, koban, konbini, shrines, temples, kei
trucks).

- **Satoyama farm village** (`jp-satoyama`): farmhouses (*minka*) under thatched or kawara
  `irimoya` roofs, a kura and a barn, in a valley of **rice paddies** (a new ground: flooded or
  green terraced fields with low levees), vegetable plots, persimmon trees, cedar plantation on
  the hills, a bamboo grove, a village shrine up stone steps, a small irrigation canal. Needs paddy
  terraces on the farm path (`RURAL_FARMLAND_PLAN.md` farm layout) and `sugi` cedar and `bamboo`.
- **Old castle town / post town** (`jp-old-town`): plastered *kura-zukuri* storehouse shops,
  latticed wooden *machiya* with deep narrow plots, a castle keep landmark, a moat, a river with
  willow banks.
- **Onsen town** (`jp-onsen`): ryokan of 3–8 storeys along a river gorge, steam vents, foot baths,
  wooden bridges, souvenir streets.
- **Fishing port town** (`jp-fishing-port`): net sheds, a fish market, tetrapod breakwaters,
  boats (BOATS_PLAN.md), steep lanes up the hillside, a lighthouse.
- **Regional roadside town / new town** (`jp-roadside`): the bypass with a pachinko hall, family
  restaurants, home centres, car dealers and konbini with big car parks, two-storey houses in
  rows, a danchi and a station square. This is also where the Tama new-town look fits.
- **Snow country** (`jp-snow-country`): steep *gassho-zukuri* thatched roofs, metal-roofed houses
  with snow-shedding pitches and raised ground floors, snow sheds over roads (Tohoku, Hokuriku,
  Hokkaido).

## Sources

- MLIT, *Introduction of Urban Land Use Planning System in Japan* (use zones, FAR/BCR tables, slant
  planes, shadow rules): https://www.mlit.go.jp/common/001050453.pdf ;
  copy: https://www.gdrc.org/uem/observatory/dig-lib/000234477.pdf
- MLIT city planning English pages: https://www.mlit.go.jp/en/toshi/city_plan/content/002047936.pdf
- Building Standards Act (Act No. 201 of 1950), Articles 42, 52, 53, 55, 56, official English
  translation: https://www.japaneselawtranslation.go.jp/en/laws/view/4024/en ;
  https://jahis.law.nagoya-u.ac.jp/lawdb/l/325a0201en
- Tokyo Metropolitan Government, Bureau of Urban Development, *Districts and Zones*:
  https://www.toshiseibi.metro.tokyo.lg.jp/pdf_e/008.pdf ; *Master Plan for City Planning Areas*:
  https://www.toshiseibi.metro.tokyo.lg.jp/pdf_e/002.pdf ; *District plans*:
  https://www.toshiseibi.metro.tokyo.lg.jp/pdf_e/009.pdf ; *Specified Blocks*:
  https://www.toshiseibi.metro.tokyo.lg.jp/pdf_e/011.pdf
- Tokyo Metropolitan Government, *Tokyo's history of urban development*, chapter 3 (1961 specified
  blocks, 1963 FAR replaces the 31 m limit, Nishi-Shinjuku towers from 1971):
  https://www.toshiseibi.metro.tokyo.lg.jp/keikaku_chousa_singikai/pdf/tokyotoshizukuri/en_3_05.pdf ;
  chronology https://www.toshiseibi.metro.tokyo.lg.jp/keikaku_chousa_singikai/pdf/tokyotoshizukuri/en_nenpyou.pdf ;
  1919 Urban Building Act zoning table (100 shaku):
  https://www.toshiseibi.metro.tokyo.lg.jp/keikaku_chousa_singikai/pdf/tokyotoshizukuri/3_05.pdf
- The 31 m line along the palace front: https://www.tour-guide-japan.jp/single-post/the-buildings-along-the-imperial-palace-used-to-be-restricted-to-the-maximum-height-of-31-meters ;
  https://metropolitiques.eu/The-Tokyo-skyline-or-the-hidden-order-behind-opportunistic-construction
- Setagaya height districts (2019 revision, 16–45 m): https://www.city.setagaya.lg.jp/02008/3688.html ;
  https://www.city.setagaya.lg.jp/documents/3853/4-7_kenchikubutunotakasanoseigen.pdf ;
  https://www.city.setagaya.lg.jp/documents/22147/kodo_keikakusyo.pdf
- Meguro absolute height limits (2004, all zones 2008):
  https://www.city.meguro.tokyo.jp/toshikeikaku/kusei/keikaku/takasasikitikettei.html
- Article 42-2 narrow roads and the 2 m setback (Edogawa ward):
  https://www.city.edogawa.tokyo.jp/e021/kurashi/sumai/sumai_tebiki/kenchiku/2_3.html ;
  Fujisawa city: https://www.city.fujisawa.kanagawa.jp/documents/12097/2koudouro.pdf
- Slant planes as applied (Yokohama city): https://en.city.yokohama.lg.jp/business/bunyabetsu/kenchiku/tetsuduki/kuiki/chousei.html
- Tokyo level crossings and grade separation (about 1,050 crossings; 395 removed by 43 projects):
  https://www.kensetsu.metro.tokyo.lg.jp/english/jigyo/road/04.html ;
  https://www.toshiseibi.metro.tokyo.lg.jp/keikaku_chousa_singikai/pdf/tokyotoshizukuri/en_3_06.pdf
- Street trees: NILIM, *Street Trees in Japan*: https://www.nilim.go.jp/lab/ddg/en/siryou/gairojyu/frame.html ;
  Tokyo Bureau of Construction, *Greening of Roads*: https://www.kensetsu.metro.tokyo.lg.jp/english/jigyo/park/02.html ;
  road greening counts: https://www.kensetsu.metro.tokyo.lg.jp/documents/d/kensetsu/000069791 ;
  Yokohama on ginkgo as the most planted street tree:
  https://translate-en.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/doro/anzenshisetsu/yasashii/gairoju/jushu.html
- Signboard architecture (kanban kenchiku, after 1923; term by Terunobu Fujimori):
  https://www.dwell.com/article/kanban-kenchiku-signboard-architecture-japan-09b111fe ;
  https://journal.eahn.org/article/id/8542/
- Danchi and the Japan Housing Corporation (1955):
  https://escholarship.org/uc/item/0px5c6vq ;
  https://www.archdaily.com/933829/the-rise-and-fall-of-danchi-japans-largest-social-housing-experiment ;
  UR, *Danchi 100*: https://www.ur-net.go.jp/rd_portal/pnf/danchi100/lrmhph000000k1ma-att/danchi100.pdf
- Tama New Town (from 1970) and Tokyo housing history:
  https://www.toshiseibi.metro.tokyo.lg.jp/keikaku_chousa_singikai/pdf/tokyotoshizukuri/en_3_02.pdf
- Zone list (13 zones, rural residential added 2018): https://www.realestate-tokyo.com/news/features/land-use-zones-under-the-city-planning-law-in-japan ;
  RIETI discussion paper on Japanese zoning: https://www.rieti.go.jp/jp/publications/dp/26e061.pdf
