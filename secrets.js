'use strict';
// ===== Secrets of the Keep: one hidden cache in each of the 17 realms, its gear, and a weapon for those who come back =====
// Quest only, offline. A secret is never an objective and never worth score: it can always be walked past.
// [name, what must be done, how many, the line shown, gear: name, slot, what it does]
const SECRET_REALMS = [
  ['FORGE OF ASH', 'crate', 3, 'SMASH THREE FORGE CRATES', 'EMBER TONGS', 'gloves', 'A GUARDED BLOW: NEXT CHARGE 8% MORE'],
  ['FROZEN CHIME', 'switch', 2, 'RING BOTH FROST CHIMES', 'FROST COMPASS', 'amulet', 'FIRST CHILL A STAGE: 40% SHORTER'],
  ['OLD GROWTH SHRINE', 'switch', 2, 'LIGHT BOTH MOSS LANTERNS', 'ROOTBOUND GREAVES', 'boots', 'AFTER STANDING STILL: 8% FASTER'],
  ['THE NINTH COFFIN', 'kill', 4, 'FELL THE FOUR CRYPT SENTRIES', 'MOURNERS MANTLE', 'armor', 'FIRST BLOW IN THE BACK: 30% LESS'],
  ['SMUGGLERS LOCKBOX', 'chest', 2, 'OPEN TWO MARKED CHESTS', 'BRASS SEXTANT', 'relic', 'FIRST CHEST A STAGE: 4 KEEP GOLD'],
  ['SCARAB CHAMBER', 'order', 3, 'WAKE THE SCARAB TILES IN ORDER', 'SANDS OF MERCY', 'ring', 'BADLY HURT: A KILL HEALS 3'],
  ['THE UNCLAIMED SEAM', 'crate', 3, 'BREAK THREE ORE CRATES', 'PROSPECTORS LENS', 'helmet', 'A BROKEN CRATE: 2 MANA'],
  ['DRAGONS EMBER CACHE', 'kill', 3, 'FELL THE THREE EMBER DRAKES', 'SCALE OF TEMPERING', 'armor', 'A FIRE HIT: 25% LESS'],
  ['MIRE LANTERN', 'switch', 2, 'LIGHT BOTH DRY LANTERNS', 'BOGWALKERS', 'boots', 'POISON WEARS OFF 15% SOONER'],
  ['THE EMPTY PORTRAIT', 'switch', 2, 'PRESS BOTH BLIND PORTRAITS', 'MIRROR CUFF', 'gloves', 'A GUARDED BLOW: 4 GUARD BACK'],
  ['PEARL RELIQUARY', 'kill', 3, 'FELL THE THREE PEARL SENTRIES', 'TIDEGLASS RING', 'ring', 'EVERY 8TH LANDED ATTACK: 2 MANA'],
  ['THE LOCKED INDEX', 'order', 3, 'READ THE RUNE BOOKS IN ORDER', 'INDEX OF SPARKS', 'relic', 'A CHARGED HIT: 2 MANA'],
  ['THE HIDDEN ARMORY', 'crate', 3, 'SMASH THREE WEAPON RACKS', 'FORGED VAMBRACE', 'gloves', 'PUSHED BY FOES 20% LESS'],
  ['SPINNERS CACHE', 'kill', 3, 'FELL THE THREE WEB SENTRIES', 'SILKGUARD HOOD', 'helmet', 'FIRST ROOT A STAGE: 40% SHORTER'],
  ['THE FALLEN CONSTELLATION', 'order', 3, 'WAKE THE STARS IN ORDER', 'DAWN LENS', 'amulet', 'LOW MANA: A KILL GIVES 4 MANA'],
  ['THE FALSE PRIZE', 'chest', 2, 'OPEN TWO PRIZE LOCKERS', 'JESTERS COIN', 'ring', 'FIRST CRATE A STAGE: 5 KEEP GOLD'],
  ['THE UNWRITTEN ROOM', 'switch', 2, 'WAKE BOTH VOID RUNES', 'NULL ANCHOR', 'relic', 'FIRST SLOW A STAGE: HALVED']
].map(([n, kind, count, line, gear, slot, does], world) => ({ world, n, kind, count, line, gear, slot, does, id: 'cache' + String(world).padStart(2, '0') }));
// [name, pieces by realm, what two give, what four give]
const SECRET_SETS = [
  ['VEIL OF THE FORGOTTEN', [3, 9, 13, 16], 'ICE, ROOTS AND POISON 6% SHORTER', 'ONCE A STAGE, NEAR DEATH: 8 GUARD'],
  ['FORGEMASTERS OATH', [0, 6, 7, 10], '4% LESS FIRE HARM', 'A GUARDED BLOW: NEXT CHARGE 8% MORE'],
  ['FARWALKER', [1, 2, 4, 15], '3% FASTER', 'OPENING A CHEST: 4 MANA'],
  ['GILDED REGALIA', [5, 8, 14, 12], 'GUARD RETURNS 4% FASTER', 'FIRST STAGE WON: 20 KEEP GOLD']
];
const SECRET = { chance: .2, window: { crate: 45, chest: 45, switch: 20, order: 20, kill: 45 }, hold: { crate: .5, chest: .9, switch: .35, order: .35, cache: .7 }, gold: 25 };

const Secrets = (() => {
  const flag = () => (typeof location !== 'undefined' && /[?&]secret=([a-z]+)/.exec(location.search) || [])[1];
  const online = () => G.online || typeof LAN !== 'undefined' && (LAN.G === G || LAN.quest);
  const book = F => F.secrets || (F.secrets = { found: {}, myth: {}, sigils: 0 });
  const TYPES = ['treasure', 'key', 'escape', 'relic'];
  const lv = () => Equip.level(Expedition.hero);
  const item = id => ['u', id, lv(), (1 + Math.floor(Math.random() * 2e9)).toString(36)].join('.');

  // one secret an expedition, only after one has been won, never beside a rare sighting or a surprise
  function setup(stage) {
    G.secret = null; const forced = Secrets.force || flag();
    if (!Expedition.hero || !stage || !TYPES.includes(stage.type) || G.lms || online() || forced === 'off') return;
    const F = Expedition.hero.fw, R = F.run, D = SECRET_REALMS[G.worldIdx]; if (!R || !D || book(F).found[D.id]) return;
    if (!forced && (R.secret || F.exp < 2 || G.rare && G.rare.id || G.surprise)) return;
    const r = new RNG((G.seed ^ 0x5ec2e7) >>> 0); if (!forced && r.next() >= SECRET.chance) return;
    G.secret = { D, r, state: 'wait', marks: [], done: 0, t: 0, opener: null, cache: null };
  }

  const free = (x, y) => x > 1 && y > 1 && x < MW - 2 && y < MH - 2 && tileAt(x, y) === T.FLOOR && !STARTS.some(s => Math.abs(x - s.x) + Math.abs(y - s.y) < 4) && !G.W.chests.some(c => Math.abs(x - c.x) + Math.abs(y - c.y) < 2) && !G.W.traps.some(t => Math.abs(x - t.x) + Math.abs(y - t.y) < 2);
  const humans = () => G.players.filter(p => !p.ai && p.team === 0 && p.alive && !p.escaped);
  function spots(n) {
    const who = humans()[0]; if (!who) return null;
    const D = bfs(tx(who), ty(who), (x, y) => !solidT(x, y) && tileAt(x, y) !== T.PIT, 14).dist, good = [];
    for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) { const d = D[idx(x, y)]; if (d >= 4 && d <= 13 && free(x, y)) good.push([x, y]); }
    const out = [];
    while (out.length < n && good.length) { const i = G.secret.r.int(0, good.length - 1), [x, y] = good.splice(i, 1)[0]; if (out.every(([a, b]) => Math.abs(a - x) + Math.abs(b - y) >= 3)) out.push([x, y]); }
    return out.length === n ? out : null;
  }

  function begin(S) {
    const L = spots(S.D.count); if (!L) return false;
    S.marks = L.map(([x, y], i) => ({ x: x * TS + 8, y: y * TS + 8, tx: x, ty: y, n: i + 1, on: false }));
    if (S.D.kind === 'kill') for (const m of S.marks) { const e = spawnEnemy(worldPop().p[0] || worldPop().e[0], m.tx, m.ty, false); if (e) { e.sentry = true; e.loot = []; m.foe = e; } else m.on = true; }
    S.state = 'marks'; floatText(S.marks[0].x, S.marks[0].y - 22, S.D.n, 2); announce('SECRET: ' + S.D.line, 3); sfx('rune2'); return true;
  }
  function solve(S) {
    const at = spots(1) || [[S.marks[0].tx, S.marks[0].ty]];
    S.cache = { x: at[0][0] * TS + 8, y: at[0][1] * TS + 8 }; S.state = 'cache'; announce(S.D.n + ': THE CACHE IS OPEN', 3); sfx('secret'); G.fx.push({ k: 'ring', x: S.cache.x, y: S.cache.y, t: .6 });
  }
  function claim(S, p) {
    const hero = Expedition.hero, F = hero.fw, B = book(F); S.state = 'done';
    if (B.found[S.D.id]) return;
    B.found[S.D.id] = F.exp * 10 + F.run.stage; B.sigils++; F.inv.push(item(S.D.id)); F.bank += SECRET.gold; hero.gold = F.bank; SaveManager.save();
    announce('FOUND: ' + S.D.gear, 3); floatText(p.x, p.y - 22, '+' + SECRET.gold + ' GOLD', 2); sfx('win');
  }

  // USE beside a mark or the cache; walking off stops
  function use(p) {
    const S = G.secret; if (!S || p.ai || p.team !== 0) return false;
    const L = S.state === 'cache' ? [S.cache] : S.state === 'marks' && S.D.kind !== 'kill' ? S.marks.filter(m => !m.on) : [];
    const m = L.find(q => Math.hypot(p.x - q.x, p.y - q.y) <= TS * 1.3); if (!m) return false;
    if (!S.opener) { S.opener = p; S.at = m; S.need = S.hold = SECRET.hold[S.state === 'cache' ? 'cache' : S.D.kind]; sfx('pick'); }
    return true;
  }
  function work(S, m) {
    if (S.state === 'cache') return claim(S, S.opener);
    if (S.D.kind === 'order' && m.n !== S.done + 1) { for (const q of S.marks) q.on = false; S.done = 0; S.t = 0; floatText(m.x, m.y - 14, 'WRONG ORDER', 2); sfx('denied'); return; }
    m.on = true; S.done++; if (S.done === 1) S.t = SECRET.window[S.D.kind]; G.fx.push({ k: 'spark', x: m.x, y: m.y, t: .3 }); sfx('rune2');
    if (S.done >= S.D.count) solve(S);
  }

  function tick(dt) {
    const S = G.secret; if (!S || S.state === 'done' || G.over) return;
    if (S.state === 'wait') { if (G.time < 8) return; if (begin(S)) { if (!Secrets.force) Expedition.hero.fw.run.secret = true; } else if (G.time > 60) S.state = 'done'; return; }
    if (S.opener) {
      const p = S.opener, m = S.at;
      if (!p.alive || Math.hypot(p.x - m.x, p.y - m.y) > TS * 1.4) S.opener = null; else if ((S.hold -= dt) <= 0) { work(S, m); S.opener = null; }
    }
    if (S.state !== 'marks') return;
    if (S.D.kind === 'kill') { for (const m of S.marks) if (!m.on && !G.enemies.includes(m.foe)) { m.on = true; S.done++; } if (S.done >= S.D.count) solve(S); return; }
    // too slow: the marks close again
    if (S.done && (S.t -= dt) <= 0) { for (const q of S.marks) q.on = false; S.done = 0; floatText(S.marks[0].x, S.marks[0].y - 14, 'IT CLOSES AGAIN', 2); }
  }

  // ---------- the weapon: come back to the realm with its warrior, win the stage without falling ----------
  function stageWon(world, stageKey) {
    const hero = Expedition.hero; if (!hero || online()) return [];
    const F = hero.fw, B = book(F), D = SECRET_REALMS[world], got = []; if (!D || !B.found[D.id] || B.found[D.id] >= stageKey) return got;
    for (const W of MYTHS) { if (W.world !== world || B.myth[W.id]) continue; const p = G.players.find(q => q.team === 0 && q.cls === W.cls); if (!p || !p.alive || p.stats.deaths > 0) continue; B.myth[W.id] = true; F.inv.push(item(W.id)); got.push(W.n); }
    return got;
  }

  function draw() {
    const S = G.secret; if (!S || S.state === 'done' || S.state === 'wait') return;
    const P = G.pal, beat = Math.floor(G.time * 4) % 2, list = S.state === 'cache' ? [S.cache] : S.marks;
    for (const m of list) {
      const X = Math.round(m.x), Y = Math.round(m.y), R = (c, a, b, w, h) => rectF(P[c], X + a, Y + b, w, h);
      if (S.state === 'cache') { R(0, -8, -8, 16, 16); R(2, -7, -7, 14, 14); R(1, -6, -3, 12, 9); R(0, -1, -3, 2, 4); R(2, -2 + beat * 4, -11, 2, 2); }
      else if (S.D.kind === 'kill') { if (!m.on && m.foe) { const x = Math.round(m.foe.x), y = Math.round(m.foe.y); rectF(P[2], x - 2, y - 17 - beat, 5, 5); rectF(P[0], x - 1, y - 16 - beat, 3, 3); } }
      else if (S.D.kind === 'crate') { if (!m.on) { R(0, -7, -7, 14, 14); R(1, -6, -6, 12, 12); R(2, -6, -1, 12, 2); R(2, -1, -6, 2, 12); R(2, -3, -10 - beat, 6, 2); } else { R(1, -6, 3, 12, 3); R(0, -2, 2, 3, 3); } }
      else if (S.D.kind === 'chest') { R(0, -8, -6, 16, 13); R(1, -7, -1, 14, 7); R(1, -6, m.on ? -10 : -5, 12, 3); R(2, -1, -2, 2, 4); if (!m.on) R(2, -2, -10 - beat, 4, 3); }
      else { R(0, -6, -9, 12, 16); R(1, -5, -8, 10, 14); R(m.on ? 2 : 0, -3, -5, 6, 6); if (m.on) R(2, -1, -11 - beat, 2, 2); }
      if (S.D.kind === 'order' && S.state === 'marks') { const t = String(m.n); ctx.drawImage(textCanvas(t, P[m.on ? 1 : 2], 1), X - 2, Y + 8); }
    }
    if (S.opener) { const X = Math.round(S.at.x), Y = Math.round(S.at.y); rectF(P[0], X - 8, Y - 18, 16, 4); rectF(P[2], X - 7, Y - 17, Math.round(14 * (1 - S.hold / S.need)), 2); }
    else for (const m of list) if (!m.on && (S.state === 'cache' || S.D.kind !== 'kill') && humans().some(p => Math.hypot(p.x - m.x, p.y - m.y) < TS * 2)) { const w = textW('USE', 1), X = Math.round(m.x), Y = Math.round(m.y); rectF(P[0], X - w / 2 - 1, Y - 22, w + 2, 9); ctx.drawImage(textCanvas('USE', P[2], 1), Math.round(X - w / 2), Y - 21); }
  }

  const found = F => Object.keys((F.secrets || {}).found || {}).length;
  return { setup, tick, use, draw, stageWon, found, force: null };
})();

// ---------- the weapons: the 16 found legendaries gain a signature of their own, and 16 Mythic ones stand above them ----------
// [class, legendary id, mythic name, mythic line, realm, the move: its name and beats at strength k]
const MYTH_ARMS = [
  [0, 'kingmaker', 'CROWNCLEAVER', 'THE CROWN COMES DOWN', 12, 'CROWNFALL', k => [['cross', .35, 3, 'light', k, { up: 'sword' }]]],
  [1, 'hunter', 'THORNMOON', 'THE FOREST RAINS BACK', 2, 'WILDWOOD RAIN', k => [['rain', .35, 1.1, 5, 'arrow', k]]],
  [2, 'storm', 'THUNDER ARCHIVE', 'EVERY STORM, WRITTEN DOWN', 11, 'STORM LEDGER', k => [['cross', .35, 5, 'bolt', k, { conduct: 1 }]]],
  [3, 'card', 'VAULTFANG', 'THE HOUSE ALWAYS BLEEDS', 6, 'JACKPOT OF KNIVES', k => [['fan', .35, 'knife', 3, k]]],
  [4, 'argument', 'RIFTBREAKER', 'THE FLOOR AGREES', 0, 'WORLDSPLITTER', k => [['cross', .35, 3, 'lava', k, { brk: 2, sd: 2 }]]],
  [5, 'dayafter', 'DAWN COVENANT', 'MORNING IS A PROMISE', 14, 'SUNLIT SANCTUARY', k => [['ring', .35, 3, k, { up: 'sword' }]]],
  [6, 'undertaker', 'GRAVECALLER', 'THEY ANSWER', 3, 'OSSUARY ERUPTION', k => [['ring', .35, 2, k, { up: 'hand' }]]],
  [7, 'ingredient', 'AURIC CRUCIBLE', 'ALL THAT BOILS IS GOLD', 8, 'ALCHEMICAL DELUGE', k => [['pound', .35, 3, 'flask', k, { rad_: 1, pool: 'acid' }]]],
  [8, 'heartwood', 'ROOT OF AGES', 'OLDER THAN THE MAZE', 2, 'WORLDROOT', k => [['cross', .35, 3, 'root', k, { up: 'root' }]]],
  [9, 'admiral', 'LEVIATHANS TOOTH', 'THE DEEP FIRES FIRST', 4, 'BROADSIDE TEMPEST', k => [['fan', .35, 'cannon', 3, k]]],
  [10, 'zero', 'WINTERGLASS LANCE', 'NOTHING MOVES IN WHITE', 1, 'WHITEOUT', k => [['ring', .35, 3, k, { up: 'ice', st: { chill: 2 } }]]],
  [11, 'ashmaker', 'DRAGONS BREATH', 'THE SKY IS A FURNACE', 7, 'CALDERA', k => [['rain', .35, 1.2, 5, 'meteor', k, { rad_: 1, fire: 1 }]]],
  [12, 'quiet', 'WIDOWS FANG', 'SILK, THEN SILENCE', 13, 'SILK GUILLOTINE', k => [['fan', .35, 'knife', 5, k]]],
  [13, 'mountain', 'UNDERKINGS HAMMER', 'DEEP ROCK REMEMBERS', 5, 'FAULTLINE FORGE', k => [['cross', .35, 4, 'rock', k, { brk: 2, sd: 2 }]]],
  [14, 'mirror10', 'STARFALL PRISM', 'SEVEN STARS FALL', 15, 'SEVENFOLD REFRACTION', k => [['rain', .35, 1.1, 5, 'bolt', k]]],
  [15, 'debt', 'BLACK SUN', 'NOON GOES OUT', 16, 'ECLIPSE REQUIEM', k => [['ring', .35, 3, k]]]
];
const MYTHS = MYTH_ARMS.map(([cls, legend, n, say, world]) => ({ id: 'depth_' + legend, cls, n, say, world }));
// the moves, by weapon id. A Mythic strikes harder, costs more mana and rests longer
const MAX_NAMED = {};
for (const [cls, legend, , , , move, beats] of MYTH_ARMS) {
  MAX_NAMED[legend] = { n: move, mp: 40, c: cls, rest: 7, beats: beats(.35) };
  MAX_NAMED['depth_' + legend] = { n: move + ' II', mp: 45, c: cls, rest: 8, beats: beats(.5) };
}

// ---------- their places among the named things ----------
for (const D of SECRET_REALMS) { const S = SECRET_SETS.find(q => q[1].includes(D.world)); EXTRA_NAMED.push(N_(D.id, D.gear, D.slot, 3, D.n, {}, [], S ? [D.does, S[0] + '. 2: ' + S[2], '4: ' + S[3]] : [D.does], undefined, D.world === 12 ? { steady: .2 } : undefined)); }
for (const [cls, legend, n, say, , move] of MYTH_ARMS) EXTRA_NAMED.push(N_('depth_' + legend, n, 'weapon', 5, say, { dmg: .18 }, [], ['FULLY ENHANCED: ' + move], cls));
