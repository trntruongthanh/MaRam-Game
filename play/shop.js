// The village shop: a building on every map that opens at dawn, and the room inside it.
// Read by game.js; names such as G, T, R, light and toast belong to game.js.
const ROOM = { w: 496, h: 288, door: 320 }; // the way out is in the bottom wall at x = door
const FUSE_NAMES = { mam: ['mâm đồng', 'brass tray'], bua: ['bùa vàng', 'yellow charm'], nhang: ['lư hương', 'incense burner'], no_: ['dừa nổ', 'coconut bomb'] };
const RACK = ['ot', 'bap', 'no', 'sao', 'loi']; // each gun keeps its place on the wall
const HELPERS = { ren: [24, 200], do: [24, 130], nuoc: [308, 172], thuoc: [392, 172], san: [308, 214], chai: [392, 214], phao: [470, 140], trong: [470, 232] };
const fuseCost = o => FUSE_COST + (G.bag[FUSE[o.id][1]] ? 0 : FUSE[o.id][2]);
const upCost = o => Math.round(25 * (o.lv + 1) * (1 + .12 * o.lv) * (G.saved.ren ? .6 : 1));

// ---------- going in and out ----------
function shopDoor() { // called while walking the map
  const p = G.p, [x, y] = MAP.shop; if (Math.abs(p.x - x) > 13 || p.y < y || p.y > y + 11) return;
  if (G.over) { if (more() && !(G.story && !G.dawnTold)) openShop(); } else if (G.shut !== G.night && !G.ev) { G.shut = G.night; toast(T(['Cửa hàng đóng cửa, trời sáng mới mở', 'The shop is closed until dawn'])); }
}
function openShop() {
  if (G.shop?.night !== G.night) { // the charms on offer stay the same until the next night
    const n = G.saved.do ? 4 : 3, wild = shuffle(WILD.filter(c => lv(c[0]) < 2)).slice(0, n - 1); // mostly charms that change how you play
    G.shop = { night: G.night, picks: G.saved.do ? 2 : 1, got: [], charms: shuffle([...wild, ...shuffle([...CHARMS]).slice(0, n - wild.length)]) };
  }
  for (const d of G.drops) if (d.pull && (COIN[d.id] || d.gun || d.pet)) { if (d.gun) takeGun(d.gun); else if (d.pet) takePet(d.pet); else G.coins += COIN[d.id]; d.gone = 1; } G.drops = G.drops.filter(d => !d.gone); // coins, guns and companions still on their way
  const p = G.p; Object.assign(p, { x: ROOM.door, y: 256, kx: 0, ky: 0, inv: 0, roll: 0, reload: 0, flash: 0, swing: null, wet: false, moving: 0, walk: 0, aim: 0 });
  Object.assign(G, { nums: [], fx: [], beams: [], hurt: 0, shake: 0, flash: 0, slowmo: 0, freeze: 0 }); G.dog.x = p.x - 24; G.dog.y = p.y + 4;
  G.shop.in = 1; G.shop.at = null; mode = 'shop'; document.body.classList.add('shopping'); hideDeal(); closePanel(); labels(); follow(1); sfx('xu');
  $('toast').classList.remove('on'); if (!G.toldShop) { G.toldShop = 1; toast(T(['Đi tới món đồ để xem giá và mua', 'Walk up to anything to see its price and buy it']), 3200); }
}
function leaveShop() { // back to the doorstep
  document.body.classList.remove('shopping'); hideDeal(); if (!G?.shop?.in) return; G.shop.in = 0;
  [G.p.x, G.p.y] = [MAP.shop[0], MAP.shop[1] + 26]; G.dog.x = G.p.x - 20; G.dog.y = G.p.y + 4; Object.assign(G, { nums: [], fx: [], beams: [] });
}
function openGate() { // last look at tomorrow before the next night starts
  const n = G.night + 1; planNight(n); const goal = pickGoal(n); mode = 'gate'; const left = G.shop.picks - G.shop.got.length;
  show(() => top_(`<h2>${T(['Sang đêm ', 'Start night '])}${n}?</h2>`) + `${G.moods[n] ? `<p><b>${T(['Đêm tới: ', 'Tomorrow: '])}${T(MOODS[G.moods[n]].n)}</b>, ${T(MOODS[G.moods[n]].d)}.</p>` : bossOf(n) ? `<p><b>${T(['Đêm tới: ', 'Tomorrow: '])}${T(BOSS_NAME[bossOf(n)])}${T([' xuất hiện', ' arrives'])}.</b></p>` : ''}${landOf(n) !== G.map ? `<p><b>${T(['Lên đường tới ', 'Moving on to: '])}${T(MAPS[landOf(n)].n)}.</b></p>` : ''}${goal ? `<p><b>${T(['Nhiệm vụ: ', 'Goal: '])}</b>${goalText(goal)}. <b style="color:${RANKS[RARE].c}">${T(['Thưởng súng bậc Hiếm trở lên', 'Pays a Rare gun or better'])}</b></p>` : ''}<p>${T(['Bạn còn ', 'You have '])}<b>${G.coins}</b> ${T(['xu', 'coins'])}. ${T(['Máu ', 'Health '])}${Math.ceil(G.p.hp)}/${maxHp()}.</p>${left ? `<p class="cost">${T([`Bạn chưa lấy ${left} lá bùa miễn phí.`, `You still have ${left} free ${left > 1 ? 'charms' : 'charm'} to take.`])}</p>` : ''}<div class="row">${btn('next', T(['Sang đêm ', 'Start night ']) + n, 'class="go"')}${btn('resume', T(['Ở lại cửa hàng', 'Stay in the shop']))}</div>`);
  if (!PAD.on) box.querySelector('.go').focus();
}

// ---------- what stands in the room ----------
// guns that were put away hang on the rack and can be swapped back for free
// x, y: where to stand; art: what the card shows; act: what buying does; why: the reason it cannot be bought
function stands() {
  const s = G.shop, list = [], poor = c => G.coins < c ? T(['Thiếu ', 'You need ']) + (c - G.coins) + T([' xu', ' more coins']) : '';
  s.charms.forEach((c, i) => {
    const got = s.got.includes(i), k = WILD.includes(c) ? lv(c[0]) && !got ? T(['Đã có, lấy thêm để mạnh gấp đôi. ', 'Owned, take again to double it. ']) : '' : '';
    list.push({ id: 'charm' + i, kind: 'charm', x: 42 + i * 34, y: 100, pet: c[0] === 'cho', icon: c[1], got, art: charmPic(c), name: T(c[2]), text: k + T(c[3]), cost: 0, verb: ['Lấy', 'Take'], why: got ? T(['Đã lấy', 'Taken']) : s.got.length >= s.picks ? T(['Bạn đã chọn đủ bùa', 'No free charms left']) : '', act: () => { s.got.push(i); gainCharm(c[0]); sfx('ghep'); } });
  });
  list.push({ id: 'heal', kind: 'counter', x: 202, y: 106, icon: 'dua', art: pic('item dua'), name: T(['Hồi đầy máu', 'Full health']), text: T(['Máu ', 'Health ']) + Math.ceil(G.p.hp) + '/' + maxHp(), cost: 20, why: G.p.hp >= maxHp() ? T(['Máu đang đầy', 'Already full']) : poor(20), act: () => heal(maxHp()) });
  list.push({ id: 'bomb', kind: 'counter', x: 242, y: 106, icon: 'no', art: pic('item no'), name: T(['Dừa nổ', 'Coconut bomb']), text: T(['Đang có ', 'You have ']) + G.bombs, cost: 15, why: poor(15), act: () => G.bombs++ });
  RACK.forEach((k, i) => {
    if (G.guns.some(o => covers(o, k))) return; const d = GUNS[k], old = G.guns[1], own = G.stash.find(o => o.id === k || GUNS[o.id].base?.[0] === k);
    const hold = q => { if (old) stashGun(old); G.guns[1] = q; G.cur = 1; };
    if (own) return list.push({ id: 'own' + own.id + own.rk, kind: 'rack', x: 290 + i * 45, y: 82, gun: own.id, rk: own.rk, art: pic(`rgun ${own.id} ${own.rk}`), name: rankName(own), text: T([`Súng của bạn, cấp ${own.lv + 1}. `, `Yours, level ${own.lv + 1}. `]) + rankText(own) + ultText(own), verb: ['Đổi', 'Swap'], act: () => { G.stash.splice(G.stash.indexOf(own), 1); hold(own); sfx('nap'); } });
    if (G.stash.some(o => covers(o, k))) return;
    list.push({ id: 'buy' + k, kind: 'rack', x: 290 + i * 45, y: 82, gun: k, art: pic('gun ' + k), name: T(d.n), text: T(d.d) + '. ' + ultText({ id: k, rk: 0 }) + (old ? T([`. ${GUNS[old.id].n[0]} sẽ được cất lên kệ`, `. Your ${GUNS[old.id].n[1]} goes on the rack`]) : ''), cost: d.cost, why: poor(d.cost), act: () => { G.bag[k] = 1; hold(newGun(k)); } });
  });
  G.guns.forEach((o, i) => {
    const c = upCost(o), n = T(GUNS[o.id].n); list.push({ id: 'up' + i, kind: 'anvil', x: 60 + i * 60, y: 194, gun: o.id, rk: o.rk, art: pic(`rgun ${o.id} ${o.rk}`), name: T(['Nâng ', 'Upgrade ']) + rankName(o), text: T([`Cấp ${o.lv + 1} lên cấp ${o.lv + 2}, sát thương +20%`, `Level ${o.lv + 1} to ${o.lv + 2}, damage +20%`]), cost: c, verb: ['Nâng', 'Upgrade'], why: poor(c), act: () => { o.lv++; sfx('dam'); } });
    if (!FUSE[o.id]) return; const [to, ing] = FUSE[o.id], own = G.bag[ing], f = fuseCost(o), it = ing !== 'no_' && GUNS[ing] ? T(GUNS[ing].n) : T(FUSE_NAMES[ing]);
    list.push({ id: 'fuse' + i, kind: 'forge', x: 184 + i * 58, y: 194, gun: to, rk: o.rk, art: pic(`rgun ${to} ${o.rk}`), name: n + ' + ' + it + ' = ' + T(GUNS[to].n), text: T(GUNS[to].d) + '. ' + ultText({ id: to, rk: o.rk }) + '. ' + (own ? T(['Đã có ', 'You have: ']) + it : T([`Chưa có ${it}, giá đã gồm mua kèm`, `Missing: ${it}, included in the price`])), cost: f, verb: ['Ghép', 'Fuse'], why: o.lv < 1 ? T(['Cần nâng súng lên cấp 2 trước', 'Upgrade the gun to level 2 first']) : poor(f), act: () => { G.guns[i] = newGun(to, o.rk, o.lv); G.cur = i; sfx('ghep'); toast(T(['Ghép thành công: ', 'Fused: ']) + T(GUNS[to].n)); } });
  });
  list.push(...bladeStands(poor));
  for (const k in G.saved) if (k !== G.hero && HELPERS[k]) list.push({ id: 'folk' + k, kind: 'folk', folk: k, x: HELPERS[k][0], y: HELPERS[k][1], art: pic('npc ' + k), name: T(FOLK[k].n), text: T(FOLK[k].d) });
  list.push({ id: 'gate', kind: 'gong', x: 434, y: 238, art: pic('prop cong'), name: T(['Gõ chiêng sang đêm ', 'Ring in night ']) + (G.night + 1), text: T(['Xem đêm tới có gì rồi lên đường', 'See what tomorrow brings, then set off']), verb: ['Gõ', 'Ring'], act: openGate });
  return list;
}
const FURNITURE = () => [...G.shop.charms.map((c, i) => ['be_', 42 + i * 34, 92, 11, 12]), ['quay', 222, 98, 44, 14], ...G.guns.flatMap((o, i) => [['de', 60 + i * 60, 196, 13, 10], ...(FUSE[o.id] ? [['lo', 184 + i * 58, 198, 19, 14]] : [])]), ['de', ...BLADE_SPOTS.up, 13, 10], ['be_', ...BLADE_SPOTS.sale, 11, 10], ['cong', 434, 228, 18, 6], ['bao', 26, 262, 14, 10], ['lu', 474, 268, 9, 8], ['thung', 452, 272, 11, 9], ['thung', 60, 268, 11, 9]]; // art, x, y at the feet, half width, depth

// ---------- one tick ----------
function shopTick(dt) {
  const p = G.p, m = moveDir(), s = G.shop, sp = HEROES[G.hero].sp * (1 + G.up.sp * .08) * 1.1, solid = FURNITURE(); G.t += dt;
  const free = (x, y) => x > 18 && x < ROOM.w - 18 && y > 74 && (y < ROOM.h - 12 || Math.abs(x - ROOM.door) < 18) && !solid.some(([, a, b, w, d]) => Math.abs(x - a) < w + 6 && y > b - d - 3 && y < b + 5);
  const nx = p.x + m.x * sp * dt, ny = p.y + m.y * sp * dt, stuck = !free(p.x, p.y); if (stuck || free(nx, p.y)) p.x = clamp(nx, 19, ROOM.w - 19); if (stuck || free(p.x, ny)) p.y = clamp(ny, 75, ROOM.h); // furniture can appear around the hero, let them walk out
  p.moving = m.x || m.y; p.walk = p.moving ? p.walk + dt * 9 : 0; if (m.x) p.aim = m.x < 0 ? Math.PI : 0;
  const d = G.dog, q = Math.hypot(p.x - 20 - d.x, p.y + 5 - d.y); if (q > 14) { d.left = p.x - 20 < d.x; d.x += (p.x - 20 - d.x) / q * 115 * dt; d.y += (p.y + 5 - d.y) / q * 115 * dt; }
  for (const n of G.nums) { n.t += dt; n.y -= 26 * dt; } G.nums = G.nums.filter(n => n.t < .9); for (const f of G.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 160 * dt; } G.fx = G.fx.filter(f => f.t < f.l);
  if (p.y > ROOM.h - 9) { leaveShop(); mode = 'play'; closePanel(); labels(); follow(1); return; }
  s.list = stands(); const near = s.list.map(e => [Math.hypot(e.x - p.x, (e.y - p.y) * .8), e]).filter(e => e[0] < (e[1].kind === 'folk' ? 22 : 30)).sort((a, b) => a[0] - b[0])[0]?.[1] || null;
  s.at = near; deal(near);
}
function useStand() {
  const s = G.shop, e = s.at; if (mode !== 'shop' || !e?.act) return; if (e.why) { toast(e.why); return sfx('go'); }
  if (e.cost) { G.coins -= e.cost; sfx('mua_do'); num('-' + e.cost, G.p.x, G.p.y - 40, '#ffe07a'); } e.act(); if (e.kind !== 'gong') burst(e.x, e.y - 24, ['#ffe07a', '#ffa3b5', '#fffaea'], 14, 90);
  s.at = null; // read the prices again before the next purchase
}

// ---------- the card for whatever the hero stands next to ----------
let dealKey = '';
function hideDeal() { dealKey = ''; $('deal').hidden = true; }
function deal(e) {
  if (!e) { if (dealKey) hideDeal(); return; }
  const key = [e.id, e.name, e.text, e.cost, e.why, lang, PAD.on, isTouch()].join('|'); if (key === dealKey) return; dealKey = key;
  const verb = e.verb || ['Mua', 'Buy'], price = e.kind === 'charm' ? T(['Miễn phí', 'Free']) : e.cost ? e.cost + T([' xu', ' coins']) : '';
  $('deal').innerHTML = `${e.art}<div><h3>${e.name}</h3><span>${e.text}</span>${price ? `<br><b class="cost">${price}</b>` : ''}</div>` + (!e.act ? '' : e.why ? `<span class="why">${e.why}</span>` : `<button>${T(verb)}${PAD.on ? ` (${PAD.name(0)})` : isTouch() ? '' : ' (E)'}</button>`);
  paint($('deal')); $('deal').hidden = false;
}

// ---------- drawing ----------
function drawShop() {
  animate();
  const p = G.p, s = G.shop, fit = (v, size, room, a, b) => size >= room + a + b ? -(size - room) / 2 : clamp(v - size / 2, -a, room - size + b), cx = Math.round(fit(p.x, W, ROOM.w, 0, 0)), cy = Math.round(fit(p.y - 10, H, ROOM.h, 26, 34)), list = [];
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#17131c'; g.fillRect(0, 0, W, H); g.translate(-cx, -cy); g.drawImage(A.shopRoom(), 0, 0);
  const all = s.list || (s.list = stands()), tag = (e, x, y) => { if (!e.cost) return; const t = String(e.cost), w = t.length * 4 + 3; R(x - w / 2, y, w, 9, A.OUT); A.num(g, t, Math.round(x - w / 2) + 2, y + 2, 1, G.coins >= e.cost ? '#ffe07a' : '#ff7a6b'); };
  const bob = e => Math.round(Math.sin(G.t * 3 + e.x) * 1.5), halo = (e, x, y, r) => light(x, y, r + (e.id === s.at?.id ? 10 : 0), e.id === s.at?.id ? '255,225,150' : '150,110,60');
  for (const [a, x, y] of FURNITURE()) list.push([y, () => A.put(g, A.prop(a), x, y)]);
  list.push([85, () => flip(A.npc('chu', Math.floor(G.t * 2)), 222, 87, p.x < 222)]);
  for (const e of all) {
    if (e.kind === 'charm') list.push([93, () => { if (e.got) return; halo(e, e.x, 60, 18); if (s.got.length >= s.picks) g.globalAlpha = .4; if (e.pet) g.drawImage(A.hero(petLook()), e.x - 12, 46 + bob(e), 24, 26); else g.drawImage(A.item(e.icon), e.x - 11, 48 + bob(e), 22, 22); g.globalAlpha = 1; }]);
    if (e.kind === 'counter') list.push([99, () => { if (e.id === s.at?.id) halo(e, e.x, 62, 18); g.drawImage(A.item(e.icon), e.x - 9, 53, 18, 18); tag(e, e.x, 80); }]);
    if (e.kind === 'rack') { if (e.id === s.at?.id) halo(e, e.x, 34, 24); g.drawImage(gunArt(e.gun, e.rk, 42, 20), e.x - 22, 24); aura({ id: e.gun, rk: e.rk }, e.x - 21, 25, 42, 20, .8, true); tag(e, e.x, 47); }
    if (e.kind === 'anvil') list.push([197, () => { if (e.id === s.at?.id) halo(e, e.x, 160, 24); g.drawImage(gunArt(e.gun, e.rk), e.x - 24, 145 + bob(e)); aura({ id: e.gun, rk: e.rk }, e.x - 23, 146 + bob(e), 46, 22); tag(e, e.x, 186); }]);
    if (e.kind === 'forge') list.push([199, () => { light(e.x, 186, 34 + Math.sin(G.t * 9 + e.x) * 3 | 0, '255,150,60'); halo(e, e.x, 138, 24); g.drawImage(gunArt(e.gun, e.rk), e.x - 24, 125 + bob(e)); aura({ id: e.gun, rk: e.rk }, e.x - 23, 126 + bob(e), 46, 22); tag(e, e.x, 188); }]);
    if (e.kind === 'blade') list.push([e.y + 1, () => { drawBladeStand(e, e.id === s.at?.id, bob(e)); tag(e, e.x, e.y - 11); }]);
    if (e.kind === 'folk') list.push([e.y, () => { shadow(e.x, e.y, 9); flip(A.npc(e.folk, Math.floor(G.t * 2)), e.x, e.y + 2, p.x < e.x); }]);
  }
  list.push([p.y, drawHero], [G.dog.y, drawPet]); list.sort((a, b) => a[0] - b[0]).forEach(q => q[1]()); drawAuras();
  for (const [x, y] of [[176, 20], [268, 20], [16, 74], [480, 74]]) { g.drawImage(A.prop('long'), x - 7, y - 12); light(x, y, 52, '255,190,90'); } light(ROOM.door, 278, 40, '255,220,150');
  for (const f of G.fx) R(f.x, f.y, 2, 2, f.c); for (const n of G.nums) A.num(g, n.s, Math.round(n.x - String(n.s).length * 2 * n.k), Math.round(n.y), n.k, n.c);
  g.setTransform(1, 0, 0, 1, 0, 0); vitals(W < 330); if (isTouch() && mode === 'shop') touchStick();
}
