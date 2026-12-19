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
  IL.CODES = MB.buildings.WALKIN; // (js/buildings.js: the same list draws a shop's back door)
  // (meshkit.js is already loaded by the app for the close level)
  function load() {
    if (MB.interiors && MB.interiors.three) return Promise.resolve(true);
    if (!loading) {
      loading = SRC.reduce((p, n) => p.then(() => new Promise((res, rej) => {
        const s = document.createElement('script');
        s.src = 'js/' + n + '.js?v=427';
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
  // a building's front door in map space: the lowest tall opening facing its front (null: none drawn)
  const doorCache = new WeakMap();
  function frontDoor(b) {
    const r = b.resolved;
    if (doorCache.has(r)) return doorCache.get(r);
    const wins = MB.view3d.buildingWins(b.id) || [], fd = r.frontDir || [0, -1];
    const zLow = Math.min(...wins.map((w) => w.z - w.h / 2));
    const w = wins.filter((q) => q.h >= 2 && q.z - q.h / 2 < zLow + 0.3 && q.nx * fd[0] + q.ny * fd[1] > 0.9).sort((p, q) => q.h - p.h || q.w - p.w)[0];
    const d = w ? [w.x, w.y] : null;
    if (wins.length) doorCache.set(r, d);
    return d;
  }
  // how near (x, y) is to building b, for choosing which room to build: its front door's distance
  // (the shop whose door you walk up to, in a row of them), else its walls' and a little more
  function nearness(b, x, y) {
    const d = frontDoor(b), e = edgeDist(b.resolved.footprint, x, y);
    return d ? Math.min(Math.hypot(d[0] - x, d[1] - y), e + 3) : e + 3;
  }
  const insideFp = (fp, x, y) => { let c = false; for (let i = 0, j = fp.length - 1; i < fp.length; j = i++) if ((fp[i][1] > y) !== (fp[j][1] > y) && x < ((fp[j][0] - fp[i][0]) * (y - fp[i][1])) / (fp[j][1] - fp[i][1]) + fp[i][0]) c = !c; return c; };
  function candidate(x, y, r) {
    const V3 = MB.view3d, codes = IL.CODES;
    let best = null, bs = Infinity;
    for (const b of MB.doc.list('buildings')) {
      const fp = b.resolved && b.resolved.footprint;
      if (!fp || fp.length < 3) continue;
      if (edgeDist(fp, x, y) > r) continue;
      const uses = (V3.roomUses(b.id) || []).map(Math.floor);
      if (!uses.some((k) => codes.includes(k))) continue;
      const sc = nearness(b, x, y);
      if (sc < bs) { bs = sc; best = b; }
    }
    return best;
  }

  // ---- the lights -------------------------------------------------------------------------------
  // (indoors the furniture's reflected room lights it this much less as fill)
  const INDOOR_ENV = 0.85;
  // The room's lamps, every one, lit in the catalog's and the shell's shaders (js/furnish.js
  // F.setRoomLights: shared uniforms, loaded here once the room stands in the city, out at teardown).
  // (No three.js lights: the six-light pool this replaced was kept in the scene at zero, and adding
  // it with the first room changed the scene's light count, so every material in the city was
  // compiled again: a stall of ten seconds and more the first time you walked near a shop.)
  function lightRoom(plan, fr, grp) {
    const THREE = MB.view3d.walkHost().THREE;
    grp.updateMatrixWorld(true);
    MB.furnish.setRoomLights(THREE, grp.userData.roomLights || [], grp.matrixWorld, grp.userData.roomLevel);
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
      worker = new Worker('js/furnish-worker.js?v=427');
      worker.onmessage = (e) => {
        const d = e.data, key = d.plan != null ? 'p:' + d.plan : d.build != null ? 'b:' + d.build : d.id;
        if (d.build == null && d.plan == null && !d.error) MB.furnishMaterials.prime(d.id, d);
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
    // a back door to the outside: where the room reaches the building's back wall, that wall cut and
    // carved at the door (you see out through it, and walk out); where the building runs on past the
    // room's 18 m, or the ground behind is too far down for steps, the door stays locked
    at.carves = [at.carve];
    at.exits = [];
    for (const d of plan.doors) {
      if (d.wall !== 'back' || d.kind !== 'back') continue;
      if (!backOut(at, plan.room.D, d, host)) { d.locked = true; continue; }
      d.out = true;
      at.exits.push(I.toMap(at.frame, d.x, at.backY + 0.3, 0));
      // (a back window of the facade where the door is cut: hidden, plain wall round the door)
      for (const w of wins) {
        if (w.nx * at.frame.n[0] + w.ny * at.frame.n[1] < 0.9) continue;
        const u = (w.x - at.frame.o[0]) * at.frame.u[0] + (w.y - at.frame.o[1]) * at.frame.u[1];
        if (Math.abs(u - d.x) < d.w / 2 + w.w / 2 + 0.1 && w.z - w.h / 2 < at.frame.z + 2.3 && w.z + w.h / 2 > at.frame.z && !at.wins.includes(w)) at.wins.push(w);
      }
      const fr = at.frame, c = I.toMap(fr, d.x, at.backY, 0), m = I.toMap(fr, d.x, (plan.room.D + at.backY) / 2, 0), top = 2.14; // (inside the door's frame, 2.1-2.16)
      at.cuts.splice(1, 0, { cx: c[0], cy: c[1], ux: fr.u[0], uy: fr.u[1], hu: d.w / 2 + 0.02, hd: 0.45, z0: fr.z - 0.05, z1: fr.z + top }); // (after the front door's: before the windows, which may run past the shader's 16)
      at.carves.push({ cx: m[0], cy: m[1], ux: fr.u[0], uy: fr.u[1], hu: d.w / 2 - 0.03, hd: (at.backY - plan.room.D) / 2 + 0.6, z0: fr.z - 0.6, z1: fr.z + top });
    }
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
    backSteps(plan, at, grp, host.THREE);
    lightRoom(plan, at.frame, grp);
    T.push(performance.now());
    const room = { id: b.id, b, at, plan, grp, open: plan.doors.map(() => false), hold: plan.doors.map(() => null) };
    V3.setCuts(at.cuts);
    V3.hideWins([...at.wins, ...shellWins]);
    T.push(performance.now());
    solids(room);
    T.push(performance.now());
    IL.timing = T.slice(1).map((t, i) => Math.round(t - T[i]));
    return room;
  }
  // A back door to the outside: the sill across the wall's thickness, and steps down to the ground
  // when the floor stands above it (a riser of at most 0.18 m, treads 0.3 m deep). Drawn in the
  // room's group (room x, height, -room y); their tops kept for the walker (at.stepTops, room frame).
  function backSteps(plan, at, grp, THREE) {
    at.stepTops = [];
    const I = MB.interiors, fr = at.frame;
    const mat = backSteps.mat || (backSteps.mat = new THREE.MeshStandardMaterial({ color: 0x8a8784, roughness: 0.9 })); // (shared: teardown frees geometry only)
    const box = (x0, x1, y0, y1, z0, z1) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0), mat);
      m.position.set((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2);
      m.userData.interior = true;
      grp.add(m);
    };
    for (const d of plan.doors) {
      if (!d.out) continue;
      const a = d.x - d.w / 2 - 0.05, b = d.x + d.w / 2 + 0.05, y0 = plan.room.D - 0.01, y1 = at.backY + 0.04;
      box(a, b, y0, y1, -0.08, 0.004);
      at.stepTops.push([a, y0, b, y1, 0]);
      // (the ground as drawn, where the walker stands: view3d's ground mesh)
      const host = MB.view3d.walkHost(), q = I.toMap(fr, d.x, at.backY + 0.6, 0), g = host && host.meshGroundAt ? host.meshGroundAt(q[0], q[1]) : fr.z;
      const rise = fr.z - g;
      if (!(rise > 0.12) || rise > 1.5) continue; // (a floor over 1.5 m up: no back steps, the door stays a door onto the drop)
      const m = Math.max(2, Math.ceil(rise / 0.18));
      for (let k = 1; k < m; k++) {
        const top = -(rise * k) / m, ya = y1 + (k - 1) * 0.3;
        box(a, b, ya, ya + 0.3, -rise - 0.15, top);
        at.stepTops.push([a, ya, b, ya + 0.3, top]);
      }
    }
  }
  // the walker's collision: the room's own, the city's wall carved at the front door (and a back door
  // to the outside, with its sill and steps)
  function solids(room) {
    const I = MB.interiors, fr = room.at.frame, t0 = I.solids(room.plan, room.open, { leaves: true });
    const st = [];
    for (const [x0, y0, x1, y1, z] of room.at.stepTops || []) st.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z);
    const t = st.length ? [...t0, ...st] : t0, out = new Float32Array(t.length);
    for (let i = 0; i < t.length; i += 3) {
      const p = I.toMap(fr, t[i], t[i + 1], t[i + 2]);
      out[i] = p[0]; out[i + 1] = p[1]; out[i + 2] = p[2];
    }
    MB.walk.setRoom(out, room.at.carves || [room.at.carve]);
  }
  // a back door that opens to the outside: the room reaches the building's back wall (not a building
  // that runs on past the room's 18 m) and the ground behind is within 1.5 m of the floor (steps down)
  function backOut(at, D, d, host) {
    if (at.backY == null || at.backY - D > 0.45) return false;
    const q = MB.interiors.toMap(at.frame, d.x, at.backY + 0.6, 0), g = host && host.meshGroundAt ? host.meshGroundAt(q[0], q[1]) : at.frame.z;
    return !(at.frame.z - g > 1.5);
  }

  // ---- the back doors seen from outside --------------------------------------------------------------
  // Each room building within SHELL m shows its back door on its back wall before its room is built:
  // the room planned once in the worker (the same plan as the room's own: the same door), the door's
  // frame, its shut steel leaf, its sill and steps on the wall's outside (a back window where the door
  // stands hidden, as the room does). Hidden while that building's room stands (its own door drawn).
  const SHELL = 60, shells = new Map();
  let shellWins = [], shellBusy = false;
  const hideAll = () => MB.view3d.hideWins(cur ? [...cur.at.wins, ...shellWins] : shellWins);
  function dropShell(s) {
    if (!s.grp) return;
    s.grp.parent && s.grp.parent.remove(s.grp);
    s.grp.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  }
  function shellsClear() {
    if (!shells.size) return;
    for (const s of shells.values()) dropShell(s);
    shells.clear();
    if (shellWins.length) { shellWins = []; if (MB.view3d && MB.view3d.hideWins) hideAll(); }
  }
  async function makeShell(b, host) {
    const V3 = MB.view3d, I = MB.interiors, B = MB.buildings, THREE = host.THREE;
    const wins = V3.buildingWins(b.id);
    if (!wins || !wins.length) return null; // (its facade not drawn yet: tried again)
    const s = { r: b.resolved, wins: [] };
    const type = B.type(b.buildingType) || {}, fh = b.resolved.floorHeight || type.floorHeight || 3.6;
    const at = I.fromBuilding(b, wins, fh);
    if (!at) return s;
    const json = JSON.stringify(at.room), got = await ask('p:' + json, { plan: json });
    if (!got || !got.doors) return s;
    const outs = got.doors.filter((d) => backOut(at, got.D, d, host)).map((d) => Object.assign({ out: true }, d));
    if (!outs.length) return s;
    const fr = at.frame, grp = new THREE.Group(), y = at.backY;
    grp.position.set(fr.o[0], fr.z, -fr.o[1]);
    grp.rotation.y = Math.atan2(fr.u[1], fr.u[0]);
    grp.name = 'backdoor:' + b.id;
    const M = makeShell.mats || (makeShell.mats = { leaf: new THREE.MeshStandardMaterial({ color: 0x8a9094, roughness: 0.55, metalness: 0 }), frame: new THREE.MeshStandardMaterial({ color: 0x5a5e62, roughness: 0.6, metalness: 0 }) });
    const box = (m, x0, x1, y0, y1, z0, z1) => { const o = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, z1 - z0, y1 - y0), m); o.position.set((x0 + x1) / 2, (z0 + z1) / 2, -(y0 + y1) / 2); grp.add(o); };
    for (const d of outs) {
      const a = d.x - d.w / 2, c = d.x + d.w / 2;
      box(M.leaf, a, c, y - 0.02, y + 0.065, 0.004, 2.1); // (out past the foundation's band, 5 cm proud of the wall: the door cuts through it)
      box(M.frame, a - 0.06, a, y - 0.02, y + 0.085, 0, 2.16);
      box(M.frame, c, c + 0.06, y - 0.02, y + 0.085, 0, 2.16);
      box(M.frame, a - 0.06, c + 0.06, y - 0.02, y + 0.085, 2.1, 2.16);
      const hx = d.x + (d.x < at.room.W / 2 ? 1 : -1) * (d.w / 2 - 0.1);
      box(M.frame, hx - 0.07, hx + 0.07, y + 0.065, y + 0.11, 1.0, 1.04);
      // (a back window where the door stands: hidden, as the room hides it)
      for (const w of wins) {
        if (w.nx * fr.n[0] + w.ny * fr.n[1] < 0.9) continue;
        const u = (w.x - fr.o[0]) * fr.u[0] + (w.y - fr.o[1]) * fr.u[1];
        if (Math.abs(u - d.x) < d.w / 2 + w.w / 2 + 0.1 && w.z - w.h / 2 < fr.z + 2.3 && w.z + w.h / 2 > fr.z) s.wins.push(w);
      }
    }
    backSteps({ doors: outs, room: { D: got.D } }, Object.assign({}, at), grp, THREE);
    grp.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
    host.scene.add(grp);
    s.grp = grp;
    s.doors = outs.map((d) => I.toMap(fr, d.x, y, 1));
    return s;
  }
  async function shellTick(me) {
    if (shellBusy || noWorker) return;
    const V3 = MB.view3d, host = V3.walkHost();
    if (!host || !host.scene) return;
    let changed = false;
    // (the far ones dropped, a rebuilt or removed building's again)
    for (const [id, s] of shells) {
      const b = MB.doc.get('buildings', id);
      if (b && b.resolved === s.r && edgeDist(b.resolved.footprint, me.x, me.y) <= SHELL + 20) continue;
      dropShell(s); shells.delete(id); changed = true;
    }
    // the nearest room building not done yet, one a tick
    let next = null, nd = SHELL;
    for (const b of MB.doc.list('buildings')) {
      const fp = b.resolved && b.resolved.footprint;
      if (shells.has(b.id) || !fp || fp.length < 3) continue;
      const e = edgeDist(fp, me.x, me.y);
      if (e >= nd) continue;
      const uses = (V3.roomUses(b.id) || []).map(Math.floor);
      if (!uses.some((k) => IL.CODES.includes(k))) continue;
      next = b; nd = e;
    }
    if (next) {
      shellBusy = true;
      try {
        if ((await load()) && startWorker()) {
          const s = await makeShell(next, host);
          if (MB.walk.state !== 'walking') { if (s) dropShell(s); return; }
          if (s) { shells.set(next.id, s); changed = true; }
        }
      } catch (e) { console.warn('back door', e); shells.set(next.id, { r: next.resolved, wins: [] }); }
      finally { shellBusy = false; }
    }
    shellVis();
    if (changed) { shellWins = [].concat(...[...shells.values()].map((s) => s.wins || [])); hideAll(); }
  }
  function shellVis() { for (const [id, s] of shells) if (s.grp) s.grp.visible = !(cur && cur.id === id); }
  IL.shells = () => [...shells].filter(([, s]) => s.grp).map(([id, s]) => ({ id, doors: s.doors, visible: s.grp.visible }));

  function teardown() {
    if (!cur) return;
    const V3 = MB.view3d;
    cur.grp.parent && cur.grp.parent.remove(cur.grp);
    // (geometry only: the catalog's materials are cached and shared between rooms)
    cur.grp.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    V3.setCuts([]);
    V3.hideWins(shellWins);
    MB.furnish.setRoomLights(MB.view3d.walkHost().THREE, null);
    V3.walkHost().setIndoor(0);
    MB.furnish.envDiffuse.value = 1;
    MB.walk.setRoom(null, []);
    cur = null;
    shellVis();
  }
  IL.current = () => (cur ? { id: cur.id, recipe: cur.plan.room.recipe, venue: cur.plan.room.venue || null, label: (MB.interiors.venue(cur.plan.room) || {}).label || null, room: cur.plan.room, pieces: cur.plan.pieces.length, doors: cur.grp.userData.doors.map((d) => +d.t.toFixed(2)), open: cur.open.slice() } : null);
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
    room.plan.doors.forEach((d, i) => { if (d.fixed || d.locked) return; const p = doorAt(room, d), dd = Math.hypot(p[0] - x, p[1] - y); if (dd < bd) { bd = dd; best = i; } });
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
  // the room's name: its kind's label (a sports bar, a takeout counter), else its trade's
  const RECIPE_NAME = { diner: 'Diner', cafe: 'Cafe', konbini: 'Convenience store', bank: 'Bank', bar: 'Bar', cleaners: 'Dry cleaners', izakaya: 'Izakaya', restaurant: 'Restaurant' };
  IL.nameOf = (room) => (MB.interiors.venue(room) || {}).label || RECIPE_NAME[room.recipe] || room.recipe;
  IL.prompt = () => {
    if (!cur || MB.walk.state !== 'walking') return '';
    const me = MB.walk.where(), i = nearestDoor(cur, me.x, me.y);
    // (no door at hand: the place's name for a moment as you step in)
    if (i < 0) return cur.named && performance.now() - cur.named < 3000 ? IL.nameOf(cur.plan.room) : '';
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
      if (cur.indoor > 0.5 && !cur.named) cur.named = performance.now();
      else if (cur.indoor < 0.1 && cur.named && performance.now() - cur.named > 3000) cur.named = 0;
      (cur.host || (cur.host = MB.view3d.walkHost())).setIndoor(cur.indoor);
      MB.furnish.envDiffuse.value = 1 - INDOOR_ENV * cur.indoor;
    }
    raf = requestAnimationFrame(animate);
  }

  // ---- the watch ---------------------------------------------------------------------------------
  async function check() {
    if (busy) return;
    const W = MB.walk;
    if (!IL.enabled || !W || W.state !== 'walking' || !MB.view3d || !MB.view3d.ready) { if (cur) teardown(); shellsClear(); return; }
    const me = W.where();
    shellTick(me);
    if (cur) {
      // still near it, and it is still the same building (not rebuilt, not removed)
      const b = MB.doc.get('buildings', cur.id), fp = b && b.resolved && b.resolved.footprint;
      const sameB = b && b.resolved === cur.b.resolved;
      const d = fp ? edgeDist(fp, me.x, me.y) : Infinity;
      // (another building's room takes over when its front door is clearly nearer than this one's,
      // never while you stand inside this one)
      const inside = fp && insideFp(fp, me.x, me.y);
      const other = sameB && !inside ? candidate(me.x, me.y, NEAR) : null;
      if (d < LEAVE && other && other.id !== cur.id && nearness(other, me.x, me.y) > Math.min(nearness(b, me.x, me.y), ...(cur.at.exits || []).map((e) => Math.hypot(e[0] - me.x, e[1] - me.y))) - 1.5) { hideAll(); return; }
      if (sameB && d < LEAVE && (!other || other.id === cur.id)) { hideAll(); return; }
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
      shellVis();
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
