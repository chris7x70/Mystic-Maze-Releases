'use strict';
// ===== Dungeon Siege: pictures. Portals built from each world's own gate, and seventeen ways for its lord to arrive. =====
Object.assign(Siege, {
  look: () => (Realms.still() || (typeof DISP !== 'undefined' && DISP.look === 'classic') ? .5 : typeof FX !== 'undefined' && FX.state.tier > 1 ? .5 : 1),   // half as many marks when a calm screen is wanted or the device is struggling
  // an arch from the world's own gate, twice or four times its size, with something turning inside
  arch(x, y, k, pal, u, hit) {
    const W = 24 * k, H = 28 * k, s = gateSprite(G.worldIdx, pal, false), h = Math.round(H * u), X = Math.round(x - W / 2), Y = Math.round(y + 8 * k - h), still = Realms.still(); ctx.save(); ctx.beginPath(); ctx.rect(X, Y, W, h); ctx.clip();
    ctx.drawImage(s, X, Y, W, H); rectF(pal[0], X + 7 * k, Y + 9 * k, 10 * k, 19 * k); const t = still ? 0 : G.time, cx = X + 12 * k, cy = Y + 18 * k;
    for (let i = 5; i > 0; i--) { const w = i * k * 1.9 * (.92 + .08 * Math.sin(t * 6 + i)), v = Math.min(9 * k, w * 1.7); rectF(pal[hit ? 2 : (i + Math.floor(t * 7)) % 3], Math.max(X + 7 * k, cx - w / 2), Math.max(Y + 9 * k, cy - v / 2), Math.min(10 * k, w), v); }
    ctx.restore();
  },
  drawPortal(e) {
    const pal = G.pal, x = Math.round(e.x), y = Math.round(e.y), k = e.grade > 1 ? 2 : 1, top = y - (k > 1 ? 50 : 26), w = k > 1 ? 50 : 34, S = SHOWS[G.worldIdx], still = Realms.still(), n = k > 1 ? 7 : 4, R = k > 1 ? 34 : 19;
    if (k === 1) { rectF(pal[1], x - 15, y + 6, 30, 5); rectF(pal[2], x - 13, y + 6, 26, 1); } else { rectF(pal[1], x - 27, y + 12, 54, 7); rectF(pal[2], x - 25, y + 12, 50, 1); }
    Siege.arch(x, y - (k > 1 ? 2 : 0), k, pal, 1, e.flash > 0);
    for (let i = 0; i < n; i++) { const a = (still ? 0 : G.time * (k > 1 ? 1.3 : 2)) + i * 6.283 / n; glyph(S.a, x + Math.cos(a) * R, y - 3 * k + Math.sin(a) * R * .55, 1, pal[2], pal[1]); }
    rectF(pal[0], x - w / 2, top - 7, w, k > 1 ? 9 : 7); rectF(pal[1], x - w / 2 + 1, top - 6, w - 2, k > 1 ? 7 : 5); rectF(pal[2], x - w / 2 + 1, top - 6, Math.max(1, Math.round((w - 2) * e.hp / e.maxhp)), k > 1 ? 7 : 5);
  },
  // on the floor, under everybody: where the gates will open, and what spreads from the breach
  ground() {
    const S = G.siege, pal = G.pal, still = Realms.still(), on = still ? 1 : Math.floor(G.time * 6) % 2;
    if (S.rest > 0) for (const [a, b] of S.spots.slice(SIEGE.portals)) { const x = a * TS + 8, y = b * TS + 8, u = 1 - S.rest / SIEGE.rest, r = 34 - 16 * u; for (let i = 0; i < 12; i++) { const q = i * .5236 + (still ? 0 : G.time * (1 + u * 3)); glyph(SHOWS[G.worldIdx].a, x + Math.cos(q) * r, y + Math.sin(q) * r * .7, 1, pal[2], pal[1]); } beacon(x, y); const s = String(Math.ceil(S.rest)); T2(s, x, y - 7, 2, 2, pal, 'c'); }
    if (S.act < 3) return; const [a, b] = S.breach, x = a * TS + 8, y = b * TS + 8, u = clamp(S.show / SIEGE.burst, 0, 1); if (S.show >= SIEGE.show && !S.born) return;
    Siege.net(SHOWS[G.worldIdx].net, x, y, u, S.born && S.show >= SIEGE.show ? .6 : 1, on);
  },
  net(kind, x, y, u, dim, on) {
    const pal = G.pal, hot = dim < 1 ? pal[1] : pal[on ? 2 : 1], mid = pal[1], R = 118 * u, t = Realms.still() ? 0 : G.time, arc = (r, col, th, n, sq) => { for (let i = 0; i < n; i++) { const a = i * 6.283 / n; rectF(col, x + Math.cos(a) * r, y + Math.sin(a) * r * (sq || .7), th, th); } }, jag = (n, bend, th, fork) => { for (let i = 0; i < n; i++) { const a0 = i * 6.283 / n + .3; let px = x, py = y; for (let r = 8; r <= R; r += 9) { const a = a0 + Math.sin(r * bend + i * 2.1) * .28, nx = x + Math.cos(a) * r, ny = y + Math.sin(a) * r * .75; pxLine(px, py, nx, ny, r > R - 22 ? pal[2] : hot, th); if (fork && Math.round(r) % 4 === 0) pxLine(nx, ny, nx + Math.cos(a + fork) * 11, ny + Math.sin(a + fork) * 8, mid, 1); px = nx; py = ny; } } };
    if (kind === 'cracks') jag(9, .16, 2, .9); else if (kind === 'roots') { jag(8, .07, 3, 1.1); jag(8, .11, 1, -1); } else if (kind === 'spikes') { jag(6, 0, 1, 0); for (let i = 0; i < 14; i++) { const a = i * .4488, r = R * (.45 + .5 * ((i * 7 % 5) / 5)); glyph('spike', x + Math.cos(a) * r, y + Math.sin(a) * r * .7, r > 40 ? 2 : 1, pal[2], mid); } }
    else if (kind === 'graves') for (let i = 0; i < 12; i++) { const a = i * .5236, r = R * (i % 2 ? .9 : .58), X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * .7; rectF(pal[0], X - 6, Y - 3, 12, 8); rectF(mid, X - 5, Y - 2, 10, 1); glyph('bone', X, Y + 2, 1, hot, mid); }
    else if (kind === 'whirlpool') for (let k = 0; k < 4; k++) for (let i = 0; i < 34; i++) { const f = i / 34, a = k * 1.571 + f * 5 - t * 2.6; rectF(f > .6 ? mid : pal[2], x + Math.cos(a) * R * f, y + Math.sin(a) * R * f * .72, 3, 2); }
    else if (kind === 'rays' || kind === 'tent') for (let i = 0; i < 12; i++) { const a = i * .5236 + t * (kind === 'tent' ? .5 : .15); if (kind === 'tent' && i % 2) continue; for (let r = 14; r < R; r += 5) rectF(r % 2 && kind === 'tent' ? pal[2] : hot, x + Math.cos(a) * r, y + Math.sin(a) * r * .75, 2 + r / 34, 2); }
    else if (kind === 'rails') for (let i = 0; i < 4; i++) { const a = i * 1.571 + .6, c = Math.cos(a), s = Math.sin(a) * .75; pxLine(x - s * 5, y + c * 5, x + c * R - s * 5, y + s * R + c * 5, mid, 2); pxLine(x + s * 5, y - c * 5, x + c * R + s * 5, y + s * R - c * 5, mid, 2); for (let r = 12; r < R; r += 10) pxLine(x + c * r - s * 8, y + s * r + c * 8, x + c * r + s * 8, y + s * r - c * 8, hot, 1); }
    else if (kind === 'pools') for (let i = 0; i < 9; i++) { const a = i * .698, r = R * (.35 + .6 * ((i * 5 % 7) / 7)), X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * .72, w = 9 + i % 3 * 4; rectF(mid, X - w, Y - 3, w * 2, 6); rectF(mid, X - w + 3, Y - 5, w * 2 - 6, 10); rectF(pal[2], X - w + 4 + (t * 5 + i * 3) % (w * 1.4), Y - 2, 3, 2); }
    else if (kind === 'waves') for (let k = 0; k < 4; k++) arc(((R + k * 30 + t * 34) % 120) * u, k % 2 ? mid : pal[2], 3, 46);
    else if (kind === 'circle') { arc(R * .95, pal[2], 2, 72, .8); arc(R * .82, mid, 2, 60, .8); for (let k = 0; k < 2; k++) for (let i = 0; i < 3; i++) { const p = j => { const a = j * 2.0944 + k * 1.0472 + t * .3; return [x + Math.cos(a) * R * .82, y + Math.sin(a) * R * .82 * .8]; }, [q, w] = [p(i), p(i + 1)]; pxLine(q[0], q[1], w[0], w[1], hot, 1); } }
    else if (kind === 'chains') for (let i = 0; i < 6; i++) { const a = i * 1.0472 + .4; for (let r = 12, n = 0; r < R; r += 7, n++) { const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * .75; if (n % 2) { rectF(pal[2], X - 3, Y - 2, 6, 4); rectF(pal[0], X - 1, Y - 1, 2, 2); } else rectF(hot, X - 1, Y - 1, 3, 3); } }
    else if (kind === 'web') { for (let i = 0; i < 10; i++) { const a = i * .6283; pxLine(x, y, x + Math.cos(a) * R, y + Math.sin(a) * R * .75, mid, 1); } for (let r = 16; r < R; r += 17) for (let i = 0; i < 10; i++) { const a = i * .6283, b = a + .6283; pxLine(x + Math.cos(a) * r, y + Math.sin(a) * r * .75, x + Math.cos(b) * r, y + Math.sin(b) * r * .75, hot, 1); } }
    else if (kind === 'fracture') for (let i = 0; i < 22; i++) { const a = i * 2.4, r = R * Math.sqrt((i + 1) / 22), X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * .75, j = Math.round(Math.sin(t * 5 + i) * 3), s = 4 + i * 5 % 9; rectF(pal[0], X - s, Y - s / 2, s * 2, s + 2); rectF(i % 3 ? mid : pal[2], X - s + j, Y - s / 2 - 1, s * 2, 1); rectF(hot, X + s + j, Y - s / 2, 1, s); }
  },
  // the light goes: drawn over the maze, before the lamps
  dark(X, Y, w, h) { const a = Siege.shade(); if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = G.pal[0]; ctx.fillRect(X, Y, w, h); ctx.restore(); },
  // above everything
  air(X, Y, w, h) {
    const S = G.siege; if (S.act < 3 || S.show >= SIEGE.show + .01 && S.born && !Siege.veiled()) return; const pal = G.pal, H = SHOWS[G.worldIdx], [a, b] = S.breach, x = a * TS + 8, y = b * TS + 8, s = S.show, B = SIEGE.burst, q = Siege.look(), still = Realms.still(), done = S.born && s >= SIEGE.show, T = done ? G.time : s;
    // the air fills
    const n = Math.round((done ? 9 : 34 * clamp(s / B, 0, 1)) * q); for (let i = 0; i < n; i++) { const [g, vx, vy] = H.veil, px = (((i * 97.3 + vx * T * (.6 + i % 5 * .16)) % w) + w) % w, py = (((i * 61.7 + vy * T * (.6 + i % 4 * .2)) % h) + h) % h; glyph(g, X + px, Y + py, !done && i % 6 === 0 ? 2 : 1, done ? pal[1] : pal[2], pal[1]); }
    if (done) return;
    if (s < B) {
      const u = clamp((s - 1.2) / 4.4, 0, 1), k = 4; if (u > 0) Siege.arch(x, y - 14, k, pal, ease(u), false);
      const N = Math.round(90 * q); for (let i = 0; i < N; i++) { const ph = ((s * (.28 + s * .055) + i * .618) % 1), r = 190 * (1 - ph * ph), t = i * 1.7 + i * i * .37 + ph * 3 * (still ? .2 : 1); glyph(H.a, x + Math.cos(t) * r, y - 20 + Math.sin(t) * r * .72, ph < .35 && i % 3 === 0 ? 2 : 1, pal[2], pal[1]); }   // drawn in, faster and faster
      for (let k = 0; k < 3; k++) { const r = 170 * (1 - (s * .55 + k / 3) % 1); for (let i = 0; i < 40; i++) { const t = i * .157; rectF(pal[k % 2 ? 1 : 2], x + Math.cos(t) * r, y - 14 + Math.sin(t) * r * .7, 2, 2); } }
      return;
    }
    const u = s - B, v = clamp(1 - u / 3, 0, 1); if (u < 2.2) { const g = Math.max(0, 1 - u / 2.2); Siege.arch(x, y - 14, 4, pal, ease(g), u < .3); }
    // a pillar of light
    const beam = Math.round(60 * Math.max(0, 1 - u / 1.1)); if (beam > 0) { rectF(pal[1], x - beam / 2 - 4, Y, beam + 8, y - Y + 10); rectF(pal[2], x - beam / 2, Y, beam, y - Y + 10); }
    const N = Math.round(84 * q); for (let i = 0; i < N; i++) {
      const t = i * 2.39996, sp = .55 + (i * 37 % 45) / 100; let gx, gy;
      if (H.by === 'fountain') { gx = Math.cos(t) * 92 * u * sp; gy = Math.sin(t) * 26 * u - 190 * u * sp + 120 * u * u; } else if (H.by === 'shatter') { const r = 210 * sp * (1 - Math.exp(-u * 1.9)); gx = Math.cos(t) * r; gy = Math.sin(t) * r * .75; }
      else if (H.by === 'rise') { const r = 150 * Math.sqrt(i / N); gx = Math.cos(t) * r + Math.sin(u * 3 + i) * 7; gy = Math.sin(t) * r * .7 - 80 * u * sp; } else if (H.by === 'whirl') { const r = 180 * sp * u / (u + .6); gx = Math.cos(t + u * 4) * r; gy = Math.sin(t + u * 4) * r * .7; }
      else if (H.by === 'storm') { const r = 60 + 150 * sp * u; gx = Math.cos(t + u * 5) * r; gy = Math.sin(t + u * 5) * r * .28 - 60 + (i % 9) * 17; } else if (H.by === 'ring') { const r = (i % 3 * 26) + 105 * u; gx = Math.cos(t) * r; gy = Math.sin(t) * r * .72; }
      else if (H.by === 'flock') { gx = Math.cos(t) * 150 * u * sp + Math.sin(u * 7 + i) * 14; gy = Math.sin(t) * 60 * u - 85 * u * sp; } else { const r = 34 + (i % 5) * 26 * Math.min(1, u * 1.6); gx = Math.cos(t + u * (i % 2 ? 2.6 : -2.6)) * r; gy = Math.sin(t + u * (i % 2 ? 2.6 : -2.6)) * r * .72; }
      if (i / N < v + .05) glyph(H.b, x + gx, y - 12 + gy, i % 3 === 0 && u < 1.6 ? 2 : 1, i % 4 ? pal[2] : pal[1], pal[1]);
    }
    for (let k = 0; k < 3; k++) { const r = (u - k * .22) * 175; if (r > 0 && r < 330) for (let i = 0; i < 64; i++) { const t = i * .09817; rectF(pal[k === 1 ? 1 : 2], x + Math.cos(t) * r, y - 6 + Math.sin(t) * r * .72, 4 - k, 4 - k); } }
    if (u < .5) { ctx.save(); ctx.globalAlpha = (still ? .12 : .45) * (1 - u / .5); ctx.fillStyle = pal[2]; ctx.fillRect(X, Y, w, h); ctx.restore(); }   // softer when flashing is turned down
  },
  veiled: () => Siege.look() === 1 && G.siege.born && !G.over,
  // three portals, two gates, one lord; and what to do now
  hud() {
    const S = G.siege, pal = G.pal, s = Siege.line(), left = Siege.left(), L = S.act === 3 ? [] : left, bars = L.length * 34, title = S.act === 3 ? '' : 'ACT ' + S.act + '  ', w = textW(title + s, 2) + bars + 18, x = Math.round((VW - w) / 2); rectF(pal[0], x, HUDH, w, 19); T2(title + s, x + 8, HUDH + 3, 2, 2, pal);
    L.forEach((e, i) => { const X = x + 14 + textW(title + s, 2) + i * 34; rectF(pal[1], X, HUDH + 5, 28, 9); rectF(pal[0], X + 1, HUDH + 6, 26, 7); rectF(pal[2], X + 1, HUDH + 6, Math.max(1, Math.round(26 * e.hp / e.maxhp)), 7); });
  }
});
