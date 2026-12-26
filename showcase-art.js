'use strict';
// ===== Showcase illustrations: sixteen warriors painted at 120x128, for character selection only =====
// Gameplay keeps its 16x16 sprites. These are built from flat shapes; the painter then lights each shape from
// the upper left and draws a dark outline round the whole figure, so every warrior shares one style.
const Portraits = (() => {
  const W = 120, H = 128, cache = new Map();
  const mixHex = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('');

  function painter() {
    const col = new Array(W * H).fill(null), part = new Int16Array(W * H), flat = new Uint8Array(W * H); let n = 0;
    const set = (x, y, c, id, f) => { if (x >= 0 && y >= 0 && x < W && y < H) { const i = y * W + x; col[i] = c; part[i] = id; flat[i] = f; } };
    // one shape is one part: its own edges catch the light. `f` shapes (eyes, gems, glints) stay as they are
    const poly = (c, pts, f) => {
      const id = ++n; let lo = H, hi = 0; for (const p of pts) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
      for (let y = Math.floor(lo); y <= Math.ceil(hi); y++) {
        const cy = y + .5, xs = [];
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if ((ay > cy) !== (by > cy)) xs.push(ax + (cy - ay) / (by - ay) * (bx - ax)); }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) set(x, y, c, id, f ? 1 : 0);
      }
    };
    const ell = (c, cx, cy, rx, ry, f) => { const id = ++n; for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry; if (dx * dx + dy * dy <= 1) set(x, y, c, id, f ? 1 : 0); } };
    const rect = (c, x, y, w, h, f) => poly(c, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], f);
    const line = (c, x0, y0, x1, y1, t, f) => { const d = Math.hypot(x1 - x0, y1 - y0) || 1, ox = -(y1 - y0) / d * t / 2, oy = (x1 - x0) / d * t / 2; poly(c, [[x0 + ox, y0 + oy], [x1 + ox, y1 + oy], [x1 - ox, y1 - oy], [x0 - ox, y0 - oy]], f); };
    function finish() {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), ramp = new Map();
      const tone = k => { let r = ramp.get(k); if (!r) ramp.set(k, r = [k, mixHex(k, '#fff4d8', .38), mixHex(k, '#12061c', .4), mixHex(k, '#12061c', .2)]); return r; };
      const same = (i, x, y) => x >= 0 && y >= 0 && x < W && y < H && part[y * W + x] === part[i] && col[y * W + x] !== null;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x; let out = null;
        if (col[i] === null) { if (x && col[i - 1] !== null || x < W - 1 && col[i + 1] !== null || y && col[i - W] !== null || y < H - 1 && col[i + W] !== null) out = '#0c0512'; }
        else if (flat[i]) out = col[i];
        else {
          const t = tone(col[i]);
          if (!same(i, x, y - 1) || !same(i, x - 1, y)) out = t[1];
          else if (!same(i, x, y + 1) || !same(i, x + 1, y) || !same(i, x + 2, y)) out = t[2];
          else if (!same(i, x + 4, y + 1) || !same(i, x, y + 3)) out = t[3];
          else out = t[0];
        }
        if (out) { g.fillStyle = out; g.fillRect(x, y, 1, 1); }
      }
      return c;
    }
    return { poly, ell, rect, line, finish };
  }

  // ---------- costumes: main cloth or metal, trim, cape. The names are the game's own, in the same order ----------
  const DYES = [
    [['#8f9bb8', '#e0b040', '#b32a30'], ['#c8d0e0', '#e8c860', '#2c4a9c'], ['#4a4e5e', '#b0b8c8', '#5a1420'], ['#d8a838', '#fff0b0', '#6a1a6a']],
    [['#3f6b34', '#c9a25a', '#264a28'], ['#6a4a2c', '#d8c078', '#3a2a1a'], ['#2c4a5e', '#9fd0c0', '#182c3c'], ['#7a2e28', '#e8c070', '#40161a']],
    [['#3b46b8', '#f0d050', '#232a70'], ['#7a2a86', '#f0b0ff', '#3c124c'], ['#2a6a70', '#c0f0e0', '#12383e'], ['#8a2a2a', '#ffd080', '#481010']],
    [['#4a3a52', '#d04848', '#2a1e34'], ['#2e4a3a', '#d0b060', '#16281e'], ['#5a2424', '#e0c090', '#301010'], ['#26283a', '#9070e0', '#12121e']],
    [['#8a5a36', '#d8c8a0', '#6a2820'], ['#6a6e78', '#e0e0d0', '#24406a'], ['#b07030', '#f0d060', '#8a1c1c'], ['#4a3a30', '#c04030', '#20180f']],
    [['#d8d4c0', '#e8b830', '#3a58a8'], ['#b8c4dc', '#f8e080', '#8a2030'], ['#e8ecf8', '#ffd860', '#c0a050'], ['#3c3448', '#b08838', '#541828']],
    [['#3a3048', '#70e870', '#1e1830'], ['#3c342c', '#d8d0b0', '#1c1814'], ['#2a2e58', '#80c8ff', '#141632'], ['#18141c', '#c03848', '#0c0a10']],
    [['#8a6a34', '#60e8b0', '#2e5a50'], ['#e0e0d8', '#d85050', '#383870'], ['#c8b890', '#c060e0', '#3a2a48'], ['#4a5230', '#c8e030', '#22280f']],
    [['#4a6a30', '#d8b060', '#2a4a1c'], ['#7a6a48', '#e8e0a0', '#3c5030'], ['#8a3c30', '#f0e0c0', '#4a2418'], ['#2a6a58', '#b0ffd8', '#123830']],
    [['#8a2c34', '#f0c860', '#1e2a4a'], ['#2a5a5c', '#e8d890', '#5a1c1c'], ['#5a7a70', '#c8fff0', '#22383c'], ['#2c3c8a', '#ffffff', '#8a2030']],
    [['#7ab0d8', '#eaf8ff', '#2a4a8a'], ['#8a94a8', '#d8e8f8', '#34506a'], ['#b0d8ff', '#ffe890', '#3a3a8a'], ['#4a6070', '#90ffe8', '#1c2a34']],
    [['#b83818', '#ffc838', '#6a1408'], ['#6a2420', '#ff7828', '#280c0c'], ['#d86818', '#fff080', '#8a1c10'], ['#3c1430', '#ff4870', '#180818']],
    [['#38343c', '#a02848', '#5a1430'], ['#a88858', '#f0e0b0', '#6a4828'], ['#22285a', '#60d0ff', '#101438'], ['#4a5066', '#c8d0f0', '#242a40']],
    [['#6a707c', '#d89038', '#4a3020'], ['#a87c38', '#ffe080', '#6a1c1c'], ['#4a4248', '#ff8830', '#2a2024'], ['#506878', '#60f0e0', '#203040']],
    [['#8a3aa0', '#ffd0ff', '#3c1a68'], ['#3a7a48', '#e0f090', '#1c3c28'], ['#5868c8', '#f0f4ff', '#242c70'], ['#34143c', '#e04890', '#16081c']],
    [['#34303c', '#c02838', '#4a0c18'], ['#4a5048', '#90e890', '#1a241c'], ['#5a1420', '#ff9030', '#22060a'], ['#201838', '#a860ff', '#0c0818']]];
  const SKIN = '#e0a878', STEEL = '#b8c0d0', GOLD = '#e8b830', WOOD = '#7a4a28', BONE = '#e8e0c8', DARK = '#241a2c', WHITE = '#f4f0e8';

  // ---------- shared body ----------
  function legs(p, o) {
    const c = o.leg, b = o.boot || DARK, w = o.slim ? -2 : 0;
    p.poly(c, [[47 - w, 80], [59, 80], [57, 112], [47 - w, 112]]); p.poly(c, [[61, 80], [73 + w, 80], [73 + w, 112], [63, 112]]);
    p.poly(b, [[45 - w, 106], [58, 106], [58, 122], [39 - w, 122], [39 - w, 117], [45 - w, 115]]); p.poly(b, [[62, 106], [75 + w, 106], [75 + w, 115], [81 + w, 117], [81 + w, 122], [62, 122]]);
  }
  function torso(p, o) {
    const w = o.wide || 0;
    p.poly(o.body, [[41 - w, 54], [79 + w, 54], [74 + w / 2, 72], [72 + w / 2, 84], [48 - w / 2, 84], [46 - w / 2, 72]]);
    p.rect(o.belt || DARK, 47 - w / 2, 78, 26 + w, 6); p.rect(o.trim, 57, 78, 6, 6, true);
  }
  // shoulder, elbow, hand
  function arm(p, o, s, e, h) { p.line(o.sleeve, s[0], s[1], e[0], e[1], o.thick || 10); p.ell(o.sleeve, e[0], e[1], (o.thick || 10) / 2, (o.thick || 10) / 2); p.line(o.fore || o.sleeve, e[0], e[1], h[0], h[1], (o.thick || 10) - 1); p.ell(o.glove || SKIN, h[0], h[1], 5.5, 5.5); }
  function pads(p, c, w, r) { p.ell(c, 42 - w, 56, r, r - 2); p.ell(c, 78 + w, 56, r, r - 2); }
  function head(p, o) {
    p.rect(o.skin || SKIN, 55, 48, 10, 8); p.ell(o.skin || SKIN, 60, 39, 11, 13);
    if (!o.noface) { p.rect(WHITE, 53, 37, 4, 3, true); p.rect(WHITE, 63, 37, 4, 3, true); p.rect(o.eye || DARK, 55, 37, 2, 3, true); p.rect(o.eye || DARK, 63, 37, 2, 3, true); p.rect(mixHex(o.skin || SKIN, '#000000', .45), 52, 34, 6, 2, true); p.rect(mixHex(o.skin || SKIN, '#000000', .45), 62, 34, 6, 2, true); p.rect(mixHex(o.skin || SKIN, '#000000', .25), 59, 40, 2, 4, true); p.rect('#8a4038', 56, 47, 8, 2, true); }
  }
  const cape = (p, c, w, hem) => p.poly(c, [[44, 52], [76, 52], [88 + w, hem - 8], [80 + w, hem], [70, hem - 6], [60, hem + 2], [50, hem - 6], [40 - w, hem], [32 - w, hem - 8]]);
  const hood = (p, c) => { p.poly(c, [[60, 18], [72, 24], [78, 40], [76, 58], [68, 54], [72, 38], [66, 30], [54, 30], [48, 38], [52, 54], [44, 58], [42, 40], [48, 24]]); };
  const blade = (p, x0, y0, x1, y1, t, c) => { const d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d; p.line(c || STEEL, x0, y0, x1 - ux * 7, y1 - uy * 7, t); p.poly(c || STEEL, [[x1 - ux * 7 - uy * t / 2, y1 - uy * 7 + ux * t / 2], [x1, y1], [x1 - ux * 7 + uy * t / 2, y1 - uy * 7 - ux * t / 2]]); p.line(WHITE, x0, y0, x1 - ux * 7, y1 - uy * 7, 1, true); };
  const hilt = (p, x, y, ang, c) => { const dx = Math.cos(ang), dy = Math.sin(ang); p.line(c, x - dy * 8, y + dx * 8, x + dy * 8, y - dx * 8, 4); p.line(WOOD, x, y, x - dx * 9, y - dy * 9, 4); p.ell(c, x - dx * 11, y - dy * 11, 3, 3); };
  const gem = (p, x, y, c, r) => { p.poly(c, [[x, y - r], [x + r * .7, y], [x, y + r], [x - r * .7, y]], true); p.rect(WHITE, x - 1, y - r / 2, 2, 2, true); };
  const orb = (p, x, y, c, r) => { p.ell(mixHex(c, '#000000', .25), x, y, r + 1, r + 1, true); p.ell(c, x, y, r, r, true); p.ell(mixHex(c, '#ffffff', .6), x - r / 3, y - r / 3, r / 2.4, r / 2.4, true); };
  const flame = (p, x, y, s, a, b) => { p.poly(a, [[x - s, y], [x - s * .6, y - s], [x - s * .2, y - s * .6], [x, y - s * 2], [x + s * .5, y - s], [x + s, y - s * 1.2], [x + s, y], [x + s * .4, y + s * .6], [x - s * .5, y + s * .6]], true); p.poly(b, [[x - s * .5, y], [x, y - s], [x + s * .5, y], [x, y + s * .4]], true); };
  const skull = (p, x, y, r, c, eye) => { p.ell(c, x, y, r, r); p.rect(c, x - r * .5, y + r * .5, r, r * .7); p.rect(eye, x - r * .55, y - 1, 3, 3, true); p.rect(eye, x + r * .2, y - 1, 3, 3, true); };

  // ---------- the sixteen ----------
  const FIG = [
    // KNIGHT: plate, plumed helm, long sword raised, kite shield
    (p, m, t, k, cs) => {
      cape(p, k, cs === 2 ? 8 : 2, 114); legs(p, { leg: m, boot: mixHex(m, '#000000', .35) }); torso(p, { body: m, trim: t, wide: 3 });
      p.poly(k, [[52, 56], [68, 56], [66, 96], [60, 102], [54, 96]]); p.rect(t, 58, 62, 4, 22, true); p.rect(t, 53, 68, 14, 4, true);
      arm(p, { sleeve: m, glove: m }, [42, 58], [30, 68], [28, 80]); arm(p, { sleeve: m, glove: m }, [78, 58], [90, 66], [92, 58]);
      pads(p, m, 2, cs === 1 ? 14 : 11); p.ell(t, 40, 56, 3, 3, true); p.ell(t, 80, 56, 3, 3, true);
      head(p, { noface: true }); p.ell(m, 60, 37, 13, 15); p.rect(DARK, 49, 36, 22, 5, true); p.rect(DARK, 58, 36, 4, 14, true); p.rect('#80e0ff', 52, 37, 4, 2, true); p.rect('#80e0ff', 64, 37, 4, 2, true); p.rect(t, 48, 30, 24, 3, true);
      p.poly(k, [[58, 23], [52, 10], [64, 4], [78, 8], [84, 20], [72, 16], [64, 24]]); if (cs === 3) { p.poly(t, [[47, 30], [38, 14], [50, 24]]); p.poly(t, [[73, 30], [82, 14], [70, 24]]); }
      blade(p, 92, 58, 104, 6, 8); hilt(p, 92, 58, Math.atan2(-52, 12), t);
      p.poly(t, [[12, 64], [44, 64], [44, 88], [28, 112], [12, 88]]); p.poly(m, [[16, 68], [40, 68], [40, 87], [28, 106], [16, 87]]); p.rect(t, 26, 72, 4, 26, true); p.rect(t, 19, 78, 18, 4, true);
    },
    // RANGER: hood, leather, long bow drawn, quiver
    (p, m, t, k, cs) => {
      cape(p, k, cs === 2 ? 10 : 4, 104); p.line(WOOD, 76, 72, 88, 40, 12); for (const [x, y] of [[84, 34], [90, 36], [95, 40]]) { p.line(t, x - 4, y + 10, x, y - 4, 2); p.poly(WHITE, [[x - 3, y], [x, y - 9], [x + 3, y]], true); }
      legs(p, { leg: mixHex(m, '#000000', .3), boot: WOOD, slim: true }); torso(p, { body: m, trim: t, belt: WOOD }); p.line(WOOD, 46, 56, 72, 78, 5);
      head(p, {}); hood(p, k); p.poly(k, [[48, 24], [60, 18], [72, 24], [66, 30], [60, 28], [54, 30]]); p.line(t, 66, 20, 80, 12, 3); p.poly(t, [[76, 14], [88, 6], [82, 18]]);
      arm(p, { sleeve: m, fore: WOOD }, [44, 58], [30, 60], [20, 58]); arm(p, { sleeve: m, fore: WOOD }, [76, 58], [84, 72], [66, 64]);
      for (const [a, b] of [[[34, 14], [20, 26]], [[20, 26], [14, 58]], [[14, 58], [20, 90]], [[20, 90], [34, 102]]]) p.line(t, a[0], a[1], b[0], b[1], 5);
      p.line(WHITE, 34, 14, 66, 64, 1, true); p.line(WHITE, 34, 102, 66, 64, 1, true); p.line(WOOD, 14, 56, 72, 65, 2); p.poly(STEEL, [[4, 54], [16, 51], [15, 62]]); p.poly(WHITE, [[70, 61], [80, 62], [72, 66], [80, 70], [68, 69]], true);
    },
    // WIZARD: tall hat, long beard, star robe, staff with a charged crystal, open book
    (p, m, t, k, cs) => {
      cape(p, k, 4, 120); p.poly(m, [[46, 76], [74, 76], [86, 122], [34, 122]]); p.rect(t, 34, 116, 52, 4, true); torso(p, { body: m, trim: t });
      for (const [x, y] of [[46, 98], [68, 108], [56, 92], [74, 90]]) gem(p, x, y, t, 4);
      arm(p, { sleeve: m, thick: 12 }, [44, 58], [30, 70], [24, 62]); arm(p, { sleeve: m, thick: 12 }, [76, 58], [90, 70], [96, 62]);
      head(p, {}); p.poly(WHITE, [[49, 44], [71, 44], [70, 60], [64, 76], [60, 70], [56, 76], [50, 60]]); p.poly(WHITE, [[52, 45], [60, 42], [68, 45], [60, 48]]); p.rect(WHITE, 51, 32, 7, 3, true); p.rect(WHITE, 62, 32, 7, 3, true);
      p.poly(m, [[34, 30], [86, 30], [80, 34], [40, 34]]); p.poly(m, [[46, 30], [56, 10], [66, 2], [82, 6], [70, 10], [68, 18], [74, 30]]); p.rect(t, 46, 25, 28, 5, true); gem(p, 60, 27, cs === 1 ? '#ff80e0' : '#60f0ff', 5);
      p.line(WOOD, 100, 14, 92, 122, 5); orb(p, 100, 14, cs === 3 ? '#ff9040' : '#60d8ff', 8); p.poly(t, [[90, 20], [94, 6], [96, 18]]); p.poly(t, [[110, 20], [106, 6], [104, 18]]);
      p.poly(WOOD, [[6, 46], [24, 52], [42, 46], [42, 66], [24, 72], [6, 66]]); p.poly(WHITE, [[9, 48], [23, 53], [23, 68], [9, 63]]); p.poly(WHITE, [[25, 53], [39, 48], [39, 63], [25, 68]]); for (let i = 0; i < 3; i++) { p.rect(k, 11, 53 + i * 4, 9, 1, true); p.rect(k, 28, 53 + i * 4, 9, 1, true); }
      p.line('#d0f8ff', 16, 42, 24, 30, 2, true); p.line('#d0f8ff', 24, 30, 18, 22, 2, true); p.line('#d0f8ff', 18, 22, 28, 8, 2, true);
    },
    // ROGUE: bandana, mask, two daggers, one spinning above the hand
    (p, m, t, k, cs) => {
      cape(p, k, 6, 100); legs(p, { leg: mixHex(m, '#000000', .25), boot: DARK, slim: true }); torso(p, { body: m, trim: t, belt: WOOD }); p.line(t, 46, 56, 70, 80, 4); for (let i = 0; i < 4; i++) p.rect(STEEL, 49 + i * 6, 61 + i * 6, 3, 5);
      arm(p, { sleeve: m, glove: DARK }, [44, 58], [30, 66], [30, 52]); arm(p, { sleeve: m, glove: DARK }, [76, 58], [88, 76], [80, 86]);
      head(p, {}); p.poly(t, [[47, 30], [60, 24], [73, 30], [73, 34], [47, 34]]); p.poly(t, [[72, 30], [88, 26], [82, 34], [90, 40], [72, 36]]); p.poly(DARK, [[49, 43], [71, 43], [66, 53], [54, 53]]); if (cs === 3) hood(p, k);
      blade(p, 30, 50, 22, 18, 7); hilt(p, 30, 52, Math.atan2(-32, -8), GOLD); blade(p, 82, 88, 104, 108, 7); hilt(p, 80, 86, Math.atan2(20, 22), GOLD);
      blade(p, 94, 40, 110, 20, 6); hilt(p, 94, 40, Math.atan2(-20, 16), GOLD); for (let i = 0; i < 5; i++) p.rect(t, 80 + i * 4, 48 - i * 2 - (i > 2 ? i : 0), 3, 2, true);
    },
    // BARBARIAN: huge, horned helm, fur, a double axe on the shoulder
    (p, m, t, k, cs) => {
      p.line(WOOD, 30, 112, 98, 20, 7); p.poly(STEEL, [[86, 8], [100, 2], [116, 14], [118, 34], [106, 46], [98, 30], [90, 24]]); p.poly(STEEL, [[84, 14], [74, 12], [66, 24], [68, 40], [80, 36], [86, 26]]); p.line(t, 86, 36, 100, 18, 9);
      legs(p, { leg: m, boot: mixHex(m, '#000000', .4) }); p.poly(t, [[44, 82], [76, 82], [80, 96], [70, 92], [60, 98], [50, 92], [40, 96]]);
      torso(p, { body: SKIN, trim: t, belt: m, wide: 8 }); p.line(mixHex(SKIN, '#000000', .3), 60, 56, 60, 74, 1, true); p.rect(mixHex(SKIN, '#000000', .3), 46, 66, 12, 1, true); p.rect(mixHex(SKIN, '#000000', .3), 62, 66, 12, 1, true); p.line(k, 40, 56, 76, 80, 6);
      arm(p, { sleeve: SKIN, thick: 15 }, [36, 58], [22, 72], [28, 88]); arm(p, { sleeve: SKIN, thick: 15 }, [84, 58], [96, 68], [80, 46]);
      p.rect(m, 20, 80, 14, 5); p.ell(t, 36, 55, 13, 9); p.ell(t, 84, 55, 13, 9);
      head(p, {}); p.poly(k, [[50, 44], [70, 44], [68, 58], [60, 66], [52, 58]]); p.rect('#8a4038', 56, 48, 8, 2, true); p.ell(STEEL, 60, 28, 13, 9); p.rect(t, 47, 29, 26, 4); p.poly(BONE, [[48, 28], [36, 24], [30, 8], [40, 18], [50, 21]]); p.poly(BONE, [[72, 28], [84, 24], [90, 8], [80, 18], [70, 21]]);
      if (cs === 2) p.poly(k, [[52, 20], [60, 6], [68, 20]]);
    },
    // PALADIN: wings and halo, tower shield, war hammer
    (p, m, t, k, cs) => {
      const wing = s => { for (let i = 0; i < 6; i++) { const x = 60 + s * (18 + i * 7), y = 56 - i * 7; p.poly(cs === 3 ? k : '#fff2c0', [[60 + s * 14, 58 + i * 3], [x, y], [x + s * 8, y + 6], [x - s * 2, y + 22 + i * 4]]); } }; wing(-1); wing(1);
      cape(p, k, 0, 116); legs(p, { leg: m, boot: t }); torso(p, { body: m, trim: t, wide: 4 }); p.rect(t, 57, 58, 6, 18, true); p.rect(t, 51, 63, 18, 5, true);
      arm(p, { sleeve: m, glove: t }, [40, 58], [28, 70], [28, 82]); arm(p, { sleeve: m, glove: t }, [80, 58], [92, 70], [94, 56]);
      pads(p, t, 3, 12);
      head(p, {}); p.poly(m, [[47, 40], [47, 26], [60, 20], [73, 26], [73, 40], [69, 34], [63, 32], [60, 36], [57, 32], [51, 34]]); p.rect(t, 58, 18, 4, 16, true);
      p.ell('#fff6b0', 60, 9, 16, 5, true); p.ell(mixHex(k, '#000000', .5), 60, 9, 11, 2, true);
      p.line(WOOD, 90, 98, 100, 32, 6); p.poly(STEEL, [[86, 20], [116, 24], [113, 42], [83, 38]]); p.line(t, 100, 22, 98, 41, 6);
      p.poly(t, [[10, 60], [42, 60], [42, 104], [26, 118], [10, 104]]); p.poly(m, [[14, 64], [38, 64], [38, 102], [26, 112], [14, 102]]); gem(p, 26, 82, cs === 3 ? '#ff5050' : '#60c8ff', 9); p.rect(t, 25, 66, 3, 6, true); p.rect(t, 25, 93, 3, 14, true);
    },
    // NECROMANCER: hooded skull, green fire, floating skulls, bone staff
    (p, m, t, k, cs) => {
      cape(p, k, 10, 122); p.poly(m, [[46, 74], [74, 74], [84, 122], [74, 114], [66, 124], [60, 114], [52, 124], [46, 114], [36, 122]]); torso(p, { body: m, trim: t }); for (let i = 0; i < 4; i++) p.rect(BONE, 51, 58 + i * 5, 18, 2, true); p.rect(BONE, 59, 56, 2, 24, true);
      arm(p, { sleeve: m, glove: BONE, thick: 11 }, [44, 58], [30, 68], [22, 54]); arm(p, { sleeve: m, glove: BONE, thick: 11 }, [76, 58], [90, 68], [96, 66]);
      skull(p, 60, 38, 11, cs === 1 ? '#c8b890' : BONE, t); p.rect(DARK, 59, 42, 2, 3, true); for (let i = 0; i < 4; i++) p.rect(DARK, 56 + i * 3, 47, 1, 4, true);
      hood(p, k); p.poly(m, [[48, 24], [60, 16], [72, 24], [66, 29], [60, 27], [54, 29]]); if (cs >= 2) for (let i = 0; i < 5; i++) p.poly(GOLD, [[47 + i * 6, 24], [50 + i * 6, 10], [53 + i * 6, 24]]);
      p.line(BONE, 100, 30, 94, 122, 4); skull(p, 101, 22, 9, BONE, t); p.poly(BONE, [[92, 30], [86, 12], [96, 24]]); p.poly(BONE, [[110, 30], [116, 12], [106, 24]]);
      flame(p, 20, 48, 10, t, '#e8ffd0'); skull(p, 18, 92, 7, BONE, t); skull(p, 104, 96, 6, BONE, t); for (const [x, y] of [[30, 100], [10, 74], [110, 78]]) p.ell(t, x, y, 2, 2, true);
    },
    // ALCHEMIST: wild hair, goggles, apron, a flask held high
    (p, m, t, k, cs) => {
      cape(p, k, 0, 108); legs(p, { leg: k, boot: WOOD }); torso(p, { body: m, trim: t, belt: WOOD }); p.poly(mixHex(m, '#000000', .35), [[48, 64], [72, 64], [76, 108], [44, 108]]); p.rect(t, 52, 90, 16, 3, true);
      for (const [x, c] of [[50, '#ff5070'], [60, t], [68, '#60a8ff']]) { p.rect(c, x, 84, 5, 9, true); p.rect(WHITE, x + 1, 80, 3, 4, true); }
      arm(p, { sleeve: k, glove: WOOD }, [44, 58], [28, 62], [24, 42]); arm(p, { sleeve: k, glove: WOOD }, [76, 58], [90, 72], [94, 82]);
      head(p, {}); for (const [x, y] of [[48, 28], [56, 22], [66, 22], [73, 29], [45, 38], [76, 38]]) p.ell(cs === 2 ? WHITE : '#c86830', x, y, 8, 8); p.rect(DARK, 48, 27, 24, 4, true); orb(p, 53, 29, t, 5); orb(p, 67, 29, t, 5); if (cs === 1) p.poly(BONE, [[54, 44], [70, 44], [62, 62]]);
      p.rect(STEEL, 20, 20, 8, 10); p.ell('#c8e8f0', 24, 36, 11, 11); p.ell(t, 24, 39, 9, 7, true); p.rect(WOOD, 21, 16, 6, 5); for (const [x, y, r] of [[30, 14, 4], [18, 8, 3], [34, 4, 2]]) p.ell(t, x, y, r, r, true); p.rect(WHITE, 17, 32, 3, 5, true);
      orb(p, 96, 90, '#ff7030', 9); p.rect(STEEL, 93, 76, 6, 6); p.line(GOLD, 98, 76, 106, 66, 2, true); gem(p, 108, 63, '#fff080', 5);
    },
    // DRUID: antlers, leaf shawl, living staff, butterflies
    (p, m, t, k, cs) => {
      cape(p, k, 6, 116); p.poly(m, [[46, 76], [74, 76], [82, 120], [38, 120]]); torso(p, { body: m, trim: t, belt: WOOD });
      const leaf = (x, y, c) => p.poly(c, [[x, y - 6], [x + 5, y], [x, y + 6], [x - 5, y]]);
      arm(p, { sleeve: m, fore: WOOD }, [44, 58], [30, 70], [26, 58]); arm(p, { sleeve: m, fore: WOOD }, [76, 58], [90, 68], [94, 60]);
      head(p, {}); p.poly(cs === 1 ? WHITE : '#8a7048', [[49, 44], [71, 44], [68, 64], [60, 72], [52, 64]]); p.rect('#8a4038', 56, 47, 8, 2, true); p.poly(k, [[47, 34], [50, 24], [60, 22], [70, 24], [73, 34], [66, 30], [54, 30]]);
      for (const s of [-1, 1]) { const X = v => 60 + s * v; p.line(WOOD, X(9), 26, X(20), 10, 5); p.line(WOOD, X(17), 15, X(32), 12, 4); p.line(WOOD, X(20), 11, X(23), 1, 4); p.line(WOOD, X(28), 12, X(36), 4, 3); }
      for (let i = 0; i < 9; i++) leaf(38 + i * 5.5, 56 + Math.abs(4 - i) * -1 + 6, i % 2 ? k : mixHex(k, '#c8e850', .35));
      if (cs === 2) { p.ell('#c83830', 60, 22, 18, 9); for (const [x, y] of [[50, 20], [62, 17], [70, 22]]) p.ell(WHITE, x, y, 3, 2, true); }
      p.line(WOOD, 98, 24, 92, 122, 6); p.line(WOOD, 98, 24, 110, 14, 4); p.line(WOOD, 98, 24, 88, 10, 4); orb(p, 99, 18, '#a0ff70', 6); for (const [x, y] of [[96, 50], [92, 72], [100, 90], [90, 104]]) leaf(x, y, k);
      for (const [x, y, c] of [[20, 30, '#ffc040'], [106, 40, '#60c0ff'], [14, 76, '#ff70b0']]) { p.poly(c, [[x, y], [x - 8, y - 6], [x - 6, y + 4]], true); p.poly(c, [[x, y], [x + 8, y - 6], [x + 6, y + 4]], true); p.rect(DARK, x - 1, y - 3, 2, 7, true); }
      orb(p, 26, 46, '#a0ff70', 7);
    },
    // PIRATE: tricorn, eyepatch, long coat, cutlass and pistol
    (p, m, t, k, cs) => {
      p.poly(m, [[44, 60], [76, 60], [88, 110], [74, 104], [66, 80], [54, 80], [46, 104], [32, 110]]); legs(p, { leg: k, boot: DARK }); torso(p, { body: m, trim: t, belt: WOOD });
      p.poly(WHITE, [[53, 54], [67, 54], [64, 70], [60, 74], [56, 70]]); for (const y of [62, 70]) { p.rect(t, 47, y, 3, 3, true); p.rect(t, 70, y, 3, 3, true); } p.poly(k, [[46, 76], [74, 76], [72, 84], [66, 82], [64, 96], [58, 82], [48, 84]]);
      arm(p, { sleeve: m, fore: m }, [44, 58], [28, 68], [26, 56]); arm(p, { sleeve: m, fore: m }, [76, 58], [90, 72], [92, 82]);
      pads(p, m, 0, 10); p.rect(t, 34, 58, 14, 3, true); p.rect(t, 72, 58, 14, 3, true);
      head(p, { skin: cs === 2 ? '#a8d0c0' : SKIN, noface: cs === 2 }); if (cs === 2) skull(p, 60, 38, 11, '#c0e8d8', '#40ffb0');
      else { p.rect(DARK, 52, 35, 8, 7, true); p.line(DARK, 50, 32, 72, 42, 2, true); p.poly('#3a2418', [[50, 44], [70, 44], [68, 56], [60, 62], [52, 56]]); p.rect(GOLD, 70, 44, 3, 5, true); p.rect('#8a4038', 56, 47, 8, 2, true); }
      p.poly(DARK, [[32, 30], [46, 24], [48, 12], [60, 8], [72, 12], [74, 24], [88, 30], [72, 33], [60, 29], [48, 33]]); p.line(t, 34, 30, 48, 30, 2, true); p.line(t, 72, 30, 86, 30, 2, true); skull(p, 60, 19, 5, BONE, DARK); p.poly(k, [[70, 14], [88, 2], [92, 10], [76, 20]]);
      p.line(STEEL, 26, 54, 20, 34, 9); p.line(STEEL, 20, 34, 24, 16, 8); p.line(STEEL, 24, 16, 36, 6, 6); p.line(WHITE, 26, 52, 21, 34, 1, true); p.ell(t, 28, 56, 8, 6); p.ell(SKIN, 26, 55, 5, 5);
      p.line(WOOD, 90, 80, 96, 92, 7); p.line(STEEL, 92, 82, 112, 78, 6); p.ell(DARK, 113, 78, 3, 4, true); for (const [x, y] of [[20, 100], [28, 112], [102, 112], [110, 100], [14, 112]]) orb(p, x, y, GOLD, 4);
    },
    // FROSTGUARD: ice plate, crystal crown of spikes, frozen lance
    (p, m, t, k, cs) => {
      cape(p, k, 6, 118); legs(p, { leg: m, boot: k }); torso(p, { body: m, trim: t, wide: 6 }); gem(p, 60, 66, '#c0ffff', 9);
      arm(p, { sleeve: m, glove: k, thick: 12 }, [38, 58], [24, 70], [24, 84]); arm(p, { sleeve: m, glove: k, thick: 12 }, [82, 58], [94, 68], [96, 64]);
      const shard = (x, y, dx, dy, w) => p.poly(t, [[x - w, y], [x + dx, y + dy], [x + w, y]]);
      pads(p, m, 5, 13); shard(30, 50, -12, -24, 6); shard(40, 48, -4, -18, 5); shard(90, 50, 12, -24, 6); shard(80, 48, 4, -18, 5);
      head(p, { noface: true }); p.ell(m, 60, 37, 13, 15); p.poly(DARK, [[50, 35], [70, 35], [68, 42], [62, 41], [60, 52], [58, 41], [52, 42]], true); p.rect('#80ffff', 53, 37, 5, 2, true); p.rect('#80ffff', 62, 37, 5, 2, true);
      shard(50, 28, -8, -18, 4); shard(60, 25, 0, -22, 5); shard(70, 28, 8, -18, 4); if (cs === 2) p.rect(GOLD, 47, 26, 26, 4, true);
      p.line(k, 98, 30, 94, 122, 5); p.poly(t, [[98, 0], [108, 22], [98, 34], [89, 22]]); p.poly('#e8ffff', [[98, 6], [102, 22], [98, 28], [94, 22]], true);
      p.poly(t, [[14, 66], [36, 72], [34, 96], [24, 112], [12, 96]]); p.line('#ffffff', 24, 74, 24, 102, 2, true); p.line('#ffffff', 16, 82, 32, 90, 2, true); p.line('#ffffff', 16, 90, 32, 82, 2, true);
      for (const [x, y] of [[8, 30], [14, 48], [112, 52], [110, 96], [80, 8], [40, 6]]) gem(p, x, y, '#c8f4ff', 3);
    },
    // PYROMANCER: flame for hair, half mask, ember robe, a fire in each hand
    (p, m, t, k, cs) => {
      flame(p, 60, 34, 19, m, t); cape(p, k, 8, 112); p.poly(m, [[46, 76], [74, 76], [84, 122], [36, 122]]); for (let i = 0; i < 7; i++) flame(p, 40 + i * 7, 118, 4, t, '#fff0a0');
      torso(p, { body: m, trim: t }); p.poly(t, [[54, 56], [66, 56], [60, 74]], true); p.rect(k, 57, 84, 6, 34);
      arm(p, { sleeve: m, fore: k, thick: 11 }, [44, 58], [28, 68], [22, 52]); arm(p, { sleeve: m, fore: k, thick: 11 }, [76, 58], [92, 68], [98, 52]);
      pads(p, t, 0, 9); p.poly(t, [[34, 52], [30, 40], [44, 50]]); p.poly(t, [[86, 52], [90, 40], [76, 50]]);
      head(p, { eye: '#ff8020' }); p.poly(k, [[49, 43], [71, 43], [66, 54], [54, 54]]); p.poly(m, [[47, 34], [48, 24], [56, 30], [60, 18], [66, 29], [74, 22], [73, 34], [66, 30], [54, 30]]); p.poly(t, [[56, 28], [60, 20], [64, 28]], true);
      flame(p, 20, 46, 13, '#ff6020', '#ffd848'); flame(p, 100, 46, 13, '#ff6020', '#ffd848'); if (cs === 2) { p.poly(t, [[40, 70], [6, 40], [28, 82]]); p.poly(t, [[80, 70], [114, 40], [92, 82]]); }
      for (const [x, y] of [[12, 80], [22, 100], [104, 90], [96, 112], [34, 14], [88, 16]]) p.rect('#ffc040', x, y, 3, 3, true);
    },
    // ASSASSIN: hood and mask, long scarf, crossed blades, legs fading into smoke
    (p, m, t, k, cs) => {
      p.poly(k, [[66, 52], [86, 46], [104, 58], [118, 52], [108, 68], [90, 62], [72, 62]]); blade(p, 38, 66, 12, 18, 7); blade(p, 82, 66, 108, 18, 7);
      legs(p, { leg: m, boot: DARK, slim: true }); torso(p, { body: m, trim: t }); p.line(t, 46, 56, 74, 80, 4); p.line(t, 74, 56, 46, 80, 4);
      arm(p, { sleeve: m, glove: DARK }, [44, 58], [30, 74], [38, 68]); arm(p, { sleeve: m, glove: DARK }, [76, 58], [90, 74], [82, 68]); hilt(p, 38, 66, Math.atan2(-48, -26), t); hilt(p, 82, 66, Math.atan2(-48, 26), t);
      head(p, { eye: cs === 3 ? '#a0f0ff' : '#d02040' }); hood(p, m); p.poly(m, [[48, 24], [60, 18], [72, 24], [68, 33], [52, 33]]); p.poly(k, [[49, 42], [71, 42], [72, 52], [60, 58], [48, 52]]);
      for (const [x, y, rx] of [[42, 118, 14], [60, 122, 18], [80, 117, 13], [28, 122, 9], [94, 122, 9]]) p.ell(mixHex(k, '#000000', .35), x, y, rx, 6, true);
      for (const [x, y, r] of [[24, 106, 5], [96, 108, 4], [34, 112, 6], [86, 112, 6], [16, 94, 2], [104, 94, 3]]) p.ell(mixHex(k, '#8060a0', .3), x, y, r, r * .8, true);
    },
    // DWARF: short and broad, great beard, horned iron helm, forge hammer and sparks
    (p, m, t, k, cs) => {
      p.poly(k, [[36, 66], [84, 66], [92, 112], [28, 112]]); p.poly(mixHex(m, '#000000', .3), [[42, 96], [58, 96], [57, 112], [43, 112]]); p.poly(mixHex(m, '#000000', .3), [[62, 96], [78, 96], [77, 112], [63, 112]]);
      p.poly(DARK, [[36, 108], [58, 108], [58, 122], [32, 122], [32, 116]]); p.poly(DARK, [[62, 108], [84, 108], [88, 116], [88, 122], [62, 122]]);
      p.poly(m, [[30, 64], [90, 64], [82, 98], [38, 98]]); p.rect(k, 38, 90, 44, 8); p.rect(t, 54, 89, 12, 10, true);
      arm(p, { sleeve: m, glove: k, thick: 15 }, [34, 70], [20, 82], [24, 94]); arm(p, { sleeve: m, glove: k, thick: 15 }, [86, 70], [100, 74], [94, 58]);
      pads(p, t, 9, 14);
      p.ell(SKIN, 60, 52, 14, 13); p.rect(WHITE, 51, 49, 5, 3, true); p.rect(WHITE, 64, 49, 5, 3, true); p.rect(DARK, 53, 49, 2, 3, true); p.rect(DARK, 64, 49, 2, 3, true); p.ell('#c87858', 60, 56, 4, 4);
      const beard = cs === 3 ? '#d8d8e0' : '#b85820'; p.poly(beard, [[44, 56], [54, 60], [60, 58], [66, 60], [76, 56], [80, 72], [70, 90], [64, 82], [60, 96], [56, 82], [50, 90], [40, 72]]); for (const x of [50, 70]) p.rect(t, x - 3, 80, 6, 4, true);
      p.ell(m, 60, 38, 17, 10); p.rect(t, 42, 41, 36, 5); p.rect(t, 58, 27, 4, 14, true); p.poly(BONE, [[44, 40], [30, 36], [28, 20], [36, 30], [47, 32]]); p.poly(BONE, [[76, 40], [90, 36], [92, 20], [84, 30], [73, 32]]); if (cs === 1) for (let i = 0; i < 4; i++) p.poly(GOLD, [[47 + i * 7, 32], [51 + i * 7, 20], [55 + i * 7, 32]]);
      p.line(WOOD, 90, 76, 102, 24, 7); p.poly(STEEL, [[82, 8], [118, 16], [112, 40], [76, 32]]); p.line(t, 100, 12, 94, 36, 7); gem(p, 98, 24, '#60ffe0', 5);
      for (const [x, y] of [[72, 12], [66, 24], [76, 42], [116, 50], [108, 58], [68, 4]]) p.rect('#ffd850', x, y, 3, 3, true);
    },
    // SORCERESS: long hair, tiara, flowing gown, orbiting crystals
    (p, m, t, k, cs) => {
      const hair = ['#c8c0f0', '#5a3418', '#f0f0ff', '#1c1028'][cs]; p.poly(hair, [[46, 28], [60, 22], [74, 28], [84, 52], [80, 80], [88, 94], [72, 90], [70, 60], [50, 60], [48, 90], [32, 94], [40, 80], [36, 52]]);
      cape(p, k, 10, 120); p.poly(m, [[50, 74], [70, 74], [90, 122], [72, 118], [60, 124], [48, 118], [30, 122]]); p.poly(t, [[56, 82], [64, 82], [68, 118], [52, 118]]);
      torso(p, { body: m, trim: t, belt: t, wide: -3 });
      arm(p, { sleeve: SKIN, fore: m, thick: 8 }, [45, 58], [30, 66], [24, 50]); arm(p, { sleeve: SKIN, fore: m, thick: 8 }, [75, 58], [90, 66], [96, 50]);
      head(p, { eye: '#8040e0' }); p.poly(hair, [[48, 34], [50, 24], [60, 22], [70, 24], [72, 34], [62, 28], [54, 32]]); p.rect(t, 49, 28, 22, 3, true); gem(p, 60, 24, '#60f0ff', 7); gem(p, 51, 26, t, 4); gem(p, 69, 26, t, 4); gem(p, 60, 57, t, 5);
      for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; p.rect(t, 60 + Math.cos(a) * 52, 56 + Math.sin(a) * 34 * (Math.cos(a) > 0 ? 1 : 1), 2, 2, true); }
      orb(p, 22, 40, '#ff80e0', 8); gem(p, 100, 34, '#60e8ff', 11); gem(p, 12, 74, '#ffe070', 8); gem(p, 108, 70, '#c080ff', 9); gem(p, 90, 10, '#80ffb0', 6); gem(p, 30, 12, '#80c0ff', 5);
    },
    // DARK KNIGHT: black plate, tall horns, burning eyes, cursed greatsword, dark fire
    (p, m, t, k, cs) => {
      for (const [x, y, s] of [[18, 104, 10], [100, 100, 12], [30, 80, 7], [92, 70, 8], [14, 60, 5]]) flame(p, x, y, s, mixHex(t, '#000000', .35), t);
      cape(p, k, 12, 120); legs(p, { leg: m, boot: mixHex(m, '#000000', .3) }); torso(p, { body: m, trim: t, wide: 6 }); p.line(t, 52, 56, 60, 68, 2, true); p.line(t, 60, 68, 56, 76, 2, true); p.line(t, 68, 58, 60, 68, 2, true);
      arm(p, { sleeve: m, glove: m, thick: 13 }, [38, 58], [28, 74], [48, 76]); arm(p, { sleeve: m, glove: m, thick: 13 }, [82, 58], [90, 76], [68, 76]);
      pads(p, m, 6, 14); for (const s of [-1, 1]) { const X = v => 60 + s * v; p.poly(m, [[X(22), 50], [X(38), 30], [X(34), 52]]); p.poly(m, [[X(32), 54], [X(50), 44], [X(40), 60]]); p.ell(t, X(24), 56, 3, 3, true); }
      head(p, { noface: true }); p.ell(m, 60, 37, 13, 15); p.poly(DARK, [[49, 34], [71, 34], [66, 44], [62, 43], [60, 50], [58, 43], [54, 44]], true); p.poly(t, [[52, 37], [58, 39], [53, 41]], true); p.poly(t, [[68, 37], [62, 39], [67, 41]], true);
      p.poly(m, [[48, 30], [34, 24], [28, 2], [40, 18], [52, 22]]); p.poly(m, [[72, 30], [86, 24], [92, 2], [80, 18], [68, 22]]); if (cs === 2) p.poly(t, [[56, 24], [60, 8], [64, 24]]);
      p.poly(k, [[52, 82], [68, 82], [66, 116], [60, 126], [54, 116]]); p.line(t, 60, 88, 60, 114, 2, true); p.line(m, 34, 80, 86, 80, 7); p.line(WOOD, 60, 76, 60, 62, 6); gem(p, 60, 60, t, 6); gem(p, 60, 80, t, 5);
      p.ell(m, 52, 76, 6, 6); p.ell(m, 68, 76, 6, 6);
    }];
  // where each face sits, for the small portraits
  const FACE = [[60, 34], [60, 36], [60, 34], [60, 38], [60, 36], [60, 34], [60, 36], [60, 36], [60, 36], [60, 36], [60, 34], [60, 36], [60, 40], [60, 46], [60, 38], [60, 34]];

  function get(cls, cos) {
    const key = cls * 4 + cos; let c = cache.get(key);
    if (!c) { const p = painter(), d = DYES[cls][cos]; FIG[cls](p, d[0], d[1], d[2], cos); c = p.finish(); if (cache.size > 40) cache.delete(cache.keys().next().value); cache.set(key, c); }
    return c;
  }
  return { W, H, get, face: cls => FACE[cls], dyes: (cls, cos) => DYES[cls][cos] };
})();
