// The close level's doors, windows and city pieces built a square at a time (js/closeup.js cells):
// everything the old one-circle build drew round the camera is in the squares too (per kind, at
// least as many), on a Manhattan street, brownstones and a Tokyo street; moving the camera builds
// only the squares coming into reach; no square is built twice while it stays in reach.
import { boot } from './harness.mjs';
const t = await boot('close-cells');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { let still = 0; for (let i = 0; i < 300 && still < 4; i++) { await sleep(300); still = (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || (MB.closeup.ready() && !MB.closeup._cells().pending)))) ? still + 1 : 0; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
const PACKS = [['nyc-manhattan-towers', 'commercial', 'high'], ['nyc-brownstone', 'residential', 'medium'], ['tky-ekimae', 'commercial', 'medium']];
// (no rooms saved behind it: each one that is redraws its building's outside, and the squares with it)
await W(() => { MB.roomBake.enabled = false; });
await W((PACKS) => {
  const w = MB.doc.newWorld('close-cells');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  MB.doc.transact('map', () => PACKS.forEach(([p], i) => {
    const y = -i * 300, k = p.startsWith('tky') ? 'jp-street' : p === 'nyc-manhattan-towers' ? 'avenue' : 'residential-street';
    MB.roads.addRoad({ kind: 'free', x: -150, y }, { kind: 'free', x: 150, y }, null, k);
    MB.roads.addRoad({ kind: 'free', x: 0, y: y + 80 }, { kind: 'free', x: 0, y: y - 80 }, null, k);
  }));
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), mid = (g.poly[0][1] + g.poly[g.poly.length - 1][1]) / 2, i = Math.max(0, Math.min(2, Math.round(-mid / 300)));
      for (const side of [1, -1]) MB.zones.setZone(s.id, side, PACKS[i][1], PACKS[i][2], { biome: PACKS[i][0] });
    }
  });
}, PACKS);
await sleep(4000);
for (let i = 0, last = -1; i < 40; i++) { const n = await W(() => MB.doc.list('lots').length); if (n === last) break; last = n; await sleep(1500); }
await W(() => { MB.view3d.setMode('full'); MB.view3d.setHour(14); });
await W(() => MB.closeup.toggle(true));
for (let i = 0; i < PACKS.length; i++) {
  await W((y) => MB.view3d.lookAt(20, y + 12, 30, 90, -8), -i * 300);
  await settle();
  // the old build: one circle round the camera's ground point, the close radius and its margin
  const r = await W(() => {
    const H = MB.view3d.closeHost(), THREE = H.THREE, cp = H.camera.position, x = cp.x, y = -cp.z, h = cp.y - H.meshGroundAt(x, y);
    const R = Math.sqrt(Math.max(0, MB.closeup.radius ** 2 - h * h)) + 6;
    const cells = { cp: { ...MB.closeProps.stats }, cc: { ...MB.closeCity.stats } };
    MB.closeProps.build(THREE, H, x, y, R);
    MB.closeCity.build(THREE, H, x, y, R);
    const one = { cp: { ...MB.closeProps.stats }, cc: { ...MB.closeCity.stats } };
    MB.closeProps.stats = cells.cp; MB.closeCity.stats = cells.cc; // (put back)
    const short = [];
    for (const w of ['cp', 'cc']) for (const k in one[w]) if (k !== 'tris' && (cells[w][k] || 0) < one[w][k]) short.push(`${w}.${k} ${cells[w][k] || 0} < ${one[w][k]}`);
    return { short, kinds: Object.keys(one.cp).length + Object.keys(one.cc).length, tris: [one.cp.tris + one.cc.tris, cells.cp.tris + cells.cc.tris] };
  });
  console.log(PACKS[i][0], JSON.stringify(r));
  check(PACKS[i][0] + ': every kind the one-circle build drew is in the squares', r.short.length === 0 && r.kinds > 1, r.short);
}
// moving 40 m along the street builds only the new squares
const moved = await W(async () => {
  const n0 = MB.closeup._cells().built;
  const c = MB.view3d.camera();
  MB.view3d.setCamera({ ...c, x: c.x + 40 });
  await new Promise((r) => setTimeout(r, 2500));
  return { built: MB.closeup._cells().built - n0, size: MB.closeup._cells().size };
});
check('moving 40 m builds only the squares coming into reach', moved.built > 0 && moved.built < moved.size, moved);
await t.done();
