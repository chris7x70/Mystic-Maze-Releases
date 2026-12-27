'use strict';
// ===== The front of the cabinet: Lavajaw boot, the title, attract mode and the five-command main menu =====
// Every picture here is the game's own sprites and squares. The battle behind the title is a real match between
// four computer warriors, muted, never scored and never saved.
const BOOT = 5.6, ATTRACT = 20;
const Front = (() => {
  const D = { on: false, quiet: false, t: 0, idle: 0, show: -1, showT: 0, last: 0 };
  { const play = Sfx.play; Sfx.play = n => { if (!D.quiet) play(n); }; }
  const KEYS = ['up', 'down', 'left', 'right', 'attack', 'start', 'block', 'select', 'swap', 'interact'];
  const any = () => KEYS.some(k => Input.pressed(k));
  const booting = () => U.introT < BOOT;
  const boot = () => { U.introT = BOOT; U.gate = true; D.idle = 0; };

  // ---------- the demonstration match ----------
  function match() {
    if (!(G && G.demo)) D.prev = G;   // whatever was there before is put back when the title is left
    D.last = (D.last + 1 + mrand.int(0, WORLDS.length - 3)) % WORLDS.length;
    newGame({ auto: true, cls: mrand.int(0, 15), cos: 0, world: D.last, mode: mrand.pick(['last', 'key', 'rush', 'hunt']), pcolors: true, seed: 0, runes: true });
    G.demo = true; initLayer(); D.on = true; D.t = 0; D.cx = undefined;
  }
  function step(dt) {
    D.quiet = true;
    try { if (!D.on || !G || !G.demo || D.t > 45 || G.over) match(); D.t += dt; updateGame(dt); }
    catch (e) { D.on = false; }   // a fault in the demonstration must never hold up the menu
    finally { D.quiet = false; }
  }
  // anything that leaves the title throws the demonstration away
  function drop() { if (D.on) { D.on = false; if (G && G.demo) G = D.prev; D.prev = null; } D.idle = 0; D.show = -1; }

  // called for every step on the title screen. True: the main menu may read the buttons
  function update(dt) {
    if (booting()) {
      D.booted = false;
      if (any()) boot();
      return false;
    }
    if (D.booted === false) { D.booted = true; U.gate = true; }
    const pressed = any();
    D.idle = pressed ? 0 : D.idle + dt;
    if (D.show >= 0) {   // attract mode
      if (pressed) { D.show = -1; U.gate = true; D.idle = 0; sfx('menu'); return false; }
      D.showT += dt;
      if (D.showT > (D.show === 2 ? 8 : 14)) { D.show = (D.show + 1) % 3; D.showT = 0; if (D.show < 2) match(); }
      if (D.show < 2) step(dt);
      return false;
    }
    if (D.idle > ATTRACT) { D.show = 0; D.showT = 0; match(); return false; }
    if (U.gate || (U.menuCur.title || 0) === 0) step(dt);
    if (U.gate) { if (Input.pressed('attack') || Input.pressed('start')) { U.gate = false; sfx('stir'); } return false; }
    if ((U.menuCur.title || 0) === 0) {   // left and right choose what ARCADE means
      const h = Input.pressed('right') ? 1 : Input.pressed('left') ? -1 : 0;
      if (h) { arcade(h); return false; }
    }
    return true;
  }
  const ARC = [['FIGHT', 'PICK WARRIORS AND PLAY', () => quickPick()], ['MORE DEVICES', 'LOCAL ARCADE AND ONLINE', () => goScreen('play')], ['BOSS FIGHT', 'FACE ONE OF SEVENTEEN', () => openPage(bossMenuPage, () => { U.screen = 'title'; })]];
  function arcade(h) { U.arc = ((U.arc || 0) + h + ARC.length) % ARC.length; D.idle = 0; sfx('menu'); }

  // ---------- drawing ----------
  const img = (n, o, pal, x, y, s, flip) => { if (flip) { ctx.save(); ctx.translate(Math.round(x + s), Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(Spr.get(n, pal, o), 0, 0, s, s); ctx.restore(); } else ctx.drawImage(Spr.get(n, pal, o), Math.round(x), Math.round(y), s, s); };
  const veil = a => { ctx.globalAlpha = a; rectF('#000', 0, 0, VW, VH); ctx.globalAlpha = 1; };
  const man = (s, cls, x, y, size, dir, col, rate) => img('warrior', { cls, cos: 0, dir, frame: Math.floor(U.menuT * (rate || 4) + cls) % 2 }, [s.pal[0], col, s.pal[2]], x, y, size);
  // a close camera that stays with one fighter for a while, then cuts to another
  function camera() {
    const up = G.players.filter(p => p.alive && !p.escaped), p = up[Math.floor(D.t / 7) % (up.length || 1)] || G.players[0];
    const tx_ = clamp(p.x - VW / 4, 0, MW * TS - VW / 2), ty_ = clamp(p.y - VH / 4, 0, MH * TS - VH / 2);
    if (D.cx === undefined || Math.abs(tx_ - D.cx) + Math.abs(ty_ - D.cy) > 160) { D.cx = tx_; D.cy = ty_; } else { D.cx += (tx_ - D.cx) * .06; D.cy += (ty_ - D.cy) * .06; }
    return [Math.round(D.cx), Math.round(D.cy)];
  }
  // the demonstration, filling the screen
  function battle(dim) {
    if (D.on && G && G.demo) { rectF('#000', 0, 0, VW, VH); const [x, y] = camera(); drawField(2, x, y, 0, 0, VW, VH); }
    else ctx.drawImage(backdrop(U.world), 0, 0);
    if (dim) veil(dim);
  }
  function bigLogo(s, y) { logo(VW / 2 - 195, y, s); }

  function drawBoot(s) {
    const t = U.introT; rectF('#000', 0, 0, VW, VH);
    if (t < 2) {   // the company: blocky letters, lava running off them
      const a = clamp(t / .4, 0, 1) * clamp((2 - t) / .4, 0, 1); ctx.globalAlpha = a;
      T2('LAVAJAW', VW / 2, 186, s.l, 10, s.pal, 'c'); T2('GAMES', VW / 2, 274, s.gold, 6, s.pal, 'c');
      for (let i = 0; i < 22; i++) { const x = 180 + i * 19, h = 8 + (i * 37 % 5) * 8 * clamp(t - .3, 0, 1); rectF(s.m, x, 258 - 2, 8, Math.round(Math.min(h, 14))); if (i % 3 === 0) rectF(s.m, x, 330 + Math.round(((t * 60 + i * 23) % 90)), 8, 12); }
      ctx.globalAlpha = 1; return;
    }
    if (t < 2.5) return;   // darkness
    // the torch catches, the maze lights corridor by corridor from the middle
    const lit = clamp((t - 2.9) / 1.3, 0, 1), R = lit * 560;
    if (lit > 0) {
      const wall = Spr.get('wall', s.pal), floor = Spr.get('floor', s.pal, { v: 0 });
      for (let j = 0; j < 17; j++) for (let i = 0; i < 24; i++) { const x = i * 32, y = j * 32, d = Math.abs(x + 16 - VW / 2) + Math.abs(y + 16 - 290); if (d < R) { ctx.globalAlpha = .8; ctx.drawImage((i % 2 && j % 2) || (i * 7 + j * 3) % 11 === 0 || !j || j === 16 ? wall : floor, x, y, 32, 32); } }
      ctx.globalAlpha = 1;
    }
    torch(VW / 2 - 18, 236, s, 0, 2.4 * clamp((t - 2.5) / .3, .2, 1));
    if (t > 3.6) {   // warriors from the four corners, and their spells
      const k = clamp((t - 3.6) / 1.1, 0, 1);
      [[0, 24, 24, 0], [1, 680, 24, 1], [2, 24, 456, 2], [3, 680, 456, 3]].forEach(([i, x, y]) => {
        const X = x + (VW / 2 - 32 - x) * k * .7, Y = y + (240 - y) * k * .7;
        man(s, [0, 1, 3, 5][i], X, Y, 64, x < 300 ? 1 : 3, PCOL[i], 9);
        for (let b = 0; b < 3; b++) { const q = (k * 2 + b * .28) % 1; rectF(PCOL[i], X + 32 + (VW / 2 - X - 32) * q - 5, Y + 32 + (272 - Y - 32) * q - 5, 10, 10); }
      });
    }
    if (t > 4.7) {   // the burst that leaves the name behind
      const k = (t - 4.7) / .9;
      for (let i = 0; i < 40; i++) { const a = i * 2.4, r = k * (200 + i % 7 * 60), z = 8 + i % 3 * 6; rectF(i % 2 ? s.l : s.m, VW / 2 + Math.cos(a) * r, 272 + Math.sin(a) * r, z, z); }
      if (k < .5) { ctx.globalAlpha = 1 - k * 2; rectF(s.l, 0, 0, VW, VH); ctx.globalAlpha = 1; }
      bigLogo(s, 190);
    }
  }
  function drawGate(s) {
    battle(.3); plate(150, 56, 468, 180, s.stone, s.bg); bigLogo(s, 70);
    T2('FOUR WARRIORS. ONE MAZE.', VW / 2, 208, s.l, 3, s.pal, 'c');
    if (Math.floor(U.menuT * 2) % 2 === 0) { plate(214, 352, 340, 64, s.l, s.bg); T2('PRESS START', VW / 2, 370, s.gold, 4, s.pal, 'c'); }
    plate(264, VH - 46, 240, 36, s.stone, s.bg); T2('LAVAJAW GAMES', VW / 2, VH - 36, s.dim, 2, s.pal, 'c');
    hit(0, 0, VW, VH, () => { U.gate = false; D.idle = 0; sfx('stir'); });
  }
  function drawAttract(s) {
    if (D.show < 2) {
      battle(0);
      if (G && G.demo) { const q = shades(G.worldIdx); plate(184, 8, 400, 44, q.l, q.bg); T2(MODES.find(m => m.id === G.mode).name, VW / 2, 16, q.gold, 2, q.pal, 'c'); T2(WORLDS[G.worldIdx].name, VW / 2, 34, q.l, 2, q.pal, 'c'); }
    } else {
      ctx.drawImage(backdrop(U.world), 0, 0); bigLogo(s, 30);
      const b = modeBests(), rows = MODES.filter(m => b[m.id]).map(m => [m.name, b[m.id]]).sort((a, c) => c[1] - a[1]).slice(0, 6);
      plate(84, 170, 600, 300, s.stone, s.bg);
      if (rows.length) { T2('BEST SCORES', VW / 2, 188, s.gold, 4, s.pal, 'c'); rows.forEach((r, i) => { const y = 242 + i * 34; T2(r[0], 116, y, s.l, 3, s.pal); T2(String(r[1]), 652, y, s.gold, 3, s.pal, 'r'); }); }
      else { T2('SIXTEEN WARRIORS', VW / 2, 188, s.gold, 4, s.pal, 'c'); for (let i = 0; i < 16; i++) { const x = 118 + (i % 8) * 68, y = 240 + (i >> 3) * 104; man(s, i, x, y, 56, 2, PCOL[i % 4], 3); Verdict.line(CLASSES[i].name, x + 28, y + 64, 66, 1, 1, s.pal, 'c'); } }
    }
    if (Math.floor(U.menuT * 1.5) % 2 === 0) { plate(214, VH - 50, 340, 40, s.stone, s.bg); T2('PRESS ANY BUTTON', VW / 2, VH - 38, s.l, 2, s.pal, 'c'); }
    hit(0, 0, VW, VH, () => { D.show = -1; U.gate = true; D.idle = 0; });
  }

  // ---------- a moving picture for each command ----------
  function gear(cx, cy, r, turn, col, hole) {
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + turn; rectF(col, Math.round(cx + Math.cos(a) * r - r * .16), Math.round(cy + Math.sin(a) * r - r * .16), Math.round(r * .32), Math.round(r * .32)); }
    plate(Math.round(cx - r * .8), Math.round(cy - r * .8), Math.round(r * 1.6), Math.round(r * 1.6), col); plate(Math.round(cx - r * .3), Math.round(cy - r * .3), Math.round(r * .6), Math.round(r * .6), hole);
  }
  function scenery(i, s) {
    const t = U.menuT;
    if (i === 0) return battle(.25);
    ctx.drawImage(backdrop(U.world), 0, 0);
    if (i === 1) {   // the Keep under the moon
      rectF(s.pal[0], 0, 0, VW, 430);
      for (let k = 0; k < 40; k++) if ((Math.floor(t * 2) + k) % 7) rectF(s.l, (k * 137) % VW, (k * 71) % 250, 3, 3);
      plate(600, 40, 96, 96, s.l); plate(628, 56, 24, 24, s.gold); plate(660, 96, 18, 18, s.gold);
      const wall = Spr.get('wall', s.pal), block = (x, y, w, h) => { for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) ctx.drawImage(wall, x + a * 40, y + b * 40, 40, 40); for (let a = 0; a < w * 2; a += 1) if (a % 2 === 0) rectF(s.m, x + a * 20, y - 16, 18, 16); };
      block(414, 230, 2, 5); block(494, 310, 4, 3); block(654, 190, 2, 6);
      ctx.drawImage(gateSprite(U.world, s.pal, Math.floor(t / 2) % 2 === 1), 526, 318, 96, 112);
      for (const x of [446, 686]) rectF(Math.floor(t * 3 + x) % 5 ? s.gold : s.l, x, 300, 16, 24);
      torch(500, 370, s, 1, 1.4); torch(636, 370, s, 2, 1.4);
      for (let k = 0; k < 3; k++) man(s, [0, 1, 6][k], 420 + ((t * 26 + k * 70) % 300), 436, 48, 1, PCOL[k], 5);
      rectF(s.stone, 0, 484, VW, 4);
    } else if (i === 2) {   // the vault of everything you have won
      for (let k = 0; k < 8; k++) img('floor', { v: k % 4 }, s.pal, 384 + k * 48, 440, 48);
      for (let k = 0; k < 16; k++) img(k % 3 ? 'pile' : 'bag', {}, s.pal, 390 + (k * 73) % 330, 380 + (k * 29) % 56, 56);
      img('chest', { s: 2 }, s.pal, 508, 300, 128);
      [['relic', {}], ['crown', {}], ['mcrystal', {}], ['key', { k: 'mystic' }], ['gem', {}]].forEach(([n, o], k) => { const a = t * .7 + k / 5 * Math.PI * 2; img(n, o, s.pal, 540 + Math.cos(a) * 140, 220 + Math.sin(a) * 90, 64); });
      for (let k = 0; k < 14; k++) if ((Math.floor(t * 5) + k * 3) % 8 < 2) { const x = 396 + (k * 97) % 340, y = 120 + (k * 61) % 320; rectF(s.l, x - 8, y, 20, 4); rectF(s.l, x, y - 8, 4, 20); }
    } else if (i === 3) {   // the workshop
      gear(500, 190, 70, t * .7, s.stone, s.bg); gear(612, 270, 54, -t * .9, s.m, s.bg); gear(470, 330, 46, -t * 1.06, s.hi, s.bg); gear(680, 140, 38, t * 1.3, s.gold, s.bg); gear(640, 400, 62, t * .8, s.stone, s.bg);
      man(s, 5, 408, 410, 80, 1, PCOL[0], 3); img('wicon', { w: 'hammer' }, s.pal, 474, 398 - (Math.floor(t * 3) % 2) * 26, 64);
      if (Math.floor(t * 3) % 2 === 0) for (let k = 0; k < 6; k++) rectF(s.l, 520 + (k * 23) % 60, 450 - (k * 17) % 40, 6, 6);
    } else {   // the gates come down
      ctx.drawImage(gateSprite(U.world, s.pal, true), 432, 130, 288, 336);
      const drop_ = U.quitSeen ? 1 : (t % 3) / 3, h = Math.round(clamp(drop_ * 1.5, 0, 1) * 230);
      ctx.save(); ctx.beginPath(); ctx.rect(516, 212, 120, 232); ctx.clip();
      for (let k = 0; k < 5; k++) rectF(s.gold, 522 + k * 24, 212, 10, h); for (let k = 0; k < 4; k++) rectF(s.m, 516, 212 + h - 20 - k * 58, 120, 10);
      for (let k = 0; k < 5; k++) rectF(s.l, 522 + k * 24, 212 + h, 10, 8);
      ctx.restore();
      torch(420, 380, s, 1, 1.8); torch(732, 380, s, 2, 1.8);
    }
  }
  const NAMES = ['ARCADE', 'QUEST', 'COLLECTION', 'SETTINGS', 'QUIT GAME'];
  function drawMain(s) {
    const rows = MENUS.title.rows(), c = Math.min(U.menuCur.title || 0, rows.length - 1);
    scenery(c, s);
    logo(VW / 2 - 195, 22, s);
    rows.forEach((r, i) => {
      const y = 158 + i * 62, sel = i === c;
      button(36, y, 330, 54, s, sel, NAMES[i], '', sel ? 4 : 3);
      if (sel) { const f = Math.floor(U.menuT * 4) % 2; img('wicon', { w: 'sword' }, s.pal, 370 + f * 4, y + 3, 48, true); }
      hit(36, y, 330, 54, () => { U.menuCur.title = i; D.idle = 0; rows[i][2](); });
    });
    for (let i = 0; i < 26; i++) { const x = (i * 131) % VW, y = VH - ((i * 67 + U.menuT * (22 + i % 5 * 9)) % VH); rectF(i % 3 ? s.m : s.l, x, y, 3 + i % 2 * 3, 3 + i % 2 * 3); }
    plate(36, 476, 696, 66, s.stone, s.bg);
    if (c === 0) {
      const a = ARC[U.arc || 0];
      T2('<', 58, 486, s.gold, 3, s.pal); T2('>', 710, 486, s.gold, 3, s.pal, 'r');
      Verdict.line(a[0] + '  -  ' + a[1], VW / 2, 488, 580, 2, 2, s.pal, 'c');
      hit(36, 470, 90, 52, () => arcade(-1)); hit(642, 470, 90, 52, () => arcade(1)); hit(126, 476, 516, 40, () => a[2]());
    } else Verdict.line(rows[c][1], VW / 2, 488, 660, 2, 2, s.pal, 'c');
    hints(c === 0 ? 'A: SELECT   LEFT/RIGHT: CHOOSE' : 'A: SELECT', s, 524);
    if (Cloud.badge()) T2(Cloud.badge(), 754, 12, s.l, 2, s.pal, 'r');
  }
  function draw() {
    const s = shades(U.world);
    if (U.introT !== undefined && U.introT < BOOT) return drawBoot(s);
    if (D.show >= 0) return drawAttract(s);
    if (U.gate) return drawGate(s);
    drawMain(s);
  }
  return { update, draw, drop, boot, arcadeRow: () => ARC[U.arc || 0][2](), state: () => D };
})();
const drawTitle = () => Front.draw();
