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
    { id: 'royal', name: 'Crown Comet', rarity: 2, cost: 6, text: 'J, Q and K give +15 Light and +2 Glow', card: k => isFace(k) && { L: 15, G: 2 } },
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
    { id: 'royalecho', name: 'Royal Echo', rarity: 2, cost: 7, text: 'J, Q and K score twice', retrig: k => (isFace(k) ? 1 : 0) },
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

  const DATA = { SUITS, RANK_LABEL, lightOf, isFace, DECKS, CONSTELLATIONS, ENHANCEMENTS, EDITIONS, SEALS, COMETS, TRACK, CHARTS, PACKS, ECLIPSES, CONFIG, HEROES, INSTRUMENTS, STAKES, TAGS };
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA; else root.SC_DATA = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
