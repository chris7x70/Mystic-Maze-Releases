'use strict';
// ===== The Path of Legends: the trees of the other warriors. Data only; what each kind does is in legends.js =====
// S(id, name, one line, kind, where, strength at rank 1-3, text, icon). where: normal charged magic cmagic, blow (first two), spell (last two), all.
// In a text {} is the strength, {%} the strength as a percentage, {key} or {key%} one part of it. Three texts: one for each rank.
const fillIn = (t, v) => t.replace(/\{(\w*)(%?)\}/g, (m, k, p) => { const x = k === '' ? v : v[k]; return p ? tpct(x) : String(x); });
const S_ = (id, n, say, k, on, v, t, icon) => ({ id, n, say, k, on, v, icon, txt: (x, r) => Array.isArray(t) ? t[(r || v.indexOf(x) + 1) - 1] : fillIn(t, x) });
const F_ = (id, n, say, fx, v, t, icon) => Object.assign(S_(id, n, say, undefined, '', v, t, icon), { fx });   // an effect the Paladin already had, or a lasting bonus
const LESS = [.03, .06, .1], SOME = [.05, .1, .15], WEAK = [.12, .22, .35], HEARTS = ['+1 HEART', '+2 HEARTS', '+3 HEARTS'];

TREES[0] = [ // ---------- KNIGHT ----------
  { n: 'SWORDMASTER', skills: [
    F_('keen', 'HONED EDGE', 'PUT AN EDGE ON EVERY SWING', 'melee', SOME, '+{%} WEAPON DAMAGE', 'sword+up'),
    S_('flow', 'FLOWING STRIKES', 'NEVER LET THE BLADE REST', 'combo', 'blow', [.03, .04, .05], '+{%} FOR EACH HIT IN A ROW, UP TO 5', 'swords+plus'),
    S_('point', 'LONG POINT', 'CATCH FOES ACROSS A GAP', 'mod', '', [[['normal', { r: 1 }]], [['normal', { r: 1, tip: 1 }]], [['normal', { r: 2, tip: 1 }]]], ['SWORD SLASH REACHES 1 TILE FARTHER', 'AND STRIKES BESIDE ITS TIP', 'SWORD SLASH REACHES 2 TILES FARTHER'], 'steel'),
    S_('hands', 'QUICK HANDS', 'THE NEXT CUT IS ALREADY COMING', 'cd', 'normal', [.06, .12, .18], 'SWORD SLASH IS {%} FASTER', 'gloves+clock'),
    S_('draw', 'FAST DRAW', 'STRENGTH WITHOUT THE WAIT', 'draw', 'attack', WEAK, 'POWER SLASH CHARGES {%} FASTER', 'sword+clock'),
    S_('wind', 'RIFT CUT', 'SEND A CUT ALONG THE FLOOR', 'wave', 'charged', [[2, .3], [3, .35], [4, .45]], 'POWER SLASH SENDS A WAVE: {0} TILES, {1%}', 'sword+wind'),
    F_('finish', 'FINAL INCH', 'FINISH WOUNDED FOES WITH A TAP', 'low', WEAK, '+{%} DAMAGE BELOW 35% HEALTH', 'exec'),
    S_('stroke', 'RETURN STROKE', 'A GHOST BLADE RETRACES THE CUT', 'echo', 'charged', [{ n: 1, part: .25 }, { n: 1, part: .35 }, { n: 1, part: .45 }], 'A GHOST SWORD REPEATS POWER SLASH, {part%}', 'swords+star'),
    S_('rip', 'RIPOSTE', 'BLOCK, THEN ANSWER', 'riposte', 'blow', [.15, .25, .35], '+{%} ON YOUR BLOW AFTER A BLOCK', 'shield+sword'),
    S_('crown', 'CROWN OF BLADES', 'A THIRD CUT STRIKES ALL AROUND', 'crown', 'normal', [{ rad: 2, part: .3 }, { rad: 3, part: .4 }, { rad: 4, part: .5 }], 'EVERY 3RD SLASH HITS ALL IN {rad} TILES, {part%}', 'bladecrown')
  ] },
  { n: 'ROYAL DEFENDER', skills: [
    F_('kplate', 'ROYAL PLATE', 'FORGED FOR A KING', 'dr', LESS, '{%} LESS HARM', 'armor+crown'),
    F_('kwall', 'LIGHT GRIP', 'HOLD THE LINE FOR LONGER', 'block', [.12, .24, .36], 'BLOCKING COSTS {%} LESS GUARD', 'tower'),
    F_('rim', 'POLISHED RIM', 'TURN LATE BLOCKS INTO REFLECTIONS', 'reflect', [.2, .4, .6], '{%} OF LATE SHOT BLOCKS FLY BACK', 'mirror'),
    F_('kfirm', 'GATE SPIKES', 'KEEP YOUR FOOTING IN A DOORWAY', 'steady', [.4, .7, 1], ['PUSHED 40% LESS', 'PUSHED 70% LESS', 'YOU CANNOT BE PUSHED'], 'steady'),
    F_('kslam', 'IRON REPLY', 'LOWER YOUR SHIELD WITH A THUMP', 'bash', [10, 16, 22], '{} DAMAGE WHEN YOU LOWER THE SHIELD', 'bash'),
    S_('kcrowd', 'STEEL RESOLVE', 'THE MORE, THE BETTER', 'armor', 'crowd', [.1, .18, .25], '{%} LESS HARM WITH 3 FOES NEAR', 'armor+skull'),
    F_('file', 'RANK AND FILE', 'COVER FRIENDS IN THE FRONT LINE', 'dome', [1, 2, 3], ['YOUR GUARD COVERS FRIENDS WITHIN 1 TILE', 'YOUR GUARD COVERS FRIENDS WITHIN 2 TILES', 'YOUR GUARD COVERS FRIENDS WITHIN 3 TILES'], 'dome'),
    S_('kwind', 'SECOND WIND', 'ONE MORE BREATH', 'wind', '', [15, 25, 40], 'HEALS {} BELOW 35%, EVERY 30 SEC', 'heart+wind'),
    S_('kspike', 'SPIKED SHIELD', 'STRIKE ME AND BLEED', 'thorns', '', [4, 7, 10], 'FOES WHO STRIKE YOU TAKE {}', 'shield+fang'),
    S_('castle', 'CASTLE OF ONE', 'BLOCK THREE BLOWS TO RING THE KEEP', 'castle', '', [{ rad: 2, d: 14 }, { rad: 3, d: 22 }, { rad: 4, d: 30 }], 'EVERY 3RD BLOCK: {d} DAMAGE WITHIN {rad} TILES', 'castle')
  ] },
  { n: 'COMMANDER', skills: [
    S_('cry', 'WAR CRY', 'THEY FIGHT HARDER NEAR YOU', 'rally', '', SOME, 'COMPANIONS NEAR YOU DEAL +{%}', 'horn'),
    S_('quarry', 'KINGS QUARRY', 'MARK A TARGET FOR YOUR FELLOWSHIP', 'quarry', 'magic', [.1, .18, .25], 'SWORD BEAM MARKS 1 FOE: FRIENDS DEAL +{%}', 'target'),
    F_('medic', 'SOUND THE HORN', 'BRING FRIENDS BACK INTO THE FIGHT', 'revive', [.25, .45, .6], 'REVIVE COMPANIONS {%} FASTER', 'redeem'),
    S_('order', 'CLOSE ORDER', 'STAY TOGETHER TO SOFTEN BLOWS', 'order', '', [{ r: 2, b: .06 }, { r: 3, b: .1 }, { r: 4, b: .15 }], 'FRIENDS WITHIN {r} TILES TAKE {b%} LESS', 'shield+crown'),
    S_('cheer', 'ENCOURAGE', 'A LIGHT TO FOLLOW', 'aid', 'magic', [6, 10, 14], 'SWORD BEAM HEALS NEAR COMPANIONS {}', 'horn+heart'),
    S_('drill', 'DRILLED RANKS', 'STRIKE AS ONE', 'tempo', '', [.06, .12, .18], 'COMPANIONS NEAR YOU STRIKE {%} FASTER', 'swords+clock'),
    S_('flag', 'BATTLE STANDARD', 'RALLY TO THE FLAG', 'flag', 'cmagic', [{ t: 6, b: .1 }, { t: 8, b: .15 }, { t: 10, b: .2 }], 'ROYAL CROSS PLANTS A FLAG: +{b%}, {t} SEC', 'flag'),
    S_('spoils', 'SHARED VICTORY', 'YOUR WIN IS THEIR WIN', 'spoils', '', [2, 4, 6], 'YOUR KILLS HEAL THE WHOLE PARTY {}', 'crown+heart'),
    S_('knights', 'THE KINGS CALL', 'GHOSTS OF THE ROYAL GUARD', 'summon', 'cmagic', [{ n: 1, d: 8, life: 8, look: 'knight' }, { n: 1, d: 8, life: 14, look: 'knight' }, { n: 2, d: 8, life: 12, look: 'knight' }], ['ROYAL CROSS CALLS A GHOST KNIGHT, 8 SEC', 'ROYAL CROSS CALLS A GHOST KNIGHT, 14 SEC', 'ROYAL CROSS CALLS 2 GHOST KNIGHTS, 12 SEC'], 'crown+sword'),
    S_('three', 'THREE STANDARDS', 'YOUR FRIENDS ECHO THE ROYAL CROSS', 'standards', 'cmagic', [{ r: 2, part: .25 }, { r: 3, part: .35 }, { r: 4, part: .5 }], 'FRIENDS SEND A CROSS TOO: {r} TILES, {part%}', 'banners')
  ] }
];

TREES[1] = [ // ---------- RANGER ----------
  { n: 'MARKSMAN', skills: [
    F_('eyes', 'SHARP EYES', 'SEE IT, HIT IT', 'melee', SOME, '+{%} ARROW DAMAGE', 'eye+up'),
    S_('far', 'LONG SHOT', 'DISTANCE IS A WEAPON', 'dmg', 'all', [{ when: 'far', v: .1 }, { when: 'far', v: .18 }, { when: 'far', v: .25 }], '+{v%} FROM 4 TILES AWAY OR MORE', 'bow+up'),
    S_('steadyh', 'STEADY HAND', 'BREATHE OUT, LET GO', 'draw', 'attack', WEAK, 'PIERCING ARROW CHARGES {%} FASTER', 'bow+clock'),
    S_('broad', 'BROADHEADS', 'ONE ARROW, MANY FOES', 'mod', '', [[['normal', { pierce: 1 }]], [['blow', { pierce: 1 }]], [['blow', { pierce: 2 }]]], ['QUICK ARROW GOES THROUGH 1 FOE', 'PIERCING ARROW GOES THROUGH 1 MORE TOO', 'BOTH GO THROUGH ANOTHER ONE'], 'arrow+plus'),
    S_('crit', 'WEAK SPOT', 'THERE IS ALWAYS A GAP', 'crit', 'all', SOME, '{%} CHANCE TO HIT HALF AGAIN AS HARD', 'target+star'),
    S_('pin', 'PINNING SHOT', 'STAY WHERE YOU ARE', 'mod', '', [[['charged', { st: { root: .5 } }]], [['charged', { st: { root: .9 } }]], [['charged', { st: { root: 1.3 } }]]], ['PIERCING ARROW PINS FOES FOR 0.5 SEC', 'PIERCING ARROW PINS FOES FOR 0.9 SEC', 'PIERCING ARROW PINS FOES FOR 1.3 SEC'], 'arrow+shield'),
    S_('barb', 'BARBED ARROWS', 'THEY DO NOT COME OUT', 'dot', 'blow', [2, 4, 6], '{} DAMAGE A SECOND FOR 3 SEC', 'arrow+drop'),
    S_('giant', 'GIANT SLAYER', 'BIGGER IS EASIER TO HIT', 'dmg', 'all', [{ when: 'big', v: .1 }, { when: 'big', v: .2 }, { when: 'big', v: .3 }], '+{v%} AGAINST BOSSES AND LARGE FOES', 'bow+skull'),
    S_('bounce', 'RICOCHET', 'WALLS ARE FRIENDS TOO', 'arc', 'normal', [{ n: 1, part: .25 }, { n: 1, part: .35 }, { n: 1, part: .5 }], 'QUICK ARROW BOUNCES TO 1 MORE FOE, {part%}', 'arrow+wind'),
    S_('rain', 'RAIN OF ARROWS', 'THE SKY GOES DARK', 'strike', 'charged', [{ n: 2, part: .4, w: 'arrow' }, { n: 3, part: .4, w: 'arrow' }, { n: 4, part: .4, w: 'arrow' }], 'PIERCING ARROW CALLS ARROWS ON {n} FOES', 'arrow+star')
  ] },
  { n: 'BEASTMASTER', skills: [
    S_('wolf', 'WOLF COMPANION', 'YOU ARE NEVER ALONE', 'pet', '', [5, 8, 11], 'A WOLF HUNTS WITH YOU: {} A BITE', 'wolf'),
    S_('pack', 'PACK HUNTER', 'TOGETHER', 'dmg', 'all', [{ when: 'pack', v: .05 }, { when: 'pack', v: .1 }, { when: 'pack', v: .15 }], '+{v%} WITH A COMPANION OR WOLF NEAR', 'wolf+plus'),
    F_('wildh', 'WILD HEART', 'RAISED BY THE FOREST', 'hp', [20, 40, 60], HEARTS, 'heart+leaf'),
    S_('ham', 'HAMSTRING', 'NOWHERE TO RUN', 'petslow', '', [1, 2, 3], 'WOLF BITES SLOW FOES FOR {} SEC', 'fang+clock'),
    S_('bond', 'BLOOD BOND', 'IT SHARES THE HUNT', 'petheal', '', [1, 2, 3], 'WOLF BITES HEAL YOU {}', 'fang+heart'),
    S_('paws', 'SWIFT PAWS', 'FASTER THAN FEAR', 'petfast', '', [.15, .3, .45], 'YOUR WOLF BITES {%} MORE OFTEN', 'wolf+wind'),
    S_('falcon', 'FALCON', 'DEATH FROM ABOVE', 'sentry', '', [{ every: 6, d: 8, w: 'arrow' }, { every: 5, d: 12, w: 'arrow' }, { every: 4, d: 16, w: 'arrow' }], 'A FALCON STRIKES FOR {d} EVERY {every} SEC', 'falcon'),
    S_('gdog', 'GUARD DOG', 'IT WATCHES YOUR BACK', 'armor', 'pet', [.06, .1, .15], '{%} LESS HARM WITH YOUR WOLF NEAR', 'wolf+shield'),
    S_('scent', 'SCENT OF BLOOD', 'THE WEAK ARE PREY', 'petlow', '', [.2, .35, .5], 'WOLF BITES +{%} BELOW 35% HEALTH', 'fang+drop'),
    S_('call', 'CALL OF THE PACK', 'THE FOREST ANSWERS', 'summon', 'cmagic', [{ n: 1, d: 8, life: 10, look: 'wolf' }, { n: 2, d: 8, life: 10, look: 'wolf' }, { n: 3, d: 8, life: 10, look: 'wolf' }], 'ARROW BARRAGE CALLS {n} MORE, {life} SEC', 'wolf+moon')
  ] },
  { n: 'WINDRUNNER', skills: [
    F_('fleet', 'FLEET FOOT', 'BARELY TOUCHING THE FLOOR', 'speed', [.04, .08, .12], '+{%} SPEED', 'boot+up'),
    S_('tail', 'TAILWIND', 'THE WIND CARRIES YOU', 'afterguard', '', [{ haste: 1 }, { haste: 2 }, { haste: 3 }], 'WINDSTEP MAKES YOU FAST FOR {haste} SEC', 'wind+up'),
    S_('light', 'LIGHT STEP', 'NOT WHERE YOU WERE', 'dodge', '', [.05, .09, .13], '{%} OF BLOWS MISS YOU', 'boot+star'),
    F_('breath', 'EASY BREATH', 'READY AGAIN', 'swift', [.15, .3, .45], 'WINDSTEP IS READY {%} SOONER', 'wind+clock'),
    S_('part', 'PARTING SHOT', 'A GIFT ON THE WAY OUT', 'afterguard', '', [{ shot: 10 }, { shot: 15 }, { shot: 20 }], 'WINDSTEP LOOSES AN ARROW FOR {shot}', 'arrow+boot'),
    S_('nock', 'QUICK NOCK', 'ONE FLOWS INTO THE NEXT', 'cd', 'normal', [.06, .12, .18], 'QUICK ARROW IS {%} FASTER', 'arrow+clock'),
    S_('hitrun', 'HIT AND RUN', 'NEVER STAND STILL', 'stride', 'hit', [.08, .14, .2], 'MOVE {%} FASTER FOR 2 SEC AFTER A HIT', 'boot+wind'),
    S_('split', 'SPLIT WIND', 'FIVE WHERE THREE FLEW', 'spread', 'magic', [{ part: .3 }, { part: .4 }, { part: .5 }], 'TRIPLE SHOT ADDS 2 SIDE ARROWS OF {part%}', 'wind+arrow'),
    S_('second', 'SECOND BREATH', 'THE WIND GIVES BACK', 'free', 'spell', [.1, .2, .3], '{%} CHANCE THAT MAGIC COSTS NO MANA', 'wind+drop'),
    S_('eye', 'EYE OF THE STORM', 'CALM ONLY IN THE MIDDLE', 'afterguard', '', [{ d: 14, rad: 1, kb: 1 }, { d: 20, rad: 1, kb: 1 }, { d: 28, rad: 2, kb: 1 }], 'WINDSTEP STRIKES ALL AROUND FOR {d}', 'eye+wind')
  ] }
];

TREES[2] = [ // ---------- WIZARD ----------
  { n: 'STORMCALLER', skills: [
    S_('air', 'CHARGED AIR', 'YOUR HAIR STANDS ON END', 'dmg', 'spell', [{ v: .05 }, { v: .1 }, { v: .15 }], '+{v%} LIGHTNING DAMAGE', 'bolt+up'),
    S_('fork', 'FORKED LIGHTNING', 'IT NEVER STRIKES JUST ONCE', 'arc', 'magic', [{ n: 1, part: .3 }, { n: 1, part: .45 }, { n: 2, part: .45 }], 'LIGHTNING LEAPS TO {n} MORE, {part%}', 'bolt+plus'),
    S_('static', 'STATIC', 'THEY FORGET HOW TO MOVE', 'mod', '', [[['magic', { st: { stun: .3 } }]], [['magic', { st: { stun: .5 } }]], [['spell', { st: { stun: .8 } }]]], ['LIGHTNING BOLT STUNS FOR 0.3 SEC', 'LIGHTNING BOLT STUNS FOR 0.5 SEC', 'ALL LIGHTNING STUNS FOR 0.8 SEC'], 'bolt+clock'),
    S_('larc', 'LONG ARC', 'FROM ONE END TO THE OTHER', 'mod', '', [[['magic', { r: 2 }]], [['spell', { r: 2 }]], [['spell', { r: 4 }]]], ['LIGHTNING BOLT REACHES 2 TILES FARTHER', 'THUNDER CROSS REACHES 2 FARTHER TOO', 'BOTH REACH 4 TILES FARTHER'], 'bolt+wind'),
    S_('conduct', 'CONDUCTOR', 'HELD FAST, HIT HARD', 'dmg', 'all', [{ when: 'held', v: .1 }, { when: 'held', v: .2 }, { when: 'held', v: .3 }], '+{v%} AGAINST STUNNED OR SLOWED FOES', 'target+bolt'),
    S_('sshield', 'STORM SHIELD', 'TOUCH IT AND SEE', 'thorns', '', [4, 7, 10], 'FOES WHO STRIKE YOU TAKE {}', 'shield+bolt'),
    S_('clap', 'THUNDERCLAP', 'FIRST THE LIGHT, THEN THIS', 'blast', 'charged', [{ part: .3, rad: 1 }, { part: .4, rad: 1 }, { part: .5, rad: 1 }], 'GREATER BOLT BURSTS FOR {part%} AROUND', 'orb+bolt'),
    S_('gather', 'GATHERING STORM', 'EVERY FALL FEEDS IT', 'kill', '', [{ mana: 4 }, { mana: 8 }, { mana: 12 }], 'A KILL GIVES {mana} MANA', 'skull+drop'),
    S_('living', 'LIVING LIGHTNING', 'IT HAS A MIND OF ITS OWN', 'sentry', '', [{ every: 6, d: 8, w: 'bolt' }, { every: 5, d: 11, w: 'bolt' }, { every: 4, d: 14, w: 'bolt' }], 'A SPARK STRIKES FOR {d} EVERY {every} SEC', 'orb+star'),
    S_('throne', 'THRONE OF THUNDER', 'THE SKY OBEYS', 'strike', 'magic', [{ n: 1, part: .4, w: 'bolt' }, { n: 2, part: .4, w: 'bolt' }, { n: 3, part: .4, w: 'bolt' }], 'LIGHTNING BOLT CALLS THUNDER ON {n} FOES', 'bolt+crown')
  ] },
  { n: 'ARCANIST', skills: [
    F_('well', 'DEEP WELL', 'THERE IS ALWAYS MORE', 'regen', [.6, 1.2, 2], '+{} MANA A SECOND', 'orb+plus'),
    S_('thrift', 'MEASURED WORDS', 'NOTHING WASTED', 'cheap', 'spell', [.08, .15, .22], 'SPELLS COST {%} LESS MANA', 'book'),
    S_('chant', 'SWIFT CHANT', 'SKIP THE LONG WORDS', 'draw', 'spec', WEAK, 'THUNDER CROSS CHARGES {%} FASTER', 'book+clock'),
    S_('siphon', 'SIPHON', 'TAKE WHAT YOU NEED', 'manahit', 'normal', [2, 3, 5], 'ARCANE BOLT GIVES {} MANA ON A HIT', 'orb+drop'),
    S_('seek', 'SEEKING BOLT', 'IT KNOWS THE WAY', 'mod', '', [[['normal', { home: 2 }]], [['blow', { home: 2 }]], [['blow', { home: 3, r: 2 }]]], ['ARCANE BOLT TURNS TOWARD FOES', 'GREATER BOLT TURNS TOWARD FOES TOO', 'BOTH TURN HARDER AND FLY 2 FARTHER'], 'orb+eye'),
    S_('over', 'OVERFLOW', 'FULL TO THE BRIM', 'dmg', 'all', [{ when: 'mana', v: .08 }, { when: 'mana', v: .15 }, { when: 'mana', v: .22 }], '+{v%} WITH 60 MANA OR MORE LEFT', 'orb+up'),
    S_('twincast', 'TWIN CAST', 'SAY IT ONCE, HEAR IT TWICE', 'echo', 'magic', [{ n: 1, part: .25 }, { n: 1, part: .35 }, { n: 1, part: .5 }], 'LIGHTNING BOLT STRIKES AGAIN FOR {part%}', 'staff+plus'),
    S_('thought', 'FREE THOUGHT', 'SOME SPELLS CAST THEMSELVES', 'free', 'spell', [.1, .2, .3], '{%} CHANCE THAT MAGIC COSTS NO MANA', 'book+star'),
    F_('trance', 'LONG TRANCE', 'STAY A LITTLE LONGER', 'aw', [2, 4, 6], 'AWAKENING LASTS {} SEC LONGER', 'staff+star'),
    S_('starx', 'STAR OF THUNDER', 'FOUR ROADS BECOME EIGHT', 'star', 'cmagic', [{ part: .3 }, { part: .4 }, { part: .5 }], 'THUNDER CROSS RUNS DIAGONALLY TOO, {part%}', 'miracle')
  ] },
  { n: 'BATTLEMAGE', skills: [
    F_('robes', 'WAR ROBES', 'SILK OVER STEEL', 'dr', LESS, '{%} LESS HARM', 'cloak+shield'),
    S_('close', 'CLOSE QUARTERS', 'COME HERE, THEN', 'dmg', 'all', [{ when: 'near', v: .07 }, { when: 'near', v: .13 }, { when: 'near', v: .2 }], '+{v%} WITHIN 2 TILES', 'fist+orb'),
    F_('hard', 'HARDENED BARRIER', 'THICKER THAN GLASS', 'block', [.12, .24, .36], 'BLOCKING COSTS {%} LESS GUARD', 'orb+shield'),
    S_('answer', 'SPELL AND STAFF', 'BLOCK FIRST, ARGUE LATER', 'riposte', 'all', [.15, .25, .35], '+{%} ON YOUR HIT AFTER A BLOCK', 'staff+shield'),
    S_('mshield', 'MANA SHIELD', 'BETTER BLUE THAN RED', 'manashield', '', [.15, .25, .35], 'MANA TAKES {%} OF EVERY BLOW', 'shield+drop'),
    S_('repulse', 'REPULSE', 'BACK. ALL OF YOU.', 'afterguard', '', [{ d: 6, rad: 1, kb: 1 }, { d: 9, rad: 1, kb: 1 }, { d: 12, rad: 1, kb: 2 }], 'BLOCKING THROWS FOES BACK FOR {d}', 'pulse'),
    S_('focus', 'BATTLE FOCUS', 'NOTHING BREAKS THE WORDS', 'armor', 'charging', WEAK, '{%} LESS HARM WHILE CHARGING', 'staff+eye'),
    S_('leech', 'SPELLDRINKER', 'EVERY BOLT BRINGS SOMETHING BACK', 'lifehit', 'blow', [1, 2, 3], 'BOLTS HEAL YOU {} ON A HIT', 'orb+heart'),
    S_('phase', 'PHASE', 'HALF HERE, HALF ELSEWHERE', 'dodge', '', [.05, .09, .13], '{%} OF BLOWS PASS THROUGH YOU', 'cloak+star'),
    S_('walker', 'STORM WALKER', 'THE STORM IS YOU', 'burnaura', '', [4, 7, 10], 'FOES BESIDE YOU TAKE {} A SECOND', 'cloak+bolt')
  ] }
];

TREES[3] = [ // ---------- ROGUE ----------
  { n: 'DUELIST', skills: [
    F_('rsharp', 'HONED DAGGERS', 'SHARP ENOUGH TO SING', 'melee', SOME, '+{%} DAGGER DAMAGE', 'dagger+up'),
    S_('back', 'BACKSTAB', 'THEY NEVER LOOK BEHIND', 'dmg', 'all', [{ when: 'back', v: .12 }, { when: 'back', v: .22 }, { when: 'back', v: .35 }], '+{v%} FROM BEHIND', 'dagger+eye'),
    S_('feint', 'FEINT', 'THAT WAS NOT ME', 'dodge', '', [.05, .09, .13], '{%} OF BLOWS MISS YOU', 'mask'),
    S_('flurry', 'FLURRY', 'TOO FAST TO COUNT', 'cd', 'normal', [.06, .12, .18], 'QUICK STAB IS {%} FASTER', 'dagger+clock'),
    S_('lunge', 'LONG LUNGE', 'FROM SAFE TO SORRY', 'mod', '', [[['charged', { r: 1 }]], [['charged', { r: 2 }]], [['charged', { r: 2, st: { stun: .5 } }]]], ['LUNGING STAB GOES 1 TILE FARTHER', 'LUNGING STAB GOES 2 TILES FARTHER', 'AND STUNS FOR 0.5 SEC'], 'dagger+boot'),
    S_('wound', 'OPEN WOUND', 'IT KEEPS HURTING', 'dot', 'blow', [2, 4, 6], '{} DAMAGE A SECOND FOR 3 SEC', 'dagger+drop'),
    S_('oppo', 'OPPORTUNIST', 'NEVER WASTE A CHANCE', 'dmg', 'all', [{ when: 'held', v: .1 }, { when: 'held', v: .2 }, { when: 'held', v: .3 }], '+{v%} AGAINST STUNNED OR SLOWED FOES', 'dagger+star'),
    S_('lethal', 'LETHAL POINT', 'ONE SMALL HOLE', 'crit', 'all', SOME, '{%} CHANCE TO HIT HALF AGAIN AS HARD', 'dagger+skull'),
    S_('moment', 'MOMENTUM', 'ON TO THE NEXT', 'kill', '', [{ haste: 1.5 }, { haste: 2.5 }, { haste: 4 }], 'A KILL MAKES YOU FAST FOR {haste} SEC', 'boot+skull'),
    S_('bloom', 'DEATH BLOSSOM', 'BLADES IN EVERY DIRECTION', 'spin', 'charged', [{ part: .3, rad: 1 }, { part: .4, rad: 1 }, { part: .5, rad: 2 }], 'LUNGING STAB ENDS IN A SPIN FOR {part%}', 'knives+star')
  ] },
  { n: 'TREASURE HUNTER', skills: [
    F_('nimble', 'NIMBLE FINGERS', 'NO LOCK TOO CLEVER', 'chest', [.15, .3, .45], 'CHESTS OPEN {} SEC SOONER', 'chest+clock'),
    S_('purse', 'COIN PURSE', 'IT ALWAYS FINDS A WAY IN', 'gold', '', [1, 2, 3], 'TREASURE GIVES {} MORE GOLD', 'coin+plus'),
    S_('magpie', 'MAGPIE', 'SHINY THINGS COME TO YOU', 'pull', '', [2, 3, 4], 'TREASURE WITHIN {} TILES COMES TO YOU', 'coin+wind'),
    S_('pick', 'PICKPOCKET', 'WHAT WAS YOURS', 'steal', 'blow', SOME, '{%} CHANCE TO STEAL 3 GOLD ON A HIT', 'gloves+coin'),
    S_('lucky', 'LUCKY FIND', 'SOMETHING AT THE BOTTOM', 'gift', '', [.25, .5, .75], '{%} CHANCE OF A HEART IN A CHEST', 'chest+heart'),
    F_('scav', 'SCAVENGER', 'STILL GOOD', 'uses', [4, 8, 12], 'FOUND WEAPONS LAST {} USES LONGER', 'chest+sword'),
    S_('biggame', 'BIG GAME', 'BIG FOES, BIG POCKETS', 'dmg', 'all', [{ when: 'big', v: .1 }, { when: 'big', v: .2 }, { when: 'big', v: .3 }], '+{v%} AGAINST BOSSES AND LARGE FOES', 'gem+skull'),
    S_('full', 'FULL POCKETS', 'RICH AND DANGEROUS', 'dmg', 'all', [{ when: 'rich', v: .1 }, { when: 'rich', v: .2 }, { when: 'rich', v: .3 }], '+{v%} FOR 15 SEC AFTER A CHEST', 'chest+up'),
    S_('sweet', 'SWEET GOLD', 'IT MAKES EVERYTHING BETTER', 'sweet', '', [1, 2, 3], 'TREASURE HEALS YOU {}', 'coin+heart'),
    S_('kingt', 'KING OF THIEVES', 'EVERYTHING HAS A PRICE', 'jackpot', '', [.1, .2, .3], '{%} OF YOUR KILLS DROP A GEM', 'gem+crown')
  ] },
  { n: 'TRICKSTER', skills: [
    F_('sleight', 'SLEIGHT OF HAND', 'WATCH THE OTHER ONE', 'swift', [.15, .3, .45], 'QUICK ESCAPE IS READY {%} SOONER', 'gloves+wind'),
    S_('smoke', 'SMOKE BOMB', 'NOW YOU SEE ME', 'afterguard', '', [{ d: 4, rad: 1, stun: .4 }, { d: 4, rad: 1, stun: .7 }, { d: 4, rad: 2, stun: 1 }], 'QUICK ESCAPE STUNS NEAR FOES {stun} SEC', 'bomb'),
    S_('fan', 'FAN OF KNIVES', 'PICK A CARD', 'spread', 'magic', [{ part: .3 }, { part: .4 }, { part: .5 }], 'THROWING KNIVES ADD 2 MORE OF {part%}', 'knives'),
    S_('venom', 'COATED KNIVES', 'A LITTLE SOMETHING EXTRA', 'dot', 'spell', [2, 4, 6], 'KNIVES AND BLADE DANCE: {} A SEC, 3 SEC', 'knives+drop'),
    S_('decoy', 'STAND-IN', 'HE LOOKS JUST LIKE YOU', 'afterguard', '', [{ decoy: 1 }, { decoy: 1.6 }, { decoy: 2.4 }], 'A DECOY FOOLS FOES FOR {decoy} SEC', 'mask+plus'),
    F_('longesc', 'CLEAN GETAWAY', 'GONE BEFORE THEY BLINK', 'gdur', [.5, 1, 1.5], 'QUICK ESCAPE LASTS {} SEC LONGER', 'boot+clock'),
    S_('vanish', 'SLIP AWAY', 'YOU ONLY HIT ME ONCE', 'whenhit', '', [{ haste: 1 }, { haste: 1.5 }, { haste: 2 }], 'A BLOW MAKES YOU FAST FOR {haste} SEC', 'cloak+wind'),
    S_('cheapt', 'CHEAP TRICKS', 'THE OLD ONES STILL WORK', 'cheap', 'spell', [.08, .15, .22], 'MAGIC COSTS {%} LESS MANA', 'mask+drop'),
    S_('gotcha', 'GOTCHA', 'BEHIND YOU', 'riposte', 'all', [.15, .25, .35], '+{%} ON YOUR HIT AFTER AN ESCAPE', 'mask+dagger'),
    S_('shadow', 'SHADOW TWIN', 'TWO OF YOU, ONE PURSE', 'summon', 'cmagic', [{ n: 1, d: 7, life: 5, look: 'rogue' }, { n: 1, d: 10, life: 8, look: 'rogue' }, { n: 2, d: 10, life: 8, look: 'rogue' }], 'BLADE DANCE CALLS {n} SHADOW, {life} SEC', 'cloak+moon')
  ] }
];

TREES[4] = [ // ---------- BARBARIAN ----------
  { n: 'BERSERKER', skills: [
    F_('baxe', 'HEAVY AXE', 'MORE AXE', 'melee', SOME, '+{%} AXE DAMAGE', 'axe+up'),
    S_('rage', 'BLOOD RAGE', 'HURT MAKES IT WORSE. FOR THEM.', 'dmg', 'all', [{ when: 'hurt', v: .12 }, { when: 'hurt', v: .22 }, { when: 'hurt', v: .35 }], '+{v%} WHILE BELOW HALF HEALTH', 'axe+drop'),
    F_('hunger', 'SAVAGE HUNGER', 'EVERY FALL IS A FEAST', 'life', [2, 4, 6], 'KILLS HEAL YOU {}', 'fang+plus'),
    S_('wild', 'WILD SWINGS', 'STOP? WHY?', 'cd', 'blow', SOME, 'YOUR AXE IS {%} FASTER', 'axe+wind'),
    F_('butcher', 'BUTCHER', 'NO UNFINISHED WORK', 'low', WEAK, '+{%} DAMAGE BELOW 35% HEALTH', 'axe+skull'),
    S_('frenzy', 'FRENZY', 'FASTER, HARDER, LOUDER', 'combo', 'blow', [.03, .04, .05], '+{%} FOR EACH HIT IN A ROW, UP TO 5', 'axe+plus'),
    F_('mist', 'RED MIST', 'EACH HIT SPEEDS THE NEXT', 'haste', [.08, .15, .22], '{%} FASTER FOR 2 SEC AFTER A HIT', 'eye+drop'),
    S_('deep', 'DRINK DEEP', 'IT TASTES LIKE VICTORY', 'lifehit', 'charged', [3, 5, 8], 'CLEAVING AXE HEALS YOU {} ON A HIT', 'axe+heart'),
    F_('warpath', 'WARPATH', 'DO NOT CALM DOWN', 'aw', [2, 4, 6], 'AWAKENING LASTS {} SEC LONGER', 'horn+skull'),
    F_('beyond', 'RAGE BEYOND DEATH', 'ONCE PER EXPEDITION', 'angel', [.2, .4, .6], 'A FATAL BLOW LEAVES YOU {%} HEALTH', 'skull+fire')
  ] },
  { n: 'EARTHSHAKER', skills: [
    S_('heavyh', 'HEAVY HANDS', 'THE FLOOR IS AFRAID', 'dmg', 'spell', [{ v: .05 }, { v: .1 }, { v: .15 }], '+{v%} WHIRLWIND AND QUAKE DAMAGE', 'fist+up'),
    S_('tremor', 'TREMOR', 'THE GROUND GIVES WAY', 'wave', 'charged', [[2, .3], [3, .35], [4, .45]], 'CLEAVING AXE SPLITS {0} TILES, {1%}', 'wave'),
    S_('stonef', 'STONE FIST', 'LIGHTS OUT', 'mod', '', [[['charged', { st: { stun: .3 } }]], [['charged', { st: { stun: .5 } }]], [['charged', { st: { stun: .8 } }]]], ['CLEAVING AXE STUNS FOR 0.3 SEC', 'CLEAVING AXE STUNS FOR 0.5 SEC', 'CLEAVING AXE STUNS FOR 0.8 SEC'], 'fist+star'),
    S_('wideq', 'WIDE QUAKE', 'MORE ROOM TO FALL', 'mod', '', [[['magic', { r: 1 }]], [['spell', { r: 1 }]], [['spell', { r: 1, kb: 1 }]]], ['WHIRLWIND IS 1 TILE WIDER', 'EARTHBREAKER IS 1 TILE WIDER TOO', 'AND BOTH THROW FOES BACK'], 'pulse+up'),
    S_('rocks', 'FALLING ROCKS', 'LOOK UP', 'strike', 'cmagic', [{ n: 1, part: .35, w: 'rock' }, { n: 2, part: .35, w: 'rock' }, { n: 3, part: .35, w: 'rock' }], 'EARTHBREAKER DROPS ROCKS ON {n} FOES', 'rock'),
    S_('broken', 'BROKEN GROUND', 'WATCH YOUR STEP', 'field', 'cmagic', [{ part: .3, dur: 3, rad: 2, st: { chill: 1 } }, { part: .4, dur: 3, rad: 2, st: { chill: 1 } }, { part: .5, dur: 3, rad: 2, st: { chill: 1 } }], 'EARTHBREAKER LEAVES RUBBLE: {part%}, SLOWS', 'rock+clock'),
    S_('after', 'AFTERSHOCK', 'IT IS NOT OVER', 'echo', 'cmagic', [{ n: 1, part: .25 }, { n: 1, part: .35 }, { n: 1, part: .5 }], 'EARTHBREAKER STRIKES AGAIN FOR {part%}', 'rock+plus'),
    S_('crowdb', 'CROWD BREAKER', 'ONE SWING, MANY PROBLEMS SOLVED', 'dmg', 'all', [{ when: 'crowd', v: .1 }, { when: 'crowd', v: .18 }, { when: 'crowd', v: .25 }], '+{v%} WITH 3 FOES NEAR', 'fist+skull'),
    S_('lungs', 'DEEP LUNGS', 'ROAR LONGER', 'cheap', 'spell', [.08, .15, .22], 'MAGIC COSTS {%} LESS MANA', 'horn+wind'),
    S_('wrathm', 'WRATH OF THE MOUNTAIN', 'THE MAZE ITSELF BREAKS', 'wave', 'cmagic', [[3, .3], [4, .4], [5, .5]], 'QUAKES RUN FOUR WAYS: {0} TILES, {1%}', 'rock+fire')
  ] },
  { n: 'JUGGERNAUT', skills: [
    F_('thick', 'THICK SKIN', 'IT IS MOSTLY SCARS', 'dr', LESS, '{%} LESS HARM', 'armor+fist'),
    F_('ox', 'OX HEART', 'TOO STUBBORN TO DIE', 'hp', [20, 40, 60], HEARTS, 'heart+fist'),
    F_('grip', 'IRON GRIP', 'HIDE LIKE A SHIELD', 'block', [.12, .24, .36], 'BLOCKING COSTS {%} LESS GUARD', 'fist+shield'),
    F_('unmoved', 'UNMOVED', 'TRY AGAIN', 'steady', [.4, .7, 1], ['PUSHED 40% LESS', 'PUSHED 70% LESS', 'YOU CANNOT BE PUSHED'], 'rock+shield'),
    F_('bull', 'BULL RUSH', 'SLOW TO START, HARD TO STOP', 'speed', [.04, .08, .12], '+{%} SPEED', 'horn+boot'),
    S_('spite', 'SPITE', 'THAT HURT YOU MORE THAN ME', 'thorns', '', [4, 7, 10], 'FOES WHO STRIKE YOU TAKE {}', 'fist+fang'),
    S_('pain', 'PAIN IS POWER', 'THANK YOU', 'whenhit', '', [{ mana: 4 }, { mana: 7 }, { mana: 10 }], 'A BLOW GIVES YOU {mana} MANA', 'heart+drop'),
    S_('lone', 'LONE GIANT', 'STAND BACK, FRIENDS', 'armor', 'alone', [.1, .18, .25], '{%} LESS HARM WITH NO COMPANION NEAR', 'armor+star'),
    F_('scar', 'SCAR TISSUE', 'IT GROWS BACK THICKER', 'rest', [[1, .6], [1.5, .8], [2, 1]], ['HEAL 1 A SECOND WHEN CALM, UP TO 60%', 'HEAL 1.5 A SECOND WHEN CALM, UP TO 80%', 'HEAL 2 A SECOND WHEN CALM, UP TO 100%'], 'rest'),
    S_('avalanche', 'AVALANCHE', 'ALL OF IT, BACK AT ONCE', 'burstout', '', [{ d: 18, rad: 1 }, { d: 26, rad: 2 }, { d: 35, rad: 2 }], 'LOWERING A STRUCK GUARD BLASTS FOR {d}', 'rock+up')
  ] }
];
