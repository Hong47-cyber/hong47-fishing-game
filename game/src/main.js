// Main loop and input: cast, sink, nibble, strike, reel, keep or release,
// sell into the tide, shop, sleep. Keyboard and mouse both drive every step.
(function () {
  const params = new URLSearchParams(location.search);
  const G = TL.newGame(params.get('seed') || 'harbour-1');
  const canvas = document.getElementById('cv');
  const ctx = canvas.getContext('2d');
  const keys = {};
  let panelTimer = 0, bottomDirty = true, lastTs = 0;

  function fitStage() {
    const scale = Math.min(innerWidth / 1280, innerHeight / 720);
    document.getElementById('stage').style.transform = 'scale(' + scale + ')';
  }
  addEventListener('resize', fitStage);
  fitStage();

  function splash(x, y, n, color) {
    for (let i = 0; i < n; i++) {
      G.particles.push({
        x, y, vx: (Math.random() - 0.5) * 130, vy: -Math.random() * 150 - 30,
        r: 1.6 + Math.random() * 2.6, life: 0.7 + Math.random() * 0.5,
        color: color || 'rgba(240,250,246,0.95)',
      });
    }
  }
  function floater(x, y, text, color) {
    G.floaters.push({ x, y, text, color: color || '#ffe9a8', life: 1.6 });
  }

  function startAim() {
    G.phase = 'aim';
    G.cast = {
      power: 0, charging: false, powerDir: 1, aimOffset: 0, targetX: 300,
      depth: 4, targetDepth: 6, baitPos: null, interested: null,
      nibbles: 0, nibbleDip: 0, interestTimer: 0, biteWindow: 0,
      fish: null, fishSize: 1, reel: null, flyT: 0, fromX: 0, fromY: 0,
    };
    bottomDirty = true;
  }

  function beginCharge() {
    if (G.phase !== 'aim' || G.overlay || G.paused) return;
    const bait = TL.BAITS[G.baitIdx];
    if (!G.baitStock[bait.id]) {
      TL.toast('No ' + bait.name + ' left — buy bait in the shop (T).');
      TL.audio.denied();
      return;
    }
    G.cast.charging = true;
    G.cast.power = 0;
    G.cast.powerDir = 1;
  }
  function releaseCast() {
    const cast = G.cast;
    if (!cast || !cast.charging) return;
    cast.charging = false;
    const bait = TL.BAITS[G.baitIdx];
    if (!bait.reusable) G.baitStock[bait.id]--;
    cast.targetX = TL.clamp(
      TL.lerp(290, TL.maxCastX(G), cast.power / 100) + cast.aimOffset, 260, 862);
    cast.fromX = G.rodTip ? G.rodTip.x : 270;
    cast.fromY = G.rodTip ? G.rodTip.y : 60;
    cast.flyT = 0;
    cast.baitPos = { x: cast.fromX, y: cast.fromY };
    cast.targetDepth = TL.clamp(3 + (cast.power / 100) * 12, 2, TL.maxDepth(G));
    G.phase = 'flying';
    TL.audio.cast();
    bottomDirty = true;
  }

  function landCast() {
    const cast = G.cast;
    cast.depth = 0.6;
    cast.interestTimer = G.rng.range(2.2, 5.2) / G.weather.bite;
    cast.interested = null;
    cast.nibbles = 0;
    G.phase = 'waiting';
    splash(cast.targetX, TL.SURFACE_Y, 16);
    TL.audio.splash(false);
    bottomDirty = true;
  }

  function spawnInterest() {
    const cast = G.cast;
    if (G.rng.chance(0.07)) {                       // harbour junk
      cast.interested = { junk: true, spId: 0, x: cast.targetX + 130, y: TL.depthToY(cast.depth), dir: -1, size: 0.8, state: 'approach', timer: 0 };
      return;
    }
    const sp = TL.pickSpecies(G, cast.depth);
    const fromLeft = G.rng.chance(0.4);
    cast.interested = {
      spId: sp.id, junk: false,
      x: cast.targetX + (fromLeft ? -190 : 190),
      y: TL.depthToY(TL.clamp(cast.depth + G.rng.range(-2, 2), 1, 44)),
      dir: fromLeft ? 1 : -1,
      size: 0.62 + Math.min(1.7, sp.maxKg * 0.20),
      state: 'approach', timer: 0,
      nibblesLeft: 1 + Math.floor(G.rng.next() * (1 + sp.shy * 0.7)),
    };
  }

  function startBite() {
    const cast = G.cast;
    const sp = cast.interested.junk ? null : TL.speciesById(cast.interested.spId);
    cast.biteWindow = sp
      ? Math.max(0.5, 0.85 + G.up.lantern * 0.18 - sp.shy * 0.055)
      : 0.9;
    G.phase = 'bite';
    TL.audio.bite();
    TL.banner(G, sp && sp.rarity >= 4 ? 'Something big takes the bait!' : 'BITE!');
    bottomDirty = true;
  }

  function strike() {
    const cast = G.cast;
    if (G.phase !== 'bite') return;
    const it = cast.interested;
    if (it.junk) {
      const junk = G.rng.weighted(TL.JUNK, (j) => 50 - j.value);
      cast.fish = { junk: true, name: junk.name, value: junk.value, kg: 0.4, fresh: 1 };
      cast.fishSize = 0.8;
      cast.reel = { dist: 6, startDist: 6, stamina: 6, maxStamina: 6, tension: 18, running: false, runTimer: 99, danger: 0, slack: 0, strength: 1 };
    } else {
      const sp = TL.speciesById(it.spId);
      cast.fish = TL.rollFish(G, sp);
      cast.fishSize = 0.62 + Math.min(1.9, cast.fish.kg * 0.30);
      const dist = Math.max(4, (cast.targetX - 205) / 26);
      const stamina = 26 + sp.strength * 7 + cast.fish.kg * 9;
      cast.reel = {
        dist, startDist: dist, stamina, maxStamina: stamina, tension: 26,
        running: false, runTimer: G.rng.range(1.2, 2.4), danger: 0, slack: 0,
        strength: sp.strength,
      };
    }
    cast.interested = null;
    G.phase = 'reeling';
    TL.audio.hook();
    splash(cast.baitPos.x, TL.SURFACE_Y, 12);
    bottomDirty = true;
  }

  function landFish() {
    const cast = G.cast;
    const fish = cast.fish;
    G.phase = 'caught';
    G.caughtCard = fish;
    G.caughtToday++;
    if (!fish.junk) {
      const sp = TL.speciesById(fish.spId);
      G.speciesSeen[sp.id] = true;
      if (!G.bestToday || TL.fishValue(G, fish) > G.bestToday.value) {
        G.bestToday = { name: sp.name + ' ' + TL.fmtKg(fish.kg), value: TL.fishValue(G, fish) };
      }
      TL.audio.caught(sp.rarity);
      TL.banner(G, sp.name + ' — ' + TL.fmtKg(fish.kg) + '!');
    } else {
      TL.audio.splash(true);
      TL.banner(G, fish.name + '…');
    }
    splash(240, TL.SURFACE_Y, 30);
    G.shake = 5;
    TL.showOverlay(TL.caughtHTML(G));
    G.overlay = 'caught';
    bottomDirty = true;
  }

  function escapeFish(reason) {
    const cast = G.cast;
    const name = cast.fish && !cast.fish.junk
      ? TL.speciesById(cast.fish.spId).name
      : cast.interested && !cast.interested.junk
        ? TL.speciesById(cast.interested.spId).name : 'It';
    G.escapedToday++;
    TL.addLog(G, name + ' ' + reason + ' at ' + TL.fmtClock(G.hour) + '.', 'escape');
    TL.banner(G, name + ' ' + reason + '!');
    TL.audio.escape();
    splash(cast.baitPos ? cast.baitPos.x : 500, TL.SURFACE_Y, 18);
    startAim();
    maybeEndDay();
  }

  function resolveCatch(keep) {
    const fish = G.caughtCard;
    if (!fish) return;
    if (keep) {
      if (G.basket.length >= TL.basketCap(G)) {
        TL.toast('Basket full — sell (B) or release it.');
        TL.audio.denied();
        return;
      }
      G.basket.push(fish);
      TL.addLog(G, 'Caught ' + (fish.junk ? fish.name
        : TL.speciesById(fish.spId).name + ' ' + TL.fmtKg(fish.kg)) +
        ' — worth ' + TL.fmtCoins(TL.fishValue(G, fish)) + ' now.', 'catch');
      floater(250, 120, '+' + TL.fmtCoins(TL.fishValue(G, fish)), '#ffe9a8');
    } else {
      G.releasedToday++;
      if (!fish.junk) G.rep += 1;
      TL.addLog(G, 'Released ' + (fish.junk ? fish.name : TL.speciesById(fish.spId).name) +
        (fish.junk ? '.' : ' — goodwill rises.'), 'info');
      splash(250, TL.SURFACE_Y, 14);
    }
    G.caughtCard = null;
    G.overlay = null;
    TL.hideOverlay();
    startAim();
    maybeEndDay();
  }

  function maybeEndDay() {
    if (G.hour >= TL.DAY_END && !G.overlay) endDay();
  }

  function endDay() {
    if (G.overlay === 'dayend') return;
    for (const fish of G.basket) if (!fish.junk) fish.fresh = Math.max(0.3, fish.fresh * 0.82);
    G.daySummary = {
      caught: G.caughtToday, sold: G.soldToday, earned: G.earnedToday,
      released: G.releasedToday, escaped: G.escapedToday,
      best: G.bestToday ? G.bestToday.name + ' (' + TL.fmtCoins(G.bestToday.value) + ')' : null,
    };
    const best = TL.best.load();
    TL.best.save({
      bestDay: Math.max(best.bestDay || 0, G.earnedToday),
      bestTotal: Math.max(best.bestTotal || 0, G.totalEarned),
    });
    G.phase = 'dayend';
    G.overlay = 'dayend';
    TL.audio.bell();
    TL.showOverlay(TL.dayEndHTML(G));
    bottomDirty = true;
  }

  function nextDay() {
    G.day++;
    G.overlay = null;
    TL.hideOverlay();
    TL.newDay(G);
    startAim();
    TL.banner(G, 'Day ' + G.day + ' — ' + G.weather.name);
    TL.toast('Buyers crave ' + TL.speciesById(G.hotId).name + ' today.');
  }

  const act = {
    start() {
      TL.audio.ensure();
      const seedEl = document.getElementById('seed-input');
      const seed = seedEl ? seedEl.value.trim() || 'harbour-1' : G.seed;
      if (seed !== G.seed) {
        const fresh = TL.newGame(seed);
        Object.assign(G, fresh);
      }
      G.overlay = null;
      TL.hideOverlay();
      startAim();
      TL.banner(G, 'Day 1 — hold SPACE to cast');
    },
    restart() {
      const seed = G.seed;
      Object.assign(G, TL.newGame(seed + '-' + Math.floor(Math.random() * 9999)));
      G.overlay = 'title';
      TL.showOverlay(TL.titleHTML(G));
      bottomDirty = true;
    },
    endless() {
      G.endless = true;
      G.overlay = null;
      TL.hideOverlay();
      if (G.phase === 'dayend') nextDay(); else startAim();
    },
    help() { G.overlay = 'help'; TL.showOverlay(TL.helpHTML()); },
    'close-overlay'() {
      if (G.overlay === 'help' && G.phase === 'title') {
        G.overlay = 'title'; TL.showOverlay(TL.titleHTML(G)); return;
      }
      G.overlay = null; TL.hideOverlay(); bottomDirty = true;
    },
    shop() {
      if (G.phase === 'reeling' || G.phase === 'bite') { TL.toast('Not while a fish is on!'); return; }
      G.overlay = 'shop';
      TL.showOverlay(TL.shopHTML(G));
    },
    sell() {
      const receipt = TL.sellBasket(G);
      if (!receipt) { TL.toast('Basket is empty.'); TL.audio.denied(); return; }
      TL.audio.coin();
      floater(300, 104, '+' + TL.fmtCoins(receipt.total), '#b7e3a8');
      TL.toast('Sold ' + receipt.count + ' fish for ' + TL.fmtCoins(receipt.total) + '.');
      if (G.overlay === 'shop') TL.showOverlay(TL.shopHTML(G));
      if (G.overlay === 'caught') TL.showOverlay(TL.caughtHTML(G));
      bottomDirty = true;
    },
    'buy-bait'(el) {
      const bait = TL.BAITS.find((b) => b.id === el.dataset.id);
      if (!bait || G.money < bait.price) return;
      G.money -= bait.price;
      G.baitStock[bait.id] = bait.reusable ? 1 : (G.baitStock[bait.id] || 0) + 5;
      TL.audio.buy();
      TL.showOverlay(TL.shopHTML(G));
      bottomDirty = true;
    },
    'buy-up'(el) {
      const up = TL.UPGRADES.find((u) => u.id === el.dataset.id);
      const lvl = G.up[up.id];
      if (lvl >= 3 || G.money < up.costs[lvl]) return;
      G.money -= up.costs[lvl];
      G.up[up.id]++;
      TL.addLog(G, 'Upgraded ' + up.name + ' to level ' + G.up[up.id] + '.', 'info');
      TL.audio.buy();
      TL.showOverlay(TL.shopHTML(G));
      bottomDirty = true;
    },
    'pay-debt'() {
      if (G.money < TL.DEBT || G.debtPaid) return;
      G.money -= TL.DEBT;
      G.debtPaid = true;
      G.won = true;
      TL.addLog(G, 'Harbour debt paid in full on day ' + G.day + '!', 'sell');
      TL.audio.caught(5);
      G.overlay = 'win';
      TL.showOverlay(TL.winHTML(G));
      bottomDirty = true;
    },
    bait(el) { selectBait(Number(el.dataset.i)); },
    'cast-hint'() { TL.toast('Hold SPACE (or mouse), release to throw.'); },
    'reel-hint'() { TL.toast('Hold SPACE to reel; ease off while it runs.'); },
    'reel-in'() {
      if (G.phase === 'waiting') {
        TL.addLog(G, 'Reeled in empty from ' + Math.round(G.cast.depth) + 'm.', 'info');
        startAim();
      }
    },
    strike() { strike(); },
    keep() { resolveCatch(true); },
    release() { resolveCatch(false); },
    'end-day'() {
      if (G.phase === 'reeling' || G.phase === 'bite' || G.phase === 'caught') {
        TL.toast('Finish this fish first.'); return;
      }
      endDay();
    },
    'next-day'() { nextDay(); },
    pause() { G.paused = !G.paused; bottomDirty = true; },
    mute() {
      G.muted = !G.muted;
      TL.audio.ensure();
      TL.audio.setMuted(G.muted);
      bottomDirty = true;
    },
    speed() { G.speed = G.speed >= 3 ? 1 : G.speed + 1; bottomDirty = true; },
  };

  function selectBait(i) {
    if (G.phase === 'reeling' || G.phase === 'bite') return;
    G.baitIdx = i;
    TL.toast(TL.BAITS[i].name + ' — ' + TL.BAITS[i].blurb + '.');
    bottomDirty = true;
  }

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el || el.disabled) return;
    TL.audio.ensure();
    const fn = act[el.dataset.act];
    if (fn) fn(el);
  });

  let spaceHeld = false;
  addEventListener('keydown', (ev) => {
    const k = ev.key.toLowerCase();
    if (ev.target && ev.target.tagName === 'INPUT') {
      if (k === 'enter') act.start();
      return;
    }
    keys[k] = true;
    if (k === ' ') {
      ev.preventDefault();
      if (!ev.repeat) {
        TL.audio.ensure();
        spaceHeld = true;
        if (G.phase === 'bite') strike();
        else beginCharge();
      }
    }
    if (ev.repeat) return;
    if (k >= '1' && k <= '5') selectBait(Number(k) - 1);
    else if (k === 'b') act.sell();
    else if (k === 't') act.shop();
    else if (k === 'p') act.pause();
    else if (k === 'm') act.mute();
    else if (k === 'f') act.speed();
    else if (k === 'r') act['reel-in']();
    else if (k === 'k' && G.phase === 'caught') resolveCatch(true);
    else if (k === 'l' && G.phase === 'caught') resolveCatch(false);
    else if (k === 'h') act.help();
    else if (k === 'escape') {
      if (G.overlay && G.overlay !== 'caught' && G.overlay !== 'dayend' && G.overlay !== 'win') {
        act['close-overlay']();
      }
    } else if (k === 'enter' && G.overlay === 'title') act.start();
  });
  addEventListener('keyup', (ev) => {
    const k = ev.key.toLowerCase();
    keys[k] = false;
    if (k === ' ') { spaceHeld = false; releaseCast(); }
  });
  canvas.addEventListener('mousedown', (ev) => {
    TL.audio.ensure();
    if (G.phase === 'bite') strike();
    else { spaceHeld = true; beginCharge(); }
    ev.preventDefault();
  });
  addEventListener('mouseup', () => {
    if (spaceHeld && G.cast && G.cast.charging) releaseCast();
    spaceHeld = false;
  });
  canvas.addEventListener('mousemove', (ev) => {
    if (!G.cast || G.phase !== 'aim') return;
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (900 / rect.width);
    G.cast.aimOffset = TL.clamp((x - 560) * 0.35, -70, 70);
  });

  function update(dt) {
    G.time += dt;
    if (G.bannerT > 0) {
      G.bannerT -= dt;
      if (G.bannerT <= 0) document.getElementById('banner').classList.remove('show');
    }
    G.shake = Math.max(0, G.shake - dt * 14);
    for (const f of G.ambient) {
      f.x += f.dir * f.speed * dt;
      if (f.x > 905) { f.x = 905; f.dir = -1; }
      if (f.x < 205) { f.x = 205; f.dir = 1; }
    }
    G.particles = G.particles.filter((p) => {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt;
      return p.life > 0;
    });
    G.floaters = G.floaters.filter((f) => {
      f.life -= dt; f.y -= 34 * dt;
      return f.life > 0;
    });
    if (G.paused || G.overlay || G.phase === 'title' || G.phase === 'dayend') return;

    // The clock: one game hour per 28 real seconds at speed x1.
    const dtHours = (dt * G.speed) / 28;
    G.hour = Math.min(TL.DAY_END + 0.001, G.hour + dtHours);
    TL.freshnessTick(G, dtHours);
    if (G.hour >= TL.DAY_END && ['aim', 'waiting', 'flying', 'bite'].includes(G.phase)) {
      TL.banner(G, 'Market closes — day over');
      endDay();
      return;
    }

    const cast = G.cast;
    if (!cast) return;
    if (G.phase === 'aim') {
      if (keys.a || keys.arrowleft) cast.aimOffset = TL.clamp(cast.aimOffset - 90 * dt, -70, 70);
      if (keys.d || keys.arrowright) cast.aimOffset = TL.clamp(cast.aimOffset + 90 * dt, -70, 70);
      if (cast.charging) {
        cast.power += cast.powerDir * 88 * dt;
        if (cast.power >= 100) { cast.power = 100; cast.powerDir = -1; }
        if (cast.power <= 0) { cast.power = 0; cast.powerDir = 1; }
        cast.targetX = TL.clamp(
          TL.lerp(290, TL.maxCastX(G), cast.power / 100) + cast.aimOffset, 260, 862);
      }
    } else if (G.phase === 'flying') {
      cast.flyT += dt / 0.78;
      const p = Math.min(1, cast.flyT);
      cast.baitPos = {
        x: TL.lerp(cast.fromX, cast.targetX, p),
        y: TL.lerp(cast.fromY, TL.SURFACE_Y, p) - Math.sin(p * Math.PI) * 110,
      };
      if (p >= 1) landCast();
    } else if (G.phase === 'waiting' || G.phase === 'bite') {
      if (keys.w || keys.arrowup) cast.targetDepth = TL.clamp(cast.targetDepth - 9 * dt, 1, TL.maxDepth(G));
      if (keys.s || keys.arrowdown) cast.targetDepth = TL.clamp(cast.targetDepth + 9 * dt, 1, TL.maxDepth(G));
      cast.depth += TL.clamp(cast.targetDepth - cast.depth, -7 * dt, 7 * dt);
      cast.nibbleDip = Math.max(0, cast.nibbleDip - dt * 14);
      cast.baitPos = {
        x: cast.targetX + Math.sin(G.time * 0.9) * 5,
        y: TL.depthToY(cast.depth),
      };
      const it = cast.interested;
      if (!it && G.phase === 'waiting') {
        cast.interestTimer -= dt * (0.75 + TL.BAITS[G.baitIdx].affinity[TL.ZONES.indexOf(TL.zoneAtDepth(cast.depth))] * 0.45);
        if (cast.interestTimer <= 0) spawnInterest();
      } else if (it) {
        const tx = cast.baitPos.x + (it.dir > 0 ? -34 : 34);
        const ty = cast.baitPos.y + Math.sin(G.time * 2.4) * 4;
        const dx = tx - it.x, dy = ty - it.y;
        const dist = Math.hypot(dx, dy);
        const swim = 95 + (it.junk ? 0 : TL.speciesById(it.spId).speed * 16);
        if (dist > 6) {
          it.x += (dx / dist) * Math.min(dist, swim * dt);
          it.y += (dy / dist) * Math.min(dist, swim * dt);
          it.dir = dx >= 0 ? 1 : -1;
        } else if (G.phase === 'waiting') {
          it.timer -= dt;
          if (it.timer <= 0) {
            if (it.nibblesLeft > 0) {
              it.nibblesLeft--;
              cast.nibbles++;
              cast.nibbleDip = 7;
              it.timer = G.rng.range(0.75, 1.35);
              TL.audio.nibble();
              splash(cast.baitPos.x, TL.SURFACE_Y, 3);
            } else {
              startBite();
            }
          }
        }
      }
      if (G.phase === 'bite') {
        cast.biteWindow -= dt;
        cast.nibbleDip = 10;
        if (cast.biteWindow <= 0) escapeFish('spat the hook');
      }
    } else if (G.phase === 'reeling') {
      const reel = cast.reel;
      reel.runTimer -= dt;
      if (reel.runTimer <= 0) {
        reel.running = !reel.running;
        reel.runTimer = reel.running
          ? G.rng.range(0.8, 1.5) * (0.7 + reel.strength * 0.09)
          : G.rng.range(1.5, 2.8);
        if (reel.running) TL.audio.strain();
      }
      const lineFactor = 1 - G.up.line * 0.16;
      if (spaceHeld) {
        const gain = (2.1 + G.up.reel * 0.75) * (reel.stamina <= 0 ? 1.9 : 1);
        reel.dist -= gain * dt;
        reel.tension += (reel.running ? 27 : 8.5) * lineFactor * dt;
        if (reel.tension >= 28 && reel.tension <= 84) {
          reel.stamina -= (11 + G.up.reel * 2.5) * dt;
        }
        if (Math.random() < dt * 9) TL.audio.reelClick();
      } else {
        reel.tension -= 34 * dt;
        if (reel.running) reel.dist += (0.55 + reel.strength * 0.16) * dt;
        reel.stamina = Math.min(reel.maxStamina, reel.stamina + 1.6 * dt);
      }
      reel.tension = TL.clamp(reel.tension, 0, 100);
      reel.dist = Math.min(reel.dist, reel.startDist + 3);
      if (reel.tension >= 99.5) {
        reel.danger += dt;
        G.shake = Math.max(G.shake, 3);
        if (reel.danger > 0.45) {
          TL.audio.snap();
          escapeFish('snapped the line');
          return;
        }
      } else reel.danger = Math.max(0, reel.danger - dt * 2);
      if (reel.tension <= 2 && reel.running) {
        reel.slack += dt;
        if (reel.slack > 2.6) { escapeFish('shook free in the slack'); return; }
      } else reel.slack = Math.max(0, reel.slack - dt);
      const depthNow = cast.depth * TL.clamp(reel.dist / reel.startDist, 0.08, 1);
      cast.baitPos = {
        x: 212 + reel.dist * 26,
        y: TL.depthToY(Math.max(0.7, depthNow)) + Math.sin(G.time * 7) * 4,
      };
      if (reel.dist <= 1.1) landFish();
    }
  }

  function drawTension() {
    const wrap = document.getElementById('tensionWrap');
    const show = G.phase === 'reeling' && G.cast && G.cast.reel;
    wrap.classList.toggle('show', !!show);
    if (show) {
      document.getElementById('tensionFill').style.width = G.cast.reel.tension + '%';
      document.getElementById('staminaFill').style.width =
        Math.max(0, (G.cast.reel.stamina / G.cast.reel.maxStamina) * 100) + '%';
      document.getElementById('tensionLabel').textContent =
        'LINE TENSION ' + Math.round(G.cast.reel.tension) + '% · ' +
        (G.cast.reel.running ? 'IT RUNS — EASE OFF' : 'HOLD SPACE TO REEL') +
        ' · ' + G.cast.reel.dist.toFixed(1) + 'm out';
    }
  }

  function frame(ts) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    if (!G.frozen) update(dt);
    TL.drawScene(ctx, G, G.frozen ? G.time : G.time);
    drawTension();
    panelTimer -= dt;
    if (panelTimer <= 0 || bottomDirty) {
      panelTimer = 0.5;
      TL.renderHUD(G);
      TL.renderSidebar(G);
      if (bottomDirty) { TL.renderBottom(G); bottomDirty = false; }
    }
  }

  // Boot: title, or a staged screenshot state (?shot=1..4).
  const shot = Number(params.get('shot') || 0);
  if (shot >= 1 && shot <= 4) {
    TL.setupShot(G, shot);
  } else {
    G.phase = 'title';
    G.overlay = 'title';
    TL.showOverlay(TL.titleHTML(G));
    startAim();
    G.phase = 'title';
  }
  TL.renderPanels(G);
  bottomDirty = false;
  requestAnimationFrame(frame);

  window.__tideLedger = {
    G, act,
    state() {
      return {
        phase: G.phase, overlay: G.overlay, day: G.day, hour: G.hour,
        money: G.money, caughtToday: G.caughtToday, soldToday: G.soldToday,
        earnedToday: G.earnedToday, basket: G.basket.length,
        basketValue: TL.basketValue(G), escapedToday: G.escapedToday,
        tension: G.cast && G.cast.reel ? G.cast.reel.tension : null,
        running: G.cast && G.cast.reel ? G.cast.reel.running : null,
        depth: G.cast ? G.cast.depth : null,
      };
    },
  };
})();
