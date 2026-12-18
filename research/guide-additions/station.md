### 6.36 Service stations

As built (js/furnish-stations.js, id `station`); new family 2 from INTERIORS_GUIDE.md section 6. A
floor-standing service unit, modular by the kit on its top. Its back faces the wall at +y and its
user stands at -y. Loads after js/furnish-equipment.js (F.kitTools).

- **Slots:**
  - kind: server, condiment, coffee, water, host, pos;
  - finish: wood, laminate, stainless, black;
  - top: laminate, stone, stainless, wood;
  - hutch: none, shelf.

  Dims w, d, h per kind (section 7). h is the top's height; for the host stand, its high front edge;
  for the POS, its overall height.
- **Rules:**
  - A POS is black or white plastic (finish black or laminate) and has no top (laminate as a
    placeholder).
  - A host stand is wood, laminate or black, with a wood, laminate or stone top.
  - A stainless station has a stainless or stone top.
  - Only the four cabinet kinds carry a hutch.
- **Styles:** diner, cafe, pub, sportsbar, restaurant, famires, konbini, cstore, shokudo, ramen,
  hotel. Wood is oak, walnut (hotel, restaurant) or hinoki (shokudo, ramen).
- **Cabinet** (server, condiment, coffee, water):
  - a recessed vinyl toe kick (stainless: round legs on bullet feet, the carcass 0.15 m up);
  - side, back and floor panels; dividers between bays;
  - overlay doors with chrome bar pulls;
  - a top overhanging the doors by 25 mm.
  - Bays by kind:
    - server: an open bay (a shelf with a gray bus tub on it, another tub with plates on the floor)
      plus one or two doors;
    - condiment: doors plus a trash bay (a door with a black push flap on a hinge rod);
    - coffee and water: doors every ~0.9 m.
- **Hutch:** a back panel on the wall (`wall`), two sides, and a shelf 5 cm over the tallest kit.
  On it: upturned glasses (server), lids (condiment), cup stacks (coffee) or upturned cups (water).
- **Kit:**
  - **server:**
    - a POS terminal at the back right;
    - a plastic glass rack at the back left (a grid, two rows of upturned glasses);
    - a cutlery bin in front (3–4 wells of forks, knives, spoons) and a napkin stack;
    - a bare landing between them when there is 0.2 m or more (meta.surfaces).
  - **condiment:**
    - a stainless trash grommet with a black flap over the trash bay;
    - at the back: a lid tray (2–3 stacks), a sleeve holder, stir sticks in a cup;
    - at the front: two thermal carafes (black pour lids, spouts, handles) and a sweetener caddy
      (pink, blue, yellow and white packets).
  - **coffee:**
    - 2 brewers (3 from 1.6 m), each a body with a head, brew funnel and panel over an airpot (base
      ring, pump head, plunger, spout);
    - cups in three sizes on a steel plate; a lid tray;
    - a creamer dispenser with two taps over a drip tray;
    - a sweetener caddy and stirs;
    - from 2.0 m, a hot case (glass on corner posts, a lit canopy, rolls on the deck).
  - **water:**
    - a beverage dispenser (stand, drip tray, clear jar with water, lid, tap and red lever);
    - a hot-water pot (stainless or white: lid, pump button, spout, panel);
    - a steel cup rack of upturned tumblers in two rows;
    - a stack of cups.
  - **host:**
    - a plinth, trapezoid sides, a raised-panel front;
    - an open back (the host's side) with a floor and a shelf holding menus in slots, plus a stack
      lying on the floor;
    - a slanted top (drop up to 0.12 m) with a pencil ledge at its low edge, and a tablet and a
      reservation book on the slope.
  - **pos:**
    - a weighted base, a neck up to a hinge;
    - a tilted 15 in touchscreen (an order screen: top bar, ticket column, 3×3 keys);
    - a card reader on its side.
    - `meta.mount: 'counter'`; stands at z 0.
- **L1:**
  - cabinet panels as plain boxes;
  - each kit item one block or cylinder;
  - contents of open boxes (glasses, cutlery, dividers, plates, packets) dropped;
  - the POS keeps its screen face.
- **Meta:**
  - mount: floor (pos: counter);
  - clearance: front 0.9 (server, water), front 1.2 (condiment, coffee); host 1.2 front + 0.75
    back; pos 0.45;
  - collideSplit at the top + 2 cm;
  - surfaces only over bare top (the server's landing);
  - `top` is the highest point (hutch or tallest kit).
- **Budget** per kind (L0 / L1):

  | Kind | L0 | L1 |
  |---|---|---|
  | server | 8,000 | 800 |
  | condiment | 14,000 | 1,000 |
  | coffee | 18,000 | 1,800 |
  | water | 8,000 | 800 |
  | host | 3,000 | 400 |
  | pos | 600 | 100 |

Section 7 row:
| Service stations (w × d × h) | server 0.90–1.50 × 0.55–0.65 × top 0.90–0.95; condiment 0.90–1.20 × 0.55–0.65 × 0.84–0.91; self-serve coffee 1.20–2.40 × 0.60–0.76 × 0.86–0.91; water/tea 0.60–1.00 × 0.50–0.60 × 0.80–0.90; host stand 0.50–0.70 × 0.40–0.50 × 1.10–1.20 (front edge); POS terminal 0.36–0.42 × 0.26–0.34 × 0.36–0.45 |

Placement for room recipes:
- **server:** back to a side or back wall of the dining room within ~3 m of the kitchen door, off the
  main aisle and out of the guests' path from the door. 0.9 m clear in front.
- **condiment:** cafe, back to a wall 1.2–1.5 m past the register, off the queue line. 1.2 m clear in
  front. Trash bay toward the exit.
- **coffee:** US c-store, front and center in view of the door, back to a wall or end cap, outside
  the 2.4–3.7 m entry zone. Konbini: beside the register counter. 1.2 m clear in front.
- **water:** shokudo, ramen or famires, back to a wall near the seating or the counter end, where
  diners pass it on the way to their seats. Ramen: by the ticket machine. 0.9 m clear in front.
- **host:** freestanding 1.5–2.5 m inside the entrance, facing the door. 1.2 m clear in front, 0.75 m
  behind.
- **pos:** on a top via meta.surfaces, never on the floor. Needs ~0.4 m of clear top and 0.45 m of
  reach in front.
  - Bar: at the service-well end of the bar, or on the back-bar counter.
  - Cafe: beside the espresso machine.
  - Diner: at the end of the counter, by the register.
- Recipes should force `kind`.
- Agent's note: shokudo `server` carries a POS; maybe drop `server` from the shokudo style.
