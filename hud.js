'use strict';
// ===== HUD layouts: FULL (dashboard on top, one panel per other warrior along the bottom) and SLIM (the compact bars) =====
// The maze itself is always the same 768x512 picture; FULL just makes the window taller around it.
// Independent of the Classic / Enhanced look: it only uses the world's own three colours.
const HUD_TOP = 56, HUD_BOT = 48;
function hudMobile() { return !!(window.MMNative || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches)); }
function hudMode() { return DISP.hud === 'slim' || DISP.hud === 'full' ? DISP.hud : (hudMobile() ? 'slim' : 'full'); }
const hudName = () => hudMode() === 'full' ? 'FULL' : 'SLIM';
function toggleHud() { DISP.hud = hudMode() === 'full' ? 'slim' : 'full'; saveDisp(); sfx('menu'); }
const hudMe = () => G.players[G.follow !== undefined ? G.follow : (G.me || 0)] || G.players[0];
function hudOthers() {
  if (!G || !G.players) return [];
  const me = hudMe(), list = G.stage ? G.players.slice(0, 3) : G.bossFight ? [] : G.players.slice(0, 4);
  return list.filter(q => q !== me);
}
const hudFull = () => OY === HUD_TOP;
// called every frame before drawing: sizes the screen for the HUD in use (menus always use the standard 768x544)
function applyHudLayout() {
  let top = 32, bot = 0;
  if ((U.screen === 'game' || U.screen === 'pause') && typeof G !== 'undefined' && G && G.players && hudMode() === 'full') { top = HUD_TOP; bot = hudOthers().length ? HUD_BOT : 0; }
  const vh = MH * TS + top + bot;
  if (top !== HUDH || vh !== VH) { HUDH = OY = top; VH = vh; cv.height = VH; fit(); }
}
const hudBottomY = () => OY + MH * TS;

// ---------- pieces ----------
function hudBox(x, y, w, h, pal, hi) {
  rectF(hi ? pal[2] : pal[1], x, y, w, h); rectF(pal[0], x + 1, y + 1, w - 2, h - 2);
  rectF(hi ? pal[2] : pal[1], x + 2, y + 2, 3, 1); rectF(hi ? pal[2] : pal[1], x + 2, y + 2, 1, 3);   // corner studs
  rectF(hi ? pal[2] : pal[1], x + w - 5, y + h - 3, 3, 1); rectF(hi ? pal[2] : pal[1], x + w - 3, y + h - 5, 1, 3);
}
function hudBar(x, y, w, h, frac, col, pal, txt, tcol) {
  frac = Math.max(0, Math.min(1, frac));
  rectF(pal[0], x, y, w, h); rectF(pal[1], x + 1, y + 1, w - 2, h - 2);
  const f = Math.round((w - 2) * frac); if (f > 0) rectF(col, x + 1, y + 1, f, h - 2);
  if (txt) T2(txt, x + w / 2, y + Math.floor((h - 7) / 2) + 1, 0, 1, pal, 'c');
}
function hudSprite(p, x, y, k, pal) {
  const cols = G.pcolors ? [pal[0], PCOL[p.id], pal[2]] : pal, spr = Spr.get('warrior', cols, { cls: p.cls, cos: p.cos, dir: 2, frame: Math.floor(G.time * 2) % 2 });
  const sh = Math.min(spr.height, 18); ctx.drawImage(spr, 0, 0, spr.width, sh, x, y, spr.width * k, sh * k);   // head and shoulders
}
function hudLevel(p) { try { if (G.stage && Expedition.hero) return Fellow.entry(Expedition.hero, p.cls).level; } catch (e) { } return p.level; }
const hudScore = p => G.ms ? p.ms : p.score;
function hudBadge(p, x, y, pal) {
  rectF(G.pcolors ? PCOL[p.id] : pal[2], x, y, 17, 9); T2('P' + (p.id + 1), x + 8.5, y + 1, 0, 1, pal, 'c');
}
function hudWeapon(p, i, x, y, s, pal, withUses) {
  const w = p.weapons[i]; hudBox(x, y, s, s, pal, p.wi === i);
  if (w === undefined) return;
  const k = s >= 32 ? 2 : 1, ic = Spr.get('wicon', pal, { w });
  ctx.drawImage(ic, x + Math.floor((s - 16 * k) / 2), y + Math.floor((s - 16 * k) / 2) - (withUses ? 2 : 0), 16 * k, 16 * k);
  if (withUses && i > 0) T2(p.uses + ' USES', x + s / 2, y + s - 9, 2, 1, pal, 'c');
}
function hudStones(p, x, y, pal) { for (let k = 0; k < CFG.stones.need; k++) drawDiamond(x + k * 11, y, k < p.stones ? pal[2] : pal[1], k < p.stones ? pal[0] : null); }
function hudBuffs(p) { const tm = []; if (p.sh > 0) tm.push('SHIELD ' + Math.ceil(p.sh)); if (p.haste > 0) tm.push('HASTE ' + Math.ceil(p.haste)); if (p.frenzy > 0) tm.push('FRENZY ' + Math.ceil(p.frenzy)); if (p.magnet > 0) tm.push('MAGNET ' + Math.ceil(p.magnet)); return tm; }

// ---------- the top dashboard: the warrior you are playing ----------
function drawFullTop() {
  const pal = G.pal, p = hudMe(), c = ctx;
  rectF(pal[0], 0, 0, VW, HUDH); rectF(pal[1], 0, HUDH - 3, VW, 1); rectF(pal[2], 0, HUDH - 2, VW, 1); rectF(pal[1], 0, HUDH - 1, VW, 1);
  // left: portrait, name, health and mana
  hudBox(4, 4, 288, 46, pal);
  hudBox(8, 8, 36, 38, pal, true); if (p.alive) hudSprite(p, 12, 11, 2, pal); hudBadge(p, 27, 9, pal);
  const lv = hudLevel(p); T2(cname(p.cls), 52, 9, 2, 2, pal); if (lv) T2('LV ' + lv, 52, 27, 1, 1, pal);
  if (p.out) { T2('OUT', 150, 20, 1, 2, pal); }
  else if (p.escaped) { T2('ESCAPED', 150, 20, 2, 2, pal); }
  else if (!p.alive) { T2('FALLEN  RESPAWN ' + Math.ceil(p.respawnT), 150, 20, 1, 1, pal); }
  else {
    T2('HEALTH', 150, 6, 1, 1, pal); T2('MANA', 150, 26, 1, 1, pal);
    const hearts = Math.min(5, Math.ceil(p.maxhp / 20)); for (let h = 0; h < hearts; h++) { const v = p.hp - h * (p.maxhp / hearts); c.drawImage(Spr.get('heartH', pal, { s: v >= p.maxhp / hearts * .75 ? 2 : v > 0 ? 1 : 0 }), 192 + h * 10, 5); }
    hudBar(150, 14, 136, 10, p.hp / p.maxhp, pal[2], pal, Math.ceil(Math.max(0, p.hp)) + ' / ' + p.maxhp);
    hudBar(150, 34, 136, 9, p.mana / 100, pal[2], pal, Math.round(p.mana) + ' / 100');
    rectF(pal[1], 150, 45, 136, 2); rectF(p.shieldBreak > 0 ? pal[0] : pal[2], 150, 45, Math.round(136 * Math.min(1, p.shieldE / p.shieldMax)), 2);
  }
  // centre: objective / mode, clock, score
  const left = Math.max(0, Math.ceil(G.dur + G.bonusTime - G.time)), ss = left % 60, low = left <= 30 && Math.floor(G.time * 3) % 2;
  hudBox(298, 4, 172, 46, pal, true);
  let top = G.lab ? 'COMBAT LAB' : '';
  if (G.stage) { const Q = G.goal, O = OBJ[G.stage.type]; top = O.name + (Q.need > 1 ? '  ' + Math.min(Q.have, Q.need) + '/' + Q.need : ''); }
  else if (!G.lab) { const m = MODES.find(m => m.id === G.mode); if (m) top = m.name; }
  if (top) T2(top.slice(0, 24), 384, 8, 2, 1, pal, 'c');
  T2(G.lab ? 'LAB' : Math.floor(left / 60) + ':' + (ss < 10 ? '0' : '') + ss, 384, 18, low ? 1 : 2, 3, pal, 'c');
  T2('SCORE ' + hudScore(p), 384, 41, 2, 1, pal, 'c');
  // right: main / alt weapons, runes, gold
  hudBox(476, 4, 288, 46, pal);
  T2('MAIN', 483, 7, 1, 1, pal); hudWeapon(p, 0, 481, 15, 32, pal, false);
  T2('ALT', 523, 7, 1, 1, pal); hudWeapon(p, 1, 519, 15, 32, pal, true);
  if (p.aw) T2('AWAKENED', 596, 12, Math.floor(G.time * 6) % 2 ? 2 : 1, 1, pal, 'c'); else hudStones(p, 560, 9, pal);
  if (p.key) c.drawImage(Spr.get('key', pal, { k: p.key }), 690, 6, 16, 16);
  const tm = hudBuffs(p); if (tm.length) T2(tm.slice(0, 2).join(' '), 560, 24, 2, 1, pal);
  const tg = (p.power ? 'POW ' + p.power + '  ' : '') + (p.rangeB ? 'RNG ' + p.rangeB + '  ' : '') + (p.boots ? 'SPD ' + p.boots : ''); if (tg) T2(tg, 560, 35, 1, 1, pal);
  if (G.stage) { orderPix(ORDERS[G.order], 700, 27, 2, (x, y, w, h) => rectF(pal[2], x, y, w, h)); T2(ORDERS[G.order], 732, 38, 2, 1, pal, 'c'); }
  else { T2('GOLD', 726, 8, 1, 1, pal, 'c'); T2(String(p.stats.gold || 0), 726, 20, 2, 2, pal, 'c'); }
}

// ---------- the bottom row: everyone else ----------
function drawFullBottom() {
  const pal = G.pal, list = hudOthers(), n = list.length, y0 = hudBottomY(), gap = 4, w = Math.floor((VW - 8 - gap * (n - 1)) / n), h = HUD_BOT - 5;
  rectF(pal[0], 0, y0, VW, HUD_BOT); rectF(pal[1], 0, y0, VW, 1); rectF(pal[2], 0, y0 + 1, VW, 1);
  list.forEach((p, i) => {
    const x = 4 + i * (w + gap), y = y0 + 4, ally = G.stage && p.team === 0, dim = !p.alive || p.out;
    hudBox(x, y, w, h, pal, G.stage && G.players.indexOf(p) === G.me);
    hudSprite(p, x + 5, y + 5, 2, pal); hudBadge(p, x + 5, y + 2, pal);
    const nx = x + 44;
    T2(cname(p.cls), nx, y + 4, dim ? 1 : 2, 1, pal); T2('SCORE ' + hudScore(p), nx, y + 14, 1, 1, pal);
    if (p.out) { T2('OUT', nx, y + 26, 1, 2, pal); return; }
    if (p.escaped) { T2('ESCAPED', nx, y + 26, 2, 1, pal); return; }
    if (!p.alive) { T2(G.stage ? 'FALLEN' : 'RESPAWN ' + Math.ceil(p.respawnT), nx, y + 26, 1, 1, pal); return; }
    const bw = Math.max(60, w - 44 - 4 - 80);
    hudBar(nx, y + 24, bw, 9, p.hp / p.maxhp, pal[2], pal, Math.ceil(p.hp) + ' / ' + p.maxhp);
    hudBar(nx, y + 34, bw, 5, p.mana / 100, pal[2], pal, null);
    const wx = x + w - 76;
    T2('MAIN', wx + 4, y + 3, 1, 1, pal); T2('ALT', wx + 42, y + 3, 1, 1, pal);
    hudWeapon(p, 0, wx, y + 12, 28, pal, false); hudWeapon(p, 1, wx + 38, y + 12, 28, pal, false);
    if (p.weapons[1] !== undefined) T2(String(p.uses), wx + 52, y + 31, 2, 1, pal, 'c');
  });
}
function drawFullHUD() { drawFullTop(); if (OY === HUD_TOP && VH > MH * TS + HUD_TOP) drawFullBottom(); }

// quest: click a companion's panel to take control of them
cv.addEventListener('pointerdown', e => {
  if (U.screen !== 'game' || !G || !G.stage || !hudFull()) return;
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * VW / r.width, y = (e.clientY - r.top) * VH / r.height;
  if (y > hudBottomY()) { const list = hudOthers(); if (!list.length) return; const w = (VW - 8) / list.length, q = list[Math.min(list.length - 1, Math.max(0, Math.floor((x - 4) / w)))]; Expedition.take(G.players.indexOf(q)); }
  else if (y < HUDH && x > 476) Expedition.order();
});
