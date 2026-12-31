// The rooms of the factories and food plants (js/factory-inside.js), laid out in Node: every type whose flow is done, over
// several lots and seeds. Every room has what it is for and can be walked to, the machines stand where the plan has them,
// nothing stands before a door or in another thing, the same twice.
//   node tests/factory-inside.mjs [part of a type id, or a flow] [seeds, default 2]
import { app, street } from './app-node.mjs';
const only = process.argv[2], N = +process.argv[3] || 2, t0 = Date.now(), { MB } = await app();
// (the catalog and the layouts, as the worker loads them)
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url';
const JS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js'), g = { console, performance, setTimeout, clearTimeout, TextEncoder, TextDecoder }; g.self = g.window = g; vm.createContext(g); const run = (f) => vm.runInContext(fs.readFileSync(path.join(JS, f), 'utf8'), g, { filename: f });
g.importScripts = (...l) => l.forEach((f) => run(f.split('?')[0])); g.location = { search: '', href: '', hash: '' }; g.postMessage = () => {}; run('furnish-worker.js'); vm.runInContext('whole(); layouts();', g); for (const f of ['factory-rules', 'utility-rules', 'trades-inside', 'utility-inside', 'factory-inside', 'industry-inside']) run(f + '.js');
const M = g.MB, IN = M.industryInside, FI = M.factoryInside, hit = (a, b, e = 0.012) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
const flat = (p) => JSON.stringify(p.pieces.map((e) => [e.role, e.rect, e.z0, e.a, e.spec]));
let bad = 0, floors = 0, pieces = 0, places = 0, stood = 0, slow = 0; const empty = {};
// (the depots, yards, docks and ferry houses have their types in js/utility-rules.js: their kind is their shape)
const SHAPE = { barn: 'depot', yard: 'yard', dock: 'dock', ferry: 'ferry' }, ALL = Object.entries(MB.factoryRules.TYPES).concat(Object.entries(MB.utilityRules.TYPES).filter(([, T]) => SHAPE[T.shape]).map(([id, T]) => [id, Object.assign({ line: T.shape }, T, { flow: SHAPE[T.shape] })]));
for (const [id, T] of ALL) {
  if (!FI.READY.has(T.flow) || (only && !id.includes(only) && T.flow !== only)) continue; const why = {}, say = (s) => (why[s] = (why[s] || 0) + 1), type = MB.doc.newWorld('w').styleLibrary.buildingTypes.find((q) => q.id === id), fill = type && ((type.fills || []).find((f) => f.biome) || type.fills[0]); if (!fill) { console.log('FAIL', id, 'no such type'); bad++; continue; }
  let n = 0; for (const [b] of street(MB, id, fill, N)) {
    const ind = MB.industryPlan.of(b); if (!ind) continue; n++;
    ind.floors.forEach((f, k) => {
      const Q = IN.ask(JSON.parse(JSON.stringify(ind)), k, { seed: b.seed }), t = Date.now(), p = IN.plan(Q); slow = Math.max(slow, Date.now() - t); floors++; pieces += p.pieces.length;
      if (n === 1 && flat(IN.plan(Q)) !== flat(p)) say('not the same twice'); for (const l of IN.lacks(p, Q)) say(`floor ${f.from}: ` + l.replace(/[\d.]+( of [\d.]+ m2)?/g, '#'));
      const low = p.pieces.filter((e) => !e.flat && !e.through && !e.inWall && e.role !== 'light');
      for (const a of Q.rooms) if (a.kind === 'step' && a.fit && !M.factoryRules.MACHINES[a.m].stock) { const on = p.pieces.filter((e) => e.main === a.id), got = /^(depot|yard|dock|ferry)$/.test(T.flow) ? Math.min(a.fit.length, on.length) /* (moved to a wall where their places are before a door) */ : a.fit.filter((q) => on.some((e) => hit(e.rect, q, 0.2))).length; places += a.fit.length; stood += got; if (got < a.fit.length * 0.5) { say(`${a.label}: ${got} of ${a.fit.length} machines`); } empty[a.m] = (empty[a.m] || 0) + a.fit.length - got; }
      for (const a of Q.rooms) if (a.kind === 'restrooms') for (const r of ['toilet', 'basin']) if (!p.pieces.some((e) => e.role === r && hit(e.rect, a.rect))) say('a restroom without a ' + r);
      for (const q of p.doors) if (q.wall === 'inner') { const w = p.walls[q.wi], ax = w.x1 - w.x0 > w.y1 - w.y0, z = ax ? [q.x - q.w / 2 + 0.1, w.y0 - 0.5, q.x + q.w / 2 - 0.1, w.y1 + 0.5] : [w.x0 - 0.5, q.x - q.w / 2 + 0.1, w.x1 + 0.5, q.x + q.w / 2 - 0.1]; if (low.some((e) => e.z0 < 1.9 && hit(e.rect, z))) say('something before a door'); }
      for (let i = 0; i < low.length; i++) for (let j = i + 1; j < low.length; j++) { const a = low[i], b2 = low[j]; if (a.group && a.group === b2.group) continue; if (a.z0 < b2.z1 - 0.01 && a.z1 > b2.z0 + 0.01 && hit(a.rect, b2.rect)) say(`${a.role} in ${b2.role}`); }
    });
  }
  if (!n) say('no plan'); if (Object.keys(why).length) { bad++; console.log('FAIL', id, T.line, JSON.stringify(why)); }
}
console.log(`${floors} floors, ${pieces} things, ${stood} of ${places} machines stand, at most ${slow} ms a floor, ${((Date.now() - t0) / 1000).toFixed(0)} s; left out: ${JSON.stringify(Object.fromEntries(Object.entries(empty).filter((e) => e[1])))}`); console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
