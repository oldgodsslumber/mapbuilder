// What a store costs to draw from inside, in this folder's version of the app: run in two folders to compare them.
//   node tests/store-speed.mjs <bigbox|a building type's name, part of it> [low|medium|high]
import { boot } from './harness.mjs';
const WANT = process.argv[2] || 'bigbox', DENS = process.argv[3] || 'high', t = await boot('store-speed' + (process.env.GFX || ''));
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W((DENS) => {
  const w = MB.doc.newWorld('bigbox walk'); w.meta.baseBiome = 'suburban-midwest'; MB.doc.load(w);
  MB.doc.transact('map', () => { MB.roads.addRoad({ kind: 'free', x: -300, y: 0 }, { kind: 'free', x: 300, y: 0 }, null, 'arterial'); });
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', DENS, { biome: 'suburban-midwest' }); });
}, DENS);
await W((l) => l && MB.gfx && MB.gfx.use(l), process.env.GFX || ''); await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(14));
for (const x of [-200, 0, 200]) { await W((x) => MB.view3d.lookAt(x, 0, 300, 0, -60), x); await settle(); }
const tg = await W((WANT) => {
  for (const b of MB.doc.list('buildings')) {
    const ty = MB.buildings.type(b.buildingType) || {};
    if (MB.buildings.character(ty) !== WANT && !b.buildingType.includes(WANT)) continue;
    const wins = MB.view3d.buildingWins(b.id), fd = b.resolved.frontDir;
    const door = wins.filter((w) => w.h >= 2 && w.nx * fd[0] + w.ny * fd[1] > 0.9).sort((p, q) => p.z - q.z || q.w - p.w)[0];
    if (door) return { id: b.id, type: b.buildingType, x: door.x, y: door.y, nx: door.nx, ny: door.ny };
  }
  return { types: [...new Set(MB.doc.list('buildings').map((b) => b.buildingType))] };
}, WANT);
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
check('at the door: the store built', !!cur, cur && { recipe: cur.recipe, pieces: cur.pieces });
{ const fd = await W(() => { const fr = MB.interiorsLive.frame(), r = MB.interiorsLive.current().room, p = MB.interiors.toMap(fr, r.door.x, 0, 0); return { x: p[0], y: p[1], nx: -fr.n[0], ny: -fr.n[1], vest: MB.interiorsLive.plan().vestibule, W: r.W, D: r.D, dx: r.door.x }; });
  console.log('shell door', tg.x, tg.y, 'plan door', JSON.stringify(fd)); Object.assign(tg, fd); }
console.log('build', await W(() => JSON.stringify({ ms: MB.interiorsLive.lastBuildMs, longest: MB.interiorsLive.longest, slow: MB.interiorsLive.slow })));
await go(-9, 6000);
for (let i = 0; i < 40; i++) { if (await W(() => !MB.interiorsLive.busy || !(typeof MB.interiorsLive.busy === 'function' ? MB.interiorsLive.busy() : MB.interiorsLive.busy))) break; await sleep(400); }
// (drawn and waited for, pixel read back: the graphics card's own time, not the screen's rate)
const r = await W(async () => {
  const { renderer, scene, camera } = MB.view3d.walkHost(), gl = renderer.getContext(), px = new Uint8Array(4), out = { views: [], calls: 0, tris: 0 };
  for (let k = 0; k < 8; k++) {
    MB.walk.look((k * Math.PI) / 4, -0.05); await new Promise((q) => setTimeout(q, 350));
    const T = []; for (let i = 0; i < 14; i++) { const a = performance.now(); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); T.push(performance.now() - a); }
    out.views.push(+T.sort((a, b) => a - b)[7].toFixed(1)); out.calls = Math.max(out.calls, renderer.info.render.calls); out.tris = Math.max(out.tris, renderer.info.render.triangles);
  }
  out.gpu = (() => { const e = gl.getExtension('WEBGL_debug_renderer_info'); return e && gl.getParameter(e.UNMASKED_RENDERER_WEBGL); })();
  return out;
});
console.log('SPEED', tg.type, JSON.stringify(r)); await shot('store-speed-' + WANT + (process.env.GFX || '') + '.png');
await t.done();
