// Building Designer, curved walls: a side's bulge bows it out (or in) as an arc. The Round and
// Bow front shapes; the bend handle in the middle of the chosen wall; a corner added on a curve
// splits it into two arcs of the same circle; the Curve field; hand-placed openings along a
// curve; curving a wall on one floor splits the part there. Past the designer a curve is short
// straight facets (B.flatDesign), with its windows and door shared out along them.
import { boot } from './harness.mjs';
const t = await boot('designer-curves');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  MB.doc.load(MB.doc.newWorld('designer curves'));
  MB.designer.open();
});
await page.waitForSelector('#dz-new', { timeout: 120000 });
await page.click('#dz-new');
await page.waitForSelector('#dz-floor');
const chip = async (label) => {
  const ok = await page.$$eval('button.chip', (els, label) => {
    const el = els.find((e) => e.textContent.trim() === label);
    if (el) el.click();
    return !!el;
  }, label);
  if (!ok) throw new Error('no chip ' + label);
  await sleep(400);
};
const S = () => W(() => {
  const st = MB.designer.state, d = MB.doc.get('designs', st.id), pv = MB.designer.resolvePreview(d), o = MB.view3d.openingsOf(pv.building);
  const r = pv.building.resolved;
  return {
    d: JSON.parse(JSON.stringify(d)), side: st.side, sec: st.sec, n: r.footprint.length, facades: (r.facades || []).length, roof: r.roof,
    doors: o ? o.wins.filter((w) => w.role >= 1.45 && w.role <= 2.45).length : -1, windows: o ? o.wins.filter((w) => !(w.role >= 1.45 && w.role <= 2.45)).length : -1,
    secs: (r.sections || []).map((x) => ({ id: x.id, n: x.footprint.length, z: x.z })),
  };
});
const toScreen = (p) => W((p) => {
  const st = MB.designer.state, r = st.canvas.getBoundingClientRect(), v = st.view;
  return [r.left + r.width / 2 + (p[0] - v.cx) * v.s, r.top + r.height / 2 - (p[1] - v.cy) * v.s];
}, p);

// Round: four quarter arcs, built as a ring of facets with windows and one door
await chip('Round');
let s = await S();
const bul = s.d.facadeRules.filter((r) => r.bulge > 0);
check('Round is four curved sides', s.d.footprint.length === 4 && bul.length === 4, s.d.facadeRules);
check('built as a ring of facets, one facade each', s.n >= 24 && s.facades === s.n, { n: s.n, facades: s.facades });
check('with windows round it and one door', s.windows >= 12 && s.doors === 1, { windows: s.windows, doors: s.doors });
const walkDoors = await W(() => MB.view3d.doors(MB.designer.resolvePreview(MB.doc.get('designs', MB.designer.state.id)).building).length);
check('its door is found for the front walk and porch too (V3.doors)', walkDoors === 1, walkDoors);
await sleep(1500);
await shot('designer-round.png');

// a rectangle, its front bent out by dragging the diamond in the middle of it
await chip('Rectangle');
s = await S();
check('the rectangle is straight, its front chosen', !s.d.facadeRules.some((r) => r.bulge) && s.side === s.d.frontSide, { rules: s.d.facadeRules, side: s.side });
{
  const a = await toScreen([0, -6]), b = await toScreen([0, -9]);
  await page.mouse.move(a[0], a[1]);
  await page.mouse.down();
  await page.mouse.move(a[0], (a[1] + b[1]) / 2, { steps: 4 });
  await page.mouse.move(b[0], b[1], { steps: 4 });
  await page.mouse.up();
  await sleep(400);
}
s = await S();
const fr = s.d.facadeRules.find((r) => r.side === 0);
check('dragging the diamond bows the front out 3 m', fr && fr.bulge === 3 && fr.door === 0.5, fr);
check('the bowed front is facets, the door still on it', s.n > 4 && s.doors === 1, { n: s.n, doors: s.doors });
await sleep(1200);
await shot('designer-bow.png');

// double-click on the curve: a corner on the arc, two arcs of the same circle
{
  const p = await W(() => MB.buildings.arcAt(MB.buildings.sideArc(MB.doc.get('designs', MB.designer.state.id), 0), 0.25));
  const c = await toScreen(p);
  await page.mouse.click(c[0], c[1], { count: 2 });
  await sleep(400);
}
s = await S();
const halves = s.d.facadeRules.filter((r) => r.side <= 1 && r.bulge > 0);

const arcOk = await W(() => {
  const d = MB.doc.get('designs', MB.designer.state.id), B = MB.buildings, a = B.sideArc(d, 0), b = B.sideArc(d, 1);
  return !!a && !!b && Math.abs(a.R - 15) < 0.5 && Math.abs(b.R - 15) < 0.5 && Math.hypot(a.C[0] - b.C[0], a.C[1] - b.C[1]) < 0.5 // (bulges are kept to the centimetre: a shallow arc's radius moves a little);
});
check('a corner added on the curve splits it into two arcs of the same circle', s.d.footprint.length === 5 && halves.length === 2 && arcOk, { fp: s.d.footprint, rules: s.d.facadeRules });

// the Curve field: bend the right-hand wall in by a metre
await page.click('#dz-side-2');
await sleep(300);
await page.waitForSelector('#dz-curve');
await page.$eval('#dz-curve', (el) => {
  el.value = '-1';
  el.dispatchEvent(new Event('change', { bubbles: true }));
});
await sleep(400);
s = await S();
check('the Curve field bends a wall in', (s.d.facadeRules.find((r) => r.side === 2) || {}).bulge === -1, s.d.facadeRules);

// hand-placed openings along the bowed front: shared out to its facets, none lost
await page.click('#dz-side-0');
await sleep(200);
await page.click('#dz-mode-wall');
await sleep(200);
await page.click('#dz-hand2');
await sleep(400);
const hand = await W(() => {
  const st = MB.designer.state, d = MB.doc.get('designs', st.id), B = MB.buildings;
  const flat = B.flatDesign(d), map = B.flatOutline(d).map, [k, m] = map[0];
  const mine = (d.facadeRules.find((r) => r.side === 0) || {}).openings || [];
  let n = 0;
  for (let j = 0; j < m; j++) n += ((flat.facadeRules.find((r) => r.side === k + j) || {}).openings || []).length;
  return { mine: mine.length, facets: n, bulge: (d.facadeRules.find((r) => r.side === 0) || {}).bulge };
});
check('by hand on a curve: every door and window lands on a facet', hand.mine >= 3 && hand.facets === hand.mine && hand.bulge > 0, hand);
await page.click('#dz-mode-plan');

// curving a wall on floor 2 splits the part there
await page.select('#dz-floor', '1');
await sleep(300);
await page.click('#dz-side-3');
await sleep(200);
await page.$eval('#dz-curve', (el) => {
  el.value = '2';
  el.dispatchEvent(new Event('change', { bubbles: true }));
});
await sleep(400);
s = await S();
const upper = (s.d.sections || []).find((x) => x.id === s.sec);
check('curved on floor 2: floor 1 stays straight there, the floors above curve', s.d.floors === 1 && !(s.d.facadeRules.find((r) => r.side === 3) || {}).bulge && upper && (upper.facadeRules.find((r) => r.side === 3) || {}).bulge === 2, { floors: s.d.floors, upper });
check('the upper part is built with its curve as facets', s.secs.some((x) => x.id === s.sec && x.n > 5), s.secs);
await page.select('#dz-floor', 'all');
await sleep(1500);
await shot('designer-curves-all.png');

// a corner added on a curve, then Undo: the wall comes back as it was, curve and openings and all
// (on a fresh design: one part, two floors)
await page.click('#dz-new');
await sleep(400);
await chip('Bow front');
await page.click('#dz-side-0');
await page.click('#dz-mode-wall');
await sleep(200);
await page.click('#dz-hand2');
await sleep(300);
await page.click('#dz-mode-plan');
await sleep(200);
const before = await W(() => JSON.stringify(MB.doc.get('designs', MB.designer.state.id).facadeRules));
{
  const p = await W(() => MB.buildings.arcAt(MB.buildings.sideArc(MB.doc.get('designs', MB.designer.state.id), 0), 0.3));
  const c = await toScreen(p);
  await page.mouse.click(c[0], c[1], { count: 2 });
  await sleep(400);
}
const split = await W(() => MB.doc.get('designs', MB.designer.state.id).footprint.length);
await page.keyboard.down('Control');
await page.keyboard.press('KeyZ');
await page.keyboard.up('Control');
await sleep(300);
const after = await W(() => JSON.stringify(MB.doc.get('designs', MB.designer.state.id).facadeRules));
check('Undo of a corner added on a curve brings back its curve and openings', split === 5 && after === before && JSON.parse(before)[0].openings.length > 0, { split, same: after === before });

// the same on floor 2: the part splits there, and the floor below keeps its wall exactly as it was
await page.select('#dz-floor', '1');
await sleep(300);
const below0 = await W(() => JSON.stringify(MB.doc.get('designs', MB.designer.state.id).facadeRules.find((r) => r.side === 0)));
{
  const p = await W(() => MB.buildings.arcAt(MB.buildings.sideArc(MB.doc.get('designs', MB.designer.state.id), 0), 0.3));
  const c = await toScreen(p);
  await page.mouse.click(c[0], c[1], { count: 2 });
  await sleep(400);
}
const below1 = await W(() => {
  const d = MB.doc.get('designs', MB.designer.state.id), r = d.facadeRules.find((x) => x.side === 0);
  return { floors: d.floors, secs: (d.sections || []).length, r: r && JSON.stringify(Object.assign({}, r, { openings: (r.openings || []).filter(() => true) })) };
});
const want = JSON.parse(below0);
want.openings = want.openings.filter((o) => o.z + o.h / 2 <= 4.05); // (floor 1's own: the rest went up)
check('a corner added on a curve on floor 2 leaves floor 1\'s wall as it was', below1.floors === 1 && below1.secs === 1 && JSON.stringify(JSON.parse(below1.r).bulge) === JSON.stringify(want.bulge) && JSON.parse(below1.r).openings.length === want.openings.length && want.openings.length > 0, { below1, want: { bulge: want.bulge, n: want.openings.length } });
await page.select('#dz-floor', 'all');
await sleep(200);

// roofs: an L with a wall bowed out keeps its hip; with a wall bent in it goes flat
const roofs = await W(() => {
  const st = MB.designer.state, d = MB.doc.get('designs', st.id);
  const L = [[-9, -7], [9, -7], [9, 0], [0, 0], [0, 7], [-9, 7]];
  const roofOf = (bulge) => MB.designer.resolvePreview(Object.assign({}, d, { footprint: L, frontSide: 0, roof: 'hip', sections: [], facadeRules: [{ side: 0, bulge }] })).building.resolved.roof;
  return { out: roofOf(2), in: roofOf(-2) };
});
check('an L bowed out keeps its roof; bent in it goes flat', roofs.out !== 'flat' && roofs.in === 'flat', roofs);
await t.done();
