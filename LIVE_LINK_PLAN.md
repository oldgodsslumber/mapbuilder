# Live link: the editor keeps a running engine in step

Roadmap step 4 ([VISION.md](VISION.md)), and the last part of
[TILES_AND_INSTANCING_PLAN.md](TILES_AND_INSTANCING_PLAN.md) phase 4. Change a street in the editor
and the running Godot game shows it within a second, without exporting anything.

## What there is to build on

- **The editor already knows what an edit touched.** Its 3D view rebuilds only what changed
  (view3d.js `mark()` / `sync()`). The tiled layers (furniture, objects, poles, fences) rebuild only
  the 256 m tiles whose signature changed. Buildings and trees are kept in 256 m chunks. The
  ground is in chunks too (256 of them on a 2 km map). Roads, rail, water and surfaces are each
  rebuilt whole.
- **The engine already builds tiles one at a time.** Godot's `TileStreamer` builds a cookbook tile
  from its index entry and its bin, and frees it again (mapbuilder-godot 96f30f1). Replacing a
  tile means freeing it and building the new one.
- **The packer that turns the editor's meshes into Godot arrays** lives in
  `mapbuilder-godot/spike/cookbook_node.mjs`. It turns faces round, writes colours as RGBA, lays
  out MultiMesh buffers, and decides which tile each mesh belongs to. Today it runs only in Node.

## How it works

```
 Editor (browser)                                     Godot (running game)
 an edit → the 3D view rebuilds what changed
        → pack those tiles / chunks / layers ──ws──►  LiveLink node
        → send only the ones whose bytes changed       replaces them: tile, ground chunk, layer
```

- **Godot listens; the editor connects.** A browser page can't accept connections, so the game
  opens a WebSocket server on `127.0.0.1:8790`, local only. Godot does this with its own
  `TCPServer` + `WebSocketPeer.accept_stream`, with no plugin.
- **The editor connects** when you press "Live link" in the 3D view's toolbar. A dot shows the
  connection state.
- **One packer, two users.** The packing code moves out of the Node spike into the editor, as
  `js/enginepack.js`. The cookbook export (cookbook.bat) and the live link then use the same code,
  so a live tile and an exported tile are the same bytes.
- **No compression over the socket.** Browsers can't write zstd, and on the same machine raw
  bytes are faster anyway. Godot already reads uncompressed arrays (stored length 0).

### Messages

Each message is one binary WebSocket frame: a 4-byte JSON length, then the JSON, then the bytes
its arrays point into. Array refs are the cookbook's `[offset, count, type, 0, bin]`, with
bin 0 = this message's bytes and bin 1 = the shape cache.

| Message | Sent when | Godot does |
|---|---|---|
| `hello {map, size, formatRevision, tileSize}` | on connect | drops what it was showing if it's a different map |
| `shapes {hash → arrays}` | before anything that uses a shared shape it hasn't sent yet | keeps them for good (tree models, door designs, unit shapes) |
| `tile {key, buildings, meshes, close, records}` | a tile's content changed | rebuilds it if loaded; otherwise keeps the new entry for when it's needed |
| `tile {key, gone: true}` | a tile emptied | frees it |
| `chunk {layer: "ground", key, mesh}` | a ground chunk changed | swaps that one mesh and its collision |
| `layer {name, meshes}` | roads, rail, water, surfaces or far trees rebuilt | swaps the whole layer |
| `focus {x, y}` (Godot → editor) | the player moved 50 m | the editor builds tiles round there too (see below) |

### What gets sent after an edit

1. The 3D view settles: `sync()` has nothing pending, and the last edit was 300 ms ago, so a
   brush stroke sends once, not every frame.
2. The editor packs whatever was rebuilt since the last send: tiles, building chunks, ground
   chunks, whole layers. Buildings come from `V3.buildingParts` for the buildings in the changed
   chunks only (about 3.6 ms each).
3. It hashes each packed item and sends only the ones whose hash differs from the last send. A
   rebuild that came out the same costs nothing.

Rough sizes per edit: one tile ≈ 0.5–2 MB raw; one ground chunk ≈ 70 KB; the roads layer ≈ 8.7 MB
raw on Marblehead. That's tens of milliseconds over the loopback.

### Getting in step when the link opens

The editor isn't deterministic: about a third of buildings come out a little different between
loads. So an exported package and the editor's open map can disagree, and the link can't patch
one with the other. **On connect the editor sends the whole scene:**
- every whole layer and ground chunk;
- every tile, built at once (`V3.allTiles`, as the cookbook does).

That takes several seconds once. After that the two stay in step. Godot can then start with no
package at all ("waiting for the editor"), or keep showing the exported one until the first
`hello`.

### The editor only builds near its own camera

After the first sync, the editor builds tiles within 1.1 km of its own camera, so an edit far
from it isn't packed until it's in view. The edit itself is always near where you're working, so
this matters only for knock-on changes (a road edit moves the poles 2 km away). Godot sends
`focus` with its player position, and the editor also builds the tiles round that spot. Those are
the ones the game can see.

## Steps

1. **Packer into the editor.** Move the packing from `cookbook_node.mjs` into `js/enginepack.js`.
   `cookbook_node.mjs` becomes a thin wrapper.
   *Check:* the cookbook it writes is byte-identical to today's (same map copy, seeded random).
2. **Godot `LiveLink` node** (`addons/world_package/live_link.gd`). The server, the messages
   above, and swapping tiles, chunks and layers through `CookbookScene` / `TileStreamer`.
   main.gd adds it when run with `--live`, or by default when the project is open in the Godot
   editor.
   *Check:* a headless test sends recorded messages from a file and checks the swaps (a tile
   rebuilt, a building gone, a ground chunk lifted). No browser is needed.
3. **Editor side** (`js/livelink.js` + a toolbar button). Connect, initial sync, change tracking
   (record what `sync()` rebuilt), hashing, sending, `focus`.
   *Check:* a headless browser test with a copy of Marblehead and a Node WebSocket stand-in for
   Godot:
   - move a building: only its tile and the ground chunks under it are sent;
   - repaint the ground: only the chunks under the brush are sent;
   - edit a road: its layer plus the tiles along it are sent.
4. **End to end.** The editor and Godot open together on a copy of the map. Edit, then take a
   Godot screenshot. Record how long it takes from the edit to the change showing.

## Progress

- **Step 1 done** (mapbuilder ee97d85): `js/enginepack.js`; the cookbook is byte-identical.
- **Step 2 done**: `addons/world_package/live_link.gd`, `tools/live_check.gd`.
  - Each whole mesh gets its own bin (`wholeBins`) and carries the editor's uuid (`ids`), so a
    replaced road or chunk lets its bytes go.
  - Updates are self-contained: their own bins, door designs (renumbered on arrival) and plant
    models.
  - Recorded test: Marblehead, one building taken off. The update is 1 tile, 7 whole meshes
    changed and 6 gone, 11.4 MB raw, applied in about 20 ms; only that tile is rebuilt. The reset
    is 123 MB, applied in under 1 s.
  - Finding what changed by comparing bytes showed two editor quirks. Door designs are numbered in
    the order first met, so compare them by content. Close-level flowers alternated by their
    index across the whole map, so one garden removed swapped flowers everywhere; they now pick
    by position (closeup.js).
- **Step 3 done**: `js/livelink.js`, a "Live link" chip in the 3D view's bar,
  `V3.liveScene()`.
  - **Changed from the plan:** while linked, the editor keeps every tile built (`V3.allTiles`),
    instead of building round the game's `focus`. A tile the editor hasn't built isn't an empty
    one: the close level's garden plants exist only for built tiles. `focus` is still sent, and is
    shown in the chip's tooltip.
  - **Finding what changed:** a mesh is hashed only when its geometry is new or refilled (its
    attributes' versions). A building's parts are made again only when its chunk was rebuilt.
    Close plants are hashed by tile. Order and the editor's uuids don't count.
  - Sent in messages of about 24 MB at most.
- **Step 4 done** (Marblehead copy, headless Chrome and Godot):
  - Connecting sends 20 tiles and 356 meshes, 144 MB in 6 messages, in about 5 s.
  - A building off: 1 tile, 7 meshes, 6 gone; 11 MB; about 1 s from the edit to the game.
  - The ground raised in a field: 5 tiles, 15 meshes, 48 MB, about 2 s. The roads are rebuilt
    whole whenever the ground changes, so they go too (phase 2b would trim this).
  - A road node moved: 5 tiles, 25 meshes, 78 MB, about 3 s.
  - A change that draws nothing different: nothing sent.
  - The game's memory stays at about 120 MB across edits. Shapes it already has are reused by
    content, and door designs and plant models are copied out of each message.
  - Pictures from the game before and after a building is taken off: the building, its hedge, yard
    trees and garden go, and the ground under its pad is regraded.

## Not in this plan

- Game data that lives only in the engine (scripts on a building) surviving a rebuild. Buildings
  keep their `key`, so it's possible later.
- Edits from the engine back into the editor.
- Several engines at once, or another machine on the network.
- Splitting roads, rail, water and surfaces per tile (tiles plan phase 2b). Until then, a road
  edit resends the whole roads layer.

## Things to know

- If the editor is opened from the web (https), Chrome lets it connect to `ws://127.0.0.1`, but
  newer versions ask once for permission to reach the local network. Opened from the local folder,
  there's no prompt.
- The editor's map file is never touched; the link only reads the open map.
