/* Starchart intro v2: smooth, full-resolution cinematic. Canvas for space, light and the observatory;
   real game cards in CSS 3D for the card flight; DOM logo. All original art, no libraries. */
(function () {
  const KEY = 'starchart.intro.v1';
  const FULL = 9.4, STING_FROM = 7.2;
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const outC = x => 1 - Math.pow(1 - clamp(x), 3);
  const inOut = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
  const outBack = x => { x = clamp(x); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const lerp = (a, b, k) => a + (b - a) * k;

  function glowSprite(r, stops) {
    const c = document.createElement('canvas'); c.width = c.height = r * 2; const g = c.getContext('2d');
    const gr = g.createRadialGradient(r, r, 0, r, r, r); stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); return c;
  }

  function play(opts = {}) {
    const seen = localStorage.getItem(KEY) === '1' && !opts.full;
    const wrap = document.createElement('div'); wrap.id = 'intro';
    const cv = document.createElement('canvas'); wrap.appendChild(cv);
    const stage = document.createElement('div'); stage.className = 'i-stage'; wrap.appendChild(stage);
    const logo = document.createElement('div'); logo.className = 'i-logo'; logo.innerHTML = '<b>STARCHART</b><small>chart the night sky</small>'; wrap.appendChild(logo);
    const flash = document.createElement('div'); flash.className = 'i-flash'; wrap.appendChild(flash);
    const hint = document.createElement('div'); hint.className = 'intro-skip'; hint.textContent = 'Tap to skip'; wrap.appendChild(hint);
    document.body.appendChild(wrap);

    const VW = innerWidth, VH = innerHeight, DPR = Math.min(devicePixelRatio || 1, 1.75);
    const W = Math.round(VW * DPR), H = Math.round(VH * DPR);
    cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const U = Math.min(W, H * .62);            // layout unit
    const sfx = (n, a) => window.SFX && SFX.play(n, a);

    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

    // --- pre-rendered layers ---
    function nebulaLayer(scale, n, alpha) {
      const c = document.createElement('canvas'); c.width = Math.round(W * scale); c.height = Math.round(H * scale);
      const x = c.getContext('2d'); const cols = ['91,42,134', '29,63,138', '138,42,91', '40,90,150', '120,60,160'];
      x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < n; i++) {
        const px = rnd() * c.width, py = rnd() * c.height, R = (.15 + rnd() * .35) * Math.max(c.width, c.height), col = cols[i % cols.length];
        const gr = x.createRadialGradient(px, py, 0, px, py, R);
        gr.addColorStop(0, `rgba(${col},${alpha})`); gr.addColorStop(.5, `rgba(${col},${alpha * .35})`); gr.addColorStop(1, `rgba(${col},0)`);
        x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
      }
      x.globalCompositeOperation = 'source-over';
      for (let i = 0; i < c.width * c.height / 2500; i++) { x.fillStyle = `rgba(255,255,255,${rnd() * .35})`; x.fillRect(rnd() * c.width, rnd() * c.height, 1, 1); }
      return c;
    }
    const neb1 = nebulaLayer(1.5, 9, .55), neb2 = nebulaLayer(1.3, 6, .35);
    const glowW = glowSprite(64, [[0, 'rgba(255,255,255,1)'], [.15, 'rgba(255,246,210,.85)'], [.4, 'rgba(255,211,110,.25)'], [1, 'rgba(255,211,110,0)']]);
    const glowB = glowSprite(64, [[0, 'rgba(220,235,255,1)'], [.2, 'rgba(170,200,255,.5)'], [1, 'rgba(120,150,255,0)']]);

    const stars = Array.from({ length: 360 }, () => ({ x: rnd() * 2 - 1, y: rnd() * 2 - 1, z: rnd(), tw: rnd() * 6.28 }));
    const motes = Array.from({ length: 40 }, () => ({ k: rnd(), o: rnd() * 2 - 1, s: .3 + rnd() * .7 }));
    const con = [[-.85, -.1, .15], [-.38, .28, -.25], [0, -.32, .28], [.42, .22, -.12], [.85, -.22, .08]];

    // --- cards (real game cards in 3D) ---
    const cw = Math.round(Math.min(VW * .19, 84));
    const hand = [[14, 'sun'], [13, 'moon'], [12, 'star'], [11, 'nebula'], [10, 'sun']];
    const cards = hand.map(([rank, suit], i) => {
      const w = document.createElement('div'); w.className = 'i-card'; w.style.setProperty('--cw', cw + 'px');
      let front;
      try { front = window.__sc.cardEl({ id: 'i' + i, rank, suit }); } catch (e) { front = document.createElement('div'); front.innerHTML = '<div class="face"></div>'; }
      front.className = 'i-front card'; front.removeAttribute('style');
      const shine = document.createElement('i'); shine.className = 'i-shine'; front.appendChild(shine);
      const back = document.createElement('div'); back.className = 'i-back';
      w.append(front, back); w.style.opacity = '0'; stage.appendChild(w); return { w, shine };
    });

    const fired = {}; const once = (k, f) => { if (!fired[k]) { fired[k] = 1; f(); } };
    const start = seen ? STING_FROM : 0, end = seen ? STING_FROM + 2.0 : FULL;
    let t0 = 0, done = false, raf;

    function sky(t) {
      g.fillStyle = '#070516'; g.fillRect(0, 0, W, H);
      // camera push: layers zoom out of the warp and keep drifting
      const push = 1 + 0.45 * (1 - outC(t / 2.6));
      [[neb2, .35, .6], [neb1, .7, 1]].forEach(([L, par, a]) => {
        const s = lerp(1, push, par), dw = L.width * s, dh = L.height * s;
        const dx = (W - dw) / 2 + Math.sin(t * .11 * par) * W * .03, dy = (H - dh) / 2 + Math.cos(t * .09 * par) * H * .02 - t * H * .004 * par;
        g.globalAlpha = a; g.drawImage(L, dx, dy, dw, dh);
      });
      g.globalAlpha = 1;
      const speed = t < 2.4 ? lerp(3.2, .04, outC(t / 2.4)) : .04;
      const cx = W / 2, cy = H * .42, F = U * .9;
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      stars.forEach(s => {
        const zp = s.z; s.z -= speed * .012;
        if (s.z < .02) { s.z += 1; s.x = rnd() * 2 - 1; s.y = rnd() * 2 - 1; return; }
        const x = cx + s.x / s.z * F, y = cy + s.y / s.z * F;
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) return;
        const b = clamp((1 - s.z) * 1.2) * (.75 + .25 * Math.sin(t * 2.2 + s.tw));
        const r = (1 - s.z) * 2.2 * DPR + .4;
        if (speed > .15) {
          const px = cx + s.x / zp * F, py = cy + s.y / zp * F;
          g.strokeStyle = `rgba(205,222,255,${Math.min(1, b * 1.4 + .15)})`; g.lineWidth = r * 1.3 + DPR * .5; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
        } else {
          g.fillStyle = `rgba(235,240,255,${b})`; g.beginPath(); g.arc(x, y, r * .7, 0, 6.283); g.fill();
          if (r > 2) g.drawImage(glowB, x - r * 4, y - r * 4, r * 8, r * 8);
        }
      });
      g.globalCompositeOperation = 'source-over';
    }

    function observatory(t) {
      const rise = outC((t - 1.7) / 1.3), leave = inOut((t - 5.9) / 1.0);
      if (rise <= 0 || leave >= 1) return null;
      const off = (1 - rise) * H * .45 + leave * H * .55;
      const r = U * .28, cx = W / 2, base = H * .86 + off;
      // hill
      const hill = g.createLinearGradient(0, base - r * .2, 0, H + off);
      hill.addColorStop(0, '#191330'); hill.addColorStop(1, '#05030c');
      g.fillStyle = hill; g.beginPath(); g.moveTo(0, base + r * .25);
      g.quadraticCurveTo(W * .25, base - r * .1, cx, base - r * .05); g.quadraticCurveTo(W * .75, base - r * .1, W, base + r * .3);
      g.lineTo(W, H + off + 10); g.lineTo(0, H + off + 10); g.fill();
      // drum
      const dg = g.createLinearGradient(cx - r, 0, cx + r, 0);
      dg.addColorStop(0, '#2b2540'); dg.addColorStop(.35, '#5a5470'); dg.addColorStop(1, '#16122a');
      g.fillStyle = dg; g.fillRect(cx - r * 1.02, base - r * .55, r * 2.04, r * .6);
      g.fillStyle = 'rgba(255,210,120,.55)'; g.fillRect(cx - r * .12, base - r * .33, r * .24, r * .32); // door light
      // dome
      const top = base - r * .55;
      const sg = g.createRadialGradient(cx - r * .45, top - r * .7, r * .05, cx, top, r * 1.15);
      sg.addColorStop(0, '#e9edf7'); sg.addColorStop(.35, '#9aa2b8'); sg.addColorStop(.8, '#454a60'); sg.addColorStop(1, '#23263a');
      g.save(); g.beginPath(); g.ellipse(cx, top, r, r, 0, Math.PI, 0); g.closePath(); g.fillStyle = sg; g.fill(); g.clip();
      const rot = t * .7;
      for (let i = 0; i < 12; i++) {
        const a = rot + i * Math.PI / 6, c = Math.cos(a); if (c < 0) continue;
        g.strokeStyle = `rgba(20,22,36,${.15 + c * .35})`; g.lineWidth = 1.2 * DPR;
        g.beginPath(); g.ellipse(cx, top, Math.abs(Math.sin(a)) * r, r, 0, Math.PI, 0); g.stroke();
      }
      const open = inOut((t - 2.5) / .6), sw = r * .2 * open;
      if (sw > .5) {
        const slit = g.createLinearGradient(0, top - r, 0, top);
        slit.addColorStop(0, '#0a0718'); slit.addColorStop(1, '#3a2410');
        g.fillStyle = slit; g.fillRect(cx - sw / 2, top - r, sw, r);
        g.fillStyle = 'rgba(255,200,110,.35)'; g.fillRect(cx - sw / 2, top - r * .5, sw, r * .5);
      }
      g.restore();
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = DPR; g.beginPath(); g.arc(cx, top, r, Math.PI * 1.08, Math.PI * 1.45); g.stroke();
      return { x: cx, y: top - r * .92, a: open * (1 - leave) };
    }

    function constellation(t) {
      const rot = Math.sin(t * .45) * .55 + .1, cx = W / 2, cy = H * .3, sc = U * 1.25;
      return con.map(p => {
        const c = Math.cos(rot), s = Math.sin(rot), x = p[0] * c - p[2] * s, z = p[0] * s + p[2] * c + 2.6;
        return [cx + x / z * sc, cy + p[1] / z * sc, z];
      });
    }

    function frame() {
      const now = performance.now() / 1000, t = now - t0 + start;
      if (t >= end) return finish();
      const shake = t > 7.45 ? Math.exp(-(t - 7.45) * 7) * U * .02 : 0;
      g.save(); if (shake) g.translate(Math.sin(t * 61) * shake, Math.cos(t * 47) * shake);
      sky(t);
      if (!seen) once('w', () => sfx('whoosh'));
      const top = observatory(t);
      const P = constellation(t);

      // beam
      const beamA = clamp((t - 2.9) / .4) * (1 - clamp((t - 5.6) / .6));
      if (top && beamA > 0) {
        once('b', () => sfx('beam'));
        const tx = P[2][0], ty = P[2][1], dx = tx - top.x, dy = ty - top.y, L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
        const reach = outC((t - 2.9) / .6);
        g.save(); g.translate(top.x, top.y); g.rotate(ang); g.globalCompositeOperation = 'lighter';
        const flick = .9 + Math.sin(t * 23) * .05 + Math.sin(t * 7) * .05;
        [[U * .06, .18], [U * .025, .45], [U * .008, .9]].forEach(([w, a]) => {
          const lg = g.createLinearGradient(0, 0, L, 0);
          lg.addColorStop(0, `rgba(255,214,120,${a * beamA * flick})`); lg.addColorStop(1, `rgba(255,240,200,${a * beamA * .5})`);
          g.fillStyle = lg; g.beginPath(); g.moveTo(0, -w * .5); g.lineTo(L * reach, -w * .15); g.lineTo(L * reach, w * .15); g.lineTo(0, w * .5); g.fill();
        });
        motes.forEach(m => {
          const k = (m.k + t * .08 * m.s) % 1; if (k > reach) return;
          g.fillStyle = `rgba(255,235,190,${beamA * .7 * Math.sin(k * 3.14)})`;
          g.beginPath(); g.arc(L * k, m.o * U * .02 * (1 - k * .6), DPR * (.6 + m.s), 0, 6.283); g.fill();
        });
        g.drawImage(glowW, -U * .12, -U * .12, U * .24, U * .24);
        g.restore();
      }

      // constellation
      const conA = 1 - clamp((t - 6.2) / .5);
      if (t > 3.5 && conA > 0) {
        g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
        P.forEach((p, i) => {
          const ti = 3.6 + i * .36; if (t < ti) return;
          once('s' + i, () => sfx('chip', i * 3));
          if (i > 0) {
            const k = inOut((t - ti) / .4), q = P[i - 1], ex = lerp(q[0], p[0], k), ey = lerp(q[1], p[1], k);
            g.strokeStyle = `rgba(255,211,110,${.25 * conA})`; g.lineWidth = 5 * DPR; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(ex, ey); g.stroke();
            g.strokeStyle = `rgba(255,244,210,${.9 * conA})`; g.lineWidth = 1.3 * DPR; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(ex, ey); g.stroke();
          }
          const age = t - ti, pop = 1 + 1.6 * Math.exp(-age * 5) * Math.sin(clamp(age * 8) * 3.14), s = U * .09 * pop * (.9 + .1 * Math.sin(t * 5 + i));
          g.globalAlpha = conA * clamp(age * 4);
          g.drawImage(glowW, p[0] - s, p[1] - s, s * 2, s * 2);
          g.strokeStyle = 'rgba(255,250,230,.55)'; g.lineWidth = DPR;
          g.beginPath(); g.moveTo(p[0] - s * 1.3, p[1]); g.lineTo(p[0] + s * 1.3, p[1]); g.moveTo(p[0], p[1] - s * .9); g.lineTo(p[0], p[1] + s * .9); g.stroke();
          g.globalAlpha = 1;
        });
        if (t > 5.3) once('c', () => sfx('chart'));
        g.restore();
      }

      // vignette
      const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
      g.restore();

      // cards: born at the stars, spin face-down toward camera, flip and settle into a fan
      cards.forEach((c, i) => {
        const t1 = 6.0 + i * .08, k = (t - t1) / 1.25;
        if (seen || k <= 0 || t > 8.2) { c.w.style.opacity = '0'; return; }
        const e = outC(k), sp = P[i];
        const sx = sp[0] / DPR - VW / 2, sy = sp[1] / DPR - VH / 2;
        const fx = (i - 2) * cw * .72, fy = VH * .08 + Math.abs(i - 2) * cw * .1;
        const x = lerp(sx, fx, e), y = lerp(sy, fy, e) - Math.sin(e * 3.14) * VH * .06;
        const z = lerp(-900, 0, e), ry = lerp(540 + 180, 0, outC(k * 1.08)), rz = lerp(-30 + i * 15, (i - 2) * 9, e);
        const fade = t > 7.5 ? 1 - clamp((t - 7.5) / .5) : clamp(k * 5);
        const lift = t > 7.4 ? inOut((t - 7.4) / .8) : 0;
        c.w.style.opacity = String(fade);
        c.w.style.transform = `translate(-50%,-50%) translate3d(${x}px,${y + lift * VH * .1}px,${z}px) rotateZ(${rz}deg) rotateY(${ry}deg) rotateX(${(1 - e) * 25}deg) scale(${1 - lift * .15})`;
        c.shine.style.transform = `translateX(${lerp(-160, 160, clamp((t - 6.9 - i * .05) / .7))}%)`;
        if (k > .55) once('d' + i, () => sfx('deal', i));
      });

      // logo
      if (t > 7.35) {
        once('L', () => { sfx('boom'); navigator.vibrate && navigator.vibrate(35); });
        const k = (t - 7.35);
        flash.style.opacity = String(Math.max(0, .85 * Math.exp(-k * 6)));
        logo.style.opacity = String(clamp(k / .3));
        logo.style.transform = `translate(-50%,-50%) scale(${lerp(1.35, 1, outBack(k / .7))})`;
        logo.style.setProperty('--sw', `${lerp(-30, 130, clamp((k - .35) / .9))}%`);
        logo.querySelector('small').style.opacity = String(clamp((k - .45) / .5));
      }
      const out = t - (end - .55); if (out > 0) wrap.style.opacity = String(1 - out / .55);
      raf = requestAnimationFrame(frame);
    }

    function finish() {
      if (done) return; done = true; cancelAnimationFrame(raf); localStorage.setItem(KEY, '1');
      wrap.style.transition = 'opacity .35s ease'; wrap.style.opacity = '0'; setTimeout(() => wrap.remove(), 380);
      opts.onDone && opts.onDone();
    }
    wrap.addEventListener('pointerdown', e => { e.preventDefault(); finish(); });
    const ready = document.fonts && document.fonts.load ? document.fonts.load('700 20px Pix').catch(() => {}) : Promise.resolve();
    ready.then(() => { t0 = performance.now() / 1000; frame(); });
    return { skip: finish };
  }
  window.INTRO = { play, reset: () => localStorage.removeItem(KEY) };
})();
