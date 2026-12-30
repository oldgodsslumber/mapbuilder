// Barns and what stands round them (js/barn-3d.js; js/view3d.js 'cornrow', 'bale', the silo): the looks each region
// rolls, big doors with nothing cut behind them, leafy corn and coiled bales, and a farm stand's sign that names a farm.
import { boot } from './harness.mjs';
const t = await boot('barns'), { page, open, shot, check } = t, W = (f, a) => page.evaluate(f, a), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => /shader|WebGL.*error/i.test(m.text()) && m.type() === 'error' && errs.push(m.text().slice(0, 300)));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
const start = (pack, type, roads = 4) => W(({ pack, type, roads }) => {
  MB.view3d.setMode('off'); const D = MB.doc, B = MB.buildings, w = D.newWorld('barns'); w.meta.baseBiome = pack; D.load(w);
  D.transact('m', () => { for (let i = 0; i < roads; i++) MB.roads.addRoad({ kind: 'free', x: -420, y: -i * 520 }, { kind: 'free', x: 420, y: -i * 520 }, null, 'residential-street'); });
  D.transact('z', () => { for (const s of D.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'industrial', 'low', { biome: null }); });
  if (type) D.transact('k', () => D.list('buildings').forEach((b) => D.update('buildings', b.id, { buildingType: type })));
  const seen = {}, bad = [], signs = [], bigs = { yes: 0, no: 0 };
  for (const b of D.list('buildings')) {
    const r = b.resolved, ty = B.type(b.buildingType); if (!r) continue;
    const put = (l, rr, poly, key) => { seen[key] = (seen[key] || 0) + 1; let any = false; for (let i = 0; i < poly.length; i++) { const ds = MB.barn3d.doors(l, rr, poly, i, null); any = any || ds.length > 0; for (const o of MB.barn3d.windows(l, rr, poly, i)) if (ds.some((d) => Math.abs(d.d - o.d) < (d.w + o.w) / 2)) bad.push([key, i]); } return any; };
    const m = MB.barn3d.of(b, r, ty); if (m) put(m, r, r.footprint, m.look);
    for (const s of r.sections || []) if (s.id === 'barn' || (r.farm && s.name === 'Machine shed' && /^(rj|oki)-/.test(pack))) { // (a Japanese farm laid out as areas keeps a machine shed, no barn: js/farm-rules.js)
      const rr = Object.assign({}, r, { facades: null }, s), l = MB.barn3d.of({ seed: b.seed, _sec: true }, rr, ty); if (l) bigs[put(l, rr, s.footprint, l.look + '+') ? 'yes' : 'no']++; }
    if (B.FARMS.includes(B.character(ty))) signs.push(B.shopName(b, 'farm-' + B.character(ty), 0));
  }
  return { seen, bad, signs, bigs };
}, { pack, type, roads });
const settle = async () => { for (let i = 0; i < 90; i++) { await wait(200); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await wait(500); };

const ne = await start('northeast-colonial'); console.log(JSON.stringify(ne.seen), JSON.stringify(ne.bigs), ne.signs.slice(0, 6).join(' | '));
const looks = new Set(Object.keys(ne.seen).map((k) => k.replace('+', '')));
check('Northeast farms roll all four barns', ['classic', 'gray', 'dairy', 'shed'].every((l) => looks.has(l)), ne.seen);
check('every barn behind a farmhouse has its big doors', ne.bigs.yes > 5 && !ne.bigs.no, ne.bigs);
check('no window behind a big door', !ne.bad.length, ne.bad.slice(0, 5));
check('a farm stand is never called a bank', ne.signs.length > 5 && !ne.signs.some((s) => /bank|savings|trust/i.test(s)), ne.signs.slice(0, 8));
const again = await start('northeast-colonial'); check('the same looks come back each time', JSON.stringify(again.seen) === JSON.stringify(ne.seen));

const field = async (name) => { await W(() => { const b = MB.doc.list('buildings')[2], p = b.resolved.footprint[0]; MB.view3d.setMode('full'); MB.view3d.lookAt(p[0], p[1] + 30, 60, 180, -30); }); await settle(); const r = await W(() => {
  let o = MB.view3d.closeHost(); o = o.scene || o; while (o.parent) o = o.parent; const P = MB.surfaces.PATS, n = { corn: 0, coil: 0, flat: 0 };
  o.traverse((m) => { const a = m.isMesh && m.userData.kind === 'paving' && m.geometry.attributes.sp; if (!a) return; for (let i = 0; i < a.count; i += 3) { const k = P[Math.floor(a.getZ(i) + 0.01) - 1]; if (k === 'corn' || k === 'coil') { n[k]++; if (m.userData.flat) n.flat++; } } }); return n; }); await shot(name); return r; };
await start('northeast-colonial', 'farm-pumpkins', 1); const corn = await field('barns-corn.png');
check('corn stands in leafy rows', corn.corn > 200, corn); check('corn and bales are nothing to walk on', !corn.flat, corn);
await start('northeast-colonial', 'farm-hay', 1); const hay = await field('barns-hay.png'); check('bales show their coils', hay.coil > 20, hay);
for (const [pack, look] of [['jh-valley', 'west'], ['rj-satoyama', 'steel']]) { const r = await start(pack, null, 3); console.log(pack, JSON.stringify(r.seen)); const k = Object.keys(r.seen).map((q) => q.replace('+', '')); check(`${pack}: its own kind of barn`, k.length > 0 && k.every((q) => q === look) && !r.bad.length, r.seen); }
// the grounds' shader is compiled in families (js/view3d.js SURF_FAMILIES): every kind belongs to exactly one
{ const src = (await import('node:fs')).readFileSync(new URL('../js/view3d.js', import.meta.url), 'utf8'), F = JSON.parse(/SURF_FAMILIES = (\[\[.*?\]\]);/.exec(src)[1]).flat().sort((x, y) => x - y), n = await W(() => MB.surfaces.PATS.length); check('every kind of ground is in one shader family', F.length === n && F.every((c, i) => c === i + 1), { n, F: F.length }); }
check('nothing broke while drawing', !errs.length, errs.slice(0, 3));
await t.done();
