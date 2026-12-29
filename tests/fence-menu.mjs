// The Fence button: its menu by click, four kinds, a picture of every style, only the styles of the region the map is in
// until Show all, and a pick arming the tool that then draws that style. SHOTS=1 keeps pictures.
import { boot, OUT } from './harness.mjs'; import path from 'node:path';
const t = await boot('fence-menu'), { page, open, check } = t, W = (f, a) => page.evaluate(f, a), wait = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready);
const shot = (n) => (process.env.SHOTS ? page.screenshot({ path: path.join(OUT, n + '.png') }) : null);
const start = (biome) => W((biome) => { document.querySelectorAll('#modal-root > *').forEach((e) => e.remove()); const D = MB.doc, w = D.newWorld('fences'); w.meta.baseBiome = biome; D.load(w); Object.assign(MB.tools.opts, { fenceAll: false, fenceRecent: [], fenceStyle: 'picket' }); MB.tools.set('select'); }, biome);
const BTN = '.subtool[data-tool=fence]', openNow = () => W(() => !!document.querySelector('#fence-menu:not([hidden])')), styles = () => page.$$eval('.pick-style', (l) => l.map((e) => e.dataset.style));
const kind = async (k) => { await page.click(`.pick-kind[data-kind=${k}]`); await wait(60); return styles(); };
await start('coastal-new-england'); await W(() => MB.tools.set('fence')); await wait(80);
await page.hover(BTN); await wait(400); check('pointing at the button opens nothing', !(await openNow()));
await page.click(BTN); await wait(80); check('a click opens four kinds', (await page.$$eval('.pick-kind', (l) => l.map((e) => e.innerText.trim()).join())) === 'Fence,Wall,Hedge,Barrier');
const seen = {}; for (const k of ['Fences', 'Walls', 'Hedges', 'Barriers']) { seen[k] = await kind(k); await shot('fence-' + k); }
const all = Object.values(seen).flat(); check('New England is offered no Japanese style', all.length > 8 && !all.some((s) => /alumin|bamboo|hana|coral|hinpun|temple|kuroita|ikegaki|hibiscus|base-fence|oven|flood/.test(s)), all);
const on = () => page.$eval('#fence-menu', (e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; });
check('the menu is on the screen', await on());
await kind('Walls'); await page.click('.pick-all'); await wait(80); const every = await styles(), want = await W(() => MB.fences.TYPES.filter((t) => t.group === 'Walls' && !t.shelf).length); check('Show all brings the rest', every.length === want && every.length > seen.Walls.length, [seen.Walls.length, every.length, want]); check('and still fits', await on()); await shot('fence-all');
const total = []; for (const k of ['Fences', 'Walls', 'Hedges', 'Barriers']) total.push(...(await kind(k))); check('every style is under one kind', total.length === new Set(total).size && total.length === (await W(() => MB.fences.TYPES.length)), total.length);
const pics = await W(() => MB.fences.TYPES.map((t) => [t.id, MB.fences.picture(t)])); check('each has a picture of its own', new Set(pics.map((p) => p[1])).size === pics.length && pics.every((p) => !/NaN|undefined/.test(p[1])), pics.filter((p) => /NaN|undefined/.test(p[1])).map((p) => p[0]));
await page.click('.pick-all'); await kind('Fences'); await page.click('.pick-style[data-style=split-rail]'); await wait(100);
check('a pick closes the menu and arms the tool', !(await openNow()) && (await W(() => MB.tools.current.id + ' ' + MB.tools.opts.fenceStyle)) === 'fence split-rail');
await W(() => { MB.view.cam = { x: 0, y: 0, zoom: 4 }; MB.view.request(); }); const c = await page.$eval('canvas', (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
await page.mouse.click(c[0] - 120, c[1] - 60); await page.mouse.click(c[0] + 80, c[1] - 60); await page.keyboard.press('Enter'); await wait(100); check('and draws it', (await W(() => MB.doc.list('fences').map((f) => f.style).join())) === 'split-rail');
await page.click(BTN); await wait(80); check('the button opens on the kind in use, the last used first', (await styles())[0] === 'split-rail'); await page.click(BTN); await wait(60); check('a second click closes it', !(await openNow()));
await page.click(BTN); await wait(60); await page.keyboard.press('Escape'); await wait(60); check('Esc closes it', !(await openNow()));
await page.click(BTN); await kind('Walls'); await page.click('.pick-style[data-style=brick-wall]'); await wait(100); const bar = await page.$$eval('#subbar .chip', (l) => l.map((e) => e.textContent)); check('the bar has the style and those used lately', bar.length === 2 && /Brick wall/.test(bar[0]) && /Split rail/.test(bar[1]), bar); await shot('fence-bar');
await start('oki-town'); await W(() => MB.tools.set('fence')); await wait(80); await page.click(BTN); await wait(60); const oki = { f: await kind('Fences'), w: await kind('Walls'), h: await kind('Hedges') }; await kind('Walls'); await shot('fence-oki'); check('Okinawa has its own', oki.w.includes('hana-block-wall') && oki.f.includes('base-fence') && oki.h.includes('hedge-hibiscus') && !oki.f.includes('split-rail'), oki);
const short = await W(() => { const D = MB.doc, F = MB.fences, bad = []; for (const b of D.list('styleLibrary.biomes')) for (const g of ['Fences', 'Walls', 'Hedges', 'Barriers']) if (!F.TYPES.some((t) => (t.shelf || t.group) === g && F.here(t, b.id))) bad.push(b.id + ' ' + g); return bad; }); check('no region has an empty kind', !short.length, short);
await t.done();
