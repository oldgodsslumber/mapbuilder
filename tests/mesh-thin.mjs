// The middle version of furniture (js/mesh-thin.js): far fewer triangles, nothing gone, never bigger than the piece itself.
//   node tests/mesh-thin.mjs [--all] [--shard k/n] [family ...]      (without --all: every fifth family, and the heaviest)
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.resolve(HERE, '..'), args = process.argv.slice(2);
const at = args.indexOf('--shard'), [k, n] = (at < 0 ? '0/1' : args[at + 1]).split('/').map(Number), want = args.filter((a, i) => !a.startsWith('--') && i !== at + 1 || (at < 0 && !a.startsWith('--')));
const ctx = { console, Math, JSON, Object, Array, Set, Map, Float32Array, Int16Array, Uint16Array, Uint8Array, Uint32Array, Int32Array };
ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
for (const f of JSON.parse(fs.readFileSync(path.join(HERE, 'furniture-check.mjs'), 'utf8').match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'))) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(path.join(APP, 'js/mesh-thin.js'), 'utf8'), ctx);
const F = ctx.MB.furnish, HEAVY = ['shopwall', 'shoptable', 'showcase', 'rodrack', 'bulkbins', 'delicase', 'arcadegear', 'wallcase', 'storerack', 'makeupwall', 'popfix', 'gamefix'];
const fams = (want.length ? want : args.includes('--all') ? F.list : F.list.filter((f, i) => i % 5 === 0 || HEAVY.includes(f))).filter((f, i) => i % n === k);
const box = (p) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i++) { const c = i % 3; if (p[i] < b[c]) b[c] = p[i]; if (p[i] > b[c + 3]) b[c + 3] = p[i]; } return b; };
const sums = { 0.003: [0, 0, 0], 0.006: [0, 0, 0] }, bad = [], most = [];
for (const f of fams) for (let r = 0; r < 3; r++) {
  const G = F.grouped(F.roll(f, 900 + r * 71), 0), was = box(G.pos), heavy = G.tris;
  for (const size of [0.003, 0.006]) {
    const t0 = performance.now(), T = ctx.MB.thin(G, size), ms = performance.now() - t0, now = box(T.pos), s = sums[size];
    s[0] += G.tris; s[1] += T.tris; s[2] += ms;
    const why = [];
    if (T.groups.length !== G.groups.length) why.push('a material is gone');
    for (let c = 0; c < 3; c++) { if (now[c] < was[c] - 1e-6 || now[c + 3] > was[c + 3] + 1e-6) why.push('it grew'); if (now[c] > was[c] + size * 3 || now[c + 3] < was[c + 3] - size * 3) why.push('it shrank by ' + Math.round(1e3 * Math.max(now[c] - was[c], was[c + 3] - now[c + 3])) + ' mm'); }
    for (const a of [T.pos, T.nrm, T.col, T.uv]) if (a.some((v) => !Number.isFinite(v))) why.push('a number that is none');
    if (T.groups.reduce((q, g) => q + g[1], 0) !== T.tris || T.pos.length !== T.tris * 9) why.push('groups and triangles disagree');
    if (why.length) bad.push(`${f} ${r} at ${size}: ${[...new Set(why)].join(', ')}`);
    if (size === 0.006 && !r) most.push([f, heavy, T.tris, Math.round(ms)]);
  }
}
for (const [s, [a, b, ms]] of Object.entries(sums)) console.log(`at ${s * 1000} mm: ${a} triangles to ${b} (${Math.round((b / a) * 100)}%), ${(ms / (fams.length * 3)).toFixed(1)} ms a piece`);
console.log(most.sort((a, b) => b[1] - a[1]).slice(0, 14).map((q) => q.join(' ')).join('\n'));
const share = sums[0.006][1] / sums[0.006][0];
const check = (what, ok, more) => { console.log((ok ? 'PASS ' : 'FAIL ') + what + (ok ? '' : '  -> ' + more)); if (!ok) process.exitCode = 1; };
check('nothing gone, nothing grown', !bad.length, bad.slice(0, 12).join('\n'));
check('well under two thirds of the triangles at the plainest', share < 0.62, share.toFixed(2));
console.log(process.exitCode ? 'mesh-thin: FAILED' : 'mesh-thin: ALL PASSED');
