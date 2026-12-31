'use strict';
// ===== A voice of its own for every monster =====
// Each kind: how it sounds | its pitch in Hz | how quickly it goes. No two share the first two, so no two sound alike.
// A voice is heard when it notices somebody, when it is wounded and, lower and longer, when it falls. Synthesized: no recordings.
const CRIES = {
  bat: 'chirp 2400 1.3', skeleton: 'rattle 4200 1', wolf: 'howl 330 1', mummy: 'moan 130 .8', dragon: 'roar 95 .8', ghost: 'wail 640 .8', spider: 'hiss 5200 1.3', gremlin: 'cackle 720 1.3',
  snake: 'hiss 3600 .8', zombie: 'moan 95 1', blob: 'gurgle 180 .8', yeti: 'roar 140 1', gargoyle: 'grind 110 .8', vampire: 'wail 420 1.1', imp: 'cackle 950 1.5', goblin: 'snort 380 1.3',
  troll: 'roar 75 .7', minotaur: 'snort 120 .8', rat: 'chirp 1700 1.6', scorpion: 'click 2600 1.4', warlock: 'chant 220 .9', serpent: 'hiss 2400 .6', golem: 'grind 60 .6', reaper: 'wail 210 .6',
  magmacrawler: 'crackle 900 .8', hellhound: 'howl 190 1.3', frostwraith: 'chime 1500 .7', crystalbeetle: 'chime 2200 1.4', treant: 'grind 160 .5', bloodcrow: 'screech 1300 1.2',
  cryptcrawler: 'click 1400 1', bonehound: 'howl 250 1.5', giantcrab: 'click 800 .8', corsair: 'moan 170 1.3', giantscarab: 'buzz 150 1.2', jackal: 'howl 420 1.2',
  cavecrawler: 'click 3400 1.7', goblinsapper: 'snort 520 1.6', firedrake: 'roar 210 1.2', dragonwhelp: 'screech 900 1.4', plaguetoad: 'gurgle 110 1.1', giantleech: 'gurgle 260 .6',
  possessedarmor: 'clank 190 .8', bloodhound: 'howl 150 .8', electriceel: 'zap 1100 1.4', tentaclehorror: 'gurgle 70 .5', spellbook: 'chant 520 1.5', familiar: 'chime 980 1.1',
  clockwork: 'clank 420 1.6', ironhound: 'clank 130 1', centipede: 'click 2000 2', broodweaver: 'screech 700 .7', sunsentinel: 'chime 620 .6', moonguardian: 'chime 420 .5',
  cursedpuppet: 'rattle 1800 1.8', jester: 'cackle 560 .9', shadowstalker: 'hiss 1200 .5', voideye: 'zap 300 .5',
  // the seventeen bosses, in the order of their worlds: deeper, far longer, with a rumble under them
  boss_0: 'roar 62 .45', boss_1: 'roar 115 .5', boss_2: 'grind 48 .4', boss_3: 'wail 150 .45', boss_4: 'gurgle 55 .35', boss_5: 'chant 165 .5', boss_6: 'snort 240 .6', boss_7: 'roar 70 .35', boss_8: 'gurgle 88 .42',
  boss_9: 'wail 300 .55', boss_10: 'howl 90 .4', boss_11: 'chant 110 .45', boss_12: 'clank 95 .6', boss_13: 'screech 430 .5', boss_14: 'chime 330 .4', boss_15: 'cackle 340 .55', boss_16: 'zap 130 .35'
};
const MonsterVoices = {
  // the sounds that make up one cry: p is its pitch, d a unit of time
  ops(kind, p, d, T, N) {
    const R = (n, f) => Array.from({ length: n }, (_, i) => f(i));
    return ({
      chirp: () => R(2, i => T('p12', p, p * (i ? .75 : 1.35), .06 * d, .3, i * .08 * d)),
      rattle: () => R(4, i => N(.028 * d, .5, 'highpass', p + (i % 2) * 600, i * .055 * d)),
      howl: () => [T('saw', p, p * 1.7, .18 * d, .3), T('saw', p * 1.7, p * 1.55, .2 * d, .3, .18 * d), T('saw', p * 1.55, p * .9, .22 * d, .24, .38 * d)],
      moan: () => [T('tri', p, p * 1.18, .28 * d, .7), T('tri', p * 1.18, p * .8, .34 * d, .65, .28 * d), N(.5 * d, .12, 'lowpass', p * 4)],
      roar: () => [T('saw', p * 1.6, p * .7, .5 * d, .45), T('p50', p, p * .55, .5 * d, .3, .03), N(.5 * d, .5, 'lowpass', p * 9)],
      wail: () => [T('tri', p, p * 1.45, .22 * d, .45), T('tri', p * 1.45, p * .95, .3 * d, .4, .22 * d), T('p12', p * 2.02, p * 1.4, .4 * d, .1, .1)],
      hiss: () => [N(.34 * d, .45, 'highpass', p), N(.16 * d, .25, 'bandpass', p * .7, .05)],
      cackle: () => R(5, i => T('p25', p * (1 + (i % 2) * .3) * (1 - i * .05), p * (.9 - i * .05), .045 * d, .3, i * .06 * d)),
      grind: () => [N(.5 * d, .6, 'lowpass', p * 7), T('p25', p, p * .85, .45 * d, .25), N(.1 * d, .4, 'bandpass', p * 14, .2 * d)],
      gurgle: () => R(4, i => T('tri', p * (1 + i % 2), p * (1.6 + i % 2), .07 * d, .55, i * .08 * d)),
      snort: () => [N(.09 * d, .55, 'bandpass', p * 3), T('saw', p, p * .7, .12 * d, .35, .02), N(.07 * d, .45, 'bandpass', p * 4, .15 * d), T('saw', p * 1.1, p * .8, .1 * d, .3, .15 * d)],
      click: () => R(5, i => T('p50', p * (1 + (i % 3) * .12), p * .6, .014 * d, .35, i * .045 * d)),
      chant: () => R(3, i => T('p25', p * [1, 1.19, .89][i], p * [1, 1.19, .89][i], .13 * d, .28, i * .14 * d)),
      crackle: () => R(6, i => N(.02 * d, .5 - i * .05, 'highpass', p * (1 + (i * 7) % 4), i * .05 * d, true)),
      chime: () => R(3, i => T('tri', p * [1, 1.5, 2.01][i], p * [1, 1.5, 2.01][i], (.34 - i * .06) * d, .32 - i * .07, i * .06 * d)),
      screech: () => [T('p12', p, p * 1.9, .1 * d, .35), T('p12', p * 1.9, p * 1.1, .2 * d, .35, .1 * d), N(.2 * d, .2, 'bandpass', p * 3)],
      buzz: () => R(6, i => T('saw', p * (1 + (i % 2) * .08), p, .04 * d, .3, i * .042 * d)),
      clank: () => [T('p25', p * 2.76, p * 2.7, .16 * d, .2), T('p50', p, p * .98, .2 * d, .25), N(.03, .6, 'highpass', 3000), N(.03, .4, 'highpass', 2500, .14 * d)],
      zap: () => R(5, i => T('p12', p * (i % 2 ? 2.4 : 1), p * (i % 2 ? .8 : 1.9), .05 * d, .3, i * .05 * d))
    })[kind]();
  },
  build() {
    if (typeof MSE === 'undefined' || !MSE.FX) return;
    const T = (w, f0, f1, d, v, at) => ({ w: { p12: 'p12', p25: 'p25', p50: 'p50', tri: 'tri', saw: 'saw' }[w], f: [f0, f1], d, v, at: at || 0 }), N = (d, v, ft, fz, at, short) => ({ n: 1, d, v, f: [ft, fz], at: at || 0, short });
    for (const id in CRIES) {
      const [kind, p, rate] = CRIES[id].split(' '), d = 1 / +rate, big = id.startsWith('boss_');
      const under = (len, v) => big ? [T('saw', Math.max(36, +p * .5), 32, len, v)] : [];
      MSE.FX['v_' + id] = { p: big ? 3 : 1, ch: 'A', cd: .25, ops: MonsterVoices.ops(kind, +p, d, T, N).concat(under(.5 * d, .3)) };
      MSE.FX['vh_' + id] = { p: big ? 3 : 2, ch: 'A', cd: .3, ops: MonsterVoices.ops(kind, +p * 1.22, d * .55, T, N).concat(under(.2 * d, .25)) };      // wounded: higher and short
      MSE.FX['vd_' + id] = { p: 3, ch: 'A', cd: .2, ops: MonsterVoices.ops(kind, +p * .7, d * 1.35, T, N).concat([T('tri', +p > 600 ? 300 : +p, 45, .3 * d + .12, .3, .28 * d)], under(.8 * d, .32)) };   // falling: lower, longer, and down
    }
  }
};
MonsterVoices.build();
