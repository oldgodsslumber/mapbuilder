// The maker (tools/venue.mjs) and the rules for places (js/venue-rules.js), in Node, no browser:
// - the rules agree with themselves, with the regional looks and with the furniture catalog;
// - every type in venues/ keeps every rule, and the app has only types the maker passed;
// - each rule refuses what breaks it (a finished type, broken one way at a time);
// - what has to be built comes out in order; `add` refuses an unfinished type.
// Run: node tests/venue-maker.mjs [--part 1/4]   (building every object to see its materials takes minutes:
// run the parts side by side; each builds its share, the first does everything else)
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import { rules, venues, looks, needs, blocking } from '../tools/venue.mjs';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
const check = (name, ok, more = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + more}`); };
const [PART, PARTS] = (process.argv[process.argv.indexOf('--part') + 1] || '').includes('/') ? process.argv[process.argv.indexOf('--part') + 1].split('/').map(Number) : [1, 1];
const R = rules();

// the rules
check('the rules agree with themselves', !R.selfCheck().length, R.selfCheck().join('; '));
const win = {};
new Function('window', 'globalThis', fs.readFileSync(path.join(APP, 'js/interior-kinds.js'), 'utf8'))(win, win);
const K = win.MB.interiorKinds;
check('the looks are the app\'s own', JSON.stringify([...K.LOOKS].sort()) === JSON.stringify([...R.LOOKS.us, ...R.LOOKS.jp].sort()) && K.JP_LOOKS.every((l) => R.LOOKS.jp.includes(l)));
const lost = [], few = [];
for (const [id, o] of Object.entries(R.OBJECTS)) for (const [r, f] of Object.entries(o.from)) { const k = looks(f); if (k.bad) lost.push(`${id} ${r}: ${k.bad}`); else if (o.main && k.n < R.MIN_LOOKS) few.push(`${id} ${r}: ${k.n}`); }
check('every object is in the catalog', !lost.length, lost.join('; '));
// (a material by a name the library lacks builds without a word, and stops the page when it is drawn)
{
  const { load } = await import('../tools/catalog-version.mjs'), MB = load((f) => fs.readFileSync(path.join(APP, f), 'utf8').replace(/\r\n/g, '\n')), F = MB.furnish, lib = MB.furnishMaterials.lib, none = new Set();
  for (const [id, o] of Object.entries(R.OBJECTS).filter((_, i) => i % PARTS === PART - 1)) for (const f of Object.values(o.from)) for (const st of [...f.styles, ...(f.also || [])]) for (let s = 0; s < 4; s++) for (const lod of [0, 1]) {
    let q; try { q = F.roll(f.family, 11 + s * 37, Object.assign({}, F.families[f.family].styles[st], f.fix)); } catch (e) { continue; } // (a style with none of this kind)
    if (F.problems(q).length) continue; // (the builder rolls these again)
    for (const m of F.build(q, lod).mesh.mats) if (!lib[m]) none.add(`${id} (${st}): ${m}`);
  }
  for (const set in R.MOODSETS) for (const r in R.MOODSETS[set]) for (const [m, q] of Object.entries(R.MOODSETS[set][r])) for (const p of q.floor) { const only = (q.mats || {})[p]; if (!Object.keys(lib).some((k) => k.startsWith(`floor.${p}.`) && (!only || only.includes(+k.split('.')[2])))) none.add(`mood ${set} ${r} ${m}: floor ${p}`); }
  check('every object and floor is made of materials the library has', !none.size, [...none].join('; '));
}
if (PART > 1) { console.log(failed ? `${failed} FAILED` : 'all passed'); process.exit(failed ? 1 : 0); }
if (few.length) console.log('      too few looks yet: ' + few.join('; '));

// inner walls keep off the windows and outside doors
{
  const hits = (wall, more = {}) => R.wallHits(Object.assign({ room: { W: 13.7, D: 8.7 }, walls: [wall], windows: [{ wall: 'front', a: 1.8, b: 4.4 }, { wall: 'left', a: 3, b: 5 }], doors: [{ wall: 'front', x: 6.8, w: 1.8 }, { wall: 'back', x: 10, w: 1 }] }, more)).length;
  const up = (x) => ({ x0: x, y0: 0, x1: x + 0.1, y1: 8.7 }), over = (y) => ({ x0: 0, y0: y, x1: 3, y1: y + 0.1 });
  check('an inner wall through a window or an outside door is refused', hits(up(3.2)) && hits(up(4.45)) && hits(up(6.8)) && hits(up(9.9)) && hits(over(4)));
  check('one beside them is not', !hits(up(4.55)) && !hits(up(1.5)) && !hits(over(5.2)) && !hits({ x0: 3.2, y0: 2, x1: 3.3, y1: 8.7 }));
}

// the types there are
const { all, broken } = venues();
check('every type can be read', !Object.keys(broken).length, JSON.stringify(broken));
for (const id in all) { const e = R.check(all[id], all); check(`${id} keeps every rule`, !e.length, e.map((x) => x.msg).join('; ')); }
const defs = path.join(APP, 'js/venue-defs.js');
if (fs.existsSync(defs)) { const had = JSON.parse(fs.readFileSync(defs, 'utf8').match(/venueDefs = (.*);\r?\n/)[1]); for (const id in had) check(`${id} in the app is the one in venues/`, !!all[id] && JSON.stringify(had[id]) === JSON.stringify(R.resolve(all[id], all))); }

// each rule refuses what breaks it
const good = () => ({
  id: 'sample', label: 'Sample',
  research: [{ fact: 'a fact', source: 'one' }, { fact: 'another', source: 'two' }],
  size: { us: [40, 300], jp: [20, 150] },
  areas: [{ type: 'bar', must: true, repeat: { from: 180, max: 2 } }, { type: 'dining', must: true }, { type: 'storage', must: true }, { type: 'kitchen', from: 110, odds: 0.5 }, { type: 'lounge', from: 90, odds: 0.4 }],
  must: ['bar', 'bar stool'], style: { light: 'dim', floor: ['tile', 'parquet'], wood: ['walnut', 'honey'] },
  extras: { jukebox: 0.3, screen: 0.5 }, where: Object.fromEntries([...R.LOOKS.us, ...R.LOOKS.jp].map((l) => [l, 5])),
});
const errs = (change, more = {}) => { const d = good(); change(d); return R.check(d, Object.assign({ sample: d }, more)).map((e) => e.msg); };
check('a finished type passes', !errs(() => {}).length, errs(() => {}).join('; '));
const refuses = (what, change, words, more) => { const e = errs(change, more); check('refused: ' + what, e.some((m) => words.test(m)), e.join('; ') || 'nothing wrong found'); };
refuses('no research', (d) => { d.research = []; }, /0 of at least 2/);
refuses('one source twice', (d) => { d.research[1].source = 'ONE '; }, /two sources/);
refuses('a field there is not', (d) => { d.colour = 1; }, /no field "colour"/);
refuses('a size the wrong way round', (d) => { d.size = [90, 40]; }, /smallest, largest/);
refuses('bigger than any room', (d) => { d.size = [40, 900]; }, /largest room/);
refuses('a look not spoken for', (d) => { delete d.where.farm; }, /"farm"/);
refuses('an area there is not', (d) => { d.areas.push({ type: 'dinning', odds: 0.5 }); }, /no area "dinning"/);
refuses('an area by chance with no odds', (d) => { delete d.areas[4].odds; }, /lounge: must: true, or odds/);
refuses('an area from a size never reached', (d) => { d.areas[3].from = 900; }, /never reached/);
refuses('a restroom listed by hand', (d) => { d.areas.push({ type: 'restroom', must: true }); }, /region's own rules/);
refuses('one layout only', (d) => { d.areas[0].layouts = ['straight']; }, /two layouts/);
// (every area's own partners taken away: the lounge's put beside an office that is not there)
R.AREAS.lounge.next = ['office'];
refuses('an area without the one it must be next to', () => {}, /lounge: has to be next to/);
delete R.AREAS.lounge.next;
refuses('a must-have only sometimes there', (d) => { d.must = ['sofa']; }, /always there/);
refuses('an object there is not', (d) => { d.extras['mechanical bull'] = 0.1; }, /no object "mechanical bull"/);
refuses('one floor only', (d) => { d.style.floor = ['tile']; }, /style.floor: 2/);
refuses('too small for what it must have', (d) => { d.size.us = [12, 100]; }, /US: what it must have needs/);
refuses('dining with no kitchen', (d) => { d.areas = d.areas.filter((a) => a.type !== 'kitchen'); }, /needs a kitchen/);
{ const n = (r, areas) => R.areasFor({ areas: areas.map((type) => ({ type, must: true })) }, 100, r).filter((a) => ['dining', 'tables'].includes(a.type)).map((a) => a.type + a.n).join(); check('tables without a kitchen are for drinks, in both regions', n('us', ['bar', 'dining']) === 'tables1' && n('us', ['bar', 'dining', 'tables']) === 'tables2' && n('us', ['bar', 'dining', 'kitchen']) === 'dining1' && n('jp', ['bar', 'dining']) === 'tables1'); }
refuses('a big one left empty', (d) => { d.areas = d.areas.filter((a) => a.type !== 'dining'); }, /empty floor/);
refuses('like, round in a circle', (d) => { d.like = 'other'; }, /circle/, { other: { id: 'other', like: 'sample' } });
check('like never takes over the research', (() => { const base = good(), d = { id: 'two', label: 'Two', like: 'sample' }; return R.check(d, { sample: base, two: d }).some((e) => /0 of at least 2/.test(e.msg)); })());

// what has to be built, in order
{
  const d = good();
  d.new = { areas: { 'ball pit': 'an open floor with a booth for the DJ' }, objects: { 'ball machine': 'a raised desk with decks and a mixer', 'mechanical bull': 'a padded bull on a pivot in a soft ring' } };
  d.areas.push({ type: 'ball pit', must: true }); d.must.push('ball machine'); d.extras['mechanical bull'] = 0.1;
  check('a new area or object described first is taken', !R.check(d, { sample: d }).length, R.check(d, { sample: d }).map((e) => e.msg).join('; '));
  const l = needs(R, { sample: d }), at = (n) => l.findIndex((e) => e.id === n);
  check('built in order: the area, the must-have, the flavor', at('ball pit') === 0 && at('ball machine') > 0 && at('ball machine') < at('mechanical bull') && l.find((e) => e.id === 'mechanical bull').level === 4, l.map((e) => e.level + e.id).join(', '));
  check('the area and the must-have stop it, the flavor does not', blocking(l).some((e) => e.id === 'ball pit') && blocking(l).some((e) => e.id === 'ball machine') && !blocking(l).some((e) => e.id === 'mechanical bull'));
}

// the areas a place gets
{
  const d = good(), has = (m, r, t) => R.areasFor(d, m, r).find((a) => a.type === t);
  check('a restroom in the US always, in a small place in Japan only by chance', has(60, 'us', 'restroom').must && !has(60, 'jp', 'restroom').must);
  check('one bar when small, two when huge', has(60, 'us', 'bar').n === 1 && has(300, 'us', 'bar').n === 2);
}

// the script itself, in a folder of its own
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'venues-')), out = path.join(tmp, 'defs.js');
  const run = (...a) => spawnSync(process.execPath, [path.join(APP, 'tools/venue.mjs'), ...a], { env: Object.assign({}, process.env, { VENUES: tmp, VENUE_DEFS: out }), encoding: 'utf8' });
  check('new starts a form', run('new', 'try-one').status === 0 && fs.existsSync(path.join(tmp, 'try-one.json')));
  check('new never writes over one', run('new', 'try-one').status === 1);
  check('next names the first step', /> 1\. Research/.test(run('next', 'try-one').stdout));
  check('a blank form fails check', run('check').status === 1);
  const add = run('add', 'try-one');
  check('add refuses it, and writes nothing', add.status === 1 && /Refused/.test(add.stderr) && !fs.existsSync(out), add.stderr);
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
