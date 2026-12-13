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
  const isFace = k => k.rank >= 11 && k.rank <= 13;

  // Constellations (hand types), weakest first. perLevel is what each Telescope level adds.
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

  // Star upgrades. Enhancement: one per card. Edition: cards and comets. Seal: one per card.
  const ENHANCEMENTS = {
    bright: { name: 'Bright', text: '+30 Light when scored', L: 30, icon: '✦' },
    flare: { name: 'Flare', text: '+4 Glow when scored', G: 4, icon: '♨' },
    pulsar: { name: 'Pulsar', text: '×1.5 Glow when scored', X: 1.5, icon: '◈' },
    gilded: { name: 'Gilded', text: '+3 Stardust if held in hand when the night ends', icon: '¤' },
    iron: { name: 'Ironcore', text: '×1.5 Glow while held in hand', heldX: 1.5, icon: '▣' },
    prism: { name: 'Prism', text: 'Counts as every suit', icon: '◇' }
  };
  const EDITIONS = {
    shimmer: { name: 'Shimmer', text: '+50 Light', L: 50 },
    radiant: { name: 'Radiant', text: '+10 Glow', G: 10 },
    prismatic: { name: 'Prismatic', text: '×1.5 Glow', X: 1.5 },
    void: { name: 'Void', text: 'Takes no Comet slot', cometOnly: true }
  };
  const SEALS = {
    twin: { name: 'Twin Seal', text: 'Scores twice', color: '#ff5f55' },
    coin: { name: 'Coin Seal', text: '+3 Stardust when scored', color: '#ffc53d' },
    chart: { name: 'Chart Seal', text: 'Held when the night ends: levels up your last constellation', color: '#3aa0ff' }
  };

  /* Comets: passive modifiers, fired left to right.
     card(k, s, ctx, i)  per scoring card trigger -> {L, G, X}
     hand(ctx, s)        once after cards          -> {L, G, X}  (all +L/+G first, then all ×)
     held(k, s)          per card held in hand     -> {X}
     retrig(k, s, ctx, i) extra triggers for a scoring card
     end(run)            Stardust at end of night
     s = state: dust, clouds, sightings, held, deckLeft, cstate, emptySlots, isSuit(k, suit) */
  const COMETS = [
    // ---- v0.1 set ----
    { id: 'ember', name: 'Ember Tail', rarity: 1, cost: 4, text: '+4 Glow', hand: () => ({ G: 4 }) },
    { id: 'halley', name: 'Long Tail', rarity: 1, cost: 4, text: '+30 Light', hand: () => ({ L: 30 }) },
    { id: 'solar', name: 'Solar Wind', rarity: 1, cost: 5, text: 'Sun cards give +3 Glow', card: (k, s) => s.isSuit(k, 'sun') && { G: 3 } },
    { id: 'tidal', name: 'Tidal Pull', rarity: 1, cost: 5, text: 'Moon cards give +3 Glow', card: (k, s) => s.isSuit(k, 'moon') && { G: 3 } },
    { id: 'blue', name: 'Blue Giant', rarity: 1, cost: 5, text: 'Star cards give +3 Glow', card: (k, s) => s.isSuit(k, 'star') && { G: 3 } },
    { id: 'violet', name: 'Violet Veil', rarity: 1, cost: 5, text: 'Nebula cards give +3 Glow', card: (k, s) => s.isSuit(k, 'nebula') && { G: 3 } },
    { id: 'twins', name: 'Gemini Shard', rarity: 1, cost: 5, text: '+8 Glow if the hand holds a Binary', hand: c => c.has.pair && { G: 8 } },
    { id: 'small', name: 'Dwarf Comet', rarity: 1, cost: 5, text: 'Cards ranked 5 or lower give +20 Light', card: k => k.rank <= 5 && { L: 20 } },
    { id: 'royal', name: 'Crown Comet', rarity: 2, cost: 6, text: 'J, Q and K give +15 Light and +2 Glow', card: (k, s) => s.face(k) && { L: 15, G: 2 } },
    { id: 'path', name: 'Pathfinder', rarity: 2, cost: 6, text: '+12 Glow if the hand is an Arc', hand: c => c.has.straight && { G: 12 } },
    { id: 'swarm', name: 'Swarm', rarity: 2, cost: 6, text: '+10 Glow if the hand is a Cluster', hand: c => c.has.flush && { G: 10 } },
    { id: 'frugal', name: 'Quiet Comet', rarity: 2, cost: 6, text: '+5 Glow for each Cloud left', hand: (c, s) => s.clouds > 0 && { G: 5 * s.clouds } },
    { id: 'echo', name: 'Echo', rarity: 2, cost: 7, text: 'The first scoring card counts twice', retrig: (k, s, c, i) => (i === 0 ? 1 : 0) },
    { id: 'miser', name: 'Stardust Miser', rarity: 2, cost: 6, text: 'Earn 3 extra Stardust each night', end: () => 3 },
    { id: 'core', name: 'Collapsar', rarity: 3, cost: 8, text: '×2 Glow if you play 3 cards or fewer', hand: c => c.played <= 3 && { X: 2 } },
    { id: 'aurora', name: 'Aurora', rarity: 3, cost: 9, text: '×1.5 Glow for each different suit scored', hand: c => c.suitsScored > 0 && { X: Math.pow(1.5, c.suitsScored) } },
    { id: 'ace', name: 'Polaris', rarity: 3, cost: 8, text: 'Aces give ×1.5 Glow', card: k => k.rank === 14 && { X: 1.5 } },
    // ---- v0.3 set ----
    { id: 'nova', name: 'Nova Spark', rarity: 1, cost: 4, text: '+20 Light and +2 Glow', hand: () => ({ L: 20, G: 2 }) },
    { id: 'odd', name: 'Odd Orbit', rarity: 1, cost: 5, text: 'A, 9, 7, 5 and 3 give +25 Light', card: k => (k.rank === 14 || (k.rank <= 9 && k.rank % 2 === 1)) && { L: 25 } },
    { id: 'even', name: 'Even Keel', rarity: 1, cost: 5, text: '10, 8, 6, 4 and 2 give +4 Glow', card: k => k.rank <= 10 && k.rank % 2 === 0 && { G: 4 } },
    { id: 'tri', name: 'Triangulum', rarity: 1, cost: 5, text: '+12 Glow if the hand holds a Trio', hand: c => c.has.trio && { G: 12 } },
    { id: 'longarc', name: 'Long Arc', rarity: 1, cost: 5, text: '+100 Light if the hand is an Arc', hand: c => c.has.straight && { L: 100 } },
    { id: 'bloom', name: 'Nebula Bloom', rarity: 1, cost: 5, text: '+80 Light if the hand is a Cluster', hand: c => c.has.flush && { L: 80 } },
    { id: 'first', name: 'First Light', rarity: 1, cost: 5, text: 'Aces give +20 Light and +4 Glow', card: k => k.rank === 14 && { L: 20, G: 4 } },
    { id: 'steady', name: 'Steady Glow', rarity: 1, cost: 5, text: '+2 Glow for each card left in your hand', hand: (c, s) => s.held.length > 0 && { G: 2 * s.held.length } },
    { id: 'deep', name: 'Deep Field', rarity: 1, cost: 5, text: '+2 Light for each card left in the deck', hand: (c, s) => s.deckLeft > 0 && { L: 2 * s.deckLeft } },
    { id: 'opening', name: 'Opening Act', rarity: 1, cost: 5, text: '+15 Glow on the first Sighting of a night', hand: (c, s) => s.sightings === s.maxSightings && { G: 15 } },
    { id: 'mine', name: 'Comet Mine', rarity: 1, cost: 5, text: 'Earn 1 Stardust per Cloud left when a night ends', end: run => run.clouds },
    { id: 'snow', name: 'Snowball', rarity: 1, cost: 5, text: 'Gains +6 Light every time you use a Cloud', hand: (c, s) => s.cstate.snow > 0 && { L: s.cstate.snow }, track: 'snow' },
    { id: 'empty', name: 'Empty Sky', rarity: 2, cost: 6, text: '+5 Glow for each empty Comet slot', hand: (c, s) => s.emptySlots > 0 && { G: 5 * s.emptySlots } },
    { id: 'engine', name: 'Stardust Engine', rarity: 2, cost: 6, text: '+1 Glow for every 3 Stardust you hold', hand: (c, s) => s.dust >= 3 && { G: Math.floor(s.dust / 3) } },
    { id: 'accrete', name: 'Accretion', rarity: 2, cost: 6, text: 'Gains +1 Glow for every Sighting you play', hand: (c, s) => s.cstate.accrete > 0 && { G: s.cstate.accrete }, track: 'accrete' },
    { id: 'queen', name: 'Moon Queen', rarity: 2, cost: 7, text: 'Queens give ×1.5 Glow', card: k => k.rank === 12 && { X: 1.5 } },
    { id: 'kingdom', name: 'Kingdom Held', rarity: 2, cost: 7, text: 'Each King held in hand gives ×1.5 Glow', held: k => k.rank === 13 && { X: 1.5 } },
    { id: 'lastlight', name: 'Last Light', rarity: 2, cost: 6, text: '×3 Glow on the last Sighting of a night', hand: (c, s) => s.sightings === 1 && { X: 3 } },
    { id: 'sunpair', name: 'Twin Suns', rarity: 2, cost: 7, text: '×2 Glow if the hand holds a Binary', hand: c => c.has.pair && { X: 2 } },
    { id: 'wax', name: 'Wax Comet', rarity: 2, cost: 7, text: 'Sealed cards score twice', retrig: k => (k.seal ? 1 : 0) },
    { id: 'royalecho', name: 'Royal Echo', rarity: 2, cost: 7, text: 'J, Q and K score twice', retrig: (k, s) => (s.face(k) ? 1 : 0) },
    { id: 'lowtide', name: 'Low Tide', rarity: 2, cost: 7, text: '2, 3, 4 and 5 score twice', retrig: k => (k.rank <= 5 ? 1 : 0) },
    { id: 'four', name: 'Four Corners', rarity: 2, cost: 7, text: 'Arcs and Clusters can be made with 4 cards', rule: 'four' },
    { id: 'smear', name: 'Starsmear', rarity: 2, cost: 6, text: 'Sun and Star count as one suit, Moon and Nebula too', rule: 'smear' },
    { id: 'bank', name: 'Starbank', rarity: 2, cost: 6, text: 'Interest can reach +5 Stardust instead of +3', rule: 'bank' },
    { id: 'astro', name: 'Astrologer', rarity: 2, cost: 6, text: 'Gain a random Chart after each night (if room)', rule: 'astro' },
    { id: 'holo', name: 'Hologlass', rarity: 2, cost: 7, text: 'Gains +2 Glow for each card added to your deck', hand: (c, s) => s.cstate.holo > 0 && { G: s.cstate.holo }, track: 'holo' },
    { id: 'trinary', name: 'Trinary', rarity: 3, cost: 9, text: '×3 Glow if the hand holds a Trio', hand: c => c.has.trio && { X: 3 } },
    { id: 'tetrad', name: 'Tetrad', rarity: 3, cost: 9, text: '×4 Glow if the hand holds a Quartet', hand: c => c.has.quad && { X: 4 } },
    { id: 'spectrum', name: 'Spectrum', rarity: 3, cost: 9, text: '×3 Glow if all four suits score', hand: c => c.suitsScored >= 4 && { X: 3 } },
    { id: 'gravity', name: 'Gravity Well', rarity: 3, cost: 8, text: 'Gains ×0.25 Glow for every Telescope level you gain', hand: (c, s) => s.cstate.gravity > 0 && { X: 1 + s.cstate.gravity }, track: 'gravity' },
    { id: 'horizon', name: 'Event Horizon', rarity: 3, cost: 9, text: 'On the last Sighting, every scoring card scores twice', retrig: (k, s) => (s.sightings === 1 ? 1 : 0) }
  ];
  // How much a tracked comet grows per event.
  const TRACK = { snow: 6, accrete: 1, holo: 2, gravity: 0.25 };

  // Charts: one-use cards kept in 2 slots. min/max = cards you must select in your hand.
  const CHARTS = [
    { id: 'forge', name: 'The Forge', text: 'Make up to 2 selected stars Bright', min: 1, max: 2, enh: 'bright' },
    { id: 'flame', name: 'The Flame', text: 'Make up to 2 selected stars Flare', min: 1, max: 2, enh: 'flare' },
    { id: 'pulse', name: 'The Pulse', text: 'Make 1 selected star a Pulsar', min: 1, max: 1, enh: 'pulsar' },
    { id: 'hoard', name: 'The Hoard', text: 'Make up to 2 selected stars Gilded', min: 1, max: 2, enh: 'gilded' },
    { id: 'anvil', name: 'The Anvil', text: 'Make 1 selected star Ironcore', min: 1, max: 1, enh: 'iron' },
    { id: 'prism', name: 'The Prism', text: 'Make up to 2 selected stars Prism', min: 1, max: 2, enh: 'prism' },
    { id: 'dawn', name: 'The Dawn', text: 'Turn up to 3 selected stars into Sun', min: 1, max: 3, suit: 'sun' },
    { id: 'tide', name: 'The Tide', text: 'Turn up to 3 selected stars into Moon', min: 1, max: 3, suit: 'moon' },
    { id: 'spark', name: 'The Spark', text: 'Turn up to 3 selected stars into Star', min: 1, max: 3, suit: 'star' },
    { id: 'veil', name: 'The Veil', text: 'Turn up to 3 selected stars into Nebula', min: 1, max: 3, suit: 'nebula' },
    { id: 'rise', name: 'The Rise', text: 'Raise up to 2 selected stars by one rank', min: 1, max: 2, op: 'rise' },
    { id: 'cull', name: 'The Cull', text: 'Destroy up to 2 selected stars', min: 1, max: 2, op: 'cull' },
    { id: 'mirror', name: 'The Mirror', text: 'Select 2: the first you tapped becomes a copy of the second', min: 2, max: 2, op: 'mirror' },
    { id: 'purse', name: 'The Purse', text: 'Double your Stardust (up to +20)', min: 0, max: 0, op: 'purse' },
    { id: 'seer', name: 'The Seer', text: 'Level up the constellation you play most', min: 0, max: 0, op: 'seer' },
    { id: 'gift', name: 'The Gift', text: 'Create a random Comet (if room)', min: 0, max: 0, op: 'gift' },
    { id: 'gleam', name: 'The Gleam', text: '1 in 3 chance to give a random Comet an edition', min: 0, max: 0, op: 'gleam' }
  ];

  const PACKS = {
    star: { name: 'Star Pack', text: 'Pick 1 of 3 upgraded stars to add to your deck', cost: 4, choices: 3 },
    chart: { name: 'Chart Pack', text: 'Pick 1 of 3 Charts to keep', cost: 4, choices: 3 },
    scope: { name: 'Scope Pack', text: 'Pick 1 of 3 constellations to level up', cost: 4, choices: 3 }
  };

  // Eclipse bosses: a twist on the final night of each sector.
  const ECLIPSES = [
    { id: 'shadow_sun', name: 'Umbra of the Sun', text: 'Sun cards are eclipsed', blockSuit: 'sun' },
    { id: 'shadow_moon', name: 'Umbra of the Moon', text: 'Moon cards are eclipsed', blockSuit: 'moon' },
    { id: 'narrow', name: 'Narrow Sky', text: 'Hold one less card', handSize: -1 },
    { id: 'storm', name: 'Storm Front', text: 'No Clouds this night', clouds: 0 },
    { id: 'faceless', name: 'Faceless Dark', text: 'J, Q and K are eclipsed', blockFaces: true },
    { id: 'dim', name: 'Dim Horizon', text: 'Lone Star and Binary score half', halve: ['lone', 'binary'] },
    { id: 'greed', name: 'Black Hole', text: 'Target is 50% higher', targetMul: 1.5 },
    { id: 'shadow_star', name: 'Umbra of the Star', text: 'Star cards are eclipsed', blockSuit: 'star' },
    { id: 'shadow_neb', name: 'Umbra of the Nebula', text: 'Nebula cards are eclipsed', blockSuit: 'nebula' },
    { id: 'thin', name: 'Thin Air', text: 'One less Sighting this night', sightings: -1, min: 1 },
    { id: 'silence', name: 'Comet Silence', text: 'Your Comets do nothing this night', noComets: true, min: 2 },
    { id: 'ebb', name: 'Low Ebb', text: 'Cards ranked 2 to 5 are eclipsed', blockLow: true },
    { id: 'lens', name: 'Tight Lens', text: 'Play 4 cards at most', maxPlay: 4 },
    { id: 'entropy', name: 'Entropy', text: 'Constellations play at level 1', noLevels: true, min: 2 },
    { id: 'pale', name: 'Pale Night', text: 'Base Glow of every hand is halved', halfGlow: true },
    { id: 'blind', name: 'Blind Start', text: 'Your first Sighting scores nothing', firstZero: true },
    { id: 'starve', name: 'Starved Sky', text: 'Lose 1 Stardust for every Sighting', dustPerPlay: 1 },
    { id: 'dull', name: 'Dull Sky', text: 'Star upgrades do nothing this night', noUpgrades: true, min: 2 },
    { id: 'fullsky', name: 'Full Sky', text: 'You must play exactly 5 cards', minPlay: 5, min: 1 },
    { id: 'repeat', name: 'Fixed Stars', text: 'A constellation already played this night scores nothing', noRepeat: true, min: 3 }
  ];

  // Starting decks, chosen on the title screen.
  const DECKS = [
    { id: 'classic', name: 'Classic Sky', text: 'The standard 52 stars. No twists.', color: '#3aa0ff' },
    { id: 'lantern', name: 'Lantern Deck', text: '+1 Sighting every night', sightings: 1, color: '#ff8a3d' },
    { id: 'twilight', name: 'Twilight Deck', text: '+1 Cloud every night', clouds: 1, color: '#7a3cff' },
    { id: 'golden', name: 'Golden Deck', text: 'Start with 12 Stardust instead of 4', dust: 12, unlock: { runs: 2, text: 'Play 2 runs' }, color: '#ffc53d' },
    { id: 'dual', name: 'Dual Sky', text: 'Only Suns and Moons, but 1 less card in hand', dual: true, handSize: -1, unlock: { sector: 3, text: 'Reach sector 3' }, color: '#cfd8ff' },
    { id: 'gilt', name: 'Gilt Deck', text: '8 random stars start upgraded', upgrades: 8, unlock: { sector: 4, text: 'Reach sector 4' }, color: '#3dd68c' },
    { id: 'chartist', name: 'Chartist Deck', text: '+1 Chart slot. Start with The Forge and The Rise', chartSlots: 1, charts: ['forge', 'rise'], unlock: { sector: 5, text: 'Reach sector 5' }, color: '#c792ff' },
    { id: 'wide', name: 'Wide Sky', text: '+1 Comet slot and +1 card in hand', cometSlots: 1, handSize: 1, unlock: { wins: 1, text: 'Chart a whole sky (win a run)' }, color: '#2fd3c8' }
  ];

  // Heroes: who charts the sky. Each run picks a deck AND a hero.
  const HEROES = [
    { id: 'astra', name: 'Astra', role: 'the Navigator', text: '+1 Cloud every night', clouds: 1, color: '#7ad7ff', face: '✦' },
    { id: 'orion', name: 'Orion', role: 'the Hunter', text: 'Binary and Twin Binaries start at level 3', levels: { binary: 3, twin: 3 }, color: '#ff8a3d', face: '➶' },
    { id: 'lyra', name: 'Lyra', role: 'the Bard', text: '+1 card in hand', handSize: 1, color: '#c792ff', face: '♪', unlock: { runs: 1, text: 'Play 1 run' } },
    { id: 'vega', name: 'Vega', role: 'the Trader', text: 'Rerolls cost 2 less. +5 Stardust at the start', reroll: -2, dust: 5, color: '#ffc53d', face: '◈', unlock: { sector: 2, text: 'Reach sector 2' } },
    { id: 'sirius', name: 'Sirius', role: 'the Watcher', text: '+1 Sighting every night', sightings: 1, color: '#3dd68c', face: '◉', unlock: { sector: 4, text: 'Reach sector 4' } },
    { id: 'nova', name: 'Nova', role: 'the Alchemist', text: '+1 Comet slot. Start with a random Comet', cometSlots: 1, startComet: true, color: '#ff4f6d', face: '✸', unlock: { wins: 1, text: 'Win a run' } }
  ];
  // Instruments: permanent upgrades for the run, one on sale in every Observatory.
  const INSTRUMENTS = [
    { id: 'lens', name: 'Wide Lens', text: '+1 card in hand', handSize: 1, cost: 10, g: '◎' },
    { id: 'tripod', name: 'Steady Tripod', text: '+1 Sighting every night', sightings: 1, cost: 10, g: '⏃' },
    { id: 'fan', name: 'Cloud Fan', text: '+1 Cloud every night', clouds: 1, cost: 10, g: '≋' },
    { id: 'rack', name: 'Comet Rack', text: '+1 Comet slot', cometSlots: 1, cost: 10, g: '▦' },
    { id: 'ledger', name: 'Star Ledger', text: 'Interest cap +5', interest: 5, cost: 10, g: '₪' },
    { id: 'coupon', name: 'Lucky Coupon', text: 'Rerolls cost 2 less', reroll: -2, cost: 8, g: '✂' },
    { id: 'satchel', name: 'Chart Satchel', text: '+1 Chart slot', chartSlots: 1, cost: 8, g: '✉' },
    { id: 'mirror', name: 'Prism Mirror', text: 'Comets in the shop get editions 3x as often', edMul: 3, cost: 8, g: '◇' }
  ];
  // Skies: difficulty stakes. Each one adds its rule to all the ones before it.
  const STAKES = [
    { id: 0, name: 'Clear Sky', text: 'The normal game', color: '#cfd8ff' },
    { id: 1, name: 'Hazy Sky', text: 'Targets are 25% higher', targetMul: 1.25, color: '#9fe2ff' },
    { id: 2, name: 'Windy Sky', text: 'Dusk gives no base reward', noDusk: true, color: '#3dd68c' },
    { id: 3, name: 'Stormy Sky', text: 'Comets cost 1 more', cometCost: 1, color: '#ffc53d' },
    { id: 4, name: 'Blood Moon', text: '1 less Cloud every night', clouds: -1, color: '#ff4f6d' },
    { id: 5, name: 'Black Hole', text: 'Targets are 60% higher in total', targetMul: 1.28, color: '#a06bff' }
  ];
  // Skip tags: skip a Dusk or Midnight and take its tag instead.
  const TAGS = [
    { id: 'dust', name: 'Stardust Tag', text: '+12 Stardust', g: '✧' },
    { id: 'level', name: 'Telescope Tag', text: 'Level up 2 random constellations', g: '⌖' },
    { id: 'chart', name: 'Chart Tag', text: 'Get a free Chart', g: '✉' },
    { id: 'star', name: 'Star Tag', text: 'Add 2 upgraded stars to your deck', g: '★' },
    { id: 'comet', name: 'Comet Tag', text: 'Get a free Comet (if you have room)', g: '☄' },
    { id: 'invest', name: 'Invest Tag', text: '+1 Stardust for each 3 you hold (max 15)', g: '₪' }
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
    chartSlots: 2,
    startDust: 4,
    nightReward: [3, 4, 5],
    perSightingLeft: 1,
    interestPer: 5,              // +1 Stardust per 5 held at the end of a night...
    interestMax: 3,              // ...up to +3 (Starbank: up to +5)
    rerollBase: 3,
    telescopeCost: 4,
    shopComets: 2,
    shopPacks: 2,
    starPack: { enh: 0.7, ed: 0.15, seal: 0.25 },
    cometEditionChance: 0.12,
    endlessGrowth: 1.75,         // each sector past 8 multiplies the target
    instrumentCost: 10
  };

  // =================== v0.17 content expansion ===================
  // New star upgrades
  Object.assign(ENHANCEMENTS, {
    crystal: { name: 'Crystal', text: '×2 Glow when scored. 1 in 4 chance to shatter after', X: 2, shatter: 0.25, icon: '◆' },
    meteor: { name: 'Meteorite', text: '+50 Light. Always scores, but has no rank or suit', L: 50, stone: true, icon: '●' },
    ember: { name: 'Ember', text: '+2 Glow for each Sighting already played this night', icon: '♦' }
  });
  SEALS.nova = { name: 'Nova Seal', text: '+2 Stardust when you Cloud it away', color: '#3dd68c' };

  const F = (k, s) => s.face(k);
  const lvlOf = (c, s) => (s.levels && s.levels[c.type]) || 1;
  COMETS.push(
    // suits: Light
    { id: 'sunflare', name: 'Sunflare', rarity: 1, cost: 5, g: '☀', text: 'Sun cards give +30 Light', card: (k, s) => s.isSuit(k, 'sun') && { L: 30 } },
    { id: 'moonbeam', name: 'Moonbeam', rarity: 1, cost: 5, g: '☾', text: 'Moon cards give +30 Light', card: (k, s) => s.isSuit(k, 'moon') && { L: 30 } },
    { id: 'starlit', name: 'Starlit', rarity: 1, cost: 5, g: '★', text: 'Star cards give +30 Light', card: (k, s) => s.isSuit(k, 'star') && { L: 30 } },
    { id: 'nebdust', name: 'Nebula Dust', rarity: 1, cost: 5, g: '✺', text: 'Nebula cards give +30 Light', card: (k, s) => s.isSuit(k, 'nebula') && { L: 30 } },
    // suits: ×
    { id: 'helios', name: 'Helios', rarity: 3, cost: 8, g: '☀', text: 'Sun cards give ×1.25 Glow', card: (k, s) => s.isSuit(k, 'sun') && { X: 1.25 } },
    { id: 'selene', name: 'Selene', rarity: 3, cost: 8, g: '☾', text: 'Moon cards give ×1.25 Glow', card: (k, s) => s.isSuit(k, 'moon') && { X: 1.25 } },
    { id: 'zenith', name: 'Zenith', rarity: 3, cost: 8, g: '★', text: 'Star cards give ×1.25 Glow', card: (k, s) => s.isSuit(k, 'star') && { X: 1.25 } },
    { id: 'nyx', name: 'Nyx', rarity: 3, cost: 8, g: '✺', text: 'Nebula cards give ×1.25 Glow', card: (k, s) => s.isSuit(k, 'nebula') && { X: 1.25 } },
    // suits: held
    { id: 'dayguard', name: 'Dayguard', rarity: 1, cost: 5, g: '☀', text: 'Each Sun held in hand gives +3 Glow', held: (k, s) => s.isSuit(k, 'sun') && { G: 3 } },
    { id: 'nightguard', name: 'Nightguard', rarity: 1, cost: 5, g: '☾', text: 'Each Moon held in hand gives +3 Glow', held: (k, s) => s.isSuit(k, 'moon') && { G: 3 } },
    { id: 'skyguard', name: 'Skyguard', rarity: 1, cost: 5, g: '★', text: 'Each Star held in hand gives +3 Glow', held: (k, s) => s.isSuit(k, 'star') && { G: 3 } },
    { id: 'mistguard', name: 'Mistguard', rarity: 1, cost: 5, g: '✺', text: 'Each Nebula held in hand gives +3 Glow', held: (k, s) => s.isSuit(k, 'nebula') && { G: 3 } },
    // ranks
    { id: 'deuce', name: 'Twin Spark', rarity: 2, cost: 6, g: '2', text: '2s give ×1.5 Glow', card: k => k.rank === 2 && { X: 1.5 } },
    { id: 'seven', name: 'Seventh Sky', rarity: 1, cost: 5, g: '7', text: '7s give +7 Glow', card: k => k.rank === 7 && { G: 7 } },
    { id: 'ten', name: 'Decima', rarity: 1, cost: 5, g: 'X', text: '10s give +10 Light and +4 Glow', card: k => k.rank === 10 && { L: 10, G: 4 } },
    { id: 'jack', name: 'Jack Frost', rarity: 1, cost: 5, g: '❄', text: 'Jacks give +6 Glow', card: k => k.rank === 11 && { G: 6 } },
    { id: 'king', name: 'Sun King', rarity: 2, cost: 7, g: '♚', text: 'Kings give ×1.5 Glow', card: k => k.rank === 13 && { X: 1.5 } },
    { id: 'aceheld', name: 'Hidden Ace', rarity: 1, cost: 5, g: 'A', text: 'Each Ace held in hand gives +8 Glow', held: k => k.rank === 14 && { G: 8 } },
    { id: 'fib', name: 'Golden Spiral', rarity: 2, cost: 6, g: '@', text: 'A, 2, 3, 5 and 8 give +8 Glow', card: k => [14, 2, 3, 5, 8].includes(k.rank) && { G: 8 } },
    { id: 'primes', name: 'Prime Orbit', rarity: 1, cost: 5, g: '∴', text: '2, 3, 5 and 7 give +20 Light and +2 Glow', card: k => [2, 3, 5, 7].includes(k.rank) && { L: 20, G: 2 } },
    { id: 'plain', name: 'Plain Sky', rarity: 1, cost: 4, g: '#', text: 'Cards 2 to 10 give +2 Glow', card: k => k.rank <= 10 && { G: 2 } },
    { id: 'faceheld', name: 'Court Watch', rarity: 1, cost: 5, g: '♛', text: 'Each J, Q or K held in hand gives +3 Glow', held: (k, s) => F(k, s) && { G: 3 } },
    { id: 'facex', name: 'Royal Decree', rarity: 3, cost: 8, g: '♔', text: 'J, Q and K give ×1.25 Glow', card: (k, s) => F(k, s) && { X: 1.25 } },
    { id: 'lowx', name: 'Underdog', rarity: 3, cost: 8, g: '▾', text: 'Cards ranked 2 to 6 give ×1.2 Glow', card: k => k.rank <= 6 && { X: 1.2 } },
    // constellations
    { id: 'twinlight', name: 'Twin Lights', rarity: 1, cost: 5, g: '⁂', text: '+60 Light if the hand holds Twin Binaries', hand: c => c.has.twopair && { L: 60 } },
    { id: 'binlight', name: 'Double Star', rarity: 1, cost: 4, g: '∶', text: '+50 Light if the hand holds a Binary', hand: c => c.has.pair && { L: 50 } },
    { id: 'trilight', name: 'Triad', rarity: 1, cost: 5, g: '∴', text: '+80 Light if the hand holds a Trio', hand: c => c.has.trio && { L: 80 } },
    { id: 'quadglow', name: 'Fourstar', rarity: 1, cost: 5, g: '⁘', text: '+20 Glow if the hand holds a Quartet', hand: c => c.has.quad && { G: 20 } },
    { id: 'quadlight', name: 'Square Sky', rarity: 1, cost: 5, g: '□', text: '+150 Light if the hand holds a Quartet', hand: c => c.has.quad && { L: 150 } },
    { id: 'orbitg', name: 'Orbital', rarity: 2, cost: 6, g: '◍', text: '+15 Glow if the hand is an Orbit', hand: c => c.type === 'orbit' && { G: 15 } },
    { id: 'orbitx', name: 'Perfect Orbit', rarity: 3, cost: 9, g: '◎', text: '×2.5 Glow if the hand is an Orbit', hand: c => c.type === 'orbit' && { X: 2.5 } },
    { id: 'twinx', name: 'Binary Pulsar', rarity: 2, cost: 7, g: '⁑', text: '×2 Glow if the hand holds Twin Binaries', hand: c => c.has.twopair && { X: 2 } },
    { id: 'arcx', name: 'Arc Light', rarity: 3, cost: 9, g: '⌒', text: '×2.5 Glow if the hand is an Arc', hand: c => c.has.straight && { X: 2.5 } },
    { id: 'flushx', name: 'Cluster Core', rarity: 3, cost: 8, g: '❖', text: '×2 Glow if the hand is a Cluster', hand: c => c.has.flush && { X: 2 } },
    { id: 'novax', name: 'Hypernova', rarity: 3, cost: 8, g: '✹', text: '×4 Glow if the hand is a Supernova', hand: c => c.type === 'supernova' && { X: 4 } },
    { id: 'loner', name: 'Lone Wolf', rarity: 2, cost: 6, g: '☆', text: '×3 Glow if the hand is a Lone Star', hand: c => c.type === 'lone' && { X: 3 } },
    { id: 'lonel', name: 'Solitude', rarity: 1, cost: 4, g: '·', text: '+100 Light if the hand is a Lone Star', hand: c => c.type === 'lone' && { L: 100 } },
    { id: 'bigbang', name: 'Big Bang', rarity: 1, cost: 5, g: '✷', text: '+40 Glow if the hand is a Supernova', hand: c => c.type === 'supernova' && { G: 40 } },
    { id: 'rainbow', name: 'Rainbow Road', rarity: 2, cost: 6, g: '⌓', text: '+15 Glow if the hand is an Arc or a Cluster', hand: c => (c.has.straight || c.has.flush) && { G: 15 } },
    // conditions
    { id: 'five', name: 'Full Spread', rarity: 2, cost: 6, g: '✋', text: '×1.5 Glow if you play 5 cards', hand: c => c.played >= 5 && { X: 1.5 } },
    { id: 'single', name: 'Pinpoint', rarity: 1, cost: 5, g: '•', text: '+20 Glow if you play exactly 1 card', hand: c => c.played === 1 && { G: 20 } },
    { id: 'duo', name: 'Duet', rarity: 1, cost: 5, g: '♫', text: '+10 Glow if you play exactly 2 cards', hand: c => c.played === 2 && { G: 10 } },
    { id: 'noclouds', name: 'Clear Night', rarity: 2, cost: 7, g: '◌', text: '×2 Glow when you have no Clouds left', hand: (c, s) => s.clouds === 0 && { X: 2 } },
    { id: 'stormchase', name: 'Storm Chaser', rarity: 1, cost: 5, g: '⚡', text: '+4 Glow for each Cloud used this night', hand: (c, s) => s.maxClouds > s.clouds && { G: 4 * (s.maxClouds - s.clouds) } },
    { id: 'rich', name: 'Rich Sky', rarity: 1, cost: 5, g: '$', text: '+2 Light for each Stardust you hold', hand: (c, s) => s.dust > 0 && { L: 2 * s.dust } },
    { id: 'poor', name: 'Humble Star', rarity: 1, cost: 4, g: '○', text: '+12 Glow if you hold 5 Stardust or less', hand: (c, s) => s.dust <= 5 && { G: 12 } },
    { id: 'fat', name: 'Full Deck', rarity: 2, cost: 6, g: '▤', text: '×1.5 Glow if your deck has 52 stars or more', hand: (c, s) => s.deckSize >= 52 && { X: 1.5 } },
    { id: 'lean', name: 'Lean Deck', rarity: 2, cost: 6, g: '▥', text: '+3 Glow for each star your deck has below 52', hand: (c, s) => s.deckSize < 52 && { G: 3 * (52 - s.deckSize) } },
    { id: 'heavy', name: 'Heavy Hand', rarity: 1, cost: 5, g: '✊', text: '+10 Light for each card left in your hand', hand: (c, s) => s.held.length > 0 && { L: 10 * s.held.length } },
    { id: 'midoil', name: 'Midnight Oil', rarity: 2, cost: 6, g: '☽', text: '×1.5 Glow during Midnight nights', hand: (c, s) => s.night === 1 && { X: 1.5 } },
    { id: 'dusksong', name: 'Dusk Song', rarity: 1, cost: 5, g: '♪', text: '+10 Glow during Dusk nights', hand: (c, s) => s.night === 0 && { G: 10 } },
    { id: 'corona', name: 'Corona', rarity: 3, cost: 8, g: '◉', text: '×2 Glow during Eclipse nights', hand: (c, s) => s.night === 2 && { X: 2 } },
    { id: 'distant', name: 'Distant Light', rarity: 1, cost: 5, g: '⇢', text: '+2 Glow for each sector you reached', hand: (c, s) => ({ G: 2 * ((s.sector || 0) + 1) }) },
    { id: 'choir', name: 'Comet Choir', rarity: 2, cost: 6, g: '♬', text: '+3 Glow for each Comet you have', hand: (c, s) => s.ncomets > 0 && { G: 3 * s.ncomets } },
    { id: 'mono', name: 'Monochrome', rarity: 2, cost: 7, g: '▮', text: '×2 Glow if every played card shares one suit', hand: (c, s) => c.cards.length > 0 && ['sun', 'moon', 'star', 'nebula'].some(x => c.cards.every(k => s.isSuit(k, x))) && { X: 2 } },
    { id: 'kaleido', name: 'Kaleidoscope', rarity: 1, cost: 5, g: '✲', text: '+4 Glow for each suit among played cards', hand: c => ({ G: 4 * new Set(c.cards.map(k => k.suit)).size }) },
    { id: 'sorted', name: 'Sorted Sky', rarity: 1, cost: 4, g: '⇡', text: '+40 Light if you play cards from lowest to highest', hand: c => c.cards.length > 1 && c.cards.every((k, i) => !i || c.cards[i - 1].rank <= k.rank) && { L: 40 } },
    { id: 'second', name: 'Second Sight', rarity: 2, cost: 6, g: '◑', text: '×1.5 Glow on the second Sighting of a night', hand: (c, s) => s.sightings === s.maxSightings - 1 && { X: 1.5 } },
    { id: 'encore', name: 'Encore', rarity: 2, cost: 6, g: '↻', text: '+15 Glow if this constellation was already played this night', hand: (c, s) => s.played.includes(c.type) && { G: 15 } },
    { id: 'fresh', name: 'Fresh Eyes', rarity: 1, cost: 5, g: '✧', text: '+8 Glow if this constellation is new this night', hand: (c, s) => !s.played.includes(c.type) && { G: 8 } },
    // levels
    { id: 'carto', name: 'Cartographer', rarity: 1, cost: 5, g: '⌖', text: '+3 Glow for each level of the played constellation', hand: (c, s) => ({ G: 3 * lvlOf(c, s) }) },
    { id: 'grinder', name: 'Lens Grinder', rarity: 1, cost: 5, g: '⊙', text: '+15 Light for each level of the played constellation', hand: (c, s) => ({ L: 15 * lvlOf(c, s) }) },
    { id: 'grandatlas', name: 'Grand Atlas', rarity: 2, cost: 6, g: '▣', text: '+1 Glow for every Telescope level you have gained', hand: (c, s) => { const n = Object.values(s.levels || {}).reduce((a, v) => a + Math.max(0, v - 1), 0); return n > 0 && { G: n }; } },
    // retriggers
    { id: 'lastecho', name: 'Last Echo', rarity: 2, cost: 7, g: '⟲', text: 'The last scoring card counts twice', retrig: (k, s, c, i) => (i === c.scoring.length - 1 ? 1 : 0) },
    { id: 'aceecho', name: 'Ace Echo', rarity: 2, cost: 7, g: 'Ꭿ', text: 'Aces score twice', retrig: k => (k.rank === 14 ? 1 : 0) },
    { id: 'midecho', name: 'Middle Echo', rarity: 2, cost: 7, g: '≈', text: '6, 7, 8 and 9 score twice', retrig: k => (k.rank >= 6 && k.rank <= 9 ? 1 : 0) },
    { id: 'forgeecho', name: 'Forge Echo', rarity: 2, cost: 7, g: '⚒', text: 'Upgraded stars score twice', retrig: k => (k.enh ? 1 : 0) },
    { id: 'pairecho', name: 'Binary Echo', rarity: 2, cost: 6, g: '⇄', text: 'If the hand is a Binary, both cards score twice', retrig: (k, s, c) => (c.type === 'binary' ? 1 : 0) },
    { id: 'triple', name: 'Triple Echo', rarity: 3, cost: 9, g: '⟳', text: 'The first scoring card counts 3 times', retrig: (k, s, c, i) => (i === 0 ? 2 : 0) },
    // economy (end of night)
    { id: 'tithe', name: 'Golden Tithe', rarity: 2, cost: 6, g: '¤', text: 'Earn 1 Stardust per Comet you have each night', end: run => run.comets.length },
    { id: 'sectorpay', name: 'Sector Pay', rarity: 1, cost: 5, g: '⊕', text: 'Earn Stardust equal to the sector number each night', end: run => run.sector + 1 },
    { id: 'bounty', name: 'Bounty', rarity: 1, cost: 5, g: '✪', text: 'Earn 8 Stardust after each Eclipse', end: run => (run.night === 2 ? 8 : 0) },
    { id: 'piggy', name: 'Piggy Star', rarity: 1, cost: 5, g: '🐖', text: 'Earn 4 Stardust if you hold 20 or more', end: run => (run.dust >= 20 ? 4 : 0) },
    { id: 'swift', name: 'Swift Star', rarity: 2, cost: 6, g: '»', text: 'Earn 2 Stardust per Sighting left', end: run => 2 * run.sightings },
    { id: 'collector', name: 'Collector', rarity: 1, cost: 5, g: '▦', text: 'Earn 1 Stardust for every 10 stars in your deck', end: run => Math.floor(run.cards.length / 10) },
    { id: 'treasury', name: 'Treasury', rarity: 1, cost: 5, g: '♜', text: 'Earn 2 Stardust per J, Q or K left in your hand', end: run => 2 * run.hand.filter(isFace).length },
    { id: 'fullmoon', name: 'Full Moon', rarity: 1, cost: 5, g: '●', text: 'Earn 6 Stardust if you clear a night in one Sighting', end: (run, info) => (info && info.used === 1 ? 6 : 0) },
    // growing comets
    { id: 'beacon', name: 'Beacon', rarity: 2, cost: 6, g: '⛯', text: 'Gains +2 Glow for every night you clear', hand: (c, s) => s.cstate.beacon > 0 && { G: s.cstate.beacon }, track: 'beacon', on: 'night' },
    { id: 'archive', name: 'Star Archive', rarity: 1, cost: 5, g: '▤', text: 'Gains +15 Light for every night you clear', hand: (c, s) => s.cstate.archive > 0 && { L: s.cstate.archive }, track: 'archive', on: 'night' },
    { id: 'scrap', name: 'Stellar Scrap', rarity: 2, cost: 6, g: '⚙', text: 'Gains +3 Glow for every star destroyed', hand: (c, s) => s.cstate.scrap > 0 && { G: s.cstate.scrap }, track: 'scrap', on: 'cull' },
    { id: 'reader', name: 'Chart Reader', rarity: 1, cost: 5, g: '✉', text: 'Gains +2 Glow for every Chart you use', hand: (c, s) => s.cstate.reader > 0 && { G: s.cstate.reader }, track: 'reader', on: 'chart' },
    { id: 'gambler', name: 'Gambler', rarity: 1, cost: 5, g: '⚄', text: 'Gains +1 Glow for every reroll', hand: (c, s) => s.cstate.gambler > 0 && { G: s.cstate.gambler }, track: 'gambler', on: 'reroll' },
    { id: 'salvage', name: 'Salvager', rarity: 3, cost: 8, g: '♻', text: 'Gains ×0.25 Glow for every Comet you sell', hand: (c, s) => s.cstate.salvage > 0 && { X: 1 + s.cstate.salvage }, track: 'salvage', on: 'sell', xtrack: true },
    { id: 'wander', name: 'Wanderer', rarity: 1, cost: 5, g: '⇝', text: 'Gains +4 Glow for every night you skip', hand: (c, s) => s.cstate.wander > 0 && { G: s.cstate.wander }, track: 'wander', on: 'skip' },
    { id: 'mule', name: 'Pack Mule', rarity: 1, cost: 5, g: '✦', text: 'Gains +10 Light for every pack you open', hand: (c, s) => s.cstate.mule > 0 && { L: s.cstate.mule }, track: 'mule', on: 'pack' },
    { id: 'riptide', name: 'Riptide', rarity: 1, cost: 5, g: '≋', text: 'Gains +1 Glow every time you use a Cloud', hand: (c, s) => s.cstate.riptide > 0 && { G: s.cstate.riptide }, track: 'riptide', on: 'snow' },
    { id: 'massive', name: 'Supermassive', rarity: 3, cost: 9, g: '⬤', text: 'Gains ×0.05 Glow for every Sighting you play', hand: (c, s) => s.cstate.massive > 0 && { X: 1 + s.cstate.massive }, track: 'massive', on: 'accrete', xtrack: true },
    // rules
    { id: 'shower', name: 'Meteor Shower', rarity: 2, cost: 6, g: '☄', text: 'Every played card scores', rule: 'splash' },
    { id: 'masq', name: 'Masquerade', rarity: 2, cost: 6, g: '◐', text: 'Every star counts as a J, Q or K for Comets', rule: 'masq' },
    { id: 'freeroll', name: 'Lucky Star', rarity: 1, cost: 5, g: '✣', text: 'The first reroll in every Observatory is free', rule: 'freeroll' },
    { id: 'juggler', name: 'Juggler', rarity: 2, cost: 6, g: '✋', text: '+1 card in hand', handSize: 1 },
    { id: 'drifter', name: 'Drifter', rarity: 2, cost: 6, g: '☁', text: '+1 Cloud every night', clouds: 1 },
    { id: 'nightwatch', name: 'Nightwatch', rarity: 3, cost: 8, g: '◔', text: '+1 Sighting every night', sightings: 1 },
    { id: 'prismx', name: 'Prism Comet', rarity: 2, cost: 6, g: '◇', text: 'Prism stars give ×2 Glow', card: k => k.enh === 'prism' && { X: 2 } }
  );
  Object.assign(TRACK, { beacon: 2, archive: 15, scrap: 3, reader: 2, gambler: 1, salvage: 0.25, wander: 4, mule: 10, riptide: 1, massive: 0.05 });

  // One-use cards. kind: chart (default), map (Starmaps), wonder (rare, powerful, with a cost)
  CHARTS.push(
    { id: 'crystal', name: 'The Crystal', text: 'Make 1 selected star Crystal', min: 1, max: 1, enh: 'crystal' },
    { id: 'meteor', name: 'The Meteor', text: 'Make up to 2 selected stars Meteorites', min: 1, max: 2, enh: 'meteor' },
    { id: 'hearth', name: 'The Hearth', text: 'Make up to 2 selected stars Ember', min: 1, max: 2, enh: 'ember' },
    { id: 'twinseal', name: 'The Twins', text: 'Add a Twin Seal to 1 selected star', min: 1, max: 1, seal: 'twin' },
    { id: 'coinseal', name: 'The Coin', text: 'Add a Coin Seal to 1 selected star', min: 1, max: 1, seal: 'coin' },
    { id: 'scroll', name: 'The Scroll', text: 'Add a Chart Seal to 1 selected star', min: 1, max: 1, seal: 'chart' },
    { id: 'fall', name: 'The Fall', text: 'Lower up to 2 selected stars by one rank', min: 1, max: 2, op: 'lower' },
    { id: 'lantern', name: 'The Lantern', text: 'Give 1 selected star Shimmer', min: 1, max: 1, op: 'shine' },
    { id: 'scales', name: 'The Scales', text: 'Gain the sell value of all your Comets (up to 30)', min: 0, max: 0, op: 'scales' },
    { id: 'wanderer', name: 'The Wanderer', text: 'Create a copy of the last Chart you used', min: 0, max: 0, op: 'fool' },
    { id: 'emperor', name: 'The Emperor', text: 'Create 2 random Charts (if room)', min: 0, max: 0, op: 'emperor' },
    { id: 'oracle', name: 'The Oracle', text: 'Create 2 random Starmaps (if room)', min: 0, max: 0, op: 'oracle' }
  );
  CONSTELLATIONS.forEach(c => CHARTS.push({ id: 'map_' + c.id, kind: 'map', con: c.id, name: c.name + ' Map', text: 'Level up ' + c.name, min: 0, max: 0, op: 'level' }));
  CHARTS.push(
    { id: 'aura', kind: 'wonder', name: 'Aura', text: 'Give 1 selected star a random edition', min: 1, max: 1, op: 'aura' },
    { id: 'wraith', kind: 'wonder', name: 'Wraith', text: 'Create a rare Comet. Your Stardust drops to 0', min: 0, max: 0, op: 'wraith' },
    { id: 'sigil', kind: 'wonder', name: 'Sigil', text: 'Turn every star in your hand into one random suit', min: 0, max: 0, op: 'sigil', play: true },
    { id: 'ouija', kind: 'wonder', name: 'Ouija', text: 'Turn every star in your hand into one random rank. -1 card in hand', min: 0, max: 0, op: 'ouija', play: true },
    { id: 'ecto', kind: 'wonder', name: 'Ectoplasm', text: 'Make a random Comet Void. -1 card in hand', min: 0, max: 0, op: 'ecto' },
    { id: 'immolate', kind: 'wonder', name: 'Immolate', text: 'Destroy 5 random stars in your hand. +20 Stardust', min: 0, max: 0, op: 'immolate', play: true },
    { id: 'hex', kind: 'wonder', name: 'Hex', text: 'Make a random Comet Prismatic. Destroy all other Comets', min: 0, max: 0, op: 'hex' },
    { id: 'incant', kind: 'wonder', name: 'Incantation', text: 'Destroy 1 selected star. Add 4 upgraded number stars', min: 1, max: 1, op: 'incant' },
    { id: 'familiar', kind: 'wonder', name: 'Familiar', text: 'Destroy 1 selected star. Add 3 upgraded J, Q or K', min: 1, max: 1, op: 'familiar' },
    { id: 'grim', kind: 'wonder', name: 'Grim', text: 'Destroy 1 selected star. Add 2 upgraded Aces', min: 1, max: 1, op: 'grim' },
    { id: 'singularity', kind: 'wonder', name: 'Singularity', text: 'Level up every constellation', min: 0, max: 0, op: 'allup' },
    { id: 'cryptid', kind: 'wonder', name: 'Cryptid', text: 'Add 2 copies of 1 selected star to your deck', min: 1, max: 1, op: 'cryptid' }
  );
  PACKS.wonder = { name: 'Wonder Pack', text: 'Pick 1 of 2 Wonders: rare cards with a twist', cost: 6, choices: 2 };

  ECLIPSES.push(
    { id: 'mirage', name: 'Mirage', text: 'Cards ranked 6 to 10 are eclipsed', blockMid: true, min: 1 },
    { id: 'heist', name: 'Crown Heist', text: 'Aces are eclipsed', blockRank: 14 },
    { id: 'heavy', name: 'Heavy Sky', text: 'Hold two fewer cards', handSize: -2, min: 3 },
    { id: 'longnight', name: 'Long Night', text: 'Target is doubled', targetMul: 2, min: 6 },
    { id: 'drought', name: 'Drought', text: 'Only 1 Cloud this night', clouds: 1 },
    { id: 'tax', name: 'Cloud Tax', text: 'Lose 2 Stardust for every Cloud', dustPerCloud: 2 },
    { id: 'crowd', name: 'Crowded Sky', text: 'Play at least 3 cards', minPlay: 3, min: 1 },
    { id: 'halflight', name: 'Weak Light', text: 'Base Light of every hand is halved', halfLight: true },
    { id: 'cold', name: 'Cold Tail', text: 'Your leftmost Comet does nothing', disableFirst: true, min: 1 },
    { id: 'hollow', name: 'Hollow Hand', text: 'Stars held in hand do nothing', noHeld: true },
    { id: 'flint', name: 'Flint', text: 'Base Light and Glow are halved', halfLight: true, halfGlow: true, min: 3 },
    { id: 'dimarc', name: 'Bent Sky', text: 'Arc and Cluster score half', halve: ['arc', 'cluster'] },
    { id: 'vessel', name: 'Violet Vessel', text: 'Target is 2.5× higher', targetMul: 2.5, min: 7 }
  );

  DECKS.push(
    { id: 'bare', name: 'Bare Sky', text: 'No J, Q or K: 40 stars', noFaces: true, unlock: { runs: 3, text: 'Play 3 runs' }, color: '#9aa6b3' },
    { id: 'chaos', name: 'Chaos Deck', text: 'Every star has a random rank and suit', chaos: true, unlock: { sector: 2, text: 'Reach sector 2' }, color: '#ff4f6d' },
    { id: 'spirit', name: 'Spirit Deck', text: 'Start with a random Wonder', startWonder: true, unlock: { sector: 3, text: 'Reach sector 3' }, color: '#5ce1e6' },
    { id: 'merchant', name: 'Merchant Deck', text: 'Rerolls cost 2 less. Comets cost 1 less', reroll: -2, cometDiscount: 1, unlock: { runs: 5, text: 'Play 5 runs' }, color: '#e8a33d' },
    { id: 'zodiac', name: 'Zodiac Deck', text: 'Every constellation starts at level 2, but 1 less Cloud', allLevels: 2, clouds: -1, unlock: { sector: 6, text: 'Reach sector 6' }, color: '#ff9ad5' },
    { id: 'painted', name: 'Painted Deck', text: '+2 cards in hand, but 1 less Comet slot', handSize: 2, cometSlots: -1, unlock: { sector: 7, text: 'Reach sector 7' }, color: '#8de07a' },
    { id: 'voiddeck', name: 'Void Deck', text: '+2 Comet slots, but 1 less Sighting', cometSlots: 2, sightings: -1, unlock: { wins: 2, text: 'Win 2 runs' }, color: '#4b2a7a' }
  );

  STAKES.push(
    { id: 6, name: 'Ashen Sky', text: 'Packs cost 1 more', packCost: 1, color: '#b0a090' },
    { id: 7, name: 'Void Sky', text: '1 less card in hand', handSize: -1, color: '#6b3cff' }
  );

  INSTRUMENTS.push(
    { id: 'lens2', name: 'Grand Lens', text: '+1 more card in hand', handSize: 1, cost: 12, g: '◉', req: 'lens' },
    { id: 'tripod2', name: 'Star Mount', text: '+1 more Sighting every night', sightings: 1, cost: 12, g: '⏄', req: 'tripod' },
    { id: 'fan2', name: 'Storm Fan', text: '+1 more Cloud every night', clouds: 1, cost: 12, g: '≈', req: 'fan' },
    { id: 'rack2', name: 'Comet Vault', text: '+1 more Comet slot', cometSlots: 1, cost: 14, g: '▩', req: 'rack' },
    { id: 'ledger2', name: 'Star Treasury', text: 'Interest cap +5 more', interest: 5, cost: 12, g: '₰', req: 'ledger' },
    { id: 'coupon2', name: 'Golden Coupon', text: 'Rerolls cost 2 less again', reroll: -2, cost: 10, g: '✄', req: 'coupon' },
    { id: 'satchel2', name: 'Chart Trunk', text: '+1 more Chart slot', chartSlots: 1, cost: 10, g: '✆', req: 'satchel' },
    { id: 'mirror2', name: 'Prism Array', text: 'Comet editions show up even more often', edMul: 2, cost: 10, g: '◈', req: 'mirror' },
    { id: 'scanner', name: 'Sky Scanner', text: '+1 Comet for sale in every Observatory', shopComets: 1, cost: 10, g: '⌕' },
    { id: 'clearance', name: 'Clearance', text: 'Comets cost 1 less', cometDiscount: 1, cost: 8, g: '%' },
    { id: 'clearance2', name: 'Liquidation', text: 'Comets cost 1 less again', cometDiscount: 1, cost: 10, g: '‰', req: 'clearance' },
    { id: 'packdeal', name: 'Pack Deal', text: 'Packs cost 1 less', packCost: -1, cost: 8, g: '⊟' },
    { id: 'packdeal2', name: 'Bulk Deal', text: 'Packs cost 1 less again', packCost: -1, cost: 10, g: '⊠', req: 'packdeal' },
    { id: 'dome', name: 'Star Dome', text: 'The Telescope costs 2 less', teleCost: -2, cost: 8, g: '⌂' },
    { id: 'dome2', name: 'Great Dome', text: 'The Telescope gives 2 levels', teleLevels: 1, cost: 12, g: '⌓', req: 'dome' },
    { id: 'seedbank', name: 'Seed Bank', text: '+1 Stardust per Sighting left', perSight: 1, cost: 8, g: '⁜' },
    { id: 'seedbank2', name: 'Seed Vault', text: '+1 more Stardust per Sighting left', perSight: 1, cost: 10, g: '⁂', req: 'seedbank' },
    { id: 'ward', name: 'Eclipse Ward', text: 'Eclipse targets are 15% lower', eclipseEase: 0.15, cost: 10, g: '⛉' },
    { id: 'ward2', name: 'Eclipse Shield', text: 'Eclipse targets are 15% lower again', eclipseEase: 0.15, cost: 12, g: '⛨', req: 'ward' },
    { id: 'filter', name: 'Rarity Filter', text: 'Rare Comets show up twice as often', rareMul: 1, cost: 8, g: '⚗' },
    { id: 'course', name: 'Charted Course', text: 'Packs offer 1 more choice', packChoices: 1, cost: 10, g: '⚑' },
    { id: 'magnet', name: 'Dust Magnet', text: '+3 Stardust after every night', nightDust: 3, cost: 8, g: '⋒' },
    { id: 'vault', name: 'Star Vault', text: 'Interest every 4 Stardust instead of 5', interestPer: -1, cost: 10, g: '⊚' }
  );

  TAGS.push(
    { id: 'rare', name: 'Rare Tag', text: 'Get a free rare Comet (if you have room)', g: '✪' },
    { id: 'tshimmer', name: 'Shimmer Tag', text: 'A random Comet becomes Shimmer', g: '◌', ed: 'shimmer' },
    { id: 'tradiant', name: 'Radiant Tag', text: 'A random Comet becomes Radiant', g: '◍', ed: 'radiant' },
    { id: 'tprism', name: 'Prismatic Tag', text: 'A random Comet becomes Prismatic', g: '◈', ed: 'prismatic' },
    { id: 'tvoid', name: 'Void Tag', text: 'A random Comet becomes Void', g: '◯', ed: 'void' },
    { id: 'wonder', name: 'Wonder Tag', text: 'Get a free Wonder (if you have room)', g: '❂' },
    { id: 'map', name: 'Map Tag', text: 'Get a free Starmap (if you have room)', g: '⌗' },
    { id: 'double', name: 'Double Tag', text: 'The next tag you take counts twice', g: '⧉' },
    { id: 'juggle', name: 'Juggle Tag', text: '+3 cards in hand for the next night', g: '✋' },
    { id: 'eclreroll', name: 'Reroll Tag', text: 'Swap this sector\'s Eclipse for another', g: '↻' },
    { id: 'windfall', name: 'Windfall Tag', text: 'Double your Stardust (up to +25)', g: '✚' },
    { id: 'handy', name: 'Handy Tag', text: '+1 Stardust per Sighting played this run (max 25)', g: '☚' },
    { id: 'cloudy', name: 'Cloud Tag', text: '+1 Stardust per Cloud used this run (max 25)', g: '☁' },
    { id: 'meteor', name: 'Meteor Tag', text: 'Level up your most played constellation twice', g: '☄' },
    { id: 'orbital', name: 'Orbital Tag', text: 'Level up a random constellation 3 times', g: '◎' },
    { id: 'topup', name: 'Top-up Tag', text: 'Get up to 2 common Comets (if you have room)', g: '⇈' },
    { id: 'speed', name: 'Speed Tag', text: '+4 Stardust for every night you have skipped', g: '»' }
  );

  // =================== v0.18: challenges and achievements ===================
  // Challenges: fixed runs with their own rules. Numeric keys stack with deck/hero mods.
  const CHALLENGES = [
    { id: 'omelette', name: 'Empty Nest', text: 'No Comets for sale. Earn Stardust and spend it on everything else', noComets: true, dust: 10, g: '◌' },
    { id: 'city', name: 'Lone Sky', text: 'Only Lone Star scores. Lone Star starts at level 6', onlyType: 'lone', levels: { lone: 6 }, g: '☆' },
    { id: 'rich', name: 'Money Talks', text: 'Start with Stardust Engine and Starbank. No interest cap but no night rewards', comets: ['engine', 'bank'], noNightReward: true, interest: 5, g: '$' },
    { id: 'tiny', name: 'Tiny Sky', text: '5 cards in hand, but +2 Sightings', handSize: -3, sightings: 2, g: '▪' },
    { id: 'blind', name: 'Fog Bank', text: 'No Clouds ever', clouds: -3, g: '☁' },
    { id: 'faces', name: 'Royal Court', text: 'Your deck is only J, Q, K and A', deckOnly: [11, 12, 13, 14], g: '♛' },
    { id: 'mono', name: 'One Suit', text: 'Every star is a Sun', deckSuit: 'sun', g: '☀' },
    { id: 'jokerless', name: 'Bare Telescope', text: '2 Comet slots only. Telescopes give 2 levels', cometSlots: -3, teleLevels: 1, g: '◎' },
    { id: 'hoarder', name: 'Hoarder', text: 'No Observatory rerolls. +1 Comet slot', noReroll: true, cometSlots: 1, g: '¤' },
    { id: 'gamble', name: 'Wild Wonders', text: 'Start with 2 Wonders. Only Wonder Packs for sale', charts: ['wraith', 'singularity'], onlyPack: 'wonder', g: '❂' },
    { id: 'speedrun', name: 'Rush Hour', text: '2 Sightings per night, +3 Clouds', sightings: -2, clouds: 3, g: '»' },
    { id: 'stone', name: 'Rock Bottom', text: '12 stars start as Meteorites', enhRandom: { enh: 'meteor', n: 12 }, g: '●' },
    { id: 'crystal', name: 'Glass Sky', text: 'Every star is Crystal. Watch them shatter', enhAll: 'crystal', g: '◆' },
    { id: 'instrument', name: 'Toolkit', text: 'Start with 4 Instruments, but Comets cost 3 more', instruments: ['lens', 'tripod', 'fan', 'rack'], cometDiscount: -3, g: '⚒' },
    { id: 'eclipse', name: 'Eclipse Season', text: 'Every night is an Eclipse night with its twist', allEclipse: true, g: '◉' },
    { id: 'echo', name: 'Echo Chamber', text: 'Start with Echo, Last Echo and Royal Echo. 4 Comet slots', comets: ['echo', 'lastecho', 'royalecho'], cometSlots: -1, g: '⟲' },
    { id: 'poor', name: 'Shoestring', text: 'Start with 0 Stardust. Interest every 3 instead of 5', dust: -999, interestPer: -2, g: '○' },
    { id: 'packed', name: 'Bulk Sky', text: '+26 extra random stars in your deck', extraCards: 26, g: '▤' },
    { id: 'lean', name: 'Thin Deck', text: 'Your deck has only 26 stars, ranks 8 to A', deckOnly: [8, 9, 10, 11, 12, 13, 14], deckSuits: ['sun', 'moon'], g: '▥' },
    { id: 'gauntlet', name: 'The Gauntlet', text: 'Targets are 50% higher. Start with a rare Comet', targetMul: 1.5, rareComet: true, g: '⚔' }
  ];
  // Achievements: checked against meta at the end of each run and after key moments.
  const ACHIEVEMENTS = [
    { id: 'first', name: 'First Light', text: 'Finish your first run', test: m => m.runs >= 1 },
    { id: 's3', name: 'Stargazer', text: 'Reach sector 3', test: m => m.bestSector >= 3 },
    { id: 's6', name: 'Deep Space', text: 'Reach sector 6', test: m => m.bestSector >= 6 },
    { id: 'win', name: 'Sky Charted', text: 'Win a run', test: m => m.wins >= 1 },
    { id: 'win5', name: 'Cartographer', text: 'Win 5 runs', test: m => m.wins >= 5 },
    { id: 'stake3', name: 'Storm Rider', text: 'Unlock Stormy Sky', test: m => (m.stakeMax || 0) >= 3 },
    { id: 'stake7', name: 'Into the Void', text: 'Unlock Void Sky', test: m => (m.stakeMax || 0) >= 7 },
    { id: 'end12', name: 'Endless Night', text: 'Reach sector 12 in Endless', test: m => (m.bestEndless || 0) >= 12 },
    { id: 'h1e4', name: 'Bright Idea', text: 'Score 10,000 in one hand', test: m => m.best >= 1e4 },
    { id: 'h1e5', name: 'Supernova', text: 'Score 100,000 in one hand', test: m => m.best >= 1e5 },
    { id: 'h1e6', name: 'Big Bang', text: 'Score 1,000,000 in one hand', test: m => m.best >= 1e6 },
    { id: 'h1e8', name: 'Singularity', text: 'Score 100,000,000 in one hand', test: m => m.best >= 1e8 },
    { id: 'c25', name: 'Comet Spotter', text: 'Discover 25 Comets', test: m => Object.keys(m.seen.comets).length >= 25 },
    { id: 'c75', name: 'Comet Hunter', text: 'Discover 75 Comets', test: m => Object.keys(m.seen.comets).length >= 75 },
    { id: 'c143', name: 'Comet Master', text: 'Discover every Comet', test: (m, D) => Object.keys(m.seen.comets).length >= D.COMETS.length },
    { id: 'ch25', name: 'Chart Reader', text: 'Discover 25 one-use cards', test: m => Object.keys(m.seen.charts).length >= 25 },
    { id: 'chall', name: 'Every Card', text: 'Discover every one-use card', test: (m, D) => Object.keys(m.seen.charts).length >= D.CHARTS.length },
    { id: 'e20', name: 'Eclipse Chaser', text: 'Face 20 different Eclipses', test: m => Object.keys(m.seen.eclipses).length >= 20 },
    { id: 'eall', name: 'Totality', text: 'Face every Eclipse', test: (m, D) => Object.keys(m.seen.eclipses).length >= D.ECLIPSES.length },
    { id: 'decks', name: 'Deck Collector', text: 'Unlock every deck', test: (m, D) => D.DECKS.every(d => !d.unlock || ((m.runs || 0) >= (d.unlock.runs || 0) && (m.bestSector || 0) >= (d.unlock.sector || 0) && (m.wins || 0) >= (d.unlock.wins || 0))) },
    { id: 'heroes', name: 'Full Crew', text: 'Win with 3 different heroes', test: m => Object.keys(m.heroWins || {}).length >= 3 },
    { id: 'deckw', name: 'Versatile', text: 'Win with 3 different decks', test: m => Object.keys(m.deckWins || {}).length >= 3 },
    { id: 'chal1', name: 'Challenger', text: 'Beat a Challenge', test: m => Object.keys(m.chalWins || {}).length >= 1 },
    { id: 'chal5', name: 'Gladiator', text: 'Beat 5 Challenges', test: m => Object.keys(m.chalWins || {}).length >= 5 },
    { id: 'chal20', name: 'Legend', text: 'Beat every Challenge', test: (m, D) => Object.keys(m.chalWins || {}).length >= D.CHALLENGES.length },
    { id: 'daily3', name: 'Habit', text: 'Play the Daily Sky 3 days in a row', test: m => ((m.daily || {}).streak || 0) >= 3 },
    { id: 'daily7', name: 'Devotion', text: 'Play the Daily Sky 7 days in a row', test: m => ((m.daily || {}).streak || 0) >= 7 },
    { id: 'runs25', name: 'Regular', text: 'Play 25 runs', test: m => m.runs >= 25 },
    { id: 'rich', name: 'Hoard', text: 'Hold 100 Stardust at once', test: m => (m.maxDust || 0) >= 100 },
    { id: 'nova', name: 'Perfect Sky', text: 'Play a Supernova', test: m => !!(m.typesPlayed || {}).supernova },
    { id: 'all9', name: 'Star Atlas', text: 'Play all 9 constellations', test: (m, D) => D.CONSTELLATIONS.every(c => (m.typesPlayed || {})[c.id]) },
    { id: 'skip5', name: 'Skipper', text: 'Skip 5 nights in one run', test: m => (m.maxSkips || 0) >= 5 }
  ];

  const DATA = { SUITS, RANK_LABEL, lightOf, isFace, DECKS, CONSTELLATIONS, ENHANCEMENTS, EDITIONS, SEALS, COMETS, TRACK, CHARTS, PACKS, ECLIPSES, CONFIG, HEROES, INSTRUMENTS, STAKES, TAGS, CHALLENGES, ACHIEVEMENTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA; else root.SC_DATA = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
