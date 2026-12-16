# Tests

Browser tests for the editor. Each test starts the app's own server (`serve.mjs`), opens it in a
hidden Chrome through puppeteer-core, drives it, reads internal state (`MB.*`) and prints
`PASS` / `FAIL` lines. A test fails if any check fails or if the page logs a console error.

## Setup

You need Node 18+ and Google Chrome (or Chromium).

```
cd tests
npm install
```

If Chrome is not in its usual place, set `CHROME` to its path. The server uses port 8443; set
`MB_TEST_PORT` to change it.

## Running

```
node run.mjs                  # everything, then a summary (about 5 minutes)
node run.mjs scooter          # only files whose names start with "scooter"
node scooter-ride.mjs         # one test
QUICK=1 node scooter-stance.mjs   # 3 riders instead of 6
```

Screenshots, browser profiles and exported files go to `tests/out/`, which git ignores. Some
tests are mostly screenshots for a person to look at; their checks only cover what can be
measured.

Tests never take pointer lock: the harness stubs `requestPointerLock`, because on Windows a
hidden browser that locks the pointer traps the real mouse. Keep that stub if you change the
harness.

## What each test covers

| Test | Covers |
| --- | --- |
| `centers` | Suburban packs' commerce: runs of lots joined into grocery-anchored strip plazas (medium) and enclosed malls (high) with anchors, pads and parking fields; short runs as small strips; Northeast packs untouched; the old-map migration; 3D screenshots. |
| `gulf-shrimp-dock` | The Gulf's shrimp-boat harbour: shrimp docks only on lots down to the water, each an 8 m dock with trawlers tied up alongside, afloat and clear of the dock; trawlers drawn (wheelhouse, mast, outriggers, nets); an old map with the pack gets the type; a shot. |
| `gulf-causeway` | The Gulf's signature transport: a road across a lake over 300 m is a causeway on pile bents; ferry landings only on lots down to the water, a smaller Gulf ferry in each slip; drawn; an old map with the pack gets the type; shots of the causeway and a ferry. |
| `homes` | Suburban packs' high density housing: runs of lots joined into garden apartment complexes (courts of parking, carports, pool, clubhouse) and townhome rows on private streets (one driveway per unit); short runs as walk-ups; medium density and Northeast packs untouched; nothing overlaps or leaves its lot; the old-map migration; 3D screenshots. |
| `idle-draw` | The 3D view draws only while something changes: a few frames a second when idle (it used to draw every animation frame), every frame while the camera moves, and at once after an edit or a mouse move. |
| `road-edit-tiles` | Dragging a road corner on a big zoned grid rebuilds only the prop, fence and pole tiles near the road and the lots laid out again, not every tile in the layer, redraws only the roads it reaches, and lays out and paves only the gardens and drives it reaches; tiles, road and building meshes and garden fences built edit by edit still match a full rebuild (furniture tiles exactly, against the same tiles built with nothing kept). |
| `building-edit-cost` | Editing one building on a big zoned grid lays out only its own works yard and the ones next door again, and works out street trees only where a driveway moved; removing buildings closes the gaps, and everything still matches a cold recount. |
| `designer-floors` | Building Designer, one floor at a time: floor stepper and 3D cutaway; an outline changed on a higher floor splits the part there, hand-placed openings going with their floors; drawing the empty floor above the top adds one; Undo; the foundation height raising the floor and its door. |
| `designer-curves` | Building Designer, curved walls: Round and Bow front shapes, the bend handle, a corner added on a curve keeping the circle, the Curve field, hand-placed openings shared out to facets, curving on one floor splitting the part; facets with windows and one door in 3D. |
| `farms` | Northeast low industrial: boatyards and fisheries near water; inland, runs of lots joined into big farms (lanes, fields, crop mixes) and short runs as roadside places; the old-map migration; 3D screenshots, close-range pumpkins and potted shrubs. |
| `nyc-packs` | The three New York packs (Brownstone & Prewar, Outer Boroughs, Manhattan Towers): every zone builds only its own pack's types; brownstone rows stay four storeys or less and stand wall to wall; prewar apartment houses on double lots next to tenements; Manhattan office towers of 20 storeys and more; fire escapes on most tenements and water towers on most prewar apartment houses, none on row houses or outside the New York types; street-wall types filling their lots wall to wall; brownstones on a 1.5 m high stoop; some prewar apartment houses round a court; semi-detached pairs against each other and garage-under rows sharing an apron; the El over a shopping avenue; Outer Boroughs front fences; Art Deco towers crowned and cast-iron types with their fronts; the migrations; 3D screenshots, fire escapes, a stoop and areaway, a court, the El, semis, garage rows, Deco and setback towers and a cast-iron front close up. |
| `close-city` | Better GFX on city streets: the French Quarter's galleries give iron lace, railing and column records and shutters; NYC cast-iron fronts pilasters; gas, acorn, globe and cobra lamps and wooden poles are found along their streets; under 400k triangles at 80 m; drawn in the close group; bays on Boston three-deckers and DC rows, a DC turret; close-up shots of lace, a railing, a shutter, a pilaster, lamps, a pole, a bay, a turret and an Art Deco crown (its piers and chevrons drawn with the camera up by it). |
| `farm-grain-train` | Farm country's grain train: a long freight line in the farmland pack carries a diesel and ten covered hoppers, none on a freight line elsewhere; old maps take it; a shot. |
| `transit` | Signature transport (`biome.transit`): underground stations' sidewalk entrances in each pack's style (New York, Boston, Washington, plain), on the sidewalk and clear of street trees; Chicago L cars at an elevated station; New Orleans' Perley Thomas streetcar under a trolley wire; a PCC trolley in Classic Northeast urban and the Northwest's white light-rail car; a commuter train on a long stretch; old maps pick up the packs' transit; 3D shots. |
| `dsw-hacienda-court` | The Desert Southwest hacienda: on the pack's estate lots a good share stand as a U round a court open to the front; an old map's hacienda type takes the setting; a shot. |
| `pnw-ferry` | The Northwest's ferry terminal: only on lots that run down to the water; a 14 m car slip with four dolphins and a double-ended ferry in it, drawn; an old map with the pack gets the type; a shot. |
| `chicago-fieldhouse` | A Chicago park with no layout chosen gets the fieldhouse layout (js/parks.js): the design back from the longest side with its gymnasium, a terrace toward the park's middle, paths to a plaza and out, no fence, no tree on any of it; Open or a small park stays plain; terrace and building drawn; the export writes the layout and the fieldhouse as a building; shots over the park and up the terrace steps. |
| `park-common` | A park laid out as a town common (`layout: 'common'`, js/parks.js): iron fence with a gap at every gate, gravel paths to a plaza, bandstand, frog pond, statue, trees off the paths; a small park stays open; the layout off takes it away; a public garden (`layout: 'garden'`): a lagoon the long way, a footbridge over its waist, flower beds out of the water, a statue, trees off all of it; shots over both, at the bandstand, the statue and the bridge. |
| `pack-landmarks` | The rebuilt packs' landmark designs: a town water tower on legs (the `water-tower` structure), a fire lookout on a timber tower (`lookout`), an adobe mission, a courthouse, a grain elevator, a mill clock tower; in every new map, at their planned heights, old maps pick them up; a 3D shot of each. |
| `city-landmarks` | The city and Colonial landmark designs: all eleven in every new map, heights within each plan, old maps pick them up by migration, no console errors; a 3D shot of each. |
| `thin-zones` | Thin zones filled (New York and Jackson new types, the other cities recycled): every zone of every regional pack has two types or more, each formerly thin zone builds more than one of its own types and nothing else, every new type is built, an old map picks the new types and recycled fills up once; a street shot of each new type. |
| `chicago-window` | The Chicago window style: known with its size, Loop buildings come up with it (only Chicago types), the close level finds the windows and builds their mullions, an old map's Chicago School offices take it; close-up and street shots. |
| `alley-garages` | Chicago garages on the alley: most houses backing onto an alley have one, at the back lot line, doors facing the alley, no driveway; stacked back porches on most flats, two or three levels with their stair, clear of the garages; driveway garages on both sides of a suburban street face their own street; an old map's Chicago types take the setting; shots down the alleys. |
| `nola-abat-vent` | New Orleans' abat-vent: Creole townhouses and cottages carry it (only the types that ask, never with an iron balcony or gallery), the designer offers it, an old map's types take the odds; a townhouse shot and a cottage shot. |
| `pack-ground` | A pack's own ground (`biome.ground`): the Southwest's sand, farm country's drier grass, lawn green elsewhere; a painted region recolours the ground under it; an old map's packs take it; a desert shot. |
| `nola-corner-gallery` | New Orleans galleries round a corner: on a street grid, gallery types on corner lots get `r.corner` (across the front) and none mid-block; an old map's types take the flag; a shot of a corner. |
| `nola-parapet-gables` | New Orleans parapet gable ends: Creole cottages and townhouses with gable roofs carry their end walls up past the slopes, straight or stepped; an old map's types take the odds; a shot over the cottages. |
| `nola-cemetery` | A New Orleans cemetery (park `layout: 'cemetery'`): family tombs, society tombs and coping graves in rows; the avenue from the gate kept clear and the gate a gap in the oven-wall; no trees inside; tombs, gate and vault tablets drawn; shots over it and down an aisle. |
| `midwest-interchange` | The Midwest's diamond interchange: "Diamond interchange" on the node where a road crosses a highway lifts the road onto a bridge at level 6 and adds four ramps, two off and two on, each in its own quadrant; a shot. |
| `nola-streetcar-barn` | New Orleans' streetcar barn: comes up in the Shotgun pack's industrial medium; one-storey brick, deeper than wide, narrow end to the street, the car doors drawn three or more a barn; an old map with the pack gets the type; a shot of the fronts. |
| `nola-floodgate` | Floodgates: a floodwall opens where a street crosses (roadway plus a metre each side) and where a rail line crosses at a slant (wider); three runs clear of the openings; a wall nothing crosses stays whole; both gates drawn; the export writes the openings; a shot. |
| `nola-levee` | New Orleans' levee: the road type rides 6 m over the ground on banks graded about 1 in 3, ramps down to the street it meets, stays a service road with no lots; a floodwall along the crest; an old map gets the road type; a shot. |
| `nola-neutral-ground` | New Orleans' neutral ground: the boulevard road type has rows of oaks down its 14 m grass median clear of the track, and sidewalk trees; a streetcar down it runs with its rails in the turf while one on an avenue stays paved; a segment's own track bed overrides; an old map gets the road type after the avenue; a shot. |
| `nola-shotgun-trim` | New Orleans shotgun trim: about a third of the shotguns carry quoins up their front corners; many have a bracketed front overhang over steps, never a roofed porch under it; side-hall shotguns get a side gallery in a strip the lot leaves for it; Eastlake porches get a spindle frieze; an old map's types take the odds; shots of a corner, an overhang, a side gallery and a frieze. |
| `nola-rear-court` | New Orleans courtyard houses: the house at the sidewalk, a lower service wing down one side, an open paved court beside it, plank gates in the front on the wing's side with the door clear of them; an old map's types take the setting; shots along the street and over the court. |
| `nola-french-doors` | New Orleans' French doors and scored stucco: Creole cottages and townhouses carry them, the style is in the vocabulary, an old map's types and packs take both unless changed by hand; a cottage shot and a scored-stucco shot. |
| `dc-chamfer` | Washington's chamfered corners: on a street grid, Downtown boxes on corner lots have the corner by the crossing cut on the diagonal, none mid-block; an old map's types take the setting; a shot from the crossing. |
| `dc-penthouse` | Washington's penthouses: Downtown boxes carry them (only the types that ask, six floors and up), the designer offers the feature, an old map's types take the odds; a roof shot. |
| `jackson-extras` | The Jackson Hole extras: a gondola and an aerial tram up a painted slope, built as aerial (not leveled track), towers no more than a span apart, terminals at the ends and at a station, the cable 7 m or more over the ground, no road crossings, no graded ground, lots clear of the towers but not of the cable; the Town Square antler arch design in every new map and in an older one once opened, four placed as arches; 3D screenshots of the gondola from the village and up the slope, the tram, and the arches. |
| `jackson-packs` | The Jackson Hole packs (JACKSON_HOLE_PLAN.md), Jackson Town, Valley Ranch & Homestead and Teton Village: every zone builds only its pack's own types; the town stays three storeys or less; ranches with log houses and lean-to barns, dude ranches with guest cabins, sagebrush pasture inside buck-and-rail; Teton Village lodges and hotels with balconies, a stone base and deep eaves, and no balconies elsewhere; the Western stores have false fronts and covered boardwalks and stand wall to wall; the cabins are log; the Rocky Mountain trees and the buck-and-rail fence; Jackson Town's own street trees; the migration; 3D screenshots of the main street, the cabins, a ranch, a dude ranch, a slopeside hotel, a chalet and the fence among the new trees. |
| `kerb-sides` | Sidewalk backs, ends, junction corners and footpath edges have side faces (screenshots). |
| `pack-rename` | The regional-pack rename migrates old saved maps (run on copies). |
| `people-base` | Base body in the Person Builder: textured preview, sliders, woman, on the map, walking, export. |
| `people-sliders` | Body sliders side by side in the designer, then a real walk. |
| `people-skin` | Skin colours, pale to deep (screenshots). |
| `people-clothes` | Outfits and hair in the designer, on the map and walking. |
| `people-skirts-coats` | Skirts, dress and long coat mid-stride, running and sitting. |
| `people-gltf-export` | Textured glTF export of several people, compared with the flat export. |
| `scooter-asset` | The scooter asset loads through the app's asset loader. |
| `scooter-placed` | Placed scooters stand parked or folded, take a paint colour, export with ride settings. |
| `scooter-ride` | Riding in Walk Around: get on and off, speed, steering, kerbs, walls, fold, reset. |
| `scooter-stance` | The rider's IK: hands on the grips and feet on the deck for small to tall riders over a ride with turns. |
| `scooter-carry` | E picks up a folded scooter onto the back, it follows walking and running, E puts it down unfolded. |
| `scooter-spawn` | Test phase settings: Walk Around starts with a scooter on your back, and the boosted speed. |

## Known gaps

- Maps are flat test maps: no hills, ramps or slopes under the scooter.
- Feel is not tested: camera smoothness, mouse look and how riding feels need a person.
- The stance check is at bone level (hand and foot joints against the grips and deck), not
  mesh contact, so a hand mesh can still clip through a grip.
| boston-packs | The Boston packs: every zone of Brick Rows, Three-Deckers and Downtown & Waterfront builds the pack's own types at real heights; rows wall to wall; three-deckers with stacked porches; iron and chain-link front fences; granite; the new trees; bowfronts; three-decker bays beside the porch stack; gas and acorn lamps and brick sidewalks by pack; the statehouse, obelisk, meeting house and market hall landmarks; migrations. Shots `boston-*`. |
| dc-packs | The Washington, DC packs: every zone of DC Rowhouse, DC Downtown and DC Federal City builds the pack's own types; bay-front rows wall to wall with projecting bays (mostly square); porch-front rows; downtown under the 39.6 m height limit; limestone on the federal blocks; iron front-yard fences; globe lamps and brick sidewalks; the new trees; migration. Shots `dc-*`. |
| chicago-packs | The Chicago packs: every zone of Chicago Flats, Bungalow Belt and Loop & Lakefront builds the pack's own types; flats apart across gangways with angled bays; bungalows with front bays on one storey; greystone and terra-cotta; the Loop past 120 m; cobra-head lamps and no wires; the new trees; migration. Shots `chi-*`. |
| nola-packs | The New Orleans packs: every zone of French Quarter, Shotgun Neighbourhoods and Garden District builds the pack's own types; Quarter wall to wall under iron galleries and balconies, shuttered; shotguns narrow and deep on piers; camelbacks; raised cottages high on piers; Garden District iron fences; gas lamps in the Quarter, wires on the shotgun streets; the new trees; migration. Shots `nola-*`. |
| shared-materials | Shared materials (`MB.defaults.palettes`): every `@name` a pack uses exists and keeps its weight; Boston and Quarter buildings take their brick and shutter colours from the shared palettes; changing red brick once changes every building built in it; older maps' untouched lists move to the shared ones; the export carries them. |
| suburban-midwest | Suburban Midwest rebuilt: every zone builds the pack's own types (recycled strip pads carry a fill for it); houses 1-2 storeys, parks 2-3, campus 6, interchange tower 12, nothing past 50 m; attached garages mostly two cars wide; split-levels a floor up on one side; big boxes on their own pads beside plazas (centerShare); cobra lamps; migration retypes only this pack. Shots `smw-*`. |
| (lib-clash.mjs) | Shared clash audit, run by tokyo-packs, west-packs and every rebuilt pack: a yard tree's crown, at the width the 3D view draws it (`MB.view3d.crownRadius`), stays over its own lot and off the walls (treegen.js draws a tree smaller, down to 0.7, or leaves it out); a garden prop's centre and most of its radius stand in the lot and out of the house. |
| pacific-northwest | Pacific Northwest rebuilt (shared checks in `lib-rebuilt-pack.mjs`): own types in every zone, the plan's height caps (skinny infill 3, five-over-ones 6, mid-rise 10, < 45 m), garages, split-entries a floor up, cobra lamps, migration. Shots `pnw-*`. |
| desert-southwest | Desert Southwest rebuilt: own types in every zone, the plan's height caps (walk-ups 3, resort 4, corridor tower 14, < 58 m), garages on most houses, block walls round the tract houses' back yards (`biome.backFence`), cobra lamps, migration. Shots `dsw-*`. |
| southern-gulf | Southern / Gulf rebuilt: own types in every zone (New Orleans shotguns and corner stores recycled), the plan's height caps (corridor tower 16, < 68 m), garages on the brick ranches, houses on stilts on piers 2.4 m up, cobra lamps, migration. Shots `sgf-*`. |
| classic-ne-urban | Classic Northeast urban given its own types: every zone builds them or the Boston three-decker types it recycles; the plan's height caps (sixes 3, blocks 6, insurance towers 18, modern tower 26, < 105 m); textile mills long and narrow; migration. Shots `cnu-*`. |
| rural-farmland | Rural farmland given its own types: every zone builds them or the northeast farms it recycles; the plan's height caps (Main Street 2-3, nothing past 32 m but a grain elevator's 20+ m); low industry as farms with farmsteads; migration. Shots `rfl-*`. |
| west-packs | The West Coast, Las Vegas and Honolulu packs (ten): every zone of each has two types or more in the library and builds only the pack's own (or recycled) types; each keeps under its height cap (San Diego's beach towns under the 30 ft coastal limit, Honolulu's neighbourhoods four storeys, the downtowns rising past 60 or 120 m); San Francisco's rows carry their bays; Honolulu's plantation houses stand on posts; the palms and other new trees, the cable cars, the five landmarks; no hotel at the sidewalk stands its porte-cochere in the street; an older map gets the packs, their types and recycled fills (migration 63 -> 64). |
| pack-menus | Regional packs filed by region: every pack menu groups the packs under their US region (New England … Hawaii) in optgroups, region-wide packs first, then city by city; the regional pack brush shows a region menu and only that region's packs as chips, and picking a region takes up its first pack; the Style Library lists packs and auto-zone presets under folding region headers with the selected one's region unfolded; a pack's own `place` refiles it, a duplicate files where its source does, an unfiled pack goes under Your own packs; the road bar's auto-zone preset menu is grouped too. |
| drive-side | Driving on the left (`meta.driveSide`): direction 1 keeps to the left half, one-way parking moves to the left kerb and the lanes shift right, angle stalls lean the other way, stop lines and the stop-line tool take the left half, the turn across traffic moves to the inner lane, roundabouts run clockwise (an existing ring turns round and back again with the setting), cars are right-hand drive, the export says `left`; a map without the setting is unchanged. |
| jp-streets | The Japanese road types (roji 2 m, lane 4 m, street 6 m, arterial) zone and build like any street; the 2 m-from-centre rule on the roji; Japanese concrete poles (`biome.poles`) every 30 m on the lane and street, all wired, none on the roji, light poles on the arterial; the `jp-tall` lamp; an older map gets the road types (64 -> 65). |
| jp-materials | The Japan foundation's materials: walls `tile-cladding`, `alc-panel`, `copper-front`, `weathered-concrete` and roofs `kawara`, `ryukyu-tile` are in the vocabulary and painted on the pattern sheet with real contrast, each in its own colours; the shared Japanese palettes exist; a street built in them resolves with `irimoya` roofs and `sliding-sash` windows and draws, middle and close level. |
| tokyo-packs | Tokyo Residential Wards: every zone builds from the pack's own types under the plan's height caps; tiled mansions step back on a 6 m street (road slant plane) and stand straighter on an arterial; balconies with laundry, apato walkways, wall AC units, the skinny houses' car bays, Japanese yards (no patio sets, porches or box hedges; niwaki, azaleas and pot stands in front; laundry stands, sheds, gravel out back; a lantern, basin and stepping stones behind older houses; bikes clear of an apato's stair; no smokestack on the laundry works; traditional houses in jp walls and windows with dark trim, the wooden house type), bicycles and vending machines; the new trees, fences and kei wagon (parked where traffic keeps left); the base pack's left-hand offer; draws in 3D; an older map gets the pack (65 -> 66 -> 67). |

Review shots (not part of the suite): `node pack-review.mjs` builds a sample neighbourhood per regional pack (the West ten by default, `all`, or the packs named) and writes an aerial and a street shot of each to `out/review/`, with `out/review/index.html` to look through them.
