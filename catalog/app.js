// The catalog and the queue's page (catalog.bat). Everything on it is counted from the app's own code
// (tools/catalog-index.mjs); the queue is one file (tools/queue-store.mjs) that Claude reads and writes too.
import { KINDS, parse, kindOf } from './import.mjs';

const $ = (s) => document.querySelector(s), main = $('#main'), box = $('#box');
const h = (tag, o = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(o || {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (['value', 'checked', 'disabled', 'draggable', 'selected'].includes(k)) e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  e.append(...kids.flat(9).filter((x) => x != null && x !== false)); return e;
};
let sayT = 0; const say = (t, bad) => { const e = $('#said'); e.textContent = t; e.className = bad ? 'bad' : ''; clearTimeout(sayT); sayT = setTimeout(() => (e.textContent = ''), bad ? 12000 : 4000); };
window.addEventListener('unhandledrejection', (e) => say(String((e.reason && e.reason.message) || e.reason), true));
const api = async (u, o) => { let r; try { r = await fetch(u, o); } catch { throw new Error('The catalog window was closed. Start catalog.bat again.'); } const x = await r.json(); if (!r.ok) throw new Error(x.error || 'That did not work'); return x; };
const pct = (v) => (v <= 0 ? '0' : v < 0.095 ? (v * 100).toFixed(1) : Math.round(v * 100) + ''), plural = (n, w) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`;
const STATE = { idea: 'Idea', ready: 'Ready', working: 'Working', look: 'Needs your look', done: 'Done' };

let X = null, Q = { rev: -1, items: [] }, tab = 'queue', byId = {};
const TABS = { queue: 'Queue', have: 'Everything we have', regions: 'Regions', names: 'Names' };
const go = (t, sub) => { tab = t; location.hash = t; if (sub) Object.assign(have, sub); draw(); };
const tabs = () => { const look = Q.items.filter((x) => x.state === 'look').length; $('#tabs').replaceChildren(...Object.entries(TABS).map(([k, v]) => h('button', { role: 'tab', 'aria-selected': String(tab === k), onclick: () => go(k) }, v, k === 'queue' && look ? h('b', { class: 'warm' }, ` ${look}`) : null))); };
const draw = () => { tabs(); if (tab !== 'have') parkView(); ({ queue: drawQueue, have: drawHave, regions: drawRegions, names: drawNames })[tab](); };

// ---- the queue --------------------------------------------------------------------------------------------
const qv = { state: 'open', group: 'none', kind: '', text: '', on: null };
const change = async (op) => { const r = await api('/api/queue', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(op) }); Q = r.queue; tabs(); if (tab === 'queue') drawQueue(); return r.got; };
const regionName = (id) => (id === 'us' ? 'All US' : id === 'jp' ? 'All Japan' : (X.packs.find((p) => p.id === id) || { name: id }).name);
const addTo = async (it, quiet) => { const got = await change({ do: 'add', item: it }); say(`Added to the queue: ${it.title}`); if (!quiet) { qv.on = got[0]; qv.state = 'open'; } return got[0]; };
const queued = (about) => Q.items.find((x) => x.about === about && x.state !== 'done');
const addButton = (about, title, kind, notes, regions) => { const q = queued(about); return q ? h('button', { onclick: () => { qv.on = q.id; go('queue'); } }, 'In the queue: open it') : h('button', { onclick: async () => { await addTo({ title, kind, notes: notes || '', about, regions: regions || [] }, true); draw(); } }, 'Add to queue'); };
const showPic = (src) => { box.className = 'pic'; box.replaceChildren(h('img', { src, alt: '' }), h('div', { class: 'row' }, h('button', { onclick: () => box.close() }, 'Close'))); box.showModal(); };
const pics = (l) => l.length ? h('div', { class: 'pics' }, l.map((n) => h('img', { src: '/pics/' + n, alt: 'Picture', onclick: () => showPic('/pics/' + n) }))) : null;
const upload = async (files) => { const out = []; for (const f of files) if (/^image\/(png|jpeg|webp)$/.test(f.type)) out.push((await api('/api/pic', { method: 'POST', headers: { 'Content-Type': f.type }, body: f })).name); if (!out.length) throw new Error('Only PNG, JPG and WebP pictures'); return out; };
let dragged = null;
// what is being typed is kept through a redraw (Claude's changes come in while the page is open)
const typed = {}; const keepText = (key, el) => { if (typed[key] != null) el.value = typed[key]; el.dataset.key = key; el.addEventListener('input', () => (typed[key] = el.value)); return el; };

function drawQueue() {
  const at = document.activeElement, focus = at && at.dataset && at.dataset.key, sel = focus ? [at.selectionStart, at.selectionEnd] : null, top = [...main.querySelectorAll('.scroll, .side .pad')].map((e) => e.scrollTop);
  const n = (s) => Q.items.filter((x) => x.state === s).length, open = Q.items.filter((x) => x.state !== 'done').length;
  const shown = Q.items.filter((x) => (qv.state === 'all' || (qv.state === 'open' ? x.state !== 'done' : x.state === qv.state)) && (!qv.kind || x.kind === qv.kind) && (!qv.text || (x.title + ' ' + x.notes).toLowerCase().includes(qv.text.toLowerCase())));
  const st = (k, label, count) => h('button', { 'aria-pressed': String(qv.state === k), class: k, onclick: () => { qv.state = k; drawQueue(); } }, label, h('b', {}, String(count)));
  const search = h('input', { type: 'search', placeholder: 'Find in the queue', 'aria-label': 'Find in the queue', value: qv.text, oninput: (e) => { qv.text = e.target.value; drawQueue(); } }); search.dataset.key = 'find';
  const quick = keepText('quick', h('input', { placeholder: 'Add something and press Enter', 'aria-label': 'Add something', style: 'width:280px', onkeydown: async (e) => { const t = e.target.value.trim(); if (e.key !== 'Enter' || !t) return; typed.quick = ''; e.target.value = ''; await addTo({ title: t, kind: kindOf(t) || 'Other' }); } }));
  const row = (x) => h('div', {
    class: 'item' + (qv.on === x.id ? ' on' : ''), draggable: true, tabindex: '0', 'data-id': x.id, onclick: () => { qv.on = x.id; drawQueue(); }, onkeydown: (e) => { if (e.key === 'Enter' && e.target === e.currentTarget) { qv.on = x.id; drawQueue(); } },
    ondragstart: (e) => { dragged = x.id; e.dataTransfer.effectAllowed = 'move'; e.currentTarget.classList.add('moving'); }, ondragend: (e) => { dragged = null; e.currentTarget.classList.remove('moving'); if (late) { late = false; drawQueue(); } },
    ondragover: (e) => { if (dragged && dragged !== x.id) { e.preventDefault(); e.currentTarget.classList.add('over'); } }, ondragleave: (e) => e.currentTarget.classList.remove('over'), ondrop: async (e) => { e.preventDefault(); const id = dragged; dragged = null; if (id && id !== x.id) await change({ do: 'move', id, before: x.id }); },
  }, h('span', { class: 'grip', title: 'Drag to reorder' }, '⠿'), h('span', { class: 't' }, x.title, ' ', h('small', {}, x.kind, x.regions.length ? ' · ' + x.regions.map(regionName).join(', ') : '')), h('small', {}, x.auto ? "won't wait for you" : ''), h('span', { class: 'state ' + x.state }, STATE[x.state]));
  const groups = new Map(); for (const x of shown) for (const g of qv.group === 'region' ? (x.regions.length ? x.regions.map(regionName) : ['Any region']) : qv.group === 'kind' ? [x.kind] : ['']) { if (!groups.has(g)) groups.set(g, []); groups.get(g).push(x); }
  const it = Q.items.find((x) => x.id === qv.on);
  main.replaceChildren(h('div', { class: 'list' },
    h('div', { class: 'bar' }, h('div', { class: 'states' }, st('open', 'All open', open), st('look', 'Needs your look', n('look')), st('working', 'Working', n('working')), st('ready', 'Ready', n('ready')), st('idea', 'Ideas', n('idea')), st('done', 'Done', n('done'))),
      h('button', { class: 'push', onclick: paste }, 'Paste a list')),
    h('div', { class: 'bar' }, quick, search, h('select', { 'aria-label': 'Kind', onchange: (e) => { qv.kind = e.target.value; drawQueue(); } }, h('option', { value: '' }, 'Every kind'), KINDS.map((k) => h('option', { value: k, selected: qv.kind === k }, k))),
      h('select', { 'aria-label': 'Group', onchange: (e) => { qv.group = e.target.value; drawQueue(); } }, [['none', 'In order'], ['region', 'By region'], ['kind', 'By kind']].map(([k, l]) => h('option', { value: k, selected: qv.group === k }, l))),
      shown.some((x) => x.state === 'idea') && (qv.text || qv.kind || qv.state === 'idea') ? h('button', { onclick: () => change({ do: 'many', ids: shown.filter((x) => x.state === 'idea').map((x) => x.id), to: { state: 'ready' } }) }, `Mark these ${shown.filter((x) => x.state === 'idea').length} Ready`) : null),
    h('div', { class: 'scroll' }, shown.length ? [...groups].map(([g, l]) => [g ? h('div', { class: 'group' }, `${g} (${l.length})`) : h('div', { style: 'height:10px' }), l.map(row)]) : h('p', { class: 'wait', style: 'text-align:center' }, Q.items.length ? 'Nothing here.' : 'Nothing in the queue yet. Paste your list to start.'))),
  ...(it ? [detail(it)] : []));
  [...main.querySelectorAll('.scroll, .side .pad')].forEach((e, i) => (e.scrollTop = top[i] || 0));
  if (focus) { const e = main.querySelector(`[data-key="${focus}"]`); if (e) { e.focus(); try { e.setSelectionRange(...sel); } catch { /* not a text box */ } } }
}
function detail(x) {
  const set = (to) => change({ do: 'set', id: x.id, to }), about = x.about && byId[x.about], shot = [];
  const words = keepText('say' + x.id, h('textarea', { rows: '3', placeholder: x.state === 'look' ? 'What should change?' : 'Say something about it', 'aria-label': 'Comment' }));
  const file = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', multiple: true, 'aria-label': 'Pictures' });
  const send = async (state, extra) => { const text = [extra, words.value.trim()].filter(Boolean).join(' '), p = [...shot, ...(file.files.length ? await upload(file.files) : [])]; if (!text && !p.length) return say('Write something first', true); typed['say' + x.id] = null; await change({ do: 'say', id: x.id, text, pics: p, state }); if (state === 'ready') await change({ do: 'move', id: x.id, before: (Q.items.find((q) => q.id !== x.id) || { id: null }).id }); };
  words.addEventListener('paste', async (e) => { const l = [...e.clipboardData.files]; if (!l.length) return; e.preventDefault(); shot.push(...await upload(l)); say(`${plural(shot.length, 'picture')} will go with your comment`); });
  const title = keepText('title' + x.id, h('input', { value: x.title, 'aria-label': 'Name', style: 'width:100%;font-size:17px', onchange: (e) => { typed['title' + x.id] = null; set({ title: e.target.value }); } }));
  const notes = keepText('notes' + x.id, h('textarea', { rows: String(Math.min(16, Math.max(3, x.notes.split('\n').length + 1))), 'aria-label': 'Notes', placeholder: 'Notes', onchange: (e) => { typed['notes' + x.id] = null; set({ notes: e.target.value }); } }, x.notes));
  return h('aside', { class: 'side' }, h('div', { class: 'pad' },
    h('div', { class: 'row', style: 'margin-top:0' }, title),
    h('div', { class: 'row' }, h('select', { 'aria-label': 'State', onchange: (e) => set({ state: e.target.value }) }, Object.entries(STATE).map(([k, l]) => h('option', { value: k, selected: x.state === k }, l))),
      h('select', { 'aria-label': 'Kind', onchange: (e) => set({ kind: e.target.value }) }, KINDS.map((k) => h('option', { value: k, selected: x.kind === k }, k))),
      h('button', { onclick: () => change({ do: 'move', id: x.id, before: (Q.items.find((q) => q.id !== x.id) || { id: null }).id }) }, 'Move to the top'),
      h('button', { class: 'quiet', onclick: async () => { if (confirm(`Take "${x.title}" off the queue?`)) { qv.on = null; await change({ do: 'remove', id: x.id }); } } }, 'Remove'), h('button', { class: 'quiet', style: 'margin-left:auto', onclick: () => { qv.on = null; drawQueue(); } }, 'Close')),
    h('div', { class: 'row' }, h('select', { 'aria-label': 'Add a region', onchange: (e) => { if (e.target.value) set({ regions: [...x.regions, e.target.value] }); } }, h('option', { value: '' }, x.regions.length ? 'Add a region' : 'Any region'), [['us', 'All US'], ['jp', 'All Japan'], ...X.packs.map((p) => [p.id, p.name])].filter(([k]) => !x.regions.includes(k)).map(([k, l]) => h('option', { value: k }, l))), x.regions.map((r) => h('button', { class: 'chip on', title: 'Remove', onclick: () => set({ regions: x.regions.filter((q) => q !== r) }) }, regionName(r) + ' ×'))),
    h('label', { class: 'tick' }, h('input', { type: 'checkbox', checked: x.auto, onchange: (e) => set({ auto: e.target.checked }) }), "Don't wait for me: finish it without my look"),
    about ? h('div', { class: 'row' }, h('span', { class: 'dim' }, 'About'), h('button', { class: 'chip', onclick: () => openThing(x.about) }, about.label)) : null,
    h('h3', {}, 'Notes'), notes, pics(x.pics),
    x.talk.length ? h('h3', {}, 'Plans and comments') : null,
    x.talk.map((t) => h('div', { class: 'talk ' + t.by }, h('div', { class: 'dim' }, `${t.by === 'claude' ? 'Claude' : 'You'}, ${new Date(t.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`), t.text, pics(t.pics))),
    h('h3', {}, x.state === 'look' ? 'Your answer' : 'Comment'), words, h('div', { class: 'row' }, file,
      x.state === 'look' ? [h('button', { class: 'good', onclick: () => send('ready', 'Approved, go ahead.') }, 'Looks good, go ahead'), h('button', { onclick: () => send('ready') }, 'Send changes')] : h('button', { onclick: () => send() }, 'Send'))));
}
function paste() {
  box.className = ''; const area = keepText('paste', h('textarea', { rows: '16', placeholder: 'Paste your whole notes file. One spot per line; headings, bullets and check marks are fine.', 'aria-label': 'Your list' }));
  const read = () => {
    const l = parse(area.value, X.have, Q.items.map((x) => x.title)); if (!l.length) return say('Nothing to read yet', true);
    const isHave = (x) => x.match && x.match.sure && !x.match.outside; for (const x of l) x.put = !x.done && !x.twice && !isHave(x);
    const count = h('span', {}), told = () => (count.textContent = `${l.filter((x) => x.put).length} of ${l.length} ticked`); told();
    const state = h('select', { 'aria-label': 'Add them as' }, h('option', { value: 'idea' }, 'as Ideas'), h('option', { value: 'ready' }, 'as Ready to build'));
    box.replaceChildren(h('h2', { style: 'margin:0 0 6px' }, 'This is how I read it'), h('p', { class: 'dim', style: 'margin:0 0 10px' }, 'Untick what you don’t want. Fix a kind or a name if I guessed wrong.'),
      h('div', { style: 'max-height:58vh;overflow:auto' }, h('table', {}, h('thead', {}, h('tr', {}, ['', 'Name', 'Kind', 'Notes', 'Already there?'].map((t) => h('th', {}, t)))), h('tbody', {}, l.map((x) => h('tr', {},
        h('td', {}, h('input', { type: 'checkbox', checked: x.put, 'aria-label': `Add ${x.title}`, onchange: (e) => { x.put = e.target.checked; told(); } })), h('td', {}, h('input', { value: x.title, 'aria-label': 'Name', oninput: (e) => (x.title = e.target.value) })),
        h('td', {}, h('select', { 'aria-label': 'Kind', onchange: (e) => (x.kind = e.target.value) }, KINDS.map((k) => h('option', { value: k, selected: x.kind === k }, k)))), h('td', { class: 'dim' }, x.notes),
        h('td', { class: x.twice || isHave(x) ? 'warm' : 'dim' }, [x.done ? 'You ticked it off' : null, x.twice ? 'Already on the queue or above' : null, x.match ? (x.match.outside ? 'Outside only, no rooms: ' : x.match.sure ? 'We have: ' : 'Maybe we have: ') + x.match.label : null].filter(Boolean).join('. '))))))),
      h('div', { class: 'row' }, h('button', { class: 'main', onclick: async () => { const items = l.filter((x) => x.put && x.title.trim()).map((x) => ({ title: x.title, notes: x.notes, kind: x.kind, state: state.value })); if (!items.length) return say('Nothing is ticked', true); await change({ do: 'add', items }); typed.paste = null; box.close(); say(`${plural(items.length, 'thing')} added to the queue`); } }, 'Add the ticked ones'), state, count, h('button', { class: 'quiet', onclick: paste }, 'Back')));
  };
  box.replaceChildren(h('h2', { style: 'margin:0 0 10px' }, 'Paste a list'), area, h('div', { class: 'row' }, h('button', { class: 'main', onclick: read }, 'Read it'), h('button', { class: 'quiet', onclick: () => box.close() }, 'Cancel')));
  if (!box.open) box.showModal(); area.focus();
}

// ---- everything we have -----------------------------------------------------------------------------------
const have = { part: 'places', text: '', group: '', on: null, seed: 1, look: 'urban', at: 0.5, layout: '', thin: false, max: 120 };
const PARTS = { places: 'Places', areas: 'Areas', pieces: 'Furniture' };
const TRADE = { inner: 'Rooms inside other buildings', bar: 'Bars and nightlife', shop: 'Shops', cafe: 'Cafes', restaurant: 'Restaurants', office: 'Offices', salon: 'Salons and spas', works: 'Industrial', bank: 'Banks', laundromat: 'Laundry', bigbox: 'Big stores', civic: 'Civic', hall: 'Halls', gaming: 'Gaming' };
const isJP = (l) => /^(jp|okinawa|onsen)/.test(l);
const lookName = (l) => { const p = X.looks[l].packs.map((id) => X.packs.find((q) => q.id === id).name); return { colonial: 'Colonial', nautical: 'Coastal New England', urban: 'Big city', vintage: 'Old neighborhoods', suburban: 'Suburbs', farm: 'Farm country', gulf: 'Gulf and New Orleans', lodge: 'Mountain and Northwest', southwest: 'Southwest', vegas: 'Las Vegas Strip', socal: 'Southern California', tropical: 'Hawaii', 'jp-urban': 'Tokyo', 'jp-old': 'Old Japan', okinawa: 'Okinawa', 'jp-snow': 'Snow country', onsen: 'Hot springs' }[l] || p[0]; };
const openThing = (id) => { const [p] = id.split('|'); go('have', { part: p, on: id, text: '', group: '', thin: false, seed: 1, layout: '' }); };
const key = (part, x) => `${part}|${x.id}`;
const thinOf = (part, x) => (part === 'pieces' ? x.family && x.looks <= 2 : part === 'areas' ? x.where === 'inside' && x.layouts.length < 2 : !x.inner && x.areas.length < 7);

function drawHave() {
  const l = X[have.part], groupOf = (x) => (have.part === 'places' ? TRADE[x.trade] || x.trade : x.group), groups = [...new Set(l.map(groupOf))].sort();
  const shown = l.filter((x) => (!have.group || groupOf(x) === have.group) && (!have.thin || thinOf(have.part, x)) && (!have.text || x.label.toLowerCase().includes(have.text.toLowerCase()) || x.id.includes(have.text.toLowerCase())));
  const old = document.getElementById('three'), top = (main.querySelector('.scroll') || {}).scrollTop || 0, act = document.activeElement && document.activeElement.id;
  const card = (x) => {
    const id = key(have.part, x), small = have.part === 'pieces' ? [x.looks ? (x.looks >= X.rolls - 1 ? 'many looks' : plural(x.looks, 'look')) : 'not built', x.places.length ? `used in ${x.places.length}` : x.alone ? 'homes and extras' : ''] : have.part === 'areas' ? [plural(Math.max(1, x.layouts.length), 'layout'), x.where === 'inside' ? `used in ${x.places.length}` : ''] : [plural(x.areas.length, 'area'), sizeText(x)];
    return h('button', { class: 'card' + (have.on === id ? ' on' : ''), onclick: () => { Object.assign(have, { on: id, seed: 1, layout: '' }); drawHave(); } }, have.part === 'pieces' ? h('div', { class: 'pic', 'data-thumb': x.id }) : null, h('div', { class: 'in' }, x.label, h('small', { class: thinOf(have.part, x) ? 'warm' : '' }, small.filter(Boolean).join(' · '))));
  };
  const c = X.counts, thin = l.filter((x) => thinOf(have.part, x)).length;
  const left = h('div', { class: 'list' },
    h('div', { class: 'bar' }, h('div', { class: 'states' }, Object.entries(PARTS).map(([k, t]) => h('button', { 'aria-pressed': String(have.part === k), onclick: () => { Object.assign(have, { part: k, group: '', max: 120, on: null, thin: false }); drawHave(); } }, t, h('b', {}, X[k].length.toLocaleString('en-US'))))), h('span', { class: 'dim push' }, { places: `${c.open} with a street door, ${c.inner} inside other buildings`, areas: `${c.layouts.toLocaleString('en-US')} layouts in all`, pieces: `made by ${c.families} builders` }[have.part])),
    h('div', { class: 'bar' }, h('input', { id: 'hfind', type: 'search', placeholder: 'Find', 'aria-label': 'Find', value: have.text, oninput: (e) => { have.text = e.target.value; have.max = 120; drawHave(); } }), h('select', { 'aria-label': 'Group', onchange: (e) => { have.group = e.target.value; have.max = 120; drawHave(); } }, h('option', { value: '' }, 'All groups'), groups.map((g) => h('option', { value: g, selected: have.group === g }, `${g} (${l.filter((x) => groupOf(x) === g).length})`))),
      h('button', { class: have.thin ? 'chip on' : 'chip', 'aria-pressed': String(have.thin), title: { pieces: 'Furniture with only one or two looks', areas: 'Areas with one layout', places: 'Places with a street door and six areas or fewer' }[have.part], onclick: () => { have.thin = !have.thin; drawHave(); } }, `Thin spots (${thin})`), h('span', { class: 'dim' }, `${shown.length} shown`)),
    h('div', { class: 'scroll', style: 'padding-top:12px' }, h('div', { class: 'cards' }, shown.slice(0, have.max).map(card)), shown.length > have.max ? h('div', { class: 'row' }, h('button', { onclick: () => { have.max += 240; drawHave(); } }, `Show more (${shown.length - have.max} left)`)) : null));
  const x = have.on && byId[have.on]; let side = main.querySelector('.side.v');
  if (side && old && x) { main.querySelector('.list').replaceWith(left); side.querySelector('.pad').replaceWith(info(x)); }
  else { const v = x ? viewer() : null; main.replaceChildren(left, ...(x ? [side = h('aside', { class: 'side v' }, v, info(x))] : [])); if (!x) parkView(); }
  main.querySelector('.scroll').scrollTop = top; if (act) { const e = document.getElementById(act); if (e) { e.focus(); if (e.value) e.setSelectionRange(e.value.length, e.value.length); } }
  if (x) show3d(x); thumbs();
}
const sizeText = (x) => { const s = Array.isArray(x.size) ? x.size : (x.size || {}).us || (x.size || {}).jp; return s ? `${Math.round(s[0] * 10.764 / 10) * 10}–${(Math.round(s[1] * 10.764 / 10) * 10).toLocaleString('en-US')} sq ft` : ''; };
function info(x) {
  const [part] = have.on.split('|'), places = (l) => h('div', { class: 'chips' }, l.map((id) => h('button', { class: 'chip', onclick: () => openThing('places|' + id) }, byId['places|' + id].label))), link = (p, id) => (byId[`${p}|${id}`] ? h('button', { class: 'chip', onclick: () => openThing(`${p}|${id}`) }, byId[`${p}|${id}`].label) : h('span', { class: 'chip' }, id));
  const step = (d) => { have.seed = Math.max(1, have.seed + d); drawHave(); }, steps = h('div', { class: 'row' }, h('button', { onclick: () => step(-1), disabled: have.seed < 2 }, 'Previous'), h('button', { class: 'main', onclick: () => step(1) }, 'Roll another'), h('span', { class: 'dim', id: 'told' }));
  const looks = (allow) => h('select', { 'aria-label': 'Region', onchange: (e) => { have.look = e.target.value; drawHave(); } }, Object.keys(X.looks).filter(allow).map((k) => h('option', { value: k, selected: have.look === k }, lookName(k))));
  if (part === 'pieces') return h('div', { class: 'pad' }, h('h2', {}, x.label), h('div', { class: 'dim' }, `${x.group}. Rolled ${X.rolls} times it came out ${x.looks} different ways${x.looks >= X.rolls - 1 ? ' or more' : ''}, before colors and sizes.`), x.family ? steps : null,
    h('div', { class: 'row' }, addButton(have.on, `More kinds of ${x.label.toLowerCase()}`, 'Furniture', `Today it comes out ${x.looks} different ways.`)), h('div', { id: 'vars' }),
    x.areas.length ? [h('h3', {}, `Areas that use it (${x.areas.length})`), h('div', { class: 'chips' }, x.areas.map((a) => link('areas', a)))] : null, x.places.length ? [h('h3', {}, `Places it can be in (${x.places.length})`), places(x.places)] : x.alone ? h('p', { class: 'dim' }, 'Used by the home builder or as part of other pieces.') : null);
  if (part === 'areas') {
    const inside = x.where === 'inside'; if (!inside || !x.places.length) return h('div', { class: 'pad' }, h('h2', {}, x.label), h('div', { class: 'dim' }, inside ? 'No place uses it yet.' : `${x.group}. ${x.rule ? 'Rule: ' + x.rule + '.' : ''} It is carved on the lot, so see it on a map.`), h('div', { class: 'row' }, addButton(have.on, `${x.label}: more ways to lay it out`, 'Room')));
    return h('div', { class: 'pad' }, h('h2', {}, x.label), h('div', { class: 'dim' }, `${plural(Math.max(1, x.layouts.length), 'layout')}. Shown in a real place that has it, outlined.`), steps,
      h('div', { class: 'row' }, h('div', { class: 'chips' }, [['', 'Any layout'], ...x.layouts.map((q) => [q, q])].map(([v, t]) => h('button', { class: 'chip' + (have.layout === v ? ' on' : ''), onclick: () => { have.layout = v; have.seed = 1; drawHave(); } }, t)))), h('div', { class: 'row' }, looks(() => true), addButton(have.on, `${x.label}: more layouts`, 'Room', `Today: ${x.layouts.join(', ')}.`)),
      h('h3', {}, 'Always has'), h('div', { class: 'chips' }, x.needs.length ? x.needs.map((o) => link('pieces', o)) : h('span', { class: 'dim' }, 'nothing fixed')), x.may.length ? [h('h3', {}, 'May have'), h('div', { class: 'chips' }, x.may.map((o) => link('pieces', o)))] : null, h('h3', {}, `Places that use it (${x.places.length})`), places(x.places));
  }
  const ok = (l) => (isJP(l) ? !!(x.size || {}).jp : !!(x.size || {}).us); if (!ok(have.look)) have.look = ok('urban') ? 'urban' : 'jp-urban';
  const odd = X.odds[x.trade], sum = (l) => odd.reduce((s, q) => s + q.w[l], 0), mine = odd && odd.find((q) => q.kind === x.key || q.place === x.id);
  return h('div', { class: 'pad' }, h('h2', {}, x.label), h('div', { class: 'dim' }, `${TRADE[x.trade] || x.trade}. ${sizeText(x)}. ${x.areas.filter((a) => a.must).length} areas it always has, ${x.may} it may have.`), steps,
    h('div', { class: 'row' }, looks(ok), h('select', { 'aria-label': 'Size', onchange: (e) => { have.at = +e.target.value; drawHave(); } }, [[0, 'Smallest'], [0.25, 'Small'], [0.5, 'Medium'], [1, 'Largest']].map(([v, t]) => h('option', { value: v, selected: have.at === v }, t))), addButton(have.on, `${x.label}: change something`, 'Room')),
    h('h3', {}, `Areas (${x.areas.length})`), h('div', { class: 'chips' }, x.areas.map((a) => h('button', { class: 'chip', onclick: () => openThing('areas|inside:' + a.type), title: a.must ? 'Always there' : 'Sometimes there' }, (byId['areas|inside:' + a.type] || { label: a.type }).label, a.must ? '' : ` ${a.odds == null ? '' : Math.round(a.odds * 100) + '%'}`))),
    x.signs.length ? [h('h3', {}, 'Words on its sign'), h('div', { class: 'chips' }, x.signs.map((s) => h('span', { class: 'chip' }, s)))] : null,
    mine ? [h('h3', {}, `How often, out of ${(TRADE[x.trade] || x.trade).toLowerCase()}`), h('div', { class: 'chips' }, Object.keys(X.looks).filter((l) => mine.w[l] > 0).map((l) => h('span', { class: 'chip' }, `${lookName(l)} ${pct(mine.w[l] / sum(l))}%`)))] : !x.inner && x.was ? [h('h3', {}, 'How often'), h('div', { class: 'dim' }, 'It is never rolled by chance. It comes up where a region’s buildings name this business (Regions, then a pack, then “Businesses in them”).')] : null);
}
// the 3D window: one, kept while you move about
let frame = null, holder = null, view3 = null;
const viewer = () => {
  if (!holder) { frame = h('iframe', { src: '/furniture.html?embed=1', title: '3D view' }); holder = h('div', { id: 'three' }, frame, h('div', { class: 'msg' }, 'Loading the 3D view…')); view3 = new Promise((ok) => { frame.addEventListener('load', () => { const w = frame.contentWindow, look = () => (w.catalogView ? ok(w.catalogView) : setTimeout(look, 60)); look(); }); }); }
  return holder;
};
const parkView = () => { holder = null; frame = null; view3 = null; shownKey = ''; };
const msg = (t) => { if (holder) { const m = holder.querySelector('.msg'); m.textContent = t; m.hidden = !t; } };
let shownKey = '', turn = 0;
async function show3d(x) {
  const [part] = have.on.split('|'), k = [have.on, have.seed, part === 'pieces' ? '' : have.look, part === 'places' ? have.at : '', have.layout].join('~'); if (k === shownKey) return tell(lastTold);
  const same = shownKey.split('~')[0] === have.on; shownKey = k; const me = ++turn; msg('Building it…'); tell(''); const v = await view3; await new Promise((ok) => setTimeout(ok, 20)); if (me !== turn) return;
  try {
    if (part === 'pieces') {
      const f = x.from.us || x.from.jp; if (!f) { v.clear(); return msg('Not built yet'); }
      const o = { family: f.family, styles: f.styles, fix: f.fix, vars: v.variations(f) }, one = o.vars[(have.seed - 1) % o.vars.length], r = v.piece({ family: f.family, styles: f.styles, fix: f.fix, seed: have.seed <= o.vars.length ? one.seed : 200 + have.seed, keep: same });
      msg('Drag to turn, right-drag to slide, wheel to zoom'); tell(`${have.seed <= o.vars.length ? `Look ${have.seed} of ${o.vars.length}${o.vars.length > 23 ? '+' : ''}` : 'A look seen before, new colors and size'}. ${r.size.map((m) => (m * 3.2808).toFixed(1)).join(' × ')} ft`);
      const same2 = Object.keys(one.slots).filter((s) => new Set(o.vars.map((q) => q.slots[s])).size > 1), e = document.getElementById('vars'); if (e) e.replaceChildren(h('h3', {}, 'What changes'), same2.length ? h('div', { class: 'chips' }, same2.map((s) => h('span', { class: 'chip' }, `${s}: ${[...new Set(o.vars.map((q) => q.slots[s]))].filter((q) => q !== 'none').length}`))) : h('span', { class: 'warm' }, 'Only its colors and size'));
    } else if (part === 'areas') {
      if (x.where !== 'inside' || !x.places.length) { v.clear(); return msg('Carved on the lot: nothing to show here yet'); }
      const r = await v.area({ type: x.type, layout: have.layout, places: x.places, look: have.look, seed: have.seed, keep: same }); if (me !== turn) return;
      if (!r.found) { v.clear(); return msg(have.layout ? 'That layout did not come up in 60 tries' : 'It did not come up in 60 tries'); }
      msg('Drag to turn, right-drag to slide, wheel to zoom'); tell(`${r.layout || 'One layout'}, in a ${byId['places|' + r.place].label.toLowerCase()}, ${r.size.map((m) => Math.round(m * 3.2808)).join(' × ')} ft`);
    } else { const r = v.venue({ id: x.id, look: have.look, seed: have.seed, at: have.at, keep: same }); msg('Drag to turn, right-drag to slide, wheel to zoom'); tell(`${Math.round(r.W * 3.2808)} × ${Math.round(r.D * 3.2808)} ft, ${r.areas.length} areas, ${r.pieces} pieces`); }
  } catch (e) { msg('It could not be built: ' + e.message); console.error(e); }
}
let lastTold = ''; const tell = (t) => { lastTold = t; const e = document.getElementById('told'); if (e) e.textContent = t; };
// the little pictures: made once by a hidden 3D window, kept by the server while the furniture is the same
const thumb = { have: null, want: [], busy: false, frame: null };
const hash8 = (s) => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return (a >>> 0).toString(16).padStart(8, '0'); };
let seen = null;
function thumbs() {
  if (seen) seen.disconnect(); if (have.part !== 'pieces') return;
  seen = new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { const id = e.target.dataset.thumb, k = `${X.art}-${hash8(id)}`; seen.unobserve(e.target); if (thumb.have.has(k)) e.target.style.backgroundImage = `url(/thumbs/${k}.webp)`; else if (byId['pieces|' + id].family) thumb.want.push(id); } makeThumbs(); }, { root: main.querySelector('.scroll'), rootMargin: '300px' });
  for (const e of main.querySelectorAll('[data-thumb]')) seen.observe(e);
}
async function makeThumbs() {
  if (thumb.busy || !thumb.want.length) return; thumb.busy = true;
  try {
    if (!thumb.frame) { const f = h('iframe', { src: '/furniture.html?embed=1', 'aria-hidden': 'true', tabindex: '-1', style: 'position:fixed;left:-2000px;width:240px;height:180px;border:0' }); document.body.append(f); thumb.frame = new Promise((ok) => f.addEventListener('load', () => { const look = () => (f.contentWindow.catalogView ? ok(f.contentWindow.catalogView) : setTimeout(look, 60)); look(); })); }
    const v = await thumb.frame;
    while (thumb.want.length) {
      const id = thumb.want.shift(), el = main.querySelector(`[data-thumb="${CSS.escape(id)}"]`); if (!el) continue; const x = byId['pieces|' + id], f = x.from.us || x.from.jp, k = `${X.art}-${hash8(id)}`;
      try { const url = v.snap({ family: f.family, styles: f.styles, fix: f.fix, seed: 1 }); el.style.backgroundImage = `url(${url})`; const b = await (await fetch(url)).blob(); await api('/api/thumb?key=' + k, { method: 'POST', headers: { 'Content-Type': 'image/webp' }, body: b }); thumb.have.add(k); } catch (e) { console.warn(id, e.message); }
      await new Promise((ok) => setTimeout(ok));
    }
  } finally { thumb.busy = false; }
}

// ---- changing the odds and the names ------------------------------------------------------------------------
// E: all that differs from the code, as it will be saved (tools/edits-store.mjs); a save is for new buildings alone
let E = { odds: {}, names: {} }, dirty = false;
const wasOf = (q, l) => (q.was && q.was[l] != null ? q.was[l] : q.w[l]);
const touch = (again) => { dirty = true; again(); };
const saveBar = () => (dirty ? [h('button', { class: 'main', onclick: async () => {
  // (what is changed while it saves is kept for the next save)
  const body = JSON.stringify(E); dirty = false; draw();
  try { await api('/api/edits', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body }); } catch (e) { dirty = true; draw(); throw e; }
  X.edits = JSON.parse(body); say('Saved. New places will use it; what is on your maps stays as it is.'); } }, 'Save changes'), h('button', { class: 'quiet', onclick: async () => { await fresh(); draw(); } }, 'Undo them')] : null);
const fresh = async () => { X = await api('/api/index'); begin(); };
addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
// kind q's chance in look l made p (0 to 1), the others keeping their shares of the rest; null: as the code has it
const setOdds = (trade, q, l, p) => {
  const others = X.odds[trade].reduce((n, o) => n + (o === q ? 0 : o.w[l]), 0), base = wasOf(q, l); let w = p == null ? base : p <= 0 ? 0 : others > 0 ? (p / (1 - p)) * others : 1; w = +w.toFixed(4);
  q.was = q.was || {}; q.was[l] = base; q.w[l] = w; const t = (E.odds[trade] = E.odds[trade] || {}), at = (t[l] = t[l] || {});
  if (w === base) { delete q.was[l]; delete at[q.kind]; if (!Object.keys(at).length) delete t[l]; if (!Object.keys(t).length) delete E.odds[trade]; } else at[q.kind] = w;
};
const oddsCell = (td, trade, q, l, v) => {
  const i = h('input', { type: 'text', inputmode: 'decimal', value: v ? pct(v) : '0', 'aria-label': `${q.label}, ${lookName(l)}, chance in 100`, style: 'width:56px;padding:0 4px;text-align:right' }); let over = false;
  const end = (keep) => { if (over) return; over = true; const t = i.value.trim().replace('%', ''), n = +t; if (!keep || t === (v ? pct(v) : '0')) return drawRegions(); if (t && !(n >= 0 && n <= 95)) { say('A chance from 0 to 95, or empty for the usual one', true); return drawRegions(); } setOdds(trade, q, l, t ? n / 100 : null); touch(drawRegions); };
  i.addEventListener('blur', () => end(true)); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') end(true); if (e.key === 'Escape') end(false); }); td.replaceChildren(i); i.focus(); i.select();
};

// ---- the regions ------------------------------------------------------------------------------------------
const reg = { trade: 'shop', pack: '', zone: '' };
function drawRegions() {
  const looks = Object.keys(X.looks), top = (main.querySelector('.scroll') || {}).scrollTop || 0;
  const pack = X.packs.find((p) => p.id === reg.pack), left = (...k) => main.replaceChildren(h('div', { class: 'list' }, h('div', { class: 'bar' },
    h('select', { 'aria-label': 'Show', onchange: (e) => { reg.pack = e.target.value; drawRegions(); } }, h('option', { value: '' }, 'All regions side by side'), ['us', 'jp'].map((r) => h('optgroup', { label: r === 'us' ? 'US packs' : 'Japan packs' }, X.packs.filter((p) => p.region === r).map((p) => h('option', { value: p.id, selected: p.id === reg.pack }, p.name))))), k[0]), h('div', { class: 'scroll' }, k.slice(1))));
  if (!pack) {
    const l = X.odds[reg.trade].filter((q) => looks.some((k) => q.w[k] > 0) || (q.place && !byId['places|' + q.place].inner)), sum = Object.fromEntries(looks.map((k) => [k, l.reduce((s, q) => s + q.w[k], 0)]));
    left([h('select', { 'aria-label': 'Trade', onchange: (e) => { reg.trade = e.target.value; drawRegions(); } }, Object.keys(X.odds).map((t) => h('option', { value: t, selected: t === reg.trade }, TRADE[t] || t))), h('span', { class: 'dim' }, 'Chance in 100, when the space is big enough for all of them. Click a number to change it; empty it for the usual one.'), saveBar()],
      h('table', { class: 'grid' }, h('thead', {}, h('tr', {}, h('th', {}, 'Kind'), looks.map((k) => h('th', { title: X.looks[k].packs.map(regionName).join(', ') }, lookName(k))))), h('tbody', {}, [...l].sort((a, b) => a.label.localeCompare(b.label)).map((q) => h('tr', {}, h('td', {}, q.place ? h('button', { class: 'chip', onclick: () => openThing('places|' + q.place) }, q.label) : q.label), looks.map((k) => { const v = sum[k] ? q.w[k] / sum[k] : 0; const ch = q.was && q.was[k] != null; return h('td', { class: (v ? '' : 'zero') + (ch ? ' changed' : ''), style: v ? `background:rgba(90,170,255,${Math.min(0.5, v * 2.2).toFixed(2)})` : '' }, h('button', { class: 'cell', 'aria-label': `${q.label}, ${lookName(k)}: ${v ? pct(v) : 0} in 100${ch ? ', changed' : ''}`, onclick: (e) => oddsCell(e.currentTarget.parentNode, reg.trade, q, k, v) }, v ? pct(v) : '·')); }))))));
  } else {
    const zs = Object.keys(X.fills[pack.id] || {}).sort(), z = zs.includes(reg.zone) ? reg.zone : zs.find((q) => /^commercial/.test(q)) || zs[0], f = X.fills[pack.id][z], all = Object.values(f.types).reduce((a, b) => a + b, 0), ZN = (s) => { const [u, d] = s.split('/'); return `${u[0].toUpperCase()}${u.slice(1)}, ${d}`; };
    const l = pack.look, trades = {}; for (const [id, w] of Object.entries(f.types)) { const t = X.types[id], s = Object.values(t.trades).reduce((a, b) => a + b, 0); for (const [k, v] of Object.entries(t.trades)) trades[k] = (trades[k] || 0) + (w / all) * (v / s); } const share = Object.values(trades).reduce((a, b) => a + b, 0);
    left([h('select', { 'aria-label': 'Zone', onchange: (e) => { reg.zone = e.target.value; drawRegions(); } }, zs.map((q) => h('option', { value: q, selected: q === z }, ZN(q)))), h('span', { class: 'dim' }, f.own ? 'This pack has its own buildings here' : 'No buildings of its own here: the everyday ones are used'), queued('pack|' + pack.id) ? h('button', { onclick: () => { qv.on = queued('pack|' + pack.id).id; go('queue'); } }, 'In the queue: open it') : h('button', { onclick: async () => { await addTo({ title: `${pack.name}: `, kind: 'Region pack', regions: [pack.id], about: 'pack|' + pack.id }); go('queue'); } }, 'Add to queue')],
      h('h3', {}, 'Buildings that go up'), h('table', {}, h('thead', {}, h('tr', {}, ['Building', 'Chance'].map((t) => h('th', {}, t)))), h('tbody', {}, Object.entries(f.types).sort((a, b) => b[1] - a[1]).map(([id, w]) => h('tr', {}, h('td', {}, X.types[id].name), h('td', { class: 'n' }, pct(w / all) + '%'))))),
      share ? [h('h3', {}, 'Businesses in them'), h('div', { class: 'chips' }, Object.entries(trades).sort((a, b) => b[1] - a[1]).map(([k, v]) => h('span', { class: 'chip' }, `${k.replace('/', ': ')} ${pct(v / share)}%`)))] : null, h('p', { class: 'dim' }, `Which kind of shop, bar or restaurant comes up follows the "${lookName(l)}" column of the side-by-side table.`));
  }
  main.querySelector('.scroll').scrollTop = top;
}

// ---- the names --------------------------------------------------------------------------------------------
const nm = { text: '' };
function drawNames() {
  const N = X.names, en = E.names, own = en.owners || N.owners, plain = en.plain || N.plain, never = en.never || [], ew = en.words || {};
  const rows = [...X.places.filter((p) => p.signs.length && !p.inner).map((p) => ({ id: 'places|' + p.id, key: 'place:' + p.id, label: p.label, base: p.signs })), ...Object.entries(N.words).map(([k, w]) => ({ key: k, label: `${k[0].toUpperCase()}${k.slice(1)} (any shop of this trade)`, base: w }))].map((q) => Object.assign(q, { words: ew[q.key] || q.base }));
  // words typed with commas: those of the code again when emptied
  const editor = (el, l, base, put) => { const t = h('textarea', { rows: String(Math.min(8, 2 + Math.floor(l.join(', ').length / 60))), 'aria-label': 'Words, with commas between' }, l.join(', ')); let over = false; const end = (keep) => { if (over) return; over = true; if (!keep) return drawNames(); const w = [...new Set(t.value.split(/[,\n]/).map((q) => q.trim().replace(/’/g, "'").toUpperCase()).filter(Boolean))], same = !w.length || JSON.stringify(w) === JSON.stringify(base); if (JSON.stringify(w) === JSON.stringify(l)) return drawNames(); put(same ? null : w); touch(drawNames); }; t.addEventListener('blur', () => end(true)); t.addEventListener('keydown', (e) => { if (e.key === 'Escape') end(false); if (e.key === 'Enter') { e.preventDefault(); end(true); } }); el.replaceChildren(t); t.focus(); t.setSelectionRange(t.value.length, t.value.length); };
  const setN = (k) => (w) => { if (w) en[k] = w; else delete en[k]; }, setW = (k) => (w) => { const o = (en.words = en.words || {}); if (w) o[k] = w; else delete o[k]; if (!Object.keys(o).length) delete en.words; };
  const list3 = (label, k, base) => { const l = en[k] || base; return [h('h3', {}, `${label} (${l.length})`), h('div', { class: 'chips' }, l.map((w) => h('span', { class: 'chip' + (en[k] && !base.includes(w) ? ' changed' : '') }, w)), h('button', { class: 'chip', onclick: (e) => editor(e.currentTarget.parentNode, l, base, setN(k)) }, 'Edit'))]; };
  // the odds of each name (js/buildings.js B.shopName): 42 in 100 an owner's before it, 20 a plain word, else bare
  const odds = (words) => { const m = new Map(), put = (n, p) => m.set(n, (m.get(n) || 0) + p); for (const w of words) { const p = 1 / words.length; put(w, p * 0.38); for (const o of own) put(o.length + w.length < 19 ? `${o} ${w}` : w, (p * 0.42) / own.length); for (const o of plain) put(o.length + w.length < 19 ? `${o} ${w}` : w, (p * 0.2) / plain.length); } for (const w of never) m.delete(w); const all = [...m.values()].reduce((a, b) => a + b, 0) || 1; for (const [k, v] of m) m.set(k, v / all); return m; };
  const list = rows.map((r) => { const m = odds(r.words), p = [...m.values()].reduce((s, v) => s + v * v, 0), top = [...m].sort((a, b) => b[1] - a[1])[0]; return Object.assign(r, { n: m.size, twice: p, top, some: [...m.keys()].filter((_, i) => i % Math.max(1, Math.floor(m.size / 4)) === 1).slice(0, 4) }); }).sort((a, b) => b.twice - a.twice).filter((r) => !nm.text || (r.label + r.words.join(' ')).toLowerCase().includes(nm.text.toLowerCase()));
  const top = (main.querySelector('.scroll') || {}).scrollTop || 0;
  main.replaceChildren(h('div', { class: 'list' }, h('div', { class: 'bar' }, h('input', { id: 'nfind', type: 'search', placeholder: 'Find', 'aria-label': 'Find', value: nm.text, oninput: (e) => { nm.text = e.target.value; drawNames(); const i = $('#nfind'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }), h('span', { class: 'dim' }, 'The most likely to repeat are first'), addButton('names', 'More shop names', 'Other', ''), saveBar()),
    h('div', { class: 'scroll' }, list3('Owners', 'owners', N.owners), list3('Other first words', 'plain', N.plain), never.length ? [h('h3', {}, `Never used (${never.length})`), h('div', { class: 'chips' }, never.map((w) => h('button', { class: 'chip', title: 'Allow it again', onclick: () => { setN('never')(never.filter((q) => q !== w).length ? never.filter((q) => q !== w) : null); touch(drawNames); } }, w + ' ×')))] : null, h('p', { class: 'dim' }, 'A sign is an owner or a first word, then the word for the business. Click an example to never use that name.'), h('h3', {}, 'By kind of place'),
      h('table', {}, h('thead', {}, h('tr', {}, ['Place', 'Words', 'Different names', 'Commonest', 'Two of them match', 'For example'].map((t) => h('th', {}, t)))), h('tbody', {}, list.map((r) => h('tr', {}, h('td', {}, r.id ? h('button', { class: 'chip', onclick: () => openThing(r.id) }, r.label) : r.label), h('td', { class: ew[r.key] ? 'changed' : '' }, r.words.join(', '), ' ', h('button', { class: 'chip', 'aria-label': `Edit the words of ${r.label}`, onclick: (e) => editor(e.currentTarget.parentNode, r.words, r.base, setW(r.key)) }, 'Edit')), h('td', { class: 'n' }, String(r.n)), h('td', {}, r.top ? `${r.top[0]} (${pct(r.top[1])}%)` : 'none left'), h('td', { class: 'n' + (r.twice > 0.1 ? ' warm' : '') }, pct(r.twice) + '%'), h('td', {}, h('div', { class: 'chips' }, r.some.map((w) => h('button', { class: 'chip', title: 'Never use this name', onclick: () => { en.never = [...never, w]; touch(drawNames); } }, w)))))))))));
  main.querySelector('.scroll').scrollTop = top;
}

// ---- start -------------------------------------------------------------------------------------------------
let late = false;
function begin() { E = { odds: (X.edits && X.edits.odds) || {}, names: (X.edits && X.edits.names) || {} }; dirty = false; byId = {}; for (const p of Object.keys(PARTS)) for (const it of X[p]) byId[key(p, it)] = it; }
const poll = async () => { try { const r = await api('/api/queue?rev=' + Q.rev); if (!r.same) { Q = r.queue; tabs(); if (tab === 'queue') { if (dragged) late = true; else drawQueue(); } } } catch (e) { say(e.message, true); } setTimeout(poll, document.hidden ? 8000 : 2000); };
addEventListener('hashchange', () => { const t = location.hash.slice(1); if (TABS[t] && t !== tab) { tab = t; draw(); } });
try {
  const [x, q, t] = await Promise.all([api('/api/index'), api('/api/queue'), api('/api/thumbs')]); X = x; begin(); Q = q.queue; thumb.have = new Set(t);
  if (TABS[location.hash.slice(1)]) tab = location.hash.slice(1); draw(); setTimeout(poll, 2000); window.catalogReady = true;
} catch (e) { main.replaceChildren(h('p', { class: 'wait bad' }, 'It could not start: ' + e.message)); }
