// Sunk streets on real terrain (terrain.js roadProfile ROAD_SINK, view3d holeShapes/cutGround): a
// zoned grid of residential streets over a hill. The ground is cut away over every street, so no
// ground shows above the road at its middle or just inside the curb; the sidewalk's top lies level
// with the lawn behind it; the lawn behind the sidewalk is there (no hole to the sky); a road
// with no sidewalk stays on the ground, its ground not cut. Shots: gfx-tcurb-*.png.
import { boot } from './harness.mjs';
const t = await boot('terrain-curbs');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(900); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  const w = MB.doc.newWorld('terrain-curbs');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  MB.terrain.ensure();
  // a broad hill under the grid, a little off its middle
  for (let k = 0; k < 6; k++) MB.terrain.brush('raise', 60, 40, 260, 1.6);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    for (const y of [-120, 0, 120]) R.addRoad({ kind: 'free', x: -200, y }, { kind: 'free', x: 200, y }, null, 'residential-street');
    for (const x of [-160, 0, 160]) R.addRoad({ kind: 'free', x, y: -180 }, { kind: 'free', x, y: 180 }, null, 'residential-street');
    // a country road with no sidewalk off one end
    R.addRoad({ kind: 'free', x: 200, y: 0 }, { kind: 'free', x: 420, y: 30 }, null, 'rural-road');
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) if (MB.roads.dims(s).sidewalk > 0) for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, 'residential', 'low', { biome: 'suburban-midwest' });
  });
});
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
await W(() => MB.view3d.lookAt(0, 0, 300, 0, -55));
await settle();

const probe = await W(() => {
  const H = MB.view3d.closeHost(), T = H.THREE, ray = new T.Raycaster(), R = MB.roads;
  const hitY = (grp, x, y) => {
    ray.set(new T.Vector3(x, 400, -y), new T.Vector3(0, -1, 0));
    const h = ray.intersectObject(H.groups[grp], true)[0];
    return h ? h.point.y : null;
  };
  const out = { covered: [], walk: [], gap: [], rural: null, sink: [] };
  for (const s of MB.doc.list('roads.segments')) {
    const d = R.dims(s), g = R.geo(s), pr = MB.terrain.roadProfile(s);
    for (const f of [0.3, 0.5, 0.7]) {
      const p = MB.geom.polyAt(g.poly, g.cum, g.len * f), q = MB.geom.polyAt(g.poly, g.cum, Math.min(g.len, g.len * f + 1));
      const l = Math.hypot(q.x - p.x, q.y - p.y) || 1, nx = -(q.y - p.y) / l, ny = (q.x - p.x) / l;
      const at = (o) => [p.x + nx * o, p.y + ny * o];
      const road = hitY('roads', ...at(0)), gr = hitY('ground', ...at(0));
      if (d.sidewalk > 0) {
        // the ground under the road's middle and just inside its curb: cut away, or below the road
        for (const o of [0, d.roadway / 2 - 0.3, -(d.roadway / 2 - 0.3)]) {
          const rz = hitY('roads', ...at(o)), gz = hitY('ground', ...at(o));
          if (gz != null && rz != null && gz > rz - 0.005) out.covered.push([s.id, f, o, +(gz - rz).toFixed(3)]);
        }
        const back = d.total / 2;
        const wz = hitY('roads', ...at(back - 0.4)), lz = hitY('ground', ...at(back + 0.8));
        if (lz == null) out.gap.push([s.id, f]);
        else if (wz != null) out.walk.push(+(wz - lz).toFixed(3));
        const k = pr[Math.floor(pr.length * f)];
        out.sink.push(k.sink || 0);
      } else if (f === 0.5) out.rural = { ground: gr != null, road, gr };
    }
  }
  return out;
});
console.log('probe', JSON.stringify({ covered: probe.covered.slice(0, 8), n: probe.walk.length, walk: [Math.min(...probe.walk), Math.max(...probe.walk)], gap: probe.gap, rural: probe.rural }));
check('no ground over any sunk street', probe.covered.length === 0, probe.covered.slice(0, 8));
check('sidewalks lie level with the lawn behind them', probe.walk.length > 20 && probe.walk.every((v) => Math.abs(v) < 0.06), [Math.min(...probe.walk), Math.max(...probe.walk)]);
check('the lawn behind every sidewalk is there', probe.gap.length === 0, probe.gap);
check('curbed streets sink, mid-block', probe.sink.filter((v) => v > 0.14).length >= probe.sink.length * 0.8, probe.sink);
check('a road with no sidewalk keeps its ground', probe.rural && probe.rural.ground, probe.rural);

const cam = async (x, y, h, yaw, pitch, name) => {
  await W(([x, y, h, yaw, pitch]) => { MB.view3d.lookAt(x, y, 0.01, yaw, pitch); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { x, y, z: MB.view3d.closeHost().meshGroundAt(x, y) + h })); }, [x, y, h, yaw, pitch]);
  await settle();
  await shot('gfx-tcurb-' + name + '.png');
};
await cam(3, -4, 1.7, 45, -16, 'junction'); // a corner of the middle junction, up the hill
await cam(-60, 10, 1.6, 90, -14, 'block'); // along a block's sidewalk
await cam(185, -3, 1.8, 70, -10, 'to-rural'); // where the grid meets the country road
await W(() => MB.view3d.lookAt(0, 0, 260, 30, -40));
await settle();
await shot('gfx-tcurb-over.png');
await t.done();
