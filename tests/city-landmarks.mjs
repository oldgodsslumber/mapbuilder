// The city packs' landmark designs (PACK_AUDIT.md step 3, js/landmark-designs.js): New York's Art
// Deco spire tower, Gothic cathedral and terminal; Chicago's water tower, black bundled-tube tower,
// museum and park fieldhouse; New Orleans' triple-spired cathedral and colonial hall; old New England's meeting
// house and town hall. Every map has them; each placed stands at the height the plan gives it
// (big ones at 50-75% of true size); an older map picks them up (migration 60 -> 61).
import { boot } from './harness.mjs';
const t = await boot('city-landmarks');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const IDS = await W(() => [...MB.defaults.nycLandmarks, ...MB.defaults.chicagoLandmarks, ...MB.defaults.nolaLandmarks, ...MB.defaults.colonialLandmarks]);
check('eleven new landmark designs', IDS.length === 11, IDS);
const placed = await W((IDS) => {
  const w = MB.doc.newWorld('landmarks');
  MB.doc.load(w);
  const D = MB.doc, B = MB.buildings, out = [];
  const missing = IDS.filter((id) => !D.list('designs').some((d) => d.id === id));
  D.transact('landmarks', () => {
    IDS.forEach((id, i) => {
      const d = D.list('designs').find((x) => x.id === id);
      if (!d) return;
      const lot = Object.assign({ id: D.uid('lot', 'lots') }, B.freeLot(d, -600 + (i % 5) * 260, 300 - Math.floor(i / 5) * 300));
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
const WANT = { 'd-nyc-deco-spire': [195, 225], 'd-nyc-cathedral': [55, 66], 'd-nyc-terminal': [20, 40], 'd-chi-water-tower': [42, 52], 'd-chi-black-tower': [255, 320], 'd-chi-museum': [12, 30], 'd-chi-fieldhouse': [7, 12], 'd-nola-cathedral': [36, 44], 'd-nola-colonial-hall': [14, 26], 'd-nec-meeting-house': [25, 40], 'd-nec-town-hall': [36, 44] };
const off = Object.entries(WANT).filter(([id, [a, b]]) => !(H[id] >= a && H[id] <= b));
check('each stands at its planned height', placed.list.length === 11 && off.length === 0, off.map(([id, r]) => [id, H[id], r]));

const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 60;
  w.designs = w.designs.filter((d) => !/^d-(nyc|chi|nola|nec)-/.test(d.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  return { n: m.designs.filter((d) => /^d-(nyc|chi|nola|nec)-/.test(d.id)).length, version: m.version };
});
check('an older map picks up the new landmark designs', mig.n === 11 && mig.version >= 61, mig);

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
await t.done();
