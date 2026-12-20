/* Starchart core engine: pure game logic, no DOM. Runs in the browser and in Node (tests). */
(function (root) {
  const D = (typeof module !== 'undefined' && module.exports) ? require('./data.js') : root.SC_DATA;
  const { DECKS, CONSTELLATIONS, COMETS, CHARTS, ECLIPSES, ENHANCEMENTS, EDITIONS, SEALS, PACKS, TRACK, CONFIG, SUITS, lightOf, isFace } = D;
  const CON = Object.fromEntries(CONSTELLATIONS.map(c => [c.id, c]));
  const COMET = Object.fromEntries(COMETS.map(c => [c.id, c]));
  const CHART = Object.fromEntries(CHARTS.map(c => [c.id, c]));
  const ECL = Object.fromEntries(ECLIPSES.map(c => [c.id, c]));
  const DECK = Object.fromEntries(DECKS.map(c => [c.id, c]));
  const { HEROES, INSTRUMENTS, STAKES, TAGS } = D;
  const HERO = Object.fromEntries(HEROES.map(c => [c.id, c]));
  const INST = Object.fromEntries(INSTRUMENTS.map(c => [c.id, c]));
  const TAG = Object.fromEntries(TAGS.map(c => [c.id, c]));
  const CHAL = Object.fromEntries((D.CHALLENGES || []).map(c => [c.id, c]));
  const chalOf = run => (run && run.chal && CHAL[run.chal]) || null;
  const SUIT_IDS = SUITS.map(s => s.id);

  // ---------- Seeded RNG (mulberry32); state lives in run.rng so saves resume exactly ----------
  function rand(run) {
    let t = (run.rng = (run.rng + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const randInt = (run, n) => Math.floor(rand(run) * n);
  const pickOne = (run, arr) => arr[randInt(run, arr.length)];
  function shuffle(run, arr) {
    for (let i = arr.length - 1; i > 0; i--) { const j = randInt(run, i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  }
  function seedFrom(str) {
    let h = 2166136261 >>> 0;
    for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  // Seeds are shown in the page, so keep them to plain letters, digits, - and _.
  function cleanSeed(t) { return String(t == null ? '' : t).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24); }
  function randomSeedText() {
    const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = '';
    for (let i = 0; i < 6; i++) s += A[Math.floor(Math.random() * A.length)];
    return s;
  }

  // ---------- Deck ----------
  function fullDeck() {
    const d = []; let id = 0;
    for (const s of SUITS) for (let r = 2; r <= 14; r++) d.push({ id: id++, suit: s.id, rank: r });
    return d;
  }
  const clone = o => JSON.parse(JSON.stringify(o));

  // ---------- Suits (Prism = every suit, Starsmear = paired suits) ----------
  const SMEAR = { sun: ['sun', 'star'], star: ['sun', 'star'], moon: ['moon', 'nebula'], nebula: ['moon', 'nebula'] };
  function suitsOf(k, opts = {}) {
    if (k.enh === 'prism') return SUIT_IDS;
    return opts.smear ? SMEAR[k.suit] : [k.suit];
  }
  const isSuit = (k, s, opts) => suitsOf(k, opts).includes(s);

  // ---------- Hand evaluation ----------
  function flushSubset(cards, need, opts) {
    if (cards.length < need) return null;
    let best = null;
    for (const s of SUIT_IDS) {
      const m = cards.filter(c => isSuit(c, s, opts));
      if (m.length >= need && (!best || m.length > best.length)) best = m;
    }
    return best;
  }
  function straightSubset(cards, need) {
    if (cards.length < need) return null;
    const byRank = {};
    for (const c of cards) if (!byRank[c.rank]) byRank[c.rank] = c;
    if (byRank[14]) byRank[1] = byRank[14];
    for (const len of need === 4 ? [5, 4] : [5]) {
      for (let top = 14; top >= len; top--) {
        let ok = true; for (let r = top; r > top - len; r--) if (!byRank[r]) { ok = false; break; }
        if (ok) { const out = []; for (let r = top; r > top - len; r--) out.push(byRank[r]); return out; }
      }
    }
    return null;
  }
  function evaluate(cards, opts = {}) {
    const n = cards.length, need = opts.four ? 4 : 5;
    const byRank = {};
    for (const c of cards) (byRank[c.rank] = byRank[c.rank] || []).push(c);
    const groups = Object.values(byRank).sort((a, b) => b.length - a.length || b[0].rank - a[0].rank);
    const counts = groups.map(g => g.length);
    const fs = flushSubset(cards, need, opts);
    const ss = straightSubset(cards, need);
    const sf = ss && flushSubset(ss, ss.length, opts) ? ss : null;
    const has = { pair: counts[0] >= 2, trio: counts[0] >= 3, quad: counts[0] >= 4, twopair: counts[0] >= 2 && counts[1] >= 2, straight: !!ss, flush: !!fs };
    let type, scoring;
    if (sf) { type = 'supernova'; scoring = sf; }
    else if (counts[0] >= 4) { type = 'quartet'; scoring = groups[0]; }
    else if (counts[0] === 3 && counts[1] >= 2) { type = 'orbit'; scoring = groups[0].concat(groups[1]); }
    else if (fs) { type = 'cluster'; scoring = fs; }
    else if (ss) { type = 'arc'; scoring = ss; }
    else if (counts[0] === 3) { type = 'trio'; scoring = groups[0]; }
    else if (counts[0] === 2 && counts[1] === 2) { type = 'twin'; scoring = groups[0].concat(groups[1]); }
    else if (counts[0] === 2) { type = 'binary'; scoring = groups[0]; }
    else { type = 'lone'; scoring = n ? [cards.slice().sort((a, b) => b.rank - a.rank)[0]] : []; }
    const set = new Set(scoring.map(c => c.id));
    scoring = cards.filter(c => set.has(c.id)); // keep played order
    return { type, scoring, has };
  }

  // ---------- Scoring (pure) ----------
  function optsFor(comets) {
    const o = {}; for (const id of comets || []) { const c = COMET[id]; if (c && c.rule) o[c.rule] = true; } return o;
  }
  function scoreHand(cards, st) {
    const state = Object.assign({ levels: {}, comets: [], cometEd: {}, eclipse: null, clouds: 0, maxClouds: CONFIG.clouds, sightings: CONFIG.sightings, maxSightings: CONFIG.sightings, dust: 0, held: [], deckLeft: 0, deckSize: 52, sector: 0, night: 0, cstate: {}, cometSlots: CONFIG.cometSlots, played: [] }, st);
    const ecl = state.eclipse ? ECL[state.eclipse] : null;
    let activeComets = ecl && ecl.noComets ? [] : state.comets;
    if (ecl && ecl.disableFirst) activeComets = activeComets.slice(1);
    if (ecl && ecl.noUpgrades) { cards = cards.map(strip); state.held = state.held.map(strip); }
    if (ecl && ecl.noHeld) state.held = [];
    const opts = optsFor(activeComets);
    // Meteorites have no rank or suit: they never shape the constellation, but always score.
    const stones = cards.filter(k => k.enh === 'meteor');
    const ev = evaluate(cards.filter(k => k.enh !== 'meteor'), opts);
    if (opts.splash) ev.scoring = cards.filter(k => k.enh !== 'meteor');
    if (stones.length) { const set = new Set(ev.scoring.concat(stones).map(k => k.id)); ev.scoring = cards.filter(k => set.has(k.id)); }
    const con = CON[ev.type];
    const lvl = ecl && ecl.noLevels ? 1 : (state.levels[ev.type] || 1);
    const comets = activeComets.map(id => COMET[id]).filter(Boolean);
    const used = state.comets.filter(id => state.cometEd[id] !== 'void').length;
    const s = Object.assign({}, state, { isSuit: (k, x) => k.enh !== 'meteor' && isSuit(k, x, opts), face: k => k.enh !== 'meteor' && (opts.masq || isFace(k)), emptySlots: Math.max(0, state.cometSlots - used), ncomets: state.comets.length });
    const blockedCard = k => !!(ecl && k.enh !== 'meteor' && ((ecl.blockSuit && k.suit === ecl.blockSuit && k.enh !== 'prism') || (ecl.blockFaces && isFace(k)) || (ecl.blockLow && k.rank <= 5) || (ecl.blockMid && k.rank >= 6 && k.rank <= 10) || (ecl.blockRank && k.rank === ecl.blockRank)));
    const live = ev.scoring.filter(k => !blockedCard(k));
    const nat = new Set(live.filter(k => k.enh !== 'prism').map(k => k.suit));
    const ctx = {
      type: ev.type, has: ev.has, played: cards.length, scoring: ev.scoring, cards,
      suitsScored: Math.min(4, nat.size + live.filter(k => k.enh === 'prism').length),
      light: con.light + (lvl - 1) * con.perLevel[0], glow: con.glow + (lvl - 1) * con.perLevel[1],
      dust: 0, steps: []
    };
    if (ecl && ecl.halfGlow) ctx.glow = Math.max(1, Math.floor(ctx.glow / 2));
    if (ecl && ecl.halfLight) ctx.light = Math.max(1, Math.floor(ctx.light / 2));
    ctx.steps.push({ kind: 'base', light: ctx.light, glow: ctx.glow });
    const push = (kind, id, op, amt, src) => ctx.steps.push({ kind, id, op, amt, src: src || null, light: ctx.light, glow: Math.round(ctx.glow * 1000) / 1000 });
    function eff(kind, id, e, src, parts = 'LGX') {
      if (!e) return;
      if (e.L && parts.includes('L')) { ctx.light += e.L; push(kind, id, 'L', e.L, src); }
      if (e.G && parts.includes('G')) { ctx.glow += e.G; push(kind, id, 'G', e.G, src); }
      if (e.X && e.X !== 1 && parts.includes('X')) { ctx.glow *= e.X; push(kind, id, 'X', e.X, src); }
    }
    ev.scoring.forEach((k, i) => {
      if (blockedCard(k)) { push('card', k.id, 'blocked', 0); return; }
      let times = 1 + (k.seal === 'twin' ? 1 : 0);
      for (const cm of comets) if (cm.retrig) times += cm.retrig(k, s, ctx, i) || 0;
      for (let t = 0; t < times; t++) {
        if (t > 0) push('card', k.id, 'again', t);
        if (k.enh !== 'meteor') eff('card', k.id, { L: lightOf(k.rank) });
        if (k.enh && ENHANCEMENTS[k.enh]) eff('card', k.id, ENHANCEMENTS[k.enh]);
        if (k.enh === 'ember') { const n = s.maxSightings - s.sightings; if (n > 0) eff('card', k.id, { G: 2 * n }); }
        if (k.ed && EDITIONS[k.ed]) eff('card', k.id, EDITIONS[k.ed]);
        if (k.seal === 'coin') { ctx.dust += 3; push('card', k.id, 'dust', 3); }
        for (const cm of comets) if (cm.card) eff('card', k.id, cm.card(k, s, ctx, i), cm.id);
      }
    });
    for (const k of state.held) {
      if (blockedCard(k)) continue;
      if (k.enh === 'iron') eff('held', k.id, { X: ENHANCEMENTS.iron.heldX });
      for (const cm of comets) if (cm.held) eff('held', k.id, cm.held(k, s), cm.id);
    }
    const handEff = comets.map(cm => (cm.hand ? cm.hand(ctx, s) : null));
    comets.forEach((cm, i) => { const ed = EDITIONS[state.cometEd[cm.id]]; if (ed) eff('comet', cm.id, ed, cm.id, 'LG'); eff('comet', cm.id, handEff[i], cm.id, 'LG'); });
    comets.forEach((cm, i) => { eff('comet', cm.id, handEff[i], cm.id, 'X'); const ed = EDITIONS[state.cometEd[cm.id]]; if (ed) eff('comet', cm.id, ed, cm.id, 'X'); });
    let total = Math.floor(ctx.light * ctx.glow);
    if (ecl && ecl.halve && ecl.halve.includes(ev.type)) total = Math.floor(total / 2);
    let zeroed = null;
    if (ecl && ecl.firstZero && state.sightings === state.maxSightings) zeroed = 'Blind Start';
    if (ecl && ecl.noRepeat && state.played.includes(ev.type)) zeroed = 'Already charted';
    if (state.onlyType && ev.type !== state.onlyType) zeroed = 'Only ' + CON[state.onlyType].name;
    if (zeroed) total = 0;
    return { type: ev.type, scoring: ev.scoring, light: ctx.light, glow: Math.round(ctx.glow * 100) / 100, total, steps: ctx.steps, dust: ctx.dust, zeroed };
  }

  const strip = k => ({ id: k.id, rank: k.rank, suit: k.suit });

  // ---------- Run state machine ----------
  const deckOf = run => DECK[run.deckType] || DECK.classic;
  const heroOf = run => HERO[run.hero] || null;
  // Every source of a run-wide bonus: deck, hero, bought Instruments, and the stake's rules.
  function mod(run, key) {
    let v = (deckOf(run)[key] || 0) + ((heroOf(run) || {})[key] || 0);
    for (const id of run.instruments || []) v += (INST[id] && INST[id][key]) || 0;
    for (const id of run.comets || []) { const c = COMET[id]; if (c && typeof c[key] === 'number' && !['cost', 'rarity'].includes(key)) v += c[key]; }
    if (run.bonus && run.bonus[key]) v += run.bonus[key];
    { const ch = chalOf(run); if (ch && typeof ch[key] === 'number' && !['dust', 'targetMul'].includes(key)) v += ch[key]; }
    for (const st of STAKES) if (st.id <= (run.stake || 0) && typeof st[key] === 'number' && key !== 'targetMul') v += st[key];
    return v;
  }
  const cometSlots = run => CONFIG.cometSlots + mod(run, 'cometSlots');
  const chartSlots = run => CONFIG.chartSlots + mod(run, 'chartSlots');
  function maxPlay(run) { const e = currentEclipse(run) && ECL[currentEclipse(run)]; return (e && e.maxPlay) || CONFIG.maxPlay; }
  function minPlay(run) { const e = currentEclipse(run) && ECL[currentEclipse(run)]; return (e && e.minPlay) || 1; }
  const packCost = (run, kind) => Math.max(1, PACKS[kind].cost + mod(run, 'packCost'));
  const teleCost = run => Math.max(1, CONFIG.telescopeCost + mod(run, 'teleCost'));
  function maxSightings(run) { const e = currentEclipse(run) && ECL[currentEclipse(run)]; return Math.max(1, CONFIG.sightings + mod(run, 'sightings') + ((e && e.sightings) || 0)); }
  function newRun(seedText, deckType = 'classic', opts = {}) {
    const seed = cleanSeed(seedText) || randomSeedText();
    const run = {
      v: 2, seed, rng: seedFrom(seed), sector: 0, night: 0,
      dust: CONFIG.startDust, comets: [], cometEd: {}, charts: [], cstate: {}, levels: {}, phase: 'map',
      cards: fullDeck(), nextId: 52, eclipses: [], deck: [], hand: [], discardPile: [], score: 0,
      sightings: 0, clouds: 0, target: 0, shop: null, pack: null, last: null, lastType: null, typeCount: {},
      stats: { hands: 0, best: 0, bestType: null, clouds: 0, skips: 0 }, deckType: DECK[deckType] ? deckType : 'classic', playedTypes: [],
      chal: CHAL[opts.chal] ? opts.chal : null, hero: HERO[opts.hero] ? opts.hero : null, stake: Math.max(0, Math.min(STAKES.length - 1, opts.stake | 0)), instruments: [], endless: false, tags: {}, bonus: {}, lastChart: null
    };
    // Eclipses: no repeats in a run, harder ones only from their min sector (0-based).
    const used = new Set();
    for (let i = 0; i < CONFIG.sectors; i++) {
      const pool = ECLIPSES.filter(e => (e.min || 0) <= i && !used.has(e.id));
      const e = pickOne(run, pool); used.add(e.id); run.eclipses.push(e.id);
    }
    const dk = deckOf(run), hero = heroOf(run);
    if (dk.dust) run.dust = dk.dust;
    if (hero) {
      if (hero.dust) run.dust += hero.dust;
      if (hero.levels) Object.assign(run.levels, hero.levels);
      if (hero.startComet) run.comets.push(pickOne(run, COMETS.filter(c => c.rarity === 1)).id);
    }
    if (dk.charts) run.charts = dk.charts.slice();
    const ch = chalOf(run);
    if (ch) {
      if (ch.deckOnly) run.cards = run.cards.filter(c => ch.deckOnly.includes(c.rank) && (!ch.deckSuits || ch.deckSuits.includes(c.suit)));
      if (ch.deckSuit) run.cards.forEach(c => { c.suit = ch.deckSuit; });
      if (ch.enhAll) run.cards.forEach(c => { c.enh = ch.enhAll; });
      if (ch.enhRandom) shuffle(run, run.cards.slice()).slice(0, ch.enhRandom.n).forEach(c => { c.enh = ch.enhRandom.enh; });
      if (ch.extraCards) for (let i = 0; i < ch.extraCards; i++) run.cards.push({ id: run.nextId++, suit: pickOne(run, SUIT_IDS), rank: 2 + randInt(run, 13) });
      if (ch.comets) run.comets = run.comets.concat(ch.comets.filter(id => COMET[id] && !run.comets.includes(id)));
      if (ch.rareComet) run.comets.push(pickOne(run, COMETS.filter(c => c.rarity === 3)).id);
      if (ch.charts) run.charts = run.charts.concat(ch.charts);
      if (ch.instruments) run.instruments = ch.instruments.slice();
      if (ch.levels) Object.assign(run.levels, ch.levels);
      if (ch.dust) run.dust = Math.max(0, run.dust + ch.dust);
    }
    if (dk.noFaces) run.cards = run.cards.filter(c => !isFace(c));
    if (dk.chaos) run.cards.forEach(c => { c.rank = 2 + randInt(run, 13); c.suit = pickOne(run, SUIT_IDS); });
    if (dk.startWonder) run.charts.push(pickOne(run, CHARTS.filter(c => c.kind === 'wonder')).id);
    if (dk.allLevels) for (const c of CONSTELLATIONS) run.levels[c.id] = Math.max(run.levels[c.id] || 1, dk.allLevels);
    if (dk.dual) run.cards.forEach(c => { if (c.suit === 'star') c.suit = 'sun'; if (c.suit === 'nebula') c.suit = 'moon'; });
    if (dk.upgrades) for (let i = 0; i < dk.upgrades; i++) {
      const c = run.cards[randInt(run, run.cards.length)];
      if (c.enh) { i--; continue; } c.enh = pickOne(run, Object.keys(ENHANCEMENTS));
    }
    return run;
  }
  function migrate(run) {
    if (!run || typeof run !== 'object') return null;
    run.seed = cleanSeed(run.seed) || randomSeedText();
    if (!run.cards) { run.cards = fullDeck(); run.nextId = 52; }
    for (const k of ['cometEd', 'cstate', 'typeCount', 'levels']) run[k] = run[k] || {};
    run.bonus = run.bonus || {}; run.stats = Object.assign({ hands: 0, best: 0, bestType: null, clouds: 0, skips: 0 }, run.stats); run.charts = run.charts || []; run.pack = run.pack || null; run.v = 2; run.deckType = run.deckType || 'classic'; run.instruments = run.instruments || []; run.tags = run.tags || {}; run.stake = run.stake || 0; run.hero = run.hero || null; run.endless = !!run.endless; run.playedTypes = run.playedTypes || [];
    if (run.shop && !run.shop.packs) { run.shop.packs = []; run.shop.eds = {}; }
    return run;
  }
  const currentEclipse = run => ((run.night === CONFIG.nightsPerSector - 1 || (chalOf(run) || {}).allEclipse) ? run.eclipses[run.sector] : null);
  function targetFor(run, sector = run.sector, night = run.night) {
    const last = CONFIG.baseTarget.length - 1;
    let t = (sector <= last ? CONFIG.baseTarget[sector] : CONFIG.baseTarget[last] * Math.pow(CONFIG.endlessGrowth, sector - last)) * CONFIG.nightMul[night];
    for (const st of STAKES) if (st.id <= (run.stake || 0) && st.targetMul) t *= st.targetMul;
    const e = (night === CONFIG.nightsPerSector - 1 || (chalOf(run) || {}).allEclipse) ? ECL[run.eclipses[sector]] : null;
    { const ch = chalOf(run); if (ch && ch.targetMul) t *= ch.targetMul; }
    if (e && e.targetMul) t *= e.targetMul;
    if (e) t *= Math.max(0.4, 1 - mod(run, 'eclipseEase'));
    return Math.round(t);
  }
  function handSize(run) {
    const e = currentEclipse(run) && ECL[currentEclipse(run)];
    return Math.max(3, CONFIG.handSize + ((e && e.handSize) || 0) + mod(run, 'handSize') + (run.juggle || 0));
  }
  const owns = (run, id) => run.comets.includes(id);
  const usedSlots = run => run.comets.filter(id => run.cometEd[id] !== 'void').length;
  function track(run, key, times = 1) {
    for (const c of COMETS) if ((c.on || c.track) === key && owns(run, c.id)) run.cstate[c.track] = Math.round(((run.cstate[c.track] || 0) + TRACK[c.track] * times) * 1000) / 1000;
  }
  function levelUp(run, type, n = 1) { run.levels[type] = (run.levels[type] || 1) + n; track(run, 'gravity', n); }
  function startNight(run) {
    const e = currentEclipse(run) && ECL[currentEclipse(run)];
    run.deck = shuffle(run, clone(run.cards));
    run.hand = []; run.discardPile = []; run.score = 0; run.last = null;
    run.sightings = maxSightings(run); run.playedTypes = [];
    run.clouds = e && e.clouds !== undefined ? e.clouds : Math.max(0, CONFIG.clouds + mod(run, 'clouds'));
    run.maxClouds = run.clouds;
    run.target = targetFor(run);
    run.phase = 'play';
    draw(run);
    return run;
  }
  function draw(run) {
    while (run.hand.length < handSize(run) && run.deck.length) run.hand.push(run.deck.pop());
  }
  function pick(run, ids) {
    const set = new Set(ids);
    const chosen = run.hand.filter(c => set.has(c.id));
    if (chosen.length !== set.size) throw new Error('card not in hand');
    return chosen;
  }
  function stateFor(run, ids = []) {
    const set = new Set(ids);
    return {
      levels: run.levels, comets: run.comets, cometEd: run.cometEd, eclipse: currentEclipse(run), clouds: run.clouds,
      sightings: run.sightings, maxSightings: maxSightings(run), dust: run.dust, deckLeft: run.deck.length, cometSlots: cometSlots(run), played: run.playedTypes,
      maxClouds: run.maxClouds === undefined ? run.clouds : run.maxClouds, deckSize: run.cards.length, sector: run.sector, night: run.night,
      held: run.hand.filter(c => !set.has(c.id)), cstate: run.cstate, onlyType: (chalOf(run) || {}).onlyType || null
    };
  }
  function preview(run, ids) {
    if (!ids.length) return null;
    const cards = pick(run, ids).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    return scoreHand(cards, stateFor(run, ids));
  }
  function play(run, ids) {
    if (run.phase !== 'play' || run.sightings <= 0) throw new Error('cannot play');
    if (!ids.length || ids.length > maxPlay(run)) throw new Error(`play 1 to ${maxPlay(run)} cards`);
    if (ids.length < minPlay(run)) throw new Error(`play at least ${minPlay(run)} cards`);
    const cards = pick(run, ids).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    const res = scoreHand(cards, stateFor(run, ids));
    run.score += res.total; run.sightings--; run.dust += res.dust; run.playedTypes.push(res.type);
    { const e = currentEclipse(run) && ECL[currentEclipse(run)]; if (e && e.dustPerPlay) { run.dust = Math.max(0, run.dust - e.dustPerPlay); res.drained = e.dustPerPlay; } }
    run.stats.hands++; run.lastType = res.type; run.typeCount[res.type] = (run.typeCount[res.type] || 0) + 1;
    if (res.total > run.stats.best) { run.stats.best = res.total; run.stats.bestType = res.type; }
    track(run, 'accrete');
    const set = new Set(ids);
    // Crystal stars may shatter after scoring.
    const shattered = [];
    const blocked = new Set((res.steps || []).filter(x => x.op === 'blocked').map(x => x.id));
    for (const k of res.scoring) if (k.enh === 'crystal' && !blocked.has(k.id) && !(currentEclipse(run) && ECL[currentEclipse(run)].noUpgrades) && rand(run) < ENHANCEMENTS.crystal.shatter) shattered.push(k.id);
    if (shattered.length) { shattered.forEach(id => { run.cards = run.cards.filter(c => c.id !== id); }); track(run, 'cull', shattered.length); res.shattered = shattered; }
    run.discardPile.push(...cards.filter(c => !shattered.includes(c.id))); run.hand = run.hand.filter(c => !set.has(c.id));
    draw(run);
    run.last = res;
    if (run.score >= run.target) endNight(run, true);
    else if (run.sightings === 0 || !run.hand.length) endNight(run, false);
    return res;
  }
  function discard(run, ids) {
    if (run.phase !== 'play' || run.clouds <= 0) throw new Error('no clouds left');
    if (!ids.length || ids.length > CONFIG.maxPlay) throw new Error('discard 1 to 5 cards');
    const cards = pick(run, ids); const set = new Set(ids);
    run.clouds--; run.discardPile.push(...cards); run.hand = run.hand.filter(c => !set.has(c.id));
    run.stats.clouds = (run.stats.clouds || 0) + 1;
    const nova = cards.filter(c => c.seal === 'nova').length; if (nova) run.dust += 2 * nova;
    { const e = currentEclipse(run) && ECL[currentEclipse(run)]; if (e && e.dustPerCloud) run.dust = Math.max(0, run.dust - e.dustPerCloud); }
    track(run, 'snow');
    draw(run);
    if (!run.hand.length) endNight(run, run.score >= run.target);
  }
  function interestFor(run, dust = run.dust) {
    const cap = (owns(run, 'bank') ? 5 : CONFIG.interestMax) + mod(run, 'interest');
    return Math.min(cap, Math.floor(Math.max(0, dust) / Math.max(2, CONFIG.interestPer + mod(run, 'interestPer'))));
  }
  function endNight(run, won) {
    run.juggle = 0;
    if (!won) { run.phase = 'lost'; return; }
    const base = ((run.night === 0 && (run.stake || 0) >= 2) || (chalOf(run) || {}).noNightReward) ? 0 : CONFIG.nightReward[run.night], sight = run.sightings * (CONFIG.perSightingLeft + mod(run, 'perSight'));
    const info = { used: maxSightings(run) - run.sightings };
    let comets = 0; for (const id of run.comets) { const c = COMET[id]; if (c && c.end) comets += c.end(run, info) || 0; }
    comets += mod(run, 'nightDust');
    track(run, 'night');
    const gilded = run.hand.filter(c => c.enh === 'gilded').length * 3;
    const interest = interestFor(run);
    const leveled = [];
    for (const c of run.hand) if (c.seal === 'chart' && run.lastType) { levelUp(run, run.lastType); leveled.push(run.lastType); }
    let chart = null;
    if (owns(run, 'astro') && run.charts.length < chartSlots(run)) { chart = pickOne(run, CHARTS.filter(c => !c.kind)).id; run.charts.push(chart); }
    const total = base + sight + comets + gilded + interest;
    run.reward = { base, sightings: sight, comets, gilded, interest, total, leveled, chart };
    run.dust += total;
    const lastNight = run.night === CONFIG.nightsPerSector - 1;
    if (lastNight && run.sector === CONFIG.sectors - 1 && !run.endless) { run.phase = 'won'; return; }
    run.phase = 'cleared';
  }
  // Endless: after charting the whole sky, keep going with ever bigger targets.
  function goEndless(run) {
    if (run.phase !== 'won') throw new Error('not won');
    run.endless = true; run.phase = 'cleared';
    const used = new Set(run.eclipses);
    for (let i = 0, n = run.eclipses.length + 8; run.eclipses.length < n; i++) {
      let pool = ECLIPSES.filter(e => !used.has(e.id)); if (!pool.length) { used.clear(); pool = ECLIPSES.slice(); }
      const e = pickOne(run, pool); used.add(e.id); run.eclipses.push(e.id);
    }
  }
  function ensureEclipses(run) {
    while (run.eclipses.length <= run.sector) run.eclipses.push(pickOne(run, ECLIPSES).id);
  }
  // Skip tags: one per Dusk and Midnight, decided by the seed.
  function tagFor(run, sector = run.sector, night = run.night) {
    if (night >= CONFIG.nightsPerSector - 1 || (chalOf(run) || {}).allEclipse) return null;
    const k = sector + ':' + night;
    if (!run.tags[k]) { const s = run.rng; run.rng = seedFrom(run.seed + 'tag' + k); run.tags[k] = pickOne(run, TAGS).id; run.rng = s; }
    return run.tags[k];
  }
  function skipNight(run) {
    if (run.phase !== 'map') throw new Error('not on the map');
    const tag = tagFor(run); if (!tag) throw new Error('cannot skip an Eclipse');
    run.stats.skips = (run.stats.skips || 0) + 1; track(run, 'skip');
    const got = { tag };
    const times = run.doubleTag && tag !== 'double' ? 2 : 1; if (tag !== 'double') run.doubleTag = false;
    for (let i = 0; i < times; i++) applyTag(run, tag, got);
    run.night++; run.lastSkip = got;
    return got;
  }
  function applyTag(run, tag, got) {
    const room = () => run.charts.length < chartSlots(run), cRoom = () => usedSlots(run) < cometSlots(run);
    const T = TAG[tag];
    if (tag === 'dust') run.dust += 12;
    else if (tag === 'level') { got.levels = distinct(run, CONSTELLATIONS.map(c => c.id), 2); got.levels.forEach(t => levelUp(run, t)); }
    else if (tag === 'chart') { if (run.charts.length < chartSlots(run)) { got.chart = pickOne(run, CHARTS).id; run.charts.push(got.chart); } else run.dust += 6; }
    else if (tag === 'star') { for (let i = 0; i < 2; i++) { const c = Object.assign(randomStar(run), { id: run.nextId++ }); run.cards.push(c); } }
    else if (tag === 'comet') { const pool = COMETS.filter(c => !run.comets.includes(c.id)); if (usedSlots(run) < cometSlots(run) && pool.length) { got.comet = pickOne(run, pool).id; run.comets.push(got.comet); } else run.dust += 6; }
    else if (tag === 'invest') run.dust += Math.min(15, Math.floor(Math.max(0, run.dust) / 3));
    else if (tag === 'rare') { const pool = COMETS.filter(c => c.rarity === 3 && !owns(run, c.id)); if (cRoom() && pool.length) { got.comet = pickOne(run, pool).id; run.comets.push(got.comet); } else run.dust += 6; }
    else if (T && T.ed) { const pool = run.comets.filter(id => !run.cometEd[id]); if (pool.length) { const id = pickOne(run, pool); run.cometEd[id] = T.ed; got.comet = id; } else run.dust += 6; }
    else if (tag === 'wonder' || tag === 'map') { if (room()) { got.chart = pickOne(run, CHARTS.filter(c => c.kind === tag)).id; run.charts.push(got.chart); } else run.dust += 6; }
    else if (tag === 'double') run.doubleTag = true;
    else if (tag === 'juggle') run.juggle = (run.juggle || 0) + 3;
    else if (tag === 'eclreroll') { const pool = ECLIPSES.filter(e => (e.min || 0) <= Math.min(run.sector, 7) && !run.eclipses.includes(e.id)); if (pool.length) run.eclipses[run.sector] = pickOne(run, pool).id; }
    else if (tag === 'windfall') run.dust += Math.min(25, Math.max(0, run.dust));
    else if (tag === 'handy') run.dust += Math.min(25, run.stats.hands || 0);
    else if (tag === 'cloudy') run.dust += Math.min(25, run.stats.clouds || 0);
    else if (tag === 'meteor') { const t = Object.entries(run.typeCount).sort((a, b) => b[1] - a[1])[0]; const type = t ? t[0] : 'binary'; levelUp(run, type, 2); got.levels = [type]; }
    else if (tag === 'orbital') { const type = pickOne(run, CONSTELLATIONS).id; levelUp(run, type, 3); got.levels = [type]; }
    else if (tag === 'topup') { for (let i = 0; i < 2; i++) { const pool = COMETS.filter(c => c.rarity === 1 && !owns(run, c.id)); if (cRoom() && pool.length) run.comets.push(pickOne(run, pool).id); } }
    else if (tag === 'speed') run.dust += 4 * (run.stats.skips || 0);
  }
  function buyInstrument(run) {
    const s = run.shop; if (!s || !s.instrument) throw new Error('none for sale');
    const it = INST[s.instrument], cost = it.cost;
    if (run.dust < cost) throw new Error('not enough stardust');
    run.dust -= cost; run.instruments.push(it.id); s.instrument = null;
  }
  function advance(run) {
    if (run.phase !== 'cleared') throw new Error('not cleared');
    openShop(run);
  }

  // ---------- Card edits (deck is persistent: edit every copy by id) ----------
  function editCard(run, id, fn) {
    for (const arr of [run.cards, run.hand, run.deck, run.discardPile]) for (const c of arr || []) if (c.id === id) fn(c);
  }
  function removeCard(run, id) {
    for (const k of ['cards', 'hand', 'deck', 'discardPile']) run[k] = (run[k] || []).filter(c => c.id !== id);
  }

  // ---------- Shop ----------
  function rollComets(run, n = CONFIG.shopComets) {
    if ((chalOf(run) || {}).noComets) return [];
    const owned = new Set(run.comets);
    const pool = COMETS.filter(c => !owned.has(c.id));
    const weighted = [], rareW = 1 + mod(run, 'rareMul');
    for (const c of pool) for (let i = 0; i < (c.rarity === 3 ? rareW : 4 - c.rarity); i++) weighted.push(c.id);
    const out = [];
    const distinct = new Set(weighted).size;
    while (out.length < Math.min(n, distinct)) { const id = pickOne(run, weighted); if (!out.includes(id)) out.push(id); }
    return out;
  }
  function rollEditions(run, ids) {
    const eds = {};
    for (const id of ids) if (rand(run) < CONFIG.cometEditionChance * Math.max(1, mod(run, 'edMul'))) eds[id] = pickOne(run, ['shimmer', 'radiant', 'prismatic', 'void']);
    return eds;
  }
  function openShop(run) {
    const comets = rollComets(run, CONFIG.shopComets + mod(run, 'shopComets'));
    const kinds = (chalOf(run) || {}).onlyPack ? [chalOf(run).onlyPack] : ['star', 'star', 'chart', 'chart', 'scope', 'scope', 'wonder'];
    run.shop = {
      comets, eds: rollEditions(run, comets),
      packs: Array.from({ length: CONFIG.shopPacks }, () => ({ kind: pickOne(run, kinds), bought: false })),
      telescope: pickOne(run, CONSTELLATIONS).id,
      telescopeBought: false,
      reroll: owns(run, 'freeroll') ? 0 : Math.max(0, CONFIG.rerollBase + mod(run, 'reroll')),
      rerollNext: Math.max(0, CONFIG.rerollBase + mod(run, 'reroll')),
      instrument: (() => { const own = run.instruments || []; const pool = INSTRUMENTS.filter(i => !own.includes(i.id) && (!i.req || own.includes(i.req))); return pool.length ? pickOne(run, pool).id : null; })()
    };
    run.pack = null;
    run.phase = 'shop';
  }
  const cometCost = (run, id) => Math.max(1, COMET[id].cost + ((run.stake || 0) >= 3 ? 1 : 0) + (run.shop && run.shop.eds && run.shop.eds[id] ? 2 : 0) - mod(run, 'cometDiscount'));
  function buyComet(run, id) {
    const s = run.shop; const c = COMET[id];
    if (!s || !s.comets.includes(id)) throw new Error('not for sale');
    const ed = s.eds && s.eds[id];
    if (ed !== 'void' && usedSlots(run) >= cometSlots(run)) throw new Error('comet slots full');
    const cost = cometCost(run, id);
    if (run.dust < cost) throw new Error('not enough stardust');
    run.dust -= cost; run.comets.push(id); if (ed) run.cometEd[id] = ed;
    s.comets = s.comets.filter(x => x !== id);
  }
  const sellValue = id => Math.max(1, Math.floor(COMET[id].cost / 2));
  function sellComet(run, id) {
    if (!run.comets.includes(id)) throw new Error('not owned');
    run.dust += sellValue(id); run.comets = run.comets.filter(x => x !== id); delete run.cometEd[id]; track(run, 'sell');
  }
  function moveComet(run, id, dir) {
    const i = run.comets.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= run.comets.length) return;
    [run.comets[i], run.comets[j]] = [run.comets[j], run.comets[i]];
  }
  function reroll(run) {
    const s = run.shop;
    if ((chalOf(run) || {}).noReroll) throw new Error('no rerolls in this challenge');
    if (run.dust < s.reroll) throw new Error('not enough stardust');
    run.dust -= s.reroll; s.reroll = s.rerollNext !== undefined && s.reroll === 0 && s.rerollNext > 0 ? s.rerollNext : s.reroll + 1; s.rerollNext = undefined; s.comets = rollComets(run, CONFIG.shopComets + mod(run, 'shopComets')); s.eds = rollEditions(run, s.comets); track(run, 'reroll');
  }
  function buyTelescope(run) {
    const s = run.shop;
    if (s.telescopeBought) throw new Error('sold out');
    const tc = teleCost(run); if (run.dust < tc) throw new Error('not enough stardust');
    run.dust -= tc; levelUp(run, s.telescope, 1 + mod(run, 'teleLevels')); s.telescopeBought = true;
  }
  function randomStar(run) {
    const P = CONFIG.starPack;
    const c = { id: -1, suit: pickOne(run, SUIT_IDS), rank: 2 + randInt(run, 13) };
    if (rand(run) < P.enh) c.enh = pickOne(run, Object.keys(ENHANCEMENTS));
    if (rand(run) < P.ed) c.ed = pickOne(run, ['shimmer', 'radiant', 'prismatic']);
    if (rand(run) < P.seal) c.seal = pickOne(run, Object.keys(SEALS));
    if (!c.enh && !c.ed && !c.seal) c.enh = pickOne(run, Object.keys(ENHANCEMENTS));
    return c;
  }
  function distinct(run, pool, n) { const p = pool.slice(); shuffle(run, p); return p.slice(0, n); }
  function buyPack(run, i) {
    const s = run.shop; const p = s && s.packs[i];
    if (!p || p.bought) throw new Error('sold out');
    const def = PACKS[p.kind], cost = packCost(run, p.kind), n = def.choices + mod(run, 'packChoices');
    if (run.dust < cost) throw new Error('not enough stardust');
    run.dust -= cost; p.bought = true; track(run, 'pack');
    let options;
    if (p.kind === 'star') options = Array.from({ length: n }, () => randomStar(run));
    else if (p.kind === 'chart') options = distinct(run, CHARTS.filter(c => c.kind !== 'wonder').map(c => c.id), n);
    else if (p.kind === 'wonder') options = distinct(run, CHARTS.filter(c => c.kind === 'wonder').map(c => c.id), n);
    else options = distinct(run, CONSTELLATIONS.map(c => c.id), n);
    run.pack = { kind: p.kind, options };
    return run.pack;
  }
  function pickFromPack(run, idx) {
    const pk = run.pack; if (!pk) throw new Error('no pack open');
    if (idx === null || idx === undefined) { run.pack = null; return null; }
    const o = pk.options[idx]; if (o === undefined) throw new Error('bad choice');
    if (pk.kind === 'star') { const c = Object.assign({}, o, { id: run.nextId++ }); run.cards.push(c); track(run, 'holo'); }
    else if (pk.kind === 'chart' || pk.kind === 'wonder') { if (run.charts.length >= chartSlots(run)) throw new Error('chart slots full'); run.charts.push(o); }
    else levelUp(run, o);
    run.pack = null;
    return o;
  }
  function leaveShop(run) {
    run.shop = null; run.pack = null;
    run.night++;
    if (run.night >= CONFIG.nightsPerSector) { run.night = 0; run.sector++; }
    ensureEclipses(run);
    run.phase = 'map';
  }

  // ---------- Charts ----------
  function chartUsable(run, chartId, ids = []) {
    const ch = CHART[chartId];
    if ((ch.min > 0 || ch.play) && run.phase !== 'play') return 'Use it during a night, on stars in your hand';
    if (ids.length < ch.min || ids.length > ch.max) return ch.min === ch.max ? (ch.min ? `Select exactly ${ch.min} star${ch.min > 1 ? 's' : ''}` : 'Deselect your stars first') : `Select ${ch.min} to ${ch.max} stars`;
    if (ch.op === 'gift' && usedSlots(run) >= cometSlots(run)) return 'No room for a Comet';
    if (ch.op === 'gleam' && !run.comets.some(id => !run.cometEd[id])) return 'No Comet to gleam';
    if (ch.op === 'wraith' && (usedSlots(run) >= cometSlots(run) || !COMETS.some(c => c.rarity === 3 && !owns(run, c.id)))) return 'No room for a Comet';
    if (ch.op === 'ecto' && !run.comets.some(id => !run.cometEd[id])) return 'No Comet for that';
    if (ch.op === 'hex' && !run.comets.length) return 'No Comet for that';
    if (ch.op === 'fool' && (!run.lastChart || run.lastChart === 'wanderer')) return 'No Chart used yet';
    if (ch.op === 'ouija' && handSize(run) <= 4) return 'Your hand is too small';
    return null;
  }
  function useChart(run, idx, ids = []) {
    const chartId = run.charts[idx]; const ch = CHART[chartId];
    if (!ch) throw new Error('no chart there');
    const why = chartUsable(run, chartId, ids); if (why) throw new Error(why);
    if (ch.min > 0) pick(run, ids);
    run.charts.splice(idx, 1);
    let msg = '';
    const room = () => run.charts.length < chartSlots(run);
    const addStars = (n, mk) => { for (let i = 0; i < n; i++) { const c = Object.assign(randomStar(run), mk(), { id: run.nextId++ }); if (!c.enh) c.enh = pickOne(run, Object.keys(ENHANCEMENTS)); run.cards.push(c); run.deck.push(c); } track(run, 'holo', n); };
    const destroy = id => { removeCard(run, id); track(run, 'cull'); };
    if (ch.enh) { ids.forEach(id => editCard(run, id, c => { c.enh = ch.enh; })); msg = `${ids.length} made ${ENHANCEMENTS[ch.enh].name}`; }
    else if (ch.seal) { ids.forEach(id => editCard(run, id, c => { c.seal = ch.seal; })); msg = SEALS[ch.seal].name; }
    else if (ch.op === 'lower') { ids.forEach(id => editCard(run, id, c => { c.rank = Math.max(2, c.rank - 1); })); msg = 'Ranks lowered'; }
    else if (ch.op === 'shine') { ids.forEach(id => editCard(run, id, c => { c.ed = 'shimmer'; })); msg = EDITIONS.shimmer.name; }
    else if (ch.op === 'aura') { const ed = pickOne(run, ['shimmer', 'radiant', 'prismatic']); ids.forEach(id => editCard(run, id, c => { c.ed = ed; })); msg = EDITIONS[ed].name; }
    else if (ch.op === 'scales') { const g = Math.min(30, run.comets.reduce((a, id) => a + sellValue(id), 0)); run.dust += g; msg = `+${g} Stardust`; }
    else if (ch.op === 'fool') { run.charts.push(run.lastChart); msg = CHART[run.lastChart].name; }
    else if (ch.op === 'emperor' || ch.op === 'oracle') { const pool = CHARTS.filter(c => (ch.op === 'oracle' ? c.kind === 'map' : !c.kind) && c.id !== ch.id); let n = 0; for (let i = 0; i < 2 && room(); i++) { run.charts.push(pickOne(run, pool).id); n++; } msg = `+${n}`; }
    else if (ch.op === 'level') { levelUp(run, ch.con); msg = `${CON[ch.con].name} leveled up`; }
    else if (ch.op === 'allup') { CONSTELLATIONS.forEach(c => levelUp(run, c.id)); msg = 'Every constellation leveled up'; }
    else if (ch.op === 'wraith') { const c = pickOne(run, COMETS.filter(x => x.rarity === 3 && !owns(run, x.id))); run.comets.push(c.id); run.dust = 0; msg = `${c.name} appeared`; }
    else if (ch.op === 'sigil') { const su = pickOne(run, SUIT_IDS); run.hand.forEach(k => editCard(run, k.id, c => { c.suit = su; })); msg = 'Suits changed'; }
    else if (ch.op === 'ouija') { const r = 2 + randInt(run, 13); run.hand.forEach(k => editCard(run, k.id, c => { c.rank = r; })); run.bonus.handSize = (run.bonus.handSize || 0) - 1; msg = 'Ranks changed'; }
    else if (ch.op === 'ecto') { const id = pickOne(run, run.comets.filter(x => !run.cometEd[x])); run.cometEd[id] = 'void'; run.bonus.handSize = (run.bonus.handSize || 0) - 1; msg = `${COMET[id].name}: ${EDITIONS.void.name}`; }
    else if (ch.op === 'immolate') { const ks = shuffle(run, run.hand.slice()).slice(0, 5); ks.forEach(k => destroy(k.id)); run.dust += 20; draw(run); msg = `${ks.length} destroyed`; }
    else if (ch.op === 'hex') { const id = pickOne(run, run.comets); run.comets.filter(x => x !== id).forEach(x => { delete run.cometEd[x]; }); run.comets = [id]; run.cometEd[id] = 'prismatic'; msg = `${COMET[id].name}: ${EDITIONS.prismatic.name}`; }
    else if (ch.op === 'incant') { destroy(ids[0]); addStars(4, () => ({ rank: 2 + randInt(run, 9) })); draw(run); msg = '+4'; }
    else if (ch.op === 'familiar') { destroy(ids[0]); addStars(3, () => ({ rank: 11 + randInt(run, 3) })); draw(run); msg = '+3'; }
    else if (ch.op === 'grim') { destroy(ids[0]); addStars(2, () => ({ rank: 14 })); draw(run); msg = '+2'; }
    else if (ch.op === 'cryptid') { const src = run.hand.find(c => c.id === ids[0]); for (let i = 0; i < 2; i++) { const c = { id: run.nextId++, rank: src.rank, suit: src.suit }; ['enh', 'ed', 'seal'].forEach(k => { if (src[k]) c[k] = src[k]; }); run.cards.push(c); run.deck.push(c); } track(run, 'holo', 2); msg = '+2'; }
    else if (ch.suit) { ids.forEach(id => editCard(run, id, c => { c.suit = ch.suit; })); msg = 'Suits changed'; }
    else if (ch.op === 'rise') { ids.forEach(id => editCard(run, id, c => { c.rank = Math.min(14, c.rank + 1); })); msg = 'Ranks raised'; }
    else if (ch.op === 'cull') { ids.forEach(id => destroy(id)); draw(run); msg = `${ids.length} destroyed`; }
    else if (ch.op === 'mirror') { const src = run.hand.find(c => c.id === ids[1]); const copy = { rank: src.rank, suit: src.suit, enh: src.enh, ed: src.ed, seal: src.seal }; editCard(run, ids[0], c => { delete c.enh; delete c.ed; delete c.seal; Object.keys(copy).forEach(k => copy[k] !== undefined && (c[k] = copy[k])); }); msg = 'Copied'; }
    else if (ch.op === 'purse') { const g = Math.min(run.dust, 20); run.dust += g; msg = `+${g} Stardust`; }
    else if (ch.op === 'seer') { const t = Object.entries(run.typeCount).sort((a, b) => b[1] - a[1])[0]; const type = t ? t[0] : 'binary'; levelUp(run, type); msg = `${CON[type].name} leveled up`; }
    else if (ch.op === 'gift') { const pool = COMETS.filter(c => !owns(run, c.id) && c.rarity < 3); const c = pickOne(run, pool); run.comets.push(c.id); msg = `${c.name} appeared`; }
    else if (ch.op === 'gleam') { if (rand(run) < 1 / 3) { const pool = run.comets.filter(id => !run.cometEd[id]); const id = pickOne(run, pool); const ed = pickOne(run, ['shimmer', 'radiant', 'prismatic']); run.cometEd[id] = ed; msg = `${COMET[id].name} turned ${EDITIONS[ed].name}`; } else msg = 'Nothing happened'; }
    if (ch.op !== 'fool') run.lastChart = chartId;
    track(run, 'chart');
    return msg;
  }

  // ---------- Progression helpers ----------
  function deckUnlocked(dk, meta) {
    const u = (typeof dk === 'string' ? DECK[dk] : dk).unlock; if (!u) return true;
    return (meta.runs || 0) >= (u.runs || 0) && (meta.bestSector || 0) >= (u.sector || 0) && (meta.wins || 0) >= (u.wins || 0);
  }
  const chalUnlocked = (id, meta) => (meta.runs || 0) >= 3 || (meta.wins || 0) >= 1;
  // Achievements newly earned by this meta (ids not yet in meta.ach).
  function newAchievements(meta) { const got = meta.ach || {}; return (D.ACHIEVEMENTS || []).filter(a => !got[a.id] && (() => { try { return a.test(meta, D); } catch (e) { return false; } })()).map(a => a.id); }
  function dailySeed(date) { const d = date || new Date(); return 'DAY' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); }
  // Best play in hand (by score now). Used by the Hint button.
  function bestPlay(run) {
    const h = run.hand, n = h.length; let best = null;
    for (let m = 1; m < (1 << n); m++) {
      const ids = []; for (let i = 0; i < n; i++) if (m & (1 << i)) ids.push(h[i].id);
      if (ids.length > maxPlay(run) || ids.length < minPlay(run)) continue;
      const p = preview(run, ids);
      // prefer higher score, then fewer cards (keeps good cards for later)
      if (!best || p.total > best.p.total || (p.total === best.p.total && ids.length < best.ids.length)) best = { ids, p };
    }
    if (!best) return null;
    const keep = new Set(best.p.scoring.map(c => c.id));
    // play only scoring cards unless extra cards are needed (Full Sky)
    let ids = best.ids.filter(id => keep.has(id)); if (ids.length < minPlay(run)) ids = best.ids;
    return { ids, total: best.p.total, type: best.p.type };
  }

  const SC = {
    deckUnlocked, dailySeed, chalUnlocked, newAchievements, CHAL, chalOf, bestPlay, rand, shuffle, seedFrom, randomSeedText, fullDeck, evaluate, scoreHand, isSuit, suitsOf, optsFor,
    newRun, migrate, startNight, play, discard, preview, advance, openShop, buyComet, sellComet, sellValue, moveComet, cometCost,
    reroll, buyTelescope, buyPack, packCost, teleCost, pickFromPack, leaveShop, useChart, chartUsable, interestFor, usedSlots, levelUp,
    currentEclipse, targetFor, mod, heroOf, goEndless, skipNight, tagFor, buyInstrument, HERO, INST, TAG, handSize, cometSlots, chartSlots, maxPlay, minPlay, maxSightings, deckOf, CON, DECK, COMET, CHART, ECL, D
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC; else root.SC = SC;
})(typeof window !== 'undefined' ? window : globalThis);
