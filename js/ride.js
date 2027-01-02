// Riding: get on a placed scooter in Walk Around and ride it (SCOOTER_PLAN.md, step 3).
// Near an unfolded scooter, E gets on; W throttles, S brakes (stopped, S paddles back slowly),
// A / D steer, E again brakes to a stop and steps off to the left. On foot, F folds or unfolds
// the nearest scooter. Nothing is saved: when Walk Around ends every scooter goes back to where
// it was placed.
//
// A placed scooter is drawn in the map's merged objects until it is touched; then the 3D view
// hides it (walkHost.hideObject) and a live copy stands in: one mesh per moving part (assets.js
// parts), each turned by A.partMatrices, so steering, spinning wheels, the stand, the fold and
// the lean cost a matrix each, not a re-upload.
//
// The ride is a bicycle model: the heading turns at v tan(bar) / wheelbase; the bar's reach
// shrinks with speed; the scooter leans into the turn (atan(v^2 / (r g)), at most 25 degrees);
// each wheel follows the ground on its own (kerbs up to ride.handling.kerb roll up), so it
// pitches. Collisions use walk.js's own slices (three circles: back wheel, deck, front wheel).
//
// Coordinates: map x / y (north = +y), h = height; three.js is (x, h, -y). Scooter model frame:
// +Y up, +Z forward, +X the rider's left (tools/scooter_import.py).
(function () {
  const MB = window.MB;
  const R = (MB.ride = {});
  const deg = Math.PI / 180, G = 9.81;
  const REACH = 1.5; // how near you must be to get on or fold
  const BLEND = 0.4, FOLD_TIME = 0.6;
  const LEAN_MAX = 25, WATER = 0.25; // deeper water than this stops a scooter
  const BUMP_SPEED = 3; // a head-on hit faster than this stops dead, with a bump
  // Test phase: the scooter goes this many times its ride settings' top speed and acceleration
  // (the model's own handling, and so the Godot export, stay as imported). The bars' reach
  // shrinks with speed / BOOST, so it turns as it did at the same share of its top speed.
  const BOOST = 2;
  R.BOOST = BOOST;

  let ctx = null; // from walk.js: THREE, host, me, view, keys, set, mesh(), groundAt, pushOut, ...
  let list = []; // the map's rideables this walk: see take()
  let ride = null; // {s, phase, t, from, to}: the scooter being ridden
  let flash = null, flashT = 0; // a refusal shown for a moment
  let version = 0; // bumped when a live scooter settles somewhere new (walk.js's collision index)
  let bump = 0; // the camera bump, decaying
  let carry = null; // the folded scooter strapped to the walker's back

  const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const toward = (v, goal, step) => (v < goal ? Math.min(goal, v + step) : Math.max(goal, v - step));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  // map heading -> three.js rotation.y for a model facing +z (as walk.js faceAngle)
  const face = (hd) => Math.atan2(Math.cos(hd), -Math.sin(hd));

  // ---- the scooters -----------------------------------------------------------------------------
  // Each: the placed object, its asset, and where it is now: rx, ry the back wheel's contact (map),
  // hd the heading, zR / zF each wheel's height, and its pose.
  function fromObject(o, a) {
    const P = a.ride.parts, s = (MB.objects.scaleOf ? MB.objects.scaleOf(o) : 1);
    const zR = P.wheelR ? partPivot(a, 'wheel_r')[2] : -a.ride.wheelbase / 2;
    const hd = ((o.angle || 0) * Math.PI) / 180;
    // where the placement put the model's (0, base, zR): see view3d rebuildObjects / A.addTextured
    const ang = Math.atan2(-Math.cos(hd), -Math.sin(hd)), cs = Math.cos(ang), sn = Math.sin(ang);
    const lx = (0 - a.cx) * s, lz = (zR - a.cz) * s;
    const X = lx * cs - lz * sn, Z = lx * sn + lz * cs;
    const z = ctx.stander(o.x, o.y);
    const pk = A().parkedPose(a, !!o.folded);
    return {
      o, a, id: o.id, s, hd, rx: o.x + X, ry: o.y - Z, zR: z, zF: z, vzR: 0, vzF: 0, v: 0,
      L: (a.ride.wheelbase || 0.8) * s, back: zR, // the back wheel's model z
      folded: !!o.folded, steer: pk.steer, stand: pk.stand, lean: pk.lean, fold: pk.fold, spinF: 0, spinR: 0,
      anim: null, live: null,
    };
  }
  const A = () => MB.assets;
  // a part's pivot in the model frame, at rest
  function partPivot(a, name) {
    const m = A().partMatrices(a, {}).get(name);
    return m ? [m[12], m[13], m[14]] : [0, 0, 0];
  }
  // map direction of a heading, and the scooter's points
  const fwd = (hd) => [Math.cos(hd), Math.sin(hd)];
  const front = (s) => { const f = fwd(s.hd); return [s.rx + f[0] * s.L, s.ry + f[1] * s.L]; };
  const middle = (s) => { const f = fwd(s.hd); return [s.rx + f[0] * s.L / 2, s.ry + f[1] * s.L / 2]; };

  // swap the placed copy for a live one (parts as meshes)
  function take(s) {
    if (s.live) return s.live;
    const THREE = ctx.THREE, a = s.a, grp = new THREE.Group();
    grp.name = 'ride:' + s.id;
    grp.matrixAutoUpdate = false;
    const mat = ctx.host.objectMat(a), K = a.paintable ? A().paintK(a, MB.objects.paintOf ? MB.objects.paintOf(s.o) : null) : null;
    const meshes = new Map();
    for (const pt of a.parts) {
      const g = new THREE.BufferGeometry(), n = pt.pos.length / 9;
      g.setAttribute('position', new THREE.Float32BufferAttribute(pt.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(pt.uv, 2));
      const col = new Float32Array(n * 9);
      for (let t = 0; t < n; t++) {
        const c = K && pt.paint && pt.paint[t] === 1 ? K : [1, 1, 1];
        for (let k = 0; k < 3; k++) col.set(c, t * 9 + k * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.computeVertexNormals();
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat);
      m.matrixAutoUpdate = false;
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      grp.add(m);
      meshes.set(pt.name, m);
    }
    ctx.host.scene.add(grp);
    if (MB.sunShadow) MB.sunShadow.movers.add(grp);
    ctx.host.hideObject(s.id, true);
    s.live = { grp, meshes };
    place(s);
    version++;
    return s.live;
  }
  function drop(s) {
    if (!s.live) return;
    s.live.grp.parent && s.live.grp.parent.remove(s.live.grp);
    if (MB.sunShadow) MB.sunShadow.movers.delete(s.live.grp);
    for (const m of s.live.meshes.values()) m.geometry.dispose();
    s.live = null;
  }
  // the scooter's model -> three.js matrix (no lean: the lean is the parts' root), as a THREE.Matrix4
  function bodyMatrix(s, out) {
    const THREE = ctx.THREE, pitch = Math.atan2(s.zF - s.zR, s.L);
    const m = out || new THREE.Matrix4(), t = new THREE.Matrix4();
    m.makeTranslation(s.rx, s.zR, -s.ry);
    m.multiply(t.makeRotationY(face(s.hd)));
    m.multiply(t.makeRotationX(-pitch));
    m.multiply(t.makeScale(s.s, s.s, s.s));
    m.multiply(t.makeTranslation(0, -s.a.base, -s.back));
    return m;
  }
  function pose(s) {
    return { steer: s.steer, fold: s.fold, stand: s.stand, lean: s.lean, spinF: s.spinF, spinR: s.spinR };
  }
  // put the live copy where the scooter is, in its pose
  function place(s) {
    if (!s.live) return;
    const grp = s.live.grp;
    if (s !== carry) bodyMatrix(s, grp.matrix); // (carried: R.carryTick places it on the back)
    grp.matrixWorldNeedsUpdate = true;
    const world = A().partMatrices(s.a, pose(s));
    for (const [name, m] of s.live.meshes) {
      const w = world.get(name);
      if (w) m.matrix.fromArray(w);
      m.matrixWorldNeedsUpdate = true;
    }
  }
  // where the rider stands (the deck, leaned with the scooter), as a three.js matrix
  function deckMatrix(s, out) {
    const THREE = ctx.THREE, rd = s.a.ride.rider || {};
    const m = bodyMatrix(s, out);
    const lean = new THREE.Matrix4().fromArray(A().partMatrices(s.a, { lean: s.lean }).get('body') || new THREE.Matrix4().elements);
    m.multiply(lean);
    const dz = rd.deckBack != null ? (rd.deckBack + rd.deckFront) / 2 - 0.03 : 0;
    m.multiply(new THREE.Matrix4().makeTranslation(0, rd.deckTop || 0.15, dz));
    m.multiply(new THREE.Matrix4().makeScale(1 / s.s, 1 / s.s, 1 / s.s));
    return m;
  }

  // the nearest scooter within reach of the walker (not one mid-fold)
  function nearest() {
    let best = null, bd = REACH;
    for (const s of list) {
      if ((ride && ride.s === s) || s === carry) continue;
      const [mx, my] = middle(s), d = Math.hypot(mx - ctx.me.x, my - ctx.me.y);
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }
  function say(text) { flash = text; flashT = 1.6; }

  // ---- walk.js calls these ------------------------------------------------------------------------
  R.attach = (c) => { ctx = c; };
  R.begin = function () {
    R.end();
    const O = MB.objects;
    if (!ctx || !O || !A()) return;
    for (const o of MB.doc.list('objects')) {
      const a = O.asset(o);
      if (a && a.rideable && a.parts && a.parts.length) list.push(fromObject(o, a));
    }
  };
  // Test phase: Walk Around starts with a folded scooter on your back (not one of the map's: it
  // goes when the walk ends). E puts it down, unfolded and ready to ride.
  R.giveScooter = function (assetId) {
    const a = A() && A().get(assetId || 'escooter-folding');
    if (!ctx || !a || !a.rideable || !a.parts || !a.parts.length || carry || ride) return false;
    const me = ctx.me, o = { id: 'walk-scooter', asset: a.id, x: me.x, y: me.y, angle: (me.heading * 180) / Math.PI, folded: true };
    const s = fromObject(o, a);
    s.own = true;
    list.push(s);
    pickUp(s);
    return true;
  };
  R.end = function () {
    for (const s of list) drop(s);
    list = [];
    ride = null;
    carry = null;
    flash = null;
    bump = 0;
    if (ctx && ctx.host && ctx.host.hideObject) ctx.host.hideObject(null);
    version++;
  };
  R.riding = () => !!ride;
  R.carrying = () => !!carry;
  R.version = () => version;
  // the parts of scooters standing somewhere (not the one ridden): walk.js bumps into them
  R.colliders = () => {
    const out = [];
    for (const s of list) if (s.live && !(ride && ride.s === s) && s !== carry) for (const m of s.live.meshes.values()) out.push(m);
    return out;
  };
  R.bump = () => bump;
  R.lean = () => (ride ? ride.s.lean : 0);
  // what the walker can do here, for the HUD
  R.prompt = function () {
    if (flash) return flash;
    if (ride) return ride.phase === 'ride' ? 'E: get off' : '';
    if (carry) return 'E: put it down';
    const s = nearest();
    if (!s || s.anim) return '';
    if (s.folded) return s.a.ride.parts.fold ? 'E: pick up · F: unfold' : '';
    return 'E: ride' + (s.a.ride.parts.fold ? ' · F: fold' : '');
  };

  // E
  R.use = function () {
    if (ride) {
      if (ride.phase === 'ride') ride.phase = 'stop'; // brake to a stop, then step off
      return;
    }
    if (carry) return putDown();
    const s = nearest();
    if (!s) return;
    if (s.anim) return;
    if (s.folded) return pickUp(s);
    take(s);
    const me = ctx.me;
    ride = {
      s, phase: 'mount', t: 0,
      from: { x: me.x, y: me.y, z: me.z, yaw: face(me.heading) },
      pose0: { steer: s.steer, stand: s.stand, lean: s.lean },
    };
    version++;
  };
  // F
  R.fold = function () {
    if (ride) return say('Get off first: E');
    if (carry) return say('Put it down first: E');
    const s = nearest();
    if (!s || s.anim || !s.a.ride.parts.fold) return;
    take(s);
    s.folded = !s.folded;
    s.anim = { t: 0, steer0: s.steer, fold0: s.fold };
  };

  // ---- carrying a folded scooter on the back -------------------------------------------------------
  // E by a folded scooter straps it to the walker's back (stand up, upright); E again puts it down
  // in front of you and unfolds it onto its stand, ready to ride. The pack rides on the upper
  // spine bone, so it sways with the walk and leans with a run.
  function pickUp(s) {
    take(s);
    carry = s;
    s.stand = 0;
    s.lean = 0;
    s.steer = 0;
    place(s);
    version++;
  }
  function putDown() {
    const s = carry, me = ctx.me, f = fwd(me.heading);
    // in front of you, else to either side; it faces the way you do
    for (const [ax, ay] of [[f[0], f[1]], [-f[1], f[0]], [f[1], -f[0]]]) {
      const mx = me.x + ax * 0.75, my = me.y + ay * 0.75;
      const z = ctx.standAt(mx, my, me.z + 0.2);
      if (z == null || Math.abs(z - me.z) > 0.5) continue;
      s.hd = me.heading;
      s.rx = mx - f[0] * s.L / 2; s.ry = my - f[1] * s.L / 2;
      s.zR = s.zF = z;
      s.vzR = s.vzF = 0;
      s.v = 0;
      carry = null;
      s.folded = false; // re-deployed: unfolds onto its stand
      s.anim = { t: 0, steer0: s.steer, fold0: s.fold, stand0: s.stand, lean0: s.lean };
      place(s);
      version++;
      return;
    }
    say('No room to put it down here');
  }
  // the pack's place, each frame: the walker's mesh matrix (three.js), its pose's bone matrices
  const idleSpine = new Map();
  R.carryTick = function (meshMatrix, mats, frame, scale) {
    if (!carry || !carry.live || !mats) return;
    const THREE = ctx.THREE, PD = MB.personDesigns, B = PD.bones(frame), b = B.spine_03 != null ? B.spine_03 : B.spine_02;
    let idle = idleSpine.get(frame);
    if (!idle) {
      const im = PD.poseMatrices(frame, PD.samplePose(frame, 'idle', 0, PD.newPose(frame))).world;
      idle = new THREE.Matrix4().fromArray(im, b * 16);
      idleSpine.set(frame, idle);
    }
    const s = carry, ext = packExtent(s);
    const now = new THREE.Matrix4().fromArray(mats.world, b * 16);
    const m = carry.live.grp.matrix;
    // in the idle pose (kit units): slung side-on across the back like a guitar, its length up
    // and tilted a little, its side against the back, the thin bars the only thing standing out.
    // Model axes -> the person's: z (length) up, y (folded height) across to the right, x (width)
    // backward.
    const sp = new THREE.Vector3().setFromMatrixPosition(idle);
    const sling = new THREE.Matrix4().set(0, -1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0, 0, 0, 1);
    const packIdle = new THREE.Matrix4().makeTranslation(sp.x, sp.y - 0.15 / scale, sp.z - (0.14 + ext.halfW * s.s) / scale)
      .multiply(new THREE.Matrix4().makeRotationZ(-15 * deg))
      .multiply(sling)
      .multiply(new THREE.Matrix4().makeScale(s.s / scale, s.s / scale, s.s / scale))
      .multiply(new THREE.Matrix4().makeTranslation(-ext.cx, -ext.cy, -ext.cz));
    m.copy(meshMatrix).multiply(new THREE.Matrix4().makeScale(scale, scale, scale)).multiply(now).multiply(idle.clone().invert()).multiply(packIdle);
    carry.live.grp.matrixWorldNeedsUpdate = true;
  };
  // the folded, stand-up scooter's extent in its model frame (for strapping it on)
  const packExtents = new Map();
  function packExtent(s) {
    let e = packExtents.get(s.a);
    if (!e) {
      const P = A().posed(s.a, { fold: s.a.ride.parts.fold ? s.a.ride.parts.fold.foldedDeg : 0 }).pos;
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let i = 0; i < P.length; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); }
      // (the deck's half-width, not the bars': the bars stand clear of the back anyway)
      e = { cx: 0, cy: (y0 + y1) / 2, cz: (z0 + z1) / 2, halfW: (s.a.ride.rider && s.a.ride.rider.deckHalfWidth) || 0.07 };
      packExtents.set(s.a, e);
    }
    return e;
  }

  // On foot: folds under way, the refusal fading.
  R.idle = function (dt) {
    if (flash && (flashT -= dt) <= 0) flash = null;
    bump = Math.max(0, bump - dt * 3);
    for (const s of list) {
      if (!s.anim) continue;
      s.anim.t = Math.min(1, s.anim.t + dt / FOLD_TIME);
      const k = ease(s.anim.t), pk = A().parkedPose(s.a, s.folded);
      s.fold = lerp(s.anim.fold0, pk.fold, k);
      s.steer = lerp(s.anim.steer0, pk.steer, k);
      if (s.anim.stand0 != null) { s.stand = lerp(s.anim.stand0, pk.stand, k); s.lean = lerp(s.anim.lean0, pk.lean, k); }
      place(s);
      if (s.anim.t >= 1) { s.anim = null; version++; }
    }
  };

  // ---- riding -------------------------------------------------------------------------------------
  // Ridden: returns the rider's matrix (a THREE.Matrix4, three.js coords) and moves ctx.me to the
  // deck, so walk.js's camera and collision index follow.
  const riderM = { m: null };
  R.tick = function (dt) {
    R.idle(dt);
    const s = ride.s, H = s.a.ride.handling || {}, P = s.a.ride.parts, pk = A().parkedPose(s.a, false);
    const me = ctx.me;
    ride.t += dt;
    if (ride.phase === 'mount') {
      // the stand swings up, the scooter stands up, the bars come straight
      const k = ease(Math.min(1, ride.t / BLEND));
      s.stand = lerp(ride.pose0.stand, 0, k);
      s.lean = lerp(ride.pose0.lean, 0, k);
      s.steer = lerp(ride.pose0.steer, 0, k);
      if (ride.t >= BLEND) { ride.phase = 'ride'; ride.t = 0; }
    } else if (ride.phase === 'ride' || ride.phase === 'stop') {
      // in steps of at most 10 cm, so a fast scooter can't pass through a thin wall in one frame
      const n = Math.min(8, Math.max(1, Math.ceil((Math.abs(s.v) * dt) / 0.1)));
      for (let i = 0; i < n; i++) drive(s, H, P, dt / n, ride.phase === 'stop');
      if (ride.phase === 'stop' && Math.abs(s.v) < 0.05) {
        s.v = 0;
        const spot = stepOff(s);
        if (!spot) { ride.phase = 'ride'; say('No room to get off here'); }
        else { ride.phase = 'dismount'; ride.t = 0; ride.spot = spot; ride.pose0 = { steer: s.steer, stand: s.stand, lean: s.lean }; }
      }
    } else if (ride.phase === 'dismount') {
      const k = ease(Math.min(1, ride.t / BLEND));
      s.stand = lerp(ride.pose0.stand, pk.stand, k);
      s.lean = lerp(ride.pose0.lean, pk.lean, k);
      s.steer = lerp(ride.pose0.steer, pk.steer, k);
    }
    place(s);
    // the rider: on the deck, or blending on / off it
    const THREE = ctx.THREE;
    const m = (riderM.m = riderM.m || new THREE.Matrix4());
    deckMatrix(s, m);
    let blend = 1, other = null;
    if (ride.phase === 'mount') { blend = ease(Math.min(1, ride.t / BLEND)); other = ride.from; }
    if (ride.phase === 'dismount') { blend = 1 - ease(Math.min(1, ride.t / BLEND)); other = ride.spot; }
    if (other && blend < 1) {
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
      m.decompose(p, q, sc);
      const q0 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), other.yaw);
      q0.slerp(q, blend);
      p.set(lerp(other.x, p.x, blend), lerp(other.z, p.y, blend) + Math.sin(blend * Math.PI) * 0.12, lerp(-other.y, p.z, blend));
      m.compose(p, q0, sc.set(1, 1, 1));
    }
    // the walker is where the rider's feet are
    const e = m.elements;
    me.x = e[12]; me.y = -e[14]; me.z = e[13];
    me.heading = s.hd;
    me.vx = me.vy = me.vz = 0;
    me.ground = true;
    if (ride.phase === 'dismount' && ride.t >= BLEND) {
      // off: walking again, from the spot beside the scooter
      me.x = ride.spot.x; me.y = ride.spot.y; me.z = ride.spot.z;
      me.heading = s.hd;
      ride = null;
      version++;
      return { m, done: true };
    }
    return { m, done: false };
  };

  // the spot to step off to: left of the deck, else right; null if neither has room
  function stepOff(s) {
    const [mx, my] = middle(s), f = fwd(s.hd);
    for (const side of [1, -1]) {
      const x = mx - f[1] * 0.6 * side, y = my + f[0] * 0.6 * side; // map left of the heading is (-sin, cos)
      const z = ctx.standAt(x, y, s.zR + 0.2);
      if (z != null) return { x, y, z, yaw: face(s.hd) };
    }
    return null;
  }

  // one step of the ride
  function drive(s, H, P, dt, stopping) {
    const keys = ctx.keys, top = (H.topSpeed || 6) * s.s * BOOST;
    const throttle = !stopping && (keys.has('w') || keys.has('arrowup'));
    const braking = stopping || keys.has('s') || keys.has('arrowdown');
    // speed
    if (throttle) s.v = Math.min(top, s.v + (H.accel || 2) * BOOST * dt);
    else if (braking && s.v > 0.01) s.v = Math.max(0, s.v - (H.brake || 5) * (stopping ? 1.4 : 1) * dt);
    else if (braking && !stopping) s.v = Math.max(-0.8, s.v - 1.5 * dt); // stopped: paddle back with a foot
    else s.v = toward(s.v, 0, (H.coast || 0.6) * dt + (s.v < 0 ? 2 * dt : 0));
    // the bars: their reach shrinks with speed
    const vb = s.v / BOOST, lim = ((P.steer && P.steer.limitDeg) || 40) / (1 + (vb * vb) / 4);
    let want = 0;
    if (keys.has('a') || keys.has('arrowleft')) want += lim;
    if (keys.has('d') || keys.has('arrowright')) want -= lim;
    if (stopping) want = 0;
    s.steer = toward(s.steer, want, (want === 0 ? 160 : 110) * dt);
    if (Math.abs(s.steer) > lim) s.steer = toward(s.steer, Math.sign(s.steer) * lim, 160 * dt);
    // move: the heading turns at v tan(bar) / wheelbase (positive bar turns left)
    const tb = Math.tan(s.steer * deg), dh = (s.v * tb / s.L) * dt;
    const hd1 = s.hd + dh, fm = fwd(s.hd + dh / 2), dist = s.v * dt;
    let rx1 = s.rx + fm[0] * dist, ry1 = s.ry + fm[1] * dist;
    let blocked = false, hitN = null;
    if (Math.abs(dist) > 1e-6 || Math.abs(dh) > 1e-6) {
      const res = collide(s, rx1, ry1, hd1);
      if (res.blocked) blocked = true;
      else { rx1 = res.rx; ry1 = res.ry; hitN = res.n; }
      if (!blocked && hitN) {
        // a hit: head-on and fast stops dead with a bump; a glancing one slides and slows
        const into = -(fm[0] * hitN[0] + fm[1] * hitN[1]) * Math.sign(s.v || 1);
        if (into > 0.7 && Math.abs(s.v) > BUMP_SPEED) blocked = true;
        else s.v *= 1 - 0.85 * clamp(into, 0, 1) * Math.min(1, dt * 12);
      }
      if (blocked) {
        if (Math.abs(s.v) > BUMP_SPEED * 0.6) bump = Math.min(1, Math.abs(s.v) / 6 + 0.3);
        s.v = 0;
      } else {
        // each wheel onto its ground: kerbs roll up, anything higher stops
        const f1 = fwd(hd1), fx = rx1 + f1[0] * s.L, fy = ry1 + f1[1] * s.L, kerb = (H.kerb || 0.12) * s.s + 0.015;
        const gR = ctx.groundAt(rx1, ry1, s.zR, kerb), gF = ctx.groundAt(fx, fy, s.zF, kerb);
        const tR = ctx.host.meshGroundAt(rx1, ry1), tF = ctx.host.meshGroundAt(fx, fy);
        // too high to roll up: terrain (a slope) or a top (a step, a high kerb) under the walker's step
        const wall = (tR > s.zR + kerb && gR <= tR + 0.02) || (tF > s.zF + kerb && gF <= tF + 0.02) ||
          ctx.groundAt(rx1, ry1, s.zR, 0.45) > s.zR + kerb || ctx.groundAt(fx, fy, s.zF, 0.45) > s.zF + kerb;
        const wet = ctx.waterAt(rx1, ry1) - gR > WATER || ctx.waterAt(fx, fy) - gF > WATER;
        if (wall || wet || ctx.offMap(fx, fy) || ctx.offMap(rx1, ry1)) {
          if (Math.abs(s.v) > BUMP_SPEED) bump = Math.min(1, Math.abs(s.v) / 6 + 0.3);
          s.v = 0;
        } else {
          s.rx = rx1; s.ry = ry1; s.hd = wrap(hd1);
          const spin = dist / ((P.wheelR && P.wheelR.radius) || 0.11) / s.s;
          s.spinR = wrap(s.spinR + spin * Math.sign((P.wheelR && P.wheelR.axis[0]) || 1));
          s.spinF = wrap(s.spinF + spin * Math.sign((P.wheelF && P.wheelF.axis[0]) || 1));
        }
      }
    }
    // wheels: up onto a kerb quickly, down off one falling
    wheel(s, 'R', ctx.groundAt(s.rx, s.ry, s.zR, (H.kerb || 0.12) * s.s + 0.015), dt);
    const [fx, fy] = front(s);
    wheel(s, 'F', ctx.groundAt(fx, fy, s.zF, (H.kerb || 0.12) * s.s + 0.015), dt);
    // lean into the turn: atan(v^2 / (r g)), 1 / r = tan(bar) / wheelbase; positive leans right
    const goal = clamp(-Math.atan((s.v * s.v * tb) / (s.L * G)) / deg, -LEAN_MAX, LEAN_MAX);
    s.lean = toward(s.lean, goal, 60 * dt);
  }
  function wheel(s, k, g, dt) {
    const z = 'z' + k, vz = 'vz' + k;
    if (g >= s[z]) { s[z] += (g - s[z]) * Math.min(1, dt * 30); if (g - s[z] < 0.001) s[z] = g; s[vz] = 0; return; }
    s[vz] -= G * dt;
    s[z] = Math.max(g, s[z] + s[vz] * dt);
    if (s[z] <= g) s[vz] = 0;
  }
  // the scooter at (rx, ry, hd) against walk.js's walls and trunks: three circles (back wheel,
  // deck with the rider, front wheel). {blocked} or {rx, ry, n: the push's direction or null}
  function collide(s, rx, ry, hd) {
    const f = fwd(hd), L = s.L, z = Math.min(s.zR, s.zF);
    const kerb = ((s.a.ride.handling && s.a.ride.handling.kerb) || 0.12) * s.s;
    const circles = [
      [0, 0.17, [z + kerb + 0.08, z + 0.5]],
      [L / 2, 0.22, [z + 0.9, z + 1.3, z + 1.75]],
      [L, 0.17, [z + kerb + 0.08, z + 0.5, z + 0.95]],
    ];
    let px = 0, py = 0, pl = 0;
    for (let pass = 0; pass < 2; pass++) {
      let moved = false;
      for (const [d, r, hs] of circles) {
        const cx = rx + f[0] * d, cy = ry + f[1] * d;
        const [x, y, hit] = ctx.pushOut(cx, cy, r, hs);
        if (!hit) continue;
        const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy);
        if (l < 1e-6) continue;
        rx += dx; ry += dy;
        px += dx; py += dy; pl += l;
        moved = true;
      }
      if (!moved) break;
      if (pass === 1) {
        // still in something after two goes: don't move
        for (const [d, r, hs] of circles) {
          const cx = rx + f[0] * d, cy = ry + f[1] * d;
          const [x, y] = ctx.pushOut(cx, cy, r, hs);
          if (Math.hypot(x - cx, y - cy) > 0.02) return { blocked: true };
        }
      }
    }
    if (pl > 0.25) return { blocked: true }; // pushed a long way: wedged
    const l = Math.hypot(px, py);
    return { rx, ry, n: l > 1e-6 ? [px / l, py / l] : null };
  }

  // ---- the rider's stance (step 4) ---------------------------------------------------------------
  // The kit has no riding clip, so the stance is the idle clip bent into place with PD.reach:
  // hips a little lower, the left foot forward on the deck and the right one behind and turned
  // out, the spine bent forward as far as tall riders need to reach, hands on the grips (which
  // move with the bars), the head turned toward where you look. All in the person's model space
  // (kit units: the rider's matrix and the person's height scale taken off).
  const FEET = { // on the deck, metres from the rider's origin (the deck's middle, 3 cm back); yaw: + turns the toes left
    l: { x: 0.015, z: 0.07, yaw: 8 },
    r: { x: -0.03, z: -0.15, yaw: -38 },
  };
  const HIPS_DOWN = 0.04, SINK = 0.07, SPINE_MAX = 40; // metres (SINK: more, for the tallest); degrees
  const stanceErr = { hands: 0, feet: 0 }; // the last frame's misses, metres (tests)
  let stanceT = 0;
  const idleFeet = new Map(); // frame -> {foot_l: [ankle y, ball y], ...} in the idle clip (kit units)
  function feetOf(frame) {
    let f = idleFeet.get(frame);
    if (!f) {
      const PD = MB.personDesigns, B = PD.bones(frame), mats = PD.poseMatrices(frame, PD.samplePose(frame, 'idle', 0, PD.newPose(frame)));
      f = {};
      for (const side of ['l', 'r']) f[side] = [PD.boneAt(mats, B['foot_' + side]).p[1], PD.boneAt(mats, B['ball_' + side]).p[1]];
      idleFeet.set(frame, f);
    }
    return f;
  }
  function gripsWorld(s) {
    const THREE = ctx.THREE, rd = s.a.ride.rider, on = rd.gripsOn || 'steer';
    const piv = partPivot(s.a, on), M = bodyMatrix(s).multiply(new THREE.Matrix4().fromArray(A().partMatrices(s.a, pose(s)).get(on)));
    return [rd.gripLeft, rd.gripRight].map((g) => new THREE.Vector3(g[0] - piv[0], g[1] - piv[1], g[2] - piv[2]).applyMatrix4(M));
  }
  // pose: the clip's pose (changed in place); scale: the person's height scale; m: the rider's
  // matrix this frame; look: {yaw, pitch} of the view (walk.js)
  R.stance = function (frame, pose, scale, m, look, dt) {
    if (!ride || !MB.personDesigns.reach) return;
    const PD = MB.personDesigns, Q = PD.Q, B = PD.bones(frame), s = ride.s, THREE = ctx.THREE;
    const w = ride.phase === 'mount' ? ease(Math.min(1, ride.t / BLEND)) : ride.phase === 'dismount' ? 1 - ease(Math.min(1, ride.t / BLEND)) : 1;
    if (w <= 0) return;
    const base = w < 1 ? Float32Array.from(pose) : null;
    stanceT += dt || 0;
    const inv = new THREE.Matrix4().copy(m).invert();
    const kitOf = (v) => { const p = v.clone().applyMatrix4(inv); return [p.x / scale, p.y / scale, p.z / scale]; };
    const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], add = (u, v) => [u[0] + v[0], u[1] + v[1], u[2] + v[2]], len = (u) => Math.hypot(u[0], u[1], u[2]);
    let mats = PD.poseMatrices(frame, pose);
    // hips down, with a sway that grows with speed (bumps in the road)
    const sway = Math.min(1, Math.abs(s.v) / 6);
    const hipY = pose[B.pelvis * 7 + 5] - (HIPS_DOWN + Math.sin(stanceT * 7.3) * 0.006 * sway) / scale;
    pose[B.pelvis * 7 + 5] = hipY;
    mats = PD.poseMatrices(frame, pose, mats);
    // hands: where the wrists go for the palms to close on the grips, palms down, fingers forward
    // and down, thumbs in
    const grips = gripsWorld(s).map(kitOf), bar = sub(grips[0], grips[1]);
    const fwd = [0, -0.55, 1];
    const hands = [['l', grips[0], -1], ['r', grips[1], 1]];
    const handWant = (mats) => hands.map(([side, g, inward]) => {
      const hb = B['hand_' + side], h = PD.boneAt(mats, hb);
      const mid = PD.boneAt(mats, B['middle_01_' + side]).p, th = PD.boneAt(mats, B['thumb_01_' + side]).p, pk = PD.boneAt(mats, B['pinky_01_' + side]).p;
      const dq = Q.frames(sub(mid, h.p), sub(th, pk), fwd, [bar[0] * inward, bar[1] * inward, bar[2] * inward]);
      const palm = sub([0, 1, 2].map((i) => h.p[i] + (mid[i] - h.p[i]) * 0.8), h.p);
      const off = Q.rot(dq, palm);
      return { side, hb, g, q: Q.mul(dq, h.q), wrist: sub(g, off) };
    });
    // a tall rider sinks lower and bends forward (spread over the three spine joints) until both
    // wrists are in reach; the legs are fitted after, to the hips' new height
    const armLen = (side) => {
      const u = PD.boneAt(mats, B['upperarm_' + side]).p, l = PD.boneAt(mats, B['lowerarm_' + side]).p, h = PD.boneAt(mats, B['hand_' + side]).p;
      return len(sub(l, u)) + len(sub(h, l));
    };
    const reachL = armLen('l') * 0.96, reachR = armLen('r') * 0.96;
    const spines = [B.spine_01, B.spine_02, B.spine_03];
    // first square the shoulders to the bars (the idle clip stands a little turned)
    {
      const l = PD.boneAt(mats, B.upperarm_l).p, r = PD.boneAt(mats, B.upperarm_r).p, turn = Math.atan2(l[2] - r[2], l[0] - r[0]) * 0.9;
      for (const b of spines) {
        PD.turnBy(frame, pose, mats, b, Q.axis([0, 1, 0], turn / 3));
        mats = PD.poseMatrices(frame, pose, mats);
      }
    }
    const spine0 = spines.map((b) => Float32Array.from(pose.subarray(b * 7, b * 7 + 4)));
    let hw = handWant(mats), bent = 0;
    for (let a = 0; a <= SPINE_MAX; a += 2) {
      bent = a;
      spines.forEach((b, i) => pose.set(spine0[i], b * 7));
      pose[B.pelvis * 7 + 5] = hipY - (SINK * a) / SPINE_MAX / scale;
      mats = PD.poseMatrices(frame, pose, mats);
      if (a) for (const b of spines) {
        PD.turnBy(frame, pose, mats, b, Q.axis([1, 0, 0], (a / 3) * deg));
        mats = PD.poseMatrices(frame, pose, mats);
      }
      hw = handWant(mats);
      const ok = hw.every((x) => len(sub(x.wrist, PD.boneAt(mats, B['upperarm_' + x.side]).p)) <= (x.side === 'l' ? reachL : reachR));
      if (ok) break;
    }
    // feet: ankles onto the deck, soles flat, toes turned
    for (const [side, f] of [['l', FEET.l], ['r', FEET.r]]) {
      const thigh = B['thigh_' + side], calf = B['calf_' + side], foot = B['foot_' + side], ball = B['ball_' + side];
      const ft = PD.boneAt(mats, foot), bl = PD.boneAt(mats, ball).p, toe = sub(bl, ft.p);
      const yawNow = Math.atan2(toe[0], toe[2]);
      const want = Q.mul(Q.axis([0, 1, 0], f.yaw * deg - yawNow), ft.q); // (the clip's feet are flat: only turned)
      const target = [f.x / scale, feetOf(frame)[side][0], f.z / scale];
      const hip = PD.boneAt(mats, thigh).p, pole = add(hip, [side === 'l' ? 0.12 : -0.12, 0, 0.6]);
      mats = PD.reach(frame, pose, [thigh, calf, foot], target, pole, mats);
      PD.setTurn(frame, pose, mats, foot, want);
      mats = PD.poseMatrices(frame, pose, mats);
    }
    for (const x of hw) {
      const up = PD.boneAt(mats, B['upperarm_' + x.side]).p;
      const pole = add(up, [x.side === 'l' ? 0.22 : -0.22, -0.6, -0.15]); // elbows down and a little out
      mats = PD.reach(frame, pose, [B['upperarm_' + x.side], B['lowerarm_' + x.side], x.hb], x.wrist, pole, mats);
      PD.setTurn(frame, pose, mats, x.hb, x.q);
      mats = PD.poseMatrices(frame, pose, mats);
    }
    // the head turns toward where you look, within a neck's reach, and lifts back up by most of
    // the bend so the eyes stay on the road
    {
      const viewHd = look ? Math.atan2(Math.cos(look.yaw), Math.sin(look.yaw)) : s.hd;
      const yaw = clamp(wrap(viewHd - s.hd), -70 * deg, 70 * deg), pitch = (look ? clamp(-(look.pitch + 0.15), -0.35, 0.45) : 0) - bent * deg * 0.8 / 0.6;
      for (const [bn, k] of [['neck_01', 0.4], ['head', 0.6]]) {
        PD.turnBy(frame, pose, mats, B[bn], Q.mul(Q.axis([0, 1, 0], yaw * k), Q.axis([1, 0, 0], pitch * k * 0.6)));
        mats = PD.poseMatrices(frame, pose, mats);
      }
    }
    // how far off it ended up (metres)
    stanceErr.hands = Math.max(...hw.map((x) => {
      const h = PD.boneAt(mats, x.hb).p, mid = PD.boneAt(mats, B['middle_01_' + x.side]).p;
      return len(sub([0, 1, 2].map((i) => h[i] + (mid[i] - h[i]) * 0.8), x.g)) * scale;
    }));
    stanceErr.feet = Math.max(...['l', 'r'].map((side) => {
      const f = FEET[side], p = PD.boneAt(mats, B['foot_' + side]).p, b = PD.boneAt(mats, B['ball_' + side]).p;
      // the ankle where it should be; the ball (toes) on the deck as in the idle clip
      return Math.max(Math.hypot(p[0] - f.x / scale, p[1] - feetOf(frame)[side][0], p[2] - f.z / scale), Math.abs(b[1] - feetOf(frame)[side][1])) * scale;
    }));
    if (base) PD.blendPose(base, pose, w, pose);
  };
  R.stanceErr = () => Object.assign({}, stanceErr);

  // for tests and the console
  R.state = () => ({
    riding: !!ride, phase: ride ? ride.phase : null,
    carrying: carry ? carry.id : null,
    scooters: list.map((s) => ({ id: s.id, x: s.rx, y: s.ry, hd: s.hd, v: s.v, steer: s.steer, lean: s.lean, stand: s.stand, fold: s.fold, folded: s.folded, zR: s.zR, zF: s.zF, live: !!s.live, mid: middle(s) })),
  });
})();
