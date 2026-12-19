// Runs every test (or the ones named: node run.mjs scooter people-base) one after another, then a summary.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { here } from './harness.mjs';

const all = fs.readdirSync(here).filter((f) => f.endsWith('.mjs') && !['harness.mjs', 'run.mjs', 'pack-review.mjs', 'rooms-sample.mjs', 'ext-light.mjs', 'ext-light-probe.mjs'].includes(f) && !f.startsWith('lib-')).sort(); // (lib-*.mjs: shared test code; pack-review.mjs, ext-light.mjs: review shots, ext-light-probe.mjs: light numbers, rooms-sample.mjs: a sample for mapbuilder-godot, run by hand)
const want = process.argv.slice(2);
const tests = want.length ? all.filter((f) => want.some((w) => f.startsWith(w))) : all;
const rows = [];
for (const f of tests) {
  console.log(`\n=== ${f}`);
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(here, f)], { cwd: here, stdio: 'inherit' });
  rows.push([f, r.status === 0, ((Date.now() - t0) / 1000).toFixed(0) + ' s']);
}
console.log('\n=== Summary');
for (const [f, ok, t] of rows) console.log(`${ok ? 'PASS' : 'FAIL'}  ${f.padEnd(28)} ${t}`);
const bad = rows.filter((r) => !r[1]).length;
console.log(bad ? `\n${bad} of ${rows.length} FAILED` : `\nall ${rows.length} passed`);
process.exit(bad ? 1 : 0);
