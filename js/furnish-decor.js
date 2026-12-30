// Wall decor and ceiling fixtures for the furniture catalog (section 14.1, family 11). Two families.
// `walldecor` hangs on a wall (its back is the plane y = d/2, the wall; front toward -y; z from its
// bottom edge, placed at its mount height): a TV on a bracket arm, a neon sign (shapes, never words or
// brands), a menu board, a mounted head (deer, longhorn, a sport fish), a ship's wheel, a life ring, a
// guitar or a sanshin on its hook, a clock, a framed print. `ceiling` hangs from a ceiling (its top is
// the plane z = h, the ceiling; z = 0 is its lowest point): a ceiling fan, an antler chandelier, a
// paper lantern, a billiard lamp, a pendant (dome, cone, globe, cage). Both carry meta.wall (the
// mounting part is marked `wall`) and meta.mount. Loads after js/furnish-equipment.js.
(function () {
  const G = typeof window !== 'undefined' ? window : globalThis;
  const MB = G.MB;
  const F = MB.furnish, K = MB.meshkit;
  const { lin } = K;
  const pick = F.pick;
  const WALL = F.WALL;

  // ---- neon shapes: strokes in a unit box [-1, 1]^2 (x across, z up); closed or open
  const arc = (cx, cz, rx, rz, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + rx * Math.cos(a), cz + rz * Math.sin(a)]; });
  const NEON = {
    cocktail: [{ p: [[-0.75, 0.8], [0.75, 0.8], [0, -0.1]], closed: true }, { p: [[0, -0.18], [0, -0.72]] }, { p: [[-0.45, -0.82], [0.45, -0.82]] }, { p: arc(0.25, 0.55, 0.12, 0.12, 0, Math.PI * 2, 10).slice(0, 10), closed: true }],
    star: [{ p: Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.38 : 0.92; return [r * Math.cos(a), r * Math.sin(a)]; }), closed: true }],
    arrow: [{ p: [[-0.9, -0.5], [-0.4, 0.1], [0.1, -0.3], [0.7, 0.4]] }, { p: [[0.35, 0.45], [0.75, 0.45], [0.75, 0.05]] }],
    wave: [{ p: Array.from({ length: 17 }, (_, i) => [-0.9 + (1.8 * i) / 16, 0.25 + 0.3 * Math.sin((i / 16) * Math.PI * 3)]) }, { p: Array.from({ length: 17 }, (_, i) => [-0.9 + (1.8 * i) / 16, -0.35 + 0.3 * Math.sin((i / 16) * Math.PI * 3)]) }],
    diamond: [{ p: [[0, -0.9], [0.62, 0], [0, 0.9], [-0.62, 0]], closed: true }, { p: [[0, -0.55], [0.36, 0], [0, 0.55], [-0.36, 0]], closed: true }],
    moon: [{ p: [...arc(0, 0, 0.85, 0.85, Math.PI * 0.35, Math.PI * 1.65, 14), ...arc(0.32, 0, 0.62, 0.62, Math.PI * 1.5, Math.PI * 0.5, 10).slice(1, -1)], closed: true }],
    mug: [{ p: [[-0.6, 0.6], [-0.5, -0.8], [0.3, -0.8], [0.4, 0.6]], closed: true }, { p: [...arc(0.42, -0.05, 0.36, 0.38, Math.PI * 0.45, -Math.PI * 0.45, 8)] }, { p: arc(-0.1, 0.7, 0.55, 0.22, 0, Math.PI, 8) }],
    guitar: [{ p: [[-0.345,0.131],[-0.492,0.119],[-0.624,0.041],[-0.723,-0.09],[-0.774,-0.257],[-0.768,-0.434],[-0.708,-0.595],[-0.602,-0.718],[-0.466,-0.784],[-0.318,-0.784],[-0.181,-0.718],[-0.075,-0.595],[-0.015,-0.434],[0.034,-0.329],[0.13,-0.292],[0.21,-0.216],[0.26,-0.11],[0.276,0.01],[0.254,0.129],[0.188,0.242],[0.102,0.308],[0.003,0.331],[-0.097,0.31],[-0.184,0.247],[-0.246,0.15]], closed: true }, { p: [[0.194,0.244],[0.707,0.675],[0.77,0.566],[0.258,0.136]], closed: true }, { p: [[0.0,0.0],[-0.054,0.049],[-0.123,0.051],[-0.179,0.004],[-0.201,-0.074],[-0.181,-0.152],[-0.126,-0.201],[-0.058,-0.203],[-0.002,-0.156],[0.02,-0.078]], closed: true }],
    note: [{ p: [[-0.24, -0.55], [-0.24, 0.75], [0.56, 0.9], [0.56, -0.4]] }, { p: [[-0.24, 0.42], [0.56, 0.57]] }, { p: arc(-0.44, -0.62, 0.2, 0.2, 0, Math.PI * 1.8, 9), closed: true }, { p: arc(0.36, -0.47, 0.2, 0.2, 0, Math.PI * 1.8, 9), closed: true }],
    bolt: [{ p: [[0.12, 0.92], [-0.52, -0.08], [-0.06, -0.08], [-0.2, -0.92], [0.52, 0.2], [0.04, 0.2], [0.34, 0.92]], closed: true }],
    heart: [{ p: [[0, -0.85], [-0.62, -0.12], ...arc(-0.38, 0.32, 0.38, 0.42, Math.PI * 1.1, Math.PI * 0.12, 9), [0, 0.3], ...arc(0.38, 0.32, 0.38, 0.42, Math.PI * 0.88, -Math.PI * 0.1, 9), [0.62, -0.12]], closed: true }],
    record: [0.95, 0.7, 0.34, 0.09].map((r) => ({ p: arc(0, 0, r, r, 0, Math.PI * 2 * (19 / 20), 19), closed: true })),
    palm: [{ p: [[0.1, -0.85], [0.02, -0.3], [0.08, 0.3]] }, { p: arc(-0.3, 0.12, 0.4, 0.42, Math.PI * 0.15, Math.PI * 0.95, 6) }, { p: arc(0.46, 0.12, 0.4, 0.42, Math.PI * 0.85, Math.PI * 0.05, 6) }, { p: [[-0.45, 0.85], [-0.1, 0.68], [0.08, 0.3], [0.28, 0.68], [0.62, 0.82]] }, { p: [[-0.5, -0.85], [0.7, -0.85]] }],
    bottle: [{ p: [[-0.26, -0.9], [0.26, -0.9], [0.26, 0.1], [0.1, 0.42], [0.1, 0.9], [-0.1, 0.9], [-0.1, 0.42], [-0.26, 0.1]], closed: true }, { p: [[-0.26, -0.15], [0.26, -0.15]] }, { p: [[-0.26, -0.6], [0.26, -0.6]] }],
  };

  // what a menu board says, by what the place sells (spec.menu, set by js/interiors.js L.roll; with ':y' its prices in
  // yen): [header, lowest price, step, dishes]. A board with no menu named is any lunch place's
  const MENUS = {
    any: ['MENU', 6, 1, 'SOUP,SALAD,WINGS,FRIES,BURGER,NOODLES,FISH,RICE,PIE,TACOS,CURRY,PICKLES,STEAK,BEANS,CORN'],
    bakery: ['FRESH BAKED', 2.5, 0.75, 'SOURDOUGH,BAGUETTE,RYE LOAF,CROISSANT,SCONE,CINNAMON ROLL,MUFFIN,COOKIE,BROWNIE,FRUIT TART,COFFEE,TEA,CAKE SLICE,BAGEL,PRETZEL'],
    cinema: ['SNACK BAR', 4, 1, 'SMALL POPCORN,LARGE POPCORN,BUCKET,HOT DOG,NACHOS,PRETZEL,CANDY,SMALL SODA,LARGE SODA,SLUSH,ICE CREAM BAR,WATER,COFFEE'],
    donuts: ['DONUTS', 1.25, 0.5, 'GLAZED,CHOCOLATE,JELLY,BOSTON CREAM,OLD FASHIONED,MAPLE BAR,CRULLER,SPRINKLES,TWIST,FRITTER,COFFEE,ICED COFFEE,HOT COCOA,BAGEL,MILK'],
    coffee: ['COFFEE', 3, 0.5, 'DRIP COFFEE,ESPRESSO,AMERICANO,CAPPUCCINO,LATTE,MOCHA,CORTADO,COLD BREW,ICED LATTE,CHAI,HOT COCOA,TEA,MUFFIN,BAGEL,COOKIE'],
    kissaten: ['COFFEE', 4, 1, 'HOUSE BLEND,SIPHON,ICED COFFEE,CAFE AU LAIT,MELON SODA,THICK TOAST,EGG SANDWICH,PUDDING,CHEESECAKE,NAPOLITAN,CURRY RICE,PARFAIT,MILK TEA,COCOA'],
    tea: ['TEA', 4, 1, 'EARL GREY,DARJEELING,GREEN TEA,JASMINE,MINT,CHAMOMILE,OOLONG,SCONES,JAM AND CREAM,SANDWICHES,LEMON CAKE,SHORTBREAD,TARTLETS,MACARONS'],
    icecream: ['ICE CREAM', 3, 0.5, 'VANILLA,CHOCOLATE,STRAWBERRY,MINT CHIP,COOKIE DOUGH,PISTACHIO,LEMON ICE,BUTTER PECAN,COFFEE,SUNDAE,MILKSHAKE,FLOAT,WAFFLE CONE,BANANA SPLIT'],
    diner: ['MENU', 5, 1, 'TWO EGGS,PANCAKES,WAFFLE,HASH AND EGGS,OMELET,BACON,TOAST,BURGER,PATTY MELT,CLUB,TUNA MELT,FRIES,CHILI,MEATLOAF,PIE,MILKSHAKE,COFFEE'],
    pizza: ['PIZZA', 4, 1.5, 'CHEESE,PEPPERONI,SAUSAGE,MUSHROOM,VEGGIE,WHITE PIE,MEATBALL,HAWAIIAN,MARGHERITA,CALZONE,GARLIC KNOTS,WINGS,SALAD,CANNOLI,SODA'],
    italian: ['TODAY', 14, 2, 'LASAGNA,SPAGHETTI,CARBONARA,GNOCCHI,RAVIOLI,LINGUINE,RISOTTO,CAPRESE,MINESTRONE,PICCATA,PARMIGIANA,TIRAMISU,CANNOLI,GELATO'],
    steak: ['TONIGHT', 16, 4, 'RIBEYE,SIRLOIN,FILET,NEW YORK STRIP,PRIME RIB,PORK CHOP,LAMB CHOPS,SALMON,WEDGE SALAD,ONION SOUP,BAKED POTATO,CREAMED SPINACH,CHEESECAKE'],
    seafood: ['TODAYS CATCH', 9, 2, 'CHOWDER,OYSTERS,STEAMERS,FRIED CLAMS,LOBSTER ROLL,FISH AND CHIPS,SCALLOPS,HADDOCK,SHRIMP,CRAB CAKE,MUSSELS,SWORDFISH,CORN,SLAW'],
    mexican: ['MENU', 3, 1, 'CARNE ASADA,AL PASTOR,CARNITAS,POLLO,PESCADO,BURRITO,QUESADILLA,TORTA,TOSTADA,NACHOS,GUACAMOLE,ELOTE,CHURROS,HORCHATA,JAMAICA'],
    bistro: ['TODAY', 11, 2, 'ONION SOUP,STEAK FRITES,MUSSELS,ROAST CHICKEN,DUCK,QUICHE,NICOISE,CROQUE,PATE,CHEESE BOARD,CREME BRULEE,TART,HOUSE RED,HOUSE WHITE'],
    bbq: ['BY THE POUND', 9, 2, 'BRISKET,RIBS,PULLED PORK,SAUSAGE,TURKEY,BURNT ENDS,HALF CHICKEN,MAC AND CHEESE,BEANS,SLAW,CORNBREAD,POTATO SALAD,PICKLES,COBBLER'],
    plate: ['PLATE LUNCH', 9, 1, 'KALUA PORK,LOCO MOCO,TERI CHICKEN,TERI BEEF,KATSU,MOCHIKO,SHORT RIBS,GARLIC SHRIMP,POKE BOWL,SPAM MUSUBI,MAC SALAD,TWO SCOOP RICE,SAIMIN'],
    chinese: ['MENU', 7, 1, 'LO MEIN,FRIED RICE,DUMPLINGS,EGG ROLL,WONTON SOUP,SESAME CHICKEN,BEEF BROCCOLI,KUNG PAO,MOO SHU,CHOW FUN,SPARE RIBS,MAPO TOFU,HOT SOUR SOUP'],
    burger: ['MENU', 2.5, 0.75, 'HAMBURGER,CHEESEBURGER,DOUBLE,BACON BURGER,FISH SANDWICH,CHICKEN,NUGGETS,FRIES,ONION RINGS,SHAKE,SODA,APPLE PIE,KIDS MEAL,SALAD'],
    deli: ['SANDWICHES', 7, 1, 'PASTRAMI,CORNED BEEF,TURKEY,ROAST BEEF,ITALIAN,HAM AND SWISS,TUNA,EGG SALAD,REUBEN,BLT,MEATBALL,SOUP,POTATO SALAD,PICKLE,CHIPS'],
    pub: ['PUB FARE', 7, 1.5, 'WINGS,BURGER,FISH AND CHIPS,NACHOS,CHILI,PRETZEL,SLIDERS,ONION RINGS,FRIES,REUBEN,POT PIE,CAESAR,MOZZ STICKS,PICKLE CHIPS'],
    taps: ['ON TAP', 6, 0.5, 'LAGER,PILSNER,PALE ALE,IPA,HAZY IPA,AMBER,RED ALE,BROWN ALE,STOUT,PORTER,WHEAT,SAISON,SOUR,CIDER,KOLSCH'],
    drinks: ['COCKTAILS', 11, 1, 'OLD FASHIONED,MANHATTAN,NEGRONI,MARTINI,DAIQUIRI,MARGARITA,SIDECAR,SAZERAC,SPRITZ,MULE,GIMLET,HIGHBALL,WHISKEY SOUR,HOUSE RED'],
    fudge: ['FUDGE', 4, 0.5, 'CHOCOLATE,MAPLE WALNUT,PEANUT BUTTER,VANILLA,ROCKY ROAD,MINT,SEA SALT,PENUCHE,COOKIES CREAM,RASPBERRY,HALF POUND,SAMPLER'],
    shokudo: ['TEISHOKU', 7, 1, 'GINGER PORK,GRILLED FISH,KARAAGE,TONKATSU,CURRY RICE,KATSUDON,OYAKODON,OMURICE,CROQUETTE,TOFU,MISO SOUP,NATTO,UDON,BEER'],
    sushi: ['TODAY', 2, 1, 'TUNA,FATTY TUNA,SALMON,YELLOWTAIL,SQUID,SHRIMP,EEL,EGG,ROE,SCALLOP,OCTOPUS,MACKEREL,CUCUMBER ROLL,MISO SOUP,SAKE'],
    soba: ['SOBA AND UDON', 4, 1, 'KAKE,KITSUNE,TANUKI,TEMPURA,TSUKIMI,CURRY,ZARU,NIKU,WAKAME,KAKIAGE,INARI,ONIGIRI,LARGE SIZE,EGG'],
    ramen: ['RAMEN', 7, 1, 'SHOYU,SHIO,MISO,TONKOTSU,TSUKEMEN,CHASHU,SPICY MISO,GYOZA,FRIED RICE,SOFT EGG,EXTRA NOODLE,NORI,BEER,RICE'],
    gyudon: ['BEEF BOWLS', 4, 1, 'REGULAR,LARGE,EXTRA LARGE,CHEESE,KIMCHI,GREEN ONION,CURRY,PORK BOWL,MISO SOUP,RAW EGG,SALAD,PICKLES,BREAKFAST SET'],
    yakiniku: ['GRILL', 6, 2, 'KALBI,HARAMI,TONGUE,LOIN,TRIPE,LIVER,PORK BELLY,CHICKEN,SAUSAGE,KIMCHI,BIBIMBAP,COLD NOODLES,NAMUL,BEER'],
    izakaya: ['TONIGHT', 3, 1, 'YAKITORI,EDAMAME,KARAAGE,SASHIMI,GYOZA,TAMAGOYAKI,COLD TOFU,OKONOMIYAKI,GRILLED SQUID,POTATO SALAD,OCHAZUKE,DRAFT BEER,SAKE,HIGHBALL'],
  };
  const menuOf = (id) => { const [k, y] = String(id || 'any').split(':'), [head, lo, step, list] = MENUS[k] || MENUS.any; return { head, lo, step: y ? Math.max(1, Math.round(step)) : step, yen: !!y, list: list.split(',') }; };
  // the menu a place of this name hangs up (its trade and kind, or a venue's own id)
  const SELLS = [[/theatre|cinema/, 'cinema'], [/fudge|candy/, 'fudge'], [/cafeteria|galley|mess|navy|school/, 'any'], [/tea.?shop/, 'tea'], [/gyudon/, 'gyudon'], [/ice.?cream/, 'icecream'], [/locker|(sports|ship|bike|gear).*(store|shop)/, 'any'], [/donut/, 'donuts'], [/baker|patisser/, 'bakery'], [/kissaten/, 'kissaten'], [/gelato|creamery/, 'icecream'], [/tea.?room|teahouse/, 'tea'], [/pizz/, 'pizza'], [/italian|trattor/, 'italian'], [/steak|chop/, 'steak'], [/kaiten|sushi/, 'sushi'], [/seafood|oyster|clam|lobster/, 'seafood'], [/mexican|taq|taco|cantina/, 'mexican'], [/bistro|french|brasserie/, 'bistro'], [/bbq|barbec|smoke/, 'bbq'], [/plate.?lunch/, 'plate'], [/takeout|chinese/, 'chinese'], [/fast.?food|burger/, 'burger'], [/deli|sandwich/, 'deli'], [/yakiniku/, 'yakiniku'], [/ramen/, 'ramen'], [/soba|udon/, 'soba'], [/shokudo/, 'shokudo'], [/izakaya|tachinomi/, 'izakaya'], [/taproom|beer.?hall|brew/, 'taps'], [/cocktail|lounge|club|snack|karaoke/, 'drinks'], [/coffee|espresso|cafe/, 'coffee'], [/diner|family|buffet/, 'diner'], [/\bbar\b|pub|dive|tavern|sports/, 'pub']];
  F.menuFor = (name, jp) => { const q = SELLS.find(([re]) => re.test(String(name).toLowerCase())); return (q ? q[1] : 'any') + (jp ? ':y' : ''); };

  // ---- the little pictures on a lit menu: what the dish beside it is, flat shapes on its colored ground
  const DISHES = [[/POPCORN|BUCKET/, 'tub'], [/CANDY/, 'candy'], [/ICE CREAM|SUNDAE|FLOAT|CONE|VANILLA|STRAWBERRY|GELATO|PARFAIT/, 'cone'], [/PIZZA|PEPPERONI|CHEESE$|MARGHERITA|HAWAIIAN|VEGGIE|SAUSAGE|MUSHROOM|WHITE PIE|^PIE|APPLE PIE/, 'slice'], [/SODA|SHAKE|COFFEE|TEA$|LATTE|MOCHA|COCOA|BEER|SLUSH|WATER|MILK|BREW|ESPRESSO|LAGER|ALE$|STOUT|CIDER|HORCHATA|JAMAICA|HIGHBALL|SAKE/, 'cup'], [/BURGER|DOUBLE|SLIDER|SANDWICH|REUBEN|CLUB|MELT|BLT|HOT DOG|TORTA|PASTRAMI|TURKEY/, 'bun'], [/SOUP|NOODLE|RICE|RAMEN|SHOYU|SHIO|MISO|UDON|BOWL|CHILI|CURRY|CHOWDER|SALAD|SLAW|BEANS|DON$|REGULAR|LARGE$|KAKE|KITSUNE|LO MEIN|CHOW|TOFU/, 'bowl'], [/FRIES|NACHOS|CORN$|STIX|CHIPS|ONION RINGS|CHURROS/, 'fries']];
  const dish = (m, name, what, x0, x1, z0, z1, y, bg) => {
    const kind = (DISHES.find(([re]) => re.test(what)) || [0, 'plate'])[1], W = x1 - x0, H = z1 - z0, n = [0, -1, 0]; let d = 0.0006;
    const poly = (pts, c) => { const q = pts.map(([u, v]) => [x0 + u * W, y - d, z0 + v * H]), k = typeof c === 'number' ? lin(c) : c; m.as(name, 'paper', () => { for (let j = 1; j + 1 < q.length; j++) m.tri(q[0], q[j], q[j + 1], n, k); }, { solid: false, sharp: true, joint: true }); d += 0.0005; };
    const oval = (u, v, a, b, c, t0 = 0, t1 = 2 * Math.PI, N = 14) => { const full = t1 - t0 > 6; poly(Array.from({ length: full ? N : N + 1 }, (_, j) => { const t = t0 + ((t1 - t0) * j) / N; return [u + a * Math.cos(t), v + b * Math.sin(t)]; }), c); };
    const rect = (a, b, e, f, c) => poly([[a, e], [b, e], [b, f], [a, f]], c), dots = (L, r, c) => { const d9 = d; for (const [u, v] of L) { d = d9; oval(u, v, r, r, c, 0, 2 * Math.PI, 7); } };
    rect(0.01, 0.99, 0.01, 0.3, bg.map((v) => v * 0.55));
    if (kind === 'tub') { dots([[0.3, 0.68], [0.44, 0.74], [0.58, 0.75], [0.71, 0.68], [0.5, 0.86]], 0.1, 0xfaf0c8); poly([[0.33, 0.14], [0.67, 0.14], [0.76, 0.66], [0.24, 0.66]], 0xf6f2ea); const d9 = d; for (const u of [0, 1, 2]) { d = d9; const e = u * 0.32; poly([[0.33 + 0.34 * (e + 0.1), 0.14], [0.33 + 0.34 * (e + 0.26), 0.14], [0.24 + 0.52 * (e + 0.26), 0.66], [0.24 + 0.52 * (e + 0.1), 0.66]], 0xc8281e); } }
    else if (kind === 'candy') { rect(0.2, 0.52, 0.16, 0.8, 0x5a3c9a); rect(0.24, 0.48, 0.5, 0.7, 0xf0e24a); rect(0.5, 0.82, 0.12, 0.7, 0xb82a50); rect(0.54, 0.78, 0.4, 0.6, 0xfbe4ea); dots([[0.28, 0.12], [0.4, 0.1], [0.9, 0.14]], 0.04, 0xf2a030); }
    else if (kind === 'cone') { poly([[0.5, 0.08], [0.68, 0.52], [0.32, 0.52]], 0xd8a058); oval(0.5, 0.6, 0.21, 0.17, 0xf4a8b8); oval(0.5, 0.77, 0.16, 0.14, 0xfaf0dc); dots([[0.5, 0.91]], 0.04, 0xc8281e); }
    else if (kind === 'slice') { poly([[0.5, 0.1], [0.84, 0.74], [0.16, 0.74]], 0xf2c04a); poly([[0.13, 0.72], [0.87, 0.72], [0.84, 0.86], [0.16, 0.86]], 0xb8743a); dots([[0.38, 0.6], [0.6, 0.62], [0.5, 0.38]], 0.07, 0xb82a1e); }
    else if (kind === 'cup') { rect(0.56, 0.6, 0.7, 0.96, 0xf6f2ea); poly([[0.36, 0.12], [0.64, 0.12], [0.72, 0.74], [0.28, 0.74]], 0xf6f2ea); poly([[0.335, 0.3], [0.665, 0.3], [0.695, 0.54], [0.305, 0.54]], 0xb83a2a); rect(0.25, 0.75, 0.74, 0.8, 0x4a3428); }
    else if (kind === 'bun') { oval(0.5, 0.5, 0.34, 0.33, 0xd08a40, 0, Math.PI); rect(0.13, 0.87, 0.43, 0.51, 0x5a9a3a); rect(0.16, 0.84, 0.33, 0.43, 0x5a2e1a); poly([[0.3, 0.43], [0.72, 0.43], [0.56, 0.35]], 0xf2c04a); rect(0.18, 0.82, 0.19, 0.33, 0xd08a40); dots([[0.38, 0.68], [0.52, 0.74], [0.64, 0.66]], 0.022, 0xfaf0d0); }
    else if (kind === 'bowl') { oval(0.5, 0.56, 0.38, 0.15, 0xf6f2ea); oval(0.5, 0.56, 0.33, 0.115, 0xe0a048); dots([[0.36, 0.57], [0.64, 0.55]], 0.05, 0x5a9a3a); dots([[0.5, 0.58]], 0.065, 0xfaf0dc); dots([[0.5, 0.58]], 0.032, 0xf0a020); oval(0.5, 0.56, 0.38, 0.4, 0xc8d4d8, Math.PI, 2 * Math.PI); }
    else if (kind === 'fries') { const d9 = d; for (let j = 0; j < 6; j++) { d = d9; rect(0.27 + j * 0.08, 0.33 + j * 0.08, 0.4, 0.78 + 0.05 * ((j * 3) % 4), 0xf4c850); } poly([[0.32, 0.12], [0.68, 0.12], [0.77, 0.58], [0.23, 0.58]], 0xc8281e); }
    else { oval(0.5, 0.46, 0.42, 0.33, 0xf6f2ea, 0, 2 * Math.PI, 18); oval(0.42, 0.48, 0.2, 0.15, 0x8a4a24); const d9 = d; for (const j of [0, 1, 2]) { d = d9; poly([[0.31 + j * 0.09, 0.42], [0.335 + j * 0.09, 0.42], [0.375 + j * 0.09, 0.55], [0.35 + j * 0.09, 0.55]], 0x5a2c14); } dots([[0.7, 0.56], [0.76, 0.46], [0.68, 0.4]], 0.05, 0x4a8a34); dots([[0.56, 0.28], [0.66, 0.29]], 0.045, 0xf0c050); }
  };

  // ---- film posters: a frame with spec.film. [title lines, what stands on the horizon, sky, ground, disc, ink]
  F.FILMS = [[['THE LAST', 'FERRY'], 'ship', 0x274a66, 0x14283c, 0xf2d58a, 0xf6ecd2], [['MIDNIGHT', 'ORCHARD'], 'trees', 0x33275a, 0x1c1636, 0xe8e4f2, 0xf0c85a], [['TWO MOONS', 'OVER TULSA'], 'town', 0xc8562a, 0x4a1c1c, 0xf8d878, 0xfdf0d4], [['NINE', 'LANTERNS'], 'lamps', 0x7a1e28, 0x361018, 0xf0a840, 0xf8e6c0], [['SLOW TRAIN', 'WEST'], 'hills', 0xc8842e, 0x6a2e1a, 0xf8e8b8, 0xfdf2d8], [['HOTEL', 'BAROMETER'], 'tower', 0xb85a70, 0x5a2040, 0xf6d8c8, 0xfdeee4], [['THE QUIET', 'COMET'], 'hills', 0x1e3a44, 0x102428, 0x8ae0d0, 0xe6f6ee], [['DOCTOR', 'MARIGOLD'], 'flower', 0x3a6a52, 0x1e3c30, 0xf2a030, 0xf8f0d0], [['BIG NIGHT', 'ON ELM'], 'town', 0x2c4a8a, 0x18264e, 0xf4f0c0, 0xf8dc60], [['PAPER', 'KINGDOM'], 'tower', 0xece2c8, 0xb8863a, 0xc83a2a, 0x3a2a20]];
  const film = (m, i, x0, x1, z0, z1, y, seed) => {
    const [title, what, cS, cG, cD, cI] = F.FILMS[i % F.FILMS.length], W = x1 - x0, H = z1 - z0, cx = (x0 + x1) / 2, n = [0, -1, 0], o = { solid: false, sharp: true, joint: true };
    const poly = (nm, d, pts, k) => m.as('print.' + nm, 'paper', () => { const q = pts.map(([u, v]) => [x0 + u * W, y - d, z0 + v * H]); for (let j = 1; j + 1 < q.length; j++) m.tri(q[0], q[j], q[j + 1], n, k); }, o);
    const rect = (nm, d, a, b, c, e, k) => poly(nm, d, [[a, c], [b, c], [b, e], [a, e]], k), kS = lin(cS), kG = lin(cG), kD = lin(cD), kI = lin(cI), kF = lin(cG).map((v, j) => v * 0.55 + kS[j] * 0.1), asp = W / H;
    const disc = (nm, d, u, v, r, k, N = 24) => poly(nm, d, Array.from({ length: N }, (_, j) => [u + r * Math.cos((j * 2 * Math.PI) / N), v + r * asp * Math.sin((j * 2 * Math.PI) / N)]), k);
    rect('glow', 0.0008, 0, 1, 0.34, 0.52, kS.map((v, j) => v * 0.6 + kD[j] * 0.4)); rect('land', 0.0014, 0, 1, 0, 0.36, kG);
    if (what === 'town' && title[0] === 'TWO MOONS') { disc('disc', 0.0014, 0.34, 0.72, 0.17, kD); disc('disc.1', 0.0014, 0.72, 0.62, 0.1, kD); } else if (what !== 'lamps' && what !== 'flower') disc('disc', 0.0014, what === 'ship' ? 0.66 : 0.5, 0.64, 0.27, kD);
    if (what === 'ship') { poly('hull', 0.002, [[0.2, 0.36], [0.78, 0.36], [0.86, 0.45], [0.14, 0.45]], kF); rect('cabin', 0.002, 0.3, 0.68, 0.45, 0.52, kI); rect('bridge', 0.002, 0.38, 0.58, 0.52, 0.57, kF); rect('stack', 0.002, 0.44, 0.52, 0.57, 0.67, lin(0xc83a2a)); for (let j = 0; j < 5; j++) rect('pane.' + j, 0.0026, 0.33 + j * 0.068, 0.37 + j * 0.068, 0.475, 0.5, kG); }
    else if (what === 'trees') for (let j = 0; j < 5; j++) { const u = 0.1 + j * 0.2, h = 0.1 + 0.05 * (j % 2); rect('trunk.' + j, 0.002, u - 0.013, u + 0.013, 0.33, 0.4 + h, kF); disc('crown.' + j, 0.0024, u, 0.43 + h, 0.095, kF, 14); disc('fruit.' + j, 0.003, u + 0.03, 0.42 + h, 0.018, kI, 8); }
    else if (what === 'town') { const R = F.rng(seed + i); let u = 0; for (let j = 0; j < 8; j++) { const w = 0.125, h = 0.05 + 0.17 * R(); rect('block.' + j, 0.002, u, u + w - 0.006, 0.34, 0.38 + h, kF); for (let q = 0; q < 3; q++) if (0.4 + q * 0.05 < 0.36 + h) rect('pane.' + j + '.' + q, 0.0026, u + (q % 2 ? 0.07 : 0.025), u + (q % 2 ? 0.095 : 0.05), 0.385 + q * 0.05, 0.405 + q * 0.05, kI); u += w; } }
    else if (what === 'hills') { poly('hill.0', 0.0019, [[0, 0.34], [0.62, 0.34], [0.28, 0.62]], kF.map((v, j) => v * 0.6 + kS[j] * 0.35)); poly('hill.1', 0.0024, [[0.3, 0.34], [1, 0.34], [1, 0.5], [0.74, 0.56]], kF); poly('road', 0.0018, [[0.36, 0.2], [0.64, 0.2], [0.52, 0.36], [0.49, 0.36]], kI); }
    else if (what === 'tower') { rect('tower', 0.002, 0.36, 0.64, 0.34, 0.7, kF); poly('roof', 0.002, [[0.32, 0.7], [0.68, 0.7], [0.5, 0.82]], kI); for (const u of [0.14, 0.72]) rect('wing.' + u, 0.002, u, u + 0.2, 0.34, 0.52, kF); for (let j = 0; j < 9; j++) rect('pane.' + j, 0.0026, 0.4 + 0.08 * (j % 3), 0.44 + 0.08 * (j % 3), 0.42 + 0.09 * Math.floor(j / 3), 0.46 + 0.09 * Math.floor(j / 3), kD); }
    else if (what === 'lamps') for (let j = 0; j < 9; j++) { const u = 0.17 + 0.33 * (j % 3), v = 0.44 + 0.17 * Math.floor(j / 3); disc('lamp.' + j, 0.0012, u, v, 0.085, kD, 14); rect('lamp.cap.' + j, 0.0018, u - 0.035, u + 0.035, v + 0.045, v + 0.058, kF); disc('lamp.lit.' + j, 0.0018, u, v, 0.04, kI, 10); }
    else { rect('stem', 0.0016, 0.485, 0.515, 0.3, 0.6, kF); for (let j = 0; j < 8; j++) { const t = (j * Math.PI) / 4; disc('petal.' + j, 0.0022 + 0.0004 * (j % 2), 0.5 + 0.2 * Math.cos(t), 0.62 + 0.2 * asp * Math.sin(t), 0.1, j % 2 ? kD : kD.map((v) => v * 0.8), 12); } disc('eye', 0.0034, 0.5, 0.62, 0.11, kF, 16); }
    const say = (nm, t, v, h, k) => F.flatWords(m, 'print.' + nm, 'paper', t, { o: [cx, y - (v < 0.36 ? 0.0018 : 0.0002), z0 + v * H], u: [1, 0, 0], v: [0, 0, 1], w: n }, h * H, k, { mid: 1, wide: W * 0.88, d: 0.0006 });
    title.forEach((t, j) => say('title.' + j, t, 0.255 - j * 0.095, 0.078, kI)); say('head', i % 3 ? 'NOW SHOWING' : 'COMING SOON', 0.94, 0.036, kI);
    [0.7, 0.56].forEach((w, j) => rect('credit.' + j, 0.002, 0.5 - w / 2, 0.5 + w / 2, 0.066 - j * 0.026, 0.076 - j * 0.026, kI));
  };

  F.filmArt = film;

  // ---- walldecor ---------------------------------------------------------------------------------
  const WK = {
    tv: { w: [0.8, 1.4], d: [0.15, 0.45], h: [0.47, 0.82] },
    neon: { w: [0.5, 0.9], d: [0.04, 0.05], h: [0.4, 0.7] },
    menuboard: { w: [0.9, 2.4], d: [0.03, 0.05], h: [0.6, 1.2] },
    head: { w: [0.5, 1.2], d: [0.35, 0.6], h: [0.55, 0.95] },
    wheel: { w: [0.6, 0.9], d: [0.12, 0.16], h: [0.6, 0.9] },
    lifering: { w: [0.55, 0.75], d: [0.09, 0.12], h: [0.55, 0.75] },
    guitar: { w: [0.36, 0.42], d: [0.11, 0.13], h: [0.98, 1.04] },
    sanshin: { w: [0.2, 0.24], d: [0.1, 0.12], h: [0.76, 0.82] },
    clock: { w: [0.3, 0.45], d: [0.05, 0.06], h: [0.3, 0.45] },
    frame: { w: [0.4, 1.2], d: [0.03, 0.05], h: [0.3, 0.9] },
  };
  const ROUND = ['clock', 'wheel', 'lifering'];
  F.family({
    id: 'walldecor', name: 'Wall decor', kind: 'walldecor',
    budget: (s) => ({ l0: { tv: 2000, neon: 6000, menuboard: 13000, head: 6000, wheel: 5000, lifering: 3000, guitar: 4000, sanshin: 2400, clock: 1800, frame: s.film === undefined ? 900 : 2600 }[s.kind], l1: { tv: 300, neon: 120, menuboard: 200, head: 900, wheel: 600, lifering: 400, guitar: 400, sanshin: 300, clock: 200, frame: 100 }[s.kind] }),
    slots: {
      kind: Object.keys(WK),
      neon: Object.keys(NEON),
      board: ['chalk', 'lit', 'letter'],
      head: ['deer', 'longhorn', 'fish'],
    },
    // (round pieces, the clock, the wheel and the life ring: their height is their width)
    dims: { w: (s) => WK[s.kind].w, d: (s) => WK[s.kind].d, h: (s) => (ROUND.includes(s.kind) && s.w !== undefined ? [s.w, s.w] : WK[s.kind].h) },
    rules() { return []; },
    styles: {
      sportsbar: { kind: ['tv', 'neon', 'menuboard'], board: ['lit', 'chalk'] },
      tavern: { kind: ['head', 'neon', 'menuboard', 'frame'], head: ['deer', 'longhorn'], board: ['chalk', 'letter'] },
      lodge: { kind: ['head', 'frame', 'clock'], head: ['deer', 'fish'] },
      western: { kind: ['head', 'guitar', 'frame'], head: ['longhorn', 'deer'] },
      nautical: { kind: ['wheel', 'lifering', 'head', 'frame'], head: ['fish'] },
      diner: { kind: ['neon', 'clock', 'menuboard'], board: ['letter', 'lit'] },
      cafe: { kind: ['menuboard', 'frame', 'clock'], board: ['chalk'] },
      izakaya: { kind: ['menuboard', 'tv', 'frame'], board: ['letter', 'chalk'] },
      okinawa: { kind: ['sanshin', 'frame', 'menuboard'], board: ['letter'] },
    },
    palette(s, r) { return { neon: pick([0xff3a6a, 0x3ae8ff, 0xffd23a, 0x6aff4a, 0xd84aff, 0xff8a2a], r), frame: pick([0x2a1a10, 0x6a4a2a, 0x1e1e20, 0xb89a5a, 0xe8e4dc], r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      switch (s.kind) {
        case 'tv': return ['plate', 'arm', 'tv', 'screen'];
        case 'neon': return ['backer', 'tube', 'standoff'];
        case 'menuboard': return ['board', 'frame', 'line', 'header'];
        case 'head': return s.head === 'fish' ? ['plaque', 'body', 'fin'] : ['plaque', 'neck', 'eye', s.head === 'deer' ? 'antler' : 'horn', 'ear'];
        case 'wheel': return ['hub', 'rim', 'spoke', 'handle', 'peg'];
        case 'lifering': return ['ring', 'band', 'rope'];
        case 'guitar': return ['hook', 'body', 'neck', 'head', 'peg', 'hole', 'bridge'];
        case 'sanshin': return ['hook', 'body', 'skin', 'neck', 'head', 'peg'];
        case 'clock': return ['case', 'face', 'hand', 'mark'];
        default: return ['frame', 'print'];
      }
    },
    build: (s, lod, m) => buildWall(s, lod, m),
  });

  function buildWall(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), R = F.rng(s.colors.seed | 0);
    const sharp = { as: { sharp: true } };
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yb = D / 2, yf = -D / 2;
    // (L1: the parts named in KEEP only)
    let KEEP = null;
    const ok = (name) => hi || !KEEP || KEEP.test(name);
    const box = (name, ...a) => ok(name) && T.box(name, ...a);
    const lathe = (name, ...a) => ok(name) && T.lathe(name, ...a);
    const rod = (name, ...a) => ok(name) && T.rod(name, ...a);
    const kDark = lin(0x1e1e20), kFrame = lin(s.colors.frame), kWhite = lin(0xf4f2ea), kChrome = lin(0xc8ccd0), kBrass = lin(0xb8923a);
    // a slab in the wall's plane: outline [[x, z]] counter-clockwise, from y = yb - w0 to yb - w1
    const ccw = (o) => { let a = 0; for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; a += p[0] * q[1] - q[0] * p[1]; } return a < 0 ? o.slice().reverse() : o; };
    const wslab = (name, mat, outline, w0, w1, r, k, o = {}) => ok(name) && m.as(name, mat, () => F.slab(m, { o: [0, yb, 0], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, ccw(outline), w0, w1, hi ? r : 0, k, { nE: hi ? 2 : 1, nT: 1, inset: o.inset }), Object.assign({ joint: true }, o.as || {}));
    // a ring of tube in the wall's plane: center (cx, cz), radius rr, tube radius rt, at depth y
    const ringXZ = (name, mat, cx, y, cz, rr, rt, n, k, o = {}) => ok(name) && m.as(name, mat, () => K.sweepPath(m, Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [cx + rr * Math.cos(a), y, cz + rr * Math.sin(a)]; }), K.circle(rt, N(o.sides || 8, 4)), k, [0, -1, 0], { closed: true }), Object.assign({ joint: true }, o.as || {}));
    let meta = {};
    switch (s.kind) {
      case 'tv': {
        // the wall plate, a two-link arm with its knuckle, the set with a bezel and the screen
        KEEP = /^(plate|arm|tv|screen)$/;
        const zc = H / 2, tz0 = 0, tz1 = H, ty = yf;
        box('plate', 'powder', -0.1, 0.1, yb - 0.012, yb, zc - 0.12, zc + 0.12, 0.004, kDark, WALL);
        rod('arm', 'powder', [0, yb - 0.012, zc], [0, ty + 0.045, zc], 0.02, kDark, { n: N(10, 6) });
        if (hi) lathe('arm.knuckle', 'powder', [0, (yb + ty) / 2, zc - 0.035], [0, 0, 1], [[0, 0.03], [0.07, 0.03]], 12, kDark);
        box('tv.mount', 'powder', -0.12, 0.12, ty + 0.05, ty + 0.06, zc - 0.1, zc + 0.1, 0, kDark, sharp);
        box('tv', 'plastic', x0, x1, ty, ty + 0.05, tz0, tz1, N(0.006, 0), lin(0x18181a));
        box('screen', 'screen', x0 + 0.012, x1 - 0.012, ty - 0.002, ty + 0.002, tz0 + 0.012, tz1 - 0.02, 0, lin(0x1a2430), sharp);
        if (hi) box('tv.lamp', 'screen', -0.01, 0.01, ty - 0.003, ty + 0.002, tz0 + 0.004, tz0 + 0.008, 0, lin(0x40d060), sharp);
        break;
      }
      case 'neon': {
        // a clear backer on the wall, the tubes 18 mm in front of it on standoffs
        KEEP = /^(backer|tube)$/;
        const k = lin(s.colors.neon), round = s.neon === 'record' ? Math.min(W, H) / 2 - 0.05 : 0, sx = round || W / 2 - 0.05, sz = round || H / 2 - 0.05, zc = H / 2, ty = yb - 0.03;
        box('backer', 'glass', x0, x1, yb - 0.012, yb, 0, H, 0, lin(0x2a2c30), { as: { wall: true, sharp: true } });
        if (!hi) { box('tube', 'screen', x0 + 0.04, x1 - 0.04, ty - 0.006, yb - 0.012, 0.04, H - 0.04, 0, k, sharp); break; }
        const held = []; // (one standoff where two would touch)
        NEON[s.neon].forEach((st, i) => {
          const pts = st.p.map(([u, v]) => [u * sx, ty, zc + v * sz]);
          m.as('tube.' + i, 'screen', () => K.sweepPath(m, pts, K.circle(0.006, 6), k, [0, -1, 0], { closed: !!st.closed, miter: true, smooth: true }), { joint: true });
          // a standoff at its first point and its middle
          for (const j of [0, Math.floor(pts.length / 2)]) if (!held.some((q) => Math.hypot(q[0] - pts[j][0], q[2] - pts[j][2]) < 0.012) && held.push(pts[j])) rod('standoff.' + i + '.' + j, 'plastic', [pts[j][0], yb - 0.012, pts[j][2]], [pts[j][0], ty, pts[j][2]], 0.004, lin(0xe8e8e4), { n: 6 });
        });
        // (a transformer box behind, low in a corner)
        box('backer.box', 'powder', x1 - 0.12, x1 - 0.04, yb - 0.04, yb - 0.012, 0.03, 0.09, 0.004, kDark);
        break;
      }
      case 'menuboard': {
        // a board in a frame; lines of dishes and prices (strips), a header; pictures on a lit board
        KEEP = /^(board|frame\.[btlr])$/;
        const t = 0.04, b = s.board, kB = b === 'chalk' ? lin(0x1e2420) : b === 'lit' ? lin(0xf8f4e8) : lin(0x2a2420);
        if (!hi) T.box('board', 'plastic', x0 + t, x1 - t, yb - 0.018, yb, t, H - t, 0, kB, { as: { wall: true, sharp: true } });
        else wslab('board', b === 'lit' ? 'screen' : 'plastic', F.densify([[x0 + t, t], [x1 - t, t], [x1 - t, H - t], [x0 + t, H - t]], 0.25), 0, 0.018, 0, kB, { as: { wall: true, sharp: true }, inset: 0.05 });
        box('frame.b', 'oak', x0, x1, yb - D, yb, 0, t, N(0.004, 0), kFrame, WALL);
        box('frame.t', 'oak', x0, x1, yb - D, yb, H - t, H, N(0.004, 0), kFrame, WALL);
        box('frame.l', 'oak', x0, x0 + t, yb - D, yb, t, H - t, 0, kFrame, { as: { wall: true, sharp: true } });
        box('frame.r', 'oak', x1 - t, x1, yb - D, yb, t, H - t, 0, kFrame, { as: { wall: true, sharp: true } });
        const kInk = b === 'chalk' ? lin(0xe8e8e0) : b === 'lit' ? lin(0x2a2a2a) : lin(0xf0eee8), fy = yb - 0.018;
        if (!hi) box('header', 'plastic', x0 + t + 0.05, x1 - t - 0.05, fy - 0.004, fy, H - t - 0.11, H - t - 0.04, 0, b === 'chalk' ? lin(0xe8b84a) : kInk, sharp);
        else { F.flatWords(m, 'header.words', 'gloss', menuOf(s.menu).head, { o: [0, fy, H - t - 0.0775], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, 0.075, b === 'chalk' ? lin(0xe8b84a) : kInk, { mid: 1, wide: W - 2 * t - 0.1 }); const hw = F.wordsWide(menuOf(s.menu).head, 0.075) / 2 + 0.06; for (const e of [-1, 1]) if (hw < x1 - t - 0.09) box('header', 'plastic', e < 0 ? x0 + t + 0.05 : hw, e < 0 ? -hw : x1 - t - 0.05, fy - 0.004, fy, H - t - 0.084, H - t - 0.076, 0, b === 'chalk' ? lin(0xe8b84a) : kInk, sharp); }
        const MN = menuOf(s.menu), DISH = MN.list, ND = DISH.length, price = (q) => { const v = MN.lo + ((q * 7) % 5) * MN.step; return MN.yen || F.JP ? String(v * 100 + 80 * (q % 2)) : MN.step % 1 ? v.toFixed(2) : String(v); }, d0 = (s.colors.seed | 0) >>> 0;
        const cols = W > 1.5 ? 3 : 2, cw = (W - 2 * t - 0.06) / cols, high = H - 2 * t - 0.2;
        // (a lit board: groups of a picture and two dishes, as many as the menu fills, sized to fill the board)
        const grp = b === 'lit' ? Math.max(1, Math.min(Math.floor(high / 0.21), Math.floor(ND / 2 / cols))) : 0, sc = grp ? Math.max(1, Math.min(high / grp / 0.21, (cw * 0.28) / 0.115, 1.6)) : 1;
        const pt9 = grp ? 0.07 * sc : 0.11, hl = grp ? 0.032 * Math.min(sc, 1.3) : 0.044, rows = grp ? grp * 3 : Math.max(3, Math.min(Math.ceil(ND / cols), Math.floor(high / pt9)));
        for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
          const a = x0 + t + 0.03 + c * cw + 0.02, z = H - t - 0.182 - r * pt9, len = Math.min(cw * (0.45 + R() * 0.3), cw - 0.14);
          if (z < t + 0.04) continue;
          if (b === 'lit' && r % 3 === 0) { if (hi) { const kp = pick([0xc87a3a, 0xe8c070, 0x8a3a1a, 0x6a8a3a], R); if (z - 0.14 * sc < t + 0.04) continue; box('line.pic.' + c + '.' + r, 'paper', a, a + 0.115 * sc, fy - 0.004, fy, z - 0.15 * sc, z - 0.035 * sc, 0, lin(kp), sharp); dish(m, 'line.pic.' + c + '.' + r + '.show', DISH[(c * grp * 2 + (r / 3) * 2 + (d0 % ND)) % ND], a, a + 0.115 * sc, z - 0.15 * sc, z - 0.035 * sc, fy - 0.004, lin(kp)); continue; } box('line.pic.' + c + '.' + r, 'paper', a, a + 0.1, fy - 0.004, fy, z - 0.05, z + 0.02, 0, lin(pick([0xc87a3a, 0xe8c070, 0x8a3a1a, 0x6a8a3a], R)), sharp); continue; }
          if (hi) { const q = grp ? c * grp * 2 + r - Math.floor(r / 3) - 1 : c * rows + r; if (q >= ND) continue; const tx = DISH[(q + (d0 % ND)) % ND], in9 = grp ? 0.135 * sc : 0, pw = price((q + (d0 % ND)) % ND), lw = F.wordsWide(pw, hl), e9 = a + cw - 0.065, wd = Math.min(e9 - lw - 0.03 - a - in9, F.wordsWide(tx, hl)), say = (nm, t, x, w) => F.flatWords(m, nm, 'gloss', t, { o: [x, fy, z - 0.006 + hl / 2], u: [1, 0, 0], v: [0, 0, 1], w: [0, -1, 0] }, hl, kInk, { mid: 1, wide: w }); say('line.' + c + '.' + r, tx, a + in9 + wd / 2, wd); say('line.price.' + c + '.' + r, pw, e9 - lw / 2, 99); continue; }
          box('line.' + c + '.' + r, 'plastic', a, a + len, fy - 0.004, fy, z, z + 0.018, 0, kInk, sharp);
          box('line.price.' + c + '.' + r, 'plastic', a + cw - 0.1, a + cw - 0.05, fy - 0.004, fy, z, z + 0.018, 0, kInk, sharp);
        }
        break;
      }
      case 'head': {
        // a shield plaque; a neck and head (a body of revolution reaching out, nose down a little)
        // with eyes and ears, antlers or horns; or a fish arched on its plaque
        KEEP = /^(plaque|neck|body|fin\.tail|fin\.dorsal|antler\.[0-9]|horn\.[0-9])$/;
        const sp = s.head, kWood = lin(0x5a3a1e), pw = Math.min(0.32, W * 0.45), ph = Math.min(0.42, H * 0.6), pz = H * 0.35;
        // the plaque: a shield, pointed at the bottom
        const pl = [[0, pz - ph / 2], [pw / 2, pz - ph / 2 + 0.08], [pw / 2, pz + ph / 2 - 0.04], [pw / 2 - 0.04, pz + ph / 2], [-pw / 2 + 0.04, pz + ph / 2], [-pw / 2, pz + ph / 2 - 0.04], [-pw / 2, pz - ph / 2 + 0.08]];
        if (sp === 'fish') {
          const fl = [[-W / 2 + 0.03, pz - 0.12], [W / 2 - 0.03, pz - 0.12], [W / 2 - 0.03, pz + 0.12], [-W / 2 + 0.03, pz + 0.12]];
          if (hi) wslab('plaque', 'oak', F.densify(fl, 0.25), 0, 0.022, 0.006, kWood, { as: WALL.as, inset: 0.03 });
          else T.box('plaque', 'oak', -W / 2 + 0.03, W / 2 - 0.03, yb - 0.022, yb, pz - 0.12, pz + 0.12, 0, kWood, WALL);
          // the fish: a long body of revolution along x, flattened by being thin in depth (a sweep)
          // (a trout: dark along its back, silver sides, a pale belly, spots; its mouth open a little, fins with their rays)
          const L = W - 0.16, fc = pz, kF = lin(pick([0x3a6a5a, 0x5a7a3a, 0x4a5a6a], R)), kS = lin(0xb8bcb4), kP = lin(0xe8e0cc), fy = yb - 0.022 - 0.042, xh = x1 - 0.02, xt = xh - L, sd = R() * 9;
          const hh = (t) => 0.02 + 0.062 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(t, 0.72) * 0.93 + 0.03)), 0.9) * (1 - 0.25 * t), mid = (t) => fc + 0.03 * Math.sin(t * Math.PI), end = (t) => Math.min(1, Math.sqrt(Math.max(0, t) / 0.05), Math.sqrt(Math.max(0, 1 - t) / 0.012));
          const skinAt = (t, a) => { const h = hh(t) * end(t); return [xh - L * t, fy - Math.cos(a) * h * 0.52, mid(t) + Math.sin(a) * h]; };
          const col = (u, v) => { const z = Math.sin(v * 2 * Math.PI); return z > 0.62 ? kF : z > 0.25 ? kF.map((c, e) => (c + kS[e]) / 2) : z > -0.12 ? (u > 0.22 ? [kS[0] * 1.02, kS[1] * 0.86, kS[2] * 0.8] : kS) : z > -0.6 ? kS : kP; };
          F.skin(m, 'body', 'gloss', N(26, 6), N(20, 6), (u, v) => skinAt(u, v * 2 * Math.PI), col, { wrap: true, flip: true });
          box('body', 'iron', -0.02, 0.02, fy + 0.018, yb - 0.02, fc - 0.012, fc + 0.02, 0, kDark, sharp);
          const fin = (nm, pts, dy) => wslab(nm, 'gloss', pts, dy, dy + 0.006, 0, kF.map((c) => c * 0.85), { as: { sharp: true } }), xT = xt + 0.012, za = mid(1), dt = yb - fy - 0.003;
          fin('fin.tail', hi ? [[xT, za - 0.018], [xT, za + 0.018], [xT - 0.05, za + 0.066], [x0 + 0.005, za + 0.098], [x0 + 0.022, za + 0.045], [x0 + 0.03, za], [x0 + 0.022, za - 0.045], [x0 + 0.005, za - 0.098], [xT - 0.05, za - 0.066]] : [[xT, za - 0.018], [xT, za + 0.018], [x0 + 0.005, za + 0.098], [x0 + 0.03, za], [x0 + 0.005, za - 0.098]], dt);
          const up = (t) => [xh - L * t, mid(t) + hh(t) - 0.008], dn = (t) => [xh - L * t, mid(t) - hh(t) + 0.008], P2 = (p, a, b) => [p[0] + a, p[1] + b];
          fin('fin.dorsal', [up(0.36), P2(up(0.42), -0.01, 0.055), P2(up(0.5), -0.015, 0.038), up(0.52)], dt);
          if (hi) {
            fin('fin.low', [dn(0.68), dn(0.78), P2(dn(0.78), -0.03, -0.034), P2(dn(0.72), -0.02, -0.045)], dt); fin('fin.belly', [dn(0.44), dn(0.52), P2(dn(0.54), -0.025, -0.032)], dt); fin('fin.adipose', [up(0.76), P2(up(0.79), -0.014, 0.02), up(0.8)], dt);
            const g = skinAt(0.22, -0.35); m.as('fin.side', 'gloss', () => K.sweepPath(m, [[g[0] + 0.004, g[1] + 0.004, g[2]], [g[0] - 0.02, g[1] - 0.007, g[2] - 0.012], [g[0] - 0.05, g[1] - 0.012, g[2] - 0.03], [g[0] - 0.066, g[1] - 0.012, g[2] - 0.042]], K.circle(1, 8).map(([a, b]) => [a * 0.0022, b * 0.018]), kF.map((c) => c * 0.8), [0, -1, 0], { scale: [0.5, 1, 0.9, 0.2] }), { joint: true });
            const e = skinAt(0.085, 0.45); lathe('body.eye', 'gloss', [e[0], e[1] + 0.001, e[2]], [0.1, -1, 0.35], [[0, 0.0105], [0.003, 0.0095], [0.0045, 0.005]], 14, lin(0xd8b050)); lathe('body.eye', 'gloss', [e[0], e[1] - 0.003, e[2] + 0.001], [0.1, -1, 0.35], [[0, 0.006], [0.0025, 0.0045]], 12, kDark);
            for (let q = 0; q < 34; q++) { const t = 0.2 + 0.7 * R(), a = 0.05 + 1.05 * R(), c = skinAt(t, a), r = 0.0032 + 0.0016 * (q % 3) / 2; lathe('body', 'gloss', [c[0], c[1] + 0.0004, c[2]], [0, -0.52 * Math.cos(a) / 0.52, Math.sin(a) * 0.52], [[0, r], [0.0012, r * 0.7]], 6, lin(0x22221c)); }
            const line = (nm, f, r) => m.as(nm, 'gloss', () => K.sweepPath(m, f, K.circle(r, 6), lin(0x2a2a26), [0, -1, 0], { smooth: true }), { joint: true });
            line('body', [0, 1, 2, 3, 4].map((q) => skinAt(0.012 + q * 0.018, -0.28 - q * 0.09)), 0.0022); line('body', Array.from({ length: 8 }, (_, q) => { const a = -0.95 + q * 0.27; return skinAt(0.17 + 0.022 * Math.cos(a), a); }), 0.002);
          }
          meta = { wall: true };
          break;
        }
        wslab('plaque', 'oak', F.densify(pl, 0.25), 0, 0.025, 0.008, kWood, { as: WALL.as, inset: 0.03 });
        const kHide = sp === 'deer' ? lin(0x8a5a32) : lin(pick([0x6a3a1e, 0xd8c8b0, 0x3a2a1e], R)), hy0 = yb - 0.025, len = Math.min(D - 0.06, 0.4);
        // the neck and head: along -y, falling 0.12 m toward the nose
        // (the neck off the plaque, up and forward; the head carried level on it, its muzzle, ears turned out)
        const wd = sp === 'deer' ? 1 : 1.3, Yh = (f) => hy0 - (len - 0.012) * f, ov = (a, b) => K.circle(1, N(18, 6)).map(([p, q]) => [p * a, q * b]), sweep = (nm, mat, p, prof, k, sc) => m.as(nm, mat, () => K.sweepPath(m, p.map(([f, z, x]) => [x || 0, Yh(f), pz + z]), prof, k, [1, 0, 0], { scale: sc }), { joint: true });
        sweep('neck', 'fabric', [[-0.005, -0.012], [0.07, -0.008], [0.15, 0.003], [0.23, 0.021], [0.31, 0.045], [0.39, 0.075], [0.48, 0.118]], ov(0.082 * wd, 0.1), kHide, [1.06, 1.02, 0.94, 0.84, 0.73, 0.62, 0.52]);
        sweep('neck', 'fabric', [[0.36, 0.17], [0.39, 0.17], [0.48, 0.168], [0.6, 0.152], [0.74, 0.12], [0.87, 0.086], [0.95, 0.07]].filter((_, q) => hi || q % 2 === 0), ov(0.062 * wd, 0.072), kHide, [0.35, 0.72, 1, 0.94, 0.7, 0.58, 0.52].filter((_, q) => hi || q % 2 === 0));
        sweep('neck', 'fabric', [[0.86, 0.088], [0.93, 0.073], [0.98, 0.063], [1, 0.06]].filter((_, q) => hi || q % 3 === 0), ov(0.037 * wd, 0.043), sp === 'deer' ? lin(0xe8dcc8) : kHide.map((v) => Math.min(1, v * 1.5 + 0.05)), [1.02, 1, 0.84, 0.5].filter((_, q) => hi || q % 3 === 0));
        if (hi) {
          for (const sx of [-1, 1]) {
            const q = sx > 0 ? 1 : 0; lathe('eye.' + q, 'gloss', [sx * 0.053 * wd, Yh(0.6), pz + 0.168], [sx, -0.25, 0.15], [[0, 0.0125], [0.005, 0.0115], [0.009, 0.006]], 12, kDark);
            // (an ear: a leaf, cupped, paler inside)
            for (const [e, k, g] of [[0, kHide, 1], [1, lin(0xe0c8b0), 0.72]]) m.as('ear.' + q + (e ? '.in' : ''), 'fabric', () => K.sweepPath(m, [[sx * 0.042 * wd, Yh(0.42) - e * 0.009, pz + 0.205], [sx * 0.075 * wd, Yh(0.4) - e * 0.009, pz + 0.23], [sx * 0.11 * wd, Yh(0.39) - e * 0.009, pz + 0.25], [sx * 0.142 * wd, Yh(0.38) - e * 0.009, pz + 0.262]], K.circle(1, 10).map(([a, b]) => [a * 0.031 * g, b * 0.0075]), k, [0, 0, 1], { scale: [0.55, 1, 0.85, 0.12] }), { joint: true });
          }
          lathe('neck.nose', 'gloss', [0, Yh(0.99), pz + 0.07], [0, -1, 0.1], [[0, 0.021 * wd], [0.009, 0.017 * wd], [0.0115, 0.008]], 14, kDark);
        }
        if (sp === 'deer') {
          // antlers: a main beam curving up and out from each side of the head, three tines up
          const kA = lin(0xd8c8a8);
          for (const sx of [-1, 1]) {
            // (the beam: up and back off the brow, out, then round to the front with its tip turned in; tines stand up from it)
            const b0 = [sx * 0.028, Yh(0.46), pz + 0.215], spread = W / 2 - 0.05, top = H - 0.015, bz = Math.max(0.1, top - 0.13 - b0[2]);
            const pts = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [b0[0] + sx * spread * Math.pow(Math.sin(t * Math.PI * 0.62), 1.25), b0[1] + 0.09 * Math.sin(Math.min(1, t * 1.6) * Math.PI) - 0.15 * t * t, b0[2] + bz * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5)]; });
            m.as('antler.' + (sx > 0 ? 1 : 0), 'gloss', () => K.sweepPath(m, hi ? pts : [[pts[0][0], pts[0][1], pts[0][2] - 0.02], pts[2], pts[5], pts[7], pts[8]], K.circle(0.014, N(8, 4)), kA, [0, -1, 0], { scale: (i, n) => 1.15 - 0.7 * (i / (n - 1)) }), { joint: true });
            if (!hi) { const p = pts[7]; m.as('antler.' + (sx > 0 ? 1 : 0), 'gloss', () => K.sweepPath(m, [p, [p[0], p[1] - 0.018, Math.max(...[[1, 0.09], [3, 0.17], [5, 0.14], [7, 0.08]].map(([e, h]) => Math.min(top, pts[e][2] + h)))]], K.circle(0.007, 3), kA, [0, 1, 0]), { joint: true }); }
            if (hi) for (const [i, j, h] of [[1, 0, 0.09], [3, 1, 0.17], [5, 2, 0.14], [7, 3, 0.08]]) { const p = pts[i], z1 = Math.min(top, p[2] + h), v = z1 - p[2]; m.as('antler.' + (sx > 0 ? 1 : 0), 'gloss', () => K.sweepPath(m, [p, [p[0] + sx * 0.012, p[1] - 0.012, p[2] + v * 0.45], [p[0] + sx * 0.008, p[1] - 0.018, p[2] + v * 0.8], [p[0], p[1] - 0.018, z1]], K.circle(0.009, 7), kA, [0, 1, 0], { scale: [1, 0.85, 0.55, 0.2] }), { joint: true }); }
          }
        } else {
          // longhorn: horns sweeping out level, then up at the tips
          const kH2 = lin(0xe8dcc0);
          for (const sx of [-1, 1]) {
            const b0 = [sx * 0.056, Yh(0.45), pz + 0.205], spread = W / 2 - 0.02;
            const pts = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [b0[0] + sx * (spread - 0.06) * Math.sin(t * Math.PI * 0.5), b0[1] - 0.04 * Math.sin(t * Math.PI), b0[2] + 0.02 * t + 0.14 * Math.pow(t, 3.2)]; });
            m.as('horn.' + (sx > 0 ? 1 : 0), 'gloss', () => K.sweepPath(m, hi ? pts : [pts[0], pts[5], pts[9], pts[12]], K.circle(0.022, N(8, 4)), kH2, [0, -1, 0], { scale: (i, n) => 1 - 0.75 * (i / (n - 1)) }), { joint: true });
          }
        }
        break;
      }
      case 'wheel': {
        // a ship's wheel on a peg: hub, rim, eight spokes running out past the rim into handles
        KEEP = /^(peg|hub|rim|spoke\.[0-9]|handle\.[0-9])$/;
        const kW = lin(pick([0x6a4a2a, 0x8a5a32, 0x4a2a14], R)), rr = W / 2 - 0.1, cz = H / 2, cy = yb - 0.07;
        box('peg', 'oak', -0.02, 0.02, cy + 0.025, yb, cz - 0.02, cz + 0.02, 0, kW, { as: { wall: true, sharp: true } });
        lathe('hub', 'oak', [0, cy + 0.03, cz], [0, -1, 0], [[0, 0.06], [0.02, 0.07], [0.05, 0.07], [0.07, 0.05]], N(16, 8), kW);
        ringXZ('rim', 'oak', 0, cy - 0.005, cz, rr, 0.024, N(32, 12), kW, { sides: 8 });
        if (hi) ringXZ('rim.inner', 'oak', 0, cy - 0.005, cz, rr * 0.55, 0.015, 24, kW, { sides: 6 });
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
          rod('spoke.' + i, 'oak', [c * 0.06, cy - 0.005, cz + sn * 0.06], [c * (rr - 0.008), cy - 0.005, cz + sn * (rr - 0.008)], 0.014, kW, { n: N(8, 4) });
          lathe('handle.' + i, 'oak', [c * (rr + 0.008), cy - 0.005, cz + sn * (rr + 0.008)], [c, 0, sn], [[0, 0.014], [0.022, 0.014], [0.042, 0.02], [0.067, 0.018], [0.087, 0.022], [0.092, 0.012]], N(10, 4), kW);
        }
        break;
      }
      case 'lifering': {
        // a ring against the wall, four bands, a rope looped round it
        KEEP = null;
        const rt = D / 2, rr = W / 2 - rt, cz = H / 2, cy = yb - rt;
        if (!hi) ringXZ('ring', 'plastic', 0, cy, cz, rr, rt, 12, kWhite, { sides: 6, as: { wall: true } });
        else {
          // eight arcs, white and red by turns, 1 mm apart (each touches the wall)
          let a = Math.PI / 4 - Math.PI / 12;
          for (let i = 0; i < 8; i++) {
            const span = i % 2 ? Math.PI / 6 : Math.PI / 3, g = 0.001 / rr, nn = i % 2 ? 4 : 8;
            const pts = Array.from({ length: nn + 1 }, (_, j) => { const t = a + g / 2 + ((span - g) * j) / nn; return [rr * Math.cos(t), cy, cz + rr * Math.sin(t)]; });
            m.as((i % 2 ? 'band.' : 'ring.') + i, 'plastic', () => K.sweepPath(m, pts, K.circle(rt, 12), i % 2 ? lin(0xc82a22) : kWhite, [0, -1, 0]), { joint: true, wall: true });
            a += span;
          }
          // the rope round the outside
          ringXZ('rope', 'fabric', 0, cy, cz, rr + rt - 0.004, 0.007, 40, lin(0xd8c8a0), { sides: 6 });
        }
        meta = { wall: true };
        break;
      }
      case 'guitar': case 'sanshin': {
        // hung by its head on a hook; the body's back 4 mm off the wall
        const g = s.kind === 'guitar', kBody = g ? lin(pick([0xb8823a, 0x6a3a1a, 0x2a1a10, 0xc8a070], R)) : lin(0x1e1610), kNeck = lin(0x3a2414);
        const bt = g ? 0.09 : 0.08, by0 = yb - 0.004, hz = H - 0.03;
        KEEP = /^(hook|body|neck|head|skin)$/;
        let topZ;
        if (g) {
          // the body: an outline of two bouts and a waist, with its sound hole and bridge
          const bw = W / 2, out = [];
          const prof = (t) => { const z = 0.48 * t; const r = t < 0.45 ? bw * (0.62 + 0.38 * Math.sin((t / 0.45) * Math.PI * 0.5 + 0.2)) : t < 0.62 ? bw * 0.66 : bw * (0.66 + 0.14 * Math.sin(((t - 0.62) / 0.38) * Math.PI)); return [Math.min(bw, r), z]; };
          for (let i = 0; i <= 16; i++) { const [r, z] = prof(i / 16); out.push([r * (i === 0 || i === 16 ? 0.55 : 1), z]); }
          const outline = [...out, ...out.slice().reverse().map(([r, z]) => [-r, z])].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4);
          if (outline.length > 2 && Math.hypot(outline[0][0] - outline[outline.length - 1][0], outline[0][1] - outline[outline.length - 1][1]) < 1e-4) outline.pop();
          wslab('body', 'gloss', outline, 0.004, 0.004 + bt, 0.012, kBody, { inset: 0.04 });
          topZ = 0.48;
          if (hi) {
            lathe('hole', 'iron', [0, by0 - bt + 0.001, 0.3], [0, -1, 0], [[0, 0.045], [0.004, 0.045]], 20, kDark);
            box('bridge', 'oak', -0.06, 0.06, by0 - bt - 0.008, by0 - bt + 0.001, 0.1, 0.122, 0.003, kNeck);
          }
        } else {
          // the sanshin: a rounded box body, its two snakeskin faces
          box('body', 'oak', -W / 2 + 0.01, W / 2 - 0.01, by0 - bt, by0, 0, 0.18, N(0.02, 0), kBody);
          box('skin', 'leather', -W / 2 + 0.025, W / 2 - 0.025, by0 - bt - 0.003, by0 - bt + 0.004, 0.015, 0.165, 0, lin(0x3a3228), sharp);
          if (hi) box('skin.back', 'leather', -W / 2 + 0.025, W / 2 - 0.025, by0 - 0.004, by0 + 0.002, 0.015, 0.165, 0, lin(0x3a3228), sharp);
          topZ = 0.18;
        }
        // the neck up to the head, the head with its pegs, the hook it hangs from
        const nw = g ? 0.026 : 0.014, ny = by0 - bt + (g ? 0.0 : 0.02), hd = g ? 0.19 : 0.12, nTop = hz - hd;
        box('neck', 'oak', -nw, nw, ny - 0.022, ny + 0.004, topZ - (g ? 0.02 : 0.012), nTop, N(0.006, 0), kNeck);
        box('head', 'oak', -nw - (g ? 0.018 : 0.004), nw + (g ? 0.018 : 0.004), ny - 0.016, ny + 0.002, nTop, H - 0.005, N(0.005, 0), g ? kNeck : lin(0x1a1410));
        if (hi) for (let i = 0; i < (g ? 6 : 3); i++) {
          const z = nTop + 0.04 + (i % (g ? 3 : 3)) * (g ? 0.045 : 0.03), sx = g ? (i < 3 ? -1 : 1) : (i === 1 ? 1 : -1);
          lathe('peg.' + i, 'chrome', [sx * (nw + (g ? 0.018 : 0.004)), ny - 0.007, z], [sx, 0, 0], [[0, 0.004], [0.02, 0.004], [0.024, 0.01], [0.034, 0.01]], 8, g ? kChrome : lin(0xe8dcc0));
        }
        // the hook: a block on the wall with two prongs the head rests on (under the head's shoulders)
        box('hook', 'powder', -0.03, 0.03, ny + 0.002, yb, H - 0.04, H - 0.012, 0.004, kDark, WALL);
        break;
      }
      case 'clock': {
        // a round case (its back against the wall), the face, twelve marks, two hands
        KEEP = /^case$/;
        const r = W / 2, cz = H / 2;
        lathe('case', 'powder', [0, yb, cz], [0, -1, 0], hi ? [[0, r * 0.96], [D * 0.6, r]] : [[0, r], [D, r]], N(32, 12), kFrame, WALL);
        if (hi) lathe('case.bezel', 'powder', [0, yb, cz], [0, -1, 0], [[D * 0.6 - 0.002, r - 0.022], [D * 0.6 - 0.002, r], [D * 0.9, r], [D, r * 0.95], [D, r - 0.022], [D * 0.6 - 0.002, r - 0.022]], 32, kFrame, { caps: [false, false] });
        lathe('face', 'paper', [0, yb - D * 0.6 + 0.001, cz], [0, -1, 0], [[0, r - 0.024], [0.003, r - 0.024]], N(32, 12), kWhite);
        const fy = yb - D * 0.6 - 0.002;
        if (hi) for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2, mx = Math.sin(a) * (r - 0.04), mz = cz + Math.cos(a) * (r - 0.04), L = i % 3 ? 0.012 : 0.03;
          T.box('mark.' + i, 'plastic', mx - 0.003, mx + 0.003, fy - 0.004, fy, mz - L / 2, mz + L / 2, 0, kDark, sharp);
        }
        if (hi) {
          T.box('hand.h', 'plastic', -0.004, 0.004, fy - 0.004, fy, cz - 0.01, cz + r * 0.5, 0, kDark, sharp);
          m.as('hand.min', 'plastic', () => F.slab(m, { o: [0, fy - 0.004, cz], u: [Math.cos(1.1), 0, -Math.sin(1.1)], v: [Math.sin(1.1), 0, Math.cos(1.1)], w: [0, -1, 0] }, [[-0.003, -0.01], [0.003, -0.01], [0.003, r * 0.78], [-0.003, r * 0.78]], 0, 0.004, 0, kDark, { nE: 1, nT: 1 }), { joint: true, sharp: true });
        }
        break;
      }
      default: {
        // a frame of four moldings, the print inside with its blocks of color
        const t = Math.min(0.06, Math.max(0.03, W * 0.05)), kF = kFrame;
        if (!hi) { T.box('frame', 'oak', x0, x1, yb - D, yb, 0, H, 0, kF, WALL); break; }
        box('frame.b', 'oak', x0, x1, yb - D, yb, 0, t, N(0.004, 0), kF, WALL);
        box('frame.t', 'oak', x0, x1, yb - D, yb, H - t, H, N(0.004, 0), kF, WALL);
        box('frame.l', 'oak', x0, x0 + t, yb - D, yb, t, H - t, 0, kF, { as: { wall: true, sharp: true } });
        box('frame.r', 'oak', x1 - t, x1, yb - D, yb, t, H - t, 0, kF, { as: { wall: true, sharp: true } });
        if (s.film === undefined) box('print', 'paper', x0 + t, x1 - t, yb - 0.012, yb, t, H - t, 0, lin(pick([0xf0ece0, 0xe8e0d0, 0x2a3a4a, 0xd8c8a8], R)), { as: { wall: true, sharp: true } });
        if (s.film !== undefined) { box('print', 'paper', x0 + t, x1 - t, yb - 0.012, yb, t, H - t, 0, lin(F.FILMS[s.film % F.FILMS.length][2]), { as: { wall: true, sharp: true } }); film(m, s.film, x0 + t, x1 - t, t, H - t, yb - 0.012, s.colors.seed | 0); break; }
        // (a picture in its mat, or to the frame's edge)
        const mg = R() < 0.6 ? Math.min(W, H) * 0.1 : 0.004; F.screens.put(m, 'print', 'art', Math.floor(R() * 24), x0 + t + mg, x1 - t - mg, t + mg, H - t - mg, yb - 0.012, -1, { fit: true });
      }
    }
    return Object.assign({ wall: true, mount: 'wall', probes: [{ name: 'height', size: 'h', value: H, range: WK[s.kind].h }], clearance: { front: 0, back: 0, side: 0 } }, meta);
  }

  // ---- realty --------------------------------------------------------------------------------------
  // What a real estate office hangs up. `areamap`: a framed line drawing of the district (streets, a
  // river or a shore, a park, blocks of houses) with a pin at every listing. `homepic`: a framed
  // picture of a house, one of five kinds. `listings`: cards on wires inside the front window, facing
  // the street (its front, -y), each a house over its details (`photo`) or a floor plan (`plan`,
  // Japan's). No words: headings and prices are strips. The map and the pictures are wall pieces like
  // walldecor's; the listings hang on their own.
  const RK = {
    areamap: { w: [1.0, 1.9], d: [0.04, 0.05], h: [0.8, 1.2] },
    homepic: { w: [0.5, 1.1], d: [0.03, 0.045], h: [0.4, 0.75] },
    listings: { w: [0.44, 2.6], d: [0.012, 0.012], h: [0.38, 1.3] },
  };
  const HOMES = ['gable', 'twostory', 'modern', 'bungalow', 'townhouse'];
  F.family({
    id: 'realty', name: 'Real estate office wall and window pieces', kind: 'walldecor',
    budget: (s) => ({ l0: { areamap: 5000, homepic: 1200, listings: 7000 }[s.kind], l1: { areamap: 400, homepic: 120, listings: 1200 }[s.kind] }),
    slots: { kind: Object.keys(RK), home: HOMES, card: ['photo', 'plan'] },
    dims: { w: (s) => RK[s.kind].w, d: (s) => RK[s.kind].d, h: (s) => RK[s.kind].h },
    rules() { return []; },
    styles: { realtor: { card: ['photo'] }, realtorjp: { card: ['plan'], home: ['modern', 'twostory'] } },
    palette(s, r) { return { frame: pick([0x1e1e20, 0x6a4a2a, 0xb89a5a, 0xe8e4dc], r), brand: pick([0x1f3050, 0x9e2620, 0x2f4a3a], r), seed: Math.floor(r() * 1e9) }; },
    details(s) {
      if (s.kind === 'areamap') return ['frame', 'sheet', 'street', 'pin', 'header'];
      if (s.kind === 'homepic') return ['frame', 'sheet', 'house', 'roof', 'door'];
      return ['wire', 'card', s.card === 'plan' ? 'room' : 'photo'];
    },
    build: (s, lod, m) => buildRealty(s, lod, m),
  });

  function buildRealty(s, lod, m) {
    const hi = lod === 0, T = F.kitTools(m, hi), sharp = { as: { sharp: true } };
    // (what is drawn: each copy its own, colors.stock)
    const st = s.colors.stock, R = F.rng((st === undefined ? s.colors.seed : st) | 0), home0 = st === undefined ? s.home : HOMES[st % HOMES.length];
    const W = s.w, D = s.d, H = s.h, x0 = -W / 2, x1 = W / 2, yb = D / 2;
    const kInk = lin(0x34383c), kBrand = lin(s.colors.brand), kFrame = lin(s.colors.frame);
    // print: a flat shape on the sheet whose face is y = yp, `up` off it (0.5-1.5 mm: what lies over
    // what), seen from the front only
    const poly = (name, yp, up, pts, k) => {
      let ar = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; ar += p[0] * q[1] - q[0] * p[1]; });
      const P = (ar < 0 ? pts.slice().reverse() : pts).map(([x, z]) => [x, yp - up, z]);
      m.as(name, 'paper', () => { for (let i = 1; i < P.length - 1; i++) m.tri(P[0], P[i], P[i + 1], [0, -1, 0], k); }, { joint: true, sharp: true, solid: false });
    };
    const flat = (name, yp, up, a, b, c, d, k) => poly(name, yp, up, [[a, c], [b, c], [b, d], [a, d]], k);
    // a line from p to q, w wide, in lengths of up to 30 times that (no slivers)
    const line = (name, yp, up, p, q, w, k) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (-(q[1] - p[1]) / L) * w / 2, nz = ((q[0] - p[0]) / L) * w / 2; k3 = Math.max(1, Math.ceil(L / (w * 30))), at = (i, s2) => [p[0] + ((q[0] - p[0]) * i) / k3 + s2 * nx, yp - up, p[1] + ((q[1] - p[1]) * i) / k3 + s2 * nz];
      m.as(name, 'paper', () => { for (let i = 0; i < k3; i++) m.quad(at(i, 1), at(i, -1), at(i + 1, -1), at(i + 1, 1), [0, -1, 0], k); }, { joint: true, sharp: true, solid: false });
    };
    // (from afar the frame is one box, the sheet on its front: the sheet's face comes back)
    const framed = (t, k) => {
      if (!hi) { T.box('frame', 'oak', x0, x1, yb - D, yb, 0, H, 0, kFrame, WALL); flat('sheet', yb - D, 0.0005, x0 + t, x1 - t, t, H - t, k); return yb - D - 0.0004; }
      const o = { as: { wall: true, sharp: true } };
      T.box('frame.b', 'oak', x0, x1, yb - D, yb, 0, t, hi ? 0.004 : 0, kFrame, WALL); T.box('frame.t', 'oak', x0, x1, yb - D, yb, H - t, H, hi ? 0.004 : 0, kFrame, WALL);
      T.box('frame.l', 'oak', x0, x0 + t, yb - D, yb, t, H - t, 0, kFrame, o); T.box('frame.r', 'oak', x1 - t, x1, yb - D, yb, t, H - t, 0, kFrame, o);
      T.box('sheet', 'paper', x0 + t - 0.0002, x1 - t + 0.0002, yb - 0.012, yb, t, H - t, 0, k, { as: { wall: true, sharp: true } });
      return yb - 0.012;
    };
    // a house in its yard, in the box [a, b] x [c, d]: `more` for its windows, path and tree
    const scene = (pre, yp, a, b, c, d, home, more) => {
      const w = b - a, h = d - c, X = (u) => a + u * w, Z = (v) => c + v * h;
      const wall = lin(pick([0xf0ebe0, 0xc8d4dc, 0xd8c8a0, 0xa8503c, 0xb8c4a8, 0xe0d0c0, 0x8a96a0], R)), roof = lin(pick([0x4a4640, 0x6a3a2a, 0x5a6068, 0x3a3a3c], R)), dr = lin(pick([0x9e2620, 0x24405a, 0x3a5a3a, 0x3a2a1e], R)), gl = lin(0x4a6478);
      const P = (n) => pre + n;
      flat(P('sky'), yp, 0.0005, a, b, Z(0.3), d, lin(pick([0x94bcdc, 0xb0cce0, 0xe8c8a0], R)));
      flat(P('lawn'), yp, 0.0005, a, b, c, Z(0.3), lin(pick([0x6a9a4a, 0x7aa454, 0x88a060], R)));
      const F1 = (n, u0, u1, v0, v1, k, up = 0.0009) => flat(P(n), yp, up, X(u0), X(u1), Z(v0), Z(v1), k), Pg = (n, pts, k, up = 0.0009) => poly(P(n), yp, up, pts.map(([u, v]) => [X(u), Z(v)]), k);
      let dx = 0.5, wins = [];
      if (home === 'twostory') { F1('house', 0.22, 0.78, 0.2, 0.68, wall); Pg('roof', [[0.17, 0.68], [0.83, 0.68], [0.72, 0.88], [0.28, 0.88]], roof); wins = [[0.27, 0.5], [0.46, 0.5], [0.65, 0.5], [0.27, 0.27], [0.65, 0.27]]; }
      else if (home === 'modern') { F1('house', 0.14, 0.62, 0.2, 0.52, wall); F1('house.up', 0.38, 0.86, 0.52, 0.78, lin(0xf4f2ee)); F1('roof', 0.35, 0.89, 0.78, 0.82, roof); F1('roof.low', 0.11, 0.38, 0.52, 0.56, roof); dx = 0.52; wins = [[0.2, 0.28], [0.32, 0.28], [0.45, 0.59], [0.58, 0.59], [0.71, 0.59]]; }
      else if (home === 'bungalow') { F1('house', 0.14, 0.86, 0.2, 0.48, wall); Pg('roof', [[0.08, 0.48], [0.92, 0.48], [0.74, 0.7], [0.26, 0.7]], roof); wins = [[0.2, 0.28], [0.32, 0.28], [0.64, 0.28], [0.75, 0.28]]; }
      else if (home === 'townhouse') { F1('house', 0.1, 0.366, 0.2, 0.8, wall); F1('house.mid', 0.366, 0.633, 0.2, 0.84, lin(0xa8503c)); F1('house.far', 0.633, 0.9, 0.2, 0.8, lin(0xd8c8a0)); F1('roof', 0.08, 0.366, 0.8, 0.84, roof); F1('roof.mid', 0.366, 0.633, 0.84, 0.88, roof); F1('roof.far', 0.633, 0.92, 0.8, 0.84, roof); wins = [[0.14, 0.62], [0.25, 0.62], [0.41, 0.64], [0.52, 0.64], [0.68, 0.62], [0.79, 0.62], [0.14, 0.42], [0.41, 0.44], [0.68, 0.42]]; }
      else { F1('house', 0.24, 0.76, 0.2, 0.54, wall); Pg('roof', [[0.18, 0.54], [0.82, 0.54], [0.5, 0.86]], roof); wins = [[0.3, 0.32], [0.62, 0.32]]; }
      F1('door', dx - 0.04, dx + 0.04, 0.2, 0.4, dr, 0.0013);
      if (!more) return;
      wins.forEach(([u, v], i) => F1('window.' + i, u, u + 0.08, v, v + 0.12, gl, 0.0013));
      Pg('path', [[dx - 0.04, 0.2], [dx + 0.04, 0.2], [dx + 0.1, 0], [dx - 0.02, 0]], lin(0xd0c8bc));
      const tx = R() < 0.5 ? 0.07 : 0.93, tr = 0.06;
      F1('tree.trunk', tx - 0.01, tx + 0.01, 0.22, 0.42, lin(0x5a4030));
      Pg('tree', Array.from({ length: 10 }, (_, i) => { const t = (i / 10) * Math.PI * 2; return [tx + tr * Math.cos(t), 0.52 + 0.14 * Math.sin(t)]; }), lin(pick([0x3e6a34, 0x5a8040, 0xa86a30], R)), 0.0013);
    };
    const meta = { wall: true, mount: 'wall', probes: [{ name: 'height', size: 'h', value: H, range: RK[s.kind].h }], clearance: { front: 0, back: 0, side: 0 } };
    if (s.kind === 'homepic') {
      const t = 0.028, mt = t + 0.045;
      const yp = framed(t, lin(0xf6f4ee));
      scene('', yp, x0 + mt, x1 - mt, mt, H - mt, home0, hi);
      return meta;
    }
    if (s.kind === 'areamap') {
      const t = 0.03, a = x0 + t + 0.03, b = x1 - t - 0.03, c = t + 0.03, d = H - t - 0.13, w = b - a, h = d - c;
      const yp = framed(t, lin(0xf4f0e2));
      flat('header', yp, 0.0005, a, a + w * 0.45, H - t - 0.09, H - t - 0.045, kBrand);
      if (hi) F.words(m, 'header', 'gloss', 'AREA MAP', a + w * 0.225, H - t - 0.082, 0.029, yp - 0.0046, yp - 0.0002, lin(0xf6f4ee), { wide: w * 0.4 });
      // the border of the drawing, its water (a shore down one side, or a river across), its park
      const lw = 0.004, X = (u) => a + u * w, Z = (v) => c + v * h;
      const shore = R() < 0.5, side = R() < 0.5 ? 0 : 1, m1 = (u) => X(side ? 1 - u : u), kWater = lin(0xb4d0dc);
      const e = Array.from({ length: 7 }, (_, i) => 0.14 + 0.05 * Math.sin(i * 1.3 + R() * 1.5)), rz = 0.35 + R() * 0.3, rv = e.map((q, i) => rz + (q - 0.14) * 2);
      if (shore) for (let i = 0; i < 6; i++) poly('water.' + i, yp, 0.0004, [[m1(0), Z(i / 6)], [m1(e[i]), Z(i / 6)], [m1(e[i + 1]), Z((i + 1) / 6)], [m1(0), Z((i + 1) / 6)]], kWater);
      else for (let i = 0; i < 6; i++) poly('water.' + i, yp, 0.0004, [[X(i / 6), Z(rv[i] - 0.035)], [X((i + 1) / 6), Z(rv[i + 1] - 0.035)], [X((i + 1) / 6), Z(rv[i + 1] + 0.035)], [X(i / 6), Z(rv[i] + 0.035)]], kWater);
      if (!hi) for (const [i, u] of [0.3, 0.5, 0.7].entries()) { flat('street.v' + i, yp, 0.0009, m1(u) - 0.004, m1(u) + 0.004, c, d, kInk); }
      else for (const [n, p] of [['b', [[a, c], [b, c]]], ['t', [[a, d], [b, d]]], ['l', [[a, c + lw], [a, d - lw]]], ['r', [[b, c + lw], [b, d - lw]]]]) line('border.' + n, yp, 0.00148, ...p, lw, kInk);
      // streets: avenues up the sheet and cross streets, a little off square, every third one wide; a
      // boulevard cut across them
      const u0 = shore ? 0.24 : 0.03, nv = 6 + Math.floor(R() * 3), nh = 5 + Math.floor(R() * 2), us = [], vs = [];
      for (let i = 0; i < nv; i++) us.push(u0 + ((0.97 - u0) * (i + 0.3 + R() * 0.4)) / nv);
      for (let j = 0; j < nh; j++) vs.push((j + 0.3 + R() * 0.4) / nh);
      const pk = [Math.floor(R() * (nv - 1)), Math.floor(R() * (nh - 1))], wet = (v, o = 0.13) => !shore && Math.abs(v - rz) < o;
      if (hi) {
        us.forEach((u, i) => line('street.v' + i, yp, 0.00075, [m1(u), c + lw], [m1(u + (R() - 0.5) * 0.02), d - lw], i % 3 === 1 ? 0.009 : 0.0035, kInk));
        vs.forEach((v, j) => { if (!wet(v)) line('street.h' + j, yp, 0.0011, [m1(u0), Z(v)], [m1(0.995), Z(v)], j % 3 === 1 ? 0.009 : 0.0035, kInk); });
        line('street.d', yp, 0.00148, [m1(u0 + 0.02), Z(0.02 + R() * 0.2)], [m1(0.98), Z(0.75 + R() * 0.2)], 0.007, kInk);
        const [i, j] = pk;
        if (shore || vs[j + 1] < rz - 0.12 || vs[j] > rz + 0.12) flat('park', yp, 0.0005, Math.min(m1(us[i] + 0.015), m1(us[i + 1] - 0.015)), Math.max(m1(us[i] + 0.015), m1(us[i + 1] - 0.015)), Z(vs[j] + 0.02), Z(vs[j + 1] - 0.02), lin(0xb8d0a0));
        // the houses: small outlines' worth of gray along the cross streets
        let n = 0;
        for (let q = 0; q < nv - 1; q++) for (let r = 0; r < nh; r++) for (const f of [0.3, 0.7]) {
          if (R() < 0.35 || wet(vs[r] + 0.03, 0.19) || (q === pk[0] && (r === pk[1] || r === pk[1] + 1))) continue;
          const cx = m1(us[q] + (us[q + 1] - us[q]) * f), cz = Z(vs[r]) + 0.02;
          if (cz + 0.02 < d - lw) flat('house.' + n++, yp, 0.0005, cx - 0.009, cx + 0.009, cz - 0.007, cz + 0.008, lin(0xb0aca0));
        }
      }
      // the pins: for sale red, sold blue; each head on its point beside a street
      const np = 6 + Math.floor(R() * 5), pins = [];
      for (let i = 0; i < np; i++) {
        const u = us[Math.floor(R() * nv)] + 0.02, v = vs[Math.floor(R() * nh)] + 0.03, k = lin(R() < 0.7 ? 0xc82a22 : 0x2f5fa8), px = m1(Math.min(0.96, u)), pz = Z(Math.min(0.93, v));
        if (pins.some(([x, z]) => Math.hypot(x - px, z - pz) < 0.07)) continue;
        pins.push([px, pz]);
        if (hi) T.lathe('pin.' + i, 'plastic', [px, yp + 0.0005, pz], [0, -1, 0], [[0, 0.003], [0.008, 0.004], [0.009, 0.015], [0.016, 0.018], [0.023, 0.012]], 10, k);
        else flat('pin.' + i, yp, 0.00148, px - 0.017, px + 0.017, pz - 0.017, pz + 0.017, k);
      }
      return meta;
    }
    // ---- the window's cards
    const plan = s.card === 'plan', cw = plan ? 0.31 : 0.36, ch = plan ? 0.24 : 0.33, px = cw + (plan ? 0.03 : 0.12), pz = ch + (plan ? 0.03 : 0.07);
    const nx = Math.max(1, Math.floor((W + px - cw) / px)), nz = Math.max(1, Math.floor((H + pz - ch) / pz)), yp = yb - 0.0035;
    const xa = -(nx * px - (px - cw)) / 2, za = H - (nz * pz - (pz - ch));
    for (let i = 0; i < nx; i++) {
      const a = xa + i * px, b = a + cw;
      if (hi) for (const [q, x] of [a + 0.03, b - 0.03].entries()) T.box('wire.' + i + '.' + q, 'iron', x - 0.0016, x + 0.0016, yp - 0.0012, yp + 0.002, za + 0.02, H - 0.02, 0, lin(0x909498), { as: { wall: true, sharp: true } });
      for (let j = 0; j < nz; j++) {
        const c = za + j * pz, d = c + ch, id = i + '.' + j;
        if (!hi) {
          // (from afar: the card's two faces and its picture)
          m.as('card.' + id, 'paper', () => { const k = lin(0xf6f5f0); m.quad([a, yp, c], [b, yp, c], [b, yp, d], [a, yp, d], [0, -1, 0], k); m.quad([a, yb, d], [b, yb, d], [b, yb, c], [a, yb, c], [0, 1, 0], k); }, { wall: true, sharp: true, solid: false });
          flat((plan ? 'room.' : 'photo.') + id, yp, 0.0005, a + 0.02, plan ? a + cw * 0.62 : b - 0.02, plan ? c + 0.03 : c + ch * 0.36, d - 0.045, lin(plan ? 0xf0dcc0 : pick([0x9ab0a0, 0xa8b8c0, 0xb0a890], R)));
          continue;
        }
        T.box('card.' + id, 'paper', a, b, yp, yb, c, d, 0, lin(0xf6f5f0), { as: { wall: true, sharp: true } });
        flat('band.' + id, yp, 0.0005, a, b, d - (plan ? 0.02 : 0.03), d, kBrand);
        if (plan) {
          // a floor plan: its outline and two walls; a strip of details beside it
          const f0 = a + 0.02, f1 = a + cw * 0.62, g0 = c + 0.03, g1 = d - 0.04, kR = lin(pick([0xf0dcc0, 0xd8e4c8, 0xf4e8b0], R));
          flat('room.' + id, yp, 0.0005, f0, f1, g0, g1, kR);
          if (hi) {
            const t = 0.004, vx = f0 + (f1 - f0) * (0.35 + R() * 0.3), vz = g0 + (g1 - g0) * (0.35 + R() * 0.3);
            [[f0, f1, g0, g0 + t], [f0, f1, g1 - t, g1], [f0, f0 + t, g0 + t, g1 - t], [f1 - t, f1, g0 + t, g1 - t], [vx, vx + t, g0 + t, g1 - t], [f0 + t, vx, vz, vz + t]].forEach((r, q) => flat('room.wall.' + id + '.' + q, yp, 0.0009, ...r, kInk));
          }
        } else scene('photo.' + id + '.', yp, a + 0.02, b - 0.02, c + ch * 0.36, d - 0.045, HOMES[Math.floor(R() * HOMES.length)], false);
        if (hi) {
          const t0 = plan ? a + cw * 0.67 : a + 0.02, tw = plan ? cw * 0.27 : cw - 0.04, n = plan ? 5 : 3, zt = plan ? d - 0.06 : c + ch * 0.36 - 0.03, st = plan ? 0.03 : 0.028;
          for (let q = 0; q < n; q++) flat('text.' + id + '.' + q, yp, 0.0005, t0, t0 + tw * (q ? 0.55 + R() * 0.4 : 0.45), zt - q * st - (q ? 0.007 : 0.012), zt - q * st, q ? kInk : lin(0xb82a22));
        }
      }
    }
    return meta;
  }

  // ---- ceiling fixtures ---------------------------------------------------------------------------
  const CK = {
    fan: { w: [1.07, 1.42], d: [1.07, 1.42], h: [0.3, 0.6] },
    chandelier: { w: [0.7, 1.1], d: [0.7, 1.1], h: [0.7, 1.1] },
    lantern: { w: [0.3, 0.45], d: [0.3, 0.45], h: [0.6, 1.0] },
    billiard: { w: [1.2, 1.7], d: [0.32, 0.4], h: [0.7, 1.1] },
    pendant: { w: [0.2, 0.45], d: [0.2, 0.45], h: [0.6, 1.2] },
  };
  F.family({
    id: 'ceiling', name: 'Ceiling fixtures', kind: 'ceiling',
    budget: (s) => ({ l0: { fan: 4000, chandelier: 9000, lantern: 3000, billiard: 4000, pendant: 2400 }[s.kind], l1: { fan: 500, chandelier: 1200, lantern: 300, billiard: 400, pendant: 300 }[s.kind] }),
    slots: {
      kind: Object.keys(CK),
      shade: ['dome', 'cone', 'globe', 'cage'],
      finish: ['black', 'brass', 'white', 'green', 'red'],
    },
    // (round fixtures: their depth is their width)
    dims: { w: (s) => CK[s.kind].w, d: (s) => (s.kind !== 'billiard' && s.w !== undefined ? [s.w, s.w] : CK[s.kind].d), h: (s) => CK[s.kind].h },
    rules(s) {
      const out = [];
      if (s.kind === 'billiard' && s.finish !== undefined && !['green', 'brass', 'black', 'red'].includes(s.finish)) out.push('a billiard lamp is green, brass, black or red');
      return out;
    },
    styles: {
      tavern: { kind: ['billiard', 'pendant', 'fan'], shade: ['dome', 'cone'], finish: ['green', 'brass', 'black'] },
      lodge: { kind: ['chandelier', 'fan', 'pendant'], shade: ['cage', 'dome'], finish: ['black', 'brass'] },
      tropical: { kind: ['fan', 'pendant'], shade: ['dome', 'globe'], finish: ['white', 'brass'] },
      cafe: { kind: ['pendant'], shade: ['dome', 'cone', 'globe', 'cage'] },
      izakaya: { kind: ['lantern', 'pendant'], shade: ['cone', 'dome'], finish: ['red', 'white', 'black'] },
      diner: { kind: ['pendant', 'fan'], shade: ['globe', 'dome'], finish: ['white', 'red'] },
    },
    palette(s, r) { return { finish: { black: 0x1e1e20, brass: 0xb8923a, white: 0xf0eee8, green: 0x1e5a3a, red: 0xb82a22 }[s.finish] || 0x1e1e20, seed: Math.floor(r() * 1e9) }; },
    details(s) {
      switch (s.kind) {
        case 'fan': return ['canopy', 'rod', 'motor', 'blade', 'iron', 'light'];
        case 'chandelier': return ['canopy', 'rod', 'hub', 'antler', 'candle', 'bulb'];
        case 'lantern': return ['canopy', 'cord', 'lantern', 'cap'];
        case 'billiard': return ['canopy', 'cord', 'bar', 'shade', 'bulb'];
        default: return ['canopy', 'cord', 'socket', 'shade', 'bulb'];
      }
    },
    build: (s, lod, m) => buildCeiling(s, lod, m),
  });

  function buildCeiling(s, lod, m) {
    const hi = lod === 0, N = (a, b) => (hi ? a : b);
    const T = F.kitTools(m, hi), R = F.rng(s.colors.seed | 0);
    const W = s.w, D = s.d, H = s.h;
    let KEEP = null;
    const ok = (name) => hi || !KEEP || KEEP.test(name);
    const box = (name, ...a) => ok(name) && T.box(name, ...a);
    const lathe = (name, ...a) => ok(name) && T.lathe(name, ...a);
    const rod = (name, ...a) => ok(name) && T.rod(name, ...a);
    const kF = lin(s.colors.finish), kBulb = lin(0xfff4d8), kDark = lin(0x1e1e20), kGlass = lin(0xe8eef0);
    // the canopy against the ceiling (the mounting part) at (x, y)
    const canopy = (name, x, y, r = 0.065) => lathe(name, 'powder', [x, y, H - 0.03], [0, 0, 1], [[0, r * 0.5], [0.02, r * 0.95], [0.03, r]], N(16, 8), kF, { as: { wall: true } });
    switch (s.kind) {
      case 'fan': {
        // canopy, downrod, motor housing, five blades on their irons, a light bowl underneath
        KEEP = /^(canopy|rod|motor|blade\.[0-9]|light)$/;
        const span = W / 2, mz = 0.1, mh = 0.13, n = 5, kB = lin(pick([0x6a4a2a, 0x2a1a10, 0xf0eee8, 0xa87848], R));
        canopy('canopy', 0, 0);
        rod('rod', 'powder', [0, 0, mz + mh - 0.01], [0, 0, H - 0.03 + 0.005], 0.012, kF, { n: N(10, 6) });
        lathe('motor', 'powder', [0, 0, mz], [0, 0, 1], [[0, 0.07], [0.02, 0.1], [0.1, 0.1], [mh, 0.05]], N(20, 8), kF);
        lathe('light', 'glass', [0, 0, 0], [0, 0, 1], [[0, 0.02], [0.04, 0.075], [0.1, 0.085]], N(16, 8), kGlass);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + 0.3, u = [Math.cos(a), Math.sin(a), 0], v = [-Math.sin(a), Math.cos(a), 0];
          const bz = mz + 0.035, r0 = 0.16;
          // the iron: from the motor's side out under the blade
          if (hi) m.as('iron.' + i, 'powder', () => F.slab(m, { o: [0, 0, bz - 0.006], u, v, w: [0, 0, 1] }, [[0.09, -0.015], [r0 + 0.1, -0.02], [r0 + 0.1, 0.02], [0.09, 0.015]], 0, 0.006, 0, kF, { nE: 1, nT: 1 }), { joint: true, sharp: true });
          // the blade: a long board, rounded at its tip
          const tip = [];
          for (let k = 1; k < 6; k++) { const t = -Math.PI / 2 + (Math.PI * k) / 6; tip.push([span - 0.06 + 0.06 * Math.cos(t), 0.06 * Math.sin(t)]); }
          const outline = [[r0, -0.06], [span - 0.06, -0.06], ...tip, [span - 0.06, 0.06], [r0, 0.06]];
          m.as('blade.' + i, 'oak', () => F.slab(m, { o: [0, 0, bz], u, v, w: [0, 0, 1] }, hi ? F.densify(outline, 0.25) : [[0.09, -0.06], [span - 0.06, -0.06], [span, 0], [span - 0.06, 0.06], [0.09, 0.06]], 0, 0.008, 0, kB, { nE: 1, nT: 1, inset: hi ? 0.02 : undefined }), { joint: true, sharp: true });
        }
        break;
      }
      case 'chandelier': {
        // antlers: six beams from a hub, curving out and up, a candle light on each tip
        KEEP = /^(canopy|rod|hub|antler\.[0-9])$/;
        const n = 6, Rr = W / 2 - 0.05, hz = 0.12, kA = lin(0xd8c8a8);
        canopy('canopy', 0, 0);
        rod('rod', 'iron', [0, 0, hz + 0.18], [0, 0, H - 0.025], 0.014, kDark, { n: N(10, 6) });
        lathe('hub', 'iron', [0, 0, hz - 0.06], [0, 0, 1], [[0, 0.03], [0.06, 0.07], [0.2, 0.05], [0.24, 0.03]], N(16, 8), kDark);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
          const pts = Array.from({ length: 8 }, (_, j) => { const t = j / 7; const r = 0.07 + (Rr - 0.07) * t, z = hz + 0.04 - 0.1 * Math.sin(t * Math.PI) + 0.22 * t * t; return [c * r, sn * r, z]; });
          m.as('antler.' + i, 'gloss', () => K.sweepPath(m, hi ? pts : [pts[0], pts[2], pts[4], pts[7]], K.circle(0.02, N(8, 4)), kA, [0, 0, 1], { scale: (j, nn) => 1 - 0.5 * (j / (nn - 1)) }), { joint: true });
          if (hi) {
            for (const [j, k2] of [[3, 0], [5, 1]]) { const p = pts[j]; rod('antler.tine.' + i + '.' + k2, 'gloss', p, [p[0] * 1.05, p[1] * 1.05, p[2] + 0.12], 0.007, kA, { n: 6 }); }
            const p = pts[7];
            lathe('candle.' + i, 'powder', [p[0], p[1], p[2] - 0.004], [0, 0, 1], [[0, 0.02], [0.02, 0.025], [0.025, 0.014], [0.1, 0.014]], 10, lin(0xf0eadc));
            lathe('bulb.' + i, 'glass', [p[0], p[1], p[2] + 0.096], [0, 0, 1], [[0, 0.008], [0.02, 0.014], [0.04, 0.004]], 8, kBulb);
          }
        }
        break;
      }
      case 'lantern': {
        // a paper lantern: ribbed body, black caps top and bottom, a cord to the canopy
        KEEP = /^(canopy|cord|lantern|cap\.[01])$/;
        const r = W / 2, Lh = Math.min(H - 0.15, r * 2.4), paper = pick([0xd82a22, 0xf4ece0, 0xe8c070], R), kP = lin(s.colors.paper != null ? s.colors.paper : paper);
        canopy('canopy', 0, 0, 0.05);
        lathe('cap.0', 'gloss', [0, 0, 0], [0, 0, 1], [[0, r * 0.45], [0.03, r * 0.45]], N(16, 8), kDark);
        const prof = [];
        const ribs = hi ? 18 : 6;
        for (let i = 0; i <= ribs; i++) { const t = i / ribs, rr = r * (0.48 + 0.52 * Math.sin(t * Math.PI)) * (hi && i % 2 && i < ribs ? 0.985 : 1); prof.push([Lh * t, rr]); }
        prof[0][1] = r * 0.45; prof[ribs][1] = r * 0.45;
        lathe('lantern', 'paper', [0, 0, 0.03], [0, 0, 1], prof, N(20, 8), kP);
        if (hi) { // (two brushed characters down its front, the same behind: great, mountain, river)
          const CH = { great: [[-0.95, 0.35, 0.95, 0.35], [0, 0.95, -0.05, 0.3], [-0.05, 0.3, -0.85, -0.9], [0.02, 0.32, 0.9, -0.9]], mountain: [[0, 0.95, 0, -0.75], [-0.8, 0.25, -0.8, -0.75], [0.8, 0.25, 0.8, -0.75], [-0.88, -0.75, 0.88, -0.75]], river: [[-0.7, 0.85, -0.9, -0.9], [0, 0.7, 0, -0.6], [0.78, 0.9, 0.78, -0.95]] };
          const kI = lin((s.colors.paper != null ? s.colors.paper : paper) === 0xd82a22 ? 0xfaf4e4 : 0x1c1a1a), rAt = (z) => { const f = Math.min(ribs, Math.max(0, (z / Lh) * ribs)), a = Math.floor(f), b = Math.min(ribs, a + 1); return prof[a][1] + (prof[b][1] - prof[a][1]) * (f - a); }, e = Lh * 0.15;
          pick([['great', 'river'], ['mountain', 'river'], ['great', 'mountain']], R).forEach((c, j) => { for (const back of [0, Math.PI]) for (const [xa, za, xb, zb] of CH[c]) { const l = Math.hypot(xb - xa, zb - za), nx = (-(zb - za) / l) * 0.13, nz = ((xb - xa) / l) * 0.13; F.sheet(m, hi, 'lantern.ink', 'paper', (u, v) => { const w = 1 - 2 * v, x = (xa + (xb - xa) * u + nx * w) * e * 1.15, z = Lh * (j ? 0.32 : 0.68) + (za + (zb - za) * u + nz * w) * e, rr = rAt(z) + 0.003, an = -Math.PI / 2 + back + x / r; return [rr * Math.cos(an), rr * Math.sin(an), z + 0.03]; }, kI, { nu: 6, nv: 1, t: 0.0038 }); } });
        }
        lathe('cap.1', 'gloss', [0, 0, 0.03 + Lh], [0, 0, 1], [[0, r * 0.45], [0.025, r * 0.45], [0.035, r * 0.2]], N(16, 8), kDark);
        rod('cord', 'rubber', [0, 0, 0.03 + Lh + 0.03], [0, 0, H - 0.025], 0.004, kDark, { n: N(6, 4) });
        break;
      }
      case 'billiard': {
        // a bar on two cords, three shades hung under it
        KEEP = /^(canopy\.[01]|cord\.[01]|bar|shade\.[0-9]|shade\.stem\.[0-9])$/;
        const L = W / 2 - 0.02, sr = Math.min(D / 2, 0.18), sh = 0.16, bz = sh + 0.08;
        for (const [x, j] of [[-L + 0.15, 0], [L - 0.15, 1]]) {
          canopy('canopy.' + j, x, 0, 0.05);
          rod('cord.' + j, 'iron', [x, 0, bz + 0.04], [x, 0, H - 0.025], 0.004, kDark, { n: N(6, 4) });
        }
        box('bar', 'powder', -L, L, -0.03, 0.03, bz, bz + 0.05, N(0.008, 0), s.finish === 'green' ? lin(0xb8923a) : kF);
        for (let i = 0; i < 3; i++) {
          const x = (i - 1) * (L - sr - 0.02) / 1;
          rod('shade.stem.' + i, 'chrome', [x, 0, sh - 0.01], [x, 0, bz + 0.01], 0.008, lin(0xb8923a), { n: 6 });
          lathe('shade.' + i, 'powder', [x, 0, 0], [0, 0, 1], [[0, sr], [0.01, sr], [0.06, sr * 0.78], [sh - 0.02, sr * 0.3], [sh, sr * 0.12]], N(20, 8), kF);
          if (hi) lathe('bulb.' + i, 'glass', [x, 0, -0.012], [0, 0, 1], [[0, 0.02], [0.012, 0.03]], 10, kBulb);
        }
        break;
      }
      default: {
        // a single pendant: cord, socket, shade by kind, the bulb under or inside
        KEEP = /^(canopy|cord|socket|shade|shade\.cap)$/;
        const sh = s.shade, cz = H - 0.025, r = sh === 'globe' ? Math.min(W / 2, (H - 0.16) / 2.2) : W / 2;
        canopy('canopy', 0, 0, 0.05);
        let sTop;
        if (sh === 'globe') {
          // a glass ball with the bulb inside, hung from its socket
          lathe('shade', 'glass', [0, 0, 0], [0, 0, 1], Array.from({ length: N(11, 5) }, (_, i) => { const t = i / (N(11, 5) - 1); const ang = -Math.PI / 2 + t * Math.PI; return [r + r * Math.sin(ang) * 0.98, Math.max(0.03, r * Math.cos(ang))]; }), N(20, 8), kGlass, { as: { solid: false } });
          sTop = 2 * r * 0.99;
          if (hi) lathe('bulb', 'glass', [0, 0, sTop - 0.12], [0, 0, 1], [[0, 0.01], [0.03, 0.028], [0.07, 0.016]], 10, kBulb);
          if (hi) rod('bulb.stem', 'chrome', [0, 0, sTop - 0.052], [0, 0, sTop + 0.01], 0.01, lin(0xb8923a), { n: 6 });
        } else if (sh === 'cage') {
          // an industrial cage: rings and bars round a bare bulb
          const ch = Math.min(0.28, H * 0.35), cr = Math.min(r, 0.11);
          if (hi) {
            lathe('bulb', 'glass', [0, 0, 0.02], [0, 0, 1], [[0, 0.01], [0.05, 0.045], [0.13, 0.05], [ch - 0.05, 0.02]], 12, kBulb);
            for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; rod('shade.bar.' + i, 'iron', [Math.cos(a) * cr, Math.sin(a) * cr, 0.012], [Math.cos(a) * cr * 0.6, Math.sin(a) * cr * 0.6, ch - 0.03], 0.003, kF, { n: 4 }); }
            m.as('shade', 'iron', () => K.sweepPath(m, Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * cr, Math.sin(a) * cr, 0.012]; }), K.circle(0.004, 4), kF, [0, 0, 1], { closed: true }), { joint: true });
            m.as('shade.ring', 'iron', () => K.sweepPath(m, Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * cr * 0.6, Math.sin(a) * cr * 0.6, ch - 0.03]; }), K.circle(0.004, 4), kF, [0, 0, 1], { closed: true }), { joint: true });
          } else lathe('shade', 'iron', [0, 0, 0.008], [0, 0, 1], [[0, cr], [ch - 0.03, cr * 0.6]], 6, kF);
          lathe('shade.cap', 'iron', [0, 0, ch - 0.035], [0, 0, 1], [[0, cr * 0.64], [0.035, cr * 0.4]], N(12, 6), kF);
          sTop = ch;
        } else {
          // a dome or a cone, its bulb just under the rim
          const sh2 = sh === 'cone' ? Math.min(0.3, r * 1.4) : r * 0.75;
          const prof = sh === 'cone' ? [[0, r], [0.008, r], [sh2 - 0.02, 0.04], [sh2, 0.03]] : Array.from({ length: N(9, 4) }, (_, i) => { const t = i / (N(9, 4) - 1); return [sh2 * Math.sin(t * Math.PI / 2) , Math.max(0.03, r * Math.cos(t * Math.PI / 2))]; });
          lathe('shade', 'powder', [0, 0, 0], [0, 0, 1], prof, N(24, 8), kF);
          if (hi) lathe('bulb', 'glass', [0, 0, -0.01], [0, 0, 1], [[0, 0.015], [0.012, 0.028]], 10, kBulb);
          sTop = sh2;
        }
        lathe('socket', 'chrome', [0, 0, sTop - 0.005], [0, 0, 1], [[0, 0.02], [0.05, 0.018]], N(10, 6), lin(0xb8923a));
        rod('cord', 'rubber', [0, 0, sTop + 0.045], [0, 0, cz + 0.005], 0.004, kDark, { n: N(6, 4) });
      }
    }
    return { wall: true, mount: 'ceiling', probes: [{ name: 'drop', size: 'h', value: H, range: CK[s.kind].h }], clearance: { front: 0, back: 0, side: 0 } };
  }
})();
