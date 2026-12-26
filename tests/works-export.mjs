// The works' yards in the engine package (js/export.js, js/works-live.js): each yard's pieces are written where the
// 3D view draws them, and the block-out model has them all, near the camera or not.
//   node tests/works-export.mjs [--out dir]   dir: also writes the map and its package there (mapbuilder-godot's yards sample)
import fs from 'node:fs';
import path from 'node:path';
import { boot } from './harness.mjs';
const i = process.argv.indexOf('--out'), out = i > 0 ? process.argv[i + 1] : '';
const TYPES = ['boat-storage', 'nec-stone-yard', 'nec-oil-depot', 'nec-construction-company'];
const t = await boot('works-export'), { page, open, check } = t, W = (fn, a) => page.evaluate(fn, a), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  MB.roomBake.enabled = false;
  const w = MB.doc.newWorld('yards sample'); w.meta.baseBiome = 'northeast-colonial'; MB.doc.load(w);
  MB.doc.transact('map', () => { for (const [i, a] of [0, 0.6].entries()) { const x = i * 500, y = i * -320, c = Math.cos(a), s = Math.sin(a); MB.roads.addRoad({ kind: 'free', x: x - 75 * c, y: y - 75 * s }, { kind: 'free', x: x + 75 * c, y: y + 75 * s }, null, 'street'); } });
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, 'industrial', 'medium', { biome: 'northeast-colonial' }); });
});
await sleep(2500);
await W((types) => {
  const B = MB.buildings; MB.doc.transact('types', () => { let i = 0; for (const b of MB.doc.list('buildings').slice()) { if (!b.lot) continue; const ty = types[i++ % types.length]; if (b.buildingType !== ty) MB.doc.update('buildings', b.id, { buildingType: ty, resolved: undefined }); } });
  MB.doc.transact('resolve', () => { for (const b of MB.doc.list('buildings').slice()) { const q = Object.assign({}, b, { lotPlan: true }), r = B.resolve(q); if (r) MB.doc.update('buildings', b.id, { lotPlan: true, resolved: r }); } });
}, TYPES);
await sleep(1000); await W(() => MB.interiorsLive.load()); await W(() => MB.view3d.setMode('full'));
const got = await W(async () => {
  const E = MB.exporter, F = MB.furnish, pk = (window.__package = await E.package({ glb: true })), file = (p) => pk.files.find((f) => f.path === p).data, w = JSON.parse(new TextDecoder().decode(file('world.json')));
  const g = file('blockout.glb'), dv = new DataView(g.buffer, g.byteOffset), json = JSON.parse(new TextDecoder().decode(g.slice(20, 20 + dv.getUint32(12, true))));
  const box = (id) => { const o = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; let any = false; for (const m of json.meshes) if (new RegExp('^yard_' + id + '_').test(m.name || '')) for (const p of m.primitives) { const a = json.accessors[p.attributes.POSITION]; any = true; for (let k = 0; k < 3; k++) { o[k] = Math.min(o[k], a.min[k]); o[k + 3] = Math.max(o[k + 3], a.max[k]); } } return any ? o : null; };
  const works = MB.doc.list('buildings').filter((b) => b.resolved && b.resolved.lot && b.resolved.lot.works), rows = [];
  for (const b of works) { const y = w.buildings.find((q) => q.id === b.id).resolved.yard, laid = MB.worksPlan.pieces(b).length; rows.push({ id: b.id, type: b.buildingType, laid, n: y ? y.pieces.length : 0, specs: y ? y.specs.length : 0, box: box(b.id), off: y ? y.pieces.filter((p) => { const L = MB.doc.get('lots', b.lot).polygon; return !MB.geom.pointInPoly(L, p.at[0], p.at[1]); }).length : 0, builds: y ? y.specs.every((s) => F.grouped(s, 1).tris > 0) : true, at: b.resolved.lot.doorAt }); }
  return { rev: w.formatRevision, rows };
});
const yards = got.rows.filter((r) => r.laid);
console.log(got.rows.map((r) => `${r.type}: ${r.n} of ${r.laid} pieces, ${r.specs} kinds`).join('\n'));
check('the package says revision 5', got.rev === 5, got.rev);
check('works with yards were laid out', yards.length >= 3, yards.length);
check('every piece of every yard is in the package', yards.every((r) => r.n === r.laid && r.builds), yards.filter((r) => r.n !== r.laid || !r.builds));
check('each on its own lot', got.rows.every((r) => !r.off), got.rows.filter((r) => r.off).map((r) => [r.type, r.off]));
check('every yard is in the block-out model', yards.every((r) => r.box), yards.filter((r) => !r.box).map((r) => r.type));
// what the view draws, against the model's: the same place, the same size
const bad = []; let seen = 0;
for (const r of yards.slice(0, 5)) {
  await W(([x, y]) => MB.view3d.lookAt(x, y, 90, 20, -40), r.at);
  let live = null;
  for (let k = 0; k < 80 && !live; k++) { await sleep(250); live = await W((id) => { if (MB.worksLive.stats().busy) return null; const ms = MB.worksLive.colliders().filter((m) => m.parent && m.parent.name === 'yard:' + id); if (!ms.length) return null; const o = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (const m of ms) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, p = m.parent.position; [b.min.x + p.x, b.min.y + p.y, b.min.z + p.z].forEach((v, i) => { o[i] = Math.min(o[i], v); }); [b.max.x + p.x, b.max.y + p.y, b.max.z + p.z].forEach((v, i) => { o[i + 3] = Math.max(o[i + 3], v); }); } return o; }, r.id); }
  if (live) seen++; if (!live || live.some((v, i) => Math.abs(v - r.box[i]) > 0.05)) bad.push([r.type, live, r.box]);
}
check('and stands where the 3D view draws it', seen > 0 && !bad.length, bad);
if (out) {
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'source-map.json'), await W(() => JSON.stringify(MB.doc.world)));
  const files = await W(async () => window.__package.files.map((f) => ({ path: f.path, b64: (() => { let s = ''; for (let i = 0; i < f.data.length; i += 32768) s += String.fromCharCode(...f.data.subarray(i, i + 32768)); return btoa(s); })() })));
  for (const f of files) { const p = path.join(out, f.path); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, Buffer.from(f.b64, 'base64')); }
}
await t.done();
