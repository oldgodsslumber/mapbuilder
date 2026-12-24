// Determinism: once a map is zoned, what it builds is rolled once and stays. The same zoning in
// two fresh page loads lays out the same lots and buildings, the same props, trees and parked cars,
// the same rooms, and draws the same meshes; a saved map opened again (and the 3D view started
// again) draws them all the same; a bulldozed or rezoned run rolls again only round itself.
// Fingerprints: lots, buildings (seed, type, resolved look), the derived furniture, trees and
// gardens per segment and building, the room plans of a few shops, and the 3D scene (every mesh's
// triangles, colors and instance matrices, hashed so their order does not matter).
import { boot } from './harness.mjs';
const t = await boot('determinism');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 120; i++) { await sleep(250); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(500); };

const PACKS = [['nyc-manhattan-towers', 'commercial', 'high'], ['nyc-brownstone', 'residential', 'medium'], ['suburban-midwest', 'residential', 'low'], ['tky-ekimae', 'commercial', 'medium']];
const ORIGIN = (i) => [(i % 2) * 520, -Math.floor(i / 2) * 420];

// the map: four neighborhoods of streets, zoned (the same as tests/ext-light.mjs)
async function build() {
  await W(([PACKS, OR]) => {
    const w = MB.doc.newWorld('determinism');
    w.meta.baseBiome = 'suburban-midwest';
    w.meta.created = '2026-01-01';
    MB.doc.load(w);
    const R = MB.roads;
    MB.doc.transact('map', () => {
      PACKS.forEach(([p], i) => {
        const [x0, y0] = OR[i];
        const big = p === 'nyc-manhattan-towers' ? 'avenue' : p.startsWith('tky') ? 'jp-street' : 'collector-road';
        const small = p.startsWith('tky') ? 'jp-street' : 'residential-street';
        R.addRoad({ kind: 'free', x: x0 - 110, y: y0 }, { kind: 'free', x: x0 + 260, y: y0 }, null, big);
        R.addRoad({ kind: 'free', x: x0 - 110, y: y0 - 130 }, { kind: 'free', x: x0 + 260, y: y0 - 130 }, null, small);
        R.addRoad({ kind: 'free', x: x0, y: y0 + 80 }, { kind: 'free', x: x0, y: y0 - 230 }, null, big);
        R.addRoad({ kind: 'free', x: x0 + 150, y: y0 + 80 }, { kind: 'free', x: x0 + 150, y: y0 - 230 }, null, small);
      });
    });
    MB.doc.transact('zones', () => {
      for (const s of MB.doc.list('roads.segments')) {
        const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
        let best = 0, bd = 1e9;
        PACKS.forEach((p, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(m[0] - (x0 + 75), m[1] - (y0 - 75)); if (d < bd) { bd = d; best = i; } });
        const mixed = PACKS[best][0] === 'suburban-midwest' && s.roadType === 'collector-road';
        for (const side of [1, -1]) MB.zones.setZone(s.id, side, mixed ? 'commercial' : PACKS[best][1], mixed ? 'medium' : PACKS[best][2], { biome: PACKS[best][0] });
      }
    });
  }, [PACKS, PACKS.map((p, i) => ORIGIN(i))]);
}

// the 3D view, every tile built whatever the distance, the close level on at a fixed camera
// tour: places the camera goes first (the close level built round them, then left behind)
async function start3d(tour = []) {
  await W(() => { MB.view3d.allTiles = true; });
  await W(() => MB.view3d.setMode('full'));
  await W(() => MB.view3d.setHour(14));
  await W(() => MB.closeup.toggle(true));
  for (const [x, y, d, yaw, pitch] of tour) { await W(([x, y, d, yaw, pitch]) => MB.view3d.lookAt(x, y, d, yaw, pitch), [x, y, d, yaw, pitch]); await settle(); }
  await W(() => MB.view3d.lookAt(75, -60, 120, 30, -35));
  await settle();
  await sleep(1500);
  await settle();
}

// the fingerprint: {name: hash} per thing, so a difference names where it is
async function fingerprint() {
  await W(() => MB.interiorsLive.load());
  return W(() => {
    const D = MB.doc, F = MB.furniture, TG = MB.treegen, Gd = MB.garden, I = MB.interiors, V3 = MB.view3d, B = MB.buildings;
    const h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
    const js = (v) => { try { return JSON.stringify(v, (k, x) => (typeof x === 'number' ? Math.round(x * 1000) / 1000 : x)); } catch (e) { return 'ERR ' + e.message; } };
    const out = {};
    const put = (k, v) => { out[k] = h32(js(v)); };
    for (const z of D.list('zones')) put('zone ' + z.id, z);
    for (const l of D.list('lots')) put('lot ' + l.id, l);
    for (const b of D.list('buildings')) put('building ' + b.id, Object.assign({}, b, { baked: undefined })); // (its rooms saved in the background, sooner or later: compared below as rooms)
    for (const s of D.list('roads.segments')) {
      const tr = (f) => { try { return f(); } catch (e) { return 'ERR ' + e.message; } };
      put('street ' + s.id, [tr(() => F.polesOn(s)), tr(() => F.streetPropsOn(s)), tr(() => F.roadFixturesOn(s)), tr(() => TG.forSeg(s)), tr(() => F.cornerPropsOn(s.id)), tr(() => F.signName(s))]);
    }
    for (const b of D.list('buildings')) {
      const tr = (f) => { try { return f(); } catch (e) { return 'ERR ' + e.message; } };
      put('yard ' + b.id, [tr(() => F.dress(b)), tr(() => (F.isYard(b) ? F.yard(b) : null)), tr(() => (F.isPad(b) ? F.pad(b) : null)), tr(() => (Gd.applies(b) ? Gd.of(b) : null)), tr(() => TG.forBuilding(b)), tr(() => V3.stepsOf(b.id))]);
    }
    // rooms: every shop with a recipe that the 3D view gave windows
    let rooms = 0;
    for (const b of D.list('buildings')) {
      const wins = V3.buildingWins(b.id);
      if (!wins || !wins.length) continue;
      const fh = b.resolved.floorHeight || (B.type(b.buildingType) || {}).floorHeight || 3.6;
      let at = null;
      try { at = I.fromBuilding(b, wins, fh); } catch (e) { out['room ' + b.id] = 'ERR ' + e.message; continue; }
      if (!at) continue;
      rooms++;
      try { const p = I.plan(at.room); put('room ' + b.id, [at.room, p.pieces.map((q) => [q.id, q.x, q.y, q.rot, q.role, q.rect, q.spec]), p.doors, p.floor, p.wall]); } catch (e) { out['room ' + b.id] = 'ERR ' + e.message; }
    }
    out['#rooms'] = String(rooms);
    // the scene: each mesh's triangles (with their colors) and instance matrices summed as hashes,
    // so the order things were merged or placed in does not matter
    const { scene } = V3.debug();
    scene.updateMatrixWorld(true);
    const q = (v) => Math.round(v * 200);
    const mix = (h, v) => Math.imul(h ^ (v | 0), 16777619) >>> 0;
    const meshes = {};
    const pathOf = (o) => { const n = []; for (let p = o.parent; p && p !== scene; p = p.parent) n.push((p.name || p.type).replace(/:-?\d+,-?\d+$/, '')); return n.reverse().join('/'); };
    let tris = 0;
    scene.traverse((o) => {
      if (!o.isMesh || !o.visible || !o.geometry || !o.geometry.attributes.position) return;
      const g = o.geometry, pos = g.attributes.position, col = g.attributes.color, idx = g.index, e = o.matrixWorld.elements;
      const n = idx ? idx.count : pos.count;
      let sum = 0;
      const vh = (i) => {
        let h = 2166136261;
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        h = mix(h, q(e[0] * x + e[4] * y + e[8] * z + e[12])); h = mix(h, q(e[1] * x + e[5] * y + e[9] * z + e[13])); h = mix(h, q(e[2] * x + e[6] * y + e[10] * z + e[14]));
        if (col) { h = mix(h, Math.round(col.getX(i) * 255)); h = mix(h, Math.round(col.getY(i) * 255)); h = mix(h, Math.round(col.getZ(i) * 255)); }
        return h;
      };
      for (let k = 0; k + 2 < n; k += 3) {
        const a = vh(idx ? idx.getX(k) : k), b = vh(idx ? idx.getX(k + 1) : k + 1), c = vh(idx ? idx.getX(k + 2) : k + 2);
        sum = (sum + ((a ^ Math.imul(b, 31) ^ Math.imul(c, 961)) >>> 0) + a + b + c) >>> 0;
      }
      tris += n / 3;
      let ih = 0;
      if (o.isInstancedMesh) {
        const m = o.instanceMatrix.array, ic = o.instanceColor ? o.instanceColor.array : null;
        for (let k = 0; k < o.count; k++) {
          let h = 2166136261;
          for (let j = 0; j < 16; j++) h = mix(h, q(m[k * 16 + j]));
          if (ic) for (let j = 0; j < 3; j++) h = mix(h, Math.round(ic[k * 3 + j] * 255));
          ih = (ih + h) >>> 0;
        }
      }
      const mat = Array.isArray(o.material) ? o.material.map((m) => m.name || m.type).join(',') : o.material ? (o.material.name || o.material.type) + (o.material.color ? o.material.color.getHexString() : '') : '';
      const key = 'mesh ' + pathOf(o);
      const one = mix(mix(mix(sum, ih), o.isInstancedMesh ? o.count : 0), h32(mat).length) + ':' + h32(mat);
      (meshes[key] = meshes[key] || []).push(one);
    });
    for (const k in meshes) out[k] = h32(meshes[k].sort().join(' ')) + ' x' + meshes[k].length;
    out['#tris'] = String(tris);
    out['#lots'] = String(D.list('lots').length);
    out['#buildings'] = String(D.list('buildings').length);
    return out;
  });
}

function compare(label, a, b, { scene = true } = {}) {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  const diff = {};
  for (const k of keys) {
    if (!scene && k.startsWith('mesh ')) continue;
    if (a[k] !== b[k]) { const kind = k.split(' ')[0]; (diff[kind] = diff[kind] || []).push(k + (k.startsWith('#') ? ` ${a[k]} vs ${b[k]}` : a[k] === undefined ? ' (only in second)' : b[k] === undefined ? ' (only in first)' : '')); }
  }
  const summary = Object.fromEntries(Object.entries(diff).map(([k, v]) => [k, v.length + ': ' + v.slice(0, 4).join('; ')]));
  check(label, !Object.keys(diff).length, Object.keys(diff).length ? summary : { things: keys.size });
  return diff;
}

// (every room built and saved, js/room-bake.js, and the outside drawn again to match its vents and doors:
// what the user has a few seconds after zoning; then what is kept of the lots and shapes, as a save does)
// (asked again and again: the browser lets no one call run over three minutes)
const bakeAll = async () => { await W(() => { window.BAKED = null; MB.roomBake.all().then(() => { window.BAKED = 'ok'; }, (e) => { window.BAKED = 'ERR ' + e.message; }); }); let got; while (!(got = await W(() => window.BAKED))) await sleep(1000); if (got !== 'ok') throw new Error(got); await settle(); await sleep(500); await settle(); };
const keep = () => W(async () => { await MB.lotBake.save(); for (let i = 0; i < 200 && !(await MB.shapeBake.save()); i++) await new Promise((q) => setTimeout(q, 50)); });

// 1: zoned once
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await build();
await start3d();
await bakeAll();
const A = await fingerprint();
await keep();
const saved = await W(() => JSON.stringify(MB.doc.world));
console.log('first build:', A['#lots'], 'lots,', A['#buildings'], 'buildings,', A['#rooms'], 'rooms,', A['#tris'], 'triangles');
check('the map builds lots, buildings and rooms', +A['#lots'] > 300 && +A['#buildings'] > 200 && +A['#rooms'] > 0, [A['#lots'], A['#buildings'], A['#rooms']]);

// 2: the same zoning in a fresh page load
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await build();
await start3d();
await bakeAll();
const B2 = await fingerprint();
compare('the same zoning in a fresh page builds the same city', A, B2);

// 3: the saved map opened again in a fresh page
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(async (s) => { const m = MB.doc.migrate(JSON.parse(s)); await MB.lotBake.open(m); await MB.shapeBake.open(m); MB.doc.load(m); }, saved); // (as the app opens one)
await sleep(500);
await start3d();
const C = await fingerprint();
compare('the saved map opened again builds the same city', A, C);
const docSame = await W((s) => JSON.stringify(MB.doc.world) === s, saved);
check('opening the saved map changes nothing in it', docSame);

// 4: the 3D view started again over the same map
await W(() => MB.view3d.setMode('off'));
await sleep(500);
await start3d([[595, -75, 40, 200, -10], [75, -495, 40, 90, -8], [595, -495, 60, 0, -20], [140, -30, 30, 300, -6]]);
const C2 = await fingerprint();
compare('the 3D view started again, the camera round the map first, draws the same city', C, C2);

// 5: bulldozing and rezoning roll again only round the change: lots, buildings, their yards and
// the streets' props further than 60 m off stay as they were
const local = await W(() => {
  const D = MB.doc, Z = MB.zones, F = MB.furniture, TG = MB.treegen, Gd = MB.garden, Gm = MB.geom;
  const tr = (f) => { try { return f(); } catch (e) { return 'ERR ' + e.message; } };
  const look = (b) => JSON.stringify([b.seed, b.buildingType, b.resolved, tr(() => F.dress(b)), tr(() => (F.isYard(b) ? F.yard(b) : null)), tr(() => (F.isPad(b) ? F.pad(b) : null)), tr(() => (Gd.applies(b) ? Gd.of(b) : null)), tr(() => TG.forBuilding(b))]);
  const street = (s) => JSON.stringify([tr(() => F.polesOn(s)), tr(() => F.streetPropsOn(s)), tr(() => F.roadFixturesOn(s)), tr(() => TG.forSeg(s))]);
  const before = new Map(D.list('buildings').map((b) => [b.id, [look(b), Gm.bbox(b.resolved.footprint)]]));
  const lotsBefore = new Map(D.list('lots').map((l) => [l.id, JSON.stringify(l.polygon)]));
  const segsBefore = new Map(D.list('roads.segments').map((s) => [s.id, street(s)]));
  // a run in the brownstone block rezoned to commercial
  const z = D.list('zones').find((z) => z.biome === 'nyc-brownstone' && z.use === 'residential');
  const zb = Gm.bbox(z.polygon, 60);
  D.transact('rezone', () => Z.retype(z, { use: 'commercial', density: 'medium' }));
  // a building in the suburb bulldozed
  const sub = D.list('buildings').find((b) => { const l = D.get('lots', b.lot), zz = l && D.get('zones', l.zone); return zz && zz.biome === 'suburban-midwest'; });
  const sb = Gm.bbox(sub.resolved.footprint, 60);
  D.transact('bulldoze', () => D.remove('buildings', sub.id));
  const near = (bb) => Gm.boxOverlap(bb, zb) || Gm.boxOverlap(bb, sb);
  const far = { buildings: [], lots: [], streets: [] };
  let kept = 0;
  for (const [id, [was, bb]] of before) {
    const b = D.get('buildings', id);
    if (b && look(b) === was) { kept++; continue; }
    if (!near(bb)) far.buildings.push(id);
  }
  for (const [id, was] of lotsBefore) { const l = D.get('lots', id); if (l && JSON.stringify(l.polygon) !== was && !near(Gm.bbox(l.polygon))) far.lots.push(id); }
  for (const [id, was] of segsBefore) { const s = D.get('roads.segments', id); if (s && street(s) !== was && !near(MB.roads.geo(s).bbox)) far.streets.push(id); }
  return { kept, of: before.size, far };
});
check('a rezone and a bulldoze change nothing far from them', !local.far.buildings.length && !local.far.lots.length && !local.far.streets.length && local.kept > local.of * 0.8, local);
await t.done();
