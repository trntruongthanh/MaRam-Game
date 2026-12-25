// All music and sound effects, synthesised with Web Audio. No sound files.
// makeSound(ctx) -> { play(name, {pan, vol}), scene({track, heat, amb}), volume(music, sfx), tick(), duck(on) }
function makeSound(ac) {
  const sr = ac.sampleRate, rnd = (a, b) => a + Math.random() * (b - a), hz = m => 440 * 2 ** ((m - 69) / 12);
  // ---------- mixer ----------
  const out = ac.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 5; out.attack.value = .004; out.release.value = .16;
  const master = ac.createGain(); master.gain.value = .8; 
  const pre = ac.createGain(), soft = ac.createWaveShaper(); pre.gain.value = .5; // rounds off peaks, so several blasts at once do not crackle
  soft.curve = Float32Array.from({ length: 2049 }, (_, i) => { const y = (i / 1024 - 1) * 2, v = Math.abs(y); return Math.sign(y) * (v < .6 ? v : .6 + .35 * Math.tanh((v - .6) / .35)); }); out.connect(master).connect(pre).connect(soft).connect(ac.destination);
  const bus = v => { const g = ac.createGain(); g.gain.value = v; g.connect(out); return g; };
  const MUS = .46, SFX = 1.6, music = bus(MUS), sfx = bus(SFX), amb = bus(.9);
  const tone = ac.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 16000; tone.connect(music); // closes when the game is paused
  const room = ac.createConvolver(), roomIn = ac.createGain(); roomIn.gain.value = .28;
  { const n = sr * 1.3 | 0, b = ac.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; } room.buffer = b; roomIn.connect(room).connect(tone); }
  const NOISE = ac.createBuffer(1, sr * 2, sr); { const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

  // ---------- small voices ----------
  const env = (g, t, v, a, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function osc(to, t, type, f0, f1, d, v, a = .003) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + d); env(g, t, v, a, d); o.connect(g).connect(to); o.start(t); o.stop(t + a + d + .03); return o; }
  function noise(to, t, type, f0, f1, q, d, v, a = .002) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = NOISE; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + d); env(g, t, v, a, d); s.connect(f).connect(g).connect(to); s.start(t, rnd(0, 1.2)); s.stop(t + a + d + .03); }
  // plucked string (dan tranh), one cached buffer per note
  const STR = {};
  function string(m, bright = .5) {
    const key = m + '|' + bright; if (STR[key]) return STR[key]; const f = hz(m), N = Math.max(2, Math.round(sr / f)), n = sr * 1.5 | 0, b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), ring = new Float32Array(N); let lp = 0;
    for (let i = 0; i < N; i++) { lp += (Math.random() * 2 - 1 - lp) * (.35 + bright * .6); ring[i] = lp; }
    const loss = Math.pow(.001, 1 / (f * (m > 70 ? 1.1 : 1.9)));
    for (let i = 0, k = 0; i < n; i++) { const j = (k + 1) % N, y = ring[k]; d[i] = y * Math.min(1, i / 40) * Math.min(1, (n - i) / 2000); ring[k] = (ring[k] * .52 + ring[j] * .48) * loss; k = j; }
    let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] /= pk || 1;
    return STR[key] = { b, rate: f * (N + .48) / sr };
  }
  function pluck(to, t, m, v, bright, bend = 0) { const s = ac.createBufferSource(), g = ac.createGain(), k = string(m, bright); s.buffer = k.b; s.playbackRate.setValueAtTime(k.rate * 2 ** (-bend / 12), t); if (bend) s.playbackRate.linearRampToValueAtTime(k.rate, t + .09); g.gain.value = v; s.connect(g).connect(to); s.start(t); }
  function flute(to, t, m, d, v) { // bamboo flute: slides up into the note, vibrato grows
    const o = ac.createOscillator(), o2 = ac.createOscillator(), l = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), f = hz(m); o.type = 'triangle'; o2.type = 'sine';
    for (const [q, k] of [[o, 1], [o2, 2]]) { q.frequency.setValueAtTime(f * k * .945, t); q.frequency.exponentialRampToValueAtTime(f * k, t + .07); }
    l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * .009, t + Math.min(.5, d)); l.connect(lg); lg.connect(o.frequency);
    const h = ac.createGain(); h.gain.value = .22; o2.connect(h).connect(g); o.connect(g); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .06); g.gain.setValueAtTime(v, t + Math.max(.07, d - .1)); g.gain.linearRampToValueAtTime(.0001, t + d); g.connect(to); for (const q of [o, o2, l]) { q.start(t); q.stop(t + d + .02); }
    noise(to, t, 'bandpass', f * 2, f * 2, 1.5, Math.min(d, .25), v * .22, .02);
  }
  const drum = (to, t, v = .8, f = 125) => { osc(to, t, 'sine', f, f * .42, .34, v); noise(to, t, 'lowpass', 900, 200, .7, .06, v * .5); };
  const rim = (to, t, v = .3) => { osc(to, t, 'square', 420, 380, .035, v * .4); noise(to, t, 'bandpass', 1700, 1500, 3, .04, v); };
  const wood = (to, t, v = .3, f = 860) => { osc(to, t, 'sine', f, f * .93, .07, v); osc(to, t, 'triangle', f * 1.52, f * 1.45, .035, v * .4); };
  const shake = (to, t, v = .1) => noise(to, t, 'highpass', 6500, 7500, .7, .035, v);
  const bells = (to, t, v = .05) => { for (const f of [3150, 4200, 5300]) osc(to, t, 'sine', f * rnd(.99, 1.01), f, .11, v * .5); noise(to, t, 'highpass', 7200, 8200, .8, .06, v); }; // sleigh bells
  const gong = (to, t, v = .4, f = 180) => [1, 1.48, 2.09, 2.74, 3.61].forEach((k, i) => osc(to, t, 'sine', f * k * 1.015, f * k, 2.4 / (1 + i * .5), v / (1.4 + i)));

  // ---------- music: 16 steps a bar, digits are scale degrees, a-e go above 9 ----------
  const BAC = [0, 2, 5, 7, 9], NAM = [0, 3, 5, 7, 10];
  const TRACKS = {
    menu: { bpm: 72, root: 62, scale: NAM, bright: .35, tranh: ['5...7.8.7...5...', '4...5.7.5...3...', '5...7.8.a...9...', '8...7.5.4...5...'], sao: ['', '', '8.......7...5...', '7.......5.......'], bass: ['0.......3.......', '2.......1.......', '0.......4.......', '3.......0.......'], beat: ['m.......m.......'] },
    dinh: { bpm: 104, root: 62, scale: BAC, bright: .5, tranh: ['5.7.8.7.5.4.2.4.', '5.7.8.9.a...8.7.', '5.4.2.4.5...7.5.', '4.2.1.2.0...2.4.'], sao: ['', '', '', '', 'a.......9...8...', '7...8...a.......', '9...8...7...5...', '7.......5.......'], bass: ['0.....0.3.....3.', '0.....0.2.....2.', '1.....1.3.....3.', '3.....2.0.....0.'], beat: ['t..m..s.t.m.s.m.', 't..m..s.t.m.s.mm'], hot: ['..rs.s.sr.rs.srr'] },
    cho: { bpm: 122, root: 60, scale: BAC, bright: .7, tranh: ['7.78a.8.7.5.7...', '5.578.7.5.4.5...', '7.8.a.c.a.8.7.8.', '5.7.5.4.2.4.5...'], sao: ['', '', '', '', 'c...a.8.a.......', '8...a.8.7.......', 'a...c.a.8...7...', '5.......7.......'], bass: ['0...3...0...3.2.', '1...3...1...3.2.', '0...3...4...3.2.', '2...3...0...0...'], beat: ['t.s.m.s.t.sm..s.', 't.s.m.s.t.sm.mms'], hot: ['r..r.sr.r.srr.rs'] },
    tram: { bpm: 84, root: 57, scale: NAM, bright: .25, tranh: ['5.......8...7...', '....5.......4...', '3.......5...4...', '....2.......0...'], sao: ['', '', 'a...........9...', '8.......7.......', '', '', '7.......8.......', '5...............'], bass: ['0...............', '0.......1.......', '2...............', '1.......0.......'], beat: ['t.......m.....m.', 't.......m...m...'], hot: ['t..s..ts..t.s.tt'], drone: 1 },
    // the Christmas event: the refrain of Jingle Bells (1857, public domain) on a full major scale, with sleigh bells
    noel: { bpm: 100, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], bright: .75, tranh: ['9...9...9.......', '9...9...9.......', '9...b...7.....8.', '9...............', 'a...a...a.....a.', 'a...9...9...9.9.', '9...8...8...9...', '8.......b.......', '9...9...9.......', '9...9...9.......', '9...b...7.....8.', '9...............', 'a...a...a.....a.', 'a...9...9...9.9.', 'b...b...a...8...', '7...............'], sao: ['', '', '', '', '', '', '', '', '', '', '', '9.......b.......', 'a...............', '9...............', '', '7.......e.......'], bass: ['7...4...7...4...', '7...4...7...4...', '7...4...7...4...', '7...4...7...4...', '3...7...3...7...', '7...4...7...4...', '8...5...8...5...', '4...8...4...8...', '7...4...7...4...', '7...4...7...4...', '7...4...7...4...', '7...4...7...4...', '3...7...3...7...', '7...4...7...4...', '4...8...4...8...', '7...4...7.......'], beat: ['b...b...b...b...', 'b...b...b.b.b.b.'], hot: ['t...m...t.t.m...'] },
    boss: { bpm: 142, root: 57, scale: NAM, bright: .8, tranh: ['5.5.8.5.7.5.4.3.', '5.5.8.5.a.9.8.7.', '3.3.7.3.5.4.3.2.', '4.4.8.4.7.8.9.a.'], sao: ['', '', '', '', 'a...a...9...8...', '7.......8.......', 'a...c...a...9...', 'a...............'], bass: ['0.0.0.0.3.3.2.2.', '0.0.0.0.4.4.3.3.', '1.1.1.1.0.0.0.0.', '2.2.2.2.3.3.4.4.'], beat: ['t.rst.r.t.rsttrs', 't.rst.r.t.rrtttt'], hot: ['s.s.s.s.s.s.srsr'] }
  };
  const deg = (tr, c, shift = 0) => { const n = parseInt(c, 16); return tr.root + shift + tr.scale[n % tr.scale.length] + 12 * Math.floor(n / tr.scale.length) - 12; };
  const at = (list, bar) => list[bar % list.length] || '';
  function stepNotes(tr, bar, s, t, len, heat) { // everything that starts on one sixteenth
    const c = (at(tr.tranh, bar))[s], b = (at(tr.bass, bar))[s], f = (at(tr.sao, bar))[s], hit = (ch, v) => { if (ch === 't') drum(tone, t, .62 * v); if (ch === 'm') wood(tone, t, .17 * v, s % 8 ? 760 : 930); if (ch === 'r') rim(tone, t, .24 * v); if (ch === 's') shake(tone, t, .09 * v); if (ch === 'b') bells(tone, t, .05 * v); };
    if (c && c !== '.') { const m = deg(tr, c), g = ac.createGain(); g.gain.value = 1; g.connect(tone); g.connect(roomIn); pluck(g, t, m, .3, tr.bright, s % 8 === 0 && bar % 2 ? 2 : 0); if (s % 8 === 0) pluck(g, t + .035, m - 12, .16, tr.bright); }
    if (b && b !== '.') { const m = deg(tr, b, -12); pluck(tone, t, m, .34, .1); osc(tone, t, 'triangle', hz(m), hz(m), len * 3.2, .2, .008); }
    if (f && f !== '.') { const line = at(tr.sao, bar); let n = 1; while (s + n < 16 && line[s + n] === '.') n++; const g = ac.createGain(); g.connect(tone); g.connect(roomIn); flute(g, t, deg(tr, f, tr.root > 60 ? 0 : 12), n * len * .95, .1); }
    hit(at(tr.beat, bar)[s], 1); if (tr.hot && heat > .45) hit(at(tr.hot, bar)[s], .55 + heat * .4);
    if (tr.drone && s === 0 && bar % 2 === 0) for (const k of [-24, -17]) osc(tone, t, 'sawtooth', hz(tr.root + k), hz(tr.root + k) * 1.004, len * 30, .035, 1.2);
  }
  let cur = null, bar = 0, st = 0, next = 0, heat = 0, wantAmb = '';
  function tick() { // call often; writes notes a little ahead of time
    if (!cur) return; const len = 60 / TRACKS[cur].bpm / 4; if (next < ac.currentTime - .3) next = ac.currentTime + .05;
    while (next < ac.currentTime + .22) { stepNotes(TRACKS[cur], bar, st, next, len, heat); next += len; if (++st === 16) { st = 0; bar++; } }
  }

  // ---------- ambience ----------
  const loops = {};
  function loop(name, make) { if (loops[name]) return loops[name]; const g = ac.createGain(); g.gain.value = 0; g.connect(amb); make(g); return loops[name] = g; }
  const bed = (g, type, f, q, v) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), k = ac.createGain(); s.buffer = NOISE; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; k.gain.value = v; s.connect(b).connect(k).connect(g); s.start(); return b; };
  const AMB = {
    rain: () => loop('rain', g => { bed(g, 'highpass', 2400, .5, .1); bed(g, 'bandpass', 700, .6, .1); }),
    fog: () => loop('fog', g => { const b = bed(g, 'bandpass', 420, 2.5, .28), l = ac.createOscillator(), k = ac.createGain(); l.frequency.value = .13; k.gain.value = 180; l.connect(k).connect(b.frequency); l.start(); }),
    water: () => loop('water', g => { const b = bed(g, 'lowpass', 420, 1, .13), l = ac.createOscillator(), k = ac.createGain(); l.frequency.value = .32; k.gain.value = 190; l.connect(k).connect(b.frequency); l.start(); })
  };
  let nextBug = 0;
  function critters(kind) { // crickets everywhere, frogs in the swamp
    const t = ac.currentTime; if (t < nextBug) return; nextBug = t + rnd(1.1, 3.2); const p = ac.createStereoPanner(); p.pan.value = rnd(-.9, .9); p.connect(amb);
    if (kind === 'tram' && Math.random() < .5) for (let i = 0; i < 3; i++) osc(p, t + i * .17, 'sawtooth', 150, 105, .09, .035, .01); else { const f = rnd(3900, 4600); for (let i = 0; i < 5; i++) osc(p, t + i * .055, 'sine', f, f * .98, .028, .02, .006); }
  }
  function scene(o) {
    heat += ((o.heat || 0) - heat) * .05; if (o.track !== cur) { cur = o.track; bar = 0; st = 0; next = ac.currentTime + .12; }
    const key = (o.amb || []).join(); if (key !== wantAmb) { wantAmb = key; for (const k in AMB) if (key.includes(k) || loops[k]) AMB[k]().gain.setTargetAtTime(key.includes(k) ? 1 : 0, ac.currentTime, .6); }
    if (o.bugs) critters(o.bugs); tick();
  }

  // ---------- effects: each gets (destination, time) ----------
  const FX = {
    // guns: a sharp crack, a body and a short tail; pitch wanders so repeated shots do not sound copied
    ong: (g, t) => { const k = rnd(.92, 1.08); osc(g, t, 'sine', 620 * k, 170, .07, .5); osc(g, t, 'sine', 240 * k, 110, .09, .4); noise(g, t, 'bandpass', 1500 * k, 700, 2, .04, .35); noise(g, t + .03, 'lowpass', 900, 250, .7, .1, .16); },
    ong2: (g, t) => { FX.ong(g, t); osc(g, t + .02, 'triangle', 900, 1500, .08, .16); },
    bap: (g, t) => { const k = rnd(.88, 1.14); osc(g, t, 'triangle', 470 * k, 130, .05, .4); noise(g, t, 'highpass', 2600 * k, 1800, .8, .03, .3); osc(g, t, 'sine', 170 * k, 70, .06, .4); },
    bap2: (g, t) => { FX.bap(g, t); noise(g, t + .01, 'bandpass', 3800, 1600, 1.2, .07, .2); },
    ot: (g, t) => { const k = rnd(.92, 1.08); noise(g, t, 'highpass', 3000, 1500, .7, .025, .5); noise(g, t, 'lowpass', 3400 * k, 260, .8, .26, .85); osc(g, t, 'sine', 170 * k, 45, .2, .7); noise(g, t + .05, 'highpass', 5000, 7000, .7, .3, .13); },
    no: (g, t) => { pluck(g, t, 45, .7, .9); wood(g, t, .3, 300); noise(g, t + .01, 'bandpass', 3000, 700, 1.4, .22, .38); },
    no2: (g, t) => { FX.no(g, t); pluck(g, t + .03, 50, .5, .9); pluck(g, t + .06, 57, .4, .9); },
    sao: (g, t) => { const k = rnd(.96, 1.05); osc(g, t, 'sine', 1180 * k, 1760 * k, .09, .3); osc(g, t, 'triangle', 1770 * k, 2350 * k, .06, .16); osc(g, t + .05, 'sine', 2640 * k, 2900 * k, .12, .09); noise(g, t, 'bandpass', 5200, 3000, 4, .07, .16); },
    sao2: (g, t) => { FX.sao(g, t); osc(g, t + .03, 'sine', 1570, 2090, .13, .16); },
    loi: (g, t) => { noise(g, t, 'highpass', 2400, 900, .7, .03, .5); osc(g, t, 'sine', 160, 34, .42, 1); noise(g, t, 'lowpass', 1800, 110, .7, .34, .8); wood(g, t, .35, 420); noise(g, t + .12, 'lowpass', 420, 90, .7, .45, .25); },
    loi2: (g, t) => { FX.loi(g, t); osc(g, t + .06, 'sine', 120, 32, .34, .6); noise(g, t + .06, 'lowpass', 1300, 120, .7, .24, .45); },
    // melee: the swish, the heavy swish, the hit and a dart knocked away
    vung: (g, t) => { const k = rnd(.9, 1.15); noise(g, t, 'bandpass', 700 * k, 2800 * k, 1.6, .12, .5, .03); noise(g, t + .08, 'highpass', 4200, 2600, .8, .06, .14); },
    vung_nang: (g, t) => { noise(g, t, 'bandpass', 300, 1300, 1.3, .24, .65, .06); osc(g, t, 'sine', 90, 150, .2, .25, .05); },
    chem: (g, t) => { const k = rnd(.88, 1.15); noise(g, t, 'highpass', 2600 * k, 1400, .8, .04, .4); osc(g, t, 'sine', 200 * k, 60, .11, .6); osc(g, t, 'triangle', 1900 * k, 1500 * k, .07, .1); },
    gat: (g, t) => { osc(g, t, 'triangle', 2300, 2100, .16, .2); osc(g, t, 'sine', 3450, 3300, .12, .1); wood(g, t, .25, 700); },
    thao: (g, t) => { wood(g, t, .16, 520); noise(g, t + .03, 'bandpass', 1800, 900, 2, .08, .18); },
    nem: (g, t) => { noise(g, t, 'bandpass', 420, 1500, 1.4, .2, .45, .04); noise(g, t + .05, 'highpass', 6000, 7500, .8, .48, .1, .05); },
    cham: (g, t) => { wood(g, t, .3, rnd(420, 640)); noise(g, t, 'bandpass', 2600, 1200, 1.5, .04, .3); },
    chi_mang: (g, t) => { osc(g, t, 'triangle', 1560, 1540, .14, .2); osc(g, t, 'sine', 2340, 2320, .2, .1); noise(g, t, 'bandpass', 1200, 400, 1.2, .07, .5); },
    ulti: (g, t) => { noise(g, t, 'bandpass', 300, 3200, 1.2, .22, .6, .08); osc(g, t, 'sawtooth', 110, 440, .22, .22, .05); gong(g, t + .16, .5, 220); osc(g, t + .16, 'sine', 120, 38, .4, .8); },
    ulti_san: (g, t) => [0, 7, 12].forEach((k, i) => pluck(g, t + i * .06, 74 + k, .4, .9)),
    nap: (g, t) => { wood(g, t, .22, 620); wood(g, t + .07, .26, 880); },
    nay: (g, t) => osc(g, t, 'sine', 1500, 2100, .05, .24),
    trung: (g, t) => { const k = rnd(.8, 1.25); noise(g, t, 'bandpass', 900 * k, 500, 1.4, .04, .55); osc(g, t, 'sine', 210 * k, 110, .05, .25); },
    no_to: (g, t) => { // crack, deep thump, rolling rumble, then bits raining down
      const k = rnd(.9, 1.1); noise(g, t, 'highpass', 3200, 1200, .7, .04, .7); osc(g, t, 'sine', 135 * k, 26, .7, .85); osc(g, t, 'triangle', 70 * k, 30, .3, .5);
      noise(g, t, 'lowpass', 3000 * k, 80, .6, .6, .75); noise(g, t + .1, 'lowpass', 380, 60, .8, 1.1, .5, .06); for (let i = 0; i < 6; i++) { const q = t + rnd(.18, .75); noise(g, q, 'bandpass', rnd(1400, 3400), 900, 3, .03, rnd(.1, .22)); }
    },
    no_nho: (g, t) => { const k = rnd(.9, 1.15); noise(g, t, 'highpass', 3400, 1600, .7, .025, .5); osc(g, t, 'sine', 190 * k, 42, .28, .8); noise(g, t, 'lowpass', 2400 * k, 140, .7, .28, .7); },
    vo: (g, t) => { noise(g, t, 'highpass', 2200, 3600, .8, .09, .42); for (const f of [1900, 2650, 3400]) osc(g, t + rnd(0, .03), 'sine', f * rnd(.93, 1.07), f, .09, .1); noise(g, t, 'lowpass', 700, 200, .8, .08, .4); },
    go: (g, t) => { wood(g, t, .5, 330); noise(g, t, 'bandpass', 1100, 420, 1, .1, .5); },
    troi: (g, t) => { osc(g, t, 'sine', 980, 240, .3, .28, .01); osc(g, t, 'sine', 1470, 330, .24, .1, .02); },
    coc: (g, t) => { for (let i = 0; i < 4; i++) osc(g, t + i * .035, 'sawtooth', 190 - i * 18, 90, .045, .42); },
    chum: (g, t) => { FX.vo(g, t); osc(g, t + .04, 'sine', 420, 760, .28, .16, .03); },
    nhin: (g, t) => { noise(g, t, 'highpass', 3000, 1500, .6, .2, .3, .02); noise(g, t + .06, 'bandpass', 1800, 900, 1.5, .12, .22); wood(g, t + .08, .25, 300); },
    da: (g, t) => { noise(g, t, 'bandpass', 500, 1800, 1.2, .2, .45); osc(g, t, 'sine', 520, 190, .42, .22, .05); },
    den: () => {},
    ran: (g, t) => { noise(g, t, 'highpass', 4200, 6500, .8, .3, .3, .04); osc(g, t, 'sine', 700, 260, .16, .12); },
    cop: (g, t) => { osc(g, t, 'sawtooth', 160, 70, .4, .42, .04); noise(g, t, 'bandpass', 700, 260, 1.4, .36, .5, .04); },
    trang: (g, t) => { osc(g, t, 'triangle', 130, 210, .5, .3, .12); osc(g, t + .06, 'sine', 196, 98, .5, .2, .08); wood(g, t, .25, 240); },
    boss_chet: (g, t) => { osc(g, t, 'sawtooth', 170, 32, 1.5, .5, .02); noise(g, t, 'lowpass', 1600, 60, .7, 1.4, .7); gong(g, t + .2, .5, 140); },
    babi: (g, t) => { for (let i = 0; i < 4; i++) osc(g, t + i * .2, 'sawtooth', 175 - i * 12, 105, .15, .34, .02); },
    moc: (g, t) => { osc(g, t, 'sawtooth', 52, 92, .9, .4, .25); noise(g, t, 'bandpass', 260, 700, 3, 1, .5, .3); for (let i = 0; i < 6; i++) wood(g, t + rnd(.1, .9), .2, rnd(180, 320)); },
    chan: (g, t) => { osc(g, t, 'sawtooth', 135, 58, 1, .5, .08); osc(g, t, 'square', 92, 44, 1, .25, .08); noise(g, t, 'bandpass', 620, 260, 1.2, .9, .5, .08); },
    // the Christmas event
    noel: (g, t) => { for (let i = 0; i < 3; i++) { osc(g, t + i * .27, 'sawtooth', 128 - i * 8, 84, .2, .36, .03); noise(g, t + i * .27, 'bandpass', 520, 300, 1.6, .16, .3, .02); } bells(g, t + .1, .16); bells(g, t + .4, .16); },
    tuyet: (g, t) => { noise(g, t, 'lowpass', 2600, 500, .7, .22, .6); noise(g, t + .06, 'highpass', 4200, 6200, .7, .16, .2); osc(g, t, 'sine', 300, 110, .14, .3); },
    tinh: (g, t) => { [0, 4, 7].forEach((k, i) => osc(g, t + i * .06, 'square', hz(84 - k), hz(80 - k), .06, .1)); bells(g, t + .1, .2); },
    treo: (g, t) => { const k = [0, 4, 7, 12][Math.random() * 4 | 0]; osc(g, t, 'sine', hz(84 + k), hz(84 + k), .5, .22); osc(g, t, 'sine', hz(96 + k) * 1.003, hz(96 + k), .28, .09); bells(g, t, .08); },
    chuong: (g, t) => { [0, 4, 7, 12, 7, 12, 16].forEach((k, i) => { osc(g, t + i * .13, 'sine', hz(72 + k), hz(72 + k), 1.1, .2); osc(g, t + i * .13, 'sine', hz(84 + k) * 1.004, hz(84 + k), .7, .1); bells(g, t + i * .13, .12); }); gong(g, t, .3, 262); },
    dau: (g, t) => { osc(g, t, 'triangle', 330, 120, .16, .5); noise(g, t, 'lowpass', 1300, 300, .8, .1, .5); },
    chan_don: (g, t) => gong(g, t, .45, 620),
    tim_dap: (g, t) => { osc(g, t, 'sine', 72, 44, .12, .7); osc(g, t + .17, 'sine', 64, 40, .14, .5); },
    xu: (g, t) => { osc(g, t, 'square', 1320, 1320, .045, .12); osc(g, t + .05, 'square', 1980, 1980, .13, .12); },
    hoi: (g, t) => [0, 4, 7].forEach((k, i) => osc(g, t + i * .06, 'triangle', hz(72 + k), hz(72 + k), .2, .2)),
    nhat: (g, t) => [0, 5, 9, 12].forEach((k, i) => pluck(g, t + i * .05, 69 + k, .4, .8)),
    mua_do: (g, t) => { FX.xu(g, t); wood(g, t + .12, .25, 700); },
    ghep: (g, t) => { [0, 2, 5, 7, 9, 12, 14, 17].forEach((k, i) => pluck(g, t + i * .055, 62 + k, .42, .9)); gong(g, t + .46, .4, 330); },
    lan: (g, t) => noise(g, t, 'bandpass', 500, 1700, 1.3, .24, .8, .05),
    khan: (g, t) => { noise(g, t, 'bandpass', 700, 3400, 1.4, .14, .5, .04); noise(g, t + .13, 'highpass', 2600, 1500, .8, .06, .6); },
    mo: (g, t) => { for (let i = 0; i < 3; i++) wood(g, t + i * .13, .7 - i * .15, 540); },
    trong: (g, t) => { drum(g, t, 1.1, 105); drum(g, t + .2, .8, 105); gong(g, t, .2, 95); },
    tom: (g, t) => { noise(g, t, 'bandpass', 600, 2100, 1, .26, .6); osc(g, t + .04, 'sine', 260, 620, .13, .24); osc(g, t + .15, 'sine', 340, 780, .1, .15); },
    re: (g, t) => { noise(g, t, 'lowpass', 900, 200, .9, .18, .6); wood(g, t, .35, 210); },
    ha_mieng: (g, t) => { osc(g, t, 'sawtooth', 88, 150, .22, .28, .04); noise(g, t, 'bandpass', 900, 500, 2, .14, .3); },
    riu: (g, t) => { noise(g, t, 'bandpass', 3000, 500, 1.2, .18, .6, .03); osc(g, t + .1, 'sine', 130, 45, .22, .8); osc(g, t + .1, 'triangle', 1900, 1700, .16, .1); },
    dam: (g, t) => { osc(g, t, 'sine', 92, 26, .6, 1.1); noise(g, t, 'lowpass', 700, 80, .7, .5, .8); },
    ngoi: (g, t) => { for (let i = 0; i < 7; i++) osc(g, t + i * .1 * (1 - i * .06), 'square', 700 + i * 150, 760 + i * 150, .035, .17); },
    goi: (g, t) => { gong(g, t, .3, 420); [12, 9, 12].forEach((k, i) => flute(g, t + .1 + i * .17, 69 + k, .17, .16)); },
    mat: (g, t) => [7, 5, 3, 0].forEach((k, i) => flute(g, t + i * .19, 62 + k, .2, .15)),
    cuu: (g, t) => { [0, 2, 5, 7, 9, 12].forEach((k, i) => pluck(g, t + i * .07, 67 + k, .45, .8)); flute(g, t + .4, 86, .5, .13); },
    cong_mo: (g, t) => { noise(g, t, 'bandpass', 260, 520, 5, .7, .5, .1); noise(g, t + .35, 'bandpass', 420, 240, 6, .55, .35, .08); drum(g, t + .95, .5, 95); [0, 7, 12].forEach((k, i) => pluck(g, t + .6 + i * .12, 69 + k, .4, .6)); },
    cong_dong: (g, t) => { noise(g, t + .25, 'bandpass', 420, 230, 5, .4, .35, .06); drum(g, t + .72, .7, 85); },
    qua_cong: (g, t) => { noise(g, t, 'bandpass', 260, 2400, .9, .8, .4, .35); [0, 5, 7, 12].forEach((k, i) => flute(g, t + i * .13, 69 + k, .3, .13)); },
    vao_dem: (g, t) => { gong(g, t, .55, 130); drum(g, t + .02, .7, 95); },
    ga_gay: (g, t) => { for (const [d, a, b, l] of [[0, 520, 720, .13], [.17, 640, 760, .1], [.3, 700, 1020, .24], [.55, 1020, 560, .55]]) { osc(g, t + d, 'sawtooth', a, b, l, .13, .02); osc(g, t + d, 'triangle', a * 2, b * 2, l, .1, .02); } },
    sua: (g, t) => { for (let i = 0; i < 2; i++) { osc(g, t + i * .19, 'sawtooth', 430, 210, .08, .24); noise(g, t + i * .19, 'bandpass', 900, 600, 1.4, .07, .34); } },
    thang: (g, t) => { [0, 5, 7, 9, 12, 9, 12, 17].forEach((k, i) => { pluck(g, t + i * .14, 62 + k, .5, .8); pluck(g, t + i * .14, 50 + k, .3, .4); }); gong(g, t + 1.15, .6, 196); drum(g, t + 1.15, .9); },
    thua: (g, t) => { [10, 7, 5, 3, 0].forEach((k, i) => flute(g, t + i * .3, 57 + k, .32, .2)); gong(g, t + 1.5, .5, 98); },
    chuoi: (g, t) => [0, 4, 7, 12, 16].forEach((k, i) => { osc(g, t + i * .055, 'square', hz(74 + k), hz(74 + k), .1, .1); pluck(g, t + i * .055, 62 + k, .35, .9); }),
    set: (g, t) => { noise(g, t, 'highpass', 5200, 900, .7, .12, .5); noise(g, t + .03, 'lowpass', 1500, 90, .7, .45, .6); osc(g, t, 'sawtooth', 900, 60, .12, .2); },
    can: (g, t) => { osc(g, t, 'sawtooth', 300, 140, .07, .3); noise(g, t, 'bandpass', 1500, 700, 2, .05, .4); },
    nghe: (g, t) => { osc(g, t, 'sawtooth', 210, 290, .16, .16, .04); osc(g, t + .15, 'sawtooth', 290, 190, .3, .16, .02); },
    chip: (g, t) => { for (let i = 0; i < 3; i++) osc(g, t + i * .08, 'triangle', 1500, 2100, .05, .14, .01); },
    gam: (g, t) => { osc(g, t, 'sawtooth', 130, 70, .55, .24, .05); osc(g, t + .04, 'sawtooth', 190, 95, .45, .12, .05); noise(g, t, 'lowpass', 700, 260, .8, .5, .3, .06); },
    phuong: (g, t) => { for (const [d, a, b, l] of [[0, 900, 1500, .2], [.18, 1500, 1200, .16], [.34, 1300, 1900, .4]]) { osc(g, t + d, 'triangle', a, b, l, .16, .03); osc(g, t + d, 'sine', a * 1.5, b * 1.5, l, .08, .03); } },
    bam: (g, t) => wood(g, t, .22, 760)
  };
  // shortest gap between two of the same sound, so a crowd does not turn into noise
  const GAP = { bap: .055, trung: .05, troi: .06, xu: .045, nay: .05, no_to: .07, no_nho: .06, cham: .06, chi_mang: .07, bap2: .05, vo: .06, re: .09, tim_dap: .8 }, last = {};
  function play(name, { pan = 0, vol = 1, t } = {}) {
    const now = t ?? ac.currentTime; if (!FX[name] || vol < .03 || now - (last[name] ?? -9) < (GAP[name] || .035)) return; last[name] = now;
    const g = ac.createGain(), p = ac.createStereoPanner(); g.gain.value = vol; p.pan.value = Math.max(-.85, Math.min(.85, pan)); g.connect(p).connect(sfx); FX[name](g, now + .001); setTimeout?.(() => { p.disconnect(); }, 4000);
  }
  return {
    ac, play, scene, tick, names: Object.keys(FX), tracks: Object.keys(TRACKS),
    volume(m, s) { const t = ac.currentTime; music.gain.setTargetAtTime(MUS * m * m, t, .05); sfx.gain.setTargetAtTime(SFX * s * s, t, .05); amb.gain.setTargetAtTime(.9 * s * s, t, .05); },
    duck(on) { tone.frequency.setTargetAtTime(on ? 700 : 16000, ac.currentTime, .12); },
    render(track, seconds, h) { let t = .05, b = 0, s = 0; const len = 60 / TRACKS[track].bpm / 4; while (t < seconds) { stepNotes(TRACKS[track], b, s, t, len, h); t += len; if (++s === 16) { s = 0; b++; } } }
  };
}
