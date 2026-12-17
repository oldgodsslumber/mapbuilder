// San Francisco's flora (REGION_PACK_GUIDE.md 8a, US_PACK_DETAIL_AUDIT.md San Francisco): the
// city's own street trees (Brisbane box, London plane, Victorian box, New Zealand Christmas tree,
// ficus, red flowering gum), the flowering ones in bloom close up (closeup.js blossomFor), and the
// front gardens' fog-belt plants (garden.js desertYard coastal mode: flax, aeoniums, lavender,
// hydrangeas in bark or gravel). Shots sff-*.
import { boot } from './harness.mjs';
const t = await boot('sf-flora');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  const w = MB.doc.newWorld('sf-flora');
  w.meta.baseBiome = 'sf-rows';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    R.addRoad({ kind: 'free', x: -110, y: 0 }, { kind: 'free', x: 260, y: 0 }, null, 'residential-street');
    R.addRoad({ kind: 'free', x: -110, y: -130 }, { kind: 'free', x: 260, y: -130 }, null, 'residential-street');
    R.addRoad({ kind: 'free', x: 0, y: 80 }, { kind: 'free', x: 0, y: -230 }, null, 'residential-street');
    R.addRoad({ kind: 'free', x: 150, y: 80 }, { kind: 'free', x: 150, y: -230 }, null, 'residential-street');
  });
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, 'residential', 'low', { biome: 'sf-rows' }); });
});
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(15));
await W(() => MB.view3d.lookAt(75, -60, 300, 0, -60));
await settle();
const got = await W(() => {
  const kinds = {}, picks = {}, species = {};
  let homes = 0;
  for (const b of MB.doc.list('buildings')) {
    const g = MB.garden.applies(b) ? MB.garden.of(b) : null;
    if (!g) continue;
    homes++;
    for (const fs of g.fenceStyles) kinds['fence:' + fs] = (kinds['fence:' + fs] || 0) + 1;
    for (const p of g.props) {
      const k = p.t === 'patio' ? 'patio:' + p.mat : p.t;
      kinds[k] = (kinds[k] || 0) + 1;
      if (p.u != null && (!picks[p.t] || p.v < picks[p.t].v)) { const q = g.world(p.u, p.v), o = g.world(p.u, p.v - 1); picks[p.t] = { v: p.v, x: q[0], y: q[1], n: [o[0] - q[0], o[1] - q[1]] }; }
    }
  }
  for (const tr of MB.view3d.closeHost().treesNear(75, -60, 400)) species[tr.species] = (species[tr.species] || 0) + 1;
  const trees = MB.view3d.closeHost().treesNear(75, -60, 400);
  const street = (o) => Math.min(Math.abs(o.y), Math.abs(o.y + 130)) < 9 || Math.min(Math.abs(o.x), Math.abs(o.x - 150)) < 9;
  const red = trees.find((o) => o.species === 'nz-christmas-tree' && street(o)) || trees.find((o) => o.species === 'red-flowering-gum' && street(o));
  return { homes, kinds, picks, species, red: red ? { x: red.x, y: red.y, sp: red.species, ax: Math.min(Math.abs(red.y), Math.abs(red.y + 130)) < 9 } : null };
});
console.log('homes', got.homes, JSON.stringify(got.kinds));
console.log('species', JSON.stringify(got.species));
const MB_SPECIES = await W(() => MB.trees.SPECIES.map((x) => x.id));
await shot('sff-aerial.png');
await W(() => MB.closeup.toggle(true));
const view = async (o, n, dist, h, pitch, name, turn = 20) => {
  const yaw = (Math.atan2(-n[0], -n[1]) * 180) / Math.PI + turn;
  await W(([o, dist, h, pitch, yaw]) => { MB.view3d.lookAt(o.x, o.y, dist, yaw, pitch); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + h })); }, [o, dist, h, pitch, yaw]);
  await settle();
  await shot('sff-' + name + '.png');
};
for (const k of ['flax', 'aeonium', 'azalea']) if (got.picks[k]) await view(got.picks[k], got.picks[k].n, 3.5, 1.5, -18, k);
if (got.red) { await view(got.red, got.red.ax ? [1, 0] : [0, 1], 17, 3, 12, 'blossom-' + got.red.sp, 0); const bl = await W(() => MB.closeup.blossom);
  check('the flowering street trees bloom close up, on the drawn crown', bl >= 20, bl); }
check('the coastal front gardens: flax, aeoniums, lavender and hydrangeas', (got.kinds.flax || 0) >= 20 && (got.kinds.aeonium || 0) >= 20 && (got.kinds.azalea || 0) >= 20, got.kinds);
check('bark mulch and gravel under them, no desert plants', (got.kinds['patio:bark'] || 0) >= 10 && !got.kinds.saguaro && !got.kinds.prickly && !got.kinds.wash, got.kinds);
const SF = ['brisbane-box', 'london-plane', 'victorian-box', 'nz-christmas-tree', 'ficus', 'red-flowering-gum'];
check('the city\'s own street trees', SF.every((k) => (got.species[k] || 0) >= 1), got.species);
check('the trees are all known species', SF.every((k) => MB_SPECIES.includes(k)), MB_SPECIES);
await t.done();
