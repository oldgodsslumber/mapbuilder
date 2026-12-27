// Reads a pasted list of ideas (a notes app's, however it was typed) into queue items: a line each, its
// kind guessed from its words or its heading, and what Map Builder has already named beside it.
// Shared by the page (catalog/app.js) and the queue tool (tools/queue.mjs).
export const KINDS = ['Shop', 'Food and drink', 'Services', 'Fun', 'Health', 'Civic', 'Office', 'Industrial', 'Lodging', 'Homes', 'Outdoors', 'Room', 'Furniture', 'Region pack', 'Other'];
const W = [ // (first match wins)
  ['Region pack', 'region pack|regional pack|region'],
  ['Furniture', 'furniture|chairs?|sofas?|shelf|shelves|lamps?|prop|props'],
  ['Fun', 'arcade|bowling|cinema|movie\\w*|theat(?:er|re)|casino|club|nightclub|karaoke|pool hall|billiards|laser tag|escape room|trampoline|roller|ice rink|skating|gym|fitness|climbing|yoga|dance|martial arts|karate|boxing|music venue|comedy|axe throwing|paintball|go.?karts?|batting cages?|bingo|strip club|swimming|swim|aquarium|planetarium|haunted\\w*|dojo|recording studio'],
  ['Civic', 'police|sheriff|fire (?:station|house|department)|firehouse|library|town hall|city hall|court ?house|post office|jail|prison|museum|church|chapel|synagogue|temple|mosque|cathedral|cemetery|school|college|university|kindergarten|preschool|day ?care|dmv|rmv|embassy|community cent(?:er|re)|senior cent(?:er|re)|homeless shelter|food bank|visitor cent(?:er|re)|train station|bus station|bus depot|airport|ferry terminal|coast guard|military|armory|lighthouse|observatory'],
  ['Health', 'hospital|clinic|urgent care|dentist|dental|doctor|orthodontist|optometrist|eye doctor|physical therapy|chiropract\\w*|dialysis|nursing home|assisted living|hospice|blood|rehab|medical|vet|veterinar\\w*|animal hospital|therapist|dermatolog\\w*|morgue|pediatric\\w*|dispensary'],
  ['Industrial', 'factory|factories|plant|warehouse|mill|foundry|refinery|works|industrial|machine shop|weld\\w*|fabricat\\w*|distribution|storage units?|self storage|junk ?yard|scrap\\w*|recycl\\w*|lumber ?yard|quarry|cement|concrete|boat ?yard|shipyard|garage|auto body|body shop|mechanic|tow\\w*|print shop|printing|brewery|distillery|cannery|slaughterhouse|meat ?pack\\w*|water treatment|sewage|power station|substation|data cent(?:er|re)|landfill|dump|trucking|freight|loading|chemical|textile|sawmill|bottling|cold storage|ice house|contractor|plumb\\w*|electrician|roofing|hvac'],
  ['Lodging', 'hotel|motel|inn|hostel|bed and breakfast|b&b|resort|campground|lodge|rv park'],
  ['Outdoors', 'park|playground|zoo|beach|marina|farm|orchard|garden cent(?:er|re)|nursery|golf|drive-in|stadium|race ?track|fairground\\w*|amusement park|water park|mini golf|skate ?park|dog park|vineyard|winery|stables?|pier'],
  ['Food and drink', 'restaurant|cafe|coffee|diner|bar|pub|tavern|bakery|pizza|pizzeria|grill|bbq|barbecue|taco\\w*|taqueria|sushi|ramen|noodle\\w*|deli|sandwich\\w*|subs?|burgers?|wings|steak ?house|bistro|brasserie|ice cream|gelato|frozen yogurt|donuts?|doughnuts?|bagels?|juice|smoothie\\w*|tea|boba|buffet|food court|food truck|speakeasy|brew ?pub|wine bar|creperie|dim sum|hot pot|pho|kebab|gyros?|falafel|hot dogs?|oyster bar|seafood|clam shack|creamery'],
  ['Office', 'offices?|law(?:yer)?s?|attorney|accountant|insurance|real estate|agency|co-?working|newspaper|tv station|radio station|studio|architect|call cent(?:er|re)|startup|broker\\w*'],
  ['Services', 'salon|barber|nails?|spa|massage|tattoo|laundromat|laundry|dry clean\\w*|tailor|bank|credit union|check cashing|pawn|shoe repair|locksmith|funeral|crematorium|car wash|gas station|rental|repair|photograph\\w*|copy|shipping|kennel|groom\\w*|pet hotel|travel|bail bonds?|psychic|fortune\\w*|tanning|wedding|catering|storage'],
  ['Room', 'room|basement|attic|lobby|hallway'],
  ['Homes', 'apartments?|house|houses|condos?|mansion|trailer|dorm\\w*|townhouses?|duplex|loft|penthouse'],
  ['Shop', '\\w*shop|\\w*store|\\w*market|grocer\\w*|supermarket|boutique|outlet|mall|dealer\\w*|dealership|florist|books?|jewel\\w*|toys?|hardware|liquor|convenience|pharmacy|drug ?store|sporting goods|music|instruments?|vinyl|records?|comics?|games?|electronics|phones?|mattress\\w*|appliances?|thrift|vintage|antiques?|clothing|shoes?|hats?|bikes?|bicycles?|pets?|guns?|vape|smoke|candy|cheese|butcher|fish|wine|art|craft\\w*|fabric|yarn|party|costumes?|bridal|formalwear|tuxedo|garden|eyewear|optical|perfume|cosmetics|candles?|kitchenware|rugs?|lighting|paint|flooring|tiles?|auto parts|tires?'],
].map(([k, s]) => [k, new RegExp('(?:^|[^a-z])(?:' + s + ')(?:$|[^a-z])', 'i')]);
export const kindOf = (text) => { for (const [k, re] of W) if (re.test(text)) return k; return null; };

const SAME = { store: 'shop', shoppe: 'shop', pub: 'bar', tavern: 'bar', theatre: 'theater', centre: 'center', bookstore: 'book shop', bookshop: 'book shop', drugstore: 'drug shop', firehouse: 'fire station', barbershop: 'barber shop', parlor: 'shop', parlour: 'shop', doughnut: 'donut', coffeehouse: 'coffee shop', café: 'cafe', motorcycle: 'motorbike', bicycle: 'bike', grocery: 'grocer', groceries: 'grocer', bbq: 'barbecue', cinema: 'movie theater' };
const DULL = new Set(['the', 'a', 'an', 'and', 'or', 'of', 'with', 'for', 'in', 'to', 'shop', 'place', 'small', 'large', 'big', 'local', 'type', 'style', 'old', 'new', 'building', 'studio', 'room', 'station', 'bar', 'house', 'center', 'repair', 'general', 'high', 'office', 'yard', 'works', 'hall', 'club']);
export const words = (s) => String(s).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/['’]s\b/g, '').replace(/[^a-zé0-9]+/g, ' ').trim().split(' ').filter(Boolean)
  .map((w) => SAME[w] || (w.length > 3 && /[^s]s$/.test(w) ? (/(ches|shes|xes|sses)$/.test(w) ? w.slice(0, -2) : /ies$/.test(w) ? w.slice(0, -3) + 'y' : w.slice(0, -1)) : w)).map((w) => SAME[w] || w).join(' ').split(' ').filter(Boolean);
// what there is already under this name: {id, label, sure, outside: only its outside is built} or null. have: [{id, label, also: [names]}]
export function match(title, have) {
  const a = words(title).filter((w) => !['the', 'a', 'an', 'and', 'or'].includes(w)); if (!a.length) return null;
  const key = [...a].sort().join(' '), real = a.filter((w) => !DULL.has(w)); let best = null;
  for (const h of have) for (const [i, name] of [h.label, ...(h.also || [])].entries()) {
    const b = words(name).filter((w) => !['the', 'a', 'an', 'and', 'or'].includes(w)); if (!b.length) continue;
    let s = 0;
    if ([...b].sort().join(' ') === key) s = 1;
    else { const rb = b.filter((w) => !DULL.has(w)); if (real.length && rb.length) { const both = real.filter((w) => rb.includes(w)).length; s = both ? 0.9 * (both / Math.max(real.length, rb.length)) : 0; } }
    s -= i ? 0.02 : 0; // (its own name before one of its signs)
    if (s > 0.6 && (!best || s > best.s)) best = { id: h.id, label: h.label, s, outside: !!h.outside };
  }
  return best && { id: best.id, label: best.label, sure: best.s > 0.95, outside: best.outside };
}
// the text -> [{title, notes, kind, done, group, match, twice}]
export function parse(text, have = [], queued = []) {
  const raw = String(text).replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/\u00a0/g, ' ')), out = [], seen = new Map(queued.map((q) => [words(q).join(' '), true]));
  const BUL = /^\s*(?:[-*•◦▪–—·+‣○●□☐☑✓✔]|\d+[.)]|\[[ xX]?\])\s+/, lines = [];
  for (const [i, l] of raw.entries()) if (l.trim()) lines.push({ i, l, bullet: BUL.test(l), indent: l.match(/^\s*/)[0].replace(/\t/g, '  ').length });
  let group = '', groupKind = null, last = null;
  const put = (t, done, notes, g, gk) => {
    let title = t.replace(/^[\s"'“”]+|[\s"'“”.,;:]+$/g, ''); if (!title) return null;
    title = title.charAt(0).toUpperCase() + title.slice(1);
    const key = words(title).join(' '), it = { title, notes: notes || '', group: g, kind: kindOf(title) || gk || (g && kindOf(g)) || 'Other', done: !!done, match: match(title, have), twice: seen.has(key) };
    seen.set(key, true); out.push(it); return it;
  };
  lines.forEach((x, n) => {
    let s = x.l.trim(), done = false; const next = lines[n + 1];
    const hash = /^#+\s*/.test(s); s = s.replace(/^#+\s*/, '');
    if (/^(?:[-*]\s*)?\[[xX]\]|^[☑✓✔]/.test(s)) done = true;
    s = s.replace(/^(?:[-*]\s*)?\[[ xX]?\]\s*/, ''); while (BUL.test(s + ' ') && s !== s.replace(BUL, '')) s = s.replace(BUL, '');
    s = s.replace(/\*\*|__/g, '').trim(); if (!s || /^[-=_*]{3,}$/.test(s)) return;
    // a heading: "## Food", "Food:", or a plain line with bullets (or indented lines) under it
    const head = s.match(/^([^:]{2,40}):\s*$/), under = next && next.i === x.i + 1 && next.indent >= x.indent && !(last && x.indent > last.indent) && ((next.bullet && !x.bullet) || (next.bullet === x.bullet && next.indent > x.indent && !x.bullet));
    if (hash || head || (under && !/[,;]/.test(s) && s.length < 41)) { group = (head ? head[1] : s).trim(); groupKind = KINDS.find((k) => words(k)[0] === words(group)[0]) || kindOf(group); last = null; return; }
    // "Auto: tires, body shop, muffler" -> three
    const list = s.match(/^([^:]{2,40}):\s+(.+)$/), parts = list && list[2].split(/\s*[,;]\s*/).filter(Boolean);
    if (parts && parts.length > 1 && parts.every((p) => p.length < 42)) { for (const p of parts) put(p.replace(/^(?:and|or) /, ''), done, '', list[1].trim(), KINDS.find((k) => words(k)[0] === words(list[1])[0]) || kindOf(list[1])); last = null; return; }
    const commas = s.replace(/\([^)]*\)/g, (m) => m.replace(/,/g, '\u0001')).split(/\s*[,;]\s*/).map((p) => p.replace(/\u0001/g, ',')).filter(Boolean);
    if (commas.length > 2 && commas.every((p) => p.split(' ').length < 5)) { for (const p of commas) put(p.replace(/^(?:and|or) /, ''), done, '', group, groupKind); last = null; return; }
    // an indented line under a bullet is a note on it
    if (last && x.indent > last.indent) { last.it.notes += (last.it.notes ? '\n' : '') + s; return; }
    // "Tattoo parlor - with a waiting room", "Hotel (three sizes)"
    const m = s.match(/^(.{2,60}?)\s+[-–—]\s+(.+)$/) || s.match(/^(.{2,60}?):\s+(.+)$/) || s.match(/^(.{2,60}?)\s*\((.+)\)$/);
    const it = m ? put(m[1], done, m[2], group, groupKind) : s.length > 90 ? put(s.slice(0, 60).replace(/\s\S*$/, '') + '…', done, s, group, groupKind) : put(s, done, '', group, groupKind);
    last = it && { it, indent: x.indent };
  });
  return out;
}
