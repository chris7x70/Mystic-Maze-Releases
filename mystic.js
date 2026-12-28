'use strict';
// ===== World Mystic Weapons and battlefield discoveries =====
// A Mystic Weapon is a world's own alternate weapon: rare, six uses, any warrior. A tap spends one; a long hold spends three and
// mana and lets loose a staged attack built from the same beats as the Ultimates, inside one hard damage allowance per target.
// Rules and numbers come from mystic-weapons.js. Each appears only in its own world.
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
  const LIVE = WorldMystics.entries.map(w => w.world);   // every world has its own
  const TINT = [11, 10, 8, 6, 9, 5, 4, 11, 7, 3, 10, 14, 13, 8, 5, 14, 15];   // which element art each world's attack borrows
  const FIGURE = ['hammer', 'icicle', 'tree', 'skull', 'cannon', 'eye', 'axe', 'phoenix', 'flask', 'knife', 'crystal', 'star', 'fist', 'arrow', 'crown', 'meteor', 'eye'];
  const flag = () => typeof location !== 'undefined' && /[?&]mystic=on/.test(location.search);
  const id = w => 'mw' + w;
  const SWING = ['hammer', 'bow', 'axe', 'axe', 'crossbow', 'staff', 'pick', 'sword', 'staff', 'sword', 'bow', 'staff', 'hammer', 'dagger', 'staff', 'staff', 'staff'];
  const swing = w => ({ bow: 'bow', staff: 'fire' })[SWING[w]] || SWING[w];
  const held = p => { const w = p.weapons[1], e = w && EQUIP[w]; return e && e.mystic !== undefined ? WorldMystics.forWorld(e.mystic) : null; };
  const inHand = p => p.wi > 0 && !p.aw ? held(p) : null;

  // every world's weapon is known to the HUD, the computer players and the icon painter, but none is in any ordinary pool
  for (const W of WorldMystics.entries) {
    const k = id(W.world), ab = Object.assign(ML('eq_' + k, W.name.toUpperCase(), W.tap, W.range, { cd: W.cooldown }), { g: W.geometry, kind: W.kind, spd: 13, rad: W.geometry === 'throw' ? 1 : 0, cat: 'normal', slot: 'equip', wid: k });
    WEAPONS[k] = { name: W.name.toUpperCase(), cd: W.cooldown, dmg: 2, brk: 2 };
    EQUIP[k] = { uses: W.uses, mystic: W.world, ab, big: Object.assign({}, ab, { id: 'big_' + k, n: W.special, cat: 'magic', slot: 'mystic', r: 4, mp: W.mana, ch: W.chargeTime }) };
  }
  const paint = D.wicon;
  D.wicon = (g, o) => { const m = /^mw(\d+)$/.exec(o.w); if (m) g.art(MYSTIC_ICONS[+m[1]], 0, 0); else paint(g, o); };

  // ---------- using it ----------
  const rank = p => Math.max(0, Math.min(5, powerOf(p) | 0));
  function face(p, slot) { if (unseen(p)) { p.gd = null; if (p.tl) Legends.unveiled(p); floatText(p.x, p.y - 14, 'SEEN', 2); } if (p.ai) { const a = lockOf(p).at; lockOf(p).at = null; if (a && standing(a.e)) setAim(p, turnDir(dirTo360(a.e.x - p.x, a.e.y - p.y), a.off || 0)); } else if (lockOn(p)) takeAim(p, lockReach(p, [slot])); }
  function spend(p, n) { p.uses -= n; if (p.uses <= 0) dropEquip(p, true); }
  function note(p, what) { if (p.ai || G.auto || G.lab || flag()) return;   // (a find made with the test flag does not count)
    const M = SaveManager.data.meta, B = M.mystics || (M.mystics = {}), w = held(p).world, r = B[w] || (B[w] = { claims: 0, releases: 0 }); r[what]++; SaveManager.save(); }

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
    G.fx.push({ k: 'mwDark', t: 1.5, d: 1.5 }, { k: 'mwSig', x: p.x, y: p.y, w: W.world, dir: aimOf(p), t: last, d: last }, { k: 'ring', x: p.x, y: p.y, t: .35 });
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
    else {
      const away = pool.filter(([x, y]) => far(x, y) >= 4); if (away.length) pool = away;
      const walk = who.map(q => bfs(tx(q), ty(q), (x, y) => !solidT(x, y) || BREAKABLE(tileAt(x, y))).dist);
      const gap = ([x, y]) => { const d = walk.map(w => w[idx(x, y)]); return d.some(v => v < 0) ? 1e9 : Math.max(...d) - Math.min(...d); };
      pool = pool.map(q => [gap(q), q]).sort((a, b) => a[0] - b[0]).slice(0, Math.max(1, pool.length >> 2)).map(a => a[1]);
    }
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
  const mayTake = (p, it) => p.alive && !p.escaped && !p.aw && !(p.frozen > 0) && !p.blocking && !held(p)
    // a computer companion leaves it for a player of their own side who is close by
    && !(p.ai && G.players.some(q => !q.ai && q.alive && !q.escaped && allied(p, q) && !held(q) && Math.hypot(q.x - it.x, q.y - it.y) < 6 * TS));
  // the weapon within reach, if this warrior could take it: Use then belongs to it, not to a chest or a door
  const near = p => G.items.find(it => it.type === 'mw' && mayTake(p, it) && Math.hypot(p.x - it.x, p.y - it.y) < 12) || null;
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
      // hold Use beside it a moment to take it up (the computer's warriors need only stand there); one Mystic Weapon to a warrior
      let who = null, bd = 12; for (const p of G.players) if (mayTake(p, it) && (p.ai || p.useHeld)) { const d = Math.hypot(p.x - it.x, p.y - it.y); if (d < bd) { bd = d; who = p; } }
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
    if (G.players.some(p => !p.ai && near(p) === it)) { const t = textCanvas('HOLD USE', pal[2], 1), w = textW('HOLD USE', 1); rectF(pal[0], x - w / 2 - 1, y - 20, w + 2, 9); ctx.drawImage(t, Math.round(x - w / 2), y - 19); }
    if (it.dwell > 0) rectF(pal[2], x - 8, y + 11, Math.round(16 * Math.min(1, it.dwell / .3)), 2);
  }
  // under everyone's feet: a short dimming, never over the warnings
  function ground() {
    const f = G.fx.find(q => q.k === 'mwDark'); if (!f || plainLook()) return;
    const T_ = f.d - f.t, a = Math.min(1, T_ / .15) * Math.min(1, f.t / .35) * (calm() ? .2 : .32), c = ctx;
    c.globalAlpha = a; c.fillStyle = G.pal[0]; c.fillRect(-64, -64, MW * TS + 128, MH * TS + 128); c.globalAlpha = 1;
  }
  // ---------- the great shapes over the caster ----------
  const twin = half => half.map(r => r + r.split('').reverse().join(''));
  const BIG = {
    mwdragon: twin(['#.............', '##........#...', '###.......##..', '##+#.......##.', '##++##......##', '#+#++##....###', '#+##++##..####', '+.###++####+##', '..#.##+###+o#+', '....#.##.#+++#', '..........####', '..........#ooo', '..........#o#o', '...........#oo', '............##']),
    mwwings: twin(['##............', '+###..........', '.++###........', '..+++###......', '...#++++##....', '..........##..', '#########..##.', '++++++++###+##', '.#+#+#+#+++###', '............##', '....###++#####', '..##+++###..##', '.#++###.....##', '##+##.........', '###...........']),
    mwdeck: ['.........#...........#..........', '........##+.........##+.........', '.......#++++.......#++++........', '......#++++++.....#++++++.......', '.....#++++++++...#++++++++......', '.........#...........#..........', '################################', '#++++++++++++++++++++++++++++++#', '#++ooo++++++++ooo+++++++++ooo++#', '#++o#o++++++++o#o+++++++++o#o++#', '.#+ooo++++++++ooo+++++++++ooo+#.', '..#++++++++++++++++++++++++++#..', '...##########################...']
  };
  const dot = (x, y, col, w, h) => rectF(col, Math.round(x), Math.round(y), w || 2, h || w || 2);
  const circle = (x, y, r, col, n, sq) => { for (let i = 0; i < n; i++) { const q = i / n * 6.283; dot(x + Math.cos(q) * r, y + Math.sin(q) * r * (sq || 1), col, 3); } };
  // a spectral dragon rears up behind the warrior and breathes down the way they face
  function dragon(f, u, rough) {
    const pal = G.pal, rise = Math.min(1, u / .35), y = f.y - 14 - Math.round(Math.sin(Math.min(1, u / .7) * 3.14) * 8);
    stamp('mwdragon', f.x, y, 3, pal[2], pal[1], rise, rough);
    if (u < .45 || u > 1.35) return;
    const d = f.dir, ux = DX[d] * DSP[d], uy = DY[d] * DSP[d], reach = Math.min(1, (u - .45) / .3) * 96;
    for (let i = 0; i < 70; i++) { const t = (i * .618 + G.time * 2.2) % 1, w = (Math.sin(i * 7.3) * .5) * t * 34, r = t * reach; dot(f.x + ux * r - uy * w, f.y - 20 * (1 - t) + uy * r + ux * w, pal[t < .35 ? 2 : i % 3 ? 1 : 2], 2 + Math.round(t * 4)); }
  }
  // a ghost gun deck across the top of the blast, its three ports flashing with each volley
  function deck(f, u, rough) {
    const pal = G.pal, rise = Math.min(1, u / .25), y = f.y - 30;
    stamp('mwdeck', f.x, y, 3, pal[2], pal[1], rise, rough);
    for (const at of [.3, .75, 1.25]) { const v = u - at; if (v < 0 || v > .18) continue; for (const px of [-36, -6, 30]) { const X = f.x + px, Y = y - 12; dot(X - 5, Y - 2, pal[2], 11, 5); dot(X - 2, Y - 5, pal[2], 5, 11); for (let k = 0; k < 4; k++) dot(X + Math.cos(k * 1.57 + .8) * (8 + v * 60), Y + Math.sin(k * 1.57 + .8) * (8 + v * 60), pal[1], 4); } }
  }
  // six wings unfold, a great halo hangs overhead and pours light
  function halo(f, u, rough) {
    const pal = G.pal, rise = Math.min(1, u / .35), y = f.y - 4;
    stamp('mwwings', f.x, y, 3, pal[2], pal[1], rise, rough);
    const hy = f.y - 60 - (1 - rise) * 20, R = 14 + 20 * rise; circle(f.x, hy, R, pal[2], 36, .35); circle(f.x, hy, R - 4, pal[1], 28, .35);
    if (u > .65) for (let i = -2; i <= 2; i++) for (let k = 0; k < 8; k++) if ((k + Math.floor(G.time * 16) + i) % 3) dot(f.x + i * R * .45, hy + 6 + k * 7, pal[k % 2 ? 2 : 1], 2, 5);
  }
  // a black sun swallows the light, cracks run out of it, then the ring closes and bursts
  function eclipse(f, u) {
    const pal = G.pal, y = f.y - 34, R = Math.round(8 + 22 * Math.min(1, u / .5));
    for (let j = -R; j <= R; j += 2) { const w = Math.floor(Math.sqrt(R * R - j * j)); rectF(pal[0], Math.round(f.x - w), Math.round(y + j), w * 2, 2); }
    circle(f.x, y, R + 2, pal[1], 72); circle(f.x, y, R, pal[2], 72);
    for (let i = 0; i < 40; i++) { const q = i / 40 * 6.283 + G.time * .6, spike = 3 + ((i * 5 + Math.floor(G.time * 12)) % 7); for (let k = 0; k < spike; k += 2) dot(f.x + Math.cos(q) * (R + k), y + Math.sin(q) * (R + k), pal[k < 3 ? 2 : 1], 2); }
    if (u > .5) for (let i = 0; i < 6; i++) { let x = f.x, Y = y; for (let k = 1; k <= 7; k++) { const q = i * 1.047 + .4 + Math.sin(i * 9 + k * 3) * .5, nx = f.x + Math.cos(q) * (R + k * 9 * Math.min(1, (u - .5) / .4)), ny = y + Math.sin(q) * (R + k * 9 * Math.min(1, (u - .5) / .4)); pxLine(x, Y, nx, ny, pal[1], 2); x = nx; Y = ny; } }
    if (u > 1.15) { const v = Math.min(1, (u - 1.15) / .35); circle(f.x, f.y, 14 + v * 80, pal[2], 56, .7); circle(f.x, f.y, 8 + v * 62, pal[1], 44, .7); }
  }
  const SPECIAL = { 4: deck, 7: dragon, 14: halo, 16: eclipse };
  // over the caster: the great shape of the weapon
  function sig(f) {
    const u = f.d - f.t, rough = f.t < .3 || calm(), pal = G.pal; if (!AM.mwdragon) Object.assign(AM, BIG);
    if (SPECIAL[f.w]) return SPECIAL[f.w](f, u, rough);
    const rise = Math.min(1, u / .3), drop = Math.max(0, Math.min(1, (u - .45) / .2));
    stamp(FIGURE[f.w], f.x, f.y - 30 + drop * 30, 3, pal[2], pal[1], rise, rough);
    circle(f.x, f.y + 4, 12 + 30 * Math.min(1, u / .6), pal[1], 24, .62);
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
  return { LIVE, near, swing, held, inHand, use, init, tick, spot, place, claim, fall, chance, take, quicken, sprite, mark, ground, sig, gather, pips, EXTRA };
})();
