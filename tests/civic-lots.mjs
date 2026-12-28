// Every building of the Civic button on every lot it offers: it goes up, stays on its lot, and the lot holds what the menu
// says (js/civic-lots.js). `node civic-lots.mjs --pics`: draw the menu's overhead pictures again as well (assets/civic).
import { boot, APP } from './harness.mjs'; import fs from 'node:fs'; import path from 'node:path';
const PICS = process.argv.includes('--pics'), t = await boot('civic-lots'), { page, open, check } = t; await open(); await page.waitForFunction(() => MB.assets && MB.assets.ready);
const got = await page.evaluate((PICS) => {
  const D = MB.doc, B = MB.buildings, C = MB.civicLots, out = [], done = new Set();
  for (const pack of ['pacific-northwest', 'northeast-colonial', 'tky-residential', 'oki-village', 'rj-satoyama']) for (const k of C.forPack(pack)) for (const s of k.sizes) {
    const pic = C.picOf(k, s); if (done.has(pic)) continue; done.add(pic);
    for (let turn = 0; turn < 3; turn++) {
      const w = D.newWorld('lots'); w.meta.baseBiome = pack; D.load(w);
      D.transact('r', () => MB.roads.addRoad({ kind: 'free', x: -300, y: 0 }, { kind: 'free', x: 300, y: 0 }, null, 'residential'));
      const seg = D.list('roads.segments')[0], y = MB.roads.dims(seg).total / 2 + 0.3, W = s.w, H = s.d, lot = { id: 'cl' + turn, polygon: [[-W / 2, y], [W / 2, y], [W / 2, y + H], [-W / 2, y + H]], front: [[-W / 2, y], [W / 2, y]], frontageSegment: seg.id, zone: null };
      const row = { pic, turn, type: !!B.type(k.type) && B.type(k.type).id === k.type, design: !C.designOf(k, s) || !!D.get('designs', C.designOf(k, s)), want: s.gets, W, H };
      D.transact('p', () => { D.add('lots', lot); B.create(lot, k.type, true, C.designOf(k, s)); });
      const b = B.onLot(lot.id), r = b && b.resolved; row.up = !!(r && r.footprint.length > 2);
      if (row.up) {
        const L = r.shore, pad = MB.furniture.pad(b), n = (q) => (L ? L.areas.filter((a) => a.kind === q).length : 0);
        row.on = r.footprint.every((p) => p[0] > -W / 2 - 0.05 && p[0] < W / 2 + 0.05 && p[1] > y - 0.05 && p[1] < y + H + 0.05); row.flag = b.flag || '';
        row.has = { stalls: L ? L.stalls.length : pad ? pad.stalls.length : 0, yard: n('cruiser yard') || n('training yard'), visitors: L && L.station ? L.stalls.filter((q) => !q.own).length : 0, field: n('playing field'), court: n('basketball court'), bus: n('bus loop') && !(L && L.hospital) ? 1 : 0, bay: n('ambulance bay'), heli: n('helipad'), garden: n('garden') };
        if (PICS && !turn) { const z = Math.min(5, 420 / Math.max(W, H)), im = document.createElement('canvas'), c2 = document.createElement('canvas'); const land = MB.view.COLORS.land; MB.view.COLORS.land = '#4b6847'; MB.view.exporting = true; MB.view.renderTo(im, { x: 0, y: y + H / 2, zoom: z }, W * z, H * z, 1, (l) => !/grid|lots|zones|label|select|flag/.test(l.id)); MB.view.exporting = false; MB.view.COLORS.land = land; c2.width = im.width; c2.height = im.height; const g = c2.getContext('2d'); g.drawImage(im, 0, 0); row.url = c2.toDataURL('image/webp', 0.86); }
      }
      out.push(row);
    }
  }
  return out;
}, PICS);
if (PICS) { const dir = path.join(APP, 'assets/civic'); fs.mkdirSync(dir, { recursive: true }); for (const r of got) if (r.url) fs.writeFileSync(path.join(APP, r.pic), Buffer.from(r.url.split(',')[1], 'base64')); }
const wrong = [], flags = {};
for (const r of got) {
  const say = (x) => wrong.push(`${r.pic} #${r.turn}: ${x}`); if (!r.type) say('no such building'); if (!r.design) say('no such design'); if (!r.up) { say('nothing goes up'); continue; } if (!r.on) say('off its lot'); if (r.flag) say('flagged ' + r.flag);
  const q = r.want; if (Math.abs((q.stalls || 0) - r.has.stalls) > Math.max(2, (q.stalls || 0) * 0.15)) say(`${r.has.stalls} parking places, not ${q.stalls || 0}`);
  for (const k of ['yard', 'visitors', 'field', 'court', 'bus', 'bay', 'heli', 'garden']) if (!!q[k] !== !!r.has[k]) say(`${k}: ${r.has[k]}`);
}
check('every lot holds what the menu says', !wrong.length, wrong);
const lost = [...new Set(got.map((r) => r.pic))].filter((p) => !fs.existsSync(path.join(APP, p))); check('every lot has its picture', !lost.length, lost);
await t.done();
