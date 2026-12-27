'use strict';
// ===== Performance monitor (F3) =====  Sections are measured by wrapping the engine's own functions.
const Perf = (() => {
  const S = {}, names = ['sim', 'ai', 'fields', 'render', 'audio'];
  for (const n of names) S[n] = { acc: 0, last: 0, avg: 0 };
  const frames = new Float32Array(240); let fi = 0, nf = 0, prev = performance.now(), spikes = 0;
  // wrap by assigning to the global binding
  const hook = (name, get, set) => { const f = get(); const w = function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { S[name].acc += performance.now() - t; } }; set(w); };
  let ready = false;
  // only once somebody looks: measuring twelve warriors one by one costs time of its own
  function install() {
    if (ready) return; ready = true;
    hook('sim', () => updateGame, v => { updateGame = v; });
    hook('render', () => render, v => { render = v; });
    hook('ai', () => updateEnemy, v => { updateEnemy = v; });
    hook('ai', () => aiControl, v => { aiControl = v; });
    hook('fields', () => computeFields, v => { computeFields = v; });
    hook('audio', () => musicTick, v => { musicTick = v; });
    const _p = MSE.play; MSE.play = function () { const t = performance.now(); try { return _p.apply(this, arguments); } finally { S.audio.acc += performance.now() - t; } };
  }
  const box = document.createElement('pre');
  box.style.cssText = 'position:fixed;left:6px;top:6px;margin:0;padding:6px 8px;background:#000c;color:#7f7;font:11px/1.25 monospace;z-index:99;pointer-events:none;display:none;white-space:pre';
  document.body.appendChild(box);
  let on = false, lastDraw = 0, lastFrame = 0;
  function frame(now) {
    const dt = now - prev; prev = now; frames[fi] = dt; fi = (fi + 1) % frames.length; nf = Math.min(frames.length, nf + 1); if (dt > 25) spikes++;
    for (const n of names) { const s = S[n]; s.last = s.acc; s.avg += (s.acc - s.avg) * .05; s.acc = 0; }
    if (on && now - lastDraw > 400) { lastDraw = now; draw(); }
    requestAnimationFrame(frame);
  }
  function stats() {
    const a = Array.from(frames.slice(0, nf)).sort((x, y) => x - y); if (!a.length) return { fps: 0, avg: 0, low1: 0, max: 0 };
    const avg = a.reduce((s, v) => s + v, 0) / a.length, worst = a.slice(Math.floor(a.length * .99)), w1 = worst.reduce((s, v) => s + v, 0) / worst.length;
    return { fps: 1000 / avg, avg, low1: 1000 / w1, max: a[a.length - 1] };
  }
  function draw() {
    const st = stats(), f = n => S[n].avg.toFixed(2).padStart(6), g = typeof G !== 'undefined' && G && G.players ? G : null;
    const mem = performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(1) + ' MB' : 'n/a';
    box.textContent = 'MYSTIC ENGINE  (F3)\nFPS ' + st.fps.toFixed(1) + '   frame ' + st.avg.toFixed(2) + ' ms   1% low ' + st.low1.toFixed(1) + ' fps\nworst ' + st.max.toFixed(1) + ' ms   spikes>25ms ' + spikes +
      '\nrender ' + f('render') + ' ms\nsim    ' + f('sim') + ' ms (incl. AI)\nAI     ' + f('ai') + ' ms\npath   ' + f('fields') + ' ms\naudio  ' + f('audio') + ' ms\nheap   ' + mem +
      (g ? '\nwarriors ' + g.players.filter(p => p.alive).length + '  monsters ' + g.enemies.length + '  projs ' + g.projs.length + '  fx ' + g.fx.length + '  fires ' + g.fires.length + '\nspr cache ' + Spr.cache.size + '  text cache ' + textCache.size : '');
  }
  addEventListener('keydown', e => { if (e.code === 'F3') { e.preventDefault(); on = !on; if (on) install(); box.style.display = on ? 'block' : 'none'; if (on) draw(); } });
  requestAnimationFrame(frame);
  return { S, install, stats, spikes: () => spikes, reset() { nf = 0; fi = 0; spikes = 0; for (const n of names) S[n].avg = 0; }, toggle() { on = !on; if (on) install(); box.style.display = on ? 'block' : 'none'; } };
})();

// ---- Benchmark Arena: 4 AI warriors, 24 monsters kept alive, specials fired constantly, music + sfx on ----
Perf.bench = { running: false, last: '' };
Perf.runBenchmark = function (seconds) {
  seconds = seconds || 60; const B = Perf.bench; if (B.running) return; B.running = true; B.last = 'RUNNING...';
  Perf.install(); startMatch({ auto: true, seed: 4242, world: 7 }); MSE.ctx(); G.dur = 99999; const mine = G;
  Perf.reset(); const heap0 = performance.memory ? performance.memory.usedJSHeapSize : 0; let t = 0, spT = 0; const ids = Object.keys(BEST).filter(id => D['m_' + id]); let k = 0;
  const iv = setInterval(() => {
    if (G !== mine) { clearInterval(iv); B.running = false; B.last = 'STOPPED'; return; }   // the benchmark's match was left
    t += .5; spT += .5;
    if (G.enemies.length < 24) for (let i = G.enemies.length; i < 24; i++) spawnEnemy(ids[k++ % ids.length], 2 + Math.floor(Math.random() * 44), 2 + Math.floor(Math.random() * 28), false);
    for (const p of G.players) { p.hp = p.maxhp; p.inv = Math.max(p.inv, .5); if (spT >= 2) { p.mana = 100; p.cd = 0; try { useAbility(p, 'magic'); } catch (e) { } if (!p.aw && p.id % 2 === 0) awaken(p); } }
    if (spT >= 2) spT = 0;
    if (t >= seconds) {
      clearInterval(iv); B.running = false; const s = Perf.stats(), heap1 = performance.memory ? performance.memory.usedJSHeapSize : 0;
      B.last = s.fps.toFixed(0) + ' FPS  1% LOW ' + s.low1.toFixed(0) + '  WORST ' + s.max.toFixed(0) + 'MS  SPIKES ' + Perf.spikes() + (heap0 ? '  HEAP ' + ((heap1 - heap0) / 1048576).toFixed(1) + 'MB' : '');
      B.result = { fps: s.fps, low1: s.low1, worst: s.max, spikes: Perf.spikes(), ms: Object.fromEntries(Object.entries(Perf.S).map(([n, v]) => [n, +v.avg.toFixed(3)])), heapDeltaMB: heap0 ? (heap1 - heap0) / 1048576 : null };
      U.screen = 'settings'; MSE.stop();
    }
  }, 500);
};
// build marker: updater test
