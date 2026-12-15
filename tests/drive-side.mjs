// Driving on the left (world.meta.driveSide 'left', the Japan foundation, JAPAN_FOUNDATION_PLAN.md):
// a two-way road's direction 1 keeps to the left half; a one-way's parking moves to the left kerb
// and its lanes shift right; angle stalls lean the other way; stop lines and the stop-line tool
// take the left half; with several approach lanes the turn to the right is the inner lane's; a roundabout runs
// clockwise, an existing ring turns round when the setting changes and back again; highway ramps
// join the left edge; cars are right-hand drive; the export says 'left'. A map without the setting
// is unchanged (right).
import { boot } from './harness.mjs';
const t = await boot('drive-side');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  MB.doc.load(MB.doc.newWorld('drive'));
  MB.doc.transact('r', () => {
    MB.roads.addRoad({ kind: 'free', x: -120, y: 0 }, { kind: 'free', x: 120, y: 0 }, null, 'residential-street');
    MB.roads.addRoad({ kind: 'free', x: -120, y: 60 }, { kind: 'free', x: 120, y: 60 }, null, 'one-way-street');
    MB.roads.addRoad({ kind: 'free', x: -120, y: -80 }, { kind: 'free', x: 120, y: -80 }, null, 'avenue');
    MB.roads.addRoad({ kind: 'seg', x: 0, y: -80 }, { kind: 'free', x: 0, y: -160 }, null, 'avenue');
  });
});
const state = () => W(() => {
  const R = MB.roads, M = MB.markings, segs = MB.doc.list('roads.segments');
  const two = segs.find((s) => s.roadType === 'residential-street'), one = segs.find((s) => s.roadType === 'one-way-street');
  const d1 = R.dims(one);
  // the avenue's approach to the T: its inner (index 0) lane, and which way its turns go
  const node = MB.doc.list('roads.nodes').find((n) => Math.abs(n.x) < 0.5 && Math.abs(n.y + 80) < 0.5);
  const all = M.lanesAt(node.id), conns = M.connections(node.id);
  const turns = {};
  for (const l of all.ins.filter((l) => l.seg.roadType === 'avenue' && R.geo(l.seg).poly.some((p) => p[0] < -50))) {
    const outs = [...(conns.get(l.key) || [])].map((k) => all.outs.find((o) => o.key === k)).filter(Boolean);
    turns[l.lane.index] = outs.map((o) => { const c = l.hx * o.hy - l.hy * o.hx, dt = l.hx * o.hx + l.hy * o.hy, a = Math.atan2(c, dt); return Math.abs(a) < Math.PI / 4 ? 'straight' : a > 0 ? 'left' : 'right'; }).sort();
  }
  return {
    side: R.driveSide(),
    dir1: R.lanes(two).find((l) => l.dir === 1).offset,
    shift: d1.shift,
    stall: R.parkStalls(Object.assign({}, R.dims(two), { parkSides: 1, parkStyle: 'angled', parkW: 5.2 }), Object.assign({}, R.type(two), { oneWay: false }), 0, 40).lines[0],
    stop: M.stopSpan(R.type(two), R.dims(two).roadway / 2, 1),
    turns,
    circ: MB.roundabouts.CIRCULATION,
    rhd: MB.vehicles.rhd(),
  };
});
const right = await state();
check('a map without the setting drives on the right, as before', right.side === 'right' && right.dir1 < 0 && right.shift > 0 && right.stop[1] <= 0 && right.circ === 'counterclockwise' && !right.rhd, right);

// a roundabout on the two-way road, laid out driving on the right
const ringWay = () => W(() => {
  const rb = MB.doc.list('roundabouts')[0], RB = MB.roundabouts;
  const segs = RB.ringSegs(rb), sg = segs[0], a = MB.roads.node(sg.from), b = MB.roads.node(sg.to);
  const n = (x) => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  const sweep = n(Math.atan2(b.y - rb.y, b.x - rb.x) - Math.atan2(a.y - rb.y, a.x - rb.x));
  return { intact: RB.intact(rb), ccw: sweep < Math.PI, segs: segs.length };
});
await W(() => MB.roundabouts.place(60, 0, 'medium'));
const ring0 = await ringWay();
check('a ring built driving on the right runs counter-clockwise', ring0.intact && ring0.ccw, ring0);

// switch the map to the left
await W(() => MB.doc.transact('left', () => MB.doc.update('meta', null, { driveSide: 'left' })));
await sleep(300);
const left = await state();
check('driving on the left, direction 1 keeps to the left half', left.side === 'left' && left.dir1 > 0 && Math.abs(left.dir1 + right.dir1) < 0.01, left);
check('one-way parking moves to the left kerb and the lanes shift right', left.shift < 0 && Math.abs(left.shift + right.shift) < 0.01, { right: right.shift, left: left.shift });
check('angle stalls lean the other way', right.stall && left.stall && Math.sign(right.stall.o) !== Math.sign(left.stall.o), { right: right.stall, left: left.stall });
check('a stop line for direction 1 covers the left half', left.stop[0] >= 0 && left.stop[1] > 0, left.stop);
// at the T (the side road goes off to the right of eastbound traffic): driving on the right the
// outer lane (1) makes that turn; on the left the inner lane (0), now the right-hand one, does
check('the turn across traffic moves to the inner lane', (left.turns[0] || []).includes('right') && !(left.turns[1] || []).includes('right') && (right.turns[1] || []).includes('right') && !(right.turns[0] || []).includes('right'), { right: right.turns, left: left.turns });
const ring1 = await ringWay();
check('roundabouts circulate clockwise and the existing ring turned round', left.circ === 'clockwise' && ring1.intact && !ring1.ccw, ring1);
check('cars are right-hand drive', left.rhd === true);
await W(() => MB.roundabouts.place(-60, 0, 'medium'));
const both = await W(() => MB.doc.list('roundabouts').map((rb) => MB.roundabouts.intact(rb)));
check('a new ring built driving on the left is intact', both.length === 2 && both.every(Boolean), both);

// the stop-line tool picks the left half for traffic going from -> to
const cand = await W(() => {
  const tool = MB.tools.byId.marking, seg = MB.doc.list('roads.segments').find((s) => s.roadType === 'residential-street');
  const prev = MB.tools.opts.markKind;
  MB.tools.opts.markKind = 'stop';
  const c = tool.candidate({ seg, s: 10, side: 1, d: 2 });
  MB.tools.opts.markKind = prev;
  return c;
});
check('the stop-line tool: the left half (side +1) is direction 1', cand && cand.dir === 1, cand);

// export
const ex = await W(async () => { const j = (await MB.exporter.build()).world; return { roads: j.roads.driveSide, ring: j.roundabouts[0] && j.roundabouts[0].trafficSide, circ: j.roundabouts[0] && j.roundabouts[0].circulation }; });
check('the export names the drive side and the rings\' circulation', ex.roads === 'left' && ex.ring === 'left' && ex.circ === 'clockwise', ex);

// 3D: draws without errors
await W(() => MB.view3d.setMode('full'));
for (let i = 0; i < 60; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; }
await W(() => MB.view3d.lookAt(60, 0, 70, 200, -50));
await sleep(1500);
await shot('drive-side-left.png');

// and back to the right: the rings turn round again
await W(() => MB.doc.transact('right', () => MB.doc.update('meta', null, { driveSide: null })));
await sleep(300);
const back = await W(() => MB.doc.list('roundabouts').map((rb) => {
  const RB = MB.roundabouts, sg = RB.ringSegs(rb)[0], a = MB.roads.node(sg.from), b = MB.roads.node(sg.to);
  const n = (x) => ((x % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return RB.intact(rb) && n(Math.atan2(b.y - rb.y, b.x - rb.x) - Math.atan2(a.y - rb.y, a.x - rb.x)) < Math.PI;
}));
check('back on the right, every ring runs counter-clockwise again', back.length === 2 && back.every(Boolean), back);

await t.done();
