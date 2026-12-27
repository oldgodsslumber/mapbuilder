// A yacht club laid out whole in the Building Designer (js/inside.js N.LINEUPS['yacht-club']): every place of the
// lineup stands on its floor and is furnished in the club's one style, none of the golf club's rooms among them.
// YC_STYLE: another of its four styles.
import { start } from './lib-designer.mjs';
const style = process.env.YC_STYLE || 'navy';
const t = await start('yacht-club-' + style, { name: 'Yacht club', buildingType: 'yacht-club', insideStyle: style, floors: 2, floorHeight: 3.6, footprint: [[32, 11], [-32, 11], [-32, -11], [-10, -11], [-10, -18], [7, -18], [7, -11], [32, -11]], frontSide: 4, facadeRules: [{ side: 4, door: 0.5 }] });
const { page, W, L, go, idle, shot, check, wait3d, sleep } = t;
await page.click('#dz-in-lay'); await idle(); const l = await L(), names = (k) => l.filter((z) => z.floor === k && !z.shaft).map((z) => z.name);
console.log(names(0).join(' | ')); console.log(names(1).join(' | '));
for (const n of ['Lobby', 'Dining room', "Members' bar", 'Sailing school', 'Launch office', 'Race office']) check(n + ' on the ground floor', names(0).includes(n));
for (const n of ['Ballroom', "Members' lounge", 'Library and card room']) check(n + ' upstairs', names(1).includes(n));
check('nothing of the golf club', !l.some((z) => /golf|bag-room/.test(z.place || '')), l.map((z) => z.place));
const T0 = Date.now(), log = (m) => console.log(((Date.now() - T0) / 1000).toFixed(1), m);
const plans = () => W(() => { const f = MB.designer.state.floor; return MB.doc.get('designs', MB.designer.state.id).inside.filter((z) => !z.shaft && z.floor === f).map((z) => { const p = MB.designer.inside.planOf(z.id).plan || {}; return { name: z.name, fail: p.fail || p.error || null, mood: p.mood && (p.mood.id || p.mood), n: (p.pieces || []).length, areas: (p.areas || []).map((a) => a.kind) }; }); });
for (const k of [0, 1]) {
  await go(k); await idle(); log('floor ' + k); const p = await plans(); check(`floor ${k + 1}: every place worked out and furnished`, p.every((z) => !z.fail && z.n > (z.name === 'Landing' ? 0 : 2)), p.filter((z) => z.fail || z.n <= (z.name === 'Landing' ? 0 : 2))); console.log(JSON.stringify(p.map((z) => [z.name, z.mood, z.n]))); await shot(`yacht-club-${style}-${k + 1}.png`);
}
await page.click('#dz-in-3d'); for (const k of [1, 0]) { await go(k); await idle(); await wait3d(); log('3d ' + k); await shot(`yacht-club-${style}-3d${k + 1}.png`); }
void sleep; await t.done();
