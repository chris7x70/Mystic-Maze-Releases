'use strict';
// ===== The title picture: the country above the maze you are about to enter. =====
// Sky, far ridges, what stands in that world, and the way down, all in its own three colours and all in squares.
// The camera starts at the dungeon door and pulls back.
const LAND = {
  horizon: 372, pull: 5, from: 2.5, door: { x: 384, y: 462 }, side: 240,   // side: drawn past each edge, for wide screens
  // what stands on the skyline, by world
  kinds: ['volcano', 'crystals', 'pines', 'graves', 'ships', 'pyramids', 'mines', 'volcano', 'swamp', 'castle', 'sunken', 'tower', 'citadel', 'webs', 'temple', 'carnival', 'void']
};
const Landscape = (() => {
  const made = new Map();
  const rnd = (w, n) => hash(w * 977 + n * 131 + 7);
  // the still parts of one world, painted once
  function paint(w) {
    let L = made.get(w); if (L) return L;
    const s = shades(w), kind = LAND.kinds[w % LAND.kinds.length], W = VW + LAND.side * 2, H = LAND.horizon;
    const canvas = () => { const c = document.createElement('canvas'); c.width = W; c.height = VH; return c; };
    const pen = c => { const g = c.getContext('2d'); return (col, x, y, ww, hh) => { g.fillStyle = col; g.fillRect(Math.round(x + LAND.side), Math.round(y), Math.round(ww), Math.round(hh)); }; };
    const sky = canvas(), land = canvas(), a = pen(sky), r = pen(land);
    // ---- the sky, in bands, and what hangs in it ----
    for (let i = 0; i < 12; i++) a(mix(s.d, s.m, .04 + i * i * .0048), -LAND.side, i * 34, W, VH - i * 34);
    for (let i = 0; i < 130; i++) a(i % 4 ? mix(s.d, s.l, .4) : s.l, rnd(w, i) * W - LAND.side, rnd(w, i + 300) * (H - 110), i % 9 ? 2 : 4, i % 9 ? 2 : 4);
    const mx = w % 2 ? 26 : 670, my = 30;   // clear of the name
    for (let y = 0; y < 72; y += 8) { const half = Math.round(Math.sqrt(Math.max(0, 36 * 36 - (y - 32) * (y - 32))) / 8) * 8; a(s.l, mx + 36 - half, my + y, half * 2, 8); }
    a(s.gold, mx + 20, my + 16, 16, 16); a(s.gold, mx + 40, my + 40, 8, 8); a(s.gold, mx + 16, my + 48, 8, 8);
    // ---- two far ridges ----
    const ridge = (col, base, tall, step, seed, cap) => {
      let h = tall * .5;
      for (let x = -LAND.side, i = 0; x < W - LAND.side; x += step, i++) {
        h = clamp(h + (rnd(w, seed + i) - .5) * tall * .55, tall * .15, tall);
        const t = Math.round(h / 8) * 8; r(col, x, base - t, step, t + VH - base); if (cap) r(cap, x, base - t, step, 4);
      }
    };
    ridge(mix(s.d, s.m, .34), H - 8, kind === 'ships' || kind === 'sunken' || kind === 'void' ? 40 : 170, 24, 1000, mix(s.d, s.m, .62));
    ridge(mix(s.d, s.m, .22), H + 8, kind === 'ships' || kind === 'sunken' || kind === 'void' ? 20 : 92, 16, 2000, mix(s.d, s.m, .36));
    // ---- what stands there ----
    const dark = mix(s.d, s.m, .26), body = mix(s.d, s.m, .66), edge = s.m, lit = s.gold;
    const spots = [-190, -96, -18, 62, 150, 236, 520, 604, 690, 770, 866, 936];   // either side of the door
    const tri = (col, cx, base, half, tall) => { for (let y = 0; y < tall; y += 8) { const k = Math.round(half * (y + 8) / tall / 4) * 4; r(col, cx - k, base - tall + y, k * 2, 8); } };
    const block = (cx, base, ww, tall, teeth) => { r(body, cx - ww / 2, base - tall, ww, tall); r(edge, cx - ww / 2, base - tall, 4, tall); if (teeth) for (let x = cx - ww / 2; x < cx + ww / 2 - 6; x += 16) r(edge, x, base - tall - 10, 9, 10); };
    const windows = (cx, base, n, m) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (rnd(w, cx + i * 7 + j) > .4) r(lit, cx - (n - 1) * 8 + i * 16 - 3, base - 20 - j * 22, 6, 9); };
    spots.forEach((x, i) => {
      const k = .65 + rnd(w, 40 + i) * .7, y = H + 14;
      if (kind === 'volcano') { if (i % 4 === 1) { tri(body, x, y, 110 * k, 190 * k); r(s.l, x - 14, y - 190 * k, 28, 8); for (let j = 0; j < 9; j++) r(j % 2 ? lit : edge, x - 8 + (j % 3) * 8 + j * 3, y - 186 * k + j * 14, 8, 14); } else if (i % 2) tri(dark, x, y, 40 * k, 60 * k); }
      else if (kind === 'crystals') { for (let j = 0; j < 3; j++) { const t = (50 + rnd(w, i * 9 + j) * 110) * k, cx = x + j * 22 - 22; tri(j === 1 ? body : dark, cx, y, 14, t); r(edge, cx - 2, y - t + 10, 4, t * .3); } }
      else if (kind === 'pines') { for (let j = 0; j < 3; j++) { const cx = x + j * 30 - 30 + rnd(w, i + j) * 16, t = (70 + rnd(w, i * 5 + j) * 70) * k; r(dark, cx - 4, y - 20, 8, 20); for (let q = 0; q < 3; q++) tri(j === 1 ? body : dark, cx, y - 14 - q * t * .24, 30 - q * 6, t * .42); } }
      else if (kind === 'graves') { if (i % 3 === 0) { r(body, x - 4, y - 90 * k, 8, 90 * k); r(body, x - 30, y - 66 * k, 30, 5); r(body, x - 30, y - 82 * k, 5, 18); r(body, x, y - 76 * k, 28, 5); r(body, x + 24, y - 94 * k, 5, 20); } else { const t = 34 * k; r(body, x - 14, y - t, 28, t); r(body, x - 10, y - t - 6, 20, 6); r(dark, x - 2, y - t + 6, 4, 18); r(dark, x - 8, y - t + 10, 16, 4); } r(edge, x + 30, y - 16, 4, 16); r(edge, x + 22, y - 12, 20, 3); }
      else if (kind === 'ships') { if (i === 2 || i === 8) { r(body, x - 60, y - 36, 130, 20); r(body, x - 46, y - 16, 102, 12); r(edge, x - 60, y - 38, 130, 3); for (const [dx, t] of [[-30, 108], [14, 134], [48, 86]]) { r(edge, x + dx, y - 36 - t, 5, t); r(body, x + dx - 24, y - 30 - t, 50, t * .34); r(body, x + dx - 18, y - 26 - t * .56, 38, t * .28); } r(lit, x + 16, y - 176, 20, 12); } else if (i % 3 === 0) { r(body, x - 3, y - 64 * k, 6, 64 * k); for (const d of [-1, 1]) for (let j = 0; j < 4; j++) r(body, x + d * j * 9 - 5, y - 68 * k + j * 5, 14, 6); } }
      else if (kind === 'pyramids') { if (i % 3 === 1) { tri(body, x, y, 100 * k, 130 * k); for (let q = 24; q < 130 * k; q += 24) r(dark, x - 100 * k * (q / (130 * k)) + 6, y - 130 * k + q, 200 * k * (q / (130 * k)) - 12, 2); r(lit, x - 8, y - 130 * k, 16, 8); } else if (i % 3 === 0) { r(body, x - 7, y - 80 * k, 14, 80 * k); tri(edge, x, y - 80 * k, 7, 16); } }
      else if (kind === 'mines') { if (i % 3 === 1) { r(body, x - 34, y - 96, 10, 96); r(body, x + 26, y - 96, 10, 96); r(edge, x - 44, y - 104, 90, 12); for (let j = 0; j < 9; j++) r(dark, x - 28 + j * 6, y - 90 + j * 10, 8, 6); r(lit, x - 8, y - 78, 14, 16); r(edge, x - 2, y - 92, 2, 14); } else { tri(dark, x, y, 56 * k, 62 * k); r(lit, x - 4, y - 20, 8, 8); } }
      else if (kind === 'swamp') { r(body, x - 6, y - 90 * k, 12, 90 * k); for (let j = 0; j < 7; j++) { const dx = -40 + j * 13; r(body, x + dx, y - 100 * k + Math.abs(j - 3) * 6, 14, 14); r(dark, x + dx + 4, y - 88 * k + Math.abs(j - 3) * 6, 3, 24 + rnd(w, i * 7 + j) * 34); } for (let j = 0; j < 5; j++) r(edge, x + 24 + j * 7, y - 10 - rnd(w, i + j) * 22, 3, 30); }
      else if (kind === 'castle') { if (i === 2 || i === 8) { block(x, y, 110, 90, true); windows(x, y, 5, 3); for (const d of [-1, 1]) { block(x + d * 66, y, 32, 140, false); tri(edge, x + d * 66, y - 140, 24, 42); windows(x + d * 66, y, 1, 5); } block(x, y - 90, 40, 70, false); tri(edge, x, y - 160, 30, 48); windows(x, y - 90, 2, 2); } else if (i % 2) { block(x, y, 46, 40 * k + 20, true); windows(x, y, 2, 1); } }
      else if (kind === 'sunken') { if (i % 2) { const t = 60 + rnd(w, i) * 100; r(body, x - 13, y - t, 26, t); r(edge, x - 13, y - t, 4, t); r(body, x - 20, y - t - 10, i % 4 === 1 ? 40 : 24, 10); for (let q = 14; q < t; q += 22) r(dark, x - 13, y - q, 26, 3); } else if (i % 4 === 0) { r(body, x - 48, y - 56, 16, 56); r(body, x + 32, y - 40, 16, 40); r(body, x - 48, y - 68, 74, 14); r(lit, x - 22, y - 48, 8, 8); } }
      else if (kind === 'tower') { if (i === 2 || i === 8) { const t = i === 2 ? 232 : 190; block(x, y, 46, t, false); block(x, y - t, 72, 26, true); tri(edge, x, y - t - 36, 30, 60); windows(x, y, 2, Math.floor(t / 26)); r(s.l, x - 4, y - t - 104, 8, 8); } else if (i % 2) { r(body, x - 20 * k, y - 50 * k, 40 * k, 50 * k); tri(edge, x, y - 50 * k, 26 * k, 26); windows(x, y, 1, 1); } }
      else if (kind === 'citadel') { block(x, y, 84, (i % 3 ? 70 : 140) * k, true); if (i % 3 === 0) { r(dark, x + 14, y - 190 * k, 16, 54 * k); for (let q = 0; q < 4; q++) r(mix(s.d, s.m, .3 + q * .05), x + 14 + q * 12, y - 204 * k - q * 16, 20 + q * 4, 12); } windows(x, y, 4, 2); r(edge, x - 42, y - 26, 84, 4); }
      else if (kind === 'webs') { tri(i % 2 ? body : dark, x, y, 46 * k, 120 * k); if (i % 3 === 1) { const t = 170 * k, c = mix(s.d, s.l, .45); for (let j = -5; j <= 5; j++) { r(c, x + j * 12, y - t - Math.abs(j) * 0 + Math.abs(j) * 5, 12, 2); r(c, x + j * 7, y - t + 30 + Math.abs(j) * 4, 7, 2); } for (let j = -2; j <= 2; j++) r(c, x + j * 28, y - t, 2, 62); r(lit, x - 5, y - t + 62, 10, 10); r(c, x, y - t + 40, 2, 22); } }
      else if (kind === 'temple') { if (i % 3 === 1) { r(body, x - 62, y - 14, 124, 14); r(body, x - 54, y - 28, 108, 14); for (let j = 0; j < 4; j++) { r(body, x - 46 + j * 28, y - 108, 12, 80); r(s.l, x - 46 + j * 28, y - 108, 3, 80); } r(edge, x - 58, y - 122, 116, 14); tri(edge, x, y - 122, 58, 30); r(lit, x - 6, y - 134, 12, 12); } else { const c = mix(s.d, s.l, .22), cy = y - 30 - rnd(w, i) * 40; r(c, x - 36, cy, 72, 14); r(c, x - 20, cy - 10, 40, 10); } }
      else if (kind === 'carnival') { if (i === 8) { const cy = y - 112; for (let j = 0; j < 16; j++) { const an = j / 16 * Math.PI * 2, cx = x + Math.cos(an) * 90, yy = cy + Math.sin(an) * 90; r(j % 2 ? lit : edge, cx - 6, yy - 6, 12, 12); for (let q = 1; q < 8; q++) r(dark, x + Math.cos(an) * q * 11 - 2, cy + Math.sin(an) * q * 11 - 2, 4, 4); } r(body, x - 6, cy, 12, y - cy); r(s.l, x - 6, cy - 6, 12, 12); } else if (i % 2 === 0) { const t = 62 * k + 20; r(body, x - 36, y - 30, 72, 30); for (let q = 0; q < t; q += 8) { const half = 44 * (q + 8) / t; for (let z = -half; z < half; z += 12) r(Math.floor((z + 60) / 12) % 2 ? edge : body, x + z, y - 30 - t + q, Math.min(12, half - z), 8); } r(lit, x - 2, y - 44 - t, 12, 8); r(s.l, x - 2, y - 44 - t, 2, 16); r(dark, x - 8, y - 22, 16, 22); } }
      else { const cy = y - 60 - rnd(w, i) * 160, ww = 36 + rnd(w, i + 9) * 60; if (i % 2 === 0) { r(body, x - ww / 2, cy, ww, 12); r(dark, x - ww * .36, cy + 12, ww * .72, 10); r(dark, x - ww * .18, cy + 22, ww * .36, 10); r(edge, x - ww / 2, cy, ww, 3); if (i % 4 === 0) { r(body, x - 5, cy - 44, 10, 44); r(lit, x - 3, cy - 38, 6, 8); } } }
    });
    // ---- the ground, or the water, and the way to the door ----
    const wet = kind === 'ships' || kind === 'sunken' || kind === 'swamp', deep = kind === 'void';
    r(mix(s.d, s.m, wet ? .2 : .1), -LAND.side, H + 14, W, VH - H - 14); if (!deep) r(mix(s.d, s.m, .36), -LAND.side, H + 14, W, 4);
    for (let i = 0; i < 420; i++) { const y = H + 24 + rnd(w, i + 600) * (VH - H - 24), x = rnd(w, i + 1200) * W - LAND.side; if (wet) r(mix(s.d, s.m, .32 + rnd(w, i) * .2), x, y, 16 + rnd(w, i + 5) * 30, 2); else r(mix(s.d, s.m, .18 + rnd(w, i) * .12), x, y, 4 + (i % 3) * 3, 3); }
    const D = LAND.door;
    for (let j = 0; j < 12; j++) { const y = D.y + 30 + j * 8, half = 26 + j * j * 1.1; r(mix(s.d, s.m, j % 2 ? .3 : .25), D.x - half, y, half * 2, 8); r(edge, D.x - half, y, 4, 8); r(edge, D.x + half - 4, y, 4, 8); }
    // the mound and the stone arch
    for (let y = 0; y < 100; y += 8) { const half = 76 + y * .9 - (y < 16 ? 16 : 0); r(mix(s.d, s.m, y ? .26 : .46), D.x - half, D.y - 62 + y, half * 2, y > 88 ? 4 : 8); }
    r(s.stone, D.x - 44, D.y - 58, 88, 90); r(s.hi, D.x - 44, D.y - 58, 88, 5); r(s.hi, D.x - 32, D.y - 68, 64, 10); r(s.gold, D.x - 8, D.y - 66, 16, 8);
    for (let y = D.y - 50; y < D.y + 32; y += 16) { r(s.lo, D.x - 44, y, 14, 2); r(s.lo, D.x + 30, y + 8, 14, 2); }
    r(s.d, D.x - 28, D.y - 40, 56, 72); r(s.d, D.x - 20, D.y - 48, 40, 8);
    for (let j = 0; j < 4; j++) r(mix(s.d, s.m, .3 - j * .06), D.x - 22 + j * 4, D.y + 24 - j * 8, 44 - j * 8, 8);   // steps going down into the dark
    L = { sky, land, kind, s }; if (made.size > 3) made.clear(); made.set(w, L); return L;
  }
  // t: seconds since this picture came up
  function draw(w, t) {
    const L = paint(w), s = L.s, D = LAND.door, k = clamp(t / LAND.pull, 0, 1), ease = 1 - Math.pow(1 - k, 3), z = LAND.from + (1 - LAND.from) * ease, T_ = U.menuT;
    // the camera: close on the door, then out until the whole country is in view
    const view = (depth, fn) => { const q = 1 + (z - 1) * depth; ctx.save(); ctx.translate(D.x, D.y); ctx.scale(q, q); ctx.translate(-D.x, -D.y); fn(); ctx.restore(); };
    rectF(s.d, -LAND.side, 0, VW + LAND.side * 2, VH);
    view(.3, () => {
      ctx.drawImage(L.sky, -LAND.side, 0);
      for (let i = 0; i < 6; i++) { const x = ((i * 233 + T_ * (5 + i % 3 * 3)) % (VW + 500)) - 250, y = 60 + (i * 47) % 150; ctx.globalAlpha = .22; rectF(s.m, x, y, 90 + i * 8, 10); rectF(s.m, x + 20, y - 8, 46, 8); ctx.globalAlpha = 1; }
    });
    view(1, () => {
      ctx.drawImage(L.land, -LAND.side, 0);
      const wet = L.kind === 'ships' || L.kind === 'sunken' || L.kind === 'swamp';
      if (wet) for (let i = 0; i < 40; i++) if ((Math.floor(T_ * 3) + i) % 5 === 0) rectF(s.l, (i * 191) % VW, LAND.horizon + 24 + (i * 53) % (VH - LAND.horizon - 30), 10, 2);
      torch(D.x - 58, D.y - 6, s, 1, 1.3); torch(D.x + 58, D.y - 6, s, 2, 1.3);
      glow(D.x, D.y + 4, 40, s.m, .25 + .1 * Math.sin(T_ * 2));
      // somebody on the path, on the way in
      const q = (T_ * .09) % 1, y = VH - 6 - q * (VH - D.y - 30), size = 40 - q * 18;
      ctx.globalAlpha = q > .9 ? (1 - q) * 10 : 1; warrior(w, Math.floor(T_ * .09) * 5 % CLASSES.length, 0, D.x, y - size, size, PCOL[0], 0); ctx.globalAlpha = 1;
    });
    particles(w, s);
  }
  return { draw, paint };
})();
