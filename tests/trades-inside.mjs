// The rooms of the repair and trade shops and of the material yards' offices (js/trades-inside.js), laid out in Node:
// every type on its lots over several seeds. Every area has what it is for and can be walked to, a restroom has a toilet
// and a basin, the floors a shop has above it as well where their stairs can be walked, nothing stands before a door or in another thing, no car stands in a thing or a wall, the same twice.
//   node tests/trades-inside.mjs [part of a type id] [seeds, default 2]
import fs from 'fs'; import vm from 'vm'; import path from 'path'; import { fileURLToPath } from 'url';
const JS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'js'), only = process.argv[2], N = +process.argv[3] || 2, t0 = Date.now();
const g = { console, performance, setTimeout, clearTimeout, TextEncoder, TextDecoder }; g.self = g.window = g; vm.createContext(g); const run = (f) => vm.runInContext(fs.readFileSync(path.join(JS, f), 'utf8'), g, { filename: f });
g.importScripts = (...l) => l.forEach((f) => run(f.split('?')[0])); g.location = { search: '', href: '', hash: '' }; g.postMessage = () => {}; run('furnish-worker.js'); vm.runInContext('whole(); layouts();', g);
for (const f of ['dock-rules', 'ware-rules', 'ware-carve', 'truck-rules', 'truck-carve', 'trade-rules', 'trade-carve', 'industry-plan', 'trades-inside', 'industry-inside']) run(f + '.js');
const MB = g.MB, IN = MB.industryInside, Q0 = MB.tradeRules;
MB.buildings = { frontFrame: (lot) => ({ local: (p) => p, world: (u, v) => [u, v], len: lot.W }), waterBehind: () => true, biomeIdOf: (b, lot) => (lot.jp ? 'tk' : 'us'), rng: (s, k) => { let a = s | 0; for (const c of String(k)) a = (Math.imul(a, 31) + c.charCodeAt(0)) | 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; } }; MB.lotPlan = { roomOf: (p, len) => [0, p[2][0], p[2][1]] };
const hit = (a, b, e = 0.012) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e; let bad = 0, floors = 0, pieces = 0, cars = 0, ups = 0, slow = 0; const labels = new Set();
for (const [id, T] of Object.entries(Q0.TYPES)) {
  if (only && !id.includes(only)) continue; const why = {}, say = (s) => (why[s] = (why[s] || 0) + 1), looks = new Set(); let n = 0;
  for (const [w, d] of T.lots) for (let s = 1; s <= N; s++) for (let up = 0, top = 1; up < top; up++) {
    const f = T.floors || [1, 1], seed = s * 17 + w, got = MB.industryPlan.make({ seed }, { polygon: [[0, 0], [w, 0], [w, d], [0, d]], front: 0, jp: !!T.jp }, { id, floors: f, floorHeight: T.jp ? 3.2 : 4.6 }, { floors: f[1] }); if (!got || !got.industry) { say('no plan'); continue; }
    top = got.industry.floors.length; const Q = IN.ask(got.industry, up, { seed }), stair = Q.rooms.some((a) => a.kind === 'stair'); if (got.industry.floors[0].rooms.some((a) => a.label === 'Stair hall') !== stair) say('its stairs do not go in'); if (up && !stair) break; if (up) ups++; const t = Date.now(), p = IN.plan(Q); slow = Math.max(slow, Date.now() - t); n++; floors++; pieces += p.pieces.length; const st = p.stands || []; cars += st.length;
    const flat = (q) => MB.roomFlat.json(Object.assign({}, q)); if (s === 1 && flat(IN.plan(Q)) !== flat(p)) say('not the same twice'); for (const l of IN.lacks(p, Q)) say(l.replace(/[\d.]+( of [\d.]+ m2)?/g, '#'));
    const low = p.pieces.filter((e) => !e.flat && !e.through && !e.inWall && e.role !== 'light');
    for (const a of Q.rooms) { labels.add(a.label); if (a.kind === 'restrooms') for (const r of ['toilet', 'basin']) if (!p.pieces.some((e) => e.role === r && hit(e.rect, a.rect))) say('a restroom without a ' + r); }
    for (const q of p.doors) if (q.wall === 'inner') { const w = p.walls[q.wi], ax = w.x1 - w.x0 > w.y1 - w.y0, z = ax ? [q.x - q.w / 2 + 0.1, w.y0 - 0.5, q.x + q.w / 2 - 0.1, w.y1 + 0.5] : [w.x0 - 0.5, q.x - q.w / 2 + 0.1, w.x1 + 0.5, q.x + q.w / 2 - 0.1]; if (low.some((e) => e.z0 < 1.9 && hit(e.rect, z)) || st.some((e) => hit(e.rect, z))) say('something before a door'); }
    for (let i = 0; i < low.length; i++) for (let j = i + 1; j < low.length; j++) { const a = low[i], b = low[j]; if (a.group && a.group === b.group) continue; if (a.z0 < b.z1 - 0.01 && a.z1 > b.z0 + 0.01 && hit(a.rect, b.rect)) say(`${a.role} in ${b.role}`); }
    for (const c of st) { if (low.some((e) => !/^(vehicle lift|boat stands)$/.test(e.role) && e.z0 < 1.6 && hit(e.rect, c.rect))) say(`a ${c.what} in something`); if (p.walls.some((w) => hit([w.x0, w.y0, w.x1, w.y1], c.rect)) || c.rect[0] < 0 || c.rect[1] < 0 || c.rect[2] > Q.W || c.rect[3] > Q.D || st.some((e) => e !== c && hit(e.rect, c.rect))) say(`a ${c.what} in a wall or another`); }
    looks.add(p.pieces.map((e) => e.role + Math.round(e.x)).join());
  }
  if (n > 1 && looks.size < n) say('two alike'); if (Object.keys(why).length) { bad++; console.log('FAIL', id, JSON.stringify(why)); }
}
console.log(`${floors} floors (${ups} upstairs), ${pieces} things, ${cars} cars and machines, ${labels.size} kinds of area, at most ${slow} ms a floor, ${((Date.now() - t0) / 1000).toFixed(0)} s`); console.log(bad ? `${bad} FAILED` : 'ALL PASSED'); process.exit(bad ? 1 : 0);
