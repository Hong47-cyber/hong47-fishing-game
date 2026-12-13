// The tide market: every species has a tide-peak hour, so its price swells
// and ebbs on a 12-hour tide clock. Daily hot/cold demand, weather and your
// harbour goodwill bend the price further. Selling is a timing decision.
(function () {
  // Tide height 0..1 across the day; high water near 09:00 and 21:00.
  TL.tideAt = function (hour) {
    return 0.5 + 0.5 * Math.sin(((hour - 6) / 12) * Math.PI * 2);
  };
  TL.tideLabel = function (hour) {
    const rising = Math.cos(((hour - 6) / 12) * Math.PI * 2) > 0;
    const t = TL.tideAt(hour);
    if (t > 0.85) return 'High water';
    if (t < 0.15) return 'Low water';
    return rising ? 'Tide rising' : 'Tide falling';
  };

  // Price multiplier for a species right now (1.0 = its base coins/kg).
  TL.priceMult = function (G, sp) {
    const phase = ((G.hour - sp.peak) / 12) * Math.PI * 2;
    let mult = 1 + 0.48 * Math.cos(phase);           // 0.52 .. 1.48 by tide
    if (sp.id === G.hotId) mult *= 1.55;              // today's craving
    if (sp.id === G.coldId) mult *= 0.68;             // today's glut
    mult *= G.weather.price;
    mult *= 1 + Math.min(0.10, G.rep * 0.005);        // goodwill
    return mult;
  };
  // Where the price heads next hour — the arrow on the market board.
  TL.priceTrend = function (G, sp) {
    const now = TL.priceMult(G, sp);
    const later = TL.priceMult({ ...G, hour: G.hour + 1 }, sp);
    return later - now;
  };

  TL.fishValue = function (G, fish) {
    if (fish.junk) return fish.value;
    const sp = TL.speciesById(fish.spId);
    return Math.max(1, Math.round(fish.kg * sp.ppk * TL.priceMult(G, sp) * fish.fresh));
  };
  TL.basketValue = function (G) {
    return G.basket.reduce((sum, f) => sum + TL.fishValue(G, f), 0);
  };
  TL.basketKg = function (G) {
    return G.basket.reduce((sum, f) => sum + (f.kg || 0), 0);
  };

  // Three buyer orders a day: named buyers, a species, a count, a bonus.
  TL.makeOrders = function (G) {
    const rng = G.rng;
    const pool = rng.shuffle(TL.SPECIES.filter((s) => s.rarity <= 4));
    const buyers = rng.shuffle(TL.BUYERS);
    G.orders = pool.slice(0, 3).map((sp, i) => ({
      buyer: buyers[i],
      spId: sp.id,
      need: rng.int(1, 3),
      got: 0,
      bonus: 0.35 + sp.rarity * 0.12,
      done: false,
    }));
  };

  // Sell the whole basket at current tide prices. Matching orders pay their
  // bonus on top and raise goodwill. Returns a receipt for the log.
  TL.sellBasket = function (G) {
    if (!G.basket.length) return null;
    let total = 0, bonusTotal = 0;
    const lines = [];
    for (const fish of G.basket) {
      let value = TL.fishValue(G, fish);
      let note = '';
      if (!fish.junk) {
        const order = G.orders.find((o) => !o.done && o.spId === fish.spId && o.got < o.need);
        if (order) {
          const bonus = Math.round(value * order.bonus);
          value += bonus; bonusTotal += bonus; order.got++;
          if (order.got >= order.need) { order.done = true; G.rep += 2; }
          note = ' (+' + bonus + 'c order)';
        }
      }
      total += value;
      lines.push({ name: fish.junk ? fish.name : TL.speciesById(fish.spId).name, value, note });
    }
    const count = G.basket.length;
    G.basket = [];
    G.money += total;
    G.earnedToday += total;
    G.totalEarned += total;
    G.soldToday += count;
    TL.addLog(G, 'Sold ' + count + ' fish for ' + TL.fmtCoins(total) +
      (bonusTotal ? ' (orders +' + bonusTotal + 'c)' : '') + ' at ' + TL.fmtClock(G.hour), 'sell');
    return { total, count, lines };
  };

  // The board: species sorted by how far their price sits from base.
  TL.marketBoard = function (G, count) {
    return TL.SPECIES
      .map((sp) => ({ sp, mult: TL.priceMult(G, sp), trend: TL.priceTrend(G, sp) }))
      .sort((a, b) => Math.abs(b.mult - 1) - Math.abs(a.mult - 1))
      .slice(0, count || 6);
  };
})();
