'use strict';
// Permanent discoveries independent of match score, temporary pickups and Mystic capture.
const MonsterLoot = {
  // Family tier comes from the base monster, not an elite's inflated tier.
  BASE: [0,.006,.008,.010,.015,.022],
  CAP: 2,
  odds(e) { return Math.min(.04, (this.BASE[BEST[e.id]?.tier] || 0) * (e.guardian ? 2.5 : e.elite ? 2 : 1) * (e.lv ? SMART.drop[e.lv] : 1)); },
  chaseOdds(id) { return RARE[id]?.apex ? .25 : .15; },
  rng(p, tag) { return new RNG(parseInt(SaveManager._hash(p.id + ':monsterloot:' + tag),36) >>> 0); },
  allowed() {
    if (typeof Expedition === 'undefined' || !Expedition.hero || !G.stage || G.over || G.adv || G.lab || G.auto || G.tv || G.online || G.brk?.practice) return false;
    if (typeof LAN !== 'undefined' && (LAN.G === G || LAN.quest)) return false;
    const p = Expedition.hero, R = p.fw?.run, s = R?.route?.[R.stage];
    return !!(s && s.seed === G.stage.seed && s.type === G.stage.type && s.world === G.stage.world);
  },
  eligible(e, owner) {
    return !!(e && MonsterGear.family[e.id] && owner?.isPlayer && owner.team === 0 && !owner.ai
      && !e.rare && !e.summoned && !e.minion && !e.decoy && !e.portal && !e.boss && !e.altar
      && e.my === undefined && !(e.lord >= 0) && e.vg === undefined && !e.turnBy);
  },
  record(p, q, r) {
    const F = p.fw, lv = Math.max(1,Math.min(100,Equip.level(p)|0));
    const id = ['u',q.id,lv,r.int(1,2e9).toString(36)].join('.'), g = gearById(id);
    if (!g) return null;
    F.inv.push(id); if (g.tier >= 5) F.total.legend++;
    const B = F.monsterFinds || (F.monsterFinds = {});
    B[q.id] = (B[q.id] || 0) + 1; return g;
  },
  // Called once from actual death path. Each family has a deterministic sequence per stage.
  // Stage awards survive defeat, but reloading cannot award the same family again.
  fallen(e, owner) {
    if (!this.allowed() || !this.eligible(e,owner)) return null;
    const p = Expedition.hero, R = p.fw.run, s = G.stage, tag = p.fw.exp + ':' + R.stage + ':' + s.seed + ':' + s.world;
    const B = R.monsterLoot || (R.monsterLoot = {});
    const L = B[tag] || (B[tag] = []);
    if (L.length >= this.CAP || L.includes(e.id)) return null;
    const n = G.monsterLootRolls || (G.monsterLootRolls = {});
    const k = n[e.id] = (n[e.id] || 0)+1, r = this.rng(p,tag+':'+e.id+':'+k);
    if (!r.chance(this.odds(e))) return null;
    const g = this.record(p,MonsterGear.family[e.id],r); if (!g) return null;
    L.push(e.id); SaveManager.save();
    sfx('secret'); floatText(e.x,e.y-22,g.name,2); announce(g.name+' IS SAFE AT THE KEEP',3);
    return g;
  },
  // Existing rare award owns the receipt and save. Do not grant any new chase item
  // through the forced encounter developer tool.
  rare(p,id,receipt,forced) {
    if (forced || !MonsterGear.chase[id] || !this.allowed()) return null;
    const r = this.rng(p,'rare:'+receipt);
    return r.chance(this.chaseOdds(id)) ? this.record(p,MonsterGear.chase[id],r) : null;
  },
  discovered() {
    const items = {};
    for (const p of SaveManager.data.slots) if (p?.fw) {
      const F = p.fw;
      for (const [id,n] of Object.entries(F.monsterFinds || {})) if (MonsterGear.byId(id) && Number.isFinite(n) && n>0) items[id] = (items[id]||0)+n;
      // Show legitimately owned gear from older/imported saves even without a discovery log.
      const owned = F.inv.concat(Object.values(F.roster).flatMap(m=>Object.values(m.gear||{})));
      for (const item of owned) { const id = typeof item==='string' && item.split('.')[1]; if (MonsterGear.byId(id) && !items[id]) items[id]=1; }
    }
    return Object.entries(items).map(([id,n])=>({q:MonsterGear.byId(id),n})).sort((a,b)=>b.q.rar-a.q.rar || a.q.n.localeCompare(b.q.n));
  },
  source(q) { const [kind,id] = q.id.split('_'); return kind==='beast' ? BEST[id].name : RARE[id].name; }
};
