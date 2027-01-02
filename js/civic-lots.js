/* The buildings of the toolbar's Civic button, and the lots each one comes with: how wide and deep (metres, along the
 * street and back from it), which design goes up on it, and what there is room for. tests/civic-lots.mjs puts every one
 * of them on a map and fails when a lot does not hold what it says here; `node civic-lots.mjs --pics` (in tests/) draws
 * the overhead pictures again (assets/civic/<building>-<w>x<d>.webp).
 *
 *   gets: { stalls, visitors, yard, field, court, bus, bay, heli, garden }   what the lot holds (stalls: about how many cars)
 *   when: a regional pack's id must match it (the first building of an id that fits a place is its own)
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), C = (MB.civicLots = {});
  const JP = /^(tky|oki|rj)-/, OLD = /^(coastal-new-england|northeast-colonial)$/;
  const s = (name, w, d, gets, more) => Object.assign({ name, w, d, gets: gets || {} }, more);
  const P = 'civic-police-station', F = 'civic-fire-station', H = 'civic-hospital', NB = 'civic-navy-base';
  const small = { design: 'd-police-small' }, fsmall = { design: 'd-fire-small' }, hsmall = { design: 'd-hospital-small' };
  const fire = {
    id: 'fire', name: 'Fire station', type: F, design: 'd-fire-station', icon: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2.500-6.500C10 9 10.500 10 11 11c1-2 1.500-5 1-8z"/>',
    sizes: [s('Small, no parking', 28, 34, {}, fsmall), s('Small', 46, 50, { stalls: 16 }, fsmall), s('Large, tight lot', 60, 46, { stalls: 10, yard: 'Fenced training yard' }), s('Large', 64, 60, { stalls: 10, yard: 'Fenced training yard' })],
  };
  const hospital = {
    id: 'hospital', name: 'Hospital', type: H, design: 'd-hospital', icon: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
    sizes: [s('Small', 50, 50, { stalls: 16 }, hsmall), s('Small, more parking', 60, 60, { stalls: 39 }, hsmall), s('Large, tight lot', 94, 62, { stalls: 44, bay: 1, garden: 1 }), s('Large', 104, 78, { stalls: 44, bay: 1, heli: 1, garden: 1 }), s('Large, more parking', 114, 88, { stalls: 67, bay: 1, heli: 1, garden: 1 })],
  };
  // (the back of the lot goes at the edge of the water: js/navy-carve.js)
  const navy = {
    id: 'navy-base', name: 'Navy base', type: NB, design: 'd-navy-base', icon: '<circle cx="12" cy="4.500" r="2"/><path d="M12 6.500V21M8 10h8M4 14c0 4 4 7 8 7s8-3 8-7M4 14l-1.500 2.500M4 14l2.500 1.500M20 14l1.500 2.500M20 14l-2.500 1.500"/>',
    sizes: [s('Harbor base', 170, 130, { stalls: 58, court: 1, base: 1 }), s('Harbor base, wide lot', 190, 145, { stalls: 58, court: 1, base: 1 })],
  };
  // (one long level strip: the runway lies along the street, behind the buildings)
  const airport = {
    id: 'airport', name: 'Rural airport', type: 'civic-airport', design: 'd-rural-airport', icon: '<path d="M12 2.500c1 0 1.500 1.200 1.500 2.500v4.500l8 4.500v2l-8-2.500v4.500l2.500 2v1.500l-4-1-4 1V20l2.500-2v-4.500l-8 2.500v-2l8-4.500V5c0-1.300.5-2.500 1.500-2.500z"/>',
    sizes: [s('Country airfield', 560, 188, { stalls: 60, runway: 520 })],
  };
  const HALL = '<path d="M4 21V11h16v10zM9 11V6h6v5M12 6V2.500M12 21v-5M8 15v2M16 15v2"/>', SCHOOL = '<path d="M2 9l10-5 10 5-10 5zM6 11.500V17c3 2.500 9 2.500 12 0v-5.500M22 9v6"/>';
  C.LIST = [
    // ---- the United States
    {
      id: 'police', name: 'Police station', not: JP, type: P, design: 'd-police-station', icon: '<path d="M12 3l8 3v5c0 5-3.500 8-8 10-4.500-2-8-5-8-10V6zM12 8l1.200 2.500 2.800.4-2 2 .5 2.700-2.500-1.300-2.500 1.300.5-2.700-2-2 2.800-.4z"/>',
      sizes: [s('Small, no parking', 28, 34, {}, small), s('Small', 44, 48, { stalls: 15 }, small), s('Large, tight lot', 62, 48, { stalls: 14, yard: 1 }), s('Large', 80, 60, { stalls: 25, yard: 1, visitors: 1 }), s('Large, more parking', 90, 70, { stalls: 34, yard: 1, visitors: 1 })],
    },
    Object.assign({}, fire, { not: JP }),
    {
      id: 'school', name: 'School', not: JP, type: 'civic-school', design: 'd-high-school-small', icon: SCHOOL,
      sizes: [s('Tight lot', 70, 60, { bus: 1 }), s('With parking', 80, 70, { bus: 1, court: 1, stalls: 28 }), s('With a field', 90, 80, { bus: 1, field: 1, court: 1, stalls: 38 }), s('Campus', 120, 110, { bus: 1, field: 1, court: 1, stalls: 38 })],
    },
    {
      id: 'museum', name: 'Museum', not: JP, type: 'civic-museum', design: 'd-museum', icon: '<path d="M3 9l9-6 9 6zM5 9v9M10 9v9M14 9v9M19 9v9M3 21h18M4 18h16"/>',
      sizes: [s('No parking', 60, 50, {}), s('With parking', 80, 70, { stalls: 28 }), s('More parking', 90, 80, { stalls: 64 })],
    },
    Object.assign({}, hospital, { not: JP }),
    Object.assign({}, navy, { not: JP }),
    Object.assign({}, airport, { not: JP }),
    { id: 'town-hall', name: 'Town hall', not: JP, type: 'civic-town-hall', icon: HALL, sizes: [s('Small', 34, 36, {}, { design: 'd-town-hall-small' }), s('Medium', 46, 46, { stalls: 13 }, { design: 'd-town-hall-medium' }), s('Large', 60, 60, { stalls: 14 }, { design: 'd-town-hall-large' })] },
    { id: 'town-hall-tower', name: 'Old brick town hall', when: OLD, type: 'landmark', design: 'd-nec-town-hall', pic: 'town-hall-old', icon: HALL, sizes: [s('Tight lot', 34, 38, {}), s('With a lawn', 46, 46, {}), s('On a green', 60, 60, {})] },
    { id: 'church', name: 'Church', when: OLD, type: 'civic-church', design: 'd-nec-meeting-house', pic: 'church-old', icon: '<path d="M12 2v5M10 4h4M8 21V11l4-4 4 4v10M8 14H4v7h16v-7h-4M12 21v-4"/>', sizes: [s('Tight lot', 24, 38, {}), s('With a lawn', 36, 48, {}), s('On a green', 50, 60, {})] },
    { id: 'church', name: 'Church', not: JP, type: 'civic-church', icon: '<path d="M12 2v5M10 4h4M8 21V11l4-4 4 4v10M8 14H4v7h16v-7h-4M12 21v-4"/>', sizes: [s('Small', 26, 40, {}), s('Medium', 36, 48, {}), s('With a lawn', 50, 60, {})] },
    // ---- Japan
    { id: 'koban', name: 'Police box (koban)', when: JP, type: 'jp-koban', icon: '<path d="M5 21V10h14v11zM4 10l2-4h12l2 4M10 21v-6h4v6"/>', sizes: [s('Corner', 9, 12, {}), s('With a forecourt', 14, 16, {})] },
    { id: 'jp-school', name: 'School', when: JP, type: 'jp-school', icon: SCHOOL, sizes: [s('Small', 60, 50, {}), s('Medium', 72, 70, {}), s('Large grounds', 90, 90, {})] },
    { id: 'ward-office', name: 'Ward office', when: /^tky-/, type: 'tkr-ward-office', icon: HALL, sizes: [s('Tight lot', 24, 26, {}), s('With a forecourt', 34, 34, {})] },
    { id: 'jp-town-hall', name: 'Town hall', when: /^oki-/, type: 'okv-town-hall', pic: 'town-hall-oki', icon: HALL, sizes: [s('Small', 40, 42, {}), s('With grounds', 56, 56, {})] },
    { id: 'jp-town-hall', name: 'Town hall', when: /^rj-/, type: 'rjs-town-hall', pic: 'town-hall-rj', icon: HALL, sizes: [s('Small', 40, 44, {}), s('With grounds', 56, 56, {})] },
    { id: 'temple', name: 'Temple', when: JP, type: 'jp-temple', icon: '<path d="M2 10c5-1 8-3 10-6 2 3 5 5 10 6M5 10v11M19 10v11M9 21v-7h6v7M3 21h18"/>', sizes: [s('Small', 30, 38, {}), s('With a garden', 44, 52, {})] },
    { id: 'shrine', name: 'Shrine', when: JP, type: 'jp-shrine-small', icon: '<path d="M2 5c6 1.500 14 1.500 20 0M4 10h16M7 6v15M17 6v15"/>', sizes: [s('Small', 20, 30, {}), s('In its grove', 30, 44, {})] },
    Object.assign({}, fire, { when: JP }),
    Object.assign({}, hospital, { when: JP }),
    Object.assign({}, navy, { when: JP }),
  ];
  // the buildings for a place in regional pack `pack`: one of each id, its own before the plain one
  C.forPack = function (pack) {
    const out = [];
    for (const k of C.LIST) if ((!k.when || k.when.test(pack)) && (!k.not || !k.not.test(pack)) && !out.some((o) => o.id === k.id)) out.push(k);
    return out;
  };
  C.designOf = (kind, size) => size.design || kind.design || null;
  C.picOf = (kind, size) => `assets/civic/${kind.pic || kind.id}-${size.w}x${size.d}.webp`;
  C.feet = (size) => `${Math.round(size.w * 3.2808)} × ${Math.round(size.d * 3.2808)} ft`;
  // what the lot holds, in words, a line each
  C.words = function (size) {
    const q = size.gets, out = [];
    if (q.stalls) out.push(`About ${q.stalls >= 20 ? Math.round(q.stalls / 5) * 5 : q.stalls} parking places`);
    else out.push('No parking of its own');
    if (q.yard) out.push(q.yard === 1 ? 'Fenced yard for cruisers' : q.yard);
    if (q.visitors) out.push('Visitor parking in front');
    if (q.bus) out.push('Bus loop');
    if (q.bay) out.push('Covered ambulance bay');
    if (q.heli) out.push('Helipad');
    if (q.garden) out.push('Garden');
    if (q.runway) out.push(`Runway ${Math.round(q.runway * 3.2808 / 100) * 100} ft long, hangars, and tie-downs for 20 planes`, 'Needs a long stretch of open, fairly level land');
    if (q.field) out.push('Playing field and stands');
    if (q.court) out.push('Basketball court');
    if (q.base) out.push('Put its back edge on the water: it gets a quay, a pier and a dock');
    return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
