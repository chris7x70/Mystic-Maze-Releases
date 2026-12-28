'use strict';
// ===== Expedition Records: what every road walked has added up to, and the legendary arms ever held =====
const Records = (() => {
  // the hall keeps twenty roads; a campaign older than these records starts from what the hall still remembers
  function of(F) {
    const T_ = F.total, L = (F.hall || []).filter(h => !h.adv);
    if (T_.tries === undefined) {
      let run = 0, best = 0;
      for (let i = L.length - 1; i >= 0; i--) { run = L[i].win ? run + 1 : 0; best = Math.max(best, run); }
      Object.assign(T_, { tries: Math.max(T_.done, L.length), streak: run, bestStreak: best, deep: L.reduce((n, h) => Math.max(n, h.stages), 0), fast: 0, wakes: 0, duo: 0 });
    }
    return T_;
  }
  // one stage fought: its time, its awakenings, and whether a friend stood there
  function stage(F, R) { const T_ = of(F); R.secs = (R.secs || 0) + Math.round(G.time || 0); T_.wakes += G.wakes || 0; if (typeof LAN !== 'undefined' && LAN.quest) R.duo = true; }
  function close(F, R, win) {
    const T_ = of(F); T_.tries++; T_.streak = win ? T_.streak + 1 : 0; T_.bestStreak = Math.max(T_.bestStreak, T_.streak); T_.deep = Math.max(T_.deep, R.stage);
    // a road that was already under way when the clock arrived has no honest time
    if (win && R.duo) T_.duo++;
    if (win && R.secs && !R.untimed && (!T_.fast || R.secs < T_.fast)) T_.fast = R.secs;
  }
  // remember every named weapon this warrior's Fellowship holds, so selling one does not put it out in the Collection
  function arms(F) {
    const m = SaveManager.data.meta, A = m.arms || (m.arms = {});
    const look = (id, worn) => { const g = gearById(id); if (!g || g.slot !== 'weapon' || g.only === undefined || !NAMED.some(u => u.id === String(id).split('.')[1])) return; const had = A[g.only], lv = g.lv || 0; if (!had || lv > had.lv || lv === had.lv && worn) A[g.only] = { id, lv }; };
    for (const id of F.inv || []) look(id, false);
    for (const q of Object.values(F.roster || {})) if (q.gear && q.gear.weapon) look(q.gear.weapon, true);
  }
  const clock = s => s ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : '-';
  const lines = F => { const T_ = of(F); return [['EXPEDITIONS ENDED', T_.tries], ['EXPEDITIONS WON', T_.done], ['WON OF EVERY HUNDRED', T_.tries ? Math.round(100 * Math.min(T_.done, T_.tries) / T_.tries) : '-'], ['WINS IN A ROW NOW', T_.streak], ['BEST RUN OF WINS', T_.bestStreak], ['FURTHEST STAGE', T_.deep || '-'], ['FASTEST VICTORY', clock(T_.fast)], ['AWAKENINGS', T_.wakes], ['WON WITH A FRIEND', T_.duo], ['BEST FELLOWSHIP', best(F)]]; };
  // the three who have walked home together most often, of the roads the hall remembers
  function best(F) {
    const n = {}; for (const h of F.hall || []) if (h.win && !h.adv && h.party) { const k = h.party.slice().sort((a, b) => a - b).join(); n[k] = (n[k] || 0) + 1; }
    const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; return top ? top.split(',').map(c => CLASSES[+c].name).join(', ') : '-';
  }
  return { of, stage, close, arms, clock, lines };
})();
