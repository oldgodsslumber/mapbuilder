// The furnished rooms of Jazz Age (js/jazz-fit.js): every piece inside its room and clear of the others, of the doors, pillars and
// arches; nobody shut out: every door of a room, every seat, machine and counter reached on foot; no bare stretch of wall, no
// wasted floor; not a word on a picture; and the same rooms again from the same seed. The looking itself: lib-fit.mjs.
import { boot } from './harness.mjs';
import { look } from './lib-fit.mjs';
const t = await boot('jazz-rooms' + (process.env.TAG || '')), { page, open, check } = t, W = (fn, arg) => page.evaluate(fn, arg), sleep = (ms) => new Promise((r) => setTimeout(r, ms)); page.setDefaultTimeout(0);
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready && MB.insideLive);
// (two of them on two lots, one seed)
await W(() => { const D = MB.doc, w = D.newWorld('jazz'); w.meta.baseBiome = 'lv-strip'; D.load(w); D.transact('road', () => MB.roads.addRoad({ kind: 'free', x: -300, y: 0 }, { kind: 'free', x: 300, y: 0 }, null, 'avenue')); window.SC = [-60, 60].map((x) => { let id; D.transact('put', () => { const q = [[x + 41, 12], [x + 41, 77], [x - 41, 77], [x - 41, 12]], lot = { id: D.uid('l', 'lots'), polygon: q, front: [q[0], q[3]], manual: true }; D.add('lots', lot); id = MB.buildings.create(D.get('lots', lot.id), 'landmark-old-casino', true, 'd-lv-jazz-casino').id; D.update('buildings', id, { seed: 7 }); }); return id; }); MB.view3d.setMode('full'); });
let n = 0; for (let i = 0; i < 1400 && n < 2; i++) { await sleep(250); n = await W(() => { void MB.insideLive.all(); return SC.filter((id) => { const o = MB.insideLive.of(MB.doc.get('buildings', id)); return o && !o.wait && o.rooms.length; }).length; }); }
const R = await W(() => {
  const P = MB.jazz.PLAN, fit = new Map(MB.jazz.rooms(P).filter((z) => z.bare && z.bare.fit).map((z) => [z.id, z.bare.fit.at])); window.IDS = [...fit.keys()];
  return SC.map((sc) => MB.insideLive.of(MB.doc.get('buildings', sc)).rooms.map((r) => [r.unit.split('@')[0].slice(3), r]).filter(([id]) => fit.has(id)).map(([id, r]) => {
    const p = MB.roomFlat.unflat(r.g.plan), I = MB.interiors.Layout({ W: r.g.W, D: r.g.D, H: r.g.H || 4 });
    const walls = (p.walls || []).flatMap((w, wi) => { const up = w.x1 - w.x0 < w.y1 - w.y0, [lo, hi] = up ? [w.y0, w.y1] : [w.x0, w.x1], out = []; let u = lo; for (const d of p.doors.filter((d) => d.wall === 'inner' && d.wi === wi).sort((a, b) => a.x - b.x)) { out.push([u, d.x - d.w / 2]); u = d.x + d.w / 2; } out.push([u, hi]); return out.filter(([a, b]) => b - a > 0.02).map(([a, b]) => (up ? [w.x0, a, w.x1, b] : [a, w.y0, b, w.y1])); });
    return { id, at: fit.get(id), W: r.g.W, D: r.g.D, H: r.g.H || 9, wrong: p.wrong || [], doors: p.doors.map((d) => ({ wall: d.wall, x: d.x, w: d.w, top: d.top || 2.1 })), windows: (p.windows || []).map((w) => ({ wall: w.wall, a: w.a, b: w.b })), walls, blocks: (p.blocks || []).map((b) => ({ rect: b.rect, z0: b.z0, z1: b.z1, soft: b.soft })).concat(p.pieces.filter((e) => e.spec && e.rect && /^(lift|stairwell)$/.test(e.spec.kind || e.family)).map((e) => ({ rect: [e.rect[0] + 0.1, e.rect[1] + 0.1, e.rect[2] - 0.1, e.rect[3] - 0.1], z0: 0, z1: 3, soft: true })).filter((b) => b.rect[0] < r.g.W - 0.3 && b.rect[1] < r.g.D - 0.3 && b.rect[2] > 0.3 && b.rect[3] > 0.3)), // (a stair standing in the room)
     
      pieces: p.pieces.filter((e) => e.spec && !/^(lift|stairwell)$/.test(e.spec.kind || e.family)).map((e) => { const f = I.fp(e.spec); return { k: e.spec.kind && e.family !== 'light' ? e.spec.kind : e.family, fam: e.family, x: e.x, y: e.y, a: e.a || 0, b: [f.mn[0], f.mn[1], f.mx[0], f.mx[1]], z0: e.z0, z1: e.z1, g: e.group }; }) };
  }));
});
const IDS = await W(() => IDS), rooms = R[0] || []; check('every furnished room is laid', rooms.length === IDS.length && IDS.length >= 12 && rooms.every((r) => r.pieces.length > 8), rooms.map((r) => r.id + ' ' + r.pieces.length).join(', '));
// (their own walls bare and rough: the tunnel)
const L = rooms.map((r) => look(r, { at: r.at, gap: r.id === 'tunnel' ? 2.6 : 2.2 })), all = (k) => L.flatMap((l) => l[k]), list = (l) => l.length + ' ' + l.slice(0, 8).join(' | ');
for (const [name, k] of [['every piece inside its room', 'out'], ['nothing in anything else', 'over'], ['no door blocked', 'shut'], ['every door, seat, machine and counter reached', 'lost'], ['no bare wall', 'bare']]) check(name, !all(k).length, list(all(k)));
check('no empty floor (none over 6 m across; 5 but for the dance floor)', L.every((l, i) => l.wide <= (rooms[i].id === 'club' ? 3 : 2.5)), L.map((l, i) => `${rooms[i].id} ${l.wide} at ${l.at}`).join(' | '));
{ const k = {}; for (const p of (rooms.find((r) => r.id === 'casino') || { pieces: [] }).pieces) k[p.k] = (k[p.k] || 0) + 1; check('the casino has its slots, its six pit tables, its dice, the old lever machines and the round bar', k.stool >= 100 && k.blackjack === 4 && k.roulette === 2 && k.craps === 1 && k.levers === 1 && k.roundbar === 1, JSON.stringify(k)); }
{ const s = (rooms.find((r) => r.id === 'speak') || { pieces: [] }).pieces.map((p) => p.k); check('the bar behind the laundry has its bar, its band and its still', ['bar', 'jazz', 'still'].every((k) => s.includes(k)), s.length); }
check('not a word on the pictures', rooms.every((r) => !r.pieces.some((p) => p.fam === 'jazzfix' && /^(posters|horns|listen|front)$/.test(p.k))), '');
check('the same again from the same seed', JSON.stringify(R[0]) === JSON.stringify(R[1]), R.map((r) => r.length).join('/')); check('nothing wrong in any plan', rooms.every((r) => !r.wrong.length), JSON.stringify(rooms.map((r) => r.wrong).flat().slice(0, 4)));
await t.done();
