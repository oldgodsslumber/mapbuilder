/* A menu of pictures that opens over the tool bars and is picked from by click. The tool's button opens it and another press
 * closes it; a click elsewhere or Esc closes it too. Nothing opens by pointing.
 *
 *   MB.pickMenu(id, fill, cls, stand)  -> { open(), close(), toggle(), refill(), isOpen() }; fill() gives the menu's contents,
 *                               stand(el) puts it in its place (over the bars unless given)
 *   MB.pickMenu.place(el)       stands el over the bars, in the middle of them
 */
(function () {
  const MB = window.MB, U = MB.util, h = U.h, $ = (id) => document.getElementById(id);
  const over = () => ['subbar', 'tabstrip', 'toolbar'].map($).find((e) => e && !e.hidden && e.offsetHeight);
  const place = (el) => {
    const bar = over(); if (!bar) return; const r = bar.getBoundingClientRect(), t = $('toolbar').getBoundingClientRect(), w = el.offsetWidth, b = Math.round(window.innerHeight - r.top + 8);
    el.style.bottom = b + 'px'; el.style.setProperty('--room', Math.max(120, window.innerHeight - b - 60) + 'px');
    el.style.left = Math.round(U.clamp(t.left + t.width / 2 - w / 2, 12, Math.max(12, window.innerWidth - w - 12))) + 'px';
  };
  // (a press on the bars' own buttons is theirs to answer: it does not close the menu first)
  const theirs = (e) => !!(e.target.closest && e.target.closest('#toolbar, #tabstrip, .menu-chip'));
  MB.pickMenu = function (id, fill, cls, stand) {
    let menu = null; const M = {}, settle = () => { if (M.isOpen()) (stand || place)(menu); };
    M.isOpen = () => !!menu && !menu.hidden;
    M.refill = () => { if (M.isOpen()) { menu.replaceChildren(...fill().filter(Boolean)); settle(); requestAnimationFrame(settle); } }; // (again once the bars have been drawn afresh)
    M.open = () => {
      if (!MB.doc.world) return;
      if (!menu) { menu = h('div', { id, class: 'pick-menu' + (cls ? ' ' + cls : ''), hidden: true }); $('app').append(menu); }
      menu.hidden = false; M.refill(); setTimeout(settle, 60);
    };
    M.close = () => { if (menu) menu.hidden = true; };
    M.toggle = () => (M.isOpen() ? M.close() : M.open());
    window.addEventListener('pointerdown', (e) => { if (M.isOpen() && !menu.contains(e.target) && !theirs(e)) M.close(); }, true);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && M.isOpen()) { M.close(); e.stopPropagation(); } }, true);
    window.addEventListener('resize', settle);
    return M;
  };
  MB.pickMenu.place = place;
})();
