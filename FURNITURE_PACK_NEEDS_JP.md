# Furniture needs of the Japanese packs (research, 2026-12-17)

What the 15 Japanese regional packs need from the furniture catalog (FURNITURE_GUIDE.md) before
their restaurants and shops become enterable. Homes, offices, hotel rooms and upper floors stay
painted (INTERIORS_AUDIT.md), so they are left out here.

**Sources.** Building types, characters and trades come from js/defaults.js (pack sections, lines
2412–3640, including each pack's `also()` list). Rooms come from `jpRoom` / `JP_TRADE` in
js/view3d.js (line 7534). Street props come from js/close-props.js and view3d.js. Anything marked
**(suggestion)** is not in the data: it is a likely trade or piece that no type places today.
Dimensions are real-world typical values in meters. Values marked ~ are approximate and should be
checked against references before the family is built (guide checklist, first line).

**Already in the catalog** (guide sections 6 and 13): floors (with tatami, the doma and a raised
level with a step nosing), chairs and stools (`ramen` and `izakaya` styles), tables (`izakaya` and
`chabudai` styles), and counters in progress (js/furnish-counters.js, with `konbini` and `ramen`
styles). Bars, booths, racks, vending, ATMs, arcade machines and alcohol are planned. **There is no
shelving family, no refrigerated case family and no locker family**, yet every Japanese pack needs
all three.

## 1. Pack table

"Trades present" lists only enterable candidates (shop, restaurant, shack, strip and bigbox
ground floors). Konbini = `jp-konbini` (directly, or through the pack's `also()` list), or
`rjr-konbini` in rj-roadside.

| Pack | Enterable trades present (data) | Regional pieces needed | Catalog family (existing + slot option, or NEW) |
|---|---|---|---|
| tky-residential | konbini; TKY_SHOPS (general, takeout, salon, cleaners, phones, books) on station streets and shotengai; famires (`tkr-famires`); supermarket in `tkr-station-mall` | Konbini kit (gondolas, reach-in door wall, open chilled case, hot-snack case, oden well, steamed-bun case, coffee machine, copier, multi-terminal, magazine rack at window); famires drink-bar station, call button; takeout heated showcase; supermarket checkout lanes | NEW Shelving; NEW Refrigerated cases; Counters `konbini` + NEW counter fittings; NEW Kiosk machines; Counters NEW style `checkout`; Booths (famires); NEW Self-serve station |
| tky-shitamachi | konbini; TKS_SHOPS (sembei, tofu, sake, rice, greengrocer, general, takeout, salon); corner sweet shop; izakaya (`tks-izakaya`); sento (`tks-sento`, trade `sento`) | Shop floor on a doma with a raised selling platform; sembei glass-lid tins on a tilted stand; tofu water tank; rice sacks and bins; sake isshobin crates; stepped produce stand; izakaya zashiki (raised tatami, low tables, zabuton, horigotatsu), counter with a neta case, getabako; sento lobby (bandai or front desk, shoe lockers, changing-room lockers, baskets, massage chair, milk fridge, scale, hood dryer) | Floors raised level + NEW `agari-kamachi` edge; NEW Market stands; NEW Store containers; Alcohol isshobin/crates; Tables `izakaya`/`chabudai`; Chairs NEW kind `floor`; NEW Lockers and cubbies; NEW Bathhouse fittings; NEW Partitions |
| tky-ekimae | konbini; TKE_BARS (izakaya, ramen, karaoke, takeout, salon, phones); yokocho bars; `tke-ramen` (ramen and standing soba); pachinko; terminals (fashion, general); electronics store; fashion tower | Pachinko and pachislot islands with end caps, prize counter, ball counter; ramen L counter with a raised ledge, ticket machine, water jug, condiment caddy, open noodle kitchen; standing-soba ledge counter (no stools); yokocho izakaya counter of 6–8 stools; electronics TV wall and display tables; karaoke reception (zakkyo upper floors stay painted) | NEW Pachinko islands; Counters `ramen` + NEW slot `ledge` + NEW style `standing`; Vending NEW kind `ticket`; NEW Open kitchen line; Clothing racks; NEW Shelving `display-table` |
| tky-marunouchi | konbini; `tke-ramen`; arcade shops (fashion, cafe, general, books); moat arcade and podium (restaurant, fashion, cafe); department store | Kissaten (cafe trade): velvet chairs, low tables, cup sideboard, siphon bar **(suggestion: no kissaten trade; `cafe` falls back to the generic shop room)**; department-store cosmetics glass counters; ramen as ekimae | Chairs (armchair, velvet); Tables (low); Counters `case`; Bars back bar `cabinet` |
| tky-bayside | konbini; workers' shokudo (`tkb-shokudo`: restaurant, ramen); pachinko (`also`); home center (bigbox); waterfront mall (fashion, restaurant, general, electronics) | Shokudo: plastic-food sample case, square tables with condiment trays, self-serve water/tea dispenser, TV on a high bracket; pachinko; home-center pallet racks (painted warehouse is enough) | NEW Sample case; Tables + NEW table dressing; NEW Self-serve station; NEW Pachinko islands |
| oki-town | konbini; OKI_SHOPS (general, liquor, takeout, soba, salon, phones); `okt-soba-shop`; drive-in (US room); shopping center (bigbox); car dealer; pachinko (`also`) | Okinawa soba shop: ticket machine, tables or raised tatami, koregusu (chili in liquor) bottle on each table; liquor shop with awamori 1.8 L bottles and clay kame jars; pachinko; shopping-center checkout | Vending `ticket`; Table dressing NEW `okinawa`; Alcohol NEW bottles `awamori-1.8`, NEW `kame-jar`; Pachinko islands; Counters `checkout` |
| oki-naha | konbini; NAHA_SHOPS (gifts, general, boutique, takeout, soba, izakaya); `okn-izakaya`; department store; bank hall | Okinawan izakaya: min'yo stage (low platform, stool, mic stand), sanshin hung on the wall, awamori kame jars behind the counter, shisa pair on the counter; gift-shop stepped display of boxed sweets and small shisa; soba as oki-town | NEW Stage; NEW Decor (wall-hung instruments, figurines); Alcohol `kame-jar`; NEW Shelving `stepped`; Counters |
| oki-village | konbini; VSHOPS (general, liquor, takeout); co-op store; `okv-soba-house` (red-tile house); `okv-tile-cafe`; farmers' market (`okv-farm-market`, strip) | Soba house: zashiki raised tatami with low tables and zabuton; co-op gondolas and chest freezer; farm market: produce bins, stepped tables, price cards, local-producer photo cards | Floors raised level; Tables `chabudai`; Chairs `floor`; NEW Market stands; NEW Refrigerated cases `chest` |
| oki-coast | konbini; A-sign bars (`okc-asign-bar`: bar, diner, takeout); gate-street (fashion, bar, tattoo, gifts, surplus, takeout); diner, foreign-house cafe (US rooms); dive shop | American-style bar (back bar, neon wall sign, jukebox, pool table, dartboard); dive shop: tank rack, wetsuit rail, fin bins, rinse tub outside; surplus bins and racks; tattoo chair | Bars (planned); Arcade NEW kind `jukebox`; Tables NEW kind `pool`; NEW Sports gear racks `dive`; Clothing racks |
| rj-satoyama | konbini; RSHOPS (general, liquor, rice); farm co-op (general, rice, hardware); roadside station (`jp-roadside-station`: rice, general, takeout, gifts); farmhouse soba (`rjs-soba-house`); drug store/supermarket (`jp-roadside-store`); famires, pachinko (`also`) | Roadside station: farm-market bins and stepped tables, rice sacks, food-court ticket machine, souvenir shelves; farmhouse soba: zashiki, irori hearth (open hearth with a pot hook) **(suggestion)**, getabako; drug store: tall gondolas, cosmetics tester wall, pharmacy counter | NEW Market stands; NEW Store containers `rice-sack`; Vending `ticket`; Floors raised + NEW option `irori`; NEW Shelving `tall`; Counters |
| rj-oldtown | konbini; OSHOPS (sake, crafts, sweets, miso, tea, gifts, soba); post-town inn front (soba, sweets, gifts); kura shop (crafts, sweets, gifts, tea, lacquer); Taisho front (pharmacy, gifts, sweets); sake brewer's shop; department store | Machiya shop floor: doma + raised tatami selling floor (mise-no-ma) with low display platforms; wagashi glass showcase with lacquer trays; miso vats; tea canister chests and a roasting drum; sake casks (straw-wrapped komodaru), isshobin, tasting counter; lacquer and craft platforms | Floors raised + `agari-kamachi`; NEW Shelving `platform` (hira-dai); Counters `case`; NEW Store containers (`vat`, `cask`, `canister`); Alcohol `komodaru` |
| rj-snow | konbini; gangi shops (sake, general, sweets, rice, soba); ski shop (`rjy-ski-shop`: outfitter, general); gangi block (general, sweets, sake, fashion); pension (restaurant) | Ski rental: wall ski racks, snowboard slot racks, boot cubbies, fitting bench, boot dryer pegs, rental counter with a tuning bench; gangi shops as oldtown | NEW Sports gear racks `ski`; NEW Lockers and cubbies `boot`; Counters `store`; Chairs NEW kind `bench` |
| rj-port | konbini; seafood shop and eatery (`rjp-seafood-shop`: fish, seafood, dried-fish); co-op market hall (fish, dried-fish, seafood); minshuku (seafood); general store (`also`) | Fish counter: styrofoam boxes on ice on stepped stands, live-fish tank at the front, stainless tubs, scale; dried fish (himono) on mesh trays; seafood-bowl counter with a neta case; minshuku dining zashiki | NEW Market stands `fish`; NEW Live tank; Counters `case` + NEW `neta-case` fitting; Floors raised |
| rj-onsen | konbini; souvenir shops (gifts, sweets, crafts, soba); minshuku (soba); public bathhouse (`rjh-bathhouse`, no character); ryokan (hotel) | Souvenir stepped displays of boxed sweets and crafts; bun steamer at the front (exists: view3d `bunSteamer`); bathhouse lobby as sento (bandai/ticket machine, shoe lockers, baskets, massage chair, milk fridge); ryokan genkan step, slipper rack, wood front desk **(suggestion: hotels are not enterable by the guide's rule)** | NEW Shelving `stepped`; NEW Bathhouse fittings; NEW Lockers and cubbies; Vending `ticket`; Counters wood `hinoki` |
| rj-roadside | `rjr-konbini`; coin laundry (`rjr-coin-laundry`); petrol stations; roadside ramen (`rjr-ramen`); drug store (`rjr-drugstore`); bowling and karaoke box (`rjr-bowling`); batting centre; home center; famires, pachinko, roadside station, shopping center (`also`) | Coin laundry: stacked dryers, front-load washers, big washer-dryers, folding table, bench, change machine, detergent vending; bowling lobby: shoe rental counter and cubbies, ball racks, ball return **(lanes: suggestion, large)**; batting-centre lobby (pitching cages stay outdoors); pachinko; ramen; drug store; famires drink bar | NEW Appliances (`washer`, `dryer`, `massage-chair`, `copier`); Vending NEW kind `change`; NEW Lockers and cubbies `shoe`; NEW Sports gear racks `bowling`; Pachinko islands; Counters `ramen` |

Kansai (`kj-*`, plan awaiting answers): nothing planned here. Kyoto machiya shops and Osaka
izakaya, ramen and pachinko would reuse the Tokyo and Old Town pieces. A teppan table (okonomiyaki)
would be the one new piece.

### Data gaps found on the way (the painted rooms, js/view3d.js)

These decide which recipe each building gets, so they matter before interiors exist.

| Building | What it gets now | Should get |
|---|---|---|
| `rjr-konbini` (rj-roadside) | Shelves only (9): `jpRoom` tests `type.id === 'jp-konbini'` only | Konbini (18) |
| `tks-sento` (trade `sento`, character shop) | Generic shop (1) | A bathhouse room (none exists) |
| `rjh-bathhouse` (no character) | Nothing for a shop | Same as the sento |
| `rjr-coin-laundry` (trade general) | Shelves (9) | A laundry room (none exists) |
| `rjr-bowling` (bigbox) | Shelves (9) | A bowling lobby (none exists) |
| `okc-asign-bar`, gate-street `bar` | Izakaya (20, through `JP_TRADE.bar`) | The American bar (43) |
| `books` in a Japanese pack | Antiques (13, through `TRADE_USE`) | Books (35) |
| `rjy-pension`, `okt-soba-shop`, `okv-soba-house`, `rjs-soba-house` | Shokudo (21) | Fine for soba; the pension wants a cafe or dining room |
| `cafe` trade (tky-marunouchi) | Random general shop | Cafe or a kissaten |
| Japanese hotels (`chr === 'hotel'`) | 0 (judged by window size) | A lobby (49) if wanted |

## 2. The regional pieces in the guide's grammar

The format: **piece**: slot (options) · slot (options); dimensions. Options marked * are defaults.

### 2.1 Tokyo (shared by most of Japan)

**Konbini** (all 15 packs)

| Piece | Slots and options | Dimensions (m) |
|---|---|---|
| Gondola (NEW Shelving) | kind (single wall*, double island, end cap) · shelves (3–5, pitch) · price strip (yellow*, white) · goods (packaged food, snacks, drinks, sundries, magazines) · end-cap display (none*, stacked promo) | Modules 0.9 or 1.2 wide; konbini 1.35–1.5 high (low, so you can see over it); base 0.4–0.5 deep a side |
| Reach-in door wall (NEW Refrigerated cases) | doors (2–10) · frame (black*, silver) · shelves (5–6, sloped) · goods (cans, PET bottles, milk cartons) · light (LED* on each mullion) · door handle | Door 0.6–0.75 wide, 1.9–2.1 high; walk-in behind 1.0–1.5 deep |
| Open chilled case (Refrigerated cases) | decks (4–5) · night curtain (none*, rolled) · goods (bento, onigiri, sandwiches, salads) · price rail | Module 0.9/1.2/1.8 wide, 0.75–0.9 deep, 1.9–2.0 high |
| Chest freezer (Refrigerated cases) | lid (sliding glass*, flat glass) · goods (ice cream cups, bags of ice) | 0.85–0.9 high, 1.2–1.8 long, 0.65–0.75 deep |
| Counter fittings (NEW, on Counters `konbini`) | hot-snack case (2–3 shelves, lit, heated) · oden well (2–4 compartments, lids, ladle, cup stack) · steamed-bun case (2 shelves, glass, fogged) · coffee machine (cup stack, lid rack) · register (POS screen, customer screen, card terminal) · bag rack · donation box | Hot-snack 0.6–0.9 w, 0.45–0.55 d, 0.45–0.6 h; oden well ~0.55 × 0.4, 0.2 deep; bun case ~0.45 × 0.45 × 0.55; coffee machine 0.35–0.45 w, 0.5 d, 0.7–0.8 h |
| Copier and multi-terminal (NEW Kiosk machines, or ATM `kiosk` options) | kind (copier*, ticket/payment terminal, photo printer) · screen · coin box | Copier 0.6–0.7 w, 0.7 d, 1.15–1.25 h; terminal 0.45–0.55 w, 0.45 d, 1.35–1.45 h |
| Magazine rack at window (Shelving) | tiers (2–3, sloped) · goods (magazines, manga, newspapers) | 0.3–0.4 deep, 0.9–1.2 high, runs the window line |
| Umbrella stand at door (Decor) | kind (open drum*, locking slots) | ~0.3–0.6 w, 0.5–0.7 h |
| ATM (ATMs `kiosk`) | exists in the guide | — |

**Pachinko parlor** (tky-ekimae, tky-bayside, oki-town, rj-satoyama, rj-roadside)

| Piece | Slots and options | Dimensions (m) |
|---|---|---|
| Pachinko machine (NEW family Pachinko islands, kind `pachinko`) | frame (classic white*, modern LCD with a big center screen, gimmick topper) · face art color · upper tray, lower tray (both in front, chrome or colored) · handle (round, at the lower right) · side lamps (none, LED strips*) · topper (none, a lit sign) | ~0.52 w, ~0.80–0.85 h; lower tray ~0.65–0.70 above floor; machine top ~1.6 |
| Pachislot machine (kind `pachislot`) | body (three reels in a window*, reels + LCD) · medal tray · buttons (start lever, three stop buttons, max bet) · topper | ~0.50 w, ~0.85 h body; tray ~0.75–0.85 above floor |
| Island row (shima) | length (8–24 machines a side, back to back) · card unit between machines (sandwich unit: card slot, ball lending) · data lamp on each machine (counter display) · top band (lit sign strip, promo boards) · base (kick plate, ball-return trough) | Machine pitch ~0.6; island ~0.9–1.0 deep back to back, ~1.9–2.1 high to the top band; aisle between islands ~1.6–2.0 (stools both sides) |
| End cap (shima-hashi) | kind (data board*, promo poster, staff call counter, water and candy station) | Island depth × ~0.6–0.9, ~1.9–2.1 high |
| Stool (Chairs `stool`, NEW style `pachinko`) | swivel seat on a post fixed to the floor, padded back (low) | Seat ~0.55–0.62 high; fixed on the island's centerline |
| Ball box (loose item) | color (red*, black, clear) | ~0.30 × 0.18 × 0.13; stacked by the stool |
| Prize counter (Counters NEW style `prize`) | glass case front with prizes · wall of prize shelves behind · ball counting machine beside it | Counter 0.9–0.97 h; counting machine ~0.5 w, 0.6 d, 0.9–1.0 h |
| Floor | Floors: patterned carpet (exists in the painted room as a gold diamond carpet; add a colorway) | — |

**Ramen and standing soba** (tky-ekimae, tky-marunouchi, tky-bayside, rj-roadside; soba trades in rural packs)

| Piece | Slots and options | Dimensions (m) |
|---|---|---|
| Ticket machine (Vending NEW kind `ticket`) | buttons (grid 4–8 columns × 6–10 rows, lit, with menu photos) · payment (coins*, coins and notes, card) · ticket slot, change cup · stand (floor*, on a cabinet) | 0.6–0.7 w, 0.45–0.6 d, 1.65–1.85 h; small tabletop ~0.5 × 0.4 × 0.75 on a stand |
| L counter (Counters `ramen` + NEW slot `ledge`) | ledge (none, raised serving ledge* along the staff side) · hooks under the top for bags · body (wood*, laminate) | Customer top 0.90–0.95; ledge 0.15–0.25 higher, 0.2–0.3 deep |
| Counter dressing (NEW fittings) | water jug (stainless*, plastic) and cup stack · condiment caddy (chili oil, vinegar, soy, pepper, pickled ginger tub, garlic press) · chopstick box · tissue box · paper apron stack | Caddy ~0.25 × 0.12 × 0.15; jug ~0.12 dia, 0.25 h |
| Stool (Chairs `ramen`, exists) | round red vinyl seat on a chrome post | Seat 0.62–0.68 |
| Standing counter (Counters NEW style `standing`) | no stools · wall ledge opposite (Shelving `ledge`) · a hook rail | Top 1.00–1.05 (outside the guide's 0.90–0.97 range: add a section 7 row); 0.35–0.45 deep |
| Open kitchen line (NEW family) | noodle boiler (tebo baskets on a rail) · stockpot range (1–3 pots) · bowl warmer shelf · hood (stainless) · tile wall | Boiler 0.6–0.9 w, 0.6–0.75 d, 0.85 h; stockpots 0.35–0.5 dia |
| Noren to the kitchen | exists as a building feature (`jnoren`); NEW Partitions `noren` for inside doorways | Opening 0.8–0.9 w; cloth 0.6–1.0 long |

**Izakaya and yokocho bars** (tky-shitamachi, tky-ekimae, oki-naha)

| Piece | Slots and options | Dimensions (m) |
|---|---|---|
| Zashiki (Floors raised level, exists) | NEW edge option `agari-kamachi` (a wood step nosing with a stone step stone (kutsunugi-ishi) on the doma) | Platform 0.30–0.45 above the doma; step stone ~0.15–0.2 h |
| Horigotatsu (Floors NEW option `pit` under a table) | pit lining (wood*, tatami-edged) · table on top (Tables `izakaya` low) | Pit 0.40–0.45 deep; table top ~0.33–0.35 above the platform |
| Low table (Tables `izakaya`/`chabudai`, exist) | NEW size option for 4 or 6 | 0.75 × 1.2 (four), 0.9 × 1.8 (six); 0.30–0.36 h |
| Zabuton and zaisu (Chairs NEW kind `floor`) | kind (zabuton cushion*, zaisu legless chair with a back) · cover (cotton, a pattern) · thickness | Zabuton 0.55 × 0.59 (or 0.59 × 0.63), 0.05–0.10 thick; zaisu ~0.42 w × 0.5 d, back ~0.4 h |
| Getabako (NEW Lockers and cubbies) | kind (open cubbies*, doors with wooden keys) · columns, rows · body (wood*, steel) | Cubby 0.24–0.28 w × 0.30–0.35 h × 0.35–0.40 d; bank to ~1.8 h |
| Private room screen (NEW Partitions) | kind (sudare blind, shoji panel, wood lattice, low board) · height | Low 0.9–1.2; full 1.8–2.0 |
| Neta case (NEW fitting on Counters and Bars) | chilled glass case on the counter top · trays · curved or flat front glass | 1.2–2.4 long, 0.30–0.35 d, 0.25–0.30 h |
| Counter (Counters or Bars, `izakaya`) | top (wood*, with a raised ledge) · sake shelf behind (Alcohol `izakaya`) | Top 0.85–0.95; ledge as ramen |
| Hanging lantern inside (Decor) | chochin (red*, white) · paper menu tags (wood or paper strips on the wall; painted `jink` exists) | Lantern 0.3–0.45 dia, 0.5–0.9 long |
| Grill station (Open kitchen line `yakitori`) | charcoal trough grill, fan, skewer tray | ~0.6–1.2 w, 0.25 d, at counter height |

**Shokudo, famires and takeout** (tky-residential, tky-bayside; shokudo room is also the rural soba room)

| Piece | Slots and options | Dimensions (m) |
|---|---|---|
| Plastic-food sample case (NEW family Display cases, kind `sample`) | width (2–4 bays) · shelves (2–3) · base (wood*, steel, tile) · glass (box*, sloped front) · samples (bowls, sets, parfaits, with price cards) · light | 0.9–1.8 w, 0.4–0.6 d; base 0.7–0.9 h + glass box 0.5–0.7 h. Stands outside by the door: seen from the street, so its L1 matters |
| Table dressing (NEW, on Tables) | condiment tray (soy, shichimi, toothpicks, napkins), menu stand, call button (famires), tissue box | Tray ~0.25 × 0.12 |
| Self-serve station (NEW) | kind (water and tea dispenser*, famires drink bar with 6–12 nozzles, soup station) | Water dispenser ~0.35–0.45 w, 0.45 d, 1.2–1.4 h; drink bar 1.2–1.8 w, 0.6 d, 0.9 h counter + machines to 1.6–1.8 |
| TV on a high bracket (Decor) | screen size, bracket | 0.6–1.0 w, hung at 1.9–2.2 |
| Heated takeout showcase (Counters `case`, NEW option `heated`) | trays of fried food, lit | Exists painted (room 25) |
| Booths (Booths, planned) | famires uses the plain/channel back | Guide section 7 |

**Shotengai and specialty shops** (tky-shitamachi; also oldtown, snow)

| Piece | Slots and options | Dimensions (m) |
|---|---|---|
| Raised selling floor | Floors raised level + `agari-kamachi` | As zashiki |
| Tilted tin stand (Shelving NEW kind `tin-stand`) | tins (glass lids, square*, round) · rows (2–4, tilted toward the customer) | 0.9–1.8 w, 0.6–0.9 d, front 0.6, back 1.0–1.2 |
| Tofu tank (NEW Store containers `tank`) | stainless sink of water, tofu blocks, a lid | 0.9–1.5 w, 0.5–0.6 d, 0.8–0.85 h |
| Rice sacks and bins (Store containers) | sack (30 kg, printed paper) stacked on a pallet · wooden bin with a scoop · polisher (suggestion) | Sack ~0.8 × 0.45 × 0.15–0.2; bin ~0.6 × 0.5 × 0.8 |
| Stepped produce stand (NEW Market stands) | tiers (2–4) · boxes (cardboard*, plastic crates, baskets) · produce colors (painted `jveg` exists) · price cards on sticks | 0.9–1.8 w, 0.9–1.2 d, 0.6–1.1 h |
| Sake crates and bottles (Alcohol, exists) | isshobin, 720 ml, crates of six | Crate ~0.48 × 0.32 × 0.37 |
| Electronics display (Shelving `display-table`, ekimae and bayside) | TV wall (rows of lit screens), phone table, massage-chair display row | TV wall 1.8–2.4 h |

**Sento** (tky-shitamachi; and the onsen town bathhouse)

Only the lobby and changing room are proposed; the bath hall itself is a big separate decision.

| Piece | Slots and options | Dimensions (m) |
|---|---|---|
| Bandai or front desk (NEW Bathhouse fittings) | kind (bandai: a raised attendant's booth between the two changing rooms*, a front counter) | Bandai ~1.0–1.2 square, seat platform 1.0–1.2 up |
| Shoe lockers at the door (Lockers `shoe`) | wooden key doors* · columns × rows | As getabako |
| Changing-room lockers (Lockers `clothes`) | tiers (2*, 3) · key with a band · body (wood*, steel) | Each ~0.3 w × 0.45–0.6 h × 0.45 d |
| Baskets on shelves (loose item) | rattan*, plastic | ~0.45 × 0.35 × 0.2 |
| Massage chair (NEW Appliances) | coin box, upholstery color | 0.75–0.85 w, 1.2–1.4 d, 1.1–1.2 h |
| Milk fridge (Refrigerated cases `upright`) | one glass door, bottles | 0.6 w, 0.6 d, 1.5–1.8 h |
| Scale, hood dryer, fan (Appliances) | dial scale on the floor; coin hood dryer on a chair | Scale ~0.4 × 0.5 × 1.0 (dial post); hood dryer ~1.4 h |
| Wooden bench (Chairs NEW kind `bench`) | backless*, a back | Seat 0.40–0.45 |

### 2.2 Okinawa

| Piece | Packs | Family and slots | Dimensions (m) |
|---|---|---|---|
| Okinawa soba shop: ticket machine, tables, raised tatami in the red-tile house | oki-town, oki-naha, oki-village | Vending `ticket`; Tables; Floors raised + Tables `chabudai` + Chairs `floor` | As above |
| Koregusu bottle and condiment set | oki-town, oki-naha, oki-village | Table dressing NEW style `okinawa` (koregusu bottle, shichimi, pickled ginger) | Bottle ~0.05 dia, 0.15 h |
| Awamori bottles and kame jars | oki-town, oki-naha, oki-village (liquor, izakaya) | Alcohol NEW bottles `awamori-1.8` (clear or brown), NEW `kame-jar` (clay, glazed or unglazed, wooden lid, a ceramic spigot on some) | 1.8 L bottle as isshobin; jar 0.3–0.6 h, 0.25–0.45 dia |
| Min'yo stage | oki-naha (izakaya) | NEW Stage: platform (wood*, carpet) · stool · mic stand · small speaker | Platform 0.2–0.3 h, ~2 × 3 |
| Sanshin on the wall, shisa pair | oki-naha (izakaya, gifts) | NEW Decor: wall-hung instrument (sanshin: snakeskin body, ~0.8 long, body ~0.2 × 0.18), figurine pair (shisa 0.15–0.4 h; the roof/gate shisa exists in view3d) | — |
| Gift shop stepped display | oki-naha, oki-coast | Shelving `stepped`: tiers of boxed sweets, small shisa, glassware | 0.9–1.8 w, 0.6–1.0 d, 0.8–1.4 h |
| Farm market | oki-village | Market stands (as rural) | — |
| American bar (A-sign bar, gate street) | oki-coast | Bars (planned) + Arcade NEW kind `jukebox` + Tables NEW kind `pool` (lamp over it; the painted bar has one) + Decor neon wall sign, dartboard | Pool table 0.74–0.79 h, play area 2.24 × 1.12 (8 ft); jukebox ~0.8 w, 0.6 d, 1.4–1.6 h |
| Dive shop | oki-coast | NEW Sports gear racks `dive`: tank rack (cylinders upright, a strap rail), wetsuit rail (Clothing racks wall rail + NEW garment `wetsuit`), fin bins, BCD hangers; rinse tub outside | Tank ~0.18 dia, 0.65 h; rack rail ~0.7 h |
| Surplus and tattoo | oki-coast | Clothing racks + Market stands bins; tattoo chair (Appliances) | — |
| Drive-in, taco-rice diner, foreign-house cafe | oki-town, oki-coast | Existing US recipes (diner, cafe); no brand look | — |

### 2.3 Rural Japan

| Piece | Packs | Family and slots | Dimensions (m) |
|---|---|---|---|
| Roadside station farm market | rj-satoyama, rj-roadside | Market stands: bins (plastic crates*, baskets), stepped tables, price cards with grower photos, bagged rice on pallets | As stepped stand |
| Food court | rj-satoyama, rj-roadside | Vending `ticket`; pickup counter (Counters `fastfood`); self-serve water; tables | — |
| Farmhouse soba (zashiki) | rj-satoyama (and soba trades in oldtown, snow, onsen) | Floors raised; Tables `chabudai`; Chairs `floor`; Getabako; Floors NEW option `irori` **(suggestion)**: sunken square hearth, ash bed, iron kettle on a pot hook | Irori ~0.9–1.2 square, frame 0.1 above the floor |
| Machiya / kura shop floor | rj-oldtown, rj-snow (gangi) | Floors raised + `agari-kamachi`; Shelving NEW kind `platform` (hira-dai: low wood display platforms) | Platform 0.4–0.6 h |
| Wagashi showcase | rj-oldtown, rj-snow, rj-onsen | Counters `case` + NEW goods option `wagashi` on lacquer trays | 0.9–0.97 h |
| Miso vats | rj-oldtown | Store containers NEW kind `vat` (cedar staves, bamboo hoops, a heaped top, a wooden paddle) | 0.45–0.9 dia, 0.45–0.9 h |
| Tea canisters and roasting drum | rj-oldtown | Store containers NEW kinds `canister` (tin chest), `roaster` (a hand-turned drum on a stand, at the front) | Canister ~0.3 dia, 0.4–0.5 h; drum ~0.5–0.6 dia |
| Sake brewer's shop | rj-oldtown, rj-snow | Alcohol: isshobin, 720 ml, NEW `komodaru` (straw-wrapped cask); tasting counter (Counters `store`, wood) | Komodaru 0.4–0.5 dia, 0.45–0.5 h |
| Lacquer and crafts | rj-oldtown, rj-onsen | Shelving `platform` + glass wall cases (Display cases `wall`) | — |
| Ski rental | rj-snow | NEW Sports gear racks `ski`: wall rack (slots), floor A-frame rack (close-props `skirack` is the street version), snowboard slot rack, boot cubbies (Lockers `boot`), boot dryer pegs; tuning bench (Counters `store` + vise); fitting bench | Ski slot pitch 0.10–0.12; rack 1.8–2.0 h; boot cubby ~0.35 w × 0.4 h × 0.45 d |
| Fish market | rj-port | Market stands NEW kind `fish`: styrofoam boxes (~0.6 × 0.4 × 0.15) on ice on a stepped stand, stainless tubs, price cards; NEW Live tank (glass tank on a stand, pump, net); scale on the counter; himono mesh trays | Tank 0.9–1.8 w, 0.45–0.6 d, 0.45–0.6 h on a 0.75–0.85 stand; stainless prep table 0.85 h |
| Seafood-bowl counter | rj-port | Counters `ramen`-like wood counter + `neta-case` fitting; Vending `ticket` | — |
| Minshuku dining room | rj-port, rj-onsen | Floors raised (tatami); Tables `chabudai`; Chairs `floor`; slipper rack at the genkan (Lockers NEW kind `slipper-rack`) | Slipper rack 0.9–1.2 w, 4–6 tiers, pitch ~0.12 |
| Souvenir shop | rj-onsen | Shelving `stepped`; bun steamer exists outside (`bunSteamer`) | — |
| Bathhouse lobby | rj-onsen | As sento (2.1) | — |
| Ryokan front | rj-onsen (also `rjo-post-inn`) | **(suggestion, hotels are painted today)** genkan step, slipper rack, wood front desk (Counters `store` hinoki), lounge armchairs | — |
| Coin laundry | rj-roadside | NEW Appliances: front-load washer, stacked dryer (2 tiers, round glass doors), big washer-dryer; folding table (Tables, counter height); bench; Vending NEW kinds `change`, `detergent` | Washer 0.7–0.8 w, 0.75–0.85 d, 1.1–1.4 h; stacked dryer 0.7–0.8 w, 0.8–0.9 d, 1.8–1.95 h; change machine ~0.4 × 0.35 × 1.4 |
| Bowling lobby | rj-roadside | Counters `store` (shoe rental) + Lockers `shoe` (rental shoe cubbies) + NEW Sports gear racks `bowling` (ball racks, 2–3 tiers); lanes and ball returns **(suggestion, large)** | Ball rack ~0.9–1.8 w, 0.9–1.1 h; lane 1.05 w |
| Drug store and supermarket | rj-satoyama, rj-snow, rj-roadside, plus `okt-shopping-center` in many packs | Shelving NEW kind `tall` (1.8 h); cosmetics tester wall; pharmacy counter (Counters `store`); checkout lanes (Counters NEW style `checkout` with basket rest and a bagging table); basket stand; Refrigerated cases | Checkout ~0.85–0.9 h |
| Game center **(suggestion: no `game-centre` trade in the data; TOKYO_PACKS_PLAN.md line 711 lists one)** | (tky-ekimae, rj-roadside bowling box) | Arcade: crane and photo booth exist; NEW kinds `rhythm` (drum, dance pad, button grid), `purikura` (a big curtained booth), `mahjong` (sit-down); Vending `capsule` banks | Purikura ~1.8 × 2.5 × 2.3 h |

## 3. Consolidated list, ranked by packs using it

Packs counted from the table in section 1 (out of 15). "Suggestion" pieces are counted where they
would go, marked (s).

### 3.1 NEW families

| Rank | New family | Kinds / main slots | Packs |
|---|---|---|---|
| 1 | **Shelving** | kind (gondola wall, gondola island, end cap, tall drug-store, magazine rack, stepped display, low platform (hira-dai), tilted tin stand, wall ledge, display table) · shelves · price strip · goods | 15 |
| 2 | **Refrigerated cases** | kind (reach-in door wall, open multideck, chest freezer, upright one-door) · doors · goods · light | 15 |
| 3 | **Counter fittings** (the guide lists fittings under 6.4; make them a family of loose items) | register, hot-snack case, oden well, bun case, coffee machine, neta case, water jug and cups, condiment caddy, chopstick box | 15 |
| 4 | **Kiosk machines** (or options of ATMs `kiosk`) | copier, payment/ticket terminal, photo printer | 15 |
| 5 | **Table dressing** (the guide lists it under 6.3; make it a family) | condiment tray (Japanese, Okinawan), menu stand, call button, tissue box | 14 |
| 6 | **Display cases** | plastic-food sample case (street side), wall glass case, free-standing case | 13 |
| 7 | **Lockers and cubbies** | getabako, slipper rack, clothes lockers, boot cubbies, rental-shoe cubbies, coin lockers | 11 |
| 8 | **Open kitchen line** | noodle boiler, stockpot range, yakitori grill, hood, bowl shelf | 10 |
| 9 | **Partitions** | noren (inside), sudare, shoji, lattice, low board | 9 |
| 10 | **Decor** | chochin, wall TV on a bracket, umbrella stand, neon wall sign, wall-hung instrument, figurines, menu tags | 9 |
| 11 | **Self-serve stations** | water and tea dispenser, drink bar | 7 |
| 12 | **Market stands** | stepped produce stand, crates and baskets, fish on ice, bins | 6 |
| 13 | **Pachinko islands** | machine (pachinko, pachislot), island row with card units and data lamps, end cap, ball box | 5 |
| 14 | **Store containers** | rice sacks and bins, miso vats, tea canisters and roaster, tofu tank | 4 |
| 15 | **Appliances** | washer, dryer, washer-dryer, massage chair, dial scale, hood dryer, tattoo chair | 4 |
| 16 | **Sports gear racks** | ski, snowboard, dive tanks, bowling balls | 3 (+ bowling (s)) |
| 17 | **Bathhouse fittings** | bandai, front desk, baskets | 2 |
| 18 | **Stage** | min'yo stage (platform, stool, mic stand, speaker) | 1 (+ livehouse in the Okinawa plan) |
| 19 | **Live tank** | glass tank on a stand, pump, net (could be a Market stands kind) | 1 |

### 3.2 New options for existing families

| Rank | Family | New option | Packs |
|---|---|---|---|
| 1 | Counters | style `konbini` (exists) used in all; NEW style `checkout` (basket rest, bagging table) | 15 / 7 |
| 2 | Floors | raised level (exists) + NEW edge `agari-kamachi` with a step stone | 11 |
| 3 | Chairs and stools | NEW kind `floor` (zabuton, zaisu) | 10 |
| 4 | Tables | `chabudai`/`izakaya` (exist) + NEW sizes for 4 and 6 at 0.33 h | 10 |
| 5 | Vending | NEW kind `ticket` (meal-ticket machine) | 10 |
| 6 | Counters | NEW slot `ledge` (raised serving ledge) for ramen, izakaya, seafood bowls | 9 |
| 7 | Alcohol on shelves | NEW bottles `awamori-1.8`, `kame-jar`, `komodaru` | 8 |
| 8 | Counters | front `case` (exists) + NEW goods `wagashi`, `heated`, `prize` | 8 |
| 9 | Chairs and stools | NEW kind `bench` (sento, ski shop, coin laundry, soba) | 6 |
| 10 | Chairs and stools | NEW style `pachinko` (swivel on a fixed post) | 5 |
| 11 | Floors | patterned carpet colorway (pachinko gold diamond); NEW option `pit` (horigotatsu); NEW option `irori` (s) | 5 / 3 / 3 |
| 12 | Counters | NEW style `standing` (top 1.00–1.05; needs a new section 7 row) | 3 |
| 13 | Vending | NEW kinds `change`, `detergent`; `capsule` banks (exists in the plan) | 2 (+ (s)) |
| 14 | Clothing racks | NEW garment `wetsuit` | 1 |
| 15 | Arcade machines | NEW kinds `jukebox`, `rhythm`, `purikura`, `mahjong` | 1 (+ game center (s)) |
| 16 | Tables | NEW kind `pool` (with its lamp) | 1 |
| 17 | Booths | famires use only; no new option | 3 |

### 3.3 Order suggested by the counts

1. Shelving, Refrigerated cases, Counter fittings and Kiosk machines (with Counters `konbini`):
   these finish the konbini, which stands in all 15 packs.
2. Display cases (sample case), Vending `ticket`, Table dressing, Counters `ledge` and `standing`,
   Open kitchen line: the ramen, soba and shokudo set.
3. Floors `agari-kamachi` and `pit`, Chairs `floor`, Lockers and cubbies, Partitions: the zashiki
   set (izakaya, soba houses, minshuku).
4. Pachinko islands.
5. The single-pack sets: market stands, store containers, appliances, gear racks, bathhouse, stage.

Before any recipe is written, fix the data gaps table in section 1 (the roadside konbini, sento,
coin laundry, bowling and Okinawa bar rows), or those buildings will roll the wrong recipe.
