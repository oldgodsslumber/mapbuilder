/* A menu that opens over a toolbar button, picked from by click: a row of kinds along the bottom, and over it what the kind
 * holds. A click on the button opens it and another closes it; a click elsewhere or Esc closes it too. Nothing opens by pointing.
 *
 *   MB.pickMenu(id, fill)  -> { button(el), open(), close(), toggle(), refill(), isOpen() }; fill() gives the menu's contents
 */
(function () {
  const MB = window.MB, U = MB.util, h = U.h;
  MB.pickMenu = function (id, fill) {
    let btn = null, menu = null, find = null; const M = {};
    const place = () => {
      const r = btn.getBoundingClientRect(), w = menu.offsetWidth; menu.style.bottom = Math.round(window.innerHeight - r.top + 8) + 'px';
      menu.style.left = Math.round(U.clamp(r.left + r.width / 2 - w / 2, 12, Math.max(12, window.innerWidth - w - 12))) + 'px';
    };
    M.button = (el) => { if (typeof el === 'function') find = el; else btn = el; }; // (or a function finding it, when it comes and goes)
    M.isOpen = () => !!menu && !menu.hidden;
    M.refill = () => { if (M.isOpen()) { menu.replaceChildren(...fill().filter(Boolean)); place(); } };
    M.open = () => {
      if (find) btn = find(); if (!MB.doc.world || !btn) return;
      if (!menu) { menu = h('div', { id, class: 'pick-menu', hidden: true }); document.getElementById('app').append(menu); }
      menu.hidden = false; btn.classList.add('open'); M.refill();
    };
    M.close = () => { if (menu) menu.hidden = true; if (btn) btn.classList.remove('open'); };
    M.toggle = () => (M.isOpen() ? M.close() : M.open());
    window.addEventListener('pointerdown', (e) => { if (M.isOpen() && !menu.contains(e.target) && !(btn && btn.contains(e.target))) M.close(); }, true);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && M.isOpen()) { M.close(); e.stopPropagation(); } }, true);
    window.addEventListener('resize', () => { if (M.isOpen()) place(); });
    return M;
  };
})();
