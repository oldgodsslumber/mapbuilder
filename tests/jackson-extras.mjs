// The Jackson Hole extras (JACKSON_HOLE_PLAN.md): aerial lines (a gondola and an aerial tram up a
// slope: towers, a cable that keeps clear of the ground, terminals, no graded ground, no road
// crossings, lots keep clear of the towers only) and the Town Square antler arch (a landmark
// design every map has; older maps pick it up when opened).
import { boot } from './harness.mjs';
const t = await boot('jackson-extras');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(400); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  const w = MB.doc.newWorld('jackson extras');
  w.meta.baseBiome = 'jh-village';
  MB.doc.load(w);
  const Tn = MB.terrain;
  Tn.ensure();
  // a slope climbing east: flat to x = 0, then up 160 m by x = 700, with a hump on the way
  Tn.ramp(0, 0, 700, 0, 420, 0, 160);
  Tn.ramp(250, 0, 330, 0, 90, 75, 95);
  // a village street at the foot, zoned, with the gondola crossing over it and its lots
  MB.doc.transact('map', () => {
    MB.roads.addRoad({ kind: 'free', x: -400, y: 0 }, { kind: 'free', x: -400, y: 300 }, null, 'residential-street');
    const Rail = MB.rail, Lv = MB.levels;
    const o = { splitProps: Lv.splitProps(Rail), passes: Lv.passesFor(Rail) };
    Rail.addPath({ kind: 'free', x: -500, y: 120 }, { kind: 'free', x: 650, y: 120 }, null, { railType: 'gondola', grade: 'aerial', line: null }, o);
    Rail.addPath({ kind: 'free', x: -480, y: -150 }, { kind: 'free', x: 680, y: -150 }, null, { railType: 'aerial-tram', grade: 'aerial', line: null }, o);
  });
  const seg = MB.doc.list('roads.segments')[0];
  MB.doc.transact('zones', () => { for (const side of [1, -1]) MB.zones.setZone(seg.id, side, 'residential', 'low', { biome: 'jh-village' }); });
  // a station halfway up the gondola
  const g = MB.doc.list('rail.segments').find((s) => s.railType === 'gondola');
  MB.doc.transact('station', () => MB.doc.add('rail.stations', { id: 'st-mid', segment: g.id, at: 0.55, name: 'Mid' }));
});
await sleep(2500);

const aer = await W(() => {
  const D = MB.doc, Rail = MB.rail, Tn = MB.terrain, out = {};
  for (const s of D.list('rail.segments')) {
    const sup = Rail.aerialSupports(s), g = Rail.geo(s), t = Rail.type(s.railType);
    // the cable's lowest clearance over the ground along each span, away from the terminals
    let clear = 1e9;
    for (let i = 0; i < sup.length - 1; i++) {
      const a = sup[i], b = sup[i + 1];
      for (let k = 1; k < 10; k++) {
        const f = k / 10;
        if ((a.kind === 'terminal' && f < 0.2) || (b.kind === 'terminal' && f > 0.8)) continue;
        const p = MB.geom.polyAt(g.poly, g.cum, a.s + (b.s - a.s) * f);
        clear = Math.min(clear, a.z + (b.z - a.z) * f - Tn.heightAt(p.x, p.y));
      }
    }
    const spans = sup.slice(1).map((p, i) => p.s - sup[i].s);
    out[s.railType] = {
      supports: sup.length, towers: sup.filter((p) => p.kind === 'tower').length, terminals: sup.filter((p) => p.kind === 'terminal').length,
      maxSpan: Math.round(Math.max(...spans)), span: t.span, clear: Math.round(clear * 10) / 10,
      climb: Math.round(sup[sup.length - 1].ground - sup[0].ground),
      leveled: MB.levels.leveled(s, Rail), pieces: Rail.pieces(s).map((p) => p.grade),
    };
  }
  out.crossings = Rail.crossings().length;
  // the ground under the gondola is the painted ground (not pressed flat into a corridor)
  let flat = 0;
  for (let x = 100; x <= 600; x += 50) flat = Math.max(flat, Math.abs(Tn.groundAt(x, 120) - Tn.heightAt(x, 120)));
  out.graded = Math.round(flat * 100) / 100;
  // lots: none sits on a tower or terminal; some do sit under the cable
  const sup = Rail.aerialSupports(D.list('rail.segments').find((s) => s.railType === 'gondola'));
  const lots = D.list('lots'), inside = (pt, poly) => MB.geom.pointInPoly(poly, pt[0], pt[1]);
  out.lots = lots.length;
  out.onTower = lots.filter((l) => sup.some((p) => inside([p.x, p.y], l.polygon))).length;
  out.underCable = lots.filter((l) => { const ys = l.polygon.map((q) => q[1]); return Math.min(...ys) < 118 && Math.max(...ys) > 122; }).length;
  return out;
});
console.log(JSON.stringify(aer, null, 1));
const G = aer.gondola, Tr = aer['aerial-tram'];
check('aerial lines are built as aerial, not leveled track', G && Tr && G.pieces.every((p) => p === 'aerial') && !G.leveled && !Tr.leveled, aer);
check('the gondola has towers no more than a span apart, terminals at both ends and its station', G.towers >= 6 && G.maxSpan <= G.span + 1 && G.terminals === 3, G);
check('the tram has a few tall towers and a terminal at each end', Tr.towers >= 2 && Tr.towers <= 4 && Tr.terminals === 2 && Tr.maxSpan <= Tr.span + 1, Tr);
check('both climb the slope, the cable keeping 7 m or more over the ground', G.climb > 100 && Tr.climb > 100 && G.clear >= 7 && Tr.clear >= 7, aer);
check('aerial lines cross no roads and leave the ground ungraded', aer.crossings === 0 && aer.graded < 0.05, aer);
check('lots keep clear of the towers but not of the cable', aer.lots > 4 && aer.onTower === 0 && aer.underCable > 0, aer);

// the antler arch: a landmark design every new map has, built as an antler arch
const arch = await W(() => {
  const d = MB.doc.list('designs').find((x) => x.id === 'd-jackson-antler-arch');
  const old = MB.doc.newWorld('old');
  old.version = 42;
  old.designs = old.designs.filter((x) => x.id !== 'd-jackson-antler-arch');
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(old)));
  return {
    design: !!d, structure: d && d.structure, height: d && d.archHeight,
    structures: MB.buildings.STRUCTURES.map((s) => s[0]),
    migrated: m.designs.some((x) => x.id === 'd-jackson-antler-arch'), version: m.version,
  };
});
check('every new map has the Town Square antler arch design', arch.design && arch.structure === 'antler-arch' && arch.structures.includes('antler-arch'), arch);
check('an older map picks the arch up when opened', arch.migrated && arch.version >= 43, arch);

// open-world scale: the traced high school shrinks to 60% in older maps, unless it was edited by hand
const hs = await W(() => {
  const fresh = MB.defaults.landmarkDesigns().find((x) => x.id === 'd-marblehead-high-school');
  const big = (pts) => pts.map(([x, y]) => [x / 0.6, y / 0.6]);
  const traced = () => {
    const d = JSON.parse(JSON.stringify(fresh));
    d.footprint = big(d.footprint);
    d.footprint[0] = [-9.99, -27.54];
    d.setback = 20;
    d.sections[0].footprint = big(d.sections[0].footprint);
    d.sections[0].footprint[0] = [-10.92, -67.62];
    return d;
  };
  const span = (pts) => Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0]));
  const run = (d) => {
    const old = MB.doc.newWorld('old');
    old.version = 43;
    old.designs = [d];
    return MB.doc.migrate(old).designs[0];
  };
  const a = run(traced()), edited = traced();
  edited.footprint[0] = [-9, -27];
  const b = run(edited);
  return { fresh: Math.round(span(fresh.footprint)), migrated: Math.round(span(a.footprint)), gym: Math.round(span(a.sections[0].footprint)), setback: a.setback, kept: Math.round(span(b.footprint)) };
});
check('the high school is drawn at 60% (about 117 m across), older maps shrink it, an edited one is kept', hs.fresh === 117 && hs.migrated === 117 && hs.gym === 22 && hs.setback === 12 && hs.kept === 195, hs);

// a Town Square: a park with an arch placed at each corner (each faces out from the park's middle,
// across the corner), and a walkway with an arch dropped beside it (it straddles the walk)
const placed = await W(() => {
  const D = MB.doc, d = D.list('designs').find((x) => x.id === 'd-jackson-antler-arch');
  const B = MB.buildings, ids = [];
  D.transact('square', () => {
    D.add('greenery', { id: 'g-square', kind: 'park', polygon: [[-580, 190], [-500, 190], [-500, 270], [-580, 270]] });
    D.add('footpaths', { id: 'fp-walk', pathType: 'walkway', points: [[-620, 300], [-620, 380]] });
  });
  // each on open ground brings its own lot, as the Place building tool does
  D.transact('arches', () => {
    for (const [x, y] of [[-575, 265], [-505, 265], [-505, 195], [-575, 195], [-615, 340]]) {
      const lot = Object.assign({ id: D.uid('lot', 'lots') }, B.freeLot(d, x, y));
      D.add('lots', lot);
      B.create(lot, 'landmark', true, d.id);
      const b = B.onLot(lot.id);
      if (b) ids.push(b.id);
    }
  });
  const bs = ids.map((id) => D.get('buildings', id)).filter(Boolean);
  const r2 = (v) => Math.round(v * 100) / 100;
  return {
    n: bs.length, structure: bs.map((b) => b.resolved && b.resolved.structure), h: bs.map((b) => b.resolved && b.resolved.height),
    fd: bs.map((b) => b.resolved.frontDir.map(r2)), at: bs.map((b) => MB.poly.centroid(b.resolved.footprint).map(r2)),
  };
});
console.log('arches placed', JSON.stringify(placed));
check('antler arches stand as buildings, built as arches', placed.n === 5 && placed.structure.every((s) => s === 'antler-arch') && placed.h.every((h) => h === 5.5), placed);
const out = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => [a / Math.SQRT2, b / Math.SQRT2]);
check('the arches at the park\'s corners face out across the corners', placed.fd.slice(0, 4).every((f, i) => f[0] * out[i][0] + f[1] * out[i][1] > 0.95), placed.fd);
check('an arch dropped by a walkway straddles it, the walk through its opening', Math.abs(placed.at[4][0] + 620) < 0.6 && Math.abs(placed.fd[4][1]) > 0.98, { at: placed.at[4], fd: placed.fd[4] });

// one base station to each line, at its lower end
const base = await W(() => MB.doc.list('rail.segments').map((s) => {
  const sup = MB.rail.aerialSupports(s), b = sup.filter((p) => p.base);
  return { type: s.railType, n: b.length, low: b.length === 1 && b[0] === sup[0] && sup[0].ground < sup[sup.length - 1].ground, size: b.length ? MB.rail.terminalSize(s, b[0]) : null };
}));
check('each line has one base station, the bigger building at its foot', base.every((b) => b.n === 1 && b.low && b.size.top > 10), base);

await W(() => { MB.view3d.setMode('full'); });
await settle();
for (const [name, x, y, d, yaw, pitch, lift] of [
  ['gondola', -380, 60, 120, 60, -8, 25],
  ['gondola-up', 120, 40, 180, 70, -10, 40],
  ['tram', 100, -320, 300, 20, -12, 60],
  ['tram-close', -65, -150, 55, 25, -4, 22],
  ['arches', -540, 150, 60, 0, -18, 6], ['arch', -540, 140, 70, 0, -30, 4], ['arch-walk', -620, 340, 16, 20, -6, 1],
  ['base-station', -480, -150, 45, 210, -12, 4],
]) {
  await W(([x, y, d, yaw, pitch, lift]) => {
    MB.view3d.lookAt(x, y, d, yaw, pitch);
    if (lift) MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + lift }));
  }, [x, y, d, yaw, pitch, lift]);
  await settle();
  await shot('jackson-' + name + '.png');
}
// Better GFX: the close level draws its own towers, cable, cabins and antlers
const gfx = await W(async () => {
  await MB.closeup.toggle(true);
  return !!MB.closeStructures;
});
check('the close level has its aerial and arch builders', gfx);
const counts = { tower: 0 };
for (const [name, x, y, d, yaw, pitch, lift] of [
  ['gfx-gondola-tower', -395, 120, 22, 25, -4, 9],
  ['gfx-gondola-cabin', -440, 120, 12, 20, -2, 11],
  ['gfx-tram-tower', -93, -150, 30, 25, -6, 22],
  ['gfx-tram-car', -40, -150, 16, 20, -2, 24],
  ['gfx-arch', -620, 340, 9, 20, -6, 1],
  ['gfx-arch-close', -620, 340, 4.5, 35, -10, 0.5],
]) {
  await W(([x, y, d, yaw, pitch, lift]) => {
    MB.view3d.lookAt(x, y, d, yaw, pitch);
    if (lift) MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + lift }));
  }, [x, y, d, yaw, pitch, lift]);
  for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && MB.closeup.ready())) break; }
  await sleep(800);
  const n = await W(() => { const g = MB.view3d.closeHost().scene.getObjectByName('close-structures'); return g ? g.children.length : -1; });
  if (n > 0) counts.tower++;
  await shot('jackson-' + name + '.png');
}
check('Better GFX draws close structures where the camera is near them', counts.tower >= 5, counts);
await t.done();
