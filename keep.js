'use strict';
// ===== Mystic Keep and every Quest screen around an expedition, plus the in-stage party display =====
let KEEPPAL = 0;   // the keep wears the same world colours as the menus: the last stage played (kept in step with U.world every frame)
const cname = c => CLASSES[c].name;
const openPage = (make, back) => { U.camp = { make, back, cur: 0 }; U.screen = 'camp'; sfx('page'); };
const hero = () => Characters.get(U.qSlot);

// ---------- the keep: a menu headquarters (hq.js). Mid-expedition the road page is shown instead ----------
function openKeep(slot) {
  U.qSlot = slot; const p = hero(); if (!p) return; Expedition.hero = p;
  if (!p.fw) return openPage(foundPage, () => { U.screen = 'quest'; });
  if (p.fw.adv) return openPage(cryptClosed, () => openKeep(slot));   // a save from before 8.6 that was resting inside the large Haunted Crypt
  if (p.fw.run) return openRoad();   // mid-expedition: no shopping, no rearranging
  U.screen = 'keep'; sfx('ok');
}

// the large dungeons were taken out of Quest in 8.6. Gold and items secured there went to the vault at each sanctuary, so nothing has to be moved
function cryptClosed() {
  const F = hero().fw, R = F.adv || {}; if (F.adv) { F.hall.unshift({ n: 0, adv: 1, name: R.name, contract: R.contract, win: false, stages: 0, score: R.gold, kills: R.kills, falls: R.falls, time: R.time, party: Fellow.party(hero()).slice(), worlds: [3] }); F.hall.length = Math.min(F.hall.length, 20); F.adv = null; SaveManager.save(); }
  return { title: 'WELCOME HOME', info: ['THE LARGE CRYPT DUNGEON HAS CLOSED.', 'EVERYTHING YOU SECURED THERE IS YOURS.', 'THE EXPEDITION GATE IS OPEN.'], rows: [['ENTER MYSTIC KEEP', '', () => openKeep(U.qSlot)]] };
}

// ---------- the right-hand panel: who or what the chosen row is about ----------
const SX = 605;
const sideText = (s, text, y, col, max) => wrap(text, 232).slice(0, max || 3).forEach((l, i) => T2(l, SX, y + i * 18, col === undefined ? s.l : col, 2, s.pal, 'c'));
const pips = (s, have, of, y) => { for (let i = 0; i < of; i++) plate(SX - of * 14 + i * 28 + 2, y, 24, 16, i < have ? s.l : s.stone, i < have ? s.red : s.d); };
const meter = (s, have, of, y) => { rectF(s.stone, SX - 101, y, 202, 14); rectF(s.d, SX - 99, y + 2, 198, 10); rectF(s.gold, SX - 99, y + 2, Math.round(198 * Math.min(1, have / of)), 10); };
function stand(s, c, y) { glow(SX, y + 44, 80, s.m, .45); rectF(s.stone, SX - 56, y + 82, 112, 8); rectF(s.gold, SX - 44, y + 78, 88, 4); warrior(KEEPPAL, c, c === hero().cls ? hero().cos : 0, SX, y - 6, 88); }
function fighterSide(c) {
  return (s, y) => { const p = hero(), m = Fellow.entry(p, c), b = Fellow.bonus(p, c);
    stand(s, c, y + 16); sideText(s, cname(c), y + 116, s.l, 1); sideText(s, 'LEVEL ' + m.level, y + 136, s.gold, 1);
    sideText(s, Fellow.maxhp(p, c) / 20 + ' HEARTS', y + 164, s.l, 1); sideText(s, '+' + Math.round(b.dmg * 100) + '% DAMAGE', y + 184, s.l, 1); sideText(s, Math.round(b.dr * 100) + '% LESS HARM', y + 204, s.l, 1);
    SLOTS.forEach((slot, i) => { const g = gearById(m.gear[slot]), x = SX - 75 + (i % 4) * 50, yy = y + 230 + (i >> 2) * 48; plate(x - 22, yy, 44, 44, g ? Equip.rarity(g).c : s.stone, s.d); gearIcon(s, slot, x, yy + 22, g ? Equip.rarity(g).c : s.stone, .75); }); };
}
function gearIcon(s, slot, x, y, col, k) {
  k = k || 1; const r = (dx, dy, w, h, c) => rectF(c || col, x + dx * k, y + dy * k, w * k, h * k);
  if (slot === 'weapon') { r(-3, -20, 6, 28); r(-1, -23, 2, 3); r(-12, 8, 24, 5); r(-2, 13, 4, 8); r(-4, 20, 8, 3); }
  else if (slot === 'armor') { r(-18, -18, 12, 12); r(6, -18, 12, 12); r(-12, -14, 24, 34); r(-4, -18, 8, 6, s.d); r(-2, -6, 4, 18, s.d); }
  else if (slot === 'helmet') { r(-12, -18, 24, 8); r(-16, -10, 32, 22); r(-10, -2, 20, 5, s.d); r(-3, 3, 6, 9, s.d); r(-3, -22, 6, 5); }
  else if (slot === 'gloves') { r(-12, -4, 24, 18); r(-12, -18, 5, 15); r(-5, -20, 5, 17); r(2, -18, 5, 15); r(9, -12, 5, 12); r(-10, 16, 20, 5); }
  else if (slot === 'boots') { r(-12, -20, 13, 28); r(-12, 8, 26, 9); r(-14, 17, 30, 4); r(-12, -14, 13, 3, s.d); }
  else if (slot === 'ring') { r(-12, -4, 24, 5); r(-14, 0, 6, 14); r(8, 0, 6, 14); r(-10, 13, 20, 6); r(-6, -18, 12, 12); r(-3, -15, 5, 5, s.d); }
  else if (slot === 'relic') { r(-4, -20, 8, 6); r(-12, -14, 24, 6); r(-14, -8, 28, 18); r(-6, -5, 12, 12, s.d); r(-2, -2, 4, 6); r(-10, 10, 20, 4); r(-14, 14, 28, 5); }
  else { r(-14, -20, 3, 16); r(11, -20, 3, 16); r(-11, -6, 6, 6); r(5, -6, 6, 6); r(-8, 0, 16, 18); r(-4, 4, 8, 8, s.d); }
}
function itemSide(g, under) {
  return (s, y) => { if (!g) return emptySide(s, y);
    glow(SX, y + 88, 90, s.m, .5); plate(SX - 62, y + 26, 124, 124, s.gold, s.d); gearIcon(s, g.slot, SX, y + 88, s.l, 2);
    sideText(s, g.name, y + 164, s.l, 2); sideText(s, Equip.rarity(g).n + ' ' + g.slot.toUpperCase(), y + 206, Equip.rarity(g).c, 1); let yy = y + 228; for (const t of Equip.lines(g)) for (const l of wrap1(t, 210)) { if (yy < y + 298) T2(l, SX, yy, s.gold, 1, s.pal, 'c'); yy += 12; } if (under) sideText(s, under, y + 304, s.dim, 2); };
}
const emptySide = (s, y) => { plate(SX - 62, y + 60, 124, 100, s.stone, s.d); rectF(s.gold, SX - 40, y + 96, 80, 8); rectF(s.stone, SX - 44, y + 104, 88, 44); rectF(s.gold, SX - 7, y + 104, 14, 16); sideText(s, 'TREASURE AND TRADE', y + 184, s.dim, 2); };
function partySide(s, y) {
  const p = hero(), F = p.fw; glow(SX, y + 80, 110, s.m, .4);
  Fellow.party(p).forEach((c, i) => warrior(KEEPPAL, c, i ? 0 : p.cos, SX + [0, -74, 74][i], y + (i ? 56 : 24), i ? 56 : 80, PCOL[0]));
  sideText(s, F.name, y + 148, s.l, 2); sideText(s, 'RECRUITED ' + F.recruited.length + ' OF 15', y + 196, s.gold, 1); meter(s, F.recruited.length, 15, y + 222);
}
function trophySide(s, y) {
  const T_ = hero().fw.total; glow(SX, y + 80, 100, s.m, .5 + .1 * Math.sin(U.menuT * 3));
  rectF(s.gold, SX - 36, y + 30, 72, 44); rectF(s.gold, SX - 26, y + 74, 52, 14); rectF(s.gold, SX - 7, y + 88, 14, 30); rectF(s.gold, SX - 30, y + 118, 60, 12); rectF(s.l, SX - 28, y + 36, 8, 32);
  for (const d of [-1, 1]) { rectF(s.gold, SX + d * 36 - (d < 0 ? 16 : 0), y + 36, 16, 6); rectF(s.gold, SX + d * 52 - (d < 0 ? 0 : 6), y + 36, 6, 28); rectF(s.gold, SX + d * 36 - (d < 0 ? 16 : 0), y + 58, 16, 6); }
  sideText(s, 'EXPEDITIONS ' + T_.done, y + 156, s.l, 1); sideText(s, 'BEST SCORE ' + T_.best, y + 182, s.gold, 1); sideText(s, 'MONSTERS ' + T_.kills, y + 208, s.l, 1); sideText(s, 'LEGENDS ' + T_.legend, y + 234, s.l, 1);
}
function questSide(i) {
  return (s, y) => { const g = GOALS[i], m = Fellow.entry(hero(), i), have = Math.min(m[g[2]], g[3]); stand(s, i, y + 16);
    sideText(s, cname(i), y + 116, s.l, 1); sideText(s, g[1], y + 142, s.gold, 2); meter(s, have, g[3], y + 186); sideText(s, m.goal ? 'COMPLETE' : have + ' OF ' + g[3], y + 208, s.l, 1); sideText(s, 'REWARD: ' + g[4], y + 242, s.dim, 3); };
}

// ---------- list pages ----------
function updateCamp() {
  if (Backup.open || Cloud.open) return;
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
  const W = pg.art === undefined && !pg.side ? PAGE.w : 440;
  const info = pg.info.flatMap(s => wrap(s, PAGE.w - 40)), top = 78 + info.length * 18 + 6 + (pg.road ? 58 : 0);
  const rows = pg.rows.map(r => { const lines = wrap(r[0], W - 72).map(s => [s, 1]).concat(r[1] ? wrap(r[1], W - 72).map(s => [s, 0]) : []); return { lines, h: lines.length * 18 + 12 }; });
  let first = cur, used = rows[cur].h;
  while (first > 0 && used + rows[first - 1].h <= (PAGE.bottom - top) / 2) used += rows[--first].h;
  let end = cur + 1; while (end < rows.length && used + rows[end].h <= PAGE.bottom - top) used += rows[end++].h;
  while (first > 0 && used + rows[first - 1].h <= PAGE.bottom - top) used += rows[--first].h;
  let y = top; const vis = []; for (let i = first; i < end; i++) { vis.push({ i, y, h: rows[i].h, lines: rows[i].lines }); y += rows[i].h; }
  return { info, vis, top, W, more: [first > 0, end < rows.length] };
}
function drawCamp() {
  const pal = WORLDS[KEEPPAL].pal, C = U.camp, pg = C.make(), cur = Math.min(C.cur, pg.rows.length - 1), L = campLayout(pg, cur);
  const s = page(KEEPPAL, pg.title, PAGE.x, 18, PAGE.w, 510), art = pg.art !== undefined, W = L.W, mid = W < PAGE.w ? PAGE.x + W / 2 : VW / 2;
  L.info.forEach((t, i) => T2(t, VW / 2, 62 + i * 18, i ? 1 : 2, 2, pal, 'c'));
  if (pg.road) journey(s, pg.road.route, pg.road.stage, 68 + L.info.length * 18);
  if (art) { panel(478, 96, 254, 396, s); const B = BOSSES[pg.art === null ? 0 : pg.art], sb = shades(B.w), bob = Math.round(Math.sin(U.menuT * 2) * 3); glow(605, 240, 120, sb.m, .55); rectF(sb.stone, 520, 330, 170, 14); ctx.drawImage(bossSprite(B.w, sb.pal), 521, 152 + bob, 168, 168); wrap(B.name, 236).forEach((l, i) => T2(l, 605, 356 + i * 20, s.l, 2, s.pal, 'c')); wrap('WEAK TO ' + B.weakText.toUpperCase(), 236).forEach((l, i) => T2(l, 605, 410 + i * 18, s.gold, 2, s.pal, 'c')); }
  if (pg.side) { panel(478, L.top, 254, 494 - L.top, s); pg.side(s, L.top, cur); }
  for (const r of L.vis) {
    const sel = r.i === cur; plate(PAGE.x + 12, r.y, W - 24, r.h - 3, sel ? s.l : s.stone, sel ? s.red : s.lo);
    r.lines.forEach(([s, head], j) => T2((sel && !j ? '> ' : '') + s, mid, r.y + 5 + j * 18, sel || head ? 2 : shades(KEEPPAL).dim, 2, pal, 'c'));
  }
  if (L.more[0]) T2('^', PAGE.x + W - 28, L.vis[0].y, 2, 2, pal); if (L.more[1]) T2('v', PAGE.x + W - 28, PAGE.bottom - 18, 2, 2, pal);
  T2('A: OK   B: BACK', VW / 2, 508, 1, 2, pal, 'c');
}
const backRow = () => ['BACK', '', () => { U.camp.back(); sfx('menu'); }];
const sub = (make) => { const prev = U.camp.make, back = U.camp.back; openPage(make, () => openPage(prev, back)); };

function foundPage() {
  const p = hero(), s = U.found || (U.found = { n: 0, c: [(p.cls + 2) % 16, (p.cls + 4) % 16] });
  const next = i => { do s.c[i] = (s.c[i] + 1) % 16; while (s.c[i] === p.cls || s.c[i] === s.c[1 - i]); sfx('menu'); };
  return { title: 'FOUND YOUR FELLOWSHIP', info: [cname(p.cls) + ' IS YOUR HERO FOR GOOD. COMPANIONS MAY CHANGE BETWEEN EXPEDITIONS.', 'SIX STAGES MAKE AN EXPEDITION. BRING COMPANIONS HOME TO RECRUIT THEM.'], rows: [
    ['NAME: ' + (s.own || FNAMES[s.n]), 'PRESS A FOR ANOTHER', () => { s.own = null; s.n = (s.n + 1) % FNAMES.length; sfx('menu'); }],
    ['WRITE YOUR OWN NAME', 'ANY NAME YOU LIKE', () => Naming.open(s.own || FNAMES[s.n], n => { s.own = n; })],
    ['COMPANION: ' + cname(s.c[0]), CLASSES[s.c[0]].hint || '', () => next(0)],
    ['COMPANION: ' + cname(s.c[1]), CLASSES[s.c[1]].hint || '', () => next(1)],
    ['SWEAR THE OATH', 'BEGIN THE CAMPAIGN', () => { Fellow.create(p, s.own || FNAMES[s.n], s.c); U.found = null; sfx('win'); openKeep(U.qSlot); }], backRow()] };
}
function guildPage() {
  const p = hero(), F = p.fw, pick = i => { let c = F.comps[i]; do c = (c + 1) % 16; while (c === p.cls || c === F.comps[1 - i]); F.comps[i] = c; Fellow.entry(p, c); SaveManager.save(); sfx('menu'); };
  const line = c => { const m = Fellow.entry(p, c); return 'LEVEL ' + m.level + '  ' + (F.recruited.includes(c) ? 'RECRUITED' : 'PROVISIONAL'); };
  return { side: partySide, title: 'GUILD HALL', info: ['RECRUITED ' + F.recruited.length + ' OF 15 COMPANIONS', 'HERO: ' + cname(p.cls) + '  LEVEL ' + Fellow.entry(p, p.cls).level + '.  A CHANGES A COMPANION.'], rows: [
    ['FIRST COMPANION: ' + cname(F.comps[0]), line(F.comps[0]), () => pick(0)], ['SECOND COMPANION: ' + cname(F.comps[1]), line(F.comps[1]), () => pick(1)],
    ['PERSONAL QUESTS', 'ONE FOR EVERY WARRIOR, EACH WITH A LEGENDARY REWARD', () => sub(questsPage)], backRow()] };
}
function questsPage() {
  const p = hero();
  const at = U.camp ? Math.min(U.camp.cur, GOALS.length - 1) : 0;
  return { side: questSide(at), title: 'PERSONAL QUESTS', info: ['A WARRIOR MAKES PROGRESS WHILE IN YOUR PARTY'], rows: GOALS.map((g, i) => { const m = Fellow.entry(p, i); return [g[0] + (m.goal ? '  - DONE' : ''), g[1] + '  (' + Math.min(m[g[2]], g[3]) + '/' + g[3] + ')  REWARD: ' + g[4], () => { }]; }).concat([backRow()]) };
}
function armoryPage() {
  const p = hero();
  const who = Fellow.party(p)[U.camp ? U.camp.cur : 0];
  return { side: fighterSide(who === undefined ? p.cls : who), title: 'ARMORY', info: ['CHOOSE WHO TO OUTFIT'], rows: Fellow.party(p).map(c => { const m = Fellow.entry(p, c), b = Fellow.bonus(p, c); return [cname(c) + '  LV ' + m.level, Fellow.maxhp(p, c) / 20 + ' HEARTS  +' + Math.round(b.dmg * 100) + '% DAMAGE', () => sub(() => outfitPage(c))]; }).concat([backRow()]) };
}
function outfitPage(c) {
  const p = hero(), m = Fellow.entry(p, c), F = p.fw;
  const worn = SLOTS.map(slot => { const g = gearById(m.gear[slot]); return [slot.toUpperCase() + ': ' + (g ? g.name : '-'), g ? Equip.rarity(g).n + ', ' + Equip.brief(g) + '  - A TO REMOVE' : 'EMPTY', () => { Fellow.unequip(p, c, slot); sfx('menu'); }]; });
  const own = vaultOf(F).filter(o => Fellow.fits(o.g, c)).map(({ g, i }) => ['EQUIP ' + g.name, Equip.rarity(g).n + ' ' + g.slot.toUpperCase() + ', ' + Equip.brief(g), () => { Fellow.equip(p, c, i); sfx('equip'); }]);
  return { side: fighterSide(c), title: cname(c), info: [own.length ? 'PICK AN ITEM FROM THE VAULT TO WEAR IT' : 'NOTHING IN THE VAULT FITS. BUY OR FIND EQUIPMENT.'], rows: worn.concat(own, [backRow()]) };
}
function merchantPage() {
  const p = hero();
  const pick = Fellow.stock(p)[U.camp ? U.camp.cur : 0];
  return { side: itemSide(pick, pick && (p.fw.bank >= pick.price ? 'PRICE ' + pick.price : 'YOU NEED ' + (pick.price - p.fw.bank) + ' MORE GOLD')), title: 'MERCHANT', info: ['YOUR GOLD: ' + p.fw.bank, 'THE SHELVES CHANGE AFTER EVERY EXPEDITION'], rows: Fellow.stock(p).map(g => [g.name + '  -  ' + g.price + ' GOLD', Equip.rarity(g).n + ' ' + g.slot.toUpperCase() + ': ' + Equip.text(g), () => { sfx(Fellow.buy(p, g.id) ? 'buy' : 'denied'); }]).concat([backRow()]) };
}
function vaultPage() {
  const p = hero(), F = p.fw;
  const L = vaultOf(F), held = (L[U.camp ? U.camp.cur : 0] || {}).g;
  return { side: itemSide(held, held && 'SELLS FOR ' + Fellow.value(held)), title: 'TREASURE VAULT', info: ['YOUR GOLD: ' + F.bank, F.inv.length ? 'PRESS A TWICE TO SELL AN ITEM' : 'THE VAULT IS EMPTY'], rows: L.map(({ g, i }) => { const armed = U.sell === i; return [(armed ? 'SELL FOR ' + Fellow.value(g) + '? ' : '') + g.name, Equip.rarity(g).n + ', ' + Equip.text(g), () => { if (armed) { Fellow.sell(p, i); U.sell = -1; sfx('buy'); } else { U.sell = i; sfx('menu'); } }]; }).concat([backRow()]) };
}
function hallPage() {
  const p = hero(), F = p.fw, T_ = F.total;
  return { side: trophySide, title: 'HALL OF LEGENDS', info: [F.name + '   EXPEDITIONS COMPLETED ' + T_.done + '   RECRUITED ' + F.recruited.length + '/15', 'LIFETIME SCORE ' + T_.score + '   BEST ' + T_.best + '   MONSTERS ' + T_.kills + '   LEGENDS FOUND ' + T_.legend],
    rows: F.hall.map(h => h.adv ? [...Adventure.hallLine(h), () => { }] : ['EXPEDITION ' + h.n + '  -  ' + (h.win ? 'RETURNED HOME' : 'LOST AT STAGE ' + (h.stages + 1)), h.stages + '/' + (h.of || 8) + ' STAGES  SCORE ' + h.score + '  ' + h.party.map(cname).join(', '), () => { }]).concat([backRow()]) };
}
function gatePage() {
  const p = hero(), F = p.fw, R = F.run;
  if (!R) return { title: 'EXPEDITION GATE', info: ['EXPEDITION ' + F.exp + ', ' + rankOf(F.exp) + ': SIX STAGES, ONE ROAD HOME', 'PARTY: ' + Fellow.party(p).map(cname).join(', ')], rows: [['SET OUT', 'YOU CANNOT SHOP OR CHANGE THE PARTY UNTIL IT IS OVER', () => { Expedition.begin(p); U.camp.cur = 0; openPage(gatePage, () => { U.screen = 'qsheet'; }); }], backRow()] };
  const S = R.route[R.stage], O = OBJ[S.type], party = Fellow.party(p);
  return { road: R, title: 'STAGE ' + (R.stage + 1) + ' OF ' + Expedition.long(R), info: [WORLDS[S.world].name + '  -  ' + FAMILY(O.family).name + (O.name === FAMILY(O.family).name ? '' : ': ' + O.name), O.tip + (S.type === 'treasure' ? '   BANK ' : S.type === 'hunt' ? '   REACH ' : '') + (Expedition.aim(S.type, R.stage, F.exp) || '') + (S.mods.length ? '   CURSE: ' + S.mods.map(m => CURSES[m]).join(', ') : ''), party.map((c, i) => cname(c) + ' ' + Math.round(R.hp[i] * 100) + '%').join('    '), 'CARRIED: ' + R.gold + ' GOLD, ' + R.loot.length + ' ITEMS. LOSE AND YOU KEEP ONLY A QUARTER OF THE GOLD.'],
    rows: [['BEGIN THE STAGE', 'Q OR PORTRAIT: SWITCH WARRIOR.  MENU: GIVE ORDERS', () => Expedition.play(p)], ['SAVE AND REST', 'RETURN LATER, RIGHT HERE', () => { U.screen = 'title'; sfx('ok'); }],
      [U.abandon ? 'PRESS A AGAIN TO GIVE UP' : 'ABANDON THE EXPEDITION', 'COUNTS AS A DEFEAT', () => { if (!U.abandon) { U.abandon = 1; sfx('menu'); return; } U.abandon = 0; const rep = { win: false }; Expedition.close(false, rep); openKeep(U.qSlot); }]] };
}
function reportPage() {
  const r = G.report, p = hero();
  const go = () => { if (r.done) { U.keep = null; openKeep(U.qSlot); } else openRoad(); };
  const info = [(r.win ? 'STAGE ' + r.stage + ' CLEARED' : G.why) + '  -  ' + WORLDS[r.world].name, 'SCORE ' + r.score + '   GOLD ' + r.gold + '   XP ' + r.xp + '   MONSTERS ' + r.kills];
  if (r.levels.length) info.push('LEVEL UP: ' + r.levels.join(', '));
  if (r.loot.length) info.push('FOUND: ' + r.loot.join(', '));
  if (r.goals.length) info.push('PERSONAL QUEST COMPLETE: ' + r.goals.join(', '));
  if (r.done) { info.push(r.win ? 'THE FELLOWSHIP IS HOME! ' + r.kept + ' GOLD AND ' + r.lootCount + ' ITEMS BANKED.' : 'THE EXPEDITION IS LOST. YOU KEEP ' + r.kept + ' GOLD AND ALL EXPERIENCE.'); if (r.recruited.length) info.push('NEW RECRUITS: ' + r.recruited.join(', ')); }
  return { title: r.done ? (r.win ? 'VICTORY' : 'DEFEAT') : 'ONWARD', info, back: go, rows: [['CONTINUE', '', go]] };
}
function stageOver() { openReport(); U.tseed = Math.floor(Math.random() * 99999) + 1; }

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
  T2(G.online && !G.adv ? Math.floor(G.time / 60) + ':' + String(Math.floor(G.time) % 60).padStart(2, '0') : G.adv ? Adventure.clockText() : Math.floor(left / 60) + ':' + (ss < 10 ? '0' : '') + ss, 384, 6, left <= 30 && Math.floor(G.time * 3) % 2 ? 1 : 2, 3, pal, 'c');
  [0, 160, 458].forEach((x, i) => {
    const p = G.players[i], me = i === G.me;
    if (me) rectF(pal[1], x + 2, 1, 148, 28);
    T2(cname(p.cls), x + 6, 2, me ? 0 : 2, 2, pal);
    if (!p.alive) { T2(G.teams ? Teams.down(p) : 'FALLEN', x + 6, 18, me ? 0 : 1, 1, pal); return; }
    rectF(pal[0], x + 6, 18, 138, 7); rectF(colOf(p), x + 7, 19, Math.max(1, Math.round(136 * p.hp / p.maxhp)), 5);
    rectF(pal[0], x + 6, 26, 138, 3); rectF(pal[2], x + 7, 27, Math.round(136 * p.mana / 100), 1);
  });
  T2('ORDER', 620, 3, 1, 1, pal); T2(ORDERS[G.order], 620, 13, 2, 2, pal); orderPix(ORDERS[G.order], 706, 8, 2, (x, y, w, h) => rectF(pal[2], x, y, w, h));
  drawStageLine();
}
function drawStageLine() {
  const pal = G.pal, Q = G.goal, O = OBJ[G.stage.type], line = G.online && !G.adv ? (Q.need > 1 ? 'MONSTERS ' + Q.have + ' OF ' + Q.need : 'THE GRIM REAPER') : G.adv ? Adventure.objective() : G.seals ? '' : O.name + (Q.need > 1 ? '  ' + Math.min(Q.have, Q.need) + '/' + Q.need : ''), w = textW(line, 2) + 12;
  if (G.rush) return Vaults.hud(G.players[G.me]); if (G.hunt) return Hunter.hud(G.players[G.me]); if (G.seals) return Seals.hud(G.players[G.me]); if (G.jail) return Jail.hud(G.players[G.me]); if (G.brk) return Breakout.hud(G.players[G.me]); if (G.lms) return Stand.hud(G.players[G.me]); if (G.siege) return Siege.hud(); if (G.royale) return Royale.hud(G.players[G.me]); rectF(pal[0], (VW - w) / 2, HUDH, w, 19); T2(line, VW / 2, HUDH + 3, 2, 2, pal, 'c');
}
function drawStageGround() {
  if (!G.stage || G.stage.type !== 'king') return; const [x, y] = G.kingAt, pal = G.pal, on = Math.floor(G.time * 4) % 2;
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (!solidT(x + i, y + j)) rectF(pal[on ? 1 : 2], (x + i) * TS + 6, (y + j) * TS + 6, 4, 4);
}
// taps: keep doors, list rows, and the party bars
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * SW / r.width - (SW - VW) / 2, y = (e.clientY - r.top) * VH / r.height;
  if (U.screen === 'camp' && !Backup.open && !Cloud.open) { const C = U.camp, pg = C.make(), row = campLayout(pg, Math.min(C.cur, pg.rows.length - 1)).vis.find(r => y >= r.y && y < r.y + r.h);
    if (row && x > PAGE.x && x < PAGE.x + (pg.side || pg.art !== undefined ? 440 : PAGE.w)) { Sfx.unlock(); C.cur = row.i; pg.rows[row.i][2](); } }
  else if (U.screen === 'game' && G && G.stage && y < HUDH && !hudFull() && !splitOn()) { if (x > 600) Expedition.order(); else { const i = [0, 160, 458].findIndex(a => x >= a && x < a + 150); if (i >= 0) Expedition.take(i); } }
});
