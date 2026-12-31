'use strict';
// Exclusive monster loot. Never enters NAMED, merchants or ordinary chest selection.
const MonsterGear = (() => {
  const family = Object.create(null), chase = Object.create(null), apex = Object.create(null), by = Object.create(null), from = Object.create(null);
  // N_ accepts the existing capped lasting modifiers and combat hooks.
  function add(pool, source, name, slot, rank, st, K, txt, fx) {
    const id = (pool === family ? 'beast_' : pool === apex ? 'apex_' : 'hoard_') + source;
    const g = N_(id, name, slot, rank, 'FOUND ONLY IN A MONSTER HOARD', st, K || [], txt || [], undefined, fx);
    pool[source] = g; by[id] = g;
  }
  const F = (source, name, slot, rank, st, K, txt, fx) => add(family, source, name, slot, rank, st, K, txt, fx);
  const H = (n, name, slot, st, K, txt, fx) => add(chase, 'wild' + String(n).padStart(2,'0'), name, slot, [34,36,37,38,39,40].includes(n) ? 5 : 4, st, K, txt, fx);
  // Ordinary families: rare (2), epic (3), legendary (4).
  F('bat','NIGHTWING HOOD','helmet',2,{res:.07},[['dodge','',.03]]);
  F('skeleton','MARROW EDGE','weapon',2,{dmg:.05},[['dmg','blow',{v:.12,when:'undead'}]]);
  F('wolf','MOONFANG BOOTS','boots',2,{speed:.05},[['stride','hit',.08]],['MOVE 8% FASTER FOR 2 SEC AFTER A HIT']);
  F('mummy','PHARAOH WRAPS','gloves',2,{guard:10,res:.06},[['draw','attack',.05]]);
  F('dragon','DRAGONHEART SCALE','armor',4,{dr:.07,env:.18},[['burnaura','',5]],['FOES BESIDE YOU BURN FOR 5 A SECOND']);
  F('ghost','WRAITHVEIL','amulet',2,{res:.09},[['dodge','',.025]]);
  F('spider','SILK THREAD RING','ring',2,{chest:.08},[['dot','normal',2]],['QUICK BLOWS POISON FOR 2 A SECOND']);
  F('gremlin','THIEFS BUTTON','relic',2,{chest:.12},[['gold','',2]]);
  F('snake','VIPER FANG','weapon',2,{dmg:.04},[['dot','normal',2]],['QUICK BLOWS POISON FOR 2 A SECOND']);
  F('zombie','DEAD MANS COAT','armor',2,{hp:12,dr:.03},[]);
  F('blob','OOZE CHARM','amulet',2,{res:.1,regen:.35},[]);
  F('yeti','WHITECLAW MITTS','gloves',3,{guard:12},[['dmg','all',{v:.1,when:'held'}]]);
  F('gargoyle','STONEWING HELM','helmet',3,{dr:.04},[],[],{steady:.25});
  F('vampire','NIGHTBLOOD SIGNET','ring',3,{life:1.8},[['kill','',{mana:3}]],['A KILL GIVES 3 MANA']);
  F('imp','EMBER IMP TOKEN','relic',2,{env:.1},[['dmg','spell',.06]]);
  F('goblin','PILFERERS POUCH','relic',2,{chest:.1},[['gift','',.2]],['20% CHANCE OF A HEART IN A CHEST']);
  F('troll','TROLLHIDE MAIL','armor',3,{hp:16,dr:.045},[['wind','',12]],['HEALS 12 BELOW 35%, EVERY 30 SEC']);
  F('minotaur','HORN OF THE LABYRINTH','weapon',3,{dmg:.07},[['dmg','charged',.08]]);
  F('rat','RAT KINGS TOOTH','ring',2,{speed:.02},[['crit','all',.035]]);
  F('scorpion','VENOMTAIL BRACERS','gloves',3,{res:.09},[['dmg','all',{v:.12,when:'sick'}]]);
  F('warlock','WARLOCKS SEAL','ring',3,{regen:.55},[['cheap','spell',.08]]);
  F('serpent','TIDEWALKER BOOTS','boots',3,{speed:.036,env:.15},[],[],{steady:.18});
  F('golem','OBSIDIAN PLATE','armor',3,{dr:.06,guard:16},[['thorns','',4]]);
  F('reaper','REAPERS SAND','relic',4,{aw:2},[nth(7,'drink',{hp:5},'blow')],['EVERY 7TH WEAPON HIT DRINKS 5 HEALTH']);
  // The natives of the first three worlds
  F('magmacrawler','CINDER CARAPACE','armor',2,{dr:.03,env:.15},[]);
  F('hellhound','HELLHOUND COLLAR','amulet',3,{speed:.03,env:.1},[['dmg','charged',.06]]);
  F('frostwraith','RIMEGLASS RING','ring',3,{res:.1},[['cheap','spell',.07]]);
  F('crystalbeetle','FACETED HELM','helmet',2,{guard:12,dr:.02},[]);
  F('treant','HEARTWOOD MANTLE','armor',3,{hp:18,regen:.4},[]);
  F('bloodcrow','CROWFEATHER CHARM','relic',2,{speed:.03},[['gold','',2]]);
  F('cryptcrawler','GRAVEDIGGERS MITTS','gloves',2,{guard:10,res:.05},[]);
  F('bonehound','BONE WHISTLE','relic',2,{speed:.03},[['crit','all',.03]]);
  F('giantcrab','CRABSHELL MAIL','armor',3,{guard:16,dr:.03},[]);
  F('corsair','CORSAIRS EARRING','ring',3,{chest:.1},[['gold','',2]]);
  F('giantscarab','SCARAB BROOCH','amulet',2,{res:.08,chest:.05},[]);
  F('jackal','JACKAL MASK','helmet',3,{dr:.04,env:.1},[]);
  // A second, much scarcer piece from each of the 42 hidden encounters.
  H(1,'THE KILN HEART','relic',{env:.16},[['burnaura','',6]],['FOES BESIDE YOU BURN FOR 6 A SECOND']);
  H(2,'THE BRASS WIND','amulet',{guard:18},[['dmg','charged',.12]]);
  H(3,'THE UNREFLECTED GLASS','relic',{speed:.035},[nth(6,'twin',{part:.3},'blow')],['EVERY 6TH WEAPON HIT STRIKES AGAIN, 30%']);
  H(4,'CATHEDRAL PRISM','ring',{res:.1},[nth(6,'chain',{count:2,part:.35})],['EVERY 6TH HIT LEAPS TO 2 FOES, 35%']);
  H(5,'GALLOWS SEED','relic',{hp:12},[nth(6,'root',{rad:2,t:.8})],['EVERY 6TH HIT ROOTS FOES WITHIN 2 TILES FOR .8 SEC']);
  H(6,'FALLOW ANTLER','helmet',{speed:.04},[['rally','',.06]],['NEARBY COMPANIONS DEAL 6% MORE']);
  H(7,'COFFIN NAIL','weapon',{dmg:.09},[['dmg','all',{v:.15,when:'undead'}]]);
  H(8,'THE NINTH SKULL','relic',{life:2},[['ferry','all',{n:1,part:.35}]],['A KILL SENDS A SPIRIT TO ANOTHER FOE, 35%']);
  H(9,'ANCHOR OF THE LOST','weapon',{dmg:.08},[nth(5,'crack',{r:4,part:.35},'blow')],['EVERY 5TH WEAPON HIT CRACKS 4 TILES, 35%']);
  H(10,'SAINTS MATCH','gloves',{uses:4},[['killburst','all',{rad:2,part:.35,w:'fire'}]],['A KILL BURSTS INTO FIRE, 35%']);
  H(11,'SCARAB DIADEM','helmet',{guard:16},[['gold','',3]]);
  H(12,'SANDS OF NOON','relic',{hp:-8},[['draw','attack',.15],['cd','all',.08]]);
  H(13,'THE BRASS DRILL','weapon',{dmg:.08},[['dmg','charged',.15]]);
  H(14,'UNSPENT SOVEREIGN','relic',{chest:.15},[['jackpot','',.07]],['7% OF KILLS DROP A GEM']);
  H(15,'WYRMHEART CIRCLET','helmet',{regen:.7,env:.11},[['dmg','spell',.08]]);
  H(16,'EGG OF THE FIRST SKY','amulet',{speed:.045},[['dodge','',.04]]);
  H(17,'THE SUNKEN CHIME','relic',{res:.16},[['sentry','',{every:6,d:12,w:'bolt'}]],['A SPARK STRIKES A FOE FOR 12 EVERY 6 SEC']);
  H(18,'REED QUEENS PIN','weapon',{dmg:.07},[['dmg','all',{v:.15,when:'far'}]]);
  H(19,'THE LAST DANCE','boots',{speed:.05},[['afterguard','',{haste:2}]],['DEFENDING MAKES YOU FAST FOR 2 SEC']);
  H(20,'THIRTEENTH GOBLET','relic',{life:2.2},[nth(6,'drink',{hp:5},'blow')],['EVERY 6TH WEAPON HIT DRINKS 5 HEALTH']);
  H(21,'LIGHT THAT HUNGERS','amulet',{regen:.55},[['dmg','all',{v:.15,when:'weak'}]]);
  H(22,'ABYSSAL PEARL PLATE','armor',{dr:.065},[],[],{reflect:.32});
  H(23,'THE UNWRITTEN SPELL','ring',{regen:.5},[['free','spell',.12]],['12% CHANCE MAGIC COSTS NO MANA']);
  H(24,'BOOK OF BROKEN OATHS','relic',{hp:12},[['dmg','all',{v:.14,when:'hurt'}]]);
  H(25,'GATEKEEPERS HINGE','gloves',{guard:15},[['cd','blow',.12]]);
  H(26,'THE FINAL VERDICT','armor',{dr:.07,guard:15},[['burstout','',{d:20,rad:2,w:'quake'}]],['LOWERING A STRUCK GUARD DEALS 20 WITHIN 2 TILES']);
  H(27,'THE MOON SPINDLE','gloves',{res:.12},[['dot','normal',4]],['QUICK BLOWS POISON FOR 4 A SECOND']);
  H(28,'LISTENING SILK','armor',{dr:.045,res:.1},[],[],{steady:.22});
  H(29,'THE BLACK SUNSTONE','relic',{regen:.8},[['dmg','spell',{v:.15,when:'mana'}]]);
  H(30,'ASTRAL COMPASS','amulet',{speed:.035},[nth(7,'cross',{r:3,part:.3})],['EVERY 7TH HIT SPLITS INTO FOUR RAYS, 30%']);
  H(31,'IVORY GRIN','helmet',{chest:.1},[['crit','all',.075]]);
  H(32,'LAST CAROUSEL SPUR','boots',{speed:.06},[['stride','hit',.12]],['MOVE 12% FASTER FOR 2 SEC AFTER A HIT']);
  H(33,'THE EMPTY GAUNTLET','gloves',{dmg:.045},[['manahit','blow',2]]);
  H(34,'THE CROWN OF NOTHING','relic',{hp:-15,dmg:.15},[['cd','all',.12],['noheart','',1]],['12% SHORTER REST; HEARTS NO LONGER HEAL YOU, ONLY COMPANIONS']);
  H(35,'THE FROZEN PULSE','armor',{res:.18,dr:.05},[['shatter','all',{rad:2,part:.3}]],['HITTING SLOWED OR FROZEN FOES SHATTERS ICE, 30%']);
  H(36,'THE BELL THAT ENDS TIME','weapon',{dmg:.1},[nth(4,'ring',{rad:3,part:.45},'blow')],['EVERY 4TH WEAPON HIT SWEEPS 3 TILES, 45%']);
  H(37,'THE HOLLOW FORGE','gloves',{guard:16,uses:6},[['draw','attack',.14],['manahit','blow',1]]);
  H(38,'FLAG OF THE DROWNED','relic',{hp:16},[nth(5,'shot',{r:7,part:.45,kind:'cannon'},'blow')],['EVERY 5TH WEAPON HIT FIRES A CANNONBALL, 45%']);
  H(39,'THE TITANS FURNACE','relic',{env:.22},[['killburst','all',{rad:3,part:.42,w:'fire'}]],['A KILL BURSTS INTO FIRE, 42% WITHIN 3 TILES']);
  H(40,'THE HEART OF THE GROVE','amulet',{hp:20},[nth(5,'heal',{hp:8})],['EVERY 5TH HIT HEALS YOU AND NEARBY COMPANIONS 8']);
  H(41,'THE GLASS EYE','ring',{res:.09},[['crit','all',.08]]);
  H(42,'THE TRUE VEIN','relic',{chest:.12},[['gold','',4]]);
  // Six pieces that only a veteran or master of its kind carries. from: the lowest level that can drop it
  const A = (source, lv, name, slot, rank, st, K, txt) => { from[source] = lv; add(apex, source, name, slot, rank, st, K, txt); };
  A('bat',5,'BLOODFANG PENDANT','amulet',3,{res:.06},[['kill','',{mana:4}]],['A KILL GIVES 4 MANA']);
  A('wolf',4,'ALPHAS TREADS','boots',3,{speed:.045},[['kill','',{haste:2}]],['A KILL MAKES YOU FAST FOR 2 SEC']);
  A('skeleton',5,'BONEGUARD AEGIS','armor',3,{guard:18,dr:.03},[['bane','',{v:.18}]],['BLOWS FROM THE UNDEAD HURT 18% LESS']);
  A('dragon',5,'CATACLYSM PLATE','armor',4,{dr:.06,env:.3},[['thorns','',7]],['FOES WHO STRIKE YOU TAKE 7']);
  A('reaper',5,'SOULHARVESTER','weapon',4,{dmg:.1},[['kill','',{mana:6}]],['A KILL GIVES 6 MANA']);
  A('golem',5,'TITANS GAUNTLETS','gloves',3,{guard:10},[['dmg','charged',{v:.18,when:'armored'}]],['+18% CHARGED DAMAGE TO ARMORED FOES']);
  EXTRA_NAMED.push(...Object.values(by));   // so the vault, the Keep and old saves know them by name
  return { family, chase, apex, from, byId:id=>by[id], all:()=>Object.values(by) };
})();
