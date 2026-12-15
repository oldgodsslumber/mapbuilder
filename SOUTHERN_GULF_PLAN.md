# Southern / Gulf — rebuild plan

Southern / Gulf was one of the first packs: a palette plus the shared `sub-*` centres, with the
generic types everywhere else. This rebuild follows REGION_PACK_GUIDE.md. The models are the Gulf
South's suburbs and small towns: Houston, Baton Rouge, Lafayette, Mobile and the Florida Panhandle.

## Look

- **Walls:** brick veneer and painted weatherboard.
- **Roofs:** tin and shingle, mostly hips.
- **Shutters:** louvered, on most houses.
- **Porches:** deep.
- **Coastal and flood-prone houses:** raised on piers, and on stilts behind the coast.
- **Trees:** live oak, magnolia, crape myrtle, willow oak, palms and bald cypress.
- **Street lighting:** cobra-head lamps.
- **Front fences:** a few picket, chain-link or iron fences.

## Heights (checked)

Houston has no zoning, but its suburbs still build one and two storeys. Office towers stand only
along the energy corridors.

| Zone | Typical storeys | Cap in the pack |
|---|---|---|
| Residential | 1–2 (stilt houses two floors over 2.4–3.2 m of open piers) | 2 |
| Residential high | breezeway and garden apartments, 2–3 | 3 |
| Commercial | pads 1; interstate hotels 4–5 | 5 |
| Office low / medium / high | 1–2 / 2–4 / campus 4–6, corridor tower 8–16 | 16 (< 68 m) |
| Industrial | 1; chemical plant buildings 2–3; fabrication sheds one tall storey (16 m) | 3 |

## Buildings by zone

| Zone | Types (years) |
|---|---|
| Res estate | Greek Revival (1830–60, revived), Acadian-style estate (1970s–), coastal house on stilts (2006–, post-Katrina codes), recycled raised center-hall |
| Res low | brick ranch (1955–), Acadian cottage (1970s–), two-storey brick-front (1990s–), stilt house, recycled raised center-hall |
| Res medium | raised cottage on piers (1890–1930); recycled New Orleans single and double shotguns and Creole cottage |
| Res high | shared complexes; breezeway apartments (1960s–80s) |
| Commercial | seafood restaurant on piers, barbecue joint, snowball stand, big box, interstate hotel; recycled corner store, corner bar and strip pads |
| Office | colonial brick office, raised cottage turned law office, office park, medical office, corporate campus, energy-corridor tower |
| Industrial | metal building, boat works, tilt-up, seafood processing plant, chemical plant, shipyard fabrication shed; recycled distribution centre |

## As built (save version 57)

- 26 `sgf-*` types.
- The New Orleans shotguns, Creole cottage, raised center-hall, corner store and corner bar are
  recycled with Gulf fills, not copied, so improving them improves both packs.
- Migration 56→57 uses `rebuildPack`.
- **Still to do:**
  - ~~Landmarks: a water tower, a shrimp-boat harbour and a courthouse square.~~ Done 2026-12-15, below.
  - ~~Signature transport: a causeway and a ferry.~~ Done 2026-12-15, below.
  - Refinery tanks and flare stacks for the chemical plant.

## Sources

- FEMA Home Builder's Guide to Coastal Construction, Fact Sheet 11 (pile foundations in V zones; slab on grade prohibited there): https://www.dnr.louisiana.gov/assets/docs/energy/programs/residential/coastal/hgcc_fact11.pdf
- FEMA P-550, Recommended Residential Construction for Coastal Areas: https://www.fema.gov/sites/default/files/documents/fema_p550-recommended-residential-construction-coastal-areas.pdf
- Louisiana Architecture Handbook, French Creole (Creole and Acadian cottages, raised houses): https://www.crt.la.gov/cultural-development/historic-preservation/education/louisiana-architecture-handbook-on-styles/french-creole/index
- Louisiana folklife guide, house types (Kniffen's shotgun definition): https://www.louisianafolklife.org/LT/Virtual_Books/Guide_to_State/newton.html

Landmarks (2026-12-15, js/landmark-designs.js, every map has them, tests/pack-landmarks.mjs): the town water tower (`d-town-water-tower`) and a courthouse with a cupola for the square
(`d-courthouse-square`).

Shrimp-boat harbour (2026-12-15, tests/gulf-shrimp-dock.mjs): a lot type `sgf-shrimp-dock`
(industrial low and medium, `waterfront: true, shrimp: true`) comes up where a lot runs down to the
water: a plank shed with an 8 m dock out from behind it past the shore, heavier bollards, ice chests
and net bins, and up to two shrimp trawlers a side tied up where the dock stands in water, bows out
(furniture.js). A trawler is about 20 m (GTA scale for 20–25 m): a white hull, the wheelhouse
forward with a band of windows, a mast just aft with two outrigger booms raised in a V and a net bag
hanging from each tip, an A-frame gallows at the stern (view3d boat style `trawler`). A row of docks
along a bayou makes the harbour. Migration 62 adds the type to maps that have the pack.

Causeway and ferry (2026-12-15): a road across a lake or bay more than 300 m in a Gulf or New
Orleans pack is built as a causeway (bridge style `causeway`, levels.js autoStyle and
`Lv.CAUSEWAY_PACKS`; any bridge can be set to it): a long low trestle of precast concrete, a flat
slab on two beams on pile bents every 25 m (three square piles, a cap beam), a parapet. The ferry
landing (`sgf-ferry-landing`, industrial low and medium, `waterfront`, `ferry: 'gulf'`) comes up
only where the lot runs down to the water; its slip (furniture.js, as the Northwest's) holds a
42 x 13 m ferry with an open car deck behind low bulwarks, a wheelhouse up on a tower to one side,
a mast, a blue band (view3d yardProp `ferry`, style `gulf`). Migration 62 adds the type to maps
with the pack. Test tests/gulf-causeway.mjs.
