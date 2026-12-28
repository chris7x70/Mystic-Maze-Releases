'use strict';
// ===== Echoes of the Ancients: seventeen artifacts behind short optional trials, sixteen masteries, and the page that shows them =====
// Quest only, offline. A trial is never an objective: it can be walked past, and failing it costs nothing but the chance.
// Artifact: [name, slot, what it does, trial name, steps]. Steps: s n = seals in order (USE), h n = strike n marks, c n = charged strikes, d n = dodge n floor warnings, b n = break n stones
const ANCIENT_ARTS = [
  ['ember', 'HEART OF THE FURNACE', 'relic', 'EVERY 3RD CHARGED HIT BURSTS INTO FIRE', 'THE LIVING FURNACE', 'd2 c1'],
  ['winter', 'THE FROZEN SECOND', 'amulet', 'AFTER A CLEAN DEFENSE, A HIT CHILLS', 'CLOCK IN ICE', 's2 h2!'],
  ['root', 'THE FIRST SEED', 'relic', 'OPENING A CHEST ROOTS MONSTERS BESIDE IT', 'THE ROOT CIRCLE', 's3 c1'],
  ['bell', 'THE SILENT BELL', 'helmet', 'A GUARDED BLOW WARDS OFF THE NEXT SLOW', 'THE UNHEARD TOLL', 'd3'],
  ['tide', 'THE BLACK COMPASS', 'ring', 'SECOND WEAPON, THEN MAIN: 3 MANA', 'THE LOST BEARING', 's3'],
  ['scarab', 'THE GOLDEN EYE', 'helmet', 'THE FIRST CHEST SHOWS THE NEXT', 'THE SCARAB CIPHER', 's3 h1'],
  ['ore', 'THE UNBREAKABLE INGOT', 'gloves', 'A BROKEN CRATE: 5 GUARD', 'THE ORE TEST', 'b3'],
  ['scale', 'THE DRAGONS LAST SCALE', 'armor', 'A CHARGED HIT: NEXT FIRE 30% LESS', 'THE DRAGONS BREATH', 'd2 h2!'],
  ['mire', 'THE STILLWATER PEARL', 'ring', 'UNHURT 6 SECONDS: POISON 25% SHORTER', 'THE STILLWATER STEPS', 's2 d2'],
  ['mirror', 'MIRROR WITHOUT A FACE', 'relic', 'A GUARDED OR TURNED BLOW: 6% FASTER', 'THE TWO REFLECTIONS', 'h2 s2'],
  ['pearl', 'CROWN BENEATH THE SEA', 'helmet', 'YOUR HEARTS HEAL A HURT FRIEND TOO', 'THE PEARLS PASSAGE', 's3 c1'],
  ['archive', 'THE FINAL PAGE', 'gloves', 'EVERY 3RD MAGIC HIT: 5 MANA', 'THE FORBIDDEN INDEX', 'h3 s1'],
  ['iron', 'THE KEY OF IRON', 'amulet', 'CHARGED HIT ON ARMOR: 5 GUARD', 'THE IRON VERDICT', 'd2 c2!'],
  ['silk', 'THE THREAD OF FATE', 'boots', 'WHEN A ROOT ENDS: 8% FASTER', 'THE THREAD MAZE', 's3 d1'],
  ['star', 'THE SHARD OF HEAVEN', 'relic', 'EVERY 5TH MAGIC HIT CALLS A STAR', 'THE FIVE POINTS', 's4 c1'],
  ['coin', 'THE COIN WITH NO SIDES', 'ring', 'ONE CHEST A STAGE HOLDS 8 KEEP GOLD', 'THE HONEST TRICK', 'h2 s2'],
  ['void', 'THE WEIGHT OF NOTHING', 'armor', 'AFTER A GUARDED BLOW YOU STAND FIRM', 'THE NULL GATE', 'd3 c1']
].map(([k, n, slot, does, trial, steps], world) => ({ world, id: 'anc_' + k, k, n, slot, does, trial, steps: steps.split(' ').map(s => ({ t: s[0], n: +s[1], one: s[2] === '!' })) }));
const STEPNAME = { s: n => 'WAKE ' + n + ' SEAL' + (n > 1 ? 'S IN ORDER' : ''), h: n => 'STRIKE THE MARK' + (n > 1 ? 'S, ' + n + ' HITS' : ''), c: n => 'CHARGED STRIKE' + (n > 1 ? 'S: ' + n : ''), d: n => 'STAND, THEN DODGE ' + n + ' TIMES', b: n => 'BREAK ' + n + ' STONES' };
// mastery: [what is counted, how many, the line]
const MASTERIES = [
  ['timed', 20, '20 TIMED GUARDS'], ['far', 30, '30 HITS FROM 6 TILES AWAY'], ['magic', 30, '30 MAGIC HITS'], ['chest', 20, '20 CHESTS OPENED'], ['charged', 25, '25 CHARGED HITS'], ['cover', 15, '15 BLOWS TAKEN FOR A FRIEND'],
  ['magic', 30, '30 SUMMONING HITS'], ['charged', 25, '25 CHARGED FLASK HITS'], ['root', 20, '20 ROOTING HITS'], ['magic', 25, '25 CANNON HITS'], ['chill', 25, '25 CHILLING HITS'], ['burn', 25, '25 BURNING HITS'],
  ['smoke', 20, '20 HITS OUT OF SMOKE'], ['crate', 25, '25 CRATES BROKEN'], ['reflect', 20, '20 SHOTS TURNED BACK'], ['held', 20, '20 BLOWS ON SOUL GUARD']
].map(([ev, n, line], cls) => ({ cls, ev, n, line }));
const MASTERY_WINS = 3;
const ECHO = { wins: 3, chance: .06, dry: 10, hold: .7, time: 35, warn: 1.25, hurt: 12 };

const Echoes = (() => {
  const flag = () => (typeof location !== 'undefined' && /[?&]trial=([a-z]+)/.exec(location.search) || [])[1];
  const online = () => G.online || typeof LAN !== 'undefined' && (LAN.G === G || LAN.quest);
  const book = F => F.echo || (F.echo = { got: {}, dry: 0, mast: {}, done: {} });
  const TYPES = ['treasure', 'key', 'escape', 'relic'];

  function setup(stage) {
    G.echo = null; const forced = Echoes.force || flag();
    if (!Expedition.hero || !stage || !TYPES.includes(stage.type) || G.lms || online() || forced === 'off') return;
    const F = Expedition.hero.fw, R = F.run, D = ANCIENT_ARTS[G.worldIdx], B = F && book(F); if (!R || !D || B.got[D.id]) return;
    if (!forced && (F.total.done < ECHO.wins || R.trial || G.rare && G.rare.id || G.surprise || G.secret)) return;
    const r = new RNG((G.seed ^ 0xa9c1e7) >>> 0); if (!forced && B.dry < ECHO.dry && r.next() >= ECHO.chance) return;
    G.echo = { D, r, state: 'wait', step: 0, got: 0, t: 0, marks: [], opener: null, beat: 0, warn: null };
  }

  const open = (x, y) => !solidT(x, y) && tileAt(x, y) !== T.PIT;
  const free = (x, y) => x > 1 && y > 1 && x < MW - 2 && y < MH - 2 && tileAt(x, y) === T.FLOOR && !STARTS.some(s => Math.abs(x - s.x) + Math.abs(y - s.y) < 4) && !G.W.chests.some(c => Math.abs(x - c.x) + Math.abs(y - c.y) < 2) && !G.W.traps.some(t => Math.abs(x - t.x) + Math.abs(y - t.y) < 2);
  const humans = () => G.players.filter(p => !p.ai && p.team === 0 && p.alive && !p.escaped);
  function spots(S, n, cx, cy, near) {
    const D = bfs(cx, cy, (x, y) => open(x, y), near).dist, good = [], out = [];
    for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) { const d = D[idx(x, y)]; if (d >= 2 && d <= near && free(x, y)) good.push([x, y]); }
    while (out.length < n && good.length) { const [x, y] = good.splice(S.r.int(0, good.length - 1), 1)[0]; if (out.every(([a, b]) => Math.abs(a - x) + Math.abs(b - y) >= 2)) out.push([x, y]); }
    return out.length === n ? out : null;
  }
  const at = (x, y) => ({ x: x * TS + 8, y: y * TS + 8, tx: x, ty: y, on: false });

  // a mark that is struck: it takes blows like a foe, never dies of them and never moves
  function prop(S, m, kind, need) {
    const e = { id: 'rare', rare: 'trial', b: { name: S.D.trial }, x: m.x, y: m.y, hp: 1e6, maxhp: 1e6, dmg: 0, pts: 0, hw: 7, flash: 0, dir: 2, f: 0, ft: 0, freeze: 0, chill: 0, poison: 0, burn: 0, stun: 0, root: 0, frozen: 0, hc: {}, loot: [], kind, need, hits: 0, mark: m };
    G.enemies.push(e); m.foe = e; return e;
  }
  const clearMarks = S => { for (const m of S.marks) { const i = m.foe ? G.enemies.indexOf(m.foe) : -1; if (i >= 0) G.enemies.splice(i, 1); } S.marks = []; S.warn = null; };
  function stepUp(S) {
    clearMarks(S); const s = S.D.steps[S.step]; S.got = 0; S.beat = 1;
    if (s.t !== 'd') {
      const n = s.t === 's' || s.t === 'b' ? s.n : s.one ? 1 : s.n, L = spots(S, n, S.tx, S.ty, 9); if (!L) return fail(S, 'THE GLYPH FADES');
      S.marks = L.map(([x, y], i) => Object.assign(at(x, y), { n: i + 1 }));
      if (s.t !== 's') for (const m of S.marks) prop(S, m, s.t, s.one ? s.n : 1);
    }
    announce(S.D.trial + ': ' + STEPNAME[s.t](s.n), 3);
  }
  function advance(S) { if (++S.step >= S.D.steps.length) return win(S); sfx('rune2'); stepUp(S); }
  function fail(S, why) { clearMarks(S); S.state = 'done'; floatText(S.x, S.y - 18, why, 2); }
  function win(S) {
    clearMarks(S); S.state = 'done'; const hero = Expedition.hero, F = hero.fw, B = book(F); if (B.got[S.D.id]) return;
    B.got[S.D.id] = F.exp; F.inv.push(['u', S.D.id, Equip.level(hero), (1 + Math.floor(Math.random() * 2e9)).toString(36)].join('.')); F.total.legend++; SaveManager.save();
    announce('ANCIENT: ' + S.D.n, 4); sfx('win'); G.fx.push({ k: 'ring', x: S.x, y: S.y, t: .8 });
  }

  function use(p) {
    const S = G.echo; if (!S || p.ai || p.team !== 0) return false;
    const s = S.state === 'on' && S.D.steps[S.step], L = S.state === 'glyph' ? [S] : s && s.t === 's' ? S.marks.filter(m => !m.on) : [];
    const m = L.find(q => Math.hypot(p.x - q.x, p.y - q.y) <= TS * 1.3); if (!m) return false;
    if (!S.opener) { S.opener = p; S.at = m; S.need = S.hold = S.state === 'glyph' ? ECHO.hold : .35; sfx('pick'); }
    return true;
  }
  function work(S, m) {
    if (S.state === 'glyph') { S.state = 'on'; S.t = ECHO.time; S.step = 0; return stepUp(S); }
    if (m.n !== S.got + 1) { for (const q of S.marks) q.on = false; S.got = 0; floatText(m.x, m.y - 14, 'WRONG ORDER', 2); sfx('denied'); return; }
    m.on = true; S.got++; G.fx.push({ k: 'spark', x: m.x, y: m.y, t: .3 }); sfx('rune2'); if (S.got >= S.D.steps[S.step].n) advance(S);
  }

  // a blow on a mark: only a warrior's own main or charged attack, and only a person's
  function struck(e, atk, p) {
    const S = G.echo; if (!S || S.state !== 'on' || p.ai || p.team !== 0 || e.done) return;
    const c = atk.ab.cat, mine = atk.ab.slot !== 'equip' && (c === 'normal' || c === 'charged'); if (!mine || e.kind === 'c' && c !== 'charged' || e.seen === atk.hit) return; e.seen = atk.hit;
    e.hits++; S.got++; e.flash = .15; G.fx.push({ k: 'spark', x: e.x, y: e.y, t: .25 }); sfx('hammer');
    if (e.hits >= e.need) { e.done = true; e.mark.on = true; const i = G.enemies.indexOf(e); if (i >= 0) G.enemies.splice(i, 1); }
    if (S.marks.every(m => m.on)) advance(S);
  }

  // floor warnings laid under a warrior: it counts only if you were on it and have left before it strikes
  function hazard(S, dt) {
    const p = humans()[0]; if (!p) return;
    if (!S.warn) { if ((S.beat -= dt) > 0) return; const x = tx(p), y = ty(p), L = [[x, y]]; for (let d = 0; d < 4; d++) if (open(x + DX[d], y + DY[d])) L.push([x + DX[d], y + DY[d]]);
      S.warn = { tiles: S.step % 2 ? L : L.slice(0, 3), t: ECHO.warn, p }; G.warns.push({ tiles: S.warn.tiles, t: ECHO.warn, u: 1 }); sfx('warn'); return; }
    if ((S.warn.t -= dt) > 0) return;
    const W = S.warn; S.warn = null; S.beat = .8; sfx('boom'); G.shake = Math.max(G.shake, .08);
    if (W.tiles.some(([a, b]) => tx(W.p) === a && ty(W.p) === b)) { hurt(W.p, ECHO.hurt, W.p.x, W.p.y, null, 'melee', 0, { hp: true }); floatText(W.p.x, W.p.y - 16, 'CAUGHT', 2); return; }
    S.got++; floatText(W.p.x, W.p.y - 16, 'DODGED ' + S.got, 2); if (S.got >= S.D.steps[S.step].n) advance(S);
  }

  function tick(dt) {
    const S = G.echo; if (!S || S.state === 'done' || G.over) return;
    if (S.state === 'wait') {
      if (G.time < 10) return; const who = humans()[0], L = who && spots(S, 1, tx(who), ty(who), 9);
      if (!L) { if (G.time > 60) S.state = 'done'; return; }
      Object.assign(S, at(L[0][0], L[0][1])); S.state = 'glyph'; sfx('secret'); floatText(S.x, S.y - 30, 'AN ANCIENT GLYPH', 2); announce('AN ANCIENT TRIAL WAITS', 3);
      const R = Expedition.hero.fw.run; if (!Echoes.force) R.trial = true; book(Expedition.hero.fw).dry = 0; return;
    }
    if (S.opener) { const p = S.opener, m = S.at; if (!p.alive || Math.hypot(p.x - m.x, p.y - m.y) > TS * 1.4) S.opener = null; else if ((S.hold -= dt) <= 0) { S.opener = null; work(S, m); } }
    if (S.state !== 'on') return;
    if ((S.t -= dt) <= 0) return fail(S, 'THE TRIAL ENDS');
    if (S.D.steps[S.step].t === 'd') hazard(S, dt);
  }

  // ---------- pictures ----------
  function glyph(X, Y, lit, seal) {
    const P = G.pal, R = (c, a, b, w, h) => rectF(P[c], X + a, Y + b, w, h);
    R(0, -7, -7, 14, 14); R(lit ? 2 : 1, -2, -9, 4, 18); R(lit ? 2 : 1, -9, -2, 18, 4); R(0, -4, -4, 8, 8); R(lit ? 1 : 2, -2, -2, 4, 4); if (seal) { R(1, -7, -7, 3, 3); R(1, 4, 4, 3, 3); }
  }
  const drawProp = e => { const X = Math.round(e.x), Y = Math.round(e.y), P = G.pal; if (e.flash > 0) return; if (Math.floor(G.time * 4) % 2) { rectF(P[2], X - 8, Y - 11, 16, 1); rectF(P[2], X - 8, Y + 9, 16, 1); rectF(P[2], X - 8, Y - 11, 1, 21); rectF(P[2], X + 7, Y - 11, 1, 21); } rectF(P[0], X - 6, Y - 9, 12, 17); rectF(P[1], X - 5, Y - 8, 10, 15); rectF(P[2], X - 2, Y - 5, 4, e.kind === 'c' ? 9 : 4); if (e.kind === 'b') rectF(P[0], X - 5, Y - 1, 10, 2); for (let i = e.hits; i < e.need; i++) rectF(P[2], X - 6 + i * 5, Y - 13, 3, 3); };
  function draw() {
    const S = G.echo; if (!S || S.state === 'done' || S.state === 'wait') return; const P = G.pal, beat = Math.floor(G.time * 3) % 2;
    if (S.state === 'glyph') glyph(Math.round(S.x), Math.round(S.y), beat, false);
    else for (const m of S.marks) if (!m.foe) { const X = Math.round(m.x), Y = Math.round(m.y); glyph(X, Y, m.on, true); ctx.drawImage(textCanvas(String(m.n), P[m.on ? 1 : 2], 1), X - 2, Y + 10); }
    if (S.state === 'on') { const t = 'TRIAL ' + Math.ceil(S.t), w = textW(t, 1), X = Math.round(S.x), Y = Math.round(S.y); rectF(P[0], X - w / 2 - 1, Y - 5, w + 2, 9); ctx.drawImage(textCanvas(t, P[2], 1), Math.round(X - w / 2), Y - 4); }
    if (S.opener) { const X = Math.round(S.at.x), Y = Math.round(S.at.y); rectF(P[0], X - 8, Y - 18, 16, 4); rectF(P[2], X - 7, Y - 17, Math.round(14 * (1 - S.hold / S.need)), 2); }
    else if (S.state === 'glyph' && humans().some(p => Math.hypot(p.x - S.x, p.y - S.y) < TS * 2)) { const w = textW('USE', 1), X = Math.round(S.x), Y = Math.round(S.y); rectF(P[0], X - w / 2 - 1, Y - 21, w + 2, 9); ctx.drawImage(textCanvas('USE', P[2], 1), Math.round(X - w / 2), Y - 20); }
  }

  // ---------- what the artifacts do, and what counts toward a mastery. p.rg is what the warrior wears, p.rc its stage memory ----------
  const has = (p, k) => p.rg && p.rg.has('anc_' + k);
  const ready = (p, what, rest) => { if (p.rc[what] > G.time) return false; p.rc[what] = G.time + rest; return true; };
  const guard = (p, n) => { if (!(p.shieldBreak > 0)) p.shieldE = Math.min(p.shieldMax, p.shieldE + n); };
  const mana = (p, n) => { p.mana = Math.min(100, p.mana + n); };
  const tally = (p, ev) => { const M = MASTERIES[p.cls]; if (p.rc && M.ev === ev && !p.ai) p.rc.mast = (p.rc.mast || 0) + 1; };
  const plain = e => e && !e.isPlayer && !e.minion && !e.boss && !e.rare && !e.summoned;
  const monster = by => !by || !by.isPlayer && !by.minion;

  function main(p, atk, e) {
    if (e.rare === 'trial') return struck(e, atk, p);
    const c = atk.ab.cat, C = p.rc, first = atk.hit !== C.last; if (!C || e.isPlayer || e.minion || atk.ab.guard_) return; if (first) C.last = atk.hit;
    const own = atk.ab.slot !== 'equip' && (c === 'normal' || c === 'charged');
    if (first) {
      if (Math.hypot(e.x - p.x, e.y - p.y) >= 6 * TS) tally(p, 'far');
      if (c === 'magic') tally(p, 'magic'); if (c === 'charged') tally(p, 'charged'); if (C.smoke !== undefined && !(p.gd && p.gd.k === 'smoke') && G.time - C.smoke < 3) tally(p, 'smoke');
      const st = atk.ab.st || {}; if (st.root) tally(p, 'root'); if (st.chill || st.freeze) tally(p, 'chill'); if (atk.ab.fire || st.burn) tally(p, 'burn');
    }
    if (atk.U || atk.ab.skill || !first) return;
    if (atk.ab.slot === 'equip') C.alt = G.time + 3; else if (has(p, 'tide') && own && C.alt > G.time && ready(p, 'tideA', 10)) { C.alt = 0; mana(p, 3); }
    if (c === 'charged' && own) {
      if (has(p, 'ember') && plain(e)) { C.emb = (C.emb || 0) + 1; if (C.emb % 3 === 0 && ready(p, 'emberA', 8)) { const a = guardBlow(p, Math.max(4, Math.round((atk.dm || atk.d || 20) * .25)), { fire: 1 }); hitArea(a, areaTiles(tx(e), ty(e), 1), e.x, e.y, true); G.fx.push({ k: 'boom', x: e.x, y: e.y, t: .3 }); } }
      if (has(p, 'scale') && !(C.scaleA > G.time)) C.scale = G.time + 4;
      if (has(p, 'iron') && e.b && e.b.armor && ready(p, 'ironA', 8)) guard(p, 5);
    }
    if (has(p, 'winter') && own && plain(e) && C.clean > G.time && ready(p, 'winterA', 18)) { C.clean = 0; applyStatus(e, { chill: .8 }); }
    if (c === 'magic' && plain(e)) {
      if (has(p, 'archive')) { C.pages = C.pages || new Set(); C.pages.add(e); if (C.pages.size >= 3 && ready(p, 'archiveA', 9)) { C.pages.clear(); mana(p, 5); } }
      if (has(p, 'star')) { C.stars = (C.stars || 0) + 1; if (C.stars % 5 === 0 && ready(p, 'starA', 10)) { const o = G.enemies.find(q => plain(q) && q !== e && q.hp > 0 && sightClear(tx(p), ty(p), tx(q), ty(q)) && Math.hypot(q.x - p.x, q.y - p.y) < 6 * TS) || e; const a = guardBlow(p, Math.max(5, Math.round((atk.dm || atk.d || 25) * .2))); hitArea(a, [[tx(o), ty(o)]], p.x, p.y, true); G.fx.push({ k: 'ring', x: o.x, y: o.y, t: .4 }); } }
    }
  }
  // a defense that really worked
  function did(p, how, by) {
    if (!p.rg || !p.rc || !monster(by)) return;
    tally(p, how);
    if (how === 'evade' || how === 'held') p.rc.clean = G.time + 3;
    if (how === 'held') { if (has(p, 'bell') && ready(p, 'bellA', 15)) p.rc.bell = G.time + 3; if (has(p, 'void') && ready(p, 'voidA', 12)) p.rc.firm = G.time + 3; }
    if ((how === 'held' || how === 'reflect') && has(p, 'mirror') && ready(p, 'mirrorA', 12)) p.rc.swift = G.time + 2;
  }
  function chest(p) {
    if (!p.rc) return; tally(p, 'chest');
    if (has(p, 'root') && ready(p, 'rootA', 12)) for (const e of G.enemies) if (plain(e) && Math.abs(tx(e) - tx(p)) <= 1 && Math.abs(ty(e) - ty(p)) <= 1) applyStatus(e, { root: .5 });
    if (has(p, 'scarab') && !p.rc.eye) { p.rc.eye = true; const c = G.W.chests.filter(q => !q.open && !q.opened && !q.done).sort((a, b) => Math.hypot(a.x - tx(p), a.y - ty(p)) - Math.hypot(b.x - tx(p), b.y - ty(p)))[0]; if (c) G.fx.push({ k: 'ring', x: c.x * TS + 8, y: c.y * TS + 8, t: 4 }); }
    const hero = Expedition.hero; if (has(p, 'coin') && !p.rc.coin && hero) { p.rc.coin = true; hero.fw.bank += 8; hero.gold = hero.fw.bank; floatText(p.x, p.y - 22, '+8 GOLD', 2); }
  }
  function crate(p) { if (!p.rc) return; tally(p, 'crate'); if (has(p, 'ore') && ready(p, 'oreA', 10)) guard(p, 5); }
  function heart(p) {
    if (!has(p, 'pearl')) return; const f = G.players.filter(q => q !== p && q.alive && !q.escaped && allied(p, q) && q.hp < q.maxhp && Math.hypot(q.x - p.x, q.y - p.y) <= 2 * TS && sightClear(tx(p), ty(p), tx(q), ty(q))).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp)[0];
    if (f && ready(p, 'pearlA', 12)) { f.hp = Math.min(f.maxhp, f.hp + 3); floatText(f.x, f.y - 12, 'SHARED', 2); }
  }
  function taken(p, d, env, owner, kind) {
    if (!env && monster(owner)) p.rc.hurtAt = G.time;
    if (kind === 'fire' && has(p, 'scale') && p.rc.scale > G.time) { p.rc.scale = 0; p.rc.scaleA = G.time + 15; return Math.round(d * .7); }
    return d;
  }
  // every tick: what has just been laid on a warrior, and what has just lifted
  function watch(p) {
    const C = p.rc; if (p.gd && p.gd.k === 'smoke') C.smoke = G.time;
    const cut = (k, was, part) => { const now = p[k] || 0; if (now > (C[was] || 0) + .001) { p[k] = now - (now - (C[was] || 0)) * part; return true; } return false; };
    if (has(p, 'mire') && (C.hurtAt === undefined || G.time - C.hurtAt >= 6) && !(C.mireA > G.time) && cut('poison', 'ap', .25)) C.mireA = G.time + 12; C.ap = p.poison || 0;
    if (has(p, 'bell') && C.bell > G.time && cut('slow', 'as', 1)) C.bell = 0; C.as = p.slow || 0;
    if (has(p, 'silk')) { if (C.wasRoot && !(p.root > 0) && ready(p, 'silkA', 12)) C.silk = G.time + 2; C.wasRoot = p.root > 0; }
  }
  const stride = p => p.rc && (p.rc.swift > G.time ? 1.06 : 1) * (p.rc.silk > G.time ? 1.08 : 1);
  const firm = p => p.rc && p.rc.firm > G.time;

  // ---------- kept between stages ----------
  function stageOver() {
    const hero = Expedition.hero; if (!hero || !hero.fw || !hero.fw.run) return; const B = book(hero.fw);
    for (const p of G.players) if (p.team === 0 && p.rc && p.rc.mast) { B.mast[p.cls] = Math.min(MASTERIES[p.cls].n, (B.mast[p.cls] || 0) + p.rc.mast); p.rc.mast = 0; }
  }
  // an expedition is over. Trials that were never offered count toward the next one being sure; a win counts for everyone who went
  function close(hero, R, won) {
    const F = hero.fw, B = book(F); if (!R.trial && F.total.done >= ECHO.wins && B.dry < 99) B.dry++;
    if (!won) return [];
    const got = [];
    for (const c of [hero.cls].concat(R.comps)) { B.done[c] = (B.done[c] || 0) + 1; if (!B['m' + c] && (B.mast[c] || 0) >= MASTERIES[c].n && B.done[c] >= MASTERY_WINS) { B['m' + c] = true; got.push('MASTER ' + CLASSES[c].name); } }
    return got;
  }
  const master = (F, c) => !!(F.echo && F.echo['m' + c]);
  return { setup, tick, use, draw, drawProp, main, did, chest, crate, heart, taken, watch, stride, firm, stageOver, close, book, master, force: null };
})();

// ---------- their places among the named things: Ancient, and nothing added but what is written ----------
for (const D of ANCIENT_ARTS) EXTRA_NAMED.push(Object.assign(N_(D.id, D.n, D.slot, 6, D.trial, {}, [], [D.does]), { bare: true }));
