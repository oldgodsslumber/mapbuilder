// Repair and trade shops and material yards (js/trade-carve.js) on their packs' lots, many times over: every hard rule
// kept, and neighbors not alike.   node tests/trade-plans.mjs [part of a type id] [how many, default 12]
import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const f of ['stair-shape', 'dock-rules', 'trade-rules', 'trade-carve']) await import(pathToFileURL(path.join(ROOT, 'js', f + '.js')).href);
const { tradeRules: Q, tradeCarve: L } = globalThis.MB, N = +process.argv[3] || 12; let bad = 0, plans = 0, slow = 0; const waste = [], least = [], kinds = new Set();
for (const [id, T] of Object.entries(Q.TYPES)) {
  if (process.argv[2] && !id.includes(process.argv[2])) continue;
  for (const [W, D] of T.lots) for (const f of [1, 1.12]) { const w = Math.round(W * f * 10) / 10, d = Math.round(D * f * 10) / 10; if (f > 1 && W > 50) continue; // (a lot a little over the pack's)
    const why = {}, near = []; let none = 0;
    for (let k = 0; k < N; k++) { const t = Date.now(), p = L.carve({ W: w, D: d, type: id }, { seed: 100 + k, near: near.slice(-2) }); slow = Math.max(slow, Date.now() - t); if (!p) { none++; continue; } plans++; kinds.add(p.kind + (p.yard ? '/' + p.yard : '')); for (const q of p.problems) why[q] = (why[q] || 0) + 1; near.push(p.sig); waste.push(p.waste); if (!k && JSON.stringify(L.carve({ W: w, D: d, type: id }, { seed: 100 })) !== JSON.stringify(p)) why['the same seed gave another plan'] = 1; }
    const u = new Set(near).size; least.push(u); const ok = !none && !Object.keys(why).length && u >= Math.min(4, N / 2); if (!ok) { bad++; console.log('FAIL', id, w + 'x' + d, `${u} different of ${N}`, none ? none + ' with no plan' : '', Object.entries(why).map(([a, b]) => `${a} (${b})`).join('; ').slice(0, 260)); }
  }
}
console.log(`${plans} plans, ${Object.keys(Q.TYPES).length} types, ${kinds.size} kinds of place, spare ground ${(100 * waste.reduce((a, b) => a + b, 0) / waste.length).toFixed(1)}% on average, at most ${slow} ms, at least ${Math.min(...least)} different of ${N}`);
console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
