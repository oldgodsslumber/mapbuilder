// Tokyo Station Fronts, phase 3b (TOKYO_PACKS_PLAN.md): an elevated line in a Tokyo pack is a
// concrete rigid-frame viaduct (style 'jp-rc'), not the steel El; its bays over open ground are
// closed in as shops (gadoshita), none over the road it crosses; no street pole stands under the
// deck and the wires break across it; a scramble crossing paints zebras on every arm, two
// diagonals and the stop lines, and the export carries its walks; the department stores and
// fashion towers carry big video screens; an American elevated line keeps its own style and has no
// shops under it; an older map picks up the viaduct and the screens (migration 70 -> 71).
import { boot } from './harness.mjs';
import { clashAudit, clashOk, clashBad } from './lib-clash.mjs';
const t = await boot('tokyo-station');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { for (let i = 0; i < 100; i++) { await sleep(400); if (await W(() => MB.view3d.ready && !MB.view3d.pending())) break; } };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a station-front street block, an elevated commuter line along behind it and across a street
const build = (PACK) => W((PACK) => {
  const w = MB.doc.newWorld('viaduct');
  w.meta.baseBiome = PACK;
  if (/^tky-/.test(PACK)) w.meta.driveSide = 'left';
  MB.doc.load(w);
  const R = MB.roads, Lv = MB.levels, jp = /^tky-/.test(PACK), road = jp ? 'jp-street' : 'local', main = jp ? 'jp-arterial' : 'local';
  // the station street along y = 0, a cross street through it at x = 0, the line along y = 110
  MB.doc.transact('map', () => {
    R.addRoad({ kind: 'free', x: -260, y: 0 }, { kind: 'free', x: 260, y: 0 }, null, main);
    R.addRoad({ kind: 'free', x: 0, y: -160 }, { kind: 'free', x: 0, y: 170 }, null, road);
    MB.rail.addPath({ kind: 'free', x: -260, y: 110 }, { kind: 'free', x: 260, y: 110 }, null, { railType: 'commuter', grade: 'surface', line: null }, { nodeProps: { level: 8 }, splitProps: Lv.splitProps(MB.rail), passes: Lv.passesFor(MB.rail) });
  });
  const segs = MB.doc.list('roads.segments').filter((s) => Math.abs(MB.roads.geo(s).poly[0][1]) < 1 && Math.abs(MB.roads.geo(s).poly[MB.roads.geo(s).poly.length - 1][1]) < 1);
  // department stores and towers round the crossing on the south side, shops on the north
  MB.doc.transact('zones', () => { for (const s of segs) { MB.zones.setZone(s.id, -1, 'commercial', 'high', { biome: PACK }); MB.zones.setZone(s.id, 1, 'commercial', 'medium', { biome: PACK }); } });
  const n0 = MB.doc.list('roads.nodes').find((n) => Math.hypot(n.x, n.y) < 1);
  if (jp && n0) MB.doc.transact('scramble', () => MB.doc.update('roads.nodes', n0.id, { scramble: true }));
  window.__node = n0 && n0.id;
}, PACK);

await build('tky-ekimae');
await sleep(4000);
await W(() => MB.view3d.setMode('full'));
await settle();
await W(() => MB.view3d.setHour(14));
await W(() => MB.view3d.lookAt(0, 60, 220, 200, -30));
await settle();
const jp = await W(() => {
  const segs = MB.doc.list('rail.segments'), Lv = MB.levels, out = [];
  for (const s of segs) {
    const b = Lv.bridgeRuns(s, MB.rail).length ? Lv.bridgeOf(s, null, MB.rail) : null;
    out.push(b && b.style);
  }
  const g = MB.view3d.gadoshita();
  // a bay over the cross street (x = 0, the street's half width + a margin)
  const overRoad = g.filter((q) => Math.min(q.a[0], q.b[0]) < 6 && Math.max(q.a[0], q.b[0]) > -6);
  return { styles: out, bays: g.length, kinds: [...new Set(g.map((q) => q.kind))], overRoad: overRoad.length, heights: [...new Set(g.map((q) => Math.round((q.soff - q.g) * 10) / 10))] };
});
check('an elevated line in a Tokyo pack is a concrete rigid-frame viaduct', jp.styles.length && jp.styles.filter(Boolean).every((s) => s === 'jp-rc'), jp);
check('its bays over open ground are closed in as shops, of more than one kind', jp.bays >= 8 && jp.kinds.length >= 2, jp);
check('no shop bay stands over the street it crosses', jp.overRoad === 0, jp);
// no street pole stands under the deck, and no wire runs through it
const poles = await W(() => {
  const rs = MB.doc.list('rail.segments')[0], rg = MB.rail.geo(rs), half = MB.rail.bedHalf(rs) + 2.4, out = { poles: 0, under: 0, breaks: 0 };
  for (const s of MB.doc.list('roads.segments')) for (const p of MB.furniture.polesOn(s)) {
    out.poles++;
    if (MB.geom.nearestOnPoly(rg.poly, p.x, p.y).d < half) out.under++;
    if (p.breakBefore) out.breaks++;
  }
  return out;
});
check('no street pole stands under the viaduct, and the wires break across it', poles.poles > 4 && poles.under === 0 && poles.breaks >= 1, poles);
// the scramble: a zebra on all four arms, two diagonals, four stop lines; in the export
const sc = await W(async () => {
  const L = MB.markings.scramble(window.__node), ex = (await MB.exporter.build()).world;
  const en = ex && ex.roads.nodes.find((n) => n.id === window.__node);
  return { walks: L && L.walks.filter((w) => !w.diagonal).length, diagonals: L && L.diagonals, stops: L && L.stops.length, exported: en && en.scrambleLayout ? en.scrambleLayout.walks.length : null, hasExport: !!ex };
});
check('the scramble crossing: zebras on every arm, two diagonals, a stop line on each arm', sc.walks === 4 && sc.diagonals === 2 && sc.stops === 4, sc);
check('the export carries the scramble\'s walks', sc.exported === 6, sc);
// the big stores carry video screens, each on its front and clear of its signs
const scr = await W(() => {
  const D = MB.doc, withF = D.list('buildings').filter((b) => b.resolved && b.resolved.features.includes('screen'));
  const drawn = MB.view3d.screens();
  // (a tower stepped back over its podium: the screen on the podium's front, not up in the air
  // in front of the tower: its top under the first setback)
  const floating = drawn.filter((s) => { const b = D.get('buildings', s.id), t = MB.buildings.type(b.buildingType), r = b.resolved; if (!t.stepBack || !t.tiers) return false; const fh = r.height / r.floors, cut = Math.round(r.floors * t.tiers[0][0]); return s.z + s.h / 2 > MB.terrain.groundAt(s.at[0], s.at[1]) + cut * fh + 1.5; }).length;
  return { feature: withF.length, drawn: drawn.length, floating, types: [...new Set(withF.map((b) => b.buildingType))], sizes: drawn.map((s) => [Math.round(s.w * 10) / 10, Math.round(s.h * 10) / 10]) };
});
check('the department stores and towers carry big video screens', scr.feature >= 1 && scr.drawn >= 1 && scr.sizes.every(([w, h]) => w >= 4 && Math.abs(h / w - 0.5625) < 0.02), scr);
check('a stepped tower\'s screen is on its podium front, not in the air before the tower', scr.floating === 0, scr);
const clash = await clashAudit(page);
check('nothing drawn clashes', clashOk(clash), clashBad(clash));
await W(() => MB.view3d.lookAt(-60, 90, 46, 160, -10));
await settle();
await shot('station-gadoshita.png');
await W(() => MB.view3d.lookAt(0, 90, 70, 180, -14));
await settle();
await shot('station-viaduct.png');
await W(() => MB.view3d.lookAt(0, 0, 70, 200, -48));
await settle();
await shot('station-scramble.png');
// (the biggest screen, from 30 m out over the street at its own height: the orbit target set on it)
const sv = await W(() => { const s = MB.view3d.screens().sort((a, b) => b.w - a.w)[0]; return s ? { x: s.at[0], y: s.at[1], z: s.z, yaw: Math.atan2(-s.nx, -s.ny) * 180 / Math.PI } : null; }); // (n points out of the front; yaw 0 looks north)
if (sv) { await W((sv) => MB.view3d.setCamera({ x: sv.x, y: sv.y, z: sv.z, yaw: sv.yaw + 25, pitch: -6, dist: 30 }), sv); await settle(); await shot('station-screens.png'); }

// the same in an American pack: its own viaduct, no shops under it
await build('classic-northeast-urban');
await sleep(4000);
await settle();
const us = await W(() => ({ styles: MB.doc.list('rail.segments').filter((s) => MB.levels.bridgeRuns(s, MB.rail).length).map((s) => MB.levels.bridgeOf(s, null, MB.rail).style), bays: MB.view3d.gadoshita().length }));
check('an American elevated line keeps its own style and has no shops under it', us.styles.length && !us.styles.includes('jp-rc') && us.bays === 0, us);

// an older map picks up the viaduct and the screens
const mig = await W(() => {
  const w = MB.doc.newWorld('old');
  w.version = 70;
  for (const b of w.styleLibrary.biomes) if (b.transit) delete b.transit.viaduct;
  for (const t of w.styleLibrary.buildingTypes) if (t.odds) delete t.odds.screen;
  const m = MB.doc.migrate(JSON.parse(JSON.stringify(w))), lib = m.styleLibrary;
  return { version: m.version, viaducts: lib.biomes.filter((b) => b.transit && b.transit.viaduct === 'jp-rc').map((b) => b.id), screens: lib.buildingTypes.filter((t) => t.odds && t.odds.screen).map((t) => t.id) };
});
check('an older map picks up the viaduct and the screens', mig.version >= 71 && ['tky-residential', 'tky-shitamachi', 'tky-ekimae'].every((id) => mig.viaducts.includes(id)) && ['tke-zakkyo', 'tke-terminal', 'tke-terminal-tower', 'tke-big-store', 'tke-fashion-tower'].every((id) => mig.screens.includes(id)), mig); // (packs added since come with theirs)

await t.done();
