# Factories and food plants: floor and lot plans

The fourth industry family of INDUSTRY_PLAN.md. The plans are in the app (family `factory` in `js/industry-plan.js`) for buildings made or re-zoned since; a saved map keeps the ones it has. The outsides are drawn by `js/industry-3d.js` and `js/factory-3d.js`; the rooms and the machines in them come after.

- `js/factory-rules.js`: the types, the steps of their work, the rooms, the machines and their sizes. To change a plant, change its row.
- `js/factory-carve.js`: lays out the lot and every floor. Lots, courts and docks are the warehouses' (`js/ware-carve.js`, which calls it through one line in `L.inside`).
- `tests/factory-plans.mjs`: every type on the lots its packs give it, 24 seeds a lot. Node only.
- `tests/factory-place.mjs`: the same in the app, on streets of their own packs: doors, docks, floors, machines, yards. Node only.
- The form the rooms are furnished from (steps, machine names, a rect for each machine, docks, doors, the stair outside) is in the header of `js/industry-plan.js`.

## The types, in 9 groups

| Group | Types | Which |
|---|---|---|
| Food lines | 16 | cne-fish-processor, cne-cannery, bdt-seafood-shed, bdt-fish-pier, sgf-seafood-plant, sdd-cannery, hnw-cannery, chb-meatpacking-plant, rfl-meat-plant, smw-food-plant, lad-produce-market, sfr-bakery, rjp-fish-market, rjp-ice-plant, rjp-processing, rjs-food-plant |
| Tanks and filling | 14 | btd-bottling-plant, chf-bottling-plant, rjh-bottling, btd-brewery, dcr-brewery, ngd-brewery, pnw-craft-brewery, sdb-brewery, dcr-dairy-plant, rjy-dairy-plant, rjo-brewery, rjo-miso-works, okt-distillery, okv-distillery |
| Grain, sugar and bulk | 11 | nsg-rice-mill, nsg-sugar-refinery, rfl-feed-mill, rfl-grain-elevator, rfl-ethanol-plant, sgf-chemical-plant, okv-sugar-mill, okv-feed-plant, rjs-rice-shed, rjs-rice-silo, rjs-tea-factory |
| Laundries | 6 | bbr-laundry-loft, ngd-laundry-plant, lvs-resort-laundry, hnw-hotel-laundry, tkr-laundry-works, rjh-laundry |
| Machines and assembly | 12 | factory, nyo-factory, chf-sawtooth-plant, chb-postwar-plant, smw-machine-shop, cnu-machine-shop, cnu-arms-works, tks-factory-shed, tkb-sawtooth, okt-factory, rjr-plant, pnw-plywood-mill |
| Halls for large pieces | 9 | dcf-navy-yard-shop, chb-rail-shops, pnw-assembly-hangar, laf-aerospace-plant, sdd-aerospace-plant, sgf-fabrication-shed, sdd-shipyard-shed, tkb-shipyard, rjr-precast |
| Handwork on many floors | 7 | nyc-factory-loft, chf-factory-loft, bbr-piano-works, cnu-textile-mill, rjo-silk-mill, tks-shoe-works, okv-pottery |
| Printing | 3 | nyt-printing-plant, dcd-printing-plant, dcf-printing-works |
| Data centers and chip plants | 2 | dsw-data-center, dsw-chip-fab |

## How the work goes

Goods come in at one end of the dock floor, go through the steps in order, and leave at the other end. Each step is next to the one before it, or across one aisle from it.

| Work | Steps |
|---|---|
| Fish | iced fish, cutting and trimming, blast freezer, packing, finished cooler |
| Cannery | iced fish, washing and cutting, empty cans, filling and sealing, pressure cooking, cooling and labels, case store |
| Meat | hanging cooler, aging cooler, cutting floor, grinding and curing, smoke and cook rooms, packing, finished cooler |
| Large food plant | ingredients, weighing and mixing, cooking line, empty cartons, blast freezer, packing, finished cooler |
| Brewery | malt and hops, milling, brewhouse, fermenting cellar, filtering, bottling, cold store |
| Sake | rice store, rice polishing, washing and steaming, koji room, mash vats, pressing and filtering, bottling, case store |
| Feed mill | cleaning, storage bins, grinding, mixing, pellets, bagging, sacks |
| Sugar refinery | sacks, melting raw sugar, juice tanks, boiling pans, centrifuges, drying, bagging |
| Laundry | soiled linen, sorting, washers, dryers, ironing, folding and packing, clean linen |
| Factory | materials, stamping presses, machine shop, assembly, testing, packing, finished goods |
| Aircraft | materials, parts shop, sections, main hall, paint bay |
| Plywood | log peeling, veneer dryers, glue and lay-up, hot presses, trimming and sanding, case store |
| Textile mill | bales, carding, spinning, weaving, finishing and checking, case store |
| Newspaper | paper rolls, plates and layout, press hall, folding and binding, bundling and mailing |
| Chip plant | gases and chemicals, pumps and pipes below the clean room, gowning, clean room, testing and packing, finished goods |
| Data center | store and unpacking, setting up, cooling units, data hall, power and batteries |

The other lines are in `Q.LINES`.

**Five ways to lay out a floor**, picked by seed among those that fit:

- side by side along the dock floor (`across`)
- up one side of a middle aisle and down the other (`round`)
- stores in front, work behind (`along`)
- the same with goods starting at a quay or siding at the back
- one step behind the other, for narrow buildings (`behind`)

**Rooms** stand in one or two strips at the ends, or along the front of the building where the docks are at the back: office at the front door, lockers, break room, restrooms, lab, repair shop, boiler, cooling machines, supplies, waste. Buildings over 2500 m2 can also have a canteen, a training room, spare parts, records and samples.

**Floors above:**

- Heavy work and docks stay on the ground. Lighter work goes up by the freight elevator and comes down floor by floor.
- The longest work gets several floors, all alike. A building with little work upstairs has a store there.
- On lots over 2500 m2, plants whose work is all on the ground have one high floor instead, whatever floor count the pack gives.
- Stairs, lift and restrooms stand over each other. Every stair room fits two real flights (2.8 x 4.9 m at a 3.2 m floor height, 2.8 x 6.1 m at 4.6 m).
- Floors over 320 m2 have two inside stairs. Smaller ones have one, and steel stairs outside.

**Lots:**

- City types fill the lot, with trucks at the curb. The others have a court in front, beside or behind.
- Large lots take full-size trucks, and have a lane beside the plant with silos, tanks, steel or scrap along it.
- Quay or rail siding at the back where the type calls for it. A quay needs water behind the lot.
- Large-piece halls have one high floor and one large door for the finished piece.

**Japan:** smaller trucks and courts, narrower rooms, its own lines (sake, miso, tea, ready meals, brown sugar, distilleries), and workshops on 12 x 20 m lots.

## Machines

80 new machines in all, 4 of them for the yard. The size of each is in `Q.MACHINES`. "Small ones" means the catalog has a shop-size version, and a larger one would look better.

| Group | New | Already in the catalog |
|---|---|---|
| Food lines | iced fish bins, cutting line with a belt, blast freezer tunnel, packing line, wash and cut line, filling and sealing line, retort (pressure cooker), hanging rails, grinder and mixer, tunnel oven or fryer, trader's stall, rows of boxes for the auction, ice-making tank, stacked ice, steam kettles | cold racks, stacked pallets, deck oven, pallet racks, packing benches, dough mixer and table |
| Tanks and filling | bottle washer, bottle filling line, grain mill, press and filter, pasteurizer plates and pipes, round vats, rice steamer and cooling belt, koji beds, stills, rows of pots (and from above: filling and sealing line, packing line) | stacked pallets, tall steel tanks (cellar: tanks (small ones)), brewhouse kettles (cellar: kettles (small ones)), cold racks |
| Grain, sugar and bulk | sifters, roller stands, bagging machine, boiling pans, centrifuges, drum dryer, steel bins, hammer mill, feed mixer, pellet mill and cooler, distilling columns, mixing reactors, cane rollers, tea rolling tables (and from above: round vats, rows of boxes for the auction) | stacked pallets, tall steel tanks (cellar: tanks (small ones)), pallet racks, drum filling line, packing benches |
| Laundries | sorting table and chutes, flatwork ironer, tunnel washer | laundry carts, large washers (coinwash: big (small ones)), large dryers (coinwash: dryer (small ones)), folding tables |
| Machines and assembly | assembly line, test stands, welding booths, machining centers, log peeler and clipper, veneer dryer, glue spreader and lay-up table, hot press, trim saws and sander | pallet racks, large stamping press (craftfix: press (small ones)), lathes and mills, packing benches, steel stock rack, saw and shear, paint booth, work benches, plating tanks, stacked pallets |
| Halls for large pieces | plate cutting table, work stands under the crane, large jig under the crane, casting beds (and from above: machining centers) | steel stock rack, paint booth, pallet racks, concrete batcher (craftfix: mixer (a small one)), curing racks |
| Handwork on many floors | cutting tables, sewing tables, pianos on stands, stringing benches, carding machines, spinning frames, looms, boiling basins, silk reeling frames, shoe machines | shelves, pressing machines, packing benches, pallet racks, lathes and mills, work benches, steel stock rack, wood machines, stacked pallets, potter's wheels, kilns |
| Printing | plate maker and light tables, paper rolls, web press, bundling line | stacked pallets, sheet press (craftfix: offset (a small one)), folding and binding line (craftfix: folder, cutter (small ones)), packing benches, pallet racks |
| Data centers and chip plants | air units, server rows, batteries and power units, pumps and pipework, chip-making machines, chip testers | pallet racks, work benches, shelves |
| Yards | waste water tanks, cooling towers, generators, climbing kiln under a roof | roll-off containers, silos, tanks, stacks in the open |

Aircraft, ships and rail cars being built are vehicles, so they are not on the list. The halls get stands and jigs; finished pieces would come from a pack.

## Left out

- Power, utilities, depots and docks (families 5 and 6), with the small fish docks (cne-lobster-pound, cne-bait-tackle, cne-fish-pier, sgf-shrimp-dock).
- laf-sound-stage, sfd-live-work-loft and rjy-dairy-barn, which are not factories.
- The kill floor of meat plants. Work starts at the hanging cooler.

## Sizes

| Looked up | Real | Here |
|---|---|---|
| Laundry, wet side to dry side (1) | about 1 to 2 | 1 to 1.4 up to 1 to 3.1, by the plan (soiled, sorting and washing counted as wet) |
| Lift truck aisle (2) | about 12 ft | racks 3.3 m, main aisles 2.2 to 3.6 m, 1.5 to 1.8 m in small shops |
| Brewery tanks (3) | 32 to 43 sq ft each | 3.5 to 5.3 m2, without the way beside them |
| Data center, support space to data hall (4) | 1 to 1, up to 1.5 to 1 | 0.8 to 1 up to 2.1 to 1, by the plan, without the rooms in the strips; generators and cooling towers stand in the yard |

Everything else, with the size of every other machine and all shares of floor, is our own figure. We found no source for the floor shares of chip plants, or for the step order in Okinawan sugar mills (ours follows cane mills in general).

## Sources

Read as search summaries, not page by page.

- Food plants, one-way flow and changing rooms before the work floor: [food-safety.com](https://www.food-safety.com/articles/3863-hygienic-design-of-food-processing-facilities), [Oklahoma State Extension](https://extension.okstate.edu/fact-sheets/planning-the-engineering-design-of-a-food-processing-facility.html), [Quality Assurance magazine](https://www.qualityassurancemag.com/article/sanitary-design--hygienic-zoning)
- Meat: [old plants, Penn](https://collaborativehistory.gse.upenn.edu/node/828), [a modern one](https://www.meatpoultry.com/articles/19247-tyson-s-beef-battleship?page=1)
- (1) Laundries: [jla.com](https://jla.com/blog/laundry/how-to-set-up-your-industrial-laundry-equipment), [IFB](https://www.ifbappliances.com/blog/barrier-washing-machines-hospitals-healthcare-guide)
- (2) Aisles: [OSHA](https://osha.gov/etools/powered-industrial-trucks/workplace/narrow-aisles)
- (3) Breweries: [Micet](https://www.micetcraft.com/microbrewery-layout-planning-a-practical-guide-to-brewery-floor-plans-equipment-placement), [craftbreweryequipment.com](https://craftbreweryequipment.com/how-to-determine-how-much-floor-space-is-needed-when-planning-a-brewery)
- Sake: [Sake Museum](https://sake-museum.jp/en/?p=1376), [nippon.com](https://www.nippon.com/en/guide-to-japan/gu002019/)
- Tea: [Tezumi](https://www.tezumi.com/blogs/tezumi-insights/how-sencha-is-made-part-2-aracha-production), [o-cha.net](https://www.o-cha.net/english/cup/pdf/24.pdf)
- Feed mills: [World Grain](https://world-grain.com/articles/11143-feed-mill-design-receiving-systems), [FAO](https://www.fao.org/4/y1453e/y1453e08.htm)
- Plywood: [EPA AP-42, 10.5](https://www.epa.gov/sites/default/files/2020-10/documents/c10s05.pdf)
- Textile mills: [Historic England](https://historicengland.org.uk/images-books/publications/textile-mills-lancashire-legacy/textile-mills-lancashire-legacy) (carding on the ground floor in Britain; we did not confirm it for New England)
- Newspapers: [Irish Times plant](https://www.irishtimes.com/life-style/people/2026/02/21/inside-the-irish-times-printing-press-calm-orderly-working-at-breakneck-speed/), [a paper roll patent](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/5076751)
- (4) Data centers: [open-exam-prep.com](https://open-exam-prep.com/study-guides/bicsi-dcdc/ch05-architectural-structural/sec02-space-allocation-functional-zones)
- Chip plants, pumps and pipes on the floor below the clean room: [SEMI](https://www.semi.org/en/blogs/the-role-of-subfab-infrastructure-in-the-future-of-semiconductor-manufacturing)
