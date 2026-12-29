// What is printed on books: two sheets of covers, each one picture shared by every shop, home and shelf.
// `print.books`: 100 made-up bestsellers (F.prints.BOOKS: title, writer, kind), a front and a spine each, and 8 journals.
// `print.press`: magazines, comics, manga and rulebooks, all made up too.
// A piece lays its book as before (a block in the cover's own color, so far off it matches), then
// F.prints.front / spine lays the printed face a hair off it. One sheet is one draw call, however many books.
// Every title, writer and masthead here is invented. Loads after js/furnish.js, before any family that uses it.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis, MB = G.MB, F = MB.furnish, K = MB.meshkit, FM = MB.furnishMaterials;
  const PX = 2048, COLS = 12, ROWS = 9, CW = 170, CH = 227, FW = 144, FH = 222, SW = 22; // (a cell: the front, then its spine)

  // [title, writer, kind, picture, ground, ink, accent]
  const BOOKS = [
    ['The Last Ferry Out', 'Dana Holloway', 'T', 'ship', '#14202c', '#f4efe2', '#e0452e'], ['Dead Reckoning Road', 'Marcus Vane', 'T', 'road', '#1b1b1f', '#f7c82c', '#f7c82c'],
    ['Nobody Called', 'Tess Aldane', 'T', 'phone', '#20303a', '#ffffff', '#c8302a'], ['The Quiet Tenant Upstairs', 'R. J. Mercer', 'T', 'window', '#0f1a22', '#f2ead2', '#f0b43a'],
    ['Eleven Minutes Dark', 'Cole Brandt', 'T', 'city', '#0c1018', '#ffffff', '#2f9fd8'], ['Cold Harbor Line', 'Ingrid Sole', 'T', 'lighthouse', '#24404e', '#f2f4f2', '#e8b23a'],
    ['Safe House Nine', 'Marcus Vane', 'T', 'house', '#2a1416', '#ffffff', '#e23a2c'], ['What the Neighbor Saw', 'Tess Aldane', 'T', 'eye', '#182a26', '#f6f0dc', '#e2552e'],
    ['The Second Key', 'Joss Whitlock', 'T', 'key', '#101418', '#e8c35a', '#e8c35a'], ['Burn Notice Bay', 'Dana Holloway', 'T', 'flame', '#1c1210', '#fff2d8', '#f06a1e'], ['Wire & Bone', 'Cole Brandt', 'T', 'dagger', '#e6e2d8', '#16181c', '#c22a24'],
    ['Meet Me at the Laundromat', 'Poppy Laine', 'R', 'heart', '#f7b7b2', '#a81f3f', '#ffffff'], ['Two Weeks in Marigold', 'Lola Ferris', 'R', 'sun', '#fbd267', '#c23a5a', '#ffffff'],
    ['The Wedding Plus-None', 'Bea Calloway', 'R', 'cake', '#bfe3e0', '#d2466a', '#ffffff'], ['Slow Burn Season', 'Poppy Laine', 'R', 'leaf', '#f08a5d', '#fff6e6', '#6a2c70'],
    ['Love, Technically', 'Mina Okafor-Reyes', 'R', 'phone', '#8ed1fc', '#23305e', '#ff5d8f'], ['Hot Neighbor Summer', 'Lola Ferris', 'R', 'palm', '#ff8fab', '#ffffff', '#2a9d8f'],
    ['The Understudy Kiss', 'Bea Calloway', 'R', 'star', '#5b3a8c', '#ffd9ec', '#ffb703'], ['Every Other Saturday', 'June Pell', 'R', 'bicycle', '#d8ecd0', '#29524a', '#ee6c4d'],
    ['Room Service for One', 'Mina Okafor-Reyes', 'R', 'cup', '#ffe5d4', '#b5446e', '#525b76'], ['The Fake Date Clause', 'June Pell', 'R', 'letter', '#c9b6f2', '#3c1874', '#ffffff'],
    ['A House Made of Weather', 'Imogen Tarr', 'L', 'house', '#e8dcc4', '#22343c', '#d9622b'], ['The Salt Inheritance', 'Osei Mbeki-Lund', 'L', 'wave', '#1f5673', '#f7efe0', '#f2a541'],
    ['Small Birds, Large Rooms', 'Clara Venn', 'L', 'bird', '#f1c40f', '#1d1d1b', '#d1495b'], ['Orchard of the Unsaid', 'Imogen Tarr', 'L', 'tree', '#2d4a3a', '#f3e9d2', '#e4572e'],
    ['The Year We Kept Bees', 'Halden Frey', 'L', 'bee', '#f4a733', '#2b1d0e', '#ffffff'], ['Nocturne for a Parking Lot', 'Wes Adeyemi', 'L', 'moon', '#3a2e5c', '#f7d6bf', '#e76f51'],
    ['Milk Teeth, Marble Stairs', 'Clara Venn', 'L', 'stairs', '#e9a6a6', '#3b1f2b', '#fff4e0'], ['Our Lady of the Exits', 'Paz Quintero', 'L', 'hand', '#d1495b', '#fdf0d5', '#edae49'],
    ['Low Tide Grammar', 'Osei Mbeki-Lund', 'L', 'shell', '#a7c4bc', '#2f3e46', '#e07a5f'], ['The Beautiful Accountant', 'Halden Frey', 'L', 'shapes', '#f2e8cf', '#386641', '#bc4749'],
    ['Eleven Kinds of Rain', 'Paz Quintero', 'L', 'rain', '#457b9d', '#f1faee', '#e63946'], ['Everyone I Owe', 'Wes Adeyemi', 'L', 'shapes', '#f4f1de', '#3d405b', '#e07a5f'],
    ['A Crown of Quiet Thorns', 'S. K. Averon', 'F', 'crown', '#16261f', '#e2c26a', '#e2c26a'], ['The Ember Cartographer', 'Lyra Dunmoor', 'F', 'compass', '#3a1212', '#f0c068', '#f0c068'],
    ['Ravenmarch', 'T. H. Osgrave', 'F', 'bird', '#141a2e', '#c8d4e8', '#8fb2e0'], ['Of Glass and Gallows', 'S. K. Averon', 'F', 'dagger', '#241a34', '#e6d2f0', '#c49be0'],
    ['The Hollow King’s Tax', 'T. H. Osgrave', 'F', 'crown', '#2c2416', '#e8d8a8', '#c89a3a'], ['Daughter of the Ninth Tide', 'Lyra Dunmoor', 'F', 'wave', '#0e2f3a', '#a8e0d8', '#5cc8bc'],
    ['Sword, Interrupted', 'Bram Kettle', 'F', 'sword', '#5a2a1c', '#f6e2b8', '#e8a83a'], ['The Moth Court', 'Lyra Dunmoor', 'F', 'moth', '#1e1b2c', '#f0e4c8', '#d8b070'],
    ['Oathbreaker’s Lantern', 'S. K. Averon', 'F', 'lantern', '#10222c', '#f6d88a', '#f6a83a'], ['A Dragon in Probate', 'Bram Kettle', 'F', 'dragon', '#2e4a2c', '#f2e6b8', '#e8c24a'],
    ['Perihelion Diner', 'Ansel Okoro', 'S', 'planet', '#1a1440', '#ff9f5a', '#f05a7e'], ['The Tin Astronaut', 'V. L. Sorensen', 'S', 'rocket', '#e4572e', '#fff3d6', '#1d3557'],
    ['Signal Lost at Vesper', 'Ansel Okoro', 'S', 'radio', '#0a1a24', '#7ff0e0', '#7ff0e0'], ['Gravity Is a Rumor', 'V. L. Sorensen', 'S', 'planet', '#f2efe6', '#1a1a2e', '#e94560'],
    ['Station of Small Gods', 'Kestrel Ito', 'S', 'orbit', '#23103a', '#f8d8ff', '#ff6ac1'], ['The Oxygen Clerk', 'Kestrel Ito', 'S', 'rings', '#0f3b3a', '#e6fff4', '#ffb84a'],
    ['Reboot the Moon', 'V. L. Sorensen', 'S', 'moon', '#101018', '#f0f0f0', '#4ac0f0'], ['Terminal Orchard', 'Ansel Okoro', 'S', 'tree', '#142810', '#c8ff9a', '#ff7a3a'],
    ['Death by Scone', 'Winnie Applegarth', 'M', 'cup', '#cfe3d4', '#3a2a4a', '#c8443a'], ['The Cat Did Not Do It', 'Winnie Applegarth', 'M', 'cat', '#f0d9a0', '#2a2430', '#b83a3a'],
    ['Murder at the Bait Shop', 'Gus Pettibone', 'M', 'fish', '#6fa8b0', '#fff8e4', '#d8502e'], ['A Knit to Die For', 'Winnie Applegarth', 'M', 'yarn', '#e8b4b8', '#4a1e3a', '#6a994e'],
    ['The Vicar’s Alibi', 'Honor Blyth', 'M', 'church', '#5a6a4a', '#f6ecd0', '#e0a83a'], ['Bodies in the Begonias', 'Honor Blyth', 'M', 'flower', '#2c4a3c', '#fbe8d0', '#e8587a'],
    ['Poison, She Baked', 'Gus Pettibone', 'M', 'cake', '#f6e0c0', '#6a1e2a', '#3a7a6a'], ['The Lighthouse Knew', 'Honor Blyth', 'M', 'lighthouse', '#8ab4c8', '#1e2e42', '#c83e32'],
    ['Why Bridges Hum', 'Dr. Amara Lindqvist', 'N', 'bridge', '#f7f5ee', '#1a1a1a', '#e03a2a'], ['The Secret Life of Asphalt', 'Neil Farraday', 'N', 'road', '#f2c230', '#141414', '#141414'],
    ['Salt: Again', 'Dr. Amara Lindqvist', 'N', 'shapes', '#ffffff', '#1f4e79', '#e8552e'], ['How Cities Sleep', 'Ruth Castellan', 'N', 'city', '#1f3044', '#ffffff', '#f4c542'],
    ['The Loneliest Number Is Data', 'Neil Farraday', 'N', 'dots', '#f04e30', '#ffffff', '#1a1a1a'], ['Mushrooms Won', 'Ruth Castellan', 'N', 'mushroom', '#e9e3d0', '#3a2a1e', '#c8402e'],
    ['Do Less, Louder', 'Chip Dunlevy', 'H', 'bolt', '#ffd400', '#111111', '#111111'], ['Unstuck by Tuesday', 'Kerry-Ann Moss', 'H', 'arrow', '#00a6a6', '#ffffff', '#ffd23f'],
    ['The 4 A.M. Lie', 'Chip Dunlevy', 'H', 'sun', '#ff5a36', '#ffffff', '#1d1d1d'], ['Breathe Like You Mean It', 'Dr. Sunny Patel-Voss', 'H', 'rings', '#dff3ee', '#1f5c56', '#ff8c61'],
    ['Your Inbox Is Not Your Boss', 'Kerry-Ann Moss', 'H', 'letter', '#2b59c3', '#ffffff', '#ff9f1c'], ['Tiny Wins, Big Pants', 'Dr. Sunny Patel-Voss', 'H', 'star', '#f7f7f2', '#d7263d', '#1b998b'],
    ['I Was the Understudy', 'Delphine Marsh', 'B', 'face', '#c9a58c', '#ffffff', '#3a2620'], ['Loud in the Back Row', 'Terrence “Tee” Boyle', 'B', 'face', '#3c5a78', '#ffe9b8', '#101a26'],
    ['Third String', 'Rocco Danza Jr.', 'B', 'face', '#8a2e2a', '#ffffff', '#200c0a'], ['Before the Applause', 'Vivienne Astor-Bell', 'B', 'face', '#d8d4cc', '#1a1a1a', '#5a5650'],
    ['Butter First', 'Odette Marchand', 'C', 'plate', '#f3e6c8', '#2f3e2a', '#e8b23a'], ['One Good Pan', 'Hank Tillery', 'C', 'pan', '#2a4a48', '#f6ecd6', '#e8703a'],
    ['Noodles After Midnight', 'Kei Yamashiro', 'C', 'bowl', '#d8402e', '#fff4dc', '#f8c84a'], ['The Sunday Sauce Book', 'Nonna Pia Ruggeri', 'C', 'plate', '#ffffff', '#b8281e', '#3a7a3a'], ['Pie Is a Verb', 'Hank Tillery', 'C', 'cake', '#a8cfe0', '#4a2418', '#d8483a'],
    ['The Lantern Fleet', 'Prof. Alistair Crome', 'Y', 'ship', '#d9c7a0', '#3a2414', '#8a3a24'], ['Iron Mile: The Railway War', 'Josephine Hartley', 'Y', 'train', '#2a2e2c', '#e8d8b0', '#c8902e'],
    ['The Forgotten Admiral', 'Prof. Alistair Crome', 'Y', 'anchor', '#1e3450', '#f0e4c4', '#c8a24a'], ['Empire of Umbrellas', 'Josephine Hartley', 'Y', 'umbrella', '#6a2a2e', '#f4e6cc', '#e0b04a'],
    ['The Basement Hums Back', 'Silas Crowe', 'X', 'stairs', '#0c0c0e', '#e2261e', '#e2261e'], ['Teeth in the Wallpaper', 'Mor Hadley', 'X', 'eye', '#3a4a30', '#f4f0d8', '#a81a14'],
    ['Don’t Feed the Attic', 'Silas Crowe', 'X', 'house', '#16121c', '#f0e8f8', '#8ae04a'], ['It Wore My Coat', 'Mor Hadley', 'X', 'coat', '#8a1812', '#0c0a0a', '#f4e8d8'],
    ['Goodnight, Backhoe', 'Benny Tuck', 'K', 'digger', '#2a4a8a', '#fff4c8', '#f8b82a'], ['The Duck Who Did Taxes', 'Pim Oduya', 'K', 'duck', '#8ad4e8', '#1e3a6a', '#f8c82a'],
    ['Llama Forgot Her Hat', 'Benny Tuck', 'K', 'llama', '#f8c8d8', '#5a2a6a', '#f07a3a'], ['How Big Is a Whale Sneeze?', 'Pim Oduya', 'K', 'whale', '#3aa8c8', '#ffffff', '#1e5a8a'],
    ['Bear Needs a Minute', 'Nell Sparrow', 'K', 'bear', '#f4d88a', '#5a3418', '#9a5a2a'], ['Too Many Pancakes!', 'Nell Sparrow', 'K', 'cake', '#ff9a4a', '#ffffff', '#8a3a1a'],
    ['Zuri and the Zipper Moon', 'Ada Fontaine', 'K', 'moon', '#3a2a6a', '#ffe98a', '#ff8ac0'], ['Snail Mail', 'Ada Fontaine', 'K', 'snail', '#b8e08a', '#2a5a2a', '#e85a4a'],
    ['The Very Late Train', 'Benny Tuck', 'K', 'train', '#e8483a', '#fff4d8', '#2a4a8a'], ['Fox in the Lost & Found', 'Pim Oduya', 'K', 'cat', '#4ab88a', '#fff8e0', '#f0702a'],
    ['Dino Has the Hiccups', 'Nell Sparrow', 'K', 'dragon', '#f8e04a', '#2a6a3a', '#5ab84a'], ['Who Painted the Bus?', 'Ada Fontaine', 'K', 'bus', '#f0f0e8', '#d8306a', '#f8b82a'],
    ['HARBOR & HOME', 'Issue 41', 'J', 'house', '#dfe8e4', '#1e3a4a', '#d8703a'], ['Slow Coffee', 'No. 12', 'J', 'cup', '#c89a6a', '#fffaf0', '#4a2a18'], ['FIELDNOTE', 'Winter', 'J', 'tree', '#e8e4d8', '#2a3a2a', '#c8502e'], ['the plain type', 'Vol. 7', 'J', 'shapes', '#f2f2f0', '#d82a2a', '#1a1a1a'],
    ['NORTH EAVES', 'Spring', 'J', 'bird', '#b8c8d4', '#1a2430', '#e8b03a'], ['Kiln', 'Issue 9', 'J', 'bowl', '#a8482e', '#fff0dc', '#e8c8a0'], ['LONG WALK', 'No. 23', 'J', 'road', '#d8c84a', '#1e2a20', '#1e2a20'], ['Tidewrack', 'Summer', 'J', 'shell', '#6aa8b0', '#ffffff', '#f4d8b0'],
  ];
  // the press: magazines, comics, manga, rulebooks
  const MAGS = ['VELA|heart|face', 'GRIDIRON WEEKLY|FALL PREVIEW|ball', 'Good Porch|40 EASY FALL IDEAS|house', 'TORQUE MONTHLY|0-60 IN WHAT?|car', 'CIRCUIT|THE PHONE ISSUE|phone', 'Table & Vine|SUPPER IN 20|plate', 'BASS COUNTRY|LUNKERS!|fish', 'The Weekender|WHERE TO GO NOW|palm',
    'STARGAZE|THEY SAID WHAT?|face', 'Modern Loom|KNIT THIS|yarn', 'LIFT|STRONGER BY MAY|arrow', 'Science Dispatch|IS THE MOON OKAY?|moon', 'BRIDE & CO.|312 GOWNS|cake', 'HOUSE OF TILE|BATHS WE LOVE|shapes', 'Pennywise Money|RETIRE SOONER|bolt', 'LOW & SLOW|RIBS, RANKED|flame',
    'Paws|DOGS WITH JOBS|cat', 'RIFF|THE LOUD ISSUE|bolt', 'Garden Almanac|PLANT IT NOW|flower', 'TRAILHEAD|12 BIG HIKES|tree', 'PIXELATE|GAMES OF THE YEAR|robot', 'Crossword Jumbo|200 PUZZLES|dots', 'MOTORHOME LIFE|GO WEST|bus', 'Parentish|SLEEP AT LAST|sun'];
  const COMICS = ['CAPTAIN VOLTAGE|bolt', 'THE NIGHT HERON|bird', 'IRON MATRON|robot', 'DOCTOR UMBRA|eye', 'GAMMA GIRL|star', 'THE HARBOR SIX|anchor', 'ASTRO-HOUND|rocket', 'MISS METEOR|planet', 'THE CRIMSON CLERK|dagger', 'SWAMP DEPUTY|tree', 'TALES TOO WEIRD|eye', 'KID COMET|rocket',
    'BRICKFIST|hand', 'THE LAST PALADIN|sword', 'MOTHMAN & SON|moth', 'QUANTUM NUN|rings', 'WOLF AVENUE|moon', 'THE UNDERTOW|wave', 'LADY LANTERN|lantern', 'ROBOT ROMANCE|robot', 'ZERO HOUR ZOO|dragon', 'DEAD MAN’S BUS|bus', 'SUPER-DUCK|duck', 'THUNDER ROAD|road'];
  const MANGA = ['星の郵便局|star', '銭湯ドラゴン|dragon', '夜行バス少女|bus', '猫と机|cat', '放課後ロボ部|robot', '海鳴り|wave', '剣とおにぎり|sword', '月曜の魔女|moon', '風のコンビニ|bolt', '鬼のパン屋|cake', '青い自転車|bicycle', '七番目の鍵|key', '雨宿り探偵|umbrella', '狐の終電|train', '花火係|flower', '深海食堂|fish', '屋上天文台|planet', '忍者税理士|dagger', '灯台の二人|lighthouse', '赤い傘|umbrella', '巨人の弁当|bowl', '眠れぬ塔|city', '小鳥探偵社|bird', '最後の竜騎士|dragon'];
  const RULES = ['DEEP DELVE|dragon', 'STARFALL LEDGER|planet', 'GOBLIN HOLIDAY|lantern', 'THE BRASS DUKE|crown', 'HEX & HARROW|moth', 'SALT PIRATES|ship', 'CHROME ALLEY|city', 'WITCHWINTER|moon', 'IRON SAGA|sword', 'GHOST COUNTY|house', 'MECH FOUNDRY|robot', 'OWLBARON’S KEEP|bird', 'BLADES OF VEY|dagger', 'THE NINTH VAULT|key', 'RUST PLANET|rocket', 'MONSTERS, MOSTLY|dragon', 'CULT OF TIDES|wave', 'WILD TRAILS|tree', 'DUNGEON DINER|bowl', 'KINGS OF ASH|flame', 'LOST COMPASS|compass', 'BEETLE KNIGHTS|bee', 'THE LONG STAIR|stairs', 'ARCANE UNION|star',
    'FARM & FORTUNE|plate', 'TRAIN BARONS|train', 'HARBOR MASTER|anchor', 'CAT CARTEL|cat', 'SUBURB!|house', 'MUSHROOM MARKET|mushroom', 'LLAMA DRAMA|llama', 'NIGHT AT SEA|ship', 'BEE LINE|bee', 'TAXI TYCOON|car', 'PICNIC PANIC|cake', 'THE BIG CATCH|fish'];
  const HUE = [['#c8281e', '#ffe14a', '#1e3a8a'], ['#1e4aa8', '#ffffff', '#f0382a'], ['#f8c81e', '#c81e1e', '#1e1e28'], ['#2a1e4a', '#8af0e0', '#f04a9a'], ['#1e7a4a', '#fff4c0', '#f08a1e'], ['#f0ece0', '#1a1a1e', '#d82a2a'], ['#e8641e', '#ffffff', '#2a1a3a'], ['#8ac8e8', '#1a2a5a', '#f03a5a']];
  const PASTEL = [['#f6d9dc', '#8a1e3a', '#3a5a8a'], ['#dfe9f2', '#1e2e4a', '#d84a2a'], ['#f4ecd8', '#3a2a1a', '#3a7a5a'], ['#c8e0d0', '#1a3a2a', '#e0702e'], ['#fff', '#d01e2a', '#1a1a1a'], ['#f8e08a', '#1a1a1a', '#d0302a']];
  const DUSK = [['#1a1e2a', '#e8c86a', '#a83a2a'], ['#3a1a1a', '#f0d8a0', '#e0802a'], ['#14302e', '#d8f0d8', '#d8a03a'], ['#2e2440', '#f0e0ff', '#c86ad8'], ['#3a3426', '#f4e8c0', '#c8542a'], ['#0e2438', '#cfe8ff', '#4aa8e0']];
  const PRESS = [].concat(MAGS.map((s, i) => { const [t, sub, a] = s.split('|'); return [t, sub, 'G', a || 'face', ...PASTEL[(i * 5 + (i >> 2)) % 6]]; }).map((r, i) => (i === 0 ? ['VELA', 'THE GLOW ISSUE', 'G', 'face', '#f6d9dc', '#8a1e3a', '#3a5a8a'] : r)),
    COMICS.map((s, i) => { const [t, a] = s.split('|'); return [t, '#' + (3 + ((i * 17) % 88)), 'O', a, ...HUE[(i * 3 + (i >> 3)) % 8]]; }),
    MANGA.map((s, i) => { const [t, a] = s.split('|'); return [t, String(1 + ((i * 5) % 14)), 'A', a, ...HUE[(i * 5 + 5) % 8]]; }),
    RULES.map((s, i) => { const [t, a] = s.split('|'); return [t, i < 24 ? 'CORE RULEBOOK' : '2-5 PLAYERS', 'U', a, ...(i < 24 ? DUSK[(i * 5) % 6] : HUE[(i * 3 + 1) % 8])]; }));
  const at = (kinds, L) => L.map((b, i) => (kinds.includes(b[2]) ? i : -1)).filter((i) => i >= 0);
  const POOL = { all: at('TRLFSMNHBCYX', BOOKS), kids: at('K', BOOKS), cook: at('C', BOOKS), story: at('TRLFSMX', BOOKS), fact: at('NHBCY', BOOKS), journal: at('J', BOOKS), mag: at('G', PRESS), comic: at('O', PRESS), manga: at('A', PRESS), rules: at('U', PRESS).slice(0, 24), games: at('U', PRESS).slice(24) };

  // ---- the pictures: each about (0, 0) in a circle of radius 1, y down, in ink k and accent a ------------------------
  const P2 = Math.PI * 2;
  const pics = (c, k, a, g) => {
    const fill = (q, f) => { c.fillStyle = q; c.beginPath(); f(); c.fill(); }, line = (q, w, f) => { c.strokeStyle = q; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); f(); c.stroke(); };
    const poly = (...p) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); }, disc = (x, y, r, r2 = r, t = 0) => { c.moveTo(x + r * Math.cos(t), y + r * Math.sin(t)); c.ellipse(x, y, r, r2, t, 0, P2); }, rect = (x, y, w, h) => c.rect(x, y, w, h);
    const star = (x, y, r, n = 5, q = 0.42) => { for (let i = 0; i < n * 2; i++) { const t = -Math.PI / 2 + (i * Math.PI) / n, s = i % 2 ? r * q : r; c[i ? 'lineTo' : 'moveTo'](x + s * Math.cos(t), y + s * Math.sin(t)); } c.closePath(); };
    const wheel = (x, y, r) => { fill(k, () => disc(x, y, r)); fill(g, () => disc(x, y, r * 0.45)); };
    return {
      ship() { fill(k, () => poly(-0.8, 0.35, 0.85, 0.35, 0.6, 0.7, -0.6, 0.7)); fill(k, () => rect(-0.04, -0.85, 0.06, 1.2)); fill(a, () => poly(0.06, -0.8, 0.66, 0.24, 0.06, 0.24)); fill(k, () => poly(-0.1, -0.6, -0.6, 0.24, -0.1, 0.24)); line(k, 0.05, () => { for (const y of [0.82, 0.96]) { c.moveTo(-1, y); for (let x = -1; x < 1; x += 0.4) c.quadraticCurveTo(x + 0.1, y - 0.1, x + 0.2, y), c.quadraticCurveTo(x + 0.3, y + 0.1, x + 0.4, y); } }); },
      road() { fill(k, () => poly(-0.14, -0.7, 0.14, -0.7, 0.95, 1, -0.95, 1)); fill(g, () => { for (const [y, h, w] of [[-0.6, 0.12, 0.02], [-0.3, 0.2, 0.035], [0.1, 0.28, 0.055], [0.6, 0.36, 0.08]]) rect(-w, y, w * 2, h); }); fill(a, () => { c.arc(0, -0.72, 0.34, Math.PI, 0); }); },
      phone() { fill(k, () => c.roundRect(-0.45, -0.9, 0.9, 1.8, 0.14)); fill(g, () => rect(-0.36, -0.7, 0.72, 1.3)); fill(a, () => { disc(-0.16, -0.12, 0.17); disc(0.16, -0.12, 0.17); poly(-0.31, -0.03, 0.31, -0.03, 0, 0.36); }); fill(g, () => disc(0, 0.74, 0.07)); },
      window() { fill(k, () => rect(-0.75, -0.9, 1.5, 1.8)); fill(a, () => { rect(-0.63, -0.78, 0.58, 0.72); rect(0.05, -0.78, 0.58, 0.72); rect(-0.63, 0.06, 0.58, 0.72); rect(0.05, 0.06, 0.58, 0.72); }); fill(g, () => { disc(0.3, 0.05, 0.17); poly(0, 0.78, 0.08, 0.3, 0.52, 0.3, 0.6, 0.78); }); },
      city() { fill(k, () => { [[-1, 0.5], [-0.72, 0], [-0.44, 0.3], [-0.16, -0.7], [0.14, -0.2], [0.42, 0.25], [0.7, -0.05]].forEach(([x, y]) => rect(x, y, 0.3, 1 - y)); }); fill(a, () => { for (let i = 0; i < 26; i++) { const x = -0.95 + ((i * 7) % 20) * 0.095, y = 0.4 + ((i * 5) % 7) * 0.08; rect(x, y, 0.04, 0.05); } rect(-0.05, -0.5, 0.05, 0.07); rect(0.03, -0.3, 0.05, 0.07); disc(0.62, -0.65, 0.18); }); },
      lighthouse() { fill(a, () => { poly(0, -0.68, -1.2, -1, -1.2, -0.45); poly(0, -0.68, 1.2, -1, 1.2, -0.45); }); fill(k, () => { poly(-0.17, -0.5, 0.17, -0.5, 0.3, 0.8, -0.3, 0.8); rect(-0.14, -0.82, 0.28, 0.24); poly(-0.2, -0.82, 0.2, -0.82, 0, -1.02); rect(-0.24, -0.57, 0.48, 0.07); poly(-1, 1, -0.5, 0.76, 0.6, 0.76, 1, 1); }); fill(g, () => { poly(-0.195, -0.25, 0.195, -0.25, 0.22, 0.02, -0.22, 0.02); poly(-0.25, 0.32, 0.25, 0.32, 0.275, 0.58, -0.275, 0.58); }); },
      house() { fill(k, () => { poly(-0.9, -0.05, 0, -0.85, 0.9, -0.05); rect(-0.68, -0.08, 1.36, 0.95); rect(0.38, -0.8, 0.18, 0.5); }); fill(a, () => { rect(-0.48, 0.12, 0.34, 0.34); rect(0.16, 0.12, 0.34, 0.34); disc(0, -0.32, 0.12); }); fill(g, () => rect(-0.12, 0.42, 0.22, 0.45)); },
      eye() { fill(k, () => { c.moveTo(-1, 0); c.quadraticCurveTo(0, -0.95, 1, 0); c.quadraticCurveTo(0, 0.95, -1, 0); }); fill(a, () => disc(0, 0, 0.38)); fill(g, () => disc(0, 0, 0.18)); fill(k, () => disc(0.1, -0.1, 0.07)); },
      key() { line(k, 0.15, () => disc(0, -0.55, 0.32)); fill(k, () => { rect(-0.08, -0.25, 0.16, 1.2); rect(0.06, 0.55, 0.3, 0.12); rect(0.06, 0.77, 0.36, 0.14); }); fill(a, () => disc(0, -0.55, 0.1)); },
      flame() { fill(a, () => { c.moveTo(0, -1); c.bezierCurveTo(0.2, -0.4, 0.75, -0.2, 0.62, 0.4); c.bezierCurveTo(0.5, 1.05, -0.5, 1.05, -0.62, 0.4); c.bezierCurveTo(-0.7, 0, -0.35, -0.15, -0.3, -0.5); c.bezierCurveTo(-0.1, -0.35, 0, -0.6, 0, -1); }); fill(k, () => { c.moveTo(0.05, -0.1); c.bezierCurveTo(0.1, 0.2, 0.4, 0.3, 0.3, 0.6); c.bezierCurveTo(0.2, 0.95, -0.25, 0.95, -0.3, 0.6); c.bezierCurveTo(-0.32, 0.3, 0, 0.3, 0.05, -0.1); }); },
      dagger() { fill(k, () => poly(-0.13, -0.25, 0.13, -0.25, 0.09, 0.6, 0, 1, -0.09, 0.6)); fill(a, () => { rect(-0.42, -0.36, 0.84, 0.12); rect(-0.08, -0.85, 0.16, 0.5); disc(0, -0.9, 0.13); }); fill(g, () => rect(-0.012, -0.22, 0.024, 0.8)); },
      sword() { c.save(); c.rotate(0.6); fill(k, () => poly(-0.1, 0.35, 0.1, 0.35, 0.08, -0.85, 0, -1.05, -0.08, -0.85)); fill(a, () => { rect(-0.4, 0.34, 0.8, 0.11); rect(-0.07, 0.44, 0.14, 0.4); disc(0, 0.9, 0.12); }); c.restore(); },
      heart() { fill(a, () => { c.moveTo(0, 0.85); c.bezierCurveTo(-1.3, -0.1, -0.7, -1, 0, -0.4); c.bezierCurveTo(0.7, -1, 1.3, -0.1, 0, 0.85); }); line(k, 0.05, () => { c.moveTo(-0.9, 0.7); c.lineTo(0.75, -0.6); c.moveTo(0.75, -0.6); c.lineTo(0.5, -0.58); c.moveTo(0.75, -0.6); c.lineTo(0.7, -0.35); }); },
      sun() { fill(a, () => disc(0, 0, 0.5)); line(a, 0.09, () => { for (let i = 0; i < 12; i++) { const t = (i * P2) / 12; c.moveTo(0.64 * Math.cos(t), 0.64 * Math.sin(t)); c.lineTo(0.92 * Math.cos(t), 0.92 * Math.sin(t)); } }); },
      cake() { fill(k, () => { rect(-0.7, 0.25, 1.4, 0.5); rect(-0.48, -0.2, 0.96, 0.42); rect(-0.9, 0.78, 1.8, 0.09); }); fill(a, () => { for (let i = 0; i < 7; i++) disc(-0.6 + i * 0.2, 0.28, 0.11); for (let i = 0; i < 5; i++) disc(-0.4 + i * 0.2, -0.17, 0.11); disc(0, -0.42, 0.14); }); line(k, 0.04, () => { c.moveTo(0, -0.5); c.quadraticCurveTo(0.05, -0.75, 0.2, -0.8); }); },
      leaf() { for (const [x, y, r, s, q] of [[-0.35, 0.1, -0.5, 0.9, k], [0.4, -0.1, 0.6, 0.8, a], [0, 0.5, 0, 0.6, k]]) { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); fill(q, () => { c.moveTo(0, -0.9); c.quadraticCurveTo(0.6, -0.1, 0, 0.7); c.quadraticCurveTo(-0.6, -0.1, 0, -0.9); }); line(g, 0.04, () => { c.moveTo(0, -0.7); c.lineTo(0, 0.9); for (const y0 of [-0.3, 0, 0.3]) { c.moveTo(0, y0 + 0.1); c.lineTo(0.2, y0 - 0.12); c.moveTo(0, y0 + 0.1); c.lineTo(-0.2, y0 - 0.12); } }); c.restore(); } },
      palm() { fill(a, () => disc(0.35, -0.35, 0.42)); line(k, 0.12, () => { c.moveTo(-0.1, 1); c.quadraticCurveTo(-0.3, 0.2, -0.1, -0.4); }); line(k, 0.13, () => { for (const [x, y] of [[-0.9, -0.2], [-0.7, -0.75], [0.1, -0.95], [0.6, -0.6], [0.65, -0.05]]) { c.moveTo(-0.1, -0.4); c.quadraticCurveTo((x - 0.1) / 2, Math.min(y, -0.4) - 0.2, x, y); } }); },
      star() { fill(a, () => star(0, 0, 0.75)); fill(k, () => { star(-0.75, -0.6, 0.2); star(0.8, -0.5, 0.16); star(0.7, 0.75, 0.22); star(-0.7, 0.75, 0.14); }); },
      bicycle() { line(k, 0.07, () => { disc(-0.52, 0.35, 0.38); disc(0.52, 0.35, 0.38); c.moveTo(-0.52, 0.35); c.lineTo(-0.2, -0.25); c.lineTo(0.4, -0.25); c.lineTo(0, 0.35); c.lineTo(-0.52, 0.35); c.moveTo(0, 0.35); c.lineTo(-0.25, -0.4); c.moveTo(0.52, 0.35); c.lineTo(0.35, -0.5); c.lineTo(0.55, -0.55); }); fill(a, () => { rect(-0.42, -0.48, 0.3, 0.09); rect(0.42, -0.5, 0.42, 0.3); disc(0.5, -0.6, 0.1); disc(0.66, -0.66, 0.12); disc(0.8, -0.58, 0.1); }); },
      cup() { fill(k, () => { c.moveTo(-0.6, -0.15); c.lineTo(0.45, -0.15); c.quadraticCurveTo(0.42, 0.65, 0.1, 0.68); c.lineTo(-0.25, 0.68); c.quadraticCurveTo(-0.58, 0.65, -0.6, -0.15); }); line(k, 0.1, () => c.arc(0.48, 0.15, 0.2, -1.3, 1.5)); fill(k, () => disc(-0.07, 0.78, 0.8, 0.09)); line(a, 0.07, () => { for (const x of [-0.35, -0.08, 0.2]) { c.moveTo(x, -0.3); c.bezierCurveTo(x + 0.16, -0.48, x - 0.16, -0.64, x, -0.84); } }); },
      letter() { fill(k, () => rect(-0.9, -0.55, 1.8, 1.15)); line(g, 0.05, () => { c.moveTo(-0.88, -0.5); c.lineTo(0, 0.15); c.lineTo(0.88, -0.5); }); fill(a, () => { disc(-0.09, 0.14, 0.12); disc(0.09, 0.14, 0.12); poly(-0.2, 0.19, 0.2, 0.19, 0, 0.42); }); },
      wave() { for (let i = 0; i < 4; i++) fill(i % 2 ? a : k, () => { const y = -0.5 + i * 0.38; c.moveTo(-1.3, 1.2); c.lineTo(-1.3, y); for (let x = -1.3; x < 1.3; x += 0.65) c.bezierCurveTo(x + 0.2, y - 0.34, x + 0.42, y - 0.34, x + 0.42, y), c.quadraticCurveTo(x + 0.45, y + 0.14, x + 0.65, y); c.lineTo(1.3, 1.2); }); fill(a, () => disc(0.45, -0.85, 0.2)); },
      bird() { fill(k, () => { c.moveTo(-0.95, 0.45); c.quadraticCurveTo(-0.3, 0.15, -0.1, -0.3); c.quadraticCurveTo(0.1, -0.75, 0.5, -0.58); c.lineTo(0.92, -0.42); c.lineTo(0.62, -0.32); c.quadraticCurveTo(0.65, 0.35, 0, 0.45); c.lineTo(-0.35, 0.42); }); fill(a, () => { c.moveTo(-0.5, 0.25); c.quadraticCurveTo(0, 0.2, 0.25, -0.2); c.quadraticCurveTo(0.35, 0.3, -0.1, 0.36); }); fill(g, () => disc(0.45, -0.42, 0.05)); line(k, 0.05, () => { c.moveTo(0, 0.42); c.lineTo(0, 0.75); c.moveTo(0.18, 0.4); c.lineTo(0.18, 0.75); c.moveTo(-0.9, 0.78); c.lineTo(0.95, 0.72); }); },
      tree() { fill(k, () => { poly(-0.09, 1, 0.09, 1, 0.06, 0, -0.06, 0); disc(0, -0.35, 0.62); disc(-0.4, -0.05, 0.38); disc(0.42, -0.08, 0.36); }); fill(a, () => { for (const [x, y] of [[-0.3, -0.45], [0.2, -0.65], [0.05, -0.2], [0.45, -0.15], [-0.45, 0], [0.3, -0.38]]) disc(x, y, 0.08); }); },
      bee() { fill(k, () => { disc(0, 0.15, 0.32, 0.55); disc(0, -0.5, 0.22); }); fill(g, () => { rect(-0.32, 0, 0.64, 0.12); rect(-0.3, 0.26, 0.6, 0.12); }); c.globalAlpha = 0.85; fill(a, () => { disc(-0.52, -0.1, 0.48, 0.2, 0.5); disc(0.52, -0.1, 0.48, 0.2, -0.5); }); c.globalAlpha = 1; line(k, 0.04, () => { c.moveTo(-0.08, -0.65); c.lineTo(-0.25, -0.92); c.moveTo(0.08, -0.65); c.lineTo(0.25, -0.92); }); },
      moon() { fill(a, () => { c.arc(0, 0, 0.72, 0.6, 0.6 + Math.PI * 1.35); c.quadraticCurveTo(-0.35, 0, 0.6, 0.41); }); fill(k, () => { star(0.55, -0.4, 0.15, 4, 0.3); star(0.3, 0.05, 0.1, 4, 0.3); star(-0.75, 0.75, 0.12, 4, 0.3); star(0.75, 0.3, 0.09, 4, 0.3); }); },
      stairs() { fill(k, () => { c.moveTo(-1, 1); for (let i = 0; i < 6; i++) { c.lineTo(-1 + i * 0.33, 0.75 - i * 0.28); c.lineTo(-1 + (i + 1) * 0.33, 0.75 - i * 0.28); } c.lineTo(1, 1); }); fill(a, () => rect(0.42, -1.12, 0.36, 0.46)); },
      hand() { fill(k, () => { c.roundRect(-0.38, -0.05, 0.76, 0.85, 0.2); for (const [x, y] of [[-0.38, -0.75], [-0.18, -0.95], [0.02, -0.9], [0.21, -0.7]]) c.roundRect(x, y, 0.165, 0.95, 0.08); }); c.save(); c.translate(0.36, 0.35); c.rotate(0.7); fill(k, () => c.roundRect(-0.08, -0.62, 0.18, 0.75, 0.08)); c.restore(); fill(a, () => star(0, 0.34, 0.2)); },
      shell() { fill(k, () => { c.moveTo(0, 0.8); for (let i = 0; i <= 8; i++) { const t = Math.PI * (1.08 + (i * 0.84) / 8), q = Math.PI * (1.08 + ((i - 0.5) * 0.84) / 8); if (i) c.quadraticCurveTo(0.98 * Math.cos(q), 0.25 + 0.98 * Math.sin(q), 0.84 * Math.cos(t), 0.25 + 0.84 * Math.sin(t)); else c.lineTo(0.84 * Math.cos(t), 0.25 + 0.84 * Math.sin(t)); } }); line(a, 0.045, () => { for (let i = 1; i < 8; i++) { const t = Math.PI * (1.08 + (i * 0.84) / 8); c.moveTo(0, 0.72); c.lineTo(0.72 * Math.cos(t), 0.25 + 0.72 * Math.sin(t)); } }); },
      shapes() { fill(a, () => disc(-0.3, -0.35, 0.52)); fill(k, () => rect(0, -0.1, 0.85, 0.85)); fill(g, () => { c.arc(0.42, 0.32, 0.3, 0, Math.PI); }); fill(k, () => poly(-0.85, 0.85, -0.45, 0.2, -0.1, 0.85)); },
      rain() { line(k, 0.05, () => { for (let i = 0; i < 26; i++) { const x = -0.95 + ((i * 11) % 26) * 0.076, y = -0.9 + ((i * 7) % 13) * 0.14; c.moveTo(x, y); c.lineTo(x - 0.05, y + 0.16); } }); fill(a, () => { c.arc(0.1, 0.45, 0.42, Math.PI, 0); }); line(a, 0.05, () => { c.moveTo(0.1, 0.4); c.lineTo(0.1, 0.85); c.arc(0.02, 0.85, 0.08, 0, Math.PI); }); },
      crown() { fill(k, () => poly(-0.8, 0.5, -0.95, -0.4, -0.45, 0.02, 0, -0.7, 0.45, 0.02, 0.95, -0.4, 0.8, 0.5)); fill(k, () => { rect(-0.8, 0.58, 1.6, 0.14); disc(-0.95, -0.46, 0.09); disc(0, -0.78, 0.1); disc(0.95, -0.46, 0.09); }); fill(g, () => { poly(0, 0.05, 0.12, 0.24, 0, 0.42, -0.12, 0.24); disc(-0.48, 0.28, 0.07); disc(0.48, 0.28, 0.07); }); },
      compass() { line(k, 0.05, () => { disc(0, 0, 0.88); disc(0, 0, 0.74); }); fill(k, () => star(0, 0, 0.72, 4, 0.2)); c.save(); c.rotate(Math.PI / 4); fill(a, () => star(0, 0, 0.5, 4, 0.24)); c.restore(); fill(g, () => disc(0, 0, 0.09)); },
      moth() { fill(k, () => { for (const s of [-1, 1]) { c.moveTo(0, -0.2); c.bezierCurveTo(s * 0.5, -0.95, s * 1.1, -0.75, s * 0.95, -0.35); c.quadraticCurveTo(s * 0.8, 0.15, 0, 0.1); c.moveTo(0, 0.05); c.bezierCurveTo(s * 0.7, 0.1, s * 0.85, 0.7, s * 0.45, 0.85); c.quadraticCurveTo(s * 0.15, 0.7, 0, 0.3); } disc(0, 0.1, 0.09, 0.45); }); fill(a, () => { disc(-0.6, -0.38, 0.14); disc(0.6, -0.38, 0.14); disc(-0.42, 0.45, 0.09); disc(0.42, 0.45, 0.09); }); fill(g, () => { disc(-0.6, -0.38, 0.06); disc(0.6, -0.38, 0.06); }); line(k, 0.03, () => { c.moveTo(0, -0.3); c.quadraticCurveTo(-0.1, -0.7, -0.3, -0.85); c.moveTo(0, -0.3); c.quadraticCurveTo(0.1, -0.7, 0.3, -0.85); }); },
      lantern() { const r = c.createRadialGradient(0, 0.1, 0.1, 0, 0.1, 1.1); r.addColorStop(0, a); r.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.7; fill(r, () => disc(0, 0.1, 1.1)); c.globalAlpha = 1; fill(k, () => { rect(-0.42, 0.66, 0.84, 0.14); poly(-0.42, -0.42, 0.42, -0.42, 0.18, -0.68, -0.18, -0.68); rect(-0.38, -0.42, 0.07, 1.1); rect(0.31, -0.42, 0.07, 1.1); }); line(k, 0.05, () => c.arc(0, -0.72, 0.17, Math.PI, 0)); fill(a, () => { c.moveTo(0, -0.25); c.quadraticCurveTo(0.28, 0.25, 0, 0.55); c.quadraticCurveTo(-0.28, 0.25, 0, -0.25); }); },
      dragon() { fill(k, () => { c.moveTo(-0.95, 0.75); c.quadraticCurveTo(-0.6, 0.3, -0.3, 0.35); c.quadraticCurveTo(-0.35, -0.2, 0.1, -0.55); c.lineTo(0.05, -0.85); c.lineTo(0.3, -0.65); c.quadraticCurveTo(0.65, -0.65, 0.92, -0.35); c.lineTo(0.88, -0.18); c.lineTo(0.42, -0.22); c.quadraticCurveTo(0.3, 0, 0.45, 0.3); c.quadraticCurveTo(0.55, 0.75, 0.15, 0.82); }); fill(a, () => { poly(-0.15, 0.1, -0.95, -0.65, -0.62, -0.05, -0.85, 0.05, -0.45, 0.2, -0.5, 0.35); disc(0.44, -0.46, 0.06); }); fill(k, () => { rect(-0.12, 0.7, 0.16, 0.26); rect(0.22, 0.7, 0.16, 0.26); }); },
      planet() { c.save(); c.rotate(-0.35); line(k, 0.09, () => { c.ellipse(0, 0, 0.98, 0.26, 0, Math.PI, P2); }); fill(a, () => disc(0, 0, 0.56)); line(g, 0.05, () => { c.moveTo(-0.5, -0.18); c.lineTo(0.5, -0.18); c.moveTo(-0.54, 0.14); c.lineTo(0.54, 0.14); }); line(k, 0.09, () => { c.ellipse(0, 0, 0.98, 0.26, 0, 0, Math.PI); }); c.restore(); fill(k, () => { for (const [x, y] of [[-0.8, -0.75], [0.7, -0.8], [0.85, 0.7], [-0.6, 0.85], [0.2, -0.95]]) disc(x, y, 0.035); }); },
      rocket() { c.save(); c.rotate(0.35); fill(k, () => { c.moveTo(0, -1); c.quadraticCurveTo(0.45, -0.45, 0.28, 0.45); c.lineTo(-0.28, 0.45); c.quadraticCurveTo(-0.45, -0.45, 0, -1); }); fill(a, () => { poly(-0.28, 0.1, -0.62, 0.62, -0.25, 0.48); poly(0.28, 0.1, 0.62, 0.62, 0.25, 0.48); poly(-0.16, 0.5, 0.16, 0.5, 0, 1.05); disc(0, -0.3, 0.16); }); fill(g, () => disc(0, -0.3, 0.09)); c.restore(); },
      radio() { line(k, 0.05, () => { for (let i = 1; i < 6; i++) c.moveTo(0.18 * i, 0), c.arc(0, 0, 0.18 * i, 0, P2); }); line(a, 0.06, () => { c.moveTo(0, 0); c.lineTo(0.62, -0.62); }); fill(a, () => { disc(0, 0, 0.09); disc(-0.35, 0.3, 0.07); }); },
      orbit() { line(k, 0.035, () => { for (let i = 0; i < 3; i++) { c.moveTo(0.95 * Math.cos(i * 1.047), 0.95 * Math.sin(i * 1.047)); c.ellipse(0, 0, 0.95, 0.34, i * 1.047, 0, P2); } }); fill(a, () => { disc(0, 0, 0.22); disc(0.82, 0.18, 0.09); disc(-0.55, 0.62, 0.09); disc(-0.3, -0.85, 0.09); }); },
      rings() { for (let i = 5; i > 0; i--) fill(i % 2 ? k : a, () => disc(0, 0, i * 0.18)); fill(g, () => disc(0, 0, 0.1)); },
      cat() { fill(k, () => { c.moveTo(-0.45, 0.9); c.quadraticCurveTo(-0.55, 0.1, -0.22, -0.15); disc(0, -0.38, 0.34); poly(-0.32, -0.45, -0.3, -0.95, -0.02, -0.66); poly(0.32, -0.45, 0.3, -0.95, 0.02, -0.66); }); fill(k, () => { c.moveTo(-0.45, 0.9); c.quadraticCurveTo(-0.5, -0.1, 0, -0.15); c.quadraticCurveTo(0.5, -0.1, 0.45, 0.9); }); line(k, 0.12, () => { c.moveTo(0.4, 0.8); c.bezierCurveTo(0.95, 0.85, 0.9, 0.2, 0.7, 0.15); }); fill(a, () => { disc(-0.13, -0.4, 0.07); disc(0.13, -0.4, 0.07); poly(-0.05, -0.27, 0.05, -0.27, 0, -0.2); }); fill(g, () => { disc(-0.13, -0.4, 0.025, 0.06); disc(0.13, -0.4, 0.025, 0.06); }); },
      fish() { fill(k, () => { c.moveTo(-0.5, 0); c.quadraticCurveTo(0.15, -0.75, 0.9, 0); c.quadraticCurveTo(0.15, 0.75, -0.5, 0); poly(-0.4, 0, -0.95, -0.4, -0.8, 0, -0.95, 0.4); }); fill(a, () => { disc(0.58, -0.08, 0.08); poly(0.05, -0.38, 0.3, -0.72, 0.45, -0.35); }); line(g, 0.04, () => { for (const x of [-0.1, 0.12, 0.32]) { c.moveTo(x, -0.2); c.quadraticCurveTo(x + 0.14, 0, x, 0.2); } }); },
      yarn() { fill(a, () => disc(-0.05, 0.1, 0.62)); line(g, 0.045, () => { for (let i = -2; i < 3; i++) { c.moveTo(-0.55 + i * 0.05, 0.1 + i * 0.16); c.quadraticCurveTo(0, -0.3 + i * 0.2, 0.48, 0.05 + i * 0.16); } }); line(k, 0.07, () => { c.moveTo(-0.7, -0.9); c.lineTo(0.35, 0.75); c.moveTo(0.75, -0.85); c.lineTo(-0.4, 0.8); }); fill(k, () => { disc(-0.7, -0.9, 0.1); disc(0.75, -0.85, 0.1); }); },
      church() { fill(k, () => { rect(-0.3, -0.35, 0.42, 1.25); poly(-0.36, -0.33, 0.18, -0.33, -0.09, -1); rect(0.1, 0.2, 0.75, 0.7); poly(0.05, 0.22, 0.95, 0.22, 0.78, -0.12, 0.1, -0.12); }); fill(a, () => { c.arc(-0.09, -0.02, 0.1, Math.PI, 0); rect(-0.19, -0.02, 0.2, 0.2); for (const x of [0.25, 0.5]) { c.moveTo(x + 0.16, 0.45); c.arc(x + 0.08, 0.45, 0.08, Math.PI, 0); rect(x, 0.45, 0.16, 0.22); } }); fill(g, () => rect(-0.19, 0.55, 0.2, 0.35)); },
      flower() { for (const [x, y, s, q] of [[-0.35, -0.25, 0.5, a], [0.42, -0.45, 0.42, a], [0.12, 0.3, 0.45, k]]) { line(k, 0.05, () => { c.moveTo(x, y); c.quadraticCurveTo(x * 0.4, 0.6, 0, 1); }); fill(q, () => { for (let i = 0; i < 7; i++) { const t = (i * P2) / 7; disc(x + s * 0.55 * Math.cos(t), y + s * 0.55 * Math.sin(t), s * 0.4); } }); fill(q === a ? k : a, () => disc(x, y, s * 0.32)); } },
      bridge() { line(k, 0.07, () => { c.moveTo(-1.1, 0.4); c.lineTo(1.1, 0.4); c.moveTo(-0.5, -0.8); c.lineTo(-0.5, 0.9); c.moveTo(0.5, -0.8); c.lineTo(0.5, 0.9); }); line(a, 0.04, () => { c.moveTo(-1.1, 0.2); c.quadraticCurveTo(-0.8, 0, -0.5, -0.78); c.quadraticCurveTo(0, 0.85, 0.5, -0.78); c.quadraticCurveTo(0.8, 0, 1.1, 0.2); for (let x = -0.38; x < 0.45; x += 0.127) { c.moveTo(x, 0.38); c.lineTo(x, -0.78 + 0.82 * (1 - (x / 0.5) ** 2)); } }); },
      dots() { for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) fill(i === 6 && j === 3 ? a : k, () => disc(-0.88 + i * 0.22, -0.88 + j * 0.22, 0.075)); },
      mushroom() { fill(a, () => { c.moveTo(-0.85, 0.05); c.bezierCurveTo(-0.8, -1.05, 0.8, -1.05, 0.85, 0.05); c.closePath(); }); fill(k, () => { c.moveTo(-0.2, 0.05); c.quadraticCurveTo(-0.14, 0.5, -0.3, 0.92); c.lineTo(0.3, 0.92); c.quadraticCurveTo(0.14, 0.5, 0.2, 0.05); }); fill(g, () => { disc(-0.4, -0.3, 0.12); disc(0.1, -0.55, 0.14); disc(0.45, -0.2, 0.1); disc(-0.02, -0.14, 0.07); }); },
      bolt() { fill(a, () => poly(0.25, -1, -0.55, 0.15, -0.05, 0.15, -0.25, 1, 0.58, -0.25, 0.08, -0.25)); },
      arrow() { fill(a, () => poly(-0.95, 0.75, -0.3, 0.05, 0, 0.3, 0.5, -0.3, 0.25, -0.52, 0.95, -0.72, 0.85, 0, 0.66, -0.16, 0.02, 0.6, -0.28, 0.36, -0.75, 0.88)); },
      face() { fill(k, () => { c.globalAlpha = 0.18; disc(0, -0.1, 1.05); }); c.globalAlpha = 1; fill(a, () => { disc(0, -0.28, 0.43, 0.54); poly(-0.18, 0.1, 0.18, 0.1, 0.22, 0.6, -0.22, 0.6); c.moveTo(-0.95, 1.15); c.quadraticCurveTo(-0.8, 0.45, 0, 0.45); c.quadraticCurveTo(0.8, 0.45, 0.95, 1.15); }); c.globalAlpha = 0.5; fill('#120c0a', () => { c.moveTo(-0.46, -0.15); c.bezierCurveTo(-0.66, -1.12, 0.66, -1.12, 0.47, -0.15); c.quadraticCurveTo(0.42, -0.5, 0.12, -0.56); c.quadraticCurveTo(-0.32, -0.55, -0.46, -0.15); }); c.globalAlpha = 1; },
      plate() { fill(k, () => disc(0, 0, 0.92)); fill('#fbf8f0', () => disc(0, 0, 0.84)); fill('#eee8da', () => disc(0, 0, 0.6)); fill(a, () => { disc(-0.16, -0.05, 0.32); disc(0.22, 0.16, 0.24); }); fill('#c8452e', () => { disc(-0.26, -0.14, 0.09); disc(0.02, 0.06, 0.1); disc(0.25, 0.1, 0.08); }); fill('#4a7a34', () => { disc(0.1, -0.28, 0.15, 0.06, 0.6); disc(-0.12, 0.2, 0.15, 0.06, -0.5); disc(0.35, 0.28, 0.12, 0.05, 1); }); },
      pan() { fill(k, () => disc(-0.15, 0.05, 0.72)); fill('#23211f', () => disc(-0.15, 0.05, 0.62)); c.save(); c.rotate(-0.6); fill(k, () => c.roundRect(0.5, -0.02, 0.75, 0.17, 0.08)); c.restore(); fill('#fdfaf0', () => { disc(-0.3, 0, 0.28, 0.24); disc(0.1, 0.22, 0.24); }); fill(a, () => { disc(-0.3, 0, 0.11); disc(0.1, 0.22, 0.1); }); },
      bowl() { line(a, 0.05, () => { for (const x of [-0.3, 0, 0.3]) { c.moveTo(x, -0.35); c.bezierCurveTo(x + 0.16, -0.52, x - 0.16, -0.7, x, -0.9); } }); fill(k, () => { c.moveTo(-0.85, 0); c.lineTo(0.85, 0); c.quadraticCurveTo(0.75, 0.75, 0.3, 0.8); c.lineTo(-0.3, 0.8); c.quadraticCurveTo(-0.75, 0.75, -0.85, 0); }); fill(a, () => { for (let i = 0; i < 6; i++) disc(-0.62 + i * 0.25, 0, 0.17, 0.12); }); line(k, 0.05, () => { c.moveTo(0.2, -0.05); c.lineTo(0.9, -0.8); c.moveTo(0.32, -0.02); c.lineTo(1, -0.7); }); },
      train() { fill(k, () => { c.roundRect(-0.85, -0.25, 1.1, 0.65, 0.2); rect(0.15, -0.65, 0.65, 1.05); rect(-0.68, -0.6, 0.18, 0.4); rect(0.08, -0.75, 0.8, 0.12); }); fill(a, () => { rect(0.3, -0.45, 0.34, 0.32); disc(-0.4, -0.8, 0.16); disc(-0.15, -0.92, 0.12); poly(-0.85, 0.38, -1.05, 0.7, -0.75, 0.7); }); wheel(-0.52, 0.55, 0.2); wheel(-0.05, 0.55, 0.2); wheel(0.5, 0.5, 0.27); },
      anchor() { line(k, 0.12, () => { c.moveTo(0, -0.55); c.lineTo(0, 0.85); c.moveTo(-0.38, -0.3); c.lineTo(0.38, -0.3); c.moveTo(-0.72, 0.25); c.quadraticCurveTo(-0.6, 0.85, 0, 0.85); c.quadraticCurveTo(0.6, 0.85, 0.72, 0.25); }); line(a, 0.1, () => disc(0, -0.73, 0.17)); },
      umbrella() { fill(a, () => { c.moveTo(-0.9, 0.05); c.bezierCurveTo(-0.8, -1.05, 0.8, -1.05, 0.9, 0.05); c.quadraticCurveTo(0.6, -0.18, 0.3, 0.05); c.quadraticCurveTo(0, -0.18, -0.3, 0.05); c.quadraticCurveTo(-0.6, -0.18, -0.9, 0.05); }); line(k, 0.07, () => { c.moveTo(0, -0.9); c.lineTo(0, 0.7); c.arc(-0.14, 0.7, 0.14, 0, Math.PI); }); },
      coat() { fill(k, () => { poly(-0.32, -0.7, 0.32, -0.7, 0.62, -0.45, 0.55, 1, -0.55, 1, -0.62, -0.45); poly(-0.6, -0.45, -0.88, 0.5, -0.62, 0.55, -0.45, 0); poly(0.6, -0.45, 0.88, 0.5, 0.62, 0.55, 0.45, 0); }); line(a, 0.04, () => { c.moveTo(0, -0.4); c.lineTo(0, 0.98); c.moveTo(-0.3, -0.7); c.lineTo(0, -0.2); c.lineTo(0.3, -0.7); }); fill(a, () => { for (const y of [0, 0.25, 0.5]) disc(0.1, y, 0.04); }); },
      digger() { fill(a, () => { c.roundRect(-0.75, -0.1, 0.95, 0.45, 0.06); rect(-0.55, -0.6, 0.5, 0.55); }); fill(g, () => rect(-0.45, -0.5, 0.32, 0.32)); line(a, 0.12, () => { c.moveTo(0.15, 0); c.lineTo(0.5, -0.75); c.lineTo(0.88, -0.1); }); fill(k, () => { poly(0.7, -0.15, 1.02, -0.1, 0.95, 0.25, 0.65, 0.12); c.roundRect(-0.85, 0.38, 1.15, 0.3, 0.15); }); },
      duck() { fill(a, () => { disc(-0.1, 0.35, 0.62, 0.42); disc(0.32, -0.32, 0.32); poly(-0.6, 0.3, -0.98, -0.1, -0.4, 0.05); }); fill('#f0702a', () => { poly(0.58, -0.4, 0.95, -0.26, 0.58, -0.16); }); fill(k, () => { disc(0.4, -0.4, 0.055); c.moveTo(-0.45, 0.25); c.quadraticCurveTo(-0.1, 0.7, 0.2, 0.2); c.quadraticCurveTo(-0.1, 0.35, -0.45, 0.25); rect(0.05, -0.68, 0.55, 0.07); rect(0.16, -0.95, 0.32, 0.3); }); },
      llama() { fill(k, () => { c.roundRect(-0.7, 0, 1.0, 0.5, 0.22); c.roundRect(0.08, -0.75, 0.28, 1, 0.12); c.roundRect(0.1, -0.85, 0.5, 0.26, 0.1); poly(0.12, -0.8, 0.14, -1.1, 0.24, -0.82); for (const x of [-0.62, -0.42, 0, 0.16]) rect(x, 0.4, 0.13, 0.55); }); fill(a, () => { poly(-0.45, -0.02, 0.0, -0.02, 0.05, 0.32, -0.5, 0.32); disc(0.38, -0.75, 0.035); }); },
      whale() { fill(k, () => { c.moveTo(-0.8, 0.1); c.bezierCurveTo(-0.7, -0.6, 0.5, -0.6, 0.62, 0); c.quadraticCurveTo(0.8, -0.05, 0.75, -0.4); c.quadraticCurveTo(1.05, -0.35, 1, -0.6); c.quadraticCurveTo(1.15, 0.2, 0.7, 0.4); c.bezierCurveTo(0.3, 0.75, -0.75, 0.7, -0.8, 0.1); }); fill(a, () => { disc(-0.5, 0, 0.06); c.moveTo(-0.78, 0.25); c.bezierCurveTo(-0.5, 0.45, 0, 0.45, 0.35, 0.45); c.bezierCurveTo(0, 0.68, -0.65, 0.6, -0.78, 0.25); }); line(k, 0.07, () => { c.moveTo(-0.2, -0.5); c.quadraticCurveTo(-0.2, -0.9, -0.45, -0.85); c.moveTo(-0.2, -0.5); c.quadraticCurveTo(-0.2, -0.95, 0.08, -0.85); }); },
      bear() { fill(a, () => { disc(-0.45, -0.62, 0.22); disc(0.45, -0.62, 0.22); disc(0, -0.2, 0.62); c.roundRect(-0.6, 0.25, 1.2, 0.75, 0.35); }); fill('#f4dcb0', () => { disc(0, 0, 0.27, 0.22); }); fill(k, () => { disc(0, -0.1, 0.09, 0.06); disc(-0.24, -0.3, 0.055); disc(0.24, -0.3, 0.055); }); line(k, 0.035, () => { c.moveTo(-0.1, 0.08); c.quadraticCurveTo(0, 0.02, 0.1, 0.08); }); },
      snail() { fill(k, () => { c.moveTo(-0.95, 0.7); c.quadraticCurveTo(0, 0.4, 0.45, 0.45); c.quadraticCurveTo(0.55, 0, 0.62, -0.3); c.quadraticCurveTo(0.95, -0.35, 0.9, 0); c.quadraticCurveTo(0.85, 0.7, 0.4, 0.75); }); fill(a, () => disc(-0.12, 0.08, 0.52)); line(g, 0.07, () => { for (let t = 0; t < 14; t += 0.3) { const r = 0.03 + t * 0.03; c[t ? 'lineTo' : 'moveTo'](-0.12 + r * Math.cos(t), 0.08 + r * Math.sin(t)); } }); line(k, 0.05, () => { c.moveTo(0.68, -0.28); c.lineTo(0.6, -0.65); c.moveTo(0.82, -0.28); c.lineTo(0.92, -0.62); }); },
      bus() { fill(a, () => c.roundRect(-0.95, -0.5, 1.9, 0.95, 0.14)); fill(k, () => { for (let i = 0; i < 4; i++) rect(-0.82 + i * 0.36, -0.34, 0.27, 0.3); rect(0.62, -0.34, 0.24, 0.62); rect(-0.95, 0.12, 1.5, 0.08); disc(-0.52, 0.48, 0.2); disc(0.5, 0.48, 0.2); }); fill(g, () => { disc(-0.52, 0.48, 0.08); disc(0.5, 0.48, 0.08); }); },
      car() { fill(a, () => { c.moveTo(-0.98, 0.35); c.lineTo(-0.95, 0.02); c.quadraticCurveTo(-0.5, -0.08, -0.4, -0.12); c.quadraticCurveTo(-0.1, -0.48, 0.25, -0.46); c.quadraticCurveTo(0.6, -0.42, 0.75, -0.08); c.lineTo(0.98, 0); c.lineTo(0.98, 0.35); }); fill(g, () => poly(-0.24, -0.1, 0, -0.34, 0.25, -0.35, 0.5, -0.1)); fill(k, () => { disc(-0.55, 0.36, 0.22); disc(0.55, 0.36, 0.22); }); fill(g, () => { disc(-0.55, 0.36, 0.1); disc(0.55, 0.36, 0.1); }); },
      ball() { c.save(); c.rotate(-0.6); fill('#8a4a24', () => { c.moveTo(-0.85, 0); c.quadraticCurveTo(0, -0.95, 0.85, 0); c.quadraticCurveTo(0, 0.95, -0.85, 0); }); line('#ffffff', 0.05, () => { c.moveTo(-0.3, 0); c.lineTo(0.3, 0); for (const x of [-0.2, 0, 0.2]) { c.moveTo(x, -0.09); c.lineTo(x, 0.09); } }); c.restore(); },
      robot() { fill(k, () => { c.roundRect(-0.5, -0.75, 1, 0.7, 0.12); c.roundRect(-0.6, 0.05, 1.2, 0.75, 0.1); rect(-0.9, 0.1, 0.2, 0.55); rect(0.7, 0.1, 0.2, 0.55); rect(-0.04, -1, 0.08, 0.26); disc(0, -1, 0.09); }); fill(a, () => { disc(-0.22, -0.45, 0.13); disc(0.22, -0.45, 0.13); rect(-0.26, -0.2, 0.52, 0.07); rect(-0.35, 0.22, 0.7, 0.36); }); fill(g, () => { disc(-0.22, -0.45, 0.05); disc(0.22, -0.45, 0.05); for (let i = 0; i < 3; i++) disc(-0.2 + i * 0.2, 0.4, 0.06); }); },
    };
  };

  // ---- the covers ------------------------------------------------------------------------------------------------
  const SERIF = 'Georgia, "Times New Roman", serif', SLAB = 'Rockwell, "Courier New", Georgia, serif', HEAVY = 'Impact, "Arial Black", "Arial Narrow", sans-serif', SANS = '"Franklin Gothic Medium", "Helvetica Neue", Arial, sans-serif', ROUND = '"Trebuchet MS", Verdana, sans-serif', PEN = '"Segoe Script", "Brush Script MT", "Comic Sans MS", cursive', OLD = '"Palatino Linotype", Palatino, Georgia, serif', JP = '"Yu Gothic", "Hiragino Sans", "Noto Sans JP", "MS Gothic", sans-serif';
  // words set as big as fits in w by h, in lines; returns the height used
  function set(c, text, font, weight, cx, y, w, h, o = {}) {
    const words = o.char ? [...text] : text.split(' '), J = o.char ? '' : ' ', sp = o.sp || 1.02; let best = null;
    for (let size = o.max || 60; size > 5; size -= 1) {
      c.font = `${weight} ${size}px ${font}`; const L = []; let q = '', ok = true;
      for (const d of words) { if (c.measureText(d).width > w) { ok = false; break; } const t = q ? q + J + d : d; if (c.measureText(t).width > w) { L.push(q); q = d; } else q = t; }
      if (!ok) continue; L.push(q); if (L.length * size * sp <= h) { best = { size, L }; break; }
    }
    if (!best) return 0;
    c.font = `${weight} ${best.size}px ${font}`; c.textAlign = o.al || 'center'; c.textBaseline = 'alphabetic';
    const H = best.L.length * best.size * sp, y0 = o.va === 'mid' ? y + (h - H) / 2 : o.va === 'end' ? y + h - H : y;
    best.L.forEach((l, i) => { const yy = y0 + best.size * (0.82 + i * sp); if (o.edge) { c.strokeStyle = o.edge; c.lineWidth = best.size * 0.14; c.lineJoin = 'round'; c.strokeText(l, cx, yy); } c.fillText(l, cx, yy); });
    return H;
  }
  const mix = (a, b, t) => { const h = (s) => (s.length === 4 ? [1, 2, 3].map((i) => parseInt(s[i] + s[i], 16)) : [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))), p = h(a), q = h(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const dim = (q) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(q.slice(i, i + 2), 16)); return 0.3 * r + 0.59 * g + 0.11 * b < 120; };
  // one front, FW by FH from its top left corner
  function front(c, b, i) {
    const [t, who, kind, art, g, k, a] = b, W = FW, H = FH, m = W / 2, up = (s) => s.toUpperCase();
    const pic = (x, y, r, kk = k, aa = a, gg = g) => { c.save(); c.translate(x, y); c.scale(r, r); (pics(c, kk, aa, gg)[art] || pics(c, kk, aa, gg).shapes)(); c.restore(); };
    const grad = (p, q, y0 = 0, y1 = H) => { const r = c.createLinearGradient(0, y0, 0, y1); r.addColorStop(0, p); r.addColorStop(1, q); return r; };
    const ink = (q) => { c.fillStyle = q; }, box = (x, y, w, h, q) => { c.fillStyle = q; c.fillRect(x, y, w, h); }, frame = (d, w, q) => { c.strokeStyle = q; c.lineWidth = w; c.strokeRect(d, d, W - 2 * d, H - 2 * d); };
    const seal = (x, y, r, q, p, l1, l2) => { ink(q); c.beginPath(); for (let j = 0; j < 36; j++) { const s = j % 2 ? r * 0.9 : r; c.lineTo(x + s * Math.cos((j * P2) / 36), y + s * Math.sin((j * P2) / 36)); } c.fill(); ink(p); set(c, l1, HEAVY, 400, x, y - r * 0.62, r * 1.5, r * 0.72, { max: r }); set(c, l2, SANS, 700, x, y + r * 0.12, r * 1.6, r * 0.4, { max: r }); };
    box(0, 0, W, H, g);
    if (kind === 'T' || kind === 'X') {
      box(0, 0, W, H, grad(mix(g, '#ffffff', kind === 'X' ? 0.03 : 0.16), mix(g, '#000000', 0.35))); const top = i % 2 === 0;
      c.globalAlpha = 0.95; pic(m, top ? 146 : 92, i % 3 ? 48 : 56, mix(k, g, 0.25), a, mix(g, '#000000', 0.2)); c.globalAlpha = 1;
      ink(k); if (top) { set(c, up(t), HEAVY, 400, m, 10, W - 14, 82, { max: 44, edge: mix(g, '#000000', 0.2) }); ink(a); set(c, up(who), SANS, 700, m, 200, W - 16, 16, { max: 14 }); }
      else { ink(a); set(c, up(who), HEAVY, 400, m, 9, W - 14, 26, { max: 24 }); ink(k); set(c, up(t), HEAVY, 400, m, 136, W - 14, 76, { max: 40, va: 'end', edge: mix(g, '#000000', 0.2) }); }
    } else if (kind === 'R') {
      const y = 128; ink(mix(g, '#ffffff', 0.35)); c.beginPath(); c.arc(m, y + 14, 66, 0, P2); c.fill(); pic(m, y + 16, 46); ink(k); set(c, t, i % 3 ? PEN : SERIF, 700, m, 9, W - 12, 74, { max: 34, sp: 1.08, edge: mix(g, '#ffffff', 0.1) }); ink(k); set(c, who, ROUND, 700, m, 203, W - 16, 14, { max: 12 });
      for (let j = 0; j < 9; j++) { ink(j % 2 ? a : k); c.beginPath(); c.arc(8 + ((j * 53) % 128), 88 + ((j * 37) % 108), 1.6, 0, P2); c.fill(); }
    } else if (kind === 'L') {
      const v = i % 3; if (v === 0) { ink(a); c.beginPath(); c.ellipse(24, 190, 80, 62, 0.4, 0, P2); c.fill(); ink(mix(g, k, 0.25)); c.beginPath(); c.ellipse(130, 60, 60, 74, -0.3, 0, P2); c.fill(); } else if (v === 1) { for (let j = 0; j < 7; j++) box(0, 96 + j * 18, W, 9, mix(g, j % 2 ? a : k, 0.22)); } else { box(0, 118, W, 104, mix(g, a, 0.4)); }
      pic(m, 150, 42, k, a, g); ink(k); set(c, t, v === 1 ? OLD : SERIF, v === 2 ? 400 : 700, m, 14, W - 20, 76, { max: 30, sp: 1.1 }); ink(k); set(c, who, SERIF, 'italic 400', m, 201, W - 20, 14, { max: 12.5 }); c.font = `400 5px ${SANS}`; c.textAlign = 'center'; c.fillText('A  N O V E L', m, 100);
    } else if (kind === 'F') {
      box(0, 0, W, H, grad(mix(g, '#ffffff', 0.12), mix(g, '#000000', 0.3))); frame(6, 1.6, a); frame(9.5, 0.6, a); for (const [x, y] of [[8, 8], [W - 8, 8], [8, H - 8], [W - 8, H - 8]]) { ink(a); c.beginPath(); c.moveTo(x, y - 7); c.lineTo(x + 7, y); c.lineTo(x, y + 7); c.lineTo(x - 7, y); c.fill(); }
      c.strokeStyle = a; c.lineWidth = 1; c.beginPath(); c.arc(m, 138, 46, 0, P2); c.stroke(); for (let j = 0; j < 24; j++) { const s = (j * P2) / 24; c.beginPath(); c.moveTo(m + 48 * Math.cos(s), 138 + 48 * Math.sin(s)); c.lineTo(m + (j % 2 ? 51 : 55) * Math.cos(s), 138 + (j % 2 ? 51 : 55) * Math.sin(s)); c.stroke(); }
      pic(m, 138, 36, k, a, g); ink(k); set(c, up(t), OLD, 700, m, 17, W - 28, 62, { max: 25, sp: 1.08 }); set(c, up(who), OLD, 700, m, 199, W - 30, 13, { max: 11 });
    } else if (kind === 'S') {
      box(0, 0, W, H, grad(g, mix(g, a, 0.45))); ink(mix(k, g, 0.3)); for (let j = 0; j < 60; j++) c.fillRect((j * 67) % W, (j * 41) % H, j % 7 ? 0.8 : 1.6, j % 7 ? 0.8 : 1.6); pic(m, 100, 56); ink(k); set(c, up(t), i % 2 ? SANS : ROUND, 700, m, 160, W - 18, 40, { max: 22, sp: 1.08, va: 'mid' }); ink(a); set(c, up(who), ROUND, 700, m, 205, W - 20, 11, { max: 9 }); box(12, 201, W - 24, 0.8, a);
    } else if (kind === 'M') {
      box(0, 150, W, 72, mix(g, k, 0.35)); pic(m, 144, 50, k, a, g); c.fillStyle = mix(g, '#ffffff', 0.55); c.beginPath(); c.roundRect(9, 9, W - 18, 78, 9); c.fill(); c.strokeStyle = a; c.lineWidth = 2; c.stroke(); ink(mix(k, '#1a1014', k === '#fff8e4' || k === '#f6ecd0' || k === '#fbe8d0' ? 0.95 : 0)); set(c, t, SLAB, 700, m, 14, W - 28, 66, { max: 26, va: 'mid', sp: 1.05 }); box(0, 199, W, 23, a); ink('#ffffff'); set(c, who, ROUND, 700, m, 204, W - 16, 13, { max: 12 });
    } else if (kind === 'N') {
      ink(k); const h = set(c, t, SANS, 700, 11, 13, W - 20, 100, { max: 36, al: 'left', sp: 1 }); pic(m, Math.min(154, Math.max(146, 22 + h + 40)), 36); ink(a); set(c, who, SANS, 700, 11, 202, W - 22, 13, { max: 11, al: 'left' }); box(11, 7, 34, 3, a);
    } else if (kind === 'H') {
      ink(k); set(c, up(t), HEAVY, 400, m, 12, W - 14, 124, { max: 52, va: 'mid', sp: 1.04 }); c.globalAlpha = 0.95; pic(m, 164, 27); c.globalAlpha = 1; ink(k); set(c, who, SANS, 700, m, 202, W - 16, 13, { max: 12 });
    } else if (kind === 'B') {
      box(0, 0, W, H, grad(mix(g, '#ffffff', 0.3), mix(g, '#000000', 0.25))); pic(m, 118, 88, mix(g, '#ffffff', 0.5), a, g); box(0, 150, W, 72, 'rgba(0,0,0,0.34)'); ink('#ffffff'); set(c, up(who), SANS, 700, m, 10, W - 14, 26, { max: 20 }); ink(k === '#1a1a1a' ? '#ffffff' : k); set(c, t, SERIF, 700, m, 158, W - 18, 46, { max: 26, va: 'mid' }); ink('#ffffff'); set(c, 'A MEMOIR', SANS, 400, m, 209, W, 8, { max: 6.5 });
    } else if (kind === 'C') {
      pic(m, 140, 58); ink(k); set(c, t, i % 2 ? SLAB : SERIF, 700, m, 12, W - 16, 56, { max: 32, va: 'mid' }); set(c, up(who), ROUND, 700, m, 206, W - 18, 11, { max: 10 }); box(30, 73, W - 60, 1.2, a);
    } else if (kind === 'Y') {
      box(0, 0, W, H, grad(mix(g, '#ffffff', 0.12), mix(g, '#000000', 0.15))); pic(m, 78, 52); box(0, 134, W, 60, k); box(0, 137, W, 0.8, g); box(0, 190, W, 0.8, g); ink(g); set(c, up(t), OLD, 700, m, 140, W - 16, 48, { max: 24, va: 'mid', sp: 1.05 }); ink(k); set(c, who, OLD, 700, m, 201, W - 16, 13, { max: 11.5 });
    } else if (kind === 'K') {
      box(0, 0, W, H, grad(mix(g, '#ffffff', 0.25), g)); ink(mix(g, '#2a7a3a', 0.45)); c.beginPath(); c.ellipse(m, 228, 120, 52, 0, 0, P2); c.fill(); ink('rgba(255,255,255,0.65)'); for (const [x, y] of [[26, 92], [118, 84]]) { c.beginPath(); c.ellipse(x, y, 15, 7, 0, 0, P2); c.ellipse(x + 7, y - 5, 9, 7, 0, 0, P2); c.fill(); } pic(m, 142, 50); ink(k); set(c, t, '"Comic Sans MS", "Trebuchet MS", cursive', 700, m, 8, W - 12, 72, { max: 32, va: 'mid', edge: mix(g, dim(k) ? '#ffffff' : '#000000', 0.45) }); ink(k); set(c, who, ROUND, 700, m, 205, W - 16, 13, { max: 11 });
    } else if (kind === 'J') {
      pic(m, 128, 50); ink(k); set(c, t, i % 2 ? SERIF : SANS, 700, m, 10, W - 16, 40, { max: 34 }); set(c, who, SANS, 400, m, 203, W - 16, 12, { max: 9 }); frame(4, 0.8, k);
    } else if (kind === 'G') {
      box(0, 0, W, H, grad(mix(g, '#ffffff', 0.3), mix(g, a, 0.3))); pic(m, 130, 76, mix(k, g, 0.1), a, g); ink(k); set(c, t, i % 3 ? HEAVY : SERIF, 700, m, 5, W - 6, 42, { max: 44 }); ink(a); set(c, who, HEAVY, 400, 7, 142, 78, 40, { max: 20, al: 'left', edge: '#ffffff' }); for (const [y, w] of [[60, 34], [66, 42], [72, 28], [94, 38], [100, 30]]) box(7, y, w, 2.6, k); for (const [y, w] of [[88, 36], [94, 30], [100, 40], [176, 44], [182, 34], [188, 40]]) box(W - 7 - w, y, w, 2.6, k); box(7, 196, 26, 18, '#ffffff'); for (let j = 0; j < 12; j++) box(9 + j * 1.9, 198, j % 3 ? 0.8 : 1.2, 14, '#111111');
    } else if (kind === 'O') {
      const r = c.createRadialGradient(m, 140, 8, m, 140, 130); r.addColorStop(0, mix(g, '#ffffff', 0.6)); r.addColorStop(1, g); box(0, 0, W, H, r); c.globalAlpha = 0.22; for (let j = 0; j < 14; j++) { ink(a); c.beginPath(); c.moveTo(m, 140); c.arc(m, 140, 190, (j * P2) / 14, ((j + 0.5) * P2) / 14); c.fill(); } c.globalAlpha = 1;
      pic(m, 142, 62, '#16161c', a, k); box(4, 4, 25, 32, '#ffffff'); ink('#111111'); set(c, who, HEAVY, 400, 16.5, 8, 22, 14, { max: 13 }); box(8, 25, 17, 2, a); box(8, 29, 17, 2, a); ink(k); set(c, t, HEAVY, 400, m + 13, 5, W - 40, 58, { max: 34, edge: dim(k) ? '#ffffff' : '#16161c', va: 'mid' }); box(0, H - 13, W, 13, '#16161c'); ink('#ffffff'); set(c, ['THE END IS NEAR!', 'NOTHING WILL BE THE SAME', 'SPECIAL DOUBLE ISSUE', 'WHO IS THE TRAITOR?'][i % 4], SANS, 700, m, H - 11, W - 10, 10, { max: 8 });
    } else if (kind === 'A') {
      box(0, 0, W, H, mix(g, '#ffffff', 0.35)); c.globalAlpha = 0.5; c.strokeStyle = '#ffffff'; c.lineWidth = 2; for (let j = 0; j < 40; j++) { const s = (j * P2) / 40; c.beginPath(); c.moveTo(m + 60 * Math.cos(s), 130 + 60 * Math.sin(s)); c.lineTo(m + 170 * Math.cos(s), 130 + 170 * Math.sin(s)); c.stroke(); } c.globalAlpha = 1; pic(m - 8, 134, 56, '#1c1c24', a, '#ffffff'); ink(k); const T = [...t], q = Math.min(30, 180 / T.length); c.font = `900 ${q}px ${JP}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; T.forEach((d, j) => { c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeText(d, W - 19, 8 + q * (0.9 + j)); }); ink(dim(k) || k === '#c81e1e' || k === '#d01e2a' ? k : '#1c1c24'); T.forEach((d, j) => c.fillText(d, W - 19, 8 + q * (0.9 + j))); ink(a); c.beginPath(); c.arc(19, 20, 13, 0, P2); c.fill(); ink('#ffffff'); set(c, who, HEAVY, 400, 19, 11, 22, 19, { max: 18 }); box(0, H - 12, W, 12, a);
    } else {
      box(0, 0, W, H, grad(mix(g, '#ffffff', 0.18), mix(g, '#000000', 0.3))); pic(m, 128, 62); ink(k); set(c, t, i % 2 ? OLD : HEAVY, 700, m, 9, W - 16, 56, { max: 34, va: 'mid', edge: dim(k) ? '#fff6e0' : mix(g, '#000000', 0.4) }); box(0, 202, W, 20, a); ink('#ffffff'); set(c, who, SANS, 700, m, 206, W - 12, 12, { max: 10 }); frame(3, 1.4, a);
    }
    if ('TRFM'.includes(kind) && i % 5 === 1) seal(W - 21, kind === 'M' ? 104 : 112, 16, '#d8a62a', '#2a1a08', 'No. 1', 'BESTSELLER'); // (a sticker on one in five)
    // (print: a soft fold by the hinge, light on the free edge)
    const s = c.createLinearGradient(0, 0, 12, 0); s.addColorStop(0, 'rgba(0,0,0,0.22)'); s.addColorStop(0.35, 'rgba(255,255,255,0.10)'); s.addColorStop(0.6, 'rgba(0,0,0,0.12)'); s.addColorStop(1, 'rgba(0,0,0,0)'); if (!'GO'.includes(kind)) { c.fillStyle = s; c.fillRect(0, 0, 12, H); }
  }
  // its spine, SW by FH: the title run down it, the writer below, a mark at the foot
  function spine(c, b, i) {
    const [t, who, kind, art, g0, k, a] = b, W = SW, H = FH, dark = kind === 'T' || kind === 'X', g = kind === 'A' ? '#ffffff' : dark ? mix(g0, '#000000', 0.1) : g0; c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (i % 3 === 0) { c.fillStyle = a; c.fillRect(0, 0, W, 9); c.fillRect(0, H - 24, W, 2); } else if (i % 3 === 1) { c.fillStyle = mix(g, a, 0.6); c.fillRect(0, 160, W, H - 160); }
    if (kind === 'A') { const T = [...t], q = Math.min(17, 150 / T.length); c.fillStyle = '#1c1c24'; c.font = `900 ${q}px ${JP}`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; T.forEach((d, j) => c.fillText(d, W / 2, 14 + q * (0.9 + j))); c.fillStyle = a; c.fillRect(0, 176, W, 24); c.fillStyle = '#ffffff'; set(c, who, HEAVY, 400, W / 2, 180, W - 4, 16, { max: 15 }); }
    else {
      const heavy = 'TXH'.includes(kind), face = heavy ? HEAVY : 'LRFYB'.includes(kind) ? SERIF : 'KM'.includes(kind) ? ROUND : SANS; c.save(); c.translate(W / 2, 0); c.rotate(Math.PI / 2); c.fillStyle = k;
      set(c, heavy || 'FSY'.includes(kind) ? t.toUpperCase() : t, face, heavy ? 400 : 700, 14, -W / 2 + 2, 120, W - 4, { al: 'left', max: 15, va: 'mid', sp: 0.98 }); c.fillStyle = i % 3 === 1 ? k : mix(k, a, 0.4); set(c, who.split(' ').slice(-1)[0].toUpperCase(), SANS, 700, 190, -W / 2 + 3, 50, W - 6, { al: 'right', max: 11, va: 'mid' }); c.restore();
    }
    c.save(); c.translate(W / 2, H - 13); c.scale(8, 8); (pics(c, k, a, g)[art] || pics(c, k, a, g).shapes)(); c.restore();
    const s = c.createLinearGradient(0, 0, W, 0); s.addColorStop(0, 'rgba(0,0,0,0.28)'); s.addColorStop(0.3, 'rgba(255,255,255,0.12)'); s.addColorStop(0.7, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,0.25)'); c.fillStyle = s; c.fillRect(0, 0, W, H);
  }
  // the whole sheet as RGBA bytes; without a canvas to draw on, each cell its ground alone
  const paintSheet = (L) => () => {
    const cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(PX, PX) : typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: PX, height: PX }) : null;
    if (!cv) { const d = new Uint8ClampedArray(PX * PX * 4).fill(255); return d; }
    const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#e8e2d4'; c.fillRect(0, 0, PX, PX);
    L.forEach((b, i) => { const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH; for (const [dx, w, fn] of [[1, FW, front], [FW + 3, SW, spine]]) { c.save(); c.beginPath(); c.rect(x + dx - 1, y, w + 2, FH + 4); c.clip(); c.fillStyle = b[4]; c.fillRect(x + dx - 1, y, w + 2, FH + 4); c.translate(x + dx, y + 2); fn(c, b, i); c.restore(); } });
    return c.getImageData(0, 0, PX, PX).data;
  };
  for (const [id, L] of [['print.books', BOOKS], ['print.press', PRESS]]) FM.lib[id] = { id, group: 'paper', tint: true, size: 1, px: PX, npx: 4, draw: paintSheet(L), finish: { rough: 0.42, metal: 0, env: 0.22, normal: 0 },
    paint(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.8); }, relief(P) { for (let y = 0; y < P.px; y++) for (let x = 0; x < P.px; x++) P.set(x, y, 0.5); } };

  // ---- laying them -------------------------------------------------------------------------------------------------
  const WHITE = [1, 1, 1], SHEET = (press) => (press ? ['print.press', PRESS] : ['print.books', BOOKS]);
  // a printed rectangle: middle o, half sizes along u (left to right as read) and v (up), facing u x v
  function lay(m, name, press, i, sp, o, u, hw, v, hh, k = WHITE) {
    const [mat, L] = SHEET(press); i %= L.length; const x = ((i % COLS) * CW + (sp ? FW + 3 : 1)) / PX, y = (Math.floor(i / COLS) * CH + 2) / PX, w = (sp ? SW : FW) / PX, h = FH / PX, n = K.cross(u, v), P = (a, b) => [0, 1, 2].map((q) => o[q] + u[q] * hw * a + v[q] * hh * b), U = (a, b) => [x + ((a + 1) / 2) * w, 1 - (y + ((1 - b) / 2) * h)];
    m.as(name, mat, () => { const A = P(-1, -1), B = P(1, -1), C = P(1, 1), D = P(-1, 1); m.triUV(A, B, C, n, k, null, null, null, U(-1, -1), U(1, -1), U(1, 1)); m.triUV(A, C, D, n, k, null, null, null, U(-1, -1), U(1, 1), U(-1, 1)); }, { solid: false, joint: true, sharp: true });
  }
  const LIFT = 0.0009, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], neg = (v) => v.map((q) => -q);
  const off = (o, n) => [0, 1, 2].map((q) => o[q] + n[q] * LIFT);
  F.prints = {
    BOOKS, PRESS, POOL, lay,
    // the color a book's block is painted: its own ground (the thriller's a little darker), as linear
    color: (i, press) => K.lin(parseInt((press ? PRESS : BOOKS)[i % 108][4].replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3').slice(1), 16)),
    hex: (i, press) => parseInt((press ? PRESS : BOOKS)[i % 108][4].replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3').slice(1), 16),
    // one from a pool, by a number 0..1
    pick: (pool, r) => { const L = POOL[pool] || POOL.all; return L[Math.min(L.length - 1, Math.floor(r * L.length))]; },
    // a front or spine on an upright face at y, looking along y (sg -1: toward -y): x from a to b, z from c to d
    front: (m, name, i, a, b, c, d, y, sg = -1, press = 0) => lay(m, name, press, i, 0, [(a + b) / 2, y + sg * LIFT, (c + d) / 2], sg < 0 ? X : neg(X), Math.abs(b - a) / 2, Z, (d - c) / 2),
    spine: (m, name, i, a, b, c, d, y, sg = -1, press = 0) => lay(m, name, press, i, 1, [(a + b) / 2, y + sg * LIFT, (c + d) / 2], sg < 0 ? X : neg(X), Math.abs(b - a) / 2, Z, (d - c) / 2),
    // a front looking up from a flat top at z, read by someone standing at -y (sg -1) or +y
    flat: (m, name, i, a, b, c, d, z, sg = -1, press = 0) => lay(m, name, press, i, 0, [(a + b) / 2, (c + d) / 2, z + LIFT], sg < 0 ? X : neg(X), Math.abs(b - a) / 2, sg < 0 ? Y : neg(Y), Math.abs(d - c) / 2),
    // the spine of a book lying flat: x from a to b along it, z from c to d, on the face at y
    lying: (m, name, i, a, b, c, d, y, sg = -1, press = 0) => lay(m, name, press, i, 1, [(a + b) / 2, y + sg * LIFT, (c + d) / 2], Z, (d - c) / 2, sg < 0 ? neg(X) : X, Math.abs(b - a) / 2),
    // a front on any face: its middle o, along it u (left to right) and v (up)
    face: (m, name, i, o, u, hw, v, hh, press = 0) => lay(m, name, press, i, 0, off(o, K.cross(u, v)), u, hw, v, hh),
  };
// ---- block letters -------------------------------------------------------------------------------------------------
  // Raised capitals for signs: F.words(m, name, mat, text, x, z, h, y0, y1, k, { wide, back }) sets text about x with its
  // feet at z, h tall (less when it would pass `wide`), y0..y1 deep, read from -y (back: from +y). Returns the box it took.
  // A letter is a few convex pieces that touch and never cross, in a box 1 high; F.letter gives one's pieces and width.
  const LW = 0.62, LT = 0.17, LC = 0.09, GLYPH = {};
  {
    const st = (x, a, b, lo, hi, out) => { const p = x + LT, L = out < 0; return [[x + (lo && L ? LC : 0), a], [p - (lo && !L ? LC : 0), a], ...(lo && !L ? [[p, a + LC]] : []), ...(hi && !L ? [[p, b - LC]] : []), [p - (hi && !L ? LC : 0), b], [x + (hi && L ? LC : 0), b], ...(hi && L ? [[x, b - LC]] : []), ...(lo && L ? [[x, a + LC]] : [])]; };
    const l = (a, b, lo, hi) => st(0, a, b, lo, hi, -1), r = (a, b, lo, hi, w = LW) => st(w - LT, a, b, lo, hi, 1), bar = (z, a = LT, b = LW - LT) => [[a, z], [b, z], [b, z + LT], [a, z + LT]], q = (...p) => p, T1 = 1 - LT, M = 0.415, d = LT * 1.12;
    const set = (ch, w, ...p) => { GLYPH[ch] = { w, p }; };
    set('A', LW, l(0, 1, 0, 1), r(0, 1, 0, 1), bar(T1), bar(0.34)); set('B', LW, l(0, 1), bar(0), bar(M), bar(T1), r(0, 0.5, 1, 1), r(0.5, 1, 1, 1)); set('C', LW, l(0, 1, 1, 1), bar(0), bar(T1), r(0, 0.32, 1, 0), r(0.68, 1, 0, 1)); set('D', LW, l(0, 1), bar(0), bar(T1), r(0, 1, 1, 1));
    set('E', 0.56, l(0, 1), bar(0, LT, 0.56), bar(M, LT, 0.5), bar(T1, LT, 0.56)); set('F', 0.55, l(0, 1), bar(M, LT, 0.48), bar(T1, LT, 0.55)); set('G', LW, l(0, 1, 1, 1), bar(0), bar(T1), r(0, 0.5, 1, 0), r(0.72, 1, 0, 1), bar(0.33, 0.32)); set('H', LW, l(0, 1), r(0, 1), bar(M)); set('I', LT, l(0, 1)); set('J', 0.58, l(0, 0.32, 1, 0), bar(0, LT, 0.58 - LT), r(0, 1, 1, 0, 0.58));
    set('K', 0.64, l(0, 1), q([LT, 0.4], [LT + 0.04, 0.38], [0.64, 1], [0.64 - d, 1], [LT, 0.6]), q([0.64 - d, 0], [0.64, 0], [0.375, 0.605], [0.27, 0.46])); set('L', 0.54, l(0, 1), bar(0, LT, 0.54)); set('M', 0.8, l(0, 1), r(0, 1, 0, 0, 0.8), q([0.4, 0.26], [0.4, 0.54], [LT, 1], [LT, 0.72]), q([0.4, 0.26], [0.8 - LT, 0.72], [0.8 - LT, 1], [0.4, 0.54])); set('N', 0.66, l(0, 1), r(0, 1, 0, 0, 0.66), q([0.66 - LT, 0], [0.66 - LT, 0.32], [LT, 1], [LT, 0.68]));
    set('O', LW, l(0, 1, 1, 1), bar(0), bar(T1), r(0, 1, 1, 1)); set('P', LW, l(0, 1), bar(T1), bar(0.36), r(0.36, 1, 1, 1)); set('Q', LW, l(0, 1, 1, 1), bar(0), bar(T1), r(0, 1, 1, 1), q([0.42, -0.12], [0.6, -0.12], [0.5, 0], [0.34, 0])); set('R', LW, l(0, 1), bar(T1), bar(0.36), r(0.36, 1, 1, 1), q([LW - d, 0], [LW, 0], [0.42, 0.36], [0.23, 0.36])); set('S', LW, l(0.415, 1, 1, 1), l(0, 0.3, 1, 0), bar(0), bar(M), bar(T1), r(0, 0.585, 1, 1), r(0.7, 1, 0, 1));
    set('T', 0.6, bar(T1, 0, 0.6), q([0.3 - LT / 2, 0], [0.3 + LT / 2, 0], [0.3 + LT / 2, T1], [0.3 - LT / 2, T1])); set('U', LW, l(0, 1, 1, 0), bar(0), r(0, 1, 1, 0)); set('V', 0.68, q([0.25, 0], [0.34, 0], [0.34, 0.25], [d, 1], [0, 1]), q([0.34, 0], [0.43, 0], [0.68, 1], [0.68 - d, 1], [0.34, 0.25])); set('W', 0.96, q([0.17, 0], [0.33, 0], [0.25, 0.3], [d * 0.9, 1], [0, 1]), q([0.33, 0], [0.48, 0.5], [0.48, 0.78], [0.41, 0.78], [0.25, 0.3]), q([0.63, 0], [0.71, 0.3], [0.55, 0.78], [0.48, 0.78], [0.48, 0.5]), q([0.63, 0], [0.79, 0], [0.96, 1], [0.96 - d * 0.9, 1], [0.71, 0.3]));
    set('X', 0.66, q([0, 0], [d, 0], [0.33, 0.32], [0.33, 0.68], [0.24, 0.5]), q([0.66 - d, 0], [0.66, 0], [0.42, 0.5], [0.33, 0.68], [0.33, 0.32]), q([0.24, 0.5], [0.33, 0.68], [d, 1], [0, 1]), q([0.42, 0.5], [0.66, 1], [0.66 - d, 1], [0.33, 0.68])); set('Y', 0.66, q([0.33 - LT / 2, 0], [0.33 + LT / 2, 0], [0.33 + LT / 2, 0.42], [0.33 - LT / 2, 0.42]), q([0.33 - LT / 2, 0.42], [0.33, 0.42], [0.33, 0.62], [d, 1], [0, 1]), q([0.33, 0.42], [0.33 + LT / 2, 0.42], [0.66, 1], [0.66 - d, 1], [0.33, 0.62])); set('Z', 0.58, bar(0, 0, 0.58), bar(T1, 0, 0.58), q([0, LT], [0.22, LT], [0.58, T1], [0.36, T1])); // (the numbers)
    set('0', LW, l(0, 1, 1, 1), bar(0), bar(T1), r(0, 1, 1, 1)); set('1', 0.36, q([0.36 - LT, 0], [0.36, 0], [0.36, 1], [0.36 - LT, 1]), q([0, 0.72], [0.36 - LT, 0.8], [0.36 - LT, 1], [0, 0.88])); set('2', LW, r(0.415, 1, 1, 1), l(0, 0.585, 0, 1), bar(0, LT, LW), bar(M), bar(T1), l(0.7, 1, 0, 1)); set('3', LW, r(0, 0.5, 1, 1), r(0.5, 1, 1, 1), bar(0), bar(M), bar(T1), l(0, 0.3, 1, 0), l(0.7, 1, 0, 1)); set('4', LW, l(0.28, 1), r(0, 1), bar(0.28));
    set('5', LW, l(0.415, 1), l(0, 0.3, 1, 0), bar(0), bar(M), bar(T1, LT, LW), r(0, 0.585, 1, 1)); set('6', LW, l(0, 1, 1, 1), bar(0), bar(M), bar(T1), r(0, 0.585, 1, 1), r(0.7, 1, 0, 1)); set('7', 0.6, bar(T1, 0, 0.6), q([0.1, 0], [0.1 + d, 0], [0.6, T1], [0.6 - d, T1])); set('8', LW, l(0, 0.5, 1, 1), l(0.5, 1, 1, 1), bar(0), bar(M), bar(T1), r(0, 0.5, 1, 1), r(0.5, 1, 1, 1)); set('9', LW, l(0.415, 1, 1, 1), l(0, 0.3, 1, 0), bar(0), bar(M), bar(T1), r(0, 1, 1, 1)); set('.', LT, q([0, 0], [LT, 0], [LT, LT], [0, LT]));
    set('&', LT, q([0, 0.4], [LT, 0.4], [LT, 0.57], [0, 0.57]));
  }
  // ---- Japanese lettering ----
  // A place in Japan has its signs in Japanese (spec.jp, set by the room: js/interiors.js roll): the words below are said so,
  // mostly in katakana with a few simple characters; a word with no line here stays as it is, as many there do. Strokes on a
  // grid 9 wide and high ("08 88 55": x y pairs), each a bar LS thick; the voiced and small ones are made from the plain ones.
  {
    const LS = 0.115, bars = (t, f) => { const out = []; for (const p of t.split(';')) { const q = p.split(' ').map((a) => f(+a[0] / 9, +a[1] / 9)); for (let i = 0; i + 1 < q.length; i++) { const [a, b] = [q[i], q[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = ((b[0] - a[0]) / l) * LS * 0.5, v = ((b[1] - a[1]) / l) * LS * 0.5, e = 0.8; out.push([[a[0] - u * e + v, a[1] - v * e - u], [b[0] + u * e + v, b[1] + v * e - u], [b[0] + u * e - v, b[1] + v * e + u], [a[0] - u * e - v, a[1] - v * e + u]]); } } return out; };
    const J = {}; for (const e of 'ア=08 88 55;46 43 20|イ=89 45 03;50 56|ウ=49 47;14 17 87 85 30|エ=18 78;48 41;01 81|オ=06 86;59 50 40;55 11|カ=06 86 81 60;39 35 10|キ=06 87;03 84;38 50|ク=39 05;37 87 84 20|ケ=29 04;17 87;57 54 20|コ=08 78 70;01 71|サ=06 86;28 23;68 64 30|シ=18 37;05 24;10 52 87|ス=18 78 64 00;44 80|セ=05 87 74;39 31 40 80|ソ=08 16;88 84 20|タ=39 05;37 87 84 20;35 63|チ=28 79;04 84;58 54 10|ツ=08 16;38 46;88 84 20|テ=18 78;05 85;45 43 10|ト=29 20;26 73|ナ=06 86;49 45 10|ニ=17 77;01 81|ネ=49 47;17 77 04;45 40;54 83|ノ=79 64 00|ハ=38 01;58 81|ヒ=18 11 20 80;14 75|フ=08 88 84 20|ヘ=03 36 81|ホ=06 86;49 40 30;24 11;64 71|マ=08 88 43;25 61|ミ=18 77;15 74;12 80|ム=49 11 72;64 80|メ=69 54 00;16 71|モ=18 78;05 85;38 31 40 80|ヤ=06 87 64;29 40|ユ=17 67 61;01 81|ヨ=18 78 70;14 74;10 70|ラ=18 78;05 85 82 20|リ=18 13;78 74 30|ル=38 34 00;58 50 84|レ=18 10 84|ロ=08 88 80 00 08|ワ=04 08 88 84 20|ン=08 26;10 52 87|ー=04 84|日=18 78 70 10 18;14 74|本=07 87;49 40;46 01;46 81;22 62|入=28 48 44 80;44 00|口=17 77 71 11 17|出=49 40;18 15 75 78;04 00 80 84|円=10 18 78 70;48 44;14 74|止=49 40;45 75;16 10;00 80|火=49 45 00;45 80;07 14;87 74|水=49 40 30;07 37 02;87 54;54 80|氷=49 40 30;06 36 02;87 54;54 80;18 27|品=28 68 65 25 28;04 34 30 00 04;54 84 80 50 54|用=18 14 00;18 78 70;15 75;12 72;48 40|立=49 47;07 87;25 32;65 52;00 80|弁=49 26 66;58 75;04 84;34 20;64 60|当=49 46;18 27;78 67;05 75 70 00;02 72'.split('|')) J[e[0]] = e.slice(2);
    const W = 0.94, at = (x, y) => [0.05 + x * (W - 0.1), 0.05 + y * 0.9], low = (x, y) => [0.05 + x * 0.76, 0.04 + y * 0.82], tick = (x, y) => [[x, y], [x + 0.09, y + 0.03], [x + 0.17, y - 0.13], [x + 0.08, y - 0.16]].reverse();
    for (const k in J) GLYPH[k] = { w: W, p: bars(J[k], at) };
    [...'ガギグゲゴザジズゼゾダヂヅデドバビブベボ'].forEach((c, i) => { GLYPH[c] = { w: W + 0.06, p: [...bars(J['カキクケコサシスセソタチツテトハヒフヘホ'[i]], low), tick(0.72, 1.0), tick(0.87, 1.04)] }; });
    const ring = [0, 1, 2, 3, 4, 5].map((i) => { const P = (r, j) => [0.89 + r * Math.cos((j * Math.PI) / 3), 0.92 + r * Math.sin((j * Math.PI) / 3)]; return [P(0.055, i), P(0.11, i), P(0.11, i + 1), P(0.055, i + 1)]; });
    [...'パピプペポ'].forEach((c, i) => { GLYPH[c] = { w: W + 0.06, p: [...bars(J['ハヒフヘホ'[i]], low), ...ring] }; });
    [...'ッャュョァィェォ'].forEach((c, i) => { GLYPH[c] = { w: 0.72, p: bars(J['ツヤユヨアイエオ'[i]], (x, y) => [0.05 + x * 0.62, 0.05 + y * 0.6]) }; });
  }
  const JA = Object.fromEntries('GROCERY=フード|PANTRY=フード|DRY GOODS=インスタント|EVERYDAY FOODS=フード|SNACKS=スナック|CHIPS AND SNACKS=ポテトチップス|COLD DRINKS=ドリンク|DRINKS=ドリンク|BEVERAGES=ノミモノ|WINE AND SPIRITS=ワイン|FINE WINES=ワイン|SPIRITS=ウイスキー|COLD CANS=カンジュース|BEER AND SODA=ビール|HEALTH AND BEAUTY=日用品|PERSONAL CARE=日用品|ESSENTIALS=日用品|SOAP AND BATH=セッケン|HAIR CARE=ヘアケア|VITAMINS=ビタミン|FIRST AID=クスリ|SKIN CARE=スキンケア|BOOKS=本|NEW AND USED=本|STAFF PICKS=オススメ|GAMES=ゲーム|MAGAZINES=ザッシ|NEWSPAPERS=シンブン|COMICS=コミック|GIFTS=ギフト|BAKERY=パン|DAIRY=ミルク|MILK AND DAIRY=ミルク|FROZEN FOODS=レイトウ|FROZEN=レイトウ|READY TO EAT=弁当|FRESH MEALS=弁当|CANDY=オカシ|SPECIALS=オススメ|TOYS=オモチャ|PET FOOD=ペットフード|ELECTRONICS=デンキ|CLEANING=センザイ|HARDWARE=コウグ|KEGS=ビール|CURIOS=コットウ|PIZZA=ピザ|PEAS=エダマメ|WAFFLES=ワッフル|FISH STICKS=フライ|POT PIE=グラタン|DUMPLINGS=ギョーザ|LASAGNA=パスタ|FRIES=ポテト|ZINGO=ジンゴ|CHOMP=チョコット|NUTSO=ナッツォ|FIZZLE=シュワット|MELLO=メロウ|TWANG=スッパイ|CRUNK=ザクット|GOOEY=トロリ|SNIP=ポリット|PUCKER=レモネ|DUNKS=ダンク|PLEASE PAY HERE=レジ|CHECKOUT=レジ|PAY HERE=レジ|SELF CHECKOUT=セルフレジ|TICKETS=チケット|SNACK BAR=スナックバー|HOT SNACKS=ホットスナック|HOT AND FRESH=デキタテ|HOT FOOD=ホットスナック|HOT ODEN=オデン|POPCORN=ポップコーン|MENU=メニュー|THANK YOU=アリガトウ|THANKS=アリガトウ|WELCOME=ヨウコソ|TRASH=ゴミ|PAPER=カミ|GLASS=ビン|CANS=カン|ICE=氷|BAG OF ICE=氷|ICE CREAM=アイス|COFFEE=コーヒー|COCOA=ココア|VANILLA=バニラ|TWIST=ミックス|MILK=ミルク|EGGS=タマゴ|PHOTO=シャシン|PHOTOS=シャシン|PHOTO BOOTH=プリクラ|PHOTO STICKERS=プリクラ|STICKERS=シール|PRIZES=ケイヒン|SOFT PRIZES=ケイヒン|PRIZE EXCHANGE=ケイヒン|PACHINKO=パチンコ|COINS=コイン|CHANGE=リョウガエ|SOAP=センザイ|WASHER=センタク|DRYER=カンソウ|WASH=アラウ|WASH DAY=センタク|DRY CLEAN=クリーニング|PRESS=アイロン|DROP OFF=ウケツケ|PICK UP=オワタシ|COLD=ミズ|HOT=オユ|WATER=水|HOT WATER=オユ|NO SMOKING=キンエン|NOTICE=オシラセ|CLOSED=クローズ|FISH MARKET=サカナ|FRESH FISH=サカナ|LIVE FISH=サカナ|FARM FRESH=ヤサイ|FRESH PRODUCE=ヤサイ|PRIME CUTS=ニク|DELI=ソウザイ|EXIT=出口|DANGER=キケン|CAUTION=チュウイ|HIGH VOLTAGE=コウアツ キケン|LOTTO=クジ|EMERGENCY=キュウキュウ|KITCHEN=キッチン'.split('|').map((e) => e.split('=')));
  // (what a sign says where it stands: F.JP is set while a piece for Japan is built, js/furnish.js)
  const SAY = F.sayHere = (t) => (F.JP && JA[t]) || t;
  F.letter = (ch) => GLYPH[ch] || null;
  // how wide such a word comes out, h high
  F.wordsWide = (text, h, gap = 0.13) => [...SAY(text)].reduce((a, c) => a + (GLYPH[c] || { w: 0.34 }).w + gap, -gap) * h;
  // a small cut-out picture e big on a face fr { o, u, v, w }: heart, star, flower, balloon, cake, tree, bow; each of convex
  // pieces laid edge to edge, from d0 to d1 out of the face
  const RO = (n, r, x = 0, y = 0, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i * 2 * Math.PI) / n; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
  const HH = [[0, -1], [0, 0.55], [-0.45, 0.9], [-0.86, 0.68], [-1, 0.2]], KITE = (n, r, r2, w) => Array.from({ length: n }, (_, i) => { const a = Math.PI / 2 + (i * 2 * Math.PI) / n, p = (q, t) => [q * Math.cos(t), q * Math.sin(t)]; return [[0, 0], p(r2, a - w), p(r, a), p(r2, a + w)]; });
  const MOTIF = [
    [[HH, 0], [HH.map(([x, y]) => [-x, y]).reverse(), 0]], KITE(5, 1, 0.42, Math.PI / 5).map((p) => [p, 0]),
    KITE(6, 0.85, 0.62, Math.PI / 7).map((p) => [p, 0]).concat([[RO(8, 0.27), 1]]), [[RO(10, 0.58, 0, 0.36), 0], [[[-0.03, -1], [0.03, -1], [0.03, -0.215], [-0.03, -0.215]], 1]],
    [[[[-0.8, -0.8], [0.8, -0.8], [0.8, -0.2], [-0.8, -0.2]], 0], [[[-0.5, -0.2], [0.5, -0.2], [0.5, 0.3], [-0.5, 0.3]], 1], [[[-0.06, 0.3], [0.06, 0.3], [0.06, 0.75], [-0.06, 0.75]], 0]],
    [[[[-0.8, -0.7], [0.8, -0.7], [0, 0.1]], 0], [[[-0.6, 0.1], [0.6, 0.1], [0, 0.95]], 0], [[[-0.12, -1], [0.12, -1], [0.12, -0.7], [-0.12, -0.7]], 1]],
    [[[[0, 0], [-0.95, 0.6], [-0.95, -0.4]], 0], [[[0, 0], [0.95, -0.4], [0.95, 0.6]], 0], [RO(8, 0.2), 1], [[[-0.3, -0.95], [-0.05, -0.9], [0, -0.2], [-0.12, -0.2]], 0]],
  ];
  // the four strips of a frame inside a..b, z0..z1, t wide, meeting without lying over each other: put(a, b, z0, z1) draws one
  F.rim = (put, a, b, z0, z1, t = 0.03) => { put(a, a + t, z0, z1); put(b - t, b, z0, z1); put(a + t - 0.0004, b - t + 0.0004, z0, z0 + t); put(a + t - 0.0004, b - t + 0.0004, z1 - t, z1); };
  F.motif = (m, name, mat, fr, id, e, k, k2, d0 = -0.0005, d1 = 0.0036) => { const D2 = (p) => p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * y; }, 0) < 0 ? p.slice().reverse() : p; m.as(name, mat, () => { for (const [p, s] of Array.isArray(id) ? id : MOTIF[((id % MOTIF.length) + MOTIF.length) % MOTIF.length]) F.slab(m, fr, D2(p.map(([x, y]) => [x * e, y * e])), d0, d1 + (s ? 0.0008 : 0), 0, s ? k2 : k, { nE: 1, nT: 1 }); }, { joint: true, sharp: true }); };
  // (z: the foot of the letters; with o.mid, the middle of them)
  F.words = (m, name, mat, text, x, z, h, y0, y1, k, o = {}) => {
    const T = [...SAY(text)].map((c) => GLYPH[c] || { w: 0.34, p: [] }), gap = o.gap || 0.13, W = T.reduce((a, g) => a + g.w + gap, -gap), s = Math.min(h, (o.wide || 99) / W), sg = o.back ? -1 : 1, fr = { o: [x, 0, o.mid ? z - s / 2 : z], u: [sg, 0, 0], v: [0, 0, 1], w: [0, -sg, 0] }, d0 = o.back ? y0 : -y1, d1 = o.back ? y1 : -y0;
    m.as(name, mat, () => { let u = -W / 2; for (const g of T) { for (const p of g.p) F.slab(m, fr, p.map(([a, b]) => [(u + a) * s, b * s]), d0, d1, 0, k, { nE: 1, nT: 1 }); u += g.w + gap; } }, { joint: true, sharp: true });
    return { h: s, w: W * s };
  };

  // a label wrapped on a standing cylinder (its middle c [x, y], radius r), turned t0..t1 from its front (-y), and words round it (z: their middle)
  F.wrapLabel = (m, name, mat, c, r, z0, z1, t0, t1, k, n = 8) => m.as(name, mat, () => { const P = (t, z) => [c[0] + r * Math.sin(t), c[1] - r * Math.cos(t), z]; for (let i = 0; i < n; i++) { const a = t0 + ((t1 - t0) * i) / n, b = t0 + ((t1 - t0) * (i + 1)) / n, t = (a + b) / 2; m.quad(P(a, z0), P(b, z0), P(b, z1), P(a, z1), [Math.sin(t), -Math.cos(t), 0], k); } }, { solid: false, sharp: true, joint: true });
  F.wrapWords = (m, name, mat, text, c, r, z, h, k, o = {}) => { text = SAY(text); const W1 = F.wordsWide(text, 1), s = Math.min(h, (o.wide || 99) / W1); [...text].forEach((ch, i) => { if (ch === ' ') return; const t = (o.turn || 0) + ((F.wordsWide(text.slice(0, i + 1), 1) - F.wordsWide(ch, 1) / 2 - W1 / 2) * s) / r, S = Math.sin(t), C = Math.cos(t); F.wordsOn(m, name, mat, ch, { o: [c[0] + r * S, c[1] - r * C, z - s / 2], u: [C, S, 0], v: [0, 0, 1], w: [S, -C, 0] }, s, -0.0035, 0.0012, k); }); };

  // a word fitted into the box a..b, e..f of a face at y (l marks already lie on it); far away, a bar
  F.sayIn = (c, name, y, a, b, e, f, text, k, l = 0) => { const h = Math.min(f - e, (b - a) / F.wordsWide(text, 1)), v = y - 0.0012 * l; if (c.hi) F.words(c.m, name, 'gloss', text, (a + b) / 2, (e + f - h) / 2, h, v - 0.0042, v + 0.0004, k); else c.mark(name, y, [[a, b, e, f]], k, l + 1); };

  // words printed flat on a face fr { o, u, v, w } (o the middle of the word's foot, or with o.mid its middle), d out of it:
  // one-sided, a sixth of the triangles of cut-out letters. For print on things there are many of
  F.flatWords = (m, name, mat, text, fr, h, k, o = {}) => {
    const T = [...SAY(text)].map((c) => GLYPH[c] || { w: 0.34, p: [] }), gap = o.gap || 0.13, W = T.reduce((a, g) => a + g.w + gap, -gap), s = Math.min(h, (o.wide || 99) / W), d = o.d === undefined ? 0.0014 : o.d, dz = o.mid ? -0.5 : 0;
    const P = ([a, b]) => fr.o.map((q, i) => q + fr.u[i] * a * s + fr.v[i] * (b + dz) * s + fr.w[i] * d);
    m.as(name, mat, () => { let u = -W / 2; for (const g of T) { for (const p0 of g.p) {
      const ar = p0.reduce((a, [x, y], i) => { const [e, f] = p0[(i + 1) % p0.length]; return a + x * f - e * y; }, 0), p = (ar < 0 ? p0.slice().reverse() : p0).map(([a, b]) => P([a + u, b]));
      // (a corner lying on the line of its neighbors makes no triangle)
      const X = MB.meshkit, say = (a, b, c) => { const ar = Math.hypot(...X.cross(X.sub(b, a), X.sub(c, a))), l = Math.max(...[X.sub(b, a), X.sub(c, b), X.sub(a, c)].map((v) => Math.hypot(...v))); if (ar > l * l * 0.008 && ar > 3e-8) m.tri(a, b, c, fr.w, k); };
      for (let i = 1; i + 1 < p.length; i++) say(p[0], p[i], p[i + 1]); } u += g.w + gap; } }, { solid: false, joint: true, sharp: true });
    return { h: s, w: W * s };
  };

  // the same letters laid on any face fr { o, u, v, w } (o the middle of the word's foot), or bent round a middle: arc { r }
  // (o the middle of the circle, v pointing from the word to it, the word's foot r away)
  F.wordsOn = (m, name, mat, text, fr, h, d0, d1, k, o = {}) => {
    const T = [...SAY(text)].map((c) => GLYPH[c] || { w: 0.34, p: [] }), gap = o.gap || 0.13, W = T.reduce((a, g) => a + g.w + gap, -gap), s = Math.min(h, (o.wide || 99) / W), mix = (a, b, p, q) => a.map((v, i) => v * p + b[i] * q);
    m.as(name, mat, () => { let u = -W / 2; for (const g of T) {
      let f = fr, off = u; if (o.arc) { const t = ((u + g.w / 2) * s) / (o.arc.r - h / 2), S = Math.sin(t), C = Math.cos(t); f = { u: mix(fr.u, fr.v, C, S), v: mix(fr.u, fr.v, -S, C), w: fr.w }; f.o = fr.o.map((q, i) => q - f.v[i] * o.arc.r); off = -g.w / 2; }
      for (const p of g.p) F.slab(m, f, p.map(([a, b]) => [(off + a) * s, b * s]), d0, d1, 0, k, { nE: 1, nT: 1 }); u += g.w + gap; } }, { joint: true, sharp: true });
    return { h: s, w: W * s };
  };

  // ---- a cold room's outside (walk-in coolers, freezers): the joints of its foam panels with their
  // cam-lock plugs, tread plate or a cove along the foot, corner angles, a bumper rail. o.put(name,
  // mat, u0, u1, v0, v1, z0, z1, r, k, o) draws a box on the wall: u along it, v out of it;
  // o.at(u, v, z) a point on it, o.out its way out. gaps [[a, b]]: where doors are; clear [[a, b]]:
  // where no joint may run (things hang there)
  const lin = MB.meshkit.lin;
  F.coldwall = (T, o) => {
    const { put, at, out, u0, u1, H, k } = o, kS = lin(0xcfd3d5), dk = k.map((v) => v * 0.55), SE = { as: { sharp: true } }, nm = o.name || 'panel', zp = o.plate || 0;
    const segs = []; let a = u0; for (const [p, q] of (o.gaps || []).slice().sort((x, y) => x[0] - y[0])) { if (p - a > 0.1) segs.push([a, p]); a = q; } if (u1 - a > 0.1) segs.push([a, u1]);
    const off = (u) => (o.clear || []).some(([p, q]) => u > p - 0.02 && u < q + 0.02);
    if (!o.hi) return;
    for (const [p, q] of segs) {
      const n = Math.max(1, Math.round((q - p) / 0.52));
      for (let i = 1; i < n; i++) {
        const u = p + ((q - p) * i) / n; if (off(u)) continue;
        put(nm + '.seam', 'iron', u - 0.004, u + 0.004, -0.004, 0.0022, zp + 0.004, H - 0.006, 0, dk, SE);
        for (const z of [0.42, 1.24, H - 0.3]) if (z > zp + 0.06) for (const e of [-0.06, 0.06]) T.lathe(nm + '.cam', 'plastic', at(u + e, -0.002, z), out, [[0, 0.014], [0.0045, 0.013], [0.006, 0.009]], 10, dk);
      }
      if (zp) {
        const np = Math.max(1, Math.round((q - p) / 1.2)), w = (q - p - 0.022) / np; for (let i = 0; i < np; i++) put(nm + '.plate', 'treadplate', p + 0.011 + i * w + (i ? 0.0015 : 0), p + 0.011 + (i + 1) * w - (i < np - 1 ? 0.0015 : 0), -0.002, 0.0055, 0.004, zp, 0, kS, SE);
        put(nm + '.trim', 'stainless', p + 0.011, q - 0.011, -0.002, 0.009, zp - 0.001, zp + 0.022, 0.002, kS);
        const c = Math.max(2, Math.round((q - p) / 0.3)); for (let i = 0; i < c; i++) T.lathe(nm + '.rivet', 'chrome', at(p + 0.05 + ((q - p - 0.1) * i) / (c - 1), 0.005, zp - 0.03), out, [[0, 0.008], [0.004, 0.005]], 8, kS);
      } else put(nm + '.cove', 'stainless', p + 0.011, q - 0.011, -0.002, 0.012, 0.002, 0.1, 0.004, kS);
      if (o.rail && q - p > 0.35) {
        put(nm + '.rail', 'rubber', p + 0.05, q - 0.05, 0.001, 0.02, o.rail, o.rail + 0.09, 0.008, lin(0x2a2c30));
        for (const u of [p + 0.045, q - 0.075]) put(nm + '.rail.end', 'chrome', u, u + 0.03, 0.0002, 0.023, o.rail - 0.005, o.rail + 0.095, 0.004, kS);
      }
    }
    for (const u of o.corners || []) put(nm + '.angle', 'stainless', Math.min(u, u + 0.04 * (u < (u0 + u1) / 2 ? 1 : -1)), Math.max(u, u + 0.04 * (u < (u0 + u1) / 2 ? 1 : -1)), -0.002, 0.0035, (zp || 0.1) + 0.024, H - 0.012, 0, kS, SE);
  };
  // its door: the leaf's face at v, from the hinge edge a to the latch edge b (either way round), the
  // frame's face at vf. A gasket, a pressed field, a heated window, hinge barrels with screws, the
  // long latch with its strike on the frame
  F.coldDoor = (T, o) => {
    const { put, at, out, a, b, v, k, hi } = o, vf = o.vf || 0, dh = o.dh, e = b > a ? 1 : -1, kS = lin(0xcfd3d5), kC = lin(0xdfe3e5), kB = lin(0x1c1e20), SE = { as: { sharp: true } }, zk = o.kick || 0.33, nm = o.name || 'door';
    const P = (n, m, p, q, ...r) => put(n, m, Math.min(p, q), Math.max(p, q), ...r);
    // the latch: a plate, its lever, the strike
    if (!hi) { P(nm + '.handle', 'chrome', b - e * 0.3, b - e * 0.03, v - 0.001, v + 0.05, 1.0, 1.1, 0, kS); return; }
    P(nm + '.handle', 'chrome', b - e * 0.15, b - e * 0.03, v - 0.001, v + 0.018, 0.96, 1.14, 0.008, kS);
    T.lathe(nm + '.handle', 'chrome', at(b - e * 0.085, v + 0.016, 1.05), out, [[0, 0.03], [0.02, 0.028], [0.03, 0.02]], 16, kC);
    T.rod(nm + '.handle', 'chrome', at(b - e * 0.07, v + 0.04, 1.05), at(b - e * 0.31, v + 0.052, 1.045), 0.0105, kC, { n: 10 });
    T.rod(nm + '.handle.grip', 'rubber', at(b - e * 0.2, v + 0.0465, 1.0473), at(b - e * 0.315, v + 0.0522, 1.0448), 0.015, kB, { n: 10 });
    T.lathe(nm + '.handle.lock', 'chrome', at(b - e * 0.085, v + 0.016, 0.985), out, [[0, 0.013], [0.006, 0.012]], 12, kC);
    if (!o.leaf) P(nm + '.strike', 'chrome', b + e * 0.012, b + e * 0.045, vf - 0.001, v + 0.012, 1.0, 1.1, 0.004, kS);
    // the gasket on the frame, round the leaf
    if (!o.leaf) for (const u of [a, b]) { const s = u === a ? -e : e; P(nm + '.gasket', 'rubber', u + s * 0.0045, u + s * 0.0125, vf - 0.002, vf + 0.012, 0.014, dh, 0, kB, SE); }
    if (!o.leaf) P(nm + '.gasket', 'rubber', a - e * 0.0125, b + e * 0.0125, vf - 0.0022, vf + 0.0117, dh - 0.001, dh + 0.008, 0, kB, SE);
    // the pressed field
    const p = a + e * 0.06, q = b - e * 0.06, z0 = zk + 0.05, z1 = dh - 0.07, dk = k.map((c) => c * 0.72), lo = v - 0.002, up = v + 0.0025;
    for (const u of [p, q - e * 0.01]) for (const [y, z] of [[z0, 0.93], [1.17, z1]]) P(nm + '.field', 'gloss', u, u + e * 0.01, lo, up, y, z, 0, dk, SE);
    for (const z of [z0, z1 - 0.01]) P(nm + '.field', 'gloss', p + e * 0.0101, q - e * 0.0101, lo, up, z, z + 0.01, 0, dk, SE);
    if (o.window) {
      const m = (a + b) / 2, w = 0.17, y0 = 1.3, y1 = 1.74;
      for (const [r, s, t, u] of [[m - w, m + w, y0, y0 + 0.035], [m - w, m + w, y1 - 0.035, y1], [m - w, m - w + 0.035, y0 + 0.0349, y1 - 0.0349], [m + w - 0.035, m + w, y0 + 0.0349, y1 - 0.0349]]) put(nm + '.window', 'rubber', r, s, v - 0.002, v + 0.012, t, u, 0.003, kB);
      put(nm + '.window.glass', 'glass', m - w + 0.03, m + w - 0.03, v - 0.005, v + 0.004, y0 + 0.03, y1 - 0.03, 0, lin(0x4a5a62), { as: { sharp: true, solid: false } });
    } else for (const z of [1.38, 1.5]) P(nm + '.field', 'gloss', p + e * 0.05, q - e * 0.05, lo, up, z, z + 0.008, 0, dk, SE);
    // the hinges' barrels and screws, over the straps o.hinges [[z0, z1]] whose face is at o.vh
    for (const [y, z] of o.hinges || []) {
      T.lathe(nm + '.hinge', 'chrome', at(a + e * (o.leaf ? 0.016 : -0.012), o.vh + 0.002, y - 0.008), [0, 0, 1], [[0, 0.006], [0.004, 0.012], [z - y + 0.012, 0.012], [z - y + 0.016, 0.006]], 12, kC);
      for (const u of [0.032, 0.07]) for (const f of [0.25, 0.75]) T.lathe(nm + '.screw', 'chrome', at(a + e * u, o.vh - 0.001, y + (z - y) * f), out, [[0, 0.007], [0.0045, 0.005]], 8, kC);
    }
    for (const u of [a + e * 0.05, (a + b) / 2, b - e * 0.05]) for (const z of [0.05, zk - 0.03]) if (o.vk) T.lathe(nm + '.screw', 'chrome', at(u, o.vk - 0.001, z), out, [[0, 0.006], [0.004, 0.004]], 8, kC);
  };
})();
