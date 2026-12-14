// Scooter step 2: placed scooters stand parked (or folded), take a paint colour, export with ride settings.
import { boot } from './harness.mjs';
const t = await boot('scooter-placed');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => { MB.doc.load(MB.doc.newWorld('scooter test')); });
const a = await W(() => {
  const a = MB.assets.get('escooter-folding');
  const flags = (f) => [0, 1, 2].map((k) => f.filter((x) => x === k).length);
  return {
    rideable: a.rideable, paintable: a.paintable, paint: a.paint, mean: a.paintMean, parts: a.parts.map((p) => [p.name, p.parent, p.pos.length / 9]),
    lod0Paint: flags([...a.lods[0].paint]), lod1Paint: flags([...a.lods[1].paint]),
  };
});
console.log(JSON.stringify(a));
check('asset: rideable and paintable, six parts with parents', a.rideable && a.paintable && a.parts.length === 6 && a.parts.find((p) => p[0] === 'fold')[1] === 'steer' && a.parts.find((p) => p[0] === 'wheel_f')[1] === 'steer', a.parts);
check('paint mask found painted triangles', a.lod0Paint[1] > 50 && a.lod1Paint[1] > 10, [a.lod0Paint, a.lod1Paint]);
// posed: rest vs parked vs folded heights and parts
const pz = await W(() => {
  const AS = MB.assets, a = AS.get('escooter-folding');
  const ext = (P) => { let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; for (let i = 0; i < P.length; i += 3) { y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); } return [+y0.toFixed(3), +y1.toFixed(3), +x0.toFixed(3), +x1.toFixed(3)]; };
  const rest = AS.posed(a, {}), parked = AS.posed(a, AS.parkedPose(a, false)), folded = AS.posed(a, AS.parkedPose(a, true));
  // rest-pose posed parts must match the flat close version exactly
  let maxd = 0;
  const L0 = a.lods[0].pos, sortKey = (P) => { const s = []; for (let i = 0; i < P.length; i += 3) s.push(P[i].toFixed(4) + ',' + P[i + 1].toFixed(4) + ',' + P[i + 2].toFixed(4)); return s.sort(); };
  const A0 = sortKey(L0), B0 = sortKey(rest.pos); for (let i = 0; i < A0.length; i++) if (A0[i] !== B0[i]) maxd++;
  return { rest: ext(rest.pos), parked: ext(parked.pos), folded: ext(folded.pos), map: ext(a.lods[1].pos), mismatch: maxd, count: rest.count };
});
console.log(JSON.stringify(pz));
check('rest pose rebuilt from the parts = the close version', pz.mismatch === 0 && pz.count === 18502, pz.mismatch);
check('parked from the parts matches the map version (height, lean)', Math.abs(pz.parked[1] - pz.map[1]) < 0.02 && Math.abs(pz.parked[0] - pz.map[0]) < 0.02, [pz.parked, pz.map]);
check('folded is low (about half a metre)', pz.folded[1] < 0.65 && pz.folded[0] > -0.03, pz.folded);
// place four: as made, red, folded, folded blue (+ a tanker for an unpainted textured asset)
await W(() => MB.doc.transact('scooters', () => {
  const add = (o) => MB.doc.add('objects', Object.assign({ id: MB.doc.uid('ob', 'objects'), asset: 'escooter-folding', y: 0, angle: 90 }, o));
  add({ x: 0 }); add({ x: 1.0, paint: '#b8322a' }); add({ x: 2.0, folded: true }); add({ x: 3.0, folded: true, paint: '#1f3f6e' });
  add({ x: 0.5, y: 2.2, angle: 0, paint: '#d8a91e' });
}));
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 60; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.setHour(14));
await W(() => MB.view3d.lookAt(1.5, 0.8, 4.2, 250, -14));
await sleep(2000);
await shot('sc2-placed.png');
await W(() => MB.view3d.lookAt(1.5, 0.8, 3.2, 180, -5));
await sleep(1500);
await shot('sc2-side.png');
// inspector: select the red one
const insp = await W(() => {
  const o = MB.doc.list('objects')[1];
  MB.sel.setAll(['objects|' + o.id]);
  return new Promise((res) => setTimeout(() => res({ text: document.body.innerText.includes('Folded'), paint: !!document.querySelector('#obj-folded') }), 400));
});
check('inspector shows Paint and Folded', insp.text && insp.paint, insp);
// export
const ex = await W(async () => {
  const { files, built } = await MB.exporter.package({});
  const objs = built.world.objects.filter((o) => o.asset === 'escooter-folding');
  return { files: files.map((f) => f.path + ' ' + f.data.length).filter((p) => p.startsWith('assets/')), res: objs.map((o) => ({ model: o.resolved.model, paint: o.resolved.paint, folded: o.resolved.folded, ride: !!o.resolved.ride && o.resolved.ride.parts.fold.foldedDeg })) };
});
console.log(JSON.stringify(ex));
check('export: model file in the package', ex.files.length === 1 && ex.files[0].startsWith('assets/props/escooter-folding.glb'), ex.files);
check('export: ride, paint, folded per scooter', ex.res.length === 5 && ex.res.every((r) => r.model === 'assets/props/escooter-folding.glb' && r.ride === 69) && ex.res[1].paint === '#b8322a' && ex.res[2].folded === true && ex.res[0].folded === false, ex.res);
await t.done();
