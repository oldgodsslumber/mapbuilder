// The rooms drawn together (js/room-batch.js): a street's rooms drawn from the shared batches and drawn each on its
// own look the same, pixel for pixel, with their worked-out light, and with a door open; a walk away lets go of
// everything; a room that comes back after others left uses the room they had.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { boot } from './harness.mjs';
const OUT = fileURLToPath(new URL('./out', import.meta.url));
const t = await boot('room-batch');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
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
await W(async () => {
  MB.walk.goTo(0, 0); await MB.interiorsLive.load();
  const IL = MB.interiorsLive, h = MB.view3d.walkHost(), frame = () => new Promise((r) => requestAnimationFrame(r));
  window.full = () => [...IL.inner.standing.values()].filter((q) => !q.lod && !q.plan.up && !q.at.laid).sort((a, b) => (a.key < b.key ? -1 : 1));
  // (all there, and the light of each one worked out; ms: how long it took)
  window.settled = async (want = []) => { const t0 = performance.now(); let last = '', since = t0; while (performance.now() - t0 < 110000) { await new Promise((r) => setTimeout(r, 200)); const now = JSON.stringify([...IL.inner.standing.values()].map((q) => [q.key, q.lod, !!q.set.got])); if (now !== last) { last = now; since = performance.now(); } if (performance.now() - since > 1500 && full().length > 2 && full().every((q) => q.set.got) && want.every((k) => full().some((q) => q.key === k))) break; /* (want: the rooms about to be looked at) */ } return full().map((q) => q.key); };
  // the picture from inside room q, looking to its back (way 1) or out at its front (-1), its doors open to `door`;
  // the room alone: which shops across the street stand yet is another matter
  window.look = (q, way, door) => {
    const { W, D } = q.plan.room, cam = h.camera.clone(), doors = (q.grp.userData.doors || []).filter((d) => !d.fixed);
    q.grp.updateMatrixWorld(true);
    cam.position.set(W * 0.5, 1.6, way > 0 ? -0.7 : -D * 0.6).applyMatrix4(q.grp.matrixWorld); cam.lookAt(new h.THREE.Vector3(W * 0.45, 1.3, way > 0 ? -D : 0).applyMatrix4(q.grp.matrixWorld)); cam.updateMatrixWorld(true);
    for (const d of doors) q.C.I.setDoor(d, door);
    MB.roomBatch.sync(); h.renderer.setRenderTarget(null); h.renderer.info.autoReset = false; h.renderer.info.reset(); const not = h.scene.children.filter((o) => o.visible && !o.isLight && o !== q.grp && !o.isBatchedMesh), others = [...IL.inner.standing.values()].filter((r) => r !== q); for (const o of not) o.visible = false; for (const r of others) MB.roomBatch.show(r.grp, false);
    const SH = MB.sunShadow, kept = SH.enabled; SH.enabled = false; h.renderer.render(h.scene, cam); SH.enabled = kept; /* (the sun's shadows drawn for this picture: the kept ones, js/sun-shadow.js, have the buildings hidden here in them or not by the quarter second it is taken in) */ for (const o of not) o.visible = true; for (const r of others) MB.roomBatch.show(r.grp, true);
    const calls = h.renderer.info.render.calls, src = h.renderer.domElement, c = document.createElement('canvas'); h.renderer.info.autoReset = true; c.width = 700; c.height = Math.round((700 * src.height) / src.width);
    const x = c.getContext('2d'); x.drawImage(src, 0, 0, c.width, c.height);
    for (const d of doors) q.C.I.setDoor(d, 0); MB.roomBatch.sync();
    return { data: x.getImageData(0, 0, c.width, c.height), url: c.toDataURL('image/jpeg', 0.9), calls };
  };
  window.views = (keys) => keys.flatMap((k) => { const q = full().find((r) => r.key === k); return q ? [[1, 0], [-1, 0], [1, 1], [-1, 1]].map(([w, d]) => [k + (w > 0 ? ' back' : ' front') + (d ? ', doors open' : ''), look(q, w, d)]) : []; });
  window.away = async () => { MB.walk.goTo(0, 900); for (let i = 0, k = 0; i < 300 && k < 20; i++) { await new Promise((r) => setTimeout(r, 100)); k = IL.rooms().length || MB.roomBatch.stats.rooms ? 0 : k + 1; } /* (a room under way finishes first) */ for (let i = 0; i < 10; i++) await frame(); };
});
const RB = () => W(() => Object.assign({}, MB.roomBatch.stats, MB.roomBatch.use()));
const keys = (await W(() => settled())).slice(0, 4), first = await RB();
console.log('standing', JSON.stringify(keys), JSON.stringify(first));
check('the rooms of a street stand in the shared batches', first.rooms >= 3 && first.batches > 0 && first.items > first.rooms, first);
await W((k) => { window.A = views(k); }, keys);
await W(() => away());
const gone = await RB();
check('everything let go when you are far off', gone.rooms === 0 && gone.items === 0 && gone.used === 0, gone);
await W(() => { MB.roomBatch.enabled = false; MB.walk.goTo(0, 0); }); await W((k) => settled(k), keys);
const off = await RB();
check('(the other way: none in the batches)', off.rooms === 0, off);
const d = await W((k) => { window.B = views(k); return A.map(([n, a]) => { const b = (B.find((q) => q[0] === n) || [])[1]; if (!b) return [n, null]; let sum = 0, far = 0; const p = a.data.data, q = b.data.data; for (let i = 0; i < p.length; i += 4) { const e = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); sum += e; if (e > 24) far++; } return [n, +(sum / (p.length / 4)).toFixed(3), +((far / (p.length / 4)) * 100).toFixed(3), a.calls, b.calls]; }); }, keys);
for (const q of d) console.log(JSON.stringify(q));
const seen = d.filter((q) => q[1] != null), bad = seen.filter((q) => q[1] > 0.15 || q[2] > 0.05);
if (bad.length || process.env.MB_SHOTS) { fs.mkdirSync(OUT, { recursive: true }); for (const [n] of bad.length ? bad : seen.slice(0, 4)) for (const w of ['A', 'B']) { const u = await W(([w, n]) => window[w].find((q) => q[0] === n)[1].url, [w, n]); fs.writeFileSync(`${OUT}/room-batch-${n.replace(/[^a-z0-9]+/gi, '-')}-${w === 'A' ? 'together' : 'alone'}.jpg`, Buffer.from(u.split(',')[1], 'base64')); } }
check('each room looks the same drawn together and drawn alone', seen.length >= 8 && !bad.length, bad);
check('with far fewer draws', seen.every((q) => q[3] < q[4] * 0.6), seen.map((q) => [q[3], q[4]]));
// there and back three times: the room others left is used again
await W(() => { MB.roomBatch.enabled = true; });
for (let i = 0; i < 2; i++) { await W(() => away()); await W(() => MB.walk.goTo(0, 0)); await W(() => settled()); }
await sleep(4000);
const again = await RB();
// some of the rooms gone, others come, up and down the street: what was moved up in the batches to close the gaps is right
for (const x of [45, -45, 20, -60, 0]) { await W((x) => MB.walk.goTo(x, 0), x); await sleep(x ? 3500 : 0); }
await W((k) => settled(k), keys);
const m = await W((k) => { window.A = views(k); return A.map(([n, a]) => { const b = (B.find((q) => q[0] === n) || [])[1]; if (!b) return [n, null]; let sum = 0, far = 0; const p = a.data.data, q = b.data.data; for (let i = 0; i < p.length; i += 4) { const e = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); sum += e; if (e > 24) far++; } return [n, +(sum / (p.length / 4)).toFixed(3), +((far / (p.length / 4)) * 100).toFixed(3)]; }).filter((q) => q[1] != null); }, keys);
const off2 = m.filter((q) => q[1] > 0.15 || q[2] > 0.05);
for (const [n] of off2.slice(0, 4)) for (const w of ['A', 'B']) { const u = await W(([w, n]) => window[w].find((q) => q[0] === n)[1].url, [w, n]); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/room-batch-moved-${n.replace(/[^a-z0-9]+/gi, '-')}-${w === 'A' ? 'together' : 'alone'}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
check('still the same picture after rooms came and went around them', m.length >= 8 && !off2.length, m);
check('coming back again and again takes no more memory', again.mb < again.used * 1.5 + 20 && again.mb < first.mb * Math.max(1, again.items / first.items) * 1.6 + 20 && again.rooms >= 3, { first, again }); // (how many rooms stand just then varies: five at one look and nineteen at the next on a busy computer, so it is held against what stands)
await W(() => MB.walk.stop()); await sleep(800);
const end = await RB();
check('the walk over: nothing left in them', end.rooms === 0 && end.items === 0, end);
await t.done();
