// Snow Country (RURAL_JAPAN_PACKS_PLAN.md phase 3): every zone builds, only from the pack's own (or
// recycled) types, two or more of them, nothing over twenty storeys or 62 m; gassho houses under
// thatch near 60 degrees with windows up their gables; houses on a raised concrete base under
// 1.8 m with a shutter in it; gangi snow arcades along the shop street, unbroken from shop to shop;
// wind lobbies and oil tanks on the Hokkaido houses; snow stops on the steep roofs; arrow poles
// along the roads and the melt-pipe stain down the town streets; the 3D view draws it all without a
// clash; an older map picks the pack up (94 -> 95).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('rj-snow');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'rj-snow';
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high'], ['residential', 'low']];
const CAP = [20, 62];
const TREES = ['japanese-larch', 'sakhalin-fir', 'beech', 'birch'];

const lib = await W(({ PACK, TREES }) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK);
  return { pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length, trees: TREES.filter((s) => !MB.trees.SPECIES.some((x) => x.id === s)) };
}, { PACK, TREES });
check('Snow Country is in the library with its three presets, filed under Japan > Nationwide', lib.pack && lib.presets === 3 && lib.place.country === 'Japan' && lib.place.region === 'Nationwide', lib);
const thin = ZONES.map((z) => z.join('/')).filter((k) => (lib.zones[k] || 0) < 2);
check('every zone has two or more types to fill it', !thin.length, { thin, zones: lib.zones });
check('its trees are registered', !lib.trees.length, lib);

await W(({ PACK, ZONES }) => {
  const w = MB.doc.newWorld('snow');
  w.meta.baseBiome = PACK;
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  MB.doc.transact('map', () => {
    ZONES.forEach((z, zi) => {
      const x0 = -300 + (zi % 2) * 340, y = 900 - Math.floor(zi / 2) * 160, len = 280;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + len, y }, null, z[0] === 'residential' && z[1] === 'estate' ? 'jp-lane' : 'jp-street');
      streets.push({ x: x0 + len / 2, y, use: z[0], density: z[1] });
    });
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
    out.push({ zone: s.use + '/' + s.density, n: bs.length, types: [...new Set(bs.map((b) => b.buildingType))], own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === PACK)), floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean), heights: tops.filter(Boolean), metal: bs.filter((b) => b.resolved && /metal|membrane/.test(b.resolved.roofMaterial || '')).length });
  }
  return out;
}, PACK);
for (const g of got) console.log(g.zone.padEnd(20), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m');
check('every zone builds', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone));
check("every building is one of the pack's types", got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
const one = got.filter((g) => g.types.length < 2);
check('nearly every zone builds two types or more', one.length <= 3, one.map((g) => g.zone + ' ' + g.types));
const over = got.map((g) => ({ zone: g.zone, f: Math.max(0, ...g.floors), h: Math.max(0, ...g.heights) })).filter((o) => o.f > CAP[0] || o.h > CAP[1]);
check('nothing over twenty storeys or 62 m', !over.length, over);
const all = got.reduce((s, g) => s + g.n, 0), metal = got.reduce((s, g) => s + g.metal, 0);
check('metal (or flat) roofs on most buildings: snow slides tear tiles off', metal > all * 0.5, { metal, all });

const poles = await W(() => {
  const o = { arrows: 0, streets: 0, shopArrows: 0, nearPole: 0 };
  for (const seg of MB.doc.list(MB.roads.SEGS)) {
    const a = MB.furniture.arrowPolesOn(seg), ps = MB.furniture.polesOn(seg);
    if (a.length) o.streets++;
    o.arrows += a.length;
    const zs = MB.doc.list('zones').filter((z) => z.segment === seg.id);
    if (zs.length && zs.every((z) => z.use === 'commercial')) o.shopArrows += a.length;
    for (const p of a) if (ps.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 1.5)) o.nearPole++;
  }
  return o;
});
check('arrow poles along the roads (not the shop streets), clear of the utility poles', poles.arrows > 40 && poles.streets >= 8 && poles.shopArrows === 0 && poles.nearPole === 0, poles);

await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 80; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
const fac = await W(() => {
  const D = MB.doc, V = MB.view3d, of = (id) => D.list('buildings').filter((b) => b.buildingType === id && b.resolved);
  const snow = (b) => (V.facadeOf(b) || {}).snow || [];
  const angle = (b) => {
    let best = 0, area = 0;
    for (const f of (V.facadeOf(b) || {}).roofs || []) {
      if (f.length < 3) continue;
      const [a, p, q] = f, ux = p[0] - a[0], uy = p[1] - a[1], uz = p[2] - a[2], vx = q[0] - a[0], vy = q[1] - a[1], vz = q[2] - a[2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, n = Math.hypot(nx, ny, nz);
      if (n > area && Math.abs(nz) / n < 0.99) { area = n; best = (Math.acos(Math.abs(nz) / n) * 180) / Math.PI; }
    }
    return best;
  };
  const gassho = of('rjy-gassho'), raised = of('rjy-raised-house'), hok = of('rjy-hokkaido-house'), gangi = of('rjy-gangi-shop'), steep = [...of('rjy-raised-house'), ...of('rjy-steep-house'), ...of('rjy-two-family')];
  const lifts = raised.map((b) => V.foundLift(b));
  // the gangi street: neighbours' fronts meet (no gap wider than 0.3 m along the arcade), whatever
  // the neighbour is (a ski shop or a konbini between two gangi shops still stands wall to wall)
  let gaps = 0;
  const gs = gangi.filter((b) => b.resolved.frontDir), allB = MB.doc.list('buildings').filter((o) => o.resolved && o.resolved.footprint);
  for (const b of gs) {
    const fp = b.resolved.footprint, mine = (p) => allB.some((o) => o !== b && o.resolved.footprint.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.3));
    if (!fp.some(mine)) gaps++;
  }
  return {
    gassho: gassho.length, angles: gassho.map(angle).map((a) => Math.round(a)), ridgeNS: gassho.filter((b) => { const r = b.resolved.ridge; if (!r) return false; const dx = r[1][0] - r[0][0], dy = r[1][1] - r[0][1]; return Math.abs(dy) >= Math.abs(dx); }).length, gableWin: gassho.filter((b) => snow(b).includes('gable-window')).length,
    raised: raised.length, lifts: lifts.map((l) => +l.toFixed(2)), shutter: raised.filter((b) => snow(b).includes('shutter')).length, coveredStair: raised.filter((b) => snow(b).includes('covered-stair')).length,
    gangi: gangi.length, arcade: gangi.filter((b) => snow(b).includes('gangi')).length, gaps,
    hok: hok.length, lobby: hok.filter((b) => snow(b).includes('lobby')).length, tank: hok.filter((b) => snow(b).includes('tank')).length,
    steep: steep.length, stops: steep.filter((b) => snow(b).includes('stops')).length,
  };
});
console.log('snow', JSON.stringify(fac));
check('the gassho houses\' ridges run north-south whatever the street (type.orient)', fac.gassho > 0 && fac.ridgeNS === fac.gassho, fac);
check('gassho houses under thatch near 60 degrees, windows up their gables', fac.gassho > 0 && fac.angles.every((a) => a >= 55 && a <= 64) && fac.gableWin >= fac.gassho * 0.8, fac);
check('raised houses stand on a concrete base under 1.8 m, a shutter in most', fac.raised > 3 && fac.lifts.every((l) => l >= 1.5 && l < 1.8) && fac.shutter >= fac.raised * 0.6, fac);
check('some raised houses\' outside stairs under a steel and polycarbonate roof, not all', fac.coveredStair >= 1 && fac.coveredStair < fac.raised, fac);
check('the gangi run unbroken along the shop street', fac.gangi > 6 && fac.arcade >= fac.gangi * 0.9 && fac.gaps <= fac.gangi * 0.2, fac); // (a shop between a konbini and a ski shop stands alone)
check('wind lobbies and oil tanks on most Hokkaido houses; snow stops on some steep roofs', fac.hok > 0 && fac.lobby >= fac.hok * 0.5 && fac.tank >= fac.hok * 0.5 && fac.stops >= 2 && fac.stops < fac.steep, fac);
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
const shel = await W(() => {
  const o = { houses: 0, shelters: 0, at: null };
  for (const b of MB.doc.list('buildings')) if (['rjy-hokkaido-house', 'rjy-steep-house'].includes(b.buildingType)) {
    o.houses++;
    const c = MB.view3d.carportOf(b);
    if (c && c.snow) { o.shelters++; if (!o.at) o.at = [...c.world((c.u0 + c.u1) / 2, (c.v0 + c.v1) / 2), b.resolved.frontDir]; }
  }
  return o;
});
console.log('shelters', JSON.stringify(shel));
const domes = await W(async () => {
  await MB.interiorsLive.load(); // (the salt sheds are furniture)
  const o = { depots: 0, domes: 0, outLot: 0, at: null };
  for (const b of MB.doc.list('buildings')) if (b.buildingType === 'rjy-road-depot') {
    o.depots++;
    const y = MB.furniture.yard(b), d = y && y.props.find((p) => p.t === 'saltdome');
    if (!d) {
      // (a planned depot, js/trade-rules.js: its salt stands in sheds, all of each one inside the lot and off the building)
      const sheds = MB.tradeYard.pieces(b).filter((q) => q.spec.family === 'saltshed'), lot = MB.doc.get('lots', b.lot);
      if (!sheds.length) continue;
      o.domes++;
      for (const q of sheds) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = i * q.spec.w / 2, z = j * q.spec.d / 2, p = y.world(q.u + x * Math.cos(q.a) - z * Math.sin(q.a), q.v + x * Math.sin(q.a) + z * Math.cos(q.a));
        if (!MB.geom.pointInPoly(lot.polygon, p[0], p[1]) || MB.geom.pointInPoly(b.resolved.footprint, p[0], p[1])) o.outLot++;
      }
      if (!o.at) o.at = [...y.world(sheds[0].u, sheds[0].v), b.resolved.frontDir];
      continue;
    }
    o.domes++;
    const lot = MB.doc.get('lots', b.lot), r = d.len / 2 + 0.4;
    for (let i = 0; i < 16; i++) { const p = y.world(d.u + Math.cos(i / 16 * 6.283) * r, d.v + Math.sin(i / 16 * 6.283) * r); if (!MB.geom.pointInPoly(lot.polygon, p[0], p[1])) { o.outLot++; break; } }
    if (MB.geom.pointInPoly(b.resolved.footprint, ...y.world(d.u, d.v - d.len / 2 - 0.2))) o.outLot++;
    if (!o.at) o.at = [...y.world(d.u, d.v), b.resolved.frontDir];
  }
  return o;
});
console.log('domes', JSON.stringify(domes));
const silos = await W(() => {
  const o = { barns: 0, silos: 0, bad: 0, at: null };
  for (const b of MB.doc.list('buildings')) if (b.buildingType === 'rjy-dairy-barn') {
    o.barns++;
    const y = MB.furniture.yard(b), d = y && y.props.find((p) => p.t === 'farmsilo');
    if (!d) continue;
    o.silos++;
    const lot = MB.doc.get('lots', b.lot), fp = b.resolved.footprint, r = d.len / 2 + 0.5;
    for (let i = 0; i < 16; i++) { const p = y.world(d.u + Math.cos(i / 16 * 6.283) * r, d.v + Math.sin(i / 16 * 6.283) * r); if (!MB.geom.pointInPoly(lot.polygon, p[0], p[1]) || MB.geom.pointInPoly(fp, p[0], p[1])) { o.bad++; break; } }
    if (!o.at) o.at = [...y.world(d.u, d.v), b.resolved.frontDir];
  }
  return o;
});
console.log('silos', JSON.stringify(silos));
check('round silos beside most dairy barns, inside the lot and clear of the barn', silos.barns === 0 || (silos.silos >= silos.barns * 0.5 && silos.bad === 0), silos);
check("the road depots keep a salt dome or shed, inside the lot and clear of the sheds", domes.depots === 0 || (domes.domes >= domes.depots * 0.9 && domes.outLot === 0), domes);
check('car shelters built for the snow over some Hokkaido and steep-roof houses\' pads', shel.houses === 0 || shel.shelters > 0, shel);
check('nothing drawn passes through anything else (lib-clash.mjs)', clash.props > 30 && clashOk(clash), clashBad(clash));
const focus = async (type, dist, pitch, turn = 25) => {
  const c = await W(({ type }) => {
    const bs = MB.doc.list('buildings').filter((x) => x.buildingType === type && x.resolved && x.resolved.footprint);
    const b = bs[Math.floor(bs.length / 2)];
    if (!b) return null;
    const fp = b.resolved.footprint, zn = MB.doc.get('zones', MB.doc.get('lots', b.lot).zone), sg = MB.roads.geo(MB.doc.get('roads.segments', zn.segment)).poly;
    const mx = fp.reduce((s, p) => s + p[0], 0) / fp.length, my = fp.reduce((s, p) => s + p[1], 0) / fp.length, np = MB.geom.nearestOnPoly(sg, mx, my), nl = Math.hypot(np.x - mx, np.y - my) || 1;
    return [mx, my, Math.atan2((np.x - mx) / nl, (np.y - my) / nl) * 180 / Math.PI];
  }, { type });
  if (!c) return false;
  await W(({ c, dist, pitch, turn }) => MB.view3d.lookAt(c[0], c[1], dist, c[2] + 180 + turn, pitch), { c, dist, pitch, turn });
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  return true;
};
if (await focus('rjy-gassho', 40, -22, 30)) await shot('snow-gassho.png');
if (await focus('rjy-raised-house', 22, -18, 25)) await shot('snow-raised.png');
if (await focus('rjy-gangi-shop', 18, -14, 40)) await shot('snow-gangi.png');
if (await focus('rjy-hokkaido-house', 22, -20, -30)) await shot('snow-hokkaido.png');
{
  const cs = await W(() => {
    for (const b of MB.doc.list('buildings')) if (['rjy-raised-house', 'rjy-two-family'].includes(b.buildingType) && ((MB.view3d.facadeOf(b) || {}).snow || []).includes('covered-stair')) return [...MB.poly.centroid(b.resolved.footprint), b.resolved.frontDir];
    return null;
  });
  if (cs) {
    await W((a) => MB.view3d.lookAt(a[0] + a[2][0] * 5, a[1] + a[2][1] * 5, 9, Math.atan2(-a[2][0], -a[2][1]) * 180 / Math.PI + 40, -30), cs);
    for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
    await sleep(900);
    await shot('snow-covered-stair.png');
  }
}
if (shel.at) {
  const a = shel.at;
  await W((a) => MB.view3d.lookAt(a[0], a[1], 14, Math.atan2(-a[2][0], -a[2][1]) * 180 / Math.PI + 30, -16), a);
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  await shot('snow-car-shelter.png');
}
if (domes.at) {
  const a = domes.at;
  await W((a) => MB.view3d.lookAt(a[0], a[1], 20, Math.atan2(a[2][0], a[2][1]) * 180 / Math.PI + 60, -24), a);
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  await shot('snow-salt-dome.png');
}
if (silos.at) {
  const a = silos.at;
  await W((a) => MB.view3d.lookAt(a[0], a[1], 36, Math.atan2(-a[2][0], -a[2][1]) * 180 / Math.PI + 30, -12), a);
  for (let i = 0; i < 30; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(900);
  await shot('snow-silo.png');
}
if (await focus('rjy-gangi-block', 24, -18, -35)) await shot('snow-gangi-block.png');
if (await focus('rjy-resort-condo', 90, -20, 20)) await shot('snow-condo.png');
await W(() => MB.view3d.lookAt(-100, 500, 160, 200, -30));
await sleep(1500);
await shot('snow-streets.png');

const mig = await W(() => {
  const w = MB.doc.newWorld('old'), packs = ['rj-snow'], d = MB.defaults.styleLibrary();
  w.version = 94;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !packs.includes(b.id));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^rjy-/.test(t.id))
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
check('an older map gets Snow Country, its types (the recycled ones too) and presets', mig.version >= 95 && mig.packs === 1 && mig.types === mig.want && mig.presets === 3, mig);

await t.done();
