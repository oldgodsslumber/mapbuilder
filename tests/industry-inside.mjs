// The insides of the warehouses, trucking places and trade shops (js/industry-inside.js, js/industry-live.js): every kind on lots of
// its size, over several seeds: every room furnished and reached on foot, nothing in the way of a door, the same twice;
// then some of them standing on the map: laid out once and saved, their doors where the building has them, walked into.
//   node tests/industry-inside.mjs [kind,kind..]     SEEDS=6 for more of each
import { boot } from './harness.mjs';
const only = process.argv[2] ? process.argv[2].split(',') : null, SEEDS = +(process.env.SEEDS || 3), t = await boot('industry-inside'), { page, open, check, done } = t, W = (fn, arg) => page.evaluate(fn, arg), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => MB.interiorsLive.load()); await page.addScriptTag({ url: 'js/trades-inside.js' }); await page.addScriptTag({ url: 'js/factory-inside.js' }); await page.addScriptTag({ url: 'js/industry-inside.js' });
// [type, lots]: each in a region that has it (a Japanese one lays it out the Japanese way)
const L = [['warehouse', [[90, 80], [60, 55]]], ['nyo-wholesale', [[35, 42], [20, 40]]], ['cne-cold-storage', [[60, 55], [40, 45]]], ['btd-rail-warehouse', [[60, 55], [45, 50]]], ['nyc-warehouse', [[50, 45], [30, 40]]], ['nsg-wharf-shed', [[60, 45]]], ['sfd-pier-shed', [[70, 60]]], ['smw-self-storage', [[70, 80]]], ['nyc-self-storage', [[50, 45], [35, 42]]],
  ['distribution-center', [[160, 120]]], ['chb-truck-terminal', [[110, 70]]], ['chl-loading-dock', [[17, 32], [13, 30]]], ['ne-delivery-depot', [[90, 62], [60, 58]]], ['rjr-logistics', [[58, 58]]], ['tkr-depot', [[16, 22], [13, 19]]], ['tkm-service', [[14, 19]]], ['tkm-mail-terminal', [[60, 43]]], ['tkb-logistics', [[120, 57]]], ['tke-depot', [[9, 15]]],
  ['nyc-garage', [[12, 30]]], ['laf-auto-body', [[30, 42]]], ['chb-garage-row', [[15, 38]]], ['nsg-canal-workshop', [[12, 30]]], ['sgf-boat-works', [[30, 50]]], ['okn-printworks', [[16, 24]]], ['nfq-cooperage', [[10, 26]]], ['rfl-implement-dealer', [[60, 80]]], ['jht-lumber-yard', [[30, 50]]]];
const home = (id) => W((id) => ((MB.buildings.type(id).fills || []).find((f) => f.biome) || {}).biome || 'suburban-midwest', id);
const build = (type, biome, lots, n) => W(([type, biome, lots, n]) => {
  const D = MB.doc, B = MB.buildings, w = D.newWorld('in'), ids = []; w.meta.baseBiome = biome; D.load(w); let x = 0; const row = []; for (let i = 0; i < n; i++) for (const [a, d] of lots) { row.push([x, a, d]); x += a + 20; }
  D.transact('road', () => MB.roads.addRoad({ kind: 'free', x: -40, y: 0 }, { kind: 'free', x: x + 40, y: 0 }, null, 'residential-street'));
  D.transact('put', () => { for (const [x0, a, d] of row) { const q = [[x0 + a, 8], [x0 + a, 8 + d], [x0, 8 + d], [x0, 8]], lot = { id: D.uid('l', 'lots'), polygon: q, front: [q[0], q[3]], manual: true }; D.add('lots', lot); ids.push(B.create(D.get('lots', lot.id), type, true).id); } }); window.IDS = ids; return ids.length;
}, [type, biome, lots, n]);
for (const [type, lots] of L) {
  if (only && !only.some((o) => type.includes(o))) continue; const known = await W((id) => !!MB.buildings.type(id), type); if (!known) { check(`${type}: a type of the library`, false); continue; }
  await build(type, await home(type), lots, SEEDS);
  const r = await W(() => {
    const IN = MB.industryInside, bad = {}, kinds = new Set(); let floors = 0, pieces = 0, none = 0; const say = (s) => (bad[s] = (bad[s] || 0) + 1);
    for (const id of window.IDS) { const b = MB.doc.get('buildings', id), ind = MB.industryPlan.of(b); if (!ind) { none++; continue; }
      const got = IN.place(ind, { seed: b.seed }), up = new Set(got.zones.map((z) => z.floor)); if (!up.has(0)) say('no ground floor');
      if (JSON.stringify(IN.place(ind, { seed: b.seed })) !== JSON.stringify(got)) say('not the same twice');
      ind.floors.forEach((f, k) => { if (!up.has(f.from - 1)) return; const Q = IN.ask(ind, k, { seed: b.seed }), p = IN.plan(Q); floors++; pieces += p.pieces.length; for (const a of Q.rooms) kinds.add(a.kind); for (const l of IN.lacks(p, Q)) say(l.replace(/[\d.]+( of [\d.]+ m2)?/g, '#')); for (const d of p.doors) if (d.wall === 'inner') { const w = p.walls[d.wi], ax = w.x1 - w.x0 > w.y1 - w.y0, z = ax ? [d.x - d.w / 2 + 0.1, w.y0 - 0.5, d.x + d.w / 2 - 0.1, w.y1 + 0.5] : [w.x0 - 0.5, d.x - d.w / 2 + 0.1, w.x1 + 0.5, d.x + d.w / 2 - 0.1]; if (p.pieces.some((e) => !e.flat && !e.through && e.z0 < 1.9 && e.rect[0] < z[2] && e.rect[2] > z[0] && e.rect[1] < z[3] && e.rect[3] > z[1])) say('something before a door'); } }); }
    return { floors, pieces, none, bad, kinds: [...kinds] };
  });
  check(`${type}: every room furnished and reached on foot, the same twice`, r.floors > 0 && !Object.keys(r.bad).length, Object.keys(r.bad).length || !r.floors ? r : `${r.floors} floors, ${r.pieces} things: ${r.kinds.join(', ')}`);
}
// on the map
for (const [type, lots] of [['warehouse', [[90, 80]]], ['distribution-center', [[160, 120]]], ['ne-delivery-depot', [[90, 62]]], ['nyc-warehouse', [[50, 45]]], ['laf-auto-body', [[30, 42]]], ['nyc-garage', [[12, 30]]]]) {
  if (only && !only.some((o) => type.includes(o))) continue; await build(type, 'suburban-midwest', lots, 1); await W(() => MB.view3d.setMode('full')); for (let i = 0; i < 200; i++) { await sleep(200); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
  const r = await W(async () => { const b = MB.doc.get('buildings', window.IDS[0]), IV = MB.industryLive, wait = async (f) => { for (let i = 0; i < 100 && !f(); i++) await new Promise((q) => setTimeout(q, 100)); }; await IV.all(); const n = (b.baked || []).filter((e) => e.unit === 'in').length, ref = n && b.baked.find((e) => e.unit === 'in').r; await IV.all(); await wait(() => { const o = MB.insideLive.of(b); return !o || !o.wait; }); const o = MB.insideLive.of(b); if (!o) return { n, takes: IV.takes(b) };
    const wins = MB.view3d.buildingWins(b.id), g = o.rooms[0], at = MB.insideLive.at(b, g.unit, wins); return { n, again: b.baked.filter((e) => e.unit === 'in' && e.r === ref).length, rooms: o.rooms.length, ways: at.exits.length, missing: MB.roomBake.missing().length, exit: at.exits[0], z: g.frame.z, frame: g.frame, W: g.g.W, D: g.g.D }; });
  check(`${type} on the map: laid out once and saved, a way in where the building has its door`, r.n === 1 && r.again === 1 && r.ways > 0 && r.missing === 0, r);
  // in from the yard at a door for people, up its steps, on to the floor
  await W(() => { HTMLElement.prototype.requestPointerLock = undefined; MB.walk.spawnScooter = false; }); if (await W(() => MB.walk.state === 'off')) { await W(() => MB.view3d.lookAt(0, 0, 60, 0, -50)); await sleep(500); await page.click('#v3-walk'); for (let i = 0; i < 40; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; } const bx = await W(() => { const c = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height * 0.8]; }); await page.mouse.move(...bx); await sleep(300); await page.mouse.click(...bx); await sleep(800); await W(() => { const e = [...document.querySelectorAll('button')].find((q) => q.textContent.trim() === 'First person'); if (e) e.click(); }); }
  const w = await W(async () => {
    const b = MB.doc.get('buildings', window.IDS[0]), o = MB.insideLive.of(b), g = o.rooms[0], p = MB.roomFlat.unflat(g.g.plan), { W: gw, D: gd } = g.g, l = p.doors.filter((d) => d.wall !== 'inner' && d.w < 2.3), d = l.find((q) => q.wall === 'front') || l[0], at = (e, u = 0) => MB.interiors.toMap(g.frame, ...{ front: [d.x + u, -e], back: [d.x + u, gd + e], left: [-e, d.x + u], right: [gw + e, d.x + u] }[d.wall], 0), z = at(-1.1), wait = (ms) => new Promise((r) => setTimeout(r, ms)), key = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyW', key: 'w', bubbles: true })), off = (q) => { const m = MB.walk.where(); return Math.hypot(m.x - q[0], m.y - q[1]); }, now = [];
    const to = async (q) => { const t0 = performance.now(); key('keydown'); try { while (performance.now() - t0 < 7000 && off(q) > 0.3) { const m = MB.walk.where(); MB.walk.look(Math.atan2(q[0] - m.x, q[1] - m.y), -0.1); await new Promise((r) => requestAnimationFrame(r)); } } finally { key('keyup'); } now.push([+off(q).toFixed(2), +(MB.walk.where().z - o.z0).toFixed(2)]); };
    // (its steps run along the wall, one way or the other)
    let from = 0; for (const s of [1, -1, 1, -1]) { const foot = at(0.75, s * (d.w / 2 + 3.6)); MB.walk.goTo(foot[0], foot[1], 0); for (let i = 0; i < 80; i++) { await wait(250); if (MB.interiorsLive.rooms().some((q) => q.lod === 0)) break; } await wait(2000); from = MB.walk.where().z; await to(at(0.62)); await to(z); await wait(300); if (off(z) < 0.7) break; }
    const m = MB.walk.where(); return { door: d.wall, from: +(from - o.z0).toFixed(2), off: +Math.hypot(m.x - z[0], m.y - z[1]).toFixed(2), z: +(m.z - o.z0).toFixed(2), lifts: (MB.elevators.of(b) || []).map((e) => [e.floors.length, e.works]), floors: o.rooms.length, now };
  });
  check(`${type}: walked in at its ${w.door} door`, w.off < 0.7 && Math.abs(w.z) < 0.12, w); if (w.floors > 1) check(`${type}: an elevator that works to every floor`, w.lifts.some((q) => q[1] && q[0] === w.floors), w.lifts);
  await W(() => { const e = [...document.querySelectorAll('button')].find((q) => q.textContent.trim() === 'Stop walking'); if (e) e.click(); }); await sleep(400);
}
await done();
