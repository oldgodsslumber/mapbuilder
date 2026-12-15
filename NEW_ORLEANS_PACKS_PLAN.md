# New Orleans regional packs — plan

Status: **phase A built** (2026-12-15), see As built at the end. Written to be built on today's engine,
with construction years on every type so the time periods work (TIME_PERIODS_PLAN.md) can date them
later, as the NYC packs were.

Generic to the architecture: no real buildings or businesses are named or modelled.

New Orleans sits in a bend of the Mississippi with three built landscapes close together: the old
Creole city (the French Quarter and its first faubourgs), with stuccoed townhouses and cottages
built to the sidewalk under iron galleries and courtyards behind; the miles of shotgun and Creole
cottage streets of the Marigny, Bywater, Tremé, the Irish Channel and Mid-City, raised a few feet on
piers; and the Garden District and Uptown, with raised houses and mansions set in gardens behind iron
fences under live oaks. No existing pack is close. Southern / Gulf has the trees (live oak,
magnolia, palm) and pastel clapboard but builds suburban houses with yards. Northeast Colonial
has the narrow lots and old houses but is New England. The NYC packs have street walls and
cast-iron fronts but no galleries, shutters or raised floors. What makes New Orleans read as itself
is mostly new engine work: cast-iron galleries over the sidewalk, louvered shutters and French
doors, houses raised on piers, camelbacks, and the cemeteries, streetcars and levee.

## What the engine already has

Grepped from js/defaults.js, buildings.js, view3d.js, fences.js, surfaces.js, rail.js, treegen.js.

- **Wall materials:** `stucco`, `brick`, `painted-brick`, `clapboard` (stands in for
  weatherboard), `wood-siding` (drop siding), `shingle` (Queen Anne and Craftsman shingles),
  `stone`, `concrete`, `glass`, `metal-panel`, `corrugated-metal` (wharf sheds).
- **Roofs:** `gable`, `hip`, `flat`, `parapet`, `mansard`, `cross-gable`, `pyramid`, `shed`;
  materials `slate`, `clay-tile`, `standing-seam-metal`, `asphalt-shingle`, `membrane`. The ridge of
  a four-cornered section runs along its long axis (buildings.js, `B.roofPlan`), which is right for a
  shotgun's front-to-back ridge.
- **Windows:** `double-hung-6over6`, `double-hung-2over2`, `double-hung-1over1`, `arched`,
  `storefront`, `bay`, `casement`, `curtain-wall`, `ribbon`, `industrial-grid`.
- **Type flags (from the NYC and Jackson work):** `streetWall` and `flush` (a run wall to wall at the
  sidewalk), `rowHouse`, `cornice`, `castIron` (columned cast-iron front, NYC Phase E: reuse for
  the Warehouse District and Canal Street), `foundation` (a type's own raised floor height),
  `stoneBase`, `deepEaves` (1.1 m overhang on braces), `court` (U round a court open to the
  street), `semi` and pair logic (B.pairSide: useful for double shotguns built in pairs), `grand`,
  `wings`, `bigLot` / `minLot`, `coast` / `waterfront`, `stackedPorches` (Coastal NE two- and
  three-family houses: the starting point for double galleries), `notch`, `stepBack` / `tiers`.
- **Odds:** `porch`, `chimney`, `dormers`, `cupola`, `balconies` (plank ledge on timber braces, Teton
  Village: the base for an iron balcony), `fireEscape`, `waterTower`; features `portico`,
  `ac-units`, `deco-crown`.
- **Porch kinds:** `door`, `full`, `stoop` (with iron handrails), `boardwalk`.
- **Fences:** `wrought-iron` (bars), `picket`, `brick-wall`, `privacy`, `chain-link`, hedges.
- **Surfaces:** `brick` paving, `flagstone`, `cobblestone`, `quay-concrete` (concrete wharf, raised
  1.3 m), `dock` (on piles), `boardwalk`.
- **Rail:** `light-rail` ("Light rail / streetcar", street and surface grades); embankments in
  terrain.js (rail grading).
- **Trees:** `live-oak`, `magnolia`, `palm`, plus `palmetto` and `fern` as undergrowth; the shrub mix
  for live-oak packs is already palmetto and fern.
- **Trades:** `wharf`, `gallery`, `books`, `general`, `gifts`, `icecream`, `seafood` and others.

Missing and needed: window shutters (only a garage roll-up shutter exists), full-height French
doors, iron galleries carried on posts at the kerb, cantilevered iron balconies, open brick piers
with lattice between, camelbacks, bracketed front overhangs, side galleries, enclosed rear
courtyards reached through a carriageway, corner stores with a gallery round the corner, a grassed
streetcar track in the median, cemeteries of above-ground tombs, and a levee and floodwall.

## 1. NOLA French Quarter (first)

The old Creole city and its edge: the Quarter, the lower Tremé and the Marigny's first blocks.
Rebuilt mostly after the fires of 1788 and 1794 in brick and stucco. Buildings stand on the
property line at the sidewalk (the banquette), wall to wall, with courtyards and service wings
behind. The Vieux Carré Commission reviews every exterior change, which is why the look is so
consistent: open galleries and balconies (enclosing them is not allowed), wood shutters on every
opening, a restrained palette.

**Look**
- Walls: stucco over brick, lime-washed or painted in earth and mineral colours (ochre, buff,
  cream, salmon, dusty pink, terracotta, pale yellow, sage, faded blue-grey), sometimes scored to
  look like stone blocks; soft orange-red local brick, left bare on some townhouses; wood
  weatherboard on later cottages. Weights: stucco 6, brick 3, clapboard 2.
- Roofs: steep side gables with gabled dormers on cottages; hip and side-gable on townhouses, often
  with parapet end walls; flat behind a parapet on the 1830s on blocks. Slate (grey-blue) above all,
  then flat clay tile, some standing-seam metal. Tall brick chimneys on the end walls.
- Windows and doors: full-height French doors (casement doors with 6–10 lights each leaf) on
  every floor, often with a fanlight over the ground-floor ones (an arched transom); 6-over-6 sash on
  the upper floors of later townhouses. No dominant front door on a Creole building; a carriageway
  arch on Creole townhouses.
- Shutters: on every opening. Board-and-batten (solid, vertical boards) on the ground floor and on
  pre-1840 buildings, louvered on the floors above. Hung on wrought-iron strap hinges, usually
  folded open against the wall. Colours: deep green above all (Paris and Brunswick greens), then
  black-green, oxblood, brown, grey-blue.
- Trim and iron: iron painted black, deep green or brown. Woodwork cream, white or the wall colour
  one shade darker; doors wood-grained or dark green.
- Street trees: almost none. Quarter streets are narrow and treeless, the green is in the
  courtyards and on the galleries: banana, crape myrtle, sweet olive, ferns and potted plants on the
  gallery rail, a sabal palm or a magnolia over the courtyard wall. The squares and the edges (wide
  avenues with neutral grounds) carry live oaks.

**Lots (frontage × depth, m).** Real lots from the Vieux Carré survey run 6.5–12 m (21–40 ft) of
frontage by 15–27 m (50–90 ft) deep; the median Quarter lot is about 200 m² (2,178 ft²).
- Creole cottage 9 × 24 (30 × 80 ft); two-bay cottage 6.5 × 22.
- Creole and American townhouse 8–10 × 26 (26–33 × 85 ft).
- Corner store-house 10 × 18 on the corner.
- Commercial and hotel 18–40 frontage (several lots joined), 27–40 deep.
- Estate (the courtyard mansion) 18 × 30.
- Industrial (riverfront warehouse) 30–40 × 40.

**Buildings by zone** (years are construction periods)

| Zone | Buildings |
|---|---|
| Residential estate | Courtyard townhouse mansion: 3 storeys at the sidewalk, carriageway through to a flagstone courtyard with a fountain, a 2–3 storey service wing down one side with its own gallery (1795–1850); American townhouse with a side garden behind a brick wall and iron gate (1830–1860) |
| Residential low | Creole cottage, 1½ storeys, four bays of French doors under a steep side gable with two dormers and an abat-vent overhang, built to the sidewalk (1790–1870); two-bay Creole cottage, one door and one window (1800–1860); a cottage of brick-between-posts with stucco over it (1790–1830) |
| Residential medium | Creole townhouse, 2–3 storeys, carriageway on one side, shuttered French doors, cast-iron balcony across the second floor (1795–1850); American (Greek Revival) townhouse, 3 storeys, front door with a granite surround, side hall, 6-over-6 sash above (1830–1860); double-gallery townhouse, a roofed gallery on each floor across the whole front (1840–1880) |
| Residential high | Row of attached 4-storey brick townhouses under one roofline, iron balconies on the second and third floors, shops at street level (1840–1855); a 1960s 4–5 storey apartment block in stucco with balconies, set behind a courtyard and a carriageway (1955–1975) |
| Commercial low | Creole store-house, 2 storeys, shop below with paired French doors under fanlights, living floor above behind a balcony (1795–1860); corner store-house with an iron gallery round both street fronts (1820–1880) |
| Commercial medium | Townhouse with a shop on the ground floor and a deep cast-iron gallery over the sidewalk on posts at the kerb, 3 storeys (1840–1890); bar or restaurant in a 2-storey Creole building with louvered doors open to the street (trades: bar, café, restaurant, praline and gift shops, antiques, galleries) |
| Commercial high | Grand hotel, 5–8 storeys, two tiers of iron galleries, a courtyard behind a carriage entrance (1890–1970); a 1960s motor hotel, 4–5 storeys in the Creole manner round a pool courtyard (1955–1975) |
| Office low | Converted Creole townhouse as professional offices, brass plate at the door (1795–1860, used as offices from 1950) |
| Office medium | Greek Revival bank, 2–3 storeys, granite front with columns or pilasters (1820–1860); Beaux-Arts office block, 4–6 storeys, limestone or terra cotta (1895–1925) |
| Office high | Edge-of-Quarter office building on the wide avenue, 8–14 storeys, brick and terra cotta, cornice (1900–1930); a postwar office slab, 10–15 storeys, beyond the Quarter's height limit at the edge (1955–1975) |
| Industrial low | Brick stable or carriage house on a back lane, 2 storeys, wide doors (1820–1890); a cooperage or small workshop in a shuttered 1-storey brick building (1800–1900) |
| Industrial medium | Coffee and cotton warehouse, 3–4 storeys, brick, segmental-arched openings with iron shutters, a hoist beam (1840–1900) |
| Industrial high | Riverfront warehouse, 4–6 storeys of brick on a whole block front, rail spur behind (1880–1920); open market shed, a long colonnade of cast-iron or masonry columns under a hip roof (1810–1930; build as a landmark design rather than a lot type) |

**Engine work**
- **Iron gallery over the sidewalk** (new type flag `ironGallery`, odds `ironGallery`): a roofed
  deck at each floor above the ground, the full width of the front, carried on slim cast-iron
  columns set at the kerb line about 0.3 m in from the road edge, with an iron-lace railing between
  the columns on each deck and a frieze of iron lace under the gallery roof. One deck (`single`) or
  two (`double`, the gallery reaching the third floor). Gallery depth 2.4–3.6 m (most of the
  sidewalk). Shed roof in standing-seam metal or flat, its edge a cast-iron cornice. On a corner lot
  it turns the corner and runs down the side street. Things to think through: no street trees,
  lamp posts or furniture between the columns; parked cars outside the kerb; walk mode passes under
  it; it belongs to the building in the export (a resolved `gallery: {floors, depth, kerb}`), not to
  the road. (Not named `gallery`: that is already a trade.)
- **Iron balcony** (odds `ironBalcony`): a shallow cantilevered balcony 0.9–1.2 m deep on iron
  brackets, wrought-iron railing, no roof, no posts: across the whole front at the second floor
  (and on some third floors), or one per French door. A variant of the Teton Village `balconies`
  feature with iron instead of timber.
- **Shutters** (window rule `shutters: 'louvered' | 'batten' | 'mixed'`, mixed = batten on the
  ground floor, louvered above): a leaf each side of every opening, most folded open flat against
  the wall, some closed. Coloured from a new `shutterColors` palette list on the pack. All three
  packs use them.
- **French doors** (window style `french-door`): full-height glazed double doors on every bay of a
  floor, with an optional fanlight (`fanlight` on ground floors). Doors to the gallery or balcony on
  the upper floors.
- **Carriageway and rear courtyard** (type flag `rearCourt`): a building at the sidewalk with an
  arched carriageway through one bay to a courtyard behind; a service wing 4–5 m wide down one side
  lot line to the back, 2–3 storeys, its own wooden gallery facing the court. The courtyard is
  paved in flagstone or brick, has a fountain or a well some of the time, banana, crape myrtle and
  potted plants. A sibling of the NYC `court` flag but closed to the street. Rear courtyards stay
  hidden from the street (that is the point), so the garden fills them; the carriageway shows a
  glimpse.
- **Abat-vent** (type flag `abatVent`): the front slope of a cottage's side-gable roof kicks out at a
  shallower pitch about 1 m over the sidewalk, on small iron or wood brackets. Not deepEaves (that
  runs all round on timber braces).
- **Parapet gable ends**: side walls carried up past the roof line in stepped or straight
  parapets, with the chimneys in them (a variant of the `falseFront` parapet, on the side walls).
- **Scored stucco** (new wall material `scored-stucco`, or a pattern option on stucco): stucco with
  incised lines like ashlar blocks, painted two tones some of the time.
- **Corner lots**: a way for a type to know it sits on a corner, so a corner store gets its door on
  the cut-off corner and its gallery round both fronts. Look for a corner test in B.lots first; the
  Jackson arch placement already works out corners of a park.

**Signature small details**
- Hanging ferns and potted plants on gallery rails; gas lanterns on brackets beside doors (a
  flickering-flame prop at the close level).
- Wrought-iron strap hinges and shutter dogs; iron boot scrapers by doors.
- Fanlights over ground-floor openings; iron grilles in the transoms.
- Slate sidewalks and granite kerbs; narrow one-way streets with no lane paint.
- Iron "spikes" (cheval-de-frise) on gallery columns between neighbouring properties.
- Hanging signs on iron brackets for bars and shops; painted wall signs on older brick.

## 2. NOLA Shotgun Neighbourhoods (second)

The 19th-century working and middle-class city, downriver and uptown of the Quarter: Faubourg
Marigny, Bywater, Tremé, the Irish Channel, the Seventh Ward, Mid-City. Large parts of the city
were platted in 30 × 120 ft lots, and the shotgun (one room wide, three to five rooms deep, no hall)
fits them; built 1830s–1950s, it is probably the city's most common historic house type. Raised 0.6–1
m on brick piers against damp and floods, front-gabled or hipped, a door and window (or two of
each for a double) under a deep bracketed overhang, often right at the sidewalk. Mixed in: Creole
cottages, corner stores with an apartment above and a gallery round the corner, neighbourhood
bars, churches, and the riverfront's wharves and warehouses.

**Look**
- Walls: wood weatherboard and drop siding, painted in strong colours (the Bywater and Marigny are
  known for it): butter yellow, lavender, turquoise, coral, mint, salmon, sky blue, white, with
  contrasting trim. Weights: clapboard 5, wood-siding 4, stucco 1, shingle 1 (Craftsman).
- Roofs: front gable or hip facing the street, a hipped front overhang; asphalt shingle and
  standing-seam metal (corrugated metal on humbler ones), slate on the older and better ones.
  Camelbacks have a second, side-gabled or hipped roof over the raised rear part.
- Windows: tall 2-over-2 and 4-over-4 sash with arched or bracketed heads (Italianate), floor-length
  windows on the front, a transom over the door; louvered shutters on the front openings (closed in
  summer heat), plain on the sides.
- Trim: turned and sawn wood ("gingerbread"): big carved brackets under the front overhang
  (bracketed shotgun), Eastlake spindle friezes and turned posts, quoins at the front corners, drop
  siding on the front with weatherboard on the sides. Trim white, cream or a contrasting colour.
- Street trees: crape myrtle (the commonest street tree in the city), live oak on wider streets and
  neutral grounds, bald cypress; banana and elephant ear in side yards; Chinese tallow and hackberry
  in the vacant lots and along rail lines.

**Lots (m).** Standard 9.1 × 36.6 (30 × 120 ft); single shotgun on a narrow lot 7.6 × 36.6
(25 ft); double shotgun on 9.1–10.5 × 36.6; Creole cottage 9.1–12 × 30; corner store 9 × 18 on the
corner; commercial strip 9–20 frontage; industrial along the river and the canal 30–90 frontage.
Side setbacks are tiny (0.6–1.2 m, a narrow alley down one side to the back); front setbacks 0–3 m.

**Buildings by zone**

| Zone | Buildings |
|---|---|
| Residential estate | Raised Greek Revival or Italianate center-hall house, 1½ storeys on piers 1.5–2.5 m, deep front gallery on columns, on a double lot (1840–1880); an Eastlake double-wide shotgun with a wrap-round gallery on a corner (1880–1905) |
| Residential low | Single shotgun, 1 storey, door and window, bracketed hipped overhang, raised 0.7 m (1850–1910); side-hall or side-gallery shotgun, three bays, a narrow covered porch down one side (1870–1920); Creole cottage in weatherboard, side gable, four bays (1810–1870) |
| Residential medium | Double shotgun, two doors in the middle and a window each side, one hip roof, raised (1850–1930); camelback shotgun, single or double, a second storey over the back half (1870–1915); Craftsman shotgun with tapered posts on brick piers and exposed rafter tails (1910–1940) |
| Residential high | Two-storey double-gallery double: a flat for each floor behind stacked galleries (1880–1920); a 1940s public-housing style low-rise, 2–3 storey brick blocks with iron balconies and tile hip roofs round green courts (1938–1945) |
| Commercial low | Corner store with an apartment above and an overhang or gallery round both fronts, door on the cut-off corner (1870–1930; trades: grocery, po-boy shop, laundromat); neighbourhood bar in a converted corner store or shotgun with a painted wall sign (1880 on) |
| Commercial medium | Two-storey commercial building on the main street, shop below with storefront and transom, apartment above behind an iron balcony (1880–1930); 1920s–50s brick storefront row with a parapet (1920–1955); trades: restaurant, café, hardware, record shop, barber, second-hand |
| Commercial high | Department-store block on the avenue, 3–5 storeys, terra cotta front (1900–1930); a converted cotton press or warehouse as a market hall with shops (1850–1900, converted 1990 on) |
| Office low | Converted shotgun or Creole cottage as an office or clinic (1850–1910, used as offices from 1970) |
| Office medium | Union or benevolent society hall, 2 storeys, brick or weatherboard, pilasters and a pediment (1880–1930); a brick telephone-exchange or utility office (1910–1950) |
| Office high | Converted warehouse lofts as offices, 4–5 storeys, brick (1880–1920, converted 1985 on); a mid-century medical office, 4–6 storeys (1955–1975) |
| Industrial low | Garage and auto repair in a 1-storey brick or block building with a parapet (1920 on); a small workshop or boatyard shed on the canal (1900 on) |
| Industrial medium | Brick warehouse, 2–3 storeys, segmental arches, loading doors (1870–1920); cotton or rice mill, 3–4 storeys with a water tank on the roof (1880–1930) |
| Industrial high | Riverfront wharf shed: a long low steel-framed shed parallel to the river on a concrete wharf, corrugated walls, rows of roll-up doors, rail tracks behind (1896–1960; built on the waterfront path like the Coastal NE fish pier); a big brick sugar refinery or cold store, 5–8 storeys (1880–1930; at 60–70 % of true size, it is a big single building) |

**Engine work**
- **Raised piers** (type flag `piers: [min, max]` in metres): the ground floor stands on brick piers,
  open between them or closed with a wooden lattice skirt (or a brick wall on later ones), with
  wooden or brick steps up to the door. Shotguns 0.6–1.0 m, cottages 0.4–0.8, raised center halls
  1.5–2.5 m. `foundation` already lifts the floor; this draws what is under it differently (piers
  and lattice, not solid stone). The Uptown raised-basement bungalow (a full ground floor in stucco)
  is plain `foundation`.
- **Shotgun footprint**: most of it is data (minWidth 4.5, maxWidth 5.5 for a single, 9 for a double,
  depth 15–25, side setback 0.8–1.2 with one side 2.5–3 for the alley, front setback 0–3). Check the
  ridge comes out front to back and the front gable or hip faces the street. Roof options `gable`
  (front gable) and `hip`.
- **Camelback** (type flag `camelback: [min, max]` as a share of the depth, about 0.35–0.5): the
  rear part of the house goes up a storey under its own roof (side gable or hip), its front wall a
  little behind the front roof's ridge, so from the street the low front house has a second storey
  rising behind it. A two-part massing, like `wings`; each part gets its own ridge (B.roofPlan
  already roofs wings separately).
- **Bracketed front overhang** (type flag `frontOverhang`): the front roof (a hip, usually) projects
  1–1.5 m over the porch or sidewalk on big carved brackets, with no posts; or on turned posts with
  a spindle frieze between (Eastlake, porch kind `gingerbread`). A front-only deepEaves with its
  own bracket shapes.
- **Double shotgun doors**: two doors in the middle of the front, a window to each side (or doors at
  the ends and windows in the middle); a door-layout rule on the type (`frontBays: 'double'`).
  Doubles are one building, not a pair; the pair logic (B.pairSide) is not needed, but two-tone
  paint (one half each colour) on 1 in 8 is a nice touch.
- **Side gallery** (type flag `sideGallery`): a narrow covered porch 1.2–1.5 m wide down one long
  side under the main roof's eave, with turned posts, the doors of each room opening onto it.
- **Corner store** with a gallery or overhang round both fronts and the door on the corner (the
  corner-lot work from pack 1).
- **Quoins** at the front corners (raised blocks on a corner board) as a trim detail.
- **Painted wall signs** on corner stores and bars (a flat sign painted on the brick or the side
  wall, faded), generated text from the trade, no real names.

**Signature small details**
- Lattice skirts between the piers; brick steps with a low iron or wood rail; a narrow gate to the
  side alley.
- Low iron or picket fence on the front where there is a setback; none where the house is at the
  sidewalk.
- Window AC units in side windows (the `ac-units` feature); a gas meter and a downspout per house.
- Wooden utility poles with crossarms and sagging wires down every street (they are above ground
  here); a utility pole kit if the engine lacks one.
- Uneven brick or concrete sidewalks heaved by oak roots.
- Second-line and parade props are out of scope (people, not buildings), but the corner bar and
  the corner store are what a local looks for.

## 3. NOLA Garden District & Uptown (third)

The American side of the city. The Garden District was platted in 1832 from a plantation into a grid
of large lots, a couple of houses to a block each in a big garden; most of its houses date from 1848
to 1865, and many of the big lots were split later in the century. Uptown beyond it fills in with
raised center-hall cottages, double-gallery houses, Queen Anne and Colonial Revival villas, shotguns
on the side streets, and raised-basement bungalows from the 1920s. St. Charles Avenue runs through
it with the streetcar on a grass neutral ground under live oaks; Magazine Street is its long
two-storey shopping street.

**Look**
- Walls: wood weatherboard and drop siding painted white, cream, pale grey, butter yellow, sage,
  soft pink; stucco scored as stone on the grand Greek Revival houses, painted in stone colours; brick
  on a few; shingle on Queen Anne gables and Craftsman houses.
- Roofs: hip above all on the mansions and raised cottages, side gable with dormers on center-hall
  cottages, complex hip-and-gable on Queen Anne houses with a turret; slate, then standing-seam
  metal and asphalt shingle; clay tile on 1920s Mediterranean revival houses.
- Windows: tall floor-length 6-over-6 and 2-over-2 sash opening onto the galleries; louvered shutters
  on every front window; bay windows on Italianate and Queen Anne houses.
- Galleries: deep front galleries on columns (Greek Revival square piers or round Doric and Ionic
  columns; Italianate posts with arched brackets), double galleries on the two-storey houses, some
  with cast-iron lace instead of wood; a side gallery or wrap-round on the mansions.
- Trim: white, cream or dark green; black iron fences.
- Street trees: live oak arching over the avenues and wider streets (the signature), crape myrtle,
  southern magnolia, sabal palm, banana and sweet olive in the gardens; azaleas and camellias as
  bushes under them.

**Lots (m).** Garden District mansion 30–45 × 45 (100–150 × 150 ft); smaller Garden District house
18–24 × 45 (60–80 × 150 ft); Uptown house 15–18 × 36.6 (50–60 × 120 ft); Uptown cottage and
shotgun 9.1 × 36.6 (30 × 120 ft); commercial strip 9–20 × 30; institutions (schools, churches)
45–90 frontage.

**Buildings by zone**

| Zone | Buildings |
|---|---|
| Residential estate | Greek Revival mansion, 2½ storeys, double gallery of columns across the front, side hall, hip roof, set 6–10 m back behind an iron fence in a big garden (1845–1865); Italianate villa, 2 storeys, bay windows, bracketed eaves, a side gallery, iron lace on the galleries (1855–1880); Queen Anne villa with a turret and a wrap-round gallery (1885–1905) |
| Residential low | Raised center-hall cottage, 1½ storeys on piers 1.5–2.5 m, deep front gallery under the side-gable roof, centre stair, dormers (1840–1880); Craftsman bungalow, 1½ storeys, deep porch on tapered posts over brick piers (1910–1940); raised-basement bungalow, living floor over a stucco ground floor, front stair (1920–1950) |
| Residential medium | Double-gallery house, 2 storeys, side hall, galleries across both floors on columns, 3 bays (1840–1880); Colonial Revival two-storey house with a full-width porch (1895–1925); shotgun doubles on the side streets (reuse pack 2's types at a low weight) |
| Residential high | Two-storey double-gallery double (a flat per floor, stacked galleries) (1880–1920); a converted mansion as apartments (1845–1880, divided 1940 on); a 1920s brick or stucco courtyard apartment building, 3 storeys, round a planted court (1920–1940; the NYC `court` flag) |
| Commercial low | Corner store with a gallery (pack 2's type); a cottage converted to a shop on the shopping street (1850–1910); trades: antiques, boutique, café, bakery, ice cream, snowball stand |
| Commercial medium | Two-storey shop building with an iron balcony or a gallery over the sidewalk, shop below, flat above (1880–1930); a converted double-gallery house with shops on the ground floor (1850–1890) |
| Commercial high | Grand hotel on the avenue, 6–10 storeys, brick and terra cotta, a deep front gallery at street level (1890–1930); a 1920s Mediterranean apartment-hotel, stucco, clay tile roof (1920–1935) |
| Office low | Mansion converted to offices, sign on a post in the garden (1845–1900, offices from 1960); a small 1950s modern office, 1–2 storeys, brick and glass, set back with parking (1950–1970) |
| Office medium | Brick office building on the avenue, 3–5 storeys (1900–1930); a church-hall or club building as offices |
| Office high | Mid-century office or medical tower, 8–12 storeys, on the avenue (1955–1975); a university or hospital building block, 4–8 storeys (campus types at 50–75 % of true size) |
| Industrial low | Carriage house or garage at the back of a big lot, now a workshop (1850–1930); a 1-storey brick auto garage on the shopping street (1920–1950) |
| Industrial medium | Brewery or ice house, 3–4 storeys, brick, a tall chimney (1880–1920); a laundry or bakery plant in brick (1900–1940) |
| Industrial high | Riverfront wharf shed and warehouse (pack 2's types, the river side of Uptown is port); a big brick cotton warehouse or press, a block long, 2–3 storeys (1880–1920; at 60–75 % of true size) |

**Engine work**
- **Front galleries on columns** for houses set back from the street: a deep (2.5–3.5 m) roofed
  gallery across the front, one floor or two (double gallery), on square piers, round columns or
  slim cast-iron posts, railings of turned balusters or iron lace. Shares code with `ironGallery`
  but stands on the house's own lot, not at the kerb. Porch kind `gallery` (one floor) and
  `double-gallery` (two), built from `stackedPorches` (Coastal NE) with the right proportions:
  full width, taller floors (3.6–4.2 m), heavier columns, an entablature.
- **Raised center-hall cottage**: `piers` (pack 2) at 1.5–2.5 m, plus a gallery recessed under the
  front slope of the side-gable roof (the roof sweeps down over it), a wide centre stair.
- **Turrets** for Queen Anne villas: a round or octagonal tower at one front corner with a conical
  roof (odds `turret`). Check whether anything like it exists (the deco crown and cupola do not
  fit).
- **Bay windows** on Italianate and Queen Anne houses: canted bays, one or two storeys. `bay` exists
  as a window style; check it builds a projecting bay, not just a flat window.
- **Iron fences with gates** on every estate and many low houses: `wrought-iron` exists; add a
  `cast-iron` variant with finials and taller posts (some Garden District fences have
  cornstalk-style ornament: model a generic plant-motif fence, not a copy).
- **Set-back gardens**: the yard planting for this pack is lush: azaleas, camellias, banana, a big
  live oak or magnolia, a brick or flagstone path to the stair.

**Signature small details**
- Live oaks whose limbs reach over the street and lift the sidewalks; Spanish moss is mostly
  absent in the city but resurrection fern grows on the limbs (a texture on the close-level oak).
- Mardi Gras beads hanging in the oak branches along the parade avenue (a prop toggled on a road).
- Carriage blocks (a stone step at the kerb) and iron hitching posts in front of the mansions.
- Brick sidewalks laid in herringbone; granite kerbs.
- Gas lamps by the front stairs; tall shuttered windows open onto the gallery.

## 4. NOLA CBD & Warehouse District (optional, later)

If a skyline or a downtown is wanted, as the NYC Manhattan Towers pack was. The Warehouse District
is 3–5 storey brick warehouses (1840–1910) with cast-iron storefront columns and big glass openings,
largely converted to lofts and galleries after the 1984 fair; the CBD has early 20th-century office
blocks of 10–20 storeys and 1970s–80s glass towers of 30–50 storeys. Reuses `castIron`, `cornice`,
`tiers`, `streetWall` and the Dense downtown towers; new work is small (iron balconies on loft
conversions, the gallery over the sidewalk on Canal Street-style shop blocks). A domed stadium, a
convention hall and a hospital campus belong here as big single buildings at 50–75 % of true size.
Plan it properly only if asked.

## Landmarks & icons

Generic ready-made designs in landmark-designs.js, added to `MB.defaults.everyMapLandmarks` with a
migration. None is a copy of a named real building.

- **Above-ground cemetery** (the city's most recognised sight after the Quarter). A new area kind or
  a design with parts: a walled block (a ring of **wall vaults**, "ovens": three or four tiers of
  burial niches in a thick plastered brick wall 2.5–3 m high, with marble tablets) round a grid of
  narrow paths lined with **family tombs** (whitewashed plastered brick, 2–3 m wide, 2.5–4 m deep,
  2–3.5 m tall, a gable or pediment front, a marble tablet, a cross or urn on top, an iron fence
  round some), a few larger **society tombs** (a benevolent association's: 6–10 m wide, rows of
  vaults on several faces, a pediment and a figure on top), **coping graves** (a low 0.2–0.75 m
  kerb filled with earth) and a gate with iron piers. Built true size (each tomb is small); a
  whole cemetery takes 1–3 blocks. Tomb walls weather from white to grey with dark streaks and
  ferns; tombs are a part kind (`tomb`) so the designer can lay them out, with a generator that
  fills a walled block.
- **Streetcar line in the neutral ground.** The engine has `light-rail`; what's missing is the
  New Orleans way of running it: track in a grass median (the neutral ground, 12–18 m wide) with the
  rails set in turf, concrete kerbs, live oaks along both sides of the median, span-wire poles
  between the tracks, simple stop signs and no platforms (passengers board from the median). New
  rail option `trackbed: 'grass'` and a road type `boulevard-neutral-ground` (two carriageways
  either side of a wide median that a rail line can occupy); crossings at every block where the
  carriageways turn across the track. The car: a single-truck-pair 1920s wooden-bodied streetcar,
  olive green with a dark red trim band, cream window sashes, a trolley pole on each roof end,
  14 m long (a vehicle design, generic). A red variant for the riverfront and canal lines. A
  streetcar barn (brick, long, a row of arched doors) as a lot type in industrial medium.
- **Riverfront wharf.** A long concrete wharf on piles along the river with a steel wharf shed
  (60–200 m long, 30–40 m deep, low gable or flat roof, corrugated walls, roll-up doors every 8–10 m,
  a rail spur on the land side). Built as a waterfront type on the fish-pier path (`waterfront`),
  with bollards, cleats, fenders and a moored freighter or barge as props. Big shed at 60–75 % of
  true length on small maps.
- **Levee and floodwall.** Two linear features drawn like a road or fence:
  - **River levee**: a grassed earth embankment 4–8 m high, slopes about 1:3, a crest path or road
    on top, with the riverfront wharves on the river side. Uses terrain grading (the rail
    embankment code in terrain.js) along a drawn line instead of a rail.
  - **Floodwall**: a concrete I-wall or T-wall 1–3 m above grade on top of a levee or standing alone,
    with **floodgates** where a road or rail line crosses (a steel gate panel rolled to one side on
    rails). A new fence kind `floodwall` (a wall with a thick cap and expansion joints every 9 m),
    plus a gate that the road-crossing logic places, like a level crossing.
- **Open market shed**: a long hip-roofed colonnade (cast-iron or stucco columns), open sides,
  stalls under it, 15 × 60–100 m. A Quarter riverfront landmark.
- **Public square with an iron fence**: a formal square of live oaks and paths behind a tall iron
  fence with gates, a central plinth for a generic statue or a fountain. A park preset.
- **Corner snowball stand and po-boy counter** are trades, not landmarks.

## Better GFX notes

What needs a close-level version (CLOSE_DETAIL_PLAN.md, close-structures.js):

- **Ironwork lace** above all. Gallery and balcony railings, gallery friezes, column capitals and
  brackets are lacy cast iron: at the middle level a dark panel with an alpha-cut pattern (or a
  textured strip) is enough; within the close radius it must read as metal: a repeating cast panel
  of scrolls, rosettes and vines (built as instanced pieces or a cut-out texture with a normal map),
  round fluted columns with a base and a capital, brackets with scrollwork, a handrail on top. The
  user will walk under these: it is the pack's money shot. Keep the panel count instanced.
- **Shutters**: louvers as real slats at the close level (a few dozen thin boxes per leaf, instanced),
  strap hinges and shutter dogs; batten shutters with board seams.
- **French doors and fanlights**: muntins as real bars, the fanlight's radiating bars.
- **Brick piers and lattice skirts**: lattice as a diagonal grid of thin strips (instanced), piers
  with brick coursing.
- **Gingerbread brackets** under shotgun overhangs: sawn-scroll brackets as flat cut shapes with
  thickness, spindle friezes as rows of turned spindles.
- **Tombs**: plaster cracks, exposed brick where the plaster has fallen, marble tablets with
  incised (unreadable) lettering, iron crosses and fences, ferns in the joints.
- **Streetcar**: a rounded wooden body with window bands and cream sashes, bulb headlamp, trolley
  poles, trucks with springs; poles with span wires and insulators.
- **Wharf shed**: steel frame, corrugated walls, roll-up doors, bollards and fenders at the edge.
- **Live oak**: a wide low crown on massive spreading limbs, some touching the ground, drawn as
  many varied branch pieces so no core shows (the antler lesson), with resurrection fern on the
  limbs as a texture.
- New wall material `scored-stucco` and the soft local brick need painters at good resolution
  (section 8 of the guide): stucco with lime-wash variation, spalls showing brick beneath, incised
  block lines.

## Trees to add

- **Crape myrtle**: the city's commonest street tree (29 % of street trees in the city's inventory).
  Small (5–8 m), multi-trunk vase shape, smooth mottled tan-and-grey bark, a rounded crown, pink,
  red, purple or white flower clusters in summer (colour per tree).
- **Bald cypress**: the third commonest and a native: a tall narrow cone (15–25 m), feathery soft
  needles, russet in autumn and bare in winter, a buttressed flared base; "knees" in wet ground.
- **Sabal palm** (cabbage palmetto): a rough booted trunk 6–12 m, a round head of fan leaves. The
  existing `palm` may be a generic; add the sabal as its own form.
- **Mexican fan palm**: very tall and thin (15–25 m), a small fan head, a skirt of dead fronds;
  in older plantings along avenues.
- **Banana**: a clump of soft stems 3–5 m with huge paddle leaves, often torn; in courtyards and
  side yards (a shrub-like tree, `crown` about 2).
- **Live oak form**: exists as a species; give it its real proportions in TREE_FORM (crown much
  wider than tall, low heavy limbs: `h` about 0.6, `w` about 1.6, a short thick trunk).
- **Southern magnolia**: exists; check the form (dense dark pyramid, glossy leaves).
- Bushes: **azalea** (low, mounded, pink and white flowers), **sweet olive**, **elephant ear**
  (huge leaves at ground level, shady wet corners).
- Wild in vacant lots and along rail lines: **Chinese tallow** and **hackberry** (optional).

Shrub mix for these packs (TG.shrubMix): azalea, banana, palmetto, fern.

## Time periods (TIME_PERIODS_PLAN.md)

- 1790s–1840s: Creole cottages and townhouses in the Quarter and the first faubourgs; Greek
  Revival townhouses from the 1830s; open wooden wharves on the levee; cemeteries walled with ovens.
- 1840s–1860s: cast-iron galleries added to older buildings and built on new ones (peak in the
  1850s); the Garden District's mansions; raised center halls; early shotguns.
- 1870s–1910s: shotguns of every kind, bracketed and Eastlake; camelbacks; corner stores; Queen Anne
  villas Uptown; covered steel wharf sheds from 1896.
- 1910s–1950s: bungalows and raised-basement houses; brick storefront rows; the green 1920s
  streetcars (from 1923); public-housing low-rise in brick (late 1930s); concrete floodwalls mostly
  after 1965.
- 1960s on: motor hotels in the Quarter style; office slabs and towers downtown; warehouse and
  mansion conversions from the 1980s.
A 1920s map shows the Quarter with its galleries, shotgun streets at their fullest, Uptown complete,
the streetcars new, earth levees and steel wharf sheds, and no floodwalls or towers.

## Order

1. **Shared pieces**: trees (crape myrtle, bald cypress, sabal, Mexican fan palm, banana, the live
   oak form, azalea); shutters and French doors. All three packs need them.
2. **NOLA French Quarter**: the pack data, `ironGallery`, `ironBalcony`, `rearCourt` with the
   carriageway, `abatVent`, parapet gable ends, scored stucco, corner lots.
3. **NOLA Shotgun Neighbourhoods**: `piers`, `camelback`, `frontOverhang`, double-shotgun bays,
   `sideGallery`, corner stores, wall signs, the wharf shed on the waterfront path.
4. **NOLA Garden District & Uptown**: front galleries and double galleries (porch kinds), raised
   center-hall cottages, turrets, bays, cast-iron fences, lush yard planting.
5. **Extras**: the streetcar on a grass neutral ground and its car, the cemetery generator and tomb
   parts, the levee and floodwall with floodgates, the market shed and the square.
6. **Better GFX** for all of it (ironwork first), close screenshots of a gallery from the
   sidewalk, a camelback street, a raised center hall, a cemetery path, the streetcar.
7. CBD & Warehouse District only if asked.

Each step is a save version with a migration, a `?v=` bump, a test (nola-packs.mjs,
nola-extras.mjs) and a README row, as in the guide.

## Sources

- Vieux Carré Commission, design guidelines (chapters incl. 07 windows and doors, 08 balconies,
  galleries and porches): https://nola.gov/next/vieux-carre-commission/topics/design-guidelines/
- VCC, Creole cottage handout (abat-vent, shutters, strap hinges, colour palette, ironwork colours):
  https://nola.gov/nola/media/VCC/Documents/Design%20Guidelines/Creole-cottage-handout.pdf
- VCC, Townhouse handout: https://nola.gov/nola/media/VCC/Documents/Design%20Guidelines/Townhouse-Handout.pdf
- VCC, Shotgun handout: https://nola.gov/nola/media/VCC/Documents/Design%20Guidelines/Shotgun-Handout.pdf
- VCC, Center-hall handout: https://nola.gov/nola/media/VCC/Documents/Design%20Guidelines/Centerhall-Handout.pdf
- HDLC, Building types and architectural styles (type dates: Creole cottage 1790s–1870s, townhouse
  1790s–1890s, center hall 1830s–1880s, shotgun 1830s–1950s, bungalow 1910s–1950s; style dates):
  https://nola.gov/nola/media/HDLC/Guidelines/03-Architectural-Styles.pdf
- HDLC, Porches, galleries and balconies: https://nola.gov/nola/media/HDLC/Guidelines/09-Porches-Galleries.pdf
- HDLC, Glossary (camelback etc.): https://www.nola.gov/nola/media/HDLC/Guidelines/14-Glossary.pdf
- HDLC, Commercial properties: https://www.nola.gov/nola/media/HDLC/Guidelines/11-CommercialProperties.pdf
- HDLC, Rear and camelback additions: https://nola.gov/nola/media/HDLC-Document-Library/rear-and-camelback-additions_7.pdf
- HDLC, Garden District report: https://nola.gov/nola/media/HDLC/Historic%20Districts/Garden.pdf
- HDLC, Warehouse District report: https://nola.gov/nola/media/HDLC/Historic%20Districts/Warehouse.pdf
- Preservation Resource Center, Garden District: https://prcno.org/wp-content/uploads/2016/06/GardenDistrict.pdf
- Preservation Resource Center, Central Business District: https://prcno.org/wp-content/uploads/2016/06/CentralBusinessDistrict.pdf
- Preservation Resource Center, understanding the historic cemeteries: https://prcno.org/understanding-new-orleans-historic-cemeteries/
- Historic New Orleans Collection, Vieux Carré Survey (lot dimensions): https://vcs.hnoc.org/navigating_the_survey.php
- 64 Parishes, Shotgun house (the 30 × 120 ft lot): https://64parishes.org/entry/shotgun-house
- 64 Parishes, St. Louis cemeteries: https://64parishes.org/entry/st-louis-cemetery-no-1-no-2-and-no-3
- NPS, National Register nomination, Garden District: https://npgallery.nps.gov/NRHP/GetAsset/NHLS/71000358_text
- The Cultural Landscape Foundation, Garden District: https://www.tclf.org/new-orleans-garden-district
- The Cultural Landscape Foundation, St. Charles line (grass track bed in the neutral ground):
  https://tclf.org/st-charles-line
- ASME landmark, St. Charles Avenue streetcar line: https://asme.org/about-asme/engineering-history/landmarks/101-st-charles-avenue-streetcar-line
- City of New Orleans Parks and Parkways, tree inventory (crape myrtle, live oak, bald cypress most
  common): https://nola.gov/nola/media/PPW/Total-Tree-Inventory-Summary-Report.pdf
- Parkway Partners, street tree list by planting-strip width: https://parkwaypartnersnola.org/treelist/
- R. Campanella, "A Forest of Masts" (open wharves, the 1896 covered wharf sheds):
  https://richcampanella.com/wp-content/uploads/2020/02/article_Campanella_Preservation-in-Print_2014_June_A-Forest-of-Masts.pdf
- History of the New Orleans flood protection system (floodwalls after 1965):
  https://web.mst.edu/rogersda/levees/History%20New%20Orleans%20Flood%20Control-Rogers.pdf

## As built

Phase A (2026-12-15, save version 51): the first three packs as data, 80 building types (`nfq-*`,
`nsg-*`, `ngd-*`), every zone filled; pack 4 (CBD) not built. New engine work:

- **Iron gallery** (`type.ironGallery: 'single' | 'double'`, odds `ironGallery`; resolved feature
  `iron-gallery` with `r.galleryDecks`): over the sidewalk the full width of the front, a deck at
  each floor above the ground on slim iron columns 2.7 m out, close-barred railings, a band of iron
  lace under each deck and under the metal roof. Doesn't turn corners yet.
- **Iron balcony** (odds `ironBalcony`, feature `iron-balcony`): 1 m deep across the second floor,
  sometimes the third too, on small iron brackets.
- **Shutters** (`type.shutters: 'louvered' | 'batten' | 'mixed'`, `type.shutterShare`, the pack's
  `shutterColors`; resolved `r.shutters`, `r.shutterColor`): a leaf folded open each side of every
  window; louvered leaves show slats, batten ones are plain and darker; mixed is batten on the
  ground floor.
- **Piers** (`type.piers: [min, max]`, resolved `r.piers` and `r.foundation`): brick piers at every
  corner and every 2 m or so round the walls, a lattice skirt set back between them. Shotguns
  0.6-1.0 m, raised center-hall cottages 1.5-2.4 m.
- **Camelback** (`type.camelback: [min, max]` share of the depth): the back part of the house a
  storey higher under its own roof (a massing part with `up: 1`).
- `type.roofMaterials` keeps a type to its own roof materials (clay tile on the low-rises).

Quarter: wall to wall at the sidewalk, stucco in earth colours and soft brick, slate roofs,
shutters on nearly everything (mixed), townhouses with iron balconies, shop townhouses and hotels
under double galleries, corner store-houses under single ones, gas lamps. Shotgun neighbourhoods:
single shotguns 4.6-5.6 m wide and 15-20 m deep, doubles, camelbacks and Craftsman shotguns on
piers in strong colours with louvered shutters, corner stores under a gallery, wooden poles and
wires. Garden District: Greek Revival mansions under double galleries set 9 m back, Italianate and
Queen Anne villas (bays, turrets), raised center-hall cottages high on piers, all behind iron
fences, brick sidewalks, live oaks. Trees `bald-cypress` and `banana`. Eight presets,
`MB.defaults.nolaPacks`, migration 50. Test tests/nola-packs.mjs.

Still to do: ~~the bracketed front
overhang~~ (done, below), ~~side galleries~~ (done, below), ~~quoins~~ (done, below), ~~the streetcar's grass neutral ground~~ (done, below), ~~the cemeteries~~ (done, below), ~~the levee~~ (done, below).

Later (2026-12-15): close-level iron lace, railings, columns and shutters (js/close-city.js); the
Perley Thomas streetcar under a trolley wire with sign-post stops (`biome.transit.streetcar`);
two landmarks on every map, the triple-spired cathedral (40 m) and the colonial hall (20 m)
(tests/city-landmarks.mjs).

Abat-vent (2026-12-15): feature `abat-vent`, rolled from `odds.abatVent` (not a type flag) on the
Creole townhouse, store-house, bar and townhouse offices (only when no iron balcony or gallery was
rolled) and on the two Creole cottages. A pent roof the width of the front on small brackets, about
1 m deep: at the second floor line on a townhouse, just under the eave on a cottage. The cottages
now take steps and a landing at the door, not a roofed porch (new maps). The designer offers it;
migration 62 gives an older map's types the odds. Test tests/nola-abat-vent.mjs.

French doors (2026-12-15): window style `french-door` (1.2 x 2.5 m, standing on the floor; panes
code [4, 4, 3]: a stile up the middle, a fanlight over a bar, a panel at the foot, lights between),
in the Quarter's and the shotguns' window lists and on the Creole cottages, townhouses, the
courtyard townhouse, the bar and the townhouse offices. On a house built to the sidewalk they take
the place of the shop glass a flush front otherwise gets. Close level (js/openings.js) and the Godot
template draw the same bars. Migration 62 gives an older map's types and packs the style where
they still have their old lists. Test tests/nola-french-doors.mjs.

Scored stucco (2026-12-15): wall material `scored-stucco` (smooth render lined into long staggered
blocks), in the Quarter's list and on the courtyard townhouse, Creole townhouse, store-house and
Greek Revival bank. The Godot template draws it as stucco. Migration 62 gives an older map's types
and the Quarter's list the material where they still have their old lists. Checked in
tests/nola-french-doors.mjs (with a shot).

Corner galleries (2026-12-15): `type.cornerGallery` on the gallery store-house, the shop
townhouse under a double gallery, the grand hotel and the corner store. On a corner lot (buildings.js
`B.cornerSide`: a side edge of the lot with another street running along it just outside, giving
`r.corner`) the iron gallery runs along the side street too, the front one carried round over the
corner. Migration 62 gives an older map's types the flag. Test tests/nola-corner-gallery.mjs.

Rear courtyards (2026-12-15): `type.rearCourt` (how often) on the courtyard townhouse (0.9) and
the Creole townhouse (0.35). The house stands at the sidewalk the width of the lot, 8-12 m deep; a
service wing 4-5.5 m wide runs down one side to the back of the lot, a floor lower (2-3 storeys); the
courtyard beside it is paved in flagstone or old brick (furniture.js `courtSurfaces`). Plank gates
3 m wide and up to 3.6 m tall stand in the front on the wing's side (`r.carriageway`), down to the
sidewalk with no steps; the front door moves clear of them (yard.js Y.door). Not yet: the wing's own
wooden gallery onto the court, a fountain. Migration 62 gives an older map's types the setting.
Test tests/nola-rear-court.mjs.

Parapet gable ends (2026-12-15): feature `parapet-gables`, rolled from `odds.parapetGables` on the
American townhouse (0.7), Greek Revival townhouse (0.6), Creole townhouse and cottage (0.5), two-bay
cottage, store-house and townhouse offices (0.4), on gable roofs. Each gable wall is carried up half
a metre past the slopes as a thick wall (view3d `parapetGables`), straight with a coping or (about a
third) stepped, standing out past the roof's rake; a chimney stands at each end of the ridge in it.
Only where the gables are side walls: a narrow deep house whose gable faces the street keeps its
eaves and its one chimney. The designer offers it; migration 62 gives an older map's types the odds.
Test tests/nola-parapet-gables.mjs.

Quoins (2026-12-15): feature `quoins`, rolled from `odds.quoins` on the single, double, side-hall,
camelback and Eastlake shotguns and the shotgun office (0.3-0.45). Raised blocks up both front
corners from the floor to the eave, long and short in turn, wrapping onto the side walls, in a light
shade of the trim (view3d `quoins`). The designer offers it; migration 62 gives an older map's types
the odds. Test tests/nola-shotgun-trim.mjs.

Bracketed front overhang (2026-12-15): feature `front-overhang`, rolled from `odds.frontOverhang` on
the single and double shotguns (0.6), the camelback and the shotgun office (0.5). The front roof
carried out 1.4 m at the eave the width of the front, a soffit and fascia in the trim colour, on
three or four big painted brackets (an arm, a brace, a scroll and a drop), no posts (view3d
`frontOverhang`). Under it the porch is only steps (yard.js Y.porches). The Eastlake version is a
porch on posts with a spindle frieze (below). The designer offers it; migration 62 gives older
maps' types the odds. Test tests/nola-shotgun-trim.mjs.

Side gallery (2026-12-15): type flag `sideGallery` on the side-hall shotgun. The footprint leaves a
1.4 m strip down one side (opposite the drive, if there is one) and pushes the house against it;
`r.sideGallery = {dir, w}` names the wall. view3d `sideGallery` draws a deck at floor height the
length of that wall, posts every 2.4 m on brick piers, a pent roof out from the eave with a ceiling
and fascia, a frieze rail and a baluster railing. Migration 62 copies the flag. Test
tests/nola-shotgun-trim.mjs (every gallery has its strip on the lot; a shot).

Neutral ground (2026-12-15): road type `neutral-ground` ("Boulevard with neutral ground"), two
carriageways of two lanes either side of a 14 m grass median, 2.4 m sidewalks; `type.medianTrees`
(11 m) plants a row of trees down each side of the median, 1.9 m in from its kerbs (treegen
forSeg), clear of a track down the middle. Street-running track lying down a median 6 m or wider is
drawn with its rails set in turf at the median's height (view3d `grassBed`); a rail segment's
`trackbed` ('grass' or 'paved', in the rail inspector) overrides. Migration 62 adds the road type
after the avenue. Not yet: crossings cut through the median at the cross streets.
Test tests/nola-neutral-ground.mjs.

Streetcar barn (2026-12-15, tests/nola-streetcar-barn.mjs): a lot type `nsg-streetcar-barn` in the
Shotgun pack's industrial medium (`carBarn: true`): a one-storey brick shed 7.2 m to the eaves, its
narrow end to the street, a short apron in front of it (6–10 m) and no truck drive down its side.
Across its front, a door for each track every 5.4 m, tall and dark green under a stepped round head
(feature `car-bays`, view3d). It is as long as the zone is deep: about 20 by 30 m on the pack's usual
lots, up to 70 m on a deeper zone. Migration 62 adds the type to maps that have the pack.

Eastlake spindle frieze (2026-12-15): type flag `porchFrieze` on the Eastlake double and the
side-hall shotgun. Under the front edge of each porch roof (yard.js extras roofs): a top and bottom
rail, turned spindles every 14 cm between (close and middle levels), and a sawn bracket down onto
the post at each end (view3d, with the porch roofs). Migration 62 copies the flag. Test
tests/nola-shotgun-trim.mjs.

Cemeteries (2026-12-15): a park layout, like Boston's Common (any park, `g.layout: 'cemetery'`,
"Cemetery of above-ground tombs" in its inspector; js/parks.js). From the outline: wall vaults round
the block (a fence of the new style `oven-wall`: a plastered wall 2.6 m thick and 3 m high, with
three tiers of marble tablets on its inner face, some plastered over), one gate in the middle of the
longest side between plastered piers with urns, its iron leaves swung in; inside, on crushed shell,
rows of tombs back to back facing 2.4 m aisles: family tombs (2-3 m wide, 2.2-3.5 m tall, whitewashed
to grey, a plinth darker with damp, a gable pediment to the front, a marble tablet, a cross or an
urn, an iron fence round a few), society tombs (7-9 m wide, through both rows, vault tablets on both
faces, a figure on a pedestal), coping graves (a low kerb with earth or grass and a headstone). An
avenue in from the gate and one across the middle stay clear. No trees. True size: a 120 x 85 m
block holds about 390. Not a part kind yet: the designer cannot place single tombs. Test
tests/nola-cemetery.mjs.

Levee and floodwall (2026-12-15): road type `levee` ("Levee (crest path on a grassed bank)"), a
3.6 m crest path with 1.2 m shoulders, a service road (Auto-zone skips it, no lights). Its type's
`levee: {height: 6, slope: 3}` lifts the road's profile that far over the ground all along
(terrain.js `leveeOf`), ramping down 1 in 8 where it meets a road that is not levee, and widens its
graded shoulder to height x slope, so the ground rises to the crest in grassed banks about 1 in 3.
The Style Library sets the height (3, 4.5, 6 or 8 m) or makes any road type a levee. Fence style
`floodwall`: a concrete I-wall 2.6 m high, 0.45 m thick, with a cap, drawn along a crest or on its
own. Migration 62 adds the road type after the neutral ground. Not yet: wharves on the river side.
Test tests/nola-levee.mjs.

Floodgates (2026-12-15, fences.js `Fe.floodgates`, tests/nola-floodgate.mjs): where a road or a rail
line crosses a floodwall, the wall stops for it: the roadway and a metre each side, or the track's
5 m and a metre each side, wider where it crosses at a slant (by 1/sin of the angle, at most three
times). Crossings that overlap make one opening. Each opening has a concrete jamb at both ends, a
pair of rails set across it in the wall's line, and the steel gate panel rolled clear: ribbed,
on two wheel trucks, standing on its own rails beside the wall just past the opening (view3d
rebuildFences). Nothing is stored: a wall moved or a road redrawn opens where it now crosses. The
export writes each floodwall's openings in `resolved.floodgates`.
