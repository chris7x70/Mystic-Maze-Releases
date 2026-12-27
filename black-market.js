'use strict';
// Per-campaign rotating stock. Ordinary loot remains entirely separate.
const BlackMarket = {
  seed(p, tag) { return parseInt(SaveManager._hash(p.id + ':' + tag), 36) >>> 0; },
  shuffle(L, r) { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = r.int(0, i); [L[i], L[j]] = [L[j], L[i]]; } return L; },
  generate(p, exp, lv) {
    const n = exp - 2, r = new RNG(this.seed(p, 'market:' + exp)), tail = () => r.int(1, 2e9).toString(36);
    const names = this.shuffle(MARKET_NAMED, new RNG(this.seed(p, 'market-names')));
    const sets = this.shuffle(SETS.flatMap(s => s.slots.map(slot => [s.id, slot])), new RNG(this.seed(p, 'market-sets')));
    const ids = [];
    for (let i = 0; i < 3; i++) ids.push('u.' + names[(n * 3 + i) % names.length].id + '.' + lv + '.' + tail());
    for (let i = 0; i < 2; i++) ids.push('s.' + sets[(n * 2 + i) % sets.length].join('.') + '.' + lv + '.' + tail());
    const slot = r.pick(SLOTS); ids.push('r.' + slot + '.' + r.int(0, BASES[slot].length - 1) + '.3.' + lv + '.' + tail());
    return ids;
  },
  ensure(p) {
    if (!p || !p.fw || p.fw.run || p.fw.exp < 2) return null;
    const F = p.fw, exp = F.exp, m = F.market;
    if (m && m.exp === exp && Number.isInteger(m.lv) && m.lv >= 1 && m.lv <= 100 && Array.isArray(m.sold)) return m;
    F.market = { exp, lv: Math.max(1, Math.min(100, Equip.level(p) | 0)), sold: [] };
    SaveManager.save(); return F.market;
  },
  stock(p) {
    const m = this.ensure(p); if (!m) return [];
    return this.generate(p, m.exp, m.lv).map((id, i) => ({ id, g: gearById(id), kind: i < 3 ? 'Exclusive' : i < 5 ? 'Set piece' : 'Epic', sold: m.sold.includes(id) }));
  },
  count(p) { return MARKET_NAMED.filter(q => (p.fw.marketFinds || []).includes(q.id)).length; },
  buy(p, id) {
    const F = p.fw, row = this.stock(p).find(r => r.id === id);
    if (!row || row.sold || !Number.isFinite(F.bank) || F.bank < row.g.price) return false;
    const before = { bank: F.bank, finds: F.marketFinds, legend: F.total.legend };
    F.bank -= row.g.price; F.inv.push(id); F.market.sold.push(id);
    if (row.g.tier >= 5) F.total.legend++;
    const name = id.split('.')[1]; if (row.kind === 'Exclusive' && !(F.marketFinds || []).includes(name)) F.marketFinds = (F.marketFinds || []).concat(name);
    if (SaveManager.save()) return true;
    // TMP is already a durable, checksummed save if only the main write failed.
    try {
      const d = SaveManager._parse(localStorage.getItem(SaveManager.TMP)), q = d && d.slots.find(q => q && q.id === p.id);
      if (d && d.rev === SaveManager.data.rev && q && q.fw && q.fw.market.sold.includes(id)) return true;
    } catch (_) {}
    F.bank = before.bank; F.inv.pop(); F.market.sold.pop(); F.total.legend = before.legend; F.marketFinds = before.finds; return false;
  }
};
