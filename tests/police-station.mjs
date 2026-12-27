// The police station (js/civic-designs.js) opened in the Building Designer: every room of it worked out and furnished on
// its floor, its basement with it.
import { start } from './lib-designer.mjs';
const t = await start('police-station', null), { W, L, go, idle, shot, check, wait3d, page } = t;
await W(() => { const d = JSON.parse(JSON.stringify(MB.defaults.civicDesigns().find((x) => x.id === 'd-police-station'))); delete d.id; MB.doc.transact('t', () => MB.doc.update('designs', MB.designer.state.id, d)); MB.designer.kit.render(); });
await idle();
const l = await L(), names = (k) => l.filter((z) => z.floor === k && !z.shaft).map((z) => z.name);
for (const n of ['Lobby', 'Community room', 'Dispatch', 'Records', 'Patrol room', 'Armory', 'Evidence', 'Booking and cells', 'Vehicle bay']) check(n + ' on the ground floor', names(0).includes(n));
for (const n of ['Detectives', 'Chief’s office', 'Conference room', 'Crime lab', 'Fitness room', 'Men’s lockers', 'Women’s lockers']) check(n + ' upstairs', names(1).includes(n));
for (const n of ['Firing range', 'Old cases', 'Old cell block', 'Found property', 'Mechanical room']) check(n + ' in the basement', names(-1).includes(n));
for (const k of [-1, 0, 1]) {
  await go(k); await idle();
  const p = await W(() => { const f = MB.designer.state.floor; return MB.doc.get('designs', MB.designer.state.id).inside.filter((z) => !z.shaft && z.floor === f).map((z) => { const p = MB.designer.inside.planOf(z.id).plan || {}; return { name: z.name, own: !!z.own, hall: !!z.hall, fail: p.fail || null, n: (p.pieces || []).length, notes: (p.notes || []).slice(0, 3), bows: (p.bows || []).length }; }); });
  if (process.env.SAY) console.log(JSON.stringify(p, null, 0).replace(/\},/g, '},\n'));
  check(`${k < 0 ? 'the basement' : 'floor ' + (k + 1)}: every room worked out and furnished`, p.every((z) => !z.fail && z.n >= (z.hall ? 0 : 2)), p.filter((z) => z.fail || z.n < (z.hall ? 0 : 2)));
  await shot(`police-station-plan${k + 1}.png`);
}
await page.click('#dz-in-3d'); for (const k of [1, 0, -1]) { await go(k); await idle(); await wait3d(); await shot(`police-station-3d${k + 1}.png`); }
await t.done();
