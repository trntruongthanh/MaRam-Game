// The village gate: at dawn its doors swing open, and walking through them leads to the next night.
// Also the veil that closes and opens over the picture, on the way to a new night and in and out of the shop.
// Read by game.js; names such as G, T, A, MAP, light and follow belong to game.js.
const GATE = { half: 18, tall: 50, out: .85, card: 1.7, in: .85 }; // the opening in px; seconds to step in, for the road between two nights, and to step out
const CROSS = { on: 0, at: null, t: 0, then: null, away: 0, held: 0 }; // on: 1 stepping in, 2 on the road, 3 stepping out; at: the gate walked into; held: seconds in which a key still held does not walk straight back up to the gate
const VEIL = { k: 0, to: 0, sp: 1, mid: null, x: null, y: 0 }; // k: 0 nothing covered, 1 all dark; x, y: the point on the map it closes on
const ease = k => k * k * (3 - 2 * k), GATE_WALLS = [[-41, 9], [-27, 9], [27, 9], [41, 9]], GATE_DOOR = [[-9, 10], [9, 10]];
const gateBody = o => [...GATE_WALLS.map(([x, r]) => ({ x: o.x + x, y: o.y - 5, r })), ...GATE_DOOR.map(([x, r]) => ({ x: o.x + x, y: o.y - 5, r, door: 1 }))];
const gateReady = () => !!G.over && more() && !(G.story && !G.dawnTold); // the story tells its morning scene first

// ---------- the gate itself ----------
function shutGate() { // at the start of a night
  razeRoad(); G.gate = CROSS.on ? 1 : 0; G.dawnT = 0; const [x, y] = MAP.gate; if (!SOLID.some(s => s.door)) SOLID.push(...gateBody({ x, y }).filter(s => s.door));
}
function gateTick(dt) {
  if (!gateReady()) return; G.dawnT += dt;
  if (!G.gate) { SOLID = SOLID.filter(s => !s.door); G.gridOld = 1; raiseRoad(); sfx('cong_mo', ...MAP.gate); }
  G.gate = Math.min(1, G.gate + dt / 1.1);
}
function gateWalk() { // called while walking the map: the card about tomorrow, and the step through
  const p = G.p, [x, y] = MAP.gate, on = gateReady() && G.gate >= 1, dx = Math.abs(p.x - x);
  if (on && dx < GATE.half - 4 && p.y > y - 14 && p.y < y + 3) return startCross(MAP.gate);
  const [rx, ry] = roadOpen() ? MAP.red : [-999, -999], rd = Math.abs(p.x - rx), red = rd < Math.abs(dx); if (rd < GATE.half - 4 && p.y > ry - 14 && p.y < ry + 3) { takeRoad(); return startCross(MAP.red); }
  if (red && Math.hypot(rd, (p.y - ry) * .8) < 78 && !$('toast').classList.contains('on')) return deal(roadCard());
  deal(on && !$('toast').classList.contains('on') && Math.hypot(dx, (p.y - y) * .8) < 84 ? tomorrow() : shrineCard());
}
function tomorrow() { // what the next night brings; it can be read while walking up to the gate
  const n = G.night + 1; planNight(n); const goal = pickGoal(n), m = MOODS[G.moods[n]], land = landOf(n) !== G.map, left = G.shop?.night === G.night ? G.shop.picks - G.shop.got.length : shopPicks();
  const text = [bossOf(n) ? T(BOSS_NAME[bossOf(n)]) + T([' xuất hiện', ' arrives']) : m ? `${T(m.n)}: ${T(m.d)}` : '', goal ? T(['Nhiệm vụ: ', 'Goal: ']) + goalText(goal) : ''].filter(Boolean).join('. ');
  return { id: 'gate' + n, kind: 'gate', art: pic('moon ' + Math.min(LAST_NIGHT, n)), name: T(roadOpen() ? ['Cổng làng, đêm ', 'Village gate, night '] : ['Đêm ', 'Night ']) + n + (land ? ': ' + T(MAPS[landOf(n)].n) : ''), text: (text || T(['Một đêm bình thường', 'An ordinary night'])) + (left ? `<br><b class="cost">${T([`Còn ${left} lá bùa miễn phí trong cửa hàng`, `${left} free ${left > 1 ? 'charms' : 'charm'} still waiting in the shop`])}</b>` : '') };
}
const gateFar = () => gateReady() && (G.shop?.night === G.night || G.dawnT > 20) && dist({ x: MAP.gate[0], y: MAP.gate[1] }, G.p) > (roadOpen() ? 230 : 100); // the shop comes first, so the arrow waits for a visit there

let skyC = null;
function drawGate(o, open, red = 0) { // red: how solid the red gate looks; sky of the next night, the two doors, then the frame over both
  const x = o.x, y = o.y, h = GATE.half, top = y - GATE.tall, t = G ? G.t : 0;
  if (open > 0) {
    if (!skyC) { skyC = A.canvas(h * 2, GATE.tall); const q = skyC.getContext('2d'), s = q.createLinearGradient(0, 0, 0, GATE.tall); s.addColorStop(0, '#0d1b45'); s.addColorStop(.6, '#2a5a94'); s.addColorStop(1, '#9fd8e8'); q.fillStyle = s; q.fillRect(0, 0, h * 2, GATE.tall); }
    g.drawImage(skyC, x - h, top); const n = Math.min(LAST_NIGHT, G.night + (CROSS.on > 1 ? 0 : 1)); g.drawImage(A.moon(n), x - 10, top + 9, 20, 20); if (red) { g.fillStyle = 'rgba(200,30,60,.45)'; g.fillRect(x - h, top, h * 2, GATE.tall); }
    for (let i = 0; i < 9; i++) { const k = (t * .35 + i * .37) % 1; g.globalAlpha = Math.sin(k * Math.PI); g.fillStyle = i % 3 ? '#cfeaff' : '#fff1c9'; g.fillRect(Math.round(x - h + 3 + (i * 13) % (h * 2 - 6) + Math.sin(t + i) * 2), Math.round(y - 3 - k * 40), 1 + i % 2, 1 + i % 2); } g.globalAlpha = red || 1;
  }
  const w = Math.round(h * (1 - .82 * ease(open))), leaf = A.prop('canh'); g.drawImage(leaf, x - h, top, w, GATE.tall); g.save(); g.translate(x + h, top); g.scale(-1, 1); g.drawImage(leaf, 0, 0, w, GATE.tall); g.restore();
  A.put(g, red ? redGate() : propArt(o), x, y);
}
function gateGlow() { // over the dusk, so it shows from afar
  if (!(G.gate > 0)) return; const [x, y] = MAP.gate, k = ease(G.gate), b = Math.sin(G.t * 2) * 3 | 0; g.globalAlpha = k; light(x, y - 24, 56 + b, '130,195,255'); g.globalAlpha = k * .8; light(x, y + 8, 34 + b, '170,220,255'); g.globalAlpha = 1;
}

// ---------- walking through ----------
function startCross(at) {
  gatherDrops(); hideDeal(); Object.assign(CROSS, { on: 1, at, t: 0, then: null, away: 0, x: G.p.x, y: G.p.y }); mode = 'cross'; document.body.classList.add('crossing');
  Object.assign(G.p, { kx: 0, ky: 0, roll: 0, reload: 0, flash: 0, swing: null, inv: 0 }); bladeHeld = false; Object.assign(VEIL, { k: 0, to: 0, mid: null }); sfx('qua_cong'); PAD.rumble(.2, .3, 200);
}
const afterCross = f => { CROSS.on ? CROSS.then = f : f(); }; // words about the new night wait until it can be seen
function atGate(y = 4) { const p = G.p; [p.x, p.y] = [MAP.gate[0], MAP.gate[1] + y]; G.dog.x = p.x - 16; G.dog.y = p.y - 1; }
function skipCross() { if (CROSS.on === 2 && CROSS.t > .4) CROSS.t = Math.max(CROSS.t, GATE.card - .3); }
function crossTick(dt) {
  const p = G.p, [gx, gy] = CROSS.on === 1 ? CROSS.at : MAP.gate; CROSS.t += dt; G.t += dt; p.walk += dt * 9; p.moving = 1; p.aim = 0; if (CROSS.on !== 2) bits(dt); else { p.go = G.dog.go = 1; p.st = (p.st || 0) + dt * 1.8; G.dog.st = (G.dog.st || 0) + dt * 2.2; }
  if (CROSS.on === 1) {
    const k = ease(Math.min(1, CROSS.t / (GATE.out * .75))); p.x = CROSS.x + (gx - CROSS.x) * k; p.y = CROSS.y + (gy + 1 - CROSS.y) * k; G.dog.x += (gx - 12 - G.dog.x) * Math.min(1, dt * 6); G.dog.y += (gy + 1.5 - G.dog.y) * Math.min(1, dt * 6);
    const e = Math.min(1, dt * 5); cam.x += (clamp(gx - W / 2, 0, Math.max(0, WW - W)) - cam.x) * e; cam.y += (clamp(gy - 24 - H / 2, 0, Math.max(0, WH - H)) - cam.y) * e;
    Object.assign(VEIL, { k: clamp((CROSS.t - GATE.out * .25) / (GATE.out * .7), 0, 1), to: 0, sp: 0, x: gx, y: gy - 22 }); if (CROSS.t < GATE.out + .05) return;
    G.night++; startNight(); mode = 'cross'; CROSS.on = 2; CROSS.t = 0; VEIL.k = 1; // painting a new map takes a moment, hidden in the dark
    const n = G.night, about = [landOf(n) !== landOf(n - 1) || n % 5 === 1 ? T(MAP.n) : '', bossOf(n) ? T(BOSS_NAME[bossOf(n)]) : G.mood ? T(MOODS[G.mood].n) : ''].filter(Boolean).join(' · ');
    $('night').innerHTML = `<b>${T(['Đêm ', 'Night ']) + n}</b>${about ? `<span>${about}</span>` : ''}`; $('night').classList.add('on'); return;
  }
  if (CROSS.on === 2) { if (CROSS.t > GATE.card - .3) $('night').classList.remove('on'); if (CROSS.t < GATE.card) return; CROSS.on = 3; CROSS.t = 0; atGate(); follow(1); sfx('cong_dong'); return; }
  const k = Math.min(1, CROSS.t / GATE.in); p.y = gy + 4 + 24 * ease(k); G.dog.x = p.x - 18; G.dog.y = p.y - 2; G.gate = 1 - clamp((k - .35) / .65, 0, 1); follow(Math.min(1, dt * 7)); Object.assign(VEIL, { k: 1 - k, to: 0, sp: 0, x: p.x, y: p.y - 12 }); if (k < 1) return;
  CROSS.on = 0; G.gate = 0; VEIL.k = 0; mode = 'play'; document.body.classList.remove('crossing'); labels(); const f = CROSS.then; CROSS.then = null; CROSS.held = .9; f?.(); if (CROSS.away) pause();
}
const petAt = (x, y) => { const c = petFrame(); g.save(); g.translate(Math.round(x), Math.round(y - petUp())); g.scale(-1, 1); g.drawImage(c, -13, -28, 26, 29); g.restore(); };
function crossHero() { // fades into the light and out of it again
  const p = G.p, k = CROSS.on === 1 ? 1 - clamp((CROSS.t - GATE.out * .4) / (GATE.out * .35), 0, 1) : CROSS.on === 3 ? clamp(CROSS.t / .3, 0, 1) : 0; if (k <= 0) return; const o = G.guns[G.cur];
  g.globalAlpha = k; shadow(p.x, p.y, 10); petAt(G.dog.x, G.dog.y); bent(heroFrame(), p.x, p.y + 2, false, heroBend(), 0); g.drawImage(gunArt(o.id, o.rk, 34, 16), Math.round(p.x) - 10, Math.round(p.y) - 21); g.globalAlpha = 1;
}

// ---------- the veil, and the road between two nights ----------
const SKY = '#0a1730';
function openVeil(x, y, sp = 1.6) { Object.assign(VEIL, { k: 1, to: 0, sp, mid: null, x, y }); }
function through(x, y, f) { if (VEIL.mid) return; Object.assign(VEIL, { to: 1, sp: 4.5, mid: f, x, y }); mode = 'door'; } // close, run f in the dark, open again
function veilTick(dt) {
  const v = VEIL; if (v.k === v.to || !v.sp) return; v.k = v.to > v.k ? Math.min(v.to, v.k + dt * v.sp) : Math.max(v.to, v.k - dt * v.sp);
  if (v.k === 1 && v.mid) { const f = v.mid; v.mid = null; f(); Object.assign(v, { to: 0, sp: 3, x: G.p.x, y: G.p.y - 12 }); }
}
function drawVeil() { // a soft-edged circle that closes on the hero; a plain fade for people who asked for less motion
  const v = VEIL; if (v.k <= 0) return; g.setTransform(1, 0, 0, 1, 0, 0); if (CROSS.on === 2) return drawRoad();
  if (calm || v.k >= 1) { g.globalAlpha = v.k; g.fillStyle = SKY; g.fillRect(0, 0, W, H); g.globalAlpha = 1; return; }
  const [ox, oy] = G.shop?.in ? shopCam : [cam.x, cam.y], x = v.x - ox, y = v.y - oy, far = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)), r = far * 1.35 * (1 - ease(v.k)), s = g.createRadialGradient(x, y, r * .72, x, y, Math.max(1, r)); s.addColorStop(0, 'rgba(10,23,48,0)'); s.addColorStop(.6, 'rgba(10,23,48,.55)'); s.addColorStop(1, SKY); g.fillStyle = s; g.fillRect(0, 0, W, H);
}
const ROADSIDE = { dinh: ['tre', 'dinh', 'chuoi', 'rom', 'tre', 'da'], cho: ['sap', 'ghe', 'choi', 'ghe', 'sap', 'tre'], tram: ['tram', 'tram', 'choi', 'tram', 'da', 'tram'] };
function drawRoad() { // the hero walks under the moon of the night that begins
  const t = CROSS.t, a = Math.min(1, t / .35, (GATE.card - t) / .3), ground = Math.round(H * .66), slide = calm ? 40 : 40 + t * 46, up = calm ? 1 : 1 - (1 - Math.min(1, t / 1.1)) ** 3;
  g.fillStyle = SKY; g.fillRect(0, 0, W, H); if (a <= 0) return; g.globalAlpha = a; const s = g.createLinearGradient(0, 0, 0, ground); s.addColorStop(0, SKY); s.addColorStop(1, G.mood === 'mau' ? '#5a2342' : '#23507a'); g.fillStyle = s; g.fillRect(0, 0, W, ground);
  g.fillStyle = '#fff1c9'; for (let i = 0; i < 46; i++) { g.globalAlpha = a * (.3 + .5 * Math.abs(Math.sin(t * 2 + i * 1.7))); g.fillRect((i * 97) % W, (i * 53) % Math.round(ground * .8), 1, 1); } g.globalAlpha = a;
  const mx = Math.round(W / 2), my = Math.round(ground - 14 - (ground * .62) * up); light(mx, my, 70, G.mood === 'mau' ? '255,110,110' : '255,241,201'); g.drawImage(moonNow(), mx - 24, my - 24, 48, 48);
  const row = ROADSIDE[G.map]; for (let i = 0; i < Math.ceil(W / 80) + 3; i++) { const c = outline(A.prop(row[i % row.length])), x = Math.round(i * 80 - slide); g.globalAlpha = a * .85; g.drawImage(c, x - (c.width >> 1), ground + 3 - c.height); } g.globalAlpha = a;
  g.fillStyle = '#0c1a26'; g.fillRect(0, ground, W, H - ground); g.fillStyle = '#1d3a48'; g.fillRect(0, ground, W, 1); g.fillStyle = '#1a2f3a'; for (let i = 0; i < W / 22 + 3; i++) g.fillRect(Math.round(i * 22 - slide * 1.6 % 22), ground + 9 + i * 7 % 5, 8, 1);
  petAt(mx - 26, ground + 7); bent(heroFrame(), mx, ground + 9, false, heroBend(), 0); g.globalAlpha = 1;
}
