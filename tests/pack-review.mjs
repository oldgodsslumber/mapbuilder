// Review shots of regional packs (not part of the suite: run it by hand after building a pack).
// For each pack it lays out a small neighbourhood on its own map: an avenue of shops between
// side streets of houses, flats and apartments, an office street and a works street, all zoned in
// that pack. It then takes three shots in the full 3D view, an aerial, one from the avenue and one
// close up on its sidewalk (Better GFX), into tests/out/review/<pack>.png, <pack>-street.png and
// <pack>-close.png, and writes tests/out/review/index.html to
// look through them.
//   node pack-review.mjs                  the West Coast, Las Vegas and Honolulu packs
//   node pack-review.mjs la-flats sf-rows the packs named
//   node pack-review.mjs all              every regional pack in the library
import fs from 'node:fs';
import path from 'node:path';
import { boot, OUT } from './harness.mjs';
const t = await boot('pack-review');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(800); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const args = process.argv.slice(2);
const packs = await W((args) => {
  const d = MB.defaults.styleLibrary();
  const regional = d.biomes.map((b) => b.id).filter((id) => d.buildingTypes.some((t) => (t.fills || []).some((f) => f.biome === id)));
  if (args[0] === 'all') return regional;
  return args.length ? args : MB.defaults.westPacks;
}, args);
const names = await W(() => Object.fromEntries(MB.defaults.styleLibrary().biomes.map((b) => [b.id, b.name])));
const DIR = path.join(OUT, 'review');
fs.mkdirSync(DIR, { recursive: true });

// the neighbourhood: five streets 120 m apart (the middle one an avenue), three cross streets;
// [y, road type, north side zone, south side zone]
const STREETS = [
  [240, 'residential-street', 'residential/estate', 'residential/low'],
  [120, 'residential-street', 'residential/low', 'residential/medium'],
  [0, 'avenue', 'commercial/medium', 'commercial/high'],
  [-120, 'residential-street', 'office/medium', 'office/high'],
  [-240, 'residential-street', 'residential/high', 'industrial/medium'],
];
const done = [];
for (const pack of packs) {
  const n = await W(({ pack, STREETS }) => {
    const w = MB.doc.newWorld('review ' + pack);
    w.meta.baseBiome = pack;
    MB.doc.load(w);
    const R = MB.roads;
    MB.doc.transact('map', () => {
      for (const [y, type] of STREETS) R.addRoad({ kind: 'free', x: -260, y }, { kind: 'free', x: 260, y }, null, type);
      for (const x of [-260, 0, 260]) R.addRoad({ kind: 'free', x, y: 300 }, { kind: 'free', x, y: -300 }, null, 'residential-street');
    });
    const segs = MB.doc.list('roads.segments');
    MB.doc.transact('zones', () => {
      for (const s of segs) {
        const p = R.geo(s).poly, y = p[0][1];
        if (Math.abs(p[0][1] - p[p.length - 1][1]) > 1) continue; // (the cross streets stay unzoned)
        const st = STREETS.find((q) => Math.abs(q[0] - y) < 1);
        if (!st) continue;
        // which side is north: the side whose normal points to +y
        const dx = p[p.length - 1][0] - p[0][0], north = dx > 0 ? 1 : -1;
        for (const [side, z] of [[north, st[2]], [-north, st[3]]]) {
          const [use, density] = z.split('/');
          MB.zones.setZone(s.id, side, use, density, { biome: pack });
        }
      }
    });
    return MB.doc.list('roads.segments').length;
  }, { pack, STREETS });
  await sleep(3000);
  await W(() => MB.view3d.setMode('full'));
  // (further back over the tall packs, so the towers' tops stay in the frame)
  await W(() => { const top = Math.max(0, ...MB.doc.list('buildings').map((b) => (b.resolved && b.resolved.height) || 0)); MB.view3d.lookAt(0, -40, Math.max(520, 400 + top * 2.2), 205, -36); });
  await settle();
  const count = await W(() => MB.doc.list('buildings').length);
  const clip = await W(() => { const r = document.querySelector('.v3-canvas').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
  await page.screenshot({ path: path.join(DIR, pack + '.png'), clip });
  // at eye level on the avenue's south side, looking east along it past the shops
  await W(() => MB.view3d.lookAt(-110, -4, 34, 86, -5));
  await settle();
  await page.screenshot({ path: path.join(DIR, pack + '-street.png'), clip });
  // close up (Better GFX): on the avenue's sidewalk by a piece of its street furniture (or partway
  // along), looking along the shop fronts at eye height
  await W(() => {
    MB.closeup.toggle(true);
    const F = MB.furniture, av = MB.doc.list('roads.segments').filter((s) => Math.abs(MB.roads.geo(s).poly[0][1]) < 1);
    const o = av.flatMap((s) => (F.streetPropsOn ? F.streetPropsOn(s) : [])).filter((q) => q.k !== 'hydrant' && q.y < 0 && q.x < 0).sort((a, b) => Math.abs(a.x + 90) - Math.abs(b.x + 90))[0];
    const x = o ? o.x : -90, y = o ? o.y : -12, nx = o ? o.nx : 0, ny = o ? o.ny : 1;
    // (from the kerb side, looking past it at the fronts and along the street)
    MB.view3d.lookAt(x, y, 7, (Math.atan2(-nx, -ny) * 180) / Math.PI + 55, -4);
    const c = MB.view3d.camera();
    MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(x, y) + 1.2 }));
  });
  for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && MB.closeup.ready())) break; }
  await sleep(900);
  await page.screenshot({ path: path.join(DIR, pack + '-close.png'), clip });
  // and the homes: on the north side of the second street (houses and flats), looking along the fronts
  await W(() => {
    const F = MB.furniture, st = MB.doc.list('roads.segments').filter((s) => Math.abs(MB.roads.geo(s).poly[0][1] - 120) < 1);
    const o = st.flatMap((s) => (F.streetPropsOn ? F.streetPropsOn(s) : [])).filter((q) => q.x < 0 && q.y > 120).sort((a, b) => Math.abs(a.x + 120) - Math.abs(b.x + 120))[0];
    const x = o ? o.x : -120, y = o ? o.y : 126, nx = o ? o.nx : 0, ny = o ? o.ny : -1;
    MB.view3d.lookAt(x, y, 9, (Math.atan2(-nx, -ny) * 180) / Math.PI + 50, -6);
    const c = MB.view3d.camera();
    MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(x, y) + 1.6 }));
  });
  for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && MB.closeup.ready())) break; }
  await sleep(900);
  await page.screenshot({ path: path.join(DIR, pack + '-homes.png'), clip });
  await W(() => MB.closeup.toggle(false));
  console.log(pack.padEnd(20), String(count).padStart(5), 'buildings', n, 'segments');
  done.push({ pack, name: names[pack] || pack, count });
  await W(() => MB.view3d.setMode('off'));
}
const html = `<!doctype html><meta charset="utf-8"><title>Regional pack review</title>
<style>body{font:14px system-ui;background:#1c1d20;color:#e8e6e1;margin:24px}h2{margin:28px 0 8px;font-weight:600}
.row{display:flex;gap:10px;flex-wrap:wrap}.row img{width:calc(50% - 5px);min-width:420px;border-radius:4px}small{color:#9a9890}</style>
<h1>Regional pack review</h1><p>${new Date().toISOString().slice(0, 16).replace('T', ' ')} · an aerial over a sample neighbourhood (avenue of shops in the middle, houses north, offices, apartments and works south) and a shot from the avenue.</p>
${done.map((d) => `<h2>${d.name} <small>${d.pack} · ${d.count} buildings</small></h2><div class="row"><img src="${d.pack}.png"><img src="${d.pack}-street.png"><img src="${d.pack}-close.png"><img src="${d.pack}-homes.png"></div>`).join('\n')}`;
fs.writeFileSync(path.join(DIR, 'index.html'), html);
check('every pack reviewed has buildings', done.every((d) => d.count > 40), done.filter((d) => d.count <= 40));
await t.done();
