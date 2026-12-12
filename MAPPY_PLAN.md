# .mappy: one file that carries the whole map

Goal: the save file is `Name.mappy`. Hand someone that one file and they open the map exactly as
you left it — reference cards, their street lines, snapshots, terrain, custom decals and any other
media — with no re-downloading, nothing missing, and nothing else to send.

## What a map depends on today (audit, 2026-12-12)

| Data | Where it lives now | In the save file? |
|---|---|---|
| Roads, zones, lots, buildings, designs, vehicle designs, objects, trees, fences… | `world` JSON | yes |
| Terrain heights | 16-bit PNG, base64 inside the JSON (`world.terrain`) | yes, but bloated ~33% by base64 |
| Snapshots (image + building mask) | PNG data URLs inside the JSON | yes, bloated, and slows every autosave |
| Reference card placement (bbox, move/scale/rotate, shape, cutouts) | JSON | yes |
| Reference card **tile image** (`<id>:raster`, webp) | browser IndexedDB `refcache` only | **no**: the recipient re-fetches from OSM, or gets nothing offline |
| Reference card **street lines** (`<id>:vector`, Overpass) | IndexedDB only | **no** |
| OSM building-import pieces (`<id>:b2:…`, lotedit) | IndexedDB only | **no** |
| Elevation tiles (`dem:z/x/y`) | IndexedDB only | not needed: stamped heights are already baked into the terrain PNG |
| Placed models / textures | app's `assets/` catalog | referenced by id; fine while everyone uses the same app |
| Custom decals | not built yet | — |

So today a shared `.json` loses the reference cards' imagery and street lines (the slow, rate-limited
downloads), and anything we add that holds images would have the same problem.

## The format

A `.mappy` is a zip (the export already has a zip writer, `Ex.zip`; we add a small reader). Plain
zip means anyone can rename it and look inside, and engines and tools can read it.

```
Name.mappy
├─ manifest.json        format version, app version, map version, created/saved, title,
│                       contents list with sizes + hashes, attributions (OSM ©)
├─ map.json             the world, compressed (deflate), with media replaced by references
├─ thumbnail.png        small top-down preview (for file lists / sharing)
├─ terrain/heights.png  16-bit heightmap, raw bytes (no base64)
├─ media/<hash>.<ext>   every image / blob the map uses, stored once by content hash:
│                         snapshot images and masks, decal images, custom textures/models later
└─ refs/<cardId>/       reference card caches, so they open offline and instantly
     raster.webp        the tile mosaic
     vector.json        street lines
     osm/<piece>.json   building-import pieces (optional)
```

### The key piece: a media store

Rather than special-casing each kind of picture, the app gets one **media store**: blobs keyed by
content hash, held in IndexedDB (`media`), referenced from the world as `"media:<hash>"`.

- Snapshots move their PNGs there (the world keeps `imagePng: "media:ab12…"`). Old maps with data
  URLs still open; they are moved over on load.
- **Decals** (new, built on this): `world.decals = [{id, name, image: "media:…", size, tiling,
  tint, …}]` plus placed instances on the map. Their images ship inside the `.mappy` automatically.
- Later, custom textures, imported models and road markings use the same store; nothing new to plan
  for the file each time.
- Same image used twice is stored once. Unused media is dropped on save.

## Saving

- Autosave stays as it is (2 s after an edit, to the file you picked). Each write rebuilds only
  `map.json`; the media and reference-card entries are cached as ready zip parts and re-used, so a
  write with big reference cards costs about the same as today's JSON write.
- `map.json` is deflated (`CompressionStream`): world JSON shrinks roughly 5-10x, so most `.mappy`
  files are smaller than today's `.json` even with the imagery in them.
- A reference card still downloading at save time is saved without its imagery and filled in on the
  next save; the manifest notes it.
- The IndexedDB draft (crash safety before the first save) keeps working as now.

## Opening

- Open accepts `.mappy` and still `.json` (old saves). An old `.json` opens as before; the next save
  asks once to save it as `.mappy` beside it (the `.json` is never deleted or overwritten).
- On open: read the manifest (refuse a newer format version with a clear message), unpack media and
  reference caches into IndexedDB so the existing reference-card and building-import code finds them
  without touching the network, then load `map.json` through the normal migration.
- Opening someone else's file is safe: only JSON and images are read, sizes are capped, nothing runs.

## Sharing extras

- **File → Share copy…**: writes a standalone `.mappy` (choose: include OSM building-import pieces —
  default on; include elevation tiles — default off, already baked into the terrain).
- Status bar shows the file size and what is in it ("12.4 MB · 3 reference cards · 2 decals").
- Engine export (zip package) is unchanged; it can now also read decals from the media store.

## Phases

1. **Container** (done 2026-12-12, js/mappy.js + store.js; thumbnail moved to phase 4): zip reader, `.mappy` read/write, manifest, deflated `map.json`, terrain PNG as a
   file; open old `.json`; Save / Save as / Open / download fallback; tests (round-trip a map with
   terrain + cards + snapshots, open offline, old `.json` still opens).
2. **Media store** (done 2026-12-12, js/media.js): IndexedDB `media`, `media:` references, snapshots moved over, unused media pruned at startup (unreferenced, over a day old, not held by this session).
3. **Reference caches in the file** (done 2026-12-12; a card download arriving after a save rewrites the file): rasters, vectors, building pieces packed and unpacked; cards
   open offline with no OSM requests.
4. **Share copy + size display** (done 2026-12-12): topbar "Share" writes a separate `.mappy`
   (never attached; picking the open file is refused) with switches for reference imagery
   (on), OSM building pieces (on), snapshots (off); the manifest lists what was `leftOut`. The
   save pill shows the file size, its tooltip the contents. `thumbnail.png` (512 px, map view
   of the whole map) is redrawn at most every 2 minutes, fresh on Save as and Share.
5. **Decals** (its own feature plan): decal library in the Style Library, place/scale/rotate on
   the map, drawn in 2D and 3D, exported; images through the media store.

## Open questions

1. Reference card imagery comes from OpenStreetMap's tile servers. Redistributing a cached mosaic
   to a friend is fine with attribution (the manifest and the card label carry "© OpenStreetMap
   contributors"); for maps you publish widely you may want a "strip reference imagery" option on
   Share copy. Default: include.
2. Should the file stay one autosaving `.mappy`, or should autosave keep writing a fast working file
   and `.mappy` only be made on Save/Share? Recommendation: one autosaving `.mappy` (simplest to
   understand; the cached zip parts keep it fast).
3. Snapshots can be big (full-res PNGs). Keep all in the file, or offer "leave snapshots out" on
   Share copy? Recommendation: keep, offer the option.
