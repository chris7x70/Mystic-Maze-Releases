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
    if (k === 'fx') return dest;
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

  // ---------- sound effects: layered, soft, slightly different every time ----------
  // layers: N noise sweep, B body (oscillator sweep), M metallic FM hit, I instrument note
  const N = (at, d, v, ty, f0, f1, q, att) => ({ L: 'N', at, d, v, ty, f0, f1: f1 || f0, q: q || .8, att: att || .003 });
  const B = (at, d, v, f0, f1, w, lp) => ({ L: 'B', at, d, v, f0, f1: f1 || f0, w: w || 'sine', lp });
  const M = (at, d, v, f, ratio, idx) => ({ L: 'M', at, d, v, f, ratio, idx });
  const I = (at, voice, notes, step, v, d) => ({ L: 'I', at, voice, notes: [].concat(notes), step: step || 0, v: v || .5, d: d || .25 });
  const mid = n => { const m = /^([A-G])(#?)(\d)$/.exec(n); return 12 * (+m[3] + 1) + { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0); };
  const FXS = {
    menu: [I(0, 'music_box', 'E6', 0, .3, .08)],
    ok: [I(0, 'music_box', ['E6', 'B6'], .06, .35, .1)],
    swing: [N(0, .16, .5, 'bandpass', 500, 2600, 1.1, .05)],
    sword_hit: [M(0, .22, .5, 1700, 2.76, 3), N(0, .07, .5, 'highpass', 3000, 3000), B(0, .07, .5, 220, 90)],
    hit: [B(0, .11, .9, 170, 60), N(0, .07, .5, 'lowpass', 1800, 400)],
    hammer: [B(0, .32, 1, 110, 38), N(0, .22, .7, 'lowpass', 900, 200), M(0, .2, .25, 700, 3.1, 2)],
    shoot: [N(0, .13, .45, 'bandpass', 2400, 700, 1.5, .01), B(0, .09, .3, 700, 250, 'triangle')],
    arrow: [N(0, .11, .4, 'bandpass', 4500, 1800, 2, .01), B(0, .05, .22, 1200, 500, 'triangle')],
    zap: [N(0, .24, .45, 'highpass', 2500, 6500), N(.05, .04, .5, 'highpass', 5000, 5000), N(.11, .04, .5, 'highpass', 5000, 5000), N(.17, .05, .4, 'highpass', 5000, 5000), B(0, .22, .3, 300, 1500, 'sawtooth', 1800)],
    fire: [N(0, .38, .55, 'bandpass', 700, 1400, .8, .08), N(.06, .05, .3, 'lowpass', 1500, 1500), N(.17, .05, .3, 'lowpass', 1800, 1800), N(.27, .05, .25, 'lowpass', 1500, 1500)],
    fireball: [B(0, .38, .5, 300, 90), N(0, .42, .6, 'bandpass', 900, 300, .7, .06)],
    ice: [I(0, 'glass_bell', ['E6', 'G#6', 'B6'], .04, .4, .3), N(0, .16, .18, 'highpass', 7000, 7000)],
    poison: [B(0, .12, .35, 200, 420, 'sine'), B(.1, .12, .3, 240, 470, 'sine'), B(.2, .14, .3, 190, 380, 'sine'), N(0, .3, .15, 'lowpass', 500, 300)],
    boom: [B(0, .75, 1.1, 90, 28), N(0, .65, .9, 'lowpass', 1400, 120), N(0, .16, .4, 'highpass', 1000, 1000)],
    block: [M(0, .16, .5, 1400, 3.1, 2), B(0, .06, .5, 260, 120)],
    perfect_block: [M(0, .3, .35, 2093, 2, 1.2), I(0, 'glass_bell', ['E6', 'B6', 'E7'], .05, .45, .3)],
    guard_break: [M(0, .35, .5, 600, 2.76, 2.5), N(0, .32, .6, 'lowpass', 2500, 300), I(.05, 'glass_bell', ['G5', 'E5', 'C5'], .08, .3, .3)],
    stone: [I(0, 'crystal_bell', ['E5', 'B5', 'E6'], .07, .5, .3)],
    stone2: [I(0, 'crystal_bell', ['E5', 'B5', 'E6', 'G#6', 'B6'], .06, .5, .3)],
    stone_fall: [I(0, 'crystal_bell', ['B6', 'G6', 'E6', 'B5', 'E6'], .08, .4, .3)],
    stone_loss: [I(0, 'glass_bell', ['B5', 'F5', 'B4'], .08, .5, .4), N(0, .14, .25, 'highpass', 3000, 3000)],
    awaken: [I(0, 'choir', ['C4', 'G4', 'C5'], .14, .55, .9), I(.3, 'strings', ['E5', 'G5', 'C6'], .1, .45, .8), B(0, .9, .8, 65, 130), N(0, .7, .45, 'lowpass', 400, 1800, .8, .3)],
    ult_charge: [N(0, .55, .4, 'bandpass', 300, 3000, 1.5, .4), B(0, .55, .3, 110, 880)],
    ult: [B(0, .75, 1, 120, 34), N(0, .75, .9, 'lowpass', 1800, 150), I(0, 'glass_bell', ['C6', 'C5', 'G5', 'C4'], .06, .45, .5), I(.05, 'choir', ['C4', 'G4'], .1, .45, .8)],
    aw_warn: [I(0, 'glass_bell', 'A5', 0, .5, .2)],
    aw_end: [I(0, 'harp_pluck', ['G5', 'E5', 'C5', 'G4'], .08, .5, .3)],
    nomana: [B(0, .2, .4, 180, 110, 'triangle'), N(0, .12, .25, 'lowpass', 400, 300)],
    charge_n: [N(0, .28, .3, 'bandpass', 400, 1400, 1.2, .2)],
    charge_n_full: [I(0, 'glass_bell', ['C6', 'G6'], .06, .45, .25)],
    charge_s: [I(0, 'harp_pluck', ['C5', 'E5', 'G5', 'C6', 'E6'], .05, .4, .25)],
    charge_s_full: [I(0, 'glass_bell', ['C6', 'E6', 'G6'], .07, .5, .3)],
    hurt: [B(0, .2, .8, 200, 70), N(0, .13, .5, 'lowpass', 1200, 300), B(0, .16, .25, 330, 180, 'triangle')],
    die: [I(0, 'strings', ['G4', 'F4', 'D#4', 'D4', 'A#3', 'G3', 'D3'], .1, .5, .35), B(0, .6, .5, 200, 50), N(.1, .5, .25, 'lowpass', 900, 200)],
    spike: [N(0, .09, .6, 'highpass', 2000, 5000), B(0, .06, .4, 160, 110)],
    spike_warn: [B(0, .05, .3, 330, 330, 'triangle'), B(.09, .05, .3, 330, 330, 'triangle')],
    gate: [N(0, .32, .5, 'lowpass', 800, 300, .8, .05), B(0, .32, .6, 90, 60, 'triangle')],
    wall_move: [N(0, .5, .4, 'lowpass', 500, 250, .8, .1), B(0, .5, .4, 70, 55)],
    wall_break: [N(0, .12, .6, 'lowpass', 1500, 600), N(.1, .14, .5, 'lowpass', 900, 400), N(.22, .18, .4, 'lowpass', 500, 200), B(0, .3, .5, 120, 45)],
    collapse: [B(0, .65, .7, 160, 35), N(0, .55, .5, 'lowpass', 700, 100)],
    pit: [B(0, .5, .45, 900, 90), N(0, .3, .15, 'bandpass', 600, 200)],
    door: [B(0, .16, .6, 120, 70), N(0, .22, .4, 'lowpass', 600, 300), I(.05, 'harp_pluck', ['G3', 'E3', 'C3'], .09, .4, .4)],
    locked: [B(0, .08, .5, 200, 180, 'triangle'), B(.1, .1, .5, 150, 130, 'triangle'), N(0, .03, .3, 'highpass', 3000, 3000)],
    unlock: [M(0, .16, .45, 2400, 2.9, 2), I(.06, 'harp_pluck', ['C6', 'G6'], .06, .45, .3)],
    key: [I(0, 'harp_pluck', ['C6', 'E6', 'G6', 'C7'], .05, .45, .3)],
    gold: [I(0, 'glass_bell', ['B5', 'E6'], .05, .38, .2)],
    gem: [I(0, 'crystal_bell', ['G6', 'C7'], .05, .4, .25)],
    pick: [I(0, 'harp_pluck', ['C5', 'G5'], .05, .5, .2), N(0, .03, .2, 'highpass', 3000, 3000)],
    heart: [I(0, 'harp_pluck', ['C5', 'G5'], .09, .5, .35), I(0, 'warm_pad', 'C4', 0, .3, .3)],
    chest: [N(0, .16, .3, 'bandpass', 300, 700, 3, .04), I(.12, 'harp_pluck', ['C5', 'E5', 'G5', 'C6', 'E6'], .07, .45, .35)],
    secret: [I(0, 'glass_bell', ['E5', 'G#5', 'B5', 'E6'], .11, .45, .5), I(0, 'strings', 'E4', 0, .35, .8)],
    warn: [B(0, .13, .45, 420, 420, 'triangle'), B(.16, .13, .45, 420, 420, 'triangle')],
    alarm: [I(0, 'dark_lead', ['A4', 'E4', 'A4', 'E4'], .13, .5, .12)],
    timer: [I(0, 'music_box', ['A5', 'A5'], .12, .4, .08)],
    monster_spawn: [B(0, .35, .5, 100, 70), N(0, .3, .3, 'lowpass', 500, 200, .8, .08)],
    water: [B(0, .08, .25, 500, 900), B(.07, .07, .2, 650, 1100)],
    coffin: [N(0, .42, .4, 'bandpass', 200, 500, 2, .1), B(0, .42, .4, 110, 160, 'triangle')],
    drop_warn: [I(0, 'glass_bell', ['C5', 'E5', 'G5'], .14, .5, .3)],
    drop: [B(0, .42, .5, 1000, 400)],
    drop_land: [B(0, .32, .9, 120, 40), N(0, .3, .8, 'lowpass', 900, 150)],
    win: [I(0, 'harp_pluck', ['C5', 'E5', 'G5', 'C6', 'G5', 'C6'], .13, .5, .4), I(0, 'victory_brass', ['C5', 'E5', 'G5', 'C6'], .13, .3, .2), I(.5, 'strings', ['C4', 'G4'], .1, .4, .8)],
    mon_bat: [N(0, .08, .3, 'bandpass', 4000, 6500, 3), N(.08, .08, .3, 'bandpass', 6000, 4200, 3)],
    mon_skeleton: [N(0, .04, .5, 'bandpass', 2500, 2500, 4), N(.06, .04, .5, 'bandpass', 2900, 2900, 4), N(.12, .04, .5, 'bandpass', 2500, 2500, 4)],
    mon_wolf: [B(0, .28, .35, 140, 90, 'sawtooth', 600), N(0, .22, .25, 'lowpass', 400, 250)],
    mon_ghost: [B(0, .32, .25, 500, 1000, 'sine'), B(.3, .3, .25, 1000, 600, 'sine'), I(0, 'choir', 'A4', 0, .25, .5)],
    mon_dragon: [B(0, .55, .5, 110, 55, 'sawtooth', 500), N(0, .55, .5, 'lowpass', 600, 200)],
    mon_blob: [B(0, .06, .3, 262), B(.05, .06, .3, 330), B(.1, .06, .3, 294), B(.15, .07, .3, 392)],
    mon_default: [B(0, .15, .4, 200, 120, 'triangle')]
  };
  FXS.lightning = FXS.zap;
  const TRIM = { swing: 3, charge_n: 3, mon_bat: 2.5, mon_skeleton: 2.5, boom: .6, ult: .6, stone2: .65, secret: .75, stone: .85, hammer: .85, stone_fall: .8, stone_loss: .8, sword_hit: .85, charge_s_full: .85, drop_warn: .85, drop_land: .85, lightning: .9, zap: .9, perfect_block: .9 };
  function fx(ac, dest, name, t) {
    const L = FXS[name]; if (!L) return false; let end = t;
    const out = ac.createGain(); out.gain.value = .8 * (TRIM[name] || 1); out.connect(dest);
    const rv = 1 + (rnd() - .5) * .12;                // every hit a little different
    for (const l of L) {
      const T = t + l.at;
      if (l.L === 'N') {
        const s = ac.createBufferSource(); s.buffer = noiseBuf(ac); s.loop = true; const f = ac.createBiquadFilter(); f.type = l.ty; f.Q.value = l.q;
        f.frequency.setValueAtTime(l.f0 * rv, T); if (l.f1 !== l.f0) f.frequency.exponentialRampToValueAtTime(Math.max(40, l.f1 * rv), T + l.d);
        const g = ac.createGain(); g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(l.v, T + Math.min(l.att, l.d * .5)); g.gain.exponentialRampToValueAtTime(.0005, T + l.d);
        s.connect(f); f.connect(g); g.connect(out); s.start(T, rnd()); s.stop(T + l.d + .03); end = Math.max(end, T + l.d);
      } else if (l.L === 'B') {
        const o = ac.createOscillator(); o.type = l.w; o.frequency.setValueAtTime(l.f0 * rv, T); if (l.f1 !== l.f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, l.f1 * rv), T + l.d);
        const g = ac.createGain(); g.gain.setValueAtTime(l.v, T); g.gain.exponentialRampToValueAtTime(.0005, T + l.d); let h = o;
        if (l.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = l.lp; o.connect(f); h = f; }
        h.connect(g); g.connect(out); o.start(T); o.stop(T + l.d + .03); end = Math.max(end, T + l.d);
      } else if (l.L === 'M') {
        const c = ac.createOscillator(), m = ac.createOscillator(), mg = ac.createGain(), g = ac.createGain(), f = l.f * rv;
        c.frequency.value = f; m.frequency.value = f * l.ratio; mg.gain.setValueAtTime(f * l.idx, T); mg.gain.exponentialRampToValueAtTime(1, T + l.d); m.connect(mg); mg.connect(c.frequency);
        g.gain.setValueAtTime(l.v, T); g.gain.exponentialRampToValueAtTime(.0005, T + l.d); c.connect(g); g.connect(out); c.start(T); m.start(T); c.stop(T + l.d + .03); m.stop(T + l.d + .03); end = Math.max(end, T + l.d);
      } else if (l.L === 'I') {
        l.notes.forEach((n, i) => { const tt = T + i * l.step; note(ac, out, 'fx', tt, l.d, l.voice, mid(n), l.v, null); end = Math.max(end, tt + l.d + .4); });
      }
    }
    return end;
  }

  return { note, drum, fx, fxHas: n => !!FXS[n], orchestrate, has: n => !!V[n], voices: () => Object.keys(V).filter(k => V[k]), V };
})();
