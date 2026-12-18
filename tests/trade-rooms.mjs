// Rooms you walk into in the city's trades: bars, dry cleaners, coin laundries, and a bank's banking hall (view3d roomUse 17: a walk-in bank's ground floor, a chain bank's too) is a
// room you can walk into (js/interiors.js RECIPES.bank): the teller line, and when the building is
// deep enough the vault as its own small room behind thick walls, its door standing open in the
// hall's back wall, the back office and a restroom beside it. Shots: gfx-bank-*.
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

const got = await W(async () => {
  await MB.interiorsLive.load();
  const I = MB.interiors, B = MB.buildings, out = [];
  for (const b of MB.doc.list('buildings')) {
    const uses = MB.view3d.roomUses(b.id).map(Math.floor);
    if (!uses.includes(17)) continue;
    const wins = MB.view3d.buildingWins(b.id), type = B.type(b.buildingType) || {};
    const at = wins && I.fromBuilding(b, wins, b.resolved.floorHeight || type.floorHeight || 3.6);
    if (!at) { out.push({ id: b.id, type: b.buildingType, none: true }); continue; }
    const plan = I.plan(at.room), probs = I.problems(plan);
    const vault = (plan.rooms || []).find((r) => r.kind === 'vault'), vd = plan.doors.find((d) => d.kind === 'vault');
    const inVault = vault ? plan.pieces.filter((p) => p.zone === plan.rooms.indexOf(vault)).map((p) => p.spec.kind) : [];
    out.push({ id: b.id, type: b.buildingType, recipe: at.room.recipe, W: at.room.W, D: at.room.D, rooms: (plan.rooms || []).map((r) => r.kind), vault: !!vault, vaultDoor: !!(vd && vd.fixed && plan.pieces.some((p) => p.role === 'vault door')), inVault, teller: plan.pieces.some((p) => p.role === 'teller line'), probs });
  }
  return out;
});
console.log('banks', got.length, JSON.stringify(got.slice(0, 6).map((g) => [g.type, g.recipe, g.W, g.D, g.rooms, g.inVault])));
const rooms = got.filter((g) => !g.none);
check('banking halls in the city', rooms.length >= 2, [...new Set(got.map((g) => g.type))]);
check('every banking hall is the bank recipe, with its teller line', rooms.every((g) => g.recipe === 'bank' && g.teller), rooms.filter((g) => !(g.recipe === 'bank' && g.teller)).map((g) => [g.type, g.recipe]));
check('no layout problems', rooms.every((g) => !g.probs.length), rooms.filter((g) => g.probs.length).map((g) => [g.type, g.probs]));
const vaults = rooms.filter((g) => g.vault);
check('a deep bank has the vault as its own room, its door standing open in the wall', vaults.length >= 1 && vaults.every((g) => g.vaultDoor), { vaults: vaults.length, without: vaults.filter((g) => !g.vaultDoor).map((g) => g.type) });
check('the vault holds safe deposit boxes and its shelving', vaults.every((g) => g.inVault.includes('deposit') && g.inVault.includes('shelf')), vaults.filter((g) => !(g.inVault.includes('deposit') && g.inVault.includes('shelf'))).map((g) => g.inVault));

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
    (out[k] || out.other).push({ type: b.buildingType, trade: b.resolved.trade || '', rooms: (plan.rooms || []).map((r) => r.kind), probs });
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

// walk in: from the street to the bank, into the hall behind the tellers facing the vault door,
// then through it into the vault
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
  const front = await W((id) => {
    const b = MB.doc.get('buildings', id), fd = b.resolved.frontDir, c = MB.poly.centroid(b.resolved.footprint);
    const dep = Math.max(...b.resolved.footprint.map((p) => (p[0] - c[0]) * fd[0] + (p[1] - c[1]) * fd[1]));
    return [c[0] + fd[0] * (dep + 5), c[1] + fd[1] * (dep + 5), Math.atan2(-fd[0], -fd[1])];
  }, v.id);
  await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); }, front);
  let cur = null;
  for (let i = 0; i < 80; i++) { await sleep(250); cur = await W(() => MB.interiorsLive.current()); if (cur && cur.recipe === 'bank') break; }
  check('the bank is built as you come near', cur && cur.recipe === 'bank', cur && { recipe: cur.recipe, pieces: cur.pieces });
  if (cur && cur.recipe === 'bank') {
    const at = await W(() => {
      const p = MB.interiorsLive.plan(), fr = MB.interiorsLive.frame();
      const vi = p.rooms.findIndex((r) => r.kind === 'vault');
      if (vi < 0) return null;
      const vz = p.rooms[vi].rect, d = p.doors.find((q) => q.kind === 'vault'), w = p.walls[d.wi], m = (x, y) => MB.interiors.toMap(fr, x, y, 0);
      // (the opening's middle: the piece's opening is off its middle toward its low end)
      return { yaw: Math.atan2(fr.n[0], fr.n[1]), aisle: m(d.x - 0.15, w.y0 - 2.0), inside: m(d.x - 0.15, w.y1 + 0.8), y1: w.y1, vz, fr, i: p.doors.indexOf(d) };
    });
    check('the live room has the vault', !!at, at);
    if (at) {
      const open0 = (await W(() => MB.interiorsLive.current().doors))[at.i];
      check('the vault door stands open (no leaf to swing)', open0 > 0.95, open0);
      await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, 0.05); }, [at.aisle[0], at.aisle[1], at.yaw]);
      await sleep(1500);
      await shot('gfx-bank-vault-door.png');
      await page.keyboard.down('w');
      await sleep(2600);
      await page.keyboard.up('w');
      await sleep(300);
      const me = await W(() => MB.walk.where()), f = at.fr;
      const ry = (me.x - f.o[0]) * f.n[0] + (me.y - f.o[1]) * f.n[1];
      check('walked through the vault door into the vault', ry > at.y1 + 0.2, { y: +ry.toFixed(2), wall: at.y1 });
      await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.2); }, [at.inside[0], at.inside[1], at.yaw]);
      await sleep(1200);
      await shot('gfx-bank-vault-inside.png');
    }
  }
  await W(() => MB.walk.stop());
}
await t.done();
