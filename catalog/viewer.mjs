// The 3D window of the catalog (furniture.html?embed=1): one piece of furniture, or one place built as the
// game builds it, seen from above with its ceiling off. The page calls window.catalogView.
export function start({ THREE, F, scene, renderer, camera, floor, hemi, sun, view, setSun, buildRoom, defs }) {
  document.getElementById('side').remove();
  const MB = window.MB, R = MB.venueRules, resolved = {}, def = (id) => (resolved[id] = resolved[id] || R.resolve(defs[id], defs));
  let yaw = -0.6, pitch = 0.35, dist = 3, now = null; const target = new THREE.Vector3();
  const place = () => { camera.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * dist, target.y + Math.sin(pitch) * dist, target.z + Math.cos(yaw) * Math.cos(pitch) * dist); camera.lookAt(target); };
  const drop = () => { if (!now) return; scene.remove(now); now.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); now = null; };
  let asked = false;
  const draw = () => { asked = false; const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); place(); renderer.render(scene, camera); };
  const redraw = () => { if (!asked) { asked = true; requestAnimationFrame(draw); } };
  new ResizeObserver(redraw).observe(view);
  const el = renderer.domElement; let drag = null; el.style.cursor = 'grab';
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, pan: e.shiftKey || e.button > 0 }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (drag.pan) { const k = dist * 0.0013, c = Math.cos(yaw), s = Math.sin(yaw); target.x += (-dx * c - dy * s) * k; target.z += (dx * s - dy * c) * k; } else { yaw -= dx * 0.008; pitch = Math.max(-0.2, Math.min(1.5, pitch + dy * 0.006)); }
    redraw();
  });
  el.addEventListener('pointerup', () => (drag = null)); el.addEventListener('pointercancel', () => (drag = null));
  el.addEventListener('wheel', (e) => { dist = Math.max(0.2, Math.min(90, dist * Math.exp(e.deltaY * 0.001))); redraw(); e.preventDefault(); }, { passive: false });

  const specOf = ({ family, styles, fix, seed }) => { const st = styles && styles.length ? styles[(seed - 1) % styles.length] : null; return F.roll(family, seed, Object.assign({}, st ? (F.families[family].styles || {})[st] : {}, fix || {})); };
  const slots = (s) => Object.fromEntries(Object.keys(F.families[s.family].slots).map((k) => [k, s[k]]));
  const piece = (o) => {
    drop(); const s = specOf(o), m = (now = F.three(THREE, s, 0, renderer)); scene.add(m);
    scene.background = new THREE.Color(0x3a3e45); floor.visible = !o.plain; hemi.intensity = 0.9; sun.intensity = 2.4; scene.environmentIntensity = 0.35; F.envDiffuse.value = 1; setSun(48);
    const box = new THREE.Box3().setFromObject(m), size = box.getSize(new THREE.Vector3()), r = Math.max(size.x, size.y, size.z), hung = box.min.y > 1;
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, far: 12 + r * 3 }); sun.shadow.camera.updateProjectionMatrix(); if (r > 3) sun.position.multiplyScalar(r / 2);
    box.getCenter(target); camera.fov = 35; dist = size.length() * 1.75; if (!o.keep) { yaw = -0.6; pitch = hung ? -0.12 : 0.32; } draw();
    return { size: [size.x, size.z, size.y].map((v) => +v.toFixed(2)), slots: slots(s), wrong: F.problems(s) };
  };
  // the first seeds that come out different from each other: [{seed, slots}]
  const variations = (o, most = 24, tries = 160) => { const seen = new Set(), out = []; for (let seed = 1; seed <= tries && out.length < most; seed++) { const v = slots(specOf(Object.assign({}, o, { seed }))), k = Object.values(v).join('|'); if (!seen.has(k)) { seen.add(k); out.push({ seed, slots: v }); } } return out; };

  // a place at a size (0 its smallest .. 1 its largest), as tools/venue.mjs tests it
  const sizeOf = (d, region, at) => R.sizeOf(d, region).map((v, i, l) => l[0] * 1.02 + (l[1] * 0.98 - l[0] * 1.02) * at)[0];
  const planOf = ({ id, look, seed, at }) => {
    const d = def(id), region = /^(jp|okinawa|onsen)/.test(look) ? 'jp' : 'us', most = d.inner ? [32, 24] : [20, 18], m2 = sizeOf(d, region, at), tall = d.areas.some((a) => ['gym floor', 'auditorium seating'].includes(a.type));
    let W, D, H = tall ? 7 : region === 'jp' ? 2.9 : 3.3, front = {};
    if (d.works && d.works !== true) { D = +Math.min(24, Math.max(7, Math.sqrt(m2 / 1.35))).toFixed(2); W = +(m2 / D).toFixed(2); H = 4.6; const f = R.worksFront(d, W, seed % 2 ? 'hi' : 'lo'); front = { door: f.door, windows: [...f.windows.map((w) => Object.assign({ sill: 0.95, head: 2.25 }, w)), ...f.overhead.map((w) => Object.assign({ sill: 0, head: Math.min(4.05, H - 0.12) }, w))] }; }
    else { const long = [1.1, 0.8, 1.45][seed % 3]; D = +Math.min(most[1], Math.max(region === 'jp' ? 3.4 : 5.2, Math.sqrt(m2 * long))).toFixed(2); W = +Math.min(most[0], m2 / D).toFixed(2); }
    const dx = +(W * [0.3, 0.68, 0.5][seed % 3]).toFixed(2), w = 1, wins = [[0.3, dx - w / 2 - 0.2], [dx + w / 2 + 0.2, W - 0.3]].filter(([a, b]) => b - a > 0.6).map(([a, b]) => ({ wall: 'front', a, b, sill: 0.6, head: 2.5 }));
    const space = Object.assign({ W, D, region, door: { x: dx, w }, windows: /^under/.test(d.moods || '') || d.inner ? [] : wins, backAt: d.inner ? null : +(W * 0.7).toFixed(2) }, front);
    return MB.venueFurnish.build(d, space, { seed, look, H });
  };
  const showPlan = (plan, rect, keep) => {
    drop(); const g = (now = new THREE.Group()), open = Object.assign({}, plan, { areas: plan.areas.map((a) => Object.assign({}, a, { finish: Object.assign({}, a.finish, { ceiling: undefined }) })) }), room = buildRoom(open);
    const c = room.getObjectByName('ceiling'); if (c) c.visible = false; g.add(room); scene.add(g); const { W, D } = plan.room, [x0, y0, x1, y1] = rect || [0, 0, W, D];
    floor.visible = false; scene.background = new THREE.Color(0xc4d6e6); hemi.intensity = 1.1; sun.intensity = 0.6; scene.environmentIntensity = 0.35; F.envDiffuse.value = 1; setSun(60);
    if (rect) { const pts = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => new THREE.Vector3(x, 0.03, -y)); const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffb020, depthTest: false, transparent: true })); l.renderOrder = 9; g.add(l); }
    target.set((x0 + x1) / 2, 0.3, -(y0 + y1) / 2); camera.fov = 45; if (!keep) { yaw = 0; pitch = 1.05; } dist = Math.max(x1 - x0, y1 - y0, 3) * (rect ? 1.9 : 1.45); draw();
  };
  const told = (plan, seed) => ({ seed, W: plan.room.W, D: plan.room.D, areas: plan.areas.map((a) => ({ type: a.kind, layout: a.layout || '', m2: +((a.rect[2] - a.rect[0]) * (a.rect[3] - a.rect[1])).toFixed(1) })), pieces: plan.pieces.length, seats: plan.seats || 0, wrong: MB.interiors.problems(plan) });
  const venue = (o) => { const plan = planOf(o); showPlan(plan, null, o.keep); return told(plan, o.seed); };
  // an area where it really is: the first of these places, sizes and seeds that has it (and lays it out this way)
  const area = async ({ type, layout, places, look, seed, keep }) => {
    const t0 = performance.now(); let some = null;
    for (let i = 0; i < 60 && performance.now() - t0 < 9000; i++) {
      const id = places[(seed - 1 + i) % places.length], d = def(id), us = !!(d.size || {}).us, l = us ? (/^(jp|okinawa|onsen)/.test(look) ? 'urban' : look) : /^(jp|okinawa|onsen)/.test(look) ? look : 'jp-urban';
      let plan; try { plan = planOf({ id, look: l, seed: seed * 7 + i, at: [0.5, 0.85, 0.25][i % 3] }); } catch (e) { console.warn(id, e.message); continue; }
      const a = plan.areas.find((q) => q.kind === type && (!layout || q.layout === layout)); if (a) { showPlan(plan, a.rect, keep); return Object.assign(told(plan, seed), { place: id, layout: a.layout || '', found: true, size: [+(a.rect[2] - a.rect[0]).toFixed(1), +(a.rect[3] - a.rect[1]).toFixed(1)] }); }
      some = some || plan.areas.some((q) => q.kind === type); if (i % 3 === 2) await new Promise((ok) => setTimeout(ok));
    }
    return { found: false, some: !!some };
  };
  const snap = (o, w = 240, h = 180) => {
    const keep = renderer.getPixelRatio(); renderer.setPixelRatio(1); piece(Object.assign({ plain: true }, o)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); place(); renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/webp', 0.82); renderer.setPixelRatio(keep); return url;
  };
  window.catalogView = { piece, variations, venue, area, snap, clear: () => { drop(); redraw(); } };
  window.dispatchEvent(new Event('catalog-ready'));
}
