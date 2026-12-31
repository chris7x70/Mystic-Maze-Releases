'use strict';
// ===== Fellowships: several teams of warriors on one board =====
// Any mode may call Teams.form() from its setup. From then on a warrior's side is p.team, G.teams holds what everyone may know about each side,
// and friends cannot hurt each other. Everything else in the game asks colOf(), PNAME() and allied(), so it works for four warriors or twelve.
const TEAMS = { size: 3, lives: 0, back: [6, 12, 2], safe: 3, hp: 1, guard: 1.6, duel: .5, top: 2, say: 14, crown: [.6, 1.3] };   // warriors on a side; shared lives (0: no limit); seconds before a fallen warrior returns: first, most, and how much longer each time; seconds nobody can harm whoever returns, unless they strike first; health they return with; how much softer every blow lands on a warrior, and how hard warriors hit each other, with twelve of them about (health itself is never changed: a warrior's number is the same in every mode); places that go through; seconds between two reports of your place; the first's extra gold and experience
// Fellowships that may stand against you. id: their name in a saved game, never to change. seat: the corner and color they take. style: how they like to play.
// want: the callings they gather, best first; the first one leads them. crest: nine rows of nine
const FELLOWSHIPS = [
  { id: 'iron', name: 'THE IRON COVENANT', seat: 1, style: ['defend', 'warlord'], want: [0, 7, 13, 10, 5], crest: '101010101111111111011111110011111110011101110011000110011000110111000111111000111' },
  { id: 'storm', name: 'THE STORMGUARD', seat: 1, style: ['conquer', 'raid'], want: [4, 14, 1, 10, 9], crest: '000011110000111100001111000011111110001111100000111000001110000001100000011000000' },
  { id: 'frost', name: 'THE FROSTBOUND', seat: 1, style: ['defend', 'conquer'], want: [10, 1, 8, 5, 2], crest: '000010000010111010001010100010111010111111111010111010001010100010111010000010000' },
  { id: 'void', name: 'THE VOIDWALKERS', seat: 1, style: ['raid', 'hunter'], want: [15, 14, 2, 6, 12], crest: '000010000000010000000111000001101100111000111001101100000111000000010000000010000' },
  { id: 'hunt', name: 'THE WILD HUNT', seat: 2, style: ['hunter', 'conquer'], want: [1, 4, 8, 13, 12], crest: '100000001101000101101000101111000111011101110001111100000111000000111000000010000' },
  { id: 'thorn', name: 'THE THORN BROTHERHOOD', seat: 2, style: ['warlord', 'defend'], want: [8, 13, 3, 4, 1], crest: '000110000001101000010001010000111100001100010010100000011000000001111010000001100' },
  { id: 'shadow', name: 'THE SHADOW COURT', seat: 2, style: ['raid', 'hunter'], want: [12, 15, 6, 3, 14], crest: '000111100001110000011100000011100000011100000011100000011110001001111111000111110' },
  { id: 'hollow', name: 'THE HOLLOW LEGION', seat: 2, style: ['warlord', 'raid'], want: [6, 15, 0, 11, 13], crest: '001111100011111110110010011110010011111101111011111110001111100001010100001010100' },
  { id: 'gold', name: 'THE GOLDEN COMPANY', seat: 3, style: ['hunter', 'defend'], want: [9, 5, 7, 3, 0], crest: '000000000100010001110010011101111101101111101111111111111111111000000000111111111' },
  { id: 'lantern', name: 'THE BLACK LANTERN', seat: 3, style: ['hunter', 'raid'], want: [3, 6, 5, 9, 12], crest: '000111000001000100001000100011111110010010010010111010010010010011111110001111100' },
  { id: 'watch', name: 'THE LAST WATCH', seat: 3, style: ['defend', 'warlord'], want: [5, 1, 13, 0, 10], crest: '010101010011111110001111100001101100001101100001111100001111100011111110111111111' },
  { id: 'ash', name: 'THE ASHEN ORDER', seat: 3, style: ['conquer', 'warlord'], want: [11, 0, 2, 7, 15], crest: '001000100000111000000111000111111111111111111000111000001111100000111000000010000' }
];
const STURDY = [0, 4, 5, 10, 13, 15], ODD = .12, OLD = .55;   // callings that can stand in front; how often a strange party comes along; how often a corner goes to somebody you have met before
const STYLES = { defend: 'DEFENDERS', warlord: 'WARLORDS', raid: 'RAIDERS', hunter: 'OPPORTUNISTS', conquer: 'CONQUERORS' };
const ORDINAL = ['', '1ST', '2ND', '3RD', '4TH'];
// Arcade: how many sides, how many warriors on each. The modes named here may be played in Fellowships: all eight
const FORMATS = [{ id: 'free', name: 'FREE FOR ALL', n: 4, size: 1, desc: 'FOUR WARRIORS, EACH FOR THEMSELVES' }, { id: 'duos', name: 'DUOS', n: 2, size: 2, desc: 'TWO AGAINST TWO' }, { id: 'duel', name: 'FELLOWSHIP DUEL', n: 2, size: 3, desc: 'THREE AGAINST THREE' }, { id: 'triple', name: 'TRIPLE THREAT', n: 3, size: 3, desc: 'THREE FELLOWSHIPS OF THREE' }, { id: 'royale', name: 'FELLOWSHIP ROYALE', n: 4, size: 3, desc: 'FOUR FELLOWSHIPS OF THREE' }], TEAMMODES = ['key', 'rush', 'hunt', 'jail', 'relic', 'last', 'survival', 'siege'];
const formatOf = id => FORMATS.find(f => f.id === id) || FORMATS[0];
const HUES = ['RED', 'BLUE', 'GREEN', 'YELLOW'], COMRADE = .85;   // the colors by name; how clever a player's own companions are, whatever the difficulty
const WARORDERS = ['FREE', 'ATTACK', 'DEFEND', 'RELICS'];         // what a player may ask of the companions in Arcade
const hueOf = t => G && G.teams && G.teams[t] && G.teams[t].hue !== undefined ? G.teams[t].hue : t % 4;   // a side's color and shape
// ----- team colors: nine to choose from, and no two sides on a board ever wearing ones that look alike -----
PCOL.push('#FF8A1E', '#A45CFF', '#35E0E0', '#FF6EC7', '#F2F2F2');   // after red, blue, green and yellow
const HUE_NAMES = ['RED', 'BLUE', 'GREEN', 'YELLOW', 'ORANGE', 'PURPLE', 'CYAN', 'PINK', 'WHITE'];
const HUE_ARMS = [0, 1, 9, 16, 18, 5, 8, 7, 15];   // the banner colors that go with each
const HUE_NEAR = [[0, 4], [0, 7], [4, 3], [2, 6], [6, 1], [1, 5], [5, 7], [6, 8]];
const TeamHue = {
  near: (a, b) => a === b || HUE_NEAR.some(([x, y]) => x === a && y === b || x === b && y === a),
  mine: F => F && F.hue >= 0 && F.hue < HUE_NAMES.length ? F.hue | 0 : 0,
  // rows with a .hue: whoever wears one that can be told from yours and from the others keeps it, the rest are dealt another
  deal(mine, rows) {
    const fits = (h, worn) => h !== undefined && !worn.some(w => TeamHue.near(w, h)), all = HUE_NAMES.map((n, i) => i);
    // fills the rows from k on, never painting itself into a corner; keep: whether a color already worn must stay
    const fill = (k, worn, keep) => {
      if (k >= rows.length) return [];
      const r = rows[k], try_ = keep && fits(r.hue, worn) ? [r.hue] : mrand.shuffle(all.filter(h => fits(h, worn)));
      for (const h of try_) { const rest = fill(k + 1, worn.concat(h), keep); if (rest) return [h, ...rest]; }
      return null;
    };
    const hues = fill(0, [mine], true) || fill(0, [mine], false); rows.forEach((r, i) => { r.hue = hues[i]; });
    return rows;
  }
};
const fellowCol = F => PCOL[TeamHue.mine(F)];
// seat i of the round being played
const pcol = i => PCOL[G && G.champ && G.champ.hue ? G.champ.hue[i] : G && G.teams && G.players[i] ? hueOf(G.players[i].team) : i % 4];
// the color of a warrior: their own in a match for four, their side's when Fellowships meet
const colOf = p => PCOL[G && G.teams ? hueOf(p.team) : G && G.stage && p.team === 0 ? G.myHue || 0 : G && G.champ && G.champ.hue ? G.champ.hue[p.id] : p.id % 4];
const lordCol = id => id >= 0 && G.players[id] ? colOf(G.players[id]) : undefined;
const sideName = p => G.teams ? G.teams[p.team].name : PNAME(p);   // who is said to have done it
const Teams = {
  // rows: [{ name, style, who: [a warrior already made, or { cls, cos }] }]
  form(rows) {
    const all = []; G.teams = []; G.pcolors = true; if (!G.coop) G.friendly = true;
    if (G.stage && typeof Expedition !== 'undefined' && Expedition.hero && Expedition.hero.fw) { rows[0].hue = G.myHue = TeamHue.mine(Expedition.hero.fw); TeamHue.deal(rows[0].hue, rows.slice(1)); }
    rows.forEach((r, t) => {
      G.teams.push({ name: r.name, style: r.style || '', id: r.id, key: r.key, her: r.her, rec: r.rec, pts: 0, place: t + 1, fell: 0, held: 0 }); if (r.hue !== undefined) G.teams[t].hue = r.hue; if (!G.stage) Object.assign(G.teams[t], { hue: r.hue, corner: r.corner, human: r.human, order: r.human ? 0 : undefined });
      if (TEAMS.lives) G.teams[t].lives = TEAMS.lives; r.who.forEach((m, k) => { const q = m.isPlayer ? m : makePlayer(all.length, m.cls, m.cos || 0, true); q.id = all.length; q.team = t; q.no = k; q.alive = true; q.out = false; if (m.pn) { q.pn = m.pn; q.slot = m.slot; q.ai = !!G.auto; } all.push(q); });
    });
    G.players = all; G.df = all.map(() => null); for (const p of all) { const [x, y] = Teams.home(p); p.x = p.safeX = x * TS + 8; p.y = p.safeY = y * TS + 8; }
    Teams.rank();
  },
  // the place that is good enough: two go on in an expedition, only one wins in Arcade
  top: () => G.stage && !G.championship ? TEAMS.top : 1,
  corner: t => STARTS[G.teams[t].corner === undefined ? t % 4 : G.teams[t].corner],
  // ---------- Arcade ----------
  // o.format; o.heads: the people, [{ cls, cos, pn: player number, slot }]; o.together: all on one side, or each leading their own; o.sides: a line-up to play again
  arcade(o) {
    const f = formatOf(o.format), heads = o.heads || [{ cls: o.cls, cos: o.cos, pn: 1, slot: 0 }]; let rows = o.sides;
    if (!rows) {
      const S = Array.from({ length: f.n }, () => []); heads.forEach((h, k) => { let t = o.together ? 0 : k % f.n; while (S[t].length >= f.size) t = (t + 1) % f.n; S[t].push(h); });
      const mine = S.filter(l => l.length), used = new Set(heads.map(h => h.cls)); for (let k = 1; k < f.size; k++) for (const l of mine) if (l.length <= k) l.push(Teams.comrade(l, used));
      rows = mine.map((who, t) => ({ name: mine.length > 1 ? 'THE ' + HUES[t] + ' FELLOWSHIP' : 'YOUR FELLOWSHIP', hue: t, human: true, who }));
      rows.push(...Teams.rivals(used, f.n - mine.length, null, f.size, mrand.shuffle([1, 2, 3].filter(h => h >= mine.length))));
    }
    const at = f.n === 2 ? mrand.shuffle([0, 3]) : f.n === 3 ? mrand.shuffle([0, 1, 2, 3]) : [0, 1, 2, 3]; rows.forEach((r, t) => { r.corner = at[t]; });   // two sides face each other; of three, one stands between the others, and nobody knows who
    G.format = f.id; Teams.form(rows); G.lineup = rows;
    for (const p of G.players) { if (G.teams[p.team].human) p.aiSkill = COMRADE; else if (o.skill !== null && o.skill !== undefined) p.aiSkill = o.skill + Math.random() * .12; }
  },
  // a companion who completes the party: somebody to stand in front, somebody who is not
  comrade(l, used) {
    const hard = l.some(m => STURDY.includes(m.cls)), all = CLASSES.map((q, i) => i).filter(i => !used.has(i)), fit = all.filter(i => STURDY.includes(i) !== hard), cls = mrand.pick(fit.length ? fit : all); used.add(cls); return { cls, cos: 0 };
  },
  // a player's word to the companions
  command(p, d) { const q = G.teams && G.teams[p.team]; if (!q || q.order === undefined || G.over || !Teams.crew(p.team).some(c => c.ai)) return; q.order = (q.order + d + WARORDERS.length) % WARORDERS.length; const C = G.royalePlan && G.royalePlan.side; if (C) C[p.team].t = 0; floatText(p.x, p.y - 20, WARORDERS[q.order] + '!', 2); sfx('menu'); },
  // the end of an Arcade match
  finish() { const own = !G.royale, L = own ? TeamModes.score() : Teams.rank(), none = own ? TeamModes.failed() : !G.teams.some(q => q.pts); G.failed = none; G.ranking = L.flatMap(t => Teams.crew(t).sort((a, b) => b.ms - a.ms)); G.winner = none ? null : G.ranking[0]; sfx(none ? 'die' : 'win'); },
  people: () => G.players.filter(p => p.pn),
  // rivals for a party, and no calling twice on the whole board. known: the records of those met before (p.fw.rivals); they like to come back
  rivals(taken, n, known, size = TEAMS.size, hues) {
    const used = new Set(taken), out = [], styles = new Set(), K = known || {};
    for (let k = 1; k <= n; k++) { const seat = hues ? hues[k - 1] : k, L = FELLOWSHIPS.filter(q => q.seat === seat), old = L.filter(q => K[q.id]), f = mrand.pick(old.length && mrand.chance(OLD) ? old : L), st = f.style.find(s => !styles.has(s)) || f.style[0]; styles.add(st); out.push({ id: f.id, name: f.name, hue: seat, style: st, want: f.want, rec: K[f.id] ? Object.assign({}, K[f.id]) : undefined, who: [] }); }
    for (let k = 0; k < size; k++) for (const r of k % 2 ? out.slice().reverse() : out) { let c = r.want.find(c => !used.has(c)); if (c === undefined) c = mrand.shuffle(CLASSES.map((q, i) => i).filter(i => !used.has(i)))[0]; used.add(c); r.who.push({ cls: c, cos: r.rec ? Math.min(3, 1 + (r.rec.met >> 1)) : 0 }); }
    if (!mrand.chance(ODD)) for (const r of out) {   // somebody to stand in front, and not three of them
      const hard = q => q.who.filter(m => STURDY.includes(m.cls)).length, h = hard(r), free = CLASSES.map((q, i) => i).filter(i => !used.has(i) && STURDY.includes(i) === !h); if (h && h < size) continue; const m = r.who[size - 1];
      if (free.length) { used.delete(m.cls); m.cls = mrand.pick(free); used.add(m.cls); } else { const o = out.find(q => q !== r && (h ? hard(q) < 2 : hard(q) > 1)), w = o && o.who.slice().reverse().find(q => STURDY.includes(q.cls) === !h); if (w) [m.cls, w.cls] = [w.cls, m.cls]; }
    }
    return out;
  },
  // what is remembered of them when it is over. F: the fellowship's own book. ahead, behind: matches they finished below or above you; run: how many in a row; foe: the calling that felled you most
  remember(F) {
    const B = F.rivals || (F.rivals = {}), me = G.teams[0].place; G.teams.forEach((q, t) => {
      if (!t || !q.id) return; const r = B[q.key || q.id] || (B[q.key || q.id] = { met: 0, ahead: 0, behind: 0, run: 0, slain: 0, broke: 0, foe: -1, most: 0 }), won = me < q.place; r.met++; r[won ? 'ahead' : 'behind']++; r.run = won ? Math.max(0, r.run) + 1 : Math.min(0, r.run) - 1;
      r.slain += Teams.crew(0).reduce((n, p) => n + ((p.beat || {})[t] || 0), 0); r.broke += q.lost || 0; for (const p of Teams.crew(t)) if ((p.beat || {})[0] > r.most) { r.most = p.beat[0]; r.foe = p.cls; } r.exp = F.exp; q.rec = Object.assign({}, r);
    });
  },
  // a championship is judged when the road ends: who finished ahead of whom
  history(F, C, table) {
    const B = F.rivals || (F.rivals = {}), mine = table.indexOf(0);
    C.rivals.forEach((q, i) => { const key = q.key || q.id, r = B[key] || (B[key] = { met: 0, ahead: 0, behind: 0, run: 0, slain: 0, broke: 0, foe: -1, most: 0 }), won = mine < table.indexOf(i + 1); r.met++; r[won ? 'ahead' : 'behind']++; r.run = won ? Math.max(0, r.run) + 1 : Math.min(0, r.run) - 1; r.exp = F.exp; });
  },
  // the forged rivals this campaign has a history with, the most often met first
  known(F) { return (F.houses || []).map(h => ({ h, r: (F.rivals || {})[h.uid] })).filter(q => q.r && q.r.met).sort((a, b) => b.r.met - a.r.met || b.r.behind - a.r.behind); },
  greatest(F) { let b = null; for (const f of FELLOWSHIPS) { const r = F.rivals && F.rivals[f.id]; if (r && (!b || r.met * 2 + r.behind > b.r.met * 2 + b.r.behind)) b = { f, r }; } return b; },
  crew: t => G.players.filter(p => p.team === t),
  mine: () => (G.players[G.follow !== undefined ? G.follow : G.me || 0] || G.players[0]).team || 0,
  // a corner of their own, with room for everybody
  home(p) {
    const s = Teams.corner(p.team), k = Teams.crew(p.team).indexOf(p), D = Vaults.walk(G.t, [[s.x, s.y]]), L = []; for (let y = s.y - 3; y <= s.y + 3; y++) for (let x = s.x - 3; x <= s.x + 3; x++) if (x > 0 && y > 0 && x < MW && y < MH && D[idx(x, y)] >= 0 && tileAt(x, y) === T.FLOOR && !G.W.traps.some(t => t.x === x && t.y === y)) L.push([x, y, D[idx(x, y)]]);
    L.sort((a, b) => a[2] - b[2]); return L[k] || L[0] || [s.x, s.y];
  },
  // where a fallen warrior returns: at home, but not into the arms of somebody waiting there
  haven(p) {
    const s = Teams.corner(p.team), D = Vaults.walk(G.t, [[s.x, s.y]]), F_ = G.players.filter(q => q.alive && q.team !== p.team).concat(G.enemies.filter(e => !e.altar && e.st !== 'dormant' && !ours(p, e))); let b = null, bs = 1e9;
    for (let y = Math.max(1, s.y - 9); y <= Math.min(MH - 2, s.y + 9); y++) for (let x = Math.max(1, s.x - 9); x <= Math.min(MW - 2, s.x + 9); x++) { const d = D[idx(x, y)]; if (d < 0 || d > 12 || tileAt(x, y) !== T.FLOOR || G.W.traps.some(t => t.x === x && t.y === y)) continue; const v = d + F_.reduce((n, q) => n + Math.max(0, 5 - Math.abs(tx(q) - x) - Math.abs(ty(q) - y)) * 4, 0) + (G.players.some(q => q !== p && q.alive && tx(q) === x && ty(q) === y) ? 2 : 0); if (v < bs) { bs = v; b = [x, y]; } }
    return b || Teams.home(p);
  },
  // called by killPlayer(): back after a while, unless the side has lives to lose and none is left
  fallen(p, owner) {
    const T_ = G.teams[p.team]; T_.fell++; if (owner && owner.isPlayer && owner.team !== p.team) { const B = owner.beat || (owner.beat = {}); B[p.team] = (B[p.team] || 0) + 1; if (owner.team === 0 && G.stage) G.stageXp = (G.stageXp || 0) + 12; }
    if (!(T_.lives <= 0)) { if (T_.lives > 0 && !--T_.lives) announce(T_.name + ' HAS NO LIVES LEFT!', 2.6); p.respawnT = Math.min(TEAMS.back[1], TEAMS.back[0] + TEAMS.back[2] * (p.stats.deaths - 1)); if (Teams.crew(p.team).every(q => !q.alive)) { T_.wipes = (T_.wipes || 0) + 1; announce(T_.name + ' HAS FALLEN!', 2); } }
    else { p.out = true; p.outT = G.time; p.respawnT = 0; if (Teams.gone(p.team)) announce(T_.name + ' IS NO MORE!', 3); }
  },
  gone: t => Teams.crew(t).every(p => p.out),
  // out for good (Last Man Standing, and Survival until the next wave). A side with nobody left standing is gone for the rest of the match
  lost(p, owner) {
    const T_ = G.teams[p.team]; T_.fell++; if (owner && owner.isPlayer && owner.team !== p.team) { const b = owner.beat || (owner.beat = {}); b[p.team] = (b[p.team] || 0) + 1; }
    if (!T_.gone && Teams.gone(p.team)) { T_.gone = G.time || .01; announce(T_.name + ' IS NO MORE!', 2.6); }
  },
  standing: t => Teams.crew(t).filter(p => !p.out).length,
  sidesLeft: () => G.teams.filter((q, t) => Teams.standing(t)).length,
  back(p) { const [x, y] = Teams.haven(p); p.inv = p.safe = TEAMS.safe; p.x = x * TS + 8; p.y = y * TS + 8; p.hp = Math.round(p.maxhp * TEAMS.hp); p.boots = 0; p.rangeB = 0; p.plan = null; p.aiPath = null; p.aiT = 0; G.fx.push({ k: 'ring', x: p.x, y: p.y, t: .35 }); },
  // the shared score, and who leads. Equal points: who held altars for longer, raised more, broke more, brought down more with their armies, fell less
  rank() {
    G.teams.forEach((q, t) => { q.pts = Teams.crew(t).reduce((n, p) => n + (p.ms || 0), 0); }); const sum = (t, k) => Teams.crew(t).reduce((n, p) => n + (p[k] || 0), 0), Q = G.teams;
    const L = G.teams.map((q, t) => t).sort((a, b) => G.teams[b].pts - G.teams[a].pts || (Q[b].held || 0) - (Q[a].held || 0) || sum(b, 'raised') - sum(a, 'raised') || sum(b, 'broke') - sum(a, 'broke') || sum(b, 'reaped') - sum(a, 'reaped') || Q[a].fell - Q[b].fell || a - b); L.forEach((t, i) => { G.teams[t].place = i + 1; }); return L;
  },
  // points between you and going on (below zero), or between you and those who would push you out
  gap(t) { const me = G.teams[t], q = G.teams.find(q => q.place === (me.place <= Teams.top() ? Teams.top() + 1 : Teams.top())); return q ? me.pts - q.pts : 0; },
  tick(dt) {
    const S = G.teamPlan || (G.teamPlan = { t: 0, quiet: TEAMS.say, was: 0 }); S.quiet -= dt; for (const p of G.players) if (p.safe > 0) { p.safe -= dt; if (p.alive && (p.atkT > 0 || p.relic && G.royale && Royale.waking(p))) { p.inv = 0; p.safe = 0; } } if ((S.t -= dt) > 0) return; S.t = .25; Teams.rank(); const me = G.teams[G.players[G.me || 0].team], ok = me.place <= TEAMS.top ? 1 : -1;
    if (!S.met && G.time > 5 && !G.banner) { S.met = 1; const old = G.teams.filter(q => q.rec && q.rec.met); if (old.length) { announce(old.length > 1 ? 'OLD RIVALS ENTER THE MAZE!' : old[0].name + ' RETURNS!', 2.4); sfx('secret'); } }
    if (!G.teams.some(q => q.pts)) return; if (!G.stage || G.championship) return Teams.report(S); if (S.was && ok !== S.was && S.quiet <= 0) { S.quiet = TEAMS.say; announce(ok > 0 ? 'YOU ARE ' + ORDINAL[me.place] + ': GOOD ENOUGH TO GO ON' : 'YOU HAVE FALLEN TO ' + ORDINAL[me.place] + ' PLACE!', 2.4); sfx(ok > 0 ? 'unlock' : 'warn'); S.was = ok; } else if (!S.was) S.was = ok;
    const left = G.dur + G.bonusTime - G.time; if (left < 60 && !S.last) { S.last = 1; const g = Teams.gap(G.players[G.me || 0].team); announce('ONE MINUTE: ' + (me.place <= TEAMS.top ? g + ' POINTS AHEAD' : (-g) + ' POINTS TO QUALIFY'), 3); sfx('warn'); }
  },
  // Arcade: the same words for everybody, because several people may be looking at one screen
  report(S) {
    const i = G.teams.findIndex(q => q.place === 1), q = G.teams[i], left = G.dur + G.bonusTime - G.time, by = Teams.gap(i); if (!S.first && S.first !== 0) S.first = i;
    if (S.first !== i && S.quiet <= 0 && by >= 100) { S.first = i; S.quiet = TEAMS.say; announce(q.name + ' TAKES THE LEAD!', 2.4); sfx('unlock'); }
    if (left < 60 && !S.last) { S.last = 1; announce('ONE MINUTE: ' + q.name + ' LEADS BY ' + by, 3); sfx('warn'); }
  }
};

// ===== How each mode judges the sides. Relic Royale has its own score (Teams.rank); every other mode plays by its own rules and is added up here =====
// key: what puts one side ahead of another, most telling first. pts: the number shown beside its name
const TeamModes = (() => {
  const sum = (L, f) => L.reduce((a, p) => a + (f(p) || 0), 0);
  const escaped = L => { const out = L.filter(p => p.escaped); return [out.length ? 1 : 0, -Math.min(1e9, ...out.map(p => p.escT))]; };
  const stood = (t, L) => [Teams.standing(t) ? 1e9 : G.teams[t].gone || 0, Teams.standing(t)];
  const RULE = {
    key: { unit: 'POINTS', idle: 'NO SEAL IS BROKEN YET', key: (t, L) => [...escaped(L), sum(L, p => p.seals), sum(L, p => p.score)], pts: L => 100 * sum(L, p => p.seals) + 1000 * escaped(L)[0], failed: () => !G.players.some(p => p.escaped), won: 'ESCAPED THE MAZE', none: 'NOBODY ESCAPED', lines: L => ['SEALS ' + sum(L, p => p.seals), 'KILLS ' + sum(L, p => p.stats.kills)] },
    rush: { unit: 'BANKED', idle: 'ONLY BANKED TREASURE COUNTS', key: (t, L) => [sum(L, p => p.bank)], pts: L => sum(L, p => p.bank), failed: () => !G.players.some(p => p.bank > 0), won: 'BANKED THE MOST', none: 'NOTHING WAS BANKED', lines: L => ['CARRIED ' + sum(L, p => p.pouch), 'CHESTS ' + sum(L, p => p.stats.chests)] },
    hunt: { unit: 'BOUNTY', idle: 'NO BOUNTY YET', key: (t, L) => [hunted(L)], pts: L => hunted(L), failed: () => !G.players.some(p => hunted([p]) > 0), won: 'THE GREATEST HUNTERS', none: 'THE HUNT CAME HOME EMPTY', lines: L => ['CAUGHT ' + sum(L, p => p.sec), 'KILLS ' + sum(L, p => p.stats.kills)] },
    jail: { unit: 'POINTS', idle: 'NO PRISONER IS FREE YET', key: (t, L) => [...escaped(L), sum(L, p => p.ms), sum(L, p => p.score)], pts: L => 100 * sum(L, p => p.ms) + 1000 * escaped(L)[0], failed: () => !G.players.some(p => p.escaped), won: 'LED THEIR PRISONERS OUT', none: 'NOBODY ESCAPED', lines: L => ['PRISONERS ' + sum(L, p => p.ms), 'KILLS ' + sum(L, p => p.stats.kills)] },
    last: { unit: 'STANDING', idle: 'ONE LIFE EACH', key: (t, L) => [...stood(t, L), sum(L, p => p.alive ? p.hp / p.maxhp : 0)], pts: (L, t) => Teams.standing(t), failed: () => false, won: 'THE LAST STANDING', none: 'NOBODY IS LEFT', lines: (L, t) => ['STANDING ' + Teams.standing(t) + ' OF ' + L.length, 'FELLED ' + sum(L, p => p.stats.kills)] },
    survival: { unit: 'POINTS', idle: 'SURVIVE THE FIVE WAVES', key: (t, L) => [Teams.standing(t) ? 1 : 0, sum(L, p => p.score) + 2000 * Teams.standing(t)], pts: (L, t) => sum(L, p => p.score) + 2000 * Teams.standing(t), failed: () => false, won: 'OUTLASTED THE MAZE', none: 'THE MAZE WINS', lines: (L, t) => ['STANDING ' + Teams.standing(t) + ' OF ' + L.length, 'KILLS ' + sum(L, p => p.stats.kills)] },
    siege: { unit: 'SIEGE', idle: 'BREAK THE PORTALS', key: (t, L) => [sum(L, p => p.ms), sum(L, p => p.score)], pts: L => sum(L, p => p.ms), failed: () => !G.bossDown, won: 'DID THE MOST TO BREAK THE SIEGE', none: 'THE DUNGEON HELD', lines: L => ['KILLS ' + sum(L, p => p.stats.kills), 'SCORE ' + sum(L, p => p.score)] }
  };
  // during the hunt, the bounty; after it, the bounty and what the captured creatures are worth
  function hunted(L) { const R = G.over && G.hunt && G.hunt.result; return sum(L, p => R ? R.rows[p.id].total : p.ms); }
  const rule = () => RULE[G.mode];
  function score() {
    const R = rule(), K = G.teams.map((q, t) => { const L = Teams.crew(t); q.pts = R.pts(L, t); return R.key(t, L); });
    const order = G.teams.map((q, t) => t).sort((a, b) => { for (let i = 0; i < K[a].length; i++) if (K[a][i] !== K[b][i]) return K[b][i] - K[a][i]; return G.teams[a].fell - G.teams[b].fell || a - b; });
    order.forEach((t, i) => { G.teams[t].place = i + 1; }); return order;
  }
  return {
    score, rule,
    failed: () => rule().failed(),
    // every step of an Arcade match between sides (Relic Royale runs Teams.tick instead)
    tick(dt) { for (const p of G.players) if (p.safe > 0) { p.safe -= dt; if (p.alive && p.atkT > 0) { p.inv = 0; p.safe = 0; } } const S = G.teamPlan || (G.teamPlan = { t: 0 }); if ((S.t -= dt) <= 0) { S.t = .25; score(); } },
    unit: () => G.royale ? 'POINTS' : rule().unit,
    idle: () => G.royale ? 'ONLY ALTARS EARN DOMINION' : rule().idle
  };
})();
