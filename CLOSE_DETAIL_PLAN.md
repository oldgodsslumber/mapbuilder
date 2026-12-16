# Close-up detail: a third level of detail

Status (2026-12-12): look test approved ("looks fantastic"). Built so far (`js/closeup.js`,
`tools/nature_kit.py`, hooks in `js/view3d.js`):
- trees and tree-list bushes swap to pack models, fitted to the middle crown;
- leaves and bark take the species colours; big oaks become the twisted tree;
- garden round shrubs become the pack bush, and bed flowers become pack flowers in the bed's
  colours;
- lawn grass and clover, kept off anything standing on the ground by a top-down height picture;
- a 10 m dithered cross-fade at the edge; a "Better GFX" button (first called "Close-up") and radius choice (50–200 m) in
  the 3D bar;
- greenery the pack lacks is built in `js/shrubgen.js`, in the pack's own way (flat cards with
  the pack's leaf, sprig and flower pictures, laid over the plant's shape): boxwood, rhododendron,
  mountain laurel, hydrangea, roses, forsythia, sagebrush, creosote, saw palmetto and palm. Every
  species now has a close model (mesquite and live oak use the twisted tree, palo verde the
  birch-like trees, ferns the pack fern);
- garden cone shrubs keep their middle cone as a core under a skin of needle sprigs; about a third
  of garden round shrubs are clipped boxwood;
- hedges get a leafy skin over their middle box (additive, nothing hides); a flowering hedge's
  bloom cubes give way to real flowers (they carry anchors, like garden plants).

- doors and windows (`js/openings.js`): parts laid over the painted openings, in the shader's own
  layout: a casing and threshold, raised panel mouldings, knob and rose (brass, black or nickel),
  hinges, a kick plate or mail slot on some; levers on flat doors, a handle on garage doors, stiles
  and pull bars on glass doors (not yet seen on a real map); windows get a sill, head cap, frame
  stiles, the sash's meeting rail and glazing bars. About 20k triangles in a Marblehead street.
  Not done: house numbers, storm doors, shop "OPEN" signs.

- aerial lines and antler arches (`js/close-structures.js`, 2026-12-15): the middle level's
  towers, cabins, cable and antler tines carry anchors and give way; the close level draws a
  tapered gondola tube tower (footing, bolted plate, ladder, crossarm, catwalk, sheave trains of
  lined wheels), a round-tube tram lattice (X-braced panels, saddles, railed catwalk), the cable as
  a smooth rope, rounded cabins and tram cars with window bands, and arches as a tangle of real
  elk antlers (six shapes, instanced, about 17 to a square metre) over a darker core. Terminals
  are real buildings at every distance (view3d terminalBuilding), so their doors and windows get
  the close level's detail like any other.

- the city packs' pieces (`js/close-city.js`, 2026-12-15): laid over the middle level, nothing
  hidden; buildings record the pieces as they are drawn (view3d `cityRec`, `closeHost().cityNear`).
  New Orleans iron lace as open scrollwork (a ring and two C-scrolls a bay, a drop under, beaded
  rails); iron railings get a frieze of rings, arches over the bottom rail and newel posts with
  balls; gallery columns a moulded base, flutes, a collar and a flared capital; louvered shutters
  real slanted slats in their stiles and rails, batten shutters boards, a Z brace and strap hinges,
  both hinges and a shutter dog; cast-iron pilasters flutes, capitals with volutes and dentils; the
  packs' street lamps fluted posts and moulded bases, the gas lantern's muntins and finial, the
  acorn's cage ribs, the cobra head's lens rim; wooden poles insulators, crossarm braces and a
  transformer can on some; bays a band at every floor line and corner boards on sided angled
  bays; turrets shingle courses up the cone and a finial (collar, ball, spike). Scrollwork is flat
  two-sided ribbon; lace, railings, shutters and bays only within 50 / 50 / 40 / 60 m. About
  190k triangles at 80 m in a French Quarter street. Test tests/close-city.mjs. Not done: Art Deco
  crowns (seen from afar), balconies' timber railings, fish-scale (rather than straight) courses.

Still to do: ground cover beyond lawns (step 4), furniture (6), the rest of street and
lot details (7: fences, kerbs, hydrants), people `lod0` (people are merged into the objects mesh, so they need an anchor
like the garden plants). Dead trees are only a test switch
(`MB.closeup.test.dead`) so far.

The idea: today's full detail becomes the **middle** level. A new **close** level is drawn only
within a short distance of the camera, and always around the walker in Walk around. Because it
covers so little ground, each thing in it can carry many times the detail:
- real trees, bushes, flowers and grass from the Stylized Nature MegaKit;
- doors with knobs, panels and frames;
- chairs with legs and slats;
- and so on.

Interiors stay as they are (the painted-room shader) for now.

## What's there today

`js/view3d.js` has two levels, switched per 256 m chunk:

| | Within 450 m (`BUILD_NEAR`, `TREE_NEAR`) | Beyond |
|---|---|---|
| Buildings | Full: trim, overhangs, steps, porches, instanced windows and doors | Plain copy (`lowDetail`) |
| Trees | Procedural crowns (lumpy blobs, conifer skirts), instanced per kind | A ball or cone |
| Garden, porch and street furniture | Merged boxes and cylinders, always drawn | Same |
| People | Person kit `lod1` (`lod0` exists but isn't used on the map) | Same |
| Ground | Vertex-painted, plus a mottling shader | Same |

The close-up shots (`vdt/close1-*.png`) show the gap:
- a front door is a flat panel with no knob;
- bushes are smooth blobs;
- the lawn is flat paint;
- trees are lumpy balls;
- porch chairs are dark boxes behind the railing.

## The nature pack

`Downloads\Stylized Nature MegaKit.undefined-zip.zip`: 68 FBX models, one mesh each, from
Quaternius. They are hand-painted, with alpha cut-out leaves. Six texture families of
1024² images: Leaves, Leaves_NormalTree, Leaves_TwistedTree, Leaves_Pine (the pine leaves come
inside the tree models), Bark (+ normal maps), Grass, Flowers, Mushrooms, Rocks and PathRocks.
Everything shares those few textures, so a whole forest can be drawn with a handful of materials.

| Group | Models | Triangles | Size as imported |
|---|---|---|---|
| Common tree (broadleaf) | 5 | 3.2k–6.3k | 7–9.4 m tall |
| Pine | 5 | 1.6k–5k | 7.3–10.2 m |
| Twisted tree (red autumn leaves) | 5 | 9.1k–10.1k | 15.7–19 m |
| Dead tree | 5 | 5.6k–6.6k | 9.5–16.4 m |
| Bush, bush with flowers | 2 | 900, 1.4k | 1.6 m |
| Flowers (groups, singles, loose petals) | 9 | 13–1.7k | 0.2–2.5 m |
| Grass (common short / tall, wispy short / tall) | 4 | 155–622 | 1–1.9 m |
| Clover, fern, plants (1, 7, big) | 7 | 48–615 | |
| Mushrooms | 2 | 880, 3.2k | |
| Rocks (medium) | 3 | 244–522 | 2.3 m |
| Pebbles (round, square) | 11 | 48–136 | 0.1–0.2 m |
| Rock paths (stepping stones: round / square, small / thin / wide) | 10 | 560–3.5k | |

Points to handle:
- **Scale**: the importer's scale is inconsistent. The fern comes in 9 m wide, and some grass is
  1.9 m tall. Each model gets its real size set when it's converted.
- **Licence**: Quaternius packs are normally CC0. This needs checking on the pack's page, and a
  line in CREDITS.md, before anything ships.
- **Look**: the pack is textured and painterly; the app is flat vertex colour. The leaves get
  tinted to the species colour (as today's crowns are) and lit by the same sun, shadows and
  shading. Step 1 is a look test, so you see it next to the existing map before anything else is
  built.

## The three levels

| Level | Distance (to start with) | What it is |
|---|---|---|
| **Close** (new) | Within 80 m of the camera; around the walker always | Pack trees and plants, ground cover, detailed doors, windows and furniture, person `lod0` |
| **Middle** (today's full detail) | 80–450 m | Unchanged |
| **Far** | Beyond 450 m | Unchanged |

The close radius is a 3D-bar setting ("Close-up detail: off / 50 / 80 / 120 m").
- When looking down from high up, nothing is close, so it costs nothing.
- Snapshots draw whatever the camera sees, the close level included.
- Export gets an option later (see the last step).

### How things swap without popping

Two techniques, depending on whether the close version replaces the middle one or adds to it.

**Replacing** (trees, bushes, chairs):
- Each instance in the middle meshes carries its anchor point. Merged furniture gets a new
  `anchor` attribute; instanced trees already have their matrix.
- The middle shader drops anything whose anchor is inside the close radius. The close shader drops
  anything outside it.
- Across a 10 m band both are drawn with a screen-door dither, one fading in as the other fades
  out. A tree turns into its pack version gradually, not with a jump.
- Swapping is one shader uniform (the camera's ground point plus the radius). No meshes are
  rebuilt as the camera moves.

**Adding** (door knobs, hinges, window sills, kerb stones, grass): the close parts are extra
geometry laid on the middle shapes. They fade in by dither at the edge, and nothing is hidden.

### What gets built, and when

Close geometry is made per **32 m cell** around the camera:
- Built in idle time, a few milliseconds a frame, nearest cells first.
- Kept in a small cache, so walking back and forth doesn't rebuild.
- Made the same way every time from the world (hashes of ids and positions), like the rest of
  the 3D view. Nothing new is stored in the map file.

Budget to start with: about 300k extra triangles and 10 extra draw calls at 80 m. The frame counter
in the 3D view checks it in a dense street.

## What the close level holds

### 1. Trees (pack models)

Each tree keeps its place, species, size and colour. Only its shape changes, scaled to the
crown width and height the middle level already uses, so the swap matches.

| Map species | Pack model |
|---|---|
| Maple, elm, honey locust, magnolia, cottonwood | Common tree 1–5 (picked by hash) |
| Oak, live oak | Common tree, the broad ones; the twisted tree with green leaves for big old oaks |
| Birch | Common tree 3 / 4 (slim, tall) with a pale bark tint |
| Pitch pine, Douglas fir, cedar | Pine 1–5 |
| Palm, mesquite, palo verde | Keep the procedural ones (the pack has no match) |

- Leaves are tinted from the species colour (luminance of the painted texture × colour), so
  autumn and regional-pack colours still work.
- Leaf shadows use an alpha-tested depth material (today's `leafDepth`).
- The dead and twisted trees become two **new species** ("Dead tree", "Old twisted tree") for
  forests, coast and parks. They're also drawn in the middle and far levels with procedural
  stand-ins. This part is optional and comes after the rest.

### 2. Shrubs, beds and plants

- Garden `bush` props and the bush species (boxwood, rhododendron, …) use the bush or
  bush-with-flowers model. The flower colour comes from the species: hydrangea blue, roses pink,
  forsythia yellow. Cone shrubs stay procedural (the pack has no clipped cone).
- Flower beds (`bed` with its flower colours) get flower groups and singles packed in rows,
  tinted to the bed's colours, and mulch with a few pebbles.
- The forest "undergrowth · ferns" species uses the fern; huckleberry and bramble use the bush.

### 3. Ground cover (only exists at the close level)

Scattered per cell from the ground's own paint and areas: there's no data to store and no tool
to use.
- **Lawns and verges**: short grass tufts, sparse; a little clover; on lawns, almost nothing
  near paths and patios.
- **Parks and meadows**: tall and wispy grass, flower clusters.
- **Forest floor**: ferns, plants, mushrooms at tree feet, fallen-rock clusters, fewer grass tufts.
- **Shore, bare rock and heath** (the terrain's paint): rocks and pebbles.
- **Sidewalk and road edges**: a few tufts along the kerb line, so the joint isn't a hard line.

All of it is instanced. Each tuft shrinks to nothing over the last 10 m, so the edge of the scatter
can't be seen. Density is set per kind of ground, plus an overall "Ground cover" slider.

The stepping-stone models (rock paths) can later stand in for garden walks of type "stepping
stones". Not in the first pass.

### 4. Doors

Today a door is one instanced rectangle in the windows mesh (`solid: true`, role 2.6). The close
level adds, per door, from the same record (position, size, normal, colour):
- the frame standing proud of the wall, and the door set back into it;
- panels: 6-panel for older houses, 4-panel or plain slab for newer, by the building's style
  seed. Half-glass for some back doors;
- knob or lever with its back plate (brass, black or nickel by style), and hinges on the hinge
  side;
- kick plate and mail slot on some front doors; house numbers beside the door on some;
- a storm door (aluminium frame, glass) on some ranch houses and capes;
- shop glass doors: push bar, aluminium frame, an "OPEN" sign on some. Shop doors in the green /
  oxblood paint set get brass handles.

The garage, loading bay and car doors (`B.doorType(..).car`) get panel lines and handles.

Japanese houses (built 2026-12): a modern Japanese house (sliding-sash windows, a pack filed under
Japan) gets a genkan door instead (view3d marks it pn [0, 0, 5] hinged or 6 sliding, role 2, and
the window shader paints it at the middle level): aluminium in bronze, wood-grain, champagne or
black; the hinged one ribbed with a frosted light down its hinge side, a long pull bar, two lock
cylinders and a spy hole; the sliding one two leaves of barred frosted glass over kick panels. The
intercom and the family's name plate on the wall beside it.

### 5. Windows (light touch)

- Real sills and drip caps, frames with depth, and muntins as geometry instead of painted lines,
  only within the close radius.
- Shutters gain louvres and hinges where the building has shutters.
- The interior shader is untouched.

Japanese aluminium sliding windows (pn [1, 1, 4]) have no sill or cornice: an aluminium frame and
drip flashing, two leaves in their tracks with the crescent lock, an insect screen over one half on
most, and on ground-floor windows a bar grille (mengoshi) or over some a small hood (kiriyoke).
Under a rolling shutter (w.roll) the screen, grille and hood are left off.

### 6. Porch, patio and garden furniture

Today's builders in `view3d.js` (table, chair, bench, grill, rocker, armchair, side table, porch
bench, lawn chair, big grill, umbrella, planter) each get a fine version. Some examples:
- **Chairs**: legs, rails, seat slats and back slats; arms on armchairs; cushions on some.
- **Rocker**: curved runners and spindles.
- **Lawn chair** (Adirondack): the fan back made of real slats.
- **Tables**: legs and an apron; the umbrella gets ribs, pole, crank and a fabric canopy that
  sags between the ribs.
- **Grill**: lid handle, knobs, wheels, side shelves; propane tank under the big grill.
- **Planters**: pack flowers or a small plant in them.

Each fine piece fits inside its middle version's box, so the swap can't move or grow anything.

### 7. Street and lot details

- Fences: pointed pickets, post caps; chain-link shows its mesh as alpha cut-out.
- Railings: turned balusters and newel posts on porches and stairs.
- Porch columns: base and capital.
- Utility poles: cross-arms, insulators and a transformer can.
- Kerbs: stone or concrete joints; storm drains at corners.
- Hydrants, mailboxes, street signs and lamp posts get their fine shapes, where those props exist.

Japanese street and railway props (js/close-props.js, built 2026-12): each one's middle version
is drawn into a fold mesh (buildings: `foldGeo`; the rail build: `railFold`), anchored, so it folds
away inside the radius and the close level's own takes its place, drawn out to the full radius.
Vending machines and can bins, AC units and ducts, blade signs, shop awnings (frame, sagging
canvas, side flaps, a lettered valance), balcony washing (shirts on hangers, towels, trousers, a
pinch hanger), rolling shutters (a plain block beyond 20 m), level crossings, passenger and monorail cars, departure signals (Rail.stationSignals) and the
overhead portals are records (`cityRec`, `railCity`); the track is not folded: the middle level
draws each rail as its 7 cm head and the sleepers as flat slabs, and the close level lays the rail's
web and foot, 3D sleepers with their clips (a plain block beyond 20 m) and a ballast bed exactly
over them (`closeHost().tracksNear()`). Platforms are not folded either (they run past the radius):
the close level lays the edge coping, the yellow warning blocks and guide line, seats and name
boards over the slab (`closeHost().platformsNear()`); only the canopy posts fold away.
Japanese concrete poles fold away whole (rebuildPoles' own fold mesh) and close-city.js jpPole draws
the tapering shaft, sleeve, address plate, angle arms, spool rack, ribbed transformer cans and the
lamp. Tate-kanban panels and floor signs carry brush-stroke lettering (close-city.js glyph: a kanji's
look, not a word), in a colour that reads against the face.

### 8. People

People within the close radius use the person kit's `lod0` (the full mesh and smooth clothing)
instead of `lod1`. It's already built, so this is a selection change only.

## Converting the pack

A new Blender script, `tools/nature_kit.py`, run like `tools/person_kit.py`:
- Import each FBX and apply the transforms. Set the real size from a table in the script (tree
  heights, bush 1.4 m, grass tufts 0.25–0.6 m, fern 1.1 m …), base at y = 0, centred.
- Pack every texture family into **two atlases**: one 2048² colour atlas (leaves, grass, flowers,
  mushrooms, rocks, bark tiles) and one bark normal atlas. UVs are remapped to them.
- Store a mask channel saying which pixels may be tinted (leaves and flower petals), so one
  material does the whole pack.
- Trim a little where it's cheap: the twisted and dead trees are about 10k triangles. At 80 m
  that's fine for a handful, but a forest edge needs a 50% copy used past 40 m.
- Write `js/nature-kit.js` (models as base64 arrays, like the person kit) and
  `assets/nature/atlas.png` / `atlas_n.png`. It **loads on demand** the first time the close level
  is wanted, so startup and the 2D map don't pay for it (the same on-demand loading the person kit
  needs).

Estimated size: about 3–4 MB of models and 3 MB of atlas.

## Steps

1. **Look test (go / no-go).**
   - Convert three trees (common, pine, birch stand-in), the bush and two grass tufts.
   - Swap them in within a fixed 80 m with no fading.
   - Render side by side with today's look on a copy of Marblehead, then you judge. If the
     painted textures clash with the flat map, the fallback is the same models with their
     textures baked to vertex colour (sharper shapes, flat look).
2. **The close-level framework.**
   - The `anchor` attribute and dither swap, the close radius uniform, and the 32 m cell builder
     with idle-time budget and cache.
   - The radius setting; Walk around keeps it on round the walker; people `lod0`.
3. **Trees, shrubs and beds**: `nature_kit.py` for the whole pack, species mapping, tint, shadows.
4. **Ground cover**: scatter rules per ground kind, density slider, edge fade.
5. **Doors and windows.**
6. **Furniture**: porch, patio and garden pieces.
7. **Street and lot details**: fences, railings, columns, poles, kerbs.
8. **Polish.**
   - Frame budget in a dense street.
   - Snapshot check.
   - An Export option "include close-up detail around a point" for the glTF / engine package.
   - The new dead and twisted species (optional).

## Open questions

1. **Radius**: 80 m to start, adjustable, or do you want it bigger even at a cost in speed?
2. **Look**: are you happy for the close trees to be painted (textured) while the rest of the map
   stays flat-coloured, if the look test shows they sit well together?
3. **Dead and twisted trees**: worth adding as species, or leave them out?

## Notes: Japanese interiors and fixes (2026-12-16)

- **Rooms behind the glass, Japan.** In a Japanese pack (`B.leftHandPack`) roomUse asks `jpRoom` first: window uses 18 konbini,
  19 ramen, 20 izakaya or snack bar, 21 shokudo or soba house, 22 counter shop (rice crackers, tofu, rice, sweets), 23 sake,
  24 greengrocer, 25 takeout, 26 pachinko, 27 karaoke, 28 office. The shader maps 18-27 to trades 21-30 (`jt = trade - 20`) and
  28 to an office with desk islands (`jpo`). American-style places in Okinawa (diner, drive-in, foreign cafe, famires) keep
  the American rooms. The zakkyo bar towers put bars, karaoke and small offices up their floors. `V3.roomUses(id)` and
  `V3.roomPane(id, k)` are test hooks.
- **Wall AC units keep clear of openings.** wallAc runs after the windows and doors are known; a unit never sits over,
  beside or across a door, nor over a window, and its duct climbs clear of them.
- **Drying decks.** The rooftop drying deck's poles stand on posts, and its washing folds away close up for the close
  laundry model (`stand` option: posts with foot plates instead of wall arms).
- **Vehicles are out of scope here.** Cars and trains will come from a vehicle pack; the close level adds no more vehicle work.
