# Coastal New England regional pack — plan

Status: **all phases built** (A–D, 2026-12-13). Second regional pack to get its own buildings, after Northeast Colonial.

## Why this one next

Coastal New England is the pack that surrounds Northeast Colonial on the Marblehead map. Today it only recolours the
generic buildings, so a harbour town there gets Midwest-style single-family houses, strip retail with 21 m
parking fronts, and glass office towers. The aim is a town that reads like Kennebunkport, Rockport, Mystic,
Bar Harbor, Gloucester or Nantucket, while staying clearly separate from Northeast Colonial:

| | Northeast Colonial | Coastal New England |
|---|---|---|
| Era | 1600s to early 1800s | 1700s to 1920s, plus postwar Capes |
| Lots | tiny, crowded, crooked | village lots, real yards, room for porches |
| Signature houses | colonial, saltbox, Federal row | Cape Cod, shingle cottage, sea captain's house, Shingle Style "cottage" estates |
| Walls | clapboard first | weathered cedar shingle about as often as clapboard |
| Waterfront | boat shops and builders | fishing piers, lobster pounds, fish houses, marinas |

## The 13 zone types

Civic is excluded (placed by hand). The **Reuse** column marks types that already exist and only need a
coastal fill line added. **New** types use the existing building characters unless noted.

| Zone | Buildings (weight) | Reuse / new | Notes |
|---|---|---|---|
| **Residential estate** | Shingle Style cottage (3), sea captain's mansion (2) | new ×2, `grand` | Big weathered-shingle summer houses with gambrel, cross-gable or hip roofs, wide porches and wings; captain's houses are hip-roofed with a cupola as the widow's walk |
| **Residential low** | Cape Cod house (5), shingle cottage (3), farmhouse with ell (1) | new ×3 | Cape = 1½ storeys, steep gable, central chimney, dormers half the time; cottage = 1½–2 storeys, porch; farmhouse = 2 storeys plus a lower ell (`notch`) |
| **Residential medium** | Cape Cod house (2), shingle cottage (2), sea captain's house (3), Victorian village house (2) | new ×2 | Captain's house = 2½ storeys, hip or gable, cupola now and then; Victorian = cross-gable, porch |
| **Residential high** | Two-family (5), three-family (2), old inn now apartments (1) | new ×3 | Called two- and three-families locally; mostly two-families. Gable end to the street, a porch on every floor (`stackedPorches`) |
| **Commercial low** | General store (3), seafood shack (3), ice cream stand (1), village shop (3) | new ×4 | Seafood shack = 1 storey, picnic tables, a big sign; general store = porch along the front, gable end to the street |
| **Commercial medium** | Main Street shop row (5), inn / B&B (2), seafood restaurant (2) | new ×3 | Shop row = 2–3 storeys, flush to the sidewalk, trades: gifts, galleries, outfitters, chandlery; inn = big porch, `portico` |
| **Commercial high** | Brick Main Street block (4), harbour hotel (2) | new ×2 | Brick block = 3–4 storeys, flat or parapet, shopfronts below; harbour hotel = 3–4 storeys, shingle, long porches (not the generic hotel tower) |
| **Office low** | Office in a captain's house (5) | new | Same idea as Northeast Colonial's office: a house with a sign and a small car park behind |
| **Office medium** | Office in a captain's house (2), shingled professional building (3) | new | 2–3 storeys, shingle, gable, small car park to the side |
| **Office high** | Brick bank & office block (3), converted mill (2) | new ×2 | Mill = long 3–4 storey brick with a stair tower (`cupola`), the lot's industrial past reused |
| **Industrial low** | Lobster pound (3), bait & tackle / fish house (3) | new ×2 | Lobster pound = low shed, tanks, crates and traps stacked out front |
| **Industrial medium** | Fish processor (3), ice house & cold storage (2) | new ×2 | Fish processor = gable-roofed plant, loading doors |
| **Industrial high** | Cannery (3), fish processor (1), cold storage (1), fish pier (2, phase D) | new | Fish pier sits only on lots that touch water; elsewhere its weight passes to the cannery |

That comes to about **26 new building types**. All of them get the pack's wall, roof and
colour lists, and their own lot sizes:

```
lots (frontage × depth, m):
  residential  estate 40×60  low 20×36  medium 15×30  high 13×28
  commercial   low 20×30     medium 14×26 high 20×28
  office       low 18×30     medium 20×30 high 26×34
  industrial   low 26×40     medium 36×50 high 50×70
```

## Look changes to the pack itself

- Wall materials: `shingle:5,clapboard:5,brick` (shingle is underweighted now).
- Wall colours: add weathered shingle greys and browns (`#8f8a80`, `#a69a86`, `#6e6658`) so cedar reads as cedar;
  keep the white, grey, navy and barn red.
- Roof materials: `asphalt-shingle:5,wood-shake:3,slate`.
- Trees: add `pitch-pine` and `spruce` near water; keep maple, oak and birch inland.

## Engine work this needs

Most of it already exists: chimney, dormers, cupola (widow's walk), porch, portico, awnings, shop rows with
trades, loading doors, wings and massing, row houses.

New pieces, smallest first:

1. **Shop trades**: gifts, gallery, outfitter, chandlery, ice cream, seafood, each with sign colours
   (`TRADE_SIGNS` in buildings.js). Small.
2. **Stacked porches** for the triple-decker: two or three porches one above another on the front.
   Medium; built from the existing porch.
3. **Seafood shack / lobster pound yard dressing**: picnic tables, trap stacks, crates and buoys, through
   the same furniture pad that police stations and gas stations use. Medium.
4. **Fish pier**: a pier deck out over the water with a shed on it, on lots that touch water. The largest
   piece; could be deferred and its weight passed to the cannery at first.

## How it gets built (same pattern as Northeast Colonial)

1. A `CNE()` helper like `OT()`: fills limited to `coastal-new-england`.
2. Types in `defaults.js`, grouped by use, with a comment on what each one is.
3. A migration that adds the types and lots to existing maps, sets `pendingRelot` for zones in the pack,
   and sets `pendingRetype` / `pendingRelook` for maps with buildings.
4. Test on a copy of Marblehead (rezone some coastal streets to each of the 13), screenshots of each,
   regression set, `?v` bump, commit.

Suggested order, one commit each:

- **A. Houses** (built): estate, low, medium, high (10 types plus stacked porches). This is most of what people will see.
- **B. Commerce** (built): commercial low, medium, high (9 types plus trades and shack dressing).
- **C. Office and industry** (built): office types and the fisheries industry types.
- **D. Fish pier**, if wanted.

## Decisions (2026-12-12)

- Boat types stay unique to Northeast Colonial; the coastal pack's industry is fisheries instead.
- Fish pier: build it (phase D).
- Two- and three-families stay, mostly two-families.

## Phase A as built

- `type.odds` (porch / chimney / dormers / cupola) and `type.porchKinds` let a type set its own features.
- `type.stackedPorches`: the front porch repeats on each floor under one roof (yard.js).
- A type with no flat roof in its list is never flattened by an odd lot outline (it gets a hip
  over the outline), the same as grand houses.
- Migration 22 → 23 adds the `cne-*` types and residential lots, and re-types homes.

## Phase B as built

- New characters: `shack` (a paved lot with picnic tables; a seafood shack adds stacked lobster traps
  and a board of buoys) and `inn` (a house look with a hanging sign).
- New trades with sign colours and shop interiors: gifts, gallery, outfitter, chandlery, books,
  general, icecream, seafood, inn.
- A business type with `porchKinds` and `odds.porch` gets a front porch (the general store, the inn).
- Commercial lots: low 22×34, medium 16×28, high 26×32. The seafood restaurant (`minLot` 21×30) and
  harbour hotel (24×30) only land on the bigger lots, so they're uncommon.
- Migration 23 → 24 adds the types and lots and re-types commercial buildings.

## Phase C as built

- Offices: office in a captain's house (low), shingled professional building (medium), brick bank
  and office block (high), converted mill with a stair tower (high, `minLot` 24×30).
- Fisheries: new `fishhouse` character for the lobster pound and the bait & tackle shop (a
  workshop-sized yard with trap stacks, an ice chest and a buoy board instead of pallets and
  containers, a hanging sign); fish processor and ice house / cold storage (`warehouse`); cannery
  (`factory`, high only, `minLot` 40×50 so it isn't squeezed into a tower).
- `type.odds.cupola` now works for any type, not only homes (the mill's stair tower).
- Lots: office 18×30 / 20×30 / 26×34, industrial 26×40 / 36×50 / 50×70.
- Migration 24 → 25 adds the types and lots and re-types offices and works.

## Phase D as built

- Fish pier (`cne-fish-pier`, `fishhouse` character, wharf trade): industrial low/medium/high, but
  only on lots where the water comes up behind (`type.waterfront`, checked by `B.waterBehind`,
  which samples the ground past the back of the lot against sea level / water polygons; cached per
  lot and dropped when water or terrain changes).
- The yard builds a 6.5 m plank pier on piles from the back of the fish house out over the water
  (12–80 m, ending about 14–26 m past the shoreline), bollards along both edges, traps and an ice
  chest on the deck, and a lobster boat floating alongside (`stand: 'float'`, props take `z`).
- The fish house's back wall, where the pier meets it, gets a sectional garage door in the trim's
  paint, and a second one or a person door beside it if the wall is wide enough (`yard.backBays`).
- The pier is drawn by the raised-dock surface code (`F.pierSurfaces()`), and in 2D as a plank
  strip. The lot fence is trimmed at the shoreline and around the pier.
- Migration 25 → 26 adds the type and re-types works.

