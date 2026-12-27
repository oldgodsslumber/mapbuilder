// The inside of a design in 3D, beside its plan (js/designer-inside.js): every place standing where it was put, its
// ceiling off and its walls cut down so you look in from above. Each place is built from the layout the workers made
// (js/inside-plan.js), a few pieces a frame, and kept until its plan changes.
(function () {
  const MB = window.MB, V = (MB.inside3d = {});
  let on = null;
  // V.show(host): the view, in host; V.set(zones): [{ id, key, json, frame, rect }], json null: only its floor
  V.show = async (host) => {
    if (on && on.host === host) return on; if (on) on.close();
    const me = (on = { host, dead: false, have: new Map(), todo: [], need: true, yaw: 0.12, pitch: 0.95, zoom: 1, mid: [0, 0, 0], radius: 20, cut: 2.1, zones: [] });
    const [THREE, C] = await Promise.all([import(new URL('js/vendor/three.module.min.js', document.baseURI).href), MB.interiorsLive.load()]); if (me.dead || !C) return null;
    me.THREE = THREE; const F = MB.furnish, rn = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); rn.domElement.className = 'dz-canvas3d'; host.append(rn.domElement); me.canvas = rn.domElement;
    rn.localClippingEnabled = true; const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), me.cut); rn.clippingPlanes = [plane];
    const sc = new THREE.Scene(); rn.setClearColor(0x20252c); rn.autoClear = false; const hemi = new THREE.HemisphereLight(0xffffff, 0xb9ab98, 1.5), sun = new THREE.DirectionalLight(0xfff2dd, 1.2); sun.position.set(-0.4, 1, 0.5); sc.add(hemi, sun);
    const cm = new THREE.PerspectiveCamera(36, 1, 0.3, 600); let drag = null; const el = rn.domElement;
    el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey }; el.setPointerCapture(e.pointerId); }); el.addEventListener('contextmenu', (e) => e.preventDefault());
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(k, () => (drag = null));
    el.addEventListener('pointermove', (e) => {
      if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; me.need = true;
      if (!drag.pan) { me.yaw -= dx * 0.008; me.pitch = Math.max(0.15, Math.min(1.5, me.pitch + dy * 0.006)); return; }
      const k = (me.radius * 2.6 * me.zoom) / el.clientHeight * 0.7, c = Math.cos(me.yaw), s = Math.sin(me.yaw); me.mid[0] -= (dx * c + dy * s) * k; me.mid[2] -= (-dx * s + dy * c) * k;
    });
    el.addEventListener('wheel', (e) => { e.preventDefault(); me.zoom = Math.max(0.1, Math.min(2.5, me.zoom * (e.deltaY > 0 ? 1.12 : 0.89))); me.need = true; }, { passive: false });
    const bare = new THREE.MeshLambertMaterial({ color: 0xcfc8ba }), hallM = new THREE.MeshLambertMaterial({ color: 0xe9dcc0 });
    const free = (h) => { sc.remove(h.grp); h.grp.traverse((o) => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); if (h.set) for (const m of [...h.set.mats.values(), ...h.set.shell.values()]) if (m && m.dispose) m.dispose(); };
    const slab = (z) => { const r = z.rect, m = new THREE.Mesh(new THREE.BoxGeometry(r[2] - r[0], 0.04, r[3] - r[1]), z.hall ? hallM : bare); m.position.set((r[0] + r[2]) / 2, -0.03, -(r[1] + r[3]) / 2); const g = new THREE.Group(); g.add(m); return g; };
    // stairs and elevators: one floor's worth of each (js/furnish-shafts.js), z.shaft its spec's asking
    const stair = (z) => {
      const m = F.three(THREE, F.shaftSpec(z.shaft), 0, rn), g = new THREE.Group(), r = z.rect; g.add(m);
      g.position.set((r[0] + r[2]) / 2, 0, -(r[1] + r[3]) / 2); g.rotation.y = (z.turn * Math.PI) / 180; return g;
    };
    const build = function* (z) {
      const plan = MB.roomFlat.plan(JSON.parse(z.json)); if (!plan) return null;
      for (const a of plan.areas || []) if (a.finish && a.finish.ceiling != null) a.finish = Object.assign({}, a.finish, { ceiling: null });
      if (z.cuts && z.cuts.length) plan.cuts = z.cuts.map(z.frame.toBox);
      const set = F.roomSet(THREE); set.env.value = 1; const grp = yield* MB.interiors.threeSteps(THREE, plan, { renderer: rn, lod: 1, lights: false, set });
      grp.traverse((o) => { if (/^ceil/.test(o.name)) o.visible = false; });
      const [x, y] = z.frame.back(0, 0); grp.position.set(x, 0, -y); grp.rotation.y = (z.frame.turn * Math.PI) / 180; grp.updateMatrixWorld(true);
      F.setRoomLights(THREE, grp.userData.roomLights || [], grp.matrixWorld, grp.userData.roomLevel, set); return { grp, set };
    };
    // o: { levels: [{ floor, up, cut }] the floors drawn, up: how far over or under the one looked at, cut: where they
    // are cut down }
    me.set = (zones, frame, o) => {
      me.zones = zones; me.levels = o.levels; me.apart = !!o.apart; const keep = new Set(zones.map((z) => z.id));
      for (const [id, h] of me.have) if (!keep.has(id)) { free(h); me.have.delete(id); }
      me.todo = zones.filter((z) => { const h = me.have.get(z.id), want = z.json || z.shaft ? z.key + '|' + z.rect.join() + '|' + (z.cuts || []).join() : 'slab|' + z.rect.join(); if (h && h.want === want) return false; z.want = want; return true; });
      if (me.job && !me.todo.some((z) => z.id === me.job.z.id && z.want === me.job.z.want) ) me.job = null; if (me.job) me.todo = me.todo.filter((z) => z.id !== me.job.z.id);
      if (frame && !me.framed) { me.framed = true; me.mid = [(frame[0] + frame[2]) / 2, 0.5, -(frame[1] + frame[3]) / 2]; me.radius = Math.max(6, Math.hypot(frame[2] - frame[0], frame[3] - frame[1]) / 2); } me.need = true;
    };
    me.busy = () => me.todo.length + (me.job ? 1 : 0);
    const put = (z, h) => { const was = me.have.get(z.id); if (was) free(was); h.want = z.want; h.floor = z.floor; me.have.set(z.id, h); sc.add(h.grp); me.need = true; };
    (function loop() {
      if (me.dead) return; requestAnimationFrame(loop); if (!host.isConnected) return;
      const t0 = performance.now();
      while (performance.now() - t0 < 12 && (me.job || me.todo.length)) {
        if (!me.job) { const z = me.todo.shift(); if (!z.json) { put(z, { grp: z.shaft ? stair(z) : slab(z) }); continue; } me.job = { z, it: build(z) }; }
        let r; try { r = me.job.it.next(); } catch (e) { console.warn(e); r = { done: true, value: null }; }
        if (r.done) { const z = me.job.z; me.job = null; put(z, r.value || { grp: slab(z) }); }
      }
      const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight), p = Math.min(2, window.devicePixelRatio || 1); if (me.w !== w || me.h !== h) { me.w = w; me.h = h; rn.setPixelRatio(p); rn.setSize(w, h, true); cm.aspect = w / h; cm.updateProjectionMatrix(); me.need = true; }
      if (!me.need || !me.levels) return; me.need = false;
      const ups = me.levels.map((l) => l.up), lo = Math.min(...ups), hi = Math.max(...ups), mid = me.levels.length > 2 || me.apart ? (lo + hi) / 2 : 0;
      const d = (me.radius + (me.apart ? (hi - lo) * 0.45 : 0)) * (cm.aspect < 1.6 ? 3.6 / Math.max(0.5, cm.aspect) : 1.75) * me.zoom, m = me.mid; cm.position.set(m[0] + Math.sin(me.yaw) * Math.cos(me.pitch) * d, m[1] + mid + Math.sin(me.pitch) * d, m[2] + Math.cos(me.yaw) * Math.cos(me.pitch) * d); cm.lookAt(m[0], m[1] + mid, m[2]);
      // (a floor at a time, each cut at its own height: the camera is lowered instead of the floor raised, so its lights stay with it)
      const y = cm.position.y; rn.clear(); for (const l of me.levels) { cm.position.y = y - l.up; plane.constant = l.cut; for (const [, q] of me.have) q.grp.visible = q.floor === l.floor; rn.render(sc, cm); } cm.position.y = y;
    })();
    me.close = () => { me.dead = true; for (const h of me.have.values()) free(h); rn.dispose(); rn.domElement.remove(); if (on === me) on = null; };
    return me;
  };
  V.close = () => { if (on) { if (on.close) on.close(); else { on.dead = true; on = null; } } };
  V.view = () => on;
})();
