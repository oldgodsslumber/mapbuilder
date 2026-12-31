// Insides saved before their walls were open before the stairs and elevators (two records made by stamp 542, in
// tests/saved-insides.json): read back, every stair and elevator can be walked into, and nothing else is any different.
//   node tests/saved-shafts.mjs
import fs from 'fs';
import { boot } from './harness.mjs';
const LIST = JSON.parse(fs.readFileSync(new URL('./saved-insides.json', import.meta.url), 'utf8')), t = await boot('saved-shafts'), { page, open, check, done } = t, W = (fn, arg) => page.evaluate(fn, arg), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 60000 }); await W(() => { HTMLElement.prototype.requestPointerLock = undefined; MB.walk.spawnScooter = false; return MB.interiorsLive.load(); });
for (const e of LIST) {
  await W(({ type, lot: [a, d] }) => {
    const D = MB.doc, B = MB.buildings, T = B.type(type), f = (T.fills || []).find((q) => q.biome) || {}, w = D.newWorld('in'); w.meta.baseBiome = f.biome || 'suburban-midwest'; D.load(w); D.transact('road', () => MB.roads.addRoad({ kind: 'free', x: -60, y: 0 }, { kind: 'free', x: a + 60, y: 0 }, null, 'residential-street'));
    D.transact('put', () => { const q = [[a, 8], [a, 8 + d], [0, 8 + d], [0, 8]], l = { id: D.uid('l', 'lots'), polygon: q, front: [q[0], q[3]], manual: true }; D.add('lots', l); window.ID = B.create(D.get('lots', l.id), type, true).id; });
  }, e);
  await W(() => MB.view3d.setMode('full')); for (let i = 0; i < 400; i++) { await sleep(200); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  // the saved record in the place of the one made now, read back the way a map's is
  const r = await W(async (e) => {
    const FL = MB.roomFlat, IV = MB.industryLive, b = MB.doc.get('buildings', window.ID), bytes = Uint8Array.from(atob(e.rec), (c) => c.charCodeAt(0)), open = async (y) => JSON.parse(new TextDecoder().decode(await new Response(new Blob([y]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()));
    await IV.all(); const now = b.baked.find((q) => q.unit === 'in'), ref = await MB.media.put(bytes, 'application/octet-stream'); b.baked = [Object.assign({}, now, { r: ref })];
    let o = null; for (let i = 0; i < 300; i++) { o = MB.insideLive.of(b); if (o && !o.wait && o.ref === ref) break; await new Promise((q) => setTimeout(q, 100)); } if (!o || o.wait) return { none: true };
    const was = await open(bytes), rest = (p) => JSON.stringify(FL.flat(Object.assign({}, p, { doors: null }))), out = { key: [now.k, e.k], floors: was.zones.length, shafts: 0, added: 0, other: 0, twice: 0, odd: 0, blocked: 0 };
    was.zones.forEach((z, i) => {
      const a = FL.unflat(z.plan), c = FL.unflat(o.rooms[i].g.plan), n = a.doors.length, stairs = a.pieces.filter((p) => p.role === 'stairs'), more = c.doors.slice(n); out.shafts += stairs.length; out.added += more.length;
      if (rest(a) !== rest(c) || JSON.stringify(a.doors) !== JSON.stringify(c.doors.slice(0, n)) || more.some((d) => d.kind !== 'opening' || d.wall !== 'inner') || JSON.stringify({ ...z, plan: 0 }) !== JSON.stringify({ ...o.rooms[i].g, plan: 0 })) out.other++;
      out.twice += FL.openShafts(c).length;
      for (const d of more) { const w = c.walls[d.wi], ax = w.x1 - w.x0 > w.y1 - w.y0, h = d.w / 2, q = ax ? [d.at[0] - h, d.at[1] - 0.8, d.at[0] + h, d.at[1] + 0.8] : [d.at[0] - 0.8, d.at[1] - h, d.at[0] + 0.8, d.at[1] + h]; out.blocked += c.pieces.filter((p) => !p.flat && !p.inWall && p.role !== 'light' && p.z0 < 2.1 && p.rect[0] < q[2] - 0.01 && p.rect[2] > q[0] + 0.01 && p.rect[1] < q[3] - 0.01 && p.rect[3] > q[1] + 0.01).length; }
      // (stairs at no wall, or without a place: passed over)
      const x = FL.unflat(z.plan); for (const p of x.pieces) if (p.role === 'stairs') { p.x += 1000; p.rect = p.rect.slice(); } x.pieces.push({ role: 'stairs' }, { role: 'stairs', spec: {}, rect: [] }); out.odd += FL.openShafts(x).length;
    });
    const kept = await MB.media.get(ref), y = new Uint8Array(kept.bytes); out.stored = b.baked[0].r === ref && y.length === bytes.length && y.every((v, i) => v === bytes[i]); return out;
  }, e);
  check(`${e.type}: every stair and elevator has its opening, on every floor`, !r.none && r.shafts > 0 && r.added === r.shafts, r); if (r.none) continue;
  check(`${e.type}: its key is the one it was saved under, so it is not laid out again`, r.key[0] === r.key[1], r.key); check(`${e.type}: nothing else differs, a second time adds nothing, the saved record is as it was`, r.other === 0 && r.twice === 0 && r.odd === 0 && r.stored, r); check(`${e.type}: nothing stands in the openings`, r.blocked === 0, r);
  // on foot: from the floor through the door of the stairs, on the lowest floor and the next
  if (await W(() => MB.walk.state === 'off')) { await W(() => MB.view3d.lookAt(0, 0, 60, 0, -50)); await sleep(500); await page.click('#v3-walk'); for (let i = 0; i < 80; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; } const at = await W(() => { const c = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height * 0.8]; }); await page.mouse.move(...at); await sleep(300); await page.mouse.click(...at); await sleep(800); await W(() => { const q = [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === 'First person'); if (q) q.click(); }); }
  const w = await W(async () => {
    const o = MB.insideLive.of(MB.doc.get('buildings', window.ID)), wait = (ms) => new Promise((q) => setTimeout(q, ms)), out = [], key = (k) => window.dispatchEvent(new KeyboardEvent(k, { code: 'KeyW', key: 'w', bubbles: true })), T = (g, q) => MB.interiors.toMap(g.frame, q[0], q[1], 0), off = (q) => { const m = MB.walk.where(); return Math.hypot(m.x - q[0], m.y - q[1]); };
    for (const g of o.rooms.slice(0, 2)) { const p = MB.roomFlat.unflat(g.g.plan), s = p.pieces.find((q) => q.role === 'stairs' && q.spec.kind === 'stairwell'), n = [Math.round(Math.sin(s.a)), -Math.round(Math.cos(s.a))], h = (Math.abs(n[0]) > 0.5 ? s.rect[2] - s.rect[0] : s.rect[3] - s.rect[1]) / 2, at = (e) => T(g, [s.x + n[0] * (h + e), s.y + n[1] * (h + e)]), a = at(1.1), z = at(-0.6);
      MB.walk.goTo(a[0], a[1], 0, g.frame.z); for (let i = 0; i < 80; i++) { await wait(250); if (MB.interiorsLive.rooms().some((q) => q.lod === 0)) break; } await wait(2500); MB.walk.goTo(a[0], a[1], 0, g.frame.z); await wait(300); const from = off(a), t0 = performance.now(); key('keydown'); try { while (performance.now() - t0 < 9000 && off(z) > 0.25) { const m = MB.walk.where(); MB.walk.look(Math.atan2(z[0] - m.x, z[1] - m.y), -0.1); await new Promise((q) => requestAnimationFrame(q)); } } finally { key('keyup'); } out.push([+from.toFixed(2), +off(z).toFixed(2)]); }
    return out;
  });
  check(`${e.type}: walked from the floor through the door of the stairs, on two floors`, w.length === 2 && w.every((q) => q[0] < 0.4 && q[1] < 0.4), w);
}
await done();
