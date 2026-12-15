# Chicago regional packs — plan

Status: **phase A built (2026-12-15)**, see As built at the end. Meant to be built on the time periods
foundation (TIME_PERIODS_PLAN.md) when it lands, so every type below carries construction years;
until then it can go in as data on today's engine, as the NYC and Jackson packs did.

Generic to the architecture: no real buildings or businesses are named or modelled.

Chicago is a masonry city on a strict grid. It was rebuilt after the 1871 fire on 25 × 125 ft
lots, and nearly every block has an alley down the middle. Its look comes from a handful of local
types: the greystone (a limestone-fronted flat building), the brick two-flat and three-flat, the
frame workers' cottage on a raised basement, the courtyard apartment building, the store-and-flats
on a streetcar street, the brick bungalow, and the Loop's steel-frame offices with terra-cotta
cladding and three-part windows. The NYC packs come closest and still miss it:

- **No street wall in the neighbourhoods.** New York rows stand wall to wall at the sidewalk.
  Chicago flats and houses stand alone, a narrow gangway (about 1 m) between each pair, behind a
  4.5–6 m front yard and a grass parkway with the street trees.
- **Alleys, not front drives.** Garages, trash carts, utility poles and wires are all in the
  alley behind. The street front has no driveways and no overhead wires.
- **Greystones, not brownstones.** Rock-faced grey-buff Indiana limestone on the front only, with
  the sides and rear in cheap salmon-coloured "common brick". Most have a full-height front bay.
- **Wooden back porches.** Stacked open porches and stairs up the back of every two-flat and
  three-flat, facing the alley (the code wanted a second way out).
- **Bungalows.** About 80,000 one-and-a-half-storey brick bungalows in a crescent 4–7 miles out.
  There is nothing like them in any current pack.
- **The L over alleys.** levels.js already draws a steel-girder El down an avenue (the NYC case).
  Outside the Loop, Chicago's L mostly runs on its own right of way behind buildings, along
  alley lines, or on walled embankments, with a short steel viaduct over every street.
- **Loop offices.** Chicago School offices (1885–1910) are U- or O-shaped round a light court, clad
  in terra cotta, with Chicago windows. The 1920s towers are a big base with a slim setback tower
  on top, not New York's stepped wedding cake.

## What the engine already has

Grepped in js/defaults.js, view3d.js, yard.js, levels.js, rail.js, buildings.js, treegen.js,
features.js and fences.js.

- **Wall materials:** `brick` (with per-pack `brickColors`), `painted-brick`, `brick-veneer`,
  `stone`, `clapboard`, `wood-siding`, `vinyl-siding`, `stucco`, `concrete`, `glass`,
  `metal-panel`, `corrugated-metal`, `half-timber`, `brownstone`.
- **Roofs:** `flat`, `parapet`, `hip`, `gable`, `cross-gable`, `mansard`, `jerkinhead`, `pyramid`,
  `shed`; materials `asphalt-shingle`, `slate`, `clay-tile`, `membrane`, `standing-seam-metal`.
- **Windows:** `double-hung-1over1`, `double-hung-2over2`, `bay`, `arched`, `storefront`,
  `curtain-wall`, `ribbon`, `industrial-grid`, `small-punched`, `picture`, `casement`. (Check
  whether `bay` projects from the wall; greystones need a real projecting bay, below.)
- **Trees:** `maple`, `oak`, `elm`, `honey-locust`, `linden`, `ginkgo`, `pin-oak`, `london-plane`,
  `callery-pear`, `cottonwood`, `birch`, `willow`.
- **Type flags:** `foundation` (raised basement), `areaway`, `cornice`, `streetWall`, `flush`,
  `rowHouse`, `court` (U round a front court), `stepBack` and `tiers` (setbacks), `castIron`,
  `stoneBase`, `deepEaves`, `semi`, `garageUnder`, `stackedPorches` (front porches repeated per
  floor, from the Coastal NE two-family), `bigLot`, `minLot`, `grand`, `wings`, `unitWidth`,
  `trades`.
- **Odds:** `fireEscape`, `waterTower`, `balconies`, `decoCrown`, porch, chimney, dormers, cupola.
  Porch kinds `stoop`, `door`, `full`, `boardwalk`. Back porch per building (`y.backPorch`:
  stoop, deck, door).
- **Roads:** an `alley` road type (4.5 m, `service: true`: lots back onto it, Auto-zone skips it).
  Utility poles (furniture.js). Detached and attached garages (`B.garagePlan`), but the drive always
  runs to the street.
- **Rail and bridges:** subway grade `elevated`, drawn as a steel-girder El (levels.js
  `Lv.autoStyle`); simple side-platform stations (view3d); embankments and cuts; the bascule
  drawbridge with counterweight piers and a control house (BRIDGES_PLAN.md, by hand only).
- **Fences:** `chain-link`, wrought iron (NYC Outer Boroughs).
- **Defaults lists:** `MB.defaults.nycPacks`, `jacksonPacks`; zone presets; `everyMapLandmarks`.

Reusable as is: brick colours, `foundation`, `court`, `stackedPorches` (frame two-flats),
`cornice`, `tiers` (Loop towers), `castIron` (Loop loft fronts), `fireEscape` (Loop lofts only;
neighbourhood flats use back porches instead), `waterTower` (only on 1920s Loop and lakefront
buildings, much rarer than New York), chain-link and iron fences, the El, the bascule.

## 1. Chicago Flats (first)

The inner neighbourhoods rebuilt after the fire and filled in by 1930: the North, Northwest, West
and South Side districts within about 4 miles of the Loop. Greystones, brick two- and three-flats,
frame cottages, courtyard buildings, store-and-flats on the streetcar streets, corner taverns,
brick factory lofts along the rail lines and the river. Chicago's most recognisable look.

**Look**
- Walls: brick (face brick on the front: red, dark red, brown, tapestry mixes, some buff and
  yellow); greystone (new material, below) on about a third of flat buildings; clapboard and later
  asbestos, asphalt "insulbrick" and aluminium siding on frame cottages; common brick (salmon and
  cream-tan, soft, rough) on every side and rear wall of a masonry building.
- Roofs: flat behind a front parapet on almost all flats and stores, the side parapets stepping
  down toward the rear; a pressed-metal cornice on top of the front (1880–1910) or a limestone
  coping (1910–1930). Front-gable roofs on cottages and frame flats (asphalt shingle). A few
  greystone mansards and conical turrets on corners.
- Windows: tall 1-over-1 double-hung; a three-sided full-height front bay on most greystones and
  many brick flats; leaded art-glass transoms (1905–1930); round-arched Romanesque openings on
  1890s greystones; storefront glass with a transom band under store-and-flats.
- Trim: limestone sills, lintels and belt courses on brick; dark painted cornices (black, dark
  green, dark red, grey); white or cream trim on frame cottages.
- Front: concrete or limestone front stairs up to a raised first floor (`foundation` 1.0–1.4 m),
  a garden unit half down with its windows at the sidewalk; low wrought-iron or chain-link fence
  on the front lot line.
- Street trees, in the parkway: honey locust, silver maple, Norway maple (`maple`), green ash (new;
  common until the 2010s, then cut down for the emerald ash borer), American elm before about
  1965 (Dutch elm disease), linden and hackberry on newer plantings.

**Lots (frontage × depth, m).** Real Chicago platting, true size: the standard lot is
25 × 125 ft = 7.6 × 38.1 m; a block is two rows of lots back to back across a 16 ft (4.9 m) alley,
about 81 m deep, on a 66 ft (20 m) street. Maps have fewer blocks, not smaller ones.
- residential: estate 15.2 × 38 (a double lot, 50 ft); low 7.6 × 38 (cottages also on 6.1 × 38,
  20 ft); medium 7.6 × 38; high 30–45 × 38 (courtyard buildings on four to six lots)
- commercial: low 7.6 × 30; medium 15 × 30; high 30 × 38
- office: low 7.6 × 30; medium 15 × 38; high 30 × 38
- industrial: low 12 × 30; medium 30 × 45; high 60 × 80

**Buildings by zone** (years are construction periods)

| Zone | Buildings |
|---|---|
| Residential estate | Greystone single-family house, 3 storeys, rock-faced limestone, round corner turret or bay, on a boulevard (1885–1910); Queen Anne brick mansion, turret, wraparound porch (1880–1900); brick Classical Revival house with a limestone porch (1900–1920) |
| Residential low | Frame workers' cottage, 1½ storeys on a raised basement, front gable, narrow stoop, set close to the sidewalk (1871–1900); brick workers' cottage, same shape, flat front parapet hiding the gable (1880–1905); frame Victorian house, 2 storeys, front gable, porch (1880–1900) |
| Residential medium | Greystone two-flat, a flat per floor over a garden unit, full-height front bay, cornice (1890–1915); brick two-flat, face brick front, common brick sides, limestone trim, bay (1905–1930); frame two-flat with stacked front porches (`stackedPorches`), front gable (1885–1910) |
| Residential high | Greystone or brick three-flat, 3 storeys on a raised basement (1895–1930); courtyard apartment building, 3 storeys in a U round a deep landscaped court open to the street, entries off the court (1902–1929); four-plus-one, four floors of flats over open ground-floor parking off the alley, tan brick (1960–1975) |
| Commercial low | Store-and-flats, 2 storeys, shop on the ground floor, a flat above, side door to the stair (1890–1925); corner tavern with flats over, the corner cut at 45° for the door (1890–1920); one-storey taxpayer row of shops (1920–1955). Trades: tavern, grocery, bakery, butcher, barber, hardware, tailor, laundry (dated) |
| Commercial medium | Three-storey store-and-flats block on a streetcar street, an oriel or turret at the corner, pressed-metal cornice (1890–1915); brick commercial block with glazed terra-cotta trim (1915–1930) |
| Commercial high | Neighbourhood department store at a six-corners crossing of diagonal and grid streets, 4–6 storeys, white terra cotta (1905–1930); movie palace with a tall vertical sign, auditorium block behind (1915–1930, drawn at about 75% of true size) |
| Office low | Small office in a store-and-flats (insurance, real estate, ward office); converted two-flat |
| Office medium | Neighbourhood bank and office building, 4–6 storeys, limestone or terra cotta, columned base (1910–1930) |
| Office high | Neighbourhood office tower at a major intersection, 10–14 storeys, terra cotta, near an L station (1920–1930); a factory loft converted to offices (1990 on) |
| Industrial low | Brick alley garage or livery stable, 1–2 storeys (1890–1930); one-storey brick workshop or auto repair under a bow-truss roof (1910–1955) |
| Industrial medium | Brick factory loft, 4–6 storeys, heavy timber, segmental-arched windows, a loading dock on the rail side (1885–1925); brick bakery or bottling plant, 2–3 storeys with a stack (1900–1930) |
| Industrial high | Reinforced-concrete warehouse, 6–8 storeys, rail siding along it (1905–1930); one-storey sawtooth-roof plant (1910–1950). Both drawn at 50–75% of true size when the real footprint is over about 100 m |

**Engine work**
- **Alleys in every block** (also used by the other two packs): Auto-zone in a Chicago pack lays an
  alley down the middle of each block long enough for two rows of 38 m lots, rear lot lines on
  it. Utility poles and wires go in the alley; the street gets none.
- **Garages on the alley** (type.alleyGarage or a pack setting `garages: 'alley'`): a detached
  one- or two-car garage at the back of the lot, its door on the alley, no front driveway or
  curb cut. Frame or brick, flat or gable roof; bow-truss on some.
- **Gangways:** side setbacks of 0.5–0.6 m so flats stand about 1 m apart, a gate in the gangway
  at the front corner. Chicago types must **not** set `streetWall`.
- **Parkways:** a grass strip between curb and sidewalk with the street trees (check the road
  type; add it to residential streets in the packs if it isn't there).
- **Stacked rear porches** (type.backPorches: 'stacked'): an open wooden porch per floor across the
  back wall, posts and railings, a stair zigzagging down beside it to the yard; grey paint or
  bare treated wood. On two-flats, three-flats, store-and-flats and the courtyard buildings'
  rear. Rolled with odds so some have a plain rear stair only.
- **Front only face material** (type.faceFront): the street wall in the pack's material
  (greystone, face brick), the sides and rear in common brick. A corner lot gets face material on
  both street walls.
- **Full-height front bay** (feature `front-bay`): a three-sided bay about 0.9 m deep and half
  the front wide, running from the raised basement to the cornice, offset to one side of the
  door. Corner turret on corner lots (feature `turret`: round or octagonal, conical roof).
- **Stepped side parapets:** on a flat-roof flat the side walls step down toward the rear in two
  or three steps; the front parapet carries the cornice.
- **Corner cut:** a corner tavern's ground floor chamfered at 45° with the door in the cut.
- **New wall materials:** `greystone` (rock-faced Bedford limestone ashlar in coursed blocks,
  rough faces, smooth-dressed sills, lintels and belt courses; warm grey to buff, #b9b2a2,
  #c7c0ae, #a9a291); `common-brick` (salmon, cream-tan and orange mixed, soft, rough mortar
  joints; used by faceFront). Optional `insulbrick` (asphalt roll siding printed as brick,
  1930–1965, on cottages). Each painted at good resolution (guide section 8).
- **New roof type:** `bow-truss` (a shallow barrel roof over a one-storey garage or workshop,
  behind a front parapet).
- **Four-plus-one:** ground floor open on columns over parking off the alley, the flats above.
- Courtyards: reuse `court`, but deeper than wide (court about 12–18 m wide, 25–30 m deep) on a
  3-storey building, with stair-hall entries off the court.

**Signature small details**
- Raised first floor with limestone stairs; garden-unit windows at the sidewalk.
- Pressed-metal cornices with brackets and a name/date panel left blank.
- Low wrought-iron fence on the front lot line; chain-link on cottages.
- The alley: garages, wooden fences, trash carts, poles and wires, the back porches over it.
- Store-and-flats: recessed shop door, transom band, a side door to the flat, a hanging or
  painted wall sign; a corner tavern's projecting sign.
- Painted advertising on blank common-brick side walls (generic, no brand names).

## 2. Chicago Bungalow Belt (second)

The crescent 4–7 miles out, built 1910–1930 on the streetcar and L extensions, and the postwar
edge beyond it. Rows of near-identical brick bungalows with a few two-flats, commercial strips
on the arterials every half mile and mile, and one-storey industry along the belt railways. Pairs
with pack 1 at its inner edge.

**Look**
- Walls: face brick, mostly dark red, brown and tapestry mixes, some yellow and buff; limestone
  trim; common brick on sides and rear (faceFront). Postwar: tan and orange brick, aluminium
  siding on Cape Cods.
- Roofs: low hip with wide overhangs, asphalt shingle (dark brown, green, red, grey) on
  bungalows; a hipped dormer on many; hip and gable on Georgians and Cape Cods; flat on
  commercial strips.
- Windows: a front bay (octagonal or square) on bungalows, art-glass transoms and leaded sidelights
  (1915–1930); 1-over-1; picture windows and glass-block on postwar houses and plants.
- Trim: limestone sills and a limestone coping on the front; dark brown, green and cream wood
  trim; aluminium awnings (1950 on).
- Street trees: silver maple, Norway maple, honey locust, green ash, American elm before 1965;
  Callery pear and linden after 1970.

**Lots (m).** Bungalows on 7.6–11.4 × 38 (25–37.5 ft), many on 9.1 × 38 (30 ft); the same block
and alley as pack 1.
- residential: estate 23 × 45; low 9.1 × 38; medium 7.6 × 38; high 30 × 38
- commercial: low 7.6 × 30; medium 15 × 30; high 45 × 60
- office: low 12 × 30; medium 20 × 38; high 30 × 40
- industrial: low 15 × 38; medium 45 × 60; high 90 × 120 (big plants drawn at 50–75%)

**Buildings by zone**

| Zone | Buildings |
|---|---|
| Residential estate | Prairie School house, 2 storeys, low hip, very deep eaves, bands of casements, a broad terrace, on two or three lots (1900–1920); Tudor Revival brick house, steep cross gables, stone trim (1920–1935) |
| Residential low | Chicago bungalow, 1½ storeys on a raised basement, long narrow footprint with the short side to the street, front bay, low hip, hipped dormer, side entrance or front porch (1910–1930); brick Georgian, 2 storeys, flat front, hip roof, small entrance hood (1930–1950); Cape Cod or brick raised ranch (1945–1965) |
| Residential medium | Brick two-flat, Belt version: plainer, wider, a sun porch per floor at the front (1915–1930); brick duplex side by side (`semi`), hip roof (1945–1960) |
| Residential high | Courtyard apartment building, 3 storeys (1915–1929); brick three-flat with sun porches (1915–1930); postwar walk-up apartments, 3 storeys, tan brick, balconies (1950–1970) |
| Commercial low | One-storey taxpayer row on an arterial (1920–1960); corner tavern; drive-in stand with a walk-up window and parking (1950 on); gas station (1925 on, dated designs) |
| Commercial medium | Two-storey shops-and-offices block with a terra-cotta front (1920–1930); strip centre with parking in front (1960 on) |
| Commercial high | Outlying department store at a major crossing, 3–5 storeys (1925–1960); supermarket on a big lot (1950 on) |
| Office low | One-storey brick professional office, glass-block corners (1950–1970); office in a converted bungalow |
| Office medium | Outlying bank, 2–4 storeys, limestone, clock over the door (1920–1965) |
| Office high | Office building near an L terminal, 8–12 storeys (1920–1930; modern slab 1960–1975) |
| Industrial low | Auto repair and body shop under a bow-truss roof (1920–1960); a row of brick alley garages for rent |
| Industrial medium | One-storey postwar plant, brick office front, steel and glass-block behind (1945–1975); truck terminal with a long dock (1950 on) |
| Industrial high | Meatpacking plant, 4–6 storeys, brick, with stock pens and rail (1880–1960); concrete grain elevator row on a waterway (1900–1960); rail yard. All drawn at 50–75% of true size |

**Engine work**
- **Bungalow footprint:** about 7–8.5 m wide, 15–18 m deep, the narrow end to the street, set
  back about 6 m; front bay (octagonal or square, one storey); hipped dormer in the front roof
  slope; `foundation` 1.0 m; low hip with 0.6–0.7 m eaves (lighter than Jackson's `deepEaves`).
  Entrance on the side toward the gangway on about half.
- **Prairie eaves:** very low hip, 1.5 m overhang, no braces, a band course under the windows.
- **Glass block** as a window style for 1935–1965 houses and plants (small panels in a grid).
- Reuses: alleys, alley garages, gangways, parkways, faceFront, common brick, back porches (on
  two-flats only), `semi` for duplexes, bow-truss roofs.
- Commercial strips on arterials: one- and two-storey shops wall to wall (`flush`) along the
  arterial only, with a gap at each side street; alley behind.

**Signature small details**
- A bungalow's front bay with art-glass transoms; limestone coping across the front; a brick
  front stair with a limestone cap.
- Aluminium awnings and storm doors (1950 on); a concrete walk to the side door.
- Chain-link front fences; garden statues and a small front lawn.
- Every block the same depth, the same alley, a row of garages.

## 3. Chicago Loop & Lakefront (third)

The Loop and its edge: State Street's department stores, the Chicago School offices, the 1920s
towers along the river, postwar steel-and-glass slabs on plazas, the newest glass towers, River
North and West Loop warehouse lofts, Gold Coast mansions and row houses, and the lakefront
apartment towers. Replaces the generic Dense downtown for a Chicago map.

**Look**
- Walls: terra cotta (new material: glazed blocks, white, cream, buff, grey-green), limestone
  (`stone`), red and brown brick, granite bases; black steel and bronze glass (1950–1980); clear
  and blue-green glass (1985 on).
- Roofs: flat; ornamental crowns and lanterns on 1920s towers (reuse `decoCrown`); water towers
  on some 1920s lofts and hotels (rare).
- Windows: Chicago windows (new style) on 1885–1915 offices and department stores; tall
  1-over-1; curtain wall with projecting steel I-beam mullions (1950–1980); ribbon and curtain
  wall later.
- Trim: green-painted iron, bronze, cream terra cotta; black steel.
- Street trees: honey locust in planters, linden, ginkgo; American elm on the lakefront drives
  before 1965.

**Lots (m).** The Loop's own parcels are bigger than the neighbourhood grid; tower footprints
over about 60 m on a side are drawn at 60–75% of true size.
- residential: estate 7.6–15 × 38 (Gold Coast); low 6 × 30 (row houses); medium 15 × 38; high
  40 × 50
- commercial: low 8 × 30; medium 20 × 40; high 60 × 60 (a full-block store, drawn at 60–75%)
- office: low 15 × 30; medium 30 × 45; high 50 × 60
- industrial: low 15 × 30; medium 30 × 45; high 60 × 60

**Buildings by zone**

| Zone | Buildings |
|---|---|
| Residential estate | Gold Coast mansion, 3–4 storeys, Romanesque or Queen Anne, rock-faced stone or brick, turret (1880–1905); Georgian Revival brick town mansion (1900–1925) |
| Residential low | Brick row houses (`rowHouse`, `streetWall`), 2–3 storeys, bays, pressed-metal cornices: Chicago's few true rows (1875–1895); frame cottage behind a garden (1871–1890); brick townhouse rows with garages off the alley (1990 on) |
| Residential medium | Vintage six-flat or walk-up, 3–4 storeys, brick and limestone, back porches (1900–1925); concrete-frame mid-rise condo with balconies (1995 on) |
| Residential high | Lakefront co-op tower, 12–20 storeys, limestone base and top, water tower behind a parapet (1910–1930); steel-and-glass apartment slab on pilotis, black steel mullions (1950–1975); concrete balcony tower (1960–1980); glass condo tower, 30–60 storeys (1995 on) |
| Commercial low | Two-storey brick shops, River North (1880–1920); street-level shops under a parking garage (1960 on) |
| Commercial medium | Loft-store, 5–8 storeys, cast-iron or terra-cotta front (`castIron`) (1872–1900) |
| Commercial high | State Street department store, 10–14 storeys, white terra cotta, Chicago windows, a corner clock (1890–1915, full-block footprint at 60–75%); grand hotel, 20–25 storeys, a deep light court (1920–1930) |
| Office low | Brick-and-stone office block, 5–8 storeys, arched windows (1872–1890) |
| Office medium | Chicago School office, 12–18 storeys, terra cotta, Chicago windows, two-storey base, attic and cornice, U or O plan round a light court (1885–1915) |
| Office high | 1920s base-and-tower: a 15–20 storey base filling the lot, a slim tower about a quarter of the area on top, crown and lantern (1923–1934); steel-and-glass slab on a plaza, black steel and bronze glass (1955–1980); glass supertall, footprint at 60–75% (1985 on) |
| Industrial low | Parking garage, 4–8 storeys, brick front (1920–1930) or open concrete decks (1960 on); loading-dock building on an alley |
| Industrial medium | Heavy-timber brick warehouse, 6–8 storeys, loading docks and freight doors, fire escapes (1880–1915); windowless brick cold-storage block (1900–1930) |
| Industrial high | Concrete printing plant or catalogue warehouse, 8–12 storeys on rail and river (1905–1930); riverside power station with stacks (1900–1930). Both at 50–75% |

**Engine work**
- **Chicago window** (new window style): a wide fixed centre pane with a narrow double-hung sash
  each side, bays of these in a flat or slightly projecting oriel band.
- **Light court** (type.lightCourt): reuse the `court` footprint code, opening to the rear or
  closed (an O), for offices and hotels on fronts of 30 m or more.
- **Base-and-tower:** `tiers` with one big inset: the tower about half the frontage wide on a
  base of 60–70% of the floors (the 1923 rule let a tower rise above 264 ft only on a quarter of
  the lot).
- **Terra cotta** wall material: glazed blocks in a fine grid, a sheen, ornamental bands at floor
  lines.
- **Steel mullions:** projecting I-beam mullions on curtain walls, black (1950–1980).
- **Plazas:** a slab set back on a paved plaza at the street (reuse setbacks + a plaza surface).
- Reuses: `castIron`, `fireEscape`, `waterTower`, `decoCrown`, `rowHouse`, `streetWall`, `flush`,
  alleys (the Loop has them too).

**Signature small details**
- Department-store corner clocks; marquees and vertical signs on theatres (generic).
- Alleys between Loop buildings with loading docks, fire escapes, and the L above.
- The L structure over four Loop streets with stations every few blocks.
- Granite bases and bronze doors on 1920s towers; plazas with a single abstract sculpture
  (generic shapes, no copies).

## Landmarks & icons

Generic ready-made designs for landmark-designs.js and `MB.defaults.everyMapLandmarks`, with a
migration. No copies of named buildings.

**Transport**
- **The L in a neighbourhood:** elevated track on steel bents along an alley line or between rear
  lot lines, not down a street; lots keep clear of the piers only, garages and back yards under
  the track. Stations at street crossings: a small station house at street level beside the
  structure (brick or pressed metal, hipped roof, 1895–1915) with stairs up to side platforms,
  wooden platform boards, gabled corrugated-metal canopies on cast-iron columns with scroll
  brackets and pipe railings with diamond inserts. A modern station (2000 on): glass and steel
  canopy, elevator tower.
- **The Loop L:** the girder El over four streets in a rectangle, junction curves at the corners,
  a small signal tower at a junction, stations with a mezzanine walkway over the street.
- **Track elevation:** commuter and freight rail on a walled embankment (concrete retaining walls
  about 4–5 m high) with a short steel-girder viaduct over each street: riveted plate girders,
  a row of steel columns at each kerb and down the middle. Built 1895–1920.
- **Chicago-type bascule bridge:** the existing bascule, with Chicago specifics: two leaves on
  fixed trunnions meeting at mid-span, no centre pier, counterweights in pits under the land ends,
  steel truss or plate-girder leaves; a bridgehouse at each corner (a small one for a plain bridge;
  a stone Beaux-Arts bridgehouse at all four corners of a grand double-deck one, 1910–1930).
  Optional: a single-leaf railway lift bridge left standing raised (abandoned).
- **Water crib:** an intake crib 2–3 km out in the lake: a round or octagonal stone-and-steel
  pier about 30 m across with a keeper's house and a small lighthouse on top (1865–1935). True
  size (it is small).
- **Harbour and lakefront:** a stepped limestone-block revetment along the lake, a breakwater
  with a red pierhead light, a beach house (1920–1935, Classical brick or limestone).

**Landmarks**
- **Park fieldhouse:** a brick or stucco park-district fieldhouse with a hipped tile roof, a
  gymnasium wing and a terrace (1905–1930). True size.
- **Neighbourhood public school:** 3–4 storeys, red brick with limestone trim, U plan round a
  front court, a stone entrance with the school's name panel left blank (1895–1930). At 60–75%.
- **Parish church:** twin-spired brick or stone church with a rectory and school beside it, the
  tallest thing in the neighbourhood (1880–1930). At about 75%.
- **Brick ballpark:** single-deck 1910s ballpark wedged into a block, brick outer wall, steel roof
  on columns. At 50–60%.
- **Grain elevator row:** concrete silos with a headhouse and conveyor galleries on a river. At
  60–75%.
- **Boulevard system:** wide boulevards with planted medians linking the big parks (reuse the
  boulevard road type), with a park fieldhouse on each park.
- Later, optional: a double-deck riverside street (a lower level under the upper, with columns),
  if the levels engine can carry it.

## Better GFX notes

Every new structure gets a close-level version (CLOSE_DETAIL_PLAN.md, js/close-structures.js):

- **L structure and stations:** lattice or plate columns on footings with bolted base plates,
  riveted plate girders with stiffeners, cross bracing between bents, wooden ties, running
  rails and a third rail with its cover board, platform boards with the edge strip, canopy
  columns with scroll brackets, corrugated roof, diamond-pattern railings; the station house
  as a real building (`B.freeLot`) with doors, windows and a cornice.
- **Track-elevation viaducts:** retaining walls with panel joints and a coping, riveted girders,
  kerb columns, pigeons' ledges, drip lines.
- **Back porches:** posts, joists, decking, square-baluster railings, stair stringers and treads,
  landings, lattice under the lowest porch.
- **Bascule bridges:** leaf trusses, the gap at the trunnions, counterweight, the open grating
  deck, railings, bridgehouses as buildings with stone base and windows.
- **Water crib:** coursed stone, a steel ring, the keeper's house, ladders and fenders.
- **Fronts:** projecting bays with mullions, turrets with conical roofs, pressed-metal cornices
  with brackets and dentils, rock-faced greystone with real relief, limestone stairs, art-glass
  transoms, Chicago windows with their three panes.
- **Terra cotta and common brick textures** at good resolution (glaze sheen, crisp joints; soft
  salmon brick with uneven mortar).
- **Alleys:** wooden garage doors, bow-truss roofs, poles with crossarms and wires, trash carts.
- Close screenshots (`gfx-chi-*`) of each before calling it done.

## Trees to add

- **Green ash** (`green-ash`): upright oval crown, compound leaves, grey furrowed bark; very common
  on streets 1960–2015, then mostly removed.
- **Silver maple** (`silver-maple`): big, fast, wide open crown with upswept limbs, pale bark; a
  TREE_FORM of the maple crown (taller, wider, thinner).
- **Hackberry** (`hackberry`): rounded crown, warty grey bark; a native street tree planted more
  since the 1990s.
- **Kentucky coffeetree** (`kentucky-coffeetree`): sparse, coarse crown, bare in winter; new
  plantings.
- **Bur oak** (`bur-oak`): broad, gnarled, thick-limbed; parks, prairie remnants and old yards.
- Reuse: `maple` as Norway maple, `honey-locust`, `elm` (before 1965), `linden`, `ginkgo`,
  `callery-pear` (after 1970).

## Time periods (TIME_PERIODS_PLAN.md)

- 1871–1890: frame cottages outside the fire limits, brick cottages and Victorian houses inside;
  Loop rebuilt in brick and iron; Gold Coast rows and mansions.
- 1885–1915: greystones, frame and greystone two-flats, store-and-flats on streetcar streets,
  Chicago School offices, the Loop L (1897), the first track elevation; elms on every street.
- 1902–1930: courtyard buildings, brick two- and three-flats, the bungalow boom (peak 1920s),
  1920s base-and-tower offices, lakefront co-ops, Beaux-Arts bridges, neighbourhood department
  stores and movie palaces. A 1920s map has pack 1 complete, pack 2 half-built with empty lots,
  and the Loop with its 1920s towers.
- 1930–1965: Georgians, Cape Cods and raised ranches, postwar plants, aluminium awnings, glass
  block; elms die off 1955–1970.
- 1955–1980: steel-and-glass slabs and apartment towers, four-plus-ones, strip centres.
- 1985 on: glass towers, loft conversions, townhouse rows; ash removed for the borer.

## Order

1. Shared materials and trees: `greystone`, `common-brick`, `terra-cotta`, the Chicago window,
   the `bow-truss` roof; green ash, silver maple, hackberry, Kentucky coffeetree, bur oak.
2. Alley engine: alleys laid through every block in a Chicago pack, garages on the alley, poles
   in the alley, gangways, parkways. Every Chicago pack needs this.
3. Chicago Flats: faceFront, front bays and turrets, stepped parapets, stacked back porches,
   corner cut, four-plus-one.
4. Bungalow Belt: bungalow footprint, Prairie eaves, glass block; strips on arterials.
5. Loop & Lakefront: light courts, base-and-tower, steel mullions, plazas.
6. Extras: the L along alleys and its stations, the Loop L, track elevation viaducts, Chicago
   bascule and bridgehouses, water crib, lakefront revetment, fieldhouse, school, church,
   ballpark, grain elevators.
7. Better GFX for all of it, then tests (tests/chicago-packs.mjs) and screenshots.

## Sources

- City of Chicago, Chicago Landmarks, Worker's Cottage style:
  https://webapps1.chicago.gov/landmarksweb/web/styledetails.htm?styId=217
- City of Chicago, Chicago Landmarks, Chicago School style:
  https://webapps1.chicago.gov/landmarksweb/web/styledetails.htm?styId=202
- City of Chicago, Chicago Historic Resources Survey:
  https://webapps1.chicago.gov/landmarksweb/web/historicsurvey.htm
- Chicago Historic Resources Survey FAQs: https://webapps1.chicago.gov/landmarksweb/web/historicfaq.htm
- Preservation Chicago, the Chicago Historic Resources Survey:
  https://www.preservationchicago.org/resources/chicago-historic-resources-survey-chrs/
- Illinois SHPO, Chicago Courtyard Apartments Multiple Property Document:
  https://dnrhistoric.illinois.gov/content/dam/soi/en/web/dnrhistoric/documents/Chicago%20Courtyard%20Apartments%20Multiple%20Property%20Document%20Form.pdf
- Chicago Architecture Center, Two- and Three-flats:
  https://architecture.org/iframe/online-resources/buildings-of-chicago/two-and-three-flats
- Chicago Architecture Center, the Chicago bungalow:
  https://www.architecture.org/online-resources/buildings-of-chicago/chicago-bungalow
- Chicago Architecture Center, Chicago's movable bridges:
  https://www.architecture.org/online-resources/stories-of-chicago/chicagos-movable-bridges
- Chicago Architecture Center, trunnion bascule bridge:
  https://architecture.org/iframe/online-resources/architecture-encyclopedia/trunnion-bascule-bridge
- Greystone (architecture): https://wikipedia.com/wiki/Greystone_(architecture)
- WBEZ, the tale of the two-flat: https://wbez.org/curious-city/2014/08/20/the-tale-of-the-two-flat
- WBEZ, 100 years of Chicago bungalows: https://wbez.org/culture/2013/12/30/100-years-of-chicago-bungalows
- WBEZ, Chicago's wooden back porches: https://wbez.org/curious-city/2013/10/25/chicagos-flammable-fire-escapes
- WBEZ, how Chicago became the country's alley capital:
  https://www.wbez.org/stories/shadow-city-how-chicago-became-the-countrys-alley-capital/3f2b1e3d-f5f2-49c2-a3b8-8fb3fceacdc4
- City of Chicago, porch guidelines: https://www.chicago.gov/dam/city/depts/bldgs/general/EZPERMIT/PorchGuidelinesMay2011.pdf
- Encyclopedia of Chicago, zoning: https://encyclopedia.chicagohistory.org/pages/1401.html
- City of Chicago, Quincy elevated station landmark report:
  https://www.chicago.gov/content/dam/city/depts/zlup/Historic_Preservation/Publications/Quincy_Elevated_Station_Report.pdf
- Chicago-L.org, station histories: https://chicago-l.org/stations/state-lake.html
- Water cribs in Chicago: https://en.wikipedia.org/wiki/Water_cribs_in_Chicago
- Encyclopedia of Chicago, bridges: https://encyclopedia.chicagohistory.org/pages/166.html
- City of Chicago, Bureau of Forestry tree diversity guidelines (street tree species shares):
  https://Chicago.gov/content/dam/city/depts/streets/supp_info/Forestry/Forestry%202013/BOF_Tree_Diversity_Guidelines_2013.pdf
- City of Chicago, emerald ash borer:
  https://www.chicago.gov/city/en/depts/streets/provdrs/forestry/svcs/emeral_ash_borerpestofashtrees.html
- City of Chicago, tree planting list 2024:
  https://www.chicago.gov/content/dam/city/depts/streets/general/CityTreePlantingList2024.pdf
- Chicago Architecture Center, Goose Island's past and future:
  https://architecture.org/online-resources/stories-of-chicago/goose-islands-past-and-future
- City of Chicago, Armitage-Halsted District (store-and-flats, bays, pressed-metal cornices):
  https://www.chicago.gov/content/dam/city/depts/zlup/Historic_Preservation/Publications/Armitage_Halsted_District.pdf

## As built

Phase A (2026-12-15, save version 50): all three packs as data, 82 building types (`chf-*`,
`chb-*`, `chl-*`), every zone filled. Flats and cottages stand apart across 1.2 m gangways (side
setback 0.6, no street wall) behind 4.5-5 m front yards, on raised basements with stoops; most
greystone two-flats and three-flats and many brick ones carry an angled bay up the front, and the
Queen Anne and greystone houses some turrets. The bungalow belt is one-storey brick hip-roof
bungalows on 9 m lots with an angled (or square) front bay: bays now build on one-storey houses too
(buildings.js massing). Two new wall materials: `greystone` (limestone laid rock-faced, short
rough courses lit on top) and `terra-cotta` (a fine even grid of glazed cream blocks); both count
as masonry for trim. The Loop: Chicago School offices round a light court, loft-stores with
cast-iron fronts, base-and-tower skyscrapers stepped back with Art Deco crowns (32-44 floors), a
steel-and-glass slab on a plaza and a glass supertall (60-80 floors, 280 m). Trees `green-ash`,
`silver-maple`, `hackberry`, `bur-oak`. A new street lamp kind `cobra` (biome.streetLamps): a
galvanised steel pole with an arm out to a cobra head, no wires, in all three packs (the wires run
in the alleys). Eight presets, `MB.defaults.chicagoPacks`, migration 49. Test tests/chicago-packs.mjs.

Later (2026-12-15): the L's cars stand at elevated stations and run the long stretches
(`biome.transit.car: 'chicago'`, tests/transit.mjs); three landmarks on every map, the castellated
water tower (47 m), the black stepped tower (312 m with its antennas) and the columned museum
(tests/city-landmarks.mjs).

The Chicago window (2026-12-15, save version 62): window style `chicago`, a big fixed pane between
two narrow sashes (2.6 × 1.8 m, panes [1, 1, 2]): the shader paints its two mullions and the
sashes' meeting rails, the close level builds them. On the Chicago School offices, State Street
and loft stores and terra-cotta blocks (tests/chicago-window.mjs).

Garages on the alley (2026-12-15, save version 63): `type.alleyGarage` (how often) on the Flats'
and the Bungalow Belt's houses and flats. A one- or two-car garage stands at the back lot line to
one side, 3 m of yard or more between it and the house, its doors on the alley, no driveway; the
back fence stops short of its doors. (Fixed on the way: every garage read the house's front before
it was set and put its doors on the south wall; garages on lots facing any other way now face
their street.) tests/alley-garages.mjs.

Stacked back porches (2026-12-15): `type.backPorches: 'stacked'` (`backPorchShare`, default 0.8)
on the two-flats, three-flats and the Bungalow Belt's two-flats. Back porch kind `stack` (yard.js,
also in the yard's Back porch list): an open porch on every floor across the back, grey-painted
or bare treated wood, square posts the full height to a flat roof over the top one, a rail round
each level, and beside them a stair of two flights a floor, out to a landing and back.

Park fieldhouse (2026-12-15): landmark design `d-chi-fieldhouse` (true size, every map has it):
two storeys of brown brick under a hipped red tile roof, a tall gymnasium wing under its own hip.
Placed by hand on a park like any design; migration 62 gives an older map the design. Test
tests/city-landmarks.mjs.

Fieldhouse on each park (2026-12-15, js/parks.js layout `fieldhouse`, tests/chicago-fieldhouse.mjs):
a park in a Chicago pack (chi-flats, chi-bungalow, chi-loop) that was never given a layout takes
this one (`MB.parks.PACK_LAYOUTS`); Open in the park's Layout field turns it off (stored as
`layout: 'open'`), and any park can choose it. The fieldhouse design stands back from one of the
park's longest sides, its front to the park, and a stone terrace 9 m deep runs across that front,
raised 0.7 m with a balustrade, corner piers and steps down through the middle. Concrete paths run
from the steps to a small plaza and from there out to the edges, none through the building; there
is no fence, and trees keep off all of it. Like an aerial terminal, the building is worked out from
the outline and the design every time, not stored; the export writes it among the buildings with
`park` and `designId`. A park smaller than about 80 by 70 m stays open.
