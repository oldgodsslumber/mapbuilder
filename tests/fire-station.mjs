// The fire station (js/civic-designs.js) opened in the Building Designer: every room of it worked out and furnished on
// its floor, its basement with it.
import { start } from './lib-designer.mjs';
const t = await start('fire-station', null), { W, L, go, idle, shot, check, wait3d, page } = t;
await W(() => { const d = JSON.parse(JSON.stringify(MB.defaults.civicDesigns().find((x) => x.id === 'd-fire-station'))); delete d.id; MB.doc.transact('t', () => MB.doc.update('designs', MB.designer.state.id, d)); MB.designer.kit.render(); });
await idle();
const l = await L(), names = (k) => l.filter((z) => z.floor === k && !z.shaft).map((z) => z.name);
for (const n of ['Engine bays', 'Hose tower', 'Gear room', 'Wash-down', 'Air tanks', 'Watch office', 'Lobby', 'Training room', 'Pole landing', 'Hose room', 'First aid', 'Medical supplies', 'Tool shop']) check(n + ' on the ground floor', names(0).includes(n));
for (const n of ['Chief’s office', 'Officers', 'Day room', 'Kitchen', 'Pole room', 'Captain’s room', 'Fitness room', 'Men’s lockers', 'Women’s lockers', 'Bunk room 5']) check(n + ' upstairs', names(1).includes(n));
for (const n of ['Boiler room', 'The old engine company', 'Old records', 'Hose washing', 'Search maze']) check(n + ' in the basement', names(-1).includes(n));
for (const k of [-1, 0, 1]) {
  await go(k); await idle();
  const p = await W(() => { const f = MB.designer.state.floor; return MB.doc.get('designs', MB.designer.state.id).inside.filter((z) => !z.shaft && z.floor === f).map((z) => { const p = MB.designer.inside.planOf(z.id).plan || {}; return { name: z.name, own: !!z.own, hall: !!z.hall, fail: p.fail || null, n: (p.pieces || []).length, notes: (p.notes || []).slice(0, 3), bows: (p.bows || []).length }; }); });
  if (process.env.SAY) console.log(JSON.stringify(p, null, 0).replace(/\},/g, '},\n'));
  check(`${k < 0 ? 'the basement' : 'floor ' + (k + 1)}: every room worked out and furnished`, p.every((z) => !z.fail && z.n >= (z.hall ? 0 : 2)), p.filter((z) => z.fail || z.n < (z.hall ? 0 : 2)));
  await shot(`fire-station-plan${k + 1}.png`);
}
await page.click('#dz-in-3d'); for (const k of [1, 0, -1]) { await go(k); await idle(); await wait3d(); await shot(`fire-station-3d${k + 1}.png`); }
await t.done();
