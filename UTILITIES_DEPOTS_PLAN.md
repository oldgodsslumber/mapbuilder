# Power and utilities, depots and docks: floor and lot plans

Families 5 and 6 of INDUSTRY_PLAN.md, the last two. In the app since 2026-12-30 (js/industry-plan.js takes the plans, js/utility-3d.js draws the outsides); the rooms are still empty of the machines listed below. New or re-zoned buildings only: a building placed before keeps what it was.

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
| Rail depot | tkr-rail-depot | Tokyo, residential | 18-20 x 24-28 | 1 | 24x30, to be 68x38 |
| Rail depot | tkm-rail-shed | Tokyo, Marunouchi | 18-24 x 26-32 | 1 | 33x38, to be 68x38 |
| Ferry terminal | pnw-ferry-terminal | Northwest | 22-30 x 12-16 | 1-2 | 100x130 |
| Ferry landing | sgf-ferry-landing | Gulf | 14-20 x 10-14 | 1 | 31x50 |
| Fish dock | cne-lobster-pound | Coastal New England | 10-16 x 10-16 | 1 | 36x50 |
| Fish dock | cne-bait-tackle | Coastal New England | 8-12 x 9-13 | 1-2 | up to 213x180 |
| Fish dock | cne-fish-pier | Coastal New England | 10-15 x 10-14 | 1 | 36x50 |
| Fish dock | sgf-shrimp-dock | Gulf | 12-18 x 10-14 | 1 | 31x50 |

**Seven new types (approved 2026-12-30).** Several packs share each of them (`utl-` ids, js/defaults.js).

| Type | Smallest lot | Where |
|---|---|---|
| Water works | 57x80 | towns and suburbs with large industrial lots |
| Sewage works | 57x80 | the same |
| Recycling center | 57x80 | the same |
| Waste transfer station | 57x80 | the same |
| Open-air substation | 36x50 | the same, and the smaller towns |
| Gas works | 57x60 | old cities only: Boston, New York, Chicago, New Orleans, the classic Northeast |
| Container yard | 100x90 | near ports only: harbor regions, and only where water is close |

**Decided with the user (2026-12-30):** all seven are added. Buildings may be larger than the packs gave, incinerator and fish docks included. The cable car barn has its cars and winding machines on one floor. Rail depots get larger lots. The Chicago power station and the Washington heating plant burn coal. The fish docks keep their marked, empty boat stands.

**Already covered:** city and road yards, snowcat and maintenance barns (trades); wharf and pier sheds (warehouses); truck, parcel and mail depots (trucking).

**Left out, each belongs elsewhere:** parking garages and towers, sound stages, farms, the New Orleans utility office and the Japanese harbor office (both offices).

## Which can be one kind

Fifteen kinds are enough for the 28 types and the 7 new ones.

| One kind | Takes |
|---|---|
| Power station | 1 type |
| Heating and cooling plant | 3 types: Washington burns coal, Tokyo has chillers and cooling towers |
| Indoor substation | 4 types; the Tokyo one with an exchange has a telephone floor over it |
| Telephone exchange | 1 type |
| Waste hall | the incinerator, recycling center, transfer station: a tipping floor, then the machines |
| Tank yard | fuel depot, hot spring tanks, pump house, water works, sewage works, gas works |
| Open-air substation | new |
| Container yard | new |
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
| Power station | coal comes by rail: a siding and a platform across the back of the lot, with cargo doors into the coal floor. The coal store stands there, then coal crushing, boiler house, turbine hall, switch house, transformers, ash. Trucks use the street doors only, for parts in and ash out. One high floor, wall to wall on its lot, control room and crew down the sides |
| Heating and cooling | boilers, chillers and pumps on the ground; heat exchangers, switchgear and more chillers above; cooling towers behind louvers on the top floor. Washington's coal comes by truck, tipped at the doors of its court into the coal store beside them, with ash containers and spare pipes behind; fans, water softening and spare parts above |
| Indoor substation | transformers and cables on the ground, with a clear way to the street to change a transformer; switchgear, control and relays, batteries above |
| Telephone exchange | street cables, main frame, power and batteries on the ground; switch rows on two or three like floors; business office; operators on top |
| Incinerator | trucks tip into a deep bunker with a crane over it, then furnaces, gas cleaning, turbine, ash. Control room, visitors' room |
| Recycling, transfer | tipping hall with push walls, then sorting, balers and bales; or straight into trailers below the floor. Outside a truck scale with its booth and roll-off containers; nothing is burned, so no cooling towers |
| Bus depot | in by one wide lane past fares, fuel and the washer, round the back, into lanes facing the street, and out by their own doors. Lanes over pits beside the shops. Dispatcher at the street, then drivers' room, lockers, restrooms, canteen |
| Streetcar barn | a door for each track, the shops across the back, one track in five over a pit, one to wash and fill sand where there are seven or more. Washington's upper floor has offices, carpentry, seats and paint |
| Cable car barn | cars in front, the winding machines behind them on the same floor, shops and offices above |
| Rail depot | on a wide lot (46 m and more) the tracks run along the street with two or three cars on each and leave at one end; crew rooms face the street, shops along the back. On a small lot, as in saved maps, one car a track with doors at the back |
| Ferry | lanes of waiting cars from the booths to the ramp, a lane for cars coming off, short-stay parking, a stop for buses and taxis, and a waiting hall by the water |
| Fish dock | truck yard and boat stands at the street, the house across the lot, the quay with hoists behind |
| Tank yard | a lane up the middle with a turning place at the end, tanks and basins on both sides in the order of the work, a house by the gate with the pump rooms, control room and lab |
| Open-air substation | lines in, breakers, transformers, lines out, a small control house |
| Container yard | a 13 m lane, blocks of full and empty containers with ways between, cooled ones on plugs, trailers, a house with a repair shop |

## The rules

- Every lot has a way from the street to every part of it. Nothing is left as empty ground, and planting is at most 16% of a lot.
- The ground left over beside the cars and at the turning place gets something the place needs (standby generators, meter house, wash place, pipes and spare parts), never the same twice on a lot.
- Every building has restrooms and at least two doors to the outside.
- Upper floors keep stairs and restrooms over those below. Floors over 320 m2 have two stairs.
- A repair lane is wider than a parking lane (5.4 m against 3.4 to 4 m) and has its pit marked.
- Large machines come few and large: each has a most in `MACHINES` (three turbines, two gas holders, four water tanks).
- Places that need water behind them (ferries, fish docks) keep a quay 5 to 7 m deep.
- Larger rail lots: both types become double-lot types (`bigLot`), and Tokyo's residential heavy industry lots grow from 24 x 30 to 34 x 38 m, the size the business core has. This goes in with the outsides. A saved map keeps its own table, so only new maps get the larger lots.
- Each large type has a largest lot it can fill (`use`), at least as large as its packs' lots, so nothing is left over there.

## Machines and furniture

55 new ones: 21 stand outside only, 31 inside only, 3 in both. The outside ones and the shared ones are made with the outsides of these places; the rest is for the insides. Vehicles are never part of a machine: their places stay empty.

- **Size:** what `js/utility-rules.js` allows, one side by the other. The plan hands each machine its own rect; it is made to that size.
- **Most:** how many stood in one area at most, over all test plans.
- **Near** is what is drawn close by; **far** what is left of it at a distance: flat colors, no thin parts.
- **Looks** are rolled once per place: one place has one look of a machine.

**Power and heat**

| Machine | Key | Size, m | High, m | Most | Where | Near | Far | Four looks | Reuse |
|---|---|---|---|---|---|---|---|---|---|
| Coal bunkers | `coalheap` | 3-9 x 3-6 | 3-6 | 6 | both | steel or concrete bin on legs, sloped bottom, gate and chute, ladder, coal showing at the top; in the open a heap between low walls | box on four legs with a dark top | riveted steel; welded steel, ribbed; concrete; timber with iron straps | yard `silo` (round looks) |
| Coal crusher and hoist | `coalmill` | 2.2-4 x 2-3.4 | 2.5-4 | 2 | inside | round mill body, motor, feed chute, bucket hoist casing up the wall | two boxes and a leg up | bowl mill; ball drum; roll crusher; hammer crusher | none |
| Large boilers | `boilers` | 4-9 x 4.5-10 | 5-7 | 4 | inside | brick or steel casing, drums on top, firing doors, gauges, stair and grating at half height, flue behind | cased box with a drum on top | red brick casing; steel panel casing; exposed tube walls with lagging; twin drum | none |
| Fire-tube boilers | `oldboilers` | 2.4-3.6 x 4.6-7.5 | 2.6-3.6 | 8 | inside | lying drum on saddles, front door plate, burner or stoker, sight glass, valves, flue | drum and front plate | black iron front; green lagged; white modern with burner; brick set | `plantfix` boiler, larger |
| Turbine and generator | `turbine` | 8-17 x 3-5.4 | 2.5-4 | 3 | inside | curved casing in stages, generator with end bells, exciter, bearing blocks, steam pipes from below, rail round it | three joined drums on a base | green ribbed; gray smooth hood; black riveted, brass fittings; two-flow casing | none |
| Ash hoppers | `ash` | 2-3.6 x 2-3.6 | 3-4.5 | 4 | inside | square hopper on legs, gate, cart place under it, dust sleeve | hopper on legs | steel; concrete; twin; with a screw conveyor | none |
| Fans and ducts | `fans` | 2.4-5 x 2-3.4 | 1.8-3 | 8 | inside | snail housing, motor, belt guard, square duct up | housing box, disc, duct | single inlet; double inlet; axial in a pipe; belt drive | `plantfix` airbox (ducts) |
| Large pumps | `bigpumps` | 2-3.8 x 1.2-2 | 1.2-2 | 8 | inside | split casing, coupling guard, motor on one base, two pipes with hand wheels | two drums on a base | split case; upright motor on top; end suction; steam pump with beam | `plantfix` pumps; `pipe()` in js/factory-3d.js |
| Water softeners | `softener` | 1.3-2.6 x 1.3-2.6 | 1.8-2.8 | 6 | inside | upright tank, valve head, side pipes, brine barrel | cylinder and pipe | blue; gray lagged; fiberglass cream; twin with a frame | `plantfix` heater |
| Chillers | `chillers` | 4-6.5 x 1.9-2.8 | 2-2.6 | 8 | inside | two shells one over the other, compressor, control panel, flanged water pipes | two drums and a box | centrifugal; screw, pair; absorption, boxed; low shell | none |
| Cold water and ice tanks | `icetanks` | 2.6-5.5 x 2.6-5.5 | 3-4 | 2 | inside | lagged square tank, hatch, pipe manifold, level gauge | box and pipes | steel ribbed; stucco lagged; round upright; stacked in two | `foodline` icetank |
| Heat exchangers | `heatex` | 2.2-3.4 x 1.1-1.6 | 1.6-2.2 | 8 | inside | plate pack between two heads with tie bars, four pipes | slab block and pipes | plate, blue; plate, gray; shell and tube; two shells stacked | `plantfix` pipes |
| Hot water tanks | `hottank` | 2.4-5.5 x 2.4-5.5 | 2.8-4.5 | 3 | both | upright tank, domed top, sight glass, steam vent, ladder | cylinder and dome | stainless; cedar staves with hoops; painted steel; stucco lagged | none |

**Electricity and telephones**

| Machine | Key | Size, m | High, m | Most | Where | Near | Far | Four looks | Reuse |
|---|---|---|---|---|---|---|---|---|---|
| Transformers | `transformer` | 3-6 x 2.8-4.6 | 3-4.5 | 6 | both | tank with cooling fins, oil drum on top, three bushings, cable box, oil pit with gravel | box, fin blocks, three posts | gray, fins; green, radiators both sides; with fans; dry type in a cage | none |
| Switchgear rows | `switchgear` | 4-12 x 1.2-1.6 | 2.2-2.4 | 16 | inside | row of steel cubicles, handles, meters, lamps, mimic line | long box with panel lines | gray flat; green with round meters; black slate with open switches; beige modern | `plantfix` switch, in a row |
| Control desk and relay panels | `relays` | 2.6-5 x 0.8-1.1 | 0.8-2.2 | 16 | inside | sloped desk in front, upright panels behind with dials and lamps | desk and slab | slate and brass; green steel; beige with small screens; gray curved desk | none |
| Cable racks | `cableracks` | 3-9 x 0.6-0.8 | 2.2-2.8 | 32 | inside | steel ladder rack with bundles, cables down through the floor | rack with three dark bars | galvanized; painted green; clay ducts in a wall; wood cleats | none |
| Main frame | `frame` | 4-14 x 0.9-1.1 | 2.4-3 | 24 | inside | open iron frame, terminal blocks on both sides, jumper wires, rolling ladder | frame with two color planes | black iron; gray; cream; with a gallery | none |
| Telephone switch rows | `switches` | 3-9 x 0.7-0.9 | 2.4-3 | 120 | inside | tall racks of switches with dust covers, ladder rail along the top | slab with rows of lines | step switches, open; crossbar, gray; glass covers; electronic cabinets | none |
| Operators' boards | `operators` | 3-10 x 1.3-1.6 | 1.5-2 | 70 | inside | wooden board, cord shelf, jacks, stools in a row | board, shelf and stools | oak; mahogany with brass; gray steel; low desk type | none |
| Line poles and switches | `poles` | 3-7 x 2.4-5 | 6-9 | 12 | outside | steel gantry over switch blades, insulators, post bases in concrete | two posts and a beam | lattice; tube; wood poles; tapered steel | none |
| Breakers | `breakers` | 2-4 x 1.8-3.2 | 2.5-4 | 8 | outside | tank or post breakers on a stand, bushings, control box | boxes and posts on a stand | oil, three tanks; gas, upright; dead tank with two bushings; vacuum in a cabinet | none |

**Waste**

| Machine | Key | Size, m | High, m | Most | Where | Near | Far | Four looks | Reuse |
|---|---|---|---|---|---|---|---|---|---|
| Waste bunker, crane over it | `bunker` | 7-40 x 5-12 | deep 4, crane at 7-9 | 1 | inside | open pit edge with a rail, heap of bags, crane beam with a grab | pit, heap and beam | full heap; low heap; grab open; grab closed over the hopper | none |
| Heaps between push walls | `heapwall` | 4-9 x 3.4-7 | 1.5-3.5 | 8 | inside | concrete push walls, loose heap, wheel marks on the floor | three walls and a mound | mixed bags; cardboard; cans and bottles; wood and rubble | yard `heaps` |
| Furnace and boiler | `furnace` | 6-13 x 5-10 | 7-10 | 3 | inside | boiler casing, feed hopper, grate door, gratings at two levels, steam pipe | tall cased box with a hopper | gray panels; blue frame; silver lagging; brown refractory below | none |
| Filters and scrubbers | `gasclean` | 3-5.5 x 3-5.5 | 6-9 | 6 | inside | bag filter house on legs, hoppers, clean gas duct | box on legs with a duct | square; round scrubber; twin; with a stair tower | `dustcollector` |
| Sorting line | `sortbelt` | 7-24 x 2.4-4 | 2.8-3.6 | 2 | inside | raised belt, platform with rail, picking places, bins under, screen drum at the head | belt, platform and bins | green; yellow; blue; gray, closed cabin | `conveyor` (js/furnish-millkit.js) |
| Baler | `baler` | 4.5-8 x 2-3.2 | 2.2-3 | 2 | inside | ram box, hopper, wire feed, bale coming out | two boxes and a bale | green, horizontal; blue; yellow, two-ram; upright, small | none |
| Loading chute over a trailer | `chute` | 5-13 x 2.8-3.8 | top at 3.6 | 3 | inside | steel lip and hood over an empty trailer place below, curb, rail | hood and pit | open hopper; hood with curtains; with a tamping arm; twin | none |
| Truck scale with its booth | `truckscale` | 18-24 x 3.2-3.6 | 0.35, booth 2.8 | 1 | outside | steel deck between curbs, ramps both ends, booth with a window at one end, readout | deck and booth | steel deck, white booth; concrete deck; brick booth; pit type, level with the ground | gatehouse of the truck depots (booth) |

**Water, sewage, gas and fuel**

| Machine | Key | Size, m | High, m | Most | Where | Near | Far | Four looks | Reuse |
|---|---|---|---|---|---|---|---|---|---|
| Settling basins | `basin` | 6-34 x 4-10 | 0.8 over ground | 5 | outside | concrete walls, water, weirs at the end, walkway with rail, scraper bridge | box, water plane, rail | gray concrete; tiled edge; with a bridge; covered with panels | none |
| Round settling tanks | `clarifier` | 6-20 x 6-20 | 1 over ground | 4 | outside | round wall, water, bridge to the middle, scum ring, weir teeth | ring, disc and bridge | half bridge; full bridge; domed cover; dry, for cleaning | none |
| Aeration tanks | `aeration` | 6-34 x 3.6-8 | 1.2 over ground | 6 | outside | long channel, bubbling water, air pipe down the wall, walkways | box, light water, pipe | fine bubbles; surface rotors; brown foam; paddles, clean water (mixing) | none |
| Digesters | `digester` | 5-16 x 5-16 | 8-13 | 2 | outside | round tank, low cone or dome roof, stair round it, gas pipes on top | cylinder, roof and stair line | concrete with brick skin; steel floating roof; egg shape; stucco | `f-tank` stair and rail |
| Sludge drying beds | `drying` | 5-24 x 3-6 | 0.6 | 6 | outside | low walls, sand bed, cracked dark sludge, wheel ramp | frame and dark plane | wet; cracked; scraped clean; under a glass roof | none |
| Screens and grit tank | `screens` | 4-14 x 2.2-4 | 2.5-3.5 | 3 | outside | channel with a slanted bar screen, rake drive, chute into a bin | channel and slanted box | rake; band; drum; oil separator with flat lids | yard `skip` (the bin) |
| Sand filters | `filters` | 3.4-6.5 x 3-5.5 | 1.6-3 | 6 | inside | open concrete cell, sand and wash troughs, valve row with hand wheels | cell with troughs | concrete; tiled; steel pressure drum, lying; upright pressure | `pipe()` |
| Water tanks | `watertank` | 5-24 x 5-24 | 5-10 | 4 | outside | round tank, ladder with cage, vent, overflow pipe, hatch | cylinder, roof and ladder | white welded; concrete with ribs; green bolted; brick skirt | `f-tank`, larger |
| Dosing tanks | `dosing` | 1.2-2.2 x 1.2-2.2 | 1.5-2.4 | 6 | inside | plastic tank in a tray, small pump, thin pipes | cylinder in a tray | white; yellow; blue; steel, black | none |
| Gas holder | `holder` | 9-34 x 9-34 | 12-26 | 1 | outside | guide frame of iron columns and rings, telescoping bell, stair | frame, cylinder | lattice frame, half full; the same, low; spiral guided, no frame; dry holder, closed, brick base | none |
| Retort benches | `retorts` | 6-18 x 3-4.6 | 4-5 | 3 | inside | brick bench with rows of iron doors, gas pipes up and over, coal track in front | brick block with door dots | lying, three rows; upright; slanted; bricks blackened, doors open and glowing | none |
| Condensers and scrubbers | `scrub` | 2-4.6 x 2-4.6 | 5-9 | 8 | outside | tall iron tower, flanges, ladder, spray pipe | cylinder and pipe | riveted black; red lead; square washer; annular condenser, pair | `pipe()` |
| Purifier boxes | `purifier` | 3.4-7 x 3.4-7 | 1.8-2.6 | 6 | outside | square iron box, bolted lid, lifting beam over it | box and beam | black; red oxide; water-sealed lid; in brick | none |
| Tar and liquor tanks | `tartank` | 3-8 x 3-8 | 3-6 | 4 | outside | riveted tank, tar runs, valve, ladder | cylinder with a dark streak | black; rust; sunk in a brick ring; lying on saddles | `f-tank` |
| Fuel tanks in a bund | `fueltank` | 6-14 x 6-14 | 7-12 | 6 | outside | round tank, winding stair, wind rib, foam pipes, bund wall round the group | cylinder, stair line and wall | white cone roof; silver floating roof; cream dome; pale green | `f-tank`, larger |
| Foam and fire water tanks | `firetank` | 2.6-6 x 2.6-6 | 4-6 | 2 | outside | round tank, red pipes, hose valves, foam cart | cylinder and red pipe | red; white with a red band; steel; concrete | `f-tank` |
| Truck filling rack under a roof | `rack` | 8-15 x 4-6 | 5-6 | 2 | outside | roof on posts, platform with folding steps, loading arms, meters; both truck places empty | roof, posts and platform | flat roof; gable; two-sided island; bottom loading, no platform | none |
| Meter house | `meterhouse` | 3-12 x 2.6-6 | 2.8-4 | 1 | outside | small brick or block house, louvers, steel door, pipes in and out | box and roof | red brick, slate; stucco, flat roof; metal; concrete, Japan | none |
| Wash place for trucks | `washpad` | 4-14 x 4-6 | 0.2, stands 2.4 | 2 | outside | sloped slab, drain grate, hose reel stand, low splash wall | slab and wall | open slab; two walls; with a gantry of sprays; with a small roof | none |

**Depots and docks**

| Machine | Key | Size, m | High, m | Most | Where | Near | Far | Four looks | Reuse |
|---|---|---|---|---|---|---|---|---|---|
| Cable winding machines | `winding` | 5-12 x 3.2-5.2 | 3-4.5 | 3 | inside | two large grooved wheels in line, motor and gear, tension carriage, cable through the floor | two discs, box and cable | green wheels; red; cream with brass; black, steam engine | none |
| Wheel sets on stands | `trucksets` | 2.4-3 x 1.8-2.2 | 0.8-1.1 | 6 | inside | two wheels on an axle, wood chocks, stand | two discs and a bar | spoked; solid; with a motor; in a wheel lathe | none |
| Body and paint stands | `bodywork` | 4-9 x 2.6-3.6 | 1-2.6 | 6 | inside | stands and trestles, body panel, spray curtain, parts rack | trestles and a panel | bare wood; primer; masked for paint; seat frames | `jobbench` |
| Cooled containers on plugs | `plugs` | 6.1 x 2.5 | 2.6 a box | 54 | outside | cooled container with its unit, plug post and cable, wash drain; one or two high | box with a dark end | white; pale gray; pale blue; dented, patched | yard `container` |
| Sorting table and scale | `sorttable` | 2.2-4 x 1.2-1.5 | 0.9-1.3 | 18 | inside | steel table with a lip, hanging or bench scale, bins under, hose | table and box | steel; wood; plastic top; with a short belt | `foodline` fillet |
| Hoist at the edge | `hoist` | 1.4-2 x 1.4-2 | 3-4 | 3 | outside | post with an arm, winch, hook and rope | post and arm | galvanized; wood mast; painted, hydraulic; with a basket | none |

Fittings of the plans, not machines: repair pits, bus washer, fuel pumps, fare booths, ferry ramp.

**New here, but we have the piece:** Desks = office desks; Roll-off containers = roll-off containers; Standby generators = generators; Tire racks = tire racks; Pipes and spare parts = stacks in the open; Stacked containers = yard containers; Stacked traps = traps; Lobster tanks = livetank; Salted bait bins = iced fish bins; Shop shelves and counter = shop shelves; Rows of seats = station seats.

**From the factories, trades and warehouses as they are:** cooling towers; tanks; shelves; batteries and power units; stacked pallets; lathes and mills; work benches; wood machines; press and filter; welding booths; stacks in the open; iced fish bins; wash and cut line; packing benches; stacked ice.

**Only in the seven new types** (20): truck scale with its booth, heaps between push walls, sorting line, baler, loading chute over a trailer, aeration tanks, settling basins, water tanks, sand filters, wash place for trucks, round settling tanks, sludge drying beds, digesters, purifier boxes, tar and liquor tanks, gas holder, retort benches, line poles and switches, breakers, cooled containers on plugs.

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

**Known differences from life:** in San Francisco the winding machines are on the first floor and we found no source for where the cars are kept today; ours has both on one floor because our lots are flat. Our rail depots hold two or three cars a track, where real ones hold whole trains.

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

## The outsides (js/utility-3d.js)

Every machine marked outside or both in the list above is drawn, near and far, in four looks. A place rolls its look once, so its basins or tanks match.

- The three that also stand inside can be drawn there from the same pieces: `trade3d.NEW['u-bunker']` (coal), `['u-trans']` (transformer), `['u-hot']` (hot water tank). Outside, coal lies in a heap between low walls; coke may stand in a bunker.
- Reused as they were: generators, roll-off containers, pipe stacks, cooling towers and pallets from js/factory-3d.js and js/trade-3d.js.
- The wall round the fuel tanks is as high as it must be to hold 110% of the largest tank, up to 2.2 m.
- Tracks lie flush in the ground before the depot doors. Bus stands, ferry lanes, trailer places and boat stands are painted and stay empty; the stalls and docks hold the vehicles the app already has.
- A dock or ferry landing by water keeps its pier or slip, out from the quay's edge (js/furniture.js pierOf). One with no water behind it has none.
- Old maps keep their own list of building types, so a step in js/doc.js gives them the seven new types, for the packs they have. Nothing else on an old map changes (tests/utility-old-map.mjs).

### The lots are filled

- No type leaves part of its lot as plain grass. Water works, sewage works and the container yard spread over the whole of a 104 x 130 m lot, the substation over 58 x 80 m, the docks, the ferry landings and the incinerator over all of theirs.
- The recycling center and the transfer station come up in industrial/medium (58 x 80 m), where their halls fill the lot. Only LA's flats and Chicago's bungalow belt have them in industrial/high, since their medium lots are too small. By hand on the largest lots they leave a strip 12 m deep at the back.
- The widest docks have two rows of empty boat stands back to back, with a way round.
- Where fuel or waste is burned, large stacks stand over the boilers: three on the power station, two on a heating plant, one tall one on the incinerator, one on the gas works' retort house.
