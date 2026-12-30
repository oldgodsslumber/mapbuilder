// A list put in a rolled order comes out the same however often the code has run. Array.sort with a comparison that
// rolls (or that doesn't look at what it compares) asks in another order once the browser has optimized it: the same
// seed gave a home two yards. So: no such sort in js/, and a home's yard carved 24 times over is one yard.
//   node tests/steady-order.mjs   (no browser)
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const js = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js'); let bad = 0;
const check = (n, ok, more) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : '  -> ' + JSON.stringify(more))); if (!ok) bad++; };

// ---- no sort that rolls its order as it goes
const found = [];
for (const f of fs.readdirSync(js).filter((x) => x.endsWith('.js'))) {
  const s = fs.readFileSync(path.join(js, f), 'utf8');
  for (let i = s.indexOf('.sort('); i >= 0; i = s.indexOf('.sort(', i + 6)) {
    let d = 1, j = i + 6; for (; j < s.length && d; j++) { if (s[j] === '(') d++; else if (s[j] === ')') d--; }
    const c = s.slice(i + 6, j - 1); if (/^\(\s*\)\s*=>/.test(c) || /\b(rnd|rng|roll|random|rand)\(\)/.test(c)) found.push(f + ':' + s.slice(0, i).split('\n').length + ' ' + c.slice(0, 80));
  }
}
check('no list is sorted by a comparison that rolls', !found.length, found);

// ---- one yard, however hot the code
const g = globalThis; g.window = g; for (const f of ['home-rules.js', 'home-carve.js']) vm.runInThisContext(fs.readFileSync(path.join(js, f), 'utf8'));
const Q = g.MB.homeRules, types = Object.keys(Q.HOUSES).filter((k) => k !== 'default' && !Q.HOUSES[k].estate).slice(0, 4), lots = types.map((type, i) => ({ type, lot: [[0, 0], [20 + i, 0], [20 + i, 36], [0, 36]], house: [[5, 5], [14, 5], [14, 14], [5, 14]], garage: null, porches: [], steps: [{ at: [9, 5], n: [0, -1], hw: 0.8, reach: 1 }, { at: [10, 14], n: [0, 1], hw: 0.8, reach: 1 }], others: [], docks: [], shore: false, h: () => 5 }));
const seen = lots.map(() => new Set()); for (let k = 0; k < 24; k++) lots.forEach((o, i) => seen[i].add(JSON.stringify(g.MB.homeCarve.carve(Object.assign({}, o), { seed: 100 + i, near: [] }))));
check('a yard carved 24 times over is one yard', seen.every((s) => s.size === 1 && ![...s][0].startsWith('null')), seen.map((s) => s.size));
console.log(bad ? `\n${bad} FAILED` : '\nALL PASSED'); process.exit(bad ? 1 : 0);
