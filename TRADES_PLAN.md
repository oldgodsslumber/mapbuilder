# Repair and trade shops, and material yards: floor plans

The second and third industry families of INDUSTRY_PLAN.md. Their outsides are built in 3D, and their ground floors can be walked into.

## In the app

- Only buildings newly placed or re-zoned get a plan (`b.industryPlan`); all others stay as they were.
- `js/industry-plan.js` turns a plan into the same shape as the warehouses' (`MB.industryPlan.of(b)`, family `trade`). The plan sets the building's size.
- The 13 types that suit the works system get a works where the lot allows it, and these rules where it does not.
- `js/trade-yard.js` says what stands on each plot, by the plot's label (`KINDS`). To change a plot, change its row there. One yard has one make of shed and one machine color.
- `js/trade-3d.js` draws the new things: bins, skips, stacks, salt sheds, silos, attachments. Sheds, racks and pallets are furniture, drawn by `js/works-live.js`.
- A large yard has longer rows of the same thing, not more small ones; its lesser sheds, fuel tank and wash pad are limited.

## Two ways to a plan

**1. The works system we already have** (`js/works-carve.js`, venues with an "outside"). It needs a lot about 5 m wider and 20 m deeper than the building, so it suits the wider US lots. To use it, a type gets `works` and `minLot`. Each was tried with four seeds on each lot below, at the venue's own building sizes.

| Types | Venue | Lots that work | Left to the new rules |
|---|---|---|---|
| smw-tire-and-auto, dsw-tire-shop | auto-garage | 36x44, 30x50, 36x50 | |
| jht-metal-shop, jtv-maintenance | auto-garage | 20x40 (smallest building), 30x45 | 40x60, 50x70 |
| smw, pnw pole buildings, dsw-steel-building, sgf-metal-building, both block shops, workshop | construction-company | 30x50, 33x54 (30x42 with the smallest building only) | 30x42, 60x42 |
| lvs-sign-shop | sign-shop | 25x40, 40x42, 40x60, each with a building size that suits it | |
| sgf-boat-works | boat-repair | 30x50 | 30x42, 60x42, 60x80 |

These 13 types are listed in `Q.WORKS`. laf-auto-body also fits auto-garage, but that has no paint booth, so it uses the new rules.

**2. New rules** (`js/trade-rules.js`, `js/trade-carve.js`), for city lots, Japan, body shops and yards. Building and lot are sized together, as with the warehouses, so a pack's own building widths and depths no longer apply. 66 types have rules here, including 12 of the 13 above as a fallback on other lots.

## How a lot is laid out

- **Wall to wall:** at the sidewalk or behind a small forecourt, with a yard behind.
- **Court:** the building at the back, cars waiting in front.
- **Side:** the building along one side, big doors on its flank, a drive beside it.
- **Yard:** the shop near the street with its counter facing it, one lane past it, and lanes between rows of sheds, racks, stacks and bins. A truck scale stands in the lane of coal and cane yards.

## What is inside

- **Garages:** counter and waiting, parts, oil and compressor, restroom; bays across the front (at most two cars deep) or on both sides of a way in; benches and tire racks behind.
- **Body shops:** the same, with a paint booth behind a prep bay or at the end of the way in, and a paint mixing room.
- **Workshops:** a loading bay, one or two ways through, and work areas by trade: metal, machine, plating, print, signs, wood, barrels, builders, boats, surfboards, nets, blocks.
- **Upstairs:** a home above small Japanese shops, garages in Okinawa and the DC alley stable; workrooms and stock elsewhere. Stairs line up.

## Sizes

| Looked up | Real | Here |
|---|---|---|
| Lift bay | 14 x 24 ft best; 14 x 20 ft least (1, 2) | mostly 3.3 to 5.1 m x 6.2 to 7.6 m, a lone bay wider; Japan from 3.1 m x 5.4 m |
| Paint booth, inside | 14 x 26 ft (3) | about 4.4 x 8 m |
| Lumber yard lane | 20 ft least, 24 ft better (4) | 6.4 or 7 m; 5.4 m in Japan |
| Truck scale | about 70 ft; the way on, twice its width (5) | 3.2 m x 7 to 12.6 m (length cut to 60%) |
| Salt shed | 60 x 40 ft (6) | 7 to 14 m long, 5.5 m deep and up |
| Small factory units, Ota, Tokyo | 100 m2 each on the ground floor (7) | 50 to 150 m2 |

Everything else (rooms, benches, bins, racks, machine bays, home rooms) is our own figure.

## Night and distance

- Light: poles at the ends of the lanes and floodlights on the shop's walls that face its yard (`I.floods` in `js/industry-3d.js`). To make a yard brighter or darker, change the `e` values in `I.lamps`.
- Furniture in a yard has its own copy of the furniture materials (`outdoor` in `js/works-live.js`), so it darkens at night with the sky and takes the light of the lamps.
- A yard is drawn in 30 m parts. A part has full detail while the camera is within 30 m of it; farther off it is one plain mesh. `PART` and `PNEAR` in `js/works-live.js` set both distances.

## Checks

`node tests/trade-plans.mjs [type] [how many]` tries every type on each of its packs' lots and on lots 12% larger. It checks that: areas tile the lot and each floor; nothing overlaps; every room opens on the open floor; every upstairs room is reached from the stairs; a car reaches every bay, or a truck every bay and yard area; every door is reached on foot; the same seed gives the same plan; plans differ from each other. Last run, 24 seeds a lot: 7,104 plans, all passed, 2% spare ground on average.

`node tests/trade-place.mjs [part of a type] [how many a street]` places them in the app without a browser and runs their drawing code: doors in their walls, things on their plots and clear of doors, older buildings unchanged.

## Left out

- Buses, streetcars, power, factories, docks (later families).
- Parking garages: nyt-garage, bbr-parking-garage, sfd-parking-garage.
- rjr-precast, okv-pottery, rjs-rice-shed, rjs-tea-factory, hnw-hotel-laundry, sfr-bakery: closer to factories and food plants.

## The rooms

Every area below is furnished on the ground floor (`js/trades-inside.js`, on the walls, doors and lamps of `js/industry-inside.js`). A type that got a works on its lot has the works' inside instead.

- Each area has a list: what it is for, one for so many square meters, and what goes along its walls. One model of a thing for the whole place, what is on it varies.
- Lift bays get one model of lift that fits every bay, and most have a car on it. Body, prep and second-car bays have a car on its wheels, or an engine out on a stand. Machine bays have a tractor, a forklift, a pickup, a van or a box truck.
- Garages let by the month have a car, a workshop or things in storage.
- New machines are the `craftfix` family (`js/furnish-tradeshops.js`).
- **Upstairs opens in the wide US shops.** From 9.5 m wide, and deep enough, a shop of two floors has a stair room the stairs go into (3.1 m wide, 5 to 6.4 m deep by the floor's height) with a small open stair hall at its door, on both floors. Upstairs are stock, an office, a second workroom, a break room, or studios; closed rooms keep to the hall and the open floor takes what is behind them. The ground floor gives up a few meters of its side rooms, no bay.
- **Upstairs stays closed** in the narrow US shops, in every Japanese one (their stair rooms are 2 to 2.8 m wide; the stairs need 2.8 x 4.9 m for a 3.2 m floor) and where the floors above are a home (`dcr-alley-stable`). The stair room is a store room there.
- `node tests/trades-inside.mjs` lays out every type in Node. `tests/industry-inside.mjs` has some of them in the browser.

| Kind | Types | Rooms | Work areas |
|---|---|---|---|
| repair garage | nyc-garage, nyo-auto-repair, dcr-auto-repair, nsg-auto-garage, ngd-auto-garage, chf-alley-garage, bbr-alley-garage, dcr-alley-stable, sfr-garage-workshop, lad-garage-workshop, sdd-auto-shop, hnw-auto-shop, hnn-auto-shop, tkr-garage, okt-auto-shop | Counter and waiting, Parts room, Oil and compressor | Car bays, Engine bench, Tire racks, Tool chests, Parts washer, Brake lathe and bench |
| body shop | btd-body-shop, chb-auto-body, laf-auto-body | Counter and waiting, Parts and panels, Paint mixing, Compressor, Paint booth | Car bays, Panel racks, Frame straightener tools, Sanding bench, Welding bench |
| tire shop | smw-tire-and-auto, dsw-tire-shop | Counter and waiting, Tire store, Compressor | Car bays, Tire racks, Tire changers and balancers, Wheel racks |
| garage row | chb-garage-row | none | Garages, one car each |
| machine garage | dcf-maintenance-yard, rfl-implement-dealer, rfl-quonset-shop, jht-road-shop, jtv-snowcat-barn, jtv-maintenance, rjr-machinery, rjy-plough-shed, jhv-equipment-yard, rjy-road-depot | Office, Crew room, Parts room, Oil store | Machine bays, Welding bench, Parts racks, Tool chests, Hose and hydraulics bench, Tire racks |
| metal shop | chf-bow-truss-shop, nsg-canal-workshop, hnn-quonset, smw-block-shop, dsw-block-shop, jht-metal-shop, workshop | Office, Tool crib, Compressor and gas | Steel racks, Welding tables, Shear and brake, Saws, Grinding, Layout tables, Finished work, Plasma table |
| machine shop | tks-machi-koba, tkb-machi-koba, okn-port-shop | Office, Tool room | Lathes, Milling machines, Drills and taps, Presses, Grinders, Bar stock racks, Inspection bench, Deburring bench, Packing |
| plating works | tkb-plating | Office, Chemical store | Plating tanks, Rinse tanks, Racking benches, Drying, Polishing, Water treatment (closed), Packing |
| print shop | tks-print-shop, okn-printworks | Counter, Plates and proofs, Ink store | Presses, Paper store, Cutter, Folding and binding, Digital printers, Packing |
| sign shop | lvs-sign-shop | Counter and samples, Design office, Paint store | Sign making tables, Sheet racks, Letter bending bench, Wide printers, Spray room (closed), Wiring bench, Finished signs |
| wood shop | nfq-carriage-house, ngd-carriage-workshop, bbr-carriage-house, rjo-workshop, rjs-timber-yard | Office, Hardware and tools, Dust collector | Saws and planer, Benches, Lumber racks, Assembly, Finishing room (closed), Finished work, Clamps and glue-up |
| barrel shop | nfq-cooperage | Office, Hoops and tools | Stave stacks, Barrel raising, Firing pots, Heads and joinery, Finished barrels, Hoop bench |
| builders' shop | smw-pole-building, pnw-pole-building, dsw-steel-building, sgf-metal-building, tkr-builders-yard | Office, Tool crib, Crew room | Material racks, Saws and benches, Pipe and conduit racks, Job staging, Fittings bins, Welding bench, Ladders and scaffold |
| boat shed | sgf-boat-works, sdb-boat-shed, rjp-boatyard | Office, Paint and resin store, Parts room | Boat bay, Engine bench, Rigging bench, Sail and canvas loft, Wood shop, Propellers and shafts |
| surfboard shop | sdb-surfboard-shaper | Counter and boards, Resin store | Shaping room (closed), Glassing room (closed), Sanding room (closed), Blanks rack, Curing racks, Second shaping room (closed), Finished boards |
| net shed | rjp-net-shed | Office, Rope and floats | Net mending floor, Net racks, Trap stacks, Engine bench, Buoys and flags |
| loading shed | bdt-loading-shed | Office, Hand trucks | Sorting floor, Crates in, Crates out, Repair bench, Locked cage |
| block shop | okt-block-works | Office, Mold store | Block machine, Mixer and hopper, Curing racks, Pallets, Repair bench |
| yard office | jht-lumber-yard, pnw-lumber-yard, btd-coal-yard, okv-cane-yard | Sales counter, Office, Break room | Tools and hardware, Shelves, Will-call pickup, Samples, Orders desk |

All kinds also have a restroom, and stairs where there is a floor above. The floors above are homes, studios, or workrooms and stock.

## Sources

Read as search summaries, not page by page.

1. [Lift spec sheet, bay sizes](https://cdn.shopify.com/s/files/1/0758/0037/9685/files/SA10-Spec-Sheet.pdf)
2. [Lift manual, bay sizes](https://www.manualslib.com/manual/1513357/Dannmar-M-6.html?page=14)
3. [Paint booth sizes](https://mechanicsuperstore.com/ideal-psb-sdd26b-ak-side-down-draft-paint-spray-booth/)
4. [Building Products Digest, drive-through sheds](https://issuu.com/building-products/docs/bpd_12011990/s/28769387) (one of several 1990s articles the search summarized together)
5. [Truck scale buying guide](https://www.mt.com/us/en/home/library/guides/transport-logistics/truck_scale_buying_guide.html)
6. [Wisconsin DOT, salt sheds](https://wisconsindot.gov/Documents/doing-bus/local-gov/hwy-mnt/mntc-manual/chapter06/06-20-86.pdf)
7. [Ota City factory apartments](https://www.city.ota.tokyo.jp/sangyo/kogyo/sangyou_sien_shisetsu/honhanedakojoapart.html)
