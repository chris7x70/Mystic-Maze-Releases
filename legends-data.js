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
    S_('rain', 'RAIN OF ARROWS', 'THE SKY GOES DARK', 'strike', 'charged', [{ n: 2, part: .4, w: 'arrow' }, { n: 3, part: .4, w: 'arrow' }, { n: 4, part: .4, w: 'arrow' }], 'PIERCING ARROW CALLS ARROWS ON {n} FOES', 'arrow+star'),
    S_('splinters', 'SPLINTERSHOT', 'TURN THE BACK WALL INTO A WEAPON', 'splinter', 'charged', [{ rad: 2, part: .3 }, { rad: 3, part: .4 }, { rad: 4, part: .5 }], 'PIERCING ARROW BURSTS OFF WALLS: {rad}, {part%}', 'bow+star')
  ] },
  { n: 'BEASTMASTER', skills: [
    S_('wolf', 'WOLF COMPANION', 'YOU ARE NEVER ALONE', 'pet', '', [5, 8, 11], 'A WOLF HUNTS WITH YOU: {} A BITE', 'wolf'),
    S_('pack', 'PACK HUNTER', 'TOGETHER', 'dmg', 'all', [{ when: 'pack', v: .05 }, { when: 'pack', v: .1 }, { when: 'pack', v: .15 }], '+{v%} WITH A COMPANION OR WOLF NEAR', 'wolf+plus'),
    S_('ham', 'HAMSTRING', 'NOWHERE TO RUN', 'petslow', '', [1, 2, 3], 'WOLF BITES SLOW FOES FOR {} SEC', 'fang+clock'),
    S_('dive', 'FALCON DIVE', 'LET A HAWK HUNT A SECOND TARGET', 'arc', 'normal', [{ n: 1, part: .25, reach: 3, bird: 1 }, { n: 1, part: .35, reach: 4, bird: 1 }, { n: 1, part: .5, reach: 5, bird: 1 }], 'QUICK ARROW SENDS A HAWK {reach} TILES, {part%}', 'falcon+arrow'),
    S_('bond', 'BLOOD BOND', 'IT SHARES THE HUNT', 'petheal', '', [1, 2, 3], 'WOLF BITES HEAL YOU {}', 'fang+heart'),
    S_('paws', 'SWIFT PAWS', 'FASTER THAN FEAR', 'petfast', '', [.15, .3, .45], 'YOUR WOLF BITES {%} MORE OFTEN', 'wolf+wind'),
    S_('falcon', 'FALCON', 'DEATH FROM ABOVE', 'sentry', '', [{ every: 6, d: 8, w: 'arrow' }, { every: 5, d: 12, w: 'arrow' }, { every: 4, d: 16, w: 'arrow' }], 'A FALCON STRIKES FOR {d} EVERY {every} SEC', 'falcon'),
    S_('scent', 'SCENT OF BLOOD', 'THE WEAK ARE PREY', 'petlow', '', [.2, .35, .5], 'WOLF BITES +{%} BELOW 35% HEALTH', 'fang+drop'),
    S_('call', 'CALL OF THE PACK', 'THE FOREST ANSWERS', 'summon', 'cmagic', [{ n: 1, d: 8, life: 10, look: 'wolf' }, { n: 2, d: 8, life: 10, look: 'wolf' }, { n: 3, d: 8, life: 10, look: 'wolf' }], 'ARROW BARRAGE CALLS {n} MORE, {life} SEC', 'wolf+moon'),
    S_('hunt', 'HUNT AS ONE', 'SPIRIT WOLVES GUARD THE WHOLE PACK', 'hunt', 'cmagic', [{ r: 3, part: .3 }, { r: 4, part: .4 }, { r: 5, part: .5 }], 'A SPIRIT WOLF BITES FOR EACH OF YOU: {r}, {part%}', 'wolf+star')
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
    S_('gale', 'EYE OF THE GALE', 'STRIKE FROM WHERE YOU STOOD', 'ambush', 'normal', [{ rad: 2, part: .4 }, { rad: 3, part: .6 }, { rad: 4, part: .8 }], 'AFTER WINDSTEP A HIT ECHOES THERE: {rad}, {part%}', 'eye+wind')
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
    S_('starx', 'STAR OF THUNDER', 'FOUR ROADS BECOME EIGHT', 'star', 'cmagic', [{ part: .3 }, { part: .4 }, { part: .5 }], 'THUNDER CROSS RUNS DIAGONALLY TOO, {part%}', 'miracle'),
    S_('vault', 'SPELL VAULT', 'BANK A BOLT INSIDE YOUR NEXT CAST', 'bank', 'charged', [{ n: 1, part: .35 }, { n: 2, part: .45 }, { n: 3, part: .55 }], 'NEXT SPELL AFTER GREATER BOLT ZAPS {n}, {part%}', 'book+bolt')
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
    S_('walker', 'STORM WALKER', 'THE STORM IS YOU', 'burnaura', '', [4, 7, 10], 'FOES BESIDE YOU TAKE {} A SECOND', 'cloak+bolt'),
    S_('battery', 'STORM BATTERY', 'STORE BLOWS AND RELEASE A STORM', 'burstout', '', [{ d: 14, rad: 2, w: 'bolt' }, { d: 22, rad: 3, w: 'bolt' }, { d: 30, rad: 4, w: 'bolt' }], 'LOWERING A STRUCK GUARD ZAPS {rad} TILES FOR {d}', 'staff+bolt')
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
    S_('bloom', 'DEATH BLOSSOM', 'BLADES IN EVERY DIRECTION', 'spin', 'charged', [{ part: .3, rad: 1 }, { part: .4, rad: 1 }, { part: .5, rad: 2 }], 'LUNGING STAB ENDS IN A SPIN FOR {part%}', 'knives+star'),
    S_('garde', 'EN GARDE', 'ALTERNATE LUNGES AND STABS', 'engarde', 'normal', [{ r: 2, part: .4 }, { r: 3, part: .6 }, { r: 4, part: .8 }], 'STAB AFTER A LUNGE PIERCES ON: {r} TILES, {part%}', 'mask+sword')
  ] },
  { n: 'TREASURE HUNTER', skills: [
    F_('nimble', 'NIMBLE FINGERS', 'NO LOCK TOO CLEVER', 'chest', [.15, .3, .45], 'CHESTS OPEN {} SEC SOONER', 'chest+clock'),
    S_('purse', 'COIN PURSE', 'IT ALWAYS FINDS A WAY IN', 'gold', '', [1, 2, 3], 'TREASURE GIVES {} MORE GOLD', 'coin+plus'),
    S_('magpie', 'MAGPIE', 'SHINY THINGS COME TO YOU', 'pull', '', [2, 3, 4], 'TREASURE WITHIN {} TILES COMES TO YOU', 'coin+wind'),
    S_('pick', 'PICKPOCKET', 'WHAT WAS YOURS', 'steal', 'blow', SOME, '{%} CHANCE TO STEAL 3 GOLD ON A HIT', 'gloves+coin'),
    S_('lucky', 'LUCKY FIND', 'SOMETHING AT THE BOTTOM', 'gift', '', [.25, .5, .75], '{%} CHANCE OF A HEART IN A CHEST', 'chest+heart'),
    F_('scav', 'SCAVENGER', 'STILL GOOD', 'uses', [4, 8, 12], 'FOUND WEAPONS LAST {} USES LONGER', 'chest+sword'),
    S_('full', 'FULL POCKETS', 'RICH AND DANGEROUS', 'dmg', 'all', [{ when: 'rich', v: .1 }, { when: 'rich', v: .2 }, { when: 'rich', v: .3 }], '+{v%} FOR 15 SEC AFTER A CHEST', 'chest+up'),
    S_('sweet', 'SWEET GOLD', 'IT MAKES EVERYTHING BETTER', 'sweet', '', [1, 2, 3], 'TREASURE HEALS YOU {}', 'coin+heart'),
    S_('kingt', 'KING OF THIEVES', 'EVERYTHING HAS A PRICE', 'jackpot', '', [.1, .2, .3], '{%} OF YOUR KILLS DROP A GEM', 'gem+crown'),
    S_('vaultb', 'VAULT BREAKER', 'SPIN OPEN THE TREASURE ROOM', 'chests', 'cmagic', [{ n: 1, r: 3 }, { n: 2, r: 4 }, { n: 3, r: 5 }], ['BLADE DANCE OPENS A CHEST WITHIN 3 TILES', 'BLADE DANCE OPENS 2 CHESTS WITHIN 4 TILES', 'BLADE DANCE OPENS 3 CHESTS WITHIN 5 TILES'], 'chest+star')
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
    F_('warpath', 'WARPATH', 'DO NOT CALM DOWN', 'aw', [2, 4, 6], 'AWAKENING LASTS {} SEC LONGER', 'horn+skull'),
    F_('beyond', 'RAGE BEYOND DEATH', 'ONCE PER EXPEDITION', 'angel', [.2, .4, .6], 'A FATAL BLOW LEAVES YOU {%} HEALTH', 'skull+fire'),
    S_('harvest', 'RED HARVEST', 'CHAIN A KILL INTO A FREE SWEEP', 'harvest', 'charged', [{ rad: 2, part: .3 }, { rad: 3, part: .4 }, { rad: 4, part: .5 }], 'CLEAVING AXE KILLS SWEEP ON: {rad} TILES, {part%}', 'axe+moon')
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
    S_('avalanche', 'AVALANCHE', 'ALL OF IT, BACK AT ONCE', 'burstout', '', [{ d: 18, rad: 1 }, { d: 26, rad: 2 }, { d: 35, rad: 2 }], 'LOWERING A STRUCK GUARD BLASTS FOR {d}', 'rock+up'),
    S_('stampede', 'STAMPEDE', 'BREAK A BRACE WITH A RUSHING HERD', 'salvo', '', [{ d: 14, r: 3, w: 'herd' }, { d: 20, r: 4, w: 'herd' }, { d: 28, r: 5, w: 'herd' }], 'AFTER A BLOCK A HERD RUNS {r} TILES FOR {d}', 'horn+star')
  ] }
];

TREES[6] = [ // ---------- NECROMANCER ----------
  { n: 'SUMMONER', skills: [
    F_('marrow', 'MARROW WELL', 'GATHER MANA FOR THE NEXT RECRUIT', 'regen', [.6, 1.2, 2], '+{} MANA A SECOND', 'bone+drop'),
    F_('grave', 'GRAVE CIRCLE', 'KEEP THE LIVING PARTY SAFE NEARBY', 'aura', [.05, .1, .15], 'COMPANIONS NEAR YOU TAKE {%} LESS', 'tomb+shield'),
    F_('bone', 'BONE BROTH', 'SPLIT HEARTS WITH THE LIVING', 'share', [.3, .55, .8], 'COMPANIONS GET {%} OF YOUR HEARTS', 'goblet+heart'),
    S_('spare', 'SPARE RIBS', 'A FRESH SKELETON STANDS LONGER', 'mod', '', [[['spell', { life: 2 }]], [['spell', { life: 4 }]], [['spell', { life: 6 }]]], ['SKELETONS STAY 2 SEC LONGER', 'SKELETONS STAY 4 SEC LONGER', 'SKELETONS STAY 6 SEC LONGER'], 'bone+clock'),
    S_('life', 'LIFE FOR LIFE', 'SUMMON A SOLDIER AND MEND FRIENDS', 'aid', 'magic', [6, 10, 14], 'RAISE SKELETON HEALS NEAR COMPANIONS {}', 'skull+heart'),
    S_('bonepike', 'BONE PIKE', 'MAKE ROOM FOR THE NEW RECRUITS', 'mod', '', [[['charged', { kb: 1 }]], [['charged', { kb: 2 }]], [['charged', { kb: 3 }]]], ['BONE SPEAR PUSHES 1 TILE FARTHER', 'BONE SPEAR PUSHES 2 TILES FARTHER', 'BONE SPEAR PUSHES 3 TILES FARTHER'], 'bone+wind'),
    S_('burial', 'BURIAL GROUND', 'RAISE A HEALING CAMP WITH THE ARMY', 'hallow', 'cmagic', [2, 3, 4], 'THE ARMY: HEALING GROUND, {} A SEC, 5 SEC', 'ground'),
    S_('clean', 'CLEAN BONES', 'PURGE FRIENDS AS THE ARMY RISES', 'cure', 'cmagic', [1, 2, 3], ['THE ARMY CURES THE PARTY OF POISON', 'AND OF ICE AND ROOTS', 'AND GUARDS AGAINST BOTH FOR 3 SEC'], 'bone+star'),
    F_('roll', 'ROLL CALL', 'BRING COMPANIONS BACK SOONER', 'revive', [.2, .35, .5], 'REVIVE COMPANIONS {%} FASTER', 'book+skull'),
    S_('march', 'MARCH OF BONES', 'SEND THE ARMY INTO FORMATION', 'march', 'cmagic', [{ part: .5, t: 4 }, { part: .75, t: 6 }, { part: 1, t: 8 }], 'ARMY BITES HIT A 2ND FOE: {part%}, {t} SEC', 'horn+skull')
  ] },
  { n: 'SOUL REAPER', skills: [
    F_('carved', 'CARVED IVORY', 'SHARPEN YOUR BONE WEAPONS', 'melee', [.05, .1, .15], '+{%} BONE DAMAGE', 'bone+up'),
    S_('graveclaim', 'GRAVE CLAIM', 'HUNT THE UNQUIET DEAD', 'dmg', 'charged', [{ when: 'undead', v: .12 }, { when: 'undead', v: .24 }, { when: 'undead', v: .35 }], 'BONE SPEAR +{v%} AGAINST THE UNDEAD', 'tomb+sword'),
    F_('rattling', 'RATTLING TEETH', 'HITS QUICKEN THE NEXT SHOT', 'haste', [.07, .13, .19], '{%} FASTER FOR 2 SEC AFTER A HIT', 'fang+bolt'),
    S_('pale', 'PALE TWIN', 'A SPIRIT FOLLOWS THE SPEAR', 'again', 'charged', [.25, .35, .45], 'BONE SPEAR STRIKES AGAIN FOR {%}', 'bone+plus'),
    S_('knuckle', 'KNUCKLE SHOT', 'DRIVE BACK A PURSUER', 'mod', '', [[['normal', { kb: 1 }]], [['normal', { kb: 2 }]], [['normal', { kb: 3 }]]], ['BONE DART PUSHES 1 TILE FARTHER', 'BONE DART PUSHES 2 TILES FARTHER', 'BONE DART PUSHES 3 TILES FARTHER'], 'fist+skull'),
    S_('reaping', 'REAPING POINT', 'PIERCE THE WOUNDED', 'dmg', 'charged', [{ when: 'weak', v: .12 }, { when: 'weak', v: .22 }, { when: 'weak', v: .35 }], 'BONE SPEAR +{v%} BELOW 35% HEALTH', 'skull+drop'),
    S_('soul', 'SOUL LANTERNS', 'LIFT LIGHTS FROM NEARBY GRAVES', 'strike', 'charged', [{ n: 1, part: .35, w: 'light' }, { n: 2, part: .35, w: 'light' }, { n: 3, part: .35, w: 'light' }], 'BONE SPEAR CALLS LIGHT DOWN ON {n}, {part%}', 'candle+star'),
    F_('warm', 'WARM BLOOD', 'DRAW MORE LIFE FROM A HEART', 'heart', [5, 10, 15], 'HEARTS HEAL {} MORE', 'heart+plus'),
    S_('double', 'DOUBLE FANG', 'ONE BITE IS NOT ENOUGH', 'mod', '', [[['normal', { pierce: 1 }]], [['normal', { pierce: 2 }]], [['normal', { pierce: 2, r: 2 }]]], ['BONE DART GOES THROUGH 1 FOE', 'BONE DART GOES THROUGH 2 FOES', 'AND FLIES 2 TILES FARTHER'], 'fang+plus'),
    S_('soulferry', 'SOUL FERRY', 'CARRY A KILLING BLOW TO THE NEXT FOE', 'ferry', 'charged', [{ n: 1, part: .35 }, { n: 2, part: .4 }, { n: 3, part: .5 }], 'BONE SPEAR KILLS SEND A SOUL TO {n}, {part%}', 'skull+wind')
  ] },
  { n: 'PLAGUE LORD', skills: [
    F_('hollow', 'HOLLOW BONES', 'RAISE THE FORTRESS MORE CHEAPLY', 'block', [.1, .2, .3], 'BONE FORTRESS USES {%} LESS GUARD', 'bone+shield'),
    F_('rooted', 'ROOTED GRAVE', 'HOLD STILL BEHIND THE BONES', 'steady', [.4, .7, 1], ['PUSHED 40% LESS', 'PUSHED 70% LESS', 'NOTHING PUSHES YOU BACK'], 'tomb+leaf'),
    S_('rot', 'ROT NEEDLE', 'LEAVE A FESTERING DART WOUND', 'dot', 'normal', [2, 3, 4], 'BONE DART: {} DAMAGE A SEC FOR 3 SEC', 'vial+dagger'),
    S_('gravefever', 'GRAVE FEVER', 'THE SICK FALL FASTER', 'dmg', 'all', [{ when: 'sick', v: .08 }, { when: 'sick', v: .15 }, { when: 'sick', v: .22 }], '+{v%} AGAINST SICK FOES', 'skull+fire'),
    S_('rib', 'RIB CAGE', 'SHELTER FRIENDS BEHIND BONE', 'canopy', '', [{ r: 2, b: .15 }, { r: 3, b: .2 }, { r: 4, b: .25 }], 'BONE UP: FRIENDS TAKE {b%} LESS, {r} TILES', 'dome'),
    S_('leech', 'LEECH DOCTOR', 'DRAW A LITTLE BACK WITH EVERY HIT', 'lifehit', 'blow', [1, 2, 3], 'BONES HEAL YOU {} ON A HIT', 'vial+heart'),
    F_('ivory', 'IVORY MIRROR', 'SEND MISSILES BACK', 'reflect', [.25, .5, .75], 'BONE FORTRESS SENDS {%} OF SHOTS BACK', 'mirror'),
    F_('pallor', 'PALLOR', 'WITHSTAND BLOWS NEAR DEATH', 'stand', [.12, .22, .32], '{%} LESS HARM BELOW 35% HEALTH', 'mask+skull'),
    S_('mercy', 'MERCY FOR KIN', 'THE DEAD SUSTAIN THE LIVING', 'spoils', '', [2, 4, 6], 'YOUR KILLS HEAL THE WHOLE PARTY {}', 'goblet+plus'),
    S_('black', 'BLACK BLOOM', 'SPREAD ROT WHEN A DART LANDS', 'infect', 'normal', [{ rad: 2, d: 3 }, { rad: 3, d: 4 }, { rad: 4, d: 6 }], 'BONE DART: ROT TO ALL IN {rad} TILES, {d} A SEC', 'flower+skull')
  ] }
];

TREES[7] = [ // ---------- ALCHEMIST ----------
  { n: 'DEMOLITIONIST', skills: [
    F_('dense', 'DENSE POWDER', 'PACK STRONGER FLASKS', 'melee', [.05, .1, .15], '+{%} FLASK DAMAGE', 'flask+up'),
    S_('blast', 'BLAST CAP', 'PUSH FOES AWAY FROM THE IMPACT', 'mod', '', [[['charged', { kb: 1 }]], [['charged', { kb: 2 }]], [['charged', { kb: 3 }]]], ['EXPLOSIVE FLASK PUSHES 1 TILE FARTHER', 'EXPLOSIVE FLASK PUSHES 2 TILES FARTHER', 'EXPLOSIVE FLASK PUSHES 3 TILES FARTHER'], 'bomb+wind'),
    S_('sulfur', 'SULFUR BED', 'MINES LEAVE BURNING WOUNDS', 'dot', 'magic', [2, 3, 5], 'POTION MINE: {} DAMAGE A SEC FOR 3 SEC', 'bomb+fire'),
    S_('double', 'DOUBLE CHAMBER', 'A SECOND BLAST FOLLOWS THE FIRST', 'again', 'charged', [.25, .35, .45], 'EXPLOSIVE FLASK STRIKES AGAIN FOR {%}', 'bomb+plus'),
    F_('fast', 'FAST POUR', 'THROW FASTER AFTER A HIT', 'haste', [.07, .13, .19], '{%} FASTER FOR 2 SEC AFTER A HIT', 'flask+bolt'),
    S_('last', 'LAST SPARK', 'FINISH LIMPING FOES WITH MINES', 'dmg', 'magic', [{ when: 'weak', v: .12 }, { when: 'weak', v: .22 }, { when: 'weak', v: .35 }], 'POTION MINE +{v%} BELOW 35% HEALTH', 'bomb+skull'),
    S_('blastcurtain', 'BLAST CURTAIN', 'BLOW THE HORDE OFF THE MINE LINE', 'mod', '', [[['cmagic', { kb: 1 }]], [['cmagic', { kb: 1, r: 1 }]], [['cmagic', { kb: 1, r: 2 }]]], ['CHAIN REACTION PUSHES FOES 1 TILE', 'AND BLASTS 1 TILE WIDER', 'AND BLASTS 2 TILES WIDER'], 'wrath'),
    S_('flash', 'FLASH POWDER', 'LIGHT FALLS AROUND THE IMPACT', 'strike', 'charged', [{ n: 1, part: .35, w: 'light' }, { n: 2, part: .35, w: 'light' }, { n: 3, part: .35, w: 'light' }], 'EXPLOSIVE FLASK CALLS LIGHT DOWN ON {n}, {part%}', 'flask+star'),
    S_('quick', 'QUICK FUSE', 'SET THE CHAIN SOONER', 'draw', 'spec', [.12, .22, .35], 'CHAIN REACTION CHARGES {%} FASTER', 'bomb+clock'),
    S_('sympathy', 'SYMPATHY FUSE', 'MAKE A MINE WAKE THE NEXT ONE', 'fuse', '', [{ r: 1, part: .35 }, { r: 2, part: .4 }, { r: 3, part: .5 }], 'A BLAST WAKES THE NEXT MINE: {r} TILES, {part%}', 'chain+fire')
  ] },
  { n: 'APOTHECARY', skills: [
    F_('red', 'RED TONIC', 'GET MORE HEALING FROM A HEART', 'heart', [5, 10, 15], 'HEARTS HEAL {} MORE', 'vial+heart'),
    F_('measured', 'MEASURED DOSE', 'SHARE A DOSE WITH THE PARTY', 'share', [.3, .55, .8], 'COMPANIONS GET {%} OF YOUR HEARTS', 'goblet+heart'),
    F_('blue', 'BLUE TONIC', 'BREW MANA BETWEEN CASTS', 'regen', [.6, 1.2, 2], '+{} MANA A SECOND', 'vial+drop'),
    S_('field', 'FIELD KIT', 'HEAL FRIENDS WHEN LAYING A MINE', 'aid', 'magic', [6, 10, 14], 'POTION MINE HEALS NEAR COMPANIONS {}', 'medit'),
    S_('bitter', 'BITTER REMEDY', 'PURGE FRIENDS AS THE MINE IS SET', 'cure', 'magic', [1, 2, 3], ['POTION MINE CURES THE PARTY OF POISON', 'AND OF ICE AND ROOTS', 'AND GUARDS AGAINST BOTH FOR 3 SEC'], 'vial+leaf'),
    F_('smelling', 'SMELLING SALTS', 'REVIVE FRIENDS SOONER', 'revive', [.2, .35, .5], 'REVIVE COMPANIONS {%} FASTER', 'vial+wind'),
    S_('mending', 'MENDING MIST', 'LAY A HEALING CLOUD AT YOUR FEET', 'hallow', 'cmagic', [2, 3, 4], 'CHAIN REACTION: HEALING GROUND, {} A SEC, 5 SEC', 'ground'),
    F_('emergency', 'EMERGENCY DOSE', 'TRY TO CATCH A FALLING COMPANION', 'miracle', [.1, .18, .25], '{%} CHANCE TO SAVE A DYING COMPANION', 'vial+star'),
    F_('clean', 'CLEAN AIR', 'FRIENDS BREATHE EASIER BESIDE YOU', 'aura', [.05, .1, .15], 'COMPANIONS NEAR YOU TAKE {%} LESS', 'wind+heart'),
    S_('walking', 'WALKING CLINIC', 'TURN A MINE LINE INTO A FIELD CLINIC', 'clinic', 'cmagic', [10, 15, 20], 'CHAIN REACTION MINES HEAL PASSING FRIENDS {}', 'flask+heart')
  ] },
  { n: 'TRANSMUTER', skills: [
    F_('copper', 'COPPER COIL', 'SPEND LESS GUARD TO TRANSMUTE', 'block', [.1, .2, .3], 'TRANSMUTATION USES {%} LESS GUARD', 'ring+shield'),
    F_('mercury', 'MERCURY SKIN', 'HARDEN WHEN BADLY HURT', 'stand', [.12, .22, .32], '{%} LESS HARM BELOW 35% HEALTH', 'armor+drop'),
    S_('alkali', 'ALKALI SPLASH', 'REPEL A FOE WITH ACID', 'mod', '', [[['normal', { kb: 1 }]], [['normal', { kb: 2 }]], [['normal', { kb: 3 }]]], ['ACID FLASK PUSHES 1 TILE FARTHER', 'ACID FLASK PUSHES 2 TILES FARTHER', 'ACID FLASK PUSHES 3 TILES FARTHER'], 'flask+wind'),
    S_('caustic', 'CAUSTIC OIL', 'KEEP ACID EATING THROUGH ARMOR', 'dot', 'normal', [2, 3, 4], 'ACID FLASK: {} DAMAGE A SEC FOR 3 SEC', 'flask+drop'),
    S_('false', 'FALSE BOTTOM', 'MINES STRIKE THEIR VICTIMS TWICE', 'again', 'magic', [.25, .35, .45], 'POTION MINE STRIKES AGAIN FOR {%}', 'chest+plus'),
    S_('silver', 'SILVER SOLVENT', 'DISSOLVE THE UNDEAD', 'dmg', 'normal', [{ when: 'undead', v: .12 }, { when: 'undead', v: .24 }, { when: 'undead', v: .35 }], 'ACID FLASK +{v%} AGAINST THE UNDEAD', 'flask+skull'),
    S_('shared', 'SHARED CRUCIBLE', 'COVER FRIENDS DURING CONVERSION', 'canopy', '', [{ r: 2, b: .15 }, { r: 3, b: .2 }, { r: 4, b: .25 }], 'GUARD UP: FRIENDS TAKE {b%} LESS, {r} TILES', 'dome'),
    S_('golden', 'GOLDEN DRAUGHT', 'A LITTLE OF EVERYTHING TURNS TO GOLD', 'gold', '', [1, 2, 3], 'TREASURE GIVES {} MORE GOLD', 'goblet+coin'),
    S_('rapid', 'RAPID BOIL', 'THE NEXT FLASK IS ALREADY HOT', 'cd', 'charged', [.06, .12, .18], 'EXPLOSIVE FLASK IS {%} FASTER', 'flask+clock'),
    S_('lead', 'LEAD TO GOLD', 'MAKE A MISSILE PAY FOR ITS TROUBLE', 'gild', '', [{ gold: 1, heal: 6 }, { gold: 2, heal: 10 }, { gold: 3, heal: 14 }], 'A CONVERTED SHOT: {gold} GOLD, HEALS {heal}', 'coin+star')
  ] }
];

TREES[8] = [ // ---------- DRUID ----------
  { n: 'THORNCALLER', skills: [
    F_('briar', 'BRIAR TIPS', 'SHARPEN THE THORNS YOU FIRE', 'melee', [.05, .1, .15], '+{%} THORN DAMAGE', 'thorn+up'),
    F_('quick', 'QUICK BUD', 'A HIT SPEEDS THE NEXT SEED', 'haste', [.07, .13, .19], '{%} FASTER FOR 2 SEC AFTER A HIT', 'flower+bolt'),
    S_('driving', 'DRIVING ROOTS', 'PUSH FOES DOWN THE PATH', 'mod', '', [[['charged', { kb: 1 }]], [['charged', { kb: 2 }]], [['charged', { kb: 3 }]]], ['BRAMBLE SPEAR PUSHES 1 TILE FARTHER', 'BRAMBLE SPEAR PUSHES 2 TILES FARTHER', 'BRAMBLE SPEAR PUSHES 3 TILES FARTHER'], 'tree+wind'),
    S_('twin', 'TWIN SEED', 'GROW A SECOND THORN ON IMPACT', 'again', 'normal', [.25, .35, .45], 'THORN SHOT STRIKES AGAIN FOR {%}', 'thorn+plus'),
    S_('pruning', 'PRUNING CUT', 'PICK OFF WOUNDED MONSTERS', 'dmg', 'normal', [{ when: 'weak', v: .12 }, { when: 'weak', v: .22 }, { when: 'weak', v: .35 }], 'THORN SHOT +{v%} BELOW 35% HEALTH', 'thorn+drop'),
    S_('sun', 'SUN SHOOTS', 'LIGHT RISES AROUND ROOTED FOES', 'strike', 'magic', [{ n: 1, part: .35, w: 'light' }, { n: 2, part: .35, w: 'light' }, { n: 3, part: .35, w: 'light' }], 'ENTANGLING ROOTS CALLS LIGHT DOWN ON {n}, {part%}', 'flower+star'),
    S_('forked', 'FORKED BRIAR', 'ONE SPEAR, THREE POINTS', 'spread', 'charged', [{ part: .25 }, { part: .35 }, { part: .45 }], 'BRAMBLE SPEAR ADDS 2 SIDE THORNS OF {part%}', 'thorn+arrow'),
    S_('forest', 'FOREST SURGE', 'THE GROVE TAKES MORE GROUND', 'mod', '', [[['cmagic', { rad: 1 }]], [['cmagic', { rad: 1, dur: 1 }]], [['cmagic', { rad: 1, dur: 2 }]]], ['WILD GROWTH IS 1 TILE WIDER', 'AND LASTS 1 SEC LONGER', 'AND LASTS 2 SEC LONGER'], 'tree+up'),
    S_('gravewood', 'GRAVEWOOD', 'IMPALE UNDEAD FOES', 'dmg', 'charged', [{ when: 'undead', v: .12 }, { when: 'undead', v: .24 }, { when: 'undead', v: .35 }], 'BRAMBLE SPEAR +{v%} AGAINST THE UNDEAD', 'thorn+skull'),
    S_('briarcrown', 'BRIAR CROWN', 'SNARE OUTSIDERS WHO CROSS THE EDGE', 'briar', 'magic', [{ part: .3, root: .5 }, { part: .4, root: .75 }, { part: .5, root: 1 }], 'A THORN RING ROUND THE ROOTS: {part%}, 4 SEC', 'crown+leaf')
  ] },
  { n: 'LIFEBINDER', skills: [
    F_('morning', 'MORNING DEW', 'FEED THE GROVE WITH MANA', 'regen', [.6, 1.2, 2], '+{} MANA A SECOND', 'flower+drop'),
    F_('orchard', 'ORCHARD GIFT', 'SHARE THE HARVEST WITH FRIENDS', 'share', [.3, .55, .8], 'COMPANIONS GET {%} OF YOUR HEARTS', 'tree+heart'),
    F_('leaf', 'LEAF SHELTER', 'PROTECT THE PARTY UNDER YOUR CANOPY', 'aura', [.05, .1, .15], 'COMPANIONS NEAR YOU TAKE {%} LESS', 'tree+shield'),
    S_('healing', 'HEALING ROOTS', 'ROOT FOES AND HEAL FRIENDS', 'aid', 'magic', [6, 10, 14], 'ENTANGLING ROOTS HEALS NEAR COMPANIONS {}', 'flower+heart'),
    S_('white', 'WHITE CLOVER', 'PULL POISON FROM YOUR PARTY', 'cure', 'magic', [1, 2, 3], ['ENTANGLING ROOTS CURES THE PARTY OF POISON', 'AND OF ICE AND ROOTS', 'AND GUARDS AGAINST BOTH FOR 3 SEC'], 'flower+leaf'),
    F_('green', 'GREEN SHOOTS', 'HELP COMPANIONS RISE SOONER', 'revive', [.2, .35, .5], 'REVIVE COMPANIONS {%} FASTER', 'flower+up'),
    S_('flowering', 'FLOWERING GLADE', 'GROW A HEALING PATCH UNDERFOOT', 'hallow', 'cmagic', [2, 3, 4], 'WILD GROWTH: HEALING GROUND, {} A SEC, 5 SEC', 'ground'),
    F_('spring', 'SPRING RAIN', 'A QUIET MOMENT CLOSES WOUNDS', 'rest', [[1, .6], [1.5, .8], [2, 1]], ['HEAL 1 A SECOND WHEN CALM, UP TO 60%', 'HEAL 1.5 A SECOND WHEN CALM, UP TO 80%', 'HEAL 2 A SECOND WHEN CALM, TO FULL'], 'rest'),
    F_('last', 'LAST PETAL', 'CATCH A FRIEND ON THE BRINK', 'miracle', [.1, .18, .25], '{%} CHANCE TO SAVE A DYING COMPANION', 'flower+wind'),
    S_('grafting', 'GRAFTING', 'LINK THE PARTY TO ONE LIVING ROOT', 'graft', 'cmagic', [{ part: .6, t: 6 }, { part: .8, t: 8 }, { part: 1, t: 10 }], 'WILD GROWTH: 1 HEART, ALL GET {part%}, {t} SEC', 'tree+plus')
  ] },
  { n: 'SHAPESHIFTER', skills: [
    F_('willow', 'WILLOW HIDE', 'SHIFT SHAPE FOR LESS GUARD', 'block', [.1, .2, .3], 'BARKSKIN USES {%} LESS GUARD', 'armor+leaf'),
    F_('bear', 'BEAR PAWS', 'KEEP YOUR FOOTING', 'steady', [.4, .7, 1], ['PUSHED 40% LESS', 'PUSHED 70% LESS', 'NOTHING PUSHES YOU BACK'], 'paw+shield'),
    F_('boar', 'BOAR BRISTLES', 'TURN AWAY SOME OF THE HARM', 'dr', [.03, .06, .1], '{%} LESS HARM', 'armor+fang'),
    S_('bearshape', 'BEAR SHAPE', 'BECOME A BEAR WHILE BARK HOLDS', 'bear', '', [1, 2, 3], ['BARKSKIN THROWS CLOSE FOES BACK 1 TILE', 'BARKSKIN THROWS CLOSE FOES BACK 2 TILES', 'BARKSKIN THROWS CLOSE FOES BACK 3 TILES'], 'paw+up'),
    S_('ram', 'RAM HORNS', 'DRIVE PURSUERS BACK WITH THORNS', 'mod', '', [[['normal', { kb: 1 }]], [['normal', { kb: 2 }]], [['normal', { kb: 3 }]]], ['THORN SHOT PUSHES 1 TILE FARTHER', 'THORN SHOT PUSHES 2 TILES FARTHER', 'THORN SHOT PUSHES 3 TILES FARTHER'], 'horn+wind'),
    S_('lynx', 'LYNX LEAP', 'A HIT SPEEDS THE HUNT', 'stride', 'hit', [.08, .15, .22], 'MOVE {%} FASTER FOR 2 SEC AFTER A HIT', 'paw+wind'),
    S_('turtle', 'TURTLE SHELL', 'COVER THE PACK IN BARK', 'canopy', '', [{ r: 2, b: .15 }, { r: 3, b: .2 }, { r: 4, b: .25 }], 'BARKSKIN UP: FRIENDS TAKE {b%} LESS, {r} TILES', 'dome'),
    F_('badger', 'BADGER GRIT', 'HARDEN WHEN HURT', 'stand', [.12, .22, .32], '{%} LESS HARM BELOW 35% HEALTH', 'paw+skull'),
    S_('fawn', 'FAWN SONG', 'THE FOREST WILL NOT LET YOU FALL', 'wind', '', [15, 25, 40], 'HEALS {} BELOW 35%, EVERY 30 SEC', 'heart+leaf'),
    S_('flight', 'FLIGHT OF CROWS', 'BURST INTO CROWS AS THE BARK FALLS', 'crows', '', [{ v: .2, t: 2 }, { v: .3, t: 3 }, { v: .4, t: 4 }], 'AFTER BARKSKIN: UNSEEN, {v%} FASTER, {t} SEC', 'crow')
  ] }
];

TREES[9] = [ // ---------- PIRATE ----------
  { n: 'GUNSLINGER', skills: [
    F_('dry', 'DRY POWDER', 'FUEL THE NEXT CANNON SHOT', 'regen', [.6, 1.2, 2], '+{} MANA A SECOND', 'bomb+drop'),
    S_('heavy', 'HEAVY SHOT', 'SEND THE FRONT RANK FLYING', 'mod', '', [[['magic', { kb: 1 }]], [['magic', { kb: 2 }]], [['magic', { kb: 3 }]]], ['CANNON SHOT PUSHES 1 TILE FARTHER', 'CANNON SHOT PUSHES 2 TILES FARTHER', 'CANNON SHOT PUSHES 3 TILES FARTHER'], 'cannon+wind'),
    S_('red', 'RED HOT SHOT', 'SEAR A HOLE IN THE ENEMY LINE', 'dot', 'magic', [2, 3, 5], 'CANNON SHOT: {} DAMAGE A SEC FOR 3 SEC', 'cannon+fire'),
    S_('double', 'DOUBLE LOAD', 'HIDE A SECOND BALL IN THE BARREL', 'again', 'magic', [.25, .35, .45], 'CANNON SHOT STRIKES AGAIN FOR {%}', 'cannon+plus'),
    S_('fast', 'FAST MATCH', 'THE FUSE IS HALF BURNT ALREADY', 'cd', 'magic', [.06, .12, .18], 'CANNON SHOT IS {%} FASTER', 'cannon+clock'),
    S_('sinking', 'SINKING SHOT', 'SINK THE WOUNDED IN A VOLLEY', 'dmg', 'cmagic', [{ when: 'weak', v: .12 }, { when: 'weak', v: .22 }, { when: 'weak', v: .35 }], 'BROADSIDE +{v%} BELOW 35% HEALTH', 'cannon+skull'),
    S_('rolling', 'ROLLING DECK', 'ALL GUNS READY SOONER', 'draw', 'spec', [.12, .22, .35], 'BROADSIDE CHARGES {%} FASTER', 'anchor+clock'),
    S_('fire', 'FIRE SHIP', 'LEAVE THE DECK ALIGHT', 'field', 'cmagic', [{ part: .25, dur: 3, rad: 2, st: { chill: .5 } }, { part: .35, dur: 3, rad: 2, st: { chill: .5 } }, { part: .45, dur: 3, rad: 2, st: { chill: .5 } }], 'BROADSIDE LEAVES A FIRE ROUND YOU: {part%}', 'wave+fire'),
    S_('signal', 'SIGNAL FLARES', 'RAIN FLARES ON THE FLANKS', 'strike', 'cmagic', [{ n: 1, part: .35, w: 'meteor' }, { n: 2, part: .35, w: 'meteor' }, { n: 3, part: .35, w: 'meteor' }], 'BROADSIDE CALLS FIRE DOWN ON {n}, {part%}', 'flame+star'),
    S_('grapeshot', 'GRAPESHOT', 'BURST A CANNONBALL INTO EIGHT LANES', 'rays', 'magic', [{ r: 2, part: .3 }, { r: 3, part: .4 }, { r: 5, part: .5 }], 'CANNON SHOT BURSTS 8 WAYS: {r} TILES, {part%}', 'wrath')
  ] },
  { n: 'BUCCANEER', skills: [
    F_('salted', 'SALTED STEEL', 'HONE THE BOARDING BLADE', 'melee', [.05, .1, .15], '+{%} CUTLASS DAMAGE', 'sword+up'),
    S_('saber', 'SABER TIP', 'REACH ACROSS THE RAIL', 'mod', '', [[['normal', { r: 1 }]], [['normal', { r: 1, tip: 1 }]], [['normal', { r: 2, tip: 1 }]]], ['CUTLASS SLASH REACHES 1 TILE FARTHER', 'AND STRIKES BESIDE ITS TIP', 'CUTLASS SLASH REACHES 2 TILES FARTHER'], 'steel'),
    S_('pommel', 'POMMEL HOOK', 'SHOVE FOES OFF THE GANGPLANK', 'mod', '', [[['normal', { kb: 1 }]], [['normal', { kb: 2 }]], [['normal', { kb: 3 }]]], ['CUTLASS SLASH PUSHES 1 TILE FARTHER', 'CUTLASS SLASH PUSHES 2 TILES FARTHER', 'CUTLASS SLASH PUSHES 3 TILES FARTHER'], 'fist+wind'),
    S_('return', 'RETURN TICKET', 'A PHANTOM REPEATS THE BOARDING CUT', 'again', 'charged', [.25, .35, .45], 'BOARDING STRIKE STRIKES AGAIN FOR {%}', 'swords+plus'),
    F_('sea', 'SEA LEGS', 'HITS SPEED YOUR SWORD ARM', 'haste', [.07, .13, .19], '{%} FASTER FOR 2 SEC AFTER A HIT', 'boot+bolt'),
    F_('light', 'LIGHT BARREL', 'DROP A KEG FOR LESS GUARD', 'block', [.1, .2, .3], 'POWDER KEG USES {%} LESS GUARD', 'bomb+shield'),
    S_('deck', 'DECK SPLITTER', 'SEND A WAVE ALONG THE BOARDS', 'wave', 'normal', [[2, .3], [3, .35], [4, .45]], 'CUTLASS SLASH SPLITS THE FLOOR: {0} TILES, {1%}', 'wave'),
    F_('shark', 'SHARK BLOOD', 'SURVIVE THE LAST STRETCH', 'stand', [.12, .22, .32], '{%} LESS HARM BELOW 35% HEALTH', 'fang+drop'),
    S_('walk', 'WALK THE PLANK', 'FINISH A WOUNDED FOE ON LANDING', 'dmg', 'charged', [{ when: 'weak', v: .12 }, { when: 'weak', v: .22 }, { when: 'weak', v: .35 }], 'BOARDING STRIKE +{v%} BELOW 35% HEALTH', 'skull+boot'),
    S_('keelhaul', 'KEELHAUL', 'DRAG A STRAGGLER THROUGH THE WAKE', 'haul', 'charged', [{ r: 3, part: .3 }, { r: 4, part: .4 }, { r: 5, part: .5 }], 'BOARDING DRAGS IN FOES: {r} TILES, {part%}', 'chain+wind')
  ] },
  { n: 'GHOST CAPTAIN', skills: [
    F_('captains', 'CAPTAINS FLAG', 'KEEP THE CREW TOGETHER', 'aura', [.05, .1, .15], 'COMPANIONS NEAR YOU TAKE {%} LESS', 'flag+skull'),
    F_('hardtack', 'HARDTACK', 'SPLIT HEARTS WITH THE CREW', 'share', [.3, .55, .8], 'COMPANIONS GET {%} OF YOUR HEARTS', 'goblet+heart'),
    S_('silver', 'SILVER SABER', 'CUT DOWN THE RESTLESS DEAD', 'dmg', 'normal', [{ when: 'undead', v: .12 }, { when: 'undead', v: .24 }, { when: 'undead', v: .35 }], 'CUTLASS SLASH +{v%} AGAINST THE UNDEAD', 'sword+skull'),
    S_('gunners', 'GUNNERS RUM', 'MEND THE CREW WHEN YOU FIRE', 'aid', 'magic', [6, 10, 14], 'CANNON SHOT HEALS NEAR COMPANIONS {}', 'cannon+heart'),
    S_('seaspray', 'SEA SPRAY', 'WASH SICKNESS OFF NEARBY FRIENDS', 'cure', 'magic', [1, 2, 3], ['CANNON SHOT CURES THE PARTY OF POISON', 'AND OF ICE AND ROOTS', 'AND GUARDS AGAINST BOTH FOR 3 SEC'], 'wave+drop'),
    F_('all', 'ALL HANDS', 'GET FALLEN MATES BACK ON DECK', 'revive', [.2, .35, .5], 'REVIVE COMPANIONS {%} FASTER', 'horn+up'),
    S_('safe', 'SAFE HARBOR', 'A HEALING BERTH FOR THE CREW', 'hallow', 'cmagic', [2, 3, 4], 'BROADSIDE: HEALING GROUND, {} A SEC, 5 SEC', 'ground'),
    F_('lucky', 'LUCKY DOUBLOON', 'SPARE A MATE FROM A FATAL BLOW', 'miracle', [.1, .18, .25], '{%} CHANCE TO SAVE A DYING COMPANION', 'coin+star'),
    S_('echoing', 'ECHOING SALUTE', 'OLD HANDS ANSWER THE GUNS', 'summon', 'cmagic', [{ n: 1, d: 9, life: 8, look: 'sailor' }, { n: 1, d: 12, life: 11, look: 'sailor' }, { n: 2, d: 12, life: 11, look: 'sailor' }], ['BROADSIDE CALLS A GHOST SAILOR, 8 SEC', 'A STRONGER SAILOR, 11 SEC', '2 GHOST SAILORS, 11 SEC'], 'skull+sword'),
    S_('flying', 'FLYING COLORS', 'RAISE GHOST GUNS BESIDE THE CREW', 'guns', 'cmagic', [{ r: 4, part: .3 }, { r: 6, part: .4 }, { r: 8, part: .5 }], 'FRIENDS FIRE A GHOST GUN TOO: {r} TILES, {part%}', 'cannon+star')
  ] }
];

TREES[10] = [ // ---------- FROSTGUARD ----------
  { n: 'GLACIER KNIGHT', skills: [
    F_('rime', 'RIME MAIL', 'LET FROST TAKE THE EDGE OFF A HIT', 'dr', [.03, .06, .1], '{%} LESS HARM', 'armor+star'),
    F_('ice', 'ICE CLEATS', 'HOLD GROUND ON THE FRONT LINE', 'steady', [.4, .7, 1], ['PUSHED 40% LESS', 'PUSHED 70% LESS', 'NOTHING PUSHES YOU BACK'], 'boot+shield'),
    S_('hailstone', 'HAILSTONE', 'DRIVE ENEMIES AWAY WITH SHARDS', 'mod', '', [[['normal', { kb: 1 }]], [['normal', { kb: 2 }]], [['normal', { kb: 3 }]]], ['ICE SHARD PUSHES 1 TILE FARTHER', 'ICE SHARD PUSHES 2 TILES FARTHER', 'ICE SHARD PUSHES 3 TILES FARTHER'], 'flake+wind'),
    S_('twin', 'TWIN ICICLE', 'A SECOND POINT FOLLOWS THE SPEAR', 'again', 'charged', [.25, .35, .45], 'GLACIAL SPEAR STRIKES AGAIN FOR {%}', 'icicle+plus'),
    S_('winter', 'WINTER BURIAL', 'PIERCE THE WALKING DEAD', 'dmg', 'charged', [{ when: 'undead', v: .12 }, { when: 'undead', v: .24 }, { when: 'undead', v: .35 }], 'GLACIAL SPEAR +{v%} AGAINST THE UNDEAD', 'tomb+star'),
    F_('snap', 'SNAP FROST', 'SHARD HITS SPEED THE NEXT ATTACK', 'haste', [.07, .13, .19], '{%} FASTER FOR 2 SEC AFTER A HIT', 'flake+bolt'),
    S_('glacier', 'GLACIER RIFT', 'THE SPEAR SPLITS THE WHOLE LANE', 'mod', '', [[['charged', { pierce: 1 }]], [['charged', { pierce: 2 }]], [['charged', { pierce: 2, r: 2 }]]], ['GLACIAL SPEAR GOES THROUGH 1 MORE FOE', 'GLACIAL SPEAR GOES THROUGH 2 MORE FOES', 'AND FLIES 2 TILES FARTHER'], 'icicle+arrow'),
    S_('brittle', 'BRITTLE EDGE', 'SHATTER A WEAKENED MONSTER', 'dmg', 'normal', [{ when: 'weak', v: .12 }, { when: 'weak', v: .22 }, { when: 'weak', v: .35 }], 'ICE SHARD +{v%} BELOW 35% HEALTH', 'flake+skull'),
    S_('icefloe', 'ICE FLOE', 'SWEEP THE LANE WITH A SPEAR', 'mod', '', [[['charged', { kb: 1 }]], [['charged', { kb: 2 }]], [['charged', { kb: 3 }]]], ['GLACIAL SPEAR PUSHES 1 TILE FARTHER', 'GLACIAL SPEAR PUSHES 2 TILES FARTHER', 'GLACIAL SPEAR PUSHES 3 TILES FARTHER'], 'icicle+wind'),
    S_('icebreaker', 'ICEBREAKER', 'BURST THE FIRST FROZEN TARGET', 'blast', 'charged', [{ rad: 2, part: .3, need: 'held' }, { rad: 3, part: .4, need: 'held' }, { rad: 4, part: .5, need: 'held' }], 'A COLD FOE BURSTS: {rad} TILES, {part%}', 'icicle+star')
  ] },
  { n: 'CRYOMANCER', skills: [
    F_('cold', 'COLD WELL', 'KEEP MANA FLOWING IN A BLIZZARD', 'regen', [.6, 1.2, 2], '+{} MANA A SECOND', 'flake+drop'),
    S_('north', 'NORTH WIND', 'THE COLD COMES QUICKLY', 'cd', 'magic', [.06, .12, .18], 'FREEZE BOLT IS {%} FASTER', 'wind+clock'),
    S_('snow', 'SNOW TWIN', 'A SHARD LEAVES A GHOST SPLINTER', 'again', 'normal', [.25, .35, .45], 'ICE SHARD STRIKES AGAIN FOR {%}', 'flake+plus'),
    S_('polar', 'POLAR FRONT', 'THE ICE HOLDS THEM LONGER', 'mod', '', [[['magic', { st: { freeze: .8 } }]], [['magic', { st: { freeze: 1 } }]], [['magic', { st: { freeze: 1.2 } }]]], ['FREEZE BOLT FREEZES FOR 0.8 SEC', 'FREEZE BOLT FREEZES FOR 1 SEC', 'FREEZE BOLT FREEZES FOR 1.2 SEC'], 'flake+clock'),
    S_('aurora', 'AURORA SPEARS', 'ICE FALLS IN THE STORM', 'strike', 'cmagic', [{ n: 1, part: .35, w: 'icicle' }, { n: 2, part: .35, w: 'icicle' }, { n: 3, part: .35, w: 'icicle' }], 'BLIZZARD CALLS ICE DOWN ON {n}, {part%}', 'icicle+up'),
    S_('clean', 'CLEAN SNOW', 'CLEAR AFFLICTIONS AS YOU CAST', 'cure', 'magic', [1, 2, 3], ['FREEZE BOLT CURES THE PARTY OF POISON', 'AND OF ICE AND ROOTS', 'AND GUARDS AGAINST BOTH FOR 3 SEC'], 'flake+leaf'),
    S_('deep', 'DEEP CHILL', 'THE COLD DOES HALF THE WORK', 'dmg', 'all', [{ when: 'held', v: .08 }, { when: 'held', v: .15 }, { when: 'held', v: .22 }], '+{v%} AGAINST SLOWED OR FROZEN FOES', 'flake+up'),
    S_('winterhearth', 'WINTER HEARTH', 'HEAL FRIENDS AS THE STORM BEGINS', 'aid', 'cmagic', [6, 10, 14], 'BLIZZARD HEALS NEAR COMPANIONS {}', 'flame+heart'),
    S_('glass', 'GLASS HEART', 'SHATTER THE WOUNDED WITH COLD', 'dmg', 'magic', [{ when: 'weak', v: .12 }, { when: 'weak', v: .22 }, { when: 'weak', v: .35 }], 'FREEZE BOLT +{v%} BELOW 35% HEALTH', 'heart+star'),
    S_('moving', 'MOVING BLIZZARD', 'MARCH THE STORM INTO THE NEXT ROOM', 'roam', 'cmagic', [{ t: 1, r: 2 }, { t: 2, r: 4 }, { t: 3, r: 6 }], 'BLIZZARD FOLLOWS YOU {r} TILES, {t} SEC MORE', 'flake+boot')
  ] },
  { n: 'FROST SENTINEL', skills: [
    F_('thin', 'THIN ICE', 'FORM THE SHELL FOR LESS GUARD', 'block', [.1, .2, .3], 'GLACIAL ARMOR USES {%} LESS GUARD', 'icicle+shield'),
    F_('frost', 'FROST HEART', 'GAIN A RESERVE OF HEALTH', 'hp', [20, 40, 60], HEARTS, 'heart+plus'),
    F_('snowshelter', 'SNOW SHELTER', 'KEEP COMPANIONS SAFE NEARBY', 'aura', [.05, .1, .15], 'COMPANIONS NEAR YOU TAKE {%} LESS', 'flake+shield'),
    S_('group', 'GROUP SHELL', 'COVER FRIENDS WITH GLACIAL ARMOR', 'canopy', '', [{ r: 2, b: .15 }, { r: 3, b: .2 }, { r: 4, b: .25 }], 'ICE UP: FRIENDS TAKE {b%} LESS, {r} TILES', 'dome'),
    F_('mirror', 'MIRROR ICE', 'TURN SHOTS OFF THE SHELL', 'reflect', [.25, .5, .75], 'GLACIAL ARMOR SENDS {%} OF SHOTS BACK', 'mirror'),
    F_('preserved', 'PRESERVED FRUIT', 'SHARE HEARTS WITH COMPANIONS', 'share', [.3, .55, .8], 'COMPANIONS GET {%} OF YOUR HEARTS', 'goblet+heart'),
    S_('warm', 'WARM SNOW', 'LEAVE A HEALING DRIFT UNDERFOOT', 'hallow', 'cmagic', [2, 3, 4], 'BLIZZARD: HEALING GROUND, {} A SEC, 5 SEC', 'ground'),
    F_('thaw', 'THAW', 'BRING FALLEN FRIENDS BACK SOONER', 'revive', [.2, .35, .5], 'REVIVE COMPANIONS {%} FASTER', 'flame+up'),
    S_('white', 'WHITE SILENCE', 'SOME BLOWS JUST STOP', 'ward', '', [24, 18, 12], 'EVERY {} SEC ONE BLOW DOES NOTHING', 'flake+moon'),
    S_('winterwatch', 'WINTER WATCH', 'PASS THE BROKEN SHELL TO A FRIEND', 'watch', '', [{ b: .15, t: 3 }, { b: .25, t: 4 }, { b: .35, t: 5 }], 'SHATTERED ICE: WEAKEST FRIEND -{b%} HARM, {t} SEC', 'castle')
  ] }
];

TREES[11] = [ // ---------- PYROMANCER ----------
  { n: 'INFERNAL MAGE', skills: [
    F_('coal', 'COAL CORE', 'PACK MORE HEAT INTO EACH EMBER', 'melee', [.05, .1, .15], '+{%} EMBER DAMAGE', 'flame+up'),
    S_('long', 'LONG WICK', 'KEEP AN EMBER BURNING ON CONTACT', 'dot', 'normal', [2, 3, 4], 'EMBER: {} DAMAGE A SEC FOR 3 SEC', 'candle+fire'),
    F_('bellows', 'BELLOWS BREATH', 'FAN THE NEXT CAST WITH A HIT', 'haste', [.07, .13, .19], '{%} FASTER FOR 2 SEC AFTER A HIT', 'flame+bolt'),
    S_('banked', 'BANKED FLAME', 'A SECOND EMBER FLARES ON IMPACT', 'again', 'charged', [.25, .35, .45], 'GREATER EMBER STRIKES AGAIN FOR {%}', 'flame+plus'),
    S_('furnace', 'FURNACE BLAST', 'KNOCK THE FRONT RANK AWAY', 'mod', '', [[['charged', { kb: 1 }]], [['charged', { kb: 2 }]], [['charged', { kb: 3 }]]], ['GREATER EMBER PUSHES 1 TILE FARTHER', 'GREATER EMBER PUSHES 2 TILES FARTHER', 'GREATER EMBER PUSHES 3 TILES FARTHER'], 'flame+wind'),
    S_('funeral', 'FUNERAL PYRE', 'BURN THROUGH THE UNQUIET DEAD', 'dmg', 'charged', [{ when: 'undead', v: .12 }, { when: 'undead', v: .24 }, { when: 'undead', v: .35 }], 'GREATER EMBER +{v%} AGAINST THE UNDEAD', 'tomb+fire'),
    S_('pitch', 'PITCH BLACK', 'FIRE LOVES WHAT ALREADY BURNS', 'dmg', 'all', [{ when: 'sick', v: .08 }, { when: 'sick', v: .15 }, { when: 'sick', v: .22 }], '+{v%} AGAINST BURNING FOES', 'fire'),
    S_('ash', 'ASH TO ASH', 'FINISH THE WOUNDED WITH A SPARK', 'dmg', 'normal', [{ when: 'weak', v: .12 }, { when: 'weak', v: .22 }, { when: 'weak', v: .35 }], 'EMBER +{v%} BELOW 35% HEALTH', 'flame+skull'),
    S_('falling', 'FALLING COALS', 'DROP FIRE AROUND A HEAVY IMPACT', 'strike', 'charged', [{ n: 1, part: .35, w: 'meteor' }, { n: 2, part: .35, w: 'meteor' }, { n: 3, part: .35, w: 'meteor' }], 'GREATER EMBER CALLS FIRE DOWN ON {n}, {part%}', 'rock+fire'),
    S_('flashover', 'FLASHOVER', 'SPREAD A BLAZE TO FRESH TARGETS', 'arc', 'charged', [{ n: 1, part: .35, need: 'sick', d: 2 }, { n: 2, part: .4, need: 'sick', d: 3 }, { n: 3, part: .5, need: 'sick', d: 4 }], 'GREATER EMBER: FIRE LEAPS FROM BURNING TO {n}', 'flame+star')
  ] },
  { n: 'PHOENIX', skills: [
    F_('warm', 'WARM HEART', 'DRAW MORE LIFE FROM PICKUPS', 'heart', [5, 10, 15], 'HEARTS HEAL {} MORE', 'heart+fire'),
    F_('nest', 'NEST EGG', 'SHARE HEARTS WITH YOUR FLOCK', 'share', [.3, .55, .8], 'COMPANIONS GET {%} OF YOUR HEARTS', 'goblet+heart'),
    F_('last', 'LAST CINDER', 'GUARD YOUR FINAL HEARTS', 'stand', [.12, .22, .32], '{%} LESS HARM BELOW 35% HEALTH', 'flame+shield'),
    S_('hearthfire', 'HEARTHFIRE', 'WARM COMPANIONS AS FIRE TAKES WING', 'aid', 'magic', [6, 10, 14], 'FIREBALL HEALS NEAR COMPANIONS {}', 'flame+heart'),
    S_('purging', 'PURGING FLAME', 'BURN SICKNESS OFF FRIENDS', 'cure', 'magic', [1, 2, 3], ['FIREBALL CURES THE PARTY OF POISON', 'AND OF ICE AND ROOTS', 'AND GUARDS AGAINST BOTH FOR 3 SEC'], 'flame+leaf'),
    S_('down', 'DOWN FEATHERS', 'PUSH PURSUERS AWAY FROM THE NEST', 'mod', '', [[['normal', { kb: 1 }]], [['normal', { kb: 2 }]], [['normal', { kb: 3 }]]], ['EMBER PUSHES 1 TILE FARTHER', 'EMBER PUSHES 2 TILES FARTHER', 'EMBER PUSHES 3 TILES FARTHER'], 'crow+wind'),
    S_('nestofembers', 'NEST OF EMBERS', 'RAISE A HEALING NEST UNDERFOOT', 'hallow', 'cmagic', [2, 3, 4], 'INFERNO CROSS: HEALING GROUND, {} A SEC, 5 SEC', 'ground'),
    F_('kindle', 'KINDLE LIFE', 'RETURN SHOTS BEFORE THEY BURN', 'reflect', [.25, .5, .75], 'FLAME BARRIER SENDS {%} OF SHOTS BACK', 'mirror'),
    F_('firebirds', 'FIREBIRDS TEAR', 'CATCH A COMPANION AS THEY FALL', 'miracle', [.1, .18, .25], '{%} CHANCE TO SAVE A DYING COMPANION', 'crow+drop'),
    S_('rekindled', 'REKINDLED WINGS', 'RISE FROM A FATAL HIT IN FLAME', 'phoenix', '', [{ hp: .25, heal: 10 }, { hp: .4, heal: 15 }, { hp: .55, heal: 20 }], 'ONCE, RISE AT {hp%}; FRIENDS HEAL {heal}', 'crow+fire')
  ] },
  { n: 'FIRESTORM', skills: [
    F_('fire', 'FIRE WELL', 'FEED A STORM WITH MANA', 'regen', [.6, 1.2, 2], '+{} MANA A SECOND', 'flame+drop'),
    S_('blast', 'BLAST WIND', 'A BIGGER BLAST FROM FARTHER AWAY', 'mod', '', [[['magic', { r: 2 }]], [['magic', { r: 2, kb: 1 }]], [['magic', { r: 2, kb: 1, rad: 1 }]]], ['FIREBALL FLIES 2 TILES FARTHER', 'AND PUSHES FOES 1 TILE', 'AND BLASTS 1 TILE WIDER'], 'orb+fire'),
    S_('clinging', 'CLINGING FLAME', 'LEAVE A FIREBALL WOUND BURNING', 'dot', 'magic', [2, 3, 5], 'FIREBALL: {} DAMAGE A SEC FOR 3 SEC', 'drop+fire'),
    S_('reflash', 'REFLASH', 'THE FIREBALL FLARES TWICE', 'again', 'magic', [.25, .35, .45], 'FIREBALL STRIKES AGAIN FOR {%}', 'orb+plus'),
    S_('fireeddies', 'FIRE EDDIES', 'THE HEAT CARRIES THE NEXT SPELL', 'free', 'spell', [.1, .2, .3], '{%} CHANCE THAT MAGIC COSTS NO MANA', 'wind+fire'),
    F_('smoke', 'SMOKE VEIL', 'SPEND LESS GUARD TO SUSTAIN FIRE', 'block', [.1, .2, .3], 'FLAME BARRIER USES {%} LESS GUARD', 'cloak+fire'),
    S_('scouring', 'SCOURING CROSS', 'ALL FOUR LANES AT ONCE, SOONER', 'draw', 'spec', [.12, .22, .35], 'INFERNO CROSS CHARGES {%} FASTER', 'flame+clock'),
    S_('burning', 'BURNING STREETS', 'THE FLOOR KEEPS BURNING', 'mod', '', [[['cmagic', { burnTiles: 1, burnD: 3 }]], [['cmagic', { burnTiles: 2, burnD: 6 }]], [['cmagic', { burnTiles: 3, burnD: 9 }]]], ['INFERNO CROSS BURNS THE FLOOR FOR 3 SEC', 'INFERNO CROSS BURNS THE FLOOR FOR 4 SEC', 'INFERNO CROSS BURNS THE FLOOR FOR 5 SEC'], 'wave+fire'),
    S_('star', 'STAR FURNACE', 'FIRE FALLS AROUND THE CROSS', 'strike', 'cmagic', [{ n: 1, part: .35, w: 'meteor' }, { n: 2, part: .35, w: 'meteor' }, { n: 3, part: .35, w: 'meteor' }], 'INFERNO CROSS CALLS FIRE DOWN ON {n}, {part%}', 'orb+star'),
    S_('wheel', 'WHEEL OF FLAME', 'FILL THE GAPS BETWEEN THE FOUR ARMS', 'star', 'cmagic', [{ part: .3, r: 2 }, { part: .4, r: 4 }, { part: .5, r: 6 }], '4 DIAGONALS TOO: {r} TILES, {part%}', 'wrath')
  ] }
];

TREES[12] = [ // ---------- ASSASSIN ----------
  { n: 'SHADOWBLADE', skills: [
    F_('obsidian', 'OBSIDIAN EDGES', 'HONE THE PAIRED BLADES', 'melee', [.05, .1, .15], '+{%} BLADE DAMAGE', 'dagger+up'),
    S_('long', 'LONG TALONS', 'STRIKE FROM AN EXTRA STEP AWAY', 'mod', '', [[['normal', { r: 1 }]], [['normal', { r: 1, tip: 1 }]], [['normal', { r: 2, tip: 1 }]]], ['TWIN BLADE REACHES 1 TILE FARTHER', 'AND STRIKES BESIDE ITS TIP', 'TWIN BLADE REACHES 2 TILES FARTHER'], 'steel'),
    F_('flicker', 'FLICKER CUT', 'A CLEAN HIT SPEEDS THE NEXT', 'haste', [.07, .13, .19], '{%} FASTER FOR 2 SEC AFTER A HIT', 'dagger+bolt'),
    S_('trailing', 'TRAILING SHADE', 'YOUR SHADOW FINISHES THE LUNGE', 'again', 'charged', [.25, .35, .45], 'SHADOW LUNGE STRIKES AGAIN FOR {%}', 'cloak+plus'),
    S_('heel', 'HEEL KICK', 'DRIVE A FOE OUT OF CLAW RANGE', 'mod', '', [[['normal', { kb: 1 }]], [['normal', { kb: 2 }]], [['normal', { kb: 3 }]]], ['TWIN BLADE PUSHES 1 TILE FARTHER', 'TWIN BLADE PUSHES 2 TILES FARTHER', 'TWIN BLADE PUSHES 3 TILES FARTHER'], 'boot+wind'),
    S_('finishing', 'FINISHING STEP', 'LUNGE THROUGH WOUNDED PREY', 'dmg', 'charged', [{ when: 'weak', v: .12 }, { when: 'weak', v: .22 }, { when: 'weak', v: .35 }], 'SHADOW LUNGE +{v%} BELOW 35% HEALTH', 'boot+skull'),
    S_('low', 'LOW CUT', 'SLICE A RIPPLE ACROSS THE FLOOR', 'wave', 'normal', [[2, .3], [3, .35], [4, .45]], 'TWIN BLADE SPLITS THE FLOOR: {0} TILES, {1%}', 'wave'),
    S_('third', 'THIRD KNIFE', 'HIDE ANOTHER CUT BEHIND THE PAIR', 'crit', 'all', [.05, .1, .15], '{%} CHANCE TO HIT HALF AGAIN AS HARD', 'knives+star'),
    F_('black', 'BLACK SILK', 'SURVIVE A MISTAKE AT LOW HEALTH', 'stand', [.12, .22, .32], '{%} LESS HARM BELOW 35% HEALTH', 'cloak+shield'),
    S_('thread', 'THREAD THE EYE', 'STITCH A LINE THROUGH A CROWD', 'thread', 'charged', [.3, .4, .5], 'A LUNGE THROUGH 2 FOES CUTS ALL AGAIN: {%}', 'eye+dagger')
  ] },
  { n: 'VENOMANCER', skills: [
    F_('venom', 'VENOM SAC', 'RESTORE MANA FOR VENOM STRIKES', 'regen', [.6, 1.2, 2], '+{} MANA A SECOND', 'vial+drop'),
    S_('grave', 'GRAVE SALT', 'CUT THROUGH UNDEAD FLESH', 'dmg', 'normal', [{ when: 'undead', v: .12 }, { when: 'undead', v: .24 }, { when: 'undead', v: .35 }], 'TWIN BLADE +{v%} AGAINST THE UNDEAD', 'dagger+skull'),
    S_('serpent', 'SERPENT COIL', 'DRIVE MONSTERS OFF YOUR PATH', 'mod', '', [[['magic', { kb: 1 }]], [['magic', { kb: 2 }]], [['magic', { kb: 3 }]]], ['PHANTOM STRIKE PUSHES 1 TILE FARTHER', 'PHANTOM STRIKE PUSHES 2 TILES FARTHER', 'PHANTOM STRIKE PUSHES 3 TILES FARTHER'], 'snake+wind'),
    S_('adder', 'ADDER OIL', 'COAT BOTH BLADES IN SLOW POISON', 'dot', 'normal', [2, 3, 4], 'TWIN BLADE: {} DAMAGE A SEC FOR 3 SEC', 'dagger+drop'),
    S_('antivenom', 'ANTIVENOM', 'PURGE THE PARTY AS YOU DASH', 'cure', 'magic', [1, 2, 3], ['PHANTOM STRIKE CURES THE PARTY OF POISON', 'AND OF ICE AND ROOTS', 'AND GUARDS AGAINST BOTH FOR 3 SEC'], 'vial+leaf'),
    S_('blackdose', 'BLACK DOSE', 'POISONED FOES ARE ALREADY LOST', 'dmg', 'all', [{ when: 'sick', v: .08 }, { when: 'sick', v: .15 }, { when: 'sick', v: .22 }], '+{v%} AGAINST POISONED FOES', 'vial+skull'),
    S_('second', 'SECOND FANG', 'A SPECTRAL BITE FOLLOWS THE STRIKE', 'again', 'magic', [.25, .35, .45], 'PHANTOM STRIKE STRIKES AGAIN FOR {%}', 'fang+plus'),
    S_('apothecary', 'APOTHECARY TRAIL', 'LEAVE HEALING WHERE THE DASH ENDS', 'hallow', 'cmagic', [2, 3, 4], 'DEATH MARK: HEALING GROUND, {} A SEC, 5 SEC', 'ground'),
    S_('white', 'WHITE DOSE', 'MEND FRIENDS AS YOU VANISH', 'aid', 'magic', [6, 10, 14], 'PHANTOM STRIKE HEALS NEAR COMPANIONS {}', 'vial+heart'),
    S_('viper', 'VIPER NEST', 'BURST VENOM FROM A MARKED FOE', 'blast', 'cmagic', [{ rad: 2, part: .3, need: 'sick' }, { rad: 3, part: .4, need: 'sick' }, { rad: 4, part: .5, need: 'sick' }], 'A POISONED FOE BURSTS: {rad} TILES, {part%}', 'snake+star')
  ] },
  { n: 'PHANTOM', skills: [
    F_('soft', 'SOFT SOLES', 'VANISH FOR LESS GUARD', 'block', [.1, .2, .3], 'SMOKE SCREEN USES {%} LESS GUARD', 'boot+shield'),
    F_('cat', 'CAT BALANCE', 'KEEP CONTROL UNDER PRESSURE', 'steady', [.4, .7, 1], ['PUSHED 40% LESS', 'PUSHED 70% LESS', 'NOTHING PUSHES YOU BACK'], 'paw+shield'),
    F_('dark', 'DARK CLOAK', 'SHELTER THE COMPANIONS BESIDE YOU', 'aura', [.05, .1, .15], 'COMPANIONS NEAR YOU TAKE {%} LESS', 'cloak+moon'),
    S_('shared', 'SHARED SMOKE', 'EXTEND SMOKE COVER TO FRIENDS', 'canopy', '', [{ r: 2, b: .15 }, { r: 3, b: .2 }, { r: 4, b: .25 }], 'SMOKE UP: FRIENDS TAKE {b%} LESS, {r} TILES', 'dome'),
    S_('midnight', 'MIDNIGHT PACE', 'A HIT CARRIES YOU ONWARD', 'stride', 'hit', [.08, .15, .22], 'MOVE {%} FASTER FOR 2 SEC AFTER A HIT', 'boot+moon'),
    S_('ash', 'ASH WASH', 'ONLY ASH WHERE YOU STOOD', 'dodge', '', [.05, .09, .13], '{%} OF BLOWS MISS YOU', 'mask+wind'),
    S_('empty', 'EMPTY MASK', 'A GHOST TAKES OVER THE MARK', 'summon', 'cmagic', [{ n: 1, d: 9, life: 8, look: 'shade' }, { n: 1, d: 12, life: 11, look: 'shade' }, { n: 2, d: 12, life: 11, look: 'shade' }], ['DEATH MARK CALLS A SHADE, 8 SEC', 'A STRONGER SHADE, 11 SEC', '2 SHADES, 11 SEC'], 'mask+plus'),
    S_('passing', 'PASSING ELBOW', 'GONE BEFORE THEY FALL', 'kill', '', [{ haste: 1.5 }, { haste: 2.5 }, { haste: 4 }], 'A KILL MAKES YOU FAST FOR {haste} SEC', 'fist+boot'),
    S_('moon', 'MOON DAGGERS', 'KNIVES FALL AROUND THE MARK', 'strike', 'cmagic', [{ n: 1, part: .35, w: 'knife' }, { n: 2, part: .35, w: 'knife' }, { n: 3, part: .35, w: 'knife' }], 'DEATH MARK CALLS KNIVES DOWN ON {n}, {part%}', 'knives+moon'),
    S_('room', 'ROOM OF SHADOWS', 'STRIKE FROM BOTH ENDS OF THE SMOKE', 'ambush', 'all', [{ rad: 2, part: .3 }, { rad: 3, part: .4 }, { rad: 4, part: .5 }], 'YOUR HIT FROM SMOKE ECHOES THERE: {rad}, {part%}', 'cloak+eye')
  ] }
];

TREES[13] = [ // ---------- DWARF ----------
  { n: 'RUNEMASTER', skills: [
    F_('rune', 'RUNE DUST', 'RECOVER MANA TO WORK ANOTHER RUNE', 'regen', [.6, 1.2, 2], '+{} MANA A SECOND', 'rune+drop'),
    S_('tomb', 'TOMB CHISEL', 'CHIP AWAY UNDEAD ARMOR', 'dmg', 'normal', [{ when: 'undead', v: .12 }, { when: 'undead', v: .24 }, { when: 'undead', v: .35 }], 'HAMMER BASH +{v%} AGAINST THE UNDEAD', 'tomb+dagger'),
    S_('forge', 'FORGE STAMP', 'MARK STONEBREAKER FOES WITH FIRE', 'dot', 'charged', [3, 4, 6], 'STONEBREAKER: {} DAMAGE A SEC FOR 3 SEC', 'anvil+fire'),
    S_('runic', 'RUNIC ECHO', 'A GHOST HAMMER FOLLOWS THE BASH', 'again', 'normal', [.25, .35, .45], 'HAMMER BASH STRIKES AGAIN FOR {%}', 'echo'),
    F_('anvil', 'ANVIL RHYTHM', 'KEEP A STEADY BEAT AFTER HITS', 'haste', [.07, .13, .19], '{%} FASTER FOR 2 SEC AFTER A HIT', 'anvil+bolt'),
    S_('carved', 'CARVED CHANNEL', 'SEND A WAVE ALONG CARVED STONE', 'wave', 'charged', [[2, .3], [3, .35], [4, .45]], 'STONEBREAKER SPLITS THE FLOOR: {0} TILES, {1%}', 'wave'),
    S_('light', 'LIGHT WELLS', 'CALL LIGHT THROUGH THE BROKEN ROCK', 'strike', 'cmagic', [{ n: 1, part: .35, w: 'light' }, { n: 2, part: .35, w: 'light' }, { n: 3, part: .35, w: 'light' }], 'EARTHQUAKE CALLS LIGHT DOWN ON {n}, {part%}', 'rune+star'),
    S_('cleansing', 'CLEANSING SEAL', 'SHAKE AILMENTS OFF COMPANIONS', 'cure', 'magic', [1, 2, 3], ['GROUND TREMOR CURES THE PARTY OF POISON', 'AND OF ICE AND ROOTS', 'AND GUARDS AGAINST BOTH FOR 3 SEC'], 'rune+leaf'),
    S_('runeofrest', 'RUNE OF REST', 'ETCH A HEALING CIRCLE UNDERFOOT', 'hallow', 'cmagic', [2, 3, 4], 'EARTHQUAKE: HEALING GROUND, {} A SEC, 5 SEC', 'ground'),
    S_('living', 'LIVING INSCRIPTION', 'WRITE A RUNE AND FIRE IT BY MAGIC', 'glyph', 'charged', [{ rad: 2, part: .3 }, { rad: 3, part: .4 }, { rad: 4, part: .5 }], 'STONEBREAKER LEAVES A RUNE: {rad} TILES, {part%}', 'rune+fire')
  ] },
  { n: 'SIEGE ENGINEER', skills: [
    F_('heavy', 'HEAVY HEAD', 'ADD WEIGHT TO THE HAMMER HEAD', 'melee', [.05, .1, .15], '+{%} HAMMER DAMAGE', 'heavy'),
    S_('quarry', 'QUARRY PICK', 'REACH BEYOND THE FRONT STONE', 'mod', '', [[['charged', { r: 1 }]], [['charged', { r: 1, tip: 1 }]], [['charged', { r: 2, tip: 1 }]]], ['STONEBREAKER REACHES 1 TILE FARTHER', 'AND STRIKES BESIDE ITS TIP', 'STONEBREAKER REACHES 2 TILES FARTHER'], 'pick+up'),
    S_('battering', 'BATTERING RAM', 'DRIVE MONSTERS DOWN THE TUNNEL', 'mod', '', [[['magic', { kb: 1 }]], [['magic', { kb: 2 }]], [['magic', { kb: 3 }]]], ['GROUND TREMOR PUSHES 1 TILE FARTHER', 'GROUND TREMOR PUSHES 2 TILES FARTHER', 'GROUND TREMOR PUSHES 3 TILES FARTHER'], 'horn+wind'),
    S_('tunnel', 'TUNNEL BLAST', 'SEND A LOW WAVE DOWN THE SHAFT', 'wave', 'normal', [[2, .3], [3, .35], [4, .45]], 'HAMMER BASH SPLITS THE FLOOR: {0} TILES, {1%}', 'pick+wind'),
    S_('twin', 'TWIN CHARGE', 'A SECOND TREMOR REPEATS THE HIT', 'again', 'magic', [.25, .35, .45], 'GROUND TREMOR STRIKES AGAIN FOR {%}', 'bomb+plus'),
    S_('wrecking', 'WRECKING BALL', 'LAUNCH A MONSTER OFF ITS FEET', 'mod', '', [[['charged', { kb: 1 }]], [['charged', { kb: 2 }]], [['charged', { kb: 3 }]]], ['STONEBREAKER PUSHES 1 TILE FARTHER', 'STONEBREAKER PUSHES 2 TILES FARTHER', 'STONEBREAKER PUSHES 3 TILES FARTHER'], 'chain+wind'),
    S_('hot', 'HOT SLAG', 'LEAVE A BURNING TRAIL ON VICTIMS', 'dot', 'magic', [2, 3, 5], 'GROUND TREMOR: {} DAMAGE A SEC FOR 3 SEC', 'rock+fire'),
    S_('demolition', 'DEMOLITION CUT', 'CRUSH THE WEAKEST PART OF THE LINE', 'dmg', 'charged', [{ when: 'weak', v: .12 }, { when: 'weak', v: .22 }, { when: 'weak', v: .35 }], 'STONEBREAKER +{v%} BELOW 35% HEALTH', 'pick+skull'),
    S_('cave', 'CAVE IN', 'THE FLOOR WILL NOT LET THEM RUN', 'field', 'cmagic', [{ part: .25, dur: 3, rad: 2, st: { chill: 1 } }, { part: .35, dur: 3, rad: 2, st: { chill: 1 } }, { part: .45, dur: 3, rad: 2, st: { chill: 1 } }], 'EARTHQUAKE LEAVES RUBBLE: {part%}, SLOWS', 'rock+clock'),
    S_('breach', 'BREACH CHARGE', 'OPEN A WIDER PATH THROUGH RUBBLE', 'breach', 'charged', [{ rad: 1, d: 14 }, { rad: 2, d: 20 }, { rad: 3, d: 26 }], 'A BROKEN WALL OR CRATE BLOWS UP: {rad} TILES, {d}', 'pick+fire')
  ] },
  { n: 'IRONBREAKER', skills: [
    F_('granite', 'GRANITE HEART', 'ADD HEARTS TO THE HEALTH BAR', 'hp', [20, 40, 60], HEARTS, 'heart+shield'),
    F_('hollow', 'HOLLOW STATUE', 'STAY IN STONE FORM FOR LESS', 'block', [.1, .2, .3], 'STONE FORM USES {%} LESS GUARD', 'rock+shield'),
    F_('under', 'UNDER THE CRAG', 'PROTECT NEARBY COMPANIONS', 'aura', [.05, .1, .15], 'COMPANIONS NEAR YOU TAKE {%} LESS', 'rock+heart'),
    S_('breaking', 'BREAKING OUT', 'HURT NEARBY MONSTERS AS STONE FALLS', 'burstout', '', [{ d: 10, rad: 1 }, { d: 16, rad: 1 }, { d: 22, rad: 1 }], 'LEAVING STONE FORM HITS CLOSE FOES FOR {d}', 'rock+star'),
    F_('quartz', 'QUARTZ FACE', 'TURN SHOTS FROM THE STATUE', 'reflect', [.25, .5, .75], 'STONE FORM SENDS {%} OF SHOTS BACK', 'mirror'),
    S_('iron', 'IRON SHOULDER', 'LET THEM BREAK THEIR TEETH', 'thorns', '', [4, 7, 10], 'FOES WHO STRIKE YOU TAKE {}', 'armor+fang'),
    S_('livingrampart', 'LIVING RAMPART', 'SHIELD FRIENDS AROUND THE STATUE', 'canopy', '', [{ r: 2, b: .15 }, { r: 3, b: .2 }, { r: 4, b: .25 }], 'STONE UP: FRIENDS TAKE {b%} LESS, {r} TILES', 'dome'),
    F_('bedrock', 'BEDROCK', 'SURVIVE ONE FATAL BLOW', 'angel', [.15, .3, .45], 'ONCE, A FATAL BLOW LEAVES YOU {%} HEALTH', 'rock+skull'),
    S_('masons', 'MASONS HYMN', 'HEAL FRIENDS AS THE GROUND SHAKES', 'aid', 'cmagic', [6, 10, 14], 'EARTHQUAKE HEALS NEAR COMPANIONS {}', 'horn+heart'),
    S_('axe', 'AXE AVALANCHE', 'CAST AXES AS THE STATUE BREAKS', 'salvo', '', [{ d: 14, r: 2, w: 'axe' }, { d: 20, r: 4, w: 'axe' }, { d: 28, r: 6, w: 'axe' }], 'AFTER A BLOCK, AXES FLY 8 WAYS: {r} TILES, {d}', 'axe+star')
  ] }
];

TREES[14] = [ // ---------- SORCERESS ----------
  { n: 'ENCHANTRESS', skills: [
    F_('silken', 'SILKEN CHARM', 'WEAVE MORE MANA INTO EACH SECOND', 'regen', [.6, 1.2, 2], '+{} MANA A SECOND', 'thread+drop'),
    F_('velvet', 'VELVET CIRCLE', 'SHELTER FRIENDS AT YOUR SIDE', 'aura', [.05, .1, .15], 'COMPANIONS NEAR YOU TAKE {%} LESS', 'cloak+heart'),
    S_('fading', 'FADING CURSE', 'HUNT THE WOUNDED WITH CURSES', 'dmg', 'magic', [{ when: 'weak', v: .12 }, { when: 'weak', v: .22 }, { when: 'weak', v: .35 }], 'CURSE BOLT +{v%} BELOW 35% HEALTH', 'skull+drop'),
    S_('unbinding', 'UNBINDING', 'CAST A CURSE TO CLEANSE FRIENDS', 'cure', 'magic', [1, 2, 3], ['CURSE BOLT CURES THE PARTY OF POISON', 'AND OF ICE AND ROOTS', 'AND GUARDS AGAINST BOTH FOR 3 SEC'], 'chain+leaf'),
    S_('rose', 'ROSE CHARM', 'SEND FRIENDS A GIFT WITH EACH CURSE', 'aid', 'magic', [6, 10, 14], 'CURSE BOLT HEALS NEAR COMPANIONS {}', 'flower+heart'),
    S_('unwelcome', 'UNWELCOME GUEST', 'PUSH A MONSTER OUT OF THE CIRCLE', 'mod', '', [[['magic', { kb: 1 }]], [['magic', { kb: 2 }]], [['magic', { kb: 3 }]]], ['CURSE BOLT PUSHES 1 TILE FARTHER', 'CURSE BOLT PUSHES 2 TILES FARTHER', 'CURSE BOLT PUSHES 3 TILES FARTHER'], 'skull+wind'),
    S_('enchanted', 'ENCHANTED COURT', 'LAY A HEALING COURT AT YOUR FEET', 'hallow', 'cmagic', [2, 3, 4], 'ARCANE STORM: HEALING GROUND, {} A SEC, 5 SEC', 'ground'),
    F_('fortunes', 'FORTUNES KNOT', 'CATCH A FRIEND AT DEATHS DOOR', 'miracle', [.1, .18, .25], '{%} CHANCE TO SAVE A DYING COMPANION', 'thread+star'),
    S_('double', 'DOUBLE HEX', 'REPEAT THE BITE OF A CURSE', 'again', 'magic', [.25, .35, .45], 'CURSE BOLT STRIKES AGAIN FOR {%}', 'skull+plus'),
    S_('turncoat', 'TURNCOAT', 'MAKE THE FRONT MONSTER CHANGE SIDES', 'turn', 'magic', [{ t: 1.5, part: .25 }, { t: 2.5, part: .35 }, { t: 3.5, part: .45 }], 'CURSED FOE FIGHTS ITS KIND: {t} SEC, {part%}', 'puppet')
  ] },
  { n: 'CELESTIAL MAGE', skills: [
    F_('star', 'STAR GLASS', 'FOCUS STARLIGHT INTO BOTH ORBS', 'melee', [.05, .1, .15], '+{%} ORB DAMAGE', 'orb+up'),
    S_('heavy', 'HEAVY PLANET', 'DRIVE BACK THE FRONT RANK', 'mod', '', [[['charged', { kb: 1 }]], [['charged', { kb: 2 }]], [['charged', { kb: 3 }]]], ['GREATER ORB PUSHES 1 TILE FARTHER', 'GREATER ORB PUSHES 2 TILES FARTHER', 'GREATER ORB PUSHES 3 TILES FARTHER'], 'orb+wind'),
    F_('fast', 'FAST ORBIT', 'ORB HITS HASTEN YOUR NEXT CAST', 'haste', [.07, .13, .19], '{%} FASTER FOR 2 SEC AFTER A HIT', 'orb+bolt'),
    S_('falling', 'FALLING STARS', 'STARS FALL AROUND AN ORB STRIKE', 'strike', 'charged', [{ n: 1, part: .35, w: 'star' }, { n: 2, part: .35, w: 'star' }, { n: 3, part: .35, w: 'star' }], 'GREATER ORB CALLS STARS DOWN ON {n}, {part%}', 'orb+star'),
    S_('comet', 'COMET TAIL', 'SEAR THE VICTIMS OF THE GREATER ORB', 'dot', 'charged', [2, 3, 5], 'GREATER ORB: {} DAMAGE A SEC FOR 3 SEC', 'orb+fire'),
    S_('binary', 'BINARY STARS', 'A SISTER ORB ECHOES THE HIT', 'again', 'normal', [.25, .35, .45], 'ENERGY ORB STRIKES AGAIN FOR {%}', 'orb+plus'),
    S_('solar', 'SOLAR WIND', 'THE STORM TAKES THE WHOLE ROOM', 'mod', '', [[['cmagic', { rad: 1 }]], [['cmagic', { rad: 1, dur: 1 }]], [['cmagic', { rad: 1, dur: 2 }]]], ['ARCANE STORM IS 1 TILE WIDER', 'AND LASTS 1 SEC LONGER', 'AND LASTS 2 SEC LONGER'], 'wind+star'),
    S_('event', 'EVENT HORIZON', 'CRUSH WEAKENED MONSTERS', 'dmg', 'charged', [{ when: 'weak', v: .12 }, { when: 'weak', v: .22 }, { when: 'weak', v: .35 }], 'GREATER ORB +{v%} BELOW 35% HEALTH', 'orb+skull'),
    S_('second', 'SECOND SKY', 'THE HEAVENS PAY FOR SOME OF IT', 'free', 'spell', [.1, .2, .3], '{%} CHANCE THAT MAGIC COSTS NO MANA', 'orb+moon'),
    S_('gravity', 'GRAVITY WELL', 'DRAW THE HORDE INTO THE STORM', 'well', 'cmagic', [{ r: 3, n: 1 }, { r: 4, n: 2 }, { r: 5, n: 2 }], ['ARCANE STORM PULLS FOES 1 TILE, 3 TILES WIDE', 'ARCANE STORM PULLS FOES 2 TILES, 4 TILES WIDE', 'ARCANE STORM PULLS FOES 2 TILES, 5 TILES WIDE'], 'eye+star')
  ] },
  { n: 'SPELLWEAVER', skills: [
    F_('fine', 'FINE SILVER', 'MAINTAIN YOUR MIRROR FOR LESS', 'block', [.1, .2, .3], 'MIRROR WARD USES {%} LESS GUARD', 'mirror'),
    F_('loom', 'LOOM ANCHOR', 'KEEP YOUR FOOTING BEHIND THE GLASS', 'steady', [.4, .7, 1], ['PUSHED 40% LESS', 'PUSHED 70% LESS', 'NOTHING PUSHES YOU BACK'], 'thread+shield'),
    F_('heart', 'HEART THREAD', 'SHARE EACH HEART WITH FRIENDS', 'share', [.3, .55, .8], 'COMPANIONS GET {%} OF YOUR HEARTS', 'thread+heart'),
    S_('hall', 'HALL OF MIRRORS', 'COVER FRIENDS WITH YOUR WARD', 'canopy', '', [{ r: 2, b: .15 }, { r: 3, b: .2 }, { r: 4, b: .25 }], 'MIRROR UP: FRIENDS TAKE {b%} LESS, {r} TILES', 'dome'),
    S_('broken', 'BROKEN GLASS', 'CUT NEARBY FOES AS THE MIRROR FALLS', 'burstout', '', [{ d: 10, rad: 1 }, { d: 16, rad: 1 }, { d: 22, rad: 1 }], 'LOWERING A STRUCK WARD CUTS CLOSE FOES FOR {d}', 'gem+star'),
    S_('quick', 'QUICK STITCH', 'THE NEXT CURSE IS HALF SEWN', 'cd', 'magic', [.06, .12, .18], 'CURSE BOLT IS {%} FASTER', 'thread+clock'),
    S_('sever', 'SEVER THE KNOT', 'CUT EVERY LOOSE END', 'cheap', 'spell', [.08, .15, .22], 'MAGIC COSTS {%} LESS MANA', 'thread+dagger'),
    S_('golden', 'GOLDEN THREAD', 'BIND WOUNDS WITH STORM MAGIC', 'aid', 'cmagic', [6, 10, 14], 'ARCANE STORM HEALS NEAR COMPANIONS {}', 'thread+plus'),
    S_('prismatic', 'PRISMATIC HEX', 'SCATTER LIGHT AROUND A CURSED FOE', 'strike', 'magic', [{ n: 1, part: .35, w: 'light' }, { n: 2, part: .35, w: 'light' }, { n: 3, part: .35, w: 'light' }], 'CURSE BOLT CALLS LIGHT DOWN ON {n}, {part%}', 'gem+eye'),
    S_('mirror', 'MIRROR LOOM', 'WEAVE A CAPTURED SHOT INTO AN ORB', 'loom', 'normal', [{ n: 1, part: .4 }, { n: 2, part: .5 }, { n: 3, part: .6 }], 'AFTER A SENT-BACK SHOT, ORB HITS {n} MORE: {part%}', 'thread+orb')
  ] }
];

TREES[15] = [ // ---------- DARK KNIGHT ----------
  { n: 'BLOOD KNIGHT', skills: [
    F_('crimson', 'CRIMSON HEART', 'WIDEN YOUR RESERVE OF LIFE', 'hp', [20, 40, 60], HEARTS, 'heart+drop'),
    F_('blood', 'BLOOD CHALICE', 'DRINK DEEPER FROM HEARTS', 'heart', [5, 10, 15], 'HEARTS HEAL {} MORE', 'goblet+drop'),
    F_('pain', 'PAIN THRESHOLD', 'STAND FIRM WHEN BADLY WOUNDED', 'stand', [.12, .22, .32], '{%} LESS HARM BELOW 35% HEALTH', 'armor+drop'),
    S_('bloodtithe', 'BLOOD TITHE', 'DRAW LIFE FROM A NEARBY WOUND', 'tithe', 'normal', [{ n: 3, at: .4 }, { n: 5, at: .5 }, { n: 7, at: .6 }], 'BELOW {at%} HEALTH, DARK BLADE HEALS {n}', 'sword+drop'),
    F_('racing', 'RACING PULSE', 'KEEP THE BLADE MOVING AFTER A HIT', 'haste', [.07, .13, .19], '{%} FASTER FOR 2 SEC AFTER A HIT', 'heart+bolt'),
    S_('butchers', 'BUTCHERS CUT', 'CUT THROUGH THE WOUNDED', 'dmg', 'charged', [{ when: 'weak', v: .12 }, { when: 'weak', v: .22 }, { when: 'weak', v: .35 }], 'CURSED CLEAVE +{v%} BELOW 35% HEALTH', 'exec'),
    S_('red', 'RED REFLECTION', 'A BLOODY SHADOW REPEATS THE CUT', 'again', 'normal', [.25, .35, .45], 'DARK BLADE STRIKES AGAIN FOR {%}', 'swords+plus'),
    F_('bloodpact', 'BLOOD PACT', 'PASS HEARTS TO THE PARTY', 'share', [.3, .55, .8], 'COMPANIONS GET {%} OF YOUR HEARTS', 'goblet+heart'),
    S_('gore', 'GORE TIDE', 'SCATTER ENEMIES WITH A HEAVY CUT', 'mod', '', [[['charged', { kb: 1 }]], [['charged', { kb: 2 }]], [['charged', { kb: 3 }]]], ['CURSED CLEAVE PUSHES 1 TILE FARTHER', 'CURSED CLEAVE PUSHES 2 TILES FARTHER', 'CURSED CLEAVE PUSHES 3 TILES FARTHER'], 'wave+drop'),
    S_('crimsonfeast', 'CRIMSON FEAST', 'FEED THE PARTY WITH A CROWDED REAP', 'feast', 'cmagic', [{ n: 3, max: 9 }, { n: 4, max: 16 }, { n: 5, max: 25 }], 'SOUL REAPER HEALS ALL {n} A FOE, UP TO {max}', 'goblet+star')
  ] },
  { n: 'DREADLORD', skills: [
    F_('hollow', 'HOLLOW CROWN', 'STORE PAIN FOR LESS GUARD', 'block', [.1, .2, .3], 'SOUL GUARD USES {%} LESS GUARD', 'crown+shield'),
    F_('black', 'BLACK SABATONS', 'HOLD THE GATE AGAINST A CHARGE', 'steady', [.4, .7, 1], ['PUSHED 40% LESS', 'PUSHED 70% LESS', 'NOTHING PUSHES YOU BACK'], 'boot+shield'),
    F_('iron', 'IRON RETINUE', 'NEARBY FRIENDS TAKE LESS HARM', 'aura', [.05, .1, .15], 'COMPANIONS NEAR YOU TAKE {%} LESS', 'flag+shield'),
    S_('mantle', 'MANTLE OF DREAD', 'GUARD COMPANIONS WITH YOUR SOUL', 'canopy', '', [{ r: 2, b: .15 }, { r: 3, b: .2 }, { r: 4, b: .25 }], 'GUARD UP: FRIENDS TAKE {b%} LESS, {r} TILES', 'dome'),
    S_('tyrants', 'TYRANTS HAND', 'DRIVE AWAY AN ATTACKER', 'mod', '', [[['normal', { kb: 1 }]], [['normal', { kb: 2 }]], [['normal', { kb: 3 }]]], ['DARK BLADE PUSHES 1 TILE FARTHER', 'DARK BLADE PUSHES 2 TILES FARTHER', 'DARK BLADE PUSHES 3 TILES FARTHER'], 'fist+wind'),
    F_('spiteful', 'SPITEFUL PLATE', 'TURN MISSILES BACK AT THEIR OWNERS', 'reflect', [.25, .5, .75], 'SOUL GUARD SENDS {%} OF SHOTS BACK', 'mirror'),
    S_('dark', 'DARK DECREE', 'SEND A CRACK ALONG THE FLOOR', 'wave', 'charged', [[2, .3], [3, .35], [4, .45]], 'CURSED CLEAVE SPLITS THE FLOOR: {0} TILES, {1%}', 'wave'),
    F_('unpaid', 'UNPAID DEBT', 'DENY ONE DEATH PER EXPEDITION', 'angel', [.15, .3, .45], 'ONCE, A FATAL BLOW LEAVES YOU {%} HEALTH', 'book+skull'),
    S_('kneel', 'KNEEL', 'THE CROWD GOES QUIET', 'mod', '', [[['cmagic', { st: { stun: .4 } }]], [['cmagic', { st: { stun: .7 } }]], [['cmagic', { st: { stun: 1 } }]]], ['SOUL REAPER STUNS FOR 0.4 SEC', 'SOUL REAPER STUNS FOR 0.7 SEC', 'SOUL REAPER STUNS FOR 1 SEC'], 'crown+skull'),
    S_('throne', 'THRONE OF FEAR', 'RELEASE STORED PAIN TO ROUT A MOB', 'dread', '', [{ r: 2, t: 1 }, { r: 3, t: 2 }, { r: 4, t: 3 }], 'FREED SOULS: FOES IN {r} TILES FLEE {t} SEC', 'throne')
  ] },
  { n: 'SOULBREAKER', skills: [
    F_('night', 'NIGHT WELL', 'FUEL ANOTHER SHADOW SPELL', 'regen', [.6, 1.2, 2], '+{} MANA A SECOND', 'orb+drop'),
    S_('spirit', 'SPIRIT BANE', 'HUNT THE UNDEAD WITH SHADOW', 'dmg', 'magic', [{ when: 'undead', v: .12 }, { when: 'undead', v: .24 }, { when: 'undead', v: .35 }], 'SHADOW WAVE +{v%} AGAINST THE UNDEAD', 'tomb+wind'),
    S_('long', 'LONG SHADOW', 'EXTEND THE CURSED EDGE', 'mod', '', [[['charged', { r: 1 }]], [['charged', { r: 1, st: { chill: 2 } }]], [['charged', { r: 2, st: { chill: 2 } }]]], ['CURSED CLEAVE REACHES 1 TILE FARTHER', 'AND SLOWS FOES FOR 2 SEC', 'CURSED CLEAVE REACHES 2 TILES FARTHER'], 'sword+moon'),
    S_('dusk', 'DUSK TIDE', 'A SECOND WAVE FOLLOWS THE FIRST', 'again', 'magic', [.25, .35, .45], 'SHADOW WAVE STRIKES AGAIN FOR {%}', 'wave+moon'),
    S_('blackember', 'BLACK EMBER', 'LEAVE A CURSED WOUND BURNING', 'dot', 'charged', [3, 4, 6], 'CURSED CLEAVE: {} DAMAGE A SEC FOR 3 SEC', 'sword+fire'),
    S_('soul', 'SOUL CURRENT', 'THE SHADOWS RUN FASTER', 'cd', 'magic', [.06, .12, .18], 'SHADOW WAVE IS {%} FASTER', 'skull+clock'),
    S_('pale', 'PALE SPIRES', 'CALL GHOST LIGHTS AROUND THE REAP', 'strike', 'cmagic', [{ n: 1, part: .35, w: 'light' }, { n: 2, part: .35, w: 'light' }, { n: 3, part: .35, w: 'light' }], 'SOUL REAPER CALLS LIGHT DOWN ON {n}, {part%}', 'candle+star'),
    S_('harvest', 'HARVEST MOON', 'REAP THE WOUNDED FROM AFAR', 'dmg', 'magic', [{ when: 'weak', v: .12 }, { when: 'weak', v: .22 }, { when: 'weak', v: .35 }], 'SHADOW WAVE +{v%} BELOW 35% HEALTH', 'skull+moon'),
    S_('quiet', 'QUIET GRAVE', 'LEAVE HEALING WHERE SOULS FALL', 'hallow', 'cmagic', [2, 3, 4], 'SOUL REAPER: HEALING GROUND, {} A SEC, 5 SEC', 'tomb+heart'),
    S_('chain', 'CHAIN OF SOULS', 'BIND THE LINE AND BREAK IT TOGETHER', 'chain', 'magic', [{ part: .3 }, { part: .4 }, { part: .5 }], 'WAVE BINDS FOES, CLEAVE HITS ALL BOUND: {part%}', 'chain+skull')
  ] }
];
