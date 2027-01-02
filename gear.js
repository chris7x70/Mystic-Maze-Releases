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
  // what a way of dressing would do to each of these, with the numbers before and after. Nothing is touched
  propose(p, list, style) {
    const F = p.fw, inv = F.inv, kept = list.map(c => Fellow.entry(p, c).gear); F.inv = inv.slice();
    const out = list.map(c => {
      const m = Fellow.entry(p, c), before = Rating.warrior(p, c), L = Outfit.changes(p, c, style), old = {}; m.gear = Object.assign({}, m.gear);
      for (const g of L) { old[g.slot] = m.gear[g.slot]; F.inv.splice(F.inv.indexOf(g.id), 1); if (m.gear[g.slot]) F.inv.push(m.gear[g.slot]); m.gear[g.slot] = g.id; }
      return { c, L, old, before, after: Rating.warrior(p, c) };
    });
    F.inv = inv; list.forEach((c, i) => { Fellow.entry(p, c).gear = kept[i]; });
    return out;
  },
  // is something better than what is worn waiting in store
  better(p, cls, slot) { const w = gearById(Fellow.entry(p, cls).gear[slot]), top = w ? Gear.rank(w) : 0; return p.fw.inv.some(id => { const g = gearById(id); return g && g.slot === slot && Fellow.fits(g, cls) && Gear.rank(g) > top + 1e-9; }); }
};

// ---------- the screen: one fitting room for the whole Fellowship ----------
// Left, the warrior as built. Middle, a list of names to sort and filter. Right, the chosen piece against what is worn.
// Highlighting is comparing: nothing changes, and no gold moves, until a button is pressed.
const openGear = place => { openHQ('gear'); const H = hqs(), E = HQD.gear.state(H); if (place) HQD.gear.pickSlot(H, place); return E; };
const GEARSORT = [['ovr', 'OVERALL'], ['atk', 'ATTACK'], ['def', 'DEFENSE'], ['rarity', 'RARITY'], ['level', 'LEVEL'], ['new', 'NEWEST'], ['name', 'NAME'], ['price', 'PRICE'], ['value', 'SELL VALUE']];
const GEARSHOW = [['fits', 'CAN WEAR'], ['up', 'UPGRADES'], ['free', 'NOT ON OTHERS'], ['all', 'ALL GEAR'], ['new', 'NEW FINDS'], ['sets', 'SET PIECES']];
const GEARSRC = [['all', 'ALL', 58], ['own', 'OWNED', 66], ['buy', 'MERCHANT', 80], ['market', 'MARKET', 88]];
const GEARPLAN = [['balanced', 'BALANCE', 'ATK AND DEF TOGETHER'], ['attack', 'MAX ATK', 'AN OFFENSIVE WARRIOR'], ['defense', 'MAX DEF', 'A DEFENSIVE WARRIOR'], ['all', 'OPTIMIZE FELLOWSHIP', 'SHARE THE GEAR AMONG ALL THREE']];
const GEARSHORT = { dmg: 'DAMAGE', dr: 'ARMOR', hp: 'HEALTH', regen: 'MANA', speed: 'SPEED', guard: 'GUARD', aw: 'AWAKEN', life: 'LEECH', chest: 'CHESTS', uses: 'USES', env: 'TRAPS', res: 'ICE/POISON' };
const gearKey = e => e ? e.k + ':' + (e.k === 'own' ? e.i : e.k === 'other' ? e.from : e.k === 'market' ? e.id : '') + ':' + e.g.id : '';
const gearSize = (t, w, k) => Math.max(1, Math.min(k, w / textW(t, 1)));
// a name that will not fit even in the smallest letters is cut short
const gearCut = (t, w, k) => { k = k || 1; if (textW(t, k) <= w) return t; while (t.length > 3 && textW(t + '..', k) > w) t = t.slice(0, -1); return t.trim() + '..'; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 'S');

HQD.gear = {
  scene: 'armory', title: 'EQUIPMENT', bare: () => true, rows: 7,
  state(H) { return H.eq || (H.eq = { src: 'all', slot: null, sort: 'ovr', show: 'fits', sel: '', focus: 'i:0', top: 0, pop: null, sure: null, looked: null, W: [] }); },
  say(H, t) { H.note = { t, at: performance.now() }; },
  who: (H, p) => partyOf(p)[H.who || 0],
  worn(p, c, slot) { const g = gearById(Fellow.entry(p, c).gear[slot]); return g ? { k: 'worn', g } : null; },
  // what has not been looked at yet. Whatever was there the first time the screen opens counts as seen
  seen(p) { const F = p.fw; return F.seen || (F.seen = F.inv.slice()); },
  isNew(p, e) { return e.k === 'own' && !this.seen(p).includes(e.g.id); },
  // would it make this warrior stronger than what they wear in that place
  upgrade(p, c, g) { if (!Fellow.fits(g, c)) return false; const a = Rating.warrior(p, c), b = Rating.warrior(p, c, g.slot, g); return b.atk + b.def > a.atk + a.def + 1e-9; },
  // what the middle panel holds, filtered and sorted
  entries(H, p, c) {
    const E = this.state(H), F = p.fw, src = E.src; let L = [];
    if (src === 'all' || src === 'own') {
      F.inv.forEach((id, i) => { const g = gearById(id); if (g) L.push({ k: 'own', i, g, age: i }); });
      for (const q of partyOf(p)) for (const s of SLOTS) { const g = gearById(Fellow.entry(p, q).gear[s]); if (g && (q !== c || E.slot)) L.push(q === c ? { k: 'worn', g, age: -1 } : { k: 'other', g, from: q, age: -2 }); }
    }
    if (src === 'all' || src === 'buy') L.push(...Fellow.stock(p).map((g, i) => ({ k: 'buy', g, price: g.price, age: -10 - i })));
    if (src === 'all' || src === 'market') L.push(...BlackMarket.stock(p).filter(r => !r.sold).map((r, i) => ({ k: 'market', g: r.g, id: r.id, price: r.g.price, age: -100 - i })));
    if (E.slot) L = L.filter(e => e.g.slot === E.slot);
    const keep = { fits: e => Fellow.fits(e.g, c), up: e => e.k !== 'worn' && this.upgrade(p, c, e.g), free: e => e.k !== 'other' && Fellow.fits(e.g, c), all: () => true, new: e => this.isNew(p, e), sets: e => !!e.g.set }[E.show];
    L = L.filter(e => e.k === 'worn' || keep(e));   // what is worn in the chosen place stays, to compare with
    const R = new Map(L.map(e => [e, Rating.item(e.g)]));
    const by = { ovr: e => R.get(e).ovr, atk: e => R.get(e).atk, def: e => R.get(e).def, rarity: e => e.g.tier * 1000 + R.get(e).ovr, level: e => (e.g.lv || 0) * 100 + e.g.tier, new: e => (this.isNew(p, e) ? 1e6 : 0) + e.age, price: e => e.price === undefined ? -1 : e.price, value: e => Fellow.value(e.g) }[E.sort];
    return L.sort((a, b) => (b.k === 'worn') - (a.k === 'worn') || (by ? by(b) - by(a) : 0) || a.g.name.localeCompare(b.g.name) || b.age - a.age);
  },
  // the piece on the right: the one highlighted, else the best thing to compare in the list
  current(H, p, c, L) {
    const E = this.state(H); let e = L.find(q => gearKey(q) === E.sel);
    if (!e && E.sel.startsWith('worn:')) e = SLOTS.map(s => this.worn(p, c, s)).find(q => gearKey(q) === E.sel);
    return e || L.find(q => q.k !== 'worn') || L[0] || null;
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
      if (then) Gear.equip(p, c, { k: 'own', g }); else this.seen(p).push(g.id);
      E.sel = then ? 'worn::' + g.id : ''; this.say(H, then ? 'BOUGHT AND PUT ON' : 'BOUGHT. IT IS IN STORE'); done(true, 'buy');
    } });
    return shut || short || !fits ? [buy('store', fits ? 'BUY' : 'BUY AND STORE', false)] : [buy('wear', 'BUY AND EQUIP', true), buy('store', 'BUY AND STORE', false)];
  },
  pickSlot(H, slot) { const E = this.state(H), p = hero(), c = this.who(H, p); E.slot = slot; E.top = 0; E.sure = null; E.pop = null; E.sel = ''; },
  turn(H, i) { const E = this.state(H); H.who = (i + 3) % 3; E.sel = ''; E.sure = null; E.top = 0; E.pop = null; sfx('menu'); },
  open(H, kind, focus) { const E = this.state(H); H.note = null; E.pop = { k: kind }; E.focus = focus; E.sure = null; sfx('menu'); },
  close(H) { const E = this.state(H), from = E.pop && { sort: 'sort', show: 'show', best: 'best', plan: 'best' }[E.pop.k]; E.pop = null; E.focus = from || 'i:0'; sfx('menu'); },
  // work out what a way of dressing would do, and show it before anything is touched
  propose(H, p, c, style) {
    const E = this.state(H), list = style === 'all' ? partyOf(p) : [c], how = style === 'all' ? 'balanced' : style, plan = Gear.propose(p, list, how);
    if (!plan.some(q => q.L.length)) { this.close(H); this.say(H, 'ALREADY THE BEST YOU HAVE'); return; }
    E.pop = { k: 'plan', how, list, plan }; E.focus = 'apply'; sfx('menu');
  },
  apply(H, p) {
    const E = this.state(H), P = E.pop; let n = 0; for (const c of P.list) n += Outfit.apply(p, c, P.how);
    this.close(H); E.sel = ''; this.say(H, plural(n, 'PIECE') + ' PUT ON'); sfx('equip');
  },
  spares(H, p) {
    const E = this.state(H), L = Gear.spares(p); if (!L.length) return sfx('denied');
    if (E.sure !== 'spares') { E.sure = 'spares'; return sfx('menu'); }
    E.sure = null; E.sel = ''; const n = Gear.sellSpares(p); this.say(H, plural(n, 'SPARE') + ' SOLD'); sfx('buy');
  },
  back(H) {
    const E = this.state(H);
    if (E.pop) { this.close(H); return true; }
    if (E.focus.startsWith('act:')) E.focus = E.row || 'i:0'; else if (E.sure) E.sure = null; else if (E.slot) { E.slot = null; E.top = 0; E.sel = ''; } else return false;
    sfx('menu'); return true;
  },
  swipe(H, way) { const E = this.state(H); if (!E.pop && (way === 'up' || way === 'down')) E.top = Math.max(0, E.top + (way === 'down' ? 1 : -1)); },

  // ---------- the pad and the stick: the highlight goes to whatever lies that way ----------
  move(H, dx, dy) {
    const E = this.state(H), at = E.W.find(w => w.id === E.focus) || E.W[0]; if (!at) return;
    if (dy && /^i:/.test(at.id)) { const i = +at.id.slice(2) + dy; if (i >= 0 && i < E.count) return this.look(H, i); }   // down the list, further than the screen
    const cx = at.x + at.w / 2, cy = at.y + at.h / 2; let best = null, score = 1e9;
    for (const w of E.W) {
      const ox = w.x + w.w / 2 - cx, oy = w.y + w.h / 2 - cy, along = dx ? ox * dx : oy * dy, across = Math.abs(dx ? oy : ox);
      if (w !== at && along > 4 && along + across * 2.5 < score) { best = w; score = along + across * 2.5; }
    }
    if (!best) return; E.focus = best.id; if (best.look) best.look(); sfx('menu');
  },
  look(H, i) { const E = this.state(H); E.focus = 'i:' + i; E.sel = E.keys[i] || ''; E.sure = null; E.top = Math.max(i - this.rows + 1, Math.min(E.top, i)); sfx('menu'); },
  up(H, p, F, n, lr, A) {
    const E = this.state(H), c = this.who(H, p), turn = (Input.pressed('nextw') ? 1 : 0) - (Input.pressed('prevw') ? 1 : 0);
    if (turn && !E.pop) return this.turn(H, (H.who || 0) + turn);
    if (Input.pressed('swap') && !E.pop) { const i = GEARSRC.findIndex(q => q[0] === E.src); E.src = GEARSRC[(i + 1) % GEARSRC.length][0]; E.top = 0; E.sel = ''; return sfx('menu'); }
    if (Input.pressed('interact') && !E.pop) return this.open(H, 'sort', 's:' + E.sort);
    if (n) return this.move(H, 0, n);
    if (lr) return this.move(H, lr, 0);
    if (!A) return;
    // on a piece in the list, A goes to what can be done with it; a second A does it
    if (/^i:/.test(E.focus)) { const a = E.W.find(q => q.id.startsWith('act:')); if (a) { E.row = E.focus; E.focus = a.id; sfx('menu'); } return; }
    const w = E.W.find(q => q.id === E.focus); if (w) w.run(true);
  },

  draw(s, p, F, H) {
    const G_ = this, E = G_.state(H), party = partyOf(p), c = G_.who(H, p), m = Fellow.entry(p, c), L = G_.entries(H, p, c), e = G_.current(H, p, c, L), acts = G_.actions(H, p, c, e);
    // a find counts as looked at once the highlight has moved on from it
    const now_ = e && G_.isNew(p, e) ? e.g.id : null; if (E.looked && E.looked !== now_) { G_.seen(p).push(E.looked); SaveManager.save(); } E.looked = now_;
    if (Rating.record(p)) SaveManager.save();
    E.W = []; E.keys = L.map(gearKey); E.count = L.length; E.top = Math.max(0, Math.min(E.top, L.length - G_.rows));
    if (/^i:/.test(E.focus) && +E.focus.slice(2) >= L.length) E.focus = L.length ? 'i:' + (L.length - 1) : 'src:' + E.src;
    const lit = id => E.focus === id, UP = '#63c96a', DOWN = '#ff5a5a', tone = d => d > 1e-9 ? UP : d < -1e-9 ? DOWN : null;
    const one = v => v.toFixed(1);
    // a thing that can be tapped, and reached with the stick. run(byButton)
    const widget = (id, x, y, w, h, run, look, popup) => {
      if (!!E.pop !== !!popup) return;
      E.W.push({ id, x, y, w, h, run, look }); if (lit(id)) plate(x - 2, y - 2, w + 4, h + 4, s.l);
      hit(x, y, w, h, () => { E.focus = id; run(false); });
    };
    const key = (id, x, y, w, h, label, on, fn, popup, k) => { widget(id, x, y, w, h, () => fn(), null, popup); plate(x, y, w, h, on ? s.l : s.stone, on ? s.red : s.lo); const t = gearSize(label, w - 10, k || 2); T2(label, x + w / 2, y + Math.round((h - 7 * t) / 2), on || lit(id) ? s.l : s.dim, t, s.pal, 'c'); };
    const shown = e && e.k !== 'worn' && Fellow.fits(e.g, c) ? e.g : null;   // the piece being tried on
    const rate = Rating.warrior(p, c), next = shown ? Rating.warrior(p, c, shown.slot, shown) : rate;

    // ---------- left: the warrior as built ----------
    panel(8, 44, 240, 468, s);
    party.forEach((q, i) => {
      const x = 14 + i * 77, on = i === (H.who || 0), r = Rating.warrior(p, q);
      widget('who:' + i, x, 49, 74, 58, () => G_.turn(H, i));
      plate(x, 49, 74, 58, on ? s.l : s.stone, on ? s.red : s.lo); T2(cname(q), x + 37, 54, s.l, 1, s.pal, 'c');
      [['ATK', r.atk], ['DEF', r.def]].forEach(([n, v], j) => { const y = 68 + j * 18; T2(n, x + 8, y + 4, s.dim, 1, s.pal); T2(one(v), x + 66, y, s.gold, 2, s.pal, 'r'); });
    });
    warrior(KEEPPAL, c, c === p.cls ? p.cos : 0, 30, 110, 34, fellowCol(p.fw));
    T2(cname(c), 52, 113, s.l, gearSize(cname(c), 138, 2), s.pal); T2('LV ' + m.level, 242, 115, s.gold, 1, s.pal, 'r');
    [['ATK', rate.atk, next.atk], ['DEF', rate.def, next.def]].forEach(([n, a, b], i) => {
      const x = 52 + i * 96, col = tone(b - a); T2(n, x, 133, s.dim, 1, s.pal);
      T2(col ? one(a) + ' > ' + one(b) : one(a), x + 22, 131, col || s.l, col ? 1.25 : 1.5, s.pal);
    });
    // what is worn, by name
    T2('EQUIPPED', 18, 149, s.gold, 1, s.pal); T2('ATK', 214, 149, s.dim, 1, s.pal, 'r'); T2('DEF', 240, 149, s.dim, 1, s.pal, 'r');
    ['weapon', 'helmet', 'armor', 'gloves', 'boots', 'ring', 'amulet', 'relic'].forEach((slot, i) => {
      const y = 159 + i * 22, trying = shown && shown.slot === slot, g = trying ? shown : gearById(m.gear[slot]), on = E.slot === slot, col = g ? Equip.rarity(g).c : s.dim;
      widget('slot:' + slot, 13, y, 230, 21, byButton => { if (E.slot === slot) { E.slot = null; E.sel = ''; E.top = 0; } else G_.pickSlot(H, slot); sfx('menu'); if (byButton && E.slot) E.focus = 'i:0'; });
      plate(13, y, 230, 21, on ? s.l : trying ? col : s.d, on ? s.red : s.d);
      gearIcon(s, slot, 25, y + 10, col, .36);
      const name = gearCut(g ? g.name : 'NO ' + slot.toUpperCase(), 140), k = gearSize(name, 140, 1.5);
      T2(name, 38, y + Math.round((21 - 7 * k) / 2), trying && Math.floor(U.menuT * 3) % 2 ? s.l : col, k, s.pal);
      if (g) { const r = Rating.item(g); T2(one(r.atk), 214, y + 7, s.l, 1, s.pal, 'r'); T2(one(r.def), 240, y + 7, s.l, 1, s.pal, 'r'); }
      if (!trying && Gear.better(p, c, slot)) { rectF(UP, 13, y + 2, 2, 17); }   // something better is in store
    });
    // the seven statistics, now and with the highlighted piece
    const base = Gear.stats(p, c), then = shown ? Gear.stats(p, c, shown.slot, shown) : null;
    const row = (label, i) => ({ label, v: base[i][1], f: base[i][2], to: then ? then[i][1] : base[i][1] });
    const at = n => base.findIndex(r => r[0] === n);
    const stats = [['HEALTH', 'MAX HEALTH'], ['MANA', 'MANA REGEN'], ['DAMAGE', 'DAMAGE'], ['ARMOR', 'LESS HARM'], ['SPEED', 'SPEED'], ['GUARD', 'GUARD'], ['AWAKEN', 'AWAKENING']].map(([n, k]) => row(n, at(k)));
    rectF(s.stone, 14, 337, 228, 2);
    T2('STAT', 18, 343, s.gold, 1, s.pal); T2('NOW', 128, 343, s.dim, 1, s.pal, 'r'); T2('NEW', 186, 343, s.dim, 1, s.pal, 'r'); T2('+/-', 240, 343, s.dim, 1, s.pal, 'r');
    stats.forEach((r, i) => {
      const y = 355 + i * 16, d = r.to - r.v, col = tone(d);
      T2(r.label, 18, y, col ? s.l : s.dim, 1.5, s.pal); T2(r.f(r.v), 128, y, s.l, 1.5, s.pal, 'r'); T2(r.f(r.to), 186, y, col || s.dim, 1.5, s.pal, 'r');
      if (col) { const t = (d > 0 ? '+' : '-') + r.f(Math.abs(d)).replace(/^\+/, ''); T2(t, 240, y, col, gearSize(t, 50, 1.5), s.pal, 'r'); } else T2('-', 240, y, s.dim, 1.5, s.pal, 'r');
    });
    // sets worn, counting the piece tried on
    rectF(s.stone, 14, 468, 228, 2); let sy = 475; const sets = Equip.setsOf(Equip.worn(m, shown ? shown.slot : undefined, shown || undefined));
    if (!sets.length) T2('NO SET BONUS YET', 128, sy + 8, s.dim, 1, s.pal, 'c');
    for (const { s: S, n } of sets.slice(0, 2)) { T2(S.n + '  ' + n + ' OF 4', 18, sy, n >= 2 ? UP : s.gold, 1, s.pal); const line = wrap1((n >= 2 ? '' : 'AT 2: ') + S.two[2], 224)[0]; T2(line, 18, sy + 9, n >= 2 ? s.l : s.dim, 1, s.pal); sy += 19; }

    // ---------- middle: a list of names ----------
    panel(252, 44, 312, 468, s);
    { let x = 258; GEARSRC.forEach(([id, n, w]) => { key('src:' + id, x, 49, w, 28, n, E.src === id, () => { E.src = id; E.top = 0; E.sel = ''; E.sure = null; sfx('menu'); }, false, 1.5); x += w + 2; }); }
    const sortBy = id => { E.sort = id; E.top = 0; sfx('menu'); }, other = !['atk', 'def', 'ovr'].includes(E.sort);
    [['atk', 'ATK'], ['def', 'DEF'], ['ovr', 'OVR']].forEach(([id, n], i) => key('by:' + id, 258 + i * 52, 80, 50, 26, n, E.sort === id, () => sortBy(id)));
    key('sort', 414, 80, 144, 26, other ? 'BY ' + GEARSORT.find(q => q[0] === E.sort)[1] : 'MORE SORTS', other, () => G_.open(H, 'sort', 's:' + E.sort), false, 1.5);
    key('show', 258, 109, 150, 26, 'SHOW: ' + GEARSHOW.find(q => q[0] === E.show)[1], E.show !== 'fits', () => G_.open(H, 'show', 'f:' + E.show), false, 1.5);
    key('slot', 412, 109, 146, 26, (E.slot ? E.slot.toUpperCase() + '  X' : 'ALL SLOTS') + ' (' + L.length + ')', !!E.slot, () => { E.slot = null; E.sel = ''; E.top = 0; sfx('menu'); }, false, 1.5);
    L.slice(E.top, E.top + G_.rows).forEach((q, j) => {
      const i = E.top + j, x = 258, y = 139 + j * 47, g = q.g, R = Equip.rarity(g), sel = gearKey(q) === gearKey(e), fits = Fellow.fits(g, c), mine = q.k === 'worn', r = Rating.item(g);
      widget('i:' + i, x, y, 300, 45, () => { E.focus = 'i:' + i; E.sel = gearKey(q); E.sure = null; sfx('menu'); }, () => { E.sel = gearKey(q); E.sure = null; });
      plate(x, y, 300, 45, sel ? s.l : mine ? s.gold : s.stone, sel ? s.red : mine ? s.stone : s.d);
      rectF(R.c, x + 3, y + 4, 4, 37); gearIcon(s, g.slot, x + 24, y + 22, fits ? R.c : s.stone, .62);
      const k = gearSize(g.name, 250, 2); T2(g.name, x + 42, y + 6 + Math.round((2 - k) * 3), fits ? R.c : s.dim, k, s.pal);
      const where = mine ? 'EQUIPPED' : q.k === 'other' ? 'ON THE ' + cname(q.from) : q.k === 'own' ? 'OWNED' : q.k === 'buy' ? 'SHOP ' + q.price + ' G' : 'MARKET ' + q.price + ' G';
      const tag = !fits ? 'ONLY THE ' + cname(g.only) : where + (G_.isNew(p, q) ? '  NEW' : '') + (Gear.locked(F, g.id) ? '  LOCKED' : '');
      T2(R.n, x + 42, y + 25, R.c, 1, s.pal); T2(tag, x + 42, y + 35, !fits || q.price > F.bank ? DOWN : G_.isNew(p, q) ? UP : mine ? s.gold : s.l, gearSize(tag, 142, 1), s.pal);
      [['ATK', 'atk'], ['DEF', 'def'], ['OVR', 'ovr']].forEach(([n, id], t) => { const cx = x + 206 + t * 36; T2(n, cx, y + 24, E.sort === id ? s.gold : s.dim, 1, s.pal, 'c'); T2(one(r[id]), cx, y + 33, E.sort === id ? s.l : s.dim, 1.5, s.pal, 'c'); });
    });
    if (!L.length) {
      const why = E.src === 'market' && p.fw.run ? 'THE BLACK MARKET IS SHUT DURING AN EXPEDITION' : E.src === 'market' && p.fw.exp < 2 ? 'THE BLACK MARKET OPENS AFTER YOUR FIRST EXPEDITION' : E.slot || E.show !== 'fits' ? 'NOTHING HERE FITS THIS FILTER' : 'NOTHING IN STORE. IT IS FOUND IN THE MAZE AND SOLD BY THE MERCHANT';
      wrap(why, 270).forEach((l, i) => T2(l, 408, 250 + i * 20, s.dim, 2, s.pal, 'c'));
    }
    if (E.top > 0) T2('^', 561, 141, s.l, 1, s.pal, 'c');
    if (E.top + G_.rows < L.length) T2('v', 561, 462, s.l, 1, s.pal, 'c');
    const spare = Gear.spares(p), gain = spare.reduce((a, o) => a + Fellow.value(o.g), 0);
    key('best', 258, 475, 148, 31, 'BEST GEAR', false, () => G_.open(H, 'best', 'o:0'));
    key('spares', 410, 475, 148, 31, E.sure === 'spares' ? 'SURE? +' + gain : 'SELL ' + plural(spare.length, 'SPARE'), E.sure === 'spares', () => G_.spares(H, p), false, 1.5);

    // ---------- right: this piece against what is worn ----------
    panel(568, 44, 192, 468, s);
    const MID = 664;
    if (!e) { wrap('PICK A PIECE FROM THE LIST', 160).forEach((l, i) => T2(l, MID, 200 + i * 20, s.dim, 2, s.pal, 'c')); }
    else {
      const g = e.g, R = Equip.rarity(g), r = Rating.item(g), old = e.k === 'worn' ? null : gearById(m.gear[g.slot]), o = old && Rating.item(old);
      plate(574, 50, 40, 40, R.c, s.d); gearIcon(s, g.slot, 594, 70, R.c, .68);
      wrap(g.name, 178).slice(0, 3).forEach((l, i) => T2(l, 618, 52 + i * 13, R.c, gearSize(l, 136, 1.5), s.pal));
      T2(R.n + ' ' + g.slot.toUpperCase() + (g.lv ? '  LV ' + g.lv : ''), MID, 95, s.l, 1, s.pal, 'c');
      T2(g.only === undefined ? 'ANY WARRIOR CAN WEAR IT' : 'ONLY FOR THE ' + cname(g.only), MID, 106, Fellow.fits(g, c) ? s.dim : DOWN, 1, s.pal, 'c');
      [['ATK', 'atk'], ['DEF', 'def'], ['OVR', 'ovr']].forEach(([n, id], i) => { const x = 574 + i * 61; plate(x, 118, 58, 34, s.stone, s.d); T2(n, x + 29, 123, s.dim, 1, s.pal, 'c'); T2(one(r[id]), x + 29, 133, o ? tone(r[id] - o[id]) || s.l : s.l, 2, s.pal, 'c'); });
      const vs = gearCut(e.k === 'worn' ? 'WORN BY THE ' + cname(c) : old ? 'NOW: ' + old.name : 'NOTHING WORN THERE', 180);
      T2(vs, MID, 157, old ? Equip.rarity(old).c : s.dim, gearSize(vs, 182, 1), s.pal, 'c');
      if (old) T2('ATK ' + one(o.atk) + '   DEF ' + one(o.def), MID, 167, s.dim, 1, s.pal, 'c');
      // every number either of them carries, side by side
      const keys = Object.keys(GEARSHORT).filter(k => g.fx[k] || old && old.fx[k]);
      let y = 180; if (keys.length) { T2('BONUS', 574, y, s.gold, 1, s.pal); if (old) T2('WORN', 706, y, s.dim, 1, s.pal, 'r'); T2('THIS', 754, y, s.dim, 1, s.pal, 'r'); y += 11; }
      for (const k of keys.slice(0, 6)) { const a = old && old.fx[k] || 0, b = g.fx[k] || 0; T2(GEARSHORT[k], 574, y, s.l, 1, s.pal); if (old) T2(fval(k, a), 706, y, s.dim, 1, s.pal, 'r'); T2(fval(k, b), 754, y, old ? tone(b - a) || s.l : s.gold, 1, s.pal, 'r'); y += 11; }
      y += 3; rectF(s.stone, 574, y, 180, 1); y += 5;
      // what cannot be counted: abilities gained and lost, and sets
      const extra = q => { const plain = new Set(Object.entries(q.fx).map(([k, v]) => FXNAME[k](v))); return Equip.lines(q).filter(t => !plain.has(t)); };
      const lines = extra(g).map(t => [old ? '+ ' + t : t, s.gold]).concat(old ? extra(old).map(t => ['- ' + t, DOWN]) : []);
      if (g.set) { const S = setById(g.set), n = Equip.worn(m, e.k === 'worn' ? undefined : g.slot, e.k === 'worn' ? undefined : g).filter(q => q.set === g.set).length; lines.push([S.n + ' ' + n + ' OF 4', n >= 2 ? UP : s.l], ['AT 2: ' + S.two[2], s.dim]); }
      const end = 356, big = lines.flatMap(([t, col]) => wrap1(t, 178 / 1.5).map(l => [l, col])), k = y + big.length * 13 <= end ? 1.5 : 1, all = k === 1.5 ? big : lines.flatMap(([t, col]) => wrap1(t, 178).map(l => [l, col]));
      for (const [l, col] of all) { if (y > end - 8) break; T2(l, 574, y, col, k, s.pal); y += k === 1.5 ? 13 : 10; }
      rectF(s.stone, 574, 358, 180, 1);
      [['WARRIOR ATK', rate.atk, next.atk], ['WARRIOR DEF', rate.def, next.def]].forEach(([n, a, b], i) => { const y = 364 + i * 13; T2(n, 574, y, s.dim, 1, s.pal); T2(shown ? one(a) + ' > ' + one(b) : one(a), 754, y - 1, tone(b - a) || s.l, 1.25, s.pal, 'r'); });
      if (e.price !== undefined) T2('PRICE ' + e.price + ' GOLD', MID, 391, F.bank >= e.price ? s.gold : DOWN, 1.5, s.pal, 'c'); else T2('SELLS FOR ' + Fellow.value(g) + ' GOLD', MID, 392, s.dim, 1, s.pal, 'c');
      if (p.fw.run && e.price !== undefined) T2('SHOPS OPEN AFTER THE EXPEDITION', MID, 402, DOWN, 1, s.pal, 'c');
      acts.forEach((a, i) => { const y_ = [412, 450, 482][i], h = [35, 29, 24][i]; key('act:' + a.id, 576, y_, 176, h, a.t, i === 0 && a.on, () => { if (a.on) a.fn(); else sfx('denied'); }, false, i === 0 ? 2 : 1.5); });
    }

    // ---------- the little windows ----------
    if (E.pop) {
      ctx.globalAlpha = .75; rectF(s.d, 8, 44, 752, 468); ctx.globalAlpha = 1;
      const P = E.pop;
      if (P.k === 'sort' || P.k === 'show') {
        const list = P.k === 'sort' ? GEARSORT : GEARSHOW, pre = P.k === 'sort' ? 's:' : 'f:', now = P.k === 'sort' ? E.sort : E.show, h = 40 + Math.ceil(list.length / 2) * 42, top = 278 - h / 2;
        panel(214, top, 340, h + 8, s); T2(P.k === 'sort' ? 'SORT BY' : 'SHOW', VW / 2, top + 14, s.gold, 2, s.pal, 'c');
        list.forEach(([id, n], i) => key(pre + id, 226 + (i % 2) * 160, top + 40 + Math.floor(i / 2) * 42, 156, 38, n, now === id, () => { if (P.k === 'sort') E.sort = id; else E.show = id; E.top = 0; E.sel = ''; G_.close(H); }, true, 1.5));
      } else if (P.k === 'best') {
        panel(214, 120, 340, 282, s); T2('BEST GEAR FOR THE ' + cname(c), VW / 2, 134, s.gold, 1.5, s.pal, 'c');
        GEARPLAN.forEach(([id, name, say], i) => {
          const y = 156 + i * 58; widget('o:' + i, 228, y, 312, 52, () => G_.propose(H, p, c, id), null, true);
          plate(228, y, 312, 52, lit('o:' + i) ? s.l : s.stone, lit('o:' + i) ? s.red : s.lo); T2(name, VW / 2, y + 10, s.l, 2, s.pal, 'c'); T2(say, VW / 2, y + 35, s.dim, 1, s.pal, 'c');
        });
      } else {
        const n = P.plan.length, w = 232, x0 = VW / 2 - n * w / 2 - 4;
        panel(x0, 60, n * w + 8, 436, s); T2('PROPOSED CHANGES', VW / 2, 74, s.gold, 2, s.pal, 'c');
        P.plan.forEach((q, i) => {
          const x = x0 + 8 + i * w; T2(cname(q.c), x + 112, 102, s.l, 1.5, s.pal, 'c');
          [['ATK', 'atk'], ['DEF', 'def']].forEach(([label, id], j) => T2(label + ' ' + one(q.before[id]) + ' > ' + one(q.after[id]), x + 112, 118 + j * 16, tone(q.after[id] - q.before[id]) || s.dim, 1.5, s.pal, 'c'));
          if (!q.L.length) T2('NO CHANGE', x + 112, 170, s.dim, 1, s.pal, 'c');
          q.L.slice(0, 8).forEach((g, j) => { const y = 156 + j * 34; T2(g.slot.toUpperCase(), x + 8, y, s.dim, 1, s.pal); T2(gearCut(g.name, 210), x + 8, y + 10, Equip.rarity(g).c, gearSize(g.name, 210, 1.5), s.pal); const old = gearById(q.old[g.slot]); T2(gearCut(old ? 'FOR ' + old.name : 'EMPTY BEFORE', 210), x + 8, y + 23, s.dim, 1, s.pal); });
        });
        key('apply', VW / 2 - 162, 446, 158, 38, 'APPLY', true, () => G_.apply(H, p), true);
        key('cancel', VW / 2 + 4, 446, 158, 38, 'CANCEL', false, () => G_.close(H), true);
      }
    }
    if (H.note && performance.now() - H.note.at < 1800) { plate(214, 438, 388, 30, s.gold, s.d); T2(H.note.t, 408, 446, s.gold, gearSize(H.note.t, 372, 2), s.pal, 'c'); }
    if (E.pop) return 'A: SELECT   B: BACK';
    const onItem = /^i:/.test(E.focus);
    return 'A: ' + (onItem ? 'ACTIONS' : 'SELECT') + '   X: SOURCE   Y: SORT   L1/R1: WARRIOR   B: BACK';
  }
};
