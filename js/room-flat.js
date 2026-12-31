// A room's finished layout (js/interiors.js I.plan) as plain JSON and back, for js/room-bake.js and the
// worker (js/furnish-worker.js). No page, no document: data only.
// A plan points at itself (a lamp on its table, a surface of its piece), so each object is written
// once, in a list, and pointed at by its number: a value is a number, a string, true, false or null
// as it is, [n] the object n; an object is {a: [...]} (an array) or {o: {...}}. Functions (a
// recipe's own helpers) and undefined are left out.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis, MB = (G.MB = G.MB || {}), Fl = (MB.roomFlat = {});
  Fl.FORMAT = 1; // bump when an older reader could not read it
  Fl.flat = (root) => {
    const list = [], ids = new Map();
    const val = (v) => {
      if (v === null || typeof v === 'string' || typeof v === 'boolean') return v;
      if (typeof v === 'number') return Number.isFinite(v) ? v : { n: String(v) };
      if (typeof v !== 'object') return undefined;
      if (ids.has(v)) return [ids.get(v)];
      const id = list.length;
      ids.set(v, id);
      list.push(null);
      if (Array.isArray(v) || ArrayBuffer.isView(v)) list[id] = { a: Array.from(v, (x) => { const q = val(x); return q === undefined ? null : q; }) };
      else if (v instanceof Set) list[id] = { s: Array.from(v, val) };
      else if (v instanceof Map) list[id] = { m: Array.from(v, ([k, x]) => [val(k), val(x)]) };
      else {
        const o = {};
        for (const k of Object.keys(v)) { const q = val(v[k]); if (q !== undefined) o[k] = q; }
        list[id] = { o };
      }
      return [id];
    };
    return { root: val(root), list };
  };
  Fl.unflat = ({ root, list }) => {
    const made = list.map((e) => (e.a ? [] : e.s ? new Set() : e.m ? new Map() : {}));
    const val = (v) => (Array.isArray(v) ? made[v[0]] : v && typeof v === 'object' ? Number(v.n) : v);
    list.forEach((e, i) => {
      if (e.a) for (const x of e.a) made[i].push(val(x));
      else if (e.s) for (const x of e.s) made[i].add(val(x));
      else if (e.m) for (const [k, x] of e.m) made[i].set(val(k), val(x));
      else for (const k of Object.keys(e.o)) made[i][k] = val(e.o[k]);
    });
    return val(root);
  };
  // A room's own wall open before each stair and elevator (js/industry-inside.js), as wide as the door, its frame and what is
  // beside it. Used while a floor is laid out and on one read back from a saved map, which may have been laid out before
  // there were such openings. plan: { walls, doors, H or room.H, shafts }; a saved one has no shafts, they are read from its
  // stairs pieces. Only a missing opening is added to plan.doors, nothing else changes; what stands at no wall is passed
  // over. Returns those added: [{ ax, u, v, hw }] (ax: the wall runs along x; u along it, v across).
  const r3 = (v) => Math.round(v * 1000) / 1000;
  const shaftsOf = (plan) => plan.shafts || (plan.pieces || []).filter((p) => p.role === 'stairs' && p.spec && Array.isArray(p.rect)).map((p) => {
    const f = [Math.round(Math.sin(p.a)), -Math.round(Math.cos(p.a))], x = p.rect[2] - p.rect[0], y = p.rect[3] - p.rect[1], sx = Math.abs(f[0]) > 0.5, side = p.spec.side;
    return { x: p.x, y: p.y, w: sx ? y : x, d: sx ? x : y, face: f, lift: p.spec.kind !== 'stairwell', out: side === 'right' ? [-f[1], f[0]] : side === 'left' ? [f[1], -f[0]] : null };
  });
  Fl.shaftDoor = (s) => { const q = s.face, n = s.out; return n ? [s.x + (n[0] * s.w) / 2 + q[0] * (s.d / 2 - 0.7), s.y + (n[1] * s.w) / 2 + q[1] * (s.d / 2 - 0.7)] : [s.x + (q[0] * s.d) / 2, s.y + (q[1] * s.d) / 2]; };
  Fl.openShafts = (plan) => {
    const { walls = [], doors = [] } = plan, H = plan.H || (plan.room || {}).H || 3, out = [];
    for (const s of shaftsOf(plan)) {
      const c = Fl.shaftDoor(s), n = s.out || s.face, ax = Math.abs(n[1]) > 0.5, u = ax ? c[0] : c[1], v = ax ? c[1] : c[0]; if (!Number.isFinite(u + v)) continue;
      const wi = walls.findIndex((q) => q.x1 - q.x0 > q.y1 - q.y0 === ax && u > (ax ? q.x0 : q.y0) + 0.3 && u < (ax ? q.x1 : q.y1) - 0.3 && Math.abs((ax ? q.y0 + q.y1 : q.x0 + q.x1) / 2 - v) < 0.15); if (wi < 0 || doors.some((d) => d.wall === 'inner' && d.wi === wi && Math.abs(d.x - u) < 0.3)) continue;
      const q = walls[wi], hw = Math.min(s.lift ? 1.0 : 0.62, u - (ax ? q.x0 : q.y0) - 0.02, (ax ? q.x1 : q.y1) - u - 0.02);
      doors.push({ wall: 'inner', wi, x: r3(u), at: c.map(r3), w: r3(hw * 2), kind: 'opening', top: Math.min(H - 0.1, 2.3) }); out.push({ ax, u, v, hw });
    }
    return out;
  };
  Fl.json = (plan) => JSON.stringify({ format: Fl.FORMAT, plan: Fl.flat(plan) });
  Fl.plan = (o) => {
    if (!(o.format <= Fl.FORMAT)) throw new Error('a room baked by a newer version of Map Builder');
    return Fl.unflat(o.plan);
  };
})();
