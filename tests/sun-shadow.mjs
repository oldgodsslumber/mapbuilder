// The sun's shadows kept (js/sun-shadow.js): walking a street the town's are drawn a few times a second and the walker's
// every frame; the picture is the one with everything drawn each frame; a house taken away takes its shadow along.
import fs from 'node:fs';
import { boot } from './harness.mjs';
const t = await boot('sun-shadow');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  const w = MB.doc.newWorld('rooms'); w.meta.baseBiome = 'northeast-colonial'; MB.doc.load(w);
  MB.doc.transact('map', () => MB.roads.addRoad({ kind: 'free', x: -70, y: 0 }, { kind: 'free', x: 70, y: 0 }, null, 'residential'));
  MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'medium', { biome: 'northeast-colonial' }); });
});
await W(() => MB.view3d.setMode('full'));
const settle = async () => { for (let i = 0; i < 120; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } };
await settle();
await W(async () => { if (MB.roomBake) await MB.roomBake.all(); });
await W(() => MB.view3d.lookAt(-40, 0, 60, 0, -50)); await sleep(800); await settle();
await W(() => { MB.walk.spawnScooter = false; }); await page.click('#v3-walk');
for (let i = 0; i < 40; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const bx = await W(() => { const c = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height * 0.8]; });
await page.mouse.move(bx[0], bx[1]); await sleep(400); await page.mouse.click(bx[0], bx[1]); await sleep(1200);
await W(() => {
  MB.view3d.setHour && MB.view3d.setHour(15); MB.walk.goTo(0, 0);
  const V3 = MB.view3d, h = V3.walkHost(), R = h.renderer, SH = MB.sunShadow; let town = 0;
  // the picture as it stands now, the sun's shadows kept or all of them drawn
  window.pic = (kept) => { const was = SH.enabled; SH.enabled = kept; R.setRenderTarget(null); R.render(h.scene, h.camera); SH.enabled = was; const s = R.domElement, c = document.createElement('canvas'); c.width = 900; c.height = Math.round((900 * s.height) / s.width); const x = c.getContext('2d'); x.drawImage(s, 0, 0, c.width, c.height); return { d: x.getImageData(0, 0, c.width, c.height).data, url: c.toDataURL('image/jpeg', 0.9) }; };
  window.off = (a, b) => { let s = 0, f = 0; for (let i = 0; i < a.d.length; i += 4) { const e = Math.max(Math.abs(a.d[i] - b.d[i]), Math.abs(a.d[i + 1] - b.d[i + 1]), Math.abs(a.d[i + 2] - b.d[i + 2])); s += e; if (e > 24) f++; } return [+((s * 4) / a.d.length).toFixed(3), +((f * 400) / a.d.length).toFixed(3)]; };
  window.frame = () => new Promise((r) => requestAnimationFrame(() => r()));
});
await sleep(1500);
// the hour the walker stands in the sun at, its own shadow on the road: gone when it casts none, kept or not
const own = await W(async () => {
  const SH = MB.sunShadow, cast = (on) => SH.movers.forEach((m) => m.traverse((o) => { if (on) { if (o.userData.cast0) o.castShadow = true; } else { o.userData.cast0 = o.castShadow; o.castShadow = false; } })), out = [];
  for (const h of [12, 11, 13, 10, 14, 9, 15]) {
    MB.view3d.setHour(h); for (let i = 0; i < 30; i++) await frame();
    const a = pic(true), b = pic(false); cast(false); const c = pic(true), d = pic(false); cast(true);
    out.push({ hour: h, same: off(a, b), kept: off(a, c)[1], all: off(b, d)[1] });
    if (out[out.length - 1].all > 0.1) break;
  }
  return out;
});
check('the walker has its own shadow in the sun, the same one', own.at(-1).all > 0.1 && Math.abs(own.at(-1).kept - own.at(-1).all) < 0.02 && own.every((q) => q.same[0] < 0.25 && q.same[1] < 0.15), own);
// walked along, a step a frame, compared now and then
const r = await W(async () => {
  const SH = MB.sunShadow, s0 = Object.assign({}, SH.stats), t0 = performance.now(); let n = 0; const offs = []; window.PAIR = null;
  while (performance.now() - t0 < 5000) { await frame(); n++; const x = ((performance.now() - t0) / 1000) * 1.5; MB.walk.goTo(x, 0, null, null, false, true); }
  const sec = (performance.now() - t0) / 1000, town = SH.stats.town - s0.town, laid = SH.stats.laid - s0.laid;
  for (let i = 0; i < 6; i++) { for (let k = 0; k < 7; k++) { await frame(); MB.walk.goTo(8 + i * 1.3 + k * 0.1, 0, null, null, false, true); } await frame(); const a = pic(true), b = pic(false), c = pic(false), q = off(a, b); offs.push([...q, ...off(b, c)]); if (!PAIR || q[0] > PAIR.q) window.PAIR = { q: q[0], a: a.url, b: b.url }; await frame(); }
  return { frames: n, perSecond: { frames: +(n / sec).toFixed(1), town: +(town / sec).toFixed(1), walker: +(laid / sec).toFixed(1) }, offs };
});
console.log(JSON.stringify(r));
check('the town\'s shadows drawn a few times a second, the walker\'s every frame', r.perSecond.town < 12 && r.perSecond.town > 2 && r.perSecond.walker > r.perSecond.frames * 0.9, r.perSecond);
const bad = r.offs.filter((q) => q[0] > 0.25 || q[1] > 0.15);
if (bad.length || process.env.MB_SHOTS) { fs.mkdirSync('tests/out', { recursive: true }); for (const k of ['a', 'b']) fs.writeFileSync(`tests/out/sun-shadow-${k === 'a' ? 'kept' : 'all'}.jpg`, Buffer.from((await W((k) => PAIR[k], k)).split(',')[1], 'base64')); }
check('the same picture as with all of it drawn', !bad.length, r.offs);
// a house gone
const g = await W(async () => {
  await frame(); const before = pic(true), b = MB.doc.list('buildings').map((q) => [q, Math.hypot(q.resolved.footprint[0][0] - 20, q.resolved.footprint[0][1])]).sort((p, q) => p[1] - q[1])[0][0];
  MB.doc.transact('gone', () => MB.doc.remove('buildings', b.id)); for (let i = 0; i < 200; i++) { await new Promise((r) => setTimeout(r, 50)); if (i > 20 && !MB.view3d.pending()) break; } for (let i = 0; i < 40; i++) await frame();
  const a = pic(true), c = pic(false); return { same: off(a, c), changed: off(before, a) };
});
check('a house taken away takes its shadow along', g.same[0] < 0.25 && g.same[1] < 0.15, g);
await t.done();
