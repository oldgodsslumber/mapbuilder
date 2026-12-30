// Elevators ridden on foot (js/elevators.js): in the hospital, the museum, the town hall and a tower of eight floors made
// here with two cars side by side. Each elevator is called with E, stepped into, and ridden to every floor it has, up and
// down, walking out at each; a floor is chosen by its number, by the wheel and E, and by a click. Nobody is trapped: the
// doors wait for whoever is in them or in the car, and open again on Esc or on stepping out. The saved rooms are the same
// after as before. node tests/elevators.mjs [hospital museum hall tower ...: only these]. SHOTS=1: pictures too.
import { boot } from './harness.mjs';
const NAMES = ['hospital', 'museum', 'hall', 'tower', 'police', 'fire', 'school', 'navy', 'yacht', 'smallhospital'], last = 'tower', only = process.argv.slice(2).filter((a) => NAMES.includes(a)), run = (only.length ? only : NAMES.slice(0, 4)).sort((a, b) => (a === last) - (b === last));
const t = await boot('elevators' + (process.env.TAG || '')), { page, open, shot, check } = t, W = (fn, arg) => page.evaluate(fn, arg), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
page.on('pageerror', (e) => console.log('PAGE', String(e.stack || e).slice(0, 400)));
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => { HTMLElement.prototype.requestPointerLock = undefined; });
const settle = async () => { for (let i = 0; i < 160; i++) { await sleep(250); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } };
const until = async (fn, arg, ms = 90000) => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await W(fn, arg); if (v) return v; await sleep(120); } return v; };
const press = (k) => W((k) => { document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true })); document.body.dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true })); }, k);
const TYPE = { hospital: ['civic-hospital', 'd-hospital'], museum: ['civic-museum', 'd-museum'], hall: ['civic-town-hall', 'd-town-hall-medium'], police: ['civic-police-station', 'd-police-station'], fire: ['civic-fire-station', 'd-fire-station'], school: ['civic-school', 'd-high-school-small'], navy: ['civic-navy-base', 'd-navy-base'], yacht: ['yacht-club', 'd-yacht-club'], smallhospital: ['civic-hospital', 'd-hospital-small'], tower: ['civic-hospital', 'd-tower'] };
const LOT = { navy: [130, 190], hospital: [57, 96] };

for (const NAME of run) {
  console.log('---- ' + NAME); if (await W(() => MB.walk.state !== 'off')) await W(() => MB.walk.stop());
  const put = await W(([NAME, [type, design], [w, d]]) => {
    const D = MB.doc, B = MB.buildings; D.load(D.newWorld('elevators')); let id;
    if (NAME === 'tower') { // eight floors, the same on each: a hall, three rooms, a stair, two elevators
      const inside = []; for (let k = 0; k < 8; k++) { const n = (s) => s + '-' + k; inside.push({ id: n('h'), floor: k, name: 'Hall', hall: true, rect: [-12, -2, 12, 1] }, { id: n('a'), floor: k, name: 'Supply room', kind: 'supply-room', rect: [-12, -7, -4, -2], face: 'n' }, { id: n('b'), floor: k, name: 'Lounge', kind: 'hospital-waiting', rect: [-4, -7, 4, -2], face: 'n' }, { id: n('c'), floor: k, name: 'On-call room', kind: 'on-call-room', rect: [4, -7, 12, -2], face: 'n' }); }
      inside.push({ id: 'st', floor: 0, to: 7, name: 'Stairs', shaft: 'stairwell', rect: [-11, 1, -8.2, 6.8], face: 's' }, { id: 'el', floor: 0, to: 7, name: 'Elevators', shaft: 'lift', cars: 2, rect: [-2.77, 1, 2.76, 3.08], face: 's' });
      D.transact('design', () => D.add('designs', { id: design, name: 'Tower', buildingType: type, footprint: [[-12, -7], [12, -7], [12, 7], [-12, 7]], floors: 8, floorHeight: 3.6, inside, facadeRules: [{ side: 0, door: 0.5 }] }));
    }
    D.transact('road', () => MB.roads.addRoad({ kind: 'free', x: -200, y: 0 }, { kind: 'free', x: 200, y: 0 }, null, 'residential'));
    D.transact('put', () => { const q = [[w, 8], [w, d], [-w, d], [-w, 8]], lot = { id: D.uid('l', 'lots'), polygon: q, front: [q[0], q[3]], manual: true }; D.add('lots', lot); id = B.create(D.get('lots', lot.id), type, true, design).id; });
    window.SC = id; return { flag: D.get('buildings', id).flag || null };
  }, [NAME, TYPE[NAME], LOT[NAME] || [45, 78]]);
  check(NAME + ': it stands', !put.flag, put); await W(() => MB.view3d.setMode('full')); await settle(); await W(() => MB.insideLive.all());
  await until(() => { const o = MB.insideLive.of(MB.doc.get('buildings', window.SC)); return o && o.rooms.length; });
  // (what is saved: the design's rooms, the building)
  const saved = () => W(async () => { const b = MB.doc.get('buildings', window.SC), d = MB.doc.get('designs', b.designId), h = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s)))].map((v) => v.toString(16)).join(''), rec = await MB.media.get(d.laid[0].r); return [d.laid.length, d.laid[0].k, d.laid[0].cv, d.laid[0].r, rec.bytes.length, await h(JSON.stringify(d)), await h(JSON.stringify(b.interior || null)), await h(JSON.stringify(MB.insideLive.of(b).rooms.map((r) => r.g)))]; });
  const before = await saved(), list = await W(() => MB.elevators.of(MB.doc.get('buildings', window.SC))); console.log(JSON.stringify(list));
  check(NAME + ': its elevators are found, each with a floor to go to', list.length > 0 && list.every((e) => e.works && !e.shut.length), list);
  await W(() => { MB.walk.spawnScooter = false; MB.view3d.lookAt(0, 0, 60, 0, -50); }); await sleep(400); await settle(); await page.click('#v3-walk'); await until(() => MB.walk.state === 'placing', null, 10000);
  const bx = await W(() => { const c = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height * 0.8]; }); await page.mouse.move(...bx); await sleep(400); await page.mouse.click(...bx); await sleep(1000);
  await W(() => { [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === 'First person').click(); });
  // walk straight to a place before (d < 0) or in (d > 0) the car on a floor: { ok, z over the floor, d }
  const go = (e, i, floor, d, ms = 45000, side = 0) => W(async ([key, i, floor, d, ms, side]) => {
    const P = MB.elevators.door(MB.doc.get('buildings', window.SC), key, i, floor), p = [P.x + P.v[0] * d + P.u[0] * side, P.y + P.v[1] * d + P.u[1] * side], t0 = performance.now(), send = (type) => document.body.dispatchEvent(new KeyboardEvent(type, { key: 'w', bubbles: true })), at = () => { const m = MB.walk.where(); return { z: +(m.z - P.z).toFixed(2), d: +((m.x - P.x) * P.v[0] + (m.y - P.y) * P.v[1]).toFixed(2), gap: Math.hypot(p[0] - m.x, p[1] - m.y) }; };
    send('keydown'); try { while (performance.now() - t0 < ms) { const q = at(), m = MB.walk.where(); if (q.gap < 0.22) return { ok: true, ...q }; MB.walk.look(Math.atan2(p[0] - m.x, p[1] - m.y), 0); await new Promise((r) => setTimeout(r, 25)); } } finally { send('keyup'); } return { ok: false, ...at() };
  }, [e.key, i, floor, d, ms, side]);
  const car = (e, i) => W(([k, i]) => MB.elevators.cars().find((c) => c.key === k && c.i === i) || null, [e.key, i]);
  const phase = (e, i, p, ms) => until(([k, i, p]) => { const c = MB.elevators.cars().find((q) => q.key === k && q.i === i); return (p === 'gone' ? !c || c.phase === 'shut' : c && c.phase === p) && (c || true); }, [e.key, i, p], ms);
  const look = (e, i, floor, out, pitch = 0) => W(([k, i, f, out, pitch]) => { const P = MB.elevators.door(MB.doc.get('buildings', window.SC), k, i, f), s = out ? -1 : 1; MB.walk.look(Math.atan2(P.v[0] * s, P.v[1] * s), pitch); }, [e.key, i, floor, out, pitch]);
  const prompt = () => W(() => (document.querySelector('.walk-prompt') || {}).textContent || ''), panel = () => W(() => { const p = document.querySelector('.walk-lift'); return p ? { now: p.querySelector('.walk-lift-now').textContent, floors: [...p.querySelectorAll('button')].map((b) => +b.dataset.floor), text: [...p.querySelectorAll('button')].map((b) => b.textContent) } : null; });
  const pic = async (n) => { if (process.env.SHOTS) { await sleep(900); await shot(`elevators-${NAME}-${n}.png`); } };
  const stand = async (e, i, floor, d) => { // (put before the doors, its rooms round them there)
    await W(([k, i, f, d]) => { const P = MB.elevators.door(MB.doc.get('buildings', window.SC), k, i, f); MB.walk.goTo(P.x + P.v[0] * d, P.y + P.v[1] * d, 0, P.z, true); }, [e.key, i, floor, d]);
    await until(([k, f]) => { const c = MB.interiorsLive.current(), I = MB.interiorsLive.inner; return c && [...I.standing.values()].some((q) => q.at.laid && q.at.laid.floor === f && q.lod === 0 && (q.grp.userData.lifts || []).some((l) => l.key === k) && I.cur().solid && I.cur().solid.has(q.key)); }, [e.key, floor]);
    await W(([k, i, f, d]) => { const P = MB.elevators.door(MB.doc.get('buildings', window.SC), k, i, f); MB.walk.goTo(P.x + P.v[0] * d, P.y + P.v[1] * d, 0, P.z); }, [e.key, i, floor, d]); await sleep(300); // (again, now there is a floor)
  };
  const label = (e, f) => (f >= 0 ? String(f + 1) : e.floors[0] < -1 ? 'B' + -f : 'B');

  for (const e of list.filter((q) => q.works)) for (let i = 0; i < e.cars; i++) {
    const who = `${NAME} ${e.key} car ${i + 1}`, low = e.floors[0], top = e.floors[e.floors.length - 1], main = e === list[0] && !i, full = main || process.env.FULL;
    await stand(e, i, low, -1); await look(e, i, low, false); await sleep(400); check(who + ': E is offered at the doors', /call the elevator/.test(await prompt()), await prompt()); if (main) await pic('closed');
    if (main) { const q = await go(e, i, low, 1, 2500); check(who + ': shut doors are not walked through', !q.ok && q.d < 0.1, q); await stand(e, i, low, -1); }
    await press('e'); check(who + ': the doors open', await phase(e, i, 'open'), await car(e, i)); await look(e, i, low, false); if (main) await pic('open');
    let q = await go(e, i, low, 1.05); check(who + ': stepped in', q.ok && Math.abs(q.z) < 0.1, q); await sleep(200); const p = await panel(); check(who + ': the panel lists its own floors', p && p.floors.slice().reverse().join() === e.floors.join() && p.text.slice().reverse().join() === e.floors.map((f) => label(e, f)).join(), p);
    if (main) { await look(e, i, low, true); await pic('inside'); await look(e, i, low, false, -0.1); await pic('car'); if (process.env.SHOTS) { await W(() => MB.walk.setView('third')); await pic('third'); await W(() => MB.walk.setView('first')); } }
    // every floor on the way up, then from the top every other way down, and the whole way in one
    const way = [...e.floors.slice(1), ...(full ? e.floors.slice(0, -1).reverse() : [low]), ...(e.floors.length > 2 ? [top, low] : [])]; let at = low, n = 0; const bad = [];
    for (const f of way) {
      const how = n++ % 3; if (!(await panel())) { await press('e'); await sleep(150); }
      if (how === 0) for (const c of label(e, f)) await press(c.toLowerCase());
      else if (how === 1) { const l = e.floors, s = Math.sign(f - at); for (let k = l.indexOf(at); k !== l.indexOf(f); k += s) await W((s) => MB.walk.wheel({ deltaY: -s }), s); await press('e'); }
      else await W((f) => document.querySelector(`.walk-lift button[data-floor="${f}"]`).click(), f);
      if (main && n === 1) { await phase(e, i, 'riding'); await sleep(500); await look(e, i, low, true); await pic('riding'); }
      const c = await until(([k, i, f]) => { const c = MB.elevators.cars().find((q) => q.key === k && q.i === i); return c && c.at === f && c.phase === 'open' && c; }, [e.key, i, f]), out = await go(e, i, f, -1.0);
      const on = await W((f) => { const o = MB.insideLive.of(MB.doc.get('buildings', window.SC)), m = MB.walk.where(), cur = MB.interiorsLive.current(), r = cur && o.rooms.find((q) => q.unit === cur.unit); return { floor: r && r.floor, z: +(m.z - o.z0 - f * o.fh).toFixed(2) }; }, f);
      if (!c || !out.ok || Math.abs(out.z) > 0.12 || on.floor !== f || Math.abs(on.z) > 0.12) bad.push({ from: at, to: f, how, c, out, on });
      if (main && f === top && n < e.floors.length + 1) { await look(e, i, f, true); await pic('arrived'); await W(([k, i, f]) => { const P = MB.elevators.door(MB.doc.get('buildings', window.SC), k, i, f); MB.walk.look(Math.atan2(P.v[0], P.v[1]), 0); }, [e.key, i, f]); await pic('arrived-doors'); }
      at = f; if (!/open/.test(((await car(e, i)) || {}).phase || '')) { await press('e'); await phase(e, i, 'open'); } const back = await go(e, i, f, 1.05); if (!back.ok) { bad.push({ back: f, ...back, c: await car(e, i) }); break; }
    }
    check(`${who}: ridden ${way.length} times, to ${way.map((f) => label(e, f)).join(' ')}, walked out at each`, !bad.length, bad);
    if (!main) { await go(e, i, at, -1); continue; }
    // ---- nobody is trapped
    await sleep(9000); let c = await car(e, i); check(who + ': no floor chosen, the doors stand open however long', c && c.phase === 'open' && c.inside, c);
    const other = e.floors.find((f) => f !== at); await until(() => !!document.querySelector('.walk-lift') || (document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'e', bubbles: true })), false)); await W((f) => MB.elevators.pick(f), other); await phase(e, i, 'closing', 8000); await press('Escape'); await sleep(200); c = await phase(e, i, 'open', 15000); check(who + ': Esc as the doors shut opens them again', c && c.at === at && (await W(() => MB.walk.state)) === 'walking', c);
    await W((f) => MB.elevators.pick(f), other); const left = await go(e, i, at, -1.0, 30000), t1 = await phase(e, i, 'gone', 40000); c = await car(e, i); check(who + ': stepped out before they shut: it does not leave, and you are out', left.ok && t1 && (!c || c.at === at), [left, c]);
    await press('e'); await phase(e, i, 'open'); await go(e, i, at, 0.12); await sleep(8000); c = await car(e, i); check(who + ': the doors wait for someone in the doorway', c && /open/.test(c.phase), c);
    await go(e, i, at, -1.2); check(who + ': and shut once they are clear', await phase(e, i, 'gone', 40000), await car(e, i)); const w = await go(e, i, at, 1, 2500); check(who + ': shut again, they are not walked through', !w.ok && w.d < 0.1, w);
    // (left at one floor, called from another)
    await stand(e, i, other, -1); await press('e'); c = await phase(e, i, 'open'); check(who + ': called to another floor, it comes', c && c.at === other, c);
    // (stopping the walk while it stands open leaves nothing behind)
  }
  check(NAME + ': the saved rooms are as they were', JSON.stringify(await saved()) === JSON.stringify(before), before);
  await W(() => MB.walk.stop()); await sleep(700); check(NAME + ': nothing left once the walk stops', await W(() => !MB.elevators.cars().length && !document.querySelector('.walk-lift')));
}
if (run.includes('tower')) { // a hall saved before each car of a pair had a way in of its own: its wall runs across their doors, so they stay shut and nothing is offered
  const q = await W(async () => { const N = MB.inside, was = N.carDoors, D = MB.doc, d = D.list('designs').find((e) => e.id === 'd-tower'), P = () => MB.elevators.of(D.get('buildings', window.SC)); const now = P(); N.carDoors = () => [null]; D.transact('t', () => D.update('designs', d.id, { floorHeight: 3.61 })); await new Promise((r) => setTimeout(r, 800)); await MB.insideLive.all(); N.carDoors = was; for (let i = 0; i < 150; i++) { await new Promise((r) => setTimeout(r, 200)); const l = P(); if (l.length && !l[0].works) return { l, now }; } return { l: P(), now }; });
  check('a pair behind a wall is left shut', q.now[0].works && q.l.length === 1 && !q.l[0].works, q);
}
await t.done();
