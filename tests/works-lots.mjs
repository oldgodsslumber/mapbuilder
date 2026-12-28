// The lots of the works (js/works-carve.js): each type on lots of three kinds, many times over; every hard rule
// kept, few tries given up on, neighbors not alike.   node tests/works-lots.mjs [type] [how many, default 12]
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';
import { typeOf, LOTS, lotOf } from './venue-types.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const f of ['venue-rules', 'works-rules', 'works-carve']) await import(pathToFileURL(path.join(ROOT, 'js', f + '.js')).href);
const { venueRules: R, worksRules: Q, worksCarve: L } = globalThis.MB, N = +process.argv[3] || 12; let bad = 0;
for (const id of Object.keys(LOTS)) {
  if (process.argv[2] && process.argv[2] !== id) continue; const def = typeOf(R, id);
  if (/^(station-garage|jp-gas-pit)$/.test(id)) continue; // (a gas station's garage: on the station's own lot, tests/fuel-plans.mjs)
  const wrong = Q.check(def); if (wrong.length) { bad++; console.log('FAIL', id, wrong.join('; ')); }
  for (const s of LOTS[id]) {
    const near = []; let none = 0, alike = 0, slow = 0; const why = {};
    for (let k = 0; k < N; k++) {
      const { o } = lotOf(R, def, s, k), t = Date.now(), p = L.carve(o, { seed: 100 + k, near: near.slice(-2) }); slow = Math.max(slow, Date.now() - t);
      if (!p) { none++; continue; } for (const q of p.problems) why[q] = (why[q] || 0) + 1; if (near.slice(-2).includes(p.sig)) alike++; near.push(p.sig);
    }
    const ok = !none && !alike && !Object.keys(why).length; if (!ok) bad++;
    console.log(ok ? 'PASS' : 'FAIL', id, s.join(' x '), `${new Set(near).size} different of ${N}, ${slow} ms`, none ? `${none} with no plan` : '', alike ? `${alike} like a neighbor` : '', Object.entries(why).map(([a, b]) => `${a} (${b})`).join('; '));
  }
}
console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
