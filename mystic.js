'use strict';
// ===== World Mystic Weapons and battlefield discoveries =====
// A Mystic Weapon is a world's own alternate weapon: rare, six uses, any warrior. A tap spends one; a long hold spends three and
// mana and lets loose a staged attack built from the same beats as the Ultimates, inside one hard damage allowance per target.
// Rules and numbers come from mystic-weapons.js. Only the worlds in LIVE can appear; the rest wait until the first has been played.
const MYSTIC_ICONS = [
  ['.........0......', '.......0020.....', '.....0222220....', '.....02221220...', '.....022111220..', '.....0222100220.', '......0222001220', '......0022211120', '.....01102221220', '....011100222000', '...01110..0200..', '..01110....0....', '.01110..........', '.2220...........', '.222............', '................'],
  ['..........000000', '..........022220', '.........0022120', '.........0221220', '.........0212220', '........00212220', '.......00212220.', '......00022200..', '.....01000200...', '....01110000....', '...01110..0.....', '..01110.........', '.01110..........', '.2220...........', '.222............', '................'],
  ['...........2....', '...........22222', '...........22222', '.....2....222122', '.....22220222122', '......2221221222', '......2222221222', '......211221222.', '.....011222222..', '....01110.222...', '...01110...2....', '..01110.........', '.01110..........', '.2220...........', '.222............', '................'],
  ['.......222222...', '.....222222222..', '..2221111111122.', '..22222222222222', '..2222...0..2222', '..2222..010...22', '..222..01110...2', '....2.01110.....', '.....01110......', '....01110.......', '...01110........', '..01110.........', '.01110..........', '.2220...........', '.222............', '................'],
  ['................', '................', '................', '...........2222.', '...111111112222.', '..0122222222000.', '..0122222222000.', '..0111111112000.', '..0111111112222.', '..0111111112222.', '..2222222222222.', '..211122111.....', '...221..221.....', '...221..221.....', '................', '................'],
  ['..........2.....', '........2220222.', '.......222101222', '.......222101222', '.......222101222', '.......222101222', '.......01220222.', '......01122222..', '.....011102.....', '....01110.......', '...01110........', '..01110.........', '.01110..........', '.2220...........', '.222............', '................'],
  ['................', '..........2.....', '....22222222....', '....211111112...', '....21111111122.', '...2222222221112', '...222.011122122', '...2..01110..22.', '.....01110....2.', '....01110.......', '...01110........', '..01110.........', '.01110..........', '.2220...........', '.222............', '................'],
  ['..............2.', '.............222', '.........2...222', '.........22.2122', '........22221222', '........22212222', '.....2.22212222.', '....2222212222..', '.....2221222....', '....0122222.....', '...0111222......', '..01110.222.....', '.01110...2......', '.2220...........', '.222............', '................'],
  ['..........22....', '.....22...22....', '.....22.........', '................', '.12222222222221.', '.12222222222221.', '.11111111111111.', '.11111111111111.', '..110000000011..', '..110000000011..', '..111222222111..', '..111222222111..', '...1111111111...', '...2211111122...', '...2211111122...', '................'],
  ['................', '.............2..', '............222.', '...........222..', '.........0222...', '........0222....', '.......02220....', '......02220.....', '....102220......', '...111220.......', '...01110........', '.2011111........', '.02122111.......', '.2220..1........', '.222............', '................'],
  ['...........22...', '...........22...', '........22.222..', '........22.2222.', '........22.222..', '........02222...', '.......011111...', '......0111111...', '.....01112......', '....01110.......', '...01110........', '..01110.........', '.01110..........', '.2220...........', '.222............', '................'],
  ['........222222..', '.......22212222.', '......2200100022', '......2200100022', '......2111221112', '......2200220022', '......2200100022', '......02221222..', '.....01122222...', '....01110.......', '...01110........', '..01110.........', '.01110..........', '.2220...........', '.222............', '................'],
  ['.........0......', '.......0020.....', '.....0222220....', '.....02221220...', '.....022100220..', '.....0222001220.', '......0222111220', '......0022210020', '.....01102220020', '....011100222000', '...01110..0200..', '..01110....0....', '.01110..........', '.2220...........', '.222............', '................'],
  ['................', '........11......', '.......111......', '.......11.......', '......111.....11', '......111....111', '.....111.....11.', '....1111....111.', '....111.....111.', '...111.....111..', '.11111....1111..', '..0.1.....111...', '.000.....111....', '...000.11111....', '....0...0.1.....', '.......000......'],
  ['.......11.......', '....22211222....', '...2222112222...', '..222000000222..', '.22200022000222.', '.22000122100022.', '.22000122100022.', '.22000022000022.', '.22200000000222.', '..222000000222..', '...2222222222...', '....22222222....', '.......22.......', '.......22.......', '................', '................'],
  ['......1122....11', '......11222...11', '.......22222.222', '........22222222', '........11111122', '........1111112.', '.......01222222.', '......01122222..', '.....01110......', '....01110.......', '...01110........', '..01110.........', '.01110..........', '.2220...........', '.222............', '................'],
  ['........2.......', '....2...22...2..', '....22..22...2..', '.2..22.2222.22.2', '.22.2222222.2222', '.222222222222222', '.222222002222222', '.222222002222222', '..2222200222222.', '..2111111111112.', '..2111111111112.', '..2222222222222.', '..2222222222222.', '......1111......', '......1111......', '................']
];
const MysticArms = (() => {
  const LIVE = [0];                        // the Hellforged Maul, Infernal Dungeon
  const TINT = [11, 10, 8, 6, 9, 5, 4, 11, 7, 3, 10, 14, 13, 8, 5, 14, 15];   // which element art each world's attack borrows
  const FIGURE = ['hammer', 'crystal', 'tree', 'skull', 'cannon', 'eye', 'axe', 'phoenix', 'flask', 'knife', 'fist', 'star', 'hammer', 'knife', 'crown', 'star', 'crown'];
  const flag = () => typeof location !== 'undefined' && /[?&]mystic=on/.test(location.search);
  const id = w => 'mw' + w;
  const SWING = ['hammer', 'bow', 'axe', 'axe', 'crossbow', 'staff', 'pick', 'sword', 'staff', 'sword', 'bow', 'staff', 'hammer', 'dagger', 'staff', 'staff', 'staff'];
  const swing = w => ({ bow: 'bow', staff: 'fire' })[SWING[w]] || SWING[w];
  const held = p => { const w = p.weapons[1], e = w && EQUIP[w]; return e && e.mystic !== undefined ? WorldMystics.forWorld(e.mystic) : null; };
  const inHand = p => p.wi > 0 && !p.aw ? held(p) : null;

  // every world's weapon is known to the HUD, the computer players and the icon painter, but none is in any ordinary pool
  for (const W of WorldMystics.entries) {
    const k = id(W.world), ab = Object.assign(ML('eq_' + k, W.name.toUpperCase(), W.tap, W.range, { cd: W.cooldown }), { g: W.geometry, kind: W.kind, spd: 13, cat: 'normal', slot: 'equip', wid: k });
    WEAPONS[k] = { name: W.name.toUpperCase(), cd: W.cooldown, dmg: 2, brk: 2 };
    EQUIP[k] = { uses: W.uses, mystic: W.world, ab, big: Object.assign({}, ab, { id: 'big_' + k, n: W.special, cat: 'magic', slot: 'mystic', r: 4, mp: W.mana, ch: W.chargeTime }) };
  }
  const paint = D.wicon;
  D.wicon = (g, o) => { const m = /^mw(\d+)$/.exec(o.w); if (m) g.art(MYSTIC_ICONS[+m[1]], 0, 0); else paint(g, o); };

  // ---------- using it ----------
  const rank = p => Math.max(0, Math.min(5, powerOf(p) | 0));
  function face(p, slot) { if (unseen(p)) { p.gd = null; if (p.tl) Legends.unveiled(p); floatText(p.x, p.y - 14, 'SEEN', 2); } if (p.ai) { const a = lockOf(p).at; lockOf(p).at = null; if (a && standing(a.e)) setAim(p, turnDir(dirTo360(a.e.x - p.x, a.e.y - p.y), a.off || 0)); } else if (lockOn(p)) takeAim(p, lockReach(p, [slot])); }
  function spend(p, n) { p.uses -= n; if (p.uses <= 0) dropEquip(p, true); }
  function note(p, what) { if (p.ai || G.auto || G.lab) return; const M = SaveManager.data.meta, B = M.mystics || (M.mystics = {}), w = held(p).world, r = B[w] || (B[w] = { claims: 0, releases: 0 }); r[what]++; SaveManager.save(); }

  function tap(p, W) {
    face(p, 'normal');
    const up = 1 + .04 * rank(p), cap = [Math.min(41, Math.round(W.tap * up)), W.rivalTap];
    const ab = Object.assign({}, EQUIP[id(W.world)].ab, { d: cap[0], dm: cap[0], dr: cap[1], cap, rank: rank(p), kit: TINT[W.world] });
    const atk = newAtk(p, ab); atk.d = atk.dm = cap[0]; atk.dr = cap[1]; atk.mul = 1; atk.U = { own: p, ab, out: new Map(), B: cap.slice(), hard: true };
    p.cd = W.cooldown; p.atkDur = .26; p.atkT = .26; p.atkW = id(W.world); p.flip ^= 1; p.stats.attacks++;
    COMP[ab.g](p, ab, atk); spend(p, W.tapUses);
  }
  // the full release: three or more beats around the spot it was cast from, all drawing on one allowance for each target
  function release(p, W) {
    face(p, 'charged');
    const cap = WorldMystics.cap(W, rank(p)), c = TINT[W.world], last = Math.max(...W.beats.map(b => b[0] === 'rain' ? b[2] : b[1])) + .3;
    const ab = { id: id(W.world) + '_full', n: W.special, g: 'burst', d: cap[0], r: 3, cd: 0, cat: 'magic', slot: 'mystic', rank: rank(p), kit: c, cap };
    p.mana -= W.mana; p.cd = Math.max(W.recovery, last); p.atkDur = .26; p.atkT = .26; p.atkW = id(W.world); p.stats.attacks++;
    note(p, 'releases');
    const atk = newAtk(p, ab); atk.mul = 1;
    const U = { own: p, ab, atk, x: p.x, y: p.y, tx: tx(p), ty: ty(p), c, out: new Map(), B: cap.slice(), hard: true };
    const S = Maximum.extend(ultStage(p, U), p, aimOf(p));
    for (const [op, ...args] of W.beats) S[op](...args.map(a => a && typeof a === 'object' ? Object.assign({}, a) : a));
    G.fx.push({ k: 'mwDark', t: 1.5, d: 1.5 }, { k: 'mwSig', x: p.x, y: p.y, w: W.world, t: last, d: last }, { k: 'ring', x: p.x, y: p.y, t: .35 });
    announce(W.special + '!', 1.6); sfx('ult'); sfx(ULT_VOICE[c]); G.shake = Math.max(G.shake, .25); if (!p.ai) Input.rumble(400, 1, 1);
    spend(p, W.chargeUses);
  }
  // called instead of the ordinary attack while the weapon is in hand
  function use(p, slot) {
    if (p.cd > 0 || p.frozen > 0 || !p.alive) return undefined;
    const W = inHand(p); if (!W) return false;
    if (slot !== 'charged') { tap(p, W); return true; }
    if (p.root > 0) return reject(p, 'ROOTED');
    if (p.uses < W.chargeUses) return reject(p, 'NEED ' + W.chargeUses + ' USES');
    if (p.mana < W.mana) return reject(p, 'NEED ' + W.mana + ' MANA');
    release(p, W); return true;
  }

  // ---------- finding it ----------
  // the game's modes, whatever they are called by the expedition or the championship
  const mode = () => { if (G.stage) return { treasure: 'rush', key: 'key', escape: 'jail', relic: 'relic', siege: 'siege', portals: 'siege', hunt: 'hunt', survive: 'survival' }[G.stage.type] || G.stage.type; return G.mode; };
  const offline = () => !(G.online || G.tv || G.adv || G.lab || G.bossFight || (typeof LAN !== 'undefined' && (LAN.G === G || LAN.quest)));
  const dice = tag => new RNG(parseInt(SaveManager._hash(G.seed + tag), 36) >>> 0);
  function init() {
    G.mystic = null; G.extras = null;
    if (!offline()) return;
    const m = mode();
    if (m !== 'survival') G.extras = { n: 0, at: 0, r: dice(':extras') };
    const w = G.worldIdx;
    if (!LIVE.includes(w) || !['key', 'rush', 'jail', 'relic', 'siege'].includes(m)) return;
    if (flag() || WorldMystics.ticket(dice(':mystic').next())) G.mystic = { world: w, mode: m, state: 'waiting', next: 0, inst: 'mw' + w + ':' + G.seed };
  }
  const time = () => G.dur + G.bonusTime;
  // somewhere fair: open, out of harm's way, and not at anyone's feet
  function spot(near) {
    const taken = new Set(G.items.map(i => idx(tx(i), ty(i)))), who = G.players.filter(q => q.alive && !q.escaped);
    if (!who.length) return null;
    const reach = bfs(tx(who[0]), ty(who[0]), openT), far = (x, y) => Math.min(...who.map(q => Math.abs(tx(q) - x) + Math.abs(ty(q) - y)));
    let pool = dropPool(false).filter(([x, y]) => !solidT(x, y) && reach.dist[idx(x, y)] >= 0 && !taken.has(idx(x, y)) && !(G.haz[idx(x, y)] > 0) && !G.W.traps.some(t => t.x === x && t.y === y) && !G.enemies.some(e => Math.abs(tx(e) - x) + Math.abs(ty(e) - y) < 3));
    if (near) pool = pool.map(q => [Math.abs(q[0] - near[0]) + Math.abs(q[1] - near[1]), q]).sort((a, b) => a[0] - b[0]).slice(0, 1).map(a => a[1]);
    else { const good = pool.filter(([x, y]) => far(x, y) >= 6); if (good.length) pool = good; }
    return pool.length ? pool[dice(':spot' + Math.floor(G.time)).int(0, pool.length - 1)] : null;
  }
  function place(x, y, uses, life, inst, world) {
    const it = spawnItem('mw', x * TS + 8, y * TS + 8, { world, uses, inst, life, dwell: 0 });
    G.fx.push({ k: 'ring', x: it.x, y: it.y, t: .6 }); return it;
  }
  function claim(p, it) {
    const had = p.weapons[1];
    if (had) { const e = EQUIP[had]; if (e && !e.rare && e.mystic === undefined) spawnItem('w:' + had, p.x + 4, p.y, { lockT: 1.5 }); }
    p.weapons[1] = id(it.world); p.wi = 1; p.uses = it.uses; p.mwInst = it.inst;
    const W = WorldMystics.forWorld(it.world);
    floatText(p.x, p.y - 24, W.name.toUpperCase() + '!', 2); announce(CLASSES[p.cls].name + ' TOOK THE ' + W.name.toUpperCase(), 2.4); sfx('secret'); if (!p.ai) Input.rumble(200, .8, .8);
    note(p, 'claims');
  }
  // death lays the very same weapon down again, with exactly what was left in it
  function fall(p) {
    const W = held(p); if (!W) return;
    const left = p.uses, inst = p.mwInst; p.weapons.pop(); p.wi = 0; p.uses = 0; p.mwInst = null;
    const q = spot([tx(p), ty(p)]), life = Math.min(20, time() - G.time);
    if (q && left > 0 && life > 0) place(q[0], q[1], left, life, inst, W.world);
  }
  function weapons(dt) {
    const M = G.mystic;
    if (M && M.state === 'waiting' && G.time >= M.next) {
      const dur = G.dur, left = time() - G.time;
      if (left < 40) M.state = 'gone';
      else if (G.time >= Math.min(55, dur * .24) && (M.mode !== 'siege' || G.siege && G.siege.act === 2)) {
        const q = spot(); M.next = G.time + 3;
        if (q) { M.state = 'out'; const W = WorldMystics.forWorld(M.world); place(q[0], q[1], W.uses, 35, M.inst, M.world); announce('THE ' + W.name.toUpperCase() + ' HAS APPEARED!', 3.5); sfx('secret'); }
      }
    }
    for (let i = G.items.length - 1; i >= 0; i--) {
      const it = G.items[i]; if (it.type !== 'mw') continue;
      it.life -= dt; if (it.life <= 0) { G.items.splice(i, 1); G.fx.push({ k: 'dust', x: it.x, y: it.y, t: .5 }); continue; }
      // stand on it a moment to take it up; one already holding a Mystic Weapon leaves it lying
      let who = null, bd = 11; for (const p of G.players) if (p.alive && !p.escaped && !p.aw && !held(p)) { const d = Math.hypot(p.x - it.x, p.y - it.y); if (d < bd) { bd = d; who = p; } }
      if (!who) { it.dwell = 0; it.by = null; continue; }
      if (it.by !== who.id) { it.by = who.id; it.dwell = 0; }
      it.dwell += dt; if (it.dwell >= .3) { G.items.splice(i, 1); claim(who, it); }
    }
  }

  // ---------- the four battlefield discoveries ----------
  const EXTRA = { rune: { n: 'RUNE CACHE', w: 45 }, ward: { n: 'WARD SHARD', w: 25 }, quick: { n: 'QUICKENING SIGIL', w: 20 }, reserve: { n: 'MYSTIC RESERVE', w: 10 } };
  // one roll when an elite falls or an ordinary chest is opened: never in place of what was there
  function chance(x, y, force) {
    const E = G.extras; if (!E || E.n >= 3 || !force && (G.time < 20 || time() - G.time < 30 || G.time < E.at)) return null;
    if (!force && E.r.next() >= .12) return null;
    let roll = E.r.next() * 100, k = 'rune'; for (const n in EXTRA) { if (roll < EXTRA[n].w) { k = n; break; } roll -= EXTRA[n].w; }
    if (k === 'rune' && !G.runes) k = 'ward';
    E.n++; E.at = G.time + 35; const it = spawnItem('pu', x, y, { k }); floatText(x, y - 14, EXTRA[k].n, 2); G.fx.push({ k: 'ring', x, y, t: .5 }); return it;
  }
  function take(p, it) {
    if (it.k === 'rune') { let got = false; for (let i = 0; i < 2; i++) got = takeRune(p) || got; if (!got) return false; }
    else if (it.k === 'ward') { if (p.shieldE >= p.shieldMax && !(p.shieldBreak > 0)) return false; p.shieldE = Math.min(p.shieldMax, p.shieldE + p.shieldMax * .35); p.shieldBreak = Math.max(0, p.shieldBreak - .5); }
    else if (it.k === 'quick') p.quickT = 8;
    else { if (p.mana >= 100) return false; p.mana = Math.min(100, p.mana + 60); }
    sfx('pick'); floatText(p.x, p.y - 14, EXTRA[it.k].n, 2); G.fx.push({ k: 'ring', x: p.x, y: p.y, t: .35 }); return true;
  }
  const quicken = p => p.quickT > 0 ? .85 : 1;
  function tick(dt) { for (const p of G.players) if (p.quickT > 0) p.quickT = p.alive ? Math.max(0, p.quickT - dt) : 0; weapons(dt); }

  // ---------- what is seen ----------
  const EXTRA_ART = {
    rune: ['................', '....1...........', '...121..........', '..12221.........', '.1222221..1.....', '..12221..121....', '...121..12221...', '....1..1222221..', '........12221...', '.........121....', '..........1.....', '................', '................', '................', '................', '................'],
    ward: ['................', '..222222222222..', '..211111111112..', '..211121111112..', '..211112211112..', '..211111221112..', '..211112211112..', '..211122111112..', '...2111211112...', '...2111111112...', '....21111112....', '.....211112.....', '......2112......', '.......22.......', '................', '................'],
    quick: ['................', '...2222222222...', '....21111112....', '....21222212....', '.....212212.....', '......2112......', '.......22.......', '......2112......', '.....211112.....', '....21122112....', '....21222212....', '...2222222222...', '................', '....1..1..1.....', '................', '................'],
    reserve: ['................', '......2222......', '......1111......', '......2112......', '.....211112.....', '....21111112....', '...2111111112...', '...2122222212...', '...2122222212...', '...2122222212...', '...2111111112...', '....21111112....', '.....222222.....', '................', '................', '................']
  };
  D.pickup = (g, o) => g.art(EXTRA_ART[o.k], 0, 0);
  const sprite = it => it.type === 'mw' ? Spr.get('wicon', G.pal, { w: id(it.world) }) : Spr.get('pickup', G.pal, { k: it.k });
  // the Mystic Weapon on the floor: a pillar of light, so everyone knows where it is
  function mark(it) {
    const pal = G.pal, x = Math.round(it.x), y = Math.round(it.y), beat = Math.floor(G.time * 8) % 2;
    for (let k = 0; k < 7; k++) rectF(pal[(k + beat) % 2 ? 1 : 2], x - 2, y - 14 - k * 7, 4, 5);
    for (let k = 0; k < 10; k++) { const a = k * .628 + G.time * 2; rectF(pal[k % 2 ? 2 : 1], Math.round(x + Math.cos(a) * 12) - 1, Math.round(y + 4 + Math.sin(a) * 5), 2, 2); }
    if (it.dwell > 0) rectF(pal[2], x - 8, y + 11, Math.round(16 * Math.min(1, it.dwell / .3)), 2);
  }
  // under everyone's feet: a short dimming, never over the warnings
  function ground() {
    const f = G.fx.find(q => q.k === 'mwDark'); if (!f || plainLook()) return;
    const T_ = f.d - f.t, a = Math.min(1, T_ / .15) * Math.min(1, f.t / .35) * (calm() ? .2 : .32), c = ctx;
    c.globalAlpha = a; c.fillStyle = G.pal[0]; c.fillRect(-64, -64, MW * TS + 128, MH * TS + 128); c.globalAlpha = 1;
  }
  // over the caster: the great shape of the weapon rises and comes down with the second blow
  function sig(f) {
    const u = f.d - f.t, rise = Math.min(1, u / .3), drop = Math.max(0, Math.min(1, (u - .45) / .2));
    stamp(FIGURE[f.w], f.x, f.y - 30 + drop * 30, 3, G.pal[2], G.pal[1], rise, f.t < .35 || calm());
    const R = 12 + 30 * Math.min(1, u / .6); for (let i = 0; i < 24; i++) { const q = i / 24 * 6.283 + G.time; rectF(G.pal[i % 3 ? 1 : 2], Math.round(f.x + Math.cos(q) * R), Math.round(f.y + 4 + Math.sin(q) * R * .62), 2, 2); }
  }
  // gathering: motes drawn in, then a seal, so rivals can see it coming
  function gather(p) {
    const W = inHand(p); if (!W || !(p.charge > .15) || p.uses < W.chargeUses || p.mana < W.mana) return;
    const pal = G.pal, X = Math.round(p.x), Y = Math.round(p.y), u = Math.min(1, p.charge / W.chargeTime);
    for (let k = 0; k < 8; k++) { const a = k * .785 + G.time * 5, r = 24 - 16 * u; rectF(pal[k % 2 ? 2 : 1], Math.round(X + Math.cos(a) * r), Math.round(Y - 2 + Math.sin(a) * r), 2, 2); }
    if (p.charge > .6) { const s = Math.floor(Math.min(1, (p.charge - .6) / .75) * 4); for (let i = 0; i < 5 + s * 5; i++) { const q = i / (5 + s * 5) * 6.283 - G.time * 2; rectF(pal[u >= 1 ? 2 : 1], Math.round(X + Math.cos(q) * (10 + s * 2)) - 1, Math.round(Y + 6 + Math.sin(q) * (5 + s)), 3, 2); } }
    if (u >= 1 && Math.floor(G.time * 12) % 2) for (const [dx, dy] of [[0, -20], [-3, -17], [3, -17], [0, -14]]) rectF(pal[2], X + dx - 1, Y + dy, 3, 3);
  }
  // six small segments over the head of whoever carries one
  function pips(p) {
    const W = inHand(p); if (!W) return; const pal = G.pal, X = Math.round(p.x) - 11, Y = Math.round(p.y) - 24, three = p.charge >= W.chargeTime && p.uses >= 3;
    for (let k = 0; k < W.uses; k++) rectF(k < p.uses ? pal[three && k >= p.uses - 3 && Math.floor(G.time * 10) % 2 ? 1 : 2] : pal[0], X + k * 4, Y, 3, 3);
  }
  return { LIVE, swing, held, inHand, use, init, tick, spot, place, claim, fall, chance, take, quicken, sprite, mark, ground, sig, gather, pips, EXTRA };
})();
