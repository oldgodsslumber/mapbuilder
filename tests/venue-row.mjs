// The final check (js/venue-check.js) in Node: first that it catches each thing planted wrong, then rows
// of six bars side by side, each told only of the places by it: every one keeps the rules and none
// repeats another near it, measured here on the places themselves. About 40 seconds.
//   node tests/venue-row.mjs [type, default bar] [--rows 3 (rows a size)] [--region us|jp]
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { typeOf, sizesOf, ownSizes } from './venue-types.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), url = (f) => pathToFileURL(path.join(ROOT, f)).href;
const arg = (n, d) => (process.argv.includes('--' + n) ? process.argv[process.argv.indexOf('--' + n) + 1] : d);
const MB = (globalThis.MB = (await import(url('tools/catalog-version.mjs'))).load((f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n')));
for (const f of ['js/venue-rules.js', 'js/venue-carve.js', 'js/venue-furnish.js', 'js/venue-check.js']) await import(url(f));
const V = MB.venueFurnish, K = MB.venueCheck, TYPE = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'bar', def = typeOf(MB.venueRules, TYPE), ROWS = +arg('rows', 3);
let bad = 0;
const ok = (name, l) => { console.log((l.length ? 'FAIL  ' : 'PASS  ') + name + (l.length ? `: ${l.length}, e.g. ${l.slice(0, 3).join(' / ')}` : '')); if (l.length) bad++; };
const space = (region, W, D) => ({ W, D, region, door: { x: W * 0.3, w: 1 }, windows: [{ wall: 'front', a: W * 0.52, b: W * 0.92, sill: 0.9, head: 2.5 }], backAt: W * 0.6 });

// ---- what it must catch: a good place, and one thing at a time spoiled
if (TYPE === 'bar') {
  const good = V.build(def, space('us', 13, 13), { seed: 5, look: 'urban' }), miss = [], copy = () => Object.assign({}, good, { pieces: good.pieces.slice(), areas: good.areas.slice(), doors: good.doors.map((d) => Object.assign({}, d)) });
  if (good.wrong.length) miss.push('the good one: ' + good.wrong[0].what);
  const spoil = (rule, fn) => { const p = copy(); fn(p); if (!K.rules(p, def).some((w) => w.rule === rule)) miss.push('missed: ' + rule); };
  spoil('needs', (p) => { p.pieces = p.pieces.filter((q) => q.role !== 'back bar'); });
  spoil('layout', (p) => { const s = p.pieces.find((q) => q.role === 'chair' || q.role === 'stool'), b = p.pieces.find((q) => q.role === 'back bar'); p.pieces.push(Object.assign({}, s, { group: 'planted', x: b.x, y: b.y, rect: b.rect.slice() })); });
  spoil('match', (p) => { p.pieces = p.pieces.map((q) => (q.role === 'back bar' ? Object.assign({}, q, { spec: Object.assign({}, q.spec, { species: q.spec.species === 'oak' ? 'pine' : 'oak' }) }) : q)); });
  spoil('bare', (p) => { p.pieces = p.pieces.filter((q) => !/table|chair|stool|booth|sofa/.test(q.role || '')); p.ways = []; });
  spoil('restroom', (p) => { const d = p.doors.find((q) => q.kind === 'restroom'), k = p.areas.find((a) => a.kind === 'storage'); d.from = k.id; });
  spoil('seats', (p) => { p.seats = 4; });
  if (good.card.main[0] !== 'bar' || !good.card.spot) miss.push('the card follows the ' + good.card.main[0]);
  const c = good.card, tiny = Object.assign({}, c, { m2: 22 });
  if (K.unlike(tiny, [tiny]).some((u) => u.rule === 'arrangement') || !K.unlike(tiny, [tiny]).some((u) => u.rule === 'mood')) miss.push('a tiny place judged wrong');
  const twin = (o) => K.unlike(Object.assign(JSON.parse(JSON.stringify(c)), o), [c]).map((u) => u.rule);
  for (const r of ['arrangement', 'spot', 'mood', 'finish', 'sets', 'fixture']) if (!twin({}).includes(r)) miss.push('missed twin: ' + r);
  if (twin({ chain: 'x' }).length === 0) miss.push('a chain next to one that is not');
  if (K.unlike(Object.assign({}, c, { chain: 'x' }), [Object.assign({}, c, { chain: 'x' })]).length) miss.push('two branches of one chain refused');
  ok('the check catches each thing planted wrong', miss);
}

// ---- six in a row, placed out of order as on a map: a place sees only those standing already
const wrong = [], like = [], moved = [], stages = {}, seen = { mood: [], layout: [] };
let count = 0, slow = 0, sum = 0;
for (const [region, W, D] of { 'karaoke-rooms': [['us', 9, 10], ['us', 13, 13], ['jp', 7, 9], ['jp', 10, 10]], nightclub: [['us', 8, 12], ['us', 13, 13], ['jp', 6, 9], ['jp', 10, 10]] }[TYPE] || (def.serves || ownSizes(TYPE) ? ['us', 'jp'].flatMap((r) => (sizesOf(TYPE)[r] || []).slice(0, 3).map((s) => [r, ...s])) : null) || [['us', 6, 10], ['us', 10, 10], ['us', 13, 13], ['jp', TYPE === 'bar' ? 3.2 : 4, 7], ['jp', 5, 7], ['jp', 7, 9]]) {
  if (arg('region', region) !== region) continue;
  for (let row = 0; row < ROWS; row++) {
    const lot = Array(6).fill(null), order = [[0, 1, 2, 3, 4, 5], [2, 0, 5, 1, 3, 4], [5, 3, 1, 4, 2, 0]][row % 3];
    for (const i of order) {
      const by = [lot[i - 1], lot[i + 1]].filter(Boolean), rest = lot.map((p, j) => [p, Math.abs(j - i)]).filter(([p, d]) => p && d > 1).sort((a, b) => a[1] - b[1]).slice(0, 1).map((q) => q[0]), before = JSON.stringify(lot.map((p) => p && p.card));
      const t0 = Date.now(), p = V.build(def, space(region, W, D), { seed: 900 + row * 71 + i * 13, look: region === 'jp' ? 'jp-urban' : 'urban', near: [...by, ...rest].map((q) => q.card) });
      const ms = Date.now() - t0; slow = Math.max(slow, ms); sum += ms; count++;
      if (JSON.stringify(lot.map((q) => q && q.card)) !== before) moved.push('row ' + row);
      lot[i] = p; stages[p.stage] = (stages[p.stage] || 0) + 1;
      if (p.wrong.length) wrong.push(`${region} ${W}x${D} ${p.wrong[0].what}`);
    }
    // each against the one beside it, by what stands there
    const bar = (p) => p.pieces.find((q) => q.role === 'bar'), first = (p, r) => { const q = p.pieces.find((e) => e.role === r); return q ? q.spec.style : '-'; };
    for (let i = 1; i < 6; i++) {
      const [a, b] = [lot[i - 1], lot[i]], id = `${region} ${W}x${D} row ${row}, ${i} and ${i + 1}`;
      // (a slot too small to lie any other way may lie the same: the rest of it still differs)
      if (a.sig === b.sig && !def.alike && W * D >= 25) like.push(id + ' areas'); if (a.mood === b.mood) like.push(id + ' mood');
      if (a.wall === b.wall && a.floorMat === b.floorMat) like.push(id + ' finish');
      if (!bar(a) || !bar(b) || a.card.main[0] !== 'bar') continue;
      const at = (p) => { const r = bar(p).rect; return [(r[0] + r[2]) / 2 / W, (r[1] + r[3]) / 2 / D, r[2] - r[0] > r[3] - r[1]]; }, u = at(a), v = at(b);
      if (W * D >= 45 && a.card.main[1] === b.card.main[1] && u[2] === v[2] && Math.hypot(u[0] - v[0], u[1] - v[1]) < 0.08) like.push(id + ' bar in the same spot');
      if (['back bar', 'bar stool', 'chair', 'table'].every((r) => first(a, r) === first(b, r)) && bar(a).spec.style === bar(b).spec.style) like.push(id + ' furniture');
    }
    seen.mood.push(new Set(lot.map((p) => p.mood)).size); seen.layout.push(new Set(lot.map((p) => p.card.main[1])).size);
  }
}
ok(`${count} places in rows of six keep every rule`, wrong);
// (one place in thirty may lie as its neighbor does: a narrow slot has few ways to be laid; it still looks another)
const lies = like.filter((l) => l.endsWith(' areas'));
if (lies.length) console.log(`      lying as the one beside it: ${lies.join(' / ')}`);
ok('none repeats the one beside it', lies.length <= count / 30 ? like.filter((l) => !lies.includes(l)) : like);
ok('nothing standing is changed', moved);
const mean = (l) => +(l.reduce((a, b) => a + b, 0) / l.length).toFixed(1);
ok('a row has at least three moods', seen.mood.filter((n) => n < 3).map(String));
console.log(JSON.stringify({ moodsARow: mean(seen.mood), barLayoutsARow: mean(seen.layout), stages, meanMs: Math.round(sum / count), slowestMs: slow }));
console.log(bad ? `${bad} FAILED` : 'ALL PASSED');
process.exit(bad ? 1 : 0);
