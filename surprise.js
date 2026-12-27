'use strict';
// ===== Surprise events (Relics of Mayhem): one odd thing in some Treasure Rush matches, for a rare weapon =====
// Offline only, never more than once a match or an expedition. Nothing here becomes an objective: it can always be walked past.
const SURPRISE = { chance: .12, at: [15, 40], hold: .8, warn: 1.1 };
// [name, how it is opened: open | trade | guard | fight | chase, seconds it waits, then by kind]
const SURPRISES = {
  chest: { n: 'THE HUNGRY CHEST', k: 'fight', wait: 32, hp: 55, hit: 12, rest: 2.4, shape: 'lane', art: 'chest' },
  crate: { n: 'FALLEN SUPPLY CRATE', k: 'open', wait: 22, art: 'crate' },
  trader: { n: 'WANDERING QUARTERMASTER', k: 'trade', wait: 25, art: 'trader' },
  forge: { n: 'THE LIVING FORGE', k: 'guard', wait: 35, count: 1, art: 'forge' },
  mirror: { n: 'THE MIRROR DUEL', k: 'fight', wait: 30, hp: 50, hit: 14, rest: 2.6, shape: 'ray', art: 'mirror' },
  scarab: { n: 'THE GOLDEN SCARAB', k: 'chase', wait: 28, hp: 30, art: 'scarab' },
  tide: { n: 'THE TIDE CHEST', k: 'open', wait: 25, late: 2, art: 'chest' },
  hollow: { n: 'THE WALKING HOLLOW', k: 'fight', wait: 30, hp: 60, hit: 12, rest: 2.8, shape: 'cross', art: 'stump' },
  idol: { n: 'THE SLEEPING IDOL', k: 'fight', wait: 33, hp: 75, hit: 10, rest: 2, shape: 'ring', art: 'idol' },
  prize: { n: 'THE WRONG PRIZE', k: 'fight', wait: 26, hp: 40, hit: 16, rest: 3, shape: 'hop', art: 'prize' },
  locker: { n: 'SEALED SUPPLY LOCKER', k: 'open', wait: 25, hold: 2, art: 'locker' },
  rift: { n: 'THE POCKET RIFT', k: 'guard', wait: 35, count: 2, art: 'rift' }
};
const Surprise = (() => {
  const flag = () => (typeof location !== 'undefined' && /[?&]event=([a-z]+)/.exec(location.search) || [])[1];
  const online = () => G.online || typeof LAN !== 'undefined' && (LAN.G === G || LAN.quest);
  const fits = () => !G.hunt && !G.lab && !G.adv && !G.lms && !online() && (G.stage ? G.stage.type === 'treasure' : G.mode === 'rush' && !G.quest);

  // the ticket comes from the maze's own seed: the same maze always answers the same
  function setup() {
    G.surprise = null; if (!fits()) return;
    const forced = Surprise.force || flag(), r = new RNG((G.seed ^ 0x5e11a7) >>> 0), R = G.stage && Expedition.hero && Expedition.hero.fw.run;
    if (forced === 'off' || !forced && (R && R.surprise || r.next() >= SURPRISE.chance)) return;
    const keys = Object.keys(SURPRISES), id = SURPRISES[forced] ? forced : keys[r.int(0, keys.length - 1)];
    G.surprise = { id, r, at: forced ? 3 : SURPRISE.at[0] + r.int(0, SURPRISE.at[1] - SURPRISE.at[0]), state: 'wait', x: 0, y: 0, t: 0, foes: [] };
  }

  const free = (x, y) => x > 1 && y > 1 && x < MW - 2 && y < MH - 2 && tileAt(x, y) === T.FLOOR && !STARTS.some(s => Math.abs(x - s.x) + Math.abs(y - s.y) < 4) && !G.W.chests.some(c => Math.abs(x - c.x) + Math.abs(y - c.y) < 2) && !G.W.traps.some(t => Math.abs(x - t.x) + Math.abs(y - t.y) < 2);
  const humans = () => G.players.filter(p => !p.ai && p.alive && !p.escaped);
  function place() {
    const who = humans()[0]; if (!who) return null;
    const D = bfs(tx(who), ty(who), (x, y) => !solidT(x, y) && tileAt(x, y) !== T.PIT, 10).dist, good = [];
    for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) { const d = D[idx(x, y)]; if (d >= 4 && d <= 9 && free(x, y) && !G.players.some(p => p.alive && Math.abs(tx(p) - x) + Math.abs(ty(p) - y) < 3)) good.push([x, y]); }
    return good.length ? good[G.surprise.r.int(0, good.length - 1)] : null;
  }

  const prize = S => { const L = RELIC.ids; return L[S.r.int(0, L.length - 1)]; };
  function reward(S, x, y) { spawnItem('w:' + prize(S), x, y); G.fx.push({ k: 'ring', x, y, t: .5 }); sfx('secret'); floatText(x, y - 18, 'RARE ARM!', 2); finish(S); }
  function finish(S) { for (const e of S.foes) { const i = G.enemies.indexOf(e); if (i >= 0 && e.hp > 0) G.enemies.splice(i, 1); } S.foes = []; S.state = 'done'; }

  // the thing itself, once it is up and about
  function body(S, D) {
    const e = { id: 'rare', rare: 'event', ev: S.id, b: { name: D.n }, x: S.x, y: S.y, hp: Math.round(D.hp * (G.hpMul || 1)), dmg: 1, pts: 0, hw: 7, flash: 0, dir: 2, f: 0, ft: 0, freeze: 0, chill: 0, poison: 0, burn: 0, stun: 0, root: 0,
      t: D.k === 'chase' ? 0 : 1, state: 'rest', tiles: [], moves: 0 };
    e.maxhp = e.hp; e.hc = {}; e.loot = []; G.enemies.push(e); S.foes.push(e); return e;
  }

  function wake(S, p) {
    const D = SURPRISES[S.id];
    if (D.k === 'open') return reward(S, S.x, S.y);
    if (D.k === 'trade') {
      const w = p.weapons[1], to = w && EQUIP[w] && !EQUIP[w].rare && p.uses >= 3 && RELIC.ids.find(id => EQUIP[id].rare === w);
      if (!to) { floatText(S.x, S.y - 18, 'BRING A WEAPON, 3 USES', 2); sfx('denied'); return; }
      giveEquip(p, to); floatText(p.x, p.y - 16, WEAPONS[to].name, 2); sfx('secret'); return finish(S);
    }
    S.state = 'fight'; S.t = 35; announce(D.n + '!', 2); sfx('warn');
    if (D.k === 'guard') for (let i = 0; i < D.count; i++) { const at = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [Math.floor(S.x / TS) + a * (i + 1), Math.floor(S.y / TS) + b * (i + 1)]).find(([a, b]) => !solidT(a, b) && tileAt(a, b) !== T.PIT) || [Math.floor(S.x / TS), Math.floor(S.y / TS)];
      const e = spawnEnemy(worldPop().e[0] || worldPop().p[0], at[0], at[1], false); if (e) { e.loot = []; e.guardOf = true; S.foes.push(e); } }
    else body(S, D);
  }

  // USE beside it starts to open it; walking off stops
  function use(p) {
    const S = G.surprise; if (!S || S.state !== 'idle' || p.ai || Math.hypot(p.x - S.x, p.y - S.y) > TS * 1.3) return false;
    if (!S.opener) { const D = SURPRISES[S.id]; S.opener = p; S.hold = D.hold || SURPRISE.hold; sfx('pick'); }
    return true;
  }

  function tick(dt) {
    const S = G.surprise; if (!S || S.state === 'done' || G.over) return;
    if (online()) { finish(S); return; }
    const D = SURPRISES[S.id];
    if (S.state === 'wait') {
      if (G.time < S.at) return; const at = place(); if (!at) { S.at = G.time + 2; if (S.at > 90) S.state = 'done'; return; }
      S.x = at[0] * TS + 8; S.y = at[1] * TS + 8; S.state = 'idle'; S.t = D.wait; S.late = D.late || 0; sfx('rune2'); floatText(S.x, S.y - 32, D.n, 2); G.fx.push({ k: 'dust', x: S.x, y: S.y, t: .6 });
      if (G.stage && Expedition.hero && Expedition.hero.fw.run) Expedition.hero.fw.run.surprise = true;
      return;
    }
    if (S.late > 0) { S.late -= dt; return; }   // a tide chest is still coming up
    if (S.state === 'idle') {
      const p = S.opener;
      if (p) { if (!p.alive || Math.hypot(p.x - S.x, p.y - S.y) > TS * 1.4) S.opener = null; else if ((S.hold -= dt) <= 0) { S.opener = null; wake(S, p); } return; }
      if ((S.t -= dt) <= 0) { floatText(S.x, S.y - 18, 'IT IS GONE', 2); finish(S); }
      return;
    }
    if (D.k === 'guard' && !S.foes.some(e => G.enemies.includes(e))) return reward(S, S.x, S.y);
    if ((S.t -= dt) <= 0) { floatText(S.x, S.y - 18, 'IT IS GONE', 2); finish(S); }
  }

  // ---------- the ones that fight back ----------
  const open = (x, y) => !solidT(x, y) && tileAt(x, y) !== T.PIT;
  const toward = e => { const p = humans().concat(G.players.filter(q => q.ai && q.alive)).sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))[0]; return p || null; };
  function line(x, y, d, n) { const L = []; for (let i = 1; i <= n && open(x + DX[d] * i, y + DY[d] * i); i++) L.push([x + DX[d] * i, y + DY[d] * i]); return L; }
  function marks(e, shape) {
    const x = tx(e), y = ty(e), p = toward(e), d = !p ? 2 : Math.abs(p.x - e.x) > Math.abs(p.y - e.y) ? (p.x > e.x ? 1 : 3) : (p.y > e.y ? 2 : 0); e.dir = d;
    if (shape === 'lane') return line(x, y, d, 2);
    if (shape === 'ray') return line(x, y, d, 4);
    if (shape === 'cross') return [0, 1, 2, 3].flatMap(k => line(x, y, k, 2));
    if (shape === 'ring') { const L = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((a || b) && open(x + a, y + b)) L.push([x + a, y + b]); return L; }
    // a hop: it lands two tiles toward whoever is nearest, and the landing shakes
    const to = line(x, y, d, 2); e.to = to.length ? to[to.length - 1] : [x, y];
    return [e.to].concat([0, 1, 2, 3].flatMap(k => line(e.to[0], e.to[1], k, 1)));
  }
  function live(e, dt) {
    e.flash = Math.max(0, e.flash - dt); const D = SURPRISES[e.ev];
    if (D.k === 'chase') {
      e.t -= dt;
      if (e.state === 'run') {
        const cx = e.to[0] * TS + 8, cy = e.to[1] * TS + 8, d = Math.hypot(cx - e.x, cy - e.y), step = 48 * dt;
        if (d > step) { e.x += (cx - e.x) / d * step; e.y += (cy - e.y) / d * step; return; }
        e.x = cx; e.y = cy; if (--e.moves > 0 && scurry(e)) return; e.state = 'rest'; e.t = 1.6;
      } else if (e.t <= 0) { e.moves = 4; if (scurry(e)) e.state = 'run'; else e.t = 1; }
      return;
    }
    e.t -= dt; if (e.t > 0) return;
    if (e.state === 'rest') { e.tiles = marks(e, D.shape); e.state = 'warn'; e.t = SURPRISE.warn; G.warns.push({ tiles: e.tiles, t: SURPRISE.warn, u: 1 }); sfx('warn'); return; }
    if (D.shape === 'hop' && e.to) { e.x = e.to[0] * TS + 8; e.y = e.to[1] * TS + 8; }
    for (const p of G.players) if (p.alive && !p.escaped && e.tiles.some(([a, b]) => tx(p) === a && ty(p) === b)) hurt(p, D.hit, e.x, e.y, null, 'melee', 0, { hp: true });
    sfx('hammer'); G.shake = Math.max(G.shake, .08); e.state = 'rest'; e.t = D.rest;
  }
  // one tile on, the way that leads farthest from whoever is after it
  function scurry(e) {
    const x = tx(e), y = ty(e), p = toward(e), ways = [0, 1, 2, 3].filter(d => open(x + DX[d], y + DY[d])); if (!ways.length) return false;
    const far = d => p ? Math.hypot((x + DX[d]) * TS + 8 - p.x, (y + DY[d]) * TS + 8 - p.y) : 0; ways.sort((a, b) => far(b) - far(a)); e.dir = ways[0]; e.to = [x + DX[e.dir], y + DY[e.dir]]; return true;
  }
  // a running scarab cannot be caught
  const soften = (e, dmg) => { if (SURPRISES[e.ev].k === 'chase' && e.state === 'run') return 0; e.flash = .15; return dmg; };
  function fallen(e) { const S = G.surprise; G.fx.push({ k: 'dust', x: e.x, y: e.y, t: .6 }); if (S && S.foes.includes(e)) reward(S, e.x, e.y); }

  // ---------- its picture ----------
  function art(kind, x, y, awake) {
    const P = G.pal, X = Math.round(x), Y = Math.round(y), R = (c, a, b, w, h) => rectF(P[c], X + a, Y + b, w, h), beat = Math.floor(G.time * 4) % 2;
    if (kind === 'chest') { R(0, -8, -6, 16, 14); R(1, -7, -1, 14, 8); R(1, -6, -5, 12, 3); R(2, -1, -2, 2, 4); if (awake) { R(0, -7, -2, 14, 2); for (let i = -6; i < 7; i += 4) R(2, i, -2, 2, 3); } }
    else if (kind === 'crate') { R(0, -8, -12, 16, 4); R(2, -6, -12, 12, 3); R(2, -5, -9, 1, 4); R(2, 4, -9, 1, 4); R(0, -7, -5, 14, 12); R(1, -6, -4, 12, 10); R(2, -6, 0, 12, 2); R(2, -1, -4, 2, 10); }
    else if (kind === 'trader') { R(0, -6, -9, 12, 17); R(1, -5, -8, 10, 15); R(0, -3, -6, 6, 5); R(2, -2, -5, 1, 2); R(2, 1, -5, 1, 2); R(2, 6, 1, 4, 4); }
    else if (kind === 'forge') { R(0, -9, -6, 18, 14); R(1, -8, -5, 16, 12); R(0, -5, -1, 10, 8); R(2, -4, 3 - beat, 8, 3 + beat); R(2, -2, -9 - beat * 2, 4, 4); }
    else if (kind === 'mirror') { R(0, -6, -10, 12, 18); R(2, -5, -9, 10, 15); R(1, -3, -7, 6, 11); R(2, -2 + beat * 2, -6, 1, 4); R(0, -7, 7, 14, 2); }
    else if (kind === 'scarab') { R(0, -5, -5, 10, 11); R(2, -4, -4, 8, 9); R(1, -1, -4, 2, 9); R(2, -7, -3 + beat, 3, 1); R(2, 4, -3 + beat, 3, 1); R(2, -7, 3 - beat, 3, 1); R(2, 4, 3 - beat, 3, 1); R(2, -2, -7, 4, 3); }
    else if (kind === 'stump') { R(0, -7, -8, 14, 16); R(1, -6, -7, 12, 13); R(0, -3, -4, 6, 7); if (awake) R(2, -1, -2, 2, 2); R(1, -9, 6, 4, 2); R(1, 5, 6, 4, 2); R(2, -5, -10, 3, 3); }
    else if (kind === 'idol') { R(0, -7, -10, 14, 18); R(1, -6, -9, 12, 16); R(awake ? 2 : 0, -4, -6, 3, 2); R(awake ? 2 : 0, 1, -6, 3, 2); R(0, -3, -1, 6, 2); R(2, -6, 4, 12, 2); }
    else if (kind === 'prize') { R(0, -7, -5, 14, 13); R(2, -6, -4, 12, 11); R(1, -1, -4, 2, 11); R(1, -5, -8, 4, 3); R(1, 1, -8, 4, 3); if (awake) { R(0, -4, -1, 2, 2); R(0, 2, -1, 2, 2); R(0, -3, 3, 6, 1); } }
    else if (kind === 'locker') { R(0, -6, -10, 12, 18); R(1, -5, -9, 10, 16); for (let i = -7; i < -1; i += 2) R(0, -3, i, 6, 1); R(2, 2, 0, 2, 3); }
    else { for (let i = 0; i < 4; i++) { const w = 14 - i * 3; R(i % 2 ? 2 : 1, -w / 2 + (beat && i % 2 ? 1 : 0), -w / 2, w, w); } }
  }
  function draw() {
    const S = G.surprise; if (!S || S.state !== 'idle' && !(S.state === 'fight' && SURPRISES[S.id].k === 'guard')) return;
    const D = SURPRISES[S.id], X = Math.round(S.x), Y = Math.round(S.y);
    if (S.late > 0) { if (Math.floor(G.time * 6) % 2) { rectF(G.pal[2], X - 7, Y + 4, 14, 2); rectF(G.pal[1], X - 5, Y + 7, 10, 1); } return; }
    if (S.state === 'idle' && S.t < 5 && Math.floor(G.time * 10) % 2) return;
    art(D.art, S.x, S.y, S.state === 'fight');
    if (S.opener) { rectF(G.pal[0], X - 8, Y - 16, 16, 4); rectF(G.pal[2], X - 7, Y - 15, Math.round(14 * (1 - S.hold / (D.hold || SURPRISE.hold))), 2); }
    else if (S.state === 'idle' && humans().some(p => Math.hypot(p.x - S.x, p.y - S.y) < TS * 2.5)) { const w = textW('USE', 1); rectF(G.pal[0], X - w / 2 - 1, Y - 21, w + 2, 9); ctx.drawImage(textCanvas('USE', G.pal[2], 1), Math.round(X - w / 2), Y - 20); }
  }
  const drawFoe = e => { const D = SURPRISES[e.ev]; if (e.flash > 0 && Math.floor(G.time * 30) % 2) return; art(D.art, e.x, e.y, true); if (e.hp < e.maxhp) { rectF(G.pal[0], e.x - 8, e.y - 14, 16, 3); rectF(G.pal[2], e.x - 7, e.y - 13, Math.max(1, Math.round(14 * e.hp / e.maxhp)), 1); } };

  return { setup, tick, use, draw, drawFoe, live, soften, fallen, force: null };
})();
