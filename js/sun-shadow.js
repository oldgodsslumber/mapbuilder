// The sun's shadows, drawn again only when there is a reason. three.js draws the whole town into the sun's shadow picture
// for every frame, the same picture nearly always. Here the town's is kept, and what walks and rides is laid over a copy
// of it each frame:
//
//   SH.attach(renderer, sun, THREE)       once (js/view3d.js)
//   SH.place(x, y, z, S, L) -> true: move the sun's camera there; false: where it stands does (within SLACK of it)
//   SH.changed()                          something was built or moved: drawn again with the next frame
//   SH.movers.add(o)                      what moves by itself (js/walk.js, js/ride.js)
//
// The town's is drawn again when the sun or the view moved on, when something changed, and every AGAIN ms all the same:
// trees and far buildings change their shapes by themselves as you go, and nothing here has to know of it.
(function () {
  const MB = window.MB, SH = (MB.sunShadow = {}), AGAIN = 250, SLACK = 0.04;
  SH.enabled = true; SH.movers = new Set(); SH.stats = { town: 0, laid: 0 };
  let R = null, sun = null, T = null, due = true, last = -1e9, at = null, A = null, B = null, real = null;
  SH.changed = () => { due = true; };
  SH.place = function (x, y, z, S, L) {
    if (!SH.enabled || !real) { at = null; return true; }
    if (at && at.S === S && at.L.every((v, i) => Math.abs(v - [L.x, L.y, L.z][i]) < 1e-5) && Math.hypot(at.x - x, at.y - y, at.z - z) < S * SLACK) return false;
    at = { x, y, z, S, L: [L.x, L.y, L.z] }; due = true;
    return true;
  };
  const drop = () => { for (const t of [A, B]) if (t) t.dispose(); A = B = null; due = true; };
  // the town's picture copied, its depths too (in place of wiping the one drawn into)
  function copy() {
    const gl = R.getContext(), fb = (t) => R.properties.get(t).__webglFramebuffer, w = A.width, h = A.height;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(A)); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb(B));
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb(B)); // (as three.js left it bound)
  }
  SH.attach = function (renderer, light, THREE) {
    R = renderer; sun = light; T = THREE;
    const sm = R.shadowMap;
    if (!sm || !sm.render || !R.properties) return; // (a stand-in renderer: nothing is drawn)
    real = sm.render.bind(sm);
    sm.render = function (lights, scene, camera) {
      if (!lights.includes(sun)) return real(lights, scene, camera); // (another picture: the finished one put on the screen)
      // (a picture that wants no shadows drawn, or has more lights than the sun: as three.js does it)
      if (!SH.enabled || !sm.enabled || !sm.autoUpdate || lights.length !== 1 || lights[0] !== sun) { if (sm.autoUpdate) { if (B && sun.shadow.map === B) sun.shadow.map = A; due = true; } return real(lights, scene, camera); }
      if (!sun.shadow.map || !A || A.width !== sun.shadow.mapSize.x) { sun.shadow.map = null; drop(); }
      const now = performance.now(), mine = [...SH.movers].filter((o) => o.visible && o.parent);
      if (due || now - last > AGAIN) {
        due = false; last = now; SH.stats.town++;
        for (const o of mine) o.visible = false;
        sun.shadow.map = A;
        try { real(lights, scene, camera); } finally { for (const o of mine) o.visible = true; }
        A = sun.shadow.map;
      }
      let casts = false;
      for (const o of mine) if (!casts) o.traverseVisible((q) => { if (q.castShadow && (q.isMesh || q.isPoints || q.isLine)) casts = true; });
      if (!casts || !A) { sun.shadow.map = A; return; }
      if (!B) { B = A.clone(); R.initRenderTarget(B); }
      sun.shadow.map = B; SH.stats.laid++;
      const wipe = R.clear;
      R.clear = copy;
      try { real(lights, { visible: true, layers: { test: () => false }, children: mine }, camera); } finally { R.clear = wipe; }
    };
  };
})();
