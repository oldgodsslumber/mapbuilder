# Interiors audit (2026-12-17)

> **Status 2026-12-19:** this audit describes the painted rooms (the `windowDetail` shader), which
> still show behind every window you can't walk into. Since then, modelled walk-in rooms
> (js/interiors.js, INTERIORS_PLAN.md) replace the ground floor of these room numbers when you walk
> up: 6 fast food, 7 restaurant, 10 coffee and donuts, 11 diner, 12 pizzeria, 17 banking hall,
> 18 konbini, 20 izakaya, 21 shokudo, 32 cleaners (and laundromats), 36 takeout, 43 bar, 44 taqueria,
> 46 oyster or seafood bar, 50 cafe. The rest are next, in the order INTERIORS_PLAN.md "Next" gives.
> "No building has modelled rooms" below is no longer true for those numbers.

## What an interior is

No building has modelled rooms. Every interior is painted behind the window glass by one shader,
`windowDetail` in js/view3d.js. The engine plan keeps it that way for now (ENGINE_BUILDINGS_PLAN.md:
interiors on hold, `interiors = "hollow"`).

Each window carries a room number (`use`), chosen per building by `roomUse` (view3d.js, around line 7519).
In a Japanese pack `jpRoom` chooses first; elsewhere `usRoom` does; the general fallback comes last. The
shader then paints one box behind the glass:

| Layer | What it holds |
|---|---|
| Back wall | The room's wall color, and its main display (shelves, menu boards, a bar, pictures) |
| Side walls | Plain wall color, darker; a home's panelling to chair height |
| Ceiling | Rows of light strips (shops and offices) or one light in the middle (homes) |
| Floor | One pattern per room (boards, tiles, carpet, marble, concrete) |
| Furniture plane | One flat cut-out layer about halfway back: tables, chairs, counters, racks |
| Glass | Curtains or blinds, stained glass (churches), glazing bars, door stiles, sky reflection, lights at night |

So each room has two depths of objects: things on the back wall and things on the furniture plane.

## How many

**56 distinct interiors**, and 13 of them have a second (or third) variant, chosen per building.

| Group | Count | Rooms |
|---|---|---|
| Homes, ground floor | 5 | Sitting room, study, kitchen, dining room, chair-and-plant room |
| Homes, upstairs | 4 | Bed, wardrobe, child's desk, dresser |
| General shops | 3 | Shelves of goods, clothes rails, cafe (an unnamed shop takes one of the three at random) |
| Places to eat | 5 | Fast food, restaurant, coffee and donuts, diner, pizzeria |
| Northeast trades | 4 | Antiques, marine supply, banking hall, realtor |
| Office | 1 | Desks or cubicles, with a meeting room in some windows |
| Civic and industrial | 3 | Warehouse, classroom, church |
| American trades | 20 | Salon, nail salon, cleaners, liquor, phones, books, takeout, tax office, cards and party, mattresses, gallery, fish market, ice cream, bar, taqueria, banquet hall, oyster bar, casino, theatre lobby, hotel lobby |
| Japanese trades | 11 | Konbini, ramen counter, izakaya, shokudo or soba house, counter shop, sake, greengrocer, takeout, pachinko, karaoke, Japanese office |

Variants: restaurant (bar along the back, or no bar with pictures); restaurant tables (white cloths
or bare wood); office (cubicle screens, or open desks with chairs); diner (stools, or booths); donuts
(small tables, or counter only); bar (counter and stools, or a pool table); casino (slot bank, or felt
table); izakaya (counter, or raised tatami); and so on.

Room 50 ("cafe" from `usRoom`) is not its own room: it falls back to the general shop's cafe.

## What is inside each

### Homes

| Room | Back wall | Furniture plane | Floor |
|---|---|---|---|
| Sitting room | A doorway; a TV (or a picture) | Sofa with arms and cushions, standing lamp | Boards or carpet, sometimes a rug |
| Study | A doorway, a picture | Tall bookcase, standing lamp | Same |
| Kitchen | A doorway, a picture | Base cupboards, worktop, wall cupboards, hood, fridge | Checkered tiles (sometimes) |
| Dining room | A doorway, a picture | Table, chairs, pendant lamp | Boards or carpet, rug |
| Chair and plant | A doorway, a picture | Armchair, big potted plant | Same |
| Bed (upstairs) | A doorway, a picture | Bed frame, covers, pillow, headboard, standing lamp | Same |
| Wardrobe (upstairs) | A doorway, a picture | Wardrobe with handles, standing lamp | Same |
| Child's desk (upstairs) | Posters | Desk, screen, chair, shelf of toys | Same |
| Dresser (upstairs) | A doorway, a picture | Chest of drawers under a mirror, standing lamp | Same |

Every home also gets: wall paint from 9 colors, white panelling to chair height (some), curtains or a
blind, and a potted plant on some sills.

### General commercial

| Room | Back wall | Furniture plane | Floor |
|---|---|---|---|
| Shelves of goods | Shelves of colored goods, a colored band | Free-standing shelves | Grey tiles |
| Clothes rails | Same shelves | Rails of hanging clothes | Grey tiles |
| Cafe | Chalk menu boards over a counter | Small tables, two chairs each, pendant lamps | Boards |
| Fast food | Lit menu boards, kitchen steel, counter | Booths in the chain's colors | Red quarry tiles or grey |
| Restaurant (bar) | Bar counter, shelves of bottles, panelling | Tables in white cloths or bare wood, chairs, pendant lamps | Carpet or boards |
| Restaurant (no bar) | Panelling, framed pictures | Same tables | Same |
| Coffee and donuts | Counter in the chain's color, donut racks, lit menus | Small round tables and stools (some) | Pale tiles |
| Diner | Counter, stainless back bar, pies under glass, menu board, color band | Stools or booths | Checkerboard |
| Pizzeria | Brick oven with fire, counters, chalk menus | Red-and-white check tables, chairs | Terracotta tiles |
| Office | Plain wall; whiteboard in meeting rooms | Desks with screens and chairs, or cubicle screens, or meeting table and chairs | Grey |
| Warehouse | Pallet racking with boxes | Stacked pallets, some shrink-wrapped | Concrete, yellow aisle lines |
| Classroom | Board, pinned-up work | Rows of small desks and chairs | Tan |
| Church | Arched recess, altar table | Pews, hanging lanterns | Red aisle runner, boards; stained glass in the window |

### Northeast trades

| Room | Back wall | Furniture plane | Floor |
|---|---|---|---|
| Antiques | Gilt-framed pictures and clocks, sideboard | Chests, tall cabinets, low tables with chairs, a lit lamp | Old boards |
| Marine supply | Life rings, coils of rope, shelves of gear | Racks of gear, oars or a boat hook | Old boards |
| Banking hall | Tellers' counter, brass grille, panelling | Writing desk, brass posts and rope | Marble squares |
| Realtor | House photos in white mounts | Desks with screen, lamp, chair; listing cards on wires in the glass | Grey |

### American trades

| Room | Back wall | Furniture plane | Floor |
|---|---|---|---|
| Salon | Mirrors over a bottle shelf | Salon chairs | Black-and-white check |
| Nail salon | Wall of polish bottles | White tables, arm lamps, chairs | Pale check |
| Cleaners | Clothes conveyor in bags, counter | Front counter, till | Grey |
| Liquor | Bottle shelves, cooler doors | Bottle island, stacked cases | Grey |
| Phones | Lit band, cases on hooks | Display tables with phones | Pale boards |
| Books | Bookcases to the ceiling | Low shelves, tables of book piles | Dark boards |
| Takeout | Counter, lit menu board, drinks fridge | Small tables, two chairs | Quarry tiles |
| Tax office | Filing cabinets, framed certificate | Two desks, screens, chairs | Carpet tiles |
| Cards and party | Card racks, balloons | Spinner racks | Grey |
| Mattresses | A sale banner | Beds with pillows | Carpet tiles |
| Gallery | Pictures under spotlights | Plinth with a sculpture | Polished concrete |
| Fish market | White tiles, chalkboard, counter | Fish on ice under glass | Pale check |
| Ice cream | Pastel counter and menu, fridge | Dipping cabinet of tubs | Pastel check |
| Bar | Back bar with lit bottles, neon | Bar counter with foot rail and stools, or a pool table and lamp | Dark boards |
| Taqueria | Lit photo menu, papel picado | Bright small tables and chairs | Terracotta |
| Banquet hall | Red walls, gold panels, lanterns | Round tables in cloths, red chairs | Red carpet |
| Oyster bar | White tiles, chalkboard | Counter with oysters on ice, stools | Small tiles |
| Casino | Slot machines, lights | Slot bank and stools, or felt table and chairs | Patterned carpet |
| Theatre lobby | Concession stand, menu, posters | Brass posts, velvet ropes | Red carpet |
| Hotel lobby | Front desk, panel, plaque | Armchairs, low table, palm | Marble squares |

### Japanese trades

| Room | Back wall | Furniture plane | Floor |
|---|---|---|---|
| Konbini | Lit drinks coolers, chain-color band | Gondolas with yellow price strips | Pale tiles |
| Ramen | Steel worktop, steaming pots, tiles, red band, menu tags | Counter with red stools, bowls, steam | Concrete |
| Izakaya | Dark timber, sake bottle shelf, paper menu tags, red lanterns | Counter and stools, or raised tatami with low tables and cushions | Dark boards |
| Shokudo / soba | Wood wainscot, noren to the kitchen, menu tags | Square tables, round stools, condiment trays | Grey check |
| Counter shop | Shelves of boxes and tins, noren | Glass showcase with trays | Concrete |
| Sake | Tall bottle shelves, white and red labels | Crates of bottles, a shelf island | Concrete |
| Greengrocer | Shelves of produce boxes | Stepped stands, price cards | Concrete |
| Takeout | Kitchen steel, lit photo menus | Heated glass showcase | Concrete |
| Pachinko | Machines with lit faces, light run | Back-to-back machine row, stools | Gold diamond carpet |
| Karaoke | Star-dotted dark wall, lyric screen | Long sofa, low table | Lattice carpet |
| Japanese office | Steel cabinets with binders, whiteboard | Desk islands, screens both ways, binders, chairs | Grey |

## Objects shared between interiors

Each object below appears in more than one interior. Except for the noren (`jnoren`), the menu tags
(`jink`), produce colors (`jveg`), wall paints (`wpal`) and bright colors (`wbright`), each interior
draws its own copy with its own code. None of them is a shared function.

| Object | Interiors (count) |
|---|---|
| Counter across the back | Cafe, fast food, restaurant (bar), donuts, diner, pizzeria, cleaners, takeout, ice cream, fish market, oyster bar, bar, taqueria, theatre, hotel desk, banking hall, ramen, Japanese takeout (18) |
| Table with two chairs | Cafe, takeout, taqueria, pizzeria, restaurant, donuts, shokudo, nail salon, tax office, antiques, dining room (11) |
| Desk, screen and chair | Office, realtor, tax office, Japanese office, child's desk (5) |
| Lit menu boards | Fast food, donuts, diner, takeout, ice cream, taqueria, theatre, Japanese takeout (8); chalk menus in cafe, pizzeria, fish market, oyster bar (4) |
| Stools at a counter | Diner, bar, oyster bar, ramen, izakaya, donuts, casino, pachinko (8) |
| Bottle shelves | Liquor (wall and island), bar, restaurant with a bar, sake (wall and island), izakaya, salon (6) |
| Shelves of goods | General shop (wall and free-standing), marine supply, konbini, counter shop, greengrocer, clothes shop (6) |
| Framed pictures | Homes, restaurant (no bar), antiques, gallery, theatre posters, realtor photos, tax certificate (7) |
| Pendant or hanging lamp | Restaurant, cafe, dining room, bar pool table, izakaya lanterns, banquet lanterns, church lanterns (7) |
| Glass display case | Diner pies, fish case, ice cream cabinet, counter shop, Japanese takeout (5) |
| Booths | Fast food, diner (2) |
| Drinks cooler wall | Konbini, liquor, takeout, ice cream (4) |
| Machine rows (slots, pachinko) | Casino, pachinko, on both the back wall and the furniture plane (2) |
| Board or whiteboard | Classroom, office meeting room, Japanese office, fish market, oyster bar (5) |
| Filing cabinets | Tax office, Japanese office (2) |
| Brass posts and rope | Banking hall, theatre lobby (2) |
| Sofa or armchair | Sitting room, chair-and-plant room, karaoke, hotel lobby (4) |
| Potted plant | Chair-and-plant room, home sills, hotel lobby palm (3) |
| Screen (TV, lyrics) | Sitting room, karaoke (2) |
| Mirror | Salon, dresser (2) |
| Cabinets and chests | Study bookcase, wardrobe, dresser, antiques (4) |
| Noren curtain (`jnoren`) | Shokudo, counter shop (2) |
| Menu tags (`jink`) | Ramen, izakaya, shokudo (3) |
| Tile walls | Fish market, oyster bar, ramen (3) |
| Ceiling lights | All 56 (light strips in commercial rooms, one light in homes) |
| Curtains and blinds | All homes; blinds in offices, warehouses and classrooms |

Floors are shared the same way: marble squares (bank, hotel), checkerboards (diner, salon, kitchen),
quarry and terracotta tiles (fast food, takeout, pizzeria, taqueria), dark boards (books, bar, izakaya,
antiques, marine supply), patterned carpet (casino, pachinko, karaoke, banquet, restaurant, theatre),
concrete (warehouse, gallery, Japanese shops).

## Findings

1. **Duplicated code, not shared objects.** The same objects are written again in each room: the
   counter (18 times), table and chairs (11), stools (8), bottle shelves (6). A small set of shared
   shader helpers (counter, table set, stool row, bottle shelf, menu board, display case, machine row)
   would shrink the shader, make the copies match, and let one fix reach every room.
2. **Gift shops show clothes rails.** `TRADE_USE` sends `gifts` (and `gallery` and `outfitter` in
   the packs that use it) to boutique (14). Outfitter is right; a gift shop wants shelves of goods.
   (In American packs `usRoom` catches `gallery` first, so this applies to the gift shop.)
3. **Room 50 (cafe) is the general cafe.** It has no room of its own; that is fine, but the comment
   in `usRoom` lists it as one.
4. **Thin rooms.** The mattress store's back wall is only a banner. Cards and party, cleaners and phones
   each have one object on the furniture plane.
5. **Every shop's upper floors are homes** (room 8), except offices, the zakkyo bar towers and the
   bank. That is right for main-street shops, but a mall's or big box's upper windows would show
   bedrooms if any have them.
6. **One depth.** All furniture sits on one plane, so nothing overlaps in depth. The parallax holds up
   at middle distance; close up the cut-outs read as flat. This is the limit of the painted-room
   approach, not a bug.
7. **Out of scope:** vehicle cabins (seats, dash, roof lining in vehicles.js), which come from the
   vehicle pack.
