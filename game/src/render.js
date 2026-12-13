// The harbour cross-section: sky, pier, surface, four labelled depth zones,
// kelp and reef, ambient fish, and the line — always visible from rod tip
// to whatever is on the end of it. Canvas is 900x580.
(function () {
  TL.SURFACE_Y = 150;
  TL.FLOOR_Y = 542;
  TL.depthToY = (depth) => TL.SURFACE_Y + (depth / 45) * (TL.FLOOR_Y - TL.SURFACE_Y);
  TL.yToDepth = (y) => ((y - TL.SURFACE_Y) / (TL.FLOOR_Y - TL.SURFACE_Y)) * 45;

  function skyAndHarbour(ctx, G, t) {
    const dayT = (G.hour - 6) / 12;                       // 0 dawn .. 1 dusk
    const warm = 1 - Math.abs(dayT - 0.5) * 1.2;
    const grad = ctx.createLinearGradient(0, 0, 0, TL.SURFACE_Y);
    grad.addColorStop(0, G.weather.sky[0]);
    grad.addColorStop(1, G.weather.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, TL.SURFACE_Y);
    // Sun travelling the arc
    const sunX = 180 + dayT * 620, sunY = 118 - Math.sin(dayT * Math.PI) * 82;
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90);
    glow.addColorStop(0, 'rgba(255,236,180,0.85)');
    glow.addColorStop(1, 'rgba(255,236,180,0)');
    ctx.fillStyle = glow; ctx.fillRect(sunX - 95, sunY - 95, 190, 190);
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(sunX, sunY, 21, 0, Math.PI * 2); ctx.fill();
    // Clouds
    ctx.fillStyle = 'rgba(255,250,238,0.75)';
    for (let i = 0; i < 5; i++) {
      const cx = ((i * 213 + t * (4 + i)) % 1020) - 60, cy = 26 + (i % 3) * 24;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 30, cy + 4, 34, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 32, cy + 5, 30, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Headland + lighthouse on the right
    ctx.fillStyle = '#8a7a5c';
    ctx.beginPath();
    ctx.moveTo(700, TL.SURFACE_Y);
    ctx.quadraticCurveTo(790, 74, 900, 96);
    ctx.lineTo(900, TL.SURFACE_Y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6f6249';
    ctx.beginPath();
    ctx.moveTo(760, TL.SURFACE_Y);
    ctx.quadraticCurveTo(830, 96, 900, 112);
    ctx.lineTo(900, TL.SURFACE_Y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4ead2'; ctx.fillRect(812, 40, 17, 58);
    ctx.fillStyle = '#b4552d';
    ctx.fillRect(812, 56, 17, 10); ctx.fillRect(812, 76, 17, 10);
    ctx.fillRect(808, 32, 25, 9);
    ctx.fillStyle = G.hour > 16.5 ? '#ffe9a8' : '#e8dcc0';
    ctx.fillRect(815, 35, 11, 6);
    if (G.hour > 16.5) {                                  // lamp beam at dusk
      ctx.fillStyle = 'rgba(255,233,168,0.16)';
      ctx.beginPath();
      ctx.moveTo(812, 38); ctx.lineTo(560, 96); ctx.lineTo(580, 132);
      ctx.closePath(); ctx.fill();
    }
    // Distant boat
    const boatX = 470 + Math.sin(t * 0.14) * 60, boatY = TL.SURFACE_Y - 8 + Math.sin(t * 1.3) * 2;
    ctx.fillStyle = '#5d4a33';
    ctx.beginPath();
    ctx.moveTo(boatX - 26, boatY); ctx.lineTo(boatX + 26, boatY);
    ctx.lineTo(boatX + 17, boatY + 9); ctx.lineTo(boatX - 17, boatY + 9);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5d4a33'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(boatX, boatY); ctx.lineTo(boatX, boatY - 34); ctx.stroke();
    ctx.fillStyle = 'rgba(250,243,224,0.95)';
    ctx.beginPath();
    ctx.moveTo(boatX + 2, boatY - 33); ctx.lineTo(boatX + 2, boatY - 4);
    ctx.lineTo(boatX + 20, boatY - 4); ctx.closePath(); ctx.fill();
    // Gulls
    ctx.strokeStyle = 'rgba(70,64,54,0.8)'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const gx = ((i * 260 + t * 17) % 980) - 40;
      const gy = 44 + i * 15 + Math.sin(t * 2 + i * 2) * 5;
      const flap = Math.sin(t * 6 + i * 1.7) * 4;
      ctx.beginPath();
      ctx.moveTo(gx - 9, gy + flap);
      ctx.quadraticCurveTo(gx - 3, gy - 3, gx, gy);
      ctx.quadraticCurveTo(gx + 3, gy - 3, gx + 9, gy + flap);
      ctx.stroke();
    }
    if (G.weather.id === 'rain') {
      ctx.strokeStyle = 'rgba(240,244,240,0.4)'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 70; i++) {
        const rx = (i * 137 + t * 260) % 900, ry = (i * 89 + t * 420) % 560;
        ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 13);
      }
      ctx.stroke();
    }
    if (G.weather.id === 'fog') {
      ctx.fillStyle = 'rgba(238,234,220,0.34)';
      ctx.fillRect(0, 30, 900, 120);
      ctx.fillStyle = 'rgba(238,234,220,0.22)';
      ctx.fillRect(0, TL.SURFACE_Y, 900, 90);
    }
    void warm;
  }

  function water(ctx, G, t) {
    const grad = ctx.createLinearGradient(0, TL.SURFACE_Y, 0, 580);
    grad.addColorStop(0, '#3f9a8c');
    grad.addColorStop(0.30, '#2b7d7d');
    grad.addColorStop(0.62, '#1d5a6b');
    grad.addColorStop(1, '#123a52');
    ctx.fillStyle = grad;
    ctx.fillRect(0, TL.SURFACE_Y, 900, 580 - TL.SURFACE_Y);
    // Zone tints + boundary dashes + labels
    ctx.font = '700 12px Georgia, serif';
    TL.ZONES.forEach((zone, i) => {
      const y0 = TL.depthToY(zone.from), y1 = TL.depthToY(zone.to);
      ctx.fillStyle = zone.tint;
      ctx.fillRect(0, y0, 900, y1 - y0);
      if (i > 0) {
        ctx.strokeStyle = 'rgba(240,248,240,0.28)';
        ctx.setLineDash([7, 7]); ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(196, y0); ctx.lineTo(900, y0); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = 'rgba(244,250,244,0.88)';
      ctx.fillText(zone.name.toUpperCase() + '  ' + zone.from + '–' + zone.to + 'm', 204, y0 + 17);
    });
    // Light rays
    ctx.fillStyle = 'rgba(255,240,190,0.07)';
    for (let i = 0; i < 5; i++) {
      const rx = 300 + i * 130 + Math.sin(t * 0.3 + i) * 16;
      ctx.beginPath();
      ctx.moveTo(rx, TL.SURFACE_Y);
      ctx.lineTo(rx + 42, TL.SURFACE_Y);
      ctx.lineTo(rx - 40, TL.depthToY(26));
      ctx.lineTo(rx - 96, TL.depthToY(26));
      ctx.closePath(); ctx.fill();
    }
    // Surface waves
    ctx.strokeStyle = 'rgba(250,252,244,0.75)'; ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let x = 0; x <= 900; x += 10) {
      const y = TL.SURFACE_Y + Math.sin(x * 0.045 + t * 2.6) * 2.6 +
        Math.sin(x * 0.013 - t * 1.4) * 2.0;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(250,252,244,0.30)';
    ctx.beginPath();
    for (let x = 0; x <= 900; x += 12) {
      const y = TL.SURFACE_Y + 9 + Math.sin(x * 0.05 - t * 2.0) * 2.2;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Bubbles rising from the reef
    ctx.fillStyle = 'rgba(235,250,248,0.5)';
    for (let i = 0; i < 34; i++) {
      const bx = 250 + ((i * 173) % 620) + Math.sin(t * 1.7 + i) * 5;
      const by = TL.FLOOR_Y - ((t * (14 + (i % 5) * 5) + i * 61) % 360);
      ctx.beginPath(); ctx.arc(bx, by, 1.4 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
    // Sea floor, rocks, kelp, coral
    ctx.fillStyle = '#c9b183';
    ctx.beginPath();
    ctx.moveTo(0, 580); ctx.lineTo(0, TL.FLOOR_Y + 14);
    for (let x = 0; x <= 900; x += 60) {
      ctx.quadraticCurveTo(x + 30, TL.FLOOR_Y + 2 + Math.sin(x * 0.4) * 6, x + 60, TL.FLOOR_Y + 12);
    }
    ctx.lineTo(900, 580); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7d7466';
    [[300, 548, 44, 20], [560, 552, 58, 24], [760, 546, 40, 18], [430, 556, 30, 14]].forEach((r) => {
      ctx.beginPath(); ctx.ellipse(r[0], r[1], r[2], r[3], 0, Math.PI, 0); ctx.fill();
    });
    for (let i = 0; i < 9; i++) {                          // kelp strands
      const kx = 330 + i * 66 + (i % 3) * 14;
      const sway = Math.sin(t * 0.9 + i * 1.3) * 12;
      ctx.strokeStyle = i % 2 ? '#2f6e4a' : '#3c8455';
      ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(kx, TL.FLOOR_Y + 12);
      ctx.quadraticCurveTo(kx + sway * 0.4, TL.depthToY(24), kx + sway, TL.depthToY(14 + (i % 3) * 2.5));
      ctx.stroke();
      ctx.fillStyle = 'rgba(76,150,92,0.85)';
      for (let j = 0; j < 4; j++) {
        const ly = TL.FLOOR_Y - 30 - j * 52;
        ctx.beginPath();
        ctx.ellipse(kx + sway * (j / 5) + (j % 2 ? 9 : -9), ly, 11, 4.5, j % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const coralCols = ['#d97b5a', '#c95d63', '#e0a458', '#b86a8a'];
    for (let i = 0; i < 12; i++) {
      const cx = 280 + i * 54 + (i % 4) * 9, cy = TL.FLOOR_Y + 10;
      ctx.strokeStyle = coralCols[i % 4]; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy); ctx.lineTo(cx - 7, cy - 20 - (i % 3) * 6);
      ctx.moveTo(cx, cy); ctx.lineTo(cx + 2, cy - 28 - (i % 4) * 5);
      ctx.moveTo(cx, cy); ctx.lineTo(cx + 10, cy - 17 - (i % 2) * 7);
      ctx.stroke();
      ctx.fillStyle = coralCols[(i + 1) % 4];
      ctx.beginPath(); ctx.arc(cx + 2, cy - 30 - (i % 4) * 5, 4, 0, Math.PI * 2); ctx.fill();
    }
    // Starfish + shells on the sand
    ctx.fillStyle = '#d98a4a';
    [[380, 566], [660, 570], [820, 564]].forEach((p) => {
      ctx.save(); ctx.translate(p[0], p[1]);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2, r = i % 2 ? 4 : 10;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    });
  }

  function pier(ctx, G, t) {
    // Posts into the water
    ctx.fillStyle = '#4c3a26';
    [26, 92, 158].forEach((x) => ctx.fillRect(x, TL.SURFACE_Y - 6, 13, 392));
    ctx.fillStyle = 'rgba(40,30,20,0.35)';
    [26, 92, 158].forEach((x) => ctx.fillRect(x, TL.SURFACE_Y + 60, 13, 332));
    ctx.strokeStyle = 'rgba(40,30,20,0.5)'; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(32, TL.SURFACE_Y + 70); ctx.lineTo(164, TL.SURFACE_Y + 210);
    ctx.moveTo(164, TL.SURFACE_Y + 70); ctx.lineTo(32, TL.SURFACE_Y + 210);
    ctx.stroke();
    // Deck planks
    ctx.fillStyle = '#8a6844';
    ctx.fillRect(0, TL.SURFACE_Y - 16, 196, 13);
    ctx.fillStyle = '#75552f';
    for (let x = 6; x < 196; x += 24) ctx.fillRect(x, TL.SURFACE_Y - 16, 3, 13);
    ctx.fillStyle = '#9a774e';
    ctx.fillRect(0, TL.SURFACE_Y - 19, 196, 4);
    // Crates, basket, lantern post, gull
    ctx.fillStyle = '#a97e4f'; ctx.fillRect(8, TL.SURFACE_Y - 52, 42, 34);
    ctx.strokeStyle = '#7d5a33'; ctx.lineWidth = 3;
    ctx.strokeRect(8, TL.SURFACE_Y - 52, 42, 34);
    ctx.beginPath();
    ctx.moveTo(8, TL.SURFACE_Y - 52); ctx.lineTo(50, TL.SURFACE_Y - 18);
    ctx.moveTo(50, TL.SURFACE_Y - 52); ctx.lineTo(8, TL.SURFACE_Y - 18);
    ctx.stroke();
    ctx.fillStyle = '#b98d54';
    ctx.beginPath();
    ctx.moveTo(58, TL.SURFACE_Y - 18); ctx.lineTo(64, TL.SURFACE_Y - 44);
    ctx.lineTo(96, TL.SURFACE_Y - 44); ctx.lineTo(102, TL.SURFACE_Y - 18);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8a683a'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(60, TL.SURFACE_Y - 26 - i * 7);
      ctx.lineTo(100, TL.SURFACE_Y - 26 - i * 7);
      ctx.stroke();
    }
    if (G.basket.length) {                                 // fish tails in basket
      ctx.fillStyle = '#7fa8a0';
      for (let i = 0; i < Math.min(4, G.basket.length); i++) {
        const fx = 68 + i * 9, fy = TL.SURFACE_Y - 46 + Math.sin(t * 7 + i * 2) * 2;
        ctx.beginPath();
        ctx.moveTo(fx, fy); ctx.lineTo(fx - 5, fy - 10); ctx.lineTo(fx + 5, fy - 10);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.fillStyle = '#4c3a26'; ctx.fillRect(178, TL.SURFACE_Y - 96, 6, 80);
    ctx.fillStyle = G.hour > 15.5 || G.up.lantern > 0 ? '#ffd98a' : '#cbb98f';
    ctx.fillRect(172, TL.SURFACE_Y - 104, 18, 20);
    ctx.strokeStyle = '#4c3a26'; ctx.lineWidth = 2.4;
    ctx.strokeRect(172, TL.SURFACE_Y - 104, 18, 20);
    if (G.hour > 15.5) {
      const g = ctx.createRadialGradient(181, TL.SURFACE_Y - 94, 3, 181, TL.SURFACE_Y - 94, 70);
      g.addColorStop(0, 'rgba(255,217,138,0.4)'); g.addColorStop(1, 'rgba(255,217,138,0)');
      ctx.fillStyle = g; ctx.fillRect(105, TL.SURFACE_Y - 170, 160, 160);
    }
    // Gull on a post
    const gy = TL.SURFACE_Y - 62 + Math.sin(t * 2.2) * 1.4;
    ctx.fillStyle = '#f2eee2';
    ctx.beginPath(); ctx.ellipse(30, gy, 13, 8, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(41, gy - 7, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d98a2e';
    ctx.beginPath();
    ctx.moveTo(46, gy - 7); ctx.lineTo(55, gy - 5); ctx.lineTo(46, gy - 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9c2ae';
    ctx.beginPath(); ctx.ellipse(27, gy - 2, 10, 5, -0.3, 0, Math.PI * 2); ctx.fill();
  }

  TL.drawScene = function (ctx, G, t) {
    ctx.save();
    if (G.shake > 0) {
      ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
    }
    skyAndHarbour(ctx, G, t);
    water(ctx, G, t);
    // Ambient fish
    for (const f of G.ambient) {
      const sp = TL.speciesById(f.spId);
      const y = TL.depthToY(f.depth) + Math.sin(t * 1.8 + f.phase) * 4;
      ctx.globalAlpha = f.depth > 30 ? 0.82 : 0.95;
      TL.drawFish(ctx, f.x, y, f.size, sp, f.dir, t, { phase: f.phase });
      ctx.globalAlpha = 1;
    }
    pier(ctx, G, t);
    const cast = G.cast;
    const tension = cast && cast.reel ? cast.reel.tension / 100 : 0;
    const tip = TL.drawFisher(ctx, 118, TL.SURFACE_Y - 18, t, tension,
      !!(cast && cast.charging));
    G.rodTip = tip;

    if (cast) {
      // Aim preview: dotted arc to the target splash point
      if (G.phase === 'aim' && cast.charging) {
        ctx.fillStyle = 'rgba(255,250,230,0.9)';
        for (let i = 1; i <= 12; i++) {
          const p = i / 12;
          const x = TL.lerp(tip.x, cast.targetX, p);
          const y = TL.lerp(tip.y, TL.SURFACE_Y, p) - Math.sin(p * Math.PI) * 90;
          ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.strokeStyle = 'rgba(255,250,230,0.9)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cast.targetX, TL.SURFACE_Y, 12 + Math.sin(t * 6) * 3, 0, Math.PI * 2); ctx.stroke();
        // Power bar
        ctx.fillStyle = 'rgba(38,44,40,0.72)';
        TL.roundRect(ctx, 96, 36, 190, 26, 8); ctx.fill();
        ctx.fillStyle = cast.power > 86 ? '#d95f43' : '#e8b84b';
        TL.roundRect(ctx, 101, 41, 180 * (cast.power / 100), 16, 6); ctx.fill();
        ctx.fillStyle = '#fff8e6'; ctx.font = '700 13px Georgia, serif';
        ctx.fillText('CAST POWER ' + Math.round(cast.power) + '%', 112, 54);
      }
      const bait = cast.baitPos;
      if (bait) {
        // The line: rod tip to bait/fish, sagging when slack, taut under load
        const slack = cast.reel ? (1 - tension) * 26 : 30;
        ctx.strokeStyle = tension > 0.82 ? '#f2e3c8' : 'rgba(246,242,226,0.92)';
        ctx.lineWidth = tension > 0.6 ? 2.4 : 1.8;
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.quadraticCurveTo((tip.x + bait.x) / 2, Math.min(tip.y, bait.y) + slack, bait.x, bait.y);
        ctx.stroke();
        if (G.phase === 'flying') {
          ctx.fillStyle = '#d95f43';
          ctx.beginPath(); ctx.arc(bait.x, bait.y, 6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff6e0';
          ctx.beginPath(); ctx.arc(bait.x, bait.y - 3, 4.4, Math.PI, 0); ctx.fill();
        } else if (!cast.reel) {
          // Bobber on the surface, bait below
          const bobY = TL.SURFACE_Y + Math.sin(t * 3) * 2 + (cast.nibbleDip || 0);
          ctx.strokeStyle = 'rgba(246,242,226,0.55)'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(bait.x, bobY); ctx.lineTo(bait.x, bait.y); ctx.stroke();
          ctx.fillStyle = '#d95f43';
          ctx.beginPath(); ctx.arc(bait.x, bobY, 7, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff6e0';
          ctx.beginPath(); ctx.arc(bait.x, bobY - 3.4, 5.4, Math.PI, 0); ctx.fill();
          ctx.strokeStyle = 'rgba(250,252,244,0.55)'; ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(bait.x, TL.SURFACE_Y + 3, 16 + Math.sin(t * 2.4) * 4, 4.5, 0, 0, Math.PI * 2);
          ctx.stroke();
          // Bait morsel + depth tag
          ctx.fillStyle = '#e8b84b';
          ctx.beginPath(); ctx.arc(bait.x, bait.y, 4.6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(24,38,44,0.78)';
          TL.roundRect(ctx, bait.x + 12, bait.y - 12, 86, 24, 7); ctx.fill();
          ctx.fillStyle = '#fff6e0'; ctx.font = '700 13px Georgia, serif';
          ctx.fillText(cast.depth.toFixed(0) + 'm · ' + TL.zoneAtDepth(cast.depth).name, bait.x + 19, bait.y + 4);
        }
      }
      // The interested fish circling the bait
      if (cast.interested && !cast.reel) {
        const it = cast.interested, sp = TL.speciesById(it.spId);
        TL.drawFish(ctx, it.x, it.y, it.size, sp, it.dir, t, { phase: 1.3 });
        if (cast.nibbles > 0 && G.phase === 'waiting') {
          ctx.fillStyle = 'rgba(255,246,224,0.95)';
          ctx.font = '700 20px Georgia, serif';
          ctx.fillText('…', it.x + 22, it.y - 22);
        }
      }
      // Fish on the line, fighting
      if (cast.reel && cast.fish) {
        const fx = bait.x, fy = bait.y;
        if (cast.fish.junk) {
          ctx.save();
          ctx.translate(fx, fy);
          ctx.rotate(Math.sin(t * 5) * 0.3);
          ctx.fillStyle = '#6d5636';
          ctx.beginPath();
          ctx.moveTo(-8, -26); ctx.lineTo(8, -26); ctx.lineTo(8, 4);
          ctx.quadraticCurveTo(26, 8, 28, 16); ctx.lineTo(-8, 16);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#54401f'; ctx.fillRect(-10, 14, 40, 6);
          ctx.restore();
        } else {
          TL.drawFish(ctx, fx, fy, cast.fishSize, TL.speciesById(cast.fish.spId), -1, t,
            { struggle: true, tilt: Math.sin(t * 9) * 0.22 });
        }
        ctx.fillStyle = 'rgba(24,38,44,0.82)';
        const label = cast.fish.junk ? cast.fish.name
          : TL.speciesById(cast.fish.spId).name + '  ' + cast.fish.kg.toFixed(1) + ' kg';
        ctx.font = '700 15px Georgia, serif';
        const w = ctx.measureText(label).width + 22;
        TL.roundRect(ctx, TL.clamp(fx - w / 2, 200, 900 - w - 6), fy - 58, w, 27, 8); ctx.fill();
        ctx.fillStyle = '#ffe9a8';
        ctx.fillText(label, TL.clamp(fx - w / 2, 200, 900 - w - 6) + 11, fy - 40);
        if (cast.reel.running) {
          ctx.fillStyle = '#d95f43'; ctx.font = '700 19px Georgia, serif';
          ctx.fillText('IT RUNS — EASE OFF!', TL.clamp(fx - 92, 210, 680), fy + 52);
        }
      }
      if (G.phase === 'bite') {
        ctx.fillStyle = '#d95f43';
        ctx.font = '700 54px Georgia, serif';
        const bx = bait ? bait.x : 520;
        ctx.fillText('!', bx - 8, TL.SURFACE_Y - 34 + Math.sin(t * 16) * 4);
        ctx.fillStyle = 'rgba(24,38,44,0.85)';
        TL.roundRect(ctx, bx - 86, TL.SURFACE_Y - 118, 172, 30, 9); ctx.fill();
        ctx.fillStyle = '#fff6e0'; ctx.font = '700 16px Georgia, serif';
        ctx.fillText('SPACE — STRIKE!', bx - 66, TL.SURFACE_Y - 98);
      }
    }
    // Particles + floating text
    for (const p of G.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = '700 19px Georgia, serif';
    for (const f of G.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.strokeStyle = 'rgba(24,38,44,0.65)'; ctx.lineWidth = 3;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  };
})();
