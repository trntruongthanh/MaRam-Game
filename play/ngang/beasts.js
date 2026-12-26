// Monsters, the three bosses, what they throw, companions and the charms that work by themselves.
function newFoe(k, x, y, more) {
  const f = FOES[k], n = R.night, risk = R.path?.n === n ? RISKS[R.path.risk] : {}, hp = f.hp * (f.boss ? bossTough(n) : tough(n)) * D().hp * (f.boss ? 1 : risk.hp || 1);
  return { k, x, y, hx: x, hy: y, vx: 0, vy: 0, w: f.w, h: f.h, hp, max: hp, dm: f.dm * sting(n) * D().dm * (risk.dm || 1), face: -1, t: rand(0, 3), st: 'idle', s: 0, cd: rand(.2, .8), stun: 0, burn: 0, chill: 0, flash: 0, poise: 0, tough: 0, see: 0, land: 0, sub: k === 'da' ? 1 : 0, ...more };
}
function hurtFoe(e, dm, kb = 0, crit, stun, more = {}) {
  const f = FOES[e.k]; if (!awake(e) || e.hp <= 0 && e.st !== 'down') return; if (e.k === 'moc' && !e.open) dm *= .35; e.hp -= dm; e.flash = .09; e.see = e.see || 1; if (dm >= 1) num(dm, e.x, e.y - e.h - 8, crit ? '#ffc42e' : e.k === 'moc' && !e.open ? '#8fa0b8' : '#fffaea', crit ? 2 : 1);
  if (!more.quiet) { burst(e.x - Math.sign(kb) * e.w * .5, chest(e), [...f.blood, '#fffaea'], crit ? 12 : 6, crit ? 170 : 110); if (G.cuts.length < 30) G.cuts.push({ x: e.x, y: chest(e), a: rand(-.6, .6) + (kb < 0 ? Math.PI : 0), t: 0, l: .16, c: crit ? '#ffc42e' : '#fffaea', z: crit ? 34 : 22 }); if (h.orange > 0) { const n = Math.min(h.orange, Math.max(2, Math.min(dm, 60) * .22)); h.hp = Math.min(maxHp(), h.hp + n); h.orange -= n; } }
  if (more.burn) e.burn = Math.max(e.burn, more.burn); if (more.chill) e.chill = Math.max(e.chill, more.chill); if (e.st === 'down') return fell(e, kb, more);
  if (e.hp <= 0) return e.k === 'trang' && !e.rose && !e.elite ? lieDown(e) : fell(e, kb, more);
  if (f.boss) { if (e.st !== 'daze') e.poise += dm; if (e.poise > f.daze * bossTough(R.night) * D().hp && e.st !== 'air' && e.st !== 'daze') { e.poise = 0; e.st = 'daze'; e.s = 1.9; e.pose = e.k; say(f.n + ' choáng!', 1200); sfx('mo', e.x); shake(5); } return; }
  if (!kb && !stun) return; if ((e.tough > 0 || e.elite) && !stun) { e.vx += kb * .2; return; } if (e.st === 'fuse') { e.vx = kb * 1.2; return; } e.vx = kb * (e.elite ? .5 : 1); if (!f.fly && Math.abs(kb) > 150) e.vy = -120; else if (f.fly) e.vy = -30;
  e.poise++; if (e.poise > (R.night > 10 ? 2 : R.night > 5 ? 3 : 4)) { e.poise = 0; e.tough = 1.3; } e.st = 'hurt'; e.s = .24; if (stun) e.stun = Math.max(e.stun, stun);
}
function lieDown(e) { e.rose = 1; e.st = 'down'; e.s = 2.4; e.hp = 0; e.vx = 0; e.stun = 0; e.burn = 0; sfx('trang', e.x, .7); if (!G.toldDown) { G.toldDown = 1; say('Đánh thêm một cái kẻo nó sống dậy!', 1900); } }
function fell(e, kb, more = {}) {
  const f = FOES[e.k]; if (f.boss) { e.st = 'dead'; e.s = 0; e.hp = 0; G.slow = 1.4; G.fight = 0; for (const k of ['bad', 'waves', 'rocks', 'roots', 'pools']) G[k] = []; shake(12); freeze(.16); sfx('boss_chet'); R.kills++; return; }
  const i = G.foes.indexOf(e); if (i < 0) return; G.foes.splice(i, 1); R.kills++; sfx(e.k, e.x); sfx('vo', e.x, .5); burst(e.x, chest(e), f.blood, e.elite ? 40 : 22, 190); for (let i = 0; i < 4; i++) puff(e.x, chest(e), rand(4, 8), .5, rand(-40, 40) + kb * .2, -rand(10, 40), '#cfd6dc'); ring(e.x, chest(e), 26, '#fffaea', .2); freeze(e.elite ? .14 : .05); if (e.quiet) return;
  dropCoins((f.coin || 1) * (e.elite ? 6 : 1), e.x, e.y - 8); if (Math.random() < .08) drop('tim', e.x, e.y - 8); else if (Math.random() < (G.mood === 'suong' ? .12 : .06)) drop(rollItem(), e.x, e.y - 8); if (e.elite) { drop('buala', e.x, e.y - 8); drop('oc', e.x, e.y - 8); drop('oc', e.x, e.y - 8); } else if (Math.random() < .06) drop('oc', e.x, e.y - 8);
  if (e.gear) { drop('gear', e.x, e.y - 8, { gear: e.gear }); ring(e.x, e.y - 16, 60, RANKS[e.gear.rk].c, .4); foundPet(e.elite ? 'leader' : 'carrier', e); }
  if (e.k === 'chum') for (const d of [-1, 1]) G.foes.push(newFoe('troi', e.x + d * 10, e.y - 16, { vx: d * 90, vy: -90, hp: 12 * tough(R.night), max: 12 * tough(R.night), see: 1, cd: 1, quiet: 1, small: 1 }));
  if (more.drain) heal(more.drain); if (lv('noxac') && !more.chained && Math.random() < .25 * lv('noxac')) explode(e.x, chest(e), 44, 26 * might(R.night), { chained: 1 }); if (lv('hutm') && ++G.combo % 12 === 0) heal(5 * lv('hutm'));
}
function foundPet(from, e) { const some = Object.keys(PETS).some(k => PETS[k].rk && petOwned(k)); if (some && Math.random() > PET_DROP[from]) return; drop('pet', e.x, e.y - 8, { pet: rollPet(from === 'boss' ? bossOdds() : from === 'leader' ? (R.night > 10 ? 'late' : 'lead') : oddsNow()) }); }

// ---------- monsters ----------
const winding = () => G.foes.filter(e => e.st === 'wind').length - (R.night > 10 ? 2 : R.night > 5 ? 1 : 0), go = (e, st, s) => { e.st = st; e.s = e.s0 = s; e.did = false; };
const bite = (e, r = 3) => { if (!e.did && box(h, e.x - e.w - r, e.y - e.h, e.x + e.w + r, e.y + 2) && hurtHero(e.dm, e.x)) e.did = true; };
const walk = (e, v) => { const d = Math.sign(v); if (!d) { e.vx = 0; return; } e.face = d; const ahead = e.x + d * (e.w + 6); e.vx = groundBelow(ahead, e.y - 4) - e.y > 40 || at(ahead, e.y - 4) === 4 || at(ahead, e.y + 20) === 6 || at(ahead, e.y + 4) === 6 ? 0 : v; };
function roam(e, v) { if (e.cd <= 0) { e.cd = rand(1, 2.4); e.go = Math.random() < .4 ? 0 : Math.abs(e.x - e.hx) > 50 ? Math.sign(e.hx - e.x) : pick([-1, 1]); } walk(e, (e.go || 0) * v); }
const MIND = { // each gets what it needs: a the distance to the hero, to the side he is on, seen, dx, dy
  coc(e, { a, to, seen, dx }) {
    if (e.st === 'wind') { e.vx = 0; if (e.s <= 0) { go(e, 'leap', 2); e.vx = clamp(dx * 1.9, -250, 250) || to * 60; e.vy = -245; e.y -= 1; e.ground = false; sfx('coc', e.x); } }
    else if (e.st === 'leap') { bite(e); if (e.ground) { go(e, 'rest', .75); e.vx = 0; e.land = .2; dust(e.x, e.y, 5, 50); } }
    else if (e.st === 'rest') { e.vx = 0; if (e.s <= 0) { e.st = 'idle'; e.cd = rand(.3, .8); } }
    else if (e.ground) { e.vx = 0; if (e.see) { e.face = to; if (seen && a < 125 && e.cd <= 0 && winding() < 2) go(e, 'wind', .46); else if (e.cd <= .1 && a > 60) { walk(e, to * 95); if (e.vx) e.vy = -150; e.cd = .55; } } else if (e.cd <= 0) { e.cd = rand(.9, 1.7); if (Math.abs(e.x - e.hx) > 44) e.face = Math.sign(e.hx - e.x); else if (Math.random() < .4) e.face *= -1; if (floorAt(e.x + e.face * 34, e.y)) { e.vx = e.face * 55; e.vy = -120; } } }
  },
  nhin(e, { a, to, seen, dx, dy }, dt) {
    if (e.see) e.face = to; if (e.ground && e.st !== 'hop') e.vx *= 1 - 10 * dt;
    if (e.st === 'wind') { if (e.s <= 0) { const l = Math.hypot(dx, dy) || 1; for (const u of e.elite ? [-.22, 0, .22] : [0]) { const q = Math.atan2(dy + 6, dx) + u; G.bad.push({ x: e.x + e.face * 14, y: e.y - 28, vx: Math.cos(q) * 215, vy: Math.sin(q) * 215, dm: e.dm, t: 2.6 }); } sfx('nhin', e.x); go(e, 'rest', .5); e.cd = rand(1.1, 1.7); } }
    else if (e.st === 'rest' || e.st === 'hop') { if (e.s <= 0 && e.ground) e.st = 'idle'; }
    else if (e.see && e.ground) { if (a < 50 && Math.abs(dy) < 40 && floorAt(e.x - to * 46, e.y) && !(e.hopT > e.t)) { e.vx = -to * 165; e.vy = -190; e.hopT = e.t + 1.8; go(e, 'hop', .25); } else if (seen && e.cd <= 0 && winding() < 2) go(e, 'wind', .62); }
  },
  troi(e, { a, to, seen, dx, dy }, dt) { // flies through anything: circles, glows, then darts at you
    if (e.st === 'wind') { e.vx *= 1 - 6 * dt; e.vy *= 1 - 6 * dt; if (e.s > .14) e.aim = Math.atan2(dy, dx); if (e.s <= 0) { go(e, 'dash', .46); e.vx = Math.cos(e.aim) * 300; e.vy = Math.sin(e.aim) * 300; sfx('troi', e.x); } }
    else if (e.st === 'dash') { if (!e.did && box(h, e.x - e.w, e.y - e.h, e.x + e.w, e.y) && hurtHero(e.dm, e.x)) e.did = true; if (Math.random() < .5) puff(e.x, e.y - 12, 4, .3, 0, 0, '#8fe0d2'); if (e.s <= 0) go(e, 'rest', .8); }
    else if (e.st === 'rest') { e.vx *= 1 - 3 * dt; e.vy *= 1 - 3 * dt; if (e.s <= 0) { e.st = 'idle'; e.cd = rand(.5, 1.1); } }
    else { hover(e, to, 78, 34, 120, dt); if (seen && e.cd <= 0 && a < 130 && winding() < 2) go(e, 'wind', .55); }
  },
  den(e, { a, to, dy }, dt) { // comes close and blows up; everything near it suffers, its friends too
    if (e.st === 'fuse') { e.vx *= 1 - 3 * dt; e.vy *= 1 - 5 * dt; if (e.s <= 0) { const i = G.foes.indexOf(e); if (i >= 0) G.foes.splice(i, 1); R.kills++; dropCoins(1, e.x, e.y); explode(e.x, chest(e), 54, 40 * might(R.night), {}); if (h.safe <= 0 && inRound(h, e.x, chest(e), 46)) hurtHero(e.dm, e.x); } }
    else { hover(e, to, 12, 8, e.see ? 100 : 50, dt); if (e.see && a < 34 && Math.abs(dy) < 34) { go(e, 'fuse', .8); sfx('den', e.x); } }
  },
  chum(e, { a, to, seen, dx }) {
    if (e.st === 'wind') { e.vx = 0; if (e.s <= 0) { go(e, 'leap', 2); e.vx = clamp(dx * 1.6, -190, 190); e.vy = -270; e.y -= 1; e.ground = false; } }
    else if (e.st === 'leap') { if (e.ground) { go(e, 'rest', 1); e.vx = 0; e.land = .25; shake(4); sfx('chum', e.x); sfx('dam', e.x, .5); dust(e.x, e.y, 10, 110); ring(e.x, e.y - 5, 44, '#dd8f66', .28); if (box(h, e.x - 42, e.y - 24, e.x + 42, e.y + 4)) hurtHero(e.dm, e.x); if (e.elite) for (const d of [-1, 1]) G.waves.push({ x: e.x + d * 20, y: e.y, d, v: 150, t: 0, dm: e.dm * .8 }); } }
    else if (e.st === 'rest') { e.vx = 0; if (e.s <= 0) { e.st = 'idle'; e.cd = rand(.4, .9); } }
    else if (e.see) { e.face = to; walk(e, a > 30 ? to * 42 : 0); if (seen && a < 95 && e.cd <= 0 && winding() < 2 && e.ground) go(e, 'wind', .58); } else roam(e, 24);
  },
  da(e, { a, to, dy }) { // glides under the ground, comes up at your feet
    if (e.sub > 0) { if (e.st === 'wind') { e.vx = 0; if (Math.random() < .3) puff(e.x + rand(-10, 10), e.y, rand(2, 4), .4, 0, -30, '#54bcb0'); if (e.s <= 0) { e.sub = 0; go(e, 'up', 2); e.vy = -170; sfx('da', e.x); burst(e.x, e.y - 6, ['#54bcb0', '#e2fff0', '#17585c'], 20, 170, 100); if (h.safe <= 0 && box(h, e.x - 20, e.y - 44, e.x + 20, e.y + 4)) hurtHero(e.dm, e.x); } } else { walk(e, e.see && a > 8 ? to * 105 : 0); if (Math.random() < .12) puff(e.x, e.y - 1, 3, .4, 0, -14, '#54bcb0'); if (e.see && a < 20 && Math.abs(dy) < 44 && e.cd <= 0) { go(e, 'wind', .5); } } return; }
    if (e.st === 'up') { walk(e, e.s < 1.4 && a > 18 ? to * 60 : 0); if (e.s < 1.4 && a < 26 && !e.hit2) { e.hit2 = 1; go(e, 'grab', .42); } if (e.s <= 0) { e.sub = 1; e.st = 'idle'; e.cd = .9; e.hit2 = 0; burst(e.x, e.y - 4, ['#54bcb0', '#17585c'], 10, 90); } }
    else if (e.st === 'grab') { e.vx = 0; if (e.s <= 0) { if (h.safe <= 0 && box(h, e.x + (e.face > 0 ? -4 : -34), e.y - 40, e.x + (e.face > 0 ? 34 : 4), e.y)) hurtHero(e.dm, e.x); go(e, 'up', 1.1); sfx('ngoi', e.x, .6); } } else go(e, 'up', .8);
  },
  ran(e, { a, to, seen, dx, dy }) { // spits venom in an arc; it stays on the ground for a while
    if (e.see) e.face = to; if (e.st === 'wind') { e.vx = 0; if (e.s <= 0) { for (const v of e.elite ? [.8, 1, 1.2] : [1]) { const t = .75; G.bad.push({ x: e.x + e.face * 14, y: e.y - 26, vx: dx * v / t, vy: (dy + 26 - 250 * t * t) / t, g: 500, venom: 1, dm: e.dm, t: 4 }); } sfx('ran', e.x); go(e, 'rest', .5); e.cd = rand(1.2, 1.9); } }
    else if (e.st === 'rest') { e.vx = 0; if (e.s <= 0) e.st = 'idle'; } else if (e.see) { const far = a < 80 ? -to : a > 170 ? to : 0; walk(e, far * 55); e.face = to; if (seen && a < 220 && e.cd <= 0 && winding() < 2) go(e, 'wind', .55); } else roam(e, 28);
  },
  cop(e, { a, to, seen, dx }) { // crouches, then a long pounce
    if (e.st === 'wind') { e.vx = 0; e.face = to; if (e.s <= 0) { go(e, 'leap', 1.2); e.vx = to * clamp(a * 2, 230, 380); e.vy = -185; e.y -= 1; e.ground = false; sfx('cop', e.x); } }
    else if (e.st === 'leap') { bite(e, 5); if (e.ground) { go(e, 'rest', .8); e.vx *= .3; dust(e.x, e.y, 6, 60); } } else if (e.st === 'rest') { e.vx *= .95; if (e.s <= 0) { e.st = 'idle'; e.cd = rand(.4, 1); } }
    else if (e.see) { walk(e, a > 120 ? to * 95 : a < 60 ? -to * 70 : to * 25); e.face = to; if (seen && a < 185 && e.cd <= 0 && winding() < 2 && e.ground) go(e, 'wind', .5); } else roam(e, 40);
  },
  trang(e, { a, to, seen }) { // stiff hops, arms out; the first time it falls it gets up again
    if (e.st === 'down') { e.vx = 0; if (e.s <= 0) { e.st = 'idle'; e.hp = e.max * .45; e.cd = .6; sfx('trang', e.x); burst(e.x, e.y - 12, FOES.trang.blood, 14, 110); } return; }
    if (e.st === 'wind') { e.vx = 0; if (e.s <= 0) { go(e, 'leap', .5); e.vx = e.face * 250; e.vy = -90; e.y -= 1; e.ground = false; sfx('ngoi', e.x, .6); } } else if (e.st === 'leap') { bite(e, 6); if (e.ground) { go(e, 'rest', .55); e.vx = 0; } } else if (e.st === 'rest') { e.vx = 0; if (e.s <= 0) { e.st = 'idle'; e.cd = rand(.3, .7); } }
    else if (e.ground) { e.vx = 0; if (e.see) { e.face = to; if (seen && a < 70 && e.cd <= 0 && winding() < 2) go(e, 'wind', .4); else if (e.cd <= .15 && a > 30) { walk(e, to * 120); if (e.vx) { e.vy = -165; e.y -= 1; } e.cd = .5; e.land = .1; } } else if (e.cd <= 0) { e.cd = rand(1.2, 2.2); e.face *= -1; } }
  }
};
function hover(e, to, side, up, v, dt) { const tx = e.see ? h.x - to * side : e.hx + Math.sin(e.t * .7) * 26, ty = e.see ? h.y - up : e.hy + Math.sin(e.t * 1.3) * 8; e.vx += clamp((tx - e.x) * 3 - e.vx, -260, 260) * dt * 2; e.vy += clamp((ty - e.y) * 3 - e.vy, -260, 260) * dt * 2; e.vx = clamp(e.vx, -v, v); e.vy = clamp(e.vy, -v * .9, v * .9); if (e.see) e.face = to; }
function status(e, dt) { // fire and cold; returns how much of the time counts for it
  if (e.burn > 0) { e.burn -= dt; e.bt = (e.bt || 0) - dt; if (Math.random() < .2) puff(e.x + rand(-e.w, e.w), e.y - rand(4, e.h), 3, .3, 0, -30, '#ff7a1f'); if (e.bt <= 0) { e.bt = .5; hurtFoe(e, 4 * might(R.night), 0, false, 0, { quiet: 1 }); } }
  if (h.buff.toi > 0 && inRound(e, h.x, h.y - 14, 62)) e.burn = Math.max(e.burn, .8); const cold = e.chill > 0 || h.buff.nhang > 0 && inRound(e, h.x, h.y - 14, 130); e.chill -= dt; e.cold = cold; return cold ? .55 : 1;
}
function foeTick(e, dt) {
  const f = FOES[e.k], dx = h.x - e.x, ax = Math.abs(dx), dy = (h.y - 13) - chest(e); if (ax > VIEW.W * .8 + 60 || Math.abs(dy) > 330) return; e.flash -= dt; dt *= status(e, dt); if (!G.foes.includes(e)) return; e.t += dt; e.tough -= dt; e.cd -= dt; e.land -= dt; e.s -= dt; if (e.mark > 0) e.mark -= dt;
  const seen = h.dead <= 0 && ax < f.sight * (e.see ? 1.4 : 1) && Math.abs(dy) < 110 && (e.sub > 0 || clear(e, h)); if (seen && !e.see) { e.see = .001; e.mark = .6; e.cd = Math.max(e.cd, .35); sfx(e.k, e.x, .5); } if (h.dead > 0) e.see = 0; const to = Math.sign(dx) || 1;
  if (e.stun > 0) { e.stun -= dt; e.st = 'idle'; e.vx *= 1 - 5 * dt; if (f.fly) e.vy *= 1 - 5 * dt; } else if (e.st === 'hurt') { e.vx *= 1 - 4 * dt; if (e.s <= 0) { e.st = 'idle'; e.cd = Math.max(e.cd, .2); } } else MIND[e.k](e, { a: ax, to, seen, dx, dy }, dt);
  if (f.fly) { e.x += e.vx * dt; e.y += e.vy * dt; return; }
  e.vy = Math.min(MOVE.fall, e.vy + MOVE.gravity * dt); const c = slide(e, dt); e.ground = c.floor; if (c.x && !e.see) e.face = -c.x; if ([e.x - 5, e.x + 5].some(x => at(x, e.y - 3) === 4) && !(e.pr > e.t)) { e.pr = e.t + .6; hurtFoe(e, 20 * tough(R.night), -e.face * 60); e.vy = -260; } if (at(e.x, e.y - 12) === 6) { burst(e.x, e.y - 14, ['#8fe0d2', '#e2fff0'], 16, 130, 100); e.rose = 1; e.hp = 0; fell(e, 0); }
}

// ---------- bosses ----------
function wakeBoss() {
  const a = LV.arena, k = bossOf(R.night); a.gates.forEach(q => LV.set(...q, 5)); const x = (k === 'moc' ? a.x1 - 4 : a.x1 - 6) * TS; G.boss = newFoe(k, x, a.y * TS, { st: 'enter', s: 1.5, cd: .8, t: 0, pose: k === 'moc' ? 'mocz' : k + '_lift' }); if (G.kept) G.boss.hp = G.kept; G.boss.angry = G.angry; G.fight = 1; h.x = Math.max(h.x, (a.x0 + 1) * TS); sfx(k); shake(7); say(FOES[k].n.toUpperCase(), 2000, true); sfx('cong_dong');
}
const wind = (e, move, s, pose) => { e.move = move; e.st = 'wind'; e.s = e.s0 = s; e.twice = 0; if (e.k !== 'moc') e.face = Math.sign(h.x - e.x) || 1; e.pose = pose; }, hold = (e, pose, s) => { e.st = 'hold'; e.pose = pose; e.s = s; };
const quake = (e, v, dm = .75) => { shake(7); sfx('dam', e.x); dust(e.x, e.y, 10, 120); for (const d of [-1, 1]) G.waves.push({ x: e.x + d * 26, y: e.y, d, v, t: 0, dm: e.dm * dm }); }, rain = (e, n) => { const a = LV.arena; for (let i = 0; i < n; i++) G.rocks.push({ x: i ? rand(a.x0 + 2, a.x1 - 2) * TS : h.x, y: a.y * TS - 250, vy: 0, wait: .6 + i * .16, dm: e.dm * .65 }); };
const struck = (e, r, dm = e.dm) => { if (h.safe <= 0 && box(h, ...r)) hurtHero(dm, e.x); };
const BOSS_MIND = {
  chan(e, { ax, to, rage, up }) { // raises the axe and cuts, stamps the ground, or jumps at you
    if (e.st === 'walk') { e.pose = 'chan'; e.face = to; e.vx = ax > 62 ? to * (rage ? 82 : 58) : 0; if (e.cd <= 0 && up) return leapUp(e); if (e.cd <= 0) { const r = Math.random(), axe = () => { wind(e, 'axe', rage ? .5 : .62, 'chan_raise'); sfx('vung_nang', e.x, .7); }, st = () => { wind(e, 'stomp', rage ? .58 : .7, 'chan_lift'); sfx('gam', e.x, .8); }; if (ax < 104) r < .68 ? axe() : st(); else if (r < .45 || ax > 210) wind(e, 'jump', .5, 'chan_lift'); else if (r < .75) st(); else e.cd = .5; } }
    else if (e.st === 'wind') { e.vx = 0; if (e.s <= 0) {
      if (e.move === 'axe') { hold(e, 'chan_cut', rage && !e.twice ? .22 : .62); e.slash = .2; sfx('riu', e.x); shake(4); struck(e, e.face > 0 ? [e.x - 14, e.y - 62, e.x + 100, e.y] : [e.x - 100, e.y - 62, e.x + 14, e.y]); }
      if (e.move === 'stomp') { hold(e, 'chan_stomp', .72); quake(e, 175); if (rage) { e.wave2 = .42; rain(e, 4); } } if (e.move === 'jump') leapAt(e, 'chan_lift'); } }
    else if (e.st === 'air') { if (e.ground2 && e.vy >= 0) { landed(e, 'chan_stomp', .8); if (rage) quake(e, 150); } }
    else if (e.st === 'hold') { e.vx = 0; if (e.s <= 0) { if (e.move === 'axe' && rage && !e.twice) { wind(e, 'axe', .36, 'chan_raise'); e.twice = 1; } else { e.st = 'walk'; e.cd = rage ? rand(.25, .7) : rand(.6, 1.2); } } }
  },
  babi(e, { ax, to, rage, dx, up }) { // throws his sacks, charges across the yard, slams when you are close
    if (e.st === 'walk') { e.pose = 'babi'; e.face = to; e.vx = ax > 70 ? to * (rage ? 74 : 54) : 0; if (e.cd <= 0) { const r = up ? .1 : Math.random(); if (ax < 80 && !up) r < .7 ? wind(e, 'slam', rage ? .5 : .62, 'babi_lift') : wind(e, 'dash', .6, 'babi_wind'); else if (r < .5) { wind(e, 'bag', .5, 'babi_lift'); e.bags = rage ? 3 : 1; } else if (r < .9) { wind(e, 'dash', rage ? .55 : .7, 'babi_wind'); sfx('babi', e.x); } else e.cd = .4; } }
    else if (e.st === 'wind') { e.vx = 0; if (e.s <= 0) {
      if (e.move === 'bag') { const t = .8; G.bad.push({ x: e.x + e.face * 14, y: e.y - 50, vx: (dx + rand(-20, 20)) / t, vy: (h.y - 10 - e.y + 50 - 310 * t * t) / t, g: 620, bag: 1, dm: e.dm * .85, t: 5 }); sfx('nem', e.x); hold(e, 'babi_toss', .3); e.bags--; }
      if (e.move === 'slam') { hold(e, 'babi_toss', .75); struck(e, e.face > 0 ? [e.x - 20, e.y - 50, e.x + 62, e.y] : [e.x - 62, e.y - 50, e.x + 20, e.y]); quake(e, rage ? 185 : 150); } if (e.move === 'dash') { e.st = 'dash'; e.s = 1.5; e.pose = 'babi_dash'; e.vx = e.face * 330; e.did = false; } } }
    else if (e.st === 'dash') { e.vx = e.face * 330; if (Math.random() < .5) puff(e.x - e.face * 18, e.y - 3, rand(3, 6), .5, -e.face * 20, -10, '#b9a58c'); if (!e.did && h.safe <= 0 && box(h, e.x - 26, e.y - 46, e.x + 26, e.y)) { hurtHero(e.dm, e.x); e.did = true; } if (e.s <= 0 || e.bumped) { if (e.bumped) { shake(8); sfx('dam', e.x); rain(e, rage ? 5 : 2); } hold(e, 'babi', e.bumped ? 1.2 : .6); e.vx = 0; } }
    else if (e.st === 'hold') { e.vx = 0; if (e.s <= 0) { if (e.move === 'bag' && e.bags > 0) { const b = e.bags; wind(e, 'bag', .3, 'babi_lift'); e.bags = b; } else { e.st = 'walk'; e.cd = rage ? rand(.3, .8) : rand(.7, 1.3); } } }
  },
  moc(e, { ax, rage }) { // rooted: roots strike at your feet; the open mouth is the weak moment
    e.face = -1; e.vx = 0; const spit = () => { const n = rage ? 9 : 6; for (let i = 0; i < n; i++) { const a = Math.PI + (i / (n - 1) - .5) * 1.5 + rand(-.05, .05); G.bad.push({ x: e.x - 40, y: e.y - 50, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165, dm: e.dm * .7, t: 3.2 }); } sfx('ha_mieng', e.x, .7); };
    if (e.st === 'walk') { e.pose = 'mocz'; if (e.cd <= 0) { e.round = (e.round || 0) + 1; if (e.round % 3 === 0) { wind(e, 'gape', .7, 'mocz_gape'); sfx('moc', e.x); } else if (ax < 130) wind(e, 'slam', .65, 'mocz_up'); else { wind(e, 'roots', .4, 'mocz_up'); e.n = rage ? 5 : 3; } } }
    else if (e.st === 'wind') { if (e.s <= 0) { if (e.move === 'slam') { hold(e, 'mocz_slam', .8); struck(e, [e.x - 125, e.y - 50, e.x, e.y]); shake(9); quake(e, rage ? 210 : 165); } if (e.move === 'roots') { hold(e, 'mocz', 2); e.nx = 0; } if (e.move === 'gape') { e.open = 1; hold(e, 'moc', rage ? 4.2 : 4.6); e.nx = .7; } } }
    else if (e.st === 'hold') {
      if (e.move === 'roots' && e.n > 0 && e.s < 2 - e.nx) { e.n--; e.nx += rage ? .34 : .5; const x = clamp(h.x + h.vx * .2, (LV.arena.x0 + 1) * TS, (LV.arena.x1 - 1) * TS); G.roots.push({ x, y: groundBelow(x, h.y - 6), t: .62, dm: e.dm * .85 }); if (rage) G.roots.push({ x: x + pick([-1, 1]) * 48, y: groundBelow(x, h.y - 6), t: .75, dm: e.dm * .85 }); }
      if (e.move === 'gape') { e.pose = (e.nx -= STEP) < .25 ? 'moc_spit' : 'moc'; if (e.nx <= 0) { e.nx = rage ? .95 : 1.25; spit(); } } if (e.s <= 0) { e.open = 0; e.st = 'walk'; e.cd = rage ? .35 : .8; } }
  }
};
const STEP = 1 / 120;
const leapUp = e => wind(e, 'jump', .5, 'chan_lift'); // nobody is safe up on the planks
function leapAt(e, pose) { const a = LV.arena, tx = clamp(h.x + h.vx * .25, a.x0 * TS + 30, a.x1 * TS - 30); e.pose = pose; e.st = 'air'; e.s = .85; e.mark = tx; e.vx = (tx - e.x) / .85; e.vy = -MOVE.gravity * .85 / 2; e.face = Math.sign(tx - e.x) || e.face; sfx(e.k, e.x, .5); dust(e.x, e.y, 8, 80); }
function landed(e, pose, s) { e.vx = 0; hold(e, pose, s); e.mark = 0; e.land = .25; shake(9); sfx('dam', e.x); dust(e.x, e.y, 16, 170); struck(e, [e.x - 50, e.y - 40, e.x + 50, e.y]); ring(e.x, e.y - 6, 60, '#fbe3a0', .3); }
function bossTick(e, dt) {
  const dx = h.x - e.x, ax = Math.abs(dx), to = Math.sign(dx) || 1, rage = e.hp < e.max / 2, f = FOES[e.k]; e.flash -= dt; if (e.st !== 'dead') { status(e, dt); if (e.st === 'dead') return; if (e.cold) dt *= .85; } e.t += dt; e.s -= dt; e.land -= dt; e.cd -= dt; if (e.wave2 > 0 && (e.wave2 -= dt) <= 0) quake(e, 175); if (e.slash > 0) e.slash -= dt;
  if (e.st === 'dead') { e.vx = 0; if (e.s < 0 && Math.random() < .3) burst(e.x + rand(-26, 26), e.y - rand(6, 60), f.blood, 5, 120); if (e.s < -2.2 && !G.won) bossFell(e); return; }
  if (e.st === 'enter') { if (e.s <= 0) { e.st = 'walk'; e.pose = e.k; } } else if (e.st === 'daze') { e.vx = 0; e.open = e.k === 'moc' ? 1 : 0; if (e.s <= 0) { e.open = 0; e.st = 'walk'; e.cd = .3; } }
  else { if (rage && !e.angry) { e.angry = 1; say(f.n + ' nổi giận!', 1500); sfx(e.k, e.x); shake(6); ring(e.x, e.y - 34, 90, '#ff7a6b', .5); e.cd = Math.max(e.cd, .5); } BOSS_MIND[e.k](e, { ax, to, rage, dx, up: h.y < e.y - 44 && h.ground }); }
  const was = e.vy; e.vy = Math.min(900, e.vy + MOVE.gravity * dt); const c = slide(e, dt); e.ground2 = c.floor && was >= 0; e.bumped = !!c.x; if (Math.abs(e.vx) > 5 && c.floor) { const q = e.go || 0; e.go = q + Math.abs(e.vx) * dt / 58; if (Math.floor(q * 2) !== Math.floor(e.go * 2)) { dust(e.x, e.y, 3, 30); shake(1.2); } } storyTick(e);
}
function bossFell(e) {
  G.won = true; G.boss = null; LV.arena.gates.forEach(q => LV.set(...q, 0)); sfx('thang'); sfx('cong_mo'); burst(e.x, e.y - 30, ['#ffe07a', '#fffaea', '#74b868'], 50, 260); ring(e.x, e.y - 30, 120, '#ffe07a', .6); const x = Math.min(e.x, (LV.arena.x1 - 5) * TS), y = e.y - 20; dropCoins(30 + R.night * 3, x, y); drop('tim', x, y); drop('buala', x, y); for (let i = 0; i < 4; i++) drop('oc', x, y);
  drop('gear', x, y, { gear: rollGun(bossOdds()), vx: -50 }); drop('gear', x, y, { gear: rollBlade(bossOdds()), vx: 50 }); foundPet('boss', { x, y }); G.lifted = 0; say(`Hạ được ${FOES[e.k].n}!`, 2600);
}
function hazards(dt) {
  G.waves = G.waves.filter(q => { q.t += dt; q.x += q.d * q.v * dt; if (Math.random() < .6) puff(q.x, q.y - 3, rand(3, 6), .35, q.d * 20, -rand(10, 40), '#b9a58c'); if (h.safe <= 0 && box(h, q.x - 9, q.y - 16, q.x + 9, q.y)) hurtHero(q.dm, q.x - q.d * 9); return !hard(at(q.x, q.y - 4)) && floorAt(q.x, q.y) && q.t < 3; });
  G.rocks = G.rocks.filter(q => { if ((q.wait -= dt) > 0) return true; q.vy += 900 * dt; q.y += q.vy * dt; const y = LV.arena.y * TS; if (h.safe <= 0 && box(h, q.x - 9, q.y - 18, q.x + 9, q.y)) { hurtHero(q.dm, q.x); q.y = y; } if (q.y < y) return true; burst(q.x, Math.min(q.y, y) - 6, ['#8b9aa8', '#66758a', '#4c5a68'], 14, 140); sfx('no_nho', q.x, .6); shake(2); return false; });
  G.roots = G.roots.filter(q => { q.t -= dt; if (q.t <= 0 && !q.did) { q.did = 1; sfx('re', q.x, .8); dust(q.x, q.y, 6, 70); if (h.safe <= 0 && box(h, q.x - 12, q.y - 46, q.x + 12, q.y + 2)) hurtHero(q.dm, q.x); } return q.t > -.35; });
  G.pools = G.pools.filter(q => { q.t -= dt; if (h.safe <= 0 && h.ground && Math.abs(h.x - q.x) < 20 && Math.abs(h.y - q.y) < 8) hurtHero(q.dm, q.x); return q.t > 0; });
}

// ---------- companions and charms ----------
function petTick(dt) {
  const id = pet(), q = PETS[id], g = G.dog, fly = q.fly || 0, m = might(R.night); g.cd = Math.max(0, (g.cd || 0) - dt); g.aimT = Math.max(0, (g.aimT ?? 1) - dt); G.petT -= dt; const bites = q.bite || (lv('cho') ? .6 + .4 * lv('cho') : 0), prey = bites && !G.shop && nearby(h.x, h.y - 14, 105)[0], goal = prey && g.cd <= .15 ? { x: prey.x, y: prey.y } : { x: h.x - h.face * 24, y: h.y }, dx = goal.x - g.x;
  const v = prey ? 260 : Math.min(320, Math.abs(dx) * 4); if (Math.abs(dx) > (prey ? 6 : 5)) { g.x += clamp(Math.sign(dx) * v * dt, -Math.abs(dx), Math.abs(dx)); g.face = Math.sign(dx); g.go = (g.go || 0) + v * dt / 30; } else g.face = h.face; const ty = fly ? goal.y - fly : h.ground || prey ? goal.y : g.y; g.y += (ty - g.y) * (1 - Math.exp(-dt * (Math.abs(ty - g.y) > 60 ? 14 : 9))); if (Math.hypot(h.x - g.x, h.y - g.y) > 260) { g.x = h.x; g.y = h.y; }
  if (G.shop) return; if (prey && g.cd <= 0 && Math.abs(prey.x - g.x) < prey.w + 10) { g.cd = .75; hurtFoe(prey, 15 * bites * m, (Math.sign(prey.x - g.x) || 1) * (q.knock || 90)); sfx('can', g.x, .6); }
  if (q.shot && g.aimT <= 0) { const y = g.y - 12, e = nearby(g.x, y, 200).find(e => clear({ x: g.x, y }, e)); g.aimT = e ? q.shot.wait : .2; if (e) { const { k, dm, burn, boom, pierce = 1 } = q.shot, a = Math.atan2(chest(e) - y, e.x - g.x); g.face = Math.sign(e.x - g.x) || 1; G.shots.push({ k, x: g.x, y, vx: Math.cos(a) * 280, vy: Math.sin(a) * 280, life: .9, dm: dm * m, pierce, burn, boom, seen: [], kb: 30 }); sfx(k, g.x, .3); } }
  if (G.petT <= 0) { if (id === 'ho' && nearby(h.x, h.y, 110).length) { G.petT = 9; sweep(130, 120, 0, 1.2); sfx('gam', g.x); } else if ((id === 'tho' || id === 'phuong') && h.hp < maxHp()) { G.petT = id === 'tho' ? 6 : 5; heal(5); sfx('hoi', g.x, .4); burst(g.x, g.y - 14, ['#8fe07a', '#e2fff0'], 8, 60); } }
}
function charmsTick(dt) {
  if (G.shop) return; const guards = lv('khien') + (pet() === 'rua' ? 1 : 0); if (guards && h.shield < guards && (G.guardT += dt) > (pet() === 'rua' ? 12 : 20)) { G.guardT = 0; h.shield++; sfx('mua_do', h.x, .5); ring(h.x, h.y - 16, 30, '#ffe07a', .3); }
  if (lv('set') && (G.boltT -= dt) <= 0) { const e = nearby(h.x, h.y - 16, 210)[0]; G.boltT = e ? 4 / lv('set') : .3; if (e) { let x = e.x + rand(-20, 20), y = e.y - 190; for (let i = 1; i <= 5; i++) { const nx = i === 5 ? e.x : e.x + rand(-16, 16), ny = e.y - 190 + 190 * i / 5; beam(x, y, nx, ny, '#c5fbe6', .2); x = nx; y = ny; } hurtFoe(e, 34 * might(R.night), 0, true, .5); sfx('set', e.x, .8); shake(2); } }
  if (R.saved.san && (G.arrowT -= dt) <= 0) { const e = nearby(h.x, h.y - 16, 260).find(e => clear(h, e)); G.arrowT = e ? 5 : .4; if (e) { const x = h.x - (Math.sign(e.x - h.x) || 1) * 30, y = h.y - 24, a = Math.atan2(chest(e) - y, e.x - x); G.shots.push({ k: 'no', x, y, vx: Math.cos(a) * 600, vy: Math.sin(a) * 600, life: .6, dm: 26 * might(R.night), pierce: 4, seen: [], kb: 90 }); sfx('no', x, .4); } }
}
