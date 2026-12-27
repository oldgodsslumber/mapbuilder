// Building Designer, the Inside view over several floors: the whole building laid out with its stairs and elevators,
// which stand in one spot on every floor; one library for the building; stairs dropped, turned, moved and removed;
// what is said where a floor has no way up.
import { boot } from './harness.mjs';
const t = await boot('designer-levels');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  MB.doc.load(MB.doc.newWorld('designer levels')); MB.designer.open();
});
await page.waitForSelector('#dz-new', { timeout: 120000 }).catch(async (e) => { await shot('designer-levels-fail.png'); console.log(await W(() => [document.querySelectorAll('.modal').length, document.body.innerText.slice(0, 200)])); throw e; }); await page.click('#dz-new'); await page.waitForSelector('#dz-floor');
await W(() => {
  const st = MB.designer.state;
  MB.doc.transact('t', () => MB.doc.update('designs', st.id, { name: 'Clubhouse', buildingType: 'golf-clubhouse', floors: 2, floorHeight: 3.6, footprint: [[30.53, 10.23], [-30, 10.5], [-30, -11], [-10, -11], [-10, -18], [7, -18], [7, -11], [30.33, -10.78]], frontSide: 4, facadeRules: [{ side: 4, door: 0.5 }] }));
});
await page.click('#dz-mode-inside');
await page.waitForFunction(() => MB.designer.inside.state.meta, { timeout: 60000 });
const L = () => W(() => JSON.parse(JSON.stringify((MB.doc.get('designs', MB.designer.state.id) || {}).inside || [])));
const idle = async () => { await sleep(150); await page.waitForFunction(() => !MB.designer.inside.busy(), { timeout: 240000, polling: 200 }); await sleep(150); };
const plans = () => W(() => (MB.doc.get('designs', MB.designer.state.id).inside || []).filter((z) => !z.hall).map((z) => { const p = MB.designer.inside.planOf(z.id).plan; return { name: z.name, fail: p && p.fail, error: p && p.error, areas: p && p.areas ? p.areas.length : 0, pieces: p && p.pieces ? p.pieces.length : 0, unbuilt: !!(p && p.unbuilt), notes: p && p.notes }; }));
const at = (p) => W(([x, y]) => { const st = MB.designer.state, r = st.canvas.getBoundingClientRect(), q = MB.designer.kit.toC([x, y]); return [r.left + q[0], r.top + q[1]]; }, p);
const drag = async (a, b) => { const p = await at(a), q = await at(b); await page.mouse.move(...p); await page.mouse.down(); await page.mouse.move((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, { steps: 3 }); await page.mouse.move(...q, { steps: 3 }); await page.mouse.up(); await sleep(120); };
const click = async (a) => { await page.mouse.click(...(await at(a))); await sleep(120); };
const act = async (key) => { await W((k) => [...document.querySelectorAll('.dz-line')].find((e) => e.dataset.key === k).querySelector('.dz-act').click(), key); await sleep(80); };
const over = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0.05 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0.05;


const go = async (k) => { await page.select('#dz-floor', String(k)); await sleep(200); }, notes = () => W(() => [...document.querySelectorAll('.dz-settings .note.warn')].map((e) => e.textContent)), undo = async () => { await page.keyboard.down('Control'); await page.keyboard.press('z'); await page.keyboard.up('Control'); await sleep(200); };
const base = (z) => z.floor, reach = (l, k) => l.filter((z) => z.shaft && z.floor <= k && z.to >= k);
await page.click('#dz-in-lay'); let l = await L(); await idle(); await shot('designer-levels-1.png');
check('both floors laid out at one press', l.some((z) => z.floor === 0 && z.name === 'Lobby') && l.some((z) => z.floor === 1 && z.name === 'Ballroom'), l.map((z) => [z.floor, z.name]));
check('grand stair, stairwell and both elevators, on both floors', ['grand', 'stairwell', 'lift', 'service'].every((k) => l.some((z) => z.shaft === k && z.floor === 0 && z.to === 1)), l.filter((z) => z.shaft));
const said = await W(() => { const N = MB.inside, d = MB.doc.get('designs', MB.designer.state.id), P = [0, 1].map((k) => MB.designer.kit.outlines(d, k)); return d.inside.filter((z) => z.shaft).flatMap((z) => N.shaftNotes(z, d.inside, P)); });
check('each opens onto a hall on every floor', !said.length, said);
const halls = await W(() => { const I = MB.designer.inside, l = MB.doc.get('designs', MB.designer.state.id).inside, p = (n) => I.planOf(l.find((z) => z.floor === 0 && z.name === n).id), lob = p('Lobby').plan, sh = p('Stair hall'), gh = p('Gallery hall').plan; return { thru: lob.thru, met: (lob.thru || []).map((k) => { const [x, y] = p('Lobby').frame.back(k.x, p('Lobby').frame.D), [u] = sh.frame.to(x, y); return (sh.plan.doors || []).some((d) => d.wall === 'front' && Math.abs(d.x - u) < 0.3); }), doors: gh.doors.length, pieces: [sh.plan.pieces.length, gh.pieces.length] }; });
check('the lobby leads on into the stair hall, by one opening in both their walls', (halls.thru || []).length > 0 && halls.met.every(Boolean), halls); check('the halls are furnished', halls.pieces.every((n) => n > 4), halls.pieces);
await go(1); await idle(); await shot('designer-levels-2.png'); check('the floor above: nothing amiss with its ways up', !(await notes()).length, await notes());
const kinds = await W(() => MB.doc.get('designs', MB.designer.state.id).inside.filter((z) => !z.shaft && !z.hall).map((z) => { const f = MB.designer.state.floor; return { name: z.name, floor: z.floor, only: z.only, sure: z.sure, here: z.floor === f ? (MB.designer.inside.planOf(z.id).plan.areas || []).map((a) => a.kind) : null, fail: z.floor === f ? MB.designer.inside.planOf(z.id).plan.fail : null }; }));
const lounge = kinds.find((k) => k.name === "Members' lounge"), lobby = kinds.find((k) => k.name === 'Lobby');
check('one library, upstairs; the lobby leaves it out', lounge.here.includes('club library') && lobby.only && !lobby.only.includes('club library'), { lounge, lobby }); check('restrooms on both floors, one over the other', [0, 1].every((k) => l.filter((z) => z.floor === k && /restroom/.test(z.name)).length === 2) && l.filter((z) => /restroom/.test(z.name) && z.floor === 0).every((z) => l.some((q) => q.floor === 1 && q.name === z.name && q.rect.every((v, i) => Math.abs(v - z.rect[i]) < 0.3))), l.filter((z) => /restroom/.test(z.name)));
check('every place upstairs worked out', kinds.every((k) => !k.fail), kinds.filter((k) => k.fail));
await page.click('#dz-in-3d'); await sleep(1500); await page.waitForFunction(() => { const v = MB.inside3d.view(); return v && v.busy && !v.busy() && v.have.size > 6; }, { timeout: 120000, polling: 300 }); await sleep(400); await shot('designer-levels-3d2.png'); await go(0); await idle(); await sleep(1200); await page.waitForFunction(() => !MB.inside3d.view().busy(), { timeout: 120000, polling: 300 }); await sleep(400); await shot('designer-levels-3d1.png');
const drawn = () => W(() => { const v = MB.inside3d.view(); return { levels: v.levels, ups: v.zones.filter((z) => z.shaft).map((z) => [z.shaft.kind, z.floor, z.shaft.span, (v.have.get(z.id) || { grp: { children: [] } }).grp.children.length]), cuts: v.zones.map((z) => [z.id, z.floor, (z.cuts || []).length]).filter((z) => z[2]), n: v.zones.length, have: v.have.size }; });
for (const k of ['apart', 'whole']) { await page.select('#dz-in-3dfloors', k); await sleep(1500); await page.waitForFunction(() => !MB.inside3d.view().busy() && !MB.designer.inside.busy(), { timeout: 120000, polling: 300 }); await sleep(1500); await page.waitForFunction(() => !MB.inside3d.view().busy(), { timeout: 120000, polling: 300 }); await sleep(400); await shot('designer-levels-' + k + '.png'); }
const both = await drawn(); check('every floor in 3D, its stairs and elevators built for each', both.levels.length === 2 && both.ups.length === 8 && both.ups.every((u) => u[3] === 1) && both.have === both.n, both);
check('the floor above is cut round the grand stair', both.cuts.some((c) => c[1] === 1), both.cuts); await page.select('#dz-in-3dfloors', 'one'); await page.click('#dz-in-3d');
await undo(); check('Undo takes the whole building off', !(await L()).length);

// by hand: a hall and a bar upstairs, and nothing leading to them
await go(1); await act('type/Members\' bar'); await click([-22, 2]); await idle(); await page.click('#dz-in-places'); await W(() => { MB.designer.inside.state.sel = null; MB.designer.kit.render(); });
check('a floor with no way up: said so', (await notes()).some((n) => /Nothing leads up here/.test(n)), await notes());
await act('up/stairwell'); await click([5, 7]); l = await L(); let s = l.find((z) => z.shaft);
check('a stairwell dropped: both floors, against the wall it was near', s && s.floor === 0 && s.to === 1 && s.shaft === 'stairwell', s); check('and said to need a hall', (await notes()).some((n) => /bare floor/.test(n)), await notes());
await go(0); check('it is there on the ground floor too', (await page.$('#dz-in-to')) != null);
const c0 = [(s.rect[0] + s.rect[2]) / 2, (s.rect[1] + s.rect[3]) / 2]; await drag(c0, [c0[0] + 8, c0[1] - 6]); let s2 = (await L()).find((z) => z.shaft); check('dragged, its size kept', Math.abs(s2.rect[0] - s.rect[0] - 8) < 1 && Math.abs(s2.rect[2] - s2.rect[0] - (s.rect[2] - s.rect[0])) < 0.02, [s.rect, s2.rect]);
await page.select('#dz-in-face', s2.face === 'e' || s2.face === 'w' ? 's' : 'e'); await sleep(150); let s3 = (await L()).find((z) => z.shaft); check('turned: its long side the other way', Math.abs(s3.rect[2] - s3.rect[0] - (s2.rect[3] - s2.rect[1])) < 0.02, [s2.rect, s3.rect]);
// a hall painted round it is left whole, and an open stair stands in a room, its furniture out of the way
await undo(); await undo(); await undo(); await go(0); await act('type/Members\' bar'); await click([-20, 2]); await idle(); const z0 = (await L()).find((z) => z.floor === 0 && !z.shaft), n0 = await W((id) => MB.designer.inside.planOf(id).plan.pieces.length, z0.id);
await act('up/grand'); await click([(z0.rect[0] + z0.rect[2]) / 2 - 2, z0.rect[1] + 4]); await idle(); l = await L(); const g = l.find((z) => z.shaft === 'grand'); await shot('designer-levels-stair.png');
const hit = g && (await W(([id, r]) => { const a = MB.designer.inside.planOf(id), b = a.frame.toBox(r); return [a.plan.pieces.length, a.plan.pieces.filter((p) => Math.min(p.rect[2], b[2]) - Math.max(p.rect[0], b[0]) > 0.06 && Math.min(p.rect[3], b[3]) - Math.max(p.rect[1], b[1]) > 0.06).map((p) => p.key)]; }, [z0.id, g.rect]));
check('a grand staircase in the middle of a room: the room keeps its floor, the furniture there is gone', g && l.find((z) => z.id === z0.id).rect.join() === z0.rect.join() && hit[0] < n0 && !hit[1].length, { g, n0, hit });
await act('up/lift'); await click([z0.rect[2] - 1.6, z0.rect[1] + 1.6]); l = await L(); check('an elevator dropped into a room takes its floor from it', l.some((z) => z.shaft === 'lift') && (l.find((z) => z.id === z0.id) || { rect: [] }).rect.join() !== z0.rect.join(), l);
await page.keyboard.press('Delete'); await sleep(150); check('Delete takes it off', !(await L()).some((z) => z.shaft === 'lift'));
await t.done();
