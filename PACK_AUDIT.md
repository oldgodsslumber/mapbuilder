# Regional pack audit (2026-12-15)

Two questions: what is duplicated across packs and can be made leaner, and which packs fall short of
the level of detail REGION_PACK_GUIDE.md asks for.

## 1. Duplicates

Measured with a script that loads js/defaults.js and compares every pack and type.

**Data is mostly distinct.** Of 26 packs, palettes match exactly in only a handful of places (DC
Downtown and Chicago Loop share flat-roof colours and materials, which is right for two downtowns;
Jackson Town and Valley share roof types; Boston Brick Rows and Downtown share brick colours). No two
building types are identical; three are near twins (the Chicago taxpayer rows in two packs, the two
New Orleans wharf sheds, single and double shotguns), each kept on purpose so a pack stands alone.
239 distinct colours, 28 of them used by four or more packs. Merging palettes would save little and
cost each pack its own look, so they stay.

**The duplication was in the code.** Done in this pass:

- **Pack fills:** 20 copies of `(s) => F(s).map((f) => Object.assign(f, { biome }))` became one
  `PF(biome)` helper (defaults.js).
- **Migrations:** six "add this city's packs" migrations (NYC, Jackson, Boston, DC, Chicago, New
  Orleans) each repeated the same seven lines; now one `addPacks(w, packs)` (doc.js).
- **Front fences:** garden.js named six packs in code to pick their front-yard fences. That rule is
  now pack data, `biome.frontFence: {share, styles}` (NYC Brownstone and Outer Boroughs, Boston
  Brick Rows and Three-Deckers, DC Rowhouse, Garden District), with migration 51 for saved maps. A
  new pack sets it in its data; no code change.
- **Balconies, galleries, fire escapes:** four 3D builders each set up the same wall frame and drew
  the same railing. Now `wallFrame()` and `deckRailing()` in view3d.js, shared by the timber
  balconies, iron balconies, iron galleries and fire escapes.

Left as they are, with the reason:

- **Wall painters** already share `courses()`; each material is a few lines of parameters.
- **Street lamps:** the `cobra` post repeats the wooden pole's arm and head; small, and they differ
  in pole and height.
- **Pack names still in code:** Northeast Colonial and Coastal NE in view3d (shopfront transoms,
  NE building style), yard.js, levels.js (stone and timber arches), buildings.js (no garages).
  Candidates for the same data treatment as fences (`biome.style: 'northeast'`, `biome.garages: 0`
  already exists), next time those files are touched.

## 2. Level of detail

Measured against REGION_PACK_GUIDE.md: every zone with 2-3 types of the pack's own, palettes and
trees, small details, landmarks, signature transport, the close (Better GFX) level.

### The older packs are the weakest by far

| Pack | Own types | State |
|---|---|---|
| Suburban Midwest | 6 (shared suburban set) | everything else from the 28 generic types; 10 of 13 zones have no type of their own |
| Desert Southwest | 6 (same shared set) | the same; no adobe, pueblo revival, flat-roof stucco ranch of its own |
| Pacific Northwest | 6 (same shared set) | the same; no Craftsman, Northwest modern, timber of its own |
| Southern / Gulf | 6 (same shared set) | the same; no raised cottages, shotguns, galleries (NOLA now has these) |
| Classic Northeast Urban | 0 | palette only over generic types |
| Rural Farmland | 0 | palette only; farms are their own system |

These were made before the pack guide. They look like any suburb in a different paint. Each needs
the full treatment the city packs got: research, a type per zone, signature details.

### The newer packs: data rich, gaps in the same places

| Pack group | Thin zones (fewer than 2 own types) | Landmarks | Signature transport |
|---|---|---|---|
| Northeast Colonial | estate, office low | none | - |
| Coastal New England | - | none | none (piers and boats exist) |
| NYC (3 packs) | Brownstone 6, Manhattan 7, Outer Boroughs 2 | none | none (subway entrances, elevated lines) |
| Jackson (3 packs) | Town 3, Valley 7, Village 8 | antler arch | gondola and tram (built) |
| Boston (3 packs) | Brick Rows 2 | 4 | none (subway head houses) |
| DC (3 packs) | - | 3 | none (Metro entrances) |
| Chicago (3 packs) | 1 each, Loop 2 | none | none (the L) |
| New Orleans (3 packs) | Quarter 3, Shotgun 1, Garden 1 | none | none (streetcar on the neutral ground) |

Common gaps across the new packs:

1. **Close level (Better GFX) has not caught up with the new pieces.** Bays, turrets, iron
   galleries (the lace is a flat band), iron balconies, shutters (slats are three rails), brick
   piers, gas, globe, acorn and cobra lamps, cast-iron fronts and Art Deco crowns are drawn only at
   the middle level. CLOSE_DETAIL_PLAN steps 6-7 (furniture, street and lot details) are not built.
2. **Signature transport** is missing in every city: subway entrances and the elevated line (NYC,
   Chicago), head houses (Boston), Metro entrances (DC), the streetcar (New Orleans).
3. **Landmarks:** NYC, Chicago, New Orleans, Northeast Colonial and Coastal New England have none.
4. **Plan items listed as still to do** in each plan's As built: Chicago's rear porches, alley
   garages and Chicago windows; New Orleans' French doors, rear courtyards, abat-vent, corner
   galleries, scored stucco; DC's penthouses and chamfered corners; Boston's Common.
5. **NYC_PACKS_PLAN.md** still says "nothing built"; it needs its As built written.

### Recommended order

1. Rebuild the six older packs to the guide (they are what most maps use; start with Suburban
   Midwest and Pacific Northwest, then Desert Southwest, Southern / Gulf, Classic NE Urban, Rural).
2. Close-level versions of the new city pieces (galleries, shutters, lamps, bays and turrets).
3. Signature transport per city, then the missing landmarks.
4. Fill the thin zones in NYC and Jackson, and the plans' remaining items.
