// A sample map with rooms to walk into (a street of LA coffee shops, a street of Tokyo konbini, a
// street of New England banks and shops: the vault behind its fixed doorway) and
// its engine package, for mapbuilder-godot's interiors check (tools/interiors_check.gd). Run by hand:
//   node rooms-sample.mjs D:/claudecode/mapbuilder-godot/samples/rooms
// then, in mapbuilder-godot: cookbook.bat samples\rooms\source-map.json rooms
import fs from 'node:fs';
import { boot } from './harness.mjs';
const t = await boot('rooms-map');
const { page, open } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
const STREETS = [['la-flats', 'commercial', 'low'], ['tky-ekimae', 'commercial', 'low'], ['northeast-colonial', 'commercial', 'medium']];
await W((STREETS) => {
  const w = MB.doc.newWorld('rooms sample'); w.meta.baseBiome = 'la-flats'; MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => { STREETS.forEach((s, i) => R.addRoad({ kind: 'free', x: -200, y: -i * 90 }, { kind: 'free', x: 200, y: -i * 90 }, null, 'residential')); });
  const segAt = (y) => MB.doc.list('roads.segments').filter((s) => Math.abs(MB.roads.geo(s).poly[0][1] - y) < 1);
  MB.doc.transact('zones', () => { STREETS.forEach(([p, u, d], i) => { for (const s of segAt(-i * 90)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, u, d, { biome: p }); }); });
}, STREETS);
// (the streets' buildings come in over a few seconds: until a bank stands and the count holds)
for (let i = 0, last = -1, still = 0; i < 60 && still < 3; i++) {
  await sleep(1000);
  const n = await W(() => ({ n: MB.doc.list('buildings').length, bank: MB.doc.list('buildings').some((b) => /bank/.test(b.buildingType)) }));
  still = n.bank && n.n === last ? still + 1 : 0;
  last = n.n;
}
const json = await W(() => JSON.stringify(MB.doc.world));
const outDir = process.argv[2];
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outDir + '/source-map.json', json);
const files = await W(async () => { const pk = await MB.exporter.package({}); return pk.files.map((f) => ({ path: f.path, data: Array.from(f.data) })); });
for (const f of files) { fs.mkdirSync(require_dir(outDir + '/' + f.path), { recursive: true }); fs.writeFileSync(outDir + '/' + f.path, Buffer.from(f.data)); }
function require_dir(p) { return p.replace(/[\\/][^\\/]*$/, ''); }
console.log('package', files.map((f) => f.path).join(' '));
console.log('wrote', outDir, json.length, await W(() => MB.doc.list('buildings').map((b) => b.buildingType).filter((k) => /coffee|konbini|diner|cafe|bank/.test(k)).join(',')));
await t.done();
