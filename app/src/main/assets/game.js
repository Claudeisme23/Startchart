/* Starchart UI layer. All rules live in core.js; this file draws, animates, plays sound and runs the tutorial. */
(function () {
  const { CONFIG, SUITS, RANK_LABEL, lightOf, CONSTELLATIONS } = SC_DATA;
  const SUIT = Object.fromEntries(SUITS.map(s => [s.id, s]));
  const SCOL = { sun: 'var(--s-sun)', moon: 'var(--s-moon)', star: 'var(--s-star)', nebula: 'var(--s-nebula)' };
  const VS = '\uFE0E';
  const GLYPH = { ember: '✸', halley: '☄', solar: '☼', tidal: '☾', blue: '★', violet: '✺', twins: 'Ⅱ', small: '∙', royal: '♛', path: '➶', swarm: '✷', frugal: '≋', echo: '◎', miser: '¤', core: '◉', aurora: '❖', ace: '✧' };
  const NIGHT_STYLE = [{ c: '#2f7de1', g: '◐' }, { c: '#7b4fe0', g: '●' }, { c: '#d62a4f', g: '◉' }];
  const $ = id => document.getElementById(id);
  const SAVE = 'starchart.run.v1', META = 'starchart.meta.v1';
  let run = null, sel = [], sortBy = 'rank', busy = false, tutLock = null;
  let meta = Object.assign({ best: 0, bestSector: 0, runs: 0, wins: 0, tut: {} }, JSON.parse(localStorage.getItem(META) || '{}'));
  meta.tut = meta.tut || {};

  const sfx = (n, a) => window.SFX && SFX.play(n, a);
  const buzz = ms => { try { window.SCNative && SCNative.vibrate(ms); } catch (e) {} };
  const save = () => { if (run && run.phase !== 'won' && run.phase !== 'lost') localStorage.setItem(SAVE, JSON.stringify(run)); else localStorage.removeItem(SAVE); };
  const saveMeta = () => localStorage.setItem(META, JSON.stringify(meta));
  const fmt = n => (n >= 1e12 ? (n / 1e12).toFixed(2) + 'T' : n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e7 ? (n / 1e6).toFixed(2) + 'M' : Math.round(n).toLocaleString('en-US'));
  const num = g => (Math.round(g * 100) / 100).toString();
  const rankLabel = r => RANK_LABEL[r] || String(r);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const centerOf = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r]; };
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 1600); }
  function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id)); }
  const bus = {}; const on = (n, f) => (bus[n] = bus[n] || []).push(f); const emit = (n, x) => (bus[n] || []).slice().forEach(f => f(x));
  const once = n => new Promise(res => { const f = x => { bus[n] = bus[n].filter(g => g !== f); res(x); }; on(n, f); });
  document.addEventListener('click', e => { if (e.target.closest('.btn')) { sfx('button'); buzz(8); } }, true);

  // ---------- sizing ----------
  function sizeCards() {
    const W = Math.min(innerWidth, 520) - 20;
    const cw = Math.max(40, Math.min(72, Math.floor((W - 8) / 6.6), Math.floor(innerHeight / 13.5)));
    document.documentElement.style.setProperty('--cw', cw + 'px');
    document.documentElement.style.setProperty('--cwb', cw + 'px');
    if (run && $('play').classList.contains('active')) layoutHand();
  }
  addEventListener('resize', sizeCards);

  // ---------- pieces ----------
  const PIPS = {
    2: [[50, 0], [50, 100, 1]], 3: [[50, 0], [50, 50], [50, 100, 1]], 4: [[0, 0], [100, 0], [0, 100, 1], [100, 100, 1]],
    5: [[0, 0], [100, 0], [50, 50], [0, 100, 1], [100, 100, 1]], 6: [[0, 0], [100, 0], [0, 50], [100, 50], [0, 100, 1], [100, 100, 1]],
    7: [[0, 0], [100, 0], [50, 25], [0, 50], [100, 50], [0, 100, 1], [100, 100, 1]],
    8: [[0, 0], [100, 0], [50, 25], [0, 50], [100, 50], [50, 75, 1], [0, 100, 1], [100, 100, 1]],
    9: [[0, 0], [100, 0], [0, 33], [100, 33], [50, 50], [0, 67, 1], [100, 67, 1], [0, 100, 1], [100, 100, 1]],
    10: [[0, 0], [100, 0], [50, 17], [0, 33], [100, 33], [0, 67, 1], [100, 67, 1], [50, 83, 1], [0, 100, 1], [100, 100, 1]]
  };
  function cardEl(c, extra = '') {
    const s = SUIT[c.suit], g = s.glyph + VS, rl = rankLabel(c.rank);
    const el = document.createElement('div'); el.className = 'card ' + extra; el.dataset.id = c.id;
    let mid;
    if (c.rank === 14) mid = `<div class="center">${g}</div>`;
    else if (c.rank >= 11) mid = `<div class="court"><b>${rl}</b><i>${g}</i></div>`;
    else mid = `<div class="pips">${PIPS[c.rank].map(([x, y, f]) => `<i class="${f ? 'flip' : ''}" style="left:${x}%;top:${y}%">${g}</i>`).join('')}</div>`;
    el.innerHTML = `<div class="face" style="--sc:${SCOL[c.suit]}"><span class="c tl">${rl}<i>${g}</i></span>${mid}<span class="c br">${rl}<i>${g}</i></span></div>`;
    return el;
  }
  function cometEl(id, onTap, idle = true) {
    const c = SC.COMET[id]; const el = document.createElement('div');
    el.className = 'comet r' + c.rarity + (idle ? ' idle' : ''); el.dataset.id = id;
    el.style.animationDelay = (Math.random() * -3) + 's';
    el.innerHTML = `<span class="g">${(GLYPH[id] || '☄') + VS}</span><span class="nm">${c.name}</span>`;
    el.onclick = () => onTap ? onTap(id) : sheet(`<h2>${c.name}</h2><p style="text-align:center">${c.text}</p>`);
    return el;
  }
  function cometRow(box, onTap) {
    box.innerHTML = '';
    run.comets.forEach(id => box.appendChild(cometEl(id, onTap)));
    for (let i = run.comets.length; i < CONFIG.cometSlots; i++) { const e = document.createElement('div'); e.className = 'comet empty'; box.appendChild(e); }
  }

  // ---------- modal ----------
  function sheet(html, onReady, closable = true) {
    $('sheet').innerHTML = html + (closable ? '<div class="btns"><button class="btn grey" data-close>Back</button></div>' : '');
    $('modal').classList.remove('hidden');
    $('sheet').querySelectorAll('[data-close]').forEach(b => b.onclick = closeSheet);
    onReady && onReady($('sheet'));
  }
  function closeSheet() { $('modal').classList.add('hidden'); }
  $('modal').onclick = e => { if (e.target.id === 'modal' && $('sheet').querySelector('[data-close]')) closeSheet(); };

  function conTable() {
    const lv = (run && run.levels) || {};
    return `<table><tr><th>Constellation</th><th><span class="chipL">Light</span> × <span class="chipG">Glow</span></th><th>Lv</th></tr>${CONSTELLATIONS.slice().reverse().map(c => { const l = lv[c.id] || 1; return `<tr><td>${c.name}<br><small style="color:var(--mute)">${c.desc}</small></td><td><span class="chipL">${c.light + (l - 1) * c.perLevel[0]}</span> × <span class="chipG">${c.glow + (l - 1) * c.perLevel[1]}</span></td><td>${l}</td></tr>`; }).join('')}</table>`;
  }
  function rules() {
    sheet(`<h2>Rules</h2>
      <p>Each night you hold 8 stars. Pick up to 5 and tap <b>Sight</b> to play a constellation. Its score is <span class="chipL">Light</span> × <span class="chipG">Glow</span>. Every scoring star adds its own Light.</p>
      <p>Hit the target before your 4 Sightings run out. <b>Cloud</b> swaps up to 5 stars for new ones.</p>
      <p>A sector has three nights. The third is an <b>Eclipse</b> with a twist. Clear 8 sectors to chart the sky.</p>
      <p>Between nights, spend Stardust on <b>Comets</b> that bend every hand, and <b>Telescopes</b> that level up a constellation.</p>${conTable()}`);
  }
  function settings() {
    sheet(`<h2>Settings</h2>
      <div class="toggle">Sound effects <button class="btn tiny ${SFX.sfx ? 'green' : 'grey'}" id="tSfx">${SFX.sfx ? 'On' : 'Off'}</button></div>
      <div class="toggle">Music <button class="btn tiny ${SFX.music ? 'green' : 'grey'}" id="tMus">${SFX.music ? 'On' : 'Off'}</button></div>
      <div class="btns"><button class="btn orange" id="tTut">Replay tutorial</button></div>`, s => {
      s.querySelector('#tSfx').onclick = () => { SFX.setSfx(!SFX.sfx); settings(); };
      s.querySelector('#tMus').onclick = () => { SFX.setMusic(!SFX.music); settings(); };
      s.querySelector('#tTut').onclick = () => { meta.tut = {}; saveMeta(); closeSheet(); toast('Tutorial on for your next run'); };
    });
  }
  function menu() {
    sheet(`<h2>Paused</h2><p style="text-align:center">Seed <b>${run.seed}</b> · saves automatically</p>${conTable()}
      <div class="btns"><button class="btn green" id="mRules">Rules</button><button class="btn grey" id="mSet">Settings</button><button class="btn orange" id="mTitle">Main menu</button><button class="btn red" id="mQuit">Abandon run</button></div>`, s => {
      s.querySelector('#mRules').onclick = rules;
      s.querySelector('#mSet').onclick = settings;
      s.querySelector('#mTitle').onclick = () => { closeSheet(); title(); };
      s.querySelector('#mQuit').onclick = () => { if (confirm('Abandon this run?')) { localStorage.removeItem(SAVE); run = null; closeSheet(); title(); } };
    });
  }
  ['btnMenu1', 'btnMenu2'].forEach(id => $(id).onclick = menu);

  // ---------- tutorial coach ----------
  async function coach(steps) {
    const box = $('coach');
    for (const st of steps) {
      const el = typeof st.el === 'function' ? st.el() : document.querySelector(st.el);
      box.classList.remove('hidden');
      box.classList.toggle('passthru', !!st.wait);
      const place = () => {
        if (!el) return;
        const r = el.getBoundingClientRect(), p = 6, sp = $('spot');
        sp.style.left = (r.left - p) + 'px'; sp.style.top = (r.top - p) + 'px'; sp.style.width = (r.width + p * 2) + 'px'; sp.style.height = (r.height + p * 2) + 'px';
        const cb = $('coachBox');
        if (r.top + r.height / 2 > innerHeight / 2) { cb.style.top = Math.max(10, r.top - p - cb.offsetHeight - 14) + 'px'; cb.style.bottom = ''; }
        else { cb.style.top = Math.min(innerHeight - cb.offsetHeight - 10, r.bottom + p + 14) + 'px'; cb.style.bottom = ''; }
      };
      $('coachText').innerHTML = st.text;
      $('coachNext').classList.toggle('hidden', !!st.wait);
      place(); requestAnimationFrame(place);
      tutLock = st.lock || null;
      if (st.wait) await st.wait();
      else await new Promise(res => { $('coachNext').onclick = res; });
    }
    tutLock = null; box.classList.add('hidden');
  }

  // ---------- title ----------
  function title() {
    FX.mood('calm');
    const saved = localStorage.getItem(SAVE);
    $('btnContinue').classList.toggle('hidden', !saved);
    $('bestLine').textContent = meta.runs ? `Best hand ${fmt(meta.best)}  ·  Furthest sector ${meta.bestSector}  ·  Skies charted ${meta.wins}` : '';
    const tc = $('titleCards'); tc.innerHTML = '';
    [[14, 'sun'], [13, 'nebula'], [7, 'star'], [12, 'moon'], [10, 'sun']].forEach(([r, s], i) => {
      const el = cardEl({ id: -1 - i, rank: r, suit: s }, 'sway'); const d = i - 2;
      el.style.transform = `translate(calc(-50% + ${d * 34}px), ${d * d * 5}px) rotate(${d * 9}deg)`; el.style.setProperty('--d', -i * .4 + 's'); tc.appendChild(el);
    });
    show('title');
  }
  const logo = 'STARCHART'; $('logo').innerHTML = [...logo].map((ch, i) => `<span style="animation-delay:${i * -0.18}s">${ch}</span>`).join('');
  function begin(seed) { run = SC.newRun(seed); meta.runs++; saveMeta(); sel = []; save(); mapScreen(); }
  $('btnNew').onclick = () => begin();
  $('btnContinue').onclick = () => { try { run = JSON.parse(localStorage.getItem(SAVE)); route(); } catch (e) { localStorage.removeItem(SAVE); title(); } };
  $('btnHow').onclick = rules;
  $('btnSettings1').onclick = settings;
  $('btnSeed').onclick = () => sheet(`<h2>Play a seed</h2><p style="text-align:center">Same seed, same sky. Share one and compare scores.</p><input id="seedIn" maxlength="12" placeholder="ORION7"><div class="btns"><button class="btn blue" id="seedGo">Start</button></div>`, s => {
    s.querySelector('#seedGo').onclick = () => { const v = s.querySelector('#seedIn').value.trim().toUpperCase(); if (!v) return; closeSheet(); begin(v); };
  });
  function route() {
    if (!run) return title();
    if (run.phase === 'map') mapScreen();
    else if (run.phase === 'play') playScreen(true);
    else if (run.phase === 'cleared') { playScreen(); cleared(); }
    else if (run.phase === 'shop') shopScreen();
    else endScreen();
  }

  // ---------- night select ----------
  function mapScreen() {
    FX.mood('calm');
    $('mapDust').textContent = run.dust; $('mapSeed').textContent = run.seed; $('mapSector').textContent = run.sector + 1;
    const box = $('nights'); box.innerHTML = '';
    for (let n = 0; n < CONFIG.nightsPerSector; n++) {
      const isE = n === CONFIG.nightsPerSector - 1; const e = isE ? SC.ECL[run.eclipses[run.sector]] : null; const ns = NIGHT_STYLE[n];
      const d = document.createElement('div');
      d.className = 'panel night' + (n < run.night ? ' done' : n === run.night ? ' now' : '') + (isE ? ' eclipse' : '');
      const state = n < run.night ? 'Charted' : n === run.night ? 'Select' : 'Upcoming';
      d.innerHTML = `<div class="n-name">${CONFIG.nightNames[n]}</div><div class="n-badge" style="background:${ns.c}">${ns.g + VS}</div>
        <div class="n-desc">${isE ? e.name + '<br>' + e.text : '&nbsp;'}</div>
        <div class="n-target"><span class="lbl">Score at least</span><b>${fmt(SC.targetFor(run, run.sector, n))}</b><span class="n-reward">Reward ${'✺'.repeat(CONFIG.nightReward[n])}</span></div>
        <button class="btn ${n === run.night ? 'orange' : 'grey'}" ${n === run.night ? '' : 'disabled'}>${state}</button>`;
      if (n === run.night) d.querySelector('button').onclick = startNight;
      box.appendChild(d);
    }
    cometRow($('mapComets'));
    show('map');
    if (!meta.tut.map) {
      meta.tut.map = 1; saveMeta();
      setTimeout(() => coach([
        { el: '.night.now', text: 'Each sector has three nights. Beat a night\'s target score to move on. The third night is an <b>Eclipse</b> with a nasty twist.' },
        { el: '#mapComets', text: 'Your <b>Comets</b> sit up here. They change how every hand scores. You\'ll buy them between nights.' }
      ]), 350);
    }
  }
  function startNight() {
    SC.startNight(run); sel = []; save();
    if (SC.currentEclipse(run)) sfx('eclipse');
    playScreen(true);
  }

  // ---------- play ----------
  function sortedHand() {
    const h = run.hand.slice(); const so = SUITS.map(s => s.id);
    return sortBy === 'rank' ? h.sort((a, b) => b.rank - a.rank || so.indexOf(a.suit) - so.indexOf(b.suit)) : h.sort((a, b) => so.indexOf(a.suit) - so.indexOf(b.suit) || b.rank - a.rank);
  }
  function playScreen(deal) {
    const e = SC.currentEclipse(run) && SC.ECL[SC.currentEclipse(run)];
    FX.mood(e ? 'eclipse' : run.night === 1 ? 'midnight' : 'calm');
    const ns = NIGHT_STYLE[run.night];
    $('nightName').textContent = `${CONFIG.nightNames[run.night]}  ${run.sector + 1}/8`;
    $('nightBadge').style.background = ns.c; $('nightBadge').textContent = ns.g + VS;
    $('blindPanel').style.borderColor = e ? '#c0455d' : '';
    $('eclipseNote').classList.toggle('hidden', !e); if (e) $('eclipseNote').textContent = e.name + ': ' + e.text;
    $('played').innerHTML = ''; $('lines').innerHTML = ''; $('handinfo').classList.remove('fire');
    hud(); cometRow($('playComets')); show('play'); sizeCards(); drawHand(deal); updateReadout();
    if (deal && !meta.tut.play) { meta.tut.play = 1; saveMeta(); setTimeout(playTutorial, 700); }
  }
  function hud() {
    $('target').textContent = fmt(run.target); $('score').textContent = fmt(run.score);
    $('sightings').textContent = run.sightings; $('clouds').textContent = run.clouds; $('dust').textContent = run.dust;
    $('deckCount').textContent = `${run.deck.length}/52 in deck`;
  }
  function drawHand(deal) {
    const box = $('hand'); box.innerHTML = '';
    sortedHand().forEach((c, i) => {
      const el = cardEl(c, 'sway' + (sel.includes(c.id) ? ' sel' : ''));
      el.style.setProperty('--d', (i * -0.33) + 's');
      el.onclick = () => toggle(c.id); box.appendChild(el);
    });
    layoutHand(deal);
    if (deal) box.querySelectorAll('.card').forEach((el, i) => setTimeout(() => sfx('deal', 0), i * 45));
  }
  function layoutHand(deal) {
    const box = $('hand'); const els = [...box.querySelectorAll('.card')]; const n = els.length; if (!n) return;
    const W = box.clientWidth, cw = els[0].offsetWidth;
    const step = n > 1 ? Math.min(cw * 1.04, (W - cw) / (n - 1)) : 0;
    const x0 = (W - (step * (n - 1) + cw)) / 2, mid = (n - 1) / 2;
    els.forEach((el, i) => {
      const d = i - mid, lift = sel.includes(+el.dataset.id) ? -24 : 0;
      const tf = `translate(${x0 + i * step}px, ${d * d * 1.8 + lift}px) rotate(${d * 2.6}deg)`;
      if (deal) {
        el.style.transition = 'none'; el.style.transform = `translate(${W + 40}px, 40px) rotate(20deg)`;
        setTimeout(() => { el.style.transition = 'transform .28s steps(6)'; el.style.transform = tf; }, 40 + i * 45);
        setTimeout(() => { el.style.transition = ''; }, 400 + i * 45);
      } else el.style.transform = tf;
      el.style.zIndex = i;
    });
  }
  function toggle(id) {
    if (busy) return;
    const i = sel.indexOf(id);
    if (i >= 0) { sel.splice(i, 1); sfx('deselect'); }
    else { if (sel.length >= CONFIG.maxPlay) { sfx('deny'); return toast('Five stars at most'); } sel.push(id); sfx('select'); }
    buzz(8);
    document.querySelectorAll('#hand .card').forEach(el => el.classList.toggle('sel', sel.includes(+el.dataset.id)));
    layoutHand(); updateReadout(); emit('sel', sel.slice());
  }
  function updateReadout() {
    const p = sel.length ? SC.preview(run, sel) : null;
    if (!p) { $('conName').innerHTML = '&nbsp;'; $('rLight').textContent = '0'; $('rGlow').textContent = '0'; }
    else { const lv = run.levels[p.type] || 1; $('conName').innerHTML = SC.CON[p.type].name + `<span class="lvl">lvl.${lv}</span>`; const base = p.steps[0]; $('rLight').textContent = fmt(base.light); $('rGlow').textContent = num(base.glow); }
    $('btnPlay').disabled = !sel.length || busy; $('btnCloud').disabled = !sel.length || run.clouds <= 0 || busy;
  }
  function bump(el, v) { el.textContent = v; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  function connect(els) {
    const svg = $('lines'); svg.innerHTML = ''; const box = svg.getBoundingClientRect();
    const pts = els.map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height * .5 - box.top]; });
    for (let i = 1; i < pts.length; i++) {
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', pts[i - 1][0]); l.setAttribute('y1', pts[i - 1][1]); l.setAttribute('x2', pts[i][0]); l.setAttribute('y2', pts[i][1]);
      l.style.animationDelay = (i - 1) * 80 + 'ms'; svg.appendChild(l);
    }
  }
  $('btnPlay').onclick = async () => {
    if (busy || !sel.length || (tutLock && tutLock !== 'play')) return; busy = true; updateReadout();
    if (tutLock === 'play') $('coach').classList.add('hidden');
    const chosen = run.hand.filter(c => sel.includes(c.id)).sort((a, b) => sel.indexOf(a.id) - sel.indexOf(b.id));
    const before = run.score;
    const res = SC.play(run, sel.slice()); sel = []; save();
    const pbox = $('played'); pbox.innerHTML = ''; const scoringIds = new Set(res.scoring.map(c => c.id));
    const els = chosen.map(c => { const el = cardEl(c, scoringIds.has(c.id) ? '' : 'dim'); pbox.appendChild(el); return el; });
    document.querySelectorAll('#hand .card').forEach(el => { if (chosen.some(c => c.id === +el.dataset.id)) el.style.visibility = 'hidden'; });
    $('conName').innerHTML = SC.CON[res.type].name + `<span class="lvl">lvl.${run.levels[res.type] || 1}</span>`;
    sfx('deal'); await wait(160);
    connect(els.filter((_, i) => scoringIds.has(chosen[i].id)));
    let prev = res.steps[0], step = 0;
    bump($('rLight'), fmt(prev.light)); bump($('rGlow'), num(prev.glow)); await wait(260);
    for (const st of res.steps.slice(1)) {
      const dL = st.light - prev.light, dG = st.glow - prev.glow, mul = prev.glow ? st.glow / prev.glow : 1;
      let anchor = null;
      if (st.kind === 'card') {
        anchor = els[chosen.findIndex(c => c.id === st.id)];
        if (anchor) { anchor.classList.remove('hit'); void anchor.offsetWidth; anchor.classList.add('hit', 'scoring'); if (st.blocked) anchor.classList.add('blocked'); }
      } else {
        anchor = document.querySelector(`#playComets .comet[data-id="${st.id}"]`);
        if (anchor) { anchor.classList.remove('fire'); void anchor.offsetWidth; anchor.classList.add('fire'); }
      }
      if (anchor) {
        const [x, , r] = centerOf(anchor);
        if (dL) { FX.floatText(x, r.top - 6, '+' + fmt(dL), 'l'); sfx('chip', step); }
        const isMul = dG && ((st.kind === 'comet' && SC.COMET[st.id] && SC.COMET[st.id].onFinal) || (st.kind === 'card' && !Number.isInteger(Math.round(dG * 1000) / 1000)));
        if (isMul) { FX.floatText(x, r.top - 6 - (dL ? 24 : 0), '×' + num(mul), 'g'); sfx('times'); FX.shake(undefined, 4); }
        else if (dG) { FX.floatText(x, r.top - 6 - (dL ? 24 : 0), '+' + num(dG) + ' Glow', 'g'); sfx('glow', step); }
        if (st.blocked) { FX.floatText(x, r.top - 6, 'Eclipsed', 'g'); sfx('deny'); }
      }
      if (dL) bump($('rLight'), fmt(st.light));
      if (dG) bump($('rGlow'), num(st.glow));
      buzz(10); step++; prev = st;
      await wait(Math.max(150, 300 - step * 12));
    }
    // multiply
    sfx('times'); bump($('rLight'), fmt(prev.light)); bump($('rGlow'), num(prev.glow));
    const brd = $('board'); const pop = document.createElement('div'); pop.className = 'total-pop'; pop.textContent = fmt(res.total); brd.appendChild(pop);
    const big = res.total >= run.target * 0.5 || before + res.total >= run.target;
    if (big) { $('handinfo').classList.add('fire'); FX.surge(1200); FX.shake(undefined, 7); const [bx, by] = centerOf(brd); FX.burst(bx, by, '#ffb000', 22); }
    sfx('total', big); buzz(big ? 60 : 30);
    await wait(300);
    const t0 = performance.now(); const dur = 520;
    await new Promise(done => { (function tick(now) { const k = Math.min(1, (now - t0) / dur); $('score').textContent = fmt(before + res.total * k); k < 1 ? requestAnimationFrame(tick) : done(); })(t0); });
    await wait(500); pop.remove(); $('handinfo').classList.remove('fire');
    if (res.total > meta.best) { meta.best = res.total; saveMeta(); }
    busy = false;
    if (run.phase === 'play') { $('played').innerHTML = ''; $('lines').innerHTML = ''; hud(); drawHand(true); updateReadout(); }
    else if (run.phase === 'cleared') cleared();
    else endScreen();
    emit('played', res);
  };
  $('btnCloud').onclick = () => {
    if (busy || !sel.length || tutLock) return;
    try { SC.discard(run, sel.slice()); } catch (e) { sfx('deny'); return toast(e.message); }
    sel = []; save(); sfx('cloud'); buzz(12); hud(); drawHand(true); updateReadout();
  };
  $('sortRank').onclick = () => { sortBy = 'rank'; drawHand(); };
  $('sortSuit').onclick = () => { sortBy = 'suit'; drawHand(); };

  async function playTutorial() {
    if (!$('play').classList.contains('active')) return;
    const byRank = {}; run.hand.forEach(c => (byRank[c.rank] = byRank[c.rank] || []).push(c));
    const pair = Object.values(byRank).filter(g => g.length >= 2).sort((a, b) => b[0].rank - a[0].rank)[0];
    const goal = pair ? pair.slice(0, 2).map(c => c.id) : [run.hand.slice().sort((a, b) => b.rank - a.rank)[0].id];
    const goalTxt = pair ? `Tap the two <b>${rankLabel(pair[0].rank)}s</b> to make a <b>Binary</b> (a pair).` : 'Tap your highest star.';
    await coach([
      { el: '#hand', text: 'Welcome, stargazer! These are your <b>stars</b>. You play up to 5 at a time to form a constellation, like a poker hand.' },
      { el: '#hand', text: goalTxt, lock: 'select', wait: () => new Promise(res => { const chk = s => { if (goal.every(id => s.includes(id)) && s.length === goal.length) { bus.sel = bus.sel.filter(f => f !== chk); res(); } }; on('sel', chk); }) },
      { el: '#handinfo', text: 'Your score is <span class="chipL">Light</span> × <span class="chipG">Glow</span>. Each scoring star adds its Light too, so high stars are worth more.' },
      { el: '#btnPlay', text: 'Tap <b>Sight</b> to score it!', lock: 'play', wait: () => once('played') },
      { el: '.hud', text: 'Reach the <b>target</b> before your Sightings run out. Leftover Sightings pay extra Stardust.' },
      { el: '#btnCloud', text: 'Bad stars? Select up to 5 and tap <b>Cloud</b> to swap them. You only get a few per night.' }
    ]);
  }

  // ---------- night cleared ----------
  function cleared() {
    meta.bestSector = Math.max(meta.bestSector, run.sector + 1); saveMeta();
    const r = run.reward || { base: 0, sightings: 0, comets: 0, total: 0 };
    hud(); sfx('win'); FX.mood('win'); FX.surge(1500);
    sheet(`<h2>${CONFIG.nightNames[run.night]} charted!</h2><p style="text-align:center">Scored <b>${fmt(run.score)}</b> of ${fmt(run.target)}</p>
      <table><tr><td>Night reward</td><td class="gold">+${r.base} ✺</td></tr><tr><td>${run.sightings} Sightings left</td><td class="gold">+${r.sightings} ✺</td></tr>${r.comets ? `<tr><td>Comets</td><td class="gold">+${r.comets} ✺</td></tr>` : ''}<tr><th>Cash out</th><th class="gold">+${r.total} ✺</th></tr></table>
      <div class="btns"><button class="btn orange big" id="toShop">Cash Out</button></div>`, s => {
      s.querySelector('#toShop').onclick = () => { closeSheet(); sfx('buy'); SC.advance(run); save(); shopScreen(); };
    }, false);
  }

  // ---------- shop ----------
  function shopScreen() {
    FX.mood('shop');
    const s = run.shop; $('shopDust').textContent = run.dust;
    const box = $('offers'); box.innerHTML = '';
    if (!s.comets.length) box.innerHTML = '<p class="hint" style="align-self:center">Sold out. Reroll for more.</p>';
    s.comets.forEach(id => {
      const c = SC.COMET[id]; const d = document.createElement('div'); d.className = 'offer';
      d.appendChild(cometEl(id, () => sheet(`<h2>${c.name}</h2><p style="text-align:center">${c.text}</p>`)));
      d.insertAdjacentHTML('beforeend', `<div class="desc">${c.text}</div><button class="btn blue">Buy ✺${c.cost}</button>`);
      const b = d.querySelector('button'); b.disabled = run.dust < c.cost || run.comets.length >= CONFIG.cometSlots;
      b.onclick = () => { try { SC.buyComet(run, id); sfx('buy'); buzz(20); const [x, y] = centerOf(b); FX.burst(x, y, '#ffc53d'); save(); shopScreen(); } catch (e) { sfx('deny'); toast(e.message); } };
      box.appendChild(d);
    });
    const con = SC.CON[s.telescope]; const lv = run.levels[s.telescope] || 1;
    $('telescope').innerHTML = s.telescopeBought ? `<div class="pack" style="opacity:.4">🔭${VS}</div><div class="t-txt"><b>${con.name}</b> is now lvl.${lv}</div>` :
      `<div class="pack">🔭${VS}</div><div class="t-txt"><b>Telescope: ${con.name}</b><br>lvl.${lv} → ${lv + 1}<br><span class="chipL">+${con.perLevel[0]} Light</span> <span class="chipG">+${con.perLevel[1]} Glow</span></div><button class="btn blue tiny" id="buyTel">✺${CONFIG.telescopeCost}</button>`;
    const bt = $('buyTel'); if (bt) { bt.disabled = run.dust < CONFIG.telescopeCost; bt.onclick = () => { try { SC.buyTelescope(run); sfx('buy'); buzz(20); save(); shopScreen(); } catch (e) { sfx('deny'); toast(e.message); } }; }
    $('btnReroll').innerHTML = `Reroll<br>✺${s.reroll}`; $('btnReroll').disabled = run.dust < s.reroll;
    cometRow($('shopComets'), ownedComet);
    show('shop');
    if (!meta.tut.shop) {
      meta.tut.shop = 1; saveMeta();
      setTimeout(() => coach([
        { el: '#offers', text: 'Welcome to the <b>Observatory</b>. Comets bend every hand you play. Buy one if you can afford it. You can hold 5.' },
        { el: '#telescope', text: 'A <b>Telescope</b> levels up one constellation for the rest of the run.' },
        { el: '#btnLeave', text: 'Save some Stardust if you like, then head to the next night.' }
      ]), 300);
    }
  }
  function ownedComet(id) {
    const c = SC.COMET[id]; const i = run.comets.indexOf(id);
    sheet(`<h2>${c.name}</h2><p style="text-align:center">${c.text}</p><p style="color:var(--mute);text-align:center;font-size:13px">Comets fire left to right. Put × Glow comets last.</p>
      <div class="btns"><div class="menu-row"><button class="btn grey" id="mvL" ${i === 0 ? 'disabled' : ''}>◀ Move</button><button class="btn grey" id="mvR" ${i === run.comets.length - 1 ? 'disabled' : ''}>Move ▶</button></div>
      <button class="btn red" id="sell">Sell ✺${SC.sellValue(id)}</button></div>`, s => {
      s.querySelector('#mvL').onclick = () => { SC.moveComet(run, id, -1); save(); closeSheet(); shopScreen(); };
      s.querySelector('#mvR').onclick = () => { SC.moveComet(run, id, 1); save(); closeSheet(); shopScreen(); };
      s.querySelector('#sell').onclick = () => { SC.sellComet(run, id); sfx('buy'); save(); closeSheet(); shopScreen(); };
    });
  }
  $('btnReroll').onclick = () => { try { SC.reroll(run); save(); shopScreen(); } catch (e) { sfx('deny'); toast(e.message); } };
  $('btnLeave').onclick = () => { SC.leaveShop(run); save(); mapScreen(); };

  // ---------- end ----------
  function endScreen() {
    const won = run.phase === 'won';
    if (won) meta.wins++;
    meta.bestSector = Math.max(meta.bestSector, run.sector + 1); saveMeta();
    FX.mood(won ? 'win' : 'eclipse'); sfx(won ? 'win' : 'lose');
    $('endGlyph').textContent = won ? '✦' : '☾' + VS;
    $('endTitle').textContent = won ? 'Sky Charted!' : 'Game Over';
    $('endSub').textContent = won ? 'Every Eclipse cleared. Try a new seed.' : `${fmt(run.score)} of ${fmt(run.target)} · Sector ${run.sector + 1}, ${CONFIG.nightNames[run.night]}`;
    $('endStats').innerHTML = [['Best hand', fmt(run.stats.best)], ['Top constellation', run.stats.bestType ? SC.CON[run.stats.bestType].name : '—'], ['Hands sighted', run.stats.hands], ['Seed', run.seed]].map(([k, v]) => `<div><span class="lbl">${k}</span><b>${v}</b></div>`).join('');
    localStorage.removeItem(SAVE);
    show('end');
  }
  $('btnAgain').onclick = () => begin();
  $('btnHome').onclick = () => { run = null; title(); };

  window.handleBack = () => {
    if (!$('coach').classList.contains('hidden')) return true;
    if (!$('modal').classList.contains('hidden')) { if ($('sheet').querySelector('[data-close]')) closeSheet(); return true; }
    if ($('title').classList.contains('active')) return false;
    if (run && !busy) { title(); return true; }
    return false;
  };
  window.__sc = { get run() { return run; }, meta };
  sizeCards(); title();
})();
