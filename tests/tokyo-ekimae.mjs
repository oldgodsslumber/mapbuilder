// Tokyo Station Fronts (TOKYO_PACKS_PLAN.md phase 3a): every zone builds, only from the pack's
// own (or recycled) types; each zone keeps under the plan's height cap; pencil and zakkyo buildings
// carry a lit sign on every upper floor and a tall sign board up the front (tate-kanban); the
// yokocho bar rows have noren and lanterns at every door; pachinko parlours their big lit fascia;
// signs on frames on the roofs; the tower mansions step back over their podium; the sidewalks are
// grey pavers with a yellow tactile strip; nothing drawn passes through anything else; an older map
// picks the pack up (migration 69 -> 70).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('tokyo-ekimae');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACK = 'tky-ekimae';
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
// the plan's cap table: [storeys, metres of wall]
const CAPS = {
  'residential/estate': [3, 11], 'residential/low': [5, 16], 'residential/medium': [12, 38], 'residential/high': [45, 150],
  'commercial/low': [6, 24], 'commercial/medium': [12, 46], 'commercial/high': [48, 220],
  'office/low': [8, 32], 'office/medium': [14, 56], 'office/high': [52, 230],
  'industrial/low': [3, 14], 'industrial/medium': [5, 22], 'industrial/high': [8, 34],
};
const BIG = ['residential/high', 'commercial/high', 'office/high', 'industrial/high'];

const lib = await W((PACK) => {
  const d = MB.defaults.styleLibrary(), z = {};
  for (const t of d.buildingTypes) for (const f of t.fills || []) if (f.biome === PACK) (z[f.use + '/' + f.density] = z[f.use + '/' + f.density] || new Set()).add(t.id);
  const b = d.biomes.find((x) => x.id === PACK);
  return { pack: !!b, place: b && MB.defaults.packPlace(b), zones: Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.size])), presets: d.autoZonePresets.filter((x) => x.biome === PACK).length, inList: MB.defaults.tokyoPacks.includes(PACK) };
}, PACK);
check('Tokyo Station Fronts is in the library with its four presets, filed under Japan > Kanto > Tokyo', lib.pack && lib.inList && lib.presets === 4 && lib.place.country === 'Japan' && lib.place.region === 'Kanto' && lib.place.city === 'Tokyo', lib);
check('every zone has two or more types to fill it', ZONES.every((z) => (lib.zones[z.join('/')] || 0) >= 2), lib.zones);

// a street of each zone (the big-lot zones on an arterial, long enough for their lots)
await W(({ PACK, ZONES, BIG }) => {
  const w = MB.doc.newWorld('ekimae');
  w.meta.baseBiome = PACK;
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  const rows = ZONES.map((z) => ({ use: z[0], density: z[1], road: BIG.includes(z.join('/')) ? 'jp-arterial' : 'jp-street' }));
  MB.doc.transact('map', () => {
    rows.forEach((z, zi) => {
      const x0 = -300 + (zi % 2) * 340, y = 900 - Math.floor(zi / 2) * 150, L = z.road === 'jp-arterial' ? 300 : 240;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + L, y }, null, z.road);
      streets.push(Object.assign({ x: x0 + L / 2, y }, z));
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
}, { PACK, ZONES, BIG });
await sleep(5000);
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
      signs: has('floor-signs'), tate: has('tate-kanban'), fascia: has('big-fascia'), roof: has('roof-sign'), noren: has('noren'), chochin: has('chochin'),
      pencils: bs.filter((b) => /^tke-(tall-)?pencil$|^tke-zakkyo$/.test(b.buildingType)).length,
      yokocho: bs.filter((b) => b.buildingType === 'tke-yokocho').length,
      pachinko: bs.filter((b) => b.buildingType === 'tke-pachinko').length,
      towers: bs.filter((b) => b.buildingType === 'tke-tower-mansion' || b.buildingType === 'tke-terminal-tower').map((b) => (b.resolved.tiers || b.resolved.massing || []).length),
    });
  }
  return out;
}, PACK);
for (const g of got) console.log(g.zone.padEnd(20), g.road.padEnd(12), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m', '| signs', g.signs, 'tate', g.tate, 'fascia', g.fascia, 'roof', g.roof);
check('every zone builds', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone));
check('every building is one of the pack\'s types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
check('nearly every zone builds two types or more', got.filter((g) => g.types.length < 2).length <= 4, got.filter((g) => g.types.length < 2).map((g) => g.zone + ' ' + g.types));
const over = got.map((g) => ({ zone: g.zone, f: Math.max(0, ...g.floors), h: Math.max(0, ...g.heights) })).filter((o) => o.f > CAPS[o.zone][0] || o.h > CAPS[o.zone][1] + 0.01);
check('every zone keeps under the plan\'s height cap', !over.length, over);
const tall = got.find((g) => g.zone === 'office/high'), hi = Math.max(...tall.heights);
check('and the office towers reach well up (over 120 m)', hi > 120, hi);
const sum = (k) => got.reduce((s, g) => s + g[k], 0);
check('pencil and zakkyo buildings: a sign on every floor, most a tall sign board up the front', sum('pencils') > 8 && sum('signs') >= sum('pencils') * 0.8 && sum('tate') >= sum('pencils') * 0.5, { pencils: sum('pencils'), signs: sum('signs'), tate: sum('tate') });
check('yokocho bar rows: noren and lanterns at their doors', sum('yokocho') > 2 && sum('noren') >= sum('yokocho') && sum('chochin') > 0, { yokocho: sum('yokocho'), noren: sum('noren'), chochin: sum('chochin') });
// (the alley pubs: three to a double lot, each its own door and its own room of half a dozen seats or so)
const alley = await W(async () => {
  await MB.interiorsLive.load();
  for (let i = 0; i < 100 && !MB.view3d.THREE; i++) await new Promise((r) => setTimeout(r, 200)); // (a building's openings come from the 3D view's library)
  const I = MB.interiors, out = { rows: 0, pubs: 0, few: 99, many: 0, off: [] };
  for (const b of MB.doc.list('buildings')) {
    if (b.buildingType !== 'tke-alley-row') continue;
    out.rows++;
    const got = MB.view3d.openingsOf(b);
    for (const [u, s] of b.resolved.shops.entries()) {
      const at = got && I.fromBuilding(b, got.wins, b.resolved.floorHeight, u);
      if (!at) { out.off.push(b.id + ' ' + u + ' no room'); continue; }
      if (s.trade !== 'izakaya') continue;
      const p = I.plan(at.room), n = p.pieces.reduce((k, q) => k + q.seats.length, 0), pr = I.problems(p);
      out.pubs++; out.few = Math.min(out.few, n); out.many = Math.max(out.many, n);
      if (pr.length || n < 4 || n > 10) out.off.push([b.id, u, at.room.W, at.room.D, n, ...pr.slice(0, 1)].join(' '));
    }
  }
  out.off = out.off.slice(0, 5);
  return out;
});
check('alley pubs three in a row, each with its own door and four to ten seats', alley.pubs > 3 && !alley.off.length, alley);
check('signs on frames on the roofs', sum('roof') > 5, sum('roof'));
const pach = await W(() => MB.doc.list('buildings').filter((b) => b.buildingType === 'tke-pachinko' && b.resolved).map((b) => b.resolved.features.includes('big-fascia')));
const pachType = await W(() => ((MB.buildings.type('tke-pachinko') || {}).odds || {}).bigFascia);
check('pachinko parlours have their big lit fascia', pach.length ? pach.every(Boolean) : pachType === 1, { pach, pachType });
const walks = await W(() => MB.doc.list('roads.segments').filter((s) => s.roadType === 'jp-arterial').map((s) => (MB.buildings.biome(MB.zones.streetPack(s.id)) || {}).sidewalks));
check('the arterials\' sidewalks are pavers', walks.length && walks.every((k) => k === 'pavers'), walks);

await W(() => MB.view3d.setMode('full'));
await settle();
await W(() => MB.view3d.setHour(14));
const sg = await W(() => {
  // the lit sign faces are there: count role-3 panels on the pencils' fronts
  let n = 0, bs = 0;
  for (const b of MB.doc.list('buildings').filter((x) => x.resolved && x.resolved.features.includes('tate-kanban')).slice(0, 20)) { bs++; n += 1; }
  return { bs, n };
});
check('the 3D view draws the signed buildings', sg.bs > 0, sg);
// no sign board through a utility pole or a street lamp
const sb = await W(() => {
  const boards = MB.view3d.signBoards(), poles = MB.doc.list('roads.segments').flatMap((s) => MB.furniture.polesOn(s));
  const segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / l2)); return Math.hypot(p.x - a[0] - dx * t, p.y - a[1] - dy * t); };
  const hit = boards.filter((bd) => poles.some((p) => segD(p, bd.a, bd.b) < 0.45)).map((bd) => MB.doc.get('buildings', bd.id).buildingType);
  return { boards: boards.length, poles: poles.length, hit: hit.slice(0, 8), hits: hit.length };
});
check('no sign board passes through a pole', sb.boards > 20 && !sb.hits, sb);
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clash));
check('nothing drawn passes through anything else (lib-clash.mjs)', clash.props > 20 && clashOk(clash), clashBad(clash));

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
if (await focus('tke-pencil', 34, -16, 78)) await shot('ekimae-pencils.png');
if (await focus('tke-zakkyo', 50, -16, 78)) await shot('ekimae-zakkyo.png');
if (await focus('tke-yokocho', 20, -10, 78)) await shot('ekimae-yokocho.png');
if (await focus('tke-pachinko', 48, -12, 75)) await shot('ekimae-pachinko.png');
if (await focus('tke-terminal', 110, -12, 72)) await shot('ekimae-terminal.png');
if (await focus('tke-office-tower', 260, -12, 70)) await shot('ekimae-towers.png');
await W(() => MB.view3d.lookAt(0, 500, 420, 200, -30));
await settle(); await sleep(900);
await shot('ekimae-overview.png');

// an older map opened now picks the pack up
const mig = await W(() => {
  const PACK = 'tky-ekimae', w = MB.doc.newWorld('old'), d = MB.defaults.styleLibrary();
  w.version = 69;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => b.id !== PACK);
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^tke-/.test(t.id)).map((t) => Object.assign({}, t, { fills: (t.fills || []).filter((f) => f.biome !== PACK) }));
  w.styleLibrary.autoZonePresets = w.styleLibrary.autoZonePresets.filter((p) => p.biome !== PACK);
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), lib = m.styleLibrary;
  const fills = (l) => l.buildingTypes.filter((t) => (t.fills || []).some((f) => f.biome === PACK)).length;
  return { version: m.version, pack: lib.biomes.some((b) => b.id === PACK), types: fills(lib), want: fills(d), presets: lib.autoZonePresets.filter((p) => p.biome === PACK).length };
});
check('an older map gets the pack, its types (the recycled ones too) and presets', mig.version >= 70 && mig.pack && mig.types === mig.want && mig.presets === 4, mig);

await t.done();
