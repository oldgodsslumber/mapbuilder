# Pacific Northwest — rebuild plan

Pacific Northwest was one of the first packs: a palette plus the shared `sub-*` centres, with the
generic types everywhere else. This rebuild gives it its own types in all 13 zones, following
REGION_PACK_GUIDE.md. The models are the streetcar neighbourhoods and suburbs of Portland, Seattle's
Eastside and Tacoma.

## Look

- **Walls:** painted wood and fibre-cement siding, cedar shingle and board-and-batten, in the
  rain-forest greys, greens and browns.
- **Roofs:** low gables and shed roofs; asphalt shingle with some standing seam and shake.
- **Windows:** casements and picture windows.
- **Trees:** Douglas fir, cedar, maple, flowering cherries.
- **Street lighting:** cobra-head lamps.
- **Front yards:** a few picket fences and low hedges.

## Heights (checked)

| Zone | Typical storeys | Cap in the pack |
|---|---|---|
| Residential estate / low | 1–2 | 2 |
| Residential medium | bungalows 1, boxes 2, skinny infill 3 | 3 |
| Residential high | garden apartments 2–3, five-over-one 6 | 6 |
| Commercial | pads 1–2, mixed-use over shops 4–5, hotels 4–6 | 6 |
| Office low / medium / high | 1–2 / 2–4 / campus 4–6, glass mid-rise 7–10 | 10 (< 45 m) |
| Industrial | 1; mills 2; assembly hangar one tall storey (18 m) | 2 |

The five-over-one is the region's standard apartment block: 85 ft, five wood floors over a concrete
podium. Old Portland R5 lots are 50 × 100 ft; houses stay at two storeys and a half.

## Lots (m)

| Use | Estate | Low | Medium | High |
|---|---|---|---|---|
| Residential | 30×55 | 18×34 | 15×30 (50×100 ft) | 30×40 |
| Commercial | – | 36×46 | 50×70 | 60×85 |
| Office | – | 24×34 | 50×60 | 70×90 |
| Industrial | – | 30×50 | 60×80 | 100×130 |

## Buildings by zone

| Zone | Types (years) |
|---|---|
| Res estate | Northwest contemporary (1960s–), lodge-style Craftsman estate (1990s–) |
| Res low | rambler (1945–70), split-entry (1960–85), new Craftsman-style two-storey (1995–) |
| Res medium | Craftsman bungalow (1905–30), Old Portland / Seattle box (1900–20), skinny infill (2000s–) |
| Res high | shared complexes; five-over-one apartments (2005–) |
| Com low | drive-through espresso stand, brewpub; recycled gas, fast food, convenience, bank, pharmacy, strip, restaurant |
| Com medium / high | plazas and malls on 45% of street sides; mixed-use over shops, big box, hotel |
| Office | bungalow turned office, low wood-and-glass office, tech office park, medical office, tech campus, glass mid-rise |
| Industrial | pole building, lumber-yard shed, production brewery, valley tilt-up, plywood mill, aircraft assembly hangar; recycled distribution centre |

## As built (save version 55)

- 27 `pnw-*` types and 9 recycled generic types.
- Migration 54→55 uses `rebuildPack`. Only this pack's buildings are retyped.
- The test is `tests/pacific-northwest.mjs`, built on the shared `tests/lib-rebuilt-pack.mjs`.
- **Still to do:** ~~landmarks~~ (done, below), signature transport: ~~light rail~~ (done 2026-12-15:
  `transit: { streetcar: 'max' }`, a white articulated low-floor car with a blue stripe under its
  pantograph on any light-rail line in the pack; tests/transit.mjs; migration 62), ~~a ferry dock~~
  (done 2026-12-15: the `pnw-ferry-terminal` type, industrial medium and high, `waterfront` so it
  comes up only where the lot runs down to the water, and `ferry`: its yard's pier is a 14 m car
  slip out 12 m past the shore with two timber dolphins a side at its mouth and a double-ended
  ferry, 68 x 17 m, in it (white, a green band, black below the waterline, the car deck walled and
  open at both ends, a passenger cabin with a window band, a sun deck, a wheelhouse at each end, a
  funnel), drawn when there is water for all of it (furniture.js, view3d yardProp `ferry` and
  `dolphin`); migration 62 adds the type to maps with the pack; tests/pnw-ferry.mjs); and new tree species (western red cedar and bigleaf maple use the generic cedar
  and maple).

## Sources

- Portland Chapter 33.110 Single-Dwelling Zones (R5 etc.; height in Table 110-9): https://www.portland.gov/sites/default/files/code/110-sd-zone.pdf
- Seattle Building Code 510 background (five storeys of wood over a podium since 1982; 85 ft for Type III-A): https://sbcc.wa.gov/sites/default/files/2026-03/Seattle%20Building%20Code%20Section%20510.10%20background.pdf
- WoodWorks, six-storey wood construction in Seattle: https://www.woodworks.org/wp-content/uploads/presentation_slides-MOKASHI-JALA-BURWELL-New-Code-Allowances-for-Six-Story-Wood-Construction-in-Seattle_combined.pdf

Landmarks (2026-12-15): the town water tower (`d-town-water-tower`) stands in for a wooden one. A
fire lookout (`d-pnw-fire-lookout`, part of `MB.defaults.rebuiltLandmarks`, so on every map): the new
structure `lookout` (view3d `lookoutGeo`; designer row "Fire lookout on a timber tower", `towerHeight`
10-40 m), a glassed cab with a catwalk and a pyramid roof on four braced timber legs, 22 m to the
top. Tested in tests/pack-landmarks.mjs.
