/* The outside of a warehouse or a trucking place, drawn from its plan (js/industry-plan.js), for js/view3d.js and
 * js/furniture.js. Only a building with a plan comes here.
 *   industry3d.style(b)          how this place looks, rolled once from its seed (docks, doors, office front, windows...)
 *   industry3d.finish(r)         what the plan changes in b.resolved besides the outline (js/buildings.js)
 *   industry3d.body(b, r, K)     the walled parts, where a floor stands over a truck court; or null
 *   industry3d.wall(W)           one wall's docks, doors and windows; true: it has all its windows
 *   industry3d.building(K, b)    steps, canopies, roof, decks and the round ramp, storage rows, rail platform
 *   industry3d.fill(out, b, rng) the yard (js/furniture.js F.yard): paving, stalls, what stands there, fences, lights
 *   industry3d.trees(b)          [{ u, v, r }] (js/treegen.js)
 *   industry3d.yard(K, y, b)     the yard drawn: near the camera whole, plainer beyond
 * No writing anywhere. Vehicles are the ones every yard of the app parks.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), I = (MB.industry3d = {}), r2 = (v) => Math.round(v * 100) / 100, any = (rng, l) => l[Math.floor(rng() * l.length)];
  const plan = (b) => MB.industryPlan.of(b), wide = (r) => r[2] - r[0], deep = (r) => r[3] - r[1], mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
  const over = (a, c, e = 0) => a[0] < c[2] - e && a[2] > c[0] + e && a[1] < c[3] - e && a[3] > c[1] + e, holds = (r, q, e = 0) => q[0] > r[0] - e && q[0] < r[2] + e && q[1] > r[1] - e && q[1] < r[3] + e;
  const frame = (b) => { const l = b && b.lot && MB.doc.get('lots', b.lot); return l && l.front ? MB.buildings.frontFrame(l) : null; };

  // ---- how a place looks -----------------------------------------------------------------------------------------------
  const DOORS = ['#d9dbd8', '#d9dbd8', '#eceae2', '#b9bec2', '#8fa3b5', '#5f7f9c', '#7a8a72', '#c9c2ad'], UNITS = ['#b5492e', '#2f5f8a', '#2f6b4a', '#c98a2a', '#7a2f36', '#3f7f86', '#54606b', '#d06a2f', '#33507a'];
  const PAINT = ['#2f5f8a', '#a8382e', '#2f6b4a', '#c98a2a', '#54606b', '#3f7f86', '#7a3a4a', '#4a5a78'], PAINT_JP = ['#2f5f9a', '#3a7a4a', '#b0483a', '#5a8ab8', '#6a7078', '#c08a3a'];
  const looks = new Map();
  I.style = (b) => {
    const p = plan(b), key = b.seed + '|' + p.kind + p.jp; let s = looks.get(key); if (s) return s; const rng = MB.buildings.rng(b.seed | 0, 'industry-look'), n4 = () => Math.floor(rng() * 4);
    s = { dock: n4(), door: any(rng, DOORS), front: n4(), strip: n4(), paint: any(rng, p.jp ? PAINT_JP : PAINT), unit: any(rng, UNITS), rows: n4(), hard: rng() < 0.62, booth: n4(), lamp: n4(), sky: n4(), band: rng() < 0.55, steps: n4(), dark: rng() < 0.35, shrub: n4(), mach: n4(), fence: n4(), wall: n4() };
    if (looks.size > 500) looks.clear(); looks.set(key, s); return s;
  };
  const COLD = (p) => p.kind === 'cold', TRADE = (p) => p.family === 'trade', FAC = (p) => p.family === 'factory', F3 = () => MB.factory3d;
  I.finish = (r, seed) => {
    const p = r.industry, B = MB.buildings; if (!p) return; if (p.lift > 0) r.foundation = p.lift;
    const vent = FAC(p) && (r.features || []).includes('ridge-vent'); // (a tea factory's dryers want one)
    r.features = (r.features || []).filter((f) => !['loading-doors', 'ac-units', 'roof-monitors', 'truck-ramp', 'penthouse', 'blade-sign', 'awnings', 'ridge-vent', 'fascia'].includes(f)).concat('industry');
    // (no house's shutters, and no house's sashes: factory windows, whatever the pack has)
    if (TRADE(p) && r.shutters && r.shutters !== 'rolling') return; // (a workshop in an old street keeps its shutters and its sashes)
    r.shutters = null; r.shutterColor = null;
    if (!p.up && /^(double-hung|casement|picture|bay$|french|jp-|jalousie|mushiko|storefront|arched)/.test(r.windowStyle || 'double-hung') || (r.windowStyle === 'small-punched' && r.wallMaterial === 'brick' && !COLD(p) && p.kind !== 'tower')) r.windowStyle = B.pick(B.rng(seed | 0, 'industry-windows'), /brick|stone|granite/.test(r.wallMaterial || '') ? [{ v: 'industrial-grid', w: 3 }, { v: 'chicago', w: 1 }] : [{ v: 'industrial-grid', w: 2 }, { v: 'ribbon', w: 2 }]);
    if (FAC(p)) r.features = r.features.filter((f) => f !== 'smokestack'); // (its stack stands over its boiler room: js/factory-3d.js)
    if (!B.flatRoof(r.roof) && p.storeys === 1 && (p.lift > 0 || p.big || vent) && !COLD(p)) r.features.push('ridge-vent');
  };
  // (a roof over more than 34 m, or over a truck court, is flat)
  I.flat = (p) => Math.min(wide(p.building), deep(p.building)) > 34 || p.shell.some((s) => Math.abs(wide(s.rect) * deep(s.rect) - wide(p.building) * deep(p.building)) > 1);

  // ---- the walled parts -------------------------------------------------------------------------------------------------
  // K: { z0, a, fh } (a: how far down the ground floor's walls go). Each part: its outline and the floors it has
  const cut = new WeakMap();
  I.parts = (b) => {
    const p = plan(b), f = frame(b); if (!p || !f) return null; if (cut.has(p)) return cut.get(p); const n = p.storeys, l = []; let last = null;
    for (let k = 1; k <= n; k++) { const rs = p.shell.filter((s) => s.from <= k && s.to >= k).map((s) => s.rect), key = JSON.stringify(rs); if (last && last.key === key) last.to = k; else l.push((last = { key, rects: rs, from: k, to: k })); }
    const whole = l.length === 1 && l[0].rects.length === 1; if (!whole) for (const q of l) { const s = MB.poly.union(q.rects.map((r) => ({ polygon: [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].map((c) => f.world(c[0], c[1])) }))); q.poly = s.length ? MB.poly.round(s.sort((x, y) => MB.poly.shapeArea(y) - MB.poly.shapeArea(x))[0].polygon) : null; if (q.poly && MB.poly.area(q.poly) < 0) q.poly.reverse(); }
    const out = whole || l.some((q) => !q.poly) ? null : l; cut.set(p, out); return out;
  };
  I.body = (b, K) => { const l = I.parts(b); return l && l.map((q) => ({ poly: q.poly, a: q.from === 1 ? K.a : K.z0 + (q.from - 1) * K.fh, b: K.z0 + q.to * K.fh, floors: q.to - q.from + 1, base: K.z0 + (q.from - 1) * K.fh, from: q.from })); };

  // ---- one wall ---------------------------------------------------------------------------------------------------------
  // A wall in the lot's frame: from `o` along `t`, facing `f`; what stands on it by how far along
  const wallOf = (o, t, f, len) => { const along = (q) => (q[0] - o[0]) * t[0] + (q[1] - o[1]) * t[1], off = (q) => Math.abs((q[0] - o[0]) * f[0] + (q[1] - o[1]) * f[1]); return { o, t, f, len, along, on: (d) => d.face[0] * f[0] + d.face[1] * f[1] > 0.9 && off(d.at) < 0.13 && along(d.at) > 0.2 && along(d.at) < len - 0.2, span: (r) => { const c = [[r[0], r[1]], [r[2], r[3]]].map(along), lo = Math.max(0, Math.min(...c)), hi = Math.min(len, Math.max(...c)), e = f[0] ? (f[0] > 0 ? r[2] : r[0]) : f[1] > 0 ? r[3] : r[1], w = f[0] ? o[0] : o[1]; return Math.abs(e - w) < 0.1 && hi - lo > 0.6 ? [lo, hi] : null; } }; };
  const OFFICE = /^(lab|plan|training|records|tasting|aid|canteen|samples)$|office|dispatch|driver|break|counter|meeting|sample|guard|lunch|canteen|reception|show|shop|work|lobby|hall$/, WET = /restroom|locker|wash/;
  const floorAt = (p, k) => p.floors.find((f) => f.from <= k && f.to >= k);
  const dockH = (d, fh) => (d.use === 'big' ? d.h : /ramp|drive/.test(d.use) ? Math.min(3.4, fh - 0.7) : d.use === 'quay' ? Math.min(3.6, fh - 0.7) : d.use === 'rail' ? Math.min(3.1, fh - 0.7) : d.use === 'trash' ? 2.3 : Math.min(2.9, fh - 0.75));
  I.wall = (W) => {
    const { b, r, part, a, tx, ty, nx, ny, len, at, keepOut, wins, base, fh, glass, trim, col, shade } = W, p = plan(b), f = frame(b); if (!p || !f) return false;
    const S = I.style(b), la = f.local(a), le = f.local([a[0] + tx * len, a[1] + ty * len]), ln = f.local([a[0] + nx, a[1] + ny]), w = wallOf(la, [(le[0] - la[0]) / len, (le[1] - la[1]) / len], [Math.round(ln[0] - la[0]), Math.round(ln[1] - la[1])], len);
    const from = part.from || 1, deckWall = p.floors.some((q) => q.to > 1 && q.docks.some((d) => w.on(d))), solo = p.storeys === 1 && fh > 4.9, cold = COLD(p), dk = col(S.door), dfr = shade(dk, 0.72), H = part.floors * fh, last = () => wins[wins.length - 1], took = [];
    for (let k = 0; k < part.floors; k++) {
      const no = from + k, fl = floorAt(p, no), z = base + k * fh, keep = (d, hw, h = 2.7) => { if (no === from) keepOut.push([d, hw + 0.4]); else (keepOut.up = keepOut.up || []).push([d, hw + 0.4, k]); took.push([d, hw, k, h]); }; if (!fl) continue;
      for (const d of fl.docks) if (w.on(d) && d.use !== 'bay') { const u = w.along(d.at), h = dockH(d, fh), dw = /ramp|drive/.test(d.use) ? 3 : d.w; at(u, z + h / 2 + 0.01, dw, h, d.use === 'trash' ? shade(dk, 0.7) : dk, dfr, true, 2.8); keep(u, dw / 2, h); }
      for (const d of fl.doors) if (d.leads[1] === 'out' && w.on(d)) {
        const u = w.along(d.at);
        if (d.kind === 'bay') { const h = Math.min(d.h || 4.2, fh - 0.55); if ((MB.buildings.type(b.buildingType) || {}).carBarn && MB.view3d) MB.view3d.carBays = (MB.view3d.carBays || 0) + 1; at(u, z + h / 2 + 0.01, d.w, h, dk, dfr, true, 2.8); keep(u, d.w / 2, h); }
        else if (d.kind === 'front') { const dw = Math.max(1.1, d.w), h = 2.25, wood = /brick|granite|stone/.test(r.wallMaterial || '') && p.lift === 0; at(u, z + h / 2, dw, h, wood ? shade(col(S.paint), 0.6) : col(0x26323e), wood ? trim : S.dark ? col(0x2b2d30) : col(0x8b8e94), false, dw > 1.4 ? 1.75 : 1.5); last().own = p.lift > 0; if (fh > 3.2) at(u, z + h + 0.32, dw, 0.5, glass, wood ? trim : S.dark ? col(0x2b2d30) : col(0x8b8e94), false, undefined, [dw > 1.4 ? 2 : 1, 0, 0]); keep(u, dw / 2); }
        else { const sk = col(['#6c7075', '#55595e', '#7d858c', '#9a9c98'][S.steps]); at(u, z + 1.05, 1, 2.1, sk, shade(sk, 0.72), true, 2.0); Object.assign(last(), { steel: 1, fg: 0.12, fo: 0.06, own: p.lift > 0 }); keep(u, 0.5); }
      }
    }
    const free = (u, hw, k) => !took.some((q) => q[2] === k && Math.abs(q[0] - u) < q[1] + hw + 0.3) && u - hw > 0.35 && u + hw < len - 0.35;
    if (deckWall) { // (over a truck deck: docks and nothing else, a light strip of glass over them)
      for (let k = 0; k < part.floors; k++) for (let i = 0, n = Math.floor((len - 1) / 5.6); i < n; i++) at(0.5 + ((len - 1) * (i + 0.5)) / n, base + (k + 1) * fh - 0.95, 2.6, 0.7, glass, trim); return true;
    }
    if (cold && !solo) { // (a cold store keeps the light out: its old windows bricked up, glass only where people work)
      if (!W.geo) return true; const n = Math.max(1, Math.floor(len / 4.6)), ang = Math.atan2(-ty, tx), wk = W.wallCol;
      for (let k = 0; k < part.floors; k++) { const fl = floorAt(p, from + k), rooms = fl ? fl.rooms.filter((q) => OFFICE.test(q.kind) || /stair/.test(q.kind)).map((q) => w.span(q.rect)).filter(Boolean) : [];
        for (let i = 0; i < n; i++) { const u = (len * (i + 0.5)) / n, zc = base + k * fh + fh * 0.55; if (!free(u, 0.75, k)) continue; if (rooms.some((q) => u > q[0] && u < q[1])) { at(u, zc, 1.3, 1.6, glass); continue; } const c = [a[0] + tx * u + nx * 0.015, a[1] + ty * u + ny * 0.015]; W.geo.box(c[0], zc, -c[1], 0.7, 0.95, 0.02, ang, shade(wk, 0.87)); if (!W.low) W.geo.box(c[0] + nx * 0.03, zc - 1.02, -(c[1] + ny * 0.03), 0.8, 0.07, 0.07, ang, shade(trim, 0.95)); } }
      return true;
    }
    if (FAC(p) && p.kind === 'clean' && !solo) { // (nothing to see and nothing to let in: glass only where people work)
      for (let k = 0; k < part.floors; k++) { const fl = floorAt(p, from + k); if (fl) for (const q of fl.rooms) { const s = !q.open && OFFICE.test(q.kind) && w.span(q.rect); if (!s) continue; const n = Math.max(1, Math.floor((s[1] - s[0] - 0.5) / 2.4)); for (let i = 0; i < n; i++) { const u = s[0] + ((s[1] - s[0]) * (i + 0.5)) / n; if (free(u, 0.95, k)) at(u, base + k * fh + 1.75, 1.8, 1.4, glass, trim, false, undefined, [1, 0, 0]); } } } return true;
    }
    if (!solo) return false;
    // a tall hall: windows at eye height where there are rooms, light high up along the stock
    const fl = p.floors[0];
    for (const q of fl.rooms) {
      if (q.open) continue; const s = w.span(q.rect); if (!s) continue; const L = s[1] - s[0];
      if (OFFICE.test(q.kind)) { const pitch = [2.1, 2.6, 2.4, 2.4][S.front], n = Math.max(1, Math.floor((L - 0.5) / pitch)), ww = S.front === 0 ? Math.min(1.95, L / n - 0.12) : [0, 1.35, 1.6, 1.9][S.front], wh = [1.45, 1.5, 1.3, 2.3][S.front], zc = [1.75, 1.75, 1.65, 1.4][S.front]; for (let i = 0; i < n; i++) { const u = s[0] + (L * (i + 0.5)) / n; if (free(u, ww / 2, 0)) at(u, base + zc, ww, wh, glass, S.dark ? col(0x2b2d30) : trim, false, undefined, S.front === 1 ? [2, 1, 0] : [1, 0, 0]); if (S.front === 2 && fh > 6.4) at(u, base + 4.55, ww, 1.2, glass, S.dark ? col(0x2b2d30) : trim, false, undefined, [1, 0, 0]); } }
      else if (WET.test(q.kind)) { const u = (s[0] + s[1]) / 2; if (free(u, 0.5, 0)) at(u, base + 2.35, 0.95, 0.45, glass, trim); }
      else if (/charg|plant|machine|^(boiler|power|cooling)$/.test(q.kind)) { const u = (s[0] + s[1]) / 2; if (free(u, 0.8, 0)) at(u, base + 3.1, 1.5, 0.9, col(0x7c8084), col(0x5d6064), true, 2.75); }
    }
    if (cold || (FAC(p) && (p.kind === 'clean' || p.line === 'elevator' || /silo/.test(b.buildingType)))) return true;
    const fd = fl.doors.find((d) => d.kind === 'front'); if (fd && w.on(fd) && H < 7) { took.push([w.along(fd.at), 2.2, 0, 4.9]); if (S.front !== 1) for (const q of fl.rooms) { const s = !q.open && OFFICE.test(q.kind) && w.span(q.rect); if (s) took.push([(s[0] + s[1]) / 2, (s[1] - s[0]) / 2, 0, S.front === 3 ? 4.6 : 4.1]); } } // (nor behind the office's painted band)
    const above = (u, hw, zb) => !took.some((q) => Math.abs(q[0] - u) < q[1] + hw + 0.1 && base + q[3] + 0.12 > zb); // (clear of the doors under them)
    const street = w.f[1] < -0.5, look = S.strip === 3 ? (street ? 0 : 1) : S.strip === 2 && !/metal|panel|steel/.test(r.wallMaterial || '') ? 1 : S.strip, zt = base + H - 1.45, n = Math.floor((len - 1.2) / [3.9, 6.2, 7.4][look]);
    for (let i = 0; i < n; i++) { const u = 0.6 + ((len - 1.2) * (i + 0.5)) / n; if (look === 0) { const ww = Math.min(3.6, (len - 1.2) / n - 0.25); if (above(u, ww / 2, zt - 0.48)) at(u, zt, ww, 0.95, glass, trim, false, undefined, [2, 0, 0]); } else if (look === 1) { if (above(u, 0.85, zt - 0.58)) at(u, zt, 1.7, 1.15, glass, trim, false, undefined, [2, 1, 0]); } else { const h = Math.min(3.2, H - 5.2); if (h > 0.8 && above(u, 0.53, base + H - 0.7 - h)) at(u, base + H - 0.7 - h / 2, 1.05, h, col(0xc2cbc8), shade(W.wallCol, 0.9), false, undefined, [0, 3, 0]); } }
    return true;
  };

  // ---- boxes in the lot's frame -----------------------------------------------------------------------------------------
  // K.world, K.w3. put(geo): a box from u0 to u1, v0 to v1, za to zb; at(q, f): the same beside a point of a wall that faces
  // f: s along it, o out from it
  const kit = (K) => {
    const o0 = K.world(0, 0), o1 = K.world(0, 1), ang = Math.atan2(-(o1[0] - o0[0]), -(o1[1] - o0[1]));
    const box = (geo, u0, u1, v0, v1, za, zb, k) => { const c = K.world((u0 + u1) / 2, (v0 + v1) / 2); geo.box(c[0], (za + zb) / 2, -c[1], Math.abs(u1 - u0) / 2, (zb - za) / 2, Math.abs(v1 - v0) / 2, ang, k); };
    const P = (u, v, z) => { const c = K.world(u, v); return K.w3(c[0], c[1], z); };
    const beside = (q, f) => ({ box: (geo, s0, s1, a0, a1, za, zb, k) => (f[1] ? box(geo, q[0] + s0, q[0] + s1, q[1] + f[1] * a0, q[1] + f[1] * a1, za, zb, k) : box(geo, q[0] + f[0] * a0, q[0] + f[0] * a1, q[1] + s0, q[1] + s1, za, zb, k)), P: (s, o, z) => (f[1] ? P(q[0] + s, q[1] + f[1] * o, z) : P(q[0] + f[0] * o, q[1] + s, z)), uv: (s, o) => (f[1] ? [q[0] + s, q[1] + f[1] * o] : [q[0] + f[0] * o, q[1] + s]) });
    const skin = (geo, a, b, c, d, k, inn) => geo.outQuad(a, b, c, d, k, inn), both = (geo, a, b, c, d, k) => { geo.quad(a, b, c, d, k); geo.quad(d, c, b, a, k); };
    return { ang, box, P, beside, both, skin };
  };

  // ---- on the building ----------------------------------------------------------------------------------------------------
  // steps beside a door, a landing before it and a flight along the wall: which way, and how far out
  const LAND = 1.15, RUN = 0.28;
  I.steps = (p) => {
    const l = []; if (!(p.lift > 0)) return l; const fl = p.floors[0], n = Math.ceil(p.lift / 0.175), outs = fl.docks.concat(fl.doors.filter((d) => d.leads[1] === 'out'));
    for (const d of fl.doors) {
      if (d.leads[1] !== 'out' || d.kind === 'bay') continue; const k = d.face[1] ? 0 : 1, hw = d.w / 2 + 0.35, L = n * RUN, lo = p.building[k], hi = p.building[k + 2], near = (s0, s1) => outs.some((q) => q !== d && q.face[0] === d.face[0] && q.face[1] === d.face[1] && Math.abs(q.at[1 - k] - d.at[1 - k]) < 0.2 && q.at[k] + q.w / 2 + 0.35 > s0 && q.at[k] - q.w / 2 - 0.35 < s1);
      const ways = [1, -1].map((s) => { const a = d.at[k] + s * hw, e = a + s * L; return { s, ok: !near(Math.min(a, e), Math.max(a, e)), room: s > 0 ? hi - e : e - lo }; }).sort((x, y) => y.ok - x.ok || y.room - x.room), s = ways[0].s, e0 = Math.min(d.at[k] - hw, d.at[k] + s * (hw + L)), e1 = Math.max(d.at[k] + hw, d.at[k] + s * (hw + L)), out = [d.at[1 - k] + d.face[1 - k] * (LAND + 0.05), d.at[1 - k]].sort((x, y) => x - y);
      l.push({ d, s, hw, n, L, rect: (k ? [out[0], e0, out[1], e1] : [e0, out[0], e1, out[1]]).map(r2) });
    }
    return l;
  };
  I.building = (K, b) => {
    const p = plan(b), f = frame(b); if (!p || !f) return; const S = I.style(b), { geo, col, shade, zG, z0, fh, low } = K, B = kit({ world: f.world, w3: K.w3 }), bl = p.building, top = z0 + p.storeys * fh, conc = col(0xa9a69d), steel = col(0x7d8288), paint = col(S.paint), fl = p.floors[0], F = (q, face) => B.beside(q, face);
    // the steps up to its doors, their rails
    if (!low) for (const s of I.steps(p)) {
      const q = F(s.d.at, s.d.face), rise = p.lift / s.n, zb = zG - 0.6, rail = S.steps === 1 ? col(0xc9a227) : S.steps === 2 ? col(0x3a3d40) : steel, solid = S.steps !== 3;
      q.box(geo, -s.hw, s.hw, 0, LAND, solid ? zb : z0 - 0.09, z0 - 0.02, conc); if (!solid) for (const e of [-s.hw + 0.06, s.hw - 0.06]) q.box(geo, e - 0.05, e + 0.05, LAND - 0.12, LAND - 0.02, zb, z0 - 0.09, steel);
      for (let i = 0; i < s.n - 1; i++) { const a = s.s * (s.hw + i * RUN), c = s.s * (s.hw + (i + 1) * RUN), z = z0 - 0.02 - rise * (i + 1); q.box(geo, Math.min(a, c), Math.max(a, c), 0, LAND, solid ? zb : z - 0.05, z, solid ? conc : steel); }
      const post = (x, z) => q.box(geo, x - 0.022, x + 0.022, LAND - 0.09, LAND - 0.045, z, z + 1, rail), far = s.s * (s.hw + (s.n - 1) * RUN);
      for (const x of [-s.s * (s.hw - 0.03), 0, s.s * s.hw]) post(x, z0 - 0.02); post(far, zG + 0.02); q.box(geo, -s.s * (s.hw - 0.03) - 0.022, -s.s * (s.hw - 0.03) + 0.022, 0.05, LAND - 0.05, z0 + 0.95, z0 + 0.99, rail);
      for (const h of [0.5, 0.97]) { q.box(geo, -s.hw + 0.03, s.hw, LAND - 0.09, LAND - 0.045, z0 + h - 0.02, z0 + h + 0.02, rail); const t = 0.025, A = q.P(s.s * s.hw, LAND - 0.07, z0 + h + t), C = q.P(far, LAND - 0.07, zG + h + t), D = q.P(far, LAND - 0.07, zG + h - t), E = q.P(s.s * s.hw, LAND - 0.07, z0 + h - t); B.both(geo, A, C, D, E, rail); }
    }
    // the office front: a canopy over its door, and what sets it off from the hall behind it
    const front = fl.doors.find((d) => d.kind === 'front');
    if (front) {
      const q = F(front.at, front.face), k = front.face[1] ? 0 : 1, off = fl.rooms.filter((a) => !a.open && OFFICE.test(a.kind)).map((a) => [a.rect[k] - front.at[k], a.rect[k + 2] - front.at[k], Math.abs((front.face[k ? 0 : 1] > 0 ? a.rect[(1 - k) + 2] : a.rect[1 - k]) - front.at[1 - k]) < 0.1]).filter((a) => a[2]).sort((x, y) => x[0] - y[0]); let e0 = -1.6, e1 = 1.6; for (let i = 0; i < 6; i++) for (const a of off) if (a[0] < e1 + 0.3 && a[1] > e0 - 0.3) { e0 = Math.min(e0, a[0]); e1 = Math.max(e1, a[1]); }
      e0 = Math.max(e0, bl[k] - front.at[k] + 0.05); e1 = Math.min(e1, bl[k + 2] - front.at[k] - 0.05); const tall = p.storeys === 1 && fh > 4.9, za = z0 + 2.95, hw = Math.min(1.9, front.at[k] - bl[k] - 0.05, bl[k + 2] - front.at[k] - 0.05), dp = p.lift > 0 ? 1.5 : 1.1, room = p.lift > 0 || (k ? true : front.at[1] > 1.3);
      if (tall && S.front !== 1) { q.box(geo, e0, e1, 0, S.front === 3 ? 0.14 : 0.07, z0 + (S.front === 2 && p.high > 6.5 ? 5.6 : 3.5), z0 + (S.front === 2 && p.high > 6.5 ? 6.1 : S.front === 3 ? 4.6 : 4.1), paint); if (S.front === 3) q.box(geo, e0, e1, 0, 0.1, z0 + 0.02, z0 + 0.22, shade(paint, 0.7)); }
      if (tall && S.front === 1) for (const x of [-hw, hw]) q.box(geo, x - 0.22, x + 0.22, 0, 0.5, z0, z0 + 4.9, paint); if (tall && S.front === 1) q.box(geo, -hw - 0.22, hw + 0.22, 0, 0.5, z0 + 3.3, z0 + 4.9, paint);
      if (room && hw > 0.8 && !(tall && S.front === 1)) { q.box(geo, -hw, hw, 0.02, dp, za, za + 0.16, S.dark ? col(0x33363a) : shade(paint, 0.9)); if (!low) for (const x of [-hw + 0.25, hw - 0.25]) { const t = 0.02; B.both(geo, q.P(x - t, 0.03, za + 1), q.P(x + t, 0.03, za + 1), q.P(x + t, dp - 0.15, za + 0.16), q.P(x - t, dp - 0.15, za + 0.16), steel); } }
    }
    // a hall's long walls: a color band under the eaves, a downspout and its box, joints or posts between the panels
    if (p.storeys === 1 && fh > 4.9 && !low) for (const [q, face, L] of [[[mid(bl)[0], bl[1]], [0, -1], wide(bl)], [[mid(bl)[0], bl[3]], [0, 1], wide(bl)], [[bl[0], mid(bl)[1]], [-1, 0], deep(bl)], [[bl[2], mid(bl)[1]], [1, 0], deep(bl)]]) {
      const w = F(q, face), n = Math.max(1, Math.round(L / 9.2)), wk = K.wall, busy = fl.docks.concat(fl.doors.filter((d) => d.leads[1] === 'out')).filter((d) => d.face[0] === face[0] && d.face[1] === face[1]).map((d) => [(face[1] ? d.at[0] : d.at[1]) - (face[1] ? q[0] : q[1]), d.w / 2 + 0.5]);
      if (S.band) w.box(geo, -L / 2, L / 2, 0, 0.03, top - 0.62, top - 0.28, paint);
      for (let i = 0; i <= n; i++) { let x = -L / 2 + (L * i) / n; x = Math.max(-L / 2 + 0.2, Math.min(L / 2 - 0.2, x)); if (busy.some((d) => Math.abs(d[0] - x) < d[1])) continue; if (S.wall === 0 || i % 2) w.box(geo, x - 0.02, x + 0.02, 0, 0.012, z0, top - 0.05, shade(wk, 0.72)); else if (S.wall === 1) w.box(geo, x - 0.2, x + 0.2, 0, 0.09, zG, top - 0.05, shade(wk, 0.93)); else { w.box(geo, x - 0.06, x + 0.06, 0.01, 0.13, zG + 0.15, top - 0.5, shade(wk, 0.82)); w.box(geo, x - 0.17, x + 0.17, 0.01, 0.24, top - 0.55, top - 0.2, shade(wk, 0.82)); } }
    }
    if (TRADE(p)) MB.trade3d.building(Object.assign({ world: f.world }, K), B, p, S, top);
    const own = FAC(p) ? F3().roof(Object.assign({ world: f.world }, K), B, p, b, top) : null; if (own) F3().building(Object.assign({ world: f.world }, K), B, p, b, top);
    roof(K, b, p, f, S, B, top, own);
    decks(K, p, f, S, B, top);
    rows(K, b, p, f, S, B);
    // a rail siding: the platform along the wall at the floor's height, a roof over it on posts
    for (const a of p.lot) if (a.kind === 'rail dock') {
      const r = a.rect, zp = z0 - 0.02, back = r[1] > mid(bl)[1], ve = back ? r[3] : r[1], wv = back ? r[1] : r[3], dn = back ? 1 : -1; B.box(geo, r[0] + 0.3, r[2] - 0.3, r[1], r[3], zG - 0.8, zp, conc); B.box(geo, r[0] + 0.3, r[2] - 0.3, ve - dn * 0.4, ve - dn * 0.05, zp, zp + 0.012, col(0xc9a227));
      if (p.lift > 0) { const zc = zp + 3.7, x0 = Math.max(bl[0] + 0.4, r[0] + 0.5), x1 = Math.min(bl[2] - 0.4, r[2] - 0.5), n = Math.max(1, Math.round((x1 - x0) / 5.5)); B.box(geo, x0, x1, Math.min(wv, ve + dn * 0.5), Math.max(wv, ve + dn * 0.5), zc, zc + 0.16, shade(K.roof, 0.95)); if (!low) for (let i = 0; i <= n; i++) { const x = x0 + 0.15 + ((x1 - x0 - 0.3) * i) / n; B.box(geo, x - 0.07, x + 0.07, ve - dn * 0.62, ve - dn * 0.48, zp, zc, steel); B.box(geo, x - 0.05, x + 0.05, Math.min(wv, ve), Math.max(wv, ve), zc - 0.2, zc, steel); }
        for (const e of [r[0] + 0.3, r[2] - 0.3]) if (!low) { const s = e < mid(bl)[0] ? -1 : 1; for (let i = 0; i < 6; i++) B.box(geo, Math.min(e, e + s * 0.28 * (i + 1)), Math.max(e, e + s * 0.28 * (i + 1)), r[1] + 0.6, r[3] - 0.6, zG - 0.4, zp - (0.2 * (i + 1)), conc); } }
    }
  };

  // skylights over the stock, the machines over the rooms they serve
  function roof(K, b, p, f, S, B, top, own) {
    const { geo, col, shade, low } = K; if (!MB.buildings.flatRoof(b.resolved.roof)) return; const z = top + 0.12, fl = floorAt(p, p.storeys), box = p.shell.filter((s) => s.to >= p.storeys).map((s) => s.rect), rooms = fl.rooms.filter((a) => !a.open && !a.trucks && !(own && /^(stair|lift)$/.test(a.kind))).map((a) => a.rect), taken = own ? own.taken : [], rng = MB.buildings.rng(b.seed | 0, 'industry-roof'), cold = COLD(p), curb = col(0x9a9c9a), white = col(0xd9dcda), metal = col([0xb4b7b4, 0xa3a9ad, 0xc3c1b8, 0x9da39e][S.mach]);
    const inside = (r, e) => box.some((q) => r[0] > q[0] + e && r[2] < q[2] - e && r[1] > q[1] + e && r[3] < q[3] - e), fits = (r, e = 1.1) => inside(r, e) && !taken.some((q) => over(q, r, -0.5));
    const unit = (u, v, wu, wv, h, fans) => { const r = [u - wu / 2, v - wv / 2, u + wu / 2, v + wv / 2]; if (!fits(r)) return false; taken.push(r); B.box(geo, r[0] + 0.08, r[2] - 0.08, r[1] + 0.08, r[3] - 0.08, z, z + 0.3, curb); B.box(geo, r[0], r[2], r[1], r[3], z + 0.3, z + 0.3 + h, metal); if (low) return true; B.box(geo, r[0] - 0.015, r[2] + 0.015, r[1] + wv * 0.12, r[3] - wv * 0.12, z + 0.45, z + 0.3 + h * 0.8, shade(metal, 0.6)); B.box(geo, r[0] - 0.05, r[2] + 0.05, r[1] - 0.05, r[3] + 0.05, z + 0.3 + h, z + 0.36 + h, shade(metal, 1.06)); for (let i = 0; i < fans; i++) { const q = f.world(wu > wv ? r[0] + (wu * (i + 0.5)) / fans : u, wu > wv ? v : r[1] + (wv * (i + 0.5)) / fans); K.cyl(geo, q[0], q[1], z + 0.36 + h, z + 0.56 + h, Math.min(wu, wv) * 0.38, 12, shade(metal, 0.8), col(0x34373a)); } return true; };
    if (cold) { // its condensers in a row, the pipes from them run to where the cold rooms are
      const q = box[0], long = wide(q) >= deep(q), L = long ? wide(q) : deep(q), n = Math.max(3, Math.min(9, Math.round((wide(q) * deep(q)) / 260))), e = 2.6 + rng() * 2; let got = 0; for (let i = 0; i < n; i++) { const s = (long ? q[0] : q[1]) + 3 + ((L - 6) * (i + 0.5)) / n; if (long ? unit(s, q[3] - e, 3.4, 1.9, 1.7, 2) : unit(q[2] - e, s, 1.9, 3.4, 1.7, 2)) got++; }
      if (!low && got) for (const o of [0, 0.35]) { const d = e + 1.6 + o; if (long) B.box(geo, q[0] + 3, q[2] - 3, q[3] - d - 0.08, q[3] - d + 0.08, z + 0.25, z + 0.42, white); else B.box(geo, q[2] - d - 0.08, q[2] - d + 0.08, q[1] + 3, q[3] - 3, z + 0.25, z + 0.42, white); }
    }
    let m = 0; for (const r of rooms) { const c = mid(r); if (m > 9 || wide(r) * deep(r) < 9) continue; if ((m + (S.mach % 2)) % 2 === 0 || rooms.length < 4) unit(c[0], c[1], 2.3, 1.45, 1.05, 1); m++; }
    if (cold || (own && !own.sky)) return;
    // (four kinds of skylight: domes in rows, long strips, pairs with a smoke hatch, sawtooth lights)
    const list = []; for (const q of box) { const w = wide(q), d = deep(q), look = S.sky, pu = look === 1 ? 14 : look === 3 ? 10 : 8, pv = look === 1 ? 7.5 : look === 3 ? 9 : 9.5, nu = Math.max(1, Math.floor((w - 3) / pu)), nv = Math.max(1, Math.floor((d - 3) / pv)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u = q[0] + 1.5 + ((w - 3) * (i + 0.5)) / nu, v = q[1] + 1.5 + ((d - 3) * (j + 0.5)) / nv, s = look === 1 ? [5.2, 0.65] : look === 3 ? [3, 1.1] : [0.65, 1.25], r = [u - s[0], v - s[1], u + s[0], v + s[1]]; if (rooms.some((a) => over(a, r)) || !fits(r, 0.9)) continue; list.push(r); } }
    const every = Math.ceil(list.length / 140), lens = col(0xdfe6e6); list.forEach((r, i) => { if (i % every) return; taken.push(r); if (low) { B.box(geo, r[0], r[2], r[1], r[3], z, z + 0.4, lens); return; }
      if (S.sky === 3) { const h = 1.25, k = shade(white, 0.92); B.skin(geo, B.P(r[0], r[1], z), B.P(r[2], r[1], z), B.P(r[2], r[3], z + h), B.P(r[0], r[3], z + h), k, B.P(mid(r)[0], r[3], z)); B.box(geo, r[0], r[2], r[3] - 0.06, r[3], z + 0.2, z + h, lens); for (const e of [0, 2]) B.both(geo, B.P(r[e], r[1], z), B.P(r[e], r[3], z), B.P(r[e], r[3], z + h), B.P(r[e], r[3], z + h), k); return; }
      B.box(geo, r[0] - 0.08, r[2] + 0.08, r[1] - 0.08, r[3] + 0.08, z, z + 0.24, white); const n = S.sky === 1 ? 6 : 1; for (let j = 0; j < n; j++) { const w = wide(r) / n; B.box(geo, r[0] + j * w + 0.05, r[0] + (j + 1) * w - 0.05, r[1] + 0.05, r[3] - 0.05, z + 0.24, z + 0.34, lens); B.box(geo, r[0] + j * w + 0.17, r[0] + (j + 1) * w - 0.17, r[1] + 0.17, r[3] - 0.17, z + 0.34, z + 0.4, lens); }
      if (S.sky === 2 && i % 4 === 0) { const h = [r[2] + 0.6, r[1], r[2] + 2, r[3]]; if (fits(h, 0.9)) { taken.push(h); B.box(geo, h[0], h[2], h[1], h[3], z, z + 0.5, metal); B.box(geo, h[0] - 0.05, h[2] + 0.05, mid(h)[1] - 0.03, mid(h)[1] + 0.03, z + 0.5, z + 0.56, shade(metal, 0.8)); } } });
  }

  // what stands over trucks: the floors above on their columns, decks for trucks with a parapet, the ramp up to them
  const span = (lo, hi, step) => { const n = Math.max(1, Math.round((hi - lo) / step)); return Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n); };
  const nearGate = (p, u, e) => p.gates.some((q) => Math.abs(q.u - u) < q.w / 2 + e) || p.floors[0].doors.some((d) => d.kind === 'bay' && Math.abs(d.at[0] - u) < d.w / 2 + e);
  I.open = (p) => { const s = p.shell.filter((q) => q.from <= 1).map((q) => q.rect), fl = p.floors[0]; return p.shell.some((q) => q.from > 1) || fl.rooms.some((a) => a.kind === 'truck deck') ? fl.rooms.filter((a) => !s.some((q) => holds(q, mid(a.rect)))) : []; };
  function decks(K, p, f, S, B, top) {
    const { geo, col, shade, z0, zG, fh, low } = K, open = I.open(p); if (!open.length) return; const conc = shade(K.wall, 0.9), dark = col(0x8f8d86), bl = p.building, w = 0.34, well = open.find((a) => a.round || a.kind === 'rampwell'), up = p.storeys;
    const upper = (k) => (p.shell.some((q) => q.from <= k && q.to >= k && holds(q.rect, mid(open.find((a) => a !== well).rect)))), decked = !upper(2) && p.floors.some((q) => q.from > 1 && q.rooms.some((a) => a.kind === 'truck deck'));
    const post = (u, v, zb) => { B.box(geo, u - w, u + w, v - w, v + w, zG - 0.6, zb, conc); if (!low) B.box(geo, u - w - 0.04, u + w + 0.04, v - w - 0.04, v + w + 0.04, zG + 0.1, zG + 1.1, col(0xc9a227)); };
    const area = open.filter((a) => a !== well).map((a) => a.rect), front = Math.min(...area.map((r) => r[1])), back = Math.max(...area.map((r) => r[3])), topZ = decked ? z0 + (up - 1) * fh - 0.4 : z0 + fh - 0.4;
    const u0 = Math.min(...area.map((r) => r[0])), u1 = Math.max(...area.map((r) => r[2])), street = front < bl[1] + 0.2;
    for (const u of span(u0 + w + 0.05, u1 - w - 0.05, 9.4)) { if (street && !nearGate(p, u, w + 0.25)) post(u, bl[1] + w + 0.05, topZ); if (Math.abs(back - bl[3]) < 0.2) post(u, bl[3] - w - 0.05, topZ); }
    for (const [u, e] of [[bl[0] + w + 0.05, u0], [bl[2] - w - 0.05, u1]]) if (Math.abs(e - u) < 1) for (const v of span(front + 1.2, back - 1.2, 8.5)) if (area.some((r) => holds(r, [u, v]))) post(u, v, topZ);
    if (!decked) { for (const r of area) B.box(geo, Math.max(r[0], bl[0] + 0.03), Math.min(r[2], bl[2] - 0.03), Math.max(r[1], bl[1] + 0.03), Math.min(r[3], bl[3] - 0.03), z0 + fh - 0.4, z0 + fh + 0.02, dark); return; }
    for (let k = 2; k <= up; k++) for (const a of floorAt(p, k).rooms) if (a.kind === 'truck deck') {
      const r = a.rect, z = z0 + (k - 1) * fh; B.box(geo, r[0], r[2], r[1], r[3], z - 0.45, z, dark); B.box(geo, r[0], r[2], r[1], r[1] + 0.28, z, z + 1.15, conc); if (Math.abs(r[2] - bl[2]) < 0.2) B.box(geo, r[2] - 0.28, r[2], r[1], r[3], z, z + 1.15, conc); if (Math.abs(r[0] - bl[0]) < 0.2) B.box(geo, r[0], r[0] + 0.28, r[1], r[3], z, z + 1.15, conc);
      if (!low) { B.box(geo, r[0], r[2], r[1] + 0.02, r[1] + 0.1, z + 1.15, z + 1.45, col(0x9da1a4)); const d = floorAt(p, k).docks; for (const q of d) { const s = q.spot; for (const e of [s[0], s[2]]) B.box(geo, e - 0.05, e + 0.05, s[1], s[3], z, z + 0.012, col(0xdcdad0)); }
        // (a truck at some of them)
        const o0 = f.world(0, 0), o1 = f.world(0, 1); for (const q of d) { const x = hash(q.at[0] * 3.7 + k * 11.3), s = q.face[1] || 1; if (x > 0.32 || q.face[0]) continue; const big = deep(q.spot) >= 11.6, w = (u, v) => f.world(q.at[0] + s * u, q.at[1] - s * v); K.truck(w, { u: 0, len: big ? 12 : 8.4, kind: big ? 'wing10' : 'wing4', color: JP_BODIES[Math.floor(x * 15)], cab: JP_CABS[Math.floor(hash(x * 91) * JP_CABS.length)] }, Math.atan2(-s * (o1[0] - o0[0]), -s * (o1[1] - o0[1])) + Math.PI, z); } }
    }
    if (well) { const c = f.world(...mid(well.rect)), R = Math.min(wide(well.rect), deep(well.rect)) / 2 - 0.25, d = area[0][0] > mid(well.rect)[0] ? 1 : -1, q = f.world(mid(well.rect)[0] + d, mid(well.rect)[1]), a0 = Math.atan2(-(q[1] - c[1]), q[0] - c[0]); K.ramp(geo, c[0], c[1], R, z0, z0 + (up - 1) * fh, up - 1, col(0xb4b0a6), a0); const e = mid(well.rect)[0] + d * R * 0.86, h = Math.min(4.4, R * 0.5), m = mid(well.rect)[1], ed = d > 0 ? well.rect[2] : well.rect[0]; for (let k = 2; k <= up; k++) { const z = z0 + (k - 1) * fh; B.box(geo, Math.min(e, ed), Math.max(e, ed), m - h, m + h, z - 0.45, z - 0.005, dark); } }
    void top; void S;
  }

  // rows of storage units: a low building each, roll-up doors all of the place's color
  I.unitDoors = (a) => { const r = a.rect, v = (a.along || 'v') === 'v', L = v ? deep(r) : wide(r), per = Math.max(1, Math.round(a.n / (a.back ? 2 : 1))), dw = Math.min(2.7, L / per - 0.42), mids = Array.from({ length: per }, (_, i) => (v ? r[1] : r[0]) + (L * (i + 0.5)) / per); return { v, L, per, dw, mids }; };
  const sides = (p, a) => { const r = a.rect, v = (a.along || 'v') === 'v'; if (a.back) return v ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]]; const lane = p.lot.filter((q) => q.kind === 'lane'), hit = (f) => { const c = mid(r), q = [c[0] + f[0] * (wide(r) / 2 + 1.2), c[1] + f[1] * (deep(r) / 2 + 1.2)]; return lane.some((l) => holds(l.rect, q)); }; return [(v ? [[-1, 0], [1, 0]] : [[0, -1], [0, 1]]).find(hit) || (v ? [1, 0] : [0, 1])]; };
  function rows(K, b, p, f, S, B) {
    const { geo, wins, col, shade, low } = K, H = 2.85, uk = col(S.unit), wk = K.wall, rk = K.roof, cans = S.rows === 3;
    for (const a of p.lot) if (a.kind === 'unit row') {
      const r = a.rect, D = I.unitDoors(a), hs = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].map((q) => { const w = f.world(q[0], q[1]); return K.ground(w[0], w[1]); }), z = Math.max(...hs) + 0.12, lo = Math.min(...hs) - 0.4, poly = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]].map((q) => f.world(q[0], q[1])); if (MB.poly.area(poly) < 0) poly.reverse();
      K.walls(geo, poly, lo, z + H, wk, { row: K.row, base: z, floors: 1, fh: H });
      const ov = 0.18, rise = a.back ? 0.5 : 0.4, sd = sides(p, a), P = (u, v, h) => B.P(u, v, z + H + h), R = [r[0] - ov, r[1] - ov, r[2] + ov, r[3] + ov], inn = B.P(...mid(r), z + H - 1.5), skin = (...q) => B.skin(geo, ...q, inn);
      if (a.back) { const c = D.v ? mid(r)[0] : mid(r)[1]; if (D.v) { skin(P(R[0], R[1], 0.02), P(c, R[1], rise), P(c, R[3], rise), P(R[0], R[3], 0.02), rk); skin(P(c, R[1], rise), P(R[2], R[1], 0.02), P(R[2], R[3], 0.02), P(c, R[3], rise), rk); for (const v of [r[1], r[3]]) skin(P(r[0], v, 0), P(r[2], v, 0), P(c, v, rise), P(c, v, rise), wk); } else { skin(P(R[0], R[1], 0.02), P(R[2], R[1], 0.02), P(R[2], c, rise), P(R[0], c, rise), rk); skin(P(R[0], c, rise), P(R[2], c, rise), P(R[2], R[3], 0.02), P(R[0], R[3], 0.02), rk); for (const u of [r[0], r[2]]) skin(P(u, r[1], 0), P(u, r[3], 0), P(u, c, rise), P(u, c, rise), wk); } }
      else { const q = sd[0], hi = (u, v) => ((q[0] ? (u - mid(r)[0]) * q[0] : (v - mid(r)[1]) * q[1]) > 0 ? rise : 0.02), c4 = [[R[0], R[1]], [R[2], R[1]], [R[2], R[3]], [R[0], R[3]]]; skin(...c4.map((c) => P(c[0], c[1], hi(c[0], c[1]))), rk); const e = [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]]; for (let i = 0; i < 4; i++) { const s = e[i], t = e[(i + 1) % 4]; skin(P(s[0], s[1], 0), P(t[0], t[1], 0), P(t[0], t[1], hi(t[0], t[1])), P(s[0], s[1], hi(s[0], s[1])), wk); } }
      for (const n of sd) {
        const w0 = f.world(0, 0), w1 = f.world(n[0], n[1]), nx = w1[0] - w0[0], ny = w1[1] - w0[1], e = n[0] ? (n[0] > 0 ? r[2] : r[0]) : n[1] > 0 ? r[3] : r[1];
        for (const s of D.mids) { const q = D.v ? f.world(e, s) : f.world(s, e); wins.push({ x: q[0], y: q[1], z: z + 1.16, w: D.dw, h: 2.3, nx, ny, k: uk, frame: shade(uk, 0.7), solid: true, role: 2.8 }); }
        const F = B.beside(D.v ? [e, mid(r)[1]] : [mid(r)[0], e], n); if (S.rows !== 0) F.box(geo, -D.L / 2, D.L / 2, 0, 0.05, z + 2.5, z + H - 0.03, S.rows === 1 ? uk : shade(wk, 0.86));
        if (!low && (S.rows === 2 || cans)) for (let i = 0; i <= D.per; i++) { const x = Math.max(-D.L / 2 + 0.12, Math.min(D.L / 2 - 0.12, -D.L / 2 + (D.L * i) / D.per)); F.box(geo, x - 0.11, x + 0.11, 0, cans ? 0.05 : 0.11, z - 0.3, z + 2.5, cans ? shade(wk, 0.78) : shade(wk, 0.92)); }
      }
    }
  }

  const FENCE = ['chain-link', 'chain-link', 'privacy', 'chain-link'];
  // ---- the yard: what it is made of ---------------------------------------------------------------------------------------
  const CARS = ['#d8d8d4', '#2a2c30', '#8e9296', '#6b1f1f', '#2f4566', '#b8b2a4', '#3f4a3e', '#c9c9c4', '#5d6a78'], TRAILERS = ['#e8e8e4', '#e8e8e4', '#dcdcd6', '#c9ccd0', '#e8e8e4', '#8a2f2a', '#2f4f7a', '#d9d4c3'], JP_BODIES = ['#c8ccd0', '#c8ccd0', '#d8dadc', '#eeeeea', '#b8bcc0'], JP_CABS = ['#eeeeea', '#eeeeea', '#2f5f9a', '#3a7a4a', '#d8c23a', '#8a2f2a', '#5a8ab8'], BINS = ['#2f5a3e', '#3a4f6a', '#4a4d50', '#6a3a2a'];
  const before = (d, hw, far) => { const k = d.face[1] ? 0 : 1, q = [0, 0, 0, 0], e = [d.at[1 - k], d.at[1 - k] + d.face[1 - k] * far]; q[k] = d.at[k] - hw; q[k + 2] = d.at[k] + hw; q[1 - k] = Math.min(...e); q[3 - k] = Math.max(...e); return q; }; // (the ground before a door)
  const HARD = /^(trailer row|truck row|van row|forecourt|dock apron|apron|quay|fuel|wash|bins|carts|boxes|rail dock|vending)$/, LOOSE = /^(side way|back yard|yard)$/;
  I.fill = (out, b, rng, lot) => {
    const p = plan(b), S = I.style(b), bl = p.building, prop = (o) => { o.u = r2(o.u); o.v = r2(o.v); out.props.push(o); }, busy = [], static_ = [];
    Object.assign(out, { industry: p, look: S, plan: 'industry', court: null, lane: null, back: null, docks: [], bays: [], gates: [], paved: [], pens: [], greens: [], fences: [], lights: [], stalls: [], trailers: [], ramps: [], wall: { v: bl[1], u0: bl[0], u1: bl[2] } });
    // the ways in from the street: the gates, and a forecourt or a truck's own door straight on it
    const ways = p.gates.map((q) => [q.u - q.w / 2, q.u + q.w / 2]); for (const a of p.lot) if (/^(forecourt|lane)$/.test(a.kind) && a.rect[1] < 0.1) ways.push([a.rect[0], a.rect[2]]); if (bl[1] < 5) for (const d of p.floors[0].doors) if (d.kind === 'bay' && d.face[1] < 0) ways.push([d.at[0] - d.w / 2 - 0.2, d.at[0] + d.w / 2 + 0.2]); if (bl[1] < 5) for (const d of p.floors[0].docks) if (d.curb) ways.push([d.at[0] - 1.8, d.at[0] + 1.8]);
    ways.sort((x, y) => x[0] - y[0]); for (const w of ways) { const l = out.gates[out.gates.length - 1]; if (l && w[0] < l.u1 + 0.4) l.u1 = Math.max(l.u1, w[1]); else out.gates.push({ u0: r2(w[0]), u1: r2(w[1]) }); }
    const main = p.gates.filter((q) => !q.cars).sort((x, y) => y.w - x.w)[0]; out.gate = main ? out.gates.find((q) => q.u0 < main.u && q.u1 > main.u) || null : out.gates[0] || null;
    // the ground
    const floor = p.kind === 'pier' ? 'quay' : null; for (const a of p.lot) { const r = a.rect, q = { kind: a.kind, u0: r[0], v0: r[1], u1: r[2], v1: r[3] }; if (a.kind === 'green') out.greens.push(q); else if (a.kind !== 'unit row' && a.kind !== 'gatehouse') out.paved.push(q); if (a.kind === 'gatehouse') out.paved.push(Object.assign(q, { kind: 'walk' })); } void floor;
    for (const a of I.open(p)) out.paved.push({ kind: 'court', u0: a.rect[0], v0: a.rect[1], u1: a.rect[2], v1: a.rect[3] });
    // what must stay free: before the docks, up the steps, through the gates
    const inside = (q) => p.shell.some((s) => s.from <= 1 && holds(s.rect, q, -0.02)), outer = p.floors[0].docks.filter((d) => !inside([d.at[0] + d.face[0] * 0.4, d.at[1] + d.face[1] * 0.4])); out.outer = outer;
    for (const s of I.steps(p)) busy.push([s.rect[0] - 0.9, s.rect[1] - 0.9, s.rect[2] + 0.9, s.rect[3] + 0.9]); for (const d of p.floors[0].doors) if (d.leads[1] === 'out') busy.push([d.at[0] - 1.4, d.at[1] - 1.4, d.at[0] + 1.4, d.at[1] + 1.4]);
    if (FAC(p)) { out.fac = F3().style(b); const el = b.resolved.elevator; if (el && el.at) out.towers = { at: el.at, r: el.bins[0].r, top: el.top - p.lift }; for (const a of p.lot) if (a.kind === 'plot') busy.push(a.rect); else { if (a.m && a.fit) for (const q of a.fit) busy.push(q); if (a.places) for (const q of a.places) busy.push(q); if (a.lines) busy.push(a.rect); } const e = F3().escape(p); if (e) busy.push(e.rect); }
    for (const q of p.gates) busy.push([q.u - q.w / 2 - 0.4, -1, q.u + q.w / 2 + 0.4, bl[1] > 12 ? 12 : 6]);
    for (const d of outer) if (d.spot) busy.push([d.spot[0] - 0.3, d.spot[1] - 0.3, d.spot[2] + 0.3, d.spot[3] + 0.3]); else busy.push([d.at[0] - 2 + Math.min(0, d.face[0] * 4), d.at[1] - 2 + Math.min(0, d.face[1] * 4), d.at[0] + 2 + Math.max(0, d.face[0] * 4), d.at[1] + 2 + Math.max(0, d.face[1] * 4)]);
    for (const d of outer) if (d.use === 'big') busy.push(before(d, d.w / 2 + 0.5, 12)); // (a finished piece is brought out here)
    // (the way to each door stays clear)
    for (const d of p.floors[0].doors) if (d.leads[1] === 'out' && d.kind !== 'bay') { const h = d.w / 2 + 0.25, k = d.face[1] ? 0 : 1, r = [d.at[0], d.at[1], d.at[0] + d.face[0] * 2.4, d.at[1] + d.face[1] * 2.4], q = [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])]; q[k] -= h; q[k + 2] += h; busy.push(q); }
    const hard = out.paved.filter((q) => !/^(walk|lane|car aisle|siding|rail dock|stalls|plot|back yard|side way)$/.test(q.kind) || (!TRADE(p) && /^(back yard|side way)$/.test(q.kind))), clear = (r) => !over(r, bl, 0.02) && !busy.some((q) => over(r, q)) && !static_.some((q) => over(r, q, -0.15)), on = (r) => hard.some((q) => r[0] > q.u0 - 0.02 && r[2] < q.u1 + 0.02 && r[1] > q.v0 - 0.02 && r[3] < q.v1 + 0.02), stand = (o, wu, wv, free) => { const r = [o.u - wu / 2, o.v - wv / 2, o.u + wu / 2, o.v + wv / 2]; if (!clear(r) || (!free && !on(r))) return false; static_.push(r); prop(o); return true; };
    // trucks at some of the docks, what a dock's ramp takes, a compactor at the trash door
    const jp = p.jp || /^jp/.test(p.truck), company = any(rng, p.jp ? JP_BODIES : TRAILERS), cab = any(rng, JP_CABS);
    const truck = (s, nose) => { const L = nose[1] ? deep(s) : wide(s), c = mid(s), t = (o) => prop(Object.assign({ u: c[0] - nose[0] * (L / 2 - o.len / 2 - 0.35), v: c[1] - nose[1] * (L / 2 - o.len / 2 - 0.35), along: !!nose[1], nose: nose.slice(), color: rng() < 0.6 ? company : any(rng, jp ? JP_BODIES : TRAILERS) }, o)); if (jp) return t({ t: 'jptruck', kind: L >= 11.6 ? 'wing10' : 'wing4', len: L >= 11.6 ? 12 : Math.min(8.4, Math.max(5.8, L - 0.2)), w: L >= 11.6 ? 2.5 : 2.2, h: 3.4, cab: rng() < 0.6 ? cab : any(rng, JP_CABS) }); if (L >= 11.8) return t({ t: 'semi', len: Math.min(16.2, L - 0.1), w: 2.56, h: 4.05 }); if (L >= 6.6) return t({ t: 'box-truck', len: Math.min(7.6, L - 0.3), w: 2.4, h: 3.2 }); return t({ t: 'van', len: 5.4, w: 2, h: 2.5 }); };
    for (const d of outer) {
      if (d.ramp || (/drive/.test(d.use) && p.lift > 0)) { const k = d.face[1] ? 1 : 0, room = d.spot ? (k ? deep(d.spot) : wide(d.spot)) + 1.5 : 8, L = Math.max(5, Math.min(9.6, room)), e = d.at[k] + d.face[k] * L, r = k ? [d.at[0] - 1.9, Math.min(d.at[1], e), d.at[0] + 1.9, Math.max(d.at[1], e)] : [Math.min(d.at[0], e), d.at[1] - 1.9, Math.max(d.at[0], e), d.at[1] + 1.9]; out.ramps.push({ at: d.at, face: d.face, L: r2(L), rect: r.map(r2) }); busy.push(r); continue; }
      if (d.use === 'trash') { const r = 3.1; prop({ t: 'compactor', u: d.at[0] + d.face[0] * r, v: d.at[1] + d.face[1] * r, along: !!d.face[1], nose: d.face.slice(), len: 5.8, w: 2.3, h: 2.5, color: any(rng, BINS) }); continue; }
      if (!d.spot || d.curb || !/in|out|both|van/.test(d.use)) continue; if (rng() < (d.use === 'van' ? 0.5 : 0.42)) { if (d.beside) truck(d.spot, deep(d.spot) > wide(d.spot) ? [0, -1] : [1, 0]); else if (d.use === 'van' && !jp) { const c = d.face, L = 5.4; prop({ t: 'van', u: d.at[0] + c[0] * (L / 2 + 0.4), v: d.at[1] + c[1] * (L / 2 + 0.4), along: !!c[1], nose: c.slice(), len: L, w: 2, h: 2.5, color: company }); } else truck(d.spot, d.face); }
    }
    // the rows of parking: cars, trailers, trucks, vans
    const wide2 = p.big ? outer.filter((d) => d.use === 'big').map((d) => before(d, d.w / 2, 9)) : TRADE(p) ? p.floors[0].doors.filter((d) => d.kind === 'bay').map((d) => { const k = d.face[1] ? 0 : 1, q = [0, 0, 0, 0], e = [d.at[1 - k], d.at[1 - k] + d.face[1 - k] * 2.4]; q[k] = d.at[k] - d.w / 2; q[k + 2] = d.at[k] + d.w / 2; q[1 - k] = Math.min(...e); q[3 - k] = Math.max(...e); return q; }) : [], gap = (r) => wide2.some((q) => over(q, r)); // (no car left before a big door)
    for (const a of p.lot) {
      const r = a.rect, c = mid(r); if (!/stalls|row$/.test(a.kind) || a.kind === 'unit row' || !a.n) continue; const v = a.along === 'v', L = v ? deep(r) : wide(r), pitch = L / a.n, full = { stalls: 0.62, 'trailer row': 0.5, 'truck row': 0.5, 'van row': 0.62 }[a.kind] || 0.5, D = v ? wide(r) : deep(r);
      // (nose out to the side they drive in from: the one with a lane or a court on it)
      const drive = (q) => p.lot.some((l) => /court|lane|aisle/.test(l.kind) && holds(l.rect, q)), nose = v ? (drive([r[2] + 1, c[1]]) ? [1, 0] : [-1, 0]) : drive([c[0], r[3] + 1]) ? [0, 1] : [0, -1];
      const along = D < 3.2 && pitch > 4.8; // (parked nose to tail: along the fence)
      for (let i = 0; i < a.n; i++) { const s = (v ? r[1] : r[0]) + pitch * (i + 0.5), q = v ? [r[0], s - pitch / 2, r[2], s + pitch / 2] : [s - pitch / 2, r[1], s + pitch / 2, r[3]]; if (a.kind === 'stalls') out.stalls.push(Object.assign({ u0: r2(q[0]), u1: r2(q[2]), v0: r2(q[1]), v1: r2(q[3]) }, v ? { across: true } : {})); if (rng() > full || gap(q)) continue; const fl = rng() < 0.75 ? 1 : -1, m = mid(q), n = along ? (v ? [0, fl] : [fl, 0]) : nose.map((x) => x * -fl);
        if (a.kind === 'stalls') prop({ t: 'car', u: m[0], v: m[1] + (v ? 0 : (rng() - 0.5) * 0.3), along: !!n[1], nose: n, len: Math.min(4.6, (along ? pitch : D) - 0.3), w: 1.85, h: 1.5, color: any(rng, CARS) }); else if (a.kind === 'van row') prop({ t: 'van', u: m[0], v: m[1], along: !v, nose, len: 5.4, w: 2, h: 2.5, color: company }); else truck(q, nose); }
      busy.push(r);
    }
    // bins, a fuel island, a truck wash, carts by the door
    for (const a of p.lot) { const r = a.rect, c = mid(r), w = wide(r), d = deep(r);
      if (a.kind === 'bins') { const v = d > w, n = Math.max(1, Math.min(3, Math.floor(Math.max(w, d) / 2.4))); if (Math.min(w, d) < 1.1) continue; for (let i = 0; i < n; i++) { const s = (v ? r[1] : r[0]) + (Math.max(w, d) * (i + 0.5)) / n, k = Math.min(1.75, Math.min(w, d) - 0.15); prop({ t: 'dumpster', u: v ? c[0] : s, v: v ? s : c[1], along: v, len: 1.95, w: k, h: i === 1 ? 1.65 : 1.3, color: any(rng, BINS) }); } static_.push(r); }
      else if (a.kind === 'fuel' || a.kind === 'wash' || a.kind === 'boxes') { prop({ t: a.kind === 'fuel' ? 'fuelisland' : a.kind === 'wash' ? 'truckwash' : 'container', u: c[0], v: c[1], along: d > w, len: a.kind === 'boxes' ? 6.06 : Math.max(w, d) - 0.6, w: a.kind === 'boxes' ? 2.44 : Math.min(w, d) - 0.6, h: a.kind === 'boxes' ? 2.59 : 4.6, color: S.paint }); static_.push(r); }
      else if (a.kind === 'carts') { const n = Math.max(1, Math.min(8, Math.floor(Math.max(w, d) / 0.95))), v = d > w; for (let i = 0; i < n; i++) { const s = (v ? r[1] : r[0]) + 0.5 + i * 0.92, q = v ? [r[0] + 0.55, s] : [s, r[3] - 0.6]; if (clear([q[0] - 0.4, q[1] - 0.4, q[0] + 0.4, q[1] + 0.4]) && rng() < 0.8) prop({ t: 'rollcage', u: q[0], v: q[1], along: v, len: 0.8, w: 0.6, h: 1.7, color: '#9aa0a4' }); } static_.push(r); } }
    // pallets by the wall between the docks and the corner, a few more along the far edge; wrapped, or empty ones stacked
    const pallet = (u, v, al) => stand({ t: 'pallets', u, v, along: al, len: 1.2, w: 1, h: r2(0.45 + rng() * 1.25), color: '#a08050' }, al ? 1 : 1.2, al ? 1.2 : 1); let left = p.lift > 0 ? 9 : TRADE(p) ? 0 : 5;
    const faces = [...new Set(outer.map((d) => d.face.join()))].map((s) => s.split(',').map(Number)); for (const f of faces.concat([[0, 1], [1, 0], [-1, 0]])) for (let s = 1 + rng(), L = f[1] ? wide(bl) : deep(bl); s < L - 1 && left > 0; s += 1.45) { if (rng() < 0.45) continue; const o = 0.75, u = f[1] ? bl[0] + s : f[0] > 0 ? bl[2] + o : bl[0] - o, v = f[1] ? (f[1] > 0 ? bl[3] + o : bl[1] - o) : bl[1] + s; if (pallet(u, v, !!f[0])) left--; }
    if (TRADE(p)) for (const o of MB.tradeYard.props(b, p)) prop(o); // (what each plot of its yard is for: js/trade-yard.js)
    if (FAC(p)) { out.stands = F3().all(b, p); for (const o of F3().props(b, p)) prop(o); } // (stands: with those that are furniture, js/out-pieces.js, which its pipes and curbs go by)
    for (const q of out.paved) if (q.kind === 'back yard' || q.kind === 'yard') for (let i = 0; i < 5; i++) pallet(q.u0 + 1 + rng() * Math.max(0, q.u1 - q.u0 - 2), q.v1 - 0.9, false);
    // the transformer that feeds it, a propane cage for the lift trucks
    const spots = TRADE(p) ? [] : out.paved.filter((q) => /court|yard|side way|apron/.test(q.kind)).concat(out.greens); let tr = false, cage = false; for (const q of spots) for (const [u, v] of [[q.u0 + 1.3, q.v1 - 1.2], [q.u1 - 1.3, q.v1 - 1.2], [q.u0 + 1.3, q.v0 + 1.2], [q.u1 - 1.3, q.v0 + 1.2]]) { if (q.u1 - q.u0 < 2.6 || q.v1 - q.v0 < 2.4 || v < 3) continue; if (!tr) tr = stand({ t: 'transformer', u, v, along: false, len: 1.8, w: 1.6, h: 1.6, color: '#4f6a52' }, 2.2, 2, true); }
    if (!jp && p.lift > 0) for (let s = 2, L = wide(bl); s < L - 2 && !cage; s += 1.5) for (const v of [bl[3] + 0.75, bl[1] - 0.75]) if (!cage) cage = stand({ t: 'gascage', u: bl[2] - s, v, along: false, len: 1.8, w: 0.9, h: 1.7, color: '#8b9094' }, 2, 1.2);
    // light: poles at the edge of the court
    const pv = (u, v) => !(FAC(p) && p.lot.some((a) => (a.kind === 'plot' || a.kind === 'cars') && holds(a.rect, [u, v]))) && out.paved.some((q) => u > q.u0 && u < q.u1 && v > q.v0 && v < q.v1) || holds(bl, [u, v]);
    for (const a of p.lot) if (/^(court|car aisle|trailer row|lane|forecourt)$/.test(a.kind) && ((wide(a.rect) > 9 && deep(a.rect) > 9) || ((TRADE(p) || FAC(p)) && a.kind === 'lane' && Math.min(wide(a.rect), deep(a.rect)) > 4.5 && Math.max(wide(a.rect), deep(a.rect)) > 12))) { const r = a.rect, l = [[r[0], r[1]], [r[2], r[1]], [r[0], r[3]], [r[2], r[3]]]; if (wide(r) > 50) l.push([mid(r)[0], r[1]], [mid(r)[0], r[3]]); if (deep(r) > 50) l.push([r[0], mid(r)[1]], [r[2], mid(r)[1]]); if (FAC(p)) for (const k of [0, 1]) { const L = r[k + 2] - r[k], n = Math.floor(L / 26); for (let i = 1; i < n; i++) for (const e of [1 - k, 3 - k]) l.push(k ? [r[e], r[1] + (L * i) / n] : [r[0] + (L * i) / n, r[e]]); }
      for (const q of l) { const su = q[0] === r[0] ? 1 : q[0] === r[2] ? -1 : 0, sv = q[1] === r[1] ? 1 : q[1] === r[3] ? -1 : 0, u = q[0] + su * 0.45, v = q[1] + sv * 0.45; if ((TRADE(p) || FAC(p)) && a.kind === 'lane' && v < 6) continue; if ((!su || pv(q[0] - su * 0.4, v)) && (!sv || pv(u, q[1] - sv * 0.4))) continue; if (out.lights.length > (FAC(p) ? 13 : 9) || (out.lights.length && p.room[1] - u < 1.2) || !clear([u - 0.4, v - 0.4, u + 0.4, v + 0.4]) || out.lights.some((o) => Math.hypot(o.u - u, o.v - v) < 21)) continue; const c = mid(r); out.lights.push({ u: r2(u), v: r2(v), to: [Math.sign(c[0] - u), Math.sign(c[1] - v)] }); static_.push([u - 0.4, v - 0.4, u + 0.4, v + 0.4]); } }
    // a gatehouse and its barriers
    const gh = p.lot.find((a) => a.kind === 'gatehouse'); if (gh && main) { const c = mid(gh.rect); prop({ t: 'gatehouse', u: c[0], v: c[1], along: true, len: Math.min(3.4, deep(gh.rect) - 0.3), w: Math.min(2.4, wide(gh.rect) - 0.3), h: 2.9, color: S.paint, gate: [main.u - main.w / 2, main.u + main.w / 2] }); }
    // planting: a row of one kind of shrub in the strips by the street, clear of the gates and the light
    const f = MB.buildings.frontFrame(lot), dry = /^(desert|dsw|lv|la-|sd-)/.test(MB.buildings.biomeIdOf(b, lot) || ''), kinds = dry ? [['potgrass', '#8a9660'], ['potbig', '#7a8a5a']] : p.jp ? [['potround', '#3f6034'], ['potround', '#4a6a38']] : [['potround', '#46653a'], ['potgrass', '#7a8a4a'], ['potbig', '#4a7038'], ['potcone', '#38583a']], kd = kinds[S.shrub % kinds.length];
    out.dry = dry; for (const q of out.greens) { const w = q.u1 - q.u0, d = q.v1 - q.v0; if (Math.min(w, d) < 1 || q.v0 > bl[1] + 1 || Math.max(w, d) < 4) continue; const al = d > w, L = al ? d : w; for (let s = 0.8; s < L - 1.6; ) { const e = Math.min(L - 0.8, s + 5 + rng() * 6); if (rng() < 0.62) { const m = (s + e) / 2; const run = al ? [(q.u0 + q.u1) / 2 - 0.5, q.v0 + s, (q.u0 + q.u1) / 2 + 0.5, q.v0 + e] : [q.u0 + s, q.v0, q.u0 + e, q.v0 + 1.5]; if (!p.lot.some((k) => k.kind === 'gatehouse' && over(k.rect, run)) && !busy.some((k) => over(k, run)) && !(FAC(p) && static_.some((k) => over(k, run)))) prop({ t: 'plants', u: al ? (q.u0 + q.u1) / 2 : q.u0 + m, v: al ? q.v0 + m : q.v0 + Math.min(d / 2, 0.9), along: al, len: al ? e - s : 0.95, w: al ? 0.95 : e - s, h: 0.75, color: kd[1], shape: kd[0], pitch: 0.95 }); } s = e + 1 + rng() * 2; } }
    void f;
    // fences: the plan's ring, open at the gates and where the building stands in it; the gate leaves slid back
    const style = 'chain-link', tall = p.jp ? 1.8 : 2.3, pen = (a, c) => { if (Math.hypot(a[0] - c[0], a[1] - c[1]) > 0.5) out.pens.push({ points: [out.world(a[0], a[1]), out.world(c[0], c[1])], style, height: tall }); };
    for (const s of p.fence || []) if (Math.hypot(s.a[0] - s.b[0], s.a[1] - s.b[1]) > 0.5) out.pens.push({ points: [out.world(s.a[0], s.a[1]), out.world(s.b[0], s.b[1])], style: FENCE[S.fence], height: tall }); // (a trade's yard: along the lot's edges)
    for (const r of p.fences) for (const [a, c] of [[[r[0], r[1]], [r[2], r[1]]], [[r[2], r[1]], [r[2], r[3]]], [[r[2], r[3]], [r[0], r[3]]], [[r[0], r[3]], [r[0], r[1]]]]) {
      const k = a[1] === c[1] ? 0 : 1, lo = Math.min(a[k], c[k]), hi = Math.max(a[k], c[k]), o = a[1 - k], cuts = []; if (!k && o < mid(r)[1]) for (const q of p.gates) cuts.push([q.u - q.w / 2, q.u + q.w / 2]);
      if (o > bl[1 - k] - 0.35 && o < bl[3 - k] + 0.35) cuts.push([bl[k] - 0.05, bl[k + 2] + 0.05]); if (!k && o > bl[1] - 0.3 && o < bl[3]) for (const q of p.lot) if (q.kind === 'walk' && q.rect[1] < o && q.rect[3] > o - 0.1 && q.rect[1] < bl[1]) cuts.push([q.rect[0], q.rect[2]]);
      cuts.sort((x, y) => x[0] - y[0]); let s = lo; const pt = (x) => (k ? [o, x] : [x, o]); for (const [x, y] of cuts.concat([[hi, hi]])) { if (x > s) pen(pt(s), pt(Math.min(x, hi))); s = Math.max(s, y); }
      if (!k && o < mid(r)[1]) for (const q of p.gates) { const g0 = q.u - q.w / 2, g1 = q.u + q.w / 2, dir = g0 - lo > hi - g1 ? -1 : 1, e = dir < 0 ? g0 : g1, e2 = Math.max(lo + 0.1, Math.min(hi - 0.1, e + dir * q.w)); if (Math.abs(e2 - e) > 2 && !over([Math.min(e, e2), o + 0.2, Math.max(e, e2), o + 0.4], bl)) pen([e, o + 0.28], [e2, o + 0.28]); }
    }
    return out;
  };
  // trees in what the plan leaves in planting: as large as the strip and the wall beside it let them be
  I.trees = (b) => {
    const p = plan(b), rng = MB.buildings.rng(b.seed | 0, 'industry-trees'), out = [], bl = p.building, ways = p.gates.map((q) => [q.u, q.w / 2]);
    for (const a of p.lot) { const r = a.rect, w = wide(r), d = deep(r); if (a.kind !== 'green' || Math.min(w, d) < 1.3 || Math.max(w, d) < 5) continue; const v = d > w, L = Math.max(w, d);
      for (let s = 2.5 + rng() * 2; s < L - 2; s += 7.5 + rng() * 4) { const m = v ? (r[0] - p.room[0] < 1 ? r[2] - 0.3 : p.room[1] - r[2] < 1 ? r[0] + 0.3 : mid(r)[0]) : r[1] < 1 ? r[3] - 0.3 : p.room[2] - r[3] < 1 ? r[1] + 0.3 : mid(r)[1], q = v ? [m, r[1] + s] : [r[0] + s, m], far = Math.max(bl[0] - q[0], q[0] - bl[2], bl[1] - q[1], q[1] - bl[3]), R = Math.min(3, far - 0.35, p.room[1] - q[0], q[0] - p.room[0], q[1], p.room[2] - q[1]); if (R < 1.15 || (q[1] < 14 && ways.some((g2) => Math.abs(g2[0] - q[0]) < g2[1] + 3)) || p.lot.some((k) => /unit row|gatehouse/.test(k.kind) && over(k.rect, [q[0] - R, q[1] - R, q[0] + R, q[1] + R]))) continue; if (rng() < 0.82) out.push({ u: q[0], v: q[1], r: R }); } }
    return out;
  };

  // ---- the yard drawn ---------------------------------------------------------------------------------------------------------
  const hash = (v) => { const s = Math.sin(v * 12.9898) * 43758.5453; return s - Math.floor(s); };
  I.yard = (K, y, b) => {
    const p = y.industry, S = y.look, { pave, solid, lamps, col, shade } = K, B = kit({ world: y.world, w3: K.w3 }), bl = p.building, z0 = K.z0, zG = z0 - p.lift, gz = K.gz, at = (u, v) => gz(y.world(u, v)), lod = (u, v) => { const q = y.world(u, v); return K.lod(q[0], -q[1]); }, sheet = K.sheet;
    const tar = shade(K.asphalt, S.dark ? 0.86 : 1), conc = shade(K.apron, [1, 0.94, 1.03, 0.97][S.lamp]), line = K.line, stone = col(y.dry ? 0xa8967a : 0x8e8a80), loose = TRADE(p) && p.yard ? [null, stone, shade(stone, 1.14), conc][S.rows] : null,  white = col(0xdcdad0), yellow = col(0xc9a227), black = col(0x1e1f21), steel = col(0x8b8e94), hard = (k) => HARD.test(k) || (S.hard && k === 'court'), under = (k) => (loose && k === 'lane' ? loose : hard(k) ? conc : tar);
    // the ground each part stands on; a concrete court's joints, a patch or two in the asphalt
    const front = y.gates.length ? 0.9 : 0.02, dm = y.seg ? MB.roads.dims(y.seg) : null, back0 = dm && dm.sidewalk > 0 && y.apron ? Math.max(-3, Math.min(0.02, dm.verge + dm.sidewalk - y.apron - 0.25)) : 0.02; // (back0: the sidewalk's own back edge)
    if (bl[1] < 0.4 && back0 < 0) sheet(p.room[0], p.room[1], back0, 0.02, conc, 0.066);
    for (const q of y.paved) { const v0 = q.v0 < 0.9 ? Math.max(/^(walk|carts|vending|forecourt)$/.test(q.kind) ? back0 : front, q.kind === 'court' || q.v0 > 0.02 ? q.v0 : -9) : q.v0; if (q.v1 - v0 < 0.05) continue; const k = loose && /^(lane|plot|back yard)$/.test(q.kind) ? (q.kind === 'plot' ? shade(loose, 0.94) : loose) : q.kind === 'forecourt' && q.v1 < 3 ? tar : q.kind === 'plot' ? (S.hard ? conc : tar) : q.kind === 'walk' ? shade(conc, 1.08) : q.kind === 'siding' ? stone : LOOSE.test(q.kind) ? (S.hard ? conc : S.shrub % 2 ? stone : tar) : hard(q.kind) ? conc : tar; sheet(q.u0, q.u1, v0, q.v1, k, 0.07);
      if (hard(q.kind) && q.u1 - q.u0 > 5) { const j = shade(conc, 0.84), nu = Math.round((q.u1 - q.u0) / 5.5), nv = Math.round((q.v1 - v0) / 5.5); for (let i = 1; i < nu; i++) { const u = q.u0 + ((q.u1 - q.u0) * i) / nu; sheet(u - 0.03, u + 0.03, v0, q.v1, j, 0.074); } for (let i = 1; i < nv; i++) { const v = v0 + ((q.v1 - v0) * i) / nv; sheet(q.u0, q.u1, v - 0.03, v + 0.03, j, 0.074); } }
      const A = (q.u1 - q.u0) * (q.v1 - v0); if (/court|lane|aisle/.test(q.kind) && A > 120) for (let i = 0, n = Math.min(4, Math.floor(A / 260)); i < n; i++) { const h1 = hash(q.u0 + i * 7.1 + q.v0), h2 = hash(q.v1 + i * 3.7), w = 1.6 + h1 * 2.6, d = 1.4 + h2 * 2.2, u = q.u0 + 0.4 + h2 * (q.u1 - q.u0 - w - 0.8), v = v0 + 0.4 + h1 * (q.v1 - v0 - d - 0.8); if (u > q.u0 && v > v0 && u + w < q.u1 && v + d < q.v1) sheet(u, u + w, v, v + d, shade(under(q.kind), 0.9), 0.076); } }
    if (y.dry) for (const q of y.greens) sheet(q.u0, q.u1, q.v0, q.v1, col(0xb09c7c), 0.05);
    // the ways in: across the sidewalk, down on to the yard
    for (const q of y.gates) { if (y.seg) K.gateway(q.u0, q.u1); else sheet(q.u0, q.u1, 0, 0.9, tar, 0.07); }
    // wear: where the trucks turn in, and back to each dock; an oil stain under where they stand
    const tread = (u0, v0, u1, v1, k, w) => { const v = Math.abs(v1 - v0) > Math.abs(u1 - u0), n = 5; for (let i = 0; i < n; i++) { const a = i / n, c = (i + 1) / n, sh = 0.8 + 0.17 * a, hw = (w / 2) * (1 + a * 0.4); if (v) sheet(u0 - hw, u0 + hw, Math.min(v0 + (v1 - v0) * a, v0 + (v1 - v0) * c), Math.max(v0 + (v1 - v0) * a, v0 + (v1 - v0) * c), shade(k, sh), 0.079); else sheet(Math.min(u0 + (u1 - u0) * a, u0 + (u1 - u0) * c), Math.max(u0 + (u1 - u0) * a, u0 + (u1 - u0) * c), v0 - hw, v0 + hw, shade(k, sh), 0.079); } };
    const base = (u, v) => { const q = y.paved.find((a) => u > a.u0 && u < a.u1 && v > a.v0 && v < a.v1); return q ? (hard(q.kind) ? conc : tar) : null; };
    for (const q of p.gates) { const a = y.paved.find((c) => /lane|court/.test(c.kind) && q.u > c.u0 && q.u < c.u1 && c.v0 < 2.2 && c.v1 > 2.4), e = a ? Math.min(a.v1, 22) : 0; if (a) for (const l of q.cars ? [0] : q.w > 7 ? [-q.w / 4, q.w / 4] : [0]) for (const o of [-0.95, 0.95]) tread(q.u + l + o, Math.max(1, a.v0 + 0.02), q.u + l + o, e, under(a.kind), 0.5); }
    for (const d of y.outer) if (d.spot && !y.ramps.some((q) => q.at[0] === d.at[0] && q.at[1] === d.at[1])) {
      const s = d.spot, k = d.face[1] ? 1 : 0, far = k ? (d.face[1] > 0 ? s[3] : s[1]) : d.face[0] > 0 ? s[2] : s[0], c = d.at[1 - k], w0 = d.at[k], g0 = base(...(k ? [c, w0 + d.face[1] * 2] : [w0 + d.face[0] * 2, c])); if (!g0) continue; const wk = shade(g0, 1);
      for (const o of [-0.95, 0.95]) k ? tread(c + o, w0 + d.face[1] * 0.3, c + o, far, wk, 0.45) : tread(w0 + d.face[0] * 0.3, c + o, far, c + o, wk, 0.45);
      for (const e of [-1.83, 1.83]) if (Math.abs(far - w0) > 5) k ? sheet(c + e - 0.05, c + e + 0.05, Math.min(w0, far), Math.max(w0, far), S.dark ? yellow : white, 0.083) : sheet(Math.min(w0, far), Math.max(w0, far), c + e - 0.05, c + e + 0.05, S.dark ? yellow : white, 0.083);
      const oz = hash(c + w0), e = w0 + d.face[k] * (3 + oz * 2); if (oz < 0.5) k ? sheet(c - 0.35, c + 0.3, e, e + 0.9, shade(g0, 0.7), 0.081) : sheet(e, e + 0.9, c - 0.35, c + 0.3, shade(g0, 0.7), 0.081);
    }
    // the lines of the rows; a stop line and hatching at the gates
    for (const a of p.lot) if (/stalls|row$/.test(a.kind) && a.kind !== 'unit row' && a.n) { const r = a.rect, v = a.along === 'v', L = v ? deep(r) : wide(r); for (let i = 0; i <= a.n; i++) { const s = Math.max(0.06, Math.min(L - 0.06, (L * i) / a.n)); if (v) sheet(r[0] + 0.1, r[2] - 0.1, r[1] + s - 0.05, r[1] + s + 0.05, line, 0.085); else sheet(r[0] + s - 0.05, r[0] + s + 0.05, r[1] + 0.1, r[3] - 0.1, line, 0.085); } }
    for (const q of y.ramps) { const [u0, v0, u1, v1] = q.rect; for (let i = 0; i < 4; i++) if (q.face[1]) { const e = (q.face[1] > 0 ? v1 : v0) + q.face[1] * (0.3 + i * 0.6); sheet(u0 + 0.3, u1 - 0.3, e, e + 0.22, yellow, 0.084); } else { const e = (q.face[0] > 0 ? u1 : u0) + q.face[0] * (0.3 + i * 0.6); sheet(e, e + 0.22, v0 + 0.3, v1 - 0.3, yellow, 0.084); } }
    for (const d of y.outer) dock(K, y, p, S, B, d, { z0, zG, lod, black, yellow, steel, white });
    for (const q of y.ramps) ramp(B, q, { solid, z0, zG, at, conc, yellow, steel });
    for (const m of p.marks || []) MB.trade3d.mark(K, B, m, S, { at, lod, steel, yellow, black, white, conc });
    for (const o of y.props) thing(K, y, S, B, o, { at, lod, steel, yellow, black, white });
    if (FAC(p)) F3().yard(K, B, p, y, { at, lod, steel, yellow, black, white, z0 });
    for (const a of p.lot) if (a.kind === 'siding') siding(K, y, B, a, at, lod); else if (a.kind === 'quay' || a.kind === 'apron') quay(K, p, B, a, at, lod, y);
    // lights on their poles: one head, two, a flat panel, or a hooded floodlight
    for (const l of y.lights) { const z = at(l.u, l.v), h = [9.5, 8.6, 10, 9][S.lamp], k = S.lamp === 1 ? col(0x4a4d50) : steel, n = S.lamp === 1 ? 2 : 1, s = l.to, L = lod(l.u, l.v); B.box(solid, l.u - 0.09, l.u + 0.09, l.v - 0.09, l.v + 0.09, z, z + h, k); B.box(L.near, l.u - 0.28, l.u + 0.28, l.v - 0.28, l.v + 0.28, z - 0.2, z + 0.75, shade(conc, 0.95)); for (let i = 0; i < n; i++) { const du = (i ? -s[0] : s[0]) * 0.55, dv = (i ? -s[1] : s[1]) * 0.55, u = l.u + du, v = l.v + dv, z1 = z + h, hw = S.lamp === 2 ? 0.42 : 0.3; B.box(solid, Math.min(l.u, u), Math.max(l.u, u) + 0.02, Math.min(l.v, v), Math.max(l.v, v) + 0.02, z1 - 0.07, z1 - 0.02, k); B.box(solid, u - hw, u + hw, v - 0.24, v + 0.24, z1 - 0.06, z1 + (S.lamp === 3 ? 0.18 : 0.06), S.lamp === 1 ? k : col(0xcfd2d6)); B.box(lamps, u - hw + 0.06, u + hw - 0.06, v - 0.18, v + 0.18, z1 - 0.075, z1 - 0.062, [1, 1, 1]); } }
    // the leaves of the units' yard and so on are fences (js/furniture.js yardFences)
  };

  // the light they throw on the ground at night (js/view3d.js lampSpots): the poles' heads, and the lamp over each dock
  // (a factory has more of them: each weaker, its wall lights spread as wide as a pole's, and all light the walls up to one
  // height. With a height to each kind, the light on a long wall ended in waves)
  I.lamps = (y) => (FAC(y.industry) ? evenly(y) : one(y));
  const evenly = (y) => { const T = [9.5, 8.6, 10, 9][y.look.lamp]; const L = one(y), big = L.filter((l) => !l.dock);
    // (a door's own lamp, where a pole or floodlight reaches the same wall: weaker, and up to the same height)
    return L.map((l) => Object.assign(l, l.flood ? { H: 8.6, e: 0.4, top: T } : !l.dock ? { e: 0.8, top: T } : big.some((o) => Math.hypot(o.u - l.u, o.v - l.v) < 19) ? { e: 0.26, top: T } : { e: 0.36 })); };
  const one = (y) => y.lights.map((l) => ({ u: l.u + l.to[0] * 2.5, v: l.v + l.to[1] * 2.5, H: [9.5, 8.6, 10, 9][y.look.lamp], k: [0.95, 0.97, 1], e: TRADE(y.industry) ? 1 : 1.5 })).concat(y.outer.filter((d) => !/rail|quay|trash/.test(d.use)).map((d) => ({ u: d.at[0] + d.face[0] * 1.1, v: d.at[1] + d.face[1] * 1.1, H: 3.2, k: [1, 0.93, 0.78], e: 0.55, dock: true }))).concat(I.doorLamps(y.industry).map((d) => ({ u: d.at[0] + d.face[0] * 1.1, v: d.at[1] + d.face[1] * 1.1, H: 3.4, k: [1, 0.93, 0.78], e: 0.55, dock: true }))).concat(I.floods(y.industry).map((d) => ({ u: d.at[0] + d.face[0] * 3.4, v: d.at[1] + d.face[1] * 3.4, H: d.h, k: [0.95, 0.97, 1], e: 0.75, flood: true })));
  // (a trade's yard: floodlights up on the shop's walls that look on it, one to about 15 m)
  I.floods = (p) => { if (!(TRADE(p) && p.yard) && !(FAC(p) && !p.city)) return []; const b = p.building, h = FAC(p) ? (p.high < 7.5 ? p.high - 0.4 : Math.min(8.5, p.high - 2.7)) : Math.min(5.6, p.high ? p.high - 0.5 : 5), out = []; // (a factory's: clear of the glass under its eaves)
    for (const [face, x0, x1, at] of [[[0, 1], b[0], b[2], b[3]], [[-1, 0], b[1], b[3], b[0]], [[1, 0], b[1], b[3], b[2]]]) { const k = face[1] ? 0 : 1, n = Math.max(1, Math.round((x1 - x0) / 15)), pt = (s, o) => (k ? [at + face[0] * o, s] : [s, at + face[1] * o]); for (let i = 0; i < n; i++) { let s = x0 + ((x1 - x0) * (i + 0.5)) / n; for (const d of p.floors[0].docks) if (d.use === 'big' && d.face[0] === face[0] && d.face[1] === face[1]) { const c = d.at[k ? 1 : 0], e = d.w / 2 + 1; if (Math.abs(s - c) < e) s = s < c ? c - e : c + e; } if (s < x0 + 0.4 || s > x1 - 0.4) continue; if (p.lot.some((a) => /^(lane|court|plot|walk|back yard)$/.test(a.kind) && holds(a.rect, pt(s, 1.6)))) out.push({ at: pt(s, 0), face, h: r2(h) }); } } return out; };
  // (a trade shop's: one over the first of its big doors on each side, one by the counter's)
  I.doorLamps = (p) => { if (FAC(p)) return p.floors[0].doors.filter((d) => d.leads[1] === 'out'); if (!TRADE(p)) return []; const l = p.floors[0].doors.filter((d) => d.leads[1] === 'out' && d.kind !== 'steel'), seen = new Set(); return l.filter((d, i) => { const k = d.kind + d.face.join(), n = l.slice(0, i).filter((q) => q.kind + q.face.join() === k).length; if (seen.has(k) && n % 2) return false; seen.add(k); return true; }); };
  // a dock from outside: the seal or shelter round its door, bumpers, the leveler's lip, its lights, posts either side
  function dock(K, y, p, S, B, d, C) {
    const { col, shade } = K, L = C.lod(d.at[0] + d.face[0], d.at[1] + d.face[1]), N = L.near, Q = B.beside(d.at, d.face), hw = (/ramp|drive/.test(d.use) ? 3 : d.w) / 2, fh = p.high, h = dockH(d, fh), z = C.z0, both = (f) => f(K.solid), rub = C.black, grey = col(0x3a3c3f), up = p.lift > 0 && !/ramp|drive|rail|quay/.test(d.use);
    if (/rail|quay/.test(d.use)) { both((G) => Q.box(G, -hw - 0.5, hw + 0.5, 0.02, 0.1, z + h + 0.02, z + h + 0.14, C.steel)); return; }
    const lamp = (s, zz) => { Q.box(N, s - 0.03, s + 0.03, 0, 0.7, zz - 0.02, zz + 0.03, C.steel); Q.box(N, s - 0.14, s + 0.14, 0.6, 0.86, zz - 0.1, zz + 0.09, C.steel); Q.box(K.lamps, s - 0.1, s + 0.1, 0.64, 0.82, zz - 0.112, zz - 0.102, [1, 1, 1]); };
    if (!up) { // (at the ground: posts to keep trucks off the frame, a small hood)
      for (const e of [-hw - 0.35, hw + 0.35]) { const g = p.lift > 0 ? z : C.zG; Q.box(N, e - 0.09, e + 0.09, 0.3, 0.48, g - (p.lift > 0 ? 0.3 : 0.2), g + 1.05, C.yellow); }
      if (h + 0.6 < fh) both((G) => Q.box(G, -hw - 0.3, hw + 0.3, 0, S.dock === 3 ? 1.1 : 0.55, z + h + 0.2, z + h + 0.32, S.dark ? grey : shade(col(S.paint), 0.9))); lamp(hw + 0.55, z + h + 0.1 > z + fh - 0.3 ? z + fh - 0.5 : z + h + 0.1); return; }
    const o = S.dock, t = 0.36;
    if (o === 0) { both((G) => { for (const e of [-1, 1]) Q.box(G, e > 0 ? hw - 0.06 : -hw - t, e > 0 ? hw + t : -hw + 0.06, 0, 0.42, z - 0.15, z + h + 0.05, rub); Q.box(G, -hw - t, hw + t, 0, 0.42, z + h - 0.02, z + h + 0.4, rub); }); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) Q.box(N, e * (hw + 0.14) - 0.1, e * (hw + 0.14) + 0.1, 0.42, 0.435, z + 0.2 + i * 0.66, z + 0.55 + i * 0.66, i % 2 ? shade(rub, 1.5) : C.yellow); }
    else if (o === 1) { const k = S.dark ? col(0x4a5a6a) : grey, e2 = hw + 0.45; both((G) => { for (const e of [-1, 1]) Q.box(G, Math.min(e * e2, e * (e2 - 0.06)), Math.max(e * e2, e * (e2 - 0.06)), 0, 0.62, z - 0.1, z + h + 0.55, k); Q.box(G, -e2, e2, 0, 0.62, z + h + 0.49, z + h + 0.55, k); }); for (const e of [-1, 1]) Q.box(N, Math.min(e * e2, e * (hw - 0.22)), Math.max(e * e2, e * (hw - 0.22)), 0.58, 0.61, z - 0.1, z + h + 0.5, rub); Q.box(N, -e2, e2, 0.58, 0.61, z + h - 0.35, z + h + 0.5, rub); for (const e of [-1, 1]) Q.box(N, e * (hw - 0.05) - 0.05, e * (hw - 0.05) + 0.05, 0.61, 0.62, z + 0.3, z + h - 0.4, C.white); }
    else if (o === 2) { const k = col(0x4c5054); both((G) => { for (const e of [-1, 1]) Q.box(G, e > 0 ? hw + 0.02 : -hw - 0.42, e > 0 ? hw + 0.42 : -hw - 0.02, 0, 0.5, z - 0.12, z + h + 0.02, k); Q.box(G, -hw - 0.42, hw + 0.42, 0, 0.55, z + h + 0.02, z + h + 0.55, k); }); for (let i = 0; i < 7; i++) for (const e of [-1, 1]) Q.box(N, e * (hw + 0.22) - 0.23, e * (hw + 0.22) + 0.23, 0.05, 0.53, z + i * (h / 7), z + i * (h / 7) + 0.03, shade(k, 0.7)); for (let i = 0; i < 6; i++) { const s = -hw - 0.3 + ((2 * hw + 0.6) * i) / 5; Q.box(N, s - 0.015, s + 0.015, 0.05, 0.57, z + h + 0.03, z + h + 0.56, shade(k, 0.7)); } }
    else { both((G) => { Q.box(G, -1.84, 1.84, 0, 1.9, z + h + 0.75, z + h + 0.9, S.dark ? grey : shade(col(S.paint), 0.85)); for (const e of [-1, 1]) Q.box(G, e > 0 ? hw - 0.05 : -hw - 0.26, e > 0 ? hw + 0.26 : -hw + 0.05, 0, 0.32, z - 0.15, z + h, rub); }); Q.box(N, -hw - 0.26, hw + 0.26, 0, 0.32, z + h, z + h + 0.28, rub); for (const e of [-1.7, 1.7]) Q.box(N, e - 0.04, e + 0.04, 0, 1.85, z + h + 0.62, z + h + 0.75, C.steel); }
    for (const e of [-1, 1]) Q.box(N, e * 0.95 - 0.14, e * 0.95 + 0.14, 0, 0.14, z - 0.52, z - 0.06, rub); // bumpers
    Q.box(N, -0.92, 0.92, 0, 0.24, z - 0.09, z - 0.02, C.steel); Q.box(N, -0.92, 0.92, 0, 0.03, z - 0.62, z - 0.09, shade(C.steel, 0.55)); // the leveler's lip, its pit
    lamp(hw + 0.78, z + h - 0.35); Q.box(N, -hw - 0.86, -hw - 0.66, 0, 0.12, z + 1.25, z + 1.7, grey); Q.box(N, -hw - 0.81, -hw - 0.71, 0.12, 0.125, z + 1.52, z + 1.63, hash(d.at[0] + d.at[1]) < 0.5 ? col(0xb8322a) : col(0x2f8a4a)); Q.box(N, -hw - 0.81, -hw - 0.71, 0.12, 0.125, z + 1.32, z + 1.43, col(0x2a2c2e));
  }
  // the ramp outside a drive-in door: a slope between two low walls, a rail on each
  function ramp(B, q, C) {
    const Q = B.beside(q.at, q.face), G = C.solid, hw = 1.75, top = C.z0 - 0.01, e = Q.uv(0, q.L), zb = C.at(e[0], e[1]) + 0.05, L = q.L; B.skin(G, Q.P(-hw, 0.6, top), Q.P(hw, 0.6, top), Q.P(hw, L, zb), Q.P(-hw, L, zb), C.conc, Q.P(0, 1, zb - 3)); Q.box(G, -hw, hw, 0, 0.62, zb - 0.6, top, C.conc);
    for (const s of [-1, 1]) { const a = s * hw, c = s * (hw + 0.16), lo = Math.min(a, c), hi = Math.max(a, c); const inn = Q.P((lo + hi) / 2, L / 2, zb - 0.3); for (const x of [lo, hi]) B.skin(G, Q.P(x, 0, zb - 0.5), Q.P(x, L, zb - 0.5), Q.P(x, L, zb + 0.18), Q.P(x, 0, top + 0.18), C.conc, inn); B.skin(G, Q.P(lo, 0, top + 0.18), Q.P(hi, 0, top + 0.18), Q.P(hi, L, zb + 0.18), Q.P(lo, L, zb + 0.18), C.conc, inn); B.skin(G, Q.P(lo, L, zb - 0.5), Q.P(hi, L, zb - 0.5), Q.P(hi, L, zb + 0.18), Q.P(lo, L, zb + 0.18), C.conc, inn);
      const m = s * (hw + 0.08), n = Math.max(2, Math.round(L / 1.8)); for (let i = 0; i <= n; i++) { const o = 0.05 + ((L - 0.1) * i) / n, z = top + ((zb - top) * Math.max(0, o - 0.6)) / (L - 0.6); Q.box(G, m - 0.025, m + 0.025, o - 0.025, o + 0.025, z, z + 1.05, C.yellow); } for (const h of [0.6, 1.03]) B.both(G, Q.P(m, 0.05, top + h), Q.P(m, L - 0.05, zb + h), Q.P(m, L - 0.05, zb + h - 0.05), Q.P(m, 0.05, top + h - 0.05), C.yellow); }
  }
  // what stands about: the yard's own vehicles turned the way they stand, and the things only these places have
  function thing(K, y, S, B, o, C) {
    const { col, shade } = K, n = o.nose || (o.along ? [0, 1] : [1, 0]), z = C.at(o.u, o.v), k = col(o.color), q = [o.u - (n[0] * o.len) / 2, o.v - (n[1] * o.len) / 2], Q = B.beside(q, n), tyre = col(0x232426), dark = col(0x2a2c2e);
    if ((TRADE(y.industry) || MB.trade3d.has(o.t)) && MB.trade3d.thing(K, y, S, B, o, C, { n, z, k, Q })) return;
    if (o.nose && /^(car|van|box-truck|jptruck)$/.test(o.t)) {
      // (its own frame: the front of it along +v)
      const s = [n[1], -n[0]], c = o.t === 'jptruck' ? q : [o.u, o.v], world = o.t === 'jptruck' ? (u, v) => y.world(c[0] + s[0] * u - n[0] * v, c[1] + s[1] * u - n[1] * v) : (u, v) => y.world(c[0] + s[0] * u + n[0] * v, c[1] + s[1] * u + n[1] * v), a = world(0, 0), e = world(0, 1), ang = Math.atan2(-(e[0] - a[0]), -(e[1] - a[1]));
      if (o.t === 'jptruck') K.jpTruck(K.solid, { wall: { v: 0.5 }, world }, { u: 0, len: o.len, kind: o.kind, color: o.color, cab: o.cab }, ang); else { let hit = K.gz; void hit; const own = o.t === 'car'; /* (a car keeps its own u, v: what kind of car it is comes from them) */ K.prop({ world: own ? (u, v) => world(u - o.u, v - o.v) : world, plan: null }, Object.assign({}, o, { u: own ? o.u : 0, v: own ? o.v : 0, along: true, nose: undefined, face: undefined }), ang); } return;
    }
    const L = C.lod(o.u, o.v), N = L.near, both = (f) => f(K.solid), len = o.len, hw = o.w / 2; // (both: what looks the same near and far goes in with the lot's own, one mesh for all of it)
    if (o.t === 'semi') { Q.box(K.solid, -1.28, 1.28, 0, len, z + 1.22, z + 4.05, k); for (const [a, c] of [[1.6, 2.6], [2.9, 3.9]]) Q.box(K.solid, -1.22, 1.22, a, c, z + 0.05, z + 1.05, tyre); Q.box(N, -1.1, 1.1, 0.1, 0.2, z + 0.5, z + 0.62, dark); for (const e of [-1, 1]) Q.box(N, e * 0.95 - 0.04, e * 0.95 + 0.04, 0.12, 0.2, z + 0.55, z + 1.22, dark); Q.box(N, -1, 1, 0.8, 4.3, z + 1, z + 1.22, dark); for (const e of [-0.9, 0.9]) Q.box(K.solid, e - 0.07, e + 0.07, len - 2.9, len - 2.76, z, z + 1.22, col(0x55585c)); for (const e of [-1, 1]) Q.box(N, e * 1.29 - 0.01, e * 1.29 + 0.01, 0.05, len - 0.05, z + 1.22, z + 1.34, shade(k, 0.75)); for (let i = 1; i < 11; i++) for (const e of [-1, 1]) Q.box(N, e * 1.285 - 0.006, e * 1.285 + 0.006, (len * i) / 11 - 0.02, (len * i) / 11 + 0.02, z + 1.34, z + 4, shade(k, 0.93)); return; }
    if (o.t === 'compactor') { both((G) => { Q.box(G, -hw, hw, 1.5, len, z + 0.25, z + 2.5, k); Q.box(G, -hw * 0.85, hw * 0.85, 0, 1.5, z + 0.15, z + 1.5, shade(k, 0.8)); }); Q.box(N, -hw * 0.95, hw * 0.95, 0, 1.2, z + 1.5, z + 2.3, shade(k, 0.9)); Q.box(N, -hw * 0.75, hw * 0.75, 0.1, 1.1, z + 2.3, z + 2.32, C.black); for (let i = 0; i < 6; i++) for (const e of [-1, 1]) Q.box(N, e * hw - 0.05, e * hw + 0.05, 1.7 + i * 0.75, 1.82 + i * 0.75, z + 0.3, z + 2.45, shade(k, 0.88)); for (const e of [-1, 1]) Q.box(N, e * 0.6 - 0.08, e * 0.6 + 0.08, 0, len, z, z + 0.25, C.black); Q.box(N, hw, hw + 0.3, 0.3, 0.8, z + 0.6, z + 1.5, C.steel); return; }
    if (o.t === 'transformer') { B.box(N, o.u - 1, o.u + 1, o.v - 0.9, o.v + 0.9, z - 0.2, z + 0.16, col(0xa9a69d)); B.box(K.solid, o.u - 0.8, o.u + 0.8, o.v - 0.7, o.v + 0.45, z + 0.16, z + 1.45, k); B.box(K.solid, o.u - 0.84, o.u + 0.84, o.v - 0.74, o.v + 0.5, z + 1.45, z + 1.55, shade(k, 1.1)); for (let i = 0; i < 8; i++) B.box(N, o.u - 0.66 + i * 0.18, o.u - 0.61 + i * 0.18, o.v + 0.45, o.v + 0.72, z + 0.35, z + 1.3, shade(k, 0.85)); B.box(N, o.u - 0.01, o.u + 0.01, o.v - 0.715, o.v - 0.7, z + 0.25, z + 1.4, shade(k, 0.6)); for (const e of [-1.15, 1.15]) B.box(N, o.u + e - 0.08, o.u + e + 0.08, o.v - 1.05, o.v - 0.89, z - 0.1, z + 1, C.yellow); return; }
    if (o.t === 'gascage') { B.box(L.far, o.u - 0.9, o.u + 0.9, o.v - 0.42, o.v + 0.42, z, z + 1.7, k); for (const a of [-0.88, 0, 0.88]) for (const e of [-0.4, 0.4]) B.box(N, o.u + a - 0.025, o.u + a + 0.025, o.v + e - 0.025, o.v + e + 0.025, z, z + 1.7, k); for (const h of [0.08, 0.86, 1.68]) B.box(N, o.u - 0.9, o.u + 0.9, o.v - 0.42, o.v + 0.42, z + h, z + h + 0.03, k); for (let i = 0; i < 19; i++) for (const e of [-0.41, 0.41]) B.box(N, o.u - 0.9 + i * 0.1 - 0.005, o.u - 0.9 + i * 0.1 + 0.005, o.v + e - 0.005, o.v + e + 0.005, z + 0.1, z + 1.68, shade(k, 0.8)); for (let i = 0; i < 6; i++) for (const h of [0.11, 0.89]) { if (hash(o.u + i + h) < 0.25) continue; const c = y.world(o.u - 0.72 + (i % 6) * 0.29, o.v); K.cyl(N, c[0], c[1], z + h, z + h + 0.6, 0.13, 8, col(0xd8d6ce), col(0xc4c2ba)); } return; }
    if (o.t === 'rollcage') { B.box(L.far, o.u - 0.35, o.u + 0.35, o.v - 0.35, o.v + 0.35, z + 0.1, z + 1.6, shade(k, 0.9)); const a = 0.4, c = 0.32, full = hash(o.u * 3 + o.v) < 0.45; B.box(N, o.u - a, o.u + a, o.v - c, o.v + c, z + 0.14, z + 0.18, k); for (const i of [-a, a]) for (const j of [-c, c]) { B.box(N, o.u + i - 0.015, o.u + i + 0.015, o.v + j - 0.015, o.v + j + 0.015, z + 0.1, z + 1.7, k); B.box(N, o.u + i * 0.85 - 0.05, o.u + i * 0.85 + 0.05, o.v + j * 0.8 - 0.02, o.v + j * 0.8 + 0.02, z, z + 0.11, C.black); } for (let i = 0; i < 6; i++) for (const s of [-a, a]) B.box(N, o.u + s - 0.006, o.u + s + 0.006, o.v - c, o.v + c, z + 0.4 + i * 0.25, z + 0.415 + i * 0.25, k); B.box(N, o.u - a, o.u + a, o.v + c - 0.01, o.v + c + 0.01, z + 1.66, z + 1.7, k); if (full) for (let i = 0; i < 4; i++) B.box(N, o.u - a + 0.05 + (i % 2) * 0.36, o.u - a + 0.38 + (i % 2) * 0.36, o.v - c + 0.05, o.v + c - 0.05, z + 0.19 + Math.floor(i / 2) * 0.42, z + 0.58 + Math.floor(i / 2) * 0.42, i % 3 ? col(0xb89a6a) : col(0xa8875a)); return; }
    if (o.t === 'gatehouse') return booth(K, y, S, B, o, C, z, L);
    if (o.t === 'fuelisland') { // two pumps on an island, the tank in its low wall behind them, a flat roof over the pumps
      const v = o.along, X = (a, c, a2, c2, za, zb, kk, G) => (v ? B.box(G || N, o.u + c, o.u + c2, o.v + a, o.v + a2, za, zb, kk) : B.box(G || N, o.u + a, o.u + a2, o.v + c, o.v + c2, za, zb, kk)), hl = len / 2, cc = col(0xa9a69d); both((G) => { X(-hl + 0.2, -0.55, hl - 3, 0.55, z, z + 0.2, cc, G); X(-hl, -Math.min(2.6, hw), hl - 2.8, Math.min(2.6, hw), z + 4.3, z + 4.65, S.dark ? col(0x33363a) : k, G); X(hl - 2.4, -Math.min(2.4, hw), hl, Math.min(2.4, hw), z, z + 1.9, col(0xdcdad2), G); }); for (const a of [-hl + 0.9, hl - 3.6]) X(a - 0.12, -0.12, a + 0.12, 0.12, z + 0.2, z + 4.3, C.steel); for (const a of [-hl + 1.9, hl - 4.6]) { X(a - 0.4, -0.28, a + 0.4, 0.28, z + 0.2, z + 1.95, col(0xe6e4dc)); X(a - 0.41, -0.29, a + 0.41, 0.29, z + 0.2, z + 0.75, k); X(a - 0.25, -0.292, a + 0.25, 0.292, z + 1.35, z + 1.7, C.black); X(a + 0.4, -0.1, a + 0.52, 0.1, z + 0.9, z + 1.4, C.black); } for (const a of [-hl + 0.1, hl - 2.75]) for (const c of [-0.45, 0.45]) X(a - 0.09, c - 0.09, a + 0.09, c + 0.09, z, z + 1.1, C.yellow); return; }
    if (o.t === 'truckwash') { const v = o.along, hl = len / 2, w = Math.min(hw, 2.5), X = (a, c, a2, c2, za, zb, kk, G) => (v ? B.box(G || N, o.u + c, o.u + c2, o.v + a, o.v + a2, za, zb, kk) : B.box(G || N, o.u + a, o.u + a2, o.v + c, o.v + c2, za, zb, kk)); both((G) => { for (const a of [-hl * 0.5, hl * 0.5]) { for (const c of [-w, w]) X(a - 0.12, c - 0.12, a + 0.12, c + 0.12, z, z + 4.7, C.steel, G); X(a - 0.12, -w, a + 0.12, w, z + 4.5, z + 4.75, C.steel, G); } }); for (const c of [-w + 0.75, w - 0.75]) { const q2 = v ? y.world(o.u + c, o.v) : y.world(o.u, o.v + c); K.cyl(N, q2[0], q2[1], z + 0.4, z + 4.2, 0.5, 10, k, shade(k, 0.8)); K.cyl(N, q2[0], q2[1], z + 4.2, z + 4.6, 0.07, 6, C.steel, C.steel); } X(-hl * 0.5, -w - 0.06, hl * 0.5, -w + 0.02, z + 0.3, z + 0.42, C.steel); X(-hl * 0.5, w - 0.02, hl * 0.5, w + 0.06, z + 0.3, z + 0.42, C.steel); X(-hl + 0.2, -0.3, hl - 0.2, 0.3, z + 0.075, z + 0.09, C.black); X(hl * 0.5 + 0.3, w - 0.9, hl * 0.5 + 1.5, w + 0.1, z, z + 1.7, col(0xc4c6c4)); return; }
    if (o.t === 'pallets' && FAC(y.industry)) MB.trade3d.thing(K, y, S, B, Object.assign({}, o, { t: 'f-load', seed: Math.round(o.u * 97 + o.v * 31) }), C, { n, z, k, Q });
    K.prop(y, o.t === 'pallets' ? Object.assign({}, o, { fine: N }) : o, B.ang); // (fine: a pallet's boards and blocks, near the camera only)
  }
  // the guard's booth by the gate, in four kinds, and a striped arm over each lane, up
  function booth(K, y, S, B, o, C, z, L) {
    const { col, shade } = K, N = L.near, w = o.w / 2, l = o.len / 2, k = col(o.color), kind = S.booth, wall = [col(0xe2e0d8), col(0x8a4f3e), k, col(0xc9ccca)][kind], fr = col(0x3a3d40), glass = col(0x2a3a46), zf = z + 0.16;
    for (const G of [K.solid]) { B.box(G, o.u - w, o.u + w, o.v - l, o.v + l, z - 0.2, zf, col(0xa9a69d)); B.box(G, o.u - w + 0.12, o.u + w - 0.12, o.v - l + 0.12, o.v + l - 0.12, zf, zf + (kind === 3 ? 0.6 : 1), wall); B.box(G, o.u - w + 0.16, o.u + w - 0.16, o.v - l + 0.16, o.v + l - 0.16, zf + (kind === 3 ? 0.6 : 1), zf + 2.2, glass); const e = kind === 0 ? 0.45 : 0.15; B.box(G, o.u - w - e + 0.12, o.u + w + e - 0.12, o.v - l - e + 0.12, o.v + l + e - 0.12, zf + 2.2, zf + (kind === 1 ? 2.35 : 2.45), kind === 2 ? shade(k, 0.8) : kind === 1 ? wall : fr); }
    for (const a of [-1, 1]) for (const c of [-1, -0.33, 0.33, 1]) B.box(N, o.u + a * (w - 0.15) - 0.04, o.u + a * (w - 0.15) + 0.04, o.v + c * (l - 0.15) - 0.04, o.v + c * (l - 0.15) + 0.04, zf, zf + 2.2, kind === 1 ? wall : fr); if (kind === 1) { const P = (a, c, h) => B.P(o.u + a, o.v + c, zf + h), r = col(0x4a4f55); B.both(N, P(-w - 0.15, -l - 0.15, 2.35), P(w + 0.15, -l - 0.15, 2.35), P(w * 0.1, 0, 3.2), P(-w * 0.1, 0, 3.2), r); B.both(N, P(-w - 0.15, l + 0.15, 2.35), P(w + 0.15, l + 0.15, 2.35), P(w * 0.1, 0, 3.2), P(-w * 0.1, 0, 3.2), r); for (const s of [-1, 1]) B.both(N, P(s * (w + 0.15), -l - 0.15, 2.35), P(s * (w + 0.15), l + 0.15, 2.35), P(s * w * 0.1, 0, 3.2), P(s * w * 0.1, 0, 3.2), shade(r, 0.9)); }
    for (const c of [-1, 1]) B.box(N, o.u - w - 0.35, o.u - w - 0.15, o.v + c * (l + 0.3) - 0.1, o.v + c * (l + 0.3) + 0.1, z - 0.1, z + 1.05, C.yellow);
    // the arms: from the posts at each side of the gate, standing up at a slant
    const [g0, g1] = o.gate, v = o.v + l * 0.4, len = Math.max(2.4, (g1 - g0) / 2 - 0.3); for (const [u, s] of [[g0 + 0.3, 1], [g1 - 0.3, -1]]) { const zz = C.at(u, v); B.box(K.solid, u - 0.18, u + 0.18, v - 0.16, v + 0.16, zz - 0.05, zz + 1.1, S.booth % 2 ? C.yellow : col(0xd8d6ce)); const n = 7, a = 1.18; for (let i = 0; i < n; i++) { const t0 = (len * i) / n, t1 = (len * (i + 1)) / n, P = (t, d) => B.P(u + s * (t * Math.cos(a) - d * Math.sin(a) * 0), v, zz + 0.95 + t * Math.sin(a) + d); B.both(N, P(t0, 0), P(t1, 0), P(t1, 0.24), P(t0, 0.24), i % 2 ? col(0xb8322a) : col(0xe8e6de)); } }
  }
  // rails along the platform to the lot's edge, a bumper where they stop
  function siding(K, y, B, a, at, lod) {
    const { col, shade, solid } = K, r = a.rect, v = mid(r)[1], rail = col(0x6f6258), tie = col(0x5a4636), step = 8; for (let u = r[0]; u < r[2] - 0.1; u += step) { const e = Math.min(r[2], u + step), z = at((u + e) / 2, v) + 0.1, L = lod((u + e) / 2, v); for (const o of [-0.75, 0.75]) B.box(solid, u, e, v + o - 0.035, v + o + 0.035, z, z + 0.16, rail); for (let t = u + 0.3; t < e; t += 0.6) B.box(solid, t - 0.11, t + 0.11, v - 1.25, v + 1.25, z - 0.06, z + 0.03, shade(tie, 0.9 + 0.2 * hash(t))); }
    for (const [u, s] of [[r[0] + 0.5, 1], [r[2] - 0.5, -1]]) { const z = at(u, v) + 0.1, N = lod(u, v).near; for (const o of [-0.75, 0.75]) B.box(N, Math.min(u, u + s * 0.25), Math.max(u, u + s * 0.25), v + o - 0.1, v + o + 0.1, z, z + 1.05, col(0x3a3d40)); B.box(N, u - 0.15, u + 0.3, v - 1.2, v + 1.2, z + 0.8, z + 1.1, col(0xb8322a)); }
  }
  // a quay's edge: a timber along it, bollards to tie up to
  function quay(K, p, B, a, at, lod, y) {
    const { col, solid } = K, r = a.rect, bl = p.building, wood = col(0x6a5238), iron = col(0x26282b), edge = []; if (a.kind === 'quay' || r[1] >= bl[3] - 0.1) edge.push([[r[0], r[3] - 0.3], [r[2], r[3] - 0.3]]); if (a.kind === 'apron' && wide(r) < deep(r)) { const u = r[0] < bl[0] ? r[0] + 0.3 : r[2] - 0.3; edge.push([[u, r[1] + 1], [u, r[3]]]); }
    for (const [s, e] of edge) { const v = s[0] === e[0], L = v ? e[1] - s[1] : e[0] - s[0]; for (let t = 0; t < L - 0.2; t += 6) { const t1 = Math.min(L, t + 6), z = at(...(v ? [s[0], s[1] + (t + t1) / 2] : [s[0] + (t + t1) / 2, s[1]])); if (v) B.box(solid, s[0] - 0.13, s[0] + 0.13, s[1] + t + 0.05, s[1] + t1 - 0.05, z, z + 0.28, wood); else B.box(solid, s[0] + t + 0.05, s[0] + t1 - 0.05, s[1] - 0.13, s[1] + 0.13, z, z + 0.28, wood); }
      const n = Math.max(1, Math.round(L / 9)); for (let i = 0; i < n; i++) { const t = (L * (i + 0.5)) / n, u = v ? s[0] + (s[0] < mid(bl)[0] ? 0.6 : -0.6) : s[0] + t, w = v ? s[1] + t : s[1] - 0.6; if (a.fit && a.fit.some((f) => holds(f, [u, w], 0.4))) continue; const z = at(u, w), q = y.world(u, w), N = lod(u, w); K.cyl(solid, q[0], q[1], z, z + 0.55, 0.17, 8, iron, iron); K.cyl(N.near, q[0], q[1], z + 0.55, z + 0.72, 0.26, 8, iron, iron); } }
  }
})(typeof window !== 'undefined' ? window : globalThis);
