// The Region button: a menu by click, country, region, then the region's neighborhoods, each with a picture and a paragraph
// of its own; painting an area and the whole map, buildings following and undo putting them back. SHOTS=1 keeps pictures.
import { boot, OUT } from './harness.mjs'; import path from 'node:path'; import fs from 'node:fs';
const t = await boot('region-menu'), { page, open, check } = t, W = (f, a) => page.evaluate(f, a), wait = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready);
const shot = (n) => (process.env.SHOTS ? page.screenshot({ path: path.join(OUT, n + '.png') }) : null);
const openNow = () => W(() => !!document.querySelector('#region-menu:not([hidden])')), BTN = '.tool[data-tool=biome]', cards = () => page.$$eval('.region-card', (l) => l.map((e) => e.dataset.pack));
await W(() => { document.querySelectorAll('#modal-root > *').forEach((e) => e.remove()); const D = MB.doc, w = D.newWorld('regions'); w.meta.baseBiome = 'coastal-new-england'; D.load(w); Object.assign(MB.tools.opts, { regionSteps: true, regionPicked: false }); });
const lib = await W(() => { const M = MB.regionMenu, G = MB.defaults.packGroups(MB.doc.list('styleLibrary.biomes')); return { ids: G.flatMap((g) => g.packs.map((p) => p.biome.id)), notes: M.NOTES, areas: G.map((g) => g.country + '|' + g.region), lines: Object.keys(M.REGIONS) }; });
const said = Object.values(lib.notes); check('every neighborhood has a paragraph of its own, and no paragraph is left over', lib.ids.every((id) => (lib.notes[id] || '').length > 80) && said.length === lib.ids.length && new Set(said).size === said.length, lib.ids.filter((id) => !lib.notes[id]));
check('every region has a line', lib.areas.every((a) => lib.lines.includes(a)) && lib.lines.length === lib.areas.length, lib.areas);
const dir = path.join(OUT, '../../assets/regions'), pics = lib.ids.map((id) => { try { return fs.readFileSync(path.join(dir, id + '.jpg')); } catch (e) { return null; } });
check('and a picture of its own, all under 3 MB together', pics.every(Boolean) && new Set(pics.map((p) => p && p.toString('base64'))).size === pics.length && pics.reduce((n, p) => n + (p ? p.length : 0), 0) < 3e6, lib.ids.filter((id, i) => !pics[i]));
await page.hover(BTN); await wait(300); check('pointing at the button opens nothing', !(await openNow()));
await page.click(BTN); await wait(150); check('a click opens it on the region the map is in', (await openNow()) && (await page.$eval('.region-card.on', (e) => e.dataset.pack)) === 'coastal-new-england' && (await page.$eval('.region-area.on', (e) => e.dataset.area)) === 'New England' && (await cards()).length === 5, await cards()); await wait(300); await shot('region-ne');
const on = () => page.$eval('#region-menu', (e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }), seen = [], off = [];
for (const land of ['United States', 'Japan']) {
  await page.click(`[data-land="${land}"]`); await wait(60);
  for (const a of await page.$$eval('.region-area', (l) => l.map((e) => e.dataset.area))) { await page.click(`.region-area[data-area="${a}"]`); await wait(120); seen.push(...(await cards())); if (!(await on())) off.push(a); const bad = await page.$$eval('#region-menu img', async (l) => { for (const i of l) await i.decode().catch(() => {}); return l.filter((i) => !i.naturalWidth).length; }); if (bad) off.push(a + ' pictures ' + bad); await shot('region-' + land[0] + '-' + a.replace(/ /g, '')); }
}
check('country by country, region by region, every neighborhood is there once', seen.length === lib.ids.length && new Set(seen).size === seen.length, seen.length); check('always on the screen, pictures loaded', !off.length, off);
await page.type('#region-search', 'beach'); await wait(100); const beach = await cards(); check('searching goes by name first, over every region', beach[0] === 'sd-beach' && beach.length > 2, beach); await shot('region-search');
await page.$eval('#region-search', (e) => { e.value = ''; e.dispatchEvent(new Event('input')); });
// painting: a street of houses in the brush's way
await W(() => { const D = MB.doc, R = MB.roads; MB.regionMenu.menu.close(); D.transact('r', () => R.addRoad({ kind: 'free', x: -120, y: 0 }, { kind: 'free', x: 120, y: 0 }, null, 'residential-street')); D.transact('z', () => { for (const s of D.list('roads.segments')) for (const k of [1, -1]) MB.zones.setZone(s.id, k, 'residential', 'low'); }); });
await page.waitForFunction(() => MB.doc.list('buildings').length > 4); const looks = () => W(() => MB.doc.list('buildings').map((b) => b.id + ':' + b.buildingType + ':' + (b.resolved || {}).biome).sort().join()), before = await looks();
const pack = async (land, area, id) => { if (!(await openNow())) { await page.click(BTN); await wait(80); } await page.click(`[data-land="${land}"]`); await page.click(`.region-area[data-area="${area}"]`); await page.click(`.region-card[data-pack="${id}"]`); await wait(60); };
await pack('United States', 'South', 'nola-shotgun'); check('it says the buildings will change', !!(await page.$('.region-warn'))); await page.click('[data-way=paint]'); await wait(80);
check('Paint an area closes the menu and arms the brush, the steps shown', !(await openNow()) && (await W(() => MB.tools.current.id + MB.tools.opts.biomeKind)) === 'biomenola-shotgun' && !!(await page.$('.region-steps'))); await shot('region-paint');
await W(() => { MB.view.cam = { x: 0, y: 0, zoom: 2 }; MB.tools.opts.brushRadius = 60; MB.view.request(); }); const c = await page.$eval('canvas', (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
await page.mouse.move(c[0] - 250, c[1]); await page.mouse.down(); await page.mouse.move(c[0], c[1], { steps: 5 }); await page.mouse.move(c[0] + 250, c[1], { steps: 5 }); await page.mouse.up(); await wait(400);
const after = await looks(); check('the painted street turns New Orleans', after !== before && /:nola-shotgun/.test(after) && !/:coastal-new-england/.test(after), after.slice(0, 300));
await W(() => MB.doc.undo()); await wait(300); check('one undo puts every building back', (await looks()) === before);
await page.click('.region-steps .chip'); await wait(60); check('Got it hides the steps', !(await page.$('.region-steps')));
await pack('Japan', 'Kanto', 'tky-shitamachi'); await page.click('[data-way=whole]'); await wait(400); check('the whole map takes the other', !(await openNow()) && (await W(() => MB.doc.world.meta.baseBiome)) === 'tky-shitamachi' && !/coastal/.test(await looks()));
await page.click(BTN); await wait(80); const again = await openNow(); await page.click(BTN); await wait(80); check('the button opens and closes it', again && !(await openNow())); await page.click('.menu-chip'); await wait(80); check('so does the bar\'s own', await openNow()); await page.keyboard.press('Escape'); await wait(60); check('Esc closes it', !(await openNow()));
await t.done();
