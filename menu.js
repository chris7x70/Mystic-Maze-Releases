'use strict';
// ===== Main menu: Start / Continue / Settings / Quit, Quick Match and the small dialogs between them =====
// Only navigation lives here; every destination is a screen that already existed.
const QUICK = {
  diff: [['EASY', .25], ['NORMAL', null], ['HARD', 1.05]],   // null = the usual mix of CPU skill
  rounds: [1, 3, 5, 8], time: [3, 5, 8],
  d: 1, r: 0, t: 1, cur: 5
};
const quickStore = () => { try { localStorage.setItem('mm_quick', JSON.stringify({ mode: U.mode, world: U.world, d: QUICK.d, r: QUICK.r, t: QUICK.t, cls: U.sel, cos: U.cos, pcolors: U.pcolors })); } catch (e) { } };
try { // the last Quick Match comes back exactly as it was left
  const s = JSON.parse(localStorage.getItem('mm_quick') || 'null');
  if (s) {
    const n = (v, len, d) => Number.isInteger(v) && v >= 0 && v < len ? v : d;
    U.mode = n(s.mode, MODES.length, 0); U.world = n(s.world, WORLDS.length, 0); U.sel = n(s.cls, 16, 0); U.cos = n(s.cos, 4, 0);
    QUICK.d = n(s.d, 3, 1); QUICK.r = n(s.r, 4, 0); QUICK.t = n(s.t, 3, 1); U.pcolors = s.pcolors !== false;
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
  title: { rows: () => [['START GAME', 'QUEST, QUICK MATCH OR PLAY WITH FRIENDS', () => goScreen('start')],
    ['CONTINUE GAME', 'RETURN TO A SAVED ADVENTURE', () => hasSaves() ? openQuests('title') : goScreen('nosaves')],
    ['SETTINGS', 'DISPLAY, SOUND, CONTROLS AND MORE', () => { U.setCur = 0; U.setCat = -1; U.upd.info = null; goScreen('settings'); }],
    ['QUIT GAME', 'LEAVE MYSTIC MAZE', () => goScreen('quit')]] },
  start: { name: 'START GAME', back: 'title', rows: () => [['QUEST MODE', 'EMBARK ON AN ADVENTURE', () => goScreen('questmenu')],
    ['QUICK MATCH', 'JUMP STRAIGHT INTO THE MAZE', () => { QUICK.cur = 5; goScreen('quick'); }],
    ['BOSS FIGHT', 'FACE ONE OF THE SEVENTEEN', () => openPage(bossMenuPage, () => { U.screen = 'start'; })],
    ['ONLINE PLAY', 'BATTLE WITH FRIENDS', () => goScreen('play')]] },
  questmenu: { name: 'QUEST MODE BETA', back: 'start', rows: () => [['NEW QUEST', 'CREATE A NEW WARRIOR', newQuest],
    ['LOAD QUEST', hasSaves() ? 'CONTINUE A SAVED ADVENTURE' : 'NO SAVED GAMES YET', () => openQuests('questmenu')],
    ['SAVE BACKUP', 'EXPORT, IMPORT OR RESTORE YOUR CAMPAIGN', () => openPage(backupPage, () => { U.screen = 'questmenu'; })]] },
  play: { name: 'ONLINE PLAY', back: 'start', rows: () => [['LOCAL ARCADE', onWebsite() ? 'NEEDS THE APP OR PC LAUNCHER' : 'SAME WI-FI. NO INTERNET NEEDED', () => { if (onWebsite()) { Sfx.play('hurt'); return; } U.ed = null; goScreen('arcade'); }],
    ['INTERNET PLAY', 'ROOMS AND LEADERBOARD ONLINE', () => { U.onCur = 0; U.ed = null; if (ONLINE.state === 'offline') ONLINE.connect(); goScreen('online'); }]] },
  nosaves: { name: 'NO SAVED GAMES', back: 'title', rows: () => [['NEW QUEST', 'START YOUR FIRST ADVENTURE', newQuest], ['BACK', '', () => goScreen('title')]] },
  quit: { name: 'QUIT GAME?', back: 'title', rows: () => [['NO, KEEP PLAYING', '', () => goScreen('title')], ['YES, QUIT', '', () => quitGame()]] }
};
U.menuCur = {};

const menuBack = () => { if (U.screen === 'title') return; U.screen = MENUS[U.screen].back; sfx('menu'); };
function updateMenu() {
  const m = MENUS[U.screen], rows = m.rows(); let c = Math.min(U.menuCur[U.screen] || 0, rows.length - 1);
  const d = menuNav(); if (d) { c = (c + d + rows.length) % rows.length; sfx('menu'); }
  if (U.screen === 'quit' && !U.quitSeen) c = 0;   // the safe answer is always selected first
  U.quitSeen = U.screen === 'quit'; U.menuCur[U.screen] = c;
  if (Input.pressed('block') || Input.pressed('select')) return menuBack();
  if (Input.pressed('attack') || Input.pressed('start')) rows[c][2]();
}
// where each row sits, shared by drawing and tapping
const menuLayout = n => { const step = n > 3 ? 70 : 82, top = 286 - (n * step) / 2 + (n > 3 ? 20 : 10); return { step, top }; };
function drawMenu() {
  const pal = WORLDS[U.world].pal, m = MENUS[U.screen], rows = m.rows(), c = Math.min(U.menuCur[U.screen] || 0, rows.length - 1), L = menuLayout(rows.length);
  rectF('#000', 0, 0, VW, VH); ctx.drawImage(previewLayer(U.world, U.tseed), 0, 16);
  box(124, 50, 520, 440, pal);
  if (m.name) T2(m.name, VW / 2, 76, 2, 4, pal, 'c'); else { T2('MYSTIC MAZE', VW / 2, 74, 2, 7, pal, 'c'); T2('FOUR WARRIORS. ONE MAZE.', VW / 2, 134, 1, 2, pal, 'c'); }
  rows.forEach((r, i) => {
    const y = L.top + i * L.step, sel = i === c;
    if (sel) rectF(pal[1], 144, y - 10, 480, L.step - 10);
    T2((sel ? '> ' : '') + r[0], VW / 2, y, sel ? 0 : 2, 3, pal, 'c');
    if (r[1]) T2(r[1], VW / 2, y + 30, sel ? 0 : 1, 2, pal, 'c');
  });
  T2(U.screen === 'title' ? 'A: SELECT' : 'A: SELECT   B: BACK', VW / 2, 466, 1, 2, pal, 'c');
  const msg = U.upd && U.upd.msg; if (msg && (U.screen === 'title' || U.screen === 'quit')) T2(msg, VW / 2, 508, 2, 1, pal, 'c');
}

// ---------- Quick Match ----------
const QROWS = ['MODE', 'WORLD', 'CPU DIFFICULTY', 'ROUNDS', 'TIME LIMIT', 'SELECT WARRIOR'];
function quickChange(k, h) {
  if (k === 0) U.mode = (U.mode + h + MODES.length) % MODES.length;
  else if (k === 1) { U.world = (U.world + h + WORLDS.length) % WORLDS.length; U.tseed = Math.floor(Math.random() * 99999) + 1; }
  else if (k === 2) QUICK.d = (QUICK.d + h + 3) % 3;
  else if (k === 3) QUICK.r = (QUICK.r + h + 4) % 4;
  else if (k === 4) QUICK.t = (QUICK.t + h + 3) % 3;
  quickStore(); sfx('menu');
}
function quickPick() { U.qNew = null; U.stage = 0; U.selFrom = 'quick'; quickStore(); goScreen('select'); }
function updateQuick() {
  const d = menuNav(); if (d) { QUICK.cur = (QUICK.cur + d + 6) % 6; sfx('menu'); }
  if (Input.pressed('block') || Input.pressed('select')) { U.screen = 'start'; sfx('menu'); return; }
  const h = (Input.pressed('right') ? 1 : 0) - (Input.pressed('left') ? 1 : 0), go = Input.pressed('attack') || Input.pressed('start');
  if (QUICK.cur === 5) { if (go) quickPick(); }
  else if (h || go) quickChange(QUICK.cur, h || 1);
}
function drawQuick() {
  const pal = WORLDS[U.world].pal; rectF('#000', 0, 0, VW, VH); ctx.drawImage(previewLayer(U.world, U.tseed), 0, 16);
  box(104, 40, 560, 464, pal); T2('QUICK MATCH', VW / 2, 54, 2, 4, pal, 'c'); T2(QUICK.rounds[QUICK.r] === 8 ? 'A NEW MODE EVERY ROUND. MOST POINTS WINS.' : MODES[U.mode].desc, VW / 2, 88, 1, 2, pal, 'c');
  const vals = [MODES[U.mode].name, WORLDS[U.world].name, QUICK.diff[QUICK.d][0], QUICK.rounds[QUICK.r] === 8 ? 'MAYHEM: ALL 8 MODES' : String(QUICK.rounds[QUICK.r]), QUICK.time[QUICK.t] + ' MIN'];
  vals.forEach((v, i) => {
    const y = 108 + i * 62, sel = QUICK.cur === i;
    if (sel) rectF(pal[1], 124, y - 6, 520, 54);
    T2(QROWS[i], VW / 2, y, sel ? 0 : 1, 2, pal, 'c'); T2((sel ? '<  ' : '') + v + (sel ? '  >' : ''), VW / 2, y + 22, sel ? 0 : 2, 3, pal, 'c');
  });
  const sel = QUICK.cur === 5; rectF(sel ? pal[2] : pal[1], 184, 424, 400, 40); T2('SELECT WARRIOR', VW / 2, 434, sel ? 0 : 2, 3, pal, 'c');
  T2('LEFT/RIGHT: CHANGE   A: OK   B: BACK', VW / 2, 480, 1, 1, pal, 'c');
}
// start (or restart for the next round) a Quick Match with the chosen rules
function startQuick(next) {
  if (!next) U.series = { n: QUICK.rounds[QUICK.r], r: 1, pts: [0, 0, 0, 0], done: false, order: QUICK.rounds[QUICK.r] === 8 ? mrand.shuffle(MODES.map(m => m.id)) : null, worlds: mrand.shuffle(WORLDS.map((w, i) => i)), roster: null, gain: [0, 0, 0, 0] };
  const s = U.series;
  quickStore(); startMatch(Object.assign({ quick: true, dur: QUICK.time[QUICK.t] * 60, skill: QUICK.diff[QUICK.d][1] }, s.roster ? { roster: s.roster } : {}, s.order ? { mode: s.order[s.r - 1], world: s.worlds[s.r - 1] } : {}));
  if (!s.roster) s.roster = G.players.map(p => ({ cls: p.cls, cos: p.cos }));
}
function scoreRound() { // once, when the results appear
  const s = U.series; if (!s || !G.quick) return;
  // placing counts, not raw score. A failed objective pays nothing; Survival is one team, paid alike
  s.gain = [0, 0, 0, 0];
  if (!G.failed) (G.ranking || []).forEach((p, i) => { s.gain[p.id] = G.mode === 'survival' ? 3 : [5, 3, 2, 1][i] || 0; });
  s.gain.forEach((g, i) => s.pts[i] += g);
  s.done = s.r >= s.n;
  if (s.done && s.n > 1) s.record = saveRecord(s);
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
  if (G.quest) U.screen = 'qsheet';
  else if (G.quick && U.series && !U.series.done) { U.series.r++; startQuick(true); return; }
  else { U.screen = G.quick ? 'quick' : 'title'; QUICK.cur = 5; }
  U.tseed = Math.floor(Math.random() * 99999) + 1; sfx('ok');
}

// ---------- tapping or clicking a row does what A would ----------
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * VW / r.width, y = (e.clientY - r.top) * VH / r.height;
  if (MENUS[U.screen]) {
    const rows = MENUS[U.screen].rows(), L = menuLayout(rows.length), i = Math.floor((y - L.top + 10) / L.step);
    if (x > 144 && x < 624 && i >= 0 && i < rows.length) { Sfx.unlock(); U.menuCur[U.screen] = i; rows[i][2](); }
  } else if (U.screen === 'quick' && x > 124 && x < 644) {
    Sfx.unlock(); const i = Math.floor((y - 102) / 62);
    if (y >= 420 && y < 470) quickPick(); else if (i >= 0 && i < 5) { QUICK.cur = i; quickChange(i, x < VW / 2 ? -1 : 1); }
  }
});
