# Big-box interiors (plan, awaiting approval)

Status: draft 2026-12-21. Research: research/bigbox-interiors.md (sourced; UNSOURCED items marked there).

## The problem

Big boxes (11 types, `character: 'bigbox'`) are 40-54 m wide, 34-48 deep, one storey, 7.5 m to the
deck. Interiors today cap a room at 20 x 18 m and 4.2 m high (js/interiors.js I.fromBuilding), so a
big box stays painted. Real stores are 4-6x bigger than ours (Target ~11,700 m2, Costco ~13,600, a
supermarket ~3,900); ours (1,360-2,590 m2) match the small formats (Walmart Neighborhood Market,
Target small, DOE's stand-alone retail reference building at 2,319 m2).

**Rule: fixtures and aisles at true size; fewer departments and lanes, never shrunk ones.**

## Kinds (rolled once per building, by pack odds)

| Kind | Share (suggested) | What a walk-around shows |
|---|---|---|
| supermarket | most (US has ~45k vs ~6.6k discount GM) | produce at the entry, refrigerated walls at the back and sides, 1.98 m center aisles of 1.83-2.13 m gondolas, deli/bakery service cases, 3-6 checkstands + self-checkout |
| discount general merchandise | some | racetrack power aisle, apparel racks, gondolas, a small grocery wall, pharmacy at the back, 4-6 lanes |
| home improvement | some (suburban/rural) | 4.5 m pallet racking with 3.66 m aisles, lumber, a fenced garden center outside a side wall |
| warehouse club | few, only on the largest lots | pallet racking throughout, pallets on the floor, coffin freezers, a cooler room |

## Building blocks

1. **The big room.** `I.fromBuilding` gets a big-box path: one sales floor up to 54 x 48, H to the
   deck (7.5), a back-of-house strip across the rear (12-15%: stockroom, receiving with the dock
   door, baler/compactor, break room, office, restrooms), joined by double impact doors.
   Inside = outside: dock door and compactor match js/view3d.js's rear; RTU count ties to the roof.
2. **Fixtures (new furniture families, F.family + furniture-check):** gondola runs with end caps
   (sections 1.22 m, heights 1.37/1.83/2.13), pallet racking (2.74-3.05 m bays, 1.07 m frames, beam
   levels), multideck open case (2.25 h, 1.09 d), glass-door reach-in run (0.76 m doors), island
   coffin freezer, produce table, apparel round/4-way, checkstand (3.5-4.5 x 1.25) with lane light,
   self-checkout unit, service case. Existing families reused where they fit (shelving, cooler).
3. **Performance (the real risk).** A store is thousands of shelf facings. Gondolas and racks are
   built as **runs** (one merged mesh per aisle, goods as a texture/instanced band at LOD1), lights
   as instanced high-bays on a 4-6 m grid, and the interior only builds when you are inside or at
   the door (interiors-live already does that). Budget to agree: <= ~400 pieces and one frame
   under 16 ms on the user's machine (headed Chrome on Marblehead.mappy).
4. **Recipes** `RECIPES.bigbox` with the four kinds above, venue-style like the others.

## Steps

1. **Spike (go/no-go):** the big room + one gondola-run family + high-bay grid in one supermarket;
   measure walk frame time headed. If too slow, the merge/instancing approach changes before more.
2. Supermarket recipe complete (the most common), tests (layout clean, reachable lanes, BOH door,
   inside = outside dock).
3. Discount general merchandise.
4. Home improvement (+ garden center as an outdoor fenced yard on the lot).
5. Warehouse club.

## Open questions for the user

- Approve the four kinds (or fewer: supermarket + discount only first)?
- Pack odds: one kind per region (e.g. Japan's big boxes are a different thing: a supermarket/
  home center — keep Japan out for now)?
- Mall/plaza tenant units and the other closed rooms come after this, as agreed.
