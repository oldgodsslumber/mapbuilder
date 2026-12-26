// The places of tools/venue.mjs on a map (js/venue-defs.js; VENUE_ENGINE_PLAN.md phase 6): on a zoned
// street, bars roll them; one of each set by hand under Inside is baked as itself, its signs in its own
// words, the fan over its kitchen where the kitchen is, unlike the ones beside it; undo brings the old
// room back; saved and reopened they are the same. Then Walk Around goes into each.
// (--food: the same for the restaurants, whose streets must roll them wherever they fit.)
// (--shops jeweler,florist: those shops, on a colonial street.)
// node tests/venue-street.mjs [us|jp] [--food | --shops a,b]  (one of them alone; both: about two minutes). Shots: gfx-vs-*
import { boot, OUT } from './harness.mjs';
const REG = process.argv[2] === 'jp' ? ['jp'] : process.argv[2] === 'us' ? ['us'] : ['us', 'jp'];
const PACK = { us: 'nola-quarter', jp: 'tky-ekimae' };
const FOOD = process.argv.includes('--food'), SHOPS = process.argv.includes('--shops') ? process.argv[process.argv.indexOf('--shops') + 1].split(',') : null;
if (SHOPS) PACK.us = 'northeast-colonial';
const t = await boot('venue-street-' + REG.join('') + (FOOD ? '-food' : '') + (SHOPS ? '-' + SHOPS[0] : ''));
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, arg, ms = 20000) => { for (let i = 0; i < ms / 200; i++) { const v = await W(fn, arg); if (v) return v; await sleep(200); } return null; };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(async () => {
  MB.roomBake.enabled = false; await MB.interiorsLive.load(); await MB.view3d.setMode('full');
  window.atOf = (b, u) => { const op = MB.view3d.openingsOf(b); return op && MB.interiors.fromBuilding(b, op.wins, b.resolved.floorHeight || (MB.buildings.type(b.buildingType) || {}).floorHeight || 3.6, u); };
  window.single = (b) => !(b.resolved.shops && b.resolved.shops.length > 1);
});
await until(() => MB.view3d.ready);
for (const reg of REG) {
  const got = await W(async ([pack, food, shops]) => {
    const w = MB.doc.newWorld('venue street'); w.meta.baseBiome = pack; MB.doc.load(w);
    MB.doc.transact('map', () => MB.roads.addRoad({ kind: 'free', x: -170, y: 0 }, { kind: 'free', x: 170, y: 0 }, null, 'residential'));
    MB.doc.transact('zones', () => { for (const s of MB.doc.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'commercial', 'medium', { biome: pack }); });
    const K = MB.interiorKinds, tradeOf = (v) => (shops ? String(MB.venueDefs[v].replaces).split('/')[0] : food ? 'restaurant' : 'bar'), trade = food ? 'restaurant' : 'bar', bars = MB.doc.list('buildings').filter((b) => b.interior && (shops ? b.interior.recipe === 'shop' || b.interior.recipe === 'cafe' : b.interior.recipe === trade)), rolled = {}, keyOf = (v) => (food || shops ? 'place:' + v : v), missed = [];
    // (an older kind on the street where the new one fits: a miss)
    if (food) for (const b of bars) { const q = K.VENUES.restaurant[b.interior.venue], x = single(b) && atOf(b); if (q && q.replaced && x && K.placeFor('restaurant', b.interior.venue, x.room)) missed.push([b.interior.venue, Math.round(x.room.W * x.room.D)]); }
    for (const b of bars) rolled[b.interior.venue] = (rolled[b.interior.venue] || 0) + 1;
    // one of each place, and a second karaoke bar beside the first: where it fits
    const jp = MB.buildings.leftHandPack(MB.buildings.biome(pack)), used = new Set(), set = [], defs = MB.venueDefs;
    const rooms = MB.doc.list('buildings').filter((b) => b.interior && single(b)).map((b) => { const at = atOf(b); return at && { id: b.id, a: at.room.W * at.room.D, w: Math.min(at.room.W, at.room.D) }; }).filter(Boolean);
    for (const v of shops || (food ? ['family-restaurant', 'steakhouse', 'seafood', 'mexican', 'italian', 'bistro', 'bistro'] : ['karaoke-rooms', 'nightclub', 'karaoke-bar', 'karaoke-bar', 'upscale-bar', 'bar'])) {
      const s = defs[v].size[jp ? 'jp' : 'us'], r = rooms.filter((q) => !used.has(q.id) && q.a > s[0] * 1.3 && q.a < s[1] && q.w > (jp ? 3.6 : 6)).sort((p, q) => q.a - p.a)[0];
      if (!r) continue;
      used.add(r.id); MB.buildings.setPick(MB.doc.get('buildings', r.id), { recipe: tradeOf(v), venue: keyOf(v) }); set.push({ id: r.id, v: keyOf(v), a: Math.round(r.a) });
    }
    return { bars: bars.length, rolled, set, missed };
  }, [PACK[reg], FOOD, SHOPS]);
  if (FOOD) check(reg + ': no older kind where the new one fits', !got.missed.length, got.missed);
  // (a street of ramen shops alone has no older kind to replace: the check above is the one that counts)
  if (!FOOD || Object.keys(got.rolled).some((v) => /^place:|family|steakhouse|seafood|mexican|italian|bistro/.test(v))) check(reg + ': bars on the street roll the new places', Object.keys(got.rolled).some((v) => /karaoke|club|upscale|^bar$|^place:/.test(v)), got.rolled);
  check(reg + ': one of each set by hand', new Set(got.set.map((s) => s.v)).size === (SHOPS ? SHOPS.length : FOOD ? 6 : 5), got.set);
  const baked = await W(async (set) => {
    const out = [], t0 = performance.now(); MB.roomBake.enabled = true;
    for (const s of set) {
      const b = MB.doc.get('buildings', s.id), at = atOf(b), t1 = performance.now(), p = await MB.roomBake.plan(b, null, at), e = MB.roomBake.entry(MB.doc.get('buildings', s.id), null);
      const sv = MB.interiorKinds.servicesOf(b), words = MB.interiorKinds.placeNamed(s.v).signs, name = MB.buildings.shopName(b, b.interior.recipe, null);
      const kit = p.areas.filter((a) => a.kind === 'kitchen').length, f = at.frame;
      // the plan's hoods as the outside has them, each back over a kitchen of the room
      const hood = ((sv && sv.plan.hoods) || []).map((h) => { const q = sv.at(h.x, h.y), d = [q[0] - f.o[0], q[1] - f.o[1]], x = d[0] * f.u[0] + d[1] * f.u[1], y = d[0] * f.n[0] + d[1] * f.n[1]; return p.areas.some((a) => a.kind === 'kitchen' && x > a.rect[0] - 0.3 && x < a.rect[2] + 0.3 && y > a.rect[1] - 0.3 && y < a.rect[3] + 0.3); });
      out.push({ v: s.v, is: p.room.venue, e: e && e.v, ms: Math.round(performance.now() - t1), kit, hood, name, sign: !words || words.some((w) => name.endsWith(w)), probs: MB.interiors.problems(p).slice(0, 3), areas: p.areas.map((a) => a.kind).join(','), near: MB.roomBake.near(b, null).length });
    }
    return { out, ms: Math.round(performance.now() - t0) };
  }, got.set);
  for (const o of baked.out) console.log('   ', JSON.stringify(o));
  check(reg + ': each built as itself', baked.out.every((o) => o.is === o.v && o.e === o.v), baked.ms);
  check(reg + ': no layout problems', baked.out.every((o) => !o.probs.length), baked.out.flatMap((o) => o.probs));
  check(reg + ': their signs in their own words', baked.out.every((o) => o.sign), baked.out.map((o) => o.name));
  check(reg + ': the hood outside is over the kitchen inside', baked.out.every((o) => o.hood.every(Boolean) && (!o.kit || o.hood.length)), baked.out.map((o) => [o.v, o.kit, o.hood]));
  // undone, and saved and opened again
  const keep = await W(async (set) => {
    const D = MB.doc, last = set[set.length - 1], mark = (p) => JSON.stringify([p.pieces.map((q) => [q.key, q.x, q.y, q.a, q.spec]), p.walls, p.doors, p.areas]), m = {};
    for (const s of set) m[s.id] = mark(await MB.roomBake.load(D.get('buildings', s.id)));
    const b = D.get('buildings', last.id), was = b.interior.venue; D.undo(); const undone = D.get('buildings', last.id).interior.venue; D.redo();
    const redone = mark(await MB.roomBake.load(D.get('buildings', last.id))) === m[last.id];
    const blob = await MB.mappy.pack(D.world, { thumbnail: false }), { world } = await MB.mappy.unpack(new Uint8Array(await blob.arrayBuffer()));
    MB.roomBake.enabled = false; D.load(world); let same = 0;
    for (const s of set) { const p = await MB.roomBake.load(D.get('buildings', s.id)); if (p && mark(p) === m[s.id]) same++; }
    return { was, undone, redone, same, n: set.length };
  }, got.set);
  check(reg + ': undo puts back what it was, redo the same room', keep.was !== keep.undone && keep.redone, keep);
  check(reg + ': saved and reopened, the same rooms', keep.same === keep.n, keep);

  // in through each one's door
  await W(() => MB.view3d.setMode('full')); await until(() => MB.view3d.ready && !MB.view3d.pending());
  const legs = await W((set) => set.map((s) => { const b = MB.doc.get('buildings', s.id), at = atOf(b), r = at.room, m = (x, y) => MB.interiors.toMap(at.frame, x, y, 0), yaw = (a, c) => Math.atan2(c[0] - a[0], c[1] - a[1]); const leg = (a, c) => { const A = m(...a), C = m(...c); return [A[0], A[1], yaw(A, C)]; }; return { ...s, out: leg([r.door.x + 1.2, -5.2], [r.door.x, 0]), in: leg([r.door.x, 0.9], [r.W / 2, r.D]) }; }), got.set);
  await W(([x, y]) => MB.view3d.lookAt(x, y, 60, 0, -50), legs[0].out); await sleep(800); await until(() => !MB.view3d.pending());
  await W(() => { MB.walk.spawnScooter = false; }); await page.click('#v3-walk'); await until(() => MB.walk.state === 'placing', null, 5000);
  const c = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.8]; });
  await page.mouse.move(...c); await sleep(400); await page.mouse.click(...c); await until(() => MB.walk.state === 'walking', null, 5000);
  await W(() => MB.walk.setView('first'));
  const go = (p, tilt = -0.05) => W(([x, y, yaw, tl]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, tl); }, [...p, tilt]);
  const rect = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); const st = document.createElement('style'); st.id = 'bare'; st.textContent = '.bare-off{visibility:hidden!important}'; document.head.appendChild(st); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
  // (the view alone, nothing written over it)
  const snap = async (f) => { await W(() => { const c = MB.view3d.walkHost().renderer.domElement, r = c.getBoundingClientRect(); for (const e of document.body.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (e !== c && !e.contains(c) && q.width && q.x < r.right && q.right > r.x && q.y < r.bottom && q.bottom > r.y) e.classList.add('bare-off'); } }); await page.screenshot({ path: OUT + '/' + f, clip: rect }); await W(() => { for (const e of document.querySelectorAll('.bare-off')) e.classList.remove('bare-off'); }); };
  const stood = []; let i = 0;
  for (const l of legs) {
    const f = `gfx-vs-${reg}-${SHOPS ? 'shop-' : ''}${++i}-${l.v.replace(':', '-')}`;
    await go(l.out, 0.2); await until((id) => { const q = MB.interiorsLive.current(); return q && q.id === id; }, l.id, 15000); await sleep(1500); await snap(f + '-street.png');
    await go(l.in, -0.08); await sleep(1200); await snap(f + '-door.png');
    // (and from the middle of its largest area, back across the room)
    const mid = await W((id) => { const p = MB.interiorsLive.plan(), at = atOf(MB.doc.get('buildings', id)), a = p.areas.filter((q) => !/kitchen|store|office|hall|restroom/.test(q.kind)).sort((x, y) => (y.rect[2] - y.rect[0]) * (y.rect[3] - y.rect[1]) - (x.rect[2] - x.rect[0]) * (x.rect[3] - x.rect[1]))[0], r = a.rect, m = (x, y) => MB.interiors.toMap(at.frame, x, y, 0), A = m(r[0] + (r[2] - r[0]) * 0.8, r[1] + (r[3] - r[1]) * 0.85), C = m(r[0], r[1]); return [A[0], A[1], Math.atan2(C[0] - A[0], C[1] - A[1])]; }, l.id);
    await go(mid, -0.12); await sleep(1000); await snap(f + '-inside.png');
    stood.push(await W((id) => { const q = MB.interiorsLive.current(), p = MB.interiorsLive.plan(); return !!q && q.id === id && p.room.venue; }, l.id));
  }
  check(reg + ': walked into each', stood.every((v, k) => v === legs[k].v), stood);
  await W(() => { MB.walk.stop(); MB.roomBake.enabled = false; });
}
await t.done();
