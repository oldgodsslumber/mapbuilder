// Exterior lighting views: a fixed, seeded set of city shots for judging how the outdoors is lit
// (before and after a lighting change, like for like). Four neighbourhoods side by side: Manhattan
// towers (a dense downtown), brownstones (brick fronts), a Midwest suburb and a Tokyo shopping
// street. Shots go to tests/out/gfx-xl-<TAG>-<view>.png (TAG from $XL_TAG, default 'now').
import { boot } from './harness.mjs';
const t = await boot('ext-light');
const { page, open, shot, check } = t;
const TAG = process.env.XL_TAG || 'now';
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(800); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACKS = [['nyc-manhattan-towers', 'commercial', 'high'], ['nyc-brownstone', 'residential', 'medium'], ['suburban-midwest', 'residential', 'low'], ['tky-ekimae', 'commercial', 'medium']];
const ORIGIN = (i) => [(i % 2) * 520, -Math.floor(i / 2) * 420];
await W(([PACKS, OR]) => {
  const w = MB.doc.newWorld('ext-light');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    PACKS.forEach(([p], i) => {
      const [x0, y0] = OR[i];
      const big = p === 'nyc-manhattan-towers' ? 'avenue' : p.startsWith('tky') ? 'jp-street' : 'collector-road';
      const small = p.startsWith('tky') ? 'jp-street' : 'residential-street';
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 }, { kind: 'free', x: x0 + 260, y: y0 }, null, big);
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 - 130 }, { kind: 'free', x: x0 + 260, y: y0 - 130 }, null, small);
      R.addRoad({ kind: 'free', x: x0, y: y0 + 80 }, { kind: 'free', x: x0, y: y0 - 230 }, null, big);
      R.addRoad({ kind: 'free', x: x0 + 150, y: y0 + 80 }, { kind: 'free', x: x0 + 150, y: y0 - 230 }, null, small);
    });
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
      let best = 0, bd = 1e9;
      PACKS.forEach((p, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(m[0] - (x0 + 75), m[1] - (y0 - 75)); if (d < bd) { bd = d; best = i; } });
      const mixed = PACKS[best][0] === 'suburban-midwest' && s.roadType === 'collector-road'; // (the suburb's collectors: shops with car parks, where the parked cars are)
      for (const side of [1, -1]) MB.zones.setZone(s.id, side, mixed ? 'commercial' : PACKS[best][1], mixed ? 'medium' : PACKS[best][2], { biome: PACKS[best][0] });
    }
  });
}, [PACKS, PACKS.map((p, i) => ORIGIN(i))]);
await sleep(4000);
for (let i = 0, last = -1; i < 40; i++) { const n = await W(() => MB.doc.list('lots').length); if (n === last) break; last = n; await sleep(1500); }
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
await W(() => MB.closeup.toggle(true));
for (let i = 0; i < PACKS.length; i++) { const [x0, y0] = ORIGIN(i); await W(([x, y]) => MB.view3d.lookAt(x, y, 300, 0, -60), [x0 + 75, y0 - 75]); await settle(); }

// the views: [name, x, y, dist, yaw, pitch, hour]
const [mx, my] = ORIGIN(0), [bx, by] = ORIGIN(1), [sx, sy] = ORIGIN(2), [jx, jy] = ORIGIN(3);
const VIEWS = [
  ['downtown', mx + 75, my + 2, 45, 90, -6, 14],
  ['brick', bx + 75, by - 130 - 9, 20, 180, -6, 14],
  ['brick2', bx + 75, by - 130 + 9, 20, 0, -6, 14],
  ['suburb', sx + 75, sy - 130, 50, 90, -8, 14],
  ['japan', jx + 75, jy, 40, 90, -7, 14],
  ['aerial', 260, -300, 700, 30, -35, 14],
  ['car', 0, 0, 9, 35, -14, 14], // (placed below on the first parked car found)
  ['dusk', mx + 75, my + 2, 45, 90, -6, 18.6],
  ['dawn', sx + 75, sy - 130, 50, 90, -8, 5.9],
  ['dawn-downtown', mx + 75, my + 2, 45, 90, -6, 6.4],
  ['sunset', sx + 75, sy - 130, 50, 90, -8, 18],
  ['dusk-suburb', sx + 75, sy - 130, 50, 90, -8, 19.2],
  ['night', mx + 75, my + 2, 45, 90, -6, 21],
  ['night-suburb', sx + 75, sy - 130, 50, 90, -8, 21],
  ['night-japan', jx + 75, jy, 40, 90, -7, 21],
  ['night-aerial', 260, -300, 700, 30, -35, 21],
  ['lamp', 0, 0, 16, 60, -22, 21], // (placed below on a street lamp in the suburb)
];
// a parked car: the first vertex of a car paint mesh near the suburb's middle (the same seed, the same car)
const car = await W(([cx, cy]) => {
  const { scene } = MB.view3d.debug();
  let best = null, bd = 1e9;
  scene.traverse((o) => {
    if (!o.isMesh || !o.material || o.material.metalness == null || !o.material.envMap || o.material.transparent || o.material.metalness > 0.9) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 97) {
      const x = p.getX(i) + o.matrixWorld.elements[12], y = -(p.getZ(i) + o.matrixWorld.elements[14]);
      const d = Math.hypot(x - cx, y - cy);
      if (d < bd) { bd = d; best = [x, y]; }
    }
  });
  return best;
}, [sx + 75, sy - 75]);
console.log('car at', car);
if (car) { const v = VIEWS.find((v) => v[0] === 'car'); v[1] = car[0]; v[2] = car[1]; }
// a street lamp: the lamp-carrying pole nearest the suburb's residential street middle
const lamp = await W(([cx, cy]) => {
  let best = null, bd = 1e9;
  for (const seg of MB.doc.list('roads.segments')) for (const p of MB.furniture.polesOn(seg)) {
    if (!p.post && !p.lamp) continue;
    const d = Math.hypot(p.x - cx, p.y - cy);
    if (d < bd) { bd = d; best = [p.x + (p.nx || 0) * 2, p.y + (p.ny || 0) * 2]; }
  }
  return best;
}, [sx + 75, sy - 130]);
console.log('lamp at', lamp);
if (lamp) { const v = VIEWS.find((v) => v[0] === 'lamp'); v[1] = lamp[0]; v[2] = lamp[1]; }
for (const [name, x, y, d, yaw, pitch, hr] of VIEWS) {
  await W((hr) => MB.view3d.setHour(hr), hr);
  if (process.env.XL_TWEAK) await W((code) => { const { scene, renderer } = MB.view3d.debug(); new Function('scene', 'renderer', 'MB', code)(scene, renderer, MB); }, process.env.XL_TWEAK); // (try a setting without editing the app)
  await W(([x, y, d, yaw, pitch]) => MB.view3d.lookAt(x, y, d, yaw, pitch), [x, y, d, yaw, pitch]);
  await settle();
  await shot(`gfx-xl-${TAG}-${name}.png`);
}
// the clock: running, the hour moves on by itself (a day in 6 s here) and wraps past midnight
const clk = await W(async () => {
  MB.view3d.setHour(23.9);
  MB.view3d.setClock({ run: true, dayMin: 0.1 });
  await new Promise((r) => setTimeout(r, 1500));
  const h = MB.view3d.clock().hour;
  MB.view3d.setClock({ run: false, dayMin: 24 });
  return h;
});
check('the clock runs on and wraps past midnight', clk > 0 && clk < 23, clk);
check('shots taken', true, await W(() => MB.doc.list('lots').length));
await t.done();
