// Garages on the alley and stacked back porches (CHICAGO_PACKS_PLAN.md, type.alleyGarage, type.backPorches): a Chicago house's garage stands
// at the back of its lot on the alley, its doors facing the alley, with no driveway to the street;
// a yard between it and the house; ordinary driveway garages face their own street; an older map's Chicago types take the setting (migration 61).
import { boot } from './harness.mjs';
const t = await boot('alley-garages');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(500); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a block: two streets 90 m apart, an alley down the middle; flats one side, bungalows the other
// (two blocks: the Flats and the Bungalow Belt)
await W(() => {
  const w = MB.doc.newWorld('alley-garages');
  w.meta.baseBiome = 'chi-flats';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    for (const x0 of [-400, 100]) {
      R.addRoad({ kind: 'free', x: x0, y: 45 }, { kind: 'free', x: x0 + 300, y: 45 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0, y: -45 }, { kind: 'free', x: x0 + 300, y: -45 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0, y: 0 }, { kind: 'free', x: x0 + 300, y: 0 }, null, 'alley');
    }
  });
  const segs = MB.doc.list('roads.segments');
  const at = (x, y) => segs.find((g) => { const p = MB.roads.geo(g).poly; return Math.abs(p[0][1] - y) < 1 && Math.abs((p[0][0] + p[p.length - 1][0]) / 2 - x) < 1; });
  MB.doc.transact('zones', () => {
    // the street's side toward the alley: north street's south side, south street's north side
    for (const [x, pack, dens] of [[-250, 'chi-flats', 'medium'], [250, 'chi-bungalow', 'low']]) {
      for (const y of [45, -45]) {
        const seg = at(x, y);
        for (const side of [1, -1]) MB.zones.setZone(seg.id, side, 'residential', dens, { biome: pack });
      }
    }
  });
});
await sleep(3000);

const got = await W(() => {
  const D = MB.doc, B = MB.buildings, out = { homes: 0, alley: 0, other: 0, atBack: 0, facing: 0, drives: 0, list: [] };
  for (const b of D.list('buildings')) {
    const r = b.resolved, lot = D.get('lots', b.lot);
    if (!r || !lot) continue;
    const c0 = MB.poly.centroid(lot.polygon);
    if (Math.abs(c0[1]) > 45) continue; // (only the lots between the streets back onto the alley)
    const ty = B.type(b.buildingType);
    if (!ty || !ty.alleyGarage) continue;
    out.homes++;
    if (!r.garage) continue;
    if (r.garage.kind !== 'alley') { out.other++; continue; }
    out.alley++;
    const gc = MB.poly.centroid(r.garage.polygon);
    if (Math.abs(gc[1]) < 9) out.atBack++; // (the alley's centre line is y = 0; a garage 6.6 m deep)
    // its doors: on the wall facing the alley
    const wing = (r.massing && r.massing.wings || []).find((w) => (w.facades || []).some((f) => (f.openings || []).some((o) => /garage/.test(o.door || ''))));
    if (wing) {
      const poly = wing.poly || wing.polygon || wing.footprint;
      const i = wing.facades.findIndex((f) => (f.openings || []).some((o) => /garage/.test(o.door || '')));
      if (poly && i >= 0) {
        const p = poly[i], q = poly[(i + 1) % poly.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const ny = -(q[0] - p[0]) / l; // outward normal's y (CCW outline)
        if ((gc[1] > 0 && ny < -0.9) || (gc[1] < 0 && ny > 0.9)) out.facing++;
        else if (out.list.length < 6) out.list.push({ bad: true, gy: +gc[1].toFixed(1), ny: +ny.toFixed(2), fd: r.frontDir, area: MB.poly.area ? MB.poly.area(poly) : null });
      }
    }
    const dr = MB.furniture.dress(b);
    if (dr && dr.drive) out.drives++;
    if (out.list.length < 6) out.list.push({ id: b.buildingType, g: gc.map((v) => +v.toFixed(1)), bays: r.garage.bays, wing: !!wing });
  }
  return out;
});
console.log(JSON.stringify(got));
check('most Chicago houses backing onto the alley have a garage on it', got.homes >= 20 && got.alley >= got.homes * 0.45, got);
check('no driveway-and-garage kind of garage on them', got.other === 0, got);
check('the garages stand at the back of the lot, on the alley', got.atBack === got.alley, got);
check('their doors face the alley', got.facing >= got.alley * 0.9, got);
check('no driveway to the street for them', got.drives === 0, got);
const errs = await W(() => MB.doc.list('buildings').filter((b) => !b.resolved).length);
check('every building resolves', errs === 0, errs);

// stacked back porches on the flats (type.backPorches 'stacked'): a porch on every floor, a stair
// beside them, clear of the alley garage
const bp = await W(() => {
  const D = MB.doc, B = MB.buildings, out = { flats: 0, stacks: 0, levels: [], boxes: 0, hitGarage: 0, steps: 0 };
  for (const b of D.list('buildings')) {
    const ty = B.type(b.buildingType);
    if (!b.resolved || !ty || ty.backPorches !== 'stacked') continue;
    out.flats++;
    const pr = MB.yard.porches(b);
    if (pr.back !== 'stack') continue;
    out.stacks++;
    const ex = MB.yard.extras(b), pa = ex.porchAreas.find((a) => a.style === 'stack');
    if (pa) out.levels.push(pa.stack);
    out.boxes += ex.boxes.length;
    out.steps += ex.steps.filter((s) => s.open).length;
    const ol = ex.outlines.find((o) => o.kind === 'porch' && pa) || null, g = b.resolved.garage;
    if (ol && g && g.polygon.some((p) => MB.geom.pointInPoly(ol.polygon, p[0], p[1]))) out.hitGarage++;
  }
  return out;
});
console.log(JSON.stringify(Object.assign({}, bp, { levels: [...new Set(bp.levels)] })));
check('most Chicago flats have stacked back porches', bp.flats >= 20 && bp.stacks >= bp.flats * 0.5, [bp.flats, bp.stacks]);
check('a porch on every floor (two or three), with its stair', bp.levels.every((n) => n >= 2 && n <= 3) && bp.boxes / bp.stacks > 60, [[...new Set(bp.levels)], Math.round(bp.boxes / bp.stacks)]);
check('the porches keep clear of the alley garages', bp.hitGarage === 0, bp.hitGarage);

// a driveway garage faces its own street on either side of it (the garage once read the house's
// front before it was set, and every garage's doors faced south)
await W(() => {
  MB.doc.transact('map', () => MB.roads.addRoad({ kind: 'free', x: -300, y: -400 }, { kind: 'free', x: 300, y: -400 }, null, 'residential-street'));
  const seg = MB.doc.list('roads.segments').find((g) => Math.abs(MB.roads.geo(g).poly[0][1] + 400) < 1);
  MB.doc.transact('zones', () => { for (const side of [1, -1]) MB.zones.setZone(seg.id, side, 'residential', 'low', { biome: 'suburban-midwest' }); });
});
await sleep(2500);
const sub = await W(() => {
  const out = { n: 0, ok: 0, north: 0, south: 0 };
  for (const b of MB.doc.list('buildings')) {
    const r = b.resolved;
    if (!r || !r.garage || r.garage.kind === 'alley' || !r.massing) continue;
    const wing = r.massing.wings.find((w) => (w.facades || []).some((f) => (f.openings || []).some((o) => /garage/.test(o.door || ''))));
    if (!wing) continue;
    const poly = wing.footprint, i = wing.facades.findIndex((f) => (f.openings || []).some((o) => /garage/.test(o.door || '')));
    const p = poly[i], q = poly[(i + 1) % poly.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l];
    out.n++;
    if (n[0] * r.frontDir[0] + n[1] * r.frontDir[1] > 0.9) out.ok++;
    if (r.frontDir[1] > 0.5) out.north++; else out.south++;
  }
  return out;
});
check('driveway garages on both sides of a street face their own street', sub.n >= 6 && sub.north >= 2 && sub.south >= 2 && sub.ok === sub.n, sub);

// an older map
const mig = await W(() => {
  const w = JSON.parse(JSON.stringify(MB.doc.world));
  w.version = 61;
  for (const t of w.styleLibrary.buildingTypes) delete t.alleyGarage;
  const m = MB.doc.migrate(w);
  return m.styleLibrary.buildingTypes.filter((t) => t.alleyGarage).length;
});
check('an older map\'s Chicago houses take alley garages', mig >= 15, mig);

// from the alley
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.lookAt(-260, 0, 34, 80, -18));
await settle();
await shot('alley-garages-flats.png');
await W(() => MB.view3d.lookAt(-300, 20, 20, 340, -14));
await settle();
await shot('alley-garages-porches.png');
await W(() => MB.view3d.lookAt(240, 0, 34, 80, -18));
await settle();
await shot('alley-garages-bungalows.png');
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
