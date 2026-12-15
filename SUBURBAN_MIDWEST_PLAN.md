# Suburban Midwest — rebuild plan

Suburban Midwest was one of the first regional packs. It had a palette and six shared `sub-*` types
(plazas, malls, apartment complexes), and used the generic types everywhere else. That meant generic
single-family houses, and 8–30-storey downtown towers in its office/high zone. This rebuild gives it
its own types in all 13 zones, following REGION_PACK_GUIDE.md. The model is the post-1945 suburbs of
Columbus, Indianapolis, Kansas City, the Twin Cities and the Chicago collar counties.

## Look

- **Walls:** vinyl siding first, then brick veneer and brick (red, buff, soft orange, dark), fibre
  cement and some wood siding.
- **Roofs:** low asphalt-shingle gables and hips. The modern farmhouse has standing-seam metal.
- **Trees:** maples (silver and Norway), green ash, honey locust, bur oak, callery pear, hackberry.
- **Street lighting:** cobra-head lamps on steel poles, with no wires along the street.
- **Front fences:** rare, about 6%: split rail, picket or a low hedge.

## Heights (checked)

Suburban residential zoning caps houses at about 35 ft / 2½ storeys. Naperville's R1A is one
example. Offices sit in low parks, and a taller tower appears only at an interchange.

| Zone | Typical storeys | Cap in the pack |
|---|---|---|
| Residential estate / low / medium | 1–2 (a split-level's high side 2) | 2 storeys |
| Residential high | garden apartments 2–3, newer apartments 4 | 4 |
| Commercial | 1; interstate hotels 4–5 | 5 |
| Office low / medium / high | 1 / 2–3 / campus 4–6, interchange tower 8–12 | 12 (< 50 m) |
| Industrial | 1, food plants up to 2 | 2 |

The test (`tests/suburban-midwest.mjs`) checks every row.

## Lots (metres, frontage × depth)

| Use | Estate | Low | Medium | High |
|---|---|---|---|---|
| Residential | 36×60 | 21×40 (70 ft) | 15×38 (50 ft) | 30×45 |
| Commercial | – | 42×55 | 56×80 | 64×90 |
| Office | – | 30×40 | 50×60 | 70×90 |
| Industrial | – | 30×50 | 60×80 | 100×130 |

## Buildings by zone

| Zone | Types (years) |
|---|---|
| Res estate | executive two-storey (1990s–), modern farmhouse (2015–), sprawling brick ranch (1960s–) |
| Res low | ranch (1950s–70s), split-level (1955–80), two-storey subdivision house (1985–), postwar Cape Cod (1945–55) |
| Res medium | American foursquare (1900–30), Craftsman bungalow (1910–30), ranch duplex (1960s–), Cape Cod |
| Res high | shared garden apartments / townhomes / walk-up, plus four-storey apartments (2010s–) |
| Com low | custard stand, family restaurant / supper club, tavern and grill, tire and auto; recycled gas station, fast food, convenience store, bank, pharmacy, strip retail, roadside hotel |
| Com medium | plaza (half the street sides), big-box store, interstate hotel, family restaurant; recycled pads |
| Com high | mall and plaza, big-box store, interstate hotel |
| Office low | brick medical/dental office, office condominiums |
| Office medium | office-park building (1970s–2000s), medical office building, flex/R&D |
| Office high | corporate headquarters campus, office tower at an interchange, office park |
| Ind low | steel pole building, concrete-block contractor shop, self-storage, tire and auto |
| Ind medium | tilt-up light industrial (1980s–), metal machine shop, flex, recycled warehouse |
| Ind high | food-processing plant, recycled distribution centre and warehouse |

## Engine work

- `splitLevel`: the house is split in two halves, and the half away from the drive is a floor up.
- `garageBays: [one, two, three]`: the shares of each attached-garage width. Most Midwest houses
  since the 1950s have a garage built with them, and it is usually two cars wide.
- `biome.centerShare`: the share of commercial street sides that become plazas and malls. The rest
  stay as ordinary lots, so big boxes and hotels get built.
- Character `bigbox`: a big box on its own paved pad, with a fascia band, an entrance canopy and
  bollards.
- `rebuildPack(w, id)` in doc.js: the migration for any rebuilt older pack.
- `also(pack, list)` in defaults.js: lets a pack reuse generic types without copying them.

## As built (save version 54)

- 30 `smw-*` types. Ten generic types also take a Suburban Midwest fill.
- Migration 53→54 (`rebuildPack`) updates saved maps. It replaces the pack's lots and palettes, adds
  its types, lamps, fences and `centerShare`, and lays out lots again. Only buildings in this pack
  are retyped (`pendingRetypeBiomes`).
- **Differences from the plan:** the plaza-only commercial streets meant no big box was ever built,
  so `centerShare` was added. Split-level and attached-garage widths also needed new flags.
- **Done since:** landmarks and the interchange, 2026-12-15 (below).

## Sources

- Naperville zoning, R1A height (2½ storeys, 35 ft): https://www.zoneomics.com/code/naperville-IL/chapter_6
- Split level, Pennsylvania suburbs field guide: https://www.phmc.state.pa.us/portal/communities/pa-suburbs/field-guide/split-level.html
- Indiana DNR, postwar suburbs reference guide: https://www.in.gov/dnr/historic-preservation/files/hp-Postwar-Ref_Guide-Suburbs.PDF
- History Colorado, split level: https://historycolorado.org/node/3843

Landmarks (2026-12-15, js/landmark-designs.js, every map has them, tests/pack-landmarks.mjs): a town water tower on legs (`d-town-water-tower`, the new `water-tower` structure, 32 m). The grain
elevator is farm country's (`d-rfl-grain-elevator`), placeable here too.

Interchange (2026-12-15, js/levels.js `Lv.makeDiamond`, tests/midwest-interchange.mjs): select the
node where a road crosses a highway and press "Diamond interchange" in its fields. The road is lifted
onto its own node on a bridge at level 6, and four highway ramps go in, one per quadrant: off-ramps
before the bridge and on-ramps after it, for right-hand traffic.
