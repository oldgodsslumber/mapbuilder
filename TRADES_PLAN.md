# Repair and trade shops, and material yards: floor plans

The second and third industry families of INDUSTRY_PLAN.md. Floor plans only, drawn flat; nothing is built in 3D and nothing uses them yet.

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

## Checks

`node tests/trade-plans.mjs [type] [how many]` tries every type on each of its packs' lots and on lots 12% larger. It checks that: areas tile the lot and each floor; nothing overlaps; every room opens on the open floor; every upstairs room is reached from the stairs; a car reaches every bay, or a truck every bay and yard area; every door is reached on foot; the same seed gives the same plan; plans differ from each other. Last run, 24 seeds a lot: 6,912 plans, all passed, 2% spare ground on average.

## Left out

- Buses, streetcars, power, factories, docks (later families).
- Parking garages: nyt-garage, bbr-parking-garage, sfd-parking-garage.
- rjr-precast, okv-pottery, rjs-rice-shed, rjs-tea-factory, hnw-hotel-laundry, sfr-bakery: closer to factories and food plants.

## Before wiring

- Tire shops on 60 x 80 lots have no plan: too much ground for one shop. Those lots should be split or go to another type.
- The works system also has no plan for 60 x 80 lots.
- The big yards are drawn as rows. Their sheds, racks and bins are new furniture to model.

## Sources

Read as search summaries, not page by page.

1. [Lift spec sheet, bay sizes](https://cdn.shopify.com/s/files/1/0758/0037/9685/files/SA10-Spec-Sheet.pdf)
2. [Lift manual, bay sizes](https://www.manualslib.com/manual/1513357/Dannmar-M-6.html?page=14)
3. [Paint booth sizes](https://mechanicsuperstore.com/ideal-psb-sdd26b-ak-side-down-draft-paint-spray-booth/)
4. [Building Products Digest, drive-through sheds](https://issuu.com/building-products/docs/bpd_12011990/s/28769387) (one of several 1990s articles the search summarized together)
5. [Truck scale buying guide](https://www.mt.com/us/en/home/library/guides/transport-logistics/truck_scale_buying_guide.html)
6. [Wisconsin DOT, salt sheds](https://wisconsindot.gov/Documents/doing-bus/local-gov/hwy-mnt/mntc-manual/chapter06/06-20-86.pdf)
7. [Ota City factory apartments](https://www.city.ota.tokyo.jp/sangyo/kogyo/sangyou_sien_shisetsu/honhanedakojoapart.html)
