// Game state: one week to clear the harbour debt. A day runs 06:00–18:00;
// the clock, tide, weather and market all move while you fish.
(function () {
  TL.basketCap = (G) => 6 + G.up.basket * 4;
  TL.maxDepth = (G) => 20 + G.up.rod * 9;          // metres of line
  TL.maxCastX = (G) => 640 + G.up.rod * 70;        // canvas x of a full cast

  TL.newGame = function (seed) {
    const G = {
      seed: seed || 'harbour-1',
      rng: TL.makeRng(seed || 'harbour-1'),
      day: 1, hour: TL.DAY_START, money: 60, rep: 0,
      totalEarned: 0, debtPaid: false, over: false, won: false, endless: false,
      basket: [], log: [], orders: [],
      baitIdx: 0, baitStock: { worm: 12, shrimp: 4, crab: 0, glow: 0, lure: 0 },
      up: { rod: 0, reel: 0, line: 0, basket: 0, lantern: 0 },
      phase: 'title', paused: false, muted: false, speed: 1,
      cast: null, caughtCard: null, daySummary: null, overlay: 'title',
      ambient: [], particles: [], floaters: [], shake: 0, banner: '', bannerT: 0,
      weather: TL.WEATHERS[0], forecast: TL.WEATHERS[1], hotId: 0, coldId: 1,
      caughtToday: 0, soldToday: 0, earnedToday: 0, releasedToday: 0,
      escapedToday: 0, bestToday: null, speciesSeen: {}, time: 0, frozen: false,
    };
    TL.newDay(G, true);
    return G;
  };

  TL.newDay = function (G, first) {
    const rng = G.rng;
    G.hour = TL.DAY_START;
    G.weather = first ? TL.WEATHERS[0] : G.forecast;
    G.forecast = rng.pick(TL.WEATHERS);
    const shuffled = rng.shuffle(TL.SPECIES);
    G.hotId = shuffled[0].id;
    G.coldId = shuffled[1].id;
    TL.makeOrders(G);
    G.caughtToday = 0; G.soldToday = 0; G.earnedToday = 0;
    G.releasedToday = 0; G.escapedToday = 0; G.bestToday = null;
    G.cast = null; G.caughtCard = null; G.daySummary = null;
    G.phase = 'aim';
    TL.spawnAmbient(G);
    TL.addLog(G, 'Day ' + G.day + ' — ' + G.weather.name.toLowerCase() +
      '. Buyers crave ' + TL.speciesById(G.hotId).name + '; ' +
      TL.speciesById(G.coldId).name + ' is glutted.', 'day');
  };

  TL.addLog = function (G, text, kind) {
    G.log.unshift({ text, kind: kind || 'info', hour: G.hour });
    if (G.log.length > 40) G.log.length = 40;
  };

  // Ambient fish that live in the water whether or not you are fishing.
  TL.spawnAmbient = function (G) {
    G.ambient = [];
    for (let i = 0; i < 26; i++) {
      const sp = G.rng.weighted(TL.SPECIES, (s) => 6 - s.rarity);
      const zone = TL.ZONES[sp.zone];
      G.ambient.push({
        spId: sp.id,
        x: G.rng.range(210, 880),
        depth: G.rng.range(zone.from + 1, zone.to - 0.5),
        dir: G.rng.chance(0.5) ? 1 : -1,
        speed: G.rng.range(6, 16) * (0.6 + sp.speed * 0.16),
        phase: G.rng.range(0, Math.PI * 2),
        size: 0.55 + Math.min(1.5, sp.maxKg * 0.16),
      });
    }
  };

  // Which species notices the bait: zone match, bait affinity, rarity,
  // weather, and the dawn/dusk feeding bump all weigh the roll.
  TL.pickSpecies = function (G, depth) {
    const bait = TL.BAITS[G.baitIdx];
    const zone = TL.zoneAtDepth(depth);
    const feeding = (G.hour < 8 || G.hour > 16) ? 1.35 : 1.0;
    return G.rng.weighted(TL.SPECIES, (sp) => {
      const zoneGap = Math.abs(sp.zone - TL.ZONES.indexOf(zone));
      let w = Math.pow(0.16, zoneGap);                       // neighbours stray
      w *= Math.pow(0.52, sp.rarity - 1);                    // rarity is rare
      w *= 1 + bait.rarityBoost * (sp.rarity - 1) * 0.55;    // fancy bait
      w *= bait.affinity[sp.zone];
      w *= feeding;
      if (G.up.lantern > 0 && G.hour > 16) w *= 1 + G.up.lantern * 0.18;
      return w;
    });
  };

  TL.rollFish = function (G, sp) {
    // Weight skews small; a trophy near maxKg is a story, not a routine.
    const t = Math.pow(G.rng.next(), 1.6);
    const kg = Math.round((sp.minKg + (sp.maxKg - sp.minKg) * t) * 10) / 10;
    return { spId: sp.id, kg: Math.max(0.1, kg), fresh: 1, caughtHour: G.hour };
  };

  TL.freshnessTick = function (G, dtHours) {
    for (const fish of G.basket) {
      if (!fish.junk) fish.fresh = Math.max(0.35, fish.fresh - dtHours * 0.055);
    }
  };

  TL.best = {
    load() {
      try { return JSON.parse(localStorage.getItem('tide-ledger-best') || '{}'); }
      catch (e) { return {}; }
    },
    save(patch) {
      try {
        const cur = TL.best.load();
        localStorage.setItem('tide-ledger-best', JSON.stringify({ ...cur, ...patch }));
      } catch (e) { /* private mode: the ledger forgets, the game goes on */ }
    },
  };
})();
