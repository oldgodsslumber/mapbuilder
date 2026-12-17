// Regional packs' materials close up (SURFACES_AUDIT.md, third pass): the relief each wall, roof and
// ground of the Desert Southwest and Japan carries. Adobe, stucco, barrel tile, concrete-block
// yard walls, decomposed granite and the bare desert ground; plaster and timber, cedar boards,
// kawara, Okinawan tile, coral-stone and breeze-block walls. Shots gfx-psurf-*.
import { boot } from './harness.mjs';
const t = await boot('pack-surfaces');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(900); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// [pack, origin x]: a grid of streets in each, homes on the side streets, shops on the long one
const AREAS = [['desert-southwest', 0], ['tky-shitamachi', 700], ['oki-village', 1400]];
await W((AREAS) => {
  const w = MB.doc.newWorld('pack-surfaces');
  w.meta.baseBiome = 'desert-southwest';
  for (const b of w.styleLibrary.biomes) if (b.centerShare != null) b.centerShare = 1; // (the desert mall below)
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    for (const [pack, x0] of AREAS) {
      const jp = pack !== 'desert-southwest', side = jp ? 'jp-street' : 'residential-street';
      R.addRoad({ kind: 'free', x: x0 - 120, y: 0 }, { kind: 'free', x: x0 + 220, y: 0 }, null, jp ? 'jp-street' : 'collector-road');
      R.addRoad({ kind: 'free', x: x0 - 120, y: -110 }, { kind: 'free', x: x0 + 220, y: -110 }, null, side);
      R.addRoad({ kind: 'free', x: x0, y: 70 }, { kind: 'free', x: x0, y: -200 }, null, side);
      R.addRoad({ kind: 'free', x: x0 + 120, y: 70 }, { kind: 'free', x: x0 + 120, y: -200 }, null, side);
    }
    // a desert shopping centre, its parking islands in decomposed granite
    R.addRoad({ kind: 'free', x: -450, y: 700 }, { kind: 'free', x: 450, y: 700 }, null, 'avenue');
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
      let best = AREAS[0];
      for (const a of AREAS) if (Math.abs(m[0] - (a[1] + 50)) < Math.abs(m[0] - (best[1] + 50))) best = a;
      if (Math.abs(m[1] - 700) < 5) { for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, 'commercial', 'high', { biome: 'desert-southwest' }); continue; }
      const main = Math.abs(m[1]) < 5 && Math.abs(g.poly[0][1] - g.poly[g.poly.length - 1][1]) < 1;
      // Shitamachi's east street as estates (the merchant's and temple houses: plaster and timber)
      const estate = best[0] === 'tky-shitamachi' && Math.abs(m[0] - (best[1] + 120)) < 5;
      for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, main ? 'commercial' : 'residential', main ? 'medium' : estate ? 'estate' : 'low', { biome: best[0] });
    }
  });
}, AREAS);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(15));
for (const [, x0] of AREAS) {
  await W((x) => MB.view3d.lookAt(x, -60, 300, 0, -60), x0 + 50);
  await settle();
}
await W(() => MB.closeup.toggle(true));

const cam = async (x, y, z, yaw, pitch, name) => {
  await W(([x, y, z, yaw, pitch]) => { MB.view3d.lookAt(x, y, 0.01, yaw, pitch); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { x, y, z: MB.view3d.closeHost().meshGroundAt(x, y) + z })); }, [x, y, z, yaw, pitch]);
  await settle();
  await shot('gfx-psurf-' + name + '.png');
};
// a wall of this material: the middle of its longest street-facing edge, and the way it faces
const wallOf = (mats, roof) => W(([mats, roof]) => {
  for (const b of MB.doc.list('buildings')) {
    const r = b.resolved;
    if (!r || !mats.includes(roof ? r.roofMaterial : r.wallMaterial)) continue;
    if (roof && (!r.roof || r.roof === 'flat')) continue;
    const fp = r.footprint, fd = r.frontDir || [0, -1];
    let top = -Infinity, mid = null;
    for (let i = 0; i < fp.length; i++) { const p = fp[i], q = fp[(i + 1) % fp.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = m[0] * fd[0] + m[1] * fd[1]; if (d > top) { top = d; mid = m; } }
    return { x: mid[0], y: mid[1], n: fd, h: r.height, c: MB.poly.centroid(fp), t: b.buildingType, m: roof ? r.roofMaterial : r.wallMaterial };
  }
  return null;
}, [mats, roof]);
const facing = (n) => (Math.atan2(-n[0], -n[1]) * 180) / Math.PI;
const found = {};
const wallShot = async (mats, name, dist = 1.8) => {
  const w = await wallOf(mats, false);
  found[name] = w && w.m;
  if (w) await cam(w.x + w.n[0] * dist, w.y + w.n[1] * dist, 1.6, facing(w.n) + 40, 2, name);
};
const roofShot = async (mats, name) => {
  const w = await wallOf(mats, true);
  found[name] = w && w.m;
  if (w) await cam(w.x + w.n[0] * 4.5, w.y + w.n[1] * 4.5, w.h + 4.5, facing(w.n) + 20, -40, name); // (from over its own front yard, down onto its front slope)
};
// ---- the Desert Southwest ----
await wallShot(['adobe'], 'adobe');
await wallShot(['stucco'], 'stucco');
await roofShot(['clay-tile'], 'clay-tile');
// ---- Japan ----
await wallShot(['jp-plaster-timber'], 'plaster-timber');
await wallShot(['jp-cedar-board'], 'cedar-board');
await wallShot(['tile-cladding', 'weathered-concrete', 'alc-panel'], 'jp-modern');
await roofShot(['kawara'], 'kawara');
await roofShot(['ryukyu-tile'], 'ryukyu-tile');
console.log('materials found', JSON.stringify(found));
check('the Southwest and Japan materials were found', ['adobe', 'stucco', 'clay-tile', 'kawara', 'ryukyu-tile'].filter((k) => !found[k]).length <= 1, found);

// ---- yard walls, as textured walls (rebuildFences WALL_ROW): one of each style there is ----
const walls = await W(() => {
  const out = {};
  for (const f of MB.furniture.yardFences()) {
    if (out[f.style] || !f.points || f.points.length < 2) continue;
    if (!['block-wall', 'block-wall-low', 'hana-block-wall', 'coral-wall', 'stone-wall', 'hinpun'].includes(f.style)) continue;
    const [p, q] = f.points, L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (L < 3) continue;
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], n = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L];
    out[f.style] = { x: m[0], y: m[1], n };
  }
  return out;
});
console.log('yard walls', Object.keys(walls).join(' '));
for (const [style, w] of Object.entries(walls)) await cam(w.x + w.n[0] * 2.2, w.y + w.n[1] * 2.2, 1.4, facing(w.n) + 35, -4, 'wall-' + style);
// rubble from 3 m and 10 m (the close-up stones take over between 14 and 6: the same stones)
const rub = walls['coral-wall'] || walls.hinpun || walls['stone-wall'];
if (rub) for (const d of [3, 10]) await cam(rub.x + rub.n[0] * d, rub.y + rub.n[1] * d, 1.4, facing(rub.n), -3, 'rubble-' + d);
const texWalls = await W(() => { let n = 0; MB.view3d.debug().groups.fences.traverse((o) => { if (o.isMesh && o.geometry.getAttribute('uv') && o.material.map) n++; }); return n; });
check('yard walls are drawn with the sheet (textured)', !Object.keys(walls).length || texWalls > 0, { texWalls, styles: Object.keys(walls) });

// ---- the ground: a desert yard's decomposed granite, the bare ground off the lots ----
const dg = await W(() => {
  for (const b of MB.doc.list('buildings')) {
    const g = MB.garden && MB.garden.of ? MB.garden.of(b) : null;
    const pr = g && g.props && g.props.find((p) => p.t === 'patio' && (p.mat === 'dg' || p.mat === 'dg-rose'));
    if (!pr) continue;
    const c = g.world((pr.u0 + pr.u1) / 2, (pr.v0 + pr.v1) / 2);
    return { x: c[0], y: c[1] };
  }
  return null;
});
if (dg) await cam(dg.x - 2, dg.y - 2, 1.4, 45, -40, 'dg');
await cam(-200, 120, 1.5, 30, -30, 'desert-ground');
// a parking island at the desert mall: a curb round decomposed granite and a boulder or two
const isl = await W(() => {
  for (const b of MB.doc.list('buildings')) {
    const y = MB.furniture.isPad(b) && MB.furniture.pad(b);
    const i = y && y.islands && y.islands.find((i) => i.u1 - i.u0 > 2.2);
    if (!i) continue;
    const c = y.world((i.u0 + i.u1) / 2, (i.v0 + i.v1) / 2);
    if (Math.abs(c[1] - 700) > 300) continue;
    const pk = MB.buildings.biome((MB.buildings.resolve(b) || {}).biome) || {};
    return { x: c[0], y: c[1], n: pk.garden };
  }
  return null;
});
console.log('desert island', JSON.stringify(isl));
if (isl) await cam(isl.x - 3, isl.y - 3, 1.6, 45, -30, 'dg-island');
check('a desert parking island was found', !!isl && isl.n === 'desert', isl);
await t.done();
