// Building Designer, the Inside view: what went wrong when it was used hard, each kept right here. Names half typed,
// keys on another floor, quick presses, a layout changed under hand edits, floors and outlines changed after.
import { start, BOX, CLUB } from './lib-designer.mjs';
const t = await start('inside-edits', BOX(30, 20)), { page, check, W, sleep, L, idle, click, act, go, notes, pcs, sel, undo, upd, shot } = t;
const place = (over) => W((o) => { const d = MB.doc.get('designs', MB.designer.state.id); MB.designer.kit.upd({ inside: [...(d.inside || []), Object.assign({ floor: 0, seed: 1 }, o)] }, 'test'); }, over), onScreen = () => W(() => MB.designer.state.canvas.isConnected);
await place({ id: 'z1', name: 'Bar', place: 'upscale-bar', rect: [-15, -10, 0, 6] }); await place({ id: 'h1', name: 'Gallery hall', hall: true, rect: [-15, 6, 15, 10] }); await idle();

// a name half typed, then the plan clicked
await sel('z1'); await page.click('#dz-in-name'); await W(() => document.activeElement.select()); await page.keyboard.type('Snug'); await click([5, 0]); check('a name typed, then the plan clicked: it stands, and the name took', (await onScreen()) && (await L())[0].name === 'Snug', (await L())[0].name);

// furniture: quick presses all count; Delete twice takes one piece, never the place
await page.click('#dz-in-pieces'); let all = await pcs('z1'); const one = all.filter((q) => !q.flat && !q.on && /table/i.test(q.role))[0] || all.find((q) => !q.flat && !q.on);
await W((k) => { const s = MB.designer.inside.state; s.sel = 'z1'; s.piece = k; MB.designer.kit.render(); }, one.key); const a0 = await W((k) => MB.designer.inside.planOf('z1').plan.pieces.find((p) => p.key === k).a, one.key);
for (let i = 0; i < 6; i++) await page.keyboard.press(']'); await idle(); const e1 = (await L())[0].edits.find((e) => e.key === one.key), turned = await W(([k, b]) => { const p = MB.designer.inside.planOf('z1'), q = p.plan.pieces.find((r) => r.key === k); return q.a - b; }, [one.key, a0]); check('six quick turns are six turns', Math.abs(Math.abs(turned) - Math.PI / 2) < 0.02, turned);
const mid = (q) => q.c, now1 = (await pcs('z1')).find((q) => q.key === one.key); check('and it turned where it stood', Math.hypot(mid(now1)[0] - one.c[0], mid(now1)[1] - one.c[1]) < 0.05, [one.c, now1.c, e1]);
for (let i = 0; i < 3; i++) await page.keyboard.press('c'); await idle(); await idle(); check('three quick looks: the piece still there, one edit', (await L())[0].edits.length === 1 && (await L())[0].edits[0].spec, (await L())[0].edits.length);
await page.keyboard.press('Delete'); await page.keyboard.press('Delete'); await sleep(200); check('Delete twice: the piece goes, the place stays', (await L()).some((z) => z.id === 'z1') && (await L())[0].edits.some((e) => e.del), await L()); await undo(); await idle();
// another look asked for, then the whole place laid out anew before it comes
await W((k) => { const s = MB.designer.inside.state; s.sel = 'z1'; s.piece = k; MB.designer.kit.render(); }, one.key); const spec0 = (await L())[0].edits[0].spec; await W(() => { document.querySelector('#dz-in-look').click(); const s = MB.designer.inside.state; s.piece = null; MB.designer.kit.render(); document.querySelector('#dz-in-again').click(); }); await idle(); await idle();
{ const z = (await L())[0]; check('an answer for the old layout never lands on the new', z.seed === 2 && JSON.stringify(z.edits[0].spec) === JSON.stringify(spec0), z.edits); check('and the panel says its hand changes are set aside', (await W(() => { MB.designer.inside.state.sel = null; MB.designer.kit.render(); return [...document.querySelectorAll('.dz-settings .note')].map((e) => e.textContent); })).some((n) => /changed by hand/.test(n)), await notes()); }
await page.click('#dz-in-places');

// a piece moved in the hall holds when a place is added beside it
{ const q = (await pcs('h1')).filter((r) => !r.flat && !r.on && r.c[0] > -13 && r.c[0] < 0)[0]; if (!q) check('the hall has furniture', false); else {
  await W((k) => { const s = MB.designer.inside.state; s.mode = 'pieces'; s.sel = 'h1'; s.piece = k; MB.designer.kit.render(); }, q.key); for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight'); await idle(); const m = (await pcs('h1')).find((r) => r.key === q.key);
  await place({ id: 'z2', name: 'Shop', place: 'golf-shop', rect: [4, -10, 15, 6] }); await idle(); const n = (await pcs('h1')).find((r) => r.key === q.key), stood = await W((k) => { const I = MB.designer.inside, a = I.planOf('h1'); return !a.stale; });
  check('a piece moved in the hall stays moved when a place is added beside it, or it says so', Math.abs(m.c[0] - q.c[0] - 0.5) < 0.06 && (stood ? n && Math.abs(n.c[0] - m.c[0]) < 0.61 : true), { q: q.c, m: m.c, n: n && n.c, stood }); await W(() => { MB.designer.inside.state.mode = 'places'; MB.designer.inside.state.piece = null; MB.designer.kit.render(); }); } }

// keys on another floor
await sel('z1'); await go(1); await page.keyboard.press('Delete'); await sleep(150); check('Delete on floor 2 leaves floor 1 alone', (await L()).some((z) => z.id === 'z1')); await page.keyboard.press('PageUp'); await sleep(150); check('Page Up at the top stays inside', (await W(() => MB.designer.state.mode)) === 'inside' && (await W(() => MB.designer.state.floor)) === 1); check('the Inside view lists the basement and the floors there are, no "All floors" and no new one', (await W(() => [...document.querySelectorAll('#dz-floor option')].map((o) => o.value).join())) === '-1,0,1'); await go(0);
await sel('z1'); await page.keyboard.press('Escape'); await sleep(150); check('Esc lets go of the place first', (await page.$('#dz-in-lay')) && !(await W(() => MB.designer.inside.state.sel)));

// stairs flush to what is near them, wherever the pointer is
const flush = await W(() => { const N = MB.inside, P = [0, 1].map(() => [[[-15.03, -10.013], [15.027, -10.013], [15.027, 10.021], [-15.03, 10.021]]]), h = [{ id: 'h', hall: true, floor: 0, rect: [-15.03, -1.4, 15.03, 1.5] }]; let n = 0, on = 0; for (let i = 0; i < 200; i++) { const z = N.perch({ shaft: 'lift', floor: 0, to: 1, at: 0 }, h, P, 3.6, [-12 + i * 0.12, 2.6 + (i % 7) * 0.05]); if (!z) continue; n++; if (Math.abs(z.rect[1] - 1.5) < 0.011) on++; } return [on, n]; });
check('an elevator near a hall stands flush to it', flush[1] > 150 && flush[0] === flush[1], flush);

// the outline, the height and the floors changed after
await place({ id: 's1', floor: 0, to: 1, shaft: 'grand', name: 'Grand staircase', rect: [2, -6, 6.9, -1.6], face: 's' }); await idle(); await W(() => (MB.designer.inside.state.sel = 's1')); await upd({ floorHeight: 5.4 }); await idle(); await sel('s1'); check('a new floor height: the stairs say so', (await notes()).some((n) => /another height/.test(n)), await notes()); await page.click('#dz-in-refit'); await sleep(200); check('Make it fit does', (await W(() => MB.inside.sized(MB.doc.get('designs', MB.designer.state.id).inside.find((z) => z.id === 's1'), 5.4))) && !(await notes()).some((n) => /another height/.test(n)), await notes());
await upd({ floors: 1 }); await sel('s1'); check('its floor taken off: it says it goes nowhere', (await notes()).some((n) => /goes nowhere/.test(n)), await notes()); await upd({ floors: 2, floorHeight: 3.6 }); await sel('s1');
await upd({ footprint: BOX(20, 20).footprint }); await sel(null); await idle(); check('the outline pulled in: what hangs outside is named', (await notes()).some((n) => /Part of .*outside the building/.test(n)), await notes()); await shot('inside-edits-outside.png');
check('a place over a courtyard does not fit', await W(() => !MB.inside.fits([[[-15, -10], [15, -10], [15, 10], [8, 10], [8, -3], [-8, -3], [-8, 10], [-15, 10]]], [], 0, [-15, -10, 15, 10])));

// a copy looks the same; another design starts with nothing chosen
{ const s0 = await W(() => MB.inside.styleOf(MB.designer.kit.cur())), l0 = JSON.stringify(await L()); let same = 0; for (let i = 0; i < 3; i++) { await W(() => [...document.querySelectorAll('.building-designer button')].find((b) => b.textContent === 'Duplicate').click()); await sleep(150); if ((await W(() => MB.inside.styleOf(MB.designer.kit.cur()))) === s0 && JSON.stringify(await L()) === l0) same++; } check('three copies of copies: the same look, the same inside', same === 3, same); }

// the whole clubhouse while it is still being worked out: another house style, another look, a side dragged
await upd(Object.assign({}, CLUB, { inside: [] })); await t.inside(); await page.click('#dz-in-lay'); await sleep(2500); for (const v of ['lodge', 'federal']) { await W((v) => MB.designer.kit.upd({ insideStyle: v }, 'style'), v); await sleep(1200); } const halls = await W(() => MB.doc.get('designs', MB.designer.state.id).inside.filter((z) => z.hall && !z.floor).map((z) => z.id)); await sel(halls[0]); await page.click('#dz-in-again'); await idle();
check('the house style changed twice under way: every place comes out', await W(() => MB.doc.get('designs', MB.designer.state.id).inside.filter((z) => !z.shaft && !z.floor).every((z) => { const a = MB.designer.inside.planOf(z.id); return a.plan && !a.plan.fail && !a.wait; }))); await shot('inside-edits-style.png');
await t.done();
