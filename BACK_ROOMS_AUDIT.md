# Back rooms audit: every trade, its back of house, and the objects it needs

The user asked on 2026-12-18 for "an audit of what needs back rooms", then the objects those rooms
should reasonably hold, built at both levels of detail with their materials (painter, relief for
the normal map, finish), the whole deal.

## What exists today

- **Walk-in interiors:** three trades, diner (11), cafe (50) and konbini (18). Each has a back room
  and a restroom behind a partition (BACK_ROOMS_PLAN.md, phase B).
- **Every other trade:** a painted room behind the glass (js/view3d.js `roomUse`). It has no
  modelled interior yet, so no back room either.
- **The back-of-house catalog:** `rack`, `stock`, `restroom` and `kitchen` cover a kitchen, a stock
  room and a restroom. The catalog has no back office, break room, building services, bar cellar,
  pressing room or vault.

So the audit covers every trade the painter knows, not only the three walk-in ones. A trade's
recipe will come later, but its back room needs the same objects either way.

## The back room each trade needs

The room numbers are view3d's (`roomUse`). Kinds of back room:

- **K**, kitchen;
- **S**, stock room;
- **O**, back office;
- **B**, break room;
- **U**, utility closet (the water heater, the electrical panel, the mop sink);
- **R**, restroom;
- plus a trade's own room where it has one.

| Room | Trade | Packs | Back of house | Its own pieces |
|---|---|---|---|---|
| 11 | Diner | US, JP (famires, drive-in) | K, S (dry store), O, U, R | (built) |
| 50 | Cafe, juice bar | US, JP | K (prep and dish), S, U, R | ice machine, convection oven |
| 18 | Konbini | JP | S with the walk-in, O (the store office), U, staff R | safe, desk, time clock |
| 6 | Fast food | US | K (fry and grill line, walk-in), S, O, B, U, R | ice machine, pan racks |
| 7 | Dining room (family restaurant) | US, JP pension | K, S, O, U, R pair | convection oven, ice machine, mixer |
| 10 | Coffee and donuts | US | K (bakery: fryer, proof racks), S, U, R | mixer, pan racks, ingredient bins |
| 12 | Pizzeria | US | K (dough room: mixer, dough racks, walk-in), S, U, R | mixer, pan racks, ingredient bins |
| 19 | Ramen or noodle counter | JP, Hawaii (saimin) | K (stock pots, noodle prep), S, U, R | stock-pot range, ice machine |
| 20 | Izakaya or snack bar | JP | K, a drinks store (kegs, crates), U, R | kegs and CO2 |
| 21 | Shokudo or soba house | JP | K, S, U, R | stock-pot range |
| 25 | Takeout counter | JP | K, U | wok range |
| 36 | Takeout (Chinese, plate lunch, barbecue) | US | K, S, U, R | wok range, ice machine |
| 44 | Taqueria | US | K, S, U, R | stock-pot range, ice machine |
| 45 | Banquet hall | US | K (large), S, B, U, R pair | convection ovens, pan racks |
| 46 | Oyster or seafood bar | US | K, a cold room (walk-in), U, R | ice machine |
| 41 | Fish market | US | a cutting room (worktables, sinks, ice), walk-in, U | ice machine |
| 42 | Ice cream | US | a freezer room (chest freezers), S, U, R | (chest freezers exist) |
| 43 | Bar, pub, saloon, jazz club | US, Okinawa | the cellar (kegs, CO2, cases, ice), O, U, R pair | kegs and CO2, ice machine, safe |
| 27 | Karaoke | JP | a drinks pantry (K-lite), S, O, U, R | kegs and CO2, ice machine |
| 26 | Pachinko | JP | the counting room (O with a safe), S (prizes), U, R | safe, desk |
| 47 | Casino | Las Vegas | the cage and count room (O, safe, vault), S, B | vault door, safe, desk |
| 48 | Theatre or cinema lobby | US | concession stock (S), O, U, R pair | (racks and stock exist) |
| 49 | Hotel lobby | US, JP | the back office (O), luggage store (S), B | desk, files, safe |
| 17 | Bank hall | US | the vault, the back office, B, U | vault door, deposit boxes, safe |
| 2, 16, 37 | Office, realtor, tax office | US | files and copier (O), break room (B), U, R | desks, files, kitchenette |
| 28 | Japanese office | JP | the tea kitchen (kyuto-shitsu), files, U, R | kitchenette, files |
| 1, 9 | Shop, convenience, pharmacy | all | S, O, U, R | desk, safe, time clock |
| 13, 14 | Antiques, boutique, gifts, gallery (40) | all | S (racks, garment rails, crates), O, U | (racks exist; flat cart) |
| 15 | Marine supply | US coast | S, U | pallet jack, flat cart |
| 22, 23, 24 | Counter shop, sake shop, greengrocer | JP | S (crates, totes, a reach-in), U | hand truck exists |
| 33, 34, 35, 38 | Liquor, phones, books, cards | US | S, O, U | pallet jack, flat cart |
| 39 | Mattresses | US | a warehouse bay (S) | pallet jack |
| 30, 31 | Salon, nails | US | the dispensary (color bar: counter, sink, shelves), towel laundry, B, U, R | (washer and dryer exist) |
| 32 | Cleaners, coin laundry | US, JP | the pressing room (presses, spotting board, boiler), U | press, spotting board, boiler |
| 5 | Chapel | US | the vestry (O, garment rail), U, R | desk, files |
| 3 | Warehouse, fish house | US | (the room is all back of house) | pallet jack |

## The objects

What every back room shares, and what single trades add. **Have** means it is in the catalog
already. **New** means it is built by this audit.

### Every back room (offices, break rooms, utility)

| Object | Status | Family and kind |
|---|---|---|
| Restroom fixtures, mop sink | Have | `restroom` |
| Industrial shelving, stock, crates, totes, hand truck, trash can, mop bucket | Have | `rack`, `stock` |
| Staff lockers | Have | `lockers` (`clothes`, `coin`) |
| Break table and chairs | Have | `table`, `chair` (office style) |
| Office desk (steel or laminate, drawer pedestal) | New | `office` `desk` |
| Task chair (five-star base on casters, gas lift) | New | `office` `taskchair` |
| Filing cabinet (vertical, two to four drawers; lateral) | New | `office` `filer` |
| Safe (floor safe with dial and handle; drop safe with slot) | New | `office` `safe` |
| Kitchenette (base and wall cabinets, sink, faucet) | New | `office` `kitchenette` |
| Microwave | New | `office` `microwave` |
| Mini fridge | New | `office` `minifridge` |
| Coffee brewer (pour-over with its warmers and pots) | New | `office` `coffee` |
| Time clock with card racks | New | `office` `timeclock` (wall) |
| Notice board (cork with pinned sheets, or whiteboard) | New | `office` `board` (wall) |
| Tank water heater (gas: draft hood and flue; electric) | New | `utility` `heater` |
| Electrical panel (one or two, with conduit) | New | `utility` `panel` (wall) |
| Step ladder (open A-frame) | New | `utility` `ladder` |
| Mop and broom rack with tools | New | `utility` `broomrack` (wall) |
| Fire extinguisher on its bracket, with its sign | New | `utility` `extinguisher` (wall) |
| Pallet jack | New | `utility` `palletjack` |
| Platform cart or two-shelf utility cart | New | `utility` `cart` |
| Steam boiler (the cleaner's) | New | `utility` `boiler` |

### Kitchens (new kinds on `kitchen`)

| Object | For | Kind |
|---|---|---|
| Ice machine (cuber head on its bin) | bars, cafes, fast food, seafood, fish market, takeout | `icemaker` |
| Planetary mixer (floor, bowl, guard) | pizzeria, donuts, bakery, family restaurant | `mixer` |
| Stock-pot range (low, with its pot) | ramen, shokudo, taqueria | `stockpot` |
| Convection oven (one or two stacked, on a stand) | cafe, banquet, family restaurant | `convection` |
| Sheet-pan rack with its pans | donuts, pizzeria, banquet, bakery | `panrack` |
| Wok range (two or three holes, faucet, chimneys) | Chinese takeout | `wok` |
| Ingredient bins (flour, sugar; sliding lids) | pizzeria, donuts | `bins` |

### Cellar (a new family, `cellar`, in js/furnish-trades.js)

| Object | For | Kind |
|---|---|---|
| Kegs (half barrel, quarter, sixtel; tapped rows and stacks) | bars, izakaya, karaoke | `cellar` `kegs` |
| CO2 cylinders chained or strapped to the wall with a regulator | bars, izakaya, karaoke | `cellar` `co2` |

### Trades of their own

| Object | For | Family and kind |
|---|---|---|
| Utility press (buck, head, frame, pedals) | cleaners | `pressing` `press` |
| Spotting board (board, gun, bottles) | cleaners | `pressing` `spotter` |
| Vault door (round, open, with its bolts and day gate) | bank, casino | `vault` `door` |
| Safe deposit boxes (a wall of numbered doors) | bank | `vault` `deposit` |

### New materials

| Material | What | Used by |
|---|---|---|
| `galvanized` | zinc spangle, a dull metal | the water heater's jacket and flue, panels, ducts, the mop rack |
| `treadplate` | diamond-pattern aluminum, the raised lozenges in the relief | the pallet jack's forks and cart decks, the hand truck's nose plate |
| `cork` | granular cork, a pitted relief | the notice board |
| `fiberglass` | glossy colored resin with a faint fiber weave | the ladder's rails |

## Not in this pass

- The rooms themselves: recipes for these trades come with their front rooms. This audit's
  objects are ready for them.
- The men's and women's restroom pair, the konbini staff restroom and the diner's pass window (see
  BACK_ROOMS_PLAN.md).
- A theatre's projection booth and a casino's count-room money counters. Neither is seen from a
  door, so they wait for a real need.

## Built (2026-12-18)

Every object above is built, at L0 and L1, from library materials (painter, relief for the normal
map, finish): `office` (js/furnish-office.js), `utility` and `vault` (js/furnish-utility.js), seven
new `kitchen` kinds, `cellar` and `pressing` (js/furnish-trades.js), and the four new materials.
Each family passes furniture-check at 600 rolls. FURNITURE_GUIDE.md sections 6.26–6.29 describe
them. The cellar and pressing pieces are their own families rather than kinds on `stock` and
`laundry`: their slots (keg size, tapped or stacked, cylinder size, chain or strap) don't fit those
families' grammar.

