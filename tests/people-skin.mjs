// Skin colours in the Person Builder (pale, deep): screenshots to look at.
import path from 'node:path';
import { boot, OUT } from './harness.mjs';
const t = await boot('people-skin');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await W(() => { MB.doc.load(MB.doc.newWorld('mh test')); });
await page.click('#design-btn'); await page.click('#person-builder-btn'); await sleep(600);
await W(() => [...document.querySelectorAll('.vd-card')].find((b) => b.textContent.startsWith('Woman')).click());
await sleep(1500);
for (const [hex, f] of [['#f1d3bd', 'mh3-porcelain.png'], ['#4a2c1c', 'mh3-deep.png']]) {
  await W((hex) => { const pd = MB.personDesigns.list()[0]; MB.doc.transact('skin', () => MB.doc.update('personDesigns', pd.id, { colors: Object.assign({}, pd.colors, { skin: hex }) })); MB.personDesigner.state.id = pd.id; }, hex);
  await W(() => { const b = [...document.querySelectorAll('.lib-item')][0]; b.click(); });
  await sleep(1200);
  const el = await page.$('.person-designer canvas'); await el.screenshot({ path: path.join(OUT, f) });
}
check('skin colour stored', (await W(() => MB.personDesigns.list()[0].colors.skin)) === '#4a2c1c');
await t.done();
