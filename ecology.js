'use strict';
// ===== The dungeon alive (Smart Monsters): a few species that help one another, and the odd night when something happens =====
// Only levelled monsters take part (e.lv), and a helper must have reached level 2. Nothing here touches bosses, Mystic monsters or armies.
const TEAMWORK = {
  every: .3, far: 6,
  // what may be carried off from under a wounded warrior. Never a key, a stone, a relic or a Mystic weapon
  loot: ['heart', 'arrows', 'power', 'gem', 'gold', 'boots', 'haste', 'frenzy', 'magnet', 'crystal'],
  chance: [.25, .35, .5], length: 25,   // how often a match has an event on Easy, Medium and Hard, and how long it lasts
  events: {
    blood: { name: 'BLOOD MOON', say: 'VAMPIRES AND BATS GROW BOLD', tint: '#a00018', kin: ['bat', 'vampire', 'bloodcrow', 'bloodhound'], spawn: ['bat', 'bat', 'bat'] },
    goblins: { name: 'GOBLIN UPRISING', say: 'THEY POUR FROM HIDING', tint: '#2a6a10', kin: ['goblin', 'gremlin', 'goblinsapper'], spawn: ['goblin', 'goblin', 'goblin', 'goblin'] },
    ancient: { name: 'ANCIENT AWAKENING', say: 'THE STATUES ARE MOVING', tint: '#8a6a20', kin: ['gargoyle', 'golem', 'mummy', 'clockwork'], spawn: ['gargoyle', 'golem'], level: 3 },
    pack: { name: 'PACK HUNT', say: 'WOLVES HAVE FOUND THE SCENT', tint: '#203060', kin: ['wolf', 'bonehound', 'hellhound', 'ironhound'], spawn: ['wolf', 'wolf', 'wolf'], level: 2, together: true },
    necro: { name: 'NECROTIC RISING', say: 'THE DEAD WILL NOT LIE STILL', tint: '#206040', kin: ['skeleton', 'zombie', 'mummy', 'ghost'], spawn: ['skeleton', 'zombie', 'skeleton', 'zombie'] },
    webs: { name: 'INFESTATION', say: 'WEBS ARE SPREADING', tint: '#606060', kin: ['spider', 'centipede', 'broodweaver'], spawn: ['spider', 'spider'], webs: 14 },
    apex: { name: 'APEX INTRUDER', say: 'SOMETHING GREAT HAS ENTERED THE MAZE', tint: '#701060', apex: true },
    arcane: { name: 'ARCANE DISTURBANCE', say: 'THE CASTERS ARE RESTLESS', tint: '#3020a0', kin: ['warlock', 'imp', 'spellbook', 'familiar'], spawn: ['warlock', 'imp'] }
  }
};
const Ecology = {
  // the night is drawn once, as the match opens
  state() {
    if (G.eco) return G.eco;
    const d = Smart.dial().d, E = G.eco = { t: 0, id: null, at: null, left: 0, done: false };
    if (!G.siege && !(G.lms && G.lms.toc) && !G.lab && !G.adv && !G.bossFight && Math.random() < TEAMWORK.chance[d]) { E.id = Ecology.pick(); E.at = Math.min(G.dur * .6, 40 + Math.random() * 60); }
    return E;
  },
  // what suits this world comes up more often than what does not
  pick() {
    const wp = worldPop(), here = new Set(wp.p.concat(wp.e)), L = [];
    for (const [id, v] of Object.entries(TEAMWORK.events)) { const n = v.apex || v.kin.some(k => here.has(k)) ? 4 : 1; for (let i = 0; i < n; i++) L.push(id); }
    return L[Math.floor(Math.random() * L.length)];
  },
  // floor far enough from every warrior to arrive on
  spots(n, together) {
    const pool = dropPool(false).filter(([x, y]) => G.players.every(p => !p.alive || Math.abs(tx(p) - x) + Math.abs(ty(p) - y) >= 7)), out = [];
    if (!pool.length) return out;
    const first = pool[Math.floor(Math.random() * pool.length)];
    for (let i = 0; i < n; i++) { const near = together ? pool.filter(([x, y]) => Math.abs(x - first[0]) + Math.abs(y - first[1]) <= 3) : pool; out.push((near.length ? near : pool)[Math.floor(Math.random() * (near.length || pool.length))]); }
    return out;
  },
  summon(id, at, level) {
    if (!at || G.enemies.length >= 34) return null;
    const e = spawnEnemy(id, at[0], at[1], false); if (!e) return null;
    if (e.lv && level > e.lv) Smart.set(e, level);
    e.summoned = true; e.aware = true; e.st = 'move'; G.fx.push({ k: 'ring', x: e.x, y: e.y, t: .5 }); return e;
  },
  begin(id) {
    const E = Ecology.state(), v = TEAMWORK.events[id]; E.id = id; E.at = null; E.left = TEAMWORK.length; E.done = true;
    if (v.apex) {
      const wp = worldPop(), who = wp.e.filter(k => SMART.who[k]), at = Ecology.spots(1)[0], e = who.length && at && Ecology.summon(who[Math.floor(Math.random() * who.length)], at, 1);
      if (e) { Smart.set(e, Math.min(5, Smart.dial().d ? 5 : 4)); e.elite = true; e.pts *= 3; e.hp = e.maxhp = e.maxhp * 2; E.apex = e; }
    } else {
      const at = Ecology.spots(v.spawn.length, v.together); v.spawn.forEach((k, i) => Ecology.summon(k, at[i], v.level || 1));
      if (id === 'ancient') for (const e of G.enemies) if (e.st === 'dormant') { e.st = 'move'; e.aware = true; G.fx.push({ k: 'spark', x: e.x, y: e.y, t: .3 }); }
      if (v.webs) for (const [x, y] of Ecology.spots(v.webs)) Smart.patch('web', x, y, TEAMWORK.length, 1.2);
    }
    announce(v.name + ': ' + v.say, 3.5); sfx('warn'); G.shake = Math.max(G.shake, .5);
  },
  // once said, a friendship is not said again for the same monster
  mark(e, word) { if (e.said) return; e.said = 1; floatText(e.x, e.y - 18, word, 2); },
  near(a, b, r) { return Math.abs(a.ttx - b.ttx) + Math.abs(a.tty - b.tty) <= r; },

  // ---------- every step (game.js) ----------
  // each mode asks its own thing of them, settled once as each one arrives (the design's section 13)
  rank(e) {
    e.ranked = 1; if (e.boss || e.summoned && !G.siege) return;
    const d = Smart.dial().d, top = d ? 5 : 4;
    if (G.mode === 'survival') { const w = Math.max(1, G.wave || 1), lv = Math.max(Math.min(e.lv, w), w - 2); if (lv !== e.lv) Smart.set(e, Math.min(lv, top)); return; }   // gentle at first, hunters later
    let f = 0;
    if (G.hunt) f = e.lv + 1;                                                                    // Monster Hunter: tougher obstacles (the Mystic creatures are not levelled at all)
    else if (e.sg) f = d ? 3 : 2;                                                                // Mystic Key: what watches the seals
    else if (G.rush && e.vg !== undefined) f = 2 + Math.max(0, (G.rush.vaults[e.vg] || {}).tier || 0);   // Treasure Rush: the richer the vault, the better the guard
    else if ((G.jail || G.brk) && (e.vg !== undefined || e.warden)) f = e.warden ? 4 : 3;        // Prison Break
    else if (G.siege && (e.brood !== undefined || e.guardian)) f = G.siege.act + (e.guardian ? 1 : 0);   // Dungeon Siege: higher each act
    else if (G.mode === 'last' || G.lms) f = 1 + Math.floor(G.players.filter(p => p.out).length * 4 / G.players.length);   // the fewer left, the worse it gets
    f = Math.min(f, top); if (f > e.lv) Smart.set(e, f);
  },
  tick(dt) {
    const E = Ecology.state();
    if (E.at !== null && G.time >= E.at) Ecology.begin(E.id);
    if (E.left > 0) {
      E.left -= dt; const v = TEAMWORK.events[E.id];
      if (v.kin) for (const e of G.enemies) if (e.lv && v.kin.includes(e.id)) e.emb = Math.max(e.emb || 0, .5);
      if (E.left <= 0) announce('THE ' + v.name + ' IS OVER', 2);
    }
    if ((E.t -= dt) > 0) return; E.t = TEAMWORK.every;
    for (const e of G.enemies) if (e.lv && !e.ranked) Ecology.rank(e);
    const L = G.enemies.filter(e => e.lv && e.st !== 'dormant'), of = id => L.filter(e => e.id === id), helpers = id => of(id).filter(e => e.lv >= 2);
    for (const e of L) e.tie = e.behind = null;
    // a warlock throws a shield over a skeleton
    for (const w of helpers('warlock')) if (!(w.cdT > G.time)) { const s = of('skeleton').find(s => !(s.aegisT > 0) && Ecology.near(w, s, 5) && lineClear(w.ttx, w.tty, s.ttx, s.tty)); if (s) { w.cdT = G.time + 8; s.aegisT = 3; s.tie = w; Ecology.mark(s, 'SHIELDED'); G.fx.push({ k: 'ring', x: s.x, y: s.y, t: .35 }); } }
    // wolves call one another in
    for (const a of helpers('wolf')) if (a.aware) for (const b of of('wolf')) if (b !== a && Ecology.near(a, b, TEAMWORK.far)) { b.aware = true; a.emb = b.emb = .5; Ecology.mark(b, 'THE PACK'); }
    // a vampire emboldens the bats about it, a dragon its imps
    for (const [lord, small, word] of [['vampire', 'bat', 'EMBOLDENED'], ['dragon', 'imp', 'STIRRED UP']]) for (const v of helpers(lord)) for (const b of of(small)) if (Ecology.near(v, b, 5)) { b.emb = .5; Ecology.mark(b, word); }
    // scarabs rise to defend a mummy that is being hurt
    for (const m of helpers('mummy')) if (m.hp < m.maxhp) for (const s of of('giantscarab')) if (Ecology.near(m, s, 8)) { s.aware = true; s.emb = .5; Ecology.mark(s, 'DEFENDS'); }
    // a goblin gets behind a troll, a golem stands in front of its warlock
    for (const g of of('goblin')) { const t = helpers('troll').find(t => Ecology.near(g, t, TEAMWORK.far)); if (t) g.behind = t; }
    for (const g of helpers('golem')) { const w = of('warlock').find(w => Ecology.near(g, w, TEAMWORK.far)); if (w) g.behind = w; }
    // a gremlin dares to take what lies beside a wounded warrior
    for (const g of helpers('gremlin')) {
      if (g.holds_) continue; const p = G.players.find(p => p.alive && !p.escaped && !p.aw && p.hp < p.maxhp * .4 && Math.abs(tx(p) - g.ttx) + Math.abs(ty(p) - g.tty) <= 9); g.want = null; if (!p) continue;
      const it = G.items.find(i => TEAMWORK.loot.includes(i.type) && Math.abs(Math.floor(i.x / TS) - tx(p)) + Math.abs(Math.floor(i.y / TS) - ty(p)) <= 5); if (!it) continue;
      if (Math.floor(it.x / TS) === g.ttx && Math.floor(it.y / TS) === g.tty) { G.items.splice(G.items.indexOf(it), 1); g.holds_ = it; g.fleeT = 4; floatText(g.x, g.y - 18, 'STOLEN!', 2); sfx('hurt'); } else g.want = it;
    }
  },
  // where a monster with somebody to help would rather walk (-1: its own way)
  seek(e, tg) {
    let goal = null;
    if (e.want) goal = [Math.floor(e.want.x / TS), Math.floor(e.want.y / TS)];
    else if (e.behind && tg && tg.man <= 8 && G.enemies.includes(e.behind)) {
      const h = e.behind, p = tg.p, away = e.id === 'goblin' ? 1 : -1, sx = Math.sign(h.ttx - tx(p)) * away, sy = sx && away > 0 ? 0 : Math.sign(h.tty - ty(p)) * away;   // the goblin on the far side of its troll, the golem on the near side of its warlock
      goal = [h.ttx + sx, h.tty + sy];
    }
    if (!goal || goal[0] < 1 || goal[1] < 1 || goal[0] >= MW - 1 || goal[1] >= MH - 1 || goal[0] === e.ttx && goal[1] === e.tty || !monsterCanEnter(e, goal[0], goal[1])) return -1;
    const x = e.ttx, y = e.tty, R = bfs(x, y, (a, b) => monsterCanEnter(e, a, b), 14); let c = idx(goal[0], goal[1]); if (R.dist[c] < 0) return -1;
    while (R.par[c] >= 0 && R.par[c] !== idx(x, y)) c = R.par[c];
    return dirOf(c % MW - x, ((c / MW) | 0) - y);
  },
  // venom goes deeper into a warrior a spider's web or bite has slowed
  bit(e, p) { if (e.id === 'snake' && p.slow > 0 && G.enemies.some(o => o.id === 'spider' && o.lv >= 2 && Ecology.near(o, e, 8))) { p.poison = Math.max(p.poison, 6 * (1 - (p.res || 0))); floatText(p.x, p.y - 22, 'DEEP VENOM', 2); } },
  // said once by the banner, then kept in the corner for as long as it lasts
  hud(x, y) {
    const E = G.smart && G.eco; if (!E || !(E.left > 0) || G.over) return; const v = TEAMWORK.events[E.id], s = v.name + ' ' + Math.ceil(E.left), w = textW(s, 2) + 16;
    rectF('#000', x - w, y, w, 22); rectF(v.tint, x - w, y + 19, w, 3); rectF(G.pal[2], x - w, y, 3, 19); T2(s, x - 8, y + 4, 2, 2, G.pal, 'r');
  },
  // what was carried off comes back
  dying(e) { if (e.holds_) { const it = e.holds_; e.holds_ = null; spawnItem(it.type, e.x, e.y); floatText(e.x, e.y - 18, 'TAKEN BACK', 2); } },
  // on the floor of the maze: the night's colour, and the threads between those helping one another
  world() {
    if (!G.smart || !G.eco) return; const E = G.eco;
    if (E.left > 0) { const v = TEAMWORK.events[E.id]; ctx.globalAlpha = (DISP.flash ? .1 : .13 + .05 * Math.sin(G.time * 4)) * Math.min(1, E.left / 2); rectF(v.tint, 0, 0, MW * TS, MH * TS); ctx.globalAlpha = 1; }
    for (const e of G.enemies) {
      if (e.tie && e.aegisT > 0) for (let i = 1; i < 8; i++) if ((i + Math.floor(G.time * 12)) % 3) rectF(G.pal[2], Math.round(e.x + (e.tie.x - e.x) * i / 8), Math.round(e.y + (e.tie.y - e.y) * i / 8), 2, 2);
      if (e.holds_) { rectF('#000', Math.round(e.x) - 3, Math.round(e.y) - 14, 7, 7); rectF('#F2C53D', Math.round(e.x) - 2, Math.round(e.y) - 13, 5, 5); }
    }
    if (E.apex && E.left > 0 && G.enemies.includes(E.apex)) { const e = E.apex, r = 15 + Math.floor(G.time * 6) % 3 * 2, X = Math.round(e.x), Y = Math.round(e.y); for (let i = 0; i < 18; i++) rectF('#ff40c0', Math.round(X + Math.cos(i * .349 + G.time) * r) - 1, Math.round(Y + Math.sin(i * .349 + G.time) * r * .75) - 1, 3, 3); rectF('#000', X - 17, Y - r - 11, 34, 10); T2('APEX', X, Y - r - 9, '#ff80d8', 1, G.pal, 'c'); }
  }
};
