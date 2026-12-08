// Surfaces: ground coverings painted with a brush or clicked out as a polygon: wooden docks,
// gravel, concrete, mud and the like. Decoration only: lots and roads take no notice of them,
// though fill trees keep off them. Stored in world.surfaces as {id, polygon, holes?, kind, angle?}.
// pat: the pattern the 3D view draws. raised: metres the top stands above the water (docks and
// quays). wall: solid sides down to the bed instead of piles. beach: sand that runs on under the water.
(function () {
  const MB = window.MB;
  const U = MB.util, D = MB.doc, G = MB.geom, P = MB.poly, V = MB.view;
  const S = (MB.surfaces = { PATH: 'surfaces' });

  S.TYPES = [
    { id: 'dock', group: 'Wood', name: 'Wooden dock', pat: 'plank', color: '#8a6d4b', raised: 0.6 },
    { id: 'boardwalk', group: 'Wood', name: 'Boardwalk', pat: 'plank', color: '#a39c8e' },
    { id: 'decking', group: 'Wood', name: 'Wood decking', pat: 'plank', color: '#9c6b43' },
    { id: 'quay', group: 'Waterfront', name: 'Stone quay', pat: 'flag', color: '#8f8b83', raised: 1.1, wall: true },
    { id: 'quay-concrete', group: 'Waterfront', name: 'Concrete wharf', pat: 'concrete', color: '#a9a69e', raised: 1.3, wall: true },
    { id: 'beach', group: 'Waterfront', name: 'Beach', pat: 'beach', color: '#e2d2a4', beach: true },
    { id: 'concrete', group: 'Paved', name: 'Concrete', pat: 'concrete', color: '#b3b0a8' },
    { id: 'asphalt', group: 'Paved', name: 'Asphalt', pat: 'asphalt', color: '#55585e' },
    { id: 'cobblestone', group: 'Paved', name: 'Cobblestone', pat: 'cobble', color: '#827c74' },
    { id: 'brick', group: 'Paved', name: 'Brick paving', pat: 'brick', color: '#9c5a46' },
    { id: 'flagstone', group: 'Paved', name: 'Flagstone', pat: 'flag', color: '#96928a' },
    { id: 'parking', group: 'Parking', name: 'Parking lot', pat: 'asphalt', color: '#4b4e54', parking: true },
    { id: 'parking-concrete', group: 'Parking', name: 'Parking lot (concrete)', pat: 'concrete', color: '#aeaba3', parking: true },
    { id: 'gravel', group: 'Loose', name: 'Gravel', pat: 'gravel', color: '#aaa499' },
    { id: 'sand', group: 'Loose', name: 'Sand', pat: 'sand', color: '#d9c99c' },
    { id: 'dirt', group: 'Loose', name: 'Bare dirt', pat: 'dirt', color: '#8b7150' },
    { id: 'mud', group: 'Loose', name: 'Mud', pat: 'mud', color: '#5e4c39' },
    { id: 'mulch', group: 'Loose', name: 'Bark mulch', pat: 'mulch', color: '#6b4a33' },
    { id: 'flowers', group: 'Loose', name: 'Flower bed', pat: 'flowers', color: '#4f7f3c' },
  ];
  S.PATS = ['plank', 'gravel', 'concrete', 'asphalt', 'cobble', 'brick', 'flag', 'sand', 'dirt', 'mud', 'mulch', 'flowers', 'turf', 'beach'];
  S.type = (s) => S.TYPES.find((t) => t.id === (s && s.kind)) || S.TYPES.find((t) => t.id === 'concrete');
  // The direction the pattern runs, radians: the one set by hand, or along the longest side.
  S.angle = function (s) {
    if (s.angle != null) return (s.angle * Math.PI) / 180;
    let best = 0, ang = 0;
    const p = s.polygon;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l > best) {
        best = l;
        ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      }
    }
    return ang;
  };

  // ---- parking lots ------------------------------------------------------------------------
  // A parking lot is a surface that stripes itself. Rows of stalls run along the lot's
  // direction with a driving aisle between each pair; nothing is stored but the outline, the
  // direction and the stall angle. Returns {lines: [[x0, y0, x1, y1]], spaces: [[x, y, deg]], count}.
  const STALL_W = 2.5, STALL_L = 5, EDGE = 0.4, TURN = 6;
  const lotCache = new WeakMap(); // polygon -> {key, value}
  S.parking = function (s) {
    const none = { lines: [], spaces: [], count: 0 };
    if (!S.type(s).parking || !s.polygon || s.polygon.length < 3) return none;
    const sa = s.stallAngle === 45 || s.stallAngle === 60 ? s.stallAngle : 90;
    const key = sa + '|' + (s.angle == null ? 'a' : s.angle) + '|' + (s.holes ? s.holes.length + ':' + s.holes.reduce((n, h) => n + h.length, 0) : 0);
    const had = lotCache.get(s.polygon);
    if (had && had.key === key) return had.value;
    const th = (sa * Math.PI) / 180;
    const depth = sa === 90 ? STALL_L : STALL_L * Math.sin(th) + STALL_W * Math.cos(th); // of a row, square to the aisle
    const aisle = sa === 90 ? 6 : sa === 60 ? 4.9 : 3.9, step = STALL_W / Math.sin(th), lean = sa === 90 ? 0 : depth / Math.tan(th);
    const ang = S.angle(s), cs = Math.cos(ang), sn = Math.sin(ang), o = s.polygon[0];
    const toW = (u, v) => [o[0] + u * cs - v * sn, o[1] + u * sn + v * cs];
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of s.polygon) {
      const dx = p[0] - o[0], dy = p[1] - o[1], u = dx * cs + dy * sn, v = dy * cs - dx * sn;
      u0 = Math.min(u0, u);
      u1 = Math.max(u1, u);
      v0 = Math.min(v0, v);
      v1 = Math.max(v1, v);
    }
    const shape = { polygon: s.polygon, holes: s.holes || [] };
    const inside = (u, v) => {
      const p = toW(u, v);
      return P.inShape(shape, p[0], p[1]);
    };
    // rows: vb is the aisle edge of the row, dir the way its stalls run back from the aisle,
    // way the direction of travel in its aisle (angled stalls lean with it)
    const rows = [], usable = v1 - v0 - 2 * EDGE, mod = aisle + 2 * depth, k = Math.floor((usable + 0.01) / mod);
    if (k >= 1) {
      const start = v0 + EDGE + (usable - k * mod) / 2;
      for (let i = 0; i < k; i++) {
        const base = start + i * mod, way = i % 2 ? -1 : 1;
        rows.push({ vb: base + depth, dir: -1, way, inner: i > 0 });
        rows.push({ vb: base + depth + aisle, dir: 1, way, inner: i < k - 1 });
      }
    } else if (usable >= depth) rows.push({ vb: v0 + EDGE + depth, dir: -1, way: 1, inner: false });
    const lines = [], spaces = [];
    for (const r of rows) {
      const sh = lean * r.way, vt = r.vb + r.dir * depth, marks = new Set();
      const n = Math.floor((u1 - u0 - 2 * EDGE - Math.abs(sh)) / step);
      const first = u0 + EDGE + Math.max(0, -sh) + (u1 - u0 - 2 * EDGE - Math.abs(sh) - n * step) / 2;
      for (let i = 0; i < n; i++) {
        const a = first + i * step, b = a + step, e = 0.06, vm = (r.vb + vt) / 2;
        if (!inside(a + e, r.vb - r.dir * e) || !inside(b - e, r.vb - r.dir * e) || !inside(a + sh + e, vt - r.dir * e) || !inside(b + sh - e, vt - r.dir * e)) continue;
        if (r.inner && (!inside(a + sh / 2 - TURN, vm) || !inside(b + sh / 2 + TURN, vm))) continue; // room to turn round the end of an inner row
        marks.add(i);
        marks.add(i + 1);
        const c = toW((a + b + sh) / 2, vm);
        spaces.push([U.r2(c[0]), U.r2(c[1]), Math.round(((Math.atan2(r.dir * depth, sh) + ang) * 180) / Math.PI)]);
      }
      for (const i of marks) {
        const a = toW(first + i * step, r.vb), b = toW(first + i * step + sh, vt);
        lines.push([U.r2(a[0]), U.r2(a[1]), U.r2(b[0]), U.r2(b[1])]);
      }
    }
    const value = { lines, spaces, count: spaces.length };
    lotCache.set(s.polygon, { key, value });
    return value;
  };

  MB.areas.define({
    id: 'surfaces', name: 'Surfaces', order: 24, pickOrder: 43, path: S.PATH, field: 'kind', idPrefix: 'sf', optKey: 'surf', alpha: 0.95, minArea: 0.2, fieldLabel: 'Surface',
    kinds: () => S.TYPES.map((t) => ({ id: t.id, name: t.name, group: t.group, color: t.color, edge: 'rgba(0,0,0,0.45)' })),
    make: (kind) => ({ kind }),
    drawExtra(ctx) {
      const z = V.cam.zoom, b = V.bounds();
      if (z < 1.2) return;
      V.worldSpace(ctx);
      ctx.strokeStyle = 'rgba(238,238,232,0.92)';
      ctx.lineWidth = Math.max(0.12, 1 / z);
      ctx.lineCap = 'butt';
      ctx.beginPath();
      for (const s of D.list(S.PATH)) {
        if (!S.type(s).parking || !G.boxOverlap(MB.areas.box(s), b)) continue;
        for (const l of S.parking(s).lines) {
          ctx.moveTo(l[0], l[1]);
          ctx.lineTo(l[2], l[3]);
        }
      }
      ctx.stroke();
      V.screenSpace(ctx);
    },
    inspectExtra(objs) {
      const ui = MB.ui;
      const angs = new Set(objs.map((o) => (o.angle == null ? null : o.angle)));
      const shown = angs.size === 1 && [...angs][0] != null ? [...angs][0] : Math.round((((S.angle(objs[0]) * 180) / Math.PI) % 180 + 180) % 180);
      const lots = objs.every((o) => S.type(o).parking);
      const sa = new Set(objs.map((o) => o.stallAngle || 90));
      return [
        lots ? ui.field('Stalls', ui.select(sa.size === 1 ? String([...sa][0]) : '', [...(sa.size === 1 ? [] : [['', 'Mixed']]), ['90', 'Straight in (90°)'], ['60', 'Angled 60°'], ['45', 'Angled 45°']], (v) => v && D.transact('Change stalls', () => objs.forEach((o) => D.update(S.PATH, o.id, { stallAngle: +v }))))) : null,
        lots ? ui.readout('Spaces', String(objs.reduce((n, o) => n + S.parking(o).count, 0))) : null,
        ui.field(lots ? 'Row direction (°)' : 'Pattern angle (°)', ui.num(shown, { min: 0, max: 179, step: 5 }, (v) => v != null && !isNaN(v) && D.transact('Turn pattern', () => objs.forEach((o) => D.update(S.PATH, o.id, { angle: U.clamp(Math.round(v), 0, 179) }))))),
        ui.note('Surfaces show their texture in the 3D view: boards, joints and stones run along the longest side unless you set an angle. A wooden dock stands on piles just above the water. A quay or wharf is level too, with solid walls down into the water and mooring posts along its edge: paint it across the shoreline. A beach is sand that carries on under the water, darker where it is wet. Every other surface lies on the ground and stops at the water. Roads, sidewalks and driveways are drawn over them.' + (lots ? ' A parking lot is striped to fit its outline: rows run along the longest side (or the direction set here), with driving aisles between them and room to turn at the ends of the inner rows.' : '')),
      ];
    },
    tool: {
      id: 'surface', name: 'Surfaces', short: 'Surface', key: 'j', group: 'land', mode: 'polygon', brushMin: 1,
      icon: '<path d="M3 6h18M3 10h18M3 14h18M3 18h18M8 6v4M15 10v4M10 14v4M17 6v4M6 10v4M18 14v4"/>',
    },
  });
})();
