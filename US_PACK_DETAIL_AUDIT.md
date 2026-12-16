# Pack-by-pack detail audit (non-Japan packs)

Written 2026-12-16 at the user's request: "one pack at a time... make a list of things that need
higher level detail... see where reuse is necessary. Give it all the detail it needs to have proper
character. New York City, too." This follows US_CLOSE_DETAIL_PLAN.md (phases A-C: rooms behind the
glass, street props, regional signatures), which is done.

Source: tests/pack-review.mjs shots (overview, avenue, close sidewalk, homes street) for all 37
packs, read one by one, plus a survey of defaults.js (lamp styles, types, features).

## What every pack is missing (build once, style per pack)

These gaps show in every single pack's shots. Each one is built once and styled per pack through
a small table, the way HYDRANT and GOOGIE already work.

1. **Nothing at the intersections.** No traffic signals, no stop signs, no street-name signs
   anywhere. R.junction gives the arms. The rule is by road class:
   - two or more arms collector-or-bigger → signals;
   - a minor arm meeting a bigger one → a stop sign on the minor arm;
   - all minor → all-way stop in the dense packs, two-way elsewhere.
   - Name blades go on the stop-sign post, or on the signal mast. They show the street's own
     name when it has one, else a name made up from the pack's name table (only for the sign,
     never saved).

   Styles:

   | Style | Packs | What it looks like |
   |---|---|---|
   | `nyc` | the 3 NYC packs | Signal heads on the lamppost or a short mast; green blades; a "ONE WAY" sign |
   | `mast` | the West packs (LA, SD, LV, HNL, DSW, PNW) | Long steel mast arms, lit signs on the arm |
   | `span` | the South and Midwest (Gulf, NOLA, Chicago bungalow, suburban-midwest, rural) | Heads on a span wire between wooden poles |
   | `post` | Boston, DC, classic NE, colonial, coastal NE, Jackson | Signals on short posts at the corners; black or dark green paint in the historic packs |

   Blade colours: green with white letters in most packs; brown in Jackson and the historic
   districts; blue in parts of Boston; white with black letters in NOLA (it also gets tile
   street names set in the curb).

2. **Blank signs everywhere.**
   - Shop name boards are a coloured band with a lighter bar for "lettering".
   - Blade signs have two bars, and monument and pylon panels are plain white.
   - The close level needs real block lettering. Reuse the neon stroke font (close-props.js
     STROKES), extended to a full A-Z set and drawn as flat painted letters (not tubes).
   - Names come from a made-up name table per trade: "DELI & GROCERY", "PIZZA", "LAUNDROMAT",
     "NAILS", "BAKERY", "ROSA'S", "LIQUORS", "PHARMACY" style generic words. No brands.
   - Used by: shop name boards, blade signs, awnings (the name printed on the valance),
     monument and pylon panels, hotel roof signs.

3. **Shop fronts close up.**
   - US shop windows show the room but no glazing detail: no transom, no kickplate panels, no
     door hardware, and no posters or hours stickers in the glass.
   - Roll-down security gates are missing too. Reuse the Japanese shutter roll from
     close-city.js: half-open on some shops, the gate box over the sign on all of them in
     NYC/Chicago/LA.
   - *Done:* roll-down gates in the NYC, Chicago, LA and dense-downtown packs (view3d shop bays,
     the close level's shutterRoll; never under an awning; the box sits under the name board,
     not over its letters). Hours card and card stickers on shop doors, posters and sale cards
     on the big glass (openings.js decals). Bulkhead panels with a cap under the shop glass
     (view3d shop bays; the old shops' transom lights were already there). Window signs laid
     along the glass beside the door, never over its post.

4. **Lamp heads per pack.**
   - Six packs have no lamp style and fall back to wooden poles with cobra heads: the 3 NYC
     packs, sf-rows, sf-downtown and dense-downtown.
   - NYC should get its own octagonal-base steel post with a cobra head, plus the bishop's crook
     on brownstone blocks.
   - SF gets the trolley-pole lamp, which carries the Muni wire.

5. **Curb and sidewalk surface.**
   - Every sidewalk is one flat slab: no expansion joints, no curb-ramp at the corners, no
     detectable-warning tiles.
   - Corner ramps with yellow tiles are shared (all packs), along with joint lines drawn at
     the close level.
   - *Done:* yellow warning pads at every corner, both kerbs of each arm, moved clear of a
     signal or sign post; scored joints across the walk every 1.5 m (close-props.js). The ramp
     is not sloped yet: the kerb mesh would need a cut.

## New York City

Also fixed on the way: every street prop (hydrants, boxes, signals, bags) stood at the bare
ground under the sidewalk, about 15 cm down in it; they now stand on its raised top (view3d
walkAt, the close host's standAt). Front walks and drive ramps were bare sheets over the lawn and looked
like they floated; they now have edges down into the ground (view3d pave, rampSides).

- **Brownstone (`nyc-brownstone`)**
  - Stoops have rails now, but the doors are plain slabs. They need double doors with a
    transom, an arched head on the Italianate rows, and a vestibule. *(Double doors, transom
    and a stone hood on consoles done. Italianate rows: a round-headed stone arch with a keystone
    and imposts over a fanlight. Every brownstone door stands between deep stone reveals, as if
    in its vestibule; the wall itself is not cut back.)*
  - Areaway gates under the stoop. *(Done: a gate in the railing at the stoop's end, posts
    with ball caps, a picket leaf with spear points and a latch.)*
  - Garbage cans chained in the areaway, and curbside trash bags on collection streets.
    *(Bags done: furniture.js 'bags', every New York pack. Cans done: two galvanized cans
    behind the railing on most areaways, chained and padlocked to it (close-props 'areacans').)*
  - Iron tree guards round the street trees. *(Done: close-props.js treeGuard.)*
  - Lamps: bishop's crook. Sidewalk: grey slate flags (new 'slate' sidewalk).
  - Corners: signals on the lamppost (`nyc`), green blades.
- **Outer boroughs (`nyc-outer-boroughs`)**
  - Corner stores need a bodega awning (the name on the valance), a roll-down gate, a deli
    sign and an ATM sticker; this reuses the lettering. *(Done: gates; neon COLD BEER / OPEN /
    LOTTO in the glass and an ATM card ('winsign') at delis, take-outs, liquor stores and
    pharmacies in the big-city packs.)*
  - Chain-link fronts already exist.
  - Diners need chrome trim and the name in neon (reuse googie neonWord). *(Done: dinerFront's
    stainless bands, cut at the doors, and the DINER roof sign in neon; its awning says DINER.)*
  - The el (elevated train) is out of scope (trains come from a pack).
  - Corners: `nyc` signals.
- **Manhattan (`nyc-manhattan-towers`)**
  - Building entrances: doorman canopies to the curb on prewar apartments and hotels (poles,
    the address on the valance) and flagpoles over the hotel doors. *(Done: view3d usFront
    'canopy', 'flagpole'.)*
  - Siamese standpipes and cellar hatches (steel doors in the sidewalk) on the
    commercial frontage. *(Done: 'siamese' on every downtown's tall fronts, 'hatch' in New York.)*
  - Sidewalk sheds (green plywood scaffolds) on about 1 in 12 street walls. *(Done: 'shed'; a
    third of the candidate walls, most of which lose it to street trees or a canopy.)*
  - Newsstand kiosks on avenue corners. *(Done: cornerProps 'newsstand', avenues only: a
    collector's 2.4 m walk leaves no room at the counter.)*
  - Corners: the `nyc` signal pole.
  - The test street's grass median is the review's road type, not the pack's.

## Boston

- **`bos-brick-rows`**
  - The gas lamps exist already.
  - Brick sidewalks need a herringbone pattern at the close level, not a flat colour. *(Done:
    the paved shader lays every brick walk in herringbone, each brick its own tone, the mortar
    fading out with distance; every pack's brick walks get it.)*
  - Doors and front steps: black iron boot scrapers by the steps, and window boxes on the
    bow-front rows. *(Done: a scraper beside the foot of most stoops; window boxes under some upper
    windows of the brick rows, never under an AC unit, planted with flowers and trailing ivy
    close up (close-props 'winbox').)*
  - Corners: `post` signals, blue-and-white name blades.
- **`bos-three-deckers`**
  - Three-decker porches need stacked porch railings and laundry lines between the back
    porches. *(Done: the deckers got Chicago's stacked back porches (save 83). Their stair was
    rebuilt for both cities: sloped stringers and handrails, a platform joining every porch
    level, landings with rails, posts down to the ground. Pulley clotheslines run from every
    level to a pole in the yard, clear of trees, the patio and the garage, with washing on most
    (close-props 'clothesline'; the line and washing show from afar too).)*
  - Chain-link and picket fronts.
  - Corners: stop signs (all-way).
- **`bos-downtown`**
  - Acorn lamps exist already.
  - The granite curbs need to be shown at the close level. *(Done: kerbstones in every Boston
    and New York pack and northeast-colonial: separate stones, each its own grey, joints on the
    top and face.)*
  - The T head houses are done.
  - Corners: `post` signals.

## DC

- **`dc-rowhouse`**
  - Iron porch fronts and turrets exist. The front yards need low iron fences with gates (the
    yard behind the fence is public land).
  - Corners: the globe lamps exist; signals on the globe post (DC style); white-on-green blades.
- **`dc-downtown`**
  - The flat 130 ft height-limit skyline is right.
  - Close level: ornate street lamps on the wide avenues, and planters with bollards at the
    federal-style frontages.
  - Corners: `post` signals.
- **`dc-federal`**
  - The monumental stone buildings are blank at street level. They need bronze doors, stone
    steps with cheek walls, a flagpole on each building's front, and security bollards.

## Chicago

- **`chi-flats`**
  - Two-flats and three-flats with greystone fronts. Bay windows exist.
  - Alleys behind are missing (the plan's alleys depend on the road graph).
  - Close level: the garden-unit windows below grade with window wells, and gangways between
    buildings.
  - Corners: `span` signals on the arterials, stop signs on the side streets.
- **`chi-bungalow`**
  - Brick bungalows are good. Close level: the raised front stoop with brick cheek walls, and
    the limestone sill line.
  - Corners: stop signs.
- **`chi-loop`**
  - Tall walls are good.
  - The street level needs revolving doors, bronze canopies and shop signs on the towers.
  - Corners: `post` signals on short posts; the L is trains (out of scope).

**Re-evaluated 2026-12-16 (review shots `tests/out/review/chi-*`), the build list:**
1. Street-name blades with Chicago's grid address under the name (`1600 N`, `2400 W`), every
   `chi-` corner (reuses the corner blades).
2. Gangways: the narrow passage between flats, closed at the front by a tall gangway gate
   (wrought iron, or chain link on frame houses) flush with the fronts.
3. Garden units: below-grade windows in the raised foundation of the flats and cottages, each in
   a window well (galvanised half-round, or a brick well with a grate on greystones).
4. The bungalow stoop: brick cheek walls either side of the front steps with sloped limestone
   coping (bungalows, belt two-flats, brick cottages).
5. The limestone sill line: a stone band at sill height round the front and sides of the brick
   bungalows and flats, and a limestone water table at the top of the foundation.
6. The Loop at street level: bronze revolving doors at the towers' main entrances under a
   bronze canopy.
7. Later (needs the road graph): grass parkways between curb and walk on residential streets,
   and the alleys themselves.

**Built 2026-12-16 (items 1–6; `tests/chicago-detail.mjs`, shots `gfx-chid-*`):**
- Grid blades: every `chi-` street blade is lengthened and carries the grid number over its
  direction at the right end (800 to the mile from the map origin, rounded to the hundred;
  `0 E/W` / `0 N/S` on the baselines). `close-props.js` nameBlade + chiGrid.
- Gangway gates: each flat, cottage and bungalow (`GANGWAY_RE`) closes the gap at its front wall's
  far end, 0.5 m behind the front, post to post across to the neighbour's wall (found by a ray,
  `gapAcross`; only gaps of 0.5–2.6 m). Iron bars with spears, rings, strap hinges, a latch and
  padlock; chain link with dome caps and a fork latch on frame houses (`gangwaygate`).
- Garden units: on types raised 1 m or more, a garden window low in the base under first-floor
  windows (front and sides, two to a wall, 2.4 m apart, not near a stoop, not where the gangway is
  under 1 m), in a half-round corrugated steel well with gravel in it; no sill or lintel on these
  windows (the well is round it, the water table over it). Close: corrugations, rolled rim,
  flanges and bolts (`windowwell`). The brick-well-with-grate variant for greystones is not built.
- Cheek-wall stoops: brick (or the greystone's stone) cheek walls up both sides of the landing and
  flight with a limestone coping and a capped pier at the foot, on the brick and stone types'
  front stoops; the steps there are limestone grey (`cheekWalls`, from stepsDown). The walls sit
  3 cm wider than the landing (they z-fought when flush).
- Limestone: a water table along the top of the raised base and a sill course at the first-floor
  sills right round the brick types (`SILL_RE`), broken at doors (wide, clear of the cheek walls)
  and anything taller coming down through it; greystones get only the water table.
- The Loop: offices, hotels and stores of 6+ floors get a bronze revolving door (drum half out,
  curved glass either side, four wings) under a cantilevered bronze marquee with tie rods, lit
  soffit lamps and the address (and HOTEL) on its fascia (`revolver`).

## New Orleans

- **`nola-quarter`**
  - Galleries, lace and gas lamps exist.
  - Hanging ferns and plants from the galleries, plus flags (generic tricolour banners, not
    real flags).
  - The blue-and-white tile street names set in the sidewalk at each corner.
  - Shutters on the ground-floor French doors (exist? check), and a carriage gate (porte
    cochère door) on some.
  - Copper gas lanterns on brackets beside the doors.
  - Brick banquettes (the sidewalks).
- **`nola-shotgun`**
  - Shotguns have their porches. They need brackets under the eaves (gingerbread), and the
    house raised on brick piers with lattice between them.
  - Corners: stop signs on wood poles with the wires (exist).
- **`nola-garden`**
  - The iron fences exist.
  - The live oaks need moss (a hanging Spanish-moss texture card).
  - Carnival beads caught in the oaks.
  - The streetcar is trains (out of scope).

**Done (save 84, test `nola-detail`, shots `gfx-nolad-*`):**
- Galleries (view3d `galleryLife`, close `gallerylife`): ferns in moss-lined wire baskets on three
  chains under each deck and roof (and over the sidewalk under the lowest deck); clay and glazed
  pots by the railing, leafy or spiky; on about a third of galleries purple, green and gold
  bunting swagged off the railing, or a three-band banner tied to it.
- Copper gas lanterns (`quarterLanterns`, close `gaslantern`) beside the front door of the
  `nfq-` types (two on a wide front), on a scrolled iron bracket, the flame lit; none on awning
  fronts, none against another opening.
- Street-name tiles (close level, every `nola-` walk): blue letters on white in a blue border,
  grouted, set past each corner's curb ramp and clear of the posts and street furniture.
- Brick banquettes: `nola-quarter` `sidewalks: 'brick'` (migration 83 to 84), laid in herringbone
  like Boston's.
- Shotgun overhangs (`frontOverhang`, close `gingerbread`): sawn scrollwork in each bracket
  (C-scroll, spiral, roundels, a boss), a turned pendant on the drop, and a spindle frieze under
  the eave between the brackets.
- Lattice skirts (`piers`, close `lattice`): diamond lattice in two layers in the trim colour
  between the piers, with frame rails, on every raised house in New Orleans.
- Spanish moss (close level): pale beards of thin tapering strands, hung from inside the crown
  and draping below it, on live oaks and bald cypresses in the `nola-` packs and `southern-gulf`.
- Carnival beads (close level): purple, green and gold strands (some red and silver) looped over
  the low limbs of most live oaks in the `nola-` packs.
- Shutters (every pack): a leaf now stops short of the next door or window and its trim, the
  wall's end, and a shotgun's quoins. A pair narrows alike to the tighter side's room, or is
  left off when that is under 0.25 m.

- Carriage gates (`carriageGate`, close `carriagegate`): on a share of the Quarter's courtyard
  townhouses, Creole and Greek townhouses and courtyard apartments, a 2.3 m carriageway at one end
  of the front, clear of the front door and its step, with a shallow arch, keystone, barred
  fanlight and plank gates (seams, rails, studs, strap hinges, ring pulls, a wicket on some). It
  replaces the ground-floor openings it covers, and stands on the sidewalk under the half-metre
  plinth.
- Beads on the wrought-iron front fences (close level): strands slung over the top rail here and
  there, down both faces.
- The ground-floor French doors already get shutters (they count as windows).
- Garden plants (close level, every `nola-` garden): shrubs become azaleas in bloom (pink,
  magenta, white, coral), sago palms, elephant ears, saw palmetto and ferns; beds become mostly
  ferns and elephant ears with flowers between. Two new models in shrubgen.js: `Gen_ElephantEar`,
  `Gen_Sago`.

## Southern Gulf (`southern-gulf`)

- Monument signs are blank (lettering).
- Raised houses: lattice skirts between the piers.
- Ceiling fans on the porches, rocking chairs.
- Corners: `span` signals.

## Los Angeles

- **`la-flats`**
  - Palms and jacarandas are good.
  - Craftsman porches need tapered columns on stone piers.
  - Corners: `mast` signals, the LA-style blades with a block number.
  - The close level has none of the stucco walls and wrought-iron window grilles of
    Spanish-revival homes.
- **`la-downtown`**
  - Movie palaces need marquees with lettering and bulbs. Reuse googie bulbs; the board reads
    the show title from a made-up list.
  - The fire escapes exist.
  - Corners: `mast` signals.

**Re-evaluated 2026-12-16 (review shots `tests/out/review/la-*`), the build list:**
1. Movie palaces (every pack's: `laf-`, `lad-`, `chf-`, `dcr-`, `sfr-`): none has a marquee yet.
   A marquee over the sidewalk with chaser bulbs round it and a letter board on its faces with
   made-up show titles, a tall vertical blade up the front with the theatre's made-up name in
   bulbs, and a ticket booth under it at the doors. Reuses the googie bulbs and paintText.
2. The dingbat: the street front opens on a tuck-under carport (open bays between slim steel posts,
   the upper floors over them), a starburst or sparkle ornament and a made-up script name ("The
   Capri" kind) on the blank stucco above, an open stair up the side to a walkway.
3. Spanish Revival homes (bungalows, duplexes, estates, courtyard apartments): wrought-iron grilles
   over the front windows, clay-pipe attic vents under the gables, a wall lantern by the door,
   decorative tile risers on the front steps, terracotta pots at the door.
4. The Craftsman bungalow's porch: tapered square columns on clinker-brick or river-stone piers,
   a solid porch wall instead of the white balusters, exposed rafter tails under the eaves.
5. Street-name blades: the block number on every `la-` blade (reuses the Chicago grid blade, with
   LA's hundred-block numbering).
6. Later (needs the road graph): grass parkways between curb and walk.

**Built 2026-12-16 (items 1–5; `tests/la-detail.mjs`, shots `gfx-lad-*`):**
- Movie palaces (every pack's): a marquee over the sidewalk (short of the street trees' crowns,
  palms excepted) with letter boards on its three faces carrying made-up titles, chaser bulbs, a lit
  soffit; a red blade up the front with the made-up name stacked in it between rows of bulbs; a
  ticket booth beside the doors, never in front of them. The palaces lost their columned portico and
  cupola (buildings.js), which the marquee ran through. Close: `marquee`.
- Dingbats (`type.tuckUnder`, migration 85): a row of 2.7 m bays under the front from yard.js
  `Y.carportUnder` (shared with the Japanese car bays), cut as a real opening in the wall
  (`walls()` siding.hole) with a back wall, ends, ceiling, slab and wheel stops behind it; posts
  between the bays; a fascia with a made-up name in tubes; a starburst on the wall clear of the
  windows; a narrow stoop at the door, no front balconies. Close: `dingbat`.
- Spanish Revival homes (`SPANISH_RE`): iron grilles over the ground floor's front windows (collars
  and scrolls close up: `grille`), a black iron lantern by the door (the Quarter's `gaslantern`,
  `iron`), three clay pipes in each gable (`claypipes`), clay spouts through a flat roof's parapet.
  Tile risers and terracotta pots are not built.
- Craftsman porches (`type.craftsmanPorch`, every pack's Craftsman bungalows: LA, San Diego, the
  Northwest, the Midwest, New Orleans' garden district; migration 85): a knee wall in the house's
  siding under a broad cap, tapered columns (yard box `taper`) on clinker-brick or river-stone
  piers. Rafter tails are not built.
- Block numbers on every `la-` blade (the Chicago grid blade, `GRIDS`, 1000 to the mile).

## San Francisco

- **`sf-rows`**
  - The painted Victorians: their garage doors at street level, bay windows (exist), and the
    stairs to the door (exist).
  - Missing: the steep grades (the terrain is flat in the review).
  - Lamps: the Muni trolley-pole lamp, with wires overhead on transit streets.
  - Corners: stop signs (all-way, SF style).
- **`sf-downtown`**
  - The towers are good. Street level needs the brass "Path of Gold" lamp on Market-type
    avenues.
  - Corners: `post` signals.

## San Diego

- **`sd-beach`**
  - Motel walkways are good.
  - Surf shops need surfboards in a rack out front; beach cottages need outdoor showers.
  - Corners: `mast` signals.
- **`sd-downtown`**
  - Gaslamp-quarter brick fronts exist. Signs: the arch sign over the main street (a made-up
    name).
  - Corners: `mast` signals.

## Las Vegas

- **`lv-strip`**
  - Googie signs exist on the pads.
  - The big walls of the casinos are blank at street level: no porte-cochère lights, no LED
    sign boards, no casino entries.
  - Close level: a giant pylon sign with an LED screen (reuse the Tokyo screen).
  - Corners: `mast` signals with pedestrian bridges (out of scope).
- **`lv-valley`**
  - Stucco tract homes with block walls. The block walls along the arterials (exist?), rock
    yards with agave and barrel cactus.
  - Corners: `mast` signals.

## Honolulu

- **`hnl-waikiki`**
  - Lanais on the towers are good. Monument signs blank (lettering).
  - Close level: the plumeria trees, banyans on the avenue, ABC-store-style shops (generic
    name).
- **`hnl-neighborhoods`**
  - The plantation houses on posts: lattice skirts.
  - Missing: slippers by the door. Jalousie windows (louvred glass) on the older houses.
  - Corners: `mast` signals.

## Desert Southwest (`desert-southwest`)

- Strip-mall pads with big parking lots are good.
- Missing:
  - Block walls with caps along the arterials.
  - Rock yards with agave and barrel cactus in front of the houses (shown as grass and dirt
    now).
  - Misting systems under the strip canopies.
  - Covered parking (shade carports) in the lots.
- Corners: `mast` signals.

## Pacific Northwest (`pacific-northwest`)

- Firs and dark siding are good.
- Missing:
  - Gutters with downspouts on everything (rain).
  - Moss on north roofs (texture tint).
  - Coffee-stand kiosks on the arterial lots.
  - Bike racks.
- Corners: `mast` signals.

## Suburban Midwest (`suburban-midwest`)

- Missing:
  - Basketball hoops over the garage doors.
  - Lamp-post-with-mailbox at the curb (rural route) on the outer streets.
  - Storm doors on every front door.
- Corners: stop signs on the residential streets, `span` signals on the arterials.

## Jackson (`jh-town`, `jh-valley`, `jh-village`)

- Log and stone fronts, covered boardwalks and the elk-antler arch idea are all right.
- Missing:
  - Brown wooden name blades and routed-wood business signs (lettering, wood board style).
  - Hitching rails along the boardwalk in town.
  - Ranch gates with crossbars on the valley roads (the name burned in).
  - Snow-shed roofs over doors and ski racks in the village.
- Corners: `post` signals, wood-painted brown; stop signs on wood posts in the valley.

## Coastal New England (`coastal-new-england`)

- Shingle and clapboard are good.
- Missing:
  - Lobster buoys hung on shingle walls and lobster traps stacked by working sheds.
  - Window boxes; benches on the main street.
- Corners: stop signs, white wooden fingerpost signs at village crossroads.

## Northeast Colonial (`northeast-colonial`)

- Missing:
  - Black shutters with S-hooks.
  - Iron hitching posts.
  - Gas lamps on the green (the pack has no lamp style; give it 'gas').
  - Brick sidewalks.
  - Painted wooden fingerpost signs.
- Corners: post signals in black.

## Dense downtown (`dense-downtown`)

- The generic downtown.
- Missing:
  - Lamp style (give it 'cobra' on steel).
  - Bus shelters on the avenues.
  - Planters, bike racks.
- Corners: `post` signals.

## Rural farmland (`rural-farmland`)

- The main street has a covered porch row.
- Missing:
  - A grain-elevator sign.
  - A feed-store front with stacked sacks and a co-op scale.
  - Farm-to-market mailboxes on posts along the county roads.
  - A water tower with the town name (lettering).
- Corners: a flashing yellow beacon on a span wire at the main crossroads, stop signs
  elsewhere.

## Build order

1. Shared: intersections (signals, stop signs, name blades) with the four styles.
2. Shared: lettering (font, the made-up name tables, shop boards, blades, awnings, monuments).
3. Shared: shop-front close-up (roll-down gates, transoms, glass stickers), corner ramps.
4. New York City: lamps, tree guards, trash bags, brownstone doors, bodegas, canopies,
   standpipes, cellar hatches, sidewalk sheds, newsstands.
5. Then each pack in this file's order, ticking its list.
