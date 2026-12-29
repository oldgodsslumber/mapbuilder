// Person Builder hair: women's styles stay on the woman frame, random men never get them; close-up
// shots of each woman's style (front, three-quarter, back) to look at.
import fs from 'node:fs';
import path from 'node:path';
import { boot, OUT } from './harness.mjs';
const t = await boot('people-hair');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await W(() => { MB.doc.load(MB.doc.newWorld('hair test')); });
await page.click('#design-btn'); await page.click('#person-builder-btn'); await sleep(600);
await W(() => [...document.querySelectorAll('.vd-card')].find((b) => b.textContent.startsWith('Woman')).click());
await sleep(1500);

const lists = await W(() => ({ man: MB.personDesigns.pieces('man', 'hair').map((p) => p.id), woman: MB.personDesigns.pieces('woman', 'hair').map((p) => p.id) }));
const OURS = (process.env.HAIR_STYLES || 'waves').split(',');
check('woman lists our styles first', OURS.every((id, i) => lists.woman[i] === id), lists.woman);
check('no women\'s styles on the man frame', lists.man.every((id) => ['short02', 'short04', 'afro01'].includes(id)), lists.man);
check('the old long style is gone', !lists.woman.includes('long01') && !lists.man.includes('long01'));
// random men: none ever get a woman's style
const menHair = await W(() => {
  const PD = MB.personDesigns, base = JSON.parse(JSON.stringify(PD.list()[0])); base.body.frame = 'man';
  const seen = new Set();
  for (let i = 0; i < 300; i++) { const r = PD.randomize(base, i + 1, {}); if (r) seen.add(r.parts.hair); }
  return [...seen];
});
check('300 random men: short styles or bald only', menHair.length > 0 && menHair.every((id) => id === null || ['short02', 'short04', 'afro01'].includes(id)), menHair);

const shots = await W(async (OURS) => {
  const PD = MB.personDesigns, pd0 = PD.list()[0];
  const T = MB.personDesigner.state.preview.THREE;
  const out = {};
  const rn = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); rn.setSize(480, 560);
  for (const id of OURS) for (const [face, hair] of [[null, '#3b2618'], ['reg', '#d8c49a']]) {
    const p = JSON.parse(JSON.stringify(pd0)); p.parts.hair = id; p.colors.hair = hair; p.parts.top = p.parts.top || 'tshirt';
    if (face) { p.body.face = face; p.colors.skin = '#b18066'; } else delete p.body.face;
    const r = PD.textured(p, T, {}), o = r.mesh;
    await new Promise((res) => setTimeout(res, 1800));
    const sc = new T.Scene(); sc.background = new T.Color(0x6a655c);
    sc.add(new T.HemisphereLight(0xffffff, 0x554433, 1.5)); const sun = new T.DirectionalLight(0xffffff, 2.2); sun.position.set(-1, 2, 2.5); sc.add(sun);
    sc.add(o); o.updateMatrixWorld(true);
    const bb = new T.Box3().setFromObject(o), top = bb.max.y;
    const cm = new T.PerspectiveCamera(30, 480 / 560, 0.05, 50);
    for (const [v, ang] of [['front', 0], ['three', 0.75], ['back', Math.PI]]) {
      const d = 1.25; cm.position.set(Math.sin(ang) * d, top - 0.22, Math.cos(ang) * d); cm.lookAt(0, top - 0.24, 0); rn.render(sc, cm);
      out[`${id}-${face || 'default'}-${v}`] = rn.domElement.toDataURL('image/png');
    }
    sc.remove(o); r.dispose && r.dispose();
  }
  rn.dispose();
  return out;
}, OURS);
for (const [k, d] of Object.entries(shots)) fs.writeFileSync(path.join(OUT, `hair-${k}.png`), Buffer.from(d.split(',')[1], 'base64'));
check('shots', Object.keys(shots).length === OURS.length * 6);
await t.done();
