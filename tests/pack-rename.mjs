// Pack rename: Old Town Marblehead -> Northeast Colonial. Migration on copies of old maps.
import { boot } from './harness.mjs';
const t = await boot('pack-rename');
const { page, open, check } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
await open();
const r = await W(() => {
  const D = MB.doc, R = MB.defaults.renamed, N = MB.defaults.renamedNames, out = {};
  const fresh = D.newWorld('rn');
  out.freshVersion = fresh.version;
  out.want = MB.doc.VERSION;
  out.freshPack = fresh.styleLibrary.biomes.filter((b) => b.id === 'northeast-colonial').map((b) => b.name);
  out.freshOld = JSON.stringify(fresh).match(/old-town[a-z-]*|Old Town/g);
  // a version-30 map: the same library under the old ids and names, zones, regions and buildings using them
  let j = JSON.stringify(fresh);
  for (const [o, n] of Object.entries(R)) j = j.split('"' + n + '"').join('"' + o + '"');
  for (const [o, n] of Object.entries(N)) j = j.split('"' + n + '"').join('"' + o + '"');
  const old = JSON.parse(j);
  old.version = 30;
  old.meta.baseBiome = 'old-town-marblehead';
  old.zones = [{ id: 'z1', use: 'commercial', density: 'low', biome: 'old-town-marblehead', depth: 30 }, { id: 'z2', use: 'residential', density: 'low', biome: 'coastal-new-england' }];
  old.biomeRegions = [{ id: 'r1', biome: 'old-town-marblehead', points: [[0, 0], [1, 0], [1, 1]] }];
  old.buildings = [{ id: 'b1', type: 'old-town-shop', resolved: { biome: 'old-town-marblehead', buildingType: 'old-town-shop' } }];
  old.designs = [{ id: 'dx', buildingType: 'old-town-bank' }];
  old.styleLibrary.buildingTypes.find((x) => x.id === 'old-town-mansion').name = 'My captain house';
  out.oldCount = (JSON.stringify(old).match(/old-town[a-z-]*/g) || []).length;
  const m = D.migrate(old), s = JSON.stringify(m);
  out.v30 = {
    version: m.version, leftover: s.match(/old-town[a-z-]*|Old Town/g),
    pack: m.styleLibrary.biomes.filter((b) => b.id === 'northeast-colonial').map((b) => b.name),
    packs: m.styleLibrary.biomes.length, packsFresh: fresh.styleLibrary.biomes.length,
    types: m.styleLibrary.buildingTypes.length, typesFresh: fresh.styleLibrary.buildingTypes.length,
    mansion: m.styleLibrary.buildingTypes.find((x) => x.id === 'northeast-colonial-mansion').name,
    shop: m.styleLibrary.buildingTypes.find((x) => x.id === 'northeast-colonial-shop').name,
    preset: (m.styleLibrary.autoZonePresets || []).filter((p) => /colonial/.test(p.id)).map((p) => [p.id, p.name, p.biome]),
    zone: m.zones[0].biome, region: m.biomeRegions[0].biome, base: m.meta.baseBiome, b: m.buildings[0], design: m.designs[0].buildingType,
  };
  // a version-1 map: every migration from the start
  const v1 = D.migrate({ version: 1, meta: { name: 'ancient' } }), s1 = JSON.stringify(v1);
  out.v1 = { version: v1.version, leftover: s1.match(/old-town[a-z-]*|Old Town/g), ids: v1.styleLibrary.biomes.map((b) => b.id).filter((x) => /colonial/.test(x)), dupIds: v1.styleLibrary.buildingTypes.length - new Set(v1.styleLibrary.buildingTypes.map((x) => x.id)).size, types: v1.styleLibrary.buildingTypes.filter((x) => /northeast-colonial/.test(x.id)).length };
  return out;
});
console.log(JSON.stringify(r, null, 1));
check('fresh map: pack is Northeast Colonial, no old ids', r.freshPack[0] === 'Northeast Colonial' && !r.freshOld && r.freshVersion === r.want);
const v = r.v30;
check('v30 map: no old ids or names left', !v.leftover && r.oldCount > 30, v.leftover);
check('v30 map: zones, regions, base, buildings, designs renamed', v.zone === 'northeast-colonial' && v.region === 'northeast-colonial' && v.base === 'northeast-colonial' && v.b.type === 'northeast-colonial-shop' && v.b.resolved.buildingType === 'northeast-colonial-shop' && v.design === 'northeast-colonial-bank');
check('v30 map: default names renamed, owner-renamed kept', v.shop === 'Shop (Northeast Colonial)' && v.mansion === 'My captain house' && v.pack[0] === 'Northeast Colonial');
check('v30 map: no duplicates', v.packs === v.packsFresh && v.types === v.typesFresh && v.preset.length === 1, [v.packs, v.packsFresh, v.types, v.typesFresh, v.preset]);
check('v1 map: migrates clean', r.v1.version === r.want && !r.v1.leftover && r.v1.ids.join() === 'northeast-colonial' && r.v1.dupIds === 0 && r.v1.types === 8, r.v1);
// the app on a map with the pack in use: load, zone panel names
await W(() => { const w = MB.doc.newWorld('rn'); w.meta.baseBiome = 'northeast-colonial'; MB.doc.load(w); });
await new Promise((res) => setTimeout(res, 800));
const txt = await W(() => document.body.innerText);
check('UI never says Old Town', !/Old Town/.test(txt));
await t.done();
