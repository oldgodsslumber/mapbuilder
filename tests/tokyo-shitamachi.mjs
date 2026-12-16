// Tokyo Shitamachi Lanes (TOKYO_PACKS_PLAN.md phase 2): every zone builds, only from the pack's
// own (or recycled) types; each zone keeps under the plan's height cap; the row houses stand
// shoulder to shoulder on the roji with pots at their doors, some with a drying deck on the roof;
// the shops carry noren, the izakaya red lanterns, the signboard shops their false fronts; the
// bathhouse its smokestack; a merchant's house keeps a storehouse (kura) out back and the temple
// house its tile-capped wall; a covered shopping street has its arcade (and no cars); a shopping
// street's lamps are the lily-of-the-valley kind; a streetcar line runs the Toden car; nothing
// drawn passes through anything else; an older map picks the pack up (migration 68 -> 69).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('tokyo-shitamachi');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'tky-shitamachi';
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
// the plan's cap table: [storeys, metres of wall]
const CAPS = {
  'residential/estate': [3, 10], 'residential/low': [3, 10], 'residential/medium': [3, 10], 'residential/high': [11, 34],
  'commercial/low': [3, 10], 'commercial/medium': [4, 14], 'commercial/high': [9, 30],
  'office/low': [3, 11], 'office/medium': [6, 22], 'office/high': [10, 36],
  'industrial/low': [3, 11], 'industrial/medium': [4, 16], 'industrial/high': [5, 22],
};

const lib = await W((PACK) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK);
  return { pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length, road: !!d.roadTypes.find((r) => r.id === 'jp-shotengai' && r.arcade && r.noCars) };
}, PACK);
check('Tokyo Shitamachi Lanes is in the library with its four presets, filed under Japan > Kanto > Tokyo', lib.pack && lib.presets === 4 && lib.place.country === 'Japan' && lib.place.region === 'Kanto' && lib.place.city === 'Tokyo', lib);
check('every zone has two or more types to fill it', ZONES.every((z) => (lib.zones[z.join('/')] || 0) >= 2), lib.zones);
check('the covered shopping street is a road type (arcade, no cars)', lib.road);

// a street of each zone; the row houses also on a roji, the shops also on a covered shopping street
await W(({ PACK, ZONES }) => {
  const w = MB.doc.newWorld('shitamachi');
  w.meta.baseBiome = PACK;
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  const rows = ZONES.map((z) => ({ use: z[0], density: z[1], road: 'jp-street' })).concat([{ use: 'residential', density: 'medium', road: 'jp-roji' }, { use: 'commercial', density: 'medium', road: 'jp-shotengai' }]);
  MB.doc.transact('map', () => {
    rows.forEach((z, zi) => {
      const x0 = -260 + (zi % 2) * 280, y = 800 - Math.floor(zi / 2) * 110;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + 240, y }, null, z.road);
      streets.push(Object.assign({ x: x0 + 120, y }, z));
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
  // a streetcar line down the east side
  MB.doc.transact('rail', () => MB.rail.addPath({ kind: 'free', x: 330, y: 850 }, { kind: 'free', x: 330, y: 0 }, null, { railType: 'light-rail', grade: 'street', line: null }));
  window.__streets = streets;
}, { PACK, ZONES });
await sleep(4000);
const got = await W((PACK) => {
  const D = MB.doc, B = MB.buildings, out = [];
  for (const s of window.__streets) {
    const zs = new Set(D.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id));
    const bs = D.list('buildings').filter((b) => { const l = D.get('lots', b.lot); return l && zs.has(l.zone); });
    const has = (f) => bs.filter((b) => b.resolved && b.resolved.features.includes(f)).length;
    out.push({
      zone: s.use + '/' + s.density, road: s.road, n: bs.length,
      types: [...new Set(bs.map((b) => b.buildingType))],
      own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === PACK)),
      floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean),
      heights: bs.map((b) => b.resolved && b.resolved.height).filter(Boolean),
      noren: has('noren'), chochin: has('chochin'), pots: has('roji-pots'), deck: has('drying-deck'), falseFront: bs.filter((b) => B.type(b.buildingType).falseFront).length, stack: has('smokestack'),
      rows: bs.filter((b) => B.type(b.buildingType).rowHouse).length,
    });
  }
  return out;
}, PACK);
for (const g of got) console.log(g.zone.padEnd(20), g.road.padEnd(13), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m', '| noren', g.noren, 'chochin', g.chochin, 'pots', g.pots, 'deck', g.deck, 'ff', g.falseFront, 'stack', g.stack);
check('every zone builds', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone + ' ' + g.road));
check('every building is one of the pack\'s types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
const over = got.map((g) => ({ zone: g.zone, f: Math.max(0, ...g.floors), h: Math.max(0, ...g.heights) })).filter((o) => o.f > CAPS[o.zone][0] || o.h > CAPS[o.zone][1] + 0.01);
check('every zone keeps under the plan\'s height cap', !over.length, over);
const sum = (k, f = () => true) => got.filter(f).reduce((s, g) => s + g[k], 0);
const rowZ = (g) => g.zone === 'residential/medium';
check('row houses on the roji and the street, pots at most of their doors', sum('rows', rowZ) > 10 && sum('pots', rowZ) >= sum('rows', rowZ) * 0.5, { rows: sum('rows', rowZ), pots: sum('pots', rowZ) });
check('some houses have a drying deck on the roof', sum('deck') > 0, sum('deck'));
check('the shops hang noren, the izakaya red lanterns', sum('noren') > 3 && sum('chochin') > 0, { noren: sum('noren'), chochin: sum('chochin') });
check('signboard shops have their false fronts', sum('falseFront') > 0, sum('falseFront'));
const sento = await W(() => MB.doc.list('buildings').filter((b) => b.buildingType === 'tks-sento' && b.resolved).map((b) => b.resolved.features.includes('smokestack')));
// (bathhouses are rare, about one a shopping street, and a short test street may build none: then
// the type itself must ask for its stack every time)
const sentoType = await W(() => ((MB.buildings.type('tks-sento') || {}).odds || {}).smokestack);
check('the bathhouse has its smokestack', sento.length ? sento.every(Boolean) : sentoType === 1, { sento, sentoType });

// the merchant's house's storehouse, the temple house's wall, the arcade's lots
const yard = await W(() => {
  const D = MB.doc, out = { kura: 0, merchants: 0, temple: 0, templeWall: 0 };
  for (const b of D.list('buildings')) {
    if (b.buildingType === 'tks-merchant-house') { out.merchants++; const g = MB.garden.of(b); if (g && g.props.some((p) => p.t === 'kura')) out.kura++; }
    if (b.buildingType === 'tks-temple-house') { out.temple++; const g = MB.garden.of(b); if (g && g.fenceStyles.includes('temple-wall')) out.templeWall++; }
  }
  out.templeKind = MB.fences.type({ style: 'temple-wall' }).kind;
  return out;
});
check('a merchant\'s house keeps a storehouse out back', yard.merchants > 0 && yard.kura > 0, yard);
check('the temple house stands behind its tile-capped wall', yard.temple > 0 && yard.templeWall > 0 && yard.templeKind === 'wall', yard);
const arc = got.find((g) => g.road === 'jp-shotengai');
check('shops front the covered shopping street', arc.n > 4 && arc.noren > 0, arc);

// the 3D view: lamps, the arcade, the streetcar
await W(() => MB.view3d.setMode('full'));
await settle();
await W(() => MB.view3d.setHour(14));
const v = await W(() => {
  const F = MB.furniture, segs = MB.doc.list('roads.segments'), out = { suzuran: 0, other: 0 };
  for (const s of segs) {
    const shop = (s.roadType === 'jp-street') && MB.doc.list('zones').filter((z) => z.segment === s.id).every((z) => z.use === 'commercial');
    for (const p of F.polesOn(s)) { if (p.post === 'suzuran') out.suzuran++; else if (shop) out.other++; }
  }
  out.trains = (MB.view3d.transitStats.trains || []).map((x) => x.style);
  out.arcadePoles = F.polesOn(segs.find((s) => s.roadType === 'jp-shotengai')).length;
  return out;
});
check('shopping streets light up with lily-of-the-valley lamps', v.suzuran > 4 && v.other === 0, v);
check('the covered shopping street has no street poles (the arcade lights it)', v.arcadePoles === 0, v);
check('the streetcar line runs the Toden car', v.trains.length > 0 && v.trains.every((s) => s === 'toden'), v.trains);
// a shop's awning never cuts across a door or a shop window under it
const awn = await W(() => {
  const bs = MB.doc.list('buildings').filter((b) => b.resolved && b.resolved.features.includes('awnings'));
  const fits = bs.map((b) => [b.buildingType, MB.view3d.awningOf(b)]).filter((x) => x[1]);
  return { n: bs.length, fits: fits.length, bad: fits.filter(([, f]) => f.za < f.top + 0.1).map(([t, f]) => t + ' ' + f.za.toFixed(2) + '<' + f.top.toFixed(2)).slice(0, 8) };
});
check('awnings sit above the doors and shop windows under them', awn.n > 3 && awn.fits >= awn.n * 0.9 && !awn.bad.length, awn);
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
check('nothing drawn passes through anything else (lib-clash.mjs)', clash.trees > 3 && clash.props > 50 && clashOk(clash), clashBad(clash));

const focus = async (type, dist, pitch, turn = 25) => {
  const c = await W((type) => {
    const b = MB.doc.list('buildings').find((x) => x.buildingType === type && x.resolved && x.resolved.footprint);
    if (!b) return null;
    const fp = b.resolved.footprint, fd = b.resolved.frontDir || [0, -1];
    return [fp.reduce((s, p) => s + p[0], 0) / fp.length, fp.reduce((s, p) => s + p[1], 0) / fp.length, Math.atan2(fd[0], fd[1]) * 180 / Math.PI];
  }, type);
  if (!c) return false;
  await W(({ c, dist, pitch, turn }) => MB.view3d.lookAt(c[0], c[1], dist, c[2] + 180 + turn, pitch), { c, dist, pitch, turn });
  await settle();
  await sleep(900);
  return true;
};
if (await focus('tks-nagaya', 22, -30, 20)) await shot('shitamachi-nagaya.png');
if (await focus('tks-kanban-shop', 20, -24, 15)) await shot('shitamachi-kanban.png');
if (await focus('tks-izakaya', 16, -20, 15)) await shot('shitamachi-izakaya.png');
if (await focus('tks-sento', 40, -30, 20)) await shot('shitamachi-sento.png');
// the awning over the tallest ground-floor opening, close up
const aw = await W(() => {
  const b = MB.doc.list('buildings').filter((x) => MB.view3d.awningOf(x)).sort((p, q) => MB.view3d.awningOf(q).top - MB.view3d.awningOf(p).top)[0];
  if (!b) return null;
  const fp = b.resolved.footprint, fd = b.resolved.frontDir || [0, -1];
  return [fp.reduce((s, p) => s + p[0], 0) / fp.length + fd[0] * 1, fp.reduce((s, p) => s + p[1], 0) / fp.length + fd[1] * 1, Math.atan2(fd[0], fd[1]) * 180 / Math.PI];
});
if (aw) { await W((c) => MB.view3d.lookAt(c[0], c[1], 10, c[2] + 180 + 15, -18), aw); await settle(); await sleep(900); await shot('shitamachi-awning.png'); }
// bicycles close up
const bk = await W(() => {
  const b = MB.doc.list('buildings').find((x) => x.resolved && x.resolved.features.includes('bike-rack') && MB.furniture.dress(x) && MB.furniture.dress(x).bikes && !MB.furniture.dress(x).bikes.along && MB.furniture.dress(x).bikes.n >= 3);
  if (!b) return null;
  const d = MB.furniture.dress(b), k = d.bikes, c = d.world((k.u0 + k.u1) / 2, (k.v0 + k.v1) / 2), fd = b.resolved.frontDir || [0, -1];
  return [c[0], c[1], Math.atan2(fd[0], fd[1]) * 180 / Math.PI];
});
if (bk) { await W((c) => MB.view3d.lookAt(c[0], c[1], 3.2, c[2] + 180 + 55, -22), bk); await settle(); await sleep(900); await shot('shitamachi-bikes.png'); }
if (await focus('tks-merchant-house', 30, -45, 160)) await shot('shitamachi-kura.png');
if (await focus('tks-temple-house', 28, -30, 10)) await shot('shitamachi-temple.png');
// down the covered shopping street, and along the streetcar
const s = await W(() => { const s = window.__streets.find((x) => x.road === 'jp-shotengai'); return [s.x, s.y]; });
await W((s) => MB.view3d.lookAt(s[0] - 90, s[1], 30, 90 + 180, -14), s);
await settle(); await sleep(900);
await shot('shitamachi-arcade.png');
const tr = await W(() => { const x = (MB.view3d.transitStats.trains || []).find((q) => q.seg); if (!x) return null; const g = MB.rail.geo(MB.rail.seg(x.seg)), p = MB.geom.polyAt(g.poly, g.cum, x.s || g.len / 2); return [p.x, p.y]; });
if (tr) { await W((c) => MB.view3d.lookAt(c[0], c[1], 30, 225, -22), tr); await settle(); await sleep(900); await shot('shitamachi-toden.png'); }
await W(() => MB.view3d.lookAt(0, 500, 260, 200, -32));
await settle(); await sleep(900);
await shot('shitamachi-overview.png');

// an older map opened now picks the pack up
const mig = await W(() => {
  const PACK = 'tky-shitamachi', w = MB.doc.newWorld('old'), d = MB.defaults.styleLibrary();
  w.version = 68;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => b.id !== PACK);
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^tks-/.test(t.id)).map((t) => Object.assign({}, t, { fills: (t.fills || []).filter((f) => f.biome !== PACK) }));
  w.styleLibrary.autoZonePresets = w.styleLibrary.autoZonePresets.filter((p) => p.biome !== PACK);
  w.styleLibrary.roadTypes = w.styleLibrary.roadTypes.filter((r) => r.id !== 'jp-shotengai');
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), lib = m.styleLibrary;
  const fills = (l) => l.buildingTypes.filter((t) => (t.fills || []).some((f) => f.biome === PACK)).length;
  return { version: m.version, pack: lib.biomes.some((b) => b.id === PACK), types: fills(lib), want: fills(d), presets: lib.autoZonePresets.filter((p) => p.biome === PACK).length, road: lib.roadTypes.some((r) => r.id === 'jp-shotengai') };
});
check('an older map gets the pack, its types (the recycled ones too), presets and the arcade street', mig.version >= 69 && mig.pack && mig.types === mig.want && mig.presets === 4 && mig.road, mig);

await t.done();
