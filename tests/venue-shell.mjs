// The room shell's part of the venue builder (VENUE_ENGINE_PLAN.md phase 1), on a hand-made plan, in
// Node, no browser: doors in inner walls running either way (both swings, both hinges, sliders), and
// areas with their own paint, floors, ceilings and light (plan.areas, js/interiors.js).
// Run: node tests/venue-shell.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { load } from '../tools/catalog-version.mjs';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MB = load((f) => fs.readFileSync(path.join(APP, f), 'utf8').replace(/\r\n/g, '\n')), I = MB.interiors;
let failed = 0;
const check = (name, ok, more = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ' + JSON.stringify(more)}`); };
const near = (a, b, e = 0.03) => a.every((v, i) => Math.abs(v - b[i]) < e);
const plain = (o) => JSON.parse(JSON.stringify(o));

// one wall across a 10 x 10 room (or front to back: side), a room each side of it, one door
const T = 0.1;
const two = (side, door = {}, pieces = []) => {
  const A = side ? [0, 0, 5, 10] : [0, 0, 10, 5], B = side ? [5 + T, 0, 10, 10] : [0, 5 + T, 10, 10];
  const plan = {
    room: { recipe: 'test', seed: 1, W: 10, D: 10, H: 3 }, wall: 0xffffff, floorMat: null, windows: [], pieces, targets: [],
    rooms: [{ id: 'a', kind: 'front', rect: A }, { id: 'b', kind: 'stock', rect: B }],
    walls: [side ? { x0: 5, y0: 0, x1: 5 + T, y1: 10 } : { x0: 0, y0: 5, x1: 10, y1: 5 + T }],
    doors: [{ wall: 'front', x: 2, w: 1 }, Object.assign({ wall: 'inner', wi: 0, kind: 'staff', x: 3, w: 0.9, swing: 1 }, door)],
  };
  for (const d of plan.doors) d.at = plain(I.doorMid(plan, d));
  return plan;
};
// where a leaf's free end stands, t of the way open (room x, y), from the shell and I.setDoor
const V = (o) => ({ x: o[0], y: o[1], z: o[2] });
const tip = (rec, t, k = 0) => {
  const l = rec.leaves[k], obj = { position: V(l.at), rotation: { y: l.rot0 } }, r = { leaves: [Object.assign({}, l, { obj })], t: 0 };
  if (t) I.setDoor(r, t);
  let far = 0;
  for (const p of Object.values(l.parts)) for (let i = 0; i < p.pos.length; i += 3) if (Math.abs(p.pos[i]) > Math.abs(far)) far = p.pos[i];
  const a = obj.rotation.y, at = (u) => [obj.position.x + u * Math.cos(a), -(obj.position.z - u * Math.sin(a))];
  return { hinge: at(0), end: at(far) };
};
for (const side of [false, true]) {
  const nm = side ? 'front to back' : 'across', xy = (along, thru) => (side ? [thru, along] : [along, thru]), mid = 5 + T / 2;
  for (const swing of [1, -1]) for (const hinge of ['start', 'end']) {
    const plan = two(side, { swing, hinge }), rec = I.shell(plan).doors[1], h = hinge === 'end' ? 3.45 : 2.55, o = hinge === 'end' ? 2.55 : 3.45;
    const shut = tip(rec, 0), open = tip(rec, 1);
    check(`wall ${nm}, swing ${swing}, hinge ${hinge}: shut in its gap, open on its side`, near(shut.hinge, xy(h, mid)) && near(shut.end, xy(o, mid)) && near(open.end, xy(h, mid + swing * 0.9)), { shut, open });
    // (the open leaf the walker meets is the one drawn)
    const S = I.solids(plan, [true, true], { leaves: true }), want = xy(h, mid + swing * 0.88);
    let hit = false;
    for (let i = 0; i < S.length; i += 3) if (near([S[i], S[i + 1]], want, 0.005)) hit = true;
    check(`  its open leaf stands there for the walker`, hit);
    // (a chair in the swing found, one on the far side not)
    const box = (thru) => { const c = xy(3, thru); return { family: 'chair', z0: 0, z1: 1, rect: [c[0] - 0.2, c[1] - 0.2, c[0] + 0.2, c[1] + 0.2], x: c[0], y: c[1], a: 0, seats: [] }; };
    const swings = (thru) => I.problems(two(side, { swing, hinge }, [box(thru)])).filter((m) => /swing/.test(m)).length;
    check(`  a chair in its way found, one behind it left`, swings(mid + swing * 0.5) === 1 && swings(mid - swing * 0.5) === 0, [swings(mid + swing * 0.5), swings(mid - swing * 0.5)]);
    check(`  the room it opens into`, I.doorZone(plan, plan.doors[1]) === (swing > 0 ? 1 : 0));
  }
  const plan = two(side), f = I.flood(I.grid(plan), plan.doors[0]), g2 = two(side); g2.doors.pop();
  check(`wall ${nm}: walked through at its door, not without one`, f(8.5, 8.5) && !I.flood(I.grid(g2), g2.doors[0])(8.5, 8.5));
  const S = I.solids(plan, [false, false]);
  let shut = false;
  for (let i = 0; i < S.length; i += 9) { const t = side ? [0, 3, 6].every((k) => Math.abs(S[i + k] - mid) < 0.01 && S[i + k + 1] > 2.5 && S[i + k + 1] < 3.5) : [0, 3, 6].every((k) => Math.abs(S[i + k + 1] - mid) < 0.01 && S[i + k] > 2.5 && S[i + k] < 3.5); shut = shut || t; }
  check(`wall ${nm}: shut, its door fills the gap`, shut);
  const sl = two(side, { open: 'slide', leaves: 2, w: 1.8, x: 4 }), rec = I.shell(sl).doors[1], a = tip(rec, 0), b = tip(rec, 1);
  const along = (p) => p[side ? 1 : 0], thru = (p) => p[side ? 0 : 1];
  check(`wall ${nm}: a slider moves along its wall`, along(a.hinge) - along(b.hinge) > 0.8 && Math.abs(thru(b.hinge) - 5) < 0.12 && Math.abs(thru(a.hinge) - 5) < 0.12, { a, b });
  check(`wall ${nm}: only its door dresses the wall it is in`, I.bareWalls(plan).filter((r) => r.wall === (side ? 'right' : 'back')).length === 2, I.bareWalls(plan));
}

// areas: two in the front room with no wall between, one behind the wall
{
  const plan = two(true);
  const RED = 0x903020, BLUE = 0x203090, GREEN = 0x309020, WOOD = 0x402010, CEIL = 0x101820, wood = Object.keys(MB.furnishMaterials.lib).find((k) => /^floor\./.test(k) && MB.furnishMaterials.lib[k].tint), tile = Object.keys(MB.furnishMaterials.lib).find((k) => /^floor\./.test(k) && !MB.furnishMaterials.lib[k].tint);
  plan.areas = [
    { id: 'bar', kind: 'bar', room: 0, rect: [0, 0, 5, 6], finish: { wall: RED, low: { color: WOOD, top: 1 }, ceiling: CEIL, floorMat: wood, floor: WOOD, light: { gain: 0.5, tint: [0xff8040, 0.5] } } },
    { id: 'lounge', kind: 'lounge', room: 0, rect: [0, 6, 5, 10], finish: { wall: BLUE, floorMat: tile, floor: WOOD } },
    { id: 'stock', kind: 'storage', room: 1, rect: [5 + T, 0, 10, 10], finish: { wall: GREEN } },
  ];
  const sh = I.shell(plan), area = (key) => { const p = sh.parts[key]; let s = 0; if (p) for (let i = 0; i < p.pos.length; i += 9) { const [a, b, c, d, e, f, g, h, k] = p.pos.slice(i, i + 9), u = [d - a, e - b, f - c], v = [g - a, h - b, k - c]; s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2; } return s; };
  const within = (key, x0, y0, x1, y1) => { const p = sh.parts[key]; if (!p) return false; for (let i = 0; i < p.pos.length; i += 3) if (p.pos[i] < x0 - 0.01 || p.pos[i] > x1 + 0.01 || -p.pos[i + 2] < y0 - 0.01 || -p.pos[i + 2] > y1 + 0.01) return false; return true; };
  check('each area\'s paint on its own walls only', within('paint:#903020', 0, 0, 5, 6) && within('paint:#203090', 0, 6, 5, 10) && within('paint:#309020', 5.1, 0, 10, 10), Object.keys(sh.parts));
  // (the lounge: 4 m of the left wall, 5 of the back, 4 of the inner one, 3 m high)
  check('the lounge\'s walls painted whole', Math.abs(area('paint:#203090') - 39) < 0.01, area('paint:#203090'));
  // (the bar's lower wall: 6 + 5 + 6 m less the front door's 1 and the staff door's 0.9)
  check('the bar\'s lower wall 1 m up, cut at its doors', Math.abs(area('paint:#402010') - 15.1) < 0.01, area('paint:#402010'));
  // (the outer walls' 10 cm behind the inner wall's two ends, and the door's jambs)
  check('no wall left in the old paint but what no one sees', area('wall') < 0.61 && area('backwall') < 1, [area('wall'), area('backwall')]);
  check('each area\'s floor', within(`floor:${wood}#402010`, 0, 0, 5.1, 6) && within('floor:' + tile, 0, 6, 5, 10) && Math.abs(area(`floor:${wood}#402010`) - 30.09) < 0.01, Object.keys(sh.parts));
  check('the bar\'s ceiling its own', Math.abs(area('ceil:#101820') - 30) < 0.01 && Math.abs(area('ceiling') - 70) < 0.01);
  const lit = (x0, y0, x1, y1) => sh.lights.filter((l) => l.at[0] > x0 && l.at[0] < x1 && -l.at[2] > y0 && -l.at[2] < y1);
  check('the bar\'s light half as strong and warmer, the lounge\'s as it was', lit(0, 0, 5, 6).every((l) => l.power === 2.5 && l.color !== 0xfffaf0) && lit(0, 6, 5, 10).every((l) => l.power === 5 && l.color === 0xfffaf0) && lit(0, 0, 5, 6).length > 0);
  const back = MB.roomFlat.plan(JSON.parse(MB.roomFlat.json(plan)));
  check('saved and read back the same', JSON.stringify(I.shell(back).parts) === JSON.stringify(sh.parts));
}
console.log(failed ? failed + ' FAILED' : 'ALL PASSED');
process.exit(failed ? 1 : 0);
