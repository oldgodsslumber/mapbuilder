// Warehouses and trucking places in the app (js/industry-plan.js): every type on the lots of its own packs has its plan;
// docks and doors stand in the walls of the rooms they open from; nothing stands in anything else; one from before
// (no b.industryPlan) keeps the building it had.   node tests/industry-place.mjs [type,type..]
import { boot } from './harness.mjs';
const only = process.argv[2] ? process.argv[2].split(',') : null, t = await boot('industry-place'); const { page, open, check, done } = t; await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready);
const ids = await page.evaluate(() => Object.keys(MB.wareRules.TYPES).concat(Object.keys(MB.truckRules.TYPES)).filter((id) => MB.industryPlan.takes({ id })));
let few = [];
for (const id of ids) {
  if (only && !only.includes(id)) continue;
  const r = await page.evaluate((id) => {
    const D = MB.doc, B = MB.buildings, IP = MB.industryPlan, w = D.newWorld('w'), T0 = w.styleLibrary.buildingTypes.find((q) => q.id === id), out = { n: 0, bad: {}, ways: new Set(), lots: new Set() }, say = (s) => (out.bad[s] = (out.bad[s] || 0) + 1);
    const fills = T0.fills.filter((f) => f.biome).filter((f, i, l) => l.findIndex((q) => q.biome === f.biome && q.density === f.density) === i).slice(0, 3); if (!fills.length) fills.push(T0.fills[0]);
    for (const f of fills) {
      const w = D.newWorld('w'); if (f.biome) w.meta.baseBiome = f.biome; D.load(w); const gap = T0.roadside ? 900 : 420;
      D.transact('m', () => { for (let i = 0; i < 2; i++) { const L = T0.roadside ? 36 : 400; for (let k = 0; k < (T0.roadside ? 5 : 1); k++) MB.roads.addRoad({ kind: 'free', x: -L + k * 400, y: -i * gap }, { kind: 'free', x: L + k * 400, y: -i * gap }, null, 'residential-street'); } });
      D.transact('z', () => { for (const s of D.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, f.use, f.density, { biome: null }); });
      const T = B.type(id), pick = D.list('buildings').filter((b) => { const l = D.get('lots', b.lot), a = B.frontFrame(l); return !!l.big === !!T.bigLot && l.land !== 'farm' && l.land !== 'coast' && !(T.minLot && a.len < T.minLot[0]); }).slice(0, 12);
      D.transact('k', () => pick.forEach((b) => b.buildingType !== id && D.update('buildings', b.id, B.retype(b, id))));
      for (const b0 of pick) {
        const b = D.get('buildings', b0.id), lot = D.get('lots', b.lot), F = B.frontFrame(lot), p = IP.of(b), rm = MB.lotPlan.roomOf(lot.polygon.map(F.local), F.len); out.n++; if (rm) out.lots.add(Math.round(rm[1] - rm[0]) + 'x' + Math.round(rm[2])); if (!p) { say('no plan'); continue; } out.ways.add(p.way);
        const on = (q, at, e = 0.08) => at[0] > q[0] - e && at[0] < q[2] + e && at[1] > q[1] - e && at[1] < q[3] + e, edge = (q, at) => on(q, at) && (Math.abs(at[0] - q[0]) < 0.08 || Math.abs(at[0] - q[2]) < 0.08 || Math.abs(at[1] - q[1]) < 0.08 || Math.abs(at[1] - q[3]) < 0.08), over = (a, c, e = 0.05) => a[0] < c[2] - e && a[2] > c[0] + e && a[1] < c[3] - e && a[3] > c[1] + e, size = (q) => (q[2] - q[0]) * (q[3] - q[1]);
        const e = F.ext(b.resolved.footprint); if (Math.abs(e.u0 - p.building[0]) + Math.abs(e.u1 - p.building[2]) + Math.abs(e.v0 - p.building[1]) + Math.abs(e.v1 - p.building[3]) > 0.1 && !p.part) say('the building is not where the plan has it');
        if (b.resolved.floors !== p.floors[p.floors.length - 1].to) say('floors not as planned'); if (p.floors[0].from !== 1 || p.floors.some((f2, i) => i && f2.from !== p.floors[i - 1].to + 1)) say('a floor missing');
        for (const a of p.lot) { if (a.rect[0] < rm[0] - 0.1 || a.rect[2] > rm[1] + 0.1 || a.rect[1] < -0.1 || a.rect[3] > rm[2] + 0.1) say(a.kind + ' off the lot'); if (over(a.rect, p.building)) say(a.kind + ' in the building'); }
        if (b.resolved.shutters || /^(double-hung|casement|picture|french|arched|jp-|jalousie|mushiko)/.test(b.resolved.windowStyle || '')) say(`a house's windows or shutters`);
        // the yard: what stands in it is on the lot, out of the building and out of each other; no truck across the sidewalk
        const y = MB.furniture.yard(b), box = (o) => { const up = o.along || o.t === 'plants', a = (up ? o.w : o.len) / 2, c = (up ? o.len : o.w) / 2; return [o.u - a, o.v - c, o.u + a, o.v + c]; }, P = (y && y.props ? y.props : []).map((o) => ({ t: o.t, r: box(o) })), solid = p.shell.filter((q) => q.from === 1).map((q) => q.rect); if (!y || !y.industry) say('no yard');
        for (const [i, o] of P.entries()) { if (o.r[0] < rm[0] - 0.15 || o.r[2] > rm[1] + 0.15 || o.r[1] < -0.15 || o.r[3] > rm[2] + 0.15) say(`a ${o.t} off the lot`); if (solid.some((q) => over(o.r, q, 0.12)) && !p.floors[0].rooms.some((a) => a.trucks && over(o.r, a.rect))) say(`a ${o.t} in the building`); for (const c of P.slice(i + 1)) if (over(o.r, c.r, 0.12)) say(`a ${o.t} in a ${c.t}`); }
        for (const d of p.floors[0].doors) if (d.leads[1] === 'out' && d.kind !== 'bay') { const k = d.face[1] ? 1 : 0, c = [d.at[0] + d.face[0] * 0.8, d.at[1] + d.face[1] * 0.8], h = d.w / 2, q = k ? [c[0] - h, c[1] - 0.6, c[0] + h, c[1] + 0.6] : [c[0] - 0.6, c[1] - h, c[0] + 0.6, c[1] + h]; for (const o of P) if (over(o.r, q)) say(`a ${o.t} before a ${d.kind} door`); }
        for (const q of y && y.ramps ? y.ramps : []) for (const o of P) if (over(o.r, q.rect, 0.12)) say(`a ${o.t} on a ramp`); for (const d of p.floors[0].docks) if (d.spot && d.spot[1] < -0.15 && !d.curb) say('a truck in the street');
        for (const f2 of p.floors) {
          let s = 0; const got = {}; for (const a of f2.rooms) { s += size(a.rect); if (got[a.id]) say('two rooms of one id'); got[a.id] = a; if (!a.label) say(a.kind + ' has no name'); } if (Math.abs(s - size(f2.rect)) > size(f2.rect) * 0.005 + 0.6) say('floor of no room');
          for (const d of f2.docks) { if (!(d.w > 1) || !d.face || !d.use || d.level == null) say('a dock with something missing'); if (!f2.rooms.some((a) => edge(a.rect, d.at) || (a.trucks && on(a.rect, d.at)))) say('a ' + d.use + ' dock in no wall'); }
          for (const d of f2.doors) { const [a, c] = d.leads; if (!got[a] || (c !== 'out' && !got[c])) { say('a door that leads nowhere'); continue; } if (!edge(got[a].rect, d.at) || (c !== 'out' && !edge(got[c].rect, d.at))) say(`a ${d.kind} door out of its wall`); if (c === 'out' && f2.from === 1 && !edge(p.building, d.at) && !p.shell.some((q) => edge(q.rect, d.at))) say('a way out not in the outside wall'); if (!(d.w > 0.8)) say('a door too narrow'); if (Math.abs(d.face[0]) + Math.abs(d.face[1]) !== 1) say('a door with no face'); }
          const seen = new Set(f2.doors.flatMap((d) => d.leads)); for (const a of f2.rooms) if (!a.open && !a.trucks && !a.round && !seen.has(a.id)) say(`no door to the ${a.kind}`); if (f2.from > 1 && (!f2.stairs.length || !f2.rooms.length)) say('no stairs up');
        }
      }
    }
    return { n: out.n, bad: out.bad, ways: [...out.ways], lots: [...out.lots].slice(0, 5) };
  }, id);
  if (!r.n) few.push(id); check(`${id}: planned, docks and doors where its rooms are`, r.n > 0 && !Object.keys(r.bad).length, Object.keys(r.bad).length ? r : `${r.n} on ${r.lots.join(' ')}: ${r.ways.join(', ')}`);
}
if (!only) {
  const o = await page.evaluate(() => { const D = MB.doc, B = MB.buildings, w = D.newWorld('w'); w.meta.baseBiome = 'suburban-midwest'; D.load(w); D.transact('m', () => MB.roads.addRoad({ kind: 'free', x: -400, y: 0 }, { kind: 'free', x: 400, y: 0 }, null, 'residential-street')); D.transact('z', () => { for (const s of D.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'industrial', 'medium', { biome: null }); });
    const l = D.list('buildings').filter((b) => b.industryPlan); let old = 0, wide = 0; for (const b of l) { const q = JSON.parse(JSON.stringify(b)); delete q.industryPlan; const r = B.resolve(q), T = B.type(b.buildingType); if (!r.industry) old++; const f = B.frontFrame(D.get('lots', b.lot)).ext(r.footprint); if (f.u1 - f.u0 > (T.maxWidth || 999) + 0.5) wide++; }
    const b = l[0], hand = B.resolve(Object.assign({}, b, { overrides: { setback: 4 } })); return { n: l.length, old, wide, hand: !hand.industry }; });
  check('one from before keeps its building; a setback by hand puts the plan away', o.n > 5 && o.old === o.n && !o.wide && o.hand, o);
}
if (!only) { // saved and opened again: the same plans, the same yards, the same walls
  const o = await page.evaluate(() => { const D = MB.doc, B = MB.buildings, all = () => JSON.stringify(D.list('buildings').filter((b) => b.industryPlan).sort((a, b) => (a.id < b.id ? -1 : 1)).map((b) => { const y = MB.furniture.yard(b); return [b.id, b.resolved, y && [y.props, y.stalls, y.ramps, y.lights, y.gates, y.greens, y.paved, y.look]]; })), w = D.newWorld('w'); w.meta.baseBiome = 'suburban-midwest'; D.load(w); D.transact('m', () => MB.roads.addRoad({ kind: 'free', x: -400, y: 0 }, { kind: 'free', x: 400, y: 0 }, null, 'residential-street')); D.transact('z', () => { for (const s of D.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'industrial', 'medium', { biome: null }); });
    const ids = Object.keys(MB.truckRules.TYPES).concat(['smw-self-storage', 'cne-cold-storage', 'btd-rail-warehouse', 'nyc-warehouse']); D.transact('k', () => D.list('buildings').forEach((b, i) => i % 2 && D.update('buildings', b.id, B.retype(b, ids[(i >> 1) % ids.length])))); const a = all(), copy = JSON.parse(JSON.stringify(D.world)); D.load(D.newWorld('other')); D.load(copy); return { n: (a.match(/"industry":\{/g) || []).length, same: a === all() }; });
  check('saved and opened again, the same', o.n > 5 && o.same, o);
}
if (!only) { // drawn: a street of each family up close, and nothing goes wrong
  for (const [biome, use, d, ids] of [['suburban-midwest', 'industrial', 'medium', ['warehouse', 'smw-self-storage', 'chb-truck-terminal', 'btd-rail-warehouse', 'nsg-wharf-shed', 'nsg-brick-warehouse', 'cne-cold-storage']], ['tokyo-suburbs', 'industrial', 'medium', ['tks-warehouse', 'tkr-depot', 'okt-warehouse', 'tkb-logistics']]]) {
    const n = await page.evaluate(async ([biome, use, d, ids]) => { const D = MB.doc, B = MB.buildings, w = D.newWorld('w'); if (B.biome ? B.biome(biome) : true) w.meta.baseBiome = biome; D.load(w); D.transact('m', () => MB.roads.addRoad({ kind: 'free', x: -400, y: 0 }, { kind: 'free', x: 400, y: 0 }, null, 'residential-street')); D.transact('z', () => { for (const s of D.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, use, d, { biome: null }); });
      const l = D.list('buildings'); D.transact('k', () => l.forEach((b, i) => D.update('buildings', b.id, B.retype(b, ids[i % ids.length])))); MB.view3d.setMode('full'); const c = D.list('buildings').filter((b) => MB.industryPlan.of(b)); for (const b of c.slice(0, 6)) { const q = b.resolved.footprint[0]; MB.view3d.setCamera({ x: q[0], y: q[1], z: 2, yaw: 20, pitch: 25, dist: 45 }); await new Promise((r) => setTimeout(r, 700)); for (let i = 0; i < 60 && MB.view3d.pending(); i++) await new Promise((r) => setTimeout(r, 100)); } return c.length; }, [biome, use, d, ids]);
    check(`${biome}: drawn up close`, n > 3, n); }
}
console.log('no lots of their own:', few.join(' ') || 'none'); await done();
