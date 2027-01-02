'use strict';
// ===== The Strategy Guide (wiki.html): chapters for a phone, built from the game's own tables =====
// Numbers and names come from the game files, so they stay true by themselves. Only the advice is written here.
(() => {
  const page = document.getElementById('page');
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const nice = s => String(s).toLowerCase().replace(/(^|[\s(-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Ii|Iii|Iv|Vi)\b/g, m => m.toUpperCase());
  const say = s => { const t = String(s || '').toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };
  const pct = v => Math.round(v * 100) + '%';
  const tiles = n => n + (n > 1 ? ' tiles' : ' tile');
  const gold = ['#140a0c', '#8a5a2a', '#ffcf5a'];
  const ICONS = { pal: ['#140a0c', '#c2502e', '#ffe0a8'], d: '#140a0c', m: '#c2502e', l: '#ffe0a8', bg: '#1c0b0e', lo: '#2a1013', stone: '#4a2024', hi: '#8a3a30', gold: '#ffcf5a', dim: '#a88a70', red: '#e8504a' };

  // ---------- pictures: the game's own sprites, drawn after the page is on screen ----------
  let art = [];
  const pic = (draw, size = 48) => { art.push(draw); return '<canvas width="' + size + '" height="' + size + '" data-art="' + (art.length - 1) + '"></canvas>'; };
  const blit = img => (g, n) => g.drawImage(img, 0, 0, n, n);
  const hero = (cls, size, cos = 0) => pic((g, n) => blit(Spr.get('warrior', [gold[0], PCOL[cls % 4], '#f4e3c4'], { cls, cos, dir: 2, frame: 0 }))(g, n), size);
  const beast = (id, world = 0, size) => pic((g, n) => blit(Spr.get('m_' + id, WORLDS[world].pal, { f: 0 }))(g, n), size);
  const lord = (w, size) => pic((g, n) => blit(bossSprite(w, WORLDS[w].pal))(g, n), size);
  const paint = () => document.querySelectorAll('canvas[data-art]').forEach(c => { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; try { art[+c.dataset.art](g, c.width); } catch (e) { c.style.display = 'none'; } });

  // ---------- small builders ----------
  const card = (h, cls) => '<div class="card' + (cls ? ' ' + cls : '') + '">' + h + '</div>';
  const tip = h => card('<b class="gold">STRATEGY</b><br>' + h, 'tip');
  const stats = list => '<dl>' + list.filter(x => x && x[1] !== undefined && x[1] !== '').map(([k, v]) => '<div><dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd></div>').join('') + '</dl>';
  const tile = (href, top, name, note) => '<a class="tile" href="#' + href + '">' + (top || '') + esc(name) + (note ? '<small>' + esc(note) + '</small>' : '') + '</a>';
  const grid = h => '<div class="grid">' + h + '</div>';
  const list = a => '<ul>' + a.map(x => '<li>' + x + '</li>').join('') + '</ul>';
  const fold = (title, body, open) => '<details' + (open ? ' open' : '') + '><summary>' + title + '</summary><div>' + body + '</div></details>';
  const h2 = (t, id) => '<h2' + (id ? ' id="' + id + '"' : '') + '>' + esc(t) + '</h2>';
  const jump = pairs => '<div class="jump">' + pairs.map(([id, t]) => '<button data-jump="' + id + '">' + esc(t) + '</button>').join('') + '</div>';
  const table = (head, rows) => '<table><tr>' + head.map(x => '<th>' + esc(x) + '</th>').join('') + '</tr>' + rows.map(r => '<tr>' + r.map(x => '<td>' + esc(x) + '</td>').join('') + '</tr>').join('') + '</table>';
  const worldsOf = id => WORLDS.map((w, i) => ({ w, i })).filter(({ i }) => WPOP[i].p.concat(WPOP[i].e, WPOP[i].b || []).includes(id));

  // ---------- gear, shown the same way everywhere ----------
  const STAT = { dmg: ['damage', 1], dr: ['less harm', 1], speed: ['speed', 1], res: ['shorter poison, ice and roots', 1], env: ['less trap and fire harm', 1], guard: ['guard', 0], hp: ['health', 0], life: ['health per kill', 0], regen: ['mana per second', 0], chest: ['faster chests', 1], aw: ['seconds awakened', 0], uses: ['% more weapon uses', 0] };
  const strengths = st => Object.entries(st || {}).map(([k, v]) => { const s = STAT[k]; if (!s) return k + ' ' + v; return (v < 0 ? '' : '+') + (s[1] ? pct(v) : v) + (s[0].startsWith('%') ? '' : ' ') + s[0]; }).join(', ');
  const effects = q => (q.txt || []).filter(Boolean).map(say).join('. ');
  const item = (q, note) => '<div class="row"><b>' + esc(q.n) + '</b> <span class="tag" style="color:' + GEARRANK[q.rar].c + '">' + GEARRANK[q.rar].n + '</span><span class="tag">' + esc(q.slot) + '</span>' + (q.only !== undefined && q.only !== null ? '<span class="tag">' + esc(CLASSES[q.only].name) + ' only</span>' : '') +
    (note ? '<div class="small gold">' + esc(note) + '</div>' : '') + '<div class="small">' + esc([strengths(q.st), effects(q)].filter(Boolean).join('. ') || say(q.say)) + '</div></div>';

  // ---------- chapters ----------
  const CH = [];
  const chapter = (id, name, note, render) => CH.push({ id, name, note, render });

  chapter('start', 'Start Here', 'Controls, hearts, mana and guard', () => [
    '<p>Mystic Maze is an arcade dungeon fight. Four warriors, one maze full of monsters, traps and treasure. You can play it in five minutes or lead a Fellowship through a whole expedition.</p>',
    h2('Your three bars'),
    stats([['Health', CFG.hp + ' (5 hearts)'], ['Mana', CFG.mana + ', +' + CFG.manaRegen + ' a second'], ['Guard', CFG.guard + ', +' + CFG.guardRegen + ' a second']]),
    '<p>Guard returns ' + CFG.guardDelay + ' second after you stop using it. After any blow you are safe for ' + CFG.hitGrace + ' seconds.</p>',
    h2('Buttons'),
    table(['Button', 'Tap', 'Hold, let go'], [['Attack (Z, Space)', 'Quick attack', 'Charged attack, free'], ['Magic (C)', 'Magic, costs mana', 'Charged magic'], ['Defend (X, Shift)', 'Your warrior\'s defense', 'Some defenses can be held'], ['Use (V, E)', 'Open and use', '-'], ['Weapon (Q)', 'Switch weapon', '-']]),
    '<p>Move with the arrows, WASD, the touch stick or a controller. Phones, tablets and controllers have the same buttons on screen or on the pad. Auto lock-on turns your attack to the nearest foe it can reach; you can switch it off in Settings.</p>',
    '<p>On a phone or tablet the stick and battle buttons are only there during a fight. In menus, tap what you want; drag to move through a list. Back and Select sit beside the picture, with any other buttons the screen has.</p>',
    h2('Seven habits that keep you alive'),
    list(['A red mark on the floor is a warning. Step off it before it fills.', 'Defend just before a blow lands: a guard raised within ' + CFG.perfectWindow + ' seconds costs a quarter as much.', 'A guard that breaks leaves you open. Do not hold it all the way down.', 'Charged attacks are your biggest free damage. Start the charge before the monster arrives.', 'A hit cancels your charge, but no mana is spent until the move fires.', 'Walls stop every attack, both yours and theirs. Fight around corners.', 'Cracked floor opens into a hole. It hurts nobody, but nobody can walk across it for nine seconds. Use it to cut off a chase.']),
    h2('Grow strong inside a match'),
    '<p>Power Runes make one warrior stronger for as long as they stay alive, up to rank ' + CFG.power.max + '. See <a href="#combat">Combat and Power</a>.</p>'
  ].join(''));

  chapter('warriors', 'The Sixteen Warriors', 'Every move, defense and upgrade', sub => {
    if (sub === undefined) return ['<p>Tap a warrior for the full page: moves, damage, defense, rune upgrades and personal quest.</p>',
      grid(CLASSES.map((c, i) => tile('warriors/' + i, hero(i, 48), nice(c.name), nice(c.hint || ''))).join(''))].join('');
    const i = +sub, c = CLASSES[i], K = KITS[i], D2 = DEFENSES[i], goal = GOALS[i];
    const move = (slot, label) => { const a = K[slot]; return a ? '<div class="row"><b>' + esc(a.n) + '</b> <span class="tag">' + label + '</span>' + stats([['Damage', a.d], ['Range', a.r ? tiles(a.r) : 'Around'], a.mp ? ['Mana', a.mp] : ['Mana', 'Free'], a.ch ? ['Charge', a.ch + ' s'] : null, ['Recovery', a.cd + ' s']]) + '</div>' : ''; };
    return [
      '<div class="head">' + hero(i, 80) + '<div><h1>' + esc(nice(c.name)) + '</h1><div class="dim">' + esc(say(c.adv)) + '</div></div></div>',
      stats([['Known for', nice(c.hint || '')], ['Speed', K.speed + ' tiles/s'], ['Starts with', (c.start || []).map(w => nice(WEAPONS[w] ? WEAPONS[w].name : w)).join(', ')], ['Awakened form', nice(K.form)]]),
      h2('Moves'), card(move('normal', 'ATTACK') + move('charged', 'HOLD ATTACK') + move('magic', 'MAGIC') + move('cmagic', 'HOLD MAGIC')),
      h2('Awakened as ' + nice(K.form)), card(move('aNormal', 'ATTACK') + move('aCharged', 'HOLD ATTACK') + move('aMagic', 'MAGIC') + move('ult', 'ULTIMATE: HOLD MAGIC')),
      h2('Defense: ' + nice(D2.n)), card('<p>' + esc(say(D2.say)) + '</p>' + stats([D2.hold ? ['Guard per second', D2.hold] : ['Guard cost', D2.cost], D2.red ? ['Stops', pct(D2.red)] : null, D2.cd ? ['Rest', D2.cd + ' s'] : null, D2.dur ? ['Lasts', D2.dur + ' s'] : null, ['Sides', D2.all ? 'All' : 'Facing']]) + '<p class="small gold">At max power: ' + esc(say(D2.max)) + '</p>'),
      h2('Power Rune upgrades'), card(POWER_UP[i].map(r => '<div class="row"><b>Rank ' + r[0] + '</b>: ' + esc(say(r[3])) + '</div>').join('')),
      h2('At rank ' + CFG.power.max), card('<b>' + esc(MAX_WARRIOR[i].n) + '</b><p class="small">Hold Attack ' + MAXI.extra + ' s past the normal charge, then let go. Costs ' + MAX_WARRIOR[i].mp + ' mana. Not while awakened, not in Survival.</p>'),
      goal ? h2('Personal quest') + card('<b>' + esc(say(goal[1])) + '</b><p class="small">Reward: <span class="gold">' + esc(goal[4]) + '</span> (' + esc(goal[5]) + ', ' + esc(strengths(goal[6])) + ')</p>') : '',
      MASTERIES[i] ? h2('Mastery') + card(esc(say(MASTERIES[i].line)) + '.') : '',
      '<p><a href="#trees/' + i + '">Open the ' + esc(nice(c.name)) + ' skill tree &rsaquo;</a></p>'
    ].join('');
  });

  chapter('trees', 'The Path of Legends', '480 skills: three branches for every warrior', sub => {
    if (sub === undefined) return ['<p>Every warrior has three branches of ten skills. A skill has three ranks. You may spend up to ' + LEGENDS.points + ' points, so no warrior can own everything: pick a path.</p>',
      tip('A branch opens row by row: deeper rows ask for more points spent in that branch. Going deep in one branch and dipping into a second is the usual way.'),
      grid(CLASSES.map((c, i) => tile('trees/' + i, hero(i, 48), nice(c.name), (TREES[i] || []).map(b => nice(b.n)).join(', '))).join(''))].join('');
    const i = +sub, T2_ = TREES[i] || [];
    return ['<div class="head">' + hero(i, 64) + '<div><h1>' + esc(nice(CLASSES[i].name)) + '</h1><a href="#warriors/' + i + '">Warrior page &rsaquo;</a></div></div>',
      jump(T2_.map((b, k) => ['branch' + k, nice(b.n)])),
      T2_.map((b, k) => h2(b.n, 'branch' + k) + b.skills.map((q, n) => {
        const row = LEGENDS.rows[n], need = LEGENDS.gate[row], before = LEGENDS.needs[n].map(j => nice(b.skills[j].n));
        const icon = typeof treeIcon === 'function' ? pic((g, z) => blit(treeIcon(ICONS, q.id, 2, q.icon))(g, z), 36) : '';
        return card('<div class="head">' + icon + '<div><h3>' + esc(q.n) + '</h3><div class="small dim">' + esc(say(q.say)) + '</div></div></div>' +
          [0, 1, 2].map(r => '<div class="row small"><b class="gold">' + (r + 1) + '</b> &nbsp;' + esc(say(q.txt(q.v[r], r + 1))) + '</div>').join('') +
          '<div class="small dim">' + (need ? 'Needs ' + need + (need > 1 ? ' points' : ' point') + ' in this branch' : 'Open from the start') + (before.length ? (before.length > 1 ? '; one of ' : '; after ') + esc(before.join(' or ')) : '') + '</div>');
      }).join('')).join('')].join('');
  });

  chapter('combat', 'Combat and Power', 'Runes, awakening, blocking and charges', () => [
    h2('Power Runes'),
    table(['Rank', 'Name', 'vs monsters', 'vs warriors'], CFG.power.names.map((n, r) => [r, nice(n), '+' + r * CFG.power.mon + '%', '+' + r * CFG.power.pvp + '%'])),
    '<p>Runes also give arrows and beams more reach, widen shots and draw the weapon larger. Ranks 3 and 5 add something new for each warrior. Falling costs you the larger half of your ranks.</p>',
    '<p>Runes, Mystic Stones and power-ups are rare on purpose, and rarer on the harder quest levels, so full power is something to earn.</p>',
    tip('A warrior at rank 5 glows for all to see. They are the one to beat, and beating them takes their power away. If that warrior is you, fight from behind your guard.'),
    h2('Awakening'),
    '<p>Collect ' + CFG.stones.need + ' Mystic Stones to awaken for ' + CFG.awaken.time + ' seconds: faster, stronger moves, cheaper guard and one Ultimate. Rivals and monsters run from you.</p>',
    tip('Save the Ultimate (hold Magic) for a crowd or a boss. It can be used once each time you awaken and it costs no mana. If a rival awakens, leave: a wall or a hole between you is worth more than any weapon.'),
    h2('Guard costs'),
    table(['Blow', 'Guard cost'], Object.entries(CFG.guardMul).map(([k, v]) => [nice(k === 'ult' ? 'ultimate' : k), 'x' + v])),
    '<p>A perfect guard costs x' + CFG.perfectMul + '. Being struck from behind costs a one-sided guard more.</p>',
    h2('Charged attacks'),
    '<p>They grow with your runes. Against monsters each rank adds more on top, and at rank ' + CFG.power.max + ' you may hold a little longer still for your warrior\'s <b>greatest attack</b>. A found weapon has a greatest attack of its own, listed with the weapons.</p>',
    h2('Slowed, frozen, held'),
    '<p>A freeze lasts at most 1 second, a stun half a second, a root 1 second. After one of them you resist the next for ' + CFG.ccResist + ' seconds, so nobody can be locked in place for ever.</p>'
  ].join(''));

  chapter('weapons', 'Weapons', 'Found weapons and the seventeen mystic arms', () => {
    const found = Object.entries(EQUIP).filter(([k, e]) => e.mystic === undefined);
    return ['<p>A found weapon replaces your attack until its uses run out, then your own attack returns. Swap between them at any time. Nobody can run out of attacks.</p>',
      jump([['found', 'Found'], ['mystic', 'Mystic']]), h2('Found weapons', 'found'),
      found.map(([k, e]) => card('<h3>' + esc(e.ab.n) + (e.rare ? ' <span class="tag gold">LEGENDARY</span>' : '') + '</h3>' + stats([['Damage', e.ab.d], ['Range', e.ab.r ? tiles(e.ab.r) : 'Beside you'], ['Uses', e.uses], ['Recovery', e.ab.cd + ' s']]) + (MAX_WEAPON[k] ? '<div class="small">Greatest attack: <b class="gold">' + esc(MAX_WEAPON[k].n) + '</b> (' + MAX_WEAPON[k].mp + ' mana)</div>' : ''))).join(''),
      h2('World mystic weapons', 'mystic'), '<p>One lies in each world. A tap strikes; holding with enough mana unleashes its special.</p>',
      WorldMystics.entries.map(m => card('<h3>' + esc(m.name) + '</h3><div class="small dim">' + esc(nice(WORLDS[m.world].name)) + '</div>' + stats([['Tap damage', m.tap], ['Reach', m.range], ['Uses', m.uses], ['Special', nice(m.special)], ['Mana', m.mana]]))).join('')].join('');
  });

  chapter('monsters', 'Monsters', Object.keys(SMART.who).length + ' kinds, five levels each', sub => {
    const threat = id => 'Threat ' + BEST[id].tier;
    if (sub === undefined) return ['<p>Every ordinary monster has a level from 1 to 5. Higher levels are tougher and know more. Low levels are common; a level 5 is a real event.</p>',
      table(['Level', 'Health', 'Drops'], [1, 2, 3, 4, 5].map(l => [l, 'x' + SMART.hp[l].toFixed(2), 'x' + SMART.drop[l]])),
      h2('What each mode asks of them'), table(['Mode', 'Monsters'], [['Mystic Key', 'The seals are watched by advanced monsters'], ['Treasure Rush', 'The richer the vault, the higher its guards'], ['Monster Hunter', 'Ordinary monsters are a level tougher'], ['Prison Break', 'Cell guards are level 3 or more, the Warden 4'], ['Dungeon Siege', 'Each act sends higher levels out of the portals'], ['Last Man Standing', 'The fewer warriors left, the higher the newcomers'], ['Survival', 'Gentle in wave 1, hunters in the last waves']]), '<p>Easy never goes above level 4 this way.</p>',
      h2('Monsters that work together'), table(['Together', 'What happens'], [['Warlock + Skeleton', 'The warlock shields the skeleton'], ['Wolf + Wolf', 'One sees you, both hunt'], ['Troll + Goblin', 'The goblin hides behind the troll'], ['Vampire + Bat', 'The bats grow bold'], ['Spider + Snake', 'Venom goes deeper into the slowed'], ['Golem + Warlock', 'The golem stands guard'], ['Mummy + Giant Scarab', 'Scarabs rise to defend it'], ['Dragon + Imp', 'The imps are stirred up'], ['Gremlin', 'Steals what lies beside a wounded warrior. Fell it to get it back']]), '<p>Only a helper of level 2 or more does this. Part them, or take the helper first.</p>',
      h2('The floor underfoot'), table(['World', 'Floor', 'What it does'], Object.entries(TERRAIN.worlds).map(([w, k]) => [nice(w), nice(k), { ice: 'You slide on about a tile. A shot of ice makes more of it from water; fire melts it', web: 'Slows. Swing or burn it away', water: 'Slows, but crabs, eels and serpents hurry. A shot of ice freezes it', mire: 'Slows, but toads and leeches hurry' }[k]])), '<p>Flyers, spirits and awakened warriors pass over all of it. It never closes a way. Dungeon Siege and boss fights have none.</p>',
      h2('Dungeon events'), table(['Event', 'What happens'], Object.values(TEAMWORK.events).map(v => [nice(v.name), nice(v.say)])), '<p>Some matches and stages have one, part way through, for ' + TEAMWORK.length + ' seconds: about one in four on Easy, one in three on Medium, one in two on Hard. Never in a Dungeon Siege.</p>',
      tip('The small marks on a monster show its level (you can show numbers in Settings, Graphics). A floating word such as a shout means a special move is coming: look for the floor warning and move.'),
      grid(Object.keys(SMART.who).sort((a, b) => BEST[a].tier - BEST[b].tier).map(id => tile('monsters/' + id, beast(id, (worldsOf(id)[0] || { i: 0 }).i, 48), nice(BEST[id].name), threat(id) + ', ' + nice(SMART.who[id].mood))).join(''))].join('');
    const B = BEST[sub], W = SMART.who[sub], at = worldsOf(sub);
    const weak = [B.fireWeak && 'Fire', B.boltWeak && 'Lightning', B.iceWeak && 'Ice', B.holyWeak && 'Holy'].filter(Boolean), imm = [B.fireImm && 'Fire', B.poisonImm && 'Poison', B.iceImm && 'Ice'].filter(Boolean);
    const gear = [MonsterGear.family[sub], MonsterGear.apex[sub]].filter(Boolean);
    return ['<div class="head">' + beast(sub, (at[0] || { i: 0 }).i, 80) + '<div><h1>' + esc(nice(B.name)) + '</h1><div class="dim">' + esc(nice(W.mood)) + '</div></div></div>',
      stats([['Threat', B.tier + ' of 5'], ['Speed', B.spd], ['Attack', nice(B.at || 'touch')], ['Found', nice(B.spawn || 'maze')], ['Weak to', weak.join(', ') || 'Nothing special'], ['Immune', imm.join(', ')], B.armor ? ['Armor', 'Yes'] : null, B.fly ? ['Flies', 'Yes'] : null]),
      h2('What each level does'), card(W.moves.map((m, i) => '<div class="row"><b class="gold">LV ' + (i + 1) + '</b> &nbsp;' + esc(say(m)) + ' <span class="dim small">(' + Math.round(B.hp * 12 * SMART.hp[i + 1]) + ' health)</span></div>').join('')),
      '<p class="small dim">A level keeps every move of the levels below it.</p>',
      gear.length ? h2('What it can leave behind') + card(gear.map(q => item(q, MonsterGear.apex[sub] === q ? 'Level ' + MonsterGear.from[sub] + (MonsterGear.from[sub] < 5 ? ' and up' : ' only') + '. Very rare.' : 'Rare.')).join('')) + '<p class="small dim">Monster pieces drop in Quest stages only.</p>' : '',
      at.length ? h2('Where it lives') + card(at.map(({ w }) => '<span class="tag">' + esc(w.name) + '</span>').join('')) : ''].join('');
  });

  chapter('bosses', 'The World Lords', 'Seventeen bosses, their weakness and hoard', sub => {
    if (sub === undefined) return [tip('Every lord changes at half health. Keep your mana and your awakening for the second half. Hit what it is weak to, and never stand on a warned tile to squeeze in one more blow.'),
      grid(BOSSES.map((B, w) => tile('bosses/' + w, lord(w, 56), nice(B.name), nice(WORLDS[w].name))).join(''))].join('');
    const w = +sub, B = BOSSES[w], H = BossGear.worlds[w], M = WorldMystics.forWorld(w);
    return ['<div class="head">' + lord(w, 96) + '<div><h1>' + esc(nice(B.name)) + '</h1><a href="#worlds/' + w + '">' + esc(nice(WORLDS[w].name)) + ' &rsaquo;</a></div></div>',
      stats([['Health', B.hp], ['Weak to', B.weakText], ['Speed', B.kit.spd]]),
      h2('How it fights'), card('<p>' + esc(B.atk) + '</p><p><b class="gold">At half health:</b> ' + esc(B.half) + '.</p>'),
      tip('Bring ' + esc(B.weakText.toLowerCase()) + '. ' + (B.kit.fireImm ? 'Fire does nothing to it. ' : '') + (B.kit.poisonImm ? 'Poison does nothing to it. ' : '') + (B.kit.ghost ? 'It passes through things that would stop others, so do not count on walls.' : 'Fight near corners, so that a wall can break its line of attack.')),
      H ? h2('The hoard of this lord') + card(H.items.map(q => item(q)).join('')) : '',
      M ? h2('This world\'s mystic weapon') + card('<b>' + esc(M.name) + '</b><div class="small">Special: ' + esc(nice(M.special)) + '</div>') : ''].join('');
  });

  chapter('rare', 'Rare Sightings', 'Strange things that appear once in a long while', () => {
    const gearOf = R => RARE_NAMED.find(q => q.id === R.gear);
    return ['<p>Now and then an expedition meets something that belongs in no bestiary. Read its sign, learn its trick, and it leaves a piece found nowhere else. These entries are spoilers: tap to reveal.</p>',
      Object.values(RARE).sort((a, b) => a.world - b.world).map(R => fold(esc(nice(WORLDS[R.world].name)) + ' <span class="dim small">: ' + esc(say(R.tell)) + '</span>',
        '<h3>' + esc(R.name) + '</h3>' + stats([['Health', R.hp], ['Strikes for', R.hit]]) + '<p><b class="gold">The trick:</b> ' + esc(say(R.hint)) + '</p>' + (gearOf(R) ? item(gearOf(R)) : ''))).join('')].join('');
  });

  chapter('mystics', 'Mystic Creatures', '102 peaceful creatures to catch in crystals', sub => {
    if (sub === undefined) return ['<p>In Monster Hunter, Mystic Monsters are peaceful. Bring one to half health or less, then throw an empty crystal. Six live in each world.</p>',
      tip('No blow can kill a Mystic Monster outright: it is warded against losing too much at once. Most are sturdy. A frail one is brought down quickly, so a light hitter is safest. A mighty one takes many blows and gets its strength back if left alone, so weaken it and throw at once. Every legendary is mighty.'),
      tip('Ordinary monsters standing inside the throw ring spoil the crystal, so clear them first. Two weakened Mystics can share one crystal, and pairs that answer each other are worth more. A caught crystal can never be stolen.'),
      grid(WORLDS.map((w, i) => tile('mystics/' + i, beast(SPECIES[i * 6].base, i, 48), nice(w.name))).join(''))].join('');
    const w = +sub;
    return ['<h1>' + esc(nice(WORLDS[w].name)) + '</h1>', SPECIES.filter(x => x.world === w).map(x => card('<div class="head">' + beast(x.base, w, 48) + '<div><h3>' + esc(x.name) + '</h3><div class="small gold">' + '★'.repeat(RARITY[x.rare].stars) + ' ' + nice(RARITY[x.rare].name) + '</div></div></div><p class="small">' + esc(say(x.lore)) + '</p>' +
      stats([['Health', x.rare === 3 ? Math.round(x.hp * HUNT.natures.mighty.hp) : Math.round(x.hp * HUNT.natures.sturdy.hp)], ['Worth about', x.value], ['Temper', nice(x.temper)], ['Pairs with', x.mates.map(m => nice(SPECIES[m].name)).join(', ')]]) + '<div class="small dim">' + esc(say(TEMPERS[x.temper].tip)) + '</div>')).join('')].join('');
  });

  chapter('worlds', 'The Seventeen Worlds', 'Who lives there and what is hidden', sub => {
    if (sub === undefined) return grid(WORLDS.map((w, i) => tile('worlds/' + i, lord(i, 48), nice(w.name), nice(BOSSES[i].name))).join(''));
    const i = +sub, w = WORLDS[i], P = WPOP[i], S = SECRET_REALMS[i], A = ANCIENT_ARTS[i];
    const who = ids => grid([...new Set(ids)].map(id => tile('monsters/' + id, beast(id, i, 40), nice(BEST[id].name))).join(''));
    return ['<div class="head">' + lord(i, 80) + '<div><h1>' + esc(nice(w.name)) + '</h1><a href="#bosses/' + i + '">' + esc(nice(BOSSES[i].name)) + ' &rsaquo;</a></div></div>',
      h2('Common monsters'), who(P.p), h2('Elites and great beasts'), who(P.e.concat(P.b || [])),
      h2('Secrets (spoilers)'),
      fold('Hidden cache', '<h3>' + esc(S.n) + '</h3><p>' + esc(say(S.line)) + '.</p><p class="small">Holds <b class="gold">' + esc(S.gear) + '</b> (' + esc(S.slot) + '): ' + esc(say(S.does)) + '.</p>'),
      fold('Echo of the Ancients', '<h3>' + esc(A.trial) + '</h3><p class="small">Passing the trial earns <b class="gold">' + esc(A.n) + '</b> (' + esc(A.slot) + '): ' + esc(say(A.does)) + '.</p>'),
      '<p><a href="#mystics/' + i + '">Mystic creatures of this world &rsaquo;</a></p>'].join('');
  });

  chapter('gear', 'Equipment', 'Rarities, named pieces, sets and curses', () => {
    const from = p => EXTRA_NAMED.filter(q => q.id.startsWith(p));
    return ['<p>Equipment is worn in Quest only, in eight places: ' + SLOTS.join(', ') + '. Buy, try on, wear and sell it on the Equipment screen of the Mystic Keep.</p>',
      '<p>Every warrior and every piece has two ratings out of ten: <b>ATK</b> (damage, mana, speed, awakening) and <b>DEF</b> (health, armor, guard). The middle of the screen is a list of names you can sort and filter; the left shows your warrior, the right compares the piece with what is worn. Best Gear shows its changes before it makes them.</p>',
      jump([['ranks', 'Rarity'], ['named', 'Named'], ['sets', 'Sets'], ['market', 'Market'], ['cursed', 'Cursed'], ['beasts', 'Monster']]),
      h2('Rarity', 'ranks'), table(['Rarity', 'Strength', 'Extra traits', 'Price'], GEARRANK.map(r => [nice(r.n), 'x' + r.k, r.props, r.price])),
      tip('Read what a piece does before you read its color. A rare piece that fits how you fight (charged, spells, quick blows) can beat a legendary that does not.'),
      h2('Named pieces', 'named'), card(NAMED.map(q => item(q, say(q.say))).join('')),
      h2('Sets', 'sets'), SETS.map(S => card('<h3>' + esc(S.n) + '</h3><div class="small dim">' + esc(S.slots.join(', ')) + '</div><div class="row"><b>2 pieces</b>: ' + esc(say(S.two[2])) + '</div>' + (S.four ? '<div class="row"><b>4 pieces</b>: ' + esc(say(S.four[2])) + '</div>' : ''))).join(''),
      h2('Black market', 'market'), card(MARKET_NAMED.map(q => item(q, say(q.say))).join('')),
      h2('Cursed', 'cursed'), '<p>Cursed pieces give a lot and take something back.</p>', card(CURSED.map(q => item(q, say(q.say))).join('')),
      h2('Monster pieces', 'beasts'), '<p>Each of the ' + Object.keys(SMART.who).length + ' monster families has its own piece, and six grown monsters carry a finer one. See each monster\'s page.</p>', card(from('apex_').map(q => item(q, MonsterLoot.source(q))).join('')),
      fold('All ' + Object.keys(SMART.who).length + ' family pieces', from('beast_').map(q => item(q, MonsterLoot.source(q))).join('')),
      h2('Lord hoards'), '<p>Five pieces belong to each world lord alone. See <a href="#bosses">The World Lords</a>.</p>'].join('');
  });

  chapter('modes', 'Game Modes', 'How to win each one', () => {
    const mode = (name, goal, how, tips) => fold(esc(name), '<p><b>Goal:</b> ' + goal + '</p>' + list(how) + tip(tips));
    return [
      h2('Custom Match'), '<p>The RULES box on the mode screen changes one thing about an Arcade match. A custom match keeps no best score and posts nothing to the leaderboard. Quest is not affected.</p>', table(['Rule', 'What changes'], HOUSE_RULES.map(r => [nice(r.name), r.say ? nice(r.say.replace('CUSTOM: ', '')) : 'The usual game'])),
      h2('Arcade teams'), '<p>Every mode here can be played in teams. Pick the mode, then the setup on Team Select.</p>', table(['Setup', 'Sides'], FORMATS.map(f => [nice(f.name), nice(f.desc)])), '<p>Teammates cannot hurt each other. In Mystic Key and Prison Break one warrior escaping wins it for the team. Survival free for all is all four together; in teams the sides compete.</p>',
      mode('Mystic Key', 'hunt the guardians, break three seals and escape.', ['Hunt the ' + SEALS.guardians + ' marked Guardians. One carries the key, and nothing tells you which.', 'Turn the key in the pillars to break the three seals.', 'When the gate appears you have about ' + SEALS.escape + ' seconds to get out.'], 'Do not chase every rival. The warrior who keeps breaking seals is the one who leaves.'),
      mode('Last Man Standing', 'be the last warrior alive.', ['No respawns.', 'The arena closes in.'], 'Let others fight first. Keep your awakening for the final circle, where there is nowhere to run.'),
      mode('Treasure Rush: The Three Vaults', 'bank the most treasure before time runs out.', ['Three rooms that look alike hold 1,000, 2,500 and 5,000.', 'Any vault key opens any one door.', 'Carry the loot to one of two banks. If you fall, you drop the key and everything not banked.', 'The earlier deposit wins a tie.'], 'You do not have to open a vault to win: thieves do well. Watch the banks, and bank a small haul before going back for more.'),
      mode('Monster Hunter', 'earn the most from bounty and captured Mystic Monsters.', ['Hostile monsters pay bounty at once.', 'Weaken a Mystic Monster to half health, then throw an empty crystal.', 'Crystals are only valued at the Grand Appraisal at the end.'], 'The score you can see is only half the story. A player behind on bounty often wins on crystals.'),
      mode('Prison Break', 'free three prisoners and lead them out through the gate.', ['One key opens one cell; a double cell gives two prisoners and has more guards.', 'Freed prisoners walk behind you. If you fall, anyone can claim them.', 'The first warrior with three starts the prison break: the gate appears and takes time to rise.', 'If nobody gets out, nobody wins.'], 'Three prisoners make you the target. Arrive at the gate late rather than early, and clear it before you stand in it.'),
      mode('Dungeon Siege', 'break the portals, beat the guardians and fell the lord.', ['Act 1: three portals. Act 2: two great gates. Act 3: the lord.', 'Portals and gates leave hourglasses that add time.', 'Damage to portals, guardians and the lord counts for whoever deals it.', 'Each warrior may fall ' + SIEGE.lives + ' times in the whole siege.'], 'Break portals quickly: the clock is your real enemy. Pick up every hourglass, and save your awakening for the lord.'),
      mode('Survival', 'live through five waves with all four warriors on one side.', ['Everyone fights together.', 'Hearts, crystals and arrows appear to keep you going.'], 'Stay close enough to help each other, and fight from a doorway so the wave arrives one at a time.'),
      mode('Relic Royale', 'raise altars and earn the most Dominion Points.', ['Relics come from ancient chests and strong bearer monsters.', 'Stand by a sleeping altar with a relic to claim it.', 'One altar pays 20 points a second, two pay 50, all three pay 100.', 'An altar can be destroyed, which frees it for anyone.'], 'Holding two beats attacking blindly. When one player holds all three, everyone else should break the nearest one.')
    ].join('');
  });

  chapter('quest', 'Quest and Expeditions', 'The Fellowship, difficulty, levels and rewards', () => {
    const rows = []; let total = 0;
    for (let l = 1; l <= QCFG.maxLevel; l++) { rows.push([l, l === QCFG.maxLevel ? '-' : Experience.need(l), total, Experience.maxhp(l), l === 1 ? 0 : Experience.spForLevel(l)]); total += l === QCFG.maxLevel ? 0 : Experience.need(l); }
    return [
      '<p>Lead a Fellowship of three warriors through six trials: each signature mode once, with Dungeon Siege last. Win it and a harder expedition opens.</p>',
      tip('Start on Easy. You can change the difficulty on the Mystic Keep at any time and it applies from the next trial. The rewards are the same on all three.'),
      h2('Difficulty'), table(['', 'Easy', 'Medium', 'Hard'], [['Rival health', q => pct(q.rival.hp)], ['Rival damage', q => pct(q.rival.dmg)], ['Monsters', q => pct(q.foes)], ['Harm to you', q => pct(q.harm)], ['Stones and power-ups', q => pct(q.lean)], ['Final boss health', q => pct(q.lord)]].map(([n, f]) => [n, ...QUESTLEVELS.map(f)])),
      h2('Championship'), '<p>A second kind of expedition: four Fellowships, six trials, points by place (' + CHAMP.points.join(' / ') + ') and a finale worth ' + CHAMP.finale.join(' / ') + '. Rest your champions: a warrior who sits out returns healthier.</p>',
      h2('Levels'), '<p>Experience comes from monsters and stages. Each level gives ' + QCFG.spPerLevel + ' skill point, with an extra one every ' + QCFG.spBonusEvery + 'th level. A heart is added every ' + QCFG.hpStepEvery + ' levels. Level ' + QCFG.maxLevel + ' is the top.</p>',
      fold('Every level up, 1 to ' + QCFG.maxLevel, table(['Level', 'XP to next', 'XP so far', 'Hearts', 'Points'], rows.map(r => [r[0], r[1], r[2], r[3] / 2, r[4]]))),
      h2('Monster experience'), table(['Threat', 'XP'], [1, 2, 3, 4, 5].map(t => [t, QCFG.tierXP[t]])),
      h2('Secret sets'), fold('Spoilers: the four sets hidden in the caches', SECRET_SETS.map(s => '<div class="row"><b>' + esc(s[0]) + '</b><div class="small dim">' + esc(s[1].map(w => nice(WORLDS[w].name)).join(', ')) + '</div><div class="small">2: ' + esc(say(s[2])) + '<br>4: ' + esc(say(s[3])) + '</div></div>').join(''))].join('');
  });

  // ---------- search: every named thing and the page it is on ----------
  const INDEX = [];
  const add = (name, where, note) => INDEX.push({ name, where, note });
  CH.forEach(c => add(c.name, c.id, c.note));
  CLASSES.forEach((c, i) => { add(nice(c.name), 'warriors/' + i, 'Warrior'); const K = KITS[i];
    for (const s of ['normal', 'charged', 'magic', 'cmagic', 'aNormal', 'aCharged', 'aMagic', 'ult']) add(nice(K[s].n), 'warriors/' + i, nice(c.name) + ' move');
    add(nice(DEFENSES[i].n), 'warriors/' + i, nice(c.name) + ' defense');
    (TREES[i] || []).forEach(b => b.skills.forEach(q => add(nice(q.n), 'trees/' + i, nice(c.name) + ' skill, ' + nice(b.n)))); });
  Object.keys(SMART.who).forEach(id => add(nice(BEST[id].name), 'monsters/' + id, 'Monster'));
  BOSSES.forEach((B, w) => { add(nice(B.name), 'bosses/' + w, 'World lord'); add(nice(WORLDS[w].name), 'worlds/' + w, 'World'); BossGear.worlds[w].items.forEach(q => add(nice(q.n), 'bosses/' + w, 'Lord hoard')); });
  WorldMystics.entries.forEach(m => add(m.name, 'weapons', 'Mystic weapon'));
  Object.values(EQUIP).filter(e => e.mystic === undefined).forEach(e => add(nice(e.ab.n), 'weapons', 'Found weapon'));
  SPECIES.forEach(x => add(nice(x.name), 'mystics/' + x.world, 'Mystic creature'));
  [...NAMED, ...MARKET_NAMED, ...CURSED].forEach(q => add(nice(q.n), 'gear', 'Equipment'));
  Object.keys(MonsterGear.family).forEach(id => add(nice(MonsterGear.family[id].n), 'monsters/' + id, 'Monster piece'));
  Object.keys(MonsterGear.apex).forEach(id => add(nice(MonsterGear.apex[id].n), 'monsters/' + id, 'Monster piece'));

  // ---------- turning the pages ----------
  const box = document.getElementById('find');
  function show() {
    art = [];
    const q = box.value.trim().toLowerCase();
    const [id, sub] = decodeURIComponent(location.hash.slice(1)).split('/');
    const at = CH.findIndex(c => c.id === id), c = CH[at];
    let h;
    if (q.length > 1) {
      const hits = INDEX.filter(x => (x.name + ' ' + x.note).toLowerCase().includes(q)).slice(0, 60);
      h = '<h1>Search</h1>' + (hits.length ? hits.map(x => '<a class="card" style="display:block" href="#' + x.where + '" data-hit="1"><b>' + esc(x.name) + '</b><div class="small dim">' + esc(x.note) + '</div></a>').join('') : '<p>Nothing by that name.</p>');
    } else if (!c) {
      h = '<h1>Mystic Maze</h1><p class="gold">THE STRATEGY GUIDE</p><p class="dim">Warriors, skills, monsters, lords, treasure and secrets of the seventeen worlds.</p>' +
        grid(CH.map((x, i) => tile(x.id, [hero(0), hero(1), hero(2), lord(0), beast('dragon', 7), beast('gremlin', 6), beast('skeleton', 3), lord(7), beast('spider', 2), beast('ghost', 3), lord(14), beast('golem', 1), hero(3), hero(5)][i], x.name, x.note)).join('')) +
        '<p class="small dim">To keep the guide on a phone, open the share menu and choose Add to Home Screen. Mystic Maze is a game by Lavajaw Games.</p>';
    } else {
      try {
        const body = c.render(sub);
        const top = sub !== undefined ? '<p><a href="#' + c.id + '">&lsaquo; ' + esc(c.name) + '</a></p>' : '<h1>' + esc(c.name) + '</h1>';
        const turn = (i, text) => CH[i] ? '<a href="#' + CH[i].id + '">' + text.replace('*', esc(CH[i].name)) + '</a>' : '<a href="#">Contents</a>';
        h = top + body + '<nav class="nextprev">' + turn(at - 1, '&lsaquo; *') + turn(at + 1, '* &rsaquo;') + '</nav>';
      } catch (e) { h = '<h1>Page not found</h1><p><a href="#">Back to the contents</a></p>'; console.error(e); }
    }
    page.innerHTML = h; paint();
    document.title = (c ? c.name + ' · ' : '') + 'Mystic Maze Guide';
  }
  page.addEventListener('click', e => {
    const b = e.target.closest('[data-jump]'); if (b) { const to = document.getElementById(b.dataset.jump); if (to) window.scrollTo(0, to.getBoundingClientRect().top + window.scrollY - 68); }
    if (e.target.closest('[data-hit]')) { box.value = ''; setTimeout(show, 0); }
  });
  box.addEventListener('input', () => { show(); window.scrollTo(0, 0); });
  window.addEventListener('hashchange', () => { box.value = ''; show(); window.scrollTo(0, 0); });
  // for the tests: every page there is, built without a screen
  window.GUIDE = { chapters: CH, index: INDEX };
  show();
})();
