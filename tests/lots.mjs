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
let job = 0, n = 0, none = [], lost = 0, slow = 0, asked = 0;
for (const kind of Object.keys(Q.KINDS)) for (const look of ['suburban', 'colonial', 'urban']) for (let W = kind === 'bank' ? 24 : 34; W <= 62; W += 5) for (let D = kind === 'bank' ? 26 : 36; D <= 56; D += 6) for (const dr of [1, 0]) {
  if (job++ % PART[1] !== PART[0]) continue;
  const big = kind === 'pharmacy', w = Math.min(big ? 24 : 14, W * 0.42), d = Math.min(big ? 20 : 13, D * 0.4), o = { W, D, kind, w, d, door: w * 0.4, back: w * 0.55, look, drive: dr ? { at: Math.max(d * 0.3, d - 5.5), lanes: big ? 1 : 1 + (W % 3) } : null }, at = `${kind} ${look} ${W}x${D}${dr ? ' drive-up' : ''}`, t = Date.now(), p = L.carve(o, { seed: W * 7 + D });
  slow = Math.max(slow, Date.now() - t); n++; asked += dr;
  if (!p) { none.push(at); continue; }
  if (p.lost) lost++;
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
  if (Q.KINDS[kind].load && !load2) note('no loading', at); else if (load2 && load2.rect[1] < B[1]) note('loading at the front', at);
  if (p.cuts.length > Q.CUT.most) note('too many driveways', at);
}
check('every lot keeps every rule', !Object.keys(wrong).length, Object.fromEntries(Object.entries(wrong).map(([k, l]) => [k, [l.length, ...l.slice(0, 2)]])));
check('every lot comes out as something', !none.length, [none.length, ...none.slice(0, 6)]);
check('a drive-up asked for is there on 9 lots in 10', lost <= asked * 0.1, { lost, asked });
check('parking in front, beside and behind all come up', lay.size === 3, [...lay]);
check('no lot takes 2 seconds', slow < 2000, slow);
console.log(`${n} lots, the slowest ${slow} ms, ${lost} of ${asked} with no room for a drive-up`);
console.log(bad ? `${bad} FAILED` : 'all passed'); process.exit(bad ? 1 : 0);
