// The Japan foundation's materials (JAPAN_FOUNDATION_PLAN.md): wall materials tile-cladding,
// alc-panel, copper-front and weathered-concrete, roof materials kawara and ryukyu-tile (each a
// painted row of the pattern sheet, in its own colours), the irimoya hip-and-gable roof (a gable
// standing over a hip), and the sliding-sash window (two leaves, a stile up the middle). A street
// built in them resolves and draws; the shared palettes are there for packs to name.
import { boot } from './harness.mjs';
const t = await boot('jp-materials');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const NEW_WALLS = ['tile-cladding', 'alc-panel', 'copper-front', 'weathered-concrete'], NEW_ROOFS = ['kawara', 'ryukyu-tile'];
const lib = await W(({ NEW_WALLS, NEW_ROOFS }) => {
  const v = MB.defaults.vocab, rows = MB.view3d.sheetRows || [];
  return {
    walls: NEW_WALLS.every((m) => v.wallMaterials.includes(m) && rows.includes(m)),
    roofs: NEW_ROOFS.every((m) => v.roofMaterials.includes(m) && rows.includes(m)),
    irimoya: v.roofTypes.includes('irimoya'), sliding: v.windowStyles.includes('sliding-sash'),
    palettes: ['ibushi', 'glazed-kawara', 'jp-tile', 'jp-siding', 'mortar', 'galvalume', 'copper-patina', 'ryukyu-red'].filter((p) => !MB.defaults.palettes[p]),
    own: [...NEW_WALLS, ...NEW_ROOFS].filter((m) => !v.materialColors[m]),
  };
}, { NEW_WALLS, NEW_ROOFS });
check('the new wall and roof materials are in the vocabulary and the pattern sheet', lib.walls && lib.roofs, lib);
check('the irimoya roof and the sliding-sash window are offered', lib.irimoya && lib.sliding, lib);
check('the Japanese shared palettes exist, and each new material brings its own colours', !lib.palettes.length && !lib.own.length, lib);

// the pattern sheet paints a distinct row for each (not left plain white)
const rowsPainted = await W((names) => {
  const cv = MB.view3d.sheetCanvas(), ctx = cv.getContext('2d'), rows = MB.view3d.sheetRows, S = cv.height / (rows.length * 144);
  return names.map((n) => {
    const i = rows.indexOf(n), y = Math.round((i * 144 + 8 + 20) * S), d = ctx.getImageData(0, y, cv.width, Math.round(60 * S)).data;
    let lo = 255, hi = 0;
    for (let k = 0; k < d.length; k += 4) (lo = Math.min(lo, d[k])), (hi = Math.max(hi, d[k]));
    return [n, hi - lo];
  });
}, [...NEW_WALLS, ...NEW_ROOFS]);
check('each new material row is painted with real contrast', rowsPainted.every(([, c]) => c > 25), rowsPainted);

// a street of houses in the new materials: the map's copy of a pack set to them
await W(({ NEW_WALLS }) => {
  const w = MB.doc.newWorld('jpmat');
  w.meta.baseBiome = 'suburban-midwest';
  const pk = w.styleLibrary.biomes.find((b) => b.id === 'suburban-midwest');
  pk.wallMaterials = NEW_WALLS.map((v) => ({ v, w: 1 }));
  pk.roofTypes = [{ v: 'irimoya', w: 1 }];
  pk.roofMaterials = [{ v: 'kawara', w: 2 }, { v: 'ryukyu-tile', w: 1 }];
  pk.windowStyles = [{ v: 'sliding-sash', w: 1 }];
  for (const tp of w.styleLibrary.buildingTypes) { tp.wallMaterials = NEW_WALLS.slice(); tp.wallColors = null; if (tp.roofTypes && tp.roofTypes.length) tp.roofTypes = ['irimoya']; if (tp.windowStyles) tp.windowStyles = ['sliding-sash']; }
  MB.doc.load(w);
  MB.doc.transact('r', () => MB.roads.addRoad({ kind: 'free', x: -160, y: 0 }, { kind: 'free', x: 160, y: 0 }, null, 'jp-street'));
  MB.doc.transact('z', () => { const seg = MB.doc.list('roads.segments')[0]; for (const side of [1, -1]) MB.zones.setZone(seg.id, side, 'residential', 'low', { biome: 'suburban-midwest' }); });
}, { NEW_WALLS });
await sleep(4000);
const res = await W((NEW_WALLS) => {
  const bs = MB.doc.list('buildings').map((b) => b.resolved).filter(Boolean);
  const n = (k) => [...new Set(bs.map((r) => r[k]))];
  return { n: bs.length, walls: n('wallMaterial'), roofs: n('roof'), roofMats: n('roofMaterial'), windows: n('windowStyle') };
}, NEW_WALLS);
check('the houses build in the new materials, with irimoya roofs and sliding windows', res.n > 6 && res.walls.filter((m) => NEW_WALLS.includes(m)).length >= 3 && res.roofs.includes('irimoya') && res.roofMats.includes('kawara') && res.windows.includes('sliding-sash'), res);

await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
const pick = await W(() => {
  const b = MB.doc.list('buildings').find((x) => x.resolved && x.resolved.roof === 'irimoya' && x.resolved.footprint);
  const fp = b.resolved.footprint, cx = fp.reduce((s, p) => s + p[0], 0) / fp.length, cy = fp.reduce((s, p) => s + p[1], 0) / fp.length;
  return [cx, cy];
});
await W((c) => MB.view3d.lookAt(c[0], c[1], 22, c[1] > 0 ? 200 : 20, -22), pick);
await sleep(1500);
await shot('jp-materials-house.png');
await W(() => MB.view3d.lookAt(0, 0, 90, 160, -30));
await sleep(1200);
await shot('jp-materials-street.png');
// close level (Better GFX)
await W(() => MB.closeup.toggle(true));
await W((c) => MB.view3d.lookAt(c[0], c[1], 14, c[1] > 0 ? 200 : 20, -10), pick);
for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; }
await sleep(1500);
await shot('jp-materials-close.png');

await t.done();
