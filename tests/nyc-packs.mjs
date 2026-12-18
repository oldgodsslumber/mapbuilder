// The New York City packs (NYC_PACKS_PLAN.md): every zone in each of the three fills from the
// pack's own building types (no strip plaza, drive-through or farm turns up), row houses come in
// runs wall to wall, the towers rise, and an older map picks the packs up when it is opened.
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('nyc-packs');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

const PACKS = ['nyc-brownstone', 'nyc-outer-boroughs', 'nyc-manhattan-towers'];
const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
// one street per zone, 13 to a pack: streets run east-west 140 m apart, packs 600 m apart
await W(({ PACKS, ZONES }) => {
  const w = MB.doc.newWorld('nyc');
  w.meta.baseBiome = 'nyc-brownstone';
  MB.doc.load(w);
  const R = MB.roads, streets = [];
  MB.doc.transact('map', () => {
    PACKS.forEach((p, pi) => ZONES.forEach((z, zi) => {
      const x0 = -900 + pi * 600, y = 900 - zi * 140;
      R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + 420, y }, null, 'residential-street');
      streets.push({ pack: p, use: z[0], density: z[1], x: x0 + 210, y });
    }));
    // an Outer Boroughs shopping avenue with the El over it
    R.addRoad({ kind: 'free', x: -300, y: -960 }, { kind: 'free', x: 120, y: -960 }, null, 'avenue');
    streets.push({ pack: 'nyc-outer-boroughs', use: 'commercial', density: 'medium', x: -90, y: -960, el: true });
  });
  MB.doc.transact('el', () => {
    const Lv = MB.levels;
    MB.rail.addPath({ kind: 'free', x: -330, y: -960 }, { kind: 'free', x: 150, y: -960 }, null, { railType: 'subway', grade: 'surface', line: null }, { nodeProps: { level: 8 }, splitProps: Lv.splitProps(MB.rail), passes: Lv.passesFor(MB.rail) });
  });
  const segs = MB.doc.list('roads.segments');
  MB.doc.transact('zones', () => {
    for (const s of streets) {
      const seg = segs.find((g) => { const p = MB.roads.geo(g).poly; return Math.abs(p[0][1] - s.y) < 1 && Math.abs((p[0][0] + p[p.length - 1][0]) / 2 - s.x) < 1; });
      s.seg = seg.id;
      for (const side of [1, -1]) MB.zones.setZone(seg.id, side, s.use, s.density, { biome: s.pack });
    }
  });
  window.__streets = streets;
}, { PACKS, ZONES });
await sleep(2500);

const got = await W(() => {
  const D = MB.doc, B = MB.buildings, out = [];
  for (const s of window.__streets) {
    const zs = new Set(D.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id));
    const bs = D.list('buildings').filter((b) => { const l = D.get('lots', b.lot); return l && zs.has(l.zone); });
    out.push({
      pack: s.pack, zone: s.use + '/' + s.density, n: bs.length,
      types: [...new Set(bs.map((b) => b.buildingType))],
      own: bs.every((b) => (B.type(b.buildingType).fills || []).some((f) => f.biome === s.pack)),
      floors: bs.map((b) => b.resolved && b.resolved.floors).filter(Boolean),
      walls: [...new Set(bs.map((b) => b.resolved && b.resolved.wallMaterial))],
    });
  }
  return out;
});
for (const g of got) console.log(g.pack.padEnd(22), g.zone.padEnd(20), String(g.n).padStart(3), g.own ? 'own ' : 'MIXED', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '|', g.walls.join(','));
check('every zone of every NYC pack has buildings', got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.pack + ' ' + g.zone));
check('every building in an NYC zone is one of the pack\'s own types', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.pack + ' ' + g.zone + ': ' + g.types.join(',')));
const rows = await W(() => MB.doc.list('buildings').filter((b) => ['nyc-brownstone-row', 'nyc-italianate-row', 'nyc-neo-grec-row'].includes(b.buildingType) && b.resolved).map((b) => ({ wall: b.resolved.wallMaterial, floors: b.resolved.floors })));
check('brownstone row houses are brownstone or brick, four storeys at most', rows.length > 20 && rows.every((r) => (r.wall === 'brownstone' || r.wall === 'brick') && r.floors <= 4), rows.length);
const prewar = got.find((g) => g.pack === 'nyc-brownstone' && g.zone === 'residential/high');
check('Brownstone residential high has prewar apartment houses on double lots, as well as tenements', prewar.types.includes('nyc-prewar-apartments') && prewar.types.includes('nyc-tenement'), prewar.types);
const deco = got.find((g) => g.pack === 'nyc-manhattan-towers' && g.zone === 'office/high');
check('Manhattan office high has towers of 20 storeys and more', Math.max(...deco.floors) >= 20, deco.floors);
const sides = await W(() => {
  // row houses stand wall to wall: neighbours in a run share a side
  const D = MB.doc, rows = D.list('buildings').filter((b) => MB.buildings.type(b.buildingType).rowHouse && (MB.buildings.type(b.buildingType).fills || []).some((f) => f.biome === 'nyc-brownstone') && b.resolved);
  let touching = 0;
  for (const a of rows) if (rows.some((b) => b !== a && a.resolved.footprint.some((p) => b.resolved.footprint.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3)))) touching++;
  return { rows: rows.length, touching };
});
check('brownstone row houses touch their neighbours', sides.rows > 4 && sides.touching / sides.rows > 0.6, sides);
const feats = await W(() => {
  const by = {}, stray = [];
  for (const b of MB.doc.list('buildings')) {
    if (!b.resolved) continue;
    const f = b.resolved.features || [], e = (by[b.buildingType] = by[b.buildingType] || { n: 0, fe: 0, wt: 0 });
    e.n++;
    if (f.includes('fire-escape')) e.fe++;
    if (f.includes('water-tower')) e.wt++;
    if ((f.includes('fire-escape') || f.includes('water-tower')) && !/^ny[cot]-/.test(b.buildingType)) stray.push(b.buildingType);
    if (f.includes('fire-escape') && b.resolved.floors < 4) stray.push(b.buildingType + ' low');
  }
  return { by, stray };
});
const share = (id, k) => (feats.by[id] ? feats.by[id][k] / feats.by[id].n : 0);
check('most tenements have a fire escape down the front', share('nyc-tenement', 'fe') > 0.7, feats.by['nyc-tenement']);
// pooled: one pack can roll only a handful of these, and 3 of 5 is no signal
const pwTypes = ['nyc-prewar-apartments', 'nyt-prewar-apartments'].map((id) => feats.by[id] || { n: 0, wt: 0 });
const pwN = pwTypes[0].n + pwTypes[1].n, pwWT = pwTypes[0].wt + pwTypes[1].wt;
check('most prewar apartment houses have a water tower', pwN >= 10 && pwWT / pwN > 0.6, pwTypes);
check('row houses and Outer Boroughs houses have neither', ['nyc-brownstone-row', 'nyo-tudor-house', 'nyo-brick-row'].every((id) => !feats.by[id] || (!feats.by[id].fe && !feats.by[id].wt)));
check('no fire escape or water tower outside the New York types, nor a fire escape under four storeys', !feats.stray.length, feats.stray.slice(0, 5));
// phase C: the street wall, high stoops with areaways, courts
const wallC = await W(() => {
  const D = MB.doc, B = MB.buildings, P = MB.poly;
  const bs = D.list('buildings').filter((b) => b.resolved && B.type(b.buildingType).streetWall);
  let full = 0, touching = 0;
  for (const b of bs) {
    // its front as wide as its lot's street side
    const lot = D.get('lots', b.lot), f = B.frontFrame(lot);
    if (!f) continue;
    const e = f.ext(b.resolved.footprint), le = f.ext(lot.polygon);
    if (e.u1 - e.u0 > le.u1 - le.u0 - 0.3) full++;
    if (bs.some((o) => o !== b && b.resolved.footprint.some((p) => o.resolved.footprint.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3)))) touching++;
  }
  const pre = D.list('buildings').filter((b) => b.resolved && /prewar-apartments/.test(b.buildingType));
  const courts = pre.filter((b) => b.resolved.footprint.length >= 8).length;
  const rows = D.list('buildings').filter((b) => b.resolved && b.buildingType === 'nyc-brownstone-row');
  const lifts = [...new Set(rows.map((b) => MB.view3d.foundLift(b)))];
  const stoops = rows.filter((b) => MB.yard.extras(b).porchAreas.some((a) => a.front && a.style === 'stoop')).length;
  return { n: bs.length, full, touching, pre: pre.length, courts, rows: rows.length, lifts, stoops };
});
check('street-wall buildings fill their lots side to side', wallC.n > 100 && wallC.full / wallC.n > 0.9, wallC);
check('street-wall buildings stand wall to wall', wallC.touching / wallC.n > 0.85, wallC);
check('some prewar apartment houses are a U round a court, not all', wallC.courts > 0 && wallC.courts < wallC.pre, wallC);
// phase D: semi-detached pairs, garage-under rows, the El, front fences
const phD = await W(() => {
  const D = MB.doc, B = MB.buildings, Y = MB.yard, F = MB.furniture;
  const touch = (a, b) => a.resolved.footprint.some((p) => b.resolved.footprint.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3));
  const semis = D.list('buildings').filter((b) => b.resolved && b.buildingType === 'nyo-semi-detached');
  const paired = semis.filter((b) => B.pairSide(D.get('lots', b.lot)) !== 0);
  const semiTouch = paired.filter((b) => semis.some((o) => o !== b && touch(b, o))).length;
  const semiDoors = paired.filter((b) => { const s = Y.door(b, Y.ccw(b.resolved.footprint)); return s && s.pair; }).length;
  const semiDrives = paired.filter((b) => { const d = F.dress(b); return d && d.drive; }).length;
  const gr = D.list('buildings').filter((b) => b.resolved && b.buildingType === 'nyo-garage-row');
  const withGarage = gr.filter((b) => Y.garageUnder(b, Y.ccw(b.resolved.footprint))).length;
  const aprons = gr.filter((b) => { const d = F.dress(b); return d && d.drive && d.drive.under; }).length;
  // a pair's garages side by side: the two aprons meet
  let met = 0;
  for (const b of gr) {
    const d = F.dress(b), lot = D.get('lots', b.lot);
    if (!d || !d.drive || !d.drive.under) continue;
    const mid = d.world((d.drive.u0 + d.drive.u1) / 2, 0.5);
    for (const o of gr) {
      if (o === b) continue;
      const e = F.dress(o);
      if (!e || !e.drive || !e.drive.under) continue;
      const om = e.world((e.drive.u0 + e.drive.u1) / 2, 0.5);
      if (Math.hypot(mid[0] - om[0], mid[1] - om[1]) < 3.4) { met++; break; }
    }
  }
  const el = D.list('rail.segments').filter((s) => s.railType === 'subway');
  const g = el.length ? MB.rail.geo(el[0]) : null;
  const elStyle = g ? MB.levels.autoStyle(el[0], { s0: 0, s1: g.len, mid: [g.poly[0][0] + 200, g.poly[0][1]] }, MB.rail) : null;
  const elSt = window.__streets.find((s) => s.el), zs = new Set(D.list('zones').filter((z) => z.segment === elSt.seg).map((z) => z.id));
  const shops = D.list('buildings').filter((b) => { const l = D.get('lots', b.lot); return l && zs.has(l.zone); }).length;
  const fences = D.list('buildings').filter((b) => b.resolved && /^nyo-/.test(b.buildingType)).map((b) => (MB.garden.of(b) || {}).fenceStyles || []).flat();
  return { semis: semis.length, paired: paired.length, semiTouch, semiDoors, semiDrives, rows: gr.length, withGarage, aprons, met, el: el.length, elStyle, shops, fences: [...new Set(fences)] };
});
check('semi-detached houses stand in pairs against each other, doors at the outer ends, drives down the outer sides', phD.paired > 10 && phD.semiTouch / phD.paired > 0.8 && phD.semiDoors === phD.paired && phD.semiDrives / phD.paired > 0.8, phD);
check('garage-under rows have their garage and an apron, and a pair\'s aprons meet', phD.rows > 10 && phD.withGarage / phD.rows > 0.8 && phD.aprons / phD.rows > 0.8 && phD.met / phD.aprons > 0.8, phD);
check('the El over the avenue is a steel girder viaduct however long, and the shops still line the avenue', phD.el > 0 && phD.elStyle === 'girder' && phD.shops > 20, phD);
check('Outer Boroughs front yards have chain-link and wrought iron fences', phD.fences.includes('chain-link') && phD.fences.includes('wrought-iron'), phD.fences);
check('brownstone row houses stand on a 1.5 m high stoop',wallC.lifts.length === 1 && wallC.lifts[0] === 1.5 && wallC.stoops / wallC.rows > 0.9, wallC);

// phase E: Art Deco towers wear their crowns, and the cast-iron types their fronts
const phE = await W(() => {
  const D = MB.doc, B = MB.buildings, o = { deco: 0, crowned: 0, setback: 0, castIron: 0, castTypes: 0, strayCrown: 0 };
  for (const b of D.list('buildings')) {
    const r = b.resolved, t = B.type(b.buildingType);
    if (!r) continue;
    const crown = (r.features || []).includes('deco-crown');
    if (b.buildingType === 'nyt-deco-tower') { o.deco++; if (crown) o.crowned++; }
    else if (crown) o.strayCrown++;
    if (b.buildingType === 'nyt-setback-tower') o.setback++;
    if (/cast-iron/.test(b.buildingType)) { o.castTypes++; if (t.castIron) o.castIron++; }
  }
  return o;
});
check('Art Deco towers wear a stepped crown, and nothing else does', phE.deco > 0 && phE.crowned / phE.deco > 0.6 && !phE.strayCrown, phE);
check('the cast-iron lofts and stores have cast-iron fronts', phE.castTypes > 0 && phE.castIron === phE.castTypes, phE);

// pictures: each pack's housing streets, and the towers
await W(() => { MB.view3d.setMode('full'); });
for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
for (const [name, x, y, d, yaw, pitch, lift] of [['brownstone', -700, 620, 120, 160, -28], ['brownstone-high', -700, 480, 200, 160, -24], ['outer', -100, 620, 120, 160, -28], ['towers', 500, -360, 520, 160, -14], ['brownstone-shops', -700, 200, 140, 160, -24], ['water-towers', -760, 480, 90, 200, -30], ['el', -170, -946, 30, 80, 10, 2], ['semis', -90, 765, 45, 170, -28], ...(await W(() => {
  // close up on the fronts of tenements with fire escapes, seen from across the street at a slant
  // (yaw 0 looks north)
  const D = MB.doc, out = [];
  for (const b of D.list('buildings')) {
    const r = b.resolved;
    if (out.length >= 2 || !r || !['nyc-tenement', 'nyt-walkup'].includes(b.buildingType) || !(r.features || []).includes('fire-escape') || !r.frontDir) continue;
    if (out.length && out[0][0] === b.buildingType) continue;
    const c = MB.poly.centroid(r.footprint), fd = r.frontDir, yaw = (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI + 25;
    const fp = r.footprint, dep = Math.max(...fp.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
    out.push([b.buildingType, c[0] + fd[0] * dep, c[1] + fd[1] * dep, 13, yaw, -4, 9]);
  }
  // and a brownstone's stoop and areaway, and a prewar court from above
  const row = D.list('buildings').find((b) => b.buildingType === 'nyc-brownstone-row' && b.resolved && b.resolved.frontDir);
  if (row) {
    const r = row.resolved, c = MB.poly.centroid(r.footprint), fd = r.frontDir, dep = Math.max(...r.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
    out.push(['row', c[0] + fd[0] * (dep + 1.5), c[1] + fd[1] * (dep + 1.5), 9, (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI + 30, -12, 1.5]);
  }
  const gr = D.list('buildings').find((b) => b.buildingType === 'nyo-garage-row' && b.resolved && b.resolved.frontDir && MB.yard.garageUnder(b, MB.yard.ccw(b.resolved.footprint)));
  if (gr) {
    const r = gr.resolved, c = MB.poly.centroid(r.footprint), fd = r.frontDir, dep = Math.max(...r.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
    out.push(['garage', c[0] + fd[0] * (dep + 3), c[1] + fd[1] * (dep + 3), 14, (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI + 20, -10, 1]);
  }
  const court = D.list('buildings').find((b) => /prewar-apartments/.test(b.buildingType) && b.resolved && b.resolved.footprint.length >= 8);
  if (court) {
    const r = court.resolved, c = MB.poly.centroid(r.footprint), fd = r.frontDir;
    out.push(['court', c[0], c[1], 90, (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI, -45, 0]);
  }
  // phase E: a crowned Deco tower seen whole, a setback tower, and a cast-iron front up close
  for (const [id, name] of [['nyt-deco-tower', 'deco'], ['nyt-setback-tower', 'setback']]) {
    const tw = D.list('buildings').filter((b) => b.buildingType === id && b.resolved && b.resolved.frontDir && (id !== 'nyt-deco-tower' || b.resolved.features.includes('deco-crown'))).sort((a, b) => b.resolved.height - a.resolved.height)[0];
    if (!tw) continue;
    const r = tw.resolved, c = MB.poly.centroid(r.footprint), fd = r.frontDir;
    out.push([name, c[0], c[1], name === 'deco' ? r.height * 1.7 + 30 : r.height * 2.6 + 60, (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI + 35, name === 'deco' ? -12 : -24, r.height * (name === 'deco' ? 0.55 : 0.4)]);
  }
  const ci = D.list('buildings').find((b) => /cast-iron/.test(b.buildingType) && b.resolved && b.resolved.frontDir && b.resolved.footprint.length === 4);
  if (ci) {
    const r = ci.resolved, c = MB.poly.centroid(r.footprint), fd = r.frontDir, dep = Math.max(...r.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
    out.push(['cast-iron', c[0] + fd[0] * dep, c[1] + fd[1] * dep, 22, (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI + 25, -2, 10]);
  }
  const named = ['deco', 'setback', 'cast-iron'];
  return out.map((o, i) => [named.includes(o[0]) ? o[0] : o[0] === 'row' ? 'areaway' : o[0] === 'court' ? 'court' : o[0] === 'garage' ? 'garage-rows' : 'fire-escapes' + (i ? '-b' : '')].concat(o.slice(1)));
}))]) {
  await W(([x, y, d, yaw, pitch, lift]) => {
    MB.view3d.lookAt(x, y, d, yaw, pitch);
    if (lift) MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + lift })); // pivot up the wall
  }, [x, y, d, yaw, pitch, lift]);
  for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  await sleep(400);
  await shot('nyc-' + name + '.png');
}

// nothing drawn passes through anything else (lib-clash.mjs)
const clash = await clashAudit(page);
console.log('clash', JSON.stringify(clashBad(clash)));
check('nothing drawn passes through anything else (tree crowns, garden props, steps, fences)', clash.houses > 10 && clashOk(clash), clashBad(clash));

// an older map opened now picks the packs up
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 34;
  w.styleLibrary.biomes = w.styleLibrary.biomes.filter((b) => !b.id.startsWith('nyc-'));
  w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((t) => !/^ny[cot]-/.test(t.id));
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
  return { biomes: m.styleLibrary.biomes.filter((b) => b.id.startsWith('nyc-')).length, types: m.styleLibrary.buildingTypes.filter((t) => /^ny[cot]-/.test(t.id)).length, version: m.version };
});
check('a map from before the NYC packs gets all three and their types', mig.biomes === 3 && mig.types > 30, mig);
// a map saved with the packs but before fire escapes takes the odds, unless a type set its own
const mig2 = await W(() => {
  const w = MB.doc.newWorld('old35');
  w.version = 35;
  for (const t of w.styleLibrary.buildingTypes) if (t.odds) { delete t.odds.fireEscape; delete t.odds.waterTower; }
  w.styleLibrary.buildingTypes.find((t) => t.id === 'nyt-walkup').odds.fireEscape = 0.1; // set by hand
  w.buildings = [{ id: 'b1', buildingType: 'nyc-tenement', lot: 'x', seed: 1 }];
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), T = (id) => m.styleLibrary.buildingTypes.find((t) => t.id === id).odds;
  return { tenement: T('nyc-tenement'), walkup: T('nyt-walkup').fireEscape, row: T('nyc-brownstone-row'), relook: !!m.pendingRelook, version: m.version };
});
// a map saved before the street wall takes the new fields, unless a type set its own
const mig3 = await W(() => {
  const w = MB.doc.newWorld('old36');
  w.version = 36;
  for (const t of w.styleLibrary.buildingTypes) for (const k of ['streetWall', 'foundation', 'areaway', 'court']) delete t[k];
  w.styleLibrary.buildingTypes.find((t) => t.id === 'nyc-italianate-row').foundation = 0.6; // set by hand
  w.buildings = [{ id: 'b1', buildingType: 'nyc-brownstone-row', lot: 'x', seed: 1 }];
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), T = (id) => m.styleLibrary.buildingTypes.find((t) => t.id === id);
  const row = T('nyc-brownstone-row'), it = T('nyc-italianate-row'), pre = T('nyc-prewar-apartments'), house = T('nyo-tudor-house');
  return { row: [row.streetWall, row.foundation, row.areaway], italianate: it.foundation, court: pre.court, house: house.streetWall == null, relook: !!m.pendingRelook, version: m.version };
});
// a map saved before Manhattan's crowns and cast iron takes the new fields, unless set by hand
const mig4 = await W(() => {
  const w = MB.doc.newWorld('old38');
  w.version = 38;
  for (const t of w.styleLibrary.buildingTypes) { delete t.tiers; delete t.castIron; if (t.odds) delete t.odds.decoCrown; }
  w.styleLibrary.buildingTypes.find((t) => t.id === 'nyt-setback-tower').tiers = [[0.5, 2]]; // set by hand
  w.buildings = [{ id: 'b1', buildingType: 'nyt-deco-tower', lot: 'x', seed: 1 }];
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), T = (id) => m.styleLibrary.buildingTypes.find((t) => t.id === id);
  return { deco: [T('nyt-deco-tower').tiers.length, T('nyt-deco-tower').odds.decoCrown], setback: T('nyt-setback-tower').tiers.length, cast: !!T('nyt-cast-iron-loft').castIron, office: T('office-tower').tiers == null, relook: !!m.pendingRelook, version: m.version };
});
check('a map from before the Deco crowns gets tiers, crowns and cast-iron fronts and looks again', mig4.deco.join() === '4,0.9' && mig4.setback === 1 && mig4.cast && mig4.office && mig4.relook && mig4.version >= 39, mig4);
check('a map from before the street wall gets the new fields and looks again', mig3.row.join() === 'true,1.5,true' && mig3.italianate === 0.6 && mig3.court === 0.6 && mig3.house && mig3.relook && mig3.version >= 37, mig3);
check('a map from before fire escapes gets their odds and looks again', mig2.tenement.fireEscape === 0.9 && mig2.tenement.waterTower === 0.35 && mig2.walkup === 0.1 && mig2.row.fireEscape == null && mig2.relook && mig2.version >= 37, mig2);
await t.done();
