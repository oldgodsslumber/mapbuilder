# Washington, DC regional packs — plan

Status: **phase A built (2026-12-15)**, engine work next; see As built at the end. To be shown to the user before any work
starts. Written to sit on the time periods foundation (TIME_PERIODS_PLAN.md), so every type is dated.

Washington has three built landscapes a short walk apart: the red-brick rowhouse neighbourhoods
(Capitol Hill, Shaw, Logan Circle, Dupont, Columbia Heights, Petworth, Georgetown), the
height-limited downtown of flat-topped office boxes, and the monumental federal core of limestone
colonnades set in lawns. None of today's packs covers them. NYC Brownstone is the nearest, but its
rows are flat brownstone fronts on high stoops; DC's are pressed red brick with projecting bays,
turrets and front porches standing in fenced front yards. Dense downtown and Manhattan Towers both
build towers; DC's core is a field of boxes all stopped at the same height. Nothing builds federal
neoclassical blocks.

Generic to the architecture: no real buildings, monuments or businesses are named or modelled.

## How DC rowhouses differ from the NYC Brownstone pack

| | NYC Brownstone (built) | DC rowhouse (planned) |
|---|---|---|
| Wall | brownstone and brick, flat front | pressed red brick nearly everywhere; red sandstone or rough stone only as trim, arches and ground floors on Romanesque rows |
| Front | flat, the cornice the only projection | a projecting bay on almost every house built after 1871 (square, angled or round, 2–3 storeys, up to 1.2 m out), the 1871 projection rule let bays, towers and porches stand in public space |
| Corners and ends | none | a round or octagonal turret on corner and end houses, often rising past the cornice to a conical or pyramid slate cap |
| Entry | high stoop to the parlour floor, areaway beside it | lower stoop, often cast-iron stairs; an English basement only half sunk (about 1 m), its own door under the stoop |
| Front yard | none or a strip | a real front yard, 3–9 m, on public land the city calls "parking", behind a low iron fence; on sloping streets a raised terrace with steps and a low retaining wall |
| Later rows | — | porch-front rows (1905–1930): two-storey brick houses with a full-width front porch each, on a raised lawn, run after run up the hill neighbourhoods |
| Roof | flat behind a cornice, some mansards | flat behind a pressed-metal cornice; many mansard fronts in patterned slate with dormers; tower caps |
| Roof clutter | fire escapes, water towers | almost none: no water towers, fire escapes only on a few old apartment buildings |
| Downtown | setback and Deco towers | flat-topped boxes stopped at 130 ft (39.6 m), filling their lots, a penthouse set back on the roof |

## What the engine already has

Grepped from js/defaults.js, js/features.js, js/treegen.js, js/fences.js, js/view3d.js:

- Wall materials: `brick`, `painted-brick`, `brick-veneer`, `stone`, `brownstone` (can carry a
  redder Seneca-sandstone colour), `concrete`, `glass`, `metal-panel`, `clapboard`, `stucco`,
  `fieldstone`, `half-timber`. Roofs: `flat`, `parapet`, `mansard`, `hip`, `gable`, `cross-gable`,
  `pyramid`; materials `slate`, `clay-tile`, `membrane`, `standing-seam-metal`.
- Windows: `double-hung-1over1`, `2over2`, `6over6`, `arched`, `storefront`, `curtain-wall`,
  `ribbon`, `small-punched`. The `bay` window style is only a window size; nothing projects.
- Type flags: `rowHouse`, `flush`, `streetWall` (fill side to side), `cornice`, `foundation`
  (raised ground floor), `areaway`, `court` (U round a street court: DC apartment houses use it
  constantly), `stoneBase`, `stepBack` with `tiers`, `castIron`, `semi` (pairs), `garageUnder`,
  `grand`, `wings`, `bigLot`, `minLot`, `falseFront`, `deepEaves`.
- Odds: `porch`, `chimney`, `dormers`, `cupola`, `balconies`, `fireEscape`, `waterTower`,
  `decoCrown`; porch kinds `stoop`, `door`, `full`, `boardwalk`; `stackedPorches`. Feature
  `portico` (columns up to two floors) on civic buildings.
- Trees: `elm`, `london-plane`, `pin-oak`, `linden`, `ginkgo`, `honey-locust`, `callery-pear`,
  `magnolia`, `maple`, `oak`, `cedar`; bushes `boxwood`, `hydrangea`, `rose`, `forsythia`.
- Fences: `wrought-iron` (1.4 m), `brick-wall`, `hedge-low`, `chain-link`.
- Roundabouts (roundabouts.js) for traffic circles; subways and elevated lines (levels.js, rail.js).
- Landmark designs (landmark-designs.js) and `MB.defaults.everyMapLandmarks`.

## 1. DC Rowhouse (first) — `dc-rowhouse`, types `dcr-*`

The neighbourhoods inside the old city and just north of it. Built 1790–1930 under the 1871
projection rules, which is why the fronts are busy.

**Look**
- Walls: pressed red brick (deep, even red, fine joints) weighted heavily; orange and dark red
  brick; painted brick in pastels on Georgetown and Capitol Hill Federal rows (cream, sage, grey,
  pale yellow, brick red); red sandstone and rough grey stone ground floors and arches on
  Romanesque rows; buff brick on 1900–1930 apartment houses; tan and red brick porch fronts.
- Roofs: flat behind a pressed-metal or brick cornice (weight 7); mansard fronts in grey and
  purple patterned slate (2); gable with dormers on Federal rows (1). Tower caps conical or pyramid.
- Windows: tall 1-over-1 and 2-over-2 sash, arched heads on Italianate and Romanesque rows,
  6-over-6 on Federal rows, curved glass in round bays, transoms over doors.
- Trim: black, dark green, oxblood, white on the Federal rows; cornices painted to match or in a
  contrast colour; iron fences and stairs black.
- Street trees: willow oak and red maple most common, pin oak, Japanese zelkova, American elm on
  the avenues, little-leaf linden, London plane, ginkgo; crape myrtle and magnolia in front yards;
  Callery pear from about 1965 (no longer planted).

**Lots (frontage × depth, m), true size**
- Rowhouse 5.5–6 × 30 (18–20 × 100 ft; DC's row zone minimum is 18 ft and 1,800 sq ft).
- Porch-front row 6 × 33. Federal row 6–8 × 30. Front yard (public "parking") 3–9 m inside that
  depth, set as the front setback.
- Detached Victorian or foursquare 15 × 40 (50 × 130 ft).
- Mansion and embassy house 15–25 × 40.
- Apartment house 30–50 × 40. Corner store 6 × 30; shop row 6–8 × 30; hotel or theatre 20–40 × 35.
- Alley stable or garage 8–12 × 15 at the back of the block (see engine work).

| Use | estate | low | medium | high |
|---|---|---|---|---|
| residential | [18, 40] | [15, 40] | [6, 30] | [36, 40] |
| commercial | — | [6, 30] | [8, 30] | [28, 36] |
| office | — | [6, 30] | [18, 34] | [32, 40] |
| industrial | — | [10, 30] | [20, 34] | [36, 48] |

**Buildings by zone** (years are construction periods)

| Zone | Buildings |
|---|---|
| Residential estate | Beaux-Arts mansion, 4 storeys, limestone or buff brick, rusticated ground floor, a balustrade on top, wider lot, iron fence (1890–1915); Romanesque mansion, rough red sandstone base, a round corner turret, arched entry (1880–1900); Georgian Revival brick house set back on a lawn with a portico (1900–1930) |
| Residential low | Detached Queen Anne frame house, wraparound porch, a corner tower (1885–1910); brick foursquare, hip roof, full front porch (1905–1930); semi-detached brick pair with porches (`semi`, 1905–1935) |
| Residential medium | Bay-front row, 3 storeys on an English basement, a square or angled bay the full height, cornice, iron stoop and front-yard fence (1875–1910); Second Empire row, mansard in patterned slate with dormers, a bay below (1870–1890); porch-front row, 2 storeys, full-width porch on Tuscan columns, raised lawn with steps (1905–1930); Federal row, 2–3 storeys, painted brick, gable with dormers, 6-over-6 sash, flush to the sidewalk (1790–1840); Romanesque row, round bays with turret caps on the end houses, sandstone arches (1885–1900) |
| Residential high | Apartment house, 5–8 storeys, buff or red brick, U round a street court (`court`), limestone base and cornice (1900–1930); Art Deco apartment house, 6–8 storeys, buff brick with coloured bands, corner windows (1930–1942); rowhouse converted to flats with a turret (reuse the bay-front row at 4 storeys) |
| Commercial low | Corner store in the end house of a row, angled corner door, apartment above, a turret on some (1880–1930); shop in a converted rowhouse, storefront pushed out into the front yard, house above (1900–1960) |
| Commercial medium | Two- and three-storey commercial row on the avenues, storefronts, pressed-metal cornices, bays above (1880–1930; trades: grocery, barber, hardware, bakery, tailor; later carry-out, cleaners, bar, café); rowhouse restaurant with a front-yard patio behind the iron fence (1990 on) |
| Commercial high | Neighbourhood movie theatre, 2–3 storeys, brick and terracotta, marquee (1910–1950); residential hotel, 6–8 storeys, brick, limestone base (1900–1930); department-store branch on an avenue corner, 4 storeys (1920–1960) |
| Office low | Office in a rowhouse (law, association, architects), brass plate, same build as the bay-front row (1880 build; offices from 1950) |
| Office medium | Mansion turned association headquarters, 4 storeys, limestone (1900 build; offices from 1940); 5–6 storey brick office on an avenue (1920–1960) |
| Office high | Bank and office block, 7–9 storeys, limestone base, flat top under the height limit (1905–1930) |
| Industrial low | Alley stable or carriage house, 2 storeys, brick, hay door above a wide door, on the alley (1870–1910; garages from 1915); auto-repair garage in a one-storey brick shed (1920 on) |
| Industrial medium | Brick streetcar barn or bus garage, arched doors in a row (1890–1960); brick laundry or dairy plant with a stack (1910–1960) |
| Industrial high | Brick brewery or bottling plant, 4–5 storeys, a tower and stack (1880–1950); brick warehouse turned lofts (1910 build; flats from 2000) |

Preset names: "DC Rowhouse · residential · medium (bay-front rows)", "DC Rowhouse · residential ·
medium (porch fronts)", "DC Rowhouse · commercial · medium (avenue shop rows)". Defaults list
`MB.defaults.dcPacks`.

**Engine work**
- **Projecting bays** (`odds.bayFront`, `type.bayKinds: [['square',w],['angled',w],['round',w]]`):
  a bay 2.5–3.5 m wide, 0.9–1.2 m out from the front wall into the front yard, running from the
  ground (or the basement) up through every floor below the cornice; its own windows on each face,
  its own cornice joining the house's. Placed to one side of the front, the door on the other; on a
  run, neighbours alternate or mirror in pairs. Flat roof under the main cornice, or carried up as
  a turret (next item). The lot's front setback must leave room for it.
- **Turrets** (`odds.turret`, or end-of-run/corner only): a round or octagonal tower on the bay or
  on the corner of an end house or corner store, rising 0.5–1 floor past the cornice, capped with a
  conical, candle-snuffer or pyramid roof in slate (fishscale pattern), a finial on top.
  B.endOfRun / corner detection decides where; corner lots first.
- **Porch-front rows** (porch kind `rowPorch`): a full-width porch per house on square brick piers
  or Tuscan columns, a low wall or rail between neighbours, all at one height along the run so the
  porch roofs read as one band; the house set 6–8 m back on a lawn.
- **Raised front terrace** (`type.terrace`): the front yard lifted 0.6–1.5 m above the sidewalk
  with a low retaining wall (brick or stone) at the sidewalk and steps up the middle. Needed on
  any street with a slope; on flat ground a low curb.
- **Low iron front-yard fence**: a new fence style `iron-yard` (0.9 m, wrought iron with a top rail
  and finials) on every rowhouse front yard, gated at the walk; furniture.js puts it on the lot
  front for every `dcr-*` row type.
- **English basement**: reuse `foundation` (about 1.0 m) and `areaway`, with a shallower areaway
  and the basement door under the stoop; cast-iron stoop (a stoop with open iron risers and
  railings, `stoopKind: 'iron'`).
- **Alley buildings** (later, optional): a second small building on the rear lot line facing the
  alley (stable, garage, alley house). The detached garage path in buildings.js is the start.
- **Brick sidewalks**: a new surface `brick-paver` (herringbone red brick) for sidewalks in this
  pack; tree boxes with a low iron guard.
- `fireEscape` 0 on rows, 0.2 on old apartment houses; `waterTower` 0 everywhere.

## 2. DC Downtown (second) — `dc-downtown`, types `dcd-*`

The core north of the Mall and the new districts round it (K Street, Penn Quarter, NoMa, Navy
Yard, the riverfront). Its shape comes from the 1910 Height of Buildings Act: on commercial streets
a building may be no taller than the street is wide plus 20 ft, capped at 130 ft (39.6 m), 160 ft
(48.8 m) on one stretch of the main ceremonial avenue; residential streets street width, capped at
90 ft (27.4 m). So every block is built out flat to the same roofline, wall to wall, with the
roof taken up by a penthouse set back from the edge by its own height (1:1, up to 20 ft / 6.1 m).
Old rowhouse and shop fronts are often kept as a skin in front of a new box.

**Look**
- Walls: pale precast concrete and limestone panels (5), glass curtain wall (4, rising after
  1990), red and buff brick on the older 1890–1930 blocks and the new warehouse-style blocks (3),
  dark metal panel (1, 2005 on).
- Roofs: all flat; a penthouse set back on top, glass or metal; green roofs and pool decks from
  2005 (props only).
- Windows: punched windows in deep precast grids (1960–1985), ribbon windows, curtain wall,
  storefront glass on the ground floor; 1-over-1 sash on the old blocks.
- Trim: grey, bronze, dark bronze mullions.
- Street trees: willow oak, red maple, zelkova, honey locust, linden; elms on the wide avenues.
- Corners: rounded or chamfered on the diagonal avenues (the L'Enfant plan's acute corners).

**Lots (m), true size.** Downtown squares are about 120 × 150 m with a mid-block alley; a full
office building takes a quarter to half a square.

| Use | estate | low | medium | high |
|---|---|---|---|---|
| residential | [16, 35] | [6, 30] | [24, 40] | [45, 50] |
| commercial | — | [8, 30] | [24, 40] | [50, 60] |
| office | — | [20, 30] | [36, 45] | [60, 60] |
| industrial | — | [20, 35] | [36, 50] | [60, 70] |

**Buildings by zone**

| Zone | Buildings |
|---|---|
| Residential estate | Federal-era mansion kept as a club or museum, brick, 3 storeys, a walled garden (1800–1850); Beaux-Arts townhouse in limestone on a square (1890–1915) |
| Residential low | Leftover rowhouse on the edge of the core (reuse a `dcr-*` row, 3 storeys); alley-front row of small two-storey houses (1870–1900) |
| Residential medium | Mid-rise apartment block, 7–9 storeys on a residential street (90 ft cap), brick, bays (1925–1960 and 2000 on); converted office to flats, precast grid with balconies cut in (2015 on) |
| Residential high | Twelve-storey apartment box, brick and panel, set-back penthouse, ground-floor shops, a court on top of the parking podium (`court`, 2005 on); 1960s co-op slab with balconies (1960–1975) |
| Commercial low | Two- to four-storey Victorian commercial row, cast iron and brick, cornices (1870–1910; `castIron` on some); fast-casual corner in a kept facade (1990 on, trades dated) |
| Commercial medium | Hotel, 10–12 storeys, flat top, limestone base, canopy over the entry (1920–1930 and 1980 on); department store, 6–8 storeys, limestone and terracotta (1890–1930) |
| Commercial high | Mixed-use block filling half a square: shops and a market hall below, apartments or offices above, through-block passage (2000 on); convention-style hall (big single building, 50–75% scale, 1980 on) |
| Office low | Rowhouse fronts kept as a three-storey skin before a new 12-storey box set back above them (`retainedFront`, 1985 on) |
| Office medium | Precast "K Street box", 11–12 storeys, deep window grid, flat to the street, flat top, penthouse set back (1965–1990) |
| Office high | Glass-and-stone trophy office, 12 storeys to the 130 ft line, an atrium through the middle, a glass penthouse, chamfered corner (1990 on); 160 ft avenue office, limestone, 14 storeys (1980 on, only where the user marks the avenue) |
| Industrial low | Parking garage, 5–7 storeys plus 3 below, precast spandrels (1960 on); alley loading dock and substation (any period) |
| Industrial medium | Brick printing plant or bakery, 4 storeys (1900–1960); bus garage (1950 on) |
| Industrial high | Rail-side brick warehouse along the tracks north of the core, loading docks on a siding (1900–1960; lofts and market halls from 2010); concrete freight warehouse, 6 storeys (1920–1950) |

**Engine work**
- **Height cap** (`biome.heightCap: {commercial: 39.6, residential: 27.4}`, metres): buildings.js
  clamps floors so the main roof stays at or under the cap (penthouse excluded). The designer
  shows the line. Optional per road `wideAvenue` raising it to 48.8 m for marked frontage.
- **Penthouse** (feature `penthouse`, `odds.penthouse`): one storey (4–6 m) on a flat roof, set
  back from every edge by at least its own height, glass or metal panel; mechanical louvres on
  some. Needs a roof big enough (the 1:1 setback on all sides); skipped otherwise.
- **Retained front** (`type.retainedFront: {floors: 3, inset: 6}`): the lowest floors drawn as old
  rowhouse or shop fronts (brick, sash windows, cornice, one per 6 m of frontage, varied colours),
  and the new box rising behind them set back `inset` metres, in glass or panel. Builds on
  `stepBack`/`tiers` but with a different wall material and window style per tier
  (`tierLooks`).
- **Chamfered or rounded corners** on acute-angle lots (diagonal avenues): `type.cornerCut`.
- **Deep precast window grid**: a window style `precast-grid` (deep reveals, square panes, thick
  piers and spandrels) for the 1960s–80s boxes; reuse `small-punched` with a reveal until then.
- Fill rule: `streetWall` and `flush` on every office and commercial type; side setbacks 0.

## 3. DC Federal City (third) — `dc-federal`, types `dcf-*`

The monumental core and the planned districts beside it: departmental buildings in limestone
with colossal colonnades and red tile roofs, museums, 1960s–70s concrete federal offices, the
urban-renewal Southwest of modernist townhouses and slabs, and the old navy industrial yard. The
ordinary houses are true size; every big single federal building is drawn at **50–75% of true
size** (a real departmental block runs 200–300 m; here 100–200 m), so a block or two of them reads
as monumental without swallowing the map.

**Look**
- Walls: limestone ashlar (new material, weight 6) on a granite or rusticated base; white marble
  (as a light `stone` colour); precast and board-formed concrete (1960–1980); red brick on the
  townhouses and the navy-yard shops.
- Roofs: red clay tile hip and mansard on the limestone blocks (Federal Triangle style, cornice
  line about 38 m, all one height); flat behind balustrades; flat on concrete; flat or shed on the
  modernist townhouses.
- Windows: tall multi-pane sash between columns; small punched windows in rusticated bases; deep
  concrete grids; ribbon and curtain wall on the 1960s slabs.
- Trim: bronze doors and grilles, grey granite, light stone.
- Trees: American elm in double rows along lawns, Yoshino cherry round water, willow oak and
  red oak, magnolia, holly and boxwood hedges at building bases.

**Lots (m).** Federal blocks are scaled (above); housing lots true size.

| Use | estate | low | medium | high |
|---|---|---|---|---|
| residential | [40, 60] | [6, 25] | [5, 20] | [50, 60] |
| commercial | — | [12, 20] | [30, 40] | [60, 70] |
| office | — | [30, 40] | [80, 60] | [140, 80] |
| industrial | — | [20, 30] | [40, 50] | [70, 70] |

**Buildings by zone**

| Zone | Buildings |
|---|---|
| Residential estate | Official residence: a Georgian or Federal brick house, 3 storeys, portico, set far back in walled grounds with a gatehouse (1800–1930); Beaux-Arts embassy house, limestone, forecourt behind iron gates (1900–1930) |
| Residential low | Modernist townhouse in a cluster round a shared court, 2–3 storeys, brick and glass, flat roof, a walled patio (1958–1975); infill townhouse row, brick, roof decks (2000 on) |
| Residential medium | Small workers' alley-cottage row, 2 storeys, painted brick, 4.5 m fronts, flush to the walk (1850–1890); garden apartments, 3 storeys round a lawn (1935–1950) |
| Residential high | Modernist slab apartment, 8–12 storeys, concrete balconies along each floor (`balconies`), in a park with parking under (1960–1975); curving luxury apartment block on the river, 10–12 storeys, balconies (1965–1975) |
| Commercial low | Refreshment and souvenir pavilion, one storey, stone and bronze, at a lawn's edge (1930 on); food-truck pull-in by a museum (2005 on; prop) |
| Commercial medium | Beaux-Arts hotel, 10 storeys, limestone, mansard (1900–1930); museum-district restaurant in a kept market hall (1880 build) |
| Commercial high | Concrete megablock: offices round a raised plaza over a shopping concourse and a station (big single building, 50–75% scale, 1965–1975); museum shell: a generic limestone or concrete museum, wide steps (50–75% scale, 1910–1990) |
| Office low | Two-storey temporary federal building, long and plain, flat roof (1917–1965, gone after); federal annex in brick, 4 storeys (1930–1960) |
| Office medium | Beaux-Arts agency building, 6–7 storeys, limestone, rusticated base, red tile mansard, a portico on the front (1905–1940; 50–75% scale) |
| Office high | Departmental block with a colossal colonnade across the centre (floors 3–5), red tile roof, inner courts (`court` ×2), uniform 38 m cornice (1928–1940; 50–75% scale); 1960s–70s concrete federal office, 8–10 storeys, deep precast grid, raised on pilotis over a plaza (1960–1980; 50–75% scale) |
| Industrial low | Park-service maintenance yard: brick garage and sheds behind a wall (1930 on); a substation (any period) |
| Industrial medium | Brick heating plant, tall stack, coal (later gas), arched windows (1910–1950); government printing works, 6–8 storeys, brick (1900–1940) |
| Industrial high | Navy-yard shop hall, brick, a long clerestory roof, steel crane rails inside, on the riverfront (1850–1945; offices and flats from 2005); seawall and pier with a floating hulk (waterfront path) |

**Engine work**
- **Colossal colonnade** (`type.colonnade: {from: 2, to: 5, share: 0.6}`): a row of columns two to
  four storeys tall standing on a rusticated base, across the middle share of the long front, an
  entablature above and a balustrade or attic storey over it. Generalises the existing `portico`
  (which tops out at two floors and has no base). Pediment option over the centre (`pediment`).
- **Limestone ashlar** wall material `limestone`: large smooth coursed blocks with fine joints, a
  rusticated variant (deep V-joints) for bases; painted at good resolution (section 8 of the guide).
- **Inner courts**: `court` today opens a U to the street; federal blocks want closed courts
  (`courts: 1 | 2`, a hollow rectangle or figure-eight) with arched carriage passages.
- **Pilotis** (`type.pilotis`): the ground floor recessed behind a row of piers (1960s offices).
- **Scaled-size types**: a type flag `monumental` that tells lot planning the building was sized at
  50–75% (documentation only; no runtime scaling: the min/max widths are already the scaled ones).
- Lawns with elm rows and gravel walks between blocks: a park furniture recipe (`mallLawn`).

## 4. Upper Northwest (optional, later)

The inner suburbs inside the District (Cleveland Park, Chevy Chase DC, Takoma): detached
foursquares, Colonial Revivals and Tudors on 15 × 40 m lots, porch-front semis, small commercial
strips with 1930s Art Deco shops and a movie house. Most of it is covered by NYC Outer Boroughs and
Suburban Midwest types with DC palettes; plan it only if the user wants it.

## Landmarks & icons

Generic designs for landmark-designs.js, added to `everyMapLandmarks` with a migration. None is a
copy of a real monument.

- **Domed hall**: a drum ringed by columns, a ribbed dome, a lantern with a small statue or
  finial, on a colonnaded base with a pedimented portico and wide steps. A legislature, museum or
  library, 50–75% of true size (about 90 m across, 60 m to the lantern). Built through
  `B.freeLot` + `B.resolveWith` with a `dcf-*` type, so the base is a real building.
- **Temple memorial**: an open colonnade on a stepped podium round a single room with a seated
  figure; 75% scale (about 45 × 30 m).
- **Obelisk monument**: a plain stone shaft with a pyramid tip on a low round plaza with a ring
  of flagpoles; parameter for height, default 100 m (the real kind is near 170 m: scaled).
- **Circle with a statue**: a traffic circle (roundabouts.js) whose island is a small park: an
  equestrian or standing figure on a granite plinth, radial walks, benches, a low iron fence,
  optional fountain basin. True size (island 40–80 m).
- **Triangle park**: the small reservation where a diagonal avenue crosses the grid: iron fence,
  lawn, two benches, a statue or a drinking fountain. Snaps into the triangle left between
  three roads.
- **Metro entrance**: the escalator canopy (a vault of radial glass panels on curved steel ribs,
  echoing the coffered concrete vaults of the stations below), a bank of three escalators and a
  stair dropping into the pavement, and a tall dark bronze pylon with a lit band and the "M" panel.
  An earlier flat aerial canopy for 1976–2003. Ties to subway stations in levels.js: a station
  gets an entrance at each end on the nearest sidewalk.
- **Reflecting pool**: a long rectangular pool with granite coping between elm rows.
- **Street lamps**: the post-top single glass globe lamp on residential streets and the twin-globe
  on the avenues (street furniture kinds).
- **Police and fire call box**: a cast-iron box on a post at corners (prop; painted in later
  years).

Signature transport: Metro (above). Streetcars ran in the core on an underground conduit, with no
overhead wire, until 1962: a period note for the rail line renderer (no catenary inside the
pack's area before 1962).

## Better GFX notes

At the close level these need more than boxes (CLOSE_DETAIL_PLAN.md, js/close-structures.js):

- Bays and turrets: curved glass and sash in round bays, panels below each window, the slate
  fishscale on tower caps, a finial, pressed-metal cornice brackets on the bay.
- Porch fronts: columns with bases and capitals, brick piers, railings with balusters, porch
  ceiling, steps and cheek walls; the low iron fence with finials and a gate; cast-iron stoops
  with open risers.
- Colonnades: fluted shafts with entasis, capitals (Ionic or Corinthian as a stylised block with
  volutes), entablature with a frieze band, pediment with a raked cornice, rusticated base joints.
- Domes: ribs, the drum's columns and windows, the lantern and its own columns.
- Obelisk: tip, a slight taper, a door in the base.
- Metro canopy: individual glass panes, steel ribs and bolted footings, escalator steps and
  handrails, the pylon's light band.
- Statues: as many varied pieces as the antlers, enough that no core shows; horse and rider as a
  generic figure from the person kit where it can be reused.
- Limestone and pressed brick materials checked up close (section 8).

## Trees to add

- **Willow oak**: DC's signature street tree, tall, rounded, fine narrow leaves, big at maturity.
- **Red maple** (could stay `maple` with a red-autumn tint): the most common DC street tree.
- **Japanese zelkova**: vase-shaped, upright branches, the elm stand-in after Dutch elm disease.
- **American elm** in a vase form: the existing `elm` with a TREE_FORM entry (tall trunk, wide
  arching crown) for the avenue and lawn rows.
- **Yoshino cherry**: small, spreading, pink-white blossom; round water and on some streets.
- **Crape myrtle**: a small multi-stem tree with pink, red or white flowers, in front yards.
- **Red oak** (optional), **American holly** (bush/small tree, base plantings).

## Time periods

- 1790–1840: Federal rows and mansions (Georgetown, Capitol Hill), alley cottages, the navy yard.
- 1850–1870: Italianate flat-front rows, early commercial rows.
- From 1871: projecting bays, towers and porches allowed into public space; Second Empire
  mansards 1870–1890; bay-front and Romanesque rows 1875–1910; alley stables.
- 1888–1962: streetcars (conduit in the core).
- 1900–1930: apartment houses with courts; Beaux-Arts mansions; porch-front rows 1905–1930;
  1910 height act; McMillan-plan lawns from 1902.
- 1928–1940: limestone departmental blocks with colonnades and red tile roofs.
- 1930–1950: Art Deco apartment houses, garden apartments, temporary federal buildings
  (gone by 1965).
- 1954–1975: Southwest urban renewal (modernist townhouses and slabs replace alley rows), concrete
  federal offices, the concrete megablock.
- 1965–1990: precast K Street boxes. 1976 on: Metro (glass canopies from 2003).
- 1985 on: retained fronts. 2000 on: glass trophy offices, twelve-storey apartment boxes in the
  rail and riverfront districts, warehouse conversions.

A 1920s map: bay-front and porch-front rows, apartment houses, streetcars, a downtown of 1890–1930
blocks, no concrete offices, no Metro. A modern map: all of it with retained fronts and glass.

## Order

1. Trees (willow oak, zelkova, vase elm, Yoshino cherry, crape myrtle), the `iron-yard` fence and
   the `brick-paver` surface.
2. DC Rowhouse: projecting bays, turrets, porch-front rows, raised terraces, iron stoops; then the
   apartment houses (reuse `court`).
3. DC Downtown: height cap, penthouse, retained fronts, chamfered corners.
4. DC Federal City: limestone, colossal colonnade, closed courts, pilotis; the scaled big types.
5. Landmarks: Metro entrance (wired to subway stations), circle with a statue, triangle park,
   domed hall, temple memorial, obelisk, reflecting pool, lamps and call boxes.
6. Better GFX pass over all of it; tests (tests/dc-packs.mjs) and screenshots.
7. Upper Northwest only if asked.

Each step: data, engine work, save version + migration, `?v=` bump, test, screenshots, suite.

## Sources

- NCPC, Height of Buildings Act of 1910: https://www.ncpc.gov/about/authorities/hoba/
- NCPC, building heights topic and 2013 Height Master Plan study: https://www.ncpc.gov/topics/heights/
- DC Code § 6-601.05 (height limits, penthouse exception): https://code.dccouncil.gov/us/dc/council/code/sections/6-601.05
- DC Office of Planning, ZC 14-13 penthouse text amendment (1:1 setback, height): https://planning.dc.gov/sites/default/files/dc/sites/op/publication/attachments/14-13%20FINAL%20ACTION%20OP%20Report%20November%202%2C%202015.pdf
- DC Office of Planning, intent and impact of projection regulations: https://planning.dc.gov/page/intent-and-impact-projection-regulations-district-columbia
- DC Office of Planning, Projections and the Picturesque City: https://planning.dc.gov/sites/default/files/dc/sites/op/publication/attachments/3.%20Projections%20and%20the%20Picturesque%20City%20%28003%29.pdf
- DC Office of Planning, Public Space: a defining characteristic of Washington DC: https://planning.dc.gov/sites/default/files/dc/sites/op/publication/attachments/Public%20Space%20A%20Defining%20Characteristic%20of%20Washington%20DC.pdf
- DC Office of Planning, Assessment of Chapter 32 (1871 bays, 1872 code): https://planning.dc.gov/sites/default/files/dc/sites/op/publication/attachments/2.%20Assessment%20of%20Chapter%2032%20-%20FINAL%20REPORT.pdf
- DC Historic Preservation Office, Bloomingdale Historic District guidelines (bay fronts vs porch fronts): https://planning.dc.gov/sites/default/files/dc/sites/op/publication/attachments/Bloomingdale%20HD%20Guidelines.pdf
- DC Office of Planning, Capitol Hill Historic District boundary increase (alleys, lots): https://planning.dc.gov/sites/default/files/dc/sites/op/publication/attachments/DC_Capitol%20Hill%20Historic%20District%20%20Boundary%20Increase%202015.pdf
- DC Office of Planning, alley lots: https://planning.dc.gov/node/1770551
- DC Office of Zoning, Subtitle E (row lot minimum 18 ft, 1,800 sq ft): https://dcoz.dc.gov/sites/default/files/dc/sites/dcoz/publication/attachments/SubtitleE.pdf
- DC Preservation League, 101 DC Neighborhoods (styles by era): https://dcpreservation.org/wp-content/uploads/2019/06/101-DC-Neighborhoods-Sarah-Vonesh.pdf
- NPS, Georgetown Historic District: https://npgallery.nps.gov/AssetDetail/NRIS/67000025
- NPS / NRHP, Wardman Flats nomination: https://npgallery.nps.gov/GetAsset/29be0949-59f5-45c3-8df3-8ba0a72bf8ce
- DC Office of Planning, Federal Triangle National Register nomination (limestone, red tile, colonnades, cornice line): https://planning.dc.gov/sites/default/files/dc/sites/op/publication/attachments/Federal%20Triangle%20NR%20Nomnination.pdf
- NPS, federal architecture, private architects and public projects: https://home.nps.gov/articles/000/federal-architecture-private-architects-and-public-projects.htm
- DC Office of Planning, Pennsylvania Avenue National Historic Site: https://planning.dc.gov/sites/default/files/dc/sites/op/publication/attachments/PA%20AVE%20NHS%202007.pdf
- DC Office of Planning, Ivy City existing conditions (warehouses, rail): https://planning.dc.gov/sites/default/files/dc/sites/op/page_content/attachments/IvyCityExistingConditionsReport_.pdf
- DC Office of Planning, New York Avenue NE vision framework: https://planning.dc.gov/sites/default/files/dc/sites/op/page_content/attachments/New%20York%20Ave%20NE%20Vision%20Framework%2020231130%20web.pdf
- US Commission of Fine Arts, Metro canopy program: https://cfa.gov/about-cfa/design-topics/urban-design/metro-canopy-program
- WMATA, canopy and stairway installation: https://www.wmata.com/initiatives/plans-and-projects/escalator-canopy-elevator/canopy-stairway-installation.html
- USDA Forest Service, DC forest health highlights 2024 (most common street trees): https://www.fs.usda.gov/foresthealth/docs/fhh/DC_FHH_2024.pdf
- DC open data, Urban Forestry street trees: https://catalog.data.gov/dataset/urban-forestry-street-trees
- DDOT, Public Realm Design Manual (sidewalks, tree boxes, lamps): https://ddot.dc.gov/sites/default/files/dc/sites/ddot/publication/attachments/ddot_public_realm_design_manual_2011.pdf

## As built

Phase A (2026-12-15, save version 49): all three packs as data, 80 building types (`dcr-*`,
`dcd-*`, `dcf-*`), every zone filled. Rows 2-3 storeys on an English basement behind 4 m front
yards with low iron fences; most bay-front rows carry a projecting bay up the full front (the
bowfront mechanism from the Boston packs with a new `square` kind beside `angled` and `round`).
Downtown stops at the height limit by its floor ranges: offices, hotels and mixed-use blocks 11-12
floors x 3.3 m = 39.6 m, residential mid-rises 9 x 3.0 m; the retained-front office steps back 6 m
above its third floor. Federal City in the new `limestone` wall material under red clay-tile hip
and mansard roofs, its departmental blocks round a court and 90-130 m long (about 50-60% of
true). Trees `willow-oak`, `yoshino-cherry`, `crape-myrtle`. Globe lamps on posts (`biome.streetLamps:
'globe'`) in all three packs and brick sidewalks in Rowhouse and Downtown. Seven presets,
`MB.defaults.dcPacks`, migration 48. Test tests/dc-packs.mjs.

Changes from the plan: one building line per zone, so the Federal rows went to Federal City's
residential medium with the alley cottages (on the sidewalk line) and the porch-front rows stand on
the same 4 m line as the bay fronts. No height-cap engine yet: the floor ranges keep under it.

Turrets and landmarks (2026-12-15): `type.turret` (how often) carries a round or angled bay up a
floor past the cornice under a cone or pyramid (Romanesque rows 45%, mansions 80%, bay fronts 15%).
Three landmark designs every map has (`MB.defaults.dcLandmarks`, with migration 48): a **great
domed hall** (white marble, 92 m across, a pedimented portico, a rotunda section carrying the new
`great-dome` feature: a big dome on a drum ringed by columns), a **temple memorial** (the new
`colonnade` part structure: a stepped podium with round columns all round, entablature and attic,
the room inside as a section) and a 100 m **marble obelisk** (60%). Design sections can now carry
their own `features`.

Penthouses (2026-12-15, save version 63): feature `penthouse` (`odds.penthouse` on eight Downtown
boxes, rolled only for types that set it; the designer's feature list has it too). One storey of
4.2-5.4 m on a flat roof of six floors or more, set back from every edge by its own height or more,
skipped where that leaves under 40 m²; glass between thin mullions under a metal coping, or metal
panel with louvre bands. Metro entrances came with the transit work. tests/dc-penthouse.mjs.

Still to do: the colossal colonnade on federal types, closed courts, pilotis,
circles with statues, triangle parks.

Chamfered corners (2026-12-15, save version 63): `type.cornerChamfer` (3.5 m) on six flat-roofed
Downtown types. On a corner lot (buildings.js `B.cornerSide`: another street along a side of the
lot) the footprint corner nearest the crossing is cut on the diagonal (`r.chamfer`, up to a quarter
of each wall), and the cut face gets its own windows. Migration 62 gives an older map's types the
setting. Test tests/dc-chamfer.mjs.
