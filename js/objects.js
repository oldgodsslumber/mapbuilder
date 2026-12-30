// Placed objects: imported models (assets/catalog.json, made with tools/asset_pipeline.py) set
// down anywhere on the map. Stored in world.objects as {id, asset, x, y, angle, scale}: centre in
// metres, angle in degrees anticlockwise from east = the way its front faces, scale 1 = the size
// the pipeline gave it. The 3D view draws the model standing on the ground under its centre; the
// 2D map draws its footprint and name.
(function () {
  const MB = window.MB;
  const U = MB.util, G = MB.geom, D = MB.doc, V = MB.view, T = MB.tools;
  const PATH = 'objects';
  const O = (MB.objects = { PATH, SCALE_MIN: 0.1, SCALE_MAX: 10 });
  const FILL = '#d9c27a', EDGE = '#5b4a1c';

  const Ve = () => MB.vehicles;
  const VD = () => MB.vehicleDesigns;
  const isVD = (id) => VD() && typeof id === 'string' && id.indexOf(VD().PREFIX) === 0;
  const PD = () => MB.personDesigns;
  const isPD = (id) => PD() && typeof id === 'string' && id.indexOf(PD().PREFIX) === 0;
  const lookAsset = (id) => (isVD(id) ? VD().asset(id) : null) || (isPD(id) ? PD().asset(id) : null) || (Ve() && Ve().asset(id)) || (MB.assets ? MB.assets.get(id) : null);
  // Asset lookups are memoised: a custom vehicle or person is measured (every part triangulated)
  // to give its size, and the 2D map, picking and the 3D view ask several times per object per
  // frame. The memo is dropped after every commit, undo or load (an edited design comes back new),
  // when a design is edited mid-transaction, and when the imported models or the people's kit
  // finish loading (they fill in after the map is open and say so with no event).
  const assetMemo = new Map(); // asset id -> asset or null
  let placeableMemo = null, memoSig = '', memoList = null;
  const dropMemo = () => {
    assetMemo.clear();
    placeableMemo = null;
  };
  D.on('change', dropMemo);
  D.on('op', (op) => {
    if ((VD() && op.path === VD().PATH) || (PD() && op.path === PD().PATH)) dropMemo();
  });
  function checkSig() {
    const A = MB.assets, sig = (A ? (A.ready ? 1 : 0) + ':' + (A.list ? A.list.length : 0) : '') + ':' + (PD() && PD().ready() ? 1 : 0);
    if (sig !== memoSig || (A && A.list !== memoList)) {
      memoSig = sig;
      memoList = A ? A.list : null;
      dropMemo();
    }
  }
  O.asset = (o) => {
    checkSig();
    const id = o.asset;
    if (assetMemo.has(id)) return assetMemo.get(id);
    const a = lookAsset(id);
    assetMemo.set(id, a);
    return a;
  };
  // whether an asset is a vehicle of any kind (built-in or custom design): it gets paint controls
  const isVehicle = (a) => a && (a.vehicle || a.vehicleDesign);
  // everything the tool offers: people, custom vehicle designs, built-in vehicles, then imported models
  // (memoised with O.asset above; callers only read the list)
  O.placeable = () => {
    checkSig();
    if (!placeableMemo) placeableMemo = [...(PD() ? PD().placeable() : []), ...(VD() ? VD().placeable() : []), ...(Ve() ? Ve().placeable() : []), ...(MB.assets && MB.assets.ready ? MB.assets.placeable() : [])];
    return placeableMemo;
  };
  O.paintOf = (o) => o.paint || (O.asset(o) && O.asset(o).paint) || MB.vehicles.DEFAULT_PAINT;
  O.paint2Of = (o) => o.paint2 || (isVD(o.asset) && VD().get(o.asset.slice(VD().PREFIX.length)) || {}).paint2 || (O.asset(o) && O.asset(o).paint2) || MB.vehicles.DEFAULT_PAINT2;
  O.interiorOf = (o) => o.interior || MB.vehicles.DEFAULT_INTERIOR;
  O.scaleOf = (o) => U.clamp(+o.scale || 1, O.SCALE_MIN, O.SCALE_MAX);
  // ground size: [length along the front, width], metres (2 x 2 until its model has loaded)
  O.size = function (o) {
    const a = O.asset(o), s = O.scaleOf(o);
    return a ? [Math.max(a.len, 0.05) * s, Math.max(a.w, 0.05) * s, a.h * s] : [2 * s, 2 * s, 2 * s];
  };
  const built = new WeakMap();
  // the footprint rectangle and its box, plus the front's tip for the turning handle
  O.build = function (o) {
    const sz = O.size(o), key = o.x + '|' + o.y + '|' + (o.angle || 0) + '|' + sz[0] + '|' + sz[1];
    const had = built.get(o);
    if (had && had.key === key) return had.value;
    const t = ((o.angle || 0) * Math.PI) / 180, fx = Math.cos(t), fy = Math.sin(t), l = sz[0] / 2, w = sz[1] / 2;
    const at = (a, b) => [o.x + fx * a - fy * b, o.y + fy * a + fx * b];
    const outline = [at(-l, -w), at(l, -w), at(l, w), at(-l, w)];
    const value = { outline, box: G.bbox(outline), front: at(l, 0), nose: [at(l, -w * 0.6), at(l + Math.min(l, w) * 0.5, 0), at(l, w * 0.6)] };
    built.set(o, { key, value });
    return value;
  };

  function paint(ctx, o, z) {
    const b = O.build(o), a = O.asset(o);
    ctx.beginPath();
    b.outline.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
    ctx.fillStyle = FILL;
    ctx.fill();
    ctx.lineWidth = 1.2 / z;
    ctx.strokeStyle = EDGE;
    ctx.stroke();
    // which way it faces
    ctx.beginPath();
    b.nose.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.fillStyle = EDGE;
    ctx.fill();
    const sz = O.size(o);
    if (sz[0] * z > 46) {
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.scale(1 / z, -1 / z);
      ctx.fillStyle = '#2b2410';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(a ? a.name : o.asset, 0, 0);
      ctx.restore();
    }
  }
  V.addLayer({
    id: 'objects', name: 'Objects', order: 75,
    draw(ctx) {
      const bounds = V.bounds(), z = V.cam.zoom;
      V.worldSpace(ctx);
      for (const o of D.list(PATH)) if (G.boxOverlap(O.build(o).box, bounds)) paint(ctx, o, z);
      V.screenSpace(ctx);
    },
  });

  const tip = (o) => {
    const b = O.build(o), t = ((o.angle || 0) * Math.PI) / 180, l = O.size(o)[0] / 2, d = Math.max(l + 2, l + 30 / V.cam.zoom);
    return [o.x + Math.cos(t) * d, o.y + Math.sin(t) * d, b];
  };
  const PAINT_NAMES = [['Red', '#b8322a'], ['White', '#d8d8d4'], ['Black', '#2a2c30'], ['Silver', '#8e9296'], ['Maroon', '#6b1f1f'], ['Navy', '#2f4566'], ['Blue', '#1f3f6e'], ['Beige', '#b8b2a4'], ['Dark green', '#3f4a3e'], ['Yellow', '#d8a91e']];
  const INTERIOR_NAMES = [['Black', '#2a2a2c'], ['Gray', '#55575b'], ['Brown', '#6a5442'], ['Tan', '#b9ad94'], ['Oxblood', '#5e2622']];
  // the named colors as swatches to press, and a box for any other color
  function colourPick(val, named, set) {
    const h = U.h;
    const box = h('input', { type: 'color', value: val });
    box.addEventListener('change', () => set(box.value));
    box.title = 'Any other color';
    return h('span', { class: 'colorpick paints' }, named.map(([name, v]) => h('button', { class: 'paint' + (String(v).toLowerCase() === String(val).toLowerCase() ? ' on' : ''), title: name, 'aria-label': name, style: { background: v }, onclick: (e) => { e.preventDefault(); set(v); } })), box);
  }
  const setAll = (objs, label, patch) => D.transact(label, () => objs.forEach((o) => D.update(PATH, o.id, patch)));

  MB.kinds.add({
    path: PATH, layer: 'objects', order: 75,
    pick(ev) {
      let best = null, size = Infinity;
      for (const o of D.list(PATH)) {
        const b = O.build(o);
        if (!(ev.x >= b.box[0] && ev.x <= b.box[2] && ev.y >= b.box[1] && ev.y <= b.box[3] && G.pointInPoly(b.outline, ev.x, ev.y))) continue;
        const s = O.size(o), ar = s[0] * s[1];
        if (ar < size) (best = o), (size = ar);
      }
      if (best) return best;
      let near = 8 / V.cam.zoom; // tiny from far out: near enough is a hit
      for (const o of D.list(PATH)) {
        const d = Math.hypot(o.x - ev.x, o.y - ev.y);
        if (d < near) (best = o), (near = d);
      }
      return best;
    },
    highlight: (ctx, o, color) => T.strokePoly(ctx, O.build(o).outline, color, 0, 3, true),
    inBox: (bx) => D.list(PATH).filter((o) => { const b = O.build(o).box; return b[0] >= bx[0] && b[2] <= bx[2] && b[1] >= bx[1] && b[3] <= bx[3]; }),
    mover(items) {
      const orig = items.map((it) => ({ id: it.id, x: it.obj.x, y: it.obj.y }));
      return { apply: (dx, dy) => orig.forEach((o) => D.update(PATH, o.id, { x: U.r2(o.x + dx), y: U.r2(o.y + dy) })) };
    },
    handles(o) {
      const p = tip(o), snap = (ev) => (ev && ev.shift ? 1 : 5);
      return [{ x: p[0], y: p[1], anchor: [o.x, o.y], set: (x, y, ev) => D.update(PATH, o.id, { angle: Math.round((Math.atan2(y - o.y, x - o.x) * 180) / Math.PI / snap(ev)) * snap(ev) }) }];
    },
    turn(objs, step) {
      D.transact('Turn', () => objs.forEach((o) => D.update(PATH, o.id, { angle: ((((o.angle || 0) + step + 180) % 360) + 360) % 360 - 180 })));
    },
    remove: (o) => D.remove(PATH, o.id),
    inspect(objs) {
      const ui = MB.ui;
      const ids = new Set(objs.map((o) => o.asset)), one = ids.size === 1 ? [...ids][0] : '';
      const list = O.placeable();
      const opts = list.map((a) => [a.id, a.name]);
      if (one && !list.some((a) => a.id === one)) opts.unshift([one, one + ' (missing)']);
      const sz = O.size(objs[0]), a0 = O.asset(objs[0]);
      return [
        ui.title(objs.length === 1 ? (a0 ? a0.name : objs[0].asset) : objs.length + ' objects'),
        ui.field('Model', ui.select(one, [...(one ? [] : [['', 'Mixed']]), ...opts], (v) => v && setAll(objs, 'Change model', { asset: v }))),
        ui.field('Facing (°)', ui.num(objs[0].angle || 0, { min: -180, max: 180, step: 1 }, (v) => v != null && setAll(objs, 'Turn object', { angle: U.clamp(Math.round(v), -180, 180) }))),
        ui.field('Scale', ui.num(Math.round(O.scaleOf(objs[0]) * 100) / 100, { min: O.SCALE_MIN, max: O.SCALE_MAX, step: 0.05 }, (v) => v != null && v > 0 && setAll(objs, 'Resize object', { scale: U.clamp(v, O.SCALE_MIN, O.SCALE_MAX) === 1 ? undefined : U.clamp(v, O.SCALE_MIN, O.SCALE_MAX) }))),
        ...(objs.every((o) => isVehicle(O.asset(o)))
          ? [ui.field('Paint', colourPick(O.paintOf(objs[0]), PAINT_NAMES, (v) => setAll(objs, 'Paint', { paint: v }))),
             ui.field('Interior', colourPick(O.interiorOf(objs[0]), INTERIOR_NAMES, (v) => setAll(objs, 'Interior colour', { interior: v }))),
             ...(objs.every((o) => O.asset(o).twoTone) ? [ui.field('Second colour', colourPick(O.paint2Of(objs[0]), PAINT_NAMES, (v) => setAll(objs, 'Second colour', { paint2: v })))] : [])]
          : []),
        ...(objs.every((o) => { const a = O.asset(o); return a && a.paintable && !isVehicle(a); })
          ? [ui.field('Paint', colourPick(O.paintOf(objs[0]), [['As made', O.asset(objs[0]).paint], ...PAINT_NAMES], (v) => setAll(objs, 'Paint', { paint: v === O.asset(objs[0]).paint ? undefined : v })))]
          : []),
        ...(objs.every((o) => { const a = O.asset(o); return a && a.rideable && a.ride.parts.fold; })
          ? [ui.check('Folded', !!objs[0].folded, (on) => setAll(objs, on ? 'Fold' : 'Unfold', { folded: on ? true : undefined }), 'obj-folded')]
          : []),
        objs.length === 1 ? ui.readout('Size', sz[0].toFixed(1) + ' long × ' + sz[1].toFixed(1) + ' wide × ' + sz[2].toFixed(1) + ' m high') : null,
        ui.actions([
          ...(objs.length === 1 && a0 && a0.vehicleDesign && MB.vehicleDesigner ? [U.h('button', { class: 'btn', onclick: () => MB.vehicleDesigner.open(a0.vehicleDesign) }, 'Edit this vehicle…')] : []),
          ...(objs.length === 1 && a0 && a0.personDesign && MB.personDesigner ? [U.h('button', { class: 'btn', onclick: () => MB.personDesigner.open(a0.personDesign) }, 'Edit this person…')] : []),
          ui.deleteBtn()]),
        ui.note('Drag to move it. To turn it: drag the handle off its front (Shift for 1° steps), press [ or ] (15°, Shift 5°), or type the way it faces (0° = east, 90° = north). It stands on the ground under its middle. Fill trees keep off it.'),
      ];
    },
  });

  T.defOpts({ objectAsset: 'vehicle:hatchback', objectAngle: -90, objectScale: 1, objectPaint: '#b8322a', objectInterior: '#2a2a2c' });
  const current = () => {
    const list = O.placeable();
    return list.find((a) => a.id === T.opts.objectAsset) || list[0] || null;
  };
  T.register({
    id: 'objects', name: 'Objects: your imported models', short: 'Objects', key: 'y', cursor: 'crosshair', group: 'detail',
    icon: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
    hint: 'Click to place · [ and ] turn it 15° (Shift: 5°) · Esc back to Select',
    cur: null,
    ghost(ev) {
      const a = current();
      if (!a) return null;
      const g = { id: '', asset: a.id, x: U.r2(ev.x), y: U.r2(ev.y), angle: T.opts.objectAngle || 0 };
      if (T.opts.objectScale && T.opts.objectScale !== 1) g.scale = T.opts.objectScale;
      if (isVehicle(a)) (g.paint = a.paint || T.opts.objectPaint), (g.interior = T.opts.objectInterior);
      return g;
    },
    onDown(ev) {
      if (!V.editable('objects')) return MB.ui.toast('The Objects layer is hidden or locked.');
      const g = this.ghost(ev);
      if (!g) return MB.ui.toast('No models yet: make one with tools/make-asset.bat (see the note in the tool bar).');
      D.transact('Place ' + (O.asset(g) ? O.asset(g).name.toLowerCase() : 'object'), () => D.add(PATH, Object.assign(g, { id: D.uid('ob', PATH) })));
    },
    onMove(ev) {
      this.cur = [ev.x, ev.y];
    },
    onKey(e) {
      if (e.key === '[' || e.key === ']' || e.key === '{' || e.key === '}') {
        const step = (e.shiftKey ? 5 : 15) * (e.key === ']' || e.key === '}' ? -1 : 1);
        T.opts.objectAngle = ((((T.opts.objectAngle || 0) + step + 180) % 360) + 360) % 360 - 180;
        T.saveOpts();
        return true;
      }
    },
    subbar() {
      const ui = MB.ui, list = O.placeable();
      const person = MB.personDesigner && ui.chip('New person…', false, 'Make people: body, hair, clothes and colors (Person Builder)', () => MB.personDesigner.open());
      const vehicle = MB.vehicleDesigner && ui.chip('New vehicle…', false, 'Build your own vehicle: reshape a built-in body with sliders and add parts on top (Vehicle Designer)', () => MB.vehicleDesigner.open());
      const designer = [person, vehicle].filter(Boolean);
      if (!list.length) return [...designer, ui.note('No models yet. Turn a 3D model into one with tools\\make-asset.bat (drag a GLB onto it); it shows up here.')];
      if (!list.some((a) => a.id === T.opts.objectAsset)) T.opts.objectAsset = list[0].id;
      const optColour = (key, named) => colourPick(T.opts[key], named, (v) => ((T.opts[key] = v), T.saveOpts(), MB.ui.refresh && MB.ui.refresh()));
      // one kind of thing at a time: the kind of the one in hand, or of the tab last pressed when that kind has nothing yet
      const sortOf = (a) => (isVehicle(a) ? 'vehicles' : a.personDesign ? 'people' : 'models');
      const waited = this.sort && list.find((a) => sortOf(a) === this.sort);
      if (waited) (T.opts.objectAsset = waited.id), (this.sort = null); // (the first person just made)
      const sort = this.sort || sortOf(current()), some = list.filter((a) => sortOf(a) === sort);
      const tab = (id, name) => ui.chip(name, sort === id, '', () => { const a = list.find((x) => sortOf(x) === id); this.sort = a ? null : id; if (a && sort !== id) T.opts.objectAsset = a.id; T.saveOpts(); });
      const tabs = ui.group(tab('vehicles', 'Vehicles'), tab('people', 'People'), tab('models', 'Models'));
      const add = sort === 'people' ? person : sort === 'vehicles' ? vehicle : null;
      if (!some.length) return [tabs, add || null, ui.note(sort === 'people' ? 'Nobody here yet. Press New person to make somebody.' : sort === 'vehicles' ? 'No vehicles yet.' : 'No models yet. Drag a GLB file onto tools\\make-asset.bat and it shows up here.')];
      return [
        tabs,
        ui.group(some.map((a) => ui.optChip(a.name, 'objectAsset', a.id, a.name + ' · ' + a.len.toFixed(1) + ' × ' + a.w.toFixed(1) + ' m' + (a.vehicle ? ' · built in' : a.vehicleDesign ? ' · custom' : a.personDesign ? ' · person' : '') + (a.replaces.length ? ' · also stands in for: ' + a.replaces.join(', ') : '')))),
        add,
        ...(sort === 'vehicles' ? [ui.field('Paint', optColour('objectPaint', PAINT_NAMES)), ui.field('Interior', optColour('objectInterior', INTERIOR_NAMES))] : []),
        ui.optSlider('Facing', 'objectAngle', -180, 180, 5, (v) => v + '°'),
        ui.optSlider('Scale', 'objectScale', 0.25, 4, 0.05, (v) => Math.round(v * 100) + '%'),
      ];
    },
    draw(ctx) {
      if (!this.cur || !V.mouse.inside) return;
      const g = this.ghost({ x: this.cur[0], y: this.cur[1] });
      if (!g) return;
      ctx.globalAlpha = 0.6;
      V.worldSpace(ctx);
      paint(ctx, g, V.cam.zoom);
      V.screenSpace(ctx);
      ctx.globalAlpha = 1;
      T.strokePoly(ctx, O.build(g).outline, '#ffffff', 0, 1.5, true);
    },
  });
})();
