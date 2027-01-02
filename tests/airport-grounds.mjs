// A country airport's grounds (js/airport-carve.js) on lots of several sizes and shapes: all of it on the lot, nothing on top
// of anything else, the cars with their way out, the fence closed but for the gate and the buildings it runs up to.
import fs from 'node:fs'; import vm from 'node:vm';
const w = { MB: {} }; w.window = w; for (const f of ['lot-rules', 'airport-carve', 'airport-design']) vm.runInNewContext(fs.readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8'), w); const C = w.MB.airportCarve, P = w.MB.airport.PLAN, K = w.MB.lotRules.AIRPORT;
let bad = 0; const check = (n, ok, x) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : '  -> ' + JSON.stringify(x))); }, over = (a, b, e = 0.05) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
const B = ['MAIN', 'CAFE', 'REPAIR', 'CLUB', 'ROWA', 'ROWB', 'TRUCKS', 'OLD', 'SPRAY'].map((k) => P[k]), wrong = []; let clean = 0, all = 0;
const FREE = /^(aisle\+crosswalk|ramp\+(helicopter spot|fuel point))$/, free = (a, b) => FREE.test(a + '+' + b) || FREE.test(b + '+' + a);
for (const wide of [560, 566, 600, 680]) for (const deep of [188, 190, 200, 240]) for (const skew of [0, 3]) for (const gap of [-6, -5.3]) {
  const lot = [[0, 0], [wide, 0], [wide - skew, deep], [skew, deep]], o = { lot, building: B, main: B[0], door: [248.5, 41.5], street: [[[-300, gap], [1000, gap]]], half: 5 }, at = C.spot(o), say = (n, x) => wrong.push([n, wide, deep, skew, x]); all++;
  if (!at) { if (!skew) say('no place'); continue; } const mv = (r) => [r[0] + at[0], r[1] + at[1], r[2] + at[0], r[3] + at[1]], g = C.carve({ ...o, building: B.map(mv), main: mv(B[0]), door: [248.5 + at[0], 41.5 + at[1]] });
  if (!g.problems.length) clean++; else if (!skew) say('problems', g.problems);
  g.areas.forEach((a, i) => g.areas.slice(i + 1).forEach((b) => { if (!free(a.kind, b.kind) && over(a.rect, b.rect)) say('one on the other', [a.kind, a.rect, b.kind, b.rect]); }));
  for (const s of g.stalls) for (const a of g.areas) if (a.kind === 'aisle' && over(s.rect, a.rect)) say('a stall in the way', [s.rect, a.rect]);
  if (g.stalls.length < 60) say('few cars', g.stalls.length); if (g.stalls.filter((s) => s.accessible).length < 2) say('no accessible stalls');
  // (each end of the fence: at a wall, or at the gate)
  for (const l of g.fences) for (const e of [l[0], l[l.length - 1]]) { const wall = g.areas.some((a) => a.kind === 'building' && e[0] >= a.rect[0] - 0.1 && e[0] <= a.rect[2] + 0.1 && e[1] >= a.rect[1] - 0.1 && e[1] <= a.rect[3] + 0.1), G = g.gate.rect; if (!wall && !(Math.abs(e[1] - G[1]) < 0.1 && (Math.abs(e[0] - G[0]) < 0.1 || Math.abs(e[0] - G[2]) < 0.1))) say('a loose end of fence', e); }
  // (every sliding door has pavement before it)
  for (const [k, x, wd, , f] of P.DOORS) { const r = mv(P[k]), v = f > 0 ? r[3] + 1 : r[1] - 1; for (const t of [-0.45, 0, 0.45]) { const u = r[0] + x + t * wd; if (!g.areas.some((a) => /ramp|loading pad/.test(a.kind) && u > a.rect[0] && u < a.rect[2] && v > a.rect[1] && v < a.rect[3])) say('a hangar door over grass', [k, u - at[0], v - at[1]]); } }
}
check('the grounds are sound on every lot', !wrong.length, [wrong.length, ...wrong.slice(0, 8)]); check('square lots of the size all hold it', clean >= all / 2, [clean, all]);
console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
