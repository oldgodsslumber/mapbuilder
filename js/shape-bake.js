// Each building's finished shape, kept as it was placed (ROOMS_AND_FOUNDRY_PREP_PLAN.md step 0b, part
// 4): its triangles near and far, its painted doors and windows, and the records the close level builds
// from (js/view3d.js drawBld makes them all). Saved with the map; a map opened in a newer version of the
// app shows what was saved, without drawing the building again.
//
// The saved shape stands while what it was drawn from is the same: the building's stored look
// (b.resolved, type, seed, yard), its type in the style library, and the ground under it within 10 cm.
// Edit the building and it is drawn by today's code; undo, and the saved one is back. In the version that
// made it, today's drawing is the same and nothing is read. `b.redraw` (B.redraw, "Redraw with today's
// version") is part of what it was drawn from, so it lets go of the saved one, and undoes.
//
// Saved as world.shapeBake = {format, chunks: ["media:<hash>", ...]}: each chunk, deflated:
//   u32 length of the header, the header's JSON {rows: [the pattern sheet's rows], of: {<building id>: {sig,
//   made, ground, at, len}}}, then each building's bytes (encode below). About 3.3 KB a building.
// Not kept: antler arches (drawn in two layers), parks' fieldhouses and rail stations.
(function () {
  const MB = window.MB;
  const D = MB.doc;
  const SB = (MB.shapeBake = {});
  const FORMAT = 1, WAIT = 9000, SLICE = 8, PER = 64, SLACK = 10; // (SLACK: cm)
  const POS = 4096, UU = 8192, PX = 64;
  SB.enabled = true;
  SB.stats = { kept: 0, saved: 0, bytes: 0, drawn: 0 };
  const made = () => (MB.lotBake ? MB.lotBake.made : '0');
  const hash = (s) => {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    return ((b ^ (b >>> 15)) >>> 0).toString(36) + ((a ^ (a >>> 13)) >>> 0).toString(36);
  };

  // ---- a shape as bytes and back ------------------------------------------------------------------
  // Numbers as differences, 7 bits a byte (a sheet of a kind together, so they deflate well).
  class Out {
    constructor() { this.b = new Uint8Array(1 << 14); this.n = 0; }
    room(k) { if (this.n + k > this.b.length) { const q = new Uint8Array(Math.max(this.b.length * 2, this.n + k)); q.set(this.b.subarray(0, this.n)); this.b = q; } }
    u(v) { this.room(8); while (v > 127) { this.b[this.n++] = (v % 128) | 128; v = Math.floor(v / 128); } this.b[this.n++] = v; }
    s(v) { this.u(v < 0 ? -2 * v - 1 : 2 * v); }
    bytes(q) { this.u(q.length); this.room(q.length); this.b.set(q, this.n); this.n += q.length; }
    run(list) { let p = 0; for (const v of list) { this.s(v - p); p = v; } }
    done() { return this.b.slice(0, this.n); }
  }
  class In {
    constructor(b) { this.b = b; this.n = 0; }
    u() { let v = 0, k = 1, q; do { q = this.b[this.n++]; v += (q & 127) * k; k *= 128; } while (q & 128); return v; }
    s() { const v = this.u(); return v % 2 ? -(v + 1) / 2 : v / 2; }
    bytes() { const n = this.u(); this.n += n; return this.b.slice(this.n - n, this.n); }
    run(n) { const out = new Array(n); let p = 0; for (let i = 0; i < n; i++) out[i] = p += this.s(); return out; }
  }
  // g: {pos, col, uv | null, sn | null (a round shape's own normals), anc | null}; sheet: V3.sheetSpec
  const encodeGeo = (o, g, sheet) => {
    const n = g.pos.length / 3, flags = (g.uv ? 1 : 0) | (g.sn ? 2 : 0) | (g.anc ? 4 : 0);
    o.u(n);
    if (!n) return;
    o.u(flags);
    const pal = new Map(), pk = [], anc = new Map(), ak = [], seen = new Map(), ch = Array.from({ length: 10 }, () => []), idx = new Array(n);
    const inPal = (m, list, k, v) => { let i = m.get(k); if (i === undefined) { m.set(k, (i = list.length)); list.push(v); } return i; };
    for (let i = 0; i < n; i++) {
      const a = i * 3, c = inPal(pal, pk, g.col[a] + ',' + g.col[a + 1] + ',' + g.col[a + 2], [g.col[a], g.col[a + 1], g.col[a + 2]]);
      const q = [Math.round(g.pos[a] * POS), Math.round(g.pos[a + 1] * POS), Math.round(g.pos[a + 2] * POS), c, 0, 0, 0, 0, 0, 0];
      if (g.uv) { q[4] = Math.round(g.uv[i * 2] * UU); q[5] = Math.round((1 - g.uv[i * 2 + 1]) * sheet.h * PX); }
      if (g.sn) for (let k = 0; k < 3; k++) q[6 + k] = Math.round(g.sn[a + k] * 500);
      if (g.anc) q[9] = inPal(anc, ak, g.anc[i * 2] + ',' + g.anc[i * 2 + 1], [g.anc[i * 2], g.anc[i * 2 + 1]]);
      const key = q.join();
      let j = seen.get(key);
      if (j === undefined) { seen.set(key, (j = seen.size)); for (let k = 0; k < 10; k++) ch[k].push(q[k]); }
      idx[i] = j;
    }
    o.bytes(new Uint8Array(Float32Array.from(pk.flat()).buffer));
    if (g.anc) o.bytes(new Uint8Array(Float64Array.from(ak.flat()).buffer));
    o.u(seen.size);
    const use = [0, 1, 2, 3, ...(g.uv ? [4, 5] : []), ...(g.sn ? [6, 7, 8] : []), ...(g.anc ? [9] : [])];
    for (const k of use) o.run(ch[k]);
    let top = 0; // (each corner as how far back it is from the newest)
    for (const j of idx) { o.u(top - j); if (j === top) top++; }
  };
  const decodeGeo = (r, sheet, rows) => {
    const n = r.u();
    if (!n) return { pos: [], col: [], uv: [], sn: null, anc: null };
    const flags = r.u(), pal = new Float32Array(r.bytes().buffer), anc = flags & 4 ? new Float64Array(r.bytes().buffer) : null, m = r.u();
    const px = r.run(m), py = r.run(m), pz = r.run(m), c = r.run(m), u = flags & 1 ? r.run(m) : null, v = flags & 1 ? r.run(m) : null, sn = flags & 2 ? [r.run(m), r.run(m), r.run(m)] : null, an = flags & 4 ? r.run(m) : null;
    const g = { pos: new Float32Array(n * 3), col: new Float32Array(n * 3), uv: u ? new Float32Array(n * 2) : null, sn: sn ? new Float32Array(n * 3) : null, anc: an ? new Array(n * 2) : null };
    // (the pattern sheet's rows may have moved since: a row is found again by its name)
    const vv = v && v.map((q) => { const p = q / PX, i = Math.min(rows.length - 1, Math.floor(p / sheet.pitch)); return 1 - (Math.max(0, sheet.rows.indexOf(rows[i])) * sheet.pitch + p - i * sheet.pitch) / sheet.h; });
    let top = 0;
    for (let i = 0; i < n; i++) {
      const j = top - r.u(), a = i * 3;
      if (j === top) top++;
      g.pos[a] = px[j] / POS; g.pos[a + 1] = py[j] / POS; g.pos[a + 2] = pz[j] / POS;
      for (let k = 0; k < 3; k++) g.col[a + k] = pal[c[j] * 3 + k];
      if (u) { g.uv[i * 2] = u[j] / UU; g.uv[i * 2 + 1] = vv[j]; }
      if (sn) for (let k = 0; k < 3; k++) g.sn[a + k] = sn[k][j] / 500;
      if (an) { g.anc[i * 2] = anc[an[j] * 2]; g.anc[i * 2 + 1] = anc[an[j] * 2 + 1]; }
    }
    return g;
  };
  const NONE = { pos: [], col: [] };
  // c: a building as js/view3d.js drew it, {near, far, fold | null, wins, city, steps}
  SB.encode = (c, sheet) => {
    const o = new Out();
    encodeGeo(o, c.near, sheet); encodeGeo(o, c.far, sheet); encodeGeo(o, c.fold || NONE, sheet);
    // (numbers in full: a window's painted room is picked by where it stands, to the last digit)
    o.bytes(new TextEncoder().encode(JSON.stringify([c.wins, c.city, c.steps])));
    return o.done();
  };
  SB.decode = (bytes, sheet, rows) => {
    const r = new In(bytes), near = decodeGeo(r, sheet, rows), far = decodeGeo(r, sheet, rows), fold = decodeGeo(r, sheet, rows);
    const [wins, city, steps] = JSON.parse(new TextDecoder().decode(r.bytes()));
    return { near, far, fold: fold.pos.length ? fold : null, wins, city, steps };
  };

  // ---- what is kept -------------------------------------------------------------------------------
  let kept = new Map(); // building id -> [{sig, made, ground, bytes, rows}], the saved ones and this session's (an undo finds an earlier one)
  let types = new Map(); // building type -> its hash when the map was opened
  const typeHash = (id) => { const t = MB.buildings.type(id); return t ? hash(JSON.stringify(t)) : ''; };
  const sigOf = (b) => hash(JSON.stringify([b.resolved, b.buildingType, b.seed, b.yard || null, b.redraw || null]));
  const holds = (b) => !!(b && b.id && b.resolved && b.resolved.structure !== 'antler-arch' && D.get('buildings', b.id) === b);
  const level = (a, b) => a.length === b.length && a.every((q, i) => Math.abs(q - b[i]) <= SLACK);
  const find = (b, ground) => {
    const list = kept.get(b.id);
    if (!list) return null;
    const sig = sigOf(b);
    return list.find((q) => q.sig === sig && (!ground || level(q.ground, ground))) || null;
  };
  // the building as an older version of the app drew it, or null (today's code draws it); ground(): the
  // heights it stands on, in cm
  SB.shapeOf = function (b, ground, sheet) {
    if (!SB.enabled || !kept.size || !holds(b)) return null;
    const q = find(b, ground());
    if (!q || q.made === made()) return null;
    const was = types.get(b.buildingType);
    if (was !== undefined && was !== typeHash(b.buildingType)) return null; // (its type edited in the style library)
    SB.stats.kept++;
    try { return SB.decode(q.bytes, sheet, q.rows); } catch (e) { console.warn('the saved shape', b.id, e); return null; }
  };
  // drawn by an older version of the app and standing as it was
  SB.isOld = (b) => { const q = SB.enabled && holds(b) ? find(b, null) : null; return !!q && q.made !== made(); };

  // the map's buildings drawn by an older version (counted once a change)
  let count = -1;
  SB.old = () => (count >= 0 ? count : (count = [...kept.values()].some((l) => l.some((q) => q.made !== made())) ? D.list('buildings').filter(SB.isOld).length : 0));
  D.on('change', () => { count = -1; });

  // ---- opening and saving -------------------------------------------------------------------------
  const through = async (data, stream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());
  let opened = null;
  // Before D.load (js/store.js), as MB.lotBake.open
  SB.open = async function (world) {
    opened = null;
    const sb = world && world.shapeBake;
    if (!sb || !(sb.format <= FORMAT) || !Array.isArray(sb.chunks)) return;
    const got = new Map();
    await Promise.all(sb.chunks.map(async (ref) => {
      try {
        const rec = await MB.media.get(ref);
        if (!rec) return;
        const raw = await through(rec.bytes, new DecompressionStream('deflate-raw')), n = new DataView(raw.buffer).getUint32(0, true);
        const head = JSON.parse(new TextDecoder().decode(raw.subarray(4, 4 + n)));
        for (const id in head.of) { const q = head.of[id]; got.set(id, [{ sig: q.sig, made: q.made, ground: q.ground, bytes: raw.slice(4 + n + q.at, 4 + n + q.at + q.len), rows: head.rows }]); }
      } catch (e) { console.warn('the saved shapes', ref, e); }
    }));
    opened = { world, got };
  };
  D.on('load', () => {
    kept = opened && opened.world === D.world ? opened.got : new Map();
    opened = null;
    count = -1;
    last = new Map();
    types = new Map();
    if (kept.size) for (const b of D.list('buildings')) if (!types.has(b.buildingType)) types.set(b.buildingType, typeHash(b.buildingType));
    later();
  });
  let timer = 0, turn = 0, last = new Map(); // last: chunk -> [the hash of what is in it, its ref]
  // Write the shapes that stand now into the world: a pass in slices, only what has changed drawn and
  // only the chunks it is in written; stops when the map changes under it.
  SB.save = async function () {
    const world = D.world, me = ++turn, V3 = MB.view3d;
    if (!world || !SB.enabled || !V3 || !V3.shapeFor) return false;
    if (MB.terrain && !MB.terrain.ready()) { later(); return false; } // (the ground still being read)
    const list = world.buildings.filter((b) => holds(b) && b.resolved.footprint && b.resolved.footprint.length >= 3);
    if (!list.length) { delete world.shapeBake; return true; }
    await V3.cookbookReady();
    const stop = () => turn !== me || D.world !== world, sheet = V3.sheetSpec, n = Math.max(1, Math.ceil(list.length / PER)), parts = Array.from({ length: n }, () => []);
    let t = performance.now();
    if (stop()) return false;
    for (const b of list) {
      const ground = V3.groundOf(b);
      let q = find(b, ground);
      if (q && q.made !== made() && types.has(b.buildingType) && types.get(b.buildingType) !== typeHash(b.buildingType)) q = null;
      if (!q) {
        const old = (kept.get(b.id) || []).filter((o) => o.sig !== sigOf(b)).slice(0, 3);
        try { q = { sig: sigOf(b), made: made(), ground, bytes: SB.encode(V3.shapeFor(b), sheet), rows: sheet.rows }; } catch (e) { console.warn('saving a shape', b.id, e); continue; }
        SB.stats.drawn++;
        kept.set(b.id, [q, ...old]);
      }
      parts[parseInt(hash(b.id).slice(-4), 36) % n].push([b.id, q]);
      if (performance.now() - t > SLICE) { await new Promise((r) => setTimeout(r, 0)); t = performance.now(); if (stop()) return false; }
    }
    // (a chunk's texture rows are one list: a shape from an older sheet goes in a chunk of its own rows)
    const packs = [];
    parts.forEach((p, i) => { const by = new Map(); for (const e of p) { const k = e[1].rows.join(); if (!by.has(k)) by.set(k, []); by.get(k).push(e); } for (const [k, es] of by) packs.push([n + ':' + i + ':' + hash(k), es]); });
    const chunks = [], next = new Map();
    let wrote = 0;
    for (const [key, es] of packs) {
      const h = hash(es.map(([id, q]) => id + q.sig + q.made + q.ground.join() + q.bytes.length).join('|')), was = last.get(key);
      if (was && was[0] === h) { chunks.push(was[1]); next.set(key, was); continue; }
      const of = {};
      let at = 0;
      for (const [id, q] of es) { of[id] = { sig: q.sig, made: q.made, ground: q.ground, at, len: q.bytes.length }; at += q.bytes.length; }
      const head = new TextEncoder().encode(JSON.stringify({ rows: es[0][1].rows, of })), size = new Uint8Array(4);
      new DataView(size.buffer).setUint32(0, head.length, true);
      const z = await through(new Blob([size, head, ...es.map((e) => e[1].bytes)]), new CompressionStream('deflate-raw')), ref = await MB.media.put(z, 'application/octet-stream');
      chunks.push(ref); next.set(key, [h, ref]); wrote += z.length;
      if (stop()) return false;
    }
    last = next;
    SB.stats.saved = list.length;
    if (wrote) SB.stats.bytes = wrote;
    if (JSON.stringify((world.shapeBake || {}).chunks) !== JSON.stringify(chunks)) { world.shapeBake = { format: FORMAT, chunks }; D.poke('bake'); }
    return true;
  };
  const later = () => { clearTimeout(timer); turn++; timer = setTimeout(() => SB.save().catch((e) => console.warn('saving the shapes', e)), WAIT); };
  D.on('change', (c) => { if (!c || (c.kind !== 'bake' && c.kind !== 'load')) later(); });
})();
