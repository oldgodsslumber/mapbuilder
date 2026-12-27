// Building Designer, the Inside view: the lineup; the whole floor laid out at one press; a place dropped with a
// click, moved, resized and removed; areas painted into a place of their own and joined up; a border dragged; and
// Undo. Each place is worked out by the furnishing workers and drawn on the plan.
import { boot } from './harness.mjs';
const t = await boot('designer-inside');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => {
  MB.doc.load(MB.doc.newWorld('designer inside')); MB.designer.open();
});
await page.waitForSelector('#dz-new', { timeout: 120000 }).catch(async (e) => { await shot('designer-inside-fail.png'); console.log(await W(() => [document.querySelectorAll('.modal').length, document.body.innerText.slice(0, 200)])); throw e; }); await page.click('#dz-new'); await page.waitForSelector('#dz-floor');
await W(() => {
  const st = MB.designer.state;
  MB.doc.transact('t', () => MB.doc.update('designs', st.id, { name: 'Clubhouse', buildingType: 'golf-clubhouse', floors: 1, floorHeight: 3.6, footprint: [[30.53, 10.23], [-30, 10.5], [-30, -11], [-10, -11], [-10, -18], [7, -18], [7, -11], [30.33, -10.78]], frontSide: 4, facadeRules: [{ side: 4, door: 0.5 }] }));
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

const tree = await W(() => [...document.querySelectorAll('.dz-name')].map((e) => e.textContent));
check('the lineup: the clubhouse with its places, then everything else', tree[0] === 'Golf clubhouse' && ['Lobby', 'Members\' bar', 'Pro shop', 'Gallery hall', 'Restaurants and cafés', 'Every area, A to Z'].every((n) => tree.includes(n)), tree);
await page.click('#dz-in-lay'); let l = await L(); await idle(); await shot('designer-inside-laid.png');
check('laid out whole: a hall, a lobby and the rest, none over another', l.some((z) => z.hall) && l.some((z) => z.name === 'Lobby') && l.length >= 7 && l.every((a, i) => l.every((b, j) => j <= i || !over(a.rect, b.rect))), l.map((z) => [z.name, z.rect]));
await page.click('#dz-in-3d'); await sleep(1500); await page.waitForFunction(() => { const v = MB.inside3d.view(); return v && v.busy && !v.busy() && v.have.size > 6; }, { timeout: 120000, polling: 300 }); await sleep(500); await shot('designer-inside-3d.png'); await page.click('#dz-in-3d');
let p = await plans(); check('every one of them worked out', p.every((q) => q.areas && !q.fail), p);
await page.keyboard.down('Control'); await page.keyboard.press('z'); await page.keyboard.up('Control'); await sleep(200);
check('Undo takes it all off', !(await L()).length, await L());

// one place, dropped with a click
await act('type/Members\' bar'); await click([-22, 2]); l = await L(); await idle(); p = await plans();
check('a place dropped with a click, furnished', l.length === 1 && l[0].place === 'upscale-bar' && p[0].pieces > 20, { l, p });
const r0 = l[0].rect; await drag([r0[2], (r0[1] + r0[3]) / 2], [r0[2] + 3, (r0[1] + r0[3]) / 2]); l = await L();
check('its side dragged 3 m', Math.abs(l[0].rect[2] - r0[2] - 3) < 0.6 && l[0].rect[0] === r0[0], [r0, l[0].rect]);
await idle();
const b = await W(() => { const z = MB.doc.get('designs', MB.designer.state.id).inside[0], a = MB.designer.inside.planOf(z.id), N = MB.inside; for (let x = z.rect[0] + 1.5; x < z.rect[2] - 1.5; x += 0.1) for (let y = z.rect[1] + 1.5; y < z.rect[3] - 1.5; y += 0.5) { const areas = N.fill({ rect: z.rect, areas: a.plan.areas.filter((q) => !q.inset).map((q, i) => ({ id: 'a' + i, type: q.kind, rect: a.frame.backBox(q.rect) })) }), g = N.border({ rect: z.rect, areas }, x, y, 0.06); if (g && g.up) return [x, y]; } return null; });
await drag(b, [b[0] + 1, b[1]]); l = await L(); await idle(); p = await plans(); await shot('designer-inside-border.png');
check('a border inside it dragged: now drawn by hand, still worked out', l[0].areas && l[0].areas.length > 3 && p[0].areas > 3 && !p[0].fail, { b, p });

// single pieces: one picked, moved, turned, given another look, removed, put back; new ones set down
const pcs = () => W(() => { const I = MB.designer.inside, z = MB.doc.get('designs', MB.designer.state.id).inside[0], a = I.planOf(z.id); return a.plan.pieces.map((p) => { const r = a.frame.backBox(p.rect); return { key: p.key, role: p.role, c: [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], r, at: p.at, on: p.on, flat: p.flat, spec: JSON.stringify(p.spec), tops: p.tops.length }; }); });
await sleep(500); const one = async (key) => (await pcs()).find((q) => q.key === key), key = async (k) => { await page.keyboard.press(k); await sleep(120); await idle(); }, dist = (q, r) => Math.hypot(q.c[0] - r.c[0], q.c[1] - r.c[1]);
await page.click('#dz-in-pieces'); { const q = await at([(l[0].rect[0] + l[0].rect[2]) / 2, (l[0].rect[1] + l[0].rect[3]) / 2]); await page.mouse.click(...q); await page.mouse.click(...q); await sleep(150); } check('double-click goes in close', await page.$('#dz-in-zoomout'));
let all = await pcs(); const n0 = all.length, tab = all.filter((q) => !q.flat && !q.on && /^(table|dining|low table|cafe table|bar table)/i.test(q.role)).sort((q, r) => (r.r[2] - r.r[0]) * (r.r[3] - r.r[1]) - (q.r[2] - q.r[0]) * (q.r[3] - q.r[1]))[0];
await click([tab.r[0] + 0.08, tab.r[1] + 0.08]); let sel = await W(() => MB.designer.inside.state.piece); const p0 = await one(sel);
await sleep(500); check('Furniture: a click picks one piece, with its own settings', sel && (await page.$('#dz-in-piece')) && (await page.$('#dz-in-look')), { sel, tab: tab.key });
await page.keyboard.down('Shift'); await drag([p0.r[0] + 0.08, p0.r[1] + 0.08], [p0.r[0] + 0.68, p0.r[1] + 0.48]); await page.keyboard.up('Shift'); await idle(); let p1 = await one(sel);
check('dragged: it moved and nothing else was laid out again', Math.abs(dist(p0, p1) - Math.hypot(0.6, 0.4)) < 0.1 && (await pcs()).length === n0, [p0.c, p1.c, n0, (await pcs()).length]);
await key('r'); const p2 = await one(sel), wd = (q) => [q.r[2] - q.r[0], q.r[3] - q.r[1]]; check('R turns it a quarter where it stands', dist(p1, p2) < 0.02 && Math.abs(wd(p1)[0] - wd(p2)[1]) < 0.02, [wd(p1), wd(p2)]);
await key('c'); const p3 = await one(sel); check('C gives it another look', p3.spec !== p2.spec, p3.spec.slice(0, 120));
await key('Delete'); check('Delete takes that one out', !(await one(sel)) && (await L()).length === 1);
await page.keyboard.down('Control'); await page.keyboard.press('z'); await page.keyboard.up('Control'); await sleep(150); await idle(); check('Undo puts it back as it was', JSON.stringify(await one(sel)) === JSON.stringify(p3));
const find = (n) => W((v) => { const i = document.getElementById('dz-find'); i.value = v; i.dispatchEvent(new Event('input')); }, n);
const things = await W(() => { const m = MB.designer.inside.state.meta; return Object.entries(m.things).map(([k, v]) => [k, v]); }); check('single pieces are in the lineup', things.length > 150, things.length);
// (each kind of standing: on the floor, against a wall, on a top)
const byAnchor = async (id) => { await find(things.find((q) => q[0] === id)[1]); await act('find//' + id); await find(''); };
const Z = await W(() => MB.doc.get('designs', MB.designer.state.id).inside[0].rect), put = [], kinds = await W(() => ['framed print', 'artwork', 'wall art', 'booth', 'sofa', 'server station'].filter((k) => MB.designer.inside.state.meta.things[k]));
const down = async (id, pt) => { await byAnchor(id); const q = await at(pt); await page.mouse.move(q[0] - 5, q[1]); await sleep(100); await idle(); await page.mouse.move(...q); await sleep(100); const g = await W(() => { const s = MB.designer.inside.state.ghost; return s && { s: s.s, bad: s.bad }; }); await page.mouse.click(...q); await sleep(100); await idle(); await page.keyboard.press('Escape'); await sleep(100); const e = (await L())[0].edits.filter((q) => q.add).pop(); put.push([id, g, e && [e.key, e.x, e.y, e.a, e.z]]); return { g, e }; };
const art = await down(kinds[0] || things[0][0], [Z[0] + 0.5, (Z[1] + Z[3]) / 2]); check('set down by a wall: its back goes to the wall', art.g && art.e && Math.abs(Math.abs(art.e.a) - Math.PI / 2) < 0.01, { kinds, put });
await idle(); await shot('designer-inside-piece.png'); check('the building is still open after Esc', await page.$('#dz-in-pieces')); check('it is one more piece of the place', (await pcs()).length === n0 + 1, [n0, (await pcs()).length]);
await page.click('#dz-in-3d'); await sleep(1200); await page.waitForFunction(() => { const v = MB.inside3d.view(); return v && v.busy && !v.busy() && v.have.size; }, { timeout: 60000, polling: 300 }); await shot('designer-inside-piece-3d.png'); await page.click('#dz-in-3d');
l = await L(); const ed = l[0].edits.length; await page.click('#dz-in-places'); await page.click('#dz-in-zoomout'); const zb = l[0].rect; await drag([zb[0] + 2, zb[1] + 1.2], [zb[0] + 4, zb[1] + 1.2]); await idle(); l = await L(); all = await pcs();
const add = all.find((q) => q.key.startsWith('add#'));
check('the whole place moved: what was added goes with it', l[0].edits.length === ed && add && Math.abs(add.c[0] - art.e.x - (l[0].rect[0] - zb[0])) < 0.05, { moved: l[0].rect[0] - zb[0], ed, got: l[0].edits.length, n: all.length });
await page.keyboard.press('Delete'); await sleep(150); check('Delete takes it off', !(await L()).length);

// painted by hand: three areas and a restroom, then a hall
await act('g/bar'.replace('g/bar', 'type/Members\' bar')); await act('type/Members\' bar'); // (picked up, put back)
await W(() => { const i = document.getElementById('dz-find'); i.value = 'a'; i.dispatchEvent(new Event('input')); });
const brush = async (name, a, c) => { await W((n) => { const i = document.getElementById('dz-find'); i.value = n; i.dispatchEvent(new Event('input')); }, name); await W((n) => [...document.querySelectorAll('.dz-line')].find((e) => /^find\/[^/]+$/.test(e.dataset.key) && e.querySelector('i') && e.querySelector('.dz-name').textContent === n).querySelector('.dz-act').click(), name); await sleep(80); await drag(a, c); await page.keyboard.press('Escape'); };
await brush('Tables', [-20, -8], [-10, -2]); await brush('Bar', [-20, -2], [-13, 4]); await brush('Kitchen', [-13, -2], [-10, 1]); await brush('Restroom', [-13, 1], [-10, 4]);
l = await L(); check('four areas painted make one place', l.length === 1 && l[0].areas.length === 4 && l[0].rect.join() === '-20,-8,-10,4', l);
await brush('Gallery hall', [-28, -10.8], [28, -8.2]); await idle(); l = await L(); p = await plans(); await shot('designer-inside-painted.png');
check('furnished, and entered from the hall painted beside it', l.length === 2 && p[0].pieces > 15 && !p[0].fail && (await W((id) => MB.designer.inside.planOf(id).entry.hall, l[0].id)), { p, l });
await t.done();
