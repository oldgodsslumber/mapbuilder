// The grounds of factories, utilities, depots and docks with their furniture on them (js/out-pieces.js), without a browser: every
// type on the lots of its own packs; each piece fits the room its plan gives it, stands on the lot, out of the building, off the
// others, out of the way of the doors, and is the same the second time.   node tests/out-pieces.mjs [part of a type id] [how many a street] [--shard k/n]
import { app, street } from './app-node.mjs'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const SH = (() => { const i = process.argv.indexOf('--shard'); return i < 0 ? [0, 1] : process.argv.splice(i, 2)[1].split('/').map(Number); })();
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), src = fs.readFileSync(path.join(ROOT, 'js/furnish-worker.js'), 'utf8'), cat = src.match(/const CATALOG = \[([^\]]+)/)[1].match(/'[^']+'/g).map((s) => `js/${s.slice(1, -1)}.js`);
const { MB, fail } = await app(['js/meshkit.js', 'js/furnish-materials.js', 'js/furnish.js', 'js/furnish-floors.js', ...cat]); let bad = 0; if (fail.length) { console.log('did not load:', fail.join('; ')); bad++; }
const B = MB.buildings, IP = MB.industryPlan, OP = MB.outPieces, only = process.argv[2], N = +process.argv[3] || 6, T0 = MB.doc.newWorld('w').styleLibrary.buildingTypes, over = (a, c, e = 0.05) => a[0] < c[2] - e && a[2] > c[0] + e && a[1] < c[3] - e && a[3] > c[1] + e, kinds = {}; let all = 0, stood = 0;
for (const t in OP.REAL) for (const q of [OP.REAL[t]({ t, h: 2, look: 0, w: 7, len: 6, seed: 1, color: '#888888' }, { seed: 1 })].flat()) { if (q && !MB.furnish.families[q.family]) { bad++; console.log('FAIL', t, 'has no family', q.family); } }
const ids = [...new Set(['factoryRules', 'utilityRules'].flatMap((r) => Object.keys(MB[r].TYPES)))].filter((id) => !only || id.includes(only));
for (const [k, id] of ids.entries()) {
  if (k % SH[1] !== SH[0]) continue; const T = T0.find((t) => t.id === id), why = {}, say = (s) => (why[s] = (why[s] || 0) + 1); let n = 0; if (!T) { bad++; console.log('FAIL', id, 'no such type'); continue; }
  for (const f of T.fills.filter((f, i, l) => l.findIndex((q) => q.biome === f.biome) === i).slice(0, 2)) for (const [b, lot] of street(MB, id, f, N)) {
    const p = IP.of(b); if (!p) continue; n++; all++; const F = B.frontFrame(lot), rm = MB.lotPlan.roomOf(lot.polygon.map(F.local), F.len), y = MB.furniture.yard(b); OP.lost = null;
    const box = (u, v, a, c) => [u - a, v - c, u + a, v + c], P = y.props.map((o) => { const up = o.along || o.t === 'plants'; return { t: o.t, r: box(o.u, o.v, (up ? o.w : o.len) / 2, (up ? o.len : o.w) / 2) }; }), l = OP.pieces(b);
    const W = l.map((q) => { const t = Math.abs(Math.sin(q.a)) > 0.7; return { t: q.spec.family, z: q.z || 0, h: q.spec.h, r: box(q.u, q.v, (t ? q.spec.d : q.spec.w) / 2, (t ? q.spec.w : q.spec.d) / 2) }; }); stood += l.length; for (const q of l) kinds[q.spec.family] = (kinds[q.spec.family] || 0) + 1;
    for (const q of OP.lost || []) say(`does not fit: ${q[1]} for ${q[0]}, room ${q[2]} x ${q[3]}, least ${q[4]} x ${q[5]}`); if (y.props.some(OP.takes)) say('drawn twice'); if (JSON.stringify(OP.pieces(b)) !== JSON.stringify(l)) say('others the second time');
    for (const [i, o] of W.entries()) { if (o.r[0] < rm[0] - 0.15 || o.r[2] > rm[1] + 0.15 || o.r[1] < -0.15 || o.r[3] > rm[2] + 0.15) say(`a ${o.t} off the lot`); if (p.shell.some((q) => q.from === 1 && over(o.r, q.rect, 0.12))) say(`a ${o.t} in the building`); for (const c of [...P, ...W.slice(i + 1)]) if (over(o.r, c.r, 0.12) && ((o.z || 0) < (c.z || 0) + (c.h || 99) - 0.02 && (c.z || 0) < (o.z || 0) + (o.h || 99) - 0.02)) say(`a ${o.t} in a ${c.t}`); }
    for (const d of p.floors[0].doors) if (d.leads[1] === 'out') { const h = d.w / 2, q = d.face[1] ? box(d.at[0], d.at[1] + d.face[1] * 0.8, h, 0.6) : box(d.at[0] + d.face[0] * 0.8, d.at[1], 0.6, h); for (const o of W) if (over(o.r, q)) say(`a ${o.t} before a ${d.kind} door`); }
  }
  if (!n) say('no plan on any lot'); const l = Object.entries(why); if (l.length) { bad++; console.log('FAIL', id, `${n}:`, l.sort((a, b) => b[1] - a[1]).slice(0, only ? 40 : 6).map(([a, c]) => `${a} (${c})`).join('; ')); }
}
console.log(`${all} places, ${stood} pieces:`, Object.entries(kinds).map((e) => e.join(' ')).join(', ') || 'none'); console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
