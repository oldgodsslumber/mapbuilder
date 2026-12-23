// A placed building stays as it was placed (js/buildings.js B.edited, js/doc.js D.before): when a newer
// version of the app would build it another way, an edit changes what was edited and nothing else; a
// building rolled again or rezoned is a new one; opening a map never rolls anything over.
import { boot } from './harness.mjs';
const t = await boot('look-kept'); const { page, open, check } = t; const W = (f, a) => page.evaluate(f, a);
await open();
const r = await W(() => {
  const D = MB.doc, B = MB.buildings, out = {}, J = JSON.stringify;
  const w = D.newWorld('y'); w.meta.baseBiome = 'northeast-colonial'; D.load(w);
  D.transact('m', () => { MB.roads.addRoad({ kind: 'free', x: -200, y: 0 }, { kind: 'free', x: 200, y: 0 }, null, 'residential-street'); });
  D.transact('z', () => { D.list('roads.segments').forEach((s) => { MB.zones.setZone(s.id, 1, 'commercial', 'low', { biome: 'northeast-colonial' }); MB.zones.setZone(s.id, -1, 'residential', 'medium', { biome: 'northeast-colonial' }); }); });
  const all = () => D.list('buildings'), looks = () => new Map(all().map((b) => [b.id, J(b.resolved)]));
  out.n = all().length; out.made = all().every((b) => b.resolved.made);
  // (each placed by an older build of the app; today's gives every one a cupola, another trim, a deeper outline)
  for (const b of all()) b.resolved.made = 'old';
  const real = B.resolveWith;
  B.resolveWith = (...a) => { const q = real(...a); if (!q) return q; q.features = (q.features || []).concat('new-thing'); q.trimColor = (a[0].overrides || {}).trimColor || '#123456'; q.footprint = q.footprint.map((p) => [p[0] + 0.5, p[1]]); return q; };
  const diff = (a, b) => { a = JSON.parse(a); return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => J(a[k]) !== J(b[k])).sort(); };
  const changed = (was) => all().filter((b) => was.get(b.id) !== J(b.resolved)).map((b) => b.id);
  const bs = all().filter((b) => b.interior), b0 = bs[0], b1 = bs[1], b2 = bs[2], b3 = all().find((b) => !b.interior);
  let was = looks(), iv = J(b0.interior);
  B.setOverride([b0], 'wallColor', '#abcdef');
  out.color = { diff: diff(was.get(b0.id), b0.resolved), others: changed(was).length, set: b0.resolved.wallColor, inside: J(b0.interior) === iv };
  D.undo(); out.undo = changed(was).length; D.redo(); D.undo();
  B.setOverride([b0], 'trimColor', '#123456'); // (what today's code would give anyway)
  out.trim = b0.resolved.trimColor; D.undo();
  B.setOverride([b3], 'floors', b3.resolved.floors + 1);
  out.floors = { up: b3.resolved.floors - JSON.parse(was.get(b3.id)).floors, features: J(b3.resolved.features) === J(JSON.parse(was.get(b3.id)).features), trim: b3.resolved.trimColor === JSON.parse(was.get(b3.id)).trimColor, fresh: J(b3.resolved.footprint) === J(B.resolve(b3).footprint) }; D.undo();
  // a change in the style library that touches no building's look; one that touches one type's
  const ty = B.type(b1.buildingType), users = all().filter((b) => b.buildingType === ty.id).length;
  D.update('styleLibrary.buildingTypes', ty.id, { name: 'Renamed' });
  out.rename = changed(was).length; D.undo();
  D.update('styleLibrary.buildingTypes', ty.id, { floors: [ty.floors[1] + 1, ty.floors[1] + 1] });
  out.type = { changed: changed(was).length, users }; D.undo();
  out.back = changed(was).length;
  B.randomize([b2]); out.reroll = b2.resolved.trimColor === '#123456' && b2.resolved.features.includes('new-thing'); D.undo();
  const zn = D.get('zones', D.get('lots', b0.lot).zone); MB.zones.setZone(zn.segment, zn.side, 'office', 'low', { biome: 'northeast-colonial' });
  const nb = all().filter((b) => (D.get('zones', (D.get('lots', b.lot) || {}).zone) || {}).use === 'office'); out.rezone = [nb.length, nb.filter((b) => b.resolved.features.includes('new-thing')).length];
  B.resolveWith = real;
  // opening a map
  const file = JSON.parse(J(D.world)); Object.assign(file, { pendingRelot: true, pendingRelook: true, pendingRetype: ['commercial'] });
  const m = D.migrate(file); out.open = ['pendingRelot', 'pendingRelook', 'pendingRetype'].filter((k) => k in m);
  return out;
});
console.log(JSON.stringify(r));
check('a street of buildings, each saying which build made it', r.n > 15 && r.made, r.n);
check('a new wall color changes the wall color and nothing else', r.color.diff.join() === 'wallColor' && r.color.others === 1 && r.color.set === '#abcdef' && r.color.inside, r.color);
check('undo brings it back as placed', r.undo === 0 && r.back === 0, [r.undo, r.back]);
check('a color set to what today\'s code would give holds', r.trim === '#123456', r.trim);
check('another floor: its shape made to fit, its details and colors as placed', r.floors.up === 1 && r.floors.features && r.floors.trim && r.floors.fresh, r.floors);
check('a type renamed changes no building', r.rename === 0, r.rename);
check('a type\'s floors changed: its own buildings only', r.type.changed > 0 && r.type.changed <= r.type.users, r.type);
check('rolled again: a new building', r.reroll);
check('rezoned: new buildings', r.rezone[0] > 0 && r.rezone[0] === r.rezone[1], r.rezone);
check('opening a map lays nothing out again', !r.open.length, r.open);
await t.done();
