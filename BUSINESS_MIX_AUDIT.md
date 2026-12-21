# Business mix audit (2026-12-20)

The question: does each regional pack's commercial zoning put the businesses there that the place
really has? The first pass of the interiors built 48 kinds of room, but the packs roll only a few
of them. Coastal New England's Main Street was gift shops, galleries and outfitters. Northeast
Colonial's village center was antiques, boutiques, a marine supply and a realtor at every density,
with no coffee, bakery, grocer, restaurant, tavern or salon.

**Tool:** `MB_TEST_PORT=9540 node tests/zone-mix.mjs [pack ...] [--use commercial] [--json f]`.
For each pack and density it prints what you walk into, as `recipe/trade share%`, weighted the way
the zoning rolls it. It uses the real rule: B.roomUser, then K.recipeOf. `closed` means not walk-in
(big boxes, malls, workshops, karaoke and sento for now).

## How the fixes are made

- **New trades** mapped onto rooms that already exist (js/buildings.js US_TRADE, TRADE_SIGNS,
  TRADE_WORDS, AWN):

  | trade | room | kind |
  |---|---|---|
  | `cafe` | 50 | coffee shop, rolled by the look |
  | `bakery` | 50 | bakery cafe |
  | `restaurant` | 7 | sit-down, kind rolled by the look |
  | `grocer` | 9 | neighborhood grocery (new kind, `grocery`) |
  | `market` | 24 | produce market |
  | `barber` | 30 | barbershop |
  | `diner` | 11 | |

  A kind can be pinned after a slash, as before: `restaurant/bistro`, `restaurant/italian`,
  `restaurant/seafood`, `bar/tavern`, `bar/taproom`, `cafe/espresso`.
- **New building types, not edited ones.** A shop's trade is re-derived from its type's trade list
  on every load, and a saved map keeps its own copy of the style library. So the fix adds new types
  (a Main Street row with the real mix, a tavern, a coffee cottage). A migration (`fillZones`) adds
  them to saved maps, where new zoning picks them up and everything already standing keeps its shops
  (roll once). Existing types are left alone except to recycle one into a neighboring pack.

## Findings and targets, pack by pack

### New England (batch 1, DONE: migration 108 -> 109)

- **Coastal New England.**
  - Before: medium was gifts 18%, inn 17%, restaurant 17%, gallery 12%, outfitter 12% and no
    coffee, bakery, bar or grocer.
  - Now (medium): food and drink about 45% (restaurants, inn dining room, cafes, bakeries, pubs,
    taverns, ice cream), plus boutiques, a grocer and a produce market, a salon now and then.
  - New types: `cne-main-street-row`, `cne-cafe-cottage`, `cne-harbor-tavern`.
- **Northeast Colonial.**
  - Before: antiques 30%, boutiques 30%, marine 16%, realtor 16% and a bank, at every density.
  - Now: those still lead, beside taverns, restaurants, cafes, bakeries, a grocer, a pharmacy, a
    salon and a barber.
  - New types: `nec-village-row`, `nec-tavern`; the coastal general store is recycled in.
- **Banks and real estate** (the user's note): the colonial bank hall is cloned into Coastal NE
  (`cne-savings-bank`) and the Northeast city (`cnu-branch-bank`; the classical `cnu-savings-bank` was already there). Coastal NE gets a real estate
  office (`cne-realty-office`), and the city's row gets more realtors and tax offices. Banks are
  now 2–11% and realtors 2–9% across New England's commercial zones.
- **Classic Northeast urban.**
  - Before: a good working-class mix (general, takeout, cleaners, pizza, diner, liquor, salons),
    but no coffee, bakery, bar or barber.
  - New: `cnu-shop-row`.
- **Boston.**
  - Brick Rows gains Charles Street's cafes, bistros, boutiques and antiques (`bbr-charles-street-row`).
  - Three-deckers gain the squares' pubs, barbers, bakeries and coffee (`btd-neighborhood-row`).
  - Downtown gains the North End's Italian restaurants, espresso bars and pastry shops
    (`bdt-north-end-cafe`), and Downtown Crossing's coffee, lunch places and pubs (`bdt-downtown-row`).

### New York and Chicago (batch 2, DONE: migration 112 -> 113)

No new trades: a taqueria is `restaurant/mexican` (the taqueria kind). One new type per pack, each
on its pack's own shop-row build, filling low, medium and high:

- **NYC brownstone** `nyc-avenue-eateries`: coffee, a bakery, red-sauce and bistro dinners, a
  tavern and a pub, a barber, a deli (grocer), a pharmacy. Medium: food and drink about 30%, from
  pizza and takeout alone.
- **NYC outer boroughs** `nyo-neighborhood-row`: bakeries, coffee, Italian and Mexican, Irish bars,
  barbers, delis, a pharmacy.
- **Manhattan towers** `nyt-avenue-eateries`: lunch places, coffee, bars, a steakhouse, pharmacies
  under the lofts. Galleries and books drop from 64% to about 40% of medium.
- **Chicago flats** `chf-neighborhood-row`: Polish and Mexican bakeries, taquerias, coffee,
  barbers, a grocer and a produce market.
- **Bungalow belt** `chb-neighborhood-row`: bakeries, taquerias, a family restaurant, coffee,
  barbers.
- **The Loop** `chl-loop-eateries`: lunch places, coffee, taverns, a steakhouse, pharmacies.

### New Orleans, DC and Jackson (batch 3, DONE: migration 113 -> 114)

- **French Quarter** `nfq-eatery-townhouse`: Creole dining rooms, oyster bars
  (`restaurant/seafood`), coffee and beignets, bars and jazz under a double gallery.
- **Garden District** `ngd-magazine-street-row`: Magazine Street's cafes, restaurants, oyster bars,
  bars, a bakery, a grocer and a barber beside the boutiques.
- **Shotgun streets**: left as they were (corner bars and po-boy takeout already).
- **DC rowhouse** `dcr-avenue-eateries`: U Street's coffee, bars, restaurants, bakeries, barbers.
  **DC downtown** `dcd-lunch-row`: lunch places, coffee, bars, pharmacies.
- **Jackson town** `jht-eatery-front`: saloons, a steakhouse, coffee and a bakery behind false
  fronts. **Teton Village** `jtv-apres-row`: apres-ski bars, restaurants, coffee; outfitters
  drop from 61% to under half of low.

### West Coast, Honolulu, suburbs, farm country (batch 4, DONE: migration 114 -> 115)

- **LA flats** `laf-taco-mini-mall` (taquerias, a panaderia, coffee, a barber in a mini-mall) and
  `laf-boulevard-eateries` (restaurants, coffee and bars on the boulevard).
- **SF rows** `sfr-eatery-corner`: corner bars, bakeries, coffee, burritos under the flats.
- **Honolulu** `hnn-coffee-row` and `hnw-cafe-bar`: coffee at last, bakeries, bars.
- **Suburbs** (all four packs) `sub-neighborhood-strip`: coffee, a barber, a family restaurant, a
  Mexican place, a bar and pizza in a small strip; the Southwest adds `dsw-mexican-strip`.
- **Farm country** `rfl-tavern-cafe-block`: the town's tavern, coffee shop, diner, bakery, barber.
- **The espresso stand** was already fixed: the type's own kind (`venue: 'espresso'`) wins.

### Japan (batch 5, DONE: migration 115 -> 116)

- **Okinawa coast**: the `diner`, `tattoo`, `surplus` and `dive` trades now have rooms (the diner
  room 11, a salon chair room, a general store, a marine shop) instead of a bare generic shop.
  The same trades map the same way in every Japanese pack.
- **Bakeries** in Japan now open as eat-in bakery cafes (room 50) instead of a generic shop.
- **Tokyo residential** `tkr-bakery-kissaten`: the station street's bakery, kissaten and a coffee
  chain. **Shitamachi** `tks-kissaten-front`: kissaten, two to a lane, and the odd bakery.
- Still closed: karaoke (27) and sento. Karaoke is the last room type on INTERIORS_PLAN and waits on
  the user's design for walls inside rooms.

## Order of work

1. New England (done).
2. New York and Chicago (done).
3. New Orleans, DC, Jackson (done).
4. West Coast and Honolulu, the suburban packs, rural farmland, the espresso stand fix (done).
5. Japan's trade fixes and kissaten (done).

Each batch ends with zone-mix before and after, the interiors checks for the rooms it newly rolls,
one migration per batch, and the suite.
