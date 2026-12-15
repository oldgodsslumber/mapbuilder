# Rural farmland — rebuild plan

Rural farmland had a palette and no building types of its own, so every zone built the generic
types. This rebuild follows REGION_PACK_GUIDE.md. The models are the Corn Belt and plains county
seats of Iowa, Illinois, Indiana, Nebraska and Kansas: a brick Main Street of two-storey blocks,
an opera house and a hotel, frame houses on big town lots, and farmsteads and a concrete grain
elevator beyond the edge of town. The New England farm and roadside types are recycled with
`also()` rather than copied: the hay farm, orchard, pumpkin patch, berry farm, country store and
last-stop.

## Look

- **Walls:** white clapboard and vinyl, barn red, some brick for the farmhouses and Main Street.
- **Roofs:** gable roofs, gambrels on barns, asphalt shingle and standing-seam tin.
- **Windows:** two-over-two and six-over-six sashes.
- **Trees:** oak, maple, cottonwood, bur oak, hackberry, green ash.
- **Front fences:** sparse (12%): picket, ranch rail, chain-link.
- **Street lighting:** wooden poles with wires, which is the default.

## Heights (checked)

| Zone | Typical storeys | Cap in the pack |
|---|---|---|
| Residential estate / low | farmhouses and I-houses 2, ranches and manufactured homes 1 | 2 |
| Residential medium | gable-front-and-wing and foursquares 2, bungalows 1–1½ | 2 |
| Residential high | senior apartments 1, eight-plexes 2 | 2 |
| Commercial | Main Street blocks 2; opera house and county hotel 3 | 3 |
| Office | insurance office and vet 1; co-op 1–2; county building 2–3 | 3 |
| Industrial | machine sheds and Quonsets 1; feed mill 2–3; concrete grain elevator (26 m) | 1 tall structure |

A real small-town concrete elevator from the 1940s–50s stands 110–125 ft (34–38 m). The pack
builds it at 26 m, about 75% of a real one, under the GTA rule for big single buildings. It is the
one tall structure in the pack, and the test caps everything at 32 m.

## Lots (m)

| Use | Estate | Low | Medium | High |
|---|---|---|---|---|
| Residential | 60 × 90 (farmstead) | 40 × 70 (acreage) | 16 × 42 (town lot) | 30 × 40 |
| Commercial | – | 40 × 50 (roadside) | 8 × 36 (Main Street) | 20 × 36 |
| Office | – | 16 × 36 | 20 × 36 | 30 × 40 |
| Industrial | – | 60 × 120 (farm) | 60 × 80 | 100 × 130 |

## Buildings by zone

| Zone | Own types | Recycled |
|---|---|---|
| Res estate | Victorian farmhouse, brick Italianate farmhouse, I-house | – |
| Res low | I-house, rural ranch, manufactured home | – |
| Res medium | gable-front-and-wing, foursquare, bungalow, manufactured home | – |
| Res high | senior apartments, eight-plex | – |
| Commercial low | town café, discount variety store, farm implement dealer | gas station, convenience store, fast food, country store |
| Commercial medium/high | Main Street brick block, frame false-front, opera house block, county hotel, town bank | – |
| Office | insurance office, large-animal vet, co-op office, county building, rural hospital | – |
| Industrial low | grain farm with machine shed, Quonset shop, implement dealer | hay farm, orchard, pumpkins, berries, country store, last stop |
| Industrial medium/high | co-op feed mill, concrete grain elevator, ethanol plant, meat-packing plant | warehouse |

## As built (save version 59)

- About 30 `rfl-*` types plus the recycled farm and roadside types. Migration 58→59 uses
  `rebuildPack`.
- Low industry builds as farms with farmsteads. The test requires at least 4 farms, with more
  than 60% of them carrying a farmstead.
- **Still to do:**
  - Landmarks: a courthouse square with a domed courthouse, a water tower with the town name, a
    county fairground.
  - Signature transport: ~~a grain train on the branch line~~ (done 2026-12-15: `transit: { freight:
    'hopper' }`, a diesel at the head of ten covered hoppers on any long freight stretch in the pack;
    tests/farm-grain-train.mjs; migration 62), combines and pickups.
  - A ground tint per pack: stubble and corn rows instead of lawn green.

## Sources (verified)

- I-house: two storeys, one room deep, gable ends with end chimneys, rear kitchen ell. Common from
  Indiana to central Nebraska; named for the "I" states.
  - [Wikipedia, I-house](https://en.wikipedia.org/wiki/I-house)
  - [McLean County Museum of History, the I-house](https://mchistory.org/research/articles/i-house-early-corn-belt-architectural-style)
  - [Oklahoma Historical Society, I-house](https://www.okhistory.org/publications/enc/entry?entry=IH001)
- Concrete grain elevator: Peavey–Haglin prototype of 1899–1900, raised to 125 ft. Country
  elevators of the 1940s–50s were 110–120 ft bins; earlier ones were wood, tile or steel.
  - [ASCE, Peavey–Haglin elevator](https://asce.org/about-civil-engineering/history-and-heritage/historic-landmarks/peavey-haglin-concrete-grain-elevator)
  - [Encyclopedia of the Great Plains, grain elevators](https://plainshumanities.unl.edu/encyclopedia/doc/egp.arc.026.html)
  - [Our Grandfathers' Grain Elevators](https://ourgrandfathersgrainelevators.com/page/26)

Landmarks (2026-12-15, js/landmark-designs.js, every map has them, tests/pack-landmarks.mjs): a concrete grain elevator by the tracks (`d-rfl-grain-elevator`: four silos to 30 m, a headhouse
to 38 m), the courthouse with a cupola (`d-courthouse-square`) and the town water tower
(`d-town-water-tower`). The ground tint is done too (`biome.ground: 'dry'`). Still to do: the
fairground, the grain train.
