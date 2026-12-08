// The road graph plus what is specific to roads: road types, cross-sections and lanes.
(function () {
  const MB = window.MB;
  const D = MB.doc;
  const TYPES = 'styleLibrary.roadTypes';
  const PARKING_W = 2.4;
  const FALLBACK_TYPE = { id: '?', name: 'Unknown', surface: 'asphalt', lanes: 2, lanesMin: 1, lanesMax: 8, oneWay: false, laneWidth: 3, sidewalk: 0, parking: 'none', median: 0, shoulder: 0, centerLine: 'none', speedLimitMph: 25 };

  const R = (MB.roads = MB.makeGraph({
    name: 'roads', NODES: 'roads.nodes', SEGS: 'roads.segments', nodePrefix: 'n', segPrefix: 's',
    halfWidth: (s) => R.dims(s).roadway / 2,
  }));
  R.TYPES = TYPES;
  R.VERGE = 1.6; // metres of grass between kerb and sidewalk
  R.WALKS = [['', 'As the road type'], ['wide', 'Wide sidewalks'], ['verge', 'Grass strip, then sidewalk'], ['none', 'No sidewalks']];
  R.TREES = [['', 'As the road type'], ['on', 'Lined with trees'], ['off', 'No trees']];
  // Kerbside parking. w: how deep the parking strip is; pitch: metres of kerb one space takes;
  // lean: how far along the road a stall line runs for each metre it runs towards the kerb.
  // gap: clear asphalt kept between the lanes and the spaces, for backing out; clear: the least width
  // of lanes and gaps together that cars need to turn in and out (the gap grows to reach it).
  R.PARK = { parallel: { w: PARKING_W, pitch: 6.2, lean: 0, gap: 0, clear: 0, name: 'Parallel' }, angled: { w: 5.2, pitch: 3.6, lean: 1, gap: 0.8, clear: 5.5, name: 'Slanted' }, perp: { w: 5, pitch: 2.6, lean: 0, gap: 1.2, clear: 7.3, name: 'Perpendicular' } };
  R.PARK_STYLES = [['parallel', 'Parallel (along the kerb)'], ['angled', 'Slanted (45°, nose in)'], ['perp', 'Perpendicular (nose to kerb)']];
  R.PARKS = [['', 'As the road type'], ['parallel', 'Parallel parking'], ['angled', 'Slanted parking'], ['perp', 'Perpendicular parking'], ['none', 'No parking']];
  // Stall lines for a stretch of road, s0..s1 metres along it. Each is {s, o, s2, o2}: from s metres
  // along and o metres left of the centre line (the lane end) to s2, o2 (the kerb end).
  R.parkStalls = function (d, t, s0, s1) {
    const out = { lines: [], count: 0 };
    if (!d.parkSides || s1 - s0 < 3) return out;
    const P = R.PARK[d.parkStyle], half = d.roadway / 2;
    for (const sgn of d.parkSides === 2 ? [1, -1] : [-1]) {
      // cars nose in the way traffic on that side is going
      const lean = P.lean * d.parkW * (t.oneWay || sgn < 0 ? 1 : -1);
      const a0 = s0 + Math.max(0, -lean), a1 = s1 - Math.max(0, lean), n = Math.floor((a1 - a0) / P.pitch);
      if (n < 1) continue;
      const start = a0 + (a1 - a0 - n * P.pitch) / 2;
      for (let i = 0; i <= n; i++) out.lines.push({ s: start + i * P.pitch, o: sgn * (half - d.parkW), s2: start + i * P.pitch + lean, o2: sgn * half });
      out.count += n;
    }
    return out;
  };
  // how many cars can park along a road, roughly (junction corners are kept clear)
  R.parkCount = function (seg) {
    const t = R.type(seg), d = R.dims(seg, t), len = R.geo(seg).len;
    return R.parkStalls(d, t, Math.min(6, len / 4), len - Math.min(6, len / 4)).count;
  };

  R.type = (seg) => D.get(TYPES, seg.roadType) || FALLBACK_TYPE;

  // Cross-section of a segment in meters.
  R.dims = function (seg, type) {
    const t = type || R.type(seg);
    const lanes = seg && seg.lanes != null ? seg.lanes : t.lanes;
    // Parking: the road type says which sides and how (t.parkingStyle); a road can lay it out its
    // own way (seg.park: 'parallel', 'angled', 'perp' or 'none'). With one side, it is the right-hand
    // side going from -> to, and the travel lanes sit off-centre by `shift` to make room.
    let parkSides = t.parking === 'both' ? 2 : t.parking === 'one' ? 1 : 0, parkStyle = R.PARK[t.parkingStyle] ? t.parkingStyle : 'parallel';
    const pmode = (!t.ring && seg && seg.park) || null;
    if (pmode === 'none') parkSides = 0;
    else if (R.PARK[pmode]) (parkStyle = pmode), (parkSides = parkSides || (t.oneWay ? 1 : 2));
    const travel = lanes * t.laneWidth + (t.median || 0);
    const PK = R.PARK[parkStyle], parkW = parkSides ? PK.w : 0;
    const parkGap = parkSides ? Math.max(PK.gap, (PK.clear - travel) / parkSides) : 0;
    const parking = parkSides * (parkW + parkGap), shift = parkSides === 1 ? (parkW + parkGap) / 2 : 0;
    const roadway = travel + parking + 2 * (t.shoulder || 0);
    // The roadside can be set per road, over what the road type says: seg.walk is 'none', 'wide'
    // or 'verge' (a strip of grass between the kerb and the sidewalk); seg.trees is false for no
    // street trees or true to line a road whose type has none.
    const base = t.sidewalk || 0, mode = (!t.ring && seg && seg.walk) || null;
    let sidewalk = base, verge = 0;
    if (mode === 'none') sidewalk = 0;
    else if (mode === 'wide') sidewalk = Math.max(3.6, base * 1.8);
    else if (mode === 'verge') (verge = R.VERGE), (sidewalk = base ? Math.min(base, 1.8) : 1.5);
    const treeSpacing = seg && seg.trees === false ? null : seg && seg.trees === true ? t.streetTreeSpacing || 12 : t.streetTreeSpacing || null;
    return { lanes, travel, parking, parkSides, parkStyle, parkW, parkGap, shift, roadway, sidewalk, verge, treeSpacing, total: roadway + 2 * (sidewalk + verge) };
  };

  R.speedLimit = (seg) => (seg.speedLimitMph != null ? seg.speedLimitMph : R.type(seg).speedLimitMph);

  // Traffic lanes of a segment: [{dir: 1 (from->to) | -1, index, offset}] where offset is meters
  // to the left of the centerline (negative = right). Index counts outward from the center.
  R.lanes = function (seg) {
    const t = R.type(seg), d = R.dims(seg, t);
    const out = [];
    if (t.oneWay) {
      for (let i = 0; i < d.lanes; i++) out.push({ dir: 1, index: i, offset: d.shift + (d.lanes / 2 - i - 0.5) * t.laneWidth });
    } else if (d.lanes < 2) {
      out.push({ dir: 1, index: 0, offset: d.shift }, { dir: -1, index: 0, offset: d.shift }); // one shared lane
    } else {
      const per = Math.floor(d.lanes / 2);
      for (let i = 0; i < per; i++) {
        const off = (t.median || 0) / 2 + (i + 0.5) * t.laneWidth;
        out.push({ dir: 1, index: i, offset: d.shift - off }, { dir: -1, index: i, offset: d.shift + off });
      }
    }
    return out;
  };

  R.addRoad = function (startSnap, endSnap, ctrl, roadType, props) {
    return R.addPath(startSnap, endSnap, ctrl, Object.assign({ roadType, lanes: null, speedLimitMph: null }, props || {}));
  };
})();
