// The start screen: three big buttons on a new map (blank, random land, a real place), the pictures of land and what is made
// being the same land, New putting the choice over the map open, and the Random area tool filling a dragged box only.
import { boot, OUT } from './harness.mjs'; import path from 'node:path';
const t = await boot('start-screen'), { page, open, check } = t, W = (f, a) => page.evaluate(f, a), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (n) => (process.env.SHOTS ? page.screenshot({ path: path.join(OUT, n + '.png') }) : null), up = () => W(() => MB.startScreen.isOpen());
await open({ start: true });
check('a first visit opens on three big buttons, each with a picture', (await up()) && (await page.$$eval('.start-big', (l) => l.map((e) => e.dataset.start + e.querySelectorAll('svg').length).join())) === 'blank1,random1,real1'); await shot('start-1');
const mid = await page.$eval('.start-three', (e) => { const r = e.getBoundingClientRect(); return [(r.left + r.right) / 2 / innerWidth, (r.top + r.bottom) / 2 / innerHeight, r.width / innerWidth]; }); check('in the middle of the screen', Math.abs(mid[0] - 0.5) < 0.02 && Math.abs(mid[1] - 0.5) < 0.12 && mid[2] > 0.5, mid);
await page.$eval('#start-name', (e) => { e.value = 'Harbor town'; }); await page.click('[data-start=blank]'); await wait(300);
check('Blank map: the named map, empty, with the first steps beside it', !(await up()) && (await W(() => MB.doc.world.meta.name)) === 'Harbor town' && !(await W(() => MB.terrain.exists())) && (await page.$$('.start-step')).length === 3); await shot('start-steps');
await wait(900); await open({ start: true }); check('once answered, it does not come back on a reload', !(await up())); await wait(600);
await page.click('.start-step[data-step=biome]'); await wait(150); check('a step takes up its tool', (await W(() => MB.tools.current.id)) === 'biome'); await W(() => { MB.regionMenu.menu.close(); MB.tools.set('select'); });
// New, over a map with something on it
await W(() => MB.doc.transact('r', () => MB.roads.addRoad({ kind: 'free', x: -60, y: 0 }, { kind: 'free', x: 60, y: 0 }, null, 'residential-street')));
const pressNew = () => W(() => [...document.querySelectorAll('#topbar .btn')].find((b) => b.textContent === 'New').click());
await pressNew(); await wait(100); check('New asks the same, and warns of a map never saved', (await up()) && !!(await page.$('.start-inner .warn'))); await page.keyboard.press('Escape'); await wait(80); check('Esc goes back to the map, untouched', !(await up()) && (await W(() => MB.doc.list('roads.segments').length)) === 1);
await pressNew(); await page.click('[data-start=random]'); await wait(500); check('random land: nine kinds, each with a picture of its own', new Set(await page.$$eval('.land-card img', (l) => l.map((e) => e.src))).size === 9); await shot('start-land');
await page.click('.land-card[data-preset=island]'); await wait(300); const one = await page.$eval('.land-big', (c) => c.toDataURL()); await page.click('.land-shuffle'); await wait(300); const two = await page.$eval('.land-big', (c) => c.toDataURL()); check('Shuffle offers another', one !== two); await shot('start-island');
const seen = await page.$eval('.land-big', (c) => { const x = c.getContext('2d').getImageData(0, 0, 256, 256).data, o = []; for (let j = 8; j < 256; j += 16) for (let i = 8; i < 256; i += 16) { const k = (j * 256 + i) * 4; o.push(x[k + 2] > x[k] + 15 ? 0 : 1); } return o; });
await page.click('.land-go'); await page.waitForFunction(() => !MB.startScreen.isOpen() && MB.terrain.exists(), { timeout: 60000 }); await wait(500);
const made = await W(() => { const e = MB.terrain.extent(), w = (e[2] - e[0]) / 255, o = []; for (let j = 8; j < 256; j += 16) for (let i = 8; i < 256; i += 16) { const x = e[0] + i * w, y = e[3] - j * w; o.push(MB.terrain.heightAt(x, y) < MB.terrain.seaLevel() || MB.doc.list('water').some((q) => MB.geom.pointInPoly(q.polygon, x, y)) ? 0 : 1); } return o; });
const same = seen.filter((v, i) => v === made[i]).length / seen.length; check('the land made is the land shown', same > 0.93, same); check('on a new map', (await W(() => MB.doc.list('roads.segments').length)) === 0); await shot('start-made');
// a real place, left without choosing
await pressNew(); await page.click('[data-start=real]'); await page.waitForSelector('.picker'); await page.keyboard.press('Escape'); await wait(100); check('leaving the real-place picker comes back to the choice', await up()); await page.click('[data-start=blank]'); await wait(200);
// the Random area tool: a box, and only the box
await page.click('.tool[data-tab=land]'); await wait(60); const tab = await page.$$eval('#tabstrip .subtool', (l) => l.map((e) => e.innerText.trim())); check('Land offers a random area', tab.includes('Random area') && !tab.includes('Generate'), tab); await page.click('.subtool[data-tool=generate]'); await wait(200);
await W(() => { MB.view.cam.x = 0; MB.view.cam.y = 0; MB.view.cam.zoom = 0.5; MB.view.request(); }); check('no box yet, nothing to make', !(await page.$('#inspector .btn.primary')));
await t.drag(-400, -200, 300, 300); await wait(300); check('dragging draws the box', (await W(() => (MB.landgen.area || []).length)) === 4); await page.click('#inspector .land-card[data-preset=mountains]'); await wait(300); await shot('area-box');
const h0 = await W(() => MB.terrain.heightAt(700, 700)); await page.click('#inspector .btn.primary'); await wait(1500); const z = await W(() => ({ out: MB.terrain.heightAt(700, 700), edge: MB.terrain.heightAt(-402, 0), top: Math.max(...[...Array(400)].map((_, i) => MB.terrain.heightAt(-380 + (i % 20) * 34, -180 + Math.floor(i / 20) * 23))) }));
check('the box has mountains and the rest of the ground is as it was', z.out === h0 && Math.abs(z.edge - h0) < 0.5 && z.top > h0 + 15, z); await shot('area-made');
await W(() => MB.doc.undo()); await wait(300); const back = await W(() => (MB.terrain.exists() ? MB.terrain.heightAt(0, 0) : null)); check('one undo takes it back', back === null || back === h0, back);
await t.done();
