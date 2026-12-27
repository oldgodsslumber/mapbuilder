// The grounds of a place on the water (js/shore-carve.js), laid out on made-up shores: whatever the shore, what is
// laid out must hold together (L.check), stay on the lot, and come out the same every time. No browser.
import fs from 'node:fs';
for (const f of ['lot-rules', 'shore-carve']) (0, eval)(fs.readFileSync(new URL('../js/' + f + '.js', import.meta.url), 'utf8'));
const { shoreCarve: C } = globalThis.MB; let bad = 0; const check = (n, ok, more) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : '  -> ' + JSON.stringify(more))); };
// a shore `out` past the building's back, slanting by `slant`, waved by `wave`; the bank falls from the street's height
const shore = ({ out = 14, slant = 0, wave = 0, street = 4, slope = 0.25, low = 1.3, depth = 2, side = 1, land = 60 }) => {
  const h = (u, v) => { const e = 10 + out + slant * u + wave * Math.sin(u / 9), d = v - e; if (d > 0) return Math.max(-depth, -d * slope); const bank = Math.max(0, Math.min(1, (-v - 8) / 18)), inn = Math.min(1, -d / 4), near = side * u < 24 && v > -14 && v < 12 ? 1 : 0; return (low + (street - low) * Math.max(bank, near)) * inn; };
  const s = (x) => side * x, L = [[s(-34), -44], [s(24 + land), -44], [s(24 + land), 14 + out], [s(-34), 14 + out]];
  return { kind: 'yachtclub', h, lot: side > 0 ? L : L.reverse(), building: [[-22, -10, 22, 10]], porch: [[-22, 10, 22, 14]], door: [0, -13], steps: [0, 19.5], street: [[[-200, -50], [200, -50]]], half: 5.5 };
};
const cases = { plain: {}, 'near the water': { out: 9 }, slanting: { slant: 0.12 }, 'slanting the other way': { slant: -0.12 }, waved: { wave: 2 }, 'land on the low side': { side: -1 }, 'a steep shore': { slope: 0.6, depth: 4 }, 'a shallow shore': { slope: 0.08 }, 'a small lot': { land: 12 }, 'a high street': { street: 9 }, 'a low street': { street: 1.8 } };
for (const k in cases) for (const seed of [1, 2]) {
  const o = shore(cases[k]), p = C.carve(o, { seed }), q = seed === 1 ? C.carve(o, { seed }) : p; if (!p) { check(k + ' has water', false); break; }
  const wrong = p.problems.filter((t) => /overlap|too steep|nobody/.test(t)), out = p.areas.filter((a) => !['pier', 'gangway', 'float', 'launching ramp', 'hoist'].includes(a.kind)).filter((a) => a.rect[0] < Math.min(...o.lot.map((c) => c[0])) - 0.1 || a.rect[2] > Math.max(...o.lot.map((c) => c[0])) + 0.1).map((a) => a.kind);
  check(`${k}, ${seed}: ${p.areas.length} areas, ${p.stalls.length} stalls${p.problems.length ? ' (' + p.problems.join('; ') + ')' : ''}`, !wrong.length && !out.length && JSON.stringify(p) === JSON.stringify(q), { wrong, out });
}
const has = (p, k) => p.areas.some((a) => a.kind === k); { const p = C.carve(shore({}), { seed: 1 }); for (const k of ['pier', 'gangway', 'float', 'terrace', 'driveway', 'boat yard', 'launching ramp', 'front walk', 'signal mast']) check('an ordinary shore gets: ' + k, has(p, k), p.problems); check('stalls to park in', p.stalls.length >= 8, p.stalls.length); check('two accessible stalls', p.stalls.filter((s) => s.accessible).length === 2, p.stalls.length); }
check('no water, no harbor', C.carve({ ...shore({}), h: () => 3 }, { seed: 1 }) === null);
console.log(bad ? `\n${bad} FAILED` : '\nALL PASSED'); process.exit(bad ? 1 : 0);
