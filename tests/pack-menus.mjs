// Regional packs filed by region: every pack picker groups the packs under their US region
// (New England, Mid-Atlantic, ... Hawaii) with <optgroup>s; the regional pack brush shows a region
// menu and only that region's packs as chips; the Style Library lists packs and auto-zone presets
// under folding region headers; a pack's own place (biome.place) refiles it; a duplicate files
// where its source does; a pack nobody filed sits under 'Your own packs'.
import { boot } from './harness.mjs';
const t = await boot('pack-menus');
const { page, open, check, shot } = t;
const W = (fn, arg) => page.evaluate(fn, arg);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await open();

// the grouping itself
const groups = await W(() => MB.defaults.packGroups(MB.doc.list('styleLibrary.biomes')).map((g) => [g.label, g.packs.map((p) => p.biome.id)]));
const labels = groups.map((g) => g[0]);
// (with packs from more than one country the labels carry the country: the US regions first, in
// order, then Japan's)
const want = ['Nationwide', 'New England', 'Mid-Atlantic', 'Midwest', 'South', 'Mountain West', 'Southwest', 'West Coast', 'Hawaii'].map((r) => 'United States · ' + r).concat(['Japan · Nationwide', 'Japan · Kanto', 'Japan · Okinawa']);
check('the packs group under the US regions, in order, then Japan\'s', JSON.stringify(labels) === JSON.stringify(want), labels);
const all = await W(() => MB.doc.list('styleLibrary.biomes').length);
check('every pack is filed somewhere, once', groups.reduce((n, g) => n + g[1].length, 0) === all && !labels.includes('Your own packs'), { all, groups });
const wc = groups.find((g) => g[0] === 'United States · West Coast')[1];
check('a region lists its region-wide packs first, then city by city', wc[0] === 'pacific-northwest' && wc.indexOf('la-flats') < wc.indexOf('sf-rows') && wc.indexOf('sf-rows') < wc.indexOf('sd-beach'), wc);

// the base pack menu in the brush's inspector, and the brush's bar
await W(() => MB.tools.set('biome'));
await sleep(300);
const brush = await W(() => {
  const sel = [...document.querySelectorAll('#inspector select')].find((s) => s.querySelector('optgroup'));
  const bar = document.getElementById('subbar');
  const pick = bar.querySelector('select.group-pick');
  return {
    optgroups: sel ? [...sel.querySelectorAll('optgroup')].map((g) => g.label) : [],
    options: sel ? sel.querySelectorAll('option').length : 0,
    regionMenu: pick ? [...pick.options].map((o) => o.value) : null,
    open: pick && pick.value,
    lands: [...bar.querySelectorAll('.chip')].filter((c) => c.title.startsWith('Areas in ')).map((c) => c.textContent),
    chips: [...bar.querySelectorAll('.chip')].filter((c) => c.querySelector('.swatch')).map((c) => c.textContent),
  };
});
check('the base pack menu has one optgroup per region and every pack', brush.optgroups.length === want.length && brush.options === all, brush);
check('the brush bar offers the countries, the country\'s regions and only that region\'s packs', brush.lands.join() === 'United States,Japan' && brush.regionMenu && brush.regionMenu.length === 9 && brush.chips.length > 0 && brush.chips.length <= 7, brush);

// choosing Hawaii in the bar takes up a Honolulu pack and shows the two Honolulu chips
await W(() => {
  const pick = document.querySelector('#subbar select.group-pick');
  pick.value = 'United States · Hawaii';
  pick.dispatchEvent(new Event('change'));
});
await sleep(300);
const hi = await W(() => ({
  kind: MB.tools.opts.biomeKind,
  open: document.querySelector('#subbar select.group-pick').value,
  chips: [...document.querySelectorAll('#subbar .chip')].filter((c) => c.querySelector('.swatch')).map((c) => c.textContent),
}));
check('picking a region switches the brush to its first pack', hi.kind === 'hnl-waikiki' && hi.open === 'United States · Hawaii' && hi.chips.length === 2 && hi.chips.every((c) => c.startsWith('Honolulu')), hi);
await shot('pack-menus-brush.png');
const jp = await W(() => {
  [...document.querySelectorAll('#subbar .chip')].find((c) => c.textContent === 'Japan').click();
  const pick = document.querySelector('#subbar select.group-pick');
  return { shown: [...pick.options].map((o) => o.textContent), kind: MB.tools.opts.biomeKind };
});
check('choosing a country shows its regions and takes up one of its packs', jp.shown.join() === 'Nationwide,Kanto,Okinawa' && !!jp.kind, jp);
await shot('pack-menus-japan.png');

// the Style Library: folding region headers; only the selected pack's region open
await W(() => MB.library.open('biomes', 'chi-loop'));
await sleep(300);
const lib = await W(() => {
  const gs = [...document.querySelectorAll('.lib-list .lib-group')];
  return { groups: gs.length, open: gs.filter((g) => !g.classList.contains('shut')).map((g) => g.querySelector('.lib-group-name').textContent), items: document.querySelectorAll('.lib-list .lib-item').length };
});
check('the library lists packs under region headers, the selected pack\'s region unfolded', lib.groups === want.length && lib.open.length === 1 && lib.open[0] === 'United States · Midwest' && lib.items === 4, lib);
await shot('pack-menus-library.png');
// unfold West Coast
await W(() => [...document.querySelectorAll('.lib-group-name')].find((b) => b.textContent === 'United States · West Coast').click());
await sleep(200);
const items2 = await W(() => document.querySelectorAll('.lib-list .lib-item').length);
check('a region header unfolds its packs', items2 === 4 + 7, items2);

// refile a pack by hand (biome.place) and duplicate one
await W(() => {
  MB.doc.transact('t', () => MB.doc.update('styleLibrary.biomes', 'dense-downtown', { place: { country: 'United States', region: 'Midwest', city: '' } }));
});
const moved = await W(() => MB.defaults.packGroups(MB.doc.list('styleLibrary.biomes')).find((g) => g.label === 'United States · Midwest').packs.map((p) => p.biome.id));
check('a pack\'s own place refiles it', moved.includes('dense-downtown'), moved);
await W(() => [...document.querySelectorAll('.lib-head .btn')].find((b) => b.textContent === 'Duplicate').click());
await sleep(200);
const dup = await W(() => {
  const b = MB.doc.list('styleLibrary.biomes').find((x) => x.name === 'Chicago Loop & Lakefront copy');
  return b && MB.defaults.packPlace(b);
});
check('a duplicate files where its source does', dup && dup.region === 'Midwest' && dup.city === 'Chicago', dup);
const own = await W(() => MB.defaults.packPlace({ id: 'biome-x', name: 'Mine' }).region);
check('a pack nobody filed sits under Your own packs', own === 'Your own packs', own);

// auto-zone presets: grouped in the library and in the road bar
await W(() => [...document.querySelectorAll('.lib-tabs .chip')].find((b) => b.textContent === 'Auto-zone presets').click());
await sleep(200);
const pre = await W(() => [...document.querySelectorAll('.lib-list .lib-group-name')].map((b) => b.textContent));
check('auto-zone presets are grouped by region too', pre.length >= want.length && pre[0].startsWith('Any regional pack'), pre);
await W(() => document.querySelector('.modal .btn.primary').click());
await W(() => { MB.tools.opts.autoZone = true; MB.tools.set('road'); });
await sleep(300);
const road = await W(() => [...document.querySelectorAll('#subbar select optgroup')].map((g) => g.label));
check('the auto-zone preset menu is grouped by region', road.length >= want.length, road);

await t.done();
