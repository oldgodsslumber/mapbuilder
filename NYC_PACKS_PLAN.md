# New York City regional packs — plan

Status: **phases A–D and thin zones built** (2026-12-14/15), see the As built notes at the end. Meant to be
built on the time periods foundation (TIME_PERIODS_PLAN.md), so every piece is dated from the start
and one pack serves a 1920s game and a modern map alike.

Generic to the architecture: no real buildings or businesses are named or modelled.

## What the engine already has

Row houses (`rowHouse`), stoops, cornices, mansard roofs, upper floors set back (`stepBack`),
walk-ups, shopfronts, awnings, elevated track (levels.js). Missing: fire escapes, rooftop water
towers, cast-iron fronts, courtyard (U and E) footprints, areaways, garage-under row houses, shops
under an elevated line.

## 1. NYC Brownstone & Prewar (first)

Rowhouse-and-apartment New York: Park Slope, Harlem, the Upper West Side, the Village. The most
recognisable look, unlike any pack there now, and at its height in the 1920s and 30s.

**Look**
- Walls: brownstone (new wall material: dark chocolate-red sandstone), red and orange brick,
  limestone; buff and grey brick for the prewar blocks.
- Roofs: almost all flat behind a heavy cornice; some mansards on Second Empire rows.
- Windows: tall 1-over-1 and 2-over-2 sashes, arched heads on Italianate rows, bays on Neo-Grec
  and Queen Anne rows.
- Trim: dark painted cornices (black, deep green, oxblood); cream or brownstone lintels.
- Street trees: London plane, honey locust, pin oak, ginkgo, little-leaf linden (plane, ginkgo
  and linden are new species); elm before about 1970.

**Lots (frontage × depth, m):** row house 6 × 30 (20 × 100 ft); walk-up 7.5–15 frontage; prewar
apartment block 30–60 frontage.

**Buildings by zone** (years are construction periods)

| Zone | Buildings |
|---|---|
| Residential medium | Brownstone row house, 4 storeys on a high stoop, garden level half down (1850–1890); Italianate row house, arched windows, bracketed cornice (1850–1875); Neo-Grec row house, angular lintels, some bays (1870–1890) |
| Residential high | Tenement walk-up, 5–6 storeys, fire escapes on the front, a shop below half the time (1870–1930; the 1901 law version from 1901); prewar elevator apartments, 9–15 storeys, limestone base, top floors set back, a water tower (1905–1940) |
| Residential estate | Mansion row, 5 storeys, limestone, wider lots (1885–1915) |
| Commercial low and medium | Corner store under a walk-up; shop row under apartments with awnings (roll-down gates from mid-century), trades: deli, laundry, pizza, dry cleaner, hardware (trades dated) |
| Commercial high | Department-store block, 6–8 storeys (1890–1930) |
| Office | Loft building, 6–10 storeys, big windows, freight doors on the side street (1880–1930) |
| Industrial | Brick warehouse with loading bays; garage or body shop (1910 on); self-storage in a converted warehouse (1980 on) |

**Engine work**
- Fire escapes: ladders and balconies on walk-up fronts.
- Rooftop water towers on taller buildings.
- Areaways: the sunken garden-level entry beside the stoop, behind an iron railing.
- Courtyard footprints for prewar apartment blocks.
- Street-wall rule: the whole block flush to the sidewalk with no side gaps, for every type in the
  pack (row houses already do this).

## 2. Outer Boroughs (second)

Queens, the Bronx, Staten Island, south Brooklyn: lower, car-oriented. Pairs with pack 1 at their
edge. With time periods it grows: in the 1920s much of it was mid-boom, new garden apartments
beside frame houses with empty lots and old farms at the edge; garage-under rows and siding come
after the war.

**Look**
- Walls: tan, brown and red brick; aluminium (1945 on) and vinyl (1960 on) siding; some stucco;
  Tudor half-timbering on a share of houses (new wall material).
- Roofs: flat on brick rows, gable and hip on detached houses.
- Windows: 1-over-1 replacements, picture windows (postwar), awnings over windows.
- Front yards: small, behind chain-link or wrought iron; paved front gardens on some.
- Street trees: London plane, maple, pin oak; Callery pear from the 1960s.

**Lots (m):** attached rows 5.5 × 30, semi-detached 7.5 × 30, detached 10–12 × 30, garden
apartments 60–90 frontage.

**Buildings by zone**

| Zone | Buildings |
|---|---|
| Residential low | Detached frame house, 2 storeys, porch or stoop, drive to a garage behind (1900 on) |
| Residential medium | Attached brick row with a garage under it, drive down to it, living floors above (1945 on); semi-detached two-family, pairs sharing a wall, Tudor gables on some (1920–1960) |
| Residential high | Six-storey brick apartment building with a courtyard, fire escapes and a water tower (1920–1960); garden apartments, 3–4 storeys round a planted court (1917–1940) |
| Commercial low and medium | Taxpayer row, 1–2 storey shops, apartments over some (1920 on); diner (1930 on); car wash (1950 on) |
| Commercial high | Avenue shopping block, 2–4 storeys |
| Office | Medical office in a converted house; 3–5 storey professional building |
| Industrial | Auto-repair row (1920 on), wholesale warehouse, bus depot |

**Engine work**
- Attached houses with a garage under them, and the shared driveway (furniture rules of its own).
- An elevated subway over a commercial strip: shops facing the street under the track, pillars
  along the kerb.
- Tudor half-timbering as a wall material.
- Front-yard fences: chain-link and wrought iron on short frontages.

## 3. Manhattan Towers (optional, later)

The current Dense downtown pack is generic glass; New York's core is not. The 1920s and 30s are
when much of it went up.

- Setback towers: the 1916 zoning envelope, stepping back as they rise (1916–1961).
- Art Deco towers: limestone or brick, a crown at the top (1925–1940).
- Cast-iron loft blocks: 5–6 storeys, columned fronts (1850–1890).
- Postwar office slabs with plazas at the base (1958 on).
- Engine work: cast-iron fronts, and several stepped setbacks at set heights (one setback today).

## Order

1. Time periods foundation (TIME_PERIODS_PLAN.md, steps 1–2).
2. Brownstone & Prewar: most of what it needs exists; new work is fire escapes, water towers,
   areaways, courtyards, brownstone.
3. Period streets (TIME_PERIODS_PLAN.md step 4).
4. Outer Boroughs: reuses fire escapes, water towers, courtyards and trees from pack 1; adds
   garage-under rows and shops under the elevated line.
5. Manhattan Towers if a skyline is wanted.

## Phase A as built (2026-12-14)

Built ahead of the time periods foundation, all three packs as data on today's engine
(save version 35, migration adds them to older maps). Retool when periods land.

- Packs `nyc-brownstone`, `nyc-outer-boroughs`, `nyc-manhattan-towers`: lot sizes, palettes,
  street trees (London plane, honey locust, pin oak, ginkgo, linden; Callery pear also added to
  the tree library), 42 building types, a zone preset each.
- New wall material `brownstone`; new type flag `cornice` (row houses keep the block cornice
  rather than a house eave).
- Row houses: no random width or setback, so a run stands wall to wall (about 9 in 10 touch).
- Double lots now also come up wherever a pack has a `bigLot` type for that zone (prewar
  apartment houses, garden apartments, department stores), not only high density industrial.
- Test: tests/nyc-packs.mjs.

Phase B (2026-12-14, save version 36): features `fire-escape` (front wall, a balcony per floor
above the ground one, zigzag stairs, drop ladder; two on a front of 18 m or more; balconies only
far off) and `water-tower` (cedar tank, hoops, cone roof, steel stand, toward the back of a flat
roof). Rolled from type odds `fireEscape` (4+ floors) and `waterTower` (flat roof, 5+ floors), set
on 21 New York types; the designer can tick either. Migration 35 gives saved maps the odds.

Phase C (2026-12-14, save version 37): type flags `streetWall` (fill the lot side to side: 30 New
York types), `foundation` (a type's own floor height: brownstone rows 1.5 m, the high stoop, with
the garden level in the house's own stone), `areaway` (yard.js works out the sunken yard beside the
stoop, view3d draws its curb, railing and garden windows and the stoop's iron handrails, the garden
keeps off it), `court` (a prewar apartment house as a U round a court open to the street, on fronts
of 18 m or more). Types whose porches are only stoops (B.stoopsOnly) now get them at any height, so
4-storey brownstones and tenements have their steps. The ground isn't dug out for the areaway: a
dark floor stands in for the hollow.

Phase D (2026-12-14, save version 38): houses built in pairs. B.pairSide / B.pairIndex count a
zone's lots along their street in twos; typeFor decides paired types a pair at a time (never the
odd lot at the end). `nyo-semi-detached` (type.semi): against its partner's wall, one shared front
setback and roof shape, drive down the outer side, front door at the outer end. `nyo-garage-row`
(type.garageUnder, foundation 1.4): the garage door at the partner's end (yard.js Y.garageUnder),
one apron for the pair (furniture.js), the stoop at the outer end, the garage level in the house's
brick. Outer Boroughs front yards fenced in chain-link and wrought iron (rows too); brownstones
now and then a low iron fence. The El: a subway viaduct stays steel girders however long it runs
down an avenue (a truss only for a long crossing over water); shops line the avenue under it.

Phase E (2026-12-14, save version 39): Manhattan's skyline. type.tiers is a list of [fraction of
the floors, inset in metres], one setback each, for a tower with stepBack on (plain stepBack is one
step at 60%); `nyt-setback-tower` steps three times, `nyt-deco-tower` four. The Style Library sets
the number of setbacks. The `deco-crown` feature (odds.decoCrown, Deco towers 0.9): three or four
more short blocks above the roof, slit windows up their faces and a metal band round each, and a
mast. type.castIron (the cast-iron store and loft): the street front is a column between every bay
the full height of the wall, an entablature across each floor, and tall wide sash between, painted
mostly cream and stone.

All five phases are built.

Thin zones (2026-12-15, save version 62): every zone of the three packs has two types or more. New
`nyc-carriage-house` (a mews carriage house turned home, Brownstone and Manhattan estate and low),
`nyc-savings-bank` (a columned limestone banking hall, commercial high and office low in all three),
`nyc-self-storage` (an old warehouse turned storage, industrial) and `nyt-white-brick` (postwar
white-brick apartments set back behind a lawn, Manhattan residential high). Manhattan's low zones
recycle Brownstone's corner stores, shop rows, lofts, garages, mansion and Italianate rows.
Migration 61; tests/thin-zones.mjs.
