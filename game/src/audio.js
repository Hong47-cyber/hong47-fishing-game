// All sound is synthesised with WebAudio — no audio files, no network.
// A soft wave bed, cast whoosh, splashes, the bite bell, reel clicks,
// coin chimes and a little catch arpeggio.
(function () {
  let ctx = null, master = null, waveNodes = null;
  const A = TL.audio = { muted: false };

  A.ensure = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = A.muted ? 0 : 0.5;
    master.connect(ctx.destination);
    A.startWaves();
  };
  A.setMuted = function (muted) {
    A.muted = muted;
    if (master) master.gain.value = muted ? 0 : 0.5;
  };

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ctx) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, filterFreq, delay, sweepTo) {
    if (!ctx) return;
    const t0 = ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(filterFreq || 800, t0);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(t0);
  }

  A.startWaves = function () {
    if (!ctx || waveNodes) return;
    const len = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {           // brownish noise = surf
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    const gain = ctx.createGain(); gain.gain.value = 0.05;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain); lfoGain.connect(gain.gain);
    src.connect(filter); filter.connect(gain); gain.connect(master);
    src.start(); lfo.start();
    waveNodes = { src, lfo };
  };

  A.cast = () => { noise(0.35, 0.10, 500, 0, 1800); };
  A.splash = (big) => { noise(big ? 0.5 : 0.28, big ? 0.22 : 0.13, 900, 0, 300); };
  A.nibble = () => { tone(660, 0.07, 'sine', 0.05); };
  A.bite = () => { tone(1180, 0.16, 'triangle', 0.16); tone(1560, 0.22, 'triangle', 0.14, null, 0.09); };
  A.hook = () => { tone(320, 0.12, 'square', 0.06, 520); noise(0.2, 0.12, 1200, 0, 400); };
  A.reelClick = () => { tone(1900, 0.025, 'square', 0.018); };
  A.strain = () => { tone(140, 0.18, 'sawtooth', 0.035, 110); };
  A.snap = () => { noise(0.12, 0.2, 2600, 0, 500); tone(880, 0.25, 'sine', 0.1, 220); };
  A.escape = () => { noise(0.4, 0.14, 700, 0, 1600); };
  A.caught = (rare) => {
    const base = rare >= 4 ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
    base.forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, null, i * 0.09));
    A.splash(true);
  };
  A.coin = () => { tone(1568, 0.09, 'square', 0.05); tone(2093, 0.16, 'square', 0.05, null, 0.07); };
  A.buy = () => { tone(784, 0.1, 'triangle', 0.1); tone(1046, 0.14, 'triangle', 0.1, null, 0.08); };
  A.denied = () => { tone(196, 0.16, 'square', 0.06, 147); };
  A.bell = () => { tone(880, 0.5, 'sine', 0.1); tone(1318, 0.4, 'sine', 0.05, null, 0.02); };
})();
