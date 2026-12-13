// Staged screenshot states (?shot=1..4): real game state, rendered by the
// real renderer — a fight on the line, a deep wait at dusk, the shop, and
// the day-end ledger. Used only for the entry screenshots.
(function () {
  function fish(G, name, kg, fresh) {
    const sp = TL.SPECIES.find((s) => s.name === name);
    return { spId: sp.id, kg, fresh: fresh == null ? 0.95 : fresh, caughtHour: G.hour };
  }
  function logAt(G, hour, text, kind) {
    const keep = G.hour;
    G.hour = hour;
    TL.addLog(G, text, kind);
    G.hour = keep;
  }
  function base(G, day, hour, weatherId) {
    G.day = day;
    G.hour = hour;
    G.weather = TL.WEATHERS.find((w) => w.id === weatherId);
    G.forecast = TL.WEATHERS[2];
    G.frozen = true;
    G.time = 14.6;
    G.overlay = null;
    G.log = [];
    TL.spawnAmbient(G);
  }

  TL.setupShot = function (G, n) {
    if (n === 1) {
      // Cover: a Scarlet Snapper on the line at its tide peak, basket and
      // log full, market board showing the day's movers.
      base(G, 3, 14.35, 'breeze');
      G.money = 864; G.rep = 6; G.totalEarned = 1310;
      G.hotId = TL.SPECIES.find((s) => s.name === 'Scarlet Snapper').id;
      G.coldId = TL.SPECIES.find((s) => s.name === 'Harbour Mullet').id;
      G.up = { rod: 1, reel: 1, line: 1, basket: 1, lantern: 0 };
      G.baitIdx = 2;
      G.baitStock = { worm: 7, shrimp: 6, crab: 4, glow: 2, lure: 0 };
      G.basket = [
        fish(G, 'Amber Jacklet', 2.8, 0.92), fish(G, 'Coral Grouper', 3.4, 0.88),
        fish(G, 'Verdant Wrasse', 1.6, 0.97), fish(G, 'Brine Trout', 2.1, 0.9),
        fish(G, 'Sunscale Dace', 0.8, 0.99),
      ];
      G.caughtToday = 7; G.soldToday = 4; G.earnedToday = 386; G.releasedToday = 1;
      TL.makeOrders(G);
      G.orders[0].got = Math.min(1, G.orders[0].need);
      logAt(G, 7.2, 'Day 3 — sea breeze. Buyers crave Scarlet Snapper; Harbour Mullet is glutted.', 'day');
      logAt(G, 9.4, 'Caught Brine Trout 2.1 kg — worth 118c now.', 'catch');
      logAt(G, 11.1, 'Sold 4 fish for 386c (orders +74c) at 11:06', 'sell');
      logAt(G, 12.8, 'Caught Coral Grouper 3.4 kg — worth 203c now.', 'catch');
      logAt(G, 13.9, 'Released Copper Minnow — goodwill rises.', 'info');
      const sp = TL.SPECIES.find((s) => s.name === 'Scarlet Snapper');
      G.phase = 'reeling';
      G.cast = {
        power: 72, charging: false, aimOffset: 0, targetX: 648,
        depth: 23, targetDepth: 23,
        baitPos: { x: 548, y: TL.depthToY(13.5) },
        interested: null, nibbles: 2, nibbleDip: 0, interestTimer: 0, biteWindow: 0,
        fish: { spId: sp.id, kg: 3.1, fresh: 1, caughtHour: G.hour },
        fishSize: 1.95,
        reel: { dist: 12.2, startDist: 17, stamina: 38, maxStamina: 82, tension: 63, running: false, runTimer: 2, danger: 0, slack: 0, strength: 4 },
      };
      TL.banner(G, 'Scarlet Snapper — tide peak, craved today!');
    } else if (n === 2) {
      // Deep wait at dusk: glow grub at 34m, a Gloam Lantern closing in.
      base(G, 2, 16.7, 'sun');
      G.money = 412; G.rep = 3; G.totalEarned = 590;
      G.hotId = TL.SPECIES.find((s) => s.name === 'Gloam Lantern').id;
      G.coldId = TL.SPECIES.find((s) => s.name === 'Sand Perch').id;
      G.up = { rod: 2, reel: 0, line: 1, basket: 0, lantern: 1 };
      G.baitIdx = 3;
      G.baitStock = { worm: 9, shrimp: 3, crab: 2, glow: 5, lure: 0 };
      G.basket = [fish(G, 'Cobalt Tuskfish', 2.6, 0.9), fish(G, 'Porcelain Eel', 1.4, 0.94), fish(G, 'Kelp Goby', 1.1, 0.98)];
      G.caughtToday = 5; G.soldToday = 3; G.earnedToday = 244;
      TL.makeOrders(G);
      logAt(G, 6.1, 'Day 2 — bright sun. Buyers crave Gloam Lantern; Sand Perch is glutted.', 'day');
      logAt(G, 10.3, 'Caught Cobalt Tuskfish 2.6 kg — worth 341c now.', 'catch');
      logAt(G, 13.2, 'Sold 3 fish for 244c at 13:12', 'sell');
      logAt(G, 15.8, 'Ironjaw Cod snapped the line at 15:48.', 'escape');
      const sp = TL.SPECIES.find((s) => s.name === 'Gloam Lantern');
      G.phase = 'waiting';
      G.cast = {
        power: 88, charging: false, aimOffset: 0, targetX: 700,
        depth: 34, targetDepth: 34,
        baitPos: { x: 700, y: TL.depthToY(34) },
        interested: { spId: sp.id, junk: false, x: 598, y: TL.depthToY(32.6), dir: 1, size: 1.4, state: 'approach', timer: 1, nibblesLeft: 2 },
        nibbles: 1, nibbleDip: 5, interestTimer: 0, biteWindow: 0,
        fish: null, fishSize: 1, reel: null,
      };
      TL.banner(G, 'Something glows in the deep…');
    } else if (n === 3) {
      // The shop: bait, gear tracks, debt progress, basket to sell.
      base(G, 4, 12.2, 'rain');
      G.money = 1180; G.rep = 8; G.totalEarned = 1960;
      G.hotId = TL.SPECIES.find((s) => s.name === 'Honeycomb Bass').id;
      G.coldId = TL.SPECIES.find((s) => s.name === 'Copper Minnow').id;
      G.up = { rod: 2, reel: 1, line: 2, basket: 1, lantern: 1 };
      G.baitIdx = 1;
      G.baitStock = { worm: 14, shrimp: 8, crab: 5, glow: 3, lure: 0 };
      G.basket = [fish(G, 'Honeycomb Bass', 3.9, 0.93), fish(G, 'Scarlet Snapper', 2.4, 0.9), fish(G, 'Amber Jacklet', 2.2, 0.96), fish(G, 'Lantern Anchovy', 0.5, 0.99)];
      G.caughtToday = 8; G.soldToday = 5; G.earnedToday = 512;
      TL.makeOrders(G);
      logAt(G, 6.2, 'Day 4 — warm rain. Buyers crave Honeycomb Bass; Copper Minnow is glutted.', 'day');
      logAt(G, 11.4, 'Caught Honeycomb Bass 3.9 kg — worth 402c now.', 'catch');
      G.phase = 'aim';
      G.cast = { power: 0, charging: false, aimOffset: 0, targetX: 300, depth: 4, targetDepth: 6, baitPos: null, interested: null, nibbles: 0, nibbleDip: 0, interestTimer: 0, biteWindow: 0, fish: null, fishSize: 1, reel: null };
      G.overlay = 'shop';
      TL.showOverlay(TL.shopHTML(G));
    } else {
      // Day-end ledger after a strong day 5.
      base(G, 5, 18, 'breeze');
      G.money = 1742; G.rep = 11; G.totalEarned = 2385;
      G.hotId = TL.SPECIES.find((s) => s.name === 'Pearl Sturgeon').id;
      G.coldId = TL.SPECIES.find((s) => s.name === 'Kelp Goby').id;
      G.up = { rod: 2, reel: 2, line: 2, basket: 2, lantern: 1 };
      G.baitIdx = 4;
      G.baitStock = { worm: 6, shrimp: 4, crab: 3, glow: 2, lure: 1 };
      G.basket = [fish(G, 'Pearl Sturgeon', 6.8, 0.86), fish(G, 'Ironjaw Cod', 4.6, 0.9), fish(G, 'Scarlet Snapper', 2.9, 0.94)];
      G.caughtToday = 11; G.soldToday = 8; G.earnedToday = 733; G.releasedToday = 2; G.escapedToday = 1;
      G.bestToday = { name: 'Pearl Sturgeon 6.8 kg', value: 1180 };
      TL.makeOrders(G);
      G.orders.forEach((o) => { o.got = o.need; o.done = true; });
      logAt(G, 6.1, 'Day 5 — sea breeze. Buyers crave Pearl Sturgeon; Kelp Goby is glutted.', 'day');
      logAt(G, 14.6, 'Caught Pearl Sturgeon 6.8 kg — worth 1,180c now.', 'catch');
      logAt(G, 16.9, 'Sold 8 fish for 733c (orders +141c) at 16:54', 'sell');
      G.phase = 'dayend';
      G.cast = null;
      G.daySummary = { caught: 11, sold: 8, earned: 733, released: 2, escaped: 1, best: 'Pearl Sturgeon 6.8 kg (1,180c)' };
      G.overlay = 'dayend';
      TL.showOverlay(TL.dayEndHTML(G));
    }
  };
})();
