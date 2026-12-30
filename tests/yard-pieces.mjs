// Do the things that stand outdoors at factories, utilities, docks and trades hold up to someone walking round them?
//   node tests/yard-pieces.mjs [piece ...] [--shard k/n] [--json] [--rank]      Node only; six shares run side by side without --shard
// This is for what is seen from further off. Near by, a yard's pieces are furniture (js/furnish-*.js) and pass its checks.
// The same marks as tests/plain-check.mjs (furniture, seen from a meter), measured from 2 meters: what lies further off, up a
// tank or across a basin, counts as small as it looks from there. Every kind is built as plans really have it, its middle
// and its largest, in each of its four looks. Then: four looks that differ, nothing through another thing, nothing in the air, no
// two surfaces in one place, no writing.
import fs from 'node:fs'; import path from 'node:path'; import { execFile } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { createHash } from 'node:crypto';
import { build, faults } from './lib-yard.mjs';
const me = fileURLToPath(import.meta.url), here = path.dirname(me), args = process.argv.slice(2), flag = (n) => args.includes(n), val = (n) => (flag(n) ? args[args.indexOf(n) + 1] : null), want = args.filter((a, i) => !a.startsWith('--') && !['--shard', '--collect'].includes(args[i - 1]));
const N = 6, run = (a) => new Promise((ok) => execFile(process.execPath, [me, ...a], { maxBuffer: 1 << 28 }, (e, s, err) => ok(e && !s ? [JSON.stringify({ t: 'share ' + a.join(' '), bad: [String(err).slice(-300)] })] : s.split('\n').filter((l) => l.startsWith('{'))))), all = async (f) => (await Promise.all(Array.from({ length: N }, (_, k) => run(f(k))))).flat().map((s) => JSON.parse(s));
// what the plans of every type put out, by kind (a few places each); kept in tests/out until the files that say so change
const JS = path.join(here, '..', 'js'), SRC = fs.readdirSync(JS).filter((f) => /^(factory|utility|industry|trade|dock|ware)-|^(furniture|defaults)\.js/.test(f)).sort(), KEEP = path.join(here, 'out', 'yard-props.json'), print = createHash('md5').update(SRC.map((f) => fs.readFileSync(path.join(JS, f), 'utf8')).join('')).digest('hex');
if (flag('--collect')) {
  const { app, street } = await import('./app-node.mjs'), { MB } = await app(), T0 = MB.doc.newWorld('w').styleLibrary.buildingTypes, [k, n] = val('--collect').split('/').map(Number);
  for (const id of [...new Set(['tradeRules', 'factoryRules', 'utilityRules'].flatMap((r) => Object.keys((MB[r] || {}).TYPES || {})))].filter((_, i) => i % n === k)) { const T = T0.find((q) => q.id === id); if (T) for (const [b] of street(MB, id, T.fills[0], 4)) for (const o of (MB.furniture.yard(b) || {}).props || []) if (MB.trade3d.has(o.t)) console.log(JSON.stringify(Object.assign({}, o, { u: 0, v: 0 }))); }
  process.exit(0);
}
let have = fs.existsSync(KEEP) ? JSON.parse(fs.readFileSync(KEEP, 'utf8')) : {};
if (have.print !== print && !(have.print && flag('--shard'))) { const l = await all((k) => ['--collect', `${k}/${N}`]); have = { print, props: l }; fs.mkdirSync(path.dirname(KEEP), { recursive: true }); fs.writeFileSync(KEEP, JSON.stringify(have)); }
const sh = val('--shard');
if (!sh && !want.length) { // (side by side)
  const l = (await all((k) => ['--json', '--shard', `${k}/${N}`])).sort((a, b) => (a.t < b.t ? -1 : 1)); if (flag('--json')) l.forEach((o) => console.log(JSON.stringify(o))); else tell(l); process.exit(l.some((o) => o.bad.length && !o.old) ? 1 : 0);
}
const { app } = await import('./app-node.mjs'), { judge, weak, shapes } = await import('./plain-check.mjs'), { MB } = await app(), K = {}; for (const o of have.props) (K[o.t] = K[o.t] || []).push(o); for (const [t, w, len, h0, h1, color] of [['firewood', 2.6, 1.2, 1.1, 1.7, '#9a7a55'], ['barrels', 2.7, 1.5, 0.9, 2.1, '#8a5f38'], ['staves', 1.5, 1.5, 1.4, 2.4, '#b09468']]) if (MB.trade3d.has(t) && !K[t]) K[t] = [0, 1, 2, 3].flatMap((look) => [h0, h1].map((h, i) => ({ t, w, len, h, color, look, seed: 11 + look * 7 + i }))); // (few places have these: the sizes js/trade-yard.js gives them)
const AROUND = 2, [s0, sn] = (sh || '0/1').split('/').map(Number), MAIN = /^[uf]-/, out = [];
const SAY = { blank: (r) => `${(r.blank * AROUND).toFixed(1)} m with nothing on it`, bare: (r) => `${r.bareN} bare blocks, ${Math.round(r.bare * 100)}% of it`, lines: (r) => `${r.lines.toFixed(1)} m of edges per m² (needs 9)`, boxy: (r) => `${Math.round(r.boxy * 100)}% square-on, ${r.small} small parts`, stiff: () => 'stiff cloth' };
Object.keys(K).sort().forEach((t, q) => {
  if (want.length ? !want.includes(t) : q % sn !== s0) return;
  const vol = (o) => o.w * o.len * o.h, l = K[t].sort((a, b) => vol(a) - vol(b)), bad = [], marks = [], looks = [], mid = l[l.length >> 1];
  const M = Math.max(4, ...l.map((o) => (o.look || 0) + 1)); for (let look = 0; look < M; look++) { const own = l.filter((o) => (o.look || 0) === look), L = own.length ? own : l, list = [L[L.length >> 1], L[L.length - 1]]; let worst = null;
    for (const [i, o] of list.entries()) { if (i && vol(o) < vol(list[0]) * 1.1) continue; const p = Object.assign({ seed: 5 }, o, { look }), m = build(MB, p); if (!m.count) { bad.push(`look ${look}: nothing drawn`); continue; }
      const r = judge(m, {}, AROUND), w = weak(r), sum = Object.values(w).reduce((a, v) => a + v, 0); if (!worst || sum > worst.sum) worst = { look, sum: Math.round(sum * 100) / 100, w, r, size: [o.w, o.len, o.h] };
      if (!i) { for (const [k, s] of faults(m, shapes(m))) bad.push(`look ${look}: ${s}`); if (m.other.length) bad.push(`look ${look}: draws ${m.other.join(', ')}`); if (m.inside) bad.push(`look ${look}: ${m.inside} boxes inside out`); } }
    if (worst) { marks.push(worst); if (worst.sum) bad.push(`look ${look} (${worst.size.join(' x ')} m): ${Object.keys(worst.w).map((k) => SAY[k](worst.r)).join('; ')}`); }
    const m = build(MB, Object.assign({ seed: 5 }, mid, { look, color: '#8a9296' })), S = shapes(m); looks.push(new Map()); for (const s of S.L) { const k = s.d.map((v) => Math.round(v * 20)).join(), v = Math.max(1e-6, s.d[0] * s.d[1]); looks[look].set(k, (looks[look].get(k) || 0) + v); } }
  // looks alike when most of what is there, by size, is the same shapes
  const sum = (a) => [...a.values()].reduce((x, v) => x + v, 0), same = (a, b) => { let n = 0; for (const [k, v] of a) n += Math.min(v, b.get(k) || 0); return (2 * n) / (sum(a) + sum(b)); };
  const twins = []; for (let i = 0; i < M; i++) for (let j = i + 1; j < M; j++) if (same(looks[i], looks[j]) > 0.75) twins.push(`${i}=${j}`); if (twins.length) bad.push('looks alike: ' + twins.join(' '));
  out.push({ t, n: l.length, old: false, bad, sum: Math.round(marks.reduce((a, r) => a + r.sum, 0) * 100) / 100, marks: marks.map((x) => ({ look: x.look, sum: x.sum, blank: +(x.r.blank * AROUND).toFixed(2), lines: +x.r.lines.toFixed(1), boxy: +x.r.boxy.toFixed(2), small: x.r.small })) });
});
function tell(l) { for (const o of l) { console.log(o.bad.length ? (o.old ? 'weak' : 'FAIL') : 'ok  ', o.t.padEnd(12), o.bad.length ? '' : 'four looks'); for (const b of o.bad) console.log('       ' + b); } const f = l.filter((o) => o.bad.length && !o.old).length; console.log(`${l.length} kinds of piece`); console.log(f ? f + ' FAILED' : 'ALL PASSED'); }
if (flag('--json')) out.forEach((o) => console.log(JSON.stringify(o))); else tell(out); process.exit(out.some((o) => o.bad.length && !o.old) ? 1 : 0);
