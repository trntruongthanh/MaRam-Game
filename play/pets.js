// Companions: one walks with the hero. Each belongs to one of the five ranks of the guns; the rarer it is, the harder it is to find
// and the more it gives. A companion that was found stays for every later run.
// Read by game.js and shop.js, and by the home and design pages; names such as G, T, META and hurtFoe belong to game.js, RANKS to rank.js.
// rk rank, fly px above the ground, fetch what it picks up (coin or item), bite strength, knock push of a bite, shot what it shoots, voice its sound
const PETS = {
  muc: { rk: 0, fetch: 'coin', voice: 'sua', n: ['Mực', 'Mực'], d: ['Chạy đi nhặt xu mang về cho bạn', 'Runs off to fetch your coins'] },
  nghe: { rk: 1, bite: .5, knock: 260, voice: 'nghe', n: ['Nghé Con', 'Buffalo Calf'], d: ['Húc văng quái tới gần bạn', 'Butts away monsters that come near you'] },
  soc: { rk: 1, fetch: 'item', shot: { wait: 1.6, dm: 10, k: 'ong' }, voice: 'chip', n: ['Sóc Nâu', 'Brown Squirrel'], d: ['Ném hạt dẻ vào quái, nhặt vật phẩm ở xa đem về', 'Throws nuts at monsters and brings back distant items'] },
  cao: { rk: 2, shot: { wait: 1.2, dm: 14, k: 'ot', burn: 2, pierce: 2 }, voice: 'chip', n: ['Cáo Lửa', 'Fire Fox'], d: ['Phun cầu lửa đốt cháy quái', 'Spits fire that sets monsters alight'] },
  rua: { rk: 2, n: ['Rùa Vàng', 'Golden Turtle'], d: ['Đỡ cho bạn 1 đòn, 12 giây sau lại đỡ được tiếp', 'Blocks 1 hit for you, ready again 12 seconds later'] },
  tho: { rk: 3, n: ['Thỏ Ngọc', 'Jade Rabbit'], d: ['Giã thuốc, cứ 6 giây hồi cho bạn 5 máu', 'Pounds medicine that restores 5 health every 6 seconds'] },
  ho: { rk: 3, bite: 1.4, knock: 120, voice: 'gam', n: ['Hổ Trắng', 'White Tiger'], d: ['Vồ quái rất đau, 9 giây gầm một tiếng làm cả bầy choáng', 'Mauls monsters, and its roar stuns the crowd every 9 seconds'] },
  loc: { rk: 3, ev: 'noel', bite: 1.2, knock: 320, voice: 'nghe', n: ['Tuần Lộc', 'Reindeer'], d: ['Lao vào húc văng quái ra xa', 'Charges in and sends monsters flying'] }, // ev: only won in that event
  rong: { rk: 4, fly: 16, shot: { wait: 2.1, dm: 26, k: 'ot', boom: 40 }, voice: 'gam', n: ['Rồng Con', 'Baby Dragon'], d: ['Bay theo bạn, phun cầu lửa nổ tung cả đám', 'Flies with you and spits fireballs that blow up a crowd'] },
  phuong: { rk: 4, fly: 18, voice: 'phuong', n: ['Phượng Hoàng', 'Phoenix'], d: ['5 giây hồi 5 máu, mỗi đêm cứu bạn một lần khi gục', 'Restores 5 health every 5 seconds and lifts you back up once a night'] }
};
// what every companion of a rank gives on top of its own talent
const PET_BUFF = [{ dm: 0, hp: 0 }, { dm: .03, hp: 5 }, { dm: .06, hp: 10 }, { dm: .09, hp: 15 }, { dm: .13, hp: 20 }];
const petBuffText = rk => PET_BUFF[rk].dm ? [`Sát thương +${Math.round(PET_BUFF[rk].dm * 100)}%, máu tối đa +${PET_BUFF[rk].hp}`, `Damage +${Math.round(PET_BUFF[rk].dm * 100)}%, max health +${PET_BUFF[rk].hp}`] : ['Chưa cộng chỉ số', 'No bonus yet'];
// how often whoever drops a gun brings a companion too, and the chances of each rank; one that is already yours turns into shells
const PET_DROP = { carrier: .15, leader: .2, boss: .7 };
const PET_ODDS = { early: [0, 90, 10, 0, 0], mid: [0, 80, 18, 2, 0], lead: [0, 60, 32, 8, 0], late: [0, 42, 38, 18, 2], boss5: [0, 35, 50, 15, 0], boss10: [0, 0, 55, 38, 7], boss15: [0, 0, 20, 55, 25] };
const PET_SHELLS = [0, 5, 10, 20, 40];
const PET_WHERE = [['Có sẵn từ đầu', 'Yours from the start'], ['Quái phát sáng, quái đầu đàn, trùm đêm 5', 'Glowing monsters, pack leaders, night 5 boss'], ['Quái đầu đàn và trùm, hiếm gặp', 'Pack leaders and bosses, uncommon'], ['Chủ yếu từ trùm đêm 10 và 15', 'Mostly from the night 10 and 15 bosses'], ['Trùm đêm 15, rất hiếm ở trùm đêm 10 và quái đầu đàn sau đêm 10', 'Night 15 boss, very rarely night 10 boss and leaders after night 10']];
const petWhere = k => PETS[k].ev ? ['Phần thưởng khi thắng sự kiện Noel', 'The prize for winning the Christmas event'] : PET_WHERE[PETS[k].rk];
const OLD_PETS = { ga: 50, co: 70 }; // companions that left the game, and the shells they had cost

// ---------- which ones are yours ----------
const petOwned = k => !!PETS[k] && (!PETS[k].rk || !!META.own['pet_' + k]), pet = () => petOwned(META.pet) ? META.pet : 'muc', petBuff = () => PET_BUFF[PETS[pet()].rk];
const petLook = (k = pet()) => k === 'muc' && META.coat ? 'muc_' + META.coat : k;
const petName = k => `${T(PETS[k].n)} (${T(RANKS[PETS[k].rk].n)})`;
function refundPets() { // shells back for companions that were bought and no longer exist; returns how many
  let sum = 0; for (const k in OLD_PETS) if (META.own['pet_' + k]) { sum += OLD_PETS[k]; delete META.own['pet_' + k]; }
  if (sum) { META.oc += sum; saveMeta(); } return sum;
}
function usePet(k) {
  if (!petOwned(k)) return; META.pet = k; saveMeta(); sfx(PETS[k].voice); if (!G) return;
  if (G.p.hp > maxHp()) G.p.hp = maxHp(); if (mode !== 'menu') G.petT = Math.max(G.petT, 4);
}

// ---------- finding one ----------
function rollPet(from) { const rk = rollRank(from, PET_ODDS), all = Object.keys(PETS).filter(k => PETS[k].rk === rk && !PETS[k].ev); return pick(all.filter(k => !petOwned(k))) || pick(all); }
function petDrop(e) { // called when a monster that carries a gun falls; the very first one always brings a companion
  const boss = FOES[e.k].boss, from = boss ? 'boss' + Math.min(LAST_NIGHT, G.night) : e.elite ? leadOdds() : G.night < 5 ? 'early' : 'mid', first = Object.keys(PETS).every(k => !PETS[k].rk || PETS[k].ev || !petOwned(k)) && !G.drops.some(d => d.pet);
  if (!first && Math.random() >= PET_DROP[boss ? 'boss' : e.elite ? 'leader' : 'carrier']) return;
  const id = rollPet(from), c = RANKS[PETS[id].rk].c; drop('pet', e.x, e.y + 24, true); G.drops[G.drops.length - 1].pet = { id, rk: PETS[id].rk }; ring(e.x, e.y + 16, 46, c); sfx(PETS[id].voice, e.x, e.y);
}
function takePet({ id, rk }) {
  const p = G.p, c = RANKS[rk].c; ring(p.x, p.y - 10, 70, c); burst(p.x, p.y - 14, [c, '#fffaea'], 24, 130);
  if (petOwned(id)) { shells(PET_SHELLS[rk]); sfx('xu'); return toast(T([`Bạn đã có ${petName(id)}, đổi thành ${PET_SHELLS[rk]} vỏ ốc`, `You already have the ${petName(id)}: ${PET_SHELLS[rk]} shells instead`])); }
  META.own['pet_' + id] = 1; const use = rk > PETS[pet()].rk; saveMeta(); sfx('ghep');
  if (use) { usePet(id); G.dog.x = p.x - 20; G.dog.y = p.y + 4; }
  toast(T(['Tìm được ', 'Found: ']) + petName(id) + T(use ? ['! Từ giờ nó đi theo bạn', '! It walks with you from now on'] : ['! Bấm Dừng để đổi sang con này', '! Pause to switch to it']), 3400);
}

// ---------- one tick ----------
const COINS = ['xu', 'xau', 'vang'], FOOD = ['tim', 'banhmi', 'dua'];
function petTick(dt) {
  const p = G.p, q = PETS[pet()], dg = G.dog, bite = lv('cho') + (q.bite || 0); dg.rest = (dg.rest || 0) - dt; dg.cd = (dg.cd || 0) - dt; dg.aimT = (dg.aimT || 0) - dt;
  const prey = bite && G.foes.filter(e => !(e.sub > 0) && !e.guard && dist(e, p) < 170).sort((a, b) => dist(a, dg) - dist(b, dg))[0];
  const want = d => q.fetch === 'coin' ? COINS.includes(d.id) && dist(d, p) < 180 : !COINS.includes(d.id) && !d.gun && !d.pet && dist(d, p) < 320 && (p.hp < maxHp() * .8 || !FOOD.includes(d.id));
  const thing = !prey && q.fetch && dg.rest <= 0 && G.drops.filter(d => d.t > .5 && !d.pull && want(d)).sort((a, b) => dist(a, dg) - dist(b, dg))[0], goal = prey || thing || { x: p.x - 22, y: p.y + 6 }, dd = dist(dg, goal);
  if (dist(dg, p) > 420) { dg.x = p.x - 20; dg.y = p.y; }
  if (dd > (prey ? prey.r + 6 : thing ? 3 : 14)) { const run = prey ? 165 : q.fly ? 150 : q.fetch === 'item' && thing ? 170 : 115; dg.left = goal.x < dg.x; dg.x += (goal.x - dg.x) / dd * run * dt; dg.y += (goal.y - dg.y) / dd * run * dt; }
  if (prey && dd < prey.r + 10 && dg.cd <= 0) { const k = (q.knock || 90) / (FOES[prey.k].boss ? 8 : 1); dg.cd = .65; prey.kx += (prey.x - dg.x) / (dd || 1) * k; prey.ky += (prey.y - dg.y) / (dd || 1) * k; hurtFoe(prey, 16 * bite * might(G.night)); sfx('can', dg.x, dg.y, .8); }
  if (thing && dist(dg, thing) < 9) { thing.pull = 2; if (q.fetch === 'item') { dg.rest = 2.5; sfx(q.voice, dg.x, dg.y, .6); } } bump(dg, 5, !!q.fly);
  if (G.over) return;
  if (q.shot && dg.aimT <= 0) { // from its mouth, at the nearest monster it can see
    const y = dg.y - 10 - (q.fly || 0), e = G.foes.filter(e => !(e.sub > 0) && dist(e, dg) < 190 && canSee(dg, e)).sort((a, b) => dist(a, dg) - dist(b, dg))[0]; dg.aimT = e ? q.shot.wait : .2;
    if (e) { const { k, dm, burn, boom, pierce = 1 } = q.shot, a = Math.atan2(e.y - e.r - y, e.x - dg.x); dg.left = e.x < dg.x; G.shots.push({ k, pet: 1, x: dg.x, y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, a, left: 230, dm: dm * might(G.night), pierce, burn, boom, seen: [] }); sfx(k, dg.x, dg.y, .35); }
  }
  G.petT -= dt; if (G.petT > 0) return; const id = pet();
  if (id === 'ho' && G.foes.some(e => !(e.sub > 0) && dist(e, p) < 110)) { G.petT = 9; sweep(130, 120, 0, 1.2); ring(p.x, p.y - 12, 130, RANKS[q.rk].c); sfx('gam', dg.x, dg.y); }
  if ((id === 'tho' || id === 'phuong') && p.hp < maxHp()) { G.petT = id === 'tho' ? 6 : 5; heal(5); burst(dg.x, dg.y - 14 - (q.fly || 0), id === 'tho' ? ['#8fe0d2', '#e2fff0', '#8fe07a'] : ['#ffc42e', '#ff7a1f', '#fff8d0'], 8, 60); sfx('hoi', dg.x, dg.y, .5); }
}
function petSaves() { // the phoenix lifts a fallen hero, once a night
  if (pet() !== 'phuong' || G.reborn) return false; const p = G.p; G.reborn = 1; p.hp = Math.round(maxHp() * .4); p.inv = 2.5; sweep(170, 420, 0, 1.2);
  ring(p.x, p.y - 8, 170, '#ffc42e'); burst(p.x, p.y - 14, ['#ffc42e', '#ff7a1f', '#fff8d0'], 40, 170); sfx('phuong'); toast(T(['Phượng Hoàng kéo bạn đứng dậy!', 'The Phoenix lifts you back up!'])); return true;
}

// ---------- drawing ----------
const petUp = () => PETS[pet()].fly ? PETS[pet()].fly + Math.sin(G.t * 3) * 3 : 0;
function petGlow(rk, x, y) { // the same colours as the weapons: a ring on the ground, and sparks from Epic up; moves with G.t only
  if (!rk) return; const r = RANKS[rk]; light(x, y - 8, 20 + rk * 5, r.l); g.globalAlpha = .5 + .15 * Math.sin(G.t * 3); g.strokeStyle = r.c; g.beginPath(); g.ellipse(x, y - 1, 11, 4.5, 0, 0, TAU); g.stroke(); g.globalAlpha = 1;
  if (rk >= EPIC) for (let i = 0; i < rk * 2 - 3; i++) { const k = (G.t * .6 + i / (rk * 2 - 3)) % 1, a = i * 2.4 + G.t; g.globalAlpha = 1 - k; g.fillStyle = r.c; g.fillRect(Math.round(x + Math.cos(a) * 11), Math.round(y - 2 - k * 26), 2, 2); } g.globalAlpha = 1;
}
function drawPet() {
  const dg = G.dog, q = PETS[pet()], up = petUp(); shadow(dg.x, dg.y, 8); petGlow(q.rk, dg.x, dg.y);
  g.save(); g.translate(Math.round(dg.x), Math.round(dg.y - up)); if (!dg.left) g.scale(-1, 1); if (!q.fly && (dg.go || 0) > .4) g.rotate(Math.sin((dg.st || 0) * TAU * 2) * .05); g.drawImage(petFrame(), -13, -28, 26, 29); g.restore();
}
function drawFound(d) { const up = 3 + Math.abs(Math.sin(G.t * 4 + d.x)) * 5; shadow(d.x, d.y + 2, 9); petGlow(d.pet.rk, d.x, d.y + 2); g.drawImage(ART.hero(d.pet.id, Math.floor(G.t * 5)), Math.round(d.x) - 15, Math.round(d.y - 30 - up), 30, 33); }
ART.shade = (id, rk) => { const s = ART.hero(id), c = ART.canvas(s.width, s.height), q = c.getContext('2d'); q.drawImage(s, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = RANKS[rk].c; q.globalAlpha = .55; q.fillRect(0, 0, c.width, c.height); return c; }; // one that is still to be found

// ---------- cards ----------
const petTitle = k => `<h3>${T(PETS[k].n)}</h3><b style="color:${RANKS[PETS[k].rk].c}">${T(RANKS[PETS[k].rk].n)}</b>`, petText = k => `<span>${T(PETS[k].d)}</span>${PETS[k].rk ? `<span>${T(petBuffText(PETS[k].rk))}</span>` : ''}`;
const petCards = all => `<div class="cards small pets">${Object.keys(PETS).filter(k => petOwned(k) || all && (!PETS[k].ev || PETS[k].ev === SEASON.event)).map(k => petOwned(k) ? btn('pet ' + k, pic('hero ' + petLook(k)) + petTitle(k) + petText(k), `aria-pressed="${pet() === k}"`) : `<div class="lost">${pic(`shade ${k} ${PETS[k].rk}`)}${petTitle(k)}${petText(k)}<span class="cost">${T(['Chưa tìm thấy. ', 'Not found yet. '])}${T(petWhere(k))}</span></div>`).join('')}</div>`;
