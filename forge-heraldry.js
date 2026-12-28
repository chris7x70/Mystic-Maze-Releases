'use strict';
// ===== Heraldry: a coat of arms built in layers, pixel by pixel, and kept once built =====
// A seal is 48x64 (crest on top, shield below). A badge is 16x16. A banner carries the seal. All are drawn with hard edges.
FORGE_ART.GEM = `....1111|...12221|..122211|.1222111|11111111|13311113|.1331113|..133113|...13313|....1333|.....133|......13|.......1|........|.2.....2|2.2...2.`;   // for those who have gathered the crystals
const HER = {
  // name, field, second field, metal, light, shade
  palettes: [
    ['INFERNAL ROYAL', '#8E1B1B', '#3A0A10', '#E8B42C', '#FFF0B0', '#7A3A08'], ['WINTER COURT', '#1E4E8C', '#0E2440', '#C8E4F4', '#FFFFFF', '#4C7CA8'],
    ['NIGHT VEIL', '#2A2438', '#0E0C18', '#B9A8E0', '#EDE6FF', '#5A4A88'], ['GRAVE IVORY', '#2E2E2A', '#14140F', '#D8D0B0', '#FBF6DE', '#77705A'],
    ['SUN TEMPLE', '#E8DCB0', '#B8933C', '#8C2A14', '#D8632C', '#4A1408'], ['ROYAL PURPLE', '#4A1C6E', '#240A38', '#F0C850', '#FFF2BC', '#8A5C10'],
    ['IRON BANNER', '#55606C', '#2A3038', '#E8E8EC', '#FFFFFF', '#8A8E98'], ['RIOT', '#C0306A', '#4A0E2C', '#F4E040', '#FFFBB8', '#8A7408'],
    ['TEMPEST', '#143C58', '#081828', '#60E0F0', '#D4FBFF', '#1C7C94'], ['ELDERWOOD', '#2C5A24', '#10280C', '#D8C070', '#F8ECB0', '#6E5418'],
    ['DEEP SEA', '#0C5860', '#042428', '#E8D8A0', '#FFF8D8', '#8C7434'], ['STONEHOLD', '#6A5A48', '#342A20', '#E0C8A0', '#FFF0D4', '#8A6C40'],
    ['BLOOD OATH', '#6C0810', '#1C0204', '#E0E0E0', '#FFFFFF', '#8C8C8C'], ['ARCANE', '#301C70', '#120838', '#70F0C8', '#D8FFF0', '#1C9070'],
    ['OLD PARCHMENT', '#C8B080', '#94784C', '#2C1C0C', '#6C4C24', '#000000'], ['KNIGHTS WHITE', '#E8E8F0', '#B8B8C8', '#1C3C9C', '#4C74D8', '#0A1848'],
    ['GOLD HOARD', '#B8860C', '#6C4804', '#FFF4C0', '#FFFFFF', '#3C2800'], ['FOOLS MOTLEY', '#2C8C3C', '#8C2C8C', '#FFE860', '#FFFFD0', '#8C6C00'],
    ['EMBER ASH', '#3C3434', '#181414', '#F07028', '#FFC870', '#8C300C'], ['ROSE KNIGHT', '#A8485C', '#541C2C', '#FFE4E0', '#FFFFFF', '#C89094'],
    ['STARFIELD', '#10143C', '#04061C', '#F8F0A0', '#FFFFFF', '#8890D0'], ['THE VOID', '#101010', '#000000', '#9C6CF0', '#DCC8FF', '#482C88'],
    ['BROTHERS GREEN', '#1C6C50', '#0A3426', '#F0D890', '#FFF8D0', '#8C6C28'], ['FAR ROADS', '#8C5424', '#46280E', '#9CD8E8', '#E8FAFF', '#3C7C94']
  ],
  shields: ['HEATER', 'ROUND', 'KITE', 'POINTED', 'STANDARD', 'DIAMOND', 'OVAL', 'SQUIRE', 'NOTCHED', 'WAISTED', 'HEXAGON', 'CUT CORNERS'],
  patterns: [
    ['SOLID', () => false], ['SPLIT UPRIGHT', u => u > .5], ['SPLIT ACROSS', (u, v) => v > .5], ['QUARTERED', (u, v) => u > .5 !== v > .5],
    ['SLANTED STRIPE', (u, v) => Math.abs(u - v) < .18], ['CHEVRON', (u, v) => Math.abs(v - .42 - Math.abs(u - .5) * .9) < .12], ['CROSS', (u, v) => Math.abs(u - .5) < .11 || Math.abs(v - .45) < .09],
    ['SALTIRE', (u, v) => Math.abs(u - v) < .1 || Math.abs(u + v - 1) < .1], ['CHEQUERED', (u, v) => (Math.floor(u * 6) + Math.floor(v * 7)) % 2 === 0], ['LOZENGE', (u, v) => Math.abs(u - .5) + Math.abs(v - .45) < .38],
    ['SUNBURST', (u, v) => Math.floor((Math.atan2(v - .45, u - .5) + Math.PI) / (Math.PI / 8)) % 2 === 0], ['SPLIT SLANTED', (u, v) => u + v > 1], ['MEDALLION', (u, v) => Math.hypot(u - .5, (v - .45) * 1.1) < .34],
    ['TWIN STRIPES', u => Math.abs(u - .28) < .08 || Math.abs(u - .72) < .08], ['STEPPED', (u, v) => Math.floor(Math.max(Math.abs(u - .5), Math.abs(v - .5)) * 12) === 4], ['RINGS', (u, v) => Math.floor(Math.hypot(u - .5, v - .45) * 10) % 2 === 1]
  ],
  // borders: what colour a pixel d steps in from the edge takes (1 metal, 2 light, 3 shade); at = how far along the edge
  borders: [
    ['PLAIN', d => d < 2 ? 1 : 0], ['HEAVY', d => d < 4 ? d < 1 ? 3 : 1 : 0], ['THIN', d => d < 1 ? 2 : 0], ['DOUBLE', d => d < 1 || d === 3 ? 1 : 0],
    ['STUDDED', (d, x, y) => d < 1 ? 3 : d < 4 ? ((x + y) % 7 < 3 && d > 0 && d < 3 ? 2 : 1) : 0], ['ROPE', (d, x, y) => d < 3 ? (Math.floor((x + y) / 2) % 2 ? 1 : 3) : 0], ['DASHED', (d, x, y) => d < 2 ? ((x + y) % 6 < 3 ? 1 : 3) : 0],
    ['GILDED', d => d < 1 ? 2 : d < 2 ? 1 : d < 3 ? 3 : 0], ['BEADED', (d, x, y) => d < 1 ? 1 : d === 2 && (x + y) % 4 === 0 ? 2 : 0], ['TRIPLE', d => d === 0 || d === 2 || d === 4 ? [2, 1, 3][d / 2] : 0], ['SHADOWED', d => d < 2 ? 3 : d < 3 ? 1 : 0], ['NONE', () => 0],
    ['VETERAN', (d, x, y) => d < 1 ? 2 : d < 4 ? ((x + 2 * y) % 8 < 4 ? 1 : 3) : d === 4 ? 2 : 0, 'five'], ['ANCIENT CROWN', (d, x, y) => d < 5 ? (d === 2 && (x * 3 + y) % 9 < 2 ? 2 : d < 1 || d > 3 ? 1 : 3) : 0, 'ancient']
  ],
  // crests: half a row of eight, mirrored, eight rows
  crests: [
    ['NONE', ''], ['CROWN', '........|........|.1...2..|.11.121.|.1111111|.1222221|.1311131|.1111111'], ['PLUME', '......22|.....222|....2221|....221.|.....21.|......21|....1111|..111111'],
    ['HORNS', '2.......|22......|.21.....|.211....|..211...|..2111..|...11111|....1111'], ['WINGS', '2.......|22......|1222....|.11222..|..112221|...11121|.....111|......11'], ['STAR', '.......2|.......2|.....222|....2222|.....222|.....2.2|......11|....1111'],
    ['LAUREL', '........|..2..2..|.21.21..|.1..1...|21......|11.....2|.11...22|..111111'], ['HELM', '.......2|......22|....1111|...11111|...13333|...11113|...11111|....1111'], ['TORCH', '.......2|......22|.....212|.....222|......21|......11|.......3|....3333'], ['SPIKES', '........|.2......|.1...2..|.11..1..|.11.111.|.11.1111|.1111111|.3333333'],
    ['MYSTIC ARSENAL', '22.....2|.12....2|..12..22|...12.22|....1221|.....121|..331111|..3.1111', 'arsenal'], ['HUNTERS', '1......2|11....22|.11..222|..1.2222|..112122|...11111|....1311|.....111', 'hunters'], ['LEGEND', '2..2..22|.2.2.221|..222211|22221111|..222211|.2.21133|2..11111|...11111', 'hundred']
  ],
  banners: ['POINTED', 'SWALLOWTAIL', 'SQUARE', 'ROUNDED', 'THREE TAILS', 'FLAG', 'PENNANT', 'BATTLE STANDARD', ['WARLORD', 'stages']],
  emblems: ['FLAME', 'SNOWFLAKE', 'CRESCENT', 'SKULL', 'SUN', 'CROWN', 'SWORDS', 'JESTER', 'BOLT', 'TREE', 'ANCHOR', 'MOUNTAIN', 'CLAW', 'CRYSTAL', 'RUNE', 'SHIELD', 'CHALICE', 'SPIRAL', 'BROKENBLADE', 'DROP', 'STAR', 'ECLIPSE', 'LINKED', 'COMPASS', 'GEM']
};
const HER_EMBLEM_LOCK = { GEM: 'crystals' };

const Heraldry = {
  cache: new Map(),
  // ---------- outlines ----------
  inside(shape, x, y) {   // 48x56
    const u = (x + .5 - 24) / 23, v = (y + .5) / 56, a = Math.abs(u);
    switch (shape) {
      case 0: return a <= (v < .45 ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow((v - .45) / .55, 2))));
      case 1: return Math.hypot(u, (y + .5 - 28) / 25) <= 1;
      case 2: return v < .25 ? a <= Math.sqrt(1 - Math.pow((.25 - v) / .26, 2)) * .92 : a <= .92 * (1 - (v - .25) / .75);
      case 3: return a <= (v < .55 ? 1 : 1 - (v - .55) / .45) && (v > .1 || a <= .6 + v * 4);
      case 4: return a <= .9 && v < .95;
      case 5: return a + Math.abs(v - .5) * 2 <= 1.04;
      case 6: return Math.hypot(u / .92, (y + .5 - 28) / 28) <= 1;
      case 7: return a <= 1 && (v < .78 || a <= 1 - (v - .78) / .22);
      case 8: return a <= (v < .5 ? 1 : Math.sqrt(Math.max(0, 1 - Math.pow((v - .5) / .5, 2)))) && !(v < .14 && a < .34 - v * 2);
      case 9: return a <= (v < .2 ? 1 : v < .5 ? 1 - Math.sin((v - .2) / .3 * Math.PI) * .18 : Math.sqrt(Math.max(0, 1 - Math.pow((v - .5) / .5, 2))));
      case 10: return v < .2 ? a <= .55 + v * 2.25 : v > .8 ? a <= .55 + (1 - v) * 2.25 : a <= 1;
      default: return a <= 1 && v < .98 && a + (v < .5 ? .5 - v : v - .5) * 2 <= 1.7;
    }
  },
  grid: (w, h) => ({ w, h, p: new Array(w * h).fill(null), set(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y * this.w + x] = c; }, at(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.p[y * this.w + x] : null; } }),
  // a shape filled with its field, its pattern and its border
  field(G_, mask, box, spec, pal) {
    const [x0, y0, w, h] = box, pat = HER.patterns[spec.pattern][1], bord = HER.borders[spec.border][1];
    const depth = (x, y) => { for (let d = 0; d < 6; d++) for (const [dx, dy] of [[d + 1, 0], [-d - 1, 0], [0, d + 1], [0, -d - 1]]) if (!mask(x + dx, y + dy)) return d; return 9; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!mask(x, y)) continue; const d = depth(x, y), b = bord(d, x, y);
      G_.set(x0 + x, y0 + y, b ? pal[2 + b] : pat((x + .5) / w, (y + .5) / h) ? pal[2] : pal[1]);
    }
  },
  emblem(G_, id, x, y, k, pal) {
    const R = forgeRows(id), on = (i, j) => i >= 0 && i < 16 && j >= 0 && j < 16 && R[j][i] && R[j][i] !== '.';
    for (let j = -1; j <= 16; j++) for (let i = -1; i <= 16; i++) if (!on(i, j) && (on(i + 1, j) || on(i - 1, j) || on(i, j + 1) || on(i, j - 1))) for (let q = 0; q < k; q++) for (let r = 0; r < k; r++) { if (G_.at(x + i * k + r, y + j * k + q)) G_.set(x + i * k + r, y + j * k + q, pal[5]); }
    for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) if (on(i, j)) for (let q = 0; q < k; q++) for (let r = 0; r < k; r++) G_.set(x + i * k + r, y + j * k + q, pal[2 + +R[j][i]]);
  },
  crest(G_, spec, pal, cx) {
    const c = HER.crests[spec.crest]; if (!c || !c[1]) return;
    c[1].split('|').forEach((half, j) => { const row = half.slice(0, 8) + [...half.slice(0, 8)].reverse().join(''); for (let i = 0; i < 16; i++) if (row[i] && row[i] !== '.') G_.set(cx - 8 + i, j, pal[2 + +row[i]]); });
  },
  // ---------- the three things that are drawn ----------
  seal(spec) {
    const pal = HER.palettes[spec.palette], g = Heraldry.grid(48, 64), mask = (x, y) => x >= 0 && x < 48 && y >= 0 && y < 56 && Heraldry.inside(spec.shield, x, y);
    Heraldry.field(g, mask, [0, 8, 48, 56], spec, pal);
    const E = [spec.first, spec.second, spec.third].filter(Boolean);
    if (E.length === 1) Heraldry.emblem(g, E[0], 8, 18, 2, pal);
    else if (E.length === 2) { Heraldry.emblem(g, E[0], 8, 12, 2, pal); Heraldry.emblem(g, E[1], 16, 45, 1, pal); }
    else if (E.length === 3) { Heraldry.emblem(g, E[1], 6, 12, 1, pal); Heraldry.emblem(g, E[2], 26, 12, 1, pal); Heraldry.emblem(g, E[0], 8, 28, 2, pal); }
    Heraldry.crest(g, spec, pal, 24);
    return g;
  },
  badge(spec) {   // small: one symbol on the field, nothing that turns to mud
    const pal = HER.palettes[spec.palette], g = Heraldry.grid(18, 18);
    for (let y = 0; y < 18; y++) for (let x = 0; x < 18; x++) if (!((x === 0 || x === 17) && (y === 0 || y === 17))) g.set(x, y, x === 0 || y === 0 || x === 17 || y === 17 ? pal[3] : pal[1]);
    Heraldry.emblem(g, spec.first, 1, 1, 1, pal); return g;
  },
  banner(spec) {
    const s = spec.banner, flat = s === 5 || s === 6, W = flat ? 96 : 64, H_ = flat ? 70 : 100, g = Heraldry.grid(W, H_), pal = HER.palettes[spec.palette];
    const x0 = flat ? 6 : 4, y0 = 6, w = flat ? 88 : 56, h = flat ? 60 : 92;
    const mask = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return false; const u = Math.abs(x + .5 - w / 2) / (w / 2), v = (y + .5) / h;
      switch (s) {
        case 0: return v < .8 || u <= (1 - v) / .2;
        case 1: return v < .78 || u >= (v - .78) / .22;
        case 3: return v < .72 || Math.hypot(u, (v - .72) / .28) <= 1;
        case 4: return v < .8 || Math.floor(x / (w / 6)) % 2 === 0;
        case 5: return true;
        case 6: return Math.abs(v - .5) <= .5 * (1 - x / w * .85);
        case 7: return v < .9 && (v < .7 || u > .18 + (v - .7));
        case 8: return v < .76 || (u >= .55 && u <= .95) || u < .2 && v < .92;
        default: return true;
      }
    };
    Heraldry.field(g, mask, [x0, y0, w, h], spec, pal);
    for (let x = 0; x < W; x++) if (!flat) { g.set(x, 3, pal[3]); g.set(x, 4, pal[5]); }
    if (flat) for (let y = 0; y < H_; y++) { g.set(3, y, pal[3]); g.set(4, y, pal[5]); }
    for (const [x, y] of flat ? [[3, 2], [4, 2], [3, 3], [4, 3]] : [[0, 2], [1, 2], [W - 2, 2], [W - 1, 2], [0, 5], [W - 1, 5]]) g.set(x, y, pal[4]);
    const sg = Heraldry.seal(spec), dx = flat ? s === 6 ? 7 : 24 : 8, dy = flat ? 4 : 12;
    for (let y = 0; y < 64; y++) for (let x = 0; x < 48; x++) if (sg.at(x, y)) g.set(dx + x, dy + y, sg.at(x, y));
    return g;
  },
  // ---------- painting, once built kept ----------
  canvas(kind, spec) {
    const key = kind + JSON.stringify([spec.shield, spec.banner, spec.pattern, spec.palette, spec.border, spec.crest, spec.first, spec.second, spec.third]);
    let c = Heraldry.cache.get(key); if (c) return c;
    const g = Heraldry[kind](spec); c = document.createElement('canvas'); c.width = g.w; c.height = g.h; const x2 = c.getContext('2d');
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const col = g.at(x, y); if (!col) continue; let n = 1; while (x + n < g.w && g.at(x + n, y) === col) n++; x2.fillStyle = col; x2.fillRect(x, y, n, 1); x += n - 1; }
    if (Heraldry.cache.size > 80) Heraldry.cache.delete(Heraldry.cache.keys().next().value);
    Heraldry.cache.set(key, c); return c;
  },
  // x, y: top left. k: size of a pixel. A seal is 48k x 64k
  draw(spec, x, y, k = 1, kind = 'seal') { const c = Heraldry.canvas(kind, spec); ctx.drawImage(c, Math.round(x), Math.round(y), c.width * k, c.height * k); if (k >= 2 && Heraldry.rich()) Heraldry.shine(spec, Math.round(x), Math.round(y), k, kind, U.menuT); },
  // Classic stays clean; the richer looks get a glint, unless motion is turned down
  rich: () => typeof DISP !== 'undefined' && DISP.look !== 'classic' && !(typeof calm === 'function' && calm()),
  rows: new Map(),
  // the runs of painted pixels in each row, so light never falls outside the arms
  runs(kind, spec) {
    const key = kind + spec.shield + '.' + spec.banner + '.' + spec.crest; let R = Heraldry.rows.get(key); if (R) return R;
    const g = Heraldry[kind](spec); R = [];
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (g.at(x, y)) { let n = 1; while (x + n < g.w && g.at(x + n, y)) n++; R.push([y, x, x + n]); x += n; }
    if (Heraldry.rows.size > 80) Heraldry.rows.delete(Heraldry.rows.keys().next().value);
    Heraldry.rows.set(key, R); return R;
  },
  // a slanted bar of light crossing every few seconds. The hundred-expedition crest also sparkles
  shine(spec, x, y, k, kind, t) {
    const p = (t % 4) / .9;
    if (p < 1) { const at = -20 + p * 190; ctx.save(); ctx.globalAlpha = .35; ctx.fillStyle = '#ffffff'; for (const [row, a, b] of Heraldry.runs(kind, spec)) { const l = Math.max(a, Math.round(at - row)), r = Math.min(b, Math.round(at - row) + 5); if (r > l) ctx.fillRect(x + l * k, y + row * k, (r - l) * k, k); } ctx.restore(); }
    const c = HER.crests[spec.crest];
    if (kind === 'seal' && c && c[2] === 'hundred') for (let i = 0; i < 3; i++) { const q = Math.floor(t * 5 + i * 2); ctx.fillStyle = '#ffffff'; const sx = x + (16 + (q * 7) % 16) * k, sy = y + (q * 3) % 8 * k; ctx.fillRect(sx - k, sy, k * 3, k); ctx.fillRect(sx, sy - k, k, k * 3); }
  },
  // only the shape of something not yet earned
  shadow(kind, spec, col) {
    const key = 'shadow' + kind + col + JSON.stringify(spec); let c = Heraldry.cache.get(key); if (c) return c;
    const g = Heraldry[kind](spec); c = document.createElement('canvas'); c.width = g.w; c.height = g.h; const x2 = c.getContext('2d'); x2.fillStyle = col;
    for (const [y, a, b] of Heraldry.runs(kind, spec)) x2.fillRect(a, y, b - a, 1);
    if (Heraldry.cache.size > 80) Heraldry.cache.delete(Heraldry.cache.keys().next().value);
    Heraldry.cache.set(key, c); return c;
  },
  mark(spec, x, y, size = 18) { ctx.drawImage(Heraldry.canvas('badge', spec), Math.round(x), Math.round(y), size, size); },
  // ---------- arms suited to a name ----------
  hash(t) { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; },
  TONE: { fierce: [0, 12, 18, 6], cold: [1, 6, 15], secret: [2, 21, 20], grim: [3, 21, 12], holy: [4, 15, 16], noble: [5, 0, 16], wild: [7, 17, 9], calm: [9, 22, 11], bold: [10, 23, 8], steady: [11, 6, 14], arcane: [13, 5, 20], old: [14, 11, 3], bright: [16, 20, 4], odd: [17, 7, 13], warm: [22, 19, 11] },
  suggest(families, name) {
    const r = ForgeNames.rng(Heraldry.hash(name)), F = families.map(id => ForgeWords.family(id)).filter(Boolean), em = [...new Set(F.map(f => f.emblem))], tone = F.length ? F[F.length > 1 ? 1 : 0].tone : 'noble';
    const P = Heraldry.TONE[tone] || [0], n = L => Math.floor(r() * L);
    return { shield: n(12), banner: n(8), pattern: n(16), palette: P[n(P.length)], border: n(11), crest: n(10), first: em[0] || 'SHIELD', second: em[1] || null, third: em[2] || null };
  },
  // arms from a save or from afar: anything out of range is set right
  clean(h) {
    const at = (v, n) => Number.isInteger(v) && v >= 0 && v < n ? v : 0, em = v => HER.emblems.includes(v) ? v : null, o = h || {};
    return { shield: at(o.shield, HER.shields.length), banner: at(o.banner, HER.banners.length), pattern: at(o.pattern, HER.patterns.length), palette: at(o.palette, HER.palettes.length), border: at(o.border, HER.borders.length), crest: at(o.crest, HER.crests.length), first: em(o.first) || 'SHIELD', second: em(o.second), third: em(o.third) };
  }
};
