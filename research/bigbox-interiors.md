# Big-box interiors: research notes (2026-12-21)

Raw findings for the procedural big-box interiors. Metric first, imperial in parentheses. Every bullet carries its source.

Tags:
- **(snippet)**: the page refused automated reads, so the figure comes from a search-result excerpt.
- **(derived)**: my own arithmetic from sourced numbers.
- **UNSOURCED**: no source found. Treat it as a placeholder.

## 0. Scale check: our box is not a real big box

- **Our footprint:** 40–54 m × 34–48 m, which is 1,360–2,592 m² (14,600–27,900 sq ft) (derived).
- **"Big box" means more than about 4,650 m² (50,000 sq ft).** Superstores reach about 16,500 m² (178,000 sq ft). https://www.shopify.com/enterprise/blog/big-box-retailer
- **Real average sizes:**

  | Format | Average size | Source |
  |---|---|---|
  | Target | ~11,670 m² (125,600 sq ft). Derived from 1,995 stores and 250.5 M sq ft. | https://corporate.target.com/investors/annual/2025-annual-report/10-k-report/10-k-part-i/item-2-properties |
  | Home Depot | ~9,660 m² (104,000 sq ft) enclosed, plus ~2,230 m² (24,000 sq ft) garden | https://p2pi.com/retailers/home-depot (snippet) |
  | Lowe's | ~10,400 m² (112,000 sq ft) selling, plus ~2,970 m² (32,000 sq ft) garden | https://corporate.lowes.com/sites/lowes-corp/files/2026-04/lowes-fact-sheet-2026.pdf (snippet) |
  | Costco | ~13,560 m² (146,000 sq ft); range 6,780–21,800 m² | https://www.damotech.com/blog/costco-warehouse-strategy (snippet) |
  | Supermarket | 3,944 m² (42,453 sq ft) | https://www.fmi.org/our-research/supermarket-facts |

- **What fits our size:**
  - Target small format averages ~3,720 m² (40,000 sq ft); the smallest is 1,190 m² (12,800 sq ft). https://corporate.target.com/news-features/article/2018/07/small-format-stores
  - Walmart Neighborhood Market averages ~3,720 m² (40,000 sq ft). https://www.cnbc.com/2016/10/05/target-is-chasing-wal-mart-with-its-smaller-stores-but-using-a-different-playbook.html
  - The DOE "Stand-alone Retail" reference building is 2,319 m² (24,962 sq ft) on one floor. That is almost exactly our box. https://www.energy.gov/cmei/buildings/commercial-reference-buildings
- **Consequence:**
  - Our boxes are about 1/4 to 1/10 of the real floor area.
  - Compress the department count and lane count; do not shrink aisle and fixture sizes. This matches the "GTA scale" rule: true-size parts, fewer of them.
  - A supermarket at our size is a small-to-mid store, about 35–65% of the average (derived).

## 1. Which kind is most common

US store counts, national (not suburban-only):

| Kind | US stores | Source |
|---|---|---|
| Supermarket | 45,575 | https://fmi.org/our-research/food-industry-facts |
| General merchandise: Walmart | 3,562 Supercenters + 352 discount stores + 672 Neighborhood Markets (Oct 31, 2025) | https://corporate.walmart.com/about/location-facts/united-states |
| General merchandise: Target | 1,995 | Target 10-K Item 2 (link above) |
| Home improvement: Home Depot | 2,035 US | https://ir.homedepot.com/~/media/Files/H/HomeDepot-IR/2025/q4-2025-store-map.pdf |
| Home improvement: Lowe's | 1,759 | https://corporate.lowes.com/sites/lowes-corp/files/q4-2025-10-k.pdf (snippet) |
| Warehouse club: Costco | 629 in the US and Puerto Rico | https://investor.costco.com/news/news-details/2025/Costco-Wholesale-Corporation-Reports-Fourth-Quarter-and-Fiscal-Year-2025-Operating-Results/default.aspx |
| Warehouse club: Sam's Club | 601 | Walmart location facts (link above) |

- **Ranking:**
  1. Supermarket: about 45.6 k stores, about 7× the next kind. This is the default big box.
  2. General merchandise: about 6.6 k.
  3. Home improvement: about 3.8 k.
  4. Warehouse club: about 1.2 k.
- **Suggested roll weights (derived):** supermarket 0.60, general merchandise 0.20, home improvement 0.12, warehouse club 0.08. The suburban-only split is UNSOURCED.

## 2. Shared rules (all four kinds)

### Code and accessibility
- **Public aisles:**
  - Group M (mercantile) public aisles must be at least 0.91 m (36") clear.
  - Nonpublic aisles serving fewer than 50 people may be 0.71 m (28").
  - https://codelibrary.amlegal.com/codes/newyorkcity/latest/NYCadmin/0-0-0-174005 (IBC text as adopted by NYC) (snippet)
- **Aisle accessways and dead ends:**
  - Aisle accessways inside a merchandise pad: at least 0.76 m (30").
  - Common path of travel: at most 9.1 m (30 ft) from any point in the pad.
  - Same NYC/IBC source (snippet).
- **ADA checkout aisles:**
  - Checkout aisle width: at least 0.91 m (36").
  - Counter height: at most 965 mm (38").
  - Accessible aisles required:

    | Checkout aisles | Accessible aisles required |
    |---|---|
    | 1–4 | 1 |
    | 5–8 | 2 |
    | 9–15 | 3 |
    | 16+ | 3 plus 20% of the extra aisles |

  - https://www.access-board.gov/ada/chapter/ch09/ and https://www.corada.com/documents/2010ADAStandards/227-2
- **Sprinklers are required everywhere.**
  - Group M buildings over 1,115 m² (12,000 sq ft) need sprinklers, and every one of our boxes is bigger than that.
  - Storage above 3.66 m (12 ft) brings warehouse-grade protection: rack and high-pile rules.
  - High-hazard goods (tires, Group A plastics, flammable liquids, idle pallets) count as high-piled above 1.83 m (6 ft).
  - https://www.csemag.com/?p=5158
- **ESFR sprinklers:**
  - ESFR heads (K14, K17, K25) avoid in-rack sprinklers, smoke vents and draft curtains.
  - Rack flue spaces are 152 mm (6") transverse when storage is up to 7.6 m (25 ft).
  - Racks are at least 1.07 m (3.5 ft) from other storage.
  - Double-row racks are at most 3.66 m (12 ft) deep overall.
  - https://www.csemag.com/?p=5158
- **What a viewer sees:** pendant ESFR heads on a grid right under the deck.
  - Visible gaps between rack rows (the flue spaces).
  - Nothing stacked within about 0.46 m (18") of the heads. The 18" figure is the common NFPA clearance and is UNSOURCED here.

### Entry
- **Decompression zone:** keep the first 1.5–4.6 m (5–15 ft) inside the doors clear of key merchandise. https://bumbeelabs.com/insights/decompression-zone-store-entrance/ and https://www.smartsheet.com/store-layout (snippet)
- **Vestibule:** double automatic sliders with a cart corral between them. UNSOURCED; this is an observed convention.

### Ceiling and services
- **Structure:**
  - Home Depot uses square steel tube columns, 178–203 mm (7–8"), about 7.9 m (26 ft) tall, on a 12.2 × 15.2 m (40 × 50 ft) grid.
  - Roof girders sit on the column caps.
  - The columns are chosen to survive forklift hits.
  - https://steeltubeinstitute.org/wp-content/uploads/2020/05/STI-CaseStudyHomeDepot.pdf
  - Our 7.5 m deck matches this class of building. Use a column grid of about 12 × 15 m.
- **High-bay LEDs:**
  - Spacing is 0.6× mounting height (recommended) to 0.9× (maximum) for even light. https://hi-hyperlite.com/blogs/comprehensive-guides/high-bay-spacing-ratios-uniformity-glare-control
  - Wide-beam fixtures go to 1.0–1.5×. https://hi-hyperlite.com/blogs/comprehensive-guides/linear-high-bay-spacing-layout-guide
  - Warehouse-style retail targets 540–810 lux (50–75 fc). This is a vendor figure. https://www.ledlightingsupply.com/blog/buyers-guide-to-high-bay-lights (snippet)
  - **For us (derived):** hang fixtures at about 6.5–7.0 m and space them about 4–6 m. Over racking, run linear fixtures along the aisle centerlines.
- **Skylights:** the Costco prototype has 200+ skylights covering about 6% of the roof. https://mg2.com/?p=2339 (snippet)
- **HVAC:**
  - The DOE stand-alone retail prototype uses packaged single-zone rooftop units. https://www.pnnl.gov/main/publications/external/technical_reports/PNNL-26949.pdf (snippet)
  - The unit count per area is UNSOURCED. A vendor rule of thumb of 1 ton per 23–33 m² (250–350 sq ft) for retail was found but could not be verified.
  - **Placeholder (derived from that rule):** a 2,000 m² box needs about 60–90 tons, which is about 4–8 rooftop units of 10–15 tons.
  - Supply ducts run exposed under the deck. UNSOURCED.
- **Drop signage over aisles:** UNSOURCED.
  - No numeric source was found for heights or sizes.
  - Home Depot locates products by aisle and bay, with bays about every 2.4 m (8 ft). https://medium.com/@jmschwarting/the-home-depot-app-c1949e52048c (snippet) and https://www.homedepot.com/c/ai/find-everything-you-need-inside-the-home-depot-store/9ba683603be9fa5395fab901c3a65572
  - Every rack aisle should carry an aisle-number sign at its main-aisle end.

### Back of house
- **Share of the building:**
  - Backroom fell from about 30% of the store in the 1970s to 15% or less today. https://retailwire.com/discussion/ghq-order-in-the-backroom (snippet)
  - Grocery: 10–15% in legacy stores, 20%+ in new omnichannel formats. https://foodtradenews.com/2026/01/29/opinion/ (snippet)
  - UK supermarkets: 25–40% of gross area. https://www.building.co.uk/cost-model-supermarkets/1029095.article (snippet)
  - A common reporting example has selling space at 70% of the gross area. https://www.mit.edu/course/4/4.293/!Phoenix/Research/BizStats/BizStats%20-%20Sales%20per%20foot%20%26%20Sales%20per%20Store%20-%20Retail%20Stores.pdf
  - **Use (derived):**

    | Kind | Back of house |
    |---|---|
    | General merchandise | 15% |
    | Supermarket | 20–25% (prep rooms and coolers add to the backroom) |
    | Home improvement | about 8% (overstock lives up in the racks) |
    | Warehouse club | about 5% (no stockroom; the racks are the stockroom) |

- **Loading dock:**
  - Dock height 1.22–1.32 m (48–52"). https://www.bluegiant.com/getmedia/367f0058-ec36-41ba-b0c2-93afb9367d51/Blue-Giant-Dock-Design-Guide-2026.pdf (snippet)
  - Dock doors 2.74–3.05 m (9–10 ft) high. https://www.bluegiant.com/architects/planning-and-design/door-size/
  - Doors about 2.44 m (8 ft) wide. https://mhi.org/downloads/industrygroups/lodem/dock_planning_101.pdf (snippet)
  - The dock goes on the rear wall, opposite the customer entry. That placement is UNSOURCED as a rule but universal in observed stores.
- **Compactor and baler:** UNSOURCED. A cardboard baler and a trash compactor chute sit beside the dock.
- **Break room, offices, sales-floor doors:** UNSOURCED.
  - Double swing or impact doors with vision panels between the sales floor and the stockroom.
- **Pharmacy location and restocking:** pharmacies sit at the back partly because they adjoin a back room for restocking. https://www.mentalfloss.com/article/618482/reason-pharmacies-are-in-back-of-stores
- **Customer restrooms:** UNSOURCED. Sources conflict.
  - Walmart pages say "near customer service" (low-quality pages).
  - Grocery anecdotes say "at the back".
  - Suggested rule: general merchandise and club put restrooms at the front by customer service; supermarket and home improvement put them at the back corner by the stockroom door.

### Checkouts (shared hardware)
- **Staffed checkstand:**
  - Belt 1.5–2.5 m; total length 3.5–4.46 m (11.5–14.6 ft). https://www.wanzl.com/Downloads/Prospekte/Retail/1641_Standard-cash-desk_EN.pdf (snippet)
  - A tandem counter is 2.5–2.95 m long, 1.25 m wide and 0.97 m high. https://itab.com/products-and-services/products/retail-technology/belted-checkout-solutions/checkmate-tandem (snippet)
  - Scanner surface 0.86–0.91 m (34–36") high. https://laundry.manualsonline.com/manuals/mfg/psc/8500.html?p=31 (snippet)
  - ADA counter maximum 965 mm (38").
- **Self-checkout (NCR SelfServ):**
  - Units are 0.84 m (33") wide.
  - Length depends on the bagging option: 0.55 m (21.5") core only, 1.25 m (49") with 1 bag, 2.56 m (101") with 2 bags.
  - Cabinet 1.36 m (53.5") high. The lane light pole reaches 3.07 m (121").
  - Remote attendant stand: about 1.02 × 0.61 m (40 × 24").
  - Leave at least 0.3 m (1 ft) between back-to-back lanes. Keep the attendant stand in view of every lane.
  - Meijer equipment sheet with the NCR site-prep guide: https://static.meijer.com/store/drawings/CK128.pdf
- **Lane spacing:**
  - Leave at least 4.6 m (15 ft) of queuing space at staffed lanes. https://www.itretail.com/blog/floor-plan-for-grocery-store
  - Self-checkout "courtyards" are 4.0 m (13 ft) or more between pods. https://www.supermarketnews.com/grocery-marketing/effective-self-checkout-merchandising-drives-impulse-sales (snippet)
  - Garden-center checkouts are 2.1 m (7 ft) apart. https://lgrmag.com/?p=13393 (snippet)
  - **Lane pitch (derived):** checkstand 1.25 m wide plus a 0.91 m customer aisle gives about a 2.2 m center-to-center pitch.

## 3. General merchandise discount store (Target / Walmart style)

- **Layout:**
  - A racetrack: one main loop aisle around the store, with cross-aisles through the center and along the perimeter.
  - Target introduced it in 1975 and still uses it. https://www.retailcustomerexperience.com/news/target-offers-a-look-at-its-store-design-philosophy/
- **Pharmacy:** at the back or along the side, so shoppers loop past the front end.
  - Target moved pharmacies to about halfway between the back corner and the front end. https://retailpedia.miraheze.org/wiki/Target/Decor_packages (fan wiki)
  - General rule: https://www.pbahealth.com/the-essential-guide-to-retail-pharmacy-layouts/
- **Service and pickup:** newer Walmarts have a central service corridor near the front for pickup, returns and online services. Their pharmacy has a health room and drive-thru, and the vision center has several service areas. https://corporate.walmart.com/news/2025/04/30/walmart-opens-next-generation-supercenter-as-part-of-broader-national-growth-strategy
- **Department order:** UNSOURCED as a fixed sequence.
  - Common pattern: seasonal and dollar spot at the entry; apparel on one side; home, toys and electronics along the back; health and beauty plus pharmacy on the other side; grocery cases along the back or side wall.
- **Racetrack width:** UNSOURCED for big-box numbers.
  - A small-retail guide gives main aisles of 1.2–1.8 m (4–6 ft) and secondary aisles of 0.9–1.2 m (3–4 ft). Big boxes are visibly wider. https://www.storesupply.com/customer-connection/store-aisle-planning-traffic-flow-guide
  - Suggested values: racetrack about 3.0–3.7 m (10–12 ft), cross-aisles about 2.4 m (8 ft), gondola aisles about 1.8–2.1 m (6–7 ft).
- **Gondolas:**
  - Sections are 0.61 / 0.76 / 0.91 / 1.22 m (24 / 30 / 36 / 48") wide, measured center to center.
  - Deck (base shelf) depths are 13–31" in 3" steps (0.33–0.79 m).
  - Heights run 72–96" (1.83–2.44 m) in 6" steps.
  - The base is 203 mm (8") high, or 152 mm (6") for the low base.
  - The double-sided run depth is deck + upright + deck.
  - https://lozier.com/wp-content/uploads/Catalog/Lozier-Catalog.pdf (snippet)
  - Standard heights are 48 / 54 / 72 / 84" (1.22 / 1.37 / 1.83 / 2.13 m), with 5–7 shelves at 72–84". https://txstorefixtures.com/gondola-shelving-buying-guide/
- **Use:**
  - 1.22 m sections.
  - 1.37 m (54") gondolas in apparel-adjacent and front sightline zones.
  - 1.83 m (72") as the main line.
  - 2.13 m (84") on the perimeter walls.
  - End caps on every run end that faces a main aisle. End-cap placement at aisle intersections is from storesupply (link above).
- **Apparel:**
  - Round racks are 0.91 or 1.07 m (36 or 42") across and 1.22–1.68 m (48–66") high. https://www.homedepot.com/p/Econoco-42-in-W-x-66-in-H-Round-Chrome-Steel-Clothes-Rack-K57WD/305505568
  - Four-way racks are 1.08 × 1.08 m (42.5") with 0.41 m (16") arms and stand 1.22–1.83 m (48–72") high. https://www.webstaurantstore.com/econoco-42-1-2-x-42-1-2-x-72-matte-black-metal-4-way-garment-rack-with-4-straight-arms/317K85MAB.html
  - Keep 0.76 m (30") accessways between racks (IBC, above).
- **Food:** a small grocery uses reach-in door cases along the back or side wall (fixtures in §6).

## 4. Home improvement (Home Depot / Lowe's style)

- **Building:**
  - Home Depot: about 10,220 m² (110,000 sq ft) under roof plus 1,860 m² (20,000 sq ft) of outdoor garden.
  - Columns stand about 7.9 m (26 ft) tall on a 12.2 × 15.2 m grid.
  - Forklifts move product through the store, and the columns are built to take hits from them.
  - https://steeltubeinstitute.org/wp-content/uploads/2020/05/STI-CaseStudyHomeDepot.pdf
  - Lowe's garden center averages about 2,970 m² (32,000 sq ft) (fact sheet above).
- **Garden center:**
  - It has its own cashier, so garden shoppers need not enter the main store. https://www.businessinsider.in/First-we-went-to-a-suburban-Home-Depot-in-Westchester-New-York-//slideshow/66516429.cms (snippet)
  - Garden-center aisles are at least 1.83 m (6 ft), with one main aisle of 3.66 m (12 ft). https://gardencentermag.com/article/how-to-improve-store-layout-and-increase-aisle-space-for-customers (snippet)
  - **Use:** a fenced yard on one end wall with its own checkout, at about 15–20% of the building footprint. The ratio comes from the 20–32 k sq ft against 104–112 k sq ft figures above; at our scale, put it outside the box.
- **Pallet racking (the visual signature):**
  - Standard bay widths: 2.44 / 2.74 / 3.05 / 3.66 m (96 / 108 / 120 / 144"). A 96" beam holds two 48 × 40" pallets; a 144" beam holds three.
  - Frame depths: 1.07 or 1.22 m (42 or 48").
  - Uprights: 76 × 76 mm (3 × 3").
  - Beams adjust in 51 mm (2") steps.
  - Starter frames: 2.44 / 3.05 / 3.66 m (96 / 120 / 144") high. https://www.uline.com/Product/Detail/H-6195/Pallet-Racks/Pallet-Rack-Starter-Unit-96-x-42-x-144
  - Build-your-own racks run to 4.88 m (16 ft). https://www.mcmaster.com/pallet-shelving (snippet)
  - Aisles are split into numbered bays of about 2.4 m (8 ft), which matches the 96" beams (Medium post above).
  - Merchandise sits on the low levels and overstock above. That is standard selective-rack retail use. https://www.interlakemecalux.com/warehouse-racking/pallet-racking (snippet)
  - **Use (derived):**
    - 1.07 m-deep frames, 2.44 m bays.
    - Double-row back-to-back with a 152 mm flue, so about 2.3 m overall.
    - Beam levels at about 0.15 m (deck or floor), about 1.8–2.0 m (top of shopping height), then overstock at about 3.4 m and about 4.9 m.
    - Top of rack about 5.5–6.0 m. This stays under the 7.5 m deck with clearance for the sprinkler heads.
    - Orange or blue uprights with wire decking.
- **Rack aisles:** UNSOURCED for Home Depot or Lowe's specifically.
  - Forklift aisles in racking are commonly about 3.66 m (12 ft). https://damotech.com/blog/how-to-plan-a-safe-and-efficient-racking-layout-for-warehouse (vendor; snippet)
  - **Use:** 3.0–3.7 m between rack runs, plus one about 4–5 m main power aisle from front to back.
- **Department order:** UNSOURCED.
  - Common pattern: lumber and building materials on the far side, usually with a separate pro and lumber door.
  - Garden on the other end.
  - Paint, flooring, kitchen and bath, and appliances along the front or sides.
  - Hardware, tools and electrical in the center.
  - Bins and pallets go mid-aisle and at aisle ends. https://bizfluent.com/info-8594937-lowes-competitive-advantages.html
- **Falling stock:** a known hazard and a source of lawsuits. Racks need overstock shrink-wrap and pallet nets or ties. https://sprawl-busters.com/uncategorized/home-depot-found-negligent-in-falling-merchandise-case (snippet)
- **Restocking:** done at night, replacing the old "forklift obstacle course" (same source).

## 5. Warehouse club (Costco style)

- **The racks ("the Steel"):**
  - Numbered steel rack rows about 4.57 m (15 ft) high.
  - Shrink-wrapped overstock sits on the upper levels; shoppable pallets on the floor or lowest level.
  - Forklifts drop pallets to the floor.
  - Some jurisdictions require sprinklers built into the racks.
  - https://www.harvarddesignmagazine.org/?p=3285
- **Supply and floors:**
  - Product is cross-docked from depots and stored in the store's own pallet racks. https://www.mmh.com/article/shipping_pallets_costco_says_a_better_pallet_really_is_well_better/Packaging
  - Floors are exposed concrete. https://www.damotech.com/blog/costco-warehouse-strategy (vendor)
- **Pallets:**
  - 1.22 × 1.02 m (48 × 40"), loaded to at most 1.47 m (58") high and 1,134 kg (2,500 lb).
  - The rack floor-level openings are sized for these pallets.
  - https://igps.net/?p=20781
- **Use (derived):**
  - 2.44 m bays (two pallets) or 3.66 m bays (three pallets).
  - Levels at floor, about 1.7 m and about 3.4 m.
  - Top of rack about 4.6–5.0 m.
- **Aisles:**
  - Costco's aisle widths are UNSOURCED. The Puyallup permit rack plan exists but blocks automated reads: https://permits.puyallupwa.gov/Portal/Permit/GetFile/160676
  - Generic forklift aisle: 3.66 m (12 ft) (Damotech above).
  - **Use:** about 3.7 m rack aisles and an about 6 m front cross-aisle.
- **Site and layout:** the layout, signage and parking are standardized across warehouses. https://Www.Wikipedia.org/wiki/Costco (snippet)
- **Department order:** UNSOURCED.
  - Common pattern: electronics and jewelry at the entry (decompression zone holds big-ticket tables).
  - Center: low pallet tables for apparel and books.
  - Racks: dry goods.
  - Back wall: walk-in coolers, meat, produce cooler.
  - Front: checkouts with the exit-receipt check, then the food court outside the checkouts.
- **Skylights:** 200+ covering about 6% of the roof (MG2, above).

## 6. Supermarket / grocery (Kroger / Safeway style)

- **Size:**
  - Average 3,944 m² (42,453 sq ft) (FMI, above).
  - BLS gives 3,870 m² (41,651 sq ft) in 2018, down from 4,529 m² (48,750 sq ft) in 2006. https://www.bls.gov/opub/btn/volume-8/checking-out-productivity-in-grocery-stores.htm (snippet)
  - The DOE supermarket prototype is 4,181 m² (45,000 sq ft) (DOE, above).
- **Zoning, perimeter versus center:**
  - Fresh departments line the perimeter; packaged goods fill the center aisles.
  - Produce (with flowers and bakery nearby) sits just inside the entry.
  - Dairy, eggs and meat sit on the back and side walls. They restock straight from the back room.
  - https://www.pubs.ext.vt.edu/AAEC/AAEC-190/AAEC-190.html and https://www.aol.com/lifestyle/sneaky-reason-eggs-milk-back-110000293.html
  - Frozen cases run along the back walls; deli and bakery sit near customer service. https://www.itretail.com/blog/floor-plan-for-grocery-store
  - The pharmacy goes at the back, next to a back room (Mental Floss, above).
  - **Use:** entry corner → produce → bakery/deli across the front-side wall → meat/seafood along the back → dairy at the far back corner → frozen as reach-in runs in the last center aisles or along a side wall → center gondola aisles → front end.
- **Aisles:**
  - The industry-standard aisle is about 1.98 m (6.5 ft); a narrow specialty store runs 1.4–1.5 m (4.5–5 ft). https://www.costar.com/article/1069038304/grocery-stores-dive-deeper-into-design-to-encourage-longer-visits (snippet)
  - Many local groceries run 1.2–1.8 m (4–6 ft), just enough for two carts side by side. https://www.inkl.com/news/why-are-grocery-store-aisles-so-narrow (snippet)
  - Gondolas are spaced 1.8–2.4 m (6–8 ft) apart (storesupply, above).
  - **Use:** center aisles 1.9–2.1 m; perimeter or racetrack 3.0–3.7 m (UNSOURCED).
- **Checkouts:**
  - The average store had 9.3–9.7 checkouts on 3,094 m² (33,300 sq ft) of selling area, about 1 lane per 320 m² (3,430 sq ft) of selling area. https://www.cdfifund.gov/system/files/documents/understanding-grocery-industry_for-fund_102411.pdf
  - **For our box (derived):** 950–1,800 m² of selling area gives 3–6 staffed lanes, or 2–4 staffed lanes plus one 4–6-unit self-checkout pod.
- **Multideck (open dairy, deli and produce cases; Hillphoenix 6DMLH):**
  - Lengths 1.22 / 1.83 / 2.44 / 3.66 m (4 / 6 / 8 / 12 ft).
  - About 2.25 m (88⅝") high and about 1.09 m (42¾") deep.
  - Up to 7 shelves.
  - https://www.hillphoenix.com/wp-content/uploads/2019/05/6DMLH-NRG-display-case-sales-sheet-.pdf
  - They line up end to end in long runs against a wall.
- **Reach-in glass-door cases (frozen, dairy):**
  - Standard doors are 0.76 m (30") wide; French doors are 0.61 m (24").
  - Doors are up to 2.0 m (79") tall.
  - Shelves are 0.61–0.69 m (24–27") deep.
  - Case depths run 0.66–0.94 m (26–37").
  - https://hillphoenix.com/?p=51519
  - Hussmann sells 2-, 3-, 4- and 5-door sections. https://hussmann.com/insight-reach-in
  - **Use:** back-to-back double runs down a center "frozen aisle", or one run along a wall.
- **Island and coffin cases (Hussmann FI/FIG):**
  - 1.47 m (58") wide.
  - 0.91 m (35⅞") high when open, 1.22 m (47⅞") with glass sides.
  - Lengths 1.87 / 2.45 / 3.67 m (6 / 8 / 12 ft).
  - https://www.hussmann.com/ns/Product-Sheets/MK_0000386_PS_FI_FIG_EN.pdf
- **Produce:**
  - Tables about 1.07 × 0.61 m, 0.76 m high (42 × 24", 29¾"). https://www.chefsdeal.com/p/produce-displays/cal-mil-22348-42-15
  - Bulk bins 1.22 × 1.02 × 0.36 m (48 × 40 × 14"). https://www.webstaurantstore.com/48-x-40-x-14-heavyduty-plastic-bulk-produce-merchandiser/600484014HD.html
  - Banana stands 1.83 × 0.91 × 1.32 m (72 × 36 × 52"). https://www.webstaurantstore.com/72-x-36-x-52-cocoa-maple-half-circle-banana-display/568VEG63741CM.html
  - Tiered shelving with 0.36 / 0.51 / 0.66 m (14 / 20 / 26") shelves, top to bottom. https://siffron.com/VirtualDownloads/siffron_catalog_fresh.pdf (snippet)
  - **Use:** a wall of multideck wet rack plus island tables in the produce field.
- **Service counters (deli, meat, seafood, bakery):** UNSOURCED.
  - Hill Phoenix sells specialty deli, meat, seafood and bakery cases; dimension sheets exist but were not read. https://www.hillphoenix.com/wp-content/uploads/2020/05/Specialty-Display-Cases-Meat-Cases.pdf

## 7. Walk-around "looks wrong if missing" checklist

Mostly UNSOURCED: these are observed conventions. The sourced items are marked.

- Columns on a regular grid of about 12 × 15 m, painted, with rack or bollard guards near forklift zones (STI, sourced).
- Exposed joists, deck, sprinkler mains with pendant heads, and ducts. High-bay lights in rows, aligned with the aisles in rack stores.
- Every aisle has a numbered aisle sign at its main-aisle end. Home improvement and club stores also have bay numbers (sourced, Home Depot app).
- End caps on every gondola run that faces a main aisle.
- Grocery: no fixture floats in the decompression zone except flowers or produce tables. Perimeter cases are continuous; there are no gaps in a refrigerated run.
- Racks: shrink-wrapped overstock on the upper beams, plus the 152 mm flue between back-to-back rows (CSE, sourced). Pallets are no taller than about 1.47 m (iGPS, sourced).
- Front end: lane lights on poles over every checkout (NCR, sourced). One ADA-width lane per bank, with impulse racks at each lane.
- Back wall: stockroom doors (double swing or impact) in the perimeter run, normally beside dairy or meat in grocery and beside the receiving area in the others.
- The fire exit doors on the side and back walls stay unblocked by fixtures.

## Sources (main)

- Lozier gondola catalog: https://lozier.com/wp-content/uploads/Catalog/Lozier-Catalog.pdf
- Texas Store Fixtures gondola guide: https://txstorefixtures.com/gondola-shelving-buying-guide/
- Uline pallet racks: https://www.uline.com/Product/Detail/H-6195/Pallet-Racks/Pallet-Rack-Starter-Unit-96-x-42-x-144
- Hillphoenix 6DMLH multideck: https://www.hillphoenix.com/wp-content/uploads/2019/05/6DMLH-NRG-display-case-sales-sheet-.pdf
- Hillphoenix reach-ins: https://hillphoenix.com/?p=51519
- Hussmann FI/FIG island: https://www.hussmann.com/ns/Product-Sheets/MK_0000386_PS_FI_FIG_EN.pdf
- Hussmann Insight reach-ins: https://hussmann.com/insight-reach-in
- NCR SelfServ site-prep guide (Meijer sheet): https://static.meijer.com/store/drawings/CK128.pdf
- 2010 ADA Standards, chapter 9 and section 227.2: https://www.access-board.gov/ada/chapter/ch09/ and https://www.corada.com/documents/2010ADAStandards/227-2
- IBC aisles (NYC-adopted text): https://codelibrary.amlegal.com/codes/newyorkcity/latest/NYCadmin/0-0-0-174005
- CSE, "Of Stores, Storage and Sprinkling": https://www.csemag.com/?p=5158
- Steel Tube Institute Home Depot case study: https://steeltubeinstitute.org/wp-content/uploads/2020/05/STI-CaseStudyHomeDepot.pdf
- Harvard Design Magazine on Costco's "Steel": https://www.harvarddesignmagazine.org/?p=3285
- MMH on Costco pallets: https://www.mmh.com/article/shipping_pallets_costco_says_a_better_pallet_really_is_well_better/Packaging
- iGPS Costco pallet requirements: https://igps.net/?p=20781
- FMI supermarket facts and food industry facts: https://www.fmi.org/our-research/supermarket-facts and https://fmi.org/our-research/food-industry-facts
- CDFI Fund, Understanding the Grocery Industry: https://www.cdfifund.gov/system/files/documents/understanding-grocery-industry_for-fund_102411.pdf
- DOE commercial reference buildings: https://www.energy.gov/cmei/buildings/commercial-reference-buildings
- Store counts:
  - Walmart: https://corporate.walmart.com/about/location-facts/united-states
  - Target 10-K: https://corporate.target.com/investors/annual/2025-annual-report/10-k-report/10-k-part-i/item-2-properties
  - Home Depot: https://ir.homedepot.com/~/media/Files/H/HomeDepot-IR/2025/q4-2025-store-map.pdf
  - Lowe's: https://corporate.lowes.com/sites/lowes-corp/files/2026-04/lowes-fact-sheet-2026.pdf
  - Costco: https://investor.costco.com/news/news-details/2025/Costco-Wholesale-Corporation-Reports-Fourth-Quarter-and-Fiscal-Year-2025-Operating-Results/default.aspx
- Target racetrack: https://www.retailcustomerexperience.com/news/target-offers-a-look-at-its-store-design-philosophy/
- Virginia Tech grocery layout: https://www.pubs.ext.vt.edu/AAEC/AAEC-190/AAEC-190.html
- Store aisle planning guide: https://www.storesupply.com/customer-connection/store-aisle-planning-traffic-flow-guide
- High-bay spacing: https://hi-hyperlite.com/blogs/comprehensive-guides/high-bay-spacing-ratios-uniformity-glare-control
- Loading docks: https://www.bluegiant.com/architects/planning-and-design/door-size/
