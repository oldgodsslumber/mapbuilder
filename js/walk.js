// Walk around: be one of the map's people in the 3D view, in first or third person, like a game.
// The 3D bar's "Walk around" starts with the first saved person and a reticle; click the ground to land.
// Then the mouse looks (pointer lock), W A S D walk where you look, Shift runs, Space jumps,
// V swaps first / third person, R gives you another person, Esc lets the mouse go and a second
// Esc stops. Nothing is saved to the map unless you press "Keep this person".
//
// Bumping into things: the walker collides with the triangles the 3D view draws (buildings,
// fences, furniture, parked cars, poles, roads and rail) by slicing them at knee, chest and head
// height around it, and stands on whatever triangle tops it can step onto (sidewalks, porches,
// docks, steps, bridges). Trees are drawn instanced, so their trunks come from the map's tree
// data. Deep water and the edge of the terrain stop you too.
//
// Coordinates: map x / y (north = +y) with h = height; three.js is (x, h, -y).
// See WALK_AROUND_PLAN.md.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, P = MB.poly, D = MB.doc, Tn = MB.terrain, PD = MB.personDesigns, ui = MB.ui, h = U.h;
  const W = (MB.walk = { state: 'off' });
  const V3 = () => MB.view3d;

  // ---- settings -------------------------------------------------------------------------------
  const SKEY = 'mb.walk';
  const set = Object.assign({ view: 'third', sens: 1, invert: false, arm: 4 }, (() => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem(SKEY, JSON.stringify(set)); } catch (e) { /* private mode */ } };

  const RADIUS = 0.25; // the walker's body, meters (as the rooms are checked for: js/interiors.js I.grid)
  W.RADIUS = RADIUS;
  const WALK = 1.45, RUN = 4.2; // wanted ground speeds, m/s (the clip rate bends to fit)
  const STEP = 0.45; // highest step climbed without jumping
  const GRAVITY = 18;
  const JUMP_HEIGHT = 0.65; // a game jump, the same walking or running
  const AIR_STEP = 0.6; // in the air you can scramble up this much onto a top (a bonnet, a low wall, a porch)
  const DEEP = 0.8; // water deeper than this stops you
  const SLICES = [0.47, 0.8, 1.2, 1.65]; // collision heights above the feet (above STEP, so steps are climbed)
  const CELL = 4, REGION = 150; // collision index: grid cell and half-size of the indexed area

  // ---- state ----------------------------------------------------------------------------------
  let host = null, THREE = null;
  let pd = null, live = null, mesh = null, group = null, reticle = null, ghostMat = null, bodyMat = null;
  let saved = null; // the orbit camera to come back to
  let pointer = null; // last pointer position over the canvas (placing)
  let target = null; // {x, y, z, ok, why} where a click would land
  const me = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, heading: 0, ground: true, airT: 0 };
  const view = { yaw: 0, pitch: -0.15 };
  const keys = new Set();
  let locked = false, strafe = false, firstSeen = false, unlockedAt = -1e9;
  let pose = null, poseA = null, poseB = null, mats = null;
  const anim = { cur: null, prev: null, fade: 1, jump: null };
  let stander = null, waterList = null, docDirty = true;
  let index = null, indexSig = '', sigT = 0, rideVer = -1;
  // A room walked into (js/interiors-live.js): its own triangles in an index apart (built at once,
  // small), and carves: the door gaps in the city's walls, where their triangles are not bumped into.
  // A carve: {cx, cy, ux, uy, hu, hd, z0, z1}: centre, the axis along the wall, half its width,
  // half the depth through the wall, its heights.
  // pits: a room's cellar (as carves, in plan only): there the ground is not stood on, only the
  // room's own floors, treads and ladder rungs
  let extra = null, carves = [], pits = [], deep = []; // (deep: the carves dug through the city's own floors and paving too, which are then not stood on)
  W.setRoom = (tris, cv, pt) => { extra = tris && tris.length ? indexOf(tris) : null; carves = cv || []; deep = carves.filter((c) => c && c.deep); pits = pt || []; };
  // an elevator's car (js/elevators.js): its own triangles, there whatever room comes and goes round it, and the floor of each,
  // which holds you while the rooms of the floor it came to are still being built: { cx, cy, ux, uy, hu, hd, z }
  let car = null, decks = [];
  W.setCar = (tris, floors) => { car = tris ? indexOf(tris) : null; decks = floors || []; };
  W.lift = (dz) => { me.z += dz; };
  const deckAt = (x, y, z) => { for (const c of decks) { const dx = x - c.cx, dy = y - c.cy; if (Math.abs(z - c.z) < 1.6 && Math.abs(dx * c.ux + dy * c.uy) < c.hu && Math.abs(-dx * c.uy + dy * c.ux) < c.hd) return c.z; } return null; };
  const inPit = (x, y) => {
    for (const c of pits) {
      const dx = x - c.cx, dy = y - c.cy;
      if (Math.abs(dx * c.ux + dy * c.uy) < c.hu && Math.abs(-dx * c.uy + dy * c.ux) < c.hd) return true;
    }
    return false;
  };
  const idxs = () => (car ? [index, extra, car].filter(Boolean) : extra ? (index ? [index, extra] : [extra]) : index ? [index] : []);
  const inCarve = (x, y, h, l = carves) => {
    for (const c of l) {
      if (h < c.z0 || h > c.z1) continue;
      const dx = x - c.cx, dy = y - c.cy;
      if (Math.abs(dx * c.ux + dy * c.uy) < c.hu && Math.abs(-dx * c.uy + dy * c.ux) < c.hd) return true;
    }
    return false;
  };
  // the parts of a segment (s -> e) outside every carve at height h: [[sx, sy, ex, ey], ...]
  const carveSeg = (sx, sy, ex, ey, h) => {
    let parts = [[0, 1]];
    for (const c of carves) {
      if (h < c.z0 || h > c.z1) continue;
      // (the segment's stretch inside the carve's rectangle: Liang-Barsky on its two slabs)
      let t0 = 0, t1 = 1;
      for (const [ax, ay, half] of [[c.ux, c.uy, c.hu], [-c.uy, c.ux, c.hd]]) {
        const p0 = (sx - c.cx) * ax + (sy - c.cy) * ay, dp = (ex - sx) * ax + (ey - sy) * ay;
        if (Math.abs(dp) < 1e-12) { if (Math.abs(p0) >= half) { t0 = 1; t1 = 0; } continue; }
        let a = (-half - p0) / dp, b = (half - p0) / dp;
        if (a > b) [a, b] = [b, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, b);
      }
      if (t1 <= t0) continue;
      const next = [];
      for (const [a, b] of parts) {
        if (t0 > a) next.push([a, Math.min(b, t0)]);
        if (t1 < b) next.push([Math.max(a, t1), b]);
      }
      parts = next.filter(([a, b]) => b - a > 1e-6);
    }
    return parts.map(([a, b]) => [sx + (ex - sx) * a, sy + (ey - sy) * a, sx + (ex - sx) * b, sy + (ey - sy) * b]);
  };
  // an index of a few triangles (map x, y, h; 9 numbers each), as indexBuilder makes for the city
  function indexOf(tris) {
    const meta = [], grid = new Map();
    for (let o = 0; o < tris.length; o += 9) {
      const ax = tris[o], ay = tris[o + 1], ah = tris[o + 2], bx = tris[o + 3], by = tris[o + 4], bh = tris[o + 5], qx = tris[o + 6], qy = tris[o + 7], qh = tris[o + 8];
      const ux = bx - ax, uy = by - ay, uh = bh - ah, wx = qx - ax, wy = qy - ay, wh = qh - ah;
      const nx = uy * wh - uh * wy, ny = uh * wx - ux * wh, nh = ux * wy - uy * wx, nl = Math.hypot(nx, ny, nh) || 1;
      const id = o / 9;
      meta.push(Math.min(ah, bh, qh), Math.max(ah, bh, qh), Math.abs(nh / nl));
      for (let gx = Math.floor(Math.min(ax, bx, qx) / CELL); gx <= Math.floor(Math.max(ax, bx, qx) / CELL); gx++) for (let gy = Math.floor(Math.min(ay, by, qy) / CELL); gy <= Math.floor(Math.max(ay, by, qy) / CELL); gy++) {
        const k = gx * 73856093 ^ gy * 19349663;
        let c = grid.get(k);
        if (!c) grid.set(k, (c = []));
        c.push(id);
      }
    }
    return { cx: 0, cy: 0, tris: tris instanceof Float32Array ? tris : new Float32Array(tris), meta: new Float32Array(meta), grid, trees: new Float32Array(0), tgrid: new Map(), stamp: new Uint32Array(meta.length / 3), mark: 0 };
  }
  const Rd = () => MB.ride; // riding a scooter (js/ride.js)
  const riding = () => !!(Rd() && Rd().riding());
  // what the walker bumps into: the 3D view's meshes, and scooters left standing (live copies)
  const colliders = () => (Rd() ? host.colliders().concat(Rd().colliders()) : host.colliders());

  const isWalking = () => W.state === 'walking';
  W.active = isWalking;
  // Test phase: every walk starts with a folded scooter on your back (ride.js giveScooter)
  W.spawnScooter = true;
  W.where = () => ({ x: me.x, y: me.y, z: me.z, ground: me.ground }); // for tests and the console
  // be this person (a person design), and look this way (tests and the console)
  W.be = (p) => { if (W.state === 'off' || !p) return false; setPerson(p); mesh.visible = isWalking(); if (isWalking()) mesh.castShadow = true; return true; };
  W.look = (yaw, pitch) => { view.yaw = yaw; if (pitch != null) view.pitch = pitch; view.lookedAt = performance.now() + 1e9; };
  // stand somewhere else at once (tests and the console; not while riding)
  W.goTo = (x, y, heading, z, hover, step) => { // (z: which floor of a building; hover: at that height, its floor there yet or not; step: a step along, what is walked on kept as walking keeps it)
    if (!isWalking() || (MB.ride && MB.ride.riding())) return false;
    me.x = x; me.y = y; me.vx = me.vy = me.vz = 0;
    if (heading != null) me.heading = heading;
    if (!step || !index || Math.hypot(x - index.cx, y - index.cy) > 12) buildIndex(x, y);
    me.z = hover ? z : z != null ? groundAt(x, y, z + 0.3, 0.5) : groundAt(x, y, Math.max(me.z, host.meshGroundAt(x, y)) + 1, 2);
    return true;
  };

  // ---- the person ------------------------------------------------------------------------------
  function newPerson() {
    const frame = Math.random() < 0.5 ? 'man' : 'woman', seed = (Math.random() * 4294967295) >>> 0;
    const p = PD.randomize(PD.fresh(frame), seed);
    p.name = (frame === 'woman' ? 'Walker (woman)' : 'Walker (man)');
    return p;
  }
  function makeMesh(p) {
    if (mesh) { group.remove(mesh); if (live && live.dispose) live.dispose(); else mesh.geometry.dispose(); }
    // the textured person (kit 3), else flat-coloured triangles
    live = PD.textured ? PD.textured(p, THREE) : null;
    if (!live) live = PD.live(p);
    pose = PD.newPose(live.frame);
    poseA = PD.newPose(live.frame);
    poseB = PD.newPose(live.frame);
    mats = null;
    if (live.textured) {
      mesh = live.mesh;
      live.setGhost(W.state === 'placing');
    } else {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(live.position, 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('normal', new THREE.BufferAttribute(live.normal, 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('color', new THREE.BufferAttribute(live.color, 3));
      mesh = new THREE.Mesh(g, W.state === 'placing' ? ghostMat : bodyMat);
    }
    roomLit(mesh);
    mesh.frustumCulled = false;
    mesh.castShadow = W.state === 'walking';
    mesh.receiveShadow = true;
    group.add(mesh);
    anim.cur = anim.prev = anim.jump = null;
    anim.fade = 1;
    play('idle');
  }
  // A room's lamps are drawn in the furniture's shader (js/furnish.js F.roomLightShader), not as
  // three.js lights, so a walker indoors, out of the sun, would stand black among lit furniture:
  // the walker's materials take the same lamps (each lamp only inside its own room's box).
  let litFor = null;
  function roomLit(root) {
    const F = MB.furnish;
    if (!F || !F.roomLightShader || !root) return;
    root.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of [].concat(o.material)) {
        if (!m || m.userData.roomLit || !(m.isMeshStandardMaterial || m.isMeshLambertMaterial)) continue;
        m.userData.roomLit = true;
        const prev = m.onBeforeCompile, key = m.customProgramCacheKey;
        m.onBeforeCompile = function (sh, r) { prev.call(this, sh, r); F.roomLightShader(THREE, sh); };
        m.customProgramCacheKey = function () { return key.call(this) + '|roomlit'; };
        m.needsUpdate = true;
      }
    });
  }
  let personRequest = 0;
  function setPerson(p) {
    personRequest++;
    pd = p;
    makeMesh(p);
  }

  // ---- animation --------------------------------------------------------------------------------
  const GAITS = new Set(['walk', 'run', 'runBack', 'runLeft', 'runRight']);
  function info(name) { return PD.clipInfo(live.frame, name) || PD.clipInfo(live.frame, 'idle'); }
  // switch to a clip; gaits keep their step phase so the feet don't jump
  function play(name, rate) {
    if (anim.cur && anim.cur.name === name) { if (rate) anim.cur.rate = rate; return; }
    const inf = info(name);
    let t = 0;
    if (anim.cur && GAITS.has(name) && GAITS.has(anim.cur.name)) {
      const ci = info(anim.cur.name);
      t = ((anim.cur.t / (ci.duration || 1)) % 1) * inf.duration;
    }
    anim.prev = anim.cur;
    anim.cur = { name, t, rate: rate || 1, dur: inf.duration, loop: inf.loop };
    anim.fade = anim.prev ? 0 : 1;
  }
  function animate(dt, adjust) {
    if (litFor !== mesh && mesh && MB.furnish && MB.furnish.roomLightShader) { roomLit(mesh); litFor = mesh; } // (js/furnish.js loads with the first room)
    const fadeTime = anim.cur && (anim.cur.name === 'jump' || anim.cur.name === 'runJump') ? 0.1 : 0.2;
    if (anim.cur) anim.cur.t += dt * anim.cur.rate;
    if (anim.prev) anim.prev.t += dt * anim.prev.rate;
    anim.fade = Math.min(1, anim.fade + dt / fadeTime);
    if (!anim.cur) return;
    PD.samplePose(live.frame, anim.cur.name, anim.cur.t, poseB);
    if (anim.prev && anim.fade < 1) {
      PD.samplePose(live.frame, anim.prev.name, anim.prev.t, poseA);
      PD.blendPose(poseA, poseB, anim.fade, pose);
    } else {
      pose.set(poseB);
      anim.prev = null;
    }
    if (adjust) adjust(pose); // (a riding stance bends the clip's pose)
    mats = PD.poseMatrices(live.frame, pose, mats || undefined);
    live.update(mats.skin);
    mesh.geometry.attributes.position.needsUpdate = true;
    mesh.geometry.attributes.normal.needsUpdate = true;
  }
  // the clip rate that makes a gait's feet keep pace with the ground, and the speed that gives
  function gaitPace(name, want) {
    const inf = info(name), natural = (inf.speed || want) * live.scale;
    const rate = U.clamp(want / natural, 0.6, 1.45);
    return { rate, speed: natural * rate };
  }

  // ---- the world: ground, water, edges -----------------------------------------------------------
  function refreshDoc() {
    if (!docDirty) return;
    docDirty = false;
    stander = host.stander();
    waterList = D.list('water').filter((w) => w.polygon && w.polygon.length > 2).map((w) => ({ shape: { polygon: w.polygon, holes: w.holes || [] }, box: G.bbox(w.polygon), level: Tn.waterLevel(w) }));
    stale = true; // trees and placed things may have moved
  }
  D.on('op', () => { docDirty = true; aimKey = null; });
  // another map: its ground and water are not the last one's, and a walk in progress ends
  D.on('load', () => {
    docDirty = true;
    aimKey = null;
    if (W.state !== 'off') W.stop();
  });
  function waterAt(x, y) {
    if (pits.length && me.z < host.meshGroundAt(x, y) - 1.5 && inPit(x, y)) return -Infinity; // (a basement by the sea is dry, its floor under the water's level)
    let lv = Tn.exists() ? Tn.seaLevel() : -Infinity;
    for (const w of waterList || []) if (x >= w.box[0] && x <= w.box[2] && y >= w.box[1] && y <= w.box[3] && P.inShape(w.shape, x, y)) lv = Math.max(lv, w.level);
    return lv;
  }
  function offMap(x, y) {
    if (!Tn.exists()) return false;
    const e = Tn.extent();
    return x < e[0] + 1 || y < e[1] + 1 || x > e[2] - 1 || y > e[3] - 1;
  }
  // the height you would stand at, at (x, y), coming from height z (only tops you can step onto)
  // (stepping off into a room of a drawn building that is not built yet: its floor holds you already, or a busy machine
  // dropped you through to the floor below)
  function groundAt(x, y, z, step) {
    if (decks.length) { const f = deckAt(x, y, z); if (f != null) return f; }
    const g = groundNow(x, y, z, step), IL = MB.interiorsLive;
    if (z - g > 0.6 && IL && IL.floorDue) { const f = IL.floorDue(x, y, z); if (f != null) return Math.max(g, f); }
    return g;
  }
  function groundNow(x, y, z, step) {
    const Sf = MB.surfaces;
    if (pits.length && inPit(x, y)) { const t = topAt(x, y, z + step), out = host.meshGroundAt(x, y); if (t != null) return z - t > 2 && z > out - 0.3 ? out : t; return z < out - 1.5 ? z : out; } // (a floor not built yet, on the way: neither lifted out of a basement nor dropped into one)
    let g = host.meshGroundAt(x, y);
    const dk = Sf && Sf.deckAt ? Sf.deckAt(x, y) : null;
    if (dk != null) g = Math.max(g, dk);
    const top = topAt(x, y, z + step);
    return top != null ? Math.max(g, top) : g;
  }
  // a building's box, its sections included (resolved objects are replaced when they change)
  const bldBoxes = new WeakMap();
  function bldBox(r) {
    let b = bldBoxes.get(r);
    if (!b) {
      b = G.bbox(r.footprint);
      for (const s of r.sections || []) {
        if (!s.footprint || s.footprint.length <= 2) continue;
        const sb = G.bbox(s.footprint);
        b = [Math.min(b[0], sb[0]), Math.min(b[1], sb[1]), Math.max(b[2], sb[2]), Math.max(b[3], sb[3])];
      }
      bldBoxes.set(r, b);
    }
    return b;
  }
  function insideBuilding(x, y) {
    for (const b of D.list('buildings')) {
      const r = b.resolved;
      if (!r || !r.footprint || r.footprint.length < 3) continue;
      const bb = bldBox(r);
      if (x < bb[0] || x > bb[2] || y < bb[1] || y > bb[3]) continue;
      if (P.inShape({ polygon: r.footprint, holes: [] }, x, y)) return true;
      for (const s of r.sections || []) if (s.footprint && s.footprint.length > 2 && P.inShape({ polygon: s.footprint, holes: [] }, x, y)) return true;
    }
    return false;
  }
  // can you land at (x, y)? {ok, z, why}
  function landing(x, y) {
    if (offMap(x, y)) return { ok: false, why: 'Off the edge of the map' };
    const z = stander(x, y);
    if (insideBuilding(x, y)) return { ok: false, z, why: 'Inside a building' };
    if (waterAt(x, y) - z > DEEP) return { ok: false, z, why: 'Deep water' };
    return { ok: true, z };
  }

  // ---- collision index: the drawn triangles near the walker ---------------------------------------
  // tris: 9 numbers each (x, y, h per corner, map coords); meta: minH, maxH, |normal h|
  // Built a slice at a time (a generator) so rebuilding while you walk doesn't stall a frame:
  // the old index stays in use until the new one is done.
  function* indexBuilder(cx, cy) {
    const tris = [], meta = [], grid = new Map();
    const x0 = cx - REGION, x1 = cx + REGION, y0 = cy - REGION, y1 = cy + REGION;
    let noStand = false; // plants (garden shrubs): bumped into, never stood on
    const add = (ax, ay, ah, bx, by, bh, qx, qy, qh) => {
      const mnx = Math.min(ax, bx, qx), mxx = Math.max(ax, bx, qx), mny = Math.min(ay, by, qy), mxy = Math.max(ay, by, qy);
      if (mxx < x0 || mnx > x1 || mxy < y0 || mny > y1) return;
      const ux = bx - ax, uy = by - ay, uh = bh - ah, wx = qx - ax, wy = qy - ay, wh = qh - ah;
      const nx = uy * wh - uh * wy, ny = uh * wx - ux * wh, nh = ux * wy - uy * wx, nl = Math.hypot(nx, ny, nh);
      if (nl < 1e-9) return;
      const id = meta.length / 3;
      tris.push(ax, ay, ah, bx, by, bh, qx, qy, qh);
      meta.push(Math.min(ah, bh, qh), Math.max(ah, bh, qh), noStand ? Math.min(0.7, Math.abs(nh / nl)) : Math.abs(nh / nl));
      const gx0 = Math.floor(Math.max(mnx, x0) / CELL), gx1 = Math.floor(Math.min(mxx, x1) / CELL), gy0 = Math.floor(Math.max(mny, y0) / CELL), gy1 = Math.floor(Math.min(mxy, y1) / CELL);
      for (let gx = gx0; gx <= gx1; gx++) for (let gy = gy0; gy <= gy1; gy++) {
        const k = gx * 73856093 ^ gy * 19349663;
        let c = grid.get(k);
        if (!c) grid.set(k, (c = []));
        c.push(id);
      }
    };
    const v = new THREE.Vector3(), I4 = new THREE.Matrix4(), IM = new THREE.Matrix4();
    let work = 0;
    for (const m of colliders()) {
      const g = m.geometry, pos = g && g.attributes.position;
      if (!pos) continue;
      if (g.boundingBox == null) g.computeBoundingBox();
      m.updateMatrixWorld();
      noStand = m.userData.kind === 'plants';
      if (m.isInstancedMesh) {
        // placed unit shapes (view3d placedMeshes): each placement's triangles, moved into place
        if (g.boundingSphere == null) g.computeBoundingSphere();
        const ix = g.index && g.index.array, n = ix ? ix.length : pos.count, c = [0, 0, 0, 0, 0, 0, 0, 0, 0], e = IM.elements;
        for (let i = 0; i < m.count; i++) {
          m.getMatrixAt(i, IM);
          IM.premultiply(m.matrixWorld);
          const r = g.boundingSphere.radius * Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10]));
          const px = e[12], py = -e[14];
          if (px + r < x0 || px - r > x1 || py + r < y0 || py - r > y1) continue;
          for (let t = 0; t + 2 < n; t += 3) {
            for (let k = 0; k < 3; k++) {
              v.fromBufferAttribute(pos, ix ? ix[t + k] : t + k).applyMatrix4(IM);
              c[k * 3] = v.x; c[k * 3 + 1] = -v.z; c[k * 3 + 2] = v.y;
            }
            add(c[0], c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8]);
          }
          if (++work % 200 === 0) yield;
        }
        continue;
      }
      const ident = m.matrixWorld.equals(I4), bb = g.boundingBox;
      if (ident && (bb.max.x < x0 || bb.min.x > x1 || -bb.min.z < y0 || -bb.max.z > y1)) continue;
      const ix = g.index && g.index.array, n = ix ? ix.length : pos.count, c = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      const flat = ident && !pos.isInterleavedBufferAttribute && pos.itemSize === 3 ? pos.array : null;
      for (let t = 0; t + 2 < n; t += 3) {
        for (let k = 0; k < 3; k++) {
          const vi = ix ? ix[t + k] : t + k;
          if (flat) { c[k * 3] = flat[vi * 3]; c[k * 3 + 1] = -flat[vi * 3 + 2]; c[k * 3 + 2] = flat[vi * 3 + 1]; continue; }
          v.fromBufferAttribute(pos, vi);
          if (!ident) v.applyMatrix4(m.matrixWorld);
          c[k * 3] = v.x; c[k * 3 + 1] = -v.z; c[k * 3 + 2] = v.y;
        }
        add(c[0], c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8]);
        if (++work % 2500 === 0) yield;
      }
    }
    // tree trunks, from the map's trees (drawn instanced)
    const trees = [], TG = MB.treegen, Tr = MB.trees;
    let list = [];
    if (Tr) list = D.list(Tr.TREES);
    if (TG && TG.inBox) {
      TG.forceAll = true;
      try { list = list.concat(TG.inBox([x0, y0, x1, y1])); } finally { TG.forceAll = false; }
    }
    yield;
    const tgrid = new Map();
    for (const t of list) {
      if (t.x < x0 || t.x > x1 || t.y < y0 || t.y > y1) continue;
      const sp = Tr && Tr.species ? Tr.species(t.species) : null;
      if (sp && sp.meadow) continue; // (you walk through grass)
      const r = (sp && sp.shrub ? 0.35 : 0.2) * (t.scale || 1);
      const id = trees.length / 3;
      trees.push(t.x, t.y, r);
      const k = Math.floor(t.x / CELL) * 73856093 ^ Math.floor(t.y / CELL) * 19349663;
      let c = tgrid.get(k);
      if (!c) tgrid.set(k, (c = []));
      c.push(id);
    }
    return { cx, cy, tris: new Float32Array(tris), meta: new Float32Array(meta), grid, trees: new Float32Array(trees), tgrid, stamp: new Uint32Array(meta.length / 3), mark: 0 };
  }
  let building = null, stale = false; // a rebuild under way; the index needs one
  function buildIndex(cx, cy) {
    const it = indexBuilder(cx, cy);
    let r;
    do r = it.next(); while (!r.done);
    index = r.value;
    building = null;
    stale = false;
  }
  function collidersSig() {
    let s = '';
    for (const m of colliders()) s += m.geometry.uuid.slice(0, 8);
    return s;
  }
  function keepIndex(dt) {
    // a scooter got on, off, or put down somewhere new: its triangles (or its old place's) are
    // out of date now, not in a moment
    if (Rd() && Rd().version() !== rideVer) {
      rideVer = Rd().version();
      indexSig = collidersSig();
      return buildIndex(me.x, me.y);
    }
    sigT -= dt;
    if (sigT <= 0) {
      sigT = 0.75;
      const sig = collidersSig();
      if (sig !== indexSig) { indexSig = sig; stale = true; }
    }
    const far = index ? Math.hypot(me.x - index.cx, me.y - index.cy) : Infinity;
    if (!index || far > REGION * 0.8) return buildIndex(me.x, me.y); // too far ahead of the index: catch up now
    if (!building && (stale || far > REGION * 0.35)) { building = indexBuilder(me.x, me.y); stale = false; }
    if (building) {
      const t0 = performance.now();
      let r;
      do r = building.next(); while (!r.done && performance.now() - t0 < 4);
      if (r.done) { index = r.value; building = null; }
    }
  }
  // triangle ids in the cells over a box, each once
  function near(x0, y0, x1, y1, out, ix = index) {
    out.length = 0;
    if (!ix) return out;
    const m = ++ix.mark;
    for (let gx = Math.floor(x0 / CELL); gx <= Math.floor(x1 / CELL); gx++) for (let gy = Math.floor(y0 / CELL); gy <= Math.floor(y1 / CELL); gy++) {
      const c = ix.grid.get(gx * 73856093 ^ gy * 19349663);
      if (!c) continue;
      for (const id of c) if (ix.stamp[id] !== m) { ix.stamp[id] = m; out.push(id); }
    }
    return out;
  }
  const scratch = [];
  // the highest walkable triangle top under (x, y) that is no higher than maxH
  function topAt(x, y, maxH) {
    let best = null;
    for (const ix of idxs()) {
    const T = ix.tris, M = ix.meta;
    for (const id of near(x, y, x, y, scratch, ix)) {
      if (M[id * 3 + 2] < 0.72 || M[id * 3] > maxH) continue; // steeper than ~44 degrees (a windscreen, a roof) is not a floor
      const o = id * 9, ax = T[o], ay = T[o + 1], bx = T[o + 3], by = T[o + 4], cx = T[o + 6], cy = T[o + 7];
      const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
      if (Math.abs(d) < 1e-12) continue;
      const l1 = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, l2 = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d, l3 = 1 - l1 - l2;
      if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
      const hh = l1 * T[o + 2] + l2 * T[o + 5] + l3 * T[o + 8];
      if (hh <= maxH && (best == null || hh > best) && !(ix === index && deep.length && inCarve(x, y, hh, deep))) best = hh;
    }
    }
    return best;
  }
  // push a circle at (x, y) out of every wall slice at height hh and every trunk: [x, y, hit]
  const pushScratch = [];
  function pushOut(x, y, r, hs) {
    let hit = false;
    if (!index && !extra && !car) return [x, y, false];
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const ix of idxs()) {
      const T = ix.tris, M = ix.meta, cut = ix === index && carves.length;
      for (const id of near(x - r - 0.1, y - r - 0.1, x + r + 0.1, y + r + 0.1, pushScratch, ix)) {
        if (M[id * 3 + 2] > 0.75) continue; // floors and flat roofs are stood on, not bumped into
        for (const hh of hs) {
          if (hh < M[id * 3] || hh > M[id * 3 + 1]) continue;
          // the triangle's cut at height hh: a segment
          const o = id * 9, pts = [];
          for (let e = 0; e < 3; e++) {
            const a = o + e * 3, b = o + ((e + 1) % 3) * 3, ha = T[a + 2], hb = T[b + 2];
            if ((ha - hh) * (hb - hh) > 0 || ha === hb) continue;
            const u = (hh - ha) / (hb - ha);
            pts.push(T[a] + (T[b] - T[a]) * u, T[a + 1] + (T[b + 1] - T[a + 1]) * u);
          }
          if (pts.length < 4) continue;
          let pushed = false;
          for (const [sx, sy, ex, ey] of cut ? carveSeg(pts[0], pts[1], pts[2], pts[3], hh) : [pts]) {
            const dx = ex - sx, dy = ey - sy, ll = dx * dx + dy * dy;
            const u = ll > 1e-12 ? U.clamp(((x - sx) * dx + (y - sy) * dy) / ll, 0, 1) : 0;
            const px = sx + dx * u, py = sy + dy * u;
            let nx = x - px, ny = y - py;
            const d = Math.hypot(nx, ny);
            if (d >= r) continue;
            if (d < 1e-6) { nx = -dy; ny = dx; } // dead on the line: out along its normal
            const nl = Math.hypot(nx, ny) || 1;
            x = px + (nx / nl) * r;
            y = py + (ny / nl) * r;
            hit = moved = pushed = true;
            break;
          }
          if (pushed) break;
        }
      }
      }
      // trunks
      const TR = index ? index.trees : new Float32Array(0);
      if (index) for (let gx = Math.floor((x - r - 1) / CELL); gx <= Math.floor((x + r + 1) / CELL); gx++) for (let gy = Math.floor((y - r - 1) / CELL); gy <= Math.floor((y + r + 1) / CELL); gy++) {
        const c = index.tgrid.get(gx * 73856093 ^ gy * 19349663);
        if (c) for (const id of c) {
          const tx = TR[id * 3], ty = TR[id * 3 + 1], rr = TR[id * 3 + 2] + r, d = Math.hypot(x - tx, y - ty);
          if (d >= rr) continue;
          const nl = d || 1;
          x = tx + ((d ? x - tx : 1) / nl) * rr;
          y = ty + ((d ? y - ty : 0) / nl) * rr;
          hit = moved = true;
        }
      }
      if (!moved) break;
    }
    return [x, y, hit];
  }
  // how far along a ray (map coords + height) until it meets a triangle (Moller-Trumbore)
  const rayScratch = [];
  function rayHit(ox, oy, oh, dx, dy, dh, len) {
    const ex = ox + dx * len, ey = oy + dy * len;
    let best = len;
    for (const ix of idxs()) {
    const T = ix.tris, cut = ix === index && carves.length;
    for (const id of near(Math.min(ox, ex), Math.min(oy, ey), Math.max(ox, ex), Math.max(oy, ey), rayScratch, ix)) {
      const o = id * 9;
      const e1x = T[o + 3] - T[o], e1y = T[o + 4] - T[o + 1], e1h = T[o + 5] - T[o + 2], e2x = T[o + 6] - T[o], e2y = T[o + 7] - T[o + 1], e2h = T[o + 8] - T[o + 2];
      const px = dy * e2h - dh * e2y, py = dh * e2x - dx * e2h, ph = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1h * ph;
      if (Math.abs(det) < 1e-9) continue;
      const inv = 1 / det, tx = ox - T[o], ty = oy - T[o + 1], th = oh - T[o + 2], u = (tx * px + ty * py + th * ph) * inv;
      if (u < 0 || u > 1) continue;
      const qx = ty * e1h - th * e1y, qy = th * e1x - tx * e1h, qh = tx * e1y - ty * e1x, vv = (dx * qx + dy * qy + dh * qh) * inv;
      if (vv < 0 || u + vv > 1) continue;
      const t = (e2x * qx + e2y * qy + e2h * qh) * inv;
      if (t > 0.05 && t < best && !(cut && inCarve(ox + dx * t, oy + dy * t, oh + dh * t))) best = t;
    }
    }
    return best;
  }

  // ---- start / stop -----------------------------------------------------------------------------
  let starting = false;
  W.start = async function () {
    if (W.state !== 'off' || starting) return;
    starting = true;
    try { await startNow(); } finally { starting = false; }
  };
  async function startNow() {
    const v3 = V3();
    if (v3.mode !== 'full') await v3.setMode('full');
    if (!v3.ready) return;
    const ok = await PD.loadClips();
    if (!ok || !PD.ready()) return ui.toast ? ui.toast('The people\'s animations could not be loaded.') : null;
    const world = D.world;
    const person = PD.list()[0] || newPerson();
    try { await PD.loadMakeHumanParts(person); }
    catch (error) { return ui.toast('Could not load ' + person.name + ': ' + error.message); }
    if (D.world !== world || v3.mode !== 'full') return;
    host = v3.walkHost();
    THREE = host.THREE;
    if (!group) {
      group = new THREE.Group();
      group.name = 'walker';
      bodyMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      ghostMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false });
      const ring = new THREE.RingGeometry(0.42, 0.55, 40);
      ring.rotateX(-Math.PI / 2);
      reticle = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide }));
      reticle.renderOrder = 10;
      group.add(reticle);
    }
    if (!group.parent) host.scene.add(group);
    if (MB.sunShadow) MB.sunShadow.movers.add(group);
    saved = Object.assign(v3.camera(), { fly: !!v3.flying }); // before leaving fly mode: stop puts it back
    host.setFly(false);
    docDirty = true;
    aimKey = null;
    refreshDoc();
    W.state = 'placing';
    setPerson(person);
    mesh.visible = false;
    reticle.visible = false;
    target = null;
    host.refreshHud();
  };
  W.stop = function () {
    if (W.state === 'off') return;
    const v3 = V3();
    W.state = 'off';
    personRequest++;
    keys.clear();
    strafe = false;
    if (document.pointerLockElement) document.exitPointerLock();
    if (Rd()) Rd().end(); // every scooter back where it was placed
    if (group && group.parent) group.parent.remove(group);
    if (mesh) { group.remove(mesh); mesh.geometry.dispose(); mesh = null; }
    index = null;
    building = null;
    if (saved) {
      v3.setCamera(saved);
      v3.flying = saved.fly; // the saved camera is already in that mode's terms
      saved = null;
    }
    host.camera.far = 30000;
    host.camera.updateProjectionMatrix();
    host.refreshHud();
  };
  function spawn(t) {
    me.x = t.x; me.y = t.y; me.z = t.z;
    me.vx = me.vy = me.vz = 0;
    me.ground = true;
    me.airT = 0;
    // face away from the camera, which keeps looking the same way
    view.yaw = host.cam.yaw;
    view.pitch = -0.12;
    me.heading = Math.atan2(Math.cos(view.yaw), Math.sin(view.yaw)); // map heading of the view
    W.state = 'walking';
    reticle.visible = false;
    if (live.textured) live.setGhost(false); else mesh.material = bodyMat;
    mesh.castShadow = true;
    mesh.visible = true;
    if (Rd()) {
      Rd().attach({ THREE, host, me, view, keys, groundAt, pushOut, waterAt, offMap, standAt, stander: (x, y) => stander(x, y) });
      Rd().begin();
      rideVer = Rd().version();
    }
    buildIndex(me.x, me.y);
    indexSig = collidersSig();
    me.z = groundAt(me.x, me.y, me.z, STEP);
    firstSeen = false;
    play('idle');
    if (W.spawnScooter && Rd()) Rd().giveScooter();
    lockMouse();
    host.refreshHud();
  }
  // ask for the mouse; the browser refuses for a moment after Esc, or when the window isn't in front
  let lockRefusedT = -1e9;
  function lockMouse() {
    const el = host.renderer.domElement;
    if (!el.requestPointerLock) return;
    const refused = () => { lockRefusedT = performance.now(); host.refreshHud(); };
    try {
      const p = el.requestPointerLock();
      if (p && p.catch) p.catch(refused);
    } catch (e) { refused(); }
  }
  W.place = function (e) {
    if (W.state !== 'placing') return;
    aim(e.clientX, e.clientY);
    if (!target || !target.ok) return;
    // room to stand? nothing overhead (a car body, an overhang) and not wedged in a wall
    buildIndex(target.x, target.y);
    indexSig = collidersSig();
    const z = Math.max(target.z, groundAt(target.x, target.y, target.z, STEP));
    const [px, py] = pushOut(target.x, target.y, RADIUS, SLICES.map((s) => z + s));
    if (rayHit(target.x, target.y, z + 0.15, 0, 0, 1, 1.6) < 1.6 || Math.hypot(px - target.x, py - target.y) > 0.25) {
      target.ok = false;
      target.why = 'No room to stand here';
      noRoomT = performance.now();
      aimKey = null; // aim again once the message has had its time
      return;
    }
    spawn({ x: px, y: py, z });
  };
  let noRoomT = -1e9, keptPd = null, keptId = null, drawnRise = 0, overheadHere = false;
  async function choosePerson(id) {
    if (W.state === 'off') return;
    const person = id ? PD.get(id) : newPerson();
    if (!person) return;
    const request = ++personRequest;
    if (person === pd) return;
    try { await PD.loadMakeHumanParts(person); }
    catch (error) {
      if (personRequest === request) {
        ui.toast('Could not load ' + person.name + ': ' + error.message);
        host.refreshHud();
      }
      return;
    }
    if (personRequest !== request || W.state === 'off') return;
    setPerson(person);
    if (W.state === 'placing') mesh.visible = !!target;
    host.refreshHud();
  }
  W.another = function () {
    const people = PD.list();
    if (!people.length) return choosePerson('');
    const index = people.findIndex(person => person.id === pd?.id);
    const next = people[(index + 1) % people.length];
    return choosePerson(next.id);
  };
  W.keep = function () {
    if (!pd || PD.get(pd.id)) return;
    if (keptPd === pd && keptId && PD.get(keptId)) return ui.toast && ui.toast('This person is already in the map\'s people.');
    keptPd = pd;
    const copy = JSON.parse(JSON.stringify(pd));
    copy.id = D.uid('pd', PD.PATH);
    copy.name = copy.body.frame === 'woman' ? 'Walker woman' : 'Walker man';
    keptId = copy.id;
    D.transact('Keep walker', () => D.add(PD.PATH, copy));
    if (ui.toast) ui.toast('Added to the map\'s people as "' + copy.name + '". Place them with the Objects tool.');
  };
  W.setView = function (v) {
    set.view = v;
    save();
    host.refreshHud();
  };

  // ---- placing: the reticle ----------------------------------------------------------------------
  let aimRay = null, aimNdc = null; // made once (THREE arrives with the 3D view)
  function aim(cx, cy) {
    const el = host.renderer.domElement, r = el.getBoundingClientRect();
    if (!aimRay) {
      aimRay = new THREE.Raycaster();
      aimNdc = new THREE.Vector2();
    }
    const ndc = aimNdc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    const ray = aimRay;
    ray.far = Infinity; // the last aim shortened it
    ray.setFromCamera(ndc, host.camera);
    const o = ray.ray.origin, d = ray.ray.direction;
    const sea = Tn.exists() ? Tn.seaLevel() : -Infinity;
    const surf = (x, y) => Math.max(host.meshGroundAt(x, y), sea);
    // march along the ray until it goes under the ground, then narrow it down
    let t0 = 0, t = 0.5, hit = null;
    const above = (tt) => o.y + d.y * tt - surf(o.x + d.x * tt, -(o.z + d.z * tt));
    if (above(0) < 0) return (target = null);
    while (t < 6000) {
      if (above(t) <= 0) { hit = t; break; }
      t0 = t;
      t += Math.max(0.5, t * 0.02);
    }
    if (hit == null) return (target = null);
    let lo = t0, hi = hit;
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (above(m) > 0) lo = m; else hi = m; }
    // anything drawn in front of the ground (a roof, a car, a porch) is what the pointer is on
    const now = performance.now();
    if (!aimMeshes || now - aimMeshes.t > 500) aimMeshes = { t: now, list: host.colliders(), bld: new Set(host.buildingMeshes()), roads: new Set(host.groups.roads ? host.groups.roads.children : []) };
    ray.far = hi * Math.hypot(d.x, d.y, d.z) + 0.01;
    const hitM = ray.intersectObjects(aimMeshes.list, false)[0];
    if (hitM && hitM.face) {
      const p = hitM.point, n = hitM.face.normal.clone().transformDirection(hitM.object.matrixWorld);
      const x = p.x, y = -p.z, top = p.y, g = host.meshGroundAt(x, y);
      if (Math.abs(n.y) > 0.7 && (top - Math.max(g, waterAt(x, y)) < 0.7 || aimMeshes.roads.has(hitM.object)) && !aimMeshes.bld.has(hitM.object) && hitM.object.userData.kind !== 'plants') {
        // a low, flat top: a sidewalk, step, porch deck, dock or road
        const L = landing(x, y);
        return (target = { x, y, z: Math.max(top, L.z != null ? L.z : top), ok: L.ok, why: L.why || '' });
      }
      return (target = { x, y, z: top, ok: false, why: aimMeshes.bld.has(hitM.object) ? 'On a building' : 'Something is in the way' });
    }
    const x = o.x + d.x * hi, y = -(o.z + d.z * hi);
    const L = landing(x, y);
    target = { x, y, z: Math.max(L.z != null ? L.z : surf(x, y), L.ok ? -Infinity : waterAt(x, y)), ok: L.ok, why: L.why || '' };
    return target;
  }
  let aimMeshes = null;
  // What the last aim saw: pointer, camera and a half-second tick (the 3D scene rebuilds on its
  // own). The reticle is aimed again only when one of them changed, not every frame.
  let aimKey = null;
  function aimKeyNow() {
    const cam = host.camera, m = cam.matrixWorld.elements, p = cam.projectionMatrix.elements;
    let k = pointer.x + ',' + pointer.y + ',' + Math.floor(performance.now() / 500);
    for (let i = 0; i < 16; i++) k += ',' + m[i] + ',' + p[i];
    return k;
  }
  function onPointerMove(e) {
    if (W.state === 'placing') pointer = { x: e.clientX, y: e.clientY };
    if (W.state === 'walking' && locked) {
      const k = 0.0022 * (set.sens || 1);
      view.yaw += e.movementX * k;
      view.pitch -= e.movementY * k * (set.invert ? -1 : 1);
      if (e.movementX || e.movementY) view.lookedAt = performance.now();
    }
  }

  // ---- input -------------------------------------------------------------------------------------
  const typing = (e) => (MB.view && MB.view.isTyping ? MB.view.isTyping(e) : /input|textarea|select/i.test((e.target && e.target.tagName) || ''));
  window.addEventListener('keydown', (e) => {
    if (W.state === 'off' || typing(e) || (ui.modalOpen && ui.modalOpen())) return;
    const k = e.key.toLowerCase();
    if (W.state === 'placing') {
      if (k === 'escape') { e.preventDefault(); e.stopPropagation(); W.stop(); }
      else if (k === 'r' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); e.stopPropagation(); W.another(); }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || k === 'tab') return; // Tab still swaps 2D / Split / 3D (and stops walking)
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if (MB.elevators && MB.elevators.key(k)) return; // (in an elevator, its panel up)
    // the first Esc frees the mouse (the browser does that); only a later one stops
    if (k === 'escape') { if (!locked && performance.now() - unlockedAt > 400) W.stop(); return; }
    // (the interior designer, js/interiors-live.js: G starts and stops it in a room; its keys first)
    const ILd = MB.interiorsLive;
    if (ILd && ILd.designing && ILd.designing() && ILd.designKey(k, e.shiftKey)) return;
    if (k === 'g') { if (ILd && ILd.design) ILd.design(); return; }
    if (k === 'v') return W.setView(set.view === 'first' ? 'third' : 'first');
    if (k === 'e') {
      // get on / off a scooter; else open or shut the nearest door of a room (js/interiors-live.js)
      const IL = MB.interiorsLive;
      // (a door at hand first: never the scooter put down when you meant the door)
      if (IL && IL.doorNear && IL.doorNear()) IL.use();
      else if (Rd() && (Rd().prompt() || !IL || !IL.prompt())) Rd().use();
      else if (IL) IL.use();
      return;
    }
    if (k === 'f') { if (Rd()) Rd().fold(); return; } // fold / unfold one
    if (riding() && (k === 'r' || k === ' ')) return; // (no new person, no jumping, while riding)
    if (k === 'r') return W.another();
    if (k === ' ') { jump(); return; }
    keys.add(k);
  }, true);
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.toLowerCase());
    if (e.key === 'Shift') keys.delete('shift');
  }, true);
  window.addEventListener('blur', () => { keys.clear(); strafe = false; });
  document.addEventListener('pointerlockchange', () => {
    locked = !!host && document.pointerLockElement === host.renderer.domElement;
    if (!locked) { keys.clear(); strafe = false; unlockedAt = performance.now(); }
    if (host) host.refreshHud();
  });
  document.addEventListener('mousemove', onPointerMove);
  document.addEventListener('pointerdown', (e) => {
    if (!isWalking() || !host || e.target !== host.renderer.domElement) return;
    if (!locked) lockMouse();
    else if (e.button === 2) strafe = true;
    else if (e.button === 0 && MB.interiorsLive && MB.interiorsLive.designing && MB.interiorsLive.designing()) MB.interiorsLive.designClick();
  }, true);
  document.addEventListener('pointerup', (e) => { if (e.button === 2) strafe = false; }, true);
  W.wheel = function (e) {
    if (MB.elevators && MB.elevators.wheel(e.deltaY)) return;
    if (set.view === 'first') {
      if (e.deltaY > 0) { set.view = 'third'; set.arm = 2; }
    } else {
      set.arm = U.clamp((set.arm || 4) * (e.deltaY < 0 ? 0.87 : 1.15), 1.2, 12);
      if (e.deltaY < 0 && set.arm <= 1.25) set.view = 'first';
    }
    save();
    host.refreshHud();
  };

  // ---- moving ------------------------------------------------------------------------------------
  // A jump clip's shape, from its hip height: when the feet leave the ground (t0) and come back
  // (t1), and how high the hips rise (kit metres). The walker really jumps (me.z), so the clip's
  // own rise is taken back out of the drawn person (hipRise) to keep from doubling it.
  const shapes = new Map();
  const hipsY = (world, i) => world[i * 16 + 13];
  function jumpShape(name) {
    const key = live.frame + '|' + name;
    if (shapes.has(key)) return shapes.get(key);
    const F = PD.frame(live.frame), hipsIdx = F.hips != null ? F.hips : F.bones.findIndex((b) => b.name === 'Hips');
    const p = PD.newPose(live.frame);
    const hips0 = hipsY(PD.poseMatrices(live.frame, PD.samplePose(live.frame, 'idle', 0, p)).world, hipsIdx);
    const inf = info(name), N = 60, ys = [];
    for (let i = 0; i <= N; i++) ys.push(hipsY(PD.poseMatrices(live.frame, PD.samplePose(live.frame, name, (inf.duration * i) / N, p)).world, hipsIdx));
    const lift = (v) => v > hips0 + 0.04;
    let a = ys.findIndex(lift), b = ys.length - 1 - [...ys].reverse().findIndex(lift);
    if (a < 0) { a = 0; b = Math.round(N * 0.6); }
    const sh = { t0: (inf.duration * a) / N, t1: (inf.duration * b) / N, rise: Math.max(...ys) - hips0, hips0, hipsIdx };
    shapes.set(key, sh);
    return sh;
  }
  const isJumpClip = (c) => !!c && (c.name === 'jump' || c.name === 'runJump');
  function jump() {
    if (!me.ground || anim.jump) return;
    const name = Math.hypot(me.vx, me.vy) > WALK + 0.5 ? 'runJump' : 'jump', sh = jumpShape(name);
    const hgt = JUMP_HEIGHT, vz = Math.sqrt(2 * GRAVITY * hgt), air = (2 * vz) / GRAVITY;
    play(name, Math.max(0.3, (sh.t1 - sh.t0) / air));
    anim.cur.t = sh.t0; // skip the wind-up: leave the ground now
    anim.fade = Math.max(anim.fade, 0.5);
    anim.jump = { name, sh };
    me.vz = vz;
    me.ground = false;
  }
  // deep water anywhere under the body (its middle and four points on its rim)
  function deepAt(x, y) {
    const Sf = MB.surfaces;
    for (const [ox, oy] of [[0, 0], [RADIUS, 0], [-RADIUS, 0], [0, RADIUS], [0, -RADIUS]]) {
      const px = x + ox, py = y + oy, dk = Sf && Sf.deckAt ? Sf.deckAt(px, py) : null;
      if (dk == null && waterAt(px, py) - groundAt(px, py, me.z, STEP) > DEEP) return true;
    }
    return false;
  }
  // can the walker stand at (x, y), coming from height z? the height there, or null (getting off a scooter)
  function standAt(x, y, z) {
    if (offMap(x, y)) return null;
    const g = groundAt(x, y, z, STEP);
    if (g > z + STEP) return null;
    const [px, py] = pushOut(x, y, RADIUS, SLICES.map((s) => g + s));
    if (Math.hypot(px - x, py - y) > 0.1) return null;
    if (rayHit(x, y, g + HEAD0, 0, 0, 1, 1.6 - HEAD0) < 1.6 - HEAD0) return null;
    if (waterAt(x, y) - g > DEEP) return null;
    return g;
  }
  // the 'something over your head' check (inside a box, under a car or a table) looks up from 0.25 m:
  // from just over the ground it met a curb's own lip at the foot of a sunk street's curb
  const HEAD0 = 0.25;
  const CLIFF_RUN = 0.3;
  function cliffAhead(x, y, g) {
    const dx = x - me.x, dy = y - me.y, run = Math.hypot(dx, dy);
    if (run < 1e-4) return false;
    const t0 = host.meshGroundAt(me.x, me.y), k = Math.max(run, CLIFF_RUN) / run;
    const ta = host.meshGroundAt(me.x + dx * k, me.y + dy * k), rise = ta - t0;
    return rise > STEP && rise / (run * k) > 1.2 && g <= host.meshGroundAt(x, y) + 0.02;
  }
  function tryMove(nx, ny, step) {
    // walls and trunks first, then can we stand there?
    let [x, y] = pushOut(nx, ny, RADIUS, SLICES.map((s) => me.z + s));
    if (offMap(x, y)) return null;
    const g = groundAt(x, y, me.z, step);
    if (g > me.z + step) return null;
    // never into a spot with something solid over your head (inside a box, under a car): unless
    // you are already in one, so you can get out
    if (!overheadHere && rayHit(x, y, g + HEAD0, 0, 0, 1, 1.6 - HEAD0) < 1.6 - HEAD0) return null;
    // no walking up cliffs: terrain steeper than about 50 degrees. Measured over 0.3 m ahead, not
    // over the frame's step: a sunk street's curb is terrain too, and at a high frame rate a step of
    // a centimetre or two across its 0.15 m face read as a cliff and stopped you at the curb. What
    // rises no more than a step there is a step.
    if (me.ground && cliffAhead(x, y, g)) return null;
    if (deepAt(x, y)) return null;
    return [x, y, g];
  }
  // why a step to (x, y) is refused (tests and the console): the check that stops it, or null
  W.whyNot = (x, y) => {
    const [px, py] = pushOut(x, y, RADIUS, SLICES.map((s) => me.z + s));
    if (Math.hypot(px - x, py - y) > 0.02) return { wall: [px - x, py - y] };
    const g = groundAt(px, py, me.z, STEP);
    if (g > me.z + STEP) return { step: g - me.z };
    if (!overheadHere && rayHit(px, py, g + HEAD0, 0, 0, 1, 1.6 - HEAD0) < 1.6 - HEAD0) return { overhead: true };
    if (me.ground && cliffAhead(px, py, g)) return { cliff: true };
    if (deepAt(px, py)) return { deep: true };
    return null;
  };
  W.tick = function (dt) {
    if (!host) return;
    refreshDoc();
    if (W.state === 'placing') {
      if (pointer && performance.now() - noRoomT > 1200) {
        const k = aimKeyNow();
        if (k !== aimKey) {
          aimKey = k;
          aim(pointer.x, pointer.y);
        }
      }
      if (target) {
        reticle.visible = true;
        reticle.position.set(target.x, target.z + 0.05, -target.y);
        reticle.material.color.setHex(target.ok ? 0x4ade80 : 0xef4444);
        mesh.visible = true;
        mesh.position.set(target.x, target.z, -target.y);
        mesh.rotation.y = faceAngle(Math.atan2(Math.cos(host.cam.yaw), Math.sin(host.cam.yaw))); // the ghost faces away from the camera
      } else {
        reticle.visible = false;
        mesh.visible = false;
      }
      animate(dt);
      const why = host.renderer.domElement.parentElement && host.renderer.domElement.parentElement.querySelector('.walk-why');
      if (why) why.textContent = target ? (target.ok ? 'Click to land here' : target.why) : 'Point at the ground';
      return;
    }
    keepIndex(dt);
    view.pitch = U.clamp(view.pitch, set.view === 'first' ? -1.45 : -1.2, set.view === 'first' ? 1.45 : 0.9);
    if (riding() !== wasRiding) { wasRiding = riding(); host.refreshHud(); } // (the help line)
    if (riding()) return rideTick(dt);
    if (Rd()) Rd().idle(dt);
    showPrompt();
    // what the keys ask for, relative to where you look
    const f = [Math.sin(view.yaw), Math.cos(view.yaw)], rt = [Math.cos(view.yaw), -Math.sin(view.yaw)];
    let mx = 0, my = 0;
    if (keys.has('w') || keys.has('arrowup')) my += 1;
    if (keys.has('s') || keys.has('arrowdown')) my -= 1;
    if (keys.has('d') || keys.has('arrowright')) mx += 1;
    if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
    const running = keys.has('shift');
    let wx = f[0] * my + rt[0] * mx, wy = f[1] * my + rt[1] * mx;
    const wl = Math.hypot(wx, wy);
    if (wl > 0) { wx /= wl; wy /= wl; }
    // which way the body faces: the way it moves, or the view (first person, or holding the
    // right button in third)
    const faceView = set.view === 'first' || strafe;
    let clip = 'idle', want = 0;
    if (wl > 0) {
      want = running ? RUN : WALK;
      if (faceView) {
        clip = my > 0 || (my === 0 && mx === 0) ? (running ? 'run' : 'walk') : my < 0 ? 'runBack' : mx < 0 ? 'runLeft' : 'runRight';
        // map "left" is the person's +x; the clips' "left" moves toward the person's left
        if (my === 0 && mx !== 0) clip = mx < 0 ? 'runLeft' : 'runRight';
      } else clip = running ? 'run' : 'walk';
    }
    const pace = wl > 0 ? gaitPace(clip, want) : { rate: 1, speed: 0 };
    // ease the velocity toward what is wanted
    const acc = me.ground ? 14 : 9, tvx = wx * pace.speed, tvy = wy * pace.speed;
    me.vx += U.clamp(tvx - me.vx, -acc * dt, acc * dt);
    me.vy += U.clamp(tvy - me.vy, -acc * dt, acc * dt);
    // turn the body
    let goal = me.heading;
    if (faceView) goal = Math.atan2(f[1], f[0]);
    else if (Math.hypot(me.vx, me.vy) > 0.2) goal = Math.atan2(me.vy, me.vx);
    let dh = goal - me.heading;
    while (dh > Math.PI) dh -= 2 * Math.PI;
    while (dh < -Math.PI) dh += 2 * Math.PI;
    me.heading += U.clamp(dh, -12 * dt, 12 * dt);
    // move, sliding along what is in the way
    const step = me.ground ? STEP : AIR_STEP;
    overheadHere = rayHit(me.x, me.y, me.z + HEAD0, 0, 0, 1, 1.6 - HEAD0) < 1.6 - HEAD0;
    me.moved = 0;
    const dx = me.vx * dt, dy = me.vy * dt;
    if (dx || dy) {
      const res = tryMove(me.x + dx, me.y + dy, step) || tryMove(me.x + dx, me.y, step) || tryMove(me.x, me.y + dy, step);
      if (res) {
        const [x, y] = res;
        me.moved = Math.hypot(x - me.x, y - me.y) / dt;
        if (Math.hypot(x - me.x, y - me.y) < Math.hypot(dx, dy) * 0.3) { me.vx *= 0.5; me.vy *= 0.5; }
        me.x = x; me.y = y;
      } else { me.moved = 0; if (me.ground) { me.vx = 0; me.vy = 0; } } // in the air, keep the run-up for when the feet clear the top
    } else {
      const [x, y] = pushOut(me.x, me.y, RADIUS, SLICES.map((s) => me.z + s));
      me.x = x; me.y = y;
    }
    // how fast you really go (blocked by a wall: stand, don't walk on the spot)
    me.movedAvg = (me.movedAvg || 0) + (me.moved - (me.movedAvg || 0)) * Math.min(1, dt * 8);
    // up and down: follow the ground, fall off edges
    const g = groundAt(me.x, me.y, me.z, step);
    if (me.ground && g >= me.z - 0.5) {
      me.z += (g - me.z) * Math.min(1, dt * (g > me.z ? 25 : 18));
      if (Math.abs(g - me.z) < 0.002) me.z = g;
      me.vz = 0;
    } else {
      me.ground = false;
      me.vz -= GRAVITY * dt;
      me.z += me.vz * dt;
      me.airT += dt;
      if (me.vz <= 0 && me.z <= g) {
        if (g - me.z > 0.06) { me.z = Math.min(g, me.z + 5 * dt); me.vz = 0; } // scrambling up onto a top: ease, don't pop
        else { me.z = g; me.vz = 0; me.ground = true; me.airT = 0; anim.jump = null; }
      } else if (me.z < g) me.z = Math.min(g, me.z + 5 * dt); // rising past a slope or a step
    }
    // animation
    if (anim.jump && anim.cur && anim.cur.name === anim.jump.name && anim.cur.t > anim.jump.sh.t1 - 0.02) anim.cur.t = anim.jump.sh.t1 - 0.02; // still in the air: hold
    if (!anim.jump) {
      if (!me.ground && me.airT > 0.25) {
        // falling off something: hold the jump's mid-air pose
        const sh = jumpShape('jump');
        play('jump', 0.0001);
        anim.cur.t = (sh.t0 + sh.t1) / 2;
      } else if ((wl > 0 || Math.hypot(me.vx, me.vy) > 0.15) && me.movedAvg > 0.25) play(clip === 'idle' ? (running ? 'run' : 'walk') : clip, pace.rate);
      else play('idle', 1);
    }
    animate(dt);
    // a jump clip's own hip rise is already in me.z
    let rise = 0;
    if ((isJumpClip(anim.cur) || isJumpClip(anim.prev)) && mats) {
      const sh = jumpShape('jump');
      rise = Math.max(0, (hipsY(mats.world, sh.hipsIdx) - sh.hips0) * live.scale);
    }
    drawnRise = rise;
    mesh.position.set(me.x, me.z - rise, -me.y);
    mesh.rotation.y = faceAngle(me.heading);
    mesh.visible = set.view !== 'first';
    // a folded scooter strapped on the back follows the spine
    if (Rd() && Rd().carrying()) { mesh.updateMatrix(); Rd().carryTick(mesh.matrix, mats, live.frame, live.scale); }
    syncCam();
  };
  // keep the shadow camera and the orbit state in step with the walker
  function syncCam() {
    host.cam.yaw = view.yaw;
    host.cam.pitch = view.pitch;
    host.cam.px = me.x; host.cam.pz = -me.y; host.cam.py = me.z + 1.5;
    host.cam.dist = set.view === 'first' ? 2 : Math.max(2, set.arm || 4);
  }
  // on a scooter: ride.js moves it and says where the rider stands (a three.js matrix)
  function rideTick(dt) {
    const r = Rd().tick(dt);
    play('idle', 1); // the idle clip, bent into the riding stance (ride.js)
    animate(dt, r.done ? null : (p) => Rd().stance(live.frame, p, live.scale, r.m, view, dt));
    drawnRise = 0;
    if (r.done) {
      mesh.matrixAutoUpdate = true;
      mesh.position.set(me.x, me.z, -me.y);
      mesh.rotation.set(0, faceAngle(me.heading), 0);
    } else {
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(r.m);
      mesh.matrixWorldNeedsUpdate = true;
      // the camera swings back behind the scooter a moment after the mouse stops looking
      const st = Rd().state().scooters.find((s) => s.live && Math.hypot(s.mid[0] - me.x, s.mid[1] - me.y) < 2);
      if (st && set.view !== 'first' && performance.now() - (view.lookedAt || 0) > 1000 && Math.abs(st.v) > 0.3) {
        let dy = Math.atan2(Math.cos(st.hd), Math.sin(st.hd)) - view.yaw;
        while (dy > Math.PI) dy -= 2 * Math.PI;
        while (dy < -Math.PI) dy += 2 * Math.PI;
        view.yaw += dy * Math.min(1, dt * 2.2);
        view.pitch += (-0.22 - view.pitch) * Math.min(1, dt * 1.5);
      }
    }
    mesh.visible = set.view !== 'first';
    showPrompt();
    syncCam();
  }
  // what E / F would do here (a scooter near), or why not
  let promptEl = null, promptText = null, wasRiding = false;
  function showPrompt() {
    const IL = MB.interiorsLive, t = (IL && IL.doorNear && IL.doorNear() ? IL.prompt() : '') || (Rd() ? Rd().prompt() : '') || (IL ? IL.prompt() : '');
    if (!promptEl || !promptEl.isConnected) { promptEl = host.renderer.domElement.parentElement && host.renderer.domElement.parentElement.querySelector('.walk-prompt'); promptText = null; }
    if (!promptEl || t === promptText) return;
    promptText = t;
    promptEl.textContent = t;
    promptEl.style.display = t ? '' : 'none';
  }
  // map heading (radians, 0 = east, counter-clockwise) -> three.js rotation.y for a model facing +z
  function faceAngle(hd) {
    // forward after rotation.y = a is (sin a, 0, cos a) in three = (sin a, -cos a) on the map
    // so sin a = cos hd, -cos a = sin hd
    return Math.atan2(Math.cos(hd), -Math.sin(hd));
  }

  // ---- the camera --------------------------------------------------------------------------------
  W.applyCamera = function (camera) {
    if (!isWalking() || !live || !mats) return false;
    const dir = [Math.cos(view.pitch) * Math.sin(view.yaw), Math.sin(view.pitch), -Math.cos(view.pitch) * Math.cos(view.yaw)]; // three coords
    const s = live.scale;
    if (set.view === 'first') {
      // the eyes ride on the head bone, so the view bobs with the walk
      const hb = PD.frame(live.frame).head * 16, Wm = mats.world, e = PD.eyeLocal(live.frame);
      const lx = (Wm[hb] * e[0] + Wm[hb + 4] * e[1] + Wm[hb + 8] * e[2] + Wm[hb + 12]) * s;
      const ly = (Wm[hb + 1] * e[0] + Wm[hb + 5] * e[1] + Wm[hb + 9] * e[2] + Wm[hb + 13]) * s;
      const lz = (Wm[hb + 2] * e[0] + Wm[hb + 6] * e[1] + Wm[hb + 10] * e[2] + Wm[hb + 14]) * s;
      if (riding()) {
        // on a scooter the body is placed by its matrix (leaning with it)
        const p = new THREE.Vector3(lx, ly, lz).applyMatrix4(mesh.matrix);
        camera.position.set(p.x + dir[0] * 0.06, p.y, p.z + dir[2] * 0.06);
      } else {
        // the model's local frame -> the world (turned by the body's heading)
        const a = mesh.rotation.y, cs = Math.cos(a), sn = Math.sin(a);
        const wx = me.x + lx * cs + lz * sn, wy = me.z - drawnRise + ly, wz = -me.y - lx * sn + lz * cs;
        camera.position.set(wx + dir[0] * 0.06, wy, wz + dir[2] * 0.06);
      }
      camera.near = 0.06;
    } else {
      // over the shoulder: a little up and to the right of the head, pulled in by walls
      const headH = me.z + PD.heightOf(pd) * 0.93;
      const rx = Math.cos(view.yaw), ry = -Math.sin(view.yaw); // map right
      // the shoulder offset gets its own ray, so a wall on the right can't swallow the pivot
      const sh = Math.min(0.35, rayHit(me.x, me.y, headH + 0.1, rx, ry, 0, 0.6) - 0.2);
      const px = me.x + rx * Math.max(0, sh), py = me.y + ry * Math.max(0, sh), ph = headH + 0.1;
      // ray back from the pivot, in map coords
      const bx = -dir[0], by = dir[2], bh = -dir[1];
      let arm = set.arm || 4;
      const hit = rayHit(px, py, ph, bx, by, bh, arm + 0.3);
      if (hit < arm + 0.3) arm = Math.max(0.02, hit - 0.25);
      // right up against the head (back to a wall): don't look out through the inside of it
      mesh.visible = arm > 0.45;
      let cx = px + bx * arm, cy = py + by * arm, ch = ph + bh * arm;
      const floor = Math.max(host.meshGroundAt(cx, cy), Tn.exists() ? Tn.seaLevel() : -1e9) + 0.25;
      if (ch < floor) ch = floor;
      camera.position.set(cx, ch, -cy);
      camera.near = 0.1;
    }
    // a hard stop on a scooter: a short jolt
    const bump = Rd() ? Rd().bump() : 0;
    if (bump > 0) camera.position.y += Math.sin(performance.now() / 22) * 0.05 * bump;
    camera.lookAt(camera.position.x + dir[0], camera.position.y + dir[1], camera.position.z + dir[2]);
    // first person on a scooter: the view leans with it (positive lean is to the right)
    if (riding() && set.view === 'first') camera.rotateZ(-Rd().lean() * Math.PI / 180 * 0.7);
    camera.far = 6500;
    camera.updateProjectionMatrix();
    return true;
  };

  // ---- the HUD -----------------------------------------------------------------------------------
  function personPicker() {
    const people = PD.list();
    if (!people.length) return h('button', { class: 'chip', title: 'Roll another person (R)', onclick: () => W.another() }, 'Another person');
    const options = people.map(person => [person.id, person.name]);
    options.push(['', 'Random person']);
    return ui.select(PD.get(pd?.id) ? pd.id : '', options, choosePerson,
      { class: 'chip', id: 'walk-person', 'aria-label': 'Walking character', title: 'Choose a person from this map' });
  }
  W.hud = function () {
    if (W.state === 'placing') {
      return [
        h('div', { class: 'v3-bar walk-bar' },
          h('span', { class: 'walk-title' }, 'Walk around'),
          personPicker(),
          h('button', { class: 'chip', title: 'Back to the orbit camera (Esc)', onclick: () => W.stop() }, 'Cancel')),
        h('div', { class: 'walk-why' }, 'Point at the ground'),
        h('div', { class: 'v3-help' }, 'Click the ground where you want to land · drag to look around · wheel zooms · W A S D moves the camera · R: another person · Esc: cancel'),
      ];
    }
    return [
      h('div', { class: 'v3-bar walk-bar' },
        ui.chip('First person', set.view === 'first', 'See through their eyes (V)', () => W.setView('first')),
        ui.chip('Third person', set.view !== 'first', 'Camera over the shoulder (V); the wheel zooms', () => W.setView('third')),
        personPicker(),
        !PD.get(pd?.id) ? h('button', { class: 'chip', title: 'Add this person to the map\'s people, to edit or place with the Objects tool', onclick: () => W.keep() }, 'Keep this person') : null,
        h('button', { class: 'chip', title: 'Back to the orbit camera where you left it (Esc)', onclick: () => W.stop() }, 'Stop walking')),
      set.view === 'first' && locked ? h('div', { class: 'walk-dot' }) : null,
      h('div', { class: 'walk-prompt', style: 'display:none' }),
      !locked ? h('div', { class: 'walk-lock' }, performance.now() - lockRefusedT < 3000 ? 'The browser needs a moment: click the view again' : 'Click the view to look around with the mouse') : null,
      h('div', { class: 'v3-help' }, riding() ? 'On a scooter · W: go · S: brake (stopped: back) · A D: steer · mouse: look · E: get off · V: first / third person · wheel: zoom · Esc: free the mouse, Esc again: stop' : 'Mouse: look · W A S D: walk · Shift: run · Space: jump · E: ride a scooter (folded: carry it, E again puts it down) · F: fold one · V: first / third person · wheel: zoom · hold right button: face the camera · R: another person · G (in a room): change what is in it · Esc: free the mouse, Esc again: stop'),
    ];
  };
})();
