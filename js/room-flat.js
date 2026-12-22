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
  Fl.json = (plan) => JSON.stringify({ format: Fl.FORMAT, plan: Fl.flat(plan) });
  Fl.plan = (o) => {
    if (!(o.format <= Fl.FORMAT)) throw new Error('a room baked by a newer version of Map Builder');
    return Fl.unflat(o.plan);
  };
})();
