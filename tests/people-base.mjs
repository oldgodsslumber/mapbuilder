// MakeHuman base body in the Person Builder: designer (textured), sliders, woman, map, walking, export.
import { boot } from './harness.mjs';
const t = await boot('people-base');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await W(() => { MB.doc.load(MB.doc.newWorld('mh test')); });
await sleep(300);
check('kit 3 loaded, two frames', await W(() => MB.personDesigns.ready() && MB.personKit.version === 3 && MB.personDesigns.FRAMES().length === 2));

await page.click('#design-btn'); await page.click('#person-builder-btn');
await sleep(600);
await W(() => [...document.querySelectorAll('.vd-card')].find((b) => b.textContent.startsWith('Man')).click());
await sleep(2500);
const tris = await W(() => MB.personDesigner.state.preview && MB.personDesigner.state.preview.info.tris);
check('preview shows the textured body (full mesh)', tris > 20000, tris);
await shot('mh1-man.png');
// a close look at the face
await W(() => { const pv = MB.personDesigner.state.preview; });

const slide = (label, v) => W(([l, v]) => { const r = [...document.querySelectorAll('.vd-row')].find((e) => e.textContent.startsWith(l)).querySelector('input[type=range]'); r.value = String(v); r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); }, [label, v]);
await slide('Weight', 1);
await sleep(1200);
check('weight saved', await W(() => MB.personDesigns.list()[0].body.weight) === 1);
await shot('mh1-heavy.png');
await slide('Weight', -0.8);
await slide('Muscle', 1);
await sleep(1200);
await shot('mh1-thin-muscle.png');

// woman
await W(() => [...document.querySelectorAll('.vd-styles .chip')].find((b) => b.textContent === 'Woman').click());
await sleep(1500);
await slide('Weight', 0);
await slide('Muscle', 0);
await sleep(600);
await shot('mh1-woman.png');
await slide('Breasts', 1);
await sleep(1000);
await shot('mh1-woman-breasts.png');
// darker skin
await W(() => { const pd = MB.personDesigns.list()[0]; MB.doc.transact('skin', () => MB.doc.update(MB.personDesigns.PATH, pd.id, { colors: Object.assign({}, pd.colors, { skin: '#6b4128' }) })); });
await sleep(1200);
await shot('mh1-woman-deep.png');

// second person, place both
await W(() => [...document.querySelectorAll('.lib-list .btn')].find((b) => b.textContent.includes('New person')).click());
await sleep(300);
await W(() => [...document.querySelectorAll('.vd-card')].find((b) => b.textContent.startsWith('Random man')).click());
await sleep(1500);
await shot('mh1-random.png');
await page.click('#pd-place');
await sleep(500);
await t.click(0, 0);
await W(() => { MB.tools.opts.objectAsset = 'pdesign:' + MB.personDesigns.list()[0].id; });
await t.click(1.2, 0);
await sleep(400);
check('both placed', await W(() => MB.doc.list('objects').length) === 2);
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 60; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
await W(() => MB.view3d.lookAt(0.6, 0, 4, 270, -8));
await sleep(1500);
await shot('mh1-onmap.png');

// export: rigged glb with the clips
const ex = await W(async () => {
  const pk = await MB.exporter.package({});
  const glbs = pk.files.filter((f) => f.path.startsWith('people/'));
  const g = glbs[0] && glbs[0].data;
  const len = g ? new DataView(g.buffer, g.byteOffset).getUint32(12, true) : 0;
  const json = g ? JSON.parse(new TextDecoder().decode(g.subarray(20, 20 + len))) : null;
  return { glbs: glbs.map((f) => f.path + ' ' + f.data.length), joints: json && json.skins[0].joints.length, anims: json && json.animations.map((a) => a.name), mats: json && json.materials.map((m) => m.name) };
});
check('rigged glb per design, 53 bones, clips', ex.glbs.length === 2 && ex.joints === 53 && ex.anims.includes('Walk'), ex);

// Walk Around starts with Person 1 even though Person 2 was edited last.
const names = await W(() => MB.personDesigns.list().map(person => ({ id: person.id, name: person.name })));
check('new designs are numbered in creation order', names.map(p => p.name).join(',') === 'Person 1,Person 2', names);
await page.click('#v3-walk');
await page.waitForSelector('#walk-person');
check('first saved design is the default walker', await page.$eval('#walk-person', select => select.value) === names[0].id);
const firstPicker = await page.$('#walk-person');
await page.select('#walk-person', names[1].id);
await page.waitForFunction(select => !select.isConnected, {}, firstPicker);
await page.waitForFunction(id => document.querySelector('#walk-person')?.value === id && MB.walk.state === 'placing', {}, names[1].id);
check('another saved person can be selected', await page.$eval('#walk-person', select => select.value) === names[1].id);
await W(() => MB.walk.stop());
await page.click('#v3-walk');
await page.waitForSelector('#walk-person');
check('starting another walk returns to Person 1', await page.$eval('#walk-person', select => select.value) === names[0].id);
const box = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width * 0.73, r.top + r.height * 0.75]; });
await page.mouse.move(box[0], box[1]);
await page.waitForFunction(() => document.querySelector('.walk-why')?.textContent === 'Click to land here');
await page.mouse.click(box[0], box[1]);
await sleep(1500);
check('walking as Person 1', await W(id => MB.walk.state === 'walking' && document.querySelector('#walk-person')?.value === id, names[0].id));
await shot('mh1-walk-idle.png');
await page.keyboard.down('w');
await sleep(1300);
await shot('mh1-walk-moving.png');
await page.keyboard.up('w');
const blank = await W(async () => {
  MB.doc.load(MB.doc.newWorld('No saved walker'));
  await MB.walk.start();
  return MB.walk.state === 'placing' && MB.personDesigns.list().length === 0
    && [...document.querySelectorAll('.walk-bar button')].some(button => button.textContent === 'Another person');
});
check('a map with no designs can still start with a generated walker', blank);
await t.done();
