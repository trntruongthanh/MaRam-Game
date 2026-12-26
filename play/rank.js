// Gun ranks and ultimates: what each colour gives, how ranked guns drop and merge, and one ultimate for every gun.
// Read by game.js and shop.js; names such as G, T, GUNS, light and toast belong to game.js.
// c colour, l the same colour as light, dm damage, sell coins for a gun that is no use
const RANKS = [
  { n: ['Thường', 'Common'], c: '#fffaea', l: '255,250,234', dm: 1, sell: 5 },
  { n: ['Tốt', 'Good'], c: '#7ddc6a', l: '125,220,106', dm: 1.15, sell: 8, d: ['Sát thương +15%', 'Damage +15%'] },
  { n: ['Hiếm', 'Rare'], c: '#58a8ff', l: '88,168,255', dm: 1.3, sell: 15, d: ['Sát thương +30%, băng đạn +40%', 'Damage +30%, ammo +40%'] },
  { n: ['Sử thi', 'Epic'], c: '#b983ff', l: '185,131,255', dm: 1.45, sell: 30, d: ['Sát thương +45%, băng đạn +40%', 'Damage +45%, ammo +40%'] },
  { n: ['Huyền thoại', 'Legendary'], c: '#ffc42e', l: '255,196,46', dm: 1.65, sell: 60, d: ['Sát thương +65%, băng đạn +40%, ulti mạnh hơn 40% và hồi nhanh hơn 20%', 'Damage +65%, ammo +40%, ultimate 40% stronger and ready 20% sooner'] }
];
const RARE = 2, EPIC = 3, LEGEND = 4;
// what an epic or legendary gun can do on top
const EXTRA = {
  ong: [{ bounce: 1 }, ['Đạn nảy sang 1 con nữa', 'Shots bounce to 1 more']], ong2: [{ bounce: 5 }, ['Đạn nảy sang 5 con', 'Shots bounce to 5 more']],
  ot: [{ pierce: 2 }, ['Mảnh ớt xuyên 2 con', 'Shards pierce 2']], bap: [{ burn: 2 }, ['Đạn đốt cháy quái', 'Shots set monsters on fire']], bap2: [{ pierce: 2 }, ['Đạn xuyên 2 con', 'Shots pierce 2']],
  no: [{ chill: 1.5 }, ['Mũi tên làm quái chậm lại', 'Bolts slow monsters']], no2: [{ chill: 1.5 }, ['Mũi tên làm quái chậm lại', 'Bolts slow monsters']],
  sao: [{ chain: 5 }, ['Tia nảy qua 5 con', 'Beam chains to 5']], sao2: [{ chain: 9 }, ['Tia nảy qua 9 con', 'Beam chains to 9']],
  loi: [{ cluster: 3 }, ['Nổ xong bung thêm 3 quả con', 'Each blast scatters 3 more']], loi2: [{ cluster: 6 }, ['Nổ xong bung thêm 6 quả con', 'Each blast scatters 6 more']]
};
// chances of each rank, by where the gun comes from
const ODDS = { early: [0, 75, 22, 3, 0], mid: [0, 45, 42, 12, 1], lead: [0, 25, 48, 23, 4], late: [0, 8, 42, 38, 12], boss5: [0, 0, 70, 27, 3], boss10: [0, 0, 0, 70, 30], boss15: [0, 0, 0, 0, 100], goal: [0, 0, 100, 0, 0], goal2: [0, 0, 75, 25, 0], goal3: [0, 0, 35, 47, 18], road: [0, 0, 55, 45, 0], road2: [0, 0, 0, 80, 20] };

// ---------- a gun and its rank ----------
const STATS = {};
const gunStats = o => STATS[o.id + o.rk] || (STATS[o.id + o.rk] = (() => { const d = GUNS[o.id], k = o.rk >= RARE ? 1.4 : 1; return { ...d, dm: d.dm * RANKS[o.rk].dm, mag: Math.round(d.mag * k), res: Math.round(d.res * k), ...(o.rk >= EPIC ? EXTRA[o.id][0] : {}) }; })());
const newGun = (id, rk = 0, lv = 0) => { const d = gunStats({ id, rk }); return { id, lv, rk, mag: d.mag, res: d.res, ult: 0 }; };
const packGun = o => ({ id: o.id, lv: o.lv, rk: o.rk }), unpackGun = o => newGun(o.id, o.rk, o.lv);
const refill = o => { const d = gunStats(o); o.mag = d.mag; o.res = d.res; };
const covers = (o, id) => o.id === id || !!GUNS[o.id].base?.includes(id); // a fused gun also counts as the guns it was made from
const rankName = o => `${T(GUNS[o.id].n)} (${T(RANKS[o.rk].n)})`;
const rankText = o => o.rk ? T(RANKS[o.rk].d) + '. ' + (o.rk >= EPIC ? T(EXTRA[o.id][1]) + '. ' : '') : '';
const ultText = o => `<b>Ulti ${T(ULTS[o.id].n)}</b>: ${T(ULTS[o.id].d)}, ${T(['hồi ', 'ready every '])}${Math.round(ultWait(o))}${T([' giây', ' seconds'])}`;
// the gun with a one pixel edge in its rank's colour; the canvas is 2 px larger than w x h
const RANKED = {};
function gunArt(id, rk = 0, w = 46, h = 22) {
  const key = [id, rk, w, h].join(); if (RANKED[key]) return RANKED[key]; const src = ART.gun(id), c = ART.canvas(w + 2, h + 2), q = c.getContext('2d'); q.imageSmoothingEnabled = false;
  if (+rk) { for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) q.drawImage(src, x, y, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = RANKS[rk].c; q.fillRect(0, 0, w + 2, h + 2); q.globalCompositeOperation = 'source-over'; }
  q.drawImage(src, 1, 1, w, h); return RANKED[key] = c;
}
ART.rgun = (id, rk) => gunArt(id, rk);

// ---------- dropping and picking up ----------
const rollRank = (from, odds = ODDS) => { let n = Math.random() * 100, rk = 0; const o = odds[from] || odds.boss5; while (n >= o[rk] && rk < LEGEND) n -= o[rk++]; return rk; };
function rollGun(from) {
  const rk = rollRank(from);
  const mine = G.guns.map(o => pick(GUNS[o.id].base || [o.id])); return { id: Math.random() < .6 ? pick(mine) : pick(['ong', ...RACK]), rk }; // often one the hero already carries, so it can merge
}
const leadOdds = () => G.night > 10 ? 'late' : 'lead';
function dropGun(x, y, gun) { drop('gun', x, y, true); G.drops[G.drops.length - 1].gun = gun; ring(x, y - 8, 46, RANKS[gun.rk].c); }
function takeGun({ id, rk }) { // merges by itself: two alike make the next rank, a better one replaces, a worse one is sold
  if (BLADES[id]) return takeBlade({ id, rk });
  G.bag[id] = 1; const p = G.p, r = RANKS[rk], o = G.guns.find(q => covers(q, id)) || G.stash.find(q => covers(q, id)); let say;
  if (o && (rk < o.rk || o.rk === LEGEND)) { G.coins += r.sell; num('+' + r.sell, p.x, p.y - 34, '#ffe07a'); sfx('xu'); return toast(T([`Bán ${GUNS[id].n[0]} (${r.n[0]}) được ${r.sell} xu`, `Sold the ${GUNS[id].n[1]} (${r.n[1]}) for ${r.sell} coins`])); }
  if (o) { const same = rk === o.rk; o.rk = same ? rk + 1 : rk; refill(o); say = T(same ? ['Ghép 2 súng cùng bậc: ', 'Two alike merged: '] : ['Súng lên bậc: ', 'Gun rank up: ']) + rankName(o); }
  else { const q = newGun(id, rk); if (G.guns[1]) { G.stash.push(q); say = rankName(q) + T([' đã cất, trời sáng ghé kệ súng trong cửa hàng để đổi', ' put away, swap to it at the shop rack at dawn']); } else { G.guns[1] = q; G.cur = 1; p.reload = 0; say = T(['Nhặt được ', 'Found: ']) + rankName(q); } }
  const c = RANKS[o ? o.rk : rk].c; ring(p.x, p.y - 10, 70, c); burst(p.x, p.y - 14, [c, '#fffaea'], 24, 130); sfx('ghep'); toast(say, 3000);
}
function stashGun(o) { // back on the shop rack; two of one family become one, and the better of each part stays
  const i = G.stash.findIndex(q => covers(q, o.id) || covers(o, q.id)); if (i < 0) return G.stash.push(o);
  const q = G.stash[i], id = GUNS[o.id].base ? o.id : q.id; G.stash[i] = newGun(id, Math.min(LEGEND, q.rk === o.rk ? q.rk + 1 : Math.max(q.rk, o.rk)), Math.max(q.lv, o.lv));
}

// ---------- ultimates: the harder one hits, the longer it takes to come back ----------
const ultWait = o => ULTS[o.id].cd * (o.rk === LEGEND ? .8 : 1);
const beats = (q, time, count, fn) => { while (q.n < count && q.t >= q.n * time / count) fn(q.n++); return q.n < count; }; // calls fn count times, spread over time; false when over
const splash = (x, y, r, dm, also) => { for (const e of [...G.foes]) if (Math.hypot(e.x - x, e.y - 6 - y) < r + e.r && !(e.sub > 0)) { also?.(e); hurtFoe(e, dm); } for (const b of [...G.boxes]) if (Math.hypot(b.x - x, b.y - y) < r + b.r) smash(b); };
const spray = (q, a, dm, more) => G.shots.push({ k: 'ong', x: G.p.x, y: G.p.y - 12, vx: Math.cos(a) * 310, vy: Math.sin(a) * 310, a, left: 240, dm: dm * q.pw, pierce: 1 + lv('xuyen'), seen: [], rk: q.rk, ...more });
const seek = (q, i) => { const p = G.p, near = G.foes.filter(e => !(e.sub > 0) && dist(e, p) < 230 && canSee(p, e)).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 8), e = near[i % near.length]; return e ? Math.atan2(e.y - e.r - (p.y - 12), e.x - p.x) : q.a + i * .7; }; // near monsters in turn, or a spiral when there are none
const around = (q, r) => { const a = rand(0, TAU), d = Math.sqrt(Math.random()) * r; return [q.x + Math.cos(a) * d, q.y + Math.sin(a) * d * .8]; };
const kernel = (q, r, dm, hot) => { const [x, y] = around(q, 85), p = G.p, f = rand(.45, .65); G.shots.push({ k: 'bomb', corn: 1, hot, x: p.x, y: p.y - 12, vx: (x - p.x) / f, vy: (y - p.y) / f, left: 1e9, fuse: f, f0: f, br: r, bd: dm * q.pw }); };
const fall = (q, k, x, y, t, r, dm) => G.falls.push({ k, x, y, t, t0: t, r, dm: dm * q.pw, rk: q.rk });
const scorchAhead = (q, a) => { for (const e of [...G.foes]) { const d = Math.hypot(e.x - G.p.x, e.y - 10 - (G.p.y - 12)); if (d < 145 + e.r && !(e.sub > 0) && Math.abs(turn(Math.atan2(e.y - 10 - (G.p.y - 12), e.x - G.p.x), a)) < .45 && canSee(G.p, e)) { e.burn = 4; e.kx += Math.cos(a) * 40; e.ky += Math.sin(a) * 40; hurtFoe(e, 14 * q.pw); } } };
const ULTS = {
  ong: { cd: 14, n: ['Đạn đuổi ma', 'Ghost chaser'], d: ['bắn dồn 20 viên, viên nào cũng tự tìm quái', '20 quick shots that each pick out a monster'], run: q => beats(q, 1, 20, i => { spray(q, seek(q, i), 14, { pierce: 2 + lv('xuyen') }); if (i % 2) sfx('ong', null, null, .6); }) },
  ong2: { cd: 18, n: ['Bão đạn nảy', 'Bouncing storm'], d: ['bắn dồn 28 viên tự tìm quái, mỗi viên nảy sang 3 con', '28 quick shots that pick out monsters, each bounces to 3 more'], run: q => beats(q, 1.1, 28, i => { spray(q, seek(q, i), 14, { bounce: 3 }); if (i % 3 === 0) sfx('ong2', null, null, .7); }) },
  ot: { cd: 20, n: ['Rồng phun lửa', 'Dragon breath'], d: ['phun lửa phía trước, thiêu cháy cả đám', 'a stream of fire that burns everything ahead'], run: q => beats(q, 1.6, 16, i => {
    const p = G.p, a = p.aim, x = p.x + Math.cos(a) * 22, y = p.y - 12 + Math.sin(a) * 22; scorchAhead(q, a); if (i % 4 === 0) sfx('ot', null, null, .8); G.shake = Math.max(G.shake, 2);
    for (let k = 0; k < 7; k++) { const b = a + rand(-.4, .4), v = rand(180, 420); puff(x, y, 'fire', rand(5, 10), rand(.3, .5), Math.cos(b) * v, Math.sin(b) * v); }
    for (const b of [...G.boxes]) { const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < 130 && Math.abs(turn(Math.atan2(b.y - p.y, b.x - p.x), a)) < .4) smash(b); }
  }) },
  bap: { cd: 20, n: ['Nồi bắp nổ', 'Popcorn pot'], d: ['tung 14 hạt bắp nổ tung cả vùng', 'throws 14 kernels that blow up an area'], run: q => beats(q, 1, 14, i => { kernel(q, 34, 60); if (i % 3 === 0) sfx('nem'); }) },
  no: { cd: 24, n: ['Tên thần Kim Quy', 'Golden Turtle bolt'], d: ['mũi tên khổng lồ xuyên qua mọi thứ, kể cả vật cản', 'a giant bolt that goes through everything, cover included'], run: (q, dt) => {
    if (!q.seen) { q.seen = []; q.x = G.p.x; q.y = G.p.y - 12; G.shake = 6; sfx('no2'); } q.x += Math.cos(q.a) * 540 * dt; q.y += Math.sin(q.a) * 540 * dt; puff(q.x, q.y, 'smoke', rand(3, 6), .4, 0, 0, RANKS[q.rk].c);
    for (const e of [...G.foes]) if (!q.seen.includes(e) && !(e.sub > 0) && Math.hypot(e.x - q.x, e.y - 10 - q.y) < e.r + 24) { q.seen.push(e); e.kx += Math.cos(q.a) * 160; e.ky += Math.sin(q.a) * 160; hurtFoe(e, 380 * q.pw); }
    for (const b of [...G.boxes]) if (Math.hypot(b.x - q.x, b.y - 7 - q.y) < b.r + 20) smash(b); return q.t < .9;
  } },
  sao: { cd: 24, n: ['Mưa sao băng', 'Falling stars'], d: ['9 ngôi sao rơi trúng quái, làm choáng', '9 stars fall on monsters and stun them'], run: q => beats(q, 1.1, 9, () => {
    q.hit = q.hit || []; const near = G.foes.filter(e => !(e.sub > 0) && dist(e, G.p) < 230), t = pick(near.filter(e => !q.hit.includes(e))) || pick(near); if (t) q.hit.push(t); const [x, y] = t ? [t.x, t.y] : around(q, 90); fall(q, 'sao', x, y, .35, 34, 65);
  }) },
  bap2: { cd: 26, n: ['Mưa bỏng lửa', 'Fire popcorn rain'], d: ['22 hạt bỏng nổ tung và đốt cháy cả vùng', '22 kernels blow up an area and set it on fire'], run: q => beats(q, 1.3, 22, i => { kernel(q, 36, 65, 1); if (i % 3 === 0) sfx('nem'); }) },
  no2: { cd: 28, n: ['Vạn tiễn', 'Ten thousand arrows'], d: ['trận mưa 40 mũi tên trút xuống một vùng', '40 arrows rain down on an area'], run: q => beats(q, 1.5, 40, i => { fall(q, 'no', ...around(q, 95), .3, 22, 70); if (i % 5 === 0) sfx('no', null, null, .5); }) },
  sao2: { cd: 30, n: ['Vòng đèn kéo quân', 'Lantern parade'], d: ['4 tia sáng quay quanh bạn trong 4 giây', '4 beams of light circle you for 4 seconds'], run: (q, dt) => {
    q.wait = q.wait || new Map(); q.turn = q.a + q.t * 3.2; const p = G.p; if ((q.hum = (q.hum || 0) - dt) <= 0) { q.hum = .4; sfx('sao2', null, null, .6); }
    for (const e of [...G.foes]) { const dx = e.x - p.x, dy = e.y - 10 - (p.y - 12); if (e.sub > 0 || Math.hypot(dx, dy) > 145 + e.r || q.wait.get(e) > q.t) continue; for (let i = 0; i < 4; i++) { const a = q.turn + i * Math.PI / 2; if (dx * Math.cos(a) + dy * Math.sin(a) > 0 && Math.abs(dx * Math.sin(a) - dy * Math.cos(a)) < e.r + 5) { q.wait.set(e, q.t + .3); e.slow = 1.5; hurtFoe(e, 55 * q.pw); break; } } }
    return q.t < 4;
  } },
  loi: { cd: 30, n: ['Đại pháo', 'Great cannon'], d: ['một quả pháo khổng lồ từ trên trời rơi xuống', 'one enormous shell drops from the sky'], run: q => { fall(q, 'loi', q.x, q.y, .7, 120, 550); sfx('loi'); return false; } },
  loi2: { cd: 36, n: ['Pháo liên hoàn', 'Rolling barrage'], d: ['7 quả pháo nổ nối nhau thành một hàng', '7 blasts go off one after another in a line'], run: q => beats(q, 1, 7, i => { explode(q.sx + Math.cos(q.a) * (50 + i * 38), q.sy + Math.sin(q.a) * (50 + i * 38), 62, 230 * q.pw, false); G.shake = 8; }) }
};
function ultimate() {
  const p = G.p, o = G.guns[G.cur]; if (o.ult > 0 || G.over) return; if (cursed('mute')) return sfx('go'); o.ult = ultWait(o); const c = RANKS[o.rk].c;
  const t = isTouch() || PAD.on ? autoTarget() : null, r = clamp(aimDist(), 40, 200), [x, y] = t ? [t.x, t.y] : [p.x + Math.cos(p.aim) * r, p.y + Math.sin(p.aim) * r];
  G.ults.push({ id: o.id, rk: o.rk, pw: (1 + o.lv * .2) * RANKS[o.rk].dm * (o.rk === LEGEND ? 1.4 : 1), t: 0, n: 0, a: p.aim, x: clamp(x, 16, WW - 16), y: clamp(y, 30, WH - 12), sx: p.x, sy: p.y });
  ring(p.x, p.y - 10, 60, c); burst(p.x, p.y - 12, [c, '#fffaea'], 20, 150); sfx('ulti'); PAD.rumble(.8, .6, 220); if (!calm) G.freeze = Math.max(G.freeze, .06);
  store.set('toldUlt', '1'); G.named = G.named || {}; if (!G.named[o.id]) { G.named[o.id] = 1; toast(T(ULTS[o.id].n) + '!', 1200); }
}
function ultTick(dt) {
  for (const o of [...G.guns, ...G.stash]) if (o.ult > 0 && (o.ult -= dt) <= 0) { o.ult = 0; if (o === G.guns[G.cur]) { ring(G.p.x, G.p.y - 10, 26, RANKS[o.rk].c); sfx('ulti_san'); } }
  if (!G.les && !G.over && G.nt > 5 && !store.get('toldUlt') && G.foes.some(e => dist(e, G.p) < 150)) { store.set('toldUlt', '1'); toast(T(ultHow()), 4000); }
  G.byUlt = 1; const old = G.shots.length; // kills made from here on count as ultimate kills
  G.ults = G.ults.filter(q => { q.t += dt; return ULTS[q.id].run(q, dt); });
  G.falls = G.falls.filter(q => {
    if ((q.t -= dt) > 0) return true;
    if (q.k === 'loi') { explode(q.x, q.y, q.r, q.dm, false); G.shake = 14; G.flash = calm ? 0 : .25; PAD.rumble(1, 1, 300); }
    else if (q.k === 'sao') { ring(q.x, q.y - 4, q.r, '#ffa3b5'); burst(q.x, q.y - 6, ['#ffe07a', '#ffa3b5', '#fffaea'], 14, 140); sfx('set', q.x, q.y, .5); splash(q.x, q.y, q.r, q.dm, e => e.stun = Math.max(e.stun, FOES[e.k].boss ? .3 : 1)); }
    else { burst(q.x, q.y, [RANKS[q.rk].c, '#e2fff0'], 4, 70); sfx('cham', q.x, q.y, .4); splash(q.x, q.y, q.r, q.dm); } return false;
  });
  for (const s of G.shots.slice(old)) s.ult = 1; G.byUlt = 0;
}
const ultHow = () => PAD.on ? [`Bấm ${PAD.name(5)} để tung ulti của súng đang cầm`, `Press ${PAD.name(5)} for your gun's ultimate`] : isTouch() ? ['Bấm nút Ulti để tung chiêu mạnh của súng đang cầm', 'Tap Ulti for your gun\'s ultimate'] : ['Bấm F để tung ulti của súng đang cầm', 'Press F for your gun\'s ultimate'];

// ---------- drawing ----------
const starPath = (x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } g.closePath(); };
function drawRanked() { // over the darkness: pillars of light on dropped guns and found companions, and ultimates at work
  for (const d of G.drops) if (d.gun || d.pet) { const { rk } = d.gun || d.pet, r = RANKS[rk], h = 40 + rk * 14, s = g.createLinearGradient(0, d.y - h, 0, d.y); s.addColorStop(0, `rgba(${r.l},0)`); s.addColorStop(1, `rgba(${r.l},${d.pet ? .16 : .42})`); g.globalCompositeOperation = 'lighter'; g.fillStyle = s; g.fillRect(Math.round(d.x) - 7, Math.round(d.y - h), 14, h); g.fillRect(Math.round(d.x) - 3, Math.round(d.y - h), 6, h); g.globalCompositeOperation = 'source-over'; if (d.gun) light(d.x, d.y - 6, 34, r.l); }
  for (const e of G.foes) if (e.gun && !e.elite && !FOES[e.k].boss) light(e.x, e.y - 14, 36, RANKS[e.gun.rk].l);
  for (const q of G.falls) {
    const k = 1 - q.t / q.t0, y = q.y - q.t * 560, c = RANKS[q.rk].c; g.globalAlpha = .25 + .35 * k; g.strokeStyle = c; g.lineWidth = q.k === 'loi' ? 2 : 1; g.beginPath(); g.ellipse(q.x, q.y, q.r * (q.k === 'no' ? .4 : k), q.r * .7 * (q.k === 'no' ? .4 : k), 0, 0, TAU); g.stroke(); g.globalAlpha = 1; g.lineWidth = 1;
    if (q.k === 'no') { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(q.x, y - 20); g.lineTo(q.x, y); g.stroke(); g.lineWidth = 1; g.fillStyle = '#e2fff0'; g.fillRect(Math.round(q.x) - 1, Math.round(y) - 3, 3, 4); }
    else if (q.k === 'sao') { light(q.x, y, 30, '255,190,200'); g.fillStyle = '#ff86a3'; starPath(q.x, y, 10); g.fill(); g.fillStyle = '#ffe07a'; starPath(q.x, y, 5); g.fill(); }
    else { light(q.x, y, 60, '255,170,80'); disk(q.x, y, 19, '#5b3831'); disk(q.x - 4, y - 5, 9, '#8c5a43'); disk(q.x, y - 20, 6, '#ffe07a'); }
  }
  for (const q of G.ults) {
    const c = RANKS[q.rk].c, p = G.p;
    if (q.id === 'no' && q.seen) { light(q.x, q.y, 60, RANKS[q.rk].l); g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.globalAlpha = .4; g.fillStyle = c; g.fillRect(-90, -5, 90, 10); g.globalAlpha = 1; g.fillStyle = ART.OUT; g.fillRect(-46, -4, 60, 8); g.fillStyle = '#8fe0d2'; g.fillRect(-45, -3, 58, 6); g.fillStyle = '#e2fff0'; g.fillRect(-45, -3, 58, 2); g.fillStyle = c; g.beginPath(); g.moveTo(34, 0); g.lineTo(8, -14); g.lineTo(14, 0); g.lineTo(8, 14); g.fill(); for (const x of [-46, -38]) { g.beginPath(); g.moveTo(x + 8, 0); g.lineTo(x - 6, -10); g.lineTo(x, 0); g.lineTo(x - 6, 10); g.fill(); } g.restore(); }
    if (q.id === 'sao2' && q.turn != null) { const x = p.x, y = p.y - 12; light(x, y, 70, '255,190,120'); for (let i = 0; i < 4; i++) { const a = q.turn + i * Math.PI / 2, ex = x + Math.cos(a) * 145, ey = y + Math.sin(a) * 145; for (const [w, o, s] of [[9, .3, c], [4, .7, '#ffa3b5'], [1, 1, '#fffaea']]) { g.globalAlpha = o; g.lineWidth = w; g.strokeStyle = s; g.beginPath(); g.moveTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.lineTo(ex, ey); g.stroke(); } g.globalAlpha = 1; light(ex, ey, 22, '255,200,120'); g.fillStyle = '#ffe07a'; starPath(ex, ey, 6); g.fill(); } g.lineWidth = 1; }
  }
}
function ultTile(x, y) { // beside the guns at the bottom: fills up, then the star shines
  const o = G.guns[G.cur], c = RANKS[o.rk].c, k = 1 - o.ult / ultWait(o); R(x, y, 26, 22, ART.OUT); R(x + 1, y + 1, 24, 20, '#28566a'); g.globalAlpha = o.ult ? .45 : 1; R(x + 1, y + 1 + 20 * (1 - k), 24, 20 * k, c); g.globalAlpha = 1;
  if (o.ult) { const s = String(Math.ceil(o.ult)); return ART.num(g, s, x + 13 - s.length * 4, y + 6, 2); }
  g.fillStyle = ART.OUT; starPath(x + 13, y + 11, 9); g.fill(); g.fillStyle = '#fffaea'; starPath(x + 13, y + 11, 7 + Math.sin(G.t * 6) * .6); g.fill();
  if (!PAD.on) { R(x + 8, y - 9, 10, 9, ART.OUT); R(x + 11, y - 7, 1, 5, '#fff1c9'); R(x + 11, y - 7, 4, 1, '#fff1c9'); R(x + 11, y - 5, 3, 1, '#fff1c9'); } // the letter F
}
const gunCard = o => `<div><canvas data-a="rgun ${o.id} ${o.rk}"></canvas><span><b>${T(GUNS[o.id].n)}</b> <b style="color:${RANKS[o.rk].c}">${T(RANKS[o.rk].n)}</b>${T([', cấp ', ', level '])}${o.lv + 1}<br>${rankText(o)}${ultText(o)}</span></div>`;
const runGuns = () => `<div class="folk armory">${G.guns.map(gunCard).join('')}</div>${bladeCards()}`;
