# Louis': plan for a French 18th-century casino

**Changing size (2026-12-29):** the user wants Louis' at about 60%. See "The smaller Louis'" for the plans; the other sections describe the full size, built up to stage 7.

Status: stages 1 to 5 are built (2026-12-29): the outside, every room with its walls, doors, floors and lamps, the casino and palace furniture, and the rooms by the front doors furnished: the hall, the casino floor, the King's Chamber, the card room, the salon bar, the hotel desk and lounge, the elevator lobby and the galleries. Branch `casino-louis`. In the app it is the landmark `d-lv-louis-casino`.

## The idea

A palace from the last years of Louis XVI (reigned 1774 to 1792, guillotined 1793), run as a casino on the Strip. Upstairs is the court: mirrors, gilding, powder blue. Down in the cellar is the revolution that ended it.

- **Style: Louis XVI, not Louis XV.** Straight lines, fluted tapering legs, oval chair backs, laurel wreaths, urns and Greek keys [1]. No curly rococo legs.
- **Color: mostly white and one soft color.** Wall panels in two tones, such as white carving on pale blue; gold only on chosen edges [2][3]. All-over gold looks fake.
- **Floor: a mansion, not a maze.** Two schools of casino design exist: low ceilings and a maze of slots, or tall, grand rooms with clear views [4]. Louis' is the second.

- **The joke** (the user, 2026-12-29): satire in the Grand Theft Auto manner, about rich people who notice nothing right before their downfall. Upstairs everyone is having a wonderful time, and nobody hears the noise from the cellar.

### Names

Approved by the user on 2026-12-29. They are the rooms' names in the app. Inside the building there is still no writing: a room's sign is an emblem or a few lines.

| Name | What it is | The joke | Stage |
|---|---|---|---|
| **Rien** | A small fine dining room, new. Huge plates with almost nothing on them, far too many waiters' stations, one tiny thing under each silver dome | "Rien" (nothing) is what Louis XVI wrote in his diary on the day the Bastille fell | 6 |
| **Let Them Eat** | The buffet in the banquet hall. A mountain of cake, a velvet rope, and a window where staff may watch | | 6 |
| **The Little Peasant** | The queen's café and its pretend farm corner: a gilded butter churn, silk aprons on hooks, a spotless hay bale | the queen's own play village | 6 |
| **Après Moi** | The show in the Queen's Theater. The stage is slowly flooding: painted waves, real shallow water on the stage floor, a gilded boat, scenery that still smiles | "après moi, le déluge" | 6 |
| **The Last Drop** | The cellar bar | unchanged | 8 |
| **The Royal Getaway** | A carriage ride after the king's failed escape, new. It never gets there: every ride ends with being recognized and brought back to the gift shop | the king was recognized on the road and brought back | 8 |

## What the app has today

- Las Vegas has a resort tower, a casino podium, a downtown casino block and a neighborhood casino, plus one landmark (`d-lv-resort-casino`, 120 x 48 m, 34-floor tower, no rooms laid out).
- Inside, all of them use one small recipe: slots down the walls, a few blackjack tables, one roulette table, a cage at the back.
- The large-building tools are ready: rooms by hand (`inside`), tall rooms (`tall: 2`), basements, stairs, elevator shafts, roof exits, mansard roofs and grounds carved around the building.
- Elevator cars do not move yet. People walk up by the stairs.

## Outside

A pale stone palace, 92 x 56 m, two tall floors (5.5 m each), with a hotel tower set back behind its front.

- **Front:** a center block that steps forward under a pediment, tall arched windows, paired columns, a balustrade, a steep slate mansard with round dormers. "LOUIS'" in gold letters (outside, so letters are fine).
- **Tower:** 80 x 18 m (19 windows of 4.2 m a side, one to a room), 14 floors, the same stone, its own mansard. It stands over the back of the casino floor.
- **Grounds** (`louis-carve.js`, on the hospital's pattern): gilded gates, a loop to the front doors round a fountain, clipped hedges in patterns, statues, lamp posts, two rows of parking at one side, dock and staff parking behind. Lot about 130 x 125 m; a smaller garden when the lot is tighter.
- **No vehicles.** The loop, dock and stalls stay empty until the vehicle pack.
- **At night** (built in stage 4): both gold signs glow, so do the lanterns, and light pools under them. The islands in the parking carry taller lamps with two arms, and one lamp hangs over the dock. The staff yard has plain poles. Lights in the ground wash the front of the palace (`L3.washes`): they are painted into the ground-lamp picture, so they add no live lights.

### As built, for the stages inside

The numbers are in `js/louis-design.js` (`PLAN`). The walls, windows and outside doors below are fixed; the rooms must meet them.

- **Center block** steps 1.5 m forward, 32 to 60 m across. Three pairs of glass doors into the Hall of Mirrors.
- **Right core** (guests): stairs (77.5 to 80.3 across, 22.2 to 28 back) and two elevators beside them (to 85.83, 25.92 to 28). The lift hall is at 28 to 30.2, with a glass door on the right side, next to the parking.
- **Left core** (staff): stairs (11.1 to 13.9 across, 30.2 to 36 back) and the service elevator (8.2 to 10.8, 30.2 to 33.25), on the staff hall down the left side, which ends at a steel door.
- **Both stairs** go up through the tower to a stair head on its roof. Steel doors at both ends of the lowest guest corridor lead out on the palace roof.
- **Left side:** a glass door into the café. King's Chamber is 18 to 28 back.
- **Back strip, across:** kitchen 0 to 16, dock 16 to 27 (roll-up door), exit 27 to 29.4 (steel door), lockers to 41, staff dining to 56, security to 67.6, exit to 70 (steel door), count room 70 to 92 with no windows.
- **Blind windows** (closed shutters outside, solid wall inside) stand where the theater, vault, count room and restrooms are.
- **Floor heights** (built in stage 2): a design with `ownHeights` takes each floor's height from the block it is in, and its cellar's from `cellarHeight`. The palace is 5.5 m a floor, the tower 3.4 m, the cellar 4 m. No other design has it, so none changes.

### The empty rooms, as built

The rooms are in `js/louis-rooms.js`, each marked public, guest, staff or secure; `tests/louis-walk.mjs` checks the ways through them. They follow the plan below, with these differences:

- **Theater:** 21 x 14 m, not 32 x 18. A foyer in front of it is how guests get from the elevators to the balcony and the banquet hall, and the right end is backstage, with its own stair from the cellar.
- **Arcade:** the back 4 m of the Hall of Mirrors is a passage under the balcony, open to the hall and to the casino.
- **Two more stairs for staff:** cellar to pantry, and cellar to bag room to backstage. Without them the pantry, the bell office and the theater could only be reached through public rooms.
- **Quiet rooms** (5.5 x 3.6 m) fill the space behind the right core on three floors.
- **The guest floor and penthouses** were due in stage 9. Their walls are in now: one floor saved once and shown on 13 levels, with 17 rooms on the front (the last one a corner suite) and 17 on the back; above it eight penthouses. Stage 9 furnishes them.
- **Rooms with `sees`** (casino, Hall of Mirrors, balcony, galleries, arcade) keep the rooms they look into standing, however far off.

## Inside

Sizes in meters, from the front-left corner (across, then back). The casino floor is about 1,540 square meters (16,500 square feet), roughly half a real Strip floor, as our other big places are.

```
GROUND     0        18       32            60        78     92
        0  +--------+--------+-------------+---------+------+
           | Queen's| Salon  |  HALL OF    | Hotel   | Bell |
           | cafe   | bar    |  MIRRORS    | desk    |office|
           |        +--------+  double     |         +------+
           |        | Cards  |  staircase  |         | Bags |
       18  +------+-+--------+---- open ---+---------+------+
           |King's|                                  | Lifts|
           |Chamb.|     CASINO FLOOR (two floors     |stairs|
       28  |      |      high, 64 x 24)              +------+
       30  +------+   slots | pits | slots           | Cage |
           | Rest-|                                  | and  |
           | rooms|                                  | vault|
       42  +------+----------------------------------+------+
           | staff hall, the whole width                    |
     44.4  +--------+------+--------+-------+--------+------+
           | Kitchen| Dock | Lockers| Staff | Secur- |Count |
           |        |      |        | dining| ity    |room  |
       56  +--------+------+--------+-------+--------+------+

SECOND FLOOR: a ring round the two tall rooms
  front left   Banquet hall (32 x 18), its kitchen behind it over the King's Chamber
  front right  The Queen's Theater (32 x 18)
  back         Gallery with a rail over the casino, linking both sides (3 m)
               behind it: surveillance, offices, wardrobe, dressing rooms
CELLAR
  under the lobby   The Last Drop (28 x 18) and its restrooms
  the rest          wine cellar, laundry, linen, plant room, staff stair
TOWER               one guest floor, repeated on every level; penthouses on the top floor; the roof above
```

### The furnished rooms, as built (stage 5)

`js/louis-fit.js` lays 16 rooms by hand, in the plan's own meters; `tests/louis-rooms.mjs` checks them. The layout is worked out once, when the casino is placed, and saved with it. What stands where:

- **Casino floor:** 179 slot seats in 17 double rows and one ring, at both ends; two pits of blackjack, roulette and baccarat with podiums and chip cabinets; two craps tables, the big wheel, the round bar in the middle, the players' club desk, three kiosks, and a roped line for the cashier. Main ways are 3 m, no other is under 1.8 m.
- **Every room** is paneled from floor to ceiling, over its doors and windows too, in one color to a room, with chandeliers and candle sconces that light it.

Differences from the plan:

- **Three poker tables**, not four: a fourth left no way through.
- **One ring of slots**, not two: the players' club desk has the other's place.
- **The balcony and the galleries** keep the lamps they had, besides what hangs there.
- **Far things are simple:** each 11 m of a furnished room is drawn in full within 20 m (chandeliers, 37 m) and simply beyond, so the whole floor can stay in view.

### Rooms for guests

| Room | What is in it |
|---|---|
| **Hall of Mirrors** (28 x 18, two floors high) | Arched mirrors facing arched windows, four big chandeliers, checkered marble, the double staircase, the King's portrait, flowers on a round table, gilt benches |
| **Casino floor** | Slots in short banks at both ends, none tall enough to block the view across. Three pits in the middle: tables back to back in two rows with the dealers' space between them [5], a podium and chip cabinet in each. A round bar at the center. A painted sky ceiling with chandeliers, columns every 8 m |
| **King's Chamber** (14 x 12) | High rollers: a baccarat table and two blackjack tables, a throne at the head, crimson drapes, a private bar and cashier's window |
| **Card room** (14 x 9) | Three poker tables, a sign-in desk, a rail for people watching |
| **Salon bar** (14 x 9) | Marble bar, mirrored back bar, sofas in pairs |
| **The Little Peasant**, the queen's café (18 x 18) | Pastel cake counter, a tower of champagne glasses, small round tables, a corner made up like the queen's little farm |
| **Let Them Eat**, the banquet hall (32 x 18) | Buffet islands down the middle, long gilded tables, a head table under a canopy, a painted ceiling |
| **Après Moi**, in the Queen's Theater (21 x 14) | A small gold and blue theater: raked seats, side boxes, a stage with painted scenery, sound desk |
| **Hotel desk and elevators** | Marble desk, key cabinet, concierge table, two public elevators and one for staff |
| **The Last Drop** (cellar) | Rough stone vaults, barrels, candles, plank tables, pamphlets (lines only), a barricade of furniture as the bar's front, tricolor ribbons and **the guillotine** on a low stage. No blood or heads |
| **Guest rooms** (4.2 x 7.5) | Canopy bed, writing desk, armchair, paneled bath. Two room types, king and double |
| **Penthouse** (tower top, one type) | Bedroom, salon, dining room, a bath in marble, a balcony |

### Rooms for staff

| Room | Why it is there |
|---|---|
| **Cage and vault** | Windows to the floor, a barred gate, the chip bank and vault behind |
| **Count room** | Beside the cage, reached only through two locked doors in a row (a mantrap), as in real casino plans [6]. Clear tables, counters, drop boxes on carts, a camera over each table |
| **Surveillance** | Upstairs, no door to any public room: a wall of screens, a desk, a records rack |
| **Security office** | Desk, radios, one plain interview room |
| **Kitchens** | Main one on the ground floor by the dock; a finishing kitchen behind the banquet hall; a pantry behind the café. A service elevator joins them |
| **The rest** | Lockers and showers, staff dining, uniforms, slot workshop, dressing rooms, laundry, plant room |

### Getting around

- **Guests:** front doors, Hall of Mirrors, then straight onto the casino floor. Everything public opens off those two rooms or the gallery above. The hotel desk and elevators can be reached without crossing the floor.
- **Staff:** one hall runs the full width at the back, joined to every floor by a staff stair and service elevator. It reaches the cage, kitchens, bars and the banquet hall without using a public room.
- **Money:** pits to cage to count room, never through the public side beyond the cage gate.
- **Ways out:** main doors, a side door at the café, one by the elevators, two steel doors at the back, the dock. Two enclosed stairs go from the cellar to the tower roof, each with a roof door. The podium roof has its own door for the machines up there.

### Repeated floors

The user's rule for hotels, offices and apartments generally (2026-12-29): a few set layouts, and in hotels and offices the same layout floor to floor, so they are lighter to make and run.

- **One floor, worked out once.** The room plan, walls and furniture of a guest floor are made and saved a single time; each level is that floor drawn again at its own height. Every floor can then be walked.
- **Two room types** (king, double), mirrored left and right along the corridor, and **one penthouse type** on the top floor.
- **The same on every floor:** furniture, colors and pictures too. Only what shows outside, such as curtains and lit windows, varies.
- **How it is saved:** a room with `repeat: n` is worked out and saved once and shown on n levels. Ordinary hotels and offices can take it later; doing that is a separate job, for newly placed buildings only.

### The places to eat and the show, as built (stage 6)

`js/louis-fit.js` lays ten more rooms, with a new set, `feastfix` (js/furnish-feast.js). `tests/louis-rooms.mjs` checks them; `PART=rooms` of `tests/louis-walk.mjs` walks through them.

- **The Little Peasant** (café): the counter stands in a thatched cottage and is filled from the pantry behind it. In the corner is the queen's farm: a picket fence with roses, three sheep in wigs, gilded churns, hay to sit on, a henhouse like a small palace, a windmill, a trough of macarons.
- **Let Them Eat** (banquet hall): three rows of long tables laid for 180, a head table with a throne, the buffet along the back wall, and a palace made of cake behind a rope. Staff fill the buffet from behind it, by the two doors of the banquet kitchen, and never cross the guests' way. The staff window is in the wall between.
- **Rien:** eight tables, each with one speck on one plate and a silver dome over the other; three pedestals, each with a crumb under glass; six trolleys; pictures of nothing.
- **Après Moi** (theater): nine rows of seats on tiers of 18 cm, boxes, and a stage 90 cm high. On it is a tank of still water, knee deep, with a gilded boat laid for lunch. The palace on the backcloth stands in water to its windows. A post by the stage marks how high it has come. The set can also show the water at the ankle or the waist. The stage is reached by steps from the house and by a passage from backstage, where the dresses, dressing tables and spare waves are.
- **Kitchens:** the main one has a cook line under a hood, preparation, a plating pass, dish return and washing, a cold store and a dry store. The banquet kitchen has its own hood, ovens, pass, washing and cold store. Rien and the café each have a pantry.

Differences from the plan:

- **The bell office** is now three rooms: Rien's serving pantry (6 x 7 m), a luggage store (8 x 7 m) and the office (14 x 5 m).
- **No islands down the middle of the banquet hall:** the buffet is along the wall, so it can be filled without passing a guest.
- **The theater's second door** from the foyer moved 1.5 m, clear of the front steps to the stage.
- **The water does not move.** Its level is fixed when the casino is placed.
- **The Hall of Mirrors** has its tall mirrors now, with painted reflections, on every pier and beside the stairs, and seats round two carpets.

### Behind the scenes, as built (stage 7)

`js/louis-fit.js` lays 33 more rooms, with a small new set, `backfix` (js/furnish-backstairs.js). `tests/louis-rooms.mjs` checks them; `PART=staff` of `tests/louis-walk.mjs` walks through them.

- **Cage:** four windows with gilt bars, a till and a note counter at each, chip cabinets, a supervisor's desk under the camera pictures.
- **Vault:** behind the cage, by one door; a steel fence across it with an open gap for a gate, safe-deposit boxes, shelves, two counting tables.
- **Count room:** eight clear tables with two seats each and a camera over every one. The way in is through the metal detector, with lockers on both sides of it so nobody walks around. The carts have a room of their own, reached only from the count room.
- **Surveillance** (upstairs): ten banks of camera pictures on one wall, six double desks in two rows, the recorders beside them.
- **Security:** a counter, three desks, the radio, a console, and a small interview room with a mirror, walled off in the corner.
- **Staff side, ground floor:** dining room (15 tables, food along the front wall), lockers and showers, loading dock, dry store, two staff ways out, the long hall. A row of servants' bells hangs in each hall.
- **Upstairs:** wardrobe with its mending and pressing, slot workshop, two dressing rooms, offices, meeting room, records, linen, and two offices in full palace style for the people who run it.
- **Bell desk, luggage store and the store behind the theater stair:** racks of trunks and hat boxes, brass carts.

Differences from the plan:

- **The count room's two doors** do not lock: the app has no locks between rooms. The rule that is tested is that there is no other way in.
- **The gate of the vault** is a gap, not a leaf that swings.
- **Laundry and plant room** are in the cellar, stage 8. The public restrooms, the upstairs elevator lobby, its quiet room and the upper garden landing are in no stage yet and still have only their lamps and fittings.

Changed from stage 6: more tables and one green runner in The Little Peasant; a second carpet and a rope for the buffet line in Let Them Eat; five pictures in the theater's foyer that show the feast with the water higher in each; paler painted curtains in the mirrors, which read as black windows by day.

### Where Rien and the Royal Getaway go

Neither changes the outside, and the casino floor keeps its size.

**Rien: 11 x 11 m, ground floor, front right** (67 to 78 across, 0 to 11 back). The hotel desk had 18 x 18 m, far more than it needs. Two of the front windows are Rien's.

```
      60      67           78        84      92
   0  +-------+-- window --+---------+-------+
      | Hotel |            | serving | Bell  |
   2.2= lounge|   RIEN     | pantry  | office|
      |       =            =  (6)    |       |
      |  7x11 |   11 x 11  +---------+       |
  11  +-- = --+------------+   . . . . . .   |
      | Hotel desk  18 x 7 =  way to the     |
  16  =                    =  elevators      |
  18  +-------- = ---------+-----------------+
            to the casino        ( = : a door)
```

- **Guests** come in from the lounge. The lounge and desk are open to each other, and the doors to the Hall of Mirrors, the arcade, the casino and the elevators are where they were.
- **Waiters** use the door to the bell office, which was the hotel desk's. In stage 6 a serving pantry of 6 x 7 m is walled off in the bell office, which is 14 x 12 m and thin. Food comes from the kitchen by the cellar and the stairs by the bag room, never through a guest room.
- **The porters** reach the desk by the door beside the elevators.
- **Built:** the walls and doors in stage 5, because the hotel desk is furnished around them; everything else in stage 6.

**The Royal Getaway: 24 x 9.8 m, in the cellar beside The Last Drop** (28 to 52 across, 18 to 27.8 back). It takes the larger part of the event store (34 x 9.8 m), which keeps 10 x 9.8 m. Guests reach it from the vaulted passage, so it is on the way from the elevators to The Last Drop.

```
      28                          43.5   48     52
  18  +------- The Last Drop ------+------+-----+
      |  forest    village   road  | BOARDING   |
      |  flats  <--- track --------| pavilion   = vaulted passage
      |   )                        | carriage 1 |
  23  |   )    painted countryside +-----= -----+
      |   )--- track ---> CHECK-   | GIFT SHOP  |
      |        carriage 2  POINT ==>  8.5 x 4.8 |
  27.8+---=------------------------+------------+
        staff door from the cellar hall
```

- **Boarding pavilion:** gilded, eight posts and a striped roof, about 4 x 3 m, with ropes for the queue.
- **The ride:** a U of track, about 30 m long, between painted flats of forest, village and fields. Two gilded carriages stand on it, each about 4 x 1.8 m with a pair of carved horses on poles, as on a carousel. They are fixed scenery. Nothing moves.
- **The checkpoint:** a barrier and a guard's hut by the last carriage, a big coin with the king's profile held up beside its window.
- **The way out** is through the gift shop: crowns, fans, toy carriages, snow globes. It opens back on the pavilion.
- **Doors:** the event store's door in the cellar hall (30 across) becomes the ride's staff door, and the store gets a door of its own at 23.
- **Height:** the cellar's 4 m is enough for a carriage (2.6 m).
- **Built:** all of it in stage 8, with the cellar. It needs one new set, `getawayfix`: carriage, horse, pavilion, flats, checkpoint, coin, each with four looks.

## The smaller Louis'

The user's decision, 2026-12-29: Louis' need not be real size; about 60% will do. This section replaces the sizes above. The user approved the plans the same day, and this version replaces the full-size one, which stays in git history (up to commit `361951c`; its unfinished cellar is on the local branch `casino-louis-stage8-wip`). **All of it is built: stages A to G.**

The building is not scaled down. Doors, furniture, ceilings, stairs, elevators and walkways stay life-size, and there is less of everything.

### Sizes

| | Full size | Smaller | |
|---|---|---|---|
| Palace, wide x deep | 92 x 56 m | 56 x 34 m | 61% each way, 37% of the floor |
| Middle of the front | 28 m, 5 windows | 24 m, 5 windows | steps forward 1.5 m, as before |
| Each wing of the front | 32 m, 5 windows | 16 m, 3 windows | the windows are 5.1 m apart, not 6.4 |
| Palace floors | two of 5.5 m | the same | |
| Tower, wide x deep | 80 x 18 m, 19 windows | 46.2 x 16.4 m, 11 windows | the windows stay 4.2 m apart |
| Tower floors | 14 of 3.4 m | 8 of 3.4 m | 7 guest floors and the penthouses |
| Height to the top of the roof | about 67 m | about 46 m | |
| Guest rooms | 442, and 8 penthouses | 119 rooms, 7 suites, 5 penthouses | |
| Cellar | 4 m high | 4 m high, 832 m2 | dug only where it is needed |
| Lot it wants | 130 x 129 m | 86 x 86 m | fountain, 24 guest and 12 staff places, dock yard |
| Smallest with the dock yard | about 114 x 100 m | about 76 x 80 m | fountain, 12 guest places |
| Smallest it takes | about 94 x 80 m | 62 x 58 m | a court and two beds; no fountain, parking or dock yard |

The lot sizes were tried in the app in stage A (`tests/louis-place.mjs`), and on 294 lots by script (`tests/louis-grounds.mjs`).

### The front

- **Stays:** the pediment, the paired columns, three pairs of glass doors, the five tall windows above them, the balustrade, the slate roofs with round dormers, both gold names, and the tower in three parts with the higher middle.
- **Goes:** two windows from each wing on each floor; the tower's 7 + 5 + 7 windows become 3 + 5 + 3; six tower floors.
- **What changes in its look:** the middle is 43% of the front instead of 30%. It could only be kept at 30% with three doors and no windows beside them.

### Rooms

| | Rooms |
|---|---|
| **Kept, smaller** | Hall of Mirrors (24 x 9.2 m, still two floors high, with a balcony), casino floor (28 x 15.5 m, two floors high; 61 slots where there were 179, 8 tables, round bar, big wheel, players' desk), The Little Peasant (16 x 10.5 m, 40 seats), Rien (10 x 5.8 m, 5 tables), Let Them Eat (16 x 10.5 m, 64 seats where there were 180), the Queen's Theater (16 x 12.2 m with its stage, 90 seats), King's Chamber (10 x 4.2 m), The Last Drop (16 x 10 m), the Royal Getaway with its gift shop (18 x 8.8 m, still two carriages), hotel desk and lounge |
| **Kept, one of each** | cage, vault, count room with its locked way in and carts, security with the interview room, camera room, main kitchen, dock, office, luggage, laundry, heating plant, power |
| **Merged** | card room + salon bar = the salon, upstairs at the front right; staff dining + lockers and showers; two dressing rooms + wardrobe; linen + uniforms + housekeeping; kegs + wine + ice; slot workshop + furniture and event stores; two executives' offices + manager + offices = one office; bell office + luggage + bags |
| **Dropped** | galleries round the casino (the balcony stays), three quiet rooms, meeting room, records, the garden halls, barrel store |

Everything the user named fits.

### Getting about

- **Staff** have one hall down the left side and along the back, on both floors. Checked by script: every staff room can be reached from the dock without a public room, but for the tower, where housekeeping uses the guests' corridor from the service lift, as in the full size.
- **A third stair**, for staff, from the cellar to the second floor at the front right. It serves Rien's pantry, the office and the salon's bar pantry. A servants' passage in the cellar leads to it.
- **Guests:** the front doors, the Hall of Mirrors, the passage under the balcony, the casino. The elevators can be reached past the hotel desk without crossing the casino.
- **The grand stair** has two flights that rise toward the middle. People walk between and under them.
- **The count room** has one way in, through the locked room.
- **Ways out:** front doors, a side door at the café, one at the elevators, two at the back, the dock. Both tower stairs run from the cellar to the roof, and the tower's lowest corridor has a door to the palace roof at each end.
- **The tower's columns** stand at the ends of the slot rows. Three down each side, 18 m apart across the room, under beams that part the ceiling in fields. The full size had one every 8 m and no beams.

### The guest floors

One layout, repeated on 7 floors: 17 rooms of one type, 4.2 m wide, and one suite in the space round the elevators. The 6 at the front are 8 m deep and the 11 at the back 6.6 m: the front ones get a pair of chairs by the window. The top floor has 5 penthouses of one type, 12.6 m wide, a butlers' pantry and a small salon for their guests.

### The cellar

- **The Last Drop:** rough stone, a barricade for a bar front, plank tables, the guillotine on a low stage. No polish and no Deco, so it cannot be taken for the cellar bar of the Jazz Age casino.
- **The Royal Getaway:** the pavilion and first carriage by the vaulted passage, the painted countryside, the checkpoint with the second carriage, and out through the gift shop.

### Every room's corners

In meters: across from the left end, then back from the wings' front. Doors and furniture blocks are in the picture, `small-plans.png`.

- **Ground floor:** Staff stairs 7.7, 13.8 to 10.5, 19.6; Service lift 5.1, 16.55 to 7.7, 19.6; Two elevators 45.37, 17.52 to 51.1, 19.6; Guest stairs 42.57, 13.8 to 45.37, 19.6; Hall of Mirrors two floors high 16, -1.5 to 40, 7.7; Passage under the balcony 16, 7.7 to 40, 10.5; Casino floor, two floors high 12, 10.5 to 40, 26; The Little Peasant 0, 0 to 16, 10.5; Café pantry 2, 10.5 to 12, 13.8; Staff hall 0, 10.5 to 2, 28; Food store 2, 13.8 to 5.1, 19.6; Glass and silver 5.1, 13.8 to 7.7, 16.55; Cleaning 10.5, 13.8 to 12, 19.6; Staff landing 2, 19.6 to 12, 21.8; King's Chamber 2, 21.8 to 12, 26; Staff hall 2, 26 to 42, 28; Kitchen 0, 28 to 12, 34; Loading dock 12, 28 to 18.6, 34; Way out 18.6, 28 to 21, 34; Staff dining and lockers 21, 28 to 33, 34; Security 33, 28 to 39.6, 34; Way out 39.6, 28 to 42, 34; Locked way in 42, 26 to 45.4, 28.8; Carts 42, 28.8 to 45.4, 34; Count room 45.4, 26 to 56, 34; Cage 40, 21.8 to 47, 26; Vault 47, 21.8 to 56, 26; Elevator hall 40, 19.6 to 56, 21.8; Way to elevators 40, 13.8 to 42.57, 19.6; Luggage 45.37, 13.8 to 51.1, 17.52; Women 51.1, 13.8 to 53.55, 19.6; Men 53.55, 13.8 to 56, 19.6; Lounge 40, 0 to 46, 5.8; Rien 46, 0 to 56, 5.8; Hotel desk 40, 5.8 to 49, 13.8; Rien's pantry 49, 5.8 to 56, 8; Office 49, 8 to 53.2, 13.8; Staff stairs 53.2, 8 to 56, 13.8.
- **Second floor:** Staff stairs 7.7, 13.8 to 10.5, 19.6; Service lift 5.1, 16.55 to 7.7, 19.6; Two elevators 45.37, 17.52 to 51.1, 19.6; Guest stairs 42.57, 13.8 to 45.37, 19.6; Hall of Mirrors, open below 16, -1.5 to 40, 7.7; Balcony 16, 7.7 to 40, 10.5; Casino floor, open below 12, 10.5 to 40, 26; Let Them Eat 0, 0 to 16, 10.5; Banquet kitchen 2, 10.5 to 12, 13.8; Dishwashing 2, 13.8 to 5.1, 19.6; Cold store 5.1, 13.8 to 7.7, 16.55; Cleaning 10.5, 13.8 to 12, 19.6; Staff hall 0, 10.5 to 2, 28; Staff landing 2, 19.6 to 12, 21.8; Linen and uniforms 2, 21.8 to 12, 26; Staff hall 2, 26 to 40, 28; Laundry 0, 28 to 10, 34; Camera room 10, 28 to 18.6, 34; Wardrobe and dressing 18.6, 28 to 28.4, 34; Backstage 28.4, 28 to 40, 34; Queen's Theater 40, 21.8 to 56, 34; Elevator hall 40, 19.6 to 56, 21.8; Way to elevators 40, 13.8 to 42.57, 19.6; Cloakroom 45.37, 13.8 to 51.1, 17.52; Women 51.1, 13.8 to 53.55, 19.6; Men 53.55, 13.8 to 56, 19.6; Salon: bar and card tables 40, 0 to 56, 5.8; Salon, sofas 40, 5.8 to 49, 8; Pantry landing 49, 5.8 to 56, 8; Foyer 40, 8 to 48, 13.8; Bar pantry 48, 8 to 53.2, 13.8; Staff stairs 53.2, 8 to 56, 13.8.
- **Cellar:** Staff stairs 7.7, 13.8 to 10.5, 19.6; Service lift 5.1, 16.55 to 7.7, 19.6; Two elevators 45.37, 17.52 to 51.1, 19.6; Guest stairs 42.57, 13.8 to 45.37, 19.6; The Last Drop 24, 8 to 40, 19.6; Vaulted passage 24, 19.6 to 40, 21.8; Elevator hall 40, 19.6 to 56, 21.8; Women 51.1, 13.8 to 53.55, 19.6; Men 53.55, 13.8 to 56, 19.6; Royal Getaway ride 22, 21.8 to 33.5, 30.6; Boarding 33.5, 21.8 to 40, 26.4; Gift shop 33.5, 26.4 to 40, 30.6; Servants’ passage 22, 6 to 56, 8; Servants’ passage 22, 8 to 24, 19.6; Staff hall 2, 19.6 to 24, 21.8; Kegs, wine and ice 12, 13.8 to 22, 19.6; Lift machines 5.1, 13.8 to 7.7, 16.55; Cleaning 10.5, 13.8 to 12, 19.6; Power 2, 13.8 to 5.1, 19.6; Heating, cooling, water 2, 21.8 to 12, 28; Workshop and store 12, 21.8 to 22, 28; Staff stairs 53.2, 8 to 56, 13.8.
- **Tower:** 4.9, 11.6 to 51.1, 28; corridor 19.6 to 21.4; every room 4.2 m wide from 4.9 on, 8 m deep at the front and 6.6 m at the back. Suite: sitting room 38.5, 11.6 to 42.57, 19.6; dressing room 42.57, 11.6 to 51.1, 13.8; bedroom 45.37, 13.8 to 51.1, 17.52. Housekeeping: 10.5, 13.8 to 13.3, 19.6; linen 4.9, 11.6 to 13.3, 13.8; carts 4.9, 13.8 to 7.7, 16.55.

### What carries over

| Stage | As is | To do again |
|---|---|---|
| 1 Outside | the way every part is drawn: stone, columns, roofs, gardens | `PLAN` in `louis-design.js`; positions written as numbers in `louis-3d.js`; distances in `Q.PALACE` |
| 2 Empty rooms | how rooms, halls, stairs and repeated floors are declared | the whole room list with its doors, lamps and views; the walk test's list |
| 3 Games | all of it | nothing |
| 4 Palace set, night lights | all of the furniture | the places of the outside lights |
| 5 Public rooms | furniture, colors, wall panels, chandeliers | the layout of all of them |
| 6 Places to eat, show | furniture, the flood set (the stage is 16 m wide, the old theater 21 m) | the layout of all of them; the backcloth's width |
| 7 Staff rooms | furniture | the layout; about half as many rooms |
| 8 Cellar (unfinished) | the revolution furniture, written but not checked | the layout |

Rooms are laid by hand in the plan's own meters, so none of the old layouts can be reused as they stand. The casino is not published, so no saved map is affected.

### New order of stages

| Stage | Built |
|---|---|
| A (built) | Outside at the new size, its lot and gardens, night lights |
| B (built) | Empty rooms on every floor, cellar and tower too; the walk test |
| C (built) | Hall of Mirrors, casino floor, King's Chamber, salon, hotel desk, lounge, elevator halls, restrooms |
| D (built) | The Little Peasant, Let Them Eat, Rien, the Queen's Theater, their kitchens |
| E (built) | Money rooms and staff rooms, with whiter, brighter light than the full size had |
| F (built) | The Last Drop, the Royal Getaway, the cellar |
| G (built) | Guest floor, penthouses, roof |

No room is left for later this time: every room in the plan belongs to a stage. What was noted for stage 8 (bare restrooms, dim staff rooms, the empty wall in the carts room, the high cost of drawing The Little Peasant) goes into C, D and E.

### Settled by the user, 2026-12-29

Eight tower floors; King's Chamber and the salon both kept; one room type and a suite; this version replaces the full-size one.

### Stage A, as built

The outside at the new size, its lot, garden and night lights. Different from the approved plan:

- **The tower is 1.4 m deeper at the front**, so that both stairs come out on its roof behind the slate, as in the full size.
- **The stairs and elevators changed places** with each other in both cores, for the same reason. The rooms beside them moved with them; the corners above are the new ones.
- **The big machines stand on the tower's roof**, inside the slate. The low roof behind the tower is only 6 m deep, and guest rooms look out on it, so it has one low air handler and the kitchens' fans.
- **Side windows** are 4.6 to 5.3 m apart, not 6.4, seven to a side. On the right, those by the staff stair, the restrooms, the money rooms and the theater are blind, as before.
- **One garden bed each side** of the court, where the full size had four.
- **Inside** there are only the bare Hall of Mirrors, its passage and the casino floor with its columns and beams. Stages C to G furnish them.

### Stage B, as built

All 97 rooms are in `js/louis-rooms.js`: walls, doors, floors, lamps. The guest floor is worked out once and shown on 7 levels, so 150 can be walked. `louis-walk` and `louis-keep` check them. Different from the plans:

- **The slot rows on the casino's right moved**, so that each column stands at the end of a row or free: the double row is at 16.5 back, in line with the middle column, and the single row is along the right wall. The players' desk went to the back wall, beside the cage. Every way across the floor is 1.8 m or more, stools counted; the middle one, up to the round bar, is nearly 3 m. Checked by script before the walls were set; stage C lays the tables to it.
- **The salon is L-shaped.** The front staff stair opens toward the front on every floor, so it needed a landing (7 x 2.2 m) where the salon's back right corner was. The bar moved up by a meter; it loses one stool.
- **The servants' passage in the cellar** runs in front of that stair, not beside it. The Last Drop reaches up to it, 1.6 m deeper than drawn: the app digs a cellar out as eight boxes at most, and the strip between the two was left as ground one could not walk through. `louis-walk` checks that now.
- **The suite and the housekeeping rooms** are parted further back from the front, where no wall ends on a window.
- **The luggage room** has a second door, to the office, so porters need not cross the hotel desk.
- **The grand stair** is a new built-in piece, a flight along a wall that is open to walk under (kit `flight`, js/inside-plan.js). Each half has 31 steps of 17.7 cm and a landing half way; two columns carry the landing in the middle.
- **Staff rooms** are lit by one cool white light, hung at 3.6 m under the 5.5 m ceilings, and evenly. Kitchens have flat panels.
- **At night** about two thirds of the guest windows glow, by the same seeded roll in the window shader that lights every home and small hotel. The tall windows had been taken for offices, dim and gray. The tower's windows carry a number of their own (60, `B.roomUser`), used by no other building. No light was added.
- **The machines on the tower's roof** stood a meter in front of the doors out of the stair heads, and one could not cross the roof. They are smaller now and stand beside the heads.
- **Kitchens' cold stores and the theater's tiers and stage** are walls and steps inside a room; they come with its furniture, in stage D.
- **Frame times outside, full size against this one**, measured in turn, twice, at 1920 x 1080 with no frame limit, going round the front at 120 and 60 m: by day 4.2 to 4.8 ms against 2.9 to 3.7, by night 4.5 to 4.9 against 2.8 to 3.4. 416,000 triangles against 877,000. The rooms were still empty in this one, and partly furnished in the full-size one.

### Stage C, as built

The hall, arcade, casino, balcony, King's Chamber, salon, desk, lounge, elevator halls, cloakroom and restrooms, in `js/louis-fit.js`. `louis-rooms`, `louis-keep` and the rooms of `louis-walk` check them.

- **The windows at night.** The tower's (user 60) now light as an ordinary hotel's do, warm rooms next to dark ones, compared from the same distance. The palace's own front windows (user 61) are halls lit all night. No light was added.
- **The casino's ways** are 1.8 m or more, stools counted. The main ones are 2.6 m, not the 3 m of the full size; the test asks for 2.6.
- **Sizes are fixed, looks are rolled.** A smaller room has no slack for a chair that is 4 cm wider in another house, so `T.one` takes the middle of a piece's range where a layout does not say. Colors and looks still roll.
- **The walk test** passes over a pocket under 1.7 m2 (behind a dealer, inside a bar), unless a door opens on nothing else.

### Stage D, as built

The Little Peasant, Let Them Eat, Rien, Après Moi, and the kitchens, pantries, stores and stage behind them.

- **Seats:** The Little Peasant 39, Let Them Eat 48 at four long tables (64 were planned), Rien 10, the theater 80.
- **The Little Peasant costs less to draw** because its tables, chairs, trees and fences are the same few meshes, repeated.
- **The theater** has five rows of steps, an arch over a stage 0.9 m up, and steps to the stage from the house and from behind.
- **Kitchens** are lit by flat panels in one cool white.
- **A lamp may have a set length** (`w` in a lamp of `js/inside-plan.js`); it then lies along a narrow room. Rooms that do not ask for it are lit as before.

### Stage E, as built

The cashiers' cage, vault, count room, security, staff dining, lockers, loading dock, staff halls, office, luggage, linen, laundry, camera room, wardrobe and cleaning rooms.

- **Light:** long white batten lamps in one cool white, spaced along each room. The full size's dim corners are gone.
- **No dressing rooms** apart from the wardrobe, which has its own mirrors; the smaller theater has no room for them.
- **The security office** sits between the vault and the staff hall, so money never crosses a guest room.

### Stage F, as built

The Last Drop, the vaulted passage, the Royal Getaway with its boarding room and gift shop, the cellar's staff halls, stores and machine rooms.

- **The Last Drop** has walls of rough stone, a floor of worn slabs, four pillars with ribs, a counter made of piled-up palace furniture, a press at work and a clean guillotine on its stage. Two new wall and floor patterns were drawn for it (`wall-rubble`, `flagstone`).
- **The ride** is walked, not ridden: one carriage waits under the tent, the other stands before the barrier at the end. Horses are carousel horses on poles. The track is 5 cm high and can be stepped over.
- **The way out** is past the guard's hut and the big coin, through the gift shop.
- **Sizes changed from the plan:** the boarding canopy is 4.4 x 2.4 m on four masts, not eight posts.
- **In the Hall of Mirrors** the two benches beside the stairs are gone: they left 0.4 m to get round to the first step.

### Stage G, as built

The guest floor (once, shown on 7 levels), the penthouses, housekeeping and the two stair heads on the roof. One new piece: a harpsichord (`royalfix`).

- **A guest room** has a bed with a canopy, a desk under a mirror, a wardrobe by the door and a bath with a tub. The six at the front are deeper and have two chairs at the window.
- **The suite** is a sitting room, a dressing room and a bedroom in the space round the elevators.
- **A penthouse** has a bedroom, a bath with a tub and a walk-in shower, a salon with a seating group and a harpsichord, and a table for eight. There is no balcony: the tower's front stays as it was approved.
- **The top floor's guests** share a small salon with a bar and a card table. A butlers' pantry, plates and silver are opposite.
- **Walls** are papered over a cream dado with gilt moldings: blue on the guest floors, crimson at the top. Paper and moldings are drawn with the walls, once for all seven guest floors, and add no furniture.
- **Corridors** have pictures, mirrors and wall lights between the doors, under a row of small ceiling lamps.
- **Doors between guest rooms and halls**, and the palace's own downstairs, are cream with gilt moldings and a lever. They had a push bar like the staff's doors.
- **A door's head** is at 2.1 m on both sides of the wall. A room's front wall opens 2.2 m by default, which left a strip to see through over the leaf.
- **An opening with no door** had an unseen leaf standing in the walker's way beside it (`I.solids` in js/interiors.js, so in every building). It is gone; the penthouse's walk round the table found it.
- **Frame times inside**, turning on the spot at 1920 x 1080 with no frame limit, on an RTX 5090 (the middle frame, then the slow twentieth): Hall of Mirrors 7 and 10 ms, casino floor 8 and 10, The Last Drop 8 and 10, boarding for the ride 8 and 9, guest hall 10 and 13, a front guest room 12 and 16, a back one 10 and 15 (23 in one run), a penthouse's salon and dining room 11 and 14. 2.0 to 3.8 million triangles in view; the guest rooms have the most, since the rooms next to them are drawn too.

## New furniture

**The main decision: one casino set, many skins.** Each piece is one working shape (sizes, seats, where chips and cards go) with a `theme` that swaps legs, edges, panels, trim and cloth. Louis' uses `royal`. The next casino adds a theme, not a new set. Four themes are built at once so every piece has its four looks from the start: **royal**, **classic** (dark wood and brass), **deco** (black, chrome, curves) and **desert** (light wood, copper, hide).

The table games on today's maps have printed words on the felt and stay exactly as they are. The new ones use lines and shapes only.

**New: `casinofix`** (js/furnish-casino.js), four themes each. Built in stage 3; FURNITURE_GUIDE.md 6.41 describes it.

| Piece | Notes |
|---|---|
| Blackjack, baccarat, roulette, craps, poker, big wheel | the six games; seats, chip rack, drop box |
| Slot machine, slot bank (straight, round, back to back) | cabinet shape changes with the theme; screens are shapes |
| Game chair and slot stool | swivel or fixed |
| Pit podium, chip cabinet, table lamp | |
| Cage front, chip bank, count table, drop-box cart, note counter | |
| Players' desk, change kiosk, rope and posts | |

**New: `royalfix`** (js/furnish-royal.js), the palace pieces, each in four looks (white and gold, blue, crimson, green). Built in stage 4; FURNITURE_GUIDE.md 6.42 describes it.

| Piece | Notes |
|---|---|
| Oval-back chair, armchair, bench, sofa, throne | fluted tapering legs |
| Console, round center table, writing desk, clock, urn | |
| Wall panels, tall arched mirror, columns, painted ceiling panel | set along any wall length; most of the look comes from these |
| Crystal chandelier (three sizes), wall candles | the existing ones are iron, wood or antler |
| Canopy bed, folding screen | |
| Cake counter, champagne tower, buffet island | |

**New: `revoltfix`**, for the cellar bar: guillotine, barricade, plank table, candle barrel, pamphlet press, flag cluster. Four looks each.

**New outdoors** (louis-3d.js): fountain, statues, clipped hedges, gates.

**Restyle or reuse**

| Need | Use |
|---|---|
| Bars and back bars | `bar`, `backbar`: add a marble and gilt look |
| Banquet tables, podium, portable bar, stage | `banquet`, `platform`, `bandstage` (velvet look) |
| Buffet lines | `cafefix`, inside a new gilt body |
| Framed portraits | `clubfix` portrait, `townfix` founders |
| Vault door, security screens, counters | `vault`, `navyfix` vault and wall of screens, `policefix`, `bank` |
| Barrels, wine racks, kegs, stone cellar | `winebarrel`, `winerack`, `cellar` |
| Kitchens, lockers, restrooms, laundry, offices, elevators, stairs, plant room | as they are |

About 40 new pieces. The slot bank and wall panels need the lightest far versions: a full floor has about 160 slots and 14 tables.

## In the app

- **Where:** Buildings, then **Landmarks**, shown when the map is in the Las Vegas region and found by search anywhere. As with the hospital, the place is one design, `d-louis-casino`, with its own building type (`landmark-casino`) and grounds.
- **Never rolled by zoning.** You place it. The ordinary Las Vegas casinos stay as they are.
- **Two sizes:** **Louis'** as above, and later a smaller one without the tower (60 x 40 m) for tighter lots, if you want it.
- **What the roll changes:** which wall color each salon gets, chair cloth, the pits' mix of games, slot art, table layouts. The rooms and their places stay fixed.

## Build order

Each stage ends with pictures for you and a commit on this branch. No full suite until the batch goes up.

| Stage | Built | Checked by |
|---|---|---|
| 1 | Outside: palace, tower, gardens, fountain | placed on flat, sloped and tight lots; four views |
| 2 (built) | Empty rooms: walls, doors, stairs, roof doors | a walk test reaches every room; staff never need a public room; no wall ends on a window |
| 3 (built) | Games set, four themes | furniture check and plainness check; review sheet |
| 4 (built) | Palace set; the lights outside at night | same |
| 5 (built) | Lobby, casino floor, King's Chamber, card room, bars | aisles at least 1.8 m, 3 m on the main ones; slots never block the view from the doors; frame rate on the full floor |
| 6 (built) | The Little Peasant, Let Them Eat, Rien, Après Moi, kitchens | walk test, no empty floor |
| 7 (built) | Cage, count room, surveillance, staff rooms | the count room has one way in, through the two doors |
| 8 | The Last Drop, the Royal Getaway and the cellar | same |
| 9 | The repeated guest floor, penthouses, roof | same; every floor reached by the stairs and identical; frame rate and file size with 14 floors against one; save, reopen, identical |

Stages 1 to 5 already give a place worth walking. The new games can then go to the ordinary casinos as a separate step, for newly placed buildings only.

**Risks:** the casino floor is the most detailed single room we have made, so its frame rate is tested in stage 5 before more rooms are added. Mirrors are shiny panels, not true reflections.

## Questions

1. **How much of the tower can you walk?** Decided by the user, 2026-12-29: every guest floor has the same layout, with one or two room types, and the penthouses are another type. See "Repeated floors".
2. **Should elevators start working for this?** Settled: yes, by a separate agent. The penthouse is a 14-floor climb otherwise. Recommended: yes, as its own small job, since the hospital, school, museum, town hall and police station gain too.
3. **How dark is the joke in The Last Drop?** Settled as recommended: a clean guillotine and ribbons, no blood.
4. **Do the four themes suit your next casinos?** Settled as recommended: royal, classic, deco and desert. More can be added later.
5. **Las Vegas only?** Settled by default (the user approved the plan without naming this one): listed there, and found by search for any region.
6. **Is the Queen's Theater wanted in the first version?** Settled by default (also not named by the user): yes, the black box theater's parts cover most of it.

## Sources

1. Louis XVI furniture: [Louis XVI style](https://en.wikipedia.org/wiki/Louis_XVI_style), [Louis XVI furniture](https://en.wikipedia.org/wiki/Louis_XVI_furniture)
2. Panel colors, a secondary source: [Marie Antoinette: interiors and fashion](https://www.mayfairgallery.com/blog/marie-antoinette-interiors-fashion-style-icon/)
3. Soft, chalky paint: [House tour: Petit Trianon](https://www.apartmenttherapy.com/house-tour-marie-antoinettes-p-90254)
4. Maze and mansion floors: [Gizmodo on casino design](https://gizmodo.com/how-casinos-use-design-psychology-to-get-you-to-gamble-1667182023), [Bill Friedman](https://en.wikipedia.org/wiki/Bill_Friedman)
5. Pits: [Casino pit](https://en.wikipedia.org/wiki/Casino_pit)
6. Cage, count room and mantrap: public New York license plans, such as [Montreign](https://coap.gaming.ny.gov/pdf/Redacted%20RFA%20Applications/Montreign/Redacted%20RFA%20Application/Exhibit%20VIII.C.6.a/Preferred%20Scenario/MontreignExhibitVIII-C6a_final2.pdf); access limited during a count: [Nevada card game controls](https://www.gaming.nv.gov/uploadedFiles/gamingnvgov/content/divisions/tax-license/icp/icp-CardGames-V4-final.pdf)

Slot space: an architect's older rule of thumb is about 3.3 square meters per machine ([Casino Style](https://casinostylemagazine.com/?p=1963)). No source gave a standard aisle width; 1.8 m and 3 m are our own figures.
