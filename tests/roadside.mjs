// The Roadside button (js/roadside-lots.js, js/civic-tool.js): every rest area beside a highway with its ramps, every truck
// stop on a street, each put down with the tool. `node roadside.mjs [kind..] [--shots dir] [--hills] [--left] [--look n]`
import path from 'node:path';
import { boot, OUT } from './harness.mjs';
const arg = process.argv.slice(2), has = (k) => arg.includes('--' + k), val = (k, d) => (has(k) ? arg[arg.indexOf('--' + k) + 1] : d), ALL = ['roadside', 'restarea', 'welcome', 'plaza', 'truckstop', 'travel', 'truckplaza'], kinds = arg.filter((a) => ALL.includes(a)), dir = val('shots', ''), views = val('views', 'top,oblique,front').split(',');
const t = await boot('roadside-' + (kinds.join('-') || 'all') + (has('left') ? '-left' : '')), { page, open, check } = t, W = (fn, a) => page.evaluate(fn, a), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 30000 });
const shot = (n) => page.screenshot({ path: path.join(dir || OUT, n + '.png') });
for (const kind of kinds.length ? kinds : ALL) {
  await W(([left, hills]) => {
    document.querySelectorAll('#modal-root .modal-back, #modal-root > *').forEach((e) => e.remove()); MB.view3d.setMode('off'); const D = MB.doc, w = D.newWorld('road'); w.meta.baseBiome = left ? 'rj-roadside' : 'suburban-midwest'; if (left) w.meta.driveSide = 'left'; D.load(w); if (hills) { MB.terrain.ensure(); for (let k = 0; k < 5; k++) { MB.terrain.brush('raise', 70, 150, 240, 1.6); MB.terrain.brush('raise', 60, -300, 200, 1.4); } }
    D.transact('r', () => { const P = (x, y) => ({ kind: 'free', x, y }); MB.roads.addRoad(P(-520, 0), P(520, 0), { x: 0, y: 26 }, 'highway'); MB.roads.addRoad(P(-400, -420), P(400, -420), null, 'arterial'); });
  }, [has('left'), has('hills')]);
  if (has('look')) await W((n) => { window.LOOK = n; }, +val('look', 0));
  await sleep(400);
  const on = await W((k) => MB.restCarve.RULES.KINDS[k].on, kind), at = on === 'highway' ? [10, 60] : [0, -360];
  await W((k) => { const C = MB.roadsideLots; if (window.LOOK != null) { const was = MB.restDesigns.LOOKS[k]; MB.restDesigns.LOOKS[k] = [was[window.LOOK]]; } const q = C.LIST.find((x) => x.id === k); MB.roadsideTool.pick(q, q.sizes[0]); }, kind);
  await W(([x, y]) => { MB.view.cam.x = x; MB.view.cam.y = y; MB.view.cam.zoom = 1.5; MB.view.request(); }, at); await sleep(200);
  const px = await W(([x, y]) => { const [a, b] = MB.view.w2s(x, y), r = document.querySelector('canvas').getBoundingClientRect(); return [a + r.left, b + r.top]; }, at); await page.mouse.move(px[0] - 30, px[1], { steps: 2 }); await page.mouse.move(...px, { steps: 3 }); await sleep(250); await shot(`roadside-${kind}-ghost`);
  await page.mouse.click(...px); await sleep(900);
  const got = await W(() => {
    const D = MB.doc, b = D.list('buildings').find((q) => q.designId), T = [...document.querySelectorAll('.toast')].map((e) => e.textContent); if (!b) return { none: T, spot: JSON.stringify(MB.roadsideTool.spot(10, 60, 98, 40.56, MB.roadsideLots.LIST[0])).slice(0, 300) }; const L = b.resolved.shore, y = MB.furniture.pad(b), ramps = D.list('roads.segments').filter((s) => MB.roads.type(s).ramp);
    const free = ramps.flatMap((s) => [s.from, s.to]).filter((n) => MB.roads.segsAt(n).length === 1).map((n) => MB.roads.node(n)).map((n) => y.local([n.x, n.y]).map(Math.round));
    const mine = b.resolved.footprint.map((p) => y.local(p).map((v) => Math.round(v * 10) / 10)); const rise = (() => { const q = [...L.flats.map((f) => Math.abs(f.z1 - f.z) / (L.cuts.length ? f.at[3] : 19))]; return Math.round(Math.max(...q) * 1000) / 1000; })(); return { id: b.id, ends: L.flats.map((f) => [f.z, f.z1, Math.round(MB.terrain.groundAt(...y.world(f.at[0] < 1 ? 1 : f.at[2] - 1, L.vc || 1)) * 100) / 100]), rise, type: b.buildingType, design: b.designId, L: L && { kind: L.rest, W: L.W, vc: L.vc, base: L.base, q: L.building }, mine, ramps: ramps.length, free, hwy: D.list('roads.segments').filter((s) => MB.roads.type(s).divided).length, polys: y.polys.length, trees: y.trees.length, lights: y.lights.length, cars: y.props.length, wrong: b.resolved.flags || null };
  });
  check(`${kind}: put down with the tool, its grounds with it`, got.L && got.L.kind === kind && got.polys > 0 && got.trees > 4, got);
  if (got.L) { check(`${kind}: its building where the plan has it`, Math.abs(Math.min(...got.mine.map((p) => p[0])) - got.L.q[0]) < 0.3 && Math.abs(Math.min(...got.mine.map((p) => p[1])) - got.L.q[1]) < 0.3, [got.mine, got.L.q]);
    if (on === 'highway') check(`${kind}: ramps off the highway and back on, each ending at its lot's drive`, got.ramps === 4 && got.free.length === 2 && got.free.every((p) => Math.abs(p[1] - got.L.vc) < 1.6 && (Math.abs(p[0]) < 2 || Math.abs(p[0] - got.L.W) < 2)) && got.hwy === 3, got);
  }
  if (got.L) check(`${kind}: no way in too steep`, got.rise <= (on === "highway" ? 0.1 : 0.15), got.rise);
  await shot(`roadside-${kind}-map`);
  if (dir && got.L) {
    await W(() => MB.view3d.setMode('full')); await sleep(2500);
    const c = await W((id) => { const b = MB.doc.get('buildings', id), y = MB.furniture.pad(b), L = b.resolved.shore, m = y.world(L.W / 2, L.D / 2), h = y.world(...[(L.building[0] + L.building[2]) / 2, L.building[1]]), f = b.resolved.frontDir; const cp = y.fuels.find((k) => !k.pumps[0].along), tb = L.areas.find((q) => q.kind === 'picnic table'); return { m, h, n: y.world(L.cuts.length ? L.cuts[L.cuts.length - 1][0] + 6 : L.W - 4, L.cuts.length ? 6 : L.vc), e: y.world(L.cuts.length ? (L.cuts[0][0] + L.cuts[0][1]) / 2 : 4, L.cuts.length ? 3 : L.vc), p: cp && y.world((cp.canopy[0] + cp.canopy[2]) / 2, cp.canopy[1]), t: tb && y.world(tb.rect[0], tb.rect[1]), W: L.W, a: (Math.atan2(f[1], f[0]) * 180) / Math.PI }; }, got.id);
    const V = { top: [c.m, c.W * 1.15, 0, -88], oblique: [c.m, c.W * 0.85, 35, -38], front: [c.h, 42, 14, -16], low: [c.m, c.W * 0.5, -50, -14], mouth: [c.e, 60, 30, -22], inn: [c.n, 45, 20, -30], out: [c.e, 45, 20, -30], pumps: [c.p || c.h, 26, 24, -9], park: [c.t || c.h, 26, -20, -14] };
    for (const v of views) { const [p, d, yw, pt] = V[v]; await W(([p, d, y, q]) => MB.view3d.lookAt(p[0], p[1], d, y, q), [p, d, 270 - c.a + yw, pt]); for (let i = 0; i < 40; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && !MB.worksLive.stats().busy)) break; } await sleep(900); await shot(`rest-${kind}-${v}`); }
  }
  // one Undo takes all of it back
  await W(() => { MB.view3d.setMode('off'); MB.doc.undo(); }); await sleep(200); check(`${kind}: one Undo takes it back, ramps and all`, await W(() => !MB.doc.list('buildings').some((b) => b.designId) && MB.doc.list('roads.segments').length === 2));
}
await t.done();
