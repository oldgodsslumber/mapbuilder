// The interior designer (js/interiors.js I.editRoom, js/buildings.js B.setEdits, js/interiors-live.js
// IL.design): every piece of a room named (role or family, and its count: the same every time); the
// building's edits (b.interior.edits) laid over the plan: a piece moved and turned (what stands on it
// going with it), one taken out (with what stands on it), one given another look, one added from the
// catalog; the plan the same every time; the edits one undo step each, saved with the map and kept
// through a re-resolve. In Walk Around: G starts the designer, a click picks the piece under the
// crosshair, X takes it out and the room standing is built again without it; undo brings it back.
// Shot gfx-iedit.png.
import { boot } from './harness.mjs';
const t = await boot('interior-edit');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  const w = MB.doc.newWorld('interior edit'); w.meta.baseBiome = 'northeast-colonial'; MB.doc.load(w);
  MB.doc.transact('map', () => MB.roads.addRoad({ kind: 'free', x: -200, y: 0 }, { kind: 'free', x: 200, y: 0 }, null, 'residential'));
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'low', { biome: 'northeast-colonial' }); });
});
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
await W(() => MB.view3d.lookAt(0, 0, 260, 0, -60));
await settle();
await W(() => MB.interiorsLive.load());

// 1: the plan's pieces named, and the edits laid over it
const r1 = await W(() => {
  const I = MB.interiors, F = MB.furnish, B = MB.buildings;
  const miss = [];
  const cands = MB.doc.list('buildings').filter((b) => b.interior && (MB.view3d.buildingWins(b.id) || []).length);
  // (a diner: tables with things on them; set by hand on the first)
  if (cands[0]) B.setPick(cands[0], { recipe: 'diner' });
  for (const b0 of cands) {
    const b = MB.doc.get('buildings', b0.id);
    const at = I.fromBuilding(b, MB.view3d.buildingWins(b.id), b.resolved.floorHeight || 3.6);
    if (!at) continue;
    const p0 = I.plan(at.room), keys = p0.pieces.map((p) => p.key);
    const host = p0.pieces.find((p) => !p.on && !p.zone && p0.pieces.some((q) => q.on === p) && p.z0 < 0.1);
    const del = p0.pieces.find((p) => !p.on && p !== host && p0.pieces.some((q) => q.on === p)) || p0.pieces.find((p) => !p.on && p !== host && !p.zone);
    const look = p0.pieces.find((p) => p !== host && p !== del && !p.on && Object.keys(F.families[p.family].slots).length);
    if (!host || !del || !look) { miss.push([at.room.recipe, !!host, !!del, !!look]); continue; }
    const kids = p0.pieces.filter((q) => q.on === host).map((q) => [q.key, q.x - host.x, q.y - host.y, q.z - host.z]);
    const delKids = p0.pieces.filter((q) => q.on === del).map((q) => q.key);
    const spec = F.roll(look.spec.family, 4242, look.spec.style || undefined);
    const edits = [
      { key: host.key, x: host.x + 0.4, y: host.y, a: host.a + Math.PI / 2 },
      { key: del.key, del: true },
      { key: look.key, spec },
      { key: 'add#1', add: true, spec: F.roll('chair', 77), x: 1, y: 1.2, a: 0, z: 0 },
    ];
    const pe = I.plan(Object.assign({}, at.room, { edits })), pe2 = I.plan(Object.assign({}, at.room, { edits }));
    const g = (k) => pe.pieces.find((p) => p.key === k);
    const h = g(host.key), out = { id: b.id, recipe: at.room.recipe, n0: p0.pieces.length, n1: pe.pieces.length, host: host.key, del: del.key, look: look.key };
    out.unique = new Set(keys).size === keys.length;
    out.sameKeys = JSON.stringify(I.plan(at.room).pieces.map((p) => p.key)) === JSON.stringify(keys);
    out.moved = !!h && Math.abs(h.x - host.x - 0.4) < 1e-3 && Math.abs(h.a - host.a - Math.PI / 2) < 1e-3;
    // (each thing on it: turned with it, a quarter turn about its origin)
    out.kids = kids.length && kids.every(([k, ox, oy, oz]) => { const q = g(k); return q && q.on === h && Math.abs(q.x - (h.x - oy)) < 2e-3 && Math.abs(q.y - (h.y + ox)) < 2e-3 && Math.abs(q.z - (h.z + oz)) < 2e-3; });
    out.deleted = !g(del.key) && delKids.every((k) => !g(k));
    out.looked = !!g(look.key) && JSON.stringify(g(look.key).spec) === JSON.stringify(spec);
    out.added = !!g('add#1') && g('add#1').family === 'chair';
    out.count = pe.pieces.length === p0.pieces.length - 1 - delKids.length + 1;
    out.same = JSON.stringify(pe.pieces.map((p) => [p.key, p.x, p.y, p.a, p.z])) === JSON.stringify(pe2.pieces.map((p) => [p.key, p.x, p.y, p.a, p.z]));
    // (an edit whose piece the layout does not have: skipped)
    out.stale = I.plan(Object.assign({}, at.room, { edits: [{ key: 'nothing#9', del: true }] })).pieces.length === p0.pieces.length;
    // 2: on the building: one undo step, through fromBuilding, kept through a re-resolve and a save
    B.setEdits(b, edits);
    const b1 = MB.doc.get('buildings', b.id);
    out.saved = JSON.stringify(b1.interior.edits) === JSON.stringify(edits);
    const at1 = I.fromBuilding(b1, MB.view3d.buildingWins(b.id), b1.resolved.floorHeight || 3.6);
    out.through = !!at1 && JSON.stringify(at1.room.edits) === JSON.stringify(edits);
    out.kept = B.keptInterior(b1) === b1.interior || JSON.stringify(B.keptInterior(b1)) === JSON.stringify(b1.interior);
    out.roll = JSON.stringify(B.rollInterior(b1).edits) === JSON.stringify(edits);
    MB.doc.undo();
    out.undo = !MB.doc.get('buildings', b.id).interior.edits;
    MB.doc.redo();
    out.redo = !!MB.doc.get('buildings', b.id).interior.edits;
    const w = JSON.parse(JSON.stringify(MB.doc.world));
    out.file = JSON.stringify(w.buildings.find((q) => q.id === b.id).interior.edits) === JSON.stringify(edits);
    B.setEdits(MB.doc.get('buildings', b.id), null);
    out.cleared = !MB.doc.get('buildings', b.id).interior.edits;
    return out;
  }
  return { miss };
});
check('a room with a piece holding things, another to take out and one with options', !!r1 && !r1.miss, r1);
if (r1 && !r1.miss) {
  check('every piece named once, the same names every time', r1.unique && r1.sameKeys, r1);
  check('a piece moved and turned, what stands on it going with it', r1.moved && r1.kids, r1);
  check('a piece taken out with what stands on it; another look; one added from the catalog', r1.deleted && r1.looked && r1.added && r1.count, r1);
  check('the edited plan the same every time; an edit for a piece it lacks skipped', r1.same && r1.stale, r1);
  check('the edits kept on the building: saved, through fromBuilding, a re-resolve and a re-roll', r1.saved && r1.through && r1.kept && r1.roll && r1.file, r1);
  check('one undo step; redo; cleared', r1.undo && r1.redo && r1.cleared, r1);
}

// 3: in Walk Around: G, aim, click, X; the room built again without it; undo brings it back
const d = await W(() => {
  const I = MB.interiors;
  for (const b of MB.doc.list('buildings')) {
    const wins = MB.view3d.buildingWins(b.id);
    if (!b.interior || !wins || !wins.length) continue;
    // (a row of shops: its first)
    const at = I.fromBuilding(b, wins, 3.6, b.resolved.shops && b.resolved.shops.length > 1 ? 0 : undefined);
    if (!at) continue;
    const d0 = I.toMap(at.frame, at.room.door.x, 0, 0), n = at.frame.n; // (in front of its door)
    return { id: b.id, door: [d0[0], d0[1], -n[0], -n[1]], fr: at.frame, W: at.room.W, D: at.room.D };
  }
  return null;
});
check('a room to walk into', !!d);
if (d) {
  await W(() => { MB.walk.spawnScooter = false; });
  await page.click('#v3-walk');
  for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
  const box = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.8]; });
  await page.mouse.move(box[0], box[1]); await sleep(400); await page.mouse.click(box[0], box[1]); await sleep(1200);
  await W(() => MB.walk.setView('first'));
  const f = d.fr, m = (x, y) => [f.o[0] + f.u[0] * x + f.n[0] * y, f.o[1] + f.u[1] * x + f.n[1] * y], yawIn = Math.atan2(f.n[0], f.n[1]);
  await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); }, [d.door[0] + d.door[2] * 2.5, d.door[1] + d.door[3] * 2.5, yawIn]);
  let cur = null;
  for (let i = 0; i < 60; i++) { await sleep(250); cur = await W(() => MB.interiorsLive.current()); if (cur && cur.id === d.id && !cur.unit) break; }   // (a row: its first shop)
  check('its room is built', cur && cur.id === d.id && !cur.unit);
  // stand inside, look down and in at the floor's pieces until the crosshair finds one
  let picked = null;
  await W(() => MB.interiorsLive.design());
  for (const [x, y, pitch] of [[0.5, 0.25, -0.35], [0.5, 0.3, -0.6], [0.3, 0.3, -0.45], [0.7, 0.3, -0.45], [0.5, 0.2, -0.2]]) {
    await W(([p, yaw, pi]) => { MB.walk.goTo(p[0], p[1]); MB.walk.look(yaw, pi); }, [m(d.W * x, d.D * y), yawIn, pitch]);
    await sleep(600);
    picked = await W(() => { MB.interiorsLive.designClick(); const p = MB.interiorsLive.plan().pieces.find((q) => q.key && document.querySelector('.interior-designer') && document.querySelector('.interior-designer').textContent.includes('Remove')); return p ? MB.interiorsLive.prompt() : null; });
    if (picked) break;
  }
  check('G starts the designer; a click picks the piece under the crosshair (its panel, its keys)', !!picked && /Del: remove/.test(picked), picked);
  if (picked) {
    await sleep(300);
    await shot('gfx-iedit.png');
    const before = await W(() => ({ n: MB.interiorsLive.plan().pieces.length, keys: MB.interiorsLive.plan().pieces.map((p) => p.key) }));
    await W(() => MB.interiorsLive.designKey('x', false));
    let after = null;
    for (let i = 0; i < 40; i++) { await sleep(250); after = await W(() => MB.interiorsLive.plan() && MB.interiorsLive.plan().pieces.map((p) => p.key)); if (after && after.length < before.n) break; }
    const gone = after ? before.keys.filter((k) => !after.includes(k)) : [];
    check('X takes it out; the room standing is built again without it', after && after.length < before.n && gone.length >= 1, { before: before.n, after: after && after.length, gone });
    const ed = await W((id) => MB.doc.get('buildings', id).interior.edits, d.id);
    check('the edit kept on the building', Array.isArray(ed) && ed.length === 1 && ed[0].del, ed);
    await W(() => MB.doc.undo());
    let back = null;
    for (let i = 0; i < 40; i++) { await sleep(250); back = await W(() => MB.interiorsLive.plan() && MB.interiorsLive.plan().pieces.length); if (back === before.n) break; }
    check('undo brings it back, the room built again', back === before.n, { back, want: before.n });
  }
  await W(() => MB.interiorsLive.design());
}
await t.done();
