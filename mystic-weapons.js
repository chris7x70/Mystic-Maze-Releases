'use strict';
// Integration-ready content and pure balance rules. Does not register in the live weapon pool.
// Every entry is a temporary universal alternate weapon, never permanent equipment.
// Beat syntax matches Maximum.extend / ultStage in 9.40. The adapter must enforce the caps below.
const WorldMystics = (() => {
  const rows = [
    // world, label, shape, tap damage, reach, cooldown, projectile, charge, mana, cap, cinematic beats
    ['Hellforged Maul','cleave',30,2,.85,'rock','FURNACE OF THE DAMNED',40,200,[['ring',.25,2,.45,{up:'rock',kb:1}],['cross',.65,5,'lava',.40,{fire:1}],['rain',.9,1.55,7,'meteor',.35,{rad_:1,fire:1}]],'Hammer stamps a burning rune; four magma fissures and falling embers.'],
    ['Glacier Lance','proj',22,8,.65,'ice','THE LONG WINTER',42,192,[['line',.25,8,'ice',.55,{st:{freeze:.6}}],['ring',.65,3,.35,{up:'ice',st:{chill:1.2}}],['fan',1.0,'ice',5,.35]],'A crystalline spear drives forward; jagged pillars and a shattering crown.'],
    ['Elderwood Glaive','cleave',26,2,.65,'thorn','FOREST UNBOUND',38,192,[['ring',.3,3,.35,{up:'root',st:{root:.6},kb:0}],['cross',.7,5,'thorn',.45],['volley',1.1,'thorn',.35]],'Roots outline the floor; branches coil into a ring and thorns fly out.'],
    ['Gravebell Scythe','cleave',28,2,.75,'soul','TOLL OF THE DEAD',42,200,[['ring',.25,2,.4,{up:'hand'}],['seek',.65,'skull',6,.4],['cross',1.05,5,'soul',.35]],'A spectral bell tolls; hands rise and skulls travel down corridors.'],
    ['Blackwake Cannon','proj',34,7,1.0,'cannon','THE BLACK BROADSIDE',45,210,[['fan',.3,'cannon',3,.45,{rad:1,brk:2}],['volley',.75,'cannon',.4,{rad:1,turn:22}],['ring',1.25,2,.35,{up:'rock'}]],'A ghost gun deck fires, then cannonballs explode in a compass rose.'],
    ['Scarab Scepter','proj',23,7,.7,'light','SANDS OF ETERNITY',40,190,[['cross',.25,5,'light',.4],['pound',.6,5,'star',.45,{rad_:1}],['volley',1.05,'thorn',.35]],'A scarab seal opens and sand-gold rays march down the hallway.'],
    ['King Understone Pick','cleave',32,2,.9,'rock','THE GREAT CAVE-IN',40,205,[['front',.25,3,.45,{up:'rock',brk:2}],['pound',.55,5,'rock',.4,{rad_:1,brk:2}],['ring',1.1,3,.4,{up:'rock'}]],'A pick stamps the tile; glowing fractures and falling rubble, no structural collapse.'],
    ['Wyrmfang Blade','cleave',30,2,.75,'blade','DRAGONFALL',45,210,[['front',.25,3,.45,{up:'blade'}],['fan',.65,'ball',5,.4,{fire:1}],['rain',.95,1.65,7,'meteor',.35,{rad_:1,fire:1}]],'A giant pixel-dragon silhouette breathes flame, then scales fall like meteors.'],
    ['Bogheart Cauldron','throw',28,4,.85,'flask','THE GREEN DELUGE',40,192,[['pound',.25,4,'flask',.4,{rad_:1}],['ring',.7,3,.4,{up:'root',st:{chill:1}}],['rain',.95,1.5,6,'flask',.35,{rad_:1}]],'Bubbling cauldron spills luminous green droplets in staggered bursts.'],
    ['Crimson Fang Rapier','melee',25,2,.5,'blade','MIDNIGHT MASQUERADE',40,195,[['front',.25,3,.4,{up:'blade'}],['copies',.65,5,.45],['ring',1.1,2,.35]],'Bat silhouettes swarm while mirror afterimages slash the marked tiles.'],
    ['Abyssal Trident','proj',26,7,.75,'bolt','THE DROWNED TIDE',42,200,[['line',.25,7,'light',.45,{kb:1}],['cross',.65,5,'ice',.4],['ring',1.05,3,.4,{up:'ice'}]],'A tide crest sweeps forward and a whirlpool flashes at the caster.'],
    ['Astral Astrolabe','proj',21,7,.55,'ball','ORBITAL CONVERGENCE',45,200,[['volley',.25,'ball',.35],['cross',.65,6,'bolt',.4],['rain',.95,1.55,7,'star',.45,{rad_:1}]],'An eight-point star map rotates before comets rain into warning tiles.'],
    ['Citadel Siege Hammer','cleave',31,2,.85,'rock','IRON THUNDER',40,205,[['ring',.25,2,.45,{up:'rock',brk:2}],['cross',.65,5,'rock',.4,{brk:2}],['volley',1.1,'axe',.35]],'An anvil silhouette strikes and giant weapon silhouettes spin outward.'],
    ['Widowmaker Needles','proj',18,6,.4,'knife','THE WIDOWS WEB',38,190,[['ring',.25,2,.3,{st:{root:.6},kb:0}],['fan',.65,'knife',7,.45],['volley',1.05,'knife',.4,{turn:22}]],'A web pattern spreads, then needle sprites burst along its spokes.'],
    ['Seraphs Halo','burst',25,2,.7,'light','HEAVENS ARRAY',45,200,[['ring',.25,2,.4,{up:'light'}],['cross',.65,6,'light',.45],['rain',.95,1.55,6,'star',.35,{rad_:1}]],'Six angular wings open; a gold halo falls into four glowing beams.'],
    ['Jesters Wildfire Wand','throw',26,4,.65,'ball','THE FINAL ACT',40,195,[['nova',.35,3,.45],['pound',.75,4,'flask',.35,{rad_:1}],['volley',1.2,'ball',.35,{turn:22}]],'A striped curtain flickers; magic boxes burst into fireworks and bouncing stars.'],
    ['Null Crown','burst',28,2,.8,'soul','THE END OF LIGHT',45,210,[['ring',.3,2,.4,{kb:0}],['cross',.7,6,'soul',.45],['ring',1.15,3,.35,{up:'star'}]],'A negative-space eclipse swallows the center; violet cracks and a closing shockwave.']
  ];
  const entries = rows.map(([name,geometry,tap,range,cooldown,kind,special,mana,monsterCap,beats,visual],world)=>({
    id:'mystic_'+String(world).padStart(2,'0'),world,name,geometry,tap,range,cooldown,kind,special,mana,monsterCap,beats,visual,
    uses:6, tapUses:1, chargeUses:3, chargeTime:1.35, recovery:1.05, rivalCap:54, rivalTap:Math.min(24,Math.round(tap*.72))
  }));
  // 20% of eligible stages; only one manifestation and no ordinary ammo/refills. Seeded once by the host.
  const eligible = (mode,time,duration,act) => !['survival','hunt','last','bossFight'].includes(mode) && ['key','rush','jail','relic','siege'].includes(mode) && time>=Math.min(55,duration*.24) && duration-time>=40 && (mode!=='siege'||act===2);
  const ticket = roll => roll >= 0 && roll < .20;
  const canCharge = (w,p) => !!w && p.alive && !p.aw && !p.frozen && !p.root && !p.blocking && p.uses>=w.chargeUses && p.mana>=w.mana && p.cd<=0;
  // Six uses overall; 0/1/2/3/4/5 enhancement ranks up to +20% monster-only, capped per activation.
  const cap = (w,rank) => [Math.min(220,Math.round(w.monsterCap*(1+Math.max(0,Math.min(5,rank))*.04))),w.rivalCap];
  return {entries,byId:id=>entries.find(w=>w.id===id),forWorld:i=>entries[i],eligible,ticket,canCharge,cap};
})();
if(typeof module!=='undefined')module.exports=WorldMystics;
