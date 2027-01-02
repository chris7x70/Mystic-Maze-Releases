'use strict';
// ===== EQUIPMENT: the armory, the merchant and the black market on one screen (docs/EQUIPMENT.md) =====
// Three layers, one decision each: the warrior as built, a browser for one place, and a fitting room to weigh one piece.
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

// ---------- the screen ----------
// over: what do I want to improve? list: which piece interests me? fit: is it worth wearing?
// Only the overview and the browser show what is worn for real; a piece being weighed appears in the fitting room alone.
const openGear = place => { openHQ('gear'); const H = hqs(), E = HQD.gear.state(H); if (place) HQD.gear.pickSlot(H, place); return E; };
const GEARSORT = [['ovr', 'OVERALL'], ['atk', 'ATTACK'], ['def', 'DEFENSE'], ['rarity', 'RARITY'], ['level', 'LEVEL'], ['new', 'NEWEST'], ['name', 'NAME'], ['price', 'PRICE'], ['value', 'SELL VALUE']];
const GEARSHOW = [['fits', 'CAN WEAR'], ['up', 'UPGRADES'], ['free', 'NOT ON OTHERS'], ['new', 'NEW FINDS'], ['sets', 'SET PIECES'], ['afford', 'CAN AFFORD'], ['all', 'ALL GEAR']];
const GEARSRC = [['all', 'ALL', 58], ['own', 'OWNED', 66], ['buy', 'MERCHANT', 80], ['market', 'MARKET', 88]];
const GEARPLAN = [['balanced', 'BALANCE', 'ATK AND DEF TOGETHER'], ['attack', 'MAX ATK', 'AN OFFENSIVE WARRIOR'], ['defense', 'MAX DEF', 'A DEFENSIVE WARRIOR'], ['all', 'OPTIMIZE FELLOWSHIP', 'SHARE THE GEAR AMONG ALL THREE']];
const GEARSHORT = { dmg: 'DAMAGE', dr: 'ARMOR', hp: 'HEALTH', regen: 'MANA', speed: 'SPEED', guard: 'GUARD', aw: 'AWAKEN', life: 'LEECH', chest: 'CHESTS', uses: 'USES', env: 'TRAPS', res: 'ICE/POISON' };
const gearKey = e => e ? e.k + ':' + (e.k === 'own' ? e.i : e.k === 'other' ? e.from : e.k === 'market' ? e.id : '') + ':' + e.g.id : '';
const gearSize = (t, w, k) => Math.max(1, Math.min(k, w / textW(t, 1)));
// a name that will not fit even in the smallest letters is cut short
const gearCut = (t, w, k) => { k = k || 1; if (textW(t, k) <= w) return t; while (t.length > 3 && textW(t + '..', k) > w) t = t.slice(0, -1); return t.trim() + '..'; };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 'S');
const GEARMANY = { weapon: 'WEAPONS', helmet: 'HELMETS', armor: 'ARMOR', gloves: 'GLOVES', boots: 'BOOTS', ring: 'RINGS', amulet: 'AMULETS', relic: 'RELICS' };
const GEARSLOTS = ['weapon', 'helmet', 'armor', 'gloves', 'boots', 'ring', 'amulet', 'relic'];

HQD.gear = {
  scene: 'armory', title: 'EQUIPMENT', bare: () => true,
  state(H) { return H.eq || (H.eq = { view: 'over', src: 'all', slot: null, sort: 'ovr', show: 'fits', sel: '', item: null, focus: 'slot:weapon', top: 0, rows: 7, pop: null, sure: null, W: [] }); },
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
    const keep = { afford: e => Fellow.fits(e.g, c) && (e.price === undefined || e.price <= F.bank), fits: e => Fellow.fits(e.g, c), up: e => e.k !== 'worn' && this.upgrade(p, c, e.g), free: e => e.k !== 'other' && Fellow.fits(e.g, c), all: () => true, new: e => this.isNew(p, e), sets: e => !!e.g.set }[E.show];
    L = L.filter(e => e.k === 'worn' || keep(e));   // what is worn in the chosen place stays, whatever the filter
    const R = new Map(L.map(e => [e, Rating.item(e.g)]));
    const by = { ovr: e => R.get(e).ovr, atk: e => R.get(e).atk, def: e => R.get(e).def, rarity: e => e.g.tier * 1000 + R.get(e).ovr, level: e => (e.g.lv || 0) * 100 + e.g.tier, new: e => (this.isNew(p, e) ? 1e6 : 0) + e.age, price: e => e.price === undefined ? -1 : e.price, value: e => Fellow.value(e.g) }[E.sort];
    return L.sort((a, b) => (b.k === 'worn') - (a.k === 'worn') || (by ? by(b) - by(a) : 0) || a.g.name.localeCompare(b.g.name) || b.age - a.age);
  },
  // the piece in the fitting room, as it stands now: what was chosen, or what is worn in its place once that is the same thing
  current(H, p, c) {
    const E = this.state(H), q = E.item; if (!q) return null;
    const w = this.worn(p, c, q.g.slot);
    return q.k === 'worn' ? (w && w.g.id === q.g.id ? w : null) : q;
  },
  // what can be done with it. The first is the big button
  actions(H, p, c, e) {
    if (!e) return [];
    const E = this.state(H), F = p.fw, g = e.g, fits = Fellow.fits(g, c), held = Gear.locked(F, g.id), lock = { id: 'lock', t: held ? 'UNLOCK' : 'LOCK', on: true, fn: () => { Gear.lock(F, g.id); sfx('menu'); } };
    const done = (ok, sound) => { E.sure = null; if (!ok) return sfx('denied'); sfx(sound); };
    const wear = { id: 'equip', t: !fits ? 'CANNOT WEAR' : e.k === 'other' ? 'TRANSFER' : 'EQUIP ' + g.slot.toUpperCase(), on: fits, fn: () => { const ok = Gear.equip(p, c, e); if (ok) { this.home(H, g.slot); this.say(H, g.name + ' PUT ON'); } done(ok, 'equip'); } };
    if (e.k === 'worn') return [{ id: 'off', t: 'UNEQUIP', on: true, fn: () => { Fellow.unequip(p, c, g.slot); this.home(H, g.slot); this.say(H, g.name + ' TAKEN OFF'); done(true, 'menu'); } }, lock];
    if (e.k === 'other') return [wear, lock];
    if (e.k === 'own') {
      const worth = Fellow.value(g), sure = E.sure === 'sell:' + gearKey(e);
      if (held) return [wear, lock];
      return [wear, { id: 'sell', t: sure ? 'SURE? +' + worth : 'SELL ' + worth, on: true, fn: () => { if (E.sure !== 'sell:' + gearKey(e)) { E.sure = 'sell:' + gearKey(e); return sfx('menu'); } const ok = Gear.sell(p, e); if (ok) { this.leave(H); this.say(H, 'SOLD FOR ' + worth); } done(ok, 'buy'); } }, lock];
    }
    const shut = Gear.shut(p, e), short = F.bank < e.price;
    const buy = (id, label, then) => ({ id, t: shut ? 'SHOP SHUT' : short ? 'NEED ' + (e.price - F.bank) : E.sure === id + ':' + gearKey(e) ? 'SURE? -' + e.price : label, on: !shut && !short, fn: () => {
      if (E.sure !== id + ':' + gearKey(e)) { E.sure = id + ':' + gearKey(e); return sfx('menu'); }
      if (!Gear.buy(p, e)) return done(false);
      if (then) Gear.equip(p, c, { k: 'own', g }); else this.seen(p).push(g.id);
      if (then) this.home(H, g.slot); else this.leave(H); this.say(H, then ? 'BOUGHT AND PUT ON' : 'BOUGHT. IT IS IN STORE'); done(true, 'buy');
    } });
    return shut || short || !fits ? [buy('store', fits ? 'BUY' : 'BUY AND STORE', false)] : [buy('wear', 'BUY AND EQUIP', true), buy('store', 'BUY AND STORE', false)];
  },
  // ---------- moving between the three layers ----------
  // down into the browser: one place's pieces, or with no place, the whole store
  pickSlot(H, slot) { const E = this.state(H); E.from = slot ? 'slot:' + slot : 'inv'; E.view = 'list'; E.slot = slot; E.top = 0; E.sure = null; E.pop = null; E.sel = ''; E.item = null; E.focus = 'i:0'; },
  // down into the fitting room with one piece; the browser is left exactly as it was
  inspect(H, p, e) { const E = this.state(H); E.listFocus = E.view === 'list' ? E.focus : E.listFocus; if (this.isNew(p, e)) { this.seen(p).push(e.g.id); SaveManager.save(); } E.view = 'fit'; E.item = e; E.sel = gearKey(e); E.sure = null; E.pop = null; E.focus = 'act:'; H.note = null; },
  // back up one layer to the browser
  leave(H) { const E = this.state(H); E.view = 'list'; E.item = null; E.sure = null; E.focus = E.listFocus || 'i:0'; },
  // all the way up to the warrior, on the place just dealt with
  home(H, slot) { const E = this.state(H); E.view = 'over'; E.slot = null; E.item = null; E.sure = null; E.top = 0; E.sel = ''; E.focus = slot ? 'slot:' + slot : E.from || 'slot:weapon'; },
  turn(H, i) { const E = this.state(H); H.who = (i + 3) % 3; E.sel = ''; E.sure = null; E.top = 0; E.pop = null; if (E.view === 'list') E.focus = 'i:0'; sfx('menu'); },
  open(H, kind, focus) { const E = this.state(H); H.note = null; E.under = E.focus; E.pop = { k: kind }; E.focus = focus; E.sure = null; sfx('menu'); },
  close(H) { const E = this.state(H); E.pop = null; E.focus = E.under || (E.view === 'list' ? 'i:0' : 'best'); sfx('menu'); },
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
    E.sure = null; E.sel = ''; const n = Gear.sellSpares(p); E.top = 0; this.say(H, plural(n, 'SPARE') + ' SOLD'); sfx('buy');
  },
  // B goes up one layer; from the overview it leaves for the Keep
  back(H) {
    const E = this.state(H);
    if (E.pop) { this.close(H); return true; }
    if (E.sure) E.sure = null; else if (E.view === 'fit') this.leave(H); else if (E.view === 'list') this.home(H); else return false;
    sfx('menu'); return true;
  },
  swipe(H, way) { const E = this.state(H); if (!E.pop && E.view === 'list' && (way === 'up' || way === 'down')) E.top = Math.max(0, E.top + (way === 'down' ? 1 : -1)); },

  // ---------- the pad and the stick: the highlight goes to whatever lies that way ----------
  move(H, dx, dy) {
    const E = this.state(H), at = E.W.find(w => w.id === E.focus) || E.W[0]; if (!at) return;
    if (dy && /^i:/.test(at.id)) { const i = +at.id.slice(2) + dy; if (i >= 0 && i < E.count) return this.look(H, i); }   // down the list, further than the screen
    const cx = at.x + at.w / 2, cy = at.y + at.h / 2; let best = null, score = 1e9;
    for (const w of E.W) {
      const ox = w.x + w.w / 2 - cx, oy = w.y + w.h / 2 - cy, along = dx ? ox * dx : oy * dy, across = Math.abs(dx ? oy : ox);
      if (w !== at && along > 4 && along + across * 2.5 < score) { best = w; score = along + across * 2.5; }
    }
    if (!best) return; E.focus = best.id; E.sure = null; sfx('menu');
  },
  look(H, i) { const E = this.state(H); E.focus = 'i:' + i; E.sure = null; E.top = Math.max(i - E.rows + 1, Math.min(E.top, i)); sfx('menu'); },
  up(H, p, F, n, lr, A) {
    const E = this.state(H), c = this.who(H, p), turn = (Input.pressed('nextw') ? 1 : 0) - (Input.pressed('prevw') ? 1 : 0);
    if (turn && !E.pop && E.view !== 'fit') return this.turn(H, (H.who || 0) + turn);
    if (E.view === 'list' && !E.pop) {
      if (Input.pressed('swap')) { const i = GEARSRC.findIndex(q => q[0] === E.src); E.src = GEARSRC[(i + 1) % GEARSRC.length][0]; E.top = 0; if (/^i:/.test(E.focus)) E.focus = 'i:0'; return sfx('menu'); }
      if (Input.pressed('interact')) return this.open(H, 'sort', 's:' + E.sort);
    }
    if (n) return this.move(H, 0, n);
    if (lr) return this.move(H, lr, 0);
    if (!A) return;
    const w = E.W.find(q => q.id === E.focus) || E.W[0]; if (w) w.run(true);
  },

  draw(s, p, F, H) {
    const G_ = this, E = G_.state(H), party = partyOf(p), c = G_.who(H, p), m = Fellow.entry(p, c);
    if (Rating.record(p)) SaveManager.save();
    let item = E.view === 'fit' ? G_.current(H, p, c) : null; if (E.view === 'fit' && !item) { G_.leave(H); }
    E.W = []; E.keys = [];
    const lit = id => E.focus === id, UP = '#63c96a', DOWN = '#ff5a5a', tone = d => d > 1e-9 ? UP : d < -1e-9 ? DOWN : null;
    const one = v => v.toFixed(1);
    // a thing that can be tapped, and reached with the stick
    const widget = (id, x, y, w, h, run, popup) => {
      if (!!E.pop !== !!popup) return;
      E.W.push({ id, x, y, w, h, run }); if (lit(id)) plate(x - 3, y - 3, w + 6, h + 6, s.l);
      hit(x, y, w, h, () => { E.focus = id; run(false); });
    };
    const key = (id, x, y, w, h, label, on, fn, popup, k) => { widget(id, x, y, w, h, () => fn(), popup); plate(x, y, w, h, on ? s.l : s.stone, on ? s.red : s.lo); const z = gearSize(label, w - 12, k || 2); T2(label, x + w / 2, y + Math.round((h - 7 * z) / 2), on || lit(id) ? s.l : s.dim, z, s.pal, 'c'); };
    const name = (text, x, y, w, col, k) => { const z = gearSize(text, w, k || 2); T2(gearCut(text, w, z), x, y + Math.round((k || 2) * 3.5 - z * 3.5), col, z, s.pal); };
    // where we are, across the top of the two lower layers
    const trail = (parts) => { const line = parts.join('  >  '), z = gearSize(line, 560, 2); T2(line, 20, 52, s.gold, z, s.pal); };

    if (E.view === 'over') {
      // ---------- 1: the Fellowship, and this warrior as built ----------
      party.forEach((q, i) => {
        const x = 8 + i * 253, on = i === (H.who || 0), r = Rating.warrior(p, q);
        widget('who:' + i, x, 44, 246, 86, () => G_.turn(H, i));
        plate(x, 44, 246, 86, on ? s.l : s.stone, on ? s.red : s.lo);
        warrior(KEEPPAL, q, q === p.cls ? p.cos : 0, x + 28, 68, 34, fellowCol(p.fw));
        name(cname(q), x + 56, 52, 134, s.l); T2('LV ' + Fellow.entry(p, q).level, x + 236, 55, s.gold, 1, s.pal, 'r');
        [['ATK', r.atk], ['DEF', r.def]].forEach(([n, v], j) => { const cx = x + 60 + j * 94; T2(n, cx, 78, s.dim, 1.5, s.pal); T2(one(v), cx, 94, s.gold, 3, s.pal); });
      });
      // the eight places, each a way into its own browser
      panel(8, 136, 490, 336, s);
      T2('EQUIPPED GEAR', 22, 146, s.gold, 1.5, s.pal); T2('ATK', 424, 147, s.dim, 1.5, s.pal, 'r'); T2('DEF', 486, 147, s.dim, 1.5, s.pal, 'r');
      GEARSLOTS.forEach((slot, i) => {
        const y = 162 + i * 38, g = gearById(m.gear[slot]), id = 'slot:' + slot, col = g ? Equip.rarity(g).c : s.dim;
        widget(id, 16, y, 474, 35, () => { G_.pickSlot(H, slot); sfx('menu'); });
        plate(16, y, 474, 35, lit(id) ? s.l : s.stone, lit(id) ? s.red : s.d);
        gearIcon(s, slot, 34, y + 17, col, .55);
        T2(slot.toUpperCase(), 54, y + 5, s.dim, 1, s.pal);
        name(g ? g.name : 'NOTHING', 54, y + 16, 314, col, 2);
        if (g) { const r = Rating.item(g); T2(one(r.atk), 424, y + 11, s.l, 2, s.pal, 'r'); T2(one(r.def), 486, y + 11, s.l, 2, s.pal, 'r'); }
        if (Gear.better(p, c, slot)) { rectF(UP, 17, y + 5, 3, 25); T2('BETTER IN STORE', 368, y + 5, UP, 1, s.pal, 'r'); }
      });
      // the warrior's numbers
      panel(504, 136, 256, 336, s);
      name(cname(c), 520, 148, 150, s.l); T2('LV ' + m.level, 744, 151, s.gold, 1.5, s.pal, 'r');
      const now = Gear.stats(p, c), at = n => now.find(r => r[0] === n);
      [['HEALTH', 'MAX HEALTH'], ['MANA', 'MANA REGEN'], ['DAMAGE', 'DAMAGE'], ['ARMOR', 'LESS HARM'], ['SPEED', 'SPEED'], ['GUARD', 'GUARD'], ['AWAKEN', 'AWAKENING']].forEach(([n, k], i) => {
        const y = 178 + i * 28, r = at(k); T2(n, 520, y, s.dim, 2, s.pal); T2(r[2](r[1]), 744, y, s.l, 2, s.pal, 'r'); rectF(s.d, 520, y + 20, 224, 1);
      });
      const sets = Equip.setsOf(Equip.worn(m));
      if (!sets.length) T2('NO SET BONUS YET', 632, 400, s.dim, 1.5, s.pal, 'c');
      let sy = 378; for (const { s: S, n } of sets.slice(0, 2)) { name(S.n, 520, sy, 224, n >= 2 ? UP : s.gold, 1.5); T2(n + ' OF 4, ' + (n >= 2 ? 'BONUS ON' : 'BONUS AT 2'), 520, sy + 14, n >= 2 ? s.l : s.dim, 1.5, s.pal); wrap1(S.two[2], 224 / 1).slice(0, 2).forEach((l, j) => T2(l, 520, sy + 28 + j * 10, s.dim, 1, s.pal)); sy += sets.length > 1 ? 46 : 60; }
      const touch = typeof TouchNav !== 'undefined' && TouchNav.menu();
      key('best', 8, 478, 280, 34, 'BEST GEAR', false, () => G_.open(H, 'best', 'o:0'));
      key('inv', 296, 478, touch ? 464 : 300, 34, 'MANAGE INVENTORY', false, () => { G_.pickSlot(H, null); sfx('menu'); });
      if (!touch) key('back', 604, 478, 156, 34, 'BACK', false, () => backHQ());
    } else if (E.view === 'list') {
      // ---------- 2: one place's pieces, or the whole store ----------
      const L = G_.entries(H, p, c).filter(q => q.k !== 'worn'), pin = E.slot ? G_.worn(p, c, E.slot) : null;
      const rows = E.slot ? 7 : 8, y0 = E.slot ? 172 : 128; E.rows = rows;
      E.keys = L.map(gearKey); E.count = L.length; E.top = Math.max(0, Math.min(E.top, L.length - rows));
      if (/^i:/.test(E.focus) && +E.focus.slice(2) >= L.length) E.focus = L.length ? 'i:' + (L.length - 1) : 'src:' + E.src;
      panel(8, 44, 752, 468, s);
      trail(['EQUIPMENT', cname(c), E.slot ? GEARMANY[E.slot] : 'ALL GEAR']);
      T2(plural(L.length, 'PIECE'), 744, 55, s.dim, 1.5, s.pal, 'r');
      if (E.slot) {   // what is worn there stays in view, whatever is browsed
        widget('pin', 16, 70, 736, 44, () => { if (pin) { G_.inspect(H, p, pin); sfx('menu'); } else sfx('denied'); });
        plate(16, 70, 736, 44, s.gold, s.stone); T2('CURRENTLY EQUIPPED', 28, 77, s.gold, 1, s.pal);
        name(pin ? pin.g.name : 'NOTHING', 28, 90, 520, pin ? Equip.rarity(pin.g).c : s.dim, 2);
        if (pin) { const r = Rating.item(pin.g); T2(one(r.atk), 664, 85, s.l, 2, s.pal, 'r'); T2(one(r.def), 736, 85, s.l, 2, s.pal, 'r'); }
      }
      const cy = E.slot ? 120 : 76;
      { let x = 16; GEARSRC.forEach(([id, n, w]) => { key('src:' + id, x, cy, w + 14, 32, n, E.src === id, () => { E.src = id; E.top = 0; E.sure = null; sfx('menu'); }, false, 1.5); x += w + 18; }); }
      key('sort', 404, cy, 176, 32, 'SORT: ' + GEARSORT.find(q => q[0] === E.sort)[1], false, () => G_.open(H, 'sort', 's:' + E.sort), false, 1.5);
      key('show', 584, cy, 168, 32, 'SHOW: ' + GEARSHOW.find(q => q[0] === E.show)[1], E.show !== 'fits', () => G_.open(H, 'show', 'f:' + E.show), false, 1.5);
      T2('ATK', 664, y0 - 14, E.sort === 'atk' ? s.gold : s.dim, 1.5, s.pal, 'r'); T2('DEF', 736, y0 - 14, E.sort === 'def' ? s.gold : s.dim, 1.5, s.pal, 'r');
      const bottom = E.slot ? rows : rows - 1;   // the inventory keeps its last line for selling spares
      E.rows = bottom;
      L.slice(E.top, E.top + bottom).forEach((q, j) => {
        const i = E.top + j, y = y0 + j * 48, g = q.g, R = Equip.rarity(g), fits = Fellow.fits(g, c), r = Rating.item(g), id = 'i:' + i;
        widget(id, 16, y, 736, 45, () => { G_.inspect(H, p, q); sfx('menu'); });
        plate(16, y, 736, 45, lit(id) ? s.l : s.stone, lit(id) ? s.red : s.d);
        rectF(R.c, 20, y + 5, 5, 35); gearIcon(s, g.slot, 46, y + 22, fits ? R.c : s.stone, .66);
        name(g.name, 68, y + 6, 520, fits ? R.c : s.dim, 2);
        const where = q.k === 'other' ? 'ON THE ' + cname(q.from) : q.k === 'own' ? 'OWNED' : q.k === 'buy' ? 'MERCHANT, ' + q.price + ' GOLD' : 'BLACK MARKET, ' + q.price + ' GOLD';
        const line = R.n + (E.slot ? '' : ' ' + g.slot.toUpperCase()) + '   ' + (!fits ? 'ONLY THE ' + cname(g.only) : where) + (G_.isNew(p, q) ? '   NEW' : '') + (Gear.locked(F, g.id) ? '   LOCKED' : '');
        T2(line, 68, y + 28, !fits || q.price > F.bank ? DOWN : G_.isNew(p, q) ? UP : s.l, gearSize(line, 520, 1.5), s.pal);
        T2(one(r.atk), 664, y + 15, E.sort === 'def' ? s.dim : s.l, 2, s.pal, 'r'); T2(one(r.def), 736, y + 15, E.sort === 'atk' ? s.dim : s.l, 2, s.pal, 'r');
      });
      if (!L.length) {
        const why = E.src === 'market' && p.fw.run ? 'THE BLACK MARKET IS SHUT DURING AN EXPEDITION' : E.src === 'market' && p.fw.exp < 2 ? 'THE BLACK MARKET OPENS AFTER YOUR FIRST EXPEDITION' : E.show !== 'fits' ? 'NOTHING HERE PASSES THIS FILTER' : 'NOTHING FOR THIS PLACE YET. IT IS FOUND IN THE MAZE AND SOLD BY THE MERCHANT';
        wrap(why, 600).forEach((l, i) => T2(l, 384, y0 + 90 + i * 22, s.dim, 2, s.pal, 'c'));
      }
      if (E.top > 0) T2('^', 755, y0 + 4, s.l, 1.5, s.pal, 'r');
      if (E.top + bottom < L.length) T2('v', 755, y0 + bottom * 48 - 16, s.l, 1.5, s.pal, 'r');
      if (!E.slot) {
        const spare = Gear.spares(p), gain = spare.reduce((a, o) => a + Fellow.value(o.g), 0);
        key('spares', 238, y0 + bottom * 48 + 4, 292, 34, E.sure === 'spares' ? 'SURE? +' + gain + ' GOLD' : 'SELL ' + plural(spare.length, 'SPARE'), E.sure === 'spares', () => G_.spares(H, p), false, 2);
      }
    } else {
      // ---------- 3: the fitting room ----------
      const e = item = G_.current(H, p, c), g = e.g, slot = g.slot, R = Equip.rarity(g), off = e.k === 'worn', fits = Fellow.fits(g, c);
      const worn = gearById(m.gear[slot]), acts = G_.actions(H, p, c, e);
      const tried = off ? null : g, can = off || fits;   // what is shown as projected: this piece, or the place left empty
      const rate = Rating.warrior(p, c), next = can ? Rating.warrior(p, c, slot, tried) : rate;
      panel(8, 44, 752, 468, s);
      trail(['EQUIPMENT', cname(c), GEARMANY[slot], off ? 'WORN' : 'COMPARE']);
      // the two pieces, side by side, with everything each one carries
      const card = (x, head, q, where, against) => {
        plate(x, 70, 364, 150, head === 'PROPOSED' ? s.l : s.gold, s.lo);
        T2(head, x + 12, 78, s.gold, 1.5, s.pal);
        if (!q) { wrap('NOTHING IN THIS PLACE', 320).forEach((l, i) => T2(l, x + 182, 120 + i * 22, s.dim, 2, s.pal, 'c')); return; }
        const Q = Equip.rarity(q), r = Rating.item(q), o = against && Rating.item(against);
        T2(where, x + 352, 78, s.dim, gearSize(where, 200, 1.5), s.pal, 'r');
        gearIcon(s, q.slot, x + 30, 108, Q.c, .7);
        name(q.name, x + 56, 94, 296, Q.c, 2);
        T2(Q.n + (q.lv ? '  LV ' + q.lv : ''), x + 56, 112, Q.c, 1, s.pal);
        [['ATK', 'atk'], ['DEF', 'def']].forEach(([n, id], i) => { const cx = x + 56 + i * 130; T2(n, cx, 127, s.dim, 1.5, s.pal); T2(one(r[id]), cx + 34, 123, o ? tone(r[id] - o[id]) || s.l : s.l, 3, s.pal); });
        const keys = Object.keys(GEARSHORT).filter(k => q.fx[k]).slice(0, 8);
        keys.forEach((k, i) => { const cx = x + 12 + (i % 2) * 176, y = 152 + Math.floor(i / 2) * 16; T2(GEARSHORT[k], cx, y, s.dim, 1.5, s.pal); T2(fval(k, q.fx[k]), cx + 164, y, against ? tone(q.fx[k] - (against.fx[k] || 0)) || s.l : s.l, 1.5, s.pal, 'r'); });
      };
      const whose = off ? '' : e.k === 'other' ? 'ON THE ' + cname(e.from) : e.k === 'own' ? 'OWNED' : (e.k === 'buy' ? 'MERCHANT ' : 'MARKET ') + e.price + ' GOLD';
      card(12, 'EQUIPPED NOW', worn, Gear.locked(F, worn && worn.id) ? 'LOCKED' : '', null);
      card(392, off ? 'IF TAKEN OFF' : 'PROPOSED', tried, whose, worn);
      // what it does to the warrior
      plate(12, 226, 744, 32, s.stone, s.d); T2(cname(c), 24, 236, s.l, gearSize(cname(c), 190, 2), s.pal);
      if (can) [['ATK', rate.atk, next.atk], ['DEF', rate.def, next.def]].forEach(([n, a, b], i) => { const x = 250 + i * 260; T2(n, x, 236, s.dim, 2, s.pal); T2(one(a) + '  >  ' + one(b), x + 52, 236, tone(b - a) || s.l, 2, s.pal); });
      else T2('ONLY THE ' + cname(g.only) + ' CAN WEAR IT', 744, 236, DOWN, 2, s.pal, 'r');
      // every statistic, now and then
      const base = Gear.stats(p, c), then = can ? Gear.stats(p, c, slot, tried) : base;
      T2('STATISTIC', 20, 266, s.gold, 1.5, s.pal); T2('NOW', 258, 266, s.dim, 1.5, s.pal, 'r'); T2('AFTER', 362, 266, s.dim, 1.5, s.pal, 'r');
      [['HEALTH', 'MAX HEALTH'], ['MANA', 'MANA REGEN'], ['DAMAGE', 'DAMAGE'], ['ARMOR', 'LESS HARM'], ['SPEED', 'SPEED'], ['GUARD', 'GUARD'], ['AWAKEN', 'AWAKENING']].forEach(([n, k], i) => {
        const at = base.findIndex(r => r[0] === k), a = base[at][1], b = then[at][1], f = base[at][2], y = 282 + i * 22, col = tone(b - a);
        T2(n, 20, y, col ? s.l : s.dim, 2, s.pal); T2(f(a), 258, y, s.l, 2, s.pal, 'r'); T2(f(b), 362, y, col || s.dim, 2, s.pal, 'r'); rectF(s.d, 20, y + 17, 342, 1);
      });
      // what cannot be counted: abilities gained and lost, and sets
      rectF(s.stone, 376, 264, 2, 170);
      const extra = q => { if (!q) return []; const plain = new Set(Object.entries(q.fx).map(([k, v]) => FXNAME[k](v))); return Equip.lines(q).filter(t => !plain.has(t)); };
      const blocks = [], gain = extra(tried), loss = extra(worn);
      if (can && gain.length) blocks.push(['GAINED', UP, gain]);
      if (can && loss.length) blocks.push(['LOST', DOWN, loss]);
      if (!can && extra(g).length) blocks.push(['IT GIVES', s.gold, extra(g)]);
      const ids = new Set([worn && worn.set, g.set].filter(Boolean));
      for (const id of can ? ids : []) {
        const S = setById(id), a = Equip.worn(m).filter(q => q.set === id).length, b = Equip.worn(m, slot, tried || undefined).filter(q => q.set === id).length;
        blocks.push([S.n, b > a ? UP : b < a ? DOWN : s.gold, [a === b ? b + ' OF 4' : a + ' > ' + b + ' OF 4', (b >= 2 ? 'ON: ' : a >= 2 ? 'LOST: ' : 'AT 2: ') + S.two[2]]]);
      }
      if (!blocks.length) blocks.push(['ABILITIES', s.dim, ['NO ABILITY OR SET CHANGES']]);
      // the largest lettering that holds it all
      const lay = k => blocks.flatMap(([head, col, L]) => [[head, col]].concat(L.flatMap(t => wrap1(t, 360 / k).map(l => [l, s.l]))));
      const k = lay(2).length * 18 <= 168 ? 2 : lay(1.5).length * 14 <= 168 ? 1.5 : 1, step = k === 2 ? 18 : k === 1.5 ? 14 : 10;
      lay(k).slice(0, Math.floor(170 / step)).forEach(([l, col], i) => T2(l, 388, 266 + i * step, col, k, s.pal));
      // the decision
      const money = e.price !== undefined ? 'PRICE ' + e.price + ' GOLD.  YOU HAVE ' + F.bank : 'SELLS FOR ' + Fellow.value(g) + ' GOLD';
      T2(p.fw.run && e.price !== undefined ? 'SHOPS OPEN AFTER THE EXPEDITION' : money, 384, 441, p.fw.run && e.price !== undefined || e.price > F.bank ? DOWN : s.gold, 1.5, s.pal, 'c');
      if (E.focus.startsWith('act:') && acts.length && !acts.some(a => 'act:' + a.id === E.focus)) E.focus = 'act:' + acts[0].id;
      const n = acts.length + 1, w = Math.min(232, Math.floor((736 - (n - 1) * 8) / n)), x0 = 384 - (n * w + (n - 1) * 8) / 2;
      acts.forEach((a, i) => key('act:' + a.id, x0 + i * (w + 8), 458, w, 44, a.t, i === 0 && a.on, () => { if (a.on) a.fn(); else sfx('denied'); }, false, 2));
      key('back', x0 + acts.length * (w + 8), 458, w, 44, 'BACK', false, () => { G_.back(H); });
    }

    // ---------- the little windows ----------
    if (E.pop) {
      ctx.globalAlpha = .9; rectF(s.d, 0, 40, VW, 478); ctx.globalAlpha = 1;
      const P = E.pop;
      if (P.k === 'sort' || P.k === 'show') {
        const list = P.k === 'sort' ? GEARSORT : E.slot ? GEARSHOW.filter(q => q[0] !== 'all') : GEARSHOW, pre = P.k === 'sort' ? 's:' : 'f:', now = P.k === 'sort' ? E.sort : E.show, h = 52 + Math.ceil(list.length / 2) * 56, top = 280 - h / 2;
        panel(134, top, 500, h + 12, s); T2(P.k === 'sort' ? 'SORT BY' : 'SHOW', VW / 2, top + 18, s.gold, 2, s.pal, 'c');
        list.forEach(([id, n], i) => key(pre + id, 150 + (i % 2) * 236, top + 52 + Math.floor(i / 2) * 56, 232, 50, n, now === id, () => { if (P.k === 'sort') E.sort = id; else E.show = id; E.top = 0; G_.close(H); E.focus = 'i:0'; }, true, 2));
      } else if (P.k === 'best') {
        panel(134, 60, 500, 440, s); T2('BEST GEAR FOR THE ' + cname(c), VW / 2, 80, s.gold, 2, s.pal, 'c');
        GEARPLAN.forEach(([id, title, say], i) => {
          const y = 112 + i * 76; widget('o:' + i, 150, y, 468, 68, () => G_.propose(H, p, c, id), true);
          plate(150, y, 468, 68, lit('o:' + i) ? s.l : s.stone, lit('o:' + i) ? s.red : s.lo); T2(title, VW / 2, y + 14, s.l, gearSize(title, 440, 3), s.pal, 'c'); T2(say, VW / 2, y + 46, s.dim, 1.5, s.pal, 'c');
        });
        key('cancel', 284, 434, 200, 44, 'CANCEL', false, () => G_.close(H), true);
      } else {
        const n = P.plan.length, w = n === 1 ? 600 : 250, x0 = VW / 2 - n * w / 2;
        panel(x0 - 4, 44, n * w + 8, 468, s); T2('PROPOSED CHANGES', VW / 2, 60, s.gold, 2, s.pal, 'c');
        P.plan.forEach((q, i) => {
          const x = x0 + i * w, mid = x + w / 2; T2(cname(q.c), mid, 88, s.l, 2, s.pal, 'c');
          [['ATK', 'atk'], ['DEF', 'def']].forEach(([label, id], j) => T2(label + ' ' + one(q.before[id]) + ' > ' + one(q.after[id]), mid, 108 + j * 19, tone(q.after[id] - q.before[id]) || s.dim, 2, s.pal, 'c'));
          if (!q.L.length) T2('NO CHANGE', mid, 200, s.dim, 2, s.pal, 'c');
          q.L.slice(0, 8).forEach((g, j) => {
            const y = 150 + j * 38, old = gearById(q.old[g.slot]), room = w - 24;
            T2(g.slot.toUpperCase(), x + 12, y, s.dim, 1, s.pal);
            name(g.name, x + 12, y + 10, n === 1 ? 300 : room, Equip.rarity(g).c, n === 1 ? 2 : 1.5);
            const was = old ? 'FOR ' + old.name : 'EMPTY BEFORE';
            if (n === 1) name(was, x + 324, y + 13, 264, s.dim, 1.5); else T2(gearCut(was, room), x + 12, y + 25, s.dim, 1, s.pal);
          });
        });
        key('apply', VW / 2 - 204, 458, 200, 44, 'APPLY', true, () => G_.apply(H, p), true);
        key('cancel', VW / 2 + 4, 458, 200, 44, 'CANCEL', false, () => G_.close(H), true);
      }
    }
    if (H.note && performance.now() - H.note.at < 1800) { plate(134, 420, 500, 34, s.gold, s.d); T2(H.note.t, 384, 429, s.gold, gearSize(H.note.t, 476, 2), s.pal, 'c'); }
    if (E.pop || E.view === 'fit') return 'A: SELECT   B: BACK';
    if (E.view === 'over') return 'A: SELECT   L1/R1: WARRIOR   B: BACK';
    return 'A: ' + (/^i:/.test(E.focus) ? 'INSPECT' : 'SELECT') + '   X: SOURCE   Y: SORT   L1/R1: WARRIOR   B: BACK';
  }
};
