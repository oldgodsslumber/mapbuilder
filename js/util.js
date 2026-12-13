// Small shared helpers. Everything hangs off the global MB namespace (classic scripts, no build step).
(function () {
  const MB = (window.MB = window.MB || {});
  const U = (MB.util = {});

  U.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  U.smoothstep = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)); // 0..1 eased at both ends
  U.r2 = (v) => Math.round(v * 100) / 100; // world coordinates are stored to the centimeter
  U.clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

  // Seeded PRNG: the same seed always gives the same sequence (browser and engine must agree).
  U.mulberry32 = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  U.emitter = function () {
    const map = {};
    return {
      on(evt, fn) {
        (map[evt] = map[evt] || []).push(fn);
      },
      off(evt, fn) {
        const list = map[evt];
        if (list) map[evt] = list.filter((f) => f !== fn);
      },
      emit(evt, arg) {
        const list = map[evt];
        if (list) for (const fn of list.slice()) fn(arg);
      },
    };
  };

  U.debounce = function (fn, ms) {
    let timer = null;
    const wrapped = function () {
      clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        fn();
      }, ms);
    };
    wrapped.flush = function () {
      if (timer) {
        clearTimeout(timer);
        timer = null;
        return fn();
      }
    };
    wrapped.cancel = function () {
      clearTimeout(timer);
      timer = null;
    };
    return wrapped;
  };

  // Tiny DOM builder: h('button', {class:'x', onclick: fn}, 'Label', childEl)
  U.h = function (tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) {
      for (const k in props) {
        const v = props[k];
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k === 'dataset') Object.assign(el.dataset, v);
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k in el) el[k] = v;
        else el.setAttribute(k, v);
      }
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
  };

  U.fmtLen = function (m) {
    const a = Math.abs(m);
    if (a >= 1000) return (m / 1000).toFixed(2) + ' km';
    if (a >= 100) return Math.round(m) + ' m';
    return m.toFixed(1) + ' m';
  };

  // Global event bus for editor-only state (selection, tool, hints). World edits go through MB.doc.
  MB.bus = U.emitter();
})();
