// The town hall in its three sizes (js/civic-designs.js), each opened in the Building Designer: every room worked out and
// furnished on every floor, its basement with it. `node town-hall.mjs large`: that size only. SHOTS=1: the floors in 3D too.
import { start } from './lib-designer.mjs';
const only = process.argv.slice(2).filter((a) => /^(small|medium|large)$/.test(a)), t = await start('town-hall' + (only[0] ? '-' + only[0] : ''), null), { W, L, go, idle, shot, check, wait3d, page } = t;
const fitted = {};
for (const size of only.length ? only : ['small', 'medium', 'large']) {
  await go(0); await W((size) => { const d = JSON.parse(JSON.stringify(MB.defaults.civicDesigns().find((x) => x.id === 'd-town-hall-' + size))); delete d.id; MB.doc.transact('t', () => MB.doc.update('designs', MB.designer.state.id, d)); MB.designer.kit.render(); }, size);
  await idle();
  const l = await L(), names = (k) => l.filter((z) => z.floor === k && !z.shaft).map((z) => z.name), has = (k, where, list) => check(`${size}: ${where}`, list.every((n) => names(k).includes(n)), names(k));
  has(0, 'the counters, the chamber and the records on the ground floor', ['Lobby', 'Town clerk', 'Tax collector', 'Council chamber', 'Town records', 'Permits']);
  has(1, 'the mayor and the offices upstairs', ['Mayor’s office', 'Meeting room', 'Assessor', 'Historical society', 'Break room', 'Planning']);
  has(-1, 'the shelter, the old lockup and the stores in the basement', ['Fallout shelter', 'Holiday decorations', 'Mechanical room', 'Old lockup', 'Voting machines', 'Supplies', 'Old town records']);
  for (const k of [-1, 0, 1]) {
    await go(k); await idle();
    const p = await W(() => { const f = MB.designer.state.floor; return MB.doc.get('designs', MB.designer.state.id).inside.filter((z) => !z.shaft && z.floor === f).map((z) => { const p = MB.designer.inside.planOf(z.id).plan || {}; return { name: z.name, own: !!z.own, hall: !!z.hall, fail: p.fail || null, n: (p.pieces || []).length, notes: (p.notes || []).slice(0, 3) }; }); });
    if (process.env.SAY) console.log(size, k, JSON.stringify(p, null, 0).replace(/\},/g, '},\n'));
    check(`${size}, ${k < 0 ? 'the basement' : 'floor ' + (k + 1)}: every room worked out and furnished`, p.length > 6 && p.every((z) => !z.fail && z.n >= (z.hall ? 0 : 2)), p.filter((z) => z.fail || z.n < (z.hall ? 0 : 2)));
    await shot(`town-hall-${size}-plan${k + 1}.png`);
  }
  if (process.env.SHOTS) { await page.click('#dz-in-3d'); for (const k of [1, 0, -1]) { await go(k); await idle(); await wait3d(); await shot(`town-hall-${size}-3d${k + 1}.png`); } }
}
await t.done();
