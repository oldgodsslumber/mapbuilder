// Fitted parts for custom vehicles: accessories that measure the body and fit themselves to it,
// the way a car designer's "fixtures" do. A roof rack spans the roof whatever its length, a bull
// bar stands in front of the bumper at the lamps' height, side steps run between the wheel
// openings, a spoiler sits on the boot lid (or the roof's back edge on a hatchback). Change the
// body and every fitted part follows.
//
// A fitted part is a design part with kind 'fit': {kind: 'fit', fit: <id>, style, role, pos, size,
// rot, mirror}. pos is an offset in metres from where the part fits, size a scale ([1, 1, 1] =
// as fitted), rot a turn about the fitting point; a part that comes in pairs (side steps, fog
// lamps) is built on the driver's side and mirrored like any mirrored part.
//
// Local frame matches vehicles.js: x across (+x = driver's side), y up, z forward, metres.
(function () {
  const MB = window.MB;
  const F = (MB.vehicleFits = {});
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---- primitives, in vehicle coordinates, pushed as [a, b, c, role] ----------------------------
  function box(out, cx, cy, cz, hx, hy, hz, role) {
    const v = [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz], [-hx, hy, -hz], [hx, hy, -hz], [hx, hy, hz], [-hx, hy, hz]].map((p) => [p[0] + cx, p[1] + cy, p[2] + cz]);
    const q = (a, b, c, d) => out.push(v[a], v[b], v[c], role, v[a], v[c], v[d], role);
    q(4, 5, 6, 7); q(3, 2, 1, 0); q(0, 1, 5, 4); q(1, 2, 6, 5); q(2, 3, 7, 6); q(3, 0, 4, 7);
  }
  // a block whose top slopes along z: full height at the front (front = true) or at the back
  function wedge(out, cx, cy, cz, hx, hy, hz, role, front) {
    const s = front ? 1 : -1, yb = cy - hy, yt = cy + hy, zt = cz + s * hz, zl = cz - s * hz;
    const v = [[cx - hx, yb, zl], [cx + hx, yb, zl], [cx + hx, yb, zt], [cx - hx, yb, zt], [cx - hx, yt, zt], [cx + hx, yt, zt]];
    out.push(v[0], v[1], v[2], role, v[0], v[2], v[3], role); // bottom
    out.push(v[3], v[2], v[5], role, v[3], v[5], v[4], role); // tall end
    out.push(v[0], v[4], v[5], role, v[0], v[5], v[1], role); // slope
    out.push(v[0], v[3], v[4], role, v[1], v[5], v[2], role); // sides
  }
  // a round bar from p to q, radius r (closed ends)
  function tube(out, p, q, r, role, seg) {
    seg = seg || 8;
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d) || 1e-6, n = d.map((c) => c / l);
    const t = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let a = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
    const al = Math.hypot(...a); a = a.map((c) => c / al);
    const b = [n[1] * a[2] - n[2] * a[1], n[2] * a[0] - n[0] * a[2], n[0] * a[1] - n[1] * a[0]];
    const ring = (c) => Array.from({ length: seg }, (_, i) => { const th = (i / seg) * 2 * Math.PI, cs = Math.cos(th) * r, sn = Math.sin(th) * r; return [c[0] + a[0] * cs + b[0] * sn, c[1] + a[1] * cs + b[1] * sn, c[2] + a[2] * cs + b[2] * sn]; });
    const A = ring(p), B = ring(q);
    for (let i = 0; i < seg; i++) {
      const j = (i + 1) % seg;
      out.push(A[i], B[i], B[j], role, A[i], B[j], A[j], role, p, A[j], A[i], role, q, B[i], B[j], role);
    }
  }
  // a short drum along an axis ('x', 'y' or 'z'): centre c, radius r, half length hl
  function drum(out, c, r, hl, axis, role) {
    const k = { x: 0, y: 1, z: 2 }[axis], p = c.slice(), q = c.slice();
    p[k] -= hl; q[k] += hl;
    tube(out, p, q, r, role, 12);
  }
  // the top half of an ellipsoid, flat base at c
  function dome(out, c, rx, ry, rz, role) {
    const seg = 12, rings = 4, P = (lat, lon) => [c[0] + rx * Math.cos(lat) * Math.cos(lon), c[1] + ry * Math.sin(lat), c[2] + rz * Math.cos(lat) * Math.sin(lon)];
    for (let r = 0; r < rings; r++) {
      const l0 = (r / rings) * (Math.PI / 2), l1 = ((r + 1) / rings) * (Math.PI / 2);
      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * 2 * Math.PI, a1 = ((i + 1) / seg) * 2 * Math.PI;
        out.push(P(l0, a0), P(l0, a1), P(l1, a1), role, P(l0, a0), P(l1, a1), P(l1, a0), role);
      }
    }
    for (let i = 0; i < seg; i++) out.push(c, P(0, ((i + 1) / seg) * 2 * Math.PI), P(0, (i / seg) * 2 * Math.PI), role);
  }

  // ---- the body's measurements, as the fitted parts need them -----------------------------------
  F.measure = function (b) {
    const L = b.len / 2, W = b.wid / 2, ra = Array.isArray(b.axleR) ? b.axleR : [b.axleR];
    const back = b.cabBack != null ? b.cabBack : -L, ah = b.archHalf || b.wheelR + 0.1;
    const tumble = b.tumble != null ? b.tumble : 0.12, crown = b.crown != null ? b.crown : 0.025;
    const nose = b.nose != null ? b.nose : b.belt;
    const hood = (z) => b.belt + (nose - b.belt) * clamp((z - b.shield) / Math.max(0.05, L - 0.06 - b.shield), 0, 1) + crown;
    // what is at the back top: a boot lid (deck) at the belt, or the roof's back edge
    const deck = !b.cabBack && (!!b.trunk || b.hatchBase - back > 0.35);
    return {
      b, L, W, back, ah, ra, tumble, hood,
      roofY: b.hgt, roofZ0: b.roofBack, roofZ1: b.shieldTop, roofHW: Math.max(0.3, W - tumble - 0.05),
      frontHW: Math.max(0.4, W - (b.cornerF != null ? b.cornerF : 0.18) * 0.6),
      bumperF: b.bumper, bumperR: b.rearBumper || b.bumper,
      deck, deckY: b.belt + crown, deckZ: back + Math.min(0.14, (b.hatchBase - back) * 0.3),
      archCy: (b.arch || 2 * b.wheelR) - ah, frontRear: Math.max(...ra), backRear: Math.min(...ra),
      lightX: b.lightX || 0.5, lightY: b.lightY || (b.bumper[1] + 0.12), nose,
    };
  };

  // ---- the catalogue ---------------------------------------------------------------------------
  // build(m, style, role, out) pushes the part's triangles and returns the point it fits at (the
  // centre its offset, scale and turn work about). pair: built on the driver's side and mirrored.
  F.LIST = [
    {
      id: 'roofRack', name: 'Roof rack', role: 'trim', tip: 'Spans the roof, whatever its size',
      styles: [['bars', 'Cross bars'], ['basket', 'Basket'], ['box', 'Roof box'], ['ladder', 'Ladder rack']],
      build(m, st, role, out) {
        const y = m.roofY, zc = (m.roofZ0 + m.roofZ1) / 2, rl = Math.max(0.25, (m.roofZ1 - m.roofZ0) * 0.42), hw = m.roofHW;
        const bars = st === 'ladder' ? [zc - rl * 0.85, zc, zc + rl * 0.85] : [zc - rl * 0.6, zc + rl * 0.6];
        for (const z of bars) {
          box(out, 0, y + 0.075, z, hw + 0.03, 0.015, 0.025, role);
          for (const s of [-1, 1]) box(out, s * hw, y + 0.035, z, 0.025, 0.035, 0.04, role);
        }
        if (st === 'basket' || st === 'ladder') {
          const yt = y + (st === 'ladder' ? 0.12 : 0.17);
          for (const s of [-1, 1]) {
            box(out, s * (hw - 0.02), yt, zc, 0.015, 0.015, rl, role);
            for (const z of [zc - rl, zc, zc + rl]) box(out, s * (hw - 0.02), (y + 0.09 + yt) / 2, z, 0.012, (yt - y - 0.09) / 2, 0.012, role);
          }
          if (st === 'basket') for (const z of [zc - rl, zc + rl]) box(out, 0, yt, z, hw - 0.02, 0.015, 0.015, role);
          if (st === 'basket') for (const x of [-hw * 0.5, 0, hw * 0.5]) box(out, x, y + 0.095, zc, 0.012, 0.008, rl, role);
        }
        if (st === 'box') {
          box(out, 0, y + 0.11, zc, hw * 0.7, 0.02, rl * 0.85, role);
          dome(out, [0, y + 0.13, zc], hw * 0.7, 0.17, rl * 0.85, role);
        }
        return [0, y, zc];
      },
    },
    {
      // the tub on a long low deck (the Pickup tail style): walls on the deck behind the cab
      id: 'bed', name: 'Pickup bed', role: 'paint', tip: 'Walls round the deck behind the cab; use the Pickup tail',
      styles: [['open', 'Open'], ['cover', 'Tonneau cover'], ['rollbar', 'Roll bar'], ['canopy', 'Canopy']],
      build(m, st, role, out) {
        const b = m.b, z1 = b.hatchBase - 0.02, z0 = m.back + 0.01, zc = (z0 + z1) / 2, hz = Math.max(0.1, (z1 - z0) / 2);
        const y0 = m.deckY - 0.01, h = 0.3, yt = y0 + h, hw = m.W - 0.03, t = 0.035;
        for (const s of [-1, 1]) {
          box(out, s * (hw - t), y0 + h / 2, zc, t, h / 2, hz, role);
          box(out, s * (hw - t), yt + 0.012, zc, t + 0.008, 0.012, hz, 'trim'); // rail cap
        }
        box(out, 0, y0 + h / 2, z1 - t, hw - 2 * t, h / 2, t, role); // front wall
        box(out, 0, y0 + h / 2, z0 + t, hw - 2 * t, h / 2, t, role); // tailgate
        box(out, 0, yt - 0.06, z0 - 0.002, 0.09, 0.025, 0.004, 'trim'); // tailgate handle
        box(out, 0, y0 + 0.004, zc, hw - 2 * t, 0.004, hz - 2 * t, 'trim'); // bed liner
        if (st === 'cover') box(out, 0, yt + 0.01, zc, hw - 0.01, 0.012, hz, 'trim');
        if (st === 'rollbar') {
          const zr = z1 - 0.12, yr = Math.min(m.roofY - 0.05, yt + 0.45);
          for (const s of [-1, 1]) tube(out, [s * (hw - t), yt, zr], [s * (hw - 0.12), yr, zr], 0.035, 'trim');
          tube(out, [-(hw - 0.12), yr, zr], [hw - 0.12, yr, zr], 0.035, 'trim');
        }
        if (st === 'canopy') {
          const yc = Math.max(yt + 0.25, m.roofY - 0.02), hc = (yc - yt) / 2;
          box(out, 0, yc - 0.02, zc, hw - 0.04, 0.02, hz - 0.02, role);
          for (const s of [-1, 1]) {
            box(out, s * (hw - 0.04), yt + hc, zc, 0.012, hc - 0.02, hz - 0.02, role);
            box(out, s * (hw - 0.03), yt + hc + 0.01, zc, 0.004, hc - 0.07, hz - 0.12, 'glassDark');
          }
          box(out, 0, yt + hc, z0 + 0.03, hw - 0.04, hc - 0.02, 0.012, 'glassDark');
        }
        return [0, y0, zc];
      },
    },
    {
      id: 'roofLights', name: 'Roof lights', role: 'trim', tip: 'Lamps, emergency bar, taxi sign or beacon on the roof',
      styles: [['bar', 'Light bar'], ['pods', 'Spot pods'], ['police', 'Emergency bar'], ['taxi', 'Taxi sign'], ['beacon', 'Beacon']],
      build(m, st, role, out) {
        const y = m.roofY, hw = m.roofHW, zf = m.roofZ1 - 0.14, zc = (m.roofZ0 + m.roofZ1) / 2;
        if (st === 'bar') {
          box(out, 0, y + 0.1, zf, hw * 0.85, 0.04, 0.04, role);
          box(out, 0, y + 0.1, zf + 0.041, hw * 0.8, 0.026, 0.004, 'light');
          for (const s of [-1, 1]) box(out, s * hw * 0.7, y + 0.04, zf, 0.02, 0.04, 0.03, role);
          return [0, y, zf];
        }
        if (st === 'pods') {
          box(out, 0, y + 0.06, zf, hw * 0.8, 0.015, 0.02, role);
          for (const s of [-1, 1]) box(out, s * hw * 0.7, y + 0.03, zf, 0.02, 0.03, 0.03, role);
          for (const k of [-0.75, -0.25, 0.25, 0.75]) {
            drum(out, [k * hw * 0.8, y + 0.14, zf], 0.07, 0.04, 'z', role);
            drum(out, [k * hw * 0.8, y + 0.14, zf + 0.042], 0.058, 0.004, 'z', 'light');
          }
          return [0, y, zf];
        }
        if (st === 'police') {
          const z = zf - 0.1;
          box(out, 0, y + 0.03, z, hw * 0.8, 0.03, 0.13, role);
          box(out, -hw * 0.45, y + 0.1, z, hw * 0.33, 0.045, 0.12, 'tail');
          box(out, hw * 0.45, y + 0.1, z, hw * 0.33, 0.045, 0.12, 'tail');
          box(out, 0, y + 0.1, z, hw * 0.11, 0.045, 0.12, 'light');
          return [0, y, z];
        }
        if (st === 'taxi') {
          box(out, 0, y + 0.02, zc, 0.33, 0.02, 0.11, role);
          box(out, 0, y + 0.12, zc, 0.3, 0.08, 0.08, 'paint2');
          for (const s of [-1, 1]) box(out, 0, y + 0.12, zc + s * 0.081, 0.24, 0.05, 0.002, 'indicator');
          return [0, y, zc];
        }
        drum(out, [0, y + 0.03, zc], 0.1, 0.03, 'y', role);
        dome(out, [0, y + 0.06, zc], 0.08, 0.1, 0.08, 'indicator');
        return [0, y, zc];
      },
    },
    {
      id: 'bullBar', name: 'Bull bar', role: 'trim', tip: 'A guard in front of the bumper, up to the lamps',
      styles: [['tube', 'Full bar'], ['nudge', 'Nudge bar'], ['plate', 'Grille guard']],
      build(m, st, role, out) {
        const [b0, b1] = m.bumperF, zf = m.L + 0.16, lx = Math.min(m.lightX, m.frontHW - 0.15), ly = m.lightY;
        const top = Math.min(m.nose + 0.03, ly + 0.2), ux = st === 'nudge' ? 0.24 : 0.3, r = 0.028;
        box(out, 0, b0 - 0.01, zf - 0.07, ux + 0.08, 0.035, 0.07, role); // the mounting plate under the bumper
        for (const s of [-1, 1]) tube(out, [s * ux, b0 - 0.03, zf], [s * ux, top, zf - 0.03], r, role);
        tube(out, [-ux, top, zf - 0.03], [ux, top, zf - 0.03], r, role);
        tube(out, [-ux, b1 + 0.02, zf - 0.01], [ux, b1 + 0.02, zf - 0.01], r * 0.8, role);
        if (st === 'tube') for (const s of [-1, 1]) {
          // loops out round the lamps and back down to the bumper's ends
          const p0 = [s * ux, top - 0.04, zf - 0.03], p1 = [s * (lx + 0.12), ly + 0.1, zf - 0.07], p2 = [s * (lx + 0.16), b0 + 0.02, zf - 0.09];
          tube(out, p0, p1, r, role); tube(out, p1, p2, r, role);
        }
        if (st === 'plate') {
          box(out, 0, (b0 + b1) / 2, zf - 0.02, m.frontHW * 0.8, (b1 - b0) / 2 + 0.03, 0.02, role);
          for (const x of [-0.1, 0.1]) tube(out, [x, b1, zf - 0.01], [x, top, zf - 0.03], r * 0.7, role);
        }
        return [0, b0, zf];
      },
    },
    {
      id: 'scoop', name: 'Bonnet scoop', role: 'paint', tip: 'On the middle of the bonnet, following its slope',
      styles: [['scoop', 'Air scoop'], ['bulge', 'Power bulge'], ['shaker', 'Shaker'], ['vents', 'Vents']],
      build(m, st, role, out) {
        const b = m.b, len = Math.max(0.2, m.L - b.shield), z = b.shield + len * 0.45, y = m.hood(z) - 0.01, hz = Math.min(0.3, len * 0.28);
        if (st === 'scoop') {
          wedge(out, 0, y + 0.04, z, 0.26, 0.05, hz, role, true);
          box(out, 0, y + 0.05, z + hz + 0.002, 0.22, 0.03, 0.003, 'trim');
        } else if (st === 'bulge') dome(out, [0, y - 0.01, z - hz * 0.3], 0.36, 0.07, hz * 1.6, role);
        else if (st === 'shaker') {
          box(out, 0, y + 0.07, z, 0.17, 0.07, 0.14, role === 'paint' ? 'chrome' : role);
          box(out, 0, y + 0.08, z + 0.141, 0.14, 0.045, 0.003, 'trim');
        } else for (const s of [-1, 1]) for (let k = 0; k < 4; k++) box(out, s * 0.3, y + 0.012, z - hz * 0.6 + k * hz * 0.4, 0.12, 0.012, 0.015, 'trim');
        return [0, y, z];
      },
    },
    {
      id: 'spoiler', name: 'Spoiler', role: 'paint', tip: 'On the boot lid, or the roof’s back edge on a hatchback or van',
      styles: [['lip', 'Lip'], ['wing', 'Wing'], ['ducktail', 'Ducktail']],
      build(m, st, role, out) {
        const onDeck = m.deck, y = onDeck ? m.deckY : m.roofY, z = onDeck ? m.deckZ : m.roofZ0 + 0.06;
        const hw = onDeck ? m.W - 0.12 : m.roofHW;
        if (st === 'wing') {
          const h = onDeck ? 0.22 : 0.1;
          box(out, 0, y + h, z - 0.03, hw, 0.012, 0.14, role);
          for (const s of [-1, 1]) {
            box(out, s * hw, y + h, z - 0.03, 0.008, 0.05, 0.15, role);
            tube(out, [s * hw * 0.55, y, z + 0.03], [s * hw * 0.55, y + h - 0.01, z - 0.03], 0.02, 'trim');
          }
        } else if (st === 'ducktail') wedge(out, 0, y + 0.05, z - 0.02, hw, 0.05, 0.12, role, false);
        else wedge(out, 0, y + 0.025, z - 0.02, hw, 0.025, onDeck ? 0.07 : 0.1, role, false);
        return [0, y, z];
      },
    },
    {
      id: 'sideSteps', name: 'Side steps', role: 'trim', pair: true, tip: 'Run between the wheel openings, under the doors',
      styles: [['board', 'Running board'], ['tube', 'Tube step'], ['rock', 'Rock slider']],
      build(m, st, role, out) {
        const b = m.b, zA = m.frontRear + m.ah + 0.05, zB = b.axleF - m.ah - 0.05, zc = (zA + zB) / 2, hl = Math.max(0.1, (zB - zA) / 2);
        const y = b.sill > 0.32 ? b.sill - 0.05 : b.sill, x = m.W + 0.05;
        if (st === 'rock') box(out, m.W + 0.01, b.sill + 0.03, zc, 0.04, 0.05, hl, role);
        else if (st === 'tube') {
          tube(out, [x, y, zc - hl], [x, y, zc + hl], 0.035, role === 'trim' ? 'chrome' : role);
          for (const zz of [zc - hl + 0.15, zc + hl - 0.15]) box(out, m.W, y + 0.01, zz, 0.05, 0.015, 0.025, 'trim');
        } else {
          box(out, x, y, zc, 0.08, 0.018, hl, role);
          for (const zz of [zc - hl + 0.15, zc + hl - 0.15]) box(out, m.W - 0.03, y + 0.02, zz, 0.06, 0.015, 0.03, role);
        }
        return [x, y, zc];
      },
    },
    {
      id: 'snorkel', name: 'Snorkel', role: 'trim', tip: 'Up the windscreen pillar on the passenger side',
      styles: [['round', 'Round'], ['square', 'Square']],
      build(m, st, role, out) {
        const b = m.b, x0 = -(m.W + 0.05), x1 = -(m.W - m.tumble + 0.05), r = 0.045;
        const p0 = [x0, b.belt - 0.3, b.shield + 0.18], p1 = [x0, b.belt + 0.02, b.shield + 0.04], p2 = [x1, m.roofY + 0.04, b.shieldTop + 0.04];
        if (st === 'square') {
          box(out, x0, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2, 0.04, (p1[1] - p0[1]) / 2 + 0.02, 0.05, role);
          tube(out, p1, p2, r, role, 4);
          box(out, x1, p2[1] + 0.05, p2[2] + 0.05, 0.05, 0.05, 0.09, role);
        } else {
          tube(out, p0, p1, r, role); tube(out, p1, p2, r, role);
          drum(out, [x1, p2[1] + 0.05, p2[2] + 0.04], 0.065, 0.08, 'z', role);
        }
        return p1;
      },
    },
    {
      id: 'fogLamps', name: 'Fog lamps', role: 'light', pair: true, tip: 'In the front bumper, under the headlamps',
      styles: [['round', 'Round'], ['rect', 'Rectangular']],
      build(m, st, role, out) {
        const [b0, b1] = m.bumperF, x = Math.min(m.lightX, m.frontHW - 0.2), y = (b0 + b1) / 2, z = m.L + 0.095;
        if (st === 'rect') { box(out, x, y, z, 0.07, 0.035, 0.012, 'trim'); box(out, x, y, z + 0.013, 0.058, 0.025, 0.003, role); }
        else { drum(out, [x, y, z], 0.048, 0.012, 'z', 'trim'); drum(out, [x, y, z + 0.014], 0.038, 0.003, 'z', role); }
        return [x, y, z];
      },
    },
    {
      id: 'mudflaps', name: 'Mud flaps', role: 'trim', pair: true, tip: 'Behind the front and back wheels',
      styles: [['plain', 'Plain']],
      build(m, st, role, out) {
        const b = m.b, x = m.W - 0.02 - b.wheelW / 2, top = Math.max(b.sill, m.archCy), y0 = 0.09;
        for (const z of [b.axleF, m.backRear]) box(out, x, (y0 + top) / 2, z - m.ah + 0.01, b.wheelW / 2 + 0.03, (top - y0) / 2, 0.006, role);
        return [x, y0, (b.axleF + m.backRear) / 2];
      },
    },
    {
      id: 'towHitch', name: 'Tow hitch', role: 'trim', tip: 'Under the back bumper',
      styles: [['ball', 'Ball hitch']],
      build(m, st, role, out) {
        const y = Math.max(0.2, m.bumperR[0] - 0.05), z = m.back - 0.1;
        box(out, 0, y, z, 0.04, 0.04, 0.14, role);
        drum(out, [0, y + 0.06, z - 0.1], 0.012, 0.03, 'y', 'chrome');
        dome(out, [0, y + 0.08, z - 0.1], 0.025, 0.025, 0.025, 'chrome');
        return [0, y, z];
      },
    },
    {
      id: 'exhaust', name: 'Exhaust', role: 'chrome', tip: 'Tail pipes under the back bumper',
      styles: [['single', 'Single'], ['twin', 'Twin, one each side'], ['quad', 'Quad']],
      build(m, st, role, out) {
        const y = Math.max(0.14, m.bumperR[0] - 0.02), z = m.back - 0.03, x = m.W * 0.55;
        const xs = st === 'quad' ? [-x, -x + 0.1, x - 0.1, x] : st === 'twin' ? [-x, x] : [-x];
        for (const xx of xs) drum(out, [xx, y, z], 0.035, 0.09, 'z', role);
        return [0, y, z];
      },
    },
    {
      id: 'ladder', name: 'Rear ladder', role: 'trim', tip: 'Up the back to the roof',
      styles: [['ladder', 'Ladder']],
      build(m, st, role, out) {
        const z = m.back - 0.04, y0 = m.bumperR[1] + 0.05, y1 = m.roofY + 0.06, x = Math.min(0.22, m.W * 0.3);
        for (const s of [-1, 1]) {
          tube(out, [s * x, y0, z], [s * x, y1, z], 0.016, role, 6);
          tube(out, [s * x, y1, z], [s * x, y1, z + 0.3], 0.016, role, 6);
        }
        for (let y = y0 + 0.15; y < y1 - 0.05; y += 0.25) tube(out, [-x, y, z], [x, y, z], 0.012, role, 6);
        return [0, y0, z];
      },
    },
    {
      id: 'antenna', name: 'Aerial', role: 'trim', tip: 'On the roof',
      styles: [['whip', 'Whip'], ['fin', 'Shark fin']],
      build(m, st, role, out) {
        const y = m.roofY, z = m.roofZ0 + Math.min(0.2, (m.roofZ1 - m.roofZ0) * 0.15);
        if (st === 'fin') wedge(out, 0, y + 0.035, z, 0.03, 0.035, 0.08, role, false);
        else tube(out, [0.25, y, z], [0.25, y + 0.55, z - 0.15], 0.005, role, 4);
        return [0, y, z];
      },
    },
  ];
  F.get = (id) => F.LIST.find((f) => f.id === id) || null;
  F.styleName = (fit, st) => { const f = F.get(fit), s = f && f.styles.find((x) => x[0] === st); return s ? s[1] : st; };

  // a fitted part's triangles relative to the point it fits at, and that point: {at, tris} or
  // null (no such part, or no body to fit to)
  const cache = new Map();
  F.local = function (part, body) {
    const f = F.get(part.fit);
    if (!f || !body) return null;
    const key = JSON.stringify([part.fit, part.style, part.role, body]);
    let hit = cache.get(key);
    if (hit) return hit;
    const out = [];
    let at;
    try { at = f.build(F.measure(body), part.style || f.styles[0][0], part.role || f.role, out); } catch (e) { return null; }
    for (let i = 0; i < out.length; i += 4) for (let k = 0; k < 3; k++) { const v = out[i + k]; out[i + k] = [v[0] - at[0], v[1] - at[1], v[2] - at[2]]; }
    hit = { at, tris: out };
    while (cache.size >= 200) cache.delete(cache.keys().next().value); // oldest first, not all
    cache.set(key, hit);
    return hit;
  };
  // a new fitted part of a type
  F.part = function (id, fitId) {
    const f = F.get(fitId);
    return { id, kind: 'fit', fit: fitId, style: f.styles[0][0], role: f.role, pos: [0, 0, 0], size: [1, 1, 1], rot: [0, 0, 0], mirror: !!f.pair };
  };
})();
