// ============================================================================
// MYSTIC SOUND ENGINE (MSE-01) - a small virtual 8-bit sound chip. No recordings: every sound is synthesized
// from notes + instrument definitions on the Web Audio clock.
//   channels : pulse1, pulse2 (variable duty), triangle, noise (drum kit), aux (pulse or triangle instrument)
//   sfx      : two dedicated effect voice groups (A = combat/magic, B = environment/interface)
//   music    : Mystic Music Sequence (MMS) songs, validated, lookahead-scheduled, bar-quantized adaptive switching
// ============================================================================
const MSE = (() => {
  const SETKEY = 'mm_audio';
  const S = Object.assign({ master: .8, music: .65, sfx: .85, amb: .3, chip: 'enhanced', dynamic: true, mood: 'decaf', mix: 'super', fxset: 'c' }, (() => { try { return JSON.parse(localStorage.getItem(SETKEY) || '{}'); } catch (e) { return {}; } })());
  const save = () => { try { localStorage.setItem(SETKEY, JSON.stringify(S)); } catch (e) { } };
  // 9.84, the house sound: Decaf music, the Super engine, Magic effects. Everyone is moved onto it once; volumes and later choices stay
  if (S.house !== 1) { Object.assign(S, { mood: 'decaf', mix: 'super', fxset: 'c', house: 1 }); save(); }

  // ---------- notes ----------
  const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const NOTE_RE = /^([A-G])(#?)([0-8])$/;
  const midiOf = n => { const m = NOTE_RE.exec(n); return m ? 12 * (+m[3] + 1) + NAMES[m[1]] + (m[2] ? 1 : 0) : null; };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const RANGE = { pulse: [midiOf('C3'), midiOf('B7')], triangle: [midiOf('C1'), midiOf('B5')] };

  // ---------- instrument bank (the single shared bank; see INSTRUMENT_BANK.json) ----------
  const INST = {
    royal_lead: { n: 1, type: 'pulse', duty: .5, env: { a: .004, d: .10, s: .7, r: .07 }, vib: { rate: 5.5, depth: 14, delay: .16 }, vol: .9 },
    dark_lead: { n: 2, type: 'pulse', duty: .25, env: { a: .004, d: .09, s: .62, r: .06 }, vib: { rate: 5, depth: 9, delay: .2 }, vol: .9 },
    crystal_bell: { n: 3, type: 'pulse', duty: .125, env: { a: .002, d: .38, s: 0, r: .12 }, vol: .8 },
    hollow_organ: { n: 4, type: 'pulse', duty: .5, env: { a: .012, d: .03, s: .8, r: .05 }, vol: .5 },
    arcane_pluck: { n: 5, type: 'pulse', duty: .25, env: { a: .002, d: .13, s: 0, r: .04 }, vol: .75 },
    triangle_bass: { n: 6, type: 'triangle', env: { a: .003, d: 0, s: 1, r: .03 }, vol: 1 },
    dungeon_bass: { n: 7, type: 'triangle', env: { a: .002, d: .16, s: .25, r: .03 }, vol: 1 },
    battle_snare: { n: 8, type: 'noise', vol: .9 },
    war_drum: { n: 9, type: 'noise', vol: 1 },
    metallic_hat: { n: 10, type: 'noise', vol: .55 },
    ghost_voice: { n: 11, type: 'pulse', duty: .5, env: { a: .09, d: .1, s: .7, r: .15 }, vib: { rate: 6, depth: 28, delay: .08 }, vol: .6 },
    victory_brass: { n: 12, type: 'pulse', duty: .5, env: { a: .008, d: .12, s: .8, r: .08 }, pitch: { from: -2, time: .06 }, vol: .85 },
    // the Decaf bank: soft attacks, long tails, quiet. Used by the slower arrangements
    soft_organ: { n: 13, type: 'pulse', duty: .5, env: { a: .07, d: .12, s: .7, r: .4 }, vib: { rate: 4.5, depth: 8, delay: .35 }, vol: .55 },
    glass_bell: { n: 14, type: 'pulse', duty: .125, env: { a: .002, d: .95, s: 0, r: .35 }, vol: .7 },
    harp_pluck: { n: 15, type: 'pulse', duty: .25, env: { a: .002, d: .5, s: 0, r: .25 }, vol: .8 },
    flute_breath: { n: 16, type: 'pulse', duty: .5, env: { a: .14, d: .12, s: .65, r: .35 }, vib: { rate: 4.2, depth: 11, delay: .3 }, vol: .5 },
    music_box: { n: 17, type: 'pulse', duty: .125, env: { a: .001, d: .35, s: 0, r: .15 }, vol: .7 },
    harpsichord: { n: 18, type: 'pulse', duty: .25, env: { a: .001, d: .25, s: .08, r: .12 }, vol: .75 },
    murk_pad: { n: 19, type: 'pulse', duty: .5, env: { a: .3, d: .2, s: .6, r: .6 }, vib: { rate: 3, depth: 14, delay: .4 }, vol: .45 },
    warm_pad: { n: 20, type: 'pulse', duty: .5, env: { a: .25, d: .1, s: .75, r: .6 }, vol: .38 },
    drone_bass: { n: 21, type: 'triangle', env: { a: .18, d: 0, s: 1, r: .5 }, vol: .95 }
  };
  const NOISE_INST = { battle_snare: 1, war_drum: 1, metallic_hat: 1, battle_drums: 1, drumkit: 1 };
  // drum hits for the noise channel: filter + optional pitched thump
  const DRUM = {
    KCK: { f: ['lowpass', 220], d: .13, v: 1, tone: [130, 42, .09] },
    SNR: { f: ['bandpass', 1900, 0.7], d: .14, v: .8, tone: [200, 150, .05] },
    HAT: { f: ['highpass', 7500], d: .04, v: .5, short: 1 },
    OHT: { f: ['highpass', 6500], d: .17, v: .5, short: 1 },
    TOM: { f: ['lowpass', 500], d: .13, v: .8, tone: [170, 80, .12] },
    CRS: { f: ['highpass', 3200], d: .55, v: .6 }
  };

  // ---------- audio graph ----------
  let ac = null, master, musicBus, sfxBus, ambBus, comp, noiseLong, noiseShort, ana, musicIn, duck, mixLP, mixPk, revSend, revRet, revHP, mixAir, sfxLP; let duckUntil = 0, duckDepth = 1; const chBus = {};
  function ctx() {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return null; }
      master = ac.createGain(); comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 6; comp.attack.value = .003; comp.release.value = .15;
      musicBus = ac.createGain(); sfxBus = ac.createGain(); ambBus = ac.createGain();
      // soft mix: music -> duck -> treble roll-off -> mid dip (room for effects) -> bus, plus a dark reverb send; effects get a gentle top roll-off
      musicIn = ac.createGain(); duck = ac.createGain(); mixLP = ac.createBiquadFilter(); mixPk = ac.createBiquadFilter(); sfxLP = ac.createBiquadFilter();
      mixLP.type = 'lowpass'; mixLP.Q.value = .5; mixPk.type = 'peaking'; mixPk.frequency.value = 2800; mixAir = ac.createBiquadFilter(); mixAir.type = 'highshelf'; mixAir.frequency.value = 2400; mixAir.gain.value = 0; mixPk.Q.value = .9; sfxLP.type = 'lowpass'; sfxLP.Q.value = .5;
      musicIn.connect(duck); duck.connect(mixLP); mixLP.connect(mixPk); mixPk.connect(mixAir); mixAir.connect(musicBus);
      revHP = ac.createBiquadFilter(); revHP.type = 'highpass'; revHP.frequency.value = 380; revSend = ac.createGain(); revRet = ac.createGain(); const conv = ac.createConvolver();
      { const n = Math.floor(ac.sampleRate * 1.7), ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const x = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.5 - .4 * x); d[i] = lp * Math.pow(1 - x, 2.6) * (i < ac.sampleRate * .018 ? i / (ac.sampleRate * .018) : 1) * 2.2; } } conv.buffer = ir; }
      mixPk.connect(revHP); revHP.connect(revSend); revSend.connect(conv); conv.connect(revRet); revRet.connect(musicBus);
      musicBus.connect(master); sfxBus.connect(sfxLP); sfxLP.connect(master); ambBus.connect(master); master.connect(comp); comp.connect(ac.destination); ana = ac.createAnalyser(); ana.fftSize = 256; ana.smoothingTimeConstant = .72; comp.connect(ana);
      const lev = { pulse1: .26, pulse2: .2, triangle: .34, noise: .24, aux: .2 };
      for (const k in lev) { chBus[k] = ac.createGain(); chBus[k].gain.value = lev[k]; chBus[k].connect(musicIn); }
      // noise sources: long (white) and short (periodic, metallic)
      const mk = (n, per) => { const b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); if (per) { let s = 1; const seq = []; for (let i = 0; i < 93; i++) { const bit = (s ^ (s >> 6)) & 1; s = (s >> 1) | (bit << 14); seq.push(s & 1 ? 1 : -1); } for (let i = 0; i < n; i++) d[i] = seq[i % 93]; } else for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return b; };
      noiseLong = mk(ac.sampleRate * 2, 0); noiseShort = mk(ac.sampleRate, 1);
      applyVol();
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function applyMix() { const t = ac.currentTime, soft = S.mix !== 'classic', sup = S.mix === 'super' && typeof SSE !== 'undefined', dc = S.mood === 'decaf', adv = S.mood === 'adventure'; mixLP.frequency.setTargetAtTime(sup ? (dc ? 9500 : 13500) : soft ? (dc ? 4600 : 5800) : 22000, t, .05); mixAir.gain.setTargetAtTime(sup ? 4.5 : 0, t, .05); mixPk.gain.setTargetAtTime(sup ? 0 : soft ? -3.5 : 0, t, .05); revHP.frequency.setTargetAtTime(sup ? (dc ? 190 : 300) : 380, t, .05); if (sup) SSE.load(); if (soft && typeof GSX !== 'undefined') GSX.warm(ac); sfxLP.frequency.setTargetAtTime(soft ? (typeof GSX !== 'undefined' ? 15000 : 9000) : 22000, t, .05); revSend.gain.setTargetAtTime(sup ? (dc ? .5 : adv ? .17 : .2) : soft ? (dc ? .55 : .36) : 0, t, .05); revRet.gain.setTargetAtTime(soft ? 1 : 0, t, .05); musicIn.gain.setTargetAtTime(sup ? (dc ? .8 : .68) : soft ? .8 : 1, t, .05); }
  function applyVol() { if (!ac) return; applyMix(); const t = ac.currentTime; master.gain.setTargetAtTime(S.master, t, .02); musicBus.gain.setTargetAtTime(S.music, t, .02); sfxBus.gain.setTargetAtTime(S.sfx, t, .02); ambBus.gain.setTargetAtTime(S.amb, t, .02); }
  const waves = {};
  function pulseWave(duty) { // band-limited pulse via Fourier series
    const k = String(duty); if (waves[k]) return waves[k];
    const N = 48, re = new Float32Array(N), im = new Float32Array(N);
    for (let n = 1; n < N; n++) { re[n] = (2 / (n * Math.PI)) * Math.sin(2 * Math.PI * n * duty); im[n] = (2 / (n * Math.PI)) * (1 - Math.cos(2 * Math.PI * n * duty)); }
    return waves[k] = ac.createPeriodicWave(re, im);
  }

  // ---------- voices ----------
  // plays one tonal note; returns {stop}
  function tone(dest, t, dur, o) {
    const osc = ac.createOscillator(), g = ac.createGain(), env = o.env || { a: .003, d: 0, s: 1, r: .03 };
    if (o.wave === 'triangle') osc.type = 'triangle'; else if (o.wave === 'saw') osc.type = 'sawtooth'; else osc.setPeriodicWave(pulseWave(o.duty || .5));
    const f = hz(o.midi), pk = Math.max(.0002, (o.vol == null ? 1 : o.vol));
    // pitch handling: arpeggio, slide, pitch envelope
    osc.frequency.setValueAtTime(f, t);
    if (o.pitch) { osc.frequency.setValueAtTime(f * Math.pow(2, o.pitch.from / 12), t); osc.frequency.exponentialRampToValueAtTime(f, t + o.pitch.time); }
    if (o.arp && o.arp.length > 1) { const st = o.arpStep || .035; for (let i = 0, x = 0; x < dur; i++, x += st) osc.frequency.setValueAtTime(f * Math.pow(2, o.arp[i % o.arp.length] / 12), t + x); }
    if (o.slideTo != null) { osc.frequency.setValueAtTime(f, t); osc.frequency.exponentialRampToValueAtTime(Math.max(20, hz(o.slideTo)), t + dur); }
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + dur);
    let lfo = null;
    if (o.vib) { lfo = ac.createOscillator(); const lg = ac.createGain(); lfo.frequency.value = o.vib.rate; lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + o.vib.delay); lg.gain.linearRampToValueAtTime(o.vib.depth, t + o.vib.delay + .12); lfo.connect(lg); lg.connect(osc.detune); lfo.start(t); lfo.stop(t + dur + env.r + .05); }
    const a = Math.min(env.a, dur), sus = pk * env.s, hold = t + dur;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + a);
    let lvl = pk;
    if (env.d > 0) { const dEnd = Math.min(t + a + env.d, hold); lvl = Math.max(.0001, pk - (pk - sus) * ((dEnd - (t + a)) / env.d)); if (dEnd > t + a) g.gain.linearRampToValueAtTime(lvl, dEnd); }
    g.gain.setValueAtTime(lvl, hold); g.gain.linearRampToValueAtTime(.0001, hold + env.r);
    osc.connect(g); g.connect(dest); osc.start(t); const end = hold + env.r + .02; osc.stop(end);
    osc.onended = () => { try { g.disconnect(); if (lfo) lfo.disconnect(); } catch (e) { } };
    return { end };
  }
  function drum(dest, t, name, vol) {
    const D = DRUM[name]; if (!D) return;
    const src = ac.createBufferSource(); src.buffer = D.short ? noiseShort : noiseLong; src.loop = true; src.playbackRate.value = 1;
    const f = ac.createBiquadFilter(); f.type = D.f[0]; f.frequency.value = D.f[1]; if (D.f[2]) f.Q.value = D.f[2];
    const g = ac.createGain(); g.gain.setValueAtTime(D.v * vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + D.d);
    src.connect(f); f.connect(g); g.connect(dest); src.start(t, Math.random()); src.stop(t + D.d + .02);
    src.onended = () => { try { g.disconnect(); } catch (e) { } };
    if (D.tone) { const o = ac.createOscillator(), og = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(D.tone[0], t); o.frequency.exponentialRampToValueAtTime(D.tone[1], t + D.tone[2]); og.gain.setValueAtTime(.9 * vol, t); og.gain.exponentialRampToValueAtTime(.0005, t + D.tone[2] + .03); o.connect(og); og.connect(dest); o.start(t); o.stop(t + D.tone[2] + .05); o.onended = () => { try { og.disconnect(); } catch (e) { } }; }
  }

  // ---------- Mystic Music Sequence: validator + compiler ----------
  const CHANNELS = ['pulse1', 'pulse2', 'triangle', 'noise', 'aux', 'x1', 'x2', 'x3'];
  // x1-x3 are the Super engine's orchestral voices (ignored by the chip engine). Instruments are Super-engine voice names; an event may carry chord: [semitones above]
  const XINST = ['strings', 'warm_pad', 'murk_pad', 'choir', 'ghost_voice', 'flute_breath', 'harp_pluck', 'glass_bell', 'music_box', 'crystal_bell', 'soft_organ', 'hollow_organ', 'royal_lead', 'dark_lead', 'victory_brass', 'arcane_pluck'];
  function validate(song) {
    const E = []; const err = m => E.push(m);
    if (!song || typeof song !== 'object') return ['song must be an object'];
    if (song.format !== 'MMS') err('format must be "MMS"'); if (song.version !== 1) err('version must be 1');
    if (!/^[a-z0-9_]{2,40}$/.test(song.id || '')) err('id must match [a-z0-9_]{2,40}');
    if (!(song.bpm >= 40 && song.bpm <= 240)) err('bpm must be 40..240');
    const spb = song.stepsPerBeat || 4, bpb = song.beatsPerBar || 4; if (![2, 4, 8].includes(spb)) err('stepsPerBeat must be 2, 4 or 8'); if (!(bpb >= 2 && bpb <= 8)) err('beatsPerBar must be 2..8');
    const L = spb * bpb; if (!song.channels || typeof song.channels !== 'object') { err('channels missing'); return E; } if (!song.patterns) { err('patterns missing'); return E; }
    let bars = -1;
    for (const ch in song.channels) {
      if (!CHANNELS.includes(ch)) { err('unknown channel ' + ch); continue; }
      const c = song.channels[ch], isX = ch[0] === 'x', inst = isX ? { type: 'pulse' } : INST[c.instrument]; const isDrum = ch === 'noise';
      if (c.super !== undefined && !(typeof c.super === 'string' || Array.isArray(c.super) && c.super.every(x => Array.isArray(x) && Number.isInteger(x[0]) && typeof x[1] === 'string'))) err(ch + ': super must be an instrument name or [[bar, name], ...]');
      if (isX) { if (!XINST.includes(c.instrument)) err(ch + ': unknown super voice ' + c.instrument); }
      else if (isDrum) { if (!NOISE_INST[c.instrument]) err(ch + ': instrument must be a noise instrument (battle_drums/drumkit/battle_snare/war_drum/metallic_hat)'); }
      else if (!inst) err(ch + ': unknown instrument ' + c.instrument);
      else if (inst.type === 'noise') err(ch + ': noise instrument on a tonal channel');
      else if (ch !== 'aux' && ((ch === 'triangle') !== (inst.type === 'triangle'))) err(ch + ': instrument type ' + inst.type + ' not allowed on this channel');
      if (!Array.isArray(c.order) || !c.order.length) { err(ch + ': order must be a non-empty array'); continue; }
      if (bars < 0) bars = c.order.length; else if (c.order.length !== bars) err(ch + ': order length ' + c.order.length + ' differs from other channels (' + bars + ')');
      const pats = song.patterns[ch] || {};
      for (const pn of new Set(c.order)) {
        const p = pats[pn]; if (!Array.isArray(p)) { err(ch + ': pattern "' + pn + '" not defined'); continue; }
        let prevEnd = 0;
        p.forEach((ev, i) => {
          const w = ch + '/' + pn + '[' + i + ']';
          if (!Array.isArray(ev) || ev.length < 3) return err(w + ': event must be [step, note, duration, opts?]');
          const [st, nt, du, op] = ev;
          if (!Number.isInteger(st) || st < 0 || st >= L) return err(w + ': step out of range 0..' + (L - 1));
          if (!Number.isInteger(du) || du < 1) return err(w + ': duration must be an integer >= 1');
          if (st + du > L) err(w + ': crosses the bar line (step+duration=' + (st + du) + ' > ' + L + ')');
          if (st < prevEnd) err(w + ': overlaps previous event on the same channel');
          prevEnd = st + du;
          if (isDrum) { if (!DRUM[nt]) err(w + ': unknown drum "' + nt + '" (KCK SNR HAT OHT TOM CRS)'); }
          else { const m = midiOf(nt); const tri = ch === 'triangle' || (inst && inst.type === 'triangle'); const r = isX ? [36, 107] : tri ? RANGE.triangle : RANGE.pulse; if (m == null) err(w + ': bad note "' + nt + '"'); else if (m < r[0] || m > r[1]) err(w + ': note ' + nt + ' outside range for ' + ch); }
          if (op !== undefined) { if (typeof op !== 'object' || Array.isArray(op)) err(w + ': opts must be an object'); else for (const k in op) { if (!['vol', 'slide', 'arp', 'chord'].includes(k)) err(w + ': unknown option ' + k); } if (op && op.slide && midiOf(op.slide) == null) err(w + ': bad slide note'); if (op && op.vol != null && !(op.vol >= 0 && op.vol <= 1)) err(w + ': vol 0..1'); if (op && op.chord && !(isX && Array.isArray(op.chord) && op.chord.length <= 3 && op.chord.every(x => Number.isInteger(x) && x >= 1 && x <= 24))) err(w + ': chord must be up to 3 semitone offsets, on x voices only'); if (op && op.arp && !(Array.isArray(op.arp) && op.arp.every(x => Number.isInteger(x) && x >= -24 && x <= 24))) err(w + ': arp must be semitone ints'); }
        });
      }
    }
    if (bars < 1) err('no channels with patterns'); else {
      const ls = song.loopStartBar == null ? 0 : song.loopStartBar, le = song.loopEndBar == null ? bars : song.loopEndBar;
      if (!Number.isInteger(ls) || !Number.isInteger(le) || ls < 0 || le > bars || ls >= le) err('loop bounds invalid: need 0 <= loopStartBar < loopEndBar <= ' + bars);
    }
    if (song.loop !== undefined && typeof song.loop !== 'boolean') err('loop must be boolean');
    return E;
  }
  const compiled = {}; const SONGS = {}; const INAME = new Map(); for (const k in INST) INAME.set(INST[k], k);
  // the Super engine's own instrument for a channel: one name, or a list of [from bar, name] so a melody can be handed from player to player
  const supBars = (sp, n) => { if (!sp) return null; const one = x => { const m = /^(.*?)([+-]\d+)?$/.exec(x); return { n: m[1], o: m[2] ? +m[2] : 0 }; };      // "oboe-12" = the oboe, an octave down
    if (typeof sp === 'string') return new Array(n).fill(one(sp)); sp = sp.map(x => [x[0], one(x[1])]); const o = []; let k = 0; for (let b = 0; b < n; b++) { while (k + 1 < sp.length && sp[k + 1][0] <= b) k++; o.push(sp[k][1]); } return o; };
  function compile(song) {
    const spb = song.stepsPerBeat || 4, bpb = song.beatsPerBar || 4, L = spb * bpb, bars = Object.values(song.channels)[0].order.length;
    const ch = {}, xch = {};
    for (const k in song.channels) {
      const c = song.channels[k], isX = k[0] === 'x', inst = isX ? null : INST[c.instrument] || null, drums = k === 'noise';
      if (isX) { xch[k] = { inst: null, sse: c.instrument, sup: supBars(c.super, bars), g: c.superGain || 1, drums: false, vol: c.volume == null ? 1 : c.volume, bars: c.order.map(pn => (song.patterns[k][pn] || []).map(([st, nt, du, op]) => ({ st, du, n: midiOf(nt), op: op || {} }))) }; continue; }
      ch[k] = { inst, sup: supBars(c.super, bars), g: c.superGain || 1, drums, vol: c.volume == null ? 1 : c.volume, bars: c.order.map(pn => (song.patterns[k][pn] || []).map(([st, nt, du, op]) => ({ st, du, n: drums ? nt : midiOf(nt), op: op || {} }))) };
    }
    return { id: song.id, bpm: song.bpm, L, bars, spb, loopStart: song.loopStartBar || 0, loopEnd: song.loopEndBar == null ? bars : song.loopEndBar, loop: song.loop !== false, sync: song.sync || '', ch, xch, title: song.title || song.id, state: song.state || '', resume: !!song.resume };
  }
  function register(song) { const e = validate(song); if (e.length) { console.warn('[MSE] song "' + (song && song.id) + '" rejected:\n' + e.join('\n')); return e; } SONGS[song.id] = song; compiled[song.id] = compile(song); return []; }

  // ---------- sequencer (lookahead scheduler on the audio clock) ----------
  const LOOK = .3, TICK = 40;
  const P = { song: null, bar: 0, step: 0, nextT: 0, timer: null, pending: null, voices: {}, id: null, stopT: 0, muteUntil: { pulse2: 0, noise: 0 } };
  function prep(s) {       // Super engine: echo time from the tempo, instruments decoded ahead of the first note
    if (!ac || S.mix !== 'super' || typeof SSE === 'undefined') return;
    SSE.tempo(s.bpm); if (/_dc(@|$)/.test(s.id)) SSE.space(1); else if (/_adv(@|$)/.test(s.id)) SSE.space(.35, .26, 1); else SSE.space(.4, .24);      // Decaf keeps its long tails; faster music gets a dry room so notes do not run into each other
    prepNames(s);
  }
  const prepNames = s => { const n = new Set(); for (const g of [s.ch, s.xch || {}]) for (const k in g) if (!g[k].drums) for (const x of g[k].sup || [{ n: g[k].sse || INAME.get(g[k].inst) }]) n.add(x.n); SSE.warm(ac, n, s.ch.noise && s.ch.noise.sup ? s.ch.noise.sup[0].n : 'battle'); };
  const MEM = {};
  const stepDur = s => 60 / s.bpm / s.spb;
  function start(id, opt = {}) {
    const s = compiled[id]; if (!s || !ctx()) return false;
    prep(s); P.song = s; P.id = id; P.bar = opt.bar != null ? opt.bar : 0; P.step = 0; P.nextT = Math.max(ac.currentTime + .06, opt.at || 0);
    if (opt.skipIntro && P.bar < s.loopStart) P.bar = s.loopStart;
    if (!P.timer) P.timer = setInterval(tick, TICK);
    return true;
  }
  function scheduleStep() {
    const s = P.song, t = P.nextT, sd = stepDur(s);
    const sup = S.mix === 'super' && typeof SSE !== 'undefined', chs = sup ? (s._sup || (s._sup = Object.assign({}, s.ch, s.xch && Object.keys(s.xch).length ? s.xch : SSE.orchestrate(s, i => INAME.get(i))))) : s.ch;
    for (const k in chs) {
      const c = chs[k]; const evs = c.bars[P.bar]; if (!evs) continue;
      for (const ev of evs) if (ev.st === P.step) {
        if (S.chip === 'strict' && P.muteUntil[k] > t) continue;           // strict mode: sfx steals pulse2 / noise
        if (sup) { const ov = c.vol * (c.g || 1) * (ev.op.vol == null ? 1 : ev.op.vol); if (c.drums) { if (SSE.drum(ac, musicIn, t, ev.n, ov, c.sup && c.sup[P.bar].n)) continue; } else { const su = c.sup && c.sup[P.bar], nm = su ? su.n : c.sse || INAME.get(c.inst), mi = ev.n + (su ? su.o : 0); if (SSE.has(nm)) { const dd = Math.max(.03, ev.du * sd * (nm === 'triangle_bass' || c.sse ? .98 : .94)), sl = ev.op.slide ? { slide: 1, slideMidi: midiOf(ev.op.slide) + mi - ev.n } : null; if (SSE.note(ac, musicIn, k, t, dd, nm, mi, ov, sl)) { if (ev.op.chord) for (const off of ev.op.chord) SSE.note(ac, musicIn, k, t, dd, nm, mi + off, ov * .85, sl); continue; } } } }
        const dest = chBus[k], dur = ev.du * sd;
        if (c.drums) { drum(dest, t, ev.n, c.vol * (ev.op.vol == null ? 1 : ev.op.vol)); }
        else { const i = c.inst, o = { midi: ev.n, vol: i.vol * c.vol * (ev.op.vol == null ? 1 : ev.op.vol), env: i.env, wave: i.type === 'triangle' ? 'triangle' : 'pulse', duty: i.duty, vib: i.vib, pitch: i.pitch, slideTo: ev.op.slide ? midiOf(ev.op.slide) : null, arp: ev.op.arp, arpStep: Math.min(.05, sd / 2) }; tone(dest, t, Math.max(.02, dur * (i.type === 'triangle' ? .98 : .94)), o); }
      }
    }
    P.nextT += sd; P.step++;
    if (P.step >= s.L) { P.step = 0; P.bar++; barBoundary(); }
  }
  function barBoundary() {
    const s = P.song;
    if (P.pending) { // quantized switch: next song starts exactly on this bar line
      const n = P.pending; P.pending = null; const ns = compiled[n.id];
      let bar = n.bar != null ? n.bar : 0; if (s.resume) MEM[s.id] = P.bar;
      if (n.sync !== false && ns.sync && ns.sync === s.sync) { const nl = ns.loopEnd - ns.loopStart; bar = ns.loopStart + (((P.bar - s.loopStart) % nl) + nl) % nl; } // same position in the loop
      else if (ns.resume && MEM[ns.id]) bar = Math.round(MEM[ns.id] / 8) * 8 % ns.loopEnd;      // after a fight the walking tune goes on from the phrase it had reached
      else if (n.skipIntro && bar < ns.loopStart) bar = ns.loopStart;
      prep(ns); P.song = ns; P.id = n.id; P.bar = bar; return;
    }
    if (P.bar >= s.loopEnd) { if (s.loop) P.bar = s.loopStart; else { P.song = null; P.id = null; if (MSE.onEnd) MSE.onEnd(s.id); } }
  }
  function tick() {
    if (!ac) return; if (!P.song) { if (P.pending && !P.song) { const n = P.pending; P.pending = null; start(n.id, n); } return; }
    let guard = 0; while (P.song && P.nextT < ac.currentTime + LOOK && guard++ < 64) scheduleStep();
    if (ac.currentTime > P.nextT + 1) P.nextT = ac.currentTime + .05;       // recovered from a long stall
  }

  // ---------- adaptive director ----------
  const PRI = { off: 0, results: 1, menu: 1, select: 1, hall: 1, collection: 1, suddendeath: 5, intro: 2, explore: 2, combat: 3, boss: 4, showdown: 5, escape: 5, awaken: 5.5, victory: 6, defeat: 6 };
  const MINDUR = { combat: 6, boss: 8, showdown: 10, escape: 8 };
  const ONESHOT = { victory: 1, defeat: 1, intro: 1 };
  const D = { set: 'infernal', state: 'off', since: 0, want: null };
  let SETS = {};                      // world soundtrack sets: set -> { state: songId }
  function variant(e) {
    if (typeof e === 'string') return e;
    const key = e.id + '@' + (e.tr || 0) + '/' + (e.bpm || 0) + '/' + JSON.stringify(e.inst || {});
    if (compiled[key]) return key;
    const b = compiled[e.id]; if (!b) return null;
    const v = Object.assign({}, b, { id: key, bpm: e.bpm || b.bpm, ch: {}, _sup: null });
    for (const k in b.ch) { const c = b.ch[k]; const own = e.inst && e.inst[k], inst = own ? INST[own] : c.inst; v.ch[k] = Object.assign({}, c, { inst, sup: own ? null : c.sup, bars: c.drums || !e.tr ? c.bars : c.bars.map(bar => bar.map(ev => Object.assign({}, ev, { n: ev.n + e.tr }))) }); }
    v.xch = {}; for (const k in (b.xch || {})) { const c = b.xch[k]; v.xch[k] = Object.assign({}, c, { bars: e.tr ? c.bars.map(bar => bar.map(ev => Object.assign({}, ev, { n: ev.n + e.tr }))) : c.bars }); }
    compiled[key] = v; return key;
  }
  // each mood has its own music: Decaf sets are stored as "d" + the set name, Adventure sets as "a" + the set name
  const MOOD = { decaf: 'd', adventure: 'a' };
  function songFor(state) {
    const m = MOOD[S.mood], set = (m && SETS[m + D.set]) || SETS[D.set] || SETS.default || {}, base = (m && SETS[m + 'default']) || SETS.default || {};
    const e = set[state] || base[state]; return e ? variant(e) : null;
  }
  // changing mood: the new arrangement of the same song takes over at the next bar line
  function remix() {
    if (D.state === 'off') return; const id = songFor(D.state); if (!id || !compiled[id] || P.id === id) return;
    if (!P.song) { if (ac) start(id, { skipIntro: true }); return; }
    P.pending = { id, skipIntro: D.state === 'combat' || D.state === 'boss' || D.state === 'showdown' };
  }
  function setState(state, force) {
    if (!S.dynamic && PRI[state] > 2 && !force) state = 'explore';
    if (state === D.state) return;
    const now = performance.now() / 1000;
    if (!force && D.state !== 'off') {
      if (PRI[state] < PRI[D.state] && now - D.since < (MINDUR[D.state] || 0)) return;        // keep the current tension a while
      if (D.state in ONESHOT && P.song && state !== 'results' && PRI[state] < PRI[D.state]) return;
    }
    const id = songFor(state); D.state = state; D.since = now; if (!id || !compiled[id]) return; if (P.song && P.id !== id && S.mix === 'super' && typeof SSE !== 'undefined' && ac) prepNames(compiled[id]);
    if (P.id === id) return;
    if (!ctx()) return;
    const imm = !P.song || ONESHOT[state] && false;
    if (!P.song) start(id, { skipIntro: state === 'combat' || state === 'boss' || state === 'showdown' });
    else P.pending = { id, skipIntro: state === 'combat' || state === 'boss' || state === 'showdown' };       // next bar line
  }
  function setWorld(set) { const s = SETS[set] ? set : 'default'; if (s !== D.set) for (const k in MEM) delete MEM[k]; D.set = s; }
  function stop() { P.song = null; P.id = null; P.pending = null; D.state = 'off'; }

  // ---------- sound effects ----------
  // def: { p: priority 0..4, ch: 'A'|'B', amb?:1, cd: seconds between plays, ops: [...] }
  //   op tone: { w:'p12'|'p25'|'p50'|'tri'|'saw', f:[from,to] Hz, at, d, v, vib? }   op noise: { n:1, at, d, v, f:[type,Hz], short? }
  //   op seq : { q:[Hz...], step, w, v }  (a rapid note sequence = arpeggio / jingle)
  const T = (w, f0, f1, d, v, at) => ({ w, f: [f0, f1], d, v: v || .5, at: at || 0 });
  const N = (d, v, ft, fz, at, short) => ({ n: 1, d, v: v || .5, f: [ft || 'highpass', fz || 1500], at: at || 0, short });
  const Q = (q, step, w, v, at) => ({ q, step, w: w || 'p25', v: v || .5, at: at || 0 });
  const mf = n => hz(midiOf(n));
  const FX = {
    menu: { p: 1, ch: 'B', cd: .03, ops: [T('p50', 660, 660, .05, .45)] },
    ok: { p: 1, ch: 'B', cd: .05, ops: [T('p50', 520, 520, .06, .45), T('p50', 780, 780, .09, .45, .06)] },
    swing: { p: 2, ch: 'A', cd: .04, ops: [N(.1, .5, 'bandpass', 2400), T('p12', 900, 260, .08, .12)] },
    sword_hit: { p: 3, ch: 'A', cd: .03, ops: [T('p25', 1500, 700, .05, .5), N(.05, .4, 'highpass', 3000)] },
    hit: { p: 2, ch: 'A', cd: .03, ops: [T('p50', 260, 90, .09, .55), N(.05, .3, 'lowpass', 1200)] },
    hammer: { p: 3, ch: 'A', cd: .08, ops: [T('tri', 160, 50, .16, .9), N(.14, .6, 'lowpass', 700)] },
    shoot: { p: 2, ch: 'A', cd: .04, ops: [T('p12', 1000, 320, .1, .38)] },
    arrow: { p: 2, ch: 'A', cd: .04, ops: [T('p12', 1700, 600, .09, .35), N(.06, .25, 'highpass', 5000)] },
    zap: { p: 3, ch: 'A', cd: .06, ops: [Q([1400, 700, 1500, 500, 1600, 400, 1400, 300], .022, 'saw', .35), N(.18, .3, 'highpass', 3500)] },
    lightning: { p: 3, ch: 'A', cd: .06, ops: [Q([1400, 700, 1500, 500, 1600, 400, 1400, 300], .022, 'saw', .35), N(.18, .3, 'highpass', 3500)] },
    fire: { p: 2, ch: 'A', cd: .08, ops: [N(.3, .5, 'bandpass', 900), T('p25', 320, 90, .22, .35)] },
    fireball: { p: 3, ch: 'A', cd: .08, ops: [T('p25', 700, 120, .3, .45), N(.3, .45, 'bandpass', 700)] },
    ice: { p: 2, ch: 'A', cd: .06, ops: [Q([mf('E6'), mf('G#6'), mf('B6'), mf('E7')], .035, 'p12', .4)] },
    poison: { p: 2, ch: 'A', cd: .1, ops: [Q([mf('C3'), mf('E3'), mf('C3'), mf('F3'), mf('C3')], .06, 'p50', .4), N(.25, .15, 'lowpass', 500)] },
    boom: { p: 4, ch: 'A', cd: .08, ops: [N(.42, .9, 'lowpass', 1100), T('tri', 130, 36, .4, .9)] },
    block: { p: 3, ch: 'A', cd: .04, ops: [T('p50', 1500, 1500, .035, .45), T('p50', 1100, 1100, .05, .4, .035), N(.04, .25, 'highpass', 4000)] },
    perfect_block: { p: 4, ch: 'A', cd: .1, ops: [Q([mf('E6'), mf('B6'), mf('E7')], .05, 'p12', .55)] },
    guard_break: { p: 4, ch: 'A', cd: .2, ops: [Q([mf('G5'), mf('E5'), mf('C5'), mf('G4'), mf('C4')], .06, 'p50', .55), N(.3, .5, 'lowpass', 1500)] },
    stone: { p: 4, ch: 'A', cd: .1, ops: [Q([mf('E5'), mf('B5'), mf('E6')], .07, 'p12', .5)] },
    stone2: { p: 4, ch: 'A', cd: .1, ops: [Q([mf('E5'), mf('B5'), mf('E6'), mf('G#6'), mf('B6')], .06, 'p12', .55)] },
    rune1: { p: 4, ch: 'A', cd: .1, ops: [Q([mf('G4'), mf('C5')], .055, 'p25', .5), T('tri', 82, 180, .14, .6)] },
    rune2: { p: 4, ch: 'A', cd: .1, ops: [Q([mf('A4'), mf('D5')], .055, 'p25', .5), T('tri', 94, 210, .14, .6)] },
    rune3: { p: 4, ch: 'A', cd: .1, ops: [Q([mf('C5'), mf('F5'), mf('A5')], .055, 'p25', .5), T('tri', 106, 240, .14, .6)] },
    rune4: { p: 4, ch: 'A', cd: .1, ops: [Q([mf('D5'), mf('G5'), mf('B5')], .055, 'p25', .5), T('tri', 118, 270, .14, .6)] },
    rune5: { p: 4, ch: 'A', cd: .1, ops: [Q([mf('G5'), mf('C6'), mf('E6')], .055, 'p25', .5), T('tri', 130, 300, .14, .6)] },
    rune_max: { p: 5, ch: 'A', cd: .3, ops: [Q([mf('C5'), mf('E5'), mf('G5'), mf('C6'), mf('E6'), mf('G6')], .06, 'p25', .6), T('tri', 60, 260, .4, .9), N(.3, .35, 'highpass', 3000)] },
    stone_fall: { p: 3, ch: 'B', cd: .3, ops: [Q([mf('B6'), mf('G6'), mf('E6'), mf('B5'), mf('E6')], .08, 'p25', .45)] },
    stone_loss: { p: 4, ch: 'A', cd: .1, ops: [Q([mf('B5'), mf('F5'), mf('B4')], .07, 'p50', .55), N(.12, .3, 'highpass', 3000)] },
    awaken: { p: 5, ch: 'A', cd: .3, ops: [Q([mf('C4'), mf('G4'), mf('C5'), mf('E5'), mf('G5'), mf('C6'), mf('G5'), mf('C6')], .085, 'p25', .7), T('tri', 65, 130, .7, .9), N(.5, .5, 'lowpass', 900)] },
    ult_charge: { p: 4, ch: 'A', cd: .3, ops: [T('saw', 110, 880, .45, .4)] },
    ult: { p: 5, ch: 'A', cd: .3, ops: [Q([mf('C6'), mf('C5'), mf('G5'), mf('C4')], .06, 'saw', .6), N(.6, .9, 'lowpass', 1400), T('tri', 120, 34, .55, .9)] },
    aw_warn: { p: 4, ch: 'B', cd: .3, ops: [T('p50', 880, 880, .12, .55), N(.05, .3, 'highpass', 4000)] },
    aw_end: { p: 3, ch: 'A', cd: .2, ops: [Q([mf('G5'), mf('E5'), mf('C5'), mf('G4')], .08, 'tri', .6)] },
    nomana: { p: 2, ch: 'B', cd: .2, ops: [T('p50', 160, 120, .12, .5)] },
    charge_n: { p: 2, ch: 'A', cd: .2, ops: [T('p25', 300, 700, .25, .25)] },
    charge_n_full: { p: 3, ch: 'A', cd: .2, ops: [Q([mf('C6'), mf('G6')], .06, 'p50', .45)] },
    charge_s: { p: 3, ch: 'A', cd: .2, ops: [Q([mf('C5'), mf('E5'), mf('G5'), mf('C6'), mf('E6')], .05, 'p12', .38)] },
    charge_s_full: { p: 4, ch: 'A', cd: .2, ops: [Q([mf('C6'), mf('E6'), mf('G6')], .07, 'p12', .5)] },
    hurt: { p: 4, ch: 'A', cd: .08, ops: [T('p50', 220, 80, .16, .6), N(.08, .3, 'lowpass', 900)] },
    die: { p: 4, ch: 'A', cd: .3, ops: [Q([mf('G4'), mf('F4'), mf('D#4'), mf('D4'), mf('A#3'), mf('G3'), mf('D3')], .09, 'p25', .55)] },
    spike: { p: 3, ch: 'B', cd: .05, ops: [N(.07, .6, 'highpass', 2500), T('p50', 150, 150, .04, .3)] },
    spike_warn: { p: 3, ch: 'B', cd: .1, ops: [T('p50', 330, 330, .03, .3), T('p50', 330, 330, .03, .3, .09)] },
    gate: { p: 3, ch: 'B', cd: .1, ops: [N(.22, .5, 'lowpass', 800), T('tri', 90, 70, .22, .6)] },
    wall_move: { p: 2, ch: 'B', cd: .3, ops: [N(.4, .4, 'lowpass', 400), T('tri', 70, 60, .4, .5)] },
    wall_break: { p: 3, ch: 'B', cd: .1, ops: [N(.1, .6, 'lowpass', 1500), N(.12, .5, 'lowpass', 900, .1), N(.15, .4, 'lowpass', 500, .22)] },
    collapse: { p: 3, ch: 'B', cd: .2, ops: [T('tri', 180, 40, .5, .7), N(.4, .3, 'lowpass', 600)] },
    pit: { p: 3, ch: 'B', cd: .2, ops: [T('p25', 900, 90, .45, .45)] },
    door: { p: 2, ch: 'B', cd: .2, ops: [Q([mf('G3'), mf('E3'), mf('C3')], .09, 'tri', .6)] },
    locked: { p: 2, ch: 'B', cd: .2, ops: [T('p50', 180, 180, .07, .5), T('p50', 140, 140, .09, .5, .1)] },
    unlock: { p: 3, ch: 'B', cd: .1, ops: [T('p50', 700, 700, .06, .45), T('p50', 1400, 1400, .1, .45, .07)] },
    key: { p: 3, ch: 'B', cd: .1, ops: [Q([mf('C6'), mf('E6'), mf('G6'), mf('C7')], .05, 'p25', .45)] },
    gold: { p: 1, ch: 'B', cd: .04, ops: [T('p50', 988, 988, .05, .4), T('p50', 1319, 1319, .08, .4, .05)] },
    gem: { p: 2, ch: 'B', cd: .04, ops: [T('p12', 1568, 1568, .05, .4), T('p12', 2093, 2093, .12, .4, .05)] },
    pick: { p: 2, ch: 'B', cd: .05, ops: [T('p50', 600, 900, .09, .45)] },
    heart: { p: 2, ch: 'B', cd: .05, ops: [T('tri', 500, 700, .08, .6), T('tri', 700, 1000, .1, .6, .08)] },
    chest: { p: 3, ch: 'B', cd: .1, ops: [Q([523, 659, 784, 1047, 1319], .07, 'p50', .45)] },
    secret: { p: 3, ch: 'B', cd: .3, ops: [Q([mf('E5'), mf('G#5'), mf('B5'), mf('E6')], .11, 'p12', .45)] },
    warn: { p: 3, ch: 'B', cd: .15, ops: [T('p50', 300, 300, .1, .4), T('p50', 300, 300, .1, .4, .15)] },
    alarm: { p: 3, ch: 'B', cd: .3, ops: [Q([440, 330, 440, 330], .13, 'p50', .45)] },
    timer: { p: 3, ch: 'B', cd: .4, ops: [T('p50', 880, 880, .05, .4), T('p50', 880, 880, .05, .4, .12)] },
    monster_spawn: { p: 1, ch: 'B', cd: .15, ops: [Q([mf('D3'), mf('D#3'), mf('D3'), mf('C#3')], .09, 'p25', .35)] },
    water: { p: 0, ch: 'B', amb: 1, cd: .4, ops: [Q([mf('C5'), mf('E5'), mf('D5'), mf('G5')], .07, 'p12', .2)] },
    coffin: { p: 2, ch: 'B', cd: .3, ops: [T('p50', 110, 160, .4, .35), N(.3, .15, 'bandpass', 500)] },
    drop_warn: { p: 4, ch: 'B', cd: .5, ops: [Q([mf('C5'), mf('E5'), mf('G5')], .14, 'p50', .5)] },
    drop: { p: 3, ch: 'B', cd: .3, ops: [T('tri', 1000, 400, .4, .55)] },
    drop_land: { p: 4, ch: 'B', cd: .2, ops: [N(.3, .8, 'lowpass', 900), T('tri', 120, 40, .3, .9)] },
    win: { p: 4, ch: 'B', cd: .3, ops: [Q([523, 659, 784, 1047, 784, 1047], .13, 'p50', .5)] },
    mon_bat: { p: 1, ch: 'A', cd: .2, ops: [T('p12', 2400, 3200, .06, .3), T('p12', 3000, 2200, .06, .3, .07)] },
    mon_skeleton: { p: 1, ch: 'A', cd: .2, ops: [N(.03, .5, 'highpass', 4000), N(.03, .5, 'highpass', 4500, .06), N(.03, .5, 'highpass', 4000, .12)] },
    mon_wolf: { p: 2, ch: 'A', cd: .3, ops: [T('saw', 140, 90, .25, .3), N(.2, .25, 'lowpass', 400)] },
    mon_ghost: { p: 2, ch: 'A', cd: .3, ops: [T('p50', 500, 1000, .3, .25), T('p50', 1000, 600, .3, .25, .3)] },
    mon_dragon: { p: 3, ch: 'A', cd: .4, ops: [T('saw', 110, 55, .5, .5), N(.5, .5, 'lowpass', 600)] },
    mon_blob: { p: 1, ch: 'A', cd: .3, ops: [Q([mf('C4'), mf('E4'), mf('D4'), mf('G4')], .05, 'p50', .3)] },
    mon_default: { p: 1, ch: 'A', cd: .2, ops: [T('p25', 200, 120, .12, .35)] }
  };
  // finer-grained effects: recorded versions in the Soft and Super mixes, the older shared chip effect in Classic
  const LIKE = { crate: 'hit', cannon: 'boom', slam: 'boom', rush: 'gate', buy: 'gold', summon: 'unlock' };
  for (const k in LIKE) FX[k] = Object.assign({}, FX[LIKE[k]]);
  // Keep and title screens
  FX.page = { p: 1, ch: 'B', cd: .05, ops: [N(.09, .25, 'highpass', 2000), T('tri', 330, 495, .09, .45)] };
  FX.equip = { p: 2, ch: 'B', cd: .05, ops: [N(.05, .35, 'highpass', 3000), T('p50', 1500, 1500, .04, .3, .03), T('tri', 2000, 2000, .09, .35, .07)] };
  FX.train = { p: 3, ch: 'B', cd: .1, ops: [Q([392, 523, 659], .07, 'tri', .6)] };
  FX.denied = { p: 2, ch: 'B', cd: .1, ops: [T('p50', 160, 150, .09, .4), T('p50', 130, 120, .12, .4, .1)] };
  FX.stir = { p: 3, ch: 'B', cd: .3, ops: [N(.5, .2, 'lowpass', 900), Q([98, 147, 196, 294], .24, 'tri', .5)] };
  const ALIAS = { swing_dagger: 'swing' };
  const live = []; const lastPlay = {}; const MAXV = { A: 3, B: 3 };
  function playOp(o, t, dest, ev) {
    if (o.n) { const src = ac.createBufferSource(); src.buffer = o.short ? noiseShort : noiseLong; src.loop = true; const f = ac.createBiquadFilter(); f.type = o.f[0]; f.frequency.value = o.f[1]; if (o.f[0] === 'bandpass') f.Q.value = 1.2; const g = ac.createGain(); g.gain.setValueAtTime(o.v, t + o.at); g.gain.exponentialRampToValueAtTime(.0005, t + o.at + o.d); src.connect(f); f.connect(g); g.connect(dest); src.start(t + o.at, Math.random()); src.stop(t + o.at + o.d + .02); src.onended = () => { try { g.disconnect(); } catch (e) { } }; return t + o.at + o.d; }
    const W = { p12: ['pulse', .125], p25: ['pulse', .25], p50: ['pulse', .5], tri: ['triangle'], saw: ['saw'] };
    if (o.q) { o.q.forEach((f, i) => { const w = W[o.w]; tone(dest, t + o.at + i * o.step, o.step * 1.0, { midi: 69 + 12 * Math.log2(f / 440), vol: o.v, wave: w[0], duty: w[1], env: { a: .002, d: 0, s: 1, r: .012 } }); }); return t + o.at + o.q.length * o.step; }
    const w = W[o.w]; tone(dest, t + o.at, o.d, { midi: 69 + 12 * Math.log2(o.f[0] / 440), f1: o.f[1] !== o.f[0] ? o.f[1] : null, vol: o.v, wave: w[0], duty: w[1], env: { a: .002, d: 0, s: 1, r: .02 } }); return t + o.at + o.d;
  }
  function play(name) {
    const def = FX[ALIAS[name] || name]; if (!def) return; if (!ctx()) return;
    const now = ac.currentTime; if (lastPlay[name] && now - lastPlay[name] < def.cd) return;     // anti-spam per effect
    // voice limit per group: drop if full and nothing of lower priority to steal
    for (let i = live.length - 1; i >= 0; i--) if (live[i].end < now) live.splice(i, 1);
    const grp = live.filter(v => v.ch === def.ch);
    const max = S.mix === 'classic' ? MAXV[def.ch] : 6; if (grp.length >= max) { let low = grp.reduce((a, b) => (b.p < a.p ? b : a)); if (low.p > def.p) return; if (low.p === def.p && grp.length >= max + 1) return; try { low.bus.disconnect(); } catch (e) { } live.splice(live.indexOf(low), 1); }
    lastPlay[name] = now;
    const bus = ac.createGain(); bus.gain.value = 1; bus.connect(def.amb ? ambBus : sfxBus);
    let end = now; const key = ALIAS[name] || name;
    let full = 0; if (S.mix !== 'classic' && typeof GSX !== 'undefined') full = GSX.play(ac, bus, key, now);
    if (full) end = Math.min(full, now + .5);                        // a long tail does not keep a seat from the next sound
    else if ((S.mix === 'super' || S.mix === 'soft' && key === 'fire') && typeof SSE !== 'undefined' && SSE.fxHas(key)) end = Math.max(end, SSE.fx(ac, bus, key, now)); else for (const o of def.ops) end = Math.max(end, playOp(o, now, bus));
    live.push({ ch: def.ch, p: def.p, end, bus }); setTimeout(() => { try { bus.disconnect(); } catch (e) { } }, (Math.max(end, full) - now + .2) * 1000);
    if (S.chip === 'strict' && def.p >= 2) { const u = end + .02; P.muteUntil.pulse2 = u; P.muteUntil.noise = u; }
    if (S.mix === 'classic') { if (def.p >= 4 && musicBus) { musicBus.gain.cancelScheduledValues(now); musicBus.gain.setTargetAtTime(S.music * .55, now, .01); musicBus.gain.setTargetAtTime(S.music, now + .35, .15); } }
    else if (def.p >= 2 && duck && !def.amb) {      // soft mix: every real effect makes a little room, big ones more
      const want = def.p >= 5 ? .42 : def.p >= 4 ? .55 : def.p >= 3 ? .7 : .84, hold = Math.min(.5, Math.max(.12, end - now)) + .04;
      const dep = now < duckUntil ? Math.min(duckDepth, want) : want; duckDepth = dep; duckUntil = Math.max(duckUntil, now + hold);
      duck.gain.cancelScheduledValues(now); duck.gain.setTargetAtTime(dep, now, .012); duck.gain.setTargetAtTime(1, duckUntil, .14);
    }
  }

  const api = {
    S, save, applyVol, ctx, validate, register, play, setState, setWorld, stop, start, songs: SONGS, state: () => D.state, current: () => P.id, FX, INST, DRUM,
    setSets(s) { SETS = s; }, sets: () => SETS, bar: () => P.bar, midiOf, compiled,
    set(k, v, cb) { S[k] = v; save(); applyVol(); if (k === 'mood') remix(); if (typeof GSX !== 'undefined' && S.mix !== 'classic' && (k === 'mix' || k === 'fxset')) GSX.use(S.fxset, cb); },
    onEnd: null, reset() { ac = null; P.song = null; P.id = null; P.pending = null; }, ahead(T) { let n = 0; while (P.song && P.nextT < T && n++ < 20000) scheduleStep(); }, prep,
    spectrum() { if (!ana) return null; const d = new Uint8Array(ana.frequencyBinCount); ana.getByteFrequencyData(d); return d; }
  };
  return api;
})();

// route the legacy sfx() calls through the Mystic Sound Engine
if (typeof Sfx !== 'undefined') { const _unlock = Sfx.unlock; Sfx.unlock = () => { MSE.ctx(); }; Sfx.play = n => { try { MSE.play(n); } catch (e) { } }; }
