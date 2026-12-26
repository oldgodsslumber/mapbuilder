/* The furniture standing in a works' yard (js/works-plan.js MB.worksPlan.pieces): boat stands, pallets of stone, racks,
 * tanks. Drawn in the 3D view only near the camera: plain from FAR, whole from NEAR, built a few milliseconds a frame.
 * The pieces are saved with the map the first time they are laid out (b.yardBaked: { k, cv, r: 'media:<hash>' }), as the
 * rooms are (js/room-bake.js), so a yard stays as it was whatever the code becomes.
 *   worksLive.colliders()   the plain meshes, to bump into (js/view3d.js walkHost().colliders)
 *   worksLive.stats()       { yards, near, far, pieces } standing now
 */
(function () {
  const MB = window.MB, D = MB.doc, WL = (MB.worksLive = {}), V3 = MB.view3d;
  if (!V3 || !MB.worksPlan) return;
  const FAR = 380, NEAR = 55, BUDGET = 5, TYPE = 'application/octet-stream';
  const yards = new Map(); // building id -> { b, lot, at, r, pieces, C, near, far, job }
  let group = null, list = null, last = 0, poke = 0;
  WL.enabled = true;
  D.on('load', () => { for (const y of yards.values()) drop(y); yards.clear(); list = null; });
  D.on('change', () => { list = null; });

  const works = () => list || (list = ((D.world && D.world.buildings) || []).filter((b) => b.resolved && b.resolved.lot && b.resolved.lot.works));
  const keyOf = (b) => { const s = JSON.stringify([b.seed | 0, b.resolved.lot]); let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + s.length.toString(36); };
  const wipe = (g) => { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); };
  function drop(y) { y.gone = true; wipe(y.near); wipe(y.far); y.near = y.far = null; }

  // the pieces: as saved, or laid out now and saved
  async function pieces(b) {
    const k = keyOf(b), had = b.yardBaked;
    if (had && had.k === k) {
      try { const rec = await MB.media.get(had.r); if (rec) return { cv: had.cv, l: JSON.parse(new TextDecoder().decode(await new Response(new Blob([rec.bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())) }; } catch (e) { console.warn('the saved yard of', b.id, e); }
    }
    if (!(await MB.interiorsLive.load())) return null;
    const l = MB.worksPlan.pieces(b), r = await MB.media.put(await MB.roomBake.packed(JSON.stringify(l)), TYPE);
    if (D.get('buildings', b.id) === b && keyOf(b) === k) { b.yardBaked = { k, cv: MB.catalogs.now, r }; if (!poke) poke = setTimeout(() => { poke = 0; D.poke('bake'); }, 1500); }
    return { cv: MB.catalogs.now, l };
  }
  // one yard's pieces at a level as one mesh a material: a generator, a piece a step
  function* build(y, lod) {
    const host = V3.walkHost(), THREE = host.THREE, F = y.C.F, bags = new Map(), Y = y.frame;
    for (const p of y.pieces) {
      const G = F.grouped(p.spec, lod), o = Y.world(p.u, p.v), z = host.meshGroundAt(o[0], o[1]) + 0.07;
      // (its front is its -y: turned with the lot, whichever way round the lot's own frame runs)
      const f = [Math.sin(p.a), -Math.cos(p.a)], q = Y.world(p.u + f[0], p.v + f[1]), fx = q[0] - o[0], fy = q[1] - o[1], a = Math.atan2(fx, -fy), c = Math.cos(a), s = Math.sin(a);
      for (const [from, n, id] of G.groups) {
        let bag = bags.get(id); if (!bag) bags.set(id, (bag = { pos: [], nrm: [], col: [], uv: [] }));
        const P = new Float32Array(n * 9), N = new Float32Array(n * 9);
        for (let i = 0, j = from * 9; i < n * 9; i += 3, j += 3) {
          const x = G.pos[j], w = G.pos[j + 2]; P[i] = x * c + w * s + o[0]; P[i + 1] = G.pos[j + 1] + z; P[i + 2] = -x * s + w * c - o[1];
          const nx = G.nrm[j], nw = G.nrm[j + 2]; N[i] = nx * c + nw * s; N[i + 1] = G.nrm[j + 1]; N[i + 2] = -nx * s + nw * c;
        }
        bag.pos.push(P); bag.nrm.push(N); bag.col.push(G.col.slice(from * 9, (from + n) * 9)); bag.uv.push(G.uv.slice(from * 6, (from + n) * 6));
      }
      yield;
    }
    const grp = new THREE.Group(), join = (l) => { const out = new Float32Array(l.reduce((t, q) => t + q.length, 0)); let i = 0; for (const q of l) { out.set(q, i); i += q.length; } return out; };
    // (placed about the yard's own middle: a position far from the origin is coarse in the graphics card's numbers)
    const m = [y.at[0], 0, -y.at[1]];
    grp.position.set(m[0], m[1], m[2]); grp.name = 'yard:' + y.b.id; grp.userData.lod = lod;
    for (const [id, bag] of bags) {
      const g = new THREE.BufferGeometry(), pos = join(bag.pos); for (let i = 0; i < pos.length; i += 3) { pos[i] -= m[0]; pos[i + 2] -= m[2]; }
      for (const [k, v, n] of [['position', pos, 3], ['normal', join(bag.nrm), 3], ['color', join(bag.col), 3], ['uv', join(bag.uv), 2]]) g.setAttribute(k, new THREE.BufferAttribute(v, n));
      const mesh = new THREE.Mesh(g, F.material(THREE, id, host.renderer)); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.kind = 'yard'; grp.add(mesh);
      yield;
    }
    return grp;
  }
  async function ready(y) {
    const got = await pieces(y.b); if (!got || y.gone) return;
    y.C = await MB.catalogs.get(got.cv); y.pieces = got.l; V3.wake();
  }

  function tick() {
    if (!WL.enabled || !D.world || !V3.walkHost) return;
    const l = works(); if (!l.length && !yards.size) return;
    const host = V3.walkHost(); if (!host || !host.scene || !host.camera) return;
    if (!group) { group = new host.THREE.Group(); group.name = 'works yards'; }
    if (group.parent !== host.scene) host.scene.add(group);
    const cam = host.camera.position, now = performance.now();
    if (now - last > 200) {
      last = now;
      const want = new Set();
      for (const b of l) {
        const p = b.resolved.lot.doorAt || b.resolved.footprint[0], d = Math.hypot(p[0] - cam.x, -p[1] - cam.z, cam.y - 0); if (d > FAR) continue;
        want.add(b.id); let y = yards.get(b.id);
        if (y && y.lot !== b.resolved.lot) { drop(y); yards.delete(b.id); y = null; }
        if (!y) { const frame = MB.furniture.yard(b); if (!frame || !frame.plan) { want.delete(b.id); continue; } y = { b, lot: b.resolved.lot, at: p, frame }; yards.set(b.id, y); ready(y).catch((e) => console.warn('the yard of', b.id, e)); }
        y.b = b; y.d = d;
      }
      for (const [id, y] of yards) if (!want.has(id)) { drop(y); yards.delete(id); }
    }
    // (the nearest first, its plain shapes, then its whole ones)
    let job = null;
    for (const y of [...yards.values()].sort((p, q) => p.d - q.d)) {
      if (!y.pieces) continue;
      const close = y.d < NEAR + (y.near ? 15 : 0);
      if (!close && y.near) { wipe(y.near); y.near = null; }
      if (y.job && y.job.lod === 0 && !close) y.job = null;
      if (!y.job && !y.far) y.job = { lod: 1, it: build(y, 1) }; else if (!y.job && close && !y.near) y.job = { lod: 0, it: build(y, 0) };
      if (y.job && !job) job = y;
      if (y.far) y.far.visible = !y.near;
    }
    if (!job) return;
    const t = performance.now(); let r;
    do r = job.job.it.next(); while (!r.done && performance.now() - t < BUDGET);
    if (r.done) { const g = r.value; if (job.job.lod) job.far = g; else { job.near = g; job.far.visible = false; } job.job = null; group.add(g); V3.shadowsDirty(); }
    V3.wake();
  }
  V3.frameHooks.push(tick);
  WL.colliders = () => { const out = []; for (const y of yards.values()) if (y.far) y.far.children.forEach((m) => out.push(m)); return out; };
  WL.stats = () => { const l = [...yards.values()]; return { yards: l.length, near: l.filter((y) => y.near).length, far: l.filter((y) => y.far).length, pieces: l.reduce((t, y) => t + ((y.pieces || []).length), 0), busy: l.some((y) => !y.pieces || y.job) }; };
})();
