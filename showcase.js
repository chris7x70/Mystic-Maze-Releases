'use strict';
// ===== Warrior Select: the arcade showcase. Up to four players, each with a controller of their own =====
// Player 1 is the keyboard, touch and first controller. Another controller joins with START ("a new challenger").

// ---------- ratings, worked out from the numbers the warriors really fight with ----------
// Each is set against the other fifteen: 3 is the lowest of the sixteen, 10 the highest. Every warrior has the same
// health, mana and guard, so the differences come from their attacks, their speed and their kind of defense.
const RATE_NAMES = ['POWER', 'SPEED', 'DEFENSE', 'MAGIC'];
let RATINGS = null;
function ratings() {
  if (RATINGS) return RATINGS;
  const reach = a => 1 + .04 * Math.min(a.r, 10), dps = a => a.d / (a.cd + (a.ch || 0));
  const spread = a => 1 + (a.lanes ? (a.lanes - 1) * .25 : 0) + (a.dirs ? .5 : 0) + (a.rad || a.g === 'burst' || a.g === 'field' ? .3 : 0) + (a.pierce ? .15 : 0) + (a.count ? (a.count - 1) * .3 : 0) + (a.st ? .25 : 0);
  const DODGES = { bone: 3, ice: 1.8, bark: 1.2, smoke: 1.4, wind: 1.2 };   // blows one use of a defense that is not held turns aside
  const raw = KITS.map((k, i) => {
    const D = DEFENSES[i];
    return [(dps(k.normal) * reach(k.normal) + dps(k.charged) * reach(k.charged)) / 2 + k.charged.d * .3,
      k.speed + .35 * Math.min(3, 1 / k.normal.cd),
      D.hold ? D.red * 100 / D.hit + (D.all ? 2 : 0) + (D.noKb ? 1.5 : 0) : 100 / D.cost * (DODGES[D.k] || 1),   // blows stopped by a full guard bar
      (k.magic.d * spread(k.magic) * 20 / k.magic.mp + k.cmagic.d * spread(k.cmagic) * 40 / k.cmagic.mp) / 2 + (k.magic.r + k.cmagic.r) * .8];
  });
  const lo = [0, 1, 2, 3].map(j => Math.min(...raw.map(r => r[j]))), hi = [0, 1, 2, 3].map(j => Math.max(...raw.map(r => r[j])));
  return RATINGS = raw.map(r => r.map((v, j) => Math.round(3 + 7 * (v - lo[j]) / (hi[j] - lo[j] || 1))));
}

// ---------- couch play: the extra controllers in a match ----------
const Couch = {
  // hand the chosen warriors to their controllers once a match has been set up
  seat(list, war) {
    list.forEach((h, k) => { const q = war ? G.players.find(p => p.pn && p.slot === h.seat) : G.players[k]; if (!q) return; q.ai = false; q.seat = h.seat; });
    if (list.length > 1) { if (U.zoomWas === undefined) U.zoomWas = U.zoom; U.zoom = 0; }   // everybody on one screen: the whole maze
  },
  restore() { if (U.zoomWas !== undefined) { U.zoom = U.zoomWas; U.zoomWas = undefined; } },
  control(p) {
    const s = Input.seat(p.seat);
    if (!s || !s.on) { announce('P' + (p.id + 1) + ' UNPLUGGED: CPU TAKES OVER', 2.5); p.ai = true; p.seat = 0; return { mx: 0, my: 0, attack: false, spec: false, block: false, alt: false, swap: 0, interact: false }; }
    if (G.teams && !G.stage && (s.pressed('orup') || s.pressed('ordn'))) Teams.command(p, s.pressed('orup') ? -1 : 1);
    const [mx, my] = s.vec();
    return { mx, my, attack: s.down('attack'), block: s.down('block'), swap: s.pressed('nextw') ? 1 : s.pressed('prevw') ? -1 : 0, spec: s.down('swap'), alt: s.down('alt'), interact: s.pressed('interact'), use: s.down('interact'), tgt: s.down('tgt'), lockt: s.pressed('lockt') };
  }
};
{
  const first = humanControl;
  humanControl = function () { return this && this.seat ? Couch.control(this) : first.call(this); };
  const update = updatePlayer;
  updatePlayer = (p, dt) => {   // player 1's controller never buzzes for someone else
    if (!p.seat || typeof LAN === 'undefined') return update(p, dt);
    const was = LAN.muteRumble; LAN.muteRumble = true; try { update(p, dt); } finally { LAN.muteRumble = was; }
  };
}

// ---------- the screen ----------
// Drawn the way the game itself is drawn: its 16x16 sprites blown up square by square, the world's three colours,
// and the player's own colour in the middle one, as in a match.
const Showcase = (() => {
  let S = null;
  // what drifts through each warrior's room, and which way
  const DRIFT = ['embers', 'leaves', 'runes', 'motes', 'rubble', 'motes', 'wisps', 'bubbles', 'leaves', 'coins', 'snow', 'fire', 'motes', 'sparks', 'runes', 'fire'];
  const SOUND = ['block', 'swing', 'ice', 'swing', 'block', 'block', 'ice', 'pick', 'pick', 'swing', 'ice', 'rush', 'swing', 'block', 'pick', 'rush'];
  const colour = i => U.pcolors === false ? WORLDS[U.world].pal[1] : PCOL[i];
  const txt = (s, x, y, col, k, align) => { T2(s, x + Math.max(1, k - 1), y + Math.max(1, k - 1), WORLDS[U.world].pal[0], k, null, align); return T2(s, x, y, col, k, null, align); };
  const fitTxt = (s, x, y, col, k, width, align) => { while (k > 1 && textW(s, k) > width) k--; return txt(s, x, y, col, k, align); };
  const taken = (cls, but) => S.P.some(p => p !== but && p.ready && p.cls === cls);

  // keep: the players who were here a moment ago, coming back from the mode screen
  function open(keep) { Couch.restore(); U.couch = null; S = { P: (keep || [{ seat: 0, cls: U.sel, cos: U.cos }]).map(p => ({ seat: p.seat, cls: p.cls, cos: p.cos, ready: false, fx: 0 })), count: 0, hail: 0, t: 0 }; }
  function leave() { S = null; U.screen = U.selFrom || 'title'; sfx('menu'); }
  function go() {
    const list = S.P.map(p => ({ seat: p.seat, cls: p.cls, cos: p.cos })); U.sel = list[0].cls; U.cos = list[0].cos;
    U.couch = list.length > 1 ? list : null; U.lineup = list; S = null; quickStore(); ModeSelect.open(); U.screen = 'quick'; sfx('ok');
  }
  function pick(p, cls) { if (p.cls === cls) return; p.cls = cls; p.ready = false; p.fx = 0; if (!p.seat) U.sel = cls; sfx('menu'); }
  function dress(p, by) { p.cos = (p.cos + by + 4) % 4; if (!p.seat) U.cos = p.cos; sfx('menu'); }
  function random(p) { const free = [...Array(16).keys()].filter(c => c !== p.cls && !taken(c, p)); pick(p, free[mrand.int(0, free.length - 1)]); }
  function confirm(p) {
    if (p.ready) { if (S.count) go(); return; }   // pressed again: start at once
    if (taken(p.cls, p)) return sfx('hurt');
    p.ready = true; p.fx = .7; sfx('ok'); sfx(SOUND[p.cls]);
  }
  function join(n) {
    if (S.P.length >= 4) return;
    const used = new Set(S.P.map(p => p.cls)); let cls = [11, 10, 9, 5, 0, 2].find(c => !used.has(c)); if (cls === undefined) cls = 0;
    S.P.push({ seat: n, cls, cos: 0, ready: false, fx: 0 }); S.count = 0; S.hail = 1.8; sfx('stir'); sfx('rush');
  }

  // one player's buttons, whichever controller they come from
  function play(p, I) {
    const k = p.cls, col = k % 8, row = k >> 3;
    if (!p.ready) {
      if (I.pressed('left')) pick(p, row * 8 + (col + 7) % 8);
      if (I.pressed('right')) pick(p, row * 8 + (col + 1) % 8);
      if (I.pressed('up') || I.pressed('down')) pick(p, (k + 8) % 16);
      if (I.pressed('swap') || I.pressed('prevw')) dress(p, 1);
      if (I.pressed('interact')) random(p);
    }
    if (I.pressed('block') || I.pressed('select')) {
      if (p.ready) { p.ready = false; S.count = 0; sfx('menu'); }
      else if (!p.seat) leave();
      else { S.P.splice(S.P.indexOf(p), 1); sfx('menu'); }
      return;
    }
    if (I.pressed('attack') || p.ready && I.pressed('start') || !p.seat && I.pressed('start')) confirm(p);
  }

  function update(dt) {
    if (!S) open();
    S.t += dt; S.hail = Math.max(0, S.hail - dt); for (const p of S.P) p.fx = Math.max(0, p.fx - dt);
    for (const p of S.P.slice()) {
      if (!S) return;
      const I = p.seat ? Input.seat(p.seat) : Input;
      if (p.seat && !I.on) { S.P.splice(S.P.indexOf(p), 1); continue; }
      play(p, I);
    }
    if (!S) return;
    for (let n = 1; n <= 3; n++) { const I = Input.seat(n); if (I.on && !S.P.some(p => p.seat === n) && (I.pressed('start') || I.pressed('attack')) && !I.same()) join(n); }   // the same pad reporting twice is not a challenger
    if (S.P.every(p => p.ready)) { S.count = S.count || (S.P.length > 1 ? 2.4 : .9); if ((S.count -= dt) <= 0) go(); } else S.count = 0;
  }

  // ---------- drawing ----------
  // a room of the maze itself: its bricks, its floor, its torches
  function place(cls, x, y, w, h, t) {
    const s = shades(U.world), pal = s.pal, floor = y + h - 64, k = 48;
    rectF(pal[0], x, y, w, h);
    ctx.globalAlpha = .22; for (let i = 0; i * k < w; i++) for (let j = 0; y + j * k < floor; j++) ctx.drawImage(Spr.get('wall', pal), x + i * k, y + j * k, k, k); ctx.globalAlpha = 1;
    ctx.globalAlpha = .7; for (let i = 0; i * k < w; i++) ctx.drawImage(Spr.get('floor', pal, { v: (i + cls) % 4 }), x + i * k, floor, k, k); ctx.globalAlpha = 1;
    rectF(pal[1], x, floor, w, 4);
    const kind = DRIFT[cls], down = kind === 'leaves' || kind === 'snow' || kind === 'rubble' || kind === 'coins', n = Math.round(w / 16);
    for (let i = 0; i < n; i++) {   // square by square, on a coarse grid
      const sp = 14 + hash(i + 9) * (kind === 'sparks' ? 80 : 30), p = (hash(i + 77) * h + t * sp) % h;
      const X = x + Math.floor((hash(i + cls * 31) * w + Math.sin(t + i) * 12 + w) % w / 4) * 4, Y = Math.floor((down ? y + p : y + h - p) / 4) * 4, c = i % 3 ? pal[1] : pal[2];
      if (kind === 'runes') { rectF(c, X, Y, 4, 12); rectF(c, X - 4, Y + 4, 12, 4); }
      else if (kind === 'bubbles') { rectF(c, X, Y, 12, 4); rectF(c, X, Y + 8, 12, 4); rectF(c, X, Y + 4, 4, 4); rectF(c, X + 8, Y + 4, 4, 4); }
      else if (kind === 'leaves') rectF(c, X, Y, 8, 4);
      else if (kind === 'sparks') rectF(c, X, Y, 4, 12);
      else rectF(c, X, Y, i % 4 ? 4 : 8, i % 4 ? 4 : 8);
    }
    if (kind === 'fire') for (let i = 0; i * 16 < w; i++) { const hgt = 8 + 4 * Math.floor((1 + Math.sin(t * 7 + i * 1.9)) * 3.5 * (.4 + hash(i))); rectF(pal[1], x + i * 16, y + h - hgt, 12, hgt); rectF(pal[2], x + i * 16 + 4, y + h - hgt / 2, 4, hgt / 2); }
    torch(x + 16, y + 96, s, cls); torch(x + w - 16, y + 96, s, cls + 1);
  }
  function meter(label, v, x, y, k, seg) {
    const s = shades(U.world); txt(label, x, y, s.dim, k); const bx = x + textW('DEFENSE', k) + 8, hgt = 7 * k;
    for (let i = 0; i < 10; i++) rectF(i < v ? s.l : s.stone, bx + i * seg, y, seg - 3, hgt);
  }
  const guardName = c => DISP.runes !== 0 ? DEFENSES[c].n : KITS[c].def.n;
  // the game's own sprite, very large. It marches in place; choosing it, it spins round and throws off squares
  function figure(p, x, y, size) {
    const i = S.P.indexOf(p), s = shades(U.world), flash = p.fx > 0, dir = flash ? [2, 1, 0, 3][Math.floor(p.fx * 14) % 4] : 2;
    const px = size / 16; rectF(s.pal[0], x + 3 * px, y + size - px / 2, 10 * px, px);
    warrior(U.world, p.cls, p.cos, x + size / 2, y, size, colour(i), dir);
    const w = Math.max(48, size / 2.5 | 0), up = p.ready ? 8 : Math.floor(S.t * 2.5) % 2 * 4;   // the weapon they start with
    ctx.drawImage(Spr.get('wicon', [s.pal[0], colour(i), s.pal[2]], { w: CLASSES[p.cls].start[0] }), Math.round(x + size - w * .7), Math.round(y + size - w - up), w, w);
    if (flash) { const t = 1 - p.fx / .7; for (let j = 0; j < 12; j++) { const a = j / 12 * Math.PI * 2, r = 30 + t * size * .7; rectF(j % 2 ? colour(i) : s.pal[2], Math.round((x + size / 2 + Math.cos(a) * r) / 8) * 8, Math.round((y + size / 2 + Math.sin(a) * r) / 8) * 8, 8, 8); } }
  }
  function readyMark(p, x, y, w) {
    if (!p.ready && taken(p.cls, p)) { const s = shades(U.world); plate(x + w / 2 - 60, y, 120, 26, s.stone, s.pal[0]); txt('TAKEN', x + w / 2, y + 6, s.dim, 2, 'c'); return true; }
    if (!p.ready) return false; const col = PCOL[S.P.indexOf(p)];
    const s = shades(U.world); plate(x + w / 2 - 60, y, 120, 26, s.l, col); txt('READY', x + w / 2, y + 6, s.l, 2, 'c'); return true;
  }
  function costumeLine(p, x, y, w) {
    const name = COSTUMES[p.cls][p.cos], s = shades(U.world);
    fitTxt('< ' + name + ' >', x + w / 2, y, s.l, 2, w - 8, 'c'); for (let i = 0; i < 4; i++) rectF(i === p.cos ? s.l : s.stone, x + w / 2 - 26 + i * 14, y + 18, 8, 5);
    hit(x, y - 6, w, 34, () => dress(p, 1));
  }
  function card(p, x, w, n) {
    const i = S.P.indexOf(p), col = PCOL[i], Y = 42, H = 292, cl = CLASSES[p.cls], R = ratings()[p.cls], s = shades(U.world);
    const shade = (a, b, c, d) => { ctx.globalAlpha = .86; rectF(s.pal[0], a, b, c, d); ctx.globalAlpha = 1; };
    ctx.save(); ctx.beginPath(); ctx.rect(x, Y, w, H); ctx.clip(); place(p.cls, x, Y, w, H, S.t + i * 3);
    if (n === 1) {
      figure(p, x + 28, Y + 44, 192);
      const tx = x + 258, tw = w - 266, mid = tx + tw / 2;
      shade(tx - 10, Y + 8, tw + 14, H - 16);
      fitTxt(cl.name, mid, Y + 18, s.l, 3, tw, 'c'); fitTxt(KITS[p.cls].form, mid, Y + 44, s.gold, 2, tw, 'c');
      R.forEach((v, j) => meter(RATE_NAMES[j], v, tx, Y + 70 + j * 22, 2, 13));
      [['WEAPON', KITS[p.cls].normal.n], ['MAGIC', KITS[p.cls].magic.n], ['GUARD', guardName(p.cls)]].forEach(([a, b], j) => { const y = Y + 164 + j * 22; txt(a, tx, y, s.dim, 2); fitTxt(b, tx + tw, y, s.l, 2, tw - 74, 'r'); });
      if (!readyMark(p, tx, Y + 242, tw)) costumeLine(p, tx, Y + 244, tw);
      txt('P1', x + 12, Y + 10, col, 3);
    } else if (n === 2) {
      figure(p, x + 8, Y + 62, 160);
      shade(x + 48, Y + 5, w - 56, 30); fitTxt(cl.name, x + w / 2 + 14, Y + 10, s.l, 3, w - 80, 'c'); txt('P' + (i + 1), x + 10, Y + 10, col, 3);
      const tx = x + 188, tw = w - 194;
      shade(tx - 6, Y + 44, tw + 8, 164); shade(x + 8, Y + 238, w - 16, 42);
      R.forEach((v, j) => meter(RATE_NAMES[j], v, tx, Y + 54 + j * 20, 1, 12));
      [KITS[p.cls].normal.n, KITS[p.cls].magic.n, guardName(p.cls)].forEach((b, j) => fitTxt(b, tx, Y + 142 + j * 20, j === 2 ? s.gold : s.l, 2, tw, 'l'));
      if (!readyMark(p, x, Y + 244, w)) costumeLine(p, x, Y + 244, w);
    } else {
      figure(p, x + Math.round(w / 2 - 80), Y + 40, 160);
      shade(x + 4, Y + 4, w - 8, 24);
      fitTxt('P' + (i + 1) + ' ' + cl.name, x + w / 2, Y + 8, col, 2, w - 8, 'c');
      shade(x + 4, Y + 212, w - 8, 76);
      R.forEach((v, j) => { const mx = x + 8 + (j % 2) * ((w - 8) / 2), my = Y + 218 + (j >> 1) * 22; txt(['POW', 'SPD', 'DEF', 'MAG'][j], mx, my, s.dim, 1); txt(String(v), mx + 26, my - 3, v > 7 ? s.l : s.gold, 2); });
      if (!readyMark(p, x, Y + 262, w)) costumeLine(p, x, Y + 264, w);
    }
    ctx.restore();
    rectF(col, x, Y, w, 3); rectF(col, x, Y + H - 3, w, 3); rectF(col, x, Y, 3, H); rectF(col, x + w - 3, Y, 3, H);
  }
  function joinPanel(x, w) {
    const Y = 42, H = 292, s = shades(U.world);
    panel(x, Y, w, H, s);
    txt('PLAYER 2', x + w / 2, Y + 30, PCOL[1], 3, 'c');
    ctx.globalAlpha = .35; warrior(U.world, (Math.floor(S.t / 1.5) + 8) % 16, 0, x + w / 2, Y + 68, 96, s.pal[1]); ctx.globalAlpha = 1;
    if (Math.floor(S.t * 2) % 2) txt('PRESS START', x + w / 2, Y + 184, s.l, 3, 'c');
    txt('TO JOIN', x + w / 2, Y + 214, s.l, 2, 'c'); txt('ON A SECOND', x + w / 2, Y + 244, s.dim, 2, 'c'); txt('CONTROLLER', x + w / 2, Y + 264, s.dim, 2, 'c');
  }
  function grid() {
    for (let c = 0; c < 16; c++) {
      const x = 36 + (c % 8) * 88, y = 342 + (c >> 3) * 84, here = S.P.filter(p => p.cls === c), lock = S.P.find(p => p.ready && p.cls === c);
      const s = shades(U.world), lead = lock || here[0];
      rectF(s.pal[0], x - 2, y - 2, 84, 84); plate(x, y, 80, 80, here.length ? s.l : s.stone, here.length ? s.red : s.lo);
      warrior(U.world, c, lead ? lead.cos : 0, x + 40, y + 5, 64, lead ? colour(S.P.indexOf(lead)) : s.pal[1]);
      fitTxt(CLASSES[c].name, x + 40, y + 70, here.length ? s.l : s.dim, 1, 76, 'c');
      here.forEach((p, k) => {
        const i = S.P.indexOf(p), col = PCOL[i], d = k * 4, t = p.ready ? 4 : 3, a = p.ready ? 1 : .7 + .3 * Math.sin(S.t * 7);
        ctx.globalAlpha = a; rectF(col, x - 2 + d, y - 2 + d, 84 - d * 2, t); rectF(col, x - 2 + d, y + 82 - t - d, 84 - d * 2, t); rectF(col, x - 2 + d, y - 2 + d, t, 84 - d * 2); rectF(col, x + 82 - t - d, y - 2 + d, t, 84 - d * 2); ctx.globalAlpha = 1;
        const bx = i % 2 ? x + 62 : x - 2, by = i > 1 ? y + 48 : y - 2; rectF(col, bx, by, 20, 16); T2(String(i + 1), bx + 10, by + 2, WORLDS[U.world].pal[0], 2, null, 'c');
      });
      if (lock && here.length === 1 && S.P.length > 1) { ctx.globalAlpha = .35; rectF(PCOL[S.P.indexOf(lock)], x + 4, y + 4, 72, 66); ctx.globalAlpha = 1; }
      hit(x, y, 80, 80, () => { const p = S.P[0]; if (p.cls === c) confirm(p); else { p.ready = false; pick(p, c); } });
    }
  }
  function draw() {
    if (!S) open();
    const n = S.P.length, s = shades(U.world);
    ctx.drawImage(backdrop(U.world), 0, 0);
    banner('SELECT YOUR WARRIOR', 0, s, 3);
    hit(0, 0, 130, 40, () => { if (S.P[0].ready) { S.P[0].ready = false; S.count = 0; } else leave(); }); txt('< BACK', 10, 14, s.l, 2);
    hit(VW - 140, 0, 140, 40, () => random(S.P[0])); txt('RANDOM', VW - 10, 14, s.l, 2, 'r');
    if (n === 1) { card(S.P[0], 8, 500, 1); joinPanel(512, 248); }
    else {
      const order = n === 3 ? [0, 2, 1] : [...Array(n).keys()], w = Math.floor((VW - 8 - (n + 1) * 0) / n) - 4;   // player 2 keeps the right; a third takes the middle
      order.forEach((i, k) => card(S.P[i], 6 + k * (w + 4), w, n));
      if (n === 2) {   // the two sides meet in the middle
        for (let i = 0; i < 18; i++) { const y = 46 + (i * 47 + S.t * (30 + i * 3)) % 284, dx = Math.sin(S.t * 3 + i) * 14; rectF(colour(i % 2), Math.round((VW / 2 - 4 + dx) / 4) * 4, Math.round(y / 4) * 4, 8, 8); }
      }
    }
    grid();
    hints(n > 1 ? 'A: LOCK IN   B: BACK   X: COSTUME   Y: RANDOM' : 'A: CONFIRM   B: BACK   X: COSTUME   Y: RANDOM', s, 522);
    if (S.hail > 0) {
      const t = 1.8 - S.hail;
      if (t < .5) { ctx.globalAlpha = 1 - t * 2; let x = VW / 2; for (let y = 0; y < VH; y += 24) { const nx = VW / 2 + (hash(y + Math.floor(S.t * 20)) - .5) * 90; rectF(s.l, Math.min(x, nx), y, Math.abs(nx - x) + 8, 8); rectF(s.l, nx, y, 8, 26); x = nx; } rectF(s.l, 0, 0, VW, VH); ctx.globalAlpha = 1; }
      plate(64, 150, VW - 128, 56, s.l, s.red); txt('A NEW CHALLENGER APPROACHES!', VW / 2, 168, s.l, 3, 'c');
    } else if (S.count > 0 && n > 1) { plate(VW / 2 - 100, 150, 200, 66, s.l, s.red); txt('GET READY', VW / 2, 160, s.l, 2, 'c'); txt(String(Math.ceil(S.count)), VW / 2, 186, s.l, 3, 'c'); }
  }
  return { open, update, draw, ratings, state: () => S };
})();
