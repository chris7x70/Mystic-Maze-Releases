'use strict';
// One offline Quest boss receipt per saved stage, regardless of who lands the last blow.
const BossLoot = {
  rates: [.30,.15,.05,.01,.001],
  // Missing locked tiers are NOT reallocated to other rarities.
  roll(r,exp,streak) {
    if(exp>=5 && streak.ancient>=59) return 6;
    if(exp>=3 && streak.high>=24) return 5;
    let tier=-1;
    if(r<.001) tier=exp>=5?6:-1;
    else if(r<.011) tier=exp>=3?5:-1;
    else if(r<.061) tier=4;
    else if(r<.211) tier=3;
    else if(r<.511) tier=2;
    return tier<0 && streak.dry>=7?2:tier;
  },
  context(e) {
    if(!e?.boss || e.decoy || e.quick || !G || G.over || G.lab || G.auto || G.adv || G.online || G.tv || G.bossFight) return null;
    if(typeof LAN!=='undefined' && (LAN.G===G || LAN.quest))return null;
    const p=Expedition.hero,F=p?.fw,R=F?.run,S=R?.route?.[R.stage],world=e.boss-1;
    if(!S || S.world!==world || G.worldIdx!==world || S.seed!==G.seed || !['siege','portals','boss'].includes(S.type))return null;
    if(!G.stage && !(G.champ && R.champ && G.mode==='siege'))return null;
    if(G.stage && (G.stage.seed!==S.seed||G.stage.type!==S.type))return null;
    if(S.type!=='boss' && !(G.siege?.born && G.siege.act===3))return null;
    if(e.id!==BOSSES[world]?.id)return null;
    return {p,F,R,S,world};
  },
  // Accumulate real applied damage, not intended damage or final-hit ownership.
  hit(e,owner,got) {
    if(!e.boss || !owner?.isPlayer || !Number.isFinite(got) || got<=0)return;
    const mine=G.stage?owner.team===0:owner.id===0;
    if(!mine)return;
    e.hoardParty=(e.hoardParty||0)+got;
    if(!owner.ai)e.hoardHuman=(e.hoardHuman||0)+got;
  },
  fallen(e) {
    const c=this.context(e); if(!c)return null;
    const {p,F,R,world,S}=c;
    if((e.hoardHuman||0)<e.maxhp*.10 || (e.hoardParty||0)<e.maxhp*.35)return null;
    const B=R.bossReceipts||(R.bossReceipts={}),key=R.stage+':'+S.seed+':'+world;
    if(B[key])return null;
    const h=F.bossHoard||(F.bossHoard={materials:{},finds:{},kills:{},streak:{dry:0,high:0,ancient:0}});
    const Q=BossGear.worlds[world],r=new RNG(parseInt(SaveManager._hash(p.id+':boss-hoard:'+F.exp+':'+key),36)>>>0);
    const rank=this.roll(r.next(),F.exp,h.streak);
    let g=null;
    if(rank>=2){
      const q=Q.items[rank-2],id=['u',q.id,Math.max(1,Math.min(100,Equip.level(p)|0)),r.int(1,2e9).toString(36)].join('.');
      g=gearById(id); if(!g)return null;
      F.inv.push(id);h.finds[q.id]=(h.finds[q.id]||0)+1;if(g.tier>=5)F.total.legend++;
    }
    h.materials[world]=(h.materials[world]||0)+1;h.kills[world]=(h.kills[world]||0)+1;
    h.streak.dry=rank>=2?0:h.streak.dry+1;
    if(F.exp>=3)h.streak.high=rank>=5?0:h.streak.high+1;
    if(F.exp>=5)h.streak.ancient=rank===6?0:h.streak.ancient+1;
    B[key]={rank,world}; SaveManager.save();
    floatText(e.x,e.y-30,Q.material.toUpperCase(),2);
    if(g){floatText(e.x,e.y-48,g.name,2);announce(g.name+' - BANKED AT THE KEEP',3);sfx('secret');}
    return {material:Q.material,gear:g,rank};
  }
};
