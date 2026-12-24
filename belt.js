'use strict';
// ===== Warrior Toolbelt: one engine, sixteen themes (plus awakened). Pixel art in the world's three colours. =====
// The belts are the painted sheets (belt-art.js); menus, side panel and effects are drawn here in code.
const Belt = (() => {
  // ---- pixel pen: every dot is one of the three palette colours ----
  const pen = (g, pal) => {
    const P = (x, y, c) => { g.fillStyle = pal[c]; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
    const R = (x, y, w, h, c) => { g.fillStyle = pal[c]; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const L = (x0, y0, x1, y1, c, t) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) R(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t || 1, t || 1, c); };
    const O = (cx, cy, r, c, fill) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (fill ? d <= r + .2 : Math.abs(d - r) < .55) P(cx + x, cy + y, c); } };
    return { P, R, L, O };
  };

  // per warrior, in roster order: charge effect, side-panel backdrop, awakened ornament
  const T = [['sweep', 'armor', 'wings'], ['bow', 'wood', 'antlers'], ['runes', 'pages', 'runes'], ['slide', 'leather', 'blades'], ['pulse', 'hide', 'horns'], ['rays', 'plate', 'halo'],
    ['bones', 'ribs', 'throne'], ['liquid', 'shelves', 'gauges'], ['sprout', 'roots', 'tree'], ['fuse', 'planks', 'ghost'], ['crystals', 'ice', 'frost'], ['flames', 'forge', 'phoenix'],
    ['extend', 'cloth', 'reaper'], ['gauge', 'gears', 'machine'], ['orbit', 'stars', 'crown'], ['cracks', 'spikes', 'dread']];

  // ---- charge effects: q runs 0..1 and is drawn over the plate ----
  const FX = {
    sweep: (p, q) => { const k = Math.round(q * 13); p.L(9, 17, 9 + k, 17 - k, 2, 2); p.P(10 + k, 15 - k, 2); p.P(7 + k, 14 - k, 1); },
    bow: (p, q) => { const x = 17 - Math.round(q * 9); p.L(17, 5, x, 12, 1); p.L(x, 12, 17, 19, 1); p.L(x, 12, 24, 12, 2); },
    runes: (p, q) => { for (let i = 0; i < Math.round(q * 8); i++) { const a = i * .785 - 1.57, x = 16 + 12 * Math.cos(a), y = 13 + 10 * Math.sin(a); p.R(x - 1, y - 1, 2, 2, 2); p.P(x, y + 1, 1); } },
    slide: (p, q) => { p.R(12, 20 - Math.round(q * 5), 9, 1, 2); p.R(13, 21 - Math.round(q * 5), 7, 2, 1); },
    pulse: (p, q) => { if (q > 0) p.O(16, 12, Math.round(8 + q * 3), 1); if (q > .5) p.O(16, 12, 13, 2); },
    rays: (p, q) => { [[4, 6], [27, 6], [3, 15], [28, 15], [8, 2], [23, 2]].slice(0, Math.round(q * 6)).forEach(([x, y]) => { p.R(x, y - 2, 1, 5, 2); p.R(x - 1, y - 1, 3, 1, 2); }); },
    bones: (p, q) => { for (let i = 0; i < Math.round(q * 5); i++) { const x = 5 + i * 4; p.R(x, 21, 3, 2, 2); p.P(x, 20, 2); p.P(x + 2, 23, 2); } if (q >= 1) p.L(25, 21, 28, 22, 2, 2); },
    liquid: (p, q) => { const h = Math.round(q * 18); for (let i = 0; i < Math.round(q * 7); i++) p.O(7 + (i * 7) % 19, 24 - h + (i * 5) % 7, 1, 2); p.R(4, 25 - h, 3, 1, 2); p.R(25, 25 - h, 3, 1, 2); },
    sprout: (p, q) => { [[5, 18], [26, 17], [4, 10], [27, 9], [8, 4], [22, 3], [6, 23], [25, 23]].slice(0, Math.round(q * 8)).forEach(([x, y]) => { p.R(x, y, 3, 2, 2); p.P(x + 1, y - 1, 1); p.P(x + 1, y + 2, 1); }); },
    fuse: (p, q) => { const x = 27 - Math.round(q * 22); p.L(5, 3, x, 3, 1, 2); p.R(x, 2, 2, 3, 2); if (q > 0) { p.P(x + 2, 1, 2); p.P(x - 1, 1, 2); p.P(x + 1, 6, 2); } },
    crystals: (p, q) => { const n = Math.round(q * 6); for (const [x, y, dx, dy] of [[3, 16, 1, -.3], [29, 16, -1, -.3], [9, 3, .4, 1], [23, 3, -.4, 1], [7, 25, .7, -.7], [25, 25, -.7, -.7]]) if (n) { p.L(x, y, x + Math.round(dx * n), y + Math.round(dy * n), 2); p.P(x + Math.round(dx * n / 2) + 1, y + Math.round(dy * n / 2), 1); } },
    flames: (p, q) => { for (let x = 4; x < 28; x += 3) { const h = Math.round(q * (6 + (x * 7) % 11)); p.R(x, 27 - h, 2, h, 1); if (h > 3) p.R(x, 27 - h, 1, 3, 2); } },
    extend: (p, q) => { const n = Math.round(q * 10); p.L(2, 22, 2 + n, 22 - n, 2); p.L(29, 22, 29 - n, 22 - n, 2); p.R(1, 22, 3, 2, 1); p.R(28, 22, 3, 2, 1); },
    gauge: (p, q) => { for (let i = 0; i < 6; i++) p.R(4 + i * 4, 22, 3, 3, i < Math.round(q * 6) ? 2 : 1); p.L(16, 5, 16 + Math.round(Math.cos(3.14 + q * 3.14) * 6), 5 + Math.round(Math.sin(3.14 + q * 3.14) * 3), 2); },
    orbit: (p, q) => { for (let i = 0; i < 5; i++) { const a = (i * 1.256 + q * 4) * (1 - q) - 1.57 + (i - 2) * .34 * q, x = 16 + 12 * Math.cos(a), y = 13 + 10 * Math.sin(a); if (q > 0) { p.P(x, y, 2); p.P(x - 1, y, 1); p.P(x + 1, y, 1); p.P(x, y - 1, 1); p.P(x, y + 1, 1); } } },
    cracks: (p, q) => { [[[16, 1], [13, 7], [17, 10]], [[1, 14], [7, 13], [9, 18]], [[31, 15], [25, 18], [26, 23]], [[16, 31], [19, 24], [14, 21]], [[5, 5], [9, 9], [8, 12]], [[27, 5], [23, 10], [25, 13]]].slice(0, Math.round(q * 6)).forEach(c => { p.L(c[0][0], c[0][1], c[1][0], c[1][1], 2); p.L(c[1][0], c[1][1], c[2][0], c[2][1], 2); }); }
  };

  // ---- backdrops: a small tile of each warrior's gear, repeated down the panel ----
  const BG = {
    brick: (p, w, h) => { for (let y = 0, r = 0; y < h; y += 6, r++) { p.R(0, y, w, 1, 1); for (let x = (r % 2) * 6; x < w; x += 12) p.R(x, y, 1, 6, 1); } },
    armor: (p, w, h) => { for (let y = 0; y < h; y += 18) { p.R(0, y, w, 1, 1); for (let x = 3; x < w; x += 9) p.R(x, y + 2, 2, 2, 1); const x = (y / 18) % 2 ? 6 : w - 10; p.R(x + 2, y + 6, 1, 8, 1); p.L(x, y + 8, x + 2, y + 10, 1); p.L(x + 4, y + 8, x + 2, y + 10, 1); p.R(x, y + 11, 5, 1, 1); } },
    wood: (p, w, h) => { for (let x = 2; x < w; x += 8) for (let y = 0; y < h; y++) if ((y + x) % 23 > 2) p.P(x + (Math.floor(y / 7 + x) % 2), y, 1); p.L(0, h * .15, w, h * .35, 1, 2); for (let y = 20; y < h; y += 34) { p.L(w - 6, y + 9, w - 6, y, 1); for (let k = 0; k < 4; k++) { p.P(w - 7 - k % 2, y + k * 2, 2); p.P(w - 5 + k % 2, y + k * 2, 1); } } },
    pages: (p, w, h) => { p.R(Math.floor(w / 2), 0, 1, h, 1); for (let y = 3; y < h; y += 4) for (const x of [3, Math.floor(w / 2) + 3]) if ((y + x) % 7) p.R(x, y, Math.max(3, (w / 2 - 6) * (((y * 13 + x) % 5) + 4) / 9), 1, 1); for (let y = 12; y < h; y += 30) p.O(y % 60 === 12 ? 6 : w - 7, y, 3, 2); },
    leather: (p, w, h) => { for (let y = 2; y < h; y += 4) { p.P(2, y, 2); p.P(w - 3, y, 2); } for (let y = 8; y < h; y += 26) { p.R(5, y, w - 10, 1, 1); p.R(5, y, 1, 14, 1); p.R(w - 6, y, 1, 14, 1); p.R(5, y + 14, w - 10, 1, 1); p.R(w / 2 - 2, y - 2, 5, 5, 1); p.R(w / 2 - 1, y - 1, 3, 3, 0); p.P(w / 2, y, 2); } },
    hide: (p, w, h) => { for (let i = 0; i < w * h / 22; i++) p.R((i * 37) % w, (i * 53 + i / 3) % h, 2, 1, 1); for (let y = 0; y < h; y += 7) { p.O(3, y + 3, 2, 1); p.O(w - 4, y + 6, 2, 1); } for (let y = 30; y < h; y += 40) { p.L(8, y, w - 9, y + 5, 2); p.R(7, y - 1, 2, 3, 2); p.R(w - 10, y + 4, 2, 3, 2); } },
    plate: (p, w, h) => { for (let y = 0; y < h; y += 28) { for (let x = 0; x < w; x++) p.P(x, y + 8 - Math.round(Math.sin(x / w * 3.14) * 7), 1); p.R(w / 2 - 1, y + 12, 2, 10, 1); p.R(w / 2 - 4, y + 15, 8, 2, 1); p.R(2, y + 14, 2, 2, 2); p.R(w - 4, y + 14, 2, 2, 2); } },
    ribs: (p, w, h) => { p.R(w / 2 - 1, 0, 2, h, 1); for (let y = 4; y < h; y += 9) for (let x = 0; x < w / 2 - 4; x++) { const d = Math.round(x * x / (w * w) * 14); p.P(w / 2 - 3 - x, y + d, 1); p.P(w / 2 + 2 + x, y + d, 1); } for (let y = h - 20; y > 0; y -= 60) { p.R(3, y, 8, 12, 1); p.R(4, y - 2, 6, 2, 1); p.R(6, y + 2, 2, 6, 0); p.R(5, y + 3, 4, 2, 0); } },
    shelves: (p, w, h) => { for (let y = 20; y < h; y += 22) { p.R(0, y, w, 1, 1); for (let x = 3, i = 0; x < w - 6; x += 11, i++) { const t = (i + y) % 3; p.R(x, y - 6 + t, 1, 6 - t, 1); p.R(x + 4, y - 6 + t, 1, 6 - t, 1); p.R(x + 1, y - 7 + t, 3, 1, 1); p.R(x + 2, y - 10 + t, 1, 3, 1); p.P(x + 2, y - 11 + t, 2); p.R(x + 1, y - 2, 3, 1, 1); } } p.L(w - 3, 0, w - 3, h, 1); },
    roots: (p, w, h) => { for (let y = 0; y < h; y++) { const a = 5 + Math.round(Math.sin(y / 6) * 3), b = w - 6 + Math.round(Math.sin(y / 9 + 2) * 4); p.R(a, y, 2, 1, 1); p.R(b, y, 2, 1, 1); if (y % 13 === 0) { p.L(a, y, a + 6, y - 5, 1); p.R(a + 6, y - 6, 3, 2, 2); } if (y % 17 === 0) { p.L(b, y, b - 6, y - 4, 1); p.R(b - 9, y - 5, 3, 2, 2); } } },
    planks: (p, w, h) => { for (let y = 0; y < h; y += 14) { p.R(0, y, w, 1, 1); p.P(3, y + 4, 2); p.P(w - 4, y + 10, 2); p.R((y * 7) % w, y, 1, 14, 1); } for (let x = 0; x < w; x += 2) p.P(x, h * .5 + (x % 4 ? 0 : 1), 2); for (let y = 24; y < h; y += 46) { p.O(y % 92 === 24 ? w - 8 : 8, y, 3, 1); p.P(y % 92 === 24 ? w - 8 : 8, y, 2); } },
    ice: (p, w, h) => { for (let y = 6; y < h; y += 24) { p.L(0, y, w * .4, y + 8, 1); p.L(w * .4, y + 8, w, y - 2, 1); p.L(w * .4, y + 8, w * .55, y + 20, 1); const x = (y * 3) % (w - 8) + 3; p.L(x, y + 14, x + 2, y + 6, 2); p.L(x + 4, y + 14, x + 2, y + 6, 2); p.L(x, y + 14, x + 4, y + 14, 1); } },
    forge: (p, w, h) => { for (let x = 4; x < w; x += 8) p.R(x, 0, 2, h, 1); for (let y = 0; y < h; y += 30) p.R(0, y, w, 3, 1); for (let i = 0; i < w * h / 90; i++) p.P((i * 41) % w, (i * 67) % h, 2); for (let x = 0; x < w; x++) p.R(x, h - 4 - (x * 3 % 5), 1, 8, x % 3 ? 1 : 2); },
    cloth: (p, w, h) => { for (let d = -h; d < w; d += 7) for (let y = 0; y < h; y += 2) { const x = d + y; if (x >= 0 && x < w) p.P(x, y, 1); } for (let y = 16; y < h; y += 36) { p.R(0, y, w, 6, 0); p.R(0, y, w, 1, 1); p.R(0, y + 6, w, 1, 1); for (let x = 4; x < w - 3; x += 9) p.R(x, y + 2, 3, 3, 2); } },
    gears: (p, w, h) => { for (let y = 14, i = 0; y < h; y += 32, i++) { const x = i % 2 ? w - 9 : 9; p.O(x, y, 8, 1); p.O(x, y, 3, 1); for (let a = 0; a < 8; a++) p.R(x + Math.cos(a * .785) * 9.5 - 1, y + Math.sin(a * .785) * 9.5 - 1, 2, 2, 1); p.P(x, y, 2); } for (let y = 3; y < h; y += 16) { p.R(1, y, 2, 2, 2); p.R(w - 3, y + 8, 2, 2, 2); } },
    stars: (p, w, h) => { for (let i = 0; i < w * h / 70; i++) p.P((i * 29) % w, (i * 71) % h, i % 5 ? 1 : 2); for (let y = 18, i = 0; y < h; y += 34, i++) { const x = i % 2 ? w - 10 : 10; p.O(x, y, 7, 1); p.O(x, y, 4, 2, true); p.O(x + (i % 3) * 2 + 1, y - 1, 3, 0, true); } },
    spikes: (p, w, h) => { for (let y = 0; y < h; y += 8) for (let k = 0; k < 4; k++) { p.R(0, y + k, 6 - k * 2, 1, 1); p.R(0, y + 7 - k, 6 - k * 2, 1, 1); p.R(w - 6 + k * 2, y + k, 6 - k * 2, 1, 1); } for (let y = 4; y < h; y += 7) p.O(w / 2 + (y % 14 ? 1 : -1), y, 3, 1); for (let y = 22; y < h; y += 44) { p.L(8, y, 16, y + 7, 2); p.L(16, y + 7, 12, y + 15, 2); } }
  };
  // ---- awakened ornaments: a crest across the top and trim down both edges ----
  function awakened(p, w, h, kind) {
    const m = Math.floor(w / 2);
    p.R(0, 0, w, 1, 2); p.R(0, h - 1, w, 1, 2); p.R(0, 0, 1, h, 2); p.R(w - 1, 0, 1, h, 2);
    for (let y = 6; y < h; y += 12) { p.R(2, y, 2, 2, 2); p.R(w - 4, y + 6, 2, 2, 2); }
    const both = f => { f(1); f(-1); };
    if (kind === 'wings' || kind === 'phoenix') both(s => { for (let i = 0; i < 6; i++) p.L(m + s * 3, 8 + i, m + s * (m - 2 - i * 2), 2 + i * 3, i % 2 ? 1 : 2); });
    else if (kind === 'antlers' || kind === 'horns' || kind === 'dread') both(s => { p.L(m + s * 3, 14, m + s * 10, 9, 2, 2); p.L(m + s * 10, 9, m + s * 13, 2, 2, 2); if (kind !== 'horns') { p.L(m + s * 8, 10, m + s * 6, 3, 2); p.L(m + s * 12, 6, m + s * 17, 4, 2); } if (kind === 'dread') p.L(m + s * (m - 3), 2, m + s * (m - 8), 26, 2, 2); });
    else if (kind === 'halo' || kind === 'crown') { for (let x = -9; x <= 9; x++) p.R(m + x, 4 + Math.round(x * x / 40), 1, 2, 2); [-7, 0, 7].forEach(x => { p.L(m + x, 14, m + x, kind === 'crown' ? 8 : 11, 2); p.P(m + x, 7, 2); }); p.R(m - 8, 14, 17, 2, 2); }
    else if (kind === 'throne' || kind === 'reaper') { [-10, 0, 10].forEach(x => { p.O(m + x, 7, 4, 2, true); p.R(m + x - 2, 6, 2, 2, 0); p.R(m + x + 1, 6, 2, 2, 0); p.R(m + x - 2, 11, 5, 2, 2); }); if (kind === 'reaper') { p.L(1, 16, 14, 1, 2); p.L(w - 2, 16, w - 15, 1, 2); } }
    else if (kind === 'runes' || kind === 'ghost' || kind === 'frost') for (let x = 4; x < w - 6; x += 7) { p.R(x, 3, 1, 7, 2); p.R(x, 3 + (x % 3) * 2, 4, 1, 2); p.R(x + 3, 5, 1, 4, 1); if (kind === 'frost') p.L(x, 10, x + 2, 17 - (x % 5), 2); }
    else if (kind === 'blades') both(s => { p.L(m, 16, m + s * 13, 3, 2, 2); p.L(m + s * 3, 17, m + s * 17, 9, 1); });
    else if (kind === 'gauges' || kind === 'machine') [-9, 9].forEach(x => { p.O(m + x, 9, 7, 2); p.L(m + x, 9, m + x + 3, 5, 2); p.R(m - 2, 8, 5, 2, 1); });
    else if (kind === 'tree') both(s => { p.L(m, 20, m + s * (m - 3), 3, 2); p.L(m + s * 6, 14, m + s * 5, 4, 2); for (let i = 1; i < 5; i++) p.R(m + s * i * 5, 3 + (i % 2) * 4, 3, 2, 2); });
  }

  const cv2 = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // paint the panel backdrop; cls -1 is the plain menu belt
  function panel(canvas, cls, aw, pal, w, h) {
    canvas.width = w; canvas.height = h; const g = canvas.getContext('2d'), p = pen(g, pal);
    p.R(0, 0, w, h, 0); BG[cls < 0 ? 'brick' : T[cls][1]](p, w, h); if (cls >= 0 && aw) awakened(p, w, h, T[cls][2]);
  }
  // ---- the painted belts, recoloured to the world being played ----
  const source = BELT_ART.map(a => { const img = new Image(); img.src = a.png; return img; }), tinted = {};
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  // returns { c: canvas, px: 0|1|2 per dot } for this warrior in this palette, or null until the picture has loaded
  function art(cls, pal) {
    const img = source[cls], key = cls + pal.join();
    if (!tinted[key]) {
      if (!img.complete || !img.width) return null;
      const c = cv2(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height), cols = pal.map(rgb), px = new Uint8Array(c.width * c.height);
      for (let i = 0; i < px.length; i++) { const r = d.data[i * 4], k = r < 100 ? 0 : r < 224 ? 1 : 2; px[i] = k; d.data.set(cols[k], i * 4); }
      g.putImageData(d, 0, 0); tinted[key] = { c, px };
    }
    return tinted[key];
  }
  // the whole panel: painting, plus a crest and trim while awakened
  function belt(canvas, cls, aw, pal) {
    const a = art(cls, pal); if (!a) return false;
    canvas.width = a.c.width; canvas.height = a.c.height; const g = canvas.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(a.c, 0, 0);
    if (aw) { const t = cv2(60, 167); awakened(pen(t.getContext('2d'), pal), 60, 167, T[cls][2]); g.drawImage(t, 0, 0, canvas.width, canvas.height); const nx = Math.round(a.c.width * .12), nw = a.c.width - nx * 2, nh = Math.round(a.c.height * .062); g.drawImage(a.c, nx, 0, nw, nh, nx, 0, nw, nh); }
    return true;
  }
  /* what changes on top of the painting. rect is in thousandths. o: { cls, q (charge 0..1), level (mana or guard 0..1), dim, broken, weapon (canvas), flip (label at the top) } */
  function overlay(canvas, pal, rect, o) {
    const a = art(o.cls, pal); if (!a) return;
    const W = a.c.width, H = a.c.height, x0 = Math.round(rect[0] * W / 1000), y0 = Math.round(rect[1] * H / 1000), w = Math.round(rect[2] * W / 1000) - x0, h = Math.round(rect[3] * H / 1000) - y0;
    canvas.width = w; canvas.height = h; const g = canvas.getContext('2d'); g.imageSmoothingEnabled = false;
    const inX = Math.round(w * .13), inY = Math.round(h * .11), iw = w - inX * 2, ih = h - inY * 2, p = pen(g, pal);
    // gauges and charge flood the dark inside of the slot from the bottom, so the painted item stays readable
    const fill = o.q > 0 ? o.q : -1;
    if (fill >= 0) { const top = inY + Math.round(ih * (1 - fill)); g.fillStyle = pal[1]; for (let y = top; y < inY + ih; y++) for (let x = inX; x < inX + iw; x++) if (a.px[(y0 + y) * W + x0 + x] === 0) g.fillRect(x, y, 1, 1); if (fill > 0 && fill < 1) p.R(inX, top, iw, 2, 2); }
    // mana and guard are a slim meter down the slot, so the artwork stays whole
    if (o.level !== undefined) { const bw = Math.max(5, Math.round(w * .08)), bx = w - inX - bw, by = inY + 4, bh = ih - 8; p.R(bx - 1, by - 1, bw + 2, bh + 2, 2); p.R(bx, by, bw, bh, 0); const f = Math.round(bh * o.level); if (f > 0) p.R(bx, by + bh - f, bw, f, 1); }
    if (o.dim) { g.fillStyle = pal[0]; for (let y = inY; y < inY + ih; y++) for (let x = inX; x < inX + iw; x++) if ((x + y) % 4 < 2 && a.px[(y0 + y) * W + x0 + x] === 2) g.fillRect(x, y, 1, 1); }
    if (o.weapon) { const top = Math.round(h * (o.flip ? .26 : .1)), box = Math.round(h * .62); p.R(inX, top, iw, box, 0); const k = Math.max(1, Math.floor(Math.min(iw, box) / Math.max(o.weapon.width, o.weapon.height))); g.drawImage(o.weapon, Math.round((w - o.weapon.width * k) / 2), Math.round(top + (box - o.weapon.height * k) / 2), o.weapon.width * k, o.weapon.height * k); }
    if (o.q > 0) { const t = cv2(32, 32); FX[T[o.cls][0]](pen(t.getContext('2d'), pal), Math.min(1, o.q)); const s = Math.min(w, h); g.drawImage(t, (w - s) / 2, (h - s) / 2, s, s); }
    if (o.q >= 1) { p.R(inX, inY, iw, 3, 2); p.R(inX, inY + ih - 3, iw, 3, 2); p.R(inX, inY, 3, ih, 2); p.R(inX + iw - 3, inY, 3, ih, 2); }
    if (o.pips !== undefined) { const u = Math.max(3, Math.round(iw / 22)), x = Math.round((w - u * 19) / 2), y = inY + u; p.R(x - u, y - u, u * 21, u * 4, 0); for (let k = 0; k < 5; k++) p.R(x + k * u * 4, k < o.pips ? y : y + u / 2, u * 3, k < o.pips ? u * 2 : u, k < o.pips ? 2 : 1); }
    if (o.broken) { const m = w / 2; p.L(m - 8, inY, m + 6, h * .4, 2, 4); p.L(m + 6, h * .4, m - 6, h * .6, 2, 4); p.L(m - 6, h * .6, m + 8, inY + ih, 2, 4); }
  }
  // plain round plate for SELECT and BACK in the menus
  function button(canvas, pal) {
    if (canvas.width !== 32) canvas.width = canvas.height = 32;
    const p = pen(canvas.getContext('2d'), pal); canvas.getContext('2d').clearRect(0, 0, 32, 32);
    p.O(16, 16, 15, 2, true); p.O(16, 16, 14, 1, true); p.O(16, 16, 12, 0, true);
  }
  // a small copy of the belt for the warrior selection screen
  function preview(ctx, cls, x, y, pal) { const a = art(cls, pal); if (a) ctx.drawImage(a.c, x, y, 54, 116); }
  const rects = cls => BELT_ART[cls].r, letters = cls => BELT_ART[cls].l;
  return { panel, belt, overlay, button, preview, rects, letters };
})();
