# Trucking places: areas inside and out

Status: rules, layouts and plan sheets only (2026-12-29). Not loaded by the app. New and re-zoned buildings only, once approved.

- `js/truck-rules.js` holds the sizes, the kinds of area and which type of building is which kind.
- `js/truck-carve.js` lays out a lot and its floors from a seed.
- `node tests/truck-plans.mjs` checks 200 lots of every kind. `node tests/truck-plans.mjs <folder>` draws the sheets.
- `js/dock-rules.js` is shared with the warehouses. The door spacing comes from there.

## What is covered

| Kind | Building types | Lots | Ways it can be laid out |
|---|---|---|---|
| Distribution center | `distribution-center` (US packs) | 140–210 x 104–140 m | docks behind, in front, on both sides |
| Distribution center, Japan | `rjr-distribution`; `distribution-center` in Okinawa | 60–124 x 55–84 | in front, at the side, behind |
| Logistics shed, Japan | `rjr-logistics` | 38–60 x 50–60 | in front, at the side |
| Truck terminal | `chb-truck-terminal` | 44–130 x 58–72 | in front, at the side, both sides, behind |
| Delivery depot, US | `ne-delivery-depot` | 40–98 x 50–64 | behind, at the side, in front |
| Alley dock building | `chl-loading-dock` | 12–18 x 28–33 | bays on the alley, bays on the street, a way through |
| Delivery depot, Japan | `tkr-depot` | 12–17 x 17–23 | bays inside, doors on the forecourt, a side yard |
| Back-street depot, Japan | `tke-depot` | 7.6–9.4 x 13–16 | truck bay in front, hand carts in front |
| Loading building, Japan | `tkm-service` | 11–15 x 17–20 | two bays, one bay and a coffee stand |
| Mail terminal, Japan | `tkm-mail-terminal` | 33–68 x 37–44 | truck yard behind or at the side, under the floors above |
| Multi-story logistics center | `tkb-logistics` | 67–134 x 53–58 | round ramp to a truck deck on every floor, or freight elevators |

Floors above the first repeat one layout; only the top floor differs.

## What must hold

- Nothing overlaps, no floor or ground is left over, at most a fifth of a lot is only planted.
- Every room is reached on foot; every floor has a restroom; no way out goes through a closed room.
- A truck drives from the gate to every dock, round the parked ones, and has clear ground in front of each to swing.
- On the street or alley kinds a truck at the dock stands clear of the street.
- Stairs and elevators stand on the ones below. The visitors' door opens on an office or a counter.

## Sizes and where they come from

- Dock doors 12 ft (3.66 m) apart [1][2]; standard trailer 53 x 9 ft [2].
- Truck court 120 ft (36.6 m) at least for semi-trailers [3]. One guide's worked example for a 75 ft rig is 165 ft [4], so ours is the tight end.
- A small terminal has about ten doors [2]. A real one for 40 doors is about 19,000 sq ft: 15,000 of dock and 4,000 of offices [5]. **So:** offices take about a fifth.
- A narrow rectangle is best for a small or middling terminal [6]. **So:** terminals stay 9 to 31 m deep.
- A cross-dock is only as deep as a staging strip on each side and a way between [7].
- Delivery stations keep vans on the lot and take a few trailers, mostly at night [8].
- Japan: 5.5 m clear height, 1.5 t per square meter [9]; berths on both sides on the ground floor and on one side above [10]; twin ramps in the large ones [11]; 3.2 m of height lets a 2-ton truck in [12].
- **Ours, not looked up:** the court depths for box trucks and Japanese trucks, room sizes, parking counts, the 27 m ramp (small for 10-ton trucks; the lots hold no more).

Distribution centers come out at about 130 to 200 m long, well under many real ones.

Sources: [1] [Dock design guide](https://www.bluegiant.com/architects/planning-and-design/door-size/) · [2] [LTL layout, Georgia Tech](https://www2.isye.gatech.edu/~jjb/papers/ltl-layout.pdf) · [3] [Loading dock guide](https://www.linklogistics.com/news-insights/industrial-real-estate-101/what-is-a-loading-dock-a-guide-to-types-configurations-and-key-features/) · [4] [Loading dock design](https://www.ritehite.com/en/am/news/2012/blog/loading-dock-design-pt2) · [5] [Baton Rouge terminal](https://www.supplychain247.com/article/old-dominion-baton-rouge-louisiana-freight-facility/old_dominion_freight_line) · [6] [The best shape for a crossdock](https://pubsonline.informs.org/doi/10.1287/trsc.1030.0077), by way of summaries · [7] [Shape of a distribution center](https://roboticsandautomationnews.com/2026/11/20/how-your-flow-model-decides-the-shape-of-a-distribution-center-building/107374/) · [8] a California planning filing for a delivery station, read in search results only · [9] [Kawagoe center](https://esr.com/our-portfolio/japan/kawagoe-distribution-centre) · [10] [Akishima project](https://constructionreviewonline.com/glp-akishima-project-glp-japan-develops-major-data-centre-and-logistics-campus-in-tokyo/2/) · [11] [Zama center](https://www.obayashi.co.jp/en/works/detail/work_2773.html) · [12] [Ministry of Land guidance](https://www.mlit.go.jp/common/001198147.pdf). All were read as search summaries, not page by page.

## Left to others

- **Warehouses (the other plan):** `dcd-freight-warehouse` (six floors of storage), `tke-goods-shed`, the tilt-ups, the US `warehouse`.
- **Depots family, later:** `tkr-rail-depot` (trains), `nyo-bus-depot`, `okn-bus-depot`, `rjy-road-depot` (snow plows), ferry terminals.
- **Utilities, later:** `tke-exchange`, `okc-tank-farm`. No type is a container yard.

## To join before building in 3D

`js/dock-rules.js` cuts trucks to about 60% (a 12.4 m trailer, a 24 to 30 m court). The trucking places use true size (16.2 m, 36.6 m), because their lots hold it. One size must be picked, since the same vehicle pack will park at both.
