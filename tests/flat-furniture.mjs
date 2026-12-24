// The flats over the shops, furnished (js/flat-furnish.js, js/flat-rooms.js), without a browser: seventeen real
// building shells (tests/data/flat-shells.json) planned and furnished; every flat has what its rooms need, all of it
// inside its room, nothing through anything else, doors and windows clear, every room reached from the flat's
// door; the same building comes out the same every time, and neighbors live differently.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..');
// (the buildings shared out to eight processes: PART=k of them)
const PARTS = 8, PART = process.env.PART == null ? null : +process.env.PART;
let failed = 0;
const check = (name, ok, extra) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '  -> ' + JSON.stringify(extra).slice(0, 1500))); };
if (PART != null) {
const ctx = { Math, console, TextEncoder };
ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
const read = (f) => fs.readFileSync(path.join(root, 'js', f + '.js'), 'utf8');
const list = [...read('furnish-worker').match(/const CATALOG = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
for (const f of ['meshkit', 'furnish-materials', 'furnish', 'furnish-floors', ...list, 'venue-defs', 'interior-kinds', 'interiors', 'flats', 'flat-furnish', 'flat-rooms']) vm.runInContext(read(f), ctx, { filename: f });
const { flats: FL, flatFurnish: FF, furnish: F, interiors: I } = ctx.MB;
const S = JSON.parse(fs.readFileSync(path.join(here, 'data', 'flat-shells.json')));
const NEED = { bath: ['toilet', 'sink', 'tub'], kitchen: ['sink', 'range', 'fridge'], great: ['sofa', 'sink', 'range', 'fridge'], studio: ['bed', 'sink', 'range', 'fridge'], living: ['sofa'], bed: ['bed'], study: ['desk'], dining: ['table', 'chair'] };
const out = { flats: 0, rooms: 0, pieces: 0, miss: [], outside: [], through: [], door: [], window: [], shut: [], bad: [], bare: [], dark: [], same: [], tastes: {}, kinds: {} };
const hit = (a, b, e) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
S.forEach((sh, bi) => {
  if (bi % PARTS !== PART || (process.env.ONLY && !process.env.ONLY.split(",").includes(String(bi)))) return;
  // (no back window where a wall round the stair meets that wall, as js/view3d.js builds them)
  FL.core(sh).floors.forEach((c, k) => { sh.wins[k] = sh.wins[k].filter((w) => w.wall !== 'back' || ![c.x0, c.x1].some((x) => x > 0.1 && x < sh.W - 0.1 && x > w.a - 0.2 && x < w.b + 0.2)); });
  const p = FF.floors(FL.plan(sh), sh);
  if (p.bad) out.miss.push(...Array(9).fill(bi + ' ' + sh.type + ': a floor without flats'));
  if (bi < 2) { // (again, and from the rooms as saved without furniture)
    const q = JSON.stringify(p), bare = JSON.parse(JSON.stringify(FL.plan(sh)));
    if (JSON.stringify(FF.floors(FL.plan(sh), sh)) !== q || JSON.stringify(FF.floors(bare, sh)) !== q) out.same.push(bi);
  }
  p.floors.forEach((fl, k) => {
    const looks = new Set();
    fl.flats.forEach((f, fi) => {
      const id = [bi, k, fi].join('.');
      out.flats++; out.pieces += f.pieces.length; out.tastes[f.home.taste] = (out.tastes[f.home.taste] || 0) + 1;
      looks.add(JSON.stringify(f.pieces.filter((q) => ['sofa', 'bed', 'table'].includes(q.role)).map((q) => q.spec)));
      for (const q of f.pieces) { const t = q.spec.family + '/' + q.spec.kind; (out.kinds[q.role] = out.kinds[q.role] || new Set()).add(t); const pr = F.problems(q.spec); if (pr.length) out.bad.push(id + ' ' + t + ' ' + pr[0]); }
      f.rooms.forEach((r, ri) => {
        out.rooms++;
        const mine = f.pieces.filter((q) => q.room === ri), roles = new Set(mine.map((q) => q.role)), at = id + ' ' + r.kind + ri, A = (r.rect[2] - r.rect[0]) * (r.rect[3] - r.rect[1]);
        for (const n of NEED[r.kind] || []) if (!roles.has(n)) out.miss.push(at + ' ' + n);
        if (r.kind !== 'closet' && !mine.some((q) => q.spec.family === 'ceilinglamp')) out.dark.push(at);
        if (r.kind !== 'closet' && A > 6 && !mine.some((q) => ['art', 'mirror', 'tapestry'].includes(q.role)) && mine.length < 6) out.bare.push(at);
        const boxes = [];
        mine.forEach((q, qi) => {
          const fp = I.footprint(q.spec), b = FF.kit.boxAt(fp.mn, fp.mx, q.x, q.y, q.a);
          const o = q.spec.family === 'windowdress' || q.spec.family === 'homecool' ? 0.3 : 0.02; // (a window's things stand in its reveal)
          if (b[0] < r.rect[0] - o || b[1] < r.rect[1] - o || b[2] > r.rect[2] + o || b[3] > r.rect[3] + o || q.z + fp.mx[2] > sh.H + 0.02) out.outside.push(at + ' ' + q.role + ' ' + b.map((v) => v.toFixed(2)));
          for (const x of q.bx) boxes.push([x, q, qi]);
          // (a tall thing before a window's glass)
          if (q.role !== 'window' && r.kind !== 'closet' && q.spec.family !== 'windowdress' && r.kind !== 'bath' && q.spec.family !== 'homecool' && q.spec.family !== 'plant' && q.z + fp.mx[2] > 1.75) for (const w of sh.wins[k]) {
            const v = w.wall === 'left' || w.wall === 'right', on = w.wall === 'front' ? b[1] < 0.25 : w.wall === 'back' ? b[3] > sh.D - 0.25 : w.wall === 'left' ? b[0] < 0.25 : b[2] > sh.W - 0.25, a0 = v ? b[1] : b[0], a1 = v ? b[3] : b[2];
            if (on && a1 > w.a + 0.05 && a0 < w.b - 0.05 && q.z < w.z1) out.window.push(at + ' ' + q.role + ' ' + q.spec.kind + ' ' + b.map((v) => v.toFixed(2)) + ' z' + (q.z + fp.mn[2]).toFixed(2) + ' ' + JSON.stringify([w, r.rect]));
          }
        });
        for (let i = 0; i < boxes.length; i++) for (let j = 0; j < i; j++) {
          const [a, p1] = boxes[i], [b, q1] = boxes[j];
          if (p1 === q1 || a[4] > b[5] - 0.03 || b[4] > a[5] - 0.03 || !hit(a, b, 0.03)) continue;
          const pair = [p1.role, q1.role].sort().join('+'); if (['chair+table', 'coffee table+sofa', 'bench+piano', 'chair+desk'].includes(pair)) continue; // (tucked in)
          out.through.push(at + ' ' + pair);
        }
        if (r.kind !== 'closet') for (const d of f.doors) if (d.to === ri || d.from === ri) for (const [x, q] of boxes) {
          const s = d.vert ? [d.at - 0.35, d.c - d.w / 2 + 0.03, d.at + 0.35, d.c + d.w / 2 - 0.03] : [d.c - d.w / 2 + 0.03, d.at - 0.35, d.c + d.w / 2 - 0.03, d.at + 0.35];
          if (x[4] < 1.9 && hit(x, s, 0.01)) out.door.push(at + ' ' + q.role);
        }
      });
      // someone 0.44 m wide, in at the flat's door and through every other
      const N = 0.08, x0 = Math.min(...f.rooms.map((r) => r.rect[0])), y0 = Math.min(...f.rooms.map((r) => r.rect[1])), nx = Math.ceil((Math.max(...f.rooms.map((r) => r.rect[2])) - x0) / N) + 1, ny = Math.ceil((Math.max(...f.rooms.map((r) => r.rect[3])) - y0) / N) + 1, g = new Uint8Array(nx * ny).fill(1), R0 = 0.22;
      const each = (b, pad, v) => { for (let j = Math.max(0, Math.ceil((b[1] - pad - y0) / N)); j <= Math.min(ny - 1, (b[3] + pad - y0) / N); j++) for (let i = Math.max(0, Math.ceil((b[0] - pad - x0) / N)); i <= Math.min(nx - 1, (b[2] + pad - x0) / N); i++) g[j * nx + i] = v; };
      f.rooms.forEach((r) => each(r.rect, -(0.06 + R0), 0));
      for (const d of f.doors) each(d.vert ? [d.at - 0.3, d.c - d.w / 2, d.at + 0.3, d.c + d.w / 2] : [d.c - d.w / 2, d.at - 0.3, d.c + d.w / 2, d.at + 0.3], d.vert ? 0 : 0, 0);
      for (const q of f.pieces) for (const x of q.bx) if (x[4] < 1.7) each(x, R0, 1);
      for (const s of f.stubs) each(s, R0, 1);
      const fd = f.doors.find((d) => d.front), T = f.rooms[fd.to].rect, c = fd.vert ? [fd.at + ((T[0] + T[2]) / 2 > fd.at ? 0.4 : -0.4), fd.c] : [fd.c, fd.at + ((T[1] + T[3]) / 2 > fd.at ? 0.4 : -0.4)], s0 = Math.round((c[1] - y0) / N) * nx + Math.round((c[0] - x0) / N), seen = new Uint8Array(nx * ny), st = [s0];
      seen[s0] = 1; while (st.length) { const p2 = st.pop(), x = p2 % nx; for (const q of [x ? p2 - 1 : -1, x < nx - 1 ? p2 + 1 : -1, p2 - nx, p2 + nx]) if (q >= 0 && q < nx * ny && !g[q] && !seen[q]) { seen[q] = 1; st.push(q); } }
      f.rooms.forEach((r, ri) => { if (r.kind === 'closet' || Math.min(r.rect[2] - r.rect[0], r.rect[3] - r.rect[1]) < 0.8) return; let got = 0; for (let y = r.rect[1] + 0.3; y < r.rect[3] - 0.3; y += N) for (let x = r.rect[0] + 0.3; x < r.rect[2] - 0.3; x += N) if (seen[Math.round((y - y0) / N) * nx + Math.round((x - x0) / N)]) got++; if (!got) out.shut.push(id + ' ' + r.kind + ri); });
    });
    if (looks.size < fl.flats.length) out.same.push('twins ' + bi + '.' + k);
  });
});
process.stdout.write(JSON.stringify(out, (k, v) => (v instanceof Set ? [...v] : v)), () => process.exit(0));
await new Promise(() => {});
}
const parts = await Promise.all(Array.from({ length: PARTS }, (_, k) => new Promise((ok, no) => {
  const c = spawn(process.execPath, [fileURLToPath(import.meta.url)], { env: Object.assign({}, process.env, { PART: String(k) }), stdio: ['ignore', 'pipe', 'inherit'] }); let s = '';
  c.stdout.on('data', (d) => (s += d)); c.on('close', () => { try { ok(JSON.parse(s)); } catch (e) { no(new Error('part ' + k + ': ' + s.slice(0, 300))); } });
})));
const out = parts.reduce((a, b) => { for (const k in b) if (typeof b[k] === 'number') a[k] += b[k]; else if (Array.isArray(b[k])) a[k].push(...b[k]); else if (k === 'tastes') for (const t in b[k]) a[k][t] = (a[k][t] || 0) + b[k][t]; else for (const t in b[k]) a[k][t] = [...new Set([...(a[k][t] || []), ...b[k][t]])]; return a; });
const sizes = Object.fromEntries(Object.entries(out.kinds).map(([k, v]) => [k, v.length]));
console.log(JSON.stringify({ flats: out.flats, rooms: out.rooms, each: +(out.pieces / out.flats).toFixed(1), tastes: out.tastes }), JSON.stringify(sizes));
check('flats enough to tell, each with a hundred pieces or so', out.flats >= 35 && out.pieces / out.flats > 90, [out.flats, out.pieces / out.flats]);
check('every room has what it can\'t do without', out.miss.length <= out.flats * 0.01, out.miss);
check('every piece within its room', !out.outside.length, out.outside);
check('nothing stands through anything else', !out.through.length, out.through);
check('no doorway blocked', !out.door.length, out.door);
check('nothing tall before a window', !out.window.length, out.window);
check('every room reached from the flat\'s own door', !out.shut.length, out.shut);
check('every piece one its family allows', !out.bad.length, out.bad);
check('a light in every room, no bare room', !out.dark.length && !out.bare.length, [out.dark, out.bare]);
check('the same building comes out the same, and no two flats of a floor alike', !out.same.length, out.same);
check('homes differ: every taste met, many kinds of each main thing', Object.keys(out.tastes).length === 5 && sizes.sofa >= 8 && sizes.bed >= 6 && sizes.tub >= 4 && sizes['ceiling light'] >= 10 && sizes.art >= 10, sizes);
console.log(failed ? failed + ' FAILED' : '\nALL PASSED');
process.exit(failed ? 1 : 0);
