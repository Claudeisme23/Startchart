/* Starchart languages. English is the source; French is applied at load time:
   1) game data (names, rules text) is replaced by id,
   2) every text node the UI creates is translated as it appears (exact phrases, then patterns, then words),
   3) rich HTML sentences (coach, rules) go through L().
   Then FIT shrinks any text that would overflow its box, so boxes keep their size and nothing is cut. */
(function (root) {
  const KEY = 'starchart.lang';
  let lang = null;
  try { lang = localStorage.getItem(KEY); } catch (e) {}
  if (!lang) lang = /^fr/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 'fr' : 'en';
  const FR = lang === 'fr';
  if (FR) { try { document.documentElement.lang = 'fr'; } catch (e) {} }
  root.LANG = { code: lang, fr: FR, set(c) { try { localStorage.setItem(KEY, c); } catch (e) {} location.reload(); } };

  // ---------------- data ----------------
  const DATA_FR = {
    SUITS: { sun: 'Soleil', moon: 'Lune', star: 'Étoile', nebula: 'Nébuleuse' },
    CONSTELLATIONS: {
      lone: ['Étoile seule', 'Ta carte la plus haute'], binary: ['Binaire', 'Deux du même rang'], twin: ['Double binaire', 'Deux paires'],
      trio: ['Trio', 'Trois du même rang'], arc: ['Arc', 'Cinq rangs qui se suivent'], cluster: ['Amas', 'Cinq de la même couleur'],
      orbit: ['Orbite', 'Un Trio et un Binaire'], quartet: ['Quatuor', 'Quatre du même rang'], supernova: ['Supernova', 'Un Arc d\'une seule couleur']
    },
    ENHANCEMENTS: {
      bright: ['Brillante', '+30 Lumière quand elle marque'], flare: ['Éruption', '+4 Halo quand elle marque'], pulsar: ['Pulsar', '×1,5 Halo quand elle marque'],
      gilded: ['Dorée', '+3 Poussière si gardée en main en fin de nuit'], iron: ['Cœur de fer', '×1,5 Halo tant qu\'elle reste en main'], prism: ['Prisme', 'Compte comme toutes les couleurs']
    },
    EDITIONS: { shimmer: ['Miroitante', '+50 Lumière'], radiant: ['Radieuse', '+10 Halo'], prismatic: ['Prismatique', '×1,5 Halo'], void: ['Vide', 'N\'occupe aucun emplacement'] },
    SEALS: { twin: ['Sceau jumeau', 'Marque deux fois'], coin: ['Sceau d\'or', '+3 Poussière quand elle marque'], chart: ['Sceau d\'atlas', 'Gardée en fin de nuit : monte ta dernière constellation d\'un niveau'] },
    COMETS: {
      ember: ['Queue de braise', '+4 Halo'], halley: ['Longue queue', '+30 Lumière'],
      solar: ['Vent solaire', 'Les Soleils donnent +3 Halo'], tidal: ['Marée', 'Les Lunes donnent +3 Halo'], blue: ['Géante bleue', 'Les Étoiles donnent +3 Halo'], violet: ['Voile violet', 'Les Nébuleuses donnent +3 Halo'],
      twins: ['Éclat Gémeaux', '+8 Halo si la main contient un Binaire'], small: ['Comète naine', 'Les cartes de rang 5 ou moins donnent +20 Lumière'],
      royal: ['Comète royale', 'V, D et R donnent +15 Lumière et +2 Halo'], path: ['Éclaireur', '+12 Halo si la main est un Arc'], swarm: ['Essaim', '+10 Halo si la main est un Amas'],
      frugal: ['Comète calme', '+5 Halo par Nuage restant'], echo: ['Écho', 'La première carte qui marque compte deux fois'], miser: ['Avare d\'étoiles', '+3 Poussière en plus chaque nuit'],
      core: ['Collapsar', '×2 Halo si tu joues 3 cartes ou moins'], aurora: ['Aurore', '×1,5 Halo par couleur différente qui marque'], ace: ['Polaris', 'Les As donnent ×1,5 Halo'],
      nova: ['Étincelle nova', '+20 Lumière et +2 Halo'], odd: ['Orbite impaire', 'A, 9, 7, 5 et 3 donnent +25 Lumière'], even: ['Quille paire', '10, 8, 6, 4 et 2 donnent +4 Halo'],
      tri: ['Triangulum', '+12 Halo si la main contient un Trio'], longarc: ['Grand Arc', '+100 Lumière si la main est un Arc'], bloom: ['Fleur de nébuleuse', '+80 Lumière si la main est un Amas'],
      first: ['Première lueur', 'Les As donnent +20 Lumière et +4 Halo'], steady: ['Halo constant', '+2 Halo par carte restant en main'], deep: ['Champ profond', '+2 Lumière par carte restant dans le paquet'],
      opening: ['Lever de rideau', '+15 Halo à la première Visée de la nuit'], mine: ['Mine de comète', '+1 Poussière par Nuage restant en fin de nuit'], snow: ['Boule de neige', 'Gagne +6 Lumière à chaque Nuage utilisé'],
      empty: ['Ciel vide', '+5 Halo par emplacement de Comète vide'], engine: ['Moteur stellaire', '+1 Halo par tranche de 3 Poussière'], accrete: ['Accrétion', 'Gagne +1 Halo à chaque Visée jouée'],
      queen: ['Reine de lune', 'Les Dames donnent ×1,5 Halo'], kingdom: ['Royaume gardé', 'Chaque Roi gardé en main donne ×1,5 Halo'], lastlight: ['Dernière lueur', '×3 Halo à la dernière Visée de la nuit'],
      sunpair: ['Soleils jumeaux', '×2 Halo si la main contient un Binaire'], wax: ['Comète de cire', 'Les cartes scellées marquent deux fois'], royalecho: ['Écho royal', 'V, D et R marquent deux fois'],
      lowtide: ['Marée basse', '2, 3, 4 et 5 marquent deux fois'], four: ['Quatre coins', 'Arcs et Amas possibles avec 4 cartes'], smear: ['Étoile floue', 'Soleil et Étoile = une couleur, Lune et Nébuleuse aussi'],
      bank: ['Banque stellaire', 'Les intérêts montent jusqu\'à +5 au lieu de +3'], astro: ['Astrologue', 'Un Atlas au hasard après chaque nuit (si place)'], holo: ['Hologlace', 'Gagne +2 Halo par carte ajoutée au paquet'],
      trinary: ['Trinaire', '×3 Halo si la main contient un Trio'], tetrad: ['Tétrade', '×4 Halo si la main contient un Quatuor'], spectrum: ['Spectre', '×3 Halo si les quatre couleurs marquent'],
      gravity: ['Puits gravitationnel', 'Gagne ×0,25 Halo par niveau de Télescope gagné'], horizon: ['Horizon des événements', 'À la dernière Visée, chaque carte qui marque marque deux fois']
    },
    CHARTS: {
      forge: ['La Forge', 'Rends jusqu\'à 2 étoiles choisies Brillantes'], flame: ['La Flamme', 'Donne Éruption à jusqu\'à 2 étoiles choisies'], pulse: ['Le Pouls', 'Transforme 1 étoile choisie en Pulsar'],
      hoard: ['Le Trésor', 'Rends jusqu\'à 2 étoiles choisies Dorées'], anvil: ['L\'Enclume', 'Donne Cœur de fer à 1 étoile choisie'], prism: ['Le Prisme', 'Donne Prisme à jusqu\'à 2 étoiles choisies'],
      dawn: ['L\'Aube', 'Change jusqu\'à 3 étoiles choisies en Soleil'], tide: ['La Marée', 'Change jusqu\'à 3 étoiles choisies en Lune'], spark: ['L\'Étincelle', 'Change jusqu\'à 3 étoiles choisies en Étoile'],
      veil: ['Le Voile', 'Change jusqu\'à 3 étoiles choisies en Nébuleuse'], rise: ['L\'Essor', 'Monte jusqu\'à 2 étoiles choisies d\'un rang'], cull: ['Le Tri', 'Détruis jusqu\'à 2 étoiles choisies'],
      mirror: ['Le Miroir', 'Choisis-en 2 : la première touchée copie la seconde'], purse: ['La Bourse', 'Double ta Poussière (jusqu\'à +20)'], seer: ['Le Devin', 'Monte d\'un niveau ta constellation la plus jouée'],
      gift: ['Le Cadeau', 'Crée une Comète au hasard (si place)'], gleam: ['La Lueur', '1 chance sur 3 de donner une édition à une Comète']
    },
    PACKS: { star: ['Pack Étoile', 'Choisis 1 étoile améliorée sur 3 pour ton paquet'], chart: ['Pack Atlas', 'Choisis 1 Atlas sur 3 à garder'], scope: ['Pack Lunette', 'Choisis 1 constellation sur 3 à monter de niveau'] },
    ECLIPSES: {
      shadow_sun: ['Ombre du Soleil', 'Les Soleils sont éclipsés'], shadow_moon: ['Ombre de la Lune', 'Les Lunes sont éclipsées'], narrow: ['Ciel étroit', 'Une carte de moins en main'],
      storm: ['Front orageux', 'Aucun Nuage cette nuit'], faceless: ['Nuit sans visage', 'V, D et R sont éclipsés'], dim: ['Horizon terne', 'Étoile seule et Binaire marquent moitié moins'],
      greed: ['Trou noir', 'Objectif 50 % plus haut'], shadow_star: ['Ombre de l\'Étoile', 'Les Étoiles sont éclipsées'], shadow_neb: ['Ombre de la Nébuleuse', 'Les Nébuleuses sont éclipsées'],
      thin: ['Air raréfié', 'Une Visée de moins cette nuit'], silence: ['Silence des comètes', 'Tes Comètes ne font rien cette nuit'], ebb: ['Reflux', 'Les cartes de 2 à 5 sont éclipsées'],
      lens: ['Lentille serrée', '4 cartes au plus par main'], entropy: ['Entropie', 'Les constellations jouent au niveau 1'], pale: ['Nuit pâle', 'Le Halo de base de chaque main est divisé par deux'],
      blind: ['Départ aveugle', 'Ta première Visée ne marque rien'], starve: ['Ciel affamé', 'Perds 1 Poussière à chaque Visée'], dull: ['Ciel morne', 'Les améliorations d\'étoiles ne font rien'],
      fullsky: ['Ciel plein', 'Tu dois jouer exactement 5 cartes'], repeat: ['Étoiles fixes', 'Une constellation déjà jouée cette nuit ne marque rien']
    },
    DECKS: {
      classic: ['Ciel classique', 'Les 52 étoiles standard. Aucune surprise.'], lantern: ['Paquet Lanterne', '+1 Visée chaque nuit'], twilight: ['Paquet Crépuscule', '+1 Nuage chaque nuit'],
      golden: ['Paquet doré', 'Commence avec 12 Poussières au lieu de 4', 'Joue 2 parties'], dual: ['Ciel double', 'Seulement Soleils et Lunes, mais 1 carte de moins en main', 'Atteins le secteur 3'],
      gilt: ['Paquet orné', '8 étoiles au hasard commencent améliorées', 'Atteins le secteur 4'], chartist: ['Paquet Cartographe', '+1 emplacement d\'Atlas. Commence avec La Forge et L\'Essor', 'Atteins le secteur 5'],
      wide: ['Ciel large', '+1 emplacement de Comète et +1 carte en main', 'Cartographie tout un ciel (gagne une partie)']
    },
    HEROES: {
      astra: ['Astra', 'la Navigatrice', '+1 Nuage chaque nuit'], orion: ['Orion', 'le Chasseur', 'Binaire et Double binaire niv. 3'],
      lyra: ['Lyra', 'la Barde', '+1 carte en main', 'Joue 1 partie'], vega: ['Vega', 'la Marchande', 'Relances -2, +5 Poussière', 'Atteins le secteur 2'],
      sirius: ['Sirius', 'le Guetteur', '+1 Visée chaque nuit', 'Atteins le secteur 4'], nova: ['Nova', 'l\'Alchimiste', '+1 place de Comète, 1 Comète offerte', 'Gagne une partie']
    },
    INSTRUMENTS: {
      lens: ['Lentille large', '+1 carte en main'], tripod: ['Trépied stable', '+1 Visée chaque nuit'], fan: ['Souffleur', '+1 Nuage chaque nuit'], rack: ['Support à comètes', '+1 emplacement de Comète'],
      ledger: ['Registre stellaire', 'Plafond d\'intérêts +5'], coupon: ['Coupon chanceux', 'Relances 2 moins chères'], satchel: ['Sacoche d\'atlas', '+1 emplacement d\'Atlas'], mirror: ['Miroir prisme', 'Éditions 3× plus fréquentes en boutique']
    },
    STAKES: [['Ciel clair', 'Le jeu normal'], ['Ciel brumeux', 'Objectifs +25 %'], ['Ciel venteux', 'Le Crépuscule ne rapporte rien'], ['Ciel orageux', 'Les Comètes coûtent 1 de plus'], ['Lune de sang', '1 Nuage de moins chaque nuit'], ['Trou noir', 'Objectifs +60 % au total']],
    TAGS: {
      dust: ['Poussière', '+12 Poussière'], level: ['Télescope', '2 niveaux au hasard'], chart: ['Atlas', 'Un Atlas gratuit'],
      star: ['Étoiles', '2 étoiles améliorées'], comet: ['Comète', 'Une Comète gratuite'], invest: ['Placement', '+1 par 3 Poussière (max 15)']
    },
    nightNames: ['Crépuscule', 'Minuit', 'Éclipse']
  };
  // ---- v0.17 French content ----
  const MORE_FR = {
    ENHANCEMENTS: { crystal: ['Cristal', '×2 Halo quand elle marque. 1 chance sur 4 de se briser'], meteor: ['Météorite', '+50 Lumière. Marque toujours, sans rang ni couleur'], ember: ['Braise', '+2 Halo par Visée déjà jouée cette nuit'] },
    SEALS: { nova: ['Sceau nova', '+2 Poussière quand tu la chasses d\'un Nuage'] },
    PACKS: { wonder: ['Pack Merveille', 'Choisis 1 Merveille sur 2 : des cartes rares à double tranchant'] },
    COMETS: {
      sunflare: ['Éruption solaire', 'Les Soleils donnent +30 Lumière'], moonbeam: ['Rayon de lune', 'Les Lunes donnent +30 Lumière'], starlit: ['Étoilé', 'Les Étoiles donnent +30 Lumière'], nebdust: ['Poudre de nébuleuse', 'Les Nébuleuses donnent +30 Lumière'],
      helios: ['Hélios', 'Les Soleils donnent ×1,25 Halo'], selene: ['Séléné', 'Les Lunes donnent ×1,25 Halo'], zenith: ['Zénith', 'Les Étoiles donnent ×1,25 Halo'], nyx: ['Nyx', 'Les Nébuleuses donnent ×1,25 Halo'],
      dayguard: ['Garde du jour', 'Chaque Soleil gardé en main donne +3 Halo'], nightguard: ['Garde de nuit', 'Chaque Lune gardée en main donne +3 Halo'], skyguard: ['Garde du ciel', 'Chaque Étoile gardée en main donne +3 Halo'], mistguard: ['Garde des brumes', 'Chaque Nébuleuse gardée en main donne +3 Halo'],
      deuce: ['Étincelle double', 'Les 2 donnent ×1,5 Halo'], seven: ['Septième ciel', 'Les 7 donnent +7 Halo'], ten: ['Decima', 'Les 10 donnent +10 Lumière et +4 Halo'], jack: ['Valet de givre', 'Les Valets donnent +6 Halo'],
      king: ['Roi Soleil', 'Les Rois donnent ×1,5 Halo'], aceheld: ['As caché', 'Chaque As gardé en main donne +8 Halo'], fib: ['Spirale d\'or', 'A, 2, 3, 5 et 8 donnent +8 Halo'], primes: ['Orbite première', '2, 3, 5 et 7 donnent +20 Lumière et +2 Halo'],
      plain: ['Ciel simple', 'Les cartes de 2 à 10 donnent +2 Halo'], faceheld: ['Garde royale', 'Chaque V, D ou R gardé en main donne +3 Halo'], facex: ['Décret royal', 'V, D et R donnent ×1,25 Halo'], lowx: ['Outsider', 'Les cartes de 2 à 6 donnent ×1,2 Halo'],
      twinlight: ['Feux jumeaux', '+60 Lumière si la main contient un Double binaire'], binlight: ['Étoile double', '+50 Lumière si la main contient un Binaire'], trilight: ['Triade', '+80 Lumière si la main contient un Trio'],
      quadglow: ['Quadrastre', '+20 Halo si la main contient un Quatuor'], quadlight: ['Ciel carré', '+150 Lumière si la main contient un Quatuor'], orbitg: ['Orbital', '+15 Halo si la main est une Orbite'],
      orbitx: ['Orbite parfaite', '×2,5 Halo si la main est une Orbite'], twinx: ['Pulsar binaire', '×2 Halo si la main contient un Double binaire'], arcx: ['Lumière d\'arc', '×2,5 Halo si la main est un Arc'],
      flushx: ['Cœur d\'amas', '×2 Halo si la main est un Amas'], novax: ['Hypernova', '×4 Halo si la main est une Supernova'], loner: ['Loup solitaire', '×3 Halo si la main est une Étoile seule'],
      lonel: ['Solitude', '+100 Lumière si la main est une Étoile seule'], bigbang: ['Big Bang', '+40 Halo si la main est une Supernova'], rainbow: ['Arc-en-ciel', '+15 Halo si la main est un Arc ou un Amas'],
      five: ['Main pleine', '×1,5 Halo si tu joues 5 cartes'], single: ['Tête d\'épingle', '+20 Halo si tu joues une seule carte'], duo: ['Duo', '+10 Halo si tu joues exactement 2 cartes'],
      noclouds: ['Nuit claire', '×2 Halo quand il ne te reste aucun Nuage'], stormchase: ['Chasseur d\'orage', '+4 Halo par Nuage utilisé cette nuit'], rich: ['Ciel riche', '+2 Lumière par Poussière détenue'],
      poor: ['Humble étoile', '+12 Halo si tu as 5 Poussières ou moins'], fat: ['Paquet plein', '×1,5 Halo si ton paquet a 52 étoiles ou plus'], lean: ['Paquet maigre', '+3 Halo par étoile en dessous de 52'],
      heavy: ['Main lourde', '+10 Lumière par carte restant en main'], midoil: ['Veille de minuit', '×1,5 Halo pendant les nuits Minuit'], dusksong: ['Chant du soir', '+10 Halo pendant les Crépuscules'],
      corona: ['Couronne', '×2 Halo pendant les Éclipses'], distant: ['Lumière lointaine', '+2 Halo par secteur atteint'], choir: ['Chœur de comètes', '+3 Halo par Comète possédée'],
      mono: ['Monochrome', '×2 Halo si toutes les cartes jouées ont la même couleur'], kaleido: ['Kaléidoscope', '+4 Halo par couleur parmi les cartes jouées'], sorted: ['Ciel trié', '+40 Lumière si tu joues de la plus basse à la plus haute'],
      second: ['Seconde vue', '×1,5 Halo à la deuxième Visée de la nuit'], encore: ['Bis', '+15 Halo si cette constellation a déjà été jouée cette nuit'], fresh: ['Œil neuf', '+8 Halo si cette constellation est nouvelle cette nuit'],
      carto: ['Cartographe', '+3 Halo par niveau de la constellation jouée'], grinder: ['Polisseur', '+15 Lumière par niveau de la constellation jouée'], grandatlas: ['Grand atlas', '+1 Halo par niveau de Télescope gagné'],
      lastecho: ['Dernier écho', 'La dernière carte qui marque compte deux fois'], aceecho: ['Écho des As', 'Les As marquent deux fois'], midecho: ['Écho du milieu', '6, 7, 8 et 9 marquent deux fois'],
      forgeecho: ['Écho de forge', 'Les étoiles améliorées marquent deux fois'], pairecho: ['Écho binaire', 'Si la main est un Binaire, les deux cartes marquent deux fois'], triple: ['Triple écho', 'La première carte qui marque compte 3 fois'],
      tithe: ['Dîme dorée', '+1 Poussière par Comète possédée chaque nuit'], sectorpay: ['Solde de secteur', '+ le numéro du secteur en Poussière chaque nuit'], bounty: ['Prime', '+8 Poussière après chaque Éclipse'],
      piggy: ['Tirelire', '+4 Poussière si tu en as 20 ou plus'], swift: ['Étoile rapide', '+2 Poussière par Visée restante'], collector: ['Collectionneur', '+1 Poussière par tranche de 10 étoiles du paquet'],
      treasury: ['Trésorerie', '+2 Poussière par V, D ou R restant en main'], fullmoon: ['Pleine lune', '+6 Poussière si tu réussis une nuit en une Visée'],
      beacon: ['Phare', 'Gagne +2 Halo par nuit réussie'], archive: ['Archives stellaires', 'Gagne +15 Lumière par nuit réussie'], scrap: ['Ferraille stellaire', 'Gagne +3 Halo par étoile détruite'],
      reader: ['Lecteur d\'atlas', 'Gagne +2 Halo par Atlas utilisé'], gambler: ['Joueur', 'Gagne +1 Halo par relance'], salvage: ['Récupérateur', 'Gagne ×0,25 Halo par Comète vendue'],
      wander: ['Vagabond', 'Gagne +4 Halo par nuit passée'], mule: ['Mule', 'Gagne +10 Lumière par pack ouvert'], riptide: ['Contre-courant', 'Gagne +1 Halo à chaque Nuage'],
      massive: ['Supermassif', 'Gagne ×0,05 Halo par Visée jouée'], shower: ['Pluie de météores', 'Chaque carte jouée marque'], masq: ['Mascarade', 'Chaque étoile compte comme V, D ou R pour les Comètes'],
      freeroll: ['Bonne étoile', 'La première relance de chaque Observatoire est gratuite'], juggler: ['Jongleur', '+1 carte en main'], drifter: ['Dériveur', '+1 Nuage chaque nuit'],
      nightwatch: ['Veilleur', '+1 Visée chaque nuit'], prismx: ['Comète prisme', 'Les étoiles Prisme donnent ×2 Halo']
    },
    CHARTS: {
      crystal: ['Le Cristal', 'Rends 1 étoile choisie Cristal'], meteor: ['Le Météore', 'Change jusqu\'à 2 étoiles choisies en Météorites'], hearth: ['Le Foyer', 'Donne Braise à jusqu\'à 2 étoiles choisies'],
      twinseal: ['Les Jumeaux', 'Pose un Sceau jumeau sur 1 étoile choisie'], coinseal: ['La Pièce', 'Pose un Sceau d\'or sur 1 étoile choisie'], scroll: ['Le Parchemin', 'Pose un Sceau d\'atlas sur 1 étoile choisie'],
      fall: ['La Chute', 'Baisse jusqu\'à 2 étoiles choisies d\'un rang'], lantern: ['La Lanterne', 'Rends 1 étoile choisie Miroitante'], scales: ['La Balance', 'Gagne la valeur de revente de tes Comètes (max 30)'],
      wanderer: ['Le Voyageur', 'Copie le dernier Atlas utilisé'], emperor: ['L\'Empereur', 'Crée 2 Atlas au hasard (si place)'], oracle: ['L\'Oracle', 'Crée 2 Cartes célestes au hasard (si place)'],
      aura: ['Aura', 'Donne une édition au hasard à 1 étoile choisie'], wraith: ['Spectre', 'Crée une Comète rare. Ta Poussière tombe à 0'], sigil: ['Sigil', 'Change toutes tes étoiles en main en une couleur au hasard'],
      ouija: ['Ouija', 'Change toutes tes étoiles en main en un rang au hasard. -1 carte en main'], ecto: ['Ectoplasme', 'Rends une Comète au hasard Vide. -1 carte en main'],
      immolate: ['Immolation', 'Détruis 5 étoiles au hasard en main. +20 Poussière'], hex: ['Maléfice', 'Rends une Comète au hasard Prismatique. Détruis les autres'],
      incant: ['Incantation', 'Détruis 1 étoile choisie. Ajoute 4 étoiles chiffrées améliorées'], familiar: ['Familier', 'Détruis 1 étoile choisie. Ajoute 3 V, D ou R améliorés'],
      grim: ['Faucheuse', 'Détruis 1 étoile choisie. Ajoute 2 As améliorés'], singularity: ['Singularité', 'Monte toutes les constellations d\'un niveau'], cryptid: ['Cryptide', 'Ajoute 2 copies d\'1 étoile choisie à ton paquet']
    },
    ECLIPSES: {
      mirage: ['Mirage', 'Les cartes de 6 à 10 sont éclipsées'], heist: ['Vol de couronne', 'Les As sont éclipsés'], heavy: ['Ciel lourd', 'Deux cartes de moins en main'],
      longnight: ['Longue nuit', 'Objectif doublé'], drought: ['Sécheresse', 'Un seul Nuage cette nuit'], tax: ['Taxe des nuages', 'Perds 2 Poussières par Nuage'],
      crowd: ['Ciel bondé', 'Joue au moins 3 cartes'], halflight: ['Lumière faible', 'La Lumière de base de chaque main est divisée par deux'], cold: ['Queue froide', 'Ta Comète la plus à gauche ne fait rien'],
      hollow: ['Main creuse', 'Les étoiles gardées en main ne font rien'], flint: ['Silex', 'Lumière et Halo de base divisés par deux'], dimarc: ['Ciel tordu', 'Arc et Amas marquent moitié moins'],
      vessel: ['Vase violet', 'Objectif 2,5 fois plus haut']
    },
    DECKS: {
      bare: ['Ciel nu', 'Ni V, ni D, ni R : 40 étoiles', 'Joue 3 parties'], chaos: ['Paquet Chaos', 'Chaque étoile a un rang et une couleur au hasard', 'Atteins le secteur 2'],
      spirit: ['Paquet Esprit', 'Commence avec une Merveille au hasard', 'Atteins le secteur 3'], merchant: ['Paquet Marchand', 'Relances -2. Comètes 1 de moins', 'Joue 5 parties'],
      zodiac: ['Paquet Zodiaque', 'Toutes les constellations au niveau 2, mais 1 Nuage de moins', 'Atteins le secteur 6'], painted: ['Paquet peint', '+2 cartes en main, mais 1 place de Comète de moins', 'Atteins le secteur 7'],
      voiddeck: ['Paquet du Vide', '+2 places de Comète, mais 1 Visée de moins', 'Gagne 2 parties']
    },
    STAKES: [['Ciel cendré', 'Les packs coûtent 1 de plus'], ['Ciel du Vide', '1 carte de moins en main']],
    INSTRUMENTS: {
      lens2: ['Grande lentille', '+1 carte en main en plus'], tripod2: ['Monture stellaire', '+1 Visée de plus chaque nuit'], fan2: ['Souffleur d\'orage', '+1 Nuage de plus chaque nuit'],
      rack2: ['Coffre à comètes', '+1 place de Comète en plus'], ledger2: ['Trésor stellaire', 'Plafond d\'intérêts +5 encore'], coupon2: ['Coupon doré', 'Relances encore 2 moins chères'],
      satchel2: ['Malle d\'atlas', '+1 place d\'Atlas en plus'], mirror2: ['Réseau prismatique', 'Éditions de Comète encore plus fréquentes'], scanner: ['Scanner céleste', '+1 Comète en vente dans chaque Observatoire'],
      clearance: ['Soldes', 'Les Comètes coûtent 1 de moins'], clearance2: ['Liquidation', 'Les Comètes coûtent encore 1 de moins'], packdeal: ['Bon plan', 'Les packs coûtent 1 de moins'],
      packdeal2: ['Gros lot', 'Les packs coûtent encore 1 de moins'], dome: ['Dôme stellaire', 'Le Télescope coûte 2 de moins'], dome2: ['Grand dôme', 'Le Télescope donne 2 niveaux'],
      seedbank: ['Banque de graines', '+1 Poussière par Visée restante'], seedbank2: ['Coffre à graines', '+1 Poussière de plus par Visée restante'], ward: ['Garde d\'éclipse', 'Objectifs d\'Éclipse 15 % plus bas'],
      ward2: ['Bouclier d\'éclipse', 'Objectifs d\'Éclipse encore 15 % plus bas'], filter: ['Filtre de rareté', 'Comètes rares deux fois plus fréquentes'], course: ['Cap tracé', 'Les packs offrent 1 choix de plus'],
      magnet: ['Aimant à poussière', '+3 Poussière après chaque nuit'], vault: ['Coffre stellaire', 'Intérêts par tranche de 4 au lieu de 5']
    },
    TAGS: {
      rare: ['Rare', 'Une Comète rare gratuite'], tshimmer: ['Miroitant', 'Une Comète devient Miroitante'], tradiant: ['Radieux', 'Une Comète devient Radieuse'], tprism: ['Prismatique', 'Une Comète devient Prismatique'],
      tvoid: ['Vide', 'Une Comète devient Vide'], wonder: ['Merveille', 'Une Merveille gratuite'], map: ['Carte', 'Une Carte céleste gratuite'], double: ['Double', 'Le prochain bonus compte deux fois'],
      juggle: ['Jonglage', '+3 cartes en main la nuit suivante'], eclreroll: ['Relance', 'Change l\'Éclipse de ce secteur'], windfall: ['Aubaine', 'Double ta Poussière (max +25)'],
      handy: ['Habile', '+1 par Visée jouée (max 25)'], cloudy: ['Nuageux', '+1 par Nuage utilisé (max 25)'], meteor: ['Météore', 'Ta constellation favorite +2 niveaux'],
      orbital: ['Orbital', 'Une constellation au hasard +3 niveaux'], topup: ['Recharge', 'Jusqu\'à 2 Comètes communes'], speed: ['Vitesse', '+4 par nuit passée']
    }
  };
  for (const k of Object.keys(MORE_FR)) {
    if (k === 'STAKES') DATA_FR.STAKES = DATA_FR.STAKES.concat(MORE_FR.STAKES);
    else DATA_FR[k] = Object.assign({}, DATA_FR[k] || {}, MORE_FR[k]);
  }
  DATA_FR.CHALLENGES = {
    omelette: ['Nid vide', 'Aucune Comète en vente. Dépense ta Poussière ailleurs'], city: ['Ciel solitaire', 'Seule l\'Étoile seule marque. Elle commence au niveau 6'],
    rich: ['L\'argent parle', 'Commence avec Moteur stellaire et Banque stellaire. Pas de gain de nuit'], tiny: ['Petit ciel', '5 cartes en main, mais +2 Visées'],
    blind: ['Banc de brume', 'Jamais de Nuages'], faces: ['Cour royale', 'Ton paquet n\'a que des V, D, R et As'], mono: ['Une couleur', 'Toutes les étoiles sont des Soleils'],
    jokerless: ['Télescope nu', '2 places de Comète. Les Télescopes donnent 2 niveaux'], hoarder: ['Accumulateur', 'Aucune relance. +1 place de Comète'],
    gamble: ['Merveilles folles', 'Commence avec 2 Merveilles. Seulement des Packs Merveille'], speedrun: ['Heure de pointe', '2 Visées par nuit, +3 Nuages'],
    stone: ['Rocher', '12 étoiles commencent en Météorites'], crystal: ['Ciel de verre', 'Toutes les étoiles sont en Cristal. Gare à la casse'],
    instrument: ['Boîte à outils', 'Commence avec 4 Instruments, mais Comètes 3 de plus'], eclipse: ['Saison des éclipses', 'Chaque nuit est une Éclipse'],
    echo: ['Chambre d\'écho', 'Commence avec Écho, Dernier écho et Écho royal. 4 places'], poor: ['Petit budget', 'Commence à 0 Poussière. Intérêts tous les 3'],
    packed: ['Ciel bondé', '+26 étoiles au hasard dans ton paquet'], lean: ['Paquet fin', 'Seulement 26 étoiles, du 8 à l\'As'], gauntlet: ['L\'épreuve', 'Objectifs +50 %. Commence avec une Comète rare']
  };
  DATA_FR.ACHIEVEMENTS = {
    first: ['Première lueur', 'Termine ta première partie'], s3: ['Astronome', 'Atteins le secteur 3'], s6: ['Espace lointain', 'Atteins le secteur 6'], win: ['Ciel cartographié', 'Gagne une partie'],
    win5: ['Cartographe', 'Gagne 5 parties'], stake3: ['Chevaucheur d\'orage', 'Débloque le Ciel orageux'], stake7: ['Vers le Vide', 'Débloque le Ciel du Vide'], end12: ['Nuit sans fin', 'Atteins le secteur 12 en Infini'],
    h1e4: ['Idée lumineuse', 'Marque 10 000 en une main'], h1e5: ['Supernova', 'Marque 100 000 en une main'], h1e6: ['Big Bang', 'Marque 1 000 000 en une main'], h1e8: ['Singularité', 'Marque 100 000 000 en une main'],
    c25: ['Guetteur de comètes', 'Découvre 25 Comètes'], c75: ['Chasseur de comètes', 'Découvre 75 Comètes'], c143: ['Maître des comètes', 'Découvre toutes les Comètes'],
    ch25: ['Liseur d\'atlas', 'Découvre 25 cartes à usage unique'], chall: ['Toutes les cartes', 'Découvre toutes les cartes à usage unique'], e20: ['Chasseur d\'éclipses', 'Affronte 20 Éclipses différentes'],
    eall: ['Totalité', 'Affronte toutes les Éclipses'], decks: ['Collectionneur', 'Débloque tous les paquets'], heroes: ['Équipage complet', 'Gagne avec 3 héros différents'], deckw: ['Polyvalent', 'Gagne avec 3 paquets différents'],
    chal1: ['Téméraire', 'Réussis un Défi'], chal5: ['Gladiateur', 'Réussis 5 Défis'], chal20: ['Légende', 'Réussis tous les Défis'], daily3: ['Habitude', 'Joue au Ciel du jour 3 jours de suite'],
    daily7: ['Dévotion', 'Joue au Ciel du jour 7 jours de suite'], runs25: ['Habitué', 'Joue 25 parties'], rich: ['Magot', 'Détiens 100 Poussières d\'un coup'], nova: ['Ciel parfait', 'Joue une Supernova'],
    all9: ['Atlas stellaire', 'Joue les 9 constellations'], skip5: ['Sauteur', 'Passe 5 nuits dans une partie']
  };
  function applyData(D) {
    if (!FR || !D) return;
    const F = DATA_FR;
    D.SUITS.forEach(s => { s.name = F.SUITS[s.id] || s.name; });
    const byId = (arr, map, set) => arr.forEach(o => { const t = map[o.id]; if (t) set(o, t); });
    byId(D.CONSTELLATIONS, F.CONSTELLATIONS, (o, t) => { o.name = t[0]; o.desc = t[1]; });
    for (const [k, t] of Object.entries(F.ENHANCEMENTS)) if (D.ENHANCEMENTS[k]) { D.ENHANCEMENTS[k].name = t[0]; D.ENHANCEMENTS[k].text = t[1]; }
    for (const [k, t] of Object.entries(F.EDITIONS)) if (D.EDITIONS[k]) { D.EDITIONS[k].name = t[0]; D.EDITIONS[k].text = t[1]; }
    for (const [k, t] of Object.entries(F.SEALS)) if (D.SEALS[k]) { D.SEALS[k].name = t[0]; D.SEALS[k].text = t[1]; }
    for (const [k, t] of Object.entries(F.PACKS)) if (D.PACKS[k]) { D.PACKS[k].name = t[0]; D.PACKS[k].text = t[1]; }
    byId(D.COMETS, F.COMETS, (o, t) => { o.name = t[0]; o.text = t[1]; });
    byId(D.CHARTS, F.CHARTS, (o, t) => { o.name = t[0]; o.text = t[1]; });
    D.CHARTS.forEach(o => { if (o.kind === 'map') { const c = D.CONSTELLATIONS.find(x => x.id === o.con); o.name = 'Carte : ' + c.name; o.text = 'Monte ' + c.name + ' d\'un niveau'; } });
    byId(D.ECLIPSES, F.ECLIPSES, (o, t) => { o.name = t[0]; o.text = t[1]; });
    byId(D.DECKS, F.DECKS, (o, t) => { o.name = t[0]; o.text = t[1]; if (o.unlock && t[2]) o.unlock = Object.assign({}, o.unlock, { text: t[2] }); });
    byId(D.HEROES || [], F.HEROES, (o, t) => { o.name = t[0]; o.role = t[1]; o.text = t[2]; if (o.unlock && t[3]) o.unlock = Object.assign({}, o.unlock, { text: t[3] }); });
    byId(D.INSTRUMENTS || [], F.INSTRUMENTS, (o, t) => { o.name = t[0]; o.text = t[1]; });
    byId(D.TAGS || [], F.TAGS, (o, t) => { o.name = t[0]; o.text = t[1]; });
    byId(D.CHALLENGES || [], F.CHALLENGES, (o, t) => { o.name = t[0]; o.text = t[1]; });
    byId(D.ACHIEVEMENTS || [], F.ACHIEVEMENTS, (o, t) => { o.name = t[0]; o.text = t[1]; });
    (D.STAKES || []).forEach((o, i) => { const t = F.STAKES[i]; if (t) { o.name = t[0]; o.text = t[1]; } });
    D.CONFIG.nightNames = F.nightNames.slice();
    D.RANK_LABEL[11] = 'V'; D.RANK_LABEL[12] = 'D'; D.RANK_LABEL[13] = 'R';
  }
  applyData(root.SC_DATA);

  // ---------------- UI phrases ----------------
  const PH = {
    'Continue': 'Continuer', 'Play': 'Jouer', 'New Run': 'Nouvelle partie', 'Daily Sky': 'Ciel du jour', 'Rules': 'Règles', 'Settings': 'Réglages', 'Play a seed': 'Jouer une graine',
    'a cosmic roguelike deckbuilder': 'un deckbuilder roguelike cosmique', 'by': 'par',
    'Sector': 'Secteur', 'Stardust': 'Poussière', 'Seed': 'Graine', 'Score at least': 'Score minimum', 'Round score': 'Score', 'Sightings': 'Visées', 'Clouds': 'Nuages',
    'Sight': 'Viser', 'Cloud': 'Nuage', 'Sort': 'Trier', 'Rank': 'Rang', 'Suit': 'Couleur', 'Hint': 'Indice', 'Charts': 'Atlas', 'Comets': 'Comètes',
    'Next': 'Nuit', 'Night': 'suivante', 'Reroll': 'Relancer', 'Got it': 'Compris', 'Main Menu': 'Menu', 'Main menu': 'Menu principal', 'Retry this seed': 'Rejouer cette graine',
    'The sky goes dark': 'Le ciel s\'assombrit', 'Tap a comet above to sell or reorder it. Hold a star in a night to inspect it.': 'Touche une comète pour la vendre ou la déplacer. Maintiens une étoile pour l\'examiner.',
    'Select': 'Choisir', 'Charted': 'Fait', 'Upcoming': 'À venir', 'Charted!': 'Réussi !', 'Start': 'Lancer', 'Start run': 'Lancer la partie',
    'Choose a hero': 'Choisis un héros', 'Choose a deck': 'Choisis un paquet', 'Sky': 'Ciel', 'Back': 'Retour', 'Use': 'Utiliser', 'Discard Chart': 'Jeter l\'Atlas',
    'Your deck': 'Ton paquet', 'Constellation': 'Constellation', 'Light': 'Lumière', 'Glow': 'Halo', 'Lv': 'Niv', 'Constellations': 'Constellations',
    'Sound effects': 'Effets sonores', 'Music': 'Musique', 'On': 'Oui', 'Off': 'Non', 'Replay tutorial': 'Revoir le tutoriel', 'Replay intro': 'Revoir l\'intro',
    'Tutorial on for your next run': 'Tutoriel activé pour ta prochaine partie', 'Paused': 'Pause', 'Abandon run': 'Abandonner', 'Abandon this run?': 'Abandonner cette partie ?',
    'Language': 'Langue', 'Night reward': 'Gain de la nuit', 'Gilded stars held': 'Étoiles dorées gardées', 'Interest': 'Intérêts', 'Chart Seal': 'Sceau d\'atlas', 'Astrologer': 'Astrologue',
    'Cash out': 'Total', 'Cash Out': 'Encaisser', 'Scored': 'Score', 'Pick one': 'Choisis-en une', 'Take': 'Prendre', 'Skip': 'Passer', 'Opened': 'Ouvert',
    'Comets fire left to right.': 'Les Comètes agissent de gauche à droite.', '◀ Move': '◀ Déplacer', 'Move ▶': 'Déplacer ▶', 'Lasts the whole run': 'Dure toute la partie',
    'Instrument sold': 'Instrument vendu', 'Sold out. Reroll for more.': 'Épuisé. Relance pour en voir d\'autres.', 'Keep going: Endless ∞': 'Continuer : Infini ∞',
    'Endless sky: targets keep growing. How far can you go?': 'Ciel infini : les objectifs grandissent sans fin. Jusqu\'où iras-tu ?',
    'Sky Charted!': 'Ciel cartographié !', 'So close!': 'Si près !', 'Game Over': 'Partie terminée', 'Every Eclipse cleared. Keep going in Endless, or try a harder sky.': 'Toutes les Éclipses vaincues. Continue en Infini, ou tente un ciel plus dur.',
    'Best hand': 'Meilleure main', 'Top constellation': 'Constellation favorite', 'Hands sighted': 'Mains jouées', 'Again!': 'Encore !', 'STELLAR!': 'STELLAIRE !',
    'Brilliant!': 'Brillant !', 'Great!': 'Super !', 'Nice!': 'Bien !', 'Eclipsed': 'Éclipsée', 'Blind Start': 'Départ aveugle', 'Already charted': 'Déjà jouée', 'Suits changed': 'Couleurs changées', 'Ranks raised': 'Rangs montés',
    'Tap your highest star.': 'Touche ton étoile la plus haute.', 'Same seed, same sky. Share one and compare scores.': 'Même graine, même ciel. Partage-la et comparez vos scores.',
    'Use it during a night, on stars in your hand': 'À utiliser pendant une nuit, sur des étoiles en main', 'Deselect your stars first': 'Désélectionne d\'abord tes étoiles',
    'No room for a Comet': 'Pas de place pour une Comète', 'No Comet to gleam': 'Aucune Comète à faire briller',
    'not enough stardust': 'Pas assez de Poussière', 'comet slots full': 'Emplacements de Comète pleins', 'chart slots full': 'Emplacements d\'Atlas pleins', 'sold out': 'Épuisé',
    'no clouds left': 'Plus de Nuages', 'cannot skip an Eclipse': 'Impossible de passer une Éclipse', 'not for sale': 'Pas à vendre', 'none for sale': 'Rien à vendre',
    'discard 1 to 5 cards': 'Choisis 1 à 5 cartes', 'cannot play': 'Impossible de jouer', 'card not in hand': 'Carte absente de la main', 'not owned': 'Non possédée', 'bad choice': 'Choix invalide',
    'Instrument': 'Instrument', 'Telescope': 'Télescope',
    'A Crystal star shattered': 'Une étoile Cristal s\'est brisée', 'Ranks lowered': 'Rangs baissés', 'Ranks changed': 'Rangs changés', 'Every constellation leveled up': 'Toutes les constellations montent d\'un niveau',
    'Challenges': 'Défis', 'Collection': 'Collection', 'Cards': 'Cartes', 'Eclipses': 'Éclipses', 'Trophies': 'Trophées', 'Achievement': 'Succès', 'Not faced yet': 'Pas encore affrontée',
    'Fixed rules, one goal: chart the sky.': 'Règles fixes, un seul but : cartographier le ciel.', 'Play 3 runs to unlock Challenges': 'Joue 3 parties pour débloquer les Défis', 'Eclipse cleared!': 'Éclipse vaincue !',
    'no rerolls in this challenge': 'Pas de relance dans ce défi',
    'No Comet for that': 'Aucune Comète pour ça', 'No Chart used yet': 'Aucun Atlas utilisé pour l\'instant', 'Your hand is too small': 'Ta main est trop petite'
  };
  const PAT = [
    [/^Tap up to (\d+) stars$/, 'Choisis jusqu\'à $1 étoiles'],
    [/^(\d+) stars at most$/, '$1 étoiles au maximum'],
    [/^(\d+)\/(\d+) in deck$/, '$1/$2 dans le paquet'],
    [/^(.+) to go$/, 'encore $1'],
    [/^Deck (\d+)$/, 'Paquet $1'],
    [/^Reward (.*)$/, 'Gain $1'],
    [/^Buy (.*)$/, 'Acheter $1'],
    [/^Sell (.*)$/, 'Vendre $1'],
    [/^Skip for (.*)$/, 'Passer : $1'],
    [/^Instrument: (.*)$/, 'Instrument : $1'],
    [/^Instruments: (.*)$/, 'Instruments : $1'],
    [/^Telescope: (.*)$/, 'Télescope : $1'],
    [/^ is now lvl\.(\d+)$/, ' passe niv.$1'],
    [/^Interest next night: (.*)$/, 'Intérêts : $1'],
    [/^ of (.+)$/, ' sur $1'],
    [/^(\d+) Sightings left$/, '$1 Visées restantes'],
    [/^(.+) charted!$/, '$1 : réussi !'],
    [/^(\d+) stars · (\d+) upgraded$/, '$1 étoiles · $2 améliorées'],
    [/^(.+) of (.+)$/, '$1 de $2'],
    [/^\+(\d+) Light when scored$/, '+$1 Lumière quand elle marque'],
    [/^Now: (.*)$/, 'Actuel : $1'],
    [/^Locked · (.*)$/, 'Verrouillé · $1'],
    [/^(.+) to unlock (.+)$/, '$1 pour débloquer $2'],
    [/^(.+) to unlock$/, '$1 pour débloquer'],
    [/^Win on (.+) to unlock (.+)$/, 'Gagne en $1 pour débloquer $2'],
    [/^Next unlock: $/, 'Prochain : '],
    [/^New deck unlocked: (.+)!$/, 'Nouveau paquet : $1 !'],
    [/^New sky unlocked: (.+)!$/, 'Nouveau ciel : $1 !'],
    [/^Only (.+) short · Sector (\d+), (.+?)( · New record!)?$/, (m, a, b, c, d) => `Il manquait ${a} · Secteur ${b}, ${c}${d ? ' · Record !' : ''}`],
    [/^Best hand (.+?)\s+·\s+Furthest sector (\d+)\s+·\s+Skies charted (\d+)$/, 'Meilleure main $1  ·  Secteur max $2  ·  Ciels $3'],
    [/^Daily Sky · everyone gets this same sky today · streak (\d+)$/, 'Ciel du jour · le même pour tout le monde · série $1'],
    [/^Daily Sky(.*)$/, 'Ciel du jour$1'],
    [/^Best now: (.+)\. Tip: use a Cloud on your low stars to dig for better\.$/, 'Meilleur coup : $1. Astuce : utilise un Nuage sur tes petites étoiles.'],
    [/^Starved Sky: -(\d+) Stardust$/, 'Ciel affamé : -$1 Poussière'],
    [/^(\d+) made (.+)$/, '$1 → $2'],
    [/^(\d+) destroyed$/, '$1 détruite(s)'],
    [/^(.+) leveled up$/, '$1 monte d\'un niveau'],
    [/^(.+) appeared$/, '$1 apparaît'],
    [/^(.+) turned (.+)$/, '$1 devient $2'],
    [/^Select exactly (\d+) stars?$/, 'Choisis exactement $1 étoile(s)'],
    [/^Select (\d+) to (\d+) stars$/, 'Choisis $1 à $2 étoiles'],
    [/^play 1 to (\d+) cards$/, 'Joue 1 à $1 cartes'],
    [/^play exactly (\d+) cards$/, 'Joue exactement $1 cartes'],
    [/^play at least (\d+) cards$/, 'Joue au moins $1 cartes'],
    [/^Only (.+)!$/, 'Seulement $1 !'],
    [/^Only (.+)$/, 'Seulement $1'],
    [/^(\d+) Crystal stars shattered$/, '$1 étoiles Cristal se sont brisées'],
    [/^ · saves automatically$/, ' · sauvegarde auto'],
    [/^Paused$/, 'Pause']
  ];
  const WORDS = [
    [/\blvl\./g, 'niv.'], [/\blvl\b/g, 'niv'], [/\bLight\b/g, 'Lumière'], [/\bGlow\b/g, 'Halo'], [/\bStardust\b/g, 'Poussière'], [/\bSightings\b/g, 'Visées'],
    [/\bClouds\b/g, 'Nuages'], [/\bCloud\b/g, 'Nuage'], [/\bComets\b/g, 'Comètes'], [/\bComet\b/g, 'Comète']
  ];
  function tr(raw) {
    if (!FR || !raw || !/[A-Za-z]/.test(raw)) return raw;
    const lead = raw.match(/^\s*/)[0], trail = raw.match(/\s*$/)[0], t = raw.trim();
    if (PH[t] !== undefined) return lead + PH[t] + trail;
    for (const [re, to] of PAT) if (re.test(raw)) return raw.replace(re, to);
    for (const [re, to] of PAT) if (re.test(t)) return lead + t.replace(re, to) + trail;
    let o = raw; for (const [re, to] of WORDS) o = o.replace(re, to);
    return o;
  }
  // Rich HTML sentences, translated whole.
  const HTML_FR = {
    'Welcome, stargazer! These are your <b>stars</b>. You play up to 5 at a time to form a constellation, like a poker hand.': 'Bienvenue, astronome ! Voici tes <b>étoiles</b>. Joue-en jusqu\'à 5 à la fois pour former une constellation, comme une main de poker.',
    'Your score is <span class="chipL">Light</span> × <span class="chipG">Glow</span>. Each scoring star adds its Light too, so high stars are worth more.': 'Ton score vaut <span class="chipL">Lumière</span> × <span class="chipG">Halo</span>. Chaque étoile qui marque ajoute sa Lumière : les hautes valent plus.',
    'Tap <b>Sight</b> to score it!': 'Touche <b>Viser</b> pour marquer !',
    'Reach the <b>target</b> before your Sightings run out. Leftover Sightings pay extra Stardust.': 'Atteins l\'<b>objectif</b> avant la fin de tes Visées. Les Visées restantes rapportent de la Poussière.',
    'Bad stars? Select up to 5 and tap <b>Cloud</b> to swap them. You only get a few per night.': 'Mauvaises étoiles ? Choisis-en jusqu\'à 5 et touche <b>Nuage</b> pour les changer. Tu en as peu par nuit.',
    'Each sector has three nights. Beat a night\'s target score to move on. The third night is an <b>Eclipse</b> with a nasty twist.': 'Chaque secteur a trois nuits. Bats l\'objectif d\'une nuit pour avancer. La troisième est une <b>Éclipse</b> avec un piège.',
    'Short on time? <b>Skip</b> a Dusk or Midnight to grab its tag reward instead. Eclipses can\'t be skipped.': 'Pressé ? <b>Passe</b> un Crépuscule ou un Minuit pour prendre son badge. Les Éclipses ne se passent pas.',
    'Your <b>Comets</b> sit up here. They change how every hand scores. You\'ll buy them between nights.': 'Tes <b>Comètes</b> sont ici. Elles changent le score de chaque main. Tu les achètes entre les nuits.',
    'Welcome to the <b>Observatory</b>. Comets bend every hand you play. You can hold 5. Shiny ones carry a bonus edition.': 'Bienvenue à l\'<b>Observatoire</b>. Les Comètes modifient chaque main. Tu peux en garder 5. Les brillantes ont une édition bonus.',
    '<b>Packs</b> let you pick 1 of 3: an upgraded star for your deck, a Chart to keep, or a constellation level.': 'Les <b>Packs</b> t\'offrent 1 choix sur 3 : une étoile améliorée, un Atlas à garder ou un niveau de constellation.',
    'Your <b>Charts</b> live here. Select stars during a night, then tap a Chart to upgrade them for good.': 'Tes <b>Atlas</b> sont ici. Choisis des étoiles pendant une nuit, puis touche un Atlas pour les améliorer pour de bon.',
    'Stardust you save earns interest. When you\'re ready, head to the next night.': 'La Poussière épargnée rapporte des intérêts. Quand tu es prêt, passe à la nuit suivante.'
  };
  const HTML_PAT = [
    [/^Tap the two <b>(\w+)s<\/b> to make a <b>Binary<\/b> \(a pair\)\.$/, 'Touche les deux <b>$1</b> pour former un <b>Binaire</b> (une paire).']
  ];
  function L(html) {
    if (!FR) return html;
    if (HTML_FR[html]) return HTML_FR[html];
    for (const [re, to] of HTML_PAT) if (re.test(html)) return html.replace(re, to);
    return html;
  }
  const RULES_FR = `<h2>Règles</h2>
      <p>Chaque nuit, tu as 8 étoiles en main. Choisis-en jusqu'à 5 et touche <b>Viser</b> pour jouer une constellation. Son score vaut <span class="chipL">Lumière</span> × <span class="chipG">Halo</span>. Chaque étoile qui marque ajoute sa Lumière.</p>
      <p>Atteins l'objectif avant la fin de tes 4 Visées. <b>Nuage</b> remplace jusqu'à 5 étoiles.</p>
      <p>Un secteur compte trois nuits. La troisième est une <b>Éclipse</b> avec un piège. Termine 8 secteurs pour cartographier le ciel.</p>
      <p>Entre les nuits, dépense ta Poussière en <b>Comètes</b> qui modifient chaque main, en <b>Télescopes</b> qui montent une constellation, en <b>Packs</b> et en <b>Instruments</b>.</p>
      <p>Les <b>Atlas</b> sont des cartes à usage unique (2 au plus). Choisis des étoiles, puis touche un Atlas pour les améliorer. Les étoiles améliorées restent dans ton paquet toute la partie. Maintiens une étoile pour voir son effet.</p>
      <p>Les <b>Cartes célestes</b> montent une constellation d'un niveau. Les <b>Merveilles</b> sont rares et puissantes, mais chacune a un prix.</p>
      <p>Tu gagnes 1 Poussière d'intérêt pour chaque tranche de 5 détenue en fin de nuit, jusqu'à 3.</p>`;

  // ---------------- live translation of the DOM ----------------
  const SKIP = new Set(['SCRIPT', 'STYLE', 'CANVAS', 'svg', 'SVG']);
  function walk(n) {
    if (n.nodeType === 3) { const v = n.nodeValue, t = tr(v); if (t !== v) n.nodeValue = t; return; }
    if (n.nodeType !== 1 || SKIP.has(n.nodeName)) return;
    if (n.placeholder) { /* seeds keep their placeholder */ }
    for (let c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  let fitT = 0;
  function queueFit() { clearTimeout(fitT); fitT = setTimeout(fitAll, 90); }
  // Elements that must stay one line and shrink to their width.
  const ONE_LINE = '.btn, .lbl, .stat .lbl, .blind-name, .con-name, .n-name, .prog-txt, .deck-count, .coach-who, .dk b, .hero b, .st-now b, h2, .sorts .lbl';
  // Boxes with a fixed size whose wrapped text must shrink to fit their height.
  const BOXED = '.t-txt b, .comet .nm, .chart .nm, .n-desc, .offer .desc, .pack-opt .desc, .hero small, .t-txt, .dk span, .night .skip, .eclipse-note, .st-now small, .hint, .tapnote, .tagline';
  const PARENT_BOXED = '.comet .nm, .chart .nm';
  function over(el) { return el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1; }
  function overflows(el) {
    if (over(el)) return true;
    if (el.matches(PARENT_BOXED)) { const p = el.parentElement, r = el.getBoundingClientRect(), q = p.getBoundingClientRect(); return over(p) || r.bottom > q.bottom - 2 || r.width > q.width; }
    return false;
  }
  function fit(el) {
    if (!el.isConnected || !el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
    if (el.dataset.fs) el.style.fontSize = ''; // reset to the stylesheet size, then shrink
    const base = parseFloat(getComputedStyle(el).fontSize); if (!base) return;
    el.dataset.fs = base;
    let s = base, k = 0;
    while (overflows(el) && k++ < 14 && s > base * 0.6) { s *= 0.93; el.style.fontSize = s.toFixed(2) + 'px'; }
  }
  function fitAll() {
    document.querySelectorAll(ONE_LINE).forEach(el => { if ((el.children.length === 0 || el.matches('.btn')) && !el.matches('.skip')) { if (!el.classList.contains('fit1')) el.classList.add('fit1'); fit(el); } });
    document.querySelectorAll(BOXED).forEach(fit);
  }
  root.FIT = { all: fitAll, queue: queueFit };
  function start() {
    if (FR) { document.documentElement.lang = 'fr'; walk(document.body); }
    new MutationObserver(ms => {
      if (FR) for (const m of ms) {
        if (m.type === 'characterData') { const v = m.target.nodeValue, t = tr(v); if (t !== v) m.target.nodeValue = t; }
        else if (m.type === 'childList') m.addedNodes.forEach(walk);
      }
      queueFit();
    }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', queueFit);
    queueFit();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  root.L = L; root.TR = tr; root.RULES_FR = RULES_FR;
})(typeof window !== 'undefined' ? window : globalThis);
