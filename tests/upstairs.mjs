// The way up over a colonial shop (js/upstairs.js, APARTMENTS_PLAN.md step 3): a new shop building has a street
// door of its own beside its shops, a stair behind it and a floor over them you can walk to; the shops keep
// their rooms and doors; a building placed before there were stairs has none, whatever is edited on it.
import { boot } from './harness.mjs';
const t = await boot('upstairs');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
page.on('pageerror', (e) => console.log('PAGEERR', e.message));
page.on('console', (m) => { if (m.type() === 'warn' || m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
// (pictures without the page's bars and messages: SHOTS=<a name for them>, PICK=<which building>, TYPE=<its type>)
const shot = async (name) => {
  if (process.env.SHOTS) await W(() => { const c = MB.view3d.walkHost().renderer.domElement; for (const e of document.querySelectorAll('body *')) if (!e.contains(c) && !c.contains(e) && e !== c && e.closest('svg') !== e && getComputedStyle(e).position !== 'static') e.style.visibility = 'hidden'; });
  await t.shot(name.replace('upstairs-', 'upstairs-' + (process.env.SHOTS || '')));
};
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  const w = MB.doc.newWorld('up'); w.meta.baseBiome = 'northeast-colonial'; MB.doc.load(w);
  MB.doc.transact('m', () => { for (const y of [0, 140]) MB.roads.addRoad({ kind: 'free', x: -200, y }, { kind: 'free', x: 200, y }, null, 'residential'); });
  MB.doc.transact('z', () => { for (const s of MB.doc.list('roads.segments')) for (const k of [1, -1]) MB.zones.setZone(s.id, k, 'commercial', k > 0 ? 'low' : 'medium', { biome: 'northeast-colonial' }); });
});
const a = await W(async () => {
  await MB.view3d.cookbookReady(); await MB.interiorsLive.load();
  const D = MB.doc, B = MB.buildings, V3 = MB.view3d, out = { n: 0, none: [], noAt: [], rooms: 0, lost: [], narrow: 99, onWin: 0, kinds: {}, over: [], backs: [], gaps: [] };
  for (const b of D.list('buildings')) {
    if (!B.UPSTAIRS.includes(b.buildingType)) continue;
    const r = b.resolved, fh = r.floorHeight || B.type(b.buildingType).floorHeight || 3.6;
    out.n++;
    if (!r.stair) { out.none.push(b.buildingType + ' ' + r.floors); continue; }
    const wins = V3.openingsOf(b).wins, at = MB.upstairs.at(b, wins, fh), key = b.buildingType + r.floors + (r.shops || [1]).length;
    if (!at) { out.noAt.push(key); continue; }
    out.kinds[key] = (out.kinds[key] || 0) + 1;
    MB.upstairs.plan(b, at);
    const s0 = at.core.stair, gap = Math.min(s0.x0, at.room.W - s0.x1);
    if (gap > 0.02 && gap < 3) out.gaps.push(key + ' ' + gap.toFixed(2)); // (a sliver of floor beside it)
    // (the walls round the landing clear of the street's windows)
    for (const f of at.core.floors) for (const x of [f.x0, f.x1]) if (x > 0.1 && x < at.room.W - 0.1 && at.floors[1].holes.some((h) => h.wall === 'front' && x > h.a - 0.06 && x < h.b + 0.06)) { out.onWin++; (out.wins = out.wins || []).push(key + " " + r.stair.x + " L" + at.room.W + " " + r.stair.k); break; }
    const units = r.shops && r.shops.length > 1 ? r.shops.map((s, i) => i) : [null];
    for (const u of units) {
      const q = MB.interiors.fromBuilding(b, wins, fh, u);
      if (!q) { out.lost.push(key + '/' + u); continue; }
      out.rooms++; out.narrow = Math.min(out.narrow, q.room.W);
      if (q.room.backAt == null) out.backs.push(key + '/' + u);
      // (the shop's room clear of the stair's strip)
      const x0 = (q.frame.o[0] - at.frame.o[0]) * at.frame.u[0] + (q.frame.o[1] - at.frame.o[1]) * at.frame.u[1], S = at.core.stair;
      if (x0 < S.x1 + 0.05 && x0 + q.room.W > S.x0 - 0.05) out.over.push(key + '/' + u + ' ' + [x0, x0 + q.room.W, S.x0, S.x1].map((v) => v.toFixed(2)));
    }
  }
  return out;
});
console.log(JSON.stringify(a));
check('every new colonial shop of two floors or more has a way up', a.n > 30 && !a.none.length && !a.noAt.length, a);
check('every shop beside a stair still has its room, 4 m wide or more, clear of the stair', !a.lost.length && !a.over.length && a.narrow >= 4, a);
check('a stair at the end of a building stands against its side wall', !a.gaps.length, a.gaps);
check('each of those shops has its back door', !a.backs.length, a.backs);
check('nearly no landing wall meets a street window', a.onWin <= a.n * 0.1, a.onWin);
const old = await W(() => {
  const D = MB.doc, B = MB.buildings, b = D.list('buildings').find((q) => q.resolved.stair && q.resolved.shops), keep = JSON.stringify(b.resolved.stair), out = {};
  D.transact('w', () => D.update('buildings', b.id, { overrides: { wallColor: '#aabbcc' } })); out.painted = JSON.stringify(b.resolved.stair) === keep;
  // (as a map from before saved it)
  const c = D.list('buildings').find((q) => q !== b && q.resolved.stair && q.resolved.shops); delete c.resolved.stair; if (c.resolved.made) c.resolved.made = '1';
  D.transact('w', () => D.update('buildings', c.id, { overrides: { wallColor: '#aabbcc' } })); out.old = !c.resolved.stair;
  D.transact('w', () => D.update('buildings', c.id, { overrides: { floors: 3 } })); out.taller = !c.resolved.stair;
  D.transact('w', () => D.update('buildings', c.id, { seed: 4242 })); out.rerolled = !!c.resolved.stair || c.resolved.floors < 2;
  return out;
});
check('an edit keeps the stair where it was; a building from before has none until it is rolled again', old.painted && old.old && old.taller && old.rerolled, old);

// ---- on foot
await W(() => MB.view3d.setMode('full'));
const settle = async () => { for (let i = 0; i < 120; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } };
await settle();
const pick = await W(([want, type]) => {
  const b = MB.doc.list('buildings').filter((q) => q.resolved.stair && (type ? q.buildingType === type : q.resolved.floors === 3 && q.resolved.shops)).sort((p, q) => Math.abs(p.resolved.footprint[0][0]) - Math.abs(q.resolved.footprint[0][0]))[+want || 0];
  const f = b.resolved.footprint[0]; MB.view3d.lookAt(f[0], f[1], 60, 0, -50); return b.id;
}, [process.env.PICK || 0, process.env.TYPE || '']);
await sleep(800); await settle();
await W(() => { MB.walk.spawnScooter = false; }); await page.click('#v3-walk');
for (let i = 0; i < 40; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
const bx = await W(() => { const c = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height * 0.2]; });
await page.mouse.move(bx[0], bx[1]); await sleep(400); await page.mouse.click(bx[0], bx[1]); await sleep(1200);
await W(() => MB.walk.setView('first'));
// (a point of the stair's frame in map coordinates, and the way to face)
await W((id) => {
  const b = MB.doc.get('buildings', id); window.AT = MB.upstairs.at(b, MB.view3d.buildingWins(id), b.resolved.floorHeight || MB.buildings.type(b.buildingType).floorHeight || 3.6);
  window.P = (x, y) => MB.interiors.toMap(AT.frame, x, y, 0); window.yawTo = (x, y) => { const m = MB.walk.where(), q = P(x, y); return Math.atan2(q[0] - m.x, q[1] - m.y); };
  const q = P(AT.room.door.x, -7); MB.walk.goTo(q[0], q[1]); const e = P(AT.room.door.x, 0); MB.walk.look(Math.atan2(e[0] - q[0], e[1] - q[1]), 0.12);
}, pick);
await sleep(9000); await shot('upstairs-1-street.png');
await W(() => { const q = P(AT.room.door.x, -1.3); MB.walk.goTo(q[0], q[1]); MB.walk.look(yawTo(AT.room.door.x, 3), -0.05); });
for (let i = 0; i < 80; i++) { await sleep(250); if (await W(() => { const c = MB.interiorsLive.current(); return c && c.unit === 'up'; })) break; }
await sleep(500);
const e = await W(() => { const c = MB.interiorsLive.current(); return { unit: c && c.unit, prompt: MB.interiorsLive.prompt() }; });
check('at the street door: the stair is the room you are at, and the door opens on E', e.unit === 'up' && /open the door/.test(e.prompt), e);
await page.keyboard.press('KeyE'); await sleep(1500); await shot('upstairs-2-door.png');
// walk to each point in turn as a person does: turn to it, hold W
const go = async (x, y, z, ms = 9000) => {
  await page.keyboard.down('KeyW');
  let d = null;
  for (const t0 = Date.now(); Date.now() - t0 < ms;) {
    d = await W(([x, y]) => { MB.walk.look(yawTo(x, y), -0.05); const m = MB.walk.where(), q = P(x, y); return [Math.hypot(q[0] - m.x, q[1] - m.y), m.z - AT.frame.z, (MB.interiorsLive.current() || {}).unit]; }, [x, y]);
    if (d[0] < 0.25) break;
    await sleep(40);
  }
  await page.keyboard.up('KeyW'); await sleep(250);
  const ok = d[0] < 0.4 && Math.abs(d[1] - z) < 0.12;
  console.log('to', x.toFixed(1), y.toFixed(1), 'z', z, '->', d.map((v) => (typeof v === 'number' ? +v.toFixed(2) : v)).join(' '));
  return ok;
};
const S = await W(() => { const c = AT.core, s = c.stair; return { x0: s.x0, x1: s.x1, yF: s.yF, yT: s.yT, yL: s.yL, fh: AT.room.fh, W: AT.room.W, D: AT.room.D, floors: c.floors }; });
const mid = (S.x0 + S.x1) / 2, land = (S.yT + S.yL) / 2, way = [];
way.push(['in at the street door', await go(mid, S.yF * 0.6, 0)]);
await W(([x, y]) => MB.walk.look(yawTo(x, y), 0.25), [mid, S.yT]); await sleep(300); await shot('upstairs-3-stair.png');
way.push(['up to the first landing', await go(mid, land, S.fh, 15000)]);
const h = S.floors[0].hall, hx = h ? (h[0] + h[2]) / 2 : mid;
await W(([x, y]) => MB.walk.look(yawTo(x, y), -0.1), [hx, 0.3]); await sleep(1200); await shot('upstairs-4-landing.png');
const f0 = S.floors[0], outX = f0.x1 < S.W - 1.5 ? f0.x1 + 1.2 : f0.x0 - 1.2;
// (E opens the flat's door)
const flatDoor = async () => { await W(([x, y]) => MB.walk.look(yawTo(x, y), -0.05), [outX, land]); const p = await W(() => MB.interiorsLive.prompt()); await page.keyboard.press('KeyE'); await sleep(1300); return p; };
const side = outX > mid ? 1 : -1;
await go(outX - side * 1.75, land, S.fh);
const shutAt = await go(outX, land, S.fh, 1500);
const p1 = await flatDoor();
check('a flat\'s door is shut until E opens it', !shutAt && /open the door/.test(p1), { shutAt, p1 });
way.push(['through a flat\'s door', await go(outX - side * 0.5, land, S.fh)]);
await W(([x, y]) => MB.walk.look(yawTo(x, y), 0), [outX > mid ? S.W - 0.5 : 0.5, 0.5]); await sleep(900); await shot('upstairs-5-floor.png');
way.push(['back to the landing', await go(mid, land, S.fh)]);
if (h) {
  way.push(['along the hall', (await go(hx, land, S.fh)) && (await go(hx, S.yF * 0.5, S.fh))]);
  way.push(['to the next flight', await go(mid, S.yF * 0.5, S.fh)]);
  way.push(['up to the top landing', await go(mid, land, 2 * S.fh, 15000)]);
  await W(([x, y]) => MB.walk.look(yawTo(x, y), -0.25), [mid, 0]); await sleep(900); await shot('upstairs-6-top.png');
  way.push(['and all the way down', (await go(mid, S.yF * 0.5, S.fh, 15000)) && (await go(hx, S.yF * 0.5, S.fh)) && (await go(hx, land, S.fh)) && (await go(mid, land, S.fh))]);
}
way.push(['down to the street door', await go(mid, S.yF * 0.6, 0, 15000)]);
way.push(['out to the street', await W(() => 1) && (await go(mid, -1.2, 0))]);
check('the whole way up and down, walked', way.every((w) => w[1]), way.filter((w) => !w[1]).map((w) => w[0]));
// ---- every flat, on paper and on foot: planned for these buildings, each room reached from the landing by
// someone 0.5 m wide through its open doors, every room to live in with a window, no wall over one
const fl = await W(async (max) => {
  const D = MB.doc, B = MB.buildings, U = MB.upstairs, out = { buildings: 0, flats: 0, rooms: 0, bad: [], shut: [], dark: [], crossed: [], none: [], beds: {} };
  const list = D.list('buildings').filter((b) => b.resolved.stair).slice(0, max);
  for (const b of list) {
    const at = U.at(b, MB.view3d.openingsOf(b).wins, b.resolved.floorHeight || B.type(b.buildingType).floorHeight || 3.6), F = await MB.roomBake.flats(b, at), P = U.plan(b, at, F), id = b.buildingType + ' ' + b.id;
    out.buildings++;
    if (!F || F.bad) { out.bad.push(id); continue; }
    // (the doorways, not the leaves standing open in them)
    const tris = U.solids(Object.assign({}, P, { doors: P.doors.map((d) => Object.assign({}, d, { swung: [] })) }), P.doors.map(() => true)), { W, D: dep, fh } = at.room, N = 0.1, nx = Math.ceil(W / N), ny = Math.ceil(dep / N);
    F.floors.forEach((f, k) => {
      // (what stands between ankle and head on this floor, on a 0.1 m grid grown by 0.25 m)
      const Z = (k + 1) * fh, hit = new Uint8Array(nx * ny), mark = (x, y) => { for (let i = Math.max(0, Math.floor((x - 0.25) / N)); i <= Math.min(nx - 1, (x + 0.25) / N); i++) for (let j = Math.max(0, Math.floor((y - 0.25) / N)); j <= Math.min(ny - 1, (y + 0.25) / N); j++) if (Math.hypot((i + 0.5) * N - x, (j + 0.5) * N - y) < 0.24) hit[j * nx + i] = 1; };
      for (let t = 0; t < tris.length; t += 9) {
        const zs = [tris[t + 2], tris[t + 5], tris[t + 8]], lo = Math.min(...zs), hi = Math.max(...zs);
        if (hi < Z + 0.5 || lo > Z + 1.6) continue;
        let a = 0, b1 = 0, L = -1;
        for (const [p, q] of [[0, 3], [3, 6], [0, 6]]) { const l = Math.hypot(tris[t + p] - tris[t + q], tris[t + p + 1] - tris[t + q + 1]); if (l > L) { L = l; a = p; b1 = q; } }
        const n = Math.max(1, Math.ceil(L / 0.05));
        for (let i = 0; i <= n; i++) mark(tris[t + a] + ((tris[t + b1] - tris[t + a]) * i) / n, tris[t + a + 1] + ((tris[t + b1 + 1] - tris[t + a + 1]) * i) / n);
      }
      const c = at.core.stair, s0 = Math.floor((c.yT + c.yL) / 2 / N) * nx + Math.floor((c.x0 + c.x1) / 2 / N), seen = new Uint8Array(nx * ny), q = [s0];
      seen[s0] = 1;
      while (q.length) { const p = q.pop(), x = p % nx, y = (p / nx) | 0; for (const [i, j] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (i >= 0 && j >= 0 && i < nx && j < ny && !seen[j * nx + i] && !hit[j * nx + i]) { seen[j * nx + i] = 1; q.push(j * nx + i); } }
      for (const fl of f.flats) {
        if (!(fl.pieces || []).length || !(P.furniture[k + 1] || []).some((q) => q.flat === f.flats.indexOf(fl))) out.none.push(id + ' ' + (k + 2));
        out.flats++; out.beds[fl.beds] = (out.beds[fl.beds] || 0) + 1;
        for (const r of fl.rooms) {
          out.rooms++;
          let got = false;
          for (let y = r.rect[1] + 0.35; y < r.rect[3] - 0.3 && !got; y += N) for (let x = r.rect[0] + 0.35; x < r.rect[2] - 0.3; x += N) if (seen[Math.floor(y / N) * nx + Math.floor(x / N)]) { got = true; break; }
          if (!got && Math.min(r.rect[2] - r.rect[0], r.rect[3] - r.rect[1]) > (r.kind === 'closet' ? 1.3 : 0.75)) out.shut.push(id + ' ' + (k + 2) + ' ' + r.kind + ' ' + r.rect);
          if (['living', 'great', 'studio', 'bed', 'study'].includes(r.kind) && !r.wins) out.dark.push(id + ' ' + r.kind);
          for (const h of at.floors[k + 1].holes) { const v = h.wall === 'left' || h.wall === 'right', on = h.wall === 'front' ? r.rect[1] < 0.01 : h.wall === 'back' ? r.rect[3] > dep - 0.01 : h.wall === 'left' ? r.rect[0] < 0.01 : r.rect[2] > W - 0.01; if (on) for (const e of v ? [r.rect[1], r.rect[3]] : [r.rect[0], r.rect[2]]) if (e > h.a - 0.05 && e < h.b + 0.05) out.crossed.push(id + ' ' + r.kind + ' ' + h.wall); }
        }
      }
    });
  }
  return out;
}, +process.env.FLATS || 14);
console.log(JSON.stringify(fl));
check('every building\'s floors are flats', fl.buildings > 10 && !fl.bad.length, fl.bad);
check('every room of every flat is reached on foot from the landing', fl.rooms > 100 && !fl.shut.length, fl.shut);
check('every flat furnished', !fl.none.length, fl.none);
check('every room to live in has a window', !fl.dark.length, fl.dark);
check('no flat\'s wall stands across a window', fl.crossed.length <= fl.flats * 0.1, fl.crossed);
await t.done();
