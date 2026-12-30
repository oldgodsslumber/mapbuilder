// Sliders side by side in the designer, then a real walk.
import path from 'node:path';
import { boot, OUT } from './harness.mjs';
const t = await boot('people-sliders');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await W(() => { MB.doc.load(MB.doc.newWorld('mh test')); });
await page.click('#design-btn'); await page.click('#person-builder-btn');
await sleep(600);
await W(() => [...document.querySelectorAll('.vd-card')].find((b) => b.textContent.startsWith('Man')).click());
await sleep(2000);
const slide = (label, v) => W(([l, v]) => { const r = [...document.querySelectorAll('.vd-row')].find((e) => e.textContent.startsWith(l)).querySelector('input[type=range]'); r.value = String(v); r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); }, [label, v]);
const crop = async (f) => { await sleep(900); const el = await page.$('.person-designer canvas'); await el.screenshot({ path: path.join(OUT, f) }); };
for (const [w, m] of [[-1, 0], [0, 0], [1, 0], [0, 1], [1, 1]]) {
  await slide('Weight', w); await slide('Muscle', m);
  await crop(`mh2-man-w${w}-m${m}.png`);
}
await W(() => [...document.querySelectorAll('.vd-styles .chip')].find((b) => b.textContent === 'Woman').click());
await sleep(800);
for (const [w, m] of [[-1, 0], [1, 0]]) { await slide('Weight', w); await slide('Muscle', m); await crop(`mh2-woman-w${w}-m${m}.png`); }
// skin colour through the named list
await slide('Weight', 0);
await W(() => { const row = [...document.querySelectorAll('.vd-row')].find((e) => e.textContent.startsWith('Skin')); const sel = row.querySelector('select'); if (sel) { sel.value = '#4a2c1c'; sel.dispatchEvent(new Event('change')); } });
await crop('mh2-woman-deep.png');
await page.keyboard.press('Escape');
await W(() => { const d = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Done'); if (d) d.click(); });
await sleep(400);

// walk
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 60; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.lookAt(0, 0, 30, 0, -45));
await sleep(600);
await page.click('#v3-walk');
for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const box = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
await page.mouse.move(box[0], box[1]);
await sleep(500);
await page.mouse.click(box[0], box[1]);
for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'walking')) break; }
check('walking', (await W(() => MB.walk.state)) === 'walking', await W(() => MB.walk.state));
await sleep(1500);
await shot('mh2-walk-idle.png');
await page.keyboard.down('w');
await sleep(1200);
await shot('mh2-walk-moving.png');
await page.keyboard.up('w');
await page.keyboard.down('Shift');
await page.keyboard.down('w');
await sleep(1000);
await shot('mh2-walk-run.png');
await page.keyboard.up('w');
await page.keyboard.up('Shift');
await t.done();
