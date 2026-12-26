/* The outside of a works (a boatyard, a garage, an oil dealer, a stone yard): what can stand on its lot, and
 * the hard rules. js/works-carve.js lays it out; each type of place (venues/<id>.json) says what it has
 * outside: "outside": { apron, aisle, rear: [least, most], must: [kinds], may: { kind: odds }, front: [kinds] }.
 */
(function (g) {
  const MB = (g.MB = g.MB || {}), Q = (MB.worksRules = {});
  Q.STALL = { w: 2.7, d: 5.5 };   // a customer's parking space
  Q.PARK = { per: 45, least: 2 }; // (one space for each so many m2 of the building)
  Q.WALK = 1.2;                   // a way kept for people on foot
  Q.GATE = 7;                     // the way in off the street
  Q.LANE = 4.2;                   // the drive down the side to the yard behind (a boatyard's lift: `lane` in its outside)
  Q.EDGE = 1;                     // planting or fence inside the lot line at the street
  Q.TRUCK = 2.6;                  // what must be able to drive from the gate to every part of the yard

  // One kind of outdoor area. ways: how it can lie along the drive: { d: [least, most] back from it, l: [least,
  // most] along it, unit: so much for each space }. roof: 'lean-to' (against the building), 'open shed' (posts and a roof),
  // 'canopy', 'building' (walls of its own). foot: reached on foot, so it can stand in the narrow side of the
  // building. line: m kept from the lot line and from any building. with: what stands right beside it. grow: takes what floor is over.
  const K = (label, d, l, o) => Object.assign({ label, ways: [Object.assign({ d, l }, o && o.unit ? { unit: o.unit } : {})] }, o);
  // (long ways on to the drive, in a strip too narrow to nose in: along)
  const LONG = (d, unit, n) => ({ d, l: [unit, unit * n], unit, along: true });
  Q.KINDS = {
    'customer parking': { label: 'Customer parking' },
    'front green': { label: 'Grass and the sign' },
    'spare ground': { label: 'Grass, room for plowed snow' },
    'staff parking': K('Staff parking', [5.5, 7], [5.4, 16.2], { unit: 2.7, stands: 'car', grow: true }),
    'van row': K('Service vans', [6, 8], [6, 18], { unit: 3, stands: 'van', grow: true }),
    'pickup row': K('Company pickups', [6, 8], [6, 15], { unit: 3, stands: 'pickup', grow: true }),
    dumpster: { label: 'Dumpster', ways: [{ d: [2.2, 5], l: [3, 4] }], foot: false },
    // heating oil
    'bulk tanks': K('Bulk oil tanks, in a dike', [8, 12], [9, 17], { line: 1.5, with: 'loading rack', grow: true }),
    'loading rack': K('Loading rack', [9, 12], [4.8, 5.4], { roof: 'canopy' }),
    'oil trucks': K('Oil trucks', [9.6, 12], [7.2, 18], { unit: 3.6, stands: 'oil truck', grow: true }),
    'scrap tanks': K('Old tanks, for scrap', [2.2, 6], [3.5, 7], {}),
    // boats
    'hull row': K('Boats on stands', [8.6, 11.5], [7.4, 44], { unit: 3.7, stands: 'boat', grow: true }),
    'trailer boats': K('Boats on trailers', [6.6, 8.6], [6, 24], { unit: 3, stands: 'small boat', grow: true }),
    'boats for sale': K('Boats for sale', [5.5, 8.6], [3.2, 12.8], { unit: 3.2, stands: 'small boat' }),
    'mast rack': K('Mast rack', [1.2, 2.8], [8, 14], { foot: true }),
    'cradles and stands': K('Cradles, stands and blocks', [2.4, 6], [4, 9], { foot: true }),
    'wash pad': K('Wash-down pad, drained', [6.5, 11.5], [5.2, 6.6], {}),
    'hull shed': K('Second boat shed', [9, 12], [6.5, 13], { roof: 'building', door: 'big' }),
    'timber shed': K('Timber, drying in an open shed', [3, 6.5], [6, 12], { roof: 'open shed' }),
    'timber lean-to': K('Timber lean-to', [2.4, 3.6], [6, 12], { roof: 'lean-to', foot: true }),
    'log pile': K('Logs and keel stock', [2.4, 7], [5, 9], {}),
    'launch trailer': K('New boat on its trailer', [8, 11.5], [4, 4.6], { stands: 'boat', unit: 4 }),
    // cars
    'cars waiting': K('Cars waiting for work', [5.5, 7.5], [8.4, 28], { unit: 2.8, stands: 'car', grow: true }),
    'cars done': K('Cars ready to go', [5.5, 7.5], [5.6, 14], { unit: 2.8, stands: 'car' }),
    'tire cage': K('Tires, in a roofed cage', [2, 4], [3, 6], { roof: 'open shed', foot: true }),
    'waste oil': K('Waste oil and coolant tanks', [1.8, 3.6], [2.6, 4], { foot: true }),
    'covered bay': K('Carport for one more job', [6.2, 7.5], [3.8, 7.6], { roof: 'canopy', unit: 3.8, stands: 'car' }),
    'tow drop': K('Tow-in spot', [6, 8], [3.4, 3.8], { unit: 3.4, stands: 'pickup' }),
    // signs
    'bucket trucks': K('Bucket truck', [8.4, 10], [3.8, 7.6], { unit: 3.8, stands: 'box truck', grow: true }),
    'posts and steel': K('Posts and steel', [1.4, 5], [5, 9], { foot: true }),
    'finished signs': K('Big signs waiting to go up', [2.4, 6], [4, 9], {}),
    'sign garden': K('Signs on show, on posts', [1.6, 5.5], [4, 12], {}),
    'paint shed': K('Paint and sanding shed', [4.5, 7], [5, 8], { roof: 'building', door: 'big' }),
    // builders
    'machine row': K('Excavator, loader, compactor', [6.5, 9], [7.2, 14.4], { unit: 3.6, stands: 'machine', grow: true }),
    'trailer row': K('Work trailers', [7, 9], [6, 12], { unit: 3, stands: 'trailer', grow: true }),
    containers: { label: 'Storage container', ways: [{ d: [2.6, 4], l: [6.4, 7.2] }, { d: [6.4, 9], l: [2.8, 5.8], unit: 2.8 }] },
    'lumber shed': K('Lumber, open-front shed', [4, 7.5], [8, 16], { roof: 'open shed', grow: true }),
    'material racks': K('Pipe, block and staging racks', [2.6, 7], [6, 16], { grow: true }),
    'cold barn': K('Cold storage barn', [6.5, 9], [8, 14], { roof: 'building', door: 'big' }),
    'staging lean-to': K('Ladders and staging, lean-to', [2.2, 3.6], [5, 12], { roof: 'lean-to', foot: true }),
    // stone
    bins: K('Sand, gravel and mulch bins', [4, 7], [8, 24], { unit: 4, grow: true }),
    'pallet rows': K('Brick and stone on pallets', [5, 11], [8, 30], { grow: true }),
    'slab racks': K('Slabs on A-frames', [4, 9], [6, 16], { grow: true }),
    'cutting shed': K('Wet saw shed', [6, 9], [7, 11], { roof: 'building', door: 'big' }),
    'stone garden': K('Patios and walls on show', [2.2, 5.5], [5, 16], {}),
    'truck loading': K('Loading space', [8.5, 11], [4, 4.6], { stands: 'box truck', unit: 4 }),
  };
  for (const [k, w] of [['hull row', LONG([3.3, 5.2], 9.4, 4)], ['trailer boats', LONG([2.8, 4.6], 7.2, 4)], ['boats for sale', LONG([2.6, 4.6], 7.2, 2)], ['van row', LONG([2.7, 4.6], 7, 4)], ['cars waiting', LONG([2.6, 4.4], 6, 5)], ['bucket trucks', LONG([3.1, 4.8], 9.4, 2)]]) Q.KINDS[k].ways.push(w);

  // the vehicles drawn on a plan, wide and long
  Q.STANDS = { car: [1.85, 4.6], van: [2, 5.9], pickup: [2, 5.6], 'oil truck': [2.45, 9], 'box truck': [2.4, 7.8], boat: [2.8, 8.2], 'small boat': [2.2, 6], machine: [2.3, 5.6], trailer: [2.2, 6] };

  // what a type's "outside" gets wrong
  Q.check = (def) => {
    const o = def.outside, out = []; if (!o) return def.works ? ['a works must say what stands outside it'] : [];
    for (const k of [...(o.must || []), ...Object.keys(o.may || {}), ...(o.front || [])]) if (!Q.KINDS[k]) out.push(`no outdoor area called ${k}`);
    if (!(o.must || []).length) out.push('nothing it must have outside');
    if (!(o.must || []).concat(Object.keys(o.may || {})).some((k) => (Q.KINDS[k] || {}).grow)) out.push('nothing outside that can take up what ground is over');
    for (const k of Object.keys(Q.KINDS)) { const w = Q.KINDS[k].with; if (w && (o.must || []).includes(k) && !(o.must || []).includes(w)) out.push(`${k} without its ${w}`); }
    return out;
  };
})(typeof window !== 'undefined' ? window : globalThis);
