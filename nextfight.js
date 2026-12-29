'use strict';
// ===== After the match: tonight's score, and the next fight one press away =====
// The victory or defeat screen is left as it is. Pressing on from it comes here.
const NextFight = (() => {
  const ROWS = [['rematch', 'REMATCH', 'wicon'], ['world', 'NEXT WORLD', 'gate'], ['random', 'RANDOM BATTLE', 'rand'], ['mode', 'CHANGE MODE', 'key'], ['war', 'CHANGE WARRIORS', 'warrior'], ['menu', 'MAIN MENU', 'door']];
  let cur = 0, at = 0, last = null;
  const people = () => U.couch ? U.couch.length : 1;

  // one finished fight goes on tonight's board (called once, when its results appear)
  function count() {
    if (G.auto) return;
    const n = people(); let T = U.tally;
    if (!T || T.wins.length !== n) T = U.tally = { wins: Array(n).fill(0), cpu: 0, fights: 0 };
    const won = G.failed || G.lost ? [] : G.teams ? G.players.filter(p => G.teams[p.team].place === 1) : G.mode === 'survival' ? G.players.filter(p => p.alive) : [(G.ranking || [])[0]].filter(Boolean);
    let human = false;
    // with several people in a team match each carries their player number; a warrior without one is a computer, wherever they sit
    for (const p of won) { const i = p.pn ? p.pn - 1 : G.teams && U.couch ? n : p.id; if (i < n) { T.wins[i]++; human = true; } }
    if (!human && won.length) T.cpu++;
    T.fights++;
  }

  function open() {
    const v = Verdict.of(G); last = { mode: MODES.find(m => m.id === G.mode).name, world: G.worldIdx, sub: v.kind === 'win' ? 'VICTORY' : v.kind === 'lose' ? 'DEFEAT' : v.word };
    cur = 0; at = U.menuT; U.screen = 'next';
  }

  // the same warriors on the same sides, straight back in
  function again(world) {
    const old = U.series; U.world = world; U.holdWorld = true;
    startQuick(false, old && { roster: old.roster, sides: old.sides });
  }
  const act = {
    rematch: () => again(last.world),
    world: () => { QUICK.rnd = false; again((last.world + 1) % WORLDS.length); },
    random: () => { const i = mrand.int(0, MODES.length - 2); U.mode = i >= U.mode ? i + 1 : i; again(drawWorld()); },
    mode: () => { ModeSelect.open(); U.screen = 'quick'; },
    war: () => { Showcase.open(U.lineup); U.screen = 'select'; },
    menu: () => { U.screen = 'title'; U.series = null; U.tally = null; }
  };
  function pick(i) { cur = i; sfx('ok'); U.tseed = Math.floor(Math.random() * 99999) + 1; act[ROWS[i][0]](); }

  function update() {
    Couch.restore();
    if (U.menuT - at < .4) return;   // a button still being mashed from the fight does nothing
    const col = cur % 3, row = cur / 3 | 0; let n = cur;
    if (Input.pressed('left')) n = row * 3 + (col + 2) % 3;
    if (Input.pressed('right')) n = row * 3 + (col + 1) % 3;
    if (Input.pressed('up') || Input.pressed('down')) n = (cur + 3) % 6;
    if (n !== cur) { cur = n; sfx('menu'); return; }
    if (Input.pressed('attack') || Input.pressed('start')) return pick(cur);
    if (Input.pressed('block') || Input.pressed('select')) pick(3);
  }

  function icon(kind, x, y, s, on) {
    const pal = s.pal, f = on ? Math.floor(U.menuT * 4) % 2 : 0, img = (n, o, X, Y, w, h) => ctx.drawImage(Spr.get(n, pal, o), Math.round(X), Math.round(Y), w, h || w);
    if (kind === 'gate') ctx.drawImage(gateSprite((last.world + 1) % WORLDS.length, WORLDS[(last.world + 1) % WORLDS.length].pal, !!f), x + 8, y, 48, 56);
    else if (kind === 'wicon') { img('wicon', { w: 'sword' }, x, y, 56); ctx.save(); ctx.translate(x + 64, y); ctx.scale(-1, 1); ctx.drawImage(Spr.get('wicon', pal, { w: 'sword' }), 0, 0, 56, 56); ctx.restore(); }
    else if (kind === 'rand') T2('?', x + 32, y + 4 - f * 3, s.l, 7, pal, 'c');
    else if (kind === 'key') img('key', { k: 'mystic' }, x, y - 4, 64);
    else if (kind === 'warrior') { img('warrior', { cls: (U.sel + (on ? Math.floor(U.menuT * 3) : 1)) % 16, cos: 0, dir: 2, frame: f }, x + 4, y, 56); }
    else img('exit', { open: !!f }, x + 4, y, 56);
  }

  function draw() {
    const s = shades(U.world), T = U.tally || { wins: Array(people()).fill(0), cpu: 0, fights: 0 }, t = U.menuT;
    ctx.drawImage(backdrop(U.world), 0, 0);
    banner('WHAT NEXT?', 0, s, 3);
    plate(7, 46, 754, 244, s.stone, s.bg);
    const fit = (text, y, col, k) => { while (k > 1 && textW(text, k) > 736) k--; T2(text, VW / 2, y, col, k, s.pal, 'c'); };
    fit("TONIGHT'S SCORE   " + T.fights + (T.fights === 1 ? ' FIGHT' : ' FIGHTS'), 56, s.gold, 3);
    const side = T.wins.map((w, i) => ({ w, name: 'P' + (i + 1), i })); if (T.cpu || side.length === 1) side.push({ w: T.cpu, name: 'CPU', i: -1 });
    const best = Math.max(...side.map(q => q.w)), W = Math.min(220, Math.floor(730 / side.length)), x0 = VW / 2 - side.length * W / 2;
    side.forEach((q, k) => {
      const cx = x0 + k * W + W / 2, lead = best > 0 && q.w === best, col = q.i < 0 ? s.m : U.pcolors === false ? s.m : pcol(q.i);
      plate(cx - W / 2 + 4, 86, W - 8, 196, lead ? s.l : s.stone, s.lo);
      rectF(col, cx - W / 2 + 14, 92, W - 28, 6);
      if (q.i < 0) ctx.drawImage(Spr.get('brute', s.pal, { f: Math.floor(t * 3) % 2 }), cx - 40, 124, 80, 80);
      else { const h = U.lineup && U.lineup[q.i] || { cls: U.sel, cos: U.cos }; Verdict.warrior({ cls: h.cls, cos: h.cos, col }, cx, 126, 78, lead ? 'win' : 'place', t + k, lead); }
      T2(q.name, cx - W / 2 + 18, 222, s.l, 3, s.pal);
      T2(String(q.w), cx + W / 2 - 18, 216, lead ? s.gold : s.l, 6, s.pal, 'r');
      T2(q.w === 1 ? 'WIN' : 'WINS', cx - W / 2 + 18, 254, s.dim, 2, s.pal);
    });
    const sub = { rematch: last.mode, world: WORLDS[(last.world + 1) % WORLDS.length].name, random: 'ANY MODE, ANY WORLD', mode: 'KEEP YOUR WARRIORS', war: 'PICK AGAIN', menu: 'CALL IT A NIGHT' };
    ROWS.forEach(([k, label, ic], i) => {
      const x = 7 + (i % 3) * 252, y = 298 + (i / 3 | 0) * 108, on = cur === i;
      button(x, y, 250, 104, s, on, '');
      ctx.save(); if (!on) ctx.globalAlpha = .6; icon(ic, x + 93, y + 4, s, on); ctx.restore();
      let z = 2; while (z > 1 && textW(label, z) > 236) z--;
      T2(label, x + 125, y + 63, on ? s.l : s.dim, z, s.pal, 'c');
      let q = 2; while (q > 1 && textW(sub[k], q) > 236) q--;
      T2(sub[k], x + 125, y + (q > 1 ? 84 : 87), on ? s.gold : s.dim, q, s.pal, 'c');
      hit(x, y, 250, 104, () => pick(i));
    });
    hints('LAST FIGHT: ' + last.sub + '   A: CHOOSE   B: MODES', s, 522);
  }
  return { open, update, draw, count };
})();
