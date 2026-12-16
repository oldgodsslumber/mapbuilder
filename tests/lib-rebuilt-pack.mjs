// Shared test for a rebuilt older regional pack (PACK_AUDIT.md order): a map with two long streets
// a zone, all thirteen zones in the pack. Checks that every zone builds the pack's own types (or a
// generic one it recycles with a fill of its own), two or more types a zone, the height caps of its
// plan (caps: {zone: max storeys}, tallest: max metres), its house checks, its lamps, and the
// migration from the version before (rebuildPack: new types, recycled fills, only its buildings
// retyped). Shots of the named types.
//   opts: {name, pack, prefix, from (version before), caps, need ({zone: storeys reached}),
//          tallest, houses (RegExp of house types), garageShare, split (type id), lamp, minTypes,
//          shots: [[typeId, name]], extra(page) -> [[label, ok, detail]]}
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
export async function rebuiltPackTest(opts) {
  const t = await boot(opts.name);
  const { page, open, shot, check } = t;
  const W = (fn, arg) => page.evaluate(fn, arg);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await open();
  await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
  const PACK = opts.pack;
  const ZONES = [['residential', 'estate'], ['residential', 'low'], ['residential', 'medium'], ['residential', 'high'], ['commercial', 'low'], ['commercial', 'medium'], ['commercial', 'high'], ['office', 'low'], ['office', 'medium'], ['office', 'high'], ['industrial', 'low'], ['industrial', 'medium'], ['industrial', 'high']];
  await W(({ PACK, ZONES }) => {
    const w = MB.doc.newWorld('rebuilt');
    w.meta.baseBiome = PACK;
    MB.doc.load(w);
    const R = MB.roads, streets = [];
    MB.doc.transact('map', () => {
      ZONES.forEach((z, zi) => {
        for (const k of [0, 1]) {
          const x0 = -900 + k * 950, y = 1200 - zi * 190;
          R.addRoad({ kind: 'free', x: x0, y }, { kind: 'free', x: x0 + 820, y }, null, 'residential-street');
          streets.push({ use: z[0], density: z[1], x: x0 + 410, y });
        }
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
  await sleep(3500);

  const got = await W((PACK) => {
    const D = MB.doc, B = MB.buildings, by = {};
    for (const s of window.__streets) {
      const zs = new Set(D.list('zones').filter((z) => z.segment === s.seg).map((z) => z.id));
      const k = s.use + '/' + s.density, g = (by[k] = by[k] || { zone: k, n: 0, types: new Set(), own: true, floors: [], heights: [] });
      for (const b of D.list('buildings')) {
        const l = D.get('lots', b.lot);
        if (!l || !zs.has(l.zone)) continue;
        g.n++;
        g.types.add(b.buildingType);
        if (!(B.type(b.buildingType).fills || []).some((f) => f.biome === PACK)) g.own = false;
        const r = b.resolved;
        if (!r) continue;
        g.floors.push(Math.max(r.floors, ...((r.massing && r.massing.wings) || []).map((w) => w.floors)));
        g.heights.push(r.height);
      }
    }
    return Object.values(by).map((g) => Object.assign(g, { types: [...g.types] }));
  }, PACK);
  for (const g of got) console.log(g.zone.padEnd(20), String(g.n).padStart(4), g.own ? 'own ' : 'MIX ', g.types.join(', '), '| floors', Math.min(...g.floors) + '-' + Math.max(...g.floors), '| top', Math.max(...g.heights).toFixed(1) + ' m');
  const top = (zone) => Math.max(0, ...got.filter((g) => g.zone === zone).flatMap((g) => g.floors));
  const tallest = Math.max(0, ...got.flatMap((g) => g.heights));
  check('every zone of the pack has buildings', got.length === 13 && got.every((g) => g.n > 0), got.filter((g) => !g.n).map((g) => g.zone));
  check('every building is one of the pack\'s own types (or a shared one it recycles)', got.every((g) => g.own), got.filter((g) => !g.own).map((g) => g.zone + ': ' + g.types.join(',')));
  // (a commercial street whose runs all came up as shopping centres, biome.centerShare, shows only
  // the centre: centres.mjs tests those, so such a zone isn't counted thin here)
  const centre = await W((ids) => ids.map((id) => ['plaza', 'mall'].includes(MB.buildings.character(MB.buildings.type(id)))), [...new Set(got.flatMap((g) => g.types))]);
  const isCentre = Object.fromEntries([...new Set(got.flatMap((g) => g.types))].map((id, i) => [id, centre[i]]));
  const thinZ = got.filter((g) => g.types.length < (opts.minTypes || 2) && !g.types.every((id) => isCentre[id]));
  check('each zone has two or more types', thinZ.length <= 1, thinZ.map((g) => g.zone));
  const over = Object.entries(opts.caps).filter(([z, c]) => top(z) > c).map(([z, c]) => z + ' ' + top(z) + ' > ' + c);
  check('every zone stays inside the plan\'s height caps', !over.length, over);
  const short = Object.entries(opts.need || {}).filter(([z, c]) => top(z) < c).map(([z, c]) => z + ' ' + top(z) + ' < ' + c);
  check('the zones reach their typical storeys', !short.length, short);
  check('nothing in the pack passes ' + opts.tallest + ' m', tallest < opts.tallest, tallest);

  if (opts.houses) {
    const look = await W(({ re, split }) => {
      const rx = new RegExp(re), o = { houses: 0, garages: 0, twoCar: 0, split: 0, splitUp: 0 };
      for (const b of MB.doc.list('buildings')) {
        const r = b.resolved;
        if (!r || !rx.test(b.buildingType)) continue;
        o.houses++;
        if (r.garage) { o.garages++; if (r.garage.bays >= 2) o.twoCar++; }
        if (b.buildingType === split) { o.split++; if (r.massing && r.massing.wings.some((w) => !w.bay && !w.detached && w.floors === r.floors + 1)) o.splitUp++; }
      }
      return o;
    }, { re: opts.houses.source, split: opts.split || '' });
    console.log('look', JSON.stringify(look));
    check('most houses have a garage built with them', look.houses > 30 && look.garages / look.houses > (opts.garageShare || 0.5), look);
    if (opts.split) check('the split-levels have their high side a floor up', look.split >= 3 && look.splitUp / look.split > 0.7, look);
  }
  const clash = await clashAudit(page); // what is drawn stays where it belongs (lib-clash.mjs)
  check('nothing drawn passes through anything else (tree crowns, garden props, steps, fences)', clashOk(clash), clashBad(clash));
  for (const [label, ok, detail] of (opts.extra ? await opts.extra(page) : [])) check(label, ok, detail);

  const lamps = await W((PACK) => {
    const k = {};
    for (const seg of MB.doc.list(MB.roads.SEGS)) {
      if (MB.zones.streetPack(seg.id) !== PACK) continue;
      for (const p of MB.furniture.polesOn(seg)) { const n = p.post || (p.wide ? 'wide' : 'wood'); k[n] = (k[n] || 0) + 1; }
    }
    return k;
  }, PACK);
  if (opts.lamp) check('the streets have the pack\'s lamps (' + opts.lamp + ')', (lamps[opts.lamp] || 0) > 20 && !lamps.wood, lamps);

  const mig = await W(({ PACK, prefix, from }) => {
    const w = MB.doc.newWorld('old');
    w.version = from;
    const lib = w.styleLibrary;
    lib.buildingTypes = lib.buildingTypes.filter((t) => !t.id.startsWith(prefix)).map((t) => Object.assign({}, t, { fills: (t.fills || []).filter((f) => f.biome !== PACK || /^sub-/.test(t.id)) }));
    const b = lib.biomes.find((x) => x.id === PACK);
    delete b.lots; delete b.streetLamps; delete b.frontFence;
    w.meta.baseBiome = PACK;
    w.buildings = [{ id: 'b1', lot: 'l1', buildingType: 'single-family', seed: 1 }];
    const m = MB.doc.migrate(JSON.parse(JSON.stringify(w)));
    const mb = m.styleLibrary.biomes.find((x) => x.id === PACK), d = MB.defaults.styleLibrary();
    return {
      version: m.version, types: m.styleLibrary.buildingTypes.filter((t) => t.id.startsWith(prefix)).length, want: d.buildingTypes.filter((t) => t.id.startsWith(prefix)).length,
      recycled: m.styleLibrary.buildingTypes.filter((t) => !t.id.startsWith(prefix) && !/^sub-/.test(t.id) && (t.fills || []).some((f) => f.biome === PACK)).length,
      lots: !!mb.lots, lamps: mb.streetLamps || null, retype: m.pendingRetypeBiomes, relot: !!m.pendingRelot,
    };
  }, { PACK, prefix: opts.prefix, from: opts.from });
  check('a map from before the rebuild gets the new types, lots and recycled fills, retyping only this pack', mig.version > opts.from && mig.types === mig.want && mig.lots && (!opts.lamp || mig.lamps === opts.lamp) && (mig.retype || []).includes(PACK) && mig.relot, mig);

  await W(() => { MB.view3d.setMode('full'); });
  for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  for (const [id, name] of opts.shots || []) {
    const v = await W((id) => {
      const b = MB.doc.list('buildings').find((x) => x.buildingType === id && x.resolved && x.resolved.frontDir);
      if (!b) return null;
      const r = b.resolved, c = MB.poly.centroid(r.footprint), fd = r.frontDir, dep = Math.max(...r.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
      const span = Math.max(...r.footprint.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1])));
      return [c[0] + fd[0] * dep, c[1] + fd[1] * dep, Math.max(26, r.height * 1.6 + 12, span * 2.4), (Math.atan2(-fd[0], -fd[1]) * 180) / Math.PI + 30, -20, r.height * 0.4];
    }, id);
    if (!v) continue;
    const [x, y, d, yaw, pitch, lift] = v;
    await W(([x, y, d, yaw, pitch, lift]) => {
      MB.view3d.lookAt(x, y, d, yaw, pitch);
      if (lift) MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + lift }));
    }, [x, y, d, yaw, pitch, lift]);
    for (let i = 0; i < 60; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
    await sleep(400);
    await shot(opts.prefix + name + '.png');
  }
  await t.done();
}
