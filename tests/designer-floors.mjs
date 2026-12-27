// Building Designer, one floor at a time: the floor stepper shows a floor's outlines with the one
// under it faint, the 3D view cut off above it; an outline changed on a floor above a part's
// first splits the part there (hand-placed doors and windows going with their floors); drawing on
// the empty floor above the top adds a floor; Undo puts the part back whole. And the foundation:
// a design's own height, which raises the ground floor and its doors.
import { boot } from './harness.mjs';
const t = await boot('designer-floors');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

await W(() => {
  MB.doc.load(MB.doc.newWorld('designer floors'));
  MB.designer.open();
});
await page.waitForSelector('#dz-new', { timeout: 120000 });
await page.click('#dz-new');
await page.waitForSelector('#dz-floor');
const S = () => W(() => {
  const st = MB.designer.state, d = MB.doc.get('designs', st.id);
  return { floor: st.floor, sec: st.sec, drawing: st.drawing, d: JSON.parse(JSON.stringify(d)), resolvedFloors: st.resolved && st.resolved.floors, secs: st.resolved && (st.resolved.sections || []).map((s) => ({ id: s.id, floors: s.floors, z: s.z })) };
});
// five floors of 4 m, and wall 1 (the front) by hand: a door and windows on every floor
await W(() => {
  const st = MB.designer.state;
  MB.doc.transact('t', () => MB.doc.update('designs', st.id, { floors: 5 }));
});
await page.click('#dz-mode-wall');
await sleep(200);
await page.click('#dz-hand2');
await sleep(200);
await page.click('#dz-mode-plan');
let s = await S();
const front = s.d.facadeRules.find((r) => r.side === s.d.frontSide);
check('a five-floor design, its front wall by hand', s.d.floors === 5 && front && front.openings && front.openings.some((o) => o.kind === 'door') && front.openings.filter((o) => o.kind === 'window').length >= 10, { floors: s.d.floors, n: front && front.openings && front.openings.length });

// to floor 3
await page.select('#dz-floor', '2');
await sleep(300);
s = await S();
check('floor 3 chosen: the 3D view stops at it', s.floor === 2 && s.resolvedFloors === 3, s);
await sleep(1200);
await shot('designer-floor3.png');

// drag the corner at (9, 6) in to (4, 6) on floor 3
const drag = async (from, to) => {
  const pts = await W(([from, to]) => {
    const st = MB.designer.state, cv = st.canvas, r = cv.getBoundingClientRect(), v = st.view;
    const c = (p) => [r.left + r.width / 2 + (p[0] - v.cx) * v.s, r.top + r.height / 2 - (p[1] - v.cy) * v.s];
    return [c(from), c(to)];
  }, [from, to]);
  await page.mouse.move(pts[0][0], pts[0][1]);
  await page.mouse.down();
  await page.mouse.move((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2, { steps: 4 });
  await page.mouse.move(pts[1][0], pts[1][1], { steps: 4 });
  await page.mouse.up();
  await sleep(300);
};
await drag([9, 6], [4, 6]);
s = await S();
const up = (s.d.sections || []).find((x) => x.id === s.sec);
check('the change splits the part at floor 3: floors 1-2 keep their outline', s.d.floors === 2 && s.d.footprint.some((p) => p[0] === 9 && p[1] === 6) && s.d.roof === 'flat', { floors: s.d.floors, fp: s.d.footprint, roof: s.d.roof });
check('floors 3-5 are a new part on it with the new outline', up && up.on === 'main' && up.floors === 3 && up.footprint.some((p) => p[0] === 4 && p[1] === 6) && !up.footprint.some((p) => p[0] === 9 && p[1] === 6), up);
const lowR = s.d.facadeRules.find((r) => r.side === s.d.frontSide), upR = up && (up.facadeRules || []).find((r) => r.side === s.d.frontSide);
check('hand-placed openings go with their floors: the door stays below, upper windows move up', lowR && lowR.openings.every((o) => o.z + o.h / 2 <= 8.05) && lowR.openings.some((o) => o.kind === 'door') && upR && upR.openings.length && upR.openings.every((o) => o.kind === 'window' && o.z - o.h / 2 >= -0.05 && o.z + o.h / 2 <= 12.05), { low: lowR && lowR.openings.length, up: upR && upR.openings.map((o) => o.z) });
check('the new part stands where floor 3 was', (s.secs || []).some((x) => x.id === s.sec && Math.abs(x.z - 8) < 0.01 && x.floors === 1), s.secs);

// the empty floor above the top: drawing it adds a floor on the part under it
await page.select('#dz-floor', '5');
await sleep(300);
s = await S();
check('floor 6 (new) starts a drawing', s.floor === 5 && Array.isArray(s.drawing), { floor: s.floor, drawing: s.drawing });
const click = async (p) => {
  const c = await W((p) => {
    const st = MB.designer.state, r = st.canvas.getBoundingClientRect(), v = st.view;
    return [r.left + r.width / 2 + (p[0] - v.cx) * v.s, r.top + r.height / 2 - (p[1] - v.cy) * v.s];
  }, p);
  await page.mouse.click(c[0], c[1]);
  await sleep(80);
};
for (const p of [[-6, -4], [2, -4], [2, 3], [-6, 3]]) await click(p);
await page.click('#dz-finish');
await sleep(300);
s = await S();
const top = (s.d.sections || []).find((x) => x.id === s.sec), mid = (s.d.sections || []).find((x) => x.id === (up && up.id));
check('the drawn floor is a one-floor part on floors 3-5, which get a flat roof', top && top.floors === 1 && top.on === (up && up.id) && mid && mid.roof === 'flat', { top, midRoof: mid && mid.roof });
await sleep(1200);
await shot('designer-floor6.png');

// Page Down steps down; All floors shows everything
await page.keyboard.press('PageDown');
await sleep(200);
s = await S();
check('Page Down goes to the floor below', s.floor === 4, s.floor);
await page.select('#dz-floor', 'all');
await sleep(300);
s = await S();
check('all floors: the whole building in 3D', s.floor === null && s.resolvedFloors === 2 && (s.secs || []).length === 2, s.secs);

// Undo twice: the part is whole again
await page.keyboard.down('Control');
await page.keyboard.press('KeyZ');
await page.keyboard.press('KeyZ');
await page.keyboard.up('Control');
await sleep(300);
s = await S();
check('Undo puts the five floors back as one part', s.d.floors === 5 && !(s.d.sections || []).length, { floors: s.d.floors, secs: (s.d.sections || []).length });

// foundation: 1.5 m up
await page.click('#dz-tab-building');
await page.waitForSelector('#dz-foundation');
await page.$eval('#dz-foundation', (el) => {
  el.value = '1.5';
  el.dispatchEvent(new Event('change', { bubbles: true }));
});
await sleep(400);
const fnd = await W(() => {
  const st = MB.designer.state, d = MB.doc.get('designs', st.id);
  // the door's foot, on this design and on the same one on a slab (the ground under the preview need not be 0)
  const doorFoot = (dd) => {
    const o = MB.view3d.openingsOf(MB.designer.resolvePreview(dd).building), w = o && o.wins.find((x) => x.role >= 1.45 && x.role <= 2.45);
    return w ? w.z - w.h / 2 : null;
  };
  const pv = MB.designer.resolvePreview(d), plain = MB.designer.resolvePreview(Object.assign({}, d, { foundation: null })).building;
  return { design: d.foundation, resolved: pv.building.resolved.foundation, lift: MB.view3d.foundLift(pv.building), olift: MB.view3d.openingsOf(pv.building).lift, raised: doorFoot(d) - doorFoot(Object.assign({}, d, { foundation: 0 })), usual: MB.view3d.foundLift(plain) };
});
check('the foundation is the design\'s own height, and the door stands on it', fnd.design === 1.5 && fnd.resolved === 1.5 && fnd.lift === 1.5 && fnd.olift === 1.5 && Math.abs(fnd.raised - 1.5) < 0.05, fnd);
check('left empty, it is the usual one for the building type', fnd.usual === 0 || fnd.usual === 0.5, fnd.usual);
await page.click('#dz-mode-wall');
await sleep(1500);
await shot('designer-foundation.png');
await t.done();
