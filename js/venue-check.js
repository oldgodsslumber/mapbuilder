// The builder's step 9 (VENUE_ENGINE_PLAN.md): the final check. One list of what is wrong with a
// finished place (js/venue-furnish.js), and one of how it is too much like the places near it.
//
// K.card(plan, def): what a place is remembered by, saved with it, small: its neighbors read it
// K.rules(plan, def): [{rule, what}], empty when every rule holds
// K.unlike(card, near): [{rule, what}], how it repeats one of the cards near it; empty when it doesn't
//
// Only the new place is ever judged, and only it is built again: one already standing stays as it is.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis, MB = G.MB, R = MB.venueRules, I = MB.interiors;
  const K = (MB.venueCheck = {});
  const round = (v) => Math.round(v * 10) / 10;

  // ---- the card ------------------------------------------------------------------------------------------
  // where a piece stands, as the eye takes it from the door: how far across the floor and into it
  // (0 to 1), and which way it runs
  K.spot = (p, room) => { const [x0, y0, x1, y1] = p.rect, c = (v) => Math.round(v * 100) / 100; return [c((x0 + x1) / 2 / room.W), c((y0 + y1) / 2 / room.D), x1 - x0 > y1 - y0 ? 'across' : 'in']; };
  K.sameSpot = (a, b) => !!a && !!b && a[2] === b[2] && Math.hypot(a[0] - b[0], a[1] - b[1]) < R.SPOT;
  // the styles that make a place its own, in the order the eye takes them
  // (a takeout: nobody eats there but at the window)
  const waits = (plan) => plan.areas.some((a) => a.kind === 'order counter') && !plan.areas.some((a) => ['dining', 'booths', 'long tables', 'tables'].includes(a.kind));
  const MAIN = ['bar', 'back bar', 'bar stool', 'table', 'high table', 'chair', 'booth', 'sofa', 'reception counter', 'dj desk', 'banquette', 'raw bar', 'order counter', 'kitchen counter', 'sushi counter', 'sushi lane', 'steam table', 'long table', 'bench', 'wall bookcase', 'display table', 'front desk', 'agent desk', 'client chair', 'meeting table', 'training mat', 'mirror wall', 'deli case', 'dipping cabinet', 'fudge case'];
  K.card = (plan, def) => {
    // (what the place is known for: the first area its definition must have, never just the first carved)
    const main = def.areas.filter((d) => d.must).map((d) => plan.areas.find((a) => a.layout && !a.part && a.kind === d.type)).find(Boolean), b = plan.pieces.find((p) => p.role === 'bar'), lead = main && (main.kind === 'dance floor' ? plan.pieces.find((p) => p.role === 'dj desk') : plan.pieces.find((p) => p.role === R.AREAS[main.kind].needs[0] && p.area === main.id)), sets = {};
    for (const o of MAIN) if ((plan.sets || {})[o]) sets[o] = plan.sets[o].slice();
    return { venue: def.id, chain: plan.room.chain || null, region: plan.room.region, m2: Math.round(plan.room.W * plan.room.D), sig: plan.sig, alike: def.alike || undefined, main: main ? [main.kind, main.layout] : null, spot: lead && !def.alike ? K.spot(lead, plan.room) : null, mood: plan.mood, wall: plan.wall, floor: plan.floorMat, wood: plan.wood, sets, bar: b ? [b.spec.style, b.spec.front, b.spec.top].join('/') : null };
  };

  // ---- unlike the places near it ---------------------------------------------------------------------------
  // (branches of one chain are meant to match)
  K.unlike = (card, near) => {
    const out = [], bad = (rule, what) => out.push({ rule, what });
    for (const n of near || []) {
      if (!n || (card.chain && card.chain === n.chain)) continue;
      const same = n.venue === card.venue;
      if (same && !card.alike && n.sig === card.sig && card.m2 >= R.ONEWAY) bad('arrangement', 'its areas lie as those near it do');
      if (same && K.sameSpot(card.spot, n.spot) && (n.main || [])[1] === card.main[1] && card.m2 >= R.SPOTFROM) bad('spot', `its ${card.main[0]} stands where one near it does`);
      if (same && n.region === card.region && n.mood === card.mood) bad('mood', `${card.mood}, as one near it is`);
      if (n.bar && n.bar === card.bar && n.wood === card.wood) bad('fixture', `the same ${card.wood} bar as one near it`);
      if (n.wall === card.wall && n.floor === card.floor) bad('finish', 'the walls and floor of one near it');
      const both = Object.keys(card.sets).filter((o) => n.sets[o]), twin = both.filter((o) => card.sets[o].join() === n.sets[o].join());
      if (both.length > 1 && twin.length === both.length) bad('sets', `the same ${twin.join(', ')} as one near it`);
    }
    return out;
  };

  // ---- every rule --------------------------------------------------------------------------------------------
  // the largest square of open floor nothing uses: {size, at}; walls, pieces, the staff's side of a bar and
  // the ways through and the room kept for a truck, a car, a boat or an airplane all count as used
  K.bare = (plan) => {
    const { W, D } = plan.room, busy = plan.pieces.filter((q) => q.z0 < 1.5 && !q.flat).flatMap((q) => I.pieceRects(q)).concat(plan.pieces.filter((q) => (q.role === 'airplane bay' || q.role === 'engine lane')).map((q) => q.rect), (plan.walls || []).map((w) => [w.x0, w.y0, w.x1, w.y1]), plan.staff || [], plan.ways || [], (plan.stands || []).map((s) => (!s.door ? s.rect : [Math.min(s.rect[0], s.door[0]), 0, Math.max(s.rect[2], s.door[1]), s.rect[3]])), plan.areas.filter((a) => R.AREAS[a.kind].open || R.AREAS[a.kind].big || ['ballroom', 'gym floor', 'school lobby', 'school stage', 'museum admissions', 'station lobby', 'holding cells'].includes(a.kind)).map((a) => a.rect));
    let size = 0, at = null;
    for (let x = 0.3; x < W; x += 0.3) for (let y = 0.3; y < D; y += 0.3) {
      let r = Math.min(x, y, W - x, D - y);
      for (const b of busy) { r = Math.min(r, Math.max(b[0] - x, x - b[2], b[1] - y, y - b[3])); if (r <= size) break; }
      if (r > size) { size = r; at = [round(x), round(y)]; }
    }
    return { size: size * 2, at };
  };
  K.waits = waits;
  K.rules = (plan, def) => {
    const out = [], bad = (rule, what) => out.push({ rule, what }), reg = R.REGIONS[plan.room.region], by = (r) => plan.pieces.filter((p) => p.role === r);
    for (const w of MB.venueFurnish.lacks(plan, def)) bad('needs', w);
    if (def.tablets && !by('ticket machine').length && !by('order tablet').length) bad('needs', 'no ticket machine and no order tablets');
    // (overlaps, door swings, glass, exit signs, and all of it got to from the door)
    for (const w of I.problems(plan)) bad('layout', w);
    // a restroom reached without going through where food is made or stock is kept
    for (const d of plan.doors) {
      if (d.wall !== 'inner' || d.kind !== 'restroom') continue;
      let at = plan.areas.find((a) => a.id === d.from);
      for (let k = 0; at && at.room && k < 6; k++) {
        if (['kitchen', 'storage', 'office', 'utility'].includes(at.kind)) { bad('restroom', `a restroom through the ${at.kind}`); break; }
        const up = plan.doors.find((e) => e !== d && e.wall === 'inner' && MB.venueFurnish.beyond(plan, e) === at.room);
        at = up && plan.areas.find((a) => a.id === up.from);
      }
    }
    // what goes together: a bar and its back bar one wood; a hood over a range
    for (const b of by('bar')) for (const k of by('back bar')) if (k.group === b.group && (k.spec.species !== b.spec.species || (k.spec.finish === 'wood' && k.spec.colors.wood !== b.spec.colors.wood))) bad('match', 'a back bar of another wood than its bar');
    for (const c of by('cook line')) if (!by('hood').some((h) => h.zone === c.zone && c.x > h.rect[0] - 0.05 && c.x < h.rect[2] + 0.05 && c.y > h.rect[1] - 0.05 && c.y < h.rect[3] + 0.05)) bad('hood', 'a range with no hood');
    // no floor wasted: 3.4 m a side takes a table and its stools with room round them
    const e = K.bare(plan); if (e.size > (def.serves ? R.BARE_SERVED : /^school/.test(def.moods || '') ? R.BARE_CLASS : /^museum/.test(def.moods || '') ? R.BARE_MUSEUM : /^(police|hosp|navy|town|air|hangar)/.test(def.moods || '') ? R.BARE_POLICE : /^under/.test(def.moods || '') ? R.BARE_UNDER : R.BARE)) bad('bare', `${round(e.size)} m of bare floor at ${e.at}`);
    // a buffet with food enough for the size of it
    if (by('steam table').length) { const run = by('steam table').reduce((n, p) => n + Math.max(p.rect[2] - p.rect[0], p.rect[3] - p.rect[1]) * (plan.areas.some((a) => a.kind === 'buffet line' && a.layout === 'along the wall') ? 1 : 2), 0), want = R.foodRun(plan); if (run < want * 0.95) bad('food', `${round(run)} m of buffet to serve from, ${round(want)} m wanted`); }
    // enough for its size
    // (but for the floor people dance on)
    const sat = plan.room.W * plan.room.D - plan.areas.filter((a) => R.AREAS[a.kind].open).reduce((n, a) => n + (a.rect[2] - a.rect[0]) * (a.rect[3] - a.rect[1]), 0);
    if (plan.seats && !/^hangar/.test(def.moods || '') && !R.calls(def) && !R.gathers(def) && !R.housed(def) && !waits(plan) && sat / plan.seats > (def.serves ? reg.m2served : def.areas.some((a) => a.must && /^(kitchen|sushi|horseshoe) counter$/.test(a.type)) ? R.M2COUNTER : reg.m2seat)) bad('seats', `${plan.seats} seats in ${Math.round(sat)} m2`);
    return out;
  };
})();
