'use strict';
// ===== Home again: an expedition won is walked back to the castle, with the town out to meet it and the road told over as they go =====
// Drawing only. Every figure and word is taken from the record written when the expedition closed.
const Homecoming = (() => {
  const S = { r: null, at: 0, skip: 0 };
  const PARADE = 11, SPEED = 34;   // seconds of street before the castle gate, and how fast the telling climbs
  const hash = n => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); }, cut = u => Math.max(0, Math.min(1, u)), ease = u => u * u * (3 - 2 * u);
  const SKIN = ['#F2C79A', '#C98D5C', '#8A5A3A', '#FFD9B8'], CLOTH = ['#E8423A', '#3A8CFF', '#38D060', '#F2D030', '#C070E0', '#FF9A2A', '#2AC4C4', '#B0B8C8'];
  const clockOf = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');

  // what there is to tell, made once as the expedition closes (expedition.js)
  function record(p, R, rep, kept) {
    const F = p.fw, party = [p.cls, ...R.comps];
    return { n: Math.max(1, F.exp - 1), name: F.name || 'THE FELLOWSHIP', champ: !!R.champ, party, cos: p.cos || 0, tally: party.map((c, i) => (R.tally || [])[i]), stages: R.log.map(l => ({ world: l.world, type: l.type, win: l.win, score: l.score })),
      score: R.score, gold: kept, kills: R.kills || 0, secs: R.untimed ? 0 : R.secs || 0, loot: R.loot.map(id => (gearById(id) || {}).name).filter(Boolean), table: rep.champ ? rep.champ.table : null, recruited: rep.recruited.slice(), rank: rankOf(F.exp), crown: rep.crown || 0 };
  }

  // the telling, line by line: [text, size, colour (1 quiet, 2 bright), room below]
  function lines(c) {
    const L = [], add = (s, k = 2, ci = 2, gap = 8) => L.push([String(s), k, ci, gap]), head = s => { add('', 1, 1, 12); add(s, 2, 1, 12); };
    add(c.name, 3, 2, 8); add(c.champ ? 'CHAMPIONS OF THE REALM' : 'RETURNS HOME', 2, 2, 10); add('EXPEDITION ' + c.n + ' COMPLETE', 1, 1, 10);
    head('- THE ROAD -');
    c.stages.forEach((s, i) => { add((i + 1) + '. ' + WORLDS[s.world].name, 2, 2, 3); add(((OBJ[s.type] || {}).name || '') + '  ' + (s.win ? 'WON' : 'LOST') + (s.score !== undefined ? '  ' + s.score : ''), 1, 1, 12); });
    head('- THE HEROES -');
    c.party.forEach((cls, i) => add(CLASSES[cls].name + (c.tally[i] !== undefined && !c.champ ? '  ' + c.tally[i] : ''), 2, 2, 8));
    head('- THE SPOILS -'); add(c.gold + ' GOLD BANKED', 2, 2, 8); if (c.crown) add(c.crown + ' OF IT FOR COMING HOME', 1, 1, 8);
    c.loot.slice(0, 10).forEach(n => add(n, 1, 2, 7)); if (c.loot.length > 10) add('AND ' + (c.loot.length - 10) + ' MORE', 1, 1, 7);
    head('- THE DEEDS -'); add(c.kills + ' FOES FELLED', 2, 2, 8); if (c.secs) add('ON THE ROAD ' + clockOf(c.secs), 2, 2, 8); add('SCORE ' + c.score, 3, 2, 10);
    if (c.table) { head('- THE TABLE -'); c.table.forEach((t, i) => add((i + 1) + '. ' + t, 2, i ? 1 : 2, 6)); }
    if (c.recruited.length) { head('- NEW FRIENDS -'); c.recruited.forEach(n => add(n, 2, 2, 6)); }
    head('- RANK -'); add(c.rank, 3, 2, 24);
    add('THE TOWN THANKS YOU', 2, 2, 12); add('UNTIL THE NEXT ROAD...', 1, 1, 0);
    return L;
  }

  // ---------- the pieces of the town ----------
  const box = (c, x, y, w, h) => rectF(c, Math.round(x), Math.round(y), w, h);
  function sky(t) {
    ['#1c1650', '#3a2270', '#6e2f7e', '#b0447a', '#e86a5a', '#ff9a4a', '#ffc860'].forEach((c, i) => box(c, 0, i * 46, VW, 46));
    box('#ffe9a0', 0, 322, VW, VH - 322);
    for (let i = 0; i < 40; i++) if (Math.floor(t * 2 + i) % 5) box('#ffffff', hash(i) * VW, hash(i + 40) * 110, 2, 2);
    for (let i = 0; i < 4; i++) { const x = (i * 233 + t * (6 + i * 2)) % (VW + 160) - 120, y = 60 + i * 34; box('#e88aa0', x, y, 96, 14); box('#e88aa0', x + 18, y - 10, 52, 10); box('#c86a90', x + 8, y + 14, 80, 6); }
  }
  // the castle, its gate at x
  function castle(x, t, col, open) {
    const stone = '#8f8a9c', dark = '#5e596c', light = '#c4bfd2', roof = '#b0303a', ground = 372;
    const tower = (tx_, w, h) => { box(stone, tx_, ground - h, w, h); box(light, tx_, ground - h, 6, h); box(dark, tx_ + w - 8, ground - h, 8, h); for (let i = 0; i < w; i += 16) box(stone, tx_ + i, ground - h - 10, 10, 10);
      for (let i = 0; i < 5; i++) box(roof, tx_ + i * (w / 11), ground - h - 22 - i * 9, w - i * (w / 5.5), 9);
      const fy = ground - h - 92; box('#e8e0d0', tx_ + w / 2 - 2, fy, 3, 34); for (let i = 0; i < 6; i++) box(col, tx_ + w / 2 + 1 + i * 5, fy + Math.round(Math.sin(t * 6 + i) * 2), 5, 16);
      for (let j = 0; j < 3; j++) { const wy = ground - h + 22 + j * 44; if (wy < ground - 40) { box('#2a1c30', tx_ + w / 2 - 6, wy, 12, 20); box('#ffd870', tx_ + w / 2 - 4, wy + 3, 8, 14); } } };
    box(stone, x - 122, ground - 128, 244, 128); box(dark, x - 122, ground - 6, 244, 6); for (let i = -122; i < 122; i += 22) box(stone, x + i, ground - 140, 13, 12);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) box(dark, x - 116 + i * 28 + (j % 2) * 14, ground - 118 + j * 17, 10, 2);
    tower(x - 176, 62, 190); tower(x + 114, 62, 190); tower(x - 34, 68, 214);
    box('#241624', x - 38, ground - 92, 76, 92); box('#241624', x - 28, ground - 104, 56, 12);
    box('#ffd870', x - 32, ground - 86, Math.round(64 * open), 86);
    const gh = Math.round(92 * (1 - open)); for (let i = -32; i <= 28; i += 12) box('#6a4a2a', x + i, ground - 92, 4, gh); for (let j = 6; j < gh; j += 16) box('#6a4a2a', x - 34, ground - 92 + j, 68, 4);
    // the king and queen on the wall, waving
    for (const [s, c] of [[-1, '#7a3ac0'], [1, '#c03a6a']]) { const kx = x + s * 70, ky = ground - 166, wave = Math.floor(t * 4) % 2 * 5; box(c, kx - 8, ky + 12, 16, 22); box(SKIN[s < 0 ? 0 : 1], kx - 6, ky, 12, 12); box('#ffd040', kx - 7, ky - 5, 14, 5); box('#ffd040', kx - 7, ky - 8, 3, 3); box('#ffd040', kx + 4, ky - 8, 3, 3); box(c, kx + s * 9, ky + 4 - wave, 4, 14); }
  }
  function house(x, i, t) {
    const wall = ['#d8b890', '#c89a78', '#b8a888', '#e0c8a0'][i % 4], roof = ['#8a3030', '#3a5a8a', '#4a6a3a', '#7a4a2a'][(i * 3 + 1) % 4], w = 112, h = 92 + (i * 37 % 40), y = 372 - h;
    box(wall, x, y, w, h); box('#6a4a34', x, y, w, 5); box('#6a4a34', x, y, 5, h); box('#6a4a34', x + w - 5, y, 5, h); box('#6a4a34', x, y + h / 2, w, 4);
    for (let k = 0; k < 5; k++) box(roof, x - 6 + k * 13, y - 10 - k * 9, w + 12 - k * 26, 10);
    for (const wx of [18, 70]) { box('#3a2418', x + wx - 2, y + 16, 28, 26); box('#ffd870', x + wx, y + 18, 24, 22); box('#3a2418', x + wx + 11, y + 18, 2, 22); if ((i + wx) % 3 === 0) { box(SKIN[i % 4], x + wx + 5, y + 26, 9, 9); box(CLOTH[i % 8], x + wx + 3, y + 35, 13, 6); box(SKIN[i % 4], x + wx + 15, y + 22 + Math.floor(t * 5 + i) % 2 * 4, 3, 9); } }
    box('#5a3a24', x + 45, 372 - 34, 22, 34);
  }
  // one of the townsfolk, cheering
  function folk(x, y, i, t, z) {
    const hop = Math.round(Math.abs(Math.sin(t * (4 + hash(i) * 3) + i)) * 5 * z), c = CLOTH[i % 8], skin = SKIN[(i * 7) % 4], up = Math.floor(t * 3 + i * 1.7) % 3, Y = y - hop, u = z;
    box(c, x - 7 * u, Y - 22 * u, 14 * u, 16 * u); box('#3a2a20', x - 6 * u, Y - 6 * u, 4 * u, 6 * u); box('#3a2a20', x + 2 * u, Y - 6 * u, 4 * u, 6 * u);
    box(skin, x - 5 * u, Y - 32 * u, 10 * u, 10 * u); box(['#3a2418', '#c89030', '#888888', '#8a3a1a'][i % 4], x - 6 * u, Y - 35 * u, 12 * u, 4 * u); box('#000000', x - 3 * u, Y - 28 * u, 2 * u, 2 * u); box('#000000', x + u, Y - 28 * u, 2 * u, 2 * u);
    for (const s of [-1, 1]) if (up === 0 || up === (s < 0 ? 1 : 2)) box(skin, x + (s < 0 ? -10 : 7) * u, Y - 34 * u, 3 * u, 14 * u); else box(skin, x + (s < 0 ? -10 : 7) * u, Y - 20 * u, 3 * u, 11 * u);
    if (i % 6 === 2) { box('#8a6a4a', x + 9 * u, Y - 46 * u, 2 * u, 18 * u); box(CLOTH[(i + 3) % 8], x + 11 * u, Y - 46 * u + Math.round(Math.sin(t * 7 + i) * 2), 12 * u, 8 * u); }
  }
  function firework(t) {
    for (let k = 0; k < 5; k++) { const period = 1.5 + k * .23, n = Math.floor((t + k * .7) / period), u = ((t + k * .7) / period) % 1, x = 60 + hash(n * 7 + k) * (VW - 120), y = 40 + hash(n * 13 + k) * 130, col = CLOTH[(n + k * 3) % 7];
      if (u < .25) { const h = 360 - (360 - y) * (u / .25); box('#fff0c0', x, h, 3, 8); box(col, x, h + 9, 3, 6); }
      else { const q = (u - .25) / .75, r = 62 * (1 - (1 - q) * (1 - q)); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; if (q < .7 || Math.floor(t * 14 + i) % 2) { box(col, x + Math.cos(a) * r, y + Math.sin(a) * r + q * q * 34, 4, 4); box('#ffffff', x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55 + q * q * 24, 2, 2); } } } }
  }
  function marchers(c, x, t, walking, col) {
    const f = walking ? Math.floor(t * 6) % 2 : Math.floor(t * 3) % 2, step = walking ? f * 3 : 0;
    // the banner goes first
    const her = typeof ForgeStore !== 'undefined' && Expedition.hero && Expedition.hero.fw ? ForgeStore.arms(Expedition.hero.fw) : null, bx = x + 118;
    folk(bx, 448, 3, t, 2); box('#c89a4a', bx + 20, 448 - 140, 4, 126); box('#ffd040', bx + 17, 448 - 146, 10, 8);
    for (let i = 0; i < 8; i++) box(col, bx + 24 + i * 6, 448 - 136 + Math.round(Math.sin(t * 7 + i * .8) * 3), 6, 40);
    if (her) Heraldry.draw(her, bx + 32, 448 - 132, 1);
    // the heroes: the leader in front, hoisting what was won
    const n = c.party.length;
    for (let i = n - 1; i >= 0; i--) { const hx = x + 56 - i * 70, size = i ? 56 : 68, y = 452 - size - (walking ? step : Math.round(Math.abs(Math.sin(t * 4 + i * 1.3)) * 14));
      ctx.drawImage(Spr.get('warrior', ['#1a1020', col, '#f4e3c4'], { cls: c.party[i], cos: i ? 0 : c.cos, dir: walking ? 1 : 2, frame: f }), Math.round(hx - size / 2), y, size, size);
      if (!i) { const cy = y - 24; box('#ffd040', hx - 13, cy, 26, 14); box('#ffd040', hx - 4, cy + 14, 8, 6); box('#ffd040', hx - 10, cy + 20, 20, 4); box('#ffd040', hx - 19, cy + 2, 6, 8); box('#ffd040', hx + 13, cy + 2, 6, 8); box('#fff6c0', hx - 9, cy + 2, 4, 9); } }
    // the cart of spoils comes behind
    const kx = x - 180; box('#6a4a2a', kx - 46, 420, 92, 24); box('#4a3018', kx - 46, 420, 92, 4); box('#6a4a2a', kx + 46, 432, 30, 4);
    for (let i = 0; i < 26; i++) { const gx = kx - 40 + hash(i) * 74, gy = 418 - hash(i + 9) * 16 * (1 - Math.abs(gx - kx) / 60); box('#f2c53d', gx, gy, 8, 6); box('#fff3c0', gx + 1, gy, 3, 2); if (Math.floor(t * 8 + i * 3) % 11 === 0) box('#ffffff', gx + 2, gy - 6, 3, 9); }
    box('#e8423a', kx - 8, 402, 9, 9); box('#3a8cff', kx + 12, 406, 8, 8);
    for (const wx of [-28, 28]) { box('#2a1c10', kx + wx - 12, 438, 24, 16); box('#2a1c10', kx + wx - 8, 434, 16, 24); box('#c89a4a', kx + wx - 3, 443, 6, 6); box('#c89a4a', walking && f ? kx + wx - 1 : kx + wx - 8, walking && f ? 436 : 445, walking && f ? 2 : 16, walking && f ? 20 : 2); }
  }

  function scene(c, t, col) {
    const walk = cut(t / PARADE), scroll = ease(walk) * 700, gate = 556 + (1 - ease(walk)) * 700;
    sky(t); firework(t);
    for (let i = 0; i < 16; i++) { const x = i * 124 - scroll * .6 - 40; if (x > -130 && x < VW + 20 && (x + 112 < gate - 186 || x > gate + 186)) house(Math.round(x), i, t); }
    castle(Math.round(gate), t, col, ease(cut((t - PARADE + 2.5) / 2)));
    // the street
    box('#5a8a3a', 0, 372, VW, 16); box('#a89878', 0, 388, VW, 80); box('#8a7a5c', 0, 468, VW, VH - 468);
    for (let j = 0; j < 4; j++) for (let i = -1; i < 14; i++) box('#8a7a5c', i * 64 + (j % 2) * 32 - (scroll * 1.5 % 64), 394 + j * 20, 22, 4);
    // bunting strung over it
    for (let x = 0; x < VW; x += 24) { const y = 250 + Math.round(Math.sin((x + scroll) / 120 * 3.14) * 12); if (Math.abs(x - gate) > 190) { box('#e8e0d0', x, y, 24, 2); const c2 = CLOTH[Math.floor((x + scroll) / 24) % 7 | 0] || col; box(c2, x + 6, y + 2, 14, 6); box(c2, x + 9, y + 8, 8, 6); box(c2, x + 11, y + 14, 4, 5); } }
    // those lining the far side
    for (let i = 0; i < 40; i++) { const x = ((i * 47 - scroll) % (40 * 47) + 40 * 47) % (40 * 47) - 40; if (x > -20 && x < VW + 20 && Math.abs(x - gate) > 62) folk(Math.round(x), 396 + (i % 3) * 4, i, t, 1); }
    marchers(c, Math.round(-240 + ease(cut(t / 3)) * 520 + ease(cut((t - PARADE + 3) / 3)) * 40), t, t < PARADE, col);
    // and those in front, seen from closer
    for (let i = 0; i < 14; i++) { const x = ((i * 86 - scroll * 1.4) % (14 * 86) + 14 * 86) % (14 * 86) - 40; folk(Math.round(x), VH + 24, i + 50, t, 2); }
    // petals and confetti
    for (let i = 0; i < 80; i++) { const y = (hash(i) * VH + t * (30 + hash(i + 3) * 60)) % VH, x = (hash(i + 7) * VW + Math.sin(t * 2 + i) * 20 + VW) % VW; box(CLOTH[i % 7], x, y, Math.floor(t * 6 + i) % 2 ? 5 : 2, 4); }
  }

  // how long the telling takes to come to rest
  const measure = L => L.reduce((a, l) => a + 7 * l[1] + l[3], 0), REST = 196, rest = L => (REST + measure(L) - 150) / SPEED;

  function draw(rep, pal) {
    const c = rep.recap; if (S.r !== rep) Object.assign(S, { r: rep, at: U.menuT, skip: 0, L: lines(c), beat: 0 });
    const t = U.menuT - S.at + S.skip, col = fellowCol(Expedition.hero.fw);
    if (S.beat === 0 && t > .1) { S.beat = 1; sfx('win'); } else if (S.beat === 1 && t > PARADE) { S.beat = 2; sfx('ult'); sfx('win'); }
    scene(c, t, col);
    // the telling climbs a darkened column at the left, and comes to rest at its last words
    const x = 20, w = 318, top = 92, bot = 340, mid = x + w / 2;
    ctx.globalAlpha = .72; box('#0c0818', x, top, w, bot - top); ctx.globalAlpha = 1; box(col, x, top, w, 3); box(col, x, bot - 3, w, 3);
    ctx.save(); ctx.beginPath(); ctx.rect(x, top + 4, w, bot - top - 8); ctx.clip();
    let y = bot - 40 - Math.min(t * SPEED, REST + measure(S.L) - 150);
    for (const [s, k0, ci, gap] of S.L) { let k = k0; while (k > 1 && textW(s, k) > w - 20) k--; if (s && y > top - 30 && y < bot) T2(s, mid, Math.round(y), ci, k, ['#0c0818', '#e0a850', '#fff6dc'], 'c'); y += 7 * k0 + gap; }
    ctx.restore();
    const word = c.champ ? 'CHAMPIONS!' : 'VICTORY!';
    Verdict.word({ kind: 'win', word }, t, 18, 8);
  }
  // a press on the way: first the telling is brought to its end, then the page is left
  function press() { const t = U.menuT - S.at + S.skip, end = Math.max(PARADE, rest(S.L || [])); if (t < 1) return true; if (t < end) { S.skip += end - t; sfx('page'); return true; } return false; }
  const done = () => U.menuT - S.at + S.skip >= Math.max(PARADE, rest(S.L || []));
  return { record, draw, press, done, lines, PARADE };
})();
