// The engine cookbook's packer: the editor's own 3D scene, laid out for an engine (Godot first).
// Used by the cookbook export (mapbuilder-godot spike/cookbook_node.mjs runs the editor's scripts
// in Node) and by the live link (LIVE_LINK_PLAN.md), so both send the same bytes.
//
// A package is an index (cookbook.json) and bins of numbers: bin 0 (cookbook.bin) holds the
// shapes several tiles share and the layers drawn whole (ground, roads, rail, water, surfaces, far
// trees); every other bin is one 256 m tile's (tiles/<ix>_<iy>.bin): its buildings, the meshes
// built for it, the meshes no bigger than a tile and a half whose middle is in it, and its close
// plants. An array in the index is [byte offset, count, type ('f' float32, 'i' uint32), stored
// bytes (0: as is; else that many bytes of zstd), bin].
//
// Everything is in Godot's terms: three's axes are Godot's, but three's faces are anticlockwise
// and Godot's clockwise, so every triangle is turned round; colours are RGBA; MultiMesh buffers
// are ready to use (per instance a 3x4 row-major transform, then RGBA, then custom data).
(function () {
  'use strict';
  const EP = (MB.enginePack = {});
  const TILE = (EP.TILE = 256);
  const tileOf = (EP.tileOf = (x, y) => Math.floor(x / TILE) + ',' + Math.floor(y / TILE));
  // the layers drawn whole, whatever their size
  const WHOLE = new Set(['ground', 'roads', 'rail', 'water', 'surfaces']);
  const SIDES = ['front', 'back', 'double'];

  // ---- geometry in Godot's terms -------------------------------------------------------------
  // each triangle's 2nd and 3rd corners swapped (k numbers a corner)
  const swap = (EP.swap = (src, k) => {
    const out = new Float32Array(src.length);
    for (let t = 0; t < src.length; t += 3 * k) {
      out.set(src.subarray(t, t + k), t);
      out.set(src.subarray(t + 2 * k, t + 3 * k), t + k);
      out.set(src.subarray(t + k, t + 2 * k), t + 2 * k);
    }
    return out;
  });
  const rgba = (EP.rgba = (c) => {
    const out = new Float32Array((c.length / 3) * 4);
    for (let i = 0, j = 0; i < c.length; i += 3, j += 4) (out[j] = c[i]), (out[j + 1] = c[i + 1]), (out[j + 2] = c[i + 2]), (out[j + 3] = 1);
    return out;
  });
  // (Godot's own generate_normals smooths shared corners: buildings want them flat)
  const flatNormals = (EP.flatNormals = (pos) => {
    const n = new Float32Array(pos.length);
    for (let t = 0; t + 8 < pos.length; t += 9) {
      const ux = pos[t + 3] - pos[t], uy = pos[t + 4] - pos[t + 1], uz = pos[t + 5] - pos[t + 2];
      const vx = pos[t + 6] - pos[t], vy = pos[t + 7] - pos[t + 1], vz = pos[t + 8] - pos[t + 2];
      let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      const l = Math.hypot(x, y, z) || 1;
      for (let k = 0; k < 3; k++) (n[t + k * 3] = x / l), (n[t + k * 3 + 1] = y / l), (n[t + k * 3 + 2] = z / l);
    }
    return n;
  });
  // a MultiMesh buffer: per instance a 3x4 row-major transform, then (if coloured) RGBA, then
  // (if given) the custom data: a placed garden plant's anchor (three x, z), for plantCloseMat
  const multimesh = (EP.multimesh = (mat16, cols, n, anc) => {
    const st = 12 + (cols ? 4 : 0) + (anc ? 4 : 0), out = new Float32Array(n * st);
    for (let i = 0; i < n; i++) {
      const e = mat16.subarray(i * 16, i * 16 + 16), o = i * st;
      out.set([e[0], e[4], e[8], e[12], e[1], e[5], e[9], e[13], e[2], e[6], e[10], e[14]], o);
      if (cols) out.set([cols[i * 3], cols[i * 3 + 1], cols[i * 3 + 2], 1], o + 12);
      if (anc) out.set([anc[i * 2], anc[i * 2 + 1], 0, 0], o + (cols ? 16 : 12));
    }
    return out;
  });

  // ---- the scene's meshes, by tile ------------------------------------------------------------------
  // Every mesh of the scene an engine draws (not the close level's own, not empty ones), with the
  // tile it goes with: the tile it was built for (view3d's tiled layers, or the piece of a layer
  // cut up by tile: roads, rail, surfaces), else the tile under its
  // middle if it is no bigger than a tile and a half; null for the ground, roads, rail, water and
  // far trees, which are drawn whole. [[group, mesh, tile], ...]
  EP.sceneMeshes = function (THREE, sc, skip) {
    const BB = new THREE.Box3(), out = [];
    for (const [gk, grp] of Object.entries(sc.groups)) {
      if (skip.has(gk)) continue;
      grp.updateMatrixWorld(true);
      grp.traverse((o) => {
        if (!o.isMesh || o.userData.lodAll || (o.isInstancedMesh && !o.count) || o.name === 'close-trees' || (o.parent && /^close-/.test(o.parent.name))) return;
        const g = o.geometry;
        if (!g.getAttribute('position') || !g.getAttribute('position').count) return;
        let tile = null;
        for (let p = o; p; p = p.parent) if (p.userData && p.userData.tile) { tile = p.userData.tile; break; } // (a cut-up layer: its own; a tiled layer: its group's)
        if (!tile && !WHOLE.has(gk) && o.userData.lod !== 'far') {
          if (o.isInstancedMesh) o.computeBoundingBox(), BB.copy(o.boundingBox);
          else g.computeBoundingBox(), BB.copy(g.boundingBox);
          BB.applyMatrix4(o.matrixWorld);
          if (!BB.isEmpty() && Math.max(BB.max.x - BB.min.x, BB.max.z - BB.min.z) <= TILE * 1.5) tile = tileOf((BB.min.x + BB.max.x) / 2, -(BB.min.z + BB.max.z) / 2);
        }
        out.push([gk, o, tile]);
      });
    }
    return out;
  };
  EP.SKIP = ['buildings', 'windows', 'water']; // drawn from the buildings' own parts (and water by the engine)

  // ---- the package -----------------------------------------------------------------------------
  // opts:
  //   THREE      three.js (Box3, Matrix4)
  //   parts      [{ id, p }]: the buildings to pack, p from MB.view3d.buildingParts
  //   scene()    async: the 3D scene as MB.view3d.cookbookScene gives it ({ groups, mats, host })
  //   close(host) async: the close level's plants as MB.closeup.cookbook gives them
  //   compress   (bytes) -> zstd bytes, or nothing to store every array as it is
  //   skip       scene groups left out (default buildings, windows, water: drawn from `parts`)
  //   opcheck    check the placed door and window designs against the parts drawn in place
  //   log        (text) -> void
  // and for the live link:
  //   only       { tiles: Set of tile keys, whole: Set of mesh ids or 'all' }: pack just these
  //              (buildings, tile meshes and close plants of those tiles; those whole meshes)
  //   ids        each scene mesh's entry carries `id` (its three.js uuid, which the editor keeps
  //              while the mesh lives: a ground chunk refilled in place keeps its id)
  //   wholeBins  each whole mesh's arrays in a bin of its own ('whole/<id>'), so an engine can let
  //              one go when it is replaced
  // Returns { bins: [{ name, bufs, bytes, tile }], index, textures, stats }; with `only`, the
  // index's `tiles` has every packed tile (empty ones too) and `whole` the ids of the whole meshes
  // there are now (to find the ones gone).
  EP.pack = async function (opts) {
    const THREE = opts.THREE, log = opts.log || (() => {});
    const compress = opts.compress || null;
    const bins = [{ name: 'cookbook.bin', bufs: [], bytes: 0 }], binOf = new Map([['', 0]]);
    let cur = 0; // the bin being written
    const binFor = (tile) => {
      if (!tile) return 0;
      if (tile.startsWith('whole/')) {
        if (!binOf.has(tile)) binOf.set(tile, bins.length), bins.push({ name: tile, bufs: [], bytes: 0 });
        return binOf.get(tile);
      }
      if (!binOf.has(tile)) {
        binOf.set(tile, bins.length);
        bins.push({ name: 'tiles/' + tile.replace(',', '_') + '.bin', bufs: [], bytes: 0, tile });
      }
      return binOf.get(tile);
    };
    let bytes = 0, rawBytes = 0;
    // an array into the current bin
    const put = (arr, type = 'f') => {
      const ta = type === 'i' ? (arr instanceof Uint32Array ? arr : Uint32Array.from(arr)) : arr instanceof Float32Array ? arr : Float32Array.from(arr);
      let b = new Uint8Array(ta.buffer, ta.byteOffset, ta.byteLength);
      rawBytes += b.length;
      let packed = 0;
      if (compress && b.length >= 512) {
        const c = compress(b);
        if (c && c.length < b.length * 0.9) (b = c), (packed = c.length);
      }
      const B = bins[cur];
      B.bufs.push(b);
      const at = B.bytes;
      B.bytes += b.length;
      bytes += b.length;
      return [at, ta.length, type, packed, cur];
    };
    // A buffer already written (shared tree shapes, shared placements). One that more than one bin
    // uses (counted beforehand in `users`) goes into the shared bin.
    const seen = new Map(), users = new Map(); // key -> Set of bins that use it
    const shared = (key) => users.has(key) && users.get(key).size > 1;
    const inBin = (key, fn) => {
      const was = cur;
      if (shared(key)) cur = 0;
      try { return fn(); } finally { cur = was; }
    };
    const putOnce = (arr, type, key = arr) => {
      if (!seen.has(key)) seen.set(key, inBin(key, () => put(arr, type)));
      return seen.get(key);
    };
    // plain arrays (non-indexed, three's winding) -> Godot arrays
    const godotTris = (pos, nrm, col, uv) => ({
      pos: put(swap(pos, 3)), nrm: put(swap(nrm || flatNormals(pos), 3)), col: col ? put(rgba(swap(col, 3))) : null, uv: uv ? put(swap(uv, 2)) : null, idx: null,
    });
    const geoOf = (g, dr) => {
      const key = g.getAttribute('position').array;
      const k2 = dr ? g.uuid + ':' + dr.join(',') : key; // shapes shared by many meshes are written once; a drawn part is its own
      if (seen.has(k2)) return seen.get(k2);
      return inBin(k2, () => geoWrite(g, dr, k2));
    };
    const geoWrite = (g, dr, k2) => {
      // (per-instance attributes ride with the instances, not the shape)
      const A = (nm) => (g.getAttribute(nm) && !g.getAttribute(nm).isInstancedBufferAttribute ? g.getAttribute(nm).array : null);
      let out;
      if (g.index) {
        let ix = g.index.array;
        if (dr) ix = ix.subarray(dr[0], Math.min(ix.length, dr[0] + dr[1]));
        const r = new Uint32Array(ix.length - (ix.length % 3));
        for (let t = 0; t < r.length; t += 3) (r[t] = ix[t]), (r[t + 1] = ix[t + 2]), (r[t + 2] = ix[t + 1]);
        out = { pos: put(A('position')), nrm: A('normal') ? put(A('normal')) : null, col: A('color') ? put(rgba(A('color'))) : null, uv: A('uv') ? put(A('uv')) : null, idx: put(r, 'i') };
        if (A('anchor')) out.an = put(A('anchor'));
        if (A('sp')) out.sp = put(A('sp'));
      } else {
        const cut = (a, k) => (a && dr ? a.subarray(dr[0] * k, Math.min(a.length, (dr[0] + dr[1]) * k)) : a);
        const pos = cut(A('position'), 3);
        out = godotTris(pos.subarray(0, pos.length - (pos.length % 9)), cut(A('normal'), 3), cut(A('color'), 3), cut(A('uv'), 2));
        // the plant a corner belongs to (map x, -y), for the hand-over to the close level (plantCloseMat)
        if (A('anchor')) out.an = put(swap(cut(A('anchor'), 2).subarray(0, (pos.length - (pos.length % 9)) / 3 * 2), 2));
        // a painted surface's pattern coordinates (along, across, pattern), for surfaceDetail
        if (A('sp')) out.sp = put(swap(cut(A('sp'), 3).subarray(0, pos.length - (pos.length % 9)), 3));
      }
      seen.set(k2, out);
      return out;
    };

    // buildings, with their door and window parts. Each carries its own record from this same run
    // (key, type, pad height, entrances), so the doors and entrances always match what was drawn,
    // whatever package the engine also loads.
    const Ex = MB.exporter, keys = new Map(), byB = new Map(MB.doc.list('buildings').map((b) => [b.id, b]));
    const recOf = (id) => {
      const b = byB.get(id), r = b.resolved, c = MB.poly.centroid(r.footprint), Tn = MB.terrain;
      const gh = +(MB.surfaces && MB.surfaces.liftPad ? MB.surfaces.liftPad(b, Tn.padHeight(b)) : Tn.padHeight(b)).toFixed(2);
      const op = Ex.openingsOf(b, gh);
      return { id, key: Ex.buildingKey(b, keys), buildingType: b.buildingType, name: b.name || null, groundHeight: gh, center: [+c[0].toFixed(2), +c[1].toFixed(2)], resolved: { entrances: op.entrances } };
    };
    // door and window parts: each distinct design once (js/openings.js O.designs), and per
    // building the placements of each design it uses, as MultiMesh buffers
    const designs = {};
    let opChecked = 0, opBad = 0;
    const only = opts.only || null;
    const wantTile = (k) => !only || only.tiles.has(k);
    const wantWhole = (id) => !only || only.whole === 'all' || only.whole.has(id);
    const buildings = opts.parts.filter(({ id }) => {
      if (!only) return true;
      const r = byB.get(id) && byB.get(id).resolved, c = r && r.footprint ? MB.poly.centroid(r.footprint) : null;
      return c && wantTile(tileOf(+c[0].toFixed(2), +c[1].toFixed(2)));
    }).map(({ id, p }) => {
      const rec = recOf(id);
      cur = binFor(tileOf(rec.center[0], rec.center[1]));
      const e = Object.assign({ id, wins: p.wins, rec, tile: bins[cur].tile }, godotTris(Float32Array.from(p.pos), null, Float32Array.from(p.col), p.uv ? Float32Array.from(p.uv) : null));
      const placed = MB.openings.designs(p.wins, designs);
      if (placed.length) {
        const byD = new Map();
        for (const [d, m] of placed) (byD.get(d) || byD.set(d, []).get(d)).push(...m);
        e.opi = [...byD].map(([d, ms]) => ({ d, n: ms.length / 12, buf: put(Float32Array.from(ms)) }));
      }
      // the placed designs give back exactly the parts the editor draws in place
      if (opts.opcheck && opChecked < 40) {
        opChecked++;
        const g = MB.openings.build(THREE, p.wins, 0, 0, 1e12), want = g ? Array.from(g.getAttribute('position').array) : [];
        const got = [];
        for (const [d, m] of placed) {
          const P = designs.list[d].pos;
          for (let i = 0; i < P.length; i += 3) got.push(m[0] * P[i] + m[1] * P[i + 1] + m[2] * P[i + 2] + m[3], m[4] * P[i] + m[5] * P[i + 1] + m[6] * P[i + 2] + m[7], m[8] * P[i] + m[9] * P[i + 1] + m[10] * P[i + 2] + m[11]);
        }
        // (the same parts in the same order: corner by corner, to a tenth of a millimetre)
        let worst = got.length === want.length ? 0 : Infinity;
        for (let i = 0; i < got.length && worst < Infinity; i++) worst = Math.max(worst, Math.abs(got[i] - want[i]));
        if (worst > 1e-4) { opBad++; if (opBad < 3) log('openings mismatch ' + id + ' ' + got.length + ' ' + want.length + ' ' + worst); }
      }
      return e;
    });
    cur = 0;
    if (opts.opcheck) log(`openings: placed designs match the drawn parts in ${opChecked - opBad} of ${opChecked} buildings`);
    const openings = (designs.list || []).map((d) => godotTris(Float32Array.from(d.pos), Float32Array.from(d.nrm), Float32Array.from(d.col), null));
    log(`openings: ${openings.length} designs`);

    // the scene. Which tile each mesh goes with: the tile it was built for (view3d's tiled
    // layers), else the tile under its middle if it is no bigger than a tile and a half; the
    // ground, roads, rail, water and far trees are drawn whole (always loaded).
    const sc = await opts.scene();
    const matName = new Map(Object.entries(sc.mats).map(([k, m]) => [m, k]));
    for (const m of (sc.mats.surface && sc.mats.surface.families) || []) matName.set(m, 'surface'); // (compiled in families: js/view3d.js)
    const meshes = [];
    const skip = opts.skip || new Set(EP.SKIP);
    const I4 = new THREE.Matrix4();
    const list = [], wholeIds = [];
    for (const [gk, o, tile] of EP.sceneMeshes(THREE, sc, skip)) {
      const g = o.geometry;
      if (!tile) wholeIds.push(o.uuid);
      if (tile ? !wantTile(tile) : !wantWhole(o.uuid)) continue;
      const bin = binFor(tile || (opts.wholeBins ? 'whole/' + o.uuid : null));
      const dr = g.drawRange, part = dr && (dr.start || dr.count !== Infinity) ? [dr.start, dr.count] : null;
      const gkey = o.userData.shape ? MB.view3d.unitGeo(o.userData.shape).getAttribute('position').array : part ? g.uuid + ':' + part.join(',') : g.getAttribute('position').array;
      for (const key of [gkey, o.isInstancedMesh ? o.instanceMatrix : null]) if (key) (users.get(key) || users.set(key, new Set()).get(key)).add(bin);
      list.push([gk, o, tile, bin, part]);
    }
    for (const [gk, o, tile, bin, part] of list) {
      cur = bin;
      const g = o.geometry, m = o.material;
      const e = {
        // a placed unit shape (view3d UNIT_SHAPES) is written once, however many meshes place it
        group: gk, mat: matName.get(m) || m.type, lod: o.userData.lod || null, lodRange: o.userData.lodRange || null, geo: o.userData.shape ? geoOf(MB.view3d.unitGeo(o.userData.shape), null) : geoOf(g, part),
        xf: o.matrixWorld.equals(I4) ? null : Array.from(o.matrixWorld.elements),
        color: m.color ? [m.color.r, m.color.g, m.color.b] : [1, 1, 1], vc: !!m.vertexColors, side: SIDES[m.side] || 'front',
        opacity: m.transparent ? m.opacity : 1, flat: !!o.userData.flat, cast: !!o.castShadow,
      };
      if (tile) e.tile = tile;
      if (opts.ids) e.id = o.uuid;
      if (o.isInstancedMesh) {
        const an = g.getAttribute('anchor') && g.getAttribute('anchor').isInstancedBufferAttribute ? g.getAttribute('anchor').array : null;
        e.inst = { n: o.count, colors: !!o.instanceColor, custom: !!an, buf: putOnce(multimesh(o.instanceMatrix.array, o.instanceColor && o.instanceColor.array, o.count, an), 'f', o.instanceMatrix) };
      }
      meshes.push(e);
    }
    cur = 0;

    // the close level's plants: each model once (in the shared bin), the plants by tile
    const cl = await opts.close(sc.host);
    const byId = {};
    for (const it of cl.items) if (wantTile(tileOf(it.x, it.y))) (byId[it.id] = byId[it.id] || []).push(it);
    const close = { radius: cl.radius, band: cl.band, models: {} }, closeByTile = [];
    const textures = new Set();
    for (const [id, its] of Object.entries(byId)) {
      const parts = cl.models[id].map((p) => {
        if (p.tex) textures.add(p.tex);
        if (p.ntex) textures.add(p.ntex);
        return { geo: geoOf(p.geo, null), tex: p.tex, ntex: p.ntex, kind: p.kind, mat: p.mat };
      });
      close.models[id] = { parts };
      // per plant x, y, z (map), rot, sx, sy, sz; then one colour per part
      const byTile = new Map();
      for (const it of its) {
        const k = tileOf(it.x, it.y);
        (byTile.get(k) || byTile.set(k, []).get(k)).push(it);
      }
      for (const [k, list] of byTile) {
        const xf = new Float32Array(list.length * 7), cols = new Float32Array(list.length * parts.length * 4);
        list.forEach((it, i) => {
          xf.set([it.x, it.y, it.z, it.rot, it.sx, it.sy, it.sz], i * 7);
          it.colours.forEach((c, j) => cols.set([...(c || [1, 1, 1]), 1], (j * list.length + i) * 4));
        });
        cur = binFor(k);
        closeByTile.push([k, id, { n: list.length, xf: put(xf), col: put(cols) }]);
        cur = 0;
      }
    }
    // the lawn's tufts (the close level grows them round the camera: C.grassRule)
    close.grass = {};
    for (const id of ['Grass_Common_Short', 'Grass_Common_Tall', 'Clover_1']) {
      if (!MB.natureKit || !MB.natureKit.models[id]) continue;
      close.grass[id] = MB.closeup.cookbookModel(id).map((p) => {
        if (p.tex) textures.add(p.tex);
        return { geo: geoOf(p.geo, null), tex: p.tex, ntex: p.ntex, kind: p.kind, mat: p.mat };
      });
    }
    close.textures = [...textures];

    // each tile's part of the index: its buildings, meshes and close plants (in its own bin)
    const tiles = {};
    const tileRec = (k) => tiles[k] || (tiles[k] = { bin: binOf.get(k), buildings: [], meshes: [], close: {} });
    for (const b of buildings) if (b.tile) tileRec(b.tile).buildings.push(b);
    const whole = [];
    for (const e of meshes) (e.tile ? tileRec(e.tile).meshes : whole).push(e);
    for (const [k, id, v] of closeByTile) tileRec(k).close[id] = v;
    if (only) for (const k of only.tiles) tileRec(k);
    const index = { version: 4, layout: 'godot', tileSize: TILE, bins: bins.map((B) => B.name), openings, meshes: whole, close, tiles };
    if (only) index.whole = wholeIds;
    return {
      bins, index, textures: [...textures],
      stats: { bytes, rawBytes, buildings: buildings.length, meshes: meshes.length, closePlants: Object.values(byId).reduce((n, a) => n + a.length, 0), models: Object.keys(byId).length, tiles: Object.keys(tiles).length },
    };
  };

  // ---- live link messages ------------------------------------------------------------------------
  // One binary WebSocket frame: the JSON's length (4 bytes, little-endian), the JSON, then the
  // message's bins one after another (`bins` in the JSON gives their lengths). Array refs point
  // into those bins by their index in the message.
  EP.frame = function (json, bins) {
    const lens = bins ? bins.map((B) => B.bytes) : [];
    const head = new TextEncoder().encode(JSON.stringify(Object.assign({}, json, { bins: lens })));
    const total = 4 + head.length + lens.reduce((a, b) => a + b, 0);
    const out = new Uint8Array(total);
    new DataView(out.buffer).setUint32(0, head.length, true);
    out.set(head, 4);
    let at = 4 + head.length;
    for (const B of bins || []) for (const b of B.bufs) out.set(b, at), (at += b.length);
    return out;
  };
  // A packed scene (EP.pack) as an update: `reset` drops whatever the engine shows first; `gone`
  // lists whole mesh ids no longer there. Tiles in the index are replaced whole (an empty one
  // goes).
  EP.update = function (res, { reset = false, gone = [] } = {}) {
    const ix = res.index;
    const whole = {};
    for (const e of ix.meshes) whole[e.id] = e;
    for (const id of gone) whole[id] = null;
    return EP.frame({ type: 'update', reset, tileSize: ix.tileSize, openings: ix.openings, close: ix.close, whole, tiles: ix.tiles }, res.bins);
  };
})();
