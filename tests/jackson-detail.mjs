// Jackson's close-up kit (US_PACK_DETAIL_AUDIT.md, Jackson re-evaluation): bear-proof litter cans
// and snow-marker rods on the hydrants; routed wooden business signs on log posts in place of
// the lit monuments and pylons; river-rock chimneys; the lodge's porte-cochere on log columns;
// mountain yards (buck-and-rail and split rail, sagebrush, wildflowers and boulders, no hedges or
// pickets); the stone bases' river rock. Close shots of each and of every Jackson material
// (gfx-jhd-*).
import { boot } from './harness.mjs';
const t = await boot('jackson-detail');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(900); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// [pack, origin x, the long street's zone, the side streets' zone]
const AREAS = [['jh-town', 0, 'commercial/high', 'residential/low'], ['jh-town', 700, 'commercial/low', 'residential/estate'], ['jh-valley', 1400, 'commercial/medium', 'residential/low'], ['jh-village', 2100, 'commercial/medium', 'residential/high']];
await W((AREAS) => {
  const w = MB.doc.newWorld('jackson-detail');
  w.meta.baseBiome = 'jh-town';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    for (const [, x0] of AREAS) {
      R.addRoad({ kind: 'free', x: x0 - 120, y: 0 }, { kind: 'free', x: x0 + 220, y: 0 }, null, 'collector-road');
      R.addRoad({ kind: 'free', x: x0 - 120, y: -110 }, { kind: 'free', x: x0 + 220, y: -110 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0, y: 70 }, { kind: 'free', x: x0, y: -200 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0 + 120, y: 70 }, { kind: 'free', x: x0 + 120, y: -200 }, null, 'residential-street');
    }
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
      let best = AREAS[0];
      for (const a of AREAS) if (Math.abs(m[0] - (a[1] + 50)) < Math.abs(m[0] - (best[1] + 50))) best = a;
      const [use, dens] = (s.roadType === 'collector-road' ? best[2] : best[3]).split('/');
      for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, use, dens, { biome: best[0] });
    }
  });
}, AREAS);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
for (const [, x0] of AREAS) { await W((x) => MB.view3d.lookAt(x, -60, 300, 0, -60), x0 + 50); await settle(); }

// ---- the data: street props, pad signs, yards ----
const data = await W(() => {
  const D = MB.doc, F = MB.furniture, out = { trash: 0, bear: 0, hyd: 0, flag: 0, routed: [], monuments: 0, yardStyles: {}, rocks: 0, mtnYards: 0, hitch: {}, gates: [], gatesOff: 0 };
  for (const s of D.list('roads.segments')) for (const o of F.streetPropsOn(s)) {
    if (o.k === 'trash') { out.trash++; if (o.bear) out.bear++; }
    if (o.k === 'hydrant') { out.hyd++; if (o.flag) out.flag++; }
    if (o.k === 'hitch') { const pk = MB.zones.streetPack(s.id) || '?'; out.hitch[pk] = (out.hitch[pk] || 0) + 1; }
  }
  for (const b of D.list('buildings')) {
    const y = F.isPad(b) && F.pad(b);
    if (y) for (const sg of y.signs) { if (sg.t === 'routed') out.routed.push({ name: sg.name, line: sg.line, at: y.world(sg.u, sg.v), b: b.id }); if (sg.t === 'monument' || sg.t === 'pylon') out.monuments++; }
    const g = MB.garden.of(b);
    if (g) { out.mtnYards++; for (const st of g.fenceStyles) out.yardStyles[st] = (out.yardStyles[st] || 0) + 1; out.rocks += g.props.filter((p) => p.t === 'rock').length; }
    if (g) for (const p of g.props) if (p.t === 'ranchgate') {
      if (b.resolved.biome !== 'jh-valley') out.gatesOff++;
      const a0 = g.world(p.u0, p.v), a1 = g.world(p.u1, p.v), dv = g.world((p.u0 + p.u1) / 2, p.v - 1), c = [(a0[0] + a1[0]) / 2, (a0[1] + a1[1]) / 2];
      out.gates.push({ b: b.id, name: p.name + ' ' + p.line, w: Math.round(Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) * 10) / 10, c, n: [dv[0] - c[0], dv[1] - c[1]] });
    }
  }
  return out;
});
console.log('jackson data', JSON.stringify(Object.assign({}, data, { routed: data.routed.length })));
check('Jackson\'s litter cans are bear-proof', data.trash > 0 && data.bear === data.trash, { trash: data.trash, bear: data.bear });
check('every Jackson hydrant has its snow-marker rod', data.hyd > 0 && data.flag === data.hyd, { hyd: data.hyd, flag: data.flag });
check('business signs are routed wood, never lit monuments or pylons', data.routed.length > 0 && data.monuments === 0, { routed: data.routed.slice(0, 4), monuments: data.monuments });
const bad = Object.keys(data.yardStyles).filter((s) => /hedge|picket|ranch|chain-link|wrought/.test(s));
check('mountain yards: rail fences, no hedges, pickets or white rail', data.mtnYards > 10 && !bad.length && (data.yardStyles['buck-and-rail'] || 0) > 0, data.yardStyles);
check('boulders in the mountain yards', data.rocks > 3, data.rocks);
check('hitching rails along the town square\'s kerbs, and only there', (data.hitch['jh-town'] || 0) > 2 && Object.keys(data.hitch).every((k) => k === 'jh-town'), data.hitch);
check('log ranch gates over valley driveways, and only there', data.gates.length > 0 && data.gatesOff === 0 && data.gates.every((q) => q.w > 3 && q.w < 9), { n: data.gates.length, off: data.gatesOff, some: data.gates.slice(0, 3) });

await W(() => MB.closeup.toggle(true));
const cam = async (x, y, z, yaw, pitch, name) => {
  await W(([x, y, z, yaw, pitch]) => { MB.view3d.lookAt(x, y, 0.01, yaw, pitch); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { x, y, z: MB.view3d.closeHost().meshGroundAt(x, y) + z })); }, [x, y, z, yaw, pitch]);
  await settle();
  await shot('gfx-jhd-' + name + '.png');
};
const facing = (n) => (Math.atan2(-n[0], -n[1]) * 180) / Math.PI;
// a street prop of a kind, the first on a street of a pack
const prop = (k, x0) => W(([k, x0]) => { for (const s of MB.doc.list('roads.segments')) for (const o of MB.furniture.streetPropsOn(s)) if (o.k === k && o.x > x0 - 130 && o.x < x0 + 230) return o; return null; }, [k, x0]);
const tr = await prop('trash', 0);
if (tr) await cam(tr.x - tr.tx * 1.6 - tr.nx * 1.2, tr.y - tr.ty * 1.6 - tr.ny * 1.2, 1.3, facing([-(tr.tx + tr.nx * 0.75), -(tr.ty + tr.ny * 0.75)]), -18, 'bear-can');
const hy = await prop('hydrant', 700);
if (hy) await cam(hy.x - hy.tx * 2 - hy.nx * 1.4, hy.y - hy.ty * 2 - hy.ny * 1.4, 1.2, facing([-(hy.tx + hy.nx * 0.7), -(hy.ty + hy.ny * 0.7)]), -8, 'hydrant');
const rs = data.routed[0];
if (rs) {
  const st = await W((rs) => { const b = MB.doc.get('buildings', rs.b), y = MB.furniture.pad(b), e0 = y.world(0, 0), ev = y.world(0, 1); return { n: [e0[0] - ev[0], e0[1] - ev[1]] }; }, rs);
  await cam(rs.at[0] + st.n[0] * 5, rs.at[1] + st.n[1] * 5, 1.7, facing(st.n) + 8, -4, 'routed-sign');
}
// a wall or roof of a building: the middle of its street front
const front = (pred) => W((src) => {
  const pred = new Function('b', 'r', 'return ' + src);
  for (const b of MB.doc.list('buildings')) {
    const r = b.resolved;
    if (!r || !pred(b, r)) continue;
    const fp = r.footprint, fd = r.frontDir || [0, -1];
    let top = -Infinity, mid = null;
    for (let i = 0; i < fp.length; i++) { const p = fp[i], q = fp[(i + 1) % fp.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = m[0] * fd[0] + m[1] * fd[1]; if (d > top) { top = d; mid = m; } }
    return { x: mid[0], y: mid[1], n: fd, h: r.height, t: b.buildingType, m: r.wallMaterial, rm: r.roofMaterial, c: MB.poly.centroid(fp) };
  }
  return null;
}, pred);
const found = {};
const wallShot = async (src, name, dist = 2.2, z = 1.6) => { const w = await front(src); found[name] = w && (w.t + ' ' + w.m); if (w) await cam(w.x + w.n[0] * dist, w.y + w.n[1] * dist, z, facing(w.n) + 35, 3, name); };
const roofShot = async (src, name) => { const w = await front(src); found[name] = w && (w.t + ' ' + w.rm); if (w) await cam(w.x + w.n[0] * 5, w.y + w.n[1] * 5, w.h + 4, facing(w.n) + 20, -38, name); };
await wallShot("/^jh/.test(r.biome) && r.wallMaterial === 'log' && r.floors <= 2", 'log');
await wallShot("/^jh/.test(r.biome) && r.wallMaterial === 'board-and-batten'", 'board-batten');
await wallShot("/^jh/.test(r.biome) && r.wallMaterial === 'wood-siding'", 'wood-siding');
await wallShot("/^jtv-/.test(b.buildingType)", 'stone-base', 3, 1.2);
await wallShot("/^jh/.test(r.biome) && r.wallMaterial === 'fieldstone'", 'fieldstone', 2.5);
await wallShot("/^jh/.test(r.biome) && r.wallMaterial === 'corrugated-metal'", 'corrugated');
await roofShot("/^jh/.test(r.biome) && r.roofMaterial === 'standing-seam-metal' && r.roof !== 'flat' && r.floors <= 2", 'roof-seam');
await roofShot("/^jh/.test(r.biome) && r.roofMaterial === 'wood-shake' && r.roof !== 'flat'", 'roof-shake');
// a chimney (view3d chimney: three tenths along the ridge), from over its front slope
const ch = await W(() => {
  for (const b of MB.doc.list('buildings')) {
    const r = b.resolved;
    if (!r || !/^jh/.test(r.biome) || !(r.features || []).includes('chimney') || !r.ridge || r.floors > 2) continue;
    const p = [r.ridge[0][0] * 0.7 + r.ridge[1][0] * 0.3, r.ridge[0][1] * 0.7 + r.ridge[1][1] * 0.3];
    return { x: p[0], y: p[1], n: r.frontDir || [0, -1], h: r.height, t: b.buildingType };
  }
  return null;
});
found.chimney = ch && ch.t;
if (ch) await cam(ch.x + ch.n[0] * 4.5, ch.y + ch.n[1] * 4.5, ch.h + 1.2, facing(ch.n) + 10, -8, 'chimney');
await wallShot("(r.features || []).includes('porte-cochere') && /^jh/.test(r.biome)", 'porte-cochere', 14, 2.5);
console.log('found', JSON.stringify(found));
// a mountain yard from the street
const yd = await front("/^jh/.test(r.biome) && MB.garden.of(b) && MB.garden.of(b).props.some((p) => p.t === 'rock')");
if (yd) await cam(yd.x + yd.n[0] * 12, yd.y + yd.n[1] * 12, 1.7, facing(yd.n) + 25, -10, 'yard');
// a boulder in a mountain yard, close
const rk = await W(() => {
  for (const b of MB.doc.list('buildings')) {
    const g = MB.garden.of(b);
    const p = g && g.props.find((q) => q.t === 'rock' && q.r > 0.45);
    if (p) { const c = g.world(p.u, p.v), d = g.world(p.u, p.v - 1), n = [d[0] - c[0], d[1] - c[1]]; return { x: c[0], y: c[1], n }; }
  }
  return null;
});
if (rk) await cam(rk.x + rk.n[0] * 2.2, rk.y + rk.n[1] * 2.2, 1.2, facing(rk.n) + 15, -22, 'boulder');
// and the house behind it, its side (the trim must run its whole length)
if (rk) await cam(rk.x + rk.n[0] * 7, rk.y + rk.n[1] * 7, 1.7, facing(rk.n) + 30, -6, 'boulder-house');
// a hitching rail on the town square
const hr = await prop('hitch', 0);
if (hr) await cam(hr.x - hr.tx * 3 - hr.nx * 2.2, hr.y - hr.ty * 3 - hr.ny * 2.2, 1.5, facing([-(hr.tx + hr.nx * 0.7), -(hr.ty + hr.ny * 0.7)]), -10, 'hitch');
// a ranch gate from the road, close, and from down the road (the plain one at the middle level)
const gt = data.gates[0];
if (gt) {
  await cam(gt.c[0] + gt.n[0] * 9, gt.c[1] + gt.n[1] * 9, 1.7, facing(gt.n), 8, 'ranch-gate');
  const fv = [gt.n[0] * 7 + gt.n[1] * 45, gt.n[1] * 7 - gt.n[0] * 45]; // (down the street, from the road)
  await cam(gt.c[0] + fv[0], gt.c[1] + fv[1], 2.5, facing(fv), -2, 'ranch-gate-far');
  const cl = await W(() => MB.closeup && MB.closeup.stats ? MB.closeup.stats() : null);
  console.log('close stats', JSON.stringify(cl));
}
// the yards' wooden fences close up: the rails, posts and boards carry the wood grain
for (const style of ['buck-and-rail', 'split-rail', 'privacy']) {
  const fc = await W((style) => {
    for (const b of MB.doc.list('buildings')) {
      const g = MB.garden.of(b);
      if (!g) continue;
      const k = g.fenceStyles.indexOf(style);
      if (k < 0) continue;
      const pts = g.fences[k];
      if (pts.length < 2) continue;
      const a = pts[0], c = pts[1], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      if (L < 3) continue;
      const t = [(c[0] - a[0]) / L, (c[1] - a[1]) / L], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
      return { m, t, n: [-t[1], t[0]] };
    }
    return null;
  }, style);
  if (fc) {
    const v = [fc.n[0] * 2.2 + fc.t[0] * 1.4, fc.n[1] * 2.2 + fc.t[1] * 1.4];
    await cam(fc.m[0] + v[0], fc.m[1] + v[1], 1.3, facing(v), -12, 'fence-' + style);
  }
}
// the ranch gate's post and board close (the logs' fibre)
if (gt) await cam(gt.c[0] + gt.n[0] * 3, gt.c[1] + gt.n[1] * 3, 2.6, facing(gt.n) + 25, 12, 'ranch-gate-close');
// a lodge's balconies: every bracket's foot between the windows of the floor below, none across one
const bal = await front("r.features && r.features.includes('balconies') && r.floors >= 3");
if (bal) await cam(bal.x + bal.n[0] * 13, bal.y + bal.n[1] * 13, 4.5, facing(bal.n) + 10, 8, 'balconies');
// a sided house's porch from its side: the water table carried on round the deck as its fascia
const pc = await W(() => {
  for (const b of MB.doc.list('buildings')) {
    const r = b.resolved;
    if (!r || !/^jh/.test(r.biome) || /brick|stone|stucco|metal|glass/.test(r.wallMaterial || '')) continue;
    const ex = MB.yard.extras(b), pa = ex && ex.porchAreas.find((q) => q.front && q.dp > 1.5);
    if (!pa) continue;
    const s2 = pa.c + pa.W / 2, x = pa.a[0] + pa.tx * s2 + pa.nx * pa.dp, y = pa.a[1] + pa.ty * s2 + pa.ny * pa.dp;
    return { x, y, v: [pa.tx * 0.8 + pa.nx * 0.6, pa.ty * 0.8 + pa.ny * 0.6] };
  }
  return null;
});
if (pc) await cam(pc.x + pc.v[0] * 5, pc.y + pc.v[1] * 5, 1.6, facing(pc.v), -10, 'porch-side');
await t.done();
