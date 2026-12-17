// San Francisco's Victorian trim kit (US_PACK_DETAIL_AUDIT.md San Francisco 11-15, view3d victorianTrim
// and victorianStair): bracketed hoods (a pediment over some) on the Italianate rows, flat hoods over
// an incised board on the Stick rows, raised panels under the windows, quoins and corner boards up
// the fronts, brackets, a frieze and dentils under the flat-roofed rows' cornices, modillions on the
// Edwardians, and the stoops' nosings, newels and balustrades (view3d VICTORIAN lists the types). Shots gfx-sftrim-*.
import { boot } from './harness.mjs';
import { clashAudit, clashOk } from './lib-clash.mjs';
const t = await boot('sf-trim');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 80; i++) { await sleep(300); if (await W(() => MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()))) break; } await sleep(700); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// rows (low: Italianate, Stick, Queen Anne), flats (medium: Edwardian), and downtown for the control
const AREAS = [['sf-rows', 0, 'residential', 'low'], ['sf-rows', 520, 'residential', 'medium'], ['sf-downtown', 1040, 'office', 'high']];
await W((AREAS) => {
  const w = MB.doc.newWorld('sf-trim');
  w.meta.baseBiome = 'sf-rows';
  MB.doc.load(w);
  const R = MB.roads;
  MB.doc.transact('map', () => {
    for (const [, x0] of AREAS) {
      R.addRoad({ kind: 'free', x: x0 - 110, y: 0 }, { kind: 'free', x: x0 + 260, y: 0 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0 - 110, y: -130 }, { kind: 'free', x: x0 + 260, y: -130 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0, y: 80 }, { kind: 'free', x: x0, y: -230 }, null, 'residential-street');
      R.addRoad({ kind: 'free', x: x0 + 150, y: 80 }, { kind: 'free', x: x0 + 150, y: -230 }, null, 'residential-street');
    }
  });
  MB.doc.transact('zones', () => {
    for (const s of MB.doc.list('roads.segments')) {
      const g = MB.roads.geo(s), m = g.poly[Math.floor(g.poly.length / 2)];
      let best = AREAS[0];
      for (const a of AREAS) if (Math.abs(m[0] - (a[1] + 75)) < Math.abs(m[0] - (best[1] + 75))) best = a;
      for (const sd of [1, -1]) MB.zones.setZone(s.id, sd, best[2], best[3], { biome: best[0] });
    }
  });
}, AREAS);
await sleep(4000);
await W(() => { const s = MB.view3d.victorianStats; for (const k in s) s[k] = 0; });
await W(() => MB.view3d.setMode('full'));
await W(() => MB.view3d.setHour(15));
for (const [, x0] of AREAS) { await W((x) => MB.view3d.lookAt(x, -60, 300, 0, -60), x0 + 75); await settle(); }
const st = await W(() => Object.assign({}, MB.view3d.victorianStats));
const types = await W(() => { const o = {}; for (const b of MB.doc.list('buildings')) if (/^sfr-/.test(b.buildingType)) o[b.buildingType] = (o[b.buildingType] || 0) + 1; return o; });
console.log('types', JSON.stringify(types));
console.log('kit', JSON.stringify(st));
check('the rows wear the kit: hoods, pediments, panels under the windows', st.hood >= 20 && st.pediment >= 3 && st.panel >= 20, st);
check('quoins up the Italianate fronts, corner boards on the Stick and Queen Anne rows', st.quoin >= 20 && st.board >= 2, st);
check('brackets, a frieze and dentils under the flat-roofed cornices', st.bracket >= 4 && st.dentil >= 30 && st.frieze >= 1, st);
check('the stoops get nosings, newels and a balustrade', st.stair >= 3, st);
check('turned colonettes up the canted corners of the bays (G5)', st.colonette >= 10, st);
const a = await clashAudit(page, '^sfr-');
check('nothing drawn passes through anything else (lib-clash.mjs)', clashOk(a), a);

// close up: a flat-roofed Italianate's cornice and hoods, a Stick front, an Edwardian's cornice, a stoop
await W(() => MB.closeup.toggle(true));
const front = (re, flat) => W(([re, flat]) => {
  for (const b of MB.doc.list('buildings')) {
    const r = b.resolved;
    if (!r || !new RegExp(re).test(b.buildingType) || !r.frontDir || (flat && !MB.buildings.flatRoof(r.roof))) continue;
    const fp = r.footprint, fd = r.frontDir;
    let top = -Infinity, mid = null;
    for (let i = 0; i < fp.length; i++) { const p = fp[i], q = fp[(i + 1) % fp.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], d = m[0] * fd[0] + m[1] * fd[1]; if (d > top) { top = d; mid = m; } }
    const steps = (MB.yard.extras(b) || {}).steps || [];
    return { x: mid[0], y: mid[1], n: fd, h: r.height, st: steps[0] || null };
  }
  return null;
}, [re, !!flat]);
const view = async (o, n, dist, h, pitch, name, turn = 20) => {
  const yaw = (Math.atan2(-n[0], -n[1]) * 180) / Math.PI + turn;
  await W(([o, dist, h, pitch, yaw]) => { MB.view3d.lookAt(o.x, o.y, dist, yaw, pitch); const c = MB.view3d.camera(); MB.view3d.setCamera(Object.assign(c, { z: MB.view3d.closeHost().meshGroundAt(c.x, c.y) + h })); }, [o, dist, h, pitch, yaw]);
  await settle();
  await shot('gfx-sftrim-' + name + '.png');
};
const ital = await front('^sfr-italianate-row$', true);
check('a flat-roofed Italianate row to look at', !!ital, ital);
if (ital) await view(ital, ital.n, 8, ital.h - 1, 12, 'italianate-cornice', 18);
const stick = await front('^sfr-stick-row$', false);
if (stick) await view(stick, stick.n, 8, 4.5, 10, 'stick-front', -18);
const edw = await front('^sfr-edwardian-flats$', true);
if (edw) await view(edw, edw.n, 9, edw.h - 1, 12, 'edwardian-cornice', 22);
const withSteps = await front('^sfr-(italianate|stick|queen-anne)-row$', false);
if (withSteps && withSteps.st) { const s = withSteps.st; await view({ x: s.x + s.nx * 1.5, y: s.y + s.ny * 1.5 }, [s.nx, s.ny], 4.5, 1.6, -10, 'stoop', 30);
  const ps = await W(() => Object.assign({}, MB.closeProps.stats));
  check('the close level turns the stoop balustrade (G4: close-props.js vicStair)', (ps['vic-stair'] || 0) >= 1, ps);
}
await t.done();
