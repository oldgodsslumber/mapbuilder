// Performance probe: the ext-light city (Manhattan towers, brownstones, a Midwest suburb, a Tokyo
// shopping street), measured scenario by scenario - orbit idle and moving, fly, walking the street,
// walking inside a room - by day and by night, the clock running or stopped. For each: drawn frames
// a second, animation frames a second, JS ms per animation frame (all of it, and inside
// renderer.render), draw calls, triangles, shader programs, long tasks, heap growth, and the
// hottest functions from the CPU profiler. Results to stdout and tests/out/perf-<TAG>.json.
// Run with MB_TEST_PORT=8506 and, for a real GPU, MB_CHROME_ARGS="--enable-gpu --ignore-gpu-blocklist".
import { boot, OUT } from './harness.mjs';
import fs from 'node:fs';
import path from 'node:path';
const t = await boot('perf-probe');
const { page, open } = t;
const TAG = process.env.PERF_TAG || 'now';
const ONLY = process.env.PERF_ONLY ? process.env.PERF_ONLY.split(',') : null;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(800); };
// (PERF_THREE: a path to three.module.js, the unminified build of the same release, served in place
// of the vendored minified one so the profile names three's own functions)
if (process.env.PERF_THREE) {
  const src = fs.readFileSync(process.env.PERF_THREE);
  await page.setRequestInterception(true);
  page.on('request', (rq) => (/three\.module\.min\.js/.test(rq.url()) ? rq.respond({ status: 200, contentType: 'text/javascript', body: src }) : rq.continue()));
}
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });
await W(() => { if (!MB.view3d.setClock) MB.view3d.setClock = () => {}; }); // (older builds: no clock)

const PACKS = [['nyc-manhattan-towers', 'commercial', 'high'], ['nyc-brownstone', 'residential', 'medium'], ['suburban-midwest', 'residential', 'low'], ['tky-ekimae', 'commercial', 'medium'], ['la-flats', 'commercial', 'low']];
const ORIGIN = (i) => [(i % 2) * 520, -Math.floor(i / 2) * 420];
await W(([PACKS, OR]) => {
  const w = MB.doc.newWorld('perf');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    PACKS.forEach(([p], i) => {
      const [x0, y0] = OR[i];
      const big = p === 'nyc-manhattan-towers' ? 'avenue' : p.startsWith('tky') ? 'jp-street' : 'collector-road';
      const small = p.startsWith('tky') ? 'jp-street' : 'residential-street';
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 }, { kind: 'free', x: x0 + 260, y: y0 }, null, big);
      R.addRoad({ kind: 'free', x: x0 - 110, y: y0 - 130 }, { kind: 'free', x: x0 + 260, y: y0 - 130 }, null, small);
      R.addRoad({ kind: 'free', x: x0, y: y0 + 80 }, { kind: 'free', x: x0, y: y0 - 230 }, null, big);
      R.addRoad({ kind: 'free', x: x0 + 150, y: y0 + 80 }, { kind: 'free', x: x0 + 150, y: y0 - 230 }, null, small);
    });
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
      let best = 0, bd = 1e9;
      PACKS.forEach((p, i) => { const [x0, y0] = OR[i]; const d = Math.hypot(m[0] - (x0 + 75), m[1] - (y0 - 75)); if (d < bd) { bd = d; best = i; } });
      const mixed = PACKS[best][0] === 'suburban-midwest' && s.roadType === 'collector-road';
      for (const side of [1, -1]) MB.zones.setZone(s.id, side, mixed ? 'commercial' : PACKS[best][1], mixed ? 'medium' : PACKS[best][2], { biome: PACKS[best][0] });
    }
  });
}, [PACKS, PACKS.map((p, i) => ORIGIN(i))]);
await sleep(4000);
for (let i = 0, last = -1; i < 40; i++) { const n = await W(() => MB.doc.list('lots').length); if (n === last) break; last = n; await sleep(1500); }
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(13));
await W(() => MB.closeup.toggle(true));
for (let i = 0; i < PACKS.length; i++) { const [x0, y0] = ORIGIN(i); await W(([x, y]) => MB.view3d.lookAt(x, y, 300, 0, -60), [x0 + 75, y0 - 75]); await settle(); }
const gl = await W(() => { const r = MB.view3d.debug().renderer, g = r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return { gpu: e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?', timer: !!g.getExtension('EXT_disjoint_timer_query_webgl2') }; });
console.log('GPU', JSON.stringify(gl), 'lots', await W(() => MB.doc.list('lots').length));

// instruments: every animation frame callback timed, renderer.render timed (the main scene's pass
// only counted for calls / triangles), long tasks, GPU time of the main pass when the timer exists
// (PERF_DIAG: materials drawn on meshes that want different programs from them - instanced and
// not, instance colours or none, RGBA or RGB vertex colours - so three.js looks the program up again
// at every switch, each frame)
if (process.env.PERF_DIAG) console.log('mixed materials', JSON.stringify(await W(() => {
  const { scene } = MB.view3d.debug(), by = new Map();
  scene.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      const ca = o.geometry.attributes.color;
      const sig = [o.isInstancedMesh ? 'I' : 'M', o.isInstancedMesh && o.instanceColor ? 'ic' : '', m.vertexColors && ca && ca.itemSize === 4 ? 'rgba' : '', o.geometry.attributes.tangent ? 't' : '', o.isSkinnedMesh ? 'sk' : '', o.geometry.morphAttributes.position ? 'mo' : ''].join('');
      if (!by.has(m)) by.set(m, new Map());
      const s = by.get(m);
      s.set(sig, (s.get(sig) || 0) + 1);
    }
  });
  const out = [];
  for (const [m, s] of by) if (s.size > 1) {
    let p = null, path = [];
    scene.traverse((o) => { if (!p && o.material === m) { p = o; } });
    for (let q = p; q; q = q.parent) path.push(q.name || q.type);
    out.push({ type: m.type, key: m.customProgramCacheKey ? String(m.customProgramCacheKey()).slice(0, 30) : '', sigs: Object.fromEntries(s), path: path.slice(0, 4).join('<') });
  }
  // the shadow pass: casters by the depth material they are drawn with
  const dep = new Map();
  scene.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.castShadow) return;
    const d = o.customDepthMaterial || 'three default', sig = (o.isInstancedMesh ? 'I' : 'M') + (o.isInstancedMesh && o.instanceColor ? 'ic' : '') + (o.isSkinnedMesh ? 'sk' : '') + (o.geometry.morphAttributes.position ? 'mo' : '');
    if (!dep.has(d)) dep.set(d, new Map());
    const s = dep.get(d);
    if (!s.has(sig)) s.set(sig, { n: 0, at: [] });
    const e = s.get(sig);
    e.n++;
    if (e.at.length < 3) { const pth = []; for (let q = o; q && pth.length < 4; q = q.parent) pth.push(q.name || q.type); e.at.push(pth.join('<')); }
  });
  for (const [d, s] of dep) if (s.size > 1) out.push({ depth: d === 'three default' ? d : d.type + (d.customProgramCacheKey ? ' ' + String(d.customProgramCacheKey()).slice(0, 20) : ''), sigs: Object.fromEntries(s) });
  return out;
})));
await W(() => {
  const P = (window.__P = { cb: [], render: [], rcalls: 0, rtris: 0, rn: 0, long: [], gpu: [] });
  const raf0 = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (f) => raf0((ts) => { const a = performance.now(); f(ts); P.cb.push(performance.now() - a); });
  const { renderer, scene } = MB.view3d.debug();
  const gl = renderer.getContext(), tq = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const pend = [];
  const r0 = renderer.render.bind(renderer);
  let depth = 0;
  renderer.render = (sc, cm) => {
    const top = depth === 0 && sc === scene;
    depth++;
    let q = null;
    if (top && tq && !pend.length) { q = gl.createQuery(); gl.beginQuery(tq.TIME_ELAPSED_EXT, q); }
    const a = performance.now();
    r0(sc, cm);
    const ms = performance.now() - a;
    if (q) { gl.endQuery(tq.TIME_ELAPSED_EXT); pend.push(q); }
    depth--;
    if (top) { P.render.push(ms); P.rcalls += renderer.info.render.calls; P.rtris += renderer.info.render.triangles; P.rn++; }
    for (let i = pend.length - 1; i >= 0; i--) {
      const qq = pend[i];
      if (gl.getQueryParameter(qq, gl.QUERY_RESULT_AVAILABLE)) { if (!gl.getParameter(tq.GPU_DISJOINT_EXT)) P.gpu.push(gl.getQueryParameter(qq, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(qq); pend.splice(i, 1); }
    }
  };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) P.long.push(e.duration); }).observe({ entryTypes: ['longtask'] }); } catch (e) { /* none */ }
});

const cdp = await page.target().createCDPSession();
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
await cdp.send('HeapProfiler.enable');

function hot(profile, n = 14) {
  const self = new Map(), byId = new Map(profile.nodes.map((nd) => [nd.id, nd]));
  const dt = profile.timeDeltas, s = profile.samples;
  for (let i = 0; i < s.length; i++) {
    const nd = byId.get(s[i]), cf = nd.callFrame;
    const k = `${cf.functionName || '(anon)'} ${cf.url.split('/').pop()}:${cf.lineNumber + 1}`;
    self.set(k, (self.get(k) || 0) + (dt[i] || 0) / 1000);
  }
  return [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, +v.toFixed(1)]);
}
// (PERF_CALLERS=fnName: the stacks above that function, by time)
function callers(profile, name, depth = 5) {
  const byId = new Map(profile.nodes.map((nd) => [nd.id, nd])), parent = new Map();
  for (const nd of profile.nodes) for (const c of nd.children || []) parent.set(c, nd.id);
  const tot = new Map(), dt = profile.timeDeltas, s = profile.samples;
  for (let i = 0; i < s.length; i++) {
    let id = s[i];
    while (id != null && byId.get(id).callFrame.functionName !== name) id = parent.get(id);
    if (id == null) continue;
    const chain = [];
    for (let q = parent.get(id); q != null && chain.length < depth; q = parent.get(q)) { const cf = byId.get(q).callFrame; chain.push(`${cf.functionName || '(anon)'}:${cf.lineNumber + 1}`); }
    const k = chain.join(' < ');
    tot.set(k, (tot.get(k) || 0) + (dt[i] || 0) / 1000);
  }
  return [...tot.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [k, +v.toFixed(1)]);
}
// inclusive time of the app's own functions (not three.js), each counted once per sample
function incl(profile, n = 16) {
  const byId = new Map(profile.nodes.map((nd) => [nd.id, nd])), parent = new Map();
  for (const nd of profile.nodes) for (const c of nd.children || []) parent.set(c, nd.id);
  const tot = new Map(), dt = profile.timeDeltas, s = profile.samples;
  for (let i = 0; i < s.length; i++) {
    const seen = new Set();
    for (let id = s[i]; id != null; id = parent.get(id)) {
      const cf = byId.get(id).callFrame;
      if (!/\/js\/(?!vendor)/.test(cf.url)) continue;
      const k = `${cf.functionName || '(anon)'} ${cf.url.split('/').pop().split('?')[0]}:${cf.lineNumber + 1}`;
      if (seen.has(k)) continue;
      seen.add(k);
      tot.set(k, (tot.get(k) || 0) + (dt[i] || 0) / 1000);
    }
  }
  return [...tot.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, +v.toFixed(1)]);
}

// one scenario: setup in the page, then ms of measuring with drive() called each animation frame
async function measure(name, ms, setup, drive, after) {
  if (ONLY && !ONLY.includes(name)) return null;
  const progs = () => W(() => MB.view3d.debug().renderer.info.programs.map((q) => q.name + ' ' + (q.cacheKey.match(/[^,]*(lampPools|close|RL_MAX|roomLight|uRL)[^,]*/) || [''])[0].slice(0, 40)));
  const p0 = new Set(await progs());
  if (setup) await setup();
  await sleep(600);
  await W(() => { const P = window.__P; P.cb = []; P.render = []; P.rcalls = 0; P.rtris = 0; P.rn = 0; P.long = []; P.gpu = []; });
  await cdp.send('HeapProfiler.collectGarbage');
  const heap0 = (await cdp.send('Runtime.getHeapUsage')).usedSize;
  await cdp.send('Profiler.start');
  const r = await W(([ms, drive]) => new Promise((res) => {
    const d0 = MB.view3d.stats.draws, t0 = performance.now();
    const fn = drive ? new Function('t', drive) : null;
    let ticks = 0;
    const tick = () => {
      ticks++;
      if (fn) fn(performance.now() - t0);
      if (performance.now() - t0 < ms) requestAnimationFrame(tick);
      else {
        const P = window.__P, el = performance.now() - t0;
        const cb = P.cb.slice().sort((a, b) => a - b), sum = (a) => a.reduce((x, y) => x + y, 0);
        const ri = MB.view3d.debug().renderer.info;
        res({
          drawsPerS: +(((MB.view3d.stats.draws - d0) * 1000) / el).toFixed(1),
          rafPerS: +((ticks * 1000) / el).toFixed(1),
          jsMsPerRaf: +(sum(cb) / Math.max(1, ticks)).toFixed(2), // (all rAF callbacks: the app's frame and this driver)
          jsBusyPct: +((sum(cb) / el) * 100).toFixed(1),
          cbP95: +(cb[Math.floor(cb.length * 0.95)] || 0).toFixed(2),
          cbMax: +(cb[cb.length - 1] || 0).toFixed(1),
          renderMs: +(sum(P.render) / Math.max(1, P.rn)).toFixed(2),
          renderBusyPct: +((sum(P.render) / el) * 100).toFixed(1),
          calls: Math.round(P.rcalls / Math.max(1, P.rn)),
          ktris: Math.round(P.rtris / Math.max(1, P.rn) / 1000),
          programs: ri.programs.length,
          textures: ri.memory.textures,
          gpuMs: P.gpu.length ? +(sum(P.gpu) / P.gpu.length).toFixed(2) : null,
          longTasks: P.long.length,
          longMax: P.long.length ? Math.round(Math.max(...P.long)) : 0,
        });
      }
    };
    requestAnimationFrame(tick);
  }), [ms, drive || null]);
  const { profile } = await cdp.send('Profiler.stop');
  const heap1 = (await cdp.send('Runtime.getHeapUsage')).usedSize;
  r.heapMB = +((heap1 - heap0) / 1048576).toFixed(1);
  if (process.env.PERF_SHOTS) console.log('  where', JSON.stringify(await W(() => ({ walk: MB.walk.state !== 'off' ? MB.walk.where() : null, cam: MB.view3d.camera() }))));
  if (process.env.PERF_SHOTS) await page.screenshot({ path: path.join(OUT, `perf-${TAG}-${name}.png`) });
  if (after) await after();
  const p1 = (await progs()).filter((q) => !p0.has(q)), byName = {};
  for (const q of p1) byName[q] = (byName[q] || 0) + 1;
  r.newPrograms = p1.length;
  if (p1.length) console.log('  new programs: ' + JSON.stringify(byName));
  r.hot = hot(profile);
  r.incl = incl(profile);
  if (process.env.PERF_CALLERS) for (const fn of process.env.PERF_CALLERS.split(',')) console.log('  callers of ' + fn + ': ' + JSON.stringify(callers(profile, fn), null, 1));
  console.log(`\n== ${name}\n` + JSON.stringify({ ...r, hot: undefined, incl: undefined }));
  for (const [k, v] of r.hot.slice(0, 10)) console.log(`   ${String(v).padStart(7)} ms  ${k}`);
  console.log('  inclusive (app):');
  for (const [k, v] of r.incl.slice(0, 12)) console.log(`   ${String(v).padStart(7)} ms  ${k}`);
  return r;
}

const results = { gpu: gl };
const [mx, my] = ORIGIN(0), [sx, sy] = ORIGIN(2), [jx, jy] = ORIGIN(3);
const AER = [260, -400, 700, 30, -35];
const orbit = (hour, run) => async () => { await W(([a, hour, run]) => { MB.view3d.setFly(false); MB.view3d.lookAt(...a); MB.view3d.setHour(hour); MB.view3d.setClock({ run, dayMin: 6 }); }, [AER, hour, run]); await sleep(1500); };
const SPIN = 'MB.view3d.lookAt(260, -400, 700, 30 + t * 0.03, -35)';
results.idleNoonPaused = await measure('idleNoonPaused', 4000, orbit(13, false));
results.idleNoonClock = await measure('idleNoonClock', 4000, orbit(13, true));
results.idleNightClock = await measure('idleNightClock', 4000, orbit(21, true));
results.idleNightPaused = await measure('idleNightPaused', 4000, orbit(21, false));
results.orbitNoonPaused = await measure('orbitNoonPaused', 4000, orbit(13, false), SPIN);
results.orbitNoonClock = await measure('orbitNoonClock', 4000, orbit(13, true), SPIN);
results.orbitNightClock = await measure('orbitNightClock', 4000, orbit(21, true), SPIN);
// street level orbit close in (the close-up level is on)
results.streetNight = await measure('streetNight', 4000, async () => { await W(([x, y]) => { MB.view3d.lookAt(x, y, 45, 90, -6); MB.view3d.setHour(21); MB.view3d.setClock({ run: true, dayMin: 6 }); }, [mx + 75, my + 2]); await settle(); }, `MB.view3d.lookAt(${mx + 75}, ${my + 2}, 45, 90 + t * 0.02, -6)`);
results.streetNoon = await measure('streetNoon', 4000, async () => { await W(() => { MB.view3d.setHour(13); }); await sleep(800); }, `MB.view3d.lookAt(${mx + 75}, ${my + 2}, 45, 90 + t * 0.02, -6)`);
// fly: along the suburb's street, low
const FLY = (hour) => async () => { await W(([x, y, hour]) => { MB.view3d.setFly(false); MB.view3d.lookAt(x, y, 40, 90, -10); MB.view3d.setFly(true); MB.view3d.setHour(hour); MB.view3d.setClock({ run: true, dayMin: 6 }); }, [sx - 100, sy - 130, hour]); await settle(); };
const FLYDRIVE = `const c = MB.view3d.camera(); MB.view3d.setCamera({ ...c, x: ${sx - 100} + t * 0.03 });`;
results.flyNoon = await measure('flyNoon', 4000, FLY(13), FLYDRIVE);
results.flyNight = await measure('flyNight', 4000, FLY(21), FLYDRIVE);

// walking: placed on the LA street (shops to walk into), first person
const target = await W(() => {
  for (const b of MB.doc.list('buildings')) {
    if (b.buildingType !== 'laf-coffee-shop' && b.buildingType !== 'jp-konbini') continue;
    const wins = MB.view3d.buildingWins(b.id), fd = b.resolved.frontDir;
    const door = wins.filter((w) => w.h >= 2 && w.nx * fd[0] + w.ny * fd[1] > 0.9).sort((p, q) => p.z - q.z)[0];
    if (door) return { type: b.buildingType, x: door.x, y: door.y, nx: door.nx, ny: door.ny };
  }
  return null;
});
console.log('walk target', JSON.stringify(target));
if (target && !(ONLY && !ONLY.some((n) => n.startsWith('walk')))) {
  await W(([x, y]) => { MB.view3d.setFly(false); MB.view3d.lookAt(x, y, 60, 0, -40); MB.walk.spawnScooter = false; }, [target.x, target.y]);
  await settle();
  const walkP0 = new Set(await W(() => MB.view3d.debug().renderer.info.programs.map((q) => q.id)));
  await page.click('#v3-walk');
  for (let i = 0; i < 20; i++) { await sleep(250); if (await W(() => MB.walk.state === 'placing')) break; }
  const box = await W(() => { const r = MB.view3d.walkHost().renderer.domElement.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.8]; });
  await page.mouse.move(box[0], box[1]);
  await sleep(400);
  await page.mouse.click(box[0], box[1]);
  await sleep(1200);
  await W(() => MB.walk.setView('first'));
  const d = target, yaw = Math.atan2(-d.nx, -d.ny);
  // along the street, 8 m out, walking past the shop fronts
  const street = (hour) => async () => { await W(([x, y, yaw, hour]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); MB.view3d.setHour(hour); MB.view3d.setClock({ run: true, dayMin: 6 }); }, [d.x + d.nx * 8 - d.ny * 25, d.y + d.ny * 8 + d.nx * 25, yaw + Math.PI / 2, hour]); await sleep(1500); };
  const WALK = `MB.walk.goTo(${d.x + d.nx * 8 - d.ny * 25} + ${d.ny} * t * 0.0015 * 6, ${d.y + d.ny * 8 + d.nx * 25} - ${d.nx} * t * 0.0015 * 6)`;
  // (walking for real: W held, as a player walks; the run key too, for a city block in the time)
  const hold = (f) => async () => { await f(); await page.keyboard.down('Shift'); await page.keyboard.down('w'); };
  const release = async () => { await page.keyboard.up('w'); await page.keyboard.up('Shift'); };
  results.walkStreetNoon = await measure('walkStreetNoon', 4000, hold(street(13)), null, release);
  console.log("point lights in the scene: " + await W(() => { let n = 0; MB.view3d.debug().scene.traverse((o) => { if (o.isPointLight) n++; }); return n; }));
  console.log('programs since walking began: ' + JSON.stringify(await W((p0) => { const out = {}; for (const q of MB.view3d.debug().renderer.info.programs) if (!p0.includes(q.id)) { const k = q.name + ' L' + (q.cacheKey.match(/(lampPools|close\w*|uRL|RL_MAX|person\w*)/) || [''])[0]; out[k] = (out[k] || 0) + 1; } return out; }, [...walkP0])));
  results.walkStreetNight = await measure('walkStreetNight', 4000, hold(street(21)), null, release);
  // inside the shop: walk up, in, look round
  const inside = (hour) => async () => {
    await W(([x, y, yaw]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.05); }, [d.x + d.nx * 6, d.y + d.ny * 6, yaw]);
    for (let i = 0; i < 60; i++) { await sleep(250); if (await W(() => MB.interiorsLive.current())) break; }
    await W(([x, y]) => MB.walk.goTo(x, y), [d.x + d.nx * 1.6, d.y + d.ny * 1.6]);
    await sleep(1600);
    await W(([x, y, yaw, hour]) => { MB.walk.goTo(x, y); MB.walk.look(yaw, -0.1); MB.view3d.setHour(hour); MB.view3d.setClock({ run: true, dayMin: 6 }); }, [d.x - d.nx * 2.5, d.y - d.ny * 2.5, yaw, hour]);
    await sleep(2500);
    console.log('inside', JSON.stringify(await W(() => ({ cur: MB.interiorsLive.current(), lv: MB.view3d.walkHost().lightLevels() }))));
  };
  const LOOK = `MB.walk.look(${yaw} + Math.sin(t * 0.0012) * 1.2, -0.1)`;
  results.walkInsideNoon = await measure('walkInsideNoon', 4000, inside(13), LOOK);
  results.walkInsideNight = await measure('walkInsideNight', 4000, inside(21), LOOK);
}
fs.writeFileSync(path.join(OUT, `perf-${TAG}.json`), JSON.stringify(results, null, 1));
console.log('\nSUMMARY ' + TAG);
for (const [k, r] of Object.entries(results)) if (r && r.rafPerS != null) console.log(k.padEnd(18), `draws/s ${r.drawsPerS}`.padEnd(15), `raf/s ${r.rafPerS}`.padEnd(13), `js ms/raf ${r.jsMsPerRaf}`.padEnd(17), `busy ${r.jsBusyPct}%`.padEnd(12), `render ${r.renderMs}ms`.padEnd(16), `gpu ${r.gpuMs}`.padEnd(11), `calls ${r.calls}`.padEnd(12), `prog ${r.programs}`.padEnd(10), `long ${r.longTasks}/${r.longMax}`.padEnd(12), `heap ${r.heapMB}MB`);
await t.done();
