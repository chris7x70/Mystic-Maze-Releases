'use strict';
// ===== Dungeon Escape: pictures. Seventeen prisons that all read the same: bars in front, prisoners behind them, two in a wide one. =====
// a prisoner: bare head, striped shirt in the colour of whoever leads them. k: eight looks, d: 0 up 1 side 2 down, f: step, up: arms raised
D.captive = (g, o) => {
  const f = o.f ? 1 : 0, side = o.d === 1, back = o.d === 0, k = o.k % 4, y = f && !o.up ? 1 : 0;
  g.r(0, 4, y, 8, 7); g.r(0, 3, 6 + y, 10, 8 - y); g.r(2, 5, 1 + y, 6, 5);                                   // outline, head
  if (k === 0) g.r(1, 5, 1 + y, 6, 2); else if (k === 1) { g.r(1, 5, 1 + y, 6, 1); g.r(1, 5, 1 + y, 1, 4); g.r(1, 10, 1 + y, 1, 4); } else if (k === 2) { g.r(1, 6, y, 4, 2); } else g.r(1, 5, 4 + y, 6, 2);   // short, long, a tuft, a beard
  if (back) g.r(1, 5, 1 + y, 6, 4); else if (side) g.r(0, 9, 3 + y, 1, 1); else { g.r(0, 6, 3 + y, 1, 1); g.r(0, 9, 3 + y, 1, 1); }
  g.r(1, 4, 7 + y, 8, 6 - y); g.r(2, 4, 8 + y, 8, 1); g.r(2, 4, 10 + y, 8, 1);                                 // the striped shirt
  if (o.up) { g.r(0, 1, 1, 3, 7); g.r(0, 12, 1, 3, 7); g.r(2, 2, 2, 1, 2); g.r(1, 2, 4, 1, 3); g.r(2, 13, 2, 1, 2); g.r(1, 13, 4, 1, 3); }
  else if (!side) { g.r(2, 3, 11 + y, 1, 1); g.r(2, 12, 11 + y, 1, 1); }
  if (o.k > 3) g.r(0, 6, 7 + y, 4, 1);
  g.r(0, 4, 13, 8, 3); if (side ? f : false) { g.r(1, 4, 13, 2, 2); g.r(1, 9, 13, 2, 2); } else { g.r(1, 5 - (f && !side ? 0 : 0), 13, 2, f ? 1 : 2); g.r(1, 9, 13, 2, 2); }
};
// one prison for each world: [roof, bars, base, mark on the lintel]
const PRISONS = [
  ['spikes', 'iron', 'flames', 'flame'], ['shards', 'crystal', 'shards', 'shard'], ['thatch', 'thorn', 'roots', 'leaf'], ['tomb', 'slats', 'slab', 'bone'], ['deck', 'plank', 'deck', 'wave'], ['pylon', 'gold', 'slab', 'ankh'],
  ['beam', 'mesh', 'cart', 'ember'], ['spikes', 'heavy', 'slab', 'flame'], ['rope', 'cane', 'mud', 'bubble'], ['gothic', 'iron', 'slab', 'bat'], ['shell', 'coral', 'sand', 'bubble'], ['ring', 'rays', 'ring', 'rune'],
  ['machine', 'heavy', 'gears', 'gear'], ['silk', 'web', 'silk', 'web'], ['halo', 'rays', 'slab', 'ray'], ['tent', 'candy', 'cart', 'toy'], ['void', 'warp', 'void', 'warp']
];
const cages = new Map();
// two pictures, each as wide as the cell and four pixels more on both sides: what stands behind the prisoners and what stands before them
function cageSprite(w, wide, open, pal) {
  const key = [w, wide, open, pal.join()].join('|'); let s = cages.get(key); if (s) return s; if (cages.size > 160) cages.clear();
  const W = wide * 16 + 8, H = 34, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, back = mk(), front = mk(), [roof, bars, base, mark] = PRISONS[w], mid = W / 2;
  const pen = c => { const q = c.getContext('2d'); return (n, x, y, a, b) => { q.fillStyle = pal[n]; q.fillRect(Math.round(x), Math.round(y), a, b); }; }, b = pen(back), f = pen(front), both = (r, n, x, y, a, h) => { r(n, x, y, a, h); r(n, W - x - a, y, a, h); };
  // the dark inside, a floor, and the back wall
  b(0, 0, 6, W, H - 6); b(1, 2, 29, W - 4, 3); if (!open) for (let x = 5; x < W - 4; x += 6) b(1, x, 12, 1, 5); else { b(1, 4, 14, W - 8, 1); for (let x = 6; x < W - 6; x += 7) b(1, x, 15, 3, 1); }
  // corner posts and lintel, the same frame for all
  both(f, 0, 0, 8, 5, H - 8); both(f, open ? 1 : 2, 1, 9, 2, H - 11); both(f, 1, 3, 9, 1, H - 11); f(0, 0, 5, W, 6); f(open ? 1 : 2, 1, 6, W - 2, 1); f(1, 1, 7, W - 2, 3);
  // the roof
  const lit = open ? 1 : 2;
  if (roof === 'spikes') for (let x = 2; x < W - 2; x += 5) { f(0, x - 1, 0, 4, 6); f(lit, x, 2, 2, 4); f(lit, x, 1, 1, 1); }
  else if (roof === 'shards') [[2, 5], [7, 7], [mid - 2, 6], [W - 10, 7], [W - 5, 4]].forEach(([x, h]) => { f(0, x - 1, 5 - h + 1, 5, h); f(lit, x, 6 - h, 2, h); f(1, x + 2, 7 - h, 1, h - 1); });
  else if (roof === 'thatch') { f(0, 0, 1, W, 5); for (let x = 1; x < W - 1; x += 3) { f(x % 2 ? lit : 1, x, 2 + x % 4 / 2, 2, 4); } }
  else if (roof === 'tomb') { f(0, 3, 0, W - 6, 6); f(1, 4, 2, W - 8, 4); f(lit, 6, 1, W - 12, 1); f(lit, 4, 2, 2, 1); f(lit, W - 6, 2, 2, 1); }
  else if (roof === 'deck') { f(0, 0, 2, W, 4); f(1, 0, 3, W, 2); for (let x = 3; x < W; x += 8) f(lit, x, 3, 1, 2); }
  else if (roof === 'pylon') { f(0, 1, 0, W - 2, 6); f(lit, 2, 1, W - 4, 2); f(1, 3, 3, W - 6, 2); for (let x = 5; x < W - 5; x += 4) f(0, x, 1, 1, 2); }
  else if (roof === 'beam') { f(0, 0, 1, W, 5); f(lit, 0, 2, W, 1); f(1, 0, 3, W, 2); both(f, lit, 5, 5, 2, 2); }
  else if (roof === 'rope') { f(0, mid - 2, 0, 4, 6); f(lit, mid - 1, 0, 1, 6); f(1, mid, 0, 1, 6); f(lit, mid - 4, 4, 8, 1); }
  else if (roof === 'gothic') { for (let k = 0; k < 6; k++) { f(0, mid - 3 - k * 2, k, 6 + k * 4, 1); f(k ? 1 : lit, mid - 1 - k * 2, k, 2 + k * 4, 1); } both(f, lit, 1, 1, 2, 5); }
  else if (roof === 'shell') { f(0, 2, 0, W - 4, 6); for (let x = 3; x < W - 3; x += 4) { f(1, x, 2, 3, 4); f(lit, x + 1, 1, 1, 4); } }
  else if (roof === 'ring' || roof === 'halo') { f(0, 4, 0, W - 8, 5); f(lit, 6, 1, W - 12, 1); f(lit, 4, 2, 2, 1); f(lit, W - 6, 2, 2, 1); f(lit, 6, 3, W - 12, 1); if (roof === 'halo') { f(lit, mid - 1, 0, 2, 5); } else f(0, 8, 2, W - 16, 1); }
  else if (roof === 'machine') { f(0, 1, 0, W - 2, 6); f(1, 2, 2, W - 4, 4); for (let x = 4; x < W - 4; x += 5) f(lit, x, 3, 2, 2); both(f, lit, 3, 0, 2, 2); }
  else if (roof === 'silk') { for (let x = 0; x < W; x++) { const y = Math.round(Math.abs(((x + 4) % 8) - 4) * .9); f(0, x, y, 1, 6 - y); f(lit, x, y + 1, 1, 1); f(1, x, y + 2, 1, 3); } }
  else if (roof === 'tent') { for (let k = 0; k < 6; k++) { f(0, mid - 3 - k * (W / 12), k, 6 + k * W / 6, 1); for (let x = mid - 1 - k * (W / 12); x < mid + 1 + k * W / 12; x += 1) f(Math.floor((x + 40) / 4) % 2 ? lit : 1, x, k, 1, 1); } }
  else if (roof === 'void') { for (let x = 1; x < W - 1; x += 1) { const y = 3 + Math.round(Math.sin(x * .9) * 2); f(0, x, y - 1, 1, 3); f(x % 3 ? 1 : lit, x, y, 1, 1); } }
  // the foot
  f(0, 0, 29, W, 5); f(1, 1, 30, W - 2, 3); f(lit, 1, 30, W - 2, 1);
  if (base === 'flames') for (let x = 3; x < W - 3; x += 6) { f(0, x - 1, 26, 5, 5); f(lit, x, 28, 3, 3); f(lit, x + 1, 26, 1, 2); f(0, x + 1, 30, 1, 1); }
  else if (base === 'shards') both(f, lit, 1, 27, 2, 4); else if (base === 'roots') for (let x = 2; x < W; x += 7) { f(lit, x, 31, 4, 1); f(1, x + 2, 29, 1, 2); }
  else if (base === 'deck') for (let x = 4; x < W; x += 8) f(0, x, 30, 1, 3); else if (base === 'cart') { both(f, 0, 3, 28, 8, 6); both(f, lit, 4, 29, 6, 4); both(f, 0, 6, 30, 2, 2); }
  else if (base === 'mud' || base === 'sand') for (let x = 1; x < W; x += 5) f(base === 'mud' ? 0 : lit, x, 31 + x % 2, 3, 1); else if (base === 'gears') { both(f, lit, 2, 29, 5, 4); both(f, 0, 4, 30, 1, 2); f(0, 9, 31, W - 18, 1); }
  else if (base === 'ring') { f(0, 0, 31, W, 1); f(lit, 4, 32, W - 8, 1); } else if (base === 'silk') for (let x = 0; x < W; x += 4) { f(lit, x, 29, 1, 3); } else if (base === 'void') for (let x = 0; x < W; x += 3) f(0, x, 30 + x % 2, 1, 3);
  // the bars: thin enough to see who is inside
  if (!open) {
    const X = []; for (let x = 8; x < W - 6; x += 8) X.push(x);   // on either side of a face, never in front of it
    const each = fn => X.forEach(fn);
    if (bars === 'iron') { each(x => { f(2, x, 10, 1, 20); }); f(1, 4, 25, W - 8, 1); }
    else if (bars === 'heavy') { each((x, i) => { f(2, x, 10, 1, 20); f(1, x + 1, 10, 1, 20); }); f(1, 4, 25, W - 8, 1); }
    else if (bars === 'crystal') each((x, i) => { f(2, x, 10 + i % 2 * 2, 1, 9); f(1, x, 19, 1, 11); });
    else if (bars === 'thorn') each((x, i) => { for (let y = 10; y < 30; y++) { const o = Math.round(Math.sin(y * .7 + i)); } for (let y = 10; y < 30; y++) { const o = Math.round(Math.sin(y * .7 + i)); f(1, x + o, y, 1, 1); if (y % 5 === 0) f(2, x + o + (y % 2 ? 1 : -1), y, 1, 1); } });
    else if (bars === 'slats') { each(x => { f(1, x, 10, 1, 20); }); for (const y of [11, 26]) { f(0, 3, y - 1, W - 6, 4); f(2, 4, y, W - 8, 1); f(1, 4, y + 1, W - 8, 1); } }
    else if (bars === 'plank') { each(x => { f(1, x, 10, 1, 20); f(2, x, 12, 1, 2); f(2, x, 25, 1, 2); }); f(1, 4, 25, W - 8, 1); }
    else if (bars === 'gold') each(x => { f(2, x, 10, 1, 20); f(2, x - 1, 12, 3, 1); f(2, x - 1, 27, 3, 1); });
    else if (bars === 'mesh') { for (let y = 10; y < 30; y++) for (let x = 4; x < W - 4; x++) if ((x + y) % 12 === 0 || (x - y + 96) % 12 === 0) f(1, x, y, 1, 1); }
    else if (bars === 'cane') each((x, i) => { f(1, x, 10, 1, 20); for (let y = 12 + i % 3; y < 30; y += 6) f(2, x, y, 1, 2); });
    else if (bars === 'coral') each((x, i) => { f(1, x, 10, 1, 20); for (let y = 12 + i % 2 * 3; y < 28; y += 6) { f(2, x + 1, y, 1, 2); f(2, x - 1, y + 3, 1, 1); } });
    else if (bars === 'rays') each((x, i) => { for (let y = 10; y < 30; y++) if ((y + i) % 4) f((y + i * 2) % 8 < 5 ? 2 : 1, x, y, 1, 1); });
    else if (bars === 'web') { for (let k = -3; k <= 3; k++) for (let y = 10; y < 30; y++) { const x = Math.round(mid + k * (W / 7) * (y - 10) / 20 + k); if (x > 3 && x < W - 4 && k % 2) f(1, x, y, 1, 1); } for (const y of [12, 26]) for (let x = 5; x < W - 5; x++) f(1, x, y + Math.round(Math.abs(((x + 3) % 6) - 3) / 2), 1, 1); }
    else if (bars === 'candy') each(x => { for (let y = 10; y < 30; y++) f(Math.floor(y / 3) % 2 ? 2 : 1, x, y, 1, 1); });
    else if (bars === 'warp') each((x, i) => { for (let y = 10; y < 30; y++) { const o = Math.round(Math.sin(y * .5 + i * 1.7) * 1.4); if ((y + i) % 7) f(y % 3 ? 2 : 1, x + o, y, 1, 1); } });
    // the lock: one for either cell, so everybody knows that one key is enough
    f(0, mid - 4, 25, 8, 9); f(2, mid - 3, 28, 6, 5); f(2, mid - 2, 26, 1, 2); f(2, mid + 1, 26, 1, 2); f(0, mid - 1, 29, 2, 2);
  } else { f(0, 4, 11, 4, 18); f(1, 4, 11, 1, 18); f(1, 6, 11, 1, 18); f(1, 4, 13, 3, 1); f(1, 4, 25, 3, 1); }   // the door hangs open at the side
  s = { back, front, mark }; cages.set(key, s); return s;
}
Object.assign(Jail, {
  tint: own => own >= 0 && G.pcolors ? [G.pal[0], PCOL[own], G.pal[2]] : G.pal,
  who(m, x, y, up) { const still = Realms.still(), step = up ? !still && Math.floor(G.time * 5 + m.k) % 2 : m.an > 0 ? Math.floor(m.an * 9) % 2 : 0; blit(ctx, Spr.get('captive', Jail.tint(m.own), { k: m.k, d: m.dir === 3 ? 1 : m.dir, f: step, up: up ? 1 : 0 }), x - 8, y - 10, m.dir === 3); },
  // sorted among the warriors
  cage(i) {
    const J = G.jail, c = J.cells[i], pal = G.pal, S = cageSprite(G.worldIdx, c.w, c.open, pal), X = c.x * TS - 4, Y = c.y * TS - 15, me = G.players[G.follow !== undefined ? G.follow : G.me || 0]; ctx.drawImage(S.back, X, Y);
    if (!c.open) J.men.forEach((m, k) => { if (m.c !== i || m.st) return; const t = G.time + m.k * 1.7, up = Math.floor(t / 2) % 3 === 0; Jail.who(m, m.x + (Realms.still() ? 0 : Math.round(Math.sin(t * .8))), m.y + 3, up); });   // now and then they wave
    ctx.drawImage(S.front, X, Y); glyph(S.mark, X + 4 + c.w * 8, Y + 8, 1, pal[c.open ? 1 : 2], pal[1]);
    if (!c.open && me && me.key === 'jail') beacon((c.x + c.w / 2) * TS, c.y * TS - 6);
  },
  captive(m) {
    const x = Math.round(m.x), y = Math.round(m.y), pal = G.pal, on = Math.floor(G.time * 4) % 2; Jail.who(m, x, y, m.st === 2);
    if (m.st === 1) { if (G.pcolors) { rectF(pal[0], x - 2, y - 14, 5, 4); rectF(PCOL[m.own], x - 1, y - 13, 3, 2); } }
    else { rectF(pal[0], x - 2, y - 21, 5, 10); rectF(pal[on ? 2 : 1], x - 1, y - 20, 3, 5); rectF(pal[on ? 2 : 1], x - 1, y - 14, 3, 2); }   // left behind: anyone may lead them
  },
  ground() {
    const J = G.jail, pal = G.pal, on = Realms.still() ? 1 : Math.floor(G.time * 4) % 2, me = G.players[G.follow !== undefined ? G.follow : G.me || 0], sq = (x, y, r, col) => { rectF(col, x - r, y - r, 5, 2); rectF(col, x + r - 5, y - r, 5, 2); rectF(col, x - r, y + r - 2, 5, 2); rectF(col, x + r - 5, y + r - 2, 5, 2); rectF(col, x - r, y - r, 2, 5); rectF(col, x + r - 2, y - r, 2, 5); rectF(col, x - r, y + r - 5, 2, 5); rectF(col, x + r - 2, y + r - 5, 2, 5); };
    for (const c of J.cells) { const X = c.x * TS - 13, Y = c.y * TS - 13, w = c.w * TS + 26, h = TS + 26, col = pal[!c.open && me.key === 'jail' && on ? 2 : 1]; if (c.open) continue; for (let k = 0; k < w; k += 6) { rectF(col, X + k, Y + h, 3, 1); } for (let k = 0; k < h; k += 6) { rectF(col, X, Y + k, 1, 3); rectF(col, X + w, Y + k, 1, 3); } }
    for (const m of J.men) if (m.st === 2) sq(Math.round(m.x), Math.round(m.y) + 1, on ? 12 : 10, pal[2]);
    for (const it of G.items) if (it.type === 'key') { sq(Math.round(it.x), Math.round(it.y), on ? 12 : 10, pal[2]); beacon(Math.round(it.x), Math.round(it.y)); }
    if (J.exit) {
      const x = J.exit.x * TS + 8, y = J.exit.y * TS + 8, up = J.exit.t > 0, r = J.run >= 0 ? G.players[J.run] : null; sq(x, y, on ? 20 : 17, pal[2]); Realms.gate(J.exit.x, J.exit.y, !up && !!r && Math.hypot(r.x - x, r.y - y) < 40); beacon(x, y - 14);
      if (up) { const h = Math.round(20 * J.exit.t / JAIL.rise); for (let k = -6; k <= 6; k += 4) { rectF(pal[0], x + k - 1, y - 12, 3, h); rectF(pal[2], x + k, y - 12, 1, h); } const s = String(Math.ceil(J.exit.t)); rectF(pal[0], x - textW(s, 2) / 2 - 2, y + 12, textW(s, 2) + 4, 17); T2(s, x, y + 13, 2, 2, pal, 'c'); }
    }
    const r = J.run >= 0 ? G.players[J.run] : null; if (r && r.alive) sq(Math.round(r.x), Math.round(r.y), on ? 16 : 14, pal[2]);   // everybody can see who is running
  },
  // three places, filled with those who follow; the key; and what to do now
  hud(me) {
    const pal = G.pal, J = G.jail, s = Jail.line(me), key = me.key === 'jail' ? 20 : 0, w = 60 + key + textW(s, 2) + 16, x = Math.round((VW - w) / 2), L = G.coop ? J.men.filter(m => m.st === 3 || m.own >= 0) : Jail.mine(me); rectF(pal[0], x, HUDH, w, 19);
    for (let k = 0; k < JAIL.need; k++) { const m = L[k], X = x + 5 + k * 18; if (m) { ctx.drawImage(Spr.get('captive', Jail.tint(m.st === 3 ? me.id : m.own), { k: m.k, d: 2, f: 0, up: m.st === 3 ? 1 : 0 }), X, HUDH + 1); } else { for (const [a, b, c, d] of [[4, 2, 8, 1], [4, 2, 1, 6], [11, 2, 1, 6], [3, 8, 10, 1], [3, 8, 1, 8], [12, 8, 1, 8], [3, 16, 10, 1]]) rectF(pal[1], X + a, HUDH + b, c, d); } }
    if (key) ctx.drawImage(Spr.get('key', pal, { k: 'jail' }), x + 60, HUDH + 1); T2(s, x + 62 + key, HUDH + 3, 2, 2, pal);
  }
});
