// Every commercial building type of every pack, its front checked against the storefront rules
// (js/storefront-rules.js FR.check, measured on the 3D view's own walls, windows and signs): a name that
// can be read, real shop windows, no blank wall, one of each thing by the door, a room to walk into,
// plants no bigger than they should be. A new type or pack is checked without being listed here.
//   node storefronts.mjs                every pack            node storefronts.mjs nola     packs with "nola" in the name
//   node storefronts.mjs --shard 0/3    a third of them (run.mjs splits it so)    --seeds 8    more of each type
import { boot } from './harness.mjs';
import { packsOf, checkPack } from './lib-storefronts.mjs';

// Rooms not designed yet: said every time, not failed. Take a type out when its room is made.
const NO_ROOM_YET = { 'sub-mall': 'the enclosed mall' };

const argv = process.argv.slice(2), opt = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : null);
const [k, n] = (opt('--shard') || '0/1').split('/').map(Number), seeds = +(opt('--seeds') || 4);
const only = argv.filter((a, i) => !a.startsWith('--') && !['--shard', '--seeds'].includes(argv[i - 1]));
const t = await boot('fronts' + k), { page, open, check: ok } = t;
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 60000 });
const packs = (await packsOf(page)).filter((p, i) => (only.length ? only.some((o) => p.includes(o)) : i % n === k));
ok('there are packs to check', packs.length > 0, packs.length);
const later = [];
for (const p of packs) {
  const { rows } = await checkPack(page, p, seeds), bad = [];
  for (const r of rows) for (const rule of Object.keys(r.bad)) {
    if (rule === 'room' && NO_ROOM_YET[r.type]) { later.push(`${p} ${r.type}`); continue; }
    bad.push(`${r.type}: ${rule}, ${r.bad[rule]} of ${r.made}: ${r.eg[rule]}`);
  }
  ok(`${p}: ${rows.length} types, every front passes`, bad.length === 0, bad);
}
if (later.length) console.log(`(no room designed yet, ${Object.values(NO_ROOM_YET).join(', ')}: ${later.join('; ')})`);
await t.done();
