// A fire station's grounds (js/fire-carve.js) on lots of every size and shape, the engine bays on either side: all of it on
// the lot, nothing on top of anything else, the apron clear, every car able to back out, a gate into the training yard.
import fs from 'node:fs'; import vm from 'node:vm';
const w = { MB: {} }; w.window = w; for (const f of ['lot-rules', 'fire-carve']) vm.runInNewContext(fs.readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8'), w); const C = w.MB.fireCarve;
let bad = 0; const check = (n, ok, x) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : '  -> ' + JSON.stringify(x))); };
const inP = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; }, over = (a, b, e = 0.05) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
const tally = { all: 0, yard: 0, cars: 0, none: 0 }, wrong = [];
for (const wide of [54, 58, 62, 70, 90, 120]) for (const deep of [30, 40, 48, 58, 70, 100]) for (const skew of [0, 6]) for (const side of [1, -1]) {
  const fr = (r) => (side > 0 ? r : [50 - r[2], r[1], 50 - r[0], r[3]]), lot = [[0, 0], [wide, 0], [wide - skew, deep], [skew, deep]], M = fr([21.6, 0, 49.6, 20]), bay = fr([4.6, 0, 21.6, 20]), tower = fr([0, 0, 4.6, 4.6]), o = { lot, building: [M, bay, tower], main: M, bay, door: [side > 0 ? 31.6 : 18.4, -0.5], street: [[[-60, -6], [wide + 60, -6]]], half: 5 }, at = C.spot(o); tally.all++;
  if (!at) { tally.none++; continue; } const mv = (r) => [r[0] + at[0], r[1] + at[1], r[2] + at[0], r[3] + at[1]], g = C.carve({ ...o, building: o.building.map(mv), main: mv(M), bay: mv(bay), door: [o.door[0] + at[0], o.door[1] + at[1]] }), say = (why, x) => wrong.push([[wide, deep, skew, side], why, x]);
  const of = (k) => g.areas.filter((a) => a.kind === k); if (of('training yard').length) tally.yard++; if (g.stalls.length) tally.cars++;
  for (const a of g.areas) if (!/driveway|path|flagpole|sign/.test(a.kind)) for (const [i, j] of [[0, 1], [2, 1], [2, 3], [0, 3]]) if (!inP(lot, a.rect[i] + (i ? -0.02 : 0.02), a.rect[j] + (j > 1 ? -0.02 : 0.02))) say('off the lot', a);
  for (const a of g.areas) if (a.kind !== 'building') for (const b of of('building')) if (over(a.rect, b.rect)) say('on the building', a);
  for (const a of of('apron').concat(of('driveway'))) for (const b of g.areas) if (/lawn|front walk|flagpole|sign|parking|dumpsters|training yard/.test(b.kind) && over(a.rect, b.rect)) say('in the way of the engines', b);
  g.stalls.forEach((s, i) => { g.stalls.slice(i + 1).forEach((q) => { if (over(s.rect, q.rect)) say('two stalls in one', [s, q]); }); for (const k of ['side walk', 'dumpsters', 'training yard']) for (const a of of(k)) if (over(s.rect, a.rect)) say('a stall on the ' + k, [s, a]); const v = s.rect[1] - 3, u = (s.rect[0] + s.rect[2]) / 2; if (!of('aisle').some((a) => u > a.rect[0] && u < a.rect[2] && v > a.rect[1] && v < a.rect[3])) say('no aisle to back into', s); });
  for (const l of g.fences) for (const p of l) if (!inP(lot, p[0], p[1])) say('a fence off the lot', p); if (of('training yard').length && !g.gate) say('no gate', 0);
  if (wide >= 62 && deep >= 70 && !skew && g.problems.length) say('room for it all, but', g.problems); if (!of('apron').length) say('no way out', g.problems);
}
console.log(JSON.stringify(tally)); check('the grounds are sound on every lot', !wrong.length, wrong.slice(0, 6)); check('most lots get a training yard or places for the crew', tally.yard + tally.cars > tally.all * 0.7, tally);
console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
