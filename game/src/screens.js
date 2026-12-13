// DOM panels around the canvas: the ledger HUD, the tide-market board,
// buyer orders, basket and day log in the sidebar, bait + actions below,
// and title / shop / catch / day-end overlays. The sidebar is always on
// screen, so the day's worth is readable in every frame.
(function () {
  const $ = (id) => document.getElementById(id);
  TL.esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  TL.toast = function (text) {
    const el = $('toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(TL._toastTimer);
    TL._toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  };
  TL.banner = function (G, text) {
    G.banner = text; G.bannerT = 2.6;
    const el = $('banner');
    el.textContent = text;
    el.classList.add('show');
  };

  TL.renderHUD = function (G) {
    const pace = Math.round(TL.DEBT * (G.day / TL.DAYS));
    const tide = TL.tideAt(G.hour);
    $('topbar').innerHTML =
      '<div class="brand">TIDE LEDGER<span>the market pays by the tide</span></div>' +
      '<div class="hud"><label>DAY</label><b>' + G.day + ' / ' + TL.DAYS + '</b></div>' +
      '<div class="hud"><label>CLOCK</label><b>' + TL.fmtClock(G.hour) + '</b></div>' +
      '<div class="hud tide"><label>' + TL.tideLabel(G.hour).toUpperCase() + '</label>' +
        '<div class="tidebar"><i style="left:' + Math.round(tide * 100) + '%"></i></div></div>' +
      '<div class="hud"><label>COINS</label><b class="coin">' + TL.fmtCoins(G.money) + '</b></div>' +
      '<div class="hud"><label>CAUGHT TODAY</label><b>' + G.caughtToday + ' fish</b></div>' +
      '<div class="hud"><label>BASKET</label><b>' + G.basket.length + '/' + TL.basketCap(G) +
        ' · ' + TL.fmtKg(TL.basketKg(G)) + ' · ' + TL.fmtCoins(TL.basketValue(G)) + '</b></div>' +
      '<div class="hud"><label>SOLD TODAY</label><b>' + G.soldToday + ' · ' + TL.fmtCoins(G.earnedToday) + '</b></div>' +
      '<div class="hud debt"><label>HARBOUR DEBT</label><b>' +
        (G.debtPaid ? 'PAID' : TL.fmtCoins(G.money) + ' / ' + TL.fmtCoins(TL.DEBT)) +
        '</b><small>pace ' + TL.fmtCoins(pace) + '</small></div>';
  };

  function marketHTML(G) {
    const rows = TL.marketBoard(G, 6).map(({ sp, mult, trend }) => {
      const arrow = trend > 0.012 ? '<em class="up">▲</em>' : trend < -0.012 ? '<em class="down">▼</em>' : '<em class="flat">■</em>';
      const tag = sp.id === G.hotId ? '<span class="tag hot">CRAVED</span>'
        : sp.id === G.coldId ? '<span class="tag cold">GLUT</span>' : '';
      return '<div class="mrow"><span class="dot" style="background:' + sp.color + '"></span>' +
        '<span class="mname">' + sp.name + tag + '</span>' + arrow +
        '<b class="' + (mult >= 1 ? 'up' : 'down') + '">' + Math.round(mult * 100) + '%</b>' +
        '<small>peak ' + TL.fmtClock(sp.peak) + '</small></div>';
    }).join('');
    return '<section class="panel market"><h3>TIDE MARKET <span>' + G.weather.name +
      ' · tomorrow ' + G.forecast.name.toLowerCase() + '</span></h3>' + rows +
      '<div class="hint">Sell near a species\u2019 peak hour. Goodwill +' +
      Math.round(Math.min(10, G.rep * 0.5)) + '% on every price.</div></section>';
  }

  function ordersHTML(G) {
    const rows = G.orders.map((o) => {
      const sp = TL.speciesById(o.spId);
      return '<div class="orow' + (o.done ? ' done' : '') + '">' +
        '<span class="dot" style="background:' + sp.color + '"></span>' +
        '<span><b>' + sp.name + '</b> ×' + o.need + ' for ' + TL.esc(o.buyer) + '</span>' +
        '<b class="up">+' + Math.round(o.bonus * 100) + '%</b>' +
        '<small>' + (o.done ? 'filled' : o.got + '/' + o.need) + '</small></div>';
    }).join('');
    return '<section class="panel orders"><h3>BUYER ORDERS <span>bonus on top of tide price</span></h3>' + rows + '</section>';
  }

  function basketHTML(G) {
    if (!G.basket.length) {
      return '<section class="panel basket"><h3>BASKET <span>empty — cast!</span></h3>' +
        '<div class="hint">Hold SPACE to charge a cast, release to throw. ' +
        'W/S sinks or lifts the bait through the zones.</div></section>';
    }
    const rows = G.basket.slice(0, 5).map((f) => {
      const name = f.junk ? f.name : TL.speciesById(f.spId).name;
      const col = f.junk ? '#8a7a5c' : TL.speciesById(f.spId).color;
      const fresh = f.junk ? '' :
        '<span class="fresh"><i style="width:' + Math.round(f.fresh * 100) + '%"></i></span>';
      return '<div class="brow"><span class="dot" style="background:' + col + '"></span>' +
        '<span class="mname">' + name + (f.junk ? '' : ' ' + TL.fmtKg(f.kg)) + '</span>' + fresh +
        '<b>' + TL.fmtCoins(TL.fishValue(G, f)) + '</b></div>';
    }).join('');
    const more = G.basket.length > 5 ? '<div class="hint">…and ' + (G.basket.length - 5) + ' more</div>' : '';
    return '<section class="panel basket"><h3>BASKET <span>' + G.basket.length + '/' +
      TL.basketCap(G) + ' · worth ' + TL.fmtCoins(TL.basketValue(G)) + ' now</span></h3>' +
      rows + more + '</section>';
  }

  function logHTML(G) {
    const rows = G.log.slice(0, 4).map((entry) =>
      '<div class="lrow ' + entry.kind + '"><small>' + TL.fmtClock(entry.hour) + '</small>' +
      TL.esc(entry.text) + '</div>').join('');
    return '<section class="panel log"><h3>DAY LOG <span>what the day was worth</span></h3>' + rows + '</section>';
  }

  TL.renderSidebar = function (G) {
    $('side').innerHTML = marketHTML(G) + ordersHTML(G) + basketHTML(G) + logHTML(G);
  };

  TL.renderBottom = function (G) {
    const baits = TL.BAITS.map((bait, i) => {
      const stock = bait.reusable ? (G.baitStock[bait.id] ? '∞' : '—') : G.baitStock[bait.id];
      return '<button class="bait' + (i === G.baitIdx ? ' sel' : '') +
        '" data-act="bait" data-i="' + i + '" title="' + bait.blurb + '">' +
        '<b>' + (i + 1) + ' ' + bait.name + '</b><small>' + bait.blurb + ' · ×' + stock + '</small></button>';
    }).join('');
    const phaseBtn = {
      aim: '<button class="big" data-act="cast-hint">HOLD SPACE — CAST</button>',
      flying: '<button class="big" disabled>CASTING…</button>',
      waiting: '<button class="big" data-act="reel-in">R — REEL IN</button>',
      bite: '<button class="big strike" data-act="strike">SPACE — STRIKE!</button>',
      reeling: '<button class="big" data-act="reel-hint">HOLD SPACE — REEL</button>',
      caught: '<button class="big" data-act="keep">K — KEEP FISH</button>',
    }[G.phase] || '<button class="big" disabled>TIDE LEDGER</button>';
    $('bottom').innerHTML =
      '<div class="baits">' + baits + '</div>' + phaseBtn +
      '<div class="actions">' +
      '<button data-act="sell">Sell basket<br><small>' + TL.fmtCoins(TL.basketValue(G)) + '</small></button>' +
      '<button data-act="shop">Shop<br><small>bait + gear</small></button>' +
      '<button data-act="end-day">End day<br><small>market closes 18:00</small></button>' +
      '<button data-act="help">Help</button>' +
      '<button data-act="pause">' + (G.paused ? 'Resume' : 'Pause') + '</button>' +
      '<button data-act="mute">' + (G.muted ? 'Unmute' : 'Mute') + '</button>' +
      '<button data-act="speed">Speed ×' + G.speed + '</button>' +
      '</div>';
  };

  TL.renderPanels = function (G) {
    TL.renderHUD(G);
    TL.renderSidebar(G);
    TL.renderBottom(G);
  };

  // ---- Overlays -----------------------------------------------------------
  TL.showOverlay = function (html) {
    const el = $('overlay');
    el.innerHTML = html;
    el.classList.toggle('show', !!html);
  };
  TL.hideOverlay = () => TL.showOverlay('');

  TL.titleHTML = function (G) {
    const best = TL.best.load();
    return '<div class="card title-card">' +
      '<div class="kicker">A HARBOUR WEEK IN SEVEN TIDES</div>' +
      '<h1>TIDE LEDGER</h1>' +
      '<p class="hook">The market pays by the tide. Every species has a peak hour — ' +
      'so do you sell now, hold the basket, or cast deeper for something rare ' +
      'before the market closes at 18:00?</p>' +
      '<div class="stats">' +
      '<span><b>20</b> species</span><span><b>4</b> depth zones</span>' +
      '<span><b>5</b> baits</span><span><b>5</b> gear tracks</span>' +
      '<span><b>7</b> days</span><span><b>' + TL.fmtCoins(TL.DEBT) + '</b> debt</span></div>' +
      '<p class="rules">Clear the harbour debt by the end of day 7. Cast with SPACE, ' +
      'sink the bait with W/S, strike on the bell, and work the reel: hold to gain ' +
      'line, ease off while the fish runs or the line will snap.</p>' +
      '<label class="seed">Seed <input id="seed-input" value="' + TL.esc(G.seed) + '" maxlength="24"></label>' +
      (best.bestDay ? '<div class="best">Best day so far: ' + TL.fmtCoins(best.bestDay) +
        ' · most earned: ' + TL.fmtCoins(best.bestTotal || 0) + '</div>' : '') +
      '<div class="btnrow"><button class="big" data-act="start">START DAY 1</button>' +
      '<button data-act="help">How to play</button></div>' +
      '<div class="hint">Mouse + keyboard · sound is synthesised · progress bests saved locally</div>' +
      '</div>';
  };

  TL.helpHTML = function () {
    return '<div class="card help-card"><h2>How the ledger works</h2>' +
      '<div class="cols"><div>' +
      '<h4>Fishing</h4><ul>' +
      '<li><b>Hold SPACE / mouse</b> to charge the cast, release to throw. A/D or mouse aims.</li>' +
      '<li><b>W/S or ↑/↓</b> sinks and lifts the bait through Shallows, Kelp, Reef and Deep.</li>' +
      '<li>Watch the nibbles (…), then <b>SPACE</b> the instant the bell rings.</li>' +
      '<li>Reeling: <b>hold SPACE</b> to gain line. Tension in the green band tires the fish; ' +
      'red tension snaps the line. Ease off while it runs.</li>' +
      '<li><b>K</b> keeps a catch, <b>L</b> releases it for goodwill. <b>R</b> reels in empty.</li></ul>' +
      '<h4>Keys</h4><ul><li><b>1–5</b> bait · <b>B</b> sell basket · <b>T</b> shop · ' +
      '<b>P</b> pause · <b>M</b> mute · <b>F</b> speed · <b>Esc</b> close</li></ul></div><div>' +
      '<h4>The tide market</h4><ul>' +
      '<li>Each species peaks at its own tide hour (board, right). Prices swing 52%–148%.</li>' +
      '<li>One species is <b>craved</b> (+55%), one <b>glutted</b> (−32%) each day.</li>' +
      '<li>Buyer orders pay a bonus on top. Weather bends prices and appetites.</li>' +
      '<li>Basket fish lose freshness every hour — holding is a gamble, not a vault.</li>' +
      '<li>Spend coins on bait and gear: rod depth, reel speed, line strength, ' +
      'basket room, lantern hook-window.</li>' +
      '<li>Pay the ' + TL.fmtCoins(TL.DEBT) + ' harbour debt by the end of day 7, ' +
      'in the shop, whenever your coins allow.</li></ul></div></div>' +
      '<div class="btnrow"><button class="big" data-act="close-overlay">BACK TO THE PIER</button></div></div>';
  };

  TL.shopHTML = function (G) {
    const baitRows = TL.BAITS.map((bait) => {
      const owned = bait.reusable && G.baitStock[bait.id];
      return '<div class="srow"><span><b>' + bait.name + '</b> <small>' + bait.blurb +
        ' · stock ' + (bait.reusable ? (owned ? 'owned' : '—') : G.baitStock[bait.id]) + '</small></span>' +
        '<button data-act="buy-bait" data-id="' + bait.id + '"' +
        (owned || G.money < bait.price ? ' disabled' : '') + '>' +
        (owned ? 'OWNED' : 'Buy ' + TL.fmtCoins(bait.price)) + '</button></div>';
    }).join('');
    const upRows = TL.UPGRADES.map((up) => {
      const lvl = G.up[up.id];
      const cost = lvl >= 3 ? null : up.costs[lvl];
      const pips = '●'.repeat(lvl) + '○'.repeat(3 - lvl);
      return '<div class="srow"><span><b>' + up.name + '</b> <span class="pips">' + pips +
        '</span> <small>' + up.blurb + '</small></span>' +
        '<button data-act="buy-up" data-id="' + up.id + '"' +
        (cost === null || G.money < cost ? ' disabled' : '') + '>' +
        (cost === null ? 'MAXED' : 'Upgrade ' + TL.fmtCoins(cost)) + '</button></div>';
    }).join('');
    const debtRow = G.debtPaid
      ? '<div class="srow debt-paid"><span><b>Harbour debt</b> <small>paid in full — the pier is yours</small></span><b>PAID</b></div>'
      : '<div class="srow"><span><b>Harbour debt</b> <small>' + TL.fmtCoins(G.money) +
        ' of ' + TL.fmtCoins(TL.DEBT) + ' in hand · due end of day 7</small></span>' +
        '<button data-act="pay-debt"' + (G.money < TL.DEBT ? ' disabled' : '') +
        '>Pay ' + TL.fmtCoins(TL.DEBT) + '</button></div>';
    return '<div class="card shop-card"><h2>Gull &amp; Tackle — shop</h2>' +
      '<div class="shop-meta">Coins <b class="coin">' + TL.fmtCoins(G.money) + '</b> · ' +
      TL.fmtClock(G.hour) + ' · basket worth ' + TL.fmtCoins(TL.basketValue(G)) +
      ' <button data-act="sell">Sell basket</button></div>' +
      '<div class="cols"><div><h4>Bait</h4>' + baitRows + '</div>' +
      '<div><h4>Gear</h4>' + upRows + '</div></div>' + debtRow +
      '<div class="hint">' + TL.TIPS[G.day % TL.TIPS.length] + '</div>' +
      '<div class="btnrow"><button class="big" data-act="close-overlay">BACK TO FISHING</button></div></div>';
  };

  TL.caughtHTML = function (G) {
    const fish = G.caughtCard;
    if (!fish) return '';
    const full = G.basket.length >= TL.basketCap(G);
    if (fish.junk) {
      return '<div class="card catch-card"><div class="kicker">NOT A FISH</div>' +
        '<h2>' + fish.name + '</h2><p class="hook">The harbour gives back what it took. ' +
        'Worth ' + TL.fmtCoins(fish.value) + ' to a curious buyer.</p>' +
        '<div class="btnrow"><button class="big" data-act="keep"' + (full ? ' disabled' : '') +
        '>K — KEEP</button><button data-act="release">L — TOSS BACK</button></div>' +
        (full ? '<div class="hint">Basket full — sell first (B) or toss it back.</div>' : '') + '</div>';
    }
    const sp = TL.speciesById(fish.spId);
    const stars = '★'.repeat(sp.rarity) + '☆'.repeat(5 - sp.rarity);
    const mult = TL.priceMult(G, sp);
    return '<div class="card catch-card"><div class="kicker">CAUGHT · ' +
      TL.ZONES[sp.zone].name.toUpperCase() + ' · ' + stars + '</div>' +
      '<h2>' + sp.name + '</h2>' +
      '<div class="catch-stats"><span><label>WEIGHT</label><b>' + TL.fmtKg(fish.kg) + '</b></span>' +
      '<span><label>VALUE NOW</label><b class="coin">' + TL.fmtCoins(TL.fishValue(G, fish)) + '</b></span>' +
      '<span><label>TIDE PRICE</label><b>' + Math.round(mult * 100) + '%</b></span>' +
      '<span><label>PEAK</label><b>' + TL.fmtClock(sp.peak) + '</b></span></div>' +
      '<p class="rules">' + (mult >= 1.15
        ? 'The tide is paying well for ' + sp.name + ' right now.'
        : mult <= 0.8
          ? 'Poor price right now — hold it in the basket toward ' + TL.fmtClock(sp.peak) + ', freshness permitting.'
          : 'A fair tide price. The peak is ' + TL.fmtClock(sp.peak) + '.') + '</p>' +
      '<div class="btnrow"><button class="big" data-act="keep"' + (full ? ' disabled' : '') +
      '>K — KEEP IN BASKET</button><button data-act="release">L — RELEASE (+goodwill)</button></div>' +
      (full ? '<div class="hint">Basket full — sell first (B) or release it.</div>' : '') + '</div>';
  };

  TL.dayEndHTML = function (G) {
    const s = G.daySummary;
    const last = G.day >= TL.DAYS;
    const verdict = G.debtPaid
      ? 'The debt is paid. Every tide from here is profit.'
      : last
        ? (G.money >= TL.DEBT ? 'You hold enough to pay — settle in the shop tomorrow, or keep fishing.'
          : 'The ledger closes short of the debt. The harbour keeps the pier… this time.')
        : 'Debt pace: ' + TL.fmtCoins(G.money) + ' in hand, ' +
          TL.fmtCoins(Math.max(0, TL.DEBT - G.money)) + ' to go with ' +
          (TL.DAYS - G.day) + ' day' + (TL.DAYS - G.day === 1 ? '' : 's') + ' left.';
    return '<div class="card dayend-card"><div class="kicker">MARKET CLOSED · 18:00</div>' +
      '<h2>Day ' + G.day + ' ledger</h2>' +
      '<div class="catch-stats">' +
      '<span><label>CAUGHT</label><b>' + s.caught + ' fish</b></span>' +
      '<span><label>SOLD</label><b>' + s.sold + ' · ' + TL.fmtCoins(s.earned) + '</b></span>' +
      '<span><label>RELEASED</label><b>' + s.released + '</b></span>' +
      '<span><label>ESCAPED</label><b>' + s.escaped + '</b></span></div>' +
      (s.best ? '<p class="rules">Best catch: <b>' + s.best + '</b>. ' +
        'Basket carried over: ' + G.basket.length + ' fish worth ' +
        TL.fmtCoins(TL.basketValue(G)) + ' (freshness fades overnight).</p>' : '') +
      '<p class="hook">' + verdict + '</p>' +
      '<p class="rules">Tomorrow: ' + G.forecast.name.toLowerCase() + '. ' +
      TL.TIPS[(G.day + 2) % TL.TIPS.length] + '</p>' +
      '<div class="btnrow">' +
      (last && !G.debtPaid && G.money < TL.DEBT
        ? '<button class="big" data-act="restart">NEW WEEK</button>' +
          '<button data-act="endless">Keep fishing anyway</button>'
        : '<button class="big" data-act="next-day">' +
          (last ? 'FISH ON (ENDLESS)' : 'START DAY ' + (G.day + 1)) + '</button>' +
          '<button data-act="shop">Shop first</button>') +
      '</div></div>';
  };

  TL.winHTML = function (G) {
    return '<div class="card dayend-card"><div class="kicker">THE PIER IS YOURS</div>' +
      '<h2>Debt paid on day ' + G.day + '</h2>' +
      '<p class="hook">You read the tide better than the market did. ' +
      TL.fmtCoins(G.totalEarned) + ' earned across the week, ' +
      Object.keys(G.speciesSeen).length + ' of 20 species in the ledger.</p>' +
      '<div class="btnrow"><button class="big" data-act="endless">KEEP FISHING (ENDLESS)</button>' +
      '<button data-act="restart">New week</button></div></div>';
  };
})();
