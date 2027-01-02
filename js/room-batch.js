// Rooms drawn together. A room (js/interiors-live.js) is some sixty small draws, each with the room's own copy of its
// material; eighteen rooms made the processor spend five times longer on a picture than the whole street outside. Here
// every room shares one material a kind, and what is made of a kind is drawn in one go, whichever room it stands in:
//
//   RB.take(room)   the finished group's meshes moved into the shared batches, not shown yet. A promise: true once its
//                   shaders are ready; false: nothing was moved (no row free, a room too large, an older catalog's)
//   RB.show(grp, on), RB.free(grp), RB.sync()   (sync: doors that swung, the light of the room you are in)
//
// A room's lamps, its level and the light worked out for it (js/room-light.js) were its materials' uniforms. They are a
// row of a table now, read in the shader (js/furnish.js F.tableShader) by the row number each item of a batch carries.
// The room's set of uniforms (F.roomSet) is still what the lamps are written to; `put` copies it to its row.
// A material takes part when it carries `share` (F.material, I.threeSteps); any other mesh stays in the group and is
// drawn as it was. Nothing of this is saved: how it is drawn, never what is there.
(function () {
  const MB = window.MB, RB = (MB.roomBatch = {});
  const ROWS = 64, VOL = [256, 8], FLOOR = [512, 256, 4]; // (a place in each picture: F.tableShader's sizes)
  const LEAST = 1500, GROWS = 150000, MOST = 400000; // corners: the smallest batch; a batch grows where it is up to GROWS (it is sent again whole); past that another is opened
  const BUDGET = 6, SEND = 2e6; // (ms of work a frame; bytes of new batches a frame)
  RB.enabled = true;
  RB.stats = { rooms: 0, batches: 0, items: 0, mb: 0 };
  const rooms = new Map(), rows = new Array(ROWS).fill(null), kinds = new Map(); // grp -> its record; kind -> {mat, pages}
  let T = null, host = null, table = null, tabTex = null, volTex = null, floorTex = null, wide = 0, none = null;
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

  function start(F) {
    host = MB.view3d.walkHost(); T = host.THREE; wide = F.ROOM_ROW.WIDE;
    const pic = (w, h, type, data) => { const t = new T.DataTexture(data, w, h, T.RGBAFormat, type); t.generateMipmaps = false; t.needsUpdate = true; return t; };
    tabTex = pic(wide, ROWS, T.FloatType, new Float32Array(wide * ROWS * 4));
    volTex = pic(VOL[0] * VOL[1], (VOL[0] * ROWS) / VOL[1], T.UnsignedByteType, new Uint8Array(VOL[0] * VOL[0] * ROWS * 4));
    floorTex = pic(FLOOR[0] * FLOOR[2], (FLOOR[1] * ROWS) / FLOOR[2], T.UnsignedByteType, new Uint8Array(FLOOR[0] * FLOOR[1] * ROWS * 4));
    for (const t of [volTex, floorTex]) t.minFilter = t.magFilter = T.LinearFilter;
    table = { table: { uRoomTable: { value: tabTex }, uRoomVol: { value: volTex }, uRoomFloor: { value: floorTex } } };
  }

  // ---- a room's row ------------------------------------------------------------------------------
  const volFits = (g) => { const a = Math.floor(VOL[0] / g.vx); return a > 0 && Math.ceil(g.vz / a) * g.vy <= VOL[0]; };
  const floorFits = (g) => Math.max(g.fw, g.fh) <= FLOOR[0] && Math.min(g.fw, g.fh) <= FLOOR[1];
  // (asked before it is worked out: js/room-light.js RL.solve's own sizes)
  const fits = ({ W, D, H }) => { const t = Math.max(0.055, Math.sqrt((W * D) / 30000)), v = Math.max(0.24, Math.cbrt((W * D * H) / 26000)), n = (a, b) => Math.max(2, Math.ceil(a / b)); return floorFits({ fw: n(W, t), fh: n(D, t) }) && volFits({ vx: n(W, v), vy: n(H, v), vz: n(D, v) }); };
  // (the light worked out, got: laid slice by slice into the room's place in the picture)
  function light(r, got) {
    if (r.got === got) return;
    r.got = got;
    if (!got) return;
    const send = (data, w, h, to, x, y) => { const t = new T.DataTexture(data, w, h, T.RGBAFormat, T.UnsignedByteType); t.needsUpdate = true; host.renderer.copyTextureToTexture(t, to, null, new T.Vector2(x, y)); t.dispose(); };
    const a = Math.floor(VOL[0] / got.vx), n = Math.min(a, got.vz), w = n * got.vx, h = Math.ceil(got.vz / a) * got.vy, out = new Uint8Array(w * h * 4);
    for (let k = 0; k < got.vz; k++) for (let j = 0; j < got.vy; j++) { const at = (Math.floor(k / a) * got.vy + j) * w + (k % a) * got.vx, from = (k * got.vy + j) * got.vx * 4; out.set(got.vol.subarray(from, from + got.vx * 4), at * 4); }
    send(out, w, h, volTex, (r.row % VOL[1]) * VOL[0], Math.floor(r.row / VOL[1]) * VOL[0]);
    const turned = got.fh > FLOOR[1]; let f = got.floor;
    if (turned) { f = new Uint8Array(got.floor.length); for (let j = 0; j < got.fh; j++) for (let i = 0; i < got.fw; i++) for (let q = 0; q < 4; q++) f[(i * got.fh + j) * 4 + q] = got.floor[(j * got.fw + i) * 4 + q]; }
    send(f, turned ? got.fh : got.fw, turned ? got.fw : got.fh, floorTex, (r.row % FLOOR[2]) * FLOOR[0], Math.floor(r.row / FLOOR[2]) * FLOOR[1]);
  }
  function put(r) {
    const L = r.set.lamps, d = tabTex.image.data, o = r.row * wide * 4, e = L.uRLInv.value.elements, got = r.set.got || null;
    light(r, got);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) d[o + i * 4 + j] = e[j * 4 + i];
    const n = L.uRLCount.value, to = (k, ...v) => d.set(v, o + k * 4);
    to(3, n, L.uRLBounce.value, L.uRLWall.value, r.set.env.value);
    to(4, got ? 1 : 0, ...(got ? [got.W, got.H, got.D] : [1, 1, 1]));
    if (got) { const t = got.fh > FLOOR[1]; to(5, got.vx, got.vy, got.vz, Math.floor(VOL[0] / got.vx)); to(6, t ? got.fh : got.fw, t ? got.fw : got.fh, t ? 1 : 0, 0); }
    to(7, r.grid[0], r.grid[1], 0, 0);
    for (let i = 0; i < n; i++) ['uRLPos', 'uRLCol', 'uRLDir', 'uRLBox'].forEach((k, q) => { const v = L[k].value[i]; to(10 + i * 4 + q, v.x, v.y, v.z, v.w); });
    r.env = r.set.env.value;
    tabTex.needsUpdate = true;
  }
  // (its lamps or its worked-out light changed: js/interiors-live.js)
  RB.lit = (set) => { for (const r of rooms.values()) if (r.set === set) put(r); };

  // ---- the batches -------------------------------------------------------------------------------
  // (an older catalog's material of the same name may be another: js/catalogs.js)
  const catalogs = [], catalog = (F) => { let i = catalogs.indexOf(F); if (i < 0) i = catalogs.push(F) - 1; return i ? 'c' + i + ':' : ''; };
  // the one material of a kind, made from a room's own copy
  function materialOf(C, m) {
    const sh = m.share, key = catalog(C.F) + (sh.id ? 'f:' + sh.id : sh.like + [m.side, m.roughness, m.metalness, m.opacity, m.transparent, m.depthWrite, m.emissive ? m.emissive.getHex() : '', m.emissiveIntensity, m.envMapIntensity].join());
    let k = kinds.get(key);
    if (k) return k;
    const mat = m.clone(), hook = sh.id ? m.hookOf : sh.hook;
    if (mat.color) mat.color.setRGB(1, 1, 1);
    mat.vertexColors = true;
    if (hook) { mat.onBeforeCompile = (s) => hook(s, table); const name = 'rooms:' + catalog(C.F) + (sh.id ? String(m.onBeforeCompile) : 'shell'); mat.customProgramCacheKey = () => name; } else mat.customProgramCacheKey = () => 'rooms:plain';
    kinds.set(key, (k = { key, mat, pages: new Map() }));
    return k;
  }
  // what rooms gone left, closed up (three.js leaves the end where it was when nothing is left at all)
  function close(p) {
    if (!p.free) return;
    p.mesh.optimize(); if (!p.mesh.instanceCount) p.mesh._nextVertexStart = p.mesh._nextIndexStart = 0;
    for (const a of [...Object.values(p.mesh.geometry.attributes), p.mesh.geometry.index]) if (a) a.needsUpdate = true; // (what moved is in its update ranges, and stays there: cleared, only the next shape laid in would be sent)
    p.free = p.freeI = 0;
  }
  // (corners, and the index that makes triangles of them: js/room-pack.js)
  const bytes = (n, ni) => n * 36 + ni * 4, room = (p, n, ni) => p.mesh.unusedVertexCount >= n && p.mesh.unusedIndexCount >= ni && p.mesh.instanceCount < p.most - 1;
  const usedOf = (p) => p.size - p.mesh.unusedVertexCount - p.free, usedI = (p) => p.sizeI - p.mesh.unusedIndexCount - p.freeI;
  function resize(p, size, sizeI) { close(p); RB.stats.mb += (bytes(size, sizeI) - bytes(p.size, p.sizeI)) / 1e6; p.mesh.setGeometrySize(size, sizeI); p.size = size; p.sizeI = sizeI; }
  // a batch more than half empty, well after the last room came or went: made smaller, one a frame
  const all = () => [...kinds.values()].flatMap((k) => [...k.pages.values()].flat());
  let quiet = 0, busy = 0;
  function trim() {
    if (busy || !quiet || performance.now() - quiet < 1500) return;
    const p = all().find((q) => q.size > 20000 && usedOf(q) < q.size * 0.5);
    if (p) resize(p, Math.max(LEAST, Math.ceil(usedOf(p) * 1.15)), Math.max(LEAST * 3, Math.ceil(usedI(p) * 1.15))); else quiet = 0;
  }
  // a batch of kind k with room for n corners and an index of ni (recv: it takes the sun's shadows)
  function pageFor(k, recv, n, ni) {
    if (!k.pages.has(recv)) k.pages.set(recv, []);
    const L = k.pages.get(recv);
    for (const p of L) if (room(p, n, ni)) return p;
    for (const p of L) if (p.free && p.free + p.mesh.unusedVertexCount >= n && p.freeI + p.mesh.unusedIndexCount >= ni) { close(p); if (room(p, n, ni)) return p; }
    for (const p of L) {
      const size = Math.ceil((usedOf(p) + n) * 1.35);
      if (size > GROWS || p.mesh.instanceCount >= p.most - 1) continue;
      resize(p, size, Math.ceil((usedI(p) + ni) * 1.35));
      return p;
    }
    const size = Math.max(Math.ceil(n * 1.1), LEAST, Math.min(MOST, Math.ceil(L.reduce((a, q) => a + q.size, 0) * 0.6))), sizeI = Math.ceil(size * Math.max(1, ni / n) * 1.1), most = 512, mesh = new T.BatchedMesh(most, size, sizeI, k.mat);
    mesh.name = 'rooms:' + k.key; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = recv; mesh.sortObjects = !!k.mat.transparent; mesh.matrixAutoUpdate = false;
    mesh.userData.interior = true; mesh.raycast = () => {};
    const p = { mesh, size, sizeI, most, free: 0, freeI: 0 };
    L.push(p);
    RB.stats.batches++; RB.stats.mb += bytes(size, sizeI) / 1e6;
    return p;
  }
  // (each corner once: js/room-pack.js, off the main thread)
  let packer = null, asked = 0; const packing = new Map();
  function pack(A) {
    if (packer === null) {
      try {
        packer = new Worker('js/room-pack.js?v=546');
        packer.onmessage = (e) => { const q = packing.get(e.data.id); packing.delete(e.data.id); if (q) q.res(e.data); };
        packer.onerror = () => { packer = false; for (const q of packing.values()) q.rej(new Error('js/room-pack.js')); packing.clear(); };
      } catch (e) { packer = false; }
    }
    if (!packer) return Promise.resolve(MB.roomPack(A));
    return new Promise((res, rej) => { const id = ++asked; packing.set(id, { res, rej }); packer.postMessage({ id, ...A }, [A.pos.buffer, A.nrm.buffer, A.col.buffer, A.uv.buffer]); });
  }
  // the meshes' triangles of one kind as one shape (a promise of it) in the frame of `to`'s room: list [{g, start, count, M: [matrices], copy}]
  function shapeOf(list) {
    let n = 0;
    for (const q of list) n += q.count * q.M.length;
    const pos = new Float32Array(n * 3), nrm = new Int16Array(n * 4), col = new Uint16Array(n * 4).fill(65535), uv = new Float32Array(n * 2);
    let o = 0, x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (const { g, start, count, M, copy } of list) {
      const A = g.attributes, P = A.position.array, N = A.normal.array, K = A.color && A.color.array, U = A.uv && A.uv.array, I = g.index && g.index.array, ks = A.color ? A.color.itemSize : 0;
      const kn = N instanceof Float32Array ? 32767 : 1, kk = K ? (K instanceof Float32Array ? 65535 : K instanceof Uint8Array ? 257 : 1) : 0;
      for (const m of M) {
        const e = m.elements, s = copy && M.length > 1 ? Math.sin(Math.fround(e[12] * 12.99 + e[14] * 78.23)) * 437.5453 : 0, tone = copy && M.length > 1 ? 1 + (s - Math.floor(s) - 0.5) * copy : 1;
        for (let v = start; v < start + count; v++, o++) {
          const i = I ? I[v] : v, a = i * 3, x = P[a], y = P[a + 1], z = P[a + 2], u = N[a] * kn, w = N[a + 1] * kn, t = N[a + 2] * kn, b = o * 3, c = o * 4;
          const X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
          pos[b] = X; pos[b + 1] = Y; pos[b + 2] = Z;
          if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; if (Z < z0) z0 = Z; if (Z > z1) z1 = Z;
          nrm[c] = e[0] * u + e[4] * w + e[8] * t; nrm[c + 1] = e[1] * u + e[5] * w + e[9] * t; nrm[c + 2] = e[2] * u + e[6] * w + e[10] * t;
          if (K) { const q = i * ks; for (let j = 0; j < 3; j++) col[c + j] = Math.min(65535, K[q + j] * kk * tone + 0.5); }
          if (U) { uv[o * 2] = U[i * 2]; uv[o * 2 + 1] = U[i * 2 + 1]; }
        }
      }
    }
    const box = new T.Box3(new T.Vector3(x0, y0, z0), new T.Vector3(x1, y1, z1));
    return pack({ pos, nrm, col, uv }).then((q) => {
      const G = new T.BufferGeometry();
      G.setAttribute('position', new T.BufferAttribute(q.pos, 3)); G.setAttribute('normal', new T.BufferAttribute(q.nrm, 4, true)); G.setAttribute('color', new T.BufferAttribute(q.col, 4, true)); G.setAttribute('uv', new T.BufferAttribute(q.uv, 2)); G.setIndex(new T.BufferAttribute(q.idx, 1));
      G.boundingBox = box; G.boundingSphere = box.getBoundingSphere(new T.Sphere());
      return G;
    });
  }

  // (every object under o; not those of a three.js LOD, which picks among its own: js/interiors-live.js `twice`)
  const walk = (o, not, f) => { if (not.has(o)) return; f(o); if (!o.isLOD) for (const c of o.children) walk(c, not, f); };

  // ---- a room ------------------------------------------------------------------------------------
  RB.take = async (room, alive) => { busy++; try { return await take(room, alive); } catch (e) { console.warn('rooms drawn together', e); RB.free(room.grp); return false; } finally { busy--; quiet = performance.now(); } };
  async function take(room, alive = () => true) {
    const { grp, set, C, plan } = room, F = C.F;
    if (!RB.enabled || !F.tableShader || !set) return false;
    if (!T) start(F);
    if (F.ROOM_ROW.WIDE !== wide) return false;
    const row = rows.indexOf(null);
    if (row < 0 || !fits(plan.room)) return false;
    const r = { grp, set, row, grid: plan.grid || [0, 0], got: null, items: [], moving: [], on: false };
    rows[row] = r; rooms.set(grp, r); RB.stats.rooms = rooms.size;
    put(r);
    grp.updateMatrixWorld(true);
    // what goes together: a kind, a color, and what it moves with (the room, or a door's leaf on its pivot)
    // (what moves by itself stays out: an elevator's doors, js/elevators.js; a drawn building's and a barn's, js/inside-live.js, js/barn-live.js)
    const stays = new Set([...(grp.userData.lifts || []).flatMap((l) => l.leaves), ...(room.hung || []).flatMap((d) => [d.p, ...(d.secs || []), ...(d.leaves || []).map((l) => l.p || l)])]);
    const lots = new Map(), gone = [], inv = new T.Matrix4(), leaves = new Set((grp.userData.doors || []).filter((d) => !d.fixed).flatMap((d) => d.leaves.map((l) => l.obj))), ids = new Map(), idOf = (o) => { if (!ids.has(o)) ids.set(o, ids.size); return ids.get(o); };
        walk(grp, stays, (o) => {
      if (!o.isMesh  || o.isBatchedMesh || o.morphTargetInfluences || o.isSkinnedMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (!mats.every((m) => m && m.share) || !o.geometry.attributes.normal || o.userData.keep) return;
      let base = grp; for (let p = o; p && p !== grp; p = p.parent) if (leaves.has(p)) { base = p; break; }
      const rel = new T.Matrix4().multiplyMatrices(inv.copy(base.matrixWorld).invert(), o.matrixWorld), g = o.geometry, all = g.index ? g.index.count : g.attributes.position.count, M = [];
      if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { const m = new T.Matrix4(); o.getMatrixAt(i, m); M.push(m.premultiply(rel)); } else M.push(rel);
      for (const q of Array.isArray(o.material) && g.groups.length ? g.groups : [{ start: 0, count: all, materialIndex: 0 }]) {
        const m = mats[q.materialIndex], k = materialOf(C, m), c = m.color || { r: 1, g: 1, b: 1 }, id = [k.key, o.receiveShadow ? 1 : 0, c.r.toFixed(4), c.g.toFixed(4), c.b.toFixed(4), base === grp ? '' : idOf(base)].join('|');
        if (!lots.has(id)) lots.set(id, { k, recv: o.receiveShadow, color: c.clone ? c.clone() : c, base, list: [] });
        lots.get(id).list.push({ g, start: q.start, count: Math.min(q.count, all - q.start), M, copy: m.share.copy || 0 });
      }
      gone.push(o);
    });
    const fresh = (r.fresh = []), on = new Set(); let t0 = performance.now();
    for (const q of lots.values()) {
      if (!q.list.some((l) => l.count)) continue;
      q.G = shapeOf(q.list); q.G.catch(() => {});
      if (performance.now() - t0 > BUDGET) { await nextFrame(); if (!alive()) { RB.free(grp); return false; } t0 = performance.now(); }
    }
    for (const q of lots.values()) {
      if (!q.G) continue;
      const G = await q.G; if (!alive()) { RB.free(grp); return false; }
      const n = G.attributes.position.count, ni = G.index.count, p = pageFor(q.k, q.recv, n, ni), gi = p.mesh.addGeometry(G), ii = p.mesh.addInstance(gi);
      p.mesh.setMatrixAt(ii, q.base.matrixWorld); p.mesh.setColorAt(ii, new T.Vector4(q.color.r, q.color.g, q.color.b, row)); p.mesh.setVisibleAt(ii, false);
      r.items.push({ p, gi, ii, n, ni }); RB.stats.items++;
      if (q.base !== grp) r.moving.push({ p, ii, o: q.base, was: q.base.matrixWorld.elements.slice() });
      if (!p.up) { p.up = new Promise((q) => { p.isUp = q; }); fresh.push(p); }
      on.add(p);
      if (performance.now() - t0 > BUDGET) { await nextFrame(); if (!alive()) { RB.free(grp); return false; } t0 = performance.now(); }
    }
    // (a door's leaf stays for its place only, never drawn: with its old material the room waited for a whole room's shader made for nothing, twenty seconds on a busy computer)
    none = none || new T.MeshBasicMaterial();
    for (const o of gone) { o.visible = false; if (!leaves.has(o)) o.parent.remove(o); else o.material = none; o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }
    // new batches: their shaders ready, then into the scene with nothing of theirs shown yet, a few a frame: each sends its
    // shapes and its material's maps to the graphics card the first time it is drawn, and all of a room's at once held
    // the picture up for half a second
    if (fresh.length) {
      try {
        const g = new T.Group(); for (const p of fresh) g.add(p.mesh);
        await host.makeReady(g);
        let sent = 0;
        for (const p of fresh) { host.scene.add(p.mesh); p.isUp(); sent += p.size * 36; if (sent > SEND || p.mesh.material.map) { sent = 0; await nextFrame(); } }
      } finally { for (const p of fresh) { if (p.mesh.parent !== host.scene) host.scene.add(p.mesh); p.isUp(); } }
    }
    r.fresh = null;
    await Promise.all([...on].map((p) => p.up)); // (another room's batches, still on their way)
    if (!alive()) { RB.free(grp); return false; }
    return true;
  }
  RB.has = (grp) => rooms.has(grp);
  RB.show = function (grp, on = true) {
    const r = rooms.get(grp);
    if (!r || r.on === on) return;
    r.on = on;
    for (const q of r.items) q.p.mesh.setVisibleAt(q.ii, on);
  };
  RB.free = function (grp) {
    const r = rooms.get(grp);
    if (!r) return;
    for (const p of r.fresh || []) { if (!p.mesh.parent) host.scene.add(p.mesh); p.isUp(); } // (left half made: its new batches are for the next room)
    for (const q of r.items) { q.p.mesh.deleteGeometry(q.gi); q.p.free += q.n; q.p.freeI += q.ni; RB.stats.items--; }
    rooms.delete(grp); rows[r.row] = null; quiet = performance.now(); RB.stats.rooms = rooms.size;
    // (an empty batch past a kind's first: let go)
    for (const k of kinds.values()) for (const [recv, L] of k.pages) if (L.length > 1) k.pages.set(recv, L.filter((p, i) => { if (i === 0 || p.mesh.instanceCount || !p.mesh.parent) return true; p.mesh.parent.remove(p.mesh); p.mesh.geometry.dispose(); p.mesh.dispose(); RB.stats.batches--; RB.stats.mb -= bytes(p.size, p.sizeI) / 1e6; return false; }));
  };
  RB.sync = function () {
    trim();
    for (const r of rooms.values()) {
      if (r.env !== r.set.env.value) { r.env = r.set.env.value; tabTex.image.data[(r.row * wide + 3) * 4 + 3] = r.env; tabTex.needsUpdate = true; }
      for (const q of r.moving) {
        q.o.updateWorldMatrix(true, false);
        const e = q.o.matrixWorld.elements; let same = true;
        for (let i = 0; i < 16 && same; i++) same = Math.abs(e[i] - q.was[i]) < 1e-6;
        if (!same) { q.was = e.slice(); q.p.mesh.setMatrixAt(q.ii, q.o.matrixWorld); }
      }
    }
  };
  // (how much of the batches' room is in use, MB)
  RB.use = () => { const mb = (f) => Math.round(all().reduce((a, p) => a + f(p), 0) / 1e6); return { mb: mb((p) => bytes(p.size, p.sizeI)), used: mb((p) => bytes(usedOf(p), usedI(p))), batches: RB.stats.batches, kinds: kinds.size }; };
  // (for tests and measuring: triangles in the batches, of the rooms shown)
  RB.tris = () => [...rooms.values()].reduce((s, r) => s + (r.on ? r.items.reduce((a, q) => a + q.ni / 3, 0) : 0), 0);
  RB.meshes = () => all().map((p) => p.mesh);
})();
