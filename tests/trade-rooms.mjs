// Rooms you walk into in the city's trades: bars, dry cleaners, coin laundries, and a bank's banking hall (view3d roomUse 17: a walk-in bank's ground floor, a chain bank's too) is a
// room you can walk into (js/interiors.js RECIPES.bank): the teller line, and when the building is
// deep enough the vault as its own small room behind thick walls, its working door (the slab on its
// hinge, the day gate behind it) facing the staff's work strip behind the teller line, never the hall;
// the teller area shut off by a glass partition, the tellers' own door into the strip; the office
// and a staff restroom. Shots: gfx-bank-*.
import { boot } from './harness.mjs';
const t = await boot('trade-rooms');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
const STREETS = [['northeast-colonial', 'commercial', 'medium'], ['northeast-colonial', 'commercial', 'high'], ['la-downtown', 'office', 'low'], ['rural-farmland', 'commercial', 'medium'], ['nola-quarter', 'commercial', 'low'], ['la-flats', 'commercial', 'low'], ['chi-flats', 'commercial', 'low']];
await W((STREETS) => {
  const w = MB.doc.newWorld('bank room'); w.meta.baseBiome = 'northeast-colonial'; MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => { STREETS.forEach((s, i) => R.addRoad({ kind: 'free', x: -260, y: -i * 90 }, { kind: 'free', x: 260, y: -i * 90 }, null, 'residential')); });
  const segAt = (y) => MB.doc.list('roads.segments').filter((s) => Math.abs(MB.roads.geo(s).poly[0][1] - y) < 1);
  MB.doc.transact('zones', () => { STREETS.forEach(([p, u, d], i) => { for (const s of segAt(-i * 90)) for (const side of [1, -1]) MB.zones.setZone(s.id, side, u, d, { biome: p }); }); });
}, STREETS);
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
for (let i = 0; i < STREETS.length; i++) { await W((y) => MB.view3d.lookAt(0, y, 300, 0, -60), -i * 90); await settle(); }

await W(() => MB.interiorsLive.load());
// (a building at a time: a bank of js/venue-defs.js takes seconds to lay out)
const ids = await W(() => MB.doc.list('buildings').filter((b) => MB.view3d.roomUses(b.id).map(Math.floor).includes(17)).map((b) => b.id)), got = [];
for (const id of ids) got.push(...(await W((id) => {
  const I = MB.interiors, B = MB.buildings, out = [];
  for (const b of [MB.doc.get('buildings', id)]) {
    const wins = MB.view3d.buildingWins(b.id), type = B.type(b.buildingType) || {};
    // (a row of shops: the bank is one unit of it, its own door and room)
    const sd = wins ? I.shopDoors(b, wins) : [], fh = b.resolved.floorHeight || type.floorHeight || 3.6;
    let at = null, door = null;
    if (sd.length) { for (let k = 0; k < sd.length && !at; k++) { const a = I.fromBuilding(b, wins, fh, k); if (a && a.room.recipe === 'bank') { at = a; door = [sd[k].x, sd[k].y]; } } }
    else {
      at = wins && I.fromBuilding(b, wins, fh);
      // (its front door: the lowest tall opening facing the front, as js/interiors-live.js frontDoor)
      const fd = b.resolved.frontDir || [0, -1], ws = (wins || []).filter((w) => w.role !== 2.6), zl = Math.min(...ws.map((w) => w.z - w.h / 2));
      const fw = ws.filter((q) => q.h >= 2 && q.z - q.h / 2 < zl + 0.3 && q.nx * fd[0] + q.ny * fd[1] > 0.9).sort((p, q) => q.h - p.h || q.w - p.w)[0];
      if (fw) door = [fw.x, fw.y];
    }
    if (!at) { if (!sd.length) out.push({ id: b.id, type: b.buildingType, none: true }); continue; }
    const plan = I.plan(at.room), probs = I.problems(plan);
    // (made with tools/venue.mjs: its areas say what is what)
    const va = (plan.areas || []).find((a) => a.kind === 'bank vault'), vault = va ? plan.rooms[va.room] : (plan.rooms || []).find((r) => r.kind === 'vault'), vd = plan.doors.find((d) => d.kind === 'vault');
    const inVault = vault ? plan.pieces.filter((p) => p.zone === plan.rooms.indexOf(vault)).map((p) => (p.role === 'deposit boxes' ? 'deposit' : p.spec.kind)) : [];
    out.push({ id: b.id, door, place: !!plan.areas, type: b.buildingType, recipe: at.room.recipe, W: at.room.W, D: at.room.D, rooms: (plan.rooms || []).map((r) => r.kind), vault: !!vault, vaultDoor: !!(vd && !vd.fixed && vd.leaf && plan.doors.some((d) => d.kind === 'daygate' && d.wi === vd.wi) && plan.pieces.some((p) => p.role === 'vault door')),
      // (the vault door's wall well behind the hall's back wall: out of the customers' sight)
      hidden: va ? plan.areas.find((a) => a.id === vd.from).kind === 'cash room' : !!(vd && vd.wi !== 0 && plan.walls[vd.wi].y0 >= plan.walls[0].y1 + 1.5),
      shut: va ? plan.doors.some((d) => d.own && d.kind === 'staff') : plan.pieces.some((p) => p.role === 'teller partition') && plan.doors.some((d) => d.kind === 'staff' && d.wi === 0), inVault, teller: plan.pieces.some((p) => p.role === 'teller line' || p.role === 'teller counter'), pods: plan.pieces.some((p) => p.role === 'banker pod'), probs });
  }
  return out;
}, id)));
console.log('banks', got.length, JSON.stringify(got.slice(0, 6).map((g) => [g.type, g.recipe, g.W, g.D, g.rooms, g.inVault])));
const rooms = got.filter((g) => !g.none);
check('banking halls in the city', rooms.length >= 2, [...new Set(got.map((g) => g.type))]);
// (one way of serving a branch: a teller line or a row of bankers' pods, never both: VENUE_FIXTURES_PLAN.md 1)
check('every banking hall is the bank recipe, with its teller line or its pods, never both', rooms.every((g) => g.recipe === 'bank' && g.teller !== g.pods), rooms.filter((g) => !(g.recipe === 'bank' && g.teller !== g.pods)).map((g) => [g.type, g.recipe, g.teller, g.pods]));
check('no layout problems', rooms.every((g) => !g.probs.length), rooms.filter((g) => g.probs.length).map((g) => [g.type, g.probs]));
const vaults = rooms.filter((g) => g.vault);
check('a deep bank has the vault as its own room, its door a working door with its day gate', vaults.length >= 1 && vaults.every((g) => g.vaultDoor), { vaults: vaults.length, without: vaults.filter((g) => !g.vaultDoor).map((g) => g.type) });
check('the vault door is never in the hall: it faces the staff strip behind the hall\'s back wall', vaults.every((g) => g.hidden), vaults.filter((g) => !g.hidden).map((g) => g.type));
check('with a vault the teller area is shut off: a partition at the line\'s end, the tellers\' own door', vaults.every((g) => g.shut), vaults.filter((g) => !g.shut).map((g) => g.type));
check('the vault holds safe deposit boxes and its shelving', vaults.every((g) => g.inVault.includes('deposit') && (g.place || g.inVault.includes('shelf'))), vaults.filter((g) => !(g.inVault.includes('deposit') && g.inVault.includes('shelf'))).map((g) => g.inVault));

// the bars, dry cleaners and coin laundries (rooms 43 and 32) are rooms too
const trades = await W(() => {
  const I = MB.interiors, B = MB.buildings, out = { bar: [], cleaners: [], laundromat: [], other: [] };
  for (const b of MB.doc.list('buildings')) {
    const uses = MB.view3d.roomUses(b.id).map(Math.floor);
    if (!uses.includes(43) && !uses.includes(32)) continue;
    const wins = MB.view3d.buildingWins(b.id), type = B.type(b.buildingType) || {};
    const at = wins && I.fromBuilding(b, wins, b.resolved.floorHeight || type.floorHeight || 3.6);
    if (!at) continue;
    const plan = I.plan(at.room), probs = I.problems(plan), k = at.room.recipe;
    (out[k] || out.other).push({ type: b.buildingType, trade: b.resolved.trade || '', rooms: (plan.rooms || []).map((r) => r.kind), probs, room: probs.length ? JSON.stringify(Object.assign({}, at.room, { pieces: undefined })) : null });
  }
  return out;
});
console.log('trades', JSON.stringify({ bar: trades.bar.length, cleaners: trades.cleaners.length, laundromat: trades.laundromat.length, other: trades.other.length }));
check('bars in the city are the bar recipe', trades.bar.length >= 1, trades.bar.slice(0, 3));
check('dry cleaners and coin laundries are their own recipes', trades.cleaners.length + trades.laundromat.length >= 1, { cleaners: trades.cleaners.length, laundromat: trades.laundromat.length });
check('a laundry trade is the laundromat, never the cleaners', trades.cleaners.every((g) => !/laundr/.test(g.trade)), trades.cleaners.filter((g) => /laundr/.test(g.trade)));
const tp = [...trades.bar, ...trades.cleaners, ...trades.laundromat].filter((g) => g.probs.length);
check('the bars and cleaners lay out with no problems', tp.length === 0, tp.slice(0, 4));
check('a deep bar has a cellar behind it', trades.bar.some((g) => g.rooms.includes('cellar')), trades.bar.map((g) => g.rooms).slice(0, 4));

// walk in: from the street to the bank, into the staff strip before the vault door; open it (E),
// step into its opening, open the day gate (E), then walk into the vault
if (vaults.length) {
  const v = vaults[0];
  await W(() => { MB.walk.spawnScooter = false; });
  await page.click('#v3-walk');
  for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
  const box = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.8]; });
  await page.mouse.move(box[0], box[1]);
  await sleep(400);
  await page.mouse.click(box[0], box[1]);
  await sleep(1200);
  await W(() => MB.walk.setView('first'));
  const front = await W(([id, door]) => {
    const b = MB.doc.get('buildings', id), fd = b.resolved.frontDir, c = MB.poly.centroid(b.resolved.footprint);
    if (door) return [door[0] + fd[0] * 2.5, door[1] + fd[1] * 2.5, Math.atan2(-fd[0], -fd[1])];
    const dep = Math.max(...b.resolved.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
    return [c[0] + fd[0] * (dep + 5), c[1] + fd[1] * (dep + 5), Math.atan2(-fd[0], -fd[1])];
  }, [v.id, v.door]);
  await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); }, front);
  let cur = null;
  for (let i = 0; i < 80; i++) { await sleep(250); cur = await W(() => MB.interiorsLive.current()); if (cur && cur.recipe === 'bank') break; }
  check('the bank is built as you come near', cur && cur.recipe === 'bank', cur && { recipe: cur.recipe, pieces: cur.pieces });
  if (cur && cur.recipe === 'bank') {
    const at = await W(() => {
      const p = MB.interiorsLive.plan(), fr = MB.interiorsLive.frame();
      const vi = p.areas && p.areas.some((a) => a.kind === 'bank vault') ? p.areas.find((a) => a.kind === 'bank vault').room : p.rooms.findIndex((r) => r.kind === 'vault');
      if (vi < 0) return null;
      const vz = p.rooms[vi].rect, d = p.doors.find((q) => q.kind === 'vault'), w = p.walls[d.wi], m = (x, y) => MB.interiors.toMap(fr, x, y, 0);
      // (the opening's middle: the piece's opening is off its middle toward its low end; the wall any way
      // round: dir the way into the vault, from the staff's side of it)
      const mid = (d.leaf.a + d.leaf.b) / 2, ax = w.x1 - w.x0 >= w.y1 - w.y0, dir = -d.swing, near = ax ? (dir > 0 ? w.y0 : w.y1) : dir > 0 ? w.x0 : w.x1, deep = ax ? w.y1 - w.y0 : w.x1 - w.x0, q = (v) => (ax ? m(mid, near + dir * v) : m(near + dir * v, mid)), a = q(0), c = q(1);
      return { yaw: Math.atan2(c[0] - a[0], c[1] - a[1]), aisle: q(-1.0), gap: q(-0.1), inside: q(deep + 0.8), face: a, to: [c[0] - a[0], c[1] - a[1]], deep, vz, i: p.doors.indexOf(d), g: p.doors.findIndex((q) => q.kind === 'daygate') };
    });
    check('the live room has the vault', !!at, at);
    if (at) {
      const open0 = (await W(() => MB.interiorsLive.current().doors))[at.i];
      check('the vault door starts shut', open0 < 0.05, open0);
      await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, 0.05); }, [at.aisle[0], at.aisle[1], at.yaw]);
      await sleep(1200);
      await shot('gfx-bank-vault-shut.png');
      const pr = await W(() => MB.interiorsLive.prompt());
      check('E opens the vault door', /vault door/.test(pr), pr);
      await W(() => MB.interiorsLive.use());
      await page.waitForFunction((k) => MB.interiorsLive.current().doors[k] > 0.95, { timeout: 15000 }, at.i).catch(() => {}); // (it moves by the frames drawn: a busy computer takes longer)
      const open1 = (await W(() => MB.interiorsLive.current().doors))[at.i];
      check('the vault door swings open', open1 > 0.95, open1);
      await shot('gfx-bank-vault-door.png');
      // (at its opening, the day gate before you)
      await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, 0.05); }, [at.gap[0], at.gap[1], at.yaw]);
      await sleep(600);
      const pg = await W(() => MB.interiorsLive.prompt());
      check('then E opens the day gate', /day gate/.test(pg), pg);
      await W(() => MB.interiorsLive.use());
      await page.waitForFunction((k) => MB.interiorsLive.current().doors[k] > 0.95, { timeout: 15000 }, at.g).catch(() => {}); // (it moves by the frames drawn: a busy computer takes longer)
      const open2 = (await W(() => MB.interiorsLive.current().doors))[at.g];
      check('the day gate swings open', open2 > 0.95, open2);
      await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, 0.05); }, [at.aisle[0], at.aisle[1], at.yaw]);
      await sleep(600);
      await page.keyboard.down('w');
      await sleep(2600);
      await page.keyboard.up('w');
      await sleep(300);
      const me = await W(() => MB.walk.where()), ry = (me.x - at.face[0]) * at.to[0] + (me.y - at.face[1]) * at.to[1];
      check('walked through the vault door into the vault', ry > at.deep + 0.2, { past: +ry.toFixed(2), wall: at.deep });
      await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.2); }, [at.inside[0], at.inside[1], at.yaw]);
      await sleep(1200);
      await shot('gfx-bank-vault-inside.png');
    }
  }
  await W(() => MB.walk.stop());
}
await t.done();
