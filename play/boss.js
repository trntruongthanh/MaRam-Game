// The three bosses: when they strike, the pose they hold while they do it, and the marks that warn of it.
// Read by game.js; names such as G, D, hurtHero, ring and sfx belong to game.js. Poses are drawn in design/art.js.
// Every attack has three parts: a wind-up with its own pose and a red mark, the blow, then a short rest in which the boss stands open.
const SWING = 82, CHARGE = { v: 230, t: .8, wide: 48 }, AIM_LOCK = .3; // reach of the axe; the sack man's charge; seconds before the charge when its line stops following you

const isSack = e => e.k === 'babi' || e.k === 'noel'; // the sack man, also when he is dressed up for Christmas (noel.js)
// which drawing of a monster to show right now
function lookOf(e) {
  if (isSack(e)) return e.dash > 0 ? e.k + '_dash' : e.wind > 0 ? e.k + (e.move === 'dash' ? '_wind' : '_lift') : e.hold > 0 ? e.pose.replace('babi', e.k) : e.k;
  if (e.k === 'moc') return e.open > 0 ? (e.hold > 0 ? 'moc_spit' : 'moc') : e.gape > 0 ? 'mocz_gape' : e.lift > 0 ? 'mocz_up' : e.hold > 0 ? 'mocz_slam' : 'mocz';
  if (e.k === 'chan') return e.wind > 0 ? (e.move === 'axe' ? 'chan_raise' : 'chan_lift') : e.hold > 0 ? e.pose : 'chan';
  return e.k;
}
const rest = (e, pose, t) => { e.pose = pose; e.hold = t; };

// each returns the direction and speed to walk with
function babiTick(e, dt, d, dx, dy, mx, my, v) { // throws his sacks one by one, then charges
  if (e.dash > 0) { if ((e.dash -= dt) <= 0) rest(e, 'babi_wind', .6); if (Math.random() < .5) puff(e.x - e.jx * 14, e.y, 'smoke', rand(3, 6), .5, -e.jx * 20, -10, '#b9a58c'); return [e.jx, e.jy, CHARGE.v]; }
  if (e.wind > 0) {
    if (e.move === 'dash' && e.wind > AIM_LOCK) { e.jx = dx / d; e.jy = dy / d; }
    if ((e.wind -= dt) <= 0) {
      if (e.move === 'dash') { e.dash = CHARGE.t; sfx('khan', e.x, e.y); }
      else { const q = .8; G.bad.push({ bag: 1, x: e.x, y: e.y - 30, vx: dx * .8 / q, vy: (dy * .8 + 30) / q, t: q, t0: q }); rest(e, 'babi_toss', .35); sfx('nem', e.x, e.y); }
    } return [0, 0, 0];
  }
  if (e.hold > 0) { e.hold -= dt; return [0, 0, 0]; }
  if ((e.act -= dt) <= 0) {
    if (e.bags > 0) { e.bags--; e.act = 3.6; e.move = 'bag'; e.wind = e.w0 = .55; } else { e.act = 1.3; e.move = 'dash'; e.wind = e.w0 = .8; e.jx = dx / d; e.jy = dy / d; sfx('babi', e.x, e.y); }
  } return [mx, my, v];
}
function mocTick(e, dt, d) { // rooted: roots strike at the hero, the open mouth is the weak moment
  [e.x, e.y] = MAP.boss; e.kx = e.ky = 0; e.t += dt; const rage = e.hp < e.max / 2; if (e.hold > 0) e.hold -= dt;
  if (e.open > 0) {
    e.open -= dt; if ((e.spit = (e.spit || 0) - dt) <= 0) { e.spit = rage ? .8 : 1.1; e.hold = .3; const n = rage ? 12 : 9, o = rand(0, TAU); for (let i = 0; i < n; i++) { const a = o + i / n * TAU; G.bad.push({ x: e.x, y: e.y - 20, vx: Math.cos(a) * 105, vy: Math.sin(a) * 105, t: 2.6, seed: 1 }); } sfx('ha_mieng', e.x, e.y); }
    if (e.open <= 0) e.act = rage ? 3.6 : 4.6;
  } else if (e.gape > 0) { if ((e.gape -= dt) <= 0) { e.open = 3.4; e.spit = .35; e.hold = 0; ring(e.x, e.y - 18, 60, '#ffa3b5'); } }
  else {
    if (e.lift > 0 && (e.lift -= dt) <= 0) { e.hold = .35; G.shake = Math.max(G.shake, 4); } // the arms come down as the roots break through
    if (!(e.lift > 0)) {
      if ((e.act -= dt) <= 0) { e.gape = .6; sfx('moc', e.x, e.y, .7); }
      else if ((e.root = (e.root ?? 1) - dt) <= 0) { e.root = rage ? .25 : .75; e.lift = .85; const p = G.p, m = moveDir(); for (const [x, y] of [[p.x, p.y], [p.x + m.x * 60, p.y + m.y * 60], [p.x + rand(-80, 80), p.y + rand(-80, 80)], ...(rage ? [[p.x + rand(-90, 90), p.y + rand(-90, 90)]] : [])]) G.warn.push({ x, y, r: 21, t: .85, t0: .85, dm: 22 }); }
    } else e.act -= dt;
  }
  if (d < 34) hurtHero(20, e.x, e.y);
}
function chanTick(e, dt, d, mx, my, v) { // axe up close, stomp from afar; below half health he walks through cover
  const rage = e.hp < e.max / 2; if (rage) v *= 1.3;
  if (rage) for (const s of [...SOLID]) if (Math.hypot(s.x - e.x, s.y - e.y) < s.r + 24) { SOLID.splice(SOLID.indexOf(s), 1); if (s.o) VILLAGE.props.splice(VILLAGE.props.indexOf(s.o), 1); mapDirty = true; burst(s.x, s.y - 14, ['#8c5a43', '#36875a', '#e3bd6c'], 24, 150); G.shake = 5; sfx('go', s.x, s.y); G.gridOld = 1; }
  if (e.wind > 0) {
    if ((e.wind -= dt) <= 0) {
      if (e.move === 'axe') { e.slash = .22; rest(e, 'chan_cut', rage ? .35 : .55); ring(e.x, e.y - 14, SWING, '#b4c1c3'); G.shake = 5; sfx('riu', e.x, e.y); if (d < SWING) hurtHero(40, e.x, e.y); e.act = rage ? .55 : .8; }
      else { rest(e, 'chan_stomp', rage ? .4 : .6); G.shake = 9; sfx('dam', e.x, e.y); chips(e.x, e.y, ['#5b3831', '#8c5a43', '#4e9a69'], 12, 130); for (let i = 0; i < (rage ? 2 : 1); i++) G.waves.push({ x: e.x, y: e.y, r: 10 - i * 60, v: 170, max: 260, dm: 25 }); for (const b of [...G.boxes]) if (dist(b, e) < 120) smash(b); e.act = rage ? 1.2 : 1.8; }
    } return [0, 0, 0];
  }
  if (e.slash > 0) e.slash -= dt; if (e.hold > 0) { e.hold -= dt; return [0, 0, 0]; }
  if ((e.act -= dt) <= 0) { if (d < 66) { e.move = 'axe'; e.wind = e.w0 = .6; } else if (d < 230) { e.move = 'stomp'; e.wind = e.w0 = .75; } }
  return [mx, my, v];
}

// ---------- drawing ----------
const hopOf = e => e.k === 'chan' && e.wind > 0 && e.move === 'stomp' && e.wind < .3 ? Math.sin((1 - e.wind / .3) * Math.PI) * 20 : 0; // he leaves the ground just before the stomp
function bossMarks(e) { // on the ground, under everyone's feet: fills up until the blow lands
  if (!(e.wind > 0)) return; const k = 1 - e.wind / e.w0;
  if (isSack(e) && e.move === 'dash') {
    const long = CHARGE.v * CHARGE.t + 24, h = CHARGE.wide, set = e.wind <= AIM_LOCK; g.save(); g.translate(e.x, e.y - 4); g.rotate(Math.atan2(e.jy, e.jx));
    g.fillStyle = 'rgba(216,67,79,.28)'; g.fillRect(0, -h / 2, long, h); g.fillStyle = 'rgba(255,122,107,.45)'; g.fillRect(0, -h / 2, long * k, h); g.strokeStyle = set ? '#fffaea' : '#ff7a6b'; g.lineWidth = set ? 2 : 1; g.strokeRect(0, -h / 2, long, h);
    g.fillStyle = set ? '#fffaea' : '#ff7a6b'; for (let x = 40; x < long - 10; x += 44) { g.beginPath(); g.moveTo(x + 9, 0); g.lineTo(x - 3, -9); g.lineTo(x + 1, 0); g.lineTo(x - 3, 9); g.fill(); } g.restore();
  }
  if (e.k === 'chan') {
    const r = e.move === 'axe' ? SWING : 34; g.fillStyle = 'rgba(216,67,79,.25)'; g.beginPath(); g.arc(e.x, e.y, r, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,122,107,.35)'; g.beginPath(); g.arc(e.x, e.y, r * k, 0, TAU); g.fill(); g.strokeStyle = '#ff7a6b'; g.lineWidth = 2; g.beginPath(); g.arc(e.x, e.y, r, 0, TAU); g.stroke();
  } g.lineWidth = 1;
}
function bossFx(e) { // on top of the boss
  if (e.k === 'chan' && e.slash > 0) { const k = 1 - e.slash / .22, a = (e.left ? Math.PI : 0) - Math.PI * .9 * (e.left ? -1 : 1), s = e.left ? -1 : 1; for (const [w, c, o] of [[16, '#b4c1c3', .45], [7, '#fffaea', .9]]) { g.globalAlpha = o * (1 - k * .7); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(e.x, e.y - 10, SWING - 14, a + s * k * 3.2, a + s * (k * 3.2 + 2.2), s < 0); g.stroke(); } g.globalAlpha = 1; g.lineWidth = 1; }
  if (e.k === 'moc' && e.gape > 0) light(e.x, e.y - 16, 30 + Math.round((1 - e.gape / .6) * 4) * 8, '255,130,160');
  if (isSack(e) && e.wind > 0 && e.move === 'dash') light(e.x, e.y - 42, 22, '255,110,90');
}
