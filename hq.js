'use strict';
// ===== Mystic Keep as a menu headquarters: no walking. Every place is a screen with its own illustrated, animated backdrop. =====
// Screens: 'keep' = the dashboard, 'hq' = one destination (U.hq.dest). Campaign data and rules live in fellowship.js / expedition.js and are unchanged.
const hqs = () => U.hq || (U.hq = { dest: null, hr: 0, hc: 0, c: {}, who: 0, f: { slot: 1, zone: 'cards', g: 0 }, sell: -1 });
const openHQ = id => { const H = hqs(); H.dest = id; H.marketConfirm = null; H.sell = -1; H.slot = null; H.fresh = null; H.note = null; U.screen = 'hq'; sfx('page'); };
const backHQ = () => { if (hqs().dest === 'blackmarket' || hqs().dest === 'apothecary') { openHQ('merchant'); return; } if (hqs().dest === 'echoes') { openHQ('hall'); return; } U.screen = 'keep'; sfx('menu'); };
const win = (n, cur, vis) => Math.max(0, Math.min(n - vis, cur - Math.floor(vis / 2)));
const partyOf = p => Fellow.party(p);
const fitK = (t, w, k) => { k = k || 2; while (k > 1 && textW(t, k) > w) k--; return k; };

// ---------- persistent header: campaign information on every Keep screen ----------
function hqHead(s, p) {
  const F = p.fw, tw = textW('MYSTIC KEEP', 3); plate(8, 4, 752, 34, s.gold, s.lo);
  T2('MYSTIC KEEP', 24, 10, s.l, 3, s.pal);
  const e = 'EXPEDITION ' + F.exp, ew = textW(e, 2) + 28, ex = 24 + tw + 36; plate(ex, 9, ew, 24, s.stone, s.d); T2(e, ex + ew / 2, 15, s.l, 2, s.pal, 'c');
  rectF(s.gold, 560, 15, 12, 12); rectF(s.l, 563, 18, 6, 6); T2('GOLD', 580, 14, s.dim, 2, s.pal); T2(String(F.bank), 748, 10, s.gold, 3, s.pal, 'r');
}

// ---------- illustrated, animated backdrops (all dark behind the controls so text stays readable) ----------
const flick = (i, sp) => .5 + .5 * Math.sin(U.menuT * (sp || 9) + i * 1.9);
function banners(s, xs) { for (const x of xs) { rectF(s.gold, x - 2, 46, 32, 4); rectF(s.red, x, 50, 28, 66); for (let i = 0; i < 6; i++) rectF(s.red, x + i * 2, 116 + i * 2, 28 - i * 4, 2); rectF(s.gold, x + 12, 66, 4, 26); rectF(s.gold, x + 7, 74, 14, 4); } }
const SCN = {
  dash(s) { banners(s, [60, 678]); torch(120, 112, s, 0, 1.2); torch(VW - 120, 112, s, 1, 1.2); },
  fellowship(s) { banners(s, [44, 96, 600, 652]); torch(160, 118, s, 0, 1.2); torch(VW - 160, 118, s, 1, 1.2); },
  armory(s) {
    rectF(s.stone, 34, 50, 164, 84); rectF(s.hi, 34, 50, 164, 6); rectF(s.d, 48, 62, 136, 72);
    for (let i = 0; i < 9; i++) { const h = 16 + Math.round(flick(i, 8) * 22 + hash(i) * 10); rectF(i % 3 === 0 ? s.l : i % 3 === 1 ? s.gold : s.m, 52 + i * 14, 134 - h, 12, h); }
    glow(116, 112, 110, s.m, .4 + .1 * flick(0, 6));
    rectF(s.hi, 566, 96, 150, 12); rectF(s.stone, 552, 100, 20, 8); rectF(s.stone, 606, 108, 72, 12); rectF(s.stone, 592, 120, 100, 12); rectF(s.gold, 566, 96, 150, 2);
    for (let i = 0; i < 18; i++) { const t = (U.menuT * .5 + hash(i) * 3) % 1; ctx.globalAlpha = 1 - t; rectF(i % 2 ? s.gold : s.l, 90 + hash(i + 4) * 70 + Math.sin(i + U.menuT * 3) * 18, 120 - t * 84, 2, 2); } ctx.globalAlpha = 1;
    for (const x of [300, 470]) for (let y = 40; y < 84; y += 8) rectF(s.hi, x, y, 4, 6);
    rectF(s.stone, 292, 84, 20, 14); rectF(s.stone, 462, 84, 20, 14);
  },
  merchant(s) {
    for (const x0 of [36, 560]) for (const y of [70, 112]) {
      rectF(s.hi, x0, y + 12, 176, 6);
      for (let i = 0; i < 8; i++) { const h = 14 + Math.floor(hash(i + y + x0) * 10); rectF(i % 3 === 0 ? s.red : s.stone, x0 + 6 + i * 21, y + 12 - h, 14, h); rectF(s.gold, x0 + 10 + i * 21, y + 12 - h - 4, 6, 4); }
    }
    for (const x of [260, 500]) { rectF(s.hi, x - 8, 112, 16, 6); rectF(s.l, x - 3, 96, 6, 16); const h = 7 + Math.round(flick(x) * 4); rectF(s.gold, x - 3, 96 - h, 6, h); rectF(s.l, x - 1, 96 - h + 2, 2, h - 2); glow(x, 90, 54, s.m, .3 + .1 * flick(x, 11)); }
  },
  blackmarket(s) {
    for (const x of [28, 568]) {
      rectF(s.d, x, 54, 172, 76); rectF(s.hi, x, 54, 172, 4); rectF(s.stone, x, 124, 172, 6);
      for (let i = 0; i < 5; i++) { const xx = x + 14 + i * 31; rectF(s.red, xx, 70, 22, 44); rectF(s.gold, xx + 3, 73, 16, 3); rectF(s.hi, xx + 6, 106, 10, 4); }
      for (let i = 0; i < 8; i++) { const xx = x + 5 + i * 21; rectF(s.gold, xx, 54, 12, 4); }
    }
    for (const x of [254, 514]) { rectF(s.stone, x - 12, 60, 24, 50); rectF(s.gold, x - 9, 65, 18, 4); rectF(s.l, x - 3, 77, 6, 19); glow(x, 88, 52, s.m, .22 + .08 * flick(x)); }
  },
  training(s) {
    for (const cx of [120, 648]) {
      glow(cx, 92, 80, s.m, .3); for (let i = 0; i < 14; i++) { const a = U.menuT * .5 + i * Math.PI * 2 / 14; rectF(i % 2 ? s.gold : s.hi, cx + Math.cos(a) * 44 - 3, 92 + Math.sin(a) * 40 - 3, 6, 6); }
      for (let i = 0; i < 4; i++) { const a = -U.menuT * .8 + i * Math.PI / 2; rectF(s.l, cx + Math.cos(a) * 24 - 2, 92 + Math.sin(a) * 22 - 2, 4, 4); } rectF(s.gold, cx - 3, 89, 6, 6);
    }
    for (const x of [250, 490]) { rectF(s.hi, x, 56, 4, 70); rectF(s.hi, x - 14, 62, 32, 4); rectF(s.hi, x - 10, 80, 24, 4); }
  },
  vault(s) {
    for (const x0 of [24, 540]) for (let r = 0; r < 5; r++) for (let i = 0; i < 9 - r * 2; i++) { rectF(((i + r) % 3) ? s.gold : s.l, x0 + 20 + r * 14 + i * 14, 124 - r * 10, 12, 8); rectF(s.red, x0 + 20 + r * 14 + i * 14, 130 - r * 10, 12, 2); }
    for (const x of [250, 490]) { rectF(s.stone, x, 92, 40, 30); rectF(s.hi, x, 92, 40, 6); rectF(s.gold, x + 16, 100, 8, 10); }
    for (let i = 0; i < 12; i++) { const k = (U.menuT * .7 + hash(i) * 5) % 1; if (k < .3) { ctx.globalAlpha = 1 - k / .3; const x = 40 + hash(i + 3) * 690, y = 60 + hash(i + 8) * 70; rectF(s.l, x - 1, y - 4, 2, 9); rectF(s.l, x - 4, y - 1, 9, 2); ctx.globalAlpha = 1; } }
  },
  hall(s) {
    for (const x of [40, 180, 548, 688]) { rectF(s.stone, x, 74, 40, 62); rectF(s.hi, x - 4, 70, 48, 6); rectF(s.hi, x - 4, 134, 48, 4); rectF(s.hi, x + 14, 40, 12, 12); rectF(s.hi, x + 8, 52, 24, 22); rectF(s.gold, x + 10, 54, 20, 2); }
    ctx.globalAlpha = .07 + .03 * flick(1, 2); ctx.fillStyle = s.l; for (const x of [260, 380, 500]) { ctx.beginPath(); ctx.moveTo(x, 40); ctx.lineTo(x + 30, 40); ctx.lineTo(x + 90, 140); ctx.lineTo(x + 40, 140); ctx.fill(); } ctx.globalAlpha = 1;
    banners(s, [112, 628]);
  },
  bestiary(s) {
    for (const x0 of [30, 566]) for (let y = 56; y < 130; y += 36) { rectF(s.hi, x0, y + 30, 172, 5); for (let i = 0; i < 11; i++) { const h = 20 + Math.floor(hash(i * 3 + y + x0) * 10); rectF([s.red, s.gold, s.stone][i % 3], x0 + 4 + i * 15, y + 30 - h, 11, h); } }
    for (const x of [262, 494]) { rectF(s.hi, x - 6, 114, 12, 8); rectF(s.l, x - 2, 98, 4, 16); rectF(s.gold, x - 2, 90 - Math.round(flick(x) * 3), 4, 8); glow(x, 92, 50, s.m, .3 + .1 * flick(x, 10)); }
    rectF(s.stone, 330, 96, 108, 34); rectF(s.l, 334, 90, 48, 34); rectF(s.l, 386, 90, 48, 34); rectF(s.d, 382, 90, 4, 34);
  },
  gate(s) {
    for (const x of [300, 440]) for (let y = 44; y < 134; y += 22) { rectF(s.stone, x, y, 28, 20); rectF(s.hi, x, y, 28, 3); }
    for (let i = 0; i < 6; i++) { const k = 1 - i * .14, w = 52 * k, h = 52 * k; ctx.globalAlpha = .35 + .3 * flick(i, 5 - i * .4); rectF(i % 2 ? s.gold : s.m, 384 - w, 100 - h * .9, w * 2, h * 1.8); } ctx.globalAlpha = 1;
    glow(384, 100, 90, s.m, .5 + .15 * flick(0, 4)); rectF(s.l, 380, 90, 8, 22);
    banners(s, [60, 678]); torch(150, 120, s, 0, 1.2); torch(VW - 150, 120, s, 1, 1.2);
  }
};
function hqBack(kind, s) { ctx.drawImage(backdrop(KEEPPAL), 0, 0); SCN[kind](s); particles(KEEPPAL, s); }

// ---------- shared pieces ----------
const KEYS = [['dmg', 'DAMAGE', 1], ['dr', 'LESS HARM', 1], ['hp', 'HEARTS', 0], ['regen', 'MANA', 0], ['speed', 'SPEED', 1], ['guard', 'GUARD', 0], ['aw', 'AWAKENING', 0], ['life', 'HEAL ON KILL', 0], ['chest', 'CHEST SPEED', 1], ['uses', 'PICKUP USES', 0], ['env', 'TRAPS AND FIRE', 1], ['res', 'ICE AND POISON', 1]];
const fval = (k, v) => k === 'dmg' || k === 'dr' || k === 'speed' || k === 'chest' || k === 'env' || k === 'res' ? FXP(v) : k === 'hp' ? String(Math.round(v / 2) / 10) : String(Math.round(v * 10) / 10);
function compare(p, c, slot, g) {   // what this item would change for this warrior, against what they wear now
  const base = Fellow.bonus(p, c), after = Fellow.bonus(p, c, slot, g), same = gearById(Fellow.entry(p, c).gear[slot]) === g;   // sets and limits included
  return KEYS.filter(([k]) => same ? g.fx[k] : Math.abs(after[k] - base[k]) > 1e-9).map(([k, n]) => [n, fval(k, base[k]), fval(k, after[k]), after[k] - base[k]]);
}
function actBtn(s, x, y, w, h, label, on, fn) { button(x, y, w, h, s, on, label, '', fitK(label, w - 24, 2)); hit(x, y, w, h, fn); }
function scrollMarks(s, x, y0, y1, f, vis, n) { if (f > 0) T2('^', x, y0, s.l, 2, s.pal, 'c'); if (f + vis < n) T2('v', x, y1, s.l, 2, s.pal, 'c'); }
// left panel: the three party members as tabs, the chosen one on a stand, and what they wear
function leftWarrior(s, p, H, c) {
  const party = partyOf(p), m = Fellow.entry(p, c); panel(12, 132, 204, 376, s);
  party.forEach((pc, i) => { const x = 20 + i * 62, on = i === H.who; plate(x, 140, 58, 44, on ? s.l : s.stone, on ? s.red : s.lo); warrior(KEEPPAL, pc, i ? 0 : p.cos, x + 29, 144, 36, PCOL[0]); hit(x, 140, 58, 44, () => { H.who = i; sfx('menu'); }); });
  glow(114, 236, 70, s.m, .4); rectF(s.stone, 70, 268, 88, 7); rectF(s.gold, 80, 265, 68, 3); warrior(KEEPPAL, c, c === p.cls ? p.cos : 0, 114, 190, 78, PCOL[0]);
  T2(cname(c), 114, 282, s.l, fitK(cname(c), 190, 2), s.pal, 'c'); T2('LEVEL ' + m.level + '   ' + Fellow.maxhp(p, c) / 20 + ' HEARTS', 114, 302, s.gold, 1, s.pal, 'c');
  SLOTS.forEach((slot, i) => { const g = gearById(m.gear[slot]), x = 18 + (i % 2) * 97, y = 318 + (i >> 1) * 47, on = H.dest === 'armory' && H.slot === slot; plate(x, y, 94, 44, on ? s.l : g ? Equip.rarity(g).c : s.stone, on ? s.red : s.lo); gearIcon(s, slot, x + 18, y + 22, g ? Equip.rarity(g).c : s.stone, .62);
    T2(slot.toUpperCase(), x + 36, y + 9, g ? s.l : s.dim, 1, s.pal); T2(g ? Equip.rarity(g).n : 'EMPTY', x + 36, y + 25, g ? Equip.rarity(g).c : s.dim, 1, s.pal); hit(x, y, 94, 44, () => { if (H.dest !== 'armory') openHQ('armory'); H.slot = slot; H.c.armory = 0; sfx('menu'); }); });
}
// centre list with hit tests; returns the visible slice
function listPanel(s, H, d, items, rowFn, empty, act) {
  panel(224, 132, 300, 376, s); const vis = 7, cur = Math.min(H.c[d] || 0, Math.max(0, items.length - 1)), f = win(items.length, cur, vis);
  if (!items.length) wrap(empty, 256).forEach((l, i) => T2(l, 374, 300 + i * 20, s.dim, 2, s.pal, 'c'));
  for (let i = f; i < Math.min(items.length, f + vis); i++) { const y = 142 + (i - f) * 51; rowFn(items[i], 232, y, 284, 47, i === cur, i); hit(232, y, 284, 47, () => { if (H.c[d] === i) act(); else { H.c[d] = i; H.marketConfirm = null; sfx('menu'); } }); }
  scrollMarks(s, 500, 136, 492, f, vis, items.length); return cur;
}
function lrow(s, x, y, w, h, sel, a, b, r) {
  plate(x, y, w, h, sel ? s.l : s.stone, sel ? s.red : s.lo); const rw = r ? textW(r, 2) + 10 : 0;
  T2(a, x + 10, y + (b ? 7 : 16), sel ? s.l : s.gold, fitK(a, w - 20 - rw, 2), s.pal); if (b) T2(b, x + 10, y + 28, s.dim, 1, s.pal); if (r) T2(r, x + w - 10, y + 7, s.gold, 2, s.pal, 'r');
}
function gearRow(s, x, y, w, h, sel, g, note, r) {   // one item in a list: its rarity in colour and in words
  const R = Equip.rarity(g); lrow(s, x, y, w, h, sel, '', '', r); const rw = r ? textW(r, 2) + 10 : 0; rectF(R.c, x + 4, y + 5, 5, h - 10); T2(g.name, x + 16, y + 8, sel ? s.l : R.c, fitK(g.name, w - 26 - rw, 2), s.pal); T2(note === undefined ? R.n + ' ' + g.slot.toUpperCase() + (g.lv ? '  LEVEL ' + g.lv : '') : note, x + 16, y + 29, s.dim, 1, s.pal);
}
// the right-hand panel: what an item is, everything it does, and what would change. Returns where it ends
function itemCard(s, g, p, c, worn) {
  const R = Equip.rarity(g), X = 542, W = 204; let y = 142; plate(X, y, 50, 50, R.c, s.d); gearIcon(s, g.slot, X + 25, y + 25, R.c, .95);
  wrap(g.name, 144).slice(0, 3).forEach((l, i) => T2(l, X + 58, y + 1 + i * 17, s.l, 2, s.pal)); y += 58;
  T2(R.n + ' ' + g.slot.toUpperCase() + (g.lv ? '  LEVEL ' + g.lv : ''), X, y, R.c, 1, s.pal); y += 13; if (g.only !== undefined) { T2('ONLY FOR THE ' + CLASSES[g.only].name, X, y, s.gold, 1, s.pal); y += 13; }
  const line = (t, col) => { for (const l of wrap1(t, W - 8)) { if (y > 424) return; T2(l, X + 8, y, col, 1, s.pal); y += 11; } y += 2; };
  const own = (g.own || []).length; Equip.lines(g).forEach((t, i) => { if (y <= 424) rectF(i < own ? R.c : s.stone, X, y + 1, 4, 6); line(t, i < own ? s.gold : s.l); });
  if (g.set) { const S = setById(g.set), n = Equip.worn(Fellow.entry(p, c), worn ? undefined : g.slot, g).filter(o => o.set === g.set).length; T2('SET: ' + n + ' OF 4' + (worn ? '' : ' IF WORN'), X, y, R.c, 1, s.pal); y += 12; line('2: ' + S.two[2], n >= 2 ? s.gold : s.dim); line('4: ' + S.four[2], n >= 4 ? s.gold : s.dim); }
  if (g.say && y < 414) line(g.say, s.dim);
  const old = gearById(Fellow.entry(p, c).gear[g.slot]); if (!worn && old && old !== g && Fellow.fits(g, c) && y < 424) line('INSTEAD OF ' + old.name, Equip.rarity(old).c);
  if (!worn && Fellow.fits(g, c)) { const L = compare(p, c, g.slot, g), n = Math.min(L.length, Math.floor((436 - y) / 12)); if (n > 0) { rectF(s.stone, X, y, W, 1); y += 4; } L.slice(0, n).forEach(([k, a, b, d]) => { T2(k, X, y, s.dim, 1, s.pal); T2(a + ' > ' + b + (d > 0 ? ' UP' : ' DOWN'), X + W, y, d > 0 ? s.gold : s.red, 1, s.pal, 'r'); y += 12; }); }
  return y;
}
const wrap1 = (t, w) => { const out = []; let l = ''; for (const q of t.split(' ')) { const n = l ? l + ' ' + q : q; if (textW(n, 1) > w && l) { out.push(l); l = q; } else l = n; } if (l) out.push(l); return out; };
// everything in the vault that can be shown, the best first. i is where it lies in the vault
const vaultOf = F => F.inv.map((id, i) => ({ i, g: gearById(id) })).filter(o => o.g).sort((a, b) => b.g.tier - a.g.tier || SLOTS.indexOf(a.g.slot) - SLOTS.indexOf(b.g.slot) || b.g.price - a.g.price || a.i - b.i);
// ---------- the Keep: one screen for a warrior. Their journey, one button to set out, and everything else around it ----------
// the places behind the tiles, in the order shown; each comes back here
const TILES = [['fellowship', 'FELLOWSHIP'], ['armory', 'ARMORY'], ['merchant', 'MERCHANT'], ['training', 'TRAINING'], ['vault', 'VAULT'], ['hall', 'RECORDS'], ['bestiary', 'BESTIARY'], ['mystics', 'COLLECTION']];
function openDest(id) { if (id === 'mystics') return openMystics('keep'); openHQ(id); }
function embark() { Champ.begin(hero()); openRoad(); }
function turnLevel(h) { const F = hero().fw; F.diff = ((QUESTLEVELS[F.diff] ? F.diff : 0) + (h || 1) + 3) % 3; SaveManager.save(); sfx('menu'); }
function sparring() { const p = hero(); QuestSession.begin(U.qSlot); startMatch({ cls: p.cls, cos: p.cos, quest: true }); }
function nextCostume(p) { const ok = Experience.unlockedCostumes(p); let c = p.cos; for (let k = 0; k < 4; k++) { c = (c + 1) % 4; if (ok[c]) break; } if (c !== p.cos) { p.cos = c; SaveManager.save(); sfx('menu'); } else sfx('denied'); }
function removeWarrior() { const H = hqs(); if (!H.del) { H.del = 1; sfx('menu'); return; } H.del = 0; Characters.remove(U.qSlot); U.screen = 'quest'; sfx('hurt'); }
// every button, in rows: what the pad moves over is what a finger can tap
function hubRows() {
  const H = hqs(), p = hero();
  return [
    [{ id: 'embark', x: 12, y: 316, w: 744, h: 70, go: embark }],
    TILES.slice(0, 4).map(([id, n], i) => ({ id, n, x: 12 + i * 187, y: 394, w: 183, h: 38, go: () => openDest(id) })),
    TILES.slice(4).map(([id, n], i) => ({ id, n, x: 12 + i * 187, y: 436, w: 183, h: 38, go: () => openDest(id) })),
    [{ id: 'costume', n: 'COSTUME: ' + COSTUMES[p.cls][p.cos], x: 12, y: 480, w: 262, h: 30, go: () => nextCostume(p) },
    { id: 'spar', n: 'SPARRING: ' + WORLDS[U.world].name, x: 278, y: 480, w: 262, h: 30, go: sparring },
    { id: 'delete', n: H.del ? 'SURE? DELETE' : 'DELETE WARRIOR', x: 544, y: 480, w: 134, h: 30, go: removeWarrior },
    { id: 'back', n: 'BACK', x: 682, y: 480, w: 74, h: 30, go: () => { U.screen = 'quest'; sfx('menu'); } }]
  ];
}
const hubAt = () => { const H = hqs(), R = hubRows(), r = Math.min(H.hr || 0, R.length - 1), c = Math.min(H.hc || 0, R[r].length - 1); return [R, r, c, R[r][c]]; };
// what this warrior has done: label and figure
function journeyFacts(p) {
  const F = p.fw, T_ = F.total, E = F.echo || {}, bosses = Object.values(F.roster).reduce((n, m) => n + (m.bosses || 0), 0);
  return [['EXPEDITIONS WON', T_.done], ['BEST SCORE', T_.best], ['MONSTERS SLAIN', T_.kills], ['BOSSES BEATEN', bosses], ['RECRUITED', F.recruited.length + '/15'],
    ['MONSTERS SEEN', Object.keys(SaveManager.data.meta.bestiary).length], ['LEGENDARY GEAR', T_.legend], ['REALM SECRETS', (typeof Secrets !== 'undefined' ? Secrets.found(F) : 0) + '/17'],
    ['ANCIENT RELICS', Object.keys(E.got || {}).length + '/17'], ['MASTERIES', Object.keys(E).filter(k => /^m\d+$/.test(k)).length + '/16']];
}
function drawKeep() {
  const s = shades(KEEPPAL), p = hero(), F = p.fw, H = hqs(), [R, r, c, at] = hubAt(), party = partyOf(p), need = Experience.need(p.level);
  hqBack('dash', s); hqHead(s, p);
  // the warrior and those beside them
  panel(12, 44, 262, 264, s); glow(143, 110, 80, s.m, .4); rectF(s.stone, 93, 146, 100, 8); rectF(s.gold, 105, 142, 76, 4); warrior(KEEPPAL, p.cls, p.cos, 143, 56, 90, PCOL[0]);
  T2(cname(p.cls), 143, 160, s.l, fitK(cname(p.cls), 244, 3), s.pal, 'c'); T2('LEVEL ' + p.level + (p.level >= QCFG.maxLevel ? '  MAX' : ''), 143, 190, s.gold, 2, s.pal, 'c');
  rectF(s.stone, 34, 208, 218, 10); rectF(s.d, 35, 209, 216, 8); rectF(s.gold, 35, 209, isFinite(need) ? Math.round(216 * Math.min(1, p.xp / need)) : 216, 8);
  T2((isFinite(need) ? 'XP ' + p.xp + ' / ' + need : 'XP MAX') + '   ' + Fellow.maxhp(p, p.cls) / 20 + ' HEARTS' + (p.sp ? '   ' + p.sp + ' SKILL POINTS' : ''), 143, 223, s.dim, 1, s.pal, 'c');
  Heraldry.draw(ForgeStore.arms(F), 24, 56, 1); T2(F.name, 143, 238, s.l, fitK(F.name, 244, 2), s.pal, 'c');
  party.forEach((cl, i) => { const x = 20 + i * 84; plate(x, 254, 78, 48, s.stone, s.lo); warrior(KEEPPAL, cl, i ? 0 : p.cos, x + 22, 260, 36, PCOL[0]); T2('LV ' + Fellow.entry(p, cl).level, x + 58, 274, s.gold, 1, s.pal, 'c'); hit(x, 254, 78, 48, () => { H.f.slot = i; openHQ('fellowship'); }); });
  // the journey
  panel(282, 44, 474, 264, s); T2('YOUR JOURNEY', 519, 52, s.gold, 2, s.pal, 'c'); T2('EXPEDITION ' + F.exp + ': ' + rankOf(F.exp), 519, 72, s.l, 1, s.pal, 'c');
  journeyFacts(p).forEach(([k, v], i) => { const x = 294 + (i % 2) * 230, y = 86 + Math.floor(i / 2) * 27; plate(x, y, 224, 24, s.bg, s.lo); T2(k, x + 8, y + 8, s.dim, 1, s.pal); T2(String(v), x + 216, y + 5, s.l, 2, s.pal, 'r'); });
  const walked = new Set(F.hall.flatMap(h => h.worlds || []));
  T2('REALMS WALKED ' + walked.size + ' OF ' + WORLDS.length, 294, 226, s.dim, 1, s.pal);
  WORLDS.forEach((w, i) => { const x = 294 + i * 26.6, on = walked.has(i); rectF(on ? w.pal[2] : s.stone, x, 237, 22, 14); rectF(on ? w.pal[1] : s.d, x + 3, 240, 16, 8); });
  T2(F.hall.length ? 'LAST ROADS' : 'NO ROAD FINISHED YET. YOUR STORY STARTS HERE', 294, 260, s.dim, 1, s.pal);
  F.hall.slice(0, 8).forEach((h, i) => { const x = 294 + i * 56.5; plate(x, 272, 52, 30, h.win ? s.gold : s.stone, h.win ? s.red : s.lo); T2(h.win ? 'WON' : 'LOST', x + 26, 277, h.win ? s.l : s.dim, 1, s.pal, 'c'); T2(h.stages + '/' + (h.of || 8), x + 26, 289, s.l, 1, s.pal, 'c'); });
  hit(282, 44, 474, 264, () => openHQ('hall'));
  // set out
  const on = r === 0;
  button(12, 316, 744, 70, s, on, ''); T2('EMBARK', 314, 324, s.l, 5, s.pal, 'c');
  T2('FOUR FELLOWSHIPS, SIX TRIALS, ONE CHAMPION     FOES ' + (10 * (F.exp - 1)) + '% TOUGHER', 314, 368, on ? s.l : s.dim, 1, s.pal, 'c');
  hit(12, 316, 744, 46, () => { H.hr = 0; embark(); }); hit(12, 362, 744, 24, () => { H.hr = 0; embark(); });
  // how hard: beside the button that sets out, turned with left and right
  const D = questLevel(F); plate(590, 322, 158, 58, s.l, s.d); T2('DIFFICULTY', 669, 328, s.dim, 1, s.pal, 'c'); T2('< ' + D.n + ' >', 669, 343, s.gold, 2, s.pal, 'c'); T2(D.say, 669, 366, s.l, 1, s.pal, 'c'); hit(590, 322, 158, 58, () => turnLevel(1));
  const points = party.reduce((a, cl) => a + Legends.waiting(p, cl), 0);
  R.slice(1).forEach((row, j) => row.forEach((b, i) => { const sel = r === j + 1 && c === i; button(b.x, b.y, b.w, b.h, s, sel, b.n, '', fitK(b.n, b.w - 14, 2)); if (b.id === 'training' && points) { plate(b.x + b.w - 28, b.y + 7, 24, 24, s.l, s.red); T2(String(points), b.x + b.w - 16, b.y + 16, s.l, 1, s.pal, 'c'); } hit(b.x, b.y, b.w, b.h, () => { H.hr = j + 1; H.hc = i; b.go(); }); }));
  hints(r === 0 ? 'A: EMBARK   LEFT/RIGHT: DIFFICULTY   B: BACK' : at.id === 'spar' ? 'A: FIGHT   X: ANOTHER WORLD   B: BACK' : 'A: OPEN   B: BACK', s, 522);
}
function updateKeep() {
  const H = hqs(); if (!hero() || !hero().fw) { U.screen = 'quest'; return; }
  const [R, r, c, at] = hubAt(), v = menuNav(), h = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0);
  if (Input.pressed('block') || Input.pressed('select')) { H.del = 0; U.screen = 'quest'; sfx('menu'); return; }
  if (v) { const nr = (r + v + R.length) % R.length, mid = r === 0 ? (H.mx || 100) : at.x + at.w / 2; if (r) H.mx = mid; H.hr = nr; let best = 0; R[nr].forEach((b, i) => { if (Math.abs(b.x + b.w / 2 - mid) < Math.abs(R[nr][best].x + R[nr][best].w / 2 - mid)) best = i; }); H.hc = best; H.del = 0; sfx('menu'); return; }
  if (r === 0 && (h || Input.pressed('swap'))) { turnLevel(h); return; }
  if (h) { if (r) { H.hc = (c + h + R[r].length) % R[r].length; H.del = 0; sfx('menu'); } return; }
  if (at.id === 'spar' && Input.pressed('swap')) { U.world = (U.world + 1) % WORLDS.length; U.tseed = Math.floor(Math.random() * 99999) + 1; sfx('menu'); return; }
  if (Input.pressed('attack') || Input.pressed('start')) at.go();
}

// ---------- destinations ----------
const HQD = {};
// FELLOWSHIP: hero is permanent, two companions swap in from everyone you have met
HQD.fellowship = {
  scene: 'fellowship', title: 'FELLOWSHIP',
  up(H, p, F, n, lr, A) {
    const f = H.f;
    if (Input.pressed('swap')) return renameFellowship(p);
    if (f.zone === 'cards') { if (lr) { f.slot = (f.slot + lr + 3) % 3; sfx('menu'); } if (n > 0) { f.zone = 'grid'; f.g = [p.cls, F.comps[0], F.comps[1]][f.slot]; sfx('menu'); } if (A) { f.zone = 'grid'; f.g = [p.cls, F.comps[0], F.comps[1]][f.slot]; sfx('ok'); } }
    else { if (lr) { f.g = (f.g + lr + 16) % 16; sfx('menu'); } if (n) { if (n < 0 && f.g < 8) { f.zone = 'cards'; sfx('menu'); } else f.g = (f.g + n * 8 + 16) % 16, sfx('menu'); } if (A) HQD.fellowship.assign(H, p, F, f.g); }
  },
  assign(H, p, F, g) {
    const f = H.f; if (f.slot === 0 || g === p.cls) return sfx('denied'); const o = 2 - f.slot, cur = F.comps[f.slot - 1];
    if (g === cur) return sfx('menu'); if (g === F.comps[o]) F.comps[o] = cur; F.comps[f.slot - 1] = g; Fellow.entry(p, g); SaveManager.save(); sfx('equip');
  },
  draw(s, p, F, H) {
    const f = H.f, party = [p.cls, F.comps[0], F.comps[1]], focus = f.zone === 'grid' ? f.g : party[f.slot];
    for (let i = 0; i < 3; i++) { const x = 16 + i * 166, on = f.slot === i, cl = party[i], m = Fellow.entry(p, cl); panel(x, 132, 160, 172, s); if (on) { ctx.globalAlpha = .2 + .1 * Math.sin(U.menuT * 5); plate(x - 3, 129, 166, 178, s.gold); ctx.globalAlpha = 1; plate(x, 132, 160, 172, s.l); plate(x + 5, 137, 150, 162, s.stone, s.bg); }
      glow(x + 80, 200, 56, s.m, .4); warrior(KEEPPAL, cl, i ? 0 : p.cos, x + 80, 142, 88, PCOL[0]); T2(cname(cl), x + 80, 238, s.l, fitK(cname(cl), 146, 2), s.pal, 'c'); T2('LEVEL ' + m.level, x + 80, 258, s.gold, 1, s.pal, 'c');
      plate(x + 30, 274, 100, 20, i ? s.stone : s.gold, i ? s.d : s.red); T2(i ? 'COMPANION' : 'LEADER', x + 80, 278, s.l, 1, s.pal, 'c'); hit(x, 132, 160, 172, () => { f.slot = i; f.zone = 'cards'; sfx('menu'); }); }
    panel(16, 312, 492, 196, s); T2('EVERY WARRIOR   ' + F.recruited.length + ' OF 15 RECRUITED', 262, 320, s.gold, 1, s.pal, 'c');
    for (let c = 0; c < 16; c++) { const x = 24 + (c % 8) * 60, y = 336 + Math.floor(c / 8) * 84, inP = party.includes(c), rec = F.recruited.includes(c) || c === p.cls, sel = f.zone === 'grid' && f.g === c;
      plate(x, y, 56, 78, sel ? s.l : inP ? s.gold : s.stone, sel ? s.red : s.lo); if (!rec) ctx.globalAlpha = .5; warrior(KEEPPAL, c, c === p.cls ? p.cos : 0, x + 28, y + 6, 44, inP ? PCOL[0] : undefined); ctx.globalAlpha = 1;
      T2('LV ' + (F.roster[c] ? F.roster[c].level : 1), x + 28, y + 54, s.l, 1, s.pal, 'c'); T2(c === p.cls ? 'HERO' : inP ? 'IN PARTY' : rec ? 'RECRUITED' : 'NOT YET', x + 28, y + 66, inP || rec ? s.gold : s.dim, 1, s.pal, 'c');
      hit(x, y, 56, 78, () => { f.g = c; f.zone = 'grid'; if (f.slot > 0) HQD.fellowship.assign(H, p, F, c); else sfx('menu'); }); }
    panel(516, 132, 240, 376, s); const m = Fellow.entry(p, focus), b = Fellow.bonus(p, focus), g = GOALS[focus], have = Math.min(m[g[2]], g[3]);
    glow(636, 200, 70, s.m, .4); warrior(KEEPPAL, focus, focus === p.cls ? p.cos : 0, 636, 140, 80); T2(cname(focus), 636, 226, s.l, fitK(cname(focus), 220, 2), s.pal, 'c');
    T2(focus === p.cls ? 'YOUR HERO FOR GOOD' : F.recruited.includes(focus) ? 'RECRUITED' : 'NOT YET RECRUITED', 636, 246, s.gold, 1, s.pal, 'c');
    T2('LEVEL ' + m.level + '   ' + Fellow.maxhp(p, focus) / 20 + ' HEARTS', 636, 266, s.l, 1, s.pal, 'c'); T2(Legends.has(focus) ? Legends.spent(m) + ' SKILL RANKS' + (Legends.free(m) ? ', ' + Legends.free(m) + ' TO SPEND' : '') : BRANCH[focus] + '  RANK ' + m.rank + '/5', 636, 282, s.l, 1, s.pal, 'c');
    T2('+' + Math.round(b.dmg * 100) + '% DAMAGE   ' + Math.round(b.dr * 100) + '% LESS HARM', 636, 298, s.dim, 1, s.pal, 'c');
    T2('PERSONAL QUEST', 636, 326, s.gold, 1, s.pal, 'c'); wrap(g[1], 216).forEach((l, i) => T2(l, 636, 342 + i * 16, s.l, 1, s.pal, 'c'));
    rectF(s.stone, 536, 380, 200, 12); rectF(s.d, 538, 382, 196, 8); rectF(s.gold, 538, 382, Math.round(196 * have / g[3]), 8); T2(m.goal ? 'COMPLETE' : have + ' OF ' + g[3], 636, 398, s.l, 1, s.pal, 'c');
    T2('REWARD', 636, 424, s.dim, 1, s.pal, 'c'); T2(g[4], 636, 438, s.gold, fitK(g[4], 216, 2), s.pal, 'c');
    const sl = f.zone === 'grid' && f.slot > 0 ? 'A: PUT ' + cname(focus).slice(0, 10) + ' IN SLOT ' + f.slot : f.zone === 'grid' ? 'THE HERO NEVER CHANGES' : 'A: PICK A WARRIOR'; T2(sl, 636, 480, s.dim, 1, s.pal, 'c');
    plate(150, 108, 468, 19, s.gold, s.d); T2('X: THE FELLOWSHIP FORGE', 384, 114, s.gold, 1, s.pal, 'c'); hit(150, 108, 468, 19, () => renameFellowship(p));
    return 'ARROWS: MOVE   A: CHOOSE   X: FORGE   B: BACK';
  }
};
const renameFellowship = p => FellowForge.open({ p, mode: 'edit', done: () => openHQ('fellowship') });
// ARMORY: eight places; choose one to see what fits there
HQD.armory = {
  scene: 'armory', title: 'ARMORY',
  items(H, p, c) {
    const m = Fellow.entry(p, c), all = vaultOf(p.fw).filter(o => Fellow.fits(o.g, c));
    if (H.slot === 'quick') return OUTFITS.map(([id, name, say]) => ({ t: 'outfit', id, name, say, n: Outfit.changes(p, c, id).length })).concat([{ t: 'back' }]);
    if (!H.slot) return [{ t: 'quick' }].concat(SLOTS.map(slot => ({ t: 'slot', slot, g: gearById(m.gear[slot]), n: all.filter(o => o.g.slot === slot).length })));
    const w = gearById(m.gear[H.slot]); return (w ? [{ t: 'worn', slot: H.slot, g: w }] : []).concat(all.filter(o => o.g.slot === H.slot).map(o => ({ t: 'inv', i: o.i, g: o.g })), [{ t: 'back' }]);
  },
  act(H, p, c, it) {
    if (!it) return; if (it.t === 'slot') { H.slot = it.slot; H.c.armory = 0; sfx('menu'); return; } if (it.t === 'back') { HQD.armory.out(H); return; }
    if (it.t === 'quick') { H.slot = 'quick'; H.c.armory = 0; sfx('menu'); return; }
    if (it.t === 'outfit') { sfx(Outfit.apply(p, c, it.id) ? 'equip' : 'denied'); return; }
    if (it.t === 'worn') { Fellow.unequip(p, c, it.slot); sfx('menu'); } else { Fellow.equip(p, c, it.i); H.c.armory = 0; sfx('equip'); }
  },
  out(H) { H.c.armory = H.slot === 'quick' ? 0 : SLOTS.indexOf(H.slot) + 1; H.slot = null; sfx('menu'); },
  up(H, p, F, n, lr, A) { const c = partyOf(p)[H.who], it = HQD.armory.items(H, p, c), at = H.c.armory; shopNav(H, 'armory', it.length, n, lr); if (lr && !H.slot) H.c.armory = at; if (A) HQD.armory.act(H, p, c, it[Math.min(H.c.armory || 0, it.length - 1)]); },
  draw(s, p, F, H) {
    const c = partyOf(p)[H.who], items = HQD.armory.items(H, p, c); leftWarrior(s, p, H, c);
    const cur = listPanel(s, H, 'armory', items, (it, x, y, w, h, sel) => it.t === 'quick' ? lrow(s, x, y, w, h, sel, 'QUICK EQUIP', 'BEST GEAR IN ONE PRESS') : it.t === 'outfit' ? lrow(s, x, y, w, h, sel, it.name, it.n ? it.say : 'ALREADY WORN', it.n ? String(it.n) : 'OK') : it.t === 'back' ? lrow(s, x, y, w, h, sel, 'ALL EIGHT PLACES', items.length === 1 ? 'NOTHING IN THE VAULT FITS HERE' : 'GO BACK') : it.t === 'slot' ? (it.g ? gearRow(s, x, y, w, h, sel, it.g, it.slot.toUpperCase() + (it.n ? '  ' + it.n + ' MORE IN THE VAULT' : '')) : lrow(s, x, y, w, h, sel, it.slot.toUpperCase(), it.n ? it.n + ' IN THE VAULT' : 'EMPTY')) : gearRow(s, x, y, w, h, sel, it.g, it.t === 'worn' ? 'WORN NOW' : undefined), '', () => HQD.armory.act(H, p, c, items[H.c.armory || 0]));
    panel(532, 132, 224, 376, s); const it = items[cur];
    if (it && it.g) itemCard(s, it.g, p, c, it.t !== 'inv');
    else if (it && it.t === 'outfit') outfitCard(s, p, c, it);
    else if (it) { T2(it.t === 'slot' ? it.slot.toUpperCase() : 'ARMORY', 644, 250, s.dim, 2, s.pal, 'c'); T2(it.t === 'slot' ? 'NOTHING WORN HERE' : it.t === 'quick' ? 'ATTACK, DEFENSE, MAGIC' : '', 644, 274, s.dim, 1, s.pal, 'c'); if (it.t === 'quick') T2('SPEED OR BALANCED', 644, 288, s.dim, 1, s.pal, 'c'); }
    if (it) actBtn(s, 544, 454, 200, 46, it.t === 'inv' ? 'EQUIP' : it.t === 'worn' ? 'TAKE OFF' : it.t === 'back' ? 'BACK' : it.t === 'outfit' ? 'EQUIP ALL' : 'CHOOSE', !(it.t === 'outfit' && !it.n), () => HQD.armory.act(H, p, c, it));
    return H.slot ? 'UP/DOWN: ITEM   LEFT/RIGHT: WARRIOR   A: DO IT   B: ALL PLACES' : 'UP/DOWN: PLACE   LEFT/RIGHT: WARRIOR   A: CHOOSE   B: BACK';
  }
};
// what one press of a quick outfit would do
function outfitCard(s, p, c, it) {
  const m = Fellow.entry(p, c), L = Outfit.changes(p, c, it.id), X = 542; let y = 146;
  T2(it.name, 644, y, s.gold, fitK(it.name, 200, 2), s.pal, 'c'); y += 30;
  if (!L.length) { T2('YOU ARE WEARING THE BEST', 644, y + 40, s.l, 1, s.pal, 'c'); T2('YOUR VAULT CAN OFFER', 644, y + 54, s.l, 1, s.pal, 'c'); return; }
  for (const g of L) { rectF(Equip.rarity(g).c, X, y, 4, 18); T2(g.name, X + 10, y, s.l, fitK(g.name, 190, 1), s.pal); T2(g.slot.toUpperCase(), X + 10, y + 10, s.dim, 1, s.pal); y += 23; }
  const was = m.gear, base = Fellow.bonus(p, c); m.gear = Object.assign({}, was); for (const g of L) m.gear[g.slot] = g.id; const after = Fellow.bonus(p, c); m.gear = was;
  rectF(s.stone, X, y + 2, 204, 1); y += 8;
  KEYS.filter(([k]) => Math.abs(after[k] - base[k]) > 1e-9).slice(0, Math.floor((446 - y) / 12)).forEach(([k, n]) => { T2(n, X, y, s.dim, 1, s.pal); T2(fval(k, base[k]) + ' > ' + fval(k, after[k]), X + 204, y, after[k] > base[k] ? s.gold : s.l, 1, s.pal, 'r'); y += 12; });
}
// just bought: put it on someone at once, without a walk to the armory
function wearNew(H, p) {
  const g = gearById(H.fresh), i = p.fw.inv.lastIndexOf(H.fresh), c = partyOf(p)[H.who];
  if (i >= 0 && Fellow.equip(p, c, i)) { H.fresh = null; H.note = { t: cname(c) + ' PUTS IT ON', at: performance.now() }; sfx('equip'); } else sfx('denied');
}
function boughtNew(H, p, id) {
  const g = gearById(id), party = partyOf(p); H.fresh = id; H.note = null;
  if (!Fellow.fits(g, party[H.who])) { const k = party.findIndex(c => Fellow.fits(g, c)); if (k >= 0) H.who = k; else { H.fresh = null; H.note = { t: 'KEPT IN THE ARMORY', at: performance.now() }; } }
}
function freshCard(s, H, p, c) {
  const g = gearById(H.fresh), fits = Fellow.fits(g, c); itemCard(s, g, p, c);
  actBtn(s, 544, 454, 200, 46, fits ? 'EQUIP ON ' + cname(c) : 'NOT FOR THE ' + cname(c), fits, () => wearNew(H, p));
  plate(228, 110, 292, 17, s.gold, s.d); T2('BOUGHT! PICK WHO WEARS IT', 374, 115, s.gold, 1, s.pal, 'c');
}
const shopNote = (s, H) => { if (H.note && performance.now() - H.note.at < 2000) { plate(228, 110, 292, 17, s.gold, s.d); T2(H.note.t, 374, 115, s.gold, 1, s.pal, 'c'); } };
// while something new waits for a wearer: left and right pick, A puts it on, up or down leaves it in the vault
function freshKeys(H, p, n, lr, A) {
  if (!H.fresh) return false; if (lr) { H.who = (H.who + lr + 3) % 3; sfx('menu'); } else if (A) wearNew(H, p); else if (n) { H.fresh = null; return false; } return true;
}
// MERCHANT: shelves change after every expedition
HQD.merchant = {
  scene: 'merchant', title: 'MERCHANT',
  items(p) { return [null, 'apothecary'].concat(Fellow.stock(p)); },
  act(H, p, c, g) { if (!g) { openHQ('blackmarket'); return; } if (g === 'apothecary') { openHQ('apothecary'); return; } if (Fellow.buy(p, g.id)) { sfx('buy'); boughtNew(H, p, g.id); } else sfx('denied'); },
  up(H, p, F, n, lr, A) { if (freshKeys(H, p, n, lr, A)) return; const st = HQD.merchant.items(p), c = partyOf(p)[H.who]; shopNav(H, 'merchant', st.length, n, lr); if (A) HQD.merchant.act(H, p, c, st[Math.min(H.c.merchant || 0, st.length - 1)]); },
  draw(s, p, F, H) {
    const c = partyOf(p)[H.who], st = HQD.merchant.items(p); leftWarrior(s, p, H, c);
    const cur = listPanel(s, H, 'merchant', st, (g, x, y, w, h, sel) => g === 'apothecary' ? lrow(s, x, y, w, h, sel, 'APOTHECARY', 'POTIONS FOR THE ROAD') : g ? gearRow(s, x, y, w, h, sel, g, undefined, String(g.price)) : lrow(s, x, y, w, h, sel, 'BLACK MARKET', 'EXCLUSIVE GEAR AND SET PIECES'), '', () => HQD.merchant.act(H, p, c, st[H.c.merchant || 0]));
    panel(532, 132, 224, 376, s); const g = st[cur]; shopNote(s, H);
    if (H.fresh) freshCard(s, H, p, c); else if (g === 'apothecary') { T2('APOTHECARY', 644, 220, s.gold, 2, s.pal, 'c'); T2('ONE FLASK A WARRIOR', 644, 258, s.l, 1, s.pal, 'c'); actBtn(s, 544, 454, 200, 46, 'ENTER', true, () => openHQ('apothecary')); }
    else if (g) { itemCard(s, g, p, c); const own = F.inv.filter(i => i === g.id).length, can = F.bank >= g.price; if (own) T2('YOU OWN ' + own, 644, 443, s.dim, 1, s.pal, 'c'); actBtn(s, 544, 454, 200, 46, can ? 'BUY ' + g.price : 'NEED ' + (g.price - F.bank) + ' MORE', can, () => HQD.merchant.act(H, p, c, g)); }
    else { T2('BLACK MARKET', 644, 220, s.gold, 2, s.pal, 'c'); T2('NEW STOCK AFTER A WIN', 644, 258, s.l, 1, s.pal, 'c'); actBtn(s, 544, 454, 200, 46, 'ENTER', true, () => openHQ('blackmarket')); }
    return 'UP/DOWN: ITEM   LEFT/RIGHT: WARRIOR   A: CHOOSE   B: BACK';
  }
};
// A distinct shop, using the same equipment card and party comparison as the merchant.
HQD.blackmarket = {
  scene: 'blackmarket', title: 'BLACK MARKET',
  act(H, p, row) { if (!row) return; const key = row.id; if (row.sold || p.fw.bank < row.g.price) { H.marketConfirm = null; sfx('denied'); return; } if (H.marketConfirm !== key) { H.marketConfirm = key; sfx('menu'); return; } H.marketConfirm = null; if (BlackMarket.buy(p, key)) { sfx('buy'); boughtNew(H, p, row.g.id); } else sfx('denied'); },
  up(H, p, F, n, lr, A) { if (freshKeys(H, p, n, lr, A)) return; const rows = BlackMarket.stock(p); if (n || lr) H.marketConfirm = null; shopNav(H, 'blackmarket', rows.length, n, lr); if (A) HQD.blackmarket.act(H, p, rows[Math.min(H.c.blackmarket || 0, rows.length - 1)]); },
  draw(s, p, F, H) {
    const c = partyOf(p)[H.who], rows = BlackMarket.stock(p); leftWarrior(s, p, H, c);
    plate(196, 108, 376, 19, s.gold, s.d); T2('EXCLUSIVES ' + BlackMarket.count(p) + ' OF ' + MARKET_NAMED.length + '   NEW STOCK AFTER A WIN', 384, 114, s.gold, 1, s.pal, 'c');
    const cur = listPanel(s, H, 'blackmarket', rows, (row, x, y, w, h, sel) => gearRow(s, x, y, w, h, sel, row.g, row.sold ? 'SOLD OUT' : row.kind.toUpperCase() + ' / ' + row.g.slot.toUpperCase(), row.sold ? '-' : String(row.g.price)), 'WIN YOUR FIRST EXPEDITION TO OPEN THE BLACK MARKET.', () => HQD.blackmarket.act(H, p, rows[H.c.blackmarket || 0]));
    panel(532, 132, 224, 376, s); const row = rows[cur]; shopNote(s, H);
    if (H.fresh) freshCard(s, H, p, c); else if (row) { itemCard(s, row.g, p, c); const can = !row.sold && F.bank >= row.g.price, armed = H.marketConfirm === row.id; actBtn(s, 544, 454, 200, 46, row.sold ? 'SOLD OUT' : !can ? 'NEED ' + (row.g.price - F.bank) + ' MORE' : armed ? 'CONFIRM ' + row.g.price : 'BUY ' + row.g.price, can, () => HQD.blackmarket.act(H, p, row)); }
    else { T2('LOCKED', 644, 240, s.gold, 2, s.pal, 'c'); T2('COMPLETE AN EXPEDITION', 644, 265, s.l, 1, s.pal, 'c'); T2('THEN RETURN HERE', 644, 281, s.dim, 1, s.pal, 'c'); }
    return 'UP/DOWN: ITEM   L/R: WARRIOR   A: BUY   B: BACK';
  }
};
// APOTHECARY: buy potions, and choose what each warrior carries
HQD.apothecary = {
  scene: 'merchant', title: 'APOTHECARY',
  buy(p, q) { sfx(Apothecary.buy(p, q.id) ? 'buy' : 'denied'); },
  carry(p, c, q) { sfx(Apothecary.carry(p, c, q.id) ? 'equip' : 'denied'); },
  cur: H => POTIONS[Math.min(H.c.apothecary || 0, POTIONS.length - 1)],
  up(H, p, F, n, lr, A) { const c = partyOf(p)[H.who]; shopNav(H, 'apothecary', POTIONS.length, n, lr); if (Input.pressed('swap')) HQD.apothecary.carry(p, c, HQD.apothecary.cur(H)); else if (A) HQD.apothecary.buy(p, HQD.apothecary.cur(H)); },
  draw(s, p, F, H) {
    const c = partyOf(p)[H.who]; leftWarrior(s, p, H, c);
    const cur = listPanel(s, H, 'apothecary', POTIONS, (q, x, y, w, h, sel) => lrow(s, x, y, w, h, sel, q.n, 'OWN ' + Apothecary.have(F, q.id) + ' OF ' + POTION.max, String(q.price)), '', () => HQD.apothecary.buy(p, HQD.apothecary.cur(H)));
    panel(532, 132, 224, 376, s); const q = POTIONS[cur], X = 644;
    wrap(q.n, 200).forEach((l, i) => T2(l, X, 144 + i * 18, s.gold, 2, s.pal, 'c'));
    wrap1(q.say, 196).forEach((l, i) => T2(l, X, 188 + i * 13, s.l, 1, s.pal, 'c'));
    T2('THE FELLOWSHIP CARRIES', X, 262, s.dim, 1, s.pal, 'c');
    partyOf(p).forEach((cl, i) => { const id = Apothecary.carried(F, cl), y = 278 + i * 30; plate(540, y, 208, 26, i === H.who ? s.l : s.stone, s.lo); T2(cname(cl), 548, y + 9, s.dim, 1, s.pal); T2(!id ? 'NOTHING' : potionById(id).short + (Apothecary.have(F, id) ? '' : ' (OUT)'), 740, y + 9, id ? s.gold : s.dim, 1, s.pal, 'r'); hit(540, y, 208, 26, () => { H.who = i; sfx('menu'); }); });
    T2('ONE DRINK EACH TRIAL', X, 374, s.dim, 1, s.pal, 'c'); T2('IN A TRIAL, HOLD USE', X, 388, s.dim, 1, s.pal, 'c');
    const on = Apothecary.carried(F, c) === q.id, may = on || !!Apothecary.have(F, q.id), full = Apothecary.have(F, q.id) >= POTION.max;
    actBtn(s, 544, 406, 200, 42, on ? 'PUT AWAY' : 'CARRY', may, () => HQD.apothecary.carry(p, c, q));
    actBtn(s, 544, 454, 200, 46, full ? 'SHELF FULL' : F.bank >= q.price ? 'BUY ' + q.price : 'NEED ' + (q.price - F.bank) + ' MORE', Apothecary.can(F, q.id), () => HQD.apothecary.buy(p, q));
    return 'UP/DOWN: POTION   L/R: WARRIOR   A: BUY   X: CARRY   B: BACK';
  }
};
// TRAINING GROUNDS: the five ranks of a warrior's branch
HQD.training = {
  scene: 'training', title: 'TRAINING GROUNDS',
  act(H, p, c, row) {
    const m = Fellow.entry(p, c);
    if (row === 5) { QuestSession.begin(U.qSlot); startMatch({ cls: p.cls, cos: p.cos, quest: true }); return; }
    if (row === m.rank) sfx(Fellow.train(p, c) ? 'train' : 'denied'); else sfx('denied');
  },
  cur(H, m) { return H.c.training === undefined ? Math.min(m.rank, 4) : H.c.training; },
  up(H, p, F, n, lr, A) { const c = partyOf(p)[H.who], m = Fellow.entry(p, c), was = H.who; if (H.c.training === undefined) H.c.training = Math.min(m.rank, 4); shopNav(H, 'training', 6, n, lr); if (H.who !== was) H.c.training = undefined; if (A) HQD.training.act(H, p, c, HQD.training.cur(H, m)); },
  draw(s, p, F, H) {
    const c = partyOf(p)[H.who], m = Fellow.entry(p, c), rows = [0, 1, 2, 3, 4, 5], cur = Math.min(HQD.training.cur(H, m), 5); leftWarrior(s, p, H, c);
    panel(224, 132, 300, 376, s); T2(BRANCH[c], 374, 142, s.gold, fitK(BRANCH[c], 280, 2), s.pal, 'c');
    rows.forEach(i => { const y = 166 + i * 55, sel = i === cur; if (i < 5) { const st = i < m.rank ? 'LEARNED' : i === m.rank ? (m.sp ? 'READY' : 'NEEDS A POINT') : 'LOCKED'; lrow(s, 232, y, 284, 51, sel, 'RANK ' + (i + 1) + ': ' + fxText(SKILLFX[c][i]), st, i < m.rank ? 'OK' : ''); }
      else lrow(s, 232, y + 8, 284, 51, sel, 'SPAR IN THE MAZE', 'A MATCH THAT EARNS XP', ''); hit(232, y, 284, 51, () => { if (H.c.training === i) HQD.training.act(H, p, c, i); else { H.c.training = i; sfx('menu'); } }); });
    panel(532, 132, 224, 376, s); T2('LEVEL ' + m.level, 644, 144, s.l, 3, s.pal, 'c'); const need = Experience.need(m.level), fr = need === Infinity ? 1 : Math.min(1, m.xp / need);
    rectF(s.stone, 548, 176, 192, 14); rectF(s.d, 550, 178, 188, 10); rectF(s.gold, 550, 178, Math.round(188 * fr), 10); T2(need === Infinity ? 'MAX LEVEL' : m.xp >= need ? 'NEXT LEVEL AFTER YOUR NEXT STAGE' : m.xp + ' / ' + need + ' XP', 644, 196, s.dim, 1, s.pal, 'c');
    for (let i = 0; i < 5; i++) { const x = 548 + i * 40; plate(x, 222, 34, 34, i < m.rank ? s.l : s.stone, i < m.rank ? s.red : s.d); T2(String(i + 1), x + 17, 232, i < m.rank ? s.l : s.dim, 2, s.pal, 'c'); }
    T2('SKILL POINTS', 644, 276, s.dim, 1, s.pal, 'c'); T2(String(m.sp), 644, 290, m.sp ? s.gold : s.dim, 3, s.pal, 'c');
    if (cur < 5) { T2(fxText(SKILLFX[c][cur]), 644, 332, s.l, 2, s.pal, 'c'); const can = cur === m.rank && m.sp > 0; actBtn(s, 544, 440, 200, 56, cur < m.rank ? 'LEARNED' : cur > m.rank ? 'LOCKED' : 'TRAIN', can, () => HQD.training.act(H, p, c, cur)); }
    else { wrap('FIGHT A NORMAL MATCH TO EARN EXPERIENCE FOR THIS HERO.', 200).forEach((l, i) => T2(l, 644, 332 + i * 18, s.l, 1, s.pal, 'c')); actBtn(s, 544, 440, 200, 56, 'SPAR', true, () => HQD.training.act(H, p, c, 5)); }
    return 'UP/DOWN: RANK   LEFT/RIGHT: WARRIOR   A: TRAIN   B: BACK';
  }
};
// VAULT: everything stored, equip it or sell it
HQD.vault = {
  scene: 'vault', title: 'VAULT',
  up(H, p, F, n, lr, A) {
    const L = vaultOf(F); shopNav(H, 'vault', L.length, n, lr); const it = L[Math.min(H.c.vault || 0, L.length - 1)];
    if (Input.pressed('swap')) return HQD.vault.turn(H); if (A && it) HQD.vault[H.forge ? 'inscribe' : 'equip'](H, p, F, it); if (Input.pressed('interact') && it) HQD.vault[H.forge ? 'salvage' : 'sell'](H, p, F, it);
  },
  turn(H) { H.forge = !H.forge; H.sell = -1; sfx('menu'); },
  // both spend something for good, so both ask twice
  salvage(H, p, F, it) { if (!Forge.plain(it.g)) return sfx('denied'); if (H.sell !== 'S' + it.i) { H.sell = 'S' + it.i; return sfx('menu'); } H.sell = -1; Forge.salvage(p, it.i); sfx('buy'); },
  inscribe(H, p, F, it) { if (!Forge.can(F, it.g)) return sfx('denied'); if (H.sell !== 'I' + it.i) { H.sell = 'I' + it.i; return sfx('menu'); } H.sell = -1; Forge.inscribe(p, it.i); sfx('equip'); },
  forge(s, p, F, H, it) {
    const M = Forge.mats(F), X = 644;
    T2('MYSTIC FORGE', X, 142, s.gold, 2, s.pal, 'c'); Object.keys(MATNAME).forEach((k, i) => { T2(MATNAME[k], 546, 168 + i * 16, s.dim, 1, s.pal); T2(String(M[k]), 742, 168 + i * 16, s.l, 1, s.pal, 'r'); }); rectF(s.stone, 542, 218, 204, 2);
    if (it) {
      const g = it.g, R = FORGE[g.slot]; wrap(g.name, 200).slice(0, 2).forEach((l, i) => T2(l, X, 228 + i * 18, Equip.rarity(g).c, 2, s.pal, 'c'));
      if (!Forge.plain(g)) wrap(g.inscribed ? 'ALREADY INSCRIBED' : 'ONLY PLAIN GEAR UP TO EPIC', 196).forEach((l, i) => T2(l, X, 300 + i * 20, s.dim, 2, s.pal, 'c'));
      else {
        T2('INSCRIBE: ' + R.n, X, 278, s.l, fitK('INSCRIBE: ' + R.n, 204, 2), s.pal, 'c'); T2(R.fx ? fxText(R.fx) : Equip.say(R.K), X, 300, s.gold, 1, s.pal, 'c');
        T2('COSTS ' + Forge.cost + ' ' + MATNAME[R.mat] + ' AND ' + R.gold + ' GOLD', X, 318, Forge.can(F, g) ? s.dim : s.red, 1, s.pal, 'c');
        T2('SALVAGE GIVES ' + Forge.worth(g) + ' ' + MATNAME[R.mat], X, 336, s.dim, 1, s.pal, 'c');
        actBtn(s, 540, 354, 208, 40, H.sell === 'I' + it.i ? 'SURE?' : 'INSCRIBE', Forge.can(F, g), () => HQD.vault.inscribe(H, p, F, it));
        actBtn(s, 540, 400, 208, 40, H.sell === 'S' + it.i ? 'SURE?' : 'SALVAGE', H.sell === 'S' + it.i, () => HQD.vault.salvage(H, p, F, it));
      }
    }
    actBtn(s, 540, 466, 208, 36, 'BACK TO VAULT', false, () => HQD.vault.turn(H));
  },
  equip(H, p, F, it) { const c = partyOf(p)[H.who]; if (it && Fellow.equip(p, c, it.i)) { H.sell = -1; sfx('equip'); } else sfx('denied'); },
  sell(H, p, F, it) { if (H.sell === it.i) { if (typeof Records !== 'undefined') Records.arms(F); Fellow.sell(p, it.i); H.sell = -1; sfx('buy'); } else { H.sell = it.i; sfx('menu'); } },
  draw(s, p, F, H) {
    const c = partyOf(p)[H.who], L = vaultOf(F); leftWarrior(s, p, H, c);
    const cur = listPanel(s, H, 'vault', L, (it, x, y, w, h, sel) => gearRow(s, x, y, w, h, sel, it.g), 'THE VAULT IS EMPTY. LOOT FROM EXPEDITIONS IS BROUGHT HOME HERE.', () => HQD.vault[H.forge ? 'inscribe' : 'equip'](H, p, F, L[H.c.vault || 0]));
    panel(532, 132, 224, 376, s); const it = L[cur];
    if (H.forge) { HQD.vault.forge(s, p, F, H, it); return 'A: INSCRIBE   Y: SALVAGE   X: VAULT   B: BACK'; }
    actBtn(s, 540, 476, 210, 28, 'FORGE', false, () => HQD.vault.turn(H));
    if (it) { itemCard(s, it.g, p, c); const fits = Fellow.fits(it.g, c), val = Fellow.value(it.g), armed = H.sell === it.i;
      actBtn(s, 540, 442, 102, 30, fits ? 'EQUIP' : 'NOT YOURS', fits, () => HQD.vault.equip(H, p, F, it)); actBtn(s, 646, 442, 104, 30, armed ? 'SURE? ' + val : 'SELL ' + val, armed, () => HQD.vault.sell(H, p, F, it)); }
    return 'A: EQUIP   Y: SELL   X: FORGE   B: BACK   ' + L.length + ' ITEMS';
  }
};
// HALL OF LEGENDS: the permanent record
// the Fellowship's standing: arms, founding, what it has done and what it has earned
function fellowshipProfile(s, p, F, H) {
  const id = ForgeStore.check(F), her = ForgeStore.arms(F), r = Prestige.rec(F), open = Prestige.open(p), date = t => t ? new Date(t).toISOString().slice(0, 10) : 'BEFORE RECORDS';
  panel(12, 132, 744, 376, s); T2('<  THE FELLOWSHIP  >', VW / 2, 140, s.gold, 2, s.pal, 'c'); hit(200, 134, 368, 24, () => { H.deeds = 0; sfx('menu'); });
  Heraldry.draw(her, 26, 164, 2); Heraldry.draw(her, 138, 164, her.banner === 5 || her.banner === 6 ? 1 : 2, 'banner');
  forgeLines(F.name, 20).forEach((t, i) => T2(t, 142, 374 + i * 18, s.l, fitK(t, 260, 2), s.pal, 'c'));
  T2('FOUNDED ' + date(id && id.foundedAt), 142, 414, s.dim, 1, s.pal, 'c'); T2('HERO: ' + cname(p.cls) + '   RECRUITED ' + F.recruited.length + ' OF 15', 142, 428, s.dim, 1, s.pal, 'c');
  Fellow.party(p).forEach((c, i) => warrior(KEEPPAL, c, i ? 0 : p.cos, 80 + i * 62, 440, 44, PCOL[0]));
  const T_ = F.total, held = (F.inv || []).concat(...Object.values(F.roster || {}).map(q => Object.values(q.gear || {}))).map(x => gearById(x)).filter(Boolean), of = n => held.filter(g => g.rar === n).length;
  const places = (F.hall || []).map(h => h.place).concat(r ? r.bestPlace : 0).filter(Boolean), bosses = Object.values(F.roster || {}).reduce((n, q) => n + (q.bosses || 0), 0);
  const rows = [['EXPEDITION', F.exp], ['ATTEMPTED', T_.tries === undefined ? T_.done : T_.tries], ['WON', T_.done], ['BEST FINISH', places.length ? ORDINAL[Math.min(...places)] : '-'], ['BEST SCORE', T_.best], ['LIFETIME SCORE', T_.score], ['MONSTERS', T_.kills], ['BOSSES', bosses],
    ['RARE MONSTERS', Prestige.count.rares(F)], ['CREATURES CAUGHT', SaveManager.data.meta.hunt ? Collection.stats().n : 0], ['PURE CRYSTALS', Prestige.count.crystals()], ['MYSTIC WEAPONS', Prestige.count.weapons()], ['LEGEND/MYTH/ANCIENT', of(4) + '/' + of(5) + '/' + of(6)]]
    .concat(r ? [['STAGES WON *', r.stagesWon], ['GOLD EARNED *', r.gold], ['WORLD BOSSES *', Object.keys(r.bossWorlds).length], ['HOURS FOUGHT *', (r.seconds / 3600).toFixed(1)]] : []);
  rows.forEach(([k, v], i) => { const y = 164 + i * 18; T2(k, 276, y + 3, s.dim, 1, s.pal); T2(String(v), 468, y, s.l, 2, s.pal, 'r'); });
  if (r) T2('* COUNTED SINCE ' + date(r.since), 276, 480, s.dim, 1, s.pal);
  T2('PRESTIGE ' + open.length + ' OF ' + Prestige.DEEDS.length, 616, 162, s.gold, 1, s.pal, 'c');
  Prestige.DEEDS.forEach(([key, what, reward], i) => { const y = 176 + i * 27, on = open.includes(key), [a, b] = Prestige.progress(p, key); rectF(on ? s.gold : s.stone, 484, y, 264, 24); rectF(s.d, 486, y + 2, 260, 20); T2(on ? reward : '? ? ?', 490, y + 4, on ? s.gold : s.dim, fitK(on ? reward : '?', 252, 1), s.pal); T2(what + (on ? '' : '  ' + Math.min(a, b) + '/' + b), 490, y + 14, on ? s.l : s.dim, 1, s.pal); });
  return '< >: PAGE   X: ECHOES   B: BACK';
}
// the Fellowships met before, and how each road against them ended
function rivalPage(s, F, H) {
  const L = Teams.known(F); panel(12, 132, 744, 376, s); T2('<  RIVALS  >', VW / 2, 140, s.gold, 2, s.pal, 'c'); hit(200, 134, 368, 24, () => { H.deeds = 0; sfx('menu'); });
  if (!L.length) wrap('NO RIVALRY YET. FINISH AN EXPEDITION AND THOSE YOU MET ARE REMEMBERED HERE.', 420).forEach((t, i) => T2(t, VW / 2, 300 + i * 20, s.dim, 2, s.pal, 'c'));
  L.slice(0, 7).forEach(({ h, r }, i) => {
    const y = 168 + i * 47; plate(22, y, 724, 43, s.stone, s.lo); Heraldry.mark(Heraldry.clean(h.her), 30, y + 4, 36);
    const name = h.name.display; T2(name, 78, y + 8, s.l, fitK(name, 420, 2), s.pal);
    T2(r.run <= -2 ? 'THEY HAVE HAD THE BETTER OF YOU ' + -r.run + ' TIMES RUNNING' : r.run >= 2 ? 'YOU HAVE PLACED ABOVE THEM ' + r.run + ' TIMES RUNNING' : 'LAST MET ON EXPEDITION ' + (r.exp || '?'), 78, y + 29, s.dim, 1, s.pal);
    T2(r.ahead + ' - ' + r.behind, 736, y + 8, r.ahead >= r.behind ? s.gold : s.l, 2, s.pal, 'r'); T2('MET ' + r.met, 736, y + 29, s.dim, 1, s.pal, 'r');
  });
  return '< >: PAGE   YOUR PLACES ABOVE - THEIRS   B: BACK';
}
HQD.hall = {
  scene: 'hall', title: 'HALL OF LEGENDS',
  up(H, p, F, n, lr, A) { if (Input.pressed('swap')) { H.dest = 'echoes'; H.tab = 0; sfx('menu'); return; } if (A) return openMystics('hq'); if (lr) { H.deeds = ((H.deeds || 0) + lr + 4) % 4; sfx('menu'); return; } if (n && F.hall.length) { H.c.hall = ((H.c.hall || 0) + n + F.hall.length) % F.hall.length; sfx('menu'); } },
  draw(s, p, F, H) {
    if (H.deeds === 2) return fellowshipProfile(s, p, F, H);
    if (H.deeds === 3) return rivalPage(s, F, H);
    const T_ = F.total, ents = Object.entries(F.roster), top = ents.reduce((a, b) => b[1].level > a[1].level ? b : a, ents[0]), used = ents.reduce((a, b) => b[1].stages > a[1].stages ? b : a, ents[0]), bosses = ents.reduce((n, e) => n + (e[1].bosses || 0), 0);
    panel(12, 132, 300, 376, s); const title = H.deeds ? '<  RECORDS  >' : '<  DEEDS  >';   // the third page is the Fellowship T2(title, 162, 142, s.gold, 2, s.pal, 'c'); hit(12, 134, 300, 28, () => { H.deeds = ((H.deeds || 0) + 1) % 4; sfx('menu'); });
    (H.deeds ? Records.lines(F) : [['EXPEDITIONS COMPLETED', T_.done], ['LIFETIME SCORE', T_.score], ['BEST EXPEDITION SCORE', T_.best], ['MONSTERS DEFEATED', T_.kills], ['BOSSES DEFEATED', bosses], ['LEGENDARY GEAR FOUND', T_.legend], ['HIGHEST LEVEL', top ? cname(+top[0]) + '  LV ' + top[1].level : '-'], ['MOST USED WARRIOR', used && used[1].stages ? cname(+used[0]) + '  ' + used[1].stages + ' STAGES' : '-'], ['WARRIORS RECRUITED', F.recruited.length + ' OF 15'], ['GREATEST RIVAL', (b => b ? b.f.name + '  ' + b.r.ahead + ' - ' + b.r.behind : '-')(Teams.greatest(F))]])
      .forEach(([k, v], i) => { const y = 164 + i * 34; T2(k, 28, y, s.dim, 1, s.pal); T2(String(v), 28, y + 12, s.l, fitK(String(v), 270, 2), s.pal); });
    panel(320, 132, 436, 376, s); T2('PAST EXPEDITIONS', 538, 142, s.gold, 2, s.pal, 'c'); const L = F.hall, vis = 6, cur = Math.min(H.c.hall || 0, Math.max(0, L.length - 1)), f = win(L.length, cur, vis);
    if (!L.length) wrap('NO EXPEDITION HAS FINISHED YET. YOUR STORY STARTS AT THE GATE.', 360).forEach((l, i) => T2(l, 538, 300 + i * 20, s.dim, 2, s.pal, 'c'));
    for (let i = f; i < Math.min(L.length, f + vis); i++) { const h = L[i], y = 166 + (i - f) * 56, sel = i === cur; plate(330, y, 416, 52, sel ? s.l : s.stone, sel ? s.red : s.lo);
      if (h.adv) { const [a, b] = Adventure.hallLine(h); T2(a, 342, y + 7, s.l, fitK(a, 396, 2), s.pal); T2(b, 342, y + 30, s.dim, 1, s.pal); hit(330, y, 416, 52, () => { H.c.hall = i; sfx('menu'); }); continue; }
      T2('EXPEDITION ' + h.n + (h.win ? '  RETURNED HOME' : '  LOST AT STAGE ' + (h.stages + 1)), 342, y + 7, s.l, 2, s.pal); T2('SCORE ' + h.score + '   ' + h.stages + '/' + (h.of || 8) + ' STAGES   ' + h.party.map(cname).join(', '), 342, y + 30, s.dim, fitK('SCORE ' + h.score + '   ' + h.stages + '/' + (h.of || 8) + ' STAGES   ' + h.party.map(cname).join(', '), 396, 2) > 1 ? 1 : 1, s.pal); hit(330, y, 416, 52, () => { H.c.hall = i; sfx('menu'); }); }
    scrollMarks(s, 736, 166, 492, f, vis, L.length); hit(544, 140, 204, 24, () => { H.dest = 'echoes'; H.tab = 0; sfx('menu'); }); T2('X: ECHOES', 740, 146, s.gold, 1, s.pal, 'r'); return 'UP/DOWN: SCROLL   < >: PAGE   A: COLLECTION   B: BACK';
  }
};
// ECHOES OF THE ANCIENTS: what has been found, mastered and uncovered
HQD.echoes = {
  scene: 'hall', title: 'ECHOES',
  tabs(F) {
    if (typeof Echoes === 'undefined') return [];
    const E = Echoes.book(F), S = (F.secrets || {}).found || {};
    return [
      { n: 'ARTIFACTS', L: ANCIENT_ARTS.map(D => ({ on: E.got[D.id], a: E.got[D.id] ? D.n : '???', b: E.got[D.id] ? D.does : WORLDS[D.world].name })), note: F.total.done < ECHO.wins ? 'TRIALS WAKE AFTER ' + ECHO.wins + ' EXPEDITIONS WON' : 'A RARE GLYPH IN A STAGE BEGINS A TRIAL' },
      { n: 'MASTERY', L: MASTERIES.map(M => ({ on: E['m' + M.cls], a: cname(M.cls), b: E['m' + M.cls] ? 'MASTERED' : M.line + '  ' + (E.mast[M.cls] || 0) + '/' + M.n + '  WINS ' + Math.min(MASTERY_WINS, E.done[M.cls] || 0) + '/' + MASTERY_WINS })), note: 'DEEDS COUNT IN QUEST STAGES YOU PLAY YOURSELF' },
      { n: 'REALM SECRETS', L: SECRET_REALMS.map(D => ({ on: S[D.id], a: S[D.id] ? D.gear : '???', b: WORLDS[D.world].name })), note: 'EACH REALM HIDES ONE' }
    ];
  },
  up(H, p, F, n, lr) { if (lr) { H.tab = ((H.tab || 0) + lr + 3) % 3; sfx('menu'); } },
  draw(s, p, F, H) {
    const T3 = HQD.echoes.tabs(F), cur = T3[H.tab || 0]; if (!cur) return 'B: BACK';
    T3.forEach((t, i) => { const x = 12 + i * 250; button(x, 100, 244, 28, s, i === (H.tab || 0), t.n + '  ' + t.L.filter(e => e.on).length + '/' + t.L.length, '', 1); hit(x, 100, 244, 28, () => { H.tab = i; sfx('menu'); }); });
    panel(12, 132, 744, 376, s);
    cur.L.forEach((e, i) => { const x = 20 + (i % 2) * 366, y = 140 + Math.floor(i / 2) * 38; plate(x, y, 362, 36, s.bg, s.lo); if (e.on) rectF(s.gold, x + 2, y + 2, 4, 32); T2(e.a, x + 8, y + 6, e.on ? s.gold : s.l, fitK(e.a, 346, 2), s.pal); T2(e.b, x + 8, y + 25, s.dim, 1, s.pal); });
    T2(cur.note, 384, 492, s.l, 1, s.pal, 'c');
    return 'LEFT/RIGHT: PAGE   B: BACK';
  }
};
// BESTIARY: every monster and boss, locked until met
HQD.bestiary = {
  scene: 'bestiary', title: 'BESTIARY',
  list() { return Object.keys(BEST).filter(id => !/^(boss|portal)/.test(id)).map(id => ({ id, B: BEST[id], boss: false })).concat(BOSSES.map((B, i) => ({ id: i, B, boss: true }))); },
  known(e) { const r = SaveManager.data.meta.bestiary[e.B.name]; return e.boss || !!r; },
  up(H, p, F, n) { const L = HQD.bestiary.list(); if (n) { H.c.bestiary = ((H.c.bestiary || 0) + n + L.length) % L.length; sfx('menu'); } if (Input.pressed('left') || Input.pressed('right')) { H.c.bestiary = Math.max(0, Math.min(L.length - 1, (H.c.bestiary || 0) + (Input.pressed('right') ? 6 : -6))); sfx('menu'); } },
  draw(s, p, F, H) {
    const L = HQD.bestiary.list(), cur = Math.min(H.c.bestiary || 0, L.length - 1), vis = 8, f = win(L.length, cur, vis), meta = SaveManager.data.meta.bestiary, seen = L.filter(e => !e.boss && meta[e.B.name]).length, e = L[cur], kn = HQD.bestiary.known(e), pal = WORLDS[KEEPPAL].pal;
    panel(12, 132, 300, 376, s); T2(seen + ' OF ' + Object.keys(BEST).filter(id => !/^(boss|portal)/.test(id)).length + ' MONSTERS MET', 162, 140, s.gold, 1, s.pal, 'c');
    for (let i = f; i < Math.min(L.length, f + vis); i++) { const it = L[i], y = 156 + (i - f) * 43, ok = HQD.bestiary.known(it); lrow(s, 20, y, 284, 40, i === cur, ok ? it.B.name : '???', '', it.boss ? 'BOSS' : ok ? 'x' + meta[it.B.name].kills : ''); hit(20, y, 284, 40, () => { H.c.bestiary = i; sfx('menu'); }); }
    scrollMarks(s, 292, 148, 496, f, vis, L.length);
    panel(320, 132, 436, 376, s); glow(538, 250, 110, s.m, .4); rectF(s.stone, 468, 336, 140, 10); const bob = Math.round(Math.sin(U.menuT * 2) * 3);
    if (e.boss) { const sb = shades(e.B.w); ctx.drawImage(bossSprite(e.B.w, sb.pal), 454, 170 + bob, 168, 168); }
    else { const px = [0, 16, 20, 24][e.B.sz] * 7, sil = [s.stone, s.stone, s.stone]; ctx.drawImage(Spr.get('m_' + e.id, kn ? pal : sil, { f: Math.floor(U.menuT * 2) % 2 }), 538 - px / 2, 340 - px + bob, px, px); }
    T2(kn ? e.B.name : '???', 538, 350, s.l, fitK(e.B.name, 410, 3), s.pal, 'c');
    const lines = [];
    if (!kn) lines.push('NOT MET YET. DEFEAT ONE IN QUEST MODE TO RECORD IT.');
    else if (e.boss) lines.push('REALM: ' + WORLDS[e.B.w].name, 'WEAK TO ' + e.B.weakText.toUpperCase(), 'HEALTH ' + e.B.hp + '   STRIKES FOR ' + e.B.atk);
    else { const B = e.B; lines.push('THREAT TIER ' + B.tier + '   HEALTH ' + B.hp + '   SPEED ' + B.spd, 'ATTACK: ' + String(B.at || 'TOUCH').toUpperCase() + (B.atk >= 2 ? ' (HEAVY)' : ''), 'FOUND AROUND ' + String(B.spawn || 'THE MAZE').toUpperCase()); const w = [B.fireWeak && 'WEAK TO FIRE', B.poisonImm && 'IMMUNE TO POISON', B.fireImm && 'IMMUNE TO FIRE', B.freezeImm && 'IMMUNE TO ICE', B.armor && 'ARMORED', B.fly && 'FLIES', B.thief && 'STEALS'].filter(Boolean); if (w.length) lines.push(w.join(', ')); lines.push('DEFEATED BY YOU: ' + (meta[B.name] ? meta[B.name].kills : 0)); }
    lines.forEach((l, i) => wrap(l, 400).forEach((t, j) => T2(t, 538, 390 + i * 24 + j * 12, i === 1 && kn ? s.gold : s.l, 1, s.pal, 'c')));
    return 'UP/DOWN: BROWSE   LEFT/RIGHT: PAGE   B: BACK';
  }
};
function shopNav(H, d, n, nav, lr) {
  if (nav && n) { H.c[d] = ((H.c[d] || 0) + nav + n) % n; H.sell = -1; sfx('menu'); }
  if (lr && d !== 'bestiary') { H.who = (H.who + lr + 3) % 3; H.sell = -1; sfx('menu'); if (d !== 'training') H.c[d] = 0; }
}
function drawHQ() {
  const H = hqs(), p = hero(); if (!p || !p.fw) return; const F = p.fw, D = HQD[H.dest], s = shades(KEEPPAL);
  hqBack(D.scene, s); if (!D.bare || !D.bare(H)) banner(D.title, 44, s, 2); hqHead(s, p);
  const h = D.draw(s, p, F, H); hints(h, s, 518);
}
function updateHQ() {
  const H = hqs(), p = hero(); if (!p || !p.fw) { U.screen = 'quest'; return; } const F = p.fw, D = HQD[H.dest];   // no campaign to stand in: back to the list
  if ((Input.pressed('block') || Input.pressed('select')) && H.dest === 'report') return;
  if ((Input.pressed('block') || Input.pressed('select')) && H.fresh) { H.fresh = null; sfx('menu'); return; }
  if (Input.pressed('block') || Input.pressed('select')) { if (H.dest === 'road') { U.screen = 'quest'; sfx('menu'); return; } if (H.dest === 'fellowship' && H.f.zone === 'grid') { H.f.zone = 'cards'; sfx('menu'); } else if (H.dest === 'armory' && H.slot) HQD.armory.out(H); else backHQ(); return; }
  const n = menuNav(), lr = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0), A = Input.pressed('attack') || Input.pressed('start');
  D.up(H, p, F, n, lr, A);
}

// ---------- the road between stages, and the report after each stage ----------
const openRoad = () => { if (hero() && hero().fw) Champ.join(hero()); const H = hqs(); H.dest = 'road'; H.rb = 0; U.abandon = 0; U.screen = 'hq'; sfx('page'); };
const openReport = () => { const H = hqs(); H.dest = 'report'; U.screen = 'hq'; sfx('page'); };
HQD.road = {
  scene: 'gate',
  get title() { const R = hero().fw.run; return R ? 'STAGE ' + (R.stage + 1) + ' OF ' + Expedition.long(R) : 'THE ROAD'; },
  acts(p) { return [
    () => p.fw.run.champ ? Champ.play(p) : Expedition.play(p),
    () => { if (!U.abandon) { U.abandon = 1; sfx('menu'); return; } U.abandon = 0; Expedition.close(false, { win: false }); openKeep(U.qSlot); }]; },
  up(H, p, F, n, lr, A) { if (!F.run) return openKeep(U.qSlot); if (n && F.run.champ) { const S = F.run.route[F.run.stage]; if (Champ.size(S) < 3 || !Champ.full(S.type)) Champ.pick(p, n); } if (lr) { H.rb = (H.rb + lr + 2) % 2; U.abandon = 0; sfx('menu'); } if (A) HQD.road.acts(p)[H.rb](); },
  draw(s, p, F, H) {
    const R = F.run; if (!R) return 'B: BACK'; if (R.champ) return Champ.road(s, p, F, H); const S = R.route[R.stage], O = OBJ[S.type], fam = FAMILY(O.family), party = Fellow.party(p);
    panel(12, 84, 744, 78, s); journey(s, R.route, R.stage, 96);
    panel(12, 170, 360, 170, s); T2(WORLDS[S.world].name, 192, 180, s.gold, fitK(WORLDS[S.world].name, 340, 3), s.pal, 'c');
    T2(O.name === fam.name ? fam.name : fam.name + ': ' + O.name, 192, 212, s.l, 2, s.pal, 'c'); wrap(O.tip + (S.type === 'treasure' ? '. BANK ' + Expedition.aim('treasure', R.stage, F.exp) + ' IN 5 MINUTES' : S.type === 'relic' ? '. FIRST PLACE EARNS MORE GOLD, MORE EXPERIENCE AND A PRIZE' : ''), 336).slice(0, 4).forEach((l, i) => T2(l, 192, 238 + i * 16, s.dim, 1, s.pal, 'c'));
    if (S.mods.length) { plate(40, 306, 304, 24, s.gold, s.red); T2('CURSE: ' + S.mods.map(m => CURSES[m]).join(', '), 192, 312, s.l, fitK('CURSE: ' + S.mods.map(m => CURSES[m]).join(', '), 290, 1), s.pal, 'c'); }
    panel(380, 170, 376, 170, s);
    party.forEach((cl, i) => { const y = 180 + i * 52, hp = R.hp[i]; plate(390, y, 356, 48, s.stone, s.lo); warrior(KEEPPAL, cl, i ? 0 : p.cos, 418, y + 4, 40, PCOL[0]); T2(cname(cl), 446, y + 6, s.l, 2, s.pal); T2('LV ' + Fellow.entry(p, cl).level, 740, y + 8, s.gold, 1, s.pal, 'r');
      rectF(s.d, 446, y + 28, 288, 12); rectF(hp > .3 ? s.gold : s.l, 448, y + 30, Math.round(284 * Math.max(0, hp)), 8); T2(Math.round(hp * 100) + '%', 740, y + 18, s.dim, 1, s.pal, 'r'); });
    panel(12, 348, 744, 58, s); { const line = 'TOTAL SCORE ' + R.score + (typeof Standings !== 'undefined' ? '   -   ' + Standings.place(R) : ''); T2(line, 384, 354, s.gold, fitK(line, 724, 3), s.pal, 'c'); } T2('CARRIED  ' + R.gold + ' GOLD   ' + R.loot.length + ' ITEMS   KILLS ' + R.kills, 384, 376, s.l, 1, s.pal, 'c'); T2('LOSE AND YOU KEEP ONLY A QUARTER OF THE GOLD, AND ALL EXPERIENCE', 384, 392, s.dim, 1, s.pal, 'c');
    const bs = [['BEGIN THE STAGE', 12, 494], [U.abandon ? 'SURE? GIVE UP' : 'ABANDON', 514, 242]], acts = HQD.road.acts(p);
    bs.forEach(([l, x, w], i) => { button(x, 414, w, 56, s, H.rb === i, l, '', fitK(l, w - 24, 3)); hit(x, 414, w, 56, () => { H.rb = i; acts[i](); }); });
    T2(H.rb === 0 ? 'Q OR PORTRAIT: SWITCH WARRIOR   MENU: GIVE ORDERS' : 'COUNTS AS A DEFEAT', 384, 478, s.dim, 1, s.pal, 'c');
    return 'LEFT/RIGHT: CHOOSE   A: GO   B: SAVE AND REST';
  }
};
HQD.report = {
  scene: 'hall',
  get title() { const r = G.report; return r.done ? (r.win ? r.champ ? 'CHAMPIONS' : 'VICTORY' : r.adv ? 'HOME AGAIN' : 'DEFEAT') : r.champ ? 'TRIAL OVER' : r.win ? 'STAGE CLEARED' : 'STAGE LOST'; },
  go() { const r = G.report; if (r.standings && !r.page) { r.page = 1; r.at = U.menuT; return sfx('page'); } if (r.done) { U.keep = null; openKeep(U.qSlot); } else openRoad(); },
  up(H, p, F, n, lr, A) { if (A) HQD.report.go(); },
  draw(s, p, F, H) {
    // the whole screen: how it ended first, then what was won, one line to a thing
    const r = G.report, ch = r.champ, t = Verdict.time(), next = 'A: CONTINUE';
    const kind = ch ? r.done ? r.win ? 'win' : ch.rank > 1 && ch.rank < 4 ? 'place' : 'lose' : r.place === 1 ? 'win' : r.place < 4 ? 'place' : 'lose' : r.win ? 'win' : r.adv ? 'place' : 'lose';
    const word = kind === 'win' ? r.done && ch ? 'CHAMPIONS' : 'VICTORY' : kind === 'lose' ? 'DEFEAT' : ch ? ORDINAL[r.done ? ch.rank : r.place] + ' PLACE' : 'HOME AGAIN';
    const pal = Verdict.pal(kind); HITS.length = 0;
    const onward = label => { button(264, 462, 240, 46, { ...s, pal, l: pal[2], gold: pal[1], d: pal[0], dim: pal[1], stone: pal[0], lo: pal[1], hi: pal[2], red: pal[1] }, true, label, '', 3); hit(264, 462, 240, 46, () => HQD.report.go()); T2(next, VW / 2, 520, 1, 1, pal, 'c'); return ''; };
    if (r.page) { Standings.draw(s, pal, r, U.menuT - r.at); return onward('CONTINUE'); }
    Verdict.back(kind, t); Verdict.word({ kind, word }, t, 14, 9);
    if (ch && r.done) { Heraldry.draw(ForgeStore.arms(F), 28, 96, 2); Heraldry.draw(ForgeStore.arms(F), VW - 124, 96, 2); }
    Verdict.line(WORLDS[r.world].name + (ch ? (r.type === 'toc' ? '  -  ' + (r.place === 1 ? 'YOUR WARRIOR STOOD LAST' : 'YOUR WARRIOR FELL') : '  -  ' + (ch.mine ? '+' + ch.mine : 'NO') + ' POINTS') : r.win ? r.done ? '' : '  -  STAGE CLEARED' : '  -  ' + (G.why || 'STAGE LOST')), VW / 2, 90, 720, 2, 2, pal, 'c');
    partyOf(p).forEach((cl, i) => Verdict.warrior({ cls: cl, cos: i ? 0 : p.cos, id: i, col: PCOL[0] }, VW / 2 + (i === 1 ? -130 : i === 2 ? 130 : 0), i ? 140 : 128, i ? 56 : 72, kind, t + i * .7, !i && kind === 'win'));
    [['SCORE', r.score], ['GOLD', r.gold], ['XP', r.xp], ['MONSTERS', r.kills]].forEach(([k, v], i) => { const x = 28 + i * 180; rectF(pal[1], x, 218, 168, 58); rectF(pal[0], x + 3, 221, 162, 52); T2(k, x + 84, 225, 1, 1, pal, 'c'); T2(String(v), x + 84, 243, 2, 3, pal, 'c'); });
    const L = []; if (r.levels.length) L.push(['LEVEL UP', r.levels.join(', ')]); { const w = r.levels.length ? partyOf(p).filter(c => Legends.waiting(p, c)).map(cname) : []; if (w.length) L.push(['SKILL POINTS', w.join(', ')]); } if (r.loot.length) L.push(['FOUND', r.loot.join(', ')]); if (r.goals.length) L.push(['PERSONAL QUEST', r.goals.join(', ')]);
    if (r.done && r.unlocked) L.push(['NEW IN HERALDRY', r.unlocked.map(t => t.replace('UNLOCKED: ', '')).join(', ')]);
    if (ch && ch.tie) L.push(['TIED!', 'THE TRIAL OF CHAMPIONS AWAITS']);
    if (ch && ch.rank) L.push(['FINAL STANDINGS', ch.table.join('   ')]);
    if (r.done) { L.push([r.win || r.adv ? 'BANKED' : 'YOU KEEP', r.kept + ' GOLD' + (r.lootCount ? ', ' + r.lootCount + ' ITEMS' : '') + (r.win || r.adv ? '' : ' AND ALL EXPERIENCE')]); if (r.crown) L.push(['NEW TITLE', rankOf(p.fw.exp) + '  (+' + r.crown + ' GOLD)']); if (r.recruited.length) L.push(['NEW RECRUITS', r.recruited.join(', ')]); }
    const step = Math.min(30, Math.floor(160 / Math.max(1, L.length))); L.forEach(([k, v], n) => { const y = 288 + n * step; rectF(pal[1], 40, y + step - 5, 688, 2); T2(k, 48, y + 8, 1, 1, pal); Verdict.line(v, 720, y + 4, 576, 2, 2, pal, 'r'); });
    if (!L.length) T2('A QUIET STAGE. ONWARD.', 384, 330, 2, 2, pal, 'c');
    return onward(r.standings ? 'STANDINGS' : 'CONTINUE');
  }
};

// ---------- new quest: choose your hero and both companions on one screen ----------
const QQ_LAB = ['HERO', 'COMPANION', 'COMPANION'];
function qqInit() { return U.qq || (U.qq = { slot: 0, pick: [null, null, null], cur: 0, name: 0, focus: 'grid' }); }
function qqAssign(Q, i) {
  if (!CLASSES[i].ready) return sfx('hurt');
  const s = Q.slot, old = Q.pick[s], at = Q.pick.indexOf(i);
  if (at >= 0 && at !== s) Q.pick[at] = old === undefined ? null : old;   // picking someone already chosen swaps the two seats
  Q.pick[s] = i; Q.cur = i; sfx('menu');
  const empty = Q.pick.findIndex(v => v === null); if (empty >= 0) Q.slot = empty;
}
function qqDone(Q) { return Q.pick.every(v => v !== null); }
function qqConfirm(Q) {
  if (!qqDone(Q)) return sfx('hurt');
  const slot = U.qNew; Characters.create(slot, Q.pick[0], 0); U.qSlot = slot; const p = Characters.get(slot);
  Fellow.create(p, FNAMES[Q.name], [Q.pick[1], Q.pick[2]]);
  U.qNew = null; U.qq = null; U.stage = 0; FellowForge.open({ p, mode: 'found', done: () => openKeep(slot) });
}
function drawSelectQuest() {
  const w = U.world, s = scene(w), Q = qqInit(), X = 482, cl = CLASSES[Q.cur], kit = KITS[Q.cur];
  T2('CHOOSE YOUR HERO', VW / 2, 12, s.l, 3, s.pal, 'c');
  // the three seats: hero and two companions
  for (let k = 0; k < 3; k++) {
    const x = 50 + k * 144, y = 44, on = Q.slot === k, c = Q.pick[k];
    plate(x, y, 138, 48, on ? s.l : s.stone, on ? s.red : s.lo);
    if (c !== null) warrior(w, c, 0, x + 26, y + 6, 36); else T2('?', x + 26, y + 12, s.dim, 3, s.pal, 'c');
    T2(QQ_LAB[k], x + 48, y + 8, on ? s.gold : s.dim, 1, s.pal); T2(c !== null ? CLASSES[c].name : 'CHOOSE', x + 48, y + 26, on ? s.l : s.dim, 1, s.pal);
    hit(x, y, 138, 48, () => { Q.slot = k; Q.focus = 'grid'; if (Q.pick[k] !== null) Q.cur = Q.pick[k]; sfx('menu'); });
  }
  for (let i = 0; i < 16; i++) {
    const x = 50 + (i % 4) * 106, y = 102 + Math.floor(i / 4) * 96, sel = Q.cur === i && Q.focus === 'grid', seat = Q.pick.indexOf(i);
    if (sel) { ctx.globalAlpha = .3; plate(x - 5, y - 5, 110, 100, s.gold); ctx.globalAlpha = 1; }
    plate(x, y, 100, 90, sel ? s.l : seat >= 0 ? s.m : s.stone, sel ? s.red : s.lo);
    warrior(w, i, 0, x + 50, y + 6, 52); T2(CLASSES[i].name, x + 50, y + 70, sel ? s.l : s.dim, 1, s.pal, 'c');
    if (seat >= 0) { plate(x + 4, y + 4, 22, 16, s.gold, s.d); T2(seat === 0 ? 'H' : String(seat), x + 15, y + 7, s.d, 1, s.pal, 'c'); }
    hit(x, y, 100, 90, () => { Q.focus = 'grid'; if (Q.cur === i && Q.pick[Q.slot] === i) { sfx('menu'); return; } qqAssign(Q, i); });
  }
  panel(X, 50, 236, 452, s);
  glow(X + 118, 120, 80, s.m, .45); rectF(s.stone, X + 58, 150, 120, 8); rectF(s.gold, X + 70, 146, 96, 4);
  warrior(w, Q.cur, 0, X + 118, 52, 96);
  T2(cl.name, X + 118, 168, s.l, textW(cl.name, 3) > 216 ? 2 : 3, s.pal, 'c');
  [['WEAPON', kit.normal.n], ['MAGIC', kit.magic.n], ['GUARD', DISP.runes !== 0 ? DEFENSES[KITS.indexOf(kit)].n : kit.def.n], [kit.form, kit.ult.n]].forEach(([k, v], i) => { const y = 198 + i * 38; T2(k, X + 118, y, s.gold, 1, s.pal, 'c'); T2(v, X + 118, y + 14, s.l, textW(v, 2) > 216 ? 1 : 2, s.pal, 'c'); });
  Belt.preview(ctx, Q.cur, X + 176, 52, s.pal);
  plate(X + 14, 356, 208, 44, s.stone, s.lo);
  T2('NEXT: THE FELLOWSHIP FORGE', X + 118, 364, s.gold, 1, s.pal, 'c'); T2('NAME IT AND GIVE IT ARMS', X + 118, 382, s.l, 1, s.pal, 'c');
  const ok = qqDone(Q); button(X + 14, 412, 208, 48, s, ok && Q.focus === 'ok', ok ? 'SWEAR THE OATH' : 'PICK ALL THREE', '', 2); hit(X + 14, 412, 208, 48, () => qqConfirm(Q));
  T2(ok ? 'BEGIN THE CAMPAIGN' : 'HERO AND TWO COMPANIONS', X + 118, 470, s.dim, 1, s.pal, 'c');
  hints('A: CHOOSE  Y: NEXT SEAT  START: GO  B: BACK', s);
}
function updateSelectQuest() {
  const Q = qqInit();
  if (Input.pressed('block') || Input.pressed('select')) { U.screen = U.selFrom || 'quick'; U.qNew = null; U.qq = null; sfx('menu'); return; }
  if (Input.pressed('interact') || Input.pressed('nextw')) { Q.slot = (Q.slot + 1) % 3; if (Q.pick[Q.slot] !== null) Q.cur = Q.pick[Q.slot]; sfx('menu'); }
  if (Input.pressed('prevw')) { Q.slot = (Q.slot + 2) % 3; if (Q.pick[Q.slot] !== null) Q.cur = Q.pick[Q.slot]; sfx('menu'); }
  if (Q.focus === 'grid') {
    let n = Q.cur; if (Input.pressed('left')) n = (n % 4 + 3) % 4 + Math.floor(n / 4) * 4; if (Input.pressed('right')) n = (n % 4 + 1) % 4 + Math.floor(n / 4) * 4;
    if (Input.pressed('up')) n = (n + 12) % 16;
    if (Input.pressed('down')) { if (Q.cur >= 12) { Q.focus = 'ok'; sfx('menu'); } else n = (n + 4) % 16; }
    if (n !== Q.cur) { Q.cur = n; sfx('menu'); }
    if (Input.pressed('attack')) qqAssign(Q, Q.cur);
    if (Input.pressed('start')) qqConfirm(Q);
  } else {
    if (Input.pressed('up')) { Q.focus = 'grid'; sfx('menu'); }
    if (Input.pressed('attack') || Input.pressed('start')) qqConfirm(Q);
  }
}
