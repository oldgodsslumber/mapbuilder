Trades and laundry additions (bank, pressing, cellar, laundry): the agent's report, saved for merging
into FURNITURE_GUIDE.md.

## New kinds

| Family | Kind | Slots | w × d × h (m) | Notes |
|---|---|---|---|---|
| bank | `pod` | `metal` (chrome: frosted glass fin; brass: walnut fin) | 1.2–1.8 × 0.6–0.75 × 1.5–1.65 | Stone top at 1.07, lowered section at 0.86 on the right end, front straight or bowed by seed. A monitor on an arm faces the banker (+y); a tablet faces the customer (-y). |
| bank | `coin` | — | 0.45–0.6 × 0.55–0.7 × 1.05–1.2 | Tray at 0.78–0.9 |
| pressing | `form` | new slot `form`: shirt / jacket / pants | 0.56–0.7 × 0.6–0.75 × shirt 1.72–1.9, jacket 1.78–1.95, pants 1.5–1.68 | |
| pressing | `bagger` | — | 0.9–1.3 × 0.6–0.8 × 2.05–2.2 | |
| cellar | `kegbox` | — | 0.9–1.85 × 0.68–0.74 × 1.38–1.52 | Top at 0.91; 1–3 doors by width; 2–6 faucets |
| cellar | `cooler` | new slot `door`: shut / open | 2.09–2.69 × 1.8–2.4 × 2.2–2.45 | w includes a 0.29 m CO2 bay |
| laundry | `drycleaner` | — | 1.6–2.2 × 1.2–1.6 × 1.9–2.2 | |
| laundry | `cart` | `shelf: yes` adds the hanger rack | 0.6–0.95 × 0.45–0.65 × 0.85–1.0 (with rack 1.6–1.85) | Wire or canvas by seed |
| laundry | `bulkhead` | — | 1.4–7.2 × 2.2–2.5 × 1.4–1.65 | Plinth 0.2–0.3, tile or stainless by seed; chase is d − 1.6 wide |

## Styles

- bank: `bank` and `modern` gain pod and coin; `classic` gains coin.
- pressing: `cleaners` gains form and bagger.
- cellar: `bar` gains kegbox and cooler; `izakaya` and `karaoke` gain kegbox.
- laundry: `cleaners` gains drycleaner and cart; a new style `island` (bulkhead and cart, coin no).

## Notes from the agent

- **Existing rolls shift.** The new `form` and `door` slots each take a draw from F.roll, so existing
  pressing and cellar rolls come out different for the same seed. Geometry, names and ranges are
  unchanged.
- **Laundromat style bug (old).** The `laundromat` style fixes `coin: ['yes']`, so rolling a
  non-machine kind in it (folding today) always falls back to F.defaults. Use style `island` or
  `cleaners`, or pass `coin: ['no']`.
- **A shut cooler** has nothing inside; only the open one draws kegs.
- **Seed-chosen variants:** the pod's curved or straight front, the cart's wire or canvas basket, and
  the bulkhead's plinth height and tile are picked by seed, not by slot.

## FURNITURE_GUIDE.md text

### 6.19 Laundry, add

- **`drycleaner`:** an enclosed solvent machine.
  - **Front:**
    - a cabinet on a dark skid;
    - the round loading door low on the left (bezel, window, hinge block, latch with a rubber grip);
    - the control panel high on the right (screen, buttons, a red emergency stop) and the button trap
      under it;
    - a louvered vent; an accent band.
  - **Behind it, on the skid:**
    - the solvent tank, with two sight gauges on its back;
    - the still standing on the tank at the right, a flange ring around it;
    - the filter canister at the left;
    - pipes back into the cabinet.
- **`cart`:**
  - A chrome tube frame on four casters.
  - The basket: chrome wire (a grid floor, wires up the sides between the rims, a middle band), or
    canvas hung in the frame. Often laundry in it.
  - `shelf: yes` adds the rack: two uprights off the end rims, a rail, 3–5 empty wire hangers.
  - L1: the basket is one see-through block.
- **`bulkhead`:** the washer island's base.
  - A plinth 0.2–0.3 m high: tiled with stainless nosings along its long top edges, or all stainless.
  - A chase down its middle (d − 1.6 wide, 0.6–0.9) with a stainless cap.
  - Screwed access panels along the top of both long faces and on both ends.
  - `meta.surfaces` gives the two rows' decks at the plinth's height.
  - New style `island` (bulkhead, cart; coin no).

### 6.28 bank, add

- **`pod`:** the universal banker's standing pod.
  - **Body:** a stone top at 1.07 over a walnut body on a dark plinth. The customer face is straight
    or bowed. A lowered 0.86 section at the right end. The banker's cupboard doors on +y.
  - **Screens:** a monitor on an arm (its post clamped on the customer side) faces the banker. A
    tablet on a stand faces the customer.
  - **Fin:** a privacy fin with a raked front edge at the left end, in frosted glass, or walnut with
    brass.
  - **Surfaces:** the low section, and the banker's strip of the high top.
- **`coin`:** the coin-counter kiosk.
  - A cabinet on a plinth, with a kick plate.
  - A stainless tray on top (0.78–0.9), the hopper grate at its back.
  - The tower behind: its screen, a lit sign and three buttons.
  - On the front: the coin-return cup and the voucher slot (with paper).

### 6.29 Cellar and pressing room, add

- **`cellar` `kegbox`:** a direct-draw keg cooler.
  - **Box:**
    - stainless or black, on stainless leveling feet;
    - one to three doors by length, each with a bar pull and hinges, hinged at the outer ends;
    - the condenser grille, with slats, under them;
    - a stainless top at 0.91.
  - **On top:**
    - a chrome T tower on its flange;
    - 2–6 faucets (shank, body, lever, tap handles in mixed colors);
    - a drip tray with its grate under the spouts.
  - L1: the faucets become two blocks.
- **`cellar` `cooler`:** the keg walk-in.
  - **Shell:**
    - insulated panels on the room's floor (no floor panel);
    - the door opening near its left end, with a strip curtain (lapped strips on a bar).
  - **Door:**
    - solid, overlaid on three strap hinges with pins, a latch and lever, a kick plate;
    - `door: shut | open`. Open swings 90° out along -y and shows the tapped half barrels along the
      back wall, their lines running up to the evaporator or the ceiling.
  - **Inside and on it:**
    - the evaporator, with two fans, hangs under the ceiling at the back;
    - a thermometer by the door.
  - **CO2 bay:** in the 0.29 m bay on its right, two 50 lb CO2 cylinders strapped to a bracket on the
    side wall, the regulator's line running into the wall.
  - It carries its own `meta.collide`.
- **`pressing` `form`:** a finishing form, `form: shirt | jacket | pants`.
  - **Base:**
    - a steam cabinet on a kick, with a vent;
    - a control box with two buttons;
    - a treadplate pedal.
  - **Column:** chrome, up to the bag.
  - **Bag** (lofted from level ellipses), by form:
    - shirt: a torso, with a placket clamp and a tail clamp;
    - jacket: a torso with broader shoulders and a collar sleeve;
    - pants: a topper, with a waistband clamp and two leg clamps hanging on rods.
- **`pressing` `bagger`:**
  - **Frame:** two uprights on foot rails with a low rail between.
  - **Head:** across their tops, cantilevered forward, with buttons and a seal strip.
  - **Film:** the poly roll on brackets, its film running into the head.
  - **Chute:** four plates under the head. The film bag hangs from it, mostly with a bagged garment
    inside.
  - **Hanging bar:** through the chute, from a drop bracket.
  - **Sealer pedal.**

### Section 7, rows to add

| Kit | Sizes (w × d × h) |
|---|---|
| Bank | pod 1.2–1.8 × 0.6–0.75 × 1.5–1.65 (top 1.07, low 0.86); coin counter 0.45–0.6 × 0.55–0.7 × 1.05–1.2 (tray 0.78–0.9) |
| Cellar | keg box 0.9–1.85 × 0.68–0.74, top 0.91, tower to 1.38–1.52; keg walk-in 1.8–2.4 × 1.8–2.4 × 2.2–2.45, door 0.86 × 2.0 (w adds a 0.29 CO2 bay) |
| Pressing | finishing form 0.56–0.7 × 0.6–0.75 × shirt 1.72–1.9 / jacket 1.78–1.95 / pants 1.5–1.68, cabinet 0.78; bagger 0.9–1.3 × 0.6–0.8 × 2.05–2.2 |
| Laundry | dry-cleaning machine 1.6–2.2 × 1.2–1.6 × 1.9–2.2; cart 0.6–0.95 × 0.45–0.65 × 0.85–1.0 (with rack 1.6–1.85); bulkhead 1.4–7.2 × 2.2–2.5 × 1.4–1.65, plinth 0.2–0.3, chase 0.6–0.9 |

## Placement

| Kind | Roll | Placement |
|---|---|---|
| pod | `L.roll('bank','modern',{kind:['pod']})` | In the lobby, -y toward customers; 1.2 clear in front, 0.9 behind; 2–4 in a row, instead of or beside a short teller line |
| coin | | Against a lobby wall near the ATM or vestibule, front out; 0.9 clear |
| form | `{kind:['form'], form:[...]}` (style cleaners) | 1–3 freestanding in the plant near the presses; 0.9 clear |
| bagger | | Back to the wall between the pressing line and the conveyor; 1.0 clear |
| kegbox | `L.roll('cellar','bar',{kind:['kegbox']})` | Under or beside the back bar or the bar end (its top is a 0.91 surface), front toward the bartender's aisle |
| cooler | `{kind:['cooler'], door:['shut' \| 'open']}` | In the back room, sharing a wall with the back bar or tap wall; 1.1 clear in front. An open door needs ~0.95 beside its hinge side. Read the footprint with L.fp |
| drycleaner | `L.roll('laundry','cleaners',{kind:['drycleaner']})` | In the plant behind the solid partition, never at the front; 0.9 clear front and back |
| cart | Style island or cleaners | Loose in the aisles by the folding tables or washers, ~1 per 6–8 machines; `shelf:['yes']` sometimes |
| bulkhead | `L.roll('laundry','island',{kind:['bulkhead']},{w: n*washerW})` | Down the middle of the floor. Take the decks from F.build(spec).meta.surfaces and put the washers on them at `z = surface.z`, backs to the chase, facing ±y. 2.1 m aisles on both sides |
