// The harbour's field guide: 20 named species in 4 depth zones, 5 baits,
// 5 upgrade tracks, weather, buyers and the odd piece of harbour junk.
// Every species has a tide-peak hour: the market pays best for it when the
// tide clock is near that hour, which is the whole game in one column.
(function () {
  // name, zone, rarity 1-5, kg range, coins/kg, strength, speed, shyness,
  // body colour, belly colour, pattern, tide-peak hour
  const raw = [
    ['Copper Minnow',   0, 1, 0.1, 0.5,  14, 1, 3, 1, '#c97b3f', '#f2d5a7', 'plain',   8],
    ['Sand Perch',      0, 1, 0.3, 1.1,  18, 2, 2, 1, '#d9b36c', '#f7ead0', 'bars',   10],
    ['Ribbon Smelt',    0, 2, 0.2, 0.7,  30, 1, 4, 2, '#9fc6b8', '#eef6ee', 'stripe',  7],
    ['Harbour Mullet',  0, 1, 0.6, 2.0,  16, 3, 2, 1, '#7d8b74', '#e8ecd9', 'plain',  12],
    ['Sunscale Dace',   0, 2, 0.3, 0.9,  42, 2, 3, 3, '#e0a83c', '#fbe9b8', 'spots',  9],
    ['Kelp Goby',       1, 1, 0.4, 1.4,  22, 2, 1, 2, '#5d7d4a', '#d8e4bd', 'spots',  11],
    ['Verdant Wrasse',  1, 2, 0.5, 1.8,  38, 3, 3, 2, '#3f8f6e', '#cfe8c9', 'stripe', 13],
    ['Brine Trout',     1, 2, 0.8, 2.6,  45, 3, 4, 3, '#6b7f8e', '#e6d9c8', 'spots',   8],
    ['Amber Jacklet',   1, 3, 1.2, 3.6,  58, 4, 4, 2, '#c98a2e', '#f6e3b4', 'stripe', 15],
    ['Lantern Anchovy', 1, 3, 0.2, 0.6,  95, 1, 3, 4, '#8a6fa8', '#f2e3b8', 'glow',   17],
    ['Coral Grouper',   2, 2, 1.5, 4.5,  52, 4, 1, 2, '#b85c48', '#f0cdb4', 'spots',  12],
    ['Scarlet Snapper', 2, 3, 1.0, 3.4,  72, 4, 3, 2, '#c23b2e', '#f6cfae', 'plain',  14],
    ['Porcelain Eel',   2, 3, 0.7, 2.2,  88, 3, 2, 4, '#e8e2d4', '#ffffff', 'stripe', 16],
    ['Cobalt Tuskfish', 2, 4, 1.4, 4.2, 118, 5, 3, 3, '#2e5f8a', '#bcd8ea', 'bars',   13],
    ['Honeycomb Bass',  2, 3, 1.8, 5.0,  80, 5, 2, 2, '#a8792a', '#f0dcb0', 'spots',  10],
    ['Gloam Lantern',   3, 4, 0.6, 1.8, 190, 2, 2, 4, '#3c4a63', '#f6d98a', 'glow',   17],
    ['Ironjaw Cod',     3, 3, 2.5, 7.0,  96, 6, 2, 2, '#5a6672', '#d9dee2', 'bars',    9],
    ['Pearl Sturgeon',  3, 4, 3.0, 9.0, 165, 6, 2, 3, '#9aa5a8', '#f4efe2', 'spots',  11],
    ['Widow Ray',       3, 4, 2.0, 6.0, 150, 5, 3, 3, '#4a4238', '#cbbfa8', 'plain',  15],
    ['King Tide Marlin',3, 5, 6.0, 14.0, 260, 8, 5, 4, '#274b6d', '#d7e6ee', 'stripe', 14],
  ];
  TL.SPECIES = raw.map((r, i) => ({
    id: i, name: r[0], zone: r[1], rarity: r[2], minKg: r[3], maxKg: r[4],
    ppk: r[5], strength: r[6], speed: r[7], shy: r[8],
    color: r[9], belly: r[10], pattern: r[11], peak: r[12],
  }));
  TL.speciesById = (id) => TL.SPECIES[id];

  TL.ZONES = [
    { name: 'Shallows', from: 0, to: 8, tint: 'rgba(126,196,178,0.10)' },
    { name: 'Kelp Beds', from: 8, to: 18, tint: 'rgba(62,140,110,0.13)' },
    { name: 'The Reef', from: 18, to: 30, tint: 'rgba(38,96,110,0.16)' },
    { name: 'The Deep', from: 30, to: 45, tint: 'rgba(16,44,74,0.30)' },
  ];
  TL.zoneAtDepth = function (depth) {
    for (const z of TL.ZONES) if (depth >= z.from && depth < z.to) return z;
    return TL.ZONES[TL.ZONES.length - 1];
  };

  // Baits: zone affinity multiplies bite interest in that zone; rarityBoost
  // tilts the species roll toward rarer fish.
  TL.BAITS = [
    { id: 'worm', name: 'Earthworm', price: 2, affinity: [1.5, 1.1, 0.7, 0.4], rarityBoost: 0, blurb: 'Shallows staple' },
    { id: 'shrimp', name: 'Pink Shrimp', price: 5, affinity: [1.1, 1.5, 1.0, 0.6], rarityBoost: 0.4, blurb: 'Kelp favourite' },
    { id: 'crab', name: 'Crab Chunk', price: 9, affinity: [0.7, 1.0, 1.6, 1.0], rarityBoost: 0.8, blurb: 'Reef bruisers' },
    { id: 'glow', name: 'Glow Grub', price: 14, affinity: [0.4, 0.8, 1.2, 1.8], rarityBoost: 1.4, blurb: 'Deep lights' },
    { id: 'lure', name: 'Silver Lure', price: 22, affinity: [0.9, 1.1, 1.2, 1.2], rarityBoost: 2.0, blurb: 'Not eaten, reused', reusable: true },
  ];

  TL.UPGRADES = [
    { id: 'rod', name: 'Rod', blurb: 'cast farther, sink deeper', costs: [120, 260, 520] },
    { id: 'reel', name: 'Reel', blurb: 'winch fish in faster', costs: [110, 240, 480] },
    { id: 'line', name: 'Line', blurb: 'tension climbs slower', costs: [100, 220, 460] },
    { id: 'basket', name: 'Basket', blurb: 'hold more fish', costs: [90, 200, 420] },
    { id: 'lantern', name: 'Lantern', blurb: 'wider hook window, dusk bites', costs: [130, 280, 540] },
  ];

  TL.WEATHERS = [
    { id: 'sun', name: 'Bright sun', bite: 1.0, price: 1.0, sky: ['#f7d9a8', '#f3b98a'] },
    { id: 'breeze', name: 'Sea breeze', bite: 1.15, price: 1.02, sky: ['#f2d7ae', '#e8b48c'] },
    { id: 'rain', name: 'Warm rain', bite: 1.35, price: 0.97, sky: ['#c9c2ae', '#a8a58e'] },
    { id: 'fog', name: 'Harbour fog', bite: 0.85, price: 1.08, sky: ['#ddd6c2', '#c4bda6'] },
    { id: 'chop', name: 'White chop', bite: 0.8, price: 1.12, sky: ['#e8cf9e', '#d99a72'] },
  ];

  TL.BUYERS = [
    'Marta the chandler', 'Old Fenwick', 'the Gull & Tackle', 'Sister Anselm',
    'the ferry crew', 'Bram the smoker', 'the lighthouse keeper', 'Widow Tern',
    'the night-market twins', 'Captain Ilo',
  ];

  TL.JUNK = [
    { name: 'Waterlogged boot', value: 3 },
    { name: 'Tangle of kelp', value: 1 },
    { name: 'Cracked teapot', value: 8 },
    { name: 'Brass harbour key', value: 45 },
  ];

  TL.TIPS = [
    'Prices peak near each species\u2019 tide hour — the board shows the movers.',
    'Fish lose freshness in the basket. A full basket at dusk is a bargain bin.',
    'Deep fish pay best, but the line complains. Ease off while they run.',
    'Rain wakes the shallows. Fog makes buyers generous and fish shy.',
    'Release a fish now and then: goodwill lifts every price a little.',
    'Orders pay a bonus on top of the tide price. Check the board before selling.',
    'The Silver Lure is never eaten. Expensive, then free forever.',
  ];

  TL.DEBT = 2500;      // harbour debt due by the end of day 7
  TL.DAYS = 7;
  TL.DAY_START = 6;    // 06:00
  TL.DAY_END = 18;     // 18:00, market closes
})();
