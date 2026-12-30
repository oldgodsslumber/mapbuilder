// Review shots for interiors (INTERIORS_PLAN.md step 2): furniture.html?room=... renders rooms rolled
// from a recipe (js/interiors.js) from the door, overhead, the back corner and close at the counter,
// into tests/out/room-<recipe>.png.
//   node room-sheet.mjs diner --n 3 --W 8 --D 9 --H 3.2 --door 2 --seed 1 [--scheme L] [--look lodge]
//   [--venue lounge (a bar's kind, js/interiors.js I.VENUES)] [--region jp] [--dim] [--free (a freestanding building: its way down)]
import path from 'node:path';
import fs from 'node:fs';
import { boot, URL_, OUT } from './harness.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes('--' + n) ? args[args.indexOf('--' + n) + 1] : d);
const recipe = args.find((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--'))) || 'diner';
const { page, check, done } = await boot('room-sheet' + (process.env.MB_TEST_PORT || ''));
const qs = new URLSearchParams({ room: recipe, n: opt('n', '2'), seed: opt('seed', '1'), W: opt('W', '8'), D: opt('D', '9'), H: opt('H', '3.2') });
if (opt('door', '')) qs.set('door', opt('door', ''));
if (opt('open', '')) qs.set('open', opt('open', ''));
if (opt('look', '')) qs.set('look', opt('look', ''));
if (opt('scheme', '')) qs.set('scheme', opt('scheme', ''));
if (opt('style', '')) qs.set('style', opt('style', ''));
if (opt('venue', '')) qs.set('venue', opt('venue', ''));
if (opt('region', '')) qs.set('region', opt('region', ''));
if (opt('back', '')) qs.set('back', opt('back', '')); // (the building's back door, room x: room.backAt)
if (args.includes('--nolights')) qs.set('nolights', '1');
if (args.includes('--free')) qs.set('free', '1');
// (a type of place from venues/, built by js/venue-furnish.js: --def bar [--mood dive] [--wins wall:a:b,..])
for (const k of ['hall', 'def', 'mood', 'wins', 'bays', 'cell', 'street']) if (opt(k, '')) qs.set(k, opt(k, ''));
if (opt('views', '')) qs.set('views', opt('views', ''));
if (opt('win', '')) qs.set('win', opt('win', '')); // (windows: wall:a:b[:drive[:lanes[:atm]]],...)
if (args.includes('--dim')) qs.set('dim', '1');
// (a room too small for its layout stops the page: said at once, not after the wait)
const broke = new Promise((_, no) => page.on('pageerror', (e) => no(e)));
broke.catch(() => {});
await page.goto(URL_ + 'furniture.html?' + qs, { waitUntil: 'load' });
await Promise.race([page.waitForFunction(() => window.__sheetDone, { timeout: 180000 }), broke]);
const info = await page.evaluate(() => window.__sheetDone);
const data = await page.evaluate(() => document.getElementById('sheet').toDataURL('image/png'));
const file = opt('out', '') || path.join(OUT, `room-${recipe}${opt('venue', '') ? '-' + opt('venue', '') : ''}${opt('region', '') ? '-' + opt('region', '') : ''}${opt('scheme', '') ? '-' + opt('scheme', '') : ''}${opt('look', '') ? '-' + opt('look', '') : ''}${opt('back', '') ? '-back' + opt('back', '') : ''}${args.includes('--dim') ? '-dim' : ''}${opt('views', '') ? '-' + opt('tag', 'views') : ''}.png`);
fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
check('the rooms rendered', info.rows > 0, { rows: info.rows, file: path.basename(file) });
check('no layout problems', !info.problems.length, info.problems.slice(0, 5));
await done();
