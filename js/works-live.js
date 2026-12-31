/* The furniture standing in a works' yard (js/works-plan.js MB.worksPlan.pieces): boat stands, pallets of stone, racks,
 * tanks. Drawn in the 3D view only near the camera: plain from FAR, whole from NEAR, built a few milliseconds a frame.
 * The pieces are saved with the map the first time they are laid out (b.yardBaked: { k, cv, r: 'media:<hash>' }), as the
 * rooms are (js/room-bake.js), so a yard stays as it was whatever the code becomes.
 *   worksLive.colliders()   the plain meshes, to bump into (js/view3d.js walkHost().colliders)
 *   worksLive.placed(b)     its pieces on the map, for the engine package: { cv, specs, pieces: [{ spec, kind, at, angle }] }
 *   worksLive.plain(b)      the same as plain shapes, for the block-out model (js/export.js)
 *   worksLive.stats()       { yards, near, far, pieces } standing now
 */
(function () {
  const MB = window.MB, D = MB.doc, WL = (MB.worksLive = {}), V3 = MB.view3d;
  if (!V3 || !MB.worksPlan) return;
  const FAR = 380, NEAR = 55, BUDGET = 5, LIFT = 0.07, TYPE = 'application/octet-stream';
  const yards = new Map(); // building id -> { b, lot, at, r, pieces, C, near, far, job }
  let group = null, list = null, last = 0, poke = 0;
  WL.enabled = true;
  D.on('load', () => { for (const y of yards.values()) drop(y); yards.clear(); list = null; });
  D.on('change', () => { list = null; });

  const restOf = (b) => !!(b.resolved && b.resolved.shore && b.resolved.shore.rest); // (a rest area's or a truck stop's grounds: js/rest-plan.js)
  const OP = MB.outPieces, kept = new WeakMap(), plant = (b) => { const I = OP && b.resolved && b.resolved.industry; if (!I) return null; let k = kept.get(I); if (!k) kept.set(I, (k = OP.has(b) ? { reach: OP.reach(b) } : { reach: 0 })); return k.reach ? k : null; }; // (a factory's, a utility's, a dock's grounds: js/out-pieces.js)
  const trade = (b) => !!(b.resolved && b.resolved.industry && ((MB.tradeYard && MB.tradeYard.has(b)) || plant(b))); // (a repair or trade shop's yard, a material yard: js/trade-yard.js)
  const works = () => list || (list = ((D.world && D.world.buildings) || []).filter((b) => b.resolved && (b.resolved.lot && (b.resolved.lot.works || b.resolved.lot.fuel) || restOf(b) || trade(b))));
  // (a gas station's forecourt the same way: js/fuel-plan.js)
  const outside = (b) => { if (restOf(b)) return MB.furniture.pad(b); if (trade(b)) return MB.furniture.yard(b); const L = b.resolved && b.resolved.lot, y = L && (L.works ? MB.furniture.yard(b) : L.fuel ? MB.furniture.pad(b) : null); return y && y.plan ? y : null; };
  const laid = (b) => (restOf(b) ? b.resolved.shore : b.resolved.lot || b.resolved.industry);
  WL.has = (b) => restOf(b) || trade(b) || !!(b.resolved && b.resolved.lot && (b.resolved.lot.works || b.resolved.lot.fuel));
  const keyOf = (b) => { const s = JSON.stringify([b.seed | 0, laid(b)]); let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + s.length.toString(36); };
  const wipe = (g) => { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); };
  function drop(y) { y.gone = true; for (const q of y.parts || [y]) { wipe(q.near); wipe(q.far); q.near = q.far = null; q.job = null; } }
  const units = () => [...yards.values()].flatMap((y) => y.parts || [y]);

  // a row of material bins saved before its first one had an outer wall (js/works-yard-trades.js): the walls as they should
  // be, nothing moved. A row: one after another, of one make, a bin's width apart; the last of it had both walls
  function walls(l) {
    for (let i = 0; i < l.length; i++) {
      const p = l[i]; if (p.spec.family !== 'stockbin' || p.spec.side !== 'left') continue; const prev = l[i - 1]; if (prev && prev.spec.family === 'stockbin' && beside(prev, p)) continue;
      let j = i; while (l[j].spec.side === 'left' && l[j + 1] && l[j + 1].spec.family === 'stockbin' && beside(l[j], l[j + 1])) j++;
      if (j === i || l[j].spec.side !== 'both') continue; p.spec = Object.assign({}, p.spec, { side: 'both' }); l[j].spec = Object.assign({}, l[j].spec, { side: 'left' });
    }
    return l;
  }
  const beside = (p, q) => p.a === q.a && p.spec.look === q.spec.look && Math.abs(Math.hypot(p.u - q.u, p.v - q.v) - p.spec.w) < 0.1;
  // the pieces: as saved, or laid out now and saved
  async function pieces(b) {
    const k = keyOf(b), had = b.yardBaked;
    if (had && had.k === k) {
      try { const rec = await MB.media.get(had.r); if (rec) return { cv: had.cv, l: walls(JSON.parse(new TextDecoder().decode(await new Response(new Blob([rec.bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()))) }; } catch (e) { console.warn('the saved yard of', b.id, e); }
    }
    if (!(await MB.interiorsLive.load())) return null;
    const l = MB.interiorKinds.saidIn(restOf(b) ? MB.restPlan.pieces(b) : plant(b) ? OP.pieces(b) : trade(b) ? MB.tradeYard.pieces(b) : b.resolved.lot.fuel ? MB.fuelPlan.pieces(b) : MB.worksPlan.pieces(b), MB.interiorKinds.inJapan(b)), r = await MB.media.put(await MB.roomBake.packed(JSON.stringify(l)), TYPE);
    if (D.get('buildings', b.id) === b && keyOf(b) === k) { b.yardBaked = { k, cv: MB.catalogs.now, r }; if (!poke) poke = setTimeout(() => { poke = 0; D.poke('bake'); }, 1500); }
    return { cv: MB.catalogs.now, l };
  }
  // where a piece stands on the map and how it is turned (its front is its -y: turned with the lot, whichever way round
  // the lot's own frame runs)
  function stand(Y, p) {
    const o = Y.world(p.u, p.v), q = Y.world(p.u + Math.sin(p.a), p.v - Math.cos(p.a));
    return [o, Math.atan2(q[0] - o[0], o[1] - q[1])];
  }
  WL.placed = async function (b) {
    const Y = outside(b); if (!Y) return null;
    const got = await pieces(b); if (!got || !got.l.length) return null;
    const specs = [], at = new Map(), r3 = (x) => Math.round(x * 1000) / 1000;
    return { cv: got.cv, specs, pieces: got.l.map((p) => {
      const k = JSON.stringify(p.spec); if (!at.has(k)) { at.set(k, specs.length); specs.push(p.spec); }
      const [o, a] = stand(Y, p); return { spec: at.get(k), kind: p.kind || null, at: [r3(o[0]), r3(o[1]), r3(MB.terrain.groundAt(o[0], o[1]) + LIFT + (p.z || 0))], ...(p.z ? { up: p.z } : {}), angle: Math.round((a * 18000) / Math.PI) / 100 };
    }) };
  };
  // (no pictures in that model: each material's own average color, times the shape's)
  const mean = new Map();
  function flat(FM, cv, id) {
    const k = cv + '|' + id; if (mean.has(k)) return mean.get(k);
    const { color } = FM.pixels(id), t = [0, 0, 0]; for (let i = 0; i < color.length; i += 4) for (let c = 0; c < 3; c++) t[c] += Math.pow(color[i + c] / 255, 2.2);
    const out = t.map((v) => (v * 4) / color.length); mean.set(k, out); return out;
  }
  WL.plain = async function (b) {
    const got = await WL.placed(b); if (!got) return [];
    const { F, FM } = await MB.catalogs.get(got.cv), shapes = got.specs.map((s) => F.grouped(s, 1)), bags = new Map(), ground = V3.walkHost().meshGroundAt;
    for (const p of got.pieces) {
      const G = shapes[p.spec], a = (p.angle * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), z = ground(p.at[0], p.at[1]) + LIFT + (p.up || 0);
      for (const [from, n, id] of G.groups) {
        const f = (FM.lib[id] && FM.lib[id].finish) || {}, m = flat(FM, got.cv, id), key = f.glass ? 'glass' : 'solid'; let bag = bags.get(key); if (!bag) bags.set(key, (bag = { pos: [], nrm: [], col: [], opacity: f.glass ? f.opacity || 0.25 : 1 }));
        for (let j = from * 9, e = (from + n) * 9; j < e; j += 3) {
          bag.pos.push(G.pos[j] * c + G.pos[j + 2] * s + p.at[0], G.pos[j + 1] + z, -G.pos[j] * s + G.pos[j + 2] * c - p.at[1]);
          bag.nrm.push(G.nrm[j] * c + G.nrm[j + 2] * s, G.nrm[j + 1], -G.nrm[j] * s + G.nrm[j + 2] * c); bag.col.push(G.col[j] * m[0], G.col[j + 1] * m[1], G.col[j + 2] * m[2]);
        }
      }
    }
    return [...bags].map(([k, g]) => ({ name: 'yard_' + b.id + '_' + k, group: 'yards', position: new Float32Array(g.pos), normal: new Float32Array(g.nrm), color: new Float32Array(g.col), index: null, material: { name: 'yard_' + k, color: [1, 1, 1], opacity: g.opacity } }));
  };
  // a trade yard's own copies of the materials: the furniture's have a studio's reflections, right in a room and too
  // bright in a yard at night; these dim with the sky and take the light of the lamps outside, as the walls do
  const sets = new Map(), outdoor = (F, id, host) => {
    if (!F.roomSet || !V3.lampPools) return F.material(host.THREE, id, host.renderer);
    let s = sets.get(F); if (!s) sets.set(F, (s = F.roomSet(host.THREE))); const had = s.mats.has(id), m = F.material(host.THREE, id, host.renderer, s);
    if (!had) { m.userData.sky = m.envMapIntensity; V3.lampPools(m); dim = -1; } return m;
  };
  let dim = -1;
  // (far off a trade yard is one mesh, its colors its materials' averages; the glass left out)
  const plains = new Map(), plainOf = (F, host) => { let m = plains.get(F); if (!m) { outdoor(F, 'powder', host); const s = sets.get(F); m = new host.THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, envMap: F.envMap(host.THREE, host.renderer), envMapIntensity: 0.3 }); m.name = 'yard far'; m.userData.sky = 0.3; if (V3.lampPools) V3.lampPools(m); if (s) s.mats.set('(far)', m); plains.set(F, m); dim = -1; } return m; };
  // (and it is cut in parts, each whole only while you are close to it)
  const PART = 30, PNEAR = 30;
  function partsOf(y) {
    const cells = new Map(); for (const p of y.pieces) { const o = y.frame.world(p.u, p.v), k = Math.floor(p.u / PART) + ',' + Math.floor(p.v / PART), r = Math.hypot(p.spec.w || 1, p.spec.d || 1) / 2; let c = cells.get(k); if (!c) cells.set(k, (c = { b: y.b, C: y.C, frame: y.frame, pieces: [], box: [1e9, 1e9, -1e9, -1e9], cut: true })); c.pieces.push(p); c.box = [Math.min(c.box[0], o[0] - r), Math.min(c.box[1], o[1] - r), Math.max(c.box[2], o[0] + r), Math.max(c.box[3], o[1] + r)]; }
    return [...cells.values()].map((c) => Object.assign(c, { at: [(c.box[0] + c.box[2]) / 2, (c.box[1] + c.box[3]) / 2] }));
  }
  const sky = () => { const k = V3.lampsOn ? V3.lampsOn() : 0; if (Math.abs(k - dim) < 0.004) return; dim = k; for (const s of sets.values()) { s.env.value = 1 - 0.85 * k; for (const m of s.mats.values()) m.envMapIntensity = m.userData.sky * (1 - 0.85 * k); } };
  // one yard's pieces at a level as one mesh a material: a generator, a piece a step
  // (its shapes, `made`, come from the workers, js/interiors-live.js: a large piece takes half a second to build)
  function* build(y, lod, made) {
    const host = V3.walkHost(), THREE = host.THREE, F = y.C.F, bags = new Map(), Y = y.frame, one = y.cut && lod === 1;
    for (const p of y.pieces) {
      const G = (made && made.get(JSON.stringify(p.spec))) || F.grouped(p.spec, lod), [o, a] = stand(Y, p), z = host.meshGroundAt(o[0], o[1]) + LIFT + (p.z || 0), c = Math.cos(a), s = Math.sin(a);
      for (const [from, n, id] of G.groups) {
        if (one && ((y.C.FM.lib[id] || {}).finish || {}).glass) continue; const key = one ? '(far)' : id; let bag = bags.get(key); if (!bag) bags.set(key, (bag = { pos: [], nrm: [], col: [], uv: [] }));
        const P = new Float32Array(n * 9), N = new Float32Array(n * 9);
        for (let i = 0, j = from * 9; i < n * 9; i += 3, j += 3) {
          const x = G.pos[j], w = G.pos[j + 2]; P[i] = x * c + w * s + o[0]; P[i + 1] = G.pos[j + 1] + z; P[i + 2] = -x * s + w * c - o[1];
          const nx = G.nrm[j], nw = G.nrm[j + 2]; N[i] = nx * c + nw * s; N[i + 1] = G.nrm[j + 1]; N[i + 2] = -nx * s + nw * c;
        }
        const K = G.col.slice(from * 9, (from + n) * 9); if (one) { const a = flat(y.C.FM, y.C.cv || '', id); for (let i = 0; i < K.length; i++) K[i] *= a[i % 3]; } bag.pos.push(P); bag.nrm.push(N); bag.col.push(K); if (!one) bag.uv.push(G.uv.slice(from * 6, (from + n) * 6));
      }
      yield;
    }
    const grp = new THREE.Group(), join = (l) => { const out = new Float32Array(l.reduce((t, q) => t + q.length, 0)); let i = 0; for (const q of l) { out.set(q, i); i += q.length; } return out; };
    // (placed about the yard's own middle: a position far from the origin is coarse in the graphics card's numbers)
    const m = [y.at[0], 0, -y.at[1]];
    grp.position.set(m[0], m[1], m[2]); grp.name = 'yard:' + y.b.id; grp.userData.lod = lod;
    for (const [id, bag] of bags) {
      const g = new THREE.BufferGeometry(), pos = join(bag.pos); for (let i = 0; i < pos.length; i += 3) { pos[i] -= m[0]; pos[i + 2] -= m[2]; }
      for (const [k, v, n] of [['position', pos, 3], ['normal', join(bag.nrm), 3], ['color', join(bag.col), 3], ['uv', one ? null : join(bag.uv), 2]]) if (v) g.setAttribute(k, new THREE.BufferAttribute(v, n));
      const mesh = new THREE.Mesh(g, one ? plainOf(F, host) : trade(y.b) ? outdoor(F, id, host) : F.material(THREE, id, host.renderer)); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.kind = 'yard'; grp.add(mesh);
      yield;
    }
    return grp;
  }
  // a job begun: its shapes asked for; it is worked at once they are here (no more than a few waiting, the nearest first)
  const ASK = 3; let asked = 0;
  function begin(y, lod) {
    const j = (y.job = { lod, it: null }), go = (made) => { asked--; if (y.job === j) { j.it = build(y, lod, made); V3.wake(); } }; asked++;
    if (!MB.interiorsLive.make) return go(null); MB.interiorsLive.make(y.C, y.pieces.map((p) => p.spec), lod, !(y.cut && lod === 1), lod ? 0 : (y.thin = MB.gfx.far().thin)).then(go, () => go(null));
  }
  async function ready(y) {
    const got = await pieces(y.b); if (!got || y.gone) return;
    y.C = await MB.catalogs.get(got.cv); y.pieces = got.l; if (trade(y.b)) y.parts = partsOf(y); V3.wake();
  }

  function tick() {
    if (!WL.enabled || !D.world || !V3.walkHost) return;
    const l = works(); if (!l.length && !yards.size) return;
    const host = V3.walkHost(); if (!host || !host.scene || !host.camera) return;
    if (!group) { group = new host.THREE.Group(); group.name = 'works yards'; }
    if (group.parent !== host.scene) host.scene.add(group);
    sky(); const cam = host.camera.position, now = performance.now();
    if (now - last > 200) {
      last = now;
      const want = new Set();
      for (const b of l) {
        const p = (laid(b).doorAt || b.resolved.footprint[0]), d = Math.hypot(p[0] - cam.x, -p[1] - cam.z, cam.y - 0); if (d > FAR && !(plant(b) && d < plant(b).reach)) continue;
        want.add(b.id); let y = yards.get(b.id);
        if (y && y.lot !== laid(b)) { drop(y); yards.delete(b.id); y = null; }
        if (!y) { const frame = outside(b); if (!frame) { want.delete(b.id); continue; } y = { b, lot: laid(b), at: p, frame }; yards.set(b.id, y); ready(y).catch((e) => console.warn('the yard of', b.id, e)); }
        y.b = b; y.d = d; for (const q of y.parts || []) { q.b = b; q.d = Math.hypot(Math.max(q.box[0] - cam.x, 0, cam.x - q.box[2]), Math.max(q.box[1] + cam.z, 0, -cam.z - q.box[3]), cam.y); }
      }
      for (const [id, y] of yards) if (!want.has(id)) { drop(y); yards.delete(id); }
    }
    // (the nearest first, its plain shapes, then its whole ones)
    let job = null, kept = 0;
    for (const y of units().sort((p, q) => p.d - q.d)) {
      if (!y.pieces || y.d == null) continue;
      const close = y.d < (y.cut ? PNEAR : NEAR) * MB.gfx.far().near + (y.near && y.near.visible ? (y.cut ? 8 : 15) : 0);
      // (a part's whole shapes are kept a while when you step away, and begun only once you stay: turning about builds nothing)
      // (the view sleeps when nothing moves: woken once the wait is over, or the part would stay plain)
      if (y.cut) { if (close && !y.since && !y.near) setTimeout(V3.wake, 300); y.since = close ? y.since || now : 0; }
      if (y.near && y.thin !== MB.gfx.far().thin) { wipe(y.near); y.near = null; } // (the Graphics menu's level changed)
      if (y.near && !(y.cut ? y.d < 90 * Math.max(1, MB.gfx.far().near) && kept++ < 12 : close)) { wipe(y.near); y.near = null; } else if (y.cut && y.near) y.near.visible = close;
      if (y.job && y.job.lod === 0 && !close) y.job = null;
      if (asked < ASK) { if (!y.job && !y.far) begin(y, 1); else if (!y.job && close && !y.near && (!y.cut || now - y.since > 250)) begin(y, 0); }
      if (y.job && y.job.it && !job) job = y;
      if (y.far) y.far.visible = !(y.near && y.near.visible);
    }
    if (!job) return;
    const t = performance.now(); let r;
    do r = job.job.it.next(); while (!r.done && performance.now() - t < (job.cut ? BUDGET / 2 : BUDGET));
    if (r.done) { const g = r.value; if (job.job.lod) job.far = g; else { job.near = g; job.far.visible = false; } job.job = null; group.add(g); V3.shadowsDirty(); }
    V3.wake();
  }
  V3.frameHooks.push(tick);
  WL.colliders = () => { const out = []; for (const y of units()) if (y.far) y.far.children.forEach((m) => out.push(m)); return out; };
  WL.stats = () => { const l = [...yards.values()]; return { yards: l.length, near: units().filter((y) => y.near).length, far: units().filter((y) => y.far).length, pieces: l.reduce((t, y) => t + ((y.pieces || []).length), 0), busy: l.some((y) => !y.pieces) || units().some((y) => y.job || !y.far || (y.cut && y.d < PNEAR && !y.near)) }; };
})();
