// The insides of the farm buildings laid out (js/barn-carve.js by js/barn-rules.js): every kind, every size, every layout,
// several seeds. What each building looks like outside (its doors and windows) was read from the app itself:
// tests/data/barn-outsides.json. Node only.
//   node tests/barn-plans.mjs [kind] [--seeds n] [--tell]     what has to hold
//   (the sheets: node tests/lib-barn-sheets.mjs <out folder>)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), only = args[0] && !args[0].startsWith('--') ? args[0] : null, tell = args.includes('--tell'), N = args.includes('--seeds') ? +args[args.indexOf('--seeds') + 1] : 4;
for (const f of ['farm-rules', 'barn-rules', 'barn-carve']) (0, eval)(fs.readFileSync(path.join(ROOT, 'js', f + '.js'), 'utf8'));
const { barnRules: Q, barnCarve: L, farmRules: F } = globalThis.MB, seen = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/data/barn-outsides.json'), 'utf8')), r1 = (v) => Math.round(v * 10) / 10;

// ---- the buildings: those read from the app, and every size of js/farm-rules.js by Q.outside
const JP = /^(ok|rj)/, cases = [], lean = (o) => (!o.west ? [null] : o.old ? [[{ side: 'left', w: 5.2, y0: 1, y1: o.D - 1 }, { side: 'right', w: 5.2, y0: 1, y1: o.D - 1 }]] : ['left', 'right'].map((side) => [{ side, w: 3.6, y0: 0, y1: o.D }]));
const add = (o) => { for (const l of lean(o)) cases.push(l ? Object.assign({}, o, { lean: l }) : o); };
for (const s of seen) { if (s.kind === 'leanto') continue; const kind = s.kind === 'road' ? Q.ROAD[s.type] : s.farm === 'dairy' && s.kind === 'barn' ? 'dairybarn' : s.kind, farm = s.farm || Q.FARMOF[s.type]; add(Object.assign({}, s, { kind, farm, fh: s.fh || Q.HIGH[kind], ridge: s.ridge || 'x', west: s.look === 'west', jp: JP.test(s.type), from: 'app' })); }
const Y = F.YARD, have = (o) => cases.some((c) => c.kind === o.kind && c.farm === o.farm && c.W === o.W && c.D === o.D);
const made = (kind, farm, W, D, look, fh, roof, more) => { const o = Object.assign({ kind, farm, W, D, look, fh, roof, ridge: kind === 'barn' || kind === 'dairybarn' ? 'y' : 'x' }, more, { from: 'rule' }); Object.assign(o, Q.outside(o)); if (!have(o)) add(o); };
for (const [farm, T] of Object.entries(F.FARMS)) for (const y of T.yard) {
  const k = Array.isArray(y) ? y[0] : y, west = !!T.west, looks = west ? ['west'] : ['classic', 'dairy', 'steel'];
  if (k === 'barn') for (const [W, D] of Y.barn.size) made('barn', farm, west ? W - 3.6 : W, D, west ? 'west' : looks[D % 2], west ? 6 : 6.2, D % 2 ? 'gable' : 'gambrel', { west });
  if (k === 'dairybarn') for (const [W, D] of Y.dairybarn.size) made('dairybarn', farm, W, D, 'dairy', 6.2, 'gambrel');
  if (k === 'shed') for (const [W, D] of Y.shed.size) made('shed', farm, W, D, T.jp ? 'steel' : looks[(W + D) % 3], 4.7, 'gable', { jp: !!T.jp });
  if (['workshop', 'coldstore', 'milkhouse', 'potting'].includes(k)) for (const [W, D] of Y[k].size) made(k, farm, W, D, k === 'coldstore' ? 'steel' : west ? 'west' : looks[W % 3], Q.HIGH[k], 'gable');
}
let bad = 0; const say = (ok, t, more) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, more && !ok ? more : ''); };

// ---- the outside said in js/barn-rules.js is the one the app draws
{ const off = []; for (const s of seen) { if (['road', 'leanto', 'oldrice'].includes(s.kind) || s.old) continue; const e = Q.outside(s), near = (a, b) => a.wall === b.wall && ['x', 'w', 'h', 'z'].every((q) => Math.abs((a[q] || 0) - (b[q] || 0)) < 0.12); for (const k of ['doors', 'windows']) if (e[k].length !== s[k].length || !e[k].every((a) => s[k].some((b) => near(a, b)))) off.push(`${s.kind} ${s.W}x${s.D} ${s.look} ${k}`); } say(!off.length, `doors and windows are where the app draws them (${seen.filter((s) => !['road', 'leanto', 'oldrice'].includes(s.kind) && !s.old).length} outsides)`, off.slice(0, 6)); }

// ---- a finished plan walked again from what it says, apart from the carve's own check (cells of 0.15, a person 0.6 wide)
function walked(o, p) {
  const C = 0.15, x0 = Math.min(0, ...(o.lean || []).map((v) => (v.side === 'left' ? -v.w : 0))), x1 = Math.max(o.W, ...(o.lean || []).map((v) => (v.side === 'right' ? o.W + v.w : 0))), bad = [], big = (r, m) => [r[0] - m, r[1] - m, r[2] + m, r[3] + m], hit = (r, x, y) => x > r[0] && x < r[2] && y > r[1] && y < r[3], box = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])];
  const go = (solid, floor, from) => { const nx = Math.round((x1 - x0) / C), ny = Math.round(o.D / C), at = (i, j) => [x0 + (i + 0.5) * C, (j + 0.5) * C], ok = new Uint8Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [x, y] = at(i, j); ok[j * nx + i] = floor.some((r) => hit(r, x, y)) && !solid.some((r) => hit(r, x, y)) ? 1 : 0; } const q = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (ok[j * nx + i] === 1 && from.some((r) => hit(r, ...at(i, j)))) { ok[j * nx + i] = 2; q.push([i, j]); } while (q.length) { const [i, j] = q.pop(); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (a >= 0 && b >= 0 && a < nx && b < ny && ok[b * nx + a] === 1) { ok[b * nx + a] = 2; q.push([a, b]); } } return (r) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (ok[j * nx + i] === 2 && hit(r, ...at(i, j))) return true; return false; }; };
  const M = 0.22, walls = p.walls.flatMap((w) => (!w.gate ? [box(w.a, w.b)] : w.gateX ? [box(w.a, [w.gate[0], w.a[1]]), box([w.gate[1], w.a[1]], w.b)] : [box(w.a, [w.a[0], w.gate[0]]), box([w.a[0], w.gate[1]], w.b)])).map((r) => big(r, M)), solid = walls.concat(p.fits.filter((f) => !f.flat).map((f) => big(f.rect, f.k === 'stair' ? 0 : M)), p.places.filter((q) => !q.animal).map((q) => big(q.rect, M)));
  const reach = go(solid, [[0, 0, o.W, o.D], ...(o.lean || []).map((v) => (v.side === 'left' ? [-v.w, v.y0, 0.01, v.y1] : [o.W - 0.01, v.y0, o.W + v.w, v.y1]))], o.doors.map((d) => { const e = d.w / 2 - 0.35; return d.wall === 'front' ? [d.x - e, 0, d.x + e, 0.6] : d.wall === 'back' ? [d.x - e, o.D - 0.6, d.x + e, o.D] : d.wall === 'left' ? [0, d.x - e, 0.6, d.x + e] : [o.W - 0.6, d.x - e, o.W, d.x + e]; }));
  for (const a of p.areas) if (!reach(a.rect) && !(p.fits.some((f) => f.rect[0] >= a.rect[0] - 0.1 && f.rect[2] <= a.rect[2] + 0.1 && f.rect[1] >= a.rect[1] - 0.1 && f.rect[3] <= a.rect[3] + 0.1) && reach(big(a.rect, 0.5))) && !(a.kind === 'cows' && reach(big(a.rect, 0.45)))) bad.push('walk: ' + (a.label || a.kind));
  for (const f of p.fits) if (f.k !== 'stair' && !Q.THINGS[f.k]) bad.push('no such thing: ' + f.k);
  if (p.loft) { const l = p.loft, st = p.stair, up = go(l.fits.map((f) => big(f.rect, M)).concat(st.landing ? [st.rect] : []), l.floors, [st.landing || big(st.rect, 0.4)]); for (const a of l.areas) if (!up(a.rect)) bad.push('walk, loft: ' + a.label); if (l.stage && !up(big(l.stage.ladder, 0.5))) bad.push('walk, loft: hay door'); if (l.head[0] < 0 || l.head[1] < Q.LOFT.ridge) bad.push('loft too low'); }
  else if (['barn', 'dairybarn', 'haybarn', 'rangehay'].includes(o.kind)) bad.push('no loft'); return bad;
}
{ const lost = new Set(), T = Q.THINGS, see = (l) => (l || []).forEach((k) => { if (!T[k]) lost.add(k); }); for (const a of Object.values(Q.AREAS)) { see(a.first); see(a.walls); if (a.stack) see([a.stack]); } for (const l of Object.values(Q.ROOMS)) for (const r of l) { see(r.first); see(r.walls); if (r.isle) see([r.isle[0]]); if (r.room) { see(r.room.first); see(r.room.walls); } } for (const b of Object.values(Q.BAYS)) { see(b.first); see(b.walls); } for (const b of Object.values(Q.BARNS)) for (const k of [...b.rooms, ...b.stock]) if (!Q.AREAS[k]) lost.add(k); for (const m of Object.values(Q.MOW)) see([m[0]]); say(!lost.size, 'every thing and area named in js/barn-rules.js is there', [...lost]);
  const o = cases.find((c) => c.kind === 'barn' && c.W === 14), p = L.carve(o, { seed: 5, layout: 0, loft: 0 }); p.fits.push({ k: 'hay', rect: [0, 2, o.W, 3] }, { k: 'hay', rect: [0, o.D - 3, o.W, o.D - 2] }); say(walked(o, p).length > 0, 'the second walk does notice a barn shut off by hay'); }

// ---- every layout of every building
const tally = {}, sum = {}, sigs = {}; let n = 0; const t0 = Date.now();
for (const o of cases) { if (only && o.kind !== only) continue; const list = Q.LAYOUTS[o.kind === 'shed' && o.jp ? 'shedjp' : o.kind];
  for (let l = 0; l < list.length; l++) for (let s = 1; s <= N; s++) {
    const opt = { seed: s * 31 + l, layout: l, loft: (s + l) % 4 }, p = L.carve(o, opt); n++; const t = (tally[o.kind] = tally[o.kind] || { n: 0, bad: 0, why: {}, left: 0, patch: 0, bare: 0, loft: 0, sizes: new Set() }), e = p.problems.concat(walked(o, p)); if (s === 1 && JSON.stringify(p) !== JSON.stringify(L.carve(o, opt))) e.push('not the same twice');
    t.n++; t.sizes.add(o.W + 'x' + o.D); if (p.loft) t.loft++; t.left = Math.max(t.left, p.left); t.patch = Math.max(t.patch, p.patch); t.bare = Math.max(t.bare, p.bare); if (e.length) { t.bad++; for (const q of e) { const k = tell ? `${list[l]} ${o.farm} ${o.W}x${o.D}: ${q}` : q; t.why[k] = (t.why[k] || 0) + 1; } }
    (sigs[o.kind] = sigs[o.kind] || new Set()).add(p.layout + '|' + p.areas.map((a) => a.kind).join() + '|' + p.fits.length);
  } }
for (const [k, t] of Object.entries(tally)) { if (t.bad) bad++; console.log(t.bad ? 'FAIL' : 'PASS', k.padEnd(12), `${t.n} plans, ${t.sizes.size} sizes, ${sigs[k].size} different; loft in ${t.loft}; most unused ${Math.round(t.left * 1000) / 10}%, open patch ${r1(t.patch)} m, bare wall ${r1(t.bare)} m`, t.bad ? `${t.bad} bad: ` + Object.entries(t.why).sort((a, b) => b[1] - a[1]).slice(0, tell ? 40 : 6).map((q) => `${q[1]}x ${q[0]}`).join('; ') : ''); }
console.log(`${n} plans in ${Math.round((Date.now() - t0) / 1000)} s; limits: unused ${Q.LEFT * 100}%, open patch ${Q.PATCH} m, bare wall ${Q.BARE} m`); console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
