'use strict';
// ===== Equipment: eight places to wear something, seven rarities, named pieces with a will of their own, and sets =====
// An item is only a short text (what is saved, sold and synced), and the same text always means the same item:
//   r.<slot>.<base>.<rarity>.<level>.<seed>   found or bought, with rolled properties
//   u.<name>.<level>.<seed>                   a named piece: legendary, mythic or ancient
//   s.<set>.<slot>.<level>.<seed>             a piece of a set
//   w1, a2, L7 ...                            the older items (fellowship.js), as good as ever
// Effects are the ones skills use (legends.js), so both share one set of limits (modifiers.js). Worn only in Quest.
const SLOTS = ['weapon', 'helmet', 'armor', 'gloves', 'boots', 'ring', 'amulet', 'relic'];
const GEARRANK = [
  { n: 'COMMON', c: '#b9bcc4', k: 1, props: 0, price: 60, odds: 48 }, { n: 'UNCOMMON', c: '#63c96a', k: 1.25, props: 1, price: 150, odds: 30 }, { n: 'RARE', c: '#5c9dff', k: 1.5, props: 2, price: 380, odds: 15 },
  { n: 'EPIC', c: '#b877ff', k: 1.8, props: 3, price: 900, odds: 5.5 }, { n: 'LEGENDARY', c: '#ffa53a', k: 2.1, props: 2, price: 2400, odds: 1.2 }, { n: 'MYTHIC', c: '#ff5a5a', k: 2.4, props: 2, price: 5200, odds: .25 }, { n: 'ANCIENT', c: '#48e2cf', k: 2.7, props: 3, price: 9000, odds: .06 }
];
const PCT = v => Math.round(v * 100) + '%';
// ---------- what an item is made of ----------
// three kinds each, for weapons five. st: lasting strengths at full level, common; K: effects of the moment
const BASES = {
  weapon: [['WARBRAND', { dmg: .08 }], ['HEAVYBRAND', { dmg: .05 }, [['dmg', 'charged', .06]]], ['SWIFTBRAND', { dmg: .04 }, [['cd', 'blow', .05]]], ['SPELLBRAND', { dmg: .03 }, [['dmg', 'spell', .08]]], ['WILDBRAND', { dmg: .04 }, [['crit', 'all', .06]]]],
  helmet: [['HELM', { res: .1, dr: .015 }], ['CIRCLET', { regen: .5 }], ['HOOD', { res: .06, regen: .3 }]],
  armor: [['PLATE', { dr: .055 }], ['MAIL', { dr: .035, hp: 10 }], ['ROBE', { dr: .025, regen: .5 }]],
  gloves: [['GAUNTLETS', { dmg: .02 }, [['cd', 'blow', .03]]], ['WRAPS', {}, [['cd', 'blow', .05]]], ['HANDGUARDS', { guard: 8 }, [['draw', 'attack', .06]]]],
  boots: [['GREAVES', { env: .12, dr: .015 }], ['BOOTS', { speed: .04 }], ['TREADS', { speed: .02, env: .08 }]],
  ring: [['BAND', { dmg: .025 }], ['SIGNET', {}, [['crit', 'all', .04]]], ['SEAL', {}, [['dmg', 'spell', .05]]]],
  amulet: [['PENDANT', { hp: 12 }], ['TALISMAN', { aw: 1 }], ['CHARM', { life: 1.2 }]],
  relic: [['IDOL', { dmg: .02, dr: .02 }], ['LANTERN', { regen: .4, res: .06 }], ['CHALICE', { hp: 8, life: .8 }]]
};
const MAKE = [['WORN', 'IRON', 'STEEL'], ['OAKEN', 'BRONZE', 'SILVER'], ['MOONLIT', 'RUNED', 'KNIGHTLY'], ['ROYAL', 'DRAGON', 'STARFORGED']];
// rolled properties: [last word of the name, slots, how, from, to]. how: a lasting strength, or [kind, for which attacks, when]
const PROPS = [
  ['MIGHT', 'weapon ring gloves relic', 'dmg', .03, .07], ['STONE', 'armor helmet boots', 'dr', .015, .04], ['THE OX', 'armor amulet helmet', 'hp', 8, 24], ['THE WELL', 'helmet ring amulet relic', 'regen', .3, .9], ['HASTE', 'boots amulet', 'speed', .02, .05],
  ['THE GATE', 'armor gloves helmet', 'guard', 8, 24], ['DAWN', 'amulet relic', 'aw', .5, 2], ['THE LEECH', 'ring gloves weapon', 'life', .8, 2.4], ['THE THIEF', 'gloves ring boots', 'chest', .08, .2], ['EMBERS', 'boots armor', 'env', .08, .2], ['WARDING', 'helmet armor relic', 'res', .08, .2], ['THE QUARTERMASTER', 'gloves relic', 'uses', 2, 5],
  ['GIANTS', 'weapon ring', ['dmg', 'all', 'big'], .06, .12], ['THE HUNTER', 'weapon amulet', ['dmg', 'all', 'far'], .06, .12], ['THE BRAWL', 'weapon gloves', ['dmg', 'all', 'near'], .05, .1], ['WINTER', 'ring weapon', ['dmg', 'all', 'held'], .08, .16], ['THE GRAVE', 'ring amulet', ['dmg', 'all', 'undead'], .08, .16],
  ['MERCY', 'ring weapon', ['dmg', 'all', 'weak'], .07, .14], ['THE CROWD', 'gloves relic', ['dmg', 'all', 'crowd'], .06, .12], ['SPITE', 'amulet helmet', ['dmg', 'all', 'hurt'], .08, .16], ['THE SAGE', 'helmet ring', ['dmg', 'spell'], .05, .1],
  ['THE EDGE', 'weapon ring gloves', ['crit', 'all'], .03, .07], ['QUICK HANDS', 'gloves weapon', ['cd', 'blow'], .03, .06], ['THE BOW', 'gloves', ['draw', 'attack'], .05, .1], ['THRIFT', 'helmet ring', ['cheap', 'spell'], .05, .1], ['THE SPARK', 'ring weapon', ['manahit', 'blow'], .8, 2],
  ['THORNS', 'armor gloves', ['thorns', ''], 3, 7], ['FEATHERS', 'boots amulet', ['dodge', ''], .015, .035], ['PLENTY', 'relic amulet', ['gold', ''], 1, 3]
];
const PLOOK = [['THE WALL', 'boots armor', 'steady', .15, .35], ['MIRRORS', 'armor relic', 'reflect', .12, .3], ['THE HEALER', 'amulet helmet', 'heart', 3, 7], ['FELLOWSHIP', 'amulet relic', 'share', .15, .35], ['THE SHEPHERD', 'boots relic', 'revive', .1, .2]];   // effects that count once
const WHENTXT = { big: 'TO BOSSES AND GIANTS', far: 'TO FOES 4 TILES AWAY', near: 'TO FOES BESIDE YOU', held: 'TO SLOWED OR HELD FOES', undead: 'TO UNDEAD', weak: 'TO FOES BELOW 35%', crowd: 'AMONG 3 OR MORE FOES', hurt: 'BELOW HALF HEALTH', mana: 'ABOVE 60 MANA', sick: 'TO POISONED FOES', armored: 'TO ARMORED FOES' };
const ONTXT = { all: '', blow: 'WEAPON ', spell: 'SPELL ', charged: 'CHARGED ', normal: 'QUICK ', attack: '' };
// the special effect of an epic piece: [slots, kind, for which attacks, strength, words]
const SPECIALS = [
  ['weapon gloves', 'nth', 'blow', { n: 6, act: 'ring', rad: 2, part: .35 }, 'EVERY 6TH HIT SWEEPS ALL AROUND YOU, 35%'], ['weapon ring', 'nth', 'all', { n: 6, act: 'chain', count: 2, part: .35 }, 'EVERY 6TH HIT LEAPS TO 2 MORE FOES, 35%'], ['weapon', 'nth', 'blow', { n: 6, act: 'shot', r: 7, part: .4 }, 'EVERY 6TH HIT FIRES A SPECTRAL SHOT, 40%'],
  ['gloves', 'dot', 'normal', 3, 'QUICK BLOWS POISON FOR 3 A SECOND'], ['weapon relic', 'ferry', 'all', { n: 1, part: .35 }, 'A KILL SENDS A SPIRIT TO ANOTHER FOE, 35%'], ['armor', 'burstout', '', { d: 16, rad: 2, w: 'quake' }, 'LOWERING A STRUCK GUARD DEALS 16 AROUND YOU'], ['helmet armor', 'ward', '', 24, 'EVERY 24 SEC ONE BLOW DOES NOTHING'],
  ['amulet armor', 'wind', '', 20, 'HEALS 20 BELOW 35%, EVERY 30 SEC'], ['boots', 'stride', 'hit', .12, 'MOVE 12% FASTER FOR 2 SEC AFTER A HIT'], ['boots', 'afterguard', '', { haste: 2 }, 'DEFENDING MAKES YOU FAST FOR 2 SEC'], ['ring helmet', 'free', 'spell', .12, '12% CHANCE THAT MAGIC COSTS NO MANA'], ['ring', 'kill', '', { mana: 5 }, 'A KILL GIVES 5 MANA'],
  ['amulet relic', 'gift', '', .3, '30% CHANCE OF A HEART IN A CHEST'], ['relic', 'sentry', '', { every: 6, d: 10, w: 'bolt' }, 'A SPARK STRIKES A FOE FOR 10 EVERY 6 SEC'], ['relic amulet', 'rally', '', .06, 'COMPANIONS NEAR YOU DEAL 6% MORE'], ['gloves helmet', 'combo', 'blow', .02, '+2% FOR EACH HIT IN A ROW, UP TO 5']
];
// ---------- named pieces ----------
// only: the one warrior who can wear it. st and K as above, and never scaled by rarity: what is written is what it does
const N_ = (id, n, slot, rar, say, st, K, txt, only, fx) => ({ id, n, slot, rar, say, st, K, txt, only, fx });
const nth = (n, act, more, on) => ['nth', on || 'all', Object.assign({ n, act }, more)];
const NAMED = [
  // a legendary weapon for every warrior
  N_('kingmaker', 'THE KINGMAKER', 'weapon', 4, 'IT HAS NEVER ONCE KNELT', { dmg: .16 }, [nth(4, 'ring', { rad: 2, part: .5 }, 'blow')], ['EVERY 4TH HIT A GOLDEN BLADE SWEEPS AROUND YOU, 50%'], 0),
  N_('hunter', 'HUNTERS MOON', 'weapon', 4, 'IT RISES WHEN YOU DRAW', { dmg: .16 }, [nth(5, 'stars', { count: 3, part: .4 })], ['EVERY 5TH HIT CALLS ARROWS DOWN ON 3 FOES, 40%'], 1),
  N_('storm', 'STORMGLASS', 'weapon', 4, 'A STORM LIVES INSIDE, AND IT IS BORED', { dmg: .16 }, [nth(4, 'chain', { count: 3, part: .4 })], ['EVERY 4TH HIT LEAPS TO 3 MORE FOES, 40%'], 2),
  N_('card', 'THE LAST CARD', 'weapon', 4, 'UP THE SLEEVE SINCE THE BEGINNING', { dmg: .14, chest: .15 }, [nth(4, 'twin', { part: .5 }, 'blow'), ['jackpot', '', .1]], ['EVERY 4TH HIT STRIKES AGAIN FROM BEHIND, 50%', '10% OF YOUR KILLS DROP A GEM'], 3),
  N_('argument', 'THE RED ARGUMENT', 'weapon', 4, 'IT ALWAYS GETS THE LAST WORD', { dmg: .16 }, [['killburst', 'blow', { rad: 2, part: .5 }], ['dmg', 'blow', { v: .15, when: 'hurt' }]], ['A KILL SHAKES THE GROUND AROUND IT, 50%', '+15% WEAPON DAMAGE BELOW HALF HEALTH'], 4),
  N_('dayafter', 'THE DAY AFTER', 'weapon', 4, 'FOR EVERY NIGHT THAT WOULD NOT END', { dmg: .14, hp: 20 }, [nth(5, 'heal', { hp: 8 }, 'blow')], ['EVERY 5TH HIT HEALS YOU AND NEARBY COMPANIONS 8'], 5),
  N_('undertaker', 'THE UNDERTAKER', 'weapon', 4, 'NOTHING IS WASTED', { dmg: .14, regen: .6 }, [['boneburst', '', { chance: .6, d: 24, rad: 2 }]], ['A FALLEN SKELETON HAS A 60% CHANCE TO EXPLODE FOR 24'], 6),
  N_('ingredient', 'THE LAST INGREDIENT', 'weapon', 4, 'DO NOT ASK WHAT IT IS', { dmg: .14, regen: .6 }, [['pool', 'all', { d: 8, n: 3 }]], ['A KILL LEAVES A BOILING POOL: 8 DAMAGE, 3 TIMES'], 7),
  N_('heartwood', 'HEARTWOOD', 'weapon', 4, 'CUT DOWN ONCE. ONLY ONCE', { dmg: .14, hp: 20 }, [nth(4, 'root', { rad: 2, t: 1 })], ['EVERY 4TH HIT ROOTS FOES WITHIN 2 TILES FOR 1 SEC'], 8),
  N_('admiral', 'THE ADMIRALS REVENGE', 'weapon', 4, 'THE SHIP SANK. THE GUNS DID NOT', { dmg: .16 }, [nth(5, 'shot', { r: 8, part: .5, kind: 'cannon' }, 'blow')], ['EVERY 5TH HIT FIRES A SPECTRAL CANNONBALL, 50%'], 9),
  N_('zero', 'ABSOLUTE ZERO', 'weapon', 4, 'THE LAST THING IT TOUCHED WAS SUMMER', { dmg: .14 }, [['shatter', 'all', { rad: 2, part: .4 }], ['dmg', 'all', { v: .1, when: 'held' }]], ['HITTING A SLOWED OR FROZEN FOE SHATTERS ICE, 40%', '+10% DAMAGE TO SLOWED OR HELD FOES'], 10),
  N_('ashmaker', 'ASHMAKER', 'weapon', 4, 'EVERYTHING IS KINDLING', { dmg: .16 }, [['killburst', 'all', { rad: 2, part: .5, w: 'fire' }]], ['FOES YOU KILL BURST INTO FLAME, 50% AROUND THEM'], 11),
  N_('quiet', 'THE QUIET HOUR', 'weapon', 4, 'NOBODY HEARS IT STRIKE', { dmg: .14, speed: .04 }, [['shade', '', 2], ['riposte', 'blow', .35]], ['A KILL HIDES YOU FOR 2 SEC', 'YOUR NEXT BLOW DEALS 35% MORE'], 12),
  N_('mountain', 'THE MOUNTAINS ANSWER', 'weapon', 4, 'IT TOOK A THOUSAND YEARS TO REPLY', { dmg: .16 }, [nth(4, 'crack', { r: 5, part: .5 }, 'blow')], ['EVERY 4TH HIT CRACKS THE FLOOR FOR 5 TILES, 50%'], 13),
  N_('mirror10', 'THE TENTH MIRROR', 'weapon', 4, 'THE OTHER NINE ARE STILL LOOKING FOR IT', { dmg: .16 }, [nth(5, 'cross', { r: 4, part: .45 })], ['EVERY 5TH HIT SPLITS INTO FOUR RAYS, 45%'], 14),
  N_('debt', 'THE DEBT COLLECTOR', 'weapon', 4, 'PAYMENT IS DUE', { dmg: .16 }, [nth(4, 'drink', { hp: 6 }, 'blow')], ['EVERY 4TH HIT DRINKS 6 HEALTH'], 15),
  // legendary pieces anyone can wear
  N_('crownstars', 'CROWN OF STARS', 'helmet', 4, 'THE NIGHT, SLIGHTLY BENT', { regen: 1.2, res: .15 }, [['kill', '', { mana: 8 }], ['dmg', 'spell', { v: .12, when: 'mana' }]], ['A KILL GIVES 8 MANA', '+12% SPELL DAMAGE ABOVE 60 MANA']),
  N_('goodwall', 'THE GOOD WALL', 'armor', 4, 'STAND BEHIND IT', { dr: .1, guard: 20 }, [['burstout', '', { d: 24, rad: 3, w: 'quake' }]], ['LOWERING A STRUCK GUARD DEALS 24 WITHIN 3 TILES']),
  N_('quickhands', 'QUICKSILVER HANDS', 'gloves', 4, 'THEY FINISH BEFORE YOU START', { dmg: .04 }, [['cd', 'blow', .14], ['manahit', 'blow', 2]], ['14% SHORTER REST BETWEEN BLOWS', 'BLOWS GIVE 2 MANA']),
  N_('sevenroads', 'SEVEN ROADS', 'boots', 4, 'THEY HAVE WALKED ALL OF THEM', { speed: .08, env: .25 }, [['stride', 'hit', .15], ['dodge', '', .05]], ['MOVE 15% FASTER FOR 2 SEC AFTER A HIT', '5% OF BLOWS MISS YOU']),
  N_('lastword', 'RING OF THE LAST WORD', 'ring', 4, 'IT WAITS', { dmg: .05 }, [['dmg', 'all', { v: .22, when: 'weak' }], ['ferry', 'all', { n: 1, part: .4 }]], ['+22% DAMAGE TO FOES BELOW 35%', 'A KILL SENDS A SPIRIT TO ANOTHER FOE, 40%']),
  N_('dragontooth', 'DRAGONS TOOTH', 'amulet', 4, 'STILL WARM', { hp: 20, env: .2 }, [['burnaura', '', 7]], ['FOES BESIDE YOU BURN FOR 7 A SECOND']),
  N_('thiefmap', 'THE THIEFS MAP', 'relic', 4, 'EVERY X IS A LIE BUT ONE', { chest: .3 }, [['gift', '', .5], ['gold', '', 5], ['jackpot', '', .08]], ['50% CHANCE OF A HEART IN A CHEST', 'TREASURE GIVES 5 MORE GOLD', '8% OF YOUR KILLS DROP A GEM']),
  // mythic: each asks for something, or changes how you play
  N_('emptythrone', 'THE EMPTY THRONE', 'relic', 5, 'POWER, AND NO ONE TO SHARE IT', { dmg: .3 }, [['noheart', '', 1]], ['HEARTS NO LONGER HEAL YOU, ONLY YOUR COMPANIONS']),
  N_('hourglass', 'THE GLASS HOURGLASS', 'relic', 5, 'IT RUNS FASTER WHEN YOU WATCH', { hp: -30 }, [['cd', 'all', .22], ['draw', 'attack', .22]], ['22% SHORTER REST AND CHARGE']),
  N_('secondshadow', 'THE SECOND SHADOW', 'amulet', 5, 'IT MOVES A MOMENT LATER', { speed: .04 }, [['again', 'blow', .3]], ['EVERY WEAPON BLOW STRIKES AGAIN FOR 30%']),
  N_('beating', 'THE BEATING STONE', 'relic', 5, 'IT REMEMBERS BEING A HEART', { aw: 5 }, [['firststone', '', 1]], ['YOU BEGIN EVERY STAGE WITH A MYSTIC STONE']),
  // ancient: only for those who have travelled far
  N_('unfinished', 'THE UNFINISHED SWORD', 'weapon', 6, 'YOU ARE THE LAST SMITH', { dmg: .15 }, [['grow', 'all', { v: .01, most: .3 }]], ['+1% DAMAGE FOR EVERY KILL THIS STAGE, UP TO 30%']),
  N_('firstlantern', 'THE FIRST LANTERN', 'relic', 6, 'EVERY OTHER LIGHT WAS LIT FROM IT', { hp: 20, regen: .8 }, [['rally', '', .14], ['lead', '', .08]], ['COMPANIONS NEAR YOU DEAL 14% MORE AND MOVE 8% FASTER', 'AND TAKE 12% LESS'], undefined, { aura: .12 }),
  N_('worldsend', 'WORLDS END', 'ring', 6, 'A VERY SMALL ONE', { dmg: .06 }, [nth(8, 'stars', { count: 5, part: .6 })], ['EVERY 8TH HIT THE SKY FALLS ON 5 FOES, 60%'])
];
// ---------- sets ----------
const SETS = [
  { id: 'vanguard', n: 'IRON VANGUARD', slots: ['helmet', 'armor', 'gloves', 'boots'], piece: { helmet: 'HELM', armor: 'PLATE', gloves: 'GAUNTLETS', boots: 'GREAVES' }, two: [{ dr: .06, guard: 20 }, [], '6% LESS HARM, +20 GUARD'], four: [{}, [['burstout', '', { d: 22, rad: 3, w: 'quake' }], ['thorns', '', 6]], 'LOWERING A STRUCK GUARD DEALS 22 WITHIN 3 TILES, STRIKERS TAKE 6'] },
  { id: 'hunt', n: 'MOONLIT HUNT', slots: ['gloves', 'boots', 'ring', 'amulet'], piece: { gloves: 'WRAPS', boots: 'BOOTS', ring: 'BAND', amulet: 'TALISMAN' }, two: [{ speed: .06 }, [], '+6% SPEED'], four: [{}, [['dmg', 'all', { v: .16, when: 'far' }], ['crit', 'all', .08]], '+16% DAMAGE TO FOES 4 TILES AWAY, 8% CHANCE TO HIT HALF AGAIN AS HARD'] },
  { id: 'ember', n: 'EMBER CIRCLE', slots: ['helmet', 'gloves', 'ring', 'amulet'], piece: { helmet: 'CIRCLET', gloves: 'HANDGUARDS', ring: 'SEAL', amulet: 'CHARM' }, two: [{ regen: 1.2 }, [], '+1.2 MANA A SECOND'], four: [{}, [['dmg', 'spell', .12], ['free', 'spell', .15]], '+12% SPELL DAMAGE, 15% CHANCE THAT MAGIC COSTS NO MANA'] },
  { id: 'court', n: 'GRAVE COURT', slots: ['helmet', 'armor', 'ring', 'relic'], piece: { helmet: 'HOOD', armor: 'MAIL', ring: 'SIGNET', relic: 'IDOL' }, two: [{ life: 2 }, [], 'KILLS HEAL 2 MORE'], four: [{}, [['ferry', 'all', { n: 2, part: .35 }], ['dmg', 'all', { v: .12, when: 'weak' }]], 'A KILL SENDS SPIRITS TO 2 FOES, 35%. +12% TO FOES BELOW 35%'] },
  { id: 'company', n: 'MERRY COMPANY', slots: ['armor', 'boots', 'amulet', 'relic'], piece: { armor: 'ROBE', boots: 'TREADS', amulet: 'PENDANT', relic: 'LANTERN' }, two: [{ hp: 20 }, [], '+1 HEART'], four: [{}, [['rally', '', .1], ['order', '', { r: 3, b: .1 }]], 'COMPANIONS NEAR YOU DEAL 10% MORE AND TAKE 10% LESS'] }
];
// guarded by a rare sighting and found nowhere else: kept out of every chest, shop and test loadout
const RARE_NAMED = [
  N_('wild04', 'CHOIR GLASS', 'helmet', 4, 'SING THROUGH THE ARROWS', {}, [], ['SHOT: 6 GUARD BACK, EVERY 6 SECONDS']),
  N_('wild05', 'LATCHROOT', 'gloves', 4, 'NOBODY LEAVES THE ORCHARD', {}, [], ['OPENING A CHEST ROOTS MONSTERS NEARBY']),
  N_('wild08', 'VEIL OF EIGHT', 'amulet', 4, 'COUNT THE MOURNERS', {}, [], ['EVERY 8TH LANDED ATTACK GIVES 8 GUARD']),
  N_('wild11', 'BEETLE SEAL', 'ring', 4, 'THE KINGS PAY IN SHELLS', {}, [], ['A GOLD COIN GIVES 5 GUARD']),
  N_('wild16', 'FIRST FLIGHT', 'boots', 4, 'RUN BEFORE YOU HATCH', {}, [], ['ONCE A STAGE, BADLY HURT: 12% FASTER']),
  N_('wild29', 'ECLIPSE BAND', 'ring', 4, 'LIGHT, TAKEN BACK', {}, [], ['LOW MANA: A LANDED ATTACK GIVES 2 MANA']),
  N_('wild09', 'DRAGLINE', 'weapon', 4, 'COME HERE', {}, [], ['ROUND A CORNER, HIT, AND PULL A MONSTER IN']),
  N_('wild17', 'BELFRY FILTER', 'helmet', 4, 'BREATHE THROUGH THE BELL', {}, [], ['POISON WEARS OFF 35% SOONER']),
  N_('wild19', 'WALTZ SHOES', 'boots', 4, 'ONE TWO THREE', {}, [], ['3 CLOSE HITS: 8% FASTER FOR A MOMENT']),
  N_('wild21', 'DEEP LIGHT', 'amulet', 4, 'SOMETHING LOOKS BACK', {}, [], ['HURT: NEARBY MONSTERS ARE MARKED']),
  N_('wild24', 'BACK COVER', 'armor', 4, 'READ FROM BEHIND', {}, [], ['20% LESS FROM A BLOW IN THE BACK']),
  N_('wild33', 'VACANT HAND', 'gloves', 4, 'HOLD NOTHING', {}, [], ['6% MORE DAMAGE WITH NO SECOND WEAPON']),
  N_('wild01', "WIDOW'S APRON", 'armor', 4, 'COAL AND SILK', {}, [], ['A SECOND FIRE HIT WITHIN 3 SECONDS DOES HALF']),
  N_('wild02', 'LUNG OF BRASS', 'relic', 4, 'BREATHE DEEP', {}, [], ['A CHARGED BLOW PUSHES A MONSTER 1 TILE FARTHER']),
  N_('wild03', 'AFTERSTEP', 'boots', 4, 'TURN BEFORE THE MIRROR DOES', {}, [], ['TURN SHARPLY AFTER A RUN: 8% FASTER FOR A MOMENT']),
  N_('wild14', 'UNION DUES', 'amulet', 4, 'THE SHIFT GETS PAID', {}, [], ['A KILL SOON AFTER A CHEST PAYS 3 GOLD']),
  N_('wild32', 'PAINTED MANE', 'helmet', 4, 'BACK IN THE SADDLE', {}, [], ['PUSHED: 15% LESS MONSTER HARM FOR 2 SECONDS']),
  N_('wild06', 'GREEN MILE', 'ring', 4, 'ONE MORE FIELD', {}, [], ['6 TILES UNHURT GIVES 3 MANA']),
  N_('wild10', 'FUSEKEEPER', 'ring', 4, 'MIND THE WICK', {}, [], ['20% LESS FROM A BLAST NOBODY SET ON YOU']),
  N_('wild12', 'DUNE TREADS', 'boots', 4, 'THE SAND LETS GO', {}, [], ['A CURSE SLOWS YOU HALF AS LONG']),
  N_('wild15', 'EMBER VOW', 'amulet', 4, 'STEEL, THEN FIRE', {}, [], ['CHARGED HIT, THEN MAGIC HIT: 3 MANA BACK']),
  N_('wild22', 'MOTHER OF PEARL', 'gloves', 4, 'HOLD FAST', {}, [], ['A GUARDED BLOW GIVES 3 MANA']),
  N_('wild23', 'HOLLOW SIGIL', 'relic', 4, 'FILLED BY USE', {}, [], ['A PICKED-UP WEAPON HIT GIVES 2 MANA']),
  N_('wild25', 'HINGE GUARD', 'gloves', 4, 'SWING SHUT', {}, [], ['BLOCK: THE NEXT MAIN ATTACK RESTS 10% LESS']),
  N_('wild26', 'VERDICT PLATE', 'armor', 4, 'FACE THE COURT', {}, [], ['FULL GUARD: 15% LESS FROM A MONSTER AHEAD']),
  N_('wild27', 'LACE MANTLE', 'armor', 4, 'WOVEN AGAINST THE WEB', {}, [], ['THE FIRST ROOT EACH STAGE ONLY SLOWS YOU']),
  N_('wild28', 'QUIET SOLES', 'boots', 4, 'NOT A SOUND', {}, [], ['STAND A SECOND, THEN HIT: 4 GUARD BACK']),
  N_('wild30', 'MERIDIAN RING', 'ring', 4, 'KEEP THE DISTANCE', {}, [], ['20% LESS FROM A MONSTER 3 TILES OFF']),
  N_('wild31', 'MASK OF MIRTH', 'helmet', 4, 'THEY NEVER SEE IT', {}, [], ['8% MORE ON A MONSTER FROM BEHIND']),
  N_('wild34', 'NULL DIADEM', 'relic', 4, 'NOT YET', {}, [], ['ONCE A STAGE: A KILLING MONSTER BLOW LEAVES 1']),
  N_('wild35', 'WINTERGLASS', 'amulet', 4, 'WARM INSIDE', {}, [], ['MONSTER ICE HOLDS YOU HALF AS LONG']),
  N_('wild36', 'BELLHAMMER', 'weapon', 4, 'TOLL FOR THEM', {}, [], ['A CHARGED HIT STUNS AN ORDINARY MONSTER']),
  N_('wild13', 'SHIFT CAP', 'helmet', 4, 'BACK TO WORK', {}, [], ['BREAK A CRATE: THE NEXT CHARGE IS 10% QUICKER']),
  N_('wild18', 'REED NEEDLE', 'weapon', 4, 'KEEP YOUR DISTANCE', {}, [], ['HIT FROM 2 TILES: 10% MORE ON MONSTERS']),
  N_('wild20', 'CELLAR KEY', 'relic', 4, 'THE LAST RESERVE', {}, [], ['A KILL UNDER HALF HEALTH GIVES 4 HEALTH']),
  N_('wild37', 'ANVIL SEAL', 'gloves', 4, 'STRUCK AND STRIKING', {}, [], ['PICKED UP WEAPON HIT: 4 GUARD BACK']),
  N_('wild38', "CAPTAIN'S CHAIN", 'amulet', 4, 'FIRE, THEN BOARD', {}, [], ['OTHER WEAPON HIT, THEN MAIN HIT: 10% MORE']),
  N_('wild39', 'ASHEN CREST', 'helmet', 4, 'FINISH IT', {}, [], ['CHARGED HITS: 12% MORE ON WEAKENED MONSTERS']),
  N_('wild40', 'BRIAR CROWN', 'relic', 4, 'WHAT YOU FELL FEEDS A FRIEND', {}, [], ['A KILL HEALS A HURT FRIEND NEARBY BY 3']),
  N_('wild41', 'GLASS TONGUE', 'weapon', 4, 'SPEAK COLDLY', {}, [], ['MAGIC: 10% MORE ON A CHILLED MONSTER']),
  N_('wild42', "MINER'S CLAIM", 'ring', 4, 'ALL THAT GLITTERS', {}, [], ['BREAKING A CRATE GIVES 3 MANA']),
  N_('wild07', 'LAST PROCESSION', 'boots', 4, 'NOBODY WALKS THIS ROAD ALONE', {}, [], ['6% FASTER WHILE A FRIEND IS WITHIN 2 TILES'])
];
// cursed: a great gift with its price written beside it. Never in chests or shops, never put on by the game. Rare gear code carries both halves
const CURSED = [N_('hunger', 'CROWN OF HUNGER', 'helmet', 5, 'IT IS NEVER FULL', {}, [], ['CHARGED BLOWS: 15% MORE ON MONSTERS', 'CURSED: HEARTS HEAL 20% LESS']),
  N_('hollow', 'HOLLOW RING', 'ring', 5, 'IT ECHOES INSIDE', {}, [], ['MAGIC: 12% MORE ON MONSTERS', 'CURSED: MANA RETURNS 10% SLOWER']),
  N_('leadstep', 'LEADSTEP BOOTS', 'boots', 5, 'NOTHING MOVES YOU', {}, [], ['CURSED: 6% SLOWER'], undefined, { steady: .2 }),
  N_('thornmail', 'THORNMAIL OF SORROW', 'armor', 5, 'IT WEEPS SPINES', {}, [], ['A GUARDED MELEE BLOW ANSWERS WITH 8', 'CURSED: GUARD RETURNS 12% SLOWER']),
  N_('tithe', 'THE MISERS TITHE', 'relic', 5, 'COUNT EVERY COIN', {}, [], ['15% MORE KEEP GOLD FROM STAGES', 'CURSED: CRYSTALS GIVE 20% LESS MANA']),
  N_('echoamulet', 'ECHO AMULET', 'amulet', 5, 'LOUDEST WHEN EMPTY', {}, [], ['BELOW HALF MANA: MAGIC 15% MORE', 'CURSED: MAGIC COSTS 5 MORE MANA']),
  N_('knuckles', 'GLASS KNUCKLES', 'gloves', 5, 'HIT FIRST', {}, [], ['MAIN BLOWS: 12% MORE ON MONSTERS', 'CURSED: MONSTER MELEE HURTS 10% MORE']),
  N_('unsun', 'UNSETTING SUN', 'weapon', 5, 'NOON FOREVER', {}, [], ['CHARGED BLOWS: 15% MORE ON MONSTERS', 'CURSED: CHARGING TAKES 12% LONGER'])];
// wards: one for each warrior, its trigger is a defense that really worked
const WARDS = [
  N_('liongate', 'LIONGATE SHIELD', 'gloves', 4, 'THE GATE DOES NOT ASK', {}, [], ['A TIMED BLOCK RESTORES 6 GUARD'], 0),
  N_('gale', 'GALE FEATHER', 'boots', 4, 'THE WIND LEFT IT BEHIND', {}, [], ['AN EVADED BLOW MAKES YOU 8% FASTER'], 1),
  N_('runebound', 'RUNEBOUND AEGIS', 'relic', 4, 'THE RUNE PAYS BACK', {}, [], ['A BARRIER BLOCK RESTORES 4 MANA'], 2),
  N_('buckle', 'QUICKSTEP BUCKLE', 'boots', 4, 'ALREADY GONE', {}, [], ['AN ESCAPED BLOW MAKES YOU 8% FASTER'], 3),
  N_('oxhide', 'OXHIDE BRACERS', 'gloves', 4, 'THICK AS THE OX', {}, [], ['A BRACED BLOW RESTORES 5 GUARD'], 4),
  N_('firstlight', 'SHIELD OF FIRST LIGHT', 'relic', 4, 'FOR THE ONE BESIDE YOU', {}, [], ['COVERING AN ALLY RESTORES 6 GUARD'], 5),
  N_('ivoryward', 'IVORY WARD', 'relic', 4, 'WHAT BREAKS FEEDS YOU', {}, [], ['A BONE TAKING A BLOW RESTORES 4 MANA'], 6),
  N_('mercury', 'MERCURY CUFF', 'gloves', 4, 'NOTHING IS WASTED', {}, [], ['A CHANGED SHOT RESTORES 3 MORE MANA'], 7),
  N_('barkmantle', 'ANCIENT BARK MANTLE', 'armor', 4, 'OLD WOOD HOLDS', {}, [], ['WHO STRIKES YOUR BARK IS SLOWED'], 8),
  N_('powderbuckler', 'BLACKPOWDER BUCKLER', 'gloves', 4, 'KEEP IT DRY', {}, [], ['A KEG THAT CATCHES A MONSTER RESTORES 5 GUARD'], 9),
  N_('rimeplate', 'RIMEPLATE', 'armor', 4, 'COLD TO THE TOUCH', {}, [], ['WHO STRIKES YOUR ICE IS CHILLED'], 10),
  N_('emberglass', 'EMBERGLASS WARD', 'relic', 4, 'IT DRINKS THE FLAME', {}, [], ['A BURNED SHOT RESTORES 3 MANA'], 11),
  N_('smokeveil', 'VEIL OF SMOKE', 'boots', 4, 'THEY HIT THE SMOKE', {}, [], ['AN EVADED BLOW MAKES YOU 8% FASTER'], 12),
  N_('granite', 'GRANITE GAUNTLETS', 'gloves', 4, 'DUG FROM THE ROOT', {}, [], ['A BLOW IN STONE FORM RESTORES 5 GUARD'], 13),
  N_('prismirror', 'PRISMATIC MIRROR', 'relic', 4, 'SEVEN COLOURS BACK', {}, [], ['A TIMED REFLECTION RESTORES 4 MANA'], 14),
  N_('obsidian', 'OBSIDIAN BULWARK', 'armor', 4, 'NIGHT MADE SOLID', {}, [], ['A BLOW IN SOUL GUARD RESTORES 5 GUARD'], 15)
];
// Black Market exclusives: not in NAMED, so ordinary loot, regular shelves and test suits never roll them.
const MARKET_NAMED = [
  N_('market_breach', 'BREACHMAKER', 'weapon', 4, 'ONE MORE DOOR', { dmg: .09 }, [nth(5, 'crack', { r: 4, part: .35 }, 'blow')], ['EVERY 5TH WEAPON HIT CRACKS 4 TILES, 35%']),
  N_('market_echo', 'ECHO CIRCLET', 'helmet', 4, 'THE LAST WORD RETURNS', { regen: .65 }, [['cheap', 'spell', .12]], ['12% CHEAPER MAGIC'], undefined, { reflect: .18 }),
  N_('market_bastion', 'BASTION COAT', 'armor', 4, 'STAND WHILE THE WORLD MOVES', { dr: .06, guard: 12 }, [['burstout', '', { d: 18, rad: 2, w: 'quake' }]], ['LOWERING A STRUCK GUARD DEALS 18 WITHIN 2 TILES']),
  N_('market_fuse', 'FUSEKEEPER GAUNTLETS', 'gloves', 4, 'COUNT TO NONE', { uses: 3 }, [['draw', 'attack', .12], ['cd', 'blow', .06]], ['12% SHORTER CHARGE', '6% SHORTER REST BETWEEN WEAPON BLOWS']),
  N_('market_wayfarer', 'WAYFARER TREADS', 'boots', 4, 'EVERY CORNER IS A SECOND CHANCE', { speed: .05, env: .16 }, [['afterguard', '', { haste: 2 }]], ['DEFENDING MAKES YOU FAST FOR 2 SEC']),
  N_('market_gambit', 'GAMBLERS SIGNET', 'ring', 4, 'ONE MORE THROW', { chest: .08 }, [['crit', 'all', .07], ['jackpot', '', .06]], ['7% CHANCE TO HIT HALF AGAIN AS HARD', '6% OF YOUR KILLS DROP A GEM']),
  N_('market_mercy', 'MERCY CHALICE', 'relic', 4, 'A LITTLE FOR EVERYONE', { hp: 12 }, [nth(6, 'heal', { hp: 6 })], ['EVERY 6TH HIT HEALS YOU AND NEARBY COMPANIONS 6']),
  N_('market_anchor', 'ANCHORSTONE', 'amulet', 4, 'THE GROUND REMEMBERS', { hp: 18, res: .12 }, [], [], undefined, { steady: .25, revive: .12 }),
  N_('market_quill', 'THUNDER QUILL', 'relic', 4, 'SIGNED IN SPARKS', { regen: .45 }, [['sentry', '', { every: 6, d: 12, w: 'bolt' }]], ['A SPARK STRIKES A FOE FOR 12 EVERY 6 SEC']),
  N_('market_moon', 'MOONWARD MASK', 'helmet', 4, 'THE NIGHT OWES YOU ONE', { res: .1 }, [['ward', '', 28]], ['EVERY 28 SEC ONE BLOW DOES NOTHING']),
  N_('market_harvest', 'HARVEST BAND', 'ring', 4, 'EVERY FALLEN FOE LEAVES A SEED', { life: 1.2 }, [['kill', '', { mana: 4 }]], ['A KILL GIVES 4 MANA']),
  N_('market_banner', 'BANNER OF THE THREE', 'amulet', 4, 'THE LAST ONE STANDS WITH TWO', { hp: 10 }, [['rally', '', .07]], ['COMPANIONS NEAR YOU DEAL 7% MORE'], undefined, { share: .2 })
];
// named things added by later files (the Keep's secrets)
const EXTRA_NAMED = [];
const namedById = id => NAMED.find(u => u.id === id) || RARE_NAMED.find(u => u.id === id) || MARKET_NAMED.find(u => u.id === id) || CURSED.find(u => u.id === id) || WARDS.find(u => u.id === id) || EXTRA_NAMED.find(u => u.id === id), setById = id => SETS.find(s => s.id === id);

// ---------- the Mystic Forge: spare plain gear becomes material, and one small inscription for the gear you keep ----------
const MATNAME = { iron: 'IRON SHARDS', thread: 'WOVEN THREAD', glass: 'RUNEGLASS' };
const FORGE = {
  weapon: { n: 'KEEN EDGE', mat: 'iron', gold: 120, K: ['dmg', 'blow', .03] }, helmet: { n: 'STILL MIND', mat: 'glass', gold: 120, fx: { res: .04 } },
  armor: { n: 'LAYERED PLATE', mat: 'iron', gold: 140, fx: { dr: .02 } }, gloves: { n: 'FIRM GRIP', mat: 'iron', gold: 100, fx: { guard: 4 } },
  boots: { n: 'TRAIL STITCH', mat: 'thread', gold: 100, fx: { speed: .02 } }, ring: { n: 'SPARK ETCHING', mat: 'glass', gold: 140, fx: { regen: .2 } },
  amulet: { n: 'VITAL KNOT', mat: 'thread', gold: 140, fx: { hp: 5 } }, relic: { n: 'FOCUS RUNE', mat: 'glass', gold: 150, K: ['dmg', 'spell', .03] }
};
const Forge = {
  cost: 2,
  // only rolled gear up to Epic goes in: nothing named, nothing from a set, nothing already inscribed
  plain: g => !!g && g.id.startsWith('r.') && g.rar <= 3,
  worth: g => g.rar < 2 ? 1 : 2,
  mats: F => Object.assign({ iron: 0, thread: 0, glass: 0 }, F.mats),
  can(F, g) { const R = Forge.plain(g) && FORGE[g.slot]; return !!R && Forge.mats(F)[R.mat] >= Forge.cost && F.bank >= R.gold; },
  salvage(p, i) { const F = p.fw, g = gearById(F.inv[i]); if (!Forge.plain(g) || (F.locks || []).includes(F.inv[i])) return false; const M = Forge.mats(F); M[FORGE[g.slot].mat] += Forge.worth(g); F.mats = M; F.inv.splice(i, 1); SaveManager.save(); return true; },
  inscribe(p, i) { const F = p.fw, g = gearById(F.inv[i]); if (!Forge.can(F, g)) return false; const R = FORGE[g.slot], M = Forge.mats(F); M[R.mat] -= Forge.cost; F.mats = M; F.bank -= R.gold; p.gold = F.bank; F.inv[i] = 'i.' + g.id; SaveManager.save(); return true; }
};

const Equip = {
  // how much of its strength an item of this level has
  scale: lv => .5 + .5 * Math.pow(Math.min(100, Math.max(1, lv)) / 100, .7),
  made: new Map(),
  // from text to item. Whatever is not a real item gives undefined: a file or another device may say anything
  read(id) {
    if (typeof id !== 'string' || id.length > 60 || id[1] !== '.') return undefined; if (Equip.made.has(id)) return Equip.made.get(id);
    const g = Equip.build(id); if (Equip.made.size > 3000) Equip.made.clear(); Equip.made.set(id, g); return g;
  },
  num(t, lo, hi) { const n = /^\d{1,3}$/.test(t) ? +t : -1; return n >= lo && n <= hi ? n : -1; },
  build(id) {
    const q = id.split('.'), seed = q[q.length - 1]; if (!/^[0-9a-z]{1,7}$/.test(seed)) return undefined;
    if (q[0] === 'i') {   // an inscribed item: the same one, with the Forge's mark added
      const b = q[1] === 'r' && Equip.build(q.slice(1).join('.')); if (!b || b.rar > 3) return undefined; const R = FORGE[b.slot], fx = Object.assign({}, b.fx);
      for (const k in R.fx) fx[k] = Math.round(((fx[k] || 0) + R.fx[k]) * 1000) / 1000;
      return Object.freeze(Object.assign({}, b, { id, fx, K: R.K ? b.K.concat([R.K]) : b.K, own: b.own.concat('INSCRIBED: ' + R.n), inscribed: true }));
    } const r = new RNG(parseInt(seed, 36) >>> 0); let g;
    if (q[0] === 'r' && q.length === 6) {
      const slot = q[1], B = SLOTS.includes(slot) ? BASES[slot] : null, b = B ? Equip.num(q[2], 0, B.length - 1) : -1, rar = Equip.num(q[3], slot === 'relic' ? 2 : 0, 3), lv = Equip.num(q[4], 1, 100); if (b < 0 || rar < 0 || lv < 0) return undefined;
      g = Equip.start(id, slot, rar, lv); Equip.base(g, B[b], Equip.scale(lv) * GEARRANK[rar].k); const last = Equip.roll(g, r, GEARRANK[rar].props);
      if (rar === 3) { const L = SPECIALS.filter(s => s[0].split(' ').includes(slot)), s = r.pick(L); g.K.push([s[1], s[2], s[3]]); g.own.push(s[4]); }
      const M = MAKE[Math.min(3, Math.floor((lv - 1) / 25))]; g.n = g.name = r.pick(M) + ' ' + B[b][0] + (last ? ' OF ' + last : '');
    } else if (q[0] === 'u' && q.length === 4) {
      const u = namedById(q[1]), lv = Equip.num(q[2], 1, 100); if (!u || lv < 0) return undefined; g = Equip.start(id, u.slot, u.rar, lv); g.name = u.n; g.say = u.say; if (u.only !== undefined) g.only = u.only;
      Mods.add(g.fx, u.st); for (const k of u.K) g.K.push(k); g.own.push(...u.txt); if (u.fx) Object.assign(g.one, u.fx); if (!u.bare) Equip.roll(g, r, GEARRANK[u.rar].props);   // a bare thing is only what is written on it
    } else if (q[0] === 's' && q.length === 5) {
      const s = setById(q[1]), slot = q[2], lv = Equip.num(q[3], 1, 100); if (!s || !s.slots.includes(slot) || lv < 0) return undefined; g = Equip.start(id, slot, 3, lv); g.set = s.id; g.name = s.n + ' ' + s.piece[slot];
      Equip.base(g, BASES[slot].find(b => b[0] === s.piece[slot]), Equip.scale(lv) * GEARRANK[3].k); Equip.roll(g, r, 2);
    } else return undefined;
    for (const k in g.fx) g.fx[k] = k === 'hp' ? Math.round(g.fx[k]) : k === 'guard' || k === 'uses' ? Math.round(g.fx[k]) : Math.round(g.fx[k] * 1000) / 1000;
    return Object.freeze(g);
  },
  start: (id, slot, rar, lv) => ({ id, slot, rar, tier: rar + 1, lv, price: Math.round(GEARRANK[rar].price * Equip.scale(lv) / 5) * 5, fx: {}, K: [], one: {}, own: [], fresh: true }),
  base(g, b, k) { for (const s in b[1]) g.fx[s] = (g.fx[s] || 0) + b[1][s] * k; for (const [kind, on, v] of b[2] || []) g.K.push([kind, on, Equip.round(v * k)]); },
  round: v => v < 1 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10,
  // properties that have not been rolled yet, for this slot
  roll(g, r, n) {
    const L = PROPS.concat(PLOOK).filter(p => p[1].split(' ').includes(g.slot)); let last = ''; const k = .6 + .4 * Equip.scale(g.lv);
    for (; n > 0 && L.length; n--) { const [name, , how, lo, hi] = L.splice(r.int(0, L.length - 1), 1)[0], v = (lo + (hi - lo) * r.next()) * k; last = last || name;
      if (Array.isArray(how)) { const x = how[0] === 'thorns' || how[0] === 'gold' ? Math.max(1, Math.round(v)) : how[0] === 'dodge' ? Math.max(.01, Math.round(v * 100) / 100) : Math.max(.01, Equip.round(v)); g.K.push([how[0], how[1], how[2] ? { v: x, when: how[2] } : x]); } else if (LASTING[how]) g.fx[how] = (g.fx[how] || 0) + v; else g.one[how] = Math.max(.01, Equip.round(v)); }
    return last;
  },
  // ---------- words ----------
  say([k, on, v]) {
    if (k === 'dmg') return v.when ? '+' + PCT(v.v) + ' ' + (ONTXT[on] || '') + 'DAMAGE ' + WHENTXT[v.when] : '+' + PCT(v) + ' ' + (ONTXT[on] || '') + 'DAMAGE';
    if (k === 'cd') return PCT(v) + ' SHORTER REST BETWEEN BLOWS'; if (k === 'draw') return PCT(v) + ' SHORTER CHARGE'; if (k === 'cheap') return PCT(v) + ' CHEAPER MAGIC'; if (k === 'crit') return PCT(v) + ' CHANCE TO HIT HALF AGAIN AS HARD';
    if (k === 'manahit') return 'BLOWS GIVE ' + v + ' MANA'; if (k === 'thorns') return 'FOES WHO STRIKE YOU TAKE ' + v; if (k === 'dodge') return PCT(v) + ' OF BLOWS MISS YOU'; if (k === 'gold') return 'TREASURE GIVES ' + v + ' MORE GOLD'; return '';
  },
  one: { steady: v => 'PUSHED ' + PCT(v) + ' LESS', reflect: v => PCT(v) + ' OF BLOCKED SHOTS FLY BACK', heart: v => 'HEARTS HEAL ' + v + ' MORE', share: v => 'COMPANIONS GET ' + PCT(v) + ' OF YOUR HEARTS', revive: v => 'REVIVE COMPANIONS ' + PCT(v) + ' FASTER' },
  // every line of an item, the special ones first
  lines(g) {
    if (!g.fresh) return Object.entries(g.fx).map(([k, v]) => FXNAME[k](v)); const out = g.own.slice(), told = g.own.length && NAMED.concat(MARKET_NAMED, EXTRA_NAMED).some(u => u.n === g.name) ? namedById(g.id.split('.')[1]).K.length : 0;
    for (const k in g.fx) out.push(FXNAME[k](g.fx[k])); g.K.slice(told).forEach(q => { const t = Equip.say(q); if (t) out.push(t); }); for (const k in g.one) if (Equip.one[k]) out.push(Equip.one[k](g.one[k])); return out;
  },
  text: g => Equip.lines(g).join(', '),
  brief(g) { const L = Equip.lines(g); return L[0] + (L.length > 1 ? ' AND ' + (L.length - 1) + ' MORE' : ''); },   // for narrow lists
  rarity: g => GEARRANK[g.fresh ? g.rar : Math.min(4, g.tier - 1)],
  // ---------- what a warrior wears ----------
  worn: (m, slot, g) => SLOTS.map(s => s === slot ? g : gearById(m.gear[s])).filter((q, i) => q && q.slot === SLOTS[i]),   // with slot and g: as if that were worn there
  setsOf(L) { const n = {}; for (const g of L) if (g.set) n[g.set] = (n[g.set] || 0) + 1; return SETS.filter(s => n[s.id]).map(s => ({ s, n: n[s.id] })); },
  // lasting strengths of all of it, into the sum Fellow.bonus keeps
  lasting(L, out) { for (const g of L) Mods.add(out, g.fx); for (const { s, n } of Equip.setsOf(L)) { if (n >= 2) Mods.add(out, s.two[0]); if (n >= 4) Mods.add(out, s.four[0]); } return out; },
  // the effects of the moment
  effects(L) {
    const all = []; L.forEach(g => (g.K || []).forEach((k, i) => all.push([g.id + '#' + i, k]))); for (const { s, n } of Equip.setsOf(L)) { if (n >= 2) s.two[1].forEach((k, i) => all.push(['set2.' + s.id + i, k])); if (n >= 4) s.four[1].forEach((k, i) => all.push(['set4.' + s.id + i, k])); } return all;
  },
  // skills and equipment become one sheet
  lend(p, cls, w) {
    const L = Equip.worn(Fellow.entry(p, cls)), all = Equip.effects(L), one = {}; for (const g of L) for (const k in g.one || {}) one[k] = (one[k] || 0) + g.one[k]; if (!all.length && !Object.keys(one).length) return w;
    for (const k in one) w[k] = Math.min(MODS.single[k] || one[k], (w[k] || 0) + one[k]);
    if (all.length) { const K = {}; for (const k in w.K || {}) K[k] = w.K[k].slice(); for (const [id, [k, on, v]] of all) (K[k] || (K[k] = [])).push({ id, on, v: k === 'dmg' && typeof v === 'number' ? { v } : v }); w.K = K; }
    w.worn = true; return w;
  },
  // ---------- finding it ----------
  odds(luck, least, most) { return GEARRANK.map((r, i) => i < least || i > most ? 0 : r.odds * Math.pow(1 + Math.min(15, luck) * .05, i)); },
  // one item. r: random numbers, lv: the level of the finder, luck: how far they have come
  find(r, lv, luck, o) {
    o = Object.assign({ least: 0, most: luck >= 8 ? 6 : luck >= 2 ? 5 : 4, party: [] }, o); const W = Equip.odds(luck, o.least, o.most), sum = W.reduce((a, b) => a + b, 0); let x = r.next() * sum, rar = 0; while (rar < 6 && (x -= W[rar]) > 0) rar++; while (!W[rar]) rar--;
    const seed = r.int(1, 2e9).toString(36), L = Math.max(1, Math.min(100, lv + r.int(-3, 3)));
    if (rar >= 4) { const pool = NAMED.filter(u => u.rar === rar && (u.only === undefined || o.party.includes(u.only))); return ['u', r.pick(pool).id, L, seed].join('.'); }
    if (rar === 3 && r.next() < .35) { const s = r.pick(SETS); return ['s', s.id, r.pick(s.slots), L, seed].join('.'); }
    const slot = r.pick(rar < 2 ? SLOTS.slice(0, 7) : SLOTS); return ['r', slot, r.int(0, BASES[slot].length - 1), rar, L, seed].join('.');
  },
  level: p => Math.max(...Fellow.party(p).map(c => Fellow.entry(p, c).level)),
  // a full suit of one rarity, for measuring
  dress(p, cls, name, seed) {
    const r = new RNG(seed), rar = Math.max(0, GEARRANK.findIndex(q => q.n.toLowerCase() === name)), m = Fellow.entry(p, cls), lv = m.level, tail = () => r.int(1, 2e9).toString(36);
    for (const slot of SLOTS) { const u = NAMED.filter(u => u.slot === slot && u.rar <= rar && u.rar >= 4 && (u.only === undefined || u.only === cls)).sort((a, b) => b.rar - a.rar), top = u.filter(q => q.rar === u[0].rar), low = Math.max(slot === 'relic' ? 2 : 0, Math.min(3, rar)); m.gear[slot] = rar >= 4 && u.length ? ['u', r.pick(top).id, lv, tail()].join('.') : ['r', slot, r.int(0, BASES[slot].length - 1), low, lv, tail()].join('.'); }
  },
  // ---------- in the maze: what only equipment does ----------
  // a blow has landed
  landed(p, atk, e, alive, was) {
    const K = k => Legends.K(p, k).filter(q => Legends.fits(q.on, atk.ab)), ex = tx(e), ey = ty(e);
    for (const q of K('nth')) if (Legends.first(p, q.id, atk)) { const N = p.nth || (p.nth = {}); if ((N[q.id] = (N[q.id] || 0) + 1) >= q.v.n) { N[q.id] = 0; Equip.act(p, atk, e, q.v); } }
    if (was.held) for (const q of K('shatter')) if (Legends.first(p, q.id, atk)) { Legends.ring(Legends.extra(atk, q.v.part), ex, ey, q.v.rad, p.cls); G.fx.push({ k: 'splat', x: e.x, y: e.y, c: 10, w: 'ice', t: .4, d: .4 }); sfx('ice'); }
    if (alive) return;
    for (const q of K('killburst')) if (Legends.first(p, q.id, atk) && Legends.ready(p, q.id, .4)) { const a = Legends.extra(atk, q.v.part); Legends.later(.1, () => { Legends.ring(a, ex, ey, q.v.rad, p.cls); G.fx.push({ k: 'boom', x: e.x, y: e.y, t: .3 }); G.shake = Math.max(G.shake, .1); sfx(q.v.w === 'fire' ? 'boom' : 'slam'); }); }
    for (const q of K('pool')) if (Legends.ready(p, q.id, 1)) { const T_ = areaTiles(ex, ey, 1); for (let i = 1; i <= q.v.n; i++) Legends.later(i * .6, () => { hitArea(guardBlow(p, q.v.d, { skill: 1 }), T_, e.x, e.y, true); G.fx.push({ k: 'zone', tiles: T_, t: .3 }, { k: 'wv', x: e.x, y: e.y, r: 1, c: 7, t: .4, d: .4 }); }); sfx('poison'); }
  },
  act(p, atk, e, v) {
    const ex = tx(e), ey = ty(e), a = v.part ? Legends.extra(atk, v.part) : null, on = L => { for (const o of L) { G.fx.push({ k: 'arc', x0: e.x, y0: e.y, x1: o.x, y1: o.y, t: .2 }); strike(a, o, e.x, e.y); } };
    if (v.act === 'ring') { Legends.ring(a, tx(p), ty(p), v.rad, p.cls); G.fx.push({ k: 'blades', x: p.x, y: p.y, r: v.rad, t: .45, d: .45 }); sfx('swing'); }
    else if (v.act === 'chain') { on(Legends.around(e, v.count, 4)); sfx('zap'); }
    else if (v.act === 'stars') { const L = [e, ...Legends.around(e, v.count - 1, 6)].filter(o => G.enemies.includes(o)); for (const o of L) G.fx.push({ k: 'drop', x: o.x, y: o.y, c: p.cls, w: 'bolt', t: .35, d: .35 }); Legends.later(.3, () => { for (const o of L) if (G.enemies.includes(o)) strike(a, o, o.x, o.y); sfx('lightning'); }); }
    else if (v.act === 'twin') Legends.later(.2, () => { if (!G.enemies.includes(e)) return; G.fx.push({ k: 'slash', x: e.x + DX[atk.dir] * 12, y: e.y + DY[atk.dir] * 12, d: turnDir(atk.dir, 180), t: .2, dur: .2, w: 'dagger', flip: 1, pw: 0, len: 1, cls: -1 }); strike(a, e, e.x + DX[atk.dir] * 12, e.y + DY[atk.dir] * 12); sfx('swing'); });
    else if (v.act === 'heal') { for (const q of [p, ...Legends.near(p, 5)]) if (Legends.mend(q, v.hp, 1)) Legends.glow(q); sfx('heart'); }
    else if (v.act === 'drink') { if (Legends.mend(p, v.hp, 1)) Legends.glow(p); }
    else if (v.act === 'root') { for (const o of [e, ...Legends.around(e, 99, v.rad)]) if (G.enemies.includes(o)) applyStatus(o, { root: v.t }); G.fx.push({ k: 'wv', x: e.x, y: e.y, r: v.rad, c: p.cls, t: .5, d: .5 }); sfx('summon'); }
    else if (v.act === 'crack') { const T_ = lineTiles(ex, ey, atk.dir, v.r).tiles; hitArea(a, T_, e.x, e.y, true); if (T_.length) G.fx.push({ k: 'crk', tiles: T_, d: atk.dir, c: p.cls, w: 'rock', t: .6, d_: .6 }); sfx('slam'); }
    else if (v.act === 'cross') { Legends.rays(a, ex, ey, [0, 1, 2, 3], v.r); sfx('zap'); }
    else if (v.act === 'shot') { a.hit.add(e); a.ab = Object.assign({}, a.ab, { g: 'proj', kind: v.kind || 'arrow', spd: 14, r: v.r, pierce: 2, rad: 0, st: null }); shootAbility(p, a, a.ab, atk.dir, ...fromOf(p, atk.dir)); sfx('cannon'); }
  },
  felled(p, e) {
    if (Legends.K(p, 'grow').length) { if (p.growG !== G) { p.growG = G; p.growN = 0; } p.growN++; }
    for (const q of Legends.K(p, 'shade')) { p.hideT = q.v; p.ripT = 3; }
  },
  // a summoned friend is gone
  fallen(m) {
    if (m.look) return; for (const q of Legends.K(m.own, 'boneburst')) if (Math.random() < q.v.chance) { const x = Math.floor(m.x / TS), y = Math.floor(m.y / TS); Legends.ring(guardBlow(m.own, q.v.d, { skill: 1 }), x, y, q.v.rad, m.own.cls); G.fx.push({ k: 'boom', x: m.x, y: m.y, t: .3 }); sfx('boom'); }
  },
  // a stage begins
  begin(q) { if (Legends.K(q, 'firststone').length) q.stones = Math.max(q.stones, 1); }
};
