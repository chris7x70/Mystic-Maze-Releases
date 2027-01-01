'use strict';
// ===== EQUIPMENT: the armory, the merchant and the black market on one screen (docs/EQUIPMENT.md) =====
// A green arrow on a place means something better than what is worn is waiting in store.
// Pick a warrior, pick a place, and everything that could go there is listed: worn, owned and for sale, with what it would change.
// Gear is the rules part; HQD.gear below it is the screen.
const PLACES = SLOTS;
const Gear = {
  who: (p, cls, slot) => Fellow.party(p).find(c => c !== cls && Fellow.entry(p, c).gear[slot]),
  rank: g => Outfit.score([g], 'balanced'),
  // everything this warrior could have in this place, in the order shown: worn, owned, on a companion, for sale
  list(p, cls, place) {
    const F = p.fw, m = Fellow.entry(p, cls), out = [], worn = gearById(m.gear[place]), best = (a, b) => Gear.rank(b.g) - Gear.rank(a.g);
    if (worn) out.push({ k: 'worn', g: worn });
    out.push(...F.inv.map((id, i) => ({ k: 'own', i, g: gearById(id) })).filter(o => o.g && o.g.slot === place && Fellow.fits(o.g, cls)).sort(best));
    for (const c of Fellow.party(p)) { const g = c !== cls && gearById(Fellow.entry(p, c).gear[place]); if (g && Fellow.fits(g, cls)) out.push({ k: 'other', g, from: c }); }
    out.push(...Fellow.stock(p).filter(g => g.slot === place).map(g => ({ k: 'buy', g, price: g.price })));
    out.push(...BlackMarket.stock(p).filter(r => r.g.slot === place && !r.sold && Fellow.fits(r.g, cls)).map(r => ({ k: 'market', g: r.g, id: r.id, price: r.g.price })));
    return out;
  },
  // every number a warrior carries, now and as if `item` were worn in `slot` (null item: as if it were taken off)
  stats(p, cls, slot, item) {
    const b = Fellow.bonus(p, cls, slot, item), base = Math.min(200, Experience.maxhp(Fellow.entry(p, cls).level) * 10);
    return [['MAX HEALTH', Math.max(60, base + b.hp), String], ['MANA REGEN', b.regen, v => '+' + Math.round(v * 10) / 10]]
      .concat(KEYS.filter(([k]) => k !== 'hp' && k !== 'regen').map(([k, n]) => [n, b[k], v => fval(k, v)]));
  },
  // why the shops will not sell just now
  shut: (p, e) => e.k === 'buy' || e.k === 'market' ? !!p.fw.run : false,
  buy(p, e) {
    if (Gear.shut(p, e) || p.fw.bank < e.price) return false;
    const ok = e.k === 'market' ? BlackMarket.buy(p, e.id) : Fellow.buy(p, e.g.id);
    if (ok) p.gold = p.fw.bank; return ok;
  },
  equip(p, cls, e) {
    if (e.k === 'other') Fellow.unequip(p, e.from, e.g.slot);
    const i = p.fw.inv.lastIndexOf(e.g.id); return i >= 0 && Fellow.equip(p, cls, i);
  },
  sell(p, e) { if (e.k !== 'own' || p.fw.inv[e.i] !== e.g.id) return false; if (typeof Records !== 'undefined') Records.arms(p.fw); Fellow.sell(p, e.i); p.gold = p.fw.bank; return true; },
  // stored common and uncommon gear that no quick equip would put on anyone in the party
  spares(p) {
    const keep = new Set(); for (const [style] of OUTFITS) for (const g of Gear.planAll(p, style).flat()) keep.add(g.id);
    return p.fw.inv.map((id, i) => ({ i, g: gearById(id) })).filter(o => o.g && o.g.id.startsWith('r.') && o.g.rar <= 1 && !keep.has(o.g.id));
  },
  sellSpares(p) {
    const L = Gear.spares(p); if (!L.length) return 0;
    if (typeof Records !== 'undefined') Records.arms(p.fw);
    for (const o of L.sort((a, b) => b.i - a.i)) Fellow.sell(p, o.i);
    p.gold = p.fw.bank; return L.length;
  },
  // what bestAll would put on each, worked out on a copy of the store so that no item is promised twice
  planAll(p, style) {
    const F = p.fw, inv = F.inv; F.inv = inv.slice();
    const out = Fellow.party(p).map(c => { const m = Fellow.entry(p, c), L = Outfit.changes(p, c, style); for (const g of L) { F.inv.splice(F.inv.indexOf(g.id), 1); if (m.gear[g.slot]) F.inv.push(m.gear[g.slot]); } return L; });
    F.inv = inv; return out;
  },
  // the best for each of the three in turn, the leader choosing first
  bestAll(p, style) { return Fellow.party(p).reduce((n, c) => n + Outfit.apply(p, c, style), 0); },
  // is something better than what is worn waiting in store
  better(p, cls, slot) { const w = gearById(Fellow.entry(p, cls).gear[slot]), top = w ? Gear.rank(w) : 0; return p.fw.inv.some(id => { const g = gearById(id); return g && g.slot === slot && Fellow.fits(g, cls) && Gear.rank(g) > top + 1e-9; }); }
};

// ---------- the screen ----------
const GEARBAR = [['one', 'BEST GEAR'], ['all', 'BEST FOR ALL'], ['spares', 'SELL SPARES'], ['simple', 'UPGRADES']];
const GEARTAG = { worn: 'WORN', own: 'OWNED', other: 'ON', buy: 'SHOP', market: 'MARKET' };
const openGear = place => { openHQ('gear'); const H = hqs(); if (place) { H.all = true; H.place = PLACES.indexOf(place); H.gz = 'list'; } H.gat = 0; };
HQD.gear = {
  scene: 'armory', title: 'EQUIPMENT', bare: () => true,
  place: H => PLACES[H.place || 0],
  cards(H, p, c) { return Upgrades.list(p, c); },
  entries(H, p, c) { return H.best ? OUTFITS.map(([id, name, say]) => ({ k: 'outfit', id, name, say })) : Gear.list(p, c, HQD.gear.place(H)); },
  cur(H, L) { return Math.max(0, Math.min(H.gat || 0, L.length - 1)); },
  turn(H, i) { H.who = (i + 3) % 3; H.gat = 0; H.sure = null; H.ask = null; sfx('menu'); },
  pick(H, i) { H.place = i; H.gat = 0; H.best = null; H.sure = null; sfx('menu'); },
  say(H, t) { H.note = { t, at: performance.now() }; },
  // what the big button does for this line, and whether it can
  main(H, p, c, e) {
    if (!e) return null;
    if (e.k === 'outfit') { const n = H.best === 'all' ? Gear.planAll(p, e.id).reduce((a, L) => a + L.length, 0) : Outfit.changes(p, c, e.id).length; return { t: n ? (H.best === 'all' ? 'EQUIP ALL THREE' : 'EQUIP ALL') : 'ALREADY WORN', on: !!n }; }
    if (e.k === 'worn') return { t: 'TAKE OFF', on: true };
    if (e.k === 'own') return { t: 'EQUIP', on: true };
    if (e.k === 'other') return { t: 'TAKE FROM ' + cname(e.from), on: true };
    if (Gear.shut(p, e)) return { t: 'SHOP SHUT', on: false };
    return p.fw.bank >= e.price ? { t: 'BUY ' + e.price, on: true } : { t: 'NEED ' + (e.price - p.fw.bank) + ' MORE', on: false };
  },
  // the small button: sell what is owned, or buy another potion
  side(H, p, c, e) {
    if (!e) return null;
    if (e.k === 'own') return { t: H.sure === 'S' + e.i ? 'SURE? +' + Fellow.value(e.g) : 'SELL ' + Fellow.value(e.g), on: true };
    return null;
  },
  act(H, p, c, e) {
    const B = HQD.gear.main(H, p, c, e); if (!B || !B.on) return sfx('denied');
    H.sure = null;
    if (e.k === 'outfit') { if (H.best === 'all') Gear.bestAll(p, e.id); else Outfit.apply(p, c, e.id); sfx('equip'); HQD.gear.say(H, e.name + ' PUT ON'); H.best = null; H.gat = 0; H.gz = 'slots'; return; }
    if (e.k === 'worn') { Fellow.unequip(p, c, e.g.slot); return sfx('menu'); }
    if (e.k === 'own' || e.k === 'other') { if (!Gear.equip(p, c, e)) return sfx('denied'); H.gat = 0; return sfx('equip'); }
    if (!Gear.buy(p, e)) return sfx('denied'); sfx('buy'); H.ask = { e: { k: 'own', g: e.g } };
  },
  second(H, p, c, e) {
    const B = HQD.gear.side(H, p, c, e); if (!B || !B.on) return sfx('denied');
    if (H.sure !== 'S' + e.i) { H.sure = 'S' + e.i; return sfx('menu'); }
    H.sure = null; sfx(Gear.sell(p, e) ? 'buy' : 'denied');
  },
  // just bought: wear it now, or leave it in store
  answer(H, p, c, yes) {
    const e = H.ask && H.ask.e; H.ask = null; if (!e) return;
    if (!yes) { HQD.gear.say(H, 'KEPT IN STORE'); return sfx('menu'); }
    Gear.equip(p, c, e);
    H.gat = 0; sfx('equip');
  },
  bar(H, p, id) {
    if (id === 'simple') { H.all = false; H.row = 0; H.gz = 'slots'; H.best = null; H.sure = null; return sfx('menu'); }
    H.sure = H.sure === 'spares' && id === 'spares' ? H.sure : null;
    if (id === 'back') return backHQ();
    if (id === 'spares') {
      if (!Gear.spares(p).length) return sfx('denied');
      if (H.sure !== 'spares') { H.sure = 'spares'; return sfx('menu'); }
      H.sure = null; const n = Gear.sellSpares(p); HQD.gear.say(H, n + (n === 1 ? ' SPARE SOLD' : ' SPARES SOLD')); return sfx('buy');
    }
    H.best = id; H.gz = 'list'; H.gat = 0; sfx('menu');
  },
  // B steps back one thing at a time; false when there is nothing left to step out of
  back(H) {
    if (!H.all) { if (H.sure) { H.sure = null; sfx('menu'); return true; } return false; }
    if (H.ask) { HQD.gear.answer(H, hero(), partyOf(hero())[H.who], false); return true; }
    if (H.best) { H.best = null; H.gat = 0; H.gz = 'slots'; sfx('menu'); return true; }
    if (H.gz && H.gz !== 'slots') { H.gz = 'slots'; H.sure = null; sfx('menu'); return true; }
    return false;
  },
  up(H, p, F, n, lr, A) {
    if (!H.all) return Upgrades.up(H, p, n, lr, A);
    const c = partyOf(p)[H.who];
    if (H.ask) { if (A) HQD.gear.answer(H, p, c, true); return; }
    const turn = (Input.pressed('nextw') ? 1 : 0) - (Input.pressed('prevw') ? 1 : 0); if (turn) return HQD.gear.turn(H, H.who + turn);
    const L = HQD.gear.entries(H, p, c), at = HQD.gear.cur(H, L), z = H.gz || 'slots';
    if (Input.pressed('swap')) return HQD.gear.bar(H, p, 'one');
    if (z === 'who') { if (lr) HQD.gear.turn(H, H.who + lr); else if (n > 0 || A) { H.gz = 'slots'; sfx('menu'); } return; }
    if (z === 'slots') {
      let i = H.place || 0;
      if (lr) return HQD.gear.pick(H, i ^ 1);
      if (n < 0) { if (i < 2) { H.gz = 'who'; return sfx('menu'); } return HQD.gear.pick(H, i - 2); }
      if (n > 0) { if (i > 5) { H.gz = 'bar'; H.bi = 0; return sfx('menu'); } return HQD.gear.pick(H, i + 2); }
      if (A) { H.gz = 'list'; H.gat = 0; sfx('ok'); } return;
    }
    if (z === 'bar') { if (lr) { H.bi = ((H.bi || 0) + lr + 4) % 4; H.sure = null; sfx('menu'); } else if (n < 0) { H.gz = 'slots'; sfx('menu'); } else if (A) HQD.gear.bar(H, p, GEARBAR[H.bi || 0][0]); return; }
    if (lr) { H.gz = 'slots'; H.best = null; H.sure = null; return sfx('menu'); }
    if (n) { if (n > 0 && at >= L.length - 1) { H.gz = 'bar'; H.bi = 0; } else H.gat = Math.max(0, at + n); H.sure = null; return sfx('menu'); }
    if (A) HQD.gear.act(H, p, c, L[at]); else if (Input.pressed('interact')) HQD.gear.second(H, p, c, L[at]);
  },

  draw(s, p, F, H) {
    if (!H.all) return Upgrades.draw(s, p, F, H);
    const G_ = HQD.gear, party = partyOf(p), c = party[H.who], z = H.gz || 'slots', m = Fellow.entry(p, c), place = G_.place(H);
    const L = G_.entries(H, p, c), cur = G_.cur(H, L), e = H.ask ? H.ask.e : L[cur], lit = (x, y, w, h) => { plate(x - 2, y - 2, w + 4, h + 4, s.gold); };
    // ---- who, and where on them ----
    party.forEach((q, i) => { const x = 8 + i * 72, on = i === H.who; if (on && z === 'who') lit(x, 44, 68, 52); plate(x, 44, 68, 52, on ? s.l : s.stone, on ? s.red : s.lo); warrior(KEEPPAL, q, i ? 0 : p.cos, x + 34, 47, 34, fellowCol(p.fw)); T2(cname(q), x + 34, 84, on ? s.l : s.dim, 1, s.pal, 'c'); hit(x, 44, 68, 52, () => { if (!H.ask) G_.turn(H, i); }); });
    PLACES.forEach((slot, i) => {
      const x = 8 + (i % 2) * 108, y = 102 + Math.floor(i / 2) * 50, on = i === (H.place || 0) && !H.best, g = gearById(m.gear[slot]), col = g ? Equip.rarity(g).c : s.stone;
      if (on && z === 'slots') lit(x, y, 104, 46);
      plate(x, y, 104, 46, on ? s.l : col, on ? s.red : s.lo); gearIcon(s, slot, x + 21, y + 23, col, .7);
      T2(slot.toUpperCase(), x + 40, y + 20, g || on ? s.l : s.dim, 1, s.pal);
      if (Gear.better(p, c, slot)) { rectF('#63c96a', x + 92, y + 5, 3, 11); rectF('#63c96a', x + 89, y + 8, 9, 2); rectF('#63c96a', x + 91, y + 6, 5, 2); }   // an arrow up
      hit(x, y, 104, 46, () => { if (H.ask) return; G_.pick(H, i); H.gz = 'list'; });
    });
    panel(8, 302, 212, 168, s); glow(114, 374, 60, s.m, .35); rectF(s.stone, 70, 412, 88, 6); warrior(KEEPPAL, c, c === p.cls ? p.cos : 0, 114, 332, 80, fellowCol(p.fw));
    T2(cname(c), 114, 312, s.l, fitK(cname(c), 190, 2), s.pal, 'c'); T2('LEVEL ' + m.level, 114, 426, s.gold, 2, s.pal, 'c'); T2('HEALTH ' + Fellow.maxhp(p, c), 114, 448, s.l, 1, s.pal, 'c');
    // ---- everything that could go there ----
    panel(228, 44, 296, 426, s);
    T2(H.best ? (H.best === 'all' ? 'BEST FOR ALL THREE' : 'BEST FOR THE ' + cname(c)) : place.toUpperCase(), 376, 53, s.gold, 1, s.pal, 'c');
    const vis = 9, from = win(L.length, cur, vis);
    if (!L.length) wrap('NOTHING TO OWN OR BUY HERE YET. IT IS FOUND IN THE MAZE, AND THE SHOP CHANGES AFTER EVERY EXPEDITION.', 250).forEach((l, i) => T2(l, 376, 220 + i * 16, s.dim, 1, s.pal, 'c'));
    L.slice(from, from + vis).forEach((q, j) => {
      const i = from + j, y = 66 + j * 44, sel = i === cur && !H.ask, x = 236, w = 280;
      if (sel && z === 'list') lit(x, y, w, 41);
      plate(x, y, w, 41, sel ? s.l : s.stone, sel ? s.red : s.lo);
      let name, note, tag, tc = s.gold, nc = s.l;
      if (q.k === 'outfit') { name = q.name; note = q.say; tag = ''; }
      else { const R = Equip.rarity(q.g); rectF(R.c, x + 4, y + 5, 5, 31); name = q.g.name; nc = sel ? s.l : R.c; note = R.n + (q.g.lv ? '  LEVEL ' + q.g.lv : '');
        if (q.price !== undefined) { tag = String(q.price); tc = F.bank >= q.price ? s.gold : s.red; note = (q.k === 'market' ? 'BLACK MARKET  ' : 'FOR SALE  ') + note; } else tag = q.k === 'other' ? 'ON ' + cname(q.from) : GEARTAG[q.k]; }
      const tw = tag ? textW(tag, 1) + 8 : 0;
      T2(name, x + 16, y + 8, nc, fitK(name, w - 24 - tw, 2), s.pal); T2(note, x + 16, y + 29, s.dim, 1, s.pal); if (tag) T2(tag, x + w - 8, y + 9, tc, 1, s.pal, 'r');
      hit(x, y, w, 41, () => { if (H.ask) return; if (cur === i && H.gz === 'list') G_.act(H, p, c, q); else { H.gat = i; H.gz = 'list'; H.sure = null; sfx('menu'); } });
    });
    scrollMarks(s, 510, 53, 460, from, vis, L.length);
    // ---- what it is, and what it would change ----
    panel(528, 44, 232, 426, s);
    const X = 540, W = 208, MID = 644;
    let y = 54; const head = (t, col) => { wrap(t, 200).slice(0, 2).forEach(l => { T2(l, MID, y, col, fitK(l, W, 2), s.pal, 'c'); y += 18; }); };
    const lines = (t, col, max) => { for (const l of wrap1(t, W - 8).slice(0, max || 3)) { if (y > 210) return; T2(l, MID, y, col, 1, s.pal, 'c'); y += 11; } y += 2; };
    let slot, item, table = false;
    if (e && e.k === 'outfit') {
      head(e.name, s.gold); y += 4;
      const all = H.best === 'all' ? Gear.planAll(p, e.id) : null; (all ? party : [c]).forEach((q, j) => { const ch = all ? all[j] : Outfit.changes(p, q, e.id); if (H.best === 'all') { T2(cname(q), X, y, s.l, 1, s.pal); T2(ch.length ? ch.length + ' NEW' : 'ALREADY BEST', X + W, y, ch.length ? s.gold : s.dim, 1, s.pal, 'r'); y += 14; } else for (const g of ch) { T2(g.slot.toUpperCase(), X, y, s.dim, 1, s.pal); T2(g.name, X + 52, y, Equip.rarity(g).c, 1, s.pal); y += 12; } });
      if (H.best === 'one') { const ch = Outfit.changes(p, c, e.id), was = m.gear, a = Gear.stats(p, c); m.gear = Object.assign({}, was); for (const g of ch) m.gear[g.slot] = g.id; const b = Gear.stats(p, c); m.gear = was; G_.table(s, a, b, 222); }
    } else {
      const g = e && e.g; slot = g ? g.slot : place; item = g ? (e.k === 'worn' ? null : g) : undefined; table = true;
      if (g) {
        const R = Equip.rarity(g); head(g.name, R.c); T2(R.n + ' ' + g.slot.toUpperCase() + (g.lv ? '  LEVEL ' + g.lv : ''), MID, y, R.c, 1, s.pal, 'c'); y += 14;
        for (const t of Equip.lines(g)) lines(t, s.gold, 2);
        if (g.set) { const S = setById(g.set), k = Equip.worn(m, g.slot, g).filter(o => o.set === g.set).length; lines('SET ' + k + ' OF 4. TWO: ' + S.two[2], k >= 2 ? s.gold : s.dim, 2); }
      } else { head(H.best ? '' : place.toUpperCase(), s.dim); lines('NOTHING TO SHOW', s.dim); }
      const now = Gear.stats(p, c), then = g ? Gear.stats(p, c, slot, item) : null;
      G_.table(s, now, then, 222, e && e.k === 'worn' ? 'IF TAKEN OFF' : g ? 'WITH THIS' : null);
    }
    // ---- the buttons for this line ----
    if (H.ask) {
      plate(532, 388, 224, 78, s.gold, s.d); T2('BOUGHT! EQUIP IT NOW?', MID, 396, s.gold, 1, s.pal, 'c');
      actBtn(s, 538, 410, 104, 50, 'YES', true, () => G_.answer(H, p, c, true)); actBtn(s, 646, 410, 104, 50, 'NO', false, () => G_.answer(H, p, c, false));
    } else {
      const B = G_.main(H, p, c, e), S = G_.side(H, p, c, e);
      if (e && Gear.shut(p, e)) T2('SHOPS OPEN AFTER THE EXPEDITION', MID, 396, s.red, 1, s.pal, 'c');
      if (B) actBtn(s, 540, 408, 208, 30, B.t, B.on, () => G_.act(H, p, c, e));
      if (S) actBtn(s, 540, 440, 208, 24, S.t, S.on && H.sure === 'S' + (e && e.i), () => G_.second(H, p, c, e));
    }
    // ---- along the bottom ----
    const spares = Gear.spares(p);
    GEARBAR.forEach(([id, n], i) => {
      const x = 8 + i * 190, w = 182, on = z === 'bar' && (H.bi || 0) === i;
      const t = id === 'spares' ? (H.sure === 'spares' ? 'SURE? +' + spares.reduce((a, o) => a + Fellow.value(o.g), 0) : 'SELL ' + spares.length + (spares.length === 1 ? ' SPARE' : ' SPARES')) : n;
      button(x, 476, w, 32, s, on, t, '', fitK(t, w - 18, 2)); hit(x, 476, w, 32, () => { if (!H.ask) G_.bar(H, p, id); });
    });
    if (H.note && performance.now() - H.note.at < 1800) { plate(232, 440, 288, 24, s.gold, s.d); T2(H.note.t, 376, 448, s.gold, 1, s.pal, 'c'); }
    return H.ask ? 'A: YES   B: NO' : z === 'list' ? 'A: CHOOSE   Y: SELL   X: BEST GEAR   B: BACK' : 'A: OPEN   X: BEST GEAR   LB/RB: WARRIOR   B: BACK';
  },
  // the numbers, and beside them what they would become
  table(s, now, then, y, label) {
    const X = 540, W = 208; rectF(s.stone, X, y, W, 2); y += 7; T2('STATS', X, y, s.gold, 1, s.pal); T2('NOW', X + 124, y, s.dim, 1, s.pal, 'r'); if (then && label !== null) T2(label || 'WITH THIS', X + W, y, s.dim, 1, s.pal, 'r'); y += 13;
    now.forEach(([k, v, f], i) => {
      const n = then ? then[i][1] : v, d = n - v, col = Math.abs(d) < 1e-9 ? null : d > 0 ? '#63c96a' : '#ff5a5a';
      if (col) { rectF(col, X - 2, y - 1, 2, 9); }
      T2(k, X + 2, y, col ? s.l : s.dim, 1, s.pal); T2(f(v), X + 124, y, s.l, 1, s.pal, 'r');
      if (col) T2(f(n) + (d > 0 ? ' UP' : ' DOWN'), X + W, y, col, 1, s.pal, 'r');
      y += 12;
    });
  }
};

// ---------- the simple view: eight cards, each saying what you wear and the one better thing you could ==========
const Upgrades = {
  VIS: 4, BAR: [['all', 'ALL GEAR'], ['best', 'BEST FOR ALL'], ['back', 'BACK']],
  // the best thing within reach for one place: in store first, then what can be paid for, then the nearest to save for
  one(p, c, slot) {
    const w = gearById(Fellow.entry(p, c).gear[slot]), top = w ? Gear.rank(w) : 0;
    const better = Gear.list(p, c, slot).filter(e => e.k !== 'worn' && e.k !== 'other' && !Gear.shut(p, e) && Gear.rank(e.g) > top + 1e-9);
    const rank = L => L.sort((a, b) => Gear.rank(b.g) - Gear.rank(a.g))[0];
    const next = rank(better.filter(e => e.k === 'own')) || rank(better.filter(e => e.price <= p.fw.bank)) || better.sort((a, b) => a.price - b.price)[0];
    return { slot, worn: w, next, ready: !!next && (next.k === 'own' || next.price <= p.fw.bank) };
  },
  // ready ones first, then those to save for, then the finished places
  list: (p, c) => PLACES.map(slot => Upgrades.one(p, c, slot)).sort((a, b) => (b.ready - a.ready) || (!!b.next - !!a.next)),
  // the one line that changes most, now and next
  line(p, c, q) {
    const now = Gear.stats(p, c), then = q.next ? Gear.stats(p, c, q.slot, q.next.g) : now;
    let best = -1, size = 0, loses = null;
    now.forEach(([k, v], i) => { const d = then[i][1] - v, rel = Math.abs(d) / (Math.abs(v) || 1); if (d > 1e-9 && (best < 0 || rel > size)) { best = i; size = rel; } if (d < -1e-9 && !loses) loses = k; });
    if (best < 0) return { k: q.next ? Equip.brief(q.next.g) : '', a: '', b: '', loses };
    const [k, v, f] = now[best]; return { k, a: f(v), b: f(then[best][1]), loses };
  },
  act(H, p, c, q) {
    if (!q || !q.next || !q.ready) return sfx('denied');
    const e = q.next;
    if (e.k !== 'own') {   // spending gold takes a second press
      if (H.sure !== 'U' + q.slot) { H.sure = 'U' + q.slot; return sfx('menu'); }
      H.sure = null; if (!Gear.buy(p, e)) return sfx('denied'); sfx('buy');
      if (!Gear.equip(p, c, { k: 'own', g: e.g })) return;
    } else if (!Gear.equip(p, c, e)) return sfx('denied');
    H.sure = null; H.row = 0; sfx('equip'); HQD.gear.say(H, e.g.name + ' PUT ON');
  },
  bar(H, p, id) {
    H.sure = null;
    if (id === 'back') return backHQ();
    if (id === 'all') { H.all = true; H.gz = 'slots'; H.gat = 0; return sfx('menu'); }
    H.all = true; H.best = 'all'; H.gz = 'list'; H.gat = 0; sfx('menu');
  },
  up(H, p, n, lr, A) {
    const c = partyOf(p)[H.who], L = Upgrades.list(p, c), turn = (Input.pressed('nextw') ? 1 : 0) - (Input.pressed('prevw') ? 1 : 0) || lr;
    if (H.gz === 'bar') { if (lr) { H.bi = ((H.bi || 0) + lr + 3) % 3; sfx('menu'); } else if (n < 0) { H.gz = 'slots'; sfx('menu'); } else if (A) Upgrades.bar(H, p, Upgrades.BAR[H.bi || 0][0]); return; }
    if (turn) { H.row = 0; return HQD.gear.turn(H, H.who + turn); }
    if (Input.pressed('swap')) return Upgrades.bar(H, p, 'best');
    if (n) { H.sure = null; if (n > 0 && (H.row || 0) >= L.length - 1) { H.gz = 'bar'; H.bi = 0; } else H.row = Math.max(0, (H.row || 0) + n); return sfx('menu'); }
    if (A) Upgrades.act(H, p, c, L[H.row || 0]);
  },
  draw(s, p, F, H) {
    const party = partyOf(p), c = party[H.who], L = Upgrades.list(p, c), cur = Math.min(H.row || 0, L.length - 1), bar = H.gz === 'bar';
    party.forEach((q, i) => { const x = 60 + i * 112, on = i === H.who; plate(x, 44, 108, 46, on ? s.l : s.stone, on ? s.red : s.lo); warrior(KEEPPAL, q, i ? 0 : p.cos, x + 22, 49, 34, fellowCol(p.fw)); T2(cname(q), x + 42, 62, on ? s.l : s.dim, fitK(cname(q), 62, 1), s.pal); hit(x, 44, 108, 46, () => { H.row = 0; HQD.gear.turn(H, i); }); });
    T2('UPGRADES', 708, 60, s.gold, 2, s.pal, 'r');
    const vis = Upgrades.VIS, from = win(L.length, cur, vis);
    L.slice(from, from + vis).forEach((q, j) => {
      const i = from + j, y = 98 + j * 91, sel = i === cur && !bar, x = 60, w = 648, e = q.next;
      if (sel) plate(x - 3, y - 3, w + 6, 90, s.gold);
      plate(x, y, w, 84, sel ? s.l : s.stone, s.lo);
      // the picture and the price
      const g = e ? e.g : q.worn, col = g ? Equip.rarity(g).c : s.stone;
      plate(x + 6, y + 6, 92, 72, col, s.d); gearIcon(s, q.slot, x + 52, y + 32, col, .9);
      if (e) T2(e.k === 'own' ? 'FREE' : e.price + ' G', x + 52, y + 66, e.k === 'own' ? '#63c96a' : q.ready ? s.gold : s.red, 1, s.pal, 'c');
      // the name of the place, and what to press
      rectF(s.stone, x + 104, y + 6, w - 110, 22); T2(q.slot.toUpperCase(), x + 114, y + 10, s.l, 2, s.pal);
      const act = !e ? 'BEST YOU CAN GET' : !q.ready ? 'NEED ' + (e.price - F.bank) + ' MORE' : H.sure === 'U' + q.slot ? 'PRESS AGAIN TO BUY' : e.k === 'own' ? 'EQUIP' : 'BUY';
      T2(act, x + w - 16, y + 13, !e ? s.dim : q.ready ? s.gold : s.red, 1, s.pal, 'r');
      // now, and next
      const t = Upgrades.line(p, c, q), name = q.worn ? q.worn.name : 'NOTHING';
      T2(name, x + 114, y + 36, s.l, fitK(name, 220, 2), s.pal);
      if (e) {
        T2(t.a ? t.k + ' ' + t.a : 'NOW', x + 114, y + 62, s.dim, 1, s.pal);
        T2('>>', x + 364, y + 44, s.gold, 3, s.pal, 'c');
        T2(e.g.name, x + 396, y + 36, s.gold, fitK(e.g.name, 240, 2), s.pal);
        const after = t.a ? t.k + ' ' + t.b : t.k; T2(after, x + 396, y + 62, s.gold, 1, s.pal);
        if (t.loses) T2('LESS ' + t.loses, x + w - 16, y + 72, '#ff5a5a', 1, s.pal, 'r');
      }
      hit(x, y, w, 84, () => { if (H.gz !== 'bar' && cur === i) Upgrades.act(H, p, c, q); else { H.row = i; H.gz = 'slots'; H.sure = null; sfx('menu'); } });
    });
    scrollMarks(s, 724, 98, 450, from, vis, L.length);
    const touched = typeof TouchNav !== 'undefined' && TouchNav.menu(); (touched ? Upgrades.BAR.slice(0, 2) : Upgrades.BAR).forEach(([id, n], i) => { const x = (touched ? 170 : 60) + i * 220, on = bar && (H.bi || 0) === i; button(x, 470, 208, 36, s, on, n, '', 2); hit(x, 470, 208, 36, () => Upgrades.bar(H, p, id)); });
    if (H.note && performance.now() - H.note.at < 1800) { plate(164, 436, 440, 24, s.gold, s.d); T2(H.note.t, VW / 2, 444, s.gold, 1, s.pal, 'c'); }
    return 'A: GET IT   LEFT/RIGHT: WARRIOR   B: BACK';
  }
};
