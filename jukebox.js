// ============================================================================
// JUKEBOX - every track of the soundtrack, playable like a little radio (Settings > Audio > Jukebox)
// ============================================================================
const JB = (() => {
  const st = { list: null, cur: 0, top: 0, play: -1, mood: '', shuffle: false, auto: true, t0: 0 };
  const TAG = { explore: 'EXPLORE', combat: 'COMBAT', showdown: 'SHOWDOWN', intro: 'INTRO', menu: 'MENU', select: 'SELECT', results: 'RESULTS', hall: 'HALL', collection: 'COLLECTION', escape: 'ESCAPE', suddendeath: 'SUDDEN DEATH', victory: 'VICTORY', defeat: 'DEFEAT', awaken: 'AWAKENING' };
  const ORDER = ['explore', 'combat', 'showdown', 'intro'], SHARED = ['menu_theme', 'select_theme', 'results_theme', 'hall_of_legends', 'collection_theme', 'escape_theme', 'sudden_death', 'awakening', 'victory_fanfare', 'defeat_theme'];
  function build() {
    const list = [], sets = MSE.sets();
    WORLDS.forEach((w, i) => { const set = sets['w' + i]; if (!set || !set.explore) return; const id0 = typeof set.explore === 'string' ? set.explore : set.explore.id, pre = id0.replace(/_explore$/, '');
      for (const s of ORDER) { const id = pre + '_' + s; if (MSE.songs[id]) list.push({ id, world: w.name || ('WORLD ' + (i + 1)), st: s }); } });
    for (const id of SHARED) if (MSE.songs[id]) list.push({ id, world: 'THE KINGDOM', st: MSE.songs[id].state });
    return list;
  }
  const MOODS = ['', '_adv', '_dc'], MNAME = { '': 'CAFFEINATED', _adv: 'ADVENTURE', _dc: 'DECAF' };
  const idOf = e => e.id + (MSE.songs[e.id + st.mood] ? st.mood : '');
  const title = e => { const id = idOf(e); const s = MSE.songs[id]; return (s && s.title || e.id).replace(/ \(Decaf\)$/, ''); };
  function open(from) { st.from = from || 'settings'; if (!st.list) st.list = build(); st.mood = { decaf: '_dc', adventure: '_adv' }[MSE.S.mood] || ''; U.screen = 'jukebox'; sfx('ok'); const c = MSE.current(); if (st.play < 0 && c) { MSE.stop(); } st.play = -1; MSE.onEnd = () => next(1); }
  function close() { MSE.onEnd = null; MSE.setWorld('default'); MSE.stop(); st.play = -1; U.screen = st.from; sfx('menu'); }
  function play(i) {
    const e = st.list[i]; if (!e) return; st.cur = i; st.play = i; MSE.ctx(); MSE.setWorld('default'); MSE.stop();
    const id = idOf(e); MSE.start(id); st.t0 = performance.now() / 1000; MSE.onEnd = () => next(1);
  }
  function next(d) { if (!st.list) return; let i = st.play >= 0 ? st.play : st.cur; if (st.shuffle && d > 0) { let j; do { j = Math.floor(Math.random() * st.list.length); } while (j === i && st.list.length > 1); i = j; } else i = (i + d + st.list.length) % st.list.length; play(i); }
  function stop() { MSE.stop(); st.play = -1; sfx('menu'); }
  function length(id) { const c = MSE.compiled[id]; if (!c) return 90; const bar = c.L / c.spb * 60 / c.bpm, loop = c.loopEnd - c.loopStart; return Math.max(45, Math.min(150, (c.loopStart + 2 * loop) * bar)); }
  function update(dt) {
    U.menuT += dt;
    const n = st.list.length, d = menuNav(); if (d) { st.cur = (st.cur + d + n) % n; sfx('menu'); }
    if (st.cur < st.top) st.top = st.cur; if (st.cur >= st.top + 12) st.top = st.cur - 11;
    if (Input.pressed('attack')) { if (st.play === st.cur) stop(); else play(st.cur); }
    if (Input.pressed('right')) next(1); if (Input.pressed('left')) next(-1);
    if (Input.pressed('swap')) toggleMood(); if (Input.pressed('interact')) { st.shuffle = !st.shuffle; sfx('menu'); }
    if (Input.pressed('block') || Input.pressed('start') || Input.pressed('select')) close();
    if (st.play >= 0 && st.auto && MSE.current() && performance.now() / 1000 - st.t0 > length(MSE.current())) next(1);
  }
  function toggleMood() { st.mood = MOODS[(MOODS.indexOf(st.mood) + 1) % 3]; sfx('ok'); if (st.play >= 0) play(st.play); }
  function draw() {
    const s = scene(U.world), A = MSE.S; banner('JUKEBOX', 8, s);
    panel(20, 58, 420, 392, s); panel(448, 58, 300, 392, s);
    const n = st.list.length;
    for (let r = 0; r < 12; r++) {
      const i = st.top + r; if (i >= n) break; const e = st.list[i], y = 76 + r * 30, sel = i === st.cur, on = i === st.play;
      if (sel) plate(32, y - 6, 396, 28, s.l, s.red);
      T2(String(i + 1).padStart(2, '0'), 42, y + 1, sel ? s.l : s.dim, 2, s.pal);
      const t = title(e).toUpperCase(); let k = 2; while (k > 1 && textW(t, k) > 290) k--;
      T2(t, 78, y + (k === 2 ? 1 : 4), sel || on ? s.l : s.dim, k, s.pal);
      if (on) { const b = Math.floor(U.menuT * 4) % 2; rectF(s.gold, 404, y + 2, 4, 10 - b * 3); rectF(s.gold, 410, y + 2 - b * 0, 4, 4 + b * 6); rectF(s.gold, 416, y + 2, 4, 10 - (1 - b) * 3); }
      hit(32, y - 6, 396, 28, () => { if (st.cur === i && st.play === i) stop(); else { st.cur = i; play(i); } });
    }
    if (n > 12) { const th = Math.max(20, 360 * 12 / n), ty = 74 + (360 - th) * st.top / (n - 12); rectF(s.lo, 428, 72, 6, 364); rectF(s.gold, 428, ty, 6, th); }
    // now playing
    const e = st.list[st.play >= 0 ? st.play : st.cur], playing = st.play >= 0;
    T2(playing ? 'NOW PLAYING' : 'SELECTED', 598, 72, s.dim, 2, s.pal, 'c');
    const t = title(e).toUpperCase(); let k = 3; while (k > 1 && textW(t, k) > 270) k--; T2(t, 598, 100, s.gold, k, s.pal, 'c');
    T2(e.world.toUpperCase(), 598, 138, s.l, 2, s.pal, 'c');
    const sg = MSE.songs[idOf(e)];
    const mt = (TAG[e.st] || e.st.toUpperCase()) + (st.mood ? '  ' + MNAME[st.mood] : ''); T2(mt, 598, 160, s.dim, textW(mt, 2) > 280 ? 1 : 2, s.pal, 'c');
    if (sg) T2(String(sg.key || '').toUpperCase().replace(/ \(3\/4\)/, '') + '   ' + sg.bpm + ' BPM', 598, 182, s.dim, 2, s.pal, 'c');
    // spectrum
    const sp = playing ? MSE.spectrum() : null, bx = 466, bw = 10, bh = 150, by = 214;
    plate(bx - 8, by - 6, 270, bh + 12, s.lo, s.bg);
    for (let b = 0; b < 22; b++) {
      let v = 0; if (sp) { const a = Math.floor(1 + 100 * Math.pow(b / 22, 1.7)), z = Math.max(a + 1, Math.floor(1 + 100 * Math.pow((b + 1) / 22, 1.7))); for (let q = a; q < z && q < sp.length; q++) v = Math.max(v, sp[q]); v = Math.pow(Math.min(1, v / 255), 2.4); }
      const h = Math.round(v * bh / 6) * 6;
      for (let y = 0; y < h; y += 6) rectF(y + 6 >= h ? s.l : s.gold, bx + b * 11.6, by + bh - y - 5, bw, 5);
      rectF(s.dim, bx + b * 11.6, by + bh, bw, 2);
    }
    if (playing) { const el = Math.floor(performance.now() / 1000 - st.t0), m = Math.floor(el / 60); T2(m + ':' + String(el % 60).padStart(2, '0') + '   BAR ' + (MSE.bar() + 1), 598, 392, s.dim, 2, s.pal, 'c'); } else T2('PRESS A TO PLAY', 598, 392, s.dim, 2, s.pal, 'c');
    T2('SOUND: ' + (A.mix === 'classic' ? 'CLASSIC CHIP' : A.mix === 'super' ? 'SUPER' : 'SOFT MIX'), 598, 416, s.dim, 1, s.pal, 'c');
    // transport
    const bt = [['PREV', () => next(-1), 0], [playing ? 'STOP' : 'PLAY', () => { if (playing) stop(); else play(st.cur); }, 0], ['NEXT', () => next(1), 0], ['SHUFFLE ' + (st.shuffle ? 'ON' : 'OFF'), () => { st.shuffle = !st.shuffle; sfx('menu'); }, st.shuffle], ['AUTO ' + (st.auto ? 'ON' : 'OFF'), () => { st.auto = !st.auto; sfx('menu'); }, st.auto], [MNAME[st.mood], toggleMood, st.mood], ['SOUND', () => { MSE.set('mix', ({ classic: 'soft', soft: 'super', super: 'classic' })[A.mix] || 'soft'); sfx('ok'); }, 0]];
    const w = 100, gap = 5; bt.forEach(([lab, fn, on], i) => { const x = 20 + i * (w + gap); button(x, 458, w, 38, s, !!on, lab, '', 2); hit(x, 458, w, 38, fn); });
    hints('UP/DOWN BROWSE  A PLAY  L/R SKIP  X MOOD  Y SHUFFLE  B BACK', s, 506);
  }
  return { open, close, update, draw, state: st };
})();
{
  const _u = updateUI, _r = render;
  updateUI = dt => { if (U.screen === 'jukebox') return JB.update(dt); return _u(dt); };
  render = () => { if (U.screen === 'jukebox') { HITS = []; applyHudLayout(); ctx.imageSmoothingEnabled = false; KEEPPAL = U.world | 0; JB.draw(); for (const h of HITS) h.scr = U.screen; menuFade(); return; } return _r(); };
}
