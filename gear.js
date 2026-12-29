'use strict';
// ===== EQUIPMENT: the armory, the merchant, the black market and the apothecary on one screen (docs/EQUIPMENT.md) =====
// A green arrow on a place means something better than what is worn is waiting in store.
// Pick a warrior, pick a place, and everything that could go there is listed: worn, owned and for sale, with what it would change.
// Gear is the rules part; HQD.gear below it is the screen.
const PLACES = SLOTS.concat(['flask']);
const Gear = {
  who: (p, cls, slot) => Fellow.party(p).find(c => c !== cls && Fellow.entry(p, c).gear[slot]),
  rank: g => Outfit.score([g], 'balanced'),
  // everything this warrior could have in this place, in the order shown: worn, owned, on a companion, for sale
  list(p, cls, place) {
    if (place === 'flask') return POTIONS.map(q => ({ k: 'flask', q }));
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
const GEARBAR = [['one', 'BEST GEAR'], ['all', 'BEST FOR ALL'], ['spares', 'SELL SPARES'], ['back', 'BACK']];
const GEARTAG = { worn: 'WORN', own: 'OWNED', other: 'ON', buy: 'SHOP', market: 'MARKET' };
const openGear = place => { openHQ('gear'); const H = hqs(); if (place) { H.place = PLACES.indexOf(place); H.gz = 'list'; } H.gat = 0; };
function flaskIcon(s, x, y, col) { rectF(col, x - 3, y - 12, 6, 6); rectF(s.stone, x - 5, y - 14, 10, 3); rectF(col, x - 9, y - 6, 18, 16); rectF(col, x - 6, y + 10, 12, 3); rectF(s.l, x - 6, y - 3, 3, 8); }
HQD.gear = {
  scene: 'armory', title: 'EQUIPMENT', bare: () => true,
  place: H => PLACES[H.place || 0],
  entries(H, p, c) { return H.best ? OUTFITS.map(([id, name, say]) => ({ k: 'outfit', id, name, say })) : Gear.list(p, c, HQD.gear.place(H)); },
  cur(H, L) { return Math.max(0, Math.min(H.gat || 0, L.length - 1)); },
  turn(H, i) { H.who = (i + 3) % 3; H.gat = 0; H.sure = null; H.ask = null; sfx('menu'); },
  pick(H, i) { H.place = i; H.gat = 0; H.best = null; H.sure = null; sfx('menu'); },
  say(H, t) { H.note = { t, at: performance.now() }; },
  // what the big button does for this line, and whether it can
  main(H, p, c, e) {
    if (!e) return null;
    if (e.k === 'outfit') { const n = H.best === 'all' ? Gear.planAll(p, e.id).reduce((a, L) => a + L.length, 0) : Outfit.changes(p, c, e.id).length; return { t: n ? (H.best === 'all' ? 'EQUIP ALL THREE' : 'EQUIP ALL') : 'ALREADY WORN', on: !!n }; }
    if (e.k === 'flask') { const F = p.fw, q = e.q; if (Apothecary.carried(F, c) === q.id) return { t: 'PUT AWAY', on: true }; if (Apothecary.have(F, q.id)) return { t: 'CARRY', on: true }; return { t: F.bank >= q.price ? 'BUY ' + q.price : 'NEED ' + (q.price - F.bank) + ' MORE', on: Apothecary.can(F, q.id) }; }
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
    if (e.k === 'flask' && (Apothecary.have(p.fw, e.q.id) || Apothecary.carried(p.fw, c) === e.q.id)) return { t: Apothecary.have(p.fw, e.q.id) >= POTION.max ? 'SHELF FULL' : 'BUY ANOTHER ' + e.q.price, on: Apothecary.can(p.fw, e.q.id) };
    return null;
  },
  act(H, p, c, e) {
    const B = HQD.gear.main(H, p, c, e); if (!B || !B.on) return sfx('denied');
    H.sure = null;
    if (e.k === 'outfit') { if (H.best === 'all') Gear.bestAll(p, e.id); else Outfit.apply(p, c, e.id); sfx('equip'); HQD.gear.say(H, e.name + ' PUT ON'); H.best = null; H.gat = 0; H.gz = 'slots'; return; }
    if (e.k === 'flask') {
      const F = p.fw, id = e.q.id;
      if (Apothecary.carried(F, c) === id || Apothecary.have(F, id)) { Apothecary.carry(p, c, id); return sfx('equip'); }
      if (!Apothecary.buy(p, id)) return sfx('denied'); sfx('buy'); H.ask = { e }; return;
    }
    if (e.k === 'worn') { Fellow.unequip(p, c, e.g.slot); return sfx('menu'); }
    if (e.k === 'own' || e.k === 'other') { if (!Gear.equip(p, c, e)) return sfx('denied'); H.gat = 0; return sfx('equip'); }
    if (!Gear.buy(p, e)) return sfx('denied'); sfx('buy'); H.ask = { e: { k: 'own', g: e.g } };
  },
  second(H, p, c, e) {
    const B = HQD.gear.side(H, p, c, e); if (!B || !B.on) return sfx('denied');
    if (e.k === 'flask') return sfx(Apothecary.buy(p, e.q.id) ? 'buy' : 'denied');
    if (H.sure !== 'S' + e.i) { H.sure = 'S' + e.i; return sfx('menu'); }
    H.sure = null; sfx(Gear.sell(p, e) ? 'buy' : 'denied');
  },
  // just bought: wear it now, or leave it in store
  answer(H, p, c, yes) {
    const e = H.ask && H.ask.e; H.ask = null; if (!e) return;
    if (!yes) { HQD.gear.say(H, 'KEPT IN STORE'); return sfx('menu'); }
    if (e.k === 'flask') Apothecary.carry(p, c, e.q.id); else Gear.equip(p, c, e);
    H.gat = 0; sfx('equip');
  },
  bar(H, p, id) {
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
    if (H.ask) { HQD.gear.answer(H, hero(), partyOf(hero())[H.who], false); return true; }
    if (H.best) { H.best = null; H.gat = 0; H.gz = 'slots'; sfx('menu'); return true; }
    if (H.gz && H.gz !== 'slots') { H.gz = 'slots'; H.sure = null; sfx('menu'); return true; }
    return false;
  },
  up(H, p, F, n, lr, A) {
    const c = partyOf(p)[H.who];
    if (H.ask) { if (A) HQD.gear.answer(H, p, c, true); return; }
    const turn = (Input.pressed('nextw') ? 1 : 0) - (Input.pressed('prevw') ? 1 : 0); if (turn) return HQD.gear.turn(H, H.who + turn);
    const L = HQD.gear.entries(H, p, c), at = HQD.gear.cur(H, L), z = H.gz || 'slots';
    if (Input.pressed('swap')) return HQD.gear.bar(H, p, 'one');
    if (z === 'who') { if (lr) HQD.gear.turn(H, H.who + lr); else if (n > 0 || A) { H.gz = 'slots'; sfx('menu'); } return; }
    if (z === 'slots') {
      let i = H.place || 0;
      if (lr) return HQD.gear.pick(H, Math.floor(i / 3) * 3 + (i % 3 + lr + 3) % 3);
      if (n < 0) { if (i < 3) { H.gz = 'who'; return sfx('menu'); } return HQD.gear.pick(H, i - 3); }
      if (n > 0) { if (i > 5) { H.gz = 'bar'; H.bi = 0; return sfx('menu'); } return HQD.gear.pick(H, i + 3); }
      if (A) { H.gz = 'list'; H.gat = 0; sfx('ok'); } return;
    }
    if (z === 'bar') { if (lr) { H.bi = ((H.bi || 0) + lr + 4) % 4; H.sure = null; sfx('menu'); } else if (n < 0) { H.gz = 'slots'; sfx('menu'); } else if (A) HQD.gear.bar(H, p, GEARBAR[H.bi || 0][0]); return; }
    if (lr) { H.gz = 'slots'; H.best = null; H.sure = null; return sfx('menu'); }
    if (n) { if (n > 0 && at >= L.length - 1) { H.gz = 'bar'; H.bi = 0; } else H.gat = Math.max(0, at + n); H.sure = null; return sfx('menu'); }
    if (A) HQD.gear.act(H, p, c, L[at]); else if (Input.pressed('interact')) HQD.gear.second(H, p, c, L[at]);
  },

  draw(s, p, F, H) {
    const G_ = HQD.gear, party = partyOf(p), c = party[H.who], z = H.gz || 'slots', m = Fellow.entry(p, c), place = G_.place(H);
    const L = G_.entries(H, p, c), cur = G_.cur(H, L), e = H.ask ? H.ask.e : L[cur], lit = (x, y, w, h) => { plate(x - 2, y - 2, w + 4, h + 4, s.gold); };
    // ---- who, and where on them ----
    party.forEach((q, i) => { const x = 8 + i * 72, on = i === H.who; if (on && z === 'who') lit(x, 44, 68, 52); plate(x, 44, 68, 52, on ? s.l : s.stone, on ? s.red : s.lo); warrior(KEEPPAL, q, i ? 0 : p.cos, x + 34, 47, 34, PCOL[0]); T2(cname(q), x + 34, 84, on ? s.l : s.dim, 1, s.pal, 'c'); hit(x, 44, 68, 52, () => { if (!H.ask) G_.turn(H, i); }); });
    PLACES.forEach((slot, i) => {
      const x = 8 + (i % 3) * 72, y = 102 + Math.floor(i / 3) * 66, on = i === (H.place || 0) && !H.best, g = slot === 'flask' ? null : gearById(m.gear[slot]), flask = slot === 'flask' && Apothecary.carried(F, c), col = g ? Equip.rarity(g).c : flask ? s.gold : s.stone;
      if (on && z === 'slots') lit(x, y, 68, 62);
      plate(x, y, 68, 62, on ? s.l : col, on ? s.red : s.lo); if (slot === 'flask') flaskIcon(s, x + 34, y + 24, col); else gearIcon(s, slot, x + 34, y + 24, col, .8);
      T2(slot.toUpperCase(), x + 34, y + 47, g || flask || on ? s.l : s.dim, 1, s.pal, 'c');
      if (slot !== 'flask' && Gear.better(p, c, slot)) { rectF('#63c96a', x + 56, y + 5, 3, 11); rectF('#63c96a', x + 53, y + 8, 9, 2); rectF('#63c96a', x + 55, y + 6, 5, 2); }   // an arrow up
      hit(x, y, 68, 62, () => { if (H.ask) return; G_.pick(H, i); H.gz = 'list'; });
    });
    panel(8, 302, 212, 168, s); glow(114, 374, 60, s.m, .35); rectF(s.stone, 70, 412, 88, 6); warrior(KEEPPAL, c, c === p.cls ? p.cos : 0, 114, 332, 80, PCOL[0]);
    T2(cname(c), 114, 312, s.l, fitK(cname(c), 190, 2), s.pal, 'c'); T2('LEVEL ' + m.level, 114, 426, s.gold, 2, s.pal, 'c'); T2('HEALTH ' + Fellow.maxhp(p, c), 114, 448, s.l, 1, s.pal, 'c');
    // ---- everything that could go there ----
    panel(228, 44, 296, 426, s);
    T2(H.best ? (H.best === 'all' ? 'BEST FOR ALL THREE' : 'BEST FOR THE ' + cname(c)) : place === 'flask' ? 'POTIONS' : place.toUpperCase(), 376, 53, s.gold, 1, s.pal, 'c');
    const vis = 9, from = win(L.length, cur, vis);
    if (!L.length) wrap('NOTHING TO OWN OR BUY HERE YET. IT IS FOUND IN THE MAZE, AND THE SHOP CHANGES AFTER EVERY EXPEDITION.', 250).forEach((l, i) => T2(l, 376, 220 + i * 16, s.dim, 1, s.pal, 'c'));
    L.slice(from, from + vis).forEach((q, j) => {
      const i = from + j, y = 66 + j * 44, sel = i === cur && !H.ask, x = 236, w = 280;
      if (sel && z === 'list') lit(x, y, w, 41);
      plate(x, y, w, 41, sel ? s.l : s.stone, sel ? s.red : s.lo);
      let name, note, tag, tc = s.gold, nc = s.l;
      if (q.k === 'outfit') { name = q.name; note = q.say; tag = ''; }
      else if (q.k === 'flask') { const have = Apothecary.have(F, q.q.id); name = q.q.n; note = 'OWN ' + have + ' OF ' + POTION.max; if (Apothecary.carried(F, c) === q.q.id) tag = 'CARRIED'; else if (have) tag = 'OWNED'; else { tag = String(q.q.price); tc = F.bank >= q.q.price ? s.gold : s.red; } }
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
    } else if (e && e.k === 'flask') {
      head(e.q.n, s.gold); y += 6; lines(e.q.say, s.l, 6); y += 10;
      lines('ONE DRINK EACH TRIAL: IN A TRIAL, HOLD USE.', s.dim); y += 14;
      party.forEach(q => { const id = Apothecary.carried(F, q); T2(cname(q), X, y, s.dim, 1, s.pal); T2(!id ? 'NOTHING' : potionById(id).short + (Apothecary.have(F, id) ? '' : ' (OUT)'), X + W, y, id ? s.gold : s.dim, 1, s.pal, 'r'); y += 14; });
    } else {
      const g = e && e.g; slot = g ? g.slot : place === 'flask' ? 'weapon' : place; item = g ? (e.k === 'worn' ? null : g) : undefined; table = true;
      if (g) {
        const R = Equip.rarity(g); head(g.name, R.c); T2(R.n + ' ' + g.slot.toUpperCase() + (g.lv ? '  LEVEL ' + g.lv : ''), MID, y, R.c, 1, s.pal, 'c'); y += 14;
        for (const t of Equip.lines(g)) lines(t, s.gold, 2);
        if (g.set) { const S = setById(g.set), k = Equip.worn(m, g.slot, g).filter(o => o.set === g.set).length; lines('SET ' + k + ' OF 4. TWO: ' + S.two[2], k >= 2 ? s.gold : s.dim, 2); }
      } else { head(H.best ? '' : place === 'flask' ? 'POTIONS' : place.toUpperCase(), s.dim); lines('NOTHING TO SHOW', s.dim); }
      const now = Gear.stats(p, c), then = g ? Gear.stats(p, c, slot, item) : null;
      G_.table(s, now, then, 222, e && e.k === 'worn' ? 'IF TAKEN OFF' : g ? 'WITH THIS' : null);
    }
    // ---- the buttons for this line ----
    if (H.ask) {
      plate(532, 388, 224, 78, s.gold, s.d); T2(e.k === 'flask' ? 'BOUGHT! CARRY IT NOW?' : 'BOUGHT! EQUIP IT NOW?', MID, 396, s.gold, 1, s.pal, 'c');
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
