/* What each kind of the Build menu is divided into, with an icon each: homes into houses, rowhouses, apartments, towers and
 * mansions; shops by what they sell; offices by size; industry by what goes on there. A type is filed by its name and height.
 *
 *   MB.buildGroups.of(kind)          [{ id, name, icon }] in order
 *   MB.buildGroups.sub(kind, type)   the id of the one a building type belongs to
 */
(function () {
  const MB = window.MB, G = (MB.buildGroups = {});
  const top = (t) => (t.floors || [1, 1])[1];
  // [id, name, icon, test(name, type)]: the first that fits; the last of each kind takes the rest
  const GROUPS = {
    residential: [
      ['mansion', 'Mansions', '<path d="M2 21V11l5-4 5-4 5 4 5 4v10zM8 21v-8M12 21v-8M16 21v-8M2 11h20"/>', (n, t) => /mansion(?! (?:over|stepped|slab|block|with|house|divided))|estate|villa(?!ge)|official residence|headman|landowner|embassy|plantation manager|owner's house|merchant's villa/i.test(n) && (top(t) <= 4 || /back bay mansion/i.test(n)) && !/one-room|city mansion|tiled|main-road|port-town|resort mansion|three-storey mansion|arterial/i.test(n)],
      ['tower', 'High-rises', '<path d="M7 21V3h10v18zM4 21h16M10 7h1M13 7h1M10 11h1M13 11h1M10 15h1M13 15h1"/>', (n, t) => top(t) >= 9],
      ['rows', 'Rowhouses', '<path d="M2 21V10l3.3-3 3.4 3 3.3-3 3.3 3 3.4-3L22 10v11zM8.7 10v11M15.3 10v11M5 21v-4M12 21v-4M18.6 21v-4"/>', (n) => /row(?!er)\b|rows\b|town ?house|townhome|terrace|nagaya|machiya|shotgun|semi-detached|duplex|double(?!-gallery house)|\bpair\b|two-family|brownstone|tenements|creole townhouse/i.test(n) && !/apartment|walk-up|tenement walk/i.test(n)],
      ['flats', 'Apartments', '<path d="M4 21V5h16v16zM2 21h20M7.5 9h2M14.5 9h2M7.5 13h2M14.5 13h2M10 21v-4h4v4"/>', (n, t) => /apartment|flats\b|-flat\b|walk-up|tenement|condo|apato|danchi|housing|mansion|decker|co-op|loft|dingbat|rental|lodge|six-flat|six"|lodging|dormitory|rooming|courtyard building|hotel|serviced|three-family|plex\b|bungalow court|green court|housing block/i.test(n) || top(t) >= 5],
      ['house', 'Houses', '<path d="M4 21V11l8-7 8 7v10zM10 21v-6h4v6"/>', () => true],
    ],
    commercial: [
      ['stay', 'Hotels', '<path d="M3 19V7M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-7v5M7 12.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/>', (n) => /hotel|motel|\binn\b|inns\b|b&b|ryokan|lodge(?! shop)|minshuku|pension|guest house/i.test(n) && !/under a hotel|sundries|ski rental/i.test(n)],
      ['fun', 'Fun & shows', '<path d="M4 6h16v5a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4zM14 6v2M14 11v2M14 16v2"/>', (n) => /casino|movie|theat|cinema|opera|pachinko|bowling|batting|karaoke box|bathhouse|museum(?! caf)|convention|wedding|arcade hall/i.test(n)],
      ['cars', 'Cars & fuel', '<path d="M4 21V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v16M2 21h13M6.5 7.5h4v4h-4zM13 12h2a2 2 0 0 1 2 2v3a1.5 1.5 0 0 0 3 0V9l-3-3"/>', (n) => /gas station|petrol|gas and feed|tire|auto (?:service|shop)|dealer|parking garage(?!s)|car wash|roadside station|truck stop/i.test(n) && !/under a parking/i.test(n)],
      ['food', 'Food & drink', '<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 3c-2 1-3 4-3 7h3zM17 10v11"/>', (n) => /restaurant|caf|diner|\bbars?\b|pubs?\b|tavern|saloon|eater|coffee|espresso|bakery|donut|ice cream|custard|snowball|taco|taquer|barbecue|seafood sh|ramen|soba|noodle|izakaya|plate-lunch|burger|fast-food|brewpub|cantina|grill|meal shop|kissaten|refreshment|yokocho|food hall|brewer/i.test(n) && !/shops and eateries|gaslamp/i.test(n)],
      ['big', 'Big stores', '<path d="M2 21V9h20v12M2 9l2-4h16l2 4M7 21v-6h10v6M12 15v6"/>', (n) => /department|mall\b|big-box|supermarket|home cent|shopping cent|shopping tower|shopping building|shopping podium|electronics|terminal|discount|drug store|wholesale|market hall|\bstrip\b|plaza/i.test(n) && !/office megablock/i.test(n)],
      ['service', 'Banks & services', '<path d="M3 9l9-5 9 5zM5 9v9M9.7 9v9M14.3 9v9M19 9v9M3 21h18M4 18h16"/>', (n) => /bank|clinic|laundry|pharmacy|real estate|credit-union|pawn|post office/i.test(n)],
      ['shops', 'Shops', '<path d="M4 10v11h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM9 21v-6h6v6"/>', () => true],
    ],
    office: [
      ['bank', 'Banks', '<path d="M3 9l9-5 9 5zM5 9v9M9.7 9v9M14.3 9v9M19 9v9M3 21h18M4 18h16"/>', (n) => /bank(?:ing)?\b|credit-union/i.test(n)],
      ['medical', 'Medical', '<path d="M4 21V5h16v16zM12 8v7M8.5 11.5h7"/>', (n) => /medical|clinic|doctor|dental|hospital|professional building|veterinar/i.test(n)],
      ['public', 'Public buildings', '<path d="M3 11l9-5 9 5zM5 11v7M9.7 11v7M14.3 11v7M19 11v7M3 21h18M4 18h16M12 6V2.5h3.5V4H12"/>', (n) => /(?:town|city|civic|community|society|spa-town civic|funeral) hall|\bward\b|civic|government|federal (?:building|annex)|county office|village office|town branch|departmental|agency (?:building|office)|shrine|temple|school$|museum|police|post office|port authority|research station|coast guard|university|tourist office|chamber of commerce|\btown office|community centre|telephone exchange|hall block|municipal/i.test(n)],
      ['tower', 'High-rises', '<path d="M7 21V3h10v18zM4 21h16M10 7h1M13 7h1M10 11h1M13 11h1M10 15h1M13 15h1"/>', (n, t) => top(t) >= 12],
      ['block', 'Office blocks', '<path d="M4 21V6h16v15zM2 21h20M4 11h16M4 16h16M9.3 6v15M14.7 6v15"/>', (n, t) => top(t) >= 4],
      ['small', 'Small offices', '<path d="M5 21V8l7-4 7 4v13zM3 21h18M9 12h1M14 12h1M10.5 21v-5h3v5"/>', () => true],
    ],
    industrial: [
      ['boats', 'Boats & docks', '<path d="M12 21V7M12 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 10h8M4 13c0 5 4 8 8 8s8-3 8-8l-2.5 2M4 13l2.5 2"/>', (n) => /boat|marine|fish|seafood|(?<!loading-)dock\b|\bpier|wharf|harbo|\bport\b|shipyard|navy-yard|\bnet (?:loft|store|shed)|ferry|^cannery|tuna|oyster|lobster|shrimp|ice house|^ice plant/i.test(n)],
      ['power', 'Power & water', '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>', (n) => /substation|power|heating (?:plant|and)|data cent|pumping|water tank|incinerator|telephone exchange/i.test(n)],
      ['cars', 'Garages & transport', '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16M6 16v2.5M18 16v2.5M7 14h1.5M15.5 14H17"/>', (n) => /garage|\bauto\b|auto-|used-car|car (?:park|repair|shops)|parking|\bbus\b|truck|rail(?:way|) (?:car|maint|goods)|private railway|carriage|street-?car|cable-car|snowcat|plough|road (?:shop|maintenance)|delivery|mail sorting|depot(?! sheds)|depot sheds/i.test(n) && !/self-storage|fuel depot/i.test(n)],
      ['store', 'Warehouses', '<path d="M2 21V9l10-5 10 5v12M6 21v-8h12v8M6 16.5h12"/>', (n) => /warehouse|storage|distribution|logistics|cold store|freight|wholesale|market shed|loading|(?:steel|metal)(?: pole)? building$/i.test(n) && !/fuel/i.test(n)],
      ['farm', 'Farm', '<path d="M3 21V11l5-5 5 5v10zM6 21v-6h4v6M16 21V8a2.5 2.5 0 0 1 5 0v13zM16 11h5"/>', (n) => /farm|barn|grain|silo|dairy(?! and)|\bhay|feed|ranch|rice|persimmon|orchard|nursery|pumpkin|country store|cane collection|timber yard/i.test(n) && !/dairy plant/i.test(n)],
      ['yard', 'Yards & building', '<path d="M2 21h20M5 21V8M5 9h13l-3-4H5M18 9v5M16 14h4v3h-4zM8 21v-3h5v3"/>', (n) => /\byard\b|recycl|scrap|concrete|lumber|builder|contractor|construction|masonry|stone|equipment|\boil\b|\bgas\b|fuel/i.test(n) && !/brewery/i.test(n)],
      ['craft', 'Workshops', '<path d="M14.5 6a4 4 0 0 0-5 5L3.5 17a2 2 0 0 0 3 3l6-6a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/>', (n, t) => /workshop|repair|machine shop|machi-koba|studio|print|bakery|laundry|\bshop\b|sign and|kiln|brewery in|leather/i.test(n) && top(t) <= 4],
      ['plant', 'Factories', '<path d="M3 21V11l6 4v-4l6 4V4h5v17zM7 18h2M12 18h2"/>', () => true],
    ],
  };
  // the order they are shown in, which is not the order they are tested in
  const ORDER = {
    residential: ['house', 'rows', 'flats', 'tower', 'mansion'],
    commercial: ['shops', 'food', 'big', 'stay', 'service', 'cars', 'fun'],
    office: ['small', 'block', 'tower', 'bank', 'medical', 'public'],
    industrial: ['craft', 'plant', 'store', 'cars', 'yard', 'farm', 'boats', 'power'],
  };
  const find = (k, t) => GROUPS[k].find((g) => g[3](t.name.replace(/ \([^)]*\)$/, ''), t));
  G.of = (kind) => (ORDER[kind] || []).map((id) => { const g = GROUPS[kind].find((x) => x[0] === id); return { id, name: g[1], icon: g[2] }; });
  G.sub = (kind, t) => (GROUPS[kind] ? find(kind, t)[0] : null);
})();
