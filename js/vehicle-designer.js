// Vehicle Designer: build your own vehicles, saved as reusable designs in world.vehicleDesigns
// (data and drawing in vehicle-designs.js). The window shows the vehicle drawn flat from the side,
// the top or the front beside a live 3D view. Pick a body (a copy of a built-in car's
// measurements) and reshape it with the sliders and nose/tail styles on the right; then add free
// parts on top (boxes, wedges, cylinders, domes, wheels) and drag them into place: drag a part to
// move it, drag the white handles to resize it, mirror it so one side builds both.
// A design is placed with the Objects tool, and goes into the export like the built-in cars.
(function () {
  const MB = window.MB;
  const U = MB.util, D = MB.doc, VD = MB.vehicleDesigns, T = MB.tools, ui = MB.ui;
  const h = U.h;
  const PATH = VD.PATH;
  const Vz = (MB.vehicleDesigner = {});
  const r2 = U.r2, clone = U.clone;
  const r3 = (v) => Math.round(v * 1000) / 1000;

  // sel: 'body', a part id, or null. draft: an unsaved copy while dragging or sliding.
  const state = { id: null, root: null, modal: null, canvas: null, host3d: null, preview: null, view: 'side', sel: 'body', draft: null, slideBase: null, drag: null, cam: null, picking: false, hover: null, open: { Proportions: true, Front: true, Rear: true } };

  // The three flat views. u runs left to right on screen, v bottom to top: [axis, sign] in the
  // vehicle frame (0 = x across, 1 = y up, 2 = z forward). far: bigger = further from the viewer.
  const VIEWS = {
    side: { name: 'Side', tip: 'From the driver’s side, the front to the left', u: [2, -1], v: [1, 1], far: (p) => -p[0], eye: [1, 0.5, 0.2] },
    top: { name: 'Top', tip: 'From above, the front to the left, the driver’s side at the bottom', u: [2, -1], v: [0, -1], far: (p) => -p[1], eye: [0.3, 1, 0.2] },
    front: { name: 'Front', tip: 'From the front, the driver’s side on the right', u: [0, 1], v: [1, 1], far: (p) => -p[2], eye: [0.25, 0.5, 1] },
  };
  const V = () => VIEWS[state.view];
  const proj = (p, v) => [p[v.u[0]] * v.u[1], p[v.v[0]] * v.v[1]];

  const cur = () => (state.id ? VD.get(state.id) : null);
  const shown = () => state.draft || cur();
  const partById = (vd, id) => (vd && vd.parts ? vd.parts.find((p) => p.id === id) : null);
  const selPart = () => partById(shown(), state.sel);
  const kindName = (k) => (VD.KINDS.find((x) => x[0] === k) || [k, k])[1];
  const roleName = (r) => (VD.ROLES.find((x) => x[0] === r) || [r, r])[1];
  const FT = () => MB.vehicleFits;
  const partName = (p) => p.name || (p.kind === 'fit' ? (FT().get(p.fit) || { name: p.fit }).name + ' · ' + FT().styleName(p.fit, p.style) : kindName(p.kind) + ' · ' + roleName(p.role));

  // ---- edits -----------------------------------------------------------------------------------
  function upd(patch, label) {
    if (!cur()) return;
    D.transact(label || 'Edit vehicle', () => D.update(PATH, state.id, patch));
    render();
  }
  const setParts = (parts, label) => upd({ parts }, label);
  function changePart(id, patch, label) {
    const vd = cur();
    setParts(vd.parts.map((p) => (p.id === id ? Object.assign(clone(p), patch) : p)), label || 'Edit part');
  }
  function addPart(kind) {
    const vd = cur();
    if (!vd) return;
    const p = VD.newPart(vd, kind);
    state.sel = p.id;
    setParts([...(vd.parts || []), p], 'Add ' + kindName(kind).toLowerCase());
  }
  function addFit(fitId) {
    const vd = cur();
    if (!vd || !FT().get(fitId)) return;
    const p = VD.newFit(vd, fitId);
    state.sel = p.id;
    setParts([...(vd.parts || []), p], 'Add ' + FT().get(fitId).name.toLowerCase());
  }
  function duplicatePart(id) {
    const vd = cur(), p = partById(vd, id);
    if (!p) return;
    const q = Object.assign(clone(p), { id: VD.newPartId(vd) });
    q.pos = [q.pos[0], q.pos[1], r3(q.pos[2] - 0.3)];
    state.sel = q.id;
    setParts([...vd.parts, q], 'Duplicate part');
  }
  function removePart(id) {
    const vd = cur();
    if (!partById(vd, id)) return;
    state.sel = vd.body ? 'body' : null;
    setParts(vd.parts.filter((p) => p.id !== id), 'Delete part');
  }
  function newDesign(typeId) {
    const vd = VD.fresh(typeId || null);
    D.transact('New vehicle', () => D.add(PATH, vd));
    state.id = vd.id;
    state.sel = vd.body ? 'body' : null;
    state.picking = false;
    fit();
    render();
  }
  function duplicateDesign(vd) {
    const c = Object.assign(clone(vd), { id: D.uid('vd', PATH), name: vd.name + ' copy' });
    D.transact('Duplicate vehicle', () => D.add(PATH, c));
    state.id = c.id;
    render();
  }
  const usage = (id) => D.list(MB.objects.PATH).filter((o) => o.asset === VD.PREFIX + id);
  async function removeDesign(vd) {
    const used = usage(vd.id);
    if (used.length) {
      const ok = await ui.confirm('Delete vehicle', `"${vd.name}" is placed ${used.length} time${used.length > 1 ? 's' : ''} on the map. Deleting it removes those too.`, [{ label: 'Cancel', value: null }, { label: 'Delete', value: true, class: 'danger' }]);
      if (!ok) return;
    }
    D.transact('Delete vehicle', () => {
      for (const o of used) D.remove(MB.objects.PATH, o.id);
      D.remove(PATH, vd.id);
    });
    state.id = (VD.list()[0] || {}).id || null;
    state.sel = 'body';
    render();
  }
  function setBody(body, label) {
    upd({ body }, label);
    fitIfOff();
  }
  function place(vd) {
    T.opts.objectAsset = VD.PREFIX + vd.id;
    T.saveOpts();
    state.modal.close();
    T.set('objects');
    ui.toast(`Click the map to place "${vd.name}". [ and ] turn it.`);
  }

  // ---- the flat drawing ---------------------------------------------------------------------------
  let CW = 600, CH = 480;
  const toC = (u, v) => [CW / 2 + (u - state.cam.u) * state.cam.s, CH / 2 - (v - state.cam.v) * state.cam.s];
  const toW = (x, y) => [state.cam.u + (x - CW / 2) / state.cam.s, state.cam.v - (y - CH / 2) / state.cam.s];
  // the design's 3D box, flattened into this view
  function boxUV(b, v) {
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const x of [b.x0, b.x1]) for (const y of [b.y0, b.y1]) for (const z of [b.z0, b.z1]) {
      const [u, w] = proj([x, y, z], v);
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, w); v1 = Math.max(v1, w);
    }
    return { u0, u1, v0, v1 };
  }
  function designBox(vd) {
    const m = VD.measure(vd);
    return { x0: -m.wid / 2, x1: m.wid / 2, y0: 0, y1: m.hgt, z0: m.z0, z1: m.z1 };
  }
  function fit() {
    const vd = shown();
    if (!vd || !state.canvas) return;
    const r = boxUV(designBox(vd), V());
    const du = Math.max(1, r.u1 - r.u0), dv = Math.max(1, r.v1 - r.v0);
    state.cam = { u: (r.u0 + r.u1) / 2, v: (r.v0 + r.v1) / 2, s: Math.min(CW / (du * 1.3), CH / (dv * 1.45)) };
  }
  // refit only when the vehicle has grown out of the window
  function fitIfOff() {
    const vd = shown();
    if (!vd || !state.cam) return fit();
    const r = boxUV(designBox(vd), V()), a = toC(r.u0, r.v1), b = toC(r.u1, r.v0);
    if (a[0] < 0 || a[1] < 0 || b[0] > CW || b[1] > CH) fit();
  }
  function sizeCanvas() {
    const cv = state.canvas;
    if (!cv || !cv.isConnected) return null;
    const w = Math.max(240, cv.clientWidth || 600), hh = Math.max(200, cv.clientHeight || 480);
    const dpr = window.devicePixelRatio || 1;
    const changed = w !== CW || hh !== CH;
    CW = w; CH = hh;
    if (cv.width !== Math.round(CW * dpr) || cv.height !== Math.round(CH * dpr)) {
      cv.width = Math.round(CW * dpr);
      cv.height = Math.round(CH * dpr);
    }
    if (!state.cam || (changed && !state.drag)) fit();
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }
  const hexRgb = (s) => { const n = parseInt(String(s).replace('#', '').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  function roleRgb(vd, role) {
    if (role === 'paint') return hexRgb(vd.paint || VD.DEFAULT_PAINT);
    if (role === 'paint2') return hexRgb(vd.paint2 || VD.ROLE_HEX.paint2);
    if (role === 'paintDark') return hexRgb(vd.paint || VD.DEFAULT_PAINT).map((c) => c * 0.5);
    return hexRgb(VD.ROLE_HEX[role] || vd.paint || VD.DEFAULT_PAINT);
  }
  // every triangle flattened, shaded and sorted back to front; kept until the design or view changes
  let triCache = { key: null, list: null };
  function flatTris(vd) {
    const key = state.view + '|' + vd.paint + '|' + vd.paint2 + '|' + JSON.stringify(vd.body) + '|' + JSON.stringify(vd.parts);
    if (triCache.key === key) return triCache.list;
    const v = V(), e = v.eye, el = Math.hypot(e[0], e[1], e[2]), L = [e[0] / el, e[1] / el, e[2] / el], list = [];
    VD.eachTri(vd, (a, b, c, role, pid) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      const lit = 0.5 + 0.55 * Math.abs((nx * L[0] + ny * L[1] + nz * L[2]) / nl);
      const k = roleRgb(vd, role), col = 'rgb(' + Math.min(255, k[0] * lit) + ',' + Math.min(255, k[1] * lit) + ',' + Math.min(255, k[2] * lit) + ')';
      list.push({ a: proj(a, v), b: proj(b, v), c: proj(c, v), far: (v.far(a) + v.far(b) + v.far(c)) / 3, col, pid, glass: role === 'glass' });
    });
    list.sort((p, q) => q.far - p.far);
    triCache = { key, list };
    return list;
  }
  // a part's outline in this view; flip: its mirrored copy
  function partRect(part, flip) {
    const b = VD.partBounds(part, { single: true, body: shown().body });
    return boxUV(flip ? { x0: -b.x1, x1: -b.x0, y0: b.y0, y1: b.y1, z0: b.z0, z1: b.z1 } : b, V());
  }
  const rectC = (r) => { const a = toC(r.u0, r.v1), b = toC(r.u1, r.v0); return { x0: a[0], y0: a[1], x1: b[0], y1: b[1] }; };
  // the four resize handles sit just outside the outline, so even a thin part (a roof rack seen
  // side on) can still be grabbed in the middle and moved
  const OUT = 8;
  function handlesOf(part) {
    const r = rectC(partRect(part, false)), mx = (r.x0 + r.x1) / 2, my = (r.y0 + r.y1) / 2;
    return [{ e: 'u0', x: r.x0 - OUT, y: my }, { e: 'u1', x: r.x1 + OUT, y: my }, { e: 'v1', x: mx, y: r.y0 - OUT }, { e: 'v0', x: mx, y: r.y1 + OUT }];
  }
  function drawCanvas() {
    const ctx = sizeCanvas();
    if (!ctx) return;
    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, CW, CH);
    const vd = shown();
    if (!vd || state.picking) return;
    const v = V();
    // grid every half metre, stronger every metre
    const [wu0, wv1] = toW(0, 0), [wu1, wv0] = toW(CW, CH);
    for (const [step, colr] of [[0.5, 'rgba(255,255,255,0.035)'], [1, 'rgba(255,255,255,0.08)']]) {
      ctx.strokeStyle = colr;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let u = Math.ceil(wu0 / step) * step; u <= wu1; u += step) { const x = toC(u, 0)[0]; ctx.moveTo(x, 0); ctx.lineTo(x, CH); }
      for (let w = Math.ceil(wv0 / step) * step; w <= wv1; w += step) { const y = toC(0, w)[1]; ctx.moveTo(0, y); ctx.lineTo(CW, y); }
      ctx.stroke();
    }
    // the ground (side and front) and the middle line parts mirror across (top and front)
    if (state.view !== 'top') {
      const gy = toC(0, 0)[1];
      ctx.fillStyle = 'rgba(111,143,90,0.16)';
      ctx.fillRect(0, gy, CW, CH - gy);
      ctx.strokeStyle = 'rgba(160,190,130,0.55)';
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(CW, gy); ctx.stroke();
    }
    if (state.view !== 'side') {
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = 'rgba(76,194,255,0.35)';
      ctx.beginPath();
      if (state.view === 'top') { const y = toC(0, 0)[1]; ctx.moveTo(0, y); ctx.lineTo(CW, y); } else { const x = toC(0, 0)[0]; ctx.moveTo(x, 0); ctx.lineTo(x, CH); }
      ctx.stroke();
      ctx.restore();
    }
    // the vehicle
    const sel = state.sel;
    for (const t of flatTris(vd)) {
      const a = toC(t.a[0], t.a[1]), b = toC(t.b[0], t.b[1]), c = toC(t.c[0], t.c[1]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.closePath();
      ctx.globalAlpha = t.glass ? 0.8 : 1;
      ctx.fillStyle = t.col;
      ctx.fill();
      ctx.strokeStyle = t.col;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // the hovered part, then the chosen one with its handles
    const hp = state.hover && !state.drag ? partById(vd, state.hover.id) : null;
    if (hp && hp.id !== sel) {
      const r = rectC(partRect(hp, state.hover.flip));
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 1;
      ctx.strokeRect(r.x0 - 2, r.y0 - 2, r.x1 - r.x0 + 4, r.y1 - r.y0 + 4);
    }
    const sp = partById(vd, sel);
    if (sp) {
      const r = rectC(partRect(sp, false));
      ctx.strokeStyle = '#4cc2ff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(r.x0 - 2, r.y0 - 2, r.x1 - r.x0 + 4, r.y1 - r.y0 + 4);
      if (sp.mirror && state.view !== 'side') {
        const m = rectC(partRect(sp, true));
        ctx.save(); ctx.setLineDash([4, 4]);
        ctx.strokeRect(m.x0 - 2, m.y0 - 2, m.x1 - m.x0 + 4, m.y1 - m.y0 + 4);
        ctx.restore();
      }
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1b6fa0';
      for (const hd of handlesOf(sp)) { ctx.beginPath(); ctx.rect(hd.x - 4.5, hd.y - 4.5, 9, 9); ctx.fill(); ctx.stroke(); }
    }
    // the overall size, top left
    const m = VD.measure(vd);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(v.name + ' · ' + m.len.toFixed(2) + ' m long × ' + m.wid.toFixed(2) + ' wide × ' + m.hgt.toFixed(2) + ' high', 10, 9);
  }

  // ---- pointer: pick, move, resize, pan, zoom -----------------------------------------------------
  // the smallest part under the pointer (so a lamp on the body wins over the body block)
  function hitPart(x, y) {
    const vd = shown();
    let best = null;
    for (const p of vd.parts || []) {
      if (p.hidden) continue;
      for (const flip of p.mirror ? [false, true] : [false]) {
        const r = rectC(partRect(p, flip));
        if (x < r.x0 - 3 || x > r.x1 + 3 || y < r.y0 - 3 || y > r.y1 + 3) continue;
        const area = (r.x1 - r.x0) * (r.y1 - r.y0);
        if (!best || area < best.area) best = { id: p.id, flip, area };
      }
    }
    return best;
  }
  function hitHandle(x, y) {
    const sp = selPart();
    if (!sp) return null;
    return handlesOf(sp).find((hd) => Math.abs(hd.x - x) < 6 && Math.abs(hd.y - y) < 6) || null;
  }
  const snapTo = (v, fine) => r3(Math.round(v / (fine ? 0.005 : 0.02)) * (fine ? 0.005 : 0.02));
  // which of a part's own axes (and which size slot) lies along a vehicle axis, allowing for its turn
  function localAxis(part, axis) {
    const r = (part.rot || [0, 0, 0]).map((d) => (d * Math.PI) / 180);
    const turn = (v) => {
      let x = v[0], y = v[1], z = v[2], t;
      t = y * Math.cos(r[0]) - z * Math.sin(r[0]); z = y * Math.sin(r[0]) + z * Math.cos(r[0]); y = t;
      t = x * Math.cos(r[1]) + z * Math.sin(r[1]); z = -x * Math.sin(r[1]) + z * Math.cos(r[1]); x = t;
      t = x * Math.cos(r[2]) - y * Math.sin(r[2]); y = x * Math.sin(r[2]) + y * Math.cos(r[2]); x = t;
      return [x, y, z];
    };
    let best = 0, bv = -1;
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((e, i) => { const c = Math.abs(turn(e)[axis]); if (c > bv) (bv = c), (best = i); });
    if (part.kind === 'wheel') return best === 0 ? [1] : [0]; // [radius, width]: across = width
    return [best];
  }
  function bindCanvas(cv) {
    const at = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * CW, ((e.clientY - r.top) / r.height) * CH]; };
    cv.addEventListener('mousedown', (e) => {
      const vd = cur();
      if (!vd || state.picking) return;
      const [x, y] = at(e);
      if (e.button === 1 || e.button === 2) {
        e.preventDefault();
        state.drag = { pan: true, x, y, cam: Object.assign({}, state.cam) };
        return;
      }
      if (e.button !== 0) return;
      const v = V(), w = toW(x, y);
      const hd = hitHandle(x, y);
      if (hd) {
        const p = selPart(), axis = hd.e[0] === 'u' ? v.u[0] : v.v[0], sign = hd.e[0] === 'u' ? v.u[1] : v.v[1];
        const b = VD.partBounds(p, { single: true, body: shown().body }), lo = [b.x0, b.y0, b.z0][axis], hi = [b.x1, b.y1, b.z1][axis];
        const hiEdge = (hd.e[1] === '1') === sign > 0, along = hd.e[0] === 'u' ? w[0] * v.u[1] : w[1] * v.v[1];
        state.draft = clone(vd);
        // grab: how far the pointer sits off the edge (the handle is outside it), kept while dragging
        state.drag = { resize: true, id: p.id, axis, sign, hiEdge, lo, hi, grab: along - (hiEdge ? hi : lo), part0: clone(p) };
        return;
      }
      const hit = hitPart(x, y);
      if (hit) {
        state.sel = hit.id;
        state.draft = clone(vd);
        state.drag = { move: true, id: hit.id, flip: hit.flip, from: w, pos0: partById(vd, hit.id).pos.slice(), moved: false, sx: x, sy: y };
        render();
        return;
      }
      if (state.sel !== (vd.body ? 'body' : null)) {
        state.sel = vd.body ? 'body' : null;
        render();
      }
    });
    const onMove = (e) => {
      if (!cv.isConnected) return;
      const [x, y] = at(e), g = state.drag;
      if (!g) {
        if (e.target !== cv || !cur() || state.picking) return;
        const hv = hitPart(x, y);
        if (JSON.stringify(hv && [hv.id, hv.flip]) !== JSON.stringify(state.hover && [state.hover.id, state.hover.flip])) ((state.hover = hv), drawCanvas());
        cv.style.cursor = hitHandle(x, y) ? 'nwse-resize' : hv ? 'move' : 'default';
        return;
      }
      if (g.pan) {
        state.cam = Object.assign({}, g.cam, { u: g.cam.u - (x - g.x) / g.cam.s, v: g.cam.v + (y - g.y) / g.cam.s });
        return drawCanvas();
      }
      const v = V(), w = toW(x, y), p = partById(state.draft, g.id);
      if (!p) return;
      if (g.move) {
        if (!g.moved && Math.hypot(x - g.sx, y - g.sy) < 3) return;
        g.moved = true;
        const pos = g.pos0.slice();
        for (const [ax, sgn, d] of [[v.u[0], v.u[1], w[0] - g.from[0]], [v.v[0], v.v[1], w[1] - g.from[1]]]) {
          const flipX = g.flip && ax === 0 ? -1 : 1;
          pos[ax] = snapTo(g.pos0[ax] + d * sgn * flipX, e.shiftKey);
        }
        p.pos = pos;
      } else if (g.resize) {
        // the dragged edge follows the pointer; the opposite edge stays where it was
        const e2 = (g.axis === v.u[0] ? w[0] * v.u[1] : w[1] * v.v[1]) - g.grab;
        const edge = snapTo(e2, e.shiftKey), ext = Math.max(0.02, g.hiEdge ? edge - g.lo : g.hi - edge);
        const k = ext / Math.max(1e-6, g.hi - g.lo), q = clone(g.part0);
        for (const slot of localAxis(q, g.axis)) {
          if (q.size[slot] == null) q.size[slot] = q.size[0];
          q.size[slot] = r3(Math.max(0.005, q.size[slot] * k));
        }
        const b = VD.partBounds(q, { single: true, body: shown().body }), nlo = [b.x0, b.y0, b.z0][g.axis], nhi = [b.x1, b.y1, b.z1][g.axis];
        q.pos[g.axis] = r3(q.pos[g.axis] + (g.hiEdge ? g.lo - nlo : g.hi - nhi));
        p.size = q.size;
        p.pos = q.pos;
      }
      drawCanvas();
      schedulePreview();
    };
    const onUp = () => {
      const g = state.drag;
      if (!g) return;
      state.drag = null;
      if (g.pan) return;
      const draft = state.draft;
      state.draft = null;
      if (!draft || (g.move && !g.moved)) return render();
      const p = partById(draft, g.id);
      if (p) changePart(g.id, { pos: p.pos, size: p.size }, g.resize ? 'Resize part' : 'Move part');
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('mouseleave', () => { if (state.hover) ((state.hover = null), drawCanvas()); });
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      const [x, y] = at(e), before = toW(x, y);
      state.cam.s = U.clamp(state.cam.s * (e.deltaY > 0 ? 0.88 : 1.14), 8, 2000);
      const after = toW(x, y);
      state.cam.u += before[0] - after[0];
      state.cam.v += before[1] - after[1];
      drawCanvas();
    }, { passive: false });
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }
  function onKey(e) {
    if (!state.root || !state.root.isConnected) return;
    if (!ui.isTopModal(state.root)) return; // a dialog over the designer has the keys
    if (/^(INPUT|SELECT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) return;
    if (ui.undoKeys(e, afterHistory)) return;
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    const p = selPart();
    if (!p) return;
    if (mod && k === 'd') { e.preventDefault(); return duplicatePart(p.id); }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return removePart(p.id); }
    if (k === 'm' && !mod) return changePart(p.id, { mirror: !p.mirror }, p.mirror ? 'Unmirror part' : 'Mirror part');
    const step = e.shiftKey ? 0.05 : 0.01, v = V();
    const nudge = { ArrowLeft: [v.u, -1], ArrowRight: [v.u, 1], ArrowUp: [v.v, 1], ArrowDown: [v.v, -1] }[e.key];
    if (!nudge) return;
    e.preventDefault();
    const [[ax, sgn], dir] = nudge, pos = p.pos.slice();
    pos[ax] = r3(pos[ax] + step * dir * sgn);
    changePart(p.id, { pos }, 'Nudge part');
  }
  function afterHistory() {
    if (!cur()) state.id = (VD.list()[0] || {}).id || null;
    if (state.sel !== 'body' && !selPart()) state.sel = cur() && cur().body ? 'body' : null;
    render();
  }

  // ---- live 3D view -------------------------------------------------------------------------------
  // Drags and slider moves ask for the 3D view through here: at most one rebuild per frame.
  let previewFrame = 0;
  function schedulePreview() {
    if (previewFrame) return;
    previewFrame = requestAnimationFrame(() => {
      previewFrame = 0;
      if (state.root && state.root.isConnected) refreshPreview();
    });
  }
  // rebuilt only when the vehicle shown changed (choosing a part or a view re-renders, not this)
  let previewKey = null, previewOn = null;
  function refreshPreview() {
    if (previewFrame) (cancelAnimationFrame(previewFrame), (previewFrame = 0));
    if (!state.preview) return;
    const vd = shown(), show = vd && !state.picking ? vd : null;
    const key = show ? JSON.stringify(show) : '';
    if (previewOn === state.preview && previewKey === key) return;
    previewOn = state.preview;
    previewKey = key;
    state.preview.set(show, vd ? { paint: vd.paint, paint2: vd.paint2 } : null);
  }

  // ---- the panel on the right ---------------------------------------------------------------------
  function colourBox(val, set) {
    const box = h('input', { type: 'color', value: val });
    box.addEventListener('change', () => set(box.value));
    return box;
  }
  // a slider and a number box for one body control; sliding redraws live, letting go saves
  function controlRow(vd, c) {
    const b = vd.body;
    if (c.when && !c.when(b)) return null;
    const commit = (val) => setBody(VD.editBody(cur().body, c.key, val), 'Body: ' + c.label.toLowerCase());
    let ctl;
    if (c.kind === 'bool') ctl = h('input', { type: 'checkbox', checked: !!c.get(b), onchange: (e) => commit(e.target.checked) });
    else if (c.kind === 'pick') ctl = ui.select(c.get(b), c.opts, commit);
    else {
      const [mn, mx, st] = c.range(b), val = c.get(b) != null ? c.get(b) : mn;
      const box = h('input', { type: 'number', class: 'vd-num', min: mn, max: mx, step: st, value: r2(val) });
      const range = h('input', { type: 'range', min: mn, max: mx, step: st, value: val });
      range.addEventListener('input', () => {
        if (!state.slideBase) state.slideBase = clone(cur().body);
        state.draft = Object.assign(clone(cur()), { body: VD.editBody(state.slideBase, c.key, +range.value) });
        box.value = r2(+range.value);
        drawCanvas();
        schedulePreview();
      });
      range.addEventListener('change', () => {
        const draft = state.draft;
        state.draft = state.slideBase = null;
        if (draft) setBody(draft.body, 'Body: ' + c.label.toLowerCase());
      });
      box.addEventListener('change', () => box.value !== '' && commit(+box.value));
      ctl = h('span', { class: 'vd-slide' }, range, box);
    }
    return h('label', { class: 'vd-row', title: c.note || '' }, h('span', null, c.label), ctl);
  }
  function bodyPanel(vd) {
    const out = [];
    out.push(h('div', { class: 'vd-sec' }, 'Colours'),
      h('div', { class: 'vd-row' }, h('span', null, 'Paint'), colourBox(vd.paint || VD.DEFAULT_PAINT, (v) => upd({ paint: v }, 'Paint'))),
      h('div', { class: 'vd-row' }, h('span', null, 'Second paint'), colourBox(vd.paint2 || VD.ROLE_HEX.paint2, (v) => upd({ paint2: v }, 'Second paint'))));
    const types = MB.vehicles.TYPES.map((t) => [t.id, t.name]);
    if (vd.body) {
      const b = vd.body;
      out.push(h('div', { class: 'vd-sec' }, 'Body'),
        h('div', { class: 'vd-row' }, h('span', null, 'Start again from'), ui.select('', [['', (MB.vehicles.get(b.from) || { name: 'a built-in…' }).name], ...types], async (v) => {
          if (!v) return;
          const ok = await ui.confirm('Start the body again', 'Replace this body’s measurements with the ' + MB.vehicles.get(v).name.toLowerCase() + '’s? Your free parts stay.', [{ label: 'Cancel', value: null }, { label: 'Replace', value: true, class: 'primary' }]);
          if (ok) setBody(VD.bodyFromType(v), 'Body from ' + v);
          else render();
        })),
        h('div', { class: 'vd-styles' }, h('span', { class: 'dim' }, 'Nose'), VD.FRONT_STYLES.map(([id, name]) => ui.chip(name, false, 'Set the bonnet length and windscreen lean to a ' + name.toLowerCase() + ' shape', () => setBody(VD.applyStyle(cur().body, VD.FRONT_STYLES, id), 'Nose: ' + name.toLowerCase())))),
        h('div', { class: 'vd-styles' }, h('span', { class: 'dim' }, 'Tail'), VD.REAR_STYLES.map(([id, name]) => ui.chip(name, false, 'Set the boot and back window to a ' + name.toLowerCase() + ' shape', () => upd(VD.applyStyleToDesign(cur(), VD.REAR_STYLES, id), 'Tail: ' + name.toLowerCase())))));
      for (const g of VD.BODY_CONTROLS) {
        const det = h('details', { class: 'vd-group', open: !!state.open[g.group] }, h('summary', null, g.group), g.items.map((c) => controlRow(vd, c)));
        det.addEventListener('toggle', () => (state.open[g.group] = det.open));
        out.push(det);
      }
      out.push(h('div', null, h('button', { class: 'btn small', title: 'Take the body away and build only from free parts', onclick: () => upd({ body: null }, 'Remove body') }, 'Remove the body')));
    } else {
      out.push(h('div', { class: 'vd-sec' }, 'Body'), ui.note('No body: this vehicle is built only from free parts. Add a body to start from a built-in car’s shape and reshape it with sliders.'),
        h('div', { class: 'vd-styles' }, MB.vehicles.TYPES.map((t) => ui.chip(t.name, false, 'Add the ' + t.name.toLowerCase() + '’s body', () => setBody(VD.bodyFromType(t.id), 'Add body')))));
    }
    out.push(partsList(vd));
    return out;
  }
  function partsList(vd) {
    const parts = vd.parts || [];
    return h('div', null,
      h('div', { class: 'vd-sec' }, 'Parts (' + parts.length + ')'),
      parts.length ? parts.map((p) => h('div', { class: 'vd-part' + (p.id === state.sel ? ' on' : '') + (p.hidden ? ' off' : ''), onclick: () => ((state.sel = p.id), render()) },
        ui.swatch('rgb(' + roleRgb(vd, p.role).join(',') + ')'),
        h('span', { class: 'grow' }, partName(p)),
        p.mirror ? h('span', { class: 'dim', title: 'Mirrored: one each side' }, '⇋') : null,
        h('button', { class: 'vd-eye', title: p.hidden ? 'Show' : 'Hide', onclick: (e) => (e.stopPropagation(), changePart(p.id, { hidden: p.hidden ? undefined : true }, p.hidden ? 'Show part' : 'Hide part')) }, p.hidden ? '○' : '●')))
        : ui.note(vd.body ? 'None yet. “+ Fitted part” above the drawing adds roof racks, bull bars, spoilers, side steps and more, sized to this body; the shape buttons add free boxes, wedges and the like.' : 'None yet. Use the shape buttons above the drawing to add boxes, wedges, cylinders, domes and wheels.'));
  }
  function partPanel(vd, p) {
    const set = (patch, label) => changePart(p.id, patch, label);
    // labels: [tag, tooltip] per box
    const vec = (label, arr, labels, fn, step) => h('div', { class: 'vd-row' }, h('span', null, label), h('span', { class: 'vd-vec' },
      arr.map((val, i) => h('label', { title: labels[i][1] }, h('i', null, labels[i][0]), h('input', { type: 'number', step: step || 0.01, value: r3(val), onchange: (e) => e.target.value !== '' && fn(i, +e.target.value) })))));
    const XYZ = (a, b, c) => [['x', a], ['y', b], ['z', c]];
    // sizes shown whole (a box's width, not its half width); stored as half sizes or radii
    const s = p.size;
    let sizeRow;
    if (p.kind === 'wheel') sizeRow = vec('Size (m)', [s[0] * 2, s[1]], [['D', 'Diameter'], ['W', 'Tyre width']], (i, v) => { const q = s.slice(); q[i] = i === 0 ? Math.max(0.02, v / 2) : Math.max(0.02, v); set({ size: q }, 'Resize part'); });
    else if (p.kind === 'cyl') sizeRow = vec('Size (m)', [s[0] * 2, s[1] * 2, (s[2] != null ? s[2] : s[0]) * 2], [['W', 'Width (x)'], ['L', 'Length (y, before turning)'], ['D', 'Depth (z)']], (i, v) => { const q = [s[0], s[1], s[2] != null ? s[2] : s[0]]; q[i] = Math.max(0.005, v / 2); set({ size: q }, 'Resize part'); });
    else if (p.kind === 'dome') sizeRow = vec('Size (m)', [s[0] * 2, s[1], s[2] * 2], [['W', 'Width'], ['H', 'Height'], ['L', 'Length']], (i, v) => { const q = s.slice(); q[i] = Math.max(0.005, i === 1 ? v : v / 2); set({ size: q }, 'Resize part'); });
    else sizeRow = vec('Size (m)', [s[0] * 2, s[1] * 2, s[2] * 2], [['W', 'Width'], ['H', 'Height'], ['L', 'Length']], (i, v) => { const q = s.slice(); q[i] = Math.max(0.005, v / 2); set({ size: q }, 'Resize part'); });
    const back = h('div', { class: 'vd-back' }, h('button', { class: 'btn small', onclick: () => ((state.sel = vd.body ? 'body' : null), render()) }, vd.body ? '← Body' : '← Vehicle'), h('b', null, partName(p)));
    const actions = h('div', { class: 'vd-actions' },
      h('button', { class: 'btn small', onclick: () => duplicatePart(p.id) }, 'Duplicate'),
      h('button', { class: 'btn small', onclick: () => set({ hidden: p.hidden ? undefined : true }, 'Hide part') }, p.hidden ? 'Show' : 'Hide'),
      h('button', { class: 'btn small danger', onclick: () => removePart(p.id) }, 'Delete'));
    if (p.kind === 'fit') {
      const f = FT().get(p.fit) || { name: p.fit, styles: [[p.style, p.style]] }, k = p.size || [1, 1, 1];
      return [
        back,
        h('div', { class: 'vd-row' }, h('span', null, 'Name'), ui.text(p.name || '', (v) => set({ name: v || undefined }, 'Rename part'), { placeholder: f.name })),
        f.styles.length > 1 ? h('div', { class: 'vd-styles' }, h('span', { class: 'dim' }, 'Style'), f.styles.map(([id, name]) => ui.chip(name, (p.style || f.styles[0][0]) === id, '', () => set({ style: id }, f.name + ': ' + name.toLowerCase())))) : null,
        h('div', { class: 'vd-row' }, h('span', null, 'Colour'), ui.select(p.role, VD.ROLES, (v) => set({ role: v }, 'Part colour'))),
        h('label', { class: 'vd-row' }, h('span', null, f.pair ? 'One each side' : 'Mirror to the other side'), h('input', { type: 'checkbox', checked: !!p.mirror, onchange: (e) => set({ mirror: e.target.checked }, e.target.checked ? 'Mirror part' : 'Unmirror part') })),
        vec('Offset (m)', p.pos, XYZ('Across from where it fits: + is the driver’s side', 'Up from where it fits', 'Forward from where it fits'), (i, v) => { const q = p.pos.slice(); q[i] = v; set({ pos: q }, 'Move part'); }),
        vec('Scale (×)', k, [['W', 'Width'], ['H', 'Height'], ['L', 'Length']], (i, v) => { const q = k.slice(); q[i] = Math.max(0.1, Math.min(5, v)); set({ size: q }, 'Resize part'); }, 0.05),
        vec('Turn (°)', p.rot || [0, 0, 0], XYZ('Tilt', 'Turn', 'Roll'), (i, v) => { const q = (p.rot || [0, 0, 0]).slice(); q[i] = v; set({ rot: q }, 'Turn part'); }, 1),
        h('div', { class: 'vd-actions' }, h('button', { class: 'btn small', title: 'Back to where it fits, at its fitted size', onclick: () => set({ pos: [0, 0, 0], size: [1, 1, 1], rot: [0, 0, 0] }, 'Refit part') }, 'Refit to the body')),
        actions,
        ui.note('A fitted part measures the body and fits itself to it: reshape the body and it follows. Drag it in the drawing to nudge it from where it fits, or drag a handle to scale it. ' + (f.tip ? f.tip + '.' : '')),
      ];
    }
    return [
      back,
      h('div', { class: 'vd-row' }, h('span', null, 'Name'), ui.text(p.name || '', (v) => set({ name: v || undefined }, 'Rename part'), { placeholder: kindName(p.kind) })),
      h('div', { class: 'vd-row' }, h('span', null, 'Shape'), ui.select(p.kind, VD.KINDS, (v) => {
        const q = VD.newPart(vd, v);
        set({ kind: v, size: q.size, role: v === 'wheel' ? 'tyre' : p.role === 'tyre' ? 'trim' : p.role }, 'Change shape');
      })),
      p.kind === 'wheel' ? null : h('div', { class: 'vd-row' }, h('span', null, 'Colour'), ui.select(p.role, VD.ROLES, (v) => set({ role: v }, 'Part colour'))),
      h('label', { class: 'vd-row' }, h('span', null, 'Mirror to the other side'), h('input', { type: 'checkbox', checked: !!p.mirror, onchange: (e) => set({ mirror: e.target.checked }, e.target.checked ? 'Mirror part' : 'Unmirror part') })),
      vec('Position (m)', p.pos, XYZ('Across: + is the driver’s side', 'Up from the ground', 'Forward: + is the front'), (i, v) => { const q = p.pos.slice(); q[i] = v; set({ pos: q }, 'Move part'); }),
      sizeRow,
      vec('Turn (°)', p.rot || [0, 0, 0], XYZ('Tilt: about the across axis', 'Turn: about the up axis', 'Roll: about the forward axis'), (i, v) => { const q = (p.rot || [0, 0, 0]).slice(); q[i] = v; set({ rot: q }, 'Turn part'); }, 1),
      actions,
      ui.note('Drag the part in the drawing to move it; drag a white handle to resize it (Shift for 5 mm steps). Arrow keys nudge it 1 cm (Shift 5 cm), M mirrors it, Ctrl+D duplicates, Delete removes. A mirrored part is built on the driver’s side and copied across.'),
    ];
  }
  function picker() {
    return h('div', { class: 'dz-work' },
      h('div', { class: 'vd-sec' }, 'Start a vehicle from a body'),
      ui.note('Each body is a copy of a built-in vehicle’s measurements. Reshape it with the sliders (length, overhangs, roof height, bonnet, boot…) and the nose and tail styles, then add free parts on top.'),
      h('div', { class: 'vd-pick' }, MB.vehicles.TYPES.map((t) => h('button', { class: 'vd-card', onclick: () => newDesign(t.id) }, h('b', null, t.name), h('span', { class: 'dim' }, t.len.toFixed(1) + ' × ' + t.wid.toFixed(1) + ' × ' + t.hgt.toFixed(1) + ' m'))),
        h('button', { class: 'vd-card', onclick: () => newDesign(null) }, h('b', null, 'Blank'), h('span', { class: 'dim' }, 'Free parts only'))),
      VD.list().length ? h('div', null, h('button', { class: 'btn', onclick: () => ((state.picking = false), render()) }, 'Cancel')) : null);
  }
  function render() {
    if (!state.root || !state.root.isConnected) return;
    const items = VD.list();
    let vd = items.find((i) => i.id === state.id) || items[0] || null;
    state.id = vd ? vd.id : null;
    if (!vd) state.picking = true;
    if (vd && state.sel !== 'body' && state.sel !== null && !partById(vd, state.sel)) state.sel = vd.body ? 'body' : null;
    if (vd && state.sel === 'body' && !vd.body) state.sel = null;
    const top = (state.root.querySelector('.dz-settings') || {}).scrollTop || 0;
    const p = vd && selPart();
    const tab = (id) => ui.chip(VIEWS[id].name, state.view === id, VIEWS[id].tip, () => { state.view = id; state.hover = null; fit(); render(); });
    const work = state.picking ? picker() : h('div', { class: 'dz-work' },
      h('div', { class: 'lib-head' },
        ui.text(vd.name, (v) => v && upd({ name: v }, 'Rename vehicle'), { class: 'lib-name', spellcheck: false }),
        h('button', { class: 'btn small', onclick: () => duplicateDesign(vd) }, 'Duplicate'),
        h('button', { class: 'btn small danger', onclick: () => removeDesign(vd) }, 'Delete')),
      h('div', { class: 'dz-tools' },
        tab('side'), tab('top'), tab('front'),
        ui.chip('Fit', false, 'Fit the vehicle in the drawing', () => (fit(), drawCanvas())),
        h('span', { class: 'dz-gap' }),
        vd.body ? ui.select('', [['', '+ Fitted part…'], ...FT().LIST.map((f) => [f.id, f.name])], (v) => v && addFit(v), { title: 'Add a part that fits itself to the body and follows it when you reshape it' }) : null,
        h('span', { class: 'dim' }, 'Shape:'),
        VD.KINDS.map(([k, name]) => ui.chip('+ ' + name, false, 'Add a free ' + name.toLowerCase() + ' on top of the body', () => addPart(k))),
        p ? [h('span', { class: 'dz-gap' }), ui.chip('Mirror', !!p.mirror, 'One each side (M)', () => changePart(p.id, { mirror: !p.mirror }, 'Mirror part')), ui.chip('Duplicate', false, 'Ctrl+D', () => duplicatePart(p.id)), ui.chip('Delete', false, 'Delete', () => removePart(p.id))] : null),
      h('div', { class: 'dz-split' },
        h('div', { class: 'dz-pane' }, state.canvas,
          h('div', { class: 'note' }, 'Click a part to choose it, drag to move, drag the white handles to resize · empty space goes back to the body · wheel zooms, right-drag pans · front, side and top all edit the same vehicle.')),
        h('div', { class: 'dz-pane' }, state.host3d)));
    state.root.replaceChildren(h('div', { class: 'lib-main' },
      h('div', { class: 'lib-list' },
        items.map((i) => h('button', { class: 'lib-item' + (vd && i.id === vd.id && !state.picking ? ' on' : ''), onclick: () => { state.id = i.id; state.picking = false; state.sel = i.body ? 'body' : null; fit(); render(); } }, i.name)),
        h('button', { class: 'btn small', onclick: () => ((state.picking = true), render()) }, '+ New vehicle')),
      work,
      vd && !state.picking ? h('div', { class: 'dz-settings' }, p ? partPanel(vd, p) : bodyPanel(vd)) : null));
    const st = state.root.querySelector('.dz-settings');
    if (st) st.scrollTop = top;
    const placeBtn = document.getElementById('vd-place');
    if (placeBtn) placeBtn.disabled = !vd || state.picking;
    drawCanvas();
    refreshPreview();
  }

  Vz.open = function (id) {
    if (state.root && state.root.isConnected) { if (id) { state.id = id; state.picking = false; render(); } return; }
    if (id && VD.get(id)) state.id = id;
    const first = cur() || VD.list()[0];
    state.id = first ? first.id : null;
    state.sel = first && first.body ? 'body' : null;
    state.picking = !first;
    state.draft = state.drag = state.preview = state.cam = state.slideBase = state.hover = null;
    triCache = { key: null, list: null };
    previewKey = previewOn = null;
    state.root = h('div', { class: 'designer vehicle-designer' });
    state.canvas = h('canvas', { class: 'dz-canvas' });
    state.host3d = h('div', { class: 'dz-preview' }, h('div', { class: 'dz-preview-hint' }, 'Drag to turn · scroll to zoom'));
    const unbind = bindCanvas(state.canvas);
    const m = (state.modal = ui.modal({
      title: 'Vehicle Designer',
      body: state.root,
      wide: true,
      buttons: [
        h('button', { class: 'btn', title: 'Undo the last change (Ctrl+Z)', onclick: () => (D.undo(), afterHistory()) }, 'Undo'),
        h('button', { class: 'btn', title: 'Redo (Ctrl+Y)', onclick: () => (D.redo(), afterHistory()) }, 'Redo'),
        h('span', { class: 'dim grow' }, 'Vehicles are saved with the map. Changes show on every placed copy and go into the export.'),
        h('button', { class: 'btn', id: 'vd-place', onclick: () => cur() && place(cur()) }, 'Place on the map'),
        h('button', { class: 'btn primary', onclick: () => m.close() }, 'Done'),
      ],
    }));
    window.addEventListener('keydown', onKey, true);
    const ro = window.ResizeObserver ? new ResizeObserver(() => drawCanvas()) : null;
    if (ro) ro.observe(state.canvas);
    const closeModal = m.close;
    m.close = () => {
      closeModal();
      window.removeEventListener('keydown', onKey, true);
      unbind();
      if (previewFrame) (cancelAnimationFrame(previewFrame), (previewFrame = 0));
      if (ro) ro.disconnect();
      if (state.preview) state.preview.dispose();
      state.preview = state.host3d = null;
      MB.view.request();
    };
    render();
    requestAnimationFrame(() => (fit(), drawCanvas()));
    const host = state.host3d;
    MB.view3d.vehiclePreview(host).then((pv) => {
      if (state.host3d !== host) return pv.dispose();
      state.preview = pv;
      refreshPreview();
    }).catch((e) => host.append(h('div', { class: 'note warn' }, '3D view unavailable: ' + e.message)));
  };
  Vz.state = state;

  ui.topbarExtras.push(() => h('button', { class: 'btn', id: 'vehicle-designer-btn', title: 'Build your own vehicles: reshape a built-in body with sliders and add parts on top', onclick: () => Vz.open() }, 'Vehicle Designer'));
})();
