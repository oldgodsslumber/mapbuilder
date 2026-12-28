// "Unity 18 export": a section of the map as an asset bundle for Unity 2018.1 (UNITY18_EXPORT_PLAN.md). A tool of
// its own, so its panel stands beside the map: drag a box, put the marker where a person would stand,
// press Build. js/unitypack.js packs the section; the local server (tools/unity18/server.mjs) has
// Unity make the bundle and puts it in the folder set for them. Opened from a file or a web page there is no such
// server: the pack is downloaded instead, for tools/unity18/build.bat.
//
// The box and choices are kept with the map (world.meta.unity18: left out until there is one).
(function () {
  const MB = window.MB;
  const U = MB.util, D = MB.doc, V = MB.view, T = MB.tools, ui = MB.ui, UP = MB.unityPack, h = U.h;
  const X = (MB.unityExport = {});
  const DEFAULTS = { preset: 'rooms', detail: 'near', upstairs: false, trees: true, vehicles: true, furniture: true, people: false, doors: true, collision: true, reflect: true, beyond: 300, sky: 'day', light: 'full' };
  const r2 = U.r2, SMALL = 4, GRIP = 9;
  // what is saved, with the rest filled in; null: no box drawn yet
  const kept = () => { const m = (D.world && D.world.meta) || {}; return m.unity18 || Object.values(m).find((v) => v && v.area && v.stand); }; // (a box from before it had this name)
  const get = (X.get = () => { const s = kept(); return s && s.area && s.stand ? Object.assign({}, DEFAULTS, { name: D.world.meta.name || 'section' }, s) : null; });
  const set = (X.set = (patch) => { D.update('meta', null, { unity18: Object.assign({}, kept(), patch) }); refresh(); });
  const refresh = () => { MB.bus.emit('tool'); V.request(); };

  // ---- how heavy it is ---------------------------------------------------------------------------
  // measured once packed (stats kept while nothing it depends on has changed), a word on it before
  const LIMITS = { triangles: [1e6, 3e6], materials: [80, 160], side: [80, 200] };
  const grade = (v, [a, b]) => (v < a ? 0 : v < b ? 1 : 2);
  const WORD = ['light', 'heavy', 'very heavy'];
  let last = null; // {key, stats}
  const keyOf = (s) => JSON.stringify(s) + '|' + D.list('buildings').length;

  // ---- the server --------------------------------------------------------------------------------
  let server = null, poll = 0, working = null, message = null; // server: its status, false when there is none; working: {text, stop}
  const HEAD = { 'X-Map-Builder': '1' };
  const local = () => ['localhost', '127.0.0.1'].includes(location.hostname);
  async function ask() {
    if (!local()) server = false;
    else try { const r = await fetch('unity18/status', { cache: 'no-store' }); server = r.ok ? await r.json() : false; } catch (e) { server = false; }
    clearTimeout(poll);
    if (server && server.job && ['taking', 'building'].includes(server.job.state)) poll = setTimeout(ask, 1000);
    if (T.current && T.current.id === 'unity18') refresh();
    return server;
  }
  X.status = ask;

  function thumb(s) {
    // (the 2D map over the box: the asset's picture in a list)
    const C = UP.corners(s.area).map((p) => V.w2s(p[0], p[1])), k = V.canvas.width / V.w, xs = C.map((p) => p[0] * k), ys = C.map((p) => p[1] * k);
    const x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, d = Math.max(...ys) - y, side = Math.max(w, d), cv = document.createElement('canvas');
    cv.width = cv.height = 512;
    const cx = cv.getContext('2d');
    cx.fillStyle = '#20242a'; cx.fillRect(0, 0, 512, 512);
    cx.drawImage(V.canvas, x - (side - w) / 2, y - (side - d) / 2, side, side, 0, 0, 512, 512);
    return new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.85));
  }
  // pack the section, then send it off (or, with download, save the pack)
  X.build = async function (download) {
    const s = get();
    if (!s || working) return null;
    const mine = (working = { text: 'Getting ready', stop: false });
    message = null;
    refresh();
    try {
      const p = await UP.pack(s, { log: (t) => { mine.text = t; refresh(); }, stopped: () => mine.stop, thumb: await thumb(s) });
      last = { key: keyOf(s), stats: p.stats };
      if (download || !server || !server.ready) {
        const a = h('a', { href: URL.createObjectURL(p.bytes), download: s.name + '.mbup' });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        message = 'Saved ' + s.name + '.mbup. Drop it on tools\\unity18\\build.bat to make the asset.';
      } else {
        mine.text = 'Handing it to Unity'; refresh();
        const r = await fetch('unity18/build?name=' + encodeURIComponent(s.name), { method: 'POST', headers: HEAD, body: p.bytes }), j = await r.json();
        if (!r.ok) throw new Error(j.error || 'the server refused it');
      }
      return p.stats;
    } catch (e) {
      if (e.name !== 'AbortError') { console.warn('Unity 18 export', e); message = 'Export failed: ' + (e.message || e); } else message = 'Stopped.';
      return null;
    } finally { working = null; await ask(); refresh(); }
  };
  X.cancel = async () => { if (working) { working.stop = true; return; } try { await fetch('unity18/cancel', { method: 'POST', headers: HEAD }); } catch (e) { /* gone */ } ask(); };
  X.busy = () => !!working || !!(server && server.job && ['taking', 'building'].includes(server.job.state));

  // ---- on the map ----------------------------------------------------------------------------------
  // what is under the mouse: the marker, its arrow's tip, a corner (0-3), the turning grip, the box
  const tip = (s) => { const a = (s.stand.heading * Math.PI) / 180, l = 34 / V.cam.zoom; return [s.stand.x + Math.sin(a) * l, s.stand.y + Math.cos(a) * l]; };
  const turnGrip = (s) => { const C = UP.corners(s.area), m = [(C[2][0] + C[3][0]) / 2, (C[2][1] + C[3][1]) / 2], l = Math.hypot(m[0] - s.area.x, m[1] - s.area.y) || 1, k = 1 + 26 / V.cam.zoom / l; return [s.area.x + (m[0] - s.area.x) * k, s.area.y + (m[1] - s.area.y) * k]; };
  function under(ev, s) {
    const near = (p, r = GRIP) => { const [x, y] = V.w2s(p[0], p[1]); return Math.hypot(x - ev.sx, y - ev.sy) <= r; };
    if (near(tip(s))) return { on: 'heading' };
    if (near([s.stand.x, s.stand.y], 12)) return { on: 'stand' };
    const c = UP.corners(s.area).findIndex((p) => near(p));
    if (c >= 0) return { on: 'corner', c };
    if (near(turnGrip(s))) return { on: 'turn' };
    return UP.holds(s.area, ev.x, ev.y) ? { on: 'box' } : null;
  }
  const deg = (v) => ((Math.round(v) % 360) + 360) % 360;

  T.register({
    id: 'unity18', name: 'Unity 18 export', short: 'Unity 18', key: '9', cursor: 'crosshair', group: 'present',
    icon: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    hint: 'Drag a box over the part to export · drag its corners, its round grip or the marker to adjust',
    act: null, live: null, // live: the settings while something is dragged
    now() { return this.live || get(); },
    activate() { ask(); },
    deactivate() { this.act = this.live = null; },
    onDown(ev) {
      if (X.busy()) return;
      const s = get(), at = s && under(ev, s);
      this.act = at ? Object.assign(at, { s, x: ev.x, y: ev.y }) : { on: 'new', x: ev.x, y: ev.y, s: s || Object.assign({}, DEFAULTS, { name: D.world.meta.name || 'section' }) };
    },
    onMove(ev) {
      const A = this.act;
      if (!A) return;
      const s = Object.assign({}, A.s), a = Object.assign({}, s.area), st = Object.assign({}, s.stand);
      if (A.on === 'new') {
        const w = Math.abs(ev.x - A.x), d = Math.abs(ev.y - A.y);
        if (w < SMALL || d < SMALL) { this.live = null; V.request(); return; }
        s.area = { x: r2((ev.x + A.x) / 2), y: r2((ev.y + A.y) / 2), w: r2(w), d: r2(d), turn: 0 };
        s.stand = s.preset === 'room' ? { x: s.area.x, y: s.area.y, z: null, heading: (s.stand && s.stand.heading) || 0 } : UP.lookout(s.area);
      } else {
        const dx = ev.x - A.x, dy = ev.y - A.y;
        if (A.on === 'box') { a.x = r2(a.x + dx); a.y = r2(a.y + dy); st.x = r2(st.x + dx); st.y = r2(st.y + dy); }
        if (A.on === 'stand') { st.x = r2(st.x + dx); st.y = r2(st.y + dy); }
        if (A.on === 'heading') st.heading = deg((Math.atan2(ev.x - st.x, ev.y - st.y) * 180) / Math.PI);
        if (A.on === 'turn') a.turn = ((Math.round((Math.atan2(ev.y - a.y, ev.x - a.x) * 180) / Math.PI - 90) + 540) % 360) - 180;
        if (A.on === 'corner') {
          // (the corner across from it stays where it is)
          const F = UP.corners(A.s.area)[(A.c + 2) % 4], t = (a.turn * Math.PI) / 180, c = Math.cos(t), q = Math.sin(t), vx = ev.x - F[0], vy = ev.y - F[1];
          let u = vx * c + vy * q, v = -vx * q + vy * c;
          const su = A.c === 1 || A.c === 2 ? 1 : -1, sv = A.c >= 2 ? 1 : -1;
          u = su * Math.max(SMALL, u * su); v = sv * Math.max(SMALL, v * sv);
          a.w = r2(Math.abs(u)); a.d = r2(Math.abs(v)); a.x = r2(F[0] + (u * c - v * q) / 2); a.y = r2(F[1] + (u * q + v * c) / 2);
        }
        s.area = a; s.stand = st;
      }
      this.live = s;
      V.request();
    },
    onUp() {
      const s = this.live;
      this.act = this.live = null;
      if (s) set({ area: s.area, stand: s.stand }); else V.request();
    },
    onCancel() { this.act = this.live = null; V.request(); },
    draw(ctx) {
      const s = this.now();
      if (!s) return;
      const C = UP.corners(s.area).map((p) => V.w2s(p[0], p[1]));
      ctx.save();
      ctx.beginPath(); C.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
      ctx.fillStyle = 'rgba(76,194,255,0.10)'; ctx.fill();
      ctx.strokeStyle = V.COLORS.accent; ctx.lineWidth = 2; ctx.stroke();
      const g = turnGrip(s), [gx, gy] = V.w2s(g[0], g[1]), dot = (x, y, r, fill) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); ctx.stroke(); };
      ctx.beginPath(); ctx.moveTo((C[2][0] + C[3][0]) / 2, (C[2][1] + C[3][1]) / 2); ctx.lineTo(gx, gy); ctx.stroke();
      dot(gx, gy, 5, '#fff');
      ctx.fillStyle = '#fff';
      for (const [x, y] of C) { ctx.fillRect(x - 4, y - 4, 8, 8); ctx.strokeRect(x - 4, y - 4, 8, 8); }
      const [mx, my] = V.w2s(s.stand.x, s.stand.y), t = tip(s), [tx, ty] = V.w2s(t[0], t[1]);
      ctx.strokeStyle = '#ffb020'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.lineWidth = 2; dot(mx, my, 7, '#20242a'); dot(tx, ty, 5, '#ffb020');
      V.label(ctx, `${U.fmtLen(s.area.w)} × ${U.fmtLen(s.area.d)}`, (C[0][0] + C[1][0]) / 2, Math.max(...C.map((p) => p[1])) + 16);
      ctx.restore();
    },
    inspector: () => panel(),
  });

  // ---- the panel -------------------------------------------------------------------------------------
  function panel() {
    const s = get(), out = [ui.title('Unity 18 export')], busy = X.busy();
    if (!s) return [...out, ui.note('Drag a box over the part of the map you want as a Unity asset. Buildings the box touches come whole; the map beyond it goes on as a simple view.')];
    const check = (label, k, tip) => h('label', { class: 'check', title: tip || null }, h('input', { type: 'checkbox', id: 'unity18-' + k, checked: !!s[k], disabled: busy, onchange: (e) => set({ [k]: e.target.checked }) }), label);
    const choose = (id, k, list) => h('select', { id, disabled: busy, onchange: (e) => set({ [k]: k === 'beyond' ? +e.target.value : e.target.value }) }, list.map(([v, l]) => h('option', { value: v, selected: String(s[k]) === String(v) }, l)));
    const list = UP.buildings(s), rooms = s.preset !== 'street', side = Math.max(s.area.w, s.area.d), st = last && last.key === keyOf(s) ? last.stats : null;
    out.push(
      ui.field('Name', h('input', { type: 'text', id: 'unity18-name', value: s.name, maxlength: 60, disabled: busy, onchange: (e) => set({ name: e.target.value.trim() || 'section' }) })),
      ui.field('What', choose('unity18-preset', 'preset', [['rooms', 'Street and rooms'], ['street', 'Street, outsides only'], ['room', 'One building\'s rooms']])),
    );
    if (rooms) out.push(ui.field('Furniture', choose('unity18-detail', 'detail', [['near', 'Full near the marker'], ['simple', 'Simple everywhere'], ['full', 'Full everywhere']])));
    out.push(ui.field('Beyond the box', choose('unity18-beyond', 'beyond', [['0', 'Nothing'], ['150', '150 m of view'], ['300', '300 m of view'], ['600', '600 m of view']])));
    out.push(ui.field('Sky', choose('unity18-sky', 'sky', [['day', 'Day'], ['sunset', 'Sunset'], ['night', 'Night'], ['none', 'None']])));
    out.push(ui.field('Baked light', choose('unity18-light', 'light', [['full', 'Sun, sky and lamps'], ['soft', 'Sky and lamps (add your own sun)'], ['none', 'None (light it yourself)']])));
    out.push(ui.readout('Box', `${U.fmtLen(s.area.w)} × ${U.fmtLen(s.area.d)}`), ui.readout('Buildings', String(list.length)));
    out.push(h('div', { class: 'checks wrap' },
      ...(s.preset !== 'room' ? [check('Trees and plants', 'trees'), check('Vehicles', 'vehicles'), check('Street furniture', 'furniture', 'Benches, lamps, fences, signs'), check('People', 'people')] : []),
      ...(rooms ? [check('Apartments upstairs', 'upstairs', 'The flats over the shops, furnished: a lot more to draw'), check('Doors open', 'doors', 'Doors do not move in the asset: open or shut')] : []),
      check('Reflections', 'reflect', 'Glass and polished floors mirror the street and the room they are in. Off: the scene\'s own'),
      check('Collision', 'collision', 'Things can be bumped into and stood on')));
    out.push(ui.note(s.preset === 'room' ? 'The building the marker stands in, or the nearest one. The marker is where a person stands; its arrow is what you see behind them when the scene opens.' : 'The marker is where a person stands, the asset\'s middle. Its arrow is the way you look when the scene opens.'));
    // how heavy
    const marks = st ? [grade(st.triangles, LIMITS.triangles), grade(st.materials, LIMITS.materials)] : [grade(s.preset === 'room' ? 0 : side, LIMITS.side), rooms && s.detail === 'full' && list.length > 3 ? 2 : 0], g = Math.max(...marks);
    out.push(h('div', { class: 'note' + (g ? ' warn' : ''), id: 'unity18-weight' }, st ? `Last packed: ${st.triangles.toLocaleString()} triangles${st.viewTriangles ? ` (${st.viewTriangles.toLocaleString()} of them the view)` : ''}, ${st.materials} materials, ${st.textureMB} MB of pictures, ${st.rooms} rooms. That is ${WORD[g]} to draw.` : g ? `This is likely to be ${WORD[g]} to draw. A smaller box or simpler furniture helps.` : 'This looks light enough.'));
    // the build
    const job = server && server.job;
    if (working) out.push(ui.note(working.text + '…'), ui.actions([h('button', { class: 'btn', id: 'unity18-stop', onclick: X.cancel }, 'Stop')]));
    else if (busy) out.push(ui.note(`Unity is building "${job.name}": ${job.lines[job.lines.length - 1] || ''} (${job.seconds} s)`), ui.actions([h('button', { class: 'btn', id: 'unity18-stop', onclick: X.cancel }, 'Stop')]));
    else {
      const ready = server && server.ready;
      out.push(ui.actions([h('button', { class: 'btn primary', id: 'unity18-build', disabled: server === null, onclick: () => X.build(false) }, ready ? 'Build asset' : 'Download the pack'), ready ? h('button', { class: 'btn', id: 'unity18-pack', title: 'Save the packed section as a file, for tools\\unity18\\build.bat', onclick: () => X.build(true) }, 'Save pack') : null]));
      if (server === false) out.push(ui.note('Start the app with start.bat to have it built for you.'));
      else if (server && server.why) out.push(ui.note(server.why));
      if (message) out.push(h('div', { class: 'note' + (/failed/.test(message) ? ' warn' : ''), id: 'unity18-message' }, message));
      if (job && job.state === 'done') out.push(h('div', { class: 'note', id: 'unity18-done' }, `Built in ${job.seconds} s: ${job.file} (${Math.round(job.bytes / 1048576)} MB). It holds one prefab, for apps on Unity 2018.1.`, job.note ? ' ' + job.note : ''));
      if (job && job.state === 'failed') out.push(h('div', { class: 'note warn', id: 'unity18-failed' }, 'Unity failed: ' + job.error));
    }
    return out;
  }
  D.on('load', () => { last = null; message = null; });
})();
