# Surfaces audit (December 2026)

The user's request: asphalt, concrete, paint and surfaces should look higher resolution and
have normal maps, so everything reads in better detail close up. Test and shots:
`tests/surfaces.mjs` (`gfx-surf-*`; the first run's are kept in `tests/out/surf-before/`).

## What was there

| Surface | Before |
| --- | --- |
| Road and lot asphalt (`mats.paved`, `pavedDetail`) | colour noise only: soft blotches, a fine speckle; no aggregate, no relief |
| Lane, stall and crosswalk paint | flat clean colour |
| Concrete sidewalks, curbs, drives | smeared colour noise; no slab joints; no relief |
| Brick sidewalks | herringbone in colour only; the pattern smeared into stripes down the walk's edge |
| Painted surfaces (`mats.surface`, `surfaceDetail`) | patterns in colour only (boards, gravel, cobbles, brick, flags, concrete slabs) |
| Walls (`mats.building`) | a pattern sheet with a normal map, but only 80 px a metre: bricks about 16 px, joints 1 to 2 px, so the relief barely showed; granite foundations' joints 1 px |
| Window sills | two sills in one place (the wall's stone sill and the close-up window's), fighting: torn slivers |

## What changed

1. **Ground textures** (`surfTextures` in view3d.js): two tileable 1024 px textures made in the
   browser from height fields. **Asphalt**: 3 m a tile, about 3 mm a pixel. It has aggregate
   stones of many sizes and tones in dark binder, the odd pale chip, and voids. **Concrete**:
   2 m a tile, about 2 mm a pixel. It has sand grain, a broom finish's ridges, pores and soft
   mottling. Each keeps its normal (red, green) and its tone (blue), mipmapped with anisotropic
   filtering, and is sampled in world metres.
2. **Paving** (`pavedDetail`): asphalt and concrete take the textures' tone and normal on flat
   tops (curb faces keep their colour), fading out past about 90 m. **Paint** lies thin over
   the asphalt: its stones show through in tone and relief, and it is worn through in blotches.
   The worn works-yard asphalt gets a stronger relief.
3. **Brick walks**: each brick's edges round down into the mortar (an analytic bevel normal),
   with a little grain on the faces; the pattern only goes on flat tops, so the walk's edge is clean.
4. **Sidewalk control joints** (`joints` in view3d.js): plain concrete walks are scored into
   1.5 m slabs, thin dark grooves straight across the ribbon, following its curves.
5. **Painted surfaces** (`surfaceDetail`): asphalt and concrete take the textures. Every
   pattern gives a height (`surfH`, metres), bump-mapped from its screen-space slope: board
   gaps, gravel stones, cobbles, brick mortar, flagstone joints, concrete slab joints, mulch.
6. **Walls** (`buildingDetail`): within about 40 m, the concrete grain tones the wall and
   raises a fine relief over the pattern sheet. The sheet's normal map is stronger (1.1 to 1.8).
   Stone and granite courses get wider joints and dressed, pillowed block edges. The sheet
   can't simply be painted bigger: at 2x it is already about 12,000 px tall, near the
   16,384 limit.
7. **Sills**: the wall's trim marks the windows whose sill and head it drew (`trimSill`,
   `trimHead`), and the close-up window (openings.js `windowParts`) leaves its own out.

## Second pass (curbs, lot paving, grass, roofs, walls close up)

- Curbs and slab edges (`pavedDetail`): upright faces take the concrete grain mapped along the
  face and up it, with a bump from its relief.
- Pad walks, drives and house walks: scored control joints (`frameJoints`): 1.5 m on shop walks,
  3 m on drives (a centre joint past 4.5 m wide), 1.2 m on house walks.
- Grass (`groundDetail`): two scales of a 2 m blade texture for tone and tilt within 70 m. Maps
  with no terrain used to draw a plain flat plane with no detail at all; it now uses the ground shader.
- Roofs:
  - Every face is mapped in true metres (`slopeFace`): across from its eave, up the slope in
    bands of one sheet row (3.2 m). Before, each face stretched one row over its own slope and
    squeezed it toward a shorter ridge, so seams converged and courses changed size face to face.
  - Shingles are now a 14 cm exposure with 32 cm tabs; standing seams are 32 cm apart.
- Walls:
  - A storey much taller than a row (a big box's 7 m storey, a tall parapet) is cut into bands of
    about a row (`rowBands`), so brick keeps its size.
  - Brick is true size: 20 cm bricks in 7.6 cm courses.
- Building grain per material (`GRAIN`, by sheet row): full on stucco, concrete, stone and
  shingles; faint on vinyl, metal, glass and plain trim, which had read as sandpaper.
- Close-up sharpness (`sharpUv`): the 80 px/m sheet is blended between texels only across the
  last pixel at each texel edge, so laps, bricks and seams stay crisp at arm's length. The
  colour map only; the normal map stays smooth.

## Third pass: the Desert Southwest's and Japan's materials

Relief audit, row by row and surface by surface (shots `gfx-psurf-*`, test `pack-surfaces.mjs`).

- **Heights of their own** (`paintSheet(true)`, `reliefOf`): the sheet's normal map used to
  read every row's tones as heights. That was wrong where tone is not height, and gave
  nothing where the tones are flat. These rows now paint their heights separately:
  - Adobe: broad trowel swells and hollows, faint lift lines, grit.
  - Stucco: a fine dash finish.
  - Barrel clay tile: round across, each course rising to its butt.
  - Kawara: S-wave, lapped courses, the lip.
  - Ryukyu tile: pans low and hollow, cover tiles high and round, lime ribs between.
  - Tile cladding: the pale joints sunk, not proud.
  - Plaster and timber, half-timber: posts, beams and skirt boards proud of trowelled plaster.
  - Weathered concrete: board-form steps and tie holes; the rain streaks are only stains.
- **Close level matches the sheet:** kawara and ryukyu now share one tile pitch and course
  with the close level's 3D tiles (`close-city.js kawara`): 24 / 21 lines per 6.4 m and
  14 / 12 courses per 3.2 m, from each face's eave corner, so the two layers no longer beat.
- **Amahaji:** the veranda roof carries the ryukyu row (it was a plain colour).
- **Yard walls** (`rebuildFences`, `WALL_ROW`, `slabT`): they were plain-coloured boxes. They
  now draw with the building material and a sheet row:
  - concrete block walls: a new `cmu` row, 40 × 20 cm blocks;
  - dry-stone wall: fieldstone;
  - coral wall and hinpun: coral stone;
  - temple wall and cemetery ovens: stucco;
  - floodwall: concrete;
  - brick wall: brick.
- **Rubble close up** (`RUBBLE`, `bvor`): fieldstone and coral-stone outlines stepped at the
  sheet's resolution, so within 14 m the shader draws the stones itself. Each stone gets its
  own tone, sunk joints and a raised face.
- **Sharpness per row** (`SHARP`): `sharpUv` only crisps rows made of upright rectangles. Off
  for rubble, render, gradients and diagonals, where it stepped and turned speckle to squares.
- **Ground:**
  - Sand and beach sand: their ripples and grains now raise relief.
  - Dirt: its lumps and stones now raise relief.
  - Decomposed granite patios and yards (`pavedDetail`, picked out by colour): grit relief
    and tone.
  - Bare desert ground (`groundDetail` off the grass): pebble grit and fine sand.

## Fourth pass: closing the third pass's leftovers

- **Desert lot islands**: the DG top now goes on the paved material (buildPads, `dryLot ? pave : solid`),
  so the paving shader picks it out by colour and grits it like the yards.
- **Rubble, one set of stones**: the sheet's fieldstone and coral-stone rows are no longer drawn
  by hand. Both sheet and shader lay the same Voronoi stones in the row's own texture space. It is
  `RUBBLE`, cells across the 6.4 m row (fieldstone 22, coral 18; half as many down), wrapped to tile
  and hashed by whole numbers (`rubbleHash`/`rubbleCell` in JS, `rhash`/`bvor` in GLSL). The sheet
  paints the shader's tone sums sRGB-encoded, and its relief raises the same stones, so nothing changes
  between 14 and 6 m, and the two rows no longer share a pattern. Close-up joints soften by their
  screen-space width (`fwidth`) instead of stippling at a slant.
- **Dark wood (user: blurry)**: plaster and timber's cedar skirt drew its board lines 1 px wide at a
  fractional pitch (H/28), so the canvas smeared each into a soft band, on 11 cm boards with no grain.
  Now `jpSkirt`: 20 cm boards on whole pixels, each its own tone and grain, a crisp shadow under the
  board above and a lit lip; its relief tilts each board out to its lip. Cedar boards' laps moved
  from H/14 to 8 px for the same reason.
- **Wood grain, not grit (user)**: the close-up grain was the concrete texture on every row, so
  wood read as sandpaper. `WOOD` gives the wood rows (cedar boards, wood siding, logs, shingles and
  shakes, faintly through paint on clapboard and board-and-batten) wood fibre instead: fine wandering
  streaks along the grain (`bwood`), toned and raised. Each row says which way the grain runs.
  Plaster and timber and half-timber take it only on their dark timber (by the sheet's tone), so
  the plaster keeps its sand; plaster and timber runs it up the posts and along the skirt's boards.
- **Plaster and timber** seen at last: pack-surfaces zones a Shitamachi street as estates (the
  merchant's and temple houses). Rubble shots from 3 m and 10 m; a desert mall's parking island.

## Fifth pass: Jackson (US_PACK_DETAIL_AUDIT.md, Jackson)

- Fieldstone is river rock: rounded stones nearly filling their cells, a paraboloid relief, wider
  tone variation and softer mortar (`rubbleStone`; the sheet and the shader share the sums).
- Porch roofs take the house's roofing row through slopeFace; before, they were flat colour.
- Boulders are faceted lumps (`boulder`).
- Checked close up in the Jackson packs: log, board-and-batten, wood siding (wood fibre, crisp
  battens and laps), standing seam, wood shake, river rock.

## Sixth pass: the user's review of the Jackson shots

- **Roof courses half drawn.** Asphalt shingle's course pitch was a fractional number of canvas pixels,
  so its lines smeared across two pixel rows, and the tab slots ran only 60% of the exposure. Now
  `snap()` puts every lap, course and block edge (laps, courses: slate, shake, shingle, brick,
  stone) on a whole device pixel, the course line runs unbroken, and the slots cut the whole exposure.
- **Wood hard to read.** Wood siding gets more, darker grain streaks. Board-and-batten gets vertical
  grain on the sheet, and its WOOD strength goes from 0.45 to 0.8. Logs get grain and a few checks.
  The shader's fibre amplitude (woodAmp) roughly doubles on dark stained wood, and it now carries
  out to 45 m.
- **River rock looked inverted.** The relief's sign was right; the eye read flat discs in wide mortar
  as hollows. rubbleCell/bvor now also return how far below the stone's middle a point is. Each stone
  is lit from above, its foot in shade; the mortar is darkest right against the stones; the stones
  are bigger and the joints narrower. The JS and GLSL versions still match.
- **Routed sign.** The roof is solid: four overlapping slab courses of shingles a side and a log
  ridge, with the posts running up under it. The lettering gets round joins and ends (paintText,
  used by every painted sign), so its letters are smooth instead of stair-stepped. The board is a
  warmer brown.
- **Yard boulders on the walk.** Mountain-yard boulders now keep their whole radius (plus 0.35 m)
  clear of the walk and drive, and 0.5 m clear of the walls.
- **Sill trim stopping short.** The water table ran round the footprint, but where a porch deck met
  it the deck's fascia was grey, so the band seemed to stop. On sided houses the fascia is now a trim
  board in the trim colour, with the deck boards a thin layer on top.

## Still to do

- Crosswalk bars and stop lines: worn like the lane paint, but not yet dirtier where the
  wheels cross.
- Coral-stone's dark pores are on the sheet only; close up the shader's stones have none.
