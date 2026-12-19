// Rooms you can walk into (INTERIORS_PLAN.md steps 3 and 4). In Walk Around, the nearest building
// within 40 m whose ground floor has a recipe (a diner, a cafe, a konbini: js/interiors.js) gets its
// room built: the furniture catalog's pieces, laid out from the building's seed, behind the
// building's own front door and windows. The window shader stops painting those windows and the
// building's walls are cut there (view3d.js V3.setCuts, V3.hideWins), so you look through clear
// glass into the modelled room; the walker collides with the room (walk.js W.setRoom) and passes
// through the front door's gap. Glass front doors open by themselves as you walk up; E opens and
// shuts the nearest door (the kitchen's too). Beyond 40 m the painted room stays.
//
// The catalog (js/furnish*.js, js/interiors.js) is loaded the first time it is needed.
(function () {
  const MB = window.MB;
  const IL = (MB.interiorsLive = {});
  const NEAR = 40, LEAVE = 48, AUTO = 2.2, REACH = 1.8;
  const SRC = ['furnish-materials', 'furnish', 'furnish-floors', 'furnish-counters', 'furnish-shelving', 'furnish-coolers', 'furnish-equipment', 'furnish-display', 'furnish-booths', 'furnish-bars', 'furnish-alcohol', 'furnish-vending', 'furnish-dressing', 'furnish-decor', 'furnish-lounge', 'furnish-salon', 'furnish-frames', 'furnish-lockers', 'furnish-arcade', 'furnish-games', 'furnish-sets', 'furnish-sets2', 'furnish-backroom', 'furnish-restroom', 'furnish-kitchen', 'furnish-office', 'furnish-utility', 'furnish-trades', 'furnish-signs', 'furnish-screens', 'furnish-stations', 'furnish-stairs', 'furnish-fixtures', 'furnish-lights', 'furnish-plants', 'furnish-wallkit', 'furnish-floorkit', 'furnish-platform', 'interiors'];
  let loading = null, cur = null, busy = false, timer = 0, raf = 0, lastT = 0;
  IL.enabled = true;
  // the room codes (view3d roomUse, whole numbers) that have a recipe (js/interiors.js RECIPE_BY_USE)
  IL.CODES = [11, 17, 18, 20, 32, 43, 50];
  // (meshkit.js is already loaded by the app for the close level)
  function load() {
    if (MB.interiors && MB.interiors.three) return Promise.resolve(true);
    if (!loading) {
      loading = SRC.reduce((p, n) => p.then(() => new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = 'js/' + n + '.js?v=411';
        s.onload = res;
        s.onerror = () => rej(new Error('could not load ' + n));
        document.head.append(s);
      })), Promise.resolve()).then(() => true, (e) => { console.warn(e); loading = null; return false; });
    }
    return loading;
  }
  IL.load = load;

  // how far (x, y) is from a footprint's edge
  function edgeDist(fp, x, y) {
    let d = Infinity;
    for (let i = 0; i < fp.length; i++) {
      const P = fp[i], Q = fp[(i + 1) % fp.length], dx = Q[0] - P[0], dy = Q[1] - P[1], l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - P[0]) * dx + (y - P[1]) * dy) / l2));
      d = Math.min(d, Math.hypot(P[0] + dx * t - x, P[1] + dy * t - y));
    }
    return d;
  }
  // the nearest building with a room to walk into, within r of (x, y) (from its walls)
  function candidate(x, y, r) {
    const V3 = MB.view3d, codes = IL.CODES;
    let best = null, bd = r;
    for (const b of MB.doc.list('buildings')) {
      const fp = b.resolved && b.resolved.footprint;
      if (!fp || fp.length < 3) continue;
      const d = edgeDist(fp, x, y);
      if (d > bd) continue;
      const uses = (V3.roomUses(b.id) || []).map(Math.floor);
      if (!uses.some((k) => codes.includes(k))) continue;
      bd = d;
      best = b;
    }
    return best;
  }

  // ---- the lights -------------------------------------------------------------------------------
  // A fixed pool of point lights, added to the scene once and moved to each room: a light more or
  // less in a scene recompiles every material in the city (a long stall), moving one costs nothing.
  const POOL = 6, pool = [];
  // (indoors the furniture's reflected room lights it this much less as fill)
  const INDOOR_ENV = 0.85;
  // The room's lamps, every one, lit in the catalog's and the shell's shaders (js/furnish.js
  // F.setRoomLights: shared uniforms, loaded here once the room stands in the city, out at teardown).
  // POOL_FILL: the pool's share of each lamp it carries, kept as a fill or not (0: the shader's lamps
  // light the room alone).
  const POOL_FILL = 0;
  function lightRoom(plan, fr, grp) {
    const host = MB.view3d.walkHost(), THREE = host.THREE;
    grp.updateMatrixWorld(true);
    MB.furnish.setRoomLights(THREE, grp.userData.roomLights || [], grp.matrixWorld, grp.userData.roomLevel);
    if (!pool.length) for (let i = 0; i < POOL; i++) { const l = new THREE.PointLight(0xfff4e0, 0, 9, 2); l.castShadow = false; pool.push(l); host.scene.add(l); }
    for (const l of pool) if (l.parent !== host.scene) host.scene.add(l);
    // (the room's own fixtures' lights, the strongest six in the front room; a room with none: a
    // grid under the ceiling)
    const { W, D, H } = plan.room, I = MB.interiors;
    const own = I.planLights(plan).filter((l) => !l.zone).sort((a, b) => b.power - a.power).slice(0, POOL);
    const nx = W > D * 1.5 ? 3 : 2, ny = POOL / nx;
    pool.forEach((l, i) => {
      const o = own[i];
      if (o) {
        const p = I.toMap(fr, o.at[0], -o.at[2], o.at[1]);
        l.position.set(p[0], p[2], -p[1]);
        l.color.setHex(o.color != null ? o.color : 0xffe6c0);
        l.intensity = o.power * 1.2 * POOL_FILL;
        l.distance = (o.range || 6) + 1;
        return;
      }
      if (own.length || grp.userData.roomLights) { l.intensity = 0; return; }
      const x = (W * ((i % nx) + 0.5)) / nx, y = (D * (Math.floor(i / nx) + 0.5)) / ny, p = I.toMap(fr, x, y, H - 0.4);
      l.position.set(p[0], p[2], -p[1]);
      l.color.setHex(0xfffaf0);
      l.intensity = 7;
      l.distance = Math.max(W / nx, D / ny) * 1.6 + 2;
    });
  }

  // ---- building one ------------------------------------------------------------------------------
  // The pieces built and the materials' maps painted in a worker first (a big shelf takes the main
  // thread 70 ms to build, a big map half a second); without workers (a page opened from a file) the
  // pieces are built here, a frame's share at a time, and the maps painted as they are used.
  let worker = null, noWorker = false;
  const waiting = new Map();
  const startWorker = () => {
    if (worker || noWorker) return !!worker;
    try {
      worker = new Worker('js/furnish-worker.js?v=411');
      worker.onmessage = (e) => {
        const d = e.data, key = d.build != null ? 'b:' + d.build : d.id;
        if (d.build == null && !d.error) MB.furnishMaterials.prime(d.id, d);
        const r = waiting.get(key);
        waiting.delete(key);
        if (r) r(d.error ? null : d);
      };
      worker.onerror = () => { noWorker = true; worker = null; for (const r of waiting.values()) r(null); waiting.clear(); };
      return true;
    } catch (e) { noWorker = true; return false; }
  };
  const ask = (key, msg) => new Promise((res) => { waiting.set(key, res); worker.postMessage(msg); });
  // each spec's L0 build, by its JSON (F.grouped's from the worker, else F.build's), for the room's
  // meshes; the materials they use painted
  async function prepare(plan) {
    const FM = MB.furnishMaterials, F = MB.furnish, ids = new Set(), built = new Map();
    if (plan.floorMat) ids.add(plan.floorMat);
    for (const rm of plan.rooms || []) if (rm.floorMat) ids.add(rm.floorMat);
    const keys = [...new Set(plan.pieces.map((p) => JSON.stringify(p.spec)))];
    if (startWorker()) {
      const got = await Promise.all(keys.map((k) => ask('b:' + k, { build: k, lod: 0 })));
      keys.forEach((k, i) => { if (got[i]) { built.set(k, got[i]); for (const id of got[i].mats) ids.add(id); } });
    }
    // (what the worker could not build, built here)
    let t0 = performance.now();
    for (const k of keys) {
      if (built.has(k)) continue;
      const b = F.build(JSON.parse(k), 0);
      built.set(k, b);
      for (const id of b.mesh.mats) ids.add(id);
      if (performance.now() - t0 > BUDGET) { await nextFrame(); t0 = performance.now(); }
    }
    const need = [...ids].filter((id) => FM.lib[id] && !FM.has(id));
    if (need.length && startWorker()) await Promise.all(need.map((id) => ask(id, { id })));
    return built;
  }
  // (a frame's share of the building, ms)
  const BUDGET = 8;
  const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
  async function build(b) {
    const V3 = MB.view3d, host = V3.walkHost(), I = MB.interiors, B = MB.buildings;
    const wins = V3.buildingWins(b.id);
    if (!wins || !wins.length) return null;
    const type = B.type(b.buildingType) || {};
    const fh = b.resolved.floorHeight || type.floorHeight || 3.6;
    const at = I.fromBuilding(b, wins, fh);
    if (!at) return null;
    const T = [performance.now()];
    const plan = I.plan(at.room);
    const built = await prepare(plan);
    // (the pieces' reflections: made once, in a frame of its own)
    if (!IL.envDone) { MB.furnish.envMap(host.THREE, host.renderer); IL.envDone = true; await nextFrame(); }
    if (MB.walk.state !== 'walking') return null;
    T.push(performance.now());
    const it = I.threeSteps(host.THREE, plan, { renderer: host.renderer, lights: false, built });
    let r, t0 = performance.now(), work = 0, longest = 0;
    const slow = [];
    for (;;) {
      const ts = performance.now();
      r = it.next();
      slow.push([r.value, Math.round(performance.now() - ts)]);
      if (r.done) break;
      if (performance.now() - t0 > BUDGET) { const dt = performance.now() - t0; work += dt; longest = Math.max(longest, dt); await nextFrame(); t0 = performance.now(); if (MB.walk.state !== 'walking') return null; }
    }
    work += performance.now() - t0;
    longest = Math.max(longest, performance.now() - t0);
    IL.longest = Math.round(longest);
    IL.slow = slow.filter((q) => typeof q[0] === 'string').sort((a, b) => b[1] - a[1]).slice(0, 5);
    IL.buildWork = Math.round(work);
    const grp = r.value;
    T.push(performance.now());
    const fr = at.frame;
    grp.position.set(fr.o[0], fr.z, -fr.o[1]);
    grp.rotation.y = Math.atan2(fr.u[1], fr.u[0]);
    grp.name = 'interior:' + b.id;
    // (under the roof: the sun's shadow map need not draw the room's pieces)
    grp.traverse((o) => { if (o.isMesh) { o.userData.interior = true; o.castShadow = false; } });
    host.scene.add(grp);
    lightRoom(plan, at.frame, grp);
    T.push(performance.now());
    const room = { id: b.id, b, at, plan, grp, open: plan.doors.map(() => false), hold: plan.doors.map(() => null) };
    V3.setCuts(at.cuts);
    V3.hideWins(at.wins);
    T.push(performance.now());
    solids(room);
    T.push(performance.now());
    IL.timing = T.slice(1).map((t, i) => Math.round(t - T[i]));
    return room;
  }
  // the walker's collision: the room's own, the city's wall carved at the front door
  function solids(room) {
    const I = MB.interiors, fr = room.at.frame, t = I.solids(room.plan, room.open, { leaves: true }), out = new Float32Array(t.length);
    for (let i = 0; i < t.length; i += 3) {
      const p = I.toMap(fr, t[i], t[i + 1], t[i + 2]);
      out[i] = p[0]; out[i + 1] = p[1]; out[i + 2] = p[2];
    }
    MB.walk.setRoom(out, [room.at.carve]);
  }
  function teardown() {
    if (!cur) return;
    const V3 = MB.view3d;
    cur.grp.parent && cur.grp.parent.remove(cur.grp);
    // (geometry only: the catalog's materials are cached and shared between rooms)
    cur.grp.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    V3.setCuts([]);
    V3.hideWins([]);
    for (const l of pool) l.intensity = 0;
    MB.furnish.setRoomLights(MB.view3d.walkHost().THREE, null);
    V3.walkHost().setIndoor(0);
    MB.furnish.envDiffuse.value = 1;
    MB.walk.setRoom(null, []);
    cur = null;
  }
  IL.current = () => (cur ? { id: cur.id, recipe: cur.plan.room.recipe, room: cur.plan.room, pieces: cur.plan.pieces.length, doors: cur.grp.userData.doors.map((d) => +d.t.toFixed(2)), open: cur.open.slice() } : null);
  IL.plan = () => (cur ? cur.plan : null);
  // the room's frame in map space ({o, u, n, z}: js/interiors.js I.toMap)
  IL.frame = () => (cur ? cur.at.frame : null);

  // ---- doors -------------------------------------------------------------------------------------
  // each door's middle in map coordinates
  const doorAt = (room, d) => {
    const I = MB.interiors, { W, D } = room.plan.room;
    // (the plan's own d.at: the doors between rooms stand inside it)
    const p = d.at || (d.wall === 'front' ? [d.x, 0] : d.wall === 'back' ? [d.x, D] : d.wall === 'left' ? [0, d.x] : [W, d.x]);
    return I.toMap(room.at.frame, p[0], p[1], 1);
  };
  function nearestDoor(room, x, y) {
    let best = -1, bd = REACH;
    room.plan.doors.forEach((d, i) => { if (d.fixed) return; const p = doorAt(room, d), dd = Math.hypot(p[0] - x, p[1] - y); if (dd < bd) { bd = dd; best = i; } });
    return best;
  }
  // E: open or shut the nearest door (a glass door held as you leave it)
  IL.use = () => {
    if (!cur || MB.walk.state !== 'walking') return false;
    const me = MB.walk.where(), i = nearestDoor(cur, me.x, me.y);
    if (i < 0) return false;
    cur.hold[i] = !(cur.hold[i] != null ? cur.hold[i] : cur.open[i]);
    return true;
  };
  IL.prompt = () => {
    if (!cur || MB.walk.state !== 'walking') return '';
    const me = MB.walk.where(), i = nearestDoor(cur, me.x, me.y);
    if (i < 0) return '';
    const shut = cur.hold[i] != null ? !cur.hold[i] : !cur.open[i];
    return shut ? 'E: open the door' : 'E: shut the door';
  };
  function animate(now) {
    raf = 0;
    if (!cur) return;
    const dt = Math.min(0.1, (now - (lastT || now)) / 1000);
    lastT = now;
    const I = MB.interiors, me = MB.walk.where(), recs = cur.grp.userData.doors;
    let changed = false;
    recs.forEach((rec, i) => {
      const p = doorAt(cur, rec.door), near = Math.hypot(p[0] - me.x, p[1] - me.y) < AUTO;
      const want = rec.fixed ? true : cur.hold[i] != null ? cur.hold[i] : rec.auto && near;
      // (an auto door let go of once you are clear of it)
      if (cur.hold[i] != null && rec.auto && !near && cur.hold[i] === true && Math.hypot(p[0] - me.x, p[1] - me.y) > AUTO * 2.5) cur.hold[i] = null;
      const t = rec.t + (want ? 1 : -1) * dt * (rec.door.open === 'slide' ? 1.8 : 1.4);
      if (Math.abs(t - rec.t) > 1e-4 && ((want && rec.t < 1) || (!want && rec.t > 0))) I.setDoor(rec, t);
      // collision follows the door: open once it is half open, shut once it is nearly shut
      const open = rec.t > 0.5;
      if (open !== cur.open[i]) { cur.open[i] = open; changed = true; }
    });
    if (changed) solids(cur);
    // a back room's pieces drawn only while one of its doors is open or you are in it
    const zones = cur.grp.userData.zones || {};
    if (Object.keys(zones).length) {
      const fr = cur.at.frame, rx = (me.x - fr.o[0]) * fr.u[0] + (me.y - fr.o[1]) * fr.u[1], ry = (me.x - fr.o[0]) * fr.n[0] + (me.y - fr.o[1]) * fr.n[1];
      for (const zi in zones) {
        const Z = cur.plan.rooms[zi].rect, inside = rx > Z[0] - 0.3 && rx < Z[2] + 0.3 && ry > Z[1] - 0.3 && ry < Z[3] + 0.3;
        const vis = inside || recs.some((rec) => rec.zone === +zi && rec.t > 0.001);
        if (zones[zi].visible !== vis) zones[zi].visible = vis;
      }
    }
    // indoors: the sky's fill light eased down while you stand inside the room's walls, back up as
    // you leave (the room's own lamps then light it)
    {
      const fr = cur.at.frame, rx = (me.x - fr.o[0]) * fr.u[0] + (me.y - fr.o[1]) * fr.u[1], ry = (me.x - fr.o[0]) * fr.n[0] + (me.y - fr.o[1]) * fr.n[1];
      const { W, D } = cur.plan.room, want = rx > 0.15 && rx < W - 0.15 && ry > 0.15 && ry < D - 0.15 ? 1 : 0;
      cur.indoor = (cur.indoor || 0) + (want - (cur.indoor || 0)) * Math.min(1, dt * 2.5);
      (cur.host || (cur.host = MB.view3d.walkHost())).setIndoor(cur.indoor);
      MB.furnish.envDiffuse.value = 1 - INDOOR_ENV * cur.indoor;
    }
    raf = requestAnimationFrame(animate);
  }

  // ---- the watch ---------------------------------------------------------------------------------
  async function check() {
    if (busy) return;
    const W = MB.walk;
    if (!IL.enabled || !W || W.state !== 'walking' || !MB.view3d || !MB.view3d.ready) { if (cur) teardown(); return; }
    const me = W.where();
    if (cur) {
      // still near it, and it is still the same building (not rebuilt, not removed)
      const b = MB.doc.get('buildings', cur.id), fp = b && b.resolved && b.resolved.footprint;
      const sameB = b && b.resolved === cur.b.resolved;
      const d = fp ? edgeDist(fp, me.x, me.y) : Infinity;
      // (another building's room nearer by a good margin takes over)
      const other = sameB && d > 6 ? candidate(me.x, me.y, d - 4) : null;
      if (sameB && d < LEAVE && (!other || other.id === cur.id)) { MB.view3d.hideWins(cur.at.wins); return; }
      teardown();
    }
    const b = candidate(me.x, me.y, NEAR);
    if (!b) return;
    busy = true;
    try {
      if (!(await load())) return;
      if (W.state !== 'walking') return;
      const t0 = performance.now();
      cur = await build(b);
      IL.lastBuildMs = Math.round(performance.now() - t0);
      if (cur && !raf) { lastT = 0; raf = requestAnimationFrame(animate); }
    } catch (e) {
      console.warn('interior', e);
      teardown();
    } finally { busy = false; }
  }
  IL.check = check;
  IL.stop = () => teardown();
  timer = setInterval(check, 400);
  if (timer && timer.unref) timer.unref(); // (in Node, the cookbook export: never what keeps it running)
  IL.SRC = SRC;
})();
