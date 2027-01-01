'use strict';
// ===== EQUIPMENT: the armory, the merchant and the black market on one screen (docs/EQUIPMENT.md) =====
// One fitting room: the warrior on the left, everything owned or for sale in the middle, the chosen piece on the right.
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
  // a locked piece is never sold or broken down
  locked: (F, id) => (F.locks || []).includes(id),
  lock(F, id) { F.locks = Gear.locked(F, id) ? F.locks.filter(q => q !== id) : (F.locks || []).concat(id); SaveManager.save(); },
  sell(p, e) { if (e.k !== 'own' || p.fw.inv[e.i] !== e.g.id || Gear.locked(p.fw, e.g.id)) return false; if (typeof Records !== 'undefined') Records.arms(p.fw); Fellow.sell(p, e.i); p.gold = p.fw.bank; return true; },
  // stored common and uncommon gear that no quick equip would put on anyone in the party
  spares(p) {
    const keep = new Set(); for (const [style] of OUTFITS) for (const g of Gear.planAll(p, style).flat()) keep.add(g.id);
    return p.fw.inv.map((id, i) => ({ i, g: gearById(id) })).filter(o => o.g && o.g.id.startsWith('r.') && o.g.rar <= 1 && !keep.has(o.g.id) && !Gear.locked(p.fw, o.g.id));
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

// ---------- the screen: one fitting room for the whole Fellowship ----------
// Left, how it changes the warrior. Middle, what there is: owned, at the merchant, at the black market. Right, what the piece is.
// Looking changes nothing: a highlighted piece is tried on in the numbers only, and gold moves on a second press.
const openGear = place => { openHQ('gear'); const H = hqs(), E = HQD.gear.state(H); if (place) HQD.gear.pickSlot(H, place); return E; };
const GEARCATS = [['all', 'ALL', SLOTS], ['weapon', 'WEAPON', ['weapon']], ['armor', 'ARMOR', ['helmet', 'armor', 'gloves', 'boots']], ['trinket', 'TRINKET', ['ring', 'amulet']], ['relic', 'RELIC', ['relic']]];
const GEARSORT = ['RARITY', 'LEVEL', 'VALUE', 'NEWEST'], GEARSHOW = ['ALL', 'CAN WEAR', 'UPGRADES'], GEARSRC = [['own', 'OWNED'], ['buy', 'MERCHANT'], ['market', 'BLACK MARKET']];
const STATSHORT = { 'MAX HEALTH': 'HEALTH', 'MANA REGEN': 'MANA', 'LESS HARM': 'ARMOR', 'AWAKENING': 'AWAKEN', 'HEAL ON KILL': 'LEECH', 'CHEST SPEED': 'CHESTS', 'PICKUP USES': 'USES', 'TRAPS AND FIRE': 'TRAPS', 'ICE AND POISON': 'ICE' };
const gearKey = e => e ? e.k + ':' + (e.k === 'own' ? e.i : e.k === 'other' ? e.from : e.k === 'market' ? e.id : '') + ':' + e.g.id : '';

HQD.gear = {
  scene: 'armory', title: 'EQUIPMENT', bare: () => true, cols: 4, rows: 4,
  state(H) { return H.eq || (H.eq = { src: 'own', cat: 'all', slot: null, sort: 0, show: 0, sel: '', focus: 'i:0', top: 0, pop: null, sure: null, W: [] }); },
  say(H, t) { H.note = { t, at: performance.now() }; },
  who: (H, p) => partyOf(p)[H.who || 0],
  worn(p, c, slot) { const g = gearById(Fellow.entry(p, c).gear[slot]); return g ? { k: 'worn', g } : null; },
  // what the middle panel holds, filtered and sorted
  entries(H, p, c) {
    const E = this.state(H), slots = E.slot ? [E.slot] : GEARCATS.find(q => q[0] === E.cat)[2], F = p.fw; let L = [];
    if (E.src === 'own') {
      F.inv.forEach((id, i) => { const g = gearById(id); if (g) L.push({ k: 'own', i, g, age: i }); });
      for (const q of partyOf(p)) for (const s of SLOTS) { const g = gearById(Fellow.entry(p, q).gear[s]); if (g && (q !== c || E.slot)) L.push(q === c ? { k: 'worn', g, age: -1 } : { k: 'other', g, from: q, age: -2 }); }
    } else if (E.src === 'buy') L = Fellow.stock(p).map((g, i) => ({ k: 'buy', g, price: g.price, age: -i }));
    else L = BlackMarket.stock(p).filter(r => !r.sold).map((r, i) => ({ k: 'market', g: r.g, id: r.id, price: r.g.price, age: -i }));
    L = L.filter(e => slots.includes(e.g.slot));
    if (E.show) L = L.filter(e => Fellow.fits(e.g, c) && (E.show === 1 || e.k !== 'worn' && this.upgrade(p, c, e.g)));
    const by = [e => e.g.tier * 1e6 + Gear.rank(e.g), e => (e.g.lv || 0) * 1e3 + e.g.tier, e => Fellow.value(e.g), e => e.age][E.sort];
    return L.sort((a, b) => (b.k === 'worn') - (a.k === 'worn') || by(b) - by(a));
  },
  upgrade(p, c, g) { const w = gearById(Fellow.entry(p, c).gear[g.slot]); return !w || Gear.rank(g) > Gear.rank(w) + 1e-9; },
  // the piece on the right: the one highlighted, else what is worn in the chosen place, else the first in the list
  current(H, p, c, L) {
    const E = this.state(H); let e = L.find(q => gearKey(q) === E.sel);
    if (!e && E.sel.startsWith('worn:')) e = SLOTS.map(s => this.worn(p, c, s)).find(q => gearKey(q) === E.sel);
    // in store the chosen place shows what is worn there; in a shop, the first thing on the shelf
    const w = E.slot && this.worn(p, c, E.slot); return e || (E.src === 'own' ? w || L[0] : L[0] || w) || null;
  },
  // what can be done with it. The first is the big button
  actions(H, p, c, e) {
    if (!e) return [];
    const E = this.state(H), F = p.fw, g = e.g, fits = Fellow.fits(g, c), held = Gear.locked(F, g.id), lock = { id: 'lock', t: held ? 'UNLOCK' : 'LOCK', on: true, fn: () => { Gear.lock(F, g.id); sfx('menu'); } };
    const done = (ok, sound) => { E.sure = null; if (!ok) return sfx('denied'); sfx(sound); };
    const wear = { id: 'equip', t: !fits ? 'CANNOT WEAR' : e.k === 'other' ? 'TRANSFER' : 'EQUIP', on: fits, fn: () => { const ok = Gear.equip(p, c, e); if (ok) { E.sel = 'worn::' + g.id; this.say(H, g.name + ' PUT ON'); } done(ok, 'equip'); } };
    if (e.k === 'worn') return [{ id: 'off', t: 'UNEQUIP', on: true, fn: () => { Fellow.unequip(p, c, g.slot); E.sel = ''; done(true, 'menu'); } }, lock];
    if (e.k === 'other') return [wear, lock];
    if (e.k === 'own') {
      const worth = Fellow.value(g), sure = E.sure === 'sell:' + gearKey(e);
      if (held) return [wear, lock];
      return [wear, { id: 'sell', t: sure ? 'SURE? +' + worth : 'SELL ' + worth, on: true, fn: () => { if (E.sure !== 'sell:' + gearKey(e)) { E.sure = 'sell:' + gearKey(e); return sfx('menu'); } const ok = Gear.sell(p, e); if (ok) { E.sel = ''; this.say(H, 'SOLD FOR ' + worth); } done(ok, 'buy'); } }, lock];
    }
    const shut = Gear.shut(p, e), short = F.bank < e.price;
    const buy = (id, label, then) => ({ id, t: shut ? 'SHOP SHUT' : short ? 'NEED ' + (e.price - F.bank) : E.sure === id + ':' + gearKey(e) ? 'SURE? -' + e.price : label, on: !shut && !short, fn: () => {
      if (E.sure !== id + ':' + gearKey(e)) { E.sure = id + ':' + gearKey(e); return sfx('menu'); }
      if (!Gear.buy(p, e)) return done(false);
      if (then) Gear.equip(p, c, { k: 'own', g }); E.sel = then ? 'worn::' + g.id : ''; this.say(H, then ? 'BOUGHT AND PUT ON' : 'BOUGHT. IT IS IN STORE'); done(true, 'buy');
    } });
    return shut || short || !fits ? [buy('store', fits ? 'BUY' : 'BUY AND STORE', false)] : [buy('wear', 'BUY AND EQUIP', true), buy('store', 'BUY AND STORE', false)];
  },
  pickSlot(H, slot) { const E = this.state(H), p = hero(), c = this.who(H, p); E.slot = slot; E.cat = (GEARCATS.slice(1).find(q => q[2].includes(slot)) || GEARCATS[0])[0]; E.top = 0; E.sure = null; E.pop = null; E.sel = gearKey(this.worn(p, c, slot)); },
  turn(H, i) { const E = this.state(H); H.who = (i + 3) % 3; E.sel = ''; E.sure = null; E.top = 0; sfx('menu'); },
  outfits(H, who) { const E = this.state(H); H.note = null; E.pop = who; E.focus = 'o:0'; sfx('menu'); },
  dress(H, p, c, id) {
    const E = this.state(H), n = E.pop === 'all' ? Gear.bestAll(p, id) : Outfit.apply(p, c, id);
    E.pop = null; E.focus = 'best'; E.sel = ''; this.say(H, n ? n + (n === 1 ? ' PIECE' : ' PIECES') + ' PUT ON' : 'ALREADY THE BEST YOU HAVE'); sfx(n ? 'equip' : 'menu');
  },
  spares(H, p) {
    const E = this.state(H), L = Gear.spares(p); if (!L.length) return sfx('denied');
    if (E.sure !== 'spares') { E.sure = 'spares'; return sfx('menu'); }
    E.sure = null; E.sel = ''; const n = Gear.sellSpares(p); this.say(H, n + (n === 1 ? ' SPARE SOLD' : ' SPARES SOLD')); sfx('buy');
  },
  back(H) {
    const E = this.state(H);
    if (E.pop) { E.pop = null; E.focus = 'best'; } else if (E.sure) E.sure = null; else if (E.slot || E.cat !== 'all') { E.slot = null; E.cat = 'all'; E.top = 0; } else return false;
    sfx('menu'); return true;
  },
  swipe(H, way) { const E = this.state(H); if (way === 'up' || way === 'down') E.top = Math.max(0, E.top + (way === 'down' ? 1 : -1)); },

  // ---------- the pad: the highlight goes to whatever lies that way ----------
  move(H, dx, dy) {
    const E = this.state(H), at = E.W.find(w => w.id === E.focus) || E.W[0]; if (!at) return;
    if (dy && /^i:/.test(at.id)) { const i = +at.id.slice(2) + dy * this.cols; if (i >= 0 && i < E.count) return this.look(H, i); }   // down the list, further than the screen
    const cx = at.x + at.w / 2, cy = at.y + at.h / 2; let best = null, score = 1e9;
    for (const w of E.W) {
      const ox = w.x + w.w / 2 - cx, oy = w.y + w.h / 2 - cy, along = dx ? ox * dx : oy * dy, across = Math.abs(dx ? oy : ox);
      if (w !== at && along > 4 && along + across * 2.5 < score) { best = w; score = along + across * 2.5; }
    }
    if (!best) return; E.focus = best.id; if (best.look) best.look(); sfx('menu');
  },
  look(H, i) { const E = this.state(H), row = Math.floor(i / this.cols); E.focus = 'i:' + i; E.sel = E.keys[i] || ''; E.sure = null; E.top = Math.max(row - this.rows + 1, Math.min(E.top, row)); sfx('menu'); },
  up(H, p, F, n, lr, A) {
    const E = this.state(H), c = this.who(H, p), turn = (Input.pressed('nextw') ? 1 : 0) - (Input.pressed('prevw') ? 1 : 0);
    if (turn && !E.pop) return this.turn(H, (H.who || 0) + turn);
    if (Input.pressed('swap') && !E.pop) return this.outfits(H, 'one');
    const acts = this.actions(H, p, c, this.current(H, p, c, this.entries(H, p, c)));
    if (Input.pressed('interact')) { const a = acts[1]; if (a && a.on) a.fn(); else sfx('denied'); return; }
    if (n) return this.move(H, 0, n);
    if (lr) return this.move(H, lr, 0);
    if (!A) return;
    if (/^i:/.test(E.focus)) { const a = acts[0]; if (a && a.on) a.fn(); else sfx('denied'); return; }
    const w = E.W.find(q => q.id === E.focus); if (w) w.run(true);
  },

  draw(s, p, F, H) {
    const G_ = this, E = G_.state(H), party = partyOf(p), c = G_.who(H, p), m = Fellow.entry(p, c), L = G_.entries(H, p, c), e = G_.current(H, p, c, L), acts = G_.actions(H, p, c, e);
    E.W = []; E.keys = L.map(gearKey); E.count = L.length; E.top = Math.max(0, Math.min(E.top, Math.ceil(L.length / G_.cols) - G_.rows));
    if (/^i:/.test(E.focus) && +E.focus.slice(2) >= L.length) E.focus = L.length ? 'i:' + (L.length - 1) : 'src:' + E.src;
    const lit = id => E.focus === id;
    // a thing that can be tapped, and reached with the stick. run(byButton)
    const widget = (id, x, y, w, h, run, look, popup) => {
      if (!!E.pop !== !!popup) return;
      E.W.push({ id, x, y, w, h, run, look }); if (lit(id)) plate(x - 2, y - 2, w + 4, h + 4, s.l);
      hit(x, y, w, h, () => { E.focus = id; run(false); });
    };
    const key = (id, x, y, w, h, label, on, fn, popup, k) => { widget(id, x, y, w, h, () => fn(), null, popup); plate(x, y, w, h, on ? s.l : s.stone, on ? s.red : s.lo); const t = fitK(label, w - 10, k || 2); T2(label, x + w / 2, y + Math.round((h - 7 * t) / 2), on || lit(id) ? s.l : s.dim, t, s.pal, 'c'); };
    const shown = e && e.k !== 'worn' && Fellow.fits(e.g, c) ? e.g : null;   // the piece being tried on

    // ---------- left: the warrior ----------
    panel(8, 44, 252, 468, s);
    party.forEach((q, i) => {
      const x = 14 + i * 81, id = 'who:' + i; widget(id, x, 50, 78, 46, () => G_.turn(H, i));
      plate(x, 50, 78, 46, i === (H.who || 0) ? s.l : s.stone, i === (H.who || 0) ? s.red : s.lo); warrior(KEEPPAL, q, i ? 0 : p.cos, x + 22, 52, 30, fellowCol(p.fw));
      T2('LV', x + 44, 58, s.dim, 1, s.pal); T2(String(Fellow.entry(p, q).level), x + 58, 56, s.gold, fitK(String(Fellow.entry(p, q).level), 18, 2), s.pal); T2(cname(q), x + 39, 84, s.l, 1, s.pal, 'c');
    });
    glow(134, 200, 74, shown ? Equip.rarity(shown).c : s.m, shown ? .3 : .25); rectF(s.stone, 90, 246, 88, 7); rectF(s.gold, 100, 243, 68, 3);
    warrior(KEEPPAL, c, c === p.cls ? p.cos : 0, 134, 146, 104, fellowCol(p.fw));
    T2(cname(c), 134, 108, s.l, fitK(cname(c), 132, 2), s.pal, 'c');
    if (shown) T2('TRYING ON', 134, 262, Equip.rarity(shown).c, 1, s.pal, 'c');
    ['helmet', 'armor', 'gloves', 'boots', 'weapon', 'ring', 'amulet', 'relic'].forEach((slot, i) => {
      const x = i < 4 ? 14 : 208, y = 102 + (i % 4) * 48, trying = shown && shown.slot === slot, g = trying ? shown : gearById(m.gear[slot]), col = g ? Equip.rarity(g).c : s.stone;
      widget('slot:' + slot, x, y, 46, 44, byButton => { G_.pickSlot(H, slot); sfx('menu'); if (byButton && G_.entries(H, p, c).length) E.focus = 'i:0'; });
      plate(x, y, 46, 44, E.slot === slot ? s.l : col, E.slot === slot ? s.red : s.lo);
      gearIcon(s, slot, x + 23, y + 20, trying && Math.floor(U.menuT * 3) % 2 ? s.l : col, .72);
      T2(slot.toUpperCase(), x + 23, y + 35, g ? s.l : s.dim, 1, s.pal, 'c');
      if (!trying && Gear.better(p, c, slot)) { rectF('#63c96a', x + 38, y + 4, 3, 9); rectF('#63c96a', x + 35, y + 7, 9, 2); }   // something better is in store
    });
    // the numbers, now and with the piece tried on
    const now = Gear.stats(p, c), then = shown ? Gear.stats(p, c, shown.slot, shown) : null;
    const rows = now.map(([n, v, f], i) => ({ n: STATSHORT[n] || n, v, f, to: then ? then[i][1] : v, i })).filter(r => r.i < 2 || Math.abs(r.v) > 1e-9 || Math.abs(r.to - r.v) > 1e-9 || /^(DAMAGE|ARMOR|SPEED)$/.test(r.n))
      .sort((a, b) => (Math.abs(b.to - b.v) > 1e-9) - (Math.abs(a.to - a.v) > 1e-9) || a.i - b.i).slice(0, 7);
    rectF(s.stone, 14, 292, 240, 2);
    rows.forEach((r, i) => {
      const y = 299 + i * 18, d = r.to - r.v, col = Math.abs(d) < 1e-9 ? null : d > 0 ? '#63c96a' : '#ff5a5a', a = r.f(r.v), b = r.f(r.to);
      if (col) rectF(col, 12, y - 1, 3, 15);
      T2(r.n, 18, y, col ? s.l : s.dim, fitK(r.n, col ? 88 : 150, 2), s.pal);
      if (col) { T2(a, 172, y, s.dim, fitK(a, 62, 2), s.pal, 'r'); T2('>', 184, y, col, 2, s.pal, 'c'); T2(b, 252, y, col, fitK(b, 66, 2), s.pal, 'r'); } else T2(a, 252, y, s.l, 2, s.pal, 'r');
    });
    // sets worn, counting the piece tried on
    let sy = 430; const sets = Equip.setsOf(Equip.worn(m, shown ? shown.slot : undefined, shown || undefined));
    rectF(s.stone, 14, sy - 4, 240, 2);
    if (!sets.length) T2('NO SET BONUS YET', 134, sy + 6, s.dim, 1, s.pal, 'c');
    for (const { s: S, n } of sets.slice(0, 3)) {
      T2(S.n + '  ' + n + ' OF 4', 18, sy + 2, n >= 2 ? '#63c96a' : s.gold, 1, s.pal); sy += 12;
      for (const line of wrap1(n >= 2 ? S.two[2] : 'TWO PIECES: ' + S.two[2], 226).slice(0, 2)) { if (sy > 500) break; T2(line, 26, sy + 1, n >= 2 ? s.l : s.dim, 1, s.pal); sy += 11; }
    }

    // ---------- middle: what there is ----------
    panel(264, 44, 300, 468, s);
    GEARSRC.forEach(([id, n], i) => key('src:' + id, [270, 360, 460][i], 50, [87, 97, 98][i], 30, n, E.src === id, () => { E.src = id; E.top = 0; E.sel = ''; E.sure = null; sfx('menu'); }));
    GEARCATS.forEach(([id, n, slots], i) => {
      const x = 270 + i * 58, on = E.cat === id, cid = 'cat:' + id;
      widget(cid, x, 86, 56, 28, () => { E.cat = id; E.slot = null; E.top = 0; E.sel = ''; E.sure = null; sfx('menu'); });
      plate(x, 86, 56, 28, on ? s.l : s.stone, on ? s.red : s.lo);
      if (id === 'all') T2('ALL', x + 28, 93, on ? s.l : s.dim, 2, s.pal, 'c'); else gearIcon(s, slots[0], x + 28, 100, on ? s.l : s.dim, .52);
    });
    const vis = G_.cols * G_.rows, from = E.top * G_.cols;
    L.slice(from, from + vis).forEach((q, j) => {
      const i = from + j, x = 270 + (j % 4) * 72, y = 120 + Math.floor(j / 4) * 72, R = Equip.rarity(q.g), sel = gearKey(q) === gearKey(e), fits = Fellow.fits(q.g, c);
      widget('i:' + i, x, y, 69, 69, () => { E.focus = 'i:' + i; E.sel = gearKey(q); E.sure = null; sfx('menu'); }, () => { E.sel = gearKey(q); E.sure = null; });
      plate(x, y, 69, 69, R.c, sel ? s.red : s.d); if (sel) { ctx.globalAlpha = .25; rectF(R.c, x + 6, y + 6, 57, 57); ctx.globalAlpha = 1; }
      gearIcon(s, q.g.slot, x + 34, y + 31, fits ? R.c : s.stone, 1.05);
      if (q.price !== undefined) { rectF(s.d, x + 5, y + 55, 59, 11); T2(String(q.price), x + 34, y + 57, F.bank >= q.price ? s.gold : '#ff5a5a', 1, s.pal, 'c'); }
      else if (q.k === 'worn' || q.k === 'other') { const who = q.k === 'worn' ? c : q.from; rectF(s.d, x + 5, y + 52, 59, 14); T2(cname(who).slice(0, 9), x + 34, y + 56, s.gold, 1, s.pal, 'c'); }
      if (Gear.locked(F, q.g.id)) { rectF(s.gold, x + 52, y + 12, 11, 9); rectF(s.gold, x + 54, y + 6, 2, 6); rectF(s.gold, x + 59, y + 6, 2, 6); rectF(s.gold, x + 54, y + 5, 7, 2); }
      if (fits && q.k !== 'worn' && G_.upgrade(p, c, q.g)) { rectF('#63c96a', x + 9, y + 7, 3, 9); rectF('#63c96a', x + 6, y + 10, 9, 2); }
    });
    if (!L.length) {
      const why = E.src === 'market' && p.fw.run ? 'THE BLACK MARKET IS SHUT DURING AN EXPEDITION' : E.src === 'market' && p.fw.exp < 2 ? 'THE BLACK MARKET OPENS AFTER YOUR FIRST EXPEDITION' : E.slot || E.cat !== 'all' || E.show ? 'NOTHING HERE FITS THIS FILTER' : 'NOTHING IN STORE. IT IS FOUND IN THE MAZE AND SOLD BY THE MERCHANT';
      wrap(why, 260).forEach((l, i) => T2(l, 414, 220 + i * 20, s.dim, 2, s.pal, 'c'));
    }
    const total = Math.ceil(L.length / 4);
    if (E.top > 0) T2('^', 556, 122, s.l, 2, s.pal, 'c');
    if (E.top + G_.rows < total) T2('v', 556, 392, s.l, 2, s.pal, 'c');
    if (p.fw.run && E.src !== 'own') T2('SHOPS OPEN AFTER THE EXPEDITION', 414, 411, '#ff5a5a', 1, s.pal, 'c');
    else T2((E.slot ? E.slot.toUpperCase() + ': ' : '') + L.length + (L.length === 1 ? ' PIECE' : ' PIECES'), 414, 411, s.dim, 1, s.pal, 'c');
    key('sort', 270, 422, 143, 26, 'BY ' + GEARSORT[E.sort], false, () => { E.sort = (E.sort + 1) % GEARSORT.length; E.top = 0; sfx('menu'); });
    key('show', 415, 422, 143, 26, 'SHOW ' + GEARSHOW[E.show], E.show > 0, () => { E.show = (E.show + 1) % GEARSHOW.length; E.top = 0; E.sel = ''; sfx('menu'); }, false, 1);
    key('best', 270, 452, 143, 26, 'BEST GEAR', false, () => G_.outfits(H, 'one'));
    key('bestall', 415, 452, 143, 26, 'BEST FOR ALL', false, () => G_.outfits(H, 'all'), false, 1);
    const spare = Gear.spares(p), gain = spare.reduce((a, o) => a + Fellow.value(o.g), 0);
    key('spares', 270, 482, 288, 24, E.sure === 'spares' ? 'SURE? SELL ' + spare.length + ' FOR ' + gain : 'SELL ' + spare.length + (spare.length === 1 ? ' SPARE' : ' SPARES'), E.sure === 'spares', () => G_.spares(H, p), false, 1);

    // ---------- right: what it is ----------
    panel(568, 44, 192, 468, s);
    const MID = 664;
    if (!e) { wrap('PICK A PIECE OR A PLACE ON YOUR WARRIOR', 160).forEach((l, i) => T2(l, MID, 200 + i * 20, s.dim, 2, s.pal, 'c')); }
    else {
      const g = e.g, R = Equip.rarity(g);
      glow(MID, 98, 66, R.c, .3); plate(MID - 56, 52, 112, 92, R.c, s.d); gearIcon(s, g.slot, MID, 98, R.c, 2);
      let y = 152;
      for (const l of wrap(g.name, 174).slice(0, 3)) { T2(l, MID, y, R.c, fitK(l, 178, 2), s.pal, 'c'); y += 18; }
      T2(R.n + ' ' + g.slot.toUpperCase() + (g.lv ? '  LV ' + g.lv : ''), MID, y + 1, s.l, 1, s.pal, 'c'); y += 12;
      T2(g.only === undefined ? 'ANY WARRIOR CAN WEAR IT' : 'ONLY FOR THE ' + cname(g.only), MID, y + 1, Fellow.fits(g, c) ? s.dim : '#ff5a5a', 1, s.pal, 'c'); y += 16;
      // everything it does, in the larger letters when there is room
      const text = Equip.lines(g).slice(); if (g.set) { const S = setById(g.set); text.push(S.n + ' SET', 'TWO PIECES: ' + S.two[2]); }
      const room = 362 - y, big = text.flatMap(t => wrap(t, 176)), k = big.length * 17 <= room ? 2 : 1;
      for (const t of text) { for (const l of (k === 2 ? wrap(t, 176) : wrap1(t, 172))) { if (y > 362) break; T2(l, MID, y, s.gold, fitK(l, 178, k), s.pal, 'c'); y += k === 2 ? 17 : 11; } y += 3; }
      const old = gearById(m.gear[g.slot]);
      if (e.k !== 'worn' && old && old.id !== g.id) { T2('REPLACES', MID, 368, s.dim, 1, s.pal, 'c'); T2(old.name, MID, 379, Equip.rarity(old).c, fitK(old.name, 176, 1), s.pal, 'c'); }
      else T2(e.k === 'worn' ? 'WORN BY THE ' + cname(c) : e.k === 'other' ? 'WORN BY THE ' + cname(e.from) : 'FILLS AN EMPTY PLACE', MID, 374, s.dim, 1, s.pal, 'c');
      if (e.price !== undefined) T2(e.price + ' GOLD', MID, 392, F.bank >= e.price ? s.gold : '#ff5a5a', 2, s.pal, 'c'); else T2('WORTH ' + Fellow.value(g) + ' GOLD', MID, 395, s.dim, 1, s.pal, 'c');
      acts.forEach((a, i) => { const y_ = [410, 450, 482][i], h = [36, 28, 24][i]; key('act:' + a.id, 576, y_, 176, h, a.t, i === 0 && a.on, () => { if (a.on) a.fn(); else sfx('denied'); }, false, i === 0 ? 2 : fitK(a.t, 166, 2)); });
    }

    // ---------- which kind of best ----------
    if (E.pop) {
      ctx.globalAlpha = .7; rectF(s.d, 8, 44, 752, 468); ctx.globalAlpha = 1; panel(214, 96, 340, 70 + OUTFITS.length * 50, s);
      T2(E.pop === 'all' ? 'BEST FOR ALL THREE' : 'BEST FOR THE ' + cname(c), VW / 2, 112, s.gold, 2, s.pal, 'c');
      OUTFITS.forEach(([id, name, say], i) => {
        const y = 136 + i * 50; widget('o:' + i, 228, y, 312, 44, () => G_.dress(H, p, c, id), null, true);
        plate(228, y, 312, 44, lit('o:' + i) ? s.l : s.stone, lit('o:' + i) ? s.red : s.lo); T2(name, VW / 2, y + 8, s.l, fitK(name, 296, 2), s.pal, 'c'); T2(say, VW / 2, y + 30, s.dim, 1, s.pal, 'c');
      });
    }
    if (H.note && performance.now() - H.note.at < 1800) { plate(188, 362, 392, 30, s.gold, s.d); T2(H.note.t, VW / 2, 370, s.gold, fitK(H.note.t, 376, 2), s.pal, 'c'); }
    if (E.pop) return 'A: SELECT   B: BACK';
    const onItem = /^i:/.test(E.focus), one = onItem && acts[0], two = acts[1];
    return 'A: ' + (one ? one.t : 'SELECT') + (two ? '   Y: ' + two.t : '') + '   X: BEST GEAR   L1/R1: WARRIOR   B: BACK';
  }
};
