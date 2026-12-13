// Seeded randomness: the same seed always deals the same week of weather,
// market moods, buyer orders and fish, so a run can be replayed or shared.
window.TL = window.TL || {};

TL.hashSeed = function (text) {
  let h = 2166136261 >>> 0;
  const s = String(text || 'tide-ledger');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

TL.makeRng = function (seedText) {
  let a = TL.hashSeed(seedText) || 1;
  function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    chance(p) { return next() < p; },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    // Weighted pick: items carry a numeric weight from the callback.
    weighted(list, weightOf) {
      let total = 0;
      for (const item of list) total += Math.max(0, weightOf(item));
      if (total <= 0) return list[0];
      let roll = next() * total;
      for (const item of list) {
        roll -= Math.max(0, weightOf(item));
        if (roll <= 0) return item;
      }
      return list[list.length - 1];
    },
    shuffle(list) {
      const out = list.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
};

TL.clamp = function (v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; };
TL.lerp = function (a, b, t) { return a + (b - a) * t; };
TL.fmtCoins = function (n) { return Math.round(n).toLocaleString('en-US') + 'c'; };
TL.fmtKg = function (n) { return n.toFixed(1) + ' kg'; };
TL.fmtClock = function (hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
};
