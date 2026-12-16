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
