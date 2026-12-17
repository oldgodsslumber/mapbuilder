# Shared commercial and office kit

The user's direction (2026-12-16): generic commercial and office property looks the same
across the USA. That covers big boxes, strip centers, plazas, malls, pads, office parks, medical
offices, corridor towers and the like. Each such building should check which regional pack and
zone it falls under, and take that pack's flora and materials. It should not be redesigned per
pack. Buildings with real local character stay per-pack (the Loop's towers, Fremont casinos,
adobe offices, Manhattan lofts).

Later, a **business designer** will drop businesses in and design them for regions and zones.
The kit is shaped for that: a business is data (a type), targeted by region and zone.

## Inventory: the per-pack copies of one building

| Shared type | Replaces |
| --- | --- |
| `us-big-box` | `smw-big-box`, `pnw-big-box`, `dsw-big-box`, `sgf-big-box`, `lvv-power-center-box` |
| `sub-small-strip` (kept, joins the kit) | `lvv-strip-center` |
| `sub-plaza` (kept) | reaches every suburban-style US pack, not just Suburban |
| `sub-mall` (kept) | the same |
| `us-office-park` | `smw-office-park`, `dsw-office-park`, `sgf-office-park`, `pnw-tech-park` |
| `us-medical-office` | `smw-`, `pnw-`, `dsw-` and `sgf-medical-office` |
| `us-corridor-tower` | `smw-interchange-tower`, `pnw-midrise-office`, `dsw-corridor-tower`, `sgf-corridor-tower` |
| `us-corporate-campus` | `smw-corporate-hq`, `pnw-tech-campus`, `sgf-corporate-campus` |
| `us-interstate-hotel` | `smw-interstate-hotel`, `sgf-interstate-hotel`, `pnw-hotel` |

The pads (gas, fast food, donut, convenience, bank, pharmacy, restaurant, hotel) are already
shared types; they take the same regional reading.

Kept per pack after a closer look (built December 2026): the downtown glass towers (each city's
skyline has its own height, base and setback: Boston's granite base, LA's plaza), the small
urban medical offices of LA, San Diego, Las Vegas and Honolulu (one or two storeys close to the
street, not a suburban office building), and Honolulu's shopping center (hip roofs).

Kept per pack, as character: the LA mini-mall (the corner L), the Strip's casinos and chapels,
the Loop's and Back Bay's offices, Boston's and New York's shop blocks, the Quarter's and the
Garden District's, adobe offices, Jackson's log and timber, the Main Street blocks, and the
older cities' brick medical offices (`nyo-`, `nsg-`, `ngd-`).

## The regional reading (`type.kit: true`)

- **Materials:** the type lists the materials the building could ever be built of. A kit building
  uses the ones its regional pack also builds in (`biome.wallMaterials`). If the pack lists none
  of them, it uses the type's own list. Colours come from the pack's palette, as now.
- **Flora:** street-strip and island trees come from the pack's species (already true). The
  islands' ground follows the pack: a desert pack (`biome.garden 'desert'`) gets decomposed
  granite with agaves, others lawn.
- **Zone:** the type's fills say which zones it lands in, per pack. A future business designer
  edits exactly this.

## Saved maps

A migration renames buildings of the replaced types to the shared ones and removes the old
types from the map's library. It adds the shared types with their fills and gives `sub-plaza`
and `sub-mall` their new fills. Buildings keep their lots and sizes; their looks are re-read.

## Status

Built 2026-12-16 (save version 88, ?v=353): `kit()` in defaults.js makes each shared type from
its copies, keeping every pack's fills; `MB.defaults.kitReplaces` drives the migration;
`kitWalls` in buildings.js reads the walls (concrete, glass and metal panel anywhere; regional
walls only where the pack builds in them, weighted as the pack weights them); view3d buildPads
gives desert packs gravel islands with boulders. Test: tests/commercial-kit.mjs.

## Steps

1. The kit flag and the regional reading (materials, island ground), on the existing types.
2. The shared types, the migration, and the fills.
3. A test (`tests/commercial-kit.mjs`): one kit type in several regional packs differs in
   materials and flora, the same everywhere else; no replaced type is left in a fresh or a
   migrated map; clash audit; shots side by side.
