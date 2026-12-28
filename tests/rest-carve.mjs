// Every kind of rest area and truck stop laid out over many seeds, both sides of the road: a tractor and trailer drives
// every route, cars reach every space and pump, every room has a way in (js/rest-carve.js).
await import('../js/rest-carve.js'); const C = globalThis.MB.restCarve; let bad = 0;
for (const k of Object.keys(C.RULES.KINDS)) { const t = Date.now(), why = {}; let p; for (let s = 1; s <= 12; s++) { p = C.carve(k, { seed: s, side: s % 2 ? -1 : 1 }); for (const w of p.wrong) why[w] = (why[w] || 0) + 1; } const n = Object.keys(why).length; bad += n; console.log(n ? 'FAIL' : 'PASS', k, `${p.W} x ${p.D} m, ${p.stalls.length} cars, ${p.trucks.length} trucks, ${p.pumps.filter((q) => q.car).length} pumps, ${p.pumps.filter((q) => q.diesel).length} diesel, ${p.routes.length} routes, ${Math.round((Date.now() - t) / 12)} ms`, n ? why : ''); }
console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
