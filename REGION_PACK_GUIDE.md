# Building a regional pack — guidebook

Read this before planning or building any new regional pack. It collects what the Coastal New
England, New York and Jackson Hole packs taught: the research to do, how much detail a pack needs,
the small things that make a place read as itself, and the engine, test and Better GFX work that got
asked for later because it wasn't done the first time. Do it all up front.

Words: say "regional pack" to the user, never "biome". The data keys are still `biome*`
(`styleLibrary.biomes`, `biome:` on types and presets).

## 1. The order of work

1. **Research** (section 2). Write the findings into a plan file, `<REGION>_PACK_PLAN.md`, in the
   format of section 3.
2. **Show the plan** to the user before building: the zone table, the lot sizes, the engine work,
   the order. Changes are cheap here and expensive later.
3. **Build in phases**, one pack or one block of zones per phase. Each phase is: data, engine work,
   migration, test, screenshots, suite, push.
4. **Extras last but not forgotten**: the landmarks, the transport, the signature props. A place's
   icons (antler arches, the tram, a water tower, a fish pier) are what the user checks first.
5. **Better GFX pass** for everything new (section 7). Not optional: the user will look at it up close.

## 2. Research

What to find, for each pack:

- **Distinct built landscapes.** A region is usually two or three looks a few miles apart (Jackson:
  Western town square, ski village, ranch valley; New York: brownstone rows, outer boroughs,
  towers). Each becomes its own pack, paired at their edges.
- **Why it looks that way.** Zoning and design rules (Jackson's town code keeps buildings low and
  requires covered boardwalks), climate (steep metal roofs to shed snow, stone bases), materials to
  hand, building eras. The rule behind a look tells you which flags to set.
- **The palette:** wall materials and colours, roof forms, roof materials and colours, window
  styles, trim colours. Real colour ranges, weighted by how common they are.
- **Street trees and wild trees** by species, with what they look like (lodgepole: tall bare pole,
  short narrow crown; aspen: white bark, in clumps). Check which exist in the tree library; plan the
  missing ones.
- **Heights, checked, every time.** The real height limits (a height act, zoning caps, a design
  code) and the typical storeys for each pack and zone, with sources: Jackson's low town, DC's
  130 ft / 90 ft caps, Chicago's 2-3 storey flats against the Loop's towers. Write them into the plan
  as a table, set every type's `floors` x `floorHeight` inside them, and make the pack's test check
  them: the tallest building per zone at or under the cap, and the common storeys in range. A pack
  that came out too low (Jackson, before its fix) or too high is caught here, not by the user.
- **Lot sizes** from the real platting (feet → metres), used at true size (section 5: real-size
  buildings, fewer of them).
- **Every building type, by zone** (section 4), with construction years for time periods.
- **The icons:** landmarks, transport, signature props, the one thing a local would say is missing.
- **Fences, surfaces, street furniture** (buck-and-rail, boardwalks, picket fences, areaways).
- **Sources:** list them at the end of the plan with URLs. Prefer government planning pages, NPS
  and state historic surveys, design guidelines. Name no real businesses; model no real buildings.
  Generic to the architecture.

## 3. Plan format

Copy the shape of JACKSON_HOLE_PLAN.md and NYC_PACKS_PLAN.md:

- One paragraph: what the region is and why no existing pack covers it.
- **What the engine already has**: materials, roofs, trees, features, flags you can reuse. Grep
  defaults.js and view3d.js; don't assume.
- Per pack: **Look** (walls, roofs, windows, trim, street trees), **Lots**, **Buildings by zone**
  (a table covering every zone), **Engine work** (new flags, features, props, materials).
- **Trees to add**, **Time periods** (which buildings exist when), **Order**, **Sources**.
- After building, an **As built** section per step: save version, new flags and what they do,
  anything that differs from the plan and why (dude ranches went in as farms because they needed the
  farm layout).

## 4. Level of detail: cover every zone

A pack has to fill all 13 zones, with at least two or three types per zone so a street doesn't
repeat:

| Use | Densities |
|---|---|
| residential | estate, low, medium, high |
| commercial | low, medium, high |
| office | low, medium, high |
| industrial | low, medium, high |

For each type set, in `T()`: fills (with the pack's fill helper, e.g. `JHT('residential/low:4')`),
floors and `tallShare`, `floorHeight`, setbacks, min/max width and depth, roof types, window styles,
wall materials, `yardTrees`, porch kinds, odds (porch, chimney, dormers, cupola, balconies,
fireEscape, waterTower), and the flags that make it read right (`streetWall`, `flush`, `falseFront`,
`stoneBase`, `deepEaves`, `cornice`, `foundation`, `areaway`, `court`, `grand`, `wings`,
`bigLot`/`minLot`, `waterfront`). Businesses get trades with sign colours and shop interiors.

**Heights:** give every pack a real range of heights, from its lowest buildings to its tallest, and
check the tallest building per zone in the test's zone printout. Even a "low" place has a tall end:
Jackson's town rules keep downtown low, but it still has four- and five-storey hotels, workforce
apartment blocks and office blocks, and its ski village has hotels of 6–8 storeys. The first Jackson
build topped out at 2–3 storeys almost everywhere and had to be raised.

Also every pack needs:
- the pack entry itself: lots, wall/roof/window/trim palettes, `treeSpecies`, all as `W()` lists;
- an auto-zone preset (`{id, name, biome, use, density}`) per signature zone, named so the user can
  find it ("Jackson Town · commercial · low (Western storefronts)");
- membership in the region's defaults list (`MB.defaults.jacksonPacks` and the like);
- big types gated by `minLot` so they only land on big lots and stay uncommon (only big ones: an
  ordinary business's `minLot` must fit the pack's own commercial lots, 5a);
- farm-style uses (ranches, dude ranches, fish piers) built on the farm or waterfront paths, not
  squeezed into ordinary lots.

## 5. Scale: open-world game scale

Maps are built at open-world game scale (the scale of a Grand Theft Auto map). That does **not**
mean smaller buildings:

- **Ordinary buildings are their real size**, with real lot spacing: houses, shops, offices,
  apartment blocks, barns. Research the real platted lot sizes and use them.
- **There are fewer of them.** The space is compressed by having fewer buildings in it, not by
  shrinking them. A neighbourhood has far fewer houses than the real one, each at its true size.
- **Big single buildings are scaled down**, typically to **50–75% of true size**: high schools,
  stadiums, airports, hospitals, malls, big factories, campuses. Marblehead High School was built
  at its true size from OpenStreetMap and that is too big next to true-size houses. When a landmark
  design is traced from a real outline, scale the big ones down; leave small landmarks (a
  lighthouse, a café, an antler arch) at true size.
- Some other specific buildings may take a little less footprint; that is a per-building call,
  not a blanket rule. Note the choice in the plan.

### 5a. No wasted space (the user's rule)

Space is the scarcest thing on a game map. A type that asks for more room than it uses keeps
businesses off lots where they'd fit, and leaves acres of empty asphalt where they do land.

- **Small businesses stand side by side.** Two or three shops behind one facade, sharing party
  walls, is normal almost everywhere: New England main streets, New York, Tokyo, New Orleans, strip
  centers. Prefer row and multi-shop types (`shops`) for small trades over a freestanding building
  each. Every shop in a row is its own room inside (INTERIORS_GUIDE.md 1.7a).
- **`minLot` must fit the pack's own commercial lots.** A type is skipped when the lot is under 92%
  of its `minLot`. Check it against the pack's `lots.commercial` (Coastal New England: 22 x 34 m)
  before shipping. A business that never fits the pack's lots never appears. Use `minLot` only for
  types that truly need a big lot (big boxes, plants, hotels with a loop), not for ordinary
  businesses.
- **Front setbacks: a row of stalls and an aisle, not a sea of parking.** A roadside pad (fast food,
  donuts, convenience, bank, pharmacy, sit-down restaurant) stands 11-14 m back: the walk, one row of
  stalls, the aisle. The shared pads are now fast food 13 m (minLot 23 x 34), donuts 11 m (22 x 30),
  convenience 12 m (23 x 32), bank 12 m (23 x 34), pharmacy 14 m (34 x 44), restaurant 13 m
  (23 x 32). doc.js migration 109 only ever lowers a map's own values.
- **No floor that looks forgotten, in any room.** Big empty patches that a real place wouldn't
  have are a defect in every recipe and every room (front, back, hall), not just one venue. Real
  places use their floor: fixtures, seating, displays and storage fill it, leaving only the
  circulation and clearances the place needs (INTERIORS_GUIDE.md 1.7c). Fill the floor, or make
  the room or building smaller.
- **Every business type's size is researched, with a source.** A type's width x depth (per
  storefront for a row: `unitWidth`) has to match what that business really occupies. Look the
  number up (trade bodies, chain prototypes, planning guides) and keep the source in the pack's
  research notes. "Real size" with no number behind it is how 290 m2 banks happened. One shop
  12 m or more across is almost always two or three storefronts: give it a `unitWidth`, don't make
  one giant room. Current references (ground floor, whole business incl. back rooms):

  | Business | Real size | Source |
  |---|---|---|
  | Bank branch | 180-280 m2 (1,900-3,000 sq ft) new; older 250-325 | [Financial Brand](https://thefinancialbrand.com/news/banking-branch-transformation/bank-credit-union-branch-transformation-design-64174), [Turner & Townsend](https://marketintelligence.turnerandtownsend.com/us-retail-banking-report-26/design-strategies), [ABA Banking Journal](https://bankingjournal.aba.com/2016/10/branch-costs-and-size-are-changing/) |
  | Fast food, drive-thru | 60-170 m2 (650-1,850 sq ft); older boxes to 230 | [Restaurant Dive](https://www.restaurantdive.com/news/checkers-and-rallys-smaller-570-square-foot-prototype-drive-thru/744911/), [QSR](https://www.qsrmagazine.com/news/huey-magoos-unveils-free-standing-drive-thru-prototype-to-lower-build-costs/) |
  | Fast-casual / sit-down | median 163 m2 (1,750) / 325 m2 (3,500) | [Modern Restaurant Management](https://modernrestaurantmanagement.com/what-planned-2026-openings-reveal-about-restaurant-size-and-seating/), [Toast](https://pos.toasttab.com/blog/on-the-line/average-restaurant-square-footage) |
  | Cafe / coffee shop | 55-140 m2 (600-1,500); cafe-bakery to 300 | [Plan7](https://plan7architect.com/how-big-should-a-cafe-be-size-guide-ai2/), [QSR](https://www.qsrmagazine.com/outside-insights/emergence-independent-coffee-shops-and-intensified-competition) |
  | Convenience store (US) | 280-320 m2 (3,000-3,500) | [NACS](https://www.convenience.org/Research/Convenience-Store-Fast-Facts-and-Stats/What-is-a-Convenience-Store) |
  | Konbini (Japan) | 100-200 m2, ~100 m2 sales floor | [IGI Global](https://igi-global.com/chapter/supply-chain-management-of-seven-eleven-japan/302802), [Kanpai](https://www.kanpai-japan.com/lifestyle/konbini-convenience-stores) |
  | Boutique / Main Street shop | under 93 m2 (1,000); bookstore ~140 | [ILSR](https://ilsr.org/?p=2342) |
  | Hair salon / barber | ~140 m2 (1,500); 14-18 m2 per stylist | [The Salon Business](https://thesalonbusiness.com/average-salon-size), [Salon Today](https://www.salontoday.com/articles/design-by-numbers) |
  | Laundromat / dry cleaner | ~200 m2 (2,170 avg, 1,000-5,000) / 93-280 | [Coin Laundry Assn](https://laundryassociation.org/for-investors/industry-overview/) |
  | Independent pharmacy | ~160-170 m2 (1,733-1,800) | [Innovations in Pharmacy](https://pubs.lib.umn.edu/index.php/innovations/article/download/417/411/586) |
  | Neighborhood bar | 75-170 m2 (800-1,800) typical | [Toast](https://pos.toasttab.com/blog/on-the-line/bar-floor-plans) |

  A historic Main Street storefront is about 7.6 m (25 ft) wide by 18-30 m deep. The back of
  that depth is the workroom and stock, not more sales floor.
- **Big rooms get partitioned like real ones.** A large bank gives its bankers private glass
  offices (interiors.js `officeRun`), not more open desks in a hall. Do the same in any recipe
  that grows: offices, fitting rooms, stock rooms.
- **Paving follows the lot.** A pad's paving is bounded by the lot's own polygon (furniture.js
  `innerBounds`), not its bounding box, so pulling in one corner of a lot brings the parking in.
- What stands keeps its footprint (rolled once). New rules reach new placements, a Randomize, or a
  rezone.

## 6. The small things

These are what make a pack read as the place. Each one was a later request when it was missing:

- **Front of the building:** porches and their kind (boardwalk, stoop, stacked porches), stoops
  with iron handrails, areaways, false fronts with a cap moulding, cornices, awnings, shopfront glass.
- **Base and eaves:** stone bases (`stoneBase`) with a cap; deep eaves on timber braces; foundations
  that lift the ground floor.
- **Walls that read as their material:** log ends crossed and notched at the corners, brownstone,
  board-and-batten, shingle. A new wall material needs its own painter in the pattern sheet, drawn
  at good resolution (section 8).
- **Roof clutter:** chimneys, dormers, cupolas, water towers, steep standing-seam metal.
- **Upper floors:** balconies, fire escapes, outside stairs on employee housing.
- **Street wall:** shop runs wall to wall with no gaps (`streetWall`, `flush`), a continuous covered
  boardwalk.
- **Yards:** the right fence (buck-and-rail, picket, iron railing), yard trees by species, props
  (lobster traps, buoy boards, hay, pallets), the right pasture or garden.
- **Signs:** hanging signs on inns and fish houses, a big sign on the saloon.
- **Landmarks** that every map gets: build them as ready-made designs in landmark-designs.js and add
  them to `MB.defaults.everyMapLandmarks` with a migration, so old maps get them too. Make them
  easy to place correctly (the antler arch snaps to a footpath and faces into the park:
  `B.archSpot`, `B.freeLot(design, x, y, face)`).
- **Transport and infrastructure** the region is known for (tram, gondola, elevated line, pier).
  Think through how it meets everything else: grading, road crossings, lots, export, live link.

## 7. Better GFX is part of the job

Low-level boxes are fine for the middle level, but the user checks the close level and said the
Jackson tram, gondola, terminals and antlers "don't make the cut for better graphics". For every new
structure, prop or landmark:

- **Real buildings, not boxes.** If a structure is a building (a lift terminal, a station), build it
  as one through `B.freeLot` + `B.resolveWith` with a pack building type, so it gets walls of the
  right material, a stone base, a proper roof, doors and windows.
- **A close-level version.** In the middle level, give the low version anchors (`geo.anc`,
  `geo.anchor`) so it folds away inside the close radius; then draw the detailed one in
  js/close-structures.js (or closeup.js) with the dithered close materials. Detail to aim for:
  footings and bolted plates, tapered tubes, flanges, ladders, catwalks with railings, sheave
  wheels, grips and arms, rounded bodies with window bands and mullions, corner posts, door seams.
  Organic things (antlers) as many varied instanced pieces, dense enough that no core shows.
- **Export and live link get the full thing.** Anything split for the close level must stay whole
  in export, live link and the designer (the `archSplit` flag pattern).
- **Clickable things keep working.** A new mesh without a `bid` attribute must not break picking.
- **Take close screenshots** of each (`gfx-*` shots) and look at them before calling it done.

**Higher-detail models are required, not optional.** Materials alone are not "better GFX": the
user called a materials-only pass "just materials, not actually the upgrading of 3d models to a
higher res". Every new pack ships its buildings, props and street objects at the higher-detail
standard the San Francisco pass set (US_PACK_DETAIL_AUDIT.md, model resolution G1-G7). Use the
helpers that exist; don't fall back to boxes:

- **Windows in the wall, not on it.** Sided walls get the casing ring with jambs (`casingMesh`,
  `cs` on the window); masonry gets its sill and lintel (`windowTrim`). Shop glass sits at a real
  sill (`STORE_SILL`), never at the sidewalk.
- **Mouldings are profiles, not stacked boxes.** Cornices, belt courses and hoods sweep a profile
  (`moulding(geo, poly, prof, k)`, `corniceProfile`): bed moulding, cove, soffit, ogee crown.
- **Round things are round.** Lathes and cylinders use 8 or more sides so they take smooth normals
  (`Geo.stri`/`squad`, `Geo.sn`); close-level revolves use 12-28 segments. Pentagon nuts and hex
  posts stay faceted on purpose.
- **Turned things are turned.** Porch columns, newels, balusters and colonettes are lathe or
  revolve profiles (plinth, shaft with entasis, necking, capital), not square posts. A detailed
  version that is too heavy for the whole map folds away near the camera: the middle level draws
  it through `foldGeo(geo, x, y)` and records it with `cityRec({k: ...})`, and close-props.js or
  close-city.js draws the turned version under the same `k` (see `vicStair`, `stoop-rail`).
- **Roof edges have depth.** A crown under the eaves, a thick roofing edge, shingle butts on the
  near courses, ridge and hip caps (`fascia`, `eaveEdge`, `roofCaps`). A flat roof gets membrane
  seams and drains (`membraneRoof`).
- **Curbs and steps are not knife edges** (the kerb's rounded top, nosings on treads).
- **Street objects have a close model each.** Every street-prop kind in furniture.js
  (`streetPropsOn`, `cornerProps`) needs both a plain middle-level shape (`streetPropGeo`,
  `cornerPropGeo`) and a detailed close one in close-props.js (`STREET`, `DRAW`): hydrant bolts and
  chains, the meter's domed windows, a mailbox's arched top, door and flag. A pack that brings a new
  street object (a call box, a newspaper rack, a kerbside mailbox, a bench) brings both.

## 8. Textures

The pattern sheet (`paintSheet` in view3d.js) is where wall and roof materials are painted, and the
normal map comes from it. A material that looks fine from far reads low-res up close (the user
flagged the fieldstone). Paint new materials with real structure: irregular stones with mortar,
shading and a highlight, grain, cracks; wrap at the tile edges. Check them at the close level.

**Every new material is three things, and a pack is not done until each has all three:**

1. **A painter** in `SHEET_ROWS` / `paintSheet`: colour with real structure at the sheet's
   resolution (courses, joints, tooling, flecks, weathering, soot lines), wrapping at the tile edges.
   Add new rows at the end of `SHEET_ROWS` so the existing rows keep their place.
2. **A relief** in `reliefOf` for the same row, the height map the **normal map** is built from:
   mortar joints sunk, stones and boards raised, chips and grain. A row with no relief reads flat
   under a low sun. Keep the relief in step with the paint (the joints in the same place).
3. **Its close-up tuning:** a `GRAIN` entry (how much fine grain shows up close) and a `SHARP` entry
   (how crisp the sheet reads near the camera). Too much grain reads as noise.

Look at each one in close shots in low sun and high sun. Details that real material doesn't have are
mistakes: the user flagged tie holes on concrete foundations ("don't have the holes that we are
seeing"). Research what the real surface shows before painting it.

## 8a. Flora: every species its own

A pack's planting is part of what makes the place, and each species must look like itself up close:

- **Species, not generic trees.** Street trees, yard trees and shrubs are the region's real species
  (research them). A species the library lacks is added to `Tr.SPECIES` (js/features.js: id, name,
  leaf colour, crown) with its bark (`BARK`) and crown form (`TREE_FORM`, view3d.js).
- **A close model per species.** In closeup.js map the species to a kit model (`SPECIES`), or build
  one in js/shrubgen.js where the kit has nothing like it (palms, cycads, sagebrush, boxwood,
  rhododendron). Check `C.has(species, kind)` is true, or the middle-level ball shows up close.
  Flowering species get their bloom colour (`BLOOM`); a tree whose own colour is its leaves goes in
  `GREEN_SPECIES`.
- **Regional extras belong to the crown.** Moss, beads and flowers sit inside the kit crown, never
  floating beside it. Blossom goes on the drawn crown's own leaf vertices (closeup.js `blossomFor`,
  `crownSkin`): an ellipsoid from the middle level's crown size floats off a narrower kit crown.
- **Street trees stand in the ground the way real ones do.** Either they sit in a grass strip or
  they sit in a dirt pit (`TG.pit`, 0.9-1.5 m square behind the curb band) with the trunk's flare
  inside it. Nothing crosses the curb or the road. A pit tree's close model narrows to fit the pit
  (closeup.js `trunkFoot`). The user flagged trees "bleeding into the road, no dirt around it".
- **Trees and everything else.** No trunk through a fence, wall, deck, sign or post (the back-yard
  fence steps round yard trees in garden.js); crowns kept off walls and over their own lot
  (`clashAudit`). Look at every shot for it, not only at the thing being reviewed.

## 8b. Complete objects

Everything drawn must be a whole object that would work in the real world. The user reviews close
shots and catches every gap:

- **All sides.** Backs, ends, undersides, insides that show (a mailbox's arched top was drawn
  upside down and read as an open trough). Walk round each object in the shots.
- **Everything it is made of.** Hinges, caps, chains, flags, pulls, bolts, number plates, feet, the
  brace under an arm. Stairs have nosings, handrails, balusters and newels, and their landings have
  rails and posts. A raised landing has a skirt, not open legs.
- **Facing the right way.** A kerbside mailbox's door faces the road, a stop sign faces its
  traffic, a bench faces the walk.
- **Standing on something.** Nothing floats or sinks. Props stand on the sidewalk top
  (`walkAt`, `objectStander`), not the ground under it, and never on a curb-cut ramp or a drive
  flare. Every flight of steps lands.
- **Where it belongs and as many as belong.** If every house there has one (a kerbside mailbox by
  each drive in the KERB_MAIL packs), every house gets one. Keep each clear of drives, poles, trees
  and the other props (`place()` in furniture.js `streetProps`).

## 9. Engine, data and versions

- **Save version** (`VERSION` in doc.js): bump it for every phase that adds types, lots, flags or
  landmarks, and add a migration so saved maps get the new pack data (reuse the pattern in the
  existing migrations: add types and lots, re-type buildings, add landmarks).
- **Cache bust:** bump `?v=` whenever any JS changes, everywhere it appears: index.html,
  furniture.html, js/furnish-worker.js and js/interiors-live.js (one number in all four). A new JS
  file gets its own script tag in the right order.
- **WORLD_FORMAT_V1.md:** update it for anything that shows in the export (new resolved fields,
  `worldVersion`).
- **Derive blockers return `{polygon}`**, not bare rings (a bare ring crashed P.diff).
- **Keep geometry going into the right mesh**: when a loop switches meshes, keep a handle on the
  plain one.
- **Type flags gate on `!rules`** in places; a resolved record may need an override (`r.stoneBase`).
- **Street furniture by pack:** `biome.streetLamps` (`gas` | `acorn` | `globe` | `cobra`; none =
  wooden poles, wires and cobra heads) and `biome.sidewalks` (`brick`; none = concrete). A street takes them from the pack its
  zones build in (`MB.zones.streetPack(segId, side)`), not from the painted region under it: test
  maps set packs on zones. Add a new lamp kind in view3d `lampPost`.
- **Japan foundation** (JAPAN_FOUNDATION_PLAN.md): `world.meta.driveSide: 'left'` (a map setting,
  not a pack's) mirrors lanes, one-side parking, stop lines, turn lanes, roundabouts and ramps, and
  makes cars right-hand drive: test with `R.keep()` (+1 right, -1 left). Road types `jp-roji`,
  `jp-lane`, `jp-street`, `jp-arterial`; `roadType.centerColor: 'white'`; `B.narrowRoadSetback`
  (2 m from the centre of a road under 4 m); `biome.poles: 'jp-concrete'` (concrete poles, three
  wire tiers, transformers, drop wires); lamp `jp-tall`. Packs file with
  `place(region, city, ids, 'Japan')`. Tokyo phase 1a added `type.slant` (road slant plane steps),
  `carportUnder`, `frontPad`, the feature odds `jpBalconies`, `laundry`, `wallAc`,
  `outsideGallery`, `vending`, `bikeRack`, the `block-wall-low`, `aluminium-fence` and
  `bamboo-fence` fences and the kei wagon (JAPAN_FOUNDATION_PLAN.md, as built part 3). A pack
  whose houses shouldn't have American yards sets `biome.garden: 'japanese'` (gravel, pots,
  clipped niwaki and azaleas, holly hedges in front; laundry stands, sheds and lanterns behind
  `type.jpGarden` houses out back; no automatic porches). Check the front planting as well as the
  back: low box hedges, flower borders and lawns read as American. `type.trimColors` gives a
  type its own trim (a weighted list that replaces the pack's `trimColors`, not filtered by it);
  drop white from the pack's list if white trim looks wrong there. New wall materials and window styles
  must be in the pack's lists too, or `options()` drops them from every type.
  Tokyo phase 2 (Shitamachi) added `biome.shopLamps` (a lamp kind, `suzuran`, for streets whose
  zones are mostly commercial; the rest keep `poles`/`streetLamps`), the feature odds `noren`,
  `chochin`, `rojiPots`, `dryingDeck`, `odds.smokestack` on any character (not only factories),
  `type.kura` (a storehouse in the back yard), `type.frontFence` (a type's own front fence share
  and styles, over the pack's), the `temple-wall` fence (`capRoof`: a tiled cap) and the
  `jp-shotengai` road type (`roadType.arcade`: an arcade roof over the street, view3d
  `arcadeRoof`; `noCars`, so no poles).
  Tokyo phase 3a (Station Fronts) added the feature odds `floorSigns`, `tateKanban` (kept clear
  of poles; V3.signBoards lists them for tests), `bigFascia`, `roofSign`, and `biome.sidewalks:
  'pavers'` (a yellow tactile strip). The 3D view has no night: hours run 6–19.
  Phase 3b added `odds.screen` (a 16:9 video screen high on the front at the corner end, on
  types of 4+ floors; on a stepped tower it goes on the podium) and the scramble crossing, a road
  node's `scramble` set with the marking tool (markings.js M.scramble).
  Phase 4 (Business Core) added the podium tower (J7): `type.podium` (metres; whole storeys of
  the type's floor height, on buildings of 10+ floors), `podiumInset` (metres the tower stands
  behind the podium's front, default 6), `podiumAll` (set back from every face),
  `podiumMaterials` and `podiumWindows` (the podium's own stone and windows; r.podium).
  Phase 5 (Bayside) added `odds.truckRamp` (feature `truck-ramp`: a spiral truck ramp in the end
  of the front of a building of 3+ floors, one turn a floor to the roof).
  `biome.trucks` (`'jp'` | `'jp-port'`): the trucks a pack's yards dock (furniture.js yard). Default
  is the American 14.6 m trailer, which is far too big for Japan (2.5 m wide, 3.8 m high limits):
  `'jp'` gives cab-over 10-tonne (12 m) and 4-tonne (8.4 m) wing trucks, `'jp-port'` adds 40 ft
  container chassis behind cab-over tractors (16.4 m). Set it for any pack outside North America
  with the right local trucks (the user caught the US rigs in Tokyo).
  Phase 6 added `transit.concourse` (a station's glazed concourse over the tracks), the `tokyo`
  subway entrance, the cars `jp-commuter`, `tokyo-metro`, `agt` (a car style's own `cars` sets the
  train's length on any kind of line), and the part structures `lattice-tower`, `torii`,
  `temple-gate`, `ishigaki` for landmark designs.
- **Okinawa** (OKINAWA_PACKS_PLAN.md) phase 1 added, for any typhoon or island pack:
  `odds.roofTank` (feature `roof-tank`: one to three water tanks on a steel stand at the back of a
  flat roof, any height, `type.tanks` [min, max] how many, default [1, 2]; on a stand on the ground
  behind a house with a pitched roof), `odds.shisa` (a clay lion on the parapet or the ridge),
  `odds.hanaBlock` (breeze-block screens over the stair bay and along a parapet), `odds.roofTerrace`
  (stair hut, pipe rail, laundry, pots), `odds.rebarStubs` (rebar up from the columns, flat roofs of
  1-3 floors), `odds.outsideStair` (a screened concrete stair tower at the front corner away from
  the door; the yard, the car pad and yard trees keep clear of it: `MB.view3d.outsideStair`);
  `type.shutters: 'rolling'` (aluminium roll shutters, some down); the `jalousie` window; fences
  `hana-block-wall` (a fence type's `hana`: the share of its height that is open screen) and
  `hedge-hibiscus`; `biome.gateShisa` (how often a walled front gets a pair of shisa on its
  gateposts, garden.js) and `biome.ishiganto` (a stone where a street ends at a T, furniture.js
  `F.ishiganto`). Painted concrete is the `stucco` material (it takes the pack's paints); bare
  `concrete` and `weathered-concrete` come in their own greys.
  Phase 2 (Naha) added `odds.sidewalkCanopy` (feature `sidewalk-canopy`: a concrete slab 2.4 m out
  over the pavement at first-floor height, the pedestrian shelter of a typhoon city's shop streets;
  a shop under it gets no fabric awning), `type.sunScreen` (`'fins'` egg-crate on the front, and on
  the sides only with room; `'hana-block'` a breeze-block skin off the front; or a list to pick
  from, `type.sunScreenShare` how many), the `coral-stone` wall material, and fences `coral-wall`
  (1.5 m rough coral stone) and `hinpun` (the free-standing screen wall inside a gate, drawn as a
  fence line halfway between the gate and the door, `type.odds.hinpun`). A gate shisa keeps off
  the drive and the bicycles' spot. Phase 3 added the `monorail` rail type (Rail.TYPES: a beam per
  track on T-piers every ~21 m, `Rail.monorailPiers`, slid clear of cross streets; preset 10 m;
  passes over roads with no crossings; cars `TRANSIT_CARS.monorail`, a pack may name its own in
  `transit.monorail`; stations straddle the street with walkways and stairs to the pavements,
  `Rail.monorailStation`). Covered shopping arcades are the road type `arcade` (from Tokyo). Phase 4 added `biome.windbreak` = `{ species, share, spacing }` (a row of trees inside the side and back lot lines, inset by the crown; `fukugi` and `pandanus` species), `type.kitchenHouse` (a garden prop `toora`, the separate kitchen house, on the west side), `odds.amahaji` (a deep porch on posts along the front, 1.8 m, its strip kept clear), `odds.climbingKiln` (a stepped kiln on the lot, roadside types only, since farmland zones give inland types 120 m+ farms), the surface `coral-sand` and road type `sand-lane`, and the crop `cane` (character `canefield`, a farm like `haybarn`). The park layout `tombs` (parks.js) spreads Okinawan family tombs over a park, facing downhill; a layout with no paths still needs a `paths` entry (its forecourts here), since view3d draws park pieces in the surfaces pass. Phase 5 added `odds.neon` (feature `neon`: a dark board over the ground floor with tube outline and lettering, a licence placard by the door; `MB.view3d.neons()` for tests), `odds.pool` (garden.js: a swimming pool at the far end of a home's back yard, clear of the trees, loungers beside it; everything after keeps off it), the character `carlot` (a pad lot packed with rows of cars, `B.PADS`), `odds.storageTanks` (feature `storage-tanks`: round tanks in a bund behind the office, laid out in the lot's frame, `MB.view3d.storageTanks(b)`; trees keep off the bund), the fence `base-fence` (a fence type's `outrigger`: 45-degree arms with three barbed strands) and the trades `bar`, `diner`, `tattoo`, `surplus`, `dive`. Phase 6 added the part structures `gusuku-wall` (a curving battered wall round the outline with horned corners and a gateway gap at the front side's middle), `arch-gate` (a stone wall with a round arch and a little tile roof; snaps to a footpath like `antler-arch`; a section of it fills a `gusuku-wall`'s gap), `lighthouse` and `ferris-wheel`, each as high as its part's floor height. Phase 7 (close level): a record made with `cityRec` must carry `x`, `y` (a run's middle: `mid2(a, b)`), or `cityNear` never finds it; close-city.js draws a record only when its kind is in `DRAW`. New close tree models go in shrubgen.js and closeup.js `SPECIES` (`Gen_Gajumaru`, `Gen_Pandanus`); `MB.closeup.drawn` says which models the last build drew.
- **Rural Japan** (RURAL_JAPAN_PACKS_PLAN.md) phase 1 (Satoyama) added, for any pack: `type.roofPitch`
  (steeper or lower pitched roofs, a multiplier), `type.roofColors` (a type's own roof paint over the
  pack's and the material's), roof material `kayabuki` (thatch, its thick cut eave), character `paddy`
  (rice farms; any `rj-` pack's farms get a minka farmhouse, a metal rice shed and no silo, kei trucks,
  no fence), `type.farmYard` (an earth work yard, woodpile and drying rack in a Japanese garden's
  front), `type.kura` as a share, `type.gatehouse` (a nagaya-mon section across the front), `type.torii`
  (a torii section on the walk in front of a shrine hall; use no `character`, `church` adds a steeple), patio
  mat `earth`, fence `stone-terrace`, ground ramp `paddy`, and the trees sugi, hinoki, bamboo,
  persimmon, konara-oak, japanese-red-pine and the tea bush. Japan's pack menu has a `Nationwide`
  region for kinds of place found all over the country.
  Phase 2 (Castle & Post Towns) added `type.upperWindows` (a window style for the front's upper
  floors), `type.hisashi`, `type.udatsu`, `type.heavyRidge`, `type.eavesFront` (ridge along the
  street), `type.sakabayashi`, wall materials `kuro-shikkui` and `namako`, window `mushiko`, fence
  `kuroita-bei`, lamp `jp-lantern`, trees weeping-cherry and weeping-willow. Pack `lots` are
  `[width, depth]` per use and density, not a width range: a narrow plot needs its depth, or the
  lots fall under the 60 m2 minimum and nothing builds.
  Phase 3 (Snow Country) added `type.gableWindows`, `type.snowBase` (with `foundation`),
  `type.snowStops`, `type.windLobby`, `type.oilTank`, `type.gangi` ('timber' or 'concrete', in the
  lot's own front setback), pack keys `arrowPoles`, `meltPipes`, `shopLampKerb`, trees
  japanese-larch, sakhalin-fir and beech. A type with a big `minLot` in a zone that never cuts
  double lots never builds: use `bigLot` for the double-lot towers. A `roadside` type only fills
  the farm path's short runs; on ordinary lots it is never picked.
  Phase 4 (Fishing Port Towns) added `type.boathouse` (furniture.js `boathouse`: a slipway from
  the back wall down the bank to a boat afloat, the open bay drawn by `backDoors`'s `open`),
  `type.breakwater` on a `waterfront` type (a concrete breakwater with tetrapods, a lighthouse
  at its end and boats moored), yard boat style `jp-fishing` (any `rj-` boatyard gets these and a
  kei truck), props `tetrapod`, `lighthouse`, `fishcrates`, trades `fish` and `dried-fish`. A
  works yard needs a front court 9 m deep: give a `waterfront` or boatyard type a front setback
  of at least 9.5 or it has no pier and no yard. Where a row-house run leaves only `waterfront`
  types on a dry lot, the zone's other types stand there (buildings.js typeFor).
  Phase 5 (Onsen Towns) added `type.woodBalcony`, `type.crownRoof`, `type.karahafu`,
  `type.ashiyu` and `type.steam` (see-through plumes, one mesh per building chunk). Anything new
  built out in front of a door goes in `V3.frontExtras` so the garden and trees keep clear of it.
  Shots of narrow Japanese lanes need the camera at -34 degrees or steeper, or it ends up inside
  the buildings across the lane.
  Phase 5b (Regional Roadside Town) added `type.carport`. A shop or office with a deep front
  setback stands behind a lawn unless its character is a pad one (B.PADS) or it has
  `parking: true`; `roadside` types only build on ordinary lots in a zone where every type is
  roadside.
  Phase 6 (the local line) added car `jp-dmu` (`diesel`: no pantograph, stack and radiator on
  the roof) and the station type `rj-station-wood`; view3d stationBuilding takes a pitched roof and
  wood walls for it. A pack's `transit` is a pack default: changing it needs a migration.
  `transit.platforms: 1` gives a single-track line one platform at each station (the building's side).
  Phase 7 (landmarks) added part structures `yubatake` (hot-water field), `fire-ladder` (steel
  fire-watch ladder and bell) and `stone-steps` (a flight rising from the front edge, for any design
  that climbs to a terrace); a design's sections now keep their own `roofMaterial` and
  `windowStyle` (before, they took the main part's). A design placed on the map takes the design's
  `buildingType`, so a landmark built on a pack type (`d-rj-gassho-house` on `rjy-gassho`) gets that
  type's roof pitch and gable windows.
  Phase 8 added `biome.transit.canopy` (the platform canopies' and benches' colour; else the
  line's: a pack whose stations should not wear the line colour sets it) and a close-level thatch
  (`kaya`: any `kayabuki` roof gets it), the `koshi` lattice on any `jp-lattice` front, and the part
  structure `stone-lantern` (the shrine type sets a pair on its approach). The road type flag
  `snowShed` (`jp-snowshed`) builds a concrete snow shed over the road and keeps poles off it.
- **Signature transport:** `biome.transit` = `{ entrance, car, streetcar }`. `entrance` styles an
  underground station's sidewalk entrance (`nyc` stair, green railings and globes; `boston` head
  house and T; `dc` canopied escalator and pylon; `chicago` stair and blue sign; none = a plain
  stair under a line-coloured pylon). `car` styles the subway cars standing at stations (`nyc`,
  `boston`, `dc`, `chicago`; none = `steel`), `streetcar` the light-rail cars (`perley`, `pcc`, `max`, `cable`, `toden`; none =
  `lrv`). Cars are view3d `TRANSIT_CARS` (length, width, height, colours, doors, clerestory,
  trolley pole, pantograph); add one there and name it here. The pack is the nearest street's.
  Light-rail lines get a trolley wire; a long stretch with no station gets a train out on it.
  How a commuter line is built (Tokyo, phase 1b) is in the same object: `commuter` (the car,
  `jp-private`: 20 m, six to a train via the car's `cars`), `tracks` (1–4, 3.8 m apart), `gauge`
  (1.067 narrow, 1.435 standard), `sleepers` (concrete sleepers on ballast, a tactile strip on
  platforms), `overhead` (`jp`: steel portals every 40 m, none over a road), `lineFence` (mesh
  fence both sides, open at crossings and platforms), `crossing` (`jp` striped posts, lamps, X
  sign and raised arms; none = `us` crossbucks), `platform` (minimum platform length, m; a platform
  is always as long as its train + 6 m), `station` (a building type placed at a platform's end
  with a forecourt and ticket gates: give it `fills: []` so zoning never builds it). Lots keep off
  platforms and the station building (`Rail.stationLayout().keepOut`). Run the clash audit's rail
  checks (train on a road, building or lot on the line, crossing posts, masts, station clashes).
  `viaduct` (phase 3b) names the bridge style its elevated lines take on Auto (`jp-rc`: a concrete
  rigid frame, columns every 10 m kept off roads, track and water, the deck spanning over them;
  a long crossing over water is still a truss). With `jp-rc` the bays over open, level ground with
  3–10 m under the beams are closed in as shops (gadoshita; V3.gadoshita lists them); street
  poles keep out from under the deck and their wires break across it.
- **Bays:** `type.bow` (`round` | `angled` | both) and `type.bowShare` give a full-height bay on part
  of the front; the door and a full porch move to the flat half beside it. Works with
  `stackedPorches` (Boston three-deckers). `square` (DC) is a third kind; `type.turret` carries a
  round or angled bay a floor up under a cone. Bays build on one-storey houses too (Chicago bungalows).
- **Recycle shared materials and assets; make new ones only when necessary.** Colours: a pack's
  brick, roof, trim and shutter lists name the shared palettes in `MB.defaults.palettes`
  (`'@red-brick:4'`, `@bright-red-brick`, `@soft-brick`, `@buff-brick`, `@dark-brick`,
  `@grey-brick`, `@slate`, `@asphalt`, `@tin`, `@white-trim`, `@dark-trim`, `@heritage-trim`,
  `@stone-trim`, `@shutter-green`, and every material colour such as `@limestone`). List a plain
  colour only where the place really differs (DC's hard red is its own family for that reason). A
  new family that two packs would share goes into the library, not into both packs. Improving a
  shared palette improves every pack and every saved map that names it. The same goes for
  everything else named: wall materials and their painted textures, roof materials, trees, fences,
  lamp kinds, features. Reuse before adding, and add to the shared set, not to one pack.
- **Other flags from the city packs:** `piers: [min, max]` (the floor up on brick piers with lattice
  between, New Orleans), `shutters` (`louvered` | `batten` | `mixed`, with `shutterShare` and the
  pack's `shutterColors`), `ironGallery` (`single` | `double`: a roofed iron gallery over the
  sidewalk on columns at the kerb; odds `ironGallery`), odds `ironBalcony` (a shallow iron balcony at
  the second floor), `camelback: [min, max]` (the back part a storey higher), `type.roofMaterials`
  (a type's own roof materials, intersected with the pack's). Wall materials added: `granite`,
  `limestone`, `greystone`, `terra-cotta`.
- **From the Suburban Midwest rebuild:** `splitLevel` (how often: the house in two halves, the
  half away from the drive a floor up), `garageBays: [one, two, three]` (shares of attached-garage
  widths), `garages: {attached, detached}`, `biome.centerShare` (the share of a pack's commercial
  street sides that become plazas and malls; the rest stay ordinary lots for big boxes, hotels and
  pads), character `bigbox` (a big box on its own paved pad with fascia and entrance canopy).
- **Rebuilding an older pack:** recycle the generic strip types (gas, fast food, drug store,
  distribution centre) with `also(pack, [[id, 'use/density:w']])` rather than copying them, and
  migrate with `rebuildPack(w, id)` in doc.js: it replaces the pack's fields, adds its types and
  recycled fills, and retypes only that pack's buildings (`pendingRetypeBiomes`).
- **Test maps change each run:** a check on a few buildings (the top floor of a rare type) is flaky.
  Check the type's own range and a looser built value.

## 10. Tests and screenshots

- Each pack or extra gets a test in tests/ (see nyc-packs.mjs, jackson-extras.mjs) and a row in
  tests/README.md. Check: every zone gets buildings of the pack, lots match, flags show up,
  landmarks are placed and facing right, migrations run on an old map, Better GFX close structures
  exist.
- **Screenshots** go to tests/out/. Take them at angles that show the thing (not edge-on: open-ground
  arches faced the wrong way until shot properly). Look at every one. Show the user the signature
  shots.
- Pitfalls:
  - Farms need a lone street long enough for the farm depth (FARM_DEPTH 180).
  - One test per port at a time (`MB_TEST_PORT`, default 8443); never run a test next to the suite on
    the same port.
  - Run the full suite from a snapshot so the working tree stays free:
    `git archive HEAD | tar -x -C ../mb-snap` (overwrite it; never delete it, its node_modules is a
    junction), then `cd ../mb-snap && node tests/run.mjs`. Commit nothing to main while it runs;
    batch what is ready and run one suite for the batch.
  - Stub `requestPointerLock` in every harness (it traps the user's real cursor).
  - A test that fails once in the suite but passes alone several times is flaky (tests/README.md
    lists the known ones). After narrow fixes, re-run only the failed tests, not the whole suite.
- **Full suite** (`node tests/run.mjs`, from the snapshot) must pass before pushing.

## 11. Docs and push

- Update the plan's **As built**, CLOSE_DETAIL_PLAN.md for close-level work, WORLD_FORMAT_V1.md for
  export changes, tests/README.md for tests.
- When the suite passes, commit and push to main (oldgodsslumber/mapbuilder) without asking.

## 12. Checklist

- [ ] Research written into a plan with sources; shown to the user
- [ ] All 13 zones covered, 2–3 types each, construction years noted
- [ ] Real height limits and typical storeys researched per pack and zone; types sized inside them; the test checks them
- [ ] Ordinary buildings and lots at real size; big single buildings (schools, stadiums, airports) at 50–75%
- [ ] Palettes from the shared materials first (own colours only where needed), street trees (new species added to the tree library), fences
- [ ] Small details: porches, bases, eaves, roof clutter, balconies, signs, street wall
- [ ] Landmarks as ready-made designs in every map, easy to place
- [ ] Signature transport or infrastructure, with grading, crossings, lots, export thought through
- [ ] Better GFX: real buildings, close-level versions of every new structure, close screenshots
- [ ] Higher-detail models (section 7): window casings, profile mouldings, smooth round parts (8+ sides), turned posts/balusters/newels, roof crowns and caps; detailed versions folding in through `foldGeo` + `cityRec` with a close-level drawer
- [ ] Every street object the pack adds has a middle-level shape and a detailed close model (close-props.js `STREET`/`DRAW`)
- [ ] Anything hung on a wall is recorded for the facade audit (view3d `facadePart`), and the pack test's `clashAudit` passes `windowCut` and `partOnOpening` (no window cut off by an eave, no part across an opening)
- [ ] Review shots follow the protocol: the same seeded scene before and after, straight on from afar, eye-level oblique, low along the wall, close up; each checked for crossing, cut off, floating, poking through, facing the wrong way, wrong size
- [ ] New materials painted at good resolution, each with its relief (normal map) in `reliefOf` and `GRAIN`/`SHARP` tuning; no details the real material lacks
- [ ] Flora (section 8a): the region's real species, each in `Tr.SPECIES` with bark, form and a close model of its own (closeup.js `SPECIES` or shrubgen.js); street trees in grass strips or dirt pits, nothing into the road
- [ ] Complete objects (section 8b): all sides drawn, every part there, facing the right way, standing on something, one wherever one belongs
- [ ] Save version + migration, `?v=` bump, WORLD_FORMAT updated
- [ ] Each pack filed under its country, region and city in `packPlaces` (defaults.js), a new region or country added to `PACK_REGIONS`, so the pack menus group it
- [ ] The pack's test runs `clashAudit` (tests/lib-clash.mjs: tree crowns over fences and into walls, garden props out of the lot or in the house); in the screenshots look for anything passing through anything else, not only at the thing being reviewed
- [ ] Test file + README row, screenshots looked at, full suite passes
- [ ] Docs updated, committed and pushed
