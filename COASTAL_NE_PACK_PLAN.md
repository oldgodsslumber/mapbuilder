# Coastal New England regional pack — plan

Status: **plan, not built** (2026-12-12). Second regional pack to get its own buildings, after Old Town Marblehead.

## Why this one next

Coastal New England is the pack that surrounds Old Town on the Marblehead map. Today it only recolours the
generic buildings, so a harbour town there gets Midwest-style single-family houses, strip retail with 21 m
parking fronts, and glass office towers. The aim is a town that reads like Kennebunkport, Rockport, Mystic,
Bar Harbor, Gloucester or Nantucket, while staying clearly separate from Old Town:

| | Old Town Marblehead | Coastal New England |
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
| **Residential high** | Triple-decker (3), converted inn apartments (2), harbour condos (1) | new ×3 | Triple-decker = the Gloucester / New Bedford 3-flat, flat or low-gable roof with stacked porches; condos = 3 storeys, shingle, gable |
| **Commercial low** | General store (3), seafood shack (3), ice cream stand (1), village shop (3) | new ×4 | Seafood shack = 1 storey, picnic tables, a big sign; general store = porch along the front, gable end to the street |
| **Commercial medium** | Main Street shop row (5), inn / B&B (2), seafood restaurant (2) | new ×3 | Shop row = 2–3 storeys, flush to the sidewalk, trades: gifts, galleries, outfitters, chandlery; inn = big porch, `portico` |
| **Commercial high** | Brick Main Street block (4), harbour hotel (2) | new ×2 | Brick block = 3–4 storeys, flat or parapet, shopfronts below; harbour hotel = 3–4 storeys, shingle, long porches (not the generic hotel tower) |
| **Office low** | Office in a captain's house (5) | new | Same idea as Old Town's office: a house with a sign and a small car park behind |
| **Office medium** | Office in a captain's house (2), shingled professional building (3) | new | 2–3 storeys, shingle, gable, small car park to the side |
| **Office high** | Brick bank & office block (3), converted mill (2) | new ×2 | Mill = long 3–4 storey brick with a stair tower (`cupola`), the lot's industrial past reused |
| **Industrial low** | Boat repair shop (3), lobster pound (3), bait & tackle / fish house (2) | **reuse** boat-shop + new ×2 | Lobster pound = low shed, tanks, crates and traps stacked out front |
| **Industrial medium** | Wooden boat builder (2), boat storage yard (3), fish processor (3) | **reuse** ×2 + new | Fish processor = gable-roofed plant, ice house, loading doors |
| **Industrial high** | Boat storage yard (3), cannery / cold storage (3), fish pier (2) | **reuse** + new ×2 | Fish pier sits only on lots that touch water; elsewhere its weight passes to the cannery |

That comes to about **24 new building types and 3 reused**. All of them get the pack's wall, roof and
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

## How it gets built (same pattern as Old Town)

1. A `CNE()` helper like `OT()`: fills limited to `coastal-new-england`.
2. Types in `defaults.js`, grouped by use, with a comment on what each one is.
3. A migration that adds the types and lots to existing maps, sets `pendingRelot` for zones in the pack,
   and sets `pendingRetype` / `pendingRelook` for maps with buildings.
4. Test on a copy of Marblehead (rezone some coastal streets to each of the 13), screenshots of each,
   regression set, `?v` bump, commit.

Suggested order, one commit each:

- **A. Houses**: estate, low, medium, high (9 types plus stacked porches). This is most of what people will see.
- **B. Commerce**: commercial low, medium, high (9 types plus trades and shack dressing).
- **C. Office and industry**: office types, industrial new types, plus coastal fills for the 3 boat types.
- **D. Fish pier**, if wanted.

## Open questions

- Should the boat types (repair shop, builder, storage yard) also fill Coastal New England industrial
  zones, or stay unique to Old Town? The plan assumes they're shared, since Gloucester-style harbours have them too.
- Fish pier: build it in phase D, or leave piers to hand placement?
- Should triple-deckers be in the pack at all? They're accurate for the bigger harbour cities (Gloucester,
  New Bedford, Portland) but not for a postcard village.
