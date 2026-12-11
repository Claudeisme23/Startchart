/* Camflix Studios ident: same card as Tidy Rooms (sunset over a horizon, CAMFLIX letters, STUDIOS), 100 BPM, ~3s, tap to skip. */
(function () {
  const B = 0.6, LEN = 3600;
  function sound() {
    let pref = {}; try { pref = JSON.parse(localStorage.getItem('starchart.audio.v1') || '{}'); } catch (e) {}
    if (pref.sfx === false) return null;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    let ctx; try { ctx = new AC(); } catch (e) { return null; }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const t = ctx.currentTime + 0.03, out = ctx.createGain(); out.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor(); out.connect(comp); comp.connect(ctx.destination);
    const pan = (node, p) => { if (!ctx.createStereoPanner) return node.connect(out); const s = ctx.createStereoPanner(); s.pan.value = p; node.connect(s); s.connect(out); };
    function tone(f, at, dur, vol, type = 'sine', atk = 0.01, f2 = null, p = 0) {
      const o = ctx.createOscillator(), g = ctx.createGain(), s = t + at;
      o.type = type; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + dur);
      g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + atk); g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
      o.connect(g); pan(g, p); o.start(s); o.stop(s + dur + 0.05);
    }
    function whoosh(at, dur, vol, f1, f2, p1, p2) {
      const len = Math.ceil(ctx.sampleRate * dur), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), s = t + at; src.buffer = b;
      f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(f1, s); f.frequency.exponentialRampToValueAtTime(f2, s + dur);
      g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
      src.connect(f); f.connect(g);
      if (ctx.createStereoPanner) { const sp = ctx.createStereoPanner(); sp.pan.setValueAtTime(p1, s); sp.pan.linearRampToValueAtTime(p2, s + dur); g.connect(sp); sp.connect(out); } else g.connect(out);
      src.start(s); src.stop(s + dur + 0.05);
    }
    // warm pad swell
    const lp = ctx.createBiquadFilter(), pg = ctx.createGain(); lp.type = 'lowpass'; lp.Q.value = 0.5;
    lp.frequency.setValueAtTime(220, t); lp.frequency.exponentialRampToValueAtTime(2200, t + 3 * B);
    pg.gain.setValueAtTime(0.0001, t); pg.gain.exponentialRampToValueAtTime(0.11, t + 2 * B); pg.gain.setValueAtTime(0.11, t + 4 * B); pg.gain.exponentialRampToValueAtTime(0.0001, t + 6.5 * B);
    lp.connect(pg); pg.connect(out);
    [[130.8, -1], [196, 1], [261.6, -0.6], [329.6, 0.6], [392, -0.2], [493.9, 0.2]].forEach(([f, p]) => [-6, 6].forEach(c => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = c; g.gain.value = 0.065; o.connect(g);
      if (ctx.createStereoPanner) { const sp = ctx.createStereoPanner(); sp.pan.value = p; g.connect(sp); sp.connect(lp); } else g.connect(lp);
      o.start(t); o.stop(t + 6.6 * B);
    }));
    tone(65.4, 0, 6 * B, 0.08, 'sine', 2 * B);
    whoosh(0, B, 0.06, 400, 2200, -1, 1);
    whoosh(B, 1.9 * B, 0.05, 200, 900, 0, 0);
    tone(82, 2 * B, 1.6, 0.26, 'sine', 0.01, 41);
    [1047, 1175, 1319, 1568, 1760, 2093, 2349].forEach((f, i) => tone(f, 2 * B + i * B / 4, 1.1, 0.04, 'triangle', 0.008, null, -0.9 + i * 0.3));
    tone(2637, 3.5 * B, 1.6, 0.025, 'sine', 0.3);
    whoosh(4 * B, B, 0.06, 300, 1400, 0, 0);
    return ctx;
  }
  function play(onDone) {
    const el = document.createElement('div'); el.id = 'camflix'; el.setAttribute('aria-label', 'Camflix Studios');
    el.innerHTML = `<svg class="cf-sun" viewBox="0 0 160 84" aria-hidden="true"><defs>
<linearGradient id="cfsg" gradientUnits="userSpaceOnUse" x1="0" y1="28" x2="0" y2="74"><stop offset="0" stop-color="#ffe7a0"/><stop offset=".55" stop-color="#ff8a3d"/><stop offset=".9" stop-color="#ff4f6d"/></linearGradient>
<radialGradient id="cfsh" cx=".5" cy="1" r=".75"><stop offset="0" stop-color="#ff9a52" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a52" stop-opacity="0"/></radialGradient>
<clipPath id="cfsc"><rect x="0" y="0" width="160" height="74"/></clipPath>
<mask id="cfsm"><rect x="0" y="0" width="160" height="84" fill="#fff"/><rect x="0" y="48" width="160" height="2" fill="#000"/><rect x="0" y="55" width="160" height="2.8" fill="#000"/><rect x="0" y="62.5" width="160" height="3.6" fill="#000"/></mask></defs>
<g clip-path="url(#cfsc)"><ellipse class="cf-halo" cx="80" cy="74" rx="80" ry="54" fill="url(#cfsh)"/></g>
<g clip-path="url(#cfsc)"><g class="cf-disc" mask="url(#cfsm)"><circle cx="80" cy="74" r="46" fill="url(#cfsg)"/></g></g>
<rect class="cf-line" x="6" y="73" width="148" height="2" rx="1" fill="#ffc27a"/></svg>
<div class="cf-name">${'CAMFLIX'.split('').map((c, i) => `<b style="--i:${i}">${c}</b>`).join('')}</div><div class="cf-sub">STUDIOS</div>`;
    document.body.appendChild(el);
    const ctx = sound();
    let done = false;
    const finish = () => {
      if (done) return; done = true; clearTimeout(timer); el.classList.add('out');
      if (ctx) setTimeout(() => ctx.close().catch(() => {}), 2600);
      setTimeout(() => el.remove(), 650); onDone && onDone();
    };
    const timer = setTimeout(finish, LEN);
    el.addEventListener('pointerdown', e => { e.preventDefault(); finish(); });
  }
  window.CAMFLIX = { play };
})();
