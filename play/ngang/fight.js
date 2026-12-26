// The hero in motion: bodies and squares, moving, melee, guns, ultimates, skills. Numbers are in stuff.js, what is owned in run.js.
const I = { x: 0, up: false, down: false, hold: false, fire: false, jump: 0, atk: 0, roll: 0, heal: 0, use: 0, ulti: 0, skill: 0, bomb: 0, swap: 0 }; // what the player asks for; the numbers count down, so a press a little too early still works

// ---------- squares and bodies ----------
const at = (x, y) => LV.at(Math.floor(x / TS), Math.floor(y / TS)), hard = v => v === 1 || v === 5;
function slide(o, dt, through = false) { // moves a body and stops it at earth; returns what it touched
  const hit = { x: 0, floor: false, roof: false }; let nx = o.x + o.vx * dt; const dir = Math.sign(o.vx);
  if (dir) { const edge = nx + dir * o.w; for (let y = o.y - 1; y > o.y - o.h; y -= TS - 1) if (hard(at(edge, y)) || hard(at(edge, o.y - o.h + 1))) { nx = dir > 0 ? Math.floor(edge / TS) * TS - o.w - .01 : (Math.floor(edge / TS) + 1) * TS + o.w + .01; hit.x = dir; o.vx = 0; break; } }
  o.x = nx; let ny = o.y + o.vy * dt; const l = o.x - o.w + 1, r = o.x + o.w - 1;
  if (o.vy >= 0) { const row = Math.floor(ny / TS), was = Math.floor((o.y - .01) / TS); for (let q = was; q <= row; q++) for (const x of [l, o.x, r]) { const v = LV.at(Math.floor(x / TS), q), top = q * TS; if (!hit.floor && top >= o.y - .5 && (hard(v) || v === 2 && !through) && ny >= top) { ny = top; hit.floor = true; } } if (hit.floor) o.vy = 0; }
  else if ([l, o.x, r].some(x => hard(at(x, ny - o.h)))) { ny = (Math.floor((ny - o.h) / TS) + 1) * TS + o.h + .01; o.vy = 0; hit.roof = true; }
  o.y = ny; return hit;
}
const floorAt = (x, y) => { const v = at(x, y + 2); return hard(v) || v === 2; }, groundBelow = (x, y) => { let r = Math.floor(y / TS); while (r < LV.H - 1 && !hard(LV.at(Math.floor(x / TS), r)) && LV.at(Math.floor(x / TS), r) !== 2) r++; return r * TS; };
const clear = (a, b) => { const x0 = a.x, y0 = a.y - (a.h || 0) * .6, x1 = b.x, y1 = b.y - (b.h || 0) * .6, n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 10); for (let i = 1; i < n; i++) if (hard(at(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n))) return false; return true; };
const box = (o, x0, y0, x1, y1) => o.x + o.w > x0 && o.x - o.w < x1 && o.y > y0 && o.y - o.h < y1, chest = e => e.y - e.h / 2;
const awake = e => !(e.sub > 0) && e.st !== 'dead' && e.st !== 'enter', targets = () => { const l = G.foes.filter(awake); if (G.boss && awake(G.boss)) l.push(G.boss); return l; };
const inRound = (e, x, y, r) => Math.hypot(Math.max(0, Math.abs(e.x - x) - e.w), Math.max(0, Math.abs(chest(e) - y) - e.h / 2)) < r, nearby = (x, y, r) => targets().filter(e => Math.hypot(e.x - x, chest(e) - y) < r).sort((a, b) => Math.hypot(a.x - x, chest(a) - y) - Math.hypot(b.x - x, chest(b) - y));

// ---------- bits and dust ----------
const puff = (x, y, r, l, vx = 0, vy = 0, c = '#8d93a0') => { if (G.puffs.length < 140) G.puffs.push({ x, y, r, l, vx, vy, c, t: 0 }); };
const burst = (x, y, c, n = 8, v = 120, up = 60) => { for (let i = 0; i < n && G.fx.length < 260; i++) { const a = rand(0, TAU), q = rand(.3, 1) * v; G.fx.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - up, c: pick(c), t: 0, l: rand(.3, .7), z: Math.random() < .4 ? 3 : 2 }); } };
const ring = (x, y, r, c, l = .3) => { if (G.rings.length < 40) G.rings.push({ x, y, r, c, t: 0, l }); }, num = (s, x, y, c = '#fffaea', k = 1) => { if (G.nums.length < 60) G.nums.push({ s: Math.max(1, Math.round(Math.abs(+s) || 0)), x: x + rand(-5, 5), y, c, k, t: 0 }); };
const dust = (x, y, n = 3, v = 30) => { for (let i = 0; i < n; i++) puff(x + rand(-5, 5), y - 1, rand(2, 4), rand(.25, .5), rand(-v, v), -rand(4, 18), '#a99a8c'); };
const shake = n => { if (!calm) G.shake = Math.max(G.shake, n); }, freeze = s => { if (!calm) G.freeze = Math.max(G.freeze, s); };
const beam = (x0, y0, x1, y1, c = '#ffe07a', l = .12) => { if (G.beams.length < 40) G.beams.push({ x0, y0, x1, y1, c, t: 0, l }); };

// ---------- the hero ----------
const heroSpeed = () => MOVE.run * HEROES[R.hero].run * (1 + lv('sp') * .08) * (1 + perk('sp') * .02) * (h.buff.caphe > 0 ? 1.3 : 1);
function heroTick(dt) {
  if (h.dead > 0) { h.vy = Math.min(MOVE.fall, h.vy + MOVE.gravity * dt); h.vx *= 1 - 3 * dt; slide(h, dt); if ((h.dead -= dt) <= 0) getUp(); return; }
  for (const k of ['rollWait', 'safe', 'comboT', 'wait', 'aim', 'hurt', 'drop', 'land', 'turn', 'coyote', 'cd']) h[k] = Math.max(0, h[k] - dt); for (const k in h.buff) if ((h.buff[k] -= dt) <= 0) delete h.buff[k]; for (const k in h.ult) if ((h.ult[k] -= dt) <= 0) { delete h.ult[k]; if (k === gunNow().id) sfx('ulti_san', null, .6); }
  if (h.orangeT > 0 && (h.orangeT -= dt) <= 0) h.orange = 0; if (h.load > 0 && (h.load -= dt) <= 0) { h.ammo = gunStats(gunNow()).mag; sfx('nap', h.x, .6); }
  if (h.grab) { const q = h.grab; q.t += dt; const k = Math.min(1, q.t / .2); h.x = q.x0 + (q.x1 - q.x0) * Math.max(0, k * 2 - 1); h.y = q.y0 + (q.y1 - q.y0) * Math.min(1, k * 1.5); h.vx = h.vy = 0; if (I.jump > 0 && k > .4) { h.grab = null; h.x = q.x1; h.y = q.y1; jump(); } else if (k >= 1) { h.grab = null; h.ground = true; h.jumps = 1; } return; }
  const dir = I.x, busy = h.drink > 0 || h.hurt > 0, run = heroSpeed();
  if (I.swap > 0) { I.swap = 0; if (R.guns.length > 1) { R.cur = 1 - R.cur; resetGun(); h.wait = .15; sfx('nap', h.x, .7); } }
  if (I.skill > 0 && !busy && h.roll <= 0 && h.cd <= 0) skill(); else if (I.skill > 0) I.skill = 0;
  if (I.ulti > 0) { I.ulti = 0; if (!busy) ultimate(); } if (I.bomb > 0) { I.bomb = 0; if (R.bombs > 0 && !busy && !G.shop) { R.bombs--; toss({ k: 'no', vx: h.face * 210 + h.vx * .4, vy: -190, dm: 60 * might(R.night) * (h.buff.bua > 0 ? 2 : 1), boom: 60, kb: 230, fuse: 1.1 }); sfx('nem', h.x); } else sfx('go', h.x, .3); }
  // roll: through monsters and blows; breaks off any attack
  if (I.roll > 0 && h.roll <= 0 && h.rollWait <= 0 && h.hurt <= .1) { I.roll = 0; h.roll = MOVE.rollTime; h.safe = Math.max(h.safe, MOVE.rollSafe); h.atk = null; h.dive = false; h.climb = false; h.drink = 0; if (dir) h.face = dir; h.vy = Math.min(h.vy, 0) * .3; sfx('lan', h.x, .7); dust(h.x, h.y, 4, 40); }
  if (h.roll > 0) {
    h.roll -= dt; const k = h.roll / MOVE.rollTime; h.vx = h.face * (h.spin > 0 ? 400 : MOVE.roll * Math.max(1, run / MOVE.run) * (.55 + .45 * Math.min(1, k * 2.2))); h.vy = h.ground ? 0 : Math.min(MOVE.fall, h.vy + MOVE.gravity * .55 * dt);
    if (h.spin > 0) { h.spin -= dt; h.safe = Math.max(h.safe, .1); for (const e of targets()) if (!h.spun.includes(e) && inRound(e, h.x, h.y - 14, 22)) { h.spun.push(e); hurtFoe(e, 26 * might(R.night) * power(), h.face * 260, true, .3); sfx('chi_mang', e.x); freeze(.05); } for (const j of [...G.jars]) if (box(j, h.x - 16, h.y - 26, h.x + 16, h.y)) smash(j); if (h.spin > 0 && h.roll <= .02) h.roll = MOVE.rollTime; if (h.spin <= 0) h.roll = Math.min(h.roll, .1); }
    if ((h.gh = (h.gh || 0) - dt) <= 0) { h.gh = .045; G.ghosts.push({ x: h.x, y: h.y, face: h.face, r: h.roll, t: 0 }); } if (h.roll <= 0) h.rollWait = MOVE.rollWait;
    if (I.jump > 0 && !(h.spin > 0) && h.roll < MOVE.rollTime * .55 && (h.ground || h.jumps > 0)) { h.roll = 0; jump(); }
  }
  // vine
  const cx = Math.floor(h.x / TS), vineHere = [h.y - 4, h.y - 16].some(y => LV.at(cx, Math.floor(y / TS)) === 3), vineBelow = LV.at(cx, Math.floor((h.y + 2) / TS)) === 3;
  if (!h.climb && !busy && h.roll <= 0 && !h.atk && (I.up && vineHere && !(h.vy < -120) || I.down && vineBelow && h.ground)) { h.climb = true; h.x = cx * TS + 8; h.vx = 0; h.jumps = 1; }
  if (h.climb) {
    if (!vineHere && !vineBelow) h.climb = false; else {
      h.vx = 0; h.vy = (I.down ? 1 : 0) * MOVE.climb * 1.4 - (I.up ? 1 : 0) * MOVE.climb; h.step += Math.abs(h.vy) * dt / 14; if (dir) h.face = dir; const c = slide(h, dt, true);
      const lip = Math.floor((h.y - 1) / TS) * TS; if (dir && hard(at(h.x + dir * 16, lip + 2)) && !hard(at(h.x + dir * 16, lip - 2)) && !hard(at(h.x + dir * 16, lip - 18))) { h.climb = false; h.grab = { t: 0, x0: h.x, y0: h.y, x1: h.x + dir * 15, y1: lip }; return; }
      if (I.up && !vineHere) { // at the top: step onto the ledge beside the vine
        h.climb = false; const top = Math.floor((h.y + 6) / TS) * TS, d = [dir || h.face, -(dir || h.face)].find(d => hard(at(h.x + d * 16, top + 4)) && !hard(at(h.x + d * 16, top - 4))); if (d) { h.face = d; h.grab = { t: 0, x0: h.x, y0: h.y, x1: h.x + d * 15, y1: top }; return; } h.vy = -190; h.vx = h.face * 40;
      } if (c.floor && I.down) h.climb = false;
      if (I.jump > 0) { h.climb = false; h.vx = dir * run; jump(); } return;
    }
  }
  if (h.roll <= 0) { // run
    const slow = h.drink > 0 ? .3 : h.aim > 0 && h.ground ? .6 : 1, want = h.hurt > 0 ? h.vx : h.atk && h.ground ? 0 : dir * run * slow, a = h.atk && h.ground ? 750 : !want ? (h.ground ? MOVE.stop : MOVE.airAccel * .7) : Math.sign(want) !== Math.sign(h.vx) && h.vx ? (h.ground ? MOVE.stop * 1.3 : MOVE.airAccel * 1.4) : h.ground ? MOVE.accel : MOVE.airAccel;
    if (dir && Math.abs(h.vx) > 90 && Math.sign(h.vx) !== dir && h.ground) h.turn = .1; h.vx += clamp(want - h.vx, -a * dt, a * dt); if (dir && !h.atk && h.hurt <= 0) h.face = dir;
    if (I.jump > 0 && h.hurt <= .12) { // jump, double jump, drop through a plank
      if (I.down && h.ground && [h.x - 5, h.x, h.x + 5].every(x => !hard(at(x, h.y + 2)))) { I.jump = 0; h.drop = .16; h.ground = false; h.coyote = 0; h.vy = 60; h.y += 1; }
      else if (h.ground || h.coyote > 0 || h.jumps > 0) { if (!h.atk || h.atk.hit) { h.atk = null; jump(); } }
    }
    if (h.leap && h.vy < 0 && !I.hold) { h.vy *= MOVE.cut; h.leap = false; } if (h.vy >= 0) h.leap = false;
    const soft = Math.abs(h.vy) < 45 && I.hold ? .55 : 1; h.vy = Math.min(h.dive ? MOVE.dive : MOVE.fall, h.vy + MOVE.gravity * (h.atk && !h.ground && !h.dive ? .55 : soft) * dt); if (h.dive) h.vy = MOVE.dive;
  }
  const fell = h.vy, was = h.ground, c = slide(h, dt, h.drop > 0); h.ground = c.floor;
  if (c.floor) { if (!was) { if (fell > 160) { h.land = .13; dust(h.x, h.y, fell > 330 ? 6 : 3, 45); blip(150, 60, .09, .16); } if (h.dive) slam(); } h.jumps = 1; } else if (was && h.vy >= 0 && h.drop <= 0) h.coyote = MOVE.coyote;
  // the edge of a wall: pull yourself up
  if (c.x && !h.ground && h.vy > -140 && h.roll <= 0 && !h.dive && !h.atk && dir === c.x) { const wx = h.x + c.x * (h.w + 3), ty = Math.floor((h.y - 24) / TS) * TS; for (const top of [ty, ty + TS]) if (hard(at(wx, top + 2)) && !hard(at(wx, top - 2)) && !hard(at(wx, top - 18)) && !hard(at(h.x, top - 18)) && h.y - top > 8 && h.y - top < 36) { h.grab = { t: 0, x0: h.x, y0: h.y, x1: h.x + c.x * 12, y1: top }; h.face = c.x; h.atk = null; h.vy = 0; blip(220, 160, .06, .08); return; } }
  if (h.ground && Math.abs(h.vx) > 30) { const s = h.step; h.step += Math.abs(h.vx) * dt / 62; if (Math.floor(s * 2) !== Math.floor(h.step * 2) && h.roll <= 0) { dust(h.x - h.face * 4, h.y, 1, 10); blip(110, 70, .04, .05); } } else if (h.ground) h.step = 0;
  if (h.ground && h.roll <= 0 && [-22, -8, 8, 22].every(d => hard(at(h.x + d, h.y + 2)) && at(h.x + d, h.y - 3) !== 4)) h.dry = [h.x, h.y];
  if ([h.x - 4, h.x + 4].some(x => at(x, h.y - 3) === 4) && h.safe <= 0) { hurtHero(13 * sting(R.night), h.x - h.face * 5, true); h.vy = -330; h.jumps = 1; h.ground = false; }
  if (at(h.x, h.y - 10) === 6) return splashIn();
  // fight
  if (h.drink > 0) { if ((h.drink -= dt) <= 0) { h.flasks--; h.orange = 0; heal(maxHp() * FLASK_HEAL, 1); sfx('hoi', h.x); burst(h.x, h.y - 20, ['#8fe07a', '#e2fff0'], 14, 70); } }
  else if (I.heal > 0 && h.ground && h.roll <= 0 && !h.atk) { I.heal = 0; if (h.flasks > 0 && h.hp < maxHp()) { h.drink = DRINK; sfx('nay', h.x, .5); } else sfx('go', h.x, .3); }
  if (h.atk) blowTick(dt); if (I.atk > 0 && !busy && h.roll <= 0 && !h.dive) {
    if (I.down && !h.ground && !h.atk) { I.atk = 0; h.dive = true; h.vx = 0; h.vy = MOVE.dive; h.safe = Math.max(h.safe, .12); sfx('vung_nang', h.x); }
    else if (!h.atk || h.atk.t >= h.atk.q.next) blow();
  }
  if (h.dive && h.ground) h.dive = false; if (I.fire && !busy && h.roll <= 0 && !h.atk && !h.dive) shoot();
}
function splashIn() { // back to the last firm ground
  const [x, y] = h.dry || G.back; sfx('can', h.x); burst(h.x, h.y - 14, ['#8fe0d2', '#54bcb0', '#e2fff0'], 26, 170, 120); h.atk = null; h.dive = false; if (!R.saved.chai) { h.safe = 0; hurtHero(10 * sting(R.night), h.x, true); } if (h.dead > 0) { h.vx = 0; return; } h.x = x; h.y = y; h.vx = h.vy = 0; h.roll = 0; h.spin = 0; h.safe = 1.2; G.fade = .45; G.dog.x = x; G.dog.y = y;
}
function jump() { const first = h.ground || h.coyote > 0 || h.grab === null && h.climb; I.jump = 0; if (!first) h.jumps--; h.vy = -(first ? MOVE.jump : MOVE.jump2); h.leap = true; h.ground = false; h.coyote = 0; h.climb = false; h.dive = false; h.roll = 0; blip(first ? 240 : 330, first ? 420 : 560, .1, .09); dust(h.x, h.y, first ? 3 : 0); if (!first) { ring(h.x, h.y, 16, '#e2fff0', .22); if (I.x) h.vx = I.x * heroSpeed(); } }
function hurtHero(dm, x, always) {
  if (h.dead > 0 || G.won || G.shop || !always && h.safe > 0 || h.safe > .5 && !always) return false; if (always && h.safe > .5) return false; h.grab = null;
  if (h.shield > 0) { h.shield--; h.safe = .8; G.guardT = 0; ring(h.x, h.y - 16, 40, '#ffe07a', .3); burst(h.x, h.y - 18, ['#ffe07a', '#fffaea'], 14, 130); sfx('chan_don', h.x); return true; }
  dm = Math.round(dm); G.taken += dm; if (!R.free) h.hp -= dm; h.orange = Math.min(maxHp() - h.hp, dm * .8); h.orangeT = RALLY; h.hurt = .24; h.safe = .75; h.atk = null; h.drink = 0; h.dive = false; h.climb = false; h.roll = 0; h.spin = 0; h.vx = (Math.sign(h.x - x) || -h.face) * 170; h.vy = -150; h.ground = false; G.flash = .22; shake(5); freeze(.07); sfx('dau'); burst(h.x, h.y - 18, ['#d8434f', '#ff7a6b', '#fffaea'], 12, 130); num(dm, h.x, h.y - 44, '#ff7a6b', 2);
  if (h.hp <= 0) { h.hp = 0; if (pet() === 'phuong' && !G.reborn) { G.reborn = 1; h.hp = Math.round(maxHp() * .4); h.safe = 2.5; sweep(170, 420, 0, 1.2); ring(h.x, h.y - 16, 150, '#ffc42e', .6); burst(h.x, h.y - 16, ['#ffc42e', '#ff7a1f', '#fff8d0'], 40, 190); sfx('phuong'); say('Phượng Hoàng kéo bạn đứng dậy!', 2400); return true; } h.dead = 1.7; R.falls++; G.slow = .5; sfx('thua'); } return true;
}
const endless = () => R.story || D().again; // falls never end the run
function getUp() { // the shrine lifts a fallen hero: once a night, or as often as needed on Easy and in the story
  if (G.lifted && !endless()) return finish(false); G.lifted = 1; for (const k of ['bad', 'waves', 'rocks', 'pools', 'roots', 'ults', 'falls', 'shots']) G[k] = []; const b = G.boss; if (b) { G.kept = Math.min(b.max, b.hp + b.max * (endless() ? .1 : .25)); G.angry = b.angry; G.boss = null; G.fight = 0; LV.arena.gates.forEach(q => LV.set(...q, 0)); }
  for (const e of G.foes) { e.see = 0; e.st = 'idle'; e.sub = e.k === 'da' ? 1 : 0; } h.x = G.back[0]; h.y = G.back[1]; calmHero(); h.hp = Math.round(maxHp() * (endless() ? 1 : .6)); h.flasks = Math.max(h.flasks, endless() ? FLASKS : 1); h.safe = 1.5; G.dog.x = h.x - 14; G.dog.y = h.y; camera(1); G.fade = .6; sfx('trong'); say(endless() ? 'Đứng dậy nào!' : 'Miếu làng dựng bạn dậy. Đêm nay chỉ được một lần', 2600);
}

// ---------- melee ----------
function blow() {
  const o = bladeNow(), d = BLADES[o.id], i = h.comboT > 0 || h.atk ? (h.combo + 1) % d.hits.length : 0, z = d.hits[i], u = bladeExtra(o), q = { ...z, rg: z.rg * u.far * (o.rk >= EP && o.id === 'gay' ? 1.12 : 1), len: z.len / u.fast, at: z.at / u.fast, next: z.next / u.fast }; I.atk = 0; if (I.x) h.face = I.x; h.combo = i; h.comboT = q.len + .3; h.aim = 0;
  h.atk = { q, i, u, t: 0, hit: false, seen: [], face: h.face }; if (h.ground) h.vx = h.face * q.go * (I.x === h.face ? 1.5 : 1); else { h.vy = Math.min(h.vy, 30) * .5; h.vx += h.face * q.go * .3; } sfx(q.kind === 'slam' ? 'vung_nang' : 'vung', h.x, i === d.hits.length - 1 ? 1 : .75);
}
function reachOf(a) { const q = a.q, f = a.face; if (q.kind === 'spin') return [h.x - q.rg, h.y - 46, h.x + q.rg, h.y + 6]; const [y0, y1] = q.kind === 'stab' ? [-34, -4] : q.kind === 'slam' ? [-44, 8] : [-52, 6]; return f > 0 ? [h.x - 8, h.y + y0, h.x + q.rg, h.y + y1] : [h.x - q.rg, h.y + y0, h.x + 8, h.y + y1]; }
function blowTick(dt) {
  const a = h.atk, q = a.q; a.t += dt; if (a.t >= q.len) { h.atk = null; return; }
  if (a.t >= q.at && a.t < q.at + .09) { // the weapon is dangerous for a moment, not for one single picture
    const r = reachOf(a), o = bladeNow(), d = BLADES[o.id], w = strength(o) * power(), c = RANKS[o.rk].c; let n = 0, best = false;
    if (!a.hit) { a.hit = true; if (q.kind === 'slam') { const x = h.x + a.face * q.rg * .7; shake(4); sfx('re', x, .8); dust(x, h.y, 8, 90); ring(x, h.y - 4, 30, '#fbe3a0', .25); if (a.u.quake) { ring(x, h.y - 6, 90, c, .35); for (const e of targets()) if (inRound(e, x, h.y - 10, 85)) hurtFoe(e, q.dm * .4 * w, (Math.sign(e.x - h.x) || 1) * 120, false, .3); } } if (q.wave || a.u.waves) { G.shots.push({ k: 'wave', x: h.x + a.face * 26, y: h.y - 18, vx: a.face * 380, vy: 0, dm: 20 * w, life: .42, pierce: 9, seen: [], crit: q.wave, kb: 90, r: 14 }); sfx('sao', h.x, .7); } }
    for (const e of targets()) if (!a.seen.includes(e) && box(e, ...r) && clear(h, e)) { a.seen.push(e); const crit = d.crit(e, q, a.i); best = best || crit; hurtFoe(e, q.dm * w * (crit ? 1.7 : 1), (q.kind === 'spin' ? Math.sign(e.x - h.x) || a.face : a.face) * q.kb, crit, q.stun, { chill: a.u.chill, drain: a.u.drain }); n++; }
    for (const s of G.bad) if (!s.back && s.x > r[0] - 6 && s.x < r[2] + 6 && s.y > r[1] && s.y < r[3]) { s.back = true; s.vx = a.face * 380; s.vy = -20; s.g = 0; s.t = 1.2; burst(s.x, s.y, ['#fffaea', '#ffe07a'], 8, 110); sfx('gat', s.x); freeze(.05); }
    for (const j of [...G.jars]) if (box(j, ...r)) smash(j); if (G.chests) for (const j of G.chests) if (!j.open && box(j, ...r)) openChest(j);
    if (n) { sfx(best ? 'chi_mang' : 'chem', h.x, .9); freeze(q.dm > 30 ? .1 : best ? .075 : .045); shake(best || q.dm > 30 ? 4 : 1.6); if (!h.ground) h.vy = Math.min(h.vy, -40); }
  }
}
function slam() { h.dive = false; h.land = .22; shake(6); sfx('dam', h.x, .6); dust(h.x, h.y, 12, 130); ring(h.x, h.y - 3, 52, '#ffe07a', .28); let n = 0; for (const e of targets()) if (Math.abs(e.x - h.x) < 50 + e.w && e.y > h.y - 40 && e.y - e.h < h.y + 6) { hurtFoe(e, 28 * strength(bladeNow()) * power(), (Math.sign(e.x - h.x) || 1) * 160, false, .8); n++; } if (n) freeze(.08); for (const j of [...G.jars]) if (Math.abs(j.x - h.x) < 50 && Math.abs(j.y - h.y) < 24) smash(j); }
function smash(j) { const i = G.jars.indexOf(j); if (i < 0) return; G.jars.splice(i, 1); sfx('vo', j.x); burst(j.x, j.y - 10, j.k === 'thung' ? ['#a06a48', '#7a5140', '#dba56a'] : ['#b4624a', '#7d3f36', '#dd8f66'], 14, 140); const r = Math.random() * (G.mood === 'suong' ? .6 : 1); if (r < .18) drop('tim', j.x, j.y - 8); else if (r < .27) drop(rollItem(), j.x, j.y - 8); else if (r < .8) dropCoins(1 + R.night * .15, j.x, j.y - 8); }

// ---------- guns ----------
const RELOAD = () => 1 - Math.min(.6, lv('rl') * .2);
function shoot() {
  const o = gunNow(), d = gunStats(o); if (h.wait > 0 || h.load > 0 || G.shop) return; if (I.x) h.face = I.x; const from = { x: h.x + h.face * 12, y: h.y - 19 }, w = (1 + o.lv * .2) * power(); let a = 0, best = d.rg, aimed = null; // turns up or down towards the nearest one ahead
  for (const e of targets()) { const dx = (e.x - from.x) * h.face, dy = chest(e) - from.y, l = Math.hypot(dx, dy); if (dx > 0 && l < best && Math.abs(dy) < dx * 1.1 && clear(h, e)) { best = l; a = Math.atan2(dy, dx); aimed = e; } }
  h.ammo--; h.wait = d.wait; h.aim = .32; h.angle = a; const mx = from.x + h.face * 8, my = from.y + Math.sin(a) * 8, more = { dm: d.dm * w, kb: d.kb, burn: d.burn, chill: d.chill || (lv('bang') ? .8 + lv('bang') * .4 : 0), boom: d.boom, cluster: d.cluster, bounce: d.bounce || 0, rk: o.rk };
  if (d.chain) zap(mx, my, aimed, d.chain, more, d.rg, a); // a beam, not a bullet
  else for (let i = 0; i < (d.pel || 1); i++) { const u = a + (d.pel ? (i / (d.pel - 1) - .5) * d.spread * 2 + (d.pel > 3 ? rand(-.04, .04) : 0) : rand(-1, 1) * (d.spread || .015)); G.shots.push({ k: d.look || o.id, x: mx, y: my, vx: Math.cos(u) * d.v * h.face, vy: Math.sin(u) * d.v, life: d.rg / d.v, pierce: (d.pierce || 0) + lv('xuyen'), seen: [], g: d.boom ? 160 : 0, ...more }); }
  if (lv('vong') && ++G.shotN % 8 === 0) { for (let i = 0; i < 12; i++) { const u = i / 12 * TAU; G.shots.push({ k: 'sao', x: h.x, y: h.y - 16, vx: Math.cos(u) * 260, vy: Math.sin(u) * 260, dm: 9 * lv('vong') * might(R.night), life: .5, pierce: 1, seen: [], kb: 60 }); } sfx('no_nho', h.x, .5); }
  if (d.kick) { h.vx -= h.face * d.kick; shake(2.5); } sfx(o.id, h.x); burst(mx + h.face * 10, my, [RANKS[o.rk].c, '#ffe07a'], 4, 80, 10); puff(mx + h.face * 10, my, 4, .3, h.face * 30, -10); if (h.ammo <= 0) h.load = d.load * RELOAD();
}
function zap(x, y, e, n, more, rg, a) { // jumps from one to the next
  const seen = []; if (!e) return beam(x, y, x + Math.cos(a) * rg * h.face, y + Math.sin(a) * rg, '#ffe07a88', .1); while (e && n-- > 0) { seen.push(e); beam(x, y, e.x, chest(e), '#ffe07a', .13); x = e.x; y = chest(e); hurtFoe(e, more.dm, Math.sign(e.x - h.x) * more.kb, false, 0, more); e = nearby(x, y, 95).find(q => !seen.includes(q)); }
}
const toss = q => G.shots.push({ x: h.x + h.face * 8, y: h.y - 22, g: 620, life: 9, pierce: 0, seen: [], ...q });
function explode(x, y, r, dm, more = {}) {
  ring(x, y, r, more.c || '#ffb24a', .3); burst(x, y, ['#ffe07a', '#ff7a1f', '#fffaea', '#d8434f'], Math.min(34, r * .5), r * 3.4); for (let i = 0; i < 7; i++) puff(x + rand(-r, r) * .4, y + rand(-r, r) * .4, rand(6, 12), .6, rand(-30, 30), -rand(10, 40), '#6b5a5a'); shake(Math.min(9, r * .09)); sfx(r > 45 ? 'no_to' : 'no_nho', x, r > 45 ? 1 : .6);
  for (const e of targets()) if (inRound(e, x, y, r)) hurtFoe(e, dm, (Math.sign(e.x - x) || 1) * (more.kb || 180), false, more.stun, more); for (const j of [...G.jars]) if (Math.hypot(j.x - x, j.y - 10 - y) < r + 8) smash(j);
  for (let i = 0; i < (more.cluster || 0); i++) G.shots.push({ k: 'bap', x, y: y - 4, vx: rand(-150, 150), vy: rand(-260, -160), g: 620, life: 9, pierce: 0, seen: [], fuse: rand(.35, .6), dm: dm * .35, boom: 28, kb: 90, burn: more.burn });
}
function shotTick(dt) {
  G.shots = G.shots.filter(s => {
    s.life -= dt; if (s.g) s.vy += s.g * dt; if (s.seek && (s.seekT = (s.seekT || 0) - dt) <= 0) { s.seekT = .05; const e = nearby(s.x, s.y, 200).find(e => !s.seen.includes(e)); if (e) { const a = Math.atan2(chest(e) - s.y, e.x - s.x), b = Math.atan2(s.vy, s.vx), t = Math.atan2(Math.sin(a - b), Math.cos(a - b)), v = Math.hypot(s.vx, s.vy), z = b + clamp(t, -.5, .5); s.vx = Math.cos(z) * v; s.vy = Math.sin(z) * v; } }
    s.x += s.vx * dt; s.y += s.vy * dt; if (s.burn && Math.random() < .2) puff(s.x, s.y, 3, .25, 0, -10, '#ff7a1f'); const boom = () => { explode(s.x, s.y - 2, s.boom, s.dm, s); return false; };
    if (s.fuse > 0 && (s.fuse -= dt) <= 0) return boom();
    if (!s.ghost && hard(at(s.x, s.y)) || s.g && s.vy > 0 && at(s.x, s.y) === 2) { if (s.k === 'no' && s.fuse) { s.y -= s.vy * dt + 1; s.vy *= -.35; s.vx *= .55; if (Math.abs(s.vx) < 4) s.vx = 0; return true; } if (s.boom) return boom(); burst(s.x, s.y, ['#fffaea', '#e3bd6c'], 4, 70); return false; }
    const r = s.r || 3; for (const j of [...G.jars]) if (box(j, s.x - r, s.y - r, s.x + r, s.y + r)) smash(j);
    for (const e of targets()) if (!s.seen.includes(e) && box(e, s.x - r, s.y - r, s.x + r, s.y + r)) {
      if (s.boom) return boom(); s.seen.push(e); hurtFoe(e, s.dm * (s.crit ? 1.7 : 1), Math.sign(s.vx) * s.kb, !!s.crit, s.stun, s); sfx('trung', e.x, .6);
      if (s.bounce > 0) { const q = nearby(s.x, s.y, 130).find(q => !s.seen.includes(q)); if (q) { s.bounce--; const v = Math.hypot(s.vx, s.vy), a = Math.atan2(chest(q) - s.y, q.x - s.x); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.life = Math.max(s.life, .35); return true; } }
      if (s.pierce-- <= 0) return false;
    }
    return s.life > 0;
  });
  G.bad = G.bad.filter(s => {
    s.t -= dt; if (s.g) s.vy += s.g * dt; s.x += s.vx * dt; s.y += s.vy * dt; const lands = () => { if (s.venom && !s.back) G.pools.push({ x: s.x, y: groundBelow(s.x, s.y - 14), t: 2.6, dm: s.dm * .7 }); if (s.bag && !s.back) { shake(3); sfx('no_nho', s.x, .7); ring(s.x, s.y - 6, 30, '#e3bd6c', .25); if (h.safe <= 0 && Math.hypot(h.x - s.x, h.y - 12 - s.y) < 32) hurtHero(s.dm, s.x); } burst(s.x, s.y, s.venom ? ['#cfe573', '#6bb072'] : ['#e3bd6c', '#8c5a43'], s.bag ? 16 : 6, s.bag ? 130 : 60); return false; };
    if (hard(at(s.x, s.y)) || s.g && s.vy > 0 && at(s.x, s.y) === 2) return lands();
    if (s.back) { const e = targets().find(e => box(e, s.x - 5, s.y - 5, s.x + 5, s.y + 5)); if (e) { hurtFoe(e, 30 * might(R.night) * power(), Math.sign(s.vx) * 180, true); sfx('chi_mang', e.x); return false; } }
    else if (h.safe <= 0 && box(h, s.x - (s.bag ? 9 : 4), s.y - (s.bag ? 9 : 4), s.x + 4, s.y + 4)) { hurtHero(s.dm, s.x - s.vx); if (s.venom || s.bag) lands(); return false; } return s.t > 0;
  });
}

// ---------- ultimates and skills ----------
function ultimate() {
  const o = gunNow(), d = ULTS[o.id]; if (h.ult[o.id] > 0 || G.shop) return sfx('go', h.x, .3); h.ult[o.id] = ultWait(o); G.ults.push({ id: o.id, t: 0, n: 0, pw: power() * strength(o) * (o.rk === LG ? 1.4 : 1), face: h.face, x: h.x, y: h.y, c: RANKS[o.rk].c }); h.safe = Math.max(h.safe, .35); G.freeze = calm ? 0 : .12; ring(h.x, h.y - 16, 90, RANKS[o.rk].c, .45); burst(h.x, h.y - 18, [RANKS[o.rk].c, '#fffaea', '#ffe07a'], 30, 200); shake(5); sfx('ulti'); say(d.n + '!', 1100);
}
const beats = (q, time, count, fn) => { while (q.n < count && q.t >= q.n * time / count) fn(q.n++); return q.n < count; }; // calls fn count times, spread over time; false when over
const fall = (x, t, r, dm, k, stun, burn) => { const y = groundBelow(x, h.y - 60); G.falls.push({ x, y, t, t0: t, r, dm, k, stun, burn }); };
const ULT_RUN = {
  ong: (q, m = 20, more = {}) => beats(q, 1, m, i => { const l = nearby(h.x, h.y - 16, 260), e = l[i % Math.min(8, l.length || 1)], a = e ? Math.atan2(chest(e) - (h.y - 20), e.x - h.x) : (h.face > 0 ? 0 : Math.PI) + (i % 7 - 3) * .16; G.shots.push({ k: 'ong', x: h.x, y: h.y - 20, vx: Math.cos(a) * 420, vy: Math.sin(a) * 420, dm: 15 * q.pw, life: .8, pierce: 1, seen: [], kb: 50, seek: 1, ghost: 1, ...more }); if (i % 2) sfx('ong', h.x, .5); }),
  ong2: q => ULT_RUN.ong(q, 28, { bounce: 3 }),
  ot: q => { for (let i = 0; i < 2; i++) puff(h.x + h.face * 20, h.y - 18 + rand(-5, 5), rand(5, 10), .5, h.face * rand(160, 330), rand(-40, 30), pick(['#ff7a1f', '#ffe07a', '#d8434f'])); return beats(q, 1.3, 9, () => { sfx('ot', h.x, .5); shake(2); for (const e of targets()) if ((e.x - h.x) * h.face > -10 && Math.abs(e.x - h.x) < 150 + e.w && Math.abs(chest(e) - h.y + 18) < 44 + e.h / 2) hurtFoe(e, 17 * q.pw, h.face * 60, false, 0, { burn: 4 }); }); },
  bap: (q, m = 14, burn = 0) => beats(q, .8, m, i => { toss({ k: 'bap', vx: rand(-60, 240) * h.face, vy: rand(-330, -200), dm: 30 * q.pw, boom: 38, kb: 150, burn }); sfx('nem', h.x, .4); }),
  bap2: q => ULT_RUN.bap(q, 22, 3),
  no: q => { G.shots.push({ k: 'no', big: 1, r: 20, x: h.x + h.face * 20, y: h.y - 20, vx: h.face * 560, vy: 0, dm: 190 * q.pw, life: 1.3, pierce: 999, seen: [], kb: 320, stun: 1, ghost: 1 }); sfx('no2', h.x); return false; },
  no2: q => { q.cx ??= (nearby(h.x + h.face * 90, h.y - 20, 190)[0]?.x) ?? h.x + h.face * 100; return beats(q, 1.6, 40, i => { fall(q.cx + rand(-95, 95), .3, 16, 30 * q.pw, 'ten'); if (i % 4 === 0) sfx('no', q.cx, .4); }); },
  sao: q => beats(q, 1.2, 9, i => { const l = nearby(h.x, h.y - 16, 280); fall(l.length ? l[i % l.length].x : h.x + h.face * (40 + i * 20), .42, 34, 52 * q.pw, 'sao', 1.2); }),
  sao2: q => { const a = q.t * 3.4; for (let i = 0; i < 4; i++) { const b = a + i * TAU / 4; q.lines = q.lines || []; q.lines[i] = [Math.cos(b) * 110, Math.sin(b) * 110]; } beats(q, 4, 20, () => { for (const e of targets()) if (inRound(e, h.x, h.y - 18, 108)) hurtFoe(e, 13 * q.pw, Math.sign(e.x - h.x) * 40, false, 0, { chill: 1.2 }); for (const s of G.bad) if (Math.hypot(s.x - h.x, s.y - h.y + 18) < 100) s.t = 0; sfx('sao', h.x, .35); }); return q.t < 4; },
  loi: q => { fall((nearby(h.x + h.face * 80, h.y - 20, 210)[0]?.x) ?? h.x + h.face * 90, .8, 115, 280 * q.pw, 'phao', 1.4); return false; },
  loi2: q => beats(q, 1.1, 7, i => { const x = q.x + q.face * (45 + i * 38); explode(x, groundBelow(x, q.y - 60) - 8, 54, 85 * q.pw, { kb: 220, stun: .5 }); })
};
function ultTick(dt) {
  G.ults = G.ults.filter(q => { q.t += dt; return ULT_RUN[q.id](q); });
  G.falls = G.falls.filter(q => { if ((q.t -= dt) > 0) return true; if (q.k === 'ten') { burst(q.x, q.y - 3, ['#c5fbe6', '#fffaea'], 3, 70); for (const e of targets()) if (inRound(e, q.x, q.y - 10, q.r)) hurtFoe(e, q.dm, 0); } else explode(q.x, q.y - 8, q.r, q.dm, { stun: q.stun, burn: q.burn, c: q.k === 'sao' ? '#ffe07a' : '#ffb24a' }); return false; });
  G.fires = G.fires.filter(q => { q.t -= dt; if (Math.random() < .3) puff(q.x + rand(-7, 7), q.y - 3, rand(2, 5), .4, 0, -30, pick(['#ff7a1f', '#ffe07a'])); if ((q.b = (q.b || 0) - dt) <= 0) { q.b = .4; for (const e of targets()) if (inRound(e, q.x, q.y - 8, 13)) hurtFoe(e, 7 * might(R.night) * lv('lua'), 0, false, 0, { burn: 1.5 }); } return q.t > 0; });
}
function sweep(r, kb, dm, stun) { // everything around is thrown back
  ring(h.x, h.y - 16, r, '#fff1c9', .35); for (const e of targets()) if (inRound(e, h.x, h.y - 16, r)) hurtFoe(e, dm, (Math.sign(e.x - h.x) || 1) * kb, false, stun); G.bad = G.bad.filter(s => { const near = Math.hypot(s.x - h.x, s.y - h.y + 16) < r; if (near) burst(s.x, s.y, ['#fffaea'], 4, 60); return !near; }); G.pools = G.pools.filter(s => Math.abs(s.x - h.x) > r);
}
function skill() {
  I.skill = 0; if (G.shop) return; const k = R.hero, w = might(R.night) * power(); h.cd = HEROES[k].cd * (R.saved.trong ? .8 : 1); h.atk = null; h.dive = false;
  if (k === 'ti') { h.spin = .5; h.spun = []; h.roll = MOVE.rollTime; h.climb = false; if (I.x) h.face = I.x; sfx('lan', h.x); sfx('vung', h.x); }
  if (k === 'man') { sweep(92, 340, 24 * w, .25); h.safe = Math.max(h.safe, .3); G.trail.push({ k: 'khan', t: 0, l: .3 }); sfx('khan', h.x); for (const j of [...G.jars]) if (Math.abs(j.x - h.x) < 80 && Math.abs(j.y - h.y) < 30) smash(j); }
  if (k === 'tu') { sweep(165, 60, 6 * w, 2); sfx('mo', h.x); shake(4); ring(h.x, h.y - 16, 165, '#ffe07a', .6); }
  if (k === 'ren') { shake(8); sfx('dam', h.x); dust(h.x, h.y, 14, 170); ring(h.x, h.y - 4, 105, '#ff9a5a', .35); for (const e of targets()) if (inRound(e, h.x, h.y - 10, 105)) { hurtFoe(e, 44 * w, (Math.sign(e.x - h.x) || 1) * 170, true, 1); if (!FOES[e.k].boss) e.vy = -300; } for (const j of [...G.jars]) if (Math.abs(j.x - h.x) < 90 && Math.abs(j.y - h.y) < 30) smash(j); }
  if (k === 'nuoc') { heal(18, 1); sfx('hoi', h.x); burst(h.x, h.y - 20, ['#8fe07a', '#e2fff0'], 18, 80); }
  if (lv('lua')) for (let i = -2; i <= 2; i++) { const x = h.x + (k === 'ti' ? h.face * (i + 2) * 34 : i * 26); G.fires.push({ x, y: groundBelow(x, h.y - 20), t: 4 }); }
}
