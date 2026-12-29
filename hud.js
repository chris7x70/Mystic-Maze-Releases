'use strict';
// ===== HUD layouts: FULL (dashboard on top, one panel per other warrior along the bottom) and SLIM (the compact bars) =====
// The maze itself is always the same 768x512 picture; FULL just makes the window taller around it.
// Independent of the Classic / Enhanced look: it only uses the world's own three colours.
const HUD_TOP = 56, HUD_BOT = 56;   // FULL: a 56px bar above and (with 3+ warriors) below the maze
function hudMobile() { return !!(window.MMNative || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches)); }
function hudMode() { return DISP.hud === 'slim' || DISP.hud === 'full' ? DISP.hud : (hudMobile() ? 'slim' : 'full'); }
const hudName = () => hudMode() === 'full' ? 'FULL' : 'SLIM';
function toggleHud() { DISP.hud = hudMode() === 'full' ? 'slim' : 'full'; saveDisp(); sfx('menu'); }
// who sits where: P1 top left, P2 top right, P3 bottom left, P4 bottom right (a quest has three warriors; the fourth corner shows the stage)
function hudSlots() { const o = [null, null, null, null]; if (!G || !G.players) return o; (G.teams && !G.stage ? Teams.shown() : G.stage ? G.players.slice(0, 3) : G.bossFight ? G.players.slice(0, 1) : G.players.slice(0, 4)).forEach((p, i) => { o[i] = p; }); return o; }
const TAB_BAND = 128;   // iPad: this much above and below the maze
const hudTab = () => OY === TAB_BAND;
const hudFull = () => OY === HUD_TOP || hudTab();
const tabletScreen = () => typeof Skin !== 'undefined' && Skin.on && Skin.layout === 'iPad';
// called every frame before drawing: sizes the screen for the HUD in use (menus always use the standard 768x544)
function applyHudLayout() {
  let top = 32, bot = 0;
  if ((U.screen === 'game' || U.screen === 'pause') && typeof G !== 'undefined' && G && G.players && hudMode() === 'full') { top = HUD_TOP; bot = (hudSlots()[2] || hudSlots()[3] || G.stage || G.teams) ? HUD_BOT : 0; }
  const tab = tabletScreen() && (U.screen === 'game' || U.screen === 'pause') && typeof G !== 'undefined' && G && G.players && !(typeof LAN !== 'undefined' && LAN.pad);
  if (tab) { top = TAB_BAND; bot = TAB_BAND; }
  const two = splitOn(), sw = two ? SPLIT.W : VW; if (two) { top = SPLIT.TOP; bot = 0; }
  let vh = AH * TS + top + bot, wide = sw;
  if (!two && !tab && typeof View !== 'undefined' && View.applies()) [wide, vh] = View.size(top, bot);
  const fh = vh - top - bot;
  if (top !== HUDH || vh !== VH || wide !== SW || fh !== FH) { HUDH = OY = top; VH = vh; SW = wide; FH = fh; if (cv.width !== SW) cv.width = SW; if (cv.height !== VH) cv.height = VH; fit(); }
  if (typeof View !== 'undefined') View.backdropPage();
}
const hudBottomY = () => OY + FH;

// ---------- pieces ----------
const HUD_ICON = {
  heart: ['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...', '........'],
  mana: ['...##...', '...##...', '..####..', '.######.', '########', '########', '.######.', '..####..'],
  coin: ['..####..', '.######.', '###..###', '##.##.##', '##.##.##', '###..###', '.######.', '..####..'],
  power: ['...##...', '..####..', '.######.', '...##...', '...##...', '...##...', '...##...', '........'],
  range: ['........', '#......#', '##....##', '########', '##....##', '#......#', '........', '........'],
  crystal: ['...##...', '..####..', '.##..##.', '.#.##.#.', '.#.##.#.', '.##..##.', '..####..', '...##...'],
  speed: ['#..#....', '.#..#...', '..#..#..', '...#..#.', '..#..#..', '.#..#...', '#..#....', '........']
};
function hudIcon(name, x, y, col, pal) { const m = HUD_ICON[name]; if (!m) return; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if (m[j][i] === '#') rectF(col, x + i, y + j, 1, 1); }
function hudBox(x, y, w, h, pal, hi) {
  rectF(hi ? pal[2] : pal[1], x, y, w, h); rectF(pal[0], x + 1, y + 1, w - 2, h - 2);
  rectF(hi ? pal[2] : pal[1], x + 2, y + 2, 3, 1); rectF(hi ? pal[2] : pal[1], x + 2, y + 2, 1, 3);   // corner studs
  rectF(hi ? pal[2] : pal[1], x + w - 5, y + h - 3, 3, 1); rectF(hi ? pal[2] : pal[1], x + w - 3, y + h - 5, 1, 3);
}
function hudBar(x, y, w, h, frac, col, pal, txt, tcol) {
  frac = Math.max(0, Math.min(1, frac));
  rectF(pal[0], x, y, w, h); rectF(pal[1], x + 1, y + 1, w - 2, h - 2);
  const f = Math.round((w - 2) * frac); if (f > 0) rectF(col, x + 1, y + 1, f, h - 2);
  if (txt) { const ty = y + Math.floor((h - 7) / 2) + 1, cx = x + w / 2; for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) T2(txt, cx + ox, ty + oy, 0, 1, pal, 'c'); T2(txt, cx, ty, 2, 1, pal, 'c'); }   // light digits with a dark rim read on any fill
}
function hudSprite(p, x, y, k, pal) {
  const cols = G.pcolors ? [pal[0], colOf(p), pal[2]] : pal, spr = Spr.get('warrior', cols, { cls: p.cls, cos: p.cos, dir: 2, frame: Math.floor(G.time * 2) % 2 });
  const sh = Math.min(spr.height, 18); ctx.drawImage(spr, 0, 0, spr.width, sh, x, y, spr.width * k, sh * k);   // head and shoulders
}
function hudLevel(p) { try { if (G.stage && Expedition.hero) return Fellow.entry(Expedition.hero, p.cls).level; } catch (e) { } return p.level; }
const hudScore = p => G.ms || G.rush ? p.ms : p.score;
function hudBadge(p, x, y, pal) {
  rectF(G.pcolors ? colOf(p) : pal[2], x, y, 17, 9); T2(G.teams && !G.stage ? p.pn ? 'P' + p.pn : 'CPU' : 'P' + (p.id + 1), x + 8.5, y + 1, 0, 1, pal, 'c');
}
function hudWeapon(p, i, x, y, s, pal, withUses) {
  const w = p.weapons[i]; hudBox(x, y, s, s, pal, p.wi === i);
  if (w === undefined) return;
  if (p.wi === i && Maximum.can(p) && Math.floor(G.time * (p.charge >= Maximum.need(p) ? 16 : 4)) % 2) { rectF(pal[2], x - 2, y - 2, s + 4, 2); rectF(pal[2], x - 2, y + s, s + 4, 2); rectF(pal[2], x - 2, y, 2, s); rectF(pal[2], x + s, y, 2, s); }   // the socket that can let it loose
  const k = s >= 32 ? 2 : 1, ic = Spr.get('wicon', pal, { w });
  ctx.drawImage(ic, x + Math.floor((s - 16 * k) / 2), y + Math.floor((s - 16 * k) / 2) - (withUses ? 2 : 0), 16 * k, 16 * k);
  if (withUses && i > 0) T2(p.uses + ' USES', x + s / 2, y + s - 9, 2, 1, pal, 'c');
}
// five steps of power, lit one by one
function hudPips(p, x, y, w, h, pal) { const r = powerOf(p); for (let k = 0; k < CFG.power.max; k++) rectF(k < r ? pal[r >= CFG.power.max && Math.floor(G.time * 6) % 2 ? 1 : 2] : pal[1], x + k * (w + 1), k < r ? y : y + (h > 2 ? 1 : 0), w, k < r ? h : Math.max(1, h - 2)); }
function hudStones(p, x, y, pal) { for (let k = 0; k < CFG.stones.need; k++) drawDiamond(x + k * 11, y, k < p.stones ? pal[2] : pal[1], k < p.stones ? pal[0] : null); }
function hudBuffs(p) { const tm = []; if (p.sh > 0) tm.push('SHIELD ' + Math.ceil(p.sh)); if (p.haste > 0) tm.push('HASTE ' + Math.ceil(p.haste)); if (p.frenzy > 0) tm.push('FRENZY ' + Math.ceil(p.frenzy)); if (p.magnet > 0) tm.push('MAGNET ' + Math.ceil(p.magnet)); if (p.swiftT > 0) tm.push('SWIFT ' + Math.ceil(p.swiftT)); if (p.stoneT > 0) tm.push('STONE ' + Math.ceil(p.stoneT)); return tm; }

// ---------- one card per warrior: name, score and runes on the first line, health and mana, then weapons and stats ----------
const CARD_W = 300, CARD_H = 50, CARD_X = [4, 464];
HUD_ICON.star = ['...##...', '...##...', '########', '.######.', '..####..', '.##..##.', '##....##', '........'];
const cardPos = i => [CARD_X[i % 2], (i >> 1) ? hudBottomY() + 3 : 3];
function drawCard(p, x, y, hi) {
  const pal = G.pal, c = ctx, dead = !p.alive || p.out || p.escaped;
  hudBox(x, y, CARD_W, CARD_H, pal, hi);
  hudBox(x + 3, y + 5, 34, 40, pal, true); if (p.alive) hudSprite(p, x + 4, y + 8, 2, pal); hudBadge(p, x + 4, y + 6, pal);
  const nm = cname(p.cls); T2(nm, x + 41, y + 6, 2, 1, pal);
  const sx = x + 41 + textW(nm, 1) + 8; hudIcon('star', sx, y + 6, pal[2], pal); T2(String(hudScore(p)), sx + 11, y + 6, 2, 1, pal);
  if (p.aw) T2('AWAKE', x + 158, y + 6, Math.floor(G.time * 6) % 2 ? 2 : 1, 1, pal); else hudStones(p, x + 157, y + 5, pal);
  if (p.key) c.drawImage(Spr.get('key', pal, { k: p.key }), x + 178, y + 2, 12, 12);
  if (!p.alive || p.out || p.escaped) {
    const msg = p.escaped ? 'ESCAPED' : G.teams ? Teams.down(p) : G.stage ? ((p.revived || 0) < 1 ? 'FALLEN - STAND BESIDE TO REVIVE' : 'FALLEN') : p.out ? 'OUT' : 'RESPAWN ' + Math.ceil(p.respawnT);
    T2(msg, x + 41, y + 24, 1, 1, pal);
  } else {
    hudIcon('heart', x + 41, y + 16, pal[2], pal); hudBar(x + 52, y + 15, 140, 10, p.hp / p.maxhp, pal[2], pal, Math.ceil(Math.max(0, p.hp)) + ' / ' + p.maxhp);
    hudIcon('mana', x + 41, y + 27, pal[2], pal); hudBar(x + 52, y + 26, 140, 10, p.mana / 100, pal[2], pal, Math.round(p.mana) + ' / 100');
    rectF(pal[1], x + 52, y + 38, 140, 2); rectF(p.shieldBreak > 0 ? pal[0] : pal[2], x + 52, y + 38, Math.round(140 * Math.min(1, p.shieldE / p.shieldMax)), 2);
    const tm = hudBuffs(p), lv = hudLevel(p), line = tm.length ? tm.slice(0, 2).join('  ') : G.teams && p.job && p.ai && (G.stage || G.teams[p.team].human) ? JOBNAME[p.job] : lv ? 'LEVEL ' + lv : '';
    if (G.potions && p.flask && !p.drank && !tm.length) { const t = potionById(p.flask).short, w = textW(t, 1); T2(t, x + 192 - w, y + 41, 2, 1, pal); }
    if (line) T2(line, x + 41, y + 41, 1, 1, pal);
  }
  // second half: weapons, then what you have gathered
  T2('MAIN', x + 196, y + 3, 1, 1, pal); T2('ALT', x + 233, y + 3, 1, 1, pal);
  hudWeapon(p, 0, x + 194, y + 11, 34, pal, false); hudWeapon(p, 1, x + 231, y + 11, 34, pal, true);
  const stat = (ic, row, v) => { hudIcon(ic, x + 270, y + 5 + row * 10, dead ? pal[1] : pal[2], pal); T2(String(v), x + 281, y + 6 + row * 10, dead ? 1 : 2, 1, pal); };
  if (G.hunt) { stat('crystal', 0, p.sec || 0); stat('power', 1, p.power || 0); } else { stat('coin', 0, G.rush ? p.pouch || 0 : G.stage ? (G.stageGold || 0) : (p.stats.gold || 0)); stat('power', 1, p.power || 0); }
  if (G.runes) { stat('speed', 2, p.boots || 0); hudPips(p, x + (p.wi > 0 ? 231 : 194), y + 46, 6, 3, pal); }   // under the weapon in use
  else { stat('range', 2, p.rangeB || 0); stat('speed', 3, p.boots || 0); }
}
// the fourth corner of a quest: the stage and the battle order
function drawStageCard(x, y) {
  if (G.adv) return Adventure.drawCard(x, y);
  const pal = G.pal, Q = G.goal, O = OBJ[G.stage.type];
  hudBox(x, y, CARD_W, CARD_H, pal);
  if (G.teams) Teams.card(x, y); else T2(O.name, x + 10, y + 7, 2, textW(O.name, 2) > 170 ? 1 : 2, pal);
  if (Q.need > 1) { const k = Math.min(1, Q.have / Q.need); hudBar(x + 10, y + 26, 180, 10, k, pal[2], pal, Math.min(Q.have, Q.need) + ' / ' + Q.need); }
  try { T2('STAGE ' + (Expedition.hero.fw.run.stage + 1) + ' OF ' + Expedition.long(Expedition.hero.fw.run), x + 10, y + 40, 1, 1, pal); } catch (e) { }
  if (G.online) return;   // battle orders are not part of co-op yet
  rectF(pal[1], x + 204, y + 6, 1, 38);
  T2('ORDER', x + 252, y + 6, 1, 1, pal, 'c'); orderPix(ORDERS[G.order], x + 244, y + 16, 2, (a, b, w, h) => rectF(pal[2], a, b, w, h)); T2(ORDERS[G.order], x + 252, y + 36, 2, 1, pal, 'c');
}
function drawFullTop() {
  const pal = G.pal, slots = hudSlots(), me = G.players[G.follow !== undefined ? G.follow : (G.me || 0)];
  rectF(pal[0], 0, 0, VW, HUDH); rectF(pal[1], 0, HUDH - 3, VW, 1); rectF(pal[2], 0, HUDH - 2, VW, 1); rectF(pal[1], 0, HUDH - 1, VW, 1);
  [0, 1].forEach(i => { if (slots[i]) { const [x, y] = cardPos(i); drawCard(slots[i], x, y, G.stage || G.teams ? slots[i] === me : false); } });
  // middle: the clock
  const left = Math.max(0, Math.ceil(G.dur + G.bonusTime - G.time)), ss = left % 60, low = !G.online && left <= 30 && Math.floor(G.time * 3) % 2;
  hudBox(304, 3, 160, CARD_H, pal, true);
  let top = G.lab ? 'COMBAT LAB' : ''; if (G.adv) top = G.adv.regions[G.adv.reg].name; else if (G.stage) top = OBJ[G.stage.type].name; else if (!G.lab) { const m = MODES.find(m => m.id === G.mode); if (m) top = m.name; }
  if (top) T2(top.slice(0, 24), 384, 9, 2, 1, pal, 'c');
  T2(G.online && !G.adv ? Math.floor(G.time / 60) + ':' + String(Math.floor(G.time) % 60).padStart(2, '0') : G.adv ? Adventure.clockText() : G.lab ? 'LAB' : Math.floor(left / 60) + ':' + (ss < 10 ? '0' : '') + ss, 384, 21, low ? 1 : 2, 3, pal, 'c');
}
function hudWrap(t, n) { const out = []; let line = ''; for (const w of t.split(' ')) { if ((line + ' ' + w).trim().length > n) { out.push(line.trim()); line = w; } else line = (line + ' ' + w).trim(); } if (line) out.push(line); return out; }
// the bottom-middle board: mission, leaderboard and match stats take turns
function drawFullBottom() {
  const pal = G.pal, slots = hudSlots(), y0 = hudBottomY(), me = G.players[G.follow !== undefined ? G.follow : (G.me || 0)];
  rectF(pal[0], 0, y0, VW, HUD_BOT); rectF(pal[1], 0, y0, VW, 1); rectF(pal[2], 0, y0 + 1, VW, 1);
  [2, 3].forEach(i => { const [x, y] = cardPos(i); if (slots[i]) drawCard(slots[i], x, y, G.stage || G.teams ? slots[i] === me : false); else if (G.teams && !G.stage && i === 3) Teams.corner4(x, y, CARD_W); else if (G.stage && i === 3) drawStageCard(x, y); });
  const by = y0 + 3, cx = 384, party = slots.filter(Boolean), mode = G.stage ? null : MODES.find(m => m.id === G.mode);
  const pages = ['MISSION', 'LEADERBOARD', 'MATCH STATS'], pg = G.teams ? 1 : Math.floor(G.time / 4) % pages.length;
  hudBox(304, by, 160, CARD_H, pal, true);
  T2(G.stage && pg === 2 ? (G.online ? 'CO-OP QUEST' : G.adv ? 'ADVENTURE' : 'EXPEDITION') : G.teams ? 'STANDINGS' : pg === 1 && G.stage ? 'FELLOWSHIP' : pages[pg], cx, by + 4, 2, 1, pal, 'c');
  if (G.teams) return Teams.board(312, by + 13, 144); for (let k = 0; k < 3; k++) rectF(k === pg ? pal[2] : pal[1], 440 + k * 6, by + 6, 4, 4);
  if (pg === 0) {
    let txt = mode ? mode.desc : 'ONE TASK AT A TIME'; if (G.rush) txt = Vaults.tip(me); else if (G.hunt) txt = Hunter.tip(me); else if (G.seals) txt = Seals.tip(me); else if (G.jail) txt = Jail.tip(me); else if (G.brk) txt = Breakout.tip(me); else if (G.lms) txt = Stand.tip(); else if (G.siege) txt = Siege.tip(); else if (G.royale) txt = Royale.tip(me); else if (G.stage) { const Q = G.goal, O = OBJ[G.stage.type]; txt = G.online && !G.adv ? (Q.need > 1 ? 'DEFEAT THE MONSTERS  ' + Q.have + ' OF ' + Q.need : 'DEFEAT THE GRIM REAPER') : G.adv ? Adventure.objective() : O.tip + (Q.need > 1 ? '  ' + Math.min(Q.have, Q.need) + ' OF ' + Q.need : ''); }
    hudWrap(txt, 26).slice(0, 4).forEach((l, i) => T2(l, cx, by + 14 + i * 8, 2, 1, pal, 'c'));
  } else if (pg === 1) {
    const rank = party.slice().sort((a, b) => hudScore(b) - hudScore(a));
    rank.slice(0, 4).forEach((q, i) => { const y = by + 14 + i * 8, col = q === me ? 2 : 1, nm = cname(q.cls).slice(0, 9); T2((i + 1) + ' ' + nm, 312, y, col, 1, pal); T2(String(hudScore(q)), 456, y, col, 1, pal, 'r'); });
  } else {
    const t = party.reduce((a, q) => ({ k: a.k + q.stats.kills, g: a.g + q.stats.gold, m: a.m + q.stats.gems, c: a.c + q.stats.chests, d: a.d + q.stats.deaths }), { k: 0, g: 0, m: 0, c: 0, d: 0 });
    const mine = G.stage ? t : me.stats ? { k: me.stats.kills, g: me.stats.gold, m: me.stats.gems, c: me.stats.chests, d: me.stats.deaths } : t;
    [['KILLS', mine.k], ['DEATHS', mine.d], ['GOLD', mine.g], ['GEMS', mine.m], ['CHESTS', mine.c], ['HAUL', G.haul || 0]].forEach(([l, v], i) => { const x = i % 2 ? 392 : 312, y = by + 15 + (i >> 1) * 10; T2(l, x, y, 1, 1, pal); T2(String(v), x + 70, y, 2, 1, pal, 'r'); });
  }
}
function drawFullHUD() { drawFullTop(); if (OY === HUD_TOP && VH > AH * TS + HUD_TOP) drawFullBottom(); }
// The iPad screen: the cards as usual, and everything that used to lie over the maze (scores, announcements, what to do next,
// the boss's health) in the two bands around it
function drawTabletHUD() {
  const pal = G.pal, y0 = hudBottomY();
  rectF(pal[0], 0, 0, VW, HUDH); rectF(pal[0], 0, y0, VW, TAB_BAND);
  drawFullTop(); drawFullBottom(); rectF(pal[0], 0, HUDH - 3, VW, 3); rectF(pal[1], 0, HUDH - 2, VW, 1);
  const top = HUDH; HUDH = 57; try { drawModeHUD(); } finally { HUDH = top; }
  if (G.banner) { const b = G.banner, w = textW(b.text, 2) + 28; box(Math.round((VW - w) / 2), 93, w, 30, pal, Math.floor(G.time * 10) % 2 ? 2 : 1); T2(b.text, VW / 2, 101, 2, 2, pal, 'c'); }
  if (typeof Guide !== 'undefined' && !G.over && !G.adv) Guide.hud(y0 + 64, 750);
  drawBossBar(y0 + 108);
}

// quest: click a warrior's card to take control of them; click the stage card to change the order
cv.addEventListener('pointerdown', e => {
  if (U.screen !== 'game' || !G || !(G.stage || G.teams) || !hudFull() || splitOn()) return;
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * VW / r.width, y = (e.clientY - r.top) * VH / r.height;
  const row = y > hudBottomY() ? 1 : y < HUDH ? 0 : -1; if (row < 0 || x > 304 && x < 464) return;
  if (hudTab() && (row === 0 ? y > 56 : y > hudBottomY() + 56)) return;   // the cards only, not the hints beside them
  const i = row * 2 + (x > 384 ? 1 : 0);
  if (!G.stage) { if (i === 3 && LAN.role !== 'client' && !hudSlots()[3] && !G.tv) Teams.command(G.players[G.me || 0], 1); return; }
  if (i === 3) Expedition.order(); else if (i < 3) Expedition.take(i);
});

// a fallen warrior leaves a marker; a friend standing beside it fills the ring and brings them back
function drawFallen() {
  const pal = G.pal, fl = Math.floor(G.time * 3) % 2;
  for (const p of G.players) {
    if (G.teams || p.team !== 0 || p.alive || p.escaped || (p.revived || 0) >= 1) continue;
    const x = Math.round(p.x), y = Math.round(p.y);
    rectF(pal[0], x - 4, y - 8, 9, 13); rectF(pal[1], x - 3, y - 7, 7, 11); rectF(pal[2], x - 1, y - 6, 3, 9); rectF(pal[2], x - 3, y - 3, 7, 3);   // a small grave cross
    if (p.revT > 0) { const k = Math.min(1, p.revT / (p.revNeed || 2)); rectF(pal[0], x - 9, y + 7, 19, 5); rectF(pal[1], x - 8, y + 8, 17, 3); rectF(pal[2], x - 8, y + 8, Math.round(17 * k), 3); }
    else if (fl) rectF(pal[2], x - 1, y - 12, 3, 2);
  }
}
