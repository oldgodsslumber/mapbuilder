# Furniture needs of the US regional packs (2026-12-17)

What each US pack needs from the furniture catalog (FURNITURE_GUIDE.md) beyond the generic
families, so that the enterable interiors (restaurants and shops with big windows and counters,
guide section 11) can be rolled from the catalog. Homes, offices and upper floors stay painted.

**Sources.** The trades come from the data: each pack's building types (`fills[].biome`) and their
`trades` weights in js/defaults.js, and the room each one gets today (`usRoom` / `roomUse`,
js/view3d.js around line 7519; room numbers as in INTERIORS_AUDIT.md). Generic types with no biome
(corner shop, donut shop, hotel, parking garage) serve dense-downtown. Plan docs add trades the
data doesn't carry yet (NYC deli, NOLA po-boy shop, Boston package store, and so on).

**Marking.** Plain text = in the data or the pack plan. **(s)** = my suggestion: a believable piece
for that trade and place that is in neither.

Families named as in the guide: 6.1 floors, 6.2 chairs and stools, 6.3 tables, 6.4 counters,
6.5 bars, 6.6 booths, 6.7 clothing racks, 6.8 vending, 6.9 ATMs, 6.10 arcade, 6.11 alcohol.
NEW = a family the guide doesn't have.

## 1. Summary table

| Pack group (packs) | Enterable trades in the data (room) | Regional pieces needed | Covered by |
|---|---|---|---|
| Nationwide: dense-downtown | Generic only: corner shop, donut shop (10), fast food (6), hotel lobby (49) | None regional | Generic families + the generic gaps (section 4) |
| Rural farmland (rural-farmland) | Town café (11 diner), country store, discount variety, Main Street block (general, cleaners, salon, takeout, tax, cards), opera house (48), county hotel (49), town bank (17), gas/convenience, fast food | General-store counter with candy jars, pickle and cracker barrels (s), wood stove (s), diner pie case, enamel-top or laminate tables, teller grille, concession stand at the opera house | 6.4 counter options; NEW bulk goods; NEW hearth; 6.4 teller grille |
| New England coast: coastal-new-england, northeast-colonial | Seafood shack (46), seafood restaurant (46), ice cream stand (42), general store, village shops (gifts, gallery, books, outfitter, chandlery), inn (7), harbor hotel (49), antiques (13), marine (15), realtor (16), bank hall (17) | Lobster tank, walk-up order window, picnic tables (already outdoor props), Windsor and captain's chairs, nautical wall gear (buoys, oars, rope), wood stove (s), dipping cabinet | NEW live tank; 6.4 window option; 6.3 picnic option; 6.2 back options; NEW wall decor; NEW hearth |
| Boston: bos-brick-rows, bos-three-deckers, bos-downtown; classic-northeast-urban | Diner (11), pizza (12), takeout, North End shops (pizza, takeout, ice cream, seafood 41), liquor, salon, nails, cleaners, gallery, books, theatre block, department stores, hotels | Pizza deck oven and slice case, North End pastry case and espresso bar (plan: bakery, pastry, café), package-store counter behind plexiglass (s), fish-market ice case; pub and oyster bar are **not** in the data (s) | NEW food equipment; 6.4 case and barrier options; 6.5 if pubs are added |
| New York: nyc-brownstone, nyc-outer-boroughs, nyc-manhattan-towers | Corner stores and shop rows (general, pizza, cleaners, takeout, salon, liquor, phones, nails, books), diner (11), cast-iron stores (gallery, books, outfitter), savings bank (17), hotel | Bodega counter (overhead cigarette and lottery rack, plexiglass, scratch-off case), deli case with slicer (plan: deli), pizza-by-the-slice (deck oven, slice warmer, wall standing rail), laundromat washers (plan: laundry), teller grille | 6.4 options; NEW food equipment; NEW laundry machines; 6.3 standing rail |
| Washington DC: dc-rowhouse, dc-downtown, dc-federal | Corner stores, carry-outs (takeout is 2–3 weight), cleaners, salon, liquor, rowhouse restaurant (7, front patio), movie theatre (48), convention hall (48), refreshment pavilion (ice cream, gifts, takeout), museum café (50), market-hall restaurant (7), museum (40), hotels | Carry-out barrier with a lazy-susan pass-through (s, DC carry-outs), cafeteria tray-rail line at the museum café (s), kiosk window and souvenir spinners at the pavilion, concession stand, market-hall stalls | 6.4 barrier and tray-rail options; 6.4 window; NEW wall decor (spinner racks are 6.7 option) |
| Suburban Midwest (suburban-midwest) | Custard stand (42), family restaurant / supper club (7), tavern and grill (43), sit-down restaurant, strip plaza (salon, pizza, nails, takeout, tax, liquor, cards, mattress), mall, big box, roadside hotel | Supper-club horseshoe booths and island bar (s), relish-tray dressing (s), sports-bar TVs, pool table, darts, high-tops; custard walk-up window and soft-serve machines | 6.6 U booth; 6.5 island option; NEW bar games; NEW wall decor (TV); NEW food equipment |
| Chicago: chi-flats, chi-bungalow, chi-loop | Corner tavern (43), store-and-flats and taxpayers (general, liquor 3, takeout, cleaners, salon, pizza, tax), movie palace (48), department stores, supermarket, River North galleries, grand hotel | Tavern back bar with mirror, shuffleboard table and darts (s), jukebox (s); hot-dog stand counter with steamer and standing rail (s, takeout); deep-dish pizzeria (pizza is in the data; deep-dish pans are dressing (s)); package-goods counter behind plexiglass (liquor weight 3) | 6.5 ornate back bar; NEW bar games; 6.10 jukebox; NEW food equipment; 6.4 barrier |
| Gulf and New Orleans: southern-gulf, nola-quarter, nola-shotgun, nola-garden | Corner bar and Creole bar (43), seafood restaurant (46), barbecue joint (36), snowball stand (42), corner stores (general, takeout, liquor; plan: po-boy shop), Quarter shops (gifts, antiques, gallery, books, ice cream, boutique), market hall (seafood 41), hotels | Bandstand with upright piano, drum kit, upright bass, mic stands (s for the bar types); ceiling fans; wrought-iron courtyard chairs and tables; po-boy counter (deli case, bread rack); BBQ: picnic tables inside, roll-paper holder, pit smoker (s); snowball: shaved-ice machine and syrup bottle rack | NEW stage and instruments; NEW ceiling fixtures; 6.2/6.3 wrought-iron frame; NEW food equipment; 6.3 picnic |
| Jackson Hole: jh-town, jh-valley, jh-village | Saloon (43), false-front and Western blocks (gallery, outfitter, general, gifts, books, ice cream), roadside café (11), trading post (general, outfitter, gifts), feed and tack store, lodge, motel, resort, slopeside hotels (49), ski rental and shop (outfitter 6), village shops (outfitter 5) | Saddle bar stools, log or burl bar front, ornate back bar, antler chandelier, mounted elk head, log and Adirondack chairs, river-rock fireplace, poker table (s), ski and snowboard racks, boot-fitting bench, tuning bench, hat wall and boot shelves, saddle stands and tack wall, feed sacks on pallets, barrels | 6.2 saddle seat + log frame; 6.5 log front; NEW ceiling fixtures; NEW wall decor; NEW lounge seating; NEW hearth; NEW gear racks; 6.7 options; NEW bulk goods |
| Desert Southwest (desert-southwest) | Taco shop (44), Mission-style restaurant (7), resort hotel (49), strip plaza, fast food, big box | Equipal barrel chairs, painted tile (Talavera-style) counter fronts and table tops, salsa bar, kiva fireplace and adobe banco (s), carved Mission chairs, wrought-iron and tin pendants, trompo and plancha | 6.2 NEW kind equipal; 6.4 tile pattern; NEW hearth (banco = built-in bench option); NEW food equipment |
| Las Vegas: lv-strip, lv-valley | Downtown casino, resort tower, casino podium, locals' casino (47), wedding chapel (5), pawn shop (general, phones, cards, liquor), motels, strip plaza | Slot machines in banks, blackjack, craps, roulette and poker tables, cashier cage, casino stools, bar-top video poker, showroom stage (s), pawn jewelry cases and guitar wall, chapel pews and arch | NEW slot machine; NEW gaming table; 6.4 cage option; 6.2 casino style; 6.5 bar-top screens; NEW stage; 6.4 showcase |
| Pacific Northwest (pacific-northwest) | Drive-through espresso stand (10), brewpub (43), mixed-use shops (general, takeout, salon, phones, cleaners), restaurant, strip plaza, big box | Espresso machine and grinder, pastry case, tap wall of 12–40 handles, brite tanks behind glass (s), long communal and live-edge tables, barrel tables, picnic tables (s) | NEW food equipment; 6.5 tap wall option; NEW brewing tanks (or wall decor); 6.3 slab top and barrel base |
| Los Angeles: la-flats, la-downtown | Mid-century coffee shop (11), taquería (44), mini-mall (general, takeout, salon, cleaners, phones, liquor), boulevard blocks, movie palaces (48), department stores, grand hotel, bank hall (17) | Googie coffee-shop counter (boomerang laminate, terrazzo floor; both exist), taquería trompo and plancha, aguas frescas jars, salsa bar, concession stand, donut case (s); juice bar is **not** in the data (s) | 6.4 options; NEW food equipment; 6.4 condiment bar |
| San Francisco: sf-rows, sf-downtown | Café row (50), Chinatown shops (general, gifts, takeout, seafood 41), banquet restaurant (45), corner stores, neighborhood theater (48), hotels, department store | Banquet rounds with lazy susans, dim sum carts, live seafood tanks, roast-meat hanging window, paper lanterns, espresso bar; dried-goods bins in Chinatown (s) | 6.3 banquet round + lazy susan; NEW carts; NEW live tank; NEW food equipment; NEW ceiling fixtures; NEW bulk goods |
| San Diego: sd-beach, sd-downtown | Surf shops (outfitter 3), surf-town blocks (outfitter, gifts, ice cream), fish-taco stand (44), cantina (43), Gaslamp blocks (boutique, gifts, takeout, salon), beach hotel, motor inn, bayfront hotel | Surfboard racks (floor and wall), wetsuit rails, board-wax and fin shelves (s), fish-taco walk-up window with picnic tables and umbrellas, cantina equipal chairs, tile bar front, tequila wall | NEW gear racks; 6.7 garment option; 6.4 window; 6.3 picnic + umbrella; 6.2 equipal; 6.11 tequila mix |
| Honolulu: hnl-waikiki, hnl-neighborhoods | Plate-lunch counter (36), saimin noodle shop (19), crack-seed store (general, takeout, ice cream, liquor), sundries store, shopping arcade (gifts, boutique), shop blocks, shopping center, hotel towers (49) | Plate-lunch steam table, shave-ice machine and syrup rack, crack-seed jars on the counter, saimin counter (shares the ramen counter), rattan peacock and lanai seating, ceiling fans, aloha-shirt racks, ukulele wall (s), surfboard racks (s) | NEW food equipment; NEW bulk goods (jars); 6.2 rattan frame; NEW lounge seating; NEW ceiling fixtures; 6.7 garment option; NEW gear racks |

## 2. Per group: the pieces and their slots

Dimensions are real ranges in meters (H high, W wide, D deep, L long, ⌀ diameter).

### Rural farmland

| Piece | Slots (options) | Dimensions |
|---|---|---|
| General-store counter | 6.4 counter, front: panelled wood; top: worn wood; fittings: candy jars (2–6), cash register (antique or modern), scale | Top 0.90–0.97; jars 0.20–0.35 H |
| Barrels and crates (s) | NEW bulk goods: kind (pickle barrel, cracker barrel, apple crate, bushel basket); lid (none, wood, checkerboard top) | Barrel ⌀0.50–0.60, H 0.75–0.90; bushel ⌀0.45, H 0.35 |
| Wood stove (s) | NEW hearth: kind (potbelly, box stove); pipe (straight, elbow to wall); mat (none, tin, brick) | Potbelly ⌀0.45–0.60, H 0.9–1.2; box 0.6 W × 0.7 D × 0.75 H |
| Diner pie case | 6.4 fitting: cake dome, rotating pie case | Dome ⌀0.30–0.35; case 0.5 W × 0.5 D × 0.7 H |
| Teller grille (town bank) | 6.4 counter, front: panelled; top: marble; NEW slot `screen`: brass grille, glass | Counter 1.05–1.10; grille 0.6–0.9 above the top |
| Concession stand (opera house) | 6.4 counter + NEW food equipment: popcorn machine | Popcorn cabinet 0.65 W × 0.55 D × 1.6–1.8 H on its cart |

### New England coast

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Lobster tank | NEW live tank: kind (single, tiered 2–3), stand (steel, wood, tile), lid (none, hinged), contents (lobsters with banded claws, crabs, fish), chiller box | L 1.2–2.4, D 0.6–0.9, H to rim 0.9–1.0; water 0.30–0.45 deep |
| Walk-up order window | 6.4 module `window`: sash (slide, lift), screen (none, mesh), ledge, menu board over, pickup shelf | Sill 1.00–1.10; opening 0.9–1.2 W × 0.9–1.2 H; ledge 0.25–0.30 D |
| Picnic table | 6.3 top shape `picnic`: benches attached (A-frame) or free; material: painted wood, plank, recycled plastic | L 1.8–2.4; top 0.72–0.76; bench 0.43–0.46; overall W 1.5–1.6 |
| Windsor and captain's chairs (inn, diner) | 6.2 back: spindle (exists), NEW `captain` (low curved rail on spindles), NEW `windsor-bow` | Seat 0.43–0.46; captain back 0.70–0.78 |
| Nautical wall gear | NEW wall decor: buoys, oars, life ring, rope coils, ship's wheel, net, mounted fish | Buoy 0.3–0.5 L; oar 2.1–2.7 L |
| Dipping cabinet (ice cream) | 6.4 front: NEW `dipping-cabinet` (curved glass, 8–16 tubs) | 1.2–2.4 L, 0.8 D, H 1.2–1.35 |

### Boston and classic Northeast urban

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Pizza deck oven | NEW food equipment: oven (1–3 decks, stainless or brick face), stand | 1.4–1.6 W × 1.0–1.1 D; 2 decks 1.6–1.9 H |
| Slice warmer case | NEW food equipment: heated case (1–3 shelves, curved or flat glass) | 0.5–0.75 W × 0.5 D × 0.5–0.65 H |
| Pastry case (North End) | 6.4 front: NEW `curved-glass` (lit, 2–3 trays, refrigerated or dry) | 1.2–1.8 L, 0.8 D, 1.2–1.4 H |
| Espresso bar | NEW food equipment: espresso machine (1–3 groups), grinder, knock box | 2-group 0.75 W × 0.55 D × 0.5 H |
| Package-store barrier (s) | 6.4 NEW slot `barrier`: none, plexiglass to ceiling, half-height; pass: slot, lazy susan | Barrier from 0.9 up to 2.1–2.4; pass ⌀0.45–0.6 |
| Fish ice case | 6.4 front: NEW `iced-case` (sloped ice bed, glass sneeze guard) | 1.8–3.6 L, 0.9 D, 1.2–1.3 H |
| Pub, oyster bar (s) | 6.5 bars, front: panelled; top: wood or marble; oysters on ice as 6.4 fitting | As 6.5 |

### New York City

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Bodega counter | 6.4 counter + `barrier`; NEW fittings: overhead cigarette and lottery rack, scratch-off case, gum and candy rack front, lottery terminal | Rack 0.6–0.9 above the top, 1.2–2.4 L |
| Deli case and slicer | 6.4 front `curved-glass` (refrigerated, meats and cheese); NEW food equipment: slicer, scale, sub-roll rack | Case 1.8–3.6 L, 1.2–1.35 H; slicer 0.6 × 0.5 × 0.45 |
| Slice shop | Deck oven + slice warmer (above); 6.3 NEW base `wall-rail` standing counter | Rail top 1.05–1.10, 0.30–0.40 D |
| Laundromat (plan: laundry) | NEW laundry machines: front-load washer, stacked dryer pair, folding table, laundry cart, change machine | Washer 0.7 W × 0.8 D × 1.1 H; stack 0.8 W × 1.2 D × 1.9 H; table 0.9 H |
| Savings-bank teller line | 6.4 `screen`: brass grille | As rural farmland |

### Washington DC

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Carry-out barrier (s) | 6.4 `barrier`: plexiglass full height with a lazy-susan pass and a slot | As Boston |
| Cafeteria tray line (s) | 6.4 module `tray-line`: tray rail (tube or flat), sneeze guard, hot wells | Rail 0.30 D at 0.85–0.90; guard to 1.35–1.45 |
| Pavilion kiosk window | 6.4 `window` (as coast) | As coast |
| Souvenir spinners | 6.7 NEW kind `spinner` (postcards, magnets) | ⌀0.45–0.6, H 1.5–1.8 |
| Market-hall stalls | 6.4 counter modules in an island ring | Top 0.90–0.97 |

### Suburban Midwest

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Supper-club horseshoe booth (s) | 6.6 layout U (exists), back: button-tufted, high | As 6.6 |
| Island bar (s) | 6.5 NEW slot `plan`: straight, L, horseshoe, island | Top 1.04–1.10 |
| Sports-bar TVs | NEW wall decor: TV (wall or ceiling mount, bezel, lit screen) | 50–75 in (1.1–1.9 m diagonal); center 1.8–2.2 m up |
| Pool table, darts | NEW bar games (below) | Below |
| Soft-serve / custard machine | NEW food equipment: floor or counter model, 1–2 spouts | Floor 0.55 W × 0.8 D × 1.5 H |

### Chicago

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Ornate back bar | 6.5 back bar: NEW `carved-mirror` (columns, arched mirrors, crown) | 1.8–4.8 L, 2.4–3.2 H, 0.5–0.6 D |
| Shuffleboard table (s) | NEW bar games: kind shuffleboard; length; scoreboard on the wall | 3.7–6.7 L (12–22 ft), 0.5–0.6 W, 0.76–0.80 H |
| Jukebox (s) | 6.10 arcade NEW kind `jukebox` (wall-box or floor; lit arch) | 1.4–1.6 H, 0.9–1.0 W, 0.65 D |
| Hot-dog stand (s) | NEW food equipment: bun steamer, fryer; 6.3 `wall-rail` | Steamer 0.35–0.45 H; fryer 0.4 W × 0.75 D on a 0.9 counter |
| Deep-dish (s) | Dressing: pan stacks on the 6.4 back shelves | Pan ⌀0.25–0.36 |

### Gulf and New Orleans

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Bandstand (s) | NEW stage: riser (1–4 decks, carpeted, skirted), back curtain, rail, steps | Decks 1.22 × 2.44 (4 × 8 ft), 0.2–0.6 H |
| Upright piano (s) | NEW instruments: upright piano (case, lid, bench) | 1.45–1.55 W, 0.55–0.65 D, 1.1–1.35 H; keys at 0.72–0.74; bench 0.48–0.51 H |
| Drum kit (s) | NEW instruments: kick, snare, toms 1–3, hi-hat, cymbals 1–3, throne | Kick ⌀0.51–0.56; footprint 1.5 × 1.2; throne 0.5–0.6 |
| Upright bass, horns, amp, mic stand (s) | NEW instruments: bass on stand, trumpet/sax on stands, amp, mic stand (straight, boom) | Bass 1.8 H; amp 0.45–0.6 H; mic 0.9–1.7 |
| Ceiling fan | NEW ceiling fixtures: fan (4–5 blades, wood or wicker; light kit; downrod) | ⌀1.3–1.5; blades ≥2.3 above the floor |
| Wrought-iron courtyard set | 6.2 frame NEW `wrought-iron` (curled back, mesh seat); 6.3 base `iron-pedestal` + mesh top | Dining dims |
| Po-boy counter | 6.4 `curved-glass` deli front + bread rack (NEW food equipment) | As NYC |
| BBQ dining (s) | 6.3 picnic (indoor); dressing: roll-paper holder, sauce caddy; pit smoker outside (NEW food equipment, `smoker`: barrel or cabinet, firebox) | Smoker 1.5–3.0 L, 1.2–1.6 H |
| Snowball stand | NEW food equipment: shaved-ice machine; syrup rack (6.11 bottle library, non-alcohol `syrup`) | Machine 0.3 × 0.35 × 0.55; rack 0.6–1.2 W, 3 tiers |

### Jackson Hole

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Saddle bar stool | 6.2 seat NEW `horse-saddle` (horn, cantle, stirrups hanging); frame: log, black steel | Seat 0.74–0.79 (bar); saddle 0.55–0.65 L × 0.35–0.40 W |
| Log or burl bar front | 6.5 front NEW `log` (half-logs, burl panel); top: slab wood | Top 1.04–1.10 |
| Antler chandelier | NEW ceiling fixtures: antler (1–3 tiers), wagon wheel, iron ring; candle bulbs | ⌀0.7–1.5, drop 0.6–1.0; bottom ≥2.1 m up |
| Mounted head, hides | NEW wall decor: elk, deer, bison, pronghorn mount; skin rug; branding irons | Elk antler span 1.0–1.5, projection 0.6–1.2 |
| Log chairs, Adirondack | 6.2 frame NEW `log` (peeled lodgepole); NEW lounge seating: Adirondack, log sofa, leather club chair | Adirondack seat front 0.33–0.38, H 0.90–1.0, W 0.75–0.80, D 0.85–0.95 |
| River-rock fireplace | NEW hearth: river rock, stacked stone; hearth (raised, flush); mantel (log, none) | 1.5–3.0 W, hearth 0.40–0.45 H |
| Poker table (s) | NEW gaming table: octagon or round, felt, rail | ⌀1.2–1.4, H 0.76–0.78 |
| Ski and snowboard racks | NEW gear racks: kind (floor A-frame, wall rack, rental slots); items (skis, poles, snowboards); boot wall; boot-fitting bench; tuning bench | Skis 1.5–1.9 L, boards 1.4–1.65; rack H 1.2–1.6; bench 0.45; tuning bench 0.9 |
| Western wear | 6.7 NEW kinds: hat wall (pegs), boot shelves; garments: pearl-snap shirts, jackets | Boot shelf pitch 0.30; hat pegs 0.30 apart |
| Tack and feed | NEW gear racks `saddle-stand` (floor horse, wall arm), tack pegboard; NEW bulk goods: feed sacks on pallets, mineral blocks | Saddle stand 0.8–1.0 H; sack 0.9 × 0.45 × 0.15; pallet 1.22 × 1.02 × 0.14 |

### Desert Southwest

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Equipal chair and table | 6.2 NEW kind `equipal` (barrel base of cedar slats, pigskin seat and back); 6.3 base `equipal` drum | Seat 0.40–0.45; H 0.75–0.85; base ⌀0.50–0.55 |
| Painted-tile front and top | Materials: NEW `talavera` tile colorways; 6.4 front `tile`, 6.3 top `tile` (planned with mosaics) | — |
| Salsa bar | 6.4 module `condiment-bar`: wells 4–8, sneeze guard, ice or chilled | 1.2–1.8 L, 0.9 H, guard to 1.35 |
| Kiva fireplace, banco (s) | NEW hearth: kiva (corner beehive); NEW option `banco` (plaster built-in bench along a wall) | Kiva 1.5–2.0 H, opening 0.6 × 0.7; banco seat 0.40–0.46, 0.40–0.55 D |
| Mission chairs | 6.2 back NEW `mission` (vertical slats), leather seat | Dining dims |
| Tin pendants | NEW ceiling fixtures: punched-tin star, wrought-iron | ⌀0.3–0.6 |

### Las Vegas

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Slot machine | NEW slot machine: cabinet (upright, slant-top, bar-top); screen (one, two, curved tall); topper (none, sign, wheel); button deck; bill acceptor and ticket printer; base (plinth, carousel ring); bank layout (row 4–8, back-to-back, carousel) | Upright 1.75–1.95 H (topper to 2.4), 0.55–0.65 W, 0.6–0.75 D; button deck 0.85–0.95; slant-top 1.2–1.4 H, 0.9–1.0 D |
| Casino stool | 6.2 style `casino`: swivel, padded back, footring | Seat 0.66–0.74 |
| Table games | NEW gaming table: kind (blackjack half-moon, craps tub, roulette with wheel, poker oval, baccarat); felt color; rail (padded vinyl); chip tray; dealer side; limit sign | Blackjack 1.8–2.1 W × 0.9–1.05 D, 0.76–0.80 H; craps 3.7–4.3 L × 1.5–1.8, rail 1.0–1.05; roulette 2.4–3.0 L, wheel ⌀0.8; poker 2.4–3.0 × 1.2–1.4 |
| Cashier cage | 6.4 `screen`: bars, glass windows | Counter 1.05–1.10; bars to 2.2 |
| Bar-top video poker | 6.5 NEW slot `bartop`: none, inset screens every seat | Screen inset 0.35–0.45 W |
| Pawn showcases and guitar wall | 6.4 front `glass-case` (exists); NEW wall decor: guitar hangers, TVs | Case 1.0 H × 1.2–1.8 L × 0.55 D |
| Chapel | Pews (NEW lounge seating `pew` or 6.6 booth `bench`), floral arch | Seat 0.43–0.46, back 0.9 |
| Showroom stage (s) | NEW stage (as NOLA) | As NOLA |

### Pacific Northwest

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Espresso stand | NEW food equipment: espresso machine, grinder, blender; 6.4 `window` (drive-up, both sides) | As Boston |
| Tap wall | 6.5 taps NEW `wall` (12–40 handles in a board or pipe), chalk or screen tap list | Handle pitch 0.08–0.10; tap height 1.1–1.3 |
| Brite tanks (s) | NEW brewing tanks: serving tank, fermenter (cone), behind glass | ⌀1.0–1.5, H 2.0–3.0 |
| Communal and slab tables | 6.3 NEW top `slab` (live edge) and length to 4.8; NEW base `barrel` (wine or whiskey barrel) | Barrel ⌀0.58–0.70, H 0.88–0.95 |

### Los Angeles

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Googie coffee-shop counter | 6.4 front: laminate (boomerang exists), stools 6.2 `diner`, 6.6 booths | As 6.4 |
| Trompo and plancha | NEW food equipment: vertical spit (trompo), flat-top griddle, comal | Trompo 0.5 × 0.5 × 0.8; griddle 0.9 W × 0.75 D |
| Aguas frescas jars | NEW food equipment: barrel jars (2–4) on the counter | ⌀0.25–0.30, H 0.45–0.55 |
| Salsa bar | As Southwest | — |
| Juice bar (s) | 6.4 + NEW food equipment: juicer, blenders, fruit baskets | — |

### San Francisco

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Banquet round with lazy susan | 6.3 round top to 1.8 m; NEW dressing `lazy-susan` (glass turntable) | ⌀1.5–1.8 (8–12 seats); turntable ⌀0.6–0.9, 0.05 up |
| Dim sum cart | NEW carts: dim sum (steamer stacks), drinks, dessert; push handle, casters | 0.9–1.1 L × 0.55–0.65 W × 0.9–1.0 H; steamers ⌀0.15–0.25 |
| Live seafood tanks | NEW live tank (as coast), tiered wall of tanks | As coast |
| Roast-meat window | NEW food equipment: hanging hook rail behind glass, chopping block | Rail 1.8–2.0 up; box 1.2 W × 0.6 D |
| Paper lanterns | NEW ceiling fixtures: lantern (round, tasseled), red-and-gold | ⌀0.3–0.6 |

### San Diego

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Surfboard racks | NEW gear racks: floor slot rack (vertical), wall rack (horizontal arms); boards: long, short, fish, SUP | Long 2.7–3.0, short 1.8–2.0; arm 0.30–0.45 out, pitch 0.30; slot rack 1.0–1.2 H |
| Wetsuit rail | 6.7 garment NEW `wetsuit` on wide hangers | Rail 1.5–1.8 |
| Fish-taco stand | 6.4 `window` + 6.3 picnic + NEW option umbrella (pole through the table) | Canopy ⌀2.1–3.0, H 2.2–2.5 |
| Cantina | 6.2 equipal; 6.5 front `tile`; 6.11 mix NEW `tequila` (tall agave-style bottles) | As above |

### Honolulu

| Piece | Slots (options) | Dimensions |
|---|---|---|
| Plate-lunch steam table | 6.4 `tray-line` with hot wells, rice cooker (NEW food equipment) | As DC; cooker ⌀0.4, H 0.35 |
| Shave-ice station | As Gulf snowball | As Gulf |
| Crack-seed jars | NEW bulk goods: jar (1–5 gal glass, lid), jar shelf, scoop | ⌀0.20–0.28, H 0.30–0.45 |
| Saimin counter | 6.4 counter + 6.2 `ramen` stools (shared with Japan) | As 6.4 |
| Rattan seating | 6.2 frame NEW `rattan` (bent cane frame, not just the seat); NEW lounge seating: peacock chair, rattan sofa | Peacock 1.4–1.6 H, 0.9–1.0 W; sofa 1.8–2.1 × 0.85 |
| Aloha shirts, ukulele wall (s) | 6.7 garment NEW `aloha`; NEW wall decor: instrument hangers | — |

## 3. Consolidated list

Ranked by how many of the 37 US packs would use it. Counts include **(s)** packs where noted.

### 3a. New slot options for existing families

| # | Family | New option | Packs | Where |
|---|---|---|---|---|
| 1 | 6.4 Counters | `barrier` slot: plexiglass, half-height; pass: slot, lazy susan | 13 (s) | NYC 3, DC 3, Chicago 3, Boston/NE urban 4 (carry-out, liquor, bodega) |
| 2 | 6.4 Counters | Front `curved-glass` case (deli, pastry, dipping cabinet, iced fish) | 20+ | Every pack with pizza, takeout, seafood or ice cream trades |
| 3 | 6.4 Counters | `screen` slot: brass grille, bars, glass (teller, cashier cage) | 8 | northeast-colonial, rural-farmland, NYC 3, la-downtown, LV 2 |
| 4 | 6.4 Counters | Module `window` (walk-up order window) | 8 | coastal-NE, smw custard, southern-gulf snowball, pnw espresso, sd-beach, hnl-waikiki, dc-federal, dense-downtown drive-thru |
| 5 | 6.3 Tables | Top shape `picnic` (attached benches) + umbrella option | 7 | coastal-NE, southern-gulf, smw, sd-beach, hnl-waikiki, pnw (s), nola-shotgun (s) |
| 6 | 6.4 Counters | Module `tray-line` / `condiment-bar` (steam table, salsa bar) | 6 | hnl-waikiki, dc-federal (s), southern-gulf, desert-southwest, la-downtown, sd-beach |
| 7 | 6.7 Clothing racks | Kinds: hat wall, boot shelf, spinner; garments: western, ski, wetsuit, aloha | 6 | JH 3, sd-beach, HNL 2 (+ dc-federal spinners) |
| 8 | 6.2 Chairs | Frames `wrought-iron`, `rattan`, `log`; kind `equipal`; backs `captain`, `mission`; seat `horse-saddle`; style `casino` | 14 | NOLA 3 + gulf (iron), HNL 2 (rattan), JH 3 (log, saddle), dsw + sd 2 + la-downtown (equipal), coastal-NE 2 (captain), LV 2 (casino) |
| 9 | 6.5 Bars | Back bar `carved-mirror`; front `log`, `tile`; plan `island/horseshoe`; taps `wall`; `bartop` screens | 11 | Every 43 bar pack (chi 2, nola 2, gulf, jh-town, smw, pnw, sd-downtown), LV 2 |
| 10 | 6.3 Tables | Top `slab` (live edge), `tile` (Talavera); base `barrel`, `iron-pedestal`, `wall-rail`, banquet round to 1.8 m | 12 | pnw, JH 3, dsw, la 2, sd 2, NOLA 3, sf-downtown, NYC (rail) |
| 11 | 6.11 Alcohol | Mixes `tequila`, `whiskey-saloon`, `growler`; non-alcohol `syrup` bottles | 7 | sd 2, dsw, jh-town, pnw, southern-gulf, HNL |
| 12 | 6.10 Arcade | Kind `jukebox` | 9 (s) | The 43-bar packs |
| 13 | 6.6 Booths | Supper-club U, button-tufted high back (options exist; needs a `supper-club` style) | 1 | suburban-midwest |
| 14 | Materials | Talavera tile, punched tin, peeled log, burl, pigskin, felt (casino colors) | — | dsw, la, sd, JH, LV |

### 3b. New families

| # | New family | Slots | Packs | Where |
|---|---|---|---|---|
| 1 | **Food equipment** (countertop and floor appliances) | kind (espresso, grinder, deck oven, slice warmer, slicer, griddle, fryer, trompo, steamer, soft-serve, shaved-ice, rice cooker, popcorn, smoker, juicer, drink jars, hook rail); finish; size | 37 | Every pack has takeout, pizza, diner, café or ice cream |
| 2 | **Lounge seating** | kind (sofa, club chair, Adirondack, peacock, log sofa, pew, settee); frame; upholstery; arms | 27 | Every pack with a hotel lobby (49); regional frames by group |
| 3 | **Wall decor** | kind (TV, mounted head, nautical gear, neon sign, menu board, instrument and guitar hangers, framed signs, mirror); mount | 25+ | TVs and neon in the bar packs, heads in JH, nautical on the coast, menu boards everywhere |
| 4 | **Ceiling fixtures** | kind (fan, antler, wagon wheel, tin, lantern, billiard lamp, pendant, chandelier); drop | 20+ | Fans: NOLA 3, gulf, HNL 2, dsw, sd 2; antler: JH 3; lanterns: SF; billiard lamps: bar packs |
| 5 | **Bar games** | kind (pool table, shuffleboard, dartboard, foosball); size; cloth color; cue rack | 9 | chi 2, NOLA 2, gulf, jh-town, smw, pnw, sd-downtown (pool table is already in painted room 43) |
| 6 | **Stage and instruments** (s) | riser decks, backdrop; piano, drum kit, bass, horns, amp, mic stand | 8 (s) | NOLA 3, gulf, jh-town, chi 2, lv-strip |
| 7 | **Bulk goods** | kind (barrel, crate, sack pallet, glass jar, bin, basket); contents | 7 | rural-farmland, coastal-NE 2, JH 2, hnl-neighborhoods, sf-downtown (s) |
| 8 | **Hearth** | kind (river rock, stacked stone, kiva, wood stove, brick); mantel; hearth | 6 | JH 3, dsw, coastal-NE (inn), rural-farmland (s) |
| 9 | **Gear racks** | kind (ski, snowboard, surfboard, bike, saddle stand); floor or wall; items | 4 (+3 s) | JH 3, sd-beach; (s) hnl-waikiki, coastal-NE, pnw |
| 10 | **Live tank** | single or tiered, stand, lid, contents, chiller | 3 (+1 s) | coastal-NE, northeast-colonial (marine), sf-downtown; (s) bos-downtown |
| 11 | **Gaming table** | blackjack, craps, roulette, poker, baccarat; felt; rail | 2 (+1 s) | LV 2; (s) jh-town poker |
| 12 | **Slot machine** | cabinet, screen, topper, deck, base, bank layout | 2 | LV 2 (could share the 6.10 cabinet skeleton) |
| 13 | **Carts** | dim sum, drinks, dessert | 1 | sf-downtown |
| 14 | **Brewing tanks** | serving tank, fermenter, platform | 1 (s) | pacific-northwest |

## 4. Generic gaps found along the way

Not regional, but the data shows these trades in most packs and the guide has no family for them.
They would block enterable shops everywhere, so they likely come before the regional pieces.

| Missing | Trades it serves (in the data) | Packs |
|---|---|---|
| **Store shelving** (gondolas, wall bays, end caps, checkout counter with belt) | general (the most common trade), convenience, pharmacy, phones, cards, books, liquor, big box | ~37 |
| **Salon furniture** (barber chair, styling station, shampoo bowl, manicure table, pedicure chair) | salon, nails (rooms 30, 31) | ~25 |
| **Laundry machines** (washers, dryers, folding table, dry-cleaner conveyor) | cleaners (room 32), plan "laundry/laundromat" | ~25 |
| **Display fixtures** (gallery plinth, showcase island, jewelry case) | gallery, gifts, antique, boutique, pawn | ~25 |
| **Front desk / concession** (counter styles, not new geometry) | hotel lobby (49), theatre lobby (48) | ~27 / ~8 |

Two data notes: Boston has no pub, tavern or oyster-bar type (only room 46 via seafood shacks
elsewhere), and no pack has a juice bar, jazz club or laundromat trade id; those pieces stay **(s)**
until a type or trade carries them. Outdoor patio props already exist outside the catalog (garden.js
Adirondack chairs, fire pits, loungers; furniture.js picnic tables and terrace tables;
close-props.js bistro sets); the catalog's picnic table and Adirondack chair should replace them so
inside and outside match.
