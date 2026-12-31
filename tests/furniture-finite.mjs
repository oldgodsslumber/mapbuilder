// Every number a piece of furniture is made of is a number: a color code handed on raw drew pipes with no color at all.
//   node tests/furniture-finite.mjs [k/n] [rolls]
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.resolve(HERE, '..'), args = process.argv.slice(2);
const at = args.indexOf('--shard'), [k, n] = (at < 0 ? '0/1' : args[at + 1]).split('/').map(Number), want = args.filter((a, i) => !a.startsWith('--') && i !== at + 1 || (at < 0 && !a.startsWith('--')));
const ctx = { console, Math, JSON, Object, Array, Set, Map, Float32Array, Int16Array, Uint16Array, Uint8Array, Uint32Array, Int32Array };
ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
for (const f of JSON.parse(fs.readFileSync(path.join(HERE, 'furniture-check.mjs'), 'utf8').match(/for \(const f of (\[[^\]]*\])\)/)[1].replace(/'/g, '"'))) vm.runInContext(fs.readFileSync(path.join(APP, f), 'utf8'), ctx, { filename: f });
vm.runInContext(fs.readFileSync(path.join(APP, 'js/mesh-thin.js'), 'utf8'), ctx);
const F = ctx.MB.furnish, hit = new Map(); const [a, b] = (process.argv[2] || '0/1').split('/').map(Number);
for (const [i, f] of F.list.entries()) { if (i % b !== a) continue; for (let r = 0; r < +(process.argv[3] || 2); r++) { const sp = F.roll(f, 500 + r * 37); for (const lod of [0, 1]) { const G = F.grouped(sp, lod); for (const k of ['pos', 'nrm', 'col', 'uv']) if (G[k].some((v) => !Number.isFinite(v))) { const t = Math.floor(G[k].findIndex((v) => !Number.isFinite(v)) / (k === 'uv' ? 6 : 9)), m = (G.groups.find((g) => t >= g[0] && t < g[0] + g[1]) || [])[2]; hit.set([f, sp.kind || '', k, m, 'lod' + lod].join(' '), 1); } } } }
for (const h of hit.keys()) console.log('FAIL no number:', h); console.log(hit.size ? 'furniture-finite: FAILED' : 'furniture-finite: ALL PASSED'); process.exit(hit.size ? 1 : 0);
