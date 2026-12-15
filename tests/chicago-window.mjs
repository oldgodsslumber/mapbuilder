// The Chicago window (CHICAGO_PACKS_PLAN.md still-to-do): window style `chicago`, a big fixed pane
// between two narrow sashes, on the Loop's Chicago School offices and stores and the terra-cotta
// blocks. The shader paints its mullions (panes [1, 1, 2]); the close level builds them as parts
// even though the window is wider than other windows that get parts; an older map's Chicago School
// types take it (migration 61 -> 62).
import { boot } from './harness.mjs';
const t = await boot('chicago-window');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const base = await W(() => ({ vocab: MB.defaults.vocab ? MB.defaults.vocab.windowStyles : null, spec: MB.view3d.WINDOWS.chicago }));
check('the style is known, with a size', !!base.spec && base.spec[0] > 2, base);

await W(() => {
  const w = MB.doc.newWorld('chicago-window');
  w.meta.baseBiome = 'chi-loop';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    MB.roads.addRoad({ kind: 'free', x: -200, y: 0 }, { kind: 'free', x: 200, y: 0 }, null, 'avenue');
    MB.roads.addRoad({ kind: 'free', x: -200, y: -300 }, { kind: 'free', x: 200, y: -300 }, null, 'avenue');
  });
  const segs = MB.doc.list('roads.segments');
  MB.doc.transact('zones', () => {
    const a = segs.find((g) => Math.abs(MB.roads.geo(g).poly[0][1]) < 1), b = segs.find((g) => Math.abs(MB.roads.geo(g).poly[0][1] + 300) < 1);
    for (const side of [1, -1]) MB.zones.setZone(a.id, side, 'office', 'medium', { biome: 'chi-loop' });
    for (const side of [1, -1]) MB.zones.setZone(b.id, side, 'commercial', 'medium', { biome: 'chi-loop' });
  });
});
await sleep(2500);
const res = await W(() => {
  const bs = MB.doc.list('buildings').filter((b) => b.resolved);
  const ch = bs.filter((b) => b.resolved.windowStyle === 'chicago');
  return { n: bs.length, chicago: ch.length, types: [...new Set(ch.map((b) => b.buildingType))], other: bs.filter((b) => b.resolved.windowStyle === 'chicago' && !/^ch[lf]-/.test(b.buildingType)).length };
});
check('Loop buildings come up with Chicago windows', res.chicago >= 3, res);
check('only Chicago types have them', res.other === 0, res);

await W(() => MB.view3d.setMode('full'));
await W(() => MB.closeup.toggle(true));
// find a Chicago window low on a front, stand in the street before it
const target = await W(() => {
  const b = MB.doc.list('buildings').filter((x) => x.resolved && x.resolved.windowStyle === 'chicago').sort((p, q) => Math.abs(MB.poly.centroid(p.resolved.footprint)[0]) - Math.abs(MB.poly.centroid(q.resolved.footprint)[0]))[0];
  const c = MB.poly.centroid(b.resolved.footprint);
  return { c, id: b.id };
});
await W(([x, y]) => MB.view3d.lookAt(x, y, 50, 0, -25), target.c);
await settle();
const near = await W(([x, y]) => {
  const H = MB.view3d.closeHost();
  const ws = (H.openingsNear ? H.openingsNear(x, y, 60) : []).filter((w) => w.pn && w.pn[2] > 1.5 && Math.hypot(w.x - x, w.y - y) < 60);
  const g = ws.length ? MB.openings.build(H.THREE, ws.slice(0, 30), x, y, 60) : null;
  const tris = g ? (g.index ? g.index.count : g.attributes.position.count) / 3 : 0;
  ws.sort((a, b) => a.z - b.z);
  return { n: ws.length, tris, w: ws[0] && { x: ws[0].x, y: ws[0].y, z: ws[0].z, nx: ws[0].nx, ny: ws[0].ny, pn: ws[0].pn, w: ws[0].w } };
}, target.c);
check('the close level finds Chicago windows and builds their mullions', near.n >= 3 && near.tris > Math.min(near.n, 30) * 12, near);
if (near.w) {
  await W((o) => {
    MB.view3d.closeHost().groups.trees.visible = false;
    MB.view3d.setCamera({ x: o.x, y: o.y, z: o.z, yaw: (Math.atan2(-o.nx, -o.ny) * 180) / Math.PI + 12, pitch: 4, dist: 6 });
  }, near.w);
  await settle();
  await shot('chicago-window-close.png');
  await W((o) => MB.view3d.setCamera({ x: o.x, y: o.y, z: o.z + 6, yaw: (Math.atan2(-o.nx, -o.ny) * 180) / Math.PI + 30, pitch: 10, dist: 30 }), near.w);
  await W(() => MB.closeup.toggle(false));
  await settle();
  await shot('chicago-window-street.png');
}

// an older map
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 61;
  const t = w.styleLibrary.buildingTypes.find((x) => x.id === 'chl-chicago-school-office');
  t.windowStyles = ['double-hung-1over1', 'bay'];
  const m = MB.doc.migrate(w);
  return m.styleLibrary.buildingTypes.find((x) => x.id === 'chl-chicago-school-office').windowStyles;
});
check('an older map\'s Chicago School offices take the Chicago window', mig.includes('chicago'), mig);
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
