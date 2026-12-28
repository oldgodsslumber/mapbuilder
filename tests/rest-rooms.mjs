// The buildings of rest areas and truck stops (js/rest-designs.js) opened in the Building Designer: every room of each
// worked out and furnished on its floor. `node rest-rooms.mjs [kind..] [--look n] [--turned]`; SAY=1 lists the rooms.
import { start } from './lib-designer.mjs';
const arg = process.argv.slice(2), kinds = arg.filter((a) => /^[a-z]+$/.test(a)), look = arg.includes('--look') ? +arg[arg.indexOf('--look') + 1] : 0, turned = arg.includes('--turned');
const ALL = ['roadside', 'restarea', 'welcome', 'plaza', 'truckstop', 'travel', 'truckplaza'], t = await start('rest-rooms-' + (kinds.join('-') || 'all'), null), { W, idle, shot, check, wait3d, page, go } = t;
for (const kind of kinds.length ? kinds : ALL) {
  await W(([k, l, t]) => { const RD = MB.restDesigns, d = JSON.parse(JSON.stringify(RD.make(k, RD.LOOKS[k][l], t))); delete d.id; MB.doc.transact('t', () => MB.doc.update('designs', MB.designer.state.id, d)); MB.designer.kit.render(); }, [kind, look, turned]);
  await go(0); await idle();
  const p = await W(() => MB.doc.get('designs', MB.designer.state.id).inside.filter((z) => !z.shaft).map((z) => { const p = MB.designer.inside.planOf(z.id).plan || {}, n = {}; for (const q of p.pieces || []) n[q.key || q.role] = (n[q.key || q.role] || 0) + 1; return { name: z.name, place: z.place, hall: !!z.hall, fail: p.fail || null, n: (p.pieces || []).length, notes: (p.notes || []).slice(0, 3), list: n }; }));
  if (process.env.SAY) for (const z of p) console.log(kind.padEnd(10), z.name.padEnd(22), z.fail ? 'FAIL ' + JSON.stringify(z.fail) : Object.entries(z.list).map(([k, n]) => n + ' ' + k).join(', ').slice(0, 260), z.notes.length ? JSON.stringify(z.notes) : '');
  check(`${kind}: every room worked out and furnished`, p.length > 3 && p.every((z) => !z.fail && z.n >= (z.hall ? 0 : 2)), p.filter((z) => z.fail || z.n < (z.hall ? 0 : 2)));
  await shot(`rest-rooms-${kind}-plan.png`);
  if (!process.env.FLAT) { await page.click('#dz-in-3d'); await idle(); await wait3d(); await shot(`rest-rooms-${kind}-3d.png`); await page.click('#dz-in-3d').catch(() => {}); }
}
await t.done();
