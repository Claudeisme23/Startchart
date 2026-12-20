/* Starchart sound: every effect and the music are synthesized live with Web Audio (no audio files, no licenses). */
(function () {
  const PREF = 'starchart.audio.v1';
  const pref = Object.assign({ sfx: true, music: true }, (() => { try { return JSON.parse(localStorage.getItem(PREF) || '{}') || {}; } catch (e) { return {}; } })());
  let ctx = null, master, sfxBus, musicBus, musicOn = false, musicTimer = null, nextBar = 0, bar = 0;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    const comp = ctx.createDynamicsCompressor(); comp.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = pref.sfx ? 0.55 : 0; sfxBus.connect(comp);
    musicBus = ctx.createGain(); musicBus.gain.value = pref.music ? 0.22 : 0; musicBus.connect(comp);
    return ctx;
  }
  function tone({ f = 440, f2 = null, type = 'square', dur = 0.12, vol = 0.3, at = 0, attack = 0.005, bus = null, q = null }) {
    if (!ensure()) return;
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = g;
    if (q) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = q; g.connect(fl); out = fl; }
    o.connect(g); out.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise({ dur = 0.08, vol = 0.2, at = 0, hp = 1500 }) {
    if (!ensure()) return;
    const t = ctx.currentTime + at, len = Math.ceil(ctx.sampleRate * dur), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ctx.createBufferSource(); s.buffer = b; const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = ctx.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t);
  }
  const N = m => 440 * Math.pow(2, (m - 69) / 12);
  const S = {
    select() { tone({ f: 880, f2: 1320, type: 'square', dur: 0.05, vol: 0.12 }); },
    deselect() { tone({ f: 990, f2: 660, type: 'square', dur: 0.05, vol: 0.1 }); },
    deal(i = 0) { noise({ dur: 0.04, vol: 0.18, at: i * 0.04, hp: 2500 }); tone({ f: 300, f2: 180, type: 'triangle', dur: 0.05, vol: 0.12, at: i * 0.04 }); },
    button() { tone({ f: 520, f2: 780, type: 'square', dur: 0.06, vol: 0.14 }); },
    chip(step = 0) { const m = 72 + Math.min(step, 14) * 2; tone({ f: N(m), type: 'square', dur: 0.09, vol: 0.16 }); tone({ f: N(m + 12), type: 'triangle', dur: 0.12, vol: 0.08 }); },
    glow(step = 0) { tone({ f: N(60 + step * 2), f2: N(84 + step * 2), type: 'sawtooth', dur: 0.16, vol: 0.14, q: 3000 }); },
    times() { tone({ f: N(48), f2: N(96), type: 'sawtooth', dur: 0.3, vol: 0.18, q: 4000 }); noise({ dur: 0.2, vol: 0.1, hp: 4000 }); },
    total(big) { [0, 4, 7, 12].forEach((s, i) => tone({ f: N(67 + s), type: 'square', dur: 0.25, vol: 0.12, at: i * 0.05 })); if (big) noise({ dur: 0.4, vol: 0.2, hp: 800 }); },
    cloud() { noise({ dur: 0.25, vol: 0.18, hp: 600 }); tone({ f: 400, f2: 200, type: 'triangle', dur: 0.2, vol: 0.1 }); },
    buy() { tone({ f: N(84), type: 'square', dur: 0.07, vol: 0.14 }); tone({ f: N(91), type: 'square', dur: 0.14, vol: 0.14, at: 0.07 }); },
    deny() { tone({ f: 200, f2: 120, type: 'square', dur: 0.15, vol: 0.14 }); },
    win() { [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone({ f: N(60 + s), type: 'square', dur: 0.18, vol: 0.13, at: i * 0.08 })); },
    lose() { [12, 7, 3, 0].forEach((s, i) => tone({ f: N(55 + s), type: 'triangle', dur: 0.35, vol: 0.16, at: i * 0.18 })); },
    chart() { [0, 7, 12, 19, 24].forEach((x, i) => tone({ f: N(72 + x), type: 'triangle', dur: 0.3, vol: 0.12, at: i * 0.05 })); noise({ dur: 0.3, vol: 0.06, hp: 6000 }); },
    eclipse() { tone({ f: 80, f2: 40, type: 'sawtooth', dur: 1.2, vol: 0.2, q: 600 }); },
    whoosh() { noise({ dur: 1.6, vol: 0.12, hp: 300 }); tone({ f: 110, f2: 55, type: 'sawtooth', dur: 1.8, vol: 0.1, q: 500 }); },
    beam() { tone({ f: 220, f2: 880, type: 'sawtooth', dur: 0.9, vol: 0.12, q: 2500 }); tone({ f: N(64), type: 'triangle', dur: 1.2, vol: 0.08, at: 0.2 }); },
    boom() { tone({ f: 90, f2: 30, type: 'sine', dur: 0.9, vol: 0.4 }); noise({ dur: 0.5, vol: 0.18, hp: 200 }); [0, 7, 12, 16, 19].forEach((x, i) => tone({ f: N(60 + x), type: 'square', dur: 0.9, vol: 0.07, at: 0.05 + i * 0.03 })); }
  };
  // ---- Music: slow cosmic lounge loop, 4 chords, pad + arpeggio + soft kick ----
  const BPM = 84, BEAT = 60 / BPM;
  const CHORDS = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]]; // Am7 Fmaj7 G7 Em7
  // Mood tracks: each screen mood gets its own progression, arpeggio and colour.
  const TRACKS = {
    calm: { ch: CHORDS, arp: [0, 1, 2, 3, 2, 1, 2, 3], cut: 900, kick: true },
    midnight: { ch: [[52, 55, 59, 62], [48, 52, 55, 59], [50, 53, 57, 60], [47, 50, 54, 57]], arp: [0, 2, 1, 3, 0, 2, 3, 2], cut: 700, kick: true },
    shop: { ch: [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [67, 71, 74, 77]], arp: [0, 2, 3, 2, 1, 2, 3, 1], cut: 1400, kick: false, wave: 'square' },
    eclipse: { ch: [[50, 53, 57, 60], [46, 50, 53, 57], [49, 52, 56, 59], [50, 53, 56, 60]], arp: [0, 1, 0, 2, 0, 3, 2, 1], cut: 600, kick: true, dbl: true },
    win: { ch: [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79], [60, 64, 67, 72]], arp: [0, 1, 2, 3, 3, 2, 1, 0], cut: 1800, kick: true, wave: 'square', lead: [3, -1, 2, 1, 0, -1, 2, 3] },
    map: { ch: [[55, 59, 62, 66], [52, 55, 59, 62], [57, 60, 64, 67], [54, 57, 61, 64]], arp: [0, 3, 1, 2, 0, 3, 2, 1], cut: 1100, kick: false, lead: [2, -1, -1, 1, 3, -1, 2, -1] },
    dusk2: { ch: [[50, 54, 57, 61], [55, 59, 62, 66], [52, 55, 59, 62], [57, 61, 64, 67]], arp: [0, 1, 2, 3, 1, 2, 3, 2], cut: 1000, kick: true, lead: [0, -1, 2, -1, 3, 2, 1, -1] },
    endless: { ch: [[45, 48, 52, 55], [41, 45, 48, 52], [43, 47, 50, 53], [40, 44, 47, 50]], arp: [0, 2, 3, 2, 0, 2, 3, 1], cut: 800, kick: true, dbl: true, lead: [3, -1, 3, 2, -1, 1, 0, -1] }
  };
  TRACKS.calm.lead = [2, -1, 3, -1, 1, -1, 0, -1]; TRACKS.midnight.lead = [0, -1, -1, 2, 3, -1, 1, -1]; TRACKS.shop.lead = [3, 2, -1, 1, 2, -1, 0, -1]; TRACKS.eclipse.lead = [0, 0, -1, 1, -1, 0, 3, -1];
  let track = TRACKS.calm;
  // Every 4 bars the lead line breathes out for 2 bars, so the loop never feels static.
  function lead(t, i, ch) {
    const T = track; if (!T.lead || (i % 4) === 3) return;
    T.lead.forEach((k, j) => {
      if (k < 0) return; const at = t + j * BEAT / 2, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      o.type = 'square'; o.frequency.value = N(ch[k] + 24 - (i % 2 ? 0 : 12 * (j % 4 === 3))); f.type = 'lowpass'; f.frequency.value = 2200;
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.035, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + BEAT * 0.45);
      o.connect(f); f.connect(g); g.connect(musicBus); o.start(at); o.stop(at + BEAT * 0.5);
    });
  }
  function hats(t) {
    if (!track.kick) return;
    for (let b = 0; b < 8; b++) {
      const at = t + b * BEAT / 2, len = Math.floor(ctx.sampleRate * 0.03), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = buf; f.type = 'highpass'; f.frequency.value = 7000; g.gain.value = b % 2 ? 0.05 : 0.025;
      src.connect(f); f.connect(g); g.connect(musicBus); src.start(at);
    }
  }
  function schedBar(t, i) {
    const T = track, ch = T.ch[i % T.ch.length];
    for (const m of ch) {
      for (const det of [-6, 6]) {
        const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.value = N(m - 12); o.detune.value = det; f.type = 'lowpass'; f.frequency.value = T.cut;
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + BEAT); g.gain.linearRampToValueAtTime(0.0001, t + BEAT * 4);
        o.connect(f); f.connect(g); g.connect(musicBus); o.start(t); o.stop(t + BEAT * 4 + 0.1);
      }
    }
    const arp = T.dbl ? T.arp.concat(T.arp) : T.arp, sub = arp.length / 4;
    arp.forEach((k, j) => {
      const at = t + j * BEAT / sub, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = T.wave || 'triangle'; o.frequency.value = N(ch[k] + 12);
      g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(T.wave ? 0.05 : 0.09, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + BEAT * 0.9 / sub);
      o.connect(g); g.connect(musicBus); o.start(at); o.stop(at + BEAT / sub);
    });
    for (let b = 0; b < (T.kick ? 4 : 0); b++) {
      const at = t + b * BEAT, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(110, at); o.frequency.exponentialRampToValueAtTime(40, at + 0.15);
      g.gain.setValueAtTime(b % 2 ? 0.12 : 0.22, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
      o.connect(g); g.connect(musicBus); o.start(at); o.stop(at + 0.25);
    }
    lead(t, i, ch); hats(t);
    const bo = ctx.createOscillator(), bg = ctx.createGain(); bo.type = 'square'; bo.frequency.value = N(ch[0] - 24);
    const bf = ctx.createBiquadFilter(); bf.type = 'lowpass'; bf.frequency.value = 300;
    bg.gain.setValueAtTime(0.0001, t); bg.gain.linearRampToValueAtTime(0.12, t + 0.02); bg.gain.linearRampToValueAtTime(0.0001, t + BEAT * 3.8);
    bo.connect(bf); bf.connect(bg); bg.connect(musicBus); bo.start(t); bo.stop(t + BEAT * 4);
  }
  function pump() {
    if (!musicOn || !ctx) return;
    while (nextBar < ctx.currentTime + 1.5) { schedBar(nextBar, bar++); nextBar += BEAT * 4; }
    musicTimer = setTimeout(pump, 400);
  }
  function startMusic() { if (!ensure() || musicOn) return; musicOn = true; nextBar = ctx.currentTime + 0.1; pump(); }
  function stopMusic() { musicOn = false; clearTimeout(musicTimer); }
  const save = () => localStorage.setItem(PREF, JSON.stringify(pref));
  window.SFX = {
    play(name, arg) { if (!pref.sfx) return; try { S[name] && S[name](arg); } catch (e) {} },
    unlock() { ensure(); if (pref.music) startMusic(); },
    get sfx() { return pref.sfx; }, get music() { return pref.music; },
    setSfx(v) { pref.sfx = v; save(); if (ensure()) sfxBus.gain.value = v ? 0.55 : 0; },
    setMusic(v) { pref.music = v; save(); if (!ensure()) return; musicBus.gain.value = v ? 0.22 : 0; v ? startMusic() : stopMusic(); },
    track(name) { if (TRACKS[name]) track = TRACKS[name]; },
    pause() { if (ctx) ctx.suspend(); }, resume() { if (ctx) ctx.resume(); }
  };
  document.addEventListener('visibilitychange', () => document.hidden ? SFX.pause() : SFX.resume());
  ['pointerdown', 'touchstart', 'keydown'].forEach(ev => addEventListener(ev, () => SFX.unlock(), { once: true, passive: true }));
})();
