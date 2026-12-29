// Clothes and hair: designer outfits, map, walking.
import path from 'node:path';
import { boot, OUT } from './harness.mjs';
const t = await boot('people-clothes');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await W(() => { MB.doc.load(MB.doc.newWorld('mh test')); });
await page.click('#design-btn'); await page.click('#person-builder-btn');
await sleep(600);
await W(() => [...document.querySelectorAll('.vd-card')].find((b) => b.textContent.startsWith('Man')).click());
await sleep(2500);
const crop = async (f) => { await sleep(1800); const el = await page.$('.person-designer canvas'); await el.screenshot({ path: path.join(OUT, f) }); };
const setParts = (parts, frame) => W(([parts, frame]) => {
  const PD = MB.personDesigns, pd = PD.list()[0];
  const patch = frame && frame !== pd.body.frame ? PD.withFrame(pd, frame) : {};
  MB.doc.transact('t', () => MB.doc.update(PD.PATH, pd.id, Object.assign(patch, { parts: Object.assign({}, (patch.parts || pd.parts), parts) })));
  const b = document.querySelector('.lib-item'); b.click();
}, [parts, frame]);
check('man default outfit', await W(() => { const p = MB.personDesigns.list()[0].parts; return p.top === 'tshirt' && p.bottom === 'jeans' && p.shoes === 'shoes' && p.hair === 'short02'; }), await W(() => MB.personDesigns.list()[0].parts));
await crop('mh4-man-default.png');
await shot('mh4-man-panel.png');
await setParts({ top: 'hoodie', bottom: 'shorts', shoes: 'boots', hair: 'afro01' });
await crop('mh4-man-hoodie.png');
await setParts({ top: 'shirt', bottom: 'jeans', outer: 'jacket', shoes: 'shoes', hair: 'short04' });
await crop('mh4-man-jacket.png');
await setParts({ top: 'tshirt', bottom: 'jeans', outer: 'trenchcoat', hair: 'bob02' });
await crop('mh4-man-coat.png');
await setParts({ top: 'tshirt', bottom: 'jeans', outer: null, hair: 'long01' }, 'woman');
await crop('mh4-woman-default.png');
await setParts({ top: 'dress', hair: 'ponytail01', shoes: 'boots' });
await crop('mh4-woman-dress.png');
await setParts({ top: 'shirt', bottom: 'skirt', hair: 'bob01', shoes: 'shoes' });
await crop('mh4-woman-skirt.png');
await setParts({ top: 'hoodie', bottom: 'jeans', hair: 'braid01' });
await crop('mh4-woman-hoodie.png');

// four random people placed in a row
await W(() => {
  const PD = MB.personDesigns;
  MB.doc.transact('people', () => {
    for (let i = 0; i < 6; i++) { const p = PD.randomize(PD.fresh(i % 2 ? 'woman' : 'man'), 1000 + i * 77); MB.doc.add(PD.PATH, p); }
    PD.list().forEach((pd, i) => MB.doc.add('objects', { id: MB.doc.uid('ob', 'objects'), asset: 'pdesign:' + pd.id, x: i * 1.1, y: 0, angle: 270, scale: 1 }));
  });
});
await page.keyboard.press('Escape');
await W(() => { const d = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Done'); if (d) d.click(); });
await sleep(400);
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 60; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
await W(() => MB.view3d.lookAt(3.8, 0, 7, 270, -6));
await sleep(1500);
await shot('mh4-onmap.png');
await W(() => MB.view3d.lookAt(3.8, 0, 25, 270, -12));
await sleep(1200);
await shot('mh4-onmap-far.png');

// walk
await W(() => MB.view3d.lookAt(3.8, -10, 30, 0, -45));
await sleep(500);
await page.click('#v3-walk');
for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const box = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
await page.mouse.move(box[0], box[1]);
await sleep(500);
await page.mouse.click(box[0], box[1]);
for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'walking')) break; }
check('walking', (await W(() => MB.walk.state)) === 'walking');
await sleep(2000);
await page.keyboard.down('w');
await sleep(1200);
await shot('mh4-walk.png');
await page.keyboard.up('w');
await t.done();
