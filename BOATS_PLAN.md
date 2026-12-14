# Working boats, rebuilt like the cars

Status: **on hold** (2026-12-13). The user may buy a Blender boat generator instead of us
writing `boats.js`; see *Option: buy a generator* below. Nothing built yet.

## Option: buy a generator

Two Blender add-ons from the research would make the boats for us:

| Add-on | Price (Dec 2026) | Fits us because | Watch out for |
|---|---|---|---|
| [Procedural Boat Collection](https://superhivemarket.com/products/boat-generator) (ZEG, GPL) | $12 personal, $24 commercial, $120 studio; Blender 4.2–5.2 | 22 presets, including a **Banks dory**, a **fishing boat with a wheelhouse**, a jon boat, a panga, a RIB, a rowing dinghy, a centre console, a cabin cruiser and sailboats; real-world metres; afloat or on the ground; a Low detail level; boot stripe, sheer stripe and antifouling paint | It's realistic and PBR-textured, not low poly: the pipeline has to bake it down to flat colours. There's no Downeast lobster boat preset as such; the wheelhouse fishing boat is the nearest |
| [Toon Ship Forge](https://superhivemarket.com/products/toon-ship-forge-lowpoly-cartoon-boat-generator) (Mega 3D, GPL) | $5 personal, $9 commercial | Flat-shaded low poly already (about 1,000–2,500 faces), one palette, seeded fleets with a variation slider, a fishing function, and a "cartoon style" slider down to realistic proportions | Aimed at ships of every era (galleons, junks, sci-fi), so the cartoon look may not sit with our cars and houses. Needs the slider at 0 |

ZEG, who makes the Procedural Boat Collection, also makes **Cargen** (a realistic car generator,
$21/$42), and sells both in a "Vehicles Bundle" of 10 generator add-ons (price not checked). Cars
and boats from one maker would match.

**How a bought generator's boats get into the map.** We already have the route:
`tools/asset_pipeline.py` (run through Blender) turns any model into a light, flat-coloured GLB
with a close-up and a far version, a palette of about 8 colours, and a **tint** colour the map
can repaint. It then adds the model to `assets/catalog.json`. Assets can stand in for a built-in
prop kind (`--replaces car,van,…`). For boats we would:

1. Generate each boat in the add-on (lobster/fishing boat, dory, skiff, dinghy, cruiser,
   sailboat), set to Low detail, and export GLB.
2. Run each through the pipeline with `--length` set to its real length, `--tint` on the hull
   colour, and `--replaces boat`.
3. App work, about a day:
   - add `boat` to the kinds an asset can replace;
   - pick an asset by the yard boat's style (and length) and scale it to `o.len`;
   - set its waterline on the water when afloat, and add our stands (jack stands, cradle, trailer,
     sawhorses) under it on land;
   - let the hull colour take the boat's own colour, so a yard still has a mix.

What it wouldn't give us that `boats.js` would: shapes that change with the numbers (every copy
of a type is the same model, scaled), hull colour roles beyond the one tint, gear chosen per boat
(traps, buoys in owner colours), and a later Boat Designer. Building our own remains the plan
below if the bought models don't look right once they're through the pipeline.

The small fishing boats (the lobster boat at the fish pier, the skiffs and dories in Northeast Colonial's
boatyards) are rebuilt with the detail the cars have. Each boat gets a real hull shape, a
wheelhouse with glass, deck gear and colour roles. They are built the way `vehicles.js` builds
cars: a short list of measurements per type, made once into triangles, and placed anywhere.

## What boats are now

- **Where the code is.** A boat is a yard prop (`{t: 'boat', style, len, w, h, stand, …}`),
  drawn inline in `view3d.js` `yardProp`, about 100 lines. It comes in four styles:
  - `power`: a cabin cruiser;
  - `sail`: a sloop with a fin keel and a mast;
  - `skiff`: an open boat with one seat;
  - `wrap`: shrink-wrapped for winter.
- **Where boats appear.** They are only placed by the yards:
  - Northeast Colonial's three boatyard types (repair shop, builder, storage yard);
  - the new fish pier (one boat, set to `power`).

  You can't place one with the Objects tool, and they aren't in the export as boats.
- **What's wrong with the hull.** It has 9 stations of 5 points each: hard flat panels with one
  chine, and a flat transom. There's no stem, no flare at the bow, no rub rail, no keel or skeg on
  a power boat, and no rudder or propeller.
- **What's wrong with the rest.**
  - The cabin is a single box and the windscreen is a flat dark slab.
  - On the water, the hull is lowered by 0.3 m (`stand: 'float'`), but nothing models its
    waterline or draft.
  - A "lobster boat" is just the cruiser in a work colour: no wheelhouse, no open cockpit, no
    hauler, no gear.

## What the cars do that boats should copy

`vehicles.js` (with `VEHICLE_BUILDER_PLAN.md` for the designer):

- **One spec per type.** A short list of measurements, with the parts (lamps, glass, seats,
  wheels) shared across every type, so they all look like they belong together.
- **Built once.** `make(spec)` turns the spec into triangles tagged with a colour **role** (paint,
  trim, glass, chrome…). The result is cached per type, so every copy costs only a transform.
- **One way out.** `emit(id, sinks, pal, o)` writes into the solid, glass, paint and chrome sinks,
  so the shiny materials and the glass come for free. `pal` maps roles to colours, so every copy
  gets its own paint.
- **A cheap build.** A `lite` build is used for parked crowds.
- **Placeable.** `asset('vehicle:…')` and `placeable()` add the types to the Objects tool, and the
  export carries them.

## The new module: `js/boats.js` (`MB.boats`)

The local frame is the same as `vehicles.js`, so the shared code works for both:
- x runs across the boat (+x = port); y is up; z is forward (+z = the bow); units are metres;
- the middle of the boat is at x = z = 0;
- **y = 0 is the waterline**, not the bottom of the keel.

Afloat, a boat is placed at the water's level. On a stand or trailer it is raised by its draft
plus the stand's height. The draft is in the spec, so a boat afloat sits at its waterline
everywhere, and the 0.3 m fudge goes away.

### The hull: lofted from a few numbers

A hull is a loft of about 18–24 stations from transom to stem. At each station a section is drawn
with about 7–9 points a side, from the keel up to the sheer.

| Spec key | What it sets |
|---|---|
| `len`, `beam`, `draft` | overall size; the draft is from the waterline to the bottom of the keel or skeg |
| `freeboard: [bow, mid, stern]` | the sheer's height above the waterline at three points: the high bow and low working stern of a lobster boat come from this |
| `beamAt` (optional `[z, share]` list) | how the half-breadth runs down the length; by default a fine entry forward and a full run aft |
| `deadrise: [bow, mid, stern]` | the angle of the vee: sharp forward, flatter aft |
| `flare` | how far the topsides lean out above the chine; the flared bow of a Downeast boat |
| `bilge: 'round' \| 'chine' \| 'flat'` | a round bilge (lobster boat), a hard chine (skiff), or a flat bottom with straight sides (dory). Hard-chine and flat hulls are flat panels, so they need only 2–3 points a side and stay low poly; only a round bilge needs the full 7–9 |
| `bow: 'plumb' \| 'raked' \| 'spoon'`, `stemRake` | the stem's profile |
| `transom: 'flat' \| 'raked' \| 'tombstone' \| 'pointed'`, `transomShare` | the stern; a tombstone is the dory's narrow raked transom, and pointed is a double-ender (peapod) |
| `rocker` | how much the bottom curves up toward the ends; a dory has a lot, a skiff almost none |
| `planks: 0 \| n` | lapstrake (clinker) planking: the topsides in n overlapping strakes, each a band with a small step out and a slightly darker lower edge. Low poly without texture: the dory, peapod and wooden boats get it |
| `keel: 'full' \| 'skeg' \| 'none'` | a full keel running aft to a skeg that protects the propeller, plus a rudder; or a skeg only (skiff) |

Painted as on real boats:
- **Bottom paint** (`bottom`) runs up to just above the waterline. The **boot stripe** (`boot`) is
  a thin band at the waterline.
- The **topsides** are `hull`, with an optional **sheer stripe** (`hull2`).
- A **rub rail** (`rail`) runs along the sheer. The **cap and coaming** are `trim`.

Those are five roles, so one hull can be white with a red bottom, or dark green with a buff
stripe, through the palette alone.

### The parts on top, shared by every type

| Part | Detail |
|---|---|
| **Deck and cockpit** | the foredeck at the sheer; an open cockpit sunk below it with a coaming and a cap rail round it, and a floor (`deck` role, non-skid) |
| **Wheelhouse** (`house: {z0, z1, height, back: 'open' \| 'closed' \| 'half', overhang}`) | front and side windows as real glass (glass sink) with mullions; a raked windscreen; the roof overhangs at the front and the sides; an open-backed or half-open back for a lobster boat |
| **Console** (`console`) | a centre console with a small windscreen (work skiff) |
| **Mast and electronics** | a mast on the wheelhouse roof with a radar dome or an open-array radar, VHF whips, a masthead light and a work-light bar |
| **Exhaust stack** | through the wheelhouse roof (inboard diesel) |
| **Hauler and davit** | the hydraulic pot hauler on the starboard bulkhead, and the davit arm with its block over the rail: the mark of a lobster boat |
| **Rigging aft** | an optional riding sail on a short mizzen mast aft (`mizzen`); many Downeast boats carry one |
| **Engine** | an outboard on the transom (with a tiller, or a console) or an inboard (shaft, propeller and rudder under the hull) |
| **Seats and thwarts** | thwarts across an open boat; oarlocks and oars for a dory or a tender |
| **Gear** (the `gear` list, chosen per boat from a seed) | trap stacks in the cockpit; buoys hung on the wheelhouse side in the owner's colours (`buoy` role); totes; a bait barrel; fenders over the side; a coil of line |
| **Fittings** | cleats; bow chocks; a bow rail; a boarding ladder |

The roles are hull, hull2, bottom, boot, rail, trim, deck, house, glass, wood, metal (chrome
sink), canvas, rope, buoy, engine and light. The yard and the Objects tool fill them from a palette
seeded per boat, the way `Ve.colours(seed)` does for cars. A list of real working-boat colours goes
in `BOATS.PAINTS`: mostly white, then greens, blues, buff and a few reds; bottoms in red, black or
blue; buoy colour pairs.

### The types (fishing boats first)

| id | Boat | Size | Character |
|---|---|---|---|
| `lobster` | Downeast lobster boat | 10–12.5 m; length about 2.7–3 × beam (a 36 ft Calvin Beal: 11 m × 4.2 m, draft 1.2 m) | high flared bow, low stern; round bilge; full keel and skeg; wheelhouse forward with an open back; long open cockpit; hauler and davit; mast with radar; traps and buoys |
| `lobster-small` | Small lobster boat, or a lobster skiff with a cuddy | 7–8.5 m | the same lines, shorter; a small cuddy or hardtop; outboard or inboard |
| `work-skiff` | Outboard work skiff | 5–6.5 m | hard chine, nearly flat aft; open; a centre console or a tiller outboard; a few traps or totes |
| `dory` | Banks dory | 4.5–6.4 m overall on a bottom about ¾ as long (15½ ft on 12, 21 ft on 16); beam about 0.28 × length; depth about 0.5–0.6 m | narrow flat bottom, high flared sides, strong sheer, tombstone transom; buff or green outside, grey inside; thwarts and oars |
| `peapod` | Peapod (double-ender) | 4–5 m | pointed both ends; round sides; rowed |
| `tender` | Punt or dinghy tender | 2.5–3.2 m | the boat a fisherman rows out to the mooring in; pram bow or pointed; often tied at the float |

Later, the same module can take over the yard's sailboat, cabin cruiser and winter-wrapped boats,
so the old inline code can be deleted. Those are a separate phase, because the fishing boats come
first.

### Variety without new types

Taken from Toon Ship Forge, a Blender generator of low-poly boats:

- **Variation scalar.** Every number in a type's spec has a range. A seeded `variation` from 0 to
  1 picks within it: 0 gives identical copies; 1 gives the whole range, in proportions, house
  length, gear and paint. A harbour full of lobster boats then looks like a fleet, not one boat
  repeated.
- **Palette themes.** A boat's colours come from a theme: *work* (white or a working colour, red
  bottom, buoys in two owner colours), *yacht* (white, navy boot stripe), *weathered wood* (paint
  faded a step, wood greyed). Changing the theme recolours the boat without rebuilding it,
  because colours are roles (the cars already work this way).

### Keep the water out of the boat

The three.js parametric boat demo found the classic problem: the water plane shows through inside
an open hull wherever the floor sits below the waterline. Its fix is a mask render of the hull's
silhouette, which is more than we need.

Here, every floor, cockpit sole and thwart stays at least 5 cm above y = 0. That matches real
self-bailing decks, and the inside of a dory or skiff is filled up to just above the waterline,
invisibly. The hull's outside below the waterline is still built, for boats on stands and for
looking down through clear water.

### Cheap build and cost

Boatyards hold dozens of boats, so `lite` drops the small parts:
- dropped: rails, cleats, mullions, wires, buoys, oarlocks;
- reduced: stations go down to about 12, section points to about 5 a side.

The full build is used at the pier, the float and in close-up. Target budgets:
- lobster boat: about 2.5k triangles full, 700 lite;
- skiff and dory: under 1k full.

## Research (2026-12-13)

| Looked at | What it is | What we take from it |
|---|---|---|
| [Parametric Boat with Dynamic Water Masking](https://discourse.threejs.org/t/parametric-boat-with-dynamic-water-masking/88150) (three.js forum) | A JS boat made by bending a flat grid into a hull, with presets (skiff, canoe, patrol, inflatable) set by hull parameters | It confirms the approach of a few numbers bent into a hull. The water-in-the-hull problem gave the floor rule above. Its source (CodePen) couldn't be fetched and has no licence stated: ideas only |
| [Procedural Boat Collection](https://superhivemarket.com/products/boat-generator) (Blender, GPL) | A realistic small-boat generator with 22 presets in four groups (rowing, sail, motor, work), including a Banks dory and a fishing boat with a wheelhouse | Its hull controls match ours (length, beam, depth, form, deadrise, chines, flare, bow, stern, sheer, **rocker**, **planking**, keel and rudder), which added rocker and lapstrake planking. **Afloat / on the ground** placement settles a boat to its draft. A low-detail switch |
| [Toon Ship Forge](https://superhivemarket.com/products/toon-ship-forge-lowpoly-cartoon-boat-generator) (Blender, GPL) | A flat-shaded low-poly ship generator, about 1,000–2,500 faces a ship, one 100-colour palette in 26 named part groups | Recolouring is a palette lookup, never a rebuild (our roles); a seeded **variation** scalar; themes; fat rounded rub rails read well at low poly. Our budgets fit its range |
| [bpyhullgen](https://github.com/edzop/bpyhullgen/wiki) (Blender, no licence) | A hull generator for boats you can really build, from chine curves; every panel is developable (it unrolls flat) | Hard-chine boats are flat panels: a dory or skiff is 2–3 panels a side, naturally low poly. No code taken (no licence) |
| [Kenney Watercraft Kit](https://kenney.nl/assets/watercraft-kit) (CC0) | About 45 low-poly boats and ships | A style check: simple, chunky, readable from a distance. Ours carry more detail, like our cars do next to Kenney's cars |
| Downeast boat writing ([Maine Boats](https://maineboats.com/node/3699), [WoodenBoat](https://www.woodenboat.com/node/13567), [Boating](https://boatingmag.com/learning-history-downeasters-at-wesmac-custom-boats/)) and the [Calvin Beal 36](https://frontstreetshipyard.com/calvin-beal-42-2/) spec | What makes a lobster boat look like one | Length about 3 × beam; a long sweeping sheer high forward and **low freeboard aft** for hauling pots; the house **just forward of amidships**; generous deadrise amidships, flattening aft; a full-length keel. Calvin Beal 36: 36 ft × 13 ft 9 in, draft 4 ft |
| Dory measurements ([Dory Shop](https://doryshop.com/dories), [Atkin's Pemaquid](https://atkin.mysticseaport.org/Sail/Pemaquid.html), [Banks dory](https://en.wikipedia.org/wiki/Banks_dory)) | Real Banks dories | A flat bottom much shorter than the boat, because the ends rake and flare far out; slab sides with strong flare; a narrow tombstone transom; rocker varies with use. Sizes in the types table |

No open-source boat generator in JS turned up that we could use. The useful ones are Blender
add-ons (GPL), or have no licence. So, as with the cars, we write our own, using their parameter
lists as a checklist.

## Where the new boats are used

1. **Fish pier.** The lobster boat alongside becomes `lobster`. A `tender` or `work-skiff` is
   sometimes tied astern of it or at the float end.
2. **Northeast Colonial boatyards.**
   - The builder's skiffs and dories on sawhorses become `dory`, `peapod` and `work-skiff`.
   - The storage yard gets lobster boats up on jack stands among the yachts (they're hauled
     every winter in Marblehead).
   - The repair shop gets one lobster boat on stands.
3. **Objects tool.** All types are placeable as `boat:lobster` and so on, with paint pickers like
   the cars.
   - A boat placed over water snaps to the water's level and stays afloat when the water level
     changes.
   - A boat placed on land stands on jack stands, or on a trailer (a choice in the panel).
4. **Export.** Each placed boat resolves to `resolved.boat = {type, palette, stand}`, like
   `resolved.vehicle`, and its triangles go into `blockout.glb`.
5. **Not in this plan:** a **mooring field** generator (rows of lobster boats on moorings in the
   harbour). It's the obvious next step once boats can float on their own; see the last section.

## How it gets built

| Phase | Work | Check |
|---|---|---|
| **A: the hull and the module** | `boats.js` with the lofted hull, the colour roles, the cache, `emit()` matching the car sink contract, and the waterline frame; the `lobster` and `work-skiff` types; the yard prop gains `model`, and `view3d` emits it when it has one (the old code stays for the yacht styles); the fish pier switches over | Headless: every type at its min, middle and max size builds finite triangles; the hull is closed (no gaps between the topsides, transom and stem); the waterline is at y = 0 and the keel at −draft. Browser: screenshots at the pier, side on and from astern |
| **B: gear and the rest of the types** | wheelhouse glass, mullions, mast and electronics, hauler and davit, gear from a seed, buoys in owner colours, riding sail; then `lobster-small`, `dory`, `peapod`, `tender`; the `lite` build | Screenshots of each type in close-up; triangle counts within budget; a full boatyard holds its frame rate (fps in the stats line) |
| **C: yards, placing and export** | boatyards use the new small boats and put lobster boats on stands; the Objects tool can place boats (afloat or on stands); the export carries them; migration (yard boats pick a model again) | Regression set; place a boat on the water and on land in the browser; export and check `resolved.boat` and the glb |
| **D (optional): the yacht styles** | the sailboat, cabin cruiser and winter wrap move into `boats.js`, and the inline code is deleted | The boatyard tests (`ot5` and others) show no change in layout, only in the look |

## Questions

1. **The types.** Are the six above the right fishing fleet for your coast? (Lobster boat, small
   lobster boat, work skiff, dory, peapod, tender.) Should anything be added, such as a dragger or
   an older wooden lobster boat with a trunk cabin?
2. **A Boat Designer.** Should there be one, like the Vehicle Designer, with sliders over the spec
   (length, freeboard, wheelhouse length, flare) and fitted gear? The spec is laid out to allow it,
   but I'd leave it out of this plan unless you want it now.
3. **A mooring field.** Should that be the next phase after C: a harbour tool that fills a stretch
   of water with boats on moorings, facing into the wind?
