// ============================================================================
// SUPER SOUND ENGINE 2 (SSE) - a sample-playback voice engine built the way the SNES sound chip was used.
//   - game/samples/bank*.js hold short recordings of real instruments (public domain, CC0; see samples/CREDITS.txt) plus
//     generated ones, trimmed, tuned, looped and packed as 4-bit ADPCM blocks like the console's own sample format
//   - PATCH below turns them into 100+ playable instruments: single, layered and key-split across the orchestra
//   - every instrument has its seat in the stereo picture; a tempo-matched echo with a dark feedback loop sits behind the lead voices
//   - drum KITS map the six drum names of a song to different percussion sets
//   - until the banks are loaded (or if one is missing) the small generated voices in V stand in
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

  // ---------- recorded bank ----------
  const Z = {}; let banksIn = 0, wanted = 0;                     // id -> [{ m root, r rate, n samples, l loop start or -1, v loudness, b base64 }]
  function bank(k, o) { banksIn++; for (const id in o) Z[id] = o[id].map(z => ({ m: z[0], r: z[1], n: z[2], l: z[3], v: z[4], b: z[5], buf: null })); }
  const NB = 23/*BANKS*/;
  function load() { if (wanted || typeof document === 'undefined') return; wanted = 1; for (let k = 0; k < NB; k++) { const s = document.createElement('script'); s.src = 'samples/bank' + k + '.js'; s.async = true; document.head.appendChild(s); } }
  const ready = () => banksIn >= NB;
  const FLT = [[0, 0], [15 / 16, 0], [61 / 32, -15 / 16], [115 / 64, -13 / 16]];
  function decode(z) {                                           // ADPCM blocks -> samples, then doubled in rate with a half-band filter so repitching stays clean
    const b = atob(z.b), nb = Math.ceil(z.n / 28), wide = b.length > nb * 20, bs = wide ? 29 : 15, d = new Float32Array(nb * 28); let p = 0, q = 0;
    for (let i = 0; i < nb; i++) { const h = b.charCodeAt(i * bs), st = 1 << (h >> 4), f = FLT[h & 3]; for (let k = 0; k < 28; k++) { let v; if (wide) { v = b.charCodeAt(i * bs + 1 + k); if (v > 127) v -= 256; } else { v = b.charCodeAt(i * bs + 1 + (k >> 1)); v = k & 1 ? v & 15 : v >> 4; if (v > 7) v -= 16; } let y = p * f[0] + q * f[1] + v * st; y = y > 32767 ? 32767 : y < -32768 ? -32768 : y; q = p; p = y; d[i * 28 + k] = y / 32768; } }
    const n = z.n, o = new Float32Array(n * 2), at = i => i < n ? (i < 0 ? 0 : d[i]) : z.l >= 0 ? d[z.l + (i - n) % (n - z.l)] : 0, H = [.6278, -.1852, .0867, -.0424, .0189, -.0068];
    for (let i = 0; i < n; i++) { o[2 * i] = d[i]; let s = 0; for (let k = 0; k < 6; k++) s += H[k] * (at(i - k) + at(i + 1 + k)); o[2 * i + 1] = s; }
    return o;
  }
  function zbuf(ac, z) { if (z.buf && z.ac === ac) return z.buf; const d = decode(z), b = ac.createBuffer(1, d.length, z.r * 2); b.getChannelData(0).set(d); z.buf = b; z.ac = ac; return b; }
  const zone = (id, midi) => { const a = Z[id]; if (!a) return null; let best = a[0], bs = 1e9; for (const z of a) { const df = midi - z.m, s = df > 0 ? df * 1.25 : -df; if (s < bs) { bs = s; best = z; } } return best; };

  // ---------- the instrument list ----------
  // [layers, options].  layer: 'sample' or { s, o octave/semitone shift, g gain, p pan offset, d detune cents, lo, hi (key range), t start delay }
  // options: a attack, r release, ring (struck/plucked: keeps sounding), p seat in the stereo picture, e echo amount, c brightness ceiling (Hz), g gain, dk [decay s, level]
  const L_ = (s, x) => Object.assign({ s }, x || {});
  const STR = { p: 0, e: .22 }, ORCH = [L_('contrabass', { hi: 45, p: .3 }), L_('contrabass', { hi: 38, o: 12, g: .5, p: .3 }), L_('celli', { lo: 39, hi: 61, p: .3 }), L_('violas', { lo: 56, hi: 70, g: .8, p: .08 }), L_('violins', { lo: 62, p: -.3 }), L_('violins', { lo: 74, o: -12, g: .35, p: .1 })];
  const SPIC = [L_('celli_spic', { hi: 57, p: .3 }), L_('violas_spic', { lo: 52, hi: 69, p: .08 }), L_('violins_spic', { lo: 64, p: -.3 })], PIZ = [L_('contrabass_pizz', { hi: 43, p: .3 }), L_('celli_pizz', { lo: 38, hi: 60, p: .25 }), L_('violins_pizz', { lo: 58, p: -.3 })], TREM = [L_('celli_trem', { hi: 55, p: .3 }), L_('violas_trem', { lo: 50, hi: 68, p: .05 }), L_('violins_trem', { lo: 62, p: -.3 })];
  const BRS = [L_('tuba', { hi: 43, p: .3 }), L_('trombone', { lo: 40, hi: 60, p: .25 }), L_('horn', { lo: 48, hi: 70, g: .8, p: -.3 }), L_('trumpet', { lo: 61, p: .2 })], BST = [L_('tuba_stac', { hi: 43, p: .3 }), L_('trombone_stac', { lo: 38, hi: 60, p: .25 }), L_('horn_stac', { lo: 48, hi: 70, g: .8, p: -.3 }), L_('trumpet_stac', { lo: 61, p: .2 })];
  const PATCH = {
    // strings
    string_orchestra: [ORCH, { a: .05, r: .3, e: .2 }], strings_slow: [ORCH, { a: .28, r: .7, e: .3 }], strings_spiccato: [SPIC, { a: .003, r: .2, ring: 1, e: .1 }], strings_pizzicato: [PIZ, { a: .002, r: .35, ring: 1, e: .22 }], strings_tremolo: [TREM, { a: .04, r: .22, e: .15 }], strings_octaves: [ORCH.concat([L_('violins', { lo: 50, hi: 84, o: 12, g: .45, p: -.35 })]), { a: .06, r: .35, e: .25 }],
    violin_section: ['violins', { a: .04, r: .28, p: -.3, e: .25 }], viola_section: ['violas', { a: .05, r: .3, p: .1, e: .2 }], cello_section: ['celli', { a: .04, r: .3, p: .3, e: .2 }], contrabass: ['contrabass', { a: .03, r: .2, p: .1, e: .05 }], contrabass_pizz: ['contrabass_pizz', { a: .002, r: .25, ring: 1, p: .1, e: .05 }], solo_violin: ['solo_violin', { a: .03, r: .22, p: -.15, e: .35 }], solo_cello: [[L_('celli', { g: .8 }), L_('contrabass', { g: .35, lo: 45 })], { a: .03, r: .25, p: .2, e: .3 }],
    // woodwinds
    flute: ['flute', { a: .03, r: .18, p: -.12, e: .35 }], flute_plain: ['flute_plain', { a: .03, r: .15, p: -.12, e: .3 }], flute_staccato: ['flute_stac', { a: .003, r: .15, ring: 1, p: -.12, e: .25 }], piccolo: ['piccolo', { a: .02, r: .15, p: -.2, e: .3, g: .8 }], oboe: ['oboe', { a: .02, r: .16, p: .12, e: .33 }], oboe_staccato: ['oboe_stac', { a: .003, r: .12, ring: 1, p: .12, e: .2 }], clarinet: ['clarinet', { a: .03, r: .16, p: .18, e: .3 }], clarinet_staccato: ['clarinet_stac', { a: .003, r: .12, ring: 1, p: .18, e: .2 }], bassoon: ['bassoon', { a: .02, r: .14, p: .22, e: .15 }], bassoon_staccato: ['bassoon_stac', { a: .003, r: .12, ring: 1, p: .22, e: .1 }],
    recorder: ['recorder', { a: .02, r: .14, p: -.15, e: .35 }], bass_recorder: ['recorder_bass', { a: .03, r: .18, p: .15, e: .3 }], ocarina: ['ocarina', { a: .02, r: .16, p: -.1, e: .4 }], ocarina_high: ['ocarina_small', { a: .02, r: .15, p: -.2, e: .4 }], pan_flute: ['pan_flute', { a: .01, r: .2, p: -.2, e: .4 }], shakuhachi: ['shakuhachi', { a: .01, r: .25, p: -.1, e: .4 }], tin_whistle: ['whistle', { a: .01, r: .14, p: -.2, e: .35, g: .75 }], tenor_sax: ['sax', { a: .02, r: .15, p: .15, e: .28 }], harmonica: ['harmonica', { a: .02, r: .14, p: .2, e: .3 }], crumhorn: ['crumhorn', { a: .01, r: .1, p: .1, e: .2, c: 5000 }], bagpipe: ['bagpipe', { a: .01, r: .1, p: 0, e: .2, c: 6000 }], accordion: ['accordion', { a: .02, r: .12, p: .2, e: .2, c: 7000 }],
    wind_choir: [[L_('bassoon', { hi: 58 }), L_('clarinet', { lo: 52, hi: 76, p: .2 }), L_('oboe', { lo: 66, g: .5, p: .1 }), L_('flute', { lo: 64, p: -.2 })], { a: .04, r: .22, e: .3 }], flute_and_oboe: [[L_('flute', { p: -.15 }), L_('oboe', { g: .5, p: .15 })], { a: .03, r: .18, e: .33 }], flute_and_strings: [[L_('flute', { g: .85 }), L_('violins', { g: .4, p: -.3 }), L_('violas', { g: .3, o: -12, p: .15 })], { a: .04, r: .25, e: .3 }], oboe_and_clarinet: [[L_('oboe', { g: .8 }), L_('clarinet', { g: .5, o: -12, p: .2 })], { a: .03, r: .18, e: .3 }],
    // brass
    brass_orchestra: [BRS, { a: .02, r: .18, e: .18 }], brass_staccato: [BST, { a: .003, r: .16, ring: 1, e: .15 }], french_horn: ['horn', { a: .03, r: .22, p: -.3, e: .3 }], horn_section: [[L_('horn', { d: -6, p: -.2 }), L_('horn', { d: 7, p: .1, t: .012 })], { a: .035, r: .25, p: -.2, e: .3 }], heroic_horns: [[L_('horn', { hi: 65, p: -.12 }), L_('trombone', { lo: 50, hi: 69, g: .55, p: .12 }), L_('trumpet', { lo: 60, g: .85 })], { a: .03, r: .2, p: -.1, e: .25, c: 5000 }], muted_horn: ['horn_mute', { a: .03, r: .2, p: -.3, e: .3 }], horn_staccato: ['horn_stac', { a: .003, r: .15, ring: 1, p: -.3, e: .2 }], trumpet: ['trumpet', { a: .012, r: .13, p: .15, e: .25 }], trumpet_solo: ['trumpet_vib', { a: .015, r: .16, p: .08, e: .32 }], trumpet_section: [[L_('trumpet', { d: -5, p: -.12 }), L_('trumpet_vib', { d: 6, p: .15, t: .01 }), L_('trombone', { o: -12, g: .45, p: .25 })], { a: .015, r: .15, p: .1, e: .2 }], trumpet_muted: ['trumpet_mute', { a: .01, r: .12, p: .15, e: .3, g: .8 }], trumpet_straight: ['trumpet_straight', { a: .01, r: .12, p: .15, e: .25, g: .8 }], trumpet_staccato: ['trumpet_stac', { a: .002, r: .12, ring: 1, p: .15, e: .2 }], trombone: ['trombone', { a: .02, r: .15, p: .3, e: .2 }], trombone_staccato: ['trombone_stac', { a: .003, r: .14, ring: 1, p: .3, e: .15 }], tuba: ['tuba', { a: .02, r: .12, p: .2, e: .08 }], tuba_staccato: ['tuba_stac', { a: .003, r: .12, ring: 1, p: .2, e: .08 }], low_brass: [[L_('trombone', { p: .2 }), L_('tuba', { o: -12, g: .7, lo: 40 }), L_('horn', { g: .5, p: -.25 })], { a: .02, r: .18, e: .18 }], brass_and_strings: [[L_('trumpet', { g: .8, p: .1 }), L_('horn', { g: .5, o: -12, p: -.25 }), L_('violins', { g: .5, p: -.3 })], { a: .02, r: .2, e: .22 }],
    // keys
    upright_piano: ['piano', { a: .002, r: .22, p: -.1, e: .15 }], grand_piano: ['piano_grand', { a: .002, r: .28, p: -.1, e: .15 }], church_organ: ['church_organ', { a: .02, r: .3, e: .15, c: 8000 }], pipe_organ: ['pipe_organ', { a: .03, r: .35, e: .15 }], organ_full: [[L_('church_organ', { p: -.2 }), L_('pipe_organ', { o: -12, g: .7, p: .2 })], { a: .02, r: .35, e: .15 }], harpsichord: ['harpsichord', { a: .001, r: .16, p: -.2, e: .2 }], harpsichord_bright: ['harpsichord_bright', { a: .001, r: .16, p: .2, e: .2 }], electric_piano: ['fm_piano', { a: .002, r: .3, p: .15, e: .25 }], clavinet: ['clavi', { a: .001, r: .1, p: .2, e: .12 }], piano_and_strings: [[L_('piano_grand'), L_('violas', { g: .3, p: .2 })], { a: .004, r: .4, e: .2 }],
    // plucked
    concert_harp: ['harp', { a: .001, r: .8, ring: 1, p: -.35, e: .3 }], folk_harp: ['folk_harp', { a: .001, r: .7, ring: 1, p: -.3, e: .3 }], nylon_guitar: ['nylon_guitar', { a: .001, r: .3, ring: 1, p: -.25, e: .22 }], steel_guitar: ['steel_guitar', { a: .001, r: .35, ring: 1, p: .25, e: .2 }], clean_guitar: ['clean_guitar', { a: .001, r: .3, p: .25, e: .25 }], drive_guitar: ['drive_guitar', { a: .003, r: .1, p: .25, e: .12, c: 5000, g: .8 }], lute: ['lute', { a: .001, r: .35, ring: 1, p: -.2, e: .2 }], sitar: ['sitar', { a: .001, r: .4, ring: 1, p: .15, e: .25 }], shamisen: ['shamisen', { a: .001, r: .2, ring: 1, p: .2, e: .22 }], koto: ['koto', { a: .001, r: .5, ring: 1, p: -.2, e: .28 }], psaltery: ['psaltery', { a: .001, r: .6, ring: 1, p: -.25, e: .3 }], strumstick: ['strumstick', { a: .001, r: .3, ring: 1, p: .2, e: .2 }], dulcimer: ['dulcimer', { a: .001, r: .6, ring: 1, p: .2, e: .28 }],
    // bass
    finger_bass: ['finger_bass', { a: .003, r: .07, e: .02 }], slap_bass: ['slap_bass', { a: .001, r: .06, e: .03 }], pick_bass: ['pick_bass', { a: .002, r: .07, e: .02 }], fretless_bass: ['fretless_bass', { a: .02, r: .12, e: .06 }], synth_bass: ['synth_bass', { a: .003, r: .07, e: .02 }], sub_bass: ['sub_bass', { a: .01, r: .12, e: 0 }], upright_bass: [[L_('contrabass_pizz'), L_('sub_bass', { g: .45 })], { a: .002, r: .12, e: .05 }], bowed_bass: [[L_('contrabass'), L_('celli', { o: 12, g: .35, p: .2 }), L_('sub_bass', { g: .35 })], { a: .04, r: .25, e: .06 }], march_bass: [[L_('tuba_stac', { p: .1 }), L_('contrabass_pizz', { g: .6 }), L_('sub_bass', { g: .3 })], { a: .003, r: .12, e: .05 }], deep_bass: [[L_('finger_bass'), L_('contrabass', { g: .4, p: .15 })], { a: .004, r: .12, e: .04 }],
    // mallets and bells
    marimba: ['marimba', { a: .001, r: .4, ring: 1, p: .3, e: .3 }], xylophone: ['xylophone', { a: .001, r: .2, ring: 1, p: .3, e: .25 }], vibraphone: ['vibraphone', { a: .001, r: .7, ring: 1, p: .25, e: .3 }], glockenspiel: ['glockenspiel', { a: .001, r: .8, ring: 1, p: .3, e: .35, g: .7 }], tubular_bells: ['tubular_bells', { a: .001, r: 1.2, ring: 1, p: .25, e: .25 }], hand_chimes: ['hand_chimes', { a: .001, r: .9, ring: 1, p: -.2, e: .35 }], kalimba: ['kalimba', { a: .001, r: .5, ring: 1, p: .25, e: .32 }], mbira: ['mbira', { a: .001, r: .4, ring: 1, p: .25, e: .28 }], balafon: ['balafon', { a: .001, r: .3, ring: 1, p: .3, e: .25 }], steel_drum: ['steel_drum', { a: .001, r: .4, ring: 1, p: .2, e: .28 }], music_box: ['music_box', { a: .001, r: .7, ring: 1, p: .15, e: .38 }], celesta: ['celesta', { a: .001, r: .7, ring: 1, p: .2, e: .36 }], crystal: ['crystal', { a: .001, r: 1, ring: 1, p: .2, e: .4 }], church_bell: ['church_bell', { a: .001, r: 1.4, ring: 1, p: -.2, e: .25 }], glass_harp: ['wine_glass', { a: .12, r: .6, p: -.2, e: .4 }], timpani: ['d_timpani', { a: .001, r: .8, ring: 1, p: .1, e: .1 }],
    harp_and_celesta: [[L_('harp', { p: -.25 }), L_('celesta', { g: .4, o: 12, p: .3 })], { a: .001, r: .8, ring: 1, e: .32 }], bell_choir: [[L_('hand_chimes', { p: -.25 }), L_('glockenspiel', { g: .3, o: 12, p: .3 })], { a: .001, r: .9, ring: 1, e: .36 }], gamelan: [[L_('vibraphone', { g: .6, d: -9, p: -.3 }), L_('kalimba', { g: .7, d: 8, p: .3 }), L_('crystal', { g: .25, o: 12 })], { a: .001, r: .6, ring: 1, e: .35 }],
    // voices
    choir_aah: ['choir_aah', { a: .06, r: .45, e: .25 }], choir_ooh: ['choir_ooh', { a: .08, r: .5, e: .28 }], choir_ohh: ['choir_ohh', { a: .06, r: .45, e: .26 }], choir_men: ['choir_men', { a: .06, r: .4, e: .2 }], solo_voice: ['solo_voice', { a: .05, r: .35, p: -.05, e: .4 }], choir_full: [[L_('choir_men', { hi: 57 }), L_('choir_aah', { lo: 48, p: -.1 }), L_('choir_ohh', { lo: 55, g: .5, p: .2 })], { a: .06, r: .5, e: .26 }], choir_dark: [[L_('choir_men', { hi: 62 }), L_('choir_ooh', { lo: 48, p: .15 }), L_('celli', { g: .3, hi: 66, p: .3 })], { a: .12, r: .6, e: .3 }], choir_and_strings: [[L_('choir_aah', { g: .8, p: -.1 }), L_('violas', { g: .5, p: .2 }), L_('celli', { g: .5, hi: 58, p: .3 })], { a: .08, r: .5, e: .26 }],
    // pads and synths
    synth_strings: ['synth_strings', { a: .08, r: .5, e: .25, c: 7000 }], soft_pad: ['soft_pad', { a: .2, r: .8, e: .3 }], glass_pad: ['glass_pad', { a: .2, r: .9, e: .38 }], dark_pad: ['dark_pad', { a: .25, r: .9, e: .3 }], strings_pad: [[L_('violas', { p: -.25 }), L_('soft_pad', { g: .7, p: .1 }), L_('celli', { g: .5, hi: 60, p: .3 })], { a: .2, r: .7, e: .28 }], choir_pad: [[L_('choir_ooh', { p: -.2 }), L_('soft_pad', { g: .7, p: .2 })], { a: .2, r: .8, e: .3 }], crystal_pad: [[L_('glass_pad', { p: -.2 }), L_('crystal', { g: .3, o: 12, p: .25 })], { a: .03, r: .9, e: .4 }], square_lead: ['square_lead', { a: .008, r: .1, e: .3, c: 6000, g: .8 }], saw_lead: ['saw_lead', { a: .008, r: .1, e: .28, c: 6000, g: .8 }], theremin: ['theremin', { a: .06, r: .25, e: .4 }]
  };
  // names used by the songs and effects written for the first engine
  const ALIAS = { royal_lead: 'trumpet_solo', dark_lead: 'oboe', victory_brass: 'brass_orchestra', ghost_voice: 'solo_voice', soft_organ: 'pipe_organ', hollow_organ: 'pipe_organ', flute_breath: 'flute', murk_pad: 'dark_pad', warm_pad: 'strings_pad', strings: 'string_orchestra', choir: 'choir_aah', triangle_bass: 'upright_bass', drone_bass: 'bowed_bass', dungeon_bass: 'deep_bass', arcane_pluck: 'folk_harp', harp_pluck: 'concert_harp', crystal_bell: 'crystal', glass_bell: 'celesta' };
  const REF = .16;                                                 // every sample is brought to this loudness
  for (const k in PATCH) { const P = PATCH[k]; PATCH[k] = Object.assign({ L: Array.isArray(P[0]) ? P[0] : [typeof P[0] === 'string' ? { s: P[0] } : P[0]] }, P[1]); }
  const patchOf = n => { const k = PATCH[n] && !(ALIAS[n] && ALIAS[n] !== n) ? n : ALIAS[n] || n; return PATCH[k]; };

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

  // ---------- buses: level + echo send per music voice ----------
  const LEV = { pulse1: 1, pulse2: .4, triangle: .7, noise: .66, aux: .36, x1: .56, x2: .45, x3: .5 };
  const PAN = { pulse1: 0, pulse2: .3, triangle: 0, noise: 0, aux: -.35, x1: -.22, x2: 0, x3: .2 };       // used by the stand-in voices only
  const buses = { ac: null }; let echoT = .19;
  function bus(ac, dest, k) {
    if (buses.ac !== ac) { for (const x in buses) delete buses[x]; buses.ac = ac; }
    if (k === 'fx') return dest;
    if (!buses[k]) { const g = ac.createGain(); g.gain.value = LEV[k] || .2; g.connect(dest); buses[k] = g; }
    return buses[k];
  }
  // stereo ping-pong echo, repeats get darker each time round (the console did this with a small filter in its echo loop)
  function echo(ac, dest) {
    if (buses.ac !== ac) bus(ac, dest, 'x1'); if (buses.echo) return buses.echo;
    const inp = ac.createGain(), dl = ac.createDelay(1), dr = ac.createDelay(1), lp = ac.createBiquadFilter(), hp = ac.createBiquadFilter(), fb = ac.createGain(), pl = ac.createStereoPanner(), pr = ac.createStereoPanner(), out = ac.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 3600; hp.type = 'highpass'; hp.frequency.value = 260; fb.gain.value = .36 * Math.min(1, room * 1.2); pl.pan.value = -.65; pr.pan.value = .65; out.gain.value = .8 * room; dl.delayTime.value = dr.delayTime.value = echoT;
    inp.connect(hp); hp.connect(lp); lp.connect(dl); dl.connect(dr); dr.connect(fb); fb.connect(lp); dl.connect(pl); dr.connect(pr); pl.connect(out); pr.connect(out); out.connect(dest);
    buses.dl = dl; buses.dr = dr; buses.out = out; buses.fb = fb; return buses.echo = inp;
  }
  function tempo(bpm) {                                             // echo time = the note value (16th, 8th, triplet 8th) closest to 190 ms
    const q = 60 / bpm, c = [q / 4, q / 3, q / 2]; echoT = c.reduce((a, b) => Math.abs(b - .19) < Math.abs(a - .19) ? b : a); if (buses.dl) for (const d of [buses.dl, buses.dr]) d.delayTime.setTargetAtTime(echoT, buses.ac.currentTime, .05);
  }
  // how much room there is around the notes: k scales the echo, cap (s) is the longest a released note may ring on
  let room = 1, cap = 9, wide = 0; const SIDE = { pulse2: -.4, aux: .4, x2: .3 };      // wide: plucked part to the left, second melody and stabs to the right of the lead
  function space(k, c, w) { room = k; cap = c || 9; wide = w || 0; if (buses.out) { const t = buses.ac.currentTime; buses.out.gain.setTargetAtTime(.8 * k, t, .05); buses.fb.gain.setTargetAtTime(.36 * Math.min(1, k * 1.2), t, .05); } }
  // Shared seats: every note goes straight to one of a few fixed (place, brightness, echo) outputs, so a note costs only a source and a gain per layer (tablets!)
  function seat(ac, dest, pan, bright, ec) {
    if (buses.ac !== ac) bus(ac, dest, 'x1');
    const pq = Math.max(-4, Math.min(4, Math.round(pan * 5))), bq = bright < 5500 ? 0 : bright < 8500 ? 1 : 2, eq = ec <= 0 ? 0 : ec < .13 ? 1 : ec < .27 ? 2 : 3, k = 's' + pq + bq + eq; if (buses[k]) return buses[k];
    const inp = ac.createGain(); let h = inp; if (bq < 2) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .5; f.frequency.value = bq ? 7000 : 4500; h.connect(f); h = f; }
    if (pq) { const p = ac.createStereoPanner(); p.pan.value = pq / 5; h.connect(p); h = p; } h.connect(dest);
    if (eq) { const s = ac.createGain(); s.gain.value = [0, .08, .22, .36][eq]; h.connect(s); s.connect(echo(ac, dest)); }
    return buses[k] = inp;
  }
  function play(ac, dest, ch, t, dur, P, midi, vol, op) {          // one note of a recorded instrument
    const fx = ch === 'fx', hold = t + dur, a = Math.min(P.a || .004, dur * .6), r = fx ? P.r || .15 : Math.min(cap, P.r || .15), end = hold + r * (P.ring ? 2 : 1.7) + .02, base = vol * (P.g || 1) * (fx ? 1.7 : LEV[ch] || .2);
    const bright = Math.min(P.c || 12000, 3200 + 11000 * Math.min(1, vol * 1.1)); let n = 0;      // quieter notes are darker, as on the real instruments
    for (const l of P.L) {
      if (l.lo != null && midi < l.lo || l.hi != null && midi > l.hi) continue; const m = midi + (l.o || 0), z = zone(l.s, m); if (!z) continue;
      let k = 1; if (P.L.length > 2) { if (l.lo != null && midi < l.lo + 4) k = .5 + (midi - l.lo) * .125; if (l.hi != null && midi > l.hi - 4) k = Math.min(k, .5 + (l.hi - midi) * .125); }       // soft edges between neighbouring sections
      const s = ac.createBufferSource(), b = zbuf(ac, z), R = z.r * 2, rate = Math.pow(2, (m - z.m + (l.d || 0) / 100) / 12), T = t + (l.t || 0), g = ac.createGain(), pk = Math.max(.0002, base * (l.g || 1) * k * Math.min(4, REF / (z.v || REF)));
      s.buffer = b; if (z.l >= 0) { s.loop = true; s.loopStart = z.l * 2 / R; s.loopEnd = z.n * 2 / R; }
      if (op && op.slide) { s.playbackRate.setValueAtTime(rate, t + dur * .25); s.playbackRate.exponentialRampToValueAtTime(rate * Math.pow(2, ((op.slideMidi == null ? midi : op.slideMidi) - midi) / 12), hold); } s.playbackRate.value = rate;
      if (a > .003) { g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(pk, T + a); } else g.gain.setValueAtTime(pk, T); g.gain.setValueAtTime(pk, hold); g.gain.setTargetAtTime(0, hold, P.ring ? r * .5 : r * .38);
      s.connect(g); g.connect(fx ? dest : seat(ac, dest, (P.p || 0) + (l.p || 0) + (wide ? (SIDE[ch] || 0) * wide : 0), bright, P.e || 0));
      s.start(T); s.stop(end); s.onended = () => { try { g.disconnect(); } catch (e) { } }; n++;
    }
    return n > 0;
  }
  let nbuf = null; const noiseBuf = ac => nbuf && nbuf.ac === ac ? nbuf.b : (nbuf = { ac, b: (() => { const b = ac.createBuffer(1, SR, SR), d = b.getChannelData(0); for (let i = 0; i < SR; i++) d[i] = rnd() * 2 - 1; return b; })() }).b;

  const STAND = {}; for (const k in ALIAS) if (V[k]) STAND[ALIAS[k]] = k; Object.assign(STAND, { grand_piano: 'harp_pluck', music_box: 'music_box', concert_harp: 'harp_pluck', nylon_guitar: 'harp_pluck', slap_bass: 'dungeon_bass', finger_bass: 'triangle_bass', french_horn: 'royal_lead' });
  // ---------- playback ----------
  function note(ac, dest, ch, t, dur, name, midi, vol, op) {
    if (NB && ready()) { const P = patchOf(name); if (P && play(ac, dest, ch, t, dur, P, midi, vol, op)) return true; } else load();
    const v = V[name] || V[STAND[name]] || V.strings;
    if (!V[name]) name = V[STAND[name]] ? STAND[name] : 'strings';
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
  // kits: drum name -> [sample, gain, tuning in semitones, pan] (several = layered). '+' names are the generated drums
  const K_ = { bd: [['d_bass_drum', 1, 0, 0], ['+KCK', .45, 0, 0]], rock: [['d_kick_big', .7, 3, 0], ['+KCK', .75, 0, 0]] };
  const KITS = {
    battle: { KCK: K_.rock, SNR: [['d_snare_modern', .9, 0, .05], ['d_snare_rope', .3, 0, -.1]], HAT: [['d_hihat', .4, 0, .3]], OHT: [['d_hihat_open', .4, 0, .3]], TOM: [['d_tom_lo', .9, 0, -.25]], CRS: [['d_cymbal', .7, 0, -.3], ['d_clash', .3, 0, .3]] },
    orchestra: { KCK: K_.bd, SNR: [['d_snare_rope', .75, 0, .1]], HAT: [['d_tambourine', .3, 2, .35]], OHT: [['d_triangle', .35, 0, .4]], TOM: [['d_timpani', .9, 0, .15]], CRS: [['d_clash', .8, 0, 0]] },
    march: { KCK: K_.bd, SNR: [['d_snare_rope', .9, 0, .1]], HAT: [['d_snare_modern2', .3, 0, .2]], OHT: [['d_tambourine', .4, 0, .3]], TOM: [['d_tom_lo', .9, -2, -.2]], CRS: [['d_clash', .8, 0, 0]] },
    tribal: { KCK: [['d_tom_lo', 1, -7, 0], ['+KCK', .4, 0, 0]], SNR: [['d_conga', .85, 0, .2], ['d_frame_drum', .5, 2, -.2]], HAT: [['d_shaker', .4, 0, .35]], OHT: [['d_cabasa', .45, 0, -.35]], TOM: [['d_tom_hi', .9, -4, -.3]], CRS: [['d_gong', .5, 5, -.2]] },
    desert: { KCK: [['d_frame_drum', 1, -3, 0], ['+KCK', .3, 0, 0]], SNR: [['d_darbuka', .9, 0, .15]], HAT: [['d_tambourine', .3, 0, .35]], OHT: [['d_cabasa', .4, 0, -.3]], TOM: [['d_darbuka', .9, -5, -.2]], CRS: [['d_gong', .6, 3, 0]] },
    tavern: { KCK: [['d_bass_drum', .8, 3, 0], ['+KCK', .35, 0, 0]], SNR: [['d_frame_drum', .8, 3, .1], ['d_tambourine', .35, 0, .2]], HAT: [['d_tambourine', .28, 3, .35]], OHT: [['d_sleigh', .35, 0, -.3]], TOM: [['d_tom_hi', .8, 0, -.25]], CRS: [['d_cymbal', .5, 0, -.2]] },
    mine: { KCK: K_.rock, SNR: [['d_woodblock', .6, -3, .2], ['d_snare_rope', .5, 0, -.1]], HAT: [['d_claves', .28, 4, .35]], OHT: [['d_anvil', .35, 0, -.3]], TOM: [['d_cowbell', .45, -3, .3]], CRS: [['d_anvil', .6, -5, 0], ['d_cymbal', .4, 0, 0]] },
    iron: { KCK: [['d_kick_big', .9, 0, 0], ['+KCK', .6, 0, 0]], SNR: [['d_snare_modern', .7, -2, 0], ['d_anvil', .28, 0, .3]], HAT: [['d_hihat', .4, -2, .3]], OHT: [['d_anvil', .28, 3, -.3]], TOM: [['d_tom_lo', 1, -3, -.2]], CRS: [['d_clash', .7, -2, 0], ['d_gong', .4, 0, 0]] },
    soft: { KCK: [['d_bass_drum', .7, 0, 0]], SNR: [['d_frame_drum', .5, 0, .1]], HAT: [['d_shaker', .28, 0, .35]], OHT: [['d_triangle', .28, 0, .35]], TOM: [['d_conga', .5, -3, -.25]], CRS: [['d_mark_tree', .5, 0, -.2]] },
    toy: { KCK: [['d_bass_drum', .7, 5, 0]], SNR: [['d_snare_modern2', .5, 3, .1]], HAT: [['d_woodblock', .28, 5, .35]], OHT: [['d_triangle', .32, 0, -.35]], TOM: [['d_castanet', .6, 0, .25]], CRS: [['d_clash', .5, 3, 0]] },
    ritual: { KCK: [['d_bass_drum', 1, -4, 0], ['+KCK', .3, 0, 0]], SNR: [['d_frame_drum', .7, -4, 0], ['d_vibraslap', .18, 0, .3]], HAT: [['d_cabasa', .3, 0, .35]], OHT: [['d_sleigh', .3, -3, -.35]], TOM: [['d_tom_lo', .9, -5, -.2]], CRS: [['d_gong', .7, 0, 0]] }
  };
  const DREF = { d_hihat: .12, d_hihat_open: .12, d_shaker: .1, d_cabasa: .1, d_triangle: .09, d_mark_tree: .1 };
  function drum0(ac, out, t, name, g0, pan) {
    const d = kit()[name]; let b = kbuf[name]; if (!b || kbuf.ac !== ac) { if (kbuf.ac !== ac) { for (const x in kbuf) delete kbuf[x]; kbuf.ac = ac; } b = kbuf[name] = ac.createBuffer(1, d.length, SR); b.getChannelData(0).set(d); }
    const s = ac.createBufferSource(); s.buffer = b; const g = ac.createGain(); g.gain.value = (KVOL[name] || .7) * g0; s.connect(g);
    if (pan) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out);
    s.start(t); s.onended = () => { try { g.disconnect(); } catch (e) { } };
  }
  function drum(ac, dest, t, name, vol, kitName) {
    if (!kit()[name]) return false; const out = bus(ac, dest, 'noise');
    if (!NB || !ready()) { load(); drum0(ac, out, t, name, vol, KPAN[name]); return true; }
    const hits = (KITS[kitName] || KITS.battle)[name];
    for (const [id, g0, tune, pan] of hits) {
      if (id[0] === '+') { drum0(ac, out, t, id.slice(1), g0 * vol, pan); continue; } const z = Z[id] && Z[id][0]; if (!z) continue;
      const s = ac.createBufferSource(); s.buffer = zbuf(ac, z); s.playbackRate.value = Math.pow(2, (tune + (rnd() - .5) * .3) / 12); const g = ac.createGain(); g.gain.value = LEV.noise * g0 * vol * Math.min(9, (DREF[id] || .15) / z.v); s.connect(g); g.connect(seat(ac, dest, pan, 12000, .05)); s.start(t); s.onended = () => { try { g.disconnect(); } catch (e) { } };
    }
    return true;
  }
  // decode the instruments of a song before it starts, a little at a time
  function warm(ac, names, kitName) { if (!NB || !ready()) { load(); return; } const q = []; for (const n of names) { const P = patchOf(n); if (P) for (const l of P.L) for (const z of Z[l.s] || []) if (!z.buf || z.ac !== ac) q.push(z); } for (const k in KITS[kitName] || {}) for (const h of KITS[kitName][k]) for (const z of Z[h[0]] || []) if (!z.buf) q.push(z); const go = () => { const t0 = performance.now(); while (q.length && performance.now() - t0 < 5) zbuf(ac, q.shift()); if (q.length) setTimeout(go, 12); }; go(); }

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
    rune1: [B(0, .16, .6, 82, 180, 'triangle'), I(.02, 'harp_pluck', ['G4', 'C5'], .055, .5, .25), M(.05, .22, .2, 820, 2, 1.5)],
    rune2: [B(0, .16, .6, 94, 210, 'triangle'), I(.02, 'harp_pluck', ['A4', 'D5'], .055, .5, .25), M(.05, .22, .2, 940, 2, 1.5)],
    rune3: [B(0, .16, .6, 106, 240, 'triangle'), I(.02, 'harp_pluck', ['C5', 'F5', 'A5'], .055, .5, .25), M(.05, .22, .2, 1060, 2, 1.5)],
    rune4: [B(0, .16, .6, 118, 270, 'triangle'), I(.02, 'harp_pluck', ['D5', 'G5', 'B5'], .055, .5, .25), M(.05, .22, .2, 1180, 2, 1.5)],
    rune5: [B(0, .16, .6, 130, 300, 'triangle'), I(.02, 'harp_pluck', ['G5', 'C6', 'E6'], .055, .5, .25), M(.05, .22, .2, 1300, 2, 1.5)],
    rune_max: [B(0, .5, .8, 60, 240, 'triangle'), I(0, 'harp_pluck', ['C5', 'E5', 'G5', 'C6'], .06, .5, .35), I(.22, 'strings', ['C5', 'E5', 'G5'], .02, .45, .6), M(.24, .4, .3, 1046, 2, 1.8)],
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
  const TRIM = { die: .8, swing: 3, charge_n: 3, mon_bat: 2.5, mon_skeleton: 2.5, boom: .6, ult: .6, stone2: .65, secret: .75, stone: .85, hammer: .85, stone_fall: .8, stone_loss: .8, sword_hit: .85, charge_s_full: .85, drop_warn: .85, drop_land: .85, lightning: .9, zap: .9, perfect_block: .9 };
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

  return { bank, load, ready, warm, tempo, space, patches: () => Object.keys(PATCH), PATCH, KITS, ALIAS, Z, LEV, note, drum, fx, fxHas: n => !!FXS[n], orchestrate, has: n => !!V[n] || !!patchOf(n), voices: () => Object.keys(PATCH), V };
})();
if (typeof MSE !== 'undefined' && MSE.S && MSE.S.mix === 'super') SSE.load();
