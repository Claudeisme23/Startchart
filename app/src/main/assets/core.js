/* Starchart core engine: pure game logic, no DOM. Runs in the browser and in Node (tests). */
(function (root) {
  const D = (typeof module !== 'undefined' && module.exports) ? require('./data.js') : root.SC_DATA;
  const { CONSTELLATIONS, COMETS, ECLIPSES, CONFIG, SUITS, lightOf } = D;
  const CON = Object.fromEntries(CONSTELLATIONS.map(c => [c.id, c]));
  const COMET = Object.fromEntries(COMETS.map(c => [c.id, c]));
  const ECL = Object.fromEntries(ECLIPSES.map(c => [c.id, c]));

  // ---------- Seeded RNG (mulberry32); state lives in run.rng so saves resume exactly ----------
  function rand(run) {
    let t = (run.rng = (run.rng + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const randInt = (run, n) => Math.floor(rand(run) * n);
  function shuffle(run, arr) {
    for (let i = arr.length - 1; i > 0; i--) { const j = randInt(run, i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; }
    return arr;
  }
  function seedFrom(str) {
    let h = 2166136261 >>> 0;
    for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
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

  // ---------- Hand evaluation ----------
  function evaluate(cards) {
    const n = cards.length;
    const byRank = {};
    for (const c of cards) (byRank[c.rank] = byRank[c.rank] || []).push(c);
    const groups = Object.values(byRank).sort((a, b) => b.length - a.length || b[0].rank - a[0].rank);
    const counts = groups.map(g => g.length);
    const flush = n === 5 && cards.every(c => c.suit === cards[0].suit);
    let straight = false;
    if (n === 5 && groups.length === 5) {
      const rs = cards.map(c => c.rank).sort((a, b) => a - b);
      straight = rs[4] - rs[0] === 4 || (rs.join() === '2,3,4,5,14');
    }
    const has = { pair: counts[0] >= 2, straight, flush };
    let type, scoring;
    if (straight && flush) { type = 'supernova'; scoring = cards.slice(); }
    else if (counts[0] === 4) { type = 'quartet'; scoring = groups[0]; }
    else if (counts[0] === 3 && counts[1] === 2) { type = 'orbit'; scoring = cards.slice(); }
    else if (flush) { type = 'cluster'; scoring = cards.slice(); }
    else if (straight) { type = 'arc'; scoring = cards.slice(); }
    else if (counts[0] === 3) { type = 'trio'; scoring = groups[0]; }
    else if (counts[0] === 2 && counts[1] === 2) { type = 'twin'; scoring = groups[0].concat(groups[1]); }
    else if (counts[0] === 2) { type = 'binary'; scoring = groups[0]; }
    else { type = 'lone'; scoring = n ? [cards.slice().sort((a, b) => b.rank - a.rank)[0]] : []; }
    // keep scoring cards in the order they were played
    const set = new Set(scoring.map(c => c.id));
    scoring = cards.filter(c => set.has(c.id));
    return { type, scoring, has };
  }

  // ---------- Scoring (pure) ----------
  // state: { levels, comets: [ids], eclipse: id|null, clouds }
  function scoreHand(cards, state) {
    const ev = evaluate(cards);
    const con = CON[ev.type];
    const lvl = (state.levels && state.levels[ev.type]) || 1;
    const ecl = state.eclipse ? ECL[state.eclipse] : null;
    const comets = (state.comets || []).map(id => COMET[id]).filter(Boolean);
    const ctx = {
      type: ev.type, has: ev.has, played: cards.length,
      light: con.light + (lvl - 1) * con.perLevel[0],
      glow: con.glow + (lvl - 1) * con.perLevel[1],
      suitsScored: new Set(ev.scoring.map(c => c.suit)).size,
      steps: []
    };
    ctx.steps.push({ kind: 'base', light: ctx.light, glow: ctx.glow });
    const order = ev.scoring.slice();
    if (order.length && comets.some(c => c.retriggerFirst)) order.splice(1, 0, order[0]);
    for (const card of order) {
      const blocked = ecl && ((ecl.blockSuit && card.suit === ecl.blockSuit) || (ecl.blockFaces && card.rank >= 11 && card.rank <= 13));
      if (!blocked) ctx.light += lightOf(card.rank);
      for (const cm of comets) if (cm.onCard) cm.onCard(ctx, card, state);
      for (const cm of comets) if (cm.onCardFinal) cm.onCardFinal(ctx, card, state);
      ctx.steps.push({ kind: 'card', id: card.id, blocked: !!blocked, light: ctx.light, glow: ctx.glow });
    }
    for (const cm of comets) if (cm.onHand) { const b = [ctx.light, ctx.glow]; cm.onHand(ctx, state); if (b[0] !== ctx.light || b[1] !== ctx.glow) ctx.steps.push({ kind: 'comet', id: cm.id, light: ctx.light, glow: ctx.glow }); }
    for (const cm of comets) if (cm.onFinal) { const g = ctx.glow; cm.onFinal(ctx, state); if (g !== ctx.glow) ctx.steps.push({ kind: 'comet', id: cm.id, light: ctx.light, glow: ctx.glow }); }
    let total = Math.floor(ctx.light * ctx.glow);
    if (ecl && ecl.halve && ecl.halve.includes(ev.type)) total = Math.floor(total / 2);
    return { type: ev.type, scoring: ev.scoring, light: ctx.light, glow: Math.round(ctx.glow * 100) / 100, total, steps: ctx.steps };
  }

  // ---------- Run state machine ----------
  function newRun(seedText) {
    const seed = seedText || randomSeedText();
    const run = {
      v: 1, seed, rng: seedFrom(seed), sector: 0, night: 0,
      dust: CONFIG.startDust, comets: [], levels: {}, phase: 'map',
      eclipses: [], deck: [], hand: [], discardPile: [], score: 0,
      sightings: 0, clouds: 0, target: 0, shop: null, last: null,
      stats: { hands: 0, best: 0, bestType: null }
    };
    const pool = ECLIPSES.map(e => e.id);
    for (let i = 0; i < CONFIG.sectors; i++) run.eclipses.push(pool[randInt(run, pool.length)]);
    return run;
  }
  const currentEclipse = run => (run.night === CONFIG.nightsPerSector - 1 ? run.eclipses[run.sector] : null);
  function targetFor(run, sector = run.sector, night = run.night) {
    let t = CONFIG.baseTarget[sector] * CONFIG.nightMul[night];
    const e = night === CONFIG.nightsPerSector - 1 ? ECL[run.eclipses[sector]] : null;
    if (e && e.targetMul) t *= e.targetMul;
    return Math.round(t);
  }
  function handSize(run) {
    const e = currentEclipse(run) && ECL[currentEclipse(run)];
    return CONFIG.handSize + ((e && e.handSize) || 0);
  }
  function startNight(run) {
    const e = currentEclipse(run) && ECL[currentEclipse(run)];
    run.deck = shuffle(run, fullDeck());
    run.hand = []; run.discardPile = []; run.score = 0; run.last = null;
    run.sightings = CONFIG.sightings;
    run.clouds = e && e.clouds !== undefined ? e.clouds : CONFIG.clouds;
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
  function stateFor(run) { return { levels: run.levels, comets: run.comets, eclipse: currentEclipse(run), clouds: run.clouds }; }
  function preview(run, ids) {
    if (!ids.length) return null;
    return scoreHand(pick(run, ids), stateFor(run));
  }
  function play(run, ids) {
    if (run.phase !== 'play' || run.sightings <= 0) throw new Error('cannot play');
    if (!ids.length || ids.length > CONFIG.maxPlay) throw new Error('play 1 to 5 cards');
    const cards = pick(run, ids);
    const res = scoreHand(cards, stateFor(run));
    run.score += res.total; run.sightings--;
    run.stats.hands++;
    if (res.total > run.stats.best) { run.stats.best = res.total; run.stats.bestType = res.type; }
    const set = new Set(ids);
    run.discardPile.push(...cards); run.hand = run.hand.filter(c => !set.has(c.id));
    draw(run);
    run.last = res;
    if (run.score >= run.target) endNight(run, true);
    else if (run.sightings === 0) endNight(run, false);
    return res;
  }
  function discard(run, ids) {
    if (run.phase !== 'play' || run.clouds <= 0) throw new Error('no clouds left');
    if (!ids.length || ids.length > CONFIG.maxPlay) throw new Error('discard 1 to 5 cards');
    const cards = pick(run, ids); const set = new Set(ids);
    run.clouds--; run.discardPile.push(...cards); run.hand = run.hand.filter(c => !set.has(c.id));
    draw(run);
  }
  function endNight(run, won) {
    if (!won) { run.phase = 'lost'; return; }
    let reward = CONFIG.nightReward[run.night] + run.sightings * CONFIG.perSightingLeft;
    let bonus = 0;
    for (const id of run.comets) { const c = COMET[id]; if (c && c.onEnd) bonus += c.onEnd(run); }
    run.reward = { base: CONFIG.nightReward[run.night], sightings: run.sightings * CONFIG.perSightingLeft, comets: bonus, total: reward + bonus };
    run.dust += reward + bonus;
    const lastNight = run.night === CONFIG.nightsPerSector - 1;
    if (lastNight && run.sector === CONFIG.sectors - 1) { run.phase = 'won'; return; }
    run.phase = 'cleared';
  }
  function advance(run) {
    if (run.phase !== 'cleared') throw new Error('not cleared');
    openShop(run);
  }
  // ---------- Shop ----------
  function rollComets(run) {
    const owned = new Set(run.comets);
    const pool = COMETS.filter(c => !owned.has(c.id));
    const weighted = [];
    for (const c of pool) for (let i = 0; i < (4 - c.rarity); i++) weighted.push(c.id);
    const out = [];
    while (out.length < CONFIG.shopComets && weighted.length) {
      const id = weighted[randInt(run, weighted.length)];
      if (!out.includes(id)) out.push(id);
      if (out.length >= new Set(weighted).size) break;
    }
    return out;
  }
  function openShop(run) {
    run.shop = {
      comets: rollComets(run),
      telescope: CONSTELLATIONS[randInt(run, CONSTELLATIONS.length)].id,
      telescopeBought: false,
      reroll: CONFIG.rerollBase
    };
    run.phase = 'shop';
  }
  function buyComet(run, id) {
    const s = run.shop; const c = COMET[id];
    if (!s || !s.comets.includes(id)) throw new Error('not for sale');
    if (run.comets.length >= CONFIG.cometSlots) throw new Error('comet slots full');
    if (run.dust < c.cost) throw new Error('not enough stardust');
    run.dust -= c.cost; run.comets.push(id); s.comets = s.comets.filter(x => x !== id);
  }
  const sellValue = id => Math.max(1, Math.floor(COMET[id].cost / 2));
  function sellComet(run, id) {
    if (!run.comets.includes(id)) throw new Error('not owned');
    run.dust += sellValue(id); run.comets = run.comets.filter(x => x !== id);
  }
  function moveComet(run, id, dir) {
    const i = run.comets.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= run.comets.length) return;
    [run.comets[i], run.comets[j]] = [run.comets[j], run.comets[i]];
  }
  function reroll(run) {
    const s = run.shop;
    if (run.dust < s.reroll) throw new Error('not enough stardust');
    run.dust -= s.reroll; s.reroll++; s.comets = rollComets(run);
  }
  function buyTelescope(run) {
    const s = run.shop;
    if (s.telescopeBought) throw new Error('sold out');
    if (run.dust < CONFIG.telescopeCost) throw new Error('not enough stardust');
    run.dust -= CONFIG.telescopeCost; run.levels[s.telescope] = (run.levels[s.telescope] || 1) + 1; s.telescopeBought = true;
  }
  function leaveShop(run) {
    run.shop = null;
    run.night++;
    if (run.night >= CONFIG.nightsPerSector) { run.night = 0; run.sector++; }
    run.phase = 'map';
  }

  const SC = {
    rand, shuffle, seedFrom, randomSeedText, fullDeck, evaluate, scoreHand,
    newRun, startNight, play, discard, preview, advance, openShop, buyComet, sellComet, sellValue, moveComet,
    reroll, buyTelescope, leaveShop, currentEclipse, targetFor, handSize, CON, COMET, ECL, D
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SC; else root.SC = SC;
})(typeof window !== 'undefined' ? window : globalThis);
