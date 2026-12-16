# Close detail and interiors for the non-Japan packs — plan

The Tokyo and Okinawa packs now have Japanese rooms behind the glass for every trade, and a close
level of street props (vending machines, AC units and ducts, washing, signs, shutters, poles,
track) that swap in for the middle level's boxes near the camera. The other 37 regional packs
(New England, New York, Boston, DC, Chicago, New Orleans, Jackson, the ten West packs, the older
packs) never got that pass. Written 2026-12-16 at the user's request ("none of them got this level
of detail or these custom interiors"); it comes before rural Japan phase 1. No vehicle work (cars
and trains will come from a pack).

## What the audit found (2026-12-16)

Measured with a scratch audit (tests/_audit-detail.mjs: per pack, the room kinds behind each
building's glass and the close-level records near its streets) and a survey of defaults.js.

**Rooms behind the glass.** The shader's American rooms are: shelves, clothes rails, cafe, fast
food, restaurant, donuts, diner, pizzeria, antiques, boutique, marine supply, realtor, banking hall,
office, warehouse, classroom, church, and the rooms of a home. But:
- Most trades have no room of their own and show plain shelves: `salon` (36 types), `cleaners`
  (36), `takeout` (46), `liquor` (28), `phones` (16), `nails` (9), `tax` (12), `cards`, `mattress`,
  and even `pizza` (17: it is not in TRADE_USE, so a pizza-by-the-slice shop shows shelves).
  `books`, `gallery`, `gifts`, `outfitter` borrow antiques or boutique; `seafood` borrows the diner,
  `icecream` the donut shop.
- Restaurants with no trade roll a random diner, pizzeria or dining room: the New Orleans corner
  bar, the LA taquería and coffee shop, the SF café and banquet restaurant, the San Diego taco
  stand and cantina all come up as pizzerias and diners.
- `hall` maps to an office: the LA and SF movie palaces, the Las Vegas casinos (downtown, podium,
  locals') and the wedding chapel show desks and screens.
- `hotel` has no room: hotel lobbies show whatever the window size suggests.

**Close level.** American streets get the general close doors and windows (openings.js), New
Orleans' galleries (lace, rails, columns, shutters), bays, Deco crowns, blade signs and awnings.
LA Flats records only awnings and blade signs; Tokyo Station Fronts records AC units, ducts,
vending machines, washing, kanban and floor signs as well. American street furniture is thin in
the middle level too: no fire hydrants, newspaper boxes, street trash cans, parking meters on
the curb, A-frame signs, sidewalk café tables or window AC units.

## Phase A: American rooms behind the glass (every pack) - DONE (tests/us-interiors.mjs)

New window uses 30-49 (`usRoom`, the counterpart of `jpRoom`), by trade first, then by type:
- Shops: 30 salon or barber (chairs before mirrors, a wash basin), 31 nail salon (manicure tables,
  a wall of polish), 32 cleaners (a counter, the conveyor of bagged clothes), 33 liquor store
  (bottle shelves, a cooler wall), 34 phone shop (bright display tables, a wall of cases),
  35 bookshop (bookcases to the ceiling, a table of new books), 36 takeout (a counter, a lit menu
  board, a drinks fridge), 37 tax and insurance office (two desks facing the door, flags in the
  window), 38 card and party shop (racks of cards, balloons), 39 mattress store (beds on the
  floor), 40 gallery (white walls, framed pictures under spot lights), 41 fish market (an iced
  display case), 42 ice cream parlour (the dipping cabinet, a menu board); `pizza` goes to the
  existing pizzeria, `gifts` and `outfitter` keep the boutique.
- Places to eat and drink, by type: 43 bar or cantina (the back bar of bottles, neon beer signs,
  stools, a pool table), 44 taquería or taco stand (a menu board, a salsa bar, bright tables),
  45 Chinese banquet hall (round tables, red and gold, lanterns), 46 oyster bar (a marble counter,
  oysters on ice); coffee shops go to the diner, cafés to the cafe — chosen by type, not rolled.
- Halls and hotels: 47 casino floor (rows of lit slot machines, a felt table, loud carpet),
  48 theatre lobby (the concession stand, posters, red carpet), 49 hotel lobby (the desk,
  armchairs, a chandelier; the rooms upstairs are bedrooms). The wedding chapel goes to the church.
- Test tests/us-interiors.mjs: every room kind is drawn somewhere; no restaurant type with a cuisine
  rolls a pizzeria; no hall shows an office; `gfx-usi-*` shots through each kind's widest pane.

## Phase B: American street props, close up (every pack) - DONE (tests/us-props.mjs)

Built: furniture.js `streetPropsOn(seg)` (hydrants by city paint, litter cans, news-box clusters,
blue collection boxes, parking meters on parked shopping kerbs; clear of driveways, poles, lamps,
street trees, bridges, monorail stations and other roads; none in a Japanese pack), drawn plain
at the middle level in rebuildPoles (folded) and whole in close-props.js. view3d.js `usFront`
(chalkboard and white-board A-frames beside shop doors, bistro tables and chairs at cafes, bars
and restaurants, only where the front stands at the lot line and the sidewalk has room),
`windowAcs` (window units on some upstairs flat windows in the older-city packs, never behind a
fire escape) and `roofUnits` (one to four packaged or condensing units on curbs, squared to the
roof, replacing the single grey box of feature 'ac-units'). Close models: hydrant, trash,
newsbox, mailbox, meter, aframe, cafe, winac, rtu. Not built: sidewalk trash on residential
streets, newsstands, bus shelters (no bus stops in the editor yet).

Original plan:

Middle level (by the pack's street and character) plus a close model for each, folded the same way
as the Japanese props (foldGeo + cityRec): fire hydrants at the curb (every block, both sides);
newspaper and free-paper boxes at corners (downtowns, shop streets); street trash cans; parking
meters along shop curbs (downtowns); A-frame sidewalk signs before shops and cafés; sidewalk café
tables (New Orleans, SF, San Diego, Boston, NYC shop streets); window AC units in older walk-ups
(NYC, Boston, Chicago, DC rows); rooftop units on flat commercial roofs. Generic shapes only, no
real brands. Test tests/us-props.mjs (records, budget, clash audit, `gfx-usp-*` shots).

## Phase C: each pack's signature pieces, close up - DONE (tests/us-signature.mjs)

Built: mid-century roadside signs for the motels, drive-ins, donut shops and shacks of the Las
Vegas, Los Angeles, Southwest and San Diego packs (furniture.js pad signs t 'googie': a pylon, a
board with bulb borders and its word in neon tubes from a small stroke font, MOTEL / DRIVE IN /
DONUTS / EAT, then a starburst with rings, a bent arrow down to the drive, or a cloud panel; a
VACANCY box on motels; plain at the middle level, folded, whole in close-props.js googie). New
York stoops' handrails in wrought iron close up (view3d.js areaways records 'stoop-rail':
collared balusters, the turned newel with urn and ball, the curled rail end; the areaway railings
get close-city.js rail's frieze). Street furniture keeps clear of New Orleans gallery columns
(V3.galleryPosts). tests/pack-review.mjs takes a third, close-up shot on each pack's avenue
sidewalk (<pack>-close.png). Already close before this pass: SF bays (close-city bay), New
Orleans lace, rails, columns and shutters, palms (nature kit). Left for later: Honolulu jalousie
and lanai rail close models, Chicago back-porch stacks (the packs have none yet), Okinawa's bar
neon close model.

Original plan:

Pieces only one series has, drawn close: Las Vegas neon and marquee signs (bulb borders, the tube
letters), LA Googie signs and palms close, SF bay windows' sashes and the cable-car-street
details, Honolulu jalousie windows and lanai rails, Boston and NYC stoops' railings and areaway
fences, Chicago porch stacks, DC rowhouse iron. Each pack's review shots (tests/pack-review.mjs)
gain close views.

## Order

A, then B, then C; each phase: build, test, look at every shot, suite, push, shots to the user.
Then rural Japan phase 1 (RURAL_JAPAN_PACKS_PLAN.md).
