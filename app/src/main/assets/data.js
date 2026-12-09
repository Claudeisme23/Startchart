/* Starchart game data. Balance changes are edits here, not code. */
(function (root) {
  const SUITS = [
    { id: 'sun', glyph: '☀', name: 'Sun', color: '#ffc857' },
    { id: 'moon', glyph: '☾', name: 'Moon', color: '#cfd8ff' },
    { id: 'star', glyph: '★', name: 'Star', color: '#6ec6ff' },
    { id: 'nebula', glyph: '✺', name: 'Nebula', color: '#c792ff' }
  ];
  // rank: 2..14 (11=J, 12=Q, 13=K, 14=A). Light value of a card when it scores.
  const RANK_LABEL = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
  const lightOf = r => (r === 14 ? 11 : r >= 11 ? 10 : r);

  // Constellations (hand types), weakest first. light = base Light, glow = base Glow.
  // perLevel is what each Telescope upgrade adds.
  const CONSTELLATIONS = [
    { id: 'lone', name: 'Lone Star', desc: 'Your highest card', light: 5, glow: 1, perLevel: [10, 1] },
    { id: 'binary', name: 'Binary', desc: 'Two of a rank', light: 10, glow: 2, perLevel: [15, 1] },
    { id: 'twin', name: 'Twin Binaries', desc: 'Two pairs', light: 20, glow: 2, perLevel: [20, 1] },
    { id: 'trio', name: 'Trio', desc: 'Three of a rank', light: 30, glow: 3, perLevel: [20, 2] },
    { id: 'arc', name: 'Arc', desc: 'Five ranks in a row', light: 30, glow: 4, perLevel: [30, 3] },
    { id: 'cluster', name: 'Cluster', desc: 'Five of one suit', light: 35, glow: 4, perLevel: [15, 2] },
    { id: 'orbit', name: 'Orbit', desc: 'A Trio and a Binary', light: 40, glow: 4, perLevel: [25, 2] },
    { id: 'quartet', name: 'Quartet', desc: 'Four of a rank', light: 60, glow: 7, perLevel: [30, 3] },
    { id: 'supernova', name: 'Supernova', desc: 'An Arc in one suit', light: 100, glow: 8, perLevel: [40, 4] }
  ];

  // Comets: passive modifiers. Each has a hook the engine calls.
  // hooks: onCard(ctx, card) per scoring card; onHand(ctx) once after cards; onEnd(state) end of night (stardust).
  const COMETS = [
    { id: 'ember', name: 'Ember Tail', rarity: 1, cost: 4, text: '+4 Glow', onHand: c => { c.glow += 4; } },
    { id: 'halley', name: 'Long Tail', rarity: 1, cost: 4, text: '+30 Light', onHand: c => { c.light += 30; } },
    { id: 'solar', name: 'Solar Wind', rarity: 1, cost: 5, text: 'Sun cards give +3 Glow', onCard: (c, k) => { if (k.suit === 'sun') c.glow += 3; } },
    { id: 'tidal', name: 'Tidal Pull', rarity: 1, cost: 5, text: 'Moon cards give +3 Glow', onCard: (c, k) => { if (k.suit === 'moon') c.glow += 3; } },
    { id: 'blue', name: 'Blue Giant', rarity: 1, cost: 5, text: 'Star cards give +3 Glow', onCard: (c, k) => { if (k.suit === 'star') c.glow += 3; } },
    { id: 'violet', name: 'Violet Veil', rarity: 1, cost: 5, text: 'Nebula cards give +3 Glow', onCard: (c, k) => { if (k.suit === 'nebula') c.glow += 3; } },
    { id: 'twins', name: 'Gemini Shard', rarity: 1, cost: 5, text: '+8 Glow if the hand holds a Binary', onHand: c => { if (c.has.pair) c.glow += 8; } },
    { id: 'small', name: 'Dwarf Comet', rarity: 1, cost: 5, text: 'Cards ranked 5 or lower give +20 Light', onCard: (c, k) => { if (k.rank <= 5) c.light += 20; } },
    { id: 'royal', name: 'Crown Comet', rarity: 2, cost: 6, text: 'J, Q and K give +15 Light and +2 Glow', onCard: (c, k) => { if (k.rank >= 11 && k.rank <= 13) { c.light += 15; c.glow += 2; } } },
    { id: 'path', name: 'Pathfinder', rarity: 2, cost: 6, text: '+12 Glow if the hand is an Arc', onHand: c => { if (c.has.straight) c.glow += 12; } },
    { id: 'swarm', name: 'Swarm', rarity: 2, cost: 6, text: '+10 Glow if the hand is a Cluster', onHand: c => { if (c.has.flush) c.glow += 10; } },
    { id: 'frugal', name: 'Quiet Comet', rarity: 2, cost: 6, text: '+5 Glow for each Cloud left', onHand: (c, s) => { c.glow += 5 * (s.clouds || 0); } },
    { id: 'echo', name: 'Echo', rarity: 2, cost: 7, text: 'The first scoring card counts twice', retriggerFirst: true },
    { id: 'miser', name: 'Stardust Miser', rarity: 2, cost: 6, text: 'Earn 3 extra Stardust each night', onEnd: s => 3 },
    { id: 'core', name: 'Collapsar', rarity: 3, cost: 8, text: '×2 Glow if you play 3 cards or fewer', onFinal: c => { if (c.played <= 3) c.glow *= 2; } },
    { id: 'aurora', name: 'Aurora', rarity: 3, cost: 9, text: '×1.5 Glow for each different suit scored', onFinal: c => { c.glow *= Math.pow(1.5, c.suitsScored); } },
    { id: 'ace', name: 'Polaris', rarity: 3, cost: 8, text: 'Aces give ×1.5 Glow', onCardFinal: (c, k) => { if (k.rank === 14) c.glow *= 1.5; } }
  ];

  // Eclipse bosses: a twist on the final night of each sector.
  const ECLIPSES = [
    { id: 'shadow_sun', name: 'Umbra of the Sun', text: 'Sun cards give no Light', blockSuit: 'sun' },
    { id: 'shadow_moon', name: 'Umbra of the Moon', text: 'Moon cards give no Light', blockSuit: 'moon' },
    { id: 'narrow', name: 'Narrow Sky', text: 'Hold one less card', handSize: -1 },
    { id: 'storm', name: 'Storm Front', text: 'No Clouds this night', clouds: 0 },
    { id: 'faceless', name: 'Faceless Dark', text: 'J, Q and K give no Light', blockFaces: true },
    { id: 'dim', name: 'Dim Horizon', text: 'Lone Star and Binary score half', halve: ['lone', 'binary'] },
    { id: 'greed', name: 'Black Hole', text: 'Target is 50% higher', targetMul: 1.5 }
  ];

  const CONFIG = {
    sectors: 8,
    nightsPerSector: 3,          // Dusk, Midnight, Eclipse
    nightNames: ['Dusk', 'Midnight', 'Eclipse'],
    baseTarget: [300, 800, 2000, 5000, 11000, 20000, 35000, 60000],
    nightMul: [1, 1.5, 2],
    sightings: 4,                // plays per night
    clouds: 3,                   // discards per night
    handSize: 8,
    maxPlay: 5,
    cometSlots: 5,
    startDust: 4,
    nightReward: [3, 4, 5],
    perSightingLeft: 1,
    rerollBase: 3,
    telescopeCost: 4,
    shopComets: 2
  };

  const DATA = { SUITS, RANK_LABEL, lightOf, CONSTELLATIONS, COMETS, ECLIPSES, CONFIG };
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA; else root.SC_DATA = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
