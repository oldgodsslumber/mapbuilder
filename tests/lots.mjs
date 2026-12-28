// The outside of a place, laid out by js/lot-carve.js: on every size of lot what comes out keeps the rules
// (js/lot-rules.js), checked here from the areas alone; the same seed gives the same lot.
//   node tests/lots.mjs [--part 1/6 (every sixth lot: the parts can run side by side)]
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), load = (f) => import(pathToFileURL(path.join(ROOT, f)).href);
await load('js/lot-rules.js'); await load('js/lot-carve.js');
const Q = globalThis.MB.lotRules, L = globalThis.MB.lotCarve, over = (a, b, e = 0.05) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
let bad = 0; const check = (name, ok, more) => { if (!ok) bad++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + JSON.stringify(more).slice(0, 500)}`); };
const wrong = {}, note = (k, at) => (wrong[k] = wrong[k] || []).push(at), lay = new Set();
const pa = process.argv.indexOf('--part'), PART = pa > 0 ? process.argv[pa + 1].split('/').map((v, i) => +v - (i ? 0 : 1)) : [0, 1];
const tables = [0, 0]; let job = 0, n = 0, none = [], lost = 0, slow = 0, asked = 0;
// [w, d of the building, the least and the most of its lot]
const SIZE = { fastfood: [12, 15, 29, 34, 50, 50], donut: [11, 10, 30, 34, 46, 46], convenience: [18, 13, 30, 34, 50, 50], restaurant: [15, 14, 27, 34, 52, 54], strip: [60, 17, 32, 42, 90, 64], office: [30, 20, 42, 46, 80, 70] };
for (const kind of Object.keys(Q.KINDS)) for (const look of ['suburban', 'colonial', 'urban']) for (let W = SIZE[kind] ? SIZE[kind][2] : kind === 'bank' ? 24 : 34; W <= (SIZE[kind] ? SIZE[kind][4] : 62); W += SIZE[kind] && SIZE[kind][4] > 60 ? 11 : 5) for (let D = SIZE[kind] ? SIZE[kind][3] : kind === 'bank' ? 26 : 36; D <= (SIZE[kind] ? SIZE[kind][5] : 56); D += 6) for (const dr of Q.KINDS[kind].must ? [1] : Q.KINDS[kind].lanes ? [1, 0] : [0]) {
  if (job++ % PART[1] !== PART[0]) continue;
  const big = kind === 'pharmacy', z = SIZE[kind], w = z ? Math.min(z[0], kind === 'strip' ? W - 4 : W * 0.6) : Math.min(big ? 24 : 14, W * 0.42), d = z ? z[1] : Math.min(big ? 20 : 13, D * 0.4), o = { W, D, kind, w, d, door: w * 0.4, back: w * 0.55, look, drive: dr ? { at: Math.max(d * 0.3, d - 5.5), lanes: big ? 1 : 1 + (W % 3) } : null }, at = `${kind} ${look} ${W}x${D}${dr ? ' drive-up' : ''}`, t = Date.now(), p = L.carve(o, { seed: W * 7 + D });
  slow = Math.max(slow, Date.now() - t); n++; asked += dr;
  if (!p) { none.push(at); continue; }
  if (p.lost) { lost++; if (kind !== 'bank' || D > 26) note('room for a drive-up, and none', at); }
  if (n % 5 === 0 && JSON.stringify(p) !== JSON.stringify(L.carve(o, { seed: W * 7 + D }))) note('the same seed, another lot', at);
  lay.add(p.layout);
  const B = p.building, of = (k) => p.areas.filter((a) => a.kind === k), lane = of('drive-up lane')[0], walk = of('front walk')[0], bins = of('dumpsters')[0], load2 = of('loading')[0];
  for (const a of p.areas) if (a.rect[0] < -0.01 || a.rect[1] < -0.01 || a.rect[2] > W + 0.01 || a.rect[3] > D + 0.01) note('off the lot: ' + a.kind, at);
  for (const a of p.areas) if (a.kind !== 'building' && over(a.rect, B)) note(a.kind + ' under the building', at);
  for (const s of p.stalls) for (const k of ['aisle', 'one-way drive', 'bypass', 'driveway', 'drive-up lane', 'dumpsters', 'loading', 'front walk', 'path']) if (of(k).some((a) => over(a.rect, s.rect))) note('a stall on the ' + k, at);
  for (const s of p.stalls) if (p.stalls.some((z) => z !== s && over(z.rect, s.rect))) note('stalls on each other', at);
  if (p.stalls.length < Q.KINDS[kind].least) note('too few stalls', at);
  if (!p.stalls.some((s) => s.accessible)) note('no accessible stall', at);
  if (dr && !p.lost) {
    if (!lane) note('no lane', at);
    else {
      const hi = p.lane.side === 'hi', gap = hi ? lane.rect[0] - B[2] : B[0] - lane.rect[2];
      if (gap < 0 || gap > 0.5) note('the lane is not at the window wall', at);
      if (p.lane.at < lane.rect[1] || p.lane.at > lane.rect[3]) note('the lane does not pass the window', at);
      if (p.lane.dir !== (hi ? 1 : -1)) note("the window is on the passenger's side", at);
      if (p.waiting < Q.KINDS[kind].wait[1]) note('too few waiting', at);
      if (over(lane.rect, walk.rect) || of('path').some((a) => over(a.rect, lane.rect))) note('people cross the lane', at);
    }
  }
  if (!bins) note('no dumpsters', at); else if (bins.rect[1] < B[1]) note('dumpsters at the front', at);
  for (const a of of('patio')) if (p.stalls.some((s) => over(s.rect, a.rect)) || !of('front walk').some((q) => Math.abs(q.rect[3] - a.rect[1]) < 0.1 && q.rect[0] < a.rect[0] + 0.1 && q.rect[2] > a.rect[2] - 0.1)) note('a patio cars park on or nobody walks to', at);
  if (kind === 'restaurant' && W >= 42) tables[of('patio').length ? 1 : 0]++;
  if (Q.KINDS[kind].load === true && !load2) note('no loading', at); else if (load2 && load2.rect[1] < B[1]) note('loading at the front', at);
  if (p.cuts.length > Q.CUT.most) note('too many driveways', at);
}
check('every lot keeps every rule', !Object.keys(wrong).length, Object.fromEntries(Object.entries(wrong).map(([k, l]) => [k, [l.length, ...l.slice(0, 2)]])));
check('every lot comes out as something', !none.length, [none.length, ...none.slice(0, 6)]);
check('a drive-up is lost only on the shallowest bank lots', !wrong['room for a drive-up, and none'], { lost, asked });
check('parking in front, beside and behind all come up', lay.size === 3, [...lay]);
check('most restaurants on a wide lot have tables outside', tables[1] > tables[0], tables);
check('no lot takes 2 seconds', slow < 2000, slow);
console.log(`${n} lots, the slowest ${slow} ms, ${lost} of ${asked} with no room for a drive-up`);
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
