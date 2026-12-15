# Boston regional packs — plan

Status: **phases A and B built (2026-12-15)**, landmarks next; see As built at the end. Written to REGION_PACK_GUIDE.md. Meant to sit
on the time periods foundation (TIME_PERIODS_PLAN.md), so every type carries construction years.

Generic to the architecture: no real buildings or businesses are named or modelled. Landmarks are
designs in the manner of the place, not copies.

Boston is three looks a few miles apart: the red-brick row-house districts built on filled land and
on the hill (Beacon Hill, Back Bay, the South End, Bay Village, Charlestown), the wooden three-decker
neighbourhoods of the streetcar suburbs (Dorchester, South Boston, Jamaica Plain, Somerville,
East Boston, Cambridgeport), and the crooked old downtown with its granite, its post-1872 brick and
its waterfront lofts and wharves. None of today's packs covers them. Northeast Colonial is wood houses
on crooked lanes before 1830; Coastal New England is a harbour village of shingle and clapboard; NYC
Brownstone is chocolate stone under flat cornices. How Boston differs:

| | NYC Brownstone | Northeast Colonial / Coastal NE | Boston |
|---|---|---|---|
| Walls | brownstone first, then brick | clapboard, shingle | red brick first; granite downtown; brownstone only a minority in the Back Bay; clapboard on three-deckers |
| Front | flat front, high stoop | flat front, door on the street | the **swell bowfront**: a rounded (or angled) bay running the full height of the front, house after house |
| Roof | flat behind a heavy cornice | gable, gambrel, saltbox | **mansard with dormers** on most South End and Back Bay rows; flat with a short cornice on Beacon Hill and the three-deckers |
| Front yard | areaway beside the stoop | yards | Back Bay: a 6 m front garden behind an iron fence; South End: a small planted patch behind an iron fence under the stoop |
| Three-family | (none) | Coastal NE's is a gable-front house with porches | the Boston three-decker: flat roof with a bracketed cornice, a **full-height bay beside a full-height porch stack**, built in close rows |
| Streets | concrete sidewalks | concrete or none | **brick sidewalks**, **gas lamps**, granite kerbs, a service alley behind every Back Bay block |

## What the engine already has

Grepped from js/defaults.js, view3d.js, surfaces.js, rail.js and levels.js:

- Wall materials: `brick`, `painted-brick`, `brownstone`, `stone`, `fieldstone`, `clapboard`,
  `shingle`, `vinyl-siding`, `concrete`, `glass`, `metal-panel`, `fiber-cement`, `corrugated-metal`.
- Roofs: `flat`, `mansard`, `gable`, `hip`, `parapet`, `cross-gable`; materials `slate`, `membrane`,
  `asphalt-shingle`, `standing-seam-metal` (for copper-look mansard trim, recoloured).
- Windows: `double-hung-6over6`, `-2over2`, `-1over1`, `bay` (a window size only: it does not stick
  out), `arched`, `storefront`, `industrial-grid`, `curtain-wall`, `small-punched`.
- Type flags and odds: `rowHouse`, `streetWall`, `flush`, `cornice`, `foundation` (high stoop),
  `areaway`, `court` (U round a court), `stepBack` + `tiers` (setback towers), `decoCrown`,
  `castIron` (columned fronts), `stackedPorches`, `stoneBase` (fieldstone only), `semi`,
  `garageUnder`, `grand`, `wings`, `notch`, `bigLot`/`minLot`, `waterfront`; odds `fireEscape`,
  `waterTower`, `balconies`, `dormers`, `chimney`, `cupola`, `porch`; porch kinds `stoop`, `door`,
  `full`, `boardwalk`. Shop trades with sign colours (`TRADE_SIGNS`).
- Trees: `honey-locust`, `linden`, `callery-pear`, `london-plane`, `pin-oak`, `ginkgo`, `elm`, `maple`,
  `oak`, `birch`, `pitch-pine`, `magnolia` (southern form).
- Surfaces: `brick` paving, `cobblestone`, `flagstone`, `quay` (stone quay with a wall), `quay-concrete`.
- Rail: `subway` (underground / surface / elevated, steel girder El), `light-rail` with a `street`
  grade (streetcar in the road), `commuter`, `freight`. Elevated roads through levels.js.
- Fences: iron railing (Outer Boroughs wrought iron), chain-link, picket.
- Reusable types to borrow behaviour from: `nyc-brownstone-row` (row data), `nyt-cast-iron-store`,
  `nyt-setback-tower`, `nyt-deco-tower`, `nyo-apartment-house` (court), `cne-three-family`
  (stacked porches), the farm and waterfront paths for piers.

Not found: projecting bays or bowfronts, dormers set in a mansard over a row (check), granite as a
material, street lamps of any kind, a sidewalk surface choice on road types, window boxes, roof decks.

## 1. Boston Brick Rows (first) — `bos-brick-rows`

Beacon Hill's Federal and Greek Revival rows on steep streets (1800–1850), the South End's bowfront
Italianate rows round planted squares (main building 1850–1873), the Back Bay's Victorian and
Beaux-Arts rows on the filled bay (1857–1900, apartment hotels to 1920), Bay Village and Charlestown.
Rules behind the look: three architectural commissions hold the fronts as built (no new openings,
replace missing features from evidence); the Back Bay deeds set front walls 20 ft (6 m) back on the
avenue and 22 ft on the side streets, with bays allowed to project into the garden; every Back Bay
block has a service alley behind so the front stays free of kitchens and service.

**Look**
- Walls: red brick (most), with a little brownstone, buff and grey brick and limestone in the later
  Back Bay; granite or brownstone basements and steps; painted brick rare.
  Brick colours `#8a4a3a:4,#7a3f33:4,#9a5440:2,#6b3a2e:2,#b08a6a`.
- Roofs: mansard (slate, often in bands of coloured slate) with dormers on South End and Back Bay
  rows; flat behind a short brick or wood cornice on Beacon Hill; some gabled Federal fronts with
  dormers. `mansard:5,flat:4,gable`.
- Windows: tall 6-over-6 and 2-over-2 sash, floor-length parlour windows with iron balconettes,
  black shutters on Beacon Hill; arched heads and brownstone lintels on the Italianate rows; round
  and angled bays.
- Trim: black, dark green, white; brownstone or granite lintels and sills; copper (verdigris) on
  dormers and oriels.
- Street trees: honey locust (about a third of the Back Bay and Beacon Hill trees), Callery pear,
  little-leaf linden, London plane, elm (American elm before about 1970, and along the avenue malls);
  saucer magnolias in Back Bay front gardens (new species).
- Fences: low cast-iron fences round front gardens and along stoops; iron stoop rails with a newel
  at the foot.

**Lots (frontage × depth, m)**

```
residential  estate 12×34 (double Back Bay lot, 40 ft)  low 7.6×34 (25 ft × 112 ft to the alley)
             medium 6.5×27 (South End, about 21 ft × 90 ft)  high 7.6×34 (Back Bay) / 6×18 Beacon Hill
commercial   low 7.6×27  medium 8×30  high 24×34
office       low 7.6×34  medium 15×34  high 24×36
industrial   low 8×20 (carriage house on the alley)  medium 15×30  high 30×45
```

Beacon Hill's own lots are small and shallow, about 20 × 60 ft (6 × 18 m); they come in as a second
`residential/high` lot size or a `beaconHill` variant (see Engine work) so the pack's default can
stay the Back Bay lot. Back Bay front setback 6 m (houses there keep the garden in front), South End
3 m, Beacon Hill 0.

**Buildings by zone**

| Zone | Buildings |
|---|---|
| Residential estate | Back Bay double-width mansion, 5 storeys, brownstone or limestone, a round corner tower or two bays, on a double lot, `grand` (1870–1905); Beaux-Arts limestone town house, flat front, iron balconies, mansard (1895–1915) |
| Residential low | Back Bay row house, 4–5 storeys, round or angled bow, mansard with dormers, low stoop into the front garden (1860–1890); Beacon Hill flat-front row, 3–4 storeys, black shutters, door at the sidewalk (1800–1850) |
| Residential medium | South End bowfront row, 4 storeys over a raised basement, high stoop with iron rails, mansard (1850–1873); South End flat-front row, low basement, brick (1850–1870); Beacon Hill Greek Revival row, granite lintels, bow front on some (1825–1850) |
| Residential high | Back Bay apartment hotel, 6–8 storeys, brick and limestone, bays up the front (1890–1920); converted lodging house (a bowfront row cut into flats, fire escape at the back, 1890 on); South End brick infill condo, 5–6 storeys (2000 on) |
| Commercial low | Corner shop in a row house's ground floor, Beacon Hill flat-front (1840 on; trades: grocer, antiques, florist, wine, pharmacy); two-level row shop: one shop down a few steps in the basement, another up the stoop on the parlour floor (1900 on) |
| Commercial medium | Shopping street row: Back Bay row houses with bays glazed out as shop windows on two floors (1910 on; trades: boutique, gallery, salon, café, bookshop); two-storey brick shop block under flats (1880–1920) |
| Commercial high | Victorian hotel, 6–8 storeys, mansard, corner tower (1870–1910); brick and brownstone church-front market or department block, 5 storeys (1880–1920) |
| Office low | Townhouse converted to offices (architect, law, consulate), a brass plate by the door (1920 on) |
| Office medium | Beaux-Arts insurance or club building, 5–7 storeys, limestone, rusticated base (1895–1930); Romanesque office block, brownstone arches (1880–1900) |
| Office high | Limestone and brick office block held to about 10–12 storeys (1905–1945); postwar tower on a granite plinth set back from the rows (1960 on, uncommon, `minLot`) |
| Industrial low | Carriage house or stable on the service alley, 2 storeys, big arched doors (1865–1910; later garages and houses); one-storey garage on an alley lot (1915 on) |
| Industrial medium | Brick multi-storey garage with ramps (1910–1930); laundry or bakery loft, 3–4 storeys (1880–1930) |
| Industrial high | Piano or organ factory style brick works, 5 storeys, long, with a stair tower, round a yard (1850–1890; lofts and studios from 1970) |

**Engine work**
- **Bowfronts** (`type.bow`: `round` | `angled`, and a share): a bay the full height of the front,
  about half the house's width, standing 1–1.3 m proud of the wall. It changes the footprint (the
  front wall bulges), the cornice and mansard follow the curve, windows set round it (three on an
  angled bay, three or four on a round one), and the stoop and door go on the flat half. In a
  `streetWall` run the bows sit side by side. The Back Bay garden and South End iron patch fill
  round it. The biggest piece in this plan; pack 2's three-decker bay reuses it.
- **Mansard with dormers** on row houses: check dormers already appear on `mansard` roofs; if not,
  dormers (with their own little cornice, copper on some) set into the steep lower slope, one per
  bay, and banded coloured slate as a roof variant.
- **Front garden fence**: Back Bay rows stand 6 m back; the yard between is a garden behind a low
  cast-iron fence, with a magnolia now and then. Mostly data (setbacks, fence kind iron, yardTrees),
  plus a rule that the garden fence runs continuous along a `streetWall` run.
- **Iron balconettes** at the parlour floor's floor-length windows (odds `balconettes`).
- **Beacon Hill hillside rows**: a row on a slope steps down with the street, each house its own
  ground level and cornice line. Check `streetWall` rows on a grade do this; fix if they level.
- **Two-level shops** (`type.splitShop`): a basement shop down steps beside a parlour-floor shop up
  the stoop.
- **Service alley preset**: the auto-zone preset for this pack lays a 5 m alley behind each block
  (the alley road type exists; lots already back onto it).
- **Brick sidewalks and gas lamps**: see Landmarks & icons; this pack sets both as its street defaults.

**Signature small details**: bowfronts in a run; purple window glass on a few Beacon Hill houses
(odds, glass tint); black shutters; window boxes with flowers (feature `window-boxes`); iron boot
scrapers and newel posts at the stoop; granite steps; round iron coal-hole covers in the brick
sidewalk; a mansard dormer row with copper caps; a hanging lantern by the door.

## 2. Boston Three-Deckers (second) — `bos-three-deckers`

The streetcar suburbs: about 15,000 three-deckers went up in Boston and the cities round it between
1880 and 1930, Dorchester alone keeping more than five thousand, until bans stopped them by the
1930s. Flat roofs in South Boston, pitched in Roxbury, both in Dorchester. Each floor is one flat,
with a stacked bay on the front for the parlour and porches front and back. Between them: brick
squares of shops at the streetcar stops, Queen Anne single houses on the hills, brick courtyard
apartments along the car lines (1900–1930), and today's four- and five-storey infill.

**Look**
- Walls: clapboard (Colonial Revival, 1895 on) and clapboard with shingle bands (Queen Anne,
  1880–1900); vinyl and aluminium siding over half of them by now (1960 on); brick on the
  apartments and squares. Colours: white, grey, pale yellow, sage, blue, tan; siding whites and
  creams later.
- Roofs: flat with a deep bracketed cornice (most); front gable or hip on the Queen Anne ones;
  asphalt-shingle mansard on a few early ones.
- Windows: 2-over-2 then 1-over-1 sash, windows on all four sides, a bay on every floor.
- Porches: a stack of three, front, with columns running floor to floor; rear porches (stairs and
  decks) seen from the side street. Trim white.
- Lots and gaps: close rows, 1.5–3 m between houses, a narrow drive down one side on some, a tiny
  front yard behind chain-link or a low wall; postwar paved yards.
- Street trees: Norway maple (new species: dense dark round crown, common in these streets), linden,
  honey locust, Callery pear, red maple; elm before about 1970. Ailanthus (new species) springs up
  in back lots and along rail cuts.

**Lots (frontage × depth, m)**

```
residential  estate 20×40  low 12×30  medium 12×30 (about 40 × 100 ft; house 6–7 × 13–18)  high 30×36
commercial   low 9×24  medium 15×28  high 24×32
office       low 12×30  medium 18×30  high 24×36
industrial   low 15×30  medium 25×40  high 40×60
```

**Buildings by zone**

| Zone | Buildings |
|---|---|
| Residential estate | Queen Anne house on the hill, 2½ storeys, corner tower, wraparound porch, shingle gables (1880–1905); Colonial Revival single house, hip roof, big front porch (1895–1925) |
| Residential low | Mansard cottage, 1½–2 storeys, slate or shingle mansard (1860–1885); gable-front worker's cottage, 2 storeys, side hall (1870–1910); postwar Cape or ranch on a leftover lot (1945–1970) |
| Residential medium | Colonial Revival three-decker: flat roof, bracketed cornice, round or angled bay beside a column-framed porch stack (1895–1930); Queen Anne three-decker: front gable or hip, shingle bands, turned posts (1880–1900); two-decker (two-family, same parts, two floors, 1890–1930) |
| Residential high | Brick courtyard apartments, 3–4 storeys, a U round a planted court, bays up the front (1900–1930, `court`, `bigLot`); brick "double three-decker" six-family, two bays and a central porch stack (1910–1925); modern four-to-five-storey infill, fiber cement and brick, shops on the ground floor on main roads (2010 on) |
| Commercial low | Corner store in a one-storey brick or frame front added to a three-decker (1900 on; trades: variety store, sub shop, pizza, package store, laundromat, barber); one-storey brick shop row "taxpayer" (1920 on) |
| Commercial medium | Square block: 2–3 storeys of brick, shops under flats, at the streetcar stop, a corner turret on some (1890–1930); diner or roadside café on a main road (1930 on) |
| Commercial high | Neighbourhood theatre and shop block, 3–4 storeys, brick and terra cotta (1910–1930); bank on the corner, limestone, columns (1900–1930) |
| Office low | Dentist or insurance office in a converted three-decker or house (1950 on) |
| Office medium | Two-to-three-storey brick professional building over shops (1910–1960); Masonic-style hall block, brick, 3 storeys (1890–1925) |
| Office high | Brick telephone exchange or utility building, 4–6 storeys (1910–1960); converted factory offices (1990 on) |
| Industrial low | Auto body or repair garage, cinder block and brick (1920 on); coal and ice yard sheds (1890–1950) |
| Industrial medium | Brick bakery, laundry or bottling plant, 2–3 storeys (1900–1950); bus or streetcar barn, long brick shed, arched doors (1890–1950) |
| Industrial high | Brick brewery or candy-works complex with a stack (1870–1930, lofts from 1990, `minLot`); rail-side warehouse row (1890–1950) |

**Engine work**
- **Three-decker front**: the pack 1 bow (`type.bow`) on one half of the front, `stackedPorches` on
  the other half, side by side, porch columns running floor to floor. Today stacked porches fill the
  front; they need a `porchShare` (fraction of the front) so the bay fits beside them.
- **Bracketed flat-roof cornice on a frame house**: check `cornice` draws a deep overhang with
  brackets on a clapboard flat-roofed house, not only a masonry parapet; add brackets if not.
- **Rear porch stacks**: stairs and decks on the back wall, three high (`type.rearPorches`), seen from
  side streets. Reuses the fire escape's per-floor layout.
- **Close side gaps**: side setbacks 1.2–1.5 m, with a drive on some lots (driveway logic exists).
- **Double three-decker** (`type.bow: 2`): two bays with a central porch stack, on 15 m+ fronts.
- **Siding era**: `vinyl-siding` weight rising with the year once time periods land.
- **Roof decks** on flat roofs (odds `roofDeck`, 1990 on): a timber deck with rails over the cornice line.

**Signature small details**: a chain-link front fence with a gate; a statue of a saint or a small
grotto in a front yard now and then; satellite dishes and clotheslines on the back porches (later
periods); window AC units; a corner store's metal awning and painted sign band; space savers
(a chair in a cleared parking space) as a winter prop.

## 3. Boston Downtown & Waterfront (third) — `bos-downtown`

The old peninsula: crooked streets from the colonial town, Quincy granite commercial blocks and
counting houses (1820–1850), the brick and granite rebuild after the Great Fire of 1872, Romanesque
and Beaux-Arts office blocks held down by early height limits, a few setback towers of the late
1920s, the concrete civic buildings of the 1960s, and glass towers from 1965. On the water: granite
wharf warehouses, the Leather District's and Fort Point's brick lofts (the Fort Point lofts nearly all
built by one wharf company's own architects, on fill it laid out 1836–1882, timber inside, "slow-
burning" construction), and the fish pier. The North End's five-storey brick tenements belong here.

**Look**
- Walls: granite (new material: grey ashlar in large smooth blocks with thin joints), red and buff
  brick, brownstone, limestone, terra cotta; concrete (1960–1980); glass and metal panel (1965 on).
- Roofs: flat behind a cornice or parapet; gable on the old granite wharf warehouses; mansards on
  post-1872 blocks.
- Windows: segmental-arched sash in brick lofts, big arched ground storeys on Romanesque blocks,
  granite post-and-lintel fronts (piers of single stones with big glass between) on the 1830s blocks,
  `industrial-grid` on lofts, curtain wall on towers.
- Trim: granite and brownstone; dark green and black shopfronts; copper cornices gone green.
- Street trees: few. Honey locust and linden in squares and on the newer boulevards; London plane
  along the waterfront.

**Lots (frontage × depth, m)**

```
residential  estate 20×30  low 7×14 (old lane lot)  medium 8×20  high 10×22 (North End tenement)
commercial   low 7×16  medium 15×25  high 30×40
office       low 12×20  medium 20×30  high 35×45
industrial   low 12×30  medium 12×60 (wharf warehouse: long and narrow down the wharf)  high 35×55
```

Wedge-shaped lots where the old streets meet at sharp angles are common; the building should fill
the wedge (see Engine work).

**Buildings by zone**

| Zone | Buildings |
|---|---|
| Residential estate | Wharf warehouse turned loft condos, 5 storeys, granite, wide lot on the water (1830s building, condos 1970 on, `waterfront`); residential glass tower on a podium (2000 on, `minLot`) |
| Residential low | Federal brick house on a lane, 3 storeys, gable with a dormer, narrow (1790–1830); wooden early house kept among the brick (1700s, rare, `notch`) |
| Residential medium | North End walk-up, 4 storeys, brick, shop below on some (1850–1900); Federal brick row on an old square, 4 storeys (1800–1840) |
| Residential high | North End tenement, 5–6 storeys, brick, fire escapes on the front, cornice, shop below (1880–1915, `fireEscape`, `streetWall`); modern brick-faced apartment block, 8–12 storeys (1985 on) |
| Commercial low | North End café, bakery or butcher in a tenement ground floor (trades: bakery, pastry, café, butcher, grocer, restaurant); market-hall stalls under a long roof (see Landmarks) |
| Commercial medium | Granite post-and-lintel commercial block, 4 storeys, gable or flat (1825–1850); post-1872 commercial palace, 5–6 storeys, brick and granite, mansard, cast-iron shopfronts on some (`castIron`, 1872–1895) |
| Commercial high | Department store block, 8–10 storeys, terra cotta and limestone, big show windows (1895–1930); grand hotel, 10–14 storeys, limestone base (1900–1930) |
| Office low | Granite counting house or bank, 3–4 storeys, Greek Revival, columns or pilasters (1820–1850); brick office over shops on a wedge lot, 4 storeys (1872–1900) |
| Office medium | Romanesque office block, 7–9 storeys, brownstone arches at the base (1880–1900); Beaux-Arts office block, 10–12 storeys, rusticated base, deep cornice (1895–1930) |
| Office high | Setback Art Deco tower, stepped, a crown (1928–1932; reuses `tiers` and `decoCrown`); concrete civic office block, heavy upper floors over a recessed base (1962–1975); glass tower on a granite base with a plaza (1965 on; very tall ones `minLot`) |
| Industrial low | Seafood wholesaler shed on the wharf (1900 on); garage or small loading shed (1910 on) |
| Industrial medium | Granite wharf warehouse, 4–5 storeys, gable end to the wharf, hoist doors up the end and a beam to hang the tackle from (1830–1855, `waterfront` preferred); Leather District brick loft, 6–8 storeys, arched windows (1885–1920) |
| Industrial high | Fort Point brick warehouse, 6–8 storeys, granite base, loading doors, timber inside (1880–1920, lofts and studios from 1980); fish pier: a long two-storey processing shed down a pier with trucks along it (1914 on, `waterfront`, built on the fish-pier path); cold storage block, windowless brick (1910–1960) |

**Engine work**
- **Granite wall material** (`granite`): grey Quincy granite in large dressed ashlar blocks, thin
  joints, slight colour change block to block; painted at good resolution (guide section 8). Also as a
  `stoneBase` material (today `stoneBase` is always fieldstone): `type.stoneBaseMaterial`.
- **Granite post-and-lintel front** (`type.granitePiers`): the ground storey (two on some) as square
  granite piers each a single stone, a lintel across, glass between. A variant of the `castIron`
  front painter.
- **Hoist beam and door stack** on wharf warehouses and lofts: a door on every floor up one bay of the
  gable end or front, a beam sticking out at the top (feature `hoist`).
- **Wedge lots**: where streets meet at a sharp angle, the building fills the lot's wedge with a narrow
  rounded or flat nose, rather than a rectangle inside it. Check what the footprint does on
  non-rectangular lots; add a `fillLot` option for `streetWall` types.
- **Concrete civic block**: upper floors overhanging a recessed glass base (`type.overhang` in
  metres), deep-set punched windows in concrete.
- **Copper roofs and cornices gone green**: a verdigris roof colour on mansards, domes, cupolas.

**Signature small details**: granite kerbs and bollards; cobblestone or brick lanes too narrow for
cars; painted-brick ghost signs on loft side walls; fire escapes on North End fronts; strings of
lights across a North End street (a festival prop); bronze plaques at doors; loading docks with
steel canopies on the lofts.

## Landmarks & icons

Ready-made designs for landmark-designs.js, added to `MB.defaults.everyMapLandmarks` with a migration
(guide section 6). All generic: in the manner of Boston, copied from nothing. Sizes are true unless
noted.

- **Gold-domed statehouse** (a Federal-style capitol): a red-brick block with a white columned
  portico on an arcaded base, a gold-leafed dome on a drum, a lantern and cupola on top. A large
  civic building: draw at about 60–70% of a real statehouse (roughly 50 × 35 m footprint, dome top
  about 35 m) so it sits beside true-size rows. Place it facing a park.
- **The Common and a public garden**: a park design with a cast-iron perimeter fence on a granite
  kerb, gravel paths in a radial pattern, a bandstand, a lagoon with a little suspension footbridge,
  a frog pond (paddling pool), and an equestrian statue on a granite plinth. Parks are not scaled.
- **Brick sidewalks**: a road-type option `sidewalkSurface` (`concrete` | `brick` | `flagstone`),
  drawn with the existing brick paving pattern, granite kerb in a lighter grey. Bos packs default to
  brick in pack 1 and 3, concrete in pack 2. Tree pits and coal-hole covers set in the brick.
- **Gas lamps**: the first street lamps in the engine. A cast-iron post with a four-sided glass lantern
  with a peaked top, about 3 m, flame lit (a small warm emissive at night). Placed along sidewalks at
  20–25 m, staggered. A generic `streetLamp` kind on road types (`none` | `gas` | `cobra` | `acorn`) so
  other packs can use it; Bos pack 1 sets `gas`, pack 2 `cobra` (aluminium cobra-head on a pole), pack
  3 `acorn` (globe top) with gas in the oldest lanes.
- **Subway entrances**: a small granite or stone head-house kiosk (domed or hipped roof, arched
  openings, stairs down) for the oldest stations, and a glass-and-steel canopy for later ones, placed
  at underground subway stations (rail.js). Also a **portal** where an underground line comes up into
  the middle of an avenue (the streetcar in the median, `light-rail` `street` grade): ramp walls,
  a concrete hood, railings.
- **Elevated lines** (time periods): the steel El over a main street (1901–1987) and over the
  waterfront (1901–1938) exist as `subway` + `elevated`; add an **elevated station** design: a
  steel-and-copper shed on the structure with stairs down to both sidewalks.
- **Elevated highway through downtown** (time periods 1959–2003): a green-painted steel and concrete
  viaduct on columns over a street, ramps down into the blocks (elevated road through levels.js); in
  later periods a ribbon of parks in its place.
- **Granite obelisk monument** on a hilltop square, about 60 m tall (draw at about 70% of the real
  type's height), with a lodge at its foot.
- **White-steepled brick meeting house**: Georgian red brick, a tall white tiered steeple (the
  existing church steeple with a taller stack of stages) for the old squares; and a **Romanesque
  church**: brownstone and granite, a heavy square central tower, round arches (1870–1890 style).
- **Market hall**: a long two-storey granite hall with a domed centre and colonnade at the ends,
  flanked by long brick-and-granite market sheds, a pedestrian plaza between with pushcarts. A big
  building: 60% of true length.
- **Wharves**: a granite wharf (stone quay surface) running out into the harbour with a warehouse
  down its spine and bollards along the edge; the `quay` surface and pack 3's warehouse type cover it.
- **Big single buildings, at 50–75% of true size** (guide section 5): an old ballpark wedged into an
  irregular city block, brick outside with a tall wall on one side (about 60%); a teaching hospital
  campus of brick and glass towers round a quad (60%); a university quadrangle with a domed main
  building and brick dormitories along a river (50–60%, campus as a joined run of lots); a convention
  centre (50%); a harbour airport with a control tower (50%). None at true size.

## Better GFX notes

Close-level work for js/close-structures.js / closeup.js, with low-level anchors so they fold away
inside the close radius (guide section 7):

- **Bowfronts**: enough segments that the curve reads round at the close level (12+ across the bow),
  curved cornice and belt courses, windows set on the curve with proper reveals.
- **Mansard dormers**: dormer cheeks, pediments or segmental caps, copper flashing, slate courses
  visible on the steep slope, the curb moulding at the top.
- **Iron work**: stoop rails with balusters and a scrolled newel, front-garden fences with finials,
  balconettes; fine instanced pieces, not flat cards.
- **Three-decker porch stacks**: turned or Tuscan columns, balustrades with spindles, porch ceilings,
  floor edges; the cornice brackets under the flat roof.
- **Gas lamp**: post with fluting and a base, lantern frame with glass panes, the peaked cap and
  finial; a warm glow at night.
- **Statehouse dome**: ribbed gold dome, drum with windows, lantern columns, cupola; portico columns
  with capitals, the arcade below.
- **Subway head house and elevated station**: stone voussoirs, copper roof, railing down the stairs;
  rivets, girders and lattice on the El.
- **Granite**: big blocks with chamfered joints; the post-and-lintel piers as single stones.
- **Hoist beams and loading doors**: the beam, a pulley, the door leaves and their strap hinges.
- Take `gfx-*` close shots of each: a bowfront run end-on and at three-quarters, a three-decker
  street, the dome, a lamp at night.

## Trees to add

- **Saucer magnolia**: small (6–8 m), low-branched, wide rounded crown, pink-white flowers in spring;
  Back Bay front gardens and the avenue mall. A small form of the existing magnolia crown, deciduous.
- **Norway maple**: 12–15 m, very dense dark round crown, short trunk; the three-decker streets.
- **Ailanthus** (tree of heaven): leggy multi-stem, long compound leaves, grows in back lots, alley
  edges and rail cuts; a weed tree for industrial and back-of-lot fill.
- **Japanese zelkova**: vase-shaped, upright branches; newer plantings downtown (2000 on).
- Existing reused: honey locust, linden, Callery pear, London plane, elm (American elm on malls and
  before about 1970), red maple via `maple`.

## Time periods

- 1700s–1830: lane houses and Federal rows in the old town and on the hill's slope; the brick
  statehouse and meeting houses.
- 1800–1850: Beacon Hill rows. 1820–1855: granite blocks, counting houses and wharf warehouses; the
  market hall.
- 1850–1873: South End bowfronts. 1857–1900: Back Bay rows as the bay is filled west in stages
  (east blocks first). 1865–1910: alley stables.
- 1872–1895: the post-fire rebuild downtown. 1880–1920: Fort Point and Leather District lofts.
- 1880–1930: three-deckers (Queen Anne to 1900, Colonial Revival after), square blocks, streetcar
  barns. 1900–1930: courtyard apartments. 1880–1915: North End tenements.
- 1901–1987: the El over a main street; 1901–1938 the waterfront El. 1897 on: the first subway
  head houses.
- 1928–1932: setback towers. 1959–2003: the elevated highway downtown.
- 1960–1975: concrete civic buildings; 1965 on: glass towers; 1960 on: siding over three-deckers.
- 1970 on: lofts, studios and condos in the warehouses; 2000 on: infill condos and residential
  towers; 2010 on: four-to-five-storey infill in pack 2.
- A 1920s map: full brick rows (many as lodging houses), three-deckers new, the Els running, granite
  wharves still working, no towers past about 12 storeys.

## Order

1. Trees (saucer magnolia, Norway maple, ailanthus, zelkova) and the `granite` material.
2. Street furniture all three packs use: `sidewalkSurface` brick and the `streetLamp` kinds (gas,
   cobra, acorn).
3. Boston Brick Rows: bowfronts, mansard dormers, front gardens, balconettes, alleys preset,
   two-level shops, hillside rows check.
4. Boston Three-Deckers: bow + porch stack side by side, bracketed frame cornice, rear porches,
   double three-decker, roof decks.
5. Boston Downtown & Waterfront: granite piers, hoist doors, wedge lots, concrete overhang, granite
   stone base; North End tenements reuse fire escapes.
6. Landmarks: statehouse dome, park pieces, subway head houses and portal, elevated station, obelisk,
   churches, market hall, wharf; then the big single buildings at 50–75%.
7. Better GFX pass over all of it, close screenshots.
8. Each step: save version + migration, `?v=` bump, `MB.defaults.bostonPacks =
   ['bos-brick-rows', 'bos-three-deckers', 'bos-downtown']`, auto-zone presets named e.g.
   "Boston Brick Rows · residential · medium (South End bowfronts)", "Boston Three-Deckers ·
   residential · medium (three-deckers)", "Boston Downtown · industrial · high (waterfront lofts)";
   type prefixes `bbr-`, `btd-`, `bdt-`; test tests/boston-packs.mjs and a README row.

## Sources

- Boston Landmarks Commission, Back Bay Architectural District: https://boston.gov/historic-district/back-bay-architectural-district
- Back Bay Architectural Commission, Guidelines for the Residential District: https://www.cityofboston.gov/images_documents/Back%20Bay%20Guidelines%20for%20the%20Residential%20District_tcm3-13458.pdf
- Back Bay Architectural Commission, Commercial Guidelines (2023): https://contactform.boston.gov/sites/default/files/file/2023/02/BBAC%20Commercial%20Guidelines%20REVISED%202-17-2023.pdf
- Back Bay Houses, deed restrictions and setbacks: https://backbayhouses.org/back-bay-deed-restrictions/
- Back Bay Houses, Beacon Street width and setbacks: https://backbayhouses.org/beacon-street-width-and-setbacks/
- Back Bay Houses, alleys: https://backbayhouses.org/alleys/
- Back Bay Houses, stables: https://backbayhouses.org/overview-back-bay-stables
- Back Bay Houses, lot records (25 ft × 112 ft to the alley): https://backbayhouses.org/back-bay-land-south-side-of-marlborough-between-arlington-and-berkeley/
- Historic Beacon Hill District: https://boston.gov/historic-district/historic-beacon-hill-district
- Beacon Hill Architectural Commission guidelines: https://boston.gov/sites/default/files/file/2024/11/Beacon%20Hill%20Architectural%20Commission%20Guidelines_tcm3-17489%202_0.pdf
- Beacon Hill neighbourhood (brick sidewalks, gas lamps): https://boston.gov/neighborhood/beacon-hill
- Bay Village regulatory standards draft (wire-cut brick walks, gas lamps): https://boston.gov/sites/default/files/file/2024/11/Bay%20Village%20Regulatory%20Standards%20Draft%2011-7-2024%20Draft.pdf
- South End Landmark District standards and criteria: https://www.cityofboston.gov/Images_Documents/South%20End%20Landmark%20District%20Standards%20and%20Criteria_tcm3-13557.pdf
- Boston.com, South End Landmark District history (bowfront mansard and flat-front types): https://www.boston.com/news/2015/03/05/south-end-landmark-district-has-complicated-past/
- SAH Archipedia, Boston essays: https://sah-archipedia.org/essays/MA-01-0001-0009
- SAH Archipedia, nineteenth-century working-class housing in Boston and New York: https://archipediavm.upress.virginia.edu/essays/TH-01-ART-003
- Massachusetts Historical Commission, Boston town survey report: https://www.sec.state.ma.us/divisions/mhc/preservation/survey/town-reports/bos.pdf
- Fort Point Channel Landmark District: https://www.boston.gov/historic-district/fort-point-channel
- Fort Point Channel Historic District (NRHP): https://en.wikipedia.org/wiki/Fort_Point_Channel_Historic_District
- Boston Preservation Alliance, a short history of Boston's triple-deckers: https://www.bostonpreservation.org/news-item/short-history-bostons-triple-deckers
- Lincoln Institute, Boston's triple-deckers: https://www.lincolninst.edu/publications/articles/2023-05-bostons-beloved-triple-deckers-are-next-level-affordable-housing/
- Dorchester Reporter, the glorious three-decker (footprint, Krim survey): https://www.dotnews.com/?p=40894
- New England Today, triple-decker architecture (bays, porches, Queen Anne vs Colonial Revival): https://newengland.com/living/homes/new-england-architecture-101-triple-decker/
- City of Boston, Future Deckers: https://boston.gov/departments/new-urban-mechanics/housing-innovation-lab/future-deckers
- City of Boston, urban forest and street tree inventory: https://boston.gov/urban-forestry
- City of Boston, caring for Boston's urban forest: https://www.boston.gov/departments/parks-and-recreation/caring-bostons-urban-forest

## As built

Phase A (2026-12-15, save version 46): all three packs as data on today's engine, 81 building types
(`bbr-*`, `btd-*`, `bdt-*`), every zone filled at real heights (rows 4-5 storeys, apartment hotels
6-8, three-deckers 3, North End tenements 5-6, downtown towers to 45). The `granite` wall material
(big dressed blocks, a salt-and-pepper grain). Trees `norway-maple`, `saucer-magnolia`, `ailanthus`,
`zelkova`. Brick Rows front gardens behind iron, three-decker yards behind chain-link or a low wall.
Seven auto-zone presets, `MB.defaults.bostonPacks`, migration 45. Test tests/boston-packs.mjs.

Changes from the plan: each zone keeps one building line, so a street of rows stays wall to wall.
Back Bay streets (residential low) are the Back Bay rows behind 6 m gardens; South End streets
(residential medium) the bowfront and flat-front rows and Greek Revival rows on 3 m; Beacon Hill's
rows on the sidewalk line went to Downtown's residential medium with the North End walk-ups and the
Federal rows. The pattern sheet is painted at 2x where the graphics card takes a texture that tall.

Phase B (2026-12-15, save version 47): three-deckers (and Queen Anne and two-deckers) get their bay
up one side of the front, the porch stack beside it on the flat half (yard.js narrows a full porch
to the flat half when the house has `r.bowDoor`). Street lamps and brick sidewalks are set on the
pack, not the road type: `biome.streetLamps` (`gas` | `acorn`) and `biome.sidewalks` (`brick`).
A street takes them from the pack most of the zones along it build in (`MB.zones.streetPack`,
sidewalks side by side), so a street through two packs is right on each side. Brick Rows: gas
lanterns on cast-iron posts every 26 m down both sides and no wooden poles or wires; Downtown: acorn
globes; Three-Deckers keep wooden poles, wires and cobra heads. Migration 46.

Landmarks (2026-12-15, save version 48): four designs every map has (`MB.defaults.bostonLandmarks`,
migration 47): a **gold-domed statehouse** (brick, 34 m front, three tall floors, a grand portico
under a pediment, the gold dome on a drum with a lantern, brick wings), a **hilltop granite
obelisk** (47 m, 70% of true, with its lodge), a **brick meeting house** (gabled hall, brick tower,
white clapboard belfry and lantern stages under a 16 m spire) and a **domed market hall** (granite,
98 m long at 60%, copper dome over the middle pavilion, portico). New engine pieces, reusable by
other packs: features `dome` / `gold-dome` (view3d `domeGeo`) and `pediment` (a grand `portico`),
the `obelisk` part structure (`obeliskHeight`), design sections with their own wall material and
colours, and a `lathe` helper. Subway head houses (with the T sign) and the cars came with the
city packs' transport (2026-12-15, `biome.transit`, tests/transit.mjs). Still to do from the plan:
~~the Common~~ (done, below), portals, the elevated lines and highway, the Romanesque church, the ballpark and campuses.

The Common (2026-12-15): a park layout, not a design. Any park (greenery kind `park`) can be given
the layout "Town common" in its inspector (`g.layout: 'common'`, js/parks.js). From its outline:
a cast-iron fence a metre in from the edge with a gate at the middle of each long side and each
sharp corner (up to eight), gravel paths from the gates to a round plaza in the middle with an
octagonal bandstand, a pond with a granite rim in the widest gap between two paths, a bronze rider
on a granite plinth beside the longest path. Trees keep off the paths, plaza and pond. True size; a
park under about 50 x 50 m stays open. Drawn in view3d `parkPieces` (with the surfaces) and the
fences; the 2D map shows the fence, not yet the paths; the Godot template does not build it yet.
Test tests/park-common.mjs.

The frog pond and the public garden (2026-12-15): the common's pond is now a frog pond, a shallow
paddling pool of pale water in a wide concrete rim. A second layout, "Public garden"
(`g.layout: 'garden'`): the same fence and gates; a lagoon down the park's long axis (the main
axis of its outline), up to 150 m long, pinched to under half its width at the waist; a footbridge
over the waist on two granite piers, a shallow arch with granite fascias, iron posts and rails; a
gravel path round the lagoon 3.5 m off its granite edge, paths in from each gate to it and over the
bridge; oval flower beds (an edged mound of soil planted in two colours) beside the gate paths and
at the lagoon's ends; the statue beside the longest path in. Trees keep off the water, paths and
beds. A park needs about 80 x 50 m for it. Test tests/park-common.mjs (both layouts). Not yet: swan
boats, the willows along the lagoon (the pack's own tree mix stands in).
