'use strict';
// ===== Combat visuals (stones, areas, summons, awakened regalia) and the Combat Laboratory =====
D.mstone = (g, o) => { const f = o.f || 0; // a tall rune crystal: shape and pulse set it apart from treasure gems
  g.r(2, 7, 1, 2, 1); g.r(2, 6, 2, 4, 2); g.r(2, 5, 4, 6, 7); g.r(2, 6, 11, 4, 2); g.r(2, 7, 13, 2, 1);
  g.r(1, 6, 4, 4, 7); g.r(0, 7, 5, 2, 5); g.p(2, 7, 6 + (f % 3)); g.p(2, 8, 8 - (f % 3));
  if (f === 0) { g.p(2, 2, 3); g.p(2, 13, 11); } if (f === 1) { g.p(2, 13, 3); g.p(2, 2, 11); } if (f === 2) { g.p(2, 1, 7); g.p(2, 14, 7); } };

function drawDiamond(x, y, col, core) {
  rectF(col, x, y - 4, 1, 9); rectF(col, x - 1, y - 2, 3, 5); rectF(col, x - 2, y - 1, 5, 3); if (core) rectF(core, x, y - 1, 1, 3);
}

// ---------- areas on the floor: warnings, fields, mines ----------
function drawCombatGround() {
  const pal = G.pal, fl = Math.floor(G.time * 10) % 2;
  for (const g of G.fx) if (g.k === 'ghost') { // Phantom Army: duplicates rushing out along the corridors
    const q = g.own, far = (1 - g.t / g.dur) * g.len * TS / DSP[g.d], gd = faceOf(g.d), spr = Spr.get('warrior', [pal[1], pal[2], pal[1]], { cls: q.cls, cos: q.cos, dir: gd === 3 ? 1 : gd, frame: fl });
    for (const lag of [0, 14]) if (far > lag) blit(ctx, spr, Math.round(g.x + DX[g.d] * DSP[g.d] * (far - lag) - 8), Math.round(g.y + DY[g.d] * DSP[g.d] * (far - lag) - 11), gd === 3);
  }
  for (const f of G.fields) for (const [a, b] of f.tiles) {
    if (f.fire) ctx.drawImage(Spr.get('fireT', pal, { f: Math.floor(G.time * 10 + a) % 2 }), a * TS, b * TS);
    else { const s = (a * 3 + b * 5 + Math.floor(G.time * 8)) % 4; rectF(pal[1], a * TS + 2 + s, b * TS + 3, 2, 2); rectF(pal[2], a * TS + 11 - s, b * TS + 10, 2, 2); rectF(pal[1], a * TS + 7, b * TS + 6 + s, 2, 2); }
  }
  if (G.runes) drawAscGround();
  if (typeof MysticArms !== 'undefined') MysticArms.ground();
  for (const w of G.warns) if (!w.u) for (const [a, b] of w.tiles) { rectF(pal[1], a * TS, b * TS, TS, 1); rectF(pal[1], a * TS, b * TS + 15, TS, 1); rectF(pal[1], a * TS, b * TS, 1, TS); rectF(pal[1], a * TS + 15, b * TS, 1, TS); if (fl) rectF(pal[1], a * TS + 5, b * TS + 5, 6, 6); }
  for (const m of G.mines) { const X = m.tx * TS, Y = m.ty * TS, armed = m.arm <= 0; rectF(pal[0], X + 4, Y + 8, 9, 6); rectF(pal[2], X + 5, Y + 9, 7, 4); rectF(pal[1], X + 7, Y + 6, 3, 3); if (armed && fl) rectF(pal[2], X + 8, Y + 4, 1, 2); }
}
function drawMinion(m) {
  if (m.look) return drawFriend(m);
  if (m.guard > 0) { const x = Math.round(m.x), y = Math.round(m.y), c = Math.floor(G.time * 6) % 2 ? G.pal[2] : G.pal[1]; rectF(c, x - 8, y - 6, 1, 10); rectF(c, x + 7, y - 6, 1, 10); rectF(c, x - 6, y - 10, 12, 1); }   // spectral armour
  const pal = G.pcolors ? [G.pal[0], colOf(m.own), G.pal[2]] : G.pal;
  ctx.drawImage(Spr.get('m_skeleton', m.flash > 0 ? [G.pal[2], G.pal[0], G.pal[1]] : pal, { f: Math.floor(G.time * 6) % 2 }), Math.round(m.x - 8), Math.round(m.y - 9));
  rectF(G.pcolors ? colOf(m.own) : G.pal[2], Math.round(m.x - 2), Math.round(m.y + 7), 4, 1);
}

// ---------- awakened presentation: afterimages, countdown, HUD ----------
function drawAfterimages(p, frame, f) { // hard-edged single-colour silhouettes of where the warrior just was
  const t = p.trail || (p.trail = []), last = t[t.length - 1];
  if (!last || G.time - last.at > .06 || G.time < last.at) { t.push({ x: p.x, y: p.y, at: G.time }); if (t.length > 4) t.shift(); }
  const spr = Spr.get('warrior', [G.pal[1], G.pal[1], G.pal[1]], { cls: p.cls, cos: p.cos, dir: f, frame });
  for (let i = 0; i < t.length - 1; i += 2) { const o = t[i]; if (Math.hypot(o.x - p.x, o.y - p.y) < 3) continue; ctx.save(); ctx.translate(Math.round(o.x), Math.round(o.y + 5)); ctx.scale(1.25, 1.25); blit(ctx, spr, -8, -16, p.dir === 3); ctx.restore(); }
}
const awBlink = p => p.aw.t <= CFG.awaken.warn && Math.floor(G.time * 8) % 2;
function drawAwakenTimer(p) { // everyone on screen can see how long to keep running
  T2(String(Math.ceil(p.aw.t)), Math.round(p.x), Math.round(p.y - 30), awBlink(p) ? 1 : 2, 1, G.pal, 'c');
}
function awakenHUD(p, x, pal) {
  const col = awBlink(p) ? 1 : 2;
  T2(Math.max(0, p.aw.t).toFixed(1), x + 122, 1, col, 2, pal);
  rectF(pal[1], x + 104, 17, 84, 7); rectF(pal[0], x + 105, 18, 82, 5); rectF(pal[col], x + 105, 18, Math.max(0, Math.round(82 * p.aw.t / CFG.awaken.time)), 5);
  T2(p.aw.used ? 'INVINCIBLE' : 'ULT READY', x + 146, 25, 2, 1, pal, 'c');
}

// ---------- the Awakening motif, transposed into each world's key ----------
{
  const run = (notes, du, step) => notes.map((n, i) => [i * step, n, du]);
  MSE.register({ format: 'MMS', version: 1, id: 'awakening', title: 'Mystic Awakening', state: 'awaken', bpm: 176, stepsPerBeat: 4, beatsPerBar: 4, loopStartBar: 0, loopEndBar: 4,
    channels: { pulse1: { instrument: 'dark_lead', super: [[0, 'trumpet_section-12'], [2, 'brass_and_strings-12']], order: ['A', 'B', 'A', 'C'] }, pulse2: { instrument: 'hollow_organ', super: 'strings_spiccato', order: ['R', 'S', 'R', 'S'], volume: .7 }, triangle: { instrument: 'dungeon_bass', super: 'pick_bass', order: ['T', 'U', 'T', 'U'] }, noise: { instrument: 'battle_drums', order: ['N', 'N', 'N', 'N'] } },
    patterns: {
      pulse1: { A: [[0, 'D5', 3], [3, 'D5', 1], [4, 'A5', 4], [8, 'G5', 2], [10, 'A5', 2], [12, 'D6', 4]], B: [[0, 'C6', 3], [3, 'C6', 1], [4, 'A#5', 4], [8, 'A5', 2], [10, 'G5', 2], [12, 'A5', 4]], C: [[0, 'D6', 2], [2, 'C6', 2], [4, 'A#5', 2], [6, 'A5', 2], [8, 'C#6', 8]] },
      pulse2: { R: run(['D4', 'A4', 'D5', 'A4', 'D4', 'A4', 'D5', 'A4', 'D4', 'A4', 'D5', 'A4', 'D4', 'A4', 'D5', 'A4'], 1, 1), S: run(['A#3', 'F4', 'A#4', 'F4', 'A#3', 'F4', 'A#4', 'F4', 'A3', 'E4', 'A4', 'E4', 'A3', 'E4', 'A4', 'E4'], 1, 1) },
      triangle: { T: run(['D2', 'D3', 'D2', 'D3', 'D2', 'D3', 'D2', 'D3'], 2, 2), U: run(['A#2', 'A#3', 'A#2', 'A#3', 'A2', 'A3', 'A2', 'A3'], 2, 2) },
      noise: { N: [[0, 'KCK', 1], [2, 'HAT', 1], [4, 'SNR', 1], [6, 'HAT', 1], [8, 'KCK', 1], [10, 'KCK', 1], [12, 'SNR', 1], [14, 'HAT', 1]] }
    } });
  // the Decaf awakening: not the same tune slowed down. A pedal D under a creeping chromatic pad, a heartbeat, and the Awakening motif stretched into something that waits.
  MSE.register({ format: 'MMS', version: 1, id: 'awakening_dc', title: 'Mystic Awakening (Decaf)', state: 'awaken', bpm: 84, stepsPerBeat: 4, beatsPerBar: 4, loopStartBar: 0, loopEndBar: 8,
    channels: { pulse1: { instrument: 'ghost_voice', super: [[0, 'solo_voice'], [4, 'horn_section-12']], order: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'], volume: .75 }, pulse2: { instrument: 'murk_pad', super: 'choir_dark', order: ['A', 'B', 'C', 'D', 'A', 'E', 'F', 'G'], volume: .55 }, aux: { instrument: 'warm_pad', super: 'strings_slow-12', order: ['A', 'A', 'B', 'B', 'A', 'A', 'C', 'C'], volume: .42 }, triangle: { instrument: 'drone_bass', super: 'bowed_bass', order: ['A', 'A', 'B', 'B', 'A', 'A', 'C', 'C'], volume: .9 }, noise: { instrument: 'battle_drums', super: 'ritual', order: ['A', 'B', 'A', 'B', 'A', 'B', 'A', 'C'], volume: .55 } },
    patterns: {
      pulse1: { A: [[0, 'D5', 3], [4, 'A5', 8]], B: [[0, 'G#5', 4], [4, 'A5', 4], [10, 'F5', 6]], C: [[0, 'G5', 6], [8, 'A#5', 8]], D: [[0, 'A5', 4], [4, 'G5', 4], [8, 'F5', 4], [12, 'D#5', 4]], E: [[0, 'D5', 3], [4, 'A5', 4], [8, 'D6', 8]], F: [[0, 'C#6', 4], [4, 'D6', 4], [10, 'A5', 6]], G: [[0, 'C#6', 8], [8, 'E6', 8]], H: [[0, 'F6', 4], [4, 'E6', 12]] },
      pulse2: { A: [[0, 'A3', 16]], B: [[0, 'A3', 8], [8, 'G#3', 8]], C: [[0, 'A#3', 16]], D: [[0, 'A#3', 8], [8, 'A3', 8]], E: [[0, 'A3', 12], [12, 'A#3', 4]], F: [[0, 'E4', 16]], G: [[0, 'E4', 8], [8, 'F4', 8]] },
      aux: { A: [[0, 'F4', 16]], B: [[0, 'G4', 16]], C: [[0, 'C#5', 16]] },
      triangle: { A: [[0, 'D2', 16]], B: [[0, 'D#2', 16]], C: [[0, 'A2', 16]] },
      noise: { A: [[0, 'KCK', 2, { vol: .62 }], [3, 'KCK', 1, { vol: .42 }], [8, 'TOM', 2, { vol: .26 }]], B: [[0, 'KCK', 2, { vol: .62 }], [3, 'KCK', 1, { vol: .42 }], [8, 'TOM', 2, { vol: .26 }], [12, 'TOM', 1, { vol: .22 }], [14, 'TOM', 1, { vol: .3 }]], C: [[0, 'CRS', 2, { vol: .3 }], [4, 'TOM', 1, { vol: .26 }], [8, 'TOM', 1, { vol: .3 }], [10, 'TOM', 1, { vol: .34 }], [12, 'TOM', 1, { vol: .4 }], [13, 'TOM', 1, { vol: .46 }], [14, 'TOM', 1, { vol: .52 }], [15, 'TOM', 1, { vol: .58 }]] }
    } });
  const PITCH = { C: 0, 'C#': 1, DB: 1, D: 2, 'D#': 3, EB: 3, E: 4, F: 5, 'F#': 6, GB: 6, G: 7, 'G#': 8, AB: 8, A: 9, 'A#': 10, BB: 10, B: 11 };
  for (const [name, set] of Object.entries(MSE.sets())) {
    const e = set.explore, song = MSE.songs[typeof e === 'string' ? e : e && e.id];
    const root = song && song.key ? PITCH[String(song.key).split(' ')[0].toUpperCase()] : undefined;
    let tr = root === undefined ? 0 : root - 2 + ((e && e.tr) || 0); tr = ((tr % 12) + 17) % 12 - 5;
    set.awaken = { id: /^d(default|w\d+)$/.test(name) ? 'awakening_dc' : /^a(default|w\d+)$/.test(name) ? 'awakening_adv' : 'awakening', tr };
  }
}

// ---------- awakened regalia: each form combines its own two pieces ----------
function drawAwakenBack(p) {
  const L = kitOf(p).look, x = Math.round(p.x), y = Math.round(p.y), pal = G.pal, f = Math.floor(G.time * 6) % 2;
  if (L.includes('wings')) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { rectF(pal[2], x + s * (6 + i * 2) - 1, y - 10 + i * 2 - f * (i > 1 ? 1 : 0), 2, 7 - i); rectF(pal[1], x + s * (6 + i * 2) - 1, y - 4 + i - f * (i > 1 ? 1 : 0), 2, 2); }
  if (L.includes('cloak')) { rectF(pal[1], x - 9, y - 4, 18, 9); for (let i = 0; i < 5; i++) rectF(pal[1], x - 9 + i * 4, y + 5, 2, 2 + ((i + f) % 2) * 2); }
  if (L.includes('echo')) for (const s of [-1, 1]) { const ox = x + s * 9; rectF(pal[1], ox - 2, y - 7 + f, 4, 4); rectF(pal[1], ox - 3, y - 3 + f, 6, 7); }
  if (L.includes('flames')) for (let i = 0; i < 7; i++) { const h = 6 + ((i * 3 + Math.floor(G.time * 14)) % 5) * 2; rectF(i % 2 ? pal[2] : pal[1], x - 10 + i * 3, y + 6 - h, 2, h); }
}
function drawAwakenFront(p) {
  const L = kitOf(p).look, x = Math.round(p.x), y = Math.round(p.y), pal = G.pal, top = y - 16;
  if (L.includes('crown')) { rectF(pal[2], x - 5, top + 2, 10, 2); for (const k of [-5, -1, 3]) rectF(pal[2], x + k, top - 1, 2, 3); rectF(pal[1], x - 1, top + 2, 2, 2); }
  if (L.includes('horns')) for (const s of [-1, 1]) { rectF(pal[2], x + s * 6 - 1, top + 2, 2, 3); rectF(pal[2], x + s * 8 - 1, top - 1, 2, 4); }
  if (L.includes('antlers')) for (const s of [-1, 1]) { rectF(pal[2], x + s * 4 - 1, top - 2, 1, 6); rectF(pal[2], x + s * 6 - 1, top - 1, 3, 1); rectF(pal[2], x + s * 8 - 1, top - 4, 1, 4); }
  if (L.includes('halo')) { rectF(pal[2], x - 5, top - 3, 10, 1); rectF(pal[2], x - 7, top - 2, 2, 1); rectF(pal[2], x + 5, top - 2, 2, 1); rectF(pal[2], x - 5, top - 1, 10, 1); }
  if (L.includes('hat')) { rectF(pal[1], x - 6, top + 2, 12, 2); rectF(pal[1], x - 3, top - 2, 6, 4); rectF(pal[1], x - 1, top - 5, 3, 3); rectF(pal[2], x - 1, top, 2, 2); }
  if (L.includes('hood')) { rectF(pal[1], x - 5, top + 1, 10, 3); rectF(pal[1], x - 6, top + 3, 2, 6); rectF(pal[1], x + 4, top + 3, 2, 6); rectF(pal[2], x - 3, top + 6, 2, 1); rectF(pal[2], x + 1, top + 6, 2, 1); }
  if (L.includes('pauldrons')) for (const s of [-1, 1]) { rectF(pal[2], x + s * 7 - 2, y - 5, 5, 4); rectF(pal[1], x + s * 7 - 2, y - 3, 5, 1); rectF(pal[2], x + s * 8 - 1, y - 8, 2, 3); }
  if (L.includes('goggles')) { rectF(pal[2], x - 5, top + 6, 4, 3); rectF(pal[2], x + 1, top + 6, 4, 3); rectF(pal[0], x - 4, top + 7, 2, 1); rectF(pal[0], x + 2, top + 7, 2, 1); }
  if (L.includes('runes')) for (let k = 0; k < 3; k++) { const a = G.time * 3 + k * 2.09; drawDiamond(Math.round(x + Math.cos(a) * 12), Math.round(y - 4 + Math.sin(a) * 6), pal[2], pal[1]); }
}

// ---------- Combat Laboratory (Settings > COMBAT LAB) ----------
// Three dummies, breakable walls, no clock. L/R: change warrior, Y: take a Mystic Stone, START: pause/quit.
let LAB = null;
function startLab(cls) {
  startMatch({ lab: true, cls: cls === undefined ? U.sel : cls, seed: 777 });
  G.lab = true; G.dur = 1e9; G.sched = []; G.extraDropT = 1e9; G.stoneT = 1e9; G.enemies.length = 0; G.items.length = 0; G.W.traps.length = 0; G.W.spawners.length = 0; G.W.chests.length = 0; G.haz.fill(0);
  for (let y = 2; y <= 10; y++) for (let x = 2; x <= 18; x++) setTile(x, y, T.FLOOR);
  setTile(9, 4, T.WALL); setTile(9, 5, T.WALL); setTile(6, 8, T.CRACK); setTile(7, 8, T.CRATE); setTile(8, 8, T.BARREL);
  const at = [[3, 5], [8, 5], [8, 3], [13, 6]];
  G.players.forEach((p, i) => { p.x = at[i][0] * TS + 8; p.y = at[i][1] * TS + 8; p.safeX = p.x; p.safeY = p.y; p.stones = 0; p.inv = 0; p.ai = false; p.dummy = i > 0; });
  G.players[0].dir = 1; LAB = { log: '' };
}
function updateLab() {
  const p = G.players[0];
  for (let i = 1; i < 4; i++) { const q = G.players[i]; q.cd = 1; q.sh = 0; if (q.hp < q.maxhp && (q.flash <= 0)) { q.labT = (q.labT || 0) + 1 / 60; if (q.labT > 2.5) { q.hp = q.maxhp; q.labT = 0; } } if (!q.alive) { respawn(q); q.stones = 0; q.inv = 0; } }
  p.mana = Math.min(CFG.mana, p.mana + 8 / 60); if (p.hp < 40) p.hp = p.maxhp;
  if (Input.pressed('nextw') || Input.pressed('prevw')) { startLab((p.cls + (Input.pressed('nextw') ? 1 : 15)) % 16); return true; }
  if (Input.pressed('interact')) { takeStone(p); p.mana = CFG.mana; }
  return false;
}
// the dummies never read the gamepad
const _humanControl = humanControl;
humanControl = function () { return this && this.dummy ? { mx: 0, my: 0, attack: false, spec: false, block: false, swap: 0, interact: false } : _humanControl.call(this); };
function drawLab() {
  const p = G.players[0], k = kitOf(p), pal = G.pal;
  const a = abilityFor(p, 'normal'), b = abilityFor(p, 'charged'), m = abilityFor(p, 'magic'), n = abilityFor(p, 'cmagic');
  const row = (key, ab) => key + ' ' + ab.n + '  DMG ' + ab.d + (ab.r ? ' R' + ab.r : '') + (ab.mp ? ' MP' + ab.mp : '') + (ab.ch ? ' CHG' + ab.ch : '') + ' CD' + ab.cd;
  box(8, VH - 112, 420, 104, pal);
  const lines = ['COMBAT LAB - ' + k.name + (p.aw ? ' / ' + k.form : ''), row('A ', a), row('A+', b), row('X ', m), row('X+', n), 'B  ' + defOf(p).n + ' GUARD ' + (defOf(p).shown || defOf(p).cost) + (defOf(p).hold ? '/S' : ''), 'HP ' + Math.round(p.hp) + ' MP ' + Math.round(p.mana) + ' GUARD ' + Math.round(p.shieldE) + (p.aw ? ' TIME ' + p.aw.t.toFixed(1) : ' STONES ' + p.stones) + (G.lastHit ? '  LAST HIT ' + G.lastHit.dmg : ''), 'L/R WARRIOR  Y STONE  START QUIT'];
  lines.forEach((s, i) => T2(s, 18, VH - 104 + i * 12, i === 0 ? 2 : 1, 1, pal));
}

// ---------- pre-match screen: who is in the ring ----------
const VS_TIME = 2.6, VS_WAR = 6, VS_SKIP = .5, VS_CRY = .6;   // the last moments shout FIGHT
function startVersus() { U.screen = 'versus'; U.vsT = 0; }
function updateVersus(dt) {
  const before = U.vsT, cry = (G.teams ? VS_WAR : VS_TIME) - VS_CRY; U.vsT += dt;
  if (before < cry && U.vsT >= cry) sfx('rush');
  const any = Input.pressed('attack') || Input.pressed('start');
  if (U.vsT >= (G.teams ? VS_WAR : VS_TIME) || (U.vsT > VS_SKIP && any)) { U.screen = 'game'; return; }
  if (Input.pressed('block') && U.vsT > VS_SKIP) { U.screen = 'game'; }
}
// the world's own arena: bricks, a floor to stand on and two torches
function vsArena(s, pal, floor) {
  ctx.drawImage(backdrop(G.worldIdx), 0, 0);
  for (let x = 44, i = 0; x < VW - 44; x += 40, i++) ctx.drawImage(Spr.get('floor', pal, { v: i % 4 }), x, floor, Math.min(40, VW - 44 - x), 40);
  rectF(s.gold, 44, floor, VW - 88, 3); rectF(s.lo, 44, floor + 40, VW - 88, 5);
  torch(70, 60, s, 0, 1.2); torch(VW - 70, 60, s, 1, 1.2);
}
function drawVersus() {
  const pal = G.pal, s = shades(G.worldIdx), t = U.vsT, quest = G.stage && !G.adv ? OBJ[G.stage.type] : null, mode = quest ? { name: quest.name, desc: quest.tip } : MODES.find(m => m.id === G.mode) || MODES[0], who = quest ? G.players.slice(0, 3) : G.players;
  const still = Realms.still(), fit = (text, x, y, col, k, w) => { while (k > 1 && textW(text, k) > w) k--; T2(text, x, y, col, k, pal, 'c'); };
  vsArena(s, pal, G.teams ? 424 : 296);
  if (G.teams) rectF(s.bg, 126, 154, VW - 252, 270);
  banner(G.champ ? mode.name + ": CHAMPION'S TRIAL" : mode.name, 8, s, G.champ ? 2 : 4);
  fit(WORLDS[G.worldIdx].name + (G.house ? '   ' + G.house.name : '') + (G.quick && U.series && U.series.n > 1 ? '   ROUND ' + U.series.r + ' OF ' + U.series.n : ''), VW / 2, 68, s.gold, 3, 560);
  if (G.teams) Teams.versus(t);
  const cw = 168, gap = 12, x0 = (VW - (cw * who.length + gap * (who.length - 1))) / 2;
  if (!G.teams) who.forEach((p, i) => {
    // the warriors run in from both sides and turn to face the hall
    const e = still ? 1 : clamp((t - .1 - i * .12) / .45, 0, 1); if (e <= 0) return;
    const left = i < who.length / 2, home = x0 + i * (cw + gap) + cw / 2, cx = Math.round(home + (left ? -1 : 1) * (1 - e) * (1 - e) * 420), running = e < 1, me = !G.tv && p.id === (G.me || 0), col = colOf(p);
    const bob = Math.floor(t * (running ? 10 : 3)) % 2, size = 144;
    rectF(s.bg, cx - 50, 300, 100, 10); rectF(col, cx - 56, 312, 112, 8);
    ctx.drawImage(Spr.get('warrior', [pal[0], col, pal[2]], { cls: p.cls, cos: p.cos || 0, dir: running ? left ? 3 : 1 : 2, frame: bob }), cx - size / 2, 306 - size - (running ? bob * 4 : 0), size, size);
    if (e < 1) return;
    plate(home - cw / 2, 344, cw, 112, me ? s.l : s.stone, s.bg);
    rectF(col, home - cw / 2 + 8, 350, cw - 16, 22);
    const tag = me ? 'YOU' : p.band ? p.band.replace(/^THE /, '') : quest ? 'COMPANION' : p.ai ? 'CPU' : 'P' + (p.id + 1); T2(tag, home, 354, 0, textW(tag, 2) > cw - 20 ? 1 : 2, pal, 'c');
    const kit = KITS[p.cls];
    fit(kit.name, home, 380, s.l, 2, cw - 8);
    fit(kit.def.n, home, 404, s.dim, 2, cw - 8);
    T2('AWAKENS AS', home, 426, s.dim, 1, pal, 'c');
    fit(kit.form, home, 438, s.gold, 2, cw - 8);
  });
  const line = G.lms ? 'ONE LIFE EACH. THE LAST FELLOWSHIP STANDING PLACES FIRST' : G.brk ? 'ALL THREE MUST WALK OUT. FIRST FELLOWSHIP HOME PLACES FIRST' : G.championship ? 'THE MOST DOMINION PLACES FIRST' : G.teams && !G.stage && mode.id === 'survival' ? 'FIVE WAVES. THE LAST SIDE STANDING TAKES IT.' : mode.desc;
  plate(48, 468, VW - 96, 36, s.stone, s.bg); fit(line, VW / 2, 479, s.l, 2, VW - 124);
  T2('SEED ' + (G.seed || ''), 52, VH - 22, s.dim, 1, pal);
  if (t > VS_SKIP) T2('PRESS ANY BUTTON', VW - 52, VH - 26, Math.floor(t * 3) % 2 ? s.l : s.dim, 2, pal, 'r');
  const cry = t - ((G.teams ? VS_WAR : VS_TIME) - VS_CRY);
  if (cry >= 0) {
    const e = still ? 1 : clamp(cry / .15, 0, 1), y = 148 - Math.round((1 - e) * 60);
    plate(VW / 2 - 190, y - 14, 380, 92, s.gold, s.bg);
    T2('FIGHT!', VW / 2 + 5, y + 5, s.lo, 9, pal, 'c'); T2('FIGHT!', VW / 2, y, Math.floor(t * 12) % 2 && !still ? s.gold : s.l, 9, pal, 'c');
  }
}
