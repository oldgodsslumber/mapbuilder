// A regional pack's own ground (PACK_AUDIT.md follow-up, biome.ground, view3d GROUND_RAMPS): the
// Desert Southwest's ground is sand and caliche, farm country's summer grass, the rest lawn green;
// painting a region of another pack recolours the ground under it; an older map's packs take it.
import { boot } from './harness.mjs';
const t = await boot('pack-ground');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// the ground's colour straight down at a point, read from the ground meshes' vertex colours
const groundAt = (x, y) => W(([x, y]) => {
  const H = MB.view3d.closeHost(), g = H.groups.ground;
  let best = null;
  g.traverse((m) => {
    if (!m.isMesh || !m.geometry.attributes.color) return;
    const p = m.geometry.attributes.position, c = m.geometry.attributes.color;
    for (let i = 0; i < p.count; i++) {
      const d = Math.hypot(p.getX(i) - x, -p.getZ(i) - y);
      if (!best || d < best.d) best = { d, k: [c.getX(i), c.getY(i), c.getZ(i)] };
    }
  });
  return best ? best.k.map((v) => Math.round(Math.pow(v, 1 / 2.2) * 255)) : null;
}, [x, y]);

// a map with land: generate a little so there are ground chunks
const land = async (pack) => {
  await W((pack) => {
    const w = MB.doc.newWorld('ground-' + pack);
    w.meta.baseBiome = pack;
    MB.doc.load(w);
    MB.terrain.ensure();
    MB.view3d.setMode('full');
  }, pack);
  await settle();
};
await land('desert-southwest');
const desert = await groundAt(0, 0), flat = await W(() => { const f = MB.view3d.closeHost().groups.flat; return f && f.visible ? f.material.color.toArray().map((v) => Math.round(Math.pow(v, 1 / 2.2) * 255)) : null; });
console.log('desert', JSON.stringify(desert), JSON.stringify(flat));
const k = desert || flat;
check('the Southwest\'s ground is sand, not lawn (red above green)', k && k[0] > k[1] && k[0] > 120, k);
await W(() => MB.view3d.setCamera({ x: 0, y: 0, z: 0, yaw: 30, pitch: -25, dist: 160 }));
await settle();
await shot('pack-ground-desert.png');
await land('suburban-midwest');
const lawn = (await groundAt(0, 0)) || (await W(() => MB.view3d.closeHost().groups.flat.material.color.toArray().map((v) => Math.round(Math.pow(v, 1 / 2.2) * 255))));
check('a lawn pack\'s ground is green', lawn && lawn[1] > lawn[0], lawn);
// a region of the Southwest painted on the lawn map: the ground under it turns to sand
await W(() => MB.doc.transact('region', () => MB.doc.add('biomeRegions', { id: MB.doc.uid('br', 'biomeRegions'), biome: 'desert-southwest', polygon: [[-100, -100], [100, -100], [100, 100], [-100, 100]] })));
await settle();
const inR = await groundAt(0, 0), outR = await groundAt(220, 220);
console.log('region', JSON.stringify(inR), JSON.stringify(outR));
check('a region of the Southwest turns its ground to sand', !inR || (inR[0] > inR[1] && outR && outR[1] > outR[0]), [inR, outR]);
await land('rural-farmland');
const farm = (await groundAt(0, 0)) || (await W(() => MB.view3d.closeHost().groups.flat.material.color.toArray().map((v) => Math.round(Math.pow(v, 1 / 2.2) * 255))));
check('farm country\'s ground is drier than lawn', farm && farm[0] > lawn[0] + 10, [farm, lawn]);
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 62;
  for (const b of w.styleLibrary.biomes) delete b.ground;
  const m = MB.doc.migrate(w);
  return m.styleLibrary.biomes.filter((b) => b.ground).map((b) => b.id + ':' + b.ground);
});
check('an older map\'s packs take their ground', mig.includes('desert-southwest:desert') && mig.includes('rural-farmland:dry'), mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
