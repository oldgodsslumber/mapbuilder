// Every business on a parking lot (js/lot-plan.js, js/furniture.js pad) can be walked up to from the street: a path from
// the sidewalk to its front walk, off the driveways, the stalls and the drive-up lane; no light post or street tree
// in a way in or before its sign; the same lot every time.
//   node tests/lot-paths.mjs [--shots dir] [--part 1/2]
import path from 'path'; import { boot } from './harness.mjs';
const arg = (k) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : ''; }, dir = arg('shots'), part = arg('part').split('/').map(Number);
const t = await boot('lot-paths' + part.join('-')), { page, open, check } = t, W = (f, a) => page.evaluate(f, a), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
const PACKS = ['suburban-midwest', 'desert-southwest', 'coastal-new-england', 'pacific-northwest', 'sunbelt-gulf', 'rural-farmland'].filter((p, i) => part.length < 2 || i % part[1] === part[0] - 1);
const all = [];
for (const biome of PACKS) {
  const rows = await W(async (biome) => {
    const D = MB.doc, B = MB.buildings, F = MB.furniture, G = MB.geom, w = D.newWorld('paths'); w.meta.baseBiome = biome; D.load(w);
    const road = (D.list('styleLibrary.roadTypes').find((q) => (q.sidewalk || 0) >= 1.5 && !q.noCars && q.surface !== 'dirt') || {}).id;
    D.transact('map', () => { for (let i = 0; i < 6; i++) MB.roads.addRoad({ kind: 'free', x: -190, y: i * -230 }, { kind: 'free', x: 190, y: i * -230 }, null, road); });
    D.transact('zones', () => { for (const s of D.list('roads.segments')) { const i = Math.round(-MB.roads.geo(s).poly[0][1] / 230); for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, i > 3 ? 'office' : 'commercial', ['low', 'medium', 'low', 'high', 'low', 'medium'][i], { biome }); } });
    await new Promise((r) => setTimeout(r, 1500));
    const out = [], over = (a, b, e = 0.05) => a.u0 < b.u1 - e && a.u1 > b.u0 + e && a.v0 < b.v1 - e && a.v1 > b.v0 + e;
    for (const b of D.list('buildings')) {
      if (!b.lotPlan || !b.resolved || !b.resolved.footprint) continue; const y = F.pad(b), ch = B.character(B.type(b.buildingType)); if (!y) continue; const bad = [], q = { id: b.id, type: b.buildingType, ch, plan: y.plan || '', stalls: y.stalls.length, bad, lane: !!y.lane }; out.push(q); if (ch === 'police' || ch === 'firehouse') continue;
      const ways = (y.walks || []).concat((y.marks || []).filter((m) => m.t === 'zebra')), first = (y.walks || []).find((m) => m.v0 < 0.1);
      if (!first) bad.push('no path from the street'); else if ((b.resolved.lot || {}).fuel) { // (a gas station's goes round its pumps: every leg touches the one before)
        const on = [first], near = (a, c) => a.u0 < c.u1 + 0.1 && a.u1 > c.u0 - 0.1 && a.v0 < c.v1 + 0.1 && a.v1 > c.v0 - 0.1; for (let i = 0; i < on.length; i++) for (const m of ways) if (!on.includes(m) && near(on[i], m)) on.push(m); if (!on.some((m) => near(m, y.walk))) bad.push('the path never gets to the front walk');
        const L = b.resolved.lot, R = (q) => ({ u0: q[0], v0: q[1], u1: q[2], v1: q[3] }), what = { stall: y.stalls, 'car at a pump': L.spots.map(R), 'pump island': L.islands.map(R), driveway: y.entries.map((e) => ({ u0: e.u0, u1: e.u1, v0: 0, v1: 3 })), building: [R(L.building)], light: y.lights.map((l) => ({ u0: l.u - 0.2, u1: l.u + 0.2, v0: l.v - 0.2, v1: l.v + 0.2 })) }; for (const k in what) if (what[k].some((s) => on.some((m) => over(s, m)))) bad.push(`a ${k} on the path`);
      } else {
        const line = ways.filter((m) => Math.abs(m.u0 - first.u0) < 0.05 && Math.abs(m.u1 - first.u1) < 0.05).sort((a, c) => a.v0 - c.v0); let v = 0; for (const m of line) if (m.v0 < v + 0.1) v = Math.max(v, m.v1);
        if (v < y.walk.v0 - 0.1) bad.push(`the path stops ${(y.walk.v0 - v).toFixed(1)} m short`); if (first.u1 < y.walk.u0 || first.u0 > y.walk.u1) bad.push('the path misses the front walk');
        const p = { u0: first.u0, u1: first.u1, v0: 0, v1: y.walk.v0 };
        if (y.entries.some((e) => e.u0 < p.u1 && e.u1 > p.u0)) bad.push('the path comes in at a driveway'); if (y.stalls.some((s) => over(s, p))) bad.push('a stall on the path');
        if (y.lane && over({ u0: y.lane.u - y.lane.w / 2, u1: y.lane.u + y.lane.w / 2, v0: y.lane.v0, v1: y.lane.v1 }, p)) bad.push('the path crosses the drive-up lane');
        if (y.lights.some((l) => l.u > p.u0 - 0.2 && l.u < p.u1 + 0.2 && l.v < p.v1)) bad.push('a light on the path'); if (y.signs.some((s) => s.u > p.u0 - 0.8 && s.u < p.u1 + 0.8)) bad.push('a sign on the path');
      }
      if (y.lights.some((l) => y.entries.some((e) => l.u > e.u0 + 0.1 && l.u < e.u1 - 0.1 && l.v < (e.v1 || y.strip) + 0.5))) bad.push('a light post in a driveway');
      const lot = D.get('lots', b.lot), seg = MB.roads.seg(lot.frontageSegment); if (seg && F.signsOn(seg.id).length) { const g = MB.roads.geo(seg); for (const s of F.signsOn(seg.id)) for (const tr of MB.treegen.forSeg(seg)) { const st = MB.roads.stationAt(g, tr.x, tr.y); if (st.side === s.side && Math.abs(st.s - s.s) < s.hw + 1.5) { bad.push('a street tree before a sign on its road'); break; } } }
      q.same = JSON.stringify(B.resolve(b).lot) === JSON.stringify(b.resolved.lot);
    }
    return out;
  }, biome);
  const n = {}; for (const r of rows) { const k = r.ch + (r.plan ? ' areas' : ' older'); n[k] = (n[k] || 0) + 1; } console.log(biome, rows.length, JSON.stringify(n));
  const bad = rows.filter((r) => r.bad.length); check(`${biome}: every lot has a way in on foot, its lights and signs clear`, rows.length > 8 && !bad.length, [bad.length, bad.slice(0, 5).map((r) => [r.type, r.plan, r.bad])]);
  check(`${biome}: the same lots every time`, rows.every((r) => r.same), rows.filter((r) => !r.same).map((r) => r.type).slice(0, 5)); all.push(...rows);
  if (dir) {
    await W(() => MB.view3d.setMode('full')); const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(200); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); }; const seen = new Set();
    for (const r of rows) { const k = r.ch + !!r.plan; if (seen.has(k)) continue; seen.add(k); const c = await W((id) => { const b = MB.doc.get('buildings', id), f = MB.buildings.frontFrame(MB.doc.get('lots', b.lot)), e = f.ext(MB.doc.get('lots', b.lot).polygon); return { m: f.world((e.u0 + e.u1) / 2, e.v1 * 0.42), n: (Math.atan2(f.v[1], f.v[0]) * 180) / Math.PI, d: Math.max(38, Math.max(e.u1 - e.u0, e.v1) * 1.15) }; }, r.id);
      await W((a) => MB.view3d.lookAt(...a), [c.m[0], c.m[1], c.d, 90 - c.n + 22, -42]); await settle(); await page.screenshot({ path: path.join(dir, `${biome.slice(0, 6)}-${r.ch}${r.plan ? '-areas' : '-older'}.png`) }); }
    await W(() => MB.view3d.setMode('map')).catch(() => {});
  }
}
if (part.length < 2) check('most are laid out as areas', all.filter((r) => r.plan).length > all.length * 0.5, [all.filter((r) => r.plan).length, all.length]);
await t.done();
