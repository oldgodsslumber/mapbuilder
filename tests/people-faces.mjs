// Person Builder faces (js/person-faces.js): pick a face, check the build, the textured glTF, and take close-up shots.
import fs from 'node:fs';
import path from 'node:path';
import { boot, OUT } from './harness.mjs';
const t = await boot('people-faces');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await W(() => { MB.doc.load(MB.doc.newWorld('face test')); });
await page.click('#person-builder-btn'); await sleep(600);
await W(() => [...document.querySelectorAll('.vd-card')].find((b) => b.textContent.startsWith('Woman')).click());
await sleep(1500);

const faces = await W(() => MB.personDesigns.faces('woman').map((f) => f.id));
check('woman frame lists faces', faces.includes('reg'), faces);
check('man frame lists none', (await W(() => MB.personDesigns.faces('man').length)) === 0);

// pick the face chip in the panel
const picked = await W(() => {
  const b = [...document.querySelectorAll('.chip, button')].find((x) => x.textContent.trim() === 'Reg');
  if (!b) return null; b.click(); return true;
});
await sleep(1200);
check('face chip present', picked);
const pd = await W(() => MB.personDesigns.list()[0]);
check('face stored on body', pd.body.face === 'reg', pd.body);
check('skin set to the face color', pd.colors.skin === '#b18066', pd.colors.skin);
const el = await page.$('.person-designer canvas');
if (el) await el.screenshot({ path: path.join(OUT, 'face-builder.png') });

// geometry: the face moves head verts, nothing else; LODs all build
const geo = await W(() => {
  const PD = MB.personDesigns, pd = PD.list()[0], plain = JSON.parse(JSON.stringify(pd)); delete plain.body.face;
  const T = MB.personDesigner.state.preview && MB.personDesigner.state.preview.THREE;
  if (!T) return { err: 'no THREE' };
  const span = (o) => { const b = new T.Box3().setFromObject(o); return [b.min.y, b.max.y]; };
  const a = PD.textured(pd, T), b = PD.textured(plain, T);
  return { a: span(a.mesh), b: span(b.mesh), ok: !!(a && b) };
});
check('textured build', geo.ok && !geo.err, geo);
check('height unchanged within 3 cm', geo.ok && Math.abs(geo.a[1] - geo.b[1]) < 0.03, geo);

// close-up renders: own camera on the head
const shots = await W(async () => {
  const PD = MB.personDesigns, pd = PD.list()[0];
  const T = MB.personDesigner.state.preview.THREE;
  const out = {};
  for (const [k, face] of [['reg', 'reg'], ['default', null]]) {
    const p = JSON.parse(JSON.stringify(pd)); if (face) p.body.face = face; else delete p.body.face;
    const r = PD.textured(p, T), o = r.mesh;
    await new Promise((res) => setTimeout(res, 1500)); // textures
    const sc = new T.Scene(); sc.background = new T.Color(0x5a5346);
    sc.add(new T.HemisphereLight(0xffffff, 0x444444, 1.6)); const sun = new T.DirectionalLight(0xffffff, 2); sun.position.set(-1, 2, 2); sc.add(sun);
    sc.add(o); o.updateMatrixWorld(true);
    const bb = new T.Box3().setFromObject(o), top = bb.max.y;
    const rn = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); rn.setSize(512, 512);
    const cm = new T.PerspectiveCamera(30, 1, 0.05, 50);
    for (const [v, x] of [['front', 0], ['three', 0.32]]) {
      cm.position.set(x, top - 0.12, 0.55); cm.lookAt(0, top - 0.13, 0); rn.render(sc, cm);
      out[k + '-' + v] = rn.domElement.toDataURL('image/png');
    }
    rn.dispose();
  }
  return out;
});
for (const [k, d] of Object.entries(shots)) fs.writeFileSync(path.join(OUT, `face-${k}.png`), Buffer.from(d.split(',')[1], 'base64'));

// textured glTF carries the face skin
const glb = await W(async () => {
  const PD = MB.personDesigns, pd = PD.list()[0], buf = await PD.riggedGlbTextured(pd);
  const dv = new DataView(buf), jl = dv.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, jl)));
  return { kb: Math.round(buf.byteLength / 1024), images: (json.images || []).length };
});
check('textured glb with face', glb.images > 0, glb);

// back to default
await W(() => { const b = [...document.querySelectorAll('.chip, button')].find((x) => x.textContent.trim() === 'Default'); b && b.click(); });
await sleep(600);
check('default clears face', !(await W(() => MB.personDesigns.list()[0].body.face)));
await t.done();
