'use strict';
// ===== Mystic Key: The Three Seals. Hunt the Guardians, turn the key in three pillars, reach the gate before it closes. =====
// G.seals is what everyone may know (it is sent to other devices): act 1 hunt, 2 seals, 3 escape. Which Guardian holds the key is e.mk, and
// that never leaves the host: nothing on the screen may give it away.
const SEALS = { guardians: 5, turn: 2, gate: 1.5, escape: 60, quest: .35, reveal: .5, home: 5, leash: 10, echo: 2.5, reach: 27, kinds: ['troll', 'golem', 'minotaur', 'yeti', 'gargoyle', 'vampire', 'warlock', 'reaper', 'serpent'] };
const SEALSPOTS = [[23, 5], [23, 25], [7, 15], [39, 15], [13, 7], [33, 7], [13, 23], [33, 23]];
// three spots in different parts of the maze
function sealSpots(r) {
  for (let k = 0; k < 40; k++) { const s = r.shuffle(SEALSPOTS.slice()).slice(0, 3); if (s.every((a, i) => s.every((b, j) => i === j || Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) >= 20))) return s; }
  return [[23, 5], [13, 23], [39, 15]];
}
const Seals = {
  setup(n) {
    const E = G.W.exit; if (G.t[idx(E.x, E.y)] === T.EXIT) G.t[idx(E.x, E.y)] = T.FLOOR;   // the way out is hidden until the third seal breaks
    G.exitOpen = false; const spots = (G.W.chambers || []).slice(0, 3);
    for (const [x, y] of spots) { G.t[idx(x, y)] = T.POST; G.items = G.items.filter(i => Math.floor(i.x / TS) !== x || Math.floor(i.y / TS) !== y); }
    G.seals = { act: 1, need: n || SEALS.guardians, down: 0, free: false, pillars: spots.map(([x, y]) => ({ x, y, on: false })), exit: null, echo: null, shine: false };
    G.sealWait = 0; Seals.guardians(G.seals.need);
    const moods = mrand.shuffle(['hunter', 'hunter', 'raider', 'warden']); G.players.forEach((p, i) => p.mood = moods[i % 4]);   // rivals do not all think alike
  },
  // the strongest of this world first, then strangers; spread out, away from the starting corners, all of them marked alike
  guardians(n) {
    const exp = Seals.depth(), wp = worldPop(), own = [wp.b, ...wp.e, ...wp.p.filter(id => BEST[id].tier >= 3)].filter(Boolean), kinds = [...new Set(own.concat(mrand.shuffle(SEALS.kinds.slice())))];
    const reach = bfs(STARTS[0].x, STARTS[0].y, (x, y) => !solidT(x, y) || tileAt(x, y) === T.CRATE || tileAt(x, y) === T.BARREL), pool = mrand.shuffle(dropPool(false).filter(([x, y]) => reach.dist[idx(x, y)] >= 0 && STARTS.every(s => Math.abs(s.x - x) + Math.abs(s.y - y) > 13)));
    const at = [], out = []; for (let gap = 14; at.length < n && gap >= 0; gap -= 3) for (const q of pool) if (at.length < n && at.every(a => Math.abs(a[0] - q[0]) + Math.abs(a[1] - q[1]) >= Math.max(1, gap))) at.push(q);
    at.forEach(([x, y], i) => {
      const e = spawnEnemy(kinds[i % kinds.length], x, y, false); if (!e) return; const m = (G.hpMul || 1) * (G.stage ? SEALS.quest : 1); e.guardian = e.lurk = true; e.elite = false; e.st = 'move'; e.home = { x: e.ttx, y: e.tty };
      e.hp = e.maxhp = Math.round((150 + e.b.hp * 8) * m); e.pts = 600; e.sg = 1;
      if (exp >= 5 && i < 2) { e.elite = true; e.hp = e.maxhp = Math.round(e.maxhp * 1.4); }   // deeper expeditions: two of them are elite
      G.budget += TIERTHREAT[e.tier]; out.push(e);
    });
    if (exp >= 7 && out.length > 3) { const o = out.pop(), b = spawnBoss(G.worldIdx, o.ttx, o.tty, true); if (b) { G.enemies.splice(G.enemies.indexOf(o), 1); b.sg = 1; b.pts = 900; out.push(b); } else out.push(o); }   // and deeper still, one is this world's named boss
    G.seals.need = out.length; if (out.length) mrand.pick(out).mk = true;
  },
  depth: () => G.stage && Expedition.hero && Expedition.hero.fw ? Expedition.hero.fw.exp : 0,
  carrier: () => G.players.find(p => p.alive && !p.escaped && p.key === 'mystic'),
  loose: () => G.items.find(i => i.type === 'key' && i.k === 'mystic'),
  left: () => G.seals.pillars.filter(q => !q.on),
  near(p) { return G.seals ? G.seals.pillars.findIndex(q => !q.on && Math.hypot(q.x * TS + 8 - p.x, q.y * TS + 8 - p.y) < SEALS.reach) : -1; },
  // the key can never be lost: it lands on the closest safe tile that can be walked to
  drop(px, py) {
    const reach = bfs(STARTS[0].x, STARTS[0].y, (x, y) => !solidT(x, y) || tileAt(x, y) === T.CRATE || tileAt(x, y) === T.BARREL), cx = Math.floor(px / TS), cy = Math.floor(py / TS); let best = null, bd = 1e9;
    for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) { if (reach.dist[idx(x, y)] < 0 || ![T.FLOOR, T.GATEO, T.EXIT].includes(tileAt(x, y)) || G.W.traps.some(t => t.x === x && t.y === y)) continue; const d = Math.abs(x - cx) + Math.abs(y - cy); if (d < bd) { bd = d; best = [x, y]; } }
    const [x, y] = best || [23, 27]; tileItem('key', x, y).k = 'mystic'; G.seals.free = true; G.sealAt = [x * TS + 8, y * TS + 8]; G.fx.push({ k: 'ring', x: x * TS + 8, y: y * TS + 8, t: .35 }); sfx('stone_fall');
  },
  hurt(e) { if (e.lurk) { e.aware = true; if (e.mk) G.sealAt = [e.x, e.y]; } },
  // a Guardian is down: always worth the trouble, and one time in five it is the right one
  fallen(e, owner) {
    if (!e.sg || !G.seals) return;
    const S = G.seals, x = Math.floor(e.x / TS), y = Math.floor(e.y / TS), [a, b] = nearestOpen(x, y) || [x, y]; S.down++;
    tileItem(scarce('power'), a, b, true); tileItem('gem', a, b, true); tileItem('gold', a, b, true); if (G.stage) { tileItem('heart', a, b, true); tileItem('crystal', a, b, true); } else tileItem(mrand.pick(['heart', 'crystal']), a, b, true); tileItem('w:' + mrand.pick(WPICKS), a, b, true);
    if (canStone() && e.tier < 4 && spare()) placeStone(e.x, e.y); if (G.stage) { G.stageGold += 15; if (mrand.chance(.1)) G.stageFind = (G.stageFind || 0) + 1; }
    if (e.mk && S.act === 1 && !S.free) { announce('THE MYSTIC KEY! TAKE IT!', 3); Seals.drop(e.x, e.y); }
    else if (S.act === 1) announce('NO KEY ON THIS ONE!  ' + S.down + ' OF ' + S.need, 2.2);
  },
  // the key was picked up
  taken(p) {
    const S = G.seals; S.echo = [p.x, p.y]; G.sealWait = SEALS.echo; if (S.act > 1) { announce(PNAME(p) + (S.act === 3 ? ' HAS THE KEY! THE GATE IS OPEN!' : ' HAS THE KEY!'), 2); return; }
    S.act = 2; S.shine = false; sfx('secret'); G.shake = .2; for (const q of S.pillars) G.fx.push({ k: 'ring', x: q.x * TS + 8, y: q.y * TS + 8, t: .35 });
    announce(PNAME(p) + ' HAS THE KEY! THREE SEALS AWAKEN!', 3);
    if (Seals.depth() >= 5) G.W.traps.forEach((t, i) => { if (i % 3 === 0) t.hot = true; });   // and the traps wake early
    if (Seals.depth() >= 3) for (const q of S.pillars) { const s = [0, 1, 2, 3].map(d => [q.x + DX[d], q.y + DY[d]]).find(([a, b]) => !solidT(a, b)); if (s) spawnEnemy(mrand.pick(worldPop().p), s[0], s[1], true); }   // later expeditions: guarded pillars
  },
  use(p) {
    const i = Seals.near(p); if (i < 0) return false; const q = G.seals.pillars[i];
    if (p.key !== 'mystic') { if (!(p.lockT > G.time)) { p.lockT = G.time + 1.5; sfx('locked'); floatText(p.x, p.y - 14, 'NEED MYSTIC KEY', 2); } return true; }
    p.opening = { c: { seal: i }, t: SEALS.turn, d: SEALS.turn }; const dx = q.x * TS + 8 - p.x, dy = q.y * TS + 8 - p.y; p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0; sfx('gate'); return true;
  },
  // while the key turns: every warrior needs the same two seconds, awakened or not
  turning(p) { const q = G.seals && G.seals.pillars[p.opening.c.seal]; if (!q || q.on || p.key !== 'mystic' || Math.hypot(q.x * TS + 8 - p.x, q.y * TS + 8 - p.y) > SEALS.reach + 5) p.opening = null; },
  turned(p, i) {
    const S = G.seals, q = S.pillars[i]; if (!q || q.on || p.key !== 'mystic') return; q.on = true; q.at = G.time; addScore(p, 400, true); p.seals = (p.seals || 0) + 1; sfx('unlock'); G.shake = .25;
    G.fx.push({ k: 'boom', x: q.x * TS + 8, y: q.y * TS + 8, t: .3 }, { k: 'ring', x: q.x * TS + 8, y: q.y * TS + 8, t: .35 }); const n = Seals.left().length; if (n) announce(n === 2 ? 'THE FIRST SEAL BREAKS!' : 'THE SECOND SEAL BREAKS!', 2.2); else Seals.open(p);
  },
  // act three: the gate appears far away, the maze wakes, and the clock is the same for everyone
  open(p) {
    const S = G.seals, R = bfs(tx(p), ty(p), (x, y) => !solidT(x, y)), pool = dropPool(false).map(([x, y]) => [x, y, R.dist[idx(x, y)]]).filter(q => q[2] >= 14).sort((a, b) => b[2] - a[2]);
    const pick = pool.length ? mrand.pick(pool.slice(0, Math.max(1, Math.ceil(pool.length * .3)))) : [23, 29]; S.act = 3; S.exit = { x: pick[0], y: pick[1] }; G.W.exit = S.exit; setTile(pick[0], pick[1], T.EXIT); G.exitOpen = true; if (G.redrawAll) G.redrawAll();
    G.items = G.items.filter(i => Math.floor(i.x / TS) !== pick[0] || Math.floor(i.y / TS) !== pick[1] || i.type === 'key');
    G.bonusTime += SEALS.escape + (G.stage ? 10 : 0) - (G.dur + G.bonusTime - G.time); G.sched = G.sched.filter(e => e[1] !== 'final'); G.frenzy = true; G.budget += Seals.depth() >= 9 ? 30 : G.stage ? 4 : 12; G.shake = .6; sfx('collapse'); sfx('door');
    for (const q of S.pillars) for (let k = 0; k < 3; k++) G.fx.push({ k: 'boom', x: q.x * TS + 8 + (k - 1) * 10, y: q.y * TS + 8 - k * 6, t: .3 + k * .1 }, { k: 'ring', x: q.x * TS + 8, y: q.y * TS + 8, t: .35 });
    G.fx.push({ k: 'ring', x: pick[0] * TS + 8, y: pick[1] * TS + 8, t: .35 }); S.wave = { x: tx(p), y: ty(p), t: G.time };
    G.W.traps.forEach((t, i) => { if (i % 2) t.hot = true; }); for (const e of G.enemies) if (e.lurk) { e.lurk = false; e.aware = true; e.spd *= 1.15; }
    for (const s of G.W.spawners) if (!s.sealed && s.state === 'dormant') s.t = Math.random() * 3; Realms.begin(); announce('THE GATE IS OPEN: ESCAPE!', 2.8);
  },
  // stand in the gate with the key for a moment and it opens. Stepping off lets the lock turn back
  gate(p, dt) {
    const E = G.seals.exit, here = E && Math.abs(p.x - (E.x * TS + 8)) < 8 && Math.abs(p.y - (E.y * TS + 8)) < 8; if (!here) { if (p.gateT) p.gateT = Math.max(0, p.gateT - dt * 2); return; }
    if (p.key !== 'mystic') { if (!p.ai) tryEscape(p); return; }
    if (!p.gateT) sfx('gate'); p.gateT = (p.gateT || 0) + dt; if (p.gateT >= SEALS.gate) tryEscape(p);
  },
  tick(dt) {
    if (G.seals.act === 3) Realms.tick(dt); const S = G.seals, c = Seals.carrier(), it = Seals.loose(); G.sealWait -= dt; if (G.sealWait <= 0) { G.sealWait = SEALS.echo; S.echo = c ? [c.x, c.y] : it ? [it.x, it.y] : S.echo; if (c) wakeAround(c, G.coop ? 4 : 8); }
    if (c) G.sealAt = [c.x, c.y]; else if (it) G.sealAt = [it.x, it.y];
    if (S.act === 1 && !S.free) { const e = G.enemies.find(m => m.mk); if (e) { G.sealAt = [e.x, e.y]; if (!S.shine && G.time > (G.dur + G.bonusTime) * SEALS.reveal) { S.shine = true; e.shine = true; announce('ONE GUARDIAN SHINES WITH THE KEY!', 3); sfx('secret'); } } }
    if (!c && !it && !(S.act === 1 && G.enemies.some(m => m.mk)) && !G.winner && !G.players.some(p => p.escaped)) Seals.drop(...(G.sealAt || [23 * TS + 8, 27 * TS + 8]));   // whatever happened to it, the key comes back
  },
  // where everyone may look for the key: not the exact spot of a warrior who carries it
  marks(me) {
    const S = G.seals, out = [], c = Seals.carrier(), P = q => [q.x * TS + 8, q.y * TS + 8];
    if (S.act === 1) G.enemies.filter(e => e.sg).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)).slice(0, 2).forEach(e => out.push([e.x, e.y]));
    if (S.act === 2 && (c === me || G.coop)) Seals.left().forEach(q => out.push(P(q))); if (S.act === 3) out.push(P(S.exit)); if (c && c !== me && !G.coop && S.echo) out.push(S.echo); return out;
  },
  line(me) {
    const S = G.seals, c = Seals.carrier(); if (S.act === 1) return S.free ? 'THE KEY LIES OPEN: TAKE IT' : S.shine ? 'HUNT THE SHINING GUARDIAN' : 'HUNT THE GUARDIANS  ' + S.down + '/' + S.need;
    const who = !c ? 'THE KEY HAS FALLEN' : c === me ? (S.act === 2 ? 'TURN THE KEY IN EACH SEAL' : 'GET TO THE GATE') : G.coop ? (S.act === 2 ? 'BRING THE KEY TO THE SEALS' : 'GET TO THE GATE') : PNAME(c) + ' HAS THE KEY'; return who;
  },
  tip(me) { const S = G.seals; return S.act === 1 ? 'ONE OF ' + S.need + ' GUARDIANS HOLDS THE KEY. ' + S.down + ' DOWN SO FAR' : S.act === 2 ? (Seals.carrier() && Seals.carrier() !== me && !G.coop ? 'TAKE THE KEY FROM ' + PNAME(Seals.carrier()) + ' BEFORE ALL THREE SEALS BREAK. ' : 'USE THE KEY ON THREE SEALS OF THE ' + Realms.of().seal + '. ') + (3 - Seals.left().length) + ' BROKEN' : Seals.carrier() && Seals.carrier() !== me && !G.coop ? 'STOP ' + PNAME(Seals.carrier()) + ' AT THE GATE AND TAKE THE KEY' : 'CARRY THE KEY TO THE GATE BEFORE TIME RUNS OUT'; },

  // ---------- how computer rivals play each act ----------
  beside(q, B) { let best = null, bd = 1e9; for (let d = 0; d < 4; d++) { const x = q.x + DX[d], y = q.y + DY[d], v = B ? B.dist[idx(x, y)] : 0; if (!solidT(x, y) && v >= 0 && v < bd) { bd = v; best = [x, y]; } } return best; },
  ai(p, consider, B) {
    const S = G.seals, c = Seals.carrier(), it = Seals.loose(), well = p.hp > p.maxhp * .45;
    if (p === c) {
      if (S.act === 3) { consider(S.exit.x, S.exit.y, 6000, 'exit'); return; }
      for (const q of Seals.left()) { const s = Seals.beside(q, B); if (s) consider(s[0], s[1], 5000, 'seal'); } return;
    }
    if (it) { consider(Math.floor(it.x / TS), Math.floor(it.y / TS), 1500, 'item'); return; }
    if (S.act === 1) { const strong = Math.min(1, .45 + powerOf(p) * .2 + G.time / G.dur * 2); for (const e of G.enemies) if (e.sg && (well || e.hp < e.maxhp * .25)) consider(tx(e), ty(e), (e.shine ? 700 : p.mood === 'hunter' ? 260 : 130) * strong * (1 + .8 * (1 - e.hp / e.maxhp)), 'fight'); return; }
    if (!c || !well && S.act === 2) return;
    const close = Math.hypot(c.x - p.x, c.y - p.y) < 9 * TS, at = close || !S.echo ? [tx(c), ty(c)] : [Math.floor(S.echo[0] / TS), Math.floor(S.echo[1] / TS)];
    if (c.aw && !p.aw) return; if (S.act === 3 && p.mood === 'warden') { consider(S.exit.x, S.exit.y, close ? 100 : 500, 'item'); if (close) consider(at[0], at[1], 700, 'fight'); return; }
    if (S.act === 2 && p.mood === 'warden' && !close) { for (const q of Seals.left()) { const s = Seals.beside(q, B); if (s) consider(s[0], s[1], 260, 'item'); } return; }
    consider(at[0], at[1], S.act === 3 ? 900 : p.mood === 'raider' ? 420 : 260, 'fight');
  },
  // companions: guard whoever turns a key, and leave treasure alone once the gate is open
  order(lead, order) { return !G.seals || order === 'HOLD' ? order : lead && lead.opening && lead.opening.c.seal !== undefined ? 'DEFEND' : G.seals.act === 3 ? 'FOLLOW' : order; },

  // ---------- pictures ----------
  ground() {
    const S = G.seals, pal = G.pal, on = Math.floor(G.time * 4) % 2, c = Seals.carrier(), me = G.players[G.follow !== undefined ? G.follow : G.me || 0], sq = (x, y, r, col) => { rectF(col, x - r, y - r, r * 2, 2); rectF(col, x - r, y + r - 2, r * 2, 2); rectF(col, x - r, y - r, 2, r * 2); rectF(col, x + r - 2, y - r, 2, r * 2); };
    if (S.wave && G.time - S.wave.t < 1.6) { const r = (G.time - S.wave.t) * 30; for (let k = 0; k < 90; k++) { const a = k * Math.PI / 45, x = Math.round(S.wave.x + Math.cos(a) * r), y = Math.round(S.wave.y + Math.sin(a) * r); if (x > 0 && y > 0 && x < MW && y < MH && !solidT(x, y)) rectF(pal[2], x * TS + 4, y * TS + 4, 8, 8); } }   // the shockwave
    S.pillars.forEach(q => { const x = q.x * TS + 8, y = q.y * TS + 8, live = S.act > 1 && !q.on; if (live) sq(x, y, on ? 20 : 17, pal[2]); else sq(x, y, 17, pal[1]); if (live && (c === me || G.coop)) beacon(x, y - 6); });
    if (S.act === 3) { const x = S.exit.x * TS + 8, y = S.exit.y * TS + 8; sq(x, y, on ? 18 : 15, pal[2]); sq(x, y, on ? 24 : 21, pal[1]); Realms.ground(); Realms.gate(S.exit.x, S.exit.y, !!c && Math.hypot(c.x - x, c.y - y) < 40); beacon(x, y - 14); }
    const it = Seals.loose(); if (it) { sq(Math.round(it.x), Math.round(it.y), on ? 14 : 12, pal[2]); beacon(Math.round(it.x), Math.round(it.y)); } if (c) sq(Math.round(c.x), Math.round(c.y), 14, pal[on ? 2 : 1]);
  },
  // drawn among the warriors, but never over one: whoever turns the key stays in sight
  pillar(i) {
    const q = G.seals.pillars[i], pal = G.pal, x = q.x * TS + 8, y = q.y * TS + 8, live = G.seals.act > 1 && !q.on, on = Math.floor(G.time * 4) % 2;
    rectF(pal[0], x - 10, y - 11, 20, 20); rectF(pal[1], x - 9, y + 4, 18, 4); rectF(pal[q.on || live ? 2 : 1], x - 7, y - 8, 14, 13); rectF(pal[1], x - 9, y - 10, 18, 3); rectF(pal[0], x - 4, y - 6, 8, 10);
    if (q.on) rectF(pal[on || Realms.still() ? 2 : 1], x - 2, y - 5, 4, 8); else { rectF(pal[live ? 2 : 1], x - 2, y - 5, 4, 4); rectF(pal[live ? 2 : 1], x - 1, y - 2, 2, 5); }   // the keyhole; light pours out of a broken one
    Realms.emblem(i, x, y); if (q.on) Realms.loose(q, x, y);
  },
  // the hunted wear a pointed mark, the same for all; only a shining one is different
  mark(e, Y) { const pal = G.pal, x = Math.round(e.x), y = Math.round(Y) - 10 + Math.floor(G.time * 3) % 2; for (let k = 0; k < 6; k++) rectF(pal[0], x - 7 + k, y - 1 + k, 14 - k * 2, 3); for (let k = 0; k < 5; k++) rectF(pal[2], x - 5 + k, y + k, 10 - k * 2, 1); if (e.shine && Math.floor(G.time * 5) % 2) { const r = 16; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + G.time * 2; rectF(pal[2], x + Math.cos(a) * r - 1, e.y + Math.sin(a) * r - 1, 3, 3); } } },
  // the world's own seal, three times: dark, waiting, broken
  gems(x, y) { G.seals.pillars.forEach((q, i) => { ctx.drawImage(Spr.get('emblem', G.pal, { w: G.worldIdx, s: q.on ? 2 : 0, f: 0 }), x + i * 20, y - 2); if (q.on) rectF(G.pal[2], x + i * 20 + 1, y + 14, 14, 1); }); },
  hud(me) { const pal = G.pal, s = Seals.line(me), g = G.seals.act === 2 ? 68 : 0, w = textW(s, 2) + 12 + g, x = (VW - w) / 2; rectF(pal[0], x, HUDH, w, 19); T2(s, x + 6, HUDH + 3, 2, 2, pal); if (g) Seals.gems(x + w - 64, HUDH + 3); }
};
