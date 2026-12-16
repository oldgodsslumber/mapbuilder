// Built-in vehicles made from simple parts, driven by a short list of measurements per shape.
// A shape is built once into triangles tagged with a colour ROLE (paint, interior, trim, glass…);
// the colours are filled in when it is drawn, so every vehicle can have its own paint and interior.
// Every shape shares the same parts (wheels, lamps, grilles, bumpers, mirrors, glass, seats, the
// steering wheel), so they all belong together; a shape only says where things go.
// Local frame: x across (+x = the driver's side, left when facing forward), y up, z forward
// (+z = the front), metres, the middle of the vehicle at x = z = 0 and the ground at y = 0.
(function () {
  const MB = window.MB;
  const Ve = (MB.vehicles = {});

  // ---- the shapes ----------------------------------------------------------------------------
  // len/wid/hgt: overall size. Heights: sill (bottom of the body), arch (top of the wheel
  // openings), nose (top of the front face), belt (bottom of the windows). Lengths along z from the
  // middle: axleF and axleR (one z or a list: tandem axles) wheel centres, archHalf half an
  // opening, shield/shieldTop the windscreen at the belt and at the roof, hatchBase/roofBack the
  // back glass (or back wall) at the belt and at the roof. tumble: how much narrower the roof is
  // than the body each side. Pillar lines are z pairs [at belt, at roof].
  //   windows: side glass as [front line, back line] pairs (null front = right behind the
  //     windscreen pillar); default from b/bw (middle pillar) and c (start of the back pillar).
  //   blackB: the pillar between the first two windows is black (default true).
  //   seams: door seam z's; handles: z's where a handle starts (it runs 0.12 m forward).
  //   rearGlass: {u, v0, v1} | false; rearWindows: dark glass panels [[u0, u1, v0, v1]];
  //   rearDoors: a split down the middle of the back. splitScreen: a bar down the windscreen.
  //   hoodW: a bonnet narrower than the body. cabBack: the body stops here (a bed behind it);
  //   bed: {type: 'tank', ...}. dual: twin rear wheels. twoTone: roof and upper body in paint2.
  //   grille: 'bars' | 'slots' | 'tall' | 'none'; lights: 'round' | 'rect'; lightPanel: the black
  //   panel behind the light row. tail: [y0, y1] tail lamps, tailX their inner edge.
  //   spare, cladding, roofRails, flareRole, stripes, stopArm, roofLights, mirror (size).
  //   quarter: one more side window behind the last (default windows only).
  //   livery: 'police' (doors and roof in paint2) | 'ambulance' (a band in paint2); lightBar; pushBar.
  const range = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
  const busWindows = (() => {
    const out = [[null, [3.55, 3.55]]];
    for (const z of range(3.25, -4.45, 11)) out.push([[z, z], [z - 0.6, z - 0.6]]);
    return out;
  })();
  Ve.TYPES = [
    {
      id: 'hatchback', name: 'Hatchback', bumperRole: 'paint',
      round: 0.09, cornerF: 0.2, cornerR: 0.12,
      len: 3.85, wid: 1.66, hgt: 1.29,
      wheelR: 0.31, wheelW: 0.19, axleF: 1.27, axleR: -1.29, archHalf: 0.4,
      sill: 0.24, arch: 0.72, nose: 0.8, belt: 0.9,
      shield: 0.6, shieldTop: -0.18, roofBack: -1.5, hatchBase: -1.8, tumble: 0.14,
      pillarA: 0.08, b: [-0.5, -0.58], bw: 0.07, c: [-1.06, -1.1],
      seats: { front: -0.38, rear: -1.18 },
      lights: 'round', lightY: 0.63, lightX: 0.51, bumper: [0.36, 0.5],
    },
    {
      // four doors and a trunk: the back glass ends on a deck at the belt, the body runs on
      id: 'sedan', name: 'Sedan', bumperRole: 'paint',
      round: 0.09, cornerF: 0.2, cornerR: 0.22,
      len: 4.55, wid: 1.74, hgt: 1.32,
      wheelR: 0.32, wheelW: 0.2, axleF: 1.48, axleR: -1.33, archHalf: 0.42,
      sill: 0.24, arch: 0.74, nose: 0.8, belt: 0.9,
      shield: 0.78, shieldTop: 0.02, roofBack: -0.72, hatchBase: -1.3, tumble: 0.15,
      pillarA: 0.08, b: [-0.18, -0.3], bw: 0.07, c: [-0.9, -0.66],
      doors: 4, rearSeam: -0.84, trunk: true,
      seats: { front: -0.2, rear: -0.78, rearTop: 0.2 },
      lights: 'round', lightY: 0.63, lightX: 0.55, bumper: [0.36, 0.5],
    },
    {
      // a taller wagon on bigger wheels, black cladding and arches, roof rails, three windows a side
      id: 'suv', name: 'Compact SUV', bumperRole: 'paint',
      round: 0.08, cornerF: 0.18, cornerR: 0.1,
      len: 4.45, wid: 1.84, hgt: 1.55,
      wheelR: 0.36, wheelW: 0.23, axleF: 1.42, axleR: -1.32, archHalf: 0.46,
      sill: 0.36, arch: 0.88, nose: 0.98, belt: 1.06,
      shield: 0.95, shieldTop: 0.1, roofBack: -1.9, hatchBase: -2.1, tumble: 0.14,
      pillarA: 0.1,
      windows: [[null, [0.0, -0.1]], [[-0.12, -0.22], [-1.0, -0.98]], [[-1.12, -1.1], [-1.86, -1.74]]],
      seams: [0.93, 0.0, -0.12, -1.0], handles: [0.06, -0.94],
      cladding: true, flareRole: 'trim', flareW: 0.05, roofRails: true,
      seats: { front: -0.35, rear: -1.25 },
      lights: 'rect', lightY: 0.8, lightX: 0.6, bumper: [0.42, 0.62], tail: [0.86, 1.02], tailX: 0.56,
    },
    {
      // a Japanese kei wagon: the 3.4 x 1.48 m box of the kei rules, a stub bonnet, a tall glassy
      // cabin standing straight up at the back, small wheels at the corners
      id: 'kei-wagon', name: 'Kei wagon', bumperRole: 'paint',
      round: 0.06, cornerF: 0.16, cornerR: 0.05, crown: 0.01, rake: 0.05,
      len: 3.395, wid: 1.475, hgt: 1.75,
      wheelR: 0.28, wheelW: 0.17, axleF: 1.2, axleR: -1.22, archHalf: 0.36,
      sill: 0.26, arch: 0.66, nose: 0.8, belt: 0.98,
      shield: 1.05, shieldTop: 0.42, roofBack: -1.64, hatchBase: -1.68, tumble: 0.08,
      pillarA: 0.08,
      windows: [[null, [0.36, 0.32]], [[0.22, 0.2], [-0.62, -0.62]], [[-0.72, -0.72], [-1.55, -1.5]]],
      seams: [1.0, 0.3, 0.2, -0.66], handles: [0.36, -0.58],
      seats: { front: 0.05, rear: -0.85 },
      lights: 'rect', lightY: 0.7, lightX: 0.5, bumper: [0.3, 0.46], tail: [0.7, 1.05], tailX: 0.6,
    },
    {
      // square and upright: flat bonnet, near-upright screen, slotted grille, big black flares,
      // round lamps, a spare wheel on the back
      id: 'jeep', name: 'Jeep',
      round: 0.03, cornerF: 0.06, cornerR: 0.04, crown: 0, rake: 0.02,
      len: 4.0, wid: 1.8, hgt: 1.76,
      wheelR: 0.38, wheelW: 0.26, axleF: 1.3, axleR: -1.12, archHalf: 0.48,
      sill: 0.48, arch: 0.98, nose: 1.11, belt: 1.14,
      shield: 0.55, shieldTop: 0.46, roofBack: -1.98, hatchBase: -1.98, tumble: 0.05,
      pillarA: 0.07,
      windows: [[null, [-0.32, -0.32]], [[-0.42, -0.42], [-1.76, -1.76]]],
      seams: [0.53, -0.34], handles: [-0.28],
      rearGlass: { u: 0.74, v0: 0.12, v1: 0.86 }, spare: true,
      grille: 'slots', lightPanel: false, flareRole: 'trim', flareW: 0.09, noCreases: true,
      seats: { front: -0.42, rear: -1.35 },
      lights: 'round', lightR: 0.095, lightY: 0.94, lightX: 0.56, bumper: [0.5, 0.68], tail: [0.76, 0.96], tailX: 0.72,
    },
    {
      // a cargo van: short bonnet, tall box, glass only in the front doors, split back doors
      id: 'van', name: 'Cargo van', glassTop: 0.82, roofBevel: 0.1,
      round: 0.07, cornerF: 0.2, cornerR: 0.04, crown: 0.015, rake: 0.1,
      len: 5.3, wid: 2.0, hgt: 2.0,
      wheelR: 0.36, wheelW: 0.24, axleF: 1.85, axleR: -1.55, archHalf: 0.45,
      sill: 0.34, arch: 0.86, nose: 1.02, belt: 1.12,
      shield: 1.75, shieldTop: 1.15, roofBack: -2.63, hatchBase: -2.63, tumble: 0.06,
      pillarA: 0.1,
      windows: [[null, [1.0, 0.96]]],
      seams: [1.73, 0.98, 0.86, -0.75], handles: [1.04, 0.62],
      rearGlass: false, rearDoors: true,
      seats: { front: 0.6 },
      lights: 'rect', lightY: 0.86, lightX: 0.68, bumper: [0.4, 0.58], tail: [0.78, 1.18], tailX: 0.86,
    },
    {
      // a split-screen microbus: flat front, two-tone with the V on its nose, little windows
      // all round, round lamps low on the face, engine in the back
      id: 'microbus', name: 'Microbus', glassTop: 0.86, roofBevel: 0.1,
      round: 0.13, cornerF: 0.18, cornerR: 0.04, crown: 0, rake: 0.04,
      len: 4.5, wid: 1.76, hgt: 1.78,
      wheelR: 0.32, wheelW: 0.2, axleF: 1.55, axleR: -0.95, archHalf: 0.41,
      sill: 0.3, arch: 0.72, nose: 1.0, belt: 1.04,
      shield: 2.19, shieldTop: 2.02, roofBack: -2.12, hatchBase: -2.2, tumble: 0.12,
      pillarA: 0.1,
      windows: [[null, [1.45, 1.45]], [[1.33, 1.33], [0.55, 0.55]], [[0.43, 0.43], [-0.35, -0.35]], [[-0.47, -0.47], [-1.25, -1.25]], [[-1.37, -1.37], [-1.97, -1.92]]],
      blackB: false, twoTone: true, splitScreen: true,
      seams: [2.17, 1.4, 0.48, -0.5], handles: [1.46, -0.44],
      rearGlass: { u: 0.62, v0: 0.2, v1: 0.84 },
      grille: 'none', lightPanel: false, noCreases: true,
      seats: { front: 1.25, rows: [0.2, -0.75] },
      lights: 'round', lightR: 0.09, lightY: 0.84, lightX: 0.6, bumper: [0.3, 0.44], tail: [0.62, 0.8], tailX: 0.6,
      paint: '#4f7f9e',
    },
    {
      // a conventional yellow school bus: bonnet narrower than the body, a long run of windows,
      // black rub rails, twin rear wheels, a stop arm, flashers at the roof corners
      id: 'school-bus', name: 'School bus', glassTop: 0.72, roofBevel: 0.16, round: 0.03, cornerR: 0.14, cabCorner: 0.14, frontRound: 0.08,
      len: 10.6, wid: 2.45, hgt: 2.85,
      wheelR: 0.5, wheelW: 0.28, axleF: 4.3, axleR: -1.9, archHalf: 0.62, dual: true,
      sill: 0.52, arch: 1.15, nose: 1.48, belt: 1.75,
      shield: 4.0, shieldTop: 3.86, roofBack: -5.28, hatchBase: -5.28, tumble: 0.08, hoodW: 1.7,
      pillarA: 0.12, windows: busWindows, blackB: false,
      seams: [3.98, 3.58], handles: [],
      rearGlass: false, rearDoors: true, rearWindows: [[-0.92, -0.2, 0.2, 0.75], [-0.14, 0.14, 0.2, 0.75], [0.2, 0.92, 0.2, 0.75]],
      grille: 'tall', grilleY: [1.18, 1.44], lightPanel: false, noCreases: true,
      stripes: [0.98, 1.42], stopArm: true, roofLights: true, mirror: 1.8,
      seats: { front: 3.45, rows: range(2.7, -4.6, 10), benches: true },
      lights: 'round', lightR: 0.085, lightY: 1.0, lightX: 1.0, grilleX: 0.5, bumper: [0.5, 0.76], tail: [0.95, 1.25], tailX: 0.82,
      paint: '#f2a900',
    },
    {
      // a fuel tanker: conventional cab with a long bonnet, chrome bumper and grille, then a
      // chassis carrying an oval polished tank on two twin-wheeled axles
      id: 'oil-truck', name: 'Oil truck', glassTop: 0.86, roofBevel: 0.06, cornerR: 0.08, cabCorner: 0.05,
      len: 9.0, wid: 2.45, hgt: 2.62,
      wheelR: 0.5, wheelW: 0.3, axleF: 3.45, axleR: [-1.95, -3.3], archHalf: 0.62, dual: true,
      sill: 0.55, arch: 1.15, nose: 1.55, belt: 1.75,
      shield: 2.65, shieldTop: 2.45, roofBack: 1.75, hatchBase: 1.75, tumble: 0.08, hoodW: 1.5,
      pillarA: 0.1, windows: [[null, [1.95, 1.95]]],
      cabBack: 1.7, seams: [2.63, 1.9], handles: [1.96],
      rearGlass: { u: 0.6, v0: 0.25, v1: 0.8 },
      bed: { type: 'tank', z0: -4.3, z1: 1.55, rx: 1.15, ry: 0.85 },
      grille: 'tall', grilleY: [1.2, 1.5], lightPanel: false, noCreases: true, bumperRole: 'chrome', mirror: 1.8,
      seats: { front: 2.05 },
      lights: 'rect', lightY: 1.02, lightX: 0.93, grilleX: 0.43, bumper: [0.5, 0.76], rearBumper: [0.5, 0.78], tail: [0.58, 0.72], tailX: 0.75,
      paint: '#b8322a',
    },
  ];
  // a police cruiser: the sedan, black with white doors and roof, a light bar and a push bar
  Ve.TYPES.push(Object.assign({}, Ve.TYPES.find((t) => t.id === 'sedan'), { id: 'police', name: 'Police cruiser', livery: 'police', lightBar: true, pushBar: true, paint: '#1d1e21', paint2: '#ecebe4', interior: '#2a2a2c' }));
  // an ambulance: the cargo van in white with a red band down each side and a light bar
  Ve.TYPES.push(Object.assign({}, Ve.TYPES.find((t) => t.id === 'van'), { id: 'ambulance', name: 'Ambulance', livery: 'ambulance', lightBar: true, paint: '#f1f0ea', paint2: '#c21d24', interior: '#55575b' }));
  Ve.byId = {};
  for (const t of Ve.TYPES) Ve.byId[t.id] = t;
  Ve.get = (id) => Ve.byId[id] || null;

  Ve.PAINTS = ['#d8d8d4', '#2a2c30', '#8e9296', '#6b1f1f', '#2f4566', '#b8b2a4', '#3f4a3e', '#c9c9c4', '#b8322a', '#1f3f6e'];
  Ve.INTERIORS = ['#2a2a2c', '#2a2a2c', '#55575b', '#6a5442', '#b9ad94', '#5e2622'];
  Ve.DEFAULT_PAINT = '#b8322a';
  Ve.DEFAULT_PAINT2 = '#ecebe4';
  Ve.DEFAULT_INTERIOR = '#2a2a2c';

  // ---- building --------------------------------------------------------------------------------
  // Roles: paint, paint2 (two-tone), paintDark (seams), interior, interiorDark (dash, floor), trim
  // (black plastic), tyre, hub, light, indicator, tail, plate, glass (a see-through list), glassDark
  // (shiny black glass), chrome, grilleBar, tank, tankBand, stop (red sign), beaconRed, beaconBlue
  // (a police light bar).
  // Which triangle sink each role goes to (the rest fall through to 'solid'). Shared with
  // vehicle-designs.js, so a design's parts land in the same sinks as a built-in body.
  const SINK = (Ve.SINK = { glass: 'glass', paint: 'paint', paint2: 'paint', paintDark: 'paint', chrome: 'chrome', rim: 'chrome', grilleBar: 'chrome', light: 'chrome', glassDark: 'chrome', tank: 'chrome', tankBand: 'chrome' });
  Ve.SINKS = ['solid', 'glass', 'paint', 'chrome'];
  Ve.lists = () => ({ solid: [], glass: [], paint: [], chrome: [] });
  // pack {solid, glass, paint, chrome} lists of [a, b, c, role, …] into {count, <sink>: {pos, roles,
  // count}}: positions as one Float32Array, one role per triangle
  const pack = (list) => {
    const n = list.length / 4, pos = new Float32Array(n * 9), roles = new Array(n);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 3; k++) {
        const p = list[i * 4 + k];
        pos[i * 9 + k * 3] = p[0];
        pos[i * 9 + k * 3 + 1] = p[1];
        pos[i * 9 + k * 3 + 2] = p[2];
      }
      roles[i] = list[i * 4 + 3];
    }
    return { pos, roles, count: n };
  };
  Ve.pack = (lists) => {
    const out = { count: 0 };
    for (const k in lists) (out[k] = pack(lists[k])), (out.count += out[k].count);
    return out;
  };
  // A spec's rear axles as a list (one z, or tandem axles), and the frame every reader of a spec
  // starts from: half length and width, and where the body ends at the back (a truck's cab back).
  Ve.rearAxles = (S) => (Array.isArray(S.axleR) ? S.axleR : [S.axleR]);
  Ve.frame = (S) => {
    const L = S.len / 2;
    return { L, W: S.wid / 2, back: S.cabBack != null ? S.cabBack : -L, rear: Ve.rearAxles(S) };
  };
  // lite: a cheaper build for parked cars (no steering wheel, coarser corners)
  function make(S, lite) {
    const lists = Ve.lists();
    const tri = (a, b, c, r) => lists[SINK[r] || 'solid'].push(a, b, c, r);
    const quad = (a, b, c, d, r) => (tri(a, b, c, r), tri(a, c, d, r));
    // eight corners: 0-3 bottom, 4-7 top, each ring going -x-z, +x-z, +x+z, -x+z
    const hexa = (v, r, skip) => {
      quad(v[4], v[7], v[6], v[5], r);
      if (!(skip && skip.bottom)) quad(v[0], v[1], v[2], v[3], r);
      quad(v[0], v[4], v[5], v[1], r);
      quad(v[1], v[5], v[6], v[2], r);
      quad(v[2], v[6], v[7], v[3], r);
      quad(v[3], v[7], v[4], v[0], r);
    };
    const box = (x0, x1, y0, y1, z0, z1, r, skip) =>
      hexa([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], r, skip);
    // a side profile (convex, [z, y] points) pushed across from x0 to x1
    const prism = (prof, x0, x1, r) => {
      const n = prof.length;
      for (let i = 1; i < n - 1; i++) {
        tri([x0, prof[0][1], prof[0][0]], [x0, prof[i][1], prof[i][0]], [x0, prof[i + 1][1], prof[i + 1][0]], r);
        tri([x1, prof[0][1], prof[0][0]], [x1, prof[i + 1][1], prof[i + 1][0]], [x1, prof[i][1], prof[i][0]], r);
      }
      for (let i = 0; i < n; i++) {
        const p = prof[i], q = prof[(i + 1) % n];
        quad([x0, p[1], p[0]], [x1, p[1], p[0]], [x1, q[1], q[0]], [x0, q[1], q[0]], r);
      }
    };
    // flat discs facing along z, or along x
    const discZ = (cx, cy, z, rad, n, r) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI;
        tri([cx, cy, z], [cx + rad * Math.cos(a), cy + rad * Math.sin(a), z], [cx + rad * Math.cos(b), cy + rad * Math.sin(b), z], r);
      }
    };
    const discX = (x, cy, cz, rad, n, r, rot) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * Math.PI + (rot || 0), b = ((i + 1) / n) * 2 * Math.PI + (rot || 0);
        tri([x, cy, cz], [x, cy + rad * Math.sin(a), cz + rad * Math.cos(a)], [x, cy + rad * Math.sin(b), cz + rad * Math.cos(b)], r);
      }
    };
    // a wheel round an axis: the tyre band from inner to outer face, then sidewall, chrome rim,
    // hub and a dark centre cap on the outer face. P(t, a, rad) gives a point t along the axle
    // (0 = inner face, 1 = outer), a round it, rad out from its centre.
    const WT = MB.vehicleWheel;
    const wheelOn = (P, R, plain) => {
      if (WT) {
        // the shared wheel model: tyre, silver rim, dark centre (an inner twin wheel has a plain dark rim)
        const at = (t, u, v) => P(t, Math.atan2(u, v), R * Math.hypot(u, v));
        for (const [list, role] of [[WT.tyre, 'tyre'], [WT.rim, plain ? 'trim' : 'rim'], [WT.hub, 'trim']])
          for (let i = 0; i < list.length; i += 9) tri(at(list[i], list[i + 1], list[i + 2]), at(list[i + 3], list[i + 4], list[i + 5]), at(list[i + 6], list[i + 7], list[i + 8]), role);
        return;
      }
      const n = 10;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * Math.PI + Math.PI / n, b = ((i + 1) / n) * 2 * Math.PI + Math.PI / n;
        quad(P(0, a, R), P(1, a, R), P(1, b, R), P(0, b, R), 'tyre');
        quad(P(1, a, R), P(1.02, a, R * 0.62), P(1.02, b, R * 0.62), P(1, b, R), 'tyre');
        if (plain) {
          quad(P(1.02, a, R * 0.62), P(1.03, a, 0.001), P(1.03, b, 0.001), P(1.02, b, R * 0.62), 'hub');
          continue;
        }
        quad(P(1.04, a, R * 0.62), P(1.08, a, R * 0.5), P(1.08, b, R * 0.5), P(1.04, b, R * 0.62), 'chrome');
        quad(P(1.08, a, R * 0.5), P(1.09, a, R * 0.2), P(1.09, b, R * 0.2), P(1.08, b, R * 0.5), 'hub');
        tri(P(1.15, 0, 0), P(1.12, a, R * 0.2), P(1.12, b, R * 0.2), 'trim');
      }
    };
    const wheel = (side, z, inner) => {
      const R = S.wheelR, w = S.wheelW, xo = side * (S.wid / 2 - 0.015 - (inner ? w + 0.03 : 0)), xi = xo - side * w;
      wheelOn((t, a, rad) => [xi + (xo - xi) * t, R + rad * Math.sin(a), z + rad * Math.cos(a)], R, inner);
    };

    const { L, W, back: bodyBack, rear: rearAxles } = Ve.frame(S), yA = S.arch, yB = S.belt, yR = S.hgt;
    const top = S.twoTone || S.livery === 'police' ? 'paint2' : 'paint';
    const axles = [S.axleF, ...rearAxles], ah = S.archHalf;
    const fA = S.axleF + ah, fB = S.axleF - ah;
    const fw = S.hoodW ? S.hoodW / 2 : W; // half width of the front face

    // ---- the body surface ---------------------------------------------------------------------
    // Cars, vans and the like are lofted: cross-sections along the length with the sides tucked in
    // at the sill, a rounded shoulder up to the belt, a crowned bonnet, corners rounded off seen
    // from above and round wheel arches. Trucks with a narrow bonnet or a bed keep flat panels.
    // round: shoulder radius; cornerF / cornerR: front and back corner radius seen from above;
    // crown: how much the bonnet and boot rise in the middle.
    const LOFT = S.loft !== false && !S.hoodW && !S.bed;
    // trucks with a narrow bonnet are lofted too, in three pieces: the body behind the windscreen,
    // a full-width front carrying the fenders, and the bonnet standing up out of it
    const TRUCK = S.loft !== false && !!S.hoodW, SMOOTH = LOFT || TRUCK;
    const rs = SMOOTH ? (S.round != null ? S.round : 0.08) : 0.04;
    const rF = LOFT ? (S.cornerF != null ? S.cornerF : 0.18) : 0;
    const rR = LOFT ? Math.min(S.cornerR != null ? S.cornerR : 0.16, Math.max(0.02, S.hatchBase - bodyBack - 0.02)) : 0;
    const crown = LOFT ? (S.crown != null ? S.crown : 0.025) : 0;
    // rake: how far the top of the front face sits back from its foot (the top of the bumper)
    const rake = LOFT ? (S.rake != null ? S.rake : 0.08) : 0, yF0 = S.bumper[1];
    const zFace = (y) => (y <= yF0 || !rake ? L : L - rake * Math.min(1, (y - yF0) / Math.max(0.05, S.nose - yF0)));
    const yFaceMax = (z) => (rake && z > L - rake ? yF0 + ((S.nose - yF0) * (L - z)) / rake : Infinity);
    // a quarter circle off a corner seen from above: half width w, radius r, the corner at zc,
    // dir +1 for a front corner, -1 for a back one
    const corner = (z, w, r, zc, dir) => {
      const d = dir > 0 ? z - (zc - r) : zc + r - z;
      return r && d > 0 ? w - r + Math.sqrt(Math.max(0, r * r - d * d)) : w;
    };
    // a top edge seen from the side through [z, y] points, straight between them, flat past the ends
    const pieceTop = (pts) => (z) => {
      for (let i = 0; i < pts.length - 1; i++) {
        const [z0, y0] = pts[i], [z1, y1] = pts[i + 1];
        if (z <= z1 || i === pts.length - 2) return y0 + ((y1 - y0) * Math.max(0, Math.min(1, (z - z0) / ((z1 - z0) || 1))));
      }
      return pts[pts.length - 1][1];
    };
    // half width of the body seen from above at z: both corners rounded
    const wp = (z) => (rF && z > L - rF ? corner(z, W, rF, L, 1) : corner(z, W, rR, bodyBack, -1));
    // the top edge of the body seen from the side, and how much the middle rises above it
    const topAt = pieceTop([[bodyBack, yB - 0.05], [bodyBack + 0.06, yB], [S.shield, yB], [L - 0.06, S.nose], [L, S.nose - 0.03]]);
    const crownAt = (z) => (z > S.shield ? crown * Math.min(1, (z - S.shield) / 0.3) : z < S.hatchBase - 0.02 ? crown * Math.min(1, (S.hatchBase - z) / 0.2) : 0);
    // how far the side lies in from the outline at height y: tucked under at the sill, rounding
    // over at the shoulder
    const tuckH = 0.2, tuck = LOFT ? 0.035 : TRUCK ? 0.02 : 0;
    const inset = (y, top, r) => {
      r = r || rs;
      let d = 0;
      const t = (y - S.sill) / tuckH;
      if (t < 1) d = tuck * (1 - Math.max(0, t)) ** 2;
      const s0 = top - r;
      if (SMOOTH && y > s0) {
        const e = Math.min(r, y - s0);
        d = Math.max(d, r - Math.sqrt(r * r - e * e));
      }
      return d;
    };
    // the truck pieces: body behind the windscreen (rounded back corners), the front with its
    // fenders stepping down to the nose, and the bonnet (crowned, rounded at the front)
    const tR = S.cornerR != null ? S.cornerR : Math.min(0.08, rs), tF = S.cornerF != null ? S.cornerF : 0.16, tH = Math.min(0.12, fw * 0.2);
    const fendTop = pieceTop([[S.shield, yA + 0.22], [L - 0.3, yA + 0.17], [L - 0.08, yA + 0.12], [L, yA + 0.08]]);
    const hoodTop = pieceTop([[S.shield, yB], [L - 0.06, S.nose], [L, S.nose - 0.03]]);
    const wRear = (z) => corner(z, W, tR, bodyBack, -1), wFront = (z) => corner(z, W, tF, L, 1), wHood = (z) => corner(z, fw, tH, L, 1);
    const surfX = (z, y) => (LOFT ? wp(z) - inset(y, topAt(z)) : TRUCK ? (z > S.shield ? wFront(z) - inset(y, fendTop(z)) : wRear(z) - inset(y, yB)) : W);
    // the wheel openings under the body, and the round top of each
    const opens = axles.filter((z) => z - ah < L && z + ah > bodyBack).map((z) => [z - ah, z + ah]).sort((p, q) => p[0] - q[0]);
    const archCy = yA - ah;
    const bottomAt = (z) => {
      for (const [o0, o1] of opens) if (z >= o0 && z <= o1) { const d = z - (o0 + o1) / 2; return Math.max(S.sill, archCy + Math.sqrt(Math.max(0, ah * ah - d * d))); }
      return S.sill;
    };
    const solids = [];
    let at = bodyBack;
    for (const [o0, o1] of opens) {
      if (o0 > at + 0.01) solids.push([at, o0]);
      at = Math.max(at, o1);
    }
    if (L > at + 0.01) solids.push([at, L]);
    // the inner wheel wells, so nothing shows through the openings
    const wi = W - S.wheelW * (S.dual ? 2 : 1) - (S.dual ? 0.07 : 0.04);
    box(-wi, wi, S.sill, yA, bodyBack + 0.05, L - 0.05, 'paintDark', { bottom: true });
    for (const z of axles)
      for (const sd of [-1, 1]) {
        wheel(sd, z);
        if (S.dual && z !== S.axleF) wheel(sd, z, true);
      }
    const flare = S.flareRole || 'paint', fwid = S.flareW || 0.03;
    // a strip lying on the side of the body, z0..z1 long and y0..y1 high, `out` proud of it
    const skin = (sd, z0, z1, y0, y1, out, r, nz, ny) => {
      nz = nz || 1; ny = ny || 3;
      for (let i = 0; i < nz; i++)
        for (let k = 0; k < ny; k++) {
          const za = z0 + ((z1 - z0) * i) / nz, zb = z0 + ((z1 - z0) * (i + 1)) / nz, ya = y0 + ((y1 - y0) * k) / ny, yb = y0 + ((y1 - y0) * (k + 1)) / ny;
          const X = (z, y) => sd * (surfX(z, y) + out);
          quad([X(za, ya), ya, za], [X(zb, ya), ya, zb], [X(zb, yb), yb, zb], [X(za, yb), yb, za], r);
        }
    };

    // a lofted piece from z0 to z1: P.w(z) half width seen from above, P.top(z) the top edge seen
    // from the side, P.crown(z) how much the middle rises above it, P.bottom(z) its underside, P.r
    // the shoulder radius, P.at extra stations (corners), P.caps the ends to close
    const loft = (P) => {
      const r = P.r || rs;
      // stations along the length: evenly, closer round the corners, and through each arch
      const zset = new Set();
      const add = (a, b, n) => { for (let i = 0; i <= n; i++) zset.add(+(a + ((b - a) * i) / n).toFixed(4)); };
      add(P.z0, P.z1, Math.ceil((P.z1 - P.z0) / 0.45));
      for (const [a, b, n] of P.at || []) add(a, b, n);
      if (P.arches !== false) for (const [o0, o1] of opens) { add(o0, o1, 6); zset.add(+(o0 - 0.003).toFixed(4)); zset.add(+(o1 + 0.003).toFixed(4)); }
      const st = [...zset].filter((z) => z >= P.z0 - 1e-6 && z <= P.z1 + 1e-6).sort((p, q) => p - q);
      // a cross-section: [x, y] up one side from the bottom, over the shoulder, across the crown
      const section = (z) => {
        const bt = P.bottom(z), top = P.top(z), w = P.w(z), c = P.crown ? P.crown(z) : 0;
        const mid = Math.max(bt, Math.min(S.sill + tuckH, top - r)), s0 = Math.max(mid, top - r);
        const band = S.twoTone ? Math.min(Math.max(yB - 0.2, mid), s0) : (mid + s0) / 2;
        const pts = [bt, mid, band, s0].map((y) => [w - inset(y, top, r), y]);
        for (const a of [0.5, 1.05, Math.PI / 2]) pts.push([w - r + r * Math.cos(a), Math.max(s0, top - r + r * Math.sin(a))]);
        const xs = Math.max(0.05, w - r);
        pts.push([xs * 0.5, top + c * 0.75], [0, top + c]);
        const ym = yFaceMax(z);
        if (ym < Infinity) for (const p of pts) p[1] = Math.max(bt, Math.min(p[1], ym));
        return pts;
      };
      // two-tone: everything from the band under the windows up is the second colour, judged by
      // height, so the raked nose keeps the body colour
      const roleOf = (...ys) => (S.twoTone && Math.min(...ys) >= yB - 0.2 - 0.002 ? 'paint2' : 'paint');
      let prev = null, pz = 0;
      for (const z of st) {
        const sec = section(z);
        if (prev) {
          for (const sd of [-1, 1])
            for (let j = 0; j < sec.length - 1; j++)
              quad([sd * prev[j][0], prev[j][1], pz], [sd * sec[j][0], sec[j][1], z], [sd * sec[j + 1][0], sec[j + 1][1], z], [sd * prev[j + 1][0], prev[j + 1][1], pz], roleOf(prev[j][1], sec[j][1]));
          if (P.under !== false) quad([-prev[0][0], prev[0][1], pz], [-sec[0][0], sec[0][1], z], [sec[0][0], sec[0][1], z], [prev[0][0], prev[0][1], pz], 'paintDark'); // underneath
        }
        prev = sec;
        pz = z;
      }
      // the ends, flat faces the lamps and grille sit on
      for (const z of P.caps) {
        const sec = section(z);
        for (let j = 0; j < sec.length - 1; j++) quad([-sec[j][0], sec[j][1], z], [sec[j][0], sec[j][1], z], [sec[j + 1][0], sec[j + 1][1], z], [-sec[j + 1][0], sec[j + 1][1], z], roleOf(sec[j][1], sec[j + 1][1]));
      }
    };
    if (LOFT) {
      const at = [[S.shield, S.shield, 1], [S.hatchBase, S.hatchBase, 1]];
      if (rF) at.push([L - rF, L, 3]);
      if (rake) at.push([L - rake, L, 2]);
      if (rR) at.push([bodyBack, bodyBack + rR, 2]);
      loft({ z0: bodyBack, z1: L, w: wp, top: topAt, crown: crownAt, bottom: bottomAt, at, caps: [L, bodyBack] });
    } else if (TRUCK) {
      const tc = S.crown != null ? S.crown : 0.03;
      // the body and cab behind the windscreen, its front face standing above the fenders
      loft({ z0: bodyBack, z1: S.shield, w: wRear, top: pieceTop([[bodyBack, yB - 0.03], [bodyBack + 0.05, yB], [S.shield, yB]]), bottom: bottomAt, at: [[bodyBack, bodyBack + tR, 2]], caps: [S.shield, bodyBack] });
      // the front: full width over the front wheels, its top the fenders (flat across under the bonnet)
      loft({ z0: S.shield, z1: L, w: wFront, top: fendTop, bottom: bottomAt, r: S.frontRound || 0.07, at: [[L - tF, L, 3], [L - 0.3, L - 0.3, 1], [L - 0.08, L - 0.08, 1]], caps: [L] });
      // the bonnet standing up between the fenders, crowned, rounded at its front corners
      loft({ z0: S.shield, z1: L, w: wHood, top: hoodTop, crown: (z) => tc * Math.min(1, (z - S.shield) / 0.3), bottom: (z) => fendTop(z) - 0.02, r: S.frontRound ? S.frontRound + 0.01 : 0.08, arches: false, under: false, at: [[L - tH, L, 3], [L - 0.06, L - 0.06, 1]], caps: [L] });
    } else {
      // above the wheel openings: nose, bonnet rising to the windscreen, the back (narrower bonnet
      // as its own piece when hoodW is set)
      if (S.hoodW) {
        prism([[S.shield, yA], [L, yA], [L, S.nose - 0.03], [L - 0.06, S.nose], [S.shield, yB]], -fw, fw, 'paint');
        prism([[bodyBack, yA], [S.shield, yA], [S.shield, yB], [bodyBack + 0.06, yB], [bodyBack, yB - 0.05]], -W, W, 'paint');
        // front fenders: the body's full width over the front wheels, either side of the bonnet,
        // stepping down at the front
        for (const sd of [-1, 1]) prism([[S.shield, yA], [L, yA], [L, yA + 0.1], [L - 0.25, yA + 0.17], [S.shield, yA + 0.22]], sd * fw, sd * W, 'paint');
      } else prism([[bodyBack, yA], [L, yA], [L, S.nose - 0.03], [L - 0.06, S.nose], [S.shield, yB], [bodyBack + 0.06, yB], [bodyBack, yB - 0.05]], -W, W, 'paint');
      // below it: solid between the wheel openings that fall under the body
      for (const [z0, z1] of solids) box(-W, W, S.sill, yA, z0, z1, 'paint', { bottom: true });
      // flat sides: fill between each round arch and the panel above it
      for (const [o0, o1] of opens)
        for (const sd of [-1, 1])
          for (let k = 0; k < 8; k++) {
            const za = o0 + ((o1 - o0) * k) / 8, zb = o0 + ((o1 - o0) * (k + 1)) / 8;
            quad([sd * W, bottomAt(za), za], [sd * W, bottomAt(zb), zb], [sd * W, yA, zb], [sd * W, yA, za], 'paint');
          }
    }
    // round wheel arches on every body: a black liner over each wheel and an arched lip round it
    for (const [o0, o1] of opens) {
      const zc = (o0 + o1) / 2, n = 8;
      for (const sd of [-1, 1]) {
        // a black liner under each arch, so the opening reads as a hole
        for (let k = 0; k < n; k++) {
          const za = o0 + ((o1 - o0) * k) / n, zb = o0 + ((o1 - o0) * (k + 1)) / n, ya = bottomAt(za), yb = bottomAt(zb);
          quad([sd * wi, ya, za], [sd * wi, yb, zb], [sd * (surfX(zb, yb) - 0.004), yb, zb], [sd * (surfX(za, ya) - 0.004), ya, za], 'trim');
        }
        // a lip following the arch round, and down each side of the opening to the sill
        const r0 = ah, r1 = ah + (S.flareW ? 0.07 : 0.045);
        const P = (th, r, out) => { const z = zc + r * Math.cos(th), y = Math.max(S.sill, archCy + r * Math.sin(th)); return [sd * (surfX(z, y) + out), y, z]; };
        for (let k = 0; k < 8; k++) {
          const a = (Math.PI * k) / 8, b = (Math.PI * (k + 1)) / 8;
          quad(P(a, r0, fwid), P(b, r0, fwid), P(b, r1, fwid), P(a, r1, fwid), flare);
          quad(P(a, r0, 0), P(b, r0, 0), P(b, r0, fwid), P(a, r0, fwid), flare);
        }
        for (const [za, zb] of [[o0 - (r1 - r0), o0], [o1, o1 + (r1 - r0)]]) {
          skin(sd, za, zb, S.sill + 0.06, archCy, fwid, flare, 1, 1);
          const ze = za < zc ? zb : za, ya = S.sill + 0.06, yb = archCy;
          quad([sd * surfX(ze, ya), ya, ze], [sd * (surfX(ze, ya) + fwid), ya, ze], [sd * (surfX(ze, yb) + fwid), yb, ze], [sd * surfX(ze, yb), yb, ze], flare);
        }
      }
    }
    for (const sd of [-1, 1]) {
      const x = sd * (W + 0.004);
      // a dark rocker strip between openings (black cladding all along on an SUV)
      for (const [z0, z1] of solids) {
        if (SMOOTH) {
          if (S.cladding) skin(sd, z0, z1, S.sill, S.sill + 0.17, 0.02, 'trim', Math.max(1, Math.round((z1 - z0) / 0.3)), 2);
          else if (z0 > bodyBack + 0.01 && z1 < L - 0.01) skin(sd, z0, z1, S.sill, S.sill + 0.03, 0.004, 'trim', 1, 1);
        } else if (S.cladding) box(sd * W, sd * (W + 0.02), S.sill, S.sill + 0.17, z0, z1, 'trim', { bottom: true });
        else if (z0 > bodyBack + 0.01 && z1 < L - 0.01) quad([x, S.sill, z0], [x, S.sill, z1], [x, S.sill + 0.06, z1], [x, S.sill + 0.06, z0], 'trim');
      }
      // door seams, each door's handle a little ahead of its back edge
      const bF = S.b ? S.b[0] + S.bw / 2 : 0, bR = S.b ? S.b[0] - S.bw / 2 : 0;
      const seams = S.seams || (S.doors === 4 ? [S.shield - 0.02, bF, bR, S.rearSeam] : [S.shield - 0.02, bR]);
      const handles = S.handles || (S.doors === 4 ? [bF + 0.06, S.rearSeam + 0.06] : [bR + 0.06]);
      for (const zs of seams) {
        if (SMOOTH) skin(sd, zs - 0.012, zs + 0.012, Math.max(S.sill + 0.06, bottomAt(zs) + 0.02), yB, 0.003, 'paintDark', 1, 4);
        else quad([x, S.sill + 0.06, zs - 0.012], [x, S.sill + 0.06, zs + 0.012], [x, yB, zs + 0.012], [x, yB, zs - 0.012], 'paintDark');
      }
      for (const h of handles) {
        const hx = sd * (surfX(h + 0.06, yB - 0.08) + 0.004);
        box(hx, hx + sd * 0.018, yB - 0.1, yB - 0.065, h, h + 0.12, 'trim');
      }
      // a police cruiser's doors in the light colour (black-and-white), between the windscreen and the back seam
      if (S.livery === 'police' && SMOOTH && S.rearSeam != null) skin(sd, S.rearSeam + 0.012, S.shield - 0.034, S.sill + 0.08, yB - 0.015, 0.0015, 'paint2', 6, 4);
      // an ambulance's band in the second colour, under the belt from end to end
      if (S.livery === 'ambulance' && SMOOTH) skin(sd, bodyBack + 0.12, L - 0.3, yB - 0.24, yB - 0.08, 0.0015, 'paint2', 10, 2);
      // black rub rails along a bus
      for (const ys of S.stripes || []) box(sd * (W - 0.004), sd * (W + 0.022), ys - 0.035, ys + 0.035, bodyBack + (TRUCK ? tR : 0) + 0.05, S.shield - 0.05, 'trim');
      // two-tone: the light colour comes down a band under the windows (a lofted body has it built in)
      if (S.twoTone && !LOFT) quad([x, yB - 0.2, bodyBack + 0.06], [x, yB - 0.2, L - 0.06], [x, yB, L - 0.06], [x, yB, bodyBack + 0.06], 'paint2');
    }

    // ---- the cabin: pillars, roof and glass on four leaning planes ----------------------------
    const hw0 = W - Math.max(0.04, rs), hw1 = hw0 - (S.tumble - 0.04), H = yR - yB;
    // a point on a side: v = 0 at the belt to 1 at the roof, z where it crosses height v
    const sideP = (sd, z, v) => [sd * (hw0 + (hw1 - hw0) * v), yB + H * v, z];
    const lineZ = (pair, v) => pair[0] + (pair[1] - pair[0]) * v;
    const A = [S.shield, S.shieldTop], A2 = [S.shield - S.pillarA, S.shieldTop - S.pillarA * 0.8];
    const Hb = [S.hatchBase, S.roofBack];
    // cabCorner: the back corners of the cabin rounded off top to bottom (a bus), this radius
    const cc = S.cabCorner || 0, HbS = [Hb[0] + cc, Hb[1] + cc], hwAt = (v) => hw0 + (hw1 - hw0) * v;
    const wins = (S.windows || [[null, [S.b[0] + S.bw / 2, S.b[1] + S.bw / 2]], [[S.b[0] - S.bw / 2, S.b[1] - S.bw / 2], S.c]]).map(([a, b]) => [a || A2, b]);
    // quarter: one more window behind the last, for a long roof (an estate, a people carrier)
    if (S.quarter && !S.windows) {
      const c = wins[wins.length - 1][1], za = [c[0] - 0.09, c[1] - 0.09], zb = [Hb[0] + 0.16, Hb[1] + 0.12];
      if (za[0] - zb[0] > 0.2 && za[1] - zb[1] > 0.2) wins.push([za, zb]);
    }
    const gTop = S.glassTop || 0.95; // windows stop this far up the cabin (0 belt, 1 roof); a panel above
    const g0 = 0.035, g1 = gTop - 0.03; // the glass runs from here to here up the side
    // a strip of a side between two pillar lines and two heights
    const sideQuad = (sd, za, zb, v0, v1, r, inset) => {
      const p = [sideP(sd, lineZ(za, v0), v0), sideP(sd, lineZ(zb, v0), v0), sideP(sd, lineZ(zb, v1), v1), sideP(sd, lineZ(za, v1), v1)];
      if (inset) for (const q of p) q[0] -= sd * inset;
      quad(p[0], p[1], p[2], p[3], r);
    };
    for (const sd of [-1, 1]) {
      sideQuad(sd, A, A2, 0, 1, top); // windscreen pillar
      let prev = A2;
      wins.forEach(([za, zb], i) => {
        if (Math.abs(za[0] - prev[0]) > 0.005 || Math.abs(za[1] - prev[1]) > 0.005) sideQuad(sd, prev, za, 0, 1, i === 1 && S.blackB !== false ? 'trim' : top);
        const fr = 0.018, sh = (p, d) => [p[0] + d, p[1] + d], za2 = sh(za, -fr), zb2 = sh(zb, fr);
        sideQuad(sd, za, zb, 0, g0, 'trim');
        sideQuad(sd, za, zb, g1, g1 + 0.02, 'trim');
        sideQuad(sd, za, zb, g1 + 0.02, 1, top);
        sideQuad(sd, za, za2, g0, g1, 'trim');
        sideQuad(sd, zb2, zb, g0, g1, 'trim');
        sideQuad(sd, za2, zb2, g0, g1, 'glass', 0.012);
        prev = zb;
      });
      sideQuad(sd, prev, HbS, 0, 1, top); // the back pillar (or a windowless side)
      if (cc) {
        const CP = (a, v) => [sd * (hwAt(v) - cc + cc * Math.cos(a)), yB + H * v, lineZ(Hb, v) + cc - cc * Math.sin(a)];
        for (let k = 0; k < 4; k++) {
          const a = (Math.PI / 2) * (k / 4), b = (Math.PI / 2) * ((k + 1) / 4);
          if (sd > 0) quad(CP(a, 0), CP(b, 0), CP(b, 1), CP(a, 1), top);
          else quad(CP(b, 0), CP(a, 0), CP(a, 1), CP(b, 1), top);
        }
      }
    }
    // the windscreen and the back: planes between the two sides
    const front = (u, v) => [u * (hw0 + (hw1 - hw0) * v), yB + H * v, lineZ(A, v)];
    const back = (u, v) => [u * (hwAt(v) - cc), yB + H * v, lineZ(Hb, v)];
    const plane = (P, u0, u1, v0, v1, r, dz) => {
      const a = P(u0, v0), b = P(u1, v0), c = P(u1, v1), d = P(u0, v1);
      if (dz) for (const q of [a, b, c, d]) q[2] += dz;
      quad(a, b, c, d, r);
    };
    plane(front, -1, 1, 0, 0.02, 'trim');
    plane(front, -1, 1, gTop, 1, top);
    plane(front, -1, 1, 0.02, gTop, 'glass', -0.01);
    if (S.splitScreen) plane(front, -0.025, 0.025, 0.04, gTop - 0.02, top, 0.004);
    const rg = S.rearGlass === undefined ? { u: 0.72, v0: 0.14, v1: 0.88 } : S.rearGlass;
    if (rg) {
      const { u, v0 } = rg, v1 = Math.min(rg.v1, gTop - 0.06);
      plane(back, -1, 1, 0, v0 - 0.04, top);
      plane(back, -u - 0.04, u + 0.04, v0 - 0.04, v0, 'trim');
      plane(back, -u - 0.04, u + 0.04, v1, v1 + 0.04, 'trim');
      plane(back, -u, u, v0, v1, 'glass', 0.01);
      plane(back, -1, 1, v1 + 0.04, 1, top);
      for (const sd of [-1, 1]) {
        plane(back, sd * u, sd * (u + 0.04), v0, v1, 'trim');
        plane(back, sd * (u + 0.04), sd, v0 - 0.04, v1 + 0.04, top);
      }
    } else {
      plane(back, -1, 1, 0, 1, top);
      for (const [u0, u1, v0, v1] of S.rearWindows || []) {
        plane(back, u0 - 0.03, u1 + 0.03, v0 - 0.03, v1 + 0.03, 'trim', -0.006);
        plane(back, u0, u1, v0, v1, 'glassDark', -0.01);
      }
      if (S.rearDoors) plane(back, -0.006, 0.006, 0, 1, 'paintDark', -0.012);
    }
    // wipers lying at the bottom of the windscreen
    for (const [x0, x1] of [[-0.75, -0.1], [0.02, 0.67]]) box(x0 * hw0, x1 * hw0, yB + 0.025, yB + 0.045, S.shield - 0.05, S.shield - 0.02, 'trim');
    // roof, with the headliner under it
    const roof = [[-hw1, yR, S.shieldTop], [hw1, yR, S.shieldTop], [hw1, yR, S.roofBack], [-hw1, yR, S.roofBack]];
    const bv = S.roofBevel != null ? S.roofBevel : LOFT ? 0.06 : 0;
    if (bv && cc) {
      // the same with the back corners rounded: an outer ring and an inner ring, bevel between
      const rise = Math.min(0.06, bv * 0.4), ri = Math.max(0, cc - bv), F = S.shieldTop, Bk = S.roofBack;
      const outer = [[-hw1, yR, F], [hw1, yR, F]], inner = [[-hw1 + bv, yR + rise, F - bv], [hw1 - bv, yR + rise, F - bv]];
      for (const sd of [1, -1])
        for (let k = 0; k <= 4; k++) {
          const a = (Math.PI / 2) * (sd > 0 ? k / 4 : 1 - k / 4);
          outer.push([sd * (hw1 - cc + cc * Math.cos(a)), yR, Bk + cc - cc * Math.sin(a)]);
          inner.push([sd * (hw1 - bv - ri + ri * Math.cos(a)), yR + rise, Bk + bv + ri - ri * Math.sin(a)]);
        }
      for (let i = 1; i < inner.length - 1; i++) tri(inner[0], inner[i], inner[i + 1], top);
      for (let i = 0; i < outer.length; i++) { const j = (i + 1) % outer.length; quad(outer[i], outer[j], inner[j], inner[i], top); }
    } else if (bv) {
      // a bevelled edge all round, the middle a little raised
      const rise = Math.min(0.06, bv * 0.4), inner = [[-hw1 + bv, yR + rise, S.shieldTop - bv], [hw1 - bv, yR + rise, S.shieldTop - bv], [hw1 - bv, yR + rise, S.roofBack + bv], [-hw1 + bv, yR + rise, S.roofBack + bv]];
      quad(inner[0], inner[1], inner[2], inner[3], top);
      for (let i = 0; i < 4; i++) quad(roof[i], roof[(i + 1) % 4], inner[(i + 1) % 4], inner[i], top);
    } else quad(roof[0], roof[1], roof[2], roof[3], top);
    quad(...roof.map((p) => [p[0] * 0.98, yR - 0.02, p[2]]), 'interior');
    if (S.roofRails)
      for (const sd of [-1, 1]) box(sd * (hw1 - 0.12), sd * (hw1 - 0.06), yR, yR + 0.05, S.roofBack + 0.12, S.shieldTop - 0.25, 'trim');
    if (S.roofLights)
      for (const [z, sgn] of [[S.shieldTop - 0.02, 1], [S.roofBack + 0.02, -1]])
        for (const sd of [-1, 1]) {
          box(sd * (hw1 - 0.32), sd * (hw1 - 0.14), yR - 0.24, yR - 0.08, z, z + sgn * 0.05, 'tail');
          box(sd * (hw1 - 0.56), sd * (hw1 - 0.38), yR - 0.24, yR - 0.08, z, z + sgn * 0.05, 'indicator');
        }

    // an emergency light bar across the roof: a black base, red lamps on the driver's side, blue on
    // the other, a clear one in the middle; and a black push bar in front of the bumper
    if (S.lightBar) {
      const zb = S.shieldTop - 0.38, hb = Math.min(hw1 - 0.06, 0.62);
      box(-hb, hb, yR - 0.01, yR + 0.05, zb - 0.13, zb + 0.13, 'trim', { bottom: true });
      box(-hb + 0.02, -0.09, yR + 0.05, yR + 0.13, zb - 0.11, zb + 0.11, 'beaconBlue');
      box(0.09, hb - 0.02, yR + 0.05, yR + 0.13, zb - 0.11, zb + 0.11, 'beaconRed');
      box(-0.09, 0.09, yR + 0.05, yR + 0.12, zb - 0.1, zb + 0.1, 'light');
    }
    if (S.pushBar) {
      const zf = L + 0.04, pb = 0.42, [b0, b1] = S.bumper;
      for (const sd of [-1, 1]) box(sd * (pb - 0.05), sd * (pb + 0.0), b0 - 0.12, S.nose + 0.02, zf, zf + 0.12, 'trim');
      for (const yb of [b0 + 0.02, S.nose - 0.06]) box(-pb, pb, yb - 0.03, yb + 0.03, zf + 0.12, zf + 0.17, 'trim');
      box(-pb - 0.02, pb + 0.02, b0 + 0.05, b1 - 0.02, zf - 0.04, zf + 0.0, 'trim');
    }

    // ---- inside: floor at the belt, dash, wheel, seats ------------------------------------------
    quad([-hw0 + 0.05, yB + 0.003, S.hatchBase + 0.05], [hw0 - 0.05, yB + 0.003, S.hatchBase + 0.05], [hw0 - 0.05, yB + 0.003, S.shield - 0.03], [-hw0 + 0.05, yB + 0.003, S.shield - 0.03], 'interiorDark');
    // the dash, kept behind the windscreen however far it leans back
    const glassZ = (y) => lineZ(A, Math.max(0, Math.min(1, (y - yB) / H)));
    const dashF = Math.min(S.shield - 0.06, glassZ(yB + 0.13) - 0.02);
    box(-hw0 + 0.04, hw0 - 0.04, yB, yB + 0.13, dashF - 0.36, dashF, 'interiorDark', { bottom: true });
    // the steering wheel, on the driver's (+x) side: a ring tilted back toward the driver, three
    // spokes, a hub and the column into the dash
    if (!lite) {
      const tilt = 0.45, C = [(Ve.rhd() ? -1 : 1) * (Math.min(0.36, hw0 - 0.45) + (W > 1 ? 0.25 : 0)), yB + 0.15, Math.min(S.shield - 0.52, glassZ(yB + 0.32) - 0.12)], Rw = 0.17, tube = 0.022, n = 12;
      const vv = [0, Math.cos(tilt), Math.sin(tilt)], nn = [0, -Math.sin(tilt), Math.cos(tilt)];
      const P = (r, a, d) => [C[0] + r * Math.cos(a), C[1] + vv[1] * r * Math.sin(a) + nn[1] * d, C[2] + vv[2] * r * Math.sin(a) + nn[2] * d];
      const seg = (r0, r1, a0, a1, d0, d1) => hexa([P(r0, a0, d0), P(r0, a1, d0), P(r1, a1, d0), P(r1, a0, d0), P(r0, a0, d1), P(r0, a1, d1), P(r1, a1, d1), P(r1, a0, d1)], 'trim');
      for (let i = 0; i < n; i++) seg(Rw - tube, Rw + tube, (i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI, -tube * 0.7, tube * 0.7);
      for (const a of [0, Math.PI, -Math.PI / 2]) seg(0.04, Rw - tube, a - 0.12, a + 0.12, -0.012, 0.012);
      for (let i = 0; i < 6; i++) seg(0.001, 0.05, (i / 6) * 2 * Math.PI, ((i + 1) / 6) * 2 * Math.PI, -0.03, 0.02); // hub
      const col0 = P(0, 0, 0.02), dir = nn;
      hexa([0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
        const dx = k % 4 === 1 || k % 4 === 2 ? 0.025 : -0.025, dyy = k < 4 ? -0.025 : 0.025, t = k % 4 >= 2 ? 0.28 : 0;
        return [col0[0] + dx, col0[1] + dyy + dir[1] * t, col0[2] + dir[2] * t];
      }), 'trim');
    }
    const seat = (x0, x1, z, tp, head) => {
      const lean = 0.09, t = 0.13;
      hexa([[x0, yB, z], [x1, yB, z], [x1, yB, z + t], [x0, yB, z + t], [x0, yB + tp, z - lean], [x1, yB + tp, z - lean], [x1, yB + tp, z - lean + t], [x0, yB + tp, z - lean + t]], 'interior', { bottom: true });
      for (const hx of head) box(hx - 0.12, hx + 0.12, yB + tp, yB + tp + 0.15, z - lean - 0.01, z - lean + 0.1, 'interior', { bottom: true });
    };
    const room = Math.min(H - 0.08, 0.5), sx = Math.min(0.6, hw0 - 0.1); // headrests stay under the headliner
    const fx = S.seats.benches ? 0 : 0; // (drivers sit on the +x side)
    seat(0.13 + fx, sx, S.seats.front, room - 0.17, [(0.13 + sx) / 2]);
    if (!S.seats.benches) seat(-sx, -0.13, S.seats.front, room - 0.17, [-(0.13 + sx) / 2]);
    if (S.seats.rear != null) seat(-hw0 + 0.1, hw0 - 0.1, S.seats.rear, S.seats.rearTop || room - 0.22, [-0.4, 0.4]); // under the back glass on a sedan
    for (const z of S.seats.rows || []) {
      if (S.seats.benches) for (const sd of [-1, 1]) seat(sd * 0.22, sd * (hw0 - 0.08), z, 0.42, []);
      else seat(-hw0 + 0.1, hw0 - 0.1, z, room - 0.22, [-0.4, 0.4]);
    }

    // ---- front ------------------------------------------------------------------------------
    // body front face runs from the sill to the bonnet edge (S.nose). Car layout from top to
    // bottom: a strip of body, the light row (black panel, chrome-ringed lamps, barred grille,
    // corner indicators), a strip of body, the wrap-round bumper with the plate, valance and lip.
    const fz = LOFT ? zFace(S.lightY) : L, ly = S.lightY, lx = S.lightX, lr = S.lightR || 0.072, [bu0, bu1] = S.bumper, bRole = S.bumperRole || 'trim';
    const fquad = (x0, x1, y0, y1, z, r) => quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], r);
    const grille = S.grille || 'bars';
    const ff = LOFT ? wp(L) : fw; // half width of the flat front face
    // a band round one end of the body that follows its rounded corners: e = 1 front, -1 back;
    // y0..y1 high, out(nz) metres proud (nz = how square-on to the end it is), from zIn metres back
    // along the side round to |x| = xIn
    const endBand = (e, sd, y0, y1, out, zIn, xIn, r) => {
      // at the front the band sits back on the raked face
      const back = e > 0 ? L - zFace((y0 + y1) / 2) : 0;
      const zEnd = (e > 0 ? L : bodyBack) - back, rc = Math.max(0.001, e > 0 ? rF : rR), zc = zEnd - e * rc, zs = zEnd - e * zIn;
      const pts = [[wp(zs + back), zs]];
      const ks = lite ? 4 : 8;
      for (let k = 0; k <= ks; k++) {
        const ang = ((Math.PI / 2) * k) / ks, p = [W - rc + rc * Math.cos(ang), zc + e * rc * Math.sin(ang)];
        if (e * (p[1] - zs) > 0.002 && p[0] > xIn + 0.002) pts.push(p);
      }
      pts.push([Math.min(xIn, pts[pts.length - 1][0]), zEnd]);
      const nrm = pts.map((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        let tx = b[0] - a[0], tz = b[1] - a[1];
        const l = Math.hypot(tx, tz) || 1;
        tx /= l; tz /= l;
        return e > 0 ? [tz, -tx] : [-tz, tx];
      });
      const O = (i, d) => { const o = typeof d === 'function' ? d(Math.abs(nrm[i][1])) : d; return [sd * (pts[i][0] + nrm[i][0] * o), pts[i][1] + nrm[i][1] * o]; };
      for (let i = 0; i < pts.length - 1; i++) {
        const a = O(i, out), b = O(i + 1, out), ai = O(i, -0.05), bi = O(i + 1, -0.05);
        quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], r);
        quad([a[0], y1, a[1]], [b[0], y1, b[1]], [bi[0], y1, bi[1]], [ai[0], y1, ai[1]], r);
        quad([a[0], y0, a[1]], [b[0], y0, b[1]], [bi[0], y0, bi[1]], [ai[0], y0, ai[1]], r);
      }
    };
    if (S.lightPanel !== false) box(-Math.min(fw - 0.17, ff - 0.01), Math.min(fw - 0.17, ff - 0.01), ly - 0.075, ly + 0.075, fz - 0.02, fz + 0.008, 'trim');
    if (grille === 'bars') {
      const gx = lx - 0.15;
      for (const yb of [-0.04, 0, 0.04]) box(-gx, gx, ly + yb - 0.007, ly + yb + 0.007, fz, fz + 0.016, 'grilleBar');
      box(-0.04, 0.04, ly - 0.06, ly + 0.06, fz, fz + 0.014, 'grilleBar');
    } else if (grille === 'slots') {
      for (const gx of range(-0.3, 0.3, 7)) box(gx - 0.022, gx + 0.022, ly - 0.13, ly + 0.11, fz - 0.01, fz + 0.004, 'trim');
    } else if (grille === 'tall') {
      const gx = S.grilleX || lx - 0.17, [g0y, g1y] = S.grilleY;
      box(-gx - 0.03, gx + 0.03, g0y - 0.03, g1y + 0.03, fz - 0.02, fz + 0.012, 'chrome');
      box(-gx, gx, g0y, g1y, fz - 0.02, fz + 0.016, 'trim');
      for (const yb of range(g0y + 0.04, g1y - 0.04, 5)) box(-gx, gx, yb - 0.008, yb + 0.008, fz, fz + 0.022, 'grilleBar');
    }
    if (S.twoTone) {
      // the V on the nose, in the light colour
      const zv = fz + 0.004, yt = yB - 0.02;
      quad([-ff * 0.8, yt, zv], [ff * 0.8, yt, zv], [0.2, yt - 0.45, zv], [-0.2, yt - 0.45, zv], 'paint2');
      fquad(-ff + 0.02, ff - 0.02, yt - 0.06, yt, zv + 0.001, 'paint2');
    }
    for (const sd of [-1, 1]) {
      if (S.lights === 'round') {
        discZ(sd * lx, ly, fz + 0.012, lr, 12, 'chrome');
        discZ(sd * lx, ly, fz + 0.02, lr * 0.8, 12, 'light');
      } else {
        box(sd * (lx - 0.11), sd * (lx + 0.11), ly - 0.055, ly + 0.055, fz, fz + 0.014, 'chrome');
        box(sd * (lx - 0.095), sd * (lx + 0.095), ly - 0.042, ly + 0.042, fz, fz + 0.02, 'light');
      }
      // indicators wrapping the corners
      if (LOFT) endBand(1, sd, ly - 0.05, ly + 0.05, 0.006, 0.12, ff - 0.14, 'indicator');
      else if (TRUCK) {
        // a truck's lamps sit on the fender fronts, an indicator above each
        const iy = ly + (S.lights === 'round' ? lr : 0.055) + 0.025;
        box(sd * (lx - 0.08), sd * (lx + 0.08), iy, iy + 0.05, fz, fz + 0.014, 'indicator');
      } else box(sd * (fw - 0.16), sd * (fw + 0.006), ly - 0.05, ly + 0.05, fz - 0.07, fz + 0.01, 'indicator');
      // side markers just behind the front wheels
      const smx = sd * surfX(fB - 0.16, ly);
      box(smx, smx + sd * 0.008, ly - 0.02, ly + 0.02, fB - 0.2, fB - 0.12, 'indicator');
    }
    // the bumpers: a thick bar across each end, returning down the sides (not at a bed's end)
    const rb = S.rearBumper || S.bumper;
    // the returns stop short of the wheel openings, so a short overhang never wraps over a wheel
    const roomF = opens.length ? L - opens[opens.length - 1][1] : 1, roomR = opens.length ? opens[0][0] - bodyBack : 1;
    const wrapF = Math.min(0.32, Math.max(0.04, roomF - 0.02)), wrapR = Math.min(0.32, Math.max(0.04, roomR - 0.02));
    for (const e of [1, -1]) {
      const [y0, y1] = e > 0 ? S.bumper : rb, z0 = e * (L - 0.1), z1 = e * (L + 0.09);
      if (LOFT) {
        // wrapped round the rounded corners: 9 cm proud across the end, 2 cm along the sides
        for (const sd of [-1, 1]) endBand(e, sd, y0, y1, (nz) => 0.015 + 0.055 * nz, e > 0 ? wrapF : wrapR, 0, e > 0 || bRole === 'paint' ? bRole : 'trim');
        const lx2 = (e > 0 ? wp(L) : wp(bodyBack)) - 0.04;
        box(-lx2, lx2, S.sill, S.sill + 0.035, Math.min(e * (L - 0.05), e * (L + 0.035)), Math.max(e * (L - 0.05), e * (L + 0.035)), 'trim', { bottom: true });
        continue;
      }
      box(-W - 0.02, W + 0.02, y0, y1, Math.min(z0, z1), Math.max(z0, z1), e > 0 ? bRole : 'trim', { bottom: true });
      if (e < 0 && S.bed) continue;
      for (const sd of [-1, 1]) box(sd * W, sd * (W + 0.02), y0, y1, Math.min(e * (L - (e > 0 ? wrapF : wrapR)), z0), Math.max(e * (L - (e > 0 ? wrapF : wrapR)), z0), e > 0 ? bRole : 'trim', { bottom: true });
      box(-W + 0.06, W - 0.06, S.sill, S.sill + 0.035, Math.min(e * (L - 0.05), e * (L + 0.035)), Math.max(e * (L - 0.05), e * (L + 0.035)), 'trim', { bottom: true }); // a lip under the valance
    }
    fquad(-0.2, 0.2, bu0 + 0.025, Math.min(bu1 - 0.025, bu0 + 0.13), L + 0.093, 'plate');
    // bonnet creases
    if (!S.noCreases) {
      const hood = (z) => S.nose + ((yB - S.nose) * (L - 0.06 - z)) / (L - 0.06 - S.shield);
      for (const xc of [-fw * 0.53, fw * 0.53]) {
        const za = L - 0.08, zb = S.shield + 0.04;
        const cr = (z) => crownAt(z) * Math.max(0, 1 - (xc / Math.max(0.05, wp(z) - rs)) ** 2);
        quad([xc - 0.008, hood(za) + cr(za) + 0.004, za], [xc + 0.008, hood(za) + cr(za) + 0.004, za], [xc + 0.008, hood(zb) + cr(zb) + 0.004, zb], [xc - 0.008, hood(zb) + cr(zb) + 0.004, zb], 'paintDark');
      }
    }
    // mirrors on stalks at the bottom of the windscreen pillars
    const ms = S.mirror || 1;
    for (const sd of [-1, 1]) {
      box(sd * (hw0 - 0.01), sd * (hw0 + 0.06 * ms), yB + 0.05, yB + 0.08, S.shield - 0.16, S.shield - 0.12, 'trim');
      box(sd * (hw0 + 0.05 * ms), sd * (hw0 + 0.16 * ms), yB + 0.03, yB + 0.03 + 0.12 * ms * (ms > 1 ? 1.6 : 1), S.shield - 0.2, S.shield - 0.1, 'trim');
    }
    // a stop arm folded against the driver's side, behind the front window
    if (S.stopArm) {
      box(W + 0.02, W + 0.04, yB + 0.05, yB + 0.11, S.shield - 1.2, S.shield - 0.7, 'trim');
      discX(W + 0.05, yB + 0.08, S.shield - 0.95, 0.2, 8, 'stop', Math.PI / 8);
    }

    // ---- back -------------------------------------------------------------------------------
    const rz = -L, [t0, t1] = S.tail || [0.555, 0.76], tx = S.tailX || 0.46;
    if (S.trunk) {
      // the boot lid: across behind the back glass, back along each side, down across the back face
      const zt = S.hatchBase - 0.06, sm = 0.008, xt = Math.min(W - 0.07, wp(zt) - rs - 0.01), xr = Math.min(W - 0.07, wp(rz) - Math.max(0.03, rs * 0.6));
      const yt = yB + 0.004 + crownAt(zt) * (1 - (xt / Math.max(0.05, wp(zt) - rs)) ** 2);
      quad([-xt, yt, zt - sm], [xt, yt, zt - sm], [xt, yt, zt + sm], [-xt, yt, zt + sm], 'paintDark');
      for (const sd of [-1, 1]) quad([sd * xt - sm, yt, zt], [sd * xt + sm, yt, zt], [sd * xr + sm, yB - 0.04, rz], [sd * xr - sm, yB - 0.04, rz], 'paintDark');
      quad([-xr, 0.785 - sm, rz - 0.003], [xr, 0.785 - sm, rz - 0.003], [xr, 0.785 + sm, rz - 0.003], [-xr, 0.785 + sm, rz - 0.003], 'paintDark');
    }
    const tm = t0 + (t1 - t0) * 0.27;
    for (const sd of [-1, 1]) {
      if (LOFT) {
        // wrapped round the back corners
        endBand(-1, sd, tm, t1, 0.012, 0.1, tx, 'tail');
        endBand(-1, sd, t0, tm, 0.012, 0.1, tx, 'indicator');
      } else {
        box(sd * tx, sd * (W + 0.004), tm, t1, rz - 0.012, rz + 0.04, 'tail');
        box(sd * tx, sd * (W + 0.004), t0, tm, rz - 0.012, rz + 0.04, 'indicator');
      }
      box(sd * tx, sd * (tx + 0.1), t0, tm, rz - 0.016, rz + 0.04, 'light'); // reversing lamp
    }
    if (S.rearDoors) {
      fquad(0.006, -0.006, rb[1] + 0.02, yB - 0.03, rz - 0.004, 'paintDark');
      for (const sd of [-1, 1]) box(sd * 0.03, sd * 0.1, yB - 0.25, yB - 0.21, rz - 0.02, rz, 'chrome');
    }
    const py = S.bed ? rb[0] + 0.02 : t0;
    if (!S.bed) box(-0.25, 0.25, py, py + 0.145, rz - 0.006, rz + 0.04, 'trim'); // plate recess
    fquad(0.2, -0.2, py + 0.015, py + 0.125, S.bed ? rz - 0.093 : rz - 0.009, 'plate');
    if (rg && !S.trunk && !S.bed) box(-0.08, 0.08, t1 - 0.04, t1 - 0.015, rz - 0.012, rz + 0.04, 'chrome'); // hatch handle
    // a spare wheel hung on the back
    if (S.spare) {
      const R = S.wheelR * 0.95, cy = Math.max(rb[1] + R + 0.06, yB - 0.1), z1 = rz - 0.04, z0 = z1 - S.wheelW;
      wheelOn((t, a, rad) => [rad * Math.cos(a), cy + rad * Math.sin(a), z1 + (z0 - z1) * t], R);
    }

    // ---- a bed behind the cab ---------------------------------------------------------------
    if (S.bed) {
      const B = S.bed, R = S.wheelR;
      // the chassis rails, cab to tail, and a step and fuel tank under each door
      for (const sd of [-1, 1]) box(sd * 0.42, sd * 0.56, R + 0.2, R + 0.42, -L + 0.05, bodyBack + 0.1, 'trim', { bottom: true });
      for (const sd of [-1, 1]) {
        box(sd * (W - 0.32), sd * (W - 0.02), R * 0.75, R * 1.5, bodyBack + 0.25, fB - 0.15, 'chrome');
        box(sd * (W - 0.3), sd * W, S.sill - 0.18, S.sill - 0.12, fB - 0.6, fB - 0.1, 'chrome'); // step
      }
      // fenders over the rear axles, mud flaps behind them
      const ra0 = Math.min(...rearAxles) - R - 0.18, ra1 = Math.max(...rearAxles) + R + 0.18;
      for (const sd of [-1, 1]) {
        box(sd * (W - S.wheelW * 2 - 0.08), sd * (W + 0.02), 2 * R + 0.1, 2 * R + 0.16, ra0, ra1, 'trim');
        box(sd * (W - S.wheelW * 2 - 0.05), sd * W, 0.25, 2 * R + 0.1, ra0 - 0.03, ra0, 'trim', { bottom: true });
      }
      // an exhaust stack up behind the cab
      box(W - 0.3, W - 0.18, R + 0.4, yR + 0.45, bodyBack - 0.2, bodyBack - 0.08, 'chrome');
      if (B.type === 'tank') {
        const cy = R + 0.42 + B.ry + 0.08, n = 16;
        const ring = (z, i, s) => {
          const a = (i / n) * 2 * Math.PI;
          return [B.rx * s * Math.cos(a), cy + B.ry * s * Math.sin(a), z];
        };
        for (let i = 0; i < n; i++) {
          quad(ring(B.z0, i, 1), ring(B.z1, i, 1), ring(B.z1, i + 1, 1), ring(B.z0, i + 1, 1), 'tank');
          // domed ends
          tri([0, cy, B.z1 + 0.12], ring(B.z1, i + 1, 1), ring(B.z1, i, 1), 'tank');
          tri([0, cy, B.z0 - 0.12], ring(B.z0, i, 1), ring(B.z0, i + 1, 1), 'tank');
          // bands round it
          for (const zb of range(B.z0 + 0.3, B.z1 - 0.3, 4)) quad(ring(zb - 0.04, i, 1.012), ring(zb + 0.04, i, 1.012), ring(zb + 0.04, i + 1, 1.012), ring(zb - 0.04, i + 1, 1.012), 'tankBand');
        }
        // a walkway along the top with hatches, a ladder up the back, a cradle under it
        box(-0.28, 0.28, cy + B.ry - 0.02, cy + B.ry + 0.03, B.z0 + 0.4, B.z1 - 0.4, 'trim');
        for (const zh of range(B.z0 + 0.9, B.z1 - 0.9, 3)) box(-0.18, 0.18, cy + B.ry + 0.03, cy + B.ry + 0.12, zh - 0.18, zh + 0.18, 'chrome');
        for (const sd of [-1, 1]) {
          // hand rails: a thin rail on posts each side of the walkway
          box(sd * 0.26, sd * 0.285, cy + B.ry + 0.33, cy + B.ry + 0.355, B.z0 + 0.4, B.z1 - 0.4, 'chrome');
          for (const zp of range(B.z0 + 0.42, B.z1 - 0.42, 6)) box(sd * 0.26, sd * 0.285, cy + B.ry + 0.03, cy + B.ry + 0.34, zp - 0.012, zp + 0.012, 'chrome');
        }
        for (const xr of [0.25, 0.55]) box(xr, xr + 0.04, R + 0.4, cy + B.ry + 0.1, B.z0 - 0.18, B.z0 - 0.14, 'trim');
        for (const yr of range(R + 0.6, cy + B.ry - 0.05, 6)) box(0.25, 0.59, yr - 0.015, yr + 0.015, B.z0 - 0.18, B.z0 - 0.14, 'trim');
        for (const sd of [-1, 1]) box(sd * 0.3, sd * (B.rx * 0.8), R + 0.4, cy - B.ry * 0.6, B.z0 + 0.2, B.z1 - 0.2, 'trim', { bottom: true });
        // hose cabinets between the cab and the rear wheels
        for (const sd of [-1, 1]) box(sd * (W - 0.5), sd * (W - 0.02), R + 0.15, cy - B.ry * 0.55, ra1 + 0.15, bodyBack - 0.35, 'paint');
      }
    }

    return Object.assign({ type: S }, Ve.pack(lists));
  }
  const cache = new Map();
  // Build any spec, not just a built-in one (the Vehicle Designer edits a copy of a type's
  // measurements). Not cached here: the caller keys its own cache on the spec.
  Ve.make = (S, lite) => make(S, !!lite);
  // right-hand drive: the steering wheel on the other side, where traffic drives on the left
  Ve.rhd = () => !!(MB.doc && MB.doc.world && MB.doc.world.meta && MB.doc.world.meta.driveSide === 'left');
  Ve.shape = function (id, lite) {
    const S = Ve.get(id);
    if (!S) return null;
    const key = lite ? id + ':lite' : id + (Ve.rhd() ? ':rhd' : '');
    let m = cache.get(key);
    if (!m) cache.set(key, (m = make(S, !!lite)));
    return m;
  };

  // Put one vehicle into triangle sinks {solid, glass, paint, chrome}, each with .tri(a, b, c,
  // colour); a missing paint/chrome sink falls back to solid, a missing glass sink drops the glass.
  // pal maps a role to a colour. o: {x, y, z, ang, s} like Geo.box (local +z turns to
  // (-sin ang, cos ang) in x/z); o.lite takes the cheaper build parked cars use.
  Ve.emit = function (id, sinks, pal, o) {
    const m = Ve.shape(id, o.lite);
    if (!m) return 0;
    Ve.emitShape(m, sinks, pal, Ve.placer(o));
    return m.count;
  };
  // the transform emit places a shape with: o {x, y, z, ang, s} -> P(pos, j), the point at pos[j..j+2]
  Ve.placer = (o) => {
    const cs = Math.cos(o.ang || 0), sn = Math.sin(o.ang || 0), s = o.s || 1;
    return (pos, j) => {
      const x = pos[j] * s, y = pos[j + 1] * s, z = pos[j + 2] * s;
      return [o.x + x * cs - z * sn, o.y + y, o.z + x * sn + z * cs];
    };
  };
  // one packed shape into the sinks through P (Ve.placer); returns how many triangles went in.
  // vehicle-designs.js emits its body and its parts through this too.
  Ve.emitShape = function (m, sinks, pal, P) {
    let n = 0;
    for (const k of Ve.SINKS) {
      const sink = sinks[k] || (k === 'glass' ? null : sinks.solid);
      if (!sink || !m[k]) continue;
      const { pos, roles, count } = m[k];
      for (let i = 0; i < count; i++) sink.tri(P(pos, i * 9), P(pos, i * 9 + 3), P(pos, i * 9 + 6), pal[roles[i]] || pal.paint);
      n += count;
    }
    return n;
  };

  // A seeded body for a parked car.
  Ve.PARKED = ['hatchback', 'sedan', 'sedan', 'suv'];
  // where traffic keeps left (a Japanese map: world.meta.driveSide) a third and more are kei wagons
  Ve.PARKED_JP = ['kei-wagon', 'kei-wagon', 'hatchback', 'kei-wagon', 'sedan', 'hatchback', 'kei-wagon', 'suv'];
  Ve.parkedShape = (seed) => {
    const list = MB.roads && MB.roads.driveSide && MB.roads.driveSide() === 'left' ? Ve.PARKED_JP : Ve.PARKED;
    return list[Math.abs(Math.floor(Math.sin(seed * 3.7 + 1.3) * 1e4)) % list.length];
  };
  // A seeded pick of paint and interior for a parked car.
  Ve.colours = function (seed) {
    const h = (n) => {
      const x = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
      return x - Math.floor(x);
    };
    return { paint: Ve.PAINTS[Math.floor(h(1) * Ve.PAINTS.length)], interior: Ve.INTERIORS[Math.floor(h(2) * Ve.INTERIORS.length)] };
  };

  // As a placeable model for the Objects tool: {id: 'vehicle:hatchback', name, len, w, h}
  Ve.PREFIX = 'vehicle:';
  Ve.asset = function (aid) {
    if (!aid || aid.indexOf(Ve.PREFIX) !== 0) return null;
    const S = Ve.get(aid.slice(Ve.PREFIX.length));
    return S ? { id: aid, name: S.name, len: S.len, w: S.wid + 0.3, h: S.hgt, replaces: [], vehicle: S.id, paint: S.paint || null, paint2: S.paint2 || null, interior: S.interior || null, twoTone: !!(S.twoTone || S.livery) } : null;
  };
  Ve.placeable = () => Ve.TYPES.map((S) => Ve.asset(Ve.PREFIX + S.id));
})();
