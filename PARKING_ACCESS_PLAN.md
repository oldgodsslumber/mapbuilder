# Parking lots that join the road

Status: **built** (2026-12-13): phases A, C and D, in `js/access.js`. Phase B (drawing aprons
and curb cuts) is **dropped**: the user decided ways in are data for traffic only. Decisions: data
only; reach 12 m; hand overrides wanted.

## As built

- **`js/access.js`** provides `MB.access.list()`, `.lot(s)`, `.lotEntries(s)`, `.corridor(s, e)`,
  `.atOf(s, x, y)` and `.summary()`.
  - Everything is derived and cached per document change.
  - On Marblehead, the whole list (233 places) builds in about 8 ms.
- **Painted lots.** The ways in are worked out in three steps:
  1. Painted paving the lot touches that itself reaches a road within 1.5 m comes first. The
     clubhouse lot comes in over the asphalt drive painted beside it.
  2. Otherwise, the run of outline in reach of one turnable road wins. Turnable means not a
     highway, ramp or roundabout ring. Runs are scored by distance, road rank and length, and
     kept 10 m clear of junctions.
  3. A second entry is added when the run spans more than 60 m along the road.
- **Stalls.** `surfaces.js` leaves out any stall that stands across an entry's corridor: 6.5 m
  wide, running about 6 m into the lot. The clubhouse lot went from 46 stalls to 43.
- **Aisle graph.** A 3 m lattice in the lot's frame over drivable ground (inside the lot and not
  in a stall), with 8-way links. Each stall hooks on from just in front of its mouth, and each
  entry from its inner point. `unreached` counts the stalls no entry leads to.
- **Business lots, works yards, driveways and parking garages** report into the same list:
  - entries carry the road `s` and side, worked out on their frontage road;
  - lanes come from the hotel loop's in/out;
  - a yard's loading docks count as `kind: 'dock'` spaces;
  - a garage's capacity is floor area × floors ÷ 28.
- **Overrides** are stored as `surface.access: [{at, lanes}] | 'none'`, with `null` meaning
  worked out. In the panel, for a single selected lot:
  - each way in is listed with its road and drive length, a Both / In / Out picker and ×;
  - **Add a way in** waits for one click on the lot's edge (right-click cancels), using
    `V.pickOnce` in `view.js`;
  - **No way in** and **Work them out** buttons.

  The selected lot shows its ways in as yellow arrows in 2D.
- **Export.** `world.json` gains `access`.
- **Found on the way:** Coastal New England houses on small corner lots came out with no footprint
  at all. `B.computeFootprint` now retries with half the setbacks, then with almost none, before
  giving up.

Every parking lot should have a way in from a road, and the map should record it, so that cars
can drive in and park once traffic is added. Today most lots are joined to a road only by being
next to one.

## What there is now

| Parking | Where it's made | Joined to the road? |
|---|---|---|
| **Painted parking lot** (`surfaces`, kinds `parking` / `parking-concrete`) | `surfaces.js` `S.parking()` stripes it: stalls round the edges, double rows in the middle; an edge that touches other paving is left open | **No.** Nothing ties it to a road. Marblehead's clubhouse lot (46 stalls) runs to 1.6 m from the road, under the sidewalk: no curb cut, no apron, no record of a way in |
| **Business lot** (`furniture.js` `F.pad`, for B.PADS characters and designs with `parking`) | stalls, aisles, a walk, entries | **Partly.** `entries` cut through the planted strip, and the 3D view draws an apron and curb cut to `lot.frontageSegment`. But the entries are positions along the lot's own front (u ranges), not points on the road |
| **Works yard** (`F.yard`) | a truck court, a gate, docks | **Partly.** A gate on the frontage; nothing records which road it's on, or where along it |
| **House driveway** (`F.dress`) | drive and walk to the frontage road, `s` = where along the road | **Yes, nearly.** It has the segment and the distance along it |
| **Street parking** (`roads.js`) | stalls along the kerb | **Yes.** They're part of the road |

So the road network knows nothing about where cars leave it.

## The idea: every lot gets **access points**, and they're worked out, not stored

An access point is where a driveway meets a road. Like the stalls, it's derived from the map: you
draw the lot, and its way in is worked out and drawn. When you move the lot or the road, it
follows. Nothing new is saved unless you override it.

```
   road  ══════════════════════════════════════════════
   kerb  ────────┐        ┌───────────────────────────    <- curb cut, apron at sidewalk height
   walk  ░░░░░░░░│ apron  │░░░░░░░░░░░░░░░░░░░░░░░░░░░
                 │ ↓ ↑    │                                 <- the access: in and out, one lane each
         ┌───────┘  ⋮     └──────────────────┐
         │ ▯▯▯▯▯▯▯  ⋮  ▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯  │
         │ · · · · · ⋮ · aisle · · · · · · · │   ⋮ ·  the aisle graph: entry -> aisles -> each stall's mouth
         │ ▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯▯  │
         └───────────────────────────────────┘
```

### 1. Finding the way in (painted lots)

1. **Candidates:** the lot's edges within reach of a road, up to 12 m from the carriageway edge,
   on any road type that allows access. Highways and ramps don't; streets, collectors, alleys and
   dirt roads do.
2. **Choosing:** the edge nearest the road wins, then the busier road (a street before an alley).
   A lot more than about 60 m along the road gets a **second entry**, as a business lot does, so
   cars can come in at one end and leave at the other.
3. **Where along the edge:** at the end of an aisle, so the entry lines up with a driving lane and
   not with a stall. Kept clear of road junctions (at least 10 m back) and of the ends of the edge.
4. **The opening:** the stalls in the way are left out, as the existing "open edge" rule already
   does for other paving. The entry is 6.5 m wide for two-way, 3.5 m for one lane.
5. **Already joined:** if the lot touches painted paving that touches a road (a painted driveway),
   that paving is the way in, and nothing is added.
6. **No road within reach:** the lot is flagged "no way in": a small warning mark in 2D and a line
   in its panel. Nothing is drawn.

### 2. Drawing it

- In 2D and 3D: an asphalt **apron** from the lot edge to the kerb at sidewalk height, with a curb
  cut and a lip down to the road. This is the code business-lot entries already use (`curbLip`),
  so the two will match.
- If the lot stands back from the road (up to the 12 m reach), a short **access drive** runs to
  the kerb.
- Arrows painted on two-way entries.

### 3. Recording it for traffic: one list, every kind of parking

A single function serves every kind of parking, so traffic code never needs to know about each
one:

```
MB.access.list() -> [{
  id,                         // 'sf7eyk6f', or 'pad:<building>', 'yard:<building>', 'drive:<building>'
  kind: 'lot' | 'pad' | 'yard' | 'driveway' | 'garage',
  entries: [{ seg, s,         // the road segment, and the distance along it (as roads.js measures)
              side,           // which side of the road (+1 / -1), so a car knows if it must turn across traffic
              kerb: [x, y],   // where the entry meets the kerb
              inner: [x, y],  // where it meets the lot
              lanes: 'both' | 'in' | 'out', width }],
  aisles: { nodes: [[x, y]], edges: [[i, j]] },   // the driving lanes inside the lot
  spaces: [{ at: [x, y], deg, mouth: [x, y], node }],   // each stall and the aisle node it opens onto
  capacity                    // number of spaces
}]
```

- **Painted lots:** all of it is worked out in step 1. The aisles come from the striping, which
  already knows them (the `az` strip in front of each stall).
- **Business lots and works yards:** they already have their entries, aisles and stalls. They just
  report them through `MB.access` with the road position added: `seg` is their
  `frontageSegment`, and `s` comes from projecting the entry onto the road.
- **House driveways:** one entry and one or two spaces.
- **Parking garages:** one entry at the street; capacity estimated from floors × floor area.
- **Not now:** routing itself (path finding, cars moving). That's the traffic work later. This only
  makes sure every parking place can be reached, and says how.

### 4. Overrides (only if wanted)

- Click an entry to **move** it along the edge, **delete** it, or **add** another.
- Saved on the lot as `access: [{at: <distance round the outline>, lanes}]`, or `access: 'none'`.
  Without it, everything is worked out.

## How it gets built

| Phase | Work | Check |
|---|---|---|
| **A** | `MB.access` with painted lots: finding the entries, the opening in the stripes, the aisle graph and the space→node links; the "no way in" flag | Headless: on Marblehead's copy, the clubhouse lot gets an entry on ssrmozu, every space links to an aisle node, and the graph connects every node to an entry; a lot far from any road is flagged |
| **B** | Drawing: aprons, curb cuts and access drives in 2D and 3D, sharing the business-lot code | Screenshots of the clubhouse lot; regression set |
| **C** | Business lots, works yards, driveways and garages report through `MB.access`; export carries `world.json` `access` (derived) for the game | Every pad and yard on the test maps has an entry with a road position; export check |
| **D** | Overrides (move, add, delete entries) | Browser test of the handles; undo |

## Questions

1. **Draw the way in, or only record it?** Should the curb cut and apron appear on the map
   (recommended: you see where cars go in), or should it stay data for traffic for now?
2. **Reach.** Is 12 m from the road the right limit for drawing an access drive automatically?
   Beyond that you'd paint a driveway yourself.
3. **Overrides (phase D).** Wanted now, or only if the automatic entries end up in the wrong place?
