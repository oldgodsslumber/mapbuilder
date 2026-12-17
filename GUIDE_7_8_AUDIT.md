# Regional packs against REGION_PACK_GUIDE.md 7, 8, 8a, 8b (audit 2026-12-16)

The audit checks every regional pack (48 packs) against the guide's four detail sections:

- 7: higher-detail models
- 8: textures, each needing a painter, a relief and close tuning
- 8a: flora, each species its own
- 8b: complete objects

The audit had two parts:

- **An automated cross-reference.** A dump of the style library (each pack's tree species, wall and roof materials, garden style and front fence) was checked against the close tables in the source:
  - closeup.js `SPECIES`
  - view3d.js `BARK`, `TREE_FORM`, `GRAIN`, `SHARP` and `reliefOf`
- **A sweep of every pack-specific object.** Each object was checked for a close-level model:
  - `cityRec` keys checked against the close-props.js, close-city.js and close-structures.js drawer tables
  - box and cylinder side counts

Most of the work turns out to be **shared**: one fix in one file reaches many packs. The plan below is ordered by how many packs each fix reaches, not pack by pack.

## What the shared passes already cover (no per-pack work)

- **G1-G7 (model resolution).** Every pack gets these, because they live in the shared builders:
  - window casings
  - profile mouldings
  - smooth normals on round things
  - roof crowns, edges and caps
  - rounded curbs
- **Textures (8).** Every material has a painter. Rows without their own `reliefOf` entry get their normal map from the painter, which the sheet code is built to do.
  - `SHARP` is deliberately 0 for rubble, render, gradients and diagonals.
  - The only real gaps were stone, granite and greystone, whose courses read as upright rectangles. They are now set, at 0.7, 0.6 and 0.6.

## Flora (8a): the biggest shared gap (fixed in this pass)

**Close models.** 45 of the species planted across the packs had no close model of their own. They fell back to the generic kit tree for their crown kind, so a honey locust, a linden and an elm looked alike up close. The worst cases:

| Species | Packs |
|---|---|
| honey locust | 14 |
| maple | 13 |
| linden | 10 |
| ginkgo | 10 |
| elm | 9 |
| zelkova | 8 |
| crape myrtle | 7 |
| callery pear | 6 |
| banana | 6 |
| oak | 6 |

**Bark and crown form.** 30 species had no bark color, and 18 had no crown form.

**Flowering trees.** None of the flowering trees showed bloom close up except San Francisco's.

Fixed once, for every pack:

- **closeup.js `SPECIES`:** every planted species is now mapped to the kit tree closest to its real shape:
  - slender open trees for honey locust, ginkgo, aspen and eucalyptus
  - the dense round head for linden, callery pear and magnolia
  - broad trees for elm, zelkova, the oaks and cottonwood
  - gnarled spreads for the flowering and umbrella trees
  - conifers for the spruces, firs and pines
- **A banana model.** shrubgen.js `Gen_Banana` adds one: a clump of pseudostems with arching paddle leaves.
- **Bark colors.** `BARK` now has 45 more entries.
- **Crown forms.** `TREE_FORM` now has 11 more entries.
- **Blossom on every flowering tree.** closeup.js `blossomFor` now covers 11 species:
  - jacaranda, both cherries, saucer magnolia, crape myrtle, deigo, plumeria, dogwood, Callery pear, southern magnolia
  - San Francisco's two red-flowered trees
  
  The blossom sits on the drawn crown's own leaf vertices (`crownSkin`), so it never floats.
- **Gardens.** Packs with a regional garden style:
  - desert: Desert Southwest and Las Vegas
  - mountain: Jackson
  - japanese: Tokyo and Okinawa
  - coastal: San Francisco (new)
  
  Every other pack uses the lawn-and-beds yard, which is right for it.

**Still open (per pack):** native garden plantings in Jackson's front yards (sagebrush, rabbitbrush, lupine, boulders). Honolulu's plumeria and banyans are listed as pending in US_PACK_DETAIL_AUDIT.md.

## Complete objects and models (7 / 8b): shared class-c objects, by reach

"Class c" means the middle level builds it from boxes (or from round shapes with fewer than 8 sides), and there is no close model.

| # | Object | Where (view3d.js unless noted) | Packs it reaches |
|---|---|---|---|
| 1 | Garden furniture: chair, bench, lounger, rocker, adirondack, porch bench, big grill, shed | buildGardens `put()` boxes | every pack with yards |
| 2 | Lot props: dumpsters, pallets, picnic tables, carports, shade canopies, bales, traps and buoys | yardProp | every commercial and farm lot |
| 3 | Balconies: plank and baluster boxes | ~7114 | about 20 type families (Jackson lodges, LA, Las Vegas, San Diego, Honolulu, Desert Southwest, PNW, Chicago, DC) |
| 4 | Fire escapes: boxes and ribbons | ~7528 | NYC (3 packs), classic NE, Chicago, DC |
| 5 | Garden stones and succulents, 4-7 sided: agave, yucca, ocotillo, barrel cactus, prickly pear, stone lantern, basin, cobbles | buildGardens | Desert Southwest, Las Vegas, Tokyo, Okinawa |
| 6 | Wooden back stairs and porches | woodStairs ~10318 | Boston three-deckers, Chicago |
| 7 | Close data already recorded, but no drawer: Okinawa sidewalk `canopy`, `neon` bar sign, `adobe` vigas and canales, Chicago `cheekwall` | | Okinawa, Desert Southwest, Chicago |
| 8 | Elevated structure | bridgeRun ~1135 | Chicago L |
| 9 | Trolley wire, 6-sided | ~2892 | New Orleans, San Francisco |
| 10 | Park shelter and light tower | ~5563 / ~5681 | parks everywhere |
| 11 | Street objects not built yet: storm drains, manholes, benches, bus stops | furniture.js | every pack |

**Pack-specific class-c objects and pending items:**

- **Jackson:**
  - Log corner ends were square. Fixed: they are now round logs with a cut end.
  - Lodge balconies (shared, row 3).
  - The boardwalk.
  - Snow sheds and ski racks.
  - Native front gardens.
- **San Francisco:**
  - Stoop landing newels were square. Fixed: they are now turned.
  - Trolley wire (shared, row 9).
- **Desert Southwest:** vigas and canales (row 7), stucco chimney, misting rings.
- **Okinawa:** sidewalk canopy, neon (row 7), ishiganto walls, tombs, climbing kiln, roof rebar stubs.
- **Tokyo:** apato outside gallery and stair, shopping-street arcade roof, bike rack.
- **New Orleans:** side gallery, abat-vent, parapet gables; Gulf porch fans and rockers.
- **DC:** penthouse; iron fences, planters and bollards, bronze doors, cheek-wall steps.
- **LA:** Craftsman tapered columns (4-sided boxes); tile risers, terracotta pots, rafter tails.
- **San Diego and Honolulu:** lanais (row 3); surf racks, outdoor showers.
- **Las Vegas:** lot shade canopies (row 2); valley block walls.
- **PNW, suburban Midwest, coastal NE, northeast colonial, dense downtown, rural:** their pack lists in US_PACK_DETAIL_AUDIT.md are still unbuilt.

## Done in the first pass (2026-12-16, ?v=403)

| Item | Status |
|---|---|
| Flora for every pack | Done (above). Shots: `flora-lineup-*` (scratch), `sff-*` |
| 1. Garden furniture | Done. Round 8-sided legs; slatted seats and backs on chairs, benches and porch benches; a spindle back on rockers, a slatted back on armchairs; a pedestal foot under tables; the grill's lid crown and handle |
| 3. Balconies | Done. `deckRailing` is shared by every deck, balcony and gallery: posts every 1.8 m, a cap rail, a bottom rail, balusters 13 cm apart (slim, with no cap, for iron); a fascia board and deck board gaps on the lodge balconies |
| 4. Fire escapes | Done. Bars 12 cm apart along the front and down the ends, a bottom rail, a grating floor on an angle frame, wall braces, stairs as channel stringers with open treads and a handrail |
| 5. Garden plants and stones | Yucca trunk now 10-sided; basin 14-sided with a round bamboo spout. The stone lantern stays hexagonal: that is the real lantern's shape |
| 7. Recorded close data with no drawer | Reviewed. Neon tubes are now round glass on supports. The vigas are already 8-sided logs. The canopy slab and the cheek walls are truly box-shaped, so they are complete as drawn |
| 6. Back stairs | Reviewed. Already complete: posts, balusters 12 cm apart, a railed landing |
| 9. Trolley wire | Reviewed. It is a 1 cm wire, so 6 sides is right |
| 10. Park shelter | Done. Knee braces, a ridge cap, fascia boards, rafter ends, slatted benches |
| 11. Street objects | Done:<br>• Sidewalk benches on shopping streets (furniture.js `bench`, close model close-props.js `bench`)<br>• Storm drain inlets in the gutter at each block end, with the throat in the kerb<br>• Manhole covers down the lanes (furniture.js `roadFixturesOn`, view3d `roadFixtureGeo`)<br>Bus stops are still open |
| Jackson | Done:<br>• Round log corner ends<br>• Front-yard sagebrush now draws as the sagebrush model close up (`sage` on the garden bush, closeup.js `bushItem`) |
| San Francisco | Done:<br>• Coastal front gardens<br>• Turned stoop landing newels<br>• Its own street trees in bloom |

## Done in the second pass (2026-12-16, ?v=403)

| Item | Status |
|---|---|
| Gutters (every pack) | Done. A gutter along every eave of a pitched-roof building (not industrial). Downspouts are drawn after the windows (`spoutsDown`): at the far end of each run, or the near end when a window, door or shutter is in the way. A long run (over 11 m) gets one at each end. Each has an outlet, an elbow back to the wall and a kick-out, or it ends on a porch roof |
| Deep-eave knee braces (every deepEaves type) | Rebuilt after review. The old brackets went up gable ends across the upper windows and poked through the roof. Now `kneeBraces` puts them only on level eave runs, under the soffit (an outrigger and a diagonal), drawn after the windows and slid off any opening |
| Low front stoops | Fixed after review: a solid block to the ground (it was a slab on a dark skirt that seemed to lean over the steps). Near a wall end the landing narrows so the flight stays under the door, down the middle |
| Drive hoop, porch fans | Fixed after review: the hoop's board now hangs out in front of the pole, square to the drive and facing the garage. Fan blades are sized to clear the porch posts, the wall and the next fan |
| Facade audit (all packs) | Built. `tests/lib-clash.mjs facadeAudit`, part of every `clashAudit`. It rebuilds each building out of sight (view3d `V3.facadeOf`) and fails on three things: `windowCut` (a window cut off by its eave), `partOnOpening` (a wall part across a window or door) and `partThroughRoof` (a wall part, or a downspout's run, passing through a roof face). Its first run found 971 cut windows in ten packs and 1,198 roof crossings; both are now 0 across about 10,000 buildings. A test switch that raised every brace into the roof was caught (2,500+). Fixes that came out of it: soffits are drawn after the windows (`soffitsDown`: flat, raised, or sloped to clear the heads); downspouts land on a lower roof (a wing's or a porch's) or stay off it; braces keep an overhang's width from each corner. The building and its sections share one list of roof faces |
| Eave depth | Fixed after review. Deep eaves are now 0.8 m with 0.45 m at the gable ends; Prairie houses and the Hawaiian, Okinawan and temple hips keep 1.1 m (`DEEP_HIP_RE`) |
| Yard posts and bollards | Done. Yard `pole` boxes draw as tapered logs; bollards are turned with a domed cap |
| Jackson | Done. Raised boardwalk: a timber sill, planks with gaps, a fascia, log posts with knee braces |
| New Orleans | Done:<br>• Coping on the parapet gables<br>• Side galleries: a board deck and turned posts<br>• Standing seams on the abat-vents<br>• Ceiling fans under Gulf porches (`GULF_PORCH`) |
| Tokyo | Done. Outside galleries: an edge channel, a non-slip deck, channel stringers, treads with nosings |
| Okinawa | Done:<br>• Climbing kiln: vaulted chambers with gabled tile roofs on posts, set on the ground, and a chimney with a corbel cap<br>• Ishigantō: a footing stone and carved glyphs<br>• Tomb doors: round arches with surrounds |
| DC | Done. Security fronts on agencies, museums and federal blocks (`SECURE_FRONT`): a bollard line that opens at the walk, and a flagpole with a flag |
| LA | Done. Spanish front steps: tile risers and terracotta pots at the foot. Craftsman rafter tails under the eaves |
| San Diego, Honolulu | Done. Beach houses (`BEACH_HOUSE`): a surfboard rack and an outdoor shower with a duckboard on the back wall, or a side wall when the back is taken |
| Las Vegas | Done. Capped pilasters along block walls |
| Suburban Midwest | Done. A basketball hoop by the drive on half the houses |
| Coastal New England | Done. Window boxes; banded buoys on the shingle walls of cottages, capes, lobster pounds and fish houses |

## Done in the third pass (2026-12-17, `tests/pack-items-2.mjs`)

Each item was checked from four seeded views (straight on, oblique, raking, close) against the defect list, and every pack it touches passes the facade audit.

| Item | Status |
|---|---|
| Suburban Midwest, rural | Done. Storm doors on three in four front doors (openings.js `stormDoor`): a full-view aluminium frame hung on the casing in white, almond, black or bronze, its glass left clear, with a kick panel, push bar and lever handle. A quarter of the Midwest's kerbside mailboxes ride a lamp post: a fluted base, a round post and a coach lantern (postbox style `lamp`) |
| Jackson | Done. Snow hoods (`doorHoods`) over the house doors that no porch covers: a small gable of the house's roofing on two log knee braces, skipped where it would reach a window, rise into a roof face or sit under a balcony. They are recorded as facade parts. Ski racks on the village's shopping walks (`skirack`): timber A-frames with pairs of skis leaned on the ridge rail |
| New England (coastal, colonial) | Done. A white wooden fingerpost at three in five village crossroads (`finger`): a granite foot, a ball finial, and one pointed board per street naming a made-up town and its miles, lettered on both faces. Northeast Colonial now has gas lamps and brick walks (migration 92) |
| Honolulu | Done. Two to four pairs of rubber slippers on the landing outside each house's front door (`slippers`). The plantation cottages stand on concrete post-and-pier blocks instead of New Orleans brick. The lattice skirt was already built |
| Pacific Northwest | Done. North-facing shingle and shake slopes carry patchy moss (roofCtx `moss`): `slopeFace` cuts each row into cells about 1.4 m across and `mossy` tints them cell by cell, heavier toward the eave, some cells bare. Bike racks on the shopping walks. The espresso stand already existed (`pnw-espresso-stand`) |
| Dense downtown | Done. Steel cobra-head poles (migration 92) and bike racks. Bus stops already stand on wide shopping streets. Bike racks are also on in SF, Chicago, Boston and DC (`BIKE_RE`) |
| Rural farmland | Done. A flashing yellow beacon on a span wire between two wooden poles over the main crossroads (a collector crossed with stop signs). Town water towers carry a made-up town name painted round the tank, both ways |
| Already built | Lobster traps by the sheds, shutter dogs, rockers, Okinawa rebar stubs, the Tokyo arcade roof, Craftsman tapered columns |
| Planters | Done. Precast troughs of clipped shrubs with flowers at the ends (dense downtown), round cast-stone bowls (DC downtown) and taller granite security boxes (DC federal) on the kerb half of walks 2.4 m and wider (`planter`) |
| DC federal | Done. The Beaux-Arts agencies, departmental blocks and museums (type `entrance: 'bronze'`) stand on a 1.2 m base. Their front doors are tall bronze pairs (2.4 x 3.4 m where the wall has room) in a limestone surround with a hood on consoles (`federalEntrance`), up a granite flight between cheek walls. DC rowhouse iron fences, bollards and flagpoles already existed |
| Rural farmland, Jackson valley | Done. The grain elevator type is a real elevator now (`grainElevator`): a 6 m drive-through base, a row of round concrete bins and a corrugated headhouse on top, with the town's name and COOP painted down the end bins (`elevatorLetters`). Feed fronts (`feedFront`) at the co-op feed mill, the valley's feed and tack and its gas and feed: pallets of sacks in crossed courses and a platform scale, kept clear of the yard's dumpster and trailers |
| Desert | Done. A copper misting line under the shop canopies in the Desert Southwest and Las Vegas (`misting`), with brass nozzles every 0.6 m and a pump box on the corner pilaster |
| Rails (every pack, Japan first) | Done. The middle-level track was low-res and now matches the close level. Each rail is swept from a 12-point section (foot, web, head) with a bright running top and rusty sides. Japanese lines have concrete sleeper blocks; US lines have timber ties in varied tones. The stone ballast bed is mottled per vertex, with shoulders, and is grey in Japan. Ballast now runs over bridges and into passing loops. Street track stays flush with a groove. Checked on the rural Japan local line (walkway, loop, snowshed), Tokyo double track and crossings, Chicago's L and New Orleans street track |
| Still open | None from this pass |

## Work order

Shared first, by reach. Each step makes every pack it touches meet the guide for that object.

1. **Flora:** done in this pass (above).
2. **Garden furniture (row 1):** round legs, turned spindles and slatted seats where they belong. Done here, so every yard in every pack gains.
3. **Balconies (row 3) and fire escapes (row 4):** done here, so 20+ type families gain.
4. **Low-sided garden plants and stones (row 5).**
5. **Recorded-but-undrawn close objects (row 7).**
6. **Lot props (row 2).**
7. **Back stairs (row 6), trolley wire (row 9), shelters (row 10).**
8. **Street objects (row 11).**
9. **Then pack-specific items,** in the order the cities were built.
