// Okinawa landmarks (OKINAWA_PACKS_PLAN.md phase 6, js/landmark-designs.js): gusuku walls with
// horned corners ('gusuku-wall') round a red hall, a stone arched gate ('arch-gate'), a cape
// lighthouse ('lighthouse'), a public market hall, a seaside Ferris wheel ('ferris-wheel') by a
// podium with a clock tower. Every map has them; each stands at its planned height; the 3D view
// builds them; an older map picks them up (migration 79 -> 80).
import { boot } from './harness.mjs';
const t = await boot('okinawa-landmarks');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const IDS = await W(() => MB.defaults.okinawaLandmarks);
check('five Okinawa landmark designs', IDS.length === 5, IDS);
const placed = await W((IDS) => {
  const w = MB.doc.newWorld('landmarks');
  MB.doc.load(w);
  const D = MB.doc, B = MB.buildings, out = [];
  const missing = IDS.filter((id) => !D.list('designs').some((d) => d.id === id));
  D.transact('landmarks', () => {
    IDS.forEach((id, i) => {
      const d = D.list('designs').find((x) => x.id === id);
      if (!d) return;
      const lot = Object.assign({ id: D.uid('lot', 'lots') }, B.freeLot(d, -600 + (i % 6) * 240, 300 - Math.floor(i / 6) * 300));
      D.add('lots', lot);
      B.create(lot, 'landmark', true, d.id);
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
      return { id: b.designId, h: Math.round(Math.max(...tops)), secs: (r.sections || []).length, at: MB.poly.centroid(r.footprint), fd: r.frontDir };
    }),
  };
}, IDS);
console.log(JSON.stringify(placed.list.map(({ at, fd, ...x }) => x)));
check('every map has them', placed.missing.length === 0, placed.missing);
const H = Object.fromEntries(placed.list.map((x) => [x.id, x.h]));
// heights from the plan (each design's comment): within a few metres
const WANT = { 'd-oki-castle-hall': [10, 14], 'd-oki-arch-gate': [5, 8], 'd-oki-lighthouse': [22, 26], 'd-oki-market-hall': [8, 11], 'd-oki-ferris-wheel': [58, 62] };
const off = Object.entries(WANT).filter(([id, [a, b]]) => !(H[id] >= a && H[id] <= b));
check('each stands at its planned height', placed.list.length === 5 && off.length === 0, off.map(([id, r]) => [id, H[id], r]));

const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 79;
  const ids = MB.defaults.okinawaLandmarks;
  w.designs = w.designs.filter((d) => !ids.includes(d.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  return { n: m.designs.filter((d) => ids.includes(d.id)).length, version: m.version };
});
check('an older map picks up the new landmark designs', mig.n === 5 && mig.version >= 80, mig);

await W(() => MB.view3d.setMode('full'));
await settle();
for (const L of placed.list) {
  const far = Math.max(60, Math.min(420, H[L.id] * 1.5 + 30));
  await W(([x, y, d, yaw, h]) => {
    MB.view3d.lookAt(x, y, d, yaw, -10);
    MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + h * 0.35 }));
  }, [L.at[0], L.at[1], far, (Math.atan2(-L.fd[0], -L.fd[1]) * 180) / Math.PI + 25, H[L.id]]);
  await settle();
  await shot('landmark-' + L.id.replace(/^d-/, '') + '.png');
}
// the arched gate close, from its front, and the castle's gateway
for (const [id, d, nm] of [['d-oki-arch-gate', 18, 'arch-gate-close'], ['d-oki-castle-hall', 55, 'castle-hall-close']]) {
  const g = placed.list.find((x) => x.id === id);
  await W(([x, y, d, yaw]) => MB.view3d.lookAt(x, y, d, yaw, -6), [g.at[0], g.at[1], d, (Math.atan2(-g.fd[0], -g.fd[1]) * 180) / Math.PI + 15]);
  await settle();
  await shot('landmark-oki-' + nm + '.png');
}
await t.done();
