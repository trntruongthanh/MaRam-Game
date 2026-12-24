// Melee weapons: one is always at hand, next to the two guns. They share the five colours of the guns, need no ammo,
// and a swing knocks darts out of the air. Read by game.js, shop.js and goal.js; names such as G, T, RANKS and hurtFoe belong to game.js and rank.js.
// how: sweep (an arc), slam (a circle on the ground in front) or stab (a straight line). dm damage, r swings per second, rg reach in px,
// arc half the angle of a sweep, w half the width of a stab, sp size of a slam, kb push, stun seconds, cost price at the shop when common
const BLADES = {
  gay: { n: ['Đòn gánh', 'Carrying pole'], how: 'sweep', dm: 22, r: 1.7, rg: 52, arc: 1.25, kb: 210, cost: 30, d: ['Quét rộng, đẩy quái ra xa', 'Wide sweep that pushes monsters away'], x: [{ arc: Math.PI }, ['Quét trọn một vòng quanh người', 'Sweeps a full circle around you']] },
  liem: { n: ['Liềm gặt', 'Sickle'], how: 'sweep', dm: 19, r: 3.2, rg: 42, arc: 1, kb: 80, cost: 40, d: ['Chém rất nhanh, tầm ngắn', 'Very fast, short reach'], x: [{ drain: 1 }, ['Hạ một con bằng liềm hồi 1 máu', 'Each kill with it restores 1 health']] },
  dinhba: { n: ['Đinh ba', 'Trident'], how: 'stab', dm: 40, r: 1.5, rg: 82, w: 10, kb: 150, cost: 70, d: ['Đâm thẳng, xa nhất, xuyên cả hàng', 'Longest reach, stabs through a whole line'], x: [{ chill: 2 }, ['Trúng là quái đi chậm 2 giây', 'Hits slow monsters for 2 seconds']] },
  chay: { n: ['Chày giã gạo', 'Rice pestle'], how: 'slam', dm: 62, r: 1, rg: 34, sp: 40, kb: 130, stun: .8, cost: 80, d: ['Chậm mà nặng, nện choáng cả đám', 'Slow and heavy, stuns a whole group'], x: [{ quake: 1 }, ['Nện xong đất rung thêm một vòng rộng', 'The ground shakes once more, wider']] },
  guom: { n: ['Gươm thần', 'Turtle sword'], how: 'sweep', dm: 36, r: 2.1, rg: 54, arc: 1.15, kb: 120, cost: 120, d: ['Gươm rùa vàng trao: nhanh, rộng và đau', 'The Golden Turtle\'s blade: quick, wide and sharp'], x: [{ wave: 1 }, ['Mỗi nhát chém phóng ra một luồng sáng', 'Every swing sends out a wave of light']] }
};
const BLADE_RARE = 1.15, BLADE_FAST = 1.25; // reach from Rare up, speed at Legendary
const BLADE_TEXT = [null, ['Sát thương +15%', 'Damage +15%'], ['Sát thương +30%, tầm đánh +15%', 'Damage +30%, reach +15%'], ['Sát thương +45%, tầm đánh +15%', 'Damage +45%, reach +15%'], ['Sát thương +65%, tầm đánh +15%, đánh nhanh hơn 25%', 'Damage +65%, reach +15%, 25% faster']];
// chances that whoever drops a gun drops a melee weapon as well
const BLADE_DROP = { carrier: .45, leader: .5, boss: 1, goal: .35 };

// ---------- a weapon, its rank and its level ----------
const newBlade = (id, rk = 0, lv = 0) => ({ id, rk, lv }), bladeNow = () => G.blades[G.hand] || G.blades[0];
const loadBlades = l => { const ok = (l || []).filter(o => BLADES[o?.id] && RANKS[o.rk]).map(o => newBlade(o.id, o.rk, o.lv || 0)); return ok.length ? ok : [newBlade('gay')]; };
const bladeStats = o => { const d = BLADES[o.id], far = o.rk >= RARE ? BLADE_RARE : 1; return { ...d, dm: d.dm * RANKS[o.rk].dm * (1 + o.lv * .2), rg: d.rg * far, sp: (d.sp || 0) * far, r: d.r * (o.rk === LEGEND ? BLADE_FAST : 1), ...(o.rk >= EPIC ? d.x[0] : {}) }; };
const bladeName = o => `${T(BLADES[o.id].n)} (${T(RANKS[o.rk].n)})`;
const bladeText = o => T(BLADES[o.id].d) + '. ' + (o.rk ? T(BLADE_TEXT[o.rk]) + '. ' : '') + (o.rk >= EPIC ? T(BLADES[o.id].x[1]) + '. ' : '');
const bladeHow = () => PAD.on ? ['nhấn giữ cần bên phải', 'press and hold the right stick'] : isTouch() ? ['giữ nút hình vũ khí', 'hold the weapon button'] : ['giữ V', 'hold V'];

// ---------- finding, merging and choosing ----------
function rollBlade(from) { const all = Object.keys(BLADES); return { id: Math.random() < .5 ? pick(G.blades).id : pick(all), rk: rollRank(from) }; }
function bladeDrop(e) { // called when a monster that carries a gun falls
  const boss = FOES[e.k].boss, from = boss ? 'boss' + Math.min(LAST_NIGHT, G.night) : e.elite ? leadOdds() : G.night < 5 ? 'early' : 'mid';
  if (Math.random() < BLADE_DROP[boss ? 'boss' : e.elite ? 'leader' : 'carrier']) dropGun(e.x - 26, e.y + 6, rollBlade(from));
}
function takeBlade({ id, rk }) { // the same rules as guns: two alike merge, a better one replaces, a worse one is sold; a new kind joins the bundle
  const p = G.p, r = RANKS[rk], o = G.blades.find(q => q.id === id), now = bladeNow(); let say, got = o;
  if (o && (rk < o.rk || o.rk === LEGEND)) { G.coins += r.sell; num('+' + r.sell, p.x, p.y - 34, '#ffe07a'); sfx('xu'); return toast(T([`Bán ${BLADES[id].n[0]} (${r.n[0]}) được ${r.sell} xu`, `Sold the ${BLADES[id].n[1]} (${r.n[1]}) for ${r.sell} coins`])); }
  if (o) { const same = rk === o.rk; o.rk = same ? rk + 1 : rk; say = T(same ? ['Ghép 2 món cùng bậc: ', 'Two alike merged: '] : ['Lên bậc: ', 'Rank up: ']) + bladeName(o); }
  else {
    got = newBlade(id, rk); G.blades.push(got); const use = rk > now.rk || rk === now.rk && now.id === 'gay' && !now.lv; if (use) G.hand = G.blades.length - 1;
    say = T(['Nhặt được ', 'Found: ']) + bladeName(got) + (use ? '' : isTouch() || PAD.on ? T(['. Bấm Dừng để đổi sang món này', '. Pause to switch to it']) : T(['. Bấm 3 để đổi sang món này', '. Press 3 to switch to it']));
  }
  const c = RANKS[got.rk].c; ring(p.x, p.y - 10, 70, c); burst(p.x, p.y - 14, [c, '#fffaea'], 24, 130); sfx('ghep'); toast(say, 3000);
}
function nextBlade() { if (G.p.swing) return; if (G.blades.length < 2) return toast(T(['Bạn mới có một món cận chiến', 'You only have one melee weapon'])); G.hand = (G.hand + 1) % G.blades.length; const o = bladeNow(); sfx('nap'); toast(bladeName(o), 1200); }
const bladeCards = () => `<div class="folk armory">${G.blades.map((o, i) => `<div><canvas data-a="rgun ${o.id} ${o.rk}"></canvas><span><b>${T(BLADES[o.id].n)}</b> <b style="color:${RANKS[o.rk].c}">${T(RANKS[o.rk].n)}</b>${T([', cấp ', ', level '])}${o.lv + 1}<br>${bladeText(o)}${G.blades.length < 2 ? '' : `<br>${i === G.hand ? `<b class="cost">${T(['Đang dùng', 'In use'])}</b>` : btn('blade ' + i, T(['Dùng món này', 'Use this one']))}`}</span></div>`).join('')}</div>`;

// ---------- the swing ----------
const HIT_AT = .35; // how far into the swing it lands
let bladeHeld = false; // the on-screen button
const slashing = () => bladeHeld || PAD.blade || !PAD.on && !!keys.KeyV;
const angleTo = e => Math.atan2(e.y - Math.min(e.r || 8, 14) - (G.p.y - 12), e.x - G.p.x);
function inSwing(q, e) {
  const p = G.p, d = q.d, r = e.r || 8, far = dist(e, p); if (e.sub > 0) return false;
  if (d.how === 'slam') return Math.hypot(e.x - q.x, e.y - q.y) < d.sp + r;
  if (far > d.rg + r) return false; if (far < r + 12) return d.how !== 'stab' || Math.abs(turn(angleTo(e), q.a)) < 1.2;
  if (d.how === 'stab') { const u = angleTo(e); return Math.cos(u - q.a) > 0 && Math.abs(Math.sin(u - q.a)) * far < d.w + r; }
  return Math.abs(turn(angleTo(e), q.a)) < d.arc + Math.asin(Math.min(1, r / far));
}
function startSwing() {
  const p = G.p, o = bladeNow(), d = bladeStats(o), len = 1 / d.r / (1 + lv('lieu') * .7 * (1 - p.hp / maxHp())); let a = p.aim;
  const spot = b => ({ d, a: b, x: p.x + Math.cos(b) * d.rg, y: p.y + Math.sin(b) * d.rg }), near = l => l.filter(e => !(e.sub > 0) && dist(e, p) < d.rg + d.sp + (e.r || 8) + 6 && canSee(p, e)).sort((b, c) => dist(b, p) - dist(c, p))[0];
  if (!G.foes.some(e => inSwing(spot(a), e))) { const t = near(G.foes) || !G.boxes.some(b => inSwing(spot(a), b)) && near(G.boxes); if (t) a = angleTo(t); } // nothing that way: turn to the nearest one in reach
  p.side = -(p.side || 1); p.swing = { ...spot(a), o, t: 0, len, show: Math.min(.3, len * .8), dir: p.side, hit: 0 }; store.set('toldBlade', '1'); sfx(d.how === 'slam' ? 'vung_nang' : 'vung', null, null, .8);
}
function strike(q, list, dm, kb) { // every monster in the list takes a hit
  const p = G.p, before = G.felled || 0; G.byBlade = 1;
  for (const e of list) {
    const boss = FOES[e.k].boss, u = angleTo(e), k = kb * (boss ? .12 : e.elite ? .5 : 1); e.kx += Math.cos(u) * k; e.ky += Math.sin(u) * k;
    if (q.d.stun) e.stun = Math.max(e.stun, boss ? .15 : q.d.stun); if (q.d.chill) e.slow = Math.max(e.slow || 0, q.d.chill); if (lv('bang')) e.slow = Math.max(e.slow || 0, .8 * lv('bang'));
    hitSpark({ k: 'blade', rk: q.o.rk, vx: Math.cos(u), vy: Math.sin(u) }, e.x - Math.cos(u) * 4, e.y - Math.min(e.r, 14)); hurtFoe(e, dm);
  }
  G.byBlade = 0; const won = (G.felled || 0) - before; if (q.d.drain && won && p.hp < maxHp() && !G.over) heal(won);
}
function land(q) { // the moment the weapon connects
  const p = G.p, d = q.d; q.hit = 1; if (d.how === 'slam') { q.x = p.x + Math.cos(q.a) * d.rg; q.y = p.y + Math.sin(q.a) * d.rg; }
  const list = G.foes.filter(e => inSwing(q, e) && canSee(p, e)); strike(q, list, d.dm, d.kb);
  if (list.length) { sfx('chem', null, null, .9); PAD.rumble(.4, .3, 90); if (!calm && d.dm > 30) G.freeze = Math.max(G.freeze, .03); }
  for (const b of [...G.boxes]) if (inSwing(q, b)) smash(b);
  G.bad = G.bad.filter(s => { if (s.bag || s.venom || !inSwing(q, { x: s.x, y: s.y + 12, r: 8 })) return true; burst(s.x, s.y, ['#fffaea', '#ffe07a'], 8, 120); sfx('gat', s.x, s.y); return false; }); // darts and seeds are knocked away
  if (d.how === 'slam') { G.shake = Math.max(G.shake, 4); sfx('re', q.x, q.y); chips(q.x, q.y, ['#8c5a43', '#b98157', '#5b3831'], 9, 90); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; puff(q.x + Math.cos(a) * 10, q.y + Math.sin(a) * 6, 'smoke', rand(3, 6), rand(.3, .55), Math.cos(a) * 70, Math.sin(a) * 45, '#c9b8a4'); } G.cuts.push({ k: 'ring', x: q.x, y: q.y, r: d.sp, t: 0, l: .28, rk: q.o.rk }); if (d.quake) G.cuts.push({ k: 'quake', x: q.x, y: q.y, r: d.sp * 1.9, t: -.22, l: .35, rk: q.o.rk, q }); }
  if (d.wave) G.cuts.push({ k: 'wave', x: p.x + Math.cos(q.a) * 24, y: p.y + Math.sin(q.a) * 24, a: q.a, t: 0, l: .45, rk: q.o.rk, q, seen: [...list] });
}
function bladeTick(dt) {
  const p = G.p; let q = p.swing;
  if (q && (q.t += dt) >= q.len) q = p.swing = null; if (q && !q.hit && q.t >= q.show * HIT_AT) land(q);
  if (!q && slashing() && !(p.roll > 0) && !G.over) startSwing();
  G.cuts = G.cuts.filter(c => {
    const old = c.t; c.t += dt;
    if (c.k === 'quake' && old < 0 && c.t >= 0) { G.shake = Math.max(G.shake, 5); sfx('dam', c.x, c.y, .45); strike(c.q, G.foes.filter(e => !(e.sub > 0) && Math.hypot(e.x - c.x, e.y - c.y) < c.r + e.r), c.q.d.dm * .4, 90); }
    if (c.k === 'wave') { c.x += Math.cos(c.a) * 330 * dt; c.y += Math.sin(c.a) * 330 * dt; const l = G.foes.filter(e => !c.seen.includes(e) && !(e.sub > 0) && Math.hypot(e.x - c.x, e.y - c.y) < e.r + 16); c.seen.push(...l); if (l.length) strike(c.q, l, c.q.d.dm * .5, 60); if (SOLID.some(s => Math.hypot(s.x - c.x, s.y - c.y) < s.r)) return false; }
    return c.t < c.l;
  });
  if (!G.les && !G.over && !store.get('toldBlade') && G.nt > 8 && G.foes.some(e => !(e.sub > 0) && dist(e, p) < 60)) { store.set('toldBlade', '1'); const [vi, en] = bladeHow(); toast(T([`Quái áp sát thì ${vi} để đánh gần, không tốn đạn`, `Monsters too close? ${en[0].toUpperCase() + en.slice(1)} to hit them, no ammo needed`]), 4500); }
}

// ---------- drawing ----------
const swingPart = q => { const k = Math.min(1, q.t / q.show); return 1 - (1 - k) ** 3; }; // fast at first, then settles
const swingArc = q => Math.min(q.d.arc, Math.PI * .98);
const swingAngle = q => q.d.how === 'sweep' ? q.a + q.dir * swingArc(q) * (swingPart(q) * 2 - 1) : q.d.how === 'slam' ? q.a + (Math.cos(q.a) < 0 ? 1 : -1) * 1.9 * (1 - Math.min(1, q.t / (q.show * HIT_AT)) ** 2) : q.a;
const swingLean = () => { const q = G.p.swing; return Math.sin(Math.min(1, q.t / q.show) * Math.PI) * (q.d.how === 'slam' ? .24 : .15); }; // the body follows through
function drawSwing(bob) { // in the hero's hands, in place of the gun
  const p = G.p, q = p.swing, a = swingAngle(q), k = Math.min(1, q.t / q.show), out = q.d.how === 'stab' ? Math.sin(k * Math.PI) * 26 - 6 : 0, flat = Math.cos(a) < 0; g.save(); g.translate(Math.round(p.x), Math.round(p.y) - 10 - bob); g.rotate(a); if (flat) g.scale(1, -1);
  g.drawImage(gunArt(q.o.id, q.o.rk), -5 + out, -12); aura(q.o, -4 + out, -11, 46, 22); g.fillStyle = A.C.skin[1]; g.fillRect(1 + out, -2, 4, 4); g.fillRect(8 + out, -2, 4, 4); g.restore();
}
function drawSlung(left, bob) { // on the hero's back while the gun is out
  const p = G.p, o = bladeNow(); g.save(); g.translate(Math.round(p.x) + (left ? 3 : -3), Math.round(p.y) - 14 - bob); g.rotate(left ? -Math.PI * .3 : -Math.PI * .7); g.drawImage(gunArt(o.id, o.rk, 36, 17), -17, -9); aura(o, -16, -8, 36, 17, .45, true); g.restore();
}
function crescent(x, y, a0, a1, r, thick, c, o) { // widest in the middle, sharp at both ends
  g.globalAlpha = o; g.fillStyle = c; g.beginPath(); const n = 14; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n, w = r - thick * Math.sin(i / n * Math.PI); g.lineTo(x + Math.cos(a) * w, y + Math.sin(a) * w); } g.fill();
}
function drawCuts() { // over the darkness: the trail of the swing, shock rings and waves of light
  const p = G.p, q = p.swing;
  if (q && q.t < q.show * 1.1) {
    const c = RANKS[q.o.rk].c, k = Math.min(1, q.t / q.show), x = p.x, y = p.y - 10, o = 1 - k * .85;
    if (q.d.how === 'sweep') { const a1 = swingAngle(q), a0 = Math.abs(a1 - (q.a - q.dir * swingArc(q))) > 2.2 ? a1 - q.dir * 2.2 : q.a - q.dir * swingArc(q); crescent(x, y, a0, a1, q.d.rg, q.d.rg * .4, c, .4 * o); crescent(x, y, a0, a1, q.d.rg - 1, q.d.rg * .16, q.o.rk ? HUE[q.o.rk][0] : '#fffaea', .85 * o); }
    if (q.d.how === 'stab') { const ca = Math.cos(q.a), sa = Math.sin(q.a), far = q.d.rg * (.5 + .5 * Math.min(1, k * 3)); for (const [w, s, z] of [[7, c, .4], [2, '#fffaea', .9]]) { g.globalAlpha = z * o; g.fillStyle = s; g.beginPath(); g.moveTo(x + ca * far, y + sa * far); g.lineTo(x + ca * 22 - sa * w, y + sa * 22 + ca * w); g.lineTo(x + ca * 22 + sa * w, y + sa * 22 - ca * w); g.fill(); } }
    if (q.o.rk) drawTrail(q); if (q.o.rk > 1) light(x + Math.cos(swingAngle(q)) * 30, y + Math.sin(swingAngle(q)) * 30, 20 + q.o.rk * 4, RANKS[q.o.rk].l); g.globalAlpha = 1;
  }
  for (const s of G.cuts) {
    if (s.t < 0) continue; const k = s.t / s.l, c = RANKS[s.rk].c;
    if (s.k === 'wave') { light(s.x, s.y - 10, 30, RANKS[s.rk].l); crescent(s.x - Math.cos(s.a) * 16, s.y - 10 - Math.sin(s.a) * 16, s.a - 1, s.a + 1, 22, 11, c, .8 * (1 - k * k)); crescent(s.x - Math.cos(s.a) * 16, s.y - 10 - Math.sin(s.a) * 16, s.a - .8, s.a + .8, 22, 5, '#fffaea', 1 - k * k); }
    else { const r = s.r * (.35 + .65 * Math.sqrt(k)); for (const [w, z, o] of [[5, c, .5], [2, '#fffaea', .8]]) { g.globalAlpha = o * (1 - k); g.strokeStyle = z; g.lineWidth = w; g.beginPath(); g.ellipse(s.x, s.y, r, r * .7, 0, 0, TAU); g.stroke(); } g.lineWidth = 1; if (s.rk) drawShock(s, k, r); }
    g.globalAlpha = 1;
  }
}
function bladeTile(x, y) { // at the bottom, after the ultimate
  const o = bladeNow(); R(x, y, 38, 22, o.rk ? RANKS[o.rk].c : A.OUT); R(x + 1, y + 1, 36, 20, G.p.swing ? '#3d7488' : '#28566a'); g.drawImage(A.gun(o.id), x + 2, y + 3, 34, 16);
  if (!PAD.on) { R(x + 14, y - 9, 10, 9, A.OUT); for (const [a, b, h] of [[16, 0, 3], [17, 2, 2], [18, 4, 2], [19, 4, 2], [20, 2, 2], [21, 0, 3]]) R(x + a, y - 7 + b, 1, h, '#fff1c9'); } // the letter V
}

// ---------- in the shop ----------
const BLADE_SPOTS = { up: [136, 262], sale: [214, 262] };
function bladeStands(poor) { // sharpen the one in hand, and one offer a day
  const o = bladeNow(), c = upCost(o), s = G.shop, list = [{ id: 'blade' + o.id, kind: 'blade', x: BLADE_SPOTS.up[0], y: BLADE_SPOTS.up[1], gun: o.id, rk: o.rk, art: pic(`rgun ${o.id} ${o.rk}`), name: T(['Mài ', 'Sharpen ']) + bladeName(o), text: T([`Cấp ${o.lv + 1} lên cấp ${o.lv + 2}, sát thương +20%`, `Level ${o.lv + 1} to ${o.lv + 2}, damage +20%`]), cost: c, verb: ['Mài', 'Sharpen'], why: poor(c), act: () => { o.lv++; sfx('dam'); } }];
  if (s.blade === undefined) s.blade = rollBlade(G.night < 5 ? 'early' : 'mid'); const b = s.blade; if (!b) return list;
  const mine = G.blades.find(q => q.id === b.id), price = Math.round(BLADES[b.id].cost * [.6, 1, 1.6, 2.6, 4][b.rk]), worse = mine && (mine.rk > b.rk || mine.rk === LEGEND);
  list.push({ id: 'sale' + b.id + b.rk, kind: 'blade', x: BLADE_SPOTS.sale[0], y: BLADE_SPOTS.sale[1], gun: b.id, rk: b.rk, art: pic(`rgun ${b.id} ${b.rk}`), name: bladeName(b), text: T(['Vũ khí cận chiến hôm nay. ', 'Today\'s melee weapon. ']) + bladeText(b) + (mine && mine.rk === b.rk && !worse ? T(['Cùng bậc với món bạn có, mua là ghép lên một bậc.', 'Same rank as yours: buying it moves yours up a rank.']) : ''), cost: price, why: worse ? T(['Món của bạn đã xịn hơn', 'Yours is already better']) : poor(price), act: () => { s.blade = null; takeBlade(b); } });
  return list;
}
const drawBladeStand = (e, on, bob) => { if (on) light(e.x, e.y - 36, 34, '255,225,150'); g.drawImage(gunArt(e.gun, e.rk), e.x - 24, e.y - 50 + bob); aura({ id: e.gun, rk: e.rk }, e.x - 23, e.y - 49 + bob, 46, 22); };
