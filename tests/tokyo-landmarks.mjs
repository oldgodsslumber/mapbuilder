// Tokyo landmarks (TOKYO_PACKS_PLAN.md phase 6, js/landmark-designs.js): a lattice broadcast tower
// (structure 'lattice-tower'), a great temple gate with its lantern ('temple-gate') before a main
// hall and a five-storey pagoda, a forest shrine behind a great torii ('torii'), a red-brick
// terminal station, a castle's battered stone wall ('ishigaki') with a turret on it, and a
// twin-tower government seat. Every map has them; each stands at its planned height; the 3D view
// builds them; an older map picks them up (migration 73 -> 74).
import { boot } from './harness.mjs';
const t = await boot('tokyo-landmarks');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const IDS = await W(() => MB.defaults.tokyoLandmarks);
check('six Tokyo landmark designs', IDS.length === 6, IDS);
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
const WANT = { 'd-tky-lattice-tower': [245, 255], 'd-tky-temple-gate': [30, 40], 'd-tky-forest-shrine': [8, 16], 'd-tky-brick-station': [16, 30], 'd-tky-castle-moat': [20, 28], 'd-tky-twin-towers': [175, 185] };
const off = Object.entries(WANT).filter(([id, [a, b]]) => !(H[id] >= a && H[id] <= b));
check('each stands at its planned height', placed.list.length === 6 && off.length === 0, off.map(([id, r]) => [id, H[id], r]));

const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 73;
  const ids = MB.defaults.tokyoLandmarks;
  w.designs = w.designs.filter((d) => !ids.includes(d.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  return { n: m.designs.filter((d) => ids.includes(d.id)).length, version: m.version };
});
check('an older map picks up the new landmark designs', mig.n === 6 && mig.version >= 74, mig);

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
// the gate close, from its front: the lantern in the passage
const g = placed.list.find((x) => x.id === 'd-tky-temple-gate');
await W(([x, y, yaw]) => MB.view3d.lookAt(x, y, 30, yaw, -4), [g.at[0], g.at[1], (Math.atan2(-g.fd[0], -g.fd[1]) * 180) / Math.PI + 15]);
await settle();
await shot('landmark-tky-temple-gate-close.png');
await t.done();
