// Event mode: a separate way to play, on a map of its own, for as long as an event is on (SEASON.event in season.js).
// This file holds what every event shares: the banner, the start, collecting things and bringing them to the middle of the map, the stages, the boss, the end and the records.
// What belongs to one event (map, monsters, boss, looks, texts) is in a file of its own that adds an entry to EVENTS, such as noel.js.
//
// To add an event: write play/<name>.js with EVENTS.<name> = {...} like noel.js, load it in play/index.html after this file, list it in FILES in sw.js,
// add its words to EVENT_TEXT in season.js and its picture to `scene` in design/art.js, then set SEASON.event to its name.
//
// An entry has: map (one map, same shape as MAPS in game.js), foes and boss (added to FOES), moves (how its own monsters walk), radius (props that block the way),
// item (what is collected), stages, bossStage, prize (a companion), words, and the drawing hooks lights, over and ground.
// Names such as G, T, A, FOES, toast and sfx belong to game.js.
const EVENTS = {};
const eventOn = () => EVENTS[SEASON.event] || null, eventWords = () => EVENT_TEXT[SEASON.event];
const EV = { load: 8, far: 80, hang: .1, rest: 4.5, lose: 1, carrier: .36, coin: 12, coinMax: 25, shells: { de: 32, thuong: 40, kho: 64 }, lost: 5, lives: { de: 2, thuong: 2, kho: 1 } }; // load: from how many things in hand the arrow points home; far: px from the middle to hand them in; hang: seconds per thing; rest: seconds of peace after a stage; coin: coins for one shell at the end; lives: how often the hero gets back up

// ---------- starting ----------
function startEvent() { const V = eventOn(); if (!V) return openMenu(); newRun(heroId, { event: 1, diff: diffId, night: V.stages[0].n, hero: heroId, coins: perk('xu') * 10 }); follow(1); }
const newEvent = () => ({ id: SEASON.event, stage: 0, have: 0, total: 0, hand: 0, t: 0, st: 0, rest: 2.5, hangT: 0, thief: 0, owed: 0, fly: [], glow: 0, up: EV.lives[diffId] });
const stageNow = () => eventOn().stages[G.event.stage] || eventOn().bossStage;
function eventGoal() { const s = stageNow(); G.goal = { n: 0, id: 'event', need: s.need || 1, have: 0, state: 0, clock: 0 }; goalKey = ''; }
const eventTask = () => T(stageNow().task);
function eventBegin() { // called at the end of startNight
  const V = eventOn(); V.start?.(); eventGoal(); scatterThings(V.stages[0].free); toast(T(V.words.begin), 4200);
}
function scatterThings(n) { for (let i = 0; i < n; i++) { let q = freeSpot(230); for (let k = 0; k < 30 && Math.hypot(q.x - MAP.heart[0], q.y - MAP.heart[1]) > 620; k++) q = freeSpot(230); drop(eventOn().item, q.x, q.y, true); } }

// ---------- one tick: called instead of the ordinary spawning ----------
function eventTick(dt) {
  const E = G.event, V = eventOn(), s = stageNow(), p = G.p, [hx, hy] = MAP.heart, boss = s === V.bossStage; E.glow = Math.max(0, E.glow - dt);
  for (const q of E.fly) q.t += dt / .45; const landed = E.fly.filter(q => q.t >= 1).length; E.fly = E.fly.filter(q => q.t < 1); if (landed) for (let i = 0; i < landed; i++) sfx('treo', hx, hy);
  if (G.over) { const was = E.end || 0; E.end = was + dt; if (was < .9 && E.end >= .9) sfx('chuong'); if (was < 2.2 && E.end >= 2.2 && !petOwned(V.prize)) givePrize(); return; } E.t += dt; E.st += dt; G.goal.have = boss ? 0 : E.have;
  if (E.hand && !boss && Math.hypot(p.x - hx, (p.y - hy) * 1.25) < EV.far && (E.hangT -= dt) <= 0) { // hand them in, one after another
    E.hangT = EV.hang; E.hand--; E.have++; E.total++; E.fly.push({ x: p.x, y: p.y - 30, t: 0, n: E.total }); if (E.have >= s.need) return stageDone();
  }
  if (E.rest > 0) { E.rest -= dt; return; }
  const alive = G.foes.length, about = E.hand + E.have + G.drops.filter(d => d.id === V.item).length + G.foes.reduce((n, e) => n + (e.gift || 0), 0);
  if (boss && !G.boss) { G.boss = spawnRing(V.boss); G.boss.bags = D().bags; G.boss.act = 3; sfx(V.boss); G.shake = 8; return; }
  if (s.thief && E.thief < s.thief && E.st > 9 + E.thief * 24) { E.thief++; const e = spawnRing(V.thief); e.gift = 4; e.life = 30; toast(T(V.words.thief), 2800); sfx('goi'); }
  if (s.leader && !E.led && E.st > 16) { E.led = 1; leader(); }
  if ((G.spawnT -= dt) > 0 || alive >= Math.min(s.alive, maxAlive(G.night)) * D().alive) return; G.spawnT = s.gap * D().gap;
  const e = spawnRing(pick(Object.entries(s.kinds).flatMap(([k, w]) => Array(w).fill(k)))); e.extra = false;
  if (!boss && about < s.need + 3 && (E.owed += EV.carrier) >= Math.random()) { E.owed -= 1; e.gift = 1; } // every few monsters, one carries something
}
function stageDone() { // a wave of light, a rest, and a reward right where the hero stands
  const E = G.event, V = eventOn(), p = G.p, [hx, hy] = MAP.heart; E.stage++; E.have = 0; E.st = 0; E.thief = 0; E.led = 0; E.rest = EV.rest; E.glow = 1.6; G.night = stageNow().n; G.spawnT = 0;
  for (const e of [...G.foes]) { const d = Math.hypot(e.x - hx, e.y - hy) || 1; if (d > 460) continue; e.kx += (e.x - hx) / d * 430; e.ky += (e.y - hy) / d * 430; e.stun = Math.max(e.stun, 1.6); } G.bad = [];
  ring(hx, hy - 40, 300, '#ffe07a'); ring(hx, hy - 40, 190, '#fffaea'); burst(hx, hy - 60, ['#ffe07a', '#ff7a6b', '#8fe0d2', '#ffa3b5'], 50, 190); G.shake = 5; sfx('chuong'); PAD.rumble(.4, .6, 300);
  heal(Math.round(maxHp() * .5)); for (const o of [...G.guns, ...G.stash, ...G.blades]) o.lv++; for (const o of [...G.guns, ...G.stash]) refill(o); G.drum = 1;
  drop('buala', p.x, p.y + 6, true); dropGun(p.x + (p.x > hx ? 30 : -30), p.y + 10, rollGun(E.stage < 3 ? 'goal' : 'goal3'));
  eventGoal(); if (E.stage < V.stages.length) scatterThings(stageNow().free); else { // nothing left to collect: what is still about goes up on the tree as well
    for (; E.hand > 0; E.hand--) E.fly.push({ x: p.x, y: p.y - 30, t: -E.hand * .08, n: ++E.total }); G.drops = G.drops.filter(d => d.id !== V.item); for (const e of G.foes) e.gift = 0;
  } toast(T(V.words.lit[E.stage - 1]), 4200);
}
function eventKill(e) { // what a fallen monster leaves
  if (e.gift) for (let i = 0; i < e.gift; i++) { drop(eventOn().item, e.x, e.y, false, e.gift > 1 ? 1.4 : .6); G.drops[G.drops.length - 1].stay = true; }
  if (e === G.boss) eventWin();
}
function eventTake() { const E = G.event, p = G.p; E.hand++; num('+1', p.x, p.y - 34, '#ff7a6b'); burst(p.x, p.y - 14, ['#ff7a6b', '#ffe07a'], 8, 80); sfx('nhat', null, null, .6); if (!E.told) { E.told = 1; toast(T(eventOn().words.carry), 3400); } }
function eventHit() { const E = G.event, p = G.p; if (E.hand < 1) return; E.hand--; drop(eventOn().item, p.x, p.y, false, 5); G.drops[G.drops.length - 1].stay = true; } // a blow knocks one out of the hero's arms
function eventSaves() { // back on their feet beside the tree, without what they carried; false when no help is left
  const E = G.event, p = G.p, [x, y] = MAP.heart; if (E.up < 1) return false; E.up--; for (; E.hand > 0; E.hand--) { drop(eventOn().item, p.x, p.y, false, 2.5); G.drops[G.drops.length - 1].stay = true; }
  p.hp = Math.round(maxHp() * .7); p.inv = 3; [p.x, p.y] = [x, y + 62]; p.kx = p.ky = p.gx = p.gy = 0; G.dog.x = p.x - 22; G.dog.y = p.y + 4; G.bad = []; sweep(230, 460, 0, 1.6); ring(p.x, p.y - 8, 230, '#ffe07a'); E.glow = 1.6; sfx('cuu');
  toast(T(eventOn().words.up) + ' ' + (E.up ? T([`Còn ${E.up} lần`, `${E.up} left`]) : T(['Hết lượt rồi, cẩn thận nhé', 'That was the last time, take care'])), 3600); return true;
}
function eventWin() {
  const E = G.event, V = eventOn(), p = G.p; G.over = 6.5; G.goal.have = 1; G.goal.state = 1; G.goal.clock = 0; G.warn = []; G.waves = []; G.pools = []; G.bad = []; E.glow = 3; p.inv = 3;
  for (const e of [...G.foes]) { burst(e.x, e.y - 10, ['#fffaea', '#8fe0d2'], 10); } G.foes = []; for (const d of G.drops) if (!d.gun && !d.pet) d.pull = 1;
  toast(T(V.words.win), 4200); sfx('ga_gay');
}
function givePrize() { const k = eventOn().prize; takePet({ id: k, rk: PETS[k].rk }); }

// ---------- the end, and the records ----------
const eventBest = (id = SEASON.event) => { try { return JSON.parse(store.get('event_' + id)) || {}; } catch (e) { return {}; } }; // { difficulty: { t: fastest win in seconds, s: most stages } }
const clockText = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function eventFinish(win) {
  const E = G.event, V = eventOn(), all = eventBest(), b = all[G.diff] || {}, fast = win && (!b.t || E.t < b.t), pay = (win ? EV.shells[G.diff] : E.stage * EV.lost) + Math.min(EV.coinMax, Math.floor(G.coins / EV.coin));
  if (pay) shells(pay); all[G.diff] = { t: fast ? Math.round(E.t) : b.t, s: Math.max(b.s || 0, E.stage) }; store.set('event_' + SEASON.event, JSON.stringify(all)); if (win && !petOwned(V.prize)) givePrize(); mode = 'end'; sfx(win ? 'thang' : 'thua');
  show(() => top_(`<h2>${T(win ? V.words.won : V.words.lost)}</h2>`) + `<div class="evpic">${pic('scene ' + SEASON.event)}</div><p>${T(V.words[win ? 'wonText' : 'lostText'])}</p>
<p>${T(['Mức ', 'Difficulty: '])}<b>${T(D().t)}</b>. ${T(V.words.count)} ${E.total}. ${T(['Hạ ', 'Monsters beaten: '])}${G.kills}${T([' con quái', ''])}. ${T(['Thời gian: ', 'Time: '])}${clockText(E.t)}.${fast ? ` <b class="cost">${T(['Kỷ lục mới!', 'New record!'])}</b>` : all[G.diff].t ? ` ${T(['Nhanh nhất: ', 'Best: '])}${clockText(all[G.diff].t)}.` : ''}</p>
<p class="oc big">${pic('item oc')}<b>+${G.earned}</b> ${T(['vỏ ốc trong ván này', 'shells from this run'])}</p>${runCharms()}<div class="row">${btn('event go', T(['Chơi lại sự kiện', 'Play the event again']), 'class="go"')}${homeBtn()}${btn('menu', T(['Về màn hình đầu', 'Back to title']))}</div>`);
}

// ---------- menus ----------
const eventCard = () => { // the banner on the title screen
  const V = eventOn(), w = eventWords(); if (!V) return ''; const won = petOwned(V.prize);
  return btn('event', `<span class="scene">${pic('scene ' + SEASON.event)}</span><span class="words"><small>${T(w.tag)}</small><b>${T(w.n)}</b><span>${T(won ? w.d : w.prize)}</span><i>${T(['Chơi sự kiện', 'Play the event'])}</i></span>`, 'class="tale fest"');
};
function openEvent() {
  leaveShop(); mode = 'menu'; const V = eventOn(), w = eventWords(); if (!V) return openMenu();
  setTimeout(() => panel.scrollTop = 0); show(() => { const b = eventBest()[diffId]; return top_(`<h2>${T(w.n)}</h2>`) + `<div class="evpic">${pic('scene ' + SEASON.event)}</div><p>${T(w.d)}</p>
<div class="cards small how">${V.words.how.map(([a, n, d]) => `<div class="step">${pic(a)}<h3>${T(n)}</h3><span>${T(d)}</span></div>`).join('')}</div>
<div class="prize">${pic('hero ' + V.prize)}<span><b>${T(petOwned(V.prize) ? ['Bạn đã có ', 'Already yours: '] : ['Quà thắng lần đầu: ', 'Prize for your first win: '])}${petName(V.prize)}</b><br>${T(PETS[V.prize].d)}. ${T(petBuffText(PETS[V.prize].rk))}</span></div>
<h3>${T(['Chọn người ra trận', 'Choose your hero'])}</h3><div class="cards">${Object.entries(HEROES).filter(([k]) => unlocked(k)).map(([k, h]) => btn('hero ' + k, `${pic(`armed ${k} ong`)}<h3>${T(h.n)}</h3><span>${T(h.d)}</span>`, `aria-pressed="${k === heroId}"`)).join('')}</div>
<h3>${T(['Độ khó', 'Difficulty'])}</h3><div class="levels" role="group">${Object.entries(DIFF).map(([k, d]) => btn('diff ' + k, T(d.t), `aria-pressed="${k === diffId}"`)).join('')}</div>
<p>${b ? `<b>${b.t ? T(['Thắng nhanh nhất: ', 'Fastest win: ']) + clockText(b.t) : T(['Xa nhất: ', 'Best: ']) + b.s + '/' + V.stages.length + ' ' + T(V.words.stage)}.</b> ` : ''}${T([`Gục thì cây thông đỡ dậy ${EV.lives[diffId]} lần. Một ván chừng mười phút, không lưu giữa chừng. Ván thường và cốt truyện của bạn giữ nguyên.`, `The tree lifts you back up ${EV.lives[diffId] > 1 ? 'twice' : 'once'} if you fall. One run takes about ten minutes and is not saved halfway. Your ordinary run and story are left alone.`])}</p>
<div class="row stick">${btn('event go', T(['Vào chơi', 'Play']), 'class="go"')}${btn('menu', T(['Quay lại', 'Back']))}</div>`; });
}
const eventAct = v => v === 'go' ? startEvent() : openEvent();

// ---------- drawing ----------
const giftIcon = (x, y, z) => g.drawImage(A.item(eventOn().item), Math.round(x - z / 2), Math.round(y - z / 2), z, z);
function eventOver(cx, cy, see) { // over the darkness, so it is always easy to find
  const E = G.event, V = eventOn(), p = G.p, [hx, hy] = MAP.heart;
  for (const e of G.foes) if (e.gift && see(e.x, e.y)) { const up = Math.round(Math.sin(G.t * 5 + e.x) * 2), y = e.y - foeFrame(e).height - 9 + up; light(e.x, y, 22, '255,190,90'); if (e.k !== V.thief) giftIcon(e.x, y, 15); }
  for (const d of G.drops) if (d.id === V.item && see(d.x, d.y)) light(d.x, d.y - 8, 24 + Math.round(Math.sin(G.t * 4 + d.x)) * 2, '255,150,110');
  for (const q of E.fly) { const k = ease(Math.max(0, q.t)), a = V.spot(q.n), x = q.x + (a[0] - q.x) * k, y = q.y + (a[1] - q.y) * k - Math.sin(k * Math.PI) * 34; light(x, y, 18, '255,225,150'); giftIcon(x, y, 15); }
  if (E.hand && !CROSS.on && !(p.roll > 0)) { const n = Math.min(4, E.hand), y = p.y - 55 - (p.reload > 0 ? 5 : 0); for (let i = 0; i < n; i++) giftIcon(p.x - (n - 1) * 4 + i * 8, y - i % 2 * 3, 13); if (E.hand > 1) A.num(g, 'x' + E.hand, Math.round(p.x + n * 4 + 5), Math.round(y - 3), 1, '#ffe07a'); }
  V.over(E, cx, cy, see);
}
function eventHud(x, z) { // where the moon and the night are in an ordinary run
  const E = G.event, V = eventOn(), n = V.stages.length, s = `${E.stage}/${n}`; g.drawImage(A.item(V.star), x - z / 2, 4, z, z); A.num(g, s, x - s.length * 4 + 1, 32, 2, E.stage === n ? '#ffc42e' : undefined);
}
function eventArrows(arrow, off) {
  const E = G.event, V = eventOn(), s = stageNow(), [hx, hy] = MAP.heart, home = { x: hx, y: hy - 30 }; if (G.over) return;
  if (E.hand && s.need && (E.hand >= EV.load || E.hand + E.have >= s.need) && Math.hypot(G.p.x - hx, G.p.y - hy) > EV.far + 20) arrow(hx, hy, 1.8 + Math.sin(G.t * 6) * .2, '#8fe07a');
  const t = G.foes.find(e => e.k === V.thief); if (t && off(t)) arrow(t.x, t.y, 1.8 + Math.sin(G.t * 6) * .2, '#ffc42e');
}
