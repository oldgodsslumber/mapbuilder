// A map from before the utilities (js/utility-rules.js) gets their seven types for the packs it has, once; its own types and
// its buildings stay as they are.   node tests/utility-old-map.mjs
import { app, street } from './app-node.mjs';
const BEFORE = 130; // (the file version the utilities came after: js/doc.js's step 130 adds them)
const { MB } = await app(), D = MB.doc, NEW = ['utl-water-works', 'utl-sewage-works', 'utl-recycling-center', 'utl-transfer-station', 'utl-substation-yard', 'utl-gas-works', 'utl-container-yard']; let bad = 0; const check = (s, ok, got) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', s, ok ? '' : JSON.stringify(got)); }, copy = (o) => JSON.parse(JSON.stringify(o));
const T0 = D.newWorld('w').styleLibrary.buildingTypes, first = T0.find((t) => t.id === 'smw-food-plant'); street(MB, first.id, first.fills[0], 8);
const old = copy(D.world); old.styleLibrary.buildingTypes = old.styleLibrary.buildingTypes.filter((t) => !NEW.includes(t.id)); old.version = BEFORE; const was = copy(old), all = D.migrate(copy(old)), ids = (w) => w.styleLibrary.buildingTypes.map((t) => t.id);
check('the seven types are there, once each', NEW.every((id) => ids(all).filter((q) => q === id).length === 1), ids(all).slice(-9));
check('the types it had are the same', JSON.stringify(all.styleLibrary.buildingTypes.filter((t) => !NEW.includes(t.id))) === JSON.stringify(was.styleLibrary.buildingTypes));
check('its lots and buildings are the same', JSON.stringify([all.buildings, all.lots, all.zones]) === JSON.stringify([was.buildings, was.lots, was.zones]));
D.load(copy(all)); const shape = (w) => JSON.stringify((Array.isArray(w.buildings) ? w.buildings : Object.values(w.buildings)).map((b) => [b.id, b.buildingType, b.resolved && b.resolved.footprint])); check('and still are once it is open', shape(D.world) === shape(was));
const few = copy(old); few.styleLibrary.biomes = few.styleLibrary.biomes.filter((b) => b.id === 'suburban-midwest'); const w2 = D.migrate(few), got = w2.styleLibrary.buildingTypes.filter((t) => NEW.includes(t.id));
check('a map with one pack gets only what that pack has', got.length === 5 && got.every((t) => t.fills.every((f) => f.biome === 'suburban-midwest')) && !got.some((t) => /gas|container/.test(t.id)), got.map((t) => t.id));
const again = copy(all); again.version = BEFORE; again.styleLibrary.buildingTypes.find((t) => t.id === NEW[0]).name = 'Mine'; const w3 = D.migrate(again); check('one that has them keeps its own', w3.styleLibrary.buildingTypes.filter((t) => t.id === NEW[0]).map((t) => t.name).join() === 'Mine');
console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
