'use strict';
// ===== What to do next: one short line for each warrior, and a pointer to where =====
// Only says what that warrior may know: never which Guardian holds the key, never the exact place of a Mystic Monster out of sight.
const GUIDE = { big: 5, again: 40, near: 4.5, low: 45 };
const Guide = {
  on: () => typeof DISP === 'undefined' || DISP.hints !== 0,
  st: {},
  closest(me, L) { let b = null, bd = 1e9; for (const q of L) if (q) { const d = Math.hypot(q[0] - me.x, q[1] - me.y); if (d < bd) { bd = d; b = q; } } return b; },
  tile: q => [q[0] * TS + 8, q[1] * TS + 8],
  item: (me, f) => Guide.closest(me, G.items.filter(f).map(i => [i.x, i.y])),
  // k: what the task is (a new k shows the big line again), t: the line, to: where, in pixels
  now(me) {
    if (!me || G.over || !me.alive || me.escaped || me.out || G.adv || G.online || G.lab) return null;
    const left = G.dur + G.bonusTime - G.time; if (left < GUIDE.low && Hour.on() && !(G.seals && G.seals.act === 3) && !(G.siege && G.siege.act === 3 && !G.siege.born)) { const h = Guide.item(me, i => i.type === 'hourglass'); if (h) return { k: 'hour', t: 'TIME IS SHORT: TAKE THE HOURGLASS', to: h }; }
    return G.royale ? Guide.royale(me) : G.siege ? Guide.siege(me) : G.seals ? Guide.seals(me) : G.rush ? Guide.rush(me) : G.hunt ? Guide.hunt(me) : G.jail ? Guide.jail(me) : G.brk ? Breakout.guide(me) : G.lms ? Stand.guide(me) : null;
  },
  siege(me) {
    const S = G.siege, L = Siege.left(), n = L.length, to = Guide.closest(me, L.map(e => [e.x, e.y]));
    if (S.rest) return { k: 'rest', t: 'HEAL UP: TWO GUARDIAN GATES ARE COMING', to: Guide.item(me, i => i.type === 'hourglass' || i.type === 'heart' && me.hp < me.maxhp) };
    if (S.act === 1) return { k: 'p' + n, t: n > 1 ? 'DESTROY THE PORTALS: ' + n + ' LEFT' : 'DESTROY THE LAST PORTAL', to }; if (S.act === 2) return { k: 'g' + n, t: n > 1 ? 'DESTROY THE GUARDIAN GATES: ' + n + ' LEFT' : 'DESTROY THE LAST GUARDIAN GATE', to };
    if (!S.born) return { k: 'breach', t: 'STAND BACK: THE BOSS IS COMING', to: null }; const e = G.enemies.find(m => m.boss && !m.decoy); return { k: 'boss', t: 'DEFEAT ' + BOSSES[G.worldIdx].name, to: e ? [e.x, e.y] : null };
  },
  royale(me) {
    const S = G.royale, at = l => Guide.closest(me, l.map(a => Guide.tile([a.x, a.y]))), sleep = Royale.asleep(), mine = S.altars.filter(a => ours(me, a)), rival = S.altars.filter(a => a.lord >= 0 && !ours(me, a)), hit = mine.filter(a => G.time - a.struck < 2.5);
    if (me.relic) return Royale.waking(me) ? { k: 'wake', t: 'STAY CLOSE: THE ALTAR AWAKENS', to: null } : sleep.length ? { k: 'carry', t: 'TAKE THE RELIC TO A SLEEPING ALTAR', to: at(sleep) } : { k: 'room', t: rival.length ? 'DESTROY A RIVAL ALTAR, THEN RAISE IT' : 'KEEP THE RELIC: ALL ALTARS ARE YOURS', to: at(rival) };
    if (hit.length) return { k: 'defend', t: 'YOUR ALTAR IS UNDER ATTACK: DEFEND IT', to: at(hit) }; if (mine.length === S.altars.length) return { k: 'total', t: 'TOTAL DOMINION: PROTECT YOUR ALTARS', to: null };
    const loose = Guide.item(me, i => i.type === 'artifact'), src = Guide.closest(me, G.W.chests.filter(c => c.kind === 'ancient' && !c.state).map(c => Guide.tile([c.x, c.y])).concat(G.enemies.filter(e => e.bears).map(e => [e.x, e.y])));
    if (sleep.length) return loose ? { k: 'take', t: 'TAKE THE RELIC', to: loose } : { k: 'find', t: 'FIND A RELIC: ANCIENT CHEST OR RELIC BEARER', to: src }; return { k: 'break', t: 'DESTROY A RIVAL ALTAR', to: at(rival) };
  },
  seals(me) {
    const S = G.seals, c = Seals.carrier(), it = Seals.loose(), mine = c === me, exit = S.exit && Guide.tile([S.exit.x, S.exit.y]);
    if (it) return { k: 'loose', t: S.act === 1 ? 'TAKE THE MYSTIC KEY' : 'THE KEY HAS FALLEN: GRAB IT', to: [it.x, it.y] };
    if (S.act === 1) { const L = G.enemies.filter(e => e.sg), e = L.find(m => m.shine); return e ? { k: 'shine', t: 'DEFEAT THE SHINING GUARDIAN', to: [e.x, e.y] } : { k: 'hunt' + S.down, t: S.down ? 'NO KEY YET: DEFEAT ANOTHER GUARDIAN' : 'DEFEAT GUARDIANS: ONE HOLDS THE KEY', to: Guide.closest(me, L.map(m => [m.x, m.y])) }; }
    if (S.act === 2) {
      const n = Seals.left().length, to = Guide.closest(me, Seals.left().map(q => Guide.tile([q.x, q.y]))); if (mine) return Seals.near(me) >= 0 ? { k: 'turn' + n, t: me.opening ? 'STAY CLOSE WHILE THE KEY TURNS' : 'PRESS USE TO BREAK THE SEAL', to } : { k: 'seal' + n, t: 'TAKE THE KEY TO A SEAL: ' + n + ' LEFT', to };
      if (G.coop) return { k: 'guard' + n, t: 'PROTECT THE KEY: ' + n + (n > 1 ? ' SEALS LEFT' : ' SEAL LEFT'), to }; return { k: 'chase' + (c ? c.id : ''), t: c ? 'STOP ' + PNAME(c) + ' AND TAKE THE KEY' : 'FIND THE KEY', to: S.echo };
    }
    if (mine) return Math.hypot(exit[0] - me.x, exit[1] - me.y) < 24 ? { k: 'stand', t: 'STAND STILL IN THE GATE', to: exit } : { k: 'gate', t: 'ESCAPE: RUN TO THE GATE', to: exit };
    return G.coop ? { k: 'gate', t: 'GET THE KEY TO THE GATE', to: exit } : { k: 'stop' + (c ? c.id : ''), t: c ? 'STOP ' + PNAME(c) + ' BEFORE THE GATE' : 'GET TO THE GATE', to: exit };
  },
  rush(me) {
    const R = G.rush, left = Vaults.left(), bank = Guide.closest(me, R.banks.map(Guide.tile)), V = R.vaults, at = f => Guide.closest(me, V.filter(f).map(v => Guide.tile([v.cx, v.cy])));
    if (me.pouch > 0 && left < RUSH.warn) return { k: 'last', t: 'TIME IS SHORT: BANK YOUR TREASURE', to: bank }; if (me.pouch >= 600) return { k: 'bank', t: 'YOUR BAG IS FULL OF GOLD: BANK IT', to: bank }; if (G.stage && R.met) return { k: 'met', t: 'GOAL MET: KEEP LOOTING, OR FINISH IN THE MENU', to: null };
    if (V.some(v => v.ready && !v.looted)) return { k: 'chest', t: 'OPEN THE VAULT CHEST WITH USE', to: at(v => v.ready && !v.looted) }; if (me.key === 'vault') return { k: 'key', t: 'USE YOUR KEY ON A LOCKED VAULT', to: Guide.closest(me, V.filter(v => !v.open).flatMap(v => v.doors.map(Guide.tile))) };
    if (V.some(v => v.open && !v.ready)) return { k: 'guards', t: 'DEFEAT THE GUARDS IN THE OPEN VAULT', to: at(v => v.open && !v.ready) }; const it = Guide.item(me, i => i.type === 'key' && i.k === 'vault'); if (it) return { k: 'take', t: 'TAKE THE VAULT KEY', to: it };
    if (me.pouch >= 250) return { k: 'some', t: 'BANK YOUR GOLD BEFORE YOU FALL', to: bank }; const gold = () => Guide.item(me, i => ['gold', 'gem', 'pile', 'bag'].includes(i.type));
    if (!V.some(v => !v.open)) return { k: 'rest', t: 'ALL VAULTS ARE EMPTY: GATHER GOLD AND BANK IT', to: gold() }; if (G.time < RUSH.keyAt * Math.min(1, G.dur / 300)) return { k: 'start', t: 'GATHER WEAPONS AND GOLD: KEYS APPEAR SOON', to: gold() };
    return { k: 'find', t: 'FIND A KEY: OPEN CHESTS, HUNT ELITES', to: R.hint || Guide.closest(me, G.W.chests.filter(c => c.state === 0).map(c => Guide.tile([c.x, c.y])).concat(G.enemies.filter(e => e.elite && e.vg === undefined).map(e => [e.x, e.y]))) };
  },
  hunt(me) {
    const H = G.hunt, L = G.enemies.filter(e => e.my !== undefined), d = e => Math.hypot(e.x - me.x, e.y - me.y), near = L.filter(e => d(e) < 9 * TS).sort((a, b) => d(a) - d(b)), weak = near.find(Hunter.ready), have = me.xtal > 0, crystal = () => Guide.item(me, i => i.type === 'mcrystal');
    if (weak) return have ? { k: 'throw', t: 'IT IS WEAK: HOLD USE, LET GO TO THROW', to: [weak.x, weak.y] } : { k: 'empty', t: 'IT IS WEAK: FIND AN EMPTY CRYSTAL', to: crystal() };
    if (!have) return { k: 'pick', t: 'PICK UP AN EMPTY CRYSTAL', to: crystal() }; if (near.length) return { k: 'weaken', t: 'WEAKEN IT TO HALF. DO NOT KILL IT', to: [near[0].x, near[0].y] };
    if (H.legend) return { k: 'legend', t: 'LEGENDARY MONSTER IN THE ' + SECTOR[H.legend.sec], to: null }; if (G.stage && H.met) return { k: 'met', t: 'HUNT ON, OR FINISH IN THE MENU', to: null };
    const far = L.sort((a, b) => d(a) - d(b))[0]; return far ? { k: 'track', t: 'TRACK A MYSTIC MONSTER: LOOK ' + SECTOR[Hunter.sector(far.ttx, far.tty)], to: null } : { k: 'fight', t: 'FIGHT FOR BOUNTY UNTIL A MYSTIC ARRIVES', to: null };
  },
  jail(me) {
    const J = G.jail, r = J.run >= 0 ? G.players[J.run] : null, gate = J.exit && Guide.tile([J.exit.x, J.exit.y]), cells = () => Guide.closest(me, J.cells.filter(c => !c.open).map(c => [(c.x + c.w / 2) * TS, c.y * TS + 24])), n = Jail.have(me);
    if (n >= JAIL.need) return { k: 'gate', t: J.exit && J.exit.t > 0 ? 'LEAD THEM TO THE GATE: IT OPENS SOON' : 'LEAD THEM OUT THROUGH THE GATE', to: gate }; if (r && r !== me && !G.coop) return { k: 'stop' + r.id, t: 'STOP ' + PNAME(r) + ' AND TAKE THE PRISONERS', to: [r.x, r.y] };
    const lost = J.men.filter(m => m.st === 2); if (lost.length) return { k: 'lead', t: 'TOUCH THE LOST PRISONERS TO LEAD THEM', to: Guide.closest(me, lost.map(m => [m.x, m.y])) }; if (me.key === 'jail') return { k: 'cell', t: 'USE YOUR KEY ON A PRISON CELL', to: cells() };
    if (!Jail.shut()) return G.coop ? { k: 'join', t: 'BRING THE PRISONERS TO THE GATE', to: gate } : { k: 'steal', t: 'TAKE PRISONERS FROM A RIVAL', to: null };
    const it = Guide.item(me, i => i.type === 'key' && i.k === 'jail'); return { k: 'find', t: it ? 'TAKE THE PRISON KEY' : 'FIND A KEY: CHESTS, GUARDS, MONSTERS', to: it };
  },

  // ---------- the line under the mode's own bar: large when the task changes, small afterwards ----------
  watch(me, g) { const id = me.id; let S = Guide.st[id]; if (!S || S.g !== G) S = Guide.st[id] = { g: G, k: null, n: {}, t: 0, at: G.time, last: G.time }; const dt = clamp(G.time - S.last, 0, .2); S.last = G.time; if (S.k !== g.k) { S.k = g.k; const n = S.n[g.k] = (S.n[g.k] || 0) + 1; S.t = n < 3 ? GUIDE.big : 1.5; S.at = G.time; } else if (S.t <= 0 && G.time - S.at > GUIDE.again) { S.t = GUIDE.big * .7; S.at = G.time; } if (!G.banner) S.t = Math.max(0, S.t - dt); return S; },   // an announcement goes first: the line waits for it. A task met for the third time is only flashed
  hud(y, w) {
    if (!Guide.on()) return; const me = G.players[G.follow !== undefined ? G.follow : G.me || 0], g = Guide.now(me); if (!g) return; const S = Guide.watch(me, g); if (G.banner) return; const pal = G.pal, n = G.hunt && G.hunt.note; if (n && (n.p === me.id || G.stage) && G.time - n.at < HUNT.note) return;
    if (S.t > 0) { const k = textW(g.t, 2) + 30 <= w ? 2 : 1, W = textW(g.t, k) + 24, x = Math.round((VW - W) / 2), on = Realms.still() || Math.floor(G.time * 3) % 2; rectF(pal[0], x - 1, y - 1, W + 2, 24); rectF(pal[on ? 2 : 1], x, y, W, 22); rectF(pal[0], x + 2, y + 2, W - 4, 18); T2(g.t, VW / 2, y + (k > 1 ? 4 : 7), 2, k, pal, 'c'); }
    else { const W = textW(g.t, 1) + 10; rectF(pal[0], Math.round((VW - W) / 2), y, W, 11); T2(g.t, VW / 2, y + 2, 2, 1, pal, 'c'); }
  },
  // a small arrow beside the warrior, pointing at the task. Not when it is close enough to see
  point() {
    if (!Guide.on()) return; const me = G.players[G.follow !== undefined ? G.follow : G.me || 0], g = Guide.now(me); if (!g || !g.to || me.ai && !G.auto && G.follow === undefined) return; const dx = g.to[0] - me.x, dy = g.to[1] - me.y, d = Math.hypot(dx, dy); if (d < GUIDE.near * TS) return;
    const S = Guide.st[me.id], k = S && S.t > 0 ? 1.25 : .9, pal = G.pal, c = dx / d, s = dy / d, r = 25 + (Realms.still() ? 0 : Math.sin(G.time * 5) * 2), X = Math.round(me.x + c * r), Y = Math.round(me.y - 3 + s * r), col = G.pcolors ? PCOL[me.id] : pal[2];
    for (const pass of [0, 1]) for (let y = -11; y <= 11; y++) for (let x = -11; x <= 11; x++) { const u = (x * c + y * s) / k, v = Math.abs(y * c - x * s) / k, o = pass ? 0 : 1.6; if (v <= (8 - u) * .45 + o && u >= -5 + Math.max(0, 4 - v) * .9 - o && u <= 8 + o) rectF(pass ? col : pal[0], X + x, Y + y, 1, 1); }   // a slim arrowhead with a notch
  }
};
