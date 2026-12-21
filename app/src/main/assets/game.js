/* Starchart UI layer. All rules live in core.js; this file draws, animates, plays sound and runs the tutorial. */
(function () {
  const { CONFIG, SUITS, RANK_LABEL, lightOf, CONSTELLATIONS, ENHANCEMENTS, EDITIONS, SEALS, PACKS } = SC_DATA;
  const SUIT = Object.fromEntries(SUITS.map(s => [s.id, s]));
  const SCOL = { sun: 'var(--s-sun)', moon: 'var(--s-moon)', star: 'var(--s-star)', nebula: 'var(--s-nebula)' };
  const VS = '\uFE0E';
  const GLYPH = { ember: '✸', halley: '☄', solar: '☼', tidal: '☾', blue: '★', violet: '✺', twins: 'Ⅱ', small: '∙', royal: '♛', path: '➶', swarm: '✷', frugal: '≋', echo: '◎', miser: '¤', core: '◉', aurora: '❖', ace: '✧', nova: '✶', odd: '⁂', even: '∷', tri: '△', longarc: '⌒', bloom: '❀', first: '☉', steady: '◌', deep: '⊙', opening: '▶', mine: '⛏', snow: '❄', empty: '○', engine: '⚙', accrete: '◍', queen: '♕', kingdom: '♔', lastlight: '☽', sunpair: '☀', wax: '✉', royalecho: '♚', lowtide: '≈', four: '⊞', smear: '◐', bank: '₪', astro: '✡', holo: '◫', trinary: '⟁', tetrad: '✠', spectrum: '✺', gravity: '⊛', horizon: '◎' };
  const CGLYPH = { forge: '✦', flame: '♨', pulse: '◈', hoard: '¤', anvil: '▣', prism: '◇', dawn: '☀', tide: '☾', spark: '★', veil: '✺', rise: '▲', cull: '✕', mirror: '⧉', purse: '✚', seer: '◉', gift: '☄', gleam: '✧' };
  const PGLYPH = { star: '★', chart: '✦', scope: '◎', wonder: '❂' };
  const NIGHT_STYLE = [{ c: '#2f7de1', g: '◐' }, { c: '#7b4fe0', g: '●' }, { c: '#d62a4f', g: '◉' }];
  const $ = id => document.getElementById(id);
  const SAVE = 'starchart.run.v1', META = 'starchart.meta.v1';
  let run = null, sel = [], sortBy = 'rank', busy = false, tutLock = null;
  let meta = Object.assign({ best: 0, bestSector: 0, runs: 0, wins: 0, tut: {} }, (() => { try { const m = JSON.parse(localStorage.getItem(META) || '{}'); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; } catch (e) { return {}; } })());
  meta.tut = meta.tut || {};

  const sfx = (n, a) => window.SFX && SFX.play(n, a);
  if (window.FX && FX.mood) { const m0 = FX.mood.bind(FX); FX.mood = n => { m0(n); window.SFX && SFX.track && SFX.track(n); }; }
  const buzz = ms => { try { window.SCNative && SCNative.vibrate(ms); } catch (e) {} };
  const save = () => { noteRun(); if (run && run.phase !== 'won' && run.phase !== 'lost') localStorage.setItem(SAVE, JSON.stringify(run)); else localStorage.removeItem(SAVE); };
  // Collection + achievements: every save folds what this run has seen into meta.
  meta.seen = Object.assign({ comets: {}, charts: {}, eclipses: {} }, meta.seen || {}); meta.ach = meta.ach || {};
  function noteRun() {
    if (!run) return;
    const S = meta.seen; let ch = false;
    const add = (box, id) => { if (id && !box[id]) { box[id] = 1; ch = true; } };
    (run.comets || []).forEach(id => add(S.comets, id)); (run.charts || []).forEach(id => add(S.charts, id)); if (run.lastChart) add(S.charts, run.lastChart);
    if (run.phase === 'play') add(S.eclipses, SC.currentEclipse(run));
    if (run.dust > (meta.maxDust || 0)) { meta.maxDust = run.dust; ch = true; }
    meta.typesPlayed = meta.typesPlayed || {}; for (const t of Object.keys(run.typeCount || {})) if (!meta.typesPlayed[t]) { meta.typesPlayed[t] = 1; ch = true; }
    const sk = (run.stats && run.stats.skips) || 0; if (sk > (meta.maxSkips || 0)) { meta.maxSkips = sk; ch = true; }
    if (ch) { saveMeta(); checkAch(); }
  }
  function checkAch() {
    const fresh = SC.newAchievements(meta); if (!fresh.length) return;
    fresh.forEach(id => { meta.ach[id] = Date.now(); }); saveMeta();
    const A = SC_DATA.ACHIEVEMENTS.find(a => a.id === fresh[0]);
    setTimeout(() => { sfx('chart'); buzz(30); achToast(A.name, fresh.length); }, 400);
  }
  function banner(text) { const b = document.createElement('div'); b.className = 'banner'; b.textContent = text; document.body.appendChild(b); FX.shake(undefined, 8); buzz(50); setTimeout(() => b.remove(), 1700); }
  function achToast(name, n = 1) {
    const t = document.createElement('div'); t.className = 'ach-toast'; t.innerHTML = `<span>🏆${VS}</span><div><small>Achievement</small>${n > 1 ? `<small class="ach-n">×${n}</small>` : ''}<b>${name}</b></div>`;
    document.body.appendChild(t); setTimeout(() => t.remove(), 3200);
  }
  const saveMeta = () => localStorage.setItem(META, JSON.stringify(meta));
  const fmt = n => FMT(n);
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
  document.documentElement.style.setProperty('--paper', `url(${ART.paper()})`);
  function sizeCards() {
    const vv = window.visualViewport, de = document.documentElement;
    const vw = Math.min(innerWidth || 9999, de.clientWidth || 9999, vv ? vv.width : 9999, screen.width || 9999);
    de.style.setProperty('--vw', vw + 'px');
    const W = Math.min(vw, 520, ($('app') && $('app').clientWidth) || 9999) - 20; // the web build can make the column narrower
    const cw = Math.max(40, Math.min(72, Math.floor((W - 8) / 6.6), Math.floor(innerHeight / 13.5)));
    document.documentElement.style.setProperty('--cw', cw + 'px');
    document.documentElement.style.setProperty('--cwb', cw + 'px');
    if (run && $('play').classList.contains('active')) layoutHand();
  }
  addEventListener('resize', sizeCards);
  window.visualViewport && visualViewport.addEventListener('resize', sizeCards);
  [150, 600, 1500].forEach(t => setTimeout(sizeCards, t));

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
    const rl = rankLabel(c.rank), P = ART.pip(c.suit), g = `<i class="sp" style="background-image:url(${P})"></i>`;
    const el = document.createElement('div'); el.className = 'card ' + extra; el.dataset.id = c.id;
    let mid;
    if (c.rank === 14) mid = `<div class="center"><i class="ring"></i><i class="ace" style="background-image:url(${ART.big(c.suit)})"></i></div>`;
    else if (c.rank >= 11) mid = `<div class="court"><i class="portrait" style="background-image:url(${ART.court(c.rank, c.suit)})"></i><i class="sp cp" style="background-image:url(${P})"></i><i class="sp cp b" style="background-image:url(${P})"></i></div>`;
    else mid = `<div class="pips">${PIPS[c.rank].map(([x, y, f]) => `<i class="sp${f ? ' flip' : ''}" style="left:${x}%;top:${y}%;background-image:url(${P})"></i>`).join('')}</div>`;
    const enh = c.enh ? ` enh-${c.enh}` : '', ed = c.ed ? `<div class="edl ed-${c.ed}"></div>` : '';
    const ei = c.enh ? `<span class="eicon">${ENHANCEMENTS[c.enh].icon}${VS}</span>` : '', se = c.seal ? `<span class="seal" style="background:${SEALS[c.seal].color}"></span>` : '';
    el.innerHTML = `<div class="face${enh}" style="--sc:${ART.INK[c.suit]}"><span class="c tl">${rl}<i>${g}</i></span>${mid}<span class="c br">${rl}<i>${g}</i></span>${ei}${se}${ed}</div>`;
    return el;
  }
  function cometEl(id, onTap, idle = true, edOverride) {
    const c = SC.COMET[id]; const el = document.createElement('div');
    const ed = edOverride !== undefined ? edOverride : (run && run.cometEd && run.cometEd[id]);
    el.className = 'comet r' + c.rarity + (idle ? ' idle' : '') + (ed ? ' ed-' + ed : ''); el.dataset.id = id;
    el.style.animationDelay = (Math.random() * -3) + 's';
    el.innerHTML = `<span class="g">${(GLYPH[id] || c.g || '☄') + VS}</span><span class="nm">${c.name}</span>${ed ? `<div class="edl ed-${ed}"></div>` : ''}`;
    el.onclick = () => onTap ? onTap(id) : sheet(`<h2>${c.name}</h2><p style="text-align:center">${cometText(id, ed)}</p>`);
    return el;
  }
  function cometText(id, ed) {
    const c = SC.COMET[id]; let t = c.text;
    if (c.track && run && run.cstate && run.cstate[c.track]) t += `<br><span class="lbl">Now: ${(c.track === 'gravity' || c.xtrack) ? '×' + num(1 + run.cstate.gravity) : '+' + run.cstate[c.track]}</span>`;
    if (ed) t += `<br><b class="ed-name">${EDITIONS[ed].name}</b>: ${EDITIONS[ed].text}`;
    return t;
  }
  function chartEl(id, onTap) {
    const ch = SC.CHART[id]; const el = document.createElement('div'); el.className = 'chart' + (ch.kind ? ' k-' + ch.kind : ''); el.dataset.id = id;
    el.innerHTML = `<span class="g">${(CGLYPH[id] || '✦') + VS}</span><span class="nm">${ch.name.replace(/^(The |Le |La |Les |L')/, '').replace(/ Map$/, '').replace(/^Carte : /, '')}</span>`;
    if (onTap) el.onclick = () => onTap(id); return el;
  }
  function chartRow(box) {
    box.innerHTML = '';
    run.charts.forEach((id, i) => box.appendChild(chartEl(id, () => chartSheet(i))));
    for (let i = run.charts.length; i < SC.chartSlots(run); i++) { const e = document.createElement('div'); e.className = 'chart empty'; box.appendChild(e); }
  }
  function chartSheet(i) {
    const id = run.charts[i]; const ch = SC.CHART[id]; const ids = run.phase === 'play' ? sel.slice() : [];
    const why = SC.chartUsable(run, id, ids);
    sheet(`<h2>${ch.name}</h2><p style="text-align:center">${ch.text}</p>${why ? `<p class="why">${why}</p>` : ''}
      <div class="btns"><button class="btn blue" id="cUse" ${why ? 'disabled' : ''}>Use</button><button class="btn red tiny" id="cSell">Discard Chart</button></div>`, s => {
      s.querySelector('#cUse').onclick = () => {
        try { const msg = SC.useChart(run, i, ids); sel = []; save(); closeSheet(); sfx('chart'); buzz(25); toast(msg); FX.surge(600); refreshAfterChart(); } catch (e) { sfx('deny'); toast(e.message); }
      };
      s.querySelector('#cSell').onclick = () => { run.charts.splice(i, 1); save(); closeSheet(); refreshAfterChart(); };
    });
  }
  function refreshAfterChart() {
    if (run.phase === 'play') { hud(); cometRow($('playComets')); chartRow($('playCharts')); drawHand(); updateReadout(); }
    else if (run.phase === 'shop') shopScreen();
  }
  function cardInfo(c) {
    const lines = [];
    if (c.enh) lines.push(`<b>${ENHANCEMENTS[c.enh].name}</b>: ${ENHANCEMENTS[c.enh].text}`);
    if (c.ed) lines.push(`<b>${EDITIONS[c.ed].name}</b>: ${EDITIONS[c.ed].text}`);
    if (c.seal) lines.push(`<b>${SEALS[c.seal].name}</b>: ${SEALS[c.seal].text}`);
    sheet(`<h2>${rankLabel(c.rank)} of ${SUIT[c.suit].name}</h2><div class="info-card" id="infoCard"></div><p style="text-align:center">+${lightOf(c.rank)} Light when scored${lines.length ? '<br>' + lines.join('<br>') : ''}</p>`, s => {
      const el = cardEl(c); el.style.position = 'relative'; el.style.top = '0'; s.querySelector('#infoCard').appendChild(el);
    });
  }
  function deckSheet() {
    const so = SUITS.map(s => s.id);
    const cards = run.cards.slice().sort((a, b) => so.indexOf(a.suit) - so.indexOf(b.suit) || b.rank - a.rank);
    const up = cards.filter(c => c.enh || c.ed || c.seal).length;
    sheet(`<h2>Your deck</h2><p style="text-align:center">${cards.length} stars · ${up} upgraded</p><div class="deck-grid" id="deckGrid"></div>`, s => {
      const box = s.querySelector('#deckGrid');
      cards.forEach(c => { const el = cardEl(c); el.onclick = () => cardInfo(c); box.appendChild(el); });
    });
  }
  function cometRow(box, onTap) {
    box.innerHTML = '';
    run.comets.forEach(id => box.appendChild(cometEl(id, onTap)));
    for (let i = SC.usedSlots(run); i < SC.cometSlots(run); i++) { const e = document.createElement('div'); e.className = 'comet empty'; box.appendChild(e); }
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
    if (RULES_TR) return sheet(RULES_TR + conTable());
    sheet(`<h2>Rules</h2>
      <p>Each night you hold 8 stars. Pick up to 5 and tap <b>Sight</b> to play a constellation. Its score is <span class="chipL">Light</span> × <span class="chipG">Glow</span>. Every scoring star adds its own Light.</p>
      <p>Hit the target before your 4 Sightings run out. <b>Cloud</b> swaps up to 5 stars for new ones.</p>
      <p>A sector has three nights. The third is an <b>Eclipse</b> with a twist. Clear 8 sectors to chart the sky.</p>
      <p>Between nights, spend Stardust on <b>Comets</b> that bend every hand, <b>Telescopes</b> that level up a constellation, <b>Packs</b> and <b>Instruments</b>.</p>
      <p><b>Charts</b> are one-use cards you hold (2 at most). Select stars, then tap a Chart to upgrade them. Upgraded stars stay in your deck for the whole run. Hold a star to see what it does.</p>
      <p><b>Starmaps</b> level up one constellation. <b>Wonders</b> are rare and strong, but each one has a cost.</p>
      <p>You earn 1 Stardust interest for every 5 you hold at the end of a night, up to 3.</p>${conTable()}`);
  }
  // Starchart Full: what it adds, where to buy it, and a box for a key.
  function fullSheet() {
    if (FULL.on) return toast('Starchart Full is active');
    sheet(`<h2>★ Starchart Full</h2><p class="full-sub">One-time unlock. No ads, no subscription.</p>
      <ul class="full-list"><li>All 6 heroes</li><li>All 15 decks</li><li>All 8 Skies</li><li>20 Challenges</li><li>Endless mode</li></ul>
      <div class="btns"><button class="btn gold big" id="fBuy">Get Full · $3.99</button></div>
      <p class="full-sub">Have a key?</p><input id="fKey" maxlength="400" placeholder="STAR-…" autocomplete="off" autocapitalize="off" spellcheck="false">
      <div class="btns"><button class="btn blue" id="fGo">Unlock</button></div>`, s => {
      s.querySelector('#fBuy').onclick = () => { sfx('select'); FULL.openStore(); };
      const inp = s.querySelector('#fKey'), go = s.querySelector('#fGo');
      if (FULL.savedKey) inp.value = FULL.savedKey;
      go.onclick = async () => {
        if (go.disabled) return; go.disabled = true;
        const err = await FULL.redeem(inp.value); go.disabled = false;
        if (!err) { sfx('chart'); FX.surge && FX.surge(900); closeSheet(); return toast('Full unlocked. Thank you!'); }
        sfx('deny');
        toast({ limit: 'This key is already used on 3 devices', network: 'Connect to the internet once to unlock', tampered: 'This copy of Starchart is not official', revoked: 'This key was turned off' }[err] || 'That key is not valid');
      };
    });
  }
  const paintFull = () => { const b = $('btnFull'); if (b) b.classList.toggle('hidden', FULL.on); };
  FULL.onChange(paintFull); FULL.ready.then(paintFull);
  $('btnFull').onclick = fullSheet;
  function settings() {
    sheet(`<h2>Settings</h2>
      <div class="toggle">Sound effects <button class="btn tiny ${SFX.sfx ? 'green' : 'grey'}" id="tSfx">${SFX.sfx ? 'On' : 'Off'}</button></div>
      <div class="toggle">Music <button class="btn tiny ${SFX.music ? 'green' : 'grey'}" id="tMus">${SFX.music ? 'On' : 'Off'}</button></div>
      <div class="btns"><button class="btn orange" id="tTut">Replay tutorial</button></div>`, s => {
      s.querySelector('#tSfx').onclick = () => { SFX.setSfx(!SFX.sfx); settings(); };
      s.querySelector('#tMus').onclick = () => { SFX.setMusic(!SFX.music); settings(); };
      { const b = document.createElement('button'); b.className = 'btn orange'; b.textContent = 'Replay intro'; b.style.cssText = 'display:block;margin:10px auto 0';
        b.onclick = () => { closeSheet(); CAMFLIX.play(() => INTRO.play({ full: true })); }; (s.querySelector('#tMus').closest('.toggle') || s).after(b); }
      { const d = document.createElement('div'); d.className = 'toggle'; d.innerHTML = `Language <button class="btn tiny green" id="lPick"></button>`;
        d.querySelector('#lPick').textContent = (LANG.list.find(l => l[0] === LANG.code) || ['', 'English'])[1];
        s.querySelector('#tMus').closest('.toggle').after(d); d.querySelector('#lPick').onclick = () => { closeSheet(); langPicker(); }; }
      { const d = document.createElement('div'); d.className = 'toggle'; d.innerHTML = `Starchart Full <button class="btn tiny ${FULL.on ? 'green' : 'gold'}" id="tFull">${FULL.on ? 'Active' : 'Unlock'}</button>`;
        s.querySelector('#tTut').closest('.btns').before(d); d.querySelector('#tFull').onclick = () => { if (!FULL.on) { closeSheet(); fullSheet(); } }; }
      s.querySelector('#tTut').onclick = () => { meta.tut = {}; saveMeta(); closeSheet(); toast('Tutorial on for your next run'); };
    });
  }
  function menu() {
    sheet(`<h2>Paused</h2><p style="text-align:center">Seed <b>${run.seed}</b> · saves automatically</p>${conTable()}
      <div class="btns"><button class="btn green" id="mRules">Rules</button><button class="btn grey" id="mSet">Settings</button><button class="btn orange" id="mTitle">Main menu</button><button class="btn red" id="mQuit">Abandon run</button></div>`, s => {
      s.querySelector('#mRules').onclick = rules;
      s.querySelector('#mSet').onclick = settings;
      s.querySelector('#mTitle').onclick = () => { closeSheet(); title(); };
      s.querySelector('#mQuit').onclick = () => { if (confirm(TR('Abandon this run?'))) { localStorage.removeItem(SAVE); run = null; closeSheet(); title(); } };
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
      if (el) { const r0 = el.getBoundingClientRect(); if (r0.top < 0 || r0.bottom > innerHeight) { try { el.scrollIntoView({ block: 'center' }); } catch (e) {} } }
      const place = () => {
        if (!el) return;
        const r = el.getBoundingClientRect(), p = 6, sp = $('spot');
        sp.style.left = (r.left - p) + 'px'; sp.style.top = (r.top - p) + 'px'; sp.style.width = (r.width + p * 2) + 'px'; sp.style.height = (r.height + p * 2) + 'px';
        const cb = $('coachBox');
        if (r.top + r.height / 2 > innerHeight / 2) { cb.style.top = Math.max(10, r.top - p - cb.offsetHeight - 14) + 'px'; cb.style.bottom = ''; }
        else { cb.style.top = Math.min(innerHeight - cb.offsetHeight - 10, r.bottom + p + 14) + 'px'; cb.style.bottom = ''; }
        // Never let the box leave the screen, or its Next button is unreachable.
        cb.style.top = Math.max(10, Math.min(innerHeight - cb.offsetHeight - 10, parseFloat(cb.style.top) || 10)) + 'px';
      };
      const onRs = () => place(); addEventListener('resize', onRs); setTimeout(place, 350);
      $('coachText').innerHTML = L(st.text);
      $('coachNext').classList.toggle('hidden', !!st.wait);
      place(); requestAnimationFrame(place);
      tutLock = st.lock || null;
      if (st.wait) await st.wait();
      else await new Promise(res => { $('coachNext').onclick = res; });
      removeEventListener('resize', onRs);
    }
    tutLock = null; box.classList.add('hidden');
  }

  // ---------- title ----------
  function title() {
    FX.mood('calm');
    const saved = localStorage.getItem(SAVE);
    $('btnContinue').classList.toggle('hidden', !saved);
    const dl = meta.daily, today = new Date().toISOString().slice(0, 10), yest = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    const streak = dl && (dl.last === today || dl.last === yest) ? dl.streak : 0;
    $('btnDaily').innerHTML = `Daily Sky${streak ? ` <span class="streak">🔥${streak}</span>` : ''}${dl && dl.last === today ? ' ✓' : ''}`;
    checkAch();
    $('btnCol').innerHTML = `Collection <small>${Object.keys(meta.ach || {}).length}🏆${VS}</small>`;
    $('bestLine').textContent = meta.runs ? `Best hand ${fmt(meta.best)}  ·  Furthest sector ${meta.bestSector}  ·  Skies charted ${meta.wins}` : '';
    const tc = $('titleCards'); tc.innerHTML = '';
    [[14, 'sun'], [13, 'nebula'], [7, 'star'], [12, 'moon'], [10, 'sun']].forEach(([r, s], i) => {
      const el = cardEl({ id: -1 - i, rank: r, suit: s }, 'sway'); const d = i - 2;
      el.style.transform = `translate(calc(-50% + ${d * 34}px), ${d * d * 5}px) rotate(${d * 9}deg)`; el.style.setProperty('--d', -i * .4 + 's'); tc.appendChild(el);
    });
    show('title');
  }
  const logo = 'STARCHART'; $('logo').innerHTML = [...logo].map((ch, i) => `<span style="animation-delay:${i * -0.18}s">${ch}</span>`).join('');
  function begin(seed, deck, opts = {}) { run = SC.newRun(seed, deck, opts); meta.runs++; saveMeta(); sel = []; save(); mapScreen(); if (run.chal) toast(SC.CHAL[run.chal].name + ': ' + SC.CHAL[run.chal].text); }
  function challenges() {
    const open = SC.chalUnlocked(null, meta), won = meta.chalWins || {};
    sheet(`<h2>Challenges</h2><p style="text-align:center;font-size:13px">${open ? 'Fixed rules, one goal: chart the sky.' : 'Play 3 runs to unlock Challenges'}</p><div class="deck-pick" id="chalList"></div>`, sh => {
      const box = sh.querySelector('#chalList');
      SC_DATA.CHALLENGES.forEach(c => {
        const d = document.createElement('div'); d.className = 'dk' + (open ? '' : ' locked');
        d.innerHTML = `<div class="dk-back" style="--dc:${won[c.id] ? '#3dd68c' : open ? '#ff8a3d' : '#555'}"><span>${open ? c.g + VS : '🔒'}</span></div><div><b>${c.name}${won[c.id] ? ' ✓' : ''}</b><br><span>${c.text}</span></div>`;
        d.onclick = () => { if (!open) { sfx('deny'); return toast('Play 3 runs to unlock Challenges'); } sfx('select'); closeSheet(); begin(null, 'classic', { hero: 'astra', chal: c.id }); };
        box.appendChild(d);
      });
    });
  }
  function collection(tab = 'comets') {
    const D = SC_DATA, S = meta.seen, A = meta.ach || {};
    const tabs = [['comets', 'Comets', D.COMETS.length, Object.keys(S.comets).length], ['charts', 'Cards', D.CHARTS.length, Object.keys(S.charts).length], ['eclipses', 'Eclipses', D.ECLIPSES.length, Object.keys(S.eclipses).length], ['ach', 'Trophies', D.ACHIEVEMENTS.length, Object.keys(A).length]];
    sheet(`<h2>Collection</h2><div class="col-tabs">${tabs.map(([id, n, tot, got]) => `<button class="btn tiny ${id === tab ? 'blue' : 'grey'}" data-tab="${id}">${n}<br><small>${got}/${tot}</small></button>`).join('')}</div><div class="col-grid ${tab}" id="colGrid"></div>`, sh => {
      sh.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { sfx('select'); collection(b.dataset.tab); });
      const g = sh.querySelector('#colGrid');
      if (tab === 'comets') D.COMETS.forEach(c => { if (S.comets[c.id]) g.appendChild(cometEl(c.id, () => sheet(`<h2>${c.name}</h2><p style="text-align:center">${c.text}</p>`, s2 => s2.querySelector('[data-close]').onclick = () => collection('comets')), false, null)); else g.insertAdjacentHTML('beforeend', `<div class="comet unknown r${c.rarity}"><span class="g">?</span></div>`); });
      else if (tab === 'charts') D.CHARTS.forEach(c => { if (S.charts[c.id]) g.appendChild(chartEl(c.id, () => sheet(`<h2>${c.name}</h2><p style="text-align:center">${c.text}</p>`, s2 => s2.querySelector('[data-close]').onclick = () => collection('charts')))); else g.insertAdjacentHTML('beforeend', `<div class="chart unknown${c.kind ? ' k-' + c.kind : ''}"><span class="g">?</span></div>`); });
      else if (tab === 'eclipses') D.ECLIPSES.forEach(e => g.insertAdjacentHTML('beforeend', S.eclipses[e.id] ? `<div class="col-row"><b>◉ ${e.name}</b><span>${e.text}</span></div>` : `<div class="col-row unknown"><b>◉ ???</b><span>Not faced yet</span></div>`));
      else D.ACHIEVEMENTS.forEach(a => g.insertAdjacentHTML('beforeend', `<div class="col-row${A[a.id] ? ' got' : ' unknown'}"><b>${A[a.id] ? '🏆' : '🔒'}${VS} ${a.name}</b><span>${a.text}</span></div>`));
    });
  }
  $('btnChal').onclick = () => FULL.on ? challenges() : fullSheet(); $('btnCol').onclick = () => collection();
  function deckPicker(seed) {
    let pickD = meta.lastDeck && SC.deckUnlocked(meta.lastDeck, meta) ? meta.lastDeck : 'classic';
    const H = SC_DATA.HEROES, ST = SC_DATA.STAKES, maxStake = Math.min(ST.length - 1, meta.stakeMax || 0);
    let pickH = meta.lastHero && SC.deckUnlocked(SC.HERO[meta.lastHero] || {}, meta) ? meta.lastHero : 'astra';
    let pickS = Math.min(meta.lastStake || 0, maxStake);
    if (!FULL.allowsDeck(pickD)) pickD = 'classic'; if (!FULL.allowsHero(pickH)) pickH = 'astra'; if (!FULL.allowsStake(pickS)) pickS = 0;
    sheet(`<h2>Choose a hero</h2><div class="hero-pick" id="heroPick"></div><h2>Choose a deck</h2><div class="deck-pick" id="deckPick"></div>
      <h2>Sky</h2><div class="stake-pick" id="stakePick"></div><div class="btns"><button class="btn blue big" id="dGo">Start run</button></div>`, s => {
      const box = s.querySelector('#deckPick'), hb = s.querySelector('#heroPick'), sb = s.querySelector('#stakePick');
      const paint = () => { box.querySelectorAll('.dk').forEach(x => x.classList.toggle('picked', x.dataset.id === pickD)); hb.querySelectorAll('.hero').forEach(x => x.classList.toggle('picked', x.dataset.id === pickH)); paintStake(); };
      H.forEach(h => {
        const open = SC.deckUnlocked(h, meta), d = document.createElement('div');
        const paid = !FULL.allowsHero(h.id);
        d.className = 'hero' + (open ? '' : ' locked') + (paid ? ' paid' : ''); d.dataset.id = h.id;
        d.innerHTML = `<div class="h-face" style="--hc:${open ? h.color : '#555'}">${open ? h.face : '🔒'}</div><b>${h.name}</b><small>${open ? h.text : h.unlock.text}</small>`;
        if (paid) d.insertAdjacentHTML('beforeend', '<i class="full-tag">★ Full</i>');
        d.onclick = () => { if (paid) { sfx('deny'); return fullSheet(); } if (!open) { sfx('deny'); return toast(h.unlock.text + ' to unlock ' + h.name); } pickH = h.id; paint(); sfx('select'); }; hb.appendChild(d);
      });
      SC_DATA.DECKS.forEach(dk => {
        const open = SC.deckUnlocked(dk, meta);
        const paid = !FULL.allowsDeck(dk.id);
        const d = document.createElement('div'); d.className = 'dk' + (open ? '' : ' locked') + (paid ? ' paid' : ''); d.dataset.id = dk.id;
        d.innerHTML = `<div class="dk-back" style="--dc:${open ? dk.color : '#555'}"><span>${open ? '✦' : '🔒'}</span></div><div><b>${dk.name}</b><br><span>${open ? dk.text : 'Locked · ' + dk.unlock.text}</span></div>`;
        if (paid) d.insertAdjacentHTML('beforeend', '<i class="full-tag">★ Full</i>');
        d.onclick = () => { if (paid) { sfx('deny'); return fullSheet(); } if (!open) { sfx('deny'); return toast(dk.unlock.text + ' to unlock'); } pickD = dk.id; paint(); sfx('select'); }; box.appendChild(d);
      });
      function paintStake() {
        const st = ST[pickS];
        sb.innerHTML = `<button class="btn grey tiny" id="sDown" ${pickS ? '' : 'disabled'}>◀</button><div class="st-now" style="--sc:${st.color}"><b>${st.name}</b><small>${pickS ? ST.slice(1, pickS + 1).map(x => x.text).join(' · ') : st.text}</small></div><button class="btn grey tiny" id="sUp" ${pickS < maxStake ? '' : 'disabled'}>▶</button>`;
        sb.querySelector('#sDown').onclick = () => { pickS--; sfx('select'); paintStake(); };
        sb.querySelector('#sUp').onclick = () => { if (!FULL.allowsStake(pickS + 1)) { sfx('deny'); return fullSheet(); } pickS++; sfx('select'); paintStake(); };
        if (maxStake < ST.length - 1) sb.insertAdjacentHTML('beforeend', `<div class="st-lock">Win on ${ST[maxStake].name} to unlock ${ST[maxStake + 1].name}</div>`);
      }
      paint();
      s.querySelector('#dGo').onclick = () => { meta.lastDeck = pickD; meta.lastHero = pickH; meta.lastStake = pickS; saveMeta(); closeSheet(); begin(seed, pickD, { hero: pickH, stake: pickS }); };
    });
  }
  $('btnNew').onclick = () => deckPicker();
  const dayKey = d => d.toISOString().slice(0, 10);
  $('btnDaily').onclick = () => {
    const today = new Date(), y = new Date(today.getTime() - 864e5);
    const dl = meta.daily || { last: null, streak: 0, best: {} };
    if (dl.last !== dayKey(today)) { dl.streak = dl.last === dayKey(y) ? dl.streak + 1 : 1; dl.last = dayKey(today); }
    meta.daily = dl; saveMeta();
    begin(SC.dailySeed(today), 'classic', { hero: 'astra' }); run.daily = dayKey(today); save();
    toast(`Daily Sky · everyone gets this same sky today · streak ${dl.streak}`);
  };
  $('btnContinue').onclick = () => { try { run = SC.migrate(JSON.parse(localStorage.getItem(SAVE))); route(); } catch (e) { localStorage.removeItem(SAVE); title(); } };
  $('btnHow').onclick = rules;
  $('btnSettings1').onclick = settings;
  $('btnSeed').onclick = () => sheet(`<h2>Play a seed</h2><p style="text-align:center">Same seed, same sky. Share one and compare scores.</p><input id="seedIn" maxlength="12" placeholder="ORION7"><div class="btns"><button class="btn blue" id="seedGo">Start</button></div>`, s => {
    s.querySelector('#seedGo').onclick = () => { const v = s.querySelector('#seedIn').value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); if (!v) return; closeSheet(); deckPicker(v); };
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
    FX.mood('map');
    $('mapDust').textContent = run.dust; $('mapSeed').textContent = run.seed; $('mapSector').textContent = (run.sector + 1) + (run.endless ? ' ∞' : ''); $('mapSector').nextElementSibling.style.display = run.endless ? 'none' : '';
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
      const tg = !isE && n >= run.night && SC.tagFor(run, run.sector, n);
      if (tg) { const T = SC.TAG[tg]; d.insertAdjacentHTML('beforeend', `<button class="btn ${n === run.night ? 'green' : 'grey'} tiny skip" ${n === run.night ? '' : 'disabled'}>Skip for ${T.g} ${T.name}<small>${T.text}</small></button>`);
        if (n === run.night) d.querySelector('.skip').onclick = () => { const got = SC.skipNight(run); sfx('chart'); buzz(20); FX.surge(600); toast(`${T.name}: ${T.text}`); save(); mapScreen(); }; }
      box.appendChild(d);
    }
    cometRow($('mapComets'));
    show('map');
    if (!meta.tut.map) {
      meta.tut.map = 1; saveMeta();
      setTimeout(() => coach([
        { el: '.night.now', text: 'Each sector has three nights. Beat a night\'s target score to move on. The third night is an <b>Eclipse</b> with a nasty twist.' },
        { el: '.night.now .skip', text: 'Short on time? <b>Skip</b> a Dusk or Midnight to grab its tag reward instead. Eclipses can\'t be skipped.' },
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
  let handOrder = [];
  function sortedHand() {
    const h = run.hand.slice(); const so = SUITS.map(s => s.id);
    if (sortBy === 'custom') { const pos = id => { const i = handOrder.indexOf(id); return i < 0 ? 999 + id : i; }; return h.sort((a, b) => pos(a.id) - pos(b.id)); }
    return sortBy === 'rank' ? h.sort((a, b) => b.rank - a.rank || so.indexOf(a.suit) - so.indexOf(b.suit)) : h.sort((a, b) => so.indexOf(a.suit) - so.indexOf(b.suit) || b.rank - a.rank);
  }
  function playScreen(deal) {
    const e = SC.currentEclipse(run) && SC.ECL[SC.currentEclipse(run)];
    FX.mood(e ? 'eclipse' : run.endless ? 'endless' : run.night === 1 ? 'midnight' : run.sector % 2 ? 'dusk2' : 'calm');
    const ns = NIGHT_STYLE[run.night];
    $('nightName').textContent = `${CONFIG.nightNames[run.night]}  ${run.sector + 1}${run.endless ? ' ∞' : '/8'}`;
    $('nightBadge').style.background = ns.c; $('nightBadge').textContent = ns.g + VS;
    $('blindPanel').style.borderColor = e ? '#c0455d' : '';
    $('eclipseNote').classList.toggle('hidden', !e); if (e) $('eclipseNote').textContent = e.name + ': ' + e.text;
    $('played').innerHTML = ''; $('lines').innerHTML = ''; $('handinfo').classList.remove('fire');
    hud(); cometRow($('playComets')); chartRow($('playCharts')); show('play'); sizeCards(); drawHand(deal); updateReadout();
    if (deal && !meta.tut.play) { meta.tut.play = 1; saveMeta(); setTimeout(playTutorial, 700); }
  }
  function hud() {
    $('target').textContent = fmt(run.target); $('score').textContent = fmt(run.score);
    $('sightings').textContent = run.sightings; $('clouds').textContent = run.clouds; $('dust').textContent = run.dust;
    $('deckCount').textContent = `${run.deck.length}/${run.cards.length} in deck`;
    const f = Math.min(1, run.score / run.target); $('progFill').style.width = (f * 100) + '%'; $('progFill').classList.toggle('full', f >= 1);
    $('progTxt').textContent = f >= 1 ? 'Charted!' : `${fmt(run.target - run.score)} to go`;
  }
  function drawHand(deal) {
    const box = $('hand'); box.innerHTML = '';
    sortedHand().forEach((c, i) => {
      const el = cardEl(c, 'sway' + (sel.includes(c.id) ? ' sel' : ''));
      el.style.setProperty('--d', (i * -0.33) + 's');
      let lp = null, longed = false, sx = 0, sy = 0, drag = false, base = '', moved = false;
      el.addEventListener('pointerdown', e => { longed = false; moved = false; drag = false; sx = e.clientX; sy = e.clientY; base = el.style.transform;
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        lp = setTimeout(() => { if (!drag) { longed = true; buzz(15); cardInfo(c); } }, 480); });
      el.addEventListener('pointermove', e => {
        if (busy || !(e.buttons || e.pressure)) return;
        const dx = e.clientX - sx;
        if (!drag && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(e.clientY - sy)) { drag = true; clearTimeout(lp); el.classList.add('drag'); el.style.transition = 'none'; el.style.zIndex = 99; }
        if (drag) { el.style.transform = base + ` translateX(${dx}px) translateY(-14px) rotate(${dx / 30}deg)`; moved = true; }
      });
      const endDrag = e => {
        clearTimeout(lp);
        if (!drag) return; drag = false; el.classList.remove('drag'); el.style.transition = '';
        const cards = [...box.querySelectorAll('.card')], ids = cards.map(x => +x.dataset.id), from = ids.indexOf(c.id);
        const r = box.getBoundingClientRect(), step = cards.length > 1 ? (r.width - el.offsetWidth) / (cards.length - 1) : 1;
        const to = Math.max(0, Math.min(ids.length - 1, Math.round((e.clientX - r.left - el.offsetWidth / 2) / Math.max(1, Math.min(step, el.offsetWidth * 1.04)))));
        ids.splice(from, 1); ids.splice(to, 0, c.id); handOrder = ids; sortBy = 'custom'; sfx('deal', 0); buzz(8); drawHand();
      };
      el.addEventListener('pointerup', endDrag); el.addEventListener('pointercancel', e => { if (drag) endDrag(e); else clearTimeout(lp); });
      el.onclick = () => { if (longed || moved) { longed = false; moved = false; return; } toggle(c.id); }; box.appendChild(el);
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
    else { if (sel.length >= SC.maxPlay(run)) { sfx('deny'); return toast(`${SC.maxPlay(run)} stars at most`); } sel.push(id); sfx('select'); }
    buzz(8);
    document.querySelectorAll('#hand .card').forEach(el => el.classList.toggle('sel', sel.includes(+el.dataset.id)));
    layoutHand(); updateReadout(); emit('sel', sel.slice());
  }
  function updateReadout() {
    const p = sel.length ? SC.preview(run, sel) : null;
    if (!p) { $('conName').innerHTML = busy ? '&nbsp;' : '<span class="tapnote">Tap up to ' + SC.maxPlay(run) + ' stars</span>'; $('rLight').textContent = '0'; $('rGlow').textContent = '0'; }
    else { const lv = run.levels[p.type] || 1; const wins = run.score + p.total >= run.target;
      $('conName').innerHTML = SC.CON[p.type].name + `<span class="lvl">lvl.${lv}</span><span class="proj${wins ? ' win' : ''}">= ${fmt(p.total)}${wins ? ' ✓' : ''}</span>`; const base = p.steps[0]; $('rLight').textContent = fmt(base.light); $('rGlow').textContent = num(base.glow); }
    $('btnPlay').disabled = sel.length < SC.minPlay(run) || busy; $('btnCloud').disabled = !sel.length || run.clouds <= 0 || busy;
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
  $('conName').onclick = () => { if (!busy) sheet(`<h2>Constellations</h2><p style="text-align:center">Stronger ones are lower. Score = Light × Glow.</p>${conTable()}`); };
  $('btnHint').onclick = () => {
    if (busy || !run || run.phase !== 'play') return;
    const b = SC.bestPlay(run); if (!b) return;
    sel = b.ids.slice(); sfx('select'); buzz(10); drawHand(); updateReadout();
    const need = run.target - run.score;
    if (b.total * run.sightings < need && run.clouds > 0) toast(`Best now: ${SC.CON[b.type].name}. Tip: use a Cloud on your low stars to dig for better.`);
  };
  $('btnPlay').onclick = async () => {
    if (busy || sel.length < SC.minPlay(run) || (tutLock && tutLock !== 'play')) return; busy = true; updateReadout();
    if (tutLock === 'play') $('coach').classList.add('hidden');
    const chosen = run.hand.filter(c => sel.includes(c.id)).sort((a, b) => sel.indexOf(a.id) - sel.indexOf(b.id));
    const before = run.score;
    const res = SC.play(run, sel.slice()); sel = []; save();
    if (res.shattered && res.shattered.length) setTimeout(() => { sfx('deny'); toast(res.shattered.length > 1 ? `${res.shattered.length} Crystal stars shattered` : 'A Crystal star shattered'); }, 900);
    const pbox = $('played'); pbox.innerHTML = ''; const scoringIds = new Set(res.scoring.map(c => c.id));
    const els = chosen.map(c => { const el = cardEl(c, scoringIds.has(c.id) ? '' : 'dim'); pbox.appendChild(el); return el; });
    document.querySelectorAll('#hand .card').forEach(el => { if (chosen.some(c => c.id === +el.dataset.id)) el.style.visibility = 'hidden'; });
    $('conName').innerHTML = SC.CON[res.type].name + `<span class="lvl">lvl.${run.levels[res.type] || 1}</span>`;
    sfx('deal'); await wait(160);
    connect(els.filter((_, i) => scoringIds.has(chosen[i].id)));
    let prev = res.steps[0], step = 0;
    bump($('rLight'), fmt(prev.light)); bump($('rGlow'), num(prev.glow)); await wait(260);
    const steps = res.steps.slice(1); const gap = Math.max(85, Math.min(230, 3200 / Math.max(1, steps.length)));
    for (const st of steps) {
      let anchor = null;
      if (st.kind === 'card') {
        anchor = els[chosen.findIndex(c => c.id === st.id)];
        if (anchor && st.op !== 'dust') { anchor.classList.remove('hit'); void anchor.offsetWidth; anchor.classList.add('hit', 'scoring'); if (st.op === 'blocked') anchor.classList.add('blocked'); }
      } else if (st.kind === 'held') {
        anchor = document.querySelector(`#hand .card[data-id="${st.id}"]`);
        if (anchor) { anchor.classList.remove('hit'); void anchor.offsetWidth; anchor.classList.add('hit'); }
      } else anchor = document.querySelector(`#playComets .comet[data-id="${st.id}"]`);
      if (st.src) { const ce = document.querySelector(`#playComets .comet[data-id="${st.src}"]`); if (ce) { ce.classList.remove('fire'); void ce.offsetWidth; ce.classList.add('fire'); } }
      if (anchor) {
        const [x, , r] = centerOf(anchor), y = r.top - 6;
        if (st.op === 'L') { FX.floatText(x, y, '+' + fmt(st.amt), 'l'); sfx('chip', step); }
        else if (st.op === 'G') { FX.floatText(x, y, '+' + num(st.amt) + ' Glow', 'g'); sfx('glow', step); }
        else if (st.op === 'X') { FX.floatText(x, y, '×' + num(st.amt), 'g'); sfx('times'); FX.shake(undefined, 4); }
        else if (st.op === 'again') { FX.floatText(x, y - 20, 'Again!', 'x'); sfx('select'); }
        else if (st.op === 'dust') { FX.floatText(x, y - 20, '+' + st.amt + ' ✺', 'd'); sfx('buy'); }
        else if (st.op === 'blocked') { FX.floatText(x, y, 'Eclipsed', 'g'); sfx('deny'); }
      }
      if (st.op === 'L') bump($('rLight'), fmt(st.light));
      if (st.op === 'G' || st.op === 'X') bump($('rGlow'), num(st.glow));
      buzz(8); step++; prev = st.light !== undefined ? st : prev;
      await wait(st.op === 'X' ? gap + 80 : gap);
    }
    // multiply
    sfx('times'); bump($('rLight'), fmt(prev.light)); bump($('rGlow'), num(prev.glow));
    const brd = $('board'); const pop = document.createElement('div'); pop.className = 'total-pop'; pop.textContent = fmt(res.total); brd.appendChild(pop);
    if (res.zeroed) { FX.floatText(innerWidth / 2, $('board').getBoundingClientRect().top + 20, res.zeroed + '!', 'g'); sfx('deny'); FX.shake(undefined, 6); }
    if (res.drained) toast(`Starved Sky: -${res.drained} Stardust`);
    const big = res.total >= run.target * 0.5 || before + res.total >= run.target;
    if (big) { $('handinfo').classList.add('fire'); FX.surge(1200); FX.shake(undefined, 7); const [bx, by] = centerOf(brd); FX.burst(bx, by, '#ffb000', 22); }
    sfx('total', big); buzz(big ? 60 : 30);
    { const r = res.total / run.target; const w = r >= 1 ? 'STELLAR!' : r >= 0.6 ? 'Brilliant!' : r >= 0.33 ? 'Great!' : r >= 0.2 ? 'Nice!' : '';
      if (w) { const bb = brd.getBoundingClientRect(); FX.floatText(bb.left + bb.width / 2, bb.top - 10, w, r >= 0.6 ? 'x' : 'l'); } }
    await wait(300);
    const t0 = performance.now(); const dur = 520;
    await new Promise(done => { (function tick(now) { const k = Math.min(1, (now - t0) / dur); $('score').textContent = fmt(before + res.total * k); k < 1 ? requestAnimationFrame(tick) : done(); })(t0); });
    $('score').closest('.round').classList.toggle('hot', run.score >= run.target * 0.75 && run.score < run.target);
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
    if (SC.currentEclipse(run)) banner('Eclipse cleared!');
    { const [x, y] = centerOf($('score')); for (let i = 0; i < 3; i++) setTimeout(() => FX.burst(x + (i - 1) * 60, y, ['#ffc53d', '#7ad7ff', '#ff8a3d'][i], 18), i * 140); }
    sheet(`<h2>${CONFIG.nightNames[run.night]} charted!</h2><p style="text-align:center">Scored <b>${fmt(run.score)}</b> of ${fmt(run.target)}</p>
      <table><tr><td>Night reward</td><td class="gold">+${r.base} ✺</td></tr><tr><td>${run.sightings} Sightings left</td><td class="gold">+${r.sightings} ✺</td></tr>${r.comets ? `<tr><td>Comets</td><td class="gold">+${r.comets} ✺</td></tr>` : ''}${r.gilded ? `<tr><td>Gilded stars held</td><td class="gold">+${r.gilded} ✺</td></tr>` : ''}${r.interest ? `<tr><td>Interest</td><td class="gold">+${r.interest} ✺</td></tr>` : ''}${(r.leveled || []).map(t => `<tr><td>Chart Seal</td><td>${SC.CON[t].name} +1 lvl</td></tr>`).join('')}${r.chart ? `<tr><td>Astrologer</td><td>${SC.CHART[r.chart].name}</td></tr>` : ''}<tr><th>Cash out</th><th class="gold">+${r.total} ✺</th></tr></table>
      <div class="btns"><button class="btn orange big" id="toShop">Cash Out</button></div>`, s => {
      s.querySelector('#toShop').onclick = () => { closeSheet(); sfx('buy'); SC.advance(run); save(); shopScreen(); };
    }, false);
  }

  // ---------- shop ----------
  function shopScreen() {
    FX.mood('shop');
    const s = run.shop; $('shopDust').textContent = run.dust;
    const box = $('offers'); box.innerHTML = ''; box.classList.toggle('three', s.comets.length > 2);
    if (!s.comets.length) box.innerHTML = '<p class="hint" style="align-self:center">Sold out. Reroll for more.</p>';
    s.comets.forEach(id => {
      const c = SC.COMET[id]; const ed = s.eds && s.eds[id]; const cost = SC.cometCost(run, id); const d = document.createElement('div'); d.className = 'offer';
      d.appendChild(cometEl(id, () => sheet(`<h2>${c.name}</h2><p style="text-align:center">${cometText(id, ed)}</p>`), true, ed || null));
      d.insertAdjacentHTML('beforeend', `<div class="desc">${c.text}${ed ? `<br><b class="ed-name">${EDITIONS[ed].name}</b>` : ''}</div><button class="btn blue">Buy ✺${cost}</button>`);
      const b = d.querySelector('button'); b.disabled = run.dust < cost || (ed !== 'void' && SC.usedSlots(run) >= SC.cometSlots(run));
      b.onclick = () => { try { SC.buyComet(run, id); sfx('buy'); buzz(20); const [x, y] = centerOf(b); FX.burst(x, y, '#ffc53d'); save(); shopScreen(); } catch (e) { sfx('deny'); toast(e.message); } };
      d.style.animationDelay = (box.children.length * 70) + 'ms'; d.classList.add('enter'); box.appendChild(d);
    });
    const pk = $('packs'); pk.innerHTML = '';
    s.packs.forEach((p, i) => {
      const def = PACKS[p.kind]; const d = document.createElement('div'); d.className = 'pack-offer' + (p.bought ? ' sold' : '');
      d.innerHTML = `<div class="pack p-${p.kind}"><span>${PGLYPH[p.kind] + VS}</span></div><div class="t-txt"><b>${def.name}</b><span class="pdesc"><br>${def.text}</span></div><button class="btn blue tiny" ${p.bought || run.dust < SC.packCost(run, p.kind) ? 'disabled' : ''}>${p.bought ? 'Opened' : '✺' + SC.packCost(run, p.kind)}</button>`;
      d.querySelector('button').onclick = () => { try { SC.buyPack(run, i); sfx('buy'); save(); shopScreen(); } catch (e) { sfx('deny'); toast(e.message); } };
      pk.appendChild(d);
    });
    let ib = $('instrument'); if (!ib) { ib = document.createElement('div'); ib.id = 'instrument'; ib.className = 'telescope'; $('telescope').closest('.shop-bottom').after(ib); }
    const IN = s.instrument && SC.INST[s.instrument];
    ib.classList.toggle('sold', !IN);
    ib.innerHTML = IN ? `<div class="pack p-inst"><span>${IN.g}</span></div><div class="t-txt"><b>Instrument: ${IN.name}</b><br>${IN.text}<br><small>Lasts the whole run</small></div><button class="btn blue tiny" id="buyInst" ${run.dust < IN.cost ? 'disabled' : ''}>✺${IN.cost}</button>`
      : `<div class="pack p-inst" style="opacity:.4"><span>✓</span></div><div class="t-txt">${(run.instruments || []).length ? 'Instruments: ' + run.instruments.map(i => SC.INST[i].name).join(', ') : 'Instrument sold'}</div>`;
    const bi = $('buyInst'); if (bi) bi.onclick = () => { try { SC.buyInstrument(run); sfx('buy'); buzz(25); const [x, y] = centerOf(bi); FX.burst(x, y, '#7ad7ff'); save(); shopScreen(); } catch (e) { sfx('deny'); toast(e.message); } };
    const con = SC.CON[s.telescope]; const lv = run.levels[s.telescope] || 1;
    $('telescope').innerHTML = s.telescopeBought ? `<div class="pack p-scope" style="opacity:.4"><span>🔭${VS}</span></div><div class="t-txt"><b>${con.name}</b> is now lvl.${lv}</div>` :
      `<div class="pack p-scope"><span>🔭${VS}</span></div><div class="t-txt"><b>Telescope: ${con.name}</b><br>lvl.${lv} → ${lv + 1}<br><span class="chipL">+${con.perLevel[0]} Light</span> <span class="chipG">+${con.perLevel[1]} Glow</span></div><button class="btn blue tiny" id="buyTel">✺${SC.teleCost(run)}</button>`;
    const bt = $('buyTel'); if (bt) { bt.disabled = run.dust < SC.teleCost(run); bt.onclick = () => { try { SC.buyTelescope(run); sfx('buy'); buzz(20); save(); shopScreen(); } catch (e) { sfx('deny'); toast(e.message); } }; }
    $('btnReroll').innerHTML = `Reroll<br>✺${s.reroll}`; $('btnReroll').disabled = run.dust < s.reroll;
    $('interestNote').textContent = `Interest next night: +${SC.interestFor(run)} ✺`;
    cometRow($('shopComets'), ownedComet); chartRow($('shopCharts'));
    $('btnDeck').textContent = `Deck ${run.cards.length}`;
    show('shop');
    if (run.pack) return openPack();
    if (!meta.tut.shop) {
      meta.tut.shop = 1; saveMeta();
      setTimeout(() => coach([
        { el: '#offers', text: 'Welcome to the <b>Observatory</b>. Comets bend every hand you play. You can hold 5. Shiny ones carry a bonus edition.' },
        { el: '#packs', text: '<b>Packs</b> let you pick 1 of 3: an upgraded star for your deck, a Chart to keep, or a constellation level.' },
        { el: '#chartStrip', text: 'Your <b>Charts</b> live here. Select stars during a night, then tap a Chart to upgrade them for good.' },
        { el: '#btnLeave', text: 'Stardust you save earns interest. When you\'re ready, head to the next night.' }
      ]), 300);
    }
  }
  function openPack() {
    const pk = run.pack, def = PACKS[pk.kind]; let choice = null;
    sheet(`<h2>${def.name}</h2><p style="text-align:center">Pick one</p><div class="pack-opts" id="packOpts"></div>
      <div class="btns"><button class="btn blue" id="pTake" disabled>Take</button><button class="btn grey" id="pSkip">Skip</button></div>`, sh => {
      const box = sh.querySelector('#packOpts');
      pk.options.forEach((o, i) => {
        const d = document.createElement('div'); d.className = 'pack-opt';
        if (pk.kind === 'star') {
          const el = cardEl(o); el.style.position = 'relative'; el.style.top = '0'; d.appendChild(el);
          const bits = [o.enh && ENHANCEMENTS[o.enh].name, o.ed && EDITIONS[o.ed].name, o.seal && SEALS[o.seal].name].filter(Boolean);
          d.insertAdjacentHTML('beforeend', `<div class="desc">${rankLabel(o.rank)} ${SUIT[o.suit].name}<br>${bits.join(', ')}</div>`);
        } else if (pk.kind === 'chart' || pk.kind === 'wonder') { d.appendChild(chartEl(o)); d.insertAdjacentHTML('beforeend', `<div class="desc">${SC.CHART[o].text}</div>`); }
        else { const c = SC.CON[o], lv = run.levels[o] || 1; d.insertAdjacentHTML('beforeend', `<div class="pack p-scope"><span>◎</span></div><div class="desc"><b>${c.name}</b><br>lvl.${lv} → ${lv + 1}</div>`); }
        d.onclick = () => { choice = i; box.querySelectorAll('.pack-opt').forEach((x, j) => x.classList.toggle('picked', j === i)); sh.querySelector('#pTake').disabled = false; sfx('select'); };
        box.appendChild(d);
      });
      sh.querySelector('#pTake').onclick = () => { try { SC.pickFromPack(run, choice); sfx('chart'); save(); closeSheet(); FX.surge(600); shopScreen(); } catch (e) { sfx('deny'); toast(e.message); } };
      sh.querySelector('#pSkip').onclick = () => { SC.pickFromPack(run, null); save(); closeSheet(); shopScreen(); };
    }, false);
  }
  function ownedComet(id) {
    const c = SC.COMET[id]; const i = run.comets.indexOf(id);
    sheet(`<h2>${c.name}</h2><p style="text-align:center">${cometText(id, run.cometEd[id])}</p><p style="color:var(--mute);text-align:center;font-size:13px">Comets fire left to right.</p>
      <div class="btns"><div class="menu-row"><button class="btn grey" id="mvL" ${i === 0 ? 'disabled' : ''}>◀ Move</button><button class="btn grey" id="mvR" ${i === run.comets.length - 1 ? 'disabled' : ''}>Move ▶</button></div>
      <button class="btn red" id="sell">Sell ✺${SC.sellValue(id)}</button></div>`, s => {
      s.querySelector('#mvL').onclick = () => { SC.moveComet(run, id, -1); save(); closeSheet(); shopScreen(); };
      s.querySelector('#mvR').onclick = () => { SC.moveComet(run, id, 1); save(); closeSheet(); shopScreen(); };
      s.querySelector('#sell').onclick = () => { SC.sellComet(run, id); sfx('buy'); save(); closeSheet(); shopScreen(); };
    });
  }
  $('btnReroll').onclick = () => { try { SC.reroll(run); save(); shopScreen(); } catch (e) { sfx('deny'); toast(e.message); } };
  $('btnDeck').onclick = deckSheet;
  $('deckCount').onclick = () => run && deckSheet();
  $('btnLeave').onclick = () => { SC.leaveShop(run); save(); mapScreen(); };

  // ---------- end ----------
  function endScreen() {
    const won = run.phase === 'won';
    const before = SC_DATA.DECKS.filter(dk => SC.deckUnlocked(dk, meta)).map(dk => dk.id);
    if (won && !run.endless) { meta.deckWins = meta.deckWins || {}; meta.deckWins[run.deckType] = 1; if (run.hero) { meta.heroWins = meta.heroWins || {}; meta.heroWins[run.hero] = 1; } if (run.chal) { meta.chalWins = meta.chalWins || {}; meta.chalWins[run.chal] = 1; } }
    if (won && !run.endless) { meta.wins++; if ((run.stake || 0) >= (meta.stakeMax || 0) && (meta.stakeMax || 0) < SC_DATA.STAKES.length - 1) { meta.stakeMax = (run.stake || 0) + 1; meta.newStake = 1; } }
    if (run.endless) meta.bestEndless = Math.max(meta.bestEndless || 0, run.sector + 1);
    const newBest = run.sector + 1 > meta.bestSector;
    meta.bestSector = Math.max(meta.bestSector, run.sector + 1); saveMeta();
    const fresh = SC_DATA.DECKS.filter(dk => SC.deckUnlocked(dk, meta) && !before.includes(dk.id));
    const next = SC_DATA.DECKS.find(dk => !SC.deckUnlocked(dk, meta));
    $('endUnlock').innerHTML = fresh.length ? `<b>New deck unlocked: ${fresh.map(d => d.name).join(', ')}!</b>` : next ? `Next unlock: <b>${next.name}</b> · ${next.unlock.text}` : '';
    if (fresh.length) setTimeout(() => { sfx('chart'); FX.surge(1200); }, 600);
    lastRun = { seed: run.seed, deck: run.deckType, hero: run.hero, stake: run.stake };
    FX.mood(won ? 'win' : 'eclipse'); sfx(won ? 'win' : 'lose');
    $('endGlyph').textContent = won ? '✦' : '☾' + VS;
    const short = run.target - run.score, close = !won && short <= run.target * 0.25;
    let eb = $('btnEndless'); if (!eb) { eb = document.createElement('button'); eb.id = 'btnEndless'; eb.className = 'btn orange'; eb.textContent = 'Keep going: Endless ∞'; $('btnAgain').before(eb); }
    eb.classList.toggle('hidden', !won);
    eb.onclick = () => { if (!FULL.on) return fullSheet(); SC.goEndless(run); save(); sfx('chart'); FX.surge(900); toast('Endless sky: targets keep growing. How far can you go?'); route(); };
    if (won && meta.newStake) { delete meta.newStake; saveMeta(); $('endUnlock').insertAdjacentHTML('beforeend', `<br><b>New sky unlocked: ${SC_DATA.STAKES[meta.stakeMax].name}!</b>`); }
    $('endTitle').textContent = won ? 'Sky Charted!' : close ? 'So close!' : 'Game Over';
    $('endSub').textContent = won ? 'Every Eclipse cleared. Keep going in Endless, or try a harder sky.' : `Only ${fmt(short)} short · Sector ${run.sector + 1}, ${CONFIG.nightNames[run.night]}${newBest ? ' · New record!' : ''}`;
    $('endStats').innerHTML = [['Best hand', fmt(run.stats.best)], ['Top constellation', run.stats.bestType ? SC.CON[run.stats.bestType].name : '—'], ['Hands sighted', run.stats.hands], ['Seed', run.seed]].map(([k, v]) => `<div><span class="lbl">${k}</span><b>${v}</b></div>`).join('');
    localStorage.removeItem(SAVE);
    checkAch();
    show('end');
  }
  let lastRun = null;
  $('btnAgain').onclick = () => deckPicker();
  $('btnRetry').onclick = () => lastRun && begin(lastRun.seed, lastRun.deck, { hero: lastRun.hero, stake: lastRun.stake });
  $('btnHome').onclick = () => { run = null; title(); };

  window.handleBack = () => {
    if (!$('coach').classList.contains('hidden')) return true;
    if (!$('modal').classList.contains('hidden')) { if ($('sheet').querySelector('[data-close]')) closeSheet(); return true; }
    if ($('title').classList.contains('active')) return false;
    if (run && !busy) { title(); return true; }
    return false;
  };
  window.__sc = { get run() { return run; }, meta, cardEl };
  sizeCards(); title();
  { const q = new URLSearchParams(location.search).get('intro');
    let skip = false; try { skip = sessionStorage.getItem('sc.skipIntro') === '1'; sessionStorage.removeItem('sc.skipIntro'); } catch (e) {}
    const ask = () => { let has = true; try { has = !!localStorage.getItem('starchart.lang'); } catch (e) {} if (!has || q === 'lang') langPicker(); };
    if (skip) {}
    else if (q !== '0' && (!navigator.webdriver || q)) { const go = () => window.INTRO ? INTRO.play({ full: q === 'full', onDone: ask }) : ask(); window.CAMFLIX ? CAMFLIX.play(go) : go(); } }
  // First launch: choose a language right after the intro.
  function langPicker() {
    if (document.getElementById('langPick')) return;
    const cur = LANG.code, M = LANG.meta;
    const w = document.createElement('div'); w.id = 'langPick';
    const title = M.code === 'en' ? 'Language' : 'Language · ' + M.langTitle, note = M.code === 'en' ? 'You can change it later in Settings' : M.langNote;
    w.innerHTML = `<div class="lp-box panel"><div class="lp-glyph">✦</div><h2 class="lp-t"></h2><div class="lp-grid"></div><p class="lp-note"></p></div>`;
    w.querySelector('.lp-t').textContent = title; w.querySelector('.lp-note').textContent = note;
    const g = w.querySelector('.lp-grid');
    LANG.list.forEach(([c, name]) => { const b = document.createElement('button'); b.className = 'btn ' + (c === cur ? 'blue' : 'grey'); b.dataset.l = c; b.lang = c; b.textContent = name; b.setAttribute('translate', 'no'); g.appendChild(b); });
    document.body.appendChild(w);
    w.querySelectorAll('[data-l]').forEach(b => b.onclick = () => {
      const l = b.dataset.l; sfx('select');
      try { localStorage.setItem('starchart.lang', l); } catch (e) {}
      if (l === cur) { w.classList.add('out'); setTimeout(() => w.remove(), 300); }
      else LANG.set(l);
    });
  }
  window.__sc.langPicker = langPicker;
})();
