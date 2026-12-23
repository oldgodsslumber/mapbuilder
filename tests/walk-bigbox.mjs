// Walk into a big box (BIGBOX_PLAN.md): built only at its walls, the vestibule an airlock
// (the world hidden deep inside), frame times. MB_HEADED=1 for real frame rates.
import { boot } from './harness.mjs';
const t = await boot('walk-bigbox');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  const w = MB.doc.newWorld('bigbox walk'); w.meta.baseBiome = 'suburban-midwest'; MB.doc.load(w);
  MB.doc.transact('map', () => { MB.roads.addRoad({ kind: 'free', x: -300, y: 0 }, { kind: 'free', x: 300, y: 0 }, null, 'arterial'); });
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'high', { biome: 'suburban-midwest' }); });
});
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
for (const x of [-200, 0, 200]) { await W((x) => MB.view3d.lookAt(x, 0, 300, 0, -60), x); await settle(); }
const tg = await W(() => {
  for (const b of MB.doc.list('buildings')) {
    const ty = MB.buildings.type(b.buildingType) || {};
    if (MB.buildings.character(ty) !== 'bigbox') continue;
    const wins = MB.view3d.buildingWins(b.id), fd = b.resolved.frontDir;
    const door = wins.filter((w) => w.h >= 2 && w.nx * fd[0] + w.ny * fd[1] > 0.9).sort((p, q) => p.z - q.z || q.w - p.w)[0];
    if (door) return { id: b.id, type: b.buildingType, x: door.x, y: door.y, nx: door.nx, ny: door.ny };
  }
  return { types: [...new Set(MB.doc.list('buildings').map((b) => b.buildingType))] };
});
check('a big box on the street', tg.id, tg);
if (!tg.id) { await t.done(); process.exit(0); }
await W(() => { MB.walk.spawnScooter = false; });
await page.click('#v3-walk');
for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const box = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.8]; });
await page.mouse.move(box[0], box[1]); await sleep(400); await page.mouse.click(box[0], box[1]); await sleep(1200);
await W(() => MB.walk.setView('first'));
const yaw = Math.atan2(-tg.nx, -tg.ny);
const go = async (k, wait = 1600) => { await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); }, [tg.x + tg.nx * k, tg.y + tg.ny * k, yaw]); await sleep(wait); };
// 12 m out: nothing built yet
await go(12, 2500);
check('12 m out: no room built yet', !(await W(() => MB.interiorsLive.current())));
await go(3, 0);
let cur = null;
for (let i = 0; i < 80; i++) { await sleep(250); cur = await W(() => MB.interiorsLive.current()); if (cur) break; }
check('at the door: the store built', cur && cur.recipe === 'bigbox', cur && { recipe: cur.recipe, pieces: cur.pieces });
{ const fd = await W(() => { const fr = MB.interiorsLive.frame(), r = MB.interiorsLive.current().room, p = MB.interiors.toMap(fr, r.door.x, 0, 0); return { x: p[0], y: p[1], nx: -fr.n[0], ny: -fr.n[1], vest: MB.interiorsLive.plan().vestibule, W: r.W, D: r.D, dx: r.door.x }; });
  console.log('shell door', tg.x, tg.y, 'plan door', JSON.stringify(fd)); Object.assign(tg, fd); }
console.log('build', await W(() => JSON.stringify({ ms: MB.interiorsLive.lastBuildMs, longest: MB.interiorsLive.longest, slow: MB.interiorsLive.slow })));
await sleep(1500);
await shot('gfx-bb-outside.png');
await go(-1.5); // in the vestibule
check('in the vestibule: the world still drawn', !(await W(() => MB.view3d.worldHidden())));
await shot('gfx-bb-vestibule.png');
await go(-9, 2500);
check('9 m in: the world hidden', await W(() => MB.view3d.worldHidden()));
await shot('gfx-bb-inside.png');
// frame times inside, turning round
const ft = await W(async () => { const T = []; let last = performance.now(); for (let i = 0; i < 90; i++) { await new Promise((r) => requestAnimationFrame(r)); const n = performance.now(); T.push(n - last); last = n; MB.walk.look(i * 0.07, -0.05); } T.sort((a, b) => a - b); return { med: +T[45].toFixed(1), p90: +T[81].toFixed(1), calls: MB.view3d.walkHost().renderer.info.render.calls }; });
console.log('inside, world hidden', JSON.stringify(ft));
await W(() => MB.view3d.setWorldHidden(false));
const ft2 = await W(async () => { const T = []; let last = performance.now(); for (let i = 0; i < 90; i++) { await new Promise((r) => requestAnimationFrame(r)); const n = performance.now(); T.push(n - last); last = n; MB.walk.look(i * 0.07, -0.05); } T.sort((a, b) => a - b); return { med: +T[45].toFixed(1), p90: +T[81].toFixed(1), calls: MB.view3d.walkHost().renderer.info.render.calls }; });
console.log('inside, world drawn', JSON.stringify(ft2));
await go(-9, 800);
await go(-1.5, 1200);
check('back in the vestibule: the world drawn again', !(await W(() => MB.view3d.worldHidden())));
await go(14, 2500);
check('walked away: the store let go', !(await W(() => MB.interiorsLive.current())));
check('walked away: the world drawn', !(await W(() => MB.view3d.worldHidden())));
await t.done();
