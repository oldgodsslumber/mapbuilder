// Colour picker: a small chip (swatch + colour name) that opens a popover beside it with named
// swatches, colours already used on the map, your recent picks, a custom colour area (saturation
// and brightness square, hue strip, hex field) and, where the browser has one, an eyedropper.
//
//   MB.colourPicker.chip({ value, groups: [[label, [[name, hex], ...]], ...], onMap: () => [hex],
//                          onInput(hex), onChange(hex), onCancel(), title, disabled, id })
//
// While the popover is open every change goes to onInput (a live preview, no undo step). Closing
// it (click outside, Enter, Done, a swatch) sends the final colour to onChange once, if it changed;
// Esc puts the colour back and calls onCancel. Recent colours are kept in the browser.
(function () {
  const MB = window.MB;
  const h = MB.util.h;
  const CP = (MB.colourPicker = {});
  const RECENT_KEY = 'mb.recentColours';
  const norm = (x) => String(x || '').trim().toLowerCase();
  const isHex = (x) => /^#[0-9a-f]{6}$/.test(norm(x));

  // ---- colour maths ------------------------------------------------------------------------------
  const hexRgb = (x) => [1, 3, 5].map((i) => parseInt(norm(x).slice(i, i + 2), 16) / 255);
  const rgbHex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('');
  function rgbHsv([r, g, b]) {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let hh = 0;
    if (d) hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [((hh * 60) + 360) % 360, mx ? d / mx : 0, mx];
  }
  function hsvRgb([hh, s, v]) {
    const f = (n) => { const k = (n + hh / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
    return [f(5), f(3), f(1)];
  }

  // ---- recent colours ----------------------------------------------------------------------------
  CP.recent = () => {
    try { return (JSON.parse(localStorage.getItem(RECENT_KEY)) || []).filter(isHex).slice(0, 8); } catch (e) { return []; }
  };
  function remember(hex) {
    const list = [norm(hex), ...CP.recent().filter((x) => x !== norm(hex))].slice(0, 8);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch (e) { /* private mode: no memory */ }
  }

  // the colour's name from the swatch groups, or its hex
  CP.nameOf = (hex, groups) => {
    for (const [, list] of groups || []) for (const [n, x] of list) if (norm(x) === norm(hex)) return n;
    return norm(hex).toUpperCase();
  };

  let open = null; // the popover that's open: {close(commit)}

  CP.chip = function (o) {
    let value = norm(o.value);
    const sw = h('span', { class: 'cp-sw' });
    const label = h('span', { class: 'cp-name' });
    const paint = () => { sw.style.background = value; label.textContent = CP.nameOf(value, o.groups); };
    paint();
    const btn = h('button', { type: 'button', class: 'cp-chip', id: o.id || null, title: o.title || 'Change colour', 'aria-haspopup': 'dialog', onclick: () => (open && open.btn === btn ? open.close(true) : pop()) }, sw, label);
    if (o.disabled) btn.disabled = true; // shows the colour it has, but it comes from elsewhere for now
    function pop() {
      if (open) open.close(true);
      const start = value;
      let cur = value, hsv = rgbHsv(hexRgb(cur));
      const set = (hex, keepHsv) => {
        if (!isHex(hex)) return;
        cur = norm(hex);
        if (!keepHsv) hsv = rgbHsv(hexRgb(cur));
        value = cur;
        paint();
        drawCustom();
        if (document.activeElement !== hexBox) hexBox.value = cur.toUpperCase();
        mark();
        o.onInput && o.onInput(cur);
      };
      // swatch rows
      const allSw = [];
      const swatch = (name, hex, done) => {
        const b = h('button', { type: 'button', class: 'cp-swatch', title: name, 'aria-label': name, onclick: () => { set(hex); if (done) close(true); } });
        b.style.background = hex;
        b.dataset.hex = norm(hex);
        allSw.push(b);
        return b;
      };
      const row = (title, list, done) => list.length ? [h('div', { class: 'cp-label' }, title), h('div', { class: 'cp-grid' }, list.map(([n, x]) => swatch(n, x, done)))] : [];
      const named = new Set((o.groups || []).flatMap(([, l]) => l.map(([, x]) => norm(x))));
      const onMap = [...new Set((o.onMap ? o.onMap() : []).map(norm).filter(isHex))].filter((x) => !named.has(x)).slice(0, 10);
      const recent = CP.recent();
      // custom: saturation/brightness square, hue strip, hex field
      const sq = h('canvas', { class: 'cp-sq', width: 180, height: 96 });
      const hue = h('canvas', { class: 'cp-hue', width: 180, height: 12 });
      const hexBox = h('input', { class: 'cp-hex', type: 'text', maxLength: 7, spellcheck: false, value: cur.toUpperCase(), 'aria-label': 'Hex colour' });
      hexBox.addEventListener('focus', () => hexBox.select());
      hexBox.addEventListener('mouseup', (e) => e.preventDefault()); // keep the select-all from the focus
      hexBox.addEventListener('input', () => { const v = hexBox.value.trim(); const x = v[0] === '#' ? v : '#' + v; if (isHex(x)) set(x); });
      function drawCustom() {
        let g = sq.getContext('2d'), W = sq.width, H = sq.height;
        g.fillStyle = rgbHex(hsvRgb([hsv[0], 1, 1])); g.fillRect(0, 0, W, H);
        let gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        const x = hsv[1] * W, y = (1 - hsv[2]) * H;
        g.lineWidth = 2; g.strokeStyle = hsv[2] > 0.55 ? '#000' : '#fff'; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.stroke();
        g = hue.getContext('2d'); W = hue.width; H = hue.height;
        gr = g.createLinearGradient(0, 0, W, 0);
        for (let i = 0; i <= 6; i++) gr.addColorStop(i / 6, rgbHex(hsvRgb([i * 60, 1, 1])));
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        const hx = (hsv[0] / 360) * W;
        g.fillStyle = '#fff'; g.fillRect(hx - 2, 0, 4, H); g.strokeStyle = '#000'; g.lineWidth = 1; g.strokeRect(hx - 2.5, 0.5, 5, H - 1);
      }
      const drag = (cv, fn) => {
        cv.addEventListener('pointerdown', (e) => {
          cv.setPointerCapture(e.pointerId);
          pane.focus({ preventScroll: true });
          const move = (ev) => { const r = cv.getBoundingClientRect(); fn(Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height))); };
          move(e);
          const up = () => { cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); };
          cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
        });
      };
      drag(sq, (x, y) => { hsv = [hsv[0], x, 1 - y]; set(rgbHex(hsvRgb(hsv)), true); });
      drag(hue, (x) => { hsv = [Math.min(359.9, x * 360), hsv[1], hsv[2]]; set(rgbHex(hsvRgb(hsv)), true); });
      const eye = window.EyeDropper ? h('button', { type: 'button', class: 'btn small', title: 'Pick a colour from anywhere on screen', onclick: async () => {
        try { const r = await new window.EyeDropper().open(); if (r && r.sRGBHex) set(r.sRGBHex); } catch (e) { /* cancelled */ }
      } }, 'Eyedropper') : null;
      const pane = h('div', { class: 'cp-pop', role: 'dialog', 'aria-label': o.title || 'Colour', tabIndex: -1 },
        ...(o.groups || []).flatMap(([t, l]) => row(t, l, true)),
        ...row('On this map', onMap.map((x) => [x.toUpperCase(), x]), true),
        ...row('Recent', recent.map((x) => [CP.nameOf(x, o.groups), x]), true),
        h('div', { class: 'cp-label' }, 'Custom'),
        sq, hue,
        h('div', { class: 'cp-foot' }, hexBox, eye,
          h('span', { style: { flex: '1' } }),
          h('button', { type: 'button', class: 'btn small', title: 'Put the colour back (Esc)', onclick: () => close(false) }, 'Cancel'),
          h('button', { type: 'button', class: 'btn small primary', onclick: () => close(true) }, 'Done')));
      function mark() { for (const b of allSw) b.classList.toggle('on', b.dataset.hex === cur); }
      // keyboard: arrows move through the swatches, Esc puts it back, Enter on a swatch picks it
      // keys, caught at the window (a dialog behind may stop them before they reach the popover):
      // Esc anywhere puts the colour back, arrows move through the swatches, Enter in the hex
      // field is Done (Enter on a swatch is the button's own click)
      const esc = (e) => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(false); return; }
        if (e.key === 'Enter' && e.target === hexBox) { e.preventDefault(); close(true); return; }
        const i = allSw.indexOf(document.activeElement);
        if (i < 0 || !/^Arrow/.test(e.key)) return;
        e.preventDefault();
        const grid = document.activeElement.parentElement, kids = [...grid.children], j = kids.indexOf(document.activeElement);
        const cols = Math.max(1, Math.round(grid.clientWidth / (kids[0].offsetWidth + 3)));
        let n = null;
        if (e.key === 'ArrowRight') n = allSw[i + 1];
        else if (e.key === 'ArrowLeft') n = allSw[i - 1];
        else if (e.key === 'ArrowDown') n = kids[j + cols] || allSw[i + (kids.length - j)];
        else if (e.key === 'ArrowUp') n = kids[j - cols] || allSw[i - j - 1];
        if (n) n.focus();
      };
      // A click elsewhere closes the picker at once but sends the colour only when that click is
      // over: committing re-renders the panel, and doing it on pointerdown would swap the element
      // under the pointer before its click lands.
      const outside = (e) => { if (!pane.contains(e.target) && !btn.contains(e.target)) close(true, true); };
      function place() {
        const r = btn.getBoundingClientRect(), pw = pane.offsetWidth, ph = pane.offsetHeight;
        // right edges lined up, below the chip; above it if there's no room below
        let left = Math.max(8, Math.min(window.innerWidth - pw - 8, r.right - pw));
        let top = r.bottom + 4;
        if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 4);
        pane.style.left = left + 'px'; pane.style.top = top + 'px';
      }
      function close(commit, afterClick) {
        if (!pane.isConnected) return;
        document.removeEventListener('pointerdown', outside, true);
        window.removeEventListener('keydown', esc, true);
        window.removeEventListener('resize', place);
        pane.remove();
        open = null;
        if (commit && cur !== start) {
          const v = cur;
          remember(v);
          if (afterClick) {
            let sent = false;
            const send = () => {
              if (sent) return;
              sent = true;
              document.removeEventListener('pointerup', later, true);
              document.removeEventListener('pointercancel', later, true);
              o.onChange && o.onChange(v);
            };
            // pointerup, then the click, are handled before this timeout runs
            const later = () => setTimeout(send, 0);
            document.addEventListener('pointerup', later, true);
            document.addEventListener('pointercancel', later, true);
            setTimeout(send, 1500); // in case the pointer never comes up here
          } else if (o.onChange) o.onChange(v);
        }
        else if (!commit && cur !== start) { value = start; paint(); o.onCancel ? o.onCancel() : o.onInput && o.onInput(start); }
        else if (o.onCancel) o.onCancel();
        if (document.activeElement === document.body || !document.activeElement) btn.focus();
      }
      document.body.appendChild(pane);
      drawCustom();
      mark();
      place();
      window.addEventListener('resize', place);
      document.addEventListener('pointerdown', outside, true);
      window.addEventListener('keydown', esc, true);
      open = { btn, close };
      (allSw.find((b) => b.classList.contains('on')) || pane).focus();
    }
    btn.setValue = (v) => { value = norm(v); paint(); };
    return btn;
  };
  CP.isOpen = () => !!open;
})();
