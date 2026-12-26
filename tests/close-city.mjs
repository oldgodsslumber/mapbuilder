// The close level's city pieces (js/close-city.js, CLOSE_DETAIL_PLAN.md): with Better GFX on,
// near the camera, the New Orleans galleries' iron lace, railings and columns, shutters, NYC's
// cast-iron pilasters, the packs' street lamps (gas, acorn, globe, cobra) and the wooden poles'
// crossarm hardware, and the Art Deco crowns' piers and chevrons, get fine parts laid over the middle level's. Records come from the buildings as
// drawn; lamps and poles from furniture.js polesOn. Within a triangle budget.
import { boot } from './harness.mjs';
const t = await boot('close-city');
const { page, open, shot, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// (drawn, and drawn the same for a second and a half on end: the fine pieces are built again once the camera rests)
const settle = async () => { let was = null, same = 0; for (let i = 0; i < 240 && same < 5; i++) { await sleep(300); const now = await W(() => (MB.view3d.ready && !MB.view3d.pending() && (!MB.closeup.on || MB.closeup.ready()) ? JSON.stringify(MB.closeCity.stats) : null)); same = now && now === was ? same + 1 : 0; was = now; } await sleep(300); };
await open();
await page.waitForFunction(() => MB.assets && MB.assets.ready, { timeout: 20000 });

// a street of each, far apart
const STREETS = [
  ['quarter', 'nola-quarter', 'commercial', 'medium'],
  ['quarter-homes', 'nola-quarter', 'residential', 'medium'],
  ['cast-iron', 'nyc-manhattan-towers', 'commercial', 'low'],
  ['boston', 'bos-downtown', 'commercial', 'medium'],
  ['dc', 'dc-rowhouse', 'residential', 'medium'],
  ['colonial', 'northeast-colonial', 'residential', 'low'],
  ['suburb', 'suburban-midwest', 'commercial', 'low'],
  ['deckers', 'bos-three-deckers', 'residential', 'medium'],
  ['deco', 'nyc-manhattan-towers', 'office', 'high'],
];
await W((STREETS) => {
  const w = MB.doc.newWorld('close-city');
  w.meta.baseBiome = 'suburban-midwest';
  MB.doc.load(w);
  MB.doc.transact('map', () => {
    STREETS.forEach((s, i) => MB.roads.addRoad({ kind: 'free', x: -120, y: 900 - i * 300 }, { kind: 'free', x: 120, y: 900 - i * 300 }, null, 'residential-street'));
  });
  const segs = MB.doc.list('roads.segments');
  MB.doc.transact('zones', () => {
    STREETS.forEach(([, pack, use, density], i) => {
      const seg = segs.find((g) => Math.abs(MB.roads.geo(g).poly[0][1] - (900 - i * 300)) < 1);
      for (const side of [1, -1]) MB.zones.setZone(seg.id, side, use, density, { biome: pack });
    });
  });
}, STREETS);
await sleep(2500);
await W(() => MB.view3d.setMode('full'));
await W(() => MB.closeup.toggle(true));
await settle();

const seen = {};
let dcTurrets = 0;
for (const [name] of STREETS) {
  const i = STREETS.findIndex((s) => s[0] === name), y = 900 - i * 300;
  // stand on the sidewalk looking along the street front
  await W(([y]) => {
    MB.view3d.lookAt(10, y + 14, 14, 200, -6);
    MB.view3d.setCamera(Object.assign(MB.view3d.camera(), { z: MB.view3d.camera().z + 3 }));
  }, [y]);
  await settle();
  const st = await W(() => Object.assign({}, MB.closeCity.stats));
  seen[name] = st;
  if (name === 'dc') dcTurrets = await W(([y]) => MB.view3d.closeHost().cityNear(0, y, 200).filter((o) => o.k === 'bay' && o.roof).length, [y]);
  console.log(name.padEnd(14), JSON.stringify(st));
  await shot('close-city-' + name + '.png');
}
const q = seen.quarter || {}, qh = seen['quarter-homes'] || {};
check('the Quarter: iron lace, railings and gallery columns', (q.lace || 0) + (qh.lace || 0) >= 2 && (q.rail || 0) + (qh.rail || 0) >= 2 && (q.column || 0) + (qh.column || 0) >= 4, [q, qh]);
check('the Quarter: shutters', (q.shutter || 0) + (qh.shutter || 0) >= 8, [q.shutter, qh.shutter]);
check('the Quarter: gas lamps', (q['lamp-gas'] || 0) >= 2, q);
check('NYC cast-iron fronts: pilasters', (seen['cast-iron'].pilaster || 0) >= 3, seen['cast-iron']);
check('Boston downtown: acorn lamps', (seen.boston['lamp-acorn'] || 0) >= 2, seen.boston);
check('DC rowhouses: globe lamps', (seen.dc['lamp-globe'] || 0) >= 2, seen.dc);
check('a colonial street: gas lamps (its streetLamps since migration 92)', (seen.colonial['lamp-gas'] || 0) >= 2, seen.colonial);
check('the suburb: cobra heads', (seen.suburb['lamp-cobra'] || 0) >= 2, seen.suburb);
check('bays: Boston three-deckers and DC rows', (seen.deckers.bay || 0) >= 3 && (seen.dc.bay || 0) >= 3, [seen.deckers.bay, seen.dc.bay]);
// (turrets by the street's records, not the camera's spot: which rows get one varies with the build)
check('turrets: the DC rows carry some up past the cornice', (seen.dc.turret || 0) >= 1 || dcTurrets >= 1, { stats: seen.dc, street: dcTurrets });
check('the city pieces stay within budget (under 400k triangles at 80 m)', Object.values(seen).every((s) => s.tris < 400000), Object.fromEntries(Object.entries(seen).map(([k, s]) => [k, s.tris])));
// drawn: the close group holds the pieces as meshes
const meshes = await W(() => { const g = MB.view3d.closeHost().scene.getObjectByName('close-openings'); return g ? g.children.length : -1; });
check('drawn in the close group with the doors and windows', meshes >= 1, meshes);

// up close: the camera stands out from a piece (along its facing), looking back at it
for (const [name, street, kind, d, pitch] of [
  ['gallery', 'quarter', 'lace', 6, -4],
  ['railing', 'quarter', 'rail', 4, -6],
  ['shutter', 'quarter-homes', 'shutter', 2.6, 0],
  ['pilaster', 'cast-iron', 'pilaster', 5, 8],
  ['gas-lamp', 'quarter', 'lamp', 2.4, 6],
  ['acorn-lamp', 'boston', 'lamp', 2.4, 10],
  ['pole', 'colonial', 'pole', 6, 30],
  ['bay', 'deckers', 'bay', 7, 6],
  ['turret', 'dc', 'turret', 9, 22],
  ['deco-crown', 'deco', 'deco', 14, 8],
]) {
  const i = STREETS.findIndex((s) => s[0] === street), y0 = 900 - i * 300;
  await W(([y0]) => MB.view3d.lookAt(0, y0, 40, 0, -30), [y0]); // (its chunks at full detail first)
  await settle();
  const ok = await W(([kind, y0, d, pitch]) => {
    const H = MB.view3d.closeHost();
    let p = null;
    if (kind === 'lamp' || kind === 'pole') {
      const seg = MB.doc.list('roads.segments').find((g) => Math.abs(MB.roads.geo(g).poly[0][1] - y0) < 1);
      const ps = MB.furniture.polesOn(seg).filter((q) => (kind === 'lamp' ? q.post : q.wires)).sort((a, b) => Math.abs(a.x) - Math.abs(b.x));
      // (seen from over the road: nx, ny point at it)
      if (ps[0]) p = { x: ps[0].x, y: ps[0].y, z: H.meshGroundAt(ps[0].x, ps[0].y) + (kind === 'lamp' ? 3.4 : 7.6), nx: ps[0].nx, ny: ps[0].ny };
    } else {
      const rs = H.cityNear(0, y0, 60).filter((o) => (kind === 'turret' ? o.k === 'bay' && o.roof : o.k === kind)).sort((a, b) => Math.hypot(a.x, a.y - y0) - Math.hypot(b.x, b.y - y0));
      const o = rs[0];
      // (a bay's longest edge is the one against the house: it faces the opposite way)
      const bayN = (q) => { const fp = q.fp; let best = null; for (let i = 0; i < fp.length; i++) { const p0 = fp[i], p1 = fp[(i + 1) % fp.length], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); if (!best || l > best.l) best = { l, n: [(p1[1] - p0[1]) / l, -(p1[0] - p0[0]) / l] }; } return [-best.n[0], -best.n[1]]; };
      if (o && o.k === 'bay') { const nb = bayN(o); p = { x: o.x, y: o.y, z: o.roof ? o.roof.zE : o.z0 + o.fh * 1.5, nx: nb[0], ny: nb[1] }; }
      else if (o) p = { x: o.x, y: o.y, z: o.k === 'pilaster' ? o.z0 + 2.5 : o.k === 'rail' ? o.z + 0.6 : o.k === 'deco' ? o.z + o.h * 0.5 : o.z, nx: o.n[0], ny: o.n[1] };
    }
    if (!p) return false;
    H.groups.trees.visible = false; // (street trees stand in front of everything here: the shot is of the piece)
    const yaw = (Math.atan2(-p.nx, -p.ny) * 180) / Math.PI + 18;
    MB.view3d.setCamera({ x: p.x, y: p.y, z: p.z, yaw, pitch, dist: d });
    return true;
  }, [kind, y0, d, pitch]);
  if (!ok) console.log('no', kind, 'on', street);
  await settle();
  await shot('close-city-' + name + '-close.png');
  if (kind === 'deco') { let hs = {}; for (let i = 0; i < 20; i++) { hs = await W(() => Object.assign({}, MB.closeCity.highStats)); if ((hs.deco || 0) >= 2) break; await sleep(300); } check('Art Deco crowns: piers and chevrons when the camera is up by them', (hs.deco || 0) >= 2, hs); }
  await W(() => { MB.view3d.closeHost().groups.trees.visible = true; });
}
check('no errors on the page', t.errors.length === 0, t.errors.slice(0, 3));
await t.done();
