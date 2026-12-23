// ============================================================================
// GAME SOUND EFFECTS (GSX) - plays the recorded effects packed in samples/sfx.js (built by tools/sfx/build.py).
// Used in the Soft and Super sound mixes; Classic keeps the chip effects. Until the pack is loaded, or for a name
// that is not in it, the Mystic Sound Engine falls back to its generated effects.
// ============================================================================
const GSX = (() => {
  let D = null, asked = false, bufs = {}, bac = null, last = {};
  function data(d) { D = d; if (bac) decode(bac); }
  function load() { if (asked || typeof document === 'undefined' || !document.createElement) return; asked = true; const s = document.createElement('script'); s.src = 'samples/sfx.js'; s.async = true; s.onerror = () => { asked = false; }; (document.head || document.body).appendChild(s); }
  function decode(ac) {
    if (bac === ac && bufs.busy) return; bac = ac; bufs = { busy: 1 }; if (!D) { bufs = {}; return; }
    const q = [], mine = bufs; for (const k in D) D[k][1].forEach((z, i) => q.push([k, i, z]));
    const step = () => {
      const j = q.shift(); if (!j || mine !== bufs) return; const [k, i, z] = j, bin = atob(z[2]), u = new Uint8Array(bin.length); for (let n = 0; n < u.length; n++) u[n] = bin.charCodeAt(n);
      const ok = b => { const c = b.getChannelData(0), lim = Math.min(c.length, b.sampleRate * .08); let s = 0; while (s < lim && Math.abs(c[s]) < .004) s++; (mine[k] || (mine[k] = []))[i] = { b, at: s < lim ? Math.max(0, s / b.sampleRate - .001) : 0, g: z[0], len: z[1] }; step(); };   // some decoders leave a short silence in front
      try { const p = ac.decodeAudioData(u.buffer, ok, step); if (p && p.catch) p.catch(() => { }); } catch (e) { step(); }
    };
    step(); step();
  }
  const list = n => (bufs[n] || []).filter(Boolean);
  // returns the end time, or 0 when this effect is not available (yet)
  function play(ac, dest, name, t) {
    if (bac !== ac) decode(ac); const L = list(name); if (!L.length) return 0;
    let i = Math.floor(Math.random() * L.length); if (L.length > 1 && i === last[name]) i = (i + 1) % L.length; last[name] = i;      // never the same take twice in a row
    const z = L[i], s = ac.createBufferSource(), g = ac.createGain(), v = D[name][0], r = 1 + (Math.random() - .5) * .12 * v;
    s.buffer = z.b; s.playbackRate.value = r; g.gain.value = z.g * (1 - Math.random() * .12 * v); s.connect(g); g.connect(dest); s.start(t, z.at); return t + z.len / r;
  }
  return { data, load, warm: ac => { if (bac !== ac) decode(ac); }, play, has: n => !!list(n).length, names: () => D ? Object.keys(D) : [], ready: () => !!D && Object.keys(bufs).filter(k => k !== 'busy').length >= Object.keys(D).length, bufs: () => bufs };
})();
if (typeof MSE !== 'undefined' && MSE.S && MSE.S.mix !== 'classic') GSX.load();
