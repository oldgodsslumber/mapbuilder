// The shared commercial and office kit (COMMERCIAL_KIT_PLAN.md): one big box, office park, medical
// office, interchange tower, corporate campus and interstate hotel for every suburban-style US pack,
// each reading its regional pack's walls (kitWalls) and flora; the per-pack copies are gone from a
// fresh map and an older map's buildings move to the shared types; the Valley gets the small strip,
// plazas and a mall. Close shots of one big box per pack side by side (gfx-kit-*).
import { boot } from './harness.mjs';
import { clashAudit, clashOk } from './lib-clash.mjs';
const t = await boot('commercial-kit');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const KIT = ['us-big-box', 'us-office-park', 'us-medical-office', 'us-corridor-tower', 'us-corporate-campus', 'us-interstate-hotel'];
const PACKS = ['suburban-midwest', 'desert-southwest', 'pacific-northwest', 'southern-gulf'];

// the defaults: the shared types fill every suburban pack, the copies are gone
const lib = await W(() => {
  const d = MB.defaults.styleLibrary(), rep = MB.defaults.kitReplaces;
  const fillsBy = {};
  for (const t of d.buildingTypes) if (t.kit) fillsBy[t.id] = [...new Set((t.fills || []).map((f) => f.biome))];
  return { left: d.buildingTypes.filter((t) => rep[t.id]).map((t) => t.id), replaced: Object.keys(rep), fillsBy,
    valley: d.buildingTypes.filter((t) => (t.fills || []).some((f) => f.biome === 'lv-valley' && f.use === 'commercial')).map((t) => t.id) };
});
console.log('kit fills', JSON.stringify(lib.fillsBy));
check('no per-pack copy is left in a fresh map', lib.left.length === 0 && lib.replaced.length >= 20, lib);
check('the big box, office park and medical office fill every suburban pack', ['us-big-box', 'us-office-park', 'us-medical-office'].every((id) => PACKS.every((p) => (lib.fillsBy[id] || []).includes(p))), lib.fillsBy);
check('every kit type is in the library and marked kit', KIT.concat(['sub-small-strip', 'sub-plaza', 'sub-mall']).every((id) => lib.fillsBy[id]), Object.keys(lib.fillsBy));
check('the Valley shops in the small strip, plazas, a mall and the big box', ['sub-small-strip', 'sub-plaza', 'sub-mall', 'us-big-box'].every((id) => lib.valley.includes(id)) && !lib.valley.includes('lvv-strip-center'), lib.valley);

// the regional reading of the walls
const walls = await W(() => {
  const d = MB.defaults.styleLibrary(), o = {};
  for (const p of ['suburban-midwest', 'desert-southwest', 'pacific-northwest', 'lv-valley']) {
    const b = d.biomes.find((x) => x.id === p);
    o[p] = {};
    for (const id of ['us-big-box', 'us-office-park']) o[p][id] = MB.buildings.kitWalls(d.buildingTypes.find((x) => x.id === id), b).map((x) => x.v);
  }
  return o;
});
console.log('kit walls', JSON.stringify(walls));
check('a desert big box is stucco or concrete, never wood or fiber cement', walls['desert-southwest']['us-big-box'].includes('stucco') && !walls['desert-southwest']['us-office-park'].some((v) => /wood|fiber/.test(v)), walls['desert-southwest']);
check('a Midwest big box is never stucco', !walls['suburban-midwest']['us-big-box'].includes('stucco') && walls['suburban-midwest']['us-big-box'].includes('brick-veneer'), walls['suburban-midwest']);
check('concrete and glass go anywhere', Object.values(walls).every((w) => w['us-big-box'].includes('concrete') && w['us-office-park'].includes('glass')), walls);

// an older map: its per-pack big box and office park become the shared ones, the buildings too
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 87;
  const L = w.styleLibrary.buildingTypes, take = (id, old) => { const t = L.find((x) => x.id === id); L.splice(L.indexOf(t), 1); const c = JSON.parse(JSON.stringify(t)); delete c.kit; c.id = old; c.fills = c.fills.filter((f) => f.biome === old.split('-')[0].replace('smw', 'suburban-midwest').replace('dsw', 'desert-southwest')); L.push(c); return c; };
  take('us-big-box', 'smw-big-box');
  const dbx = JSON.parse(JSON.stringify(L.find((x) => x.id === 'smw-big-box'))); dbx.id = 'dsw-big-box'; L.push(dbx);
  take('us-office-park', 'dsw-office-park');
  w.buildings = [{ id: 'b1', lot: 'l1', buildingType: 'smw-big-box', seed: 1 }, { id: 'b2', lot: 'l2', buildingType: 'dsw-office-park', seed: 2 }, { id: 'b3', lot: 'l3', buildingType: 'dsw-big-box', seed: 3 }];
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  const ids = m.styleLibrary.buildingTypes.map((x) => x.id);
  return { v: m.version, types: m.buildings.map((b) => b.buildingType), olds: ids.filter((id) => MB.defaults.kitReplaces[id]), box: ids.filter((id) => id === 'us-big-box').length, kit: (m.styleLibrary.buildingTypes.find((x) => x.id === 'us-big-box') || {}).kit };
});
check('an older map moves its buildings to the shared types and drops the copies', mig.v >= 88 && mig.types.join() === 'us-big-box,us-office-park,us-big-box' && !mig.olds.length && mig.box === 1 && mig.kit === true, mig);

// built: a commercial avenue and office side streets in four packs
const ZONES = [['suburban-midwest', 'commercial/high', 'office/medium'], ['desert-southwest', 'commercial/high', 'office/medium'], ['pacific-northwest', 'commercial/high', 'office/medium'], ['lv-valley', 'commercial/high', 'commercial/medium']];
const ORIGIN = (i) => [(i % 2) * 700, -Math.floor(i / 2) * 560];
await W(([ZONES, OR]) => {
  const w = MB.doc.newWorld('commercial-kit');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    ZONES.forEach((z, i) => {
      const [x0, y0] = OR[i];
      R.addRoad({ kind: 'free', x: x0 - 160, y: y0 }, { kind: 'free', x: x0 + 360, y: y0 }, null, 'collector-road');
      R.addRoad({ kind: 'free', x: x0 - 160, y: y0 - 200 }, { kind: 'free', x: x0 + 360, y: y0 - 200 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0, y: y0 + 130 }, { kind: 'free', x: x0, y: y0 - 330 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0 + 220, y: y0 + 130 }, { kind: 'free', x: x0 + 220, y: y0 - 330 }, null, 'residential-street');
    });
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
      let best = 0, bd = 1e9;
      ZONES.forEach((z, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(m[0] - (x0 + 110), m[1] - (y0 - 100)); if (d < bd) { bd = d; best = i; } });
      const [pack, avenue, side] = ZONES[best], [use, dens] = (s.roadType === 'collector-road' ? avenue : side).split('/');
      for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, use, dens, { biome: pack });
    }
  });
}, [ZONES, ZONES.map((z, i) => ORIGIN(i))]);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
for (let i = 0; i < ZONES.length; i++) {
  const [x0, y0] = ORIGIN(i);
  await W(([x, y]) => MB.view3d.lookAt(x, y, 340, 0, -60), [x0 + 110, y0 - 100]);
  await settle();
}
const got = await W(() => {
  const D = MB.doc, by = {}, mats = {}, picks = {}, olds = [], detail = {}, islands = {};
  let lightPick = null;
  for (const b of D.list('buildings')) {
    const r = b.resolved;
    if (!r) continue;
    if (MB.defaults.kitReplaces[b.buildingType]) olds.push(b.buildingType);
    const t = MB.buildings.type(b.buildingType) || {};
    if (!t.kit) continue;
    const k = r.biome + '|' + b.buildingType;
    by[k] = (by[k] || 0) + 1;
    mats[r.biome] = mats[r.biome] || {};
    mats[r.biome][r.wallMaterial] = (mats[r.biome][r.wallMaterial] || 0) + 1;
    const mk = r.biome + '|' + b.buildingType + '|' + r.wallMaterial;
    detail[mk] = (detail[mk] || 0) + 1;
    if (b.buildingType === 'us-big-box' && !picks[r.biome]) {
      const y = MB.furniture.pad(b), fp = r.footprint, fd = r.frontDir || [0, -1];
      let best = -Infinity, mid = null;
      for (let i = 0; i < fp.length; i++) { const p = fp[i], q = fp[(i + 1) % fp.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = m[0] * fd[0] + m[1] * fd[1]; if (d > best) { best = d; mid = m; } }
      picks[r.biome] = { x: mid[0], y: mid[1], n: fd, h: r.height, island: null };
    }
    // a planted island in a kit building's lot (the plazas have them): lawn, or gravel and boulders in the desert
    const y = MB.furniture.pad(b), isl = y && y.islands && y.islands.find((q) => q.u1 - q.u0 > 2.2);
    if (y && !lightPick) { const L = MB.furniture.padLights(b, y).find((q) => q.twin) ; if (L) lightPick = { x: L.x, y: L.y, n: [L.ny, -L.nx], h: L.h }; }
    if (isl) { const ic = y.world((isl.u0 + isl.u1) / 2, (isl.v0 + isl.v1) / 2), e = y.world((isl.u0 + isl.u1) / 2, (isl.v0 + isl.v1) / 2 - 1); islands[r.biome] = islands[r.biome] || { x: ic[0], y: ic[1], n: [e[0] - ic[0], e[1] - ic[1]] }; }
  }
  return { by, mats, picks, olds, detail, islands, lightPick, poles: MB.closeProps && MB.closeProps.stats };
});
console.log('kit buildings', JSON.stringify(got.by));
console.log('kit walls built', JSON.stringify(got.mats));
console.log('by type', JSON.stringify(got.detail));
check('no building of a replaced type is built', got.olds.length === 0, got.olds);
check('big boxes in at least three packs', Object.keys(got.by).filter((k) => k.endsWith('|us-big-box')).length >= 3, got.by);
const M = (p) => got.mats[p] || {};
check('the desert packs build their kit in stucco, the Midwest never does', ((M('desert-southwest').stucco || 0) + (M('lv-valley').stucco || 0)) > 0 && !M('suburban-midwest').stucco, got.mats);
check('no wood or fiber cement in the desert kit buildings', !['desert-southwest', 'lv-valley'].some((p) => Object.keys(M(p)).some((v) => /wood|fiber/.test(v))), got.mats);
const a = await clashAudit(page);
check('nothing drawn passes through anything else (lib-clash.mjs)', clashOk(a), a);

await W(() => MB.closeup.toggle(true));
const view = async (o, n, dist, h, pitch, name, turn = 20) => {
  const yaw = (Math.atan2(-n[0], -n[1]) * 180) / Math.PI + turn;
  await W(([o, dist, h, pitch, yaw]) => { MB.view3d.lookAt(o.x, o.y, dist, yaw, pitch); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + h })); }, [o, dist, h, pitch, yaw]);
  await settle();
  await shot('gfx-kit-' + name + '.png');
};
const short = { 'suburban-midwest': 'midwest', 'desert-southwest': 'southwest', 'pacific-northwest': 'northwest', 'lv-valley': 'vegas' };
for (const [p, o] of Object.entries(got.picks)) await view(o, o.n, 38, 5, 6, 'bigbox-' + short[p], 25);
console.log('islands', JSON.stringify(Object.keys(got.islands)));
for (const [p, o] of Object.entries(got.islands)) await view(o, o.n, 10, 3, -14, 'island-' + short[p], 30);
// a lot's light pole close up: the round shaft, the twin LED heads
if (got.lightPick) {
  const o = got.lightPick;
  await view(o, o.n, 7, o.h - 1, 22, 'lot-light-head', 30);
  await view(o, o.n, 14, 2, 14, 'lot-light', 20);
  const st = await W(() => (MB.closeProps || {}).stats || null);
  check('the lot light poles are drawn whole close up', !!st && (st.lotpole || 0) >= 1, st);
}
await t.done();
