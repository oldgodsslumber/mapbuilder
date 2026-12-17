// The Desert Southwest's street character (US_PACK_DETAIL_AUDIT.md, Desert Southwest): desert front
// yards (decomposed granite, a dry wash of river rock, boulders, agaves, barrel cactus, prickly
// pear, yucca, ocotillo, saguaros, lantana in flower) in place of lawn beds and green shrubs, the
// same in the Las Vegas Valley, none in the Midwest. Close shots (gfx-dswd-*).
import { boot } from './harness.mjs';
import { clashAudit, clashOk } from './lib-clash.mjs';
const t = await boot('dsw-detail');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// [pack, the collector's zone, the side streets' zone]
const ZONES = [['desert-southwest', 'residential/estate', 'residential/low'], ['desert-southwest', 'residential/medium', 'residential/low'], ['lv-valley', 'residential/low', 'residential/low'], ['suburban-midwest', 'residential/low', 'residential/low'], ['desert-southwest', 'office/low', 'residential/medium'], ['desert-southwest', 'commercial/medium', 'commercial/low']];
const ORIGIN = (i) => [(i % 2) * 520, -Math.floor(i / 2) * 420];
await W(([ZONES, OR]) => {
  const w = MB.doc.newWorld('dsw-detail');
  w.meta.baseBiome = 'desert-southwest';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    ZONES.forEach((z, i) => {
      const [x0, y0] = OR[i];
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 }, { kind: 'free', x: x0 + 260, y: y0 }, null, 'collector-road');
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 - 130 }, { kind: 'free', x: x0 + 260, y: y0 - 130 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0, y: y0 + 80 }, { kind: 'free', x: x0, y: y0 - 230 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0 + 150, y: y0 + 80 }, { kind: 'free', x: x0 + 150, y: y0 - 230 }, null, 'residential-street');
    });
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
      let best = 0, bd = 1e9;
      ZONES.forEach((z, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(m[0] - (x0 + 75), m[1] - (y0 - 75)); if (d < bd) { bd = d; best = i; } });
      const [pack, avenue, side] = ZONES[best], [use, dens] = (s.roadType === 'collector-road' ? avenue : side).split('/');
      for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, use, dens, { biome: pack });
    }
  });
}, [ZONES, ZONES.map((z, i) => ORIGIN(i))]);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
// (the records gathered zone by zone, each while it is near the camera: a far chunk is rebuilt at
// low detail, which records nothing)
await W(() => { window.__recs = new Map(); });
for (let i = 0; i < ZONES.length; i++) {
  const [x0, y0] = ORIGIN(i);
  await W(([x, y]) => MB.view3d.lookAt(x, y, 300, 0, -60), [x0 + 75, y0 - 75]);
  await settle();
  await W(() => { for (const o of MB.view3d.closeHost().cityNear(300, -200, 4000)) window.__recs.set(o.k + '|' + o.x.toFixed(2) + ',' + o.y.toFixed(2), o); });
}

const got = await W(([ZONES, OR]) => {
  const D = MB.doc;
  const zoneOf = (x, y) => { let best = 0, bd = 1e9; ZONES.forEach((z, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(x - (x0 + 75), y - (y0 - 75)); if (d < bd) { bd = d; best = i; } }); return best; };
  const kinds = ZONES.map(() => ({})), picks = {};
  let homes = ZONES.map(() => 0);
  for (const b of D.list('buildings')) {
    const g = MB.garden.applies(b) ? MB.garden.of(b) : null;
    if (!g) continue;
    const z = zoneOf(b.resolved.footprint[0][0], b.resolved.footprint[0][1]);
    homes[z]++;
    for (const fs of g.fenceStyles) kinds[z]['fence:' + fs] = (kinds[z]['fence:' + fs] || 0) + 1;
    for (const p of g.props) {
      const k = p.t === 'patio' ? 'patio:' + p.mat : p.t;
      kinds[z][k] = (kinds[z][k] || 0) + 1;
      if (z < 2 && p.u != null && !picks[p.t]) { const q = g.world(p.u, p.v), o = g.world(p.u, p.v - 1); picks[p.t] = { x: q[0], y: q[1], n: [o[0] - q[0], o[1] - q[1]], r: p.r, h: p.h }; }
      if (z < 2 && p.t === 'wash' && !picks.wash) { const m = p.pts[Math.floor(p.pts.length / 2)], q = g.world(m[0], m[1]), o = g.world(m[0], m[1] - 1); picks.wash = { x: q[0], y: q[1], n: [o[0] - q[0], o[1] - q[1]] }; }
    }
  }
  // the adobe: vigas and canales on the Pueblo Revival houses and casitas, canales on the Sonoran
  // rows, the Territorial office's coping and pediments
  const recs = [...window.__recs.values()].filter((o) => o.k === 'adobe'), at = (o) => D.list('buildings').find((b) => MB.geom.pointInPoly(b.resolved.footprint, o.x - o.n[0] * 0.5, o.y - o.n[1] * 0.5));
  const adobe = {};
  let pueblo = null, terr = null;
  for (const o of recs) {
    const b = at(o), id = b ? b.buildingType : '?';
    const a = adobe[id] || (adobe[id] = { n: 0, vigas: 0, canales: 0 });
    a.n++; a.vigas += o.vigas; a.canales += o.canales;
    if (/pueblo-revival|casita/.test(id) && o.front >= 5 && (!pueblo || o.front > pueblo.front)) pueblo = o;
    if (o.terr && !terr) terr = o;
  }
  const n = (id) => D.list('buildings').filter((b) => b.buildingType === id).length;
  const counts = Object.fromEntries(['dsw-pueblo-revival', 'dsw-casita-duplex', 'dsw-sonoran-row', 'dsw-adobe-office'].map((id) => [id, n(id)]));
  // a kiva chimney: a Pueblo Revival house with the chimney feature; a stucco chimney on a tile ranch
  const kiva = D.list('buildings').find((b) => b.buildingType === 'dsw-pueblo-revival' && b.resolved.features.includes('chimney'));
  const ranch = D.list('buildings').find((b) => b.buildingType === 'dsw-tile-ranch' && b.resolved.features.includes('chimney') && b.resolved.ridge);
  const fr = (b) => { if (!b) return null; const fp = b.resolved.footprint, c = MB.poly.centroid(fp), fd = b.resolved.frontDir || [0, -1]; return { x: c[0], y: c[1], n: [fd[0], fd[1]], h: b.resolved.height }; };
  // swamp coolers on the older ranches' roofs
  const coolers = [...window.__recs.values()].filter((o) => o.k === 'cooler'), cz = {};
  for (const o of coolers) { const b = at({ x: o.x, y: o.y, n: [0, 0] }), id = b ? b.buildingType : '?'; cz[id] = (cz[id] || 0) + 1; }
  const blockN = n('dsw-block-ranch'), coolerPick = coolers.find((o) => { const b = at({ x: o.x, y: o.y, n: [0, 0] }); return b && b.buildingType === 'dsw-block-ranch' && b.resolved.ridge && !MB.buildings.flatRoof(b.resolved.roof); }) || coolers[0] || null;
  // shade canopies over the parking rows
  let shades = 0, pads = 0, shadePick = null;
  for (const b of D.list('buildings')) {
    const y = MB.furniture.pad(b);
    if (!y) continue;
    pads++;
    for (const o of y.props) if (o.t === 'shade') { shades++; if (!shadePick || o.len > shadePick.len) { const q = y.world(o.u, o.v), e = y.world(o.u + 1, o.v); shadePick = { x: q[0], y: q[1], n: [e[0] - q[0], e[1] - q[1]], len: o.len }; } }
  }
  return { shades, pads, shadePick, kinds, homes, picks, adobe, counts, pueblo, terr, kiva: fr(kiva), ranch: fr(ranch), cz, blockN, coolerPick, coolerGround: coolerPick ? MB.view3d.closeHost().meshGroundAt(coolerPick.x, coolerPick.y) : 0 };
}, [ZONES, ZONES.map((z, i) => ORIGIN(i))]);
for (let i = 0; i < ZONES.length; i++) console.log(ZONES[i][0], ZONES[i][2], 'homes', got.homes[i], JSON.stringify(got.kinds[i]));
const desertKinds = ['agave', 'barrel', 'prickly', 'yucca', 'ocotillo', 'saguaro', 'wash'];
const sum = (z, ks) => ks.reduce((a, k) => a + (got.kinds[z][k] || 0), 0);
const dsw = [0, 1].map((z) => sum(z, desertKinds));
check('desert yards in the Desert Southwest: agaves, cactus, yuccas, ocotillos, saguaros, washes', dsw.every((n) => n >= 20) && desertKinds.every((k) => (got.kinds[0][k] || 0) + (got.kinds[1][k] || 0) >= 1), { dsw, kinds: got.kinds.slice(0, 2) });
check('decomposed granite fronts, no lawn beds and green shrubs', [0, 1].every((z) => (got.kinds[z]['patio:dg'] || 0) + (got.kinds[z]['patio:dg-rose'] || 0) >= got.homes[z] * 0.5 && !(got.kinds[z].bed) && !(got.kinds[z].bush)), got.kinds.slice(0, 2));
check('no hedges or pickets round the desert yards', [0, 1, 2].every((z) => !Object.keys(got.kinds[z]).some((k) => /^fence:(hedge|picket)/.test(k))), [0, 1, 2].map((z) => Object.keys(got.kinds[z]).filter((k) => k.startsWith('fence:'))));
check('the Las Vegas Valley gets desert yards too', sum(2, desertKinds) >= 10, got.kinds[2]);
check('the Midwest keeps its lawns: no desert plants', sum(3, desertKinds) === 0 && (got.kinds[3].bush || 0) > 0, got.kinds[3]);
console.log('adobe', JSON.stringify(got.adobe), 'types', JSON.stringify(got.counts));
const ad = (id) => got.adobe[id] || { n: 0, vigas: 0, canales: 0 };
check('Pueblo Revival houses and casitas: vigas and canales', got.counts['dsw-pueblo-revival'] >= 2 && ad('dsw-pueblo-revival').n >= got.counts['dsw-pueblo-revival'] * 0.8 && ad('dsw-pueblo-revival').vigas >= ad('dsw-pueblo-revival').n * 6 && ad('dsw-pueblo-revival').canales >= ad('dsw-pueblo-revival').n, got.adobe);
check('Sonoran rows: canales, no vigas', ad('dsw-sonoran-row').n === 0 || (ad('dsw-sonoran-row').vigas === 0 && ad('dsw-sonoran-row').canales >= 1), ad('dsw-sonoran-row'));
check('the Territorial offices are recorded', got.counts['dsw-adobe-office'] === 0 || ad('dsw-adobe-office').n >= 1, { n: got.counts['dsw-adobe-office'], a: ad('dsw-adobe-office') });
console.log('coolers', JSON.stringify(got.cz), 'block ranches', got.blockN);
// (90% of block ranches get one, but coolers are recorded only on tiles built at full detail and blockN
// counts every block ranch in the map, so the floor is well under 90%)
check('swamp coolers on the older ranches, none in the Midwest or on the new tracts', got.blockN >= 2 && (got.cz['dsw-block-ranch'] || 0) >= got.blockN * 0.4 && !Object.keys(got.cz).some((id) => /^smw-|two-storey|desert-contemporary/.test(id)), got.cz);
console.log('pads', got.pads, 'shade canopies', got.shades);
check('shade canopies over the desert lots\' parking rows', got.shades >= 3, { pads: got.pads, shades: got.shades });
const a = await clashAudit(page);
console.log('fenceInHouse', JSON.stringify(a.fenceInHouse));
check('nothing drawn passes through anything else (lib-clash.mjs)', clashOk(a), a);

// close up
await W(() => MB.closeup.toggle(true));
const view = async (o, n, dist, h, pitch, name, turn = 20) => {
  const yaw = (Math.atan2(-n[0], -n[1]) * 180) / Math.PI + turn; // (yaw 0 looks north; pitch up is positive)
  await W(([o, dist, h, pitch, yaw]) => { MB.view3d.lookAt(o.x, o.y, dist, yaw, pitch); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + h })); }, [o, dist, h, pitch, yaw]);
  await settle();
  await shot('gfx-dswd-' + name + '.png');
};
const P = got.picks;
if (P.saguaro) await view(P.saguaro, P.saguaro.n, 9, 2.2, 8, 'saguaro');
if (P.agave) await view(P.agave, P.agave.n, 2.6, 1.3, -18, 'agave');
if (P.barrel) await view(P.barrel, P.barrel.n, 2.0, 1.0, -20, 'barrel');
if (P.prickly) await view(P.prickly, P.prickly.n, 2.6, 1.2, -12, 'prickly');
if (P.ocotillo) await view(P.ocotillo, P.ocotillo.n, 5, 1.7, 6, 'ocotillo');
if (P.yucca) await view(P.yucca, P.yucca.n, 2.8, 1.4, -10, 'yucca');
if (P.wash) await view(P.wash, P.wash.n, 3.2, 1.5, -22, 'wash');
if (P.azalea) await view(P.azalea, P.azalea.n, 2.2, 1.2, -22, 'lantana');
if (got.pueblo) await view(got.pueblo, got.pueblo.n, 9, 2.0, 10, 'pueblo', 15);
if (got.terr) await view(got.terr, got.terr.n, 10, 2.0, 12, 'territorial', 15);
if (got.kiva) await view(got.kiva, got.kiva.n, 16, 7, -14, 'kiva', 25);
if (got.ranch) await view(got.ranch, got.ranch.n, 16, 7, -12, 'stucco-chimney', 30);
if (got.coolerPick) { const o = got.coolerPick; await view(o, [-o.n[0], -o.n[1]], 8, o.z - got.coolerGround + 3.5, -24, 'cooler', 25); }
if (got.shadePick) { const o = got.shadePick; await view(o, o.n, 14, 2.0, 6, 'parking-shade', 40); }
// a desert street from the sidewalk
const [x0, y0] = ORIGIN(0);
await W(([x, y]) => { MB.view3d.lookAt(x, y, 30, 75, -8); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + 1.7 })); }, [x0 + 60, y0 - 122]);
await settle();
await shot('gfx-dswd-street.png');
await t.done();
