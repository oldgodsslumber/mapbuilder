// The Graphics button of the 3D view (js/graphics.js): four levels by picture, each thing by itself under Advanced, kept on
// this computer and not in the map; what each level draws; a level picked by timing. SHOTS=1 keeps pictures.
import { boot, OUT } from './harness.mjs'; import path from 'node:path';
const t = await boot('graphics-menu'), { page, open, check } = t, W = (f, a) => page.evaluate(f, a), wait = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready);
const shot = (n) => (process.env.SHOTS ? page.screenshot({ path: path.join(OUT, n + '.png') }) : null);
await page.setViewport({ width: 1500, height: 900 });
await W(async () => {
  document.getElementById('modal-root').replaceChildren();
  const D = MB.doc, w = D.newWorld('gfx'); w.meta.baseBiome = 'coastal-new-england'; D.load(w);
  D.transact('map', () => MB.roads.addRoad({ kind: 'free', x: -130, y: 0 }, { kind: 'free', x: 130, y: 0 }, null, 'residential'));
  D.transact('zones', () => { for (const g of D.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(g.id, side, side > 0 ? 'residential' : 'commercial', 'low', { biome: 'coastal-new-england' }); });
  await MB.view3d.setMode('full'); MB.view3d.lookAt(0, 0, 90, 30, -22);
  await MB.view3d.settled(30000);
});
const isOpen = () => W(() => !!document.querySelector('#gfx-menu:not([hidden])')), text = () => page.$eval('#v3-graphics', (e) => e.textContent);
check('one button stands for the two older ones', await W(() => {
  const l = [...document.querySelectorAll('.v3-bar .chip')].map((e) => e.textContent);
  return l.filter((x) => /^Graphics/.test(x)).length === 1 && !l.some((x) => /Better GFX|^Shadows/.test(x));
}));
await page.hover('#v3-graphics'); await wait(300);
check('pointing at it opens nothing', !(await isOpen()));
await page.click('#v3-graphics'); await wait(100);
check('a click opens four levels, each with a picture of its own', (await isOpen()) && (await W(() => {
  const l = [...document.querySelectorAll('.gfx-card')];
  return l.length === 4 && new Set(l.map((e) => e.querySelector('svg').outerHTML)).size === 4;
})));
await shot('graphics-menu');
const lit = {};
for (const l of ['low', 'medium', 'high', 'ultra']) {
  await page.click(`.gfx-card[data-level=${l}]`);
  await W(() => MB.view3d.settled(20000)); await wait(500);
  lit[l] = await W(() => {
    const V = MB.view3d, c = document.querySelector('.v3-canvas');
    V.timeDraw(2);
    return { on: document.querySelector('.gfx-card.on').dataset.level, wide: c.width / c.clientWidth, corners: V.look.quality, shadows: MB.gfx.shadows(), trees: MB.closeup.on && MB.closeup.radius, tris: V.stats.tris };
  });
  await W(() => MB.gfx.menu.close()); await shot('graphics-' + l); await W(() => MB.gfx.menu.open());
}
console.log(JSON.stringify(lit));
check('each card is lit when picked', Object.entries(lit).every(([k, v]) => v.on === k), lit);
check('Low draws fewer pixels', lit.low.wide < 0.75 && lit.high.wide >= 0.99, lit);
check('shadows from Medium on, corner shading from High on', !lit.low.shadows && lit.medium.shadows && lit.medium.corners === 'low' && lit.high.corners === 'high' && lit.ultra.corners === 'high', lit);
check('real trees reach farther with each level', lit.low.trees === false && lit.medium.trees === 50 && lit.high.trees === 80 && lit.ultra.trees === 200, lit);
check('each level draws more than the one below', lit.low.tris < lit.medium.tris && lit.medium.tris < lit.high.tris && lit.high.tris <= lit.ultra.tris, lit);
await page.click('.gfx-card[data-level=high]'); await page.click('#gfx-more'); await wait(100); await shot('graphics-advanced');
check('Advanced shows six rows', (await page.$$('.gfx-row')).length === 6);
check('the menu is on the screen', await page.$eval('#gfx-menu', (e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
await page.click('.gfx-row[data-row=cap] [data-value="30"]');
check('a frame rate limit goes with any level', await W(() => MB.gfx.levelNow() === 'high' && MB.gfx.s.cap === 30));
const rate = await W(async () => {
  const V = MB.view3d, awake = setInterval(() => V.wake(), 50);
  await new Promise((r) => setTimeout(r, 300));
  const n = V.stats.draws, t0 = performance.now();
  await new Promise((r) => setTimeout(r, 2000));
  clearInterval(awake);
  return ((V.stats.draws - n) * 1000) / (performance.now() - t0);
});
check('and is kept to', rate > 5 && rate < 33, rate);
await page.click('.gfx-row[data-row=shadows] [data-value=off]'); await wait(100);
check('one thing changed makes it Custom', /Custom/.test(await text()) && !(await page.$('.gfx-card.on')));
check('the older call still turns shadows on', await W(() => { MB.view3d.setQuality('high'); return MB.gfx.s.shadows === 'full' && MB.view3d.look.quality === 'high'; }));
await page.keyboard.press('Escape'); await wait(80);
check('Esc closes it', !(await isOpen()));
const got = await W(() => MB.gfx.auto());
check('Pick for me picks a level and says so', ['low', 'medium', 'high'].includes(got) && (await W(() => /Graphics set to/.test(document.getElementById('toasts').textContent))), { got, times: await W(() => MB.gfx.times) });
console.log('picked', got, JSON.stringify(await W(() => MB.gfx.times)));
await W(() => MB.gfx.use('medium'));
check('nothing of it is in the map', !(await W(() => JSON.stringify(MB.doc.world))).includes('"shadows"'));
await open();
check('the level is kept on this computer', await W(() => MB.gfx.levelNow() === 'medium' && MB.gfx.chosen));
await W(() => {
  localStorage.setItem('mb.gfx', 'null'); localStorage.setItem('mb.close', '1'); localStorage.setItem('mb.close.radius', '120');
  localStorage.setItem('mb.v3.look', JSON.stringify({ quality: 'low' }));
});
await open();
check('what the older buttons were left at is carried over', await W(() => MB.gfx.s.trees === 120 && MB.gfx.s.shadows === 'off' && MB.closeup.on && MB.closeup.radius === 120 && MB.view3d.look.quality === 'low'));
await t.done();
