# Classic Northeast urban — rebuild plan

Classic Northeast urban had a palette and no building types of its own, so every zone built the
generic types. This rebuild follows REGION_PACK_GUIDE.md. The models are the old mill and insurance
cities of southern New England and upstate New York: Hartford, Providence, Worcester, Springfield,
Lowell and Albany. These cities share the Boston three-decker world, so the Boston Three-Deckers
types are recycled (`also()`) beside the new ones rather than copied.

## Look

- **Walls:** red brick and painted clapboard.
- **Roofs:** flat roofs with cornices, slate mansards.
- **Windows:** two-over-two sashes, bays.
- **Trees:** maples, honey locusts and London planes.
- **Front fences:** chain-link and iron.
- **Street lighting:** wooden poles with wires, which is the default.

## Heights (checked)

| Zone | Typical storeys | Cap in the pack |
|---|---|---|
| Residential estate / low | 2–3 (Italianate villas, Queen Annes), cottages 1–2 | 3 |
| Residential medium | three-deckers and perfect sixes 3, two-deckers 2 | 3 |
| Residential high | apartment blocks 4–6 | 6 |
| Commercial | Main Street blocks 3–4; department stores 5–7; railroad hotels 6–9 | 9 |
| Office | savings banks 2; limestone insurance towers 10–18; one modern tower 16–26 | 26 (< 105 m) |
| Industrial | machine shops 1–2; arms works 3–4; textile mills 4–5 | 5 |

The cities' tallest buildings stand outside this pack's range. Hartford's tallest are 30–38
storeys and Providence's 28. The pack stops at 26 storeys and 105 m, a downtown of the 1920s–70s.

## Lots (m)

| Use | Estate | Low | Medium | High |
|---|---|---|---|---|
| Residential | 24 × 42 | 13 × 30 | 12 × 30 (40 × 100 ft) | 24 × 34 |
| Commercial | – | 9 × 24 | 14 × 28 | 24 × 34 |
| Office | – | 12 × 30 | 18 × 30 | 28 × 38 |
| Industrial | – | 18 × 34 | 30 × 44 | 72 × 56 (wide, for a mill along the street) |

## Buildings by zone

| Zone | Own types (years) | Recycled from Boston Three-Deckers |
|---|---|---|
| Res estate | Italianate villa (1850–80) | Queen Anne house, Colonial Revival |
| Res low | brick mill-housing double (1830–1900) | workers' cottage, mansard cottage, two-decker, Colonial Revival |
| Res medium | brick perfect six (1905–25), Italianate brick row (1850–80) | three-decker, two-decker |
| Res high | brick apartment block (1905–30) | six-family, courtyard apartments, three-decker |
| Commercial | Main Street block (1870–1920), department store, railroad hotel | corner store, taxpayer, diner, theatre block |
| Office | classical savings bank, limestone insurance tower (1905–30), modern tower (1960–80) | house office, professional, corner bank, exchange |
| Industrial | sawtooth machine shop, arms and tool works, brick textile mill (1820–1900) | body shop, coal yard, bottling plant, brewery |

## As built (save version 58)

- 14 `cnu-*` types (`cne-` was already Coastal New England's prefix) and 20 recycled Boston types.
- Migration 57→58 uses `rebuildPack`.
- **Still to do:**
  - Landmarks: a state capitol dome, a mill-town clock tower, a river dam and canal.
  - ~~Signature transport: a trolley.~~ Done 2026-12-15: `transit: { streetcar: 'pcc' }`, a cream PCC car
    with a green belt and a trolley pole on any light-rail line in the pack (view3d TRANSIT_CARS;
    tests/transit.mjs; migration 62 for older maps).

## Sources

- Hartford "perfect six" houses (Hartford Preservation Alliance): https://www.hartfordpreservation.org/
- Lowell National Historical Park, the mills and boarding houses: https://www.nps.gov/lowe/

Landmarks (2026-12-15, js/landmark-designs.js, every map has them, tests/pack-landmarks.mjs): a brick mill with a clock tower (`d-cnu-mill-clock-tower`, 36 m). Still to do: the capitol dome
(Boston's gold-domed statehouse, `d-bos-statehouse`, can stand in), the dam and canal, the trolley.
