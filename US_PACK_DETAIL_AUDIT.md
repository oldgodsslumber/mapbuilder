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
    federal-style frontages. *(Planters: round cast-stone bowls on the wide walks, built 2026-12-17.)*
  - Corners: `post` signals.
- **`dc-federal`**
  - The monumental stone buildings are blank at street level. They need bronze doors, stone
    steps with cheek walls, a flagpole on each building's front, and security bollards.
    *(Bronze doors in a limestone surround up a granite flight with cheek walls: built 2026-12-17. The flagpoles and bollards already existed.)*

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
- Cobra-head street lights (every `post: 'cobra'` pole, not only LA's): the plain post folds away
  up close and a detailed one takes its place: a base with bolt covers, a round tapered shaft with a
  handhole, a curved arm, a clamp, a rounded shell head with a lens rim, and a photocell. It is the
  same height and reach as the plain one.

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

**Re-evaluated 2026-12-16: resolution, textures and normal maps** (the user's request: "audit the
assets for the high res, textures and normal maps"). Shots: `tests/out/review/sf-*.png` (pack
review) and `tests/out/sfm-*.png`. The `sfm-*` shots are close-ups of every wall and roof material
the two packs build, plus bays, cornices, stairs, bases and tower feet, at 2-7 m in Better GFX.

What the packs build (a 4-area test map): sf-rows walls are wood siding 244, stucco 87,
brick 54, shingle 18; roofs are membrane on 344 of 404 (flat), then asphalt shingle, clay tile,
slate. sf-downtown walls are brick 53, concrete 28, stone 19, glass 7, terra-cotta 7, granite 4;
every roof is membrane.

*Wrong, fix first:*
1. **Stone bases are river rock.** Every `type.stoneBase` draws the `fieldstone` row (view3d
   walls, `stoneN`). Since the Jackson pass that row is domed river rock. So SF's glass towers,
   department stores, hotels, Beaux-Arts offices and Nob Hill apartments stand on cobbles, and so
   does every other pack's stone-based type. A city base should be dressed granite (or limestone);
   fieldstone/river rock only where the pack asks (Jackson's, a mountain pack's).
2. **Queen Anne shingle reads as cinder block.** The `shingle` row shows as grey rectangles in
   courses, with no butt shadow or stagger at 2 m (`sfm-rows-shingle`). San Francisco's shingle
   walls want staggered cedar shingles, and fish-scale (half-round butts) in gables and bay panels.

*Resolution and relief (the sheet and the shader):*
3. **Wood siding** (244 buildings, the pack's face): the laps read, but the knots are dark flecks
   scattered like dirt, and on pastel paint they look like grime (`sfm-bay-cornice`). Painted
   siding should show the paint: knots only as faint bumps under it, a crisp shadow under each lap
   (a deeper lap step in the normal map), and fine brush grain. Bare-wood grain stays for stained
   wood (Jackson). It wants a painted-wood variant of the WOOD table: low tone, relief kept.
4. **Concrete foundations and garage bases** (most rows sit on one): big smooth panels with a
   seam every ~1.2 m and a few dots, blurry at 2 m (`sfm-rows-shingle`, `sfm-stairs`). They want
   board-formed concrete: faint horizontal board lines with grain, tie-hole dots in a grid, and
   the surfaces' concrete texture (sand grain, pores) at full strength.
5. **Ashlar foundations** (the Italianate rows' grey block plinths, the rows' stucco plinths):
   blocks about 0.6 m with flat faces and dark joints, cartoon-like. They want rock-faced blocks
   (a pitched face) or tooled faces, thinner joints and stone grain.
6. **Downtown stone and granite** (the crowned towers, the department store): the same flat grey
   blocks with dark grout. They read as CMU (`sfm-dt-stone`, `sfm-dt-granite`). Granite wants a
   speckle (feldspar/mica flecks in tone), polished vs flamed faces, tight joints, and rustication
   (deep V joints) on the base floors. Sandstone/limestone wants a warm grain with bedding lines.
7. **Terra-cotta** (the Edwardian hotels): flat tan blocks. San Francisco's is glazed cream
   terra-cotta: a slight sheen, crazing, and units with moulded edges. At minimum it needs the
   glaze (a specular lift in the shader for that row) and pillowed unit edges in the normal map.
8. **Board-formed vs cast concrete downtown** (the parking garage): the pores are large regular
   dots. Bug holes should be small and few; the spandrels want form-tie dots and a
   panel seam.
9. **Membrane roofs** (344 + every downtown roof): flat colour, no texture. Real flat roofs show
   seams every ~1 m (lapped sheets), ponding stains, gravel ballast on some, the parapet's
   coping cap, drains and walk pads. Most of what a viewer sees from SF's hills is these roofs.
10. **Glass curtain walls**: flat panes with a sky tint; no spandrel panels between floors, no
    mullion caps, no reflection variety (every pane the same). They want a spandrel band per
    floor (fritted or opaque glass), pane-to-pane tint and flatness variation (the faint warp
    that makes towers read as real), and mullion caps in relief.

*Missing geometry (the San Francisco look; the textures above alone won't give it):*
11. **Victorian cornices** are plain boxes (`sfm-bay-cornice`). The Italianate rows want paired
    scroll brackets under a deep cornice, a frieze panel and dentils; the Stick rows square
    brackets; the bays a cornice of their own.
12. **Window surrounds**: plain flat casings. They want hoods: Italianate segmental or pedimented
    hoods on brackets, Stick flat hoods with incised boards, Queen Anne spindles at the gable.
13. **Bay panels**: the panels under each bay window are bare siding. They want recessed panels
    or fish-scale shingle.
14. **Front stairs**: plain grey boxes, smooth (`sfm-stairs`). SF stairs are wood or terrazzo
    with nosings, a newel post and a turned balustrade (the closed ones stucco with a cap).
15. **Quoins and corner boards**: Italianate rows have wood quoins, Stick rows corner boards
    with chamfers. There are none.

*Fine as they are:* brick (rows and downtown: crisp courses, relief), stucco (a good fine
grain), the asphalt and concrete street surfaces, the hydrant's blue bonnet, the bay geometry.

*Proposed order:* 1 and 2 (bugs), then 3-4 (the most surface on screen), 9 (the roofs from the
hills), 6-7 and 10 (downtown), then the geometry 11-15 as a Victorian trim kit, its parts reusable
by NOLA's and Boston's rows.

**Built 2026-12-16 (items 1-9; shots `sfm-*` from the scratch script, not in the suite):**
- Stone bases: a city `stoneBase` is dressed granite (the `granite` row). River-rock
  `fieldstone` stays only where the pack's garden is `mountain` (Jackson).
- Shingle: a new `cedar` painter for the `shingle` row. It lays staggered cedar shingles in 13 cm
  courses, each with fibres, a keyway, a butt lip and a shadow band, and fish-scale rounds on
  courses 3-7 of each storey. Its relief comes from the same seed.
- Painted siding: the WOOD shader's grain now follows the paint's darkness (`woodAmp`), so pale
  paint carries almost none. The `wood-siding` painter keeps the knots out of the tone: faint
  streaks, and a lip, shadow and fade on every 16 cm lap.
- Foundations: two new sheet rows, `formed-concrete` and `ashlar-base` (view3d FOUND).
  - `formed-concrete`: 15 cm board courses a shade apart, grain streaks, a grout lip at each
    joint. No tie holes: the user pointed out a house foundation does not show them (they read as dark pits), so they came out of this row and the plain `concrete` row.
  - `ashlar-base`: rock-faced granite. Each block swells inside a dressed margin, with lit
    arrises and salt-and-pepper grain.
- Downtown: the `stone` row gets a fine grain and tooling strokes. `granite` gets mica and
  feldspar flecks. `terra-cotta` gets glaze crazing and a soot line under each unit. `concrete`
  pours each form panel a shade apart, with small, faint bugholes.
- Membrane roofs: geometry on every flat roof except mud, Okinawan and terrace roofs
  (`membraneRoof`).
  - Welded seams every 3 m, laid along the roof's longest edge.
  - A patch or two of newer membrane.
  - Drains: one per 200 m², each a damp sump round a cast ring with a domed strainer.
- Shop windows (the user: "the windows look like they're sitting too low"): storefront glass
  started 0.35 m over the floor, nearly on the sidewalk behind a 0.3 m plinth. It now starts at
  `STORE_SILL` = 0.55 m, and its height is capped to fit the storey.
- Found on the way: on a sunk street, the walker's and placed objects' ground was still the old
  ground height. Scooters stood 12 cm over the road and could not climb the curb.
  `meshGroundAt` now returns the roadway inside a curbed street's curbs (`sunkAt`, 32 m buckets).

**Built 2026-12-16 (item 10 and the Victorian trim kit, items 11-15; `tests/sf-trim.mjs`, shots
`gfx-sftrim-*`):**
- Curtain walls: each building's panes sit in slim mullions (dark bronze, black or clear
  anodized; frame 9 cm, not the 22 cm painted frame). Each pane mirrors the sky a little tilted and
  a shade apart in tint (shader `tint` term on h3, h4, h6). The `glass` wall row is now a spandrel:
  panels a shade apart, a fine frit, mullion caps every 1.6 m and a lit transom at each floor.
- The kit (view3d `VICTORIAN` maps type ids to a kit; New Orleans' and Boston's rows can join by
  id):
  - Italianate: bracketed hoods, with a pediment on about half the windows; a frieze, dentils and
    paired scroll brackets under the cornice; wood quoins up the front corners.
  - Stick: flat hoods over an incised board, square grooved brackets, wide chamfered corner boards.
  - Queen Anne: flat hoods and corner boards.
  - Edwardian: modillions over a dentil row.
  - Every kit but the Edwardian: a raised panel under each street-facing window, bays included.
  - Stoops (`victorianStair`): a nosing on every tread, a capped newel at the top and foot each
    side, and a handrail down each side on balusters.
  - Brackets and dentils skip the bay (a section's footprint), the frieze stops above the top
    floor's hoods, and quoins skip any opening.

**Stoop landings (2026-12-16; the user: "those stair landings have no railings, is that how
they're made?"):** no. A front stoop's landing 0.75 m or more up now gets a rail along both sides
back to the wall and a newel post at each front corner; the flight's rails run on from those posts.
Its underside is a trim-framed lattice skirt, not open posts (yard.js `highStoop`, view3d
`V3.stoopRail`). Not on New York areaway stoops (their own iron rails) or Chicago brick cheek-wall
stoops.

**Re-evaluated 2026-12-16: model resolution (the geometry, not the textures).** Items 1-10 above
were surfaces. The user meant the models themselves. What the close level (within about 80 m,
CLOSE_DETAIL_PLAN.md) already rebuilds: trees, plants, doors, window sills and head caps, glazing
bars, furniture, street details. The building shells get nothing extra at any distance:
- G1. **Windows sit on the wall, not in it.** Every window is an instanced flat plane: the frame
  4 cm proud of a flat wall, the glass 7 cm proud, so the glass is in front of the frame and
  nothing is recessed. A real sash sits about 10 cm back inside its casing. Fix: make the instanced
  window shape a casing ring with jamb sides and the glass set back behind it. It is one shared
  instanced shape, so every window on the map gains depth for little cost.
- G2. **Mouldings are stacked boxes.** Cornices, belt courses, water tables, sills, hoods and
  the new frieze are rectangles. Fix: a `moulding()` helper that sweeps a profile (crown, ogee,
  cove, bead) along a ring or a run, used for cornices and window heads, at the close level at
  least.
- G3. **Round things are faceted.** 8-sided cylinders in 24 places, 6-sided in 13; columns are
  14-20-sided lathes. Fix: double the sides and smooth the normals at the close level.
- G4. **Posts, newels and balusters are square boxes.** Victorian porch columns, newels and
  balusters are turned. Fix: lathe profiles at the close level.
- G5. **Bays have no cornice of their own** (audit item 11, not built) and no colonettes at the
  angled corners. Fix: both.
- G6. **Roof edges are thin boxes**: fascia and rake boards with no crown moulding, no shingle
  courses at the eaves, a box for a ridge cap. Fix: a crown at the eaves and stepped courses along
  the near edge, at the close level.
- G7. **Curbs and step edges are hard 90° corners.** Fix: a rounded or chamfered curb top.
Not here: trees and vehicles come from packs; siding laps are fine as normal maps behind the
corner boards.

*Proposed order:* G1 (largest visible gain, everywhere), G2, G5, G4, G3, G6, G7.

*Built 2026-12-16 (G1-G7):* G1 a casing ring with jambs round every sided-wall window
(`casingMesh`, one instanced shape; the glass reads 13 cm back). G2 `moulding()` sweeps a profile
round a mitred ring: full cornices are a bed moulding, cove, soffit and ogee crown. G5 turned
colonettes up each canted bay corner (`bayColonettes`; bays already took the flat-roof cornice).
G4 the Victorian stoop's rails, balusters and newels fold away near the camera and close-props.js
`vicStair` turns them. G3 `Geo.sn`: smooth normals on every cyl/lathe of 8+ sides (no stripes).
G6 a crown on the fascias, a thick roofing edge, shingle butts up the eaves, ridge and hip caps
(`roofCaps`). G7 the kerb's top edge rounded over 3 cm.
*Street objects (same day):* hydrant, can and meter at higher segment counts; kerbside house
mailboxes on posts by each drive (furniture.js 'postbox', KERB_MAIL packs; close-props `postbox`).
Street-tree pits were never seen (0.7 m under the trunk's flare): now 0.9-1.5 m, and a pit tree's
close model narrows so its flare stays in the earth; the back-yard fence's cut steps behind any
yard tree on it. Still to do: storm drains at the kerbs, manholes, benches and bus stops.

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

### Las Vegas re-evaluation (December 2026)

Shared with the Desert Southwest (reused as is):

- Desert yards (`biome.garden 'desert'`) on the Strip's side streets too, not just the valley
  (migration 86 → 87). This brings shade canopies over its parking.
- Swamp coolers on the Strip's block ranches, duplexes and fourplexes (`COOLERS`).
- Stucco chimneys (`DESERT_CHIMNEY_RE` now takes `lvs-`).

Vegas's own:

1. Casino pylons by the street at the resort towers, podiums and locals casinos (pad sign
   `t 'casino'`). Each has two clad legs with chaser bulbs, a video screen showing a sunset and the
   line of the day, a name cabinet with bulbs and the made-up name in neon, a gold stepped crown
   and a spire. The halls get a parking lot of their own (`type.parking`), and street and lot
   trees keep clear of the pylon.
2. Downtown casinos wear the movie palace's marquee and blade, wider and gold-trimmed, with the
   games and the buffet on the boards. The generic hotel roof sign now carries the name in
   channel letters in every pack: the casino's own name downtown, HOTEL elsewhere.
3. Wedding chapels have a white steeple with a louvred belfry in place of the pyramid cupola,
   always present. Out front there is a small parking lot with a neon heart sign (made-up name,
   WEDDINGS, OPEN 24 HRS).
4. Pawn shops have bars over the front windows and a roof sign: PAWN in neon, the line under it,
   and three gold balls on a bracket.
5. Casino halls lose the civic cupola.

Built (2026-12-16): all of the above, `tests/lv-detail.mjs`.

## Honolulu

- **`hnl-waikiki`**
  - Lanais on the towers are good. Monument signs blank (lettering).
  - Close level: the plumeria trees, banyans on the avenue, ABC-store-style shops (generic
    name).
- **`hnl-neighborhoods`**
  - The plantation houses on posts: lattice skirts.
  - ~~Slippers by the door~~ (built 2026-12-17). Jalousie windows (louvred glass) on the older houses.
  - Corners: `mast` signals.

## Desert Southwest (`desert-southwest`)

- Strip-mall pads with big parking lots are good.
- Missing:
  - Block walls with caps along the arterials.
  - Rock yards with agave and barrel cactus in front of the houses (shown as grass and dirt
    now).
  - ~~Misting systems under the strip canopies.~~ Built 2026-12-17.
  - Covered parking (shade carports) in the lots.
- Corners: `mast` signals.

**Re-evaluated 2026-12-16 (shots `tests/out/review/desert-southwest*.png`):**

The strip malls, the mast signals and the block walls out back read right. Up close, the yards
and the adobe don't: a Phoenix or Tucson street reads as a desert street because of its front
yards, and those are now bare dirt with the Midwest's green cone shrubs.

1. Desert front yards (`biome.garden: 'desert'`, garden.js) replace lawn beds and green shrubs:
   - decomposed granite across the front, in pieces round the walk and the drive;
   - a dry wash of river rock;
   - two or three boulders;
   - agave, barrel cactus, prickly pear, yucca, ocotillo, and lantana mounds in flower;
   - a saguaro on the roomier lots.
   They all reuse the garden prop pipeline (new prop kinds, drawn in view3d's garden loop). The
   close level adds the barrel and saguaro ribs, the agave's leaf tips and the paddles' pads.
2. Pueblo Revival and Sonoran adobe (`dsw-pueblo-revival`, `dsw-sonoran-row`,
   `dsw-casita-duplex`, `dsw-adobe-office`):
   - vigas: round beam ends out through the wall under the parapet;
   - canales through the parapet (reuse spanishFront's);
   - the parapet's top softened (a rounded cap);
   - a rounded kiva chimney.
   - Territorial (`dsw-adobe-office`): brick coping along the parapet and white trim heads over
     the windows.
3. Stucco chimneys: in this pack, a stucco stack in the wall colour with a tile cap, not red
   brick.
4. Swamp coolers: on the older ranches (`dsw-block-ranch`, about half the tile ranches), a
   louvred evaporative cooler box on the roof with its duct down; on flat roofs, a packaged unit.
5. Parking shade: steel shade canopies over rows in the big-box and strip lots; misting rings
   under the strip canopies (close level).
6. Later: grass-free parkways (gravel strips at the curb, not lawn).

**Built 2026-12-16 (items 1–5; `tests/dsw-detail.mjs`, shots `gfx-dswd-*`):**
- Desert yards (`biome.garden: 'desert'` on `desert-southwest` and `lv-valley`, migration 86,
  garden.js `desertYard`). Out front:
  - decomposed granite (`dg` or `dg-rose`) in pieces round the walk, the drive and the bicycles;
  - on about half, a dry wash of river rock, its bed and cobbles, with boulders at its ends;
  - agaves, barrel cactus clumps and lantana in flower along the house;
  - out in the yard a prickly pear (pads on pads, some with fruit), a yucca, an ocotillo (red
    tips in spring) or more boulders;
  - a ribbed saguaro with arms on the roomier fronts.
  Out back, a few of the same along the back wall. No lawn beds, green shrubs, hedges or pickets:
  the estates' walls are block, stone or iron. All are drawn whole at the middle level (ribs,
  leaves, pads), so there is no separate close version.
- Adobe (`puebloFront`):
  - vigas along the front and sides of the Pueblo Revival houses and casitas, clear of windows
    and porch roofs;
  - clay canales (open channels) on those and on the Sonoran rows;
  - the soft parapets rounded over (`adobeCoping`);
  - a kiva chimney from a front corner where the house has a chimney.
  - The Territorial office: brick coping with a dentil course, and white pediments over its front
    windows.
- The desert packs' chimneys on pitched roofs: stucco in the wall colour, with a crown and a tile
  hood on posts (`stuccoChimney`).
- Swamp coolers (`COOLERS`): on the block ranches, about half the tile ranches, some casitas and
  Sonoran rows. A louvred box on a steel stand on the back slope (clear of the chimney), or toward
  the back of a flat roof, with a duct down. The close level draws the louvres (`cooler`).
- Parking shade (furniture.js `shadeRows`, desert packs): a steel deck on T-frames over most runs
  of five stalls or more. Its posts stand on the stall lines between cars; the ends keep clear of
  the islands' trees, and no canopy goes over a light pole.

## Pacific Northwest (`pacific-northwest`)

- Firs and dark siding are good.
- Missing:
  - Gutters with downspouts on everything (rain).
  - ~~Moss on north roofs (texture tint).~~ Built 2026-12-17 as a flat tint.
  - Coffee-stand kiosks on the arterial lots (the `pnw-espresso-stand` type).
  - ~~Bike racks.~~ Built 2026-12-17.
- Corners: `mast` signals.

## Suburban Midwest (`suburban-midwest`)

- Missing:
  - Basketball hoops over the garage doors.
  - ~~Lamp-post-with-mailbox at the curb~~ Built 2026-12-17 (a quarter of the kerbside mailboxes).
  - ~~Storm doors on every front door.~~ Built 2026-12-17 (three in four; farm houses too).
- Corners: stop signs on the residential streets, `span` signals on the arterials.

## Jackson (`jh-town`, `jh-valley`, `jh-village`)

- Log and stone fronts, covered boardwalks and the elk-antler arch idea are all right.
- Missing:
  - Brown wooden name blades and routed-wood business signs (lettering, wood board style).
  - ~~Hitching rails along the boardwalk in town.~~ Built.
  - ~~Ranch gates with crossbars on the valley roads (the name burned in).~~ Built.
  - ~~Snow-shed roofs over doors and ski racks in the village.~~ Built 2026-12-17.
- Corners: `post` signals, wood-painted brown; stop signs on wood posts in the valley.

**Re-evaluated 2026-12-16 (shots `tests/out/review/jh-*.png`):**

The close-level kit was the generic city's, and the stone bases didn't read as Jackson's:

1. Street corners kept a green slatted city can. Jackson's are bear-proof: timber-clad steel bins
   with a latched hood.
2. Hydrants are bare. In snow country each carries a marker rod with a flag, so the plough and the
   fire crews find it.
3. Monument and pylon signs are blank lit panels. The town's sign code wants routed wood: a
   dark-stained board on log posts, the name cut in and painted cream.
4. Log cabins have red brick chimneys. Jackson's are river rock.
5. Yards have clipped hedges, pickets and cone shrubs. They should be buck-and-rail and split rail,
   sagebrush, juniper, wildflowers and boulders.
6. The lodge's porte-cochère stands on square painted posts. It should be log columns on stone
   piers under a gable.
7. The fieldstone bases are a flat polygon pattern that reads as crazy paving. They should be
   river rock: rounded, packed, domed.
8. Porch roofs are flat colour, with no seams or shingles.

**Built 2026-12-16 (`tests/jackson-detail.mjs`, shots `gfx-jhd-*`):**
- Bear-proof cans (furniture.js `SNOW_RE`, close-props.js `bearCan`): vertical timber slats round
  a steel bin, steel bands, a hood with a lip and a recessed latch, on a concrete pad.
- Snow-marker rods on every hydrant (`o.flag`): a red fibreglass rod clamped to the barrel, a
  reflective band and an orange flag at the top.
- Routed signs (furniture.js `routedSigns`, close-props.js `routedSign`): every lot's monument or
  pylon becomes one. Two log posts with checks on a river-rock planter, the board hung on iron
  straps, the made-up name (valley words, `JH_WORDS`) over the trade, a routed rule between, and a
  shingled gable cap. A pylon's spot gets taller posts.
- River-rock chimneys (view3d `rockChimney`): a broad stack in the fieldstone row, a concrete crown
  and a black spark arrester.
- Mountain yards (`biome.garden: 'mountain'`, migration 89; garden.js): buck-and-rail, split rail,
  board fences and the odd stone wall, never hedges, pickets or white rail. Sagebrush and juniper
  shrubs, wildflower beds, and a boulder or two out front with sage or a flowering clump beside.
- The porte-cochère in Jackson: log columns on river-rock piers with a cap, log beams, and a gable
  of the house's roofing out over the drive.
- River rock (view3d `rubbleStone`, shared by the sheet and the shader): each stone a dome of its
  own size nearly filling its cell, so neighbours press together, in a paraboloid relief that rises
  gently from the rim. Coral stone uses the same shape.
- Boulders (view3d `boulder`) are lumpy faceted rocks, not stacked boxes: the yards' and the desert
  lot islands'.
- Porch roofs carry the house's roofing, mapped in true metres (slopeFace), in every pack.

**Built 2026-12-16, second round:**
- Hitching rails (`biome.hitchRails` on jh-town, migration 90; furniture.js streetProps,
  close-props.js `hitch`): a peeled log rail on two log posts at the kerb of the town square's shop
  streets, about one a block, with iron tie rings. They are placed before the meters, which make
  room for them.
- Ranch gates (`biome.ranchGate` on jh-valley, migration 90; garden.js, close-props.js
  `ranchGate`): on about three in ten wide valley lots with a deep front yard, a log post each side
  of the drive on stone collars, with a log beam 4.6 m up on knee braces. The ranch's made-up name
  (`RANCH_NAMES`, never a real ranch) is routed on a board hung on chains. The front buck-and-rail
  fence runs up to the posts. The middle level draws the plain posts, beam and board in the plant
  layer, which folds away where the close level takes over.
- Wood texture. Close up, the close-level props carry a wood fibre: close-props.js `wood()` marks
  what it lays with the fibre's direction, and closeup.js `woodFibre` draws streaks and late-wood
  lines, stronger on dark wood. That covers the ranch gate, the hitching rail, the routed sign
  (posts, board, shingles, ridge) and the bear-can slats. Yard fences (board, split rail,
  buck-and-rail; not the painted white ranch rail) now draw their rails, posts and legs from two new
  sheet rows, `wood-grain` and `wood-post`, through view3d `woodBar`. That gives them the sheet's
  streaks and knots and the buildings' close-up wood fibre, with the grain along each piece. Board
  fences take the board-and-batten row. Far tiles keep the plain pieces.
- Shadows of thin things (the hitching rail's posts, fence legs, meters) started well clear of
  their feet. The sun's depth bias was a fixed share of the shadow camera's depth range (over a
  kilometre), about 0.4 m in the world. It is now held to 4 cm (view3d, after the shadow camera is
  fitted).
- The lodge's balcony brackets landed their feet on the windows of the floor below. balconies() now
  runs after the windows are laid and slides each bracket off any window to the nearer gap.
- ~~Still to do: snow-shed roofs over doors, and ski racks in the village.~~ Built 2026-12-17 (GUIDE_7_8_AUDIT.md, third pass).

## Coastal New England (`coastal-new-england`)

- Shingle and clapboard are good.
- Missing:
  - Lobster buoys hung on shingle walls and lobster traps stacked by working sheds.
  - Window boxes; benches on the main street.
- Corners: stop signs, white wooden fingerpost signs at village crossroads (fingerposts built 2026-12-17).

## Northeast Colonial (`northeast-colonial`)

- Missing:
  - Black shutters with S-hooks.
  - Iron hitching posts.
  - ~~Gas lamps on the green~~ and ~~brick sidewalks~~: built 2026-12-17 (migration 92).
  - ~~Painted wooden fingerpost signs.~~ Built 2026-12-17.
- Corners: post signals in black.

## Dense downtown (`dense-downtown`)

- The generic downtown.
- Missing:
  - ~~Lamp style~~ (cobra on steel, migration 92), ~~bike racks~~: built 2026-12-17. Bus shelters stand on the wide shopping streets.
  - ~~Planters.~~ Built 2026-12-17.
- Corners: `post` signals.

## Rural farmland (`rural-farmland`)

- The main street has a covered porch row.
- Missing:
  - ~~A grain-elevator sign.~~ Built 2026-12-17 (lettered bins on a real elevator).
  - ~~A feed-store front with stacked sacks and a co-op scale.~~ Built 2026-12-17.
  - Farm-to-market mailboxes on posts along the county roads.
  - ~~A water tower with the town name (lettering).~~ Built 2026-12-17.
- Corners: a flashing yellow beacon on a span wire at the main crossroads (built 2026-12-17), stop signs
  elsewhere.

## Build order

1. Shared: intersections (signals, stop signs, name blades) with the four styles.
2. Shared: lettering (font, the made-up name tables, shop boards, blades, awnings, monuments).
3. Shared: shop-front close-up (roll-down gates, transoms, glass stickers), corner ramps.
4. New York City: lamps, tree guards, trash bags, brownstone doors, bodegas, canopies,
   standpipes, cellar hatches, sidewalk sheds, newsstands.
5. Then each pack in this file's order, ticking its list.
