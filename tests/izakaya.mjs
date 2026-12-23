// The izakaya (INTERIORS_GUIDE.md 2; js/interiors.js RECIPES.izakaya, js/furnish-platform.js): a vm
// test over the real building sizes (Tokyo's 4.5-5.4 x 9-11, a yokocho's 3-4 x 7-9, Naha's 4.5-6 x
// 9-11, wider shop rows), ceilings and seeds. Each laid-out izakaya:
// - has its counter, its stools at 0.6 m or more apart, and the cook line across the staff's aisle
//   (0.8 m or more between the cook line's front and the counter's back);
// - has its zashiki when the front room is 4.5 m wide and 8.4 deep or more; the narrowest none;
// - everything on the zashiki sits on its top (or a horigotatsu table on its pit's floor) and inside it;
// - is Japan's (region jp, the Japanese toilet room when it has one);
// - passes the room checks (I.problems), and lays out the same twice;
// - the zashiki down the far wall (scheme 'side'), forced in wide rooms, lays out clean.
//   node izakaya.mjs [--seeds 7] [--verbose]
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(HERE, '..');
const args = process.argv.slice(2), verbose = args.includes('--verbose');
const SEEDS = +(args.includes('--seeds') ? args[args.indexOf('--seeds') + 1] : 7);
const chk = fs.readFileSync(path.join(HERE, 'furniture-check.mjs'), 'utf8');
const files = JSON.parse(chk.match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'));
const ctx = { console, Math, Float32Array, Uint32Array, Uint8Array, Int32Array, Array, Object, Map, Set, JSON };
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of [...files, 'js/interiors.js']) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
const I = ctx.MB.interiors;

let failed = 0;
const check = (name, ok, info) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info !== undefined ? '  -> ' + JSON.stringify(info) : ''}`); if (!ok) failed++; };
// (yokocho, Tokyo, Naha, other shop rows)
const SIZES = [[2.8, 7], [3.2, 8], [3.8, 9], [4.5, 9], [5, 10], [5.4, 11], [6, 9.5], [6, 11], [8, 11], [10, 12]];
const st = { n: 0, zash: 0, zashWant: 0, pit: 0, screens: 0, narrow: 0, narrowZash: 0, wc: 0, schemes: {} };
const bad = { counter: [], pitch: [], aisle: [], zashiki: [], onTop: [], region: [], probs: [], det: [] };
const sig = (p) => JSON.stringify(p.pieces.map((q) => [q.family, q.role, +q.x.toFixed(4), +q.y.toFixed(4), +q.a.toFixed(4), +q.z0.toFixed(4)]));
for (const [W, D] of SIZES) for (const H of [2.8, 3.0, 3.4]) for (let seed = 1; seed <= SEEDS; seed++) {
  const room = { recipe: 'izakaya', W, D, H, seed, door: { x: W * (seed % 2 ? 0.3 : 0.7), w: 0.9 } };
  const p = I.plan(Object.assign({}, room)), tag = `${W}x${D} H${H} s${seed} ${p.scheme}`;
  st.n++; st.schemes[p.scheme] = (st.schemes[p.scheme] || 0) + 1;
  const front = p.pieces.filter((q) => !q.zone), by = (r) => front.filter((q) => q.role === r);
  const Df = p.rooms[0].rect[3];
  // the counter, its stools, the cook line
  const counter = by('counter'), stools = by('counter stool'), cook = by('cook line');
  if (!counter.length || !stools.length || !cook.length) bad.counter.push(tag);
  // (the stools 0.6 m apart or more, along the counter)
  const along = (q) => (p.scheme === 'end' ? (q.rect[0] + q.rect[2]) / 2 : (q.rect[1] + q.rect[3]) / 2), sp = stools.map(along).sort((a, b) => a - b);
  for (let i = 1; i < sp.length; i++) if (sp[i] - sp[i - 1] < 0.6 - 1e-6) { bad.pitch.push(tag + ' ' + (sp[i] - sp[i - 1]).toFixed(2)); break; }
  // (the staff's aisle: from the cook line's front to the counter's back, 0.8 m or more)
  if (counter.length && cook.length) {
    const c = counter[0], k = cook.filter((q) => q.spec.kind === 'worktable')[0] || cook[0];
    let gap;
    if (p.scheme === 'end') gap = k.rect[1] - c.rect[3];
    else gap = c.rect[0] > k.rect[2] ? c.rect[0] - k.rect[2] : k.rect[0] - c.rect[2];
    if (gap < 0.7 - 1e-6 || (W >= 3.7 && gap < 0.8 - 1e-6)) bad.aisle.push(tag + ' ' + gap.toFixed(2));
  }
  // the zashiki: wanted in a front room 4.5 wide and 8.4 deep or more; none in the narrowest
  const z = by('zashiki')[0];
  if (z) st.zash++;
  if (W >= 4.5 && Df >= 8.4) { st.zashWant++; if (!z) bad.zashiki.push(tag + ' none'); }
  if (W < 3.5) { st.narrow++; if (z) st.narrowZash++; }
  if (z) {
    if (z.spec.pits && z.spec.pits.length) st.pit++;
    if (front.some((q) => q.role === 'screen' && q.on === z)) st.screens++;
    const h = z.spec.h;
    for (const q of front.filter((q) => q.on === z)) {
      // (on its top: a horigotatsu table on its pit's floor; inside its rect)
      const want = q.role === 'horigotatsu table' ? 0.012 : h;
      if (Math.abs(q.z0 - want) > 0.003) bad.onTop.push(`${tag} ${q.role} z0 ${q.z0.toFixed(3)} vs ${want}`);
      if (q.rect[0] < z.rect[0] - 0.01 || q.rect[2] > z.rect[2] + 0.01 || q.rect[1] < z.rect[1] - 0.01 || q.rect[3] > z.rect[3] + 0.01) bad.onTop.push(`${tag} ${q.role} off the platform`);
    }
    // (nothing else stands on the platform's floor but what is on it)
    for (const q of front) if (q !== z && !q.on && q.z0 < h - 0.01 && q.z1 > 0.05 && q.rect[0] < z.rect[2] - 0.05 && q.rect[2] > z.rect[0] + 0.05 && q.rect[1] < z.rect[3] - 0.4 && q.rect[3] > z.rect[1] + 0.4) bad.onTop.push(`${tag} ${q.role} inside the platform`);
  }
  if (p.room.region !== 'jp') bad.region.push(tag + ' ' + p.room.region);
  const wc = (p.rooms || []).filter((r) => r.kind === 'restroom');
  if (wc.length) { st.wc++; for (const r of wc) if (r.rect[2] - r.rect[0] > 1.25) bad.region.push(tag + ' restroom ' + (r.rect[2] - r.rect[0]).toFixed(2) + ' wide'); }
  const iss = I.problems(p);
  if (iss.length) bad.probs.push(tag + ': ' + iss.slice(0, 2).join('; '));
  if (sig(I.plan(Object.assign({}, room))) !== sig(p)) bad.det.push(tag);
}
console.log(JSON.stringify(st));
if (verbose) for (const [k, v] of Object.entries(bad)) for (const b of v.slice(0, 10)) console.log('  ' + k + ': ' + b);
check('every izakaya has its counter, counter stools and cook line', !bad.counter.length, bad.counter.slice(0, 6));
check('counter stools 0.6 m apart or more', !bad.pitch.length, bad.pitch.slice(0, 6));
check("the staff's aisle 0.8 m or more (0.7 in a yokocho's)", !bad.aisle.length, bad.aisle.slice(0, 6));
// (at 8.4 m deep a zashiki is a tight fit: where none fits, the counter alone, never no room at all)
const tight = [];
for (const W of [4.6, 4.7, 5.0, 5.3]) for (const D of [8.4, 8.45, 8.5, 8.6]) for (const x of [1, W / 2, W - 1]) for (const seed of [1024, 2001, 2978]) {
  try {
    const p = I.plan({ recipe: 'izakaya', region: 'jp', seed, W, D, H: 3, door: { x, w: 1.6, leaves: 1, open: 'swing', top: 2.2 }, windows: [] }), pr = I.problems(p);
    if (!p.pieces.some((q) => q.role === 'counter stool') || pr.length) tight.push([W, D, x, seed, ...pr.slice(0, 2)].join(' '));
  } catch (e) { tight.push([W, D, x, seed, e.message].join(' ')); }
}
check('a room where a zashiki only just fails to fit still gets its counter', !tight.length, tight.slice(0, 4));
// (Tokyo's alley pubs, 3 m wide: a counter down the room and half a dozen stools at it, nothing else to sit on)
const alley = [];
for (const W of [2.9, 3.0, 3.1]) for (const D of [6.5, 7, 7.5, 8, 9]) for (const x of [0.3, 0.5, 0.7]) {
  const p = I.plan({ recipe: 'izakaya', region: 'jp', seed: 11 + D * 10, W, D, H: 2.6, door: { x: W * x, w: 0.9 }, windows: [] }), pr = I.problems(p), n = p.pieces.filter((q) => q.role === 'counter stool').length;
  if (p.scheme !== 'counter' || n < 5 || n > 10 || pr.length) alley.push([W, D, x, p.scheme, n, ...pr.slice(0, 2)].join(' '));
}
check("an alley pub 3 m wide seats its half dozen along the counter", !alley.length, alley.slice(0, 5));
// (a long counter is lengths end to end: one wood and one top the whole way, whoever's it is)
const woods = [];
for (const [recipe, venue, W, D] of [['izakaya', null, 3, 7.5], ['izakaya', null, 6, 11], ['cafe', 'espresso', 9, 14], ['cafe', 'chain', 9, 14], ['cafe', 'bakery', 9, 14], ['shop', 'fishmonger', 5, 9]]) for (let seed = 1; seed <= 12; seed++) {
  const p = I.plan(Object.assign({ recipe, seed: seed * 37, W, D, H: 3, door: { x: W * 0.3, w: 1 }, windows: [] }, venue ? { venue } : null));
  const look = (q) => { const c = Object.assign({}, q.spec.colors); delete c.seed; return JSON.stringify([q.spec.body, q.spec.species, q.spec.top, q.spec.topH, q.spec.d, q.spec.h, c]); };
  if (new Set(p.pieces.filter((q) => q.role === (venue === 'fishmonger' ? 'fish case' : 'counter') && !q.zone).map(look)).size > 1) woods.push([recipe, venue, seed].join(' '));
}
check('a counter in several lengths is one counter: the same wood and top', !woods.length, woods.slice(0, 6));
check('a zashiki in every front room 4.5 m x 8.4 m or more', !bad.zashiki.length, bad.zashiki.slice(0, 6));
check('no zashiki in the narrowest (under 3.5 m)', st.narrowZash === 0, st.narrowZash);
check('everything on the zashiki sits on its top, nothing stands inside it', !bad.onTop.length, bad.onTop.slice(0, 6));
check('horigotatsu pits in some, screens in some', st.pit > 0 && st.screens > 0, [st.pit, st.screens]);
check("Japan's: region jp, the restroom a toilet room", !bad.region.length, bad.region.slice(0, 6));
check("the zashiki across the back, the counter alone and the yokocho's end counter all used", ['back', 'counter', 'end'].every((k) => st.schemes[k] > 0), st.schemes);
// (the zashiki down the far wall: a wide room's, chosen when it seats as many; forced here)
{
  const sideBad = [];
  for (const [W, D] of [[8, 11], [10, 12], [12, 14]]) for (let seed = 1; seed <= 4; seed++) {
    const p = I.plan({ recipe: 'izakaya', W, D, H: 3.0, seed, schemes: ['side'], door: { x: W * (seed % 2 ? 0.3 : 0.7), w: 0.9 } });
    const z = p.pieces.find((q) => q.role === 'zashiki'), iss = I.problems(p);
    if (p.scheme !== 'side' || !z || Math.abs(Math.sin(z.a)) < 0.9 || iss.length) sideBad.push([W, D, seed, p.scheme, iss.slice(0, 2)]);
  }
  check('the zashiki down the far wall (forced) lays out clean', !sideBad.length, sideBad.slice(0, 6));
}
check('the room checks pass', !bad.probs.length, bad.probs.slice(0, 6));
check('the same twice', !bad.det.length, bad.det.slice(0, 6));
console.log(failed ? `${failed} FAILED` : 'ALL PASS');
process.exit(failed ? 1 : 0);
