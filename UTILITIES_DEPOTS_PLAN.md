# Power and utilities, depots and docks: floor and lot plans

Families 5 and 6 of INDUSTRY_PLAN.md, the last two. Plans only (2026-12-30): nothing is in the app, the two files below are not in index.html, and no building changes. New or re-zoned buildings only, when it does go in.

- `js/utility-rules.js`: the types, their rooms, machines and sizes. To change a place, change its row.
- `js/utility-carve.js`: lays out the lot and every floor. The same seed gives the same plan.
- `tests/utility-plans.mjs`: every type on the lots its packs give it, 24 seeds a lot. Node only.

Vehicles, trains and boats are not drawn. Their places are marked and stay empty.

## The types

28 types in the packs belong here and had no plan. Sizes are the building sizes the packs give, width by depth in meters.

| Kind | Type | Region | Building | Floors | Usual lot |
|---|---|---|---|---|---|
| Power station | chl-power-station | Chicago Loop | 40-58 x 30-50 | 3 | 57x60 |
| Heating plant | dcf-heating-plant | Washington, federal | 24-40 x 24-40 | 3 | 40x50 |
| Heating plant | tke-heating-plant | Tokyo, station fronts | 18-22 x 18-24 | 3-6 | 25x30 |
| Heating and cooling plant | tkm-dhc | Tokyo, Marunouchi | 18-24 x 18-24 | 3-4 | 22x28 |
| Indoor substation | dcd-substation | Washington, downtown | 14-24 x 18-30 | 2 | 20x35 |
| Indoor substation | dcf-substation | Washington, federal | 12-22 x 12-22 | 2 | 20x30 |
| Indoor substation | tkm-substation | Tokyo, Marunouchi | 10-14 x 10-14 | 1-2 | 12x18 |
| Substation and telephone exchange | tke-exchange | Tokyo, station fronts | 14-16 x 15-18 | 3-4 | 15x20 |
| Telephone exchange | btd-exchange | Boston | 18-30 x 18-26 | 4-6 | 24x36 |
| Waste incinerator | tkb-incinerator | Tokyo Bay | 34-40 x 28-34 | 3-6 | 133x54 |
| Fuel depot | okc-tank-farm | Okinawa coast | 10-14 x 8-10 | 1 | 44x60 |
| Hot spring water tanks | rjh-tank-house | Japan, hot spring towns | 10-14 x 8-11 | 1 | 20x28 |
| Hot spring pump house | rjh-pump-house | Japan, hot spring towns | 6-9 x 5-7 | 1 | 12x18 |
| Bus depot | nyo-bus-depot | New York boroughs | 30-60 x 30-44 | 1 | 40x60 |
| Bus depot | dcd-bus-garage | Washington, downtown | 30-48 x 36-48 | 1 | 36x50 |
| Bus depot | okn-bus-depot | Naha | 28-32 x 30-36 | 1 | 40x55 |
| Streetcar barn | btd-car-barn | Boston | 22-40 x 30-50 | 1 | 40x60 |
| Streetcar barn | dcr-car-barn | Washington, row houses | 18-34 x 26-32 | 2 | 20x34 |
| Streetcar barn | nsg-streetcar-barn | New Orleans | 24-34 x 48-70 | 1 | 24x40 |
| Cable car barn | sfr-cable-car-barn | San Francisco | 26-32 x 30-38 | 2 | 36x45 |
| Rail depot | tkr-rail-depot | Tokyo, residential | 18-20 x 24-28 | 1 | 24x30 |
| Rail depot | tkm-rail-shed | Tokyo, Marunouchi | 18-24 x 26-32 | 1 | 33x38 |
| Ferry terminal | pnw-ferry-terminal | Northwest | 22-30 x 12-16 | 1-2 | 100x130 |
| Ferry landing | sgf-ferry-landing | Gulf | 14-20 x 10-14 | 1 | 31x50 |
| Fish dock | cne-lobster-pound | Coastal New England | 10-16 x 10-16 | 1 | 36x50 |
| Fish dock | cne-bait-tackle | Coastal New England | 8-12 x 9-13 | 1-2 | up to 213x180 |
| Fish dock | cne-fish-pier | Coastal New England | 10-15 x 10-14 | 1 | 36x50 |
| Fish dock | sgf-shrimp-dock | Gulf | 12-18 x 10-14 | 1 | 31x50 |

**Ideas.** No pack has a water works, a sewage works, a gas works, a recycling center, a waste transfer station, an open-air substation or a container yard. Each is laid out here as an idea (its id starts with `x-`). They need an OK, a building type and regions before anything else.

**Already covered:** city and road yards, snowcat and maintenance barns (trades); wharf and pier sheds (warehouses); truck, parcel and mail depots (trucking).

**Left out, each belongs elsewhere:** parking garages and towers, sound stages, farms, the New Orleans utility office and the Japanese harbor office (both offices).

## Which can be one kind

Fifteen kinds are enough for the 28 types and the 7 ideas.

| One kind | Takes |
|---|---|
| Power station | 1 type |
| Heating and cooling plant | 3 types: Washington burns coal, Tokyo has chillers and cooling towers |
| Indoor substation | 4 types; the Tokyo one with an exchange has a telephone floor over it |
| Telephone exchange | 1 type |
| Waste hall | the incinerator, recycling center, transfer station: a tipping floor, then the machines |
| Tank yard | fuel depot, hot spring tanks, pump house, water works, sewage works, gas works |
| Open-air substation | the idea |
| Container yard | the idea |
| Bus depot | 3 types |
| Streetcar barn | 3 types |
| Cable car barn | 1 type: a streetcar barn with a winding hall |
| Rail depot | 2 types |
| Ferry | 2 types |
| Fish dock | 3 types |
| Bait and tackle shop | 1 type: a fish dock with a shop in front |

## How each is laid out

| Kind | In what order |
|---|---|
| Power station | coal store, coal crushing, boiler house, turbine hall, switch house, transformers, ash. One high floor, wall to wall on its lot, control room and crew down the sides |
| Heating and cooling | boilers, chillers and pumps on the ground; heat exchangers, switchgear and more chillers above; cooling towers behind louvers on the top floor. Washington has a coal store below, fans, water softening and spare parts above |
| Indoor substation | transformers and cables on the ground, with a clear way to the street to change a transformer; switchgear, control and relays, batteries above |
| Telephone exchange | street cables, main frame, power and batteries on the ground; switch rows on two or three like floors; business office; operators on top |
| Incinerator | trucks tip into a deep bunker with a crane over it, then furnaces, gas cleaning, turbine, ash. Control room, visitors' room |
| Recycling, transfer | tipping hall with push walls, then sorting, balers and bales; or straight into trailers below the floor |
| Bus depot | in by one wide lane past fares, fuel and the washer, round the back, into lanes facing the street, and out by their own doors. Lanes over pits beside the shops. Dispatcher at the street, then drivers' room, lockers, restrooms, canteen |
| Streetcar barn | a door for each track, the shops across the back, one track in five over a pit, one to wash and fill sand where there are seven or more. Washington's upper floor has offices, carpentry, seats and paint |
| Cable car barn | cars in front, the winding machines behind them on the same floor, shops and offices above |
| Rail depot | doors at the back toward the line, crew rooms and shops at the street |
| Ferry | lanes of waiting cars from the booths to the ramp, a lane for cars coming off, short-stay parking, a stop for buses and taxis, and a waiting hall by the water |
| Fish dock | truck yard and boat stands at the street, the house across the lot, the quay with hoists behind |
| Tank yard | a lane up the middle with a turning place at the end, tanks and basins on both sides in the order of the work, a house by the gate with the pump rooms, control room and lab |
| Open-air substation | lines in, breakers, transformers, lines out, a small control house |
| Container yard | a 13 m lane, blocks of full and empty containers with ways between, cooled ones on plugs, trailers, a house with a repair shop |

## The rules

- Every lot has a way from the street to every part of it. Nothing is left as empty ground, and planting is at most 16% of a lot.
- Every building has restrooms and at least two doors to the outside.
- Upper floors keep stairs and restrooms over those below. Floors over 320 m2 have two stairs.
- A repair lane is wider than a parking lane (5.4 m against 3.4 to 4 m) and has its pit marked.
- Large machines come few and large: each has a most in `MACHINES` (three turbines, two gas holders, four water tanks).
- Places that need water behind them (ferries, fish docks) keep a quay 5 to 7 m deep.
- Large lots are used only up to a set size (`use`). The rest of the parcel stays as it is, as with the factories.

## Machines and furniture

52 new ones. The size of each is in `js/utility-rules.js`.

| Group | New |
|---|---|
| Power and heat | large boilers, fire-tube boilers, turbine and generator, coal bunkers, coal crusher and hoist, ash hoppers, fans and ducts, large pumps, water softeners, chillers, cold water and ice tanks, heat exchangers, hot water tanks |
| Electricity and telephones | transformers, switchgear rows, control desk and relay panels, cable racks, main frame, telephone switch rows, operators' boards, line poles and switches, breakers |
| Waste | bunker with its crane, heaps between push walls, furnace, filters and scrubbers, sorting line, baler, loading chute |
| Water, sewage, gas, fuel | settling basins, round settling tanks, aeration tanks, digesters, drying beds, screens, sand filters, water tanks, dosing tanks, gas holder, retort benches, condensers and scrubbers, purifier boxes, tar tanks, fuel tanks in a bund, fire water tanks, truck filling rack |
| Depots and docks | cable winding machines, wheel sets on stands, body and paint stands, containers on plugs, sorting table and scale, hoist at the edge |

Smaller fittings not counted above: pits, bus washer, fuel pumps, fare booths, the ferry ramp.

Expected to come from what we have, some perhaps in a larger size: lathes and mills, wood machines, work benches, welding booths, shelves, pallet stacks, batteries, cooling towers, skips, tanks, generators, ice bins, stacked ice, packing benches, desks, seats, shop shelves, lobster tanks, traps, tire racks, yard stacks and containers, lockers, kitchens and restrooms.

Without the seven ideas, 18 fewer are needed: sorting line, baler, loading chute, push-wall heaps, settling basins, round settling tanks, aeration tanks, digesters, drying beds, sand filters, water tanks, gas holder, retort benches, purifier boxes, tar tanks, line poles, breakers, and containers on plugs.

## Sizes

| What | Looked up | Here |
|---|---|---|
| Bus repair bay | at least 16 x 60 ft (4.9 x 18.3 m); one bay for 20 to 30 buses [1] | 5.4 m wide, a lane of two or three buses; one lane in five, more than real, so that every depot has one |
| Bus parking | 14 ft (4.3 m) wide for a 40 ft bus [1] | 3.7 m in a lane, 3.4 in Japan |
| Streetcar tracks | 13 ft 1 in (4 m) apart, 16 ft 5 in (5 m) at a row of posts, in a 1913 car house [2] | 4 m |
| Tracks over pits | 6 of 13 in New Bedford [3] | one in five |
| Ferry approach lanes | 11 ft at least, 12 ft liked [4] | 3.35 m |
| Containers | stacks two or three high [5] | the plan shows blocks two rows deep |
| Tank wall round fuel | holds 110% of the largest tank [6] | not worked out yet: the height of the wall is for the outsides |

Everything else is our own figure: all floor shares, machine sizes, room sizes and the sizes of tanks and basins. Real water and sewage works are far larger, and ours are cut down to fit a lot.

**Not found:** lanes and shops of Japanese rail depots, floor plans of indoor substations (only that transformers go below and switchgear above [7]), how full Tokyo heating plants stack their floors, and layouts of lobster pounds and shrimp docks.

**Larger than the packs draw today:** the rooms do not fit in some of the packs' buildings, so these are larger here: the incinerator (65-86 x 26-44 m against 34-40 x 28-34), the fish docks (14-32 m wide against 8-18), and most depots and substations, which fill their lots.

**Already drawn outside:** the ferry terminals, the shrimp dock and the fish piers have their slips and piers today, and the tank farm has storage tanks (`js/furniture.js`). The 3D has to fit with those and not draw them twice.

**Known differences from life:** in San Francisco the winding machines are on the first floor and we found no source for where the cars are kept today; ours has both on one floor because our lots are flat. The packs' rail depots are one car long, where real ones hold whole trains.

## Sources

Read as search summaries, not page by page.

1. [School Bus Fleet, maintenance facilities](https://www.schoolbusfleet.com/articles/guidelines-for-designing-a-school-bus-maintenance-facility); also [ITDP, depot layout](https://brtguide.itdp.org/branch/master/guide/depots/design-layout)
2. [Electric Railway Journal, March 15, 1913](https://alamy.com/electric-railway-journal-ven-for-the-construction-of-a-secondcarhouse-the-latter-to-be-placed-directly-along-the-rapidtransit-right-of-way-the-wisdom-of-this-policy-has-al-is-north-northeast-for-purposes-of-fire-protection-thecarhouse-is-divided-into-two-eight-track-sections-by-a-lo-in-brick-partition-which-extends-the-entire-depth-of-thebuilding-except-that-a-clear-opening-of-8-ft-2-in-is-leftwithin-4-ft-1-in-from-the-front-and-rear-pilasters-respec-tively-the-subdivision-into-four-track-sections-is-ob-march-15-1913-electric-railway-journal-469-tained-by-rows-of-double-ch-image375913008.html)
3. [Union Street Railway car barn](https://npgallery.nps.gov/GetAsset/f6d8d4cb-020e-43a5-ac17-3b72478ff1a4)
4. [Washington State ferry terminal manual](https://wsdot.wa.gov/publications/manuals/fulltext/M3082/520.pdf)
5. [Container yards](https://porteconomicsmanagement.org/pemp/contents/part6/container-terminal-design-equipment/configuration-container-yards/), [empty container depots](https://etd.auburn.edu/handle/10415/7471?show=full)
6. [Alberta, farm fuel storage](https://www1.agriculture.alberta.ca/$department/deptdocs.nsf/all/agdex12370/$file/769-1sec7.pdf)
7. [Substation layout](https://www.tycorun.com/blogs/news/substation-layout)

- Power stations, coal store to switch house: [Dalmarnock, 1924](https://www.gracesguide.co.uk/Dalmarnock_Power_Station%3A_1924_Visit_to_the_Works)
- Telephone exchanges: [main frame](https://www.britishtelephones.com/gpo/mdf.htm), [cable chamber](https://www.britishtelephones.com/gpo/cablechamber.htm)
- Incinerators: [Yokohama's guide](https://en.city.yokohama.lg.jp/kurashi/sumai-kurashi/gomi-recycle/shokai/shokyaku/kengaku/j_Factory_Guide.html)
- Transfer stations: [H-GAC](https://h-gac.com/getmedia/6b1aab65-fa68-4ffa-8b69-74352fe65b90/tsws_03-05-09_transfer_station_best_management_practices); recycling: [Recycling center](https://en.wikipedia.com/wiki/Recycling_center)
- Sewage: [Clinton plant diagram](https://www.mwra.com/media/file/clinton-process-flow-diagram); water: [Hamilton diagram](https://www.hamilton.ca/sites/default/files/2026-01/waterdistribution-treatment-process-diagram-rev4.pdf)
- Gas works: [Historic England](https://historicengland.org.uk/research/results/reports/8010/TheManufacturedGasIndustry_Volume2)
- Heating and cooling: [Nagoya Station plant](https://task42.iea-shc.org/Data/Sites/9/documents/events/meeting-12/EM12-Central-Nagoya-Station.pdf)
- Cable cars: [the powerhouse](https://cablecarmuseum.org/the-powerhouse.html)
- Hot spring tanks: [Gero](https://www.mlit.go.jp/tagengo-db/en/R5-00568.html)
- Lobster: [Cape Cod buying station](https://capecodfishermen.org/?p=4404)
