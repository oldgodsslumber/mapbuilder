# West Coast, Las Vegas and Honolulu regional packs — plan

Five cities the library has nothing for. Desert Southwest is Phoenix and Tucson (adobe and Sonoran
rows), Southern / Gulf is the humid South, and nothing covers California's Spanish Revival and
bungalow flats, San Francisco's bay-windowed rows, the Strip's resort towers or Honolulu's
plantation houses and lanai towers. Each city gets two regional packs, a low one and a dense
one, paired at their edges (REGION_PACK_GUIDE.md section 2). That makes ten packs. Generic
throughout: no real buildings, no businesses.

Status: **built** (2026-12-15), see As built at the end.

Written and built in one go while the user was away; their review comes after (guide step 2 was
waived for this round).

## What the engine already has (checked in defaults.js, view3d.js, treegen.js)

- Walls: stucco, scored-stucco, wood-siding, clapboard, shingle, brick, concrete, glass,
  metal-panel, terra-cotta, limestone, adobe, corrugated-metal. Roofs: hip, gable, flat,
  parapet, pyramid, butterfly, shed, cross-gable; clay-tile, asphalt, standing seam, membrane.
  Palettes: `@clay-tile`, `@white-trim`, `@red-brick` and the rest.
- Flags: `court` (courtyard apartments), `rowHouse` + `streetWall` + `flush` (SF rows), `bow`
  (`angled` | `square` | `round`) + `bowShare` (the SF bay), `turret`, `cornice`, `foundation`
  (a raised first floor, standing in for SF's garage storey), `piers` (Honolulu houses on posts),
  `deepEaves`, `stepBack` + `tiers` (towers), `stoneBase`, odds `balconies` (Waikiki's lanai),
  characters `walkup`, `hotel`, `bigbox`, `plaza`, `restaurant`, `warehouse`, `factory`.
- Recyclable generic types: gas station, fast food, convenience store, bank, pharmacy, strip
  retail, roadside hotel (motel), distribution centre, warehouse.
- Trees: palm, live-oak, crape-myrtle, mesquite, palo-verde, magnolia, banana.
- Ground `desert` (Vegas). Back fence `block-wall` (Vegas, LA). Lamps `cobra`.
- Transit cars in view3d `TRANSIT_CARS` (a cable car is one more entry).

## Heights (checked)

| Pack | Rule | Cap used | Typical |
|---|---|---|---|
| LA Flats & Boulevards | R1 33 ft; boulevard blocks of the 150 ft era (limit 1905–1957) | 13 storeys / 52 m | houses 1–2, dingbats 2–3, boulevard 2–4 |
| LA Downtown & Wilshire | 150 ft until 1957, towers since (tallest ~1,100 ft) | 60 storeys / 240 m | Broadway 12–13, Wilshire 20–30, towers 30–60 |
| SF Victorian & Edwardian | 40-X residential districts | 6 storeys / 20 m | rows 2–3 over a garage, corner flats 4 |
| SF Downtown & SoMa | towers to ~1,070 ft | 60 storeys / 240 m | lofts 4–8, towers 25–60 |
| San Diego Beach Towns | Proposition D (1972): 30 ft in the coastal zone | 9.5 m | 1–2, the odd 3 tight under the cap |
| San Diego Downtown & Gaslamp | ~500 ft under the airport's flight paths | 152 m | Gaslamp 3–5, towers 20–40 |
| Las Vegas Strip & Downtown | FAA review per project; resort towers at GTA scale (50–75%) | 40 storeys / 130 m | towers 20–40, podiums 2–3, motels 2 |
| Las Vegas Valley | tract suburbs | 5 storeys | houses 1–2, apartments 2–3 |
| Honolulu Waikiki & Downtown | Waikiki 300 ft (350 by variance), downtown ~400 ft | 36 storeys / 122 m | towers 20–36, low-rise 3–6 |
| Honolulu Neighbourhoods | ~25–30 ft residential | 4 storeys | houses 1–2, walk-ups 3 |

## Lots (feet → metres; ordinary buildings true size, fewer of them)

LA: 50 × 150 ft (15 × 46 m) house lots, apartments on one or two of them. SF: 25 × 100 ft
(7.6 × 30.5 m). San Diego beach: 25–50 × 100 ft. Las Vegas tracts: 50 × 100 ft; resorts on huge
lots at 50–75%. Honolulu: 50 × 100 ft (15 × 30 m), Waikiki towers on 150 × 150 ft.

## The packs

Each fills all 13 zones with two or three types (its own, plus the generic strip types it
recycles). The types are listed in js/defaults.js under "West Coast, Las Vegas and Honolulu".

- **LA Flats & Boulevards** (`la-flats`): Spanish Colonial Revival houses under clay tile, Craftsman
  bungalows, hillside modern estates; stucco "dingbat" apartments and garden courtyard apartments;
  mini-malls round a corner parking lot, 1920s Spanish-Deco boulevard blocks, a mid-century coffee
  shop under a butterfly roof; Deco boulevard office towers of the height-limit era; sound stages and
  aerospace plants. Fan palms and jacarandas.
- **LA Downtown & Wilshire** (`la-downtown`): Beaux-Arts and Deco Broadway blocks at 150 ft,
  garment-district lofts, Wilshire condo towers, glass office towers, a Deco tower, the old movie
  palace, the produce market.
- **SF Victorian & Edwardian Rows** (`sf-rows`): Italianate and Queen Anne rows with angled bays, Stick
  houses with square bays, Edwardian flats, Marina-style stucco rows, the Sunset's stucco rows,
  corner stores under flats, neighbourhood commercial blocks; a cable car on the line. Monterey
  cypress, ficus, London plane.
- **SF Downtown & SoMa** (`sf-downtown`): brick warehouses turned lofts, live/work blocks, Beaux-Arts
  office blocks, glass towers with a crown, residential towers; Ferry-Building-style landmark.
- **San Diego Beach Towns** (`sd-beach`): beach cottages, Spanish Revival and Craftsman houses, stucco
  courts, two-storey surf-town shop blocks, all under 30 ft. Fan palms, queen palms, eucalyptus.
- **San Diego Downtown & Gaslamp** (`sd-downtown`): Victorian commercial blocks of the Gaslamp, Little
  Italy mid-rises, glass condo towers under 500 ft, shipyard and aerospace industry.
- **Las Vegas Strip & Downtown** (`lv-strip`): resort towers on casino podiums (50–75%), downtown
  casinos, motels with big signs, wedding chapels, sign shops; a resort-casino landmark.
- **Las Vegas Valley** (`lv-valley`): stucco tract houses under concrete tile behind block walls,
  two-storey Mediterranean tracts, garden apartments, power centres; recycles the Southwest's offices
  and industry where they fit.
- **Honolulu Waikiki & Downtown** (`hnl-waikiki`): hotel towers, condo towers with a lanai on every floor,
  Hawaiian Regional low-rise with double-pitched hip roofs, downtown office towers, a harbour clock tower
  landmark.
- **Honolulu Neighbourhoods** (`hnl-neighborhoods`): plantation-style single-wall houses on posts under
  hip roofs, Hawaiian Regional houses, three-storey walk-ups, two-storey shop blocks with a covered
  walk, harbour warehouses. Coconut palms, monkeypods, plumeria.

## Engine work

- Trees: `fan-palm` (tall and thin), `queen-palm`, `coconut-palm` (leaning), `jacaranda` (purple),
  `monkeypod` (a wide umbrella), `eucalyptus`, `monterey-cypress`, `ficus`, `plumeria`. Palms are drawn
  as palms (view3d), and the close level gets the palm model.
- Transit: San Francisco's cable car (`TRANSIT_CARS.cable`; `transit: { streetcar: 'cable' }`).
- Landmarks (every map, migration): a hilltop observatory with domes (LA), a waterfront ferry
  terminal with a clock tower (SF), a Spanish Colonial museum with a tiled bell tower (San Diego), a
  desert resort casino with its tower (Las Vegas), a harbour clock tower (Honolulu).
- Save version 64: migration 63 adds the ten packs, their types and presets, the landmarks.
- Review shots: tests/pack-review.mjs lays out a small neighbourhood per pack (an avenue of shops
  and offices, side streets of houses, a block of apartments, a works street) and takes an aerial and
  a street shot of each into tests/out/review/, with an index page to look through them.

## Not in this round

Close-level (Better GFX) versions of the new landmarks; a jalousie window style; neon signs;
Honolulu's elevated rail; the Strip's monorail. Listed in PACK_AUDIT.md.

## Sources

- LA height limit history: https://pbssocal.org/shows/lost-la/las-changing-skyline-a-brief-history-of-skyscrapers-in-the-city-of-angels ,
  https://planning.lacity.gov/odocument/2d44c916-ff01-4080-9349-80f05b873590/High-RiseCorporateOfficeBuildings_1945-1975.pdf
- SF height and bulk districts (Planning Code Article 2.5): https://codelibrary.amlegal.com/codes/san_francisco/latest/sf_planning/0-0-0-21390
- San Diego coastal height limit: https://www.sandiego.gov/sites/default/files/legacy/development-services/pdf/industry/techbulletin/bldg-5-4.pdf ,
  https://www.sandiego.gov/sites/default/files/midway-faq.pdf
- Waikiki heights: https://www.honolulumagazine.com/?p=30691 ,
  https://www.staradvertiser.com/2014/03/10/hawaii-news/in-waikiki-panel-oks-variance-for-350-foot-high-rise/
- Las Vegas tower heights and FAA review: https://www.reviewjournal.com/business/casinos-gaming/faa-gives-clearance-for-towering-north-strip-casino-arena-project-3212750/ ,
  https://www.casino.org/news/clark-county-buys-land-to-protect-las-vegas-mccarran-airport/

## As built

- js/defaults.js, block "West Coast, Las Vegas and Honolulu": the ten packs, 179 types of their own (prefixes laf-, lad-, sfr-, sfd-, sdb-, sdd-, lvs-, lvv-, hnw-, hnn-) and the generic and Southwest types they recycle (gas station, fast food, convenience store, bank, pharmacy, warehouse, distribution centre; the Southwest's desert contemporary house, walk-up, offices and tire shop in the Valley). 21 auto-zone presets; `MB.defaults.westPacks`.
- Every zone of every pack has two types or more. In a test map with streets 150 m apart, a few big types (the Strip's resort towers, the Valley's power centre) lose their lots' depth to the next street and the zone builds one type; on an ordinary block they all come up. Types marked `roadside` (mini-malls, motor inns, shopping centres) come up on main roads only.
- San Francisco's rows stand 2.4 m back so their bays fit (a bay needs 1.6 m of front yard); bays on the shop fronts at the sidewalk are not drawn.
- Honolulu's "double-pitched" hip roofs are plain hips.
- Save version 64 (migration 63): adds the packs, their types and presets, the recycled types' new fills, and the five landmarks.
- tests/west-packs.mjs. The review shots: tests/pack-review.mjs (not in the suite).
- Fix found in the review shots: a hotel built to the sidewalk (streetWall, flush, or under 8 m of front yard) no longer stands its porte-cochere in the street; it keeps only the sign on its roof (feature `roof-sign`). This was true of every pack's street-wall hotels.
