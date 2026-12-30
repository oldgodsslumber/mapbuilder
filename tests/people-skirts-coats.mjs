// Skirts, dress and long coat mid-stride / running / sitting (no cloth sim: plain skinning).
import path from 'node:path';
import { boot, OUT } from './harness.mjs';
const t = await boot('people-skirts-coats');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await W(() => { MB.doc.load(MB.doc.newWorld('mh test')); });
await page.click('#design-btn'); await page.click('#person-builder-btn'); await sleep(600);
await W(() => [...document.querySelectorAll('.vd-card')].find((b) => b.textContent.startsWith('Woman')).click());
await sleep(1500);
check('clips', await W(() => MB.personDesigns.loadClips()));
const outfits = [['dress', { top: 'dress', hair: 'ponytail01' }], ['skirt', { top: 'shirt', bottom: 'skirt', hair: 'bob01' }], ['coat', { top: 'tshirt', bottom: 'jeans', outer: 'trenchcoat', hair: 'long01' }]];
for (const [name, parts] of outfits) for (const [clip, tt] of [['walk', 0.33], ['run', 0.2], ['sit', 0.5]]) {
  await W(([parts, clip, tt]) => {
    const PD = MB.personDesigns, pd = Object.assign(JSON.parse(JSON.stringify(PD.list()[0])), {}); pd.parts = Object.assign({}, pd.parts, parts);
    const pv = MB.personDesigner.state.preview, tm = PD.textured(pd, pv.THREE, { onLoad: () => pv.redraw() });
    const pose = PD.samplePose('woman', clip, tt);
    tm.update(PD.poseMatrices('woman', pose).skin);
    pv.setObject(tm.mesh, tm);
  }, [parts, clip, tt]);
  await sleep(1500);
  const el = await page.$('.person-designer canvas'); await el.screenshot({ path: path.join(OUT, `mh5-${name}-${clip}.png`) });
}
await t.done();
