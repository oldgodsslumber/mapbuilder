/* The Region button's menu. A region (New England, the South, Kanto...) holds the neighborhoods painted with, each a regional
 * pack: choose the country, the region, then a neighborhood by its picture. The one chosen is told about below, with the two
 * ways to use it: paint an area, or the whole map. Pictures: assets/regions/<pack id>.jpg.
 *
 *   MB.regionMenu.chips()     the bar's button for the neighborhood in hand, and the steps shown until Got it
 *   MB.regionMenu.NOTES       pack id -> its paragraph; REGIONS  'country|region' -> its line
 */
(function () {
  const MB = window.MB, D = MB.doc, T = MB.tools, V = MB.view, U = MB.util, h = U.h, M = (MB.regionMenu = {});
  const BIOMES = 'styleLibrary.biomes', packs = () => D.list(BIOMES), groups = () => MB.defaults.packGroups(packs());
  const VER = ((document.currentScript && document.currentScript.src.match(/v=(\d+)/)) || [])[1] || '0';
  T.defOpts({ regionSteps: true });

  const US = 'United States|', JP = 'Japan|';
  M.REGIONS = {
    [US + 'Nationwide']: 'Plain American places that could be in any state.',
    [US + 'New England']: 'Clapboard villages, shingled coast towns and brick Boston.',
    [US + 'Mid-Atlantic']: 'Rowhouse cities: New York, Washington and the old mill towns between them.',
    [US + 'Midwest']: 'Lawns and ranch houses in the suburbs, brick flats and towers in Chicago.',
    [US + 'South']: 'Porches, live oaks and iron galleries, from the Gulf suburbs to New Orleans.',
    [US + 'Mountain West']: 'Log and timber under the Tetons: a ski valley town, its ranches and its slopes.',
    [US + 'Southwest']: 'Stucco, tile roofs and palms in the desert, and the lights of Las Vegas.',
    [US + 'West Coast']: 'From evergreen Northwest streets to San Francisco hills and southern beaches.',
    [US + 'Hawaii']: 'Honolulu: beachfront towers, and quiet streets of houses under palms.',
    [JP + 'Nationwide']: 'Small-town and country Japan: farms, castle towns, snow, ports and hot springs.',
    [JP + 'Kanto']: 'Tokyo, from narrow house lanes to station fronts, office towers and the bay.',
    [JP + 'Okinawa']: 'Concrete towns, red-tile villages and beaches in the far south.',
  };
  M.NOTES = {
    'dense-downtown': 'A city center with no city in particular: glass, concrete and brick, built tall and close to the street. Use it when you want a downtown that could be anywhere.',
    'rural-farmland': 'Farmhouses with wide porches set far apart, manufactured homes, and a short brick Main Street with a café, a country store and a farm-implement dealer. Good for farm country and the crossroads towns in it.',
    'coastal-new-england': 'Cape Cod houses and shingled cottages, sea captains\' homes and picket fences, with a Main Street of small shops, an inn and a seafood shack. Good for harbor villages and beach towns.',
    'northeast-colonial': 'Plain clapboard Colonials, Federal rowhouses and merchants\' mansions around an old tavern and a general store. Good for historic villages and town greens.',
    'bos-brick-rows': 'Red brick rowhouses standing shoulder to shoulder, with bay windows, stone steps and little iron-fenced gardens. Shops fill the ground floors on the main streets. Good for old, walkable city neighborhoods.',
    'bos-three-deckers': 'Wooden houses of three stacked flats with porches one above another, mixed with cottages and corner stores, and a square with a diner and a theater. Good for a dense working neighborhood just outside downtown.',
    'bos-downtown': 'Brick walk-ups over pastry shops, granite business blocks, wharf warehouses turned into homes and a few towers, on tight old streets. Good for a historic city center by the water.',
    'classic-northeast-urban': 'Three-deckers, workers\' cottages, brick apartment blocks and mill housing around a brick Main Street with a railroad hotel. Good for an old factory city.',
    'nyc-brownstone': 'Brownstone and limestone rowhouses with tall steps and iron railings, tenement walk-ups and grand prewar apartment houses, with stores along the avenues. Good for leafy old city blocks.',
    'nyc-outer-boroughs': 'Frame houses, brick rows with a garage below, Tudor houses and six-story apartment buildings, with long rows of small shops and a diner on the avenue. Good for big-city neighborhoods away from the towers.',
    'nyc-manhattan-towers': 'Apartment towers, prewar buildings and cast-iron lofts packed wall to wall, with department stores and a grand hotel. The tallest and busiest of the American styles.',
    'dc-rowhouse': 'Bay-fronted brick rowhouses in many colors, porch fronts and small apartment houses behind iron fences, with a neighborhood movie theater and shops along the avenue. Good for calm, leafy city streets.',
    'dc-downtown': 'Square concrete, glass and limestone office blocks all built to about the same height, with a few old brick shops kept between them, hotels and a convention hall. Good for a tidy, low-rise business district.',
    'dc-federal': 'Limestone museums, government office blocks and embassies on broad streets lined with elms and cherry trees. Good for a capital, a civic center or a grand campus.',
    'suburban-midwest': 'Ranch houses, split-levels and new two-story homes on wide lawns, with strip plazas, an enclosed mall and drive-throughs on the main road. Good for everyday American suburbs.',
    'chi-flats': 'Brick and greystone two-flats, courtyard apartments and workers\' cottages, with corner taverns and shops along the streetcar streets. Good for a close-built brick city neighborhood.',
    'chi-bungalow': 'Row after row of low brick bungalows with neat front yards, plus two-flats and Tudor houses, with shops and a supermarket on the big streets. Good for old, settled suburbs inside the city.',
    'chi-loop': 'Terra-cotta and steel towers, a great department store and grand hotels, with lakefront high-rises and mansions nearby. Good for a big classic downtown.',
    'southern-gulf': 'Brick ranches, shotgun houses, raised cottages and columned homes under live oaks and magnolias, with strip plazas and seafood restaurants. Good for towns and suburbs across the Gulf states.',
    'nola-quarter': 'Creole cottages and stucco townhouses in warm colors, with iron galleries over the sidewalk, hidden courtyards, bars and music. Good for an old party district.',
    'nola-shotgun': 'Long, narrow wooden houses close together in bright colors, with front porches, corner bars and small stores under balconies. Good for a lively, lived-in Southern neighborhood.',
    'nola-garden': 'Columned mansions and double-gallery houses behind iron fences, deep in live oaks and magnolias, with small shops along the avenue. Good for old Southern wealth.',
    'jh-town': 'Log cabins and board-and-batten houses around a square of false-front stores, saloons and lodges. Good for a Western town that now lives on visitors.',
    'jh-valley': 'Homestead cabins, ranch houses and big modern log homes spread along the valley, with a trading post, a guest lodge and a feed store. Good for wide-open ranch country.',
    'jh-village': 'Chalets, ski-in townhomes and condo lodges in timber and stone, with slopeside hotels, ski rental and bars. Good for a ski resort.',
    'desert-southwest': 'Low stucco and adobe houses under tile roofs, courtyards, mesquite and palms, with strip plazas and taco shops on the main road. Good for desert cities and their suburbs.',
    'lv-strip': 'Giant casino hotels, motels with big signs, wedding chapels and pawn shops, with a few mid-century ranch houses behind. Good for bright lights and bad decisions.',
    'lv-valley': 'Stucco tract homes under tile roofs behind gravel yards and palms, with big-box stores, gas stations and a neighborhood casino. Good for new desert suburbs.',
    'pacific-northwest': 'Craftsman bungalows, low ramblers and new timber houses among firs and cedars, with espresso stands and brewpubs. Good for green, rainy towns and suburbs.',
    'la-flats': 'Spanish bungalows, stucco apartments over their parking and courtyard buildings under tall palms, with mini-malls, coffee shops and movie palaces on the boulevards. Good for a sunny city that goes on forever.',
    'la-downtown': 'Terra-cotta movie palaces, old department stores and grand hotels beside condo towers. Good for an old downtown coming back to life.',
    'sf-rows': 'Painted wooden rowhouses with bay windows climbing the hills, flats over garages, and corner cafés and stores. Good for steep, colorful streets.',
    'sf-downtown': 'Brick hotels, glass towers and live-work lofts, with Chinatown shops and banquet restaurants. Good for a mixed, busy city center.',
    'sd-beach': 'Beach cottages, stucco bungalow courts and skinny three-story houses, with surf shops, fish-taco stands and motor inns. Good for an easygoing beach town.',
    'sd-downtown': 'Victorian brick blocks full of bars and hotels, glass condo towers and new row homes near the bay. Good for a warm downtown with nightlife.',
    'hnl-waikiki': 'Beach hotels and condo towers with a balcony on every floor, open-air shopping arcades and plate-lunch counters among coconut palms. Good for a tropical resort strip.',
    'hnl-neighborhoods': 'Wooden plantation houses on posts, concrete-block homes and low walk-ups in green yards, with small shops under covered walks. Good for everyday island streets.',
    'tky-residential': 'Two- and three-story houses packed along narrow lanes, small apartment buildings with outside stairs, low block walls and overhead wires, with shops near the station. Good for quiet city neighborhoods.',
    'tky-shitamachi': 'Old wooden houses and rowhouses on tiny alleys, signboard shop fronts, a covered shopping street and lantern-lit pubs. Good for the old side of the city.',
    'tky-ekimae': 'Thin buildings stacked with bars, clinics and karaoke, a department store over the station, and alleys of tiny pubs behind. Good for crowded, bright streets at a station.',
    'tky-marunouchi': 'Clean stone and glass office blocks, tall hotels and luxury towers along wide streets of trees. Good for a wealthy business district.',
    'tky-bayside': 'Metal-sided workshops, warehouses and a market hall, with big housing blocks and waterfront towers. Good for docks, canals and industry.',
    'oki-town': 'Flat-roofed concrete houses with water tanks on top, patterned block walls and apartments over open stairs, with noodle shops and roadside diners. Good for sunny island towns.',
    'oki-naha': 'Covered shopping arcades, izakaya and tourist hotels, with narrow concrete houses climbing toward the old walled quarter. Good for an island city.',
    'oki-village': 'Red-tile wooden houses behind coral-stone walls and tall green hedges, with a co-op store and soba shops. Good for an old, slow island village.',
    'oki-coast': 'Low American-style concrete houses on lawns, neon bars and burger diners near a base gate, and big hotels along the coral beach. Good for base towns and beach resorts.',
    'rj-satoyama': 'Old farmhouse compounds under big tile roofs, hedges and persimmon trees among the fields, with a village store and a roadside station. Good for farming valleys.',
    'rj-oldtown': 'Dark wooden townhouses with shops below, black-walled storehouses, samurai houses and inns under cherry trees. Good for a historic Japanese town.',
    'rj-snow': 'Steep roofs that shed the snow, houses raised on concrete bases, thatched farmhouses and covered shopping walks, with ski lodges near the slopes. Good for mountain and northern towns.',
    'rj-port': 'Salt-gray wooden houses close by the water, boathouses, a fish market and small inns. Good for a fishing harbor under steep hills.',
    'rj-onsen': 'Tall wooden inns, public bathhouses and souvenir shops along a willow-lined lane, with big resort hotels above. Good for a hot-spring town.',
    'rj-roadside': 'New houses with carports, home centers, family restaurants and pachinko parlors, each behind its own parking lot. Good for the everyday edge of a Japanese town.',
  };

  const UK = [[/Neighbourhood/g, 'Neighborhood']], nameOf = (b) => UK.reduce((s, [a, c]) => s.replace(a, c), b.name);
  const picture = (b, cls) => (M.NOTES[b.id] ? h('img', { class: cls, src: `assets/regions/${b.id}.jpg?v=${VER}`, alt: '', draggable: false }) : h('span', { class: cls, style: { background: b.color || '#556' } }));
  const areaName = (g) => (g.region === 'Nationwide' ? 'Anywhere' : g.region === 'Kanto' ? 'Tokyo' : g.region);
  const inHand = () => D.get(BIOMES, T.opts.biomeKind), base = () => D.get(BIOMES, D.world.meta.baseBiome);
  M.parts = { picture, nameOf, noteOf: (b) => noteOf(b), areaName, groups };
  let look = null, words = '';
  const groupOf = (id) => groups().find((g) => g.packs.some((p) => p.biome.id === id));
  const noteOf = (b) => M.NOTES[b.id] || 'A neighborhood of your own, made in the Style Library.';
  M.find = function (q) {
    const S = q.toLowerCase().split(/\s+/).filter(Boolean), out = []; if (!S.length) return out;
    for (const g of groups()) for (const { biome: b, city } of g.packs) {
      const name = ` ${b.name} ${nameOf(b)} ${city || ''} ${g.region} ${g.country}`.toLowerCase(), all = name + ' ' + noteOf(b).toLowerCase();
      if (S.every((w) => all.includes(w))) out.push([S.every((w) => name.includes(' ' + w)) ? 0 : 1, out.length, b]);
    }
    return out.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((a) => a[2]);
  };

  // ---- the menu ---------------------------------------------------------------------------------
  const svg = (inner) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
  const BRUSH = '<path d="M3 21c4 0 3-5 7-6"/><path d="M10 15l8-10 2.5 2L12 16.500z"/><path d="M3 5h8M3 9h5" opacity=".5"/>', MAP = '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>';
  const way = (id, icon, name, text, fn, off) => h('button', { class: 'way', dataset: { way: id }, disabled: !!off, onclick: fn }, h('span', { html: svg(icon) }), h('span', null, h('b', null, name), h('span', null, text)));
  const search = h('input', { type: 'text', id: 'region-search', placeholder: 'Search, e.g. beach' }), body = h('div', { class: 'region-body' });
  search.addEventListener('input', () => { words = search.value; const f = M.find(words)[0]; if (f) look = f.id; fill(); menu.refill(); search.focus(); });
  search.addEventListener('keydown', (e) => { if (e.key === 'Escape') return; e.stopPropagation(); if (e.key === 'Enter' && M.find(words)[0]) M.paint(look); });
  const show = (id) => { look = id; fill(); menu.refill(); };
  function fill() {
    const all = groups(), found = words.trim() ? M.find(words) : null;
    if (!look || !groupOf(look)) look = (inHand() || base() || packs()[0]).id;
    const g = groupOf(look), b = D.get(BIOMES, look), lands = [...new Set(all.map((q) => q.country))], whole = base() && base().id === b.id;
    const first = (gs) => { words = search.value = ''; show(gs.packs[0].biome.id); };
    const cards = found || g.packs.map((p) => p.biome);
    body.replaceChildren(...[
      h('div', { class: 'region-top' }, lands.map((c) => h('button', { class: 'chip' + (!found && c === g.country ? ' on' : ''), dataset: { land: c }, onclick: () => first(all.find((q) => q.country === c)) }, c || 'Your own')), search),
      h('div', { class: 'region-areas' }, all.filter((q) => q.country === g.country).map((q) => h('button', { class: 'region-area' + (!found && q.region === g.region ? ' on' : ''), dataset: { area: q.region }, onclick: () => first(q) }, areaName(q)))),
      h('div', { class: 'region-line' }, found ? (found.length ? `${found.length} found in every region` : 'No neighborhood fits that.') : M.REGIONS[g.country + '|' + g.region] || 'Neighborhoods you have made.'),
      cards.length ? h('div', { class: 'region-cards' }, cards.map((c) => h('button', { class: 'region-card' + (c.id === b.id ? ' on' : ''), dataset: { pack: c.id }, onclick: () => show(c.id), ondblclick: () => M.paint(c.id) }, picture(c, 'region-pic'), h('b', null, nameOf(c))))) : null,
      cards.length ? h('div', { class: 'region-about' }, picture(b, 'region-big'), h('div', null, h('h3', null, nameOf(b)), h('p', null, noteOf(b)),
        h('div', { class: 'ways' },
          way('paint', BRUSH, 'Paint an area', 'Brush it over one part of the map. The rest stays as it is.', () => M.paint(b.id)),
          way('whole', MAP, whole ? 'Already the whole map' : 'Use for the whole map', whole ? 'It is used everywhere you haven\'t painted.' : 'Everywhere you haven\'t painted. Now: ' + (base() ? nameOf(base()) : 'none') + '.', () => M.whole(b.id), whole)),
        D.list('buildings').length ? h('div', { class: 'dim region-warn' }, 'Buildings already there change to match. Undo puts them back.') : null)) : null,
    ].filter(Boolean));
  }
  const menu = MB.pickMenu('region-menu', () => { fill(); return [h('div', { class: 'region-what' }, 'A region gives a place its look: the houses and shops that get built, their colors, the street trees and the fences. Pick a region, then a neighborhood in it.'), body]; });
  M.menu = menu;
  M.open = () => { words = search.value = ''; look = T.opts.regionPicked && inHand() ? inHand().id : MB.buildings.biomeAt(V.cam.x, V.cam.y); menu.open(); };
  M.paint = function (id) {
    Object.assign(T.opts, { biomeKind: id, biomeErase: false, regionPicked: true }); T.saveOpts(); menu.close();
    if (!T.current || T.current.id !== 'biome') T.set('biome');
  };
  M.whole = function (id) {
    D.transact('Region for the whole map', () => D.update('meta', null, { baseBiome: id })); menu.close();
    MB.ui.toast(nameOf(D.get(BIOMES, id)) + ' is now used everywhere you haven\'t painted.');
  };

  // ---- the bar ----------------------------------------------------------------------------------
  const step = (n, text) => h('span', { class: 'region-step' }, h('i', null, n), h('span', null, text));
  M.chips = function () {
    const b = inHand() || base() || packs()[0], ui = MB.ui;
    return [
      T.opts.regionSteps ? h('div', { class: 'region-steps' }, step(1, 'Drag over the land to paint it.'), step(2, 'Draw roads there and zone them. What gets built has this look.'), step(3, 'Hold Shift to rub out.'), h('button', { class: 'chip', onclick: () => { T.opts.regionSteps = false; T.saveOpts(); } }, 'Got it')) : null,
      ui.group(ui.chip([picture(b, 'region-chip'), nameOf(b) + ' ▴'], !T.opts.biomeErase, 'Choose another neighborhood', () => (menu.isOpen() ? menu.close() : M.open()), 'menu-chip')),
    ];
  };
  const tool = T.byId.biome;
  tool.menu = { isOpen: menu.isOpen, close: menu.close, open: () => M.open() };
  const off = tool.deactivate; tool.deactivate = function () { menu.close(); return off && off.apply(this, arguments); };
})();
