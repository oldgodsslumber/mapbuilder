# Time periods — plan

Status: **planned, nothing built** (2026-12-14). Parked until the user picks it up. The first pack meant
to use it is in NYC_PACKS_PLAN.md.

## Why

Some places, the Northeast above all, read very differently by decade, and the maps are used for
tabletop games set in the 1920s and 30s. A map should be able to say "1928" and get a 1928
neighbourhood: the buildings standing then (most of them older than 1928), the materials they were
built in, and streets without lane paint or parking meters. The same map set to today should get
the same neighbourhood a century on: most of the old buildings kept, some replaced, newer
materials and street furniture.

## How it works today (what this builds on)

- **Packs are data in the world file.** `styleLibrary.biomes` holds each pack's look as weighted
  lists (`wallMaterials`, `wallColors`, `roofTypes`, `windowStyles`, `trimColors`, `treeSpecies`,
  ...), each entry `{v, w}`; `styleLibrary.buildingTypes` holds the types, each with `fills`
  (`use/density:weight`, optionally only in one pack).
- **Where a pack applies:** `meta.baseBiome`, painted `biomeRegions`, a zone's own `biome`, or a
  building's override (`B.biomeIdOf`).
- **Which type a lot gets:** `B.typeFor(lot, seed)` filters fills by zone use, density and pack,
  then by lot fit (row runs, double lots, farmland, waterfront). Seeded, so always the same.
- **How it looks:** `B.resolveWith` picks every property from the overlap of the pack's list and
  the type's, on a random stream of its own per property (`B.rng(seed, prop)`), so locking one never
  moves another. The result is stored on the building as `resolved`.
- **Not in packs:** lamps, lane paint, parking stalls, signals, drives and the rest of the street
  dressing are road types or code in `view3d.js` and `furniture.js`.
- **Format:** world version 34 with migrations; the Godot importer reads it.

## The changes

### 1. Where the year lives

`meta.year` on the map (absent: today). A pack region or a zone may override it, as they override
the pack. `B.yearAt(lot)` resolves it the way `B.biomeIdOf` does: building, zone, region, map.

### 2. One way to date anything

Any weighted entry, building type or fill may carry `years: [from, to]` (either end open).
Undated means always, so every existing pack and map is unchanged. The short list syntax gains a
date: `vinyl-siding:5@1960-`, `elm:3@-1970`. One helper filters a list for a year.

### 3. A lot has a history (the key decision)

Weighting types by the map year alone would roll every building again whenever the year moves:
1928 and 1929 could be different towns. Instead each building's seed gives its lot a short history:

- **when it was first built**, drawn from the pack's building boom (a per-decade curve: most of
  Harlem went up 1880–1910, most of Jackson Heights 1915–1940);
- **whether and when it was replaced**, a chance per decade (higher for some types: a tenement is
  likelier to go than a brownstone), each replacement drawn from the types of its own decade.

At any year the lot shows what stood then. 1928 to 2025 keeps the same brownstone and swaps a few
others; before the lot's first build year it is empty, or farmland at the city's edge, which is
exactly 1920s Queens. "Drawing from across decades" falls out of this: a 1928 block is mostly
older buildings with a few new ones, because that is what the histories give.

### 4. Looks follow the build year, a few things the map year

A building's materials, roof and window pattern are picked for **the year it was built**: an 1885
brownstone is brownstone in 2025. A short list follows **the map year**, because they get redone:
shopfronts and signs, what the ground-floor shop sells, replacement windows, siding put over
clapboard after the war. First cut: build year for everything but shopfronts and trades.

### 5. Dates for the street dressing

The pieces that are code, not pack data, get a small date table in `defaults.js` that `view3d.js`
and `furniture.js` consult: lane paint and centre lines, lamp style (gas, early electric, cobra
head), parking meters and stall lines, traffic signals, road surface (Belgian block, brick,
asphalt). Building types such as the gas station, strip mall, fast food and drive-throughs simply
get `years`, so they are not there in 1928.

### 6. Map objects that come and go (later)

Roads, rail and regions may carry `years` too: an elevated line torn down in the 1950s, a street
not yet cut through. Not needed for the first pack.

### 7. Format and export

World version 35. The migration converts nothing (no year means today). Exports carry `meta.year`
and each building's build year; the Godot importer passes them through; WORLD_FORMAT_V1.md
documents both.

### 8. Controls

- A year field in the Regional packs panel, and an override on each region.
- The building inspector shows "Built 1887", lockable like any property (`overrides.builtYear`).
- Changing the year resolves every building again, as "Refresh building looks" does today.

## What stays the same

- Hand-placed buildings, designs and locked properties.
- The streets and lots: the year never moves them.
- Today's packs, which work as they are and get dated over time, starting with the generic types
  every pack falls back on (so 1928 grows no strip malls).

## Order of work

1. **Foundation:** `meta.year` and overrides, `years` on entries, types and fills, the lot
   history, the build-year look picks, format version 35, the year field. Default today: no
   visible change.
2. **Date the generic types and materials** (strip retail, gas, fast food, vinyl siding, picture
   windows...).
3. **The first dated pack:** NYC Brownstone & Prewar (NYC_PACKS_PLAN.md).
4. **Period streets:** the date table, Belgian block, streetcar tracks, elevated lines over the
   avenues, lamps, no paint before its year.
5. Later: dated map objects (6), period vehicles and clothing (the Vehicle and Person designers
   take `years` the same way).

## Open decisions (recommendation first)

- **Lot history** (recommended: buildings stay put as the year moves) or plain weighting by year.
- **Year per map with region overrides** (recommended) or per region only.
- **Map-year updates** (siding, replacement windows) now, or everything as built for the first cut
  (recommended: as built, except shopfronts).
