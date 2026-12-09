/* Starchart UI layer. All rules live in core.js; this file only draws and calls it. */
(function () {
  const { CONFIG, SUITS, RANK_LABEL, lightOf, CONSTELLATIONS, COMETS } = SC_DATA;
  const SUIT = Object.fromEntries(SUITS.map(s => [s.id, s]));
  const GLYPH = { ember: '🔥', halley: '☄', solar: '☀', tidal: '☾', blue: '★', violet: '✺', twins: '♊', small: '•', royal: '♛', path: '➶', swarm: '✷', frugal: '☁', echo: '◎', miser: '✺', core: '●', aurora: '❖', ace: '✧' };
  const $ = id => document.getElementById(id);
  const SAVE = 'starchart.run.v1', META = 'starchart.meta.v1';
  let run = null, sel = [], sortBy = 'rank', busy = false;
  let meta = JSON.parse(localStorage.getItem(META) || '{"best":0,"bestSector":0,"runs":0,"wins":0}');

  const buzz = ms => { try { window.SCNative && SCNative.vibrate(ms); } catch (e) {} };
  const save = () => { if (run && run.phase !== 'won' && run.phase !== 'lost') localStorage.setItem(SAVE, JSON.stringify(run)); else localStorage.removeItem(SAVE); };
  const saveMeta = () => localStorage.setItem(META, JSON.stringify(meta));
  const fmt = n => (n >= 1e12 ? (n / 1e12).toFixed(2) + 'T' : n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : Math.round(n).toLocaleString('en-US'));
  const rankLabel = r => RANK_LABEL[r] || String(r);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 1600); }
  function show(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === id)); }

  // ---------- Starfield ----------
  const sky = $('sky'), g = sky.getContext('2d'); let stars = [];
  function sizeSky() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    sky.width = innerWidth * dpr; sky.height = innerHeight * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = Array.from({ length: Math.round(innerWidth * innerHeight / 3500) }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: Math.random() * 1.3 + .2, p: Math.random() * 6.28, s: Math.random() * .02 + .005 }));
  }
  function drawSky() {
    const grd = g.createLinearGradient(0, 0, 0, innerHeight); grd.addColorStop(0, '#070a1c'); grd.addColorStop(1, '#151a45');
    g.fillStyle = grd; g.fillRect(0, 0, innerWidth, innerHeight);
    for (const s of stars) { s.p += s.s; g.globalAlpha = .35 + .65 * Math.abs(Math.sin(s.p)); g.fillStyle = '#fff'; g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.28); g.fill(); }
    g.globalAlpha = 1; requestAnimationFrame(drawSky);
  }
  addEventListener('resize', sizeSky); sizeSky(); drawSky();

  // ---------- Pieces ----------
  function cardEl(c, extra = '') {
    const s = SUIT[c.suit]; const el = document.createElement('div');
    el.className = 'card ' + extra; el.style.color = s.color; el.dataset.id = c.id;
    el.innerHTML = `<span class="rk">${rankLabel(c.rank)}</span><span class="sg">${s.glyph}</span><span class="lt">+${lightOf(c.rank)}</span>`;
    return el;
  }
  function cometEl(id, onTap) {
    const c = SC.COMET[id]; const el = document.createElement('div');
    el.className = 'comet r' + c.rarity; el.dataset.id = id;
    el.innerHTML = `<span class="g">${GLYPH[id] || '☄'}</span>${c.name}`;
    el.onclick = () => onTap ? onTap(id) : sheet(`<h2>${GLYPH[id] || ''} ${c.name}</h2><p>${c.text}</p>`);
    return el;
  }
  function cometBar(box, onTap) {
    box.innerHTML = '';
    run.comets.forEach(id => box.appendChild(cometEl(id, onTap)));
    for (let i = run.comets.length; i < CONFIG.cometSlots; i++) { const e = document.createElement('div'); e.className = 'comet empty'; e.textContent = '·'; box.appendChild(e); }
  }

  // ---------- Modal ----------
  function sheet(html, onReady) {
    $('sheet').innerHTML = html + '<div class="btns"><button class="btn ghost" data-close>Close</button></div>';
    $('modal').classList.remove('hidden');
    $('sheet').querySelectorAll('[data-close]').forEach(b => b.onclick = closeSheet);
    onReady && onReady($('sheet'));
  }
  function closeSheet() { $('modal').classList.add('hidden'); }
  $('modal').onclick = e => { if (e.target.id === 'modal') closeSheet(); };

  function howTo() {
    sheet(`<h2>How to play</h2>
      <p>Each night you draw 8 stars. Pick up to 5 and <b>Sight</b> them to form a constellation. Its score is <span style="color:var(--light)">Light</span> × <span style="color:var(--glow)">Glow</span>.</p>
      <p>Reach the target before your 4 Sightings run out. <b>Clouds</b> let you swap up to 5 stars instead.</p>
      <p>Every sector has three nights. The third is an <b>Eclipse</b> with a twist. Clear 8 sectors to chart the whole sky.</p>
      <p>Spend Stardust in the Observatory on <b>Comets</b>, which bend every hand, and <b>Telescopes</b>, which level up a constellation. Leftover Sightings pay extra Stardust.</p>
      ${conTable()}`);
  }
  function conTable() {
    const lv = (run && run.levels) || {};
    return `<table><tr><th>Constellation</th><th>Light × Glow</th><th>Lv</th></tr>${CONSTELLATIONS.slice().reverse().map(c => { const l = lv[c.id] || 1; return `<tr><td><b>${c.name}</b><br><small style="color:var(--mute)">${c.desc}</small></td><td>${c.light + (l - 1) * c.perLevel[0]} × ${c.glow + (l - 1) * c.perLevel[1]}</td><td>${l}</td></tr>`; }).join('')}</table>`;
  }
  function menu() {
    sheet(`<h2>Paused</h2><p>Seed <b>${run.seed}</b>. Your run saves automatically.</p>${conTable()}
      <div class="btns"><button class="btn ghost" id="mHow">How to play</button><button class="btn ghost" id="mQuit">Abandon run</button><button class="btn ghost" id="mTitle">Back to title</button></div>`, s => {
      s.querySelector('#mHow').onclick = howTo;
      s.querySelector('#mTitle').onclick = () => { closeSheet(); title(); };
      s.querySelector('#mQuit').onclick = () => { if (confirm('Abandon this run?')) { localStorage.removeItem(SAVE); run = null; closeSheet(); title(); } };
    });
  }
  ['btnMenu1', 'btnMenu2', 'btnMenu3'].forEach(id => $(id).onclick = menu);

  // ---------- Title ----------
  function title() {
    const saved = localStorage.getItem(SAVE);
    $('btnContinue').classList.toggle('hidden', !saved);
    $('bestLine').textContent = meta.runs ? `Best hand ${fmt(meta.best)} · Furthest sector ${meta.bestSector} · Charts completed ${meta.wins}` : '';
    show('title');
  }
  function begin(seed) { run = SC.newRun(seed); meta.runs++; saveMeta(); sel = []; save(); mapScreen(); }
  $('btnNew').onclick = () => begin();
  $('btnContinue').onclick = () => { try { run = JSON.parse(localStorage.getItem(SAVE)); route(); } catch (e) { localStorage.removeItem(SAVE); title(); } };
  $('btnHow').onclick = howTo;
  $('btnSeed').onclick = () => sheet(`<h2>Play a seed</h2><p>Same seed, same sky: share it with a friend and compare scores.</p><input id="seedIn" maxlength="12" placeholder="ORION7"><div class="btns"><button class="btn primary" id="seedGo">Start</button></div>`, s => {
    s.querySelector('#seedGo').onclick = () => { const v = s.querySelector('#seedIn').value.trim().toUpperCase(); if (!v) return; closeSheet(); begin(v); };
  });
  function route() {
    if (!run) return title();
    if (run.phase === 'map') mapScreen();
    else if (run.phase === 'play') playScreen();
    else if (run.phase === 'cleared') cleared();
    else if (run.phase === 'shop') shopScreen();
    else endScreen();
  }

  // ---------- Map ----------
  function mapScreen() {
    $('mapDust').textContent = run.dust; $('mapSeed').textContent = 'Seed ' + run.seed;
    $('mapSector').textContent = `Sector ${run.sector + 1} of ${CONFIG.sectors}`;
    const box = $('nights'); box.innerHTML = '';
    for (let n = 0; n < CONFIG.nightsPerSector; n++) {
      const isE = n === CONFIG.nightsPerSector - 1; const e = isE ? SC.ECL[run.eclipses[run.sector]] : null;
      const d = document.createElement('div');
      d.className = 'night' + (n < run.night ? ' done' : n === run.night ? ' now' : '') + (isE ? ' eclipse' : '');
      d.innerHTML = `<div><div class="n-name">${CONFIG.nightNames[n]}${isE ? ': ' + e.name : ''}</div><div class="n-sub">${isE ? e.text : 'Reward ' + CONFIG.nightReward[n] + ' Stardust'}</div></div><div class="n-target">${fmt(SC.targetFor(run, run.sector, n))}</div>`;
      box.appendChild(d);
    }
    cometBar($('mapComets'));
    $('btnStartNight').textContent = 'Begin ' + CONFIG.nightNames[run.night];
    show('map');
  }
  $('btnStartNight').onclick = () => { SC.startNight(run); sel = []; save(); playScreen(true); };

  // ---------- Play ----------
  function sortedHand() {
    const h = run.hand.slice(); const so = SUITS.map(s => s.id);
    return sortBy === 'rank' ? h.sort((a, b) => b.rank - a.rank || so.indexOf(a.suit) - so.indexOf(b.suit)) : h.sort((a, b) => so.indexOf(a.suit) - so.indexOf(b.suit) || b.rank - a.rank);
  }
  function playScreen(deal) {
    const e = SC.currentEclipse(run) && SC.ECL[SC.currentEclipse(run)];
    $('nightName').textContent = `${run.sector + 1}-${run.night + 1} · ${CONFIG.nightNames[run.night]}`;
    $('eclipseNote').classList.toggle('hidden', !e); if (e) $('eclipseNote').textContent = e.name + ': ' + e.text;
    $('played').innerHTML = ''; $('lines').innerHTML = '';
    hud(); cometBar($('playComets')); drawHand(deal); updateReadout(); show('play');
  }
  function hud() {
    $('target').textContent = fmt(run.target); $('score').textContent = fmt(run.score);
    $('sightings').textContent = run.sightings; $('clouds').textContent = run.clouds; $('dust').textContent = run.dust;
  }
  function drawHand(deal) {
    const box = $('hand'); box.innerHTML = '';
    sortedHand().forEach((c, i) => {
      const el = cardEl(c, (sel.includes(c.id) ? 'sel' : '') + (deal ? ' deal' : ''));
      if (deal) el.style.animationDelay = i * 40 + 'ms';
      el.onclick = () => toggle(c.id); box.appendChild(el);
    });
  }
  function toggle(id) {
    if (busy) return;
    const i = sel.indexOf(id);
    if (i >= 0) sel.splice(i, 1); else { if (sel.length >= CONFIG.maxPlay) return toast('Five stars at most'); sel.push(id); }
    buzz(8);
    document.querySelectorAll('#hand .card').forEach(el => el.classList.toggle('sel', sel.includes(+el.dataset.id)));
    updateReadout();
  }
  function updateReadout() {
    const p = sel.length ? SC.preview(run, sel) : null;
    if (!p) { $('conName').textContent = 'Pick up to 5 stars'; $('rLight').textContent = '0'; $('rGlow').textContent = '0'; }
    else { const lv = run.levels[p.type] || 1; $('conName').innerHTML = SC.CON[p.type].name + (lv > 1 ? `<span class="lvl">Lv ${lv}</span>` : ''); const base = p.steps[0]; $('rLight').textContent = fmt(base.light); $('rGlow').textContent = base.glow; }
    $('btnPlay').disabled = !sel.length || busy; $('btnCloud').disabled = !sel.length || run.clouds <= 0 || busy;
  }
  function bump(el, v) { el.textContent = v; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  function connect(els) {
    const svg = $('lines'); svg.innerHTML = ''; const box = svg.getBoundingClientRect();
    const pts = els.map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height * .45 - box.top]; });
    for (let i = 1; i < pts.length; i++) {
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', pts[i - 1][0]); l.setAttribute('y1', pts[i - 1][1]); l.setAttribute('x2', pts[i][0]); l.setAttribute('y2', pts[i][1]);
      l.style.animationDelay = (i - 1) * 90 + 'ms'; svg.appendChild(l);
    }
  }
  $('btnPlay').onclick = async () => {
    if (busy || !sel.length) return; busy = true; updateReadout();
    const chosen = run.hand.filter(c => sel.includes(c.id));
    const before = run.score;
    const res = SC.play(run, sel.slice()); sel = []; save();
    // animate: show the played cards, connect scoring stars, tick Light/Glow per step
    const pbox = $('played'); pbox.innerHTML = ''; const scoringIds = new Set(res.scoring.map(c => c.id));
    const els = chosen.map(c => { const el = cardEl(c, scoringIds.has(c.id) ? '' : 'dim'); pbox.appendChild(el); return el; });
    document.querySelectorAll('#hand .card').forEach(el => { if (chosen.some(c => c.id === +el.dataset.id)) el.style.visibility = 'hidden'; });
    $('conName').innerHTML = SC.CON[res.type].name;
    await wait(120); connect(els.filter((_, i) => scoringIds.has(chosen[i].id)));
    for (const st of res.steps) {
      if (st.kind === 'card') { const el = els[chosen.findIndex(c => c.id === st.id)]; if (el) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit', 'scoring'); if (st.blocked) el.classList.add('blocked'); } buzz(10); }
      if (st.kind === 'comet') { const ce = document.querySelector(`#playComets .comet[data-id="${st.id}"]`); if (ce) { ce.classList.remove('pulse'); void ce.offsetWidth; ce.classList.add('pulse'); } buzz(18); }
      bump($('rLight'), fmt(st.light)); bump($('rGlow'), Math.round(st.glow * 100) / 100);
      await wait(st.kind === 'base' ? 200 : 260);
    }
    const pop = document.createElement('div'); pop.className = 'total-pop'; pop.textContent = '+' + fmt(res.total); document.querySelector('.board').appendChild(pop);
    buzz(40);
    const t0 = performance.now(); const dur = 500;
    await new Promise(done => { (function tick(now) { const k = Math.min(1, (now - t0) / dur); $('score').textContent = fmt(before + (res.total) * k); k < 1 ? requestAnimationFrame(tick) : done(); })(t0); });
    await wait(450); pop.remove();
    if (res.total > meta.best) { meta.best = res.total; saveMeta(); }
    busy = false;
    if (run.phase === 'play') { $('played').innerHTML = ''; $('lines').innerHTML = ''; hud(); drawHand(true); updateReadout(); }
    else if (run.phase === 'cleared') cleared();
    else endScreen();
  };
  $('btnCloud').onclick = () => {
    if (busy || !sel.length) return;
    try { SC.discard(run, sel.slice()); } catch (e) { return toast(e.message); }
    sel = []; save(); buzz(12); hud(); drawHand(true); updateReadout();
  };
  $('sortRank').onclick = () => { sortBy = 'rank'; drawHand(); };
  $('sortSuit').onclick = () => { sortBy = 'suit'; drawHand(); };

  // ---------- Night cleared ----------
  function cleared() {
    meta.bestSector = Math.max(meta.bestSector, run.sector + 1); saveMeta();
    const r = run.reward || { base: 0, sightings: 0, comets: 0, total: 0 };
    hud(); show('play');
    sheet(`<h2>${CONFIG.nightNames[run.night]} charted ✦</h2><p>You scored <b>${fmt(run.score)}</b> of ${fmt(run.target)}.</p>
      <table><tr><td>Night reward</td><td>+${r.base} ✺</td></tr><tr><td>Sightings left</td><td>+${r.sightings} ✺</td></tr>${r.comets ? `<tr><td>Comets</td><td>+${r.comets} ✺</td></tr>` : ''}<tr><th>Total</th><th>+${r.total} ✺</th></tr></table>
      <div class="btns"><button class="btn primary" id="toShop">Visit the Observatory</button></div>`, s => {
      s.querySelector('[data-close]').remove();
      s.querySelector('#toShop').onclick = () => { closeSheet(); SC.advance(run); save(); shopScreen(); };
    });
  }

  // ---------- Shop ----------
  function shopScreen() {
    const s = run.shop; $('shopDust').textContent = run.dust;
    const box = $('offers'); box.innerHTML = '';
    if (!s.comets.length) box.innerHTML = '<p class="sub">Sold out. Reroll for more.</p>';
    s.comets.forEach(id => {
      const c = SC.COMET[id]; const d = document.createElement('div'); d.className = 'offer r' + c.rarity;
      d.innerHTML = `<div class="o-g">${GLYPH[id] || '☄'}</div><div class="o-name">${c.name}</div><div class="o-text">${c.text}</div><button class="btn primary">Buy ${c.cost} ✺</button>`;
      const b = d.querySelector('button'); b.disabled = run.dust < c.cost || run.comets.length >= CONFIG.cometSlots;
      b.onclick = () => { try { SC.buyComet(run, id); buzz(20); save(); shopScreen(); } catch (e) { toast(e.message); } };
      box.appendChild(d);
    });
    const con = SC.CON[s.telescope]; const lv = run.levels[s.telescope] || 1;
    $('telescope').innerHTML = s.telescopeBought ? `<div class="t-txt">🔭 Telescope used. <b>${con.name}</b> is now Lv ${lv}.</div>` :
      `<div style="font-size:26px">🔭</div><div class="t-txt"><b>Telescope: ${con.name}</b><br>Lv ${lv} → ${lv + 1}: +${con.perLevel[0]} Light, +${con.perLevel[1]} Glow</div><button class="btn primary" id="buyTel">${CONFIG.telescopeCost} ✺</button>`;
    const bt = $('buyTel'); if (bt) { bt.disabled = run.dust < CONFIG.telescopeCost; bt.onclick = () => { try { SC.buyTelescope(run); buzz(20); save(); shopScreen(); } catch (e) { toast(e.message); } }; }
    $('btnReroll').textContent = `Reroll ${s.reroll} ✺`; $('btnReroll').disabled = run.dust < s.reroll;
    cometBar($('shopComets'), ownedComet);
    show('shop');
  }
  function ownedComet(id) {
    const c = SC.COMET[id]; const i = run.comets.indexOf(id);
    sheet(`<h2>${GLYPH[id] || ''} ${c.name}</h2><p>${c.text}</p><p style="color:var(--mute)">Comets trigger left to right. Order matters for ×Glow comets: put them last.</p>
      <div class="btns"><div class="row" style="margin:0"><button class="btn ghost" id="mvL" ${i === 0 ? 'disabled' : ''}>← Move</button><button class="btn ghost" id="mvR" ${i === run.comets.length - 1 ? 'disabled' : ''}>Move →</button></div>
      <button class="btn" id="sell">Sell for ${SC.sellValue(id)} ✺</button></div>`, s => {
      s.querySelector('#mvL').onclick = () => { SC.moveComet(run, id, -1); save(); closeSheet(); shopScreen(); };
      s.querySelector('#mvR').onclick = () => { SC.moveComet(run, id, 1); save(); closeSheet(); shopScreen(); };
      s.querySelector('#sell').onclick = () => { SC.sellComet(run, id); save(); closeSheet(); shopScreen(); };
    });
  }
  $('btnReroll').onclick = () => { try { SC.reroll(run); buzz(12); save(); shopScreen(); } catch (e) { toast(e.message); } };
  $('btnLeave').onclick = () => { SC.leaveShop(run); save(); mapScreen(); };

  // ---------- End ----------
  function endScreen() {
    const won = run.phase === 'won';
    if (won) meta.wins++;
    meta.bestSector = Math.max(meta.bestSector, run.sector + 1); saveMeta();
    $('endGlyph').textContent = won ? '✦' : '☾';
    $('endTitle').textContent = won ? 'The whole sky, charted' : 'The sky goes dark';
    $('endSub').textContent = won ? 'Every Eclipse cleared. Try a new seed.' : `You reached ${fmt(run.score)} of ${fmt(run.target)} in Sector ${run.sector + 1}, ${CONFIG.nightNames[run.night]}.`;
    $('endStats').innerHTML = [['Best hand', fmt(run.stats.best)], ['Best constellation', run.stats.bestType ? SC.CON[run.stats.bestType].name : '—'], ['Hands sighted', run.stats.hands], ['Seed', run.seed]].map(([k, v]) => `<div class="stat"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('');
    localStorage.removeItem(SAVE);
    show('end');
  }
  $('btnAgain').onclick = () => begin();
  $('btnHome').onclick = () => { run = null; title(); };

  // Android back button
  window.handleBack = () => {
    if (!$('modal').classList.contains('hidden')) { if ($('sheet').querySelector('[data-close]')) closeSheet(); return true; }
    if ($('title').classList.contains('active')) return false;
    if (run && !busy) { title(); return true; }
    return false;
  };
  window.__sc = { get run() { return run; } };
  title();
})();
