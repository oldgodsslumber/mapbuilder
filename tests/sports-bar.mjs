// The sports bar (INTERIORS_GUIDE.md 2, 6.38; js/interiors.js RECIPES.bar): a vm test over a grid of
// sizes, ceilings and seeds, every bar rolled as a sports bar. Each laid-out sports bar:
// - has three or more screens, and a row over the back bar in most;
// - its screens hang clear: a row's bottom 2.1 m up or more and over the back bar's top, a ceiling
//   set's 2.1 m or more, nothing into the ceiling, no screen over another piece's top but a booth's;
// - serves food (a kitchen behind) in the US;
// - passes the room checks (I.check) like any bar.
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(HERE, '..');
const verbose = process.argv.includes('--verbose');
const chk = fs.readFileSync(path.join(HERE, 'furniture-check.mjs'), 'utf8');
const files = JSON.parse(chk.match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'));
const ctx = { console, Math, Float32Array, Uint32Array, Uint8Array, Int32Array, Array, Object, Map, Set, JSON };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of [...files, 'js/interiors.js']) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const I = ctx.MB.interiors;

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info !== undefined ? '  -> ' + JSON.stringify(info) : ''}`); if (!ok) failed++; };
const SIZES = [[6, 12], [7, 13], [8, 14], [9, 15], [10, 16], [12, 18], [14, 20]];
const st = { n: 0, three: 0, row: 0, ceil: 0, feature: 0, food: 0, us: 0, issues: 0 }, bad = [];
for (const [W, D] of SIZES) for (const H of [3.2, 3.6, 4.2]) for (let seed = 1; seed <= 6; seed++) {
  const p = I.plan({ recipe: 'bar', barStyle: 'sports', W, D, H, seed, door: { x: W * (seed % 2 ? 0.3 : 0.7), w: 1.0 } });
  st.n++;
  const front = p.pieces.filter((q) => !q.zone), scr = front.filter((q) => q.role === 'screen');
  const tag = `${W}x${D} H${H} s${seed} ${p.room.scheme || ''}`;
  if (scr.length >= 3) st.three++; else bad.push(tag + ': ' + scr.length + ' screens');
  const mounts = scr.map((q) => q.spec.mount);
  if (mounts.includes('row')) st.row++;
  if (mounts.includes('ceiling')) st.ceil++;
  if (mounts.some((m) => m === 'videowall' || m === 'tilt')) st.feature++;
  st.us++;
  if ((p.rooms || []).some((r) => r.kind === 'kitchen')) st.food++;
  const bb = front.filter((q) => q.role === 'back bar');
  for (const s of scr) {
    if (s.z1 > H + 0.005 || (s.spec.mount !== 'ceiling' && s.z1 > H - 0.02)) bad.push(tag + ': screen into the ceiling ' + s.spec.mount);
    if (s.spec.mount !== 'videowall' && s.spec.mount !== 'tilt' && s.z0 < 2.08) bad.push(tag + `: ${s.spec.mount} bottom ${s.z0.toFixed(2)}`);
    if (s.spec.mount === 'row' && bb.length && s.z0 < Math.max(...bb.map((b) => b.z1))) bad.push(tag + ': row below the back bar top');
    // (nothing stands up into a screen's box: a booth's back under the big picture, a lamp beside it)
    for (const q of front) {
      if (q === s || q.role === 'screen') continue;
      const ov = s.rect[0] < q.rect[2] - 0.01 && s.rect[2] > q.rect[0] + 0.01 && s.rect[1] < q.rect[3] - 0.01 && s.rect[3] > q.rect[1] + 0.01;
      if (ov && q.z1 > s.z0 + 0.01 && q.z0 < s.z1 - 0.01) bad.push(tag + `: ${s.spec.mount} screen into ${q.role} (${q.z0.toFixed(2)}-${q.z1.toFixed(2)} vs ${s.z0.toFixed(2)}-${s.z1.toFixed(2)})`);
    }
  }
  const iss = I.problems(p);
  if (iss.length) { st.issues++; if (verbose) console.log(tag, iss.slice(0, 3)); }
}
if (verbose || bad.length) for (const b of bad.slice(0, 30)) console.log('  ' + b);
console.log(JSON.stringify(st));
check('every sports bar has three screens or more', st.three === st.n, st.n - st.three);
check('a row over the back bar in most (>= 70%)', st.row >= 0.7 * st.n, st.row);
check('ceiling sets in most (>= 60%)', st.ceil >= 0.6 * st.n, st.ceil);
check('no screen hangs badly', !bad.some((b) => !/ screens$/.test(b)), bad.filter((b) => !/ screens$/.test(b)).length);
check('US sports bars serve food (>= 80% with a kitchen)', st.food >= 0.8 * st.us, st.food);
check('the room checks pass', st.issues === 0, st.issues);
// the working parts of a bar with servers on the floor (pub, sports, one serving food): a service well
// at the end of a straight bar, no stools along it; a server station on the floor (rooms of 150 sq m
// and up; a small one keeps its stools and its walls). A dive has neither.
{
  const c = { pubStraight: 0, pubWell: 0, pubStation: 0, pubN: 0, dive: 0, wellStool: 0 };
  for (const style of ['pub', 'sports', 'dive']) for (const [W, D] of SIZES) for (let seed = 1; seed <= 6; seed++) {
    const p = I.plan({ recipe: 'bar', barStyle: style, W, D, H: 3.4, seed, door: { x: W * (seed % 2 ? 0.3 : 0.7), w: 1.0 } });
    const bar = p.pieces.find((q) => q.role === 'bar'), well = bar && bar.spec.well && bar.spec.well !== 'none';
    const station = p.pieces.some((q) => q.role === 'server station');
    if (style === 'dive') { if (well || station) c.dive++; continue; }
    if (W * D < 150) continue; // (a small bar keeps its stools and walls: no well, no station)
    c.pubN++; if (station) c.pubStation++;
    if (bar && bar.spec.plan === 'straight') { c.pubStraight++; if (well) c.pubWell++; }
  }
  console.log(JSON.stringify(c));
  check('a served straight bar has its service well (>= 90%)', c.pubWell >= 0.9 * c.pubStraight, c.pubWell);
  check('a served bar has a server station (>= 85%)', c.pubStation >= 0.85 * c.pubN, c.pubStation);
  check('a dive has neither', c.dive === 0, c.dive);
}
console.log(failed ? `${failed} FAILED` : 'ALL PASS');
process.exit(failed ? 1 : 0);
