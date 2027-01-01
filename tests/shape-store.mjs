// What the furniture workers make is kept on this computer (js/shape-store.js): the app opened a second time reads a
// street's rooms back instead of making them, much sooner, the same picture; a changed furniture file makes them anew.
import { boot } from './harness.mjs';
const t = await boot('shape-store');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
const street = async () => {
  await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
  await W(() => {
    const w = MB.doc.newWorld('rooms'); w.meta.baseBiome = 'northeast-colonial'; MB.doc.load(w);
    MB.doc.transact('map', () => MB.roads.addRoad({ kind: 'free', x: -70, y: 0 }, { kind: 'free', x: 70, y: 0 }, null, 'residential'));
    MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'medium', { biome: 'northeast-colonial' }); });
  });
  await W(() => MB.view3d.setMode('full'));
  const settle = async () => { for (let i = 0; i < 120; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } };
  await settle();
  await W(async () => { if (MB.roomBake) await MB.roomBake.all(); });
  await W(() => MB.view3d.lookAt(-40, 0, 60, 0, -50)); await sleep(800); await settle();
  await W(() => { MB.walk.spawnScooter = false; }); await page.click('#v3-walk');
  for (let i = 0; i < 40; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
  const bx = await W(() => { const c = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height * 0.8]; });
  await page.mouse.move(bx[0], bx[1]); await sleep(400); await page.mouse.click(bx[0], bx[1]); await sleep(1200);
  return W(async () => {
    const t0 = performance.now(), made = (window.MADE = []); MB.interiorsLive.onMade = (d) => { if (made.length < 5000) made.push(d.build ? 'shape ' + d.build + ' ' + d.tris : d.light ? 'light' : d.px ? 'paint ' + d.id : 'other ' + String(d.id).slice(0, 30)); }; MB.walk.goTo(0, 0); await MB.interiorsLive.load();
    const IL = MB.interiorsLive, h = MB.view3d.walkHost(), frame = () => new Promise((r) => requestAnimationFrame(r));
    window.full = () => [...IL.inner.standing.values()].filter((q) => !q.lod && !q.plan.up && !q.at.laid).sort((a, b) => (a.key < b.key ? -1 : 1));
    // (all there, and the light of each one worked out; ms: how long it took)
    window.settled = async () => { const t0 = performance.now(); let last = '', since = t0; while (performance.now() - t0 < 110000) { await new Promise((r) => setTimeout(r, 200)); const now = JSON.stringify([...IL.inner.standing.values()].map((q) => [q.key, q.lod, !!q.set.got])); if (now !== last) { last = now; since = performance.now(); } if (performance.now() - since > 1500 && full().length > 2 && full().every((q) => q.set.got)) break; } return full().map((q) => q.key); };
    // the picture from inside room q, looking to its back (way 1) or out at its front (-1), its doors open to `door`;
    // the room alone: which shops across the street stand yet is another matter
    window.look = (q, way, door) => {
      const { W, D } = q.plan.room, cam = h.camera.clone(), doors = (q.grp.userData.doors || []).filter((d) => !d.fixed);
      q.grp.updateMatrixWorld(true);
      cam.position.set(W * 0.5, 1.6, way > 0 ? -0.7 : -D * 0.6).applyMatrix4(q.grp.matrixWorld); cam.lookAt(new h.THREE.Vector3(W * 0.45, 1.3, way > 0 ? -D : 0).applyMatrix4(q.grp.matrixWorld)); cam.updateMatrixWorld(true);
      for (const d of doors) q.C.I.setDoor(d, door);
      MB.roomBatch.sync(); h.renderer.setRenderTarget(null); h.renderer.info.autoReset = false; h.renderer.info.reset(); const not = h.scene.children.filter((o) => o.visible && !o.isLight && o !== q.grp && !o.isBatchedMesh), others = [...IL.inner.standing.values()].filter((r) => r !== q); for (const o of not) o.visible = false; for (const r of others) MB.roomBatch.show(r.grp, false); h.renderer.render(h.scene, cam); for (const o of not) o.visible = true; for (const r of others) MB.roomBatch.show(r.grp, true);
      const calls = h.renderer.info.render.calls, src = h.renderer.domElement, c = document.createElement('canvas'); h.renderer.info.autoReset = true; c.width = 700; c.height = Math.round((700 * src.height) / src.width);
      const x = c.getContext('2d'); x.drawImage(src, 0, 0, c.width, c.height);
      for (const d of doors) q.C.I.setDoor(d, 0); MB.roomBatch.sync();
      return { data: x.getImageData(0, 0, c.width, c.height), url: c.toDataURL('image/jpeg', 0.9), calls };
    };
    const keys = await settled(), q = full()[0], p = q && look(q, 1, 0), d = p && p.data.data; let sum = 0; if (d) for (let i = 0; i < d.length; i += 4) sum = (sum * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) % 1e9;
    window.PIC = d; return { ms: Math.round(performance.now() - t0), keys, first: q && q.key, sum, worker: Object.assign({}, IL.worker), px: d ? Array.from(d.filter((v, i) => i % 41 === 0)) : [] };
  });
};
const line = (r) => JSON.stringify({ ms: r.ms, rooms: r.keys.length, worker: r.worker });
const one = await street(); console.log('first time', line(one));
check('the first time everything is made', one.worker.made > 50 && one.worker.read < one.worker.made, one.worker);
await W(async () => { const IL = MB.interiorsLive, n = () => IL.worker.made + IL.worker.painted; for (let i = 0, last = -1, k = 0; i < 300 && k < 20; i++) { await new Promise((r) => setTimeout(r, 200)); k = n() === last ? k + 1 : 0; last = n(); } }); console.log('all of it', JSON.stringify(await W(() => MB.interiorsLive.worker)));
await sleep(4000); const before = new Set(await W(() => MADE)); await page.reload(); await page.waitForFunction(() => window.MB && MB.doc && MB.assets, { timeout: 30000 });
const two = await street(); console.log('second time', line(two));
const twice = (await W(() => MADE)).filter((q) => before.has(q) && !/^(paint print|other)/.test(q) && q !== 'light').map((q) => q.slice(0, 90));
check('opened again: read back, nothing made that was made before', two.worker.read > 200 && !twice.length, { worker: two.worker, twice: twice.length, some: twice.slice(0, 6) });
const off = one.px.length === two.px.length ? one.px.reduce((a, v, i) => a + Math.abs(v - two.px[i]), 0) / one.px.length : 99;
check('the same picture', one.first === two.first && off < 0.15, { off, first: [one.first, two.first] });
const other = await W(async () => {
  const S = MB.shapeStore || (await new Promise((r) => { const s = document.createElement('script'); s.src = 'js/shape-store.js'; s.onload = () => r(MB.shapeStore); document.head.append(s); }));
  const blob = (t) => URL.createObjectURL(new Blob([t])), a = S.open([blob('one')]), b = S.open([blob('two')]), again = S.open([blob('one')]), long = 'x'.repeat(5000);
  await a.get('k'); await a.put('k', { v: new Float32Array([1, 2]) }, 8); await a.put(long, { v: 5 }, 8); const soon = await a.get('k'); await new Promise((r) => setTimeout(r, 2500)); const later = S.open([blob('one')]);
  const gone = S.open(['http://']);
  return { soon: soon.v[1], heard: ((await again.get('k')) || { v: [] }).v[1], same: ((await later.get('k')) || { v: [] }).v[1], long: ((await later.get(long)) || {}).v, changed: await b.get('k'), none: await gone.get('k') };
});
check('good only for the very files it was made by; a file that cannot be read: nothing kept', other.soon === 2 && other.heard === 2 && other.same === 2 && other.long === 5 && other.changed === null && other.none === null, other);
await t.done();
