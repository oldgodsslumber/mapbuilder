# Desert Southwest — rebuild plan

Desert Southwest was one of the first packs: a palette plus the shared `sub-*` centres, with the
generic types everywhere else. This rebuild follows REGION_PACK_GUIDE.md. The models are the
suburbs of Phoenix, Tucson, Albuquerque and Las Vegas.

## Look

- **Walls:** stucco in earth tans over wood frame and block, with some adobe.
- **Roofs:** red clay tile on low hips and gables, or flat parapet roofs in the Pueblo Revival and
  Territorial styles.
- **Windows:** casements, picture windows and arched openings.
- **Trim:** brown and turquoise.
- **Trees:** mesquite, palo verde, palms, crape myrtle and live oak.
- **Yards:** every back yard sits behind a six-foot concrete-block wall
  (`backFence: block-wall`), with no fence in front.
- **Street lighting:** cobra-head lamps.

## Heights (checked)

Phoenix-area single-family zoning caps houses at 30 ft and two storeys. Office towers sit only
along the corridors (Camelback, Scottsdale Road, Tempe).

| Zone | Typical storeys | Cap in the pack |
|---|---|---|
| Residential estate / low | 1, tract houses 2 | 2 |
| Residential medium | Sonoran rows, patio homes, casitas: 1 | 1 |
| Residential high | garden apartments and walk-ups, 2–3 | 3 |
| Commercial | pads 1; resort hotels 3–4 | 4 |
| Office low / medium / high | 1 / 2–3 / corridor mid-rise 4–8, tower 10–14 | 14 (< 58 m) |
| Industrial | 1; data centres and fabs 2 tall floors | 2 |

## Buildings by zone

| Zone | Types (years) |
|---|---|
| Res estate | Spanish Colonial hacienda (1920s–, again 1990s–), Pueblo Revival (1920s–), desert contemporary (1990s–) |
| Res low | stucco ranch under tile (1975–), two-storey stucco tract (1985–), painted block ranch (1950–70) |
| Res medium | Sonoran row house (1840s–1920, barrios), patio home (1980s–), casita duplex |
| Res high | shared complexes; stucco walk-up |
| Commercial | taco shop, Mission-style restaurant, tire shop, big box, resort hotel; recycled strip pads |
| Office | stucco professional office, Territorial adobe office, office park, medical office, corridor mid-rise and tower |
| Industrial | block shop, steel building, self-storage, tilt-up, data centre, semiconductor fab |

## As built (save version 56)

- 27 `dsw-*` types.
- `biome.backFence` and the `block-wall` fence style.
- Migration 55→56 uses `rebuildPack`.
- **Still to do:**
  - Desert ground. The terrain is one global green, so xeriscaped yards (gravel, cactus) need a
    ground tint for each pack.
  - Landmarks: a mission church and a water tower.
  - Saguaro and agave plants.
  - ~~The hacienda's courtyard rarely opens: the `court` layout needs wider lots.~~ Fixed 2026-12-15:
    its attached garage took the width the court needed (18 m). `type.courtMin` (13 m on the
    hacienda) and a detached garage about half the time: about 40-60% now stand round a court
    (tests/dsw-hacienda-court.mjs; migration 62 for older maps).

## Sources

- Phoenix R1-6 district (30 ft, two storeys; 20 / 5 / 15 ft setbacks), a third-party summary: https://www.propertyzoned.com/city/arizona/phoenix/zones/r1-6
- Barrio Libre National Register nomination (row houses on the street line, flat roofs, canales through parapets): https://npgallery.nps.gov/NRHP/GetAsset/NRHP/78000565_text
- Barrio Viejo, SAH Archipedia: https://sah-archipedia.org/node/7934
- Guide to Tucson Historic Neighborhoods (University of Arizona CAPLA): https://capla.arizona.edu/sites/default/files/Guide%20to%20Tucson%20Historic%20Neighborhoods-Final.pdf

Landmarks (2026-12-15, js/landmark-designs.js, every map has them, tests/pack-landmarks.mjs): an adobe mission church with two bell towers (`d-dsw-mission`, 20 m) and the town water tower
(`d-town-water-tower`).
