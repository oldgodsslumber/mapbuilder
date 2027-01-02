// The storefront rules, for every pack (Japan's packs have their own fronts and signs). What a commercial
// building's front must have, in one place; a region's style (its signs, awnings, ironwork, plants) is the
// pack's own. The drawing keeps the rules (js/view3d.js, js/buildings.js); FR.check measures what was drawn
// and says what breaks one. tests/storefronts.mjs runs it over every type in every pack.
//   name    a business open to the public has a readable name on its front, nothing of the building over it
//   glass   a shop has a real shop window, not a door alone
//   blank   no big blank wall to the street, unless its sort of building has none (FR.BLIND)
//   one     one business, one name: only a type of several shops is split into a row, neighbors not of one trade
//   room    a business open to the public has a room to walk into
//   plants  hanging plants and the like are sized to the porch they hang on
window.MB = window.MB || {};
(function () {
  'use strict';
  const B = MB.buildings, FR = (MB.storefrontRules = {});
  // sorts of building with blind walls by nature
  FR.BLIND = ['bigbox', 'mall', 'garage', 'storage', 'theater', 'church'];
  const blind = (y, ch) => !!y.windowless || FR.BLIND.includes(ch) || /movie|theat|storage|garage|warehouse/.test(y.id || '');
  // signs drawn with letters (the records the close level letters), and those with a name of their own design
  const NAMED = ['shopname', 'roofsign', 'marquee', 'dinersign', 'pawnsign', 'neon', 'kanban', 'signword'];
  FR.LOOK = 0.2; // (how steeply a person across the street looks up at a sign over a door)
  const NAME_MIN = 0.16; // (metres: letters a person across the street can read)

  FR.applies = (b) => { const r = b.resolved; return !!r && !b._sec && !B.leftHandPack(B.biome(r.biome)); };

  // The words on the front, by type, where its trade alone doesn't say it (kept here, not on the type, so a
  // saved map's own copy of a type has them too; a type's own `sign` comes first): one is picked for each.
  FR.WORDS = {
    'lad-department-store': 'DEPARTMENT STORE',
    'laf-department-store': 'DEPARTMENT STORE',
    'dcd-department-store': 'DEPARTMENT STORE',
    'chf-department-store': 'DEPARTMENT STORE',
    'cnu-department-store': 'DEPARTMENT STORE',
    'lvs-motel': 'MOTEL|MOTOR INN',
    'nyc-department-store': 'DEPARTMENT STORE',
    'nyt-department-store': 'DEPARTMENT STORE',
    'bdt-department-store': 'DEPARTMENT STORE',
    'nsg-department-store': 'DEPARTMENT STORE',
    'sfd-department-store': 'DEPARTMENT STORE',
    'dcr-department-branch': 'DEPARTMENT STORE',
    'chl-state-street-store': 'DEPARTMENT STORE',
    'chb-outlying-store': 'DEPARTMENT STORE',
    'nsg-market-hall': 'MARKET HALL',
    'chb-supermarket': 'SUPERMARKET|FOOD MARKET',
    'sub-mall': 'MALL|FASHION MALL|SHOPPING MALL',
    'strip-retail': 'PLAZA|SHOPPING CENTER',
    'gas-station': 'GAS|FUEL|GAS & GO',
    'jhv-gas-feed': 'GAS & FEED',
    'fast-food': 'BURGERS|CHICKEN|DRIVE-IN|SANDWICHES',
    'village-fast-food': 'BURGERS|CHICKEN|DRIVE-IN|SANDWICHES',
    'convenience-store': 'FOOD MART|QUICK STOP|MINI MART',
    'pharmacy': 'PHARMACY|DRUGS',
    'donut-shop': 'DONUTS|COFFEE & DONUTS',
    'city-pad-donut-shop': 'DONUTS|COFFEE & DONUTS',
    'village-donut-shop': 'DONUTS|COFFEE & DONUTS',
    'pnw-espresso-stand': 'ESPRESSO',
    'bank': 'BANK|CREDIT UNION|TRUST',
    'city-pad-bank': 'BANK|CREDIT UNION|TRUST',
    'village-bank': 'BANK|CREDIT UNION|TRUST',
    'nyc-savings-bank': 'SAVINGS BANK|TRUST CO',
    'cne-savings-bank': 'SAVINGS BANK|TRUST CO',
    'northeast-colonial-bank': 'SAVINGS BANK|TRUST CO',
    'cnu-branch-bank': 'SAVINGS BANK|TRUST CO',
    'rfl-town-bank': 'SAVINGS BANK|TRUST CO',
    'btd-diner': 'DINER|COFFEE SHOP',
    'laf-coffee-shop': 'DINER|COFFEE SHOP',
    'chb-corner-tavern': 'TAVERN',
    'chf-corner-tavern': 'TAVERN',
    'nec-tavern': 'TAVERN',
    'cne-harbor-tavern': 'TAVERN',
    'jht-saloon': 'SALOON',
    'nfq-creole-bar': 'BAR|LOUNGE',
    'nsg-corner-bar': 'BAR|LOUNGE',
    'smw-sports-bar': 'SPORTS BAR',
    'pnw-brewpub': 'BREWING CO|BREWPUB',
    'dcf-museum-cafe': 'CAFE',
    'rfl-town-cafe': 'CAFE',
    'jhv-cafe': 'CAFE',
    'lad-taqueria': 'TAQUERIA|TACOS',
    'sdb-taco-stand': 'TAQUERIA|TACOS',
    'dsw-taco-shop': 'TAQUERIA|TACOS',
    'sdd-cantina': 'CANTINA',
    'dsw-mission-restaurant': 'MEXICAN GRILL|HACIENDA',
    'sgf-seafood-shack': 'SEAFOOD|CLAM SHACK',
    'cne-seafood-shack': 'SEAFOOD|CLAM SHACK',
    'cne-seafood-restaurant': 'SEAFOOD',
    'sgf-barbecue-joint': 'BAR-B-Q|SMOKEHOUSE',
    'hnn-saimin-shop': 'SAIMIN',
    'hnw-plate-lunch': 'PLATE LUNCH',
    'sfd-banquet-restaurant': 'SEAFOOD PALACE|DIM SUM',
    'smw-family-restaurant': 'FAMILY RESTAURANT',
    'cne-ice-cream': 'ICE CREAM',
    'smw-custard-stand': 'FROZEN CUSTARD',
    'sgf-snowball-stand': 'SNO-BALLS',
    'jht-motel': 'MOTEL|MOTOR INN',
    'sdb-motor-inn': 'MOTEL|MOTOR INN',
    'roadside-hotel': 'MOTEL|MOTOR INN',
    'jht-lodge-hotel': 'LODGE',
    'jhv-guest-lodge': 'LODGE',
    'jtv-slopeside-hotel': 'LODGE',
    'cne-inn': 'INN',
    'dcd-convention-hall': 'CONVENTION CENTER',
    'dcf-museum': 'MUSEUM',
    'lvs-casino-podium': 'CASINO',
    'lvv-locals-casino': 'CASINO',
    'lvs-wedding-chapel': 'WEDDING CHAPEL',
    'rfl-opera-house': 'OPERA HOUSE',
    'cne-realty-office': 'REALTY',
    'cne-general-store': 'GENERAL STORE|COUNTRY STORE',
    'ne-country-store': 'GENERAL STORE|COUNTRY STORE',
    'hnn-crack-seed-store': 'CRACK SEED',
    'hnw-sundries-store': 'SUNDRIES',
    'jhv-feed-store': 'FEED & SUPPLY',
    'jhv-trading-post': 'TRADING POST',
    'jtv-ski-shop': 'SKI SHOP|SKI RENTALS',
    'sdb-surf-shop': 'SURF SHOP',
    'rfl-dollar-store': 'DOLLAR STORE|BARGAINS',
    'dcf-refreshment-pavilion': 'REFRESHMENTS',
  };
  // and by sort of building, for a type (one of the user's own) with neither words nor a trade
  const BY_CHAR = { gas: 'GAS', fastfood: 'BURGERS|CHICKEN|SANDWICHES', convenience: 'FOOD MART|QUICK STOP', pharmacy: 'PHARMACY|DRUGS', donut: 'DONUTS', bank: 'BANK|CREDIT UNION', bankhall: 'SAVINGS BANK', hotel: 'HOTEL', inn: 'INN', mall: 'MALL', strip: 'PLAZA', shack: 'SNACKS|ICE CREAM', restaurant: 'RESTAURANT|GRILL|KITCHEN', bigbox: 'SUPERSTORE|WAREHOUSE STORE', theater: 'THEATER', shop: 'GENERAL STORE' };
  const TRADE_OF = { restaurant: 'restaurant', hotel: 'inn', inn: 'inn', bank: 'bank', bankhall: 'bank', shop: 'general', hall: 'bank' };
  const BRANDED = ['gas', 'fastfood', 'convenience', 'pharmacy', 'donut', 'bigbox', 'mall', 'strip', 'shack']; // (its own brand's color, white letters)
  FR.wordsOf = (b) => { const y = B.type(b.buildingType) || {}, w = y.sign || FR.WORDS[y.id]; return w ? (Array.isArray(w) ? w : String(w).split('|')) : null; };
  // the name on the front, or null (no business, a row of shops with a board each, Japan's own signs)
  FR.nameOf = (b) => {
    const r = b.resolved; if (!FR.applies(b) || (r.shops && r.shops.length) || !FR.isPublic(b) || (r.features || []).includes('hospital-front') || (r.shore && (r.shore.navybase || r.shore.airport)) || (r.features || []).some((f) => f === 'louis-palace' || f === 'jazz-casino')) return null; // (Louis' is in gold over its doors: js/louis-3d.js) (a hospital's word is on the roof over its doors: js/hospital-3d.js)
    const own = FR.wordsOf(b), ch = B.character(B.type(b.buildingType) || {}), iv = b.interior, placed = iv && iv.venue && MB.interiorKinds && MB.interiorKinds.placeNamed && MB.interiorKinds.placeNamed(iv.venue);
    return B.shopName(b, r.trade || TRADE_OF[ch], null, own || (r.trade || placed ? null : BY_CHAR[ch] ? BY_CHAR[ch].split('|') : null));
  };
  // [board, letters]
  FR.colors = (b) => { const r = b.resolved; if (r.shore && r.shore.rest) { const q = MB.restPlan.colors(r.shore); return [q.a, q.ink]; } const ch = B.character(B.type(b.buildingType) || {}); return BRANDED.includes(ch) ? [B.brand(b), '#f6f4ee'] : B.tradeSign(b, r.trade || TRADE_OF[ch] || 'general', null); };
  // a line's width at letters 1 m high (js/close-props.js paintText)
  FR.textWidth = (s) => [...s].reduce((w, c) => w + (" I1'.".includes(c) ? 0.5 : 0.82), 0) - 0.22;
  // types drawn with a sign of their own design (only the near level draws it)
  FR.ownSign = (b) => /movie|theat|^nyo-diner$|^lvs-pawn-shop$|^lvs-downtown-casino$/.test(b.buildingType || '') || (b.resolved.features || []).includes('roof-sign') || !!B.playhouse(b);

  // where the front stands: { p, len, t, n }
  FR.front = (b) => {
    const r = b.resolved, bays = MB.view3d.frontBays(b); if (!bays) return null;
    let fp = r.footprint, a2 = 0; for (let i = 0; i < fp.length; i++) { const p = fp[i], q = fp[(i + 1) % fp.length]; a2 += p[0] * q[1] - q[0] * p[1]; }
    if (a2 < 0) fp = fp.slice().reverse();
    const p = fp[bays.i], q = fp[(bays.i + 1) % fp.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    const us = fp.map((c) => (c[0] - p[0]) * t[0] + (c[1] - p[1]) * t[1]); // (how far the building goes on past this wall, either side: a bay's face is only part of its front)
    return { p, len, t, n: [t[1], -t[0]], over: Math.max(0.5, Math.min(4, -Math.min(...us)), Math.min(4, Math.max(...us) - len)) };
  };

  FR.check = (b) => {
    const out = [], say = (rule, why) => out.push({ rule, why });
    if (!FR.applies(b)) return out;
    const V = MB.view3d, r = b.resolved, y = B.type(b.buildingType) || {}, ch = B.character(y), F = FR.front(b); if (!F) return out;
    const recs = V.cityRecsOf(b) || [], got = V.openingsOf(b), fh = r.floorHeight || y.floorHeight || 3.2, z0 = Math.min(...got.wins.map((w) => w.z - w.h / 2)), shops = r.shops || [];
    const on = (x, yy) => [(x - F.p[0]) * F.t[0] + (yy - F.p[1]) * F.t[1], (x - F.p[0]) * F.n[0] + (yy - F.p[1]) * F.n[1]];
    const wins = got.wins.map((w) => { const [u, d] = on(w.x, w.y); return { w, u, d, facing: w.nx * F.n[0] + w.ny * F.n[1] > 0.6 }; }).filter((q) => q.facing && q.d > -9 && q.d < 3 && /* (a bow's canted sides are the front too, and upper floors stepped back) */ q.u > -F.over && q.u < F.len + F.over);
    const units = shops.length ? shops.map((s, k) => k) : [null], pub = FR.isPublic(b);
    // room
    if (pub) for (const u of units) {
      const at = MB.interiors.fromBuilding(b, got.wins, fh, shops.length > 1 ? u : null);
      if (!at || !at.room || !at.room.recipe) { say('room', `no walk-in room${u != null ? ' in shop ' + u : ''} (${ch}, uses ${[...new Set(got.wins.map((w) => Math.floor(w.use || 0)))]})`); break; }
    }
    // name
    // (a sign on a post out front, js/front-plan.js, is a second one, read from the walk: smaller letters, and the wall has the name as well)
    const names = recs.filter((q) => NAMED.includes(q.k) && !q.post);
    for (const q of recs) if (q.post && Math.min(q.lh, (q.w * 0.94) / FR.textWidth(q.name)) < MB.frontRules.YARD.sign.least) say('name', `"${q.name}" on its post in letters ${q.lh.toFixed(2)} m high`);
    if (pub) {
      if (!names.length) say('name', `${ch}: no name on it`);
      const tri = names.some((q) => q.k === 'shopname') ? V.buildingParts(b).pos : null;
      for (const q of names.filter((k) => k.k === 'shopname')) {
        const lh = Math.min(q.lh || Math.min(0.42, q.h * 0.5), (q.w * 0.94) / FR.textWidth(q.name)); if (lh < NAME_MIN) say('name', `"${q.name}" in letters ${lh.toFixed(2)} m high`);
        const c = Math.max(FR.covered(q, tri, 0), FR.covered(q, tri, FR.LOOK)); if (c > 0.12) say('name', `"${q.name}" ${Math.round(c * 100)}% covered`);
      }
      if (shops.length && names.filter((q) => q.k === 'shopname').length < shops.length) say('name', 'a shop in the row has no name');
    }
    // glass: over a quarter of the ground floor of a shop
    if (pub && FR.isShop(b)) {
      const g = wins.filter((q) => !q.w.solid && q.w.z - q.w.h / 2 < z0 + 1.4 && q.w.z < z0 + fh && q.w.w * q.w.h > 0.5 && !(q.w.role >= 1.4 && q.w.role < 2)).reduce((s, q) => s + q.w.w, 0);
      if (g < Math.min(3, F.len * 0.22)) say('glass', `${g.toFixed(1)} m of shop window on a ${F.len.toFixed(1)} m front`);
    }
    // blank: on each floor, a stretch of front with nothing in it
    if (!blind(y, ch)) for (let f = 0; f < Math.min(r.floors, 8); f++) {
      const za = z0 + f * fh, zb = za + fh, here = wins.filter((q) => q.w.z + q.w.h / 2 > za + 0.3 && q.w.z - q.w.h / 2 < zb - 0.3).map((q) => [q.u - q.w.w / 2, q.u + q.w.w / 2]);
      for (const q of recs) if (q.x != null && q.w && q.z > za && q.z < zb + 0.5) { const [u, d] = on(q.x, q.y); if (d > -0.5 && d < 4) here.push([u - q.w / 2, u + q.w / 2]); }
      here.sort((a, c) => a[0] - c[0]); let end = 0, gap = 0; for (const [a, c] of here) { gap = Math.max(gap, a - end); end = Math.max(end, c); } gap = Math.max(gap, F.len - end);
      if (gap > 8.5) { say('blank', `floor ${f + 1}: ${gap.toFixed(1)} m of a ${F.len.toFixed(1)} m front has nothing in it (${ch}, ${r.windowStyle})`); break; }
    }
    // one
    if (shops.length > 1 && !(r.lot && r.lot.fuel)) { // (a gas station's store and its own garage are one business)
      const kinds = new Set((y.trades || []).map((t) => String(t && t.v != null ? t.v : t)));
      if (kinds.size < 2) say('one', 'a row of one trade only');
      for (let k = 1; k < shops.length; k++) if (shops[k].trade === shops[k - 1].trade) { say('one', `two ${shops[k].trade} shops side by side`); break; }
    }
    // plants
    for (const q of recs) if (q.k === 'gallerylife') { const p = q.hangs.find((h) => !(FR.fern(h.s) <= h.bay * 0.36 + 0.01 && FR.fern(h.s) <= 1.1)); if (p) { say('plants', `a fern ${FR.fern(p.s).toFixed(1)} m across in a ${(p.bay || 0).toFixed(1)} m bay`); } }
    return out;
  };

  // a hanging fern of size s, how wide (js/close-props.js gallerylife), and the size for a bay of a porch
  FR.fern = (s) => 1.9 * (s || 1);
  FR.fernFor = (bay) => Math.min(0.55, (bay * 0.36) / 1.9);

  // is it open to the public? (offices, flats, works, lots and empty ground are not)
  const PRIVATE = /^(office|offices|flats|home|house|works|warehouse|storage|garage|parking|industrial|none)$/;
  FR.isPublic = (b) => {
    const r = b.resolved, y = B.type(b.buildingType) || {}, ch = B.character(y);
    if ((y.fills || []).length && !(y.fills || []).some((f) => f.use === 'commercial')) return false;
    if (r.shops && r.shops.length) return true;
    if (/office|clinic|medical/.test(y.id || '') && !r.trade) return false;
    return !PRIVATE.test(ch) && !B.WORKS.includes(ch) && !B.BOATS.includes(ch) && !B.FARMS.includes(ch);
  };
  FR.isShop = (b) => { const r = b.resolved, ch = B.character(B.type(b.buildingType) || {}); return !!(r.trade || (r.shops && r.shops.length)) || /^(shop|strip|restaurant|cafe|convenience|pharmacy|donut|fastfood)$/.test(ch); };

  // how much of a sign the building itself stands in front of: rays from its face straight out, or down
  // to the eye of a person across the street (look: metres down for each metre out)
  FR.covered = (q, pos, look) => {
    const NU = 24, NV = 5, tris = [], w = q.w * 0.8, h = q.h * 0.6; // (the lettered part)
    for (let i = 0; i < pos.length; i += 9) {
      const T = []; let near = false, u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (let k = 0; k < 9; k += 3) { const dx = pos[i + k] - q.x, dy = -pos[i + k + 2] - q.y, u = dx * q.t[0] + dy * q.t[1], d = dx * q.n[0] + dy * q.n[1], v = pos[i + k + 1] - q.z + d * look; T.push([u, v, d]); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); if (d > 0.02 && d < 2.5) near = true; }
      if (near && u1 > -w / 2 && u0 < w / 2 && v1 > -h / 2 && v0 < h / 2) tris.push(T);
    }
    let hit = 0;
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
      const u = w * ((i + 0.5) / NU - 0.5), v = h * ((j + 0.5) / NV - 0.5);
      if (tris.some(([a, b, c]) => { const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(den) < 1e-9) return false; const s = ((b[1] - c[1]) * (u - c[0]) + (c[0] - b[0]) * (v - c[1])) / den, t = ((c[1] - a[1]) * (u - c[0]) + (a[0] - c[0]) * (v - c[1])) / den; if (s < 0 || t < 0 || s + t > 1) return false; const d = a[2] * s + b[2] * t + c[2] * (1 - s - t); return d > 0.02 && d < 2.5; })) hit++;
    }
    return hit / (NU * NV);
  };
})();
