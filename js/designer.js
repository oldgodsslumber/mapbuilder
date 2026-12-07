// Building Designer: draw a footprint, set floors and roof, give each side its facade rule
// (windows, spacing, door), watch it in 3D, and save it as a reusable design in world.designs.
// A design is placed with the Place building tool; it still takes its colours and materials
// from the biome unless they are fixed here.
//
// Design footprints are in metres around their own origin, anticlockwise, side i running from
// corner i to corner i+1.
(function () {
  const MB = window.MB;
  const U = MB.util, D = MB.doc, P = MB.poly, B = MB.buildings, T = MB.tools, ui = MB.ui;
  const h = U.h;
  const DESIGNS = 'designs';
  const vocab = MB.defaults.vocab;
  const Dz = (MB.designer = {});
  const state = { id: null, side: 0, root: null, modal: null, preview: null, draft: null, drawing: null, cursor: null, drag: null, biome: null, resolved: null, canvas: null, host3d: null, view: { cx: 0, cy: 0, s: 10 } };

  const SHAPES = {
    Rectangle: [[-9, -6], [9, -6], [9, 6], [-9, 6]],
    'L-shape': [[-9, -7], [9, -7], [9, 0], [0, 0], [0, 7], [-9, 7]],
    'T-shape': [[-11, -7], [11, -7], [11, -1], [4, -1], [4, 8], [-4, 8], [-4, -1], [-11, -1]],
    'U-shape': [[-11, -7], [11, -7], [11, 8], [5, 8], [5, 0], [-5, 0], [-5, 8], [-11, 8]],
  };
  const FEATURES = [['cupola', 'Cupola'], ['portico', 'Columned porch at each door'], ['chimney', 'Chimney'], ['ac-units', 'Rooftop units']];
  const pretty = (s) => s.replace(/-/g, ' ').replace(/(\d)over(\d)/, '$1 over $2');
  const opts = (kind) => vocab[kind].map((v) => [v, pretty(v)]);

  const cur = () => (state.id ? D.get(DESIGNS, state.id) : null);
  const shown = () => state.draft || cur();
  function civicType() {
    const types = D.list(B.TYPES);
    return (types.find((t) => (t.fills || []).some((f) => f.use === 'civic')) || types[0]).id;
  }
  function fresh() {
    return {
      id: D.uid('d', DESIGNS), name: 'New design', footprint: U.clone(SHAPES.Rectangle), frontSide: 0, floors: 2, floorHeight: 4, roof: 'hip', buildingType: civicType(),
      wallMaterial: null, wallColor: null, roofColor: null, trimColor: null, windowStyle: null, features: [], facadeRules: [{ side: 0, door: 0.5 }],
    };
  }
  Dz.usage = (id) => D.list(B.BUILD).filter((b) => b.designId === id).length;

  // ---- edits ---------------------------------------------------------------------------------

  function upd(patch, label) {
    D.transact(label || 'Edit design', () => D.update(DESIGNS, state.id, patch));
    render();
  }
  function add(source) {
    const d = source ? Object.assign(U.clone(source), { id: D.uid('d', DESIGNS), name: source.name + ' copy' }) : fresh();
    D.transact('Add design', () => D.add(DESIGNS, d));
    state.id = d.id;
    state.side = d.frontSide;
    render();
  }
  function remove(d) {
    const n = Dz.usage(d.id);
    if (n) return ui.toast(`"${d.name}" stands on the map ${n} time${n > 1 ? 's' : ''}. Delete those buildings or give them another design first.`, 'warn');
    D.transact('Delete design', () => D.remove(DESIGNS, d.id));
    if (T.opts.buildDesign === d.id) {
      T.opts.buildDesign = null;
      T.saveOpts();
    }
    state.id = null;
    render();
  }
  function setRule(side, patch) {
    const d = cur();
    const r = Object.assign(B.sideRule(d, side), patch);
    const rest = (d.facadeRules || []).filter((x) => x.side !== side);
    const entry = { side };
    if (!r.windows) entry.windows = false;
    if (r.windowStyle) entry.windowStyle = r.windowStyle;
    if (r.spacing) entry.spacing = r.spacing;
    if (r.door != null) entry.door = r.door;
    if (Object.keys(entry).length > 1) rest.push(entry);
    rest.sort((a, b) => a.side - b.side);
    upd({ facadeRules: rest });
  }

  // ---- outline geometry ----------------------------------------------------------------------

  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  function selfCrosses(pts) {
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        const a = pts[i], b = pts[(i + 1) % n], c = pts[j], d = pts[(j + 1) % n];
        if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return true;
      }
    }
    return false;
  }
  const valid = (pts) => pts.length >= 3 && !selfCrosses(pts) && Math.abs(P.area(pts)) >= 9;
  // The side that looks most like a front: the lowest one on the drawing.
  function lowestSide(pts) {
    let best = 0, by = Infinity;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length], my = (p[1] + q[1]) / 2 - Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.01;
      if (my < by) {
        by = my;
        best = i;
      }
    });
    return best;
  }
  function replaceOutline(pts, label) {
    pts = pts.map((p) => [U.r2(p[0]), U.r2(p[1])]);
    if (P.area(pts) < 0) pts.reverse();
    if (!valid(pts)) return ui.toast('That outline crosses itself or is too small.', 'warn');
    const front = lowestSide(pts);
    state.side = front;
    upd({ footprint: pts, frontSide: front, facadeRules: [{ side: front, door: 0.5 }] }, label || 'Change outline');
  }
  function insertCorner(edge, pt) {
    const d = cur(), pts = U.clone(d.footprint);
    pts.splice(edge + 1, 0, pt);
    const rules = (d.facadeRules || []).map((r) => (r.side > edge ? Object.assign({}, r, { side: r.side + 1 }) : r));
    const src = rules.find((r) => r.side === edge);
    if (src) {
      const copy = Object.assign({}, src, { side: edge + 1 });
      delete copy.door;
      if (Object.keys(copy).length > 1) rules.push(copy);
    }
    rules.sort((a, b) => a.side - b.side);
    upd({ footprint: pts, facadeRules: rules, frontSide: d.frontSide > edge ? d.frontSide + 1 : d.frontSide }, 'Add corner');
  }
  function removeCorner(vi) {
    const d = cur();
    if (d.footprint.length <= 3) return ui.toast('An outline needs at least three corners.');
    const pts = d.footprint.filter((p, i) => i !== vi);
    if (!valid(pts)) return ui.toast('Removing that corner would make the outline cross itself.', 'warn');
    const rules = (d.facadeRules || []).filter((r) => r.side !== vi).map((r) => (r.side > vi ? Object.assign({}, r, { side: r.side - 1 }) : r));
    let front = d.frontSide;
    if (front === vi) front = vi === 0 ? pts.length - 1 : vi - 1;
    else if (front > vi) front--;
    state.side = Math.min(state.side, pts.length - 1);
    upd({ footprint: pts, facadeRules: rules, frontSide: front }, 'Remove corner');
  }

  // ---- the outline canvas --------------------------------------------------------------------

  const CW = 470, CH = 430;
  function fit() {
    const d = shown();
    const pts = [...(d ? d.footprint : []), ...(state.drawing || [])];
    let x0 = -10, x1 = 10, y0 = -10, y1 = 10;
    for (const p of pts) {
      x0 = Math.min(x0, p[0]);
      x1 = Math.max(x1, p[0]);
      y0 = Math.min(y0, p[1]);
      y1 = Math.max(y1, p[1]);
    }
    const s = Math.min(CW / ((x1 - x0) * 1.5), CH / ((y1 - y0) * 1.5));
    state.view = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, s: state.drawing ? Math.min(s, 9) : s };
  }
  const toC = (p) => [CW / 2 + (p[0] - state.view.cx) * state.view.s, CH / 2 - (p[1] - state.view.cy) * state.view.s];
  const toW = (x, y) => [state.view.cx + (x - CW / 2) / state.view.s, state.view.cy - (y - CH / 2) / state.view.s];
  const snap = (p, fine) => (fine ? [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10] : [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2]);
  function sideSpacing(d, i) {
    const r = B.sideRule(d, i);
    const style = r.windowStyle || d.windowStyle || (state.resolved && state.resolved.windowStyle) || 'double-hung-1over1';
    const spec = (MB.view3d.WINDOWS || {})[style] || [1, 1.5, 3];
    return r.spacing || spec[2];
  }

  function drawCanvas() {
    const cv = state.canvas;
    if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    if (cv.width !== CW * dpr) {
      cv.width = CW * dpr;
      cv.height = CH * dpr;
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, CW, CH);
    const v = state.view;
    // grid: every metre when there is room, every five always
    const [wx0, wy1] = toW(0, 0), [wx1, wy0] = toW(CW, CH);
    for (const step of v.s >= 7 ? [1, 5] : [5]) {
      ctx.strokeStyle = step === 1 ? 'rgba(255,255,255,0.045)' : 'rgba(255,255,255,0.11)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = Math.ceil(wx0 / step) * step; x <= wx1; x += step) {
        const cx = Math.round(toC([x, 0])[0]) + 0.5;
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, CH);
      }
      for (let y = Math.ceil(wy0 / step) * step; y <= wy1; y += step) {
        const cy = Math.round(toC([0, y])[1]) + 0.5;
        ctx.moveTo(0, cy);
        ctx.lineTo(CW, cy);
      }
      ctx.stroke();
    }
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const d = shown();
    if (d && d.footprint.length >= 3 && !state.drawing) {
      const pts = d.footprint, n = pts.length, c = pts.map(toC);
      ctx.beginPath();
      c.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      ctx.fillStyle = selfCrosses(pts) ? 'rgba(228,87,46,0.3)' : 'rgba(201,194,176,0.22)';
      ctx.fill();
      for (let i = 0; i < n; i++) {
        const a = c[i], b = c[(i + 1) % n], wa = pts[i], wb = pts[(i + 1) % n];
        const len = Math.hypot(wb[0] - wa[0], wb[1] - wa[1]) || 1, cl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const tx = (b[0] - a[0]) / cl, ty = (b[1] - a[1]) / cl, nx = -ty, ny = tx; // outward on the canvas (y is flipped)
        const sel = i === state.side, front = i === d.frontSide;
        ctx.strokeStyle = sel ? '#4da3ff' : front ? '#f2c14e' : '#d8d2c2';
        ctx.lineWidth = sel ? 4 : front ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
        // window bays and the door, as ticks along the wall
        const rule = B.sideRule(d, i);
        if (len >= 2.2) {
          const bays = Math.max(1, Math.floor(len / sideSpacing(d, i))), gap = cl / bays;
          const doorBay = rule.door != null ? U.clamp(Math.floor(rule.door * bays), 0, bays - 1) : -1;
          for (let k = 0; k < bays; k++) {
            const px = a[0] + tx * gap * (k + 0.5), py = a[1] + ty * gap * (k + 0.5);
            if (k === doorBay) {
              ctx.fillStyle = '#e4572e';
              ctx.fillRect(px - 4 + nx * 3, py - 4 + ny * 3, 8, 8);
            } else if (rule.windows) {
              ctx.fillStyle = '#7fb2d6';
              ctx.fillRect(px - 2 - nx * 3, py - 2 - ny * 3, 4, 4);
            }
          }
        }
        const mx = (a[0] + b[0]) / 2 + nx * 16, my = (a[1] + b[1]) / 2 + ny * 16;
        ctx.fillStyle = sel ? '#9cc9ff' : front ? '#f2c14e' : 'rgba(255,255,255,0.6)';
        ctx.fillText((front ? 'FRONT · ' : '') + (Math.round(len * 10) / 10) + ' m', mx, my);
      }
      c.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p[0], p[1], 5, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.strokeStyle = '#14171c';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
    }
    if (state.drawing) {
      const pts = state.cursor ? [...state.drawing, state.cursor] : state.drawing;
      const c = pts.map(toC);
      ctx.beginPath();
      c.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      if (c.length > 2) ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      state.drawing.map(toC).forEach((p, i) => {
        ctx.beginPath();
        ctx.arc(p[0], p[1], i ? 4 : 6, 0, Math.PI * 2);
        ctx.fillStyle = i ? '#fff' : '#4da3ff';
        ctx.fill();
      });
      if (!state.drawing.length) {
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillText('Click to place the first corner', CW / 2, CH / 2);
      }
    }
  }

  function hitCorner(x, y) {
    const d = cur();
    if (!d) return -1;
    return d.footprint.findIndex((p) => {
      const c = toC(p);
      return Math.hypot(c[0] - x, c[1] - y) < 9;
    });
  }
  function hitSide(x, y) {
    const d = cur();
    if (!d) return null;
    let best = null;
    d.footprint.forEach((p, i) => {
      const a = toC(p), b = toC(d.footprint[(i + 1) % d.footprint.length]);
      const l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1;
      const t = U.clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l2, 0, 1);
      const dist = Math.hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y);
      if (dist < 8 && (!best || dist < best.dist)) best = { i, t, dist };
    });
    return best;
  }
  function finishDrawing() {
    const pts = state.drawing;
    state.drawing = state.cursor = null;
    if (pts && pts.length >= 3) replaceOutline(pts, 'Draw outline');
    else render();
  }
  function bindCanvas(cv) {
    const at = (e) => {
      const r = cv.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * CW, ((e.clientY - r.top) / r.height) * CH];
    };
    cv.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || !cur()) return;
      const [x, y] = at(e);
      if (state.drawing) {
        if (state.drawing.length >= 3) {
          const f = toC(state.drawing[0]);
          if (Math.hypot(f[0] - x, f[1] - y) < 11) return finishDrawing();
        }
        state.drawing.push(snap(toW(x, y), e.shiftKey));
        const fin = document.getElementById('dz-finish');
        if (fin) fin.disabled = state.drawing.length < 3;
        return drawCanvas();
      }
      const vi = hitCorner(x, y);
      if (vi >= 0) {
        state.draft = U.clone(cur());
        state.drag = { vi };
        return;
      }
      const s = hitSide(x, y);
      if (s && s.i !== state.side) {
        state.side = s.i;
        render();
      }
    });
    window.addEventListener('mousemove', (e) => {
      if (!cv.isConnected) return;
      const [x, y] = at(e);
      if (state.drawing) {
        state.cursor = snap(toW(x, y), e.shiftKey);
        return drawCanvas();
      }
      if (!state.drag || !state.draft) return;
      state.draft.footprint[state.drag.vi] = snap(toW(x, y), e.shiftKey);
      drawCanvas();
      refreshPreview();
    });
    window.addEventListener('mouseup', () => {
      if (!state.drag || !cv.isConnected) return;
      const draft = state.draft, was = cur();
      state.drag = state.draft = null;
      if (!draft || !was) return;
      if (JSON.stringify(draft.footprint) === JSON.stringify(was.footprint)) return render();
      if (!valid(draft.footprint) || P.area(draft.footprint) < 0) {
        ui.toast('That would make the outline cross itself.', 'warn');
        return render();
      }
      upd({ footprint: draft.footprint }, 'Move corner');
    });
    cv.addEventListener('dblclick', (e) => {
      if (state.drawing) return state.drawing.length > 3 ? (state.drawing.pop(), finishDrawing()) : null;
      const [x, y] = at(e);
      if (hitCorner(x, y) >= 0) return;
      const s = hitSide(x, y);
      if (s) insertCorner(s.i, snap(toW(x, y), e.shiftKey));
    });
    cv.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (state.drawing) return;
      const [x, y] = at(e);
      const vi = hitCorner(x, y);
      if (vi >= 0) removeCorner(vi);
    });
  }

  // ---- live 3D preview -----------------------------------------------------------------------

  // The design on a stand-in lot at the origin, resolved exactly as it would be on the map.
  Dz.resolvePreview = function (d, biome) {
    let rad = 4;
    for (const p of d.footprint) rad = Math.max(rad, Math.abs(p[0]), Math.abs(p[1]));
    const s = rad * 1.5 + 6;
    const lot = { id: '_preview', polygon: [[-s, -s], [s, -s], [s, s], [-s, s]], front: [[-s, -s], [s, -s]], zone: null };
    const b = { id: '_preview', lot: lot.id, buildingType: d.buildingType, seed: 7, designId: d.id, overrides: { biome: biome || D.world.meta.baseBiome }, locked: [] };
    b.resolved = B.resolveWith(b, lot, d);
    return { building: b, street: -s };
  };
  function refreshPreview() {
    const d = shown();
    if (!d || d.footprint.length < 3 || !valid(d.footprint)) {
      state.resolved = null;
      if (state.preview) state.preview.set(null);
      return;
    }
    const pv = Dz.resolvePreview(d, state.biome);
    state.resolved = pv.building.resolved;
    if (state.preview) state.preview.set(pv.building, { street: pv.street });
  }

  // ---- the settings column -------------------------------------------------------------------

  const row = (label, control, hint) => h('label', { class: 'lib-row' }, h('span', null, label), control, hint ? h('em', null, hint) : null);
  const section = (title, ...kids) => h('div', { class: 'lib-section' }, h('div', { class: 'lib-h' }, title), kids);
  const check = (label, on, fn, id) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!on, id: id || null, onchange: (e) => fn(e.target.checked) }), label);
  function colorRow(d, key, label) {
    const own = d[key] != null, shownCol = own ? d[key] : (state.resolved && state.resolved[key]) || '#888888';
    const input = h('input', { type: 'color', value: shownCol, disabled: !own });
    input.addEventListener('change', () => upd({ [key]: input.value }));
    return h('div', { class: 'lib-row dz-color' }, h('span', null, label), input, check('From the biome', !own, (on) => upd({ [key]: on ? null : shownCol })));
  }
  function settings(d) {
    const n = d.footprint.length, side = U.clamp(state.side, 0, n - 1), rule = B.sideRule(d, side);
    const a = d.footprint[side], b = d.footprint[(side + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const res = state.resolved;
    const door = h('input', { type: 'range', min: 0.05, max: 0.95, step: 0.05, value: rule.door == null ? 0.5 : rule.door, id: 'dz-door-pos' });
    door.addEventListener('change', () => setRule(side, { door: +door.value }));
    return [
      section('Building',
        row('Floors', ui.num(d.floors, { min: 1, max: 60, step: 1 }, (v) => v != null && upd({ floors: U.clamp(Math.round(v), 1, 60) }))),
        row('Floor height', ui.num(d.floorHeight, { min: 2.4, max: 8, step: 0.1 }, (v) => v != null && upd({ floorHeight: U.clamp(v, 2.4, 8) })), 'metres'),
        row('Roof', ui.select(d.roof, opts('roofTypes'), (v) => upd({ roof: v }))),
        !B.flatRoof(d.roof) ? row('Roof material', ui.select(d.roofMaterial || '', [['', 'From the biome'], ...opts('roofMaterials').filter((o) => o[0] !== 'membrane')], (v) => upd({ roofMaterial: v || null }))) : null,
        !B.flatRoof(d.roof) && n !== 4 ? h('div', { class: 'note' }, 'On this outline the roof is built one section per wing. An outline with odd angles gets a simple hip to a point, or a flat roof if it has dents.') : null,
        row('Counts as', ui.select(d.buildingType, D.list(B.TYPES).map((t) => [t.id, t.name]), (v) => upd({ buildingType: v })), 'for the game'),
        h('div', { class: 'checks wrap' }, FEATURES.map(([id, label]) => check(label, (d.features || []).includes(id), (on) => upd({ features: on ? [...(d.features || []), id] : d.features.filter((x) => x !== id) }), 'dz-feat-' + id)))),
      section('Look',
        row('Walls', ui.select(d.wallMaterial || '', [['', 'From the biome'], ...opts('wallMaterials')], (v) => upd({ wallMaterial: v || null }))),
        row('Windows', ui.select(d.windowStyle || '', [['', 'From the biome'], ...opts('windowStyles')], (v) => upd({ windowStyle: v || null }))),
        colorRow(d, 'wallColor', 'Wall colour'),
        colorRow(d, 'roofColor', 'Roof colour'),
        colorRow(d, 'trimColor', 'Trim colour'),
        row('Preview biome', ui.select(state.biome || D.world.meta.baseBiome, D.list(B.BIOMES).map((x) => [x.id, x.name]), (v) => ((state.biome = v), render())))),
      section(`Side ${side + 1} of ${n} · ${Math.round(len * 10) / 10} m` + (side === d.frontSide ? ' · front' : ''),
        h('div', { class: 'dz-sidenav' },
          h('button', { class: 'btn small', id: 'dz-prev-side', onclick: () => ((state.side = (side + n - 1) % n), render()) }, '◀ Previous side'),
          h('button', { class: 'btn small', id: 'dz-next-side', onclick: () => ((state.side = (side + 1) % n), render()) }, 'Next side ▶'),
          h('button', { class: 'btn small', id: 'dz-make-front', disabled: side === d.frontSide, title: 'The front faces the street when the design is placed', onclick: () => upd({ frontSide: side }, 'Set front') }, 'Make this the front')),
        check('Windows on this side', rule.windows, (on) => setRule(side, { windows: on }), 'dz-side-windows'),
        rule.windows ? row('Window style', ui.select(rule.windowStyle || '', [['', 'Same as the building'], ...opts('windowStyles')], (v) => setRule(side, { windowStyle: v || null }))) : null,
        rule.windows ? row('Spacing', ui.num(rule.spacing, { min: 0.8, max: 15, step: 0.1, placeholder: String(sideSpacing(d, side)) }, (v) => setRule(side, { spacing: v ? U.clamp(v, 0.8, 15) : null })), 'metres between windows; blank = the style’s own') : null,
        check('Door on this side', rule.door != null, (on) => setRule(side, { door: on ? 0.5 : null }), 'dz-side-door'),
        rule.door != null ? row('Door position', door, 'left to right along the wall') : null),
      res ? h('div', { class: 'note' }, `${Math.round(Math.abs(P.area(d.footprint)))} m² footprint · ${res.floors} floor${res.floors > 1 ? 's' : ''}, ${res.height} m to the eaves · ${res.roof} roof`) : null,
    ];
  }

  // ---- the window ----------------------------------------------------------------------------

  function place(d) {
    T.opts.buildDesign = d.id;
    T.opts.buildMode = 'place';
    T.saveOpts();
    state.modal.close();
    T.set('building');
    ui.toast(`Click a lot to place "${d.name}", or click open ground to give it a lot of its own.`);
  }
  function render() {
    if (!state.root || !state.root.isConnected) return;
    const items = D.list(DESIGNS);
    let d = items.find((i) => i.id === state.id) || items[0] || null;
    state.id = d ? d.id : null;
    if (d) state.side = U.clamp(state.side, 0, d.footprint.length - 1);
    if (!state.drag) state.draft = null;
    fit();
    refreshPreview();
    const keep = state.root.querySelector('.dz-settings');
    const top = keep ? keep.scrollTop : 0;
    const shapeChips = Object.keys(SHAPES).map((name) => h('button', { class: 'chip', title: 'Replace the outline with this shape', onclick: () => replaceOutline(U.clone(SHAPES[name]), 'Change outline') }, name));
    state.root.replaceChildren(
      h('div', { class: 'lib-main' },
        h('div', { class: 'lib-list' },
          items.map((i) => h('button', { class: 'lib-item' + (d && i.id === d.id ? ' on' : ''), onclick: () => ((state.id = i.id), (state.side = i.frontSide), (state.drawing = null), render()) }, i.name)),
          h('button', { class: 'btn small', id: 'dz-new', onclick: () => add() }, '+ New design')),
        d ? h('div', { class: 'dz-mid' },
          h('div', { class: 'lib-head' },
            ui.text(d.name, (v) => v && upd({ name: v }, 'Rename design'), { class: 'lib-name', id: 'dz-name', spellcheck: false }),
            h('button', { class: 'btn small', onclick: () => add(d) }, 'Duplicate'),
            h('button', { class: 'btn small danger', onclick: () => remove(d) }, 'Delete')),
          h('div', { class: 'dz-tools' },
            state.drawing
              ? [h('span', { class: 'dim' }, 'Drawing a new outline:'), h('button', { class: 'chip on', id: 'dz-finish', disabled: state.drawing.length < 3, onclick: finishDrawing }, 'Finish'), h('button', { class: 'chip', onclick: () => ((state.drawing = state.cursor = null), render()) }, 'Cancel')]
              : [h('span', { class: 'dim' }, 'Outline:'), ...shapeChips, h('button', { class: 'chip', id: 'dz-draw', title: 'Click out your own outline corner by corner', onclick: () => ((state.drawing = []), render()) }, 'Draw my own')]),
          state.canvas,
          h('div', { class: 'note' }, state.drawing ? 'Click each corner in turn; click the first corner again (or Finish) to close the outline. Hold Shift for 10 cm steps.' : 'Drag a corner to move it · double-click a wall to add a corner · right-click a corner to remove it · click a wall to edit that side. Blue ticks are windows, the red block is a door.'))
          : h('div', { class: 'dz-mid' }, h('div', { class: 'note' }, 'No designs yet. A design is a building you shape yourself: a town hall, a station, a landmark.'), h('button', { class: 'btn primary', onclick: () => add() }, 'Start a design')),
        d ? h('div', { class: 'dz-right' }, state.host3d, h('div', { class: 'dz-settings' }, settings(d))) : null));
    const st = state.root.querySelector('.dz-settings');
    if (st) st.scrollTop = top;
    const placeBtn = document.getElementById('dz-place');
    if (placeBtn) placeBtn.disabled = !d;
    drawCanvas();
  }

  Dz.open = function (id) {
    if (id && D.get(DESIGNS, id)) state.id = id;
    const first = cur() || D.list(DESIGNS)[0];
    state.side = first ? first.frontSide : 0;
    state.drawing = state.draft = state.drag = state.preview = null;
    state.root = h('div', { class: 'designer' });
    state.canvas = h('canvas', { class: 'dz-canvas', style: { width: CW + 'px', height: CH + 'px' } });
    state.host3d = h('div', { class: 'dz-preview' }, h('div', { class: 'dz-preview-hint' }, 'Drag to turn · scroll to zoom'));
    bindCanvas(state.canvas);
    const m = (state.modal = ui.modal({
      title: 'Building Designer',
      body: state.root,
      wide: true,
      buttons: [
        h('button', { class: 'btn', id: 'dz-undo', title: 'Undo the last change', onclick: () => (D.undo(), render()) }, 'Undo'),
        h('span', { class: 'dim grow' }, 'Designs are saved with the map. Changes show on every placed copy.'),
        h('button', { class: 'btn', id: 'dz-place', onclick: () => cur() && place(cur()) }, 'Place on the map'),
        h('button', { class: 'btn primary', onclick: () => m.close() }, 'Done'),
      ],
    }));
    const closeModal = m.close;
    m.close = () => {
      closeModal();
      if (state.preview) state.preview.dispose();
      state.preview = state.host3d = null;
      MB.view.request();
    };
    render();
    const host = state.host3d;
    MB.view3d.preview(host).then((p) => {
      if (state.host3d !== host) return p.dispose();
      state.preview = p;
      refreshPreview();
    }).catch((e) => host.append(h('div', { class: 'note warn' }, '3D preview unavailable: ' + e.message)));
  };
  Dz.state = state;

  ui.topbarExtras.push(() => h('button', { class: 'btn', id: 'designer-btn', title: 'Design your own buildings: outline, floors, roof and facades', onclick: () => Dz.open() }, 'Building Designer'));
})();
