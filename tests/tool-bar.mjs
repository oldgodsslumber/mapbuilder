// The bottom bar: few buttons, every tool still behind one of them, each reached by click, nothing off the screen for any of
// them; and the top bar with the designers under one button. SHOTS=1 keeps pictures.
import { boot, OUT } from './harness.mjs'; import path from 'node:path';
const t = await boot('tool-bar'), { page, open, check } = t, W = (f, a) => page.evaluate(f, a), wait = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready); await W(() => { document.querySelectorAll('#modal-root > *').forEach((e) => e.remove()); MB.doc.load(MB.doc.newWorld('bar')); MB.tools.set('select'); }); await wait(150);
const shot = (n) => (process.env.SHOTS ? page.screenshot({ path: path.join(OUT, n + '.png') }) : null);
const bar = await page.$$eval('#toolbar .tool span', (l) => l.map((e) => e.textContent)); check('a dozen buttons at most', bar.length <= 12, bar);
const ids = await W(() => MB.tools.list.map((q) => q.id)), tabs = await W(() => MB.ui.TABS), off = [], lost = [], open_ = [];
for (const id of ids) {
  const tab = Object.keys(tabs).find((k) => tabs[k].tools.includes(id)); await W(() => MB.tools.set('select')); await wait(30);
  await page.click(tab ? `.tool[data-tab=${tab}]` : `.tool[data-tool=${id}]`); await wait(60); if (tab && (await W(() => MB.tools.current.id)) !== id) { await page.click(`.subtool[data-tool=${id}]`); await wait(80); }
  if ((await W(() => MB.tools.current.id)) !== id) lost.push(id);
  const s = await W(() => { const m = [...document.querySelectorAll('.pick-menu:not([hidden])')], out = []; for (const e of [...document.querySelectorAll('#subbar:not([hidden]),#tabstrip:not([hidden]),#toolbar'), ...m]) { const r = e.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) out.push(e.id + ' off the screen'); for (const k of e.querySelectorAll(':scope > .group > *, :scope > button')) { const q = k.getBoundingClientRect(); if (q.left < r.left - 1 || q.right > r.right + 1) out.push(e.id + ': ' + k.textContent.slice(0, 20)); } } return { menus: m.map((e) => e.id), out }; });
  if (s.out.length) off.push([id, ...s.out.slice(0, 4)]); if (s.menus.length) open_.push(id + ':' + s.menus.join('+')); if (process.env.SHOTS && ['building', 'greenery', 'fence', 'reference', 'select'].includes(id)) await shot('bar-' + id);
}
check('every tool is reached by its buttons', !lost.length, lost); check('nothing runs off the bars or the screen', !off.length, off); check('one menu at a time, over the tools that have one', open_.join() === 'road:road-menu,greenery:woods-menu,fence:fence-menu,surface:surface-menu,building:build-menu,biome:region-menu,civic:civic-menu,roadside:roadside-menu' || (open_.length === 8 && open_.every((o) => !o.includes('+'))), open_);
await W(() => MB.tools.set('fence')); await wait(60); await page.click('.tool[data-tab=outdoors]'); await wait(80); await page.click('.tool[data-tool=select]'); await wait(80); check('another tool puts the menu away', !(await page.$('.pick-menu:not([hidden])')));
const top = await W(() => { const b = document.getElementById('topbar'), r = b.getBoundingClientRect(); return [...b.querySelectorAll('button')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > r.right).map((e) => e.textContent); }); check('the top bar fits', !top.length, top);
await page.click('#design-btn'); await wait(60); const d = await page.$$eval('.drop-list:not([hidden]) .btn', (l) => l.map((e) => e.textContent)); check('Design holds the three designers', d.length === 3, d); await shot('bar-design'); await page.click('#vehicle-designer-btn'); await wait(500); check('and opens one', await W(() => MB.ui.modalOpen()) && !(await page.$('.drop-list:not([hidden])')));
await t.done();
