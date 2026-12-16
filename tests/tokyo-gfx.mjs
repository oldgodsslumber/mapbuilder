// Tokyo at the close level (TOKYO_PACKS_PLAN.md phase 7, js/close-city.js): with Better GFX on,
// kawara roofs get their rolled tile lines, eave tiles, ridges and ridge-end tiles; vending machines
// their sample cans, buttons and slots; a station street's standing signs (tate-kanban) their steel
// frames, lamps and stays, and the floor signs their lips and lamps; concrete poles their step bolts,
// porcelain insulators, braces, bushings and telecom closure; Japanese level crossings their lamp
// hoods, lens rims, bell dome, arm hubs and counterweights; the gadoshita izakaya's red lanterns
// their round paper bodies and rings. Within the triangle budget; gfx-* close shots of each.
import { boot } from './harness.mjs';
const t = await boot('tokyo-gfx');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// three streets far apart: the old low city's tiled houses (y 0); a residential ward's shops with a
// commuter line crossing the street (y -400); a station street under an elevated line (y -900)
await W(() => {
  const w = MB.doc.newWorld('tokyo-gfx');
  w.meta.baseBiome = 'tky-residential';
  w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, Lv = MB.levels;
  MB.doc.transact('map', () => {
    R.addRoad({ kind: 'free', x: -150, y: 0 }, { kind: 'free', x: 150, y: 0 }, null, 'jp-street');
    R.addRoad({ kind: 'free', x: -150, y: -400 }, { kind: 'free', x: 150, y: -400 }, null, 'jp-street');
    R.addRoad({ kind: 'free', x: -200, y: -900 }, { kind: 'free', x: 200, y: -900 }, null, 'jp-arterial');
    R.addRoad({ kind: 'free', x: -300, y: -1300 }, { kind: 'free', x: 300, y: -1300 }, null, 'jp-street');
    R.addRoad({ kind: 'free', x: 1500, y: -300 }, { kind: 'free', x: 1700, y: -300 }, null, 'jp-street');
  });
  const segAt = (y) => MB.doc.list('roads.segments').filter((s) => Math.abs(MB.roads.geo(s).poly[0][1] - y) < 1);
  MB.doc.transact('zones', () => {
    for (const s of segAt(0)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'residential', 'low', { biome: 'tky-shitamachi' });
    for (const s of segAt(-400)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'low', { biome: 'tky-residential' });
    for (const s of segAt(-900)) { MB.zones.setZone(s.id, -1, 'commercial', 'high', { biome: 'tky-ekimae' }); MB.zones.setZone(s.id, 1, 'commercial', 'medium', { biome: 'tky-ekimae' }); }
    for (const s of segAt(-1300)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'industrial', 'high', { biome: 'tky-bayside' });
  });
  MB.doc.transact('rail', () => {
    MB.rail.addPath({ kind: 'free', x: 70, y: -560 }, { kind: 'free', x: 70, y: -240 }, null, { railType: 'commuter', grade: 'surface', line: null });
    MB.rail.addPath({ kind: 'free', x: -200, y: -790 }, { kind: 'free', x: 200, y: -790 }, null, { railType: 'commuter', grade: 'surface', line: null }, { nodeProps: { level: 8 }, splitProps: Lv.splitProps(MB.rail), passes: Lv.passesFor(MB.rail) });
    // a station of its own on a short line (its concourse), a subway under the station street (its entrances)
    MB.rail.addPath({ kind: 'free', x: 1600, y: -600 }, { kind: 'free', x: 1600, y: -320 }, null, { railType: 'commuter', grade: 'surface', line: null });
    MB.rail.addPath({ kind: 'free', x: -180, y: -905 }, { kind: 'free', x: 180, y: -905 }, null, { railType: 'subway', grade: 'underground', line: null }, { nodeProps: { level: -12 }, splitProps: Lv.splitProps(MB.rail), passes: Lv.passesFor(MB.rail) });
  });
  const longest = (f) => MB.doc.list('rail.segments').filter(f).sort((a, b) => MB.rail.geo(b).len - MB.rail.geo(a).len)[0];
  const cm = longest((g) => MB.rail.geo(g).poly.every((p) => Math.abs(p[0] - 1600) < 1)), sb = longest((g) => g.railType === 'subway');
  MB.doc.transact('stations', () => {
    if (cm) MB.doc.add('rail.stations', { id: 'st-c', segment: cm.id, at: 0.5, name: 'C' });
    if (sb) MB.doc.add('rail.stations', { id: 'st-s', segment: sb.id, at: 0.5, name: 'S' });
  });
});
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
await W(() => MB.closeup.toggle(true));
await settle();

// the records each scene finds: stand a while along each street
const recs = await W(() => {
  const H = MB.view3d.closeHost(), out = {};
  for (const [name, x, y] of [['tiles', 0, 0], ['shops', 0, -400], ['station', 0, -900], ['viaduct', 0, -790]]) {
    const c = {};
    for (const o of H.cityNear(x, y, 200)) c[o.k] = (c[o.k] || 0) + 1;
    out[name] = c;
  }
  return out;
});
console.log(JSON.stringify(recs));
check('kawara roofs along the old low city\'s street are recorded with their faces', (recs.tiles.kawara || 0) >= 4, recs.tiles);
check('vending machines along the shops are recorded', (recs.shops.vending || 0) + (recs.tiles.vending || 0) >= 1, [recs.shops, recs.tiles]);
check('the station street\'s standing signs and floor signs are recorded', (recs.station.kanban || 0) >= 1 && (recs.station.floorsign || 0) >= 2, recs.station);
check('the gadoshita izakaya\'s lanterns are recorded', (recs.viaduct.chochin || 0) >= 1, recs.viaduct);

// a kawara record's faces: four corners each, every one climbing from its eave
const faces = await W(() => {
  const o = MB.view3d.closeHost().cityNear(0, 0, 200).find((q) => q.k === 'kawara');
  return o ? { n: o.faces.length, ok: o.faces.every((f) => f.length === 4 && f[1][2] > f[0][2] + 0.2 && f[2][2] > f[3][2] + 0.2) } : null;
});
check('each kawara face runs eave to ridge (four corners, the high edge above the eave)', faces && faces.n >= 1 && faces.ok, faces);

// the close level draws them: stand by each and read the stats
const stand = async (x, y, d, yaw, pitch, dz = 0) => {
  await W(([x, y, d, yaw, pitch, dz]) => {
    MB.view3d.lookAt(x, y, d, yaw, pitch);
    if (dz) MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + dz }));
  }, [x, y, d, yaw, pitch, dz]);
  await settle();
  // (the whole props, vending machines and crossings, come from js/close-props.js)
  return W(() => { const a = MB.closeCity.stats || {}, b = MB.closeProps.stats || {}; return Object.assign({}, a, b, { tris: (a.tris || 0) + (b.tris || 0) }); });
};
const seen = {};
seen.tiles = await stand(10, 14, 22, 200, -18, 4);
console.log('tiles', JSON.stringify(seen.tiles));
check('kawara roofs drawn close up', (seen.tiles.kawara || 0) >= 2, seen.tiles);
check('concrete poles get their fittings', (seen.tiles['pole-jp'] || 0) >= 2, seen.tiles);
await shot('gfx-tky-street.png');
seen.shops = await stand(70, -392, 18, 180, -8, 2);
console.log('shops', JSON.stringify(seen.shops));
check('a Japanese level crossing gets its fittings', (seen.shops['crossing-jp'] || 0) >= 1, seen.shops);
seen.station = await stand(0, -888, 30, 180, -6, 6);
console.log('station', JSON.stringify(seen.station));
check('the station street\'s signs drawn close up', (seen.station.kanban || 0) + (seen.station.floorsign || 0) >= 2, seen.station);
await shot('gfx-tky-station-street.png');
check('the close pieces stay within budget (under 400k triangles)', Object.values(seen).every((s) => s.tris < 400000), Object.fromEntries(Object.entries(seen).map(([k, s]) => [k, s.tris])));

// up close on single pieces
const near = async (k, d, pitch, up = 0, pick = 0) => {
  const o = await W(([k, pick]) => {
    const H = MB.view3d.closeHost(), c = MB.view3d.camera(), all = H.cityNear(c.x, c.y, 900).filter((q) => q.k === k);
    return all[Math.min(pick, all.length - 1)] || null;
  }, [k, pick]);
  return o;
};
const look = async (name, x, y, z, nx, ny, d, pitch) => {
  // stand d out along (nx, ny) from the point and look back at it, at its height
  const yaw = (Math.atan2(-nx, -ny) * 180) / Math.PI;
  await W(([x, y, z, d, yaw, pitch]) => {
    MB.view3d.lookAt(x, y, d, yaw, pitch);
    const c = MB.view3d.camera(), g = MB.view3d.closeHost().meshGroundAt(c.x, c.y);
    MB.view3d.setCamera(Object.assign(c, { z: Math.max(g + 1.6, z - Math.sin((pitch * Math.PI) / 180) * d) }));
  }, [x, y, z, d, yaw, pitch]);
  await settle();
  await shot('gfx-tky-' + name + '.png');
};

// a kawara roof from above its eave
await W(() => MB.view3d.lookAt(0, 0, 40, 0, -20));
await settle();
const kr = await W(() => {
  const H = MB.view3d.closeHost(), o = H.cityNear(0, 0, 60).filter((q) => q.k === 'kawara').sort((a, b) => Math.abs(a.y) - Math.abs(b.y))[0];
  if (!o) return null;
  const f = o.faces[0], A = f[0], D = f[3], B = f[1];
  const mx = (A[0] + D[0]) / 2, my = (A[1] + D[1]) / 2, ux = mx - B[0], uy = my - B[1], l = Math.hypot(ux, uy) || 1;
  return { x: mx, y: my, z: A[2], nx: ux / l, ny: uy / l };
});
if (kr) await look('kawara', kr.x, kr.y, kr.z + 1, kr.nx, kr.ny, 7, -25);
// a vending machine
await W(() => MB.view3d.lookAt(0, -400, 40, 0, -20));
await settle();
const vm = await near('vending');
if (vm) await look('vending', vm.x, vm.y, vm.z + 1.2, vm.n[0], vm.n[1], 3.2, -4);
check('a vending machine found to look at', !!vm, vm);
// no vending machine stands among the bicycles parked along a front
const vb = await W(() => {
  const H = MB.view3d.closeHost(), G = MB.geom, vms = H.cityNear(0, -400, 400).filter((q) => q.k === 'vending'), bad = [];
  const bikes = MB.doc.list('buildings').map((b) => { const d = MB.furniture.dress(b), k = d && d.bikes; return k ? [[k.u0, k.v0], [k.u1, k.v0], [k.u1, k.v1], [k.u0, k.v1]].map(([u, v]) => d.world(u, v)) : null; }).filter(Boolean);
  for (const o of vms) {
    const at = (u, d) => [o.x + o.t[0] * u - o.n[0] * d, o.y + o.t[1] * u - o.n[1] * d], q = [at(-0.5, 0), at(0.5, 0), at(0.5, 0.78), at(-0.5, 0.78)];
    for (const bq of bikes) if (q.some((p) => G.pointInPoly(bq, p[0], p[1])) || bq.some((p) => G.pointInPoly(q, p[0], p[1]))) bad.push([o.x, o.y]);
  }
  return { n: vms.length, bad };
});
check('no vending machine stands among the parked bicycles', vb.bad.length === 0, vb);
// a concrete pole's head
const pl = await W(() => {
  const segs = MB.doc.list('roads.segments').filter((s) => Math.abs(MB.roads.geo(s).poly[0][1]) < 1);
  for (const s of segs) for (const p of MB.furniture.polesOn(s)) if (p.jp && p.i % 4 === 1) return { x: p.x, y: p.y, nx: p.nx, ny: p.ny, z: MB.view3d.closeHost().meshGroundAt(p.x, p.y) + 10.5 };
  return null;
});
if (pl) await look('pole', pl.x, pl.y, pl.z, pl.nx, pl.ny, 6, 12);
// the level crossing
const xg = await W(() => {
  const c = MB.rail.crossings().find((q) => q.kind === 'level'), L = c && MB.rail.crossingLayout(c);
  return L && L.posts[0] ? { x: L.posts[0].x, y: L.posts[0].y, f: L.posts[0].face } : null;
});
if (xg) await look('crossing', xg.x, xg.y, 3.2, xg.f[0], xg.f[1], 3.5, -6);
check('a level crossing found to look at', !!xg, xg);
// a standing sign
await W(() => MB.view3d.lookAt(0, -900, 40, 0, -20));
await settle();
const kb = await near('kanban');
if (kb) {
  // from out over the street, off to one side of the board, looking back up at it
  const dx = kb.n[0] + kb.t[0] * 0.7, dy = kb.n[1] + kb.t[1] * 0.7, dl = Math.hypot(dx, dy);
  await look('kanban', kb.b[0], kb.b[1], kb.z1 - 1, dx / dl, dy / dl, 9, 10);
}
// a lantern under the viaduct
await W(() => MB.view3d.lookAt(0, -790, 40, 0, -20));
await settle();
const ch = await near('chochin');
if (ch) await look('chochin', ch.x, ch.y, ch.z, ch.n[0], ch.n[1], 2.2, 0);
const st = await W(() => Object.assign({}, MB.closeCity.stats));
check('a gadoshita lantern drawn close up', (st.chochin || 0) >= 1, st);
// a viaduct column with its downpipe, out in the open
await W(() => MB.view3d.lookAt(0, -790, 40, 0, -20));
await settle();
const vc = await W(() => {
  const all = MB.view3d.closeHost().cityNear(0, -790, 300).filter((q) => q.k === 'via-col' && q.pipe);
  return all.sort((a, b) => Math.abs(a.x) - Math.abs(b.x))[0] || null;
});
check('the viaduct\'s columns are recorded, some with downpipes', !!vc, vc);
if (vc) {
  const dx = vc.n[0] - vc.n[1] * 0.8, dy = vc.n[1] + vc.n[0] * 0.8, dl = Math.hypot(dx, dy);
  await look('viaduct-column', vc.x, vc.y, vc.g + 2.2, dx / dl, dy / dl, 3.5, -2);
  const vs = await W(() => Object.assign({}, MB.closeCity.stats));
  check('a viaduct column\'s fittings drawn close up', (vs['via-col'] || 0) >= 1, vs);
}

// the temple gate's two roofs and the shrine's great torii, far off by themselves
const lm = await W(() => {
  const D = MB.doc, B = MB.buildings, out = {};
  D.transact('landmarks', () => {
    for (const [id, x] of [['d-tky-temple-gate', 600], ['d-tky-forest-shrine', 900]]) {
      const d = D.list('designs').find((q) => q.id === id);
      const lot = Object.assign({ id: D.uid('lot', 'lots') }, B.freeLot(d, x, 600));
      D.add('lots', lot);
      B.create(lot, 'landmark', true, d.id);
      const b = B.onLot(lot.id);
      out[id] = b && { at: MB.poly.centroid(b.resolved.footprint), fd: b.resolved.frontDir };
    }
  });
  return out;
});
await sleep(1500);
const gate = lm['d-tky-temple-gate'], shrine = lm['d-tky-forest-shrine'];
await W((g) => MB.view3d.lookAt(g.at[0], g.at[1], 60, 200, -20), gate);
await settle();
const lmRecs = await W(([g, s]) => {
  const H = MB.view3d.closeHost(), c = (p) => H.cityNear(p[0], p[1], 40).filter((o) => Math.hypot(o.x - p[0], o.y - p[1]) < 40);
  return { gate: c(g.at).filter((o) => o.k === 'kawara').map((o) => ({ n: o.faces.length, scale: o.scale || 1 })), torii: H.cityNear(s.at[0], s.at[1], 60).filter((o) => o.k === 'torii').length };
}, [gate, shrine]);
console.log('landmarks', JSON.stringify(lmRecs));
check('the temple gate\'s skirt roof and main roof are kawara records at temple scale', lmRecs.gate.filter((q) => q.scale > 1).length >= 2, lmRecs.gate);
await W((g) => { MB.view3d.lookAt(g.at[0], g.at[1], 34, 210, -14); }, gate);
await settle();
const gs = await W(() => Object.assign({}, MB.closeCity.stats));
check('the temple gate\'s tiles drawn close up', (gs.kawara || 0) >= 2, gs);
await shot('gfx-tky-temple-gate.png');
await W((s) => MB.view3d.lookAt(s.at[0], s.at[1], 60, 0, -20), shrine);
await settle();
const to = await near('torii');
check('the shrine\'s torii recorded', !!to, to);
if (to) {
  // stand on the approach, square to the gate's beam
  const nx = -to.u[1], ny = to.u[0];
  await look('torii', to.c[0], to.c[1], to.z0 + to.H * 0.75, nx, ny, to.H * 1.1, 4);
  const ts = await W(() => Object.assign({}, MB.closeCity.stats));
  check('the torii\'s fittings drawn close up', (ts.torii || 0) >= 1, ts);
}

// the logistics hub's truck ramp, the station's concourse, the subway entrance, the tower's feet
const more = await W(() => {
  const D = MB.doc, B = MB.buildings, d = D.list('designs').find((q) => q.id === 'd-tky-lattice-tower');
  D.transact('tower', () => {
    const lot = Object.assign({ id: D.uid('lot', 'lots') }, B.freeLot(d, 1300, 700));
    D.add('lots', lot);
    B.create(lot, 'landmark', true, d.id);
  });
  const st = D.get('rail.stations', 'st-c'), p = st && MB.rail.stationPos(st);
  return { station: p && [p.x, p.y] };
});
await sleep(1500);
const findRec = async (k, x, y, r) => {
  await W(([x, y]) => MB.view3d.lookAt(x, y, 50, 0, -25), [x, y]);
  await settle();
  return W(([k, x, y, r]) => MB.view3d.closeHost().cityNear(x, y, r).filter((q) => q.k === k).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0] || null, [k, x, y, r]);
};
const ramp = await findRec('truck-ramp', 0, -1300, 400);
check('a Bayside logistics hub\'s truck ramp is recorded', !!ramp, ramp && { R: ramp.R, turns: ramp.turns });
if (ramp) {
  await W((o) => { MB.view3d.lookAt(o.x, o.y, o.R * 2.6, 30, -28); }, ramp);
  await settle();
  const s1 = await W(() => Object.assign({}, MB.closeCity.stats));
  check('the truck ramp\'s lines, kerb, handrail and lamps drawn close up', (s1['truck-ramp'] || 0) >= 1, s1);
  await shot('gfx-tky-truck-ramp.png');
}
const conc = more.station && (await findRec('concourse', more.station[0], more.station[1], 80));
check('the station\'s concourse is recorded', !!conc, conc && { stairs: conc.stairs.length, rise: conc.rise });
if (conc) {
  // from beside the line, level with its glass, looking across at the bridge and its stairs
  const f = conc.fp, ax = f[1][0] - f[0][0], ay = f[1][1] - f[0][1], al = Math.hypot(ax, ay), bx = f[2][0] - f[1][0], by = f[2][1] - f[1][1], bl = Math.hypot(bx, by);
  const [ux, uy] = al < bl ? [ax / al, ay / al] : [bx / bl, by / bl]; // (across the short side: along the line)
  await look('concourse', conc.x, conc.y, conc.zc - 2, ux * 0.8 + uy * 0.6, uy * 0.8 - ux * 0.6, 22, 4);
  const s2 = await W(() => Object.assign({}, MB.closeCity.stats));
  check('the concourse\'s glazing bars and stair nosings drawn close up', (s2.concourse || 0) >= 1, s2);
}
const ent = await findRec('entrance-tokyo', 0, -900, 250);
check('a Tokyo subway entrance is recorded', !!ent, ent && { x: ent.x, y: ent.y });
if (ent) {
  const dx = -ent.n[0] - ent.t[0] * 0.6, dy = -ent.n[1] - ent.t[1] * 0.6, dl = Math.hypot(dx, dy); // (from out over the street, off the stair's head)
  await look('entrance', ent.x, ent.y, ent.z + 1.2, dx / dl, dy / dl, 6.5, -14);
  const s3 = await W(() => Object.assign({}, MB.closeCity.stats));
  check('the entrance\'s tile joints, handrails and glazing bars drawn close up', (s3['entrance-tokyo'] || 0) >= 1, s3);
}
const foot = await findRec('lattice-foot', 1300, 700, 120);
check('the lattice tower\'s leg feet are recorded', !!foot, foot && { x: foot.x, y: foot.y });
if (foot) {
  await look('tower-foot', foot.x, foot.y, foot.z + 1, -foot.up[0], -foot.up[1], 7, -12);
  const s4 = await W(() => Object.assign({}, MB.closeCity.stats));
  check('a tower foot\'s base plate, bolts and gussets drawn close up', (s4['lattice-foot'] || 0) >= 1, s4);
}

await t.done();
