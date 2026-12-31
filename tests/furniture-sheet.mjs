// Review shots for the furniture catalog (FURNITURE_GUIDE.md section 10): furniture.html?sheet=...
// renders specs on a plain floor from the four review views (straight on, oblique, raking light,
// close) into one contact sheet, tests/out/furniture-<family>[-<slot>|-<style>].png.
//   node furniture-sheet.mjs chair              six rolls
//   node furniture-sheet.mjs chair back         every option of one slot
//   node furniture-sheet.mjs chair --style diner --n 4 --seed 9 --lod 1
//   node furniture-sheet.mjs foodline look --long --fix '{"kind":["oven"]}' --tag oven   (long machines: whole + near end)
//   node furniture-sheet.mjs sign face --style jp --fix '{"kind":["open"]}' --tag open   (pin slots)
// Run by hand (it is in run.mjs's list but only checks the page renders without errors).
import path from 'node:path';
import fs from 'node:fs';
import { boot, URL_, OUT } from './harness.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes('--' + n) ? args[args.indexOf('--' + n) + 1] : d);
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const fam = pos[0] || 'chair', only = pos[1] || '';
const style = opt('style', ''), n = opt('n', '6'), seed = opt('seed', '1'), lod = opt('lod', '0');
const { page, check, done } = await boot('furniture-sheet' + (process.env.MB_TEST_PORT ? '-' + process.env.MB_TEST_PORT : ''));
const qs = new URLSearchParams({ sheet: fam, n, seed, lod });
if (style) qs.set('style', style);
if (args.includes('--long')) qs.set('long', '1');
if (args.includes('--jp')) qs.set('jp', '1'); // (its signs in Japanese)
if (only) qs.set('only', only);
const from = opt('from', ''), to = opt('to', '');
if (from) qs.set('from', from);
if (to) qs.set('to', to);
const fix = opt('fix', '');
if (fix) qs.set('fix', fix);
let broke = null; page.on('pageerror', (e) => { broke ??= String(e.stack || e).slice(0, 600); }); // (a fault in the family stops the page: say so at once)
await page.goto(URL_ + 'furniture.html?' + qs, { waitUntil: 'load' });
for (const t0 = Date.now(); !(await page.evaluate(() => !!window.__sheetDone)); await new Promise((r) => setTimeout(r, 300))) if (broke || Date.now() - t0 > 120000) { console.error('the sheet did not draw: ' + (broke || 'no answer in two minutes')); process.exit(1); }
const info = await page.evaluate(() => window.__sheetDone);
const data = await page.evaluate(() => document.getElementById('sheet').toDataURL('image/png'));
const file = path.join(OUT, `furniture-${fam}${only ? '-' + only : ''}${from ? '-' + from : ''}${style ? '-' + style : ''}${fix ? '-' + opt('tag', 'fix') : ''}${lod !== '0' ? '-L' + lod : ''}.png`);
fs.writeFileSync(file, Buffer.from(data.split(',')[1], 'base64'));
check('the sheet rendered', info.rows > 0, { ...info, file: path.basename(file) });
await done();
