// Runs every test (or the ones named: node run.mjs scooter people-base) several at a time, then a
// summary.
//   -j N         tests at once (default 6, or $MB_TEST_JOBS); -j 1 runs them one after another
//   --cpu        draw in software (the old way); by default the browser draws on the real GPU
//                (ANGLE over Direct3D 11), unless $MB_CHROME_ARGS says otherwise
//   --all        the furniture check inspects every shape again, not just those that changed since they passed
//   --changed [ref]  only the tests touched by what changed since ref (default origin/main),
//                    committed or not; anything it can't place runs everything
// Each test asks the system for a free app server port of its own (lib-port.mjs) and has its own
// browser profile (boot(name)), so runs at once, in other worktrees too, don't meet. A test's output is printed whole when it ends. The slowest tests go
// first (their times from the last run, out/test-times.json), so the run ends together.
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { here, OUT } from './harness.mjs';
import { NEED, needRoom, sweep } from './lib-room.mjs';
import { folders } from '../tools/tidy.mjs';

const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const val = (n, d) => (argv.includes(n) && argv[argv.indexOf(n) + 1] && !argv[argv.indexOf(n) + 1].startsWith('-') ? argv[argv.indexOf(n) + 1] : d);
const JOBS = Math.max(1, +val('-j', process.env.MB_TEST_JOBS || 6) || 6);
const GPU = '--enable-gpu --ignore-gpu-blocklist --use-angle=d3d11';
const chromeArgs = process.env.MB_CHROME_ARGS != null ? process.env.MB_CHROME_ARGS : flag('--cpu') ? '' : GPU;
const skip = new Set(['-j', '--changed']);
const names = argv.filter((a, i) => !a.startsWith('-') && !(i > 0 && skip.has(argv[i - 1])));

// (lib-*.mjs: shared test code; *-local.mjs: one machine's own checks; pack-review.mjs,
// ext-light.mjs: review shots, ext-light-probe.mjs: light numbers, perf-probe.mjs: frame times,
// home-plans.mjs, home-lots.mjs: sheets of yards and the lots for them, rooms-sample.mjs: a sample for mapbuilder-godot, run by hand)
const HAND = ['harness.mjs', 'home-lots.mjs', 'run.mjs', 'pack-review.mjs', 'rooms-sample.mjs', 'ext-light.mjs', 'ext-light-probe.mjs', 'perf-probe.mjs', 'probe-room.mjs', 'ascii-plan.mjs', 'home-plans.mjs', 'rest-rooms-try.mjs'];
const all = fs.readdirSync(here).filter((f) => f.endsWith('.mjs') && !HAND.includes(f) && !f.startsWith('lib-') && !f.endsWith('-local.mjs')).sort();
let tests = names.length ? all.filter((f) => names.some((w) => f.startsWith(w))) : all;

// (lib-room.mjs: room on the drive, and for a full run no finished work folder left standing)
if (!names.length) {
  sweep(OUT);
  try { needRoom(OUT, NEED.run); } catch (e) { console.error(e.message); process.exit(1); }
  const old = folders().filter((w) => w.finished);
  if (old.length) { console.error('These work folders are finished, their work is live: take them away first (node tools/tidy.mjs remove <folder>; ask the owner if it is not yours)\n  ' + old.map((w) => w.dir).join('\n  ')); process.exit(1); }
}

// --changed: the files changed since ref, each to the tests it touches (a test file itself; an app
// file by the groups below); a file no group knows, or one every test leans on, runs them all
if (flag('--changed')) {
  const ref = val('--changed', 'origin/main');
  const sh = (c) => execSync(c, { cwd: path.resolve(here, '..'), encoding: 'utf8' }).split('\n').map((s) => s.trim()).filter(Boolean);
  const changed = [...new Set([...sh(`git diff --name-only ${ref}`), ...sh('git ls-files --others --exclude-standard')])];
  const GROUPS = [
    [/^js\/(interiors|interior-kinds|interiors-live|furnish[\w-]*)\.js$|^furniture\.html$/, /^(interior|room|furniture|kitchen|izakaya|sports-bar|venues|trade-rooms|venue-variety|freestanding|back-hall|us-interiors|jp-interiors|jp-materials|shop-fill|building-services)/],
    [/^js\/(upstairs|flats)\.js$/, /^(upstairs|shape-kept|lot-kept|determinism)/],
    [/^js\/(closeup|close-city|close-props|openings)\.js$/, /^(close|idle-draw|.*-detail|nyc-|boston-detail|chicago-detail|rj-close|tokyo-gfx|us-props|determinism)/],
    [/^js\/(person[\w-]*|walk|people[\w-]*)\.js$|^assets\/people\//, /^(people|person|walk|scooter|interior-walk)/],
    [/\.md$|^tools\//, null], // (notes and tools: no test)
  ];
  const pick = new Set();
  let everything = false;
  for (const f of changed) {
    if (f.startsWith('tests/')) { const b = path.basename(f); if (all.includes(b)) pick.add(b); else if (/^tests\/(harness|run|lib-)/.test(f)) everything = true; continue; }
    const g = GROUPS.find(([re]) => re.test(f));
    if (!g) { everything = true; break; }
    if (g[1]) for (const t of all) if (g[1].test(t)) pick.add(t);
  }
  tests = everything ? tests : tests.filter((t) => pick.has(t));
  console.log(`changed since ${ref}: ${changed.length} files -> ${everything ? 'every test' : tests.length + ' tests'}`);
}

// (the furniture check is hours on its own the first time, before the shared .git/furniture-passed is filled: run as FC_SHARDS jobs, each a share of the families)
const FC_SHARDS = 8;
const jobs = tests.flatMap((f) => {
  const n = f === 'furniture-check.mjs' ? FC_SHARDS : f === 'storefronts.mjs' ? 3 : f === 'plain-check.mjs' ? 4 : f === 'japan-signs.mjs' ? 8 : f === 'out-pieces.mjs' || f === 'trade-place.mjs' ? 4 : 0; // (the storefront check: every pack, in three parts)
  if (f === 'town-hall-walk.mjs') return ['small', 'medium', 'large'].map((z) => ({ name: `${f} [${z}]`, file: f, args: [z] })); // (a town hall of each size)
  if (!n) return [{ name: f, file: f, args: [] }];
  return Array.from({ length: n }, (_, k) => ({ name: `${f} [${k + 1}/${n}]`, file: f, args: ['--shard', `${k}/${n}`, ...(f === 'furniture-check.mjs' && flag('--all') ? ['--all'] : [])] }));
});
const timesFile = path.join(OUT, 'test-times.json');
let times = {};
try { times = JSON.parse(fs.readFileSync(timesFile, 'utf8')); } catch (e) { /* first run */ }
const queue = jobs.slice().sort((a, b) => (times[b.name] || 60) - (times[a.name] || 60));
console.log(`${tests.length} tests (${jobs.length} jobs), ${JOBS} at a time, ${chromeArgs ? 'GPU' : 'software'} drawing`);

const rows = [];
const T0 = Date.now();
const runOne = (job) => new Promise((resolve) => {
  const t0 = Date.now();
  const env = { ...process.env, MB_CHROME_ARGS: chromeArgs };
  delete env.MB_TEST_PORT;
  const p = spawn(process.execPath, [path.join(here, job.file), ...job.args], { cwd: here, env });
  let out = '';
  p.stdout.on('data', (d) => (out += d));
  p.stderr.on('data', (d) => (out += d));
  p.on('close', (code) => {
    const t = (Date.now() - t0) / 1000;
    console.log(`\n=== ${job.name}  (${t.toFixed(0)} s)\n${out.trimEnd()}`);
    rows.push([job.name, code === 0, t]);
    resolve();
  });
});
await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async () => {
  for (let j = queue.shift(); j; j = queue.shift()) await runOne(j);
}));

for (const [f, , t] of rows) times[f] = Math.round(t);
fs.writeFileSync(timesFile, JSON.stringify(times, null, 1));
rows.sort((a, b) => a[0].localeCompare(b[0]));
console.log('\n=== Summary');
for (const [f, ok, t] of rows) console.log(`${ok ? 'PASS' : 'FAIL'}  ${f.padEnd(28)} ${t.toFixed(0)} s`);
const bad = rows.filter((r) => !r[1]).length;
console.log(`\nwall clock ${((Date.now() - T0) / 60000).toFixed(1)} min`);
console.log(bad ? `\n${bad} of ${rows.length} FAILED` : `\nall ${rows.length} passed`);
process.exit(bad ? 1 : 0);
