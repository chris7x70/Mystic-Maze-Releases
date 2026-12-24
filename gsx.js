// ============================================================================
// GAME SOUND EFFECTS (GSX) - plays the recorded effects packed in samples/sfx-a.js .. sfx-d.js (built by tools/sfx/build.py).
// Four sets to choose from in Settings > Audio; only the chosen one is loaded and decoded. Used in the Soft and Super sound
// mixes; Classic keeps the chip effects. Until a set is loaded, or for a name that is not in it, the engine's own effects play.
// ============================================================================
const GSX = (() => {
  const SETS = { a: 'ARCADE', b: 'BATTLE', c: 'MAGIC', d: 'COZY' };
  let want = 'a', cur = null, asked = {}, raw = {}, job = null, bac = null, then = null; const last = {};
  function use(id, cb) { want = SETS[id] ? id : 'a'; then = cb || null; go(); }
  function data(id, d) { asked[id] = 0; raw[id] = d; go(); }
  function fetchSet(id) {
    if (asked[id] || typeof document === 'undefined' || !document.createElement) return; asked[id] = 1;
    const s = document.createElement('script'); s.src = 'samples/sfx-' + id + '.js'; s.async = true; s.onload = () => s.remove && s.remove(); s.onerror = () => { setTimeout(() => { asked[id] = 0; }, 5000); }; (document.head || document.body).appendChild(s);
  }
  // the old set keeps playing until the new one is ready, then its memory is released
  function go() {
    if (cur && cur.id === want && cur.ac === bac) { job = null; if (then) { const f = then; then = null; f(); } return; }
    if (!raw[want]) { fetchSet(want); return; } if (!bac || job && job.id === want && job.ac === bac) return;
    const J = job = { id: want, ac: bac, d: raw[want], b: {} }, q = []; for (const k in J.d) J.d[k][1].forEach((z, i) => q.push([k, i, z])); let left = q.length;
    const step = () => {
      const j = q.shift(); if (!j || job !== J) return; const [k, i, z] = j, bin = atob(z[2]), u = new Uint8Array(bin.length); for (let n = 0; n < u.length; n++) u[n] = bin.charCodeAt(n);
      let done = false; const end = () => { if (done) return; done = true; if (!--left && job === J) { const old = cur; cur = J; job = null; raw = {}; for (const n in J.d) J.d[n] = [J.d[n][0]]; if (old) old.b = {}; if (then) { const f = then; then = null; f(); } } else step(); };
      const ok = b => { const c = b.getChannelData(0), lim = Math.min(c.length, b.sampleRate * .08); let s = 0; while (s < lim && Math.abs(c[s]) < .004) s++; (J.b[k] || (J.b[k] = []))[i] = { b, at: s < lim ? Math.max(0, s / b.sampleRate - .001) : 0, g: z[0], len: z[1] }; end(); };   // some decoders leave a short silence in front
      try { const p = J.ac.decodeAudioData(u.buffer, ok, end); if (p && p.catch) p.catch(() => { }); } catch (e) { end(); }
    };
    step(); step();
  }
  function warm(ac) { if (bac !== ac) { bac = ac; go(); } }
  const list = n => cur && cur.ac === bac && cur.b[n] ? cur.b[n].filter(Boolean) : [];
  // returns the end time, or 0 when this effect is not available (yet)
  function play(ac, dest, name, t) {
    warm(ac); if (!cur || cur.id !== want) go(); const L = list(name); if (!L.length) return 0;
    let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === last[name]) i = (i + 1) % L.length; last[name] = i;      // never the same take twice in a row
    const z = L[i], s = ac.createBufferSource(), g = ac.createGain(), v = cur.d[name][0], r = 1 + (Math.random() - .5) * .12 * v;
    s.buffer = z.b; s.playbackRate.value = r; g.gain.value = z.g * (1 - Math.random() * .12 * v); s.connect(g); g.connect(dest); s.start(t, z.at); return t + z.len / r;
  }
  return { SETS, use, data, warm, play, load: () => go(), has: n => !!list(n).length, ready: () => !!cur && cur.id === want && cur.ac === bac, id: () => cur && cur.id, names: () => cur ? Object.keys(cur.d) : [], bufs: () => cur ? cur.b : {} };
})();
if (typeof MSE !== 'undefined' && MSE.S && MSE.S.mix !== 'classic') GSX.use(MSE.S.fxset);
