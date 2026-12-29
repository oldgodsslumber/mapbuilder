// Textured glTF export: build a few people, save the .glb files, compare with the flat export.
import { boot, OUT } from './harness.mjs';
import fs from 'node:fs';
import path from 'node:path';
const t = await boot('people-gltf-export');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
await open();
await W(() => { MB.doc.load(MB.doc.newWorld('glb test')); });
await page.click('#design-btn'); await page.click('#person-builder-btn'); await new Promise((r) => setTimeout(r, 600));
await W(() => [...document.querySelectorAll('.vd-card')].find((b) => b.textContent.startsWith('Woman')).click());
await new Promise((r) => setTimeout(r, 1000));
check('clips', await W(() => MB.personDesigns.loadClips()));
const people = [
  ['woman-dress', { frame: 'woman' }, { top: 'dress', hair: 'ponytail01' }, { skin: '#8a5a40', hair: '#1a120c', top: '#a01420', top2: '#f0eee0' }],
  ['man-jacket', { frame: 'man' }, { top: 'hoodie', bottom: 'jeans', shoes: 'boots', outer: 'jacket', hair: 'short02' }, { skin: '#f0c8a8', top: '#2a5a30', bottom: '#30405a', hair: '#c08040' }],
  ['woman-coat', { frame: 'woman' }, { top: 'shirt', bottom: 'skirt', shoes: 'shoes', outer: 'trenchcoat', hair: 'braid01' }, {}],
];
for (const [name, body, parts, colors] of people) {
  const r = await W(async ([body, parts, colors]) => {
    const PD = MB.personDesigns, pd = JSON.parse(JSON.stringify(PD.list()[0]));
    Object.assign(pd.body, body); pd.parts = Object.assign({}, pd.parts, parts); pd.colors = Object.assign({}, pd.colors, colors);
    const flat = PD.riggedGlb(pd), tex = await PD.riggedGlbTextured(pd);
    const b64 = (buf) => { let s = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    return { flat: b64(flat), tex: b64(tex) };
  }, [body, parts, colors]);
  for (const k of ['flat', 'tex']) fs.writeFileSync(path.join(OUT, `mh6-${name}-${k}.glb`), Buffer.from(r[k], 'base64'));
  const g = Buffer.from(r.tex, 'base64'), jl = g.readUInt32LE(12), json = JSON.parse(g.subarray(20, 20 + jl).toString());
  check(`${name}: textured has images`, (json.images || []).length > 0, { images: json.images.length, mats: json.materials.map((m) => m.name), kb: Math.round(g.length / 1024), flatKb: Math.round(Buffer.from(r.flat, 'base64').length / 1024), anims: json.animations.length });
}
// the map export package carries textured people
const pk = await W(async () => {
  const { files } = await MB.exporter.package({});
  return files.filter((f) => f.path.startsWith('people/')).map((f) => { const d = f.data, jl = new DataView(d.buffer, d.byteOffset).getUint32(12, true); const j = JSON.parse(new TextDecoder().decode(d.subarray(20, 20 + jl))); return { path: f.path, images: (j.images || []).length }; });
});
check('map export: people are textured', pk.length > 0 && pk.every((f) => f.images > 0), pk);
await t.done();
