// A town hall's grounds (js/town-carve.js) on lots of every size and shape, each of its three sizes: all of it on the lot,
// nothing on top of anything else, every car able to back out, parking behind wherever there is room.
import fs from 'node:fs'; import vm from 'node:vm';
const w = { MB: {} }; w.window = w; for (const f of ['lot-rules', 'town-carve']) vm.runInNewContext(fs.readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8'), w); const C = w.MB.townCarve;
let bad = 0; const check = (n, ok, x) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : '  -> ' + JSON.stringify(x))); };
const inP = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; }, over = (a, b, e = 0.05) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
const tally = { all: 0, none: 0, cars: 0, flag: 0, memorial: 0 }, wrong = [];
for (const [W, D] of [[24.6, 18.2], [30, 19.6], [36, 21]]) for (const wide of [W + 3, W + 9, W + 16, W + 24, W + 50]) for (const deep of [D + 10, D + 18, D + 27, D + 40]) for (const skew of [0, 5]) for (const way of [1, -1]) {
  const lot = [[0, 0], [wide, 0], [wide - (way < 0 ? skew : 0), deep], [way > 0 ? skew : 0, deep]], B = [0, 0, W, D], o = { lot, building: [B], door: [W / 2, -0.5], street: [[[-60, -5], [wide + 60, -5]]], half: 4.7 }, at = C.spot(o); tally.all++;
  if (!at) { tally.none++; if (!skew) wrong.push([[W, wide, deep], 'no place on the lot']); continue; } const g = C.carve({ ...o, building: [[at[0], at[1], at[0] + W, at[1] + D]], door: [W / 2 + at[0], at[1] - 0.5] }), say = (why, x) => wrong.push([[W, wide, deep, skew * way], why, x]), of = (k) => g.areas.filter((a) => a.kind === k);
  if (g.stalls.length) tally.cars++; if (of('flagpole').length) tally.flag++; if (of('memorial').length) tally.memorial++;
  for (const a of g.areas) if (!/driveway|path/.test(a.kind)) for (const [i, j] of [[0, 1], [2, 1], [2, 3], [0, 3]]) if (!inP(lot, a.rect[i] + (i ? -0.02 : 0.02), a.rect[j] + (j > 1 ? -0.02 : 0.02))) say('off the lot', a);
  for (const a of g.areas) if (a.kind !== 'building') for (const b of of('building')) if (over(a.rect, b.rect)) say('on the building', a);
  for (const a of [...of('driveway'), ...of('aisle')]) for (const b of g.areas) if (/lawn|front walk|side walk|flagpole|memorial|parking|dumpsters/.test(b.kind) && over(a.rect, b.rect)) say('in the way of a car', [a, b]);
  for (const a of [...of('flagpole'), ...of('memorial')]) for (const b of [...of('front walk'), ...of('path')]) if (over(a.rect, b.rect)) say('on the walk', [a, b]);
  g.stalls.forEach((s, i) => { g.stalls.slice(i + 1).forEach((q) => { if (over(s.rect, q.rect)) say('two stalls in one', [s, q]); }); for (const a of of('dumpsters')) if (over(s.rect, a.rect)) say('a stall on the bins', s); const v = s.rect[1] - 3, u = (s.rect[0] + s.rect[2]) / 2; if (!of('aisle').some((a) => u > a.rect[0] && u < a.rect[2] && v > a.rect[1] && v < a.rect[3])) say('no aisle to back into', s); });
  if (!of('path').length) say('no walk to the street', g.problems); if (wide >= W + 9 && deep >= D + 27 && !skew && (g.stalls.length < 6 || g.stalls.filter((s) => s.accessible).length !== 1)) say('room to park, but', g.stalls.length);
}
console.log(JSON.stringify(tally)); check('the grounds are sound on every lot', !wrong.length, wrong.slice(0, 6)); check('nearly every one has its flag and its memorial', tally.flag > (tally.all - tally.none) * 0.8 && tally.memorial > (tally.all - tally.none) * 0.7, tally);
console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
