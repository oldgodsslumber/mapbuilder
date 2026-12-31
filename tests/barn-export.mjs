// A farm's buildings in the "Unity 18 export" (js/unitypack.js): each laid out first, its room packed where it stands, the big
// doors drawn of the walls' own patterns, open when asked; and nothing of it in the way of the engine package (js/export.js).
//   node tests/barn-export.mjs [farm types, with commas]
import { boot } from './harness.mjs';
const only = process.argv[2] ? process.argv[2].split(',') : ['farm-orchard', 'rjs-paddy-farm', 'okv-cane-farm'], t = await boot('barn-export'), { page, open, check, done } = t, W = (f, a) => page.evaluate(f, a), errs = [];
page.on('pageerror', (e) => errs.push(e.message.slice(0, 400)));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 }); await W(() => MB.interiorsLive.load().then(() => MB.view3d.cookbookReady()));
for (const type of only) {
  const f = await W((type) => {
    MB.view3d.setMode('off'); const D = MB.doc, B = MB.buildings, w = D.newWorld('barn export'), fill = (B.type(type).fills || []).find((q) => q.biome) || {}; w.meta.baseBiome = fill.biome || 'northeast-colonial'; D.load(w);
    D.transact('m', () => MB.roads.addRoad({ kind: 'free', x: -300, y: 0 }, { kind: 'free', x: 300, y: 0 }, null, 'residential-street')); D.transact('z', () => { for (const s of D.list('roads.segments')) MB.zones.setZone(s.id, 1, 'industrial', 'low', { biome: w.meta.baseBiome }); });
    D.transact('k', () => D.list('buildings').forEach((b) => D.update('buildings', b.id, B.retype(b, type)))); const b = D.list('buildings').find((q) => MB.barnLive.of(q).length); if (!b) return null; window.ID = b.id;
    const all = [b.resolved.footprint, ...(b.resolved.sections || []).map((s) => s.footprint).filter(Boolean)].flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, w: Math.max(...xs) - Math.min(...xs) + 4, d: Math.max(...ys) - Math.min(...ys) + 4, units: MB.barnLive.of(b).map((g) => g.id) };
  }, type);
  check(`${type}: a farm`, !!f, f); if (!f) continue;
  await W(() => MB.view3d.setMode('full')); await page.waitForFunction(() => MB.view3d.ready && !MB.view3d.pending(), { timeout: 90000 });
  const r = await W(async (f) => {
    const UP = MB.unityPack, base = Object.assign({ upstairs: false, furniture: true, reflect: true, light: 'full', name: 'farm' }, { area: { x: f.x, y: f.y, w: f.w, d: f.d, turn: 0 }, stand: { x: f.x, y: f.y - f.d / 2 - 2, z: null, heading: 0 }, preset: 'rooms', detail: 'full', collision: false, beyond: 0, sky: 'none', trees: false, vehicles: false, people: false }), out = {};
    const read = async (p) => { const b = new Uint8Array(await p.bytes.arrayBuffer()), hl = new DataView(b.buffer).getUint32(4, true), j = JSON.parse(new TextDecoder().decode(b.subarray(8, 8 + hl))), at = 8 + hl; let bad = 0, tris = 0; for (const m of j.meshes) { const P = new Float32Array(b.buffer.slice(at + m.pos[0], at + m.pos[0] + m.pos[1])); tris += m.i / 3; for (const v of P) if (!Number.isFinite(v)) bad++; } return { bad, tris: Math.round(tris), rooms: p.stats.rooms, kinds: p.stats.roomKinds, big: j.textures.filter((q) => (q.h || q.height || 0) > 4096).length, textures: j.textures.length, mb: Math.round(b.length / 1e5) / 10 }; };
    out.left = MB.barnLive.missing().length; out.shut = await read(await UP.pack(Object.assign({}, base, { doors: false }))); out.open = await read(await UP.pack(Object.assign({}, base, { doors: true }))); out.none = MB.barnLive.missing().length;
    // (how far the big doors' leaves go when they stand open)
    const b = MB.doc.get('buildings', window.ID), at = async (open) => { const l = []; for (const u of f.units) { const q = await MB.interiorsLive.forExport(b, 'in:farm:' + u, { open }); if (!q) continue; q.grp.traverse((m) => { if (m.userData.wall) { m.geometry.computeBoundingBox(); const c = m.geometry.boundingBox.getCenter(m.position.clone()).applyMatrix4(m.matrixWorld); l.push([c.x, c.z]); } }); q.done(); } return l; }, p = await at(false), q = await at(true);
    out.leaves = p.length; out.moved = p.filter((c, i) => Math.hypot(c[0] - q[i][0], c[1] - q[i][1]) > 0.3).length;
    const E = await MB.exporter.roomsReady(MB.doc.world); out.engine = [...E.values()].length; return out;
  }, f);
  console.log(type, JSON.stringify(r));
  check(`${type}: every room of it is in the package`, r.shut.rooms >= f.units.length && r.open.rooms === r.shut.rooms && r.none === 0, [f.units, r.shut.rooms, r.none]);
  check(`${type}: every point of it is somewhere, no picture larger than can be taken`, !r.shut.bad && !r.open.bad && !r.shut.big, [r.shut, r.open]);
  check(`${type}: its big doors slide open when asked`, !r.leaves || r.moved > 0, [r.leaves, r.moved]);
}
check('nothing broke', !errs.length, errs.slice(0, 4)); await done(); process.exit(0);
