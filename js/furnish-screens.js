// Screens for the furniture catalog (INTERIORS_GUIDE.md section 6, family `screen`): flat panels from
// 32 to 100 inches (16:9) by mount, and a ceiling projector with its roll-down screen. Replaces
// walldecor's single `tv` in the recipes.
//   mount: wall (a low-profile bracket), tilt (a wall bracket, the set tipped 5-8 degrees down),
//   ceiling (a drop pole from a ceiling plate), corner (a swivel arm, the set turned 45 degrees to
//   face out of a corner), row (one rail carrying 2-4 sets side by side, over a back bar), videowall
//   (2x2 or 1x3 thin-bezel panels on rails), projector (a ceiling projector on a pole), rolldown
//   (a wall-mounted roll-down screen, pulled down, showing the picture).
//   content: what the screen shows, a picture of a few lit flat blocks on the glass (no words, no
//   logos, no brands; figures are seven-segment blocks): sports, menu, rates, queue, karaoke, news.
// Wall pieces have their back on the plane y = (their depth)/2, the wall, front toward -y, z = 0 at
// their lowest point (the set's bottom edge). Ceiling pieces (ceiling, projector) have their top on the
// plane z = h, the ceiling, z = 0 at their lowest point. Both set meta.wall (the mounting part is
// marked `wall`) and meta.mount, as js/furnish-decor.js does. Loads after js/furnish-equipment.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin, add, sub, scl } = K;
  const pick = F.pick;
  const WALL = F.WALL;

  // ---- sizes: a 16:9 set by its diagonal in inches (55: 1.22 x 0.69 m with its bezel)
  const IN = 0.0254, KW = 16 / Math.hypot(16, 9), KH = 9 / Math.hypot(16, 9);
  const setW = (inch) => inch * IN * KW + 0.004;
  const setH = (inch) => inch * IN * KH + 0.006;
  const setD = (inch) => Math.min(0.06, Math.max(0.038, 0.03 + 0.0003 * inch));
  const MOUNTS = ['wall', 'tilt', 'ceiling', 'corner', 'row', 'videowall', 'projector', 'rolldown'];
  const SIZE = { wall: [32, 100], tilt: [40, 85], ceiling: [40, 75], corner: [32, 65], row: [43, 65], videowall: [46, 55], projector: [80, 120], rolldown: [80, 120] };
  const ROWSIZE = { two: [43, 65], three: [43, 60], four: [43, 55] };
  const TILT = { wall: [0, 0], tilt: [5, 8], ceiling: [3, 8], corner: [0, 6], row: [3, 6], videowall: [0, 0], projector: [0, 0], rolldown: [0, 0] };
  const SETS = { row: ['two', 'three', 'four'], videowall: ['grid', 'strip'] };
  const COUNT = { one: 1, two: 2, three: 3, four: 4 };
  const CEIL = ['ceiling', 'projector'];

  // ---- a frame: o, then u across the screen, v up it, w out of its face (toward the viewer). phi
  // turns the set about z (0: facing -y), theta tips its top toward the viewer (the face looks down)
  function frameOf(o, phi, theta) {
    const c = Math.cos(phi), s = Math.sin(phi), ct = Math.cos(theta), st = Math.sin(theta);
    const u = [c, s, 0], wr = [s, -c, 0];
    return { o, u, v: [wr[0] * st, wr[1] * st, ct], w: [wr[0] * ct, wr[1] * ct, -st] };
  }
  const at = (fr, u, v, w) => add(add(add(fr.o, fr.u, u), fr.v, v), fr.w, w);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  // ---- the picture: blocks [u0, u1, v0, v1] on a screen sw x sh (u from -sw/2, v from 0 at its
  // bottom), each on a layer L (1 is on the glass, higher ones lie over lower ones; blocks of one
  // layer never overlap). k is a color, or g = [v0, v1, low color, high color] a gradient up the block.
  const SEG = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
  // a figure as seven segments that only touch (it reads as a number without being lettering)
  function digit(it, d, u0, v0, h, k, L) {
    const wd = h * 0.56, t = Math.max(0.0036, h * 0.17);
    const S = {
      a: [u0 + t, u0 + wd - t, v0 + h - t, v0 + h], b: [u0 + wd - t, u0 + wd, v0 + h / 2, v0 + h], c: [u0 + wd - t, u0 + wd, v0, v0 + h / 2],
      d: [u0 + t, u0 + wd - t, v0, v0 + t], e: [u0, u0 + t, v0, v0 + h / 2], f: [u0, u0 + t, v0 + h / 2, v0 + h], g: [u0 + t, u0 + wd - t, v0 + h / 2 - t / 2, v0 + h / 2 + t / 2],
    };
    for (const c of SEG[d]) it.push({ r: S[c], k, L });
    return wd;
  }
  // a string of figures ('4.25', '12 07') from u0; returns where it ends
  function figures(it, str, u0, v0, h, k, L) {
    h = Math.max(0.022, h);
    let u = u0;
    for (const ch of str) {
      if (ch === '.') { const t = Math.max(0.0036, h * 0.17); if (it) it.push({ r: [u, u + t, v0, v0 + t], k, L }); u += t + h * 0.14; }
      else if (ch === ' ') u += h * 0.35;
      else u += digit(it || [], +ch, u, v0, h, k, L) + h * 0.18;
    }
    return u - h * 0.18;
  }
  const figW = (str, h) => figures(null, str, 0, 0, h, 0, 1);
  const num = (R, n) => Array.from({ length: n }, () => Math.floor(R() * 10)).join('');

  const PICS = {
    sports(sw, sh, R, acc) {
      // a pitch seen from the stands: mown stripes, white lines, players, the crowd, a score bar
      const it = [], x0 = -sw / 2, fT = 0.78 * sh, t = Math.max(0.0036, sh * 0.007), P = (a, b, c, d, k, L) => it.push({ r: [a, b, c, d], k, L });
      const nb = 8;
      for (let i = 1; i < nb; i += 2) P(x0 + (i * sw) / nb, x0 + ((i + 1) * sw) / nb, 0, fT, 0x3f8a40, 1);
      P(x0, sw / 2, fT, sh, 0x2a2430, 1);
      // the boards round the pitch, then faces in the crowd, one per cell
      P(x0, sw / 2, fT, fT + Math.max(0.006, sh * 0.03), acc, 2);
      const cc = 18, cr = 3, cwid = sw / cc, ch = (sh - fT - sh * 0.04) / cr;
      for (let i = 0; i < cc; i++) for (let j = 0; j < cr; j++) {
        if (R() < 0.35) continue;
        const u = x0 + i * cwid + R() * cwid * 0.5, v = fT + sh * 0.035 + j * ch + R() * ch * 0.3;
        // (none under the score bar)
        if (u < x0 + sw * 0.45 && v + ch * 0.5 > sh * 0.87) continue;
        P(u, u + Math.max(0.0036, cwid * 0.35), v, v + Math.max(0.0036, ch * 0.5), pick([0xd8b090, 0x8a5a3a, 0xe8e0d0, 0xc83a32, 0x3a5aa8, 0xe8c040], R), 2);
      }
      // touchlines, halfway line, the two boxes, the spot
      const b0 = sh * 0.06, b1 = fT - sh * 0.06, pu = sw * 0.15, p0 = b0 + (b1 - b0) * 0.25, p1 = b0 + (b1 - b0) * 0.75;
      P(x0, sw / 2, b0, b0 + t, 0xe8f0e8, 2);
      P(x0, sw / 2, b1 - t, b1, 0xe8f0e8, 2);
      P(-t / 2, t / 2, b0 + t, b1 - t, 0xe8f0e8, 2);
      for (const sg of [-1, 1]) {
        const lx = sg * (sw / 2 - pu);
        P(lx - t / 2, lx + t / 2, p0, p1, 0xe8f0e8, 2);
        const a = sg < 0 ? x0 : lx + t / 2, b = sg < 0 ? lx - t / 2 : sw / 2;
        P(a, b, p0, p0 + t, 0xe8f0e8, 2);
        P(a, b, p1 - t, p1, 0xe8f0e8, 2);
      }
      // players (one per cell of a grid, two kits) and the ball
      const gx = 7, gy = 3, pw2 = Math.max(0.0036, sh * 0.014), ph2 = Math.max(0.006, sh * 0.04);
      for (let i = 0; i < gx; i++) for (let j = 0; j < gy; j++) {
        if (R() < 0.45) continue;
        const u = x0 + ((i + 0.25 + R() * 0.5) * sw) / gx, v = b0 + t * 2 + ((j + 0.2 + R() * 0.3) * (b1 - b0 - 4 * t)) / gy;
        P(u, u + pw2, v, v + ph2, (i + j) % 2 ? 0xd83a30 : 0x2a5ad0, 3);
      }
      const bu = sw * (R() - 0.5) * 0.4;
      P(bu, bu + pw2, b0 + (b1 - b0) * 0.45, b0 + (b1 - b0) * 0.45 + pw2, 0xffffff, 3);
      // the score bar, top left: two kit chips, the score, the clock
      const sv0 = sh * 0.885, sv1 = sh * 0.955, sb0 = x0 + sw * 0.03, hh = (sv1 - sv0) * 0.62, vv = sv0 + (sv1 - sv0) * 0.19;
      let u = sb0 + (sv1 - sv0) * 0.25;
      const chip = (k) => { P(u, u + hh * 0.5, vv, vv + hh, k, 4); u += hh * 0.5 + hh * 0.3; };
      chip(0xd83a30);
      u = figures(it, String(Math.floor(R() * 4)), u, vv, hh, 0xf4f4f0, 4) + hh * 0.5;
      u = figures(it, String(Math.floor(R() * 4)), u, vv, hh, 0xf4f4f0, 4) + hh * 0.3;
      chip(0x2a5ad0);
      u = figures(it, String(10 + Math.floor(R() * 80)), u + hh * 0.2, vv, hh, 0xe8c040, 4) + (sv1 - sv0) * 0.25;
      P(sb0, u, sv0, sv1, 0x101418, 3);
      return { base: 0x2c6e30, items: it };
    },
    menu(sw, sh, R, acc) {
      // a digital menu board: a colored header, three columns, each a photo over rows and prices
      const it = [], x0 = -sw / 2, P = (a, b, c, d, k, L) => it.push({ r: [a, b, c, d], k, L });
      P(x0, sw / 2, sh * 0.86, sh, acc, 1);
      P(x0 + sw * 0.04, x0 + sw * 0.3, sh * 0.9, sh * 0.955, 0xf8f4ea, 2);
      P(x0 + sw * 0.33, x0 + sw * 0.42, sh * 0.9, sh * 0.955, 0xf8d040, 2);
      const cw = sw / 3;
      for (let c = 0; c < 3; c++) {
        const cu0 = x0 + c * cw, a = cu0 + cw * 0.05, b = cu0 + cw * 0.95, pv0 = sh * 0.47, pv1 = sh * 0.82;
        P(a, b, pv0, pv1, pick([0xe8c890, 0x8a2a1e, 0x2a4a6a, 0xd8a050, 0x3a6a3a], R), 1);
        // the food in the photo: a burger, a cup or a carton of fries, in stacked blocks
        const mx = (a + b) / 2, fw = (b - a) * 0.5, fb = pv0 + (pv1 - pv0) * 0.12, fh = (pv1 - pv0) * 0.72;
        const kind = (c + Math.floor(R() * 3)) % 3;
        if (kind === 0) {
          const L5 = [[0.18, 0xd89a48, 0.92], [0.12, 0x5a2a14, 1], [0.06, 0xf0c030, 1.04], [0.08, 0x4a9a3a, 0.98], [0.3, 0xe0a050, 0.94]];
          let v = fb;
          for (const [f, k, s] of L5) { P(mx - (fw * s) / 2, mx + (fw * s) / 2, v, v + fh * f, k, 2); v += fh * f; }
        } else if (kind === 1) {
          P(mx - fw * 0.28, mx + fw * 0.28, fb, fb + fh * 0.72, pick([0xe83a30, 0xf4f0e8, 0x3a8ad8], R), 2);
          P(mx - fw * 0.32, mx + fw * 0.32, fb + fh * 0.72, fb + fh * 0.8, 0xf4f4f0, 2);
          P(mx + fw * 0.02, mx + fw * 0.02 + Math.max(0.0036, fw * 0.05), fb + fh * 0.8, fb + fh, 0xf4f4f0, 2);
        } else {
          P(mx - fw * 0.32, mx + fw * 0.32, fb, fb + fh * 0.55, 0xd02a22, 2);
          const n = 6, sw2 = (fw * 0.6) / n;
          for (let i = 0; i < n; i++) P(mx - fw * 0.3 + i * sw2, mx - fw * 0.3 + i * sw2 + Math.max(0.0036, sw2 * 0.6), fb + fh * 0.55, fb + fh * (0.75 + 0.2 * R()), 0xf0c848, 2);
        }
        // the rows: a dish (a strip) and its price (figures)
        const rh = sh * 0.085, lh = Math.max(0.0036, sh * 0.032);
        for (let r = 0; r < 4; r++) {
          const v = sh * 0.37 - r * rh;
          const price = 1 + Math.floor(R() * 12) + '.' + pick(['49', '99', '29', '79'], R), ph = Math.max(0.022, sh * 0.036), pw = figW(price, ph);
          const len = Math.min(cw * (0.35 + R() * 0.25), b - a - pw - cw * 0.08);
          P(a, a + len, v, v + lh, 0xece6da, 1);
          figures(it, price, b - pw, v - (ph - lh) / 2, ph, 0xf8d040, 1);
        }
      }
      return { base: 0x141518, items: it };
    },
    rates(sw, sh, R) {
      // a bank's rate board: a header with the time, column heads, rows of a label and two rates
      const it = [], x0 = -sw / 2, P = (a, b, c, d, k, L) => it.push({ r: [a, b, c, d], k, L });
      P(x0, sw / 2, sh * 0.84, sh, 0x1d5c9e, 1);
      P(x0 + sw * 0.04, x0 + sw * 0.34, sh * 0.895, sh * 0.945, 0xf4f6f8, 2);
      const th = Math.max(0.022, sh * 0.075), tm = String(10 + Math.floor(R() * 7)) + ' ' + pick(['00', '15', '30', '45'], R);
      figures(it, tm, sw / 2 - sw * 0.04 - figW(tm, th), sh * 0.92 - th / 2, th, 0xf4f6f8, 2);
      const hv = sh * 0.755, hh = Math.max(0.0036, sh * 0.026);
      P(x0 + sw * 0.04, x0 + sw * 0.2, hv, hv + hh, 0x8ab4e0, 1);
      P(x0 + sw * 0.52, x0 + sw * 0.64, hv, hv + hh, 0x8ab4e0, 1);
      P(x0 + sw * 0.76, x0 + sw * 0.88, hv, hv + hh, 0x8ab4e0, 1);
      const n = 5, rh = (sh * 0.68) / n;
      for (let r = 0; r < n; r++) {
        const v0 = sh * 0.72 - (r + 1) * rh, vm = v0 + rh / 2;
        if (r % 2 === 0) P(x0, sw / 2, v0 + rh * 0.08, v0 + rh * 0.92, 0x16375f, 1);
        const lh = Math.max(0.0036, rh * 0.22);
        P(x0 + sw * 0.04, x0 + sw * (0.18 + R() * 0.14), vm - lh / 2, vm + lh / 2, 0xeef2f6, 2);
        const fh = Math.max(0.022, rh * 0.46);
        figures(it, Math.floor(R() * 7) + '.' + num(R, 2), x0 + sw * 0.52, vm - fh / 2, fh, 0x6ee08a, 2);
        figures(it, Math.floor(R() * 7) + '.' + num(R, 2), x0 + sw * 0.76, vm - fh / 2, fh, 0xf0b030, 2);
      }
      return { base: 0x0b2240, items: it };
    },
    demo(sw, sh, R) {
      // a store's demo loop: a bright landscape (a sky, a sun, ridges stepping down to a lake)
      const it = [], x0 = -sw / 2, P = (a, b, c, d, k, L) => it.push({ r: [a, b, c, d], k, L });
      const sky = [0x3a8ad8, 0xf09048, 0x5aa8e8, 0x2a5aa8][Math.floor(R() * 4)];
      P(x0, sw / 2, sh * 0.45, sh, sky, 1);
      const su = x0 + sw * (0.15 + R() * 0.6), sr = sh * 0.08;
      P(su - sr, su + sr, sh * 0.72, sh * 0.72 + 2 * sr, 0xfff2c8, 2);
      const RIDGE = [0x2a6a5a, 0x3a8a4a, 0x1e4a3a];
      for (let k = 0; k < 3; k++) {
        const n = 6 + k * 2, top = sh * (0.62 - k * 0.07);
        for (let i = 0; i < n; i++) { const a = x0 + (sw * i) / n, h = top * (0.75 + 0.25 * R()); P(a, a + sw / n + 0.001, sh * 0.25, h, RIDGE[k], 2 + k); }
      }
      P(x0, sw / 2, 0, sh * 0.25, 0x2a7ab0, 5);
      return { base: 0x0c1216, items: it };
    },
    queue(sw, sh, R, acc) {
      // a queue display: the number now served, big in a colored panel; the next ones by counter
      const it = [], x0 = -sw / 2, P = (a, b, c, d, k, L) => it.push({ r: [a, b, c, d], k, L });
      const pa = x0 + sw * 0.03, pb = x0 + sw * 0.48;
      P(pa, pb, sh * 0.08, sh * 0.92, acc, 1);
      P(pa + sw * 0.05, pb - sw * 0.05, sh * 0.78, sh * 0.84, 0xf8f8f4, 2);
      const bh = sh * 0.38, big = num(R, 3), bw = figW(big, bh);
      figures(it, big, (pa + pb) / 2 - bw / 2, sh * 0.24, bh, 0xffffff, 2);
      const n = 4, rh = (sh * 0.84) / n;
      for (let r = 0; r < n; r++) {
        const v0 = sh * 0.92 - (r + 1) * rh, vm = v0 + rh / 2, fh = Math.max(0.022, rh * 0.46);
        if (r % 2 === 0) P(x0 + sw * 0.5, sw / 2 - sw * 0.02, v0 + rh * 0.06, v0 + rh * 0.94, 0x1a2830, 1);
        figures(it, num(R, 3), x0 + sw * 0.54, vm - fh / 2, fh, 0xf4f4f0, 2);
        P(x0 + sw * 0.75, x0 + sw * 0.81, vm - Math.max(0.0036, fh * 0.12), vm + Math.max(0.0036, fh * 0.12), 0x8a9aa8, 2);
        figures(it, String(1 + Math.floor(R() * 9)), x0 + sw * 0.86, vm - fh / 2, fh, 0xf0b030, 2);
      }
      return { base: 0x0c1216, items: it };
    },
    karaoke(sw, sh, R) {
      // a karaoke video: a sunset sky with hills and a sun, two lines of lyrics under it, the sung
      // part of the first line wiped in color
      const it = [], x0 = -sw / 2, P = (a, b, c, d, k, L) => it.push({ r: [a, b, c, d], k, L });
      const sv = sh * 0.32;
      it.push({ r: [x0, sw / 2, sv, sh], g: [sv, sh, pick([0xd8507a, 0xe07a3a, 0x3a8ab8], R), pick([0x1a1050, 0x241040, 0x0a2050], R)], L: 1 });
      let u = x0;
      while (u < sw / 2 - 1e-6) { const w = Math.min(sw / 2 - u, sw * (0.08 + R() * 0.12)); P(u, u + w, sv, sv + sh * (0.06 + R() * 0.16), 0x120a24, 2); u += w; }
      // the sun: a disc of horizontal slices
      const cu = sw * (R() - 0.5) * 0.5, cv = sh * 0.68, rr = sh * 0.09, ns = 6;
      for (let i = 0; i < ns; i++) { const v0 = cv - rr + (2 * rr * i) / ns, vm = v0 + rr / ns, hw = Math.sqrt(Math.max(0, rr * rr - (vm - cv) ** 2)); P(cu - hw, cu + hw, v0, v0 + (2 * rr) / ns, 0xf8d070, 2); }
      // the lyrics: words as blocks, the first line wiped up to the singer
      const wh = Math.max(0.0036, sh * 0.05), wipe = x0 + sw * (0.25 + R() * 0.4);
      for (const [v, ua, last] of [[sh * 0.17, x0 + sw * 0.08, sw / 2 - sw * 0.1], [sh * 0.07, x0 + sw * 0.18, sw / 2 - sw * 0.06]]) {
        let w0 = ua;
        while (w0 < last) {
          const w = Math.min(last - w0, sw * (0.04 + R() * 0.08));
          if (v > sh * 0.1 && w0 < wipe && w0 + w > wipe) { P(w0, wipe, v, v + wh, 0x38d8ff, 2); P(wipe, w0 + w, v, v + wh, 0xf4f4f4, 2); }
          else P(w0, w0 + w, v, v + wh, v > sh * 0.1 && w0 + w <= wipe ? 0x38d8ff : 0xf4f4f4, 2);
          w0 += w + sw * 0.022;
        }
      }
      // the count-in dots over the first line
      for (let i = 0; i < 4; i++) { const a = x0 + sw * 0.08 + i * sh * 0.035; P(a, a + Math.max(0.0036, sh * 0.018), sh * 0.25, sh * 0.25 + Math.max(0.0036, sh * 0.018), 0xf0b030, 2); }
      return { base: 0x0a0618, items: it };
    },
    news(sw, sh, R) {
      // a news channel: a city shot under a lower-third band, a clock box, a ticker, a live tag
      const it = [], x0 = -sw / 2, P = (a, b, c, d, k, L) => it.push({ r: [a, b, c, d], k, L });
      const gv = sh * 0.3, hv = sh * 0.4;
      it.push({ r: [x0, sw / 2, hv, sh], g: [hv, sh, 0xc8dcec, 0x5a8ac8], L: 1 });
      P(x0, sw / 2, gv, hv, 0x4a4c52, 1);
      let u = x0 + sw * 0.03;
      const bl = [];
      while (u < sw / 2 - sw * 0.05) { const w = Math.min(sw / 2 - sw * 0.03 - u, sw * (0.06 + R() * 0.08)); bl.push([u, u + w, hv - sh * 0.03 + sh * (0.12 + R() * 0.32)]); u += w; }
      for (const [a, b, top] of bl) {
        P(a, b, hv - sh * 0.03, top, pick([0x6a7484, 0x8a8e98, 0x4a5262, 0xa8a49a], R), 2);
        // windows on some of them
        if (R() < 0.6 && b - a > sh * 0.06) for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) {
          const wa = a + (b - a) * (0.2 + i * 0.4), wv = top - sh * (0.05 + j * 0.07);
          if (wv < hv) continue;
          P(wa, wa + Math.max(0.0036, (b - a) * 0.2), wv, wv + Math.max(0.0036, sh * 0.03), 0xf0e0a0, 3);
        }
      }
      // the lower third, its clock box, the ticker, the live tag and the corner bug
      P(x0 + sw * 0.04, sw / 2 - sw * 0.2, sh * 0.15, sh * 0.25, 0xb8202a, 1);
      P(x0 + sw * 0.07, sw / 2 - sw * 0.3, sh * 0.18, sh * 0.22, 0xf8f8f8, 2);
      P(sw / 2 - sw * 0.19, sw / 2 - sw * 0.04, sh * 0.15, sh * 0.25, 0xf4f4f4, 1);
      const ch = Math.max(0.022, sh * 0.06), ct = String(1 + Math.floor(R() * 12)) + ' ' + pick(['05', '20', '35', '50'], R);
      figures(it, ct, sw / 2 - sw * 0.115 - figW(ct, ch) / 2, sh * 0.2 - ch / 2, ch, 0x1a1a22, 2);
      P(x0, sw / 2, sh * 0.02, sh * 0.1, 0x1c1c26, 1);
      let tu = x0 + sw * 0.02;
      while (tu < sw / 2 - sw * 0.06) { const w = Math.min(sw / 2 - sw * 0.02 - tu, sw * (0.06 + R() * 0.12)); P(tu, tu + w, sh * 0.045, sh * 0.075, 0xe8e8ec, 2); tu += w + sw * 0.03; }
      P(x0 + sw * 0.04, x0 + sw * 0.1, sh * 0.88, sh * 0.93, 0xd82a2a, 2);
      P(sw / 2 - sw * 0.08, sw / 2 - sw * 0.04, sh * 0.87, sh * 0.94, 0xf4f4f4, 2);
      return { base: 0x0e1a30, items: it };
    },
  };

  F.family({
    id: 'screen', name: 'Screens', kind: 'screen',
    budget: (s) => {
      const n = s.mount === 'row' ? COUNT[s.sets] : s.mount === 'videowall' ? (s.sets === 'grid' ? 4 : 3) : 1;
      if (s.mount === 'projector') return { l0: 3000, l1: 400 };
      return { l0: 1800 + 3600 * n, l1: 300 + 240 * n };
    },
    slots: {
      mount: MOUNTS,
      // how many sets: one, or a back-bar row of two to four, or a video wall's 2x2 grid or 1x3 strip
      sets: ['one', 'two', 'three', 'four', 'grid', 'strip'],
      content: Object.keys(PICS),
    },
    dims: {
      // the diagonal in inches (a row: each set; a video wall: each panel; projector and roll-down:
      // the picture)
      size: (s) => (s.mount === 'row' ? ROWSIZE[s.sets] || ROWSIZE.two : SIZE[s.mount] || SIZE.wall),
      // degrees the set's top leans out from the wall (its face looks down)
      tilt: (s) => TILT[s.mount] || [0, 0],
      // the pole, ceiling plate to the tilt head (ceiling: long enough to clear the set's top half)
      drop: (s) => (s.mount === 'ceiling' ? [Math.ceil((setH(s.size || 75) / 2 + 0.12) * 1000) / 1000, 1.2] : s.mount === 'projector' ? [0.15, 0.6] : [0, 0]),
    },
    rules(s) {
      const out = [];
      if (s.mount !== undefined && s.sets !== undefined) {
        const want = SETS[s.mount] || ['one'];
        if (!want.includes(s.sets)) out.push(`a ${s.mount} mount takes ${want.join(' or ')}`);
      }
      return out;
    },
    bad: [{ mount: 'row', sets: 'one' }, { mount: 'wall', sets: 'grid' }, { mount: 'videowall', sets: 'two' }],
    styles: {
      sportsbar: { mount: ['tilt', 'ceiling', 'corner', 'row', 'videowall', 'wall', 'projector', 'rolldown'], content: ['sports', 'news'] },
      pub: { mount: ['tilt', 'wall', 'corner', 'row'], content: ['sports', 'news'], size: [40, 75] },
      diner: { mount: ['wall', 'tilt', 'corner', 'ceiling'], content: ['sports', 'news'], size: [32, 65] },
      fastfood: { mount: ['row', 'wall', 'videowall'], content: ['menu'], size: [43, 65] },
      cafe: { mount: ['row', 'wall'], content: ['menu'], size: [43, 55] },
      bank: { mount: ['wall', 'tilt', 'videowall', 'row'], content: ['rates', 'queue', 'news'], size: [32, 65] },
      // (an electronics store's TV wall, BIGBOX_PLAN.md: every set playing the demo loop)
      store: { mount: ['wall'], content: ['demo'], size: [43, 85] },
      laundromat: { mount: ['wall', 'tilt', 'ceiling', 'corner'], content: ['news', 'sports'], size: [32, 55] },
      snackbar: { mount: ['corner', 'wall', 'tilt'], content: ['karaoke'], size: [32, 55] },
      konbini: { mount: ['ceiling', 'wall'], content: ['menu', 'news'], size: [32, 50] },
    },
    palette(s, r) {
      return {
        body: pick([0x141416, 0x141416, 0x1c1c20, 0x26262a], r),
        metal: pick([0x1e1e22, 0x1e1e22, 0x2a2a2e, 0xc8ccd0], r),
        accent: pick([0xc8302a, 0xe07a1e, 0x2a8a4a, 0x2a5ab8, 0x8a2a8a], r),
        housing: pick([0xf0f0ec, 0xe8e8e4, 0x1e1e20], r),
        seed: Math.floor(r() * 1e9),
      };
    },
    details(s) {
      const tv = ['set', 'screen', 'pic'];
      switch (s.mount) {
        case 'wall': return ['plate', 'strap', ...tv];
        case 'tilt': return ['plate', 'arm', 'strap', ...tv];
        case 'ceiling': return ['canopy', 'pole', 'head', 'adapter', ...tv];
        case 'corner': return ['plate', 'arm', 'knuckle', 'adapter', ...tv];
        case 'row': return ['rail', 'arm', 'strap', ...tv];
        case 'videowall': return ['rail', ...tv];
        case 'projector': return ['canopy', 'pole', 'cradle', 'body', 'lens', 'vent'];
        default: return ['case', 'cap', 'cloth', 'border', 'image', 'pic', 'bar', 'pull'];
      }
    },
    build: (s, lod, m) => buildScreen(s, lod, m),
  });

  function buildScreen(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), R = F.rng(s.colors.seed | 0);
    const { box, lathe, rod } = T;
    const kBody = lin(s.colors.body), kM = lin(s.colors.metal), kDark = lin(0x1e1e20), kAl = lin(0xc4c8cc);
    const sharp = { as: { sharp: true } };
    const th = (s.tilt * Math.PI) / 180;

    // a sharp box in a frame, [u0, u1, v0, v1, w0, w1], cut in a grid so no face is a sliver; k a
    // color or a function of the local point (a gradient)
    function qbox(name, mat, fr, b, k, as) {
      m.as(name, mat, () => {
        // (L1: no thinner than 1 cm, grown back into what it lies on, so it needs no grid)
        if (!hi && b[5] - b[4] < 0.01) b = [b[0], b[1], b[2], b[3], b[5] - 0.01, b[5]];
        const L = [b[1] - b[0], b[3] - b[2], b[5] - b[4]], mn = Math.min(...L);
        const n = L.map((l) => Math.max(1, Math.ceil(l / ((hi ? 80 : 150) * mn))));
        const ax = [fr.u, fr.v, fr.w], col = typeof k === 'function' ? k : () => k;
        const cd = (a, i) => (i === n[a] ? b[2 * a + 1] : b[2 * a] + (L[a] * i) / n[a]);
        for (let a = 0; a < 3; a++) for (const sd of [0, 1]) {
          const p = (a + 1) % 3, q = (a + 2) % 3, nrm = scl(ax[a], sd ? 1 : -1);
          const pt = (i, j) => { const l = [0, 0, 0]; l[a] = b[2 * a + sd]; l[p] = cd(p, i); l[q] = cd(q, j); return l; };
          for (let i = 0; i < n[p]; i++) for (let j = 0; j < n[q]; j++) {
            // (every corner snapped just off the checker's 0.1 mm weld grid, so float noise never
            // splits one corner in two)
            const A = pt(i, j), B = pt(i + 1, j), C = pt(i + 1, j + 1), D = pt(i, j + 1), Wd = (l) => at(fr, l[0], l[1], l[2]).map((x) => (Math.round(x * 1e4) + 0.3) / 1e4);
            m.tri(Wd(A), Wd(B), Wd(C), nrm, col(A), undefined, undefined, undefined, col(B), col(C));
            m.tri(Wd(A), Wd(C), Wd(D), nrm, col(A), undefined, undefined, undefined, col(C), col(D));
          }
        }
      }, Object.assign({ joint: true, sharp: true }, as || {}));
    }
    // a rounded slab in a frame: the rectangle [u0, u1] x [v0, v1], from w0 to w1
    const oslab = (name, mat, fr, b, r, k, as) => m.as(name, mat, () => {
      const out = [[b[0], b[2]], [b[1], b[2]], [b[1], b[3]], [b[0], b[3]]];
      F.slab(m, fr, F.densify(out, hi ? 0.25 : Math.min(2.4, 150 * (b[5] - b[4]))), b[4], b[5], hi ? r : 0, k, { nE: hi ? 2 : 1, nT: 1 });
    }, Object.assign({ joint: true }, as || {}));
    // the 8 corners of a frame box, for working out where a set reaches
    const corners = (fr, b) => [0, 1].flatMap((i) => [2, 3].flatMap((j) => [4, 5].map((k) => at(fr, b[i], b[j], b[k]))));

    // the picture's blocks laid on a screen whose face is at w = sf: du, dv move the picture into the
    // frame, clip is the screen's rectangle there; one part per layer
    function lay(name, fr, pic, du, dv, clip, sf) {
      if (!hi) return;
      const rs = [];
      for (const it of pic.items) {
        // (each block drawn a hair inside its outline, more on each layer up, and inside the glass's
        // edge: blocks that meet never share an edge, and no two sides lie in one plane)
        const L = it.L, e = 0.00012 + 0.0006 * (L - 1), cl = 0.0006;
        const a = Math.max(it.r[0] + du, clip[0] + cl) + e, b = Math.min(it.r[1] + du, clip[1] - cl) - e, c = Math.max(it.r[2] + dv, clip[2] + cl) + e, d = Math.min(it.r[3] + dv, clip[3] - cl) - e;
        if (b - a < 0.0035 || d - c < 0.0035) continue;
        rs.push({ r: [a, b, c, d], L, it });
      }
      // (a side of one layer's block that happens to fall within half a millimeter of the same side
      // of another layer's block, where they overlap, is moved in 0.8 mm)
      for (let i = 0; i < rs.length; i++) for (let j = 0; j < i; j++) {
        const A = rs[i].r, B = rs[j].r;
        if (rs[i].L === rs[j].L) continue;
        for (let s2 = 0; s2 < 4; s2++) {
          const o = s2 < 2 ? [2, 3] : [0, 1];
          if (A[o[1]] < B[o[0]] || B[o[1]] < A[o[0]] || Math.abs(A[s2] - B[s2]) >= 0.0005) continue;
          A[s2] += s2 % 2 ? -0.0008 : 0.0008;
        }
      }
      for (const { r: [a, b, c, d], L, it } of rs) {
        if (b - a < 0.0035 || d - c < 0.0035) continue;
        const k = it.g ? ((g0, g1, lo, hi2) => (p) => mix(lo, hi2, Math.min(1, Math.max(0, (p[1] - dv - g0) / (g1 - g0)))))(it.g[0], it.g[1], lin(it.g[2]), lin(it.g[3])) : lin(it.k);
        qbox(name + '.' + L, 'screen', fr, [a, b, c, d, sf - 0.001 - 0.0006 * (L - 1), sf + 0.0024 + 0.0006 * (L - 1)], k);
      }
    }
    // one set in frame fr (o: the middle of its bottom edge at its back; w toward the viewer): the
    // back housing, the panel with its bezel, the glass, the picture, a lamp under the glass
    function tvSet(sfx, fr, W, H, Dp, o = {}) {
      const bs = o.bezel || 0.009, bb = o.bezel || 0.014, dh = Dp * (o.flat ? 0.5 : 0.55);
      const hu = o.flat ? 0.42 : 0.36, hv = o.flat ? 0.1 : 0.16;
      oslab('set' + sfx + '.back', 'plastic', fr, [-W * hu, W * hu, H * hv, H * (1 - hv), 0, dh], 0.008, kBody);
      oslab('set' + sfx, 'plastic', fr, [-W / 2, W / 2, 0, H, dh, Dp], o.flat ? 0.003 : 0.004, kBody);
      const sc = [-W / 2 + bs, W / 2 - bs, bb, H - bs];
      qbox('screen' + sfx, 'screen', fr, [...sc, Dp - 0.003, Dp + 0.001], lin(o.pic.base));
      if (!o.wall) lay('pic' + sfx, fr, o.pic, 0, bb, sc, Dp + 0.001);
      if (hi && !o.flat) qbox('set' + sfx + '.lamp', 'screen', fr, [-0.006, 0.006, 0.0045, 0.0085, Dp - 0.002, Dp + 0.0015], lin(0x3a4450));
      return sc;
    }
    const picFor = (sw, sh) => PICS[s.content](sw, sh, R, s.colors.accent);
    const probe = (sw, sh) => ({ name: 'diagonal (in)', size: 'size', value: Math.hypot(sw, sh) / IN, range: [30, 200] });
    const done = (o) => Object.assign({ wall: true, mount: 'wall', clearance: { front: 0, back: 0, side: 0 } }, o);

    const size = s.size, W = setW(size), H = setH(size), Dp = setD(size), vc = H / 2;
    const sw = W - 0.018, sh = H - 0.023;
    switch (s.mount) {
      case 'wall': {
        // a low-profile bracket: a plate on the wall, two straps on the set's back, the set 3 cm off
        const g = 0.03, yb = (g + Dp) / 2, fr = frameOf([0, yb - g, 0], 0, 0);
        tvSet('', fr, W, H, Dp, { pic: picFor(sw, sh) });
        const sx = Math.min(0.3, 0.3 * W), sl = Math.min(0.2, 0.3 * H);
        box('plate', 'powder', -sx - 0.04, sx + 0.04, yb - 0.008, yb, vc - Math.min(0.12, 0.2 * H), vc + Math.min(0.12, 0.2 * H), N(0.003, 0), kM, WALL);
        for (const [x, i] of [[-sx, 0], [sx, 1]]) box('strap.' + i, 'powder', x - 0.02, x + 0.02, yb - g, yb - 0.008, vc - sl, vc + sl, N(0.003, 0), kM);
        return done({ probes: [probe(sw, sh)], screen: { w: sw, h: sh, bottom: 0.014 } });
      }
      case 'tilt': case 'row': {
        // a tilting bracket: straps on the set's back, arms back to a wall plate (tilt) or to one
        // rail on the wall carrying every set (row)
        const row = s.mount === 'row', n = row ? COUNT[s.sets] : 1, gap = 0.06, rd = row ? 0.025 : 0.008;
        const g0 = rd + 0.04, Dt = g0 + H * Math.sin(th) + Dp * Math.cos(th), yb = Dt / 2;
        const oz = Dp * Math.sin(th), sx = Math.min(0.3, 0.3 * W), sl = Math.min(0.2, 0.3 * H);
        const zr = oz + vc * Math.cos(th);
        const arms = [];
        for (let i = 0; i < n; i++) {
          const cx = (i - (n - 1) / 2) * (W + gap), sfx = row ? '.' + i : '', fr = frameOf([cx, yb - g0, oz], 0, th);
          tvSet(sfx, fr, W, H, Dp, { pic: picFor(sw, sh) });
          for (const [x, j] of [[-sx, 0], [sx, 1]]) {
            oslab('strap' + sfx + '.' + j, 'powder', fr, [x - 0.02, x + 0.02, vc - sl, vc + sl, -0.012, 0], 0.003, kM);
            // the arms: level, from the plate or rail to the strap's back (two each on a plate, one on a rail)
            for (const z of row ? [zr] : [zr - sl + 0.04, zr + sl - 0.04]) {
              const v = (z - oz - 0.012 * Math.sin(th)) / Math.cos(th), Pb = at(fr, x, v, -0.012);
              rod('arm' + sfx + '.' + j + '.' + (z > zr ? 1 : 0), 'powder', [cx + x, yb - rd + 0.004, z], [cx + x, Pb[1] - 0.004, z], 0.009, kM, { n: N(10, 6) });
              arms.push(z);
            }
          }
        }
        if (row) {
          // (the rail runs 5 cm past the outermost arms, hidden behind the end sets)
          const Lr = (n - 1) * (W + gap) + 2 * sx + 0.1;
          box('rail', 'powder', -Lr / 2, Lr / 2, yb - rd, yb, zr - 0.04, zr + 0.04, N(0.004, 0), kM, WALL);
        } else {
          const z0 = Math.min(...arms) - 0.035, z1 = Math.max(...arms) + 0.035;
          box('plate', 'powder', -sx - 0.04, sx + 0.04, yb - rd, yb, z0, z1, N(0.003, 0), kM, WALL);
        }
        return done({ probes: [probe(sw, sh)], screen: { w: sw, h: sh, n, bottom: oz }, sets: n });
      }
      case 'ceiling': {
        // a drop pole: the ceiling plate, the pole, a tilt head, an adapter plate on the set's back
        const fr0 = frameOf([0, 0, 0], 0, th);
        const Kz = vc * Math.cos(th) + (0.06 + Dp) * Math.sin(th), Kp = [0, 0.04, Kz];
        const fr = Object.assign({}, fr0, { o: add(add(Kp, fr0.w, 0.06), fr0.v, -vc) });
        tvSet('', fr, W, H, Dp, { pic: picFor(sw, sh) });
        const aw = Math.min(0.2, 0.3 * W);
        oslab('adapter', 'powder', fr, [-aw, aw, vc - 0.12, vc + 0.12, -0.03, 0], 0.004, kM);
        lathe('head', 'powder', [-0.07, Kp[1], Kz], [1, 0, 0], [[0, 0.035], [0.14, 0.035]], N(16, 8), kM);
        const top = Kz + 0.035 + s.drop + 0.012;
        rod('pole', 'powder', [0, Kp[1], Kz + 0.02], [0, Kp[1], top - 0.009], 0.025, kM, { n: N(14, 8) });
        lathe('canopy', 'powder', [0, Kp[1], top - 0.012], [0, 0, 1], [[0, 0.08], [0.012, 0.08]], N(20, 8), kM, { as: { wall: true } });
        return done({ mount: 'ceiling', probes: [probe(sw, sh), { name: 'pole', size: 'drop', value: s.drop, range: [0.3, 1.2] }], screen: { w: sw, h: sh, bottom: 0 }, hang: top });
      }
      case 'corner': {
        // a swivel arm: a plate on the wall, two links with an elbow, an adapter on the set's back;
        // the set turned to face out of a corner on its +x side (its face toward -x, -y)
        const ph = -Math.PI / 4, f0 = frameOf([0, 0, 0], ph, th), base = scl(f0.v, -vc);
        const pts = corners(Object.assign({}, f0, { o: base }), [-W / 2, W / 2, 0, H, -0.03, Dp]);
        const maxY = Math.max(...pts.map((p) => p[1])), minY = Math.min(...pts.map((p) => p[1])), minZ = Math.min(...pts.map((p) => p[2]));
        const Dt = 0.05 + maxY - minY, yb = Dt / 2, P = [0, yb - 0.05 - maxY, -minZ];
        const fr = Object.assign({}, f0, { o: add(P, base) });
        tvSet('', fr, W, H, Dp, { pic: picFor(sw, sh) });
        oslab('adapter', 'powder', fr, [-0.15, 0.15, vc - 0.12, vc + 0.12, -0.03, 0], 0.004, kM);
        const Q = at(fr, 0, vc, -0.03), Qz = Q[2], A = [0, yb - 0.006, Qz], E = [(A[0] + Q[0]) / 2 + 0.12, (A[1] + Q[1]) / 2, Qz];
        box('plate', 'powder', -0.08, 0.08, yb - 0.01, yb, Qz - 0.15, Qz + 0.15, N(0.003, 0), kM, WALL);
        // (each link starts 12 mm from a knuckle's pin, inside it, and the knuckle on the plate sits
        // 4 mm into it)
        const K1 = [A[0], yb - 0.01 - 0.022, Qz], Q2 = at(fr, 0, vc, -0.024);
        const toward = (p, q, d) => add(p, K.unit(sub(q, p)), d);
        rod('arm.0', 'powder', toward(K1, E, 0.012), toward(E, K1, 0.012), 0.018, kM, { n: N(12, 6) });
        rod('arm.1', 'powder', toward(E, Q2, 0.012), Q2, 0.018, kM, { n: N(12, 6) });
        lathe('knuckle.0', 'powder', [E[0], E[1], Qz - 0.032], [0, 0, 1], [[0, 0.028], [0.064, 0.028]], N(14, 8), kM);
        lathe('knuckle.1', 'powder', [K1[0], K1[1], Qz - 0.032], [0, 0, 1], [[0, 0.026], [0.064, 0.026]], N(14, 8), kM);
        return done({ probes: [probe(sw, sh)], screen: { w: sw, h: sh, bottom: P[2] - vc * Math.cos(th), facing: 45 } });
      }
      case 'videowall': {
        // thin-bezel panels, 2x2 or 1x3, on rails across the wall; the picture runs across them all
        const cols = s.sets === 'grid' ? 2 : 3, rows = s.sets === 'grid' ? 2 : 1, gap = 0.001;
        const Wp = size * IN * KW + 0.004, Hp = size * IN * KH + 0.004, Dw = 0.055, g = 0.03, yb = (g + Dw) / 2;
        const Wt = cols * Wp + (cols - 1) * gap, Ht = rows * Hp + (rows - 1) * gap, pic = picFor(Wt, Ht);
        for (let r = 0; r < rows; r++) {
          const z0 = r * (Hp + gap);
          box('rail.' + r, 'aluminum', -Wt / 2 + 0.1, Wt / 2 - 0.1, yb - g, yb, z0 + Hp / 2 - 0.04, z0 + Hp / 2 + 0.04, N(0.004, 0), kAl, WALL);
          for (let c = 0; c < cols; c++) {
            const cx = -Wt / 2 + Wp / 2 + c * (Wp + gap), fr = frameOf([cx, yb - g, z0], 0, 0), sfx = '.' + (r * cols + c);
            const sc = tvSet(sfx, fr, Wp, Hp, Dw, { pic, flat: true, bezel: 0.002, wall: true });
            lay('pic' + sfx, fr, pic, -cx, -z0, sc, Dw + 0.001);
          }
        }
        return done({ probes: [probe(Wt, Ht)], screen: { w: Wt, h: Ht, bottom: 0.002, panels: cols * rows } });
      }
      case 'projector': {
        // a ceiling projector: the canopy, the pole, a cradle (a cross and hub) on the body's top, the
        // lens barrel off-center at the front, vent slots, a lamp on top
        const bw = 0.42, bd = 0.33, bh = 0.13, kP = lin(s.colors.housing);
        box('body', 'plastic', -bw / 2, bw / 2, -bd / 2, bd / 2, 0, bh, N(0.02, 0), kP);
        box('cradle.x', 'powder', -0.15, 0.15, -0.02, 0.02, bh - 0.001, bh + 0.01, N(0.003, 0), kM);
        box('cradle.y', 'powder', -0.02, 0.02, -0.12, 0.12, bh + 0.001, bh + 0.012, N(0.003, 0), kM);
        lathe('cradle.hub', 'powder', [0, 0, bh + 0.01], [0, 0, 1], [[0, 0.045], [0.035, 0.035]], N(16, 8), kM);
        const top = bh + 0.045 + s.drop + 0.012;
        rod('pole', 'powder', [0, 0, bh + 0.04], [0, 0, top - 0.009], 0.02, kM, { n: N(12, 6) });
        lathe('canopy', 'powder', [0, 0, top - 0.012], [0, 0, 1], [[0, 0.07], [0.012, 0.07]], N(20, 8), kM, { as: { wall: true } });
        const lx = 0.09, lz = bh / 2;
        lathe('lens', 'plastic', [lx, -bd / 2 + 0.01, lz], [0, -1, 0], [[0, 0.048], [0.035, 0.048], [0.042, 0.042]], N(20, 8), kDark);
        if (hi) {
          lathe('lens.glass', 'glass', [lx, -bd / 2 - 0.031, lz], [0, -1, 0], [[0, 0.034], [0.004, 0.032]], 16, lin(0x2a3a4a));
          for (let i = 0; i < 5; i++) box('vent.' + i, 'plastic', -bw / 2 + 0.04, -bw / 2 + 0.2, -bd / 2 - 0.003, -bd / 2 + 0.004, 0.03 + i * 0.016, 0.038 + i * 0.016, 0, kDark, sharp);
          box('body.lamp', 'screen', -0.12, -0.1, -bd / 2 + 0.04, -bd / 2 + 0.06, bh - 0.003, bh + 0.002, 0, lin(0x30c060), sharp);
        } else box('vent', 'plastic', -bw / 2 + 0.04, -bw / 2 + 0.2, -bd / 2 - 0.003, -bd / 2 + 0.004, 0.03, 0.102, 0, kDark, sharp);
        return done({ mount: 'ceiling', probes: [{ name: 'pole', size: 'drop', value: s.drop, range: [0.15, 0.6] }], hang: top, throws: size });
      }
      default: {
        // a roll-down screen, pulled down: the case on the wall with its end caps, the cloth with its
        // black borders round the picture, the weighted bar and its pull
        const iw = size * IN * KW, ih = size * IN * KH, fw = iw + 0.1, cw = fw + 0.1, yb = 0.045, yc = yb - 0.05;
        const zb = 0.045, c0 = zb + 0.012, i0 = c0 + 0.03, i1 = i0 + ih, c1 = i1 + 0.22, top = c1 - 0.01 + 0.09;
        const fr = frameOf([0, yc, 0], 0, 0);
        box('case', 'aluminum', -cw / 2, cw / 2, yb - 0.09, yb, top - 0.09, top, N(0.02, 0), kAl, WALL);
        for (const [x0, x1, i] of [[-cw / 2 - 0.012, -cw / 2 + 0.004, 0], [cw / 2 - 0.004, cw / 2 + 0.012, 1]]) box('cap.' + i, 'plastic', x0, x1, yb - 0.088, yb, top - 0.088, top - 0.002, N(0.004, 0), kDark, WALL);
        qbox('cloth', 'fabric', fr, [-fw / 2, fw / 2, c0, c1, -0.002, 0.002], lin(0xf2f2ee), { sharp: true });
        const pic = PICS[s.content](iw, ih, R, s.colors.accent);
        qbox('image', 'screen', fr, [-iw / 2, iw / 2, i0, i1, -0.001, 0.004], lin(pic.base));
        if (hi) {
          // (the borders stop 1 mm in from the cloth's edges and just under the case)
          const bt = c1 - 0.011, bo = fw / 2 - 0.001;
          for (const [a, b, c, d, i] of [[-bo, -iw / 2, c0 + 0.001, bt, 0], [iw / 2, bo, c0 + 0.001, bt, 1], [-iw / 2, iw / 2, i1, bt, 2], [-iw / 2, iw / 2, c0 + 0.001, i0, 3]]) qbox('border.' + i, 'fabric', fr, [a, b, c, d, 0.001, 0.004], kDark);
        } else qbox('border', 'fabric', fr, [-iw / 2, iw / 2, i1, c1 - 0.011, 0.001, 0.004], kDark);
        lay('pic', fr, pic, 0, i0, [-iw / 2, iw / 2, i0, i1], 0.004);
        box('bar', 'aluminum', -fw / 2 - 0.01, fw / 2 + 0.01, yc - 0.012, yc + 0.012, zb, zb + 0.025, N(0.008, 0), kAl);
        box('pull', 'fabric', -0.015, 0.015, yc - 0.002, yc + 0.002, 0, zb + 0.005, 0, kDark, sharp);
        return done({ probes: [probe(iw, ih)], screen: { w: iw, h: ih, bottom: i0 } });
      }
    }
  }
})();
