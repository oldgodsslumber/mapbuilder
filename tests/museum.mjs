// The museum (js/civic-designs.js) opened in the Building Designer: every room of it worked out and furnished on its
// floor, the hall under the glass and the four exhibits with it.
import { start } from './lib-designer.mjs';
const t = await start('museum', null), { W, L, go, idle, shot, check, wait3d, page } = t;
await W(() => { const d = JSON.parse(JSON.stringify(MB.defaults.civicDesigns().find((x) => x.id === 'd-museum'))); delete d.id; MB.doc.transact('t', () => MB.doc.update('designs', MB.designer.state.id, d)); MB.designer.kit.render(); });
await idle();
const l = await L(), names = (k) => l.filter((z) => z.floor === k && !z.shaft).map((z) => z.name);
for (const n of ['Atrium', 'Founders’ Hall', 'Catering kitchen', 'Museum shop', 'Museum café', 'Art studio', 'Conservation lab', 'Whaling', 'Collections and loading']) check(n + ' on the ground floor', names(0).includes(n));
for (const n of ['The Golden Age of Jazz', 'The History of Photography', 'Erasmus Tillby Crowe', 'Archive', 'Lecture room']) check(n + ' upstairs', names(1).includes(n));
for (const n of ['Old brick vault', 'Exhibit workshop', 'Collections store', 'Mechanical room']) check(n + ' in the basement', names(-1).includes(n));
for (const k of [-1, 0, 1]) {
  await go(k); await idle();
  const p = await W(() => { const f = MB.designer.state.floor; return MB.doc.get('designs', MB.designer.state.id).inside.filter((z) => !z.shaft && z.floor === f).map((z) => { const p = MB.designer.inside.planOf(z.id).plan || {}; return { name: z.name, own: !!z.own, hall: !!z.hall, fail: p.fail || null, n: (p.pieces || []).length, notes: (p.notes || []).slice(0, 3), bows: (p.bows || []).length }; }); });
  if (process.env.SAY) console.log(JSON.stringify(p, null, 0).replace(/\},/g, '},\n'));
  check(`${k < 0 ? 'the basement' : 'floor ' + (k + 1)}: every room worked out and furnished`, p.every((z) => !z.fail && z.n >= (z.hall ? 2 : 3)), p.filter((z) => z.fail || z.n < (z.hall ? 2 : 3)));
  await shot(`museum-plan${k + 1}.png`);
}
await page.click('#dz-in-3d'); for (const k of [1, 0, -1]) { await go(k); await idle(); await wait3d(); await shot(`museum-3d${k + 1}.png`); }
await t.done();
