/* Lays out the outside of a place whose lot runs into the water, as areas (the rules: js/lot-rules.js
 * Q.SHORE, Q.WATERSIDE): a pier, gangway and float, a launching ramp and hoist by a boat yard, a terrace and a
 * walk along the harbor, parking, and a drive and steps down from the street.
 *   shoreCarve.side(o)            which way the water lies: 'back' | 'front' | 'left' | 'right' | null
 *   shoreCarve.carve(o, { seed }) { areas: [{ kind, rect, .. }], stalls, problems: [] }, or null: no water
 * o, in the building's own frame (u along it, v from its front to its back, the water out past the back):
 *   h(u, v) the ground over the water; lot [[u, v]..]; building [[u0, v0, u1, v1]..] its parts, its porches in
 *   `porch` (the same); door [u, v] the front door, steps [u, v] the foot of the porch's steps; street
 *   [[[u, v]..]..] the middle lines of the roads by the lot; half: half a road's width; kind.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = MB.lotRules, L = (MB.shoreCarve = {}), S = Q.SHORE, r2 = (v) => Math.round(v * 100) / 100;
  const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const over = (a, b, e = 0.01) => a[0] < b[2] - e && a[2] > b[0] + e && a[1] < b[3] - e && a[3] > b[1] + e;
  const G2 = (a, b, x, y) => { const X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y || 1))); return Math.hypot(a[0] + X * t - x, a[1] + Y * t - y); }; // (a point off a line)
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const box = (l) => [Math.min(...l.map((r) => r[0])), Math.min(...l.map((r) => r[1])), Math.max(...l.map((r) => r[2])), Math.max(...l.map((r) => r[3]))];
  L.side = (o) => {
    const B = box([...o.building, ...(o.porch || [])]), wet = (f) => { let n = 0; for (let i = 0; i < 12; i++) for (let j = 1; j <= 15; j++) { const [u, v] = f((i + 0.5) / 12, (j * S.near) / 15); if (o.h(u, v) < -S.tide) n++; } return n / 180; };
    const all = [['back', wet((t, d) => [B[0] + (B[2] - B[0]) * t, B[3] + d])], ['front', wet((t, d) => [B[0] + (B[2] - B[0]) * t, B[1] - d])], ['left', wet((t, d) => [B[0] - d, B[1] + (B[3] - B[1]) * t])], ['right', wet((t, d) => [B[2] + d, B[1] + (B[3] - B[1]) * t])]].sort((a, b) => b[1] - a[1]);
    return all[0][1] > 0.35 ? all[0][0] : null;
  };
  L.carve = (o, opt = {}) => {
    const K = Q.WATERSIDE[o.kind]; if (!K || L.side(o) !== 'back') return null;
    // (the open land beside the building is where the boats go: worked out with it on the high side, then turned over)
    const land = (s) => { let n = 0; const B = box(o.building); for (const p of grid(o.lot)) if (o.h(p[0], p[1]) > S.dry && (s > 0 ? p[0] > B[2] : p[0] < B[0])) n++; return n; };
    if (land(1) >= land(-1)) return one(o, K, opt);
    const t = (p) => [-p[0], p[1]], tr = (r) => [-r[2], r[1], -r[0], r[3]], q = one(Object.assign({}, o, { h: (u, v) => o.h(-u, v), lot: o.lot.map(t), building: o.building.map(tr), porch: (o.porch || []).map(tr), door: t(o.door), steps: o.steps && t(o.steps), street: o.street.map((l) => l.map(t)) }), K, opt);
    for (const a of q.areas) { a.rect = tr(a.rect); if (a.face) a.face = [-a.face[0] || 0, a.face[1]]; if (a.along === 'u') [a.from, a.to] = [a.to, a.from]; } for (const s of q.stalls) { s.rect = tr(s.rect); if (s.face[0]) s.face = [-s.face[0], 0]; if (s.stripe) s.stripe = tr(s.stripe); }
    return q;
  };
  const grid = (poly) => { const us = poly.map((p) => p[0]), vs = poly.map((p) => p[1]), out = []; for (let u = Math.ceil(Math.min(...us)); u <= Math.max(...us); u++) for (let v = Math.ceil(Math.min(...vs)); v <= Math.max(...vs); v++) if (inPoly(poly, u, v)) out.push([u, v]); return out; };

  function one(o, K, opt) {
    const rnd = rng((opt.seed | 0) * 7919 + 23), B = box([...o.building, ...(o.porch || [])]), solid = [...o.building, ...(o.porch || [])], areas = [], stalls = [], problems = [], h = o.h;
    const add = (kind, rect, more) => { const a = Object.assign({ kind, rect: rect.map(r2) }, more); areas.push(a); return a; };
    for (const r of o.building) add('building', r); for (const r of o.porch || []) add('porch', r);
    // what each meter of the lot is: dry land to build on (0), or not (1), counted up so any rectangle is quick to ask of
    const us = o.lot.map((p) => p[0]), vs = o.lot.map((p) => p[1]), U0 = Math.floor(Math.min(...us)), V0 = Math.floor(Math.min(...vs)), W = Math.ceil(Math.max(...us)) - U0, D = Math.ceil(Math.max(...vs)) - V0, sum = Array.from({ length: W + 1 }, () => new Int32Array(D + 1));
    for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) { const u = U0 + i + 0.5, v = V0 + j + 0.5, bad = !inPoly(o.lot, u, v) || h(u, v) < S.dry || solid.some((r) => u > r[0] - 0.8 && u < r[2] + 0.8 && v > r[1] - 0.8 && v < r[3] + 0.8); sum[i + 1][j + 1] = (bad ? 1 : 0) + sum[i][j + 1] + sum[i + 1][j] - sum[i][j]; }
    const bad = (r) => { const a = Math.floor(r[0] - U0), b = Math.floor(r[1] - V0), c = Math.ceil(r[2] - U0), d = Math.ceil(r[3] - V0); if (a < 0 || b < 0 || c > W || d > D) return 1e6; return sum[c][d] - sum[a][d] - sum[c][b] + sum[a][b]; };
    const fall = (r) => { let lo = 1e9, hi = -1e9; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const z = h(r[0] + ((r[2] - r[0]) * i) / 4, r[1] + ((r[3] - r[1]) * j) / 4); lo = Math.min(lo, z); hi = Math.max(hi, z); if (hi - lo > S.FLAT) return 99; } return hi - lo; };
    const ok = (r, l = []) => bad(r) === 0 && fall(r) <= S.FLAT && !l.some((q) => q && over(r, q));
    // the edge of the dry land out from the building at u, and how far out the bottom is `deep` under for good
    const edge = (u) => { let v = Math.max(B[1], ...o.building.filter((r) => u > r[0] && u < r[2]).map((r) => r[3])); while (v < B[3] + 60 && [0, 1, 2, 3, 4].some((k) => h(u, v + k) > 0)) v += 0.5; return v; };
    const deep = (u, half, from, d, on) => { for (let v = from; v < from + S.PIER.most; v += 0.5) { let good = true; for (let a = -half; a <= half && good; a += 1.5) for (let k = 0; k <= on && good; k += 1.5) if (h(u + a, v + k) > -d) good = false; if (good) return v; } return null; };
    const steps = o.steps || [(B[0] + B[2]) / 2, B[3]];
    // ---- the pier: straight out from the porch steps, or as near them as the shore allows
    let pier = null;
    if (K.pier) {
      const P = S.PIER; let best = null;
      for (let u = B[0] + 3; u <= B[2] - 3; u += 0.5) { const e = edge(u), f = deep(u, S.FLOAT.l / 2, e + P.least + S.GANG.l * 0.9, P.float + S.tide, S.FLOAT.room); if (f == null || !inPoly(o.lot, u, e - 3)) continue; const out = Math.max(P.least, f - S.GANG.l * 0.9 - e), v = Math.abs(u - steps[0]) * 1.2 + out + Math.max(0, steps[1] - e + 5) * 4; if (!best || v < best.v) best = { v, u, e, out }; }
      if (!best) problems.push('no water deep enough for a float within reach of a pier'); else {
        const { u, e, out } = best, end = e + out; pier = add('pier', [u - P.w / 2, e - 2, u + P.w / 2, end], { z: r2(Math.min(P.deck, Math.max(1.3, h(u, e - 2) + 0.2))) }); pier.u = u; pier.shore = e;
        add('gangway', [u - S.GANG.w / 2, end, u + S.GANG.w / 2, end + S.GANG.l * 0.95], { from: pier.z, to: 0.5 }); const f0 = end + S.GANG.l * 0.95 - 1.2; areas[areas.length - 1].rect[3] = r2(f0); add('float', [u - S.FLOAT.l / 2, f0, u + S.FLOAT.l / 2, f0 + S.FLOAT.w]);
      }
    }
    // ---- the boats' side: the ramp and its yard, the parking and the drive down, chosen together
    const A = Q.STALL, ends = [], road = (u, from) => { let best = null; for (const l of o.street) for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1]; if ((a[0] - u) * (b[0] - u) > 0 || a[0] === b[0]) continue; const v = a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]); if (v < from && (!best || v > best.mid)) best = { mid: v }; } if (best) { best.edge = best.mid; while (best.edge < from && o.street.some((l) => l.some((a, i) => i + 1 < l.length && G2(a, l[i + 1], u, best.edge) < (o.half || 4.5)))) best.edge += 0.25; } return best; };
    let got = null; const uMax = Math.max(...us);
    const ramps = []; for (let u = B[2] + 4; u + S.RAMP.w < uMax; u += 2) {
      const R = S.RAMP, c = u + R.w / 2, e = Math.min(edge(u), edge(c), edge(u + R.w)), t0 = h(c, e - 5); let top = t0; for (let v = e - 5; v < e + 9; v += 1) for (const t of [0, 0.5, 1]) { const z = h(u + R.w * t, v); if (z > top && z < t0 + 0.25) top = z; } if (top < S.dry || (pier && u - pier.u < R.apart)) continue;
      const head = e - 5; let crest = head; // (level till its slope runs clear of the ground)
      for (; crest < head + 14; crest += 0.5) { let clear = true; for (let v = head; v < e + 14 && clear; v += 1) for (const t of [0, 0.5, 1]) if (h(u + R.w * t, v) > top - Math.max(0, v - crest) * R.slope + 0.08) clear = false; if (clear) break; } if (crest >= head + 14) continue;
      const foot = crest + (top + R.foot + S.tide) / R.slope; if (h(c, foot) > -R.foot || h(u, foot) > -R.foot + 0.3 || h(u + R.w, foot) > -R.foot + 0.3) continue;
      if (!ok([u, head - R.back, u + R.w, head])) continue; let yard = null;
      for (let w = S.YARD.w[1]; w >= S.YARD.w[0]; w -= 2) for (let d = S.YARD.d[1]; d >= S.YARD.d[0]; d -= 1) for (let a = u + R.w - w; a <= u; a += 2) { if (a < B[2] + 1.2 + S.WALK) continue; // (room for the harbor walk past the building)
        const y = [a, head - d, a + w, head]; if ((!yard || w * d > yard.m2) && ok(y)) yard = { r: y, m2: w * d }; }
      if (yard) ramps.push({ r: [u, head, u + R.w, foot], crest, top, yard: yard.r, m2: yard.m2 });
    }
    ramps.sort((a, b) => b.m2 - a.m2); if (K.ramp && !ramps.length) problems.push('no shore a launching ramp and a boat yard fit on');
    for (const q of [...ramps.slice(0, 14), { yard: null, m2: 0 }]) for (let d = q.yard ? q.yard[3] - q.yard[1] : 0; d >= (q.yard ? S.YARD.d[0] : 0); d -= 2) { const yard = q.yard && [q.yard[0], q.yard[3] - d, q.yard[2], q.yard[3]];
      if (!yard && got) break; // (parking with no yard, where no yard leaves room for it)
      for (let du = B[2] + 6; du < uMax - 3; du += 2) {
        const w = Q.CUT.two / 2 - 0.4; const st = road(du, B[3]); if (!st) continue; const sv = st.edge, z0 = h(du, st.mid);
        for (let av = sv + 6; av < (yard ? yard[1] : B[3]) - A.aisle / 2; av += 1) {
          // (an aisle from the drive toward the building, stalls down both sides of it)
          const z1 = h(du, av), run = av - A.aisle / 2 - sv, grade = Math.abs(z0 - z1) / run; if (grade > S.GRADE) continue; if (got && K.stalls[1] * 4 + (yard ? (yard[2] - yard[0]) * d * 0.16 : 0) - grade * 120 + 3 <= got.v) continue; // (can't be better than the one it has)
          const drive = [du - w, sv, du + w, av + A.aisle / 2]; let far = null; /* (widened toward the building till the land gives out) */ for (let u = B[2] + 1.2 + Math.ceil(du - w - A.w * 3 - B[2] - 1.2) - 1; u >= B[2] + 1.2 - 0.01; u -= 1) { if (!ok([u, av - A.aisle / 2, du + w, av + A.aisle / 2], [yard])) break; if (ok([u - Q.BINS.d, av - Q.BINS.w / 2, u, av + Q.BINS.w / 2], [yard])) far = u; } if (far == null) continue;
          let off = false, own = false; for (let v = sv + 1.5; v < drive[3]; v += 1) { const y = [du - w, du + w].every((u) => inPoly(o.lot, u, v)); own = own || y; if (!y && (own || v > sv + 9)) off = true; } if (off) continue; // (on its own land all the way, once past the street's verge)
          if (drive[1] < sv || o.building.some((r) => over(drive, r))) continue;
          const rows = [[av - A.aisle / 2 - A.d, av - A.aisle / 2, -1], [av + A.aisle / 2, av + A.aisle / 2 + A.d, 1]].map(([a, b, f]) => { const l = []; for (let u = far; u + A.w <= du + (f > 0 ? w : -w); u += A.w) if (ok([u, a, u + A.w, b], [yard, f > 0 ? [du - w, a, du + w, b] : null])) l.push({ rect: [u, a, u + A.w, b], face: [0, f] }); return l; });
          // (and past the drive on the other side, where there is the land)
          let past = du + w; for (const [k, a, b, f] of [[0, av - A.aisle / 2 - A.d, av - A.aisle / 2, -1], [1, av + A.aisle / 2, av + A.aisle / 2 + A.d, 1]]) for (let u = du + w + 0.3; u + A.w < uMax; u += A.w) { if (!ok([u, a, u + A.w, b], [yard]) || !ok([du + w, av - A.aisle / 2, u + A.w, av + A.aisle / 2], [yard])) break; rows[k].push({ rect: [u, a, u + A.w, b], face: [0, f] }); past = Math.max(past, u + A.w); }
          const n = rows[0].length + rows[1].length; if (n < K.stalls[0]) continue;
          // (on through to the yard from the end of the aisle)
          const on = yard ? [du - w, av + A.aisle / 2, du + w, yard[1]] : null; if (on && on[3] > on[1] && (du - w < yard[0] - 0.01 || du + w > yard[2] + 0.01 || (on[3] - on[1] > 1 && !ok(on)))) continue;
          const v = Math.min(n, K.stalls[1]) * 4 + (yard ? (yard[2] - yard[0]) * d * 0.16 : 0) - grade * 120 - Math.abs(far - B[2]) * 0.8 + rnd() * 3; if (!got || v > got.v) got = { past, v, q, yard, drive, rows, far, av, on, z0, z1, grade, du, sv };
        }
      }
    }
    if (!got) problems.push('no way down for cars to a level place to park'); else {
      const { q, drive, rows, far, av } = got; let { yard, on } = got; if (yard && yard[1] - av - A.aisle / 2 < 2) (yard = [yard[0], av + A.aisle / 2, yard[2], yard[3]]), (on = null); // (no sliver of grass between the two)
      add('driveway', [drive[0], drive[1], drive[2], av - A.aisle / 2], { from: got.z0, to: got.z1, grade: r2(got.grade) }); add('aisle', [far, av - A.aisle / 2, got.past, av + A.aisle / 2]);
      if (on && on[3] - on[1] > 0.05) add('aisle', on); if (yard) { add('boat yard', yard); add('launching ramp', q.r, { from: q.top, to: -S.RAMP.foot - S.tide, crest: r2(q.crest) }); }
      // (the nearest stalls to the front door are the accessible ones, a striped floor between the two)
      const all = rows.flat().sort((a, b) => a.rect[0] - b.rect[0]), first = rows.map((l) => l).sort((a, b) => (a[0] ? a[0].rect[0] : 1e9) - (b[0] ? b[0].rect[0] : 1e9))[0]; let take = all.slice(0);
      if (first.length > 4) { const u = first[0].rect[0], [a, b] = [first[0].rect[1], first[0].rect[3]], AC = Q.ACCESS, s = [u + AC.w, a, u + AC.w + AC.side, b], end = u + 2 * AC.w + AC.side; take = take.filter((x) => !(first.includes(x) && x.rect[0] < end - 0.01)); for (const e of [u, u + AC.w + AC.side]) stalls.push({ rect: [e, a, e + AC.w, b].map(r2), face: first[0].face, accessible: true, stripe: s.map(r2) }); }
      while (take.length > K.stalls[1]) take.pop(); for (const s of take) stalls.push({ rect: s.rect.map(r2), face: s.face }); for (const f of [-1, 1]) for (const e of [-1, 1]) { const m = stalls.filter((s) => s.face[1] === f && Math.sign(s.rect[0] - got.du) === e).map((s) => s.rect); if (m.length) add('parking', box(m)); }
      if (yard) {
        const [y0, y1, y2, y3] = yard, R = S.RACK, rv = q.r, taken = areas.filter((x) => !['boat yard', 'building'].includes(x.kind)).map((x) => x.rect);
        // the hoist: a wall out to deep water beside the ramp, on the side that has the yard behind it
        if (K.hoist) { const H = S.HOIST; let best = null; for (let u = y0; u + H.w <= y2 + 0.01; u += 0.5) { const r0 = [u, y3, u + H.w, 0], e = edge(u + H.w / 2); let f = null; for (let v = e - 1; v < e + 14; v += 0.5) if ([0, 0.5, 1].every((t) => h(u + H.w * t, v + 1.5) < -H.deep - S.tide)) { f = v; break; } if (f == null) continue; r0[3] = f; const gap = Math.max(rv[0] - r0[2], r0[0] - rv[2]); if (gap < 1.5) continue; const v = gap + (f - y3) * 0.5; if (!best || v < best.v) best = { v, r: r0 }; } if (best) add('hoist', best.r, { deep: r2(-h((best.r[0] + best.r[2]) / 2, best.r[3] + 1.5)) }); else problems.push('no wall by the boat yard with water enough for a hoist'); }
        // the racks: along an edge of the yard nothing opens through, never across the ramp or the way in
        if (K.racks) { const sides = [[[y2 - R.d, y1, y2, y3], [-1, 0]], [[y0, y1, y0 + R.d, y3], [1, 0]]]; let n = 0; for (const [r, face] of sides) { const c = [r[0] - 0.8, r[1], r[2] + 0.8, r[3]]; if (over(c, [rv[0], rv[1] - 12, rv[2], rv[3]]) || (on && over(c, [on[0], on[1], on[2], y3])) || (got.du - 4 < r[2] && got.du + 4 > r[0])) continue; add('dinghy racks', [r[0], r[1] + 0.5, r[2], r[3] - 1.5], { face }); n++; } if (!n) { const lo = [y0, y1, Math.min(rv[0], got.du - 4) - 1, y1 + R.d], hi = [Math.max(rv[2], got.du + 4) + 1, y1, y2, y1 + R.d], r = hi[2] - hi[0] > lo[2] - lo[0] ? hi : lo; if (r[2] - r[0] >= 4) add('dinghy racks', r, { face: [0, 1] }); else problems.push('no edge of the boat yard for dinghy racks'); } }
      }
    }
    // ---- on foot: from the street, from the cars, and along the harbor
    // (a walk along u, with a flight of steps where the ground climbs: [the rise, in steps of S.STEP])
    const climb = (r) => { const m = (r[1] + r[3]) / 2, rise = h(r[0], m) - h(r[2], m); if (Math.abs(rise) < 0.7) return add('side walk', r); let a = null, b = null; for (let u = r[0]; u + 0.5 <= r[2]; u += 0.5) if (Math.abs(h(u + 0.5, m) - h(u, m)) > 0.06) { a = a == null ? u : a; b = u + 0.5; } const n = Math.ceil(Math.abs(rise) / S.STEP), l = Math.max(b - a, n * 0.3); a = Math.min(a, r[2] - l); if (a < r[0]) { problems.push('no room for steps up from the parking'); return null; } if (a > r[0] + 0.2) add('side walk', [r[0], r[1], a, r[3]]); else a = r[0]; if (a + l < r[2] - 0.2) add('side walk', [a + l, r[1], r[2], r[3]]); else b = r[2] - a; return add('steps', [a, r[1], Math.min(r[2], a + l), r[3]], { along: 'u', from: r2(h(a, m)), to: r2(h(a + l, m)), n }); };
    const hit = () => areas.map((a) => a.rect), door = o.door, W2 = S.WALK / 2;
    { const st = road(door[0], door[1]); if (st) { const top = st.edge, z0 = h(door[0], top), z1 = h(door[0], door[1] - 2), drop = Math.abs(z0 - z1); let v = top, a = null, b = null; for (; v < door[1]; v += 0.5) if (Math.abs(h(door[0], v + 1) - h(door[0], v)) > 0.1) { a = a == null ? v : a; b = v + 1; } if (drop > 0.6 && a != null) { const n = Math.ceil(drop / S.STEP); const l = Math.max(b - a, n * 0.3), b1 = Math.min(a + l, door[1] - 2.3); a = Math.max(top, b1 - l); /* (done before the side walk joins) */ add('steps', [door[0] - 1.2, a, door[0] + 1.2, b1], { from: r2(h(door[0], a)), to: r2(z1), n }); if (a - top > 0.3) add('path', [door[0] - W2, top, door[0] + W2, a]); } const from = areas.find((x) => x.kind === 'steps'); add('front walk', [door[0] - W2, from ? from.rect[3] : top, door[0] + W2, door[1]]); (areas.find((x) => x.kind === 'path') || from || areas[areas.length - 1]).street = 1; } }
    if (got) { const a = got.far, v = Math.max(got.av - W2, B[1]), dv = door[1] - 1.2; // (from the end of the aisle to the front door)
      const lo = Math.min(dv - W2, got.av - W2), B0 = o.building.filter((r) => r[2] > door[0]).map((r) => r[1]), vv = Math.min(dv, Math.min(...B0) - 1.4); climb([door[0] + W2, vv - W2, a, vv + W2]); if (vv + W2 < got.av - A.aisle / 2 + 0.8) add('side walk', [a - S.WALK, vv + W2, a, got.av - Q.BINS.w / 2 - 0.05]); else if (vv - W2 > got.av + A.aisle / 2 - 0.8) add('side walk', [a - S.WALK, got.av + Q.BINS.w / 2 + 0.05, a, vv - W2]); }
    if (pier) {
      const T = S.TERRACE.w / 2, t = pier.rect[1], out = (a, b) => Math.max(...solid.filter((r) => r[0] < b && r[2] > a).map((r) => r[3])), t0 = Math.min(steps[0], pier.u) - T, t1 = Math.max(steps[0], pier.u) + T, tv = out(t0, t1) + 0.1; if (K.terrace) add('terrace', [t0, tv, t1, Math.max(t, tv + 3)]);
      const y = areas.find((x) => x.kind === 'boat yard'), te = areas.find((x) => x.kind === 'terrace');
      if (y && te) { const v = out(te.rect[2], B[2] + 1) + 0.6 + W2, u1 = y.rect[0], near = v > y.rect[1] + W2 && v < y.rect[3] - W2; const far = v > y.rect[3] && [v - W2, v + W2].every((c) => h(u1 - 0.2, c) > S.dry && h(u1 - S.WALK, c) > S.dry), turn = near || far ? u1 : B[2] + 1 + S.WALK; add('harbor walk', [te.rect[2], v - W2, turn, v + W2]); if (far) add('harbor walk', [u1 - S.WALK, y.rect[3] - S.WALK + 0.4, u1, v - W2]); else if (!near) { const m = Math.min(y.rect[3] - W2 - 0.2, v - 2 * W2); add('harbor walk', [turn - S.WALK, m - W2, turn, v - W2]); if (u1 > turn + 0.3) add('harbor walk', [turn, m - W2, u1, m + W2]); } }
      // (no cars, no yard: the way to the water is a walk round the end of the building)
      if (te && !got) { const E = B[2] + 1.2 + S.WALK, v = out(te.rect[2], B[2] + 1) + 0.6 + W2, f = Math.min(door[1] - 1.2, Math.min(...o.building.filter((r) => r[2] > door[0]).map((r) => r[1])) - 1.4); add('side walk', [door[0] + W2, f - W2, E, f + W2]); add('side walk', [E - S.WALK, f + W2, E, v - W2]); add('harbor walk', [te.rect[2], v - W2, E, v + W2]); }
      if (te && got && !y) { const E = Math.max(got.far, B[2] + 1.2 + S.WALK), low = E > got.far + 0.01, v = out(te.rect[2], B[2] + 1) + 0.6 + W2, b = Q.BINS.w / 2 + 0.05, up = areas.find((x) => x.kind === 'side walk' && Math.abs(x.rect[2] - E) < 0.05 && x.rect[3] > got.av - b - 0.1 && x.rect[3] < got.av), meet = up && v - W2 > up.rect[1] && v + W2 < up.rect[3]; add('harbor walk', [te.rect[2], v - W2, meet ? E - S.WALK : E, v + W2]); const t0 = Math.max(low ? got.av + A.aisle / 2 : got.av + b, ...stalls.map((s) => s.rect).filter((s) => s[0] < E && s[2] > E - S.WALK && s[1] > got.av).map((s) => s[3])); if (!meet && v - W2 > t0) add('harbor walk', [E - S.WALK, t0, E, v - W2]); }
      // (racks along the edge of the yard the walk comes in by leave it a way through)
      for (const k of areas.filter((x) => x.kind === 'dinghy racks')) for (const w of areas.filter((x) => x.kind === 'harbor walk')) { const q = k.rect, e = w.rect; if (!over([q[0] - 1, q[1], q[2] + 1, q[3]], [e[0], e[1] - 0.4, e[2], e[3] + 0.4])) continue; if (q[2] - q[0] > q[3] - q[1]) continue; const lo = [q[0], q[1], q[2], e[1] - 0.4], hi = [q[0], e[3] + 0.4, q[2], q[3]], best = lo[3] - lo[1] > hi[3] - hi[1] ? lo : hi; k.rect = best.map(r2); }
      // ---- the mast: on the lawn between the porch and the water, off to the side of the pier with more of it
      if (K.mast) { let best = null; for (let u = B[0]; u <= B[2]; u += 1) { const e = edge(u); for (let v = B[3] + 4; v <= e - 2.5; v += 1) { if (h(u, v) < S.dry + 0.3 || hit().some((r) => over([u - 3.2, v - 1, u + 3.2, v + 1], r))) continue; const c = -Math.abs(Math.abs(u - pier.u) - 20) + Math.min(e - v, 6) * 0.8 + (v - B[3]) * 0.6; if (!best || c > best.c) best = { c, u, v }; } } if (best) add('signal mast', [best.u - 0.6, best.v - 0.6, best.u + 0.6, best.v + 0.6]); else problems.push('no lawn by the water for the mast'); }
    }
    // ---- the race committee's hut: between the harbor walk and the water, its door on the walk (none where there is no room)
    if (K.hut && pier) { const H = S.HUT; let best = null; for (const { rect: w } of areas.filter((x) => x.kind === 'harbor walk' && x.rect[2] - x.rect[0] > H.w + 2)) for (let u = w[0] + 1; u + H.w < w[2] - 1; u += 0.5) { const r = [u, w[3] + 0.1, u + H.w, w[3] + 0.1 + H.d], e = Math.min(edge(u), edge(u + H.w)); if (e - r[3] < 0.8 || Math.min(h(r[0], r[3]), h(r[2], r[3])) < S.dry || !ok(r, hit())) continue; const c = -Math.abs(Math.abs(u + H.w / 2 - pier.u) - H.off) - Math.max(0, e - r[3] - 4) * 0.5; if (!best || c > best.c) best = { c, r }; } if (best) add('race hut', best.r); }
    // ---- dumpsters: off the aisle at the building's end, a truck straight at them
    if (got) { const { w, d } = Q.BINS, u = got.far; let best = null; for (const [r, face] of [[[u - d, got.av - w / 2, u, got.av + w / 2], [1, 0]], ...stalls.filter((s) => !s.accessible).slice(-4).map((s) => [[got.past, got.av - w / 2, got.past + d, got.av + w / 2], [-1, 0]])]) if (!best && ok(r, hit())) best = { r, face }; if (best) add('dumpsters', best.r, { face: best.face }); else problems.push('no place a truck can get straight at the dumpsters'); }
    const out = { areas, stalls, problems, pier: pier && { u: pier.u, shore: pier.shore } }; problems.push(...L.check(out)); return out;
  }

  // ---- what must be true of it, however it was come by ------------------------------------------------------
  const FLOOR = new Set(['terrace', 'boat yard', 'pier', 'harbor walk', 'front walk', 'side walk', 'path', 'steps', 'gangway', 'float', 'aisle', 'driveway', 'launching ramp', 'hoist', 'parking']);
  L.check = (p) => {
    const out = [], A = p.areas, of = (k) => A.filter((a) => a.kind === k), may = (a, b) => ['boat yard|dinghy racks', 'pier|terrace', 'porch|terrace', 'building|porch', 'porch|porch', 'building|building', 'aisle|driveway'].includes([a, b].sort().join('|'));
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) if (over(A[i].rect, A[j].rect, 0.06) && !may(A[i].kind, A[j].kind)) out.push(`the ${A[i].kind} and the ${A[j].kind} overlap`);
    const touch = (a, b) => over([a[0] - 0.4, a[1] - 0.4, a[2] + 0.4, a[3] + 0.4], b), F = A.filter((a) => FLOOR.has(a.kind)), seen = new Set(F.filter((a) => a.kind === 'driveway' || a.street)); let n = -1; while (n !== seen.size) { n = seen.size; for (const a of F) if (!seen.has(a) && [...seen].some((b) => touch(a.rect, b.rect))) seen.add(a); }
    for (const a of F) if (!seen.has(a)) out.push(`nobody can get to the ${a.kind}`);
    for (const d of of('driveway')) if (d.grade > S.GRADE + 0.005) out.push('the driveway is too steep'); const g0 = of('gangway')[0]; if (g0 && (g0.from - g0.to + S.tide) / (g0.rect[3] - g0.rect[1]) > 1 / 3) out.push('the gangway is too steep at low water');
    return [...new Set(out)];
  };
})(typeof window !== 'undefined' ? window : globalThis);
