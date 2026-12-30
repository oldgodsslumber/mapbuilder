/* Where a map is: the region it gets when it is made. A real place finds its own from its spot on the globe; a blank or random
 * map asks once, first the region and then the neighborhood in it, by pictures. The map's region decides what is built, the
 * fences and what grows, so nothing later has to ask.
 *
 *   MB.where.at(lat, lon)    { pack, sure, others }  the neighborhood there; not sure: the place is far from any we have, and
 *                            others are the next most alike
 *   MB.where.set(pack)       makes it the whole map's (inside its own transaction), with the side its traffic keeps to
 *   MB.where.chooser(s, redraw)   the pages to choose by: s = { group, pack }, both filled in as they are picked
 *   MB.where.ask({ pack, done })  the same over whatever is open
 */
(function () {
  const MB = window.MB, D = MB.doc, U = MB.util, h = U.h, W = (MB.where = {}), RM = () => MB.regionMenu;
  const BIOMES = 'styleLibrary.biomes';

  // ---- the globe --------------------------------------------------------------------------------
  // cities and their quarters: [lat, lon, how far it reaches in km, pack]. A small quarter wins over the city it is in.
  const NEAR = [
    [42.357, -71.057, 1.6, 'bos-downtown'], [42.349, -71.078, 1.8, 'bos-brick-rows'], [42.36, -71.09, 9, 'bos-three-deckers'],
    [40.755, -73.983, 3, 'nyc-manhattan-towers'], [40.707, -74.01, 1.5, 'nyc-manhattan-towers'], [40.785, -73.975, 2.2, 'nyc-brownstone'], [40.81, -73.948, 2.5, 'nyc-brownstone'], [40.733, -74, 1.5, 'nyc-brownstone'], [40.68, -73.97, 5, 'nyc-brownstone'], [40.72, -74.05, 4, 'nyc-brownstone'], [40.74, -73.86, 11, 'nyc-outer-boroughs'], [40.85, -73.88, 8, 'nyc-outer-boroughs'], [40.62, -73.97, 8, 'nyc-outer-boroughs'], [40.58, -74.15, 9, 'nyc-outer-boroughs'],
    [38.903, -77.036, 1.3, 'dc-downtown'], [38.889, -77.023, 1.4, 'dc-federal'], [38.91, -77.02, 8, 'dc-rowhouse'], [39.29, -76.61, 7, 'dc-rowhouse'], [39.96, -75.16, 9, 'dc-rowhouse'],
    [41.883, -87.63, 2.2, 'chi-loop'], [41.92, -87.67, 8, 'chi-flats'], [41.8, -87.71, 13, 'chi-bungalow'],
    [29.958, -90.065, 0.9, 'nola-quarter'], [29.927, -90.093, 2.2, 'nola-garden'], [29.93, -90.115, 2.5, 'nola-garden'], [29.965, -90.05, 8, 'nola-shotgun'],
    [43.479, -110.762, 2.5, 'jh-town'], [43.587, -110.828, 3, 'jh-village'], [39.64, -106.37, 6, 'jh-village'], [39.19, -106.82, 6, 'jh-village'], [40.65, -111.5, 6, 'jh-village'], [39.48, -106.05, 6, 'jh-village'],
    [36.12, -115.17, 3, 'lv-strip'], [36.17, -115.14, 1.5, 'lv-strip'], [36.15, -115.17, 30, 'lv-valley'],
    [34.048, -118.25, 2.5, 'la-downtown'], [34.062, -118.3, 2, 'la-downtown'], [34.03, -118.3, 40, 'la-flats'],
    [37.789, -122.401, 1.8, 'sf-downtown'], [37.76, -122.44, 7, 'sf-rows'], [37.81, -122.25, 8, 'sf-rows'],
    [32.714, -117.16, 1.6, 'sd-downtown'], [32.78, -117.25, 6, 'sd-beach'], [32.99, -117.27, 15, 'sd-beach'], [32.75, -117.09, 12, 'la-flats'],
    [21.28, -157.83, 2, 'hnl-waikiki'], [21.308, -157.862, 1.3, 'hnl-waikiki'], [21.33, -157.85, 15, 'hnl-neighborhoods'],
    ...[[39.952, -75.165], [33.755, -84.39], [32.781, -96.8], [29.76, -95.367], [47.607, -122.335], [45.518, -122.677], [39.745, -104.995], [44.977, -93.268], [42.331, -83.047], [40.441, -80], [41.499, -81.692], [38.627, -90.195], [39.1, -94.583], [25.775, -80.19], [35.227, -80.843], [36.163, -86.78], [30.267, -97.743], [33.448, -112.074], [39.102, -84.512], [39.962, -83], [39.768, -86.158], [43.039, -87.909]].map((p) => [...p, 1.7, 'dense-downtown']),
    ...[[42.26, -71.8], [42.64, -71.32], [41.82, -71.41], [41.7, -71.15], [42.1, -72.58], [41.76, -72.68], [42.65, -73.75], [42.89, -78.87], [43.16, -77.6], [43.05, -76.15], [41.4, -75.66], [42.99, -71.46]].map((p) => [...p, 6, 'classic-northeast-urban']), [42.466, -70.95, 3, 'classic-northeast-urban'],
    [39.74, -104.99, 30, 'suburban-midwest'], [40.7, -111.9, 25, 'suburban-midwest'],
    [35.681, 139.765, 1.5, 'tky-marunouchi'], [35.692, 139.701, 1, 'tky-ekimae'], [35.659, 139.701, 0.9, 'tky-ekimae'], [35.73, 139.711, 0.9, 'tky-ekimae'], [35.71, 139.776, 0.7, 'tky-ekimae'], [35.714, 139.796, 2, 'tky-shitamachi'], [35.725, 139.767, 1.2, 'tky-shitamachi'], [35.63, 139.79, 4, 'tky-bayside'], [35.51, 139.74, 5, 'tky-bayside'], [35.68, 139.65, 35, 'tky-residential'], [35.45, 139.62, 12, 'tky-residential'],
    [34.669, 135.501, 2.5, 'tky-ekimae'], [34.68, 135.5, 16, 'tky-residential'], [35.17, 136.89, 2, 'tky-ekimae'], [35.17, 136.92, 12, 'tky-residential'], [33.59, 130.4, 1.6, 'tky-ekimae'], [33.58, 130.4, 9, 'tky-residential'], [43.06, 141.354, 1.4, 'tky-ekimae'],
    [35.004, 135.772, 5, 'rj-oldtown'], [36.562, 136.656, 3, 'rj-oldtown'], [36.142, 137.259, 2, 'rj-oldtown'], [34.596, 133.771, 1.5, 'rj-oldtown'], [35.924, 139.483, 1.2, 'rj-oldtown'], [39.6, 140.56, 2, 'rj-oldtown'], [34.41, 131.4, 2.5, 'rj-oldtown'],
    [35.626, 134.811, 2, 'rj-onsen'], [36.622, 138.596, 3, 'rj-onsen'], [33.28, 131.49, 4, 'rj-onsen'], [35.232, 139.06, 5, 'rj-onsen'], [38.57, 140.53, 2, 'rj-onsen'], [35.806, 137.244, 3, 'rj-onsen'],
    [35.676, 135.287, 3, 'rj-port'], [34.408, 133.2, 2.5, 'rj-port'], [34.383, 133.38, 2, 'rj-port'], [38.9, 141.58, 4, 'rj-port'],
    [36.257, 136.906, 4, 'rj-snow'], [42.86, 140.7, 15, 'rj-snow'], [36.7, 137.86, 8, 'rj-snow'], [36.94, 138.8, 10, 'rj-snow'], [38.26, 140.87, 9, 'rj-roadside'],
    [26.213, 127.685, 3.5, 'oki-naha'], [26.34, 127.755, 4, 'oki-coast'], [26.48, 127.84, 8, 'oki-coast'], [24.33, 124.087, 2.5, 'oki-village'], [24.34, 124.157, 4, 'oki-town'],
  ];
  // the country between: points of each, and the nearest one wins
  const WIDE = {
    'coastal-new-england': [[42.5, -70.85], [42.61, -70.66], [43.07, -70.76], [43.66, -70.25], [44.2, -69.06], [44.39, -68.2], [44.9, -67], [41.95, -70.66], [41.7, -70.2], [41.28, -70.1], [41.49, -71.31], [41.35, -71.97], [41.27, -72.6], [41, -72]],
    'northeast-colonial': [[42.46, -71.35], [44, -72.7], [43.7, -71.6], [42.35, -73.2], [42.1, -74.3], [42.9, -76], [42.5, -78.5], [41, -77.5], [40.04, -76.3], [40.4, -74.6], [39.2, -75.7], [38.3, -78], [37.3, -76.7], [45, -69.5], [41.6, -72.9], [44.1, -74.3]],
    'suburban-midwest': [[40, -83], [41.6, -81.5], [39.8, -86.2], [42.5, -83.5], [43, -85.5], [43.1, -88.2], [44.9, -93.3], [38.6, -90.5], [39.1, -84.4], [41.9, -88.2], [38.2, -85.7], [46.5, -90], [39, -94.7], [40.44, -80]],
    'rural-farmland': [[41.9, -93.5], [40.5, -89], [40.8, -98.5], [38.5, -98.5], [44.4, -98.5], [47.2, -99], [36.3, -97.8], [40.7, -95.5], [43.5, -96]],
    'southern-gulf': [[29.8, -95.4], [30.3, -97.8], [32.8, -97], [30.4, -91.1], [30.4, -88.5], [32.3, -90.2], [33.5, -86.8], [33.8, -84.4], [32.1, -81.1], [32.8, -80], [35.2, -80.8], [35.8, -78.7], [36.1, -86.7], [35.1, -90], [34.7, -92.3], [30.3, -81.6], [28.5, -81.4], [27.9, -82.5], [26, -80.3], [27.8, -97.4], [35.5, -97.5], [29.4, -98.5], [30.45, -84.3], [37.5, -77.4]],
    'jh-valley': [[43.6, -110.7], [45.7, -111], [46.9, -114], [42.8, -106.3], [44.5, -107], [39.5, -106.2], [38.5, -107.5], [44, -114.5], [47.6, -111], [40.6, -109.5]],
    'desert-southwest': [[33.4, -111.9], [32.2, -110.9], [35.1, -106.6], [31.8, -106.4], [35.2, -111.6], [37.1, -113.6], [33, -114.5], [34.9, -114.5], [33.8, -116.5], [32, -102.3], [37.5, -110], [39.5, -117], [35.2, -101.8]],
    'pacific-northwest': [[47.5, -122.2], [45.5, -122.7], [44, -123.1], [42.3, -122.9], [48.7, -122.4], [47.6, -117.4], [46.2, -119.2], [40.8, -124.1], [58.3, -134.4], [61.2, -149.9]],
    'la-flats': [[34.05, -118.25], [34.42, -119.7], [35.3, -120.6], [36.75, -119.8], [35.4, -119], [34, -117.4], [38.58, -121.5], [37.34, -121.9], [36.6, -121.8]],
    'sf-rows': [[37.77, -122.42], [38.3, -122.5]], 'sd-beach': [[33.2, -117.35], [33.6, -117.9]], 'lv-valley': [[36.17, -115.15]],
    'hnl-neighborhoods': [[21.4, -157.9], [20.8, -156.4], [22, -159.5], [19.7, -155.5]],
    'rj-roadside': [[36.39, 139.06], [36.56, 139.88], [34.97, 138.38], [34.66, 133.92], [34.39, 132.46], [32.8, 130.7], [33.84, 132.77], [34.07, 134.55], [35.4, 136.8], [33.25, 130.3]],
    'rj-satoyama': [[36.3, 140.2], [35.3, 140.2], [34.3, 136], [35, 134.2], [34.9, 132.6], [33.2, 131.2], [32.2, 131], [33.6, 133.3], [35.2, 135.5], [35.6, 138.4], [37.4, 140.4]],
    'rj-snow': [[43, 141.35], [43.77, 142.36], [42.9, 143.2], [41.8, 140.7], [44, 144], [40.8, 140.7], [39.7, 140.1], [38.25, 140.3], [37.9, 139], [36.7, 137.2], [36.65, 138.2]],
    'rj-port': [[38.9, 141.6], [39.6, 141.95], [33.9, 135.9], [34.7, 138.9], [32.7, 129.9]],
    'oki-town': [[26.3, 127.8]], 'oki-village': [[26.6, 128.1], [24.4, 124.2], [24.8, 125.3], [28.4, 129.5]],
  };
  const REACH = 350;
  const km = (a, b, c, d) => { const r = Math.PI / 180, x = Math.sin(((c - a) * r) / 2), y = Math.sin(((d - b) * r) / 2); return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y)); };
  // what is most alike where we have nothing: by how warm it is, and Japan's for the far east
  const alike = (lat, lon) => {
    const a = Math.abs(lat);
    if (lon > 100 && lon < 155 && lat > 20) return ['tky-residential', 'rj-roadside', 'tky-ekimae'];
    if (a < 24) return ['hnl-neighborhoods', 'oki-town', 'hnl-waikiki'];
    if (a < 37) return ['desert-southwest', 'la-flats', 'southern-gulf'];
    return ['northeast-colonial', 'nyc-brownstone', 'pacific-northwest'];
  };
  W.at = function (lat, lon) {
    lon = ((((lon + 180) % 360) + 360) % 360) - 180;
    let best = null, near = Infinity;
    for (const [a, b, r, pack] of NEAR) { const d = km(lat, lon, a, b) / r, s = r * (0.3 + d); if (d < 1 && s < near && D.get(BIOMES, pack)) { near = s; best = pack; } }
    if (best) return { pack: best, sure: true, others: [] };
    let d0 = Infinity;
    for (const pack in WIDE) if (D.get(BIOMES, pack)) for (const [a, b] of WIDE[pack]) { const d = km(lat, lon, a, b); if (d < d0) { d0 = d; best = pack; } }
    if (d0 <= REACH) return { pack: best, sure: true, others: [] };
    const l = alike(lat, lon).filter((p) => D.get(BIOMES, p));
    return { pack: l[0], sure: false, others: l.slice(1) };
  };

  W.set = function (pack) {
    const m = D.world.meta, patch = {}, left = MB.buildings.leftHandPack(D.get(BIOMES, pack)) ? 'left' : 'right';
    if (m.baseBiome !== pack) patch.baseBiome = pack;
    if (MB.roads.driveSide() !== left) patch.driveSide = left;
    if (Object.keys(patch).length) D.transact('Region for the whole map', () => D.update('meta', null, patch));
  };

  // ---- choosing ---------------------------------------------------------------------------------
  // the picture that stands for each region
  const FACE = { 'United States|Nationwide': 'rural-farmland', 'United States|New England': 'coastal-new-england', 'United States|Mid-Atlantic': 'nyc-brownstone', 'United States|Midwest': 'suburban-midwest', 'United States|South': 'nola-quarter', 'United States|Mountain West': 'jh-valley', 'United States|Southwest': 'desert-southwest', 'United States|West Coast': 'sf-rows', 'United States|Hawaii': 'hnl-waikiki', 'Japan|Nationwide': 'rj-satoyama', 'Japan|Kanto': 'tky-residential', 'Japan|Okinawa': 'oki-village' };
  const key = (g) => g.country + '|' + g.region;
  const NAMES = { 'United States|Nationwide': 'Anywhere in the US', 'Japan|Nationwide': 'Small-town Japan', '|': 'Your own' };
  W.regionName = (g) => NAMES[key(g)] || (g.country ? RM().parts.areaName(g) : 'Your own');
  const groupOf = (pack) => RM().parts.groups().find((g) => g.packs.some((p) => p.biome.id === pack));
  W.nameOf = (pack) => { const b = D.get(BIOMES, pack); return b ? RM().parts.nameOf(b) : ''; };
  W.picture = (pack, cls) => RM().parts.picture(D.get(BIOMES, pack), cls);
  W.chooser = function (s, redraw) {
    const { picture, nameOf, noteOf, groups } = RM().parts, all = groups();
    if (s.pack && !s.group) s.group = key(groupOf(s.pack));
    const g = all.find((q) => key(q) === s.group);
    if (!g) return [h('h1', null, 'Where is this?'), h('p', { class: 'where-say' }, 'It decides what gets built and what grows there. You can change it later.'),
      ...[...new Set(all.map((q) => q.country))].map((c) => h('div', { class: 'where-land' }, h('h2', null, c || 'Your own'),
        h('div', { class: 'where-regions' }, all.filter((q) => q.country === c).map((q) => h('button', { class: 'where-region', dataset: { region: key(q) }, onclick: () => { s.group = key(q); s.pack = q.packs[0].biome.id; redraw(); } },
          picture(D.get(BIOMES, FACE[key(q)]) || q.packs[0].biome, 'region-pic'), h('b', null, W.regionName(q)), h('span', null, RM().REGIONS[key(q)] || ''))))))];
    if (!g.packs.some((p) => p.biome.id === s.pack)) s.pack = g.packs[0].biome.id;
    const b = D.get(BIOMES, s.pack);
    return [h('h1', null, W.regionName(g)), h('p', { class: 'where-say' }, 'Now pick the kind of neighborhood.'),
      h('div', { class: 'region-cards where-packs' }, g.packs.map(({ biome: c }) => h('button', { class: 'region-card' + (c.id === b.id ? ' on' : ''), dataset: { pack: c.id }, onclick: () => { s.pack = c.id; redraw(); } }, picture(c, 'region-pic'), h('b', null, nameOf(c))))),
      h('div', { class: 'region-about where-about' }, picture(b, 'region-big'), h('div', null, h('h3', null, nameOf(b)), h('p', null, noteOf(b))))];
  };
  W.ask = function ({ pack, done }) {
    const s = { pack }, inner = h('div', { class: 'start-inner' }), el = h('div', { class: 'start-screen where-ask' }, inner), root = document.getElementById('modal-root');
    const close = () => { el.remove(); window.removeEventListener('keydown', onKey, true); };
    const onKey = (e) => { if (root.lastElementChild !== el) return; if (e.key === 'Escape') { close(); e.stopImmediatePropagation(); } else if (e.key !== 'Tab') e.stopPropagation(); };
    const draw = () => inner.replaceChildren(...W.chooser(s, draw), h('div', { class: 'start-foot' },
      h('button', { class: 'btn', onclick: () => { if (s.group) { s.group = s.pack = null; draw(); } else close(); } }, s.group ? '‹ All regions' : 'Cancel'), s.group ? h('button', { class: 'btn primary where-go', onclick: () => { close(); done(s.pack); } }, 'Use this') : null));
    draw(); root.append(el); window.addEventListener('keydown', onKey, true);
  };
})();
