// The hospital (js/civic-designs.js) opened in the Building Designer: every room of it worked out and furnished on
// its floor, its basement with it.
import { start } from './lib-designer.mjs';
const t = await start('hospital' + (process.env.FLOORS || ''), null), { W, L, go, idle, shot, check, wait3d, page } = t;
await W(() => { const d = JSON.parse(JSON.stringify(MB.defaults.civicDesigns().find((x) => x.id === 'd-hospital'))); delete d.id; MB.doc.transact('t', () => MB.doc.update('designs', MB.designer.state.id, d)); MB.designer.kit.render(); });
await idle();
const l = await L(), names = (k) => l.filter((z) => z.floor === k && !z.shaft).map((z) => z.name);
for (const n of ['Main lobby', 'Cafeteria', 'Gift shop', 'Check-in', 'Pharmacy', 'Chapel', 'Emergency waiting', 'Triage', 'Emergency ward', 'Trauma 1', 'Lab', 'X-ray', 'CT scan', 'MRI', 'Receiving']) check(n + ' on the ground floor', names(0).includes(n));
for (const n of ['Birth room 1', 'Nursery', 'Intensive care', 'Operating room 1', 'Operating room 2', 'Pre-op and recovery', 'Sterile processing']) check(n + ' on the second floor', names(1).includes(n));
for (const n of ['Room 301', 'Room 316', 'Nurses’ station', 'Playroom', 'Kids 1', 'Physical therapy', 'Medicine room']) check(n + ' on the third floor', names(2).includes(n));
for (const n of ['Boiler room', 'Generator', 'Laundry', 'Morgue', 'Main stores', 'The old ward', 'Old operating theater', 'Old water cure', 'Specimens']) check(n + ' in the basement', names(-1).includes(n));
// (FLOORS=0,1: only these; the pictures in 3D unless FLAT)
const FL = process.env.FLOORS ? process.env.FLOORS.split(',').map(Number) : [-1, 0, 1, 2];
for (const k of FL) {
  await go(k); await idle();
  const p = await W(() => { const f = MB.designer.state.floor; return MB.doc.get('designs', MB.designer.state.id).inside.filter((z) => !z.shaft && z.floor === f).map((z) => { const p = MB.designer.inside.planOf(z.id).plan || {}; return { name: z.name, own: !!z.own, hall: !!z.hall, fail: p.fail || null, n: (p.pieces || []).length, notes: (p.notes || []).slice(0, 3), bows: (p.bows || []).length }; }); });
  if (process.env.SAY) console.log(JSON.stringify(p, null, 0).replace(/\},/g, '},\n'));
  check(`${k < 0 ? 'the basement' : 'floor ' + (k + 1)}: every room worked out and furnished`, p.every((z) => !z.fail && z.n >= (z.hall ? 0 : 2)), p.filter((z) => z.fail || z.n < (z.hall ? 0 : 2)));
  await shot(`hospital-plan${k + 1}.png`);
}
if (!process.env.FLAT) await page.click('#dz-in-3d'); for (const k of process.env.FLAT ? [] : FL.slice().reverse()) { await go(k); await idle(); await wait3d(); await shot(`hospital-3d${k + 1}.png`); }
await t.done();
