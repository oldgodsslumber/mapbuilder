// The live link (LIVE_LINK_PLAN.md): keep a running game engine in step with the editor. The
// game listens on a local WebSocket (127.0.0.1:8790; mapbuilder-godot addons/world_package/
// live_link.gd); the "Live link" chip in the 3D view connects to it. The editor then sends its
// whole 3D scene once, and after each edit only what changed: the 256 m tiles whose buildings,
// meshes or close plants differ, and the meshes drawn whole (ground chunks, roads...) that
// changed or went. Messages are js/enginepack.js packages (EP.update), at most ~24 MB each.
//
// While the link is open the editor keeps every tile built (V3.allTiles, as the cookbook export
// does): a tile the editor has not built is not an empty one, and the close level's garden
// plants only exist for built tiles.
//
// What changed is found without packing everything: a mesh is hashed again only when its
// geometry is new or was refilled (its attributes' versions), a building's parts only when its
// chunk of buildings was rebuilt, and the close level's plants by tile.
(function () {
  'use strict';
  const L = (MB.liveLink = {});
  const D = MB.doc, EP = MB.enginePack;
  L.url = 'ws://127.0.0.1:8790';
  L.state = 'off'; // off | connecting | syncing | live
  L.stats = { sends: 0, messages: 0, bytes: 0, lastMs: 0, last: '' };
  L.focus = null; // the game's player, map metres (sent by the game)
  const MAX = 24e6; // bytes a message aims to stay under (the game takes up to 64 MB)

  let ws = null, dirty = false, lastChange = 0, timer = null, sending = false, wasAllTiles = false;
  // what the game was last sent
  let sentTiles = new Map(); // tile key -> signature
  let sentWhole = new Map(); // mesh id -> hash
  const sentParts = new Map(); // tile key -> its parts as sent (what changed, for tests)
  const sentWhat = new Map(); // part -> what it was
  // caches, so an unchanged thing is never hashed again
  const meshSig = new Map(); // mesh uuid -> { ver, hash, bytes }
  const bld = new Map(); // building id -> { chunk (uuid of its chunk mesh), tile, hash, p, bytes }

  // ---- hashing ---------------------------------------------------------------------------------------
  // two 32-bit FNV-1a style hashes over the words of some typed arrays (and strings)
  function hasher() {
    let a = 0x811c9dc5, b = 0x1b873593;
    const word = (w) => {
      a = Math.imul(a ^ w, 0x01000193);
      b = Math.imul(b ^ w, 0x5bd1e995) ^ (b >>> 13);
    };
    return {
      arr(t) {
        if (!t) return word(0x9e3779b9);
        // the bits of each number (a plain array or doubles: as float32)
        if (!(t instanceof Float32Array || t instanceof Uint32Array || t instanceof Int32Array || t instanceof Uint16Array)) t = Float32Array.from(t);
        const v = t instanceof Uint16Array ? t : new Uint32Array(t.buffer, t.byteOffset, t.length);
        word(v.length);
        for (let i = 0; i < v.length; i++) word(v[i]);
      },
      str(s) {
        s = String(s);
        word(s.length);
        for (let i = 0; i < s.length; i++) word(s.charCodeAt(i));
      },
      num(x) { word((x * 1000) | 0); },
      out: () => (a >>> 0).toString(36) + (b >>> 0).toString(36),
    };
  }
  const attrs = ['position', 'normal', 'color', 'uv', 'anchor', 'sp'];
  // a mesh's version: changes when its geometry is swapped or refilled
  function verOf(o) {
    const g = o.geometry;
    let v = g.uuid + ':' + (g.index ? g.index.version : '-') + ':' + g.drawRange.start + ',' + g.drawRange.count;
    for (const n of attrs) { const at = g.getAttribute(n); if (at) v += ':' + at.version; }
    if (o.isInstancedMesh) v += ':' + o.count + ':' + o.instanceMatrix.version + ':' + (o.instanceColor ? o.instanceColor.version : '-');
    return v + ':' + o.matrixWorld.elements.join(',') + ':' + (o.material && o.material.uuid);
  }
  function hashMesh(o) {
    const g = o.geometry, H = hasher();
    for (const n of attrs) { const at = g.getAttribute(n); H.arr(at ? at.array : null); }
    H.arr(g.index ? g.index.array : null);
    H.str(g.drawRange.start + ',' + g.drawRange.count + ':' + (o.userData.shape || '') + ':' + (o.userData.lod || ''));
    if (o.isInstancedMesh) H.arr(o.instanceMatrix.array.subarray(0, o.count * 16)), H.arr(o.instanceColor ? o.instanceColor.array.subarray(0, o.count * 3) : null);
    H.arr(o.matrixWorld.elements);
    const m = o.material;
    H.str((m && (m.name || m.type)) + ':' + (m && m.color ? m.color.getHexString() : '') + ':' + (m && m.side) + ':' + (m && m.opacity));
    const pa = g.getAttribute('position');
    return { hash: H.out(), bytes: (o.isInstancedMesh ? 0 : pa.count * 48) + (o.isInstancedMesh ? o.count * 80 : 0) };
  }
  function meshHash(o) {
    const ver = verOf(o);
    let c = meshSig.get(o.uuid);
    if (!c || c.ver !== ver) meshSig.set(o.uuid, (c = Object.assign({ ver }, hashMesh(o))));
    return c;
  }

  // ---- what the scene is now -------------------------------------------------------------------------
  // tiles: key -> { sig, bytes, buildings: [ids] }; whole: id -> { hash, bytes }
  async function survey() {
    const V3 = MB.view3d, sc = V3.liveScene(), THREE = sc.host.THREE;
    const tiles = new Map(), tileOf = EP.tileOf;
    const T = (k) => tiles.get(k) || (tiles.set(k, { parts: [], bytes: 0, buildings: [] }).get(k));
    const whole = new Map();
    const seen = new Set();
    for (const [gk, o, tile] of EP.sceneMeshes(THREE, sc, new Set(EP.SKIP))) {
      const c = meshHash(o);
      c.what = gk + '/' + ((o.material && o.material.name) || (o.parent && o.parent.name) || '');
      seen.add(o.uuid);
      if (tile) {
        const t = T(tile);
        t.parts.push('m' + c.hash);
        (t.what || (t.what = {}))['m' + c.hash] = c.what + ' ' + c.bytes;
        t.bytes += c.bytes;
      } else whole.set(o.uuid, c);
    }
    for (const id of [...meshSig.keys()]) if (!seen.has(id)) meshSig.delete(id);
    // buildings: the ones in a chunk built since the last look get their parts again
    const byId = new Map(D.list('buildings').map((b) => [b.id, b]));
    const live = new Set();
    sc.groups.buildings.traverse((o) => {
      if (!o.isMesh || o.userData.lod === 'far' || !o.userData.ids) return;
      for (const id of o.userData.ids) {
        live.add(id);
        const c = bld.get(id);
        if (c && c.chunk === o.uuid) continue;
        const b = byId.get(id);
        const p = b ? V3.buildingParts(b) : null;
        if (!p) { bld.delete(id); continue; }
        const r = b.resolved.footprint, cc = MB.poly.centroid(r), H = hasher();
        H.arr(p.pos), H.arr(p.col), H.arr(p.uv);
        H.str(JSON.stringify(p.wins) + ':' + (b.name || '') + ':' + b.buildingType);
        bld.set(id, { chunk: o.uuid, tile: tileOf(+cc[0].toFixed(2), +cc[1].toFixed(2)), hash: H.out(), p, bytes: p.pos.length * 16 });
      }
    });
    for (const id of [...bld.keys()]) if (!live.has(id)) bld.delete(id);
    for (const [id, c] of bld) {
      const t = T(c.tile);
      t.parts.push('b' + id + ':' + c.hash);
      t.buildings.push(id);
      t.bytes += c.bytes;
    }
    // the close level's plants, by tile
    const cl = await MB.closeup.cookbook(sc.host);
    const byTile = new Map();
    for (const it of cl.items) {
      const k = tileOf(it.x, it.y);
      (byTile.get(k) || byTile.set(k, []).get(k)).push(it);
    }
    for (const [k, list] of byTile) {
      // (in any order: the editor may list the same plants differently after regrowing them)
      const each = list.map((it) => {
        const h = hasher();
        h.str(it.id);
        for (const v of [it.x, it.y, it.z, it.rot, it.sx, it.sy, it.sz]) h.num(v);
        for (const c of it.colours) if (c) for (const v of c) h.num(v);
        return h.out();
      }).sort();
      const H = hasher();
      H.str(each.join(','));
      const t = T(k);
      t.parts.push('c' + H.out());
      t.bytes += list.length * 60;
    }
    for (const t of tiles.values()) t.sig = t.parts.sort().join('|');
    return { sc, THREE, cl, tiles, whole };
  }

  // ---- sending ---------------------------------------------------------------------------------------
  // everything that differs from what the game has (all of it after a reset), in messages
  async function send(reset) {
    if (sending || !ws || ws.readyState !== 1) return;
    sending = true;
    const t0 = performance.now();
    try {
      if (reset) (sentTiles = new Map()), (sentWhole = new Map());
      const S = await survey();
      const tiles = [], whole = [], gone = [];
      for (const [k, t] of S.tiles) if (sentTiles.get(k) !== t.sig) tiles.push([k, t.bytes]);
      for (const k of sentTiles.keys()) if (!S.tiles.has(k)) tiles.push([k, 0]); // emptied: goes
      for (const [id, c] of S.whole) if (sentWhole.get(id) !== c.hash) whole.push([id, c.bytes]);
      for (const id of sentWhole.keys()) if (!S.whole.has(id)) gone.push(id);
      if (!reset && !tiles.length && !whole.length && !gone.length) return;
      // batches of about MAX bytes: whole meshes first (the ground under everything), then tiles
      const batches = [];
      let cur = null;
      const add = (kind, k, bytes) => {
        if (!cur || (cur.bytes + bytes > MAX && cur.bytes > 0)) batches.push((cur = { tiles: new Set(), whole: new Set(), bytes: 0 }));
        cur[kind].add(k);
        cur.bytes += bytes;
      };
      whole.forEach(([id, b]) => add('whole', id, b));
      tiles.forEach(([k, b]) => add('tiles', k, b));
      if (!batches.length) batches.push({ tiles: new Set(), whole: new Set(), bytes: 0 });
      let bytes = 0;
      for (let i = 0; i < batches.length; i++) {
        const B = batches[i];
        const parts = [];
        for (const k of B.tiles) for (const id of (S.tiles.get(k) || { buildings: [] }).buildings) parts.push({ id, p: bld.get(id).p });
        const res = await EP.pack({
          THREE: S.THREE, parts, ids: true, wholeBins: true, only: B,
          scene: async () => S.sc, close: async () => S.cl,
        });
        const frame = EP.update(res, { reset: reset && i === 0, gone: i === 0 ? gone : [] });
        ws.send(frame);
        bytes += frame.length;
        L.stats.messages++;
        // (let the socket drain and the page breathe between big messages)
        while (ws && ws.bufferedAmount > 8e6) await new Promise((r) => setTimeout(r, 20));
      }
      // (what went, for tests: each changed whole mesh, and per tile the parts that differ)
      L.stats.detail = {
        whole: whole.map(([id, b]) => S.whole.get(id).what + ' ' + b),
        tiles: tiles.map(([k]) => {
          const t = S.tiles.get(k), wasList = (sentParts.get(k) || '').split('|'), was = new Set(wasList), now = new Set(t ? t.parts : []);
          const label = (p) => (t && t.what && t.what[p]) || (sentWhat.get(p) || p.slice(0, 14));
          return k + ': +' + (t ? t.parts.filter((p) => !was.has(p)).map(label).join(', ') : 'gone') + ' / -' + wasList.filter((p) => p && !now.has(p)).map(label).join(', ') + ` (${wasList.length} -> ${t ? t.parts.length : 0} parts)`;
        }),
      };
      for (const [k] of tiles) S.tiles.has(k) ? sentTiles.set(k, S.tiles.get(k).sig) : sentTiles.delete(k);
      for (const [k] of tiles) sentParts.set(k, S.tiles.has(k) ? S.tiles.get(k).sig : '');
      for (const [k] of tiles) if (S.tiles.has(k) && S.tiles.get(k).what) for (const [p, w] of Object.entries(S.tiles.get(k).what)) sentWhat.set(p, w);
      for (const [id] of whole) sentWhole.set(id, S.whole.get(id).hash);
      for (const id of gone) sentWhole.delete(id);
      L.stats.bytes += bytes;
      L.stats.sends++;
      L.stats.lastMs = Math.round(performance.now() - t0);
      L.stats.last = `${tiles.length} tiles, ${whole.length} meshes, ${gone.length} gone · ${(bytes / 1e6).toFixed(1)} MB in ${batches.length} message${batches.length > 1 ? 's' : ''} · ${L.stats.lastMs} ms`;
      if (reset) setState('live');
      refresh();
    } catch (e) {
      console.error('live link:', e);
      MB.ui.toast('Live link: could not send the scene (' + ((e && e.message) || e) + ')', 'error');
    } finally {
      sending = false;
    }
  }

  // after an edit: once the 3D view has caught up (and the edit has paused), send what changed
  function tick() {
    if (L.state !== 'live' && L.state !== 'syncing') return;
    const V3 = MB.view3d;
    if (V3.pending()) {
      // (the 3D view may be hidden, or drawing slowly: build here too, a tenth of a second a go)
      const t0 = performance.now();
      while (V3.pending() && performance.now() - t0 < 100) V3.sync();
      if (V3.pending()) return;
    }
    if (L.state === 'syncing') return send(true);
    if (dirty && performance.now() - lastChange > 300 && !sending) {
      dirty = false;
      send(false);
    }
  }
  const changed = () => {
    dirty = true;
    lastChange = performance.now();
  };
  D.on('change', changed);
  D.on('load', () => {
    if (L.state === 'live') setState('syncing'); // a different map: start again
  });
  if (MB.bus) for (const ev of ['terrain', 'trees']) MB.bus.on(ev, changed);

  // ---- the connection ----------------------------------------------------------------------------------
  L.connect = function () {
    if (ws) return;
    const V3 = MB.view3d;
    if (!V3.ready) return MB.ui.toast('Open the 3D view first: the live link sends what it draws', 'error');
    setState('connecting');
    try {
      ws = new WebSocket(L.url);
    } catch (e) {
      ws = null;
      setState('off');
      return MB.ui.toast('Live link: ' + e.message, 'error');
    }
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => {
      const m = MB.terrain && MB.terrain.meta ? MB.terrain.meta() : null;
      ws.send(EP.frame({ type: 'hello', map: (D.world && D.world.meta && D.world.meta.name) || 'map', size: m ? m.sizeMeters || null : null, tileSize: EP.TILE }, []));
    };
    ws.onmessage = (ev) => {
      let j;
      try { j = JSON.parse(typeof ev.data === 'string' ? ev.data : new TextDecoder().decode(ev.data)); } catch (e) { return; }
      if (j.type === 'hello') {
        // every tile built while linked (see the top of this file), then the whole scene
        wasAllTiles = V3.allTiles;
        V3.allTiles = true;
        setState('syncing');
      } else if (j.type === 'focus') {
        L.focus = [j.x, j.y];
        refresh();
      }
    };
    ws.onclose = () => {
      const was = L.state;
      ws = null;
      V3.allTiles = wasAllTiles;
      setState('off');
      if (was === 'connecting') MB.ui.toast('Live link: no game is listening on ' + L.url.replace('ws://', '') + ' (run it with --live)', 'error');
    };
    ws.onerror = () => {};
    timer = timer || setInterval(tick, 250);
  };
  L.disconnect = function () {
    if (ws) ws.close();
  };
  function setState(s) {
    L.state = s;
    if (s === 'off' && timer) clearInterval(timer), (timer = null);
    refresh();
  }
  function refresh() {
    if (MB.view3d.ready) MB.view3d.closeHost().refreshHud();
  }

  // the chip in the 3D view's bar
  L.chip = function () {
    const label = { off: 'Live link', connecting: 'Live link…', syncing: 'Live link: sending…', live: 'Live link ●' }[L.state];
    const tip = L.state === 'off'
      ? 'Keep a running game in step with this map: start the game with --live (mapbuilder-godot), then click. It listens on ' + L.url.replace('ws://', '')
      : `Connected to ${L.url.replace('ws://', '')}. ${L.stats.messages} messages, ${(L.stats.bytes / 1e6).toFixed(0)} MB sent.` +
        (L.stats.last ? ' Last: ' + L.stats.last + '.' : '') + (L.focus ? ` The game's player is at ${L.focus[0].toFixed(0)}, ${L.focus[1].toFixed(0)}.` : '') + ' Click to disconnect.';
    return MB.ui.chip(label, L.state !== 'off', tip, () => (L.state === 'off' ? L.connect() : L.disconnect()));
  };
  // nothing waiting to be sent (tests)
  L.idle = () => L.state === 'live' && !sending && !dirty && !MB.view3d.pending();
  L._debug = () => ({ sentTiles, sentWhole, meshSig, bld, survey });
})();
