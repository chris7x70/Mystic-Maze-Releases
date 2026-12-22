// ============================================================================
// SUPER SOUND ENGINE (SSE) - a sample-playback voice engine in the spirit of the SNES sound chip.
//   - up to 8 music voices: the five MMS channels plus three orchestral voices (x1 strings, x2 pad, x3 choir)
//   - every instrument is a SAMPLE (a short waveform buffer at 32 kHz, repitched with playback rate, looped when
//     sustained) with its own envelope, filter sweep, vibrato, chorus and stereo placement
//   - the sample bank is generated in code at first use (additive spectra, plucked strings, FM bells, a drum kit).
//     Recorded samples can replace any of them later: put game/samples/<voice>.<root midi>.wav in place (not wired yet)
//   - reverb, ducking and the treble roll-off live in the MSE graph this plugs into
// ============================================================================
const SSE = (() => {
  const SR = 32000, ROOTS = [36, 48, 60, 72, 84, 96];
  const mhz = m => 440 * Math.pow(2, (m - 69) / 12);
  const TAU = Math.PI * 2;
  let seed = 12345; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // ---------- spectra for sustained (looped) samples: amplitude of harmonic n of a note at f Hz ----------
  const SP = {
    strings: (n, f) => Math.pow(n, -1.1) / (1 + Math.pow(n * f / 4200, 2)),
    pad: (n, f) => Math.pow(n, -1.5) / (1 + Math.pow(n * f / 2500, 2)),
    brass: (n, f) => Math.pow(n, -.85) / (1 + Math.pow(n * f / 3200, 2)) * (n === 1 ? .7 : 1),
    reed: (n, f) => (n % 2 ? 1 : .42) * Math.pow(n, -.6) * (1 + 3 * Math.exp(-Math.pow((n * f - 1250) / 500, 2))) / (1 + Math.pow(n * f / 4500, 2)),
    flute: n => [0, 1, .22, .07, .035, .015][n] || 0,
    organ: n => ({ 1: 1, 2: .65, 3: .42, 4: .28, 6: .18, 8: .09 })[n] || 0,
    choir: (n, f) => .12 * Math.pow(n, -1.5) + 1 / n * (Math.exp(-Math.pow((n * f - 420) / 170, 2)) + .55 * Math.exp(-Math.pow((n * f - 1000) / 230, 2)) + .12 * Math.exp(-Math.pow((n * f - 2600) / 400, 2))),
    bass: n => [0, 1, .5, .24, .12, .05][n] || 0,
    drone: n => [0, 1, .35, .12, .04][n] || 0
  };
  function sustain(spec, midi) {          // one exact cycle, tiled, so the loop point is seamless
    const f0 = mhz(midi), P = Math.max(8, Math.round(SR / f0)), f = SR / P, N = Math.min(70, Math.floor(P / 2) - 1);
    const one = new Float32Array(P);
    for (let n = 1; n <= N; n++) { const a = spec(n, f); if (a < 1e-4) continue; const ph = (n * n * .73) % TAU; for (let i = 0; i < P; i++) one[i] += a * Math.sin(TAU * n * i / P + ph); }
    let pk = 0, ss = 0; for (let i = 0; i < P; i++) { pk = Math.max(pk, Math.abs(one[i])); ss += one[i] * one[i]; } const rms = Math.sqrt(ss / P) || 1, k = pk ? Math.min(.3 / rms, .95 / pk) : 1;   // match loudness by RMS, never clip
    const cyc = Math.max(2, Math.ceil(2400 / P)), d = new Float32Array(P * cyc); for (let c = 0; c < cyc; c++) for (let i = 0; i < P; i++) d[c * P + i] = one[i] * k;
    return { d, f, loop: true };
  }
  function pluck(midi, dur, decay, bright) {      // Karplus-Strong string
    const f0 = mhz(midi), P = Math.max(4, Math.round(SR / f0 - .5)), f = SR / (P + .5), n = Math.floor(SR * dur), d = new Float32Array(n);
    let s = 0; for (let i = 0; i <= P && i < n; i++) { s += ((rnd() * 2 - 1) - s) * bright; d[i] = s; }
    for (let i = P + 1; i < n; i++) d[i] = decay * .5 * (d[i - P] + d[i - P - 1]);
    let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); const k = pk ? .85 / pk : 1, fo = Math.floor(SR * .06);
    for (let i = 0; i < n; i++) d[i] *= k * (i > n - fo ? (n - i) / fo : 1);
    return { d, f, loop: false };
  }
  function bell(midi, dur, ratio, idx, tau) {     // two-operator FM
    const f = mhz(midi), n = Math.floor(SR * dur), d = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / SR; d[i] = Math.sin(TAU * f * t + idx * Math.exp(-t / (tau * .6)) * Math.sin(TAU * f * ratio * t)) * Math.exp(-t / tau) * Math.min(1, t / .002) * .85; }
    const fo = Math.floor(SR * .05); for (let i = 0; i < fo; i++) d[n - 1 - i] *= i / fo;
    return { d, f, loop: false };
  }

  // ---------- the voice bank ----------
  // sus: looped spectrum; pl: plucked string; bl: FM bell.  env = gain envelope; fl = filter cutoff as a multiple of the note's pitch;
  // fa = filter opening time; ring = let a plucked/struck sound decay on its own; ch = chorus detune (cents); vib = vibrato
  const V = {
    royal_lead: { sus: 'brass', env: { a: .04, d: .15, s: .78, r: .14 }, fl: 7, fa: .07, vib: { rate: 5.2, depth: 12, delay: .18 }, vol: .95 },
    dark_lead: { sus: 'reed', env: { a: .03, d: .1, s: .7, r: .1 }, fl: 6, fa: .05, vib: { rate: 5, depth: 9, delay: .2 }, vol: .95 },
    victory_brass: { sus: 'brass', env: { a: .03, d: .1, s: .85, r: .12 }, fl: 9, fa: .05, bend: { from: -2, time: .06 }, vol: 1 },
    ghost_voice: { sus: 'choir', env: { a: .14, d: .1, s: .8, r: .25 }, fl: 8, fa: .1, vib: { rate: 5.5, depth: 22, delay: .1 }, ch: 6, vol: 0.7 },
    soft_organ: { sus: 'organ', env: { a: .05, d: .1, s: .8, r: .3 }, fl: 10, fa: .02, vib: { rate: 4.5, depth: 6, delay: .35 }, vol: .8 },
    hollow_organ: { sus: 'organ', env: { a: .012, d: .03, s: .85, r: .06 }, fl: 10, fa: .01, vol: .7 },
    flute_breath: { sus: 'flute', env: { a: .1, d: .1, s: .75, r: .25 }, fl: 9, fa: .08, vib: { rate: 4.4, depth: 10, delay: .3 }, breath: 1, vol: .9 },
    murk_pad: { sus: 'pad', env: { a: .35, d: .2, s: .7, r: .7 }, fl: 4, fa: .4, vib: { rate: 3, depth: 10, delay: .4 }, ch: 9, vol: 0.7 },
    warm_pad: { sus: 'strings', env: { a: .3, d: .1, s: .8, r: .7 }, fl: 5, fa: .3, ch: 8, vol: 0.585 },
    strings: { sus: 'strings', env: { a: .16, d: .1, s: .85, r: .35 }, fl: 7, fa: .15, vib: { rate: 5, depth: 8, delay: .3 }, ch: 7, vol: 0.7 },
    choir: { sus: 'choir', env: { a: .22, d: .1, s: .85, r: .5 }, fl: 8, fa: .2, vib: { rate: 5, depth: 14, delay: .25 }, ch: 5, vol: 0.7 },
    triangle_bass: { sus: 'bass', env: { a: .01, d: 0, s: 1, r: .06 }, vol: 1 },
    drone_bass: { sus: 'drone', env: { a: .2, d: 0, s: 1, r: .5 }, vol: 1 },
    dungeon_bass: { pl: [1.8, .995, .3], env: { a: .002, d: 0, s: 1, r: .1 }, fl: 5, fa: .01, vol: 1.6 },
    arcane_pluck: { pl: [2.2, .997, .55], env: { a: .002, d: 0, s: 1, r: .5 }, ring: 1, vol: 1.62 },
    harp_pluck: { pl: [2.8, .998, .6], env: { a: .002, d: 0, s: 1, r: .7 }, ring: 1, vol: 1.71 },
    harpsichord: { pl: [1.3, .993, 1], env: { a: .001, d: 0, s: 1, r: .12 }, vol: 1.44 },
    crystal_bell: { bl: [2.5, 3.5, 2.5, .9], env: { a: .002, d: 0, s: 1, r: .6 }, ring: 1, vol: 0.96 },
    glass_bell: { bl: [3.2, 3.5, 1.8, 1.4], env: { a: .002, d: 0, s: 1, r: .9 }, ring: 1, vol: 0.96 },
    music_box: { bl: [1.5, 5.04, 1.2, .5], env: { a: .001, d: 0, s: 1, r: .4 }, ring: 1, vol: 0.9 },
    battle_snare: null, war_drum: null, metallic_hat: null
  };

  // ---------- sample cache (rendered on first use, one sample per octave root like a real multi-sample) ----------
  const cache = {};
  function sample(name, midi) {
    let best = ROOTS[0]; for (const r of ROOTS) if (Math.abs(r - midi) < Math.abs(best - midi)) best = r;
    const key = name + '@' + best; if (cache[key]) return cache[key];
    const v = V[name]; let s;
    if (v.sus) s = sustain(SP[v.sus], best); else if (v.pl) s = pluck(best, v.pl[0], v.pl[1], v.pl[2]); else s = bell(best, v.bl[0], v.bl[1], v.bl[2], v.bl[3]);
    return cache[key] = s;
  }
  const bufs = new WeakMap();
  function buffer(ac, s) { let b = bufs.get(s); if (!b) { b = ac.createBuffer(1, s.d.length, SR); b.getChannelData(0).set(s.d); bufs.set(s, b); } return b; }

  // ---------- drum kit ----------
  const KIT = { cache: null };
  function kit() {
    if (KIT.cache) return KIT.cache; const k = {}, mk = (dur, fn) => { const n = Math.floor(SR * dur), d = new Float32Array(n); let pk = 0; for (let i = 0; i < n; i++) { d[i] = fn(i / SR, i, d); pk = Math.max(pk, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] *= .85 / (pk || 1); return d; };
    const hp = (d, i) => i ? d[i - 1] : 0;
    let lastN = 0; const noise = () => { const x = rnd() * 2 - 1; const o = x - lastN * .7; lastN = x; return o; };
    k.KCK = mk(.35, t => (Math.sin(TAU * (42 + 118 * Math.exp(-t / .03)) * t) * Math.exp(-t / .1) + (t < .004 ? (rnd() - .5) * .8 : 0)));
    k.SNR = mk(.3, t => noise() * Math.exp(-t / .07) * .85 + Math.sin(TAU * 190 * t) * Math.exp(-t / .05) * .6);
    k.HAT = mk(.08, t => noise() * Math.exp(-t / .014));
    k.OHT = mk(.35, t => noise() * Math.exp(-t / .09));
    k.TOM = mk(.45, t => Math.sin(TAU * (75 + 110 * Math.exp(-t / .06)) * t) * Math.exp(-t / .13) + (t < .003 ? (rnd() - .5) * .5 : 0));
    k.CRS = mk(1.5, t => noise() * Math.exp(-t / .4));
    return KIT.cache = k;
  }
  const KPAN = { HAT: .28, OHT: .28, TOM: -.18, CRS: -.3 };
  const KVOL = { KCK: 1, SNR: .8, HAT: .5, OHT: .55, TOM: .9, CRS: .55 };
  const kbuf = {};

  // ---------- buses (stereo placement + level per music voice) ----------
  const LEV = { pulse1: .7, pulse2: .52, triangle: .78, noise: .6, aux: .52, x1: .46, x2: .38, x3: .3 };
  const PAN = { pulse1: 0, pulse2: .3, triangle: 0, noise: 0, aux: -.35, x1: -.22, x2: 0, x3: .2 };
  const buses = { ac: null };
  function bus(ac, dest, k) {
    if (buses.ac !== ac) { for (const x in buses) delete buses[x]; buses.ac = ac; }
    if (!buses[k]) { const g = ac.createGain(); g.gain.value = LEV[k] || .2; const p = ac.createStereoPanner(); p.pan.value = PAN[k] || 0; g.connect(p); p.connect(dest); buses[k] = g; }
    return buses[k];
  }
  let nbuf = null; const noiseBuf = ac => nbuf && nbuf.ac === ac ? nbuf.b : (nbuf = { ac, b: (() => { const b = ac.createBuffer(1, SR, SR), d = b.getChannelData(0); for (let i = 0; i < SR; i++) d[i] = rnd() * 2 - 1; return b; })() }).b;

  // ---------- playback ----------
  function note(ac, dest, ch, t, dur, name, midi, vol, op) {
    const v = V[name]; if (!v) return false;
    const smp = sample(name, midi), buf = buffer(ac, smp), out = bus(ac, dest, ch), f = mhz(midi), rate = f / smp.f, env = v.env;
    const pk = Math.max(.0002, vol * (v.vol || 1)), hold = t + dur, rel = v.ring ? env.r : env.r;
    const g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(pk, t + Math.min(env.a, dur));
    let lvl = pk; if (env.d > 0) { const dEnd = Math.min(t + env.a + env.d, hold), sus = pk * env.s; lvl = Math.max(.0001, pk - (pk - sus) * ((dEnd - (t + env.a)) / env.d)); if (dEnd > t + env.a) g.gain.linearRampToValueAtTime(lvl, dEnd); }
    g.gain.setValueAtTime(lvl, hold); g.gain.linearRampToValueAtTime(.0001, hold + rel);
    let head = g;
    if (v.fl) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = .4; const fc = Math.min(14000, Math.max(900, f * v.fl)); fl.frequency.setValueAtTime(fc * .3, t); fl.frequency.linearRampToValueAtTime(fc, t + (v.fa || .05)); fl.connect(g); head = fl; }
    g.connect(out);
    const end = hold + rel + .05, srcs = [], lfo = v.vib ? ac.createOscillator() : null; let lg = null;
    if (lfo) { lg = ac.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + v.vib.delay); lg.gain.linearRampToValueAtTime(v.vib.depth, t + v.vib.delay + .15); lfo.frequency.value = v.vib.rate; lfo.connect(lg); lfo.start(t); lfo.stop(end); }
    const mk = (det, pan) => {
      const s = ac.createBufferSource(); s.buffer = buf; s.loop = smp.loop; s.detune.value = det;
      const r0 = v.bend ? rate * Math.pow(2, v.bend.from / 12) : rate;
      s.playbackRate.setValueAtTime(r0, t); if (v.bend) s.playbackRate.exponentialRampToValueAtTime(rate, t + v.bend.time);
      if (op && op.slide) { const r2 = mhz(op.slideMidi != null ? op.slideMidi : midi) / smp.f; s.playbackRate.setValueAtTime(rate, t); s.playbackRate.exponentialRampToValueAtTime(r2, hold); }
      if (lg) lg.connect(s.detune);
      if (pan) { const p = ac.createStereoPanner(); p.pan.value = pan; s.connect(p); p.connect(head); } else s.connect(head);
      s.start(t); s.stop(end); srcs.push(s); return s;
    };
    if (v.ch) { mk(-v.ch, -.4); mk(v.ch, .4); } else mk(0, 0);
    if (v.breath) { const n = ac.createBufferSource(); n.buffer = noiseBuf(ac); const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = .8; const ng = ac.createGain(); ng.gain.setValueAtTime(.0001, t); ng.gain.linearRampToValueAtTime(pk * .16, t + .03); ng.gain.exponentialRampToValueAtTime(.0005, t + .3); n.connect(bp); bp.connect(ng); ng.connect(out); n.start(t, rnd()); n.stop(t + .32); n.onended = () => { try { ng.disconnect(); } catch (e) { } }; }
    srcs[0].onended = () => { try { g.disconnect(); if (lg) lg.disconnect(); } catch (e) { } };
    return true;
  }
  function drum(ac, dest, t, name, vol) {
    const K = kit(), d = K[name]; if (!d) return false;
    let b = kbuf[name]; if (!b || kbuf.ac !== ac) { if (kbuf.ac !== ac) { for (const x in kbuf) delete kbuf[x]; kbuf.ac = ac; } b = kbuf[name] = ac.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); }
    const out = bus(ac, dest, 'noise'), s = ac.createBufferSource(); s.buffer = b; const g = ac.createGain(); g.gain.value = (KVOL[name] || .7) * vol; s.connect(g);
    if (KPAN[name]) { const p = ac.createStereoPanner(); p.pan.value = KPAN[name]; g.connect(p); p.connect(out); } else g.connect(out);
    s.start(t); s.onended = () => { try { g.disconnect(); } catch (e) { } }; return true;
  }

  // ---------- automatic orchestration: three extra voices derived from the song's own notes ----------
  const PADS = { warm_pad: 1, murk_pad: 1, soft_organ: 1 };
  function orchestrate(s, nameOf) {
    const lead = s.ch.pulse1; if (!lead) return {};
    const bars = lead.bars.length, L = s.L, hasPad = s.ch.pulse2 && PADS[nameOf(s.ch.pulse2.inst)];
    const x1 = [], x2 = [], x3 = [];
    for (let b = 0; b < bars; b++) {
      const sb = [], cb = [];
      for (const e of lead.bars[b] || []) { if (e.du >= 3 && e.n - 12 >= 36) sb.push({ st: e.st, du: e.du, n: e.n - 12, op: {} }); if (e.du >= 8) cb.push({ st: e.st, du: e.du, n: e.n, op: { vol: .8 } }); }
      const pb = [];
      if (!hasPad) {
        const w = {}; for (const k of ['pulse2', 'aux', 'triangle']) { const c = s.ch[k]; if (!c || c.drums) continue; for (const e of c.bars[b] || []) { const pc = ((e.n % 12) + 12) % 12; w[pc] = (w[pc] || 0) + e.du; } }
        const pcs = Object.keys(w).sort((a, c) => w[c] - w[a]).slice(0, 3).map(Number).sort((a, c) => a - c);
        for (const pc of pcs) pb.push({ st: 0, du: L, n: 60 + pc, op: { vol: .85 } });
      }
      x1.push(sb); x2.push(pb); x3.push(cb);
    }
    return { x1: { inst: null, sse: 'strings', drums: false, vol: .55, bars: x1 }, x2: { inst: null, sse: 'warm_pad', drums: false, vol: .5, bars: x2 }, x3: { inst: null, sse: 'choir', drums: false, vol: .45, bars: x3 } };
  }

  return { note, drum, orchestrate, has: n => !!V[n], voices: () => Object.keys(V).filter(k => V[k]), V };
})();
