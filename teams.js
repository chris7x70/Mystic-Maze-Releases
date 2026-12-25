'use strict';
// ===== Fellowships: several teams of warriors on one board =====
// Any mode may call Teams.form() from its setup. From then on a warrior's side is p.team, G.teams holds what everyone may know about each side,
// and friends cannot hurt each other. Everything else in the game asks colOf(), PNAME() and allied(), so it works for four warriors or twelve.
const TEAMS = { size: 3, lives: 16, back: [8, 12], hp: 1, grit: 1.6, duel: .5, top: 2, say: 14, crown: [.6, 1.3] };   // warriors on a side; shared lives; seconds before a fallen warrior returns, longer each time; health they return with; how much more health everybody has, and how hard warriors hit each other, with twelve of them about; places that go through; seconds between two reports of your place; the first's extra gold and experience
// Fellowships that may stand against you. seat: the corner and color they take. style: how they like to play. want: the callings they gather, best first
const FELLOWSHIPS = [
  { name: 'THE IRON LEGION', seat: 1, style: ['defend', 'warlord'], want: [0, 13, 10, 5, 4] },
  { name: 'THE BLACK TIDE', seat: 1, style: ['hunter', 'raid'], want: [9, 7, 15, 3, 4] },
  { name: 'THE SHADOW COVENANT', seat: 2, style: ['raid', 'hunter'], want: [12, 6, 3, 15, 1] },
  { name: 'THE WILD HUNT', seat: 2, style: ['warlord', 'conquer'], want: [4, 8, 1, 13, 12] },
  { name: 'THE GOLDEN ORDER', seat: 3, style: ['conquer', 'defend'], want: [5, 1, 14, 0, 8] },
  { name: 'THE STORM CIRCLE', seat: 3, style: ['hunter', 'conquer'], want: [2, 11, 14, 10, 7] }
];
const STYLES = { defend: 'DEFENDERS', warlord: 'WARLORDS', raid: 'RAIDERS', hunter: 'OPPORTUNISTS', conquer: 'CONQUERORS' };
const ORDINAL = ['', '1ST', '2ND', '3RD', '4TH'];
// the color of a warrior: their own in a match for four, their side's when Fellowships meet
const colOf = p => PCOL[G && G.teams ? p.team : p.id % 4];
const lordCol = id => id >= 0 && G.players[id] ? colOf(G.players[id]) : undefined;
const sideName = p => G.teams ? G.teams[p.team].name : PNAME(p);   // who is said to have done it
const Teams = {
  // rows: [{ name, style, who: [a warrior already made, or { cls, cos }] }]
  form(rows) {
    const all = []; G.teams = []; G.pcolors = true; if (!G.coop) G.friendly = true;
    rows.forEach((r, t) => {
      G.teams.push({ name: r.name, style: r.style || '', lives: TEAMS.lives, pts: 0, place: t + 1, fell: 0 });
      for (const m of r.who) { const q = m.isPlayer ? m : makePlayer(all.length, m.cls, m.cos || 0, true); q.id = all.length; q.team = t; q.alive = true; q.out = false; all.push(q); }
    });
    G.players = all; G.df = all.map(() => null); for (const p of all) { const [x, y] = Teams.home(p); p.x = p.safeX = x * TS + 8; p.y = p.safeY = y * TS + 8; }
    Teams.rank();
  },
  // rivals for a party: three of the six, and no calling twice on the whole board
  rivals(taken, n) {
    const used = new Set(taken), out = [], styles = new Set();
    for (let seat = 1; seat <= (n || 3); seat++) { const f = mrand.pick(FELLOWSHIPS.filter(q => q.seat === seat)), st = f.style.find(s => !styles.has(s)) || f.style[0]; styles.add(st); out.push({ name: f.name, style: st, want: f.want, who: [] }); }
    for (let k = 0; k < TEAMS.size; k++) for (const r of k % 2 ? out.slice().reverse() : out) { let c = r.want.find(c => !used.has(c)); if (c === undefined) c = mrand.shuffle(CLASSES.map((q, i) => i).filter(i => !used.has(i)))[0]; used.add(c); r.who.push({ cls: c, cos: mrand.int(0, 3) }); }
    return out;
  },
  crew: t => G.players.filter(p => p.team === t),
  mine: () => (G.players[G.follow !== undefined ? G.follow : G.me || 0] || G.players[0]).team || 0,
  // a corner of their own, with room for everybody
  home(p) {
    const s = STARTS[p.team % 4], k = Teams.crew(p.team).indexOf(p), D = Vaults.walk(G.t, [[s.x, s.y]]), L = []; for (let y = s.y - 3; y <= s.y + 3; y++) for (let x = s.x - 3; x <= s.x + 3; x++) if (x > 0 && y > 0 && x < MW && y < MH && D[idx(x, y)] >= 0 && tileAt(x, y) === T.FLOOR && !G.W.traps.some(t => t.x === x && t.y === y)) L.push([x, y, D[idx(x, y)]]);
    L.sort((a, b) => a[2] - b[2]); return L[k] || L[0] || [s.x, s.y];
  },
  // called by killPlayer(): one life less for the side, or nobody left to send
  fallen(p, owner) {
    const T_ = G.teams[p.team]; T_.fell++; if (owner && owner.isPlayer && owner.team === 0 && p.team !== 0 && G.stage) G.stageXp = (G.stageXp || 0) + 12;
    if (T_.lives > 0) { T_.lives--; p.respawnT = Math.min(TEAMS.back[1], TEAMS.back[0] + p.stats.deaths - 1); if (!T_.lives) announce(T_.name + (p.team ? ' HAS' : ' HAS') + ' NO LIVES LEFT!', 2.6); }
    else { p.out = true; p.outT = G.time; p.respawnT = 0; if (Teams.gone(p.team)) announce(T_.name + (p.team ? ' IS NO MORE!' : ' HAS FALLEN'), 3); }
  },
  gone: t => Teams.crew(t).every(p => p.out),
  back(p) { const [x, y] = Teams.home(p); p.x = x * TS + 8; p.y = y * TS + 8; p.hp = Math.round(p.maxhp * TEAMS.hp); p.boots = 0; p.rangeB = 0; p.plan = null; p.aiPath = null; p.aiT = 0; G.fx.push({ k: 'ring', x: p.x, y: p.y, t: .35 }); },
  // the shared score, and who leads. Equal points: whoever raised more altars, then the lower corner
  rank() {
    G.teams.forEach((q, t) => { q.pts = Teams.crew(t).reduce((n, p) => n + (p.ms || 0), 0); }); const up = t => Teams.crew(t).reduce((n, p) => n + (p.raised || 0), 0);
    const L = G.teams.map((q, t) => t).sort((a, b) => G.teams[b].pts - G.teams[a].pts || up(b) - up(a) || a - b); L.forEach((t, i) => { G.teams[t].place = i + 1; }); return L;
  },
  tick(dt) {
    const S = G.teamPlan || (G.teamPlan = { t: 0, quiet: TEAMS.say, was: 0 }); S.quiet -= dt; if ((S.t -= dt) > 0) return; S.t = .25; Teams.rank(); const me = G.teams[G.players[G.me || 0].team], ok = me.place <= TEAMS.top ? 1 : -1;
    if (!G.teams.some(q => q.pts)) return; if (S.was && ok !== S.was && S.quiet <= 0) { S.quiet = TEAMS.say; announce(ok > 0 ? 'YOU ARE ' + ORDINAL[me.place] + ': GOOD ENOUGH TO GO ON' : 'YOU HAVE FALLEN TO ' + ORDINAL[me.place] + ' PLACE!', 2.4); sfx(ok > 0 ? 'unlock' : 'warn'); S.was = ok; } else if (!S.was) S.was = ok;
    const left = G.dur + G.bonusTime - G.time; if (left < 60 && !S.last) { S.last = 1; announce('ONE MINUTE LEFT: YOU ARE ' + ORDINAL[me.place], 2.6); sfx('warn'); }
  }
};
