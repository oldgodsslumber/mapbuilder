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
await page.click('#design-btn'); await page.click('#person-builder-btn'); await sleep(600);
await W(() => [...document.querySelectorAll('.vd-card')].find((b) => b.textContent.startsWith('Woman')).click());
await sleep(1500);

const faces = await W(() => MB.personDesigns.faces('woman').map((f) => f.id));
check('woman frame lists faces', faces.includes('reg'), faces);
check('new woman uses Lillian', await W(() => MB.personDesigns.list()[0].body.face === 'lillian'));
check('new man uses Jason and frame switches select the right head', await W(() => {
  const P = MB.personDesigns, m = P.fresh('man'), w = P.withFrame(m, 'woman');
  return P.faceOf(m)?.id === 'jason' && w.body.face === 'lillian' && P.withFrame(w, 'man').body.face === 'jason';
}));

check('swept ponytail is female only', await W(() => {
 const P=MB.personDesigns;
 return !!P.piece('woman','hair','sweptpony') && !P.piece('man','hair','sweptpony');
}));
check('stylized skin and painted brows on both defaults', await W(() => {
 const P=MB.personDesigns;
 return ['man','woman'].every(frame=>{const f=P.faceOf(P.fresh(frame));return f.skin.src.endsWith('_stylized.png') && f.hideRoles.includes('brow');});
}));
check('eye colour picker visible', await W(() => [...document.querySelectorAll('.vd-row')].some(r => r.textContent.includes('Eye colour'))));
check('iris colour changes without changing the pupil, lashes survive ghost mode', await W(() => {
  const P=MB.personDesigns, T=MB.personDesigner.state.preview.THREE;
  return ['man','woman'].every(frame => {
    const pd=P.fresh(frame);
    const samples=['#916038','#4177ae'].map(eyes=>{
      pd.colors.eyes=eyes;
      const t=P.textured(pd,T);
      t.setGhost(true);t.setGhost(false);
      const mat=role=>t.mesh.material.find(m=>m.userData.role===role);
      const ctx=mat('eyes').map.image.getContext('2d');
      const sample=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data).join(',');
      const result=[sample(180,76),sample(180,91),mat('lash').transparent && !mat('lash').depthWrite];
      t.dispose();
      return result;
    });
    return samples[0][0]===samples[1][0] && samples[0][1]!==samples[1][1] && samples.every(s=>s[2]);
  });
}));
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
  for (const [k, face] of [['reg', 'reg'], ['default', null], ['lillian', 'lillian'], ['jason', 'jason'], ['pony-blonde', 'lillian'], ['pony-auburn', 'lillian'], ['iris-blue','lillian'], ['iris-brown','lillian']]) {
    const p = face === 'jason' ? PD.fresh('man') : face === 'lillian' ? PD.fresh('woman') : JSON.parse(JSON.stringify(pd)); if (face) p.body.face = face; else delete p.body.face;
    if (k.startsWith('iris-')) p.colors.eyes=k==='iris-blue'?'#5984a6':'#825337';
    const pony = k.startsWith('pony-');
    if (pony) { p.parts.hair='sweptpony'; p.colors.hair=k==='pony-blonde'?'#d5ac6f':'#79311b'; }
    const r = PD.textured(p, T), o = r.mesh;
    await new Promise((res) => setTimeout(res, 1500)); // textures
    const sc = new T.Scene(); sc.background = new T.Color(0x5a5346);
    sc.add(new T.HemisphereLight(0xffffff, 0x444444, 1.6)); const sun = new T.DirectionalLight(0xffffff, 2); sun.position.set(-1, 2, 2); sc.add(sun);
    sc.add(o); o.updateMatrixWorld(true);
    const bb = new T.Box3().setFromObject(o), top = bb.max.y;
    const rn = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); rn.setSize(512, 512);
    const cm = new T.PerspectiveCamera(30, 1, 0.05, 50);
    for (const [v, x] of [['front', 0], ['three', 0.32]]) {
      if (pony) {
        cm.position.set(x ? .72 : .54, top-.16, x ? -.32 : .51);
        cm.lookAt(0,top-.16,0);rn.render(sc,cm);
        out[k+'-'+v]=rn.domElement.toDataURL('image/png');continue;
      }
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

check('pony exports with textures',await W(async()=>{
 const P=MB.personDesigns,p=P.fresh('woman');p.parts.hair='sweptpony';
 const buf=await P.riggedGlbTextured(p);
 const model=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,new DataView(buf).getUint32(12,true))));
 const mat = name => model.materials.find(m=>m.name===name);
 return model.images.length>0 && model.materials.some(m=>m.name.includes('sweptpony')) &&
   mat('lash').alphaMode==='BLEND' && ['eyes','sclera'].every(role => mat(role).pbrMetallicRoughness.baseColorTexture);
}));
// back to default
await W(() => { const b = [...document.querySelectorAll('.chip, button')].find((x) => x.textContent.trim() === 'Original'); b && b.click(); });
await sleep(600);
check('original clears face', !(await W(() => MB.personDesigns.list()[0].body.face)));
await t.done();
