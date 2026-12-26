'use strict';
// ===== Main menu: Start / Continue / Settings / Quit, Quick Match and the small dialogs between them =====
// Only navigation lives here; every destination is a screen that already existed.
const QUICK = {
  diff: [['EASY', .25], ['NORMAL', null], ['HARD', 1.05]],   // null = the usual mix of CPU skill
  rounds: [1, 3, 5, 8], time: [3, 5, 8],
  d: 1, r: 0, t: 1, f: 0, together: false, cur: 9
};
// Fellowships are offered only where the mode knows them; the all-in-one championship is for single warriors
const teamPlay = () => TEAMMODES.includes(MODES[U.mode].id), quickFormat = () => teamPlay() && QUICK.rounds[QUICK.r] !== MODES.length ? FORMATS[QUICK.f] : FORMATS[0];
const quickStore = () => { try { localStorage.setItem('mm_quick', JSON.stringify({ mode: MODES[U.mode].id, world: U.world, d: QUICK.d, r: QUICK.r, t: QUICK.t, f: FORMATS[QUICK.f].id, together: QUICK.together, cls: U.sel, cos: U.cos, pcolors: U.pcolors })); } catch (e) { } };
try { // the last Quick Match comes back exactly as it was left
  const s = JSON.parse(localStorage.getItem('mm_quick') || 'null');
  if (s) {
    const n = (v, len, d) => Number.isInteger(v) && v >= 0 && v < len ? v : d;
    const old = ['key', 'last', 'rush', 'hunt', 'siege', 'survival', 'relic', 'siege', 'jail'];   // before 9.6 the place in the list was kept, not the name
    U.mode = Math.max(0, MODES.findIndex(m => m.id === (typeof s.mode === 'string' ? s.mode : old[s.mode]))); U.world = n(s.world, WORLDS.length, 0); U.sel = n(s.cls, 16, 0); U.cos = n(s.cos, 4, 0);
    QUICK.d = n(s.d, 3, 1); QUICK.r = n(s.r, 4, 0); QUICK.t = n(s.t, 3, 1); QUICK.f = Math.max(0, FORMATS.findIndex(q => q.id === s.f)); QUICK.together = !!s.together; U.pcolors = s.pcolors !== false;
  }
} catch (e) { }
const hasSaves = () => [0, 1, 2].some(i => Characters.get(i));
const goScreen = s => { U.screen = s; sfx('ok'); };
function openQuests(back) { U.qBack = back; U.qCur = Math.max(0, [0, 1, 2].findIndex(i => Characters.get(i))); U.qNew = null; goScreen('quest'); }
function newQuest() {
  const free = [0, 1, 2].findIndex(i => !Characters.get(i));
  if (free < 0) { openQuests('questmenu'); return; }   // every slot is taken: pick one and delete it there
  U.qBack = 'questmenu'; U.qNew = free; U.qCur = free; U.stage = 0; U.selFrom = 'questmenu'; goScreen('select');
}

// a secure website may not open plain connections to devices at home, so LAN play cannot work there
const onWebsite = () => location.protocol === 'https:' && !window.MMNative && !window.MMDesk;

const MENUS = {
  // one main menu: every way to play is one press from here
  title: { rows: () => [['QUEST MODE', hasSaves() ? 'CONTINUE OR BEGIN ANEW' : 'EMBARK ON AN ADVENTURE', () => { sfx('stir'); goScreen('questmenu'); }],
    ['QUICK MATCH', 'STRAIGHT INTO THE MAZE', () => { QUICK.cur = 9; goScreen('quick'); }],
    ['PLAY TOGETHER', 'BATTLE WITH FRIENDS', () => goScreen('play')],
    ['BOSS FIGHT', 'FACE ONE OF SEVENTEEN', () => openPage(bossMenuPage, () => { U.screen = 'title'; })],
    ['COLLECTION', 'THE MONSTERS YOU CAUGHT', () => openMystics('title')],
    ['SETTINGS', 'DISPLAY, SOUND, CONTROLS', () => { U.setCur = 0; U.setCat = -1; U.upd.info = null; goScreen('settings'); }],
    ['QUIT GAME', 'LEAVE MYSTIC MAZE', () => goScreen('quit')]] },
  questmenu: { name: 'QUEST MODE BETA', back: 'title', rows: () => { const go = [['NEW QUEST', 'CREATE A NEW WARRIOR', newQuest],
    [hasSaves() ? 'CONTINUE' : 'LOAD QUEST', hasSaves() ? 'RETURN TO A SAVED ADVENTURE' : 'NO SAVED GAMES YET', () => openQuests('questmenu')]]; if (hasSaves()) go.reverse(); return [...go,
    ['SAVE BACKUP', 'EXPORT, IMPORT OR RESTORE YOUR CAMPAIGN', () => openPage(backupPage, () => { U.screen = 'questmenu'; })],
    ['CLOUD SAVE', Cloud.label(), () => openPage(cloudPage, () => { U.screen = 'questmenu'; })]]; } },
  play: { name: 'PLAY TOGETHER', back: 'title', rows: () => [['LOCAL ARCADE', onWebsite() ? 'NEEDS THE APP OR PC LAUNCHER' : 'SAME WI-FI. NO INTERNET NEEDED', () => { if (onWebsite()) { Sfx.play('hurt'); return; } U.ed = null; goScreen('arcade'); }],
    ['INTERNET PLAY', 'ROOMS AND LEADERBOARD ONLINE', () => { U.onCur = 0; U.ed = null; if (ONLINE.state === 'offline') ONLINE.connect(); goScreen('online'); }]] },
  quit: { name: 'QUIT GAME?', back: 'title', rows: () => [['NO, KEEP PLAYING', '', () => goScreen('title')], ['YES, QUIT', '', () => quitGame()]] }
};
U.menuCur = {};

const menuBack = () => { if (U.screen === 'title') { sfx('menu'); return goScreen('quit'); } U.screen = MENUS[U.screen].back; sfx('menu'); };
function updateMenu() {
  Couch.restore();
  const m = MENUS[U.screen], rows = m.rows(); let c = Math.min(U.menuCur[U.screen] || 0, rows.length - 1);
  if (U.screen === 'title' && U.introT < INTRO) { if (Input.pressed('attack') || Input.pressed('start') || Input.pressed('block') || menuNav()) U.introT = INTRO; return; }
  const d = menuNav(); if (d) { c = (c + d + rows.length) % rows.length; sfx('menu'); }
  if (U.screen === 'quit' && !U.quitSeen) c = 0;   // the safe answer is always selected first
  U.quitSeen = U.screen === 'quit'; U.menuCur[U.screen] = c;
  if (Input.pressed('block') || Input.pressed('select')) return menuBack();
  if (Input.pressed('attack') || Input.pressed('start')) rows[c][2]();
}

// ---------- Quick Match ----------
const quickRows = () => ['MODE', 'WORLD', ...(teamPlay() && QUICK.rounds[QUICK.r] !== MODES.length ? ['TEAMS'] : []), 'CPU DIFFICULTY', 'ROUNDS', 'TIME LIMIT', 'SELECT WARRIOR'];
function quickChange(k, h) {
  if (k === 'MODE') U.mode = (U.mode + h + MODES.length) % MODES.length;
  else if (k === 'TEAMS') QUICK.f = (QUICK.f + h + FORMATS.length) % FORMATS.length;
  else if (k === 'WORLD') { U.world = (U.world + h + WORLDS.length) % WORLDS.length; U.tseed = Math.floor(Math.random() * 99999) + 1; }
  else if (k === 'CPU DIFFICULTY') QUICK.d = (QUICK.d + h + 3) % 3;
  else if (k === 'ROUNDS') QUICK.r = (QUICK.r + h + 4) % 4;
  else if (k === 'TIME LIMIT') QUICK.t = (QUICK.t + h + 3) % 3;
  quickStore(); sfx('menu');
}
function quickPick() { U.qNew = null; U.stage = 0; U.selFrom = 'quick'; quickStore(); Showcase.open(); goScreen('select'); }
function updateQuick() {
  Couch.restore();
  const R = quickRows(), last = R.length - 1; QUICK.cur = Math.min(QUICK.cur, last); const d = menuNav(); if (d) { QUICK.cur = (QUICK.cur + d + R.length) % R.length; sfx('menu'); }
  if (Input.pressed('block') || Input.pressed('select')) { U.screen = 'title'; sfx('menu'); return; }
  const h = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0), go = Input.pressed('attack') || Input.pressed('start');
  if (QUICK.cur === last) { if (go) quickPick(); }
  else if (h || go) { const k = R[QUICK.cur]; quickChange(k, h || 1); QUICK.cur = Math.max(0, quickRows().indexOf(k)); }
}
// start (or restart for the next round) a Quick Match with the chosen rules
function startQuick(next) {
  if (!next) U.series = { n: QUICK.rounds[QUICK.r], r: 1, pts: [0, 0, 0, 0], done: false, order: QUICK.rounds[QUICK.r] === MODES.length ? mrand.shuffle(MODES.map(m => m.id)) : null, worlds: mrand.shuffle(WORLDS.map((w, i) => i)), roster: null, gain: [0, 0, 0, 0] };
  const s = U.series, couch = U.couch, war = !!couch && quickFormat().id !== 'free';
  // several people on the couch: their warriors first, then computer warriors of other kinds
  if (couch && !s.roster) { const used = new Set(couch.map(h => h.cls)), rest = mrand.shuffle([...CLASSES.keys()].filter(c => !used.has(c))); s.roster = [0, 1, 2, 3].map(i => couch[i] ? { cls: couch[i].cls, cos: couch[i].cos } : { cls: rest[i], cos: mrand.int(0, 3) }); }
  quickStore(); startMatch(Object.assign({ quick: true, format: quickFormat().id, sides: s.sides, dur: QUICK.time[QUICK.t] * 60, skill: QUICK.diff[QUICK.d][1] }, s.roster ? { roster: s.roster } : {}, war ? { heads: couch.map((h, k) => ({ cls: h.cls, cos: h.cos, pn: k + 1, slot: h.seat })), together: QUICK.together } : {}, s.order ? { mode: s.order[s.r - 1], world: s.worlds[s.r - 1] } : {}));
  if (G.teams) s.sides = G.lineup.map(q => Object.assign({}, q, { who: q.who.map(m => Object.assign({}, m)) })); if (!s.roster) s.roster = G.players.map(p => ({ cls: p.cls, cos: p.cos }));
  if (couch) Couch.seat(couch, !!G.teams);
}
function scoreRound() { // once, when the results appear
  const s = U.series; if (!s || !G.quick) return;
  // placing counts, not raw score. A failed objective pays nothing; Survival is one team, paid alike
  s.gain = [0, 0, 0, 0];
  if (G.teams) { if (!G.failed) G.teams.forEach((q, t) => { s.gain[t] = [5, 3, 2, 1][q.place - 1]; }); } else if (!G.failed) (G.ranking || []).forEach((p, i) => { s.gain[p.id] = G.mode === 'survival' ? 3 : G.rush && G.rush.places ? Vaults.points(p.id) : G.hunt && G.hunt.places ? Hunter.points(p.id) : [5, 3, 2, 1][i] || 0; });
  s.gain.forEach((g, i) => s.pts[i] = Math.round((s.pts[i] + g) * 10) / 10); s.gain = s.gain.map(g => Math.round(g * 10) / 10);
  s.done = s.r >= s.n;
  if (s.done && s.n > 1 && !G.teams) s.record = saveRecord(s);
}
// championship records kept on this device (player 1)
const mayhemRecords = () => { try { return Object.assign({ played: 0, won: 0, best: 0 }, JSON.parse(localStorage.getItem('mm_mayhem'))); } catch (e) { return { played: 0, won: 0, best: 0 }; } };
function saveRecord(s) {
  const r = mayhemRecords(), top = Math.max(...s.pts), fresh = s.pts[0] > r.best;
  r.played++; if (s.pts[0] === top) r.won++; r.best = Math.max(r.best, s.pts[0]);
  try { localStorage.setItem('mm_mayhem', JSON.stringify(r)); } catch (e) { }
  return Object.assign(r, { fresh });
}
function seriesLine() {
  const s = U.series; if (!s || !G.quick || s.n < 2) return '';
  const best = Math.max(...s.pts), who = s.pts.map((w, i) => w === best ? 'P' + (i + 1) : '').filter(Boolean), tally = s.pts.join(' - ');
  return s.done ? (who.length > 1 ? 'TIED: ' + who.join(' ') : who[0] + ' IS CHAMPION') + '   POINTS ' + tally + '   PRESS A' : 'ROUND ' + s.r + ' OF ' + s.n + '   POINTS ' + tally + '   A: NEXT ROUND';
}
function leaveResults() {
  if (G.champ) return stageOver();
  if (G.quest) U.screen = 'qsheet';
  else if (G.quick && U.series && !U.series.done) { U.series.r++; startQuick(true); return; }
  else { U.screen = G.quick ? 'quick' : 'title'; QUICK.cur = 9; }
  U.tseed = Math.floor(Math.random() * 99999) + 1; sfx('ok');
}

