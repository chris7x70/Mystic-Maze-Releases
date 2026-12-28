'use strict';
// ===== Relic Royale: pictures. Seventeen altars, one for each world, that take the color of whoever wakes them. =====
// Drawn by halves on a grid of 32 by 36 and mirrored: 0 dark, 1 the warrior's color, 2 bright.
const ALTARS = [
  m => { m(1, 6, 22, 10, 12); m(2, 4, 18, 12, 4); m(2, 1, 8, 3, 12); m(2, 3, 4, 2, 5); m(2, 5, 2, 1, 3); m(1, 9, 11, 7, 7); m(2, 10, 7, 2, 8); m(2, 13, 3, 3, 12); m(0, 8, 25, 8, 1); m(2, 3, 33, 13, 3); },
  m => { m(2, 12, 1, 4, 28); m(1, 14, 5, 2, 24); m(2, 6, 11, 4, 20); m(1, 8, 14, 2, 17); m(2, 1, 20, 3, 12); m(1, 2, 23, 2, 9); m(2, 10, 6, 2, 8); m(1, 1, 31, 15, 5); m(2, 1, 31, 15, 1); },
  m => { m(1, 4, 6, 12, 27); m(2, 4, 6, 12, 2); m(0, 6, 11, 5, 4); m(2, 8, 12, 2, 2); m(2, 14, 8, 2, 3); m(0, 7, 27, 9, 4); m(2, 8, 27, 2, 2); m(2, 12, 27, 2, 2); m(2, 1, 9, 3, 9); m(1, 2, 18, 2, 3); m(2, 7, 1, 3, 5); m(2, 12, 0, 4, 6); m(1, 9, 3, 3, 3); m(2, 2, 33, 14, 3); },
  m => { m(2, 1, 21, 15, 4); m(1, 3, 25, 13, 9); m(2, 9, 5, 7, 10); m(0, 11, 8, 3, 4); m(0, 15, 12, 1, 2); m(2, 11, 15, 5, 3); m(0, 12, 16, 1, 2); m(2, 3, 13, 3, 8); m(1, 4, 9, 1, 4); m(2, 4, 10, 1, 2); m(2, 5, 28, 7, 2); m(2, 4, 27, 2, 4); m(2, 1, 33, 15, 3); },
  m => { m(2, 12, 0, 4, 2); m(2, 11, 1, 2, 5); m(2, 12, 5, 4, 2); m(1, 13, 7, 3, 24); m(2, 13, 7, 1, 24); m(2, 5, 9, 11, 3); m(1, 5, 11, 11, 1); m(2, 1, 19, 3, 4); m(2, 2, 22, 3, 5); m(2, 4, 26, 4, 4); m(2, 7, 28, 9, 4); m(1, 9, 14, 2, 3); m(1, 7, 17, 2, 3); m(1, 9, 20, 2, 3); m(1, 1, 33, 15, 3); },
  m => { m(1, 9, 8, 7, 23); m(2, 9, 8, 2, 23); m(2, 14, 0, 2, 3); m(2, 12, 3, 4, 3); m(2, 10, 6, 6, 2); m(0, 12, 27, 4, 1); m(0, 13, 11, 2, 1); m(2, 2, 22, 5, 6); m(1, 3, 19, 3, 3); m(0, 4, 23, 1, 4); m(2, 0, 21, 2, 1); m(2, 5, 30, 11, 3); m(1, 1, 33, 15, 3); },
  m => { m(1, 3, 9, 13, 24); m(2, 3, 9, 13, 2); m(1, 9, 1, 7, 8); m(2, 8, 0, 8, 2); m(0, 7, 13, 9, 12); m(2, 8, 25, 8, 3); m(1, 9, 23, 2, 2); m(2, 12, 22, 2, 3); m(2, 0, 14, 3, 3); m(2, 1, 12, 1, 7); m(2, 0, 24, 3, 3); m(2, 1, 22, 1, 7); m(2, 4, 29, 1, 2); m(2, 2, 33, 14, 3); },
  m => { m(1, 2, 12, 5, 21); m(2, 2, 12, 2, 21); m(2, 2, 5, 9, 7); m(0, 6, 7, 2, 2); m(2, 0, 1, 3, 5); m(2, 8, 13, 3, 2); m(0, 9, 11, 2, 1); m(1, 5, 3, 2, 2); m(1, 10, 24, 6, 9); m(2, 10, 24, 6, 2); m(0, 3, 16, 1, 1); m(0, 3, 20, 1, 1); m(0, 3, 24, 1, 1); m(2, 14, 4, 2, 5); m(1, 1, 33, 15, 3); },
  m => { m(1, 4, 13, 12, 17); m(1, 3, 16, 1, 11); m(2, 1, 11, 15, 3); m(2, 4, 17, 2, 8); m(2, 10, 6, 3, 3); m(2, 5, 7, 2, 2); m(2, 14, 1, 2, 3); m(1, 8, 9, 4, 2); m(1, 4, 30, 3, 5); m(2, 9, 31, 2, 4); m(2, 13, 30, 3, 5); m(1, 11, 32, 2, 3); },
  m => { m(2, 2, 6, 14, 3); m(1, 3, 9, 13, 9); m(2, 3, 9, 2, 7); m(1, 6, 18, 10, 4); m(2, 9, 22, 7, 2); m(1, 13, 24, 3, 5); m(2, 13, 24, 1, 5); m(2, 8, 29, 8, 2); m(1, 3, 31, 13, 5); m(2, 3, 31, 13, 1); m(2, 0, 11, 3, 2); m(2, 0, 8, 1, 3); m(2, 14, 1, 2, 4); m(2, 9, 3, 1, 2); },
  m => { m(2, 1, 11, 3, 14); m(1, 4, 6, 3, 20); m(2, 7, 3, 3, 23); m(1, 10, 1, 3, 25); m(2, 13, 0, 3, 26); m(2, 1, 25, 15, 4); m(1, 0, 29, 16, 6); m(0, 3, 31, 2, 2); m(0, 8, 31, 2, 2); m(0, 13, 31, 2, 2); m(2, 0, 35, 16, 1); },
  m => { m(1, 5, 3, 11, 2); m(1, 2, 5, 3, 3); m(1, 0, 8, 2, 14); m(1, 2, 22, 3, 3); m(1, 5, 25, 11, 2); m(2, 0, 6, 4, 4); m(0, 1, 7, 1, 1); m(2, 9, 1, 3, 4); m(2, 3, 14, 6, 1); m(2, 6, 11, 2, 2); m(2, 6, 17, 2, 2); m(2, 14, 27, 2, 5); m(1, 7, 30, 7, 2); m(2, 4, 32, 12, 4); },
  m => { m(1, 5, 8, 11, 16); m(2, 1, 4, 2, 20); m(2, 0, 18, 5, 1); m(2, 5, 1, 2, 12); m(2, 9, 3, 2, 8); m(2, 13, 0, 3, 9); m(0, 15, 0, 1, 7); m(2, 1, 22, 5, 3); m(1, 1, 25, 4, 9); m(2, 5, 25, 11, 3); m(1, 6, 28, 10, 6); m(0, 7, 30, 9, 1); m(2, 0, 34, 16, 2); },
  m => { m(2, 8, 11, 8, 18); m(1, 9, 12, 7, 16); m(2, 5, 9, 5, 2); m(2, 3, 5, 2, 6); m(2, 1, 1, 2, 5); m(2, 3, 17, 5, 2); m(2, 1, 18, 2, 8); m(2, 5, 25, 4, 2); m(2, 3, 26, 2, 7); m(1, 11, 4, 5, 8); m(2, 12, 6, 2, 2); m(2, 12, 2, 1, 3); m(1, 3, 32, 13, 4); m(2, 6, 32, 1, 4); m(2, 11, 32, 1, 4); },
  m => { m(2, 14, 0, 2, 8); m(2, 12, 5, 4, 14); m(2, 8, 9, 8, 7); m(2, 3, 11, 13, 3); m(1, 11, 9, 5, 7); m(1, 9, 20, 7, 12); m(2, 9, 20, 2, 12); m(1, 2, 17, 5, 2); m(1, 3, 19, 3, 2); m(1, 4, 4, 2, 2); m(1, 1, 7, 1, 1); m(2, 6, 29, 10, 3); m(1, 2, 32, 14, 4); m(2, 2, 32, 14, 1); },
  m => { m(1, 1, 4, 5, 26); m(2, 1, 4, 1, 26); m(2, 4, 4, 1, 26); m(2, 0, 0, 16, 4); m(1, 6, 4, 10, 4); m(2, 8, 4, 2, 5); m(2, 13, 4, 2, 5); m(0, 6, 9, 10, 16); m(1, 8, 25, 8, 5); m(2, 8, 25, 8, 1); m(2, 0, 30, 16, 2); m(1, 0, 32, 16, 4); m(2, 2, 33, 2, 2); m(2, 7, 33, 2, 2); m(2, 12, 33, 2, 2); },
  m => { m(1, 8, 4, 8, 26); m(0, 10, 7, 6, 20); m(2, 8, 2, 2, 29); m(2, 11, 0, 3, 3); m(2, 2, 7, 4, 5); m(1, 1, 17, 5, 4); m(2, 3, 25, 3, 5); m(2, 10, 12, 2, 1); m(1, 12, 9, 2, 1); m(2, 12, 24, 3, 1); m(0, 3, 9, 1, 1); m(1, 4, 32, 12, 4); m(2, 6, 32, 3, 1); m(2, 12, 32, 4, 1); }
];
// the soft light around a burning altar, made once for each color and size
const haloCache = new Map();
function altarHalo(col, R) {
  const k = col + R; let s = haloCache.get(k); if (s) return s; if (haloCache.size > 40) haloCache.clear();
  s = document.createElement('canvas'); s.width = s.height = R * 2; const q = s.getContext('2d'), g = q.createRadialGradient(R, R, 6, R, R, R); g.addColorStop(0, col); g.addColorStop(1, col + '00'); q.fillStyle = g; q.fillRect(0, 0, R * 2, R * 2); haloCache.set(k, s); return s;
}
const altarCache = new Map();
function altarSprite(w, pal) {
  const k = w + '|' + pal.join(); let s = altarCache.get(k); if (s) return s; if (altarCache.size > 60) altarCache.clear();
  s = document.createElement('canvas'); s.width = 34; s.height = 38; const q = s.getContext('2d'), art = ALTARS[w] || ALTARS[0];
  art((c, x, y, a, b) => { q.fillStyle = pal[0]; q.fillRect(x, y, a + 2, b + 2); q.fillRect(32 - x - a, y, a + 2, b + 2); });   // a dark edge, so it stands out from the floor
  art((c, x, y, a, b) => { q.fillStyle = pal[c]; q.fillRect(1 + x, 1 + y, a, b); q.fillRect(33 - x - a, 1 + y, a, b); }); altarCache.set(k, s); return s;
}
Object.assign(Royale, {
  core: [19, 14, 20, 11, 20, 20, 19, 18, 20, 13, 19, 14, 17, 20, 13, 17, 17],   // where the relic sits
  pal: id => [G.pal[0], lordCol(id), G.pal[2]],
  relic(x, y, pal) { ctx.drawImage(Spr.get('relic', pal || G.pal), Math.round(x) - 6, Math.round(y) - 6, 12, 12); },
  // above whoever carries one, for everybody to see
  carried(x, y) { const pal = G.pal, t = Realms.still() ? 0 : Math.round(Math.sin(G.time * 5) * 1.5), on = Realms.still() || Math.floor(G.time * 4) % 2; x = Math.round(x); y = Math.round(y) + t; rectF(pal[on ? 2 : 1], x - 9, y - 8, 18, 16); rectF(pal[0], x - 8, y - 7, 16, 14); Royale.relic(x, y); },
  drawDormant(a) {
    const x = a.x * TS + 8, y = a.y * TS + 8, d = G.pal, t = G.time - a.fell, sh = t < .5 ? Math.round(Math.sin(t * 60) * 2) : 0; rectF(d[0], x - 22, y + 5, 44, 9); rectF(d[1], x - 21, y + 6, 42, 1); ctx.save(); ctx.globalAlpha = .75; ctx.drawImage(altarSprite(G.worldIdx, [d[0], '#3a3a40', d[1]]), x - 17 + sh, y - 26); ctx.restore();
    const cy = y - 25 + (Royale.core[G.worldIdx] || 18); rectF(d[1], x - 7, cy - 7, 14, 14); rectF(d[0], x - 6, cy - 6, 12, 12); if (Math.floor(G.time * 2) % 2) rectF(d[2], x - 1, cy - 1, 2, 2);   // the empty place in its heart
    if (a.by >= 0) { const u = clamp(a.t / ROYALE.raise, 0, 1), c = lordCol(a.by); rectF(d[0], x - 19, y - 35, 38, 7); rectF(c, x - 18, y - 34, Math.round(36 * u), 5); for (let i = 0; i < 14; i++) { const q = i * .449 + G.time * 3, r = 30 * (1 - u) + 8; rectF(i % 2 ? c : d[2], x + Math.cos(q) * r, cy + Math.sin(q) * r * .7, 2, 2); } }
  },
  drawAltar(e) {
    const a = G.royale.altars[e.altar - 1] || {}, c = lordCol(e.lord) || G.pal[1], x = Math.round(e.x), y = Math.round(e.y), d = G.pal, all = G.royale.total >= 0, still = Realms.still(), F = REALMS[G.worldIdx].fx, sh = e.flash > 0 ? Math.round(Math.sin(G.time * 70) * 1.4) : 0;
    { const R = all ? 58 : 44; ctx.save(); ctx.globalAlpha = (all ? .7 : .45) + (still ? 0 : .08 * Math.sin(G.time * 4)); ctx.drawImage(altarHalo(c, R), x - R, y - 8 - R); ctx.restore(); }
    rectF(d[0], x - 23, y + 5, 46, 10); rectF(c, x - 22, y + 6, 44, 8); rectF(d[2], x - 22, y + 6, 44, 1); const s = altarSprite(G.worldIdx, e.flash > 0 ? [d[0], d[2], c] : [d[0], c, d[2]]); ctx.drawImage(s, x - 17 + sh, y - 26);
    const cy = y - 25 + (Royale.core[G.worldIdx] || 18), p = still ? 1 : 1 + Math.round(Math.abs(Math.sin(G.time * 3)) * 1.4); rectF(c, x - 7 - p, cy - 7 - p, 14 + p * 2, 14 + p * 2); rectF(d[2], x - 7, cy - 7, 14, 14); rectF(d[0], x - 6, cy - 6, 12, 12); Royale.relic(x, cy, [d[0], c, d[2]]);
    const n = all ? 9 : 5; for (let i = 0; i < n; i++) { const t = still ? i * .2 : (G.time * .55 + i / n) % 1, q = i * 2.4 + t * 2.4, r = F[1] === 'out' ? 10 + t * 24 : F[1] === 'spin' ? 25 : 18, gy = F[1] === 'rise' ? y - t * 40 : cy + Math.sin(q) * r * .6; if (F[1] === 'spin' || t < .85) glyph(F[0], x + Math.cos(q) * r, gy, 1, i % 2 ? c : d[2], c); }
    const top = y - 38, w = 40, k = clamp(e.hp / e.maxhp, 0, 1); rectF(d[0], x - w / 2 - 10, top - 1, w + 11, 8); rectF(c, x - w / 2 - 9, top, 8, 6); ctx.drawImage(textCanvas(String((G.teams ? G.players[e.lord].team : e.lord) + 1), d[0], 1), x - w / 2 - 7, top); rectF('#303036', x - w / 2, top, w, 6); rectF(k < .35 && Math.floor(G.time * 6) % 2 ? d[2] : c, x - w / 2, top, Math.max(1, Math.round(w * k)), 6); rectF(d[2], x - w / 2, top, Math.max(1, Math.round(w * k)), 1);
    Royale.arms(e, x, y + 8);
  },
  // the arms of whoever woke it, set into the plinth
  arms(e, x, y) { const q = G.teams && G.players[e.lord] && G.teams[G.players[e.lord].team]; if (q && q.her) { rectF(G.pal[0], x - 11, y, 22, 22); rectF(lordCol(e.lord), x - 10, y + 1, 20, 20); Heraldry.mark(q.her, x - 9, y + 2); } },
  drawChest(ch) { const x = ch.x * TS, y = ch.y * TS, d = G.pal, on = Math.floor(G.time * 3) % 2; if (ch.state === 0) { rectF(d[on ? 2 : 1], x - 3, y - 2, 22, 20); rectF(d[0], x - 2, y - 1, 20, 18); } ctx.drawImage(Spr.get('chest', d, { s: ch.state === 0 ? 0 : 2 }), x - 1, y - 1, 18, 18); if (ch.state === 0) Royale.carried(x + 8, y - 12); },
  // under an army monster, so that nobody has to guess
  mark(e) { const c = lordCol(e.lord), x = Math.round(e.x), y = Math.round(e.y) + (e.sz >= 2 ? 10 : 7); rectF(G.pal[0], x - 7, y - 1, 14, 4); rectF(c, x - 6, y, 12, 2); },

  ground() {
    const S = G.royale, d = G.pal, v = G.players[G.follow !== undefined ? G.follow : G.me || 0], still = Realms.still(), full = S.total >= 0 ? lordCol(S.total) : null, t = G.time - S.totalAt;
    if (full && t < 4) for (let k = 0; k < 3; k++) for (const a of S.altars) { const r = (t - k * .5) * 110; if (r > 0 && r < 330) for (let i = 0; i < 60; i++) { const q = i * .1047; rectF(k ? full : d[2], a.x * TS + 8 + Math.cos(q) * r, a.y * TS + 8 + Math.sin(q) * r * .75, 3, 3); } }
    for (const a of S.altars) {
      const x = a.x * TS + 8, y = a.y * TS + 8, on = a.lord >= 0, c = on ? lordCol(a.lord) : d[1], n = on ? 34 : 18; for (let i = 0; i < n; i++) { const q = i * 6.2832 / n + (still ? 0 : G.time * (on ? .5 : .12)); rectF(i % 3 === 0 && on ? d[2] : c, x + Math.cos(q) * 36 - 1, y + Math.sin(q) * 33 - 1, on ? 3 : 2, on ? 3 : 2); }
      if (on) for (const [i, j] of [[-34, -30], [34, -30], [-34, 30], [34, 30]]) { rectF(d[0], x + i - 4, y + j - 4, 8, 8); rectF(c, x + i - 3, y + j - 3, 6, 6); rectF(d[2], x + i - 1, y + j - 1, 2, 2); }
      if (!on && v && v.relic) beacon(x, y - 14);
    }
    for (const it of G.items) if (it.type === 'artifact') { const x = Math.round(it.x), y = Math.round(it.y), r = still ? 12 : 11 + Math.round(Math.sin(G.time * 5) * 2); for (let i = 0; i < 12; i++) { const q = i * .5236 + G.time; rectF(i % 2 ? d[2] : d[1], x + Math.cos(q) * r, y + Math.sin(q) * r, 2, 2); } }
  },
  // the eruption when an altar wakes, the shards when it breaks, and the pulse of Total Dominion
  air(X, Y, w, h) {
    const S = G.royale, d = G.pal, still = Realms.still(), N = typeof DISP !== 'undefined' && DISP.look === 'classic' || still ? 22 : 44, F = REALMS[G.worldIdx].fx[0];
    for (const a of S.altars) {
      const x = a.x * TS + 8, y = a.y * TS + 2, up = G.time - a.at, dn = G.time - a.fell;
      if (a.lord >= 0 && up >= 0 && up < 1.8) { const c = lordCol(a.lord), b = Math.round(30 * Math.max(0, 1 - up / .9)); if (b > 0) { rectF(c, x - b / 2 - 4, Y, b + 8, Math.max(0, y - Y + 12)); rectF(d[2], x - b / 2, Y, b, Math.max(0, y - Y + 12)); } for (let i = 0; i < N; i++) { const q = i * 2.4, v = 40 + i * 37 % 60, r = v * up * (1.5 - up * .4); if (i / N < 1.15 - up / 1.8) glyph(F, x + Math.cos(q) * r, y + Math.sin(q) * r * .7 - 34 * up + 26 * up * up, i % 4 ? 1 : 2, i % 2 ? c : d[2], c); } }
      if (dn >= 0 && dn < 1.3 && a.fell > 0) for (let i = 0; i < N; i++) { const q = i * 2.4 + .4, v = 60 + i * 53 % 80, r = v * dn, s = 2 + i % 4; if (i / N < 1.1 - dn / 1.3) rectF(i % 3 ? d[1] : d[2], x + Math.cos(q) * r, y + Math.sin(q) * r * .6 - 60 * dn + 90 * dn * dn, s, s); }
    }
    const t = G.time - S.totalAt; if (S.total >= 0 && t < 2.4) { ctx.save(); ctx.globalAlpha = (still ? .1 : .34) * (1 - t / 2.4); ctx.fillStyle = lordCol(S.total); ctx.fillRect(X, Y, w, h); ctx.restore(); }
  },
  // what I have, what it pays, and who holds the three altars
  hud(p) {
    if (G.teams) return Teams.strip(p);
    const pal = G.pal, s = Royale.line(p), bw = 34, w = textW(s, 2) + 3 * bw + 20, x = Math.round((VW - w) / 2); rectF(pal[0], x, HUDH, w, 19); T2(s, x + 8, HUDH + 3, 2, 2, pal);
    G.royale.altars.forEach((a, i) => { const X = x + 16 + textW(s, 2) + i * bw, on = a.lord >= 0, c = on ? lordCol(a.lord) : pal[1]; rectF(c, X, HUDH + 4, 28, 11); rectF(pal[0], X + 1, HUDH + 5, 26, 9); if (on) rectF(c, X + 2, HUDH + 6, Math.max(1, Math.round(24 * clamp(a.hp / (a.max || ROYALE.hp), 0, 1))), 7); else rectF(pal[1], X + 12, HUDH + 9, 4, 1); });
  }
});
