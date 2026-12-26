// What lasts longer than one moment: the run, what is saved, what stays between runs, the numbers of guns and blades, drops, shop and story.
const A = ART, TAU = Math.PI * 2, $ = id => document.getElementById(id), rand = (a, b) => a + Math.random() * (b - a), pick = l => l[Math.floor(Math.random() * l.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, T = p => Array.isArray(p) ? p[0] : p; // the words shared with the top-down game come as [Vietnamese, English]
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } }, load = k => { try { return JSON.parse(store.get(k)); } catch (e) { return null; } };
let R = null, G = null, h = null, mode = 'menu'; // R the run, G the night on screen, h the hero in it

// ---------- between runs: the same shells, upgrades and companions as the top-down game ----------
const META = Object.assign({ oc: 0, own: {}, perk: {}, pet: 'muc', coat: '' }, load('meta') || {}), saveMeta = () => store.set('meta', JSON.stringify(META)), perk = k => META.perk[k] || 0, perkCost = k => 12 * (perk(k) + 1);
const unlocked = k => !!HEROES[k] && (!HEROES[k].price || !!META.own[k]), petOwned = k => !!PETS[k] && (!PETS[k].rk || !!META.own['pet_' + k]), pet = () => petOwned(META.pet) ? META.pet : 'muc', petBuff = () => PET_BUFF[PETS[pet()].rk];
const shells = n => { META.oc += n; R.earned += n; saveMeta(); };

// ---------- the run ----------
const lv = k => R.up[k] || 0, maxHp = () => HEROES[R.hero].hp + lv('hp') * 20 + perk('hp') * 8 + petBuff().hp, D = () => DIFF[R.diff];
const power = () => (1 + lv('dm') * .15) * (1 + perk('dm') * .04) * (1 + petBuff().dm) * (h?.buff.bua > 0 ? 2 : 1) * (1 + (lv('lieu') && h ? .5 * lv('lieu') * (1 - h.hp / maxHp()) : 0));
const makeMoods = diff => { const m = Array(200).fill(null); for (let n = 2; n < 200; n++) if (!bossOf(n) && (n > LAST || diff === 'kho' || n % 5 !== 1)) m[n] = Math.random() < (n > LAST || diff === 'kho' ? 1 : .55) ? pick(['mau', 'suong', 'mua'].filter(k => k !== m[n - 1])) : null; return m; };
const freshRun = (hero, diff, more) => ({ hero, diff, night: 1, at: 'dem', coins: perk('xu') * 10, up: {}, kills: 0, earned: 0, falls: 0, time: 0, bombs: 2, hp: 0, bag: {}, saved: FOLK[hero] ? { [hero]: 1 } : {}, moods: makeMoods(diff), guns: [{ id: 'ong', lv: 0, rk: 0 }], stash: [], cur: 0, blades: [{ id: 'gay', lv: 0, rk: 0 }], hand: 0, story: 0, endless: 0, path: null, cp: null, seed: 1 + Math.random() * 1e9 | 0, ...more });
const runKey = () => R.story ? 'ngang_story' : 'ngang_run', saveRun = () => { const { cp, ...now } = R; if (!R.story && R.at === 'dem' && RETRY.includes(R.night) && cp?.night !== R.night) R.cp = JSON.parse(JSON.stringify(now)); store.set(runKey(), JSON.stringify(R)); };
const loadRun = k => { const d = load(k); return d && HEROES[d.hero] && d.guns?.length ? d : null; };

// ---------- guns and blades with their rank and level ----------
const EP = 3, LG = 4, STATS = {}, gunNow = () => R.guns[R.cur] || R.guns[0], bladeNow = () => R.blades[R.hand] || R.blades[0];
const gunStats = o => STATS[o.id + o.rk] || (STATS[o.id + o.rk] = (() => { const d = GUNS[o.id]; return { ...d, dm: d.dm * RANKS[o.rk].dm, mag: Math.round(d.mag * (o.rk >= RARE ? 1.4 : 1)), ...(o.rk >= EP ? d.x[0] : {}) }; })());
const bladeExtra = o => ({ far: o.rk >= RARE ? 1.12 : 1, fast: o.rk === LG ? 1.25 : 1, ...(o.rk >= EP ? BLADES[o.id].x[0] : {}) }), strength = o => RANKS[o.rk].dm * (1 + o.lv * .2);
const isBlade = id => !!BLADES[id], nameOf = o => (isBlade(o.id) ? BLADES : GUNS)[o.id].n + ` (${T(RANKS[o.rk].n)})`, ranked = o => `<b style="color:${RANKS[o.rk].c}">${T(RANKS[o.rk].n)}</b>`;
const covers = (o, id) => o.id === id || !!FAMILY[o.id]?.includes(id), upCost = o => Math.round(25 * (o.lv + 1) * (1 + .12 * o.lv) * (R.saved.ren ? .6 : 1)), ultWait = o => ULTS[o.id].cd * (o.rk === LG ? .8 : 1) * (R.saved.trong ? .8 : 1);
const aboutGear = o => { const d = (isBlade(o.id) ? BLADES : GUNS)[o.id], b = isBlade(o.id); return `${d.d}. ${o.rk ? `Sát thương +${Math.round((RANKS[o.rk].dm - 1) * 100)}%. ` : ''}${o.rk >= RARE ? b ? 'Tầm đánh +12%. ' : 'Băng đạn +40%. ' : ''}${o.rk >= EP ? d.x[1] + '. ' : ''}${o.rk === LG && b ? 'Đánh nhanh hơn 25%. ' : ''}${b ? '' : `Ulti ${ULTS[o.id].n}: ${ULTS[o.id].d}, hồi ${Math.round(ultWait(o))} giây.`}`.replace(/\.\. /g, '. '); };
const ART_OF = {}; function gearArt(id, rk = 0) { // with a one pixel edge in the colour of its rank
  const key = id + rk; if (ART_OF[key]) return ART_OF[key]; const s = A.gun(id), c = A.canvas(48, 24), q = c.getContext('2d'); if (+rk) { for (const [x, y] of [[0, 1], [2, 1], [1, 0], [1, 2]]) q.drawImage(s, x, y); q.globalCompositeOperation = 'source-in'; q.fillStyle = RANKS[rk].c; q.fillRect(0, 0, 48, 24); q.globalCompositeOperation = 'source-over'; } q.drawImage(s, 1, 1); return ART_OF[key] = c;
}
const rollRank = (from, odds = ODDS) => { let n = Math.random() * 100, rk = 0; const o = odds[from] || odds.boss5; while (n >= o[rk] && rk < LG) n -= o[rk++]; return rk; };
const oddsNow = () => R.night > 10 ? 'late' : R.night > 5 ? 'lead' : R.night > 3 ? 'mid' : 'early', bossOdds = () => 'boss' + Math.min(LAST, R.night);
const rollGun = from => ({ id: Math.random() < .35 ? pick(R.guns.flatMap(o => FAMILY[o.id] || [o.id])) : pick(['ong', ...RACK]), rk: rollRank(from), lv: 0 }), rollBlade = from => ({ id: Math.random() < .3 ? pick(R.blades).id : pick(Object.keys(BLADES)), rk: rollRank(from), lv: 0 });
function takeGear(o) { // merges by itself: two alike make the next rank, a better one replaces, a worse one is sold; a new kind joins the bundle
  const blade = isBlade(o.id), all = blade ? R.blades : [...R.guns, ...R.stash], mine = all.find(q => covers(q, o.id)), r = RANKS[o.rk]; let say, got = mine; R.bag[o.id] = 1;
  if (mine && (o.rk < mine.rk || mine.rk === LG)) { R.coins += r.sell; num('+' + r.sell, h.x, h.y - 50, '#ffe07a'); sfx('xu'); return say_(`Bán ${nameOf(o)} được ${r.sell} xu`); }
  if (mine) { const same = o.rk === mine.rk; mine.rk = same ? o.rk + 1 : o.rk; say = (same ? 'Ghép 2 món cùng bậc: ' : 'Lên bậc: ') + nameOf(mine); }
  else { got = { id: o.id, rk: o.rk, lv: 0 }; if (blade) { R.blades.push(got); const now = bladeNow(); if (o.rk > now.rk || now.id === 'gay' && !now.lv && o.rk >= now.rk) R.hand = R.blades.length - 1; } else if (R.guns.length < 2) { R.guns.push(got); R.cur = 1; } else R.stash.push(got); const used = blade ? bladeNow() === got : R.guns.includes(got); say = 'Nhặt được ' + nameOf(got) + (used ? '' : '. Bấm Dừng để đổi sang món này'); }
  resetGun(); const c = RANKS[got.rk].c; ring(h.x, h.y - 16, 70, c, .4); burst(h.x, h.y - 20, [c, '#fffaea'], 24, 150); sfx('ghep'); say_(say, 3000);
}
const say_ = (s, ms) => say(s, ms);
function resetGun() { h.ammo = gunStats(gunNow()).mag; h.load = 0; }
function rollPet(from) { const rk = rollRank(from, PET_ODDS), all = Object.keys(PETS).filter(k => PETS[k].rk === rk && !PETS[k].ev); return pick(all.filter(k => !petOwned(k))) || pick(all); }
function takePet(id) {
  const rk = PETS[id].rk, c = RANKS[rk].c, name = `${T(PETS[id].n)} (${T(RANKS[rk].n)})`; ring(h.x, h.y - 16, 70, c, .4); burst(h.x, h.y - 20, [c, '#fffaea'], 24, 150); if (petOwned(id)) { shells(PET_SHELLS[rk]); sfx('xu'); return say(`Bạn đã có ${name}, đổi thành ${PET_SHELLS[rk]} vỏ ốc`, 2600); }
  META.own['pet_' + id] = 1; const use = rk > PETS[pet()].rk; if (use) META.pet = id; saveMeta(); sfx('ghep'); say(`Tìm được ${name}! ${use ? 'Từ giờ nó đi theo bạn' : 'Bấm Dừng để đổi sang con này'}`, 3400);
}

// ---------- what falls on the ground ----------
const drop = (id, x, y, more) => G.drops.push({ id, x, y: y - 6, vx: rand(-60, 60), vy: rand(-230, -140), w: 5, h: 10, t: 0, ...more }), rollItem = () => { const l = Object.entries(ITEMS).flatMap(([k, v]) => Array(v.w8 || 0).fill(k)); return pick(l); };
function dropCoins(n, x, y) { n = Math.floor(n * (G.mood === 'mau' ? 2 : 1) * (1 + lv('lk') * .25) + Math.random()); while (n > 0) { const [id, v] = n >= 25 ? ['vang', 20] : n >= 7 ? ['xau', 5] : ['xu', 1]; drop(id, x, y, { coin: v }); n -= v; } }
function dropsTick(dt) {
  const far = 46 * (1 + lv('mg') * .6) * (PETS[pet()].fetch ? 1.8 : 1); G.drops = G.drops.filter(q => {
    q.t += dt; const d = Math.hypot(q.x - h.x, q.y - 6 - (h.y - 14)), wish = q.coin || q.id === 'oc' || q.id === 'tim' || PETS[pet()].fetch === 'item'; if (q.t > .45 && wish && d < far && h.dead <= 0) q.pull = 1;
    if (q.pull) { const v = 260 + q.t * 60; q.x += (h.x - q.x) / (d || 1) * v * dt; q.y += (h.y - 14 - q.y + 6) / (d || 1) * v * dt; } else { q.vy = Math.min(320, q.vy + 700 * dt); q.vx *= 1 - 2.5 * dt; slide(q, dt); if (at(q.x, q.y - 4) === 6) q.vy = -40; }
    if (q.t < .4 || d > 20 || h.dead > 0) return q.t < (q.gear || q.pet || q.id === 'buala' ? 999 : 40); take(q); return false;
  });
}
const heal = (n, food) => { n = Math.round(Math.min(maxHp() - h.hp, n * (food && R.saved.thuoc ? 1.5 : 1))); h.hp += n; h.orange = Math.min(h.orange, maxHp() - h.hp); num('+' + n, h.x, h.y - 44, '#8fe07a'); };
function take(q) {
  if (q.gear) return takeGear(q.gear); if (q.pet) return takePet(q.pet); if (q.coin) { R.coins += q.coin; return sfx('xu', q.x, .6); } if (q.id === 'oc') { shells(1); return sfx('nhat', q.x); }
  if (q.id === 'buala') { const c = pick([...CHARMS, ...WILD.filter(c => lv(c[0]) < 2)]); R.up[c[0]] = lv(c[0]) + 1; sfx('ghep'); ring(h.x, h.y - 16, 70, '#ffe07a', .4); return say(`Bùa ${T(c[2])}: ${T(c[3])}`, 3200); }
  sfx('nhat', q.x); if (q.id !== 'tim') say(ITEMS[q.id].t, 1700); const b = h.buff; ({ tim: () => heal(15, 1), banhmi: () => heal(30, 1), dua: () => h.flasks++, gio: () => { h.ult = {}; h.cd = 0; resetGun(); }, no: () => R.bombs++, caphe: () => b.caphe = 10, mam: () => h.shield += 2, bua: () => b.bua = 8, toi: () => b.toi = 8, nhang: () => b.nhang = 8, choi: () => sweep(190, 420, 12 * might(R.night), .6) })[q.id]?.();
}

// ---------- the village at dawn ----------
function stock() { // decided once a day, so walking in and out changes nothing
  if (R.shop?.n === R.night) return R.shop; const wild = shuffle(WILD.filter(c => lv(c[0]) < 2)), some = R.saved.do || R.path?.prize === 'bua' ? 4 : 3, charms = shuffle([...wild.slice(0, some - 1), ...shuffle([...CHARMS]).slice(0, some - Math.min(wild.length, some - 1))]).map(c => c[0]), from = oddsNow();
  R.shop = { n: R.night, picks: (R.saved.do ? 2 : 1) + (R.path?.prize === 'bua' ? 1 : 0), charms, got: [], gun: { id: pick(RACK.filter(k => !R.guns.some(o => covers(o, k)))) || 'ong', rk: rollRank(from), lv: 0 }, blade: rollBlade(from), road: null }; const next = R.night + 1;
  if (!R.story && next >= 3 && !bossOf(next)) R.shop.road = { n: next, mood: pick(['mau', 'suong', 'mua'].filter(k => k !== R.moods[next])), risk: pick(Object.keys(RISKS)), prize: pick(Object.keys(PRIZES)) }; return R.shop;
}
const priceOf = o => Math.round(((isBlade(o.id) ? BLADES : GUNS)[o.id].cost || 30) * [.8, 1.1, 1.7, 2.7, 4][o.rk]);
function counters() { // everything in the village one can walk up to
  const s = stock(), y = 34 * TS, list = [], need = c => R.coins < c ? `Thiếu ${c - R.coins} xu` : '', put = (tx, o) => list.push({ x: tx * TS + 8, y, cost: 0, why: '', verb: 'Mua', ...o });
  s.charms.forEach((k, i) => { const c = [...WILD, ...CHARMS].find(q => q[0] === k), got = s.got.includes(k); put(VILLAGE.charm - 2 + i * 3, { art: () => c[1].startsWith('hero') ? A.hero(pet()) : A.item(c[1]), name: 'Bùa ' + T(c[2]), text: T(c[3]) + (lv(k) ? '. Đã có, lấy thêm để mạnh hơn' : ''), verb: 'Lấy', gone: got, why: s.got.length >= s.picks ? 'Sáng nay bạn lấy đủ bùa rồi' : '', act: () => { s.got.push(k); R.up[k] = lv(k) + 1; if (k === 'hp') h.hp += 20; sfx('ghep'); } }); });
  put(VILLAGE.heal - 1, { art: () => A.item('banhmi'), name: 'Ăn no', text: 'Hồi đầy máu', cost: 20, why: h.hp >= maxHp() ? 'Máu đang đầy' : need(20), act: () => heal(999) }); put(VILLAGE.heal + 2, { art: () => A.item('no'), name: 'Dừa nổ', text: `Đang có ${R.bombs} quả`, cost: 15, why: need(15), act: () => R.bombs++ });
  [...R.guns, bladeNow()].forEach((o, i) => { const c = upCost(o); put(VILLAGE.up + i * 3, { art: () => gearArt(o.id, o.rk), base: 'de', name: (isBlade(o.id) ? 'Mài ' : 'Nâng ') + nameOf(o), text: `Cấp ${o.lv + 1} lên cấp ${o.lv + 2}, sát thương +20%`, cost: c, verb: isBlade(o.id) ? 'Mài' : 'Nâng', why: need(c), act: () => { o.lv++; sfx('dam'); } }); });
  R.guns.filter(o => GUNS[o.id].fuse).forEach((o, i) => { const to = GUNS[o.id].fuse, c = FUSE_COST; put(VILLAGE.up + 11 + i * 3, { art: () => gearArt(to, o.rk), name: `Ghép ${GUNS[o.id].n} thành ${GUNS[to].n}`, text: GUNS[to].d + `. Ulti ${ULTS[to].n}: ${ULTS[to].d}`, cost: c, verb: 'Ghép', why: o.lv < 1 ? 'Nâng súng lên cấp 2 trước đã' : need(c), act: () => { o.id = to; const twin = R.stash.find(q => q !== o && covers(o, q.id)); if (twin) { R.stash.splice(R.stash.indexOf(twin), 1); o.rk = Math.max(o.rk, twin.rk); } resetGun(); sfx('ghep'); } }); });
  for (const [k, tx] of [['gun', VILLAGE.sale], ['blade', VILLAGE.sale + 3]]) { const o = s[k]; if (!o) { put(tx, { gone: 1, name: '', text: '' }); continue; } const c = priceOf(o), mine = (k === 'gun' ? [...R.guns, ...R.stash] : R.blades).find(q => covers(q, o.id)); put(tx, { art: () => gearArt(o.id, o.rk), rk: o.rk, name: nameOf(o), text: aboutGear(o) + (mine && mine.rk === o.rk && mine.rk < LG ? ' Cùng bậc với món bạn có, mua là ghép lên một bậc.' : ''), cost: c, why: mine && (mine.rk > o.rk || mine.rk === LG) ? 'Món của bạn đã xịn hơn' : need(c), act: () => { s[k] = null; takeGear(o); } }); }
  if (s.road) { const q = s.road; put(VILLAGE.red, { gate: 1, name: `Cổng đỏ, đêm ${q.n}`, text: `${T(MOODS[q.mood].n)}: ${T(MOODS[q.mood].d)}. Khó hơn: ${RISKS[q.risk].t}. Qua được thì thưởng ${PRIZES[q.prize].t(q.n)}`, verb: 'Đi cổng này', act: () => { R.moods[q.n] = q.mood; R.path = { ...q }; nextNight(); } }); }
  return list;
}

// ---------- from night to village and back ----------
function setStage(level, more) {
  LV = level; const [sx, sy] = LV.start, keep = h; G = { t: 0, foes: [], boss: null, shots: [], bad: [], waves: [], rocks: [], pools: [], fires: [], fx: [], puffs: [], nums: [], cuts: [], ghosts: [], rings: [], beams: [], drops: [], ults: [], falls: [], roots: [], trail: [], cam: { x: 0, y: 0, lx: 0 }, shake: 0, freeze: 0, slow: 0, flash: 0, fade: .7, combo: 0, comboT: 0, boltT: 3, arrowT: 2, petT: 4, guardT: 0, shotN: 0, taken: 0, back: [sx * TS + 8, sy * TS], lamps: LV.lamps, dog: { x: sx * TS - 14, y: sy * TS, face: 1 }, ...more };
  h = G.h = { x: G.back[0], y: G.back[1], w: 6, h: 26, face: 1, ult: keep?.ult || {}, cd: 0, buff: {}, shield: 0, flasks: FLASKS }; calmHero(); h.hp = R.hp > 0 ? Math.min(R.hp, maxHp()) : maxHp(); resetGun(); GROUND.ready(); camera(1);
}
function calmHero() { Object.assign(h, { vx: 0, vy: 0, orange: 0, orangeT: 0, ground: true, coyote: 0, jumps: 1, roll: 0, rollWait: 0, safe: 0, atk: null, combo: 0, comboT: 0, load: 0, wait: 0, aim: 0, drink: 0, hurt: 0, climb: false, dive: false, drop: 0, land: 0, step: 0, dead: 0, grab: null, turn: 0, spin: 0, dry: null }); }
const chapter = n => CHAPTERS.filter(c => c.from <= n).pop(), tale = () => R.story ? STORY[R.night] : null;
function startNight() {
  const n = R.night, s = tale(), boss = bossOf(n), order = ['nuoc', 'ren', 'do', 'thuoc', 'trong', 'phao', 'chai', 'san', 'be'], who = s ? s.who : boss || n < 2 ? null : order.find(k => !R.saved[k]) || 'be'; R.at = 'dem'; if (R.path?.n !== n) R.path = null;
  if (s) { const c = chapter(n); if (n === c.from || R.hero !== c.hero && n !== 15) { if (R.hero !== c.hero) { R.hero = c.hero; R.hp = 0; } } if (n === 15) R.hero = 'tu'; const at0 = CHAPTERS.findIndex(c => c.from === n); if (at0 >= 0) store.set('ngang_storyAt', JSON.stringify({ ...(load('ngang_storyAt') || {}), [at0]: { ...R, cp: null } })); }
  setStage(buildNight(n, (R.seed + n * 7919) % 2147483646, { boss, rescue: who, spots: s?.spots?.n }), { mood: s ? s.mood || null : R.moods[n] }); populate(boss); G.need = { spots: s?.spots?.n || 0, free: s && who ? 1 : 0 }; if (R.saved.nuoc) h.hp = Math.min(maxHp(), h.hp + 40); if (R.saved.phao) R.bombs += 2; h.shield = lv('khien') + (pet() === 'rua' ? 1 : 0); h.ult = {}; h.cd = 0; saveRun(); sfx('vao_dem'); mode = 'play'; closePanel();
  const words = `Đêm ${n}, ${LAND_NAME[LV.land]}${boss ? ': ' + FOES[boss].n + ' tới' : G.mood ? `. ${T(MOODS[G.mood].n)}` : ''}`; if (s && !R.heard) talk(s.start, () => { R.heard = 1; say(words, 2600); }); else say(words, 2600);
}
function populate(boss) {
  const n = R.night, l = LV, many = Math.round(crowd(n) * D().many * (G.mood === 'mau' ? 1.4 : 1) * (R.path ? RISKS[R.path.risk].many || 1 : 1) * (boss ? .3 : 1)), known = Object.keys(FOES).filter(k => FOES[k].from <= n), bag = known.flatMap(k => Array(FOES[k].w8 + (k === 'da' && G.mood === 'mua' ? 6 : 0) + (FOES[k].from === n && n > 1 ? 4 : 0)).fill(k)); if (G.mood === 'mua' && n < 6) bag.push('da', 'da', 'da');
  const spots = l.foes.filter(q => q[0] > 18), fits = (k, q) => q[2] === 2 ? FOES[k].fly : q[2] === 1 ? !['cop', 'da', 'chum'].includes(k) : true; let left = many; const add = (k, x, y, more) => { const e = newFoe(k, x * TS + 8 + rand(-10, 10), y * TS - (FOES[k].fly ? rand(30, 60) : 0), more); G.foes.push(e); return e; };
  while (left > 0 && spots.length) { for (const q of shuffle([...spots])) { if (left-- <= 0) break; let k = pick(bag); for (let i = 0; i < 9 && !fits(k, q); i++) k = pick(bag); if (!fits(k, q)) k = 'troi'; add(k, q[0], q[1]); } }
  for (const q of l.guards) add(pick(bag.filter(k => !FOES[k].fly && k !== 'da')), q[0], q[1], { guard: 1 });
  if (n > 1 && !boss) { const e = pick(G.foes.filter(e => !e.guard && !FOES[e.k].fly)); if (e) e.gear = Math.random() < .4 ? rollBlade(oddsNow()) : rollGun(oddsNow()); } // one carries a ranked weapon and glows in its colour
  if (n >= ELITE.from && !boss) { const q = spots.filter(q => !q[2]).sort((a, b) => a[0] - b[0]), s = q[Math.floor(q.length * .72)]; const kinds = ELITE.kinds.filter(k => FOES[k].from <= n), e = add(pick(kinds), s[0], s[1], { elite: 1, gear: Math.random() < .5 ? rollBlade(n > 10 ? 'late' : 'lead') : rollGun(n > 10 ? 'late' : 'lead') }); e.hp = e.max *= ELITE.hp; e.w *= ELITE.size; e.h *= ELITE.size; e.dm *= ELITE.dm; }
  G.jars = l.jars.map(([x, y]) => ({ x: x * TS + 8, y: y * TS, w: 9, h: 20, k: l.land === 'cho' ? 'thung' : 'lu' })); G.shrines = l.shrines.map(([x, y]) => ({ x: x * TS + 8, y: y * TS, on: false })); G.spots = l.spots.map(([x, y]) => ({ x: x * TS + 8, y: y * TS, t: 0, done: false })); G.folk = l.folk.map(([x, y, id]) => ({ x: x * TS + 8, y: y * TS, id, free: false }));
  for (const [x, y] of l.picks) drop(rollItem(), x * TS + 8, y * TS, { vx: 0, vy: 0 }); G.chests = l.secrets.map(([x, y]) => ({ x: x * TS + 8, y: y * TS, w: 12, h: 18, open: false })); for (let i = 0; i < 3; i++) { const q = pick(l.jars); if (q) drop('oc', q[0] * TS + 8, q[1] * TS, { vx: 0, vy: 0 }); }
}
function openChest(c) { c.open = true; sfx('mua_do', c.x); burst(c.x, c.y - 12, ['#ffe07a', '#fffaea'], 18, 150); dropCoins(10 + R.night * 2, c.x, c.y - 10); if (Math.random() < .4) drop('gear', c.x, c.y - 10, { gear: Math.random() < .5 ? rollBlade(oddsNow()) : rollGun(oddsNow()) }); else drop(rollItem(), c.x, c.y - 10); drop('oc', c.x, c.y - 10); }
const leftToDo = () => { const a = G.spots.filter(q => !q.done).length, b = G.need.free && G.folk.some(q => !q.free); return [a && `còn ${a} chỗ phải tìm`, b && `chưa cứu được ${T(FOLK[G.folk[0].id].n)}`].filter(Boolean).join(', '); };
function nightDone() { // through the gate at the far end
  const n = R.night, s = tale(); R.time += G.t; R.hp = h.hp; if (R.path?.n === n) { const k = R.path.prize; if (k === 'loc') { R.coins += 40 + 12 * Math.min(n, 20); shells(6 + Math.min(n, 20)); } if (k === 'sung') R.gift = rollGun(n < 6 ? 'road' : 'road2'); } shells(1 + Math.floor(n / 3) + (bossOf(n) ? 4 : 0)); if (n > (+store.get('ngang_best') || 0)) store.set('ngang_best', n);
  if (n === LAST && !R.endless) { if (s) return talk(s.dawn, () => finish(true)); return finish(true); } const heard = s?.dawn; startVillage(); if (heard) talk(heard);
}
function startVillage() { R.at = 'lang'; R.heard = 0; setStage(buildVillage(R.night), { mood: 'dawn', safe: 1, jars: [], shrines: [], spots: [], folk: [], chests: [], need: {} }); G.shop = 1; saveRun(); mode = 'play'; closePanel(); sfx('ga_gay'); if (R.gift) { drop('gear', h.x + 40, h.y - 20, { gear: R.gift }); R.gift = null; } say(R.night === 1 ? 'Trời sáng! Ghé quầy sắm đồ rồi đi qua cổng làng' : 'Trời sáng, đêm ' + R.night + ' đã qua', 2600); }
function nextNight() { R.hp = h.hp; R.night++; R.heard = 0; sfx('qua_cong'); startNight(); }
const resume = d => { R = d; h = null; R.at === 'lang' ? startVillage() : startNight(); };

// ---------- the story: scenes, and heroes taking turns on the last boss ----------
const WHOIS = id => T(FOLK[id]?.n || FOES[id]?.n || WHO[id] || HEROES[id]?.n || ''), faceOf = (id, f) => FOLK[id] ? A.npc(id, f) : FOES[id] ? A.foe(id, f) : A.hero(id, f); const TALK = { lines: null, i: 0, n: 0 };
function talk(lines, done) { if (!lines?.length) return done?.(); Object.assign(TALK, { lines, i: -1, done, back: mode }); mode = 'talk'; letGoAll(); nextLine(); }
function nextLine() { if (TALK.i >= 0 && TALK.n < TALK.text.length) { TALK.n = 999; return typeLine(); } if (++TALK.i >= TALK.lines.length) return endTalk(); const [who, vi] = TALK.lines[TALK.i], e = $('talk'); TALK.text = vi; TALK.n = 0; e.hidden = false; e.className = who === '#' ? 'title' : who ? '' : 'plain'; e.innerHTML = `${who && who !== '#' ? '<canvas></canvas>' : ''}<div>${who && who !== '#' ? `<b>${WHOIS(who)}</b>` : ''}<p></p></div><button id="skip">Bỏ qua</button>`; const c = e.querySelector('canvas'); if (c) { const s = faceOf(who, 0); c.width = s.width; c.height = Math.min(s.height, 60); c.getContext('2d').drawImage(s, 0, 0); } sfx('nap', null, .3); typeLine(); }
const typeLine = () => { $('talk').querySelector('p').textContent = TALK.text.slice(0, Math.floor(TALK.n)); };
function endTalk() { $('talk').hidden = true; mode = 'play'; const f = TALK.done; TALK.done = null; TALK.lines = null; f?.(); }
function storyTick(e) { // while a boss stands
  const s = tale(); if (!s || !e || e.st === 'dead') return; if (s.half && !G.half && e.hp < e.max / 2) { G.half = 1; talk(s.half); }
  const next = s.relay?.[G.turn || 0]; if (next && e.hp < e.max * next.at) { G.turn = (G.turn || 0) + 1; e.hp = Math.min(e.hp, e.max * next.at); talk(next.say, () => { R.hero = next.hero; h.hp = maxHp(); h.orange = 0; h.flasks = Math.max(h.flasks, 2); h.safe = 1.5; e.st = 'daze'; e.s = 3; e.pose = 'chan'; e.vx = 0; G.bad = []; G.waves = []; G.rocks = []; ring(h.x, h.y - 16, 90, '#ffe07a', .5); ring(e.x, e.y - 30, 110, next.by === 'moc' ? '#74b868' : '#b983ff', .6); burst(e.x, e.y - 30, next.by === 'moc' ? ['#8c5a43', '#74b868'] : ['#7b4a92', '#e3bd6c'], 40, 220); sfx(next.by); say(`${HEROES[next.hero].n} vào trận!`, 1800); }); }
}
