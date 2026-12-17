# Kansai regional packs (Kyoto, Osaka, Kobe)

Status: **DRAFT, not approved, nothing built.** Written overnight on 2026-12-17 after the rural Japan
series (RURAL_JAPAN_PACKS_PLAN.md) was finished. REGION_PACK_GUIDE.md section 1 says to show a plan
before building, so this waits for the user's decisions (see "Open questions" at the end). Figures
marked **(unverified)** rest on a single secondary source; check them before a test hard-codes them.

Kansai is Japan's second city region and its oldest: Kyoto's thousand-year grid of wooden
townhouses and temples, Osaka's merchant city of covered shop streets, canals and neon, and Kobe's
port, with Western-style Meiji houses on the slope behind it. None of the existing packs covers
these places. Tokyo's packs are a different city of mostly post-war concrete. Castle & Post Towns
(`rj-oldtown`) has machiya, but as one street in a small town, not a whole city grid with its own
rules. Onsen Towns has the stone lanes but not the temple slopes.

## What the engine already has (checked in defaults.js / view3d.js, 2026-12-17)

- **Machiya kit** (rural Japan phase 2): `rjo-machiya-house`, `rjo-machiya-shop` (noren, lattice
  `jp-lattice` windows, `udatsu` firewalls, `LOW_UPPER` 2.3 m low upper storey, fire buckets,
  `dashi-bari` oversail), `rjo-nagaya` (row tenements), `rjo-kura-shop`, `rjo-kura-museum`. Kyoto's
  machiya is a variant of these, not a new kit.
- **Shop streets**: the road type `jp-shotengai` (a 6 m covered arcade street), `tkm-arcade-block`,
  `okn-arcade-shop`. Sidewalk canopies (`gangi`, `sidewalk-canopy`).
- **Temples and shrines**: `jp-temple`, `jp-shrine-small`, guardian dogs (`komainu`), karahafu,
  chidori gables and shachi on irimoya roofs (castle keep), the village shrine's footpath.
- **Stone lanes** (`STONE_LANES`, onsen phase), water channels (`CHANNEL_PACKS`), the stair lane,
  steam vents, river-placed funaya sheds, Tokyo's elevated rail (`jp-rc` viaduct with gadoshita
  shops), Tokyo's `slant` road slant plane and `podium` towers, pachinko, konbini, famires, koban.
- **Materials**: `jp-cedar-board`, `jp-plaster-timber`, `kawara` tiles, metal panels, Tokyo's tiles
  and concrete. **Trees**: every species these packs need (see Trees).
- **Missing** (engine work below): mushiko-mado, inuyarai, battari-shogi, ichimonji eaves, the
  five-storey pagoda, clapboard Western houses with verandas and bay windows on tiled roofs, canal
  promenades with sign walls, an expressway deck over a river.

## Packs

Four packs, each its own look, paired at their edges. Prefix `kj-`; type prefixes `kjk-`, `kjh-`,
`kjo-`, `kjb-`. Menus: Japan > Kansai (a new `PACK_REGIONS.Japan` entry, filed country > region >
city as `packPlaces` does).

| Pack | id | Types | Look |
|---|---|---|---|
| Kyoto Old City | `kj-kyoto` | `kjk-` | The machiya grid: narrow deep lots, two-storey townhouses with lattice fronts, mushiko-mado and inuyarai, rows of straight tile eaves; 31 m mid-rise along the trunk streets. |
| Higashiyama Temple Slopes | `kj-higashiyama` | `kjh-` | Stone-paved slope lanes up to temple precincts; shop machiya, tea houses, a pagoda; no poles or wires; 10–12 m caps. |
| Osaka Downtown | `kj-osaka` | `kjo-` | Covered shop streets, nagaya pockets, canals with a riverside promenade under walls of signs, a ginkgo boulevard of 31–50 m offices, an expressway over a river. |
| Kobe Hillside & Port | `kj-kobe` | `kjb-` | Steep slopes with Meiji Western houses (clapboard, verandas, bay windows, brick chimneys, tiled roofs); a port of brick warehouses and a waterfront park below. |

Nara (Naramachi's merchant houses and its red monkey charms) reads as Kyoto Old City at small-town
scale; it could be a variant (a preset) of `kj-kyoto` rather than a fifth pack (open question).

### Heights

| Pack | Cap | Source |
|---|---|---|
| Kyoto Old City | 15 m in the townhouse grid (chosen as the height that fits the machiya); 31 m along commercial trunk roads; the scale since 2007 is 10, 12, 15, 20, 25, 31 m (before: up to 45 m downtown). Pitched roofs may go over in the 12 and 15 m districts. | Kyoto City landscape policy; UNESCO case study; Japan Times 2007 |
| Higashiyama | 10 m in the low-rise ring under the hills (10–12 m) | Kyoto City landscape policy |
| Osaka Downtown | The ginkgo boulevard: 31 m (the old 100-shaku line, 1920–1969), raised to 50 m at the front and 60 m behind in 1995; towers behind elsewhere (unrestricted by height, set by floor area) | Osaka Prefecture; Osaka City district plan |
| Kobe Hillside | Low: 2–3 storeys on the slope (the preservation district); the port's offices and hotels 8–15 storeys **(unverified)** | MLIT Kitano notes; to check |

Tests check the tallest building per zone at or under the cap, as the guide asks.

---

### Pack 1: Kyoto Old City (`kj-kyoto`)

**Look**
- **Walls:** `jp-cedar-board` dark-stained lower walls, `jp-plaster-timber` earthen plaster upper
  walls (ochre, grey, white), lattice (`koshi`) across the ground floor, unpainted; red ochre
  (bengara) lattice in the geisha quarter streets only.
- **Roofs:** gabled kawara, low pitch, the eave a single straight line of plain edge tiles
  (ichimonji-gawara) so a row of houses reads as one long eave; a pent roof (hisashi) over the
  ground floor.
- **Upper floor:** low (the 2.3 m `LOW_UPPER`), with mushiko-mado: plastered slit windows in a
  vertical-bar grille set into the earth wall.
- **Street level:** inuyarai (curved bamboo fences along the foot of the wall), battari-shogi
  (fold-down bench shutters) on some shops, noren, a lantern; potted plants.
- **Modern:** 3–5 storey concrete "mansions" and small offices with flat roofs and tiled pent roofs
  over the ground floor (the landscape rules push roofs and earth colours); 7–10 storey offices and
  hotels on the trunk streets (31 m).
- **Street trees:** ginkgo and trident maple on the wide streets (the two most common of the city's
  ~49,000 street trees); zelkova on the boulevard; cherries and willows along the canals and the
  river, not on ordinary streets.
- **Streets:** a strict grid; narrow lanes (3–4 m) without sidewalks between the wide streets;
  `jp-concrete` poles on the lanes; a shallow stone canal with cherries (like the Takase) as a
  feature.

**Lots:** machiya plots are about 5.4–6 m wide and about 20 m deep (some to 35–40 m). Per the GTA
rule, true-size townhouses but fewer blocks. Commercial low 6 × 20, residential medium 6 × 20,
residential low (detached, later houses) 10 × 16, trunk-street commercial 20 × 24.

**Buildings by zone** (floors × floor height; setbacks front / side / rear; years)

| Zone | Types |
|---|---|
| Residential low | **Kyo-machiya house** `kjk-machiya-house`: 2 × 3.0 (low upper), 0 / 0 / 4; 1860–1950; `streetWall`, `flush`, mushiko-mado, inuyarai, tsuboniwa court in the back half. **Post-war wooden house**: recycle `tkr-wooden-house`. |
| Residential medium | **Machiya row** `kjk-machiya-row`: as above, `rowHouse`, a shared ichimonji eave. **Nagaya**: recycle `rjo-nagaya`. **Small mansion with a tiled pent roof** `kjk-mansion`: 4–5 × 2.9; 1 / 1 / 3; 1975–; the pent roof over the ground floor (the landscape rule). |
| Residential high | **Trunk-street mansion** `kjk-trunk-mansion`: 8–10 × 3.0 (31 m cap); 2 / 1 / 4; 1980–. |
| Commercial low | **Machiya shop** `kjk-machiya-shop`: 2 × 3.0, battari-shogi 0.3, noren, a hanging sign board; 1860–. **Kyoto restaurant machiya** `kjk-machiya-dining`: lanterns, bamboo blind, inuyarai. **Konbini in a machiya front** (the landscape rules' muted sign): recycle `jp-konbini` with a dark brown fascia (a pack colour). |
| Commercial medium | **Geisha-quarter teahouse** `kjk-ochaya`: 2 × 3.0; bengara lattice, bamboo blinds upstairs, a name lantern; 1870–. **Covered shop street** on `jp-shotengai` roads (Kyoto's downtown arcades): recycle `tkm-arcade-block`. |
| Commercial high | **Trunk-street hotel** `kjk-hotel`: 8–10 × 3.1, a tiled pent roof band at the second floor; 1990–. **Department store** at 31 m: recycle `tke-terminal` capped to 8 floors. |
| Office low | **Koban**: recycle `jp-koban`. **Small temple** (machi-dera, in the grid): recycle `jp-temple`. |
| Office medium | **Mid-rise office** `kjk-office`: 5–7 × 3.6; earth colours; 1975–. **Neighbourhood shrine**: recycle `jp-shrine-small`. |
| Office high | **Trunk-street office** `kjk-trunk-office`: 9–10 × 3.4 (31 m); 1990–. **School**: recycle `jp-school`. |
| Industrial low | **Textile workshop (weaving machiya)** `kjk-weaving-house`: 2 × 3.4, a skylight band; 1900–1970 (the Nishijin type, generic). |
| Industrial medium | **Sake brewery (Fushimi type)**: recycle `rjo-brewery` (black boards, white plaster, a brick stack). |
| Industrial high | **Warehouse**: recycle `warehouse`. |

**Engine work**
- Feature `mushiko-mado` (view3d: grille slots in the upper plaster wall, sized to `lowTop`).
- Street prop `inuyarai` (a curved bamboo fence along the wall's foot, between the doors) and
  `battari-shogi` (a bench shutter folded down under a shop window), through `facadeRec.street`.
- Roof option `ichimonji` (straight eave line, plain edge tiles, no rolled tile ends) and a shared
  eave across a `rowHouse` run.
- `bengara` lattice colour for `kjk-ochaya`.
- Poles: Kyoto's lanes keep them; only Higashiyama buries them (`biome.noPoles`, pack 2).

### Pack 2: Higashiyama Temple Slopes (`kj-higashiyama`)

**Look:** stone-paved (ishidatami) slope lanes climbing to temple precincts; Edo-period shop machiya
along them; tea houses with bamboo blinds; stone steps; the eaves of temple gates and a five-storey
pagoda over the roofs; no poles or overhead wires (removed in the 2005 preservation policy); paper
lanterns. **Trees:** Japanese maple, cherry, pine in the precincts; moss.

**Lots:** shop machiya 5.4 × 14 (shallower on the slope); temple precincts 40 × 50 and up.

**Buildings by zone**

| Zone | Types |
|---|---|
| Residential low | **Slope machiya house** `kjh-slope-house`: 2 × 3.0, stepped with the lane (`terrace` floors); 1800–. |
| Residential medium | **Tea-house row** `kjh-teahouse-row`: 2 × 3.0, bamboo blinds, a small garden gate. |
| Residential high | **Temple sub-temple (tatchu)** `kjh-subtemple`: 1 × 4.2 irimoya behind a clay wall and gate (residential high has no towers here: the 10 m cap). |
| Commercial low | **Slope shop machiya** `kjh-slope-shop`: 2 × 3.0, open front, goods on low tables, noren; 1800–. **Souvenir shop**: recycle `rjh-souvenir` (bun steamers). |
| Commercial medium | **Tea house with a garden seat** `kjh-teahouse`: red felt benches (prop) under an umbrella; 1850–. |
| Commercial high | **Ryokan**: recycle `rjh-wooden-ryokan`. |
| Office low | **Temple gate (sanmon)** `kjh-sanmon`: a two-storey gate, irimoya (landmark-scale, at 75%). |
| Office medium | **Temple hall** `kjh-hondo`: 1 × 6, irimoya with a karahafu porch; **hillside hall on a timber stage** (kakezukuri: the hall's front on a grid of tall timber posts over the slope; a building type, not a copy of any one temple). |
| Office high | **Five-storey pagoda** `kjh-pagoda`: a landmark design; five stacked roofs, each narrower, a bronze finial (sorin) mast; about 46 m real, 75% → 35 m. |
| Industrial | none (the district has none); the pack fills industrial zones with `kjh-slope-shop` workshops (pottery, the climbing kiln exists: `climbing-kiln`). |

**Engine work:** the pagoda (a new `structure: 'pagoda'`: stacked bracketed roofs on a square core,
the central pillar and finial); `kakezukuri` stage (posts and braces under a floor that cantilevers
over the downhill side, from `B.downhill`); stone lanes (`STONE_LANES` + stairs on steep sections:
the stair lane exists); `biome.noPoles` (bury the wires: utility poles skipped on the pack's
streets); red felt bench prop; temple clay wall (`tsuijibei`: a plastered wall with a tiled coping
and horizontal white lines) as a fence style.

### Pack 3: Osaka Downtown (`kj-osaka`)

**Look**
- **Covered shop streets** (shotengai) kilometres long (the longest ~2.6 km): two- and three-storey
  shops under a high arcade roof; some pre-war houses turned into shops.
- **Nagaya pockets:** pre-war two-storey row houses on narrow lanes (Taisho / early Showa,
  irimoya-ended rows), potted plants, alley shrines.
- **The canal:** a canal through the entertainment district with a riverside promenade (opened
  2004) under walls of big illuminated signs: three-dimensional food shapes (a crab, a pufferfish
  lantern and the like, made up, no real shop's sign), neon, animated boards. No famous billboard is
  copied.
- **The boulevard:** a 44 m ginkgo boulevard (about 800 ginkgos), offices at 31 m and 50 m building
  lines, towers behind.
- **Expressway over a river:** an elevated expressway built directly over a river (1967), the water
  under the deck, piers in the river.
- **Street trees:** ginkgo (boulevard), plane, zelkova; willows on the canal.

**Lots:** shotengai shops 5 × 15; nagaya 4.5 × 9; boulevard offices 30 × 40; towers 40 × 50.

**Buildings by zone**

| Zone | Types |
|---|---|
| Residential low | **Osaka nagaya (two-storey row)** `kjo-nagaya`: 2 × 2.8, irimoya row ends, a lattice front, potted plants; 1915–1940. |
| Residential medium | **Apato**: recycle `tkr-apato`. **Narrow pencil building house** `kjo-pencil-house`: 3–4 × 2.9 on a 4 × 10 lot; 1990–. |
| Residential high | **Tower mansion**: recycle `tke-tower-mansion` (no 31 m cap off the boulevard). |
| Commercial low | **Arcade shop** `kjo-arcade-shop` on `jp-shotengai`: 2–3 × 3.2, shutters, hanging banners; 1950–. **Kushikatsu / takoyaki stall front** `kjo-street-food`: an open counter, a big 3D sign over it (generic). |
| Commercial medium | **Canal sign building** `kjo-sign-block`: 4–6 × 3.4, the front a wall of illuminated boards and a 3D sign (new `signWall` facade). **Pachinko**: recycle `tke-pachinko`. |
| Commercial high | **Department store / terminal**: recycle `tke-terminal`. **Business hotel**: recycle `okt-business-hotel`. |
| Office low | **Koban**: recycle `jp-koban`. |
| Office medium | **Boulevard office (31 m line)** `kjo-boulevard-office`: 9 × 3.4, stone-clad, 1930–1970. |
| Office high | **Boulevard office (50 m line, 60 m behind)** `kjo-setback-office`: a `podium`/`tiers` office stepping back; 1995–. **Office tower** behind the boulevard: recycle `tke-office-tower`. |
| Industrial low | **Small works on a back lane** (machi-koba) `kjo-machikoba`: 2 × 3.6, a roller shutter; 1960–. |
| Industrial medium | **Warehouse**: recycle `warehouse`. |
| Industrial high | **Riverside warehouse**: recycle `hnw-harbor-warehouse`. |

**Engine work:** `signWall` facade (boards over the front, some lit at night, a 3D shape prop on a
bracket from a short list of generic shapes); canal promenade (a path type `promenade` exists:
check it can run along a water edge at the water's level with steps up); expressway over water
(BRIDGES_PLAN levels exist: a viaduct over a river means piers standing in water — check the
viaduct's pier placement allows water); shotengai banners (prop on the arcade's posts).

### Pack 4: Kobe Hillside & Port (`kj-kobe`)

**Look:** a steep slope rising from the port to the mountains; Western-style houses from the 1880s
on ("Kobe ijinkan style": verandas, bay windows, brick chimneys, painted clapboard or plaster walls,
often under Japanese tile roofs); stone retaining walls and steep lanes; below, brick port
warehouses and a waterfront park; a ropeway up the mountain (the ropeway exists). **Trees:** camphor,
palm by the waterfront, cherry on the slopes.

**Lots:** ijinkan 20 × 24 on the slope (terraced); port warehouses 40 × 60.

**Buildings by zone**

| Zone | Types |
|---|---|
| Residential low | **Ijinkan (Western house)** `kjb-ijinkan`: 2 × 3.4; 4 / 3 / 5; 1885–1925; painted clapboard (new material `jp-clapboard`: wide boards with an engraved line) or plaster, a two-storey veranda, a bay window, brick chimney, kawara or slate roof, hip or gable. **Modern hillside house**: recycle `tkr-wooden-house`. |
| Residential medium | **Hillside apartment on a retaining wall** `kjb-slope-apartment`: 3–4 × 2.9, a garage storey in the wall. |
| Residential high | **Port tower mansion**: recycle `tkb-tower-mansion`. |
| Commercial low | **Ijinkan café** `kjb-ijinkan-cafe`: an ijinkan with a terrace. **Konbini**: recycle `jp-konbini`. |
| Commercial medium | **Brick warehouse shops** `kjb-brick-warehouse`: 2 × 5, red brick, arched doors, turned into shops; 1900–. |
| Commercial high | **Port hotel**: recycle `rjp-` / `okt-business-hotel` (to choose). |
| Office low | **Old consulate (Western office)** `kjb-consulate`: 2 × 4.2, stone, a portico (generic). |
| Office medium | **Port office**: recycle `tkb-` bayside office. |
| Office high | **Port tower** (a lattice observation tower, generic red hyperboloid **(unverified that a generic version reads as nobody's)**: open question). |
| Industrial low | **Port shed**: recycle `rjp-` port types. |
| Industrial medium/high | **Harbor warehouse**: recycle `hnw-harbor-warehouse`; container cranes exist? (check BOATS_PLAN / port pack). |

**Engine work:** material `jp-clapboard`; the ijinkan as a Western house on Japanese roofs (the US
Victorian kit has verandas, bay windows and chimneys: reuse them on a Japanese type, roof `kawara`);
terraced lots on the slope with stone retaining walls (the terrace riser exists for paddies:
generalize to house lots?); a weathercock on one ijinkan (prop).

## Trees

All the species are already in treegen.js (checked 2026-12-17): `ginkgo`, `trident-maple`,
`zelkova`, `japanese-maple`, `yoshino-cherry`, `weeping-cherry` (the riverside weeping cherries),
`weeping-willow`, `camphor`, `japanese-red-pine`, `japanese-black-pine`, `bamboo`. Nothing to add;
the review pass checks how each reads in these streets.

## Time periods

Kyoto machiya 1860–1950 (most surviving ones rebuilt after the 1864 fire); Higashiyama shops Edo,
rebuilt; Osaka nagaya 1915–1940; Osaka arcades roofed 1950s–1970s; the expressway 1967; Kobe
ijinkan 1885–1925; the canal promenade 2004; Kyoto's landscape rules 2007 (before: up to 45 m).

## Order

1. Kyoto Old City (the machiya variant: least new engine work; mushiko-mado, inuyarai,
   battari-shogi, ichimonji eaves).
2. Higashiyama (pagoda, kakezukuri, noPoles, clay walls, stone slopes).
3. Osaka Downtown (signWall, canal promenade, expressway over water, nagaya).
4. Kobe (clapboard, ijinkan, slope terraces).
5. Landmarks and transport (a private railway's terminal, the ropeway reused, a vermilion torii
   tunnel path as a generic shrine approach), then the Better GFX pass.

## Open questions for the user

1. Four packs as above, or add Nara as a fifth / a preset of Kyoto?
2. The canal sign walls: generic 3D food signs are part of the place's look. OK to model generic
   ones (no real shop's sign)?
3. The pagoda at 75% (about 35 m), as the guide's rule for landmarks?
4. The port tower: a generic lattice tower, or leave it out because the real one is too
   recognisable?
5. Hanshin suburbs (the Ashiya/Nishinomiya garden suburbs) and Kansai's new towns: a later pack, or
   covered by the rural/roadside series?

## Sources

- Kyoto City landscape policy (heights 10–31 m, 15 m for the machiya grid):
  https://www.city.kyoto.lg.jp/tokei/cmsfiles/contents/0000281/281300/3shou.pdf
- UNESCO best practice case study, Kyoto landscape policy:
  https://webarchive.unesco.org/web/20151209051707/http://whc.unesco.org/uploads/sites/bestpractice2012/688.pdf
- Japan Times, 2007-03-31 and 2007-09-02 (31 m downtown, from 45 m; rules in force 2007-09-01):
  https://japantimes.co.jp/news/2007/03/31/national/urban-kyoto-tries-on-an-old-look ,
  https://www.japantimes.co.jp/news/2007/09/02/national/kyoto-enforces-ad-ban-building-height-changes/
- Machiya design features (mushiko-mado, inuyarai, koshi, ichimonji-gawara): nippon.com,
  https://www.nippon.com/en/guide-to-japan/gu900011/ ; Wikipedia "Machiya" (plots 5.4–6 × 20 m,
  bengara in hanamachi): https://en.wikipedia.org/wiki/Machiya ; JAANUS "machiya" (maguchi 3–3.5
  ken): https://projects.mcah.columbia.edu/jaanus/node/2637
- Kyoto street trees (ginkgo and trident maple the two most common of ~49,000):
  https://jlc.jst.go.jp/DN/JLC/20022525879?from=CiNii ; Oike-dori zelkova:
  https://www.jstage.jst.go.jp/article/jila/83/5/83_603/_article/-char/en
- Sannenzaka / Ninenzaka preservation district (stone lanes, poles removed 2005):
  https://en.wikipedia.org/wiki/Sannenzaka , https://insidekyoto.com/ninen-zaka-and-sannen-zaka-preserved-districts
- Osaka nagaya (Toyosaki, Taisho; Abeno 1932 irimoya rows): https://madoken.jp/en/series/7457/ ,
  https://osaka-info.jp/en/spot/teranishi-ke-abeno-nagaya ; shotengai:
  https://www.wikipedia.org/wiki/Shotengai
- Dotonbori canal promenade (2004): https://www.city.osaka.lg.jp/contents/wdu020/kensetsu/english/project/project4.html ;
  expressway over the Higashi-Yokobori (1967): https://www.suito-osaka.jp/en/info/news/3314/
- Midosuji heights (31 m from 1920; 50/60 m in 1995; ~800 ginkgos):
  https://www.pref.osaka.lg.jp/documents/32420/data60-68.pdf
- Kobe Kitano ijinkan (verandas, bay windows, brick chimneys, clapboard or plaster, tile roofs):
  https://www.mlit.go.jp/tagengo-db/common/001926433.docx , https://www.mlit.go.jp/tagengo-db/common/001926436.docx
- Naramachi migawari-zaru: https://www.japantimes.co.jp/news/2016/01/13/national/nara-districts-monkey-charms-win-locals-visitors/
