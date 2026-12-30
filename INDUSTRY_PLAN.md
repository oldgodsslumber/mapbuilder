# Industry: warehouses

Status: floor plans only (2026-12-29). Nothing is in the app yet: the files below are not in index.html, and no building changes. Trucking (truck terminals, distribution centers, delivery depots, mail and freight terminals, container yards) is planned apart, on branch `industry-trucking`.

## What it does

A warehouse's lot and its floor are laid out together, so that every dock door opens on the truck court. New or re-zoned buildings only; the same seed gives the same plan.

- `js/dock-rules.js`: trucks, courts, dock rows, stalls, gates, and a check that a truck gets where it stands. Shared with trucking.
- `js/ware-rules.js`: the 49 types, their nine kinds, every sort of area.
- `js/ware-carve.js`: the plans, the racks in them, and what is wrong with a plan.
- `tests/ware-plans.mjs`: every type over the lot sizes its own packs give it. No browser.

Why not `js/works-carve.js`: it lays a yard round a building that already stands. Here the dock wall, the court and the rooms have to be sized together.

## The kinds

| Kind | Types | How it lies on its lot |
|---|---|---|
| Large warehouse | 7 | docks to the street, a court down one side, or office in front and docks behind; trailers parked on the largest lots |
| Small warehouse | 9 | the same three, smaller trucks; Japanese ones have a shallower court and reach trucks |
| Cold storage | 6 | freezer, cooler, fish or ice rooms off a cold dock floor, cooling machines; in cities wall to wall |
| Rail-side | 3 | trucks in front, a platform and siding behind |
| Wharf shed | 2 | trucks in front, the quay behind if the lot is on water, otherwise a siding |
| Pier shed | 1 | trucks drive in through the end, aprons on three sides |
| City warehouse of many floors | 16 | wall to wall: doors on the sidewalk, or one to three truck bays inside; one floor repeated above |
| Self-storage rows | 4 | drive-up rows down or across the lot, office by the gate |
| Self-storage in an old warehouse | 1 | wall to wall, units on every floor |

Every floor has an office with the front door, restrooms, a break room, a dock floor, a main aisle, and stock. Longer ones add charging, packing, a locked cage, pallet repair, lockers, records or a sample room. Buildings of many floors have two or more stairs and a freight lift in the same place on every floor.

## Sizes

| What | Looked up | Used |
|---|---|---|
| Truck court, 53 ft trailers | 120 ft (36.6 m) at least [1]; 185 ft (56 m) in one large cross-dock [2] | 24 to 30 m, with 40 ft trailers. Trucks need more to turn in life |
| Dock door spacing | 12 ft (3.66 m) used in a maker's worked example [3] | 3.66 m |
| Dock height | 48 to 52 in [1] | 1.2 m |
| Aisle, counterbalanced lift truck | about 12 ft (3.7 m) [4] | 3.3 m |
| Aisle, reach truck | 8.5 to 10.5 ft (2.6 to 3.2 m) [5] | 2.7 m, in Japan and in old buildings |
| Clear floor behind the docks | 60 ft (18 m) in big new ones [6] | 3 to 9 m, about a fifth of the depth |
| Self-storage buildings | 30 ft deep (9.1 m), or 40 ft for two 20 ft units back to back [7] | 6 to 12.2 m |
| Drive between storage rows | 20 ft (6.1 m) at least, 25 ft common [7] | 6.1 to 7.6 m; 5 to 6 in Japan |
| Apron on a quay with one track | 9 m [8] | 7.4 m |

**Not found, so ours:** post spacing and lift sizes in old lofts, the size of Japanese docks, the share of office, and where the cooling machines go. Freezers and coolers each have their own room, and the dock floor before them stands for the cold vestibule guides ask for [9].

## Left for later families

- **Trucking (other branch):** distribution-center, chb-truck-terminal, chl-loading-dock, tkr-depot, tke-depot, tkm-service, tkm-mail-terminal, tkb-logistics, rjr-logistics, rjr-distribution
- **Food plants:** cne-fish-processor, bdt-seafood-shed, bbr-laundry-loft, sdb-brewery, lad-produce-market, rjp-fish-market
- **Material yards:** jht-lumber-yard, pnw-lumber-yard, btd-coal-yard, rjs-timber-yard, okv-cane-yard
- **Power and utilities:** dcd-substation, dcf-substation, tkm-substation, tke-exchange, rjh-tank-house
- **Depots, barns and docks:** nyo-bus-depot, dcd-bus-garage, okn-bus-depot, btd-car-barn, dcr-car-barn, nsg-streetcar-barn, sfr-cable-car-barn, tkr-rail-depot, tkm-rail-shed, jtv-snowcat-barn, rjy-road-depot, pnw-ferry-terminal, sgf-ferry-landing, tkb-shipyard
- **Parking:** dcd-parking-garage, chl-parking-garage, tke-car-park, tke-parking-tower
- **Others:** laf-sound-stage (studios), rjy-dairy-barn (farms)

## Sources

1. [Link Logistics, What is a loading dock?](https://www.linklogistics.com/news/basics/what-is-a-loading-dock-a-guide-to-types-configurations-and-key-features/)
2. [Building D specifications](https://view.genially.com/6a06e9ba01a6a668cb33b5b2) (one building)
3. [Rite-Hite, Designing the right loading dock](https://www.ritehite.com/en/am/news/2012/blog/loading-dock-design-pt2)
4. [OSHA, Narrow aisles](https://osha.gov/etools/powered-industrial-trucks/workplace/narrow-aisles)
5. [Toyota Forklift, Aisle widths](https://www.toyotaforklift.com/resource-library/video-library/warehouse-forklifts-aisle-widths)
6. [Robotics and Automation News, the shape of a distribution center](https://roboticsandautomationnews.com/2026/11/20/how-your-flow-model-decides-the-shape-of-a-distribution-center-building/107374/)
7. [Inside Self-Storage, Building positioning and unit mix](https://insideselfstorage.com/site-layout/the-art-and-science-of-self-storage-layout-building-positioning-unit-mix-and-more)
8. [Transit sheds and aprons](https://www.slideshare.net/slideshow/transit-shades-and-aprons/32925943) (lecture notes)
9. [Cold storage warehouse layout](https://racklify.com/encyclopedia/how-to-optimize-a-cold-storage-warehouse-layout/)

Read as search summaries, not page by page.
