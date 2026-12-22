# Venue fixtures plan: banks, bars, antique shops, bookshops

Written 2026-12-21 from three read-only audits (renders in `tests/out/room-bank*.png`,
`room-bar-*.png`, `room-antiques*.png`). The rules come from INTERIORS_GUIDE §1.7d–h:
one fixture model per venue with varied contents, same kind in different places,
measure what was rolled, big-room palettes, and groupings as sets.

**Status: approved 2026-12-21, building.** Decisions are in §5.

---

## 0. Shared groundwork (do first; all three venues use it)

The audits found the same four faults in every venue. Fixing them once in shared code
fixes them everywhere, not just in these three.

| # | Fault the audits found | Shared fix |
|---|---|---|
| G1 | Every `L.roll` call rolls its own wood, stone and metal, so the bank teller line doesn't match its desks, and the bar doesn't match its back bar. | **Venue palette:** roll `{wood, stone, metal, fabric}` once per room at the top of the recipe and pass it to every fixture roll in that room. Fixtures keep their own fallbacks. |
| G2 | `one(...)` re-rolls each copy, so the same room gets 2 brochure stands, 3 stools, 4 wall cases and 3 club chairs, all different models. | **`same(role)`:** roll a fixture once per role per room and reuse it. Audit every `one()` call in these recipes and switch the fixtures. Loose decor like plants and frames can stay `one`. |
| G3 | When one spec is reused, its contents repeat too: identical bottle rows, identical teller desks, identical leaflets. | **Per-instance stock override:** generalize the big-box `bay()` pattern, passing `colors.stock = hash(roomSeed, i)` on each placement. Families that need it: backbar, liquor `keep`, drinks cooler, beer crates, wallkit shelves, tap handles (split `colors.handles` from the fixture), fixture/brochure, teller station items, office desk gear, check-desk slips, display (antiques), and shelving (antiques). |
| G4 | The layout is fixed by the door and the "best score", so every seed gives the same plan. | **Roll the layout scheme from the seed** among the schemes that fit, as restaurants already do (interiors.js ~7287). The best score is only a tie-break. |

Also shared:
- **Sets** in `furnish-sets.js`:
  - banker office (desk, task chair, 2 guest chairs, glass walls);
  - lounge group (sofa, 2 armchairs, table);
  - booth dining set;
  - bar millwork (bar plus back bar: species, front, top);
  - restroom pair (one toilet, sink and grab-bar model for both rooms);
  - antiques vignettes (dining, parlor, bedroom, desk).
- **Per-kind wall, accent and ceiling palettes.** No near-black full walls in a dark-floored room. Each kind gets a lighter or wainscot option.
- **A personality probe**, `tests/venue-variety.mjs`, that rolls 40 seeds per kind and reports:
  - distinct layouts;
  - distinct fixture models per role (must be 1);
  - distinct stock hashes per role (must be > 1);
  - floor coverage.

  This turns 1.7d/1.7e/1.7f into a test that fails instead of a rule I have to remember.

---

## 1. Banks

**What's wrong:**
- Modern banks get both a teller line and 2–4 universal-banker pods.
- The line, pods, check desk and stanchions roll separate stone and wood.
- There are two brochure-stand models per bank.
- Every teller station and banker desk has the same gear on it.
- The floor plan never changes. Same-size banks differ only in floor and rope color.
- Japan gets US brass grilles and velvet ropes.
- Accent walls are near-black.
- The office set is coded by hand three times.

**Recipe changes:**
1. **Teller style rolled once per bank:**
   - classic teller line;
   - modern teller line;
   - pods only (a "universal banker" branch);
   - enclosed bullet-resistant line (urban).

   Never two kinds in one bank. Every teller style gets one ADA section at 0.86 m.
2. **One palette per bank** (G1), shared by the line, pods, check desk and stanchions.
3. **Layout variants:**
   - tellers on the back wall or a side wall;
   - offices down the door side, the far side or across the back;
   - check desk as an island or a wall ledge;
   - queue as a serpentine or a single line;
   - ATM vestibule on or off.
4. **Japan branch:**
   - two-tier counter (low seated windows);
   - a ticket dispenser plus a "now serving" display;
   - rows of waiting benches;
   - no ropes and no brass.
5. **Accent:** a brand color band, or a wainscot. Drop the full near-black walls.
6. **Sets:** banker office and lounge group, from `furnish-sets.js`.

**New objects and variants:**
- `bank` teller line, 3 new styles:
  - an open counter with sneeze-guard posts;
  - an enclosed bullet-resistant line with pass-through drawers;
  - a JP two-tier counter.
- `bank` signature pieces:
  - a lit "next teller" sign;
  - a rate board or digital sign;
  - a velvet serpentine with an entrance post;
  - a safe-deposit viewing booth;
  - a cash recycler under each station.
- `bank` JP: a ticket dispenser, a "now serving" display and waiting benches.
- Stock seeds (G3):
  - brochure leaflets;
  - teller-station items (nameplate, receipt printer, "closed" sign);
  - desk gear (papers, photo frame, nameplate);
  - check-desk slips.

---

## 2. Bars

**What's wrong:**
- The bar always goes on the wall away from the door.
- The scheme isn't rolled.
- The far wall is always 3 pub booths, in every kind.
- Pub and tavern are seed-identical twins.
- Every kind except lounge uses the same tavern decor: neon mid-wall, a longhorn or deer head, and frames.
- Every US bar has dome pendants over near-black walls.
- There are three stool models in one bar, and drink-rail segments that differ from each other.
- Lounges use dive stools.
- Woods don't match across the millwork.
- The two restrooms get different toilets.
- Reused back bars repeat their bottles exactly.
- Taprooms are a dive with taps.
- Pool tables never fit.
- Pub floors are sparse.

**Recipe changes:**
1. **Roll the scheme from the seed (G4).** The bar can go on the door side, the far side or across the back. The far wall becomes a per-kind weighted pick:
   - booths;
   - banquette;
   - games corner;
   - high-top rail;
   - raised platform.
2. **One stool per venue**, rolled at the top of `RECIPES.bar` and used by the bar, the rail and the high-tops. Fix per kind:

   | Kind | Stool |
   |---|---|
   | dive | vinyl/chrome |
   | pub | wood ladder-back |
   | lounge | low-back upholstered |
   | taproom | steel |
   | sports | swivel |

   Hinoki stays in Japan.
3. **Drink rail rolled once**, then fitted by width, as `rackRun` does.
4. **Bar millwork set:** the bar, back bar, booths and tables share one species. Fix the booth table's null style.
5. **Kinds split apart:**
   - pub gets its own walls, decor and seed salt, separate from tavern;
   - each kind gets its own decor list, ceiling and lighting:

   | Kind | Ceiling and lighting |
   |---|---|
   | pub | tin ceiling plus globe pendants |
   | dive | drop tile plus beer signs |
   | lounge | low warm cove light plus a lit back bar |
   | taproom | exposed ceiling plus Edison strings |
   | sports | TVs plus bright cans |
6. **Floors filled** (the "rooms full" rule): pubs get more tables or a snug. The pool table fits as a 7 ft table, or the booth row drops out when the games corner is chosen.
7. **Stock per back bar instance (G3).**

**New objects and variants:**
- Bar plans:
  - a horseshoe/U bar;
  - a corner bar.
- Bar fronts:
  - beadboard;
  - brick;
  - reclaimed wood;
  - quilted steel;
  - a brass foot rail option.
- Back-bar kinds:
  - a gantry or overhead glass rack;
  - an arched mirrored "saloon";
  - open steel shelving;
  - a lit onyx back bar (lounge);
  - a **tap wall** with a glazed cold room or brewhouse window (taproom).
- Signature pieces, one per kind:

  | Kind | Signature piece |
  |---|---|
  | dive | a photo or dollar-bill wall, a chalkboard |
  | pub | a snug partition screen, a dartboard cabinet |
  | tavern | a stone hearth or fireplace |
  | lounge | a piano |
  | taproom | a chalk beer list |
  | sports | a pennant and jersey wall |
- `walldecor`:
  - beer mirrors;
  - license plates;
  - more `head` subjects;
  - more `neon` subjects.
- Wall and ceiling treatments:
  - wainscot plus paint;
  - exposed brick;
  - tin ceiling;
  - a ceiling-color option.
- Stock seeds (G3): backbar, liquor keep, drinks cooler, beer crates, wallkit shelves, tap handles.

---

## 3. Antique shops

**What's wrong:**
- It reads as a sparse café or hotel lounge:
  - floor coverage is 22–37%;
  - 6×10 rooms are empty;
  - the floor is a 0.9 m grid of 3 repeating specs: a club chair, a tablecloth table and a floor case.
- The four wall cases come out as four different sizes and woods.
- The display style `antiques` has no goods of its own, so it rolls video games.
- Every shelf holds books.
- There's a gift table at the door and sundries in the back room.
- Walls are generic white, and the lighting is office troffers.
- The exterior's green/oxblood/old-gold walls and gallery wall never make it inside.

**Recipe changes:**
1. **Crowded, not gridded.** Lay out aisles and vignettes:
   - a loop aisle;
   - packed edges;
   - 6–10 distinct pieces drawn from a pool;
   - a small-room loop so a 6×10 shop is still full.
2. **Vignette sets** (dining, parlor, bedroom, desk) with stock on top. Each set is dressed in one style and one period.
3. **One wall case model** (G2) with varied contents (G3).
4. **Counter:** wood with a glass front. Show jewelry and small silver in the counter case.
5. **Inside = outside:** use the exterior's palette for the walls. The gallery wall becomes the frame and mirror cluster.
6. **Light:** downlights and pendants, plus lit table lamps among the stock. No troffers.
7. **One signature piece per shop:**
   - a tall-case clock;
   - a carved bar back;
   - a carousel horse;
   - a suit of armor;
   - a chandelier cluster;
   - nautical: an anchor, a carved ship model, a ship's wheel or a figurehead.

   Beyond the signature piece, the stock is wide and odd: paintings, nautical salvage, carved ships, taxidermy, signs, and old tools. Antique shops are the one venue where weird is right.
8. **Back room:** a repair bench, plus furniture wrapped in blankets and stacked chairs. No sundries.
9. **Variant: antique mall** (larger rooms only). Pegboard and lattice dealer booths, each with its own stock seed and a booth number.

**New objects and variants:**
- `display` goods `antiques`: china, silver, glass, small curios.
- `shelving` goods `curios`: crowded mixed old things, not books.
- New case-goods family, each with a stock slot on top:
  - dresser with mirror;
  - hutch with crockery;
  - washstand;
  - trunk;
  - tall-case clock;
  - wardrobe;
  - rolltop desk.
- Wall kit:
  - a clock cluster;
  - a gilt-mirror cluster;
  - a plate rail;
  - a quilt rack;
  - a hanging-chandelier group.
- A dealer-booth partition (pegboard or lattice, with a number card).
- Stock seeds (G3): display, shelving, case-goods tops.

## 3b. Bookshops (planned 2026-12-22, not built)

**Where they come from:** trade `books` → use 35 → shop kind `books`. They appear in nec-village-row (books:1), cne-village-shop, cne-brick-block, cne-main-street-row and nyt-cast-iron-store, so they're part of the colonial and Coastal NE look. Japan rolls trade 35 too (`JP_TRADE.books`); like the banks, that stays on hold.

**What the exterior promises:** an oxblood, bottle-green or black front with cream or old-gold lettering, and a sign reading BOOKS, BOOKSHOP or USED BOOKS. That's two shops: a new-books shop and a used or antiquarian one.

**Audit (render `tests/out/room-shop-books-vintage.png`, 8×12, seeds 1–3):**
- The floor is the generic gondola grid: `bookstore` islands with colored plastic header toppers (blue, green, red) and `bookstore` island end caps. It reads as a chain store, not a village bookshop.
- Wall shelving is the 2 m `bookstore` run at one height. Nothing reaches the ceiling, and there's no ladder.
- Every book is a spine. No face-outs, no stacks, no tables of new releases.
- One club chair is the only furniture. No reading nook, no kids' corner, no section signs.
- The counter is the generic shop counter, sometimes with a red laminate top.
- Office troffers and gray or white walls. The exterior's oxblood, green and gold never come inside (the same gap antiques had).
- The back room is stocked like a drugstore: sundries and bottles on wire racks, not boxes of books.
- Positive: the 1.0 m aisles, the 0.4 m deep shelving and the bookcase role are all right, and the books goods on the shelves look good.

**Layouts (each shop rolls one, once):**
- **Aisles:** wood gondolas down the depth, tables at the front (today's grid, fixed up).
- **Alcoves:** tall bookcases out from the side walls every 2–2.5 m, making bays, with a table or chair in each bay and an open middle. This is the classic used bookshop.
- **Open floor:** full walls of books around the room, the middle all tables, low cases and stands. This is a new-books shop.
- **Warren** (used only): runs of different lengths at odd breaks, dead ends, piles at the ends.
- **Front and back:** tables and stands in the front half, a block of stacks in the back half.

Baseline in venue-variety (`shop:books`): multi-model 1, layouts 0.17–0.22, cover 0.19. Target: models 0, layouts ≥ 0.5, cover ≥ 0.25.

**Optional pieces (a few a shop, rolled from this list, not all of them):**
- a display stand: a pyramid table, a spinner or an easel of face-outs;
- a sale rack or bargain cart (inside by the door, or outside if the frontage allows);
- a plush chair or two in some layouts (in a bay, by a window, or as the reading nook);
- a **board-game and TTRPG section** in some shops: game shelving of boxes (square boxes on edge and stacked) and rulebooks face-out, sometimes a demo table with two chairs;
- a kids' corner, a rolling ladder, a rare-book case by the counter.

**Recipe changes:**
1. **Two sub-kinds, rolled once a shop** (per the venue-kinds rule):
   - **New books:** low wood tables of new releases at the front, face-out bays, wood gondolas without plastic headers, section signs.
   - **Used and antiquarian:** floor-to-ceiling wall cases, a rolling library ladder, tight 0.9 m aisles, piles on the floor at the ends of runs, a glass case of rare books by the counter, a bargain cart out front.
   - Odds: the colonial and Coastal NE packs lean used (about 60/40); NYC cast-iron leans new.
2. **One shelving model a shop** (G2): wood, solid back, no topper. Contents vary per bay through stock seeds (G3).
3. **Full-height walls:** bookcases at room height less a cornice, so a 3.3 m room gets about 2.9 m of books. Where a run passes 2.4 m, add a rolling ladder on a rail (used shops always, new shops 30%).
4. **Tables at the front:** 1–3 low tables of face-up books and stacks with a shelf talker card. They sit between the door and the first gondola, the way the antique sets do.
5. **A reading nook:** a club chair, a floor lamp and a side table on a rug, as a set (`antiqueSet` parlor pattern). One per shop; two in rooms over 120 m².
6. **Kids' corner** (new books, rooms over 80 m²): a low bookcase, a small rug, beanbags or a low bench.
7. **Inside = outside:** the walls take the shopfront palette (oxblood, bottle green, cream). Wood floor or carpet. Pendants and downlights; no troffers.
8. **Counter:** wood with a glass case front (used: rare books; new: bookmarks and cards), a bell, a stack of bags.
9. **Back room:** steel shelving of cartons of books, a sorting table with stacks, and a book cart. No sundries.

**New objects and variants:**
- `shelving` style `bookshop`: wood, no header, full height (a `height` option), `goods: ['books']` with a face-out mix (one bay in four turns its middle shelf face-out).
- `shelving` goods `books` variants: `faceout` and `used` (mixed spine heights, stacks laid flat on top of the rows).
- `display` kind `booktable`: a low wood table with stacks and face-up books, plus a talker card; stock seed per copy.
- `rolling ladder`: a ladder on a top rail (kitTools rods, hooks over the rail). Wall item; placed against a run.
- `book cart`: two- or three-shelf wood or steel cart (back room and by the counter).
- `bargain cart`: an outdoor cart with a sloped tray of spines, placed on the sidewalk if the frontage allows, so inside = outside.
- `floor piles`: stacks of 6–15 books, as L0-only stock near run ends (used shops only).
- `section sign`: a small hanging or shelf-top board with a title band (no text; colored band).
- `shipping cartons` goods for steel shelving (`goods: ['cartons']`), if the existing `packaged` goods can't be steered to plain brown boxes.
- `shelving` goods `games`: board-game boxes (square, on edge and stacked flat), TTRPG rulebooks face-out, dice tins. Used for the games section.
- A display stand: `display` kind `bookstand` (pyramid of face-up books or a spinner).
- Reused, no new model: `lounge` club, a homegoods rug, end table and floor lamp, `display` jewelry case for rare books.

**Measure:** venue-variety gates `shop:books` after the build: models 0 (one shelving and one table model), same-contents ≤ 0.1, layouts ≥ 0.3, cover ≥ 0.25.

---

## Progress

- **2026-12-21: groundwork G1–G3 and banks.**
  - `L.paint` (room palette), `varied()` and `stocked()` (per-copy stock) are in js/interiors.js.
  - `tests/venue-variety.mjs` measures every venue in this plan and gates the ones that are done.
  - **Banks** (gated) went from baseline to now:

    | Measure | Baseline | Now |
    |---|---|---|
    | Rooms with two models of one fixture | 75% | 0 |
    | Copies with the same contents | 92% | 0 |
    | Woods per room | 2.8 | 1 |
    | Layouts per 8 seeds | 2.7 | 4.3 |

  - What changed in banks:
    - one teller style per branch (line or pods, pods more often with a drive-up ATM);
    - the low 0.86 m window on every line of two or more stations;
    - a cash recycler in each pod;
    - a waiting group before the pods;
    - check desk as an island or a front-wall ledge;
    - open-plan branches;
    - vault on either side when the door is central;
    - per-desk and per-station things;
    - lighter accent colors.
  - Still to do for banks: the new signature pieces (lit "next teller" sign, rate board, safe-deposit booth), the enclosed and sneeze-guard line styles, and the banker office and lounge group as sets in `furnish-sets.js`.

- **2026-12-21: bars, steps (a) and (b).**
  - One palette per bar: the kind's woods (`woods` in `I.VENUES.bar`), one stone for bar and back bar.
  - One stool per bar (`stoolFix` per kind; no hinoki outside Japan) at the bar, the rail and the high tables.
  - One rail per room (`L.rail`), cut to each length.
  - One lounge suite: club chair, low table, sofas in its cover.
  - Back bars and island pairs stocked per copy.
  - Far wall rolled per room (`wallOdds`: booths or a drink rail, `I.barWall`).
  - Bar side rolled when the door is central.
  - The near-best scheme pick salted by kind, so pub and tavern differ.
  - Pubs limited to side, back and L layouts (an island bar cost them their dining floor).
  - Pub walls of its own.
  - Light per kind in the plain looks (`BAR_LIGHT`):

    | Kind | Light |
    |---|---|
    | pub | schoolhouse globes |
    | dive | cages |
    | tavern | tin pendants with an iron chandelier |
    | taproom | string lights |
    | sports | cans |

  - Decor per kind (`KIND_DECOR`; neon only in dives, taprooms and sports bars).
  - All bar kinds are gated in venue-variety.
  - Still to do: step (c), the new bar objects.

- **2026-12-21: antique shops, steps (a) and (b).**
  - New file `js/furnish-antiques.js`:
    - `casegoods`: dresser with mirror, hutch with plates, washstand with bowl and pitcher, trunk, tall-case clock, wardrobe, rolltop; each top dressed from its own stock seed.
    - `curio`: anchor, carved ship model, figurehead (wall), suit of armor, carousel horse.
  - `display` goods `antiques` (china, silver, cut glass, figures, teapots) and `shelving` goods `curios` (jugs, boxes, plates on edge, candlesticks, bottles, books lying flat); display reads `colors.stock`.
  - `shelfRun` now stocks each run on its own (every shop's wall shelves, not just antiques).
  - The floor: no grid. Rows of furniture back to back, 0.9 m aisles, a cross aisle in a long row, each kind rolled once a shop (`L.antique`) and stocked per copy; deep pieces (a table, a club chair, a rolltop) across both halves of a row.
  - One signature piece by the door: a tall clock, a carousel horse, a suit of armor, an anchor or a ship model; sometimes a figurehead on the wall.
  - Walls: one wall case model, a hutch, a wardrobe, a tall clock, a dresser, curio shelves; decor adds ship's wheels and mounted heads to the frames and clocks.
  - A 1.5 m wood counter with a stone top; a low jewelry case of small silver in the floor pool.
  - Walls in the shopfront palette (sage, brick, old gold, cream, slate blue) unless the look sets its own; pendants and an arms chandelier, no troffers.
  - Back room: a repair bench and pieces waiting their turn, no bottles.
  - Gated in venue-variety: models 0, same contents 0, woods 3.3 (mixed by nature; limit 5), layouts 0.63.
  - ~~Still to do: the wall kit (clock and mirror clusters, plate rail, quilt rack), wrapped furniture in the back room, the vignette sets with rugs.~~ Done 2026-12-22, see below.
- **2026-12-22: antique shops, the leftovers.**
  - `antwall` family (wall): clock clusters, gilt-mirror clusters, and a plate rail with plates on edge. Each shop's walls take them in turn alongside the frames; a figurehead 40% of the time.
  - `casegoods` kinds `quiltrack` (ladder ends with quilts over the rails) and `wrapped` (furniture in moving blankets with straps), the latter for the back room only.
  - Vignette sets on rugs in the floor pool: dining (a table with a chair at each end) and parlor (two club chairs flanking an end table, seated).
  - Back room: a wrapped piece on the back wall run where it fits (7 of 9 probe rooms), the repair bench and a trunk down the far side. (The old check read `L.room.venue`, which is never set, so the antiques back room had been plain stock until now.)
  - venue-variety `shop:antiques`: models 0, same contents 0, woods 3.8, layouts 0.49, cover 0.16.
  - Still to do: (c) the antique mall, on hold.

- **2026-12-22: bookshops, built.**
  - Each shop rolls new or used (colonial and vintage looks lean used) and one of five layouts: aisles, frontback, alcoves, open, warren.
  - One shelving model a shop (`shelving` style `bookshop`: wood, no plastic headers), each copy its own stock. Wall cases go to 2.9 m in used shops and alcove shops.
  - New: `shelving` goods `games` (board-game boxes on edge and stacked, rulebook runs) and `apparel` style `books` (a new-releases table: stacks and face-up copies on stands).
  - A reading nook in every shop: a club chair, an end table and a floor lamp on a rug, against a side wall.
  - Optional pieces, rolled per shop: a display stand, a sale rack, one or two plush chairs, and a games section (wall shelves, sometimes a table with two chairs). Out of 120 rooms: stands 69, sale racks 57, games 42, armchairs 24.
  - Shopfront palette inside (oxblood, bottle green, cream, old gold), pendants and a chandelier, a wood counter, a back room of boxes with no bottles. The filler shelf of candy and sundries is gone.
  - Wall shelves now retry shorter (`step`), so a staff door at a wall's end no longer leaves the whole wall bare.
  - venue-variety `shop:books`: models 1 → 0, layouts 0.17 → 0.58, cover 0.16. Gated.
  - More packs (doc migration 117 → 118): books added to the suburban strips (all four suburban packs), Chicago's shop rows, River North and its loft stores, Teton Village, Portland's mixed-use row, LA's Broadway, SF Chinatown, San Diego, Honolulu. 35 of 52 packs now roll bookshops. Left out on purpose: Las Vegas, dc-federal, the rural packs, and Japan (until its own bookshop interior).
  - Still to do: the rolling ladder, the bargain cart outside, floor piles, a kids' corner, Japan's bookshops.

## 4. Build order

Each step is one commit with narrow tests. One full suite per batch.

1. **G1–G4 plus `tests/venue-variety.mjs`.** Run it on the current code to get baseline numbers.
2. **Banks.** This is the smallest new-object list and fixes your teller complaint first.
3. **Bars:**
   - (a) recipe fixes and the stool, rail and millwork sets;
   - (b) kinds split, with palettes and decor;
   - (c) new bar plans, back bars and signature pieces.
4. **Antiques:**
   - (a) display/shelving goods and recipe crowding;
   - (b) case-goods family and vignettes;
   - (c) the antique mall variant.
5. **Docs:** INTERIORS_GUIDE gets per-venue notes, and FURNITURE_GUIDE gets the new families and goods.

Every step includes:
- a headed check with 4 views per kind, seeded before and after;
- `interiors-check`;
- `furniture-check` for any touched family;
- `venue-variety` showing the numbers moving.

## 5. Decisions (2026-12-21)

- **Bank teller mix: yes, pods-only branches exist.** They're most likely when the exterior has an ATM out front. Every bank rolls one teller style; it never mixes two.
- **Japan banks: wait.** Leave the recipe as it is for Japan.
- **Antique mall: wait.** Build single-dealer shops only.
- **Tavern (my call): keep it as a separate kind.** It gets the hearth, beams, darker wood and plank floor. Pub gets the tin ceiling, the gantry and the snug. They stop sharing a seed stream.
- **Antique stock: go wide and weird.** Paintings, anchors, carved ships, figureheads, taxidermy, signs and old tools. Add these to the case-goods and wall-kit lists.

## 6. Every venue: layouts and unique pieces (2026-12-22)

**The rule (user, 2026-12-22):** nearly every venue lays itself out its own way: shops, homes, karaoke, salons, realtors, everything, with rare exceptions (restrooms, code-driven rooms). Each venue also gets a few unique pieces from a short list, rolled per place; a few, not endless. The bookshop list in §3b is the model: a display stand, a sale rack, a plush chair or two in some layouts, a special section (board games and TTRPGs).

**Baseline:** `node tests/venue-variety.mjs --every` (N=6; layouts 0.17 = all six seeds laid out the same).

| Layouts | Venues |
|---|---|
| **0.17, every copy the same** | diner; restaurant: family, steakhouse, bistro, shokudo, sushi, italian, buffet, plate-lunch, soba, yakiniku, ramen, gyudon, kaiten; bigbox electronics; civic chapel, classroom; theatre lobby; pachinko; office open, realtor, tax; shop liquor, sakaya, fishmonger, gallery |
| **0.2–0.33, a couple of variants** | books (0.22); seafood; boutique, outfitter; supermarket, home center; beer hall, counter bar, tavern, dive; bbq, mexican, pizzeria, fast food; coffee, kissaten; cards, marine, mattress, grocer; konbini, cleaners, laundromat; **home**; hotel lobby, banquet, casino; barber; office jp |
| **≥ 0.4, varied** | bank, pub, lounge, taproom, sports, snack bar; antiques; espresso, bakery, chain, tearoom, donuts, icecream; izakaya; discount, club; warehouse; hair, nails; countershop; variety, general, pharmacy, gifts, phones, grocery; takeout |

**Correction (2026-12-22, later):** the table above overstates sameness. The layout signature counted only pieces of 1.2 m² and up, so booths, tables and four-tops never counted and a restaurant's seating was invisible. At 0.5 m² (the threshold now) the old restaurants already measured 0.33–0.79. The re-run at 0.5 m² (partial: it timed out before most shops) puts these lowest: civic chapel, cleaners, realtor, tax 0.17; theatre lobby 0.29; electronics, supermarket, warehouse, countershop, banquet, konbini 0.33; office jp, open 0.38; classroom, diner, barber 0.42. Those lead the order now.

**Restaurants: done (2026-12-22).**
- Layouts per kind: `layouts` in `I.VENUES.restaurant` (2–6 per kind), one rolled per place. A rolled layout is kept only when it seats the room within 10% of the kind's own; otherwise the kind's first layout is used (a sushi counter with no tables is for a small room).
- Floor fields: `stagger` (alternate rows offset half a table), `angled` (four-tops at 45°).
- One model per role (`L.rolled`): kitchen gear, stations, display cases and counters are rolled once a place and sized per run, each copy with its own stock. Also one per place: the banquette uses the floor's table and chair, one bud vase or tent card, one candle, one wine rack model, one register, one waiting bench (`bench`, shared with halls and gaming).
- The layout scorer rejects a layout missing its kind's must-haves (a small buffet's drink station).
- Picnic-table benches are role `table bench`.
- Gated in venue-variety: models ≤ 0.1, contents ≤ 0.1, layouts ≥ 0.45.
- Extras per kind (`EXTRA` in the recipe), rolled once a place from the room's seed and placed when a wall has room:
  - dessert case: family, steakhouse, Italian, bistro, buffet
  - capsule toys: family, pizzeria, Mexican, fast food, kaiten, shokudo
  - claw machine: US family, pizzeria, fast food, buffet
  - arcade cabinet: pizzeria (it was always there before)
  - glass-door sake fridge: sushi, yakiniku, ramen, soba

  Over 40 rooms each: dessert cases 8–16, sake fridges 5–14, capsule toys 2–15.
- **Left:** woods are still mixed (2–3 species a room: table, booth, counter).

**Offices: done (2026-12-22).**
- A realtor's or tax preparer's office is laid out by priority (INTERIORS_GUIDE.md 1.7i, `I.TIERS`):
  - **Wishes:** a private office, a closing room and a second office are rolled by odds, and a waiting area (a sofa set down to chairs).
  - **Fitting:** a room must leave at least one more open desk than there are rooms, and rooms take 35% of the floor at most. Otherwise the waiting area shrinks first, then the last room goes.
  - **Open desks:** rows, walls, stations (half walls or glass between desks) or a bullpen with a meeting table.
- New family `realty` (js/furnish-decor.js): the realtor's area map, home pictures and window listings.
- `fill.art` hangs a trade's own pictures before the general decor; `fill.window` hangs things inside the front glass.
- tests/priority.mjs checks the tiers.
- Each desk has its own stock (the user's things); the filing cabinets are one model, each stocked.
- The waiting chairs, when there is no sofa, are the client chair's model.
- Extras: a brochure stand (realtor 60%, tax 20%) and a coffee station (45%).
- Gated: layouts ≥ 0.3. The metric can't see the stations' screens (under 0.5 m²), so rows and stations count as one layout; realtor and tax measure 0.31, open 0.41, Japan 0.31.
- venue-variety's stocked-goods pattern no longer matches "desk chair".
- An office's back room racks hold boxes only (they had a shop's bottled goods).

**The other numbers:** mixed models (two fixture models for one role in a room) in almost every venue not yet fixed: filler shelves, gondolas, produce stands, tables, chairs. Same contents (every copy stocked alike) is 1 in konbini, cleaners, every office, boutique, outfitter, liquor, sakaya, discount and warehouse club.

**Karaoke** isn't a venue yet (the nearest is the snack bar). It should become one: private rooms off a corridor, or an open stage room.

**How:**
1. **One layout roll per recipe, shared by its venue kinds**, like the bar's `schemes`: 3–5 named arrangements per recipe, each venue kind weighting them. A recipe fix lifts all its kinds at once. The restaurant recipe alone covers 13 of the all-identical venues.
2. **Unique pieces per venue:** a short `extras` list on each `I.VENUES` entry (2–6 items, each with odds), rolled once a place.
3. **G2/G3 everywhere:** one model per role, contents stocked per copy.
4. **Gate each venue in venue-variety as it's fixed:** models 0, contents ≤ 0.1, layouts ≥ 0.4.

**Order:** bookshop (§3b) first, then the all-identical row by recipe: restaurant, office (realtor, tax, open), shop (liquor/sakaya, fishmonger, gallery), diner, civic, hall, gaming. Then the 0.2–0.33 row, with homes and karaoke early in it.

## Bigger restrooms (asked for by the user, 2026-12-22; not started)

The small single-user rooms stay as they are for small places (the user: "that size is fine").
Busy places get a men's and a women's room with several places in each:

- **Where:** big boxes, theaters, banquet halls, casinos, and the largest bars and restaurants, by
  floor area and by the trade. Never small shops, cafes or small places in Japan.
- **Women's:** two to four stalls, one of them accessible, two or three lavatories in a row.
- **Men's:** one or two stalls, two or three urinals with screens between them, two lavatories.
- **Entry:** no straight view of the stalls or urinals from the hall.
- The stall is modeled (js/furnish-restroom.js) but no room uses it; the urinal only fits a men's
  room larger than the ones built now.
- Counts from the codes, INTERIORS_GUIDE.md 1.3 (one place per 40 a sex in bars, 75 in restaurants).
- Research multi-user layouts first; the number of toilets shows outside too (vents, meters).
