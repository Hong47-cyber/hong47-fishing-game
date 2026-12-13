// Hand-drawn canvas art: every fish is built from its species' colours and
// pattern, the fisher leans into the line, and the harbour is layered
// silhouettes in a warm paper-and-teal palette. No images, no emoji.
(function () {
  // A fish facing +x when dir=1. size ~ body length in px / 46.
  TL.drawFish = function (ctx, x, y, size, sp, dir, t, opts) {
    opts = opts || {};
    const L = 46 * size, H = L * (sp.pattern === 'stripe' && sp.rarity >= 5 ? 0.30 : 0.38);
    const wag = Math.sin(t * (opts.struggle ? 14 : 5) + (opts.phase || 0)) * (opts.struggle ? 0.35 : 0.16);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.rotate(opts.tilt || 0);
    if (opts.glow || sp.pattern === 'glow') {
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, L * 0.9);
      g.addColorStop(0, 'rgba(246,217,138,0.35)');
      g.addColorStop(1, 'rgba(246,217,138,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, L * 0.9, 0, Math.PI * 2); ctx.fill();
    }
    // Tail
    ctx.fillStyle = sp.color;
    ctx.beginPath();
    ctx.moveTo(-L * 0.42, 0);
    ctx.quadraticCurveTo(-L * 0.72, -H * 0.75 + wag * H, -L * 0.78, -H * 0.62 + wag * H);
    ctx.quadraticCurveTo(-L * 0.62, wag * H * 0.4, -L * 0.78, H * 0.62 + wag * H);
    ctx.quadraticCurveTo(-L * 0.72, H * 0.75 + wag * H, -L * 0.42, 0);
    ctx.fill();
    // Body
    const grad = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
    grad.addColorStop(0, sp.color);
    grad.addColorStop(0.62, sp.color);
    grad.addColorStop(1, sp.belly);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-L * 0.46, 0);
    ctx.quadraticCurveTo(-L * 0.1, -H * 0.58, L * 0.34, -H * 0.30);
    ctx.quadraticCurveTo(L * 0.52, -H * 0.10, L * 0.52, 0);
    ctx.quadraticCurveTo(L * 0.52, H * 0.14, L * 0.30, H * 0.34);
    ctx.quadraticCurveTo(-L * 0.12, H * 0.56, -L * 0.46, 0);
    ctx.fill();
    // Dorsal fin
    ctx.fillStyle = sp.color;
    ctx.beginPath();
    ctx.moveTo(-L * 0.18, -H * 0.42);
    ctx.quadraticCurveTo(L * 0.02, -H * 0.86, L * 0.20, -H * 0.36);
    ctx.quadraticCurveTo(0, -H * 0.30, -L * 0.18, -H * 0.42);
    ctx.fill();
    // Pattern
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-L * 0.46, 0);
    ctx.quadraticCurveTo(-L * 0.1, -H * 0.58, L * 0.34, -H * 0.30);
    ctx.quadraticCurveTo(L * 0.52, 0, L * 0.30, H * 0.34);
    ctx.quadraticCurveTo(-L * 0.12, H * 0.56, -L * 0.46, 0);
    ctx.clip();
    ctx.fillStyle = 'rgba(30,34,38,0.28)';
    if (sp.pattern === 'bars') {
      for (let i = 0; i < 4; i++) ctx.fillRect(-L * 0.30 + i * L * 0.18, -H / 2, L * 0.07, H);
    } else if (sp.pattern === 'stripe') {
      ctx.fillRect(-L / 2, -H * 0.10, L, H * 0.20);
    } else if (sp.pattern === 'spots') {
      for (let i = 0; i < 9; i++) {
        const sx = -L * 0.34 + (i % 5) * L * 0.17, sy = (i < 5 ? -1 : 1) * H * 0.20;
        ctx.beginPath(); ctx.arc(sx, sy, H * 0.10, 0, Math.PI * 2); ctx.fill();
      }
    } else if (sp.pattern === 'glow') {
      ctx.fillStyle = 'rgba(246,217,138,0.95)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(-L * 0.30 + i * L * 0.16, H * 0.12, Math.max(1.6, H * 0.09), 0, Math.PI * 2);
        ctx.fill();
      }
      // Lure stalk
      ctx.strokeStyle = sp.color; ctx.lineWidth = Math.max(1.4, size * 1.6);
      ctx.beginPath();
      ctx.moveTo(L * 0.36, -H * 0.34);
      ctx.quadraticCurveTo(L * 0.52, -H * 0.95, L * 0.66, -H * 0.72);
      ctx.stroke();
      ctx.fillStyle = '#f6d98a';
      ctx.beginPath(); ctx.arc(L * 0.66, -H * 0.72, Math.max(2.4, H * 0.14), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // Gill + eye + mouth
    ctx.strokeStyle = 'rgba(30,34,38,0.35)';
    ctx.lineWidth = Math.max(1, size * 1.2);
    ctx.beginPath(); ctx.arc(L * 0.26, 0, H * 0.30, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = '#1d2429';
    ctx.beginPath(); ctx.arc(L * 0.38, -H * 0.12, Math.max(1.8, H * 0.09), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(L * 0.40, -H * 0.16, Math.max(0.8, H * 0.035), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(30,34,38,0.5)';
    ctx.beginPath();
    ctx.moveTo(L * 0.50, H * 0.06);
    ctx.quadraticCurveTo(L * 0.44, H * 0.12, L * 0.38, H * 0.08);
    ctx.stroke();
    // Pectoral fin
    ctx.fillStyle = sp.color;
    ctx.beginPath();
    ctx.moveTo(L * 0.10, H * 0.16);
    ctx.quadraticCurveTo(-L * 0.06, H * 0.52 + wag * H * 0.3, L * 0.02, H * 0.20);
    ctx.fill();
    ctx.restore();
  };

  // The fisher on the pier; lean and rod bend follow line tension.
  TL.drawFisher = function (ctx, x, y, t, tension, charging) {
    const lean = tension * 0.10 + (charging ? -0.06 : 0) + Math.sin(t * 1.6) * 0.012;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean);
    // Legs + boots
    ctx.strokeStyle = '#3d4a52'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(-7, -2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(10, -2); ctx.stroke();
    ctx.fillStyle = '#26313a';
    ctx.fillRect(-13, -5, 13, 5); ctx.fillRect(5, -5, 14, 5);
    // Coat
    ctx.fillStyle = '#b4552d';
    ctx.beginPath();
    ctx.moveTo(-11, -72); ctx.quadraticCurveTo(2, -80, 12, -70);
    ctx.lineTo(15, -32); ctx.quadraticCurveTo(0, -26, -13, -32);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#96431f'; ctx.fillRect(-12, -44, 26, 5);
    // Head + hat
    ctx.fillStyle = '#e0ac7e';
    ctx.beginPath(); ctx.arc(3, -84, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath(); ctx.ellipse(3, -90, 17, 5, -0.06, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(3, -91, 10, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#7a4a21'; ctx.fillRect(-7, -93, 20, 4);
    // Arms to the rod grip
    ctx.strokeStyle = '#a34c26'; ctx.lineWidth = 6.5;
    ctx.beginPath(); ctx.moveTo(6, -66); ctx.quadraticCurveTo(22, -58, 34, -50); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2, -60); ctx.quadraticCurveTo(16, -48, 27, -42); ctx.stroke();
    ctx.fillStyle = '#e0ac7e';
    ctx.beginPath(); ctx.arc(34, -50, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Rod: grip to tip, bending with tension. Returns the tip position.
    const gripX = x + 34 + lean * 40, gripY = y - 50;
    const tipX = gripX + 118 - tension * 26, tipY = gripY - 74 + tension * 34 + (charging ? 16 : 0);
    ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gripX - 14, gripY + 8);
    ctx.quadraticCurveTo(gripX + 62, gripY - 52 + tension * 10, tipX, tipY);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(90,61,34,0.7)'; ctx.lineWidth = 1.6;
    for (let i = 1; i <= 3; i++) {
      const px = gripX + (tipX - gripX) * (i / 3.4);
      const py = gripY + (tipY - gripY) * (i / 3.4) - 8;
      ctx.beginPath(); ctx.arc(px, py + 4, 3.2, 0, Math.PI * 2); ctx.stroke();
    }
    // Reel drum
    ctx.fillStyle = '#8a8f94';
    ctx.beginPath(); ctx.arc(gripX + 4, gripY + 7, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#565d63';
    ctx.beginPath(); ctx.arc(gripX + 4, gripY + 7, 2.6, 0, Math.PI * 2); ctx.fill();
    return { x: tipX, y: tipY };
  };

  TL.roundRect = function (ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
})();
