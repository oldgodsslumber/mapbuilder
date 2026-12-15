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

- **Shared materials** (added after the audit, at the user's request): the packs' brick, roof,
  trim and shutter colours now name shared palettes (`MB.defaults.palettes`: red brick, bright red,
  soft New Orleans brick, buff, dark, grey; slate, asphalt, tin; white, dark, heritage and stone
  trim; shutter green; every material colour). 54 lists converted automatically, keeping a pack's
  own colour only where no shared one held it. They are expanded when a building is built, so
  improving red brick improves every pack and every saved map that names it. Saved maps move over
  (migration 52) unless a list was given colours of its own. The Style Library shows them as named
  materials with a colour strip and has a "+ Shared material" button; the export writes
  `sharedPalettes`. Test tests/shared-materials.mjs.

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

These were made before the pack guide. They looked like any suburb in a different paint. Each needed
the full treatment the city packs got: research, a type per zone, signature details.

**Done (2026-12-15, save versions 53–59):** all six were rebuilt to the guide, with a plan doc
each (SUBURBAN_MIDWEST_PLAN, PACIFIC_NORTHWEST_PLAN, DESERT_SOUTHWEST_PLAN, SOUTHERN_GULF_PLAN,
CLASSIC_NE_URBAN_PLAN, RURAL_FARMLAND_PLAN).

| Pack | Own types | Notes |
|---|---|---|
| Suburban Midwest | 30 `smw-*` | |
| Pacific Northwest | 27 `pnw-*` | |
| Desert Southwest | 27 `dsw-*` | |
| Southern / Gulf | 26 `sgf-*` | recycles the New Orleans shotguns, Creole cottage and corner store/bar |
| Classic NE Urban | 14 `cnu-*` | recycles 20 Boston Three-Decker types |
| Rural Farmland | about 30 `rfl-*` | recycles the New England farm and roadside types |

Each pack has its own lots, its palettes now name the shared materials, and it has its own tree,
fence and lamp data.

New engine flags made for this work: `splitLevel`, `garageBays`, `garages`, `centerShare`, the
`bigbox` character, `backFence` and the `block-wall` fence. Saved maps move over through
`rebuildPack`, which retypes only that pack's buildings.

Follow-ups:

- ~~A ground tint per pack: desert ground still renders lawn green, and farmland needs stubble.~~
  Done 2026-12-15: `biome.ground` ('desert', 'dry') picks a colour ramp in view3d (GROUND_RAMPS),
  by the pack at each point, regions included; tests/pack-ground.mjs. The Godot template keeps its own ground.
- ~~The hacienda courtyard rarely opens.~~ Fixed 2026-12-15 (`type.courtMin`, a detached garage half the time; tests/dsw-hacienda-court.mjs).
- Landmarks and signature transport for all six packs (listed in each plan's As built). Landmarks
  done 2026-12-15: a town water tower (a new `water-tower` structure), the Northwest's fire lookout
  (a new `lookout` structure), an adobe mission, a courthouse with a cupola, a grain elevator, a mill clock tower
  (tests/pack-landmarks.mjs). Signature transport: Classic Northeast urban's PCC trolley and the
  Northwest's light rail done 2026-12-15 (tests/transit.mjs), the farmland's grain train the same day
  (tests/farm-grain-train.mjs); the Northwest's ferry the same day (tests/pnw-ferry.mjs), the Gulf's causeway and ferry too
  (tests/gulf-causeway.mjs), and its shrimp-boat harbour (tests/gulf-shrimp-dock.mjs); the Midwest's diamond interchange
  the same day (tests/midwest-interchange.mjs).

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
| West: LA, SF, San Diego, Las Vegas, Honolulu (10 packs, 2026-12-15) | - (two or more in every zone from the start) | 5 (observatory, ferry terminal, bell tower, resort casino, harbour clock tower) | SF cable car; none yet for LA, San Diego, Las Vegas (monorail), Honolulu (elevated rail) |

Common gaps across the new packs:

1. **Close level (Better GFX) has not caught up with the new pieces.** Bays, turrets, iron
   galleries (the lace is a flat band), iron balconies, shutters (slats are three rails), brick
   piers, gas, globe, acorn and cobra lamps, cast-iron fronts and Art Deco crowns are drawn only at
   the middle level. CLOSE_DETAIL_PLAN steps 6-7 (furniture, street and lot details) are not built.
2. **Signature transport** is missing in every city: subway entrances and the elevated line (NYC,
   Chicago), head houses (Boston), Metro entrances (DC), the streetcar (New Orleans).
3. ~~**Landmarks:** NYC, Chicago, New Orleans, Northeast Colonial and Coastal New England have none.~~ Done, except Coastal New England (Marblehead's only).
4. **Plan items listed as still to do** in each plan's As built: ~~Chicago's rear porches, alley
   garages and Chicago windows~~ (done); New Orleans' ~~French doors~~ (done), ~~rear courtyards~~ (done), ~~abat-vent~~ (done), ~~corner
   galleries~~ (done), ~~scored stucco~~ (done), ~~parapet gable ends~~ (done), ~~quoins~~, ~~bracketed front overhangs~~ and ~~side galleries~~, ~~Eastlake friezes~~, ~~the neutral ground~~ and ~~cemeteries~~ and ~~the levee and floodwall~~ (done), ~~a streetcar barn~~ (done, tests/nola-streetcar-barn.mjs), ~~floodgates~~ (done, tests/nola-floodgate.mjs); DC's ~~penthouses~~ (done) and ~~chamfered corners~~ (done); ~~Boston's Common~~ (done, a park layout), ~~the frog pond and public garden~~ (done, a second layout); Chicago's ~~fieldhouse terrace and a fieldhouse on each park~~ (done, a park layout every Chicago park takes, tests/chicago-fieldhouse.mjs).
5. ~~**NYC_PACKS_PLAN.md** still says "nothing built"~~ Its status line now points to the As built notes.

### Recommended order

1. ~~Rebuild the six older packs to the guide~~ (done, versions 53–59).
2. ~~Close-level versions of the new city pieces~~: galleries, railings, columns, shutters,
   cast-iron pilasters, lamps, poles, bays and turrets done (js/close-city.js); Deco crowns too
   (2026-12-15: fluted piers and a chevron frieze, drawn by distance from the camera itself, as
   they are high up: close-city.js buildHigh).
3. Signature transport per city (done 2026-12-15, `biome.transit`: subway entrances in each
   city's style, its cars standing at stations, New Orleans' Perley Thomas streetcar under a
   trolley wire; tests/transit.mjs). Landmarks done the same day (js/landmark-designs.js, on
   every map, migration 60): NYC's Deco spire, cathedral and terminal; Chicago's water tower,
   black tower and museum; New Orleans' cathedral and colonial hall; the Colonial meeting house
   and town hall (tests/city-landmarks.mjs). Coastal New England keeps its Marblehead pair.
4. ~~Fill the thin zones in NYC and Jackson~~ (done 2026-12-15, migration 61: a carriage house,
   a savings bank, self-storage, white-brick apartments, a mountain duplex, a county road shop,
   condo cabins, a ski shop, the rest recycled between each city's packs; every zone of the six
   has two types or more; tests/thin-zones.mjs). The other packs' thin zones filled the same day
   from a type of the same place (Colonial takes the sea captain's mansion, the Quarter its
   cooperage and coffee warehouse...): no pack has a zone with fewer than two types now. Still
   open: the plans' remaining items.
5. The West Coast, Las Vegas and Honolulu packs (2026-12-15, WEST_PACKS_PLAN.md, migration 63): ten packs built to the guide with two or more types in every zone, the five cities' trees and landmarks, San Francisco's cable car; tests/west-packs.mjs. Review shots of any pack: tests/pack-review.mjs. Still open for them: close-level versions of the new landmarks, a jalousie window, neon signs, the Strip's monorail and Honolulu's elevated rail.
