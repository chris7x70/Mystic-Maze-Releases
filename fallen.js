'use strict';
// ===== A warrior who falls for good: sixteen deaths, one for each calling, and the life force leaving the maze =====
// Last Man Standing, the Trial of Champions and Survival. Drawing, sound and a moment of slow time; it decides nothing.
const Fallen = (() => {
  const S = { g: null, list: [], slow: 0 };
  const DUR = 3.2, SLOW = 2.4;   // the camera stays only while the game all but stands still
  const cut = u => Math.max(0, Math.min(1, u)), ease = u => u * u * (3 - 2 * u), hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  function mine() { if (S.g !== G) Object.assign(S, { g: G, list: [], slow: 0 }); }
  const counts = () => G.mode === 'last' || G.mode === 'survival' || !!G.lms;

  // called by killPlayer(), and on a second device when the news of it arrives (lan.js)
  function fall(p, told) {
    mine(); if (!told && !counts() || p.benched) return;
    const left = G.players.filter(q => q.alive && !q.benched).length;
    S.list.push({ x: p.x, y: p.y, cls: p.cls, cos: p.cos || 0, col: colOf(p), t: 0, left, seed: p.id * 17 + p.cls, beat: 0 });
    if (!G.auto) S.slow = SLOW;
    G.shake = Math.max(G.shake, .45); sfx('boom'); sfx('ult');
  }
  // the sound of each part; returns how fast the game itself should run
  function tick(dt) {
    mine();
    for (const d of S.list) { d.t += dt; if (d.beat === 0 && d.t > .45) { d.beat = 1; sfx(SOUND[d.cls] || 'slam'); G.shake = Math.max(G.shake, .3); } else if (d.beat === 1 && d.t > 1.5) { d.beat = 2; sfx('rush'); sfx('secret'); } }
    S.list = S.list.filter(d => d.t < DUR);
    if (S.slow > 0) { S.slow -= dt; return .2; }
    return 1;
  }
  const SOUND = ['slam', 'swing', 'fire', 'rush', 'collapse', 'win', 'die', 'boom', 'rush', 'win', 'collapse', 'fire', 'swing', 'collapse', 'secret', 'boom'];

  // ---------- drawing helpers, in the maze's own measure ----------
  const px = (x, y, s, c) => rectF(c, Math.round(x - s / 2), Math.round(y - s / 2), s, s);
  const ring = (x, y, r, c, s, n = 36, flat = .6) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; px(x + Math.cos(a) * r, y + Math.sin(a) * r * flat, s, c); } };
  const burst = (x, y, u, n, reach, c1, c2, s, fall = 0) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + hash(i) * .6, r = reach * (.4 + hash(i + 9)) * u; px(x + Math.cos(a) * r, y + Math.sin(a) * r * .7 + fall * u * u, s, i % 2 ? c1 : c2); } };
  const rise = (x, y, u, n, spread, high, c1, c2, s) => { for (let i = 0; i < n; i++) { const k = (u * 1.6 + hash(i)) % 1; px(x + (hash(i + 3) - .5) * spread + Math.sin(k * 9 + i) * 3, y - k * high, s, i % 2 ? c1 : c2); } };
  const body = (d, x, y, size, alpha = 1, dir = 2) => { if (alpha <= 0) return; ctx.globalAlpha = Math.min(1, alpha); ctx.drawImage(Spr.get('warrior', [G.pal[0], d.col, G.pal[2]], { cls: d.cls, cos: d.cos, dir, frame: Math.floor(d.t * 8) % 2 }), Math.round(x - size / 2), Math.round(y - size / 2), size, size); ctx.globalAlpha = 1; };
  const line = (x0, y0, x1, y1, c, s) => { const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / s)); for (let i = 0; i <= n; i++) px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, s, c); };

  // one for each calling. u runs 0 to 1 over the death itself; d is the fallen; L is the light colour, C the Fellowship's
  const DEATHS = [
    // KNIGHT: the armor flies apart and the sword stands in the ground
    (d, x, y, u, L, C) => { for (let i = 0; i < 9; i++) { const a = -3.14 * (i + .5) / 9, v = 30 + hash(i) * 26, X = x + Math.cos(a) * v * u * 1.3, Y = Math.min(y + 8 + hash(i + 2) * 8, y + Math.sin(a) * v * u * 2 + 90 * u * u); rectF(i % 3 ? C : L, Math.round(X), Math.round(Y), 5, 4); } const h = y - 46 * (1 - ease(cut((u - .35) / .4))); if (u > .35) { rectF(L, x - 2, h - 18, 4, 22); rectF(C, x - 8, h - 20, 16, 3); rectF(L, x - 1, h - 27, 3, 7); if (u > .75) ring(x, y + 5, (u - .75) * 120, L, 2); } },
    // RANGER: a volley goes straight up and comes down all around
    (d, x, y, u, L, C) => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, r = 16 + hash(i) * 26, q = cut((u - .25 - hash(i + 5) * .2) / .35); if (u < .45) { const h = y - cut(u / .4) * 190 - i * 3; rectF(L, x + (i - 8) * 2, h, 2, 9); } if (q > 0) { const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * .65, h = Y - 150 * (1 - q); line(X + 4 * (1 - q), h - 12, X, h, L, 2); px(X + 5 * (1 - q), h - 13, 3, C); if (q >= 1) px(X, Y + 1, 4, C); } } },
    // WIZARD: the spells get out: a rune circle, stars that orbit and fall back into one point
    (d, x, y, u, L, C) => { ring(x, y, 34, C, 2, 40); ring(x, y, 26, L, 2, 12); const r = 52 * (u < .6 ? ease(u / .6) : 1 - ease((u - .6) / .4)); for (let i = 0; i < 8; i++) { const a = i * .785 + u * 11, X = x + Math.cos(a) * r, Y = y - 8 + Math.sin(a) * r * .6; rectF(i % 2 ? L : C, X - 4, Y - 1, 9, 3); rectF(i % 2 ? L : C, X - 1, Y - 4, 3, 9); } rectF(C, x - 8 + Math.sin(u * 9) * 8, y - 40 + u * 44, 16, 4); rectF(C, x - 4 + Math.sin(u * 9) * 8, y - 48 + u * 44, 8, 8); if (u > .9) burst(x, y - 8, (u - .9) * 10, 24, 60, L, C, 4); },
    // ROGUE: gone in smoke, the loot left spilling
    (d, x, y, u, L, C) => { for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 6 + u * (18 + hash(i) * 22), s = Math.max(2, Math.round(12 * (1 - u) + hash(i) * 6)); px(x + Math.cos(a) * r, y - 4 + Math.sin(a) * r * .6 - u * 14, s, i % 2 ? '#8a8a92' : '#4a4a52'); } for (let i = 0; i < 12; i++) { const a = i * .52, v = 20 + hash(i) * 34; px(x + Math.cos(a) * v * u, Math.min(y + 10, y + Math.sin(a) * v * u * .5 - 60 * u + 100 * u * u), 4, '#F2C53D'); } const h = y - 50 + 56 * ease(cut(u / .5)); rectF(L, x - 1, h - 10, 3, 12); rectF(C, x - 5, h - 12, 11, 3); },
    // BARBARIAN: one last roar that cracks the floor, and the axe buried in it
    (d, x, y, u, L, C) => { for (let i = 0; i < 3; i++) { const q = u * 1.7 - i * .3; if (q > 0 && q < 1) ring(x, y - 4, q * 80, i ? C : L, 4); } for (let i = 0; i < 7; i++) { let X = x, Y = y + 6; const a = i * .9 + .3; for (let k = 0; k < cut(u * 2) * 8; k++) { X += Math.cos(a) * 6 + (hash(i * 9 + k) - .5) * 7; Y += Math.sin(a) * 4 + (hash(i * 7 + k) - .5) * 5; px(X, Y, 3, '#000000'); px(X + 1, Y - 2, 2, C); } } const s = u < .5 ? u * 40 : 20, ax = x + (u < .5 ? Math.cos(s) * 34 * (1 - u * 2) : 0), ay = u < .5 ? y - 56 * Math.sin(u * 6.28) - 8 : y - 6; rectF(C, ax - 2, ay - 12, 4, 20); rectF(L, ax + 2, ay - 12, 9, 11); rectF(L, ax - 11, ay - 10, 9, 7); },
    // PALADIN: a cross of holy light and wings that carry the soul up
    (d, x, y, u, L, C) => { const h = ease(cut(u / .35)); ctx.globalAlpha = .75; rectF('#FFE7A0', x - 5, y - 90 * h, 10, 100 * h); rectF('#FFE7A0', x - 34 * h, y - 58 * h, 68 * h, 9); ctx.globalAlpha = 1; const up = ease(cut((u - .3) / .7)) * 46, flap = Math.sin(u * 16) * 8; for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const len = 22 - i * 2; line(x + s * 7, y - 8 - up + i * 3, x + s * (7 + len * h), y - 24 - up + i * 6 - flap * (1 - i / 7), i % 2 ? L : '#FFE7A0', 3); } ring(x, y - 30 - up, 9, '#FFE7A0', 3, 18, .4); },
    // NECROMANCER: the dead reach up to take their master back
    (d, x, y, u, L, C) => { ctx.globalAlpha = .8; for (let i = 0; i < 4; i++) rectF('#000000', x - 22 + i * 3, y + 2 + i * 2, 44 - i * 6, 2); ctx.globalAlpha = 1; for (let i = 0; i < 6; i++) { const X = x + Math.cos(i * 1.05) * 22, Y = y + 8 + Math.sin(i * 1.05) * 7, h = ease(cut(u * 2 - hash(i) * .5)) * (20 + hash(i) * 14) * (u > .75 ? 1 - (u - .75) * 4 : 1); if (h > 1) { rectF('#cfe8c0', X - 2, Y - h, 4, h); for (const f of [-4, 0, 4]) rectF('#cfe8c0', X + f - 1, Y - h - 6, 2, 7); } } for (let i = 0; i < 3; i++) { const a = u * 9 + i * 2.09, X = x + Math.cos(a) * 30, Y = y - 22 + Math.sin(a) * 12 - u * 8; rectF('#7CFF6B', X - 5, Y - 5, 10, 8); rectF('#000000', X - 3, Y - 2, 2, 2); rectF('#000000', X + 1, Y - 2, 2, 2); rectF('#7CFF6B', X - 3, Y + 3, 6, 2); } },
    // ALCHEMIST: every flask in the bag goes off at once
    (d, x, y, u, L, C) => { const cols = ['#7CFF6B', '#FF6BD0', '#6BD0FF', '#FFD24A']; for (let i = 0; i < 6; i++) { const q = (u - i * .12) / .35, a = i * 2.3, X = x + Math.cos(a) * 26 * (i ? 1 : 0), Y = y - 8 + Math.sin(a) * 16 * (i ? 1 : 0); if (q > 0 && q < 1) { ring(X, Y, q * 30, cols[i % 4], 5, 24, .8); burst(X, Y, q, 14, 34, cols[i % 4], L, 4); } } for (let i = 0; i < 18; i++) { const k = (u * 2 + hash(i)) % 1; ring(x + (hash(i + 4) - .5) * 40, y + 6 - k * 40, 2 + k * 3, cols[i % 4], 2, 8, 1); } },
    // DRUID: taken back by the forest: leaves whirl away and a sapling stands where they stood
    (d, x, y, u, L, C) => { for (let i = 0; i < 34; i++) { const a = i * .9 + u * 12, r = 6 + hash(i) * 30 * u, h = u * 60 * hash(i + 2); px(x + Math.cos(a) * r, y - h + Math.sin(a) * r * .4, 4, i % 3 ? '#4FBF4A' : '#B6F27A'); } const g = ease(cut((u - .25) / .6)); rectF('#8a5a2a', x - 2, y + 8 - 30 * g, 5, 30 * g); for (const [ox, oy, s] of [[-12, -22, 12], [10, -26, 12], [0, -36, 16], [-6, -14, 8], [8, -16, 8]]) px(x + ox * g, y + 8 + oy * g, Math.round(s * g), '#4FBF4A'); for (let i = 0; i < 5; i++) line(x, y + 8, x + (i - 2) * 16 * g, y + 10 + Math.abs(i - 2) * 2, '#4FBF4A', 2); },
    // PIRATE: the whole hoard goes up like a fountain and the parrot takes its leave
    (d, x, y, u, L, C) => { for (let i = 0; i < 40; i++) { const k = u * 1.5 - hash(i) * .5; if (k < 0) continue; const X = x + (hash(i + 1) - .5) * 90 * k, Y = Math.min(y + 12, y - (70 + hash(i + 2) * 60) * k + 130 * k * k); px(X, Y, 5, i % 6 ? '#F2C53D' : '#E8423A'); px(X - 1, Y - 1, 2, '#FFF3C0'); } const bx = x + u * u * 110, by = y - 20 - u * 80, f = Math.floor(u * 24) % 2 ? -6 : 4; rectF('#E8423A', bx - 4, by - 3, 9, 7); rectF('#38D060', bx - 9, by + f, 6, 3); rectF('#38D060', bx + 4, by + f, 6, 3); rectF('#FFD24A', bx + 5, by - 3, 4, 3); },
    // FROSTGUARD: frozen solid, then shattered
    (d, x, y, u, L, C) => { if (u < .55) { const g = ease(cut(u / .3)); body(d, x, y - 4, 40); ctx.globalAlpha = .55; rectF('#BFEFFF', x - 22 * g, y - 30 * g, 44 * g, 40 * g); ctx.globalAlpha = 1; rectF('#FFFFFF', x - 18 * g, y - 26 * g, 6, 14 * g); for (let i = 0; i < cut((u - .3) / .25) * 9; i++) line(x, y - 8, x + Math.cos(i * 2.2) * 22, y - 8 + Math.sin(i * 2.2) * 18, '#FFFFFF', 2); } else { const q = (u - .55) / .45; for (let i = 0; i < 26; i++) { const a = i * .242 + hash(i), r = q * (30 + hash(i + 3) * 50), s = 3 + Math.round(hash(i + 6) * 6); px(x + Math.cos(a) * r, y - 8 + Math.sin(a) * r * .7 + q * q * 30, s, i % 3 ? '#BFEFFF' : '#FFFFFF'); } ring(x, y - 8, q * 70, '#BFEFFF', 3); } },
    // PYROMANCER: a column of fire, and something with wings leaves it
    (d, x, y, u, L, C) => { for (let i = 0; i < 46; i++) { const k = (u * 2.2 + hash(i)) % 1, w = 20 * (1 - k) + 3; px(x + (hash(i + 2) - .5) * w * 2, y + 8 - k * 74 * cut(u * 3), Math.round(9 * (1 - k)) + 2, k < .3 ? '#FFE27A' : k < .65 ? '#FF9A2A' : '#D02020'); } const q = ease(cut((u - .4) / .6)); if (q > 0) { const by = y - 20 - q * 90, fl = Math.sin(u * 20) * 9; px(x, by, 8, '#FFE27A'); rectF('#FF9A2A', x - 2, by + 4, 4, 12); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) line(x, by + i * 2, x + s * (30 - i * 4), by - 8 + i * 6 - fl * (1 - i / 5), i % 2 ? '#FF9A2A' : '#FFE27A', 3); } },
    // ASSASSIN: three cuts nobody saw, and the body comes apart into shadow
    (d, x, y, u, L, C) => { const q = ease(cut((u - .4) / .6)); for (const [s, top] of [[-1, true], [1, false]]) { ctx.save(); ctx.beginPath(); ctx.moveTo(x - 30, y + (top ? -30 : 2)); ctx.lineTo(x + 30, y + (top ? -30 : -14)); ctx.lineTo(x + 30, y + (top ? -14 : 24)); ctx.lineTo(x - 30, y + (top ? 2 : 24)); ctx.clip(); body(d, x + s * q * 26, y - 6 + s * q * 8, 36, 1 - q); ctx.restore(); } for (let i = 0; i < 3; i++) { const w = (u - .08 - i * .13) / .12; if (w > 0 && w < 2.2) { const a = [-.45, .7, -1.5][i], k = Math.min(1, w); ctx.globalAlpha = cut(2.2 - w); line(x - Math.cos(a) * 60, y - 6 - Math.sin(a) * 60, x - Math.cos(a) * 60 + Math.cos(a) * 120 * k, y - 6 - Math.sin(a) * 60 + Math.sin(a) * 120 * k, '#FFFFFF', 3); ctx.globalAlpha = 1; } } burst(x, y - 6, q, 30, 46, '#000000', C, 5, -18); },
    // DWARF: the mountain takes its own: rocks burst up and pile into a cairn
    (d, x, y, u, L, C) => { for (let i = 0; i < 24; i++) { const k = cut(u * 1.6 - hash(i) * .4), tx_ = x + (hash(i + 1) - .5) * (34 - (i % 4) * 8), ty_ = y + 8 - (i % 4) * 8, X = x + (tx_ - x) * k + (hash(i + 2) - .5) * 70 * Math.sin(k * 3.14), Y = y + (ty_ - y) * k - Math.sin(k * 3.14) * (40 + hash(i + 3) * 30), s = 7 + Math.round(hash(i + 4) * 5); px(X, Y, s, i % 2 ? '#8f8478' : '#665c52'); px(X - 1, Y - 2, 3, '#c8bcac'); } if (u > .75) { rectF('#8a5a2a', x - 2, y - 46, 4, 26); rectF(L, x - 12, y - 48, 24, 6); rectF(L, x - 14, y - 45, 4, 6); rectF(L, x + 10, y - 45, 4, 6); } },
    // SORCERESS: comes undone into butterflies and broken crystal
    (d, x, y, u, L, C) => { for (let i = 0; i < 16; i++) { const k = cut(u * 1.4 - hash(i) * .4), a = i * 1.3 + u * 7, r = 8 + k * 50, X = x + Math.cos(a) * r, Y = y - k * 62 + Math.sin(a) * r * .4, f = Math.floor(u * 22 + i) % 2 ? 5 : 2, c = ['#FF8AE2', '#C9A0FF', '#8AF0FF'][i % 3]; rectF(c, X - f - 1, Y - 3, f, 6); rectF(c, X + 1, Y - 3, f, 6); px(X, Y, 2, '#FFFFFF'); } for (let i = 0; i < 6; i++) { const a = i * 1.047, q = cut((u - .55) / .45), r = 18 + q * 44; const X = x + Math.cos(a) * r, Y = y - 8 + Math.sin(a) * r * .7; if (u > .15) for (let k = 0; k < 4; k++) { px(X, Y - 6 + k * 3, 6 - Math.abs(k - 1.5) * 3 + 2, k % 2 ? '#C9A0FF' : '#FFFFFF'); } } },
    // DARK KNIGHT: the void opens and pulls the armor in; the eyes linger
    (d, x, y, u, L, C) => { const g = u < .7 ? ease(cut(u / .25)) : 1 - ease((u - .7) / .3); for (let r = 30 * g; r > 0; r -= 3) ring(x, y - 6, r, r > 22 * g ? '#7138A8' : '#08000f', 4, 30, .75); for (let i = 0; i < 30; i++) { const k = 1 - (u * 1.8 + hash(i)) % 1, a = i * 1.7 + (1 - k) * 4; px(x + Math.cos(a) * k * 62, y - 6 + Math.sin(a) * k * 46, 3, i % 2 ? '#B060FF' : C); } body(d, x + Math.sin(u * 40) * 2, y - 6, Math.round(36 * (1 - ease(cut((u - .25) / .45)))) || 1, u < .7 ? 1 : 0); if (u > .5) { rectF('#FF2020', x - 7, y - 10, 4, 3); rectF('#FF2020', x + 3, y - 10, 4, 3); } }
  ];
  const OWN = { 10: 1, 12: 1, 15: 1 };   // these draw the body themselves

  // in the maze's own measure, over everyone
  function world() {
    mine(); if (!S.list.length) return;
    const calm = !!DISP.flash, pal = G.pal, newest = S.list[S.list.length - 1];
    // the maze goes dark around the fallen
    ctx.globalAlpha = .55 * cut(newest.t / .15) * cut((DUR - newest.t) / .7); rectF('#000000', 0, 0, MW * TS, MH * TS); ctx.globalAlpha = 1;
    for (const d of S.list) {
      const x = Math.round(d.x), y = Math.round(d.y), u = cut((d.t - .4) / 1.7), L = '#FFFFFF', C = d.col;
      // the blow: the warrior hangs there, struck white
      if (d.t < .4) { const k = d.t / .4; for (let i = 0; i < 8; i++) { const a = i * .785 + .39; line(x + Math.cos(a) * 14, y - 4 + Math.sin(a) * 14, x + Math.cos(a) * (24 + k * 60), y - 4 + Math.sin(a) * (24 + k * 60) * .75, i % 2 ? L : C, 4 - Math.floor(k * 2)); } body(d, x + (Math.floor(d.t * 40) % 2 ? 3 : -3), y - 8 - k * 6, 40); if (!calm && Math.floor(d.t * 20) % 2) { ctx.globalAlpha = .7; rectF(L, x - 14, y - 28, 28, 34); ctx.globalAlpha = 1; } continue; }
      if (u < 1) { if (!OWN[d.cls] && u < .35) body(d, x, y - 8 - u * 30, 40, 1 - u / .35); (DEATHS[d.cls] || DEATHS[0])(d, x, y, u, L, C); }
      // the life force: drawn out of every corner of the room, then beamed away
      const g = d.t - 1.0; if (g > 0 && g < .9) for (let i = 0; i < 60; i++) { const q = cut(g / .9 * 1.5 - hash(i) * .5); if (q <= 0 || q >= 1) continue; const a = i * 2.39, r = (1 - ease(q)) * (90 + hash(i + 8) * 190); px(x + Math.cos(a) * r, y - 6 + Math.sin(a) * r * .7, q > .6 ? 4 : 3, i % 3 ? C : L); }
      const b = d.t - 1.5; if (b > 0) {
        const open = ease(cut(b / .25)), shut = cut((DUR - d.t) / .5), w = Math.round(17 * open * shut);
        if (w > 0) { ctx.globalAlpha = calm ? .25 : .45; rectF(C, x - w, y - 700, w * 2, 706); ctx.globalAlpha = calm ? .4 : .85; rectF(L, x - Math.ceil(w / 3), y - 700, Math.ceil(w / 3) * 2, 706); ctx.globalAlpha = 1; for (let i = 0; i < 3; i++) ring(x, y + 4, w + i * 9 + (b * 40) % 9, i ? C : L, 2, 30, .45); rise(x, y, b * .7, 26, w * 2.4, 150, L, C, 3); }
        // the spirit itself, going up
        const up = ease(cut(b / 1.4)) * 190; body(d, x + Math.sin(b * 7) * 3, y - 12 - up, Math.round(34 + up / 9), .85 * cut((DUR - d.t) / .4));
        ring(x, y - 12 - up, 20 + Math.sin(b * 12) * 3, L, 2, 20, .9);
      }
    }
  }

  // over the top of the whole picture, 768 wide: who has gone
  function screen() {
    mine(); const d = S.list[S.list.length - 1]; if (!d || G.over) return;
    const pal = G.pal, a = ease(cut(d.t / .2)) * ease(cut((DUR - d.t) / .35)); if (a <= 0) return;
    const word = 'THE ' + CLASSES[d.cls].name + ' HAS FALLEN', sub = d.left === 1 ? 'ONE WARRIOR STANDS' : d.left + ' WARRIORS REMAIN';
    let k = 6; while (k > 2 && textW(word, k) > VW - 80) k--;
    const w = textW(word, k) + 56, x = Math.round((VW - w) / 2), y = Math.round(VH - 128 + (1 - a) * 150);
    rectF(d.col, x - 4, y - 4, w + 8, 94); rectF(pal[0], x, y, w, 86); rectF(d.col, x, y + 56, w, 3);
    T2(word, VW / 2, y + (56 - 7 * k) / 2, pal[2], k, pal, 'c'); T2(sub, VW / 2, y + 66, pal[2], 2, pal, 'c');
  }
  // the camera goes to the fallen and comes back again: a warrior is small on the whole maze
  function view(z, mid) {
    if (S.g !== G || !S.list.length || G.auto || U.screen !== 'game') return { z, mid };
    const d = S.list[S.list.length - 1], u = ease(cut(d.t / .35)) * ease(cut((SLOW + .3 - d.t) / .45)); if (u <= 0) return { z, mid };
    const p = mid || (z === 1 && MW === AW && MH === AH ? { x: MW * TS / 2, y: MH * TS / 2 } : G.players[G.follow !== undefined ? G.follow : G.me || 0]) || d;
    return { z: z + Math.max(0, Math.max(2.4, z * 1.4) - z) * u, mid: { x: p.x + (d.x - p.x) * u, y: p.y - 34 * u + (d.y - p.y) * u } };
  }
  // the last one of the match: its name for the finishing shot
  const last = () => { mine(); const d = S.list[S.list.length - 1]; return d && d.t < 1 ? d : null; };
  return { fall, tick, view, world, screen, last, busy: () => S.g === G && S.list.length > 0, state: () => S, DUR, count: DEATHS.length };
})();
