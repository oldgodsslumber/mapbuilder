// New Orleans' street character (US_PACK_DETAIL_AUDIT.md, New Orleans): the Quarter's galleries
// lived on (hanging ferns, pots by the railing, Carnival bunting and banners on some), with gas
// lanterns by the doors, street names set in tile at the corners and brick banquettes; the
// shotguns' gingerbread brackets and the lattice between their piers; Spanish moss in the oaks and
// Carnival beads caught in them and on the iron fences. Close shots (gfx-nolad-*).
import { boot } from './harness.mjs';
import { clashAudit, clashOk } from './lib-clash.mjs';
const t = await boot('nola-detail');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACKS = [['nola-quarter', 'commercial', 'medium'], ['nola-quarter', 'residential', 'medium'], ['nola-shotgun', 'residential', 'low'], ['nola-garden', 'residential', 'low']];
const ORIGIN = (i) => [(i % 2) * 520, -Math.floor(i / 2) * 420];
await W(([PACKS, OR]) => {
  const w = MB.doc.newWorld('nola-detail');
  w.meta.baseBiome = 'nola-shotgun';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    PACKS.forEach((p, i) => {
      const [x0, y0] = OR[i];
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 }, { kind: 'free', x: x0 + 260, y: y0 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 - 130 }, { kind: 'free', x: x0 + 260, y: y0 - 130 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0, y: y0 + 80 }, { kind: 'free', x: x0, y: y0 - 230 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0 + 150, y: y0 + 80 }, { kind: 'free', x: x0 + 150, y: y0 - 230 }, null, 'residential-street');
    });
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
      let best = 0, bd = 1e9;
      PACKS.forEach((p, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(m[0] - (x0 + 75), m[1] - (y0 - 75)); if (d < bd) { bd = d; best = i; } });
      for (const side of [1, -1]) MB.zones.setZone(s.id, side, PACKS[best][1], PACKS[best][2], { biome: PACKS[best][0] });
    }
  });
}, [PACKS, PACKS.map((p, i) => ORIGIN(i))]);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
for (let i = 0; i < PACKS.length; i++) { const [x0, y0] = ORIGIN(i); await W(([x, y]) => MB.view3d.lookAt(x, y, 300, 0, -60), [x0 + 75, y0 - 75]); await settle(); }

const got = await W(([PACKS, OR]) => {
  const near = MB.view3d.closeHost().cityNear(300, -200, 4000);
  const packOf = (x, y) => { let best = 0, bd = 1e9; PACKS.forEach((p, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(x - (x0 + 75), y - (y0 - 75)); if (d < bd) { bd = d; best = i; } }); return PACKS[best][0]; };
  const count = (k) => { const c = {}; for (const o of near) if (o.k === k) { const p = packOf(o.x, o.y); c[p] = (c[p] || 0) + 1; } return c; };
  const life = near.filter((o) => o.k === 'gallerylife');
  const sum = (f) => life.reduce((a, o) => a + o[f].length, 0);
  const gal = life.filter((o) => o.flags.length && o.hangs.length).sort((a, b) => b.hangs.length + b.pots.length - a.hangs.length - a.pots.length)[0] || life[0] || null;
  const lantern = near.filter((o) => o.k === 'gaslantern')[0] || null, gate = near.filter((o) => o.k === 'carriagegate')[0] || null;
  const gbs = near.filter((o) => o.k === 'gingerbread'), gb = gbs.find((g) => near.some((o) => o.k === 'shutter' && Math.hypot(o.x - g.x, o.y - g.y) < 3)) || gbs[0] || null;
  const H = MB.view3d.closeHost(), oaks = H.treesNear(OR[3][0] + 75, OR[3][1] - 75, 260).filter((t) => t.species === 'live-oak' && t.crownW > 7);
  const oak = oaks.find((t) => !MB.doc.list('buildings').some((b) => b.resolved && b.resolved.footprint && Math.min(...b.resolved.footprint.map((p) => Math.hypot(p[0] - t.x, p[1] - t.y))) < t.crownW / 2 + 9)) || oaks[0] || null;
  return { life: count('gallerylife'), lanterns: count('gaslantern'), ginger: count('gingerbread'), lattice: count('lattice'), gates: count('carriagegate'), gate, hangs: sum('hangs'), pots: sum('pots'), flags: sum('flags'), gal, lantern, gb, oak: oak && { x: oak.x, y: oak.y, z: oak.z, w: oak.crownW, h: oak.trunkH + oak.crownH }, quarterWalk: MB.buildings.biome('nola-quarter').sidewalks };
}, [PACKS, PACKS.map((p, i) => ORIGIN(i))]);
console.log('found', JSON.stringify(Object.assign({}, got, { gal: undefined, lantern: undefined, gb: undefined, gate: undefined })));
check('carriage gates on some Quarter townhouses, nowhere else', (got.gates['nola-quarter'] || 0) >= 2 && Object.keys(got.gates).every((p) => p === 'nola-quarter'), got.gates);
check('gas lanterns by the Quarter doors, nowhere else', (got.lanterns['nola-quarter'] || 0) >= 4 && Object.keys(got.lanterns).every((p) => p === 'nola-quarter'), got.lanterns);
check("the shotguns' overhangs carry gingerbread, their piers a lattice skirt", (got.ginger['nola-shotgun'] || 0) >= 2 && (got.lattice['nola-shotgun'] || 0) >= 3, [got.ginger, got.lattice]);
check('the Quarter walks are brick banquettes', got.quarterWalk === 'brick', got.quarterWalk);
const mig = await W(() => { const w = MB.doc.newWorld('old'); w.version = 83; delete w.styleLibrary.biomes.find((b) => b.id === 'nola-quarter').sidewalks; const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))); return { v: m.version, walk: m.styleLibrary.biomes.find((b) => b.id === 'nola-quarter').sidewalks }; });
check('old map: the Quarter gets its brick banquettes', mig.walk === 'brick', mig);
check('the Quarter galleries are lived on: hanging ferns, pots, some Carnival bunting', (got.life['nola-quarter'] || 0) >= 3 && got.hangs >= 6 && got.pots >= 6 && got.flags >= 1, got);
check('only in New Orleans', Object.keys(got.life).every((p) => /^nola-/.test(p)), got.life);
// no shutter leaf runs into a door or another window (the same wall, overlapping in height)
const shut = await W(() => {
  const recs = MB.view3d.closeHost().cityNear(300, -200, 4000).filter((o) => o.k === 'shutter'), bad = [];
  let n = 0;
  for (const b of MB.doc.list('buildings')) {
    if (!b.resolved || !b.resolved.shutters || b.resolved.shutters === 'rolling') continue;
    const op = MB.view3d.openingsOf(b);
    if (!op) continue;
    const fp = b.resolved.footprint, mine = recs.filter((o) => MB.geom.pointInPoly(fp, o.x - o.n[0] * 0.1, o.y - o.n[1] * 0.1));
    for (const o of mine) {
      n++;
      for (const w of op.wins) {
        if (w.nx * o.n[0] + w.ny * o.n[1] < 0.95 || Math.abs((w.x - o.x) * o.n[0] + (w.y - o.y) * o.n[1]) > 0.3 || Math.abs(w.z - o.z) > w.h / 2 + o.h) continue;
        const du = Math.abs((w.x - o.x) * o.t[0] + (w.y - o.y) * o.t[1]);
        if (du < w.w / 2 + o.w / 2 - 0.01) bad.push({ b: b.buildingType, du: +du.toFixed(2), ww: w.w, sw: +o.w.toFixed(2), role: w.role });
      }
    }
    // (nor past the end of its wall)
    const P = MB.geom;
    for (const o of mine) for (const sd of [-1, 1]) { const ex = o.x + o.t[0] * sd * (o.w / 2 - 0.02) - o.n[0] * 0.2, ey = o.y + o.t[1] * sd * (o.w / 2 - 0.02) - o.n[1] * 0.2; if (!P.pointInPoly(fp, ex, ey)) bad.push({ b: b.buildingType, pastWall: true }); }
    // (nor over the quoins up a shotgun's front corners, 0.6 m in from each)
    if ((b.resolved.features || []).includes('quoins')) for (const o of mine) for (const sd of [-1, 1]) { const ex = o.x + o.t[0] * sd * (o.w / 2), ey = o.y + o.t[1] * sd * (o.w / 2); if (fp.some((c) => Math.hypot(c[0] - ex, c[1] - ey) < 0.62)) bad.push({ b: b.buildingType, onQuoin: true }); }
  }
  return { n, bad: bad.slice(0, 6), nBad: bad.length };
});
check('no shutter leaf overlaps a door or window, or runs past its wall', shut.n > 20 && shut.nBad === 0, shut);
const a = await clashAudit(page);
check('nothing drawn passes through anything else (lib-clash.mjs)', clashOk(a), a);
console.log('fenceInHouse', JSON.stringify(a.fenceInHouse));

// close up
await W(() => MB.closeup.toggle(true));
const view = async (o, n, dist, h, pitch, name, keys) => {
  const yaw = (Math.atan2(-n[0], -n[1]) * 180) / Math.PI + 20; // (yaw 0 looks north; pitch up is positive)
  await W(([o, dist, h, pitch, yaw]) => { MB.view3d.lookAt(o.x, o.y, dist, yaw, pitch); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + h })); }, [o, dist, h, pitch, yaw]);
  await settle();
  const st = await W(() => MB.closeProps.stats || {});
  await shot('gfx-nolad-' + name + '.png');
  return keys.map((k) => st[k] || 0);
};
const drawn = {};
if (got.gal) { const o = got.gal; [drawn.gallerylife] = await view({ x: o.x, y: o.y }, [o.n[0] * 0.8 + o.t[0] * 0.6, o.n[1] * 0.8 + o.t[1] * 0.6], 9, 2.2, 14, 'gallery', ['gallerylife']); }
if (got.lantern) { const o = got.lantern; [drawn.gaslantern] = await view({ x: o.x, y: o.y }, [o.n[0] * 0.85 + o.t[0] * 0.5, o.n[1] * 0.85 + o.t[1] * 0.5], 3.2, o.z - (await W(([x, y]) => MB.view3d.closeHost().meshGroundAt(x, y), [o.x, o.y])) - 0.4, 8, 'lantern', ['gaslantern']); }
if (got.gate) { const o = got.gate; [drawn.carriagegate] = await view({ x: o.x, y: o.y }, [o.n[0] * 0.9 + o.t[0] * 0.4, o.n[1] * 0.9 + o.t[1] * 0.4], 4.2, 1.7, 6, 'gate', ['carriagegate']); }
// a Garden District iron fence with beads on it
const fence = await W(([x0, y0]) => {
  const fs = MB.furniture.yardFences().filter((f) => f.style === 'wrought-iron' && f.points.length >= 2 && Math.hypot(f.points[0][0] - x0, f.points[0][1] - y0) < 160);
  const h = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7 + 23 * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (const f of fs) for (let i = 0; i + 1 < f.points.length; i++) {
    const a = f.points[i], b = f.points[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 0.9) continue;
    const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    return { x: a[0] + t[0] * L / 2, y: a[1] + t[1] * L / 2, n: [t[1], -t[0]] };
  }
  return null;
}, [ORIGIN(3)[0] + 75, ORIGIN(3)[1] - 75]);
if (fence) [drawn.fencebeads] = await view(fence, fence.n, 3.2, 1.5, -6, 'fence', ['fencebeads']);
// a Garden District front garden: azaleas, sagos, elephant ears and ferns, not the Midwest's flowers
const gdn = await W(([x0, y0]) => {
  const H = MB.view3d.closeHost(), g = H.gardenNear(x0, y0, 150), bs = g.bushes.filter((b) => b.nola && !b.cone);
  // (the bush with the most garden round it, seen from 5 m off on the side away from its house)
  let best = null, bn = 0;
  for (const b of bs) { const n = bs.filter((o) => Math.hypot(o.x - b.x, o.y - b.y) < 4).length + g.flowers.filter((f) => f.nola && Math.hypot(f.x - b.x, f.y - b.y) < 4).length; if (n > bn) { bn = n; best = b; } }
  if (!best) return null;
  const fps = MB.doc.list('buildings').map((b) => b.resolved && b.resolved.footprint).filter(Boolean);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, n = [Math.cos(a), Math.sin(a)]; if (![5, 3, 1.5].some((d) => fps.some((fp) => MB.geom.pointInPoly(fp, best.x + n[0] * d, best.y + n[1] * d))) && !MB.treegen.within(best.x + n[0] * 5, best.y + n[1] * 5, 2).length) return { x: best.x, y: best.y, n, bushes: bs.length }; }
  return { x: best.x, y: best.y, n: [0, -1], bushes: bs.length };
}, [ORIGIN(3)[0] + 75, ORIGIN(3)[1] - 75]);
if (gdn) { await view(gdn, gdn.n, 5, 1.6, -10, 'garden', []); drawn.plants = await W(() => MB.closeup.drawn || {}); }
check('New Orleans gardens grow azaleas, sago palms, elephant ears and ferns close up', !!gdn && ['Gen_Rhododendron', 'Gen_ElephantEar'].every((id) => (drawn.plants || {})[id] > 0) && ((drawn.plants || {}).Gen_Sago > 0 || (drawn.plants || {}).Fern_1 > 0), drawn.plants);
if (got.gb) { const o = got.gb; [drawn.gingerbread, drawn.lattice] = await view({ x: o.x, y: o.y }, [o.n[0] * 0.75 + o.t[0] * 0.65, o.n[1] * 0.75 + o.t[1] * 0.65], 5.5, 1.9, 12, 'shotgun', ['gingerbread', 'lattice']); }
if (got.oak) {
  const o = got.oak, dist = o.w * 0.75 + 3;
  // (from a side with nothing between: no building or other tree at the camera or half way)
  const dir = await W(([o, dist]) => {
    const fps = MB.doc.list('buildings').map((b) => b.resolved && b.resolved.footprint).filter(Boolean), blocked = (x, y) => fps.some((fp) => MB.geom.pointInPoly(fp, x, y)) || MB.treegen.within(x, y, 2).length;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, n = [Math.cos(a), Math.sin(a)]; if (![1, 0.75, 0.55].some((f) => blocked(o.x + n[0] * dist * f, o.y + n[1] * dist * f))) return n; }
    return [0.6, -0.8];
  }, [o, dist]);
  [drawn.moss, drawn.beads] = await view({ x: o.x, y: o.y }, dir, dist, 1.7, 14, 'oak', ['moss', 'beads']);
}
// a Quarter corner's name tiles, looking down at the walk from behind one (so its name reads)
const [tx0, ty0] = ORIGIN(0);
await W(([x, y]) => { MB.view3d.lookAt(x, y, 30, 0, -60); }, [tx0 + 20, ty0 - 10]);
await settle();
const tile = await W(() => (MB.closeProps.nameTiles || [])[0] || null);
if (tile) [drawn.nametile] = await view({ x: tile.x, y: tile.y }, [-tile.fwd[0], -tile.fwd[1]], 1.4, 1.9, -55, 'corner', ['nametile']);
console.log('drawn', JSON.stringify(drawn));
check('beads on the iron fences', (drawn.fencebeads || 0) >= 1, drawn);
check('the close level draws the gallery life, the lanterns, the gingerbread and lattice, the moss and beads, the name tiles', (drawn.gallerylife || 0) >= 1 && (drawn.carriagegate || 0) >= 1 && (drawn.gaslantern || 0) >= 1 && (drawn.gingerbread || 0) >= 1 && (drawn.lattice || 0) >= 1 && (drawn.moss || 0) >= 5 && (drawn.nametile || 0) >= 1, drawn);
await t.done();
