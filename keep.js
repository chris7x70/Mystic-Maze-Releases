'use strict';
// ===== Mystic Keep and every Quest screen around an expedition, plus the in-stage party display =====
const KEEPPAL = 12;   // the keep wears the Iron Citadel's colours
const cname = c => CLASSES[c].name;
const openPage = (make, back) => { U.camp = { make, back, cur: 0 }; U.screen = 'camp'; sfx('ok'); };
const hero = () => Characters.get(U.qSlot);

// ---------- the keep itself: walk to a door and press A ----------
const DOORS = [
  ['GUILD HALL', 60, 40, () => guildPage()], ['ARMORY', 148, 40, () => armoryPage()], ['MERCHANT', 236, 40, () => merchantPage()], ['TRAINING', 324, 40, () => trainPage()],
  ['VAULT', 80, 216, () => vaultPage()], ['HALL OF LEGENDS', 192, 216, () => hallPage()], ['EXPEDITION GATE', 312, 216, () => gatePage()]
];
function openKeep(slot) {
  U.qSlot = slot; const p = hero(); if (!p) return; Expedition.hero = p;
  if (!p.fw) return openPage(foundPage, () => { U.screen = 'qsheet'; });
  if (p.fw.run) return openPage(gatePage, () => { U.screen = 'qsheet'; });   // mid-expedition: no shopping, no rearranging
  U.keep = U.keep || { x: 192, y: 128, dir: 2, anim: 0 }; U.screen = 'keep'; sfx('ok');
}
const doorNear = k => DOORS.find(d => Math.abs(d[1] - k.x) < 26 && Math.abs(d[2] - k.y) < 34);
function enterDoor(d) { const make = d[3]; openPage(make, () => { U.screen = 'keep'; }); }
function updateKeep(dt) {
  const k = U.keep, [mx, my] = Input.vec();
  if (Input.pressed('block') || Input.pressed('select')) { U.screen = 'qsheet'; sfx('menu'); return; }
  if (mx || my) { k.x = clamp(k.x + mx * 100 * dt, 24, 360); k.y = clamp(k.y + my * 100 * dt, 44, 212); k.anim += dt; k.dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 1 : 3) : (my > 0 ? 2 : 0); } else k.anim = 0;
  const d = doorNear(k); if (d && (Input.pressed('attack') || Input.pressed('start') || Input.pressed('interact'))) enterDoor(d);
}
function drawKeep() {
  const pal = WORLDS[KEEPPAL].pal, p = hero(), k = U.keep, F = p.fw;
  rectF(pal[0], 0, 0, VW, VH);
  ctx.save(); ctx.translate(0, OY); ctx.scale(2, 2);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 24; x++) ctx.drawImage(Spr.get(x === 0 || y === 0 || x === 23 || y === 15 || y === 1 || y === 14 ? 'wall' : 'floor', pal, { v: (x * 7 + y * 13) % 4 }), x * 16, y * 16);
  for (const [name, x, y] of DOORS) { ctx.drawImage(Spr.get('door', pal), x - 16, y - 24, 32, 32); }
  for (const x of [20, 364]) ctx.drawImage(Spr.get('torch', pal, { f: Math.floor(U.menuT * 6) % 3 }), x - 8, 120);
  F.comps.forEach((c, i) => ctx.drawImage(Spr.get('warrior', [pal[0], PCOL[i + 1], pal[2]], { cls: c, cos: 0, dir: 2, frame: Math.floor(U.menuT * 2 + i) % 2 }), 150 + i * 70, 112));
  blit(ctx, Spr.get('warrior', [pal[0], PCOL[0], pal[2]], { cls: p.cls, cos: p.cos, dir: k.dir === 3 ? 1 : k.dir, frame: k.anim > 0 ? Math.floor(k.anim * 9) % 2 : 0 }), Math.round(k.x - 8), Math.round(k.y - 11), k.dir === 3);
  ctx.restore();
  const near = doorNear(k);
  for (const [label, x, y] of DOORS) { const name = label === 'HALL OF LEGENDS' ? 'HALL' : label === 'EXPEDITION GATE' ? 'GATE' : label, X = x * 2, Y = OY + y * 2 + (y < 100 ? 22 : -76), w = textW(name, 2) + 10, on = near && near[0] === label; rectF(on ? pal[2] : pal[0], X - w / 2, Y - 3, w, 20); T2(name, X, Y, on ? 0 : 2, 2, pal, 'c'); }
  T2(F.name, 12, 8, 2, 2, pal); T2('GOLD ' + F.bank, VW - 12, 8, 2, 2, pal, 'r');
  rectF(pal[0], 130, VH - 26, VW - 260, 22);
  T2(near ? 'PRESS A: ' + near[0] : 'TAP A DOOR OR WALK TO IT', VW / 2, VH - 22, near ? 2 : 1, 2, pal, 'c');
}

// ---------- list pages ----------
function updateCamp() {
  if (Backup.open) return;
  const C = U.camp, pg = C.make(), n = pg.rows.length; C.cur = Math.min(C.cur, n - 1);
  const d = menuNav(); if (d) { C.cur = (C.cur + d + n) % n; sfx('menu'); }
  if (Input.pressed('block') || Input.pressed('select')) { (pg.back || C.back)(); sfx('menu'); return; }
  if (Input.pressed('attack') || Input.pressed('start')) pg.rows[C.cur][2]();
}
// everything is drawn at double size and wrapped, so it can be read on a phone
const PAGE = { x: 24, w: 720, bottom: 500 };
function wrap(s, width) {
  const out = []; let line = '';
  for (const word of String(s).split(' ').filter(Boolean)) { const next = line ? line + ' ' + word : word; if (line && textW(next, 2) > width) { out.push(line); line = word; } else line = next; }
  if (line) out.push(line); return out;
}
// where each visible row sits: shared by drawing and tapping
function campLayout(pg, cur) {
  const W = pg.art === undefined ? PAGE.w : 440;
  const info = pg.info.flatMap(s => wrap(s, PAGE.w - 40)), top = 78 + info.length * 18 + 6 + (pg.road ? 58 : 0);
  const rows = pg.rows.map(r => { const lines = wrap(r[0], W - 72).map(s => [s, 1]).concat(r[1] ? wrap(r[1], W - 72).map(s => [s, 0]) : []); return { lines, h: lines.length * 18 + 12 }; });
  let first = cur, used = rows[cur].h;
  while (first > 0 && used + rows[first - 1].h <= (PAGE.bottom - top) / 2) used += rows[--first].h;
  let end = cur + 1; while (end < rows.length && used + rows[end].h <= PAGE.bottom - top) used += rows[end++].h;
  while (first > 0 && used + rows[first - 1].h <= PAGE.bottom - top) used += rows[--first].h;
  let y = top; const vis = []; for (let i = first; i < end; i++) { vis.push({ i, y, h: rows[i].h, lines: rows[i].lines }); y += rows[i].h; }
  return { info, vis, more: [first > 0, end < rows.length] };
}
function drawCamp() {
  const pal = WORLDS[KEEPPAL].pal, C = U.camp, pg = C.make(), cur = Math.min(C.cur, pg.rows.length - 1), L = campLayout(pg, cur);
  const s = page(KEEPPAL, pg.title, PAGE.x, 18, PAGE.w, 510), art = pg.art !== undefined, W = art ? 440 : PAGE.w, mid = art ? PAGE.x + W / 2 : VW / 2;
  L.info.forEach((t, i) => T2(t, VW / 2, 62 + i * 18, i ? 1 : 2, 2, pal, 'c'));
  if (pg.road) journey(s, pg.road.route, pg.road.stage, 68 + L.info.length * 18);
  if (art) { panel(478, 96, 254, 396, s); const B = BOSSES[pg.art === null ? 0 : pg.art], sb = shades(B.w), bob = Math.round(Math.sin(U.menuT * 2) * 3); glow(605, 240, 120, sb.m, .55); rectF(sb.stone, 520, 330, 170, 14); ctx.drawImage(bossSprite(B.w, sb.pal), 521, 152 + bob, 168, 168); wrap(B.name, 236).forEach((l, i) => T2(l, 605, 356 + i * 20, s.l, 2, s.pal, 'c')); wrap('WEAK TO ' + B.weakText.toUpperCase(), 236).forEach((l, i) => T2(l, 605, 410 + i * 18, s.gold, 2, s.pal, 'c')); }
  for (const r of L.vis) {
    const sel = r.i === cur; plate(PAGE.x + 12, r.y, W - 24, r.h - 3, sel ? s.l : s.stone, sel ? s.red : s.lo);
    r.lines.forEach(([s, head], j) => T2((sel && !j ? '> ' : '') + s, mid, r.y + 5 + j * 18, sel ? 2 : head ? 2 : 1, 2, pal, 'c'));
  }
  if (L.more[0]) T2('^', PAGE.x + W - 28, L.vis[0].y, 2, 2, pal); if (L.more[1]) T2('v', PAGE.x + W - 28, PAGE.bottom - 18, 2, 2, pal);
  T2('A: OK   B: BACK', VW / 2, 508, 1, 2, pal, 'c');
}
const backRow = () => ['BACK', '', () => { U.camp.back(); sfx('menu'); }];
const sub = (make) => { const prev = U.camp.make, back = U.camp.back; openPage(make, () => openPage(prev, back)); };

function foundPage() {
  const p = hero(), s = U.found || (U.found = { n: 0, c: [(p.cls + 2) % 16, (p.cls + 4) % 16] });
  const next = i => { do s.c[i] = (s.c[i] + 1) % 16; while (s.c[i] === p.cls || s.c[i] === s.c[1 - i]); sfx('menu'); };
  return { title: 'FOUND YOUR FELLOWSHIP', info: [cname(p.cls) + ' IS YOUR HERO FOR GOOD. COMPANIONS MAY CHANGE BETWEEN EXPEDITIONS.', 'EIGHT STAGES MAKE AN EXPEDITION. BRING COMPANIONS HOME TO RECRUIT THEM.'], rows: [
    ['NAME: ' + FNAMES[s.n], 'PRESS A FOR ANOTHER', () => { s.n = (s.n + 1) % FNAMES.length; sfx('menu'); }],
    ['COMPANION: ' + cname(s.c[0]), CLASSES[s.c[0]].hint || '', () => next(0)],
    ['COMPANION: ' + cname(s.c[1]), CLASSES[s.c[1]].hint || '', () => next(1)],
    ['SWEAR THE OATH', 'BEGIN THE CAMPAIGN', () => { Fellow.create(p, FNAMES[s.n], s.c); U.found = null; sfx('win'); openKeep(U.qSlot); }], backRow()] };
}
function guildPage() {
  const p = hero(), F = p.fw, pick = i => { let c = F.comps[i]; do c = (c + 1) % 16; while (c === p.cls || c === F.comps[1 - i]); F.comps[i] = c; Fellow.entry(p, c); SaveManager.save(); sfx('menu'); };
  const line = c => { const m = Fellow.entry(p, c); return 'LEVEL ' + m.level + '  ' + (F.recruited.includes(c) ? 'RECRUITED' : 'PROVISIONAL'); };
  return { title: 'GUILD HALL', info: ['RECRUITED ' + F.recruited.length + ' OF 15 COMPANIONS', 'HERO: ' + cname(p.cls) + '  LEVEL ' + Fellow.entry(p, p.cls).level], rows: [
    ['FIRST COMPANION: ' + cname(F.comps[0]), line(F.comps[0]) + '  - A TO CHANGE', () => pick(0)], ['SECOND COMPANION: ' + cname(F.comps[1]), line(F.comps[1]) + '  - A TO CHANGE', () => pick(1)],
    ['PERSONAL QUESTS', 'ONE FOR EVERY WARRIOR, EACH WITH A LEGENDARY REWARD', () => sub(questsPage)], backRow()] };
}
function questsPage() {
  const p = hero();
  return { title: 'PERSONAL QUESTS', info: ['A WARRIOR MAKES PROGRESS WHILE IN YOUR PARTY'], rows: GOALS.map((g, i) => { const m = Fellow.entry(p, i); return [g[0] + (m.goal ? '  - DONE' : ''), g[1] + '  (' + Math.min(m[g[2]], g[3]) + '/' + g[3] + ')  REWARD: ' + g[4], () => { }]; }).concat([backRow()]) };
}
function armoryPage() {
  const p = hero();
  return { title: 'ARMORY', info: ['CHOOSE WHO TO OUTFIT'], rows: Fellow.party(p).map(c => { const m = Fellow.entry(p, c), b = Fellow.bonus(p, c); return [cname(c) + '  LV ' + m.level, Fellow.maxhp(p, c) / 20 + ' HEARTS  +' + Math.round(b.dmg * 100) + '% DAMAGE  ' + Math.round(b.dr * 100) + '% LESS HARM', () => sub(() => outfitPage(c))]; }).concat([backRow()]) };
}
function outfitPage(c) {
  const p = hero(), m = Fellow.entry(p, c), F = p.fw;
  const worn = ['weapon', 'armor', 'amulet'].map(slot => { const g = gearById(m.gear[slot]); return [slot.toUpperCase() + ': ' + (g ? g.name + ' ' + ROMAN[g.tier] : '-'), g ? fxText(g.fx) + '  - A TO REMOVE' : 'EMPTY', () => { Fellow.unequip(p, c, slot); sfx('menu'); }]; });
  const own = F.inv.map((id, i) => [id, i]).filter(([id]) => { const g = gearById(id); return g.only === undefined || g.only === c; }).map(([id, i]) => { const g = gearById(id); return ['EQUIP ' + g.name + ' ' + ROMAN[g.tier], fxText(g.fx), () => { Fellow.equip(p, c, i); sfx('pick'); }]; });
  return { title: cname(c), info: [own.length ? 'PICK AN ITEM FROM THE VAULT TO WEAR IT' : 'NOTHING IN THE VAULT FITS. BUY OR FIND EQUIPMENT.'], rows: worn.concat(own, [backRow()]) };
}
function merchantPage() {
  const p = hero();
  return { title: 'MERCHANT', info: ['YOUR GOLD: ' + p.fw.bank, 'THE SHELVES CHANGE AFTER EVERY EXPEDITION'], rows: Fellow.stock(p).map(g => [g.name + ' ' + ROMAN[g.tier] + '  -  ' + g.price + ' GOLD', g.slot.toUpperCase() + ': ' + fxText(g.fx), () => { sfx(Fellow.buy(p, g.id) ? 'chest' : 'hurt'); }]).concat([backRow()]) };
}
function vaultPage() {
  const p = hero(), F = p.fw;
  return { title: 'TREASURE VAULT', info: ['YOUR GOLD: ' + F.bank, F.inv.length ? 'PRESS A TWICE TO SELL AN ITEM' : 'THE VAULT IS EMPTY'], rows: F.inv.map((id, i) => { const g = gearById(id), armed = U.sell === i; return [(armed ? 'SELL FOR ' + Math.floor((g.price || 1000) / 3) + '? ' : '') + g.name + ' ' + ROMAN[g.tier], fxText(g.fx), () => { if (armed) { Fellow.sell(p, i); U.sell = -1; sfx('gold'); } else { U.sell = i; sfx('menu'); } }]; }).concat([backRow()]) };
}
function trainPage() {
  const p = hero();
  return { title: 'TRAINING GROUNDS', info: ['SPEND SKILL POINTS. EACH BRANCH HAS FIVE RANKS.'], rows: Fellow.party(p).map(c => { const m = Fellow.entry(p, c); return [cname(c) + ': ' + BRANCH[c] + '  ' + m.rank + '/5', (m.rank >= 5 ? 'MASTERED' : 'NEXT: ' + fxText(SKILLFX[c][m.rank])) + '   POINTS ' + m.sp, () => { sfx(Fellow.train(p, c) ? 'win' : 'hurt'); }]; }).concat([['SPAR IN THE MAZE', 'AN ORDINARY MATCH THAT EARNS XP', () => { QuestSession.begin(U.qSlot); startMatch({ cls: p.cls, cos: p.cos, quest: true }); }], backRow()]) };
}
function hallPage() {
  const p = hero(), F = p.fw, T_ = F.total;
  return { title: 'HALL OF LEGENDS', info: [F.name + '   EXPEDITIONS COMPLETED ' + T_.done + '   RECRUITED ' + F.recruited.length + '/15', 'LIFETIME SCORE ' + T_.score + '   BEST ' + T_.best + '   MONSTERS ' + T_.kills + '   LEGENDS FOUND ' + T_.legend],
    rows: F.hall.map(h => ['EXPEDITION ' + h.n + '  -  ' + (h.win ? 'RETURNED HOME' : 'LOST AT STAGE ' + (h.stages + 1)), h.stages + '/8 STAGES  SCORE ' + h.score + '  ' + h.party.map(cname).join(', '), () => { }]).concat([backRow()]) };
}
function gatePage() {
  const p = hero(), F = p.fw, R = F.run;
  if (!R) return { title: 'EXPEDITION GATE', info: ['EXPEDITION ' + F.exp + ': EIGHT STAGES, ONE ROAD HOME', 'PARTY: ' + Fellow.party(p).map(cname).join(', ')], rows: [['SET OUT', 'YOU CANNOT SHOP OR CHANGE THE PARTY UNTIL IT IS OVER', () => { Expedition.begin(p); U.camp.cur = 0; openPage(gatePage, () => { U.screen = 'qsheet'; }); }], backRow()] };
  const S = R.route[R.stage], O = OBJ[S.type], party = Fellow.party(p);
  return { road: R, title: 'STAGE ' + (R.stage + 1) + ' OF 8', info: [WORLDS[S.world].name + '  -  ' + MODES.find(m => m.id === O.family).name + (O.name === MODES.find(m => m.id === O.family).name ? '' : ': ' + O.name), O.tip + (S.mods.length ? '   CURSE: ' + S.mods.map(m => CURSES[m]).join(', ') : ''), party.map((c, i) => cname(c) + ' ' + Math.round(R.hp[i] * 100) + '%').join('    '), 'CARRIED: ' + R.gold + ' GOLD, ' + R.loot.length + ' ITEMS. LOSE AND YOU KEEP ONLY A QUARTER OF THE GOLD.'],
    rows: [['BEGIN THE STAGE', 'Q OR PORTRAIT: SWITCH WARRIOR.  PAUSE: GIVE ORDERS', () => Expedition.play(p)], ['SAVE AND REST', 'RETURN LATER, RIGHT HERE', () => { U.screen = 'title'; sfx('ok'); }],
      [U.abandon ? 'PRESS A AGAIN TO GIVE UP' : 'ABANDON THE EXPEDITION', 'COUNTS AS A DEFEAT', () => { if (!U.abandon) { U.abandon = 1; sfx('menu'); return; } U.abandon = 0; const rep = { win: false }; Expedition.close(false, rep); openKeep(U.qSlot); }]] };
}
function reportPage() {
  const r = G.report, p = hero();
  const go = () => { if (r.done) { U.keep = null; openKeep(U.qSlot); } else openPage(gatePage, () => { U.screen = 'qsheet'; }); };
  const info = [(r.win ? 'STAGE ' + r.stage + ' CLEARED' : G.why) + '  -  ' + WORLDS[r.world].name, 'SCORE ' + r.score + '   GOLD ' + r.gold + '   XP ' + r.xp + '   MONSTERS ' + r.kills];
  if (r.levels.length) info.push('LEVEL UP: ' + r.levels.join(', '));
  if (r.loot.length) info.push('FOUND: ' + r.loot.join(', '));
  if (r.goals.length) info.push('PERSONAL QUEST COMPLETE: ' + r.goals.join(', '));
  if (r.done) { info.push(r.win ? 'THE FELLOWSHIP IS HOME! ' + r.kept + ' GOLD AND ' + r.lootCount + ' ITEMS BANKED.' : 'THE EXPEDITION IS LOST. YOU KEEP ' + r.kept + ' GOLD AND ALL EXPERIENCE.'); if (r.recruited.length) info.push('NEW RECRUITS: ' + r.recruited.join(', ')); }
  return { title: r.done ? (r.win ? 'VICTORY' : 'DEFEAT') : 'ONWARD', info, back: go, rows: [['CONTINUE', '', go]] };
}
function stageOver() { openPage(reportPage, () => { openKeep(U.qSlot); }); U.tseed = Math.floor(Math.random() * 99999) + 1; }

// ---------- boss fights: any named boss, any warrior ----------
function bossMenuPage() {
  const at = U.camp && U.camp.cur >= 1 && U.camp.cur <= BOSSES.length ? U.camp.cur - 1 : null;
  return { art: at, title: 'BOSS FIGHT', info: ['ONE WARRIOR AGAINST ONE OF THE SEVENTEEN, AT FULL STRENGTH'], rows: [['WARRIOR: ' + cname(U.sel), 'PRESS A FOR THE NEXT ONE', () => { U.sel = (U.sel + 1) % 16; sfx('menu'); }]].concat(BOSSES.map(B => [B.name, WORLDS[B.w].name + '   WEAK TO ' + B.weakText.toUpperCase(), () => { U.world = B.w; startMatch({ cls: U.sel, cos: 0, world: B.w, mode: 'rush', bossFight: true }); }]), [backRow()]) };
}
function setupBossFight(G) {
  G.bossFight = true; G.sched = []; G.dur = 300; G.enemies.length = 0; G.stoneT = 25;
  G.players.forEach((p, i) => { if (i) { p.alive = false; p.out = true; } }); const me = G.players[0]; me.maxhp = me.hp = 160;
  const reach = bfs(STARTS[0].x, STARTS[0].y, (x, y) => !solidT(x, y)); const spots = dropPool(false).filter(([x, y]) => { const d = reach.dist[idx(x, y)]; return d > 9 && d < 18; }); const [x, y] = spots.length ? mrand.pick(spots) : mrand.pick(dropPool(false));
  spawnBoss(G.worldIdx, x, y, false);
}

// ---------- in a stage: party bars, objective, marked ground ----------
function drawPartyHUD() {
  const pal = G.pal, left = Math.max(0, Math.ceil(G.dur + G.bonusTime - G.time)), ss = left % 60;
  rectF(pal[0], 0, 0, VW, HUDH); rectF(pal[1], 0, HUDH - 2, VW, 2);
  T2(Math.floor(left / 60) + ':' + (ss < 10 ? '0' : '') + ss, 384, 6, left <= 30 && Math.floor(G.time * 3) % 2 ? 1 : 2, 3, pal, 'c');
  [0, 160, 458].forEach((x, i) => {
    const p = G.players[i], me = i === G.me;
    if (me) rectF(pal[1], x + 2, 1, 148, 28);
    T2(cname(p.cls), x + 6, 2, me ? 0 : 2, 2, pal);
    if (!p.alive) { T2('FALLEN', x + 6, 18, me ? 0 : 1, 1, pal); return; }
    rectF(pal[0], x + 6, 18, 138, 7); rectF(PCOL[i], x + 7, 19, Math.max(1, Math.round(136 * p.hp / p.maxhp)), 5);
    rectF(pal[0], x + 6, 26, 138, 3); rectF(pal[2], x + 7, 27, Math.round(136 * p.mana / 100), 1);
  });
  T2('ORDER', 620, 3, 1, 1, pal); T2(ORDERS[G.order], 620, 13, 2, 2, pal);
  const Q = G.goal, O = OBJ[G.stage.type], line = O.name + (Q.need > 1 ? '  ' + Math.min(Q.have, Q.need) + '/' + Q.need : ''), w = textW(line, 2) + 12;
  rectF(pal[0], (VW - w) / 2, HUDH, w, 19); T2(line, VW / 2, HUDH + 3, 2, 2, pal, 'c');
}
function drawStageGround() {
  if (!G.stage || G.stage.type !== 'king') return; const [x, y] = G.kingAt, pal = G.pal, on = Math.floor(G.time * 4) % 2;
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (!solidT(x + i, y + j)) rectF(pal[on ? 1 : 2], (x + i) * TS + 6, (y + j) * TS + 6, 4, 4);
}
// taps: keep doors, list rows, and the party bars
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * VW / r.width, y = (e.clientY - r.top) * VH / r.height;
  if (U.screen === 'keep') { const d = DOORS.find(d => Math.abs(d[1] * 2 - x) < 70 && Math.abs(OY + d[2] * 2 - y) < 70); if (d) { Sfx.unlock(); enterDoor(d); } }
  else if (U.screen === 'camp' && !Backup.open) { const C = U.camp, pg = C.make(), row = campLayout(pg, Math.min(C.cur, pg.rows.length - 1)).vis.find(r => y >= r.y && y < r.y + r.h);
    if (row && x > PAGE.x && x < PAGE.x + PAGE.w) { Sfx.unlock(); C.cur = row.i; pg.rows[row.i][2](); } }
  else if (U.screen === 'game' && G && G.stage && y < HUDH) { if (x > 600) Expedition.order(); else { const i = [0, 160, 458].findIndex(a => x >= a && x < a + 150); if (i >= 0) Expedition.take(i); } }
});
