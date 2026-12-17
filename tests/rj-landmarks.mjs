// Rural Japan landmarks (RURAL_JAPAN_PACKS_PLAN.md phase 7, js/landmark-designs.js): a castle keep
// on its stone base, a village shrine up stone steps, a gassho house, a hot-water field
// ('yubatake'), a fire-watch ladder ('fire-ladder') and brigade shed, a wooden country station, a
// breakwater lighthouse, a rice terraces viewpoint (an open rest hut). Every map has them; each stands at its planned height; the 3D view builds
// them, steam over the hot-water field; nothing clashes; an older map picks them up (99 -> 100).
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
import { boot } from './harness.mjs';
const t = await boot('rj-landmarks');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const IDS = await W(() => MB.defaults.ruralJapanLandmarks);
check('eight rural Japan landmark designs', IDS.length === 8, IDS);
const placed = await W((IDS) => {
  const w = MB.doc.newWorld('landmarks');
  MB.doc.load(w);
  const D = MB.doc, B = MB.buildings, out = [];
  const missing = IDS.filter((id) => !D.list('designs').some((d) => d.id === id));
  D.transact('landmarks', () => {
    // a footpath up to where the shrine goes (index 1: -400, 300), which it snaps to the head of
    D.add('footpaths', { id: 'fp-shrine', pathType: 'walkway', points: [[-404, 240], [-402, 286]] });
    IDS.forEach((id, i) => {
      const d = D.list('designs').find((x) => x.id === id);
      if (!d) return;
      const lot = Object.assign({ id: D.uid('lot', 'lots') }, B.freeLot(d, -600 + (i % 4) * 200, 300 - Math.floor(i / 4) * 200));
      D.add('lots', lot);
      B.create(lot, d.buildingType || 'landmark', true, d.id);
      const b = B.onLot(lot.id);
      if (b) out.push(b.id);
    });
  });
  return {
    missing,
    list: out.map((id) => {
      const b = D.get('buildings', id), r = b.resolved;
      // the top: the highest section's roof plus its spire, or the main part's
      const tops = [r.height + (r.spire || 0)];
      for (const s of r.sections || []) tops.push((s.z || 0) + (s.height || 0) + (s.spire || 0));
      const dogs = (r.sections || []).filter((s) => s.structure === 'komainu').map((s) => MB.poly.centroid(s.footprint));
      const torii = (r.sections || []).filter((s) => s.structure === 'torii').map((s) => MB.poly.centroid(s.footprint))[0] || null;
      const yard = MB.garden.of(b), yp = yard ? yard.props.map((p) => p.t) : [];
      return { id: b.designId, bid: b.id, h: Math.round(Math.max(...tops)), secs: (r.sections || []).length, at: MB.poly.centroid(r.footprint), fd: r.frontDir, dogs, torii, kura: yp.includes('kura'), pond: yp.includes('firepond') };
    }),
  };
}, IDS);
console.log(JSON.stringify(placed.list.map(({ at, fd, dogs, torii, kura, pond, ...x }) => x)));
check('every map has them', placed.missing.length === 0, placed.missing);
const H = Object.fromEntries(placed.list.map((x) => [x.id, x.h]));
// heights from the plan (each design's comment): within a few metres
const WANT = { 'd-rj-castle-keep': [18, 22], 'd-rj-village-shrine': [5, 7], 'd-rj-gassho-house': [3, 5], 'd-rj-yubatake': [1, 3], 'd-rj-fire-lookout': [11, 13], 'd-rj-wood-station': [3, 5], 'd-rj-breakwater-light': [13, 16], 'd-rj-terrace-view': [3, 5] };
const off = Object.entries(WANT).filter(([id, [a, b]]) => !(H[id] >= a && H[id] <= b));
check('each stands at its planned height', placed.list.length === 8 && off.length === 0, off.map(([id, r]) => [id, H[id], r]));
{
  const sh = placed.list.find((x) => x.id === 'd-rj-village-shrine'), end = [-402, 286], dn = [-2 / Math.hypot(2, 46), -46 / Math.hypot(2, 46)];
  const gap = sh && sh.torii ? Math.hypot(sh.torii[0] - end[0], sh.torii[1] - end[1]) : null, facing = sh ? sh.fd[0] * dn[0] + sh.fd[1] * dn[1] : 0;
  check('the shrine snaps to the head of a footpath near it, facing down it, its torii at the path end', gap != null && gap < 1.5 && facing > 0.98, { gap, facing, torii: sh && sh.torii, fd: sh && sh.fd });
}

const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 99;
  const ids = MB.defaults.ruralJapanLandmarks;
  w.designs = w.designs.filter((d) => !ids.includes(d.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  return { n: m.designs.filter((d) => ids.includes(d.id)).length, version: m.version };
});
const shrine = placed.list.find((x) => x.id === 'd-rj-village-shrine');
check('the shrine has a guardian dog either side of the head of its steps', shrine && shrine.dogs.length === 2, shrine && shrine.dogs);
const gassho = placed.list.find((x) => x.id === 'd-rj-gassho-house');
check('the gassho house keeps a kura and a fire pond in its yard', gassho && gassho.kura && gassho.pond, gassho && [gassho.kura, gassho.pond]);
check('an older map picks up the new landmark designs', mig.n === 8 && mig.version >= 100, mig);

await W(() => MB.view3d.setMode('full'));
await settle();
const steam = await W(() => MB.view3d.stats.steam || 0);
check('the hot-water field steams', steam >= 4, steam);
const a = await clashAudit(page);
check('nothing drawn passes through anything else', clashOk(a), clashBad(a));
for (const L of placed.list) {
  const far = Math.max(60, Math.min(420, H[L.id] * 1.5 + 30));
  await W(([x, y, d, yaw, h]) => {
    MB.view3d.lookAt(x, y, d, yaw, -10);
    MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + h * 0.35 }));
  }, [L.at[0], L.at[1], far, (Math.atan2(-L.fd[0], -L.fd[1]) * 180) / Math.PI + 25, H[L.id]]);
  await settle();
  await shot('landmark-' + L.id.replace(/^d-/, '') + '.png');
}
// close: the castle, the shrine's steps, the hot-water field, the fire ladder
for (const [id, d, nm, p] of [['d-rj-castle-keep', 60, 'castle-close', -8], ['d-rj-village-shrine', 34, 'shrine-close', -12], ['d-rj-yubatake', 34, 'yubatake-close', -30], ['d-rj-fire-lookout', 40, 'fire-close', -8], ['d-rj-gassho-house', 44, 'gassho-close', -24], ['d-rj-breakwater-light', 50, 'breakwater-close', -12]]) {
  const g = placed.list.find((x) => x.id === id);
  await W(([x, y, d, yaw, p]) => MB.view3d.lookAt(x, y, d, yaw, p), [g.at[0], g.at[1], d, (Math.atan2(-g.fd[0], -g.fd[1]) * 180) / Math.PI + 20, p]);
  await settle();
  await shot('landmark-rj-' + nm + '.png');
}
// the keep's top: chidori gables, the karahafu and shachi
{
  const g = placed.list.find((x) => x.id === 'd-rj-castle-keep');
  await W(([x, y, yaw]) => { MB.view3d.lookAt(x - 4, y, 26, yaw, -6); MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + 15 })); }, [g.at[0], g.at[1], (Math.atan2(-g.fd[0], -g.fd[1]) * 180) / Math.PI + 35]);
  await settle();
  await shot('landmark-rj-castle-top.png');
}
// the karahafu on the second tier, close and raking
{
  const g = placed.list.find((x) => x.id === 'd-rj-castle-keep');
  await W(([x, y, yaw]) => { MB.view3d.lookAt(x - 4, y, 17, yaw, -8); MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + 13 })); }, [g.at[0], g.at[1], (Math.atan2(-g.fd[0], -g.fd[1]) * 180) / Math.PI + 40]);
  await settle();
  await shot('landmark-rj-castle-karahafu.png');
}
// the tetrapods along the breakwater, low and raking
{
  const g = placed.list.find((x) => x.id === 'd-rj-breakwater-light');
  await W(([x, y, yaw]) => MB.view3d.lookAt(x, y, 16, yaw, -10), [g.at[0], g.at[1], (Math.atan2(-g.fd[0], -g.fd[1]) * 180) / Math.PI + 70]);
  await settle();
  await shot('landmark-rj-breakwater-tetrapods.png');
}
// up the footpath to the shrine, straight on
{
  const g = placed.list.find((x) => x.id === 'd-rj-village-shrine');
  await W(([yaw]) => MB.view3d.lookAt(-402, 290, 30, yaw, -16), [(Math.atan2(-g.fd[0], -g.fd[1]) * 180) / Math.PI]);
  await settle();
  await shot('landmark-rj-shrine-path.png');
}
// the guardian dogs, from the head of the steps
{
  const g = placed.list.find((x) => x.id === 'd-rj-village-shrine'), m = [(g.dogs[0][0] + g.dogs[1][0]) / 2, (g.dogs[0][1] + g.dogs[1][1]) / 2];
  await W(([x, y, yaw]) => MB.view3d.lookAt(x, y, 9, yaw, -32), [m[0], m[1], (Math.atan2(-g.fd[0], -g.fd[1]) * 180) / Math.PI + 30]);
  await settle();
  await shot('landmark-rj-shrine-dogs.png');
}
// the close level (close-city.js): the lighthouse's gallery and astragals, the hot-water troughs'
// boards and bands, the fire ladder's rungs, cage and bell, the gassho gable's boards and beams
await W(() => MB.closeup.toggle(true));
const closeSettle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && MB.closeup.ready())) break; } await sleep(700); };
for (const [id, k, nm, d, off, pitch, dz] of [['d-rj-breakwater-light', 'lighthouse', 'lighthouse-gallery', 7, 30, -12, (r) => r.zg + 1], ['d-rj-yubatake', 'yubatake', 'yubatake-troughs', 6, 30, -28, (r) => r.zt0 + 0.8], ['d-rj-fire-lookout', 'fire-ladder', 'fire-ladder-close', 6, 15, -6, (r) => r.zp - 1], ['d-rj-gassho-house', 'gassho-gable', 'gassho-gable', 9, 15, -4, (r) => r.top + 3]]) {
  const g = placed.list.find((x) => x.id === id);
  const rec = await W(([bid, k]) => {
    const b = MB.doc.get('buildings', bid), recs = MB.view3d.cityRecsOf(b) || [];
    return recs.find((o) => o.k === k) || null;
  }, [g.bid, k]);
  if (!rec) { check('the ' + k + ' is recorded for the close level', false, id); continue; }
  const z = dz(rec), fx = rec.x, fy = rec.y, yaw = (Math.atan2(-(rec.n ? rec.n[0] : g.fd[0]), -(rec.n ? rec.n[1] : g.fd[1])) * 180) / Math.PI + off;
  await W(([x, y, d, yaw, p, z]) => { MB.view3d.lookAt(x, y, d, yaw, p); MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z })); }, [fx, fy, d, yaw, pitch, z]);
  await closeSettle();
  await shot('landmark-rj-' + nm + '.png');
  const cs = await W(() => Object.assign({}, MB.closeCity.stats));
  check('the close level details the ' + k, (cs[k] || 0) >= 1, cs);
}
await W(() => MB.closeup.toggle(false));
await t.done();
