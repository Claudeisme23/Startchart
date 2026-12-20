// Starchart engine tests. Run: node tests/run.js
const SC = require('../app/src/main/assets/core.js');
let pass = 0, fail = 0;
function t(name, fn) { try { fn(); pass++; } catch (e) { fail++; console.error('FAIL', name, '\n  ', e.message); } }
function eq(a, b, m) { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error((m || '') + ' expected ' + JSON.stringify(b) + ' got ' + JSON.stringify(a)); }
function ok(v, m) { if (!v) throw new Error((m || "") + " expected truthy"); }
let nid = 1000;
const C = (rank, suit = 'sun') => ({ id: nid++, rank, suit });
const S = { levels: {}, comets: [], eclipse: null, clouds: 3 };

t('lone star', () => eq(SC.evaluate([C(2), C(9, 'moon'), C(13, 'star')]).type, 'lone'));
t('lone scores only highest', () => { const r = SC.scoreHand([C(2), C(9, 'moon')], S); eq(r.total, (5 + 9) * 1); });
t('binary', () => eq(SC.evaluate([C(7), C(7, 'moon'), C(3)]).type, 'binary'));
t('twin', () => eq(SC.evaluate([C(7), C(7, 'moon'), C(3), C(3, 'star')]).type, 'twin'));
t('trio', () => eq(SC.evaluate([C(7), C(7, 'moon'), C(7, 'star')]).type, 'trio'));
t('arc', () => eq(SC.evaluate([C(3), C(4, 'moon'), C(5), C(6), C(7)]).type, 'arc'));
t('arc ace low', () => eq(SC.evaluate([C(14), C(2, 'moon'), C(3), C(4), C(5)]).type, 'arc'));
t('arc ace high', () => eq(SC.evaluate([C(10), C(11, 'moon'), C(12), C(13), C(14)]).type, 'arc'));
t('no wrap arc', () => eq(SC.evaluate([C(12), C(13, 'moon'), C(14), C(2), C(3)]).type, 'lone'));
t('cluster', () => eq(SC.evaluate([C(2), C(5), C(9), C(11), C(13)]).type, 'cluster'));
t('orbit', () => eq(SC.evaluate([C(2), C(2, 'moon'), C(2, 'star'), C(9), C(9, 'moon')]).type, 'orbit'));
t('quartet', () => eq(SC.evaluate([C(8), C(8, 'moon'), C(8, 'star'), C(8, 'nebula'), C(2)]).type, 'quartet'));
t('supernova', () => eq(SC.evaluate([C(5), C(6), C(7), C(8), C(9)]).type, 'supernova'));
t('four cards cannot be cluster', () => eq(SC.evaluate([C(2), C(5), C(9), C(11)]).type, 'lone'));
t('binary score', () => eq(SC.scoreHand([C(7), C(7, 'moon'), C(3)], S).total, (10 + 14) * 2));
t('face and ace light', () => eq(SC.scoreHand([C(14), C(14, 'moon')], S).total, (10 + 22) * 2));
t('telescope level', () => eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, levels: { binary: 2 } }).total, (25 + 14) * 3));
t('ember comet', () => eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, comets: ['ember'] }).total, 24 * 6));
t('solar per card', () => eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, comets: ['solar'] }).total, 24 * 5));
t('echo retriggers first', () => eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, comets: ['echo'] }).total, (10 + 21) * 2));
t('collapsar x2 on small plays', () => eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, comets: ['core'] }).total, 24 * 4));
t('collapsar off on 4 cards', () => eq(SC.scoreHand([C(7), C(7, 'moon'), C(2), C(3, 'star')], { ...S, comets: ['core'] }).total, 24 * 2));
t('additive before multiplicative', () => eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, comets: ['core', 'ember'] }).total, 24 * 12));
t('eclipse blocks suit', () => eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, eclipse: 'shadow_sun' }).total, 17 * 2));
t('eclipse halves', () => eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, eclipse: 'dim' }).total, 24));
t('quiet comet uses clouds', () => eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, comets: ['frugal'], clouds: 2 }).total, 24 * 12));

t('seeded runs are identical', () => {
  const a = SC.startNight(SC.newRun('ORION1')), b = SC.startNight(SC.newRun('ORION1'));
  eq(a.hand.map(c => c.id), b.hand.map(c => c.id)); eq(a.eclipses, b.eclipses);
});
t('different seeds differ', () => {
  const a = SC.startNight(SC.newRun('ORION1')), b = SC.startNight(SC.newRun('LYRA22'));
  if (JSON.stringify(a.hand) === JSON.stringify(b.hand)) throw new Error('same hand');
});
t('save/resume mid-run is exact', () => {
  const a = SC.startNight(SC.newRun('VEGA'));
  const b = JSON.parse(JSON.stringify(a));
  SC.discard(a, a.hand.slice(0, 3).map(c => c.id)); SC.discard(b, b.hand.slice(0, 3).map(c => c.id));
  eq(a.hand, b.hand); eq(a.rng, b.rng);
});
t('hand refills to 8', () => { const r = SC.startNight(SC.newRun('X')); SC.play(r, r.hand.slice(0, 5).map(c => c.id)); eq(r.hand.length, 8); });
t('cannot discard without clouds', () => {
  const r = SC.startNight(SC.newRun('X')); r.clouds = 0;
  let threw = false; try { SC.discard(r, [r.hand[0].id]); } catch (e) { threw = true; } if (!threw) throw new Error('allowed');
});
t('lose when out of sightings', () => {
  const r = SC.startNight(SC.newRun('X')); r.target = 1e12;
  for (let i = 0; i < 4; i++) SC.play(r, [r.hand[0].id]);
  eq(r.phase, 'lost');
});
t('win night, earn dust, shop, advance', () => {
  const r = SC.startNight(SC.newRun('X')); r.target = 1; const d = r.dust;
  SC.play(r, [r.hand[0].id]); eq(r.phase, 'cleared');
  eq(r.dust, d + 3 + 3); SC.advance(r); eq(r.phase, 'shop');
  SC.leaveShop(r); eq([r.sector, r.night, r.phase], [0, 1, 'map']);
});
t('shop buy/sell/reroll/telescope', () => {
  const r = SC.newRun('SHOP'); r.dust = 100; SC.openShop(r);
  const id = r.shop.comets[0]; SC.buyComet(r, id); eq(r.comets, [id]);
  SC.sellComet(r, id); eq(r.comets, []);
  const rr = r.shop.reroll; SC.reroll(r); eq(r.shop.reroll, rr + 1);
  const tel = r.shop.telescope; SC.buyTelescope(r); eq(r.levels[tel], 2);
});
t('comet slots cap', () => {
  const r = SC.newRun('CAP'); r.dust = 999; r.comets = ['ember', 'halley', 'solar', 'tidal', 'blue']; SC.openShop(r);
  let threw = false; try { SC.buyComet(r, r.shop.comets[0]); } catch (e) { threw = true; } if (!threw) throw new Error('allowed 6th');
});
t('final eclipse win ends run', () => {
  const r = SC.newRun('END'); r.sector = 7; r.night = 2; SC.startNight(r); r.target = 1;
  SC.play(r, [r.hand[0].id]); eq(r.phase, 'won');
});
t('narrow sky holds 7', () => {
  const r = SC.newRun('N'); r.eclipses[0] = 'narrow'; r.night = 2; SC.startNight(r); eq(r.hand.length, 7);
});
t('targets increase', () => {
  const r = SC.newRun('T'); let prev = 0;
  for (let s = 0; s < 8; s++) for (let n = 0; n < 2; n++) { const x = SC.targetFor(r, s, n); if (x <= prev) throw new Error('not increasing at ' + s + n); prev = x; }
});

// ---- v0.3: upgrades, charts, packs, new comets ----
const K = (rank, suit, extra) => Object.assign(C(rank, suit), extra);
t('bright adds 30 light', () => eq(SC.scoreHand([K(7, 'sun', { enh: 'bright' }), C(7, 'moon')], S).total, (24 + 30) * 2));
t('flare adds 4 glow', () => eq(SC.scoreHand([K(7, 'sun', { enh: 'flare' }), C(7, 'moon')], S).total, 24 * 6));
t('pulsar x1.5', () => eq(SC.scoreHand([K(7, 'sun', { enh: 'pulsar' }), C(7, 'moon')], S).total, 24 * 3));
t('iron held x1.5', () => eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, held: [K(2, 'star', { enh: 'iron' })] }).total, 24 * 3));
t('prism makes cluster', () => eq(SC.evaluate([C(2), C(5), C(9), C(11), K(13, 'moon', { enh: 'prism' })]).type, 'cluster'));
t('shimmer edition', () => eq(SC.scoreHand([K(7, 'sun', { ed: 'shimmer' }), C(7, 'moon')], S).total, 74 * 2));
t('twin seal scores twice', () => eq(SC.scoreHand([K(7, 'sun', { seal: 'twin' }), C(7, 'moon')], S).total, 31 * 2));
t('coin seal dust', () => eq(SC.scoreHand([K(7, 'sun', { seal: 'coin' }), C(7, 'moon')], S).dust, 3));
t('four corners arc', () => eq(SC.evaluate([C(3), C(4, 'moon'), C(5), C(6, 'star')], { four: true }).type, 'arc'));
t('four corners cluster', () => eq(SC.evaluate([C(3), C(8), C(10), C(12), C(2, 'moon')], { four: true }).type, 'cluster'));
t('no four corners, no 4-arc', () => eq(SC.evaluate([C(3), C(4, 'moon'), C(5), C(6, 'star')]).type, 'lone'));
t('starsmear cluster', () => eq(SC.evaluate([C(2), C(5, 'star'), C(9), C(11, 'star'), C(13)], { smear: true }).type, 'cluster'));
t('twin suns x2', () => eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, comets: ['sunpair'] }).total, 24 * 4));
t('kingdom held', () => eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, comets: ['kingdom'], held: [C(13, 'star'), C(13, 'moon')] }).total, Math.floor(24 * 2 * 2.25)));
t('last light only on last sighting', () => { eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, comets: ['lastlight'], sightings: 1 }).total, 24 * 6); eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, comets: ['lastlight'], sightings: 3 }).total, 48); });
t('void comet edition frees slot', () => { const r = SC.newRun('V'); r.dust = 99; r.comets = ['ember', 'halley', 'solar', 'tidal', 'blue']; SC.openShop(r); r.shop.eds[r.shop.comets[0]] = 'void'; SC.buyComet(r, r.shop.comets[0]); eq(r.comets.length, 6); });
t('eclipsed card gives nothing', () => eq(SC.scoreHand([K(7, 'sun', { enh: 'bright' }), C(7, 'moon')], { ...S, eclipse: 'shadow_sun' }).total, 17 * 2));
t('deck persists upgrades across nights', () => {
  const r = SC.startNight(SC.newRun('PERSIST')); r.charts = ['forge']; const id = r.hand[0].id;
  SC.useChart(r, 0, [id]); eq(r.cards.find(c => c.id === id).enh, 'bright'); eq(r.charts.length, 0);
  r.phase = 'map'; SC.startNight(r); const all = r.hand.concat(r.deck); eq(all.find(c => c.id === id).enh, 'bright');
});
t('cull removes from deck', () => { const r = SC.startNight(SC.newRun('CULL')); r.charts = ['cull']; const id = r.hand[0].id; SC.useChart(r, 0, [id]); eq(r.cards.length, 51); eq(r.hand.length, 8); });
t('chart select rules', () => { const r = SC.startNight(SC.newRun('RULE')); r.charts = ['pulse']; let threw = false; try { SC.useChart(r, 0, [r.hand[0].id, r.hand[1].id]); } catch (e) { threw = true; } if (!threw) throw new Error('allowed 2'); });
t('mirror copies', () => { const r = SC.startNight(SC.newRun('MIR')); r.charts = ['mirror']; const [a, b] = r.hand; SC.useChart(r, 0, [a.id, b.id]); const na = r.cards.find(c => c.id === a.id); eq([na.rank, na.suit], [b.rank, b.suit]); });
t('purse doubles capped', () => { const r = SC.newRun('P'); r.phase = 'shop'; r.dust = 30; r.charts = ['purse']; SC.useChart(r, 0, []); eq(r.dust, 50); });
t('star pack adds a card', () => { const r = SC.newRun('PK'); r.dust = 50; SC.openShop(r); r.shop.packs[0].kind = 'star'; SC.buyPack(r, 0); eq(r.pack.options.length, 3); SC.pickFromPack(r, 1); eq(r.cards.length, 53); eq(r.pack, null); });
t('chart pack respects slots', () => { const r = SC.newRun('PK2'); r.dust = 50; r.charts = ['purse', 'seer']; SC.openShop(r); r.shop.packs[0].kind = 'chart'; SC.buyPack(r, 0); let threw = false; try { SC.pickFromPack(r, 0); } catch (e) { threw = true; } if (!threw) throw new Error('allowed 3rd chart'); SC.pickFromPack(r, null); eq(r.pack, null); });
t('scope pack levels and gravity grows', () => { const r = SC.newRun('PK3'); r.dust = 50; r.comets = ['gravity']; SC.openShop(r); r.shop.packs[0].kind = 'scope'; SC.buyPack(r, 0); const o = r.pack.options[0]; SC.pickFromPack(r, 0); eq(r.levels[o], 2); eq(r.cstate.gravity, 0.25); });
t('interest', () => { const r = SC.startNight(SC.newRun('INT')); r.dust = 17; r.target = 1; SC.play(r, [r.hand[0].id]); eq(r.reward.interest, 3); });
t('snowball grows on clouds', () => { const r = SC.startNight(SC.newRun('SNOW')); r.comets = ['snow']; SC.discard(r, [r.hand[0].id]); eq(r.cstate.snow, 6); });
t('every comet scores without crashing', () => {
  const hand = [C(14), C(14, 'moon'), C(13, 'star'), C(12, 'nebula', { seal: 'twin' }), C(5)];
  for (const cm of SC.D.COMETS) { const r = SC.scoreHand(hand, { ...S, comets: [cm.id], held: [C(13), C(3, 'moon')], deckLeft: 30, dust: 12, cstate: { snow: 6, accrete: 2, holo: 4, gravity: 0.5 } }); if (!(r.total > 0)) throw new Error(cm.id); }
});
t('all comets have unique ids', () => eq(new Set(SC.D.COMETS.map(c => c.id)).size, SC.D.COMETS.length));
t('save resume with pack open', () => { const r = SC.newRun('SR'); r.dust = 50; SC.openShop(r); SC.buyPack(r, 0); const b = SC.migrate(JSON.parse(JSON.stringify(r))); eq(b.pack, r.pack); });
t('old v1 save migrates', () => { const r = SC.newRun('OLD'); delete r.cards; delete r.charts; delete r.cometEd; delete r.cstate; const m = SC.migrate(r); eq(m.cards.length, 52); SC.startNight(m); eq(m.hand.length, 8); });

// ---- v0.4: eclipses and decks ----
const E = (id, extra = {}) => ({ ...S, eclipse: id, ...extra });
t('33 eclipses', () => eq(SC.D.ECLIPSES.length, 33));
t('no repeat eclipses in a run', () => { for (let i = 0; i < 30; i++) { const r = SC.newRun('E' + i); eq(new Set(r.eclipses).size, 8); r.eclipses.forEach((id, s) => { if ((SC.ECL[id].min || 0) > s) throw new Error(id + ' too early'); }); } });
t('comet silence', () => eq(SC.scoreHand([C(7), C(7, 'moon')], E('silence', { comets: ['ember'] })).total, 48));
t('low ebb', () => eq(SC.scoreHand([C(3), C(3, 'moon')], E('ebb')).total, 20));
t('entropy ignores levels', () => eq(SC.scoreHand([C(7), C(7, 'moon')], E('entropy', { levels: { binary: 3 } })).total, 48));
t('pale halves base glow', () => eq(SC.scoreHand([C(7), C(7, 'moon')], E('pale')).total, 24));
t('blind start', () => { eq(SC.scoreHand([C(7), C(7, 'moon')], E('blind', { sightings: 4, maxSightings: 4 })).total, 0); eq(SC.scoreHand([C(7), C(7, 'moon')], E('blind', { sightings: 3, maxSightings: 4 })).total, 48); });
t('fixed stars', () => eq(SC.scoreHand([C(7), C(7, 'moon')], E('repeat', { played: ['binary'] })).total, 0));
t('dull sky strips upgrades', () => eq(SC.scoreHand([K(7, 'sun', { enh: 'bright' }), C(7, 'moon')], E('dull')).total, 48));
const boss = (id, deck) => { const r = SC.newRun('B', deck); r.eclipses[0] = id; r.night = 2; return SC.startNight(r); };
t('thin air', () => eq(boss('thin').sightings, 3));
t('tight lens', () => { const r = boss('lens'); let th = false; try { SC.play(r, r.hand.slice(0, 5).map(c => c.id)); } catch (e) { th = true; } if (!th) throw new Error('allowed 5'); });
t('full sky', () => { const r = boss('fullsky'); let th = false; try { SC.play(r, [r.hand[0].id]); } catch (e) { th = true; } if (!th) throw new Error('allowed 1'); });
t('starved sky', () => { const r = boss('starve'); r.dust = 5; r.target = 1e9; SC.play(r, [r.hand[0].id]); eq(r.dust, 4); });
t('lantern deck', () => eq(SC.startNight(SC.newRun('D', 'lantern')).sightings, 5));
t('twilight deck', () => eq(SC.startNight(SC.newRun('D', 'twilight')).clouds, 4));
t('golden deck', () => eq(SC.newRun('D', 'golden').dust, 12));
t('dual deck', () => eq(new Set(SC.newRun('D', 'dual').cards.map(c => c.suit)).size, 2));
t('gilt deck', () => eq(SC.newRun('D', 'gilt').cards.filter(c => c.enh).length, 8));
t('chartist deck', () => { const r = SC.newRun('D', 'chartist'); eq(r.charts, ['forge', 'rise']); eq(SC.chartSlots(r), 3); });
t('wide deck', () => { const r = SC.startNight(SC.newRun('D', 'wide')); eq(SC.cometSlots(r), 6); eq(r.clouds, 3); eq(SC.handSize(r), 9); });


// ---- v0.14: heroes, instruments, stakes, endless, skip tags ----
t('hero astra +1 cloud', () => { const r = SC.startNight(SC.newRun('H1', 'classic', { hero: 'astra' })); eq(r.clouds, 4); });
t('hero orion levels', () => { const r = SC.newRun('H2', 'classic', { hero: 'orion' }); eq(r.levels.binary, 3); });
t('hero nova starts with a comet', () => { const r = SC.newRun('H3', 'classic', { hero: 'nova' }); eq(r.comets.length, 1); eq(SC.cometSlots(r), 6); });
t('hero vega dust and reroll', () => { const r = SC.newRun('H4', 'classic', { hero: 'vega' }); eq(r.dust, 9); r.phase = 'cleared'; SC.advance(r); eq(r.shop.reroll, 1); });
t('stake raises targets', () => { const a = SC.newRun('S', 'classic', { stake: 0 }), b = SC.newRun('S', 'classic', { stake: 1 }); eq(SC.targetFor(b), Math.round(SC.targetFor(a) * 1.25)); });
t('stake 4 removes a cloud', () => { const r = SC.startNight(SC.newRun('S4', 'classic', { stake: 4 })); eq(r.clouds, 2); });
t('stake 3 comets cost more', () => { const r = SC.newRun('S3', 'classic', { stake: 3 }); r.phase = 'cleared'; SC.advance(r); const id = r.shop.comets[0]; ok(SC.cometCost(r, id) >= SC.COMET[id].cost + 1); });
t('instrument for sale and buyable', () => { const r = SC.newRun('I'); r.phase = 'cleared'; SC.advance(r); ok(r.shop.instrument); r.dust = 50; const id = r.shop.instrument; SC.buyInstrument(r); ok(r.instruments.includes(id)); eq(r.shop.instrument, null); });
t('instrument lens adds hand size', () => { const r = SC.newRun('I2'); r.instruments = ['lens']; eq(SC.handSize(r), 9); });
t('skip dusk gives a tag', () => { const r = SC.newRun('K'); const tag = SC.tagFor(r); ok(tag); const d = r.dust; SC.skipNight(r); eq(r.night, 1); ok(r.lastSkip.tag === tag); });
t('cannot skip eclipse', () => { const r = SC.newRun('K2'); r.night = 2; let e = null; try { SC.skipNight(r); } catch (x) { e = x; } ok(e); });
t('endless continues past sector 8', () => { const r = SC.newRun('E'); r.sector = 7; r.night = 2; r.phase = 'won'; SC.goEndless(r); eq(r.phase, 'cleared'); SC.advance(r); SC.leaveShop(r); eq(r.sector, 8); ok(SC.targetFor(r) > SC.targetFor(r, 7, 0)); ok(r.eclipses.length > 8); });

// ---- v0.5: hints, unlocks, daily ----
t('hint finds a pair over a lone', () => { const r = SC.startNight(SC.newRun('H')); r.hand = [C(7), C(7, 'moon'), C(2, 'star'), C(4, 'nebula'), C(9, 'star'), C(11, 'moon'), C(13, 'sun'), C(3, 'moon')]; const b = SC.bestPlay(r); eq(b.type, 'binary'); eq(b.ids.length, 2); });
t('hint obeys full sky', () => { const r = SC.newRun('H2'); r.eclipses[0] = 'fullsky'; r.night = 2; SC.startNight(r); eq(SC.bestPlay(r).ids.length, 5); });
t('deck unlocks', () => { eq(SC.deckUnlocked('classic', {}), true); eq(SC.deckUnlocked('dual', { bestSector: 2 }), false); eq(SC.deckUnlocked('dual', { bestSector: 3 }), true); eq(SC.deckUnlocked('wide', { bestSector: 8 }), false); });
t('daily seed stable', () => eq(SC.dailySeed(new Date(2026, 11, 11)), 'DAY20261211'));


// ---- v0.17: content expansion ----
const K2 = (rank, suit, extra) => Object.assign({ id: nid++, rank, suit }, extra || {});
t('content counts', () => { const D = SC.D; eq([D.COMETS.length, D.CHARTS.length, D.ECLIPSES.length, D.DECKS.length, D.STAKES.length, D.INSTRUMENTS.length, D.TAGS.length], [143, 50, 33, 15, 8, 31, 23]); eq(Object.keys(D.ENHANCEMENTS).length + Object.keys(D.EDITIONS).length + Object.keys(D.SEALS).length, 17); });
t('unique chart ids', () => eq(new Set(SC.D.CHARTS.map(c => c.id)).size, 50));
t('meteorite always scores, no rank', () => { const r = SC.scoreHand([C(7), C(7, 'moon'), K2(3, 'star', { enh: 'meteor' })], S); eq(r.type, 'binary'); eq(r.scoring.length, 3); eq(r.total, (10 + 14 + 50) * 2); });
t('crystal x2', () => eq(SC.scoreHand([K2(7, 'sun', { enh: 'crystal' }), C(7, 'moon')], S).total, 24 * 4));
t('ember grows with sightings', () => eq(SC.scoreHand([K2(7, 'sun', { enh: 'ember' }), C(7, 'moon')], { ...S, sightings: 2, maxSightings: 4 }).total, 24 * 6));
t('meteor shower: all cards score', () => eq(SC.scoreHand([C(7), C(7, 'moon'), C(3, 'star')], { ...S, comets: ['shower'] }).total, (10 + 17) * 2));
t('masquerade makes faces', () => eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, comets: ['masq', 'jack'] }).total, 24 * 2));
t('masq + crown', () => eq(SC.scoreHand([C(7), C(7, 'moon')], { ...S, comets: ['masq', 'royal'] }).total, (24 + 30) * 6));
t('mirage eclipse', () => eq(SC.scoreHand([C(7), C(7, 'moon')], E('mirage')).total, 20));
t('cold tail disables leftmost', () => eq(SC.scoreHand([C(7), C(7, 'moon')], E('cold', { comets: ['ember', 'halley'] })).total, (24 + 30) * 2));
t('flint halves both', () => eq(SC.scoreHand([C(7), C(7, 'moon')], E('flint')).total, (5 + 14) * 1));
t('every new comet scores without error', () => { for (const cm of SC.D.COMETS) { const r = SC.scoreHand([C(14), C(14, 'moon'), C(5)], { ...S, comets: [cm.id], held: [C(13)], cstate: {} }); ok(r.total > 0, cm.id); } });
t('juggler comet adds hand size', () => { const r = SC.newRun('J'); r.comets = ['juggler']; eq(SC.handSize(r), 9); });
t('starmap levels up', () => { const r = SC.newRun('M'); r.charts = ['map_trio']; SC.useChart(r, 0, []); eq(r.levels.trio, 2); eq(r.lastChart, 'map_trio'); });
t('wanderer copies last chart', () => { const r = SC.newRun('W'); r.charts = ['map_trio', 'wanderer']; SC.useChart(r, 0, []); SC.useChart(r, 0, []); eq(r.charts, ['map_trio']); });
t('singularity levels all', () => { const r = SC.newRun('SG'); r.charts = ['singularity']; SC.useChart(r, 0, []); eq(r.levels.supernova, 2); });
t('wraith zeroes dust', () => { const r = SC.newRun('WR'); r.dust = 30; r.charts = ['wraith']; SC.useChart(r, 0, []); eq(r.dust, 0); eq(SC.COMET[r.comets[0]].rarity, 3); });
t('grim adds aces', () => { const r = SC.startNight(SC.newRun('G')); r.charts = ['grim']; SC.useChart(r, 0, [r.hand[0].id]); eq(r.cards.length, 53); eq(r.cards.filter(c => c.rank === 14).length >= 5, true); });
t('ouija shrinks hand', () => { const r = SC.startNight(SC.newRun('O')); r.charts = ['ouija']; SC.useChart(r, 0, []); eq(new Set(r.hand.map(c => c.rank)).size, 1); eq(SC.handSize(r), 7); });
t('seal chart', () => { const r = SC.startNight(SC.newRun('SL')); r.charts = ['twinseal']; const id = r.hand[0].id; SC.useChart(r, 0, [id]); eq(r.cards.find(c => c.id === id).seal, 'twin'); });
t('nova seal pays on cloud', () => { const r = SC.startNight(SC.newRun('NS')); r.hand[0].seal = 'nova'; const d = r.dust; SC.discard(r, [r.hand[0].id]); eq(r.dust, d + 2); });
t('wonder pack', () => { const r = SC.newRun('WP'); r.dust = 50; SC.openShop(r); r.shop.packs[0].kind = 'wonder'; SC.buyPack(r, 0); eq(r.pack.options.length, 2); ok(SC.CHART[r.pack.options[0]].kind === 'wonder'); SC.pickFromPack(r, 0); eq(r.charts.length, 1); });
t('bare deck has 40', () => eq(SC.newRun('B', 'bare').cards.length, 40));
t('zodiac deck levels', () => eq(SC.newRun('Z', 'zodiac').levels.arc, 2));
t('spirit deck wonder', () => ok(SC.CHART[SC.newRun('SP', 'spirit').charts[0]].kind === 'wonder'));
t('stake 7 hand size', () => eq(SC.handSize(SC.newRun('S7', 'classic', { stake: 7 })), 7));
t('stake 6 pack cost', () => eq(SC.packCost(SC.newRun('S6', 'classic', { stake: 6 }), 'star'), 5));
t('tier-2 instrument needs tier 1', () => { for (let i = 0; i < 40; i++) { const r = SC.newRun('T' + i); r.phase = 'cleared'; SC.advance(r); ok(!SC.INST[r.shop.instrument].req); } });
t('eclipse ward', () => { const a = SC.newRun('EW'); a.night = 2; const b = SC.newRun('EW'); b.night = 2; b.instruments = ['ward']; eq(SC.targetFor(b), Math.round(SC.targetFor(a) * 0.85)); });
t('great dome 2 levels', () => { const r = SC.newRun('GD'); r.instruments = ['dome', 'dome2']; r.dust = 20; SC.openShop(r); SC.buyTelescope(r); eq(r.levels[r.shop.telescope], 3); eq(r.dust, 18); });
t('juggle tag', () => { const r = SC.newRun('JT'); r.tags['0:0'] = 'juggle'; SC.skipNight(r); SC.startNight(r); eq(r.hand.length, 11); });
t('double tag', () => { const r = SC.newRun('DT'); r.tags['0:0'] = 'double'; r.tags['0:1'] = 'dust'; const d = r.dust; SC.skipNight(r); SC.skipNight(r); eq(r.dust, d + 24); });
t('beacon grows per night', () => { const r = SC.startNight(SC.newRun('BC')); r.comets = ['beacon']; r.target = 1; SC.play(r, [r.hand[0].id]); eq(r.cstate.beacon, 2); });
t('lucky star free reroll', () => { const r = SC.newRun('LS'); r.comets = ['freeroll']; SC.openShop(r); eq(r.shop.reroll, 0); r.dust = 10; SC.reroll(r); eq(r.dust, 10); eq(r.shop.reroll, 3); });

// ---- v0.18: challenges, achievements, balance across modes ----
t('20 challenges, 32 achievements', () => { eq(SC.D.CHALLENGES.length, 20); eq(SC.D.ACHIEVEMENTS.length, 32); });
t('challenge setups', () => {
  eq(SC.newRun('C', 'classic', { chal: 'faces' }).cards.length, 16);
  eq(new Set(SC.newRun('C', 'classic', { chal: 'mono' }).cards.map(c => c.suit)).size, 1);
  eq(SC.newRun('C', 'classic', { chal: 'lean' }).cards.length, 14);
  eq(SC.newRun('C', 'classic', { chal: 'packed' }).cards.length, 78);
  eq(SC.newRun('C', 'classic', { chal: 'crystal' }).cards.every(c => c.enh === 'crystal'), true);
  eq(SC.newRun('C', 'classic', { chal: 'poor' }).dust, 0);
  eq(SC.handSize(SC.newRun('C', 'classic', { chal: 'tiny' })), 5);
  eq(SC.cometSlots(SC.newRun('C', 'classic', { chal: 'jokerless' })), 2);
});
t('empty nest has no comets for sale', () => { const r = SC.newRun('C', 'classic', { chal: 'omelette' }); SC.openShop(r); eq(r.shop.comets.length, 0); });
t('lone sky zeroes other hands', () => { const r = SC.startNight(SC.newRun('C', 'classic', { chal: 'city' })); r.hand = [C(7), C(7, 'moon'), C(2), C(3), C(4), C(9), C(10), C(12)]; eq(SC.preview(r, [r.hand[0].id, r.hand[1].id]).total, 0); ok(SC.preview(r, [r.hand[0].id]).total > 0); });
t('eclipse season: every night has an eclipse, no skips', () => { const r = SC.newRun('C', 'classic', { chal: 'eclipse' }); ok(SC.currentEclipse(r)); eq(SC.tagFor(r), null); });
t('hoarder blocks reroll', () => { const r = SC.newRun('C', 'classic', { chal: 'hoarder' }); r.dust = 50; SC.openShop(r); let e = null; try { SC.reroll(r); } catch (x) { e = x; } ok(e); });
t('achievements detect', () => { const m = { runs: 1, wins: 1, bestSector: 8, best: 2e5, seen: { comets: {}, charts: {}, eclipses: {} }, ach: {} }; const a = SC.newAchievements(m); ok(a.includes('first') && a.includes('win') && a.includes('h1e5') && !a.includes('h1e6')); m.ach.first = 1; ok(!SC.newAchievements(m).includes('first')); });
t('every challenge plays to the end without errors', () => { for (const c of SC.D.CHALLENGES) for (let i = 0; i < 3; i++) botDeck('CH' + c.id + i, 'classic', { chal: c.id, hero: 'astra' }); });
t('every stake plays to the end without errors', () => { for (const st of SC.D.STAKES) for (let i = 0; i < 4; i++) botDeck('ST' + st.id + i, 'classic', { stake: st.id }); });

// Balance smoke test: a simple greedy bot should clear sector 1 often but not win easily.
function bot(seed) { return botDeck(seed, 'classic'); }
function botDeck(seed, deck, opts) {
  const r = SC.newRun(seed, deck, opts || {});
  while (true) {
    if (r.phase === 'map') SC.startNight(r);
    if (r.phase === 'play') {
      // try every 1..5-card subset of the hand, keep the best by score
      let best = null; const h = r.hand; const n = h.length;
      for (let m = 1; m < (1 << n); m++) {
        const ids = []; for (let i = 0; i < n; i++) if (m & (1 << i)) ids.push(h[i].id);
        if (ids.length > SC.maxPlay(r) || ids.length < SC.minPlay(r)) continue; const p = SC.preview(r, ids); if (!best || p.total > best.p.total) best = { ids, p };
      }
      if (best.p.total * r.sightings < r.target - r.score && r.clouds > 0) {
        const keep = new Set(best.p.scoring.map(c => c.id));
        const toss = h.filter(c => !keep.has(c.id)).sort((a, b) => a.rank - b.rank).slice(0, 5).map(c => c.id);
        if (toss.length) { SC.discard(r, toss); continue; }
      }
      SC.play(r, best.ids); continue;
    }
    if (r.phase === 'cleared') { SC.advance(r); continue; }
    if (r.phase === 'shop') {
      if (!r.shop.telescopeBought && r.dust >= 4) SC.buyTelescope(r);
      for (const id of r.shop.comets.slice()) { try { SC.buyComet(r, id); } catch (e) {} }
      for (let i = 0; i < r.charts.length; i++) { try { SC.useChart(r, i, []); i--; } catch (e) {} }
      SC.leaveShop(r); continue;
    }
    return r;
  }
}
const results = []; for (let i = 0; i < 40; i++) results.push(bot('BOT' + i));
for (const dk of SC.D.DECKS) { const rs = []; for (let i = 0; i < 20; i++) rs.push(botDeck('BD' + i, dk.id)); console.log(`deck ${dk.id}: avg sector ${(rs.reduce((a, r) => a + r.sector, 0) / 20 + 1).toFixed(2)}`); }
const s1 = results.filter(r => r.sector >= 1 || r.phase === 'won').length;
const wins = results.filter(r => r.phase === 'won').length;
const avgSector = results.reduce((a, r) => a + r.sector, 0) / results.length;
console.log(`balance: bot cleared sector 1 in ${s1}/40, won ${wins}/40, avg sector reached ${(avgSector + 1).toFixed(2)}`);
t('balance: sector 1 is beatable', () => { if (s1 < 20) throw new Error('too hard: ' + s1); });
const deckAvg = {}; for (const dk of SC.D.DECKS) { let a = 0; for (let i = 0; i < 20; i++) a += botDeck('BD' + i, dk.id).sector; deckAvg[dk.id] = a / 20 + 1; }
t('balance: every deck within a fair band', () => { for (const [k, v] of Object.entries(deckAvg)) if (v < 1.5 || v > 4.5) throw new Error(k + ' avg sector ' + v); });
const stakeAvg = SC.D.STAKES.map(st => { let a = 0; for (let i = 0; i < 12; i++) a += botDeck('SK' + i, 'classic', { stake: st.id }).sector; return a / 12; });
console.log('stakes avg sector', stakeAvg.map(x => (x + 1).toFixed(2)).join(' '));
t('balance: higher skies are not easier', () => { if (stakeAvg[7] > stakeAvg[0] + 0.01) throw new Error('void sky easier than clear: ' + stakeAvg); });
t('balance: not trivially winnable', () => { if (wins > 20) throw new Error('too easy: ' + wins); });


// Language packs: every pack parses, covers every game id, keeps the same HTML tags as English, and has no script.
{
  const fs = require('fs'), path = require('path'), vm = require('vm');
  const dir = path.join(__dirname, '../app/src/main/assets/lang');
  const D = SC.DATA || require('../app/src/main/assets/data.js');
  const boot = fs.readFileSync(path.join(__dirname, '../app/src/main/assets/lang-boot.js'), 'utf8');
  const codes = [...boot.matchAll(/\['([a-z]{2})', '/g)].map(m => m[1]).filter(c => c !== 'en');
  t('lang list has 12 languages', () => eq(codes.length, 11));
  for (const c of codes) t('lang pack ' + c, () => {
    const box = { self: {} }; vm.runInNewContext(fs.readFileSync(path.join(dir, c + '.js'), 'utf8'), box);
    const P = box.self.SC_LANG_PACKS[c]; ok(P && P.meta.code === c, 'meta');
    const src = fs.readFileSync(path.join(dir, c + '.js'), 'utf8'); ok(!/<script|javascript:|\son[a-z]+=/i.test(src), 'no script in pack');
    for (const g of ['COMETS', 'ECLIPSES', 'DECKS', 'HEROES', 'INSTRUMENTS', 'TAGS', 'CHALLENGES', 'ACHIEVEMENTS', 'CONSTELLATIONS'])
      (D[g] || []).forEach(o => ok(P.DATA[g][o.id], c + ' ' + g + '.' + o.id));
    D.CHARTS.filter(o => o.kind !== 'map').forEach(o => ok(P.DATA.CHARTS[o.id], c + ' CHARTS.' + o.id));
    eq(P.DATA.STAKES.length, D.STAKES.length, 'stakes');
    for (const re of P.PAT.concat(P.WORDS, P.HTML_PAT)) new RegExp(re[0]);
  });
}
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
