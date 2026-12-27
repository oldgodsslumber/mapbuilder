// The yacht club every map has in its list of designs (js/civic-designs.js), put down on a lot that runs into the sea:
// its grounds are laid out to suit the shore (js/shore-plan.js, js/shore-3d.js), and a person can walk all of them,
// from the street to the front door, down to the boats and out to the float.
import { boot } from './harness.mjs';
const t = await boot('shore-walk'), { page, open, shot, check } = t, W = (fn, arg) => page.evaluate(fn, arg), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
const old = await W(() => { const w = MB.doc.newWorld('old'); w.version = 119; w.designs = []; w.styleLibrary.buildingTypes = w.styleLibrary.buildingTypes.filter((x) => x.id !== 'yacht-club'); const m = MB.doc.migrate(w); return { design: m.designs.some((d) => d.id === 'd-yacht-club'), type: m.styleLibrary.buildingTypes.some((x) => x.id === 'yacht-club') }; });
check('an older map gets the yacht club too', old.design && old.type, old);
const r = await W(() => {
  const D = MB.doc, Tn = MB.terrain, B = MB.buildings; D.load(D.newWorld('shore')); Tn.ensure(); const N = Tn.N, c = Tn.cell(), e = Tn.extent(), Z = Tn.heights().slice(), sea = Tn.seaLevel();
  // (a bank from the street down to a low shore, the sea past it)
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = e[0] + i * c, y = e[1] + j * c, s = 84 + 3 * Math.sin(x / 19), bank = Math.max(0, Math.min(1, (36 - y) / 26)); Z[j * N + i] = sea + (y > s ? Math.max(-2, (s - y) * 0.3) : (1.3 + 3.6 * bank) * Math.min(1, (s - y) / 4)); }
  Tn.setBase(Z); Tn.version++; let id;
  D.transact('road', () => MB.roads.addRoad({ kind: 'free', x: -260, y: 0 }, { kind: 'free', x: 260, y: 0 }, null, 'residential'));
  D.transact('put', () => { const lot = { id: D.uid('l', 'lots'), polygon: [[-100, 6], [60, 6], [60, 92], [-100, 92]], front: [[-100, 6], [60, 6]], manual: true }; D.add('lots', lot); id = B.create(D.get('lots', lot.id), 'yacht-club', true, 'd-yacht-club').id; });
  const b = D.get('buildings', window.YC = id), S = b.resolved.shore, again = B.resolve(b).shore; return { flag: b.flag || null, dir: b.resolved.frontDir, notes: S && S.notes, kinds: S && [...new Set(S.areas.map((a) => a.kind))], stalls: S && S.stalls.length, same: JSON.stringify(S) === JSON.stringify(again), inside: D.get('designs', 'd-yacht-club').inside.length };
});
console.log(JSON.stringify(r)); check('it stands on its lot, its inside laid out', !r.flag && r.inside > 15, r); check('the grounds are laid out with nothing amiss', r.notes && !r.notes.length, r.notes); check('the same grounds every time', r.same);
for (const k of ['pier', 'float', 'terrace', 'boat yard', 'launching ramp', 'hoist', 'driveway', 'parking', 'signal mast', 'race hut']) check('it has: ' + k, (r.kinds || []).includes(k), r.kinds);
await W(() => MB.view3d.setMode('full'));
const settle = async () => { for (let i = 0; i < 240; i++) { await sleep(250); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } }; await settle(); 

await W(() => { MB.walk.spawnScooter = false; MB.view3d.lookAt(0, 16, 50, 0, -50); }); await sleep(500); await settle(); await page.click('#v3-walk'); for (let i = 0; i < 40; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const bx = await W(() => { const c = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height * 0.8]; }); for (const f of [0, 60, -60, 150]) { await page.mouse.move(bx[0] + f, bx[1]); await sleep(500); await page.mouse.click(bx[0] + f, bx[1]); await sleep(900); if (await W(() => MB.walk.state !== 'placing')) break; } 
const out = await W(async () => {
  HTMLElement.prototype.requestPointerLock = undefined; const wk = MB.walk, S = MB.doc.get('buildings', window.YC).resolved.shore, at = MB.shorePlan.world(S), A = (k, i = 0) => S.areas.filter((a) => a.kind === k)[i].rect, mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
  const L = [wk.state], T00 = performance.now();
  const F = A('float'), P = A('pier'), T = A('terrace'), D = A('driveway'), Y = A('boat yard'), R = A('launching ramp'), st = S.areas.find((a) => a.kind === 'steps'), sr = st.rect, sw = S.areas.filter((a) => a.kind === 'side walk'), hw = S.areas.filter((a) => a.kind === 'harbor walk'), fw = A('front walk'), sm = (sr[1] + sr[3]) / 2, pu = mid(P)[0];
  const RT = {
    'the drive': [[mid(D)[0], D[1] + 0.5], [mid(D)[0], D[3] + 2]], 'street to door': [[mid(fw)[0], fw[1] + 0.3], [mid(fw)[0], fw[3]]],
    'parking up to the door': [[mid(sw[sw.length - 1].rect)[0], sw[sw.length - 1].rect[3] - 0.5], [mid(sw[sw.length - 1].rect)[0], sm], [mid(fw)[0], sm]],
    'yard to terrace': (() => { const [a, c] = hw.map((x) => mid(x.rect)), e = hw[0].rect[0] > mid(T)[0], tu = e ? T[2] - 3.2 : T[0] + 3.2; return c ? [[mid(Y)[0] + (e ? -6 : 6), Y[3] - 1.4], [c[0], Y[3] - 1.2], [c[0], a[1]], [tu, a[1]]] : [[(e ? hw[0].rect[2] : hw[0].rect[0]) + (e ? 0.8 : -0.8), a[1]], [tu, a[1]]]; })(),
    'terrace to float': [[T[2] - 1, T[3] - 0.6], [pu, T[3] - 0.6], [pu, P[3]], [pu, mid(F)[1]], [F[0] + 1.5, mid(F)[1] - 0.6]], 'float to terrace': [[pu, mid(F)[1]], [pu, T[3] - 4]],
    'down the ramp': [[mid(R)[0], R[1] - 1], [mid(R)[0], R[1] + 12]], 'into the hut': [[mid(hw[0].rect)[0] - 2, mid(hw[0].rect)[1]], [mid(A('race hut'))[0], A('race hut')[1] - 0.7], [mid(A('race hut'))[0], mid(A('race hut'))[1] - 0.3]] };
  const key = (t) => dispatchEvent(new KeyboardEvent(t, { key: 'w', code: 'KeyW', bubbles: true }));
  for (const n in RT) { const w = RT[n].map((p) => at(...p)); wk.goTo(...w[0]); key('keydown'); const z = [wk.where().z]; let ok = true, why = null; for (const q of w.slice(1)) { let k = 0, bd = 1e9, bk = 0; for (; k < 1500; k++) { const m = wk.where(), dx = q[0] - m.x, dy = q[1] - m.y; const dd = Math.hypot(dx, dy); if (dd < 0.35) break; if (dd < bd - 0.05) (bd = dd), (bk = k); if (k - bk > 60 || performance.now() - T00 > 90000) k = 1500; wk.look(Math.atan2(dx, dy)); wk.tick(1 / 20); } z.push(wk.where().z); if (k >= 1500) { ok = false; const m = wk.where(), d = Math.hypot(q[0] - m.x, q[1] - m.y); why = [wk.whyNot(m.x + ((q[0] - m.x) / d) * 0.15, m.y + ((q[1] - m.y) / d) * 0.15), [(m.x - S.o[0]) * S.u[0] + (m.y - S.o[1]) * S.u[1], (m.x - S.o[0]) * S.v[0] + (m.y - S.o[1]) * S.v[1]]]; break; } } key('keyup'); L.push([n, ok, z.map((v) => +(v - S.sea).toFixed(2)), why]); }
  return L; });
for (const [name, ok, z, why] of out.slice(1)) check('walked: ' + name, ok, { z, why });
await shot('shore-walk.png'); await t.done();
