// Painted ground: its picture menu (by click, on the screen, every kind once, each with a picture), what each kind draws,
// the sand and leaves laid by themselves under dunes and woods, and close-up grass kept in step with what is painted.
import fs from 'node:fs'; import { boot } from './harness.mjs';
const t = await boot('ground-paint'), { page, open, check } = t, W = (f, a) => page.evaluate(f, a), wait = (ms) => new Promise((r) => setTimeout(r, ms)), errors = [];
page.on('console', (m) => { if (/shader|WebGL.*error/i.test(m.text())) errors.push(m.text().slice(0, 200)); });
await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready);
const settle = async () => { for (let i = 0; i < 80; i++) { await wait(250); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await wait(700); };
const start = (biome) => W((biome) => { document.querySelectorAll('#modal-root > *').forEach((e) => e.remove()); const D = MB.doc, w = D.newWorld('ground'); w.meta.baseBiome = biome; D.load(w); }, biome);
await start('coastal-new-england'); await W(() => MB.tools.set('surface')); await wait(80);
const isOpen = () => W(() => MB.surfaceMenu.isOpen());
await page.hover('#subbar .menu-chip'); await wait(300); check('pointing at the button opens nothing', !(await isOpen()));
await page.click('#subbar .menu-chip'); await wait(100); check('a click opens the menu', await isOpen());
const kinds = await W(() => MB.surfaces.TYPES.map((q) => q.id)), cards = await page.$$eval('#surface-menu [data-surface]', (l) => l.map((e) => e.dataset.surface));
check('every kind is there once', cards.length === kinds.length && new Set(cards).size === kinds.length, kinds.filter((k) => !cards.includes(k)));
check('none is left in "Other"', !(await W(() => MB.surfaceMenu.GROUPS.some((g) => g[0] === 'Other'))));
check('each has a picture', kinds.every((k) => fs.existsSync(new URL(`../assets/surfaces/${k}.jpg`, import.meta.url))));
check('the menu is on the screen', await page.$eval('#surface-menu', (e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
await page.click('#surface-menu [data-surface=pebbles]'); await wait(80);
check('a pick closes it and arms the tool', !(await isOpen()) && (await W(() => MB.tools.current.id + ' ' + MB.tools.opts.surfKind)) === 'surface pebbles');
await page.click('#subbar .menu-chip'); await page.keyboard.press('Escape'); await wait(60); check('Esc closes it', !(await isOpen()));

// every kind side by side, drawn without a shader complaint
await W(() => { const D = MB.doc; D.transact('g', () => MB.surfaces.TYPES.forEach((q, i) => { const x = (i % 7) * 14 - 48, y = Math.floor(i / 7) * 14 - 28; D.add('surfaces', { id: 's' + i, kind: q.id, polygon: [[x, y], [x + 12, y], [x + 12, y + 12], [x, y + 12]] }); })); MB.view3d.setMode('full'); if (!MB.closeup.on) MB.closeup.toggle(true); MB.view3d.lookAt(0, -40, 30, 0, -35); });
await settle(); check('all of them draw', !errors.length, errors);

// close-up grass: on painted grass, none on sand, and in step while the camera stands still
await start('coastal-new-england'); await W(() => MB.view3d.lookAt(0, -6, 2.2, 0, -15)); await settle();
const lawn = (x, y) => W(([x, y]) => { const c = MB.meadow.lawnAt(x, y); return c ? c.slice(0, 3).map((n) => +n.toFixed(3)).join() : null; }, [x, y]);
const home = await lawn(0, 0); await W(() => MB.doc.transact('g', () => { const D = MB.doc; D.add('surfaces', { id: 'a', kind: 'grass-dry', polygon: [[-5, -5], [5, -5], [5, 5], [-5, 5]] }); D.add('surfaces', { id: 'b', kind: 'beach', polygon: [[10, -5], [20, -5], [20, 5], [10, 5]] }); }));
const dry = await lawn(0, 0); check('dry grass has tufts of its own color', home && dry && dry !== home, { home, dry });
const tufts = () => W(() => { let n = 0; MB.closeup.test.grass.traverse((o) => { if (o.instanceColor) for (const v of o.instanceColor.array) n += v; }); return Math.round(n); });
await settle(); const green = await tufts(); await W(() => { const w = MB.doc.newWorld('dry'); w.meta.baseBiome = 'las-vegas-strip'; if (!MB.doc.list('styleLibrary.biomes').some((b) => b.id === 'las-vegas-strip')) w.meta.baseBiome = MB.doc.list('styleLibrary.biomes').find((b) => /desert|vegas|mojave|rockies/.test(b.id)).id; MB.doc.load(w); });
await settle(); const after = await tufts(); check('the tufts follow the map with the camera still', green > 0 && after !== green, { green, after });

// sand under dunes and leaves under woods, off the lots and roads
await start('coastal-new-england'); await W(() => { const D = MB.doc, box = (x) => [[x, -40], [x + 80, -40], [x + 80, 40], [x, 40]]; D.transact('g', () => { D.add('greenery', { id: 'd', kind: 'meadow', wood: 'dunes', polygon: box(-100) }); D.add('greenery', { id: 'f', kind: 'forest', wood: 'mixed', polygon: box(20) }); }); });
const under = () => W(() => { const V = MB.meadow.grounds(), G = MB.geom, area = (p) => Math.abs(p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0) / 2); return { kinds: [...new Set(V.map((g) => g._type.pat))].sort().join(), area: Math.round(V.reduce((a, g) => a + area(g.polygon) - (g.holes || []).reduce((b, q) => b + area(q), 0), 0)) }; });
const open1 = await under(); check('dunes stand on sand, woods on leaves', open1.kinds === 'forest,sand' , open1);
await W(() => MB.doc.transact('r', () => MB.roads.addRoad({ kind: 'free', x: -150, y: 0 }, { kind: 'free', x: 150, y: 0 }, null, 'residential-street')));
const cut = await under(); check('a road cuts through both', cut.area < open1.area - 1200, { open1, cut });

// a farm's fields draw with the same material: rows, tracks and straw each their own ground; painted farmland is laid in parcels
await start('northeast-colonial'); const farm = await W(() => { const D = MB.doc; D.transact('m', () => MB.roads.addRoad({ kind: 'free', x: -220, y: 0 }, { kind: 'free', x: 220, y: 0 }, null, 'residential-street')); D.transact('z', () => { for (const s of D.list('roads.segments')) for (const side of [1, -1]) MB.zones.setZone(s.id, side, 'industrial', 'low', { biome: null }); }); D.transact('k', () => D.list('buildings').forEach((b, i) => D.update('buildings', b.id, { buildingType: ['farm-pumpkins', 'farm-berries', 'farm-hay'][i % 3] }))); return D.list('buildings').length; });
await settle(); const pats = await W(() => { const got = new Set(); let bad = 0; MB.closeup.test.grass.parent.traverse((o) => { const a = o.userData.kind === 'paving' && o.geometry && o.geometry.getAttribute('sp'); if (!a) return; for (let i = 0; i < a.count; i++) { const z = a.getZ(i); if (!Number.isFinite(a.getX(i) + a.getY(i) + z)) bad++; got.add(MB.surfaces.PATS[Math.floor(z + 0.02) - 1]); } }); return { got: [...got].sort().join(), bad }; });
check("a farm's fields are plowed, planted, mown and tracked", farm >= 3 && !pats.bad && ['soil', 'vines', 'hay', 'straw', 'mulch', 'track'].every((k) => pats.got.split(',').includes(k)), pats);
await start('suburban-midwest'); check('painted farmland is laid in fields', (await W(() => { MB.doc.transact('g', () => MB.doc.add('greenery', { id: 'g', kind: 'farmland', polygon: [[0, 0], [90, 0], [90, 90], [0, 90]] })); return MB.meadow.grounds().map((g) => g._type.pat).join(); })) === 'crops');
await settle(); check('and nothing complains', !errors.length, errors);
await t.done();
