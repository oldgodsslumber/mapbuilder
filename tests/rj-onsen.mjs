// Onsen Towns (RURAL_JAPAN_PACKS_PLAN.md phase 5): every zone builds, only from the pack's own
// (or recycled) types, two or more of them, nothing over twelve storeys or 40 m, the wooden ryokan
// no more than four storeys or 15 m with a timber balcony along every upper floor; the public
// bathhouse under its curved gable with steam rising off it; the tourist office's foot bath; a
// tiled crown on some of the concrete ryokan; the 3D view draws it all without a clash; an older
// map picks the pack up (96 -> 97).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('rj-onsen');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'rj-onsen';
const ZONES = [['commercial', 'medium'], ['commercial', 'low'], ['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high'], ['office', 'low']];
const CAP = [12, 40];

const lib = await W((PACK) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK);
  return { pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length };
}, PACK);
check('Onsen Towns is in the library with its three presets, filed under Japan > Nationwide', lib.pack && lib.presets === 3 && lib.place.country === 'Japan' && lib.place.region === 'Nationwide', lib);
const thin = ZONES.map((z) => z.join('/')).filter((k) => (lib.zones[k] || 0) < 2);
check('every zone has two or more types to fill it', !thin.length, { thin, zones: lib.zones });

await W(({ PACK, ZONES }) => {
  const w = MB.doc.newWorld('onsen');
  w.meta.baseBiome = PACK;
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  MB.doc.transact('map', () => {
    ZONES.forEach((z, zi) => {
      const x0 = -300 + (zi % 2) * 340, y = 700 - Math.floor(zi / 2) * 160, len = 280;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + len, y }, null, z[0] === 'residential' && z[1] !== 'high' ? 'jp-lane' : 'jp-street');
      streets.push({ x: x0 + len / 2, y, use: z[0], density: z[1] });
    });
    // a river behind the ryokan street's north side (the inns face it)
    MB.doc.add('water', { id: 'river', kind: 'river', polygon: [[-330, 724], [10, 724], [10, 760], [-330, 760]] });
  });
  const segs = MB.doc.list('roads.segments');
  MB.doc.transact('zones', () => {
    for (const s of streets) {
      const seg = segs.find((g) => { const p = MB.roads.geo(g).poly; return Math.abs(p[0][1] - s.y) < 1 && Math.abs((p[0][0] + p[p.length - 1][0]) / 2 - s.x) < 1; });
      s.seg = seg.id;
      for (const side of [1, -1]) MB.zones.setZone(seg.id, side, s.use, s.density, { biome: PACK });
    }
  });
  window.__streets = streets;
}, { PACK, ZONES });
await sleep(4500);
for (let i = 0; i < 90; i++) {
  if (await W(() => window.__streets.every((s) => { const zs = new Set(MB.doc.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id)); return MB.doc.list('buildings').some((b) => { const l = MB.doc.get('lots', b.lot); return l && zs.has(l.zone); }); }))) break;
  await sleep(500);
}
const got = await W((PACK) => {
  const D = MB.doc, B = MB.buildings, out = [];
  for (const s of window.__streets) {
    const zs = new Set(D.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id));
    const bs = D.list('buildings').filter((b) => { const l = D.get('lots', b.lot); return l && zs.has(l.zone); });
    const tops = bs.map((b) => { const r = b.resolved; if (!r) return 0; return Math.max(r.height || 0, ...(r.sections || []).map((sc) => (sc.z || 0) + (sc.height || 0))); });
    out.push({ zone: s.use + '/' + s.density, n: bs.length, types: [...new Set(bs.map((b) => b.buildingType))], own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === PACK)), floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean), heights: tops.filter(Boolean) });
  }
  return out;
}, PACK);
for (const g of got) console.log(g.zone.padEnd(20), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m');
check('every zone builds', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone));
check("every building is one of the pack's types", got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
const one = got.filter((g) => g.types.length < 2);
check('nearly every zone builds two types or more', one.length <= 3, one.map((g) => g.zone + ' ' + g.types));
const over = got.map((g) => ({ zone: g.zone, f: Math.max(0, ...g.floors), h: Math.max(0, ...g.heights) })).filter((o) => o.f > CAP[0] || o.h > CAP[1]);
check('nothing over twelve storeys or 40 m', !over.length, over);


await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
const on = await W(() => {
  const D = MB.doc, V = MB.view3d, o = { ryokan: 0, tallRyokan: [], balconied: 0, baths: 0, gables: 0, steamy: 0, infos: 0, footBaths: 0, slabs: 0, crowns: 0, plumes: V.stats.steam || 0 };
  for (const b of D.list('buildings')) {
    const r = b.resolved;
    if (!r || !r.footprint) continue;
    const t = b.buildingType;
    if (t === 'rjh-souvenir') { o.shops = (o.shops || 0) + 1; if ((V.facadeOf(b).steam || []).some((q) => q.bun)) o.buns = (o.buns || 0) + 1; }
    if (!/^rjh-(wooden-ryokan|bathhouse|info|slab-ryokan|civic-hall)$/.test(t)) continue;
    const f = V.facadeOf(b), on = f.onsen || [];
    if (t === 'rjh-wooden-ryokan') {
      o.ryokan++;
      if (r.floors > 4 || r.height > 15) o.tallRyokan.push([r.floors, r.height]);
      if (on.filter((x) => x === 'balcony').length >= r.floors - 1) o.balconied++;
    }
    if (t === 'rjh-bathhouse') { o.baths++; if (on.includes('karahafu')) o.gables++; if ((f.steam || []).length) o.steamy++; if ((f.steam || []).some((q) => q.gutter)) o.gutters = (o.gutters || 0) + 1; }
    if (t === 'rjh-info') { o.infos++; if (on.includes('ashiyu')) o.footBaths++; }
    if (t === 'rjh-slab-ryokan' || t === 'rjh-civic-hall') { o.slabs++; if (on.includes('crown')) o.crowns++; }
  }
  return o;
});
console.log('onsen', JSON.stringify(on));
check('the wooden ryokan stand no more than four storeys or 15 m, a timber balcony along every upper floor', on.ryokan > 2 && !on.tallRyokan.length && on.balconied >= on.ryokan * 0.9, on);
check('the public bathhouses have their curved gable over the door and steam rising off the roof', on.baths > 0 && on.gables >= on.baths * 0.8 && on.steamy === on.baths && on.plumes > 0, on);
check('some bathhouses let steam off a gutter grate at their lot front', on.baths < 2 || (on.gutters || 0) >= 1, on);
check('some souvenir shops steam buns out front', (on.shops || 0) < 3 || (on.buns || 0) >= 1, on);
const lanes = await W(() => {
  const want = MB.doc.list('roads.segments').filter((sg) => { const d = MB.roads.dims(sg), t = MB.roads.type(sg); if (d.lanes >= 4 || t.median || MB.zones.streetPack(sg.id) !== 'rj-onsen') return false; const zs = MB.doc.list('zones').filter((z) => z.segment === sg.id); return zs.length && zs.filter((z) => z.use === 'commercial').length * 2 > zs.length; }).map((sg) => sg.id);
  const got = MB.view3d.stoneLanes();
  return { want: want.length, got: got.length, same: want.every((id) => got.includes(id)) && got.every((id) => want.includes(id)), at: (() => { const sg = MB.doc.get('roads.segments', want[0]); if (!sg) return null; const p = MB.roads.geo(sg).poly, m = p[Math.floor(p.length / 2)], n = p[Math.floor(p.length / 2) + 1] || p[0]; return [m[0], m[1], n[0] - m[0], n[1] - m[1]]; })() };
});
console.log('stone lanes', JSON.stringify(lanes));
check("the onsen town's shopping lanes are paved in stone, no paint", lanes.same, lanes);
check('the tourist offices have a foot bath beside the door', on.infos > 0 && on.footBaths >= on.infos * 0.5, on);
check('a tiled crown on some of the concrete ryokan and civic halls', on.slabs > 0 && on.crowns > 0, on);
const river = await W(() => {
  const RS = ['rjh-wooden-ryokan', 'rjh-minshuku', 'rjh-slab-ryokan', 'rjh-resort-hotel', 'rjh-resort-mansion'], o = { lots: 0, inns: 0, wooden: 0, overRiver: 0, at: null };
  for (const b of MB.doc.list('buildings')) {
    const lot = MB.doc.get('lots', b.lot);
    if (!lot || !MB.buildings.waterBehind(lot)) continue;
    o.lots++;
    if (RS.includes(b.buildingType)) o.inns++;
    if (b.buildingType === 'rjh-wooden-ryokan') {
      o.wooden++;
      const f = MB.view3d.facadeOf(b);
      if ((f.onsen || []).includes('river-balcony')) { o.overRiver++; if (!o.at) o.at = [...MB.poly.centroid(b.resolved.footprint), b.resolved.frontDir]; }
    }
  }
  return o;
});
console.log('river', JSON.stringify(river));
check('the inns take the lots that back on to the river, the wooden ryokan with balconies over it', river.lots > 3 && river.inns >= river.lots * 0.6 && river.wooden > 0 && river.overRiver >= river.wooden * 0.8, river);
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
check('nothing drawn passes through anything else (lib-clash.mjs)', clash.props > 30 && clashOk(clash), clashBad(clash));
const focus = async (type, dist, pitch, turn = 25) => {
  const c = await W((type) => {
    const bs = MB.doc.list('buildings').filter((x) => x.buildingType === type && x.resolved && x.resolved.footprint);
    const b = bs[Math.floor(bs.length / 2)];
    if (!b) return null;
    const fp = b.resolved.footprint, f = b.resolved.frontDir;
    const mx = fp.reduce((s, p) => s + p[0], 0) / fp.length, my = fp.reduce((s, p) => s + p[1], 0) / fp.length;
    return [mx, my, Math.atan2(f[0], f[1]) * 180 / Math.PI];
  }, type);
  if (!c) return false;
  await W(({ c, dist, pitch, turn }) => MB.view3d.lookAt(c[0], c[1], dist, c[2] + 180 + turn, pitch), { c, dist, pitch, turn });
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  return true;
};
if (await focus('rjh-wooden-ryokan', 34, -34, 25)) await shot('onsen-ryokan.png');
if (await focus('rjh-bathhouse', 26, -36, 20)) await shot('onsen-bathhouse.png');
{
  // a gutter grate steaming at a lot front
  const g = await W(() => { for (const b of MB.doc.list('buildings')) { const q = (MB.view3d.facadeOf(b).steam || []).find((x) => x.gutter); if (q) return [q.x, q.y, b.resolved.frontDir]; } return null; });
  if (g) {
    await W(([x, y, f]) => MB.view3d.lookAt(x, y, 7, Math.atan2(-f[0], -f[1]) * 180 / Math.PI + 30, -20), g);
    for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
    await sleep(900);
    await shot('onsen-gutter-steam.png');
  }
}
{
  // a souvenir shop's bun steamer
  const g = await W(() => { for (const b of MB.doc.list('buildings')) { const q = (MB.view3d.facadeOf(b).steam || []).find((x) => x.bun); if (q) return [q.x, q.y, b.resolved.frontDir]; } return null; });
  if (g) {
    await W(([x, y, f]) => MB.view3d.lookAt(x, y, 5, Math.atan2(-f[0], -f[1]) * 180 / Math.PI + 35, -15), g);
    for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
    await sleep(900);
    await shot('onsen-bun-steamer.png');
  }
}
if (lanes.at) {
  // a stone-paved shopping lane
  await W(([x, y, tx, ty]) => MB.view3d.setCamera({ x, y, z: MB.terrain.groundAt(x, y) + 1.2, yaw: Math.atan2(tx, ty) * 180 / Math.PI, pitch: -12, dist: 9 }), lanes.at);
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  await shot('onsen-stone-lane.png');
}
if (river.at) {
  const a = river.at;
  await W((a) => MB.view3d.lookAt(a[0], a[1], 34, Math.atan2(a[2][0], a[2][1]) * 180 / Math.PI + 25, -14), a);
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  await shot('onsen-river.png');
}
if (await focus('rjh-info', 22, -34, 30)) await shot('onsen-ashiyu.png');
if (await focus('rjh-slab-ryokan', 90, -42, 25)) await shot('onsen-slab.png');
if (await focus('rjh-souvenir', 28, -34, -30)) await shot('onsen-souvenir.png');
await W(() => MB.view3d.lookAt(0, 300, 420, 160, -30));
await sleep(1500);
await shot('onsen-town.png');

// close up (close-city.js balcony-jp): a wooden ryokan's balcony boards, fascia, beam ends, knee
// braces and towels; the souvenir street's gas lamps (the shared close lamp)
const bal = await W(() => {
  for (const b of MB.doc.list('buildings').filter((x) => x.buildingType === 'rjh-wooden-ryokan' && x.resolved)) {
    const r = (MB.view3d.cityRecsOf(b) || []).find((o) => o.k === 'balcony-jp' && !o.back);
    if (r) return { x: r.x, y: r.y, z: r.zf, n: r.n };
  }
  return null;
});
if (bal) {
  await W(() => MB.closeup.toggle(true));
  const closeLook = async (x, y, d, yaw, pitch, z, name) => {
    await W(([x, y, d, yaw, pitch, z]) => { MB.view3d.lookAt(x, y, d, yaw, pitch); MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z })); }, [x, y, d, yaw, pitch, z]);
    for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && MB.closeup.ready())) break; }
    await sleep(900);
    await shot(name + '.png');
    return W(() => Object.assign({}, MB.closeCity.stats));
  };
  const yaw = (Math.atan2(-bal.n[0], -bal.n[1]) * 180) / Math.PI;
  const cs = await closeLook(bal.x + bal.n[0] * 2, bal.y + bal.n[1] * 2, 5, yaw + 30, -12, bal.z + 0.6, 'onsen-balcony-close');
  check('the close level details the wooden ryokan\'s balconies', (cs['balcony-jp'] || 0) >= 1, cs);
  await closeLook(bal.x + bal.n[0] * 2, bal.y + bal.n[1] * 2, 4, yaw + 20, 20, bal.z - 1.2, 'onsen-balcony-under');
  await W(() => MB.closeup.toggle(false));
} else check('a wooden ryokan with a balcony to look at', false);

const mig = await W(() => {
  const w = MB.doc.newWorld('old'), packs = ['rj-onsen'], d = MB.defaults.styleLibrary();
  w.version = 96;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !packs.includes(b.id));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^rjh-/.test(t.id))
    .map((t) => Object.assign({}, t, { fills: (t.fills || []).filter((f) => !packs.includes(f.biome)) }));
  w.styleLibrary.autoZonePresets = w.styleLibrary.autoZonePresets.filter((p) => !packs.includes(p.biome));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), lib = m.styleLibrary;
  return {
    version: m.version,
    packs: packs.filter((p) => lib.biomes.some((b) => b.id === p)).length,
    types: lib.buildingTypes.filter((t) => (t.fills || []).some((f) => packs.includes(f.biome))).length,
    want: d.buildingTypes.filter((t) => (t.fills || []).some((f) => packs.includes(f.biome))).length,
    presets: lib.autoZonePresets.filter((p) => packs.includes(p.biome)).length,
  };
});
check('an older map gets Onsen Towns, its types (the recycled ones too) and presets', mig.version >= 97 && mig.packs === 1 && mig.types === mig.want && mig.presets === 3, mig);
const mig107 = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 106;
  const k = w.styleLibrary.buildingTypes.find((t) => t.id === 'jp-konbini');
  k.fills = k.fills.filter((f) => !['rj-oldtown', 'rj-onsen'].includes(f.biome));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), mk = m.styleLibrary.buildingTypes.find((t) => t.id === 'jp-konbini');
  return { version: m.version, fills: mk.fills.filter((f) => ['rj-oldtown', 'rj-onsen'].includes(f.biome)).map((f) => f.biome + ' ' + f.use + '/' + f.density) };
});
check('an older map gets the konbini in the old town and onsen zones (106 -> 107)', mig107.version >= 107 && mig107.fills.includes('rj-oldtown commercial/medium') && mig107.fills.includes('rj-onsen commercial/low'), mig107);

await t.done();
