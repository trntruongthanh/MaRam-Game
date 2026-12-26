// Ma Rằm. Art comes from design/art.js (global ART), the shop from shop.js, gun ranks and ultimates from rank.js,
// the gate between two nights from gate.js, events from season.js, event.js and noel.js, melee weapons from blade.js, bosses from boss.js, night goals from goal.js, the nights after the last one from endless.js, story mode from story.js, the door to the admin tools from admin.js.
const A = ART, $ = id => document.getElementById(id), TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
let lang = store.get('lang') === 'en' ? 'en' : 'vi';
const T = p => p[lang === 'en' ? 1 : 0];
const APP = location.hostname === 'appassets.androidplatform.net'; // inside the Android app (see android/)
const INSTALLED = APP || navigator.standalone === true || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches; // opened from a Home Screen icon
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1; // an iPad calls itself a Mac

// ---------- balance ----------
const LAST_NIGHT = 15, BOSS = { 5: 'babi', 10: 'moc', 15: 'chan' };
const BOSS_NAME = { babi: ['Ông Ba Bị', 'the Sack Man'], moc: ['Mộc Tinh', 'the Tree Demon'], chan: ['Chằn Tinh', 'the Ogre King'], ...Object.fromEntries(Object.values(EVENTS).map(v => [v.boss, v.bossName])) };
// regular monsters: 12% more health a night, and faster growth after night 5; damage also climbs from there
const toughness = n => 1 + .12 * (n - 1) + .042 * Math.max(0, n - 5) ** 2, sting = n => 1 + .09 * Math.max(0, n - 3), might = n => 1 + .11 * (n - 1); // might: damage of charms
// early: how much fuller nights 1 to 4 are (EARLY in road.js), n monsters per night, hp health, dm damage, sp speed, gap time between spawns, alive at once, save seconds to rescue, bags the boss throws
const DIFF = {
  de: { t: ['Dễ', 'Easy'], d: ['Quái ít hơn, đánh nhẹ hơn, có 65 giây để cứu người.', 'Fewer, weaker monsters and 65 seconds for each rescue.'], n: .85, hp: .85, dm: .65, sp: .95, gap: 1.12, alive: .9, save: 65, bags: 2 },
  thuong: { t: ['Thường', 'Normal'], d: ['Mức cân bằng, có 50 giây để cứu người.', 'The balanced setting, 50 seconds for each rescue.'], early: 1, n: 1, hp: 1.1, dm: 1.1, sp: 1.03, gap: .95, alive: 1, save: 50, bags: 3 },
  kho: { t: ['Khó', 'Hard'], d: ['Quái đông, nhanh và đánh đau. Từ đêm 2, đêm nào không có trùm cũng là đêm đặc biệt. Ông Ba Bị ném 5 bị, chỉ có 40 giây để cứu người.', 'More, faster, harder-hitting monsters. From night 2, every night without a boss is special. The Sack Man throws 5 sacks, and rescues last 40 seconds.'], early: .4, n: 1.35, hp: 1.5, dm: 1.5, sp: 1.15, gap: .75, alive: 1.3, save: 40, bags: 5 }
};
const D = () => DIFF[G.diff], bestKey = d => d === 'thuong' ? 'best' : 'best_' + d;
const HEROES = {
  ti: { n: ['Tí', 'Tí'], hp: 100, sp: 88, cd: 3, d: ['100 máu, tốc độ vừa. Lộn nhào né đòn.', '100 health, medium speed. Rolls through hits.'], s: ['Lăn', 'Roll'] },
  man: { n: ['Mận', 'Mận'], hp: 80, sp: 105, cd: 6, d: ['80 máu, chạy nhanh. Quất khăn hất văng quái.', '80 health, fast. Scarf whip knocks monsters back.'], s: ['Khăn', 'Whip'] },
  tu: { n: ['Bác Tư', 'Uncle Tư'], hp: 140, sp: 75, cd: 10, d: ['140 máu, chậm. Gõ mõ làm quái choáng 2 giây.', '140 health, slow. Gong stuns monsters for 2 seconds.'], s: ['Mõ', 'Gong'] },
  ren: { n: ['Chú thợ rèn', 'Blacksmith'], hp: 120, sp: 80, cd: 7, price: 80, d: ['120 máu. Đập đe hất tung cả bầy. Nâng súng luôn rẻ hơn 40%.', '120 health. Anvil slam sends a crowd flying. Upgrades always cost 40% less.'], s: ['Đập', 'Slam'] },
  nuoc: { n: ['Bà bán nước', 'Drink seller'], hp: 90, sp: 92, cd: 14, price: 120, d: ['90 máu. Uống trà hồi 18 máu. Đầu mỗi đêm hồi thêm 40 máu.', '90 health. Tea restores 18 health. Restores 40 more at the start of each night.'], s: ['Trà', 'Tea'] }
};
// dm damage, r shots per second, rg range in px, mag magazine, res reserve ammo, v bullet speed
const GUNS = {
  ong: { n: ['Ống thụt', 'Pop gun'], dm: 12, r: 4, rg: 210, mag: 12, res: Infinity, v: 300, rl: .9 },
  ot: { n: ['Súng ớt', 'Chilli gun'], dm: 9, r: 1.2, rg: 100, mag: 6, res: 30, v: 280, rl: 1.4, pel: 6, spread: .3, burn: 2, cost: 40, d: ['6 mảnh ớt, đánh gần', '6 shards, close range'] },
  bap: { n: ['Súng bắp', 'Corn gun'], dm: 7, r: 12, rg: 180, mag: 60, res: 240, v: 320, rl: 1.8, spread: .09, cost: 60, d: ['Bắn liên thanh', 'Rapid fire'] },
  no: { n: ['Nỏ thần', 'Magic crossbow'], dm: 55, r: 1.1, rg: 300, mag: 5, res: 25, v: 430, rl: 1.5, pierce: 4, cost: 90, d: ['Xuyên 4 con', 'Pierces 4'] },
  sao: { n: ['Đèn ông sao', 'Star lantern'], dm: 9, r: 5, rg: 150, mag: 40, res: 160, rl: 1.6, chain: 3, cost: 110, d: ['Tia nảy qua 3 con', 'Beam chains to 3'] },
  loi: { n: ['Ống lói', 'Bamboo cannon'], dm: 90, r: .6, rg: 225, mag: 2, res: 12, v: 210, rl: 2, boom: 48, cost: 140, d: ['Nổ diện rộng', 'Wide blast'] },
  // fused guns: `look` is the bullet they fire, `base` the guns they replace
  ong2: { n: ['Ống thụt nảy', 'Ricochet gun'], dm: 14, r: 5, rg: 220, mag: 18, res: Infinity, v: 330, rl: .8, bounce: 3, look: 'ong', base: ['ong'], d: ['Đạn nảy sang 3 con nữa', 'Shots bounce to 3 more'] },
  bap2: { n: ['Bỏng ngô cay', 'Spicy popcorn'], dm: 9, r: 14, rg: 185, mag: 90, res: 360, v: 330, rl: 1.8, spread: .11, burn: 2, look: 'ot', base: ['bap', 'ot'], d: ['Bắn liên thanh, gây cháy', 'Rapid fire that burns'] },
  no2: { n: ['Nỏ ba mũi', 'Triple crossbow'], dm: 45, r: 1.3, rg: 310, mag: 6, res: 36, v: 440, rl: 1.4, pierce: 4, pel: 3, fan: .17, look: 'no', base: ['no'], d: ['Ba mũi một lần, đều xuyên', 'Three piercing bolts at once'] },
  sao2: { n: ['Đèn kéo quân', 'Parade lantern'], dm: 14, r: 5, rg: 170, mag: 60, res: 240, rl: 1.5, chain: 6, look: 'sao', base: ['sao'], d: ['Tia nảy 6 con, làm chậm lâu', 'Beam chains to 6, long slow'] },
  loi2: { n: ['Ống lói kép', 'Double cannon'], dm: 90, r: .75, rg: 230, mag: 3, res: 18, v: 220, rl: 1.8, boom: 52, cluster: 4, look: 'loi', base: ['loi'], d: ['Nổ xong bung thêm 4 quả con', 'Each blast scatters 4 more'] }
};
// gun: [fused gun, ingredient, extra coins when the ingredient was never found this run]
const FUSE = { ong: ['ong2', 'mam', 35], bap: ['bap2', 'ot', 40], ot: ['bap2', 'bap', 60], no: ['no2', 'bua', 35], sao: ['sao2', 'nhang', 35], loi: ['loi2', 'no_', 35] }, FUSE_COST = 50;
const FOES = {
  troi: { hp: 20, dm: 5, sp: 60, r: 8, from: 1, w: 5, coin: .8, fly: 1 },
  coc: { hp: 45, dm: 10, sp: 200, r: 12, from: 2, w: 3, coin: 1.6 },
  chum: { hp: 90, dm: 12, sp: 27, r: 12, from: 3, w: 2, coin: 2.6 },
  nhin: { hp: 70, dm: 12, sp: 36, r: 10, from: 4, w: 2, coin: 2.4 },
  den: { hp: 35, dm: 35, sp: 74, r: 11, from: 6, w: 2, coin: 1.6 },
  da: { hp: 130, dm: 15, sp: 46, r: 11, from: 7, w: 2, coin: 3 }, // also on every rainy night
  ran: { hp: 80, dm: 12, sp: 52, r: 10, from: 8, w: 2, coin: 2.2 }, // spits venom that stays on the ground
  cop: { hp: 110, dm: 20, sp: 62, r: 12, from: 11, w: 2, coin: 3 }, // circles, crouches, then pounces in a straight line
  trang: { hp: 95, dm: 16, sp: 36, r: 10, from: 12, w: 2, coin: 2.6 }, // falls once and gets up again unless finished on the ground
  babi: { hp: 3000, dm: 25, sp: 40, r: 24, boss: 1 },
  moc: { hp: 5200, dm: 30, sp: 0, r: 30, boss: 1 },
  chan: { hp: 13000, dm: 40, sp: 46, r: 26, boss: 1 },
  ...Object.assign({}, ...Object.values(EVENTS).map(v => v.foes)) // no `from`: they never come on an ordinary night
};
const ELITE = { from: 8, kinds: ['coc', 'chum', 'nhin', 'ran', 'cop'], hp: 4, dm: 1.3, size: 1.4 }; // one pack leader a night, it carries a charm
const RETRY = [3, 5, 6, 10, 11, 15, 16]; // nights a lost run can be picked up from
const ITEMS = {
  buala: { w: 0 }, oc: { w: 0 }, xu: { w: 0 }, xau: { w: 0 }, vang: { w: 0 }, tim: { w: 0, t: ['Tim: hồi 15 máu', 'Heart: 15 health'] },
  banhmi: { w: 5, t: ['Bánh mì: hồi 30 máu', 'Bánh mì: 30 health'] }, dua: { w: 2, t: ['Dừa tươi: hồi 60 máu', 'Coconut: 60 health'] },
  gio: { w: 4, t: ['Giỏ đạn: đầy đạn', 'Ammo basket: guns refilled'] }, no: { w: 4, t: ['Dừa nổ: thêm 1 bom', 'Coconut bomb: +1 bomb'] },
  caphe: { w: 3, t: ['Cà phê sữa đá: chạy nhanh 8 giây', 'Iced coffee: fast for 8 seconds'] }, mam: { w: 3, t: ['Mâm đồng: chặn 3 đòn', 'Brass tray: blocks 3 hits'] },
  bua: { w: 3, t: ['Bùa vàng: sát thương gấp đôi 8 giây', 'Yellow charm: double damage for 8 seconds'] }, toi: { w: 3, t: ['Tỏi: đốt quái lại gần 8 giây', 'Garlic: burns close monsters for 8 seconds'] },
  nhang: { w: 2, t: ['Lư hương: quái quanh bạn chậm 6 giây', 'Incense: nearby monsters slowed for 6 seconds'] }, keo: { w: 2, t: ['Kẹo kéo: hút hết đồ trên map', 'Pull candy: pulls in every drop'] },
  choi: { w: 2, t: ['Chổi chà: quét văng quái', 'Yard broom: monsters swept away'] }
};
const CHARMS = [
  ['dm', 'bua', ['Mạnh tay', 'Heavy hand'], ['Sát thương +15%', 'Damage +15%']], ['hp', 'tim', ['Khỏe người', 'Hearty'], ['Máu tối đa +20', 'Max health +20']],
  ['sp', 'caphe', ['Nhanh chân', 'Quick feet'], ['Tốc độ +8%', 'Speed +8%']], ['rl', 'gio', ['Nhanh tay', 'Quick hands'], ['Nạp đạn nhanh hơn 20%', 'Reload 20% faster']],
  ['mg', 'keo', ['Hút đồ', 'Magnet'], ['Tầm nhặt đồ +60%', 'Pick-up range +60%']], ['lk', 'xau', ['Có lộc', 'Fortune'], ['Tiền rớt +25%', 'Coins dropped +25%']]
];
// people to rescue, and what they do for you afterwards; those with `from` come once the first three are safe
const FOLK = {
  nuoc: { n: ['Bà bán nước', 'Drink seller'], d: ['Hồi 40 máu đầu mỗi đêm', 'Restores 40 health at the start of each night'], x: -120, y: 5 },
  ren: { n: ['Chú thợ rèn', 'Blacksmith'], d: ['Nâng súng rẻ hơn 40%', 'Gun upgrades cost 40% less'], x: -80, y: -5 },
  do: { n: ['Thầy đồ', 'Old scholar'], d: ['Được chọn 2 trong 4 lá bùa', 'Pick 2 of 4 charms'], x: 80, y: 0 },
  thuoc: { n: ['Bà lang', 'Herbalist'], d: ['Tim, bánh mì và dừa hồi thêm một nửa', 'Hearts and food restore half as much again'], x: -160, y: 14, from: 1 },
  trong: { n: ['Ông trùm trống', 'Drum master'], d: ['Trống làng dùng lại được sau 30 giây', 'The drum can be used again after 30 seconds'], x: 40, y: 10, from: 1 },
  phao: { n: ['Cô Tư làm pháo', 'Firecracker maker'], d: ['Tặng 2 dừa nổ đầu mỗi đêm', 'Gives 2 bombs at the start of each night'], x: -40, y: 10, from: 1 },
  chai: { n: ['Bác chài', 'Fisherman'], d: ['Lội nước không chậm, không mất máu', 'Water no longer slows or hurts you'], x: -110, y: 34, from: 6 },
  san: { n: ['Anh thợ săn', 'Hunter'], d: ['Vài giây một lần, bắn giúp một mũi tên xuyên', 'Fires a piercing arrow for you every few seconds'], x: 105, y: 30, from: 6 },
  be: { n: ['Bé Bi', 'Little Bi'], d: ['Tặng hũ vàng, càng về sau càng nhiều', 'Gives a pot of gold, more on later maps'] }
};
const MOODS = {
  mau: { n: ['Trăng máu', 'Blood moon'], d: ['quái đông gấp rưỡi, tiền rớt gấp đôi', 'half again as many monsters, double coins'], tint: 'rgba(170,20,45,.1)', moon: 'rgba(216,40,60,.6)' },
  suong: { n: ['Đêm sương', 'Foggy night'], d: ['chỉ thấy rõ quanh mình và lồng đèn, đồ rớt nhiều hơn', 'you see only near yourself and the lanterns, more items drop'], moon: 'rgba(160,185,190,.65)' },
  mua: { n: ['Đêm mưa', 'Rainy night'], d: ['nước dâng, ma da kéo tới đông', 'water rises and more water ghosts come'], tint: 'rgba(20,50,90,.1)', moon: 'rgba(60,110,150,.6)' }
};
function makeMoods(diff) { // night 1 and boss nights stay plain
  const m = Array(LAST_NIGHT + 1).fill(null);
  for (const nights of [[2, 3, 4], [6, 7, 8, 9], [11, 12, 13, 14]]) { const pool = shuffle(['mau', 'suong', 'mua', diff === 'kho' ? pick(['mau', 'suong', 'mua']) : null]); nights.forEach((n, i) => m[n] = pool[i]); }
  return m;
}
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// charms that change how a run plays; each can be taken twice
const WILD = [
  ['noxac', 'no', ['Pháo dây chuyền', 'Chain reaction'], ['Quái chết có 25% nổ tung, lan sang con bên cạnh', 'Slain monsters have a 25% chance to explode']],
  ['lua', 'nhang', ['Dấu chân lửa', 'Fire trail'], ['Dùng kỹ năng để lại lửa trên mặt đất', 'Your skill leaves fire on the ground']],
  ['cho', 'hero muc', ['Thú nổi giận', 'Angry pet'], ['Con vật đi theo lao vào cắn quái', 'Your companion charges and bites monsters']],
  ['lieu', 'tim', ['Liều mạng', 'Last stand'], ['Càng ít máu, bắn càng nhanh', 'The lower your health, the faster you shoot']],
  ['set', 'bua', ['Thiên lôi', 'Thunder god'], ['Vài giây một lần, sét đánh quái quanh bạn', 'Lightning strikes nearby monsters every few seconds']],
  ['hutm', 'dua', ['Hút sinh khí', 'Life drain'], ['Hạ 12 con thì hồi 5 máu', 'Every 12 kills restore 5 health']],
  ['xuyen', 'choi', ['Đạn xuyên táo', 'Piercing shots'], ['Đạn xuyên thêm 1 con', 'Shots pierce 1 more monster']],
  ['vong', 'keo', ['Pháo hoa', 'Fireworks'], ['Bắn 8 phát thì tung thêm một vòng đạn', 'Every 8th shot also fires a full ring']],
  ['bang', 'caphe', ['Đạn ướp đá', 'Iced shots'], ['Trúng đạn là quái đi chậm lại', 'Hits slow monsters down']],
  ['khien', 'mam', ['Hộ thân', 'Guardian'], ['Đầu đêm có khiên, vỡ rồi tự mọc lại', 'Start nights with a shield that grows back']]
];
// ---------- the village store: what stays between runs ----------
const META = Object.assign({ oc: 0, own: {}, perk: {}, start: '', coat: '', pet: 'muc' }, (() => { try { return JSON.parse(store.get('meta')) || {}; } catch (e) { return {}; } })());
const saveMeta = () => store.set('meta', JSON.stringify(META)), perk = k => META.perk[k] || 0, perkCost = k => 12 * (perk(k) + 1), unlocked = k => !!HEROES[k] && (!HEROES[k].price || !!META.own[k]);
const PERKS = { hp: ['tim', ['Ăn khỏe', 'Hearty meals'], ['Máu tối đa +8', 'Max health +8']], dm: ['bua', ['Luyện tay', 'Practice'], ['Sát thương +4%', 'Damage +4%']], sp: ['caphe', ['Dẻo chân', 'Light feet'], ['Tốc độ +2%', 'Speed +2%']], xu: ['xau', ['Của để dành', 'Savings'], ['Vào ván có sẵn thêm 10 xu', 'Start each run with 10 more coins']] };
const CARRY = { ot: 50, bap: 90, no: 130 }, COATS = { non: [40, ['Nón lá cho Mực', 'A hat for Mực']], choang: [60, ['Khăn choàng đỏ', 'A red cape']] }, REVIVE = 150;
const shells = n => { META.oc += n; G.earned = (G.earned || 0) + n; saveMeta(); };
const nightCount = n => 10 + 4 * (n - 1) + Math.floor((n - 1) ** 2 / 4), maxAlive = n => Math.min(30, 8 + 2 * n);

// ---------- the three maps, each 1920 x 1440 ----------
const WW = 1920, WH = 1440;
let PONDS = [], VILLAGE, SOLID = [], GROUND, MINI, MAP = null, mapDirty = false;
const inPond = (x, y, m = 0) => PONDS.some(([a, b, c, d]) => ((x - a) / (c + m)) ** 2 + ((y - b) / (d + m)) ** 2 < 1);
const RADIUS = { tre: 13, chuoi: 6, da: 24, rom: 16, gieng: 15, lu: 9, thung: 11, choi: 27, trong: 12, tram: 6, sap: 19, ...Object.assign({}, ...Object.values(EVENTS).map(v => v.radius)) };
const seededRng = s => () => ((s = s * 16807 % 2147483647) - 1) / 2147483646;
const wet = (x, y) => !!MAP.wet && MAP.wet(x, y); // open water that can be walked into, slowly
const dry = (x, y, m) => !inPond(x, y, m) && !(MAP.wet && (wet(x - m, y) || wet(x + m, y) || wet(x, y - m) || wet(x, y + m)));

const DECKS = [[700, 520, 520, 380], [160, 160, 360, 260], [780, 90, 360, 220], [1400, 160, 380, 260], [120, 620, 330, 260], [1470, 600, 340, 280], [180, 1060, 380, 260], [780, 1110, 380, 240], [1400, 1060, 380, 260],
  [930, 310, 64, 210], [930, 900, 64, 210], [450, 720, 250, 60], [1220, 720, 250, 60], [290, 420, 60, 200], [290, 880, 60, 180], [1600, 420, 60, 180], [1600, 880, 60, 180], [520, 260, 260, 56], [1140, 260, 260, 56], [560, 1180, 220, 56], [1160, 1180, 240, 56]];
const ISLES = [[960, 720, 420, 260], [330, 330, 230, 150], [1590, 330, 240, 150], [330, 1110, 240, 150], [1590, 1110, 250, 150], [960, 200, 200, 105], [960, 1270, 220, 100]];
const onLand = (x, y) => {
  const wob = 9 * Math.sin(x / 31) + 7 * Math.sin(y / 23);
  for (const [a, b, c, d] of ISLES) if (((x - a) / (c + wob)) ** 2 + ((y - b) / (d + wob)) ** 2 < 1) return true;
  for (let i = 1; i < ISLES.length; i++) { const dx = ISLES[i][0] - 960, dy = ISLES[i][1] - 720, k = clamp(((x - 960) * dx + (y - 720) * dy) / (dx * dx + dy * dy), 0, 1); if (Math.hypot(960 + dx * k - x, 720 + dy * k - y) < 33 + wob / 2) return true; }
  return false;
};
function layoutKit(seed) {
  const seeded = seededRng(seed), props = [], breakables = [], add = (p, x, y) => props.push({ p, x: Math.round(x), y: Math.round(y) });
  const cluster = (x, y, n) => { for (let i = 0; i < n; i++) breakables.push([seeded() > .5 ? 'lu' : 'thung', x + i * 23 - n * 11, y + (i % 2) * 7]); };
  return { seeded, props, breakables, add, cluster, all: (p, list) => list.forEach(q => add(p, ...q)) };
}
const MAPS = {
  dinh: {
    n: ['Sân Đình', 'Village Hall'], start: [970, 640], home: [970, 540], drum: [1086, 520], shop: [800, 700], gate: [1160, 700], red: [990, 705], ponds: [[380, 1070, 250, 150], [1560, 300, 160, 95]], slow: 1,
    build() {
      const { seeded, props, breakables, add, all, cluster } = layoutKit(4242), free = (x, y, d) => !inPond(x, y, d) && props.every(o => Math.hypot(o.x - x, o.y - y) > d);
      add('dinh', 970, 500); add('tiem', 800, 700); add('cua', 1160, 700); add('trong', 1086, 520); add('da', 620, 470); add('gieng', 730, 610);
      all('choi', [[230, 800], [420, 690], [1640, 640], [1790, 520], [770, 1240], [1170, 1260], [970, 210], [1240, 260], [1330, 1390]]);
      all('rom', [[1410, 960], [1450, 975], [1790, 1010], [1620, 1210], [1820, 1330], [1240, 640], [660, 1330]]);
      const scatter = (p, n, x0, y0, x1, y1, d) => { for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) { const x = x0 + seeded() * (x1 - x0), y = y0 + seeded() * (y1 - y0); if (Math.abs(y - 720) < 34 || Math.abs(x - 970) < 34 && y > 860 || !free(x, y, d)) continue; add(p, x, y); i++; } };
      scatter('tre', 24, 60, 90, 500, 500, 44); scatter('tram', 16, 1320, 120, 1870, 480, 48); scatter('chuoi', 9, 80, 780, 700, 1390, 60); scatter('chuoi', 7, 560, 90, 1300, 420, 60);
      scatter('da', 3, 1200, 780, 1320, 1380, 90); scatter('chuoi', 5, 1280, 560, 1880, 860, 60);
      [[820, 560, 3], [1130, 570, 2], [780, 800, 3], [1160, 810, 3], [970, 1110, 3], [860, 1170, 2], [1080, 1180, 3], [230, 850, 2], [430, 740, 2], [1640, 690, 3], [1780, 570, 2], [970, 260, 2], [1240, 310, 2], [200, 560, 3], [560, 300, 2], [1400, 480, 3], [1720, 440, 2], [1560, 1090, 2], [1330, 1310, 2], [700, 1010, 2], [120, 1330, 3], [520, 1330, 2]].forEach(c => cluster(...c));
      const lamps = [[862, 510], [916, 504], [1024, 504], [1070, 512], [740, 740], [1200, 740], [270, 800], [460, 690], [1600, 640], [810, 1240], [1130, 1260], [970, 960], [560, 740], [1400, 740], [1010, 210], [1750, 520]];
      return { props, breakables, lamps };
    }
  },
  cho: {
    n: ['Chợ Nổi', 'Floating Market'], start: [962, 790], home: [962, 575], drum: [1165, 590], shop: [800, 690], gate: [1112, 690], red: [957, 700], boss: [962, 650], ponds: [], slow: .5, fall: 10,
    wet: (x, y) => !DECKS.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h),
    build() {
      const { props, breakables, add, all, cluster } = layoutKit(77);
      add('trong', 1165, 590); add('tiem', 800, 690); add('cua', 1112, 690); all('choi', [[240, 250], [440, 235], [1070, 180], [1500, 250], [1700, 245], [180, 715], [1755, 715], [250, 1150], [470, 1295], [850, 1200], [1490, 1150], [1700, 1295]]);
      all('sap', [[775, 860], [870, 868], [1060, 868], [1155, 860], [400, 850], [1530, 855], [1090, 1320], [840, 285]]);
      all('ghe', [[600, 440], [1330, 480], [620, 1010], [1310, 1020], [70, 520], [1850, 530], [80, 980], [1840, 980], [660, 90], [1270, 90], [660, 1370], [1280, 1390]]);
      [[735, 800, 1], [1186, 778, 2], [760, 560, 2], [1010, 540, 2], [220, 380, 3], [470, 370, 2], [820, 140, 3], [1090, 290, 2], [1450, 390, 3], [1720, 380, 2], [170, 840, 3], [400, 660, 3], [1520, 660, 3], [1770, 850, 3], [220, 1290, 3], [510, 1100, 2], [830, 1320, 3], [1110, 1140, 2], [1450, 1290, 3], [1740, 1100, 3]].forEach(c => cluster(...c));
      const lamps = [[722, 712], [1200, 712], [922, 532], [1004, 532], [922, 892], [1004, 892], [282, 440], [360, 612], [282, 1052], [1592, 440], [1670, 592], [1592, 1052], [510, 250], [790, 330], [1130, 330], [1410, 250], [550, 1170], [790, 1170], [1150, 1170], [1410, 1170]];
      return { props, breakables, lamps };
    }
  },
  tram: {
    n: ['Rừng Tràm', 'Cajuput Forest'], start: [960, 740], home: [960, 620], drum: [1110, 620], shop: [810, 745], gate: [1112, 745], red: [961, 750], ponds: [], slow: .55, fogs: true, wet: (x, y) => !onLand(x, y),
    build() {
      const { seeded, props, breakables, add, all, cluster } = layoutKit(1505);
      add('trong', 1110, 620); add('tiem', 810, 745); add('cua', 1112, 745); all('choi', [[960, 540], [280, 290], [1650, 290], [270, 1080], [1650, 1080], [900, 180]]); all('da', [[690, 690], [1250, 800]]); all('rom', [[400, 1180], [1520, 1190], [1040, 1300], [800, 860]]); all('chuoi', [[420, 380], [1480, 390], [1100, 230], [820, 1290]]);
      for (let i = 0, t = 0; i < 70 && t < 3000; t++) { const x = 40 + seeded() * (WW - 80), y = 90 + seeded() * (WH - 110); if (Math.hypot(x - 960, y - 700) < 210 || Math.hypot(x - 810, y - 725) < 110 || !props.every(o => Math.hypot(o.x - x, o.y - y) > 62)) continue; let near = false; for (let k = 1; k < ISLES.length; k++) { const dx = ISLES[k][0] - 960, dy = ISLES[k][1] - 720, u = clamp(((x - 960) * dx + (y - 720) * dy) / (dx * dx + dy * dy), 0, 1); if (Math.hypot(960 + dx * u - x, 720 + dy * u - y) < 46) near = true; } if (near) continue; add('tram', x, y); i++; }
      [[840, 600, 3], [1080, 860, 3], [640, 780, 2], [1290, 700, 2], [960, 900, 2], [230, 350, 3], [420, 270, 2], [1500, 290, 3], [1720, 370, 2], [220, 1160, 3], [420, 1080, 2], [1500, 1080, 3], [1730, 1150, 2], [1010, 160, 3], [860, 240, 2], [900, 1290, 3], [1080, 1250, 2]].forEach(c => cluster(...c));
      const lamps = [[850, 560], [1070, 560], [620, 600], [1300, 600], [620, 860], [1300, 860], [500, 420], [1420, 420], [500, 1000], [1420, 1000], [330, 240], [1590, 240], [330, 1040], [1590, 1040], [1010, 280], [1010, 1190], [960, 420], [1010, 1020]];
      return { props, breakables, lamps };
    }
  },
  ...Object.fromEntries(Object.entries(EVENTS).map(([k, v]) => [k, v.map]))
};
function paintGround() {
  const c = A.canvas(WW, WH), g = c.getContext('2d'), im = g.createImageData(WW, WH), px = new Uint32Array(im.data.buffer);
  const col = h => { const v = parseInt(h.slice(1), 16); return (255 << 24 | (v & 255) << 16 | (v >> 8 & 255) << 8 | v >> 16) >>> 0; };
  const [gr, gr2, gr3, gr4, wa, wa2, bank, di, di2, di3, mo, b1, b2, b3, ri, ri2, ri3, dy, du, du2, mud, mud2, mud3, edge, deep, moss] = ['#3f8a63', '#357a5a', '#4e9a69', '#6bb072', '#2b7c96', '#5fb6bd', '#2a6a55', '#a37a5c', '#94694f', '#b78e6b', '#a0674f', '#c98863', '#d79a70', '#b87556', '#7fae45', '#a9cf55', '#4d8c5e', '#8a6a4c', '#7ba83f', '#a9cf55', '#8f6b56', '#7c5a4b', '#a37d62', '#5b4240', '#2a6673', '#5f8a4c'].map(col);
  const h = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const village = (x, y) => {
    const n = h(x >> 1, y), wob = 5 * Math.sin(x / 23) + 4 * Math.sin(y / 17);
    let v = n < .035 ? gr2 : n > .975 ? gr3 : n > .97 ? gr4 : gr;
    if (Math.sin(x / 90 + 2 * Math.sin(y / 70)) + Math.sin(y / 55) > 1.35 && v === gr) v = gr3;
    const path = Math.abs(y - 720 + wob) < 21 || Math.abs(x - 970 + wob) < 21 && y > 840 || Math.abs(x - 560 + wob) < 16 && y < 720 || Math.abs(x - 1400 + wob) < 16 && y < 720 || ((x - 970) / 215) ** 2 + ((y - 1165) / 95) ** 2 < 1 + wob / 90;
    if (path) v = n < .06 ? di2 : n > .95 ? di3 : di;
    if (x > 1480 && x < 1880 && y > 900 && y < 1370) { const u = (x - 1480) % 134, w = (y - 900) % 118; v = u < 9 || w < 9 ? (n < .1 ? di2 : dy) : w % 9 < 4 && (x + (w / 9 | 0) * 3) % 7 < 3 ? (n > .5 ? ri2 : ri) : ri3; }
    if (x > 700 + wob && x < 1240 + wob && y > 490 && y < 860 + wob) { const row = y / 6 | 0, sx = x + row % 2 * 6, k = ((sx / 12 | 0) * 7 + row * 13) % 9; v = y % 6 === 0 || sx % 12 === 0 ? mo : k === 0 ? b2 : k === 4 ? b3 : b1; }
    return inPond(x, y, 12) ? inPond(x, y) ? (h(x >> 3, y) > .965 ? wa2 : wa) : bank : v;
  };
  const river = (x, y) => h(x >> 3, y) > .97 ? wa2 : wa;
  const swamp = (x, y) => {
    const n = h(x >> 1, y); if (onLand(x, y)) return !onLand(x, y + 5) ? edge : Math.sin(x / 41 + 2 * Math.sin(y / 33)) + Math.sin(y / 27 - x / 70) > 1.05 + n * .5 ? (n < .1 ? gr3 : n > .85 ? gr2 : moss) : n < .05 ? mud2 : n > .955 ? mud3 : mud;
    return Math.sin(x / 37 + 2 * Math.sin(y / 29)) + Math.sin(y / 21 + x / 90) > 1.25 ? deep : n > .95 ? du2 : du;
  };
  const f = { dinh: village, cho: river, tram: swamp }[MAP.id] || MAP.paint(h, col);
  for (let y = 0, i = 0; y < WH; y++) for (let x = 0; x < WW; x++, i++) px[i] = f(x, y);
  g.putImageData(im, 0, 0);
  const lilies = { dinh: [[230, 1050], [300, 1150], [420, 1130], [520, 1030], [350, 980], [460, 1180], [1480, 290], [1610, 350], [1580, 240]], cho: [[570, 580], [640, 860], [1290, 600], [1380, 900], [860, 420], [1080, 430], [840, 1020], [1060, 1010], [60, 260], [1850, 300], [70, 1200], [1840, 1180], [420, 500], [1500, 500], [450, 960], [1470, 970]], tram: [[620, 320], [1290, 330], [560, 1120], [1330, 1130], [150, 620], [1760, 640], [180, 860], [1730, 860], [660, 180], [1270, 160]] }[MAP.id] || [];
  if (MAP.id === 'cho') { const q = seededRng(31), R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    for (const [x, y, w, h] of DECKS) R(x + 4, y + h, w - 4, 9, '#164a60');
    for (const [x, y, w, h] of DECKS) { const side = h > w && w < 70; R(x, y, w, h, '#96664d'); if (side) for (let k = y; k < y + h; k += 8) { R(x, k, w, 1, '#5b3831'); if (q() > .5) R(x + q() * w * .8, k + 3, 7, 1, '#b98157'); } else for (let k = x; k < x + w; k += 8) { R(k, y, 1, h, '#5b3831'); for (let j = 0; j < h / 40; j++) if (q() > .4) R(k + 2, y + q() * h, 3, 1, q() > .5 ? '#b98157' : '#7d5241'); } }
    for (const [x, y, w, h] of DECKS) { if (w > 70 && h > 70) { R(x, y, w, 2, '#c99a6c'); R(x, y + h - 3, w, 3, '#5b3831'); for (let k = x + 4; k < x + w; k += 60) R(k, y + h, 5, 12, '#5b3831'); } }
    for (const [x, y, w, h] of DECKS.slice(9)) if (h > w) R(x, y - 4, w, 8, '#8c5a43'); else R(x - 4, y, 8, h, '#8c5a43');
  }
  for (const [x, y] of lilies) g.drawImage(A.prop('sen'), x, y);
  if (MAP.id === 'dinh') { g.drawImage(A.prop('ghe'), 320, 1040); g.drawImage(A.prop('ghe'), 1500, 300); }
  g.fillStyle = 'rgba(24,38,92,.2)'; g.fillRect(0, 0, WW, WH); return c;
}
function loadMap(id) {
  if (MAP?.id === id && !mapDirty) return; const same = MAP?.id === id; MAP = MAPS[id]; MAP.id = id; PONDS = MAP.ponds; mapDirty = false;
  VILLAGE = MAP.build(); VILLAGE.props.sort((a, b) => a.y - b.y); solids();
  if (!same) { GROUND = paintGround(); MINI = A.canvas(72, 54); const q = MINI.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(GROUND, 0, 0, 72, 54); }
}
function solids() { SOLID = VILLAGE.props.flatMap(o => o.p === 'dinh' ? Array.from({ length: 9 }, (_, i) => ({ x: o.x - 80 + i * 20, y: o.y - 14, r: 15 })) : o.p === 'tiem' ? Array.from({ length: 8 }, (_, i) => ({ x: o.x - 49 + i * 14, y: o.y - 14, r: 14 })) : o.p === 'cua' ? gateBody(o) : RADIUS[o.p] ? [{ x: o.x, y: o.y - 5, r: RADIUS[o.p], o }] : []); }

// ---------- path finding: distance to the hero over a 16 px grid ----------
const CELL = 16, GW = WW / CELL, GH = WH / CELL, COST = new Uint8Array(GW * GH);
let FIELD = null;
let BASE = null, baseKey = '';
function gridCosts() { // 0 blocked, 1 ground, more for water; the water part only changes with the map or a flood
  G.gridOld = 0; const key = MAP.id + G.flood;
  if (key !== baseKey) { baseKey = key; BASE = new Uint8Array(GW * GH); for (let i = 0; i < BASE.length; i++) { const x = i % GW * CELL + 8, y = (i / GW | 0) * CELL + 8; BASE[i] = inPond(x, y, G.flood + 4) ? 0 : wet(x, y) ? 5 : 1; } }
  COST.set(BASE);
  for (const s of [...SOLID, ...G.boxes]) { const r = s.r + 7, k1 = Math.min(GW - 1, (s.x + r) / CELL | 0), j1 = Math.min(GH - 1, (s.y + r) / CELL | 0); for (let j = Math.max(0, (s.y - r) / CELL | 0); j <= j1; j++) for (let k = Math.max(0, (s.x - r) / CELL | 0); k <= k1; k++) if (Math.hypot(k * CELL + 8 - s.x, j * CELL + 8 - s.y) < r) COST[j * GW + k] = 0; }
}
function fieldTo(x, y) {
  const d = new Uint16Array(GW * GH).fill(65535), s = clamp(y / CELL | 0, 0, GH - 1) * GW + clamp(x / CELL | 0, 0, GW - 1), bk = [[s]]; d[s] = 0;
  for (let c = 0; c < bk.length; c++) for (const i of bk[c] || []) { if (d[i] !== c) continue; const k = i % GW; for (const n of [k ? i - 1 : -1, k < GW - 1 ? i + 1 : -1, i - GW, i + GW]) { if (n < 0 || n >= d.length || !COST[n]) continue; const q = c + COST[n]; if (q < d[n]) { d[n] = q; (bk[q] ||= []).push(n); } } }
  return d;
}
function along(field, x, y) { // unit vector one step down the field, or null
  const k = x / CELL | 0, j = y / CELL | 0; let best = field[j * GW + k] ?? 65535, to = null;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const m = k + a, n = j + b; if (!a && !b || m < 0 || n < 0 || m >= GW || n >= GH) continue; if (a && b && (!COST[j * GW + m] || !COST[n * GW + k])) continue; const v = field[n * GW + m]; if (v < best) { best = v; to = [m, n]; } }
  if (!to) return null; const dx = to[0] * CELL + 8 - x, dy = to[1] * CELL + 8 - y, q = Math.hypot(dx, dy) || 1; return [dx / q, dy / q];
}
const wetLine = (a, b) => { if (!MAP.wet || wet(a.x, a.y)) return false; const n = Math.ceil(dist(a, b) / 14); for (let i = 1; i < n; i++) if (wet(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n)) return true; return false; };
const GLOW = {};
const glowSprite = (r, c) => GLOW[r + c] || (GLOW[r + c] = (() => { const s = A.canvas(r * 2, r * 2); A.glow(s.getContext('2d'), r, r, r, c, .42); return s; })());

// ---------- sound ----------
let SND = null, vol = { m: +(store.get('vm') ?? 7), s: +(store.get('vs') ?? 8), off: store.get('mute') === '1' };
const applyVolume = () => SND?.volume(vol.off ? 0 : vol.m / 10, vol.off ? 0 : vol.s / 10);
function wakeSound() { try { if (!SND) { SND = makeSound(new (window.AudioContext || window.webkitAudioContext)()); applyVolume(); } if (SND.ac.state !== 'running') SND.ac.resume(); } catch (e) {} }
function sfx(name, x, y, v = 1) { // with a position, the sound is panned and fades with distance
  if (!SND || vol.off || SND.ac.state !== 'running') return; let pan = 0;
  if (x != null && G) { const dx = x - G.p.x, d = Math.hypot(dx, y - G.p.y); pan = dx / 260; v *= clamp(1.15 - d / 420, 0, 1); }
  SND.play(name, { pan, vol: v });
}
function soundFrame() { // chooses music and background noise for what is on screen
  if (!SND || SND.ac.state !== 'running') return; const live = G && !G.shop?.in && (mode === 'play' || mode === 'cross' || mode === 'door' || mode === 'pause' || mode === 'talk'), boss = live && G.boss && !G.boss.dead, near = live ? G.foes.filter(e => !e.guard && dist(e, G.p) < 260).length : 0;
  SND.scene({ track: !live ? 'menu' : boss ? 'boss' : MAP.id, heat: G?.over ? 0 : Math.min(1, near / 10), bugs: live && G.mood !== 'mua' && !boss && !MAP.snow && MAP.id,
    amb: !live ? [] : [G.mood === 'mua' && !G.over && 'rain', (G.mood === 'suong' || MAP.fogs || MAP.snow) && !G.over && 'fog', MAP.id === 'cho' && 'water'].filter(Boolean) });
  SND.duck(mode === 'pause' || mode === 'talk');
}

// ---------- state ----------
let G = null, mode = 'menu', heroId = unlocked(store.get('hero')) ? store.get('hero') : 'ti', diffId = DIFF[store.get('diff')] ? store.get('diff') : 'thuong';
const cv = $('view'), g = cv.getContext('2d');
let W = 480, H = 270, S = 2; // view size in game pixels, and screen scale
const cam = { x: 0, y: 0 }, mouse = { x: 0, y: 0, down: false }, keys = {}, sticks = { l: null, r: null };

function newRun(id, saved) {
  const h = HEROES[id];
  const diff = DIFF[saved?.diff] ? saved.diff : diffId;
  G = { hero: id, diff, night: saved?.night || 1, coins: saved ? saved.coins || 0 : perk('xu') * 10, up: saved?.up || { dm: 0, hp: 0, sp: 0, rl: 0, mg: 0, lk: 0 }, kills: saved?.kills || 0, t: 0,
    bag: saved?.bag || {}, saved: saved?.saved || {}, moods: saved?.story ? storyMoods() : saved?.moods?.length > LAST_NIGHT ? saved.moods : makeMoods(diff), cp: saved?.cp || null, paid: saved?.paid || 0, earned: saved?.earned || 0, revived: saved?.revived || 0, maxCombo: saved?.maxCombo || 0, endless: saved?.endless || 0, k0: saved?.k0 || 0, goalsDone: saved?.goalsDone || 0, pastGoals: saved?.pastGoals || [], nextGoal: saved?.nextGoal || null, path: saved?.path || null, story: saved?.story || 0, event: saved?.event ? newEvent() : null, heard: saved?.heard || 0, spots: [], cast: [],
    guns: saved?.guns?.map(unpackGun) || ['ong', ...(META.start && META.own['gun_' + META.start] ? [META.start] : [])].map(id => newGun(id)), stash: (saved?.stash || []).map(unpackGun), cur: 0, blades: loadBlades(saved?.blades), hand: 0, bombs: saved?.bombs ?? 2,
    p: { x: 970, y: 640, hp: saved?.hp || h.hp + perk('hp') * 8 + petBuff().hp, inv: 0, roll: 0, cd: 0, aim: 0, walk: 0, fire: 0, reload: 0, shield: 0, buff: {} }, dog: { x: 940, y: 650, walk: 0 } };
  G.p.hp = Math.min(G.p.hp, maxHp()); G.hand = G.blades[saved?.hand] ? saved.hand : 0; if (FOLK[id]) G.saved[id] = 1; // a playable villager brings their own help
  startNight(); openVeil(G.p.x, G.p.y - 12);
}
const lv = k => G.up[k] || 0, guards = () => lv('khien') + (pet() === 'rua' ? 1 : 0), maxHp = () => HEROES[G.hero].hp + G.up.hp * 20 + perk('hp') * 8 + petBuff().hp;
// what a saved run needs; written at the start of every night
const saveData = () => ({ hero: G.hero, diff: G.diff, night: G.night, coins: G.coins, up: { ...G.up }, kills: G.kills, bombs: G.bombs, hp: G.p.hp, bag: { ...G.bag }, saved: { ...G.saved }, moods: G.moods, paid: G.paid, earned: G.earned, revived: G.revived, maxCombo: G.maxCombo, endless: G.endless, k0: G.k0, goalsDone: G.goalsDone, pastGoals: G.pastGoals, nextGoal: G.nextGoal, path: G.path, story: G.story, guns: G.guns.map(packGun), stash: G.stash.map(packGun), blades: G.blades.map(packGun), hand: G.hand });
const runKey = () => G.story ? 'story' : 'run';
const loadRun = (key = 'run') => { try { const d = JSON.parse(store.get(key)); return d && unlocked(d.hero) && d.night >= 1 && (d.night <= LAST_NIGHT || d.endless) ? d : null; } catch (e) { return null; } };
function startNight() {
  leaveShop();
  if (G.path?.n !== G.night) G.path = null; G.rush = 0; G.packAt = 0;
  const id = landOf(G.night); loadMap(id); planNight(G.night); if (G.story) storyHero(); if (!G.event) setGoal();
  if (G.map !== id) { G.map = id; [G.p.x, G.p.y] = MAP.start; G.dog.x = G.p.x - 26; G.dog.y = G.p.y + 8; } if (CROSS.on) atGate(28); shutGate(); // whoever walked through the gate comes out of the one on the other side
  if (!G.event && (G.story || RETRY.includes(G.night)) && G.cp?.night !== G.night) G.cp = { ...saveData(), hp: maxHp() };
  if (!G.event) store.set(runKey(), JSON.stringify({ ...saveData(), cp: G.cp })); // an event is played in one go
  Object.assign(G, { foes: [], shots: [], bad: [], drops: [], fx: [], nums: [], beams: [], warn: [], waves: [], pools: [], boss: null, bossDue: 0, nt: 0, gone: [], fires: [], puffs: [], booms: [], scorch: [], ults: [], falls: [], cuts: [], flares: [], byBlade: 0, combo: 0, comboT: 0, boltT: 3, guardT: 0, petT: 4, reborn: 0, slowmo: 0, freeze: 0, flash: 0, spawnT: 1.5, left: G.event ? 0 : Math.round(crowd(G.night) * D().n), over: 0, shake: 0, drum: 1, day: 0 });
  if (bossOf(G.night)) G.bossDue = 1;
  G.drumT = 0; G.arrowT = 2; G.les = G.night === 1 && !store.get('taught') ? { i: 0, t: 0, walk: 0 } : null; if (G.saved.phao) G.bombs += 2;
  G.boxes = VILLAGE.breakables.map(([p, x, y]) => ({ p, x, y, r: RADIUS[p], hp: 20 }));
  for (const o of [...G.guns, ...G.stash]) { refill(o); o.ult = 0; }
  G.mood = !G.event && G.moods[G.night] || null; G.flood = G.mood === 'mua' ? 36 : 0; G.gridOld = 1; FIELD = null; G.pathT = 0; G.p.wet = false; if (G.mood === 'mau') G.left = Math.round(G.left * 1.5);
  G.elites = G.night >= ELITE.from && !bossOf(G.night) ? Array.from({ length: leaders(G.night) }, (_, i, n = leaders(G.night)) => Math.round(G.left * (n > 1 ? .85 - .7 * (i + rand(.2, .8)) / n : rand(.4, .7)))) : []; G.gunAt = G.night > 1 && G.night < ELITE.from && !bossOf(G.night) ? Math.round(G.left * rand(.35, .7)) : -1; // one monster carries a ranked gun
  G.ev = null; G.evT = 6; G.evDone = !!G.event || !!bossOf(G.night) || !!G.story && !tale().who; G.p.slow = 0;
  G.p.reload = 0; G.p.swing = null; G.p.buff = {}; if (G.saved.nuoc) heal(40); if (guards()) G.p.shield = Math.max(G.p.shield, guards() + (lv('khien') ? 1 : 0));
  for (let i = 0; i < 5; i++) { const q = freeSpot(300); drop(rollItem(), q.x, q.y, true); } scatterGoal(); planShrine(); if (early(G.night).pack) G.packAt = Math.round(G.left / 2); // rewards for exploring
  mode = 'play'; follow(1); closePanel(); sfx('vao_dem'); if (G.event) return eventBegin(); const opening = T(['Đêm ', 'Night ']) + G.night + (G.night % 5 === 1 ? ', ' + T(MAP.n) : '') + (bossOf(G.night) ? ': ' + T(BOSS_NAME[bossOf(G.night)]) + T([' tới', ' is coming']) : G.mood ? `. ${T(MOODS[G.mood].n)}: ${T(MOODS[G.mood].d)}` : ''); G.story ? storyNight(opening) : afterCross(() => toast(opening, 3200));
}
function freeSpot(min) {
  for (let i = 0; i < 200; i++) { const q = { x: rand(40, WW - 40), y: rand(60, WH - 40) }; if (dist(q, G.p) > min && (PONDS.length ? !inPond(q.x, q.y, 56) : dry(q.x, q.y, 24)) && SOLID.every(s => dist(s, q) > s.r + 16)) return q; }
  return { x: MAP.start[0], y: MAP.start[1] };
}

// ---------- drops ----------
const WEIGHT = Object.entries(ITEMS).flatMap(([k, v]) => Array(v.w).fill(k));
const rollItem = () => pick(WEIGHT);
function drop(id, x, y, stay = false, fast = 1) { const a = rand(0, TAU), v = stay ? 0 : rand(25, 70) * fast; G.drops.push({ id, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, stay }); }
function dropCoins(n, x, y) { n = Math.floor(n * (G.mood === 'mau' ? 2 : 1) * (1 + G.up.lk * .25) + Math.random()); while (n > 0) { const [id, v] = n >= 20 ? ['vang', 20] : n >= 5 ? ['xau', 5] : ['xu', 1]; drop(id, x, y); n -= v; } }
function loot(x, y, coin) {
  dropCoins(coin * rand(.5, 1.4), x, y);
  const hurt = G.p.hp < maxHp() * .4;
  if (Math.random() < (hurt ? .22 : .1)) drop('tim', x, y);
  if (Math.random() < (G.mood === 'suong' ? .16 : .07)) drop(rollItem(), x, y);
}
function heal(n) { G.p.hp = Math.min(maxHp(), G.p.hp + n); num('+' + n, G.p.x, G.p.y - 34, '#8fe07a'); }
const cure = n => heal(Math.round(n * (G.saved.thuoc ? 1.5 : 1))); // food and hearts
function gainCharm(k) { G.up[k] = lv(k) + 1; if (k === 'hp') G.p.hp += 20; }
const COIN = { xu: 1, xau: 5, vang: 20 };
function take(d) {
  if (G.event && d.id === eventOn().item) return eventTake(); if (d.gun) return takeGun(d.gun); if (d.pet) return takePet(d.pet); const p = G.p, b = p.buff, c = COIN[d.id];
  if (d.id === 'oc') { shells(1); num('+1', p.x, p.y - 34, '#ffa3b5'); burst(d.x, d.y - 8, ['#ffa3b5', '#fffaea'], 12, 90); sfx('nhat'); return goalUp('oc'); }
  if (c) { G.coins += c; num('+' + c, p.x, p.y - 34, '#ffe07a'); sfx('xu'); return; }
  if (d.id === 'buala') { const q = pick([...WILD.filter(o => lv(o[0]) < 2), ...CHARMS]); gainCharm(q[0]); ring(p.x, p.y - 10, 60, '#ffa3b5'); sfx('ghep'); return toast(T(['Được bùa: ', 'Charm found: ']) + T(q[2]) + '. ' + T(q[3]), 3200); }
  G.bag[d.id === 'no' ? 'no_' : d.id] = 1; if (d.id === 'tim') cure(15); if (d.id === 'banhmi') cure(30); if (d.id === 'dua') cure(60);
  if (d.id === 'gio') G.guns.forEach(refill);
  if (d.id === 'no') G.bombs++; if (d.id === 'mam') p.shield = Math.max(3, p.shield);
  if (d.id === 'caphe' || d.id === 'bua' || d.id === 'toi') b[d.id] = 8; if (d.id === 'nhang') b.nhang = 6;
  if (d.id === 'keo') for (const o of G.drops) o.pull = 1;
  if (d.id === 'choi') { sweep(110, 330, 20); ring(p.x, p.y, 110, '#fbe3a0'); }
  if (d.id !== 'tim') toast(T(ITEMS[d.id].t)); sfx(['tim', 'banhmi', 'dua'].includes(d.id) ? 'hoi' : 'nhat');
}

// ---------- effects ----------
const num = (s, x, y, c = '#fffaea', k = 1) => G.nums.push({ s, x, y, c, k, t: 0 });
const burst = (x, y, c, n = 8, v = 90) => { for (let i = 0; i < n; i++) { const a = rand(0, TAU), q = rand(.3, 1) * v; G.fx.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 20, c: pick(c), t: 0, l: rand(.25, .55) }); } };
const ring = (x, y, r, c) => G.beams.push({ ring: r, x, y, c, t: 0, l: .3 });
function sweep(r, force, dm, stun = 0) { for (const e of [...G.foes]) { const d = dist(e, G.p); if (d < r + e.r) { const k = FOES[e.k].boss ? .2 : 1; e.kx += (e.x - G.p.x) / (d || 1) * force * k; e.ky += (e.y - G.p.y) / (d || 1) * force * k; if (stun) e.stun = FOES[e.k].boss ? .7 : stun; if (dm) hurtFoe(e, dm); } } }
// fire and smoke are round pixel puffs: fire cools from white to red while it shrinks, smoke grows and thins out
const HOT = ['#fffaea', '#ffe07a', '#f2ae3d', '#e8743b', '#d8434f', '#7d2f3a'];
const puff = (x, y, k, r, l, vx = 0, vy = 0, c = '#8d93a0') => { if (G.puffs.length < 220) G.puffs.push({ x, y, k, r, l, vx, vy, c, t: 0 }); };
const chips = (x, y, c, n, v, z = 3) => { for (let i = 0; i < n; i++) { const a = rand(0, TAU), q = rand(.4, 1) * v; G.fx.push({ x, y, vx: Math.cos(a) * q, vy: -rand(50, 130), c: pick(c), t: 0, l: rand(.6, 1.1), z, floor: y + Math.sin(a) * q * .25 + 4 }); } }; // solid bits that land and bounce
function blast(x, y, r) { // only the look of an explosion
  const wetHere = PONDS.length ? inPond(x, y) : wet(x, y), k = r / 55; G.booms.push({ x, y, r, t: 0, l: .4 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + rand(-.2, .2), v = rand(40, 125) * k; puff(x + Math.cos(a) * r * .2, y + Math.sin(a) * r * .15, 'fire', rand(6, 12) * k, rand(.28, .55), Math.cos(a) * v, Math.sin(a) * v * .75 - 22); }
  for (let i = 0; i < 8; i++) { const a = rand(0, TAU); puff(x + Math.cos(a) * r * .45, y + Math.sin(a) * r * .3, 'smoke', rand(7, 12) * k, rand(.8, 1.5), Math.cos(a) * 16, -rand(14, 34), pick(wetHere ? ['#cfe4e6', '#a9ccd2'] : ['#8d93a0', '#6b7080', '#555a6b'])); }
  burst(x, y, HOT.slice(0, 4), 18, 230 * k); chips(x, y, ['#5b3831', '#8c5a43', '#fffaea'], Math.round(9 * k), 120 * k);
  if (wetHere) { burst(x, y, ['#7fd0d2', '#c8f0ee', '#2f86a0'], 22, 170 * k); sfx('tom', x, y, .8); } else { G.scorch.push({ x, y, r: r * .6, t: 12 }); if (G.scorch.length > 24) G.scorch.shift(); }
}
function explode(x, y, r, dm, own) {
  blast(x, y, r); G.shake = Math.max(G.shake, r < 45 ? 3 : 7); if (own && r > 45 && !calm) G.freeze = Math.max(G.freeze, .035); if (own) PAD.rumble(.5, .3, 140); sfx(r < 45 ? 'no_nho' : 'no_to', x, y, r < 40 ? .7 : 1);
  const before = G.felled || 0; for (const e of [...G.foes]) if (Math.hypot(e.x - x, e.y - 8 - y) < r + e.r) hurtFoe(e, dm); goalUp('no', (G.felled || 0) - before, true);
  for (const b of [...G.boxes]) if (Math.hypot(b.x - x, b.y - y) < r + b.r) smash(b);
  if (own && Math.hypot(G.p.x - x, G.p.y - y) < r) { const d = Math.hypot(G.p.x - x, G.p.y - y) || 1; G.p.kx = (G.p.x - x) / d * 260; G.p.ky = (G.p.y - y) / d * 260; }
}
function smash(b) {
  const i = G.boxes.indexOf(b); if (i < 0) return; G.boxes.splice(i, 1); G.gridOld = 1; goalUp('chum');
  burst(b.x, b.y - 8, b.p === 'lu' ? ['#b4624a', '#dd8f66', '#7d3f36'] : ['#8c5a43', '#b98157', '#5b3831'], 12); sfx(b.p === 'lu' ? 'vo' : 'go', b.x, b.y);
  const q = Math.random(); if (q < .55) dropCoins(rand(2, 5), b.x, b.y); else if (q < .78) drop('tim', b.x, b.y); else drop(rollItem(), b.x, b.y);
}
function hurtFoe(e, dm) {
  if (e.dead || e.sub > 0) return; if (e.k === 'moc') dm *= e.open > 0 ? 1.6 : .35; if (G.p.buff.bua > 0) dm *= 2; dm *= (1 + G.up.dm * .15) * (1 + perk('dm') * .04) * (1 + petBuff().dm); const crit = dm >= 7 && Math.random() < .1; if (crit) dm *= 2;
  if (crit) sfx('chi_mang', e.x, e.y, .7); e.hp -= dm; if (G.story) relayFloor(e); e.hit = .1; num(Math.max(1, Math.round(dm)), e.x + rand(-6, 6), e.y - e.r * 2 - 8, crit ? '#ffe07a' : '#fffaea', crit ? 2 : 1);
  if (e.hp > 0) return sfx('trung', e.x, e.y, .6);
  if (e.k === 'trang' && !e.risen) { e.risen = 1; e.down = 2.4; e.hp = e.max * .3; e.burn = 0; burst(e.x, e.y - 6, ['#b9d6d2', '#4a546b'], 10); return sfx('trang', e.x, e.y, .7); }
  e.dead = 1; G.foes.splice(G.foes.indexOf(e), 1); G.kills++; const f = FOES[e.k]; G.felled = (G.felled || 0) + 1;
  burst(e.x, e.y - 10, { troi: ['#8fe0d2', '#e2fff0'], coc: ['#7b4a92', '#f0688d'], chum: ['#b4624a', '#8fe0d2'], nhin: ['#e3bd6c', '#26878a'], da: ['#2f86a0', '#8fe0d2'], den: ['#ffe07a', '#d8434f'], ran: ['#36875a', '#cfe573', '#93bf47'], cop: ['#f2ae3d', '#fffaea', '#2d3548'], trang: ['#b9d6d2', '#7b4a92', '#4a546b'], moc: ['#8c5a43', '#36875a', '#93bf47', '#f0688d'], chan: ['#36875a', '#f2ae3d', '#fffaea'], babi: ['#7b4a92', '#e3bd6c', '#fffaea'] }[e.k] || ['#fffaea', '#cfe2f2', '#d8434f'], f.boss ? 60 : 12); sfx(f.boss ? 'boss_chet' : e.k, e.x, e.y, .8); felled(e, f);
  if (e.k === 'den') { explode(e.x, e.y - 6, 48, 60, false); if (dist(e, G.p) < 48) hurtHero(f.dm, e.x, e.y); }
  if (e.gun) { dropGun(e.x + (e.elite ? 26 : 0), e.y, e.gun); bladeDrop(e); petDrop(e); }
  if (e.elite) { drop('buala', e.x, e.y, true); G.shake = 6; G.slowmo = .35; toast(T(['Hạ được quái đầu đàn! Nhặt lá bùa và khẩu súng', 'Pack leader down! Grab its charm and its gun'])); }
  if (e.k === 'chum') for (const s of [-9, 9]) spawnFoe('troi', e.x + s, e.y);
  if (f.boss) { for (let i = 0; i < 3; i++) drop('vang', e.x, e.y); for (let i = 0; i < 4; i++) drop(rollItem(), e.x, e.y); for (let i = 0; i < 24; i++) drop('xu', e.x, e.y, false, rand(2, 6)); G.shake = 12; G.slowmo = 1.1; G.flash = calm ? 0 : .3; } else if (!e.extra) loot(e.x, e.y, f.coin); else if (Math.random() < .4) drop('xu', e.x, e.y); if (G.event) eventKill(e);
}
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, STEPS = [10, 25, 50, 80, 120, 170, 230, 300];
function felled(e, f) { // everything a kill sets off: the body flies, the streak grows, charms trigger
  const p = G.p, d = dist(e, p) || 1; if (G.gone.length < 40) G.gone.push({ c: white(A.foe(e.k), e.k + 0), x: e.x, y: e.y, vx: (e.x - p.x) / d * 120 + e.kx * .3, vy: (e.y - p.y) / d * 90 - 60, t: 0, s: f.boss ? 1.1 : .32, left: e.left });
  G.combo++; G.comboT = 2.6; G.maxCombo = Math.max(G.maxCombo, G.combo);
  if (STEPS.includes(G.combo)) { const n = Math.round(G.combo * .4); for (let i = 0; i < n; i++) drop('xu', p.x, p.y - 4, false, rand(1, 2.5)); G.freeze = .05; ring(p.x, p.y - 10, 60, '#ffe07a'); sfx('chuoi'); toast(T(['Chuỗi ', 'Streak ']) + G.combo + T([`! Thưởng ${n} xu`, `! ${n} bonus coins`])); }
  if (lv('noxac') && !f.boss && Math.random() < .25 * lv('noxac')) G.shots.push({ k: 'bomb', x: e.x, y: e.y - 12, vx: 0, vy: 0, left: 1e9, fuse: .14, f0: .14, br: 42, bd: 22 * might(G.night) });
  goalKill(e); if (lv('hutm') && G.kills % (lv('hutm') > 1 ? 7 : 12) === 0) heal(5);
}
function charmTick(dt) {
  const p = G.p, near = r => G.foes.filter(e => !(e.sub > 0) && dist(e, p) < r);
  if ((G.comboT -= dt) <= 0) G.combo = 0;
  if (lv('set') && (G.boltT -= dt) <= 0) { const t = shuffle(near(210)).slice(0, 1 + lv('set')); G.boltT = t.length ? 3.2 : .4; for (const e of t) { G.beams.push({ x: e.x + rand(-14, 14), y: e.y - 190, x2: e.x, y2: e.y - 6, c: '#fff6da', zig: 1, t: 0, l: .22 }); burst(e.x, e.y - 8, ['#fff6da', '#8fe0d2'], 8, 110); hurtFoe(e, 38 * might(G.night)); } if (t.length) sfx('set'); }
  if (p.shield < guards() && (G.guardT += dt) > (pet() === 'rua' ? 12 : 16)) { G.guardT = 0; p.shield++; sfx('nap'); }
  if (G.saved.san && (G.arrowT -= dt) <= 0) { const t = near(260).filter(e => !e.guard && canSee(p, e)).sort((a, b) => dist(a, p) - dist(b, p))[0]; G.arrowT = t ? 2.5 : .3; if (t) { const a = Math.atan2(t.y - t.r - (p.y - 12), t.x - p.x); G.shots.push({ k: 'no', x: p.x, y: p.y - 12, vx: Math.cos(a) * 400, vy: Math.sin(a) * 400, a, left: 280, dm: 22 * might(G.night), pierce: 3, seen: [] }); sfx('no', null, null, .4); } }
  if (!G.drum && G.saved.trong && !G.over && (G.drumT -= dt) <= 0) { G.drum = 1; ring(MAP.drum[0], MAP.drum[1] - 15, 40, '#ffe07a'); sfx('mo', ...MAP.drum); }
  if (p.trail > 0) { p.trail -= dt; if ((p.trailT = (p.trailT || 0) - dt) <= 0) { p.trailT = .035; fire(p.x, p.y); } }
  G.fires = G.fires.filter(q => (q.t -= dt) > 0);
  if (G.fires.length) for (const e of near(400)) { e.hot = (e.hot || 0) - dt; if (e.hot <= 0 && G.fires.some(q => Math.hypot(q.x - e.x, q.y - e.y) < e.r + 8)) { e.hot = .35; hurtFoe(e, 6 * lv('lua') * might(G.night)); if (!e.dead) e.burn = Math.max(e.burn, 1); } }
}
const fire = (x, y) => { if (G.fires.length < 60) G.fires.push({ x: x + rand(-4, 4), y: y + rand(-3, 3), t: rand(2.4, 3.2) }); };
function hurtHero(dm, x, y) {
  const p = G.p; if (p.inv > 0 || p.roll > 0 || G.over) return; dm = Math.round(dm * D().dm * risky('dm') * cursed('dm') * early(G.night).dm * (bossOf(G.night) ? 1.2 * bossPower(G.night) : sting(G.night) * bite(G.night))); p.inv = .7;
  if (p.shield > 0) { p.shield--; ring(p.x, p.y - 12, 26, '#f7d27a'); sfx('chan_don'); return; }
  p.hp -= dm; goalHit(); if (G.event) eventHit(); num('-' + dm, p.x, p.y - 34, '#ff7a6b'); G.shake = 4; G.hurt = .35; sfx('dau'); PAD.rumble(.7, .5, 180); const d = Math.hypot(p.x - x, p.y - y) || 1; p.kx = (p.x - x) / d * 120; p.ky = (p.y - y) / d * 120;
  if (p.hp <= 0 && (petSaves() || G.event && eventSaves())) return;
  if (p.hp <= 0 && META.own.hoi && !G.revived) { G.revived = 1; p.hp = Math.round(maxHp() / 2); p.inv = 2.5; sweep(170, 420, 0, 1.2); ring(p.x, p.y - 8, 170, '#8fe07a'); sfx('cuu'); return toast(T(['Tổ tiên phù hộ! Bạn đứng dậy', 'The ancestors lift you back up!'])); }
  if (p.hp <= 0) { p.hp = 0; finish(false); }
}

// ---------- moving and bumping ----------
function bump(e, r, fly) {
  let hit = null;
  if (!fly) {
    for (const list of [SOLID, G.boxes]) for (const s of list) { const dx = e.x - s.x, dy = e.y - s.y, m = r + s.r; if (dx > m || dx < -m || dy > m || dy < -m) continue; const d = Math.hypot(dx, dy) || .01; if (d < m) { e.x = s.x + dx / d * m; e.y = s.y + dy / d * m; hit = { nx: dx / d, ny: dy / d, s }; } }
    for (const [a, b, c, d] of PONDS) { const w = 4 + G.flood, u = (e.x - a) / (c + w), v = (e.y - b) / (d + w), q = Math.hypot(u, v); if (q < 1) { e.x = a + u / q * (c + w); e.y = b + v / q * (d + w); hit = { nx: u, ny: v }; } }
  }
  e.x = clamp(e.x, 16, WW - 16); e.y = clamp(e.y, 30, WH - 12); return hit;
}
function spawnFoe(k, x, y, extra = true) { const f = FOES[k], hp = (f.boss ? bossHp(k, G.night) : f.hp * toughness(G.night) * swell(G.night) * risky('hp')) * D().hp; const e = { k, x, y, hp, max: hp, r: f.r, kx: 0, ky: 0, t: rand(0, 1), hit: 0, stun: 0, burn: 0, side: pick([-1, 1]), extra }; if (k === 'den') e.t = 0; G.foes.push(e); return e; }
function leader() { // a big glowing monster that drops a charm
  const e = spawnRing(pick(ELITE.kinds.filter(k => FOES[k].from <= G.night))); e.elite = 1; e.hp = e.max = e.max * ELITE.hp; e.r *= ELITE.size; e.gun = rollGun(leadOdds()); toast(T(['Quái đầu đàn tới! Hạ nó để lấy bùa và súng', 'A pack leader is here! Beat it for a charm and a gun']), 2800); sfx('goi');
}
function carrier(k) { // an ordinary monster that glows in the colour of the gun it drops
  const e = spawnRing(k); e.gun = rollGun(G.night < 5 ? 'early' : 'mid'); e.hp = e.max = e.max * 2; toast(T(['Có con quái phát sáng mang theo súng, hạ nó để lấy', 'A glowing monster carries a gun, beat it to take it']), 2800); sfx('goi');
}
function spawnRing(k) {
  for (let i = 0; i < 70; i++) { const a = rand(0, TAU), x = G.p.x + Math.cos(a) * (W / 2 + 40), y = G.p.y + Math.sin(a) * (H / 2 + 50); if (x < 20 || y < 40 || x > WW - 20 || y > WH - 20 || inPond(x, y, 10 + G.flood) || !['troi', 'da'].includes(k) && !dry(x, y, 14) || SOLID.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 16)) continue; return spawnFoe(k, x, y, false); }
  const q = freeSpot(220); return spawnFoe(k, q.x, q.y, false);
}

// ---------- rescue ----------
function startRescue() {
  const wait = Object.keys(FOLK).filter(k => k !== 'be' && !G.saved[k] && (FOLK[k].from || 0) <= G.night); let id = pick(wait.filter(k => !FOLK[k].from)) || pick(wait) || 'be'; if (G.story) id = tale().who; let q = freeSpot(420); for (let i = 0; i < 12 && dist(q, G.p) > 1000; i++) q = freeSpot(420);
  const v = G.ev = { id, x: q.x, y: q.y, t: D().save, guards: [] }, kinds = Object.entries(FOES).filter(([k, f]) => f.from <= G.night && !['chum', 'den', 'da'].includes(k)).map(([k]) => k);
  const many = Math.min(9, 3 + G.night); for (let i = 0; i < many; i++) { const a = i / many * TAU, e = spawnFoe(pick(kinds), q.x + Math.cos(a) * 38, q.y + Math.sin(a) * 30, false); e.guard = 1; e.slot = a; v.guards.push(e); }
  toast(T(['Cứu ', 'Rescue: ']) + T(FOLK[id].n) + T(['! Chạy theo mũi tên xanh', '! Follow the green arrow']), 3200); sfx('goi'); setTimeout(() => sfx(PETS[pet()].voice), 700);
}
function rescueTick(dt) {
  const v = G.ev; if (!v) { if (!G.evDone && (G.evT -= dt) <= 0) startRescue(); return; }
  v.guards = v.guards.filter(e => !e.dead);
  if (v.guards.length) { if ((v.t -= dt) > 0) return; if (G.story) return holdRescue(v); G.ev = null; G.evDone = 1; burst(v.x, v.y - 12, ['#b9d6d2', '#4a546b'], 20); toast(T(FOLK[v.id].n) + T([' bị ma bắt đi mất rồi', ' was carried off'])); sfx('mat'); return; }
  if (!v.free) { v.free = 1; toast(T(['Hết ma rồi, chạm vào ', 'All clear, go and touch: ']) + T(FOLK[v.id].n)); }
  if (dist(v, G.p) > 24) return;
  G.ev = null; G.evDone = 1; goalRescue(v.t); burst(v.x, v.y - 14, ['#ffe07a', '#ffa3b5', '#fffaea'], 26, 120); sfx('cuu');
  if (v.id === 'be') for (let i = 0; i < Math.ceil(G.night / 5); i++) drop('vang', v.x, v.y); else { G.saved[v.id] = 1; drop('tim', v.x, v.y); }
  if (G.story) return storyRescue(v.id); toast(T(FOLK[v.id].n) + ': ' + T(FOLK[v.id].d), 3200);
}

// ---------- hero actions ----------
// how each gun looks when it fires: c flame colours, z size of the flash, kick recoil in px, dust smoke puffs, cap what it spits out
const SHOW = {
  ong: { c: ['#f4f7c0', '#93bf47'], z: 6, kick: 2, dust: 1 }, bap: { c: ['#fffaea', '#f2ae3d'], z: 7, kick: 2, cap: ['#f2ae3d', '#ffe07a'] }, ot: { c: ['#ffe07a', '#e8503f'], z: 13, kick: 5, dust: 3, cap: ['#d8434f', '#36875a'] },
  no: { c: ['#e2fff0', '#8fe0d2'], z: 7, kick: 3 }, sao: { c: ['#fffaea', '#ff86a3'], z: 8, kick: 1 }, loi: { c: ['#fffaea', '#f2ae3d'], z: 16, kick: 6, dust: 6 }
};
const showOf = id => SHOW[GUNS[id].look || id];
function muzzle(id, mx, my) { // smoke, sparks and spent bits; the flash itself is drawn with the hero
  const p = G.p, w = showOf(id), ca = Math.cos(p.aim), sa = Math.sin(p.aim); p.flash = p.flash0 = w.z > 10 ? .08 : .055; p.spin = rand(-.3, .3);
  for (let i = 0; i < (w.dust || 0); i++) { const v = rand(15, 60); puff(mx + ca * 6, my + sa * 6, 'smoke', rand(2, w.z > 10 ? 6 : 3), rand(.25, .6), ca * v + rand(-12, 12), sa * v - rand(4, 18), '#b9bcc4'); }
  if (w.cap) G.fx.push({ x: p.x + ca * 6, y: p.y - 12, vx: -ca * rand(20, 50) + rand(-15, 15), vy: -rand(60, 100), c: pick(w.cap), t: 0, l: .7, z: 2, floor: p.y + rand(-1, 4) });
  if (w.z > 10) for (let i = 0; i < 7; i++) { const a = p.aim + rand(-.5, .5), v = rand(90, 220); G.fx.push({ x: mx, y: my, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: pick(w.c), t: 0, l: rand(.1, .28) }); }
}
function hitSpark(s, x, y) { // bits fly back from where a shot lands
  const c = s.rk ? HUE[s.rk] : SHOW[s.k]?.c || HOT, back = Math.atan2(-s.vy, -s.vx); puff(x, y, 'pop', s.k === 'no' ? 7 : 5, .1, 0, 0, c[1]);
  for (let i = 0; i < 5; i++) { const a = back + rand(-.9, .9), v = rand(50, 150); G.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 15, c: pick(c), t: 0, l: rand(.12, .3) }); } flare(x, y, s.rk, 0, back);
}
function shoot() {
  const p = G.p, o = G.guns[G.cur], d = gunStats(o); if (p.fire > 0 || p.reload > 0 || p.roll > 0) return;
  if (o.mag <= 0) return reload();
  o.mag--; p.fire = 1 / d.r / (1 + lv('lieu') * .7 * (1 - p.hp / maxHp())); const look = d.look || o.id, dm = d.dm * (1 + o.lv * .2), mx = p.x + Math.cos(p.aim) * 24, my = p.y - 12 + Math.sin(p.aim) * 24; muzzle(o.id, mx, my);
  if (d.chain) {
    let from = { x: mx, y: my }, seen = [], reach = d.rg; sfx(o.id, null, null, .8);
    for (let i = 0; i < d.chain; i++) {
      const t = G.foes.filter(e => !seen.includes(e) && !(e.sub > 0) && Math.hypot(e.x - from.x, e.y - 10 - from.y) < reach && (i || Math.abs(Math.atan2(Math.sin(Math.atan2(e.y - 10 - my, e.x - mx) - p.aim), Math.cos(Math.atan2(e.y - 10 - my, e.x - mx) - p.aim))) < .4)).sort((a, b) => dist(a, from) - dist(b, from))[0];
      if (!t) { if (!i) G.beams.push({ x: mx, y: my, x2: mx + Math.cos(p.aim) * d.rg, y2: my + Math.sin(p.aim) * d.rg, rk: o.rk, c: '#ffa3b5', t: 0, l: .1 }); break; }
      G.beams.push({ x: from.x, y: from.y, x2: t.x, y2: t.y - 10, rk: o.rk, c: '#ffa3b5', t: 0, l: .12 }); seen.push(t); from = { x: t.x, y: t.y - 10 }; reach = 80;
    }
    for (const e of seen) { hitSpark({ k: 'sao', rk: o.rk, vx: e.x - mx, vy: e.y - my }, e.x, e.y - 10); e.slow = d.chain > 3 ? 2.5 : 1; hurtFoe(e, dm); }
    if (!seen.length) for (const b of [...G.boxes]) { const u = (b.x - mx) * Math.cos(p.aim) + (b.y - 6 - my) * Math.sin(p.aim), v = Math.abs((b.x - mx) * Math.sin(p.aim) - (b.y - 6 - my) * Math.cos(p.aim)); if (u > 0 && u < d.rg && v < b.r) { smash(b); break; } }
  } else for (let i = 0; i < (d.pel || 1); i++) { const a = p.aim + (d.fan ? (i - (d.pel - 1) / 2) * d.fan : d.spread ? rand(-d.spread, d.spread) : 0); G.shots.push({ k: look, rk: o.rk, chill: d.chill, bounce: d.bounce, cluster: d.cluster, x: mx, y: my, vx: Math.cos(a) * d.v, vy: Math.sin(a) * d.v, a, left: d.rg, dm, pierce: (d.pierce || 1) + lv('xuyen'), seen: [], burn: d.burn, boom: d.boom }); }
  if (lv('vong') && (G.ringN = (G.ringN || 0) + 1) >= (lv('vong') > 1 ? 5 : 8)) { G.ringN = 0; for (let i = 0; i < 10; i++) { const a = p.aim + i / 10 * TAU; G.shots.push({ k: 'ong', x: p.x, y: p.y - 12, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, a, left: 150, dm: Math.max(10 * might(G.night) * .7, dm * .5), pierce: 1 + lv('xuyen'), seen: [] }); } }
  if (d.boom || d.pel) { p.kx = (p.kx || 0) - Math.cos(p.aim) * 45; p.ky = (p.ky || 0) - Math.sin(p.aim) * 45; G.shake = Math.max(G.shake, 2); }
  if (!d.chain) sfx(o.id, null, null, .75);
}
function reload() {
  const o = G.guns[G.cur], d = gunStats(o); if (G.p.reload > 0 || o.mag >= d.mag) return;
  if (o.res <= 0) { if (o.mag <= 0) { G.cur = G.guns.findIndex(q => q.mag > 0 || q.res > 0); if (G.cur < 0) G.cur = 0; } return; }
  G.p.reload = G.p.rl0 = d.rl * .8 ** G.up.rl; sfx('thao', null, null, .7);
}
function swap(i = (G.cur + 1) % G.guns.length) { if (G.guns[i] && i !== G.cur) { G.cur = i; G.p.reload = 0; G.p.fire = .15; } }
function bomb() { const p = G.p; if (G.bombs <= 0) return; G.bombs--; sfx('nem'); const r = clamp(aimDist(), 50, 130); G.shots.push({ k: 'bomb', x: p.x, y: p.y - 12, vx: Math.cos(p.aim) * r / .6, vy: Math.sin(p.aim) * r / .6, left: 1e9, fuse: .6, f0: .6 }); }
const aimDist = () => PAD.on || keyFire() ? PAD.far : sticks.r || document.body.classList.contains('touch') ? 100 : Math.hypot(mouse.x / S + cam.x - G.p.x, mouse.y / S + cam.y - G.p.y);
function skill() {
  const p = G.p; if (p.cd > 0) return; if (cursed('mute')) return sfx('go'); p.cd = HEROES[G.hero].cd;
  if (G.hero === 'ti') { const m = moveDir(); p.rx = m.x || m.y ? m.x : Math.cos(p.aim); p.ry = m.x || m.y ? m.y : Math.sin(p.aim); p.roll = .3; sfx('lan'); }
  if (G.hero === 'man') { sweep(75, 300, 15); ring(p.x, p.y - 8, 75, '#f3e6c6'); sfx('khan'); }
  if (lv('lua')) { if (G.hero === 'ti') p.trail = .3; else for (let i = 0; i < 12; i++) fire(p.x + Math.cos(i / 12 * TAU) * 38, p.y + Math.sin(i / 12 * TAU) * 30); }
  if (G.hero === 'ren') { sweep(85, 330, 45 * might(G.night), .5); ring(p.x, p.y - 4, 85, '#f2ae3d'); G.shake = 6; sfx('dam'); }
  if (G.hero === 'nuoc') { heal(18); ring(p.x, p.y - 8, 40, '#8fe07a'); sfx('hoi'); }
  if (G.hero === 'tu') { sweep(120, 0, 0, 2); ring(p.x, p.y - 8, 120, '#ffe07a'); sfx('mo'); }
}
function hitDrum() { // the village drum pushes everything back, once a night
  if (!G.drum || Math.hypot(G.p.x - MAP.drum[0], G.p.y - MAP.drum[1]) > 36) return; G.drum = 0; G.drumT = 30; sweep(420, 420, 0, 1); ring(MAP.drum[0], MAP.drum[1] - 15, 300, '#ff7a6b'); G.shake = 8; sfx('trong'); PAD.rumble(1, .4, 350); toast(T(['Tùng! Quái bị đẩy lùi', 'Boom! Monsters pushed back']));
}
const keyFire = () => !PAD.on && !mouse.down && !!(keys.KeyK || keys.KeyC); // shoots without the mouse: many laptops ignore the touchpad while a walking key is held. Not J: Vietnamese typing tools swallow it after A
const isTouch = () => document.body.classList.contains('touch');
const turn = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)); // signed angle between two directions
function autoTarget(jars) {
  const p = G.p, reach = Math.min(GUNS[G.guns[G.cur].id].rg + 10, 240), near = (list, far) => list.filter(e => !(e.sub > 0) && dist(e, p) < far + (e.r || 0)).sort((a, b) => dist(a, p) - dist(b, p)).find(e => canSee(p, e));
  return near(G.foes, reach) || jars && near(G.boxes, Math.min(reach, 110));
}
function moveDir() {
  if (PAD.move) return { x: PAD.move.x, y: PAD.move.y };
  if (sticks.l) { const { dx, dy } = sticks.l, d = Math.hypot(dx, dy); return d < 8 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d }; }
  const x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0), d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d };
}

// ---------- first night lessons: one short prompt at a time, gone once the player has done it ----------
const LESSONS = [
  { t: () => PAD.on ? ['Gạt cần bên trái để đi', 'Push the left stick to walk'] : isTouch() ? ['Kéo bên trái màn hình để đi', 'Drag on the left side to walk'] : ['Bấm W A S D hoặc phím mũi tên để đi', 'Press W A S D or the arrow keys to walk'], done: l => l.walk > .7 },
  { t: () => PAD.on ? [`Giữ ${PAD.name(7)} để bắn, súng tự ngắm. Gạt cần bên phải để tự ngắm`, `Hold ${PAD.name(7)} to shoot, it aims for you. Use the right stick to aim yourself`] : isTouch() ? ['Giữ nút đỏ để bắn, súng tự ngắm', 'Hold the red button to shoot, it aims for you'] : ['Rê chuột để ngắm, giữ chuột trái để bắn. Không có chuột thì giữ K, súng tự ngắm', 'Aim with the mouse, hold the left button to shoot. No mouse? Hold K, the gun aims for you'], done: () => G.p.fire > 0 },
  { t: () => PAD.on ? [`Bấm ${PAD.name(0)} để dùng kỹ năng: ${HEROES[G.hero].s[0]}`, `Press ${PAD.name(0)} to use your skill: ${HEROES[G.hero].s[1]}`] : isTouch() ? [`Bấm nút ${HEROES[G.hero].s[0]} để dùng kỹ năng`, `Tap ${HEROES[G.hero].s[1]} to use your skill`] : [`Bấm Space để dùng kỹ năng: ${HEROES[G.hero].s[0]}`, `Press Space to use your skill: ${HEROES[G.hero].s[1]}`], done: () => G.p.cd > 0 },
  { t: ultHow, done: () => G.guns.some(o => o.ult > 0) },
  { t: () => ['Bị vây thì chạy tới trống làng, chạm vào để đẩy lùi quái', 'When surrounded, run to the village drum and touch it to push monsters back'], done: () => !G.drum }
];
function lessonTick(dt) {
  const l = G.les; if (!l) return; l.t += dt; if (G.p.moving) l.walk += dt;
  if (l.t > .8 && LESSONS[l.i].done(l)) { l.i++; l.t = 0; sfx('nhat'); }
  if (l.i >= LESSONS.length || G.over) { G.les = null; $('hint').hidden = true; store.set('taught', '1'); return; }
  const s = `${l.i + 1}/${LESSONS.length}. ${T(LESSONS[l.i].t())}`; if ($('hint').textContent !== s) $('hint').textContent = s; $('hint').hidden = false;
}

// ---------- one tick ----------
function step(dt) {
  const p = G.p, h = HEROES[G.hero]; G.t += dt; G.nt += dt; lessonTick(dt); if ((G.pathT -= dt) <= 0) { G.pathT = .4; if (G.gridOld) gridCosts(); FIELD = fieldTo(p.x, p.y); }
  for (const k of ['inv', 'roll', 'cd', 'fire', 'flash', 'slow']) p[k] = Math.max(0, (p[k] || 0) - dt); for (const k in p.buff) p.buff[k] -= dt;
  const m = moveDir(); if (CROSS.held > 0) { CROSS.held = m.y < -.3 ? CROSS.held - dt : 0; if (CROSS.held > 0) m.x = m.y = 0; } const sp = h.sp * cursed('sp') * (1 + G.up.sp * .08) * (p.buff.caphe > 0 ? 1.35 : 1) * (p.slow > 0 ? .5 : 1) * (p.wet && !G.saved.chai ? MAP.slow : 1);
  if (p.roll > 0) { p.x += p.rx * 270 * dt; p.y += p.ry * 270 * dt; } else if (MAP.ice) glide(p, m.x * sp, m.y * sp, dt); else { p.x += m.x * sp * dt; p.y += m.y * sp * dt; }
  p.moving = m.x || m.y; p.walk = p.moving ? p.walk + dt * 9 : 0;
  p.x += (p.kx || 0) * dt; p.y += (p.ky || 0) * dt; p.kx = (p.kx || 0) * .86; p.ky = (p.ky || 0) * .86; bump(p, 7);
  const w = p.roll <= 0 && wet(p.x, p.y); p.dip = Math.max(0, (p.dip || 0) - dt);
  if (w && !p.wet) { burst(p.x, p.y, ['#7fd0d2', '#2f86a0', '#fffaea'], 10); if (MAP.fall && !G.saved.chai && !p.dip && !G.over) { p.dip = 1.5; const n = Math.min(MAP.fall, Math.ceil(p.hp) - 1); if (n > 0) { p.hp -= n; num('-' + n, p.x, p.y - 34, '#ff7a6b'); } sfx('tom'); } } p.wet = w;
  let firing = mouse.down;
  if (PAD.on) { // the right stick aims and leans towards a monster close to that line; let go of it and the gun aims for you
    const a = PAD.aim, at = e => Math.atan2(e.y - (e.r || 8) - (p.y - 12), e.x - p.x); firing = PAD.fire;
    const t = a ? G.foes.filter(e => !(e.sub > 0) && dist(e, p) < 260 && Math.abs(turn(at(e), Math.atan2(a.y, a.x))) < .2 && canSee(p, e)).sort((b, c) => dist(b, p) - dist(c, p))[0] : autoTarget(firing);
    if (t) p.aim = at(t); else if (a) p.aim = Math.atan2(a.y, a.x); else if (p.moving) p.aim = Math.atan2(m.y, m.x); PAD.far = t ? clamp(dist(t, p), 40, 200) : 100;
  }
  else if (isTouch()) { // holding the right side fires at the nearest monster; dragging takes over the aim
    const r = sticks.r, t = autoTarget(!!r || keyFire()); firing = !!r || keyFire();
    if (r && Math.hypot(r.dx, r.dy) > 18) p.aim = Math.atan2(r.dy, r.dx); else if (t) p.aim = Math.atan2(t.y - (t.r || 8) - (p.y - 12), t.x - p.x); else if (p.moving) p.aim = Math.atan2(m.y, m.x);
  }
  else if (keyFire()) {
    const t = autoTarget(true); firing = true; PAD.far = t ? clamp(dist(t, p), 40, 200) : 100;
    if (t) p.aim = Math.atan2(t.y - (t.r || 8) - (p.y - 12), t.x - p.x); else if (p.moving) p.aim = Math.atan2(m.y, m.x);
  }
  else p.aim = Math.atan2(mouse.y / S + cam.y - (p.y - 12), mouse.x / S + cam.x - p.x);
  if (p.reload > 0) { p.reload -= dt; if (p.reload <= 0) { const o = G.guns[G.cur], n = Math.min(gunStats(o).mag - o.mag, o.res); o.mag += n; o.res -= n; sfx('nap'); } }
  bladeTick(dt); if (firing && !p.swing) shoot(); hitDrum(); if (p.hp < maxHp() * .25 && !G.over) sfx('tim_dap');
  petTick(dt);
  // spawning
  G.day = G.over ? Math.min(1, G.day + dt / 2.5) : 0; // 0 at night, climbs to 1 while the sun rises
  if (G.event) eventTick(dt); else if (!G.over && !(G.les?.i < 2) && (G.spawnT -= dt) <= 0) { // the first two lessons are safe
    if (G.bossDue) { G.bossDue = 0; const k = bossOf(G.night); if (k === 'moc') { const [x, y] = MAP.boss; G.boss = spawnFoe(k, x, y, false); burst(x, y, ['#8c5a43', '#36875a'], 40, 160); G.shake = 8; } else G.boss = spawnRing(k); G.boss.gun = rollGun('boss' + Math.min(LAST_NIGHT, G.night)); G.boss.bags = D().bags; G.boss.act = 3; sfx(k); }
    if (G.left > 0 && G.foes.filter(e => !e.guard).length < maxAlive(G.night) * D().alive * risky('alive')) { const pool = foePool(); if (G.elites.includes(G.left)) leader(); else if (G.left === G.gunAt) carrier(pick(pool)); else spawnRing(pick(pool)); G.left--; }
    G.spawnT = pace(G.night) * D().gap;
  }
  rushTick(dt); shrineTick(dt); charmTick(dt); ultTick(dt); goalTick(dt); if (!G.over && !(G.les && G.nt < 30)) rescueTick(dt);
  for (const e of [...G.foes]) foeTick(e, dt);
  for (let i = 0; i < G.foes.length; i++) for (let j = i + 1; j < G.foes.length; j++) { const a = G.foes[i], b = G.foes[j], dx = a.x - b.x, dy = a.y - b.y, m = (a.r + b.r) * .8, d = Math.hypot(dx, dy) || .1; if (d < m) { const q = (m - d) / 2 / d; a.x += dx * q; a.y += dy * q; b.x -= dx * q; b.y -= dy * q; } }
  // our bullets
  const extra = [], flying = G.shots, count = flying.length; // kills on the way can add bombs to the end of this list
  G.shots = flying.filter(s => {
    G.byUlt = s.ult || 0;
    s.x += s.vx * dt; s.y += s.vy * dt; s.left -= Math.hypot(s.vx, s.vy) * dt;
    if ((s.puffT = (s.puffT || 0) - dt) <= 0) { s.puffT = .035; if (s.k === 'loi') { puff(s.x, s.y, 'smoke', rand(3, 5), .45, 0, -8, '#9a9eaa'); puff(s.x, s.y, 'fire', 3, .16); } else if (s.k === 'ot') puff(s.x, s.y, 'fire', 2, .18); else if (s.k === 'bomb') { const up = Math.sin(s.fuse / s.f0 * Math.PI) * 34; G.fx.push({ x: s.x + 4, y: s.y - 6 - up, vx: rand(-30, 30), vy: rand(-50, 0), c: pick(HOT), t: 0, l: .2 }); } }
    if (s.k === 'bomb') { if ((s.fuse -= dt) > 0) return true; explode(s.x, s.y + 12, s.br || 55, s.bd || 120, !s.br); flare(s.x, s.y + 12, s.rk, s.br); if (s.hot) for (const e of G.foes) if (Math.hypot(e.x - s.x, e.y - s.y - 12) < s.br + e.r) e.burn = Math.max(e.burn, 3); return false; }
    const end = () => { if (s.boom) { explode(s.x, s.y + 8, s.boom, s.dm, !s.pet); flare(s.x, s.y + 8, s.rk, s.boom); for (let i = 0; i < (s.cluster || 0); i++) { const a = s.a + i * TAU / s.cluster + .6; extra.push({ k: 'bomb', rk: s.rk, x: s.x, y: s.y, vx: Math.cos(a) * 85, vy: Math.sin(a) * 85, left: 1e9, fuse: .45, f0: .45, br: 34, bd: s.dm * .5 }); } } return false; };
    for (const e of [...G.foes]) if (!s.seen.includes(e) && !(e.sub > 0) && Math.hypot(e.x - s.x, e.y - e.r - s.y) < e.r + 5) { if (s.boom) return end(); hitSpark(s, s.x, s.y); s.seen.push(e); if (s.burn) e.burn = s.burn; if (s.chill) e.slow = Math.max(e.slow || 0, s.chill); if (lv('bang')) e.slow = Math.max(e.slow || 0, .8 * lv('bang')); e.kx += s.vx * .12 / (FOES[e.k].boss ? 8 : 1); e.ky += s.vy * .12 / (FOES[e.k].boss ? 8 : 1); hurtFoe(e, s.dm);
      if (s.bounce > 0) { const t = G.foes.filter(o => !s.seen.includes(o) && !(o.sub > 0) && dist(o, s) < 130).sort((a, b) => dist(a, s) - dist(b, s))[0]; if (!t) return false; s.bounce--; const a = Math.atan2(t.y - t.r - s.y, t.x - s.x), v = Math.hypot(s.vx, s.vy); s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; s.a = a; s.left = 160; sfx('nay', s.x, s.y); return true; }
      if (--s.pierce <= 0) return false; }
    for (const b of G.boxes) if (Math.hypot(b.x - s.x, b.y - 7 - s.y) < b.r + 3) { if (s.boom) return end(); smash(b); return --s.pierce > 0; }
    if (SOLID.some(b => Math.hypot(b.x - s.x, b.y - 6 - s.y) < b.r)) { if (!s.boom) { hitSpark(s, s.x, s.y); puff(s.x, s.y, 'smoke', 3, .3, 0, -10, '#c9b8a4'); sfx('cham', s.x, s.y, .5); } return end(); }
    return s.left > 0 || end();
  }).concat(flying.slice(count), extra); G.byUlt = 0;
  // their projectiles
  G.bad = G.bad.filter(s => {
    s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt;
    if (s.bag) { if (s.t > 0) return true; burst(s.x, s.y, ['#e3bd6c', '#b98a45'], 16); for (let i = 0; i < 4; i++) spawnFoe('troi', s.x + rand(-14, 14), s.y + rand(-14, 14)); return false; }
    if (s.venom) { if (s.t > 0) return true; if (G.pools.length < 14) G.pools.push({ x: s.x, y: s.y, r: 24, t: 4.5 }); burst(s.x, s.y, ['#cfe573', '#93bf47'], 10); sfx('re', s.x, s.y, .5); return false; }
    if (Math.hypot(p.x - s.x, p.y - 12 - s.y) < 10) { if (s.snow) { burst(s.x, s.y, ['#ffffff', '#cfe2f2'], 10); if (!(p.inv > 0) && !(p.roll > 0)) p.slow = 1; } hurtHero(s.snow ? 9 : 12, s.x, s.y); return false; } return s.t > 0 && !SOLID.some(b => Math.hypot(b.x - s.x, b.y - 6 - s.y) < b.r);
  });
  // boss attacks: marked spots that burst, and rings that spread
  G.warn = G.warn.filter(q => { if (q.t > 0 && (q.t -= dt) <= 0) { if (q.gift) { blast(q.x, q.y, q.r); sfx('no_nho', q.x, q.y, .7); } else { burst(q.x, q.y, ['#8c5a43', '#b98157', '#5b3831'], 10, 110); sfx('re', q.x, q.y); } if (Math.hypot(p.x - q.x, p.y - q.y) < q.r + 5) hurtHero(q.dm, q.x, q.y); } else if (q.t <= 0) q.t -= dt; return q.t > -.35; });
  G.waves = G.waves.filter(q => { q.r += q.v * dt; const d = Math.hypot(p.x - q.x, p.y - q.y); if (!q.hit && Math.abs(d - q.r) < 9) { q.hit = 1; if (p.roll <= 0) p.slow = .8; hurtHero(q.dm, q.x, q.y); } return q.r < q.max; });
  G.pools = G.pools.filter(q => { if (Math.hypot(p.x - q.x, (p.y - q.y) / .7) < q.r + 2 && p.roll <= 0 && !G.over) { p.slow = Math.max(p.slow, .25); hurtHero(8, q.x, q.y); } return (q.t -= dt) > 0; });
  // things on the ground
  const reach = 30 * (1 + G.up.mg * .6);
  G.drops = G.drops.filter(d => {
    d.t += dt; d.vx *= .9; d.vy *= .9; d.x += d.vx * dt; d.y += d.vy * dt; const q = dist(d, p);
    if (d.t > .35 && (q < reach || d.pull)) { const v = d.pull ? 420 : 170; d.x += (p.x - d.x) / (q || 1) * v * dt; d.y += (p.y - d.y) / (q || 1) * v * dt; }
    if (q < 12 && d.t > .35) { take(d); return false; } return d.stay || d.pull || d.t < 30;
  });
  for (const q of G.gone) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 300 * dt; } G.gone = G.gone.filter(q => q.t < q.s); G.hurt = Math.max(0, (G.hurt || 0) - dt);
  for (const q of G.puffs) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= .94; q.vy *= .95; } G.puffs = G.puffs.filter(q => q.t < q.l);
  for (const q of G.booms) q.t += dt; G.booms = G.booms.filter(q => q.t < q.l); for (const q of G.scorch) q.t -= dt; G.scorch = G.scorch.filter(q => q.t > 0);
  for (const e of G.foes) if (e.burn > 0 && !(e.sub > 0) && Math.random() < dt * 14) puff(e.x + rand(-7, 7), e.y - rand(2, 18), 'fire', rand(2, 4), .35, 0, -30);
  for (const f of G.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.floor ? 420 : 160) * dt; if (f.floor && f.y > f.floor && f.vy > 0) { f.y = f.floor; f.vy *= -.4; f.vx *= .5; } } G.fx = G.fx.filter(f => f.t < f.l);
  for (const n of G.nums) { n.t += dt; n.y -= 26 * dt; } G.nums = G.nums.filter(n => n.t < .7); for (const b of G.beams) b.t += dt; G.beams = G.beams.filter(b => b.t < b.l); G.shake = Math.max(0, G.shake - dt * 20);
  if (!G.event && !G.over && !G.left && !G.rush && !shrineHolds() && !G.bossDue && !G.foes.length && !G.bad.length && !G.ev && G.evDone && !spotsLeft().length) { G.over = 3; const pay = G.night > G.paid ? Math.round((5 + G.night + (bossOf(G.night) ? 25 : 0) + (G.night === LAST_NIGHT ? 50 : 0)) * { de: .8, thuong: 1, kho: 1.6 }[G.diff]) : 0; if (pay) { G.paid = G.night; shells(pay); const d = loadRun(runKey()); if (d) store.set(runKey(), JSON.stringify({ ...d, paid: G.paid, earned: G.earned })); } if (bossOf(G.night)) G.p.hp = maxHp(); const top = dawnRecord(); goalDawn(); const paid = roadDawn(); G.warn = []; G.waves = []; G.pools = []; for (const d of G.drops) if (!d.stay || d.gun || d.pet) d.pull = 1; toast(paid + (top ? T(['Kỷ lục mới! ', 'New record! ']) : '') + (pay ? `+${pay} ${T(['vỏ ốc', 'shells'])}. ` : '') + (!more() ? T(['Trời sáng rồi!', 'Dawn breaks!']) : T(['Trời sáng! Tìm cửa hàng trong làng sắm đồ, rồi đi qua cổng làng để sang đêm mới', 'Dawn! Find the village shop and stock up, then walk through the village gate to the next night'])), paid ? 4200 : 2800); sfx('ga_gay'); }
  else if (G.over && !more() && mode === 'play' && (G.over -= dt) <= 0) { G.over = 1; finish(true); }
  gateTick(dt); if (G.story) storyTick(dt);
}
const canSee = (a, b, pad = 0) => { // with pad, whether a body that wide can walk the straight line
  const dx = b.x - a.x, dy = b.y - a.y, q = dx * dx + dy * dy || 1, hit = s => { const k = clamp(((s.x - a.x) * dx + (s.y - a.y) * dy) / q, 0, 1); return Math.hypot(a.x + dx * k - s.x, a.y + dy * k - s.y) < s.r + pad; };
  return !SOLID.some(hit) && !(pad && G.boxes.some(hit));
};
const MOVES = Object.assign({}, ...Object.values(EVENTS).map(v => v.moves)); // monsters that belong to an event
function foeTick(e, dt) {
  const f = FOES[e.k], p = G.p; e.hit -= dt; e.x += e.kx * dt; e.y += e.ky * dt; e.kx *= .88; e.ky *= .88;
  if (e.burn > 0) { const b = Math.floor(e.burn * 2); e.burn -= dt; if (Math.floor(e.burn * 2) < b) hurtFoe(e, 4 * (1 + (toughness(G.night) - 1) * .6)); if (Math.random() < .3) G.fx.push({ x: e.x + rand(-6, 6), y: e.y - rand(4, 20), vx: 0, vy: -40, c: '#f2ae3d', t: 0, l: .3 }); if (e.dead) return; }
  const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
  if (p.buff.toi > 0 && d < 46 + e.r) { e.gar = (e.gar || 0) - dt; if (e.gar <= 0) { e.gar = .4; hurtFoe(e, 8); if (e.dead) return; } }
  if (e.k === 'moc') return mocTick(e, dt, d);
  if (e.down > 0) { if ((e.down -= dt) <= 0) { e.hp = Math.max(e.hp, e.max * .5); ring(e.x, e.y - 8, 26, '#b9d6d2'); sfx('trang', e.x, e.y); } bump(e, e.r * .7); return; }
  if (e.stun > 0) { e.stun -= dt; bump(e, e.r * .7, f.fly); return; }
  if (e.guard) { // circles the villager until the hero comes close or shoots
    if (!G.ev || e.hp < e.max || d < 150) e.guard = 0;
    else { const a = e.slot + G.t * .5, tx = G.ev.x + Math.cos(a) * 38 - e.x, ty = G.ev.y + Math.sin(a) * 28 - e.y, q = Math.hypot(tx, ty) || 1; e.t += dt; if (q > 2) { e.x += tx / q * 40 * dt; e.y += ty / q * 40 * dt; } e.left = tx < 0; bump(e, e.r * .7, f.fly); return; }
  }
  let v = f.sp * D().sp * haste(G.night) * risky('sp'); if (!f.fly && e.k !== 'da' && wet(e.x, e.y)) v *= MAP.slow + .1; if (e.slow > 0) { e.slow -= dt; v *= .55; } if (p.buff.nhang > 0 && d < 130) v *= .5;
  e.t += dt; let mx = dx / d, my = dy / d; e.left = dx < 0;
  if (!f.fly && !(e.sub > 0) && (e.look = (e.look || 0) - dt) <= 0) { e.look = .25; e.way = canSee(e, p, Math.min(9, e.r * .7) - 1) && !wetLine(e, p) ? null : FIELD && along(FIELD, e.x, e.y); }
  if (e.way && d > 30) [mx, my] = e.way; const wx = mx, wy = my;
  if (e.k === 'troi') { const s = Math.sin(e.t * 4) * .6 * e.side; [mx, my] = [mx - my * s, my + mx * s]; }
  if (e.k === 'coc') { if (e.jump > 0) { e.jump -= dt; mx = e.jx; my = e.jy; } else { mx = my = 0; if (e.t > 1.1) { e.t = rand(-.3, .1); e.jump = .5; e.jx = wx; e.jy = wy; } } }
  if (e.k === 'nhin') { const clear = canSee(e, p); if (!clear) { if (e.t > 2) e.t = 1.6; } else if (d < 95) { mx = -mx * .7; my = -my * .7; } else if (d < 150) mx = my = 0; if (d < 200 && e.t > 2.2) { e.t = 0; G.bad.push({ x: e.x, y: e.y - 16, vx: dx / d * 135, vy: (p.y - 12 - e.y + 16) / d * 135, t: 2 }); } }
  if (e.k === 'den') { if (e.fuse > 0) { mx = my = 0; if ((e.fuse -= dt) <= 0) { e.hp = 0; hurtFoe(e, 1); return; } } else if (d < 34) { e.fuse = .7; sfx('ngoi', e.x, e.y); } }
  if (e.k === 'chan') [mx, my, v] = chanTick(e, dt, d, mx, my, v);
  if (e.k === 'da') { e.cyc = (e.cyc ?? 1.8) - dt; if (e.sub === undefined) e.sub = 1; if (e.sub) { v = 95; if (e.cyc <= 0 || d < 30) { e.sub = 0; e.cyc = 3.2; burst(e.x, e.y, ['#7fd0d2', '#2f86a0'], 12); } } else if (e.cyc <= 0) { e.sub = 1; e.cyc = 1.8; } }
  if (e.k === 'ran') { const s = Math.sin(e.t * 5) * .7; [mx, my] = [mx - my * s, my + mx * s]; if ((e.act = (e.act ?? rand(1, 2.5)) - dt) <= 0) { e.act = .4; if (d < 190) { e.act = rand(3, 4); const q = .75; G.bad.push({ venom: 1, x: e.x, y: e.y - 8, vx: dx / q, vy: (dy + 8) / q, t: q, t0: q }); sfx('ran', e.x, e.y); } } }
  if (e.k === 'cop') {
    if (e.jump > 0) { e.jump -= dt; mx = e.jx; my = e.jy; v = e.slow > 0 ? 200 : 310; }
    else if (e.wind > 0) { e.wind -= dt; mx = my = 0; if (e.wind <= 0) { e.jump = .5; sfx('cop', e.x, e.y); } }
    else if ((e.act = (e.act ?? 1.2) - dt) <= 0 && d < 140 && canSee(e, p)) { e.wind = e.w0 = .6; e.act = rand(2, 3.2); e.jx = dx / d; e.jy = dy / d; mx = my = 0; }
    else if (d < 115 && e.act > 0) { const k = d < 85 ? -.6 : 0; [mx, my] = [-dy / d * e.side + dx / d * k, dx / d * e.side + dy / d * k]; }
  }
  if (e.k === 'babi') [mx, my, v] = babiTick(e, dt, d, dx, dy, mx, my, v);
  if (MOVES[e.k]) { [mx, my, v] = MOVES[e.k](e, dt, d, dx, dy, mx, my, v); if (e.dead) return; }
  if (e.nav > 0) { e.nav -= dt; [mx, my] = [-my * e.side * .9 + mx * .3, mx * e.side * .9 + my * .3]; }
  e.x += mx * v * dt; e.y += my * v * dt; const hit = bump(e, f.boss ? 16 : e.r * .7, f.fly);
  if (hit) { if (f.boss && hit.s && G.boxes.includes(hit.s)) smash(hit.s); else if (hit.nx * mx + hit.ny * my < -.4 && !(e.nav > 0)) { e.nav = .9; if (Math.random() < .15) e.side *= -1; } }
  if (!f.boss && !(e.sub > 0) && d < e.r + 5) { e.x = p.x - dx / d * (e.r + 5); e.y = p.y - dy / d * (e.r + 5); }
  if (d < e.r + 7 && !(e.sub > 0) && e.k !== 'den' && !f.flees) { if (e.k === 'da' && !(p.inv > 0) && !(p.roll > 0)) p.slow = 1; hurtHero((e.k === 'chan' ? 20 : f.dm) * (e.elite ? ELITE.dm : 1), e.x, e.y); }
  if (!f.boss && !f.flees && d > 700) { const q = spawnRing(e.k); G.foes.pop(); e.x = q.x; e.y = q.y; }
}

// ---------- drawing ----------
function layout() {
  const w = innerWidth, h = innerHeight, dpr = devicePixelRatio || 1; S = Math.max(1, Math.round(Math.sqrt(w * h / 125000) * dpr)) / dpr;
  W = Math.ceil(w / S); H = Math.ceil(h / S); cv.width = W; cv.height = H; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px'; document.body.style.setProperty('--s', S + 'px'); document.body.style.setProperty('--under', W < 330 ? 66 : 86); g.imageSmoothingEnabled = false;
}
function follow(k) { const p = G.p, a = Math.min(26, aimDist() * .16); const tx = clamp(p.x + Math.cos(p.aim) * a - W / 2, 0, Math.max(0, WW - W)), ty = clamp(p.y - 10 + Math.sin(p.aim) * a - H / 2, 0, Math.max(0, WH - H)); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; }
function flip(c, x, y, left, sink = 0) { const h = c.height - sink; g.save(); g.translate(Math.round(x), Math.round(y)); if (left) g.scale(-1, 1); g.drawImage(c, 0, 0, c.width, h, -Math.round(c.width / 2), -h, c.width, h); g.restore(); if (sink) { g.fillStyle = 'rgba(190,235,235,.7)'; g.fillRect(Math.round(x) - 9, Math.round(y) - 1, 18, 1); g.fillRect(Math.round(x) - 12, Math.round(y) + 1, 7, 1); g.fillRect(Math.round(x) + 6, Math.round(y) + 1, 7, 1); } }
const shadow = (x, y, w) => { g.fillStyle = 'rgba(8,26,38,.38)'; g.beginPath(); g.ellipse(x + 2, y - 1, w, Math.max(2, w * .35), 0, 0, 7); g.fill(); };
const WHITE = {};
const white = (c, key) => WHITE[key] || (WHITE[key] = (() => { const s = A.canvas(c.width, c.height), q = s.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fffaea'; q.fillRect(0, 0, c.width, c.height); return s; })());
// a prop as this map shows it: under snow, and the tree of an event as far as it is lit
const propArt = o => { const id = G?.event && eventOn().prop && o.p === 'cay' ? eventOn().prop() : o.p === 'tiem' && !G?.over ? 'tiemd' : o.p; return MAP.frost?.includes(o.p) ? A.frost(A.prop(id), id) : A.prop(id); };
const lampArt = () => A.prop(MAP.lamp || 'long');
function drawHero() {
  const p = G.p, left = Math.cos(p.swing ? p.swing.a : p.aim) < 0; shadow(p.x, p.y, 10); if (p.inv > 0 && Math.floor(p.inv * 14) % 2) return;
  if (p.roll > 0) { g.save(); g.translate(p.x, p.y - 14); g.rotate((1 - p.roll / .3) * TAU * (p.rx < 0 ? -1 : 1)); g.drawImage(A.hero(G.hero), -17, -19); g.restore(); return; }
  const pose = heroBend(); if (p.swing) pose.rot += swingLean(); else drawSlung(left, pose.bob); bent(heroFrame(), p.x, p.y + 2, left, pose, p.wet ? 9 : 0);
  const held = G.guns[G.cur], gun = gunArt(held.id, held.rk, 34, 16), w = showOf(held.id), kick = p.flash > 0 ? w.kick : 0; if (p.swing) drawSwing(pose.bob); else { g.save(); g.translate(Math.round(p.x), Math.round(p.y) - 10 - pose.bob); g.rotate(p.aim); if (left) g.scale(1, -1); if (p.reload > 0) g.rotate(.55 * Math.sin((1 - p.reload / p.rl0) * Math.PI)); g.drawImage(gun, -10 - kick, -11); aura(held, -9 - kick, -10, 34, 16); g.fillStyle = A.C.skin[1]; g.fillRect(-1 - kick, 1, 4, 4); g.fillRect(9 - kick, 0, 4, 4);
  if (p.flash > 0) { // a spiky flame at the muzzle, over in a few frames
    const z = w.z * (.6 + .4 * p.flash / p.flash0); g.translate(25, -2); g.rotate(p.spin || 0);
    for (const [c, k] of held.rk ? [[HUE[held.rk][1], 1 + held.rk * .08], [HUE[held.rk][0], .55]] : [[w.c[1], 1], [w.c[0], .55]]) { g.fillStyle = c; g.beginPath(); g.moveTo(-2, 0); g.lineTo(z * .3 * k, -z * .75 * k); g.lineTo(z * .5 * k, -z * .25 * k); g.lineTo(z * 1.9 * k, 0); g.lineTo(z * .5 * k, z * .25 * k); g.lineTo(z * .3 * k, z * .75 * k); g.fill(); }
  }
  g.restore(); }
  if (p.swing); else if (held.rk > 1) light(p.x + Math.cos(p.aim) * 14, p.y - 10 + Math.sin(p.aim) * 14, 14 + held.rk * 3, RANKS[held.rk].l); else if (GUNS[held.id].base) light(p.x + Math.cos(p.aim) * 16, p.y - 10 + Math.sin(p.aim) * 16, 18, '255,170,80');
  if (p.shield > 0) for (let i = 0; i < p.shield; i++) { const a = G.t * 3 + i * TAU / p.shield; g.drawImage(A.item('mam'), p.x + Math.cos(a) * 20 - 5, p.y - 16 + Math.sin(a) * 10 - 5, 11, 11); }
  if (p.reload > 0) { const y = p.y - (MAP.hats ? 50 : 40); g.fillStyle = A.OUT; g.fillRect(p.x - 11, y, 22, 4); g.fillStyle = '#fff1c9'; g.fillRect(p.x - 10, y + 1, 20 * (1 - p.reload / p.rl0), 2); }
}
const disk = (x, y, r, c) => { // a round blob with hard pixel edges
  r = Math.round(r); if (r < 1) return; const s = GLOW['d' + r + c] || (GLOW['d' + r + c] = (() => { const s = A.canvas(r * 2, r * 2), q = s.getContext('2d'); q.fillStyle = c; for (let i = 0; i < r * 2; i++) { const w = Math.round(Math.sqrt(r * r - (i + .5 - r) ** 2)); q.fillRect(r - w, i, w * 2, 1); } return s; })()); g.drawImage(s, Math.round(x) - r, Math.round(y) - r);
};
function light(x, y, r, c) { g.globalCompositeOperation = 'lighter'; g.drawImage(glowSprite(r, c), Math.round(x - r), Math.round(y - r)); g.globalCompositeOperation = 'source-over'; }
function drawFoe(e) {
  if (e.sub > 0) { g.fillStyle = '#2f86a0'; g.beginPath(); g.ellipse(e.x, e.y, 13 + Math.sin(G.t * 9) * 2, 5, 0, 0, TAU); g.fill(); g.fillStyle = '#7fd0d2'; g.fillRect(Math.round(e.x) - 6, Math.round(e.y) - 1, 5, 1); g.fillRect(Math.round(e.x) + 2, Math.round(e.y) + 1, 5, 1); return; }
  const look = lookOf(e), c = foeFrame(e), key = foeKey(e); shadow(e.x, e.y, e.r);
  if (e.down > 0) { g.save(); g.translate(Math.round(e.x) + (e.down < .7 ? rand(-1, 1) : 0), Math.round(e.y) - 6); g.rotate(e.left ? -Math.PI / 2 : Math.PI / 2); g.drawImage(e.hit > 0 ? white(c, key) : c, -Math.round(c.width / 2), -Math.round(c.height / 2)); g.restore(); g.fillStyle = A.OUT; g.fillRect(e.x - 13, e.y + 6, 26, 3); g.fillStyle = '#b9d6d2'; g.fillRect(e.x - 12, e.y + 7, 24 * e.down / 2.4, 1); return; }
  if (e.k === 'cop' && e.wind > 0) { g.save(); g.translate(e.x, e.y - 4); g.rotate(Math.atan2(e.jy, e.jx)); g.fillStyle = 'rgba(216,67,79,.3)'; g.fillRect(8, -9, 150, 18); g.fillStyle = 'rgba(255,122,107,.6)'; g.fillRect(8, -9, 150 * (1 - e.wind / e.w0), 18); g.restore(); }
  if (e.elite) { light(e.x, e.y - 14, 46, '255,200,90'); g.save(); g.translate(e.x, e.y); g.scale(ELITE.size, ELITE.size); g.translate(-e.x, -e.y); }
  const x = e.x + (e.wind > 0 || e.gape > 0 ? rand(-1.5, 1.5) : 0); bent(e.hit > 0 || e.fuse > 0 && Math.floor(e.fuse * 12) % 2 ? white(c, key) : c, x, e.y + 2, e.left, foeBend(e), !FOES[e.k].fly && !FOES[e.k].boss && e.k !== 'da' && wet(e.x, e.y) ? 8 : 0); if (e.elite) g.restore();
  if (FOES[e.k].boss) bossFx(e);
  if (e.stun > 0) for (let i = 0; i < 3; i++) { g.fillStyle = '#ffe07a'; g.fillRect(e.x + Math.cos(G.t * 6 + i * 2.1) * 9, e.y - c.height - 2 + Math.sin(G.t * 6 + i * 2.1) * 3, 2, 2); }
  if (!FOES[e.k].boss && e.hp < e.max) { g.fillStyle = A.OUT; g.fillRect(e.x - 9, e.y + 4, 18, 3); g.fillStyle = '#d8434f'; g.fillRect(e.x - 8, e.y + 5, 16 * Math.max(0, e.hp / e.max), 1); }
}
// darkness: a layer of night colour with a hole of light around everything that shines, multiplied over the scene
let nightC = null;
const NIGHT = { mau: [138, 84, 104], mua: [58, 80, 124], suong: [84, 102, 132] }, DAWN = [[232, 172, 160], [255, 244, 222]];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), rgb = c => `rgb(${c.map(Math.round)})`;
function dusk(cx, cy) {
  const p = G.p, d = G.day, moon = Math.min(1, (G.night - 1) / (LAST_NIGHT - 1)), dark = MAP.night || NIGHT[G.mood] || mix([62, 78, 134], [92, 112, 164], moon); // the fuller the moon, the brighter the night
  if (!nightC || nightC.width !== W || nightC.height !== H) nightC = A.canvas(W, H);
  const q = nightC.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; q.fillStyle = rgb(d < .5 ? mix(dark, DAWN[0], d * 2) : mix(DAWN[0], DAWN[1], d * 2 - 1)); q.fillRect(0, 0, W, H);
  if (d < 1) {
    q.globalCompositeOperation = 'lighter';
    const lit = (x, y, r, c, a = 1) => { if (x < cx - r || x > cx + W + r || y < cy - r || y > cy + H + r) return; q.globalAlpha = a * (1 - d); q.drawImage(beam(r, c), Math.round(x - cx - r), Math.round(y - cy - r)); };
    if (G.event) eventOn().lights(lit);
    for (const [x, y] of VILLAGE.lamps) lit(x, y - 20, 104, '255,196,120', .92 + .08 * Math.sin(G.t * 5 + x)); if (G.map === 'dinh') lit(970, 475, 130, '255,196,120');
    lit(p.x, p.y - 10, 120, '225,200,165', .85); if (p.flash > 0) lit(p.x + Math.cos(p.aim) * 28, p.y - 11 + Math.sin(p.aim) * 28, 90, '255,215,140');
    for (const e of G.foes) if (!(e.sub > 0)) { const f = FOES[e.k]; if (e.k === 'troi') lit(e.x, e.y - 14, 52, '110,235,225'); else if (e.k === 'den') lit(e.x, e.y - 14, 60, '255,180,90'); else lit(e.x, e.y - 14, f.boss ? 100 : 40, e.elite ? '255,210,130' : '190,190,205', .9); }
    for (const o of G.drops) lit(o.x, o.y - 8, 24, '255,225,150', .7); for (const o of G.fires) lit(o.x, o.y - 5, 42, '255,150,70'); for (const o of G.pools) lit(o.x, o.y, 44, '150,220,90', .8); for (const o of G.warn) lit(o.x, o.y, Math.ceil(o.r / 10) * 15, '255,150,140');
    for (const s of G.shots) lit(s.x, s.y, 26, s.rk ? RANKS[s.rk].l : s.k === 'ot' ? '255,130,90' : '255,225,150', .8); for (const b of G.beams) { lit(b.x, b.y, 60, '255,190,190', 1 - b.t / b.l); if (!b.ring) lit(b.x2, b.y2, 60, '255,190,190', 1 - b.t / b.l); }
    if (G.story) { spotLights(lit); for (const o of G.cast) lit(o.x, o.y - 14, 70, '225,200,165'); } if (G.ev) lit(G.ev.x, G.ev.y - 12, 70, '170,235,160'); for (const o of G.booms) { const k = (1 - o.t / o.l) * (calm ? .5 : 1); lit(o.x, o.y, o.r * 4, '255,190,110', k); lit(o.x, o.y, o.r * 2, '255,235,190', k); }
  }
  q.globalAlpha = 1; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(nightC, 0, 0);
  if (d > 0) { const s = g.createLinearGradient(W, 0, W * .25, H); s.addColorStop(0, `rgba(255,190,110,${.2 * d})`); s.addColorStop(1, `rgba(255,190,110,${.06 * d})`); g.globalCompositeOperation = 'lighter'; g.fillStyle = s; g.fillRect(0, 0, W, H); } // sunlight from the upper right
  g.restore();
}
const beam = (r, c) => GLOW['b' + r + c] || (GLOW['b' + r + c] = (() => { const s = A.canvas(r * 2, r * 2), q = s.getContext('2d'), k = q.createRadialGradient(r, r, 0, r, r, r); k.addColorStop(0, `rgba(${c},.9)`); k.addColorStop(.45, `rgba(${c},.5)`); k.addColorStop(1, `rgba(${c},0)`); q.fillStyle = k; q.fillRect(0, 0, r * 2, r * 2); return s; })());
// cast shadows: each sprite's outline laid flat on the ground, away from the sun by day and from the nearest lantern or blast by night
const DARK = new WeakMap(), SHADE = '#1e1834'; let shadeC = null;
const outline = c => { let s = DARK.get(c); if (!s) { s = A.canvas(c.width, c.height); const q = s.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = SHADE; q.fillRect(0, 0, c.width, c.height); DARK.set(c, s); } return s; };
const lampPost = () => GLOW['post' + MAP.lamp] || (GLOW['post' + MAP.lamp] = (() => { const s = A.canvas(14, 34), q = s.getContext('2d'); q.fillRect(6, 0, 2, 34); q.drawImage(lampArt(), 0, 0); return s; })());
function casts(cx, cy) {
  const d = G.day, p = G.p, all = [], near = (x, y, m = 90) => x > cx - m && x < cx + W + m + 60 && y > cy - m && y < cy + H + 120;
  const add = (c, x, y, w = c.width, h = c.height, left = false, up = 0) => { if (near(x, y)) all.push([c, x, y, w, h, left, up]); };
  for (const o of VILLAGE.props) add(propArt(o), o.x, o.y); for (const o of G.boxes) add(propArt(o), o.x, o.y);
  if (d > 0) for (const [x, y] of VILLAGE.lamps) add(lampPost(), x, y);
  for (const e of G.foes) if (!(e.sub > 0) && !(e.down > 0) && e.k !== 'troi') { const c = foeFrame(e), b = foeBend(e), z = e.elite ? ELITE.size : 1; add(c, e.x, e.y, c.width * z * b.sx, c.height * z * b.sy, e.left, b.hop); } // a will-o'-the-wisp has no shadow
  for (const k in G.saved) if (k !== G.hero) add(A.npc(k, Math.floor(G.t * 2)), MAP.home[0] + FOLK[k].x, MAP.home[1] + FOLK[k].y, undefined, undefined, k === 'do'); if (G.ev) add(A.npc(G.ev.id, Math.floor(G.t * 5)), G.ev.x, G.ev.y, undefined, undefined, p.x < G.ev.x);
  if (!(p.roll > 0)) add(heroFrame(), p.x, p.y, undefined, undefined, Math.cos(p.aim) < 0); add(petFrame(), G.dog.x, G.dog.y, 26, 29, !G.dog.left, petUp());
  const lay = (q, [c, x, y, w, h, left, up], vx, vy, ox, oy) => { q.setTransform(left ? -1 : 1, 0, -vx, -vy, Math.round(x + vx * up - ox), Math.round(y - 1 + vy * up - oy)); q.drawImage(outline(c), -w / 2, -h, w, h); };
  if (d > 0) { // one sheet for the sun, so shadows that overlap do not get darker
    if (!shadeC || shadeC.width !== W || shadeC.height !== H) shadeC = A.canvas(W, H); const q = shadeC.getContext('2d'), far = .85 + (1 - d) * 1.1; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, W, H); q.imageSmoothingEnabled = false;
    for (const o of all) lay(q, o, -.8 * far, .42 * far, cx, cy); g.globalAlpha = .4 * d; g.drawImage(shadeC, cx, cy); g.globalAlpha = 1;
  }
  if (d < 1) {
    const src = VILLAGE.lamps.filter(([x, y]) => near(x, y, 130)).map(([x, y]) => [x, y, 130, .5]); if (G.map === 'dinh') src.push([970, 500, 150, .5]); for (const b of G.booms) src.push([b.x, b.y, b.r * 4, .75 * (1 - b.t / b.l)]);
    g.save(); for (const o of all) { let best = null, a = .03; for (const [x, y, r, v] of src) { const k = (1 - Math.hypot(o[1] - x, o[2] - y) / r) * v; if (k > a && Math.hypot(o[1] - x, o[2] - y) > 9) { a = k; best = [x, y]; } } if (!best) continue; const dx = o[1] - best[0], dy = o[2] - best[1], n = Math.hypot(dx, dy), l = Math.min(1.25, .45 + n / 120); g.globalAlpha = Math.min(.5, a * 1.3) * (1 - d); lay(g, o, dx / n * l, dy / n * l * .6, cx, cy); } g.restore();
  }
}
// shafts of sun or moonlight, dust in the sun, fireflies at night, glints on water
const shaft = c => GLOW['s' + c] || (GLOW['s' + c] = (() => { const s = A.canvas(48, 128), q = s.getContext('2d'), im = q.createImageData(48, 128), rgbs = c.split(',').map(Number); for (let y = 0; y < 128; y++) for (let x = 0; x < 48; x++) { const i = (y * 48 + x) * 4; im.data.set(rgbs, i); im.data[i + 3] = 255 * Math.sin((x + .5) / 48 * Math.PI) ** 1.6 * (1 - y / 128) ** .8; } q.putImageData(im, 0, 0); return s; })());
const loopAt = (v, m) => ((v % m) + m) % m;
function shine(cx, cy) {
  const d = G.day, t = G.t, m = G.mood, moon = Math.min(1, (G.night - 1) / (LAST_NIGHT - 1)), wood = G.map === 'tram'; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'lighter';
  const rays = (n, c, a, tilt, from) => { const span = W + H, s = shaft(c); g.imageSmoothingEnabled = true; for (let i = 0; i < n; i++) { const x = loopAt(i * span / n + (i % 3) * 17 - cx * .5, span) - (from < 0 ? H : 0), w = 34 + i * 29 % 46; g.save(); g.globalAlpha = Math.max(0, a * (.62 + .38 * Math.sin(t * .45 + i * 2.1))); g.translate(x, -24); g.rotate(tilt); g.drawImage(s, -w / 2, 0, w, H * 1.75); g.restore(); } g.imageSmoothingEnabled = false; };
  if (d > 0) rays(wood ? 9 : 7, '255,222,150', .34 * d, .82, 1);
  if (d < 1 && m !== 'mua' && m !== 'suong') rays(4, m === 'mau' ? '255,90,100' : '140,175,240', (.07 + .11 * moon) * (1 - d), -.6, -1);
  if (d > 0) for (let i = 0; i < 26; i++) { const x = loopAt(i * 71.3 + Math.sin(t * .3 + i) * 14 - t * 5 - cx, W), y = loopAt(i * 43.7 + Math.cos(t * .4 + i * 2) * 9 + t * 3 - cy, H); g.globalAlpha = d * (.35 + .35 * Math.sin(t * 1.3 + i * 2.7)); g.fillStyle = '#ffe9b0'; g.fillRect(Math.round(x), Math.round(y), 1 + i % 2, 1 + i % 2); }
  if (d < 1 && G.map !== 'cho' && !MAP.snow && m !== 'mua') for (let i = 0; i < (wood ? 20 : 12); i++) { // fireflies
    const x = Math.round(loopAt(i * 97.1 + Math.sin(t * .5 + i * 1.3) * 26 - cx, W + 30) - 15), y = Math.round(loopAt(i * 61.9 + Math.sin(t * .7 + i * 2.1) * 16 - cy, H + 30) - 15), k = Math.max(0, Math.sin(t * 1.1 + i * 1.9)) * (1 - d); if (k < .05) continue; g.globalAlpha = k; g.drawImage(glowSprite(9, '190,235,110'), x - 9, y - 9); g.fillStyle = '#e6f7a0'; g.fillRect(x, y, 1, 1);
  }
  const water = (x, y) => inPond(x, y, -6) || wet(x, y) || !!MAP.ice?.(x, y); g.fillStyle = d > .5 ? '#fff4cf' : '#a9c8ee';
  if (PONDS.length || MAP.wet || MAP.ice) for (let j = Math.floor(cy / 38); j <= (cy + H) / 38; j++) for (let i = Math.floor(cx / 44); i <= (cx + W) / 44; i++) { const h = loopAt(i * 73 + j * 131, 97), k = Math.sin(t * 1.6 + h); if (k < .55) continue; const x = i * 44 + h % 37, y = j * 38 + h * 7 % 31; if (!water(x, y)) continue; g.globalAlpha = (k - .55) * (d > .5 ? 1.7 : .9); const w = 3 + h % 5; g.fillRect(Math.round(x - cx), Math.round(y - cy), w, 1); g.fillRect(Math.round(x - cx) + 2, Math.round(y - cy) + 2, w - 2, 1); }
  g.restore();
}
function draw() {
  animate();
  const cx = Math.round(cam.x + (G.shake ? rand(-G.shake, G.shake) / 2 : 0)), cy = Math.round(cam.y + (G.shake ? rand(-G.shake, G.shake) / 2 : 0)), p = G.p;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0c2630'; g.fillRect(0, 0, W, H); g.translate(-cx, -cy);
  g.drawImage(GROUND, clamp(cx, 0, WW), clamp(cy, 0, WH), W, H, clamp(cx, 0, WW), clamp(cy, 0, WH), W, H);
  if (G.flood) { g.fillStyle = 'rgba(38,98,132,.62)'; for (const [a, b, c, d] of PONDS) { g.beginPath(); g.ellipse(a, b, c + G.flood, d + G.flood, 0, 0, TAU); g.fill(); } }
  for (const q of G.scorch) { const k = Math.min(1, q.t / 4); g.fillStyle = `rgba(20,16,24,${.42 * k})`; g.beginPath(); g.ellipse(q.x, q.y, q.r, q.r * .62, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(q.x + 2, q.y, q.r * .6, q.r * .36, 0, 0, TAU); g.fill(); if (q.t > 10) { g.fillStyle = `rgba(232,116,59,${(q.t - 10) / 2})`; for (let i = 0; i < 7; i++) g.fillRect(Math.round(q.x + Math.cos(i * 2.4) * q.r * .13 * i), Math.round(q.y + Math.sin(i * 2.4) * q.r * .08 * i), 2, 2); } }
  drawShrineRing(); if (MAP.snow) drawTracks(); casts(cx, cy); for (const e of G.foes) if (FOES[e.k].boss) bossMarks(e);
  const see = (x, y, w = 60, h = 110) => x > cx - w && x < cx + W + w && y > cy - 20 && y < cy + H + h, list = [];
  for (const q of G.warn) if (q.t > 0) { g.fillStyle = `rgba(216,67,79,${.18 + .3 * (1 - q.t / q.t0)})`; g.beginPath(); g.ellipse(q.x, q.y, q.r, q.r * .7, 0, 0, TAU); g.fill(); g.strokeStyle = '#ff7a6b'; g.beginPath(); g.ellipse(q.x, q.y, q.r * (1 - q.t / q.t0), q.r * .7 * (1 - q.t / q.t0), 0, 0, TAU); g.stroke(); }
  for (const q of G.waves) if (q.r > 0) { g.strokeStyle = '#ffe07a'; g.lineWidth = 5; g.globalAlpha = 1 - q.r / q.max * .6; g.beginPath(); g.arc(q.x, q.y, q.r, 0, TAU); g.stroke(); g.globalAlpha = 1; g.lineWidth = 1; }
  for (const q of G.pools) if (see(q.x, q.y)) { const k = Math.min(1, q.t); g.globalAlpha = .75 * k; g.fillStyle = '#5b8a35'; g.beginPath(); g.ellipse(q.x, q.y, q.r, q.r * .7, 0, 0, TAU); g.fill(); g.fillStyle = '#93bf47'; g.beginPath(); g.ellipse(q.x, q.y, q.r - 3, q.r * .7 - 3, 0, 0, TAU); g.fill(); g.fillStyle = '#cfe573'; for (let i = 0; i < 4; i++) { const b = (G.t * 1.3 + i * .27 + q.x) % 1; g.fillRect(Math.round(q.x + Math.cos(i * 1.9) * 13), Math.round(q.y + Math.sin(i * 1.9) * 8 - b * 5), 3, 3); } g.globalAlpha = 1; }
  for (const q of G.fires) if (see(q.x, q.y)) { const h = 5 + Math.sin(G.t * 14 + q.x) * 2, k = Math.min(1, q.t); g.fillStyle = '#d8434f'; g.fillRect(Math.round(q.x) - 4, Math.round(q.y - h * k), 8, Math.ceil(h * k) + 1); g.fillStyle = '#f2ae3d'; g.fillRect(Math.round(q.x) - 2, Math.round(q.y - h * 1.4 * k), 5, Math.ceil(h * 1.4 * k)); g.fillStyle = '#ffe07a'; g.fillRect(Math.round(q.x) - 1, Math.round(q.y - h * .7 * k), 2, 3); }
  if (p.buff.toi > 0) { g.fillStyle = 'rgba(255,250,234,.16)'; g.beginPath(); g.arc(p.x, p.y - 6, 46, 0, TAU); g.fill(); }
  if (p.buff.nhang > 0) { g.strokeStyle = 'rgba(255,163,181,.5)'; g.beginPath(); g.arc(p.x, p.y - 6, 130, 0, TAU); g.stroke(); }
  for (const o of VILLAGE.props) if (see(o.x, o.y, 100, 210)) list.push([o.y, () => { const c = propArt(o), hide = !CROSS.on && p.y < o.y - 4 && p.y > o.y - c.height && Math.abs(p.x - o.x) < c.width / 2; if (hide) g.globalAlpha = .5; if (o.p === 'cua') drawGate(o, G.gate); else A.put(g, c, o.x, o.y); g.globalAlpha = 1; }]);
  for (const o of G.boxes) if (see(o.x, o.y)) list.push([o.y, () => A.put(g, propArt(o), o.x, o.y)]);
  for (const [x, y] of VILLAGE.lamps) if (see(x, y, 50, 60)) list.push([y, () => { g.fillStyle = '#5b3831'; g.fillRect(x - 1, y - 30, 2, 30); const c = lampArt(); g.drawImage(c, x - (c.width >> 1), y - 34); }]);
  for (const d of G.drops) if (see(d.x, d.y) && !(d.t > 24 && !d.stay && !d.pull && Math.floor(d.t * 6) % 2)) list.push([d.y, () => { if (d.pet) return drawFound(d); if (d.gun) { const up = Math.round(Math.sin(G.t * 3 + d.x) * 2) + 6; shadow(d.x, d.y + 2, 14); g.drawImage(gunArt(d.gun.id, d.gun.rk), Math.round(d.x) - 24, Math.round(d.y) - 20 - up); aura(d.gun, Math.round(d.x) - 23, Math.round(d.y) - 19 - up, 46, 22); return; } const z = ['xu', 'xau', 'tim'].includes(d.id) ? 13 : 19, up = Math.round(Math.sin(G.t * 4 + d.x) * 2) + 3; shadow(d.x, d.y + 2, z * .32); if (z > 13) light(d.x, d.y - 8, 20, '255,225,150'); g.drawImage(A.item(d.id), Math.round(d.x - z / 2), Math.round(d.y - z - up + 3), z, z); }]);
  for (const e of G.foes) if (see(e.x, e.y)) list.push([e.y, () => drawFoe(e)]);
  for (const q of G.warn) if (q.t <= 0 && !q.gift) list.push([q.y, () => { const h = 26 * Math.min(1, (q.t + .35) / .2); for (const [a, k] of [[-8, .7], [0, 1], [8, .8]]) { g.fillStyle = A.OUT; g.fillRect(q.x + a - 3, q.y - h * k - 1, 7, h * k + 1); g.fillStyle = '#8c5a43'; g.fillRect(q.x + a - 2, q.y - h * k, 5, h * k); g.fillStyle = '#b98157'; g.fillRect(q.x + a - 2, q.y - h * k, 1, h * k); } }]);
  for (const k in G.saved) if (k !== G.hero) { const x = MAP.home[0] + FOLK[k].x, y = MAP.home[1] + FOLK[k].y; if (see(x, y)) list.push([y, () => { shadow(x, y, 9); flip(A.npc(k, Math.floor(G.t * 2)), x, y + 2, k === 'do'); }]); }
  if (G.ev) { const v = G.ev; list.push([v.y, () => { shadow(v.x, v.y, 9); light(v.x, v.y - 12, 46, '143,224,122'); flip(A.npc(v.id, Math.floor(G.t * 5)), v.x, v.y + 2 - (v.free ? Math.abs(Math.sin(G.t * 7)) * 5 : 0), p.x < v.x); if (!v.free) { g.fillStyle = A.OUT; g.fillRect(v.x - 13, v.y - 44, 26, 4); g.fillStyle = '#8fe07a'; g.fillRect(v.x - 12, v.y - 43, 24 * v.t / D().save, 2); } }]); }
  roadList(list, see); shrineList(list, see); if (G.story) storyList(list, see); if (CROSS.on) list.push([Math.max(p.y, (CROSS.on === 1 ? CROSS.at : MAP.gate)[1] + 1), crossHero]); else list.push([p.y, drawHero], [G.dog.y, drawPet]);
  list.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
  for (const q of G.puffs) if (q.k === 'smoke') { const k = q.t / q.l; g.globalAlpha = .7 * (1 - k); disk(q.x, q.y, q.r * (.6 + k * .8), q.c); disk(q.x - q.r * .2, q.y - q.r * .25, q.r * (.35 + k * .4), '#c9ccd4'); } g.globalAlpha = 1;
  dusk(cx, cy); shine(cx, cy);
  g.globalAlpha = 1 - G.day * .8; for (const [x, y] of VILLAGE.lamps) if (see(x, y, 60, 90)) light(x, y - 24, 46, '255,190,90'); if (G.map === 'dinh' && see(970, 490, 100)) light(970, 475, 62, '255,190,90'); g.globalAlpha = 1; if (G.over) light(MAP.shop[0], MAP.shop[1] - 30, 78, '255,200,110'); gateGlow(); roadGlow(); shrineGlow(); if (G.event) eventOver(cx, cy, see);
  for (const q of G.booms) { const k = q.t / q.l; if (k < .2) { g.globalAlpha = k < .1 ? 1 : .55; disk(q.x, q.y, q.r * (.45 + k * 1.6), k < .1 ? '#fffaea' : '#ffe07a'); } g.globalAlpha = 1 - k; g.strokeStyle = '#ffe9b0'; g.lineWidth = Math.max(1, 5 * (1 - k)); g.beginPath(); g.ellipse(q.x, q.y, q.r * (.3 + .95 * Math.sqrt(k)), q.r * (.3 + .95 * Math.sqrt(k)) * .72, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; g.lineWidth = 1; }
  for (const q of G.puffs) if (q.k !== 'smoke') { const k = q.t / q.l; if (q.k === 'pop') { disk(q.x, q.y, q.r * (.5 + k * .5), k < .5 ? '#fffaea' : q.c); continue; } const i = Math.min(5, k * 6 | 0), r = q.r * (1 - k * .65); disk(q.x, q.y, r, HOT[Math.min(5, i + 1)]); if (i < 4) disk(q.x, q.y + r * .15, r * .6, HOT[i]); }
  drawRanked(); drawAuras(); drawCuts(); drawFlares();
  for (const s of G.shots) {
    if (s.rk && s.k !== 'bomb') { drawShot(s); continue; }
    if (s.k !== 'bomb' && s.k !== 'no') { const v = Math.hypot(s.vx, s.vy) || 1, tail = s.k === 'loi' ? 10 : 16, c = SHOW[s.k].c[1]; for (const [a, b, o] of [[.45, 2, .55], [1, 1, .3]]) { g.strokeStyle = c; g.globalAlpha = o; g.lineWidth = b; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx / v * tail * a, s.y - s.vy / v * tail * a); g.stroke(); } g.globalAlpha = 1; g.lineWidth = 1; }
    if (s.k === 'bomb') { const up = Math.sin(s.fuse / s.f0 * Math.PI) * 34; shadow(s.x, s.y + 12, 6); if (s.corn) { disk(s.x, s.y - up, 5, A.OUT); disk(s.x, s.y - up, 4, s.hot ? '#ff7a6b' : '#ffe07a'); disk(s.x - 1, s.y - up - 1, 2, '#fffaea'); continue; } if (s.rk) light(s.x, s.y + 4 - up, 20, RANKS[s.rk].l); g.drawImage(A.item('no'), s.x - 8, s.y - 4 - up, 16, 16); continue; }
    const c = { ong: '#dde48a', bap: '#fffaea', ot: '#ff7a6b', no: '#8fe0d2', loi: '#5b3831' }[s.k], z = s.k === 'loi' ? 8 : s.k === 'ong' ? 4 : 3;
    if (s.k === 'no') { g.strokeStyle = 'rgba(143,224,210,.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - Math.cos(s.a) * 30, s.y - Math.sin(s.a) * 30); g.stroke(); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - Math.cos(s.a) * 15, s.y - Math.sin(s.a) * 15); g.stroke(); g.lineWidth = 1; }
    else { g.fillStyle = A.OUT; g.fillRect(Math.round(s.x) - z / 2 - 1, Math.round(s.y) - z / 2 - 1, z + 2, z + 2); g.fillStyle = c; g.fillRect(Math.round(s.x) - z / 2, Math.round(s.y) - z / 2, z, z); }
  }
  for (const s of G.bad) if (s.bag) { const up = Math.sin(s.t / s.t0 * Math.PI) * 50, tx = s.x + s.vx * s.t, ty = s.y + s.vy * s.t, tr = 18 * (1 - s.t / s.t0 * .6); g.strokeStyle = '#ff7a6b'; g.lineWidth = 2; g.beginPath(); g.ellipse(tx, ty, tr, tr * .7, 0, 0, TAU); g.stroke(); g.lineWidth = 1; shadow(s.x, s.y + 10, 9); g.fillStyle = A.OUT; g.beginPath(); g.arc(s.x, s.y - up, 11, 0, TAU); g.fill(); g.fillStyle = '#e3bd6c'; g.beginPath(); g.arc(s.x, s.y - up, 10, 0, TAU); g.fill(); g.fillStyle = A.OUT; g.fillRect(s.x - 5, s.y - up - 2, 3, 3); g.fillRect(s.x + 2, s.y - up - 2, 3, 3); }
    else if (s.venom) { const up = Math.sin(s.t / s.t0 * Math.PI) * 36, x = Math.round(s.x), y = Math.round(s.y - up); shadow(s.x, s.y + 6, 5); g.fillStyle = A.OUT; g.fillRect(x - 5, y - 5, 10, 10); g.fillStyle = '#93bf47'; g.fillRect(x - 4, y - 4, 8, 8); g.fillStyle = '#cfe573'; g.fillRect(x - 3, y - 3, 3, 3); }
    else if (s.seed) { g.fillStyle = A.OUT; g.fillRect(s.x - 4, s.y - 4, 8, 8); g.fillStyle = '#f0688d'; g.fillRect(s.x - 3, s.y - 3, 6, 6); g.fillStyle = '#ffa3b5'; g.fillRect(s.x - 3, s.y - 3, 2, 2); }
    else if (s.snow) { disk(s.x, s.y, 5, A.OUT); disk(s.x, s.y, 4, '#e6f2fb'); disk(s.x - 1, s.y - 1, 2, '#ffffff'); }
    else { const d = Math.hypot(s.vx, s.vy); g.strokeStyle = '#fbe3a0'; g.lineWidth = 3; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx / d * 11, s.y - s.vy / d * 11); g.stroke(); g.lineWidth = 1; }
  for (const b of G.beams) { if (b.rk) { drawBeam(b); continue; } g.strokeStyle = b.c; g.globalAlpha = 1 - b.t / b.l; g.lineWidth = 3; g.beginPath(); if (b.ring) g.arc(b.x, b.y, b.ring * (.3 + .7 * b.t / b.l), 0, TAU); else { g.moveTo(b.x, b.y); if (b.zig) for (let i = 1; i < 7; i++) g.lineTo(b.x + (b.x2 - b.x) * i / 7 + rand(-9, 9), b.y + (b.y2 - b.y) * i / 7); g.lineTo(b.x2, b.y2); } g.stroke(); if (!b.ring) { g.strokeStyle = '#fffaea'; g.lineWidth = 1; g.stroke(); } g.globalAlpha = 1; g.lineWidth = 1; }
  for (const q of G.gone) { g.save(); g.globalAlpha = 1 - q.t / q.s; g.translate(q.x, q.y - q.c.height / 2); g.rotate(q.t * 5 * (q.left ? -1 : 1)); g.drawImage(q.c, -q.c.width / 2, -q.c.height / 2); g.restore(); }
  for (const f of G.fx) { g.fillStyle = f.c; g.fillRect(Math.round(f.x), Math.round(f.y), f.z || 2, f.z || 2); }
  for (const n of G.nums) A.num(g, n.s, Math.round(n.x - String(n.s).length * 2 * n.k), Math.round(n.y), n.k, n.c);
  weather(cx, cy); g.setTransform(1, 0, 0, 1, 0, 0); hud(cx, cy);
}
let fogC = null;
const hole = r => GLOW['h' + r] || (GLOW['h' + r] = (() => { const s = A.canvas(r * 2, r * 2), q = s.getContext('2d'), k = q.createRadialGradient(r, r, r * .35, r, r, r); k.addColorStop(0, '#000'); k.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = k; q.fillRect(0, 0, r * 2, r * 2); return s; })());
function weather(cx, cy) {
  const m = MOODS[G.mood] || {}, cyc = G.nt % 40, fog = G.mood === 'suong' ? 1 : MAP.fogs ? clamp(Math.min(cyc - 28, 40 - cyc) / 2, 0, 1) : 0; if (MAP.snow) { g.setTransform(1, 0, 0, 1, 0, 0); snowfall(g, W, H, G.t, { x: cx, y: cy, many: 1.1 }); } if (G.over) return; g.setTransform(1, 0, 0, 1, 0, 0);
  if (m.tint) { g.fillStyle = m.tint; g.fillRect(0, 0, W, H); }
  if (G.mood === 'mua') { g.strokeStyle = 'rgba(190,225,240,.4)'; g.beginPath(); for (let i = 0; i < W * H / 1500; i++) { const x = (i * 97.3 + G.t * 90 - cx * .9) % W, y = (i * 53.7 + G.t * (330 + i % 5 * 25) - cy * .9) % H, a = (x + W) % W, b = (y + H) % H; g.moveTo(a, b); g.lineTo(a + 2, b + 8); } g.stroke(); }
  if (fog > 0) {
    if (!fogC || fogC.width !== W || fogC.height !== H) fogC = A.canvas(W, H); const q = fogC.getContext('2d'); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, W, H); q.fillStyle = 'rgba(82,108,130,.93)'; q.fillRect(0, 0, W, H);
    q.fillStyle = 'rgba(128,158,176,.35)'; for (let i = 0; i < 9; i++) { const x = ((i * 137 + G.t * (6 + i) - cx) % (W + 240) + W + 240) % (W + 240) - 120, y = ((i * 89 - cy) % (H + 80) + H + 80) % (H + 80) - 40; q.beginPath(); q.ellipse(x, y, 90, 16, 0, 0, TAU); q.fill(); }
    q.globalCompositeOperation = 'destination-out'; const cut = (x, y, r) => q.drawImage(hole(r), Math.round(x - cx - r), Math.round(y - cy - r)); cut(G.p.x, G.p.y - 10, 112); for (const [x, y] of VILLAGE.lamps) if (x > cx - 80 && x < cx + W + 80 && y > cy - 80 && y < cy + H + 110) cut(x, y - 16, 78); if (G.ev) cut(G.ev.x, G.ev.y - 10, 78); if (shrineHere()) cut(G.shrine.x, G.shrine.y - 20, 78); if (G.story) spotLights((x, y) => cut(x, y, 60));
    g.globalAlpha = fog; g.drawImage(fogC, 0, 0); g.fillStyle = 'rgba(216,67,79,.75)'; for (const e of G.foes) if (!(e.sub > 0)) { const x = Math.round(e.x - cx), y = Math.round(e.y - cy - e.r * 1.4); g.fillRect(x - 4, y, 2, 2); g.fillRect(x + 2, y, 2, 2); }
    g.globalAlpha = 1;
  }
}
const moonNow = () => { const c = A.moon(Math.min(LAST_NIGHT, G.night)), m = MOODS[G.mood]; return !m ? c : GLOW['m' + G.night + G.mood] || (GLOW['m' + G.night + G.mood] = (() => { const s = A.canvas(c.width, c.height), q = s.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = m.moon; q.fillRect(0, 0, 99, 99); return s; })()); };
// on-screen controls: a walking stick on the left, a fire button on the right, round buttons beside it
let padKey = '';
const knob = (s, x, y) => { const d = Math.max(1, Math.hypot(s.dx, s.dy) / 40); return [x + s.dx / d, y + s.dy / d]; };
const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x / S, y / S, r / S, 0, TAU); g.fill(); }, edge = (x, y, r, c) => { g.strokeStyle = c; g.lineWidth = 1.5; g.beginPath(); g.arc(x / S, y / S, r / S, 0, TAU); g.stroke(); g.lineWidth = 1; };
function touchStick() { const l = sticks.l, x = l ? l.x0 : 76, y = l ? l.y0 : innerHeight - 84; disc(x, y, 50, l ? 'rgba(12,38,48,.4)' : 'rgba(12,38,48,.28)'); edge(x, y, 50, 'rgba(255,241,201,.55)'); disc(...(l ? knob(l, x, y) : [x, y]), 21, l ? 'rgba(255,241,201,.85)' : 'rgba(255,241,201,.5)'); }
function touchPad(cd) {
  const w = innerWidth, h = innerHeight, r = sticks.r, rx = r ? r.x0 : w - 74, ry = r ? r.y0 : h - 84; touchStick();
  disc(rx, ry, 46, r ? 'rgba(216,67,79,.8)' : 'rgba(216,67,79,.5)'); edge(rx, ry, 46, 'rgba(255,241,201,.8)'); const [ax, ay] = r ? knob(r, rx, ry) : [rx, ry], q = 1 / S;
  edge(ax, ay, 13, '#fff1c9'); g.fillStyle = '#fff1c9'; for (const [a, b, c, d] of [[-22, -1.5, 13, 3], [9, -1.5, 13, 3], [-1.5, -22, 3, 13], [-1.5, 9, 3, 13]]) g.fillRect((ax + a) * q, (ay + b) * q, c * q, d * q);
  const now = G.guns[G.cur], other = G.guns[1 - G.cur], sec = Math.ceil(G.p.cd), wait = Math.ceil(now.ult), key = [now.id, now.rk, wait, other?.id, other?.rk, G.bombs, sec, lang, G.hero, bladeNow().id, bladeNow().rk].join(); if (key === padKey) return; padKey = key;
  const put = (id, art, label) => { $(id).innerHTML = `${art ? '<canvas></canvas>' : ''}<b>${label}</b>`; if (art) { const c = $(id).firstChild; c.width = art.width; c.height = art.height; c.getContext('2d').drawImage(art, 0, 0); } };
  put('bBlade', gunArt(bladeNow().id, bladeNow().rk), ''); $('bBlade').style.borderColor = RANKS[bladeNow().rk].c; put('bSwap', other && gunArt(other.id, other.rk), ''); put('bUlt', null, wait || 'Ulti'); $('bUlt').style.borderColor = RANKS[now.rk].c; $('bUlt').style.background = `conic-gradient(rgba(${RANKS[now.rk].l},.45) ${100 * (1 - wait / ultWait(now))}%,rgba(12,38,48,.62) 0)`; $('bUlt').classList.toggle('off', wait > 0); $('bSwap').hidden = !other; put('bBomb', A.item('no'), G.bombs); $('bBomb').classList.toggle('off', !G.bombs); put('bSkill', null, sec || T(HEROES[G.hero].s)); $('bSkill').classList.toggle('off', sec > 0);
}
const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
function vitals(narrow) { // face, health and coins
  const p = G.p;
  R(6, 6, 26, 26, A.OUT); R(7, 7, 24, 24, '#2f7d5c'); g.drawImage(A.hero(G.hero), 2, 0, 30, 24, 7, 9, 24, 20);
  const bw = narrow ? 62 : 84; R(35, 7, bw + 2, 12, A.OUT); R(36, 8, bw, 10, '#5a2436'); R(36, 8, bw * p.hp / maxHp(), 10, '#d8434f'); R(36, 8, bw * p.hp / maxHp(), 2, '#ff7a6b'); A.num(g, Math.ceil(p.hp) + '/' + maxHp(), 40, 11, 1);
  g.drawImage(A.item('xu'), 35, 20, 13, 13); A.num(g, G.coins, 50, 22, 2, '#ffe07a');
}
function hud(cx, cy) {
  const p = G.p, narrow = W < 330; vitals(narrow);
  let bx = 7; for (const k in p.buff) if (p.buff[k] > 0) { g.drawImage(A.item(k), bx, 36, 16, 16); R(bx, 53, 16, 3, A.OUT); R(bx + 1, 54, 14 * p.buff[k] / 8, 1, '#ffa3b5'); bx += 19; }
  const mw = narrow ? 52 : 72, mh = mw * .75, x0 = W - mw - 7, mx = narrow ? Math.round((97 + x0) / 2) - 1 : Math.round(W / 2), mz = narrow ? 24 : 28; // narrow: the moon sits between the health bar and the small map
  if (G.event) eventHud(mx, mz); else g.drawImage(moonNow(), mx - mz / 2, 4, mz, mz); const nl = G.night + (G.endless ? '' : '/' + LAST_NIGHT); if (!G.event) A.num(g, nl, mx - nl.length * 4 + 1, 32, 2, G.endless ? '#ffc42e' : undefined); goalHud();
  const foes = G.left + G.rush + G.foes.length + (G.bossDue || 0);
  R(x0 - 1, 6, mw + 2, mh + 2, A.OUT); g.drawImage(MINI, x0, 7, mw, mh); const k = mw / WW; g.strokeStyle = 'rgba(255,241,201,.6)'; g.strokeRect(x0 + cx * k + .5, 7 + cy * k + .5, W * k, H * k);
  if (G.event) R(x0 + MAP.heart[0] * k - 2, 7 + MAP.heart[1] * k - 3, 5, 5, '#8fe07a');
  for (const d of G.drops) if (!['xu', 'xau'].includes(d.id)) d.gun || d.pet ? R(x0 + d.x * k - 2, 7 + d.y * k - 2, 4, 4, RANKS[(d.gun || d.pet).rk].c) : d.id === 'oc' || d.id === 'qua' ? R(x0 + d.x * k - 1.5, 7 + d.y * k - 1.5, 3, 3, '#ff86a3') : R(x0 + d.x * k - .5, 7 + d.y * k - .5, 2, 2, '#ffe07a'); if (G.mood !== 'suong') for (const e of G.foes) R(x0 + e.x * k - 1, 7 + e.y * k - 1, FOES[e.k].boss || e.gun ? 4 : 2, FOES[e.k].boss || e.gun ? 4 : 2, e.elite || e.gift ? '#ffb347' : e.gun && !FOES[e.k].boss ? RANKS[e.gun.rk].c : '#ff5b6b'); R(x0 + p.x * k - 1, 7 + p.y * k - 1, 3, 3, '#fff');
  for (const q of spotsLeft()) R(x0 + q.x * k - 2, 7 + q.y * k - 2, 4, 4, '#ffb347');
  if (G.ev && G.t % .6 < .4) R(x0 + G.ev.x * k - 2, 7 + G.ev.y * k - 2, 4, 4, '#8fe07a');
  g.drawImage(A.foe('troi'), W - 46, mh + 10, 13, 16); A.num(g, foes, W - 30, mh + 13);
  if (G.boss && !G.boss.dead) { const w = Math.min(200, W - 40), x = (W - w) / 2, y = narrow ? 92 : 48; R(x - 1, y, w + 2, 8, A.OUT); R(x, y + 1, w, 6, '#4e2f63'); R(x, y + 1, w * G.boss.hp / G.boss.max, 6, '#f0688d'); }
  const arrow = (x, y, z, c) => { const a = Math.atan2(y - p.y, x - p.x); g.save(); g.translate(p.x - cx + Math.cos(a) * 46, p.y - 12 - cy + Math.sin(a) * 46); g.rotate(a); g.scale(z, z); g.fillStyle = A.OUT; g.beginPath(); g.moveTo(6, 0); g.lineTo(-5, -6); g.lineTo(-5, 6); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(4, 0); g.lineTo(-3, -4); g.lineTo(-3, 4); g.fill(); g.restore(); };
  { const s = shrineHere(); if (s) { if (G.t % .6 < .4) R(x0 + s.x * k - 2, 7 + s.y * k - 2, 4, 4, '#c9a2ff'); if (dist(s, p) > 60) arrow(s.x, s.y, 1.8 + Math.sin(G.t * 6) * .2, '#c9a2ff'); } if (roadOpen()) R(x0 + MAP.red[0] * k - 2, 7 + MAP.red[1] * k - 2, 4, 4, '#ff7a6b'); }
  if (G.les?.i === 4) arrow(...MAP.drum, 1.8 + Math.sin(G.t * 6) * .2, '#ffe07a');
  if (G.over && more()) { const [x, y] = MAP.shop; if (G.t % .8 < .5) R(x0 + x * k - 2, 7 + y * k - 2, 4, 4, '#ffb347'); if (gateReady()) R(x0 + MAP.gate[0] * k - 2, 7 + MAP.gate[1] * k - 2, 4, 4, '#8fd0ff'); if (gateFar()) arrow(...MAP.gate, 1.8 + Math.sin(G.t * 6) * .2, '#8fd0ff'); }
  const off = e => e.x < cx || e.y < cy || e.x > cx + W || e.y > cy + H;
  if (G.event) eventArrows(arrow, off);
  if (G.hurt > 0 || p.hp < maxHp() * .25 && !G.over) { const a = Math.max(G.hurt * 1.3, p.hp < maxHp() * .25 ? .16 + .08 * Math.sin(G.t * 5) : 0); for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(200,30,50,${a / 2.2})`; const z = 5 + i * 5; g.fillRect(0, 0, W, z); g.fillRect(0, H - z, W, z); g.fillRect(0, z, z, H - 2 * z); g.fillRect(W - z, z, z, H - 2 * z); } }
  if (G.flash > 0) { g.fillStyle = `rgba(255,250,234,${G.flash})`; g.fillRect(0, 0, W, H); }
  if (G.combo > 2) { const big = G.combo >= 25 ? 3 : 2; A.num(g, 'x' + G.combo, 8, 62, big, G.combo >= 50 ? '#ff86a3' : '#ffe07a'); R(8, 64 + big * 5, 40, 3, A.OUT); R(9, 65 + big * 5, 38 * Math.max(0, G.comboT / 2.6), 1, '#ffe07a'); }
  if (G.ev) { const v = G.ev, y = narrow ? 92 : 48, x = Math.round(W / 2) - 38; g.drawImage(A.npc(v.id), 4, 0, 26, 24, x - 4, y - 7, 22, 20); R(x + 20, y, 58, 7, A.OUT); R(x + 21, y + 1, 56 * (v.free ? 1 : v.t / D().save), 5, v.free || v.t > 15 ? '#8fe07a' : '#ff7a6b'); if (off(v)) arrow(v.x, v.y, 1.8 + Math.sin(G.t * 6) * .2, '#8fe07a'); }
  const spot = G.story && !G.over && nextSpot(); if (spot && dist(spot, p) > 60) arrow(spot.x, spot.y, 1.5, '#ffb347');
  // arrows to monsters out of view (the companion warns of them)
  G.foes.filter(e => e.x < cx || e.y < cy || e.x > cx + W || e.y > cy + H).slice(0, 8).forEach(e => { const a = Math.atan2(e.y - cy - H / 2, e.x - cx - W / 2), q = Math.min((W / 2 - 8) / Math.abs(Math.cos(a)), (H / 2 - 8) / Math.abs(Math.sin(a))); g.save(); g.translate(W / 2 + Math.cos(a) * q, H / 2 + Math.sin(a) * q); g.rotate(a); g.fillStyle = A.OUT; g.beginPath(); g.moveTo(6, 0); g.lineTo(-5, -6); g.lineTo(-5, 6); g.fill(); g.fillStyle = '#ff7a6b'; g.beginPath(); g.moveTo(4, 0); g.lineTo(-3, -4); g.lineTo(-3, 4); g.fill(); g.restore(); });
  const touch = isTouch(), o = G.guns[G.cur], other = G.guns[1 - G.cur], y = H - 34, x = Math.round(W / 2) - (touch ? 38 : 76);
  R(x, y, 56, 28, o.rk ? RANKS[o.rk].c : A.OUT); R(x + 1, y + 1, 54, 26, o.rk ? A.OUT : '#fff1c9'); if (o.rk) R(x + 2, y + 2, 52, 24, '#fff1c9'); g.drawImage(A.gun(o.id), x + 5, y + 3); if (!touch) { ultTile(x + 126, y + 6); bladeTile(x + 154, y + 6); R(x + 58, y + 6, 38, 22, other?.rk ? RANKS[other.rk].c : A.OUT); R(x + 59, y + 7, 36, 20, '#28566a'); if (other) g.drawImage(A.gun(other.id), x + 60, y + 9, 34, 16);
  R(x + 98, y + 6, 26, 22, A.OUT); R(x + 99, y + 7, 24, 20, '#28566a'); g.drawImage(A.item('no'), x + 99, y + 7, 17, 17); A.num(g, G.bombs, x + 114, y + 15); }
  const end = A.num(g, o.mag, x + 2, y - 13, 2, o.mag ? '#fffaea' : '#ff7a6b'); if (o.res !== Infinity) A.num(g, '/' + o.res, end, y - 13);
  const cd = p.cd / HEROES[G.hero].cd; if (!touch) { R(x, y + 30, 124, 3, A.OUT); R(x + 1, y + 31, 122 * (1 - cd), 1, cd ? '#8fe0d2' : '#ffe07a'); } else touchPad(cd);
  if (!touch) { const a = Math.round(PAD.on || keyFire() ? p.x - cx + Math.cos(p.aim) * PAD.far : mouse.x / S), b = Math.round(PAD.on || keyFire() ? p.y - 12 - cy + Math.sin(p.aim) * PAD.far : mouse.y / S), q = 4 + (p.flash > 0 ? 2 : 0); for (const [c, z] of [[A.OUT, 1], ['#fffaea', 0]]) { R(a - q - 5 - z, b - z, 5 + 2 * z, 1 + 2 * z, c); R(a + q + 1 - z, b - z, 5 + 2 * z, 1 + 2 * z, c); R(a - z, b - q - 5 - z, 1 + 2 * z, 5 + 2 * z, c); R(a - z, b + q + 1 - z, 1 + 2 * z, 5 + 2 * z, c); } }
}

// ---------- menus ----------
const panel = $('panel'), box = $('box'); let redraw = null, toastT;
function toast(s, ms = 1900) { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); }
function closePanel() { panel.hidden = true; padKey = ''; $('pause').hidden = false; $('pads').classList.toggle('on', mode !== 'shop'); if (mode === 'shop') $('goal').hidden = true; labels(); cv.focus(); }
const labels = () => { $('pause').textContent = T(['Dừng', 'Pause']) + (PAD.on ? ` (${PAD.name(9)})` : ''); };
const paint = el => el.querySelectorAll('canvas[data-a]').forEach(c => { const [t, ...a] = c.dataset.a.split(' '), s = A[t](...a); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); });
function show(fn) {
  hideDeal(); redraw = () => {
    box.innerHTML = fn(); paint(box);
    document.documentElement.lang = lang; document.title = 'Ma Rằm'; labels(); padKey = ''; $('bBomb').setAttribute('aria-label', T(['Ném bom', 'Throw a bomb'])); $('bSwap').setAttribute('aria-label', T(['Đổi súng', 'Swap guns'])); $('bBlade').setAttribute('aria-label', T(['Đánh gần', 'Melee attack'])); $('bUlt').setAttribute('aria-label', T(['Tung ulti của súng', 'Gun ultimate']));
  };
  redraw(); panel.hidden = false; $('hint').hidden = $('goal').hidden = $('talk').hidden = true; $('pause').hidden = true; $('pads').classList.remove('on'); mouse.down = false; sticks.l = sticks.r = null; bladeHeld = false; for (const k in keys) keys[k] = 0;
}
const btn = (act, inner, more = '') => `<button data-act="${act}" ${more}>${inner}</button>`, pic = a => `<canvas data-a="${a}"></canvas>`;
const top_ = title => `<div class="row">${title}<div class="lang" role="group" aria-label="Tiếng Việt / English">${btn('lang vi', 'VN', `aria-pressed="${lang === 'vi'}"`)}${btn('lang en', 'EN', `aria-pressed="${lang === 'en'}"`)}</div></div>`;
const slider = (id, label, v) => `<label>${T(label)} <input type="range" id="${id}" min="0" max="10" value="${v}"></label>`;
const soundBox = () => `<div class="sound">${slider('volM', ['Nhạc', 'Music'], vol.off ? 0 : vol.m)}${slider('volS', ['Hiệu ứng', 'Effects'], vol.off ? 0 : vol.s)}${PAD.on ? btn('rung', T(['Rung tay cầm: ', 'Vibration: ']) + (store.get('rung') === '0' ? T(['Tắt', 'Off']) : T(['Bật', 'On']))) : ''}</div>`;
box.oninput = e => { if (!/^vol[MS]$/.test(e.target.id)) return; wakeSound(); if (vol.off) { vol.off = false; store.set('mute', '0'); vol.m = +$('volM').value; vol.s = +$('volS').value; } vol[e.target.id === 'volM' ? 'm' : 's'] = +e.target.value; store.set('vm', vol.m); store.set('vs', vol.s); applyVolume(); if (e.target.id === 'volS') sfx('bam'); };
function toggleMute() { vol.off = !vol.off; store.set('mute', vol.off ? '1' : '0'); applyVolume(); if (panel.hidden) toast(vol.off ? T(['Tắt tiếng', 'Sound off']) : T(['Bật tiếng', 'Sound on'])); else redraw?.(); }
const help = () => `<p id="keys">${PAD.on ? T([`Cần bên trái: đi. ${PAD.name(7)}: bắn, súng tự ngắm; gạt cần bên phải để tự ngắm. ${PAD.name(0)} hoặc ${PAD.name(4)}: kỹ năng. ${PAD.name(1)} hoặc ${PAD.name(6)}: ném bom. ${PAD.name(5)}: ulti của súng. Nhấn giữ cần bên phải: đánh gần. ${PAD.name(3)}: đổi súng. ${PAD.name(2)}: nạp đạn. ${PAD.name(9)}: dừng.`, `Left stick: walk. ${PAD.name(7)}: shoot, the gun aims for you; use the right stick to aim yourself. ${PAD.name(0)} or ${PAD.name(4)}: skill. ${PAD.name(1)} or ${PAD.name(6)}: bomb. ${PAD.name(5)}: gun ultimate. Press and hold the right stick: melee. ${PAD.name(3)}: swap guns. ${PAD.name(2)}: reload. ${PAD.name(9)}: pause.`]) : document.body.classList.contains('touch') ? T(['Kéo bên trái để đi. Giữ nút đỏ bên phải để bắn, súng tự ngắm con gần nhất; muốn tự ngắm thì giữ rồi kéo. Quái áp sát thì giữ nút hình đòn gánh để đánh gần.', 'Drag on the left to walk. Hold the red button on the right to shoot: the gun aims at the nearest monster, or drag while holding to aim yourself. Hold the pole button to hit monsters that get close.']) : T(['WASD để đi, chuột để ngắm và bắn. Không có chuột thì giữ K hoặc C để bắn, súng tự ngắm. Space: kỹ năng. F: ulti của súng. Giữ V: đánh gần. 3: đổi vũ khí cận chiến. Q hoặc chuột phải: ném bom. R: nạp đạn. 1, 2: đổi súng. M: tắt tiếng. Esc: dừng. Có tay cầm thì cắm vào và bấm một nút.', 'WASD to walk, mouse to aim and shoot. No mouse? Hold K or C to shoot, the gun aims for you. Space: skill. F: gun ultimate. Hold V: melee. 3: swap melee weapon. Q or right click: bomb. R: reload. 1, 2: swap guns. M: mute. Esc: pause. Got a gamepad? Plug it in and press a button.'])} ${T(['Trừ đêm có trùm, mỗi đêm có một người bị ma vây, chạy theo mũi tên xanh để cứu. Đập chum và thùng để lấy tiền, máu. Chấm vàng trên bản đồ nhỏ là đồ đáng nhặt. Chạm vào trống đình để đẩy lùi quái, mỗi đêm một lần. Trời sáng thì tìm tới cửa hàng trong làng, bước qua cửa để lấy bùa, mua đồ, nâng và ghép súng. Sắm xong thì đi qua cổng làng để sang đêm mới. Hạ quái liên tiếp để nối chuỗi lấy thưởng. Từ đêm 2, mỗi đêm có một nhiệm vụ, làm xong được một khẩu súng bậc Hiếm trở lên. Quái phát sáng, quái đầu đàn và trùm rơi súng có bậc: trắng, xanh lá, xanh dương, tím, vàng. Nhặt khẩu cùng loại cùng bậc thì súng tự lên một bậc. Vũ khí cận chiến cũng có 5 bậc như vậy, không tốn đạn và gạt được đạn của quái. Kẻ rơi súng đôi khi dẫn theo một con vật: tìm được là của bạn mãi mãi, con càng hiếm càng cho nhiều sức mạnh, đổi con khác ở màn hình đầu hoặc khi bấm Dừng.', 'Except on boss nights, ghosts corner a villager: follow the green arrow to the rescue. Break jars and crates for coins and health. Yellow dots on the small map are worth collecting. Touch the hall drum to push monsters back, once a night. At dawn, walk into the village shop for charms, supplies, upgrades and fused guns. Then walk through the village gate to the next night. Chain kills for bonus coins. From night 2 every night has a goal that pays a Rare gun or better. Glowing monsters, pack leaders and bosses drop ranked guns: white, green, blue, purple, gold. Pick up the same gun in the same rank and yours moves up a rank. Melee weapons have the same five ranks, need no ammo and knock darts away. Whoever drops a gun sometimes brings a companion: once found it is yours for good, rarer ones give more power, and you can switch on the title screen or while paused.'])}</p>`;
const homeBtn = () => btn('home', `<span class="oc">${pic('item oc')}${T(['Kho làng', 'Village store'])}: ${META.oc}</span>`);
const charmPic = c => pic(c[0] === 'cho' ? 'hero ' + petLook() : 'item ' + c[1]);
const runCharms = () => { const l = [...WILD, ...CHARMS].filter(c => lv(c[0])); return l.length ? `<div class="folk">${l.map(c => `<div>${charmPic(c)}<span><b>${T(c[2])}</b>${lv(c[0]) > 1 ? ' x' + lv(c[0]) : ''}<br>${T(c[3])}</span></div>`).join('')}</div>` : ''; };
function openHome() { // spend snail shells on things that last
  show(() => {
    const cost = c => `<span class="cost">${c} ${T(['vỏ ốc', 'shells'])}</span>`, can = c => META.oc >= c ? '' : 'disabled', have = on => `<span class="cost">${on ? T(['Đang dùng', 'In use']) : T(['Bấm để dùng', 'Tap to use'])}</span>`;
    return top_(`<h2>${T(['Kho làng', 'Village store'])}</h2>`) + `<p class="oc">${pic('item oc')}<b>${META.oc}</b> ${T(['vỏ ốc. Qua mỗi đêm là có thêm, thua cũng không mất.', 'shells. You earn more for every night survived, and never lose them.'])}</p>
<h3>${T(['Mạnh lên mãi mãi', 'Lasting strength'])}</h3><div class="cards small stall">${Object.entries(PERKS).map(([k, [i, n, d]]) => btn('perk ' + k, `${pic('item ' + i)}<h3>${T(n)}</h3><span>${T(d)}</span><span>${T(['Cấp ', 'Level '])}${perk(k)}/5</span>${perk(k) < 5 ? cost(perkCost(k)) : `<span class="cost">${T(['Đã tối đa', 'Maxed'])}</span>`}`, perk(k) < 5 ? can(perkCost(k)) : 'disabled')).join('')}</div>
<h3>${T(['Người mới', 'New heroes'])}</h3><div class="cards small stall">${Object.entries(HEROES).filter(([, h]) => h.price).map(([k, h]) => btn('own ' + k, `${pic(`armed ${k} ong`)}<h3>${T(h.n)}</h3><span>${T(h.d)}</span>${META.own[k] ? `<span class="cost">${T(['Đã mở, chọn ở màn hình đầu', 'Unlocked, pick on the title screen'])}</span>` : cost(h.price)}`, META.own[k] ? 'disabled' : can(h.price))).join('')}
${btn('own hoi', `${pic('item nhang')}<h3>${T(['Tổ tiên phù hộ', 'Ancestors\' blessing'])}</h3><span>${T(['Mỗi ván được đứng dậy một lần khi gục', 'Get back up once per run'])}</span>${META.own.hoi ? `<span class="cost">${T(['Đã có', 'Owned'])}</span>` : cost(REVIVE)}`, META.own.hoi ? 'disabled' : can(REVIVE))}</div>
<h3>${T(['Súng mang theo từ đầu ván', 'A second gun from the start'])}</h3><div class="cards small stall">${Object.entries(CARRY).map(([k, c]) => btn('gun ' + k, `${pic('gun ' + k)}<h3>${T(GUNS[k].n)}</h3><span>${T(GUNS[k].d)}</span>${META.own['gun_' + k] ? have(META.start === k) : cost(c)}`, `aria-pressed="${META.start === k}" ${META.own['gun_' + k] ? '' : can(c)}`)).join('')}</div>
<h3>${T(['Diện đồ cho Mực', 'Dress up Mực'])}</h3><div class="cards small stall">${Object.entries(COATS).map(([k, [c, n]]) => btn('coat ' + k, `${pic('hero muc_' + k)}<h3>${T(n)}</h3>${META.own['coat_' + k] ? have(META.coat === k) : cost(c)}`, `aria-pressed="${META.coat === k}" ${META.own['coat_' + k] ? '' : can(c)}`)).join('')}</div>
<div class="row stick">${btn('menu', T(['Xong', 'Done']), 'class="go"')}</div>`;
  });
}
function buyHome(a, v) {
  const pay = c => META.oc >= c && (META.oc -= c, sfx('ghep'), true);
  if (a === 'perk' && perk(v) < 5 && pay(perkCost(v))) META.perk[v] = perk(v) + 1;
  if (a === 'own' && !META.own[v] && pay(v === 'hoi' ? REVIVE : HEROES[v].price)) { META.own[v] = 1; if (HEROES[v]) { heroId = v; store.set('hero', v); } }
  if (a === 'pet') usePet(v);
  for (const [act, list, slot] of [['gun', CARRY, 'start'], ['coat', COATS, 'coat']]) if (a === act) { const key = act + '_' + v; if (META.own[key]) META[slot] = META[slot] === v ? '' : v; else if (pay(act === 'gun' ? list[v] : list[v][0])) { META.own[key] = 1; META[slot] = v; } }
  saveMeta();
}
function openMenu() {
  leaveShop();
  loadMap('dinh');
  mode = 'menu'; show(() => top_(`<div class="brand">${pic('avatar')}<div><h1>Ma Rằm</h1><p>${T(['Giữ làng mười lăm đêm trăng', 'Ghosts of the full moon'])}</p></div></div>`) + `${storyCard()}${eventCard()}<p>${T(['Giữ làng qua 15 đêm, ba vùng đất, ba trùm. Thắng rồi thì mở chế độ vô tận. Chọn người ra trận.', 'Hold out for 15 nights across three lands and three bosses. Win and endless mode opens. Choose your hero.'])}</p>${IOS && !INSTALLED ? `<p class="cost">${T(['Cài game vào máy: mở trang này bằng Safari, bấm Chia sẻ (có khi nằm trong nút ba chấm), rồi chọn Thêm vào MH chính.', 'Install the game: open this page in Safari, tap Share (sometimes behind the three dots), then Add to Home Screen.'])}</p>` : ''}<div class="cards">${Object.entries(HEROES).filter(([k]) => unlocked(k)).map(([k, h]) => btn('hero ' + k, `${pic(`armed ${k} ong`)}<h3>${T(h.n)}</h3><span>${T(h.d)}</span>`, `aria-pressed="${k === heroId}"`)).join('')}</div><h3>${T(['Con vật đi theo', 'Companion'])}</h3>${petCards(true)}<h3>${T(['Độ khó', 'Difficulty'])}</h3><div class="levels" role="group">${Object.entries(DIFF).map(([k, d]) => btn('diff ' + k, T(d.t), `aria-pressed="${k === diffId}"`)).join('')}</div><p>${T(DIFF[diffId].d)}${+store.get(bestKey(diffId)) ? ` <b>${T(['Kỷ lục: qua ', 'Best: '])}${store.get(bestKey(diffId))}${T([' đêm.', ' nights.'])}</b>` : ''}</p>${recordTable()}<div class="row stick">${loadRun() ? btn('cont', T(['Chơi tiếp đêm ', 'Continue night ']) + loadRun().night + (loadRun().endless ? T([' vô tận', ', endless']) : ''), 'class="go"') : ''}${btn('play', loadRun() ? T(['Ván mới', 'New run']) : T(['Vào làng', 'Enter the village']), loadRun() ? '' : 'class="go"')}${homeBtn()}</div>${soundBox()}${help()}<div class="links"><a href="index.html">${T(['Về thế giới chính, nhìn ngang', 'Back to the main, side-view game'])}</a>${INSTALLED ? '' : `<a href="../index.html">${T(['Về trang chủ', 'Home page'])}</a>`}${document.documentElement.requestFullscreen && !INSTALLED ? btn('full', T(['Toàn màn hình', 'Full screen'])) : ''}${btn('admin', 'Admin')}</div>`);
}
function finish(win) {
  if (G.event) return eventFinish(win);
  if (!win) { const n = Math.floor((G.night > G.paid ? 1 : 0) * G.night / 2) + 1; shells(n); } if (G.cp) { G.cp.paid = G.paid; G.cp.revived = 0; }
  if (G.story) return storyFinish(win); if (!win && G.endless) addRecord(); mode = 'end'; store.set('run', win ? JSON.stringify(endlessRun()) : ''); const best = Math.max(+store.get(bestKey(G.diff)) || 0, win ? LAST_NIGHT : G.night - 1); store.set(bestKey(G.diff), best); sfx(win ? 'thang' : 'thua');
  show(() => top_(`<h2>${win ? T(['Trăng rằm bình yên', 'Peace under the full moon']) : T(['Bạn gục ở đêm ', 'You fell on night ']) + G.night + (G.endless ? T([' vô tận', ', endless']) : '')}</h2>`) + `<p>${T(['Mức ', 'Difficulty: '])}<b>${T(D().t)}</b>. ${T(['Hạ ', 'Monsters beaten: '])}${G.kills}${T([' con quái, còn ', '. Coins left: '])}${G.coins}${T([' xu. Kỷ lục: qua ', '. Best: '])}${best}${T([' đêm.', ' nights survived.'])} ${T(['Chuỗi dài nhất: ', 'Longest streak: '])}${G.maxCombo}. ${T(['Nhiệm vụ xong: ', 'Goals completed: '])}${G.goalsDone}.${G.fresh ? ` <b class="cost">${T(['Kỷ lục mới!', 'New record!'])}</b>` : ''}</p>${win ? `<p><b>${T(['Chế độ vô tận đã mở.', 'Endless mode is open.'])}</b> ${T(['Giữ nguyên súng, bùa và xu, quái mạnh dần mỗi đêm, trùm trở lại 5 đêm một lần. Xem bạn trụ được tới đâu.', 'Keep your guns, charms and coins. Monsters grow stronger every night and a boss returns every fifth. See how far you get.'])}</p>` : ''}<p class="oc big">${pic('item oc')}<b>+${G.earned}</b> ${T(['vỏ ốc trong ván này', 'shells from this run'])}</p>${G.endless ? recordTable() : ''}${runCharms()}<div class="row">${win ? btn('endless', T(['Chơi tiếp vô tận', 'Go endless']), 'class="go"') : ''}${!win && G.cp ? btn('cp', T(['Chơi lại từ đêm ', 'Retry from night ']) + G.cp.night, 'class="go"') : ''}${btn('again', T(['Chơi lại từ đầu', 'Start over']), win || G.cp ? '' : 'class="go"')}${homeBtn()}${btn('menu', T(['Đổi nhân vật, độ khó', 'Change hero or difficulty']))}</div>`);
}
function pause() { if (mode !== 'play' && mode !== 'shop') return; mode = 'pause'; show(() => top_(`<h2>${T(['Tạm dừng', 'Paused'])}, ${T(['mức ', ''])}${T(D().t)}</h2>`) + `<div class="row">${btn('resume', T(['Chơi tiếp', 'Resume']), 'class="go"')}${btn('menu', T(['Về màn hình đầu', 'Back to title']))}</div>${runGuns()}<h3>${T(['Con vật đi theo', 'Companion'])}</h3>${petCards(false)}${runCharms()}${soundBox()}${help()}`); }
box.onclick = e => {
  const b = e.target.closest('button[data-act]'); if (!b) return; const [a, v] = b.dataset.act.split(' ');
  wakeSound(); if (!['perk', 'own'].includes(a)) sfx('bam');
  if (a === 'full') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); return; }
  if (a === 'lang') { lang = v; store.set('lang', v); }
  if (a === 'admin') return adminAct(...b.dataset.act.split(' ').slice(1));
  if (a === 'home') return openHome(); if (['perk', 'own', 'gun', 'coat', 'pet'].includes(a)) buyHome(a, v);
  if (a === 'blade') { G.hand = +v; padKey = ''; }
  if (a === 'rung') { store.set('rung', store.get('rung') === '0' ? '1' : '0'); PAD.rumble(.6, .6, 200); }
  if (a === 'diff') { diffId = v; store.set('diff', v); }
  if (a === 'hero') { heroId = v; store.set('hero', v); }
  if (a === 'tale') return storyAct(v); if (a === 'event') return eventAct(v);
  if (a === 'endless') return goEndless();
  if (a === 'cont') { const d = loadRun(); newRun(d.hero, d); return; }
  if (a === 'cp') { const d = G.cp; const { cp, ...rest } = d; newRun(d.hero, { ...d, earned: 0, cp: rest, heard: 1 }); return; }
  if (a === 'play' || a === 'again') { newRun(a === 'play' ? heroId : G.hero); follow(1); return; } if (a === 'menu') return openMenu(); if (a === 'resume') return resume();
  redraw(); [...box.querySelectorAll('button')].find(q => q.dataset.act === b.dataset.act && !q.disabled)?.focus();
};

const resume = () => { mode = G.shop?.in ? 'shop' : 'play'; closePanel(); labels(); };

// ---------- input ----------
addEventListener('keydown', e => {
  wakeSound(); if (e.code === 'KeyM' && !e.repeat) toggleMute();
  if (mode === 'talk') { if (/Arrow|Space|Enter/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (e.code === 'Escape') endTalk(); if (['Space', 'Enter', 'KeyE'].includes(e.code)) nextLine(); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'play' || mode === 'shop') pause(); else if (mode === 'pause') resume(); return; }
  if (mode === 'shop') { keys[e.code] = 1; if (/Arrow|Space|Enter/.test(e.code)) e.preventDefault(); if (e.repeat) return; if (['KeyE', 'Space', 'Enter'].includes(e.code)) useStand(); return; }
  if (mode === 'cross' || mode === 'door') { keys[e.code] = 1; if (/Arrow|Space|Enter/.test(e.code)) e.preventDefault(); if (!e.repeat && ['KeyE', 'Space', 'Enter'].includes(e.code)) skipCross(); return; } // a key still held goes on counting on the other side
  if (mode !== 'play') return; keys[e.code] = 1; if (/Arrow|Space/.test(e.code)) e.preventDefault(); if (e.repeat) return;
  if (e.code === 'Space') skill(); if (e.code === 'KeyQ') bomb(); if (e.code === 'KeyF') ultimate(); if (e.code === 'KeyR') reload(); if (e.code === 'Digit1') swap(0); if (e.code === 'Digit2') swap(1); if (e.code === 'Digit3') nextBlade();
});
addEventListener('keyup', e => { keys[e.code] = 0; }); const away = () => { for (const k in keys) keys[k] = 0; if (mode === 'play') pause(); if (mode === 'cross') CROSS.away = 1; }; addEventListener('blur', away); addEventListener('focus', () => CROSS.away = 0); document.addEventListener('visibilitychange', () => { if (document.hidden) { away(); SND?.ac.suspend(); } else SND?.ac.resume().catch(() => {}); });
window.goBack = () => { // the phone's Back button; false on the title screen, where the app closes
  if (mode === 'talk') endTalk(); else if (mode === 'play' || mode === 'shop') pause(); else if (mode === 'cross' || mode === 'door') return true; else if (mode === 'pause') resume(); else if (mode === 'menu' && box.querySelector('[data-act=play]')) return false; else openMenu();
  return true;
};
const touchMode = on => { if (document.body.classList.toggle('touch', on) !== undefined && !panel.hidden) redraw?.(); };
for (const t of ['pointerdown', 'touchend']) addEventListener(t, wakeSound, true); // iPhone only allows sound once the finger lifts
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); cv.focus(); if (mode === 'talk') return nextLine(); if (mode === 'cross') skipCross();
  if (e.pointerType === 'mouse') { document.body.classList.remove('touch'); mouse.x = e.clientX; mouse.y = e.clientY; if (e.button === 2) { if (mode === 'play') bomb(); } else mouse.down = true; return; }
  document.body.classList.add('touch'); const side = e.clientX < innerWidth / 2 ? 'l' : 'r'; if (!sticks[side]) { sticks[side] = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 }; cv.setPointerCapture(e.pointerId); }
});
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') {
    mouse.x = e.clientX; mouse.y = e.clientY; // with one button already held, the browser reports the others here and not as pointerdown or pointerup
    if (e.button === 0) mouse.down = !!(e.buttons & 1) && e.target === cv; else if (e.button === 2 && e.buttons & 2 && e.target === cv && mode === 'play') bomb();
    return;
  }
  for (const s of [sticks.l, sticks.r]) if (s?.id === e.pointerId) { s.dx = e.clientX - s.x0; s.dy = e.clientY - s.y0; } });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerType === 'mouse') mouse.down = false; for (const k of ['l', 'r']) if (sticks[k]?.id === e.pointerId) sticks[k] = null; });
for (const t of ['touchstart', 'touchmove', 'gesturestart']) cv.addEventListener(t, e => e.preventDefault(), { passive: false }); // no zoom, scroll or magnifier while playing
for (const b of $('pads').children) b.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('wheel', () => mode === 'play' && swap(), { passive: true });
for (const [id, f] of [['bSkill', skill], ['bBomb', bomb], ['bSwap', swap], ['bUlt', ultimate]]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); if (mode === 'play') f(); });
$('bBlade').addEventListener('pointerdown', e => { e.preventDefault(); bladeHeld = mode === 'play'; $('bBlade').setPointerCapture(e.pointerId); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) $('bBlade').addEventListener(t, () => bladeHeld = false);
$('talk').onclick = e => { wakeSound(); e.target.closest('[data-talk=skip]') ? endTalk() : nextLine(); }; $('pause').onclick = pause; $('deal').onclick = e => { if (e.target.closest('button') && mode === 'shop') { useStand(); cv.focus(); } }; for (const t of ['resize', 'orientationchange']) addEventListener(t, () => { layout(); setTimeout(layout, 400); }); // iPhone reports the old size for a moment after turning

// ---------- start ----------
if (store.get('meta')) store.set('taught', '1'); // has played before the lessons existed
if (matchMedia('(pointer:coarse)').matches) document.body.classList.add('touch');
layout(); loadMap('dinh');
let last = 0, idle = 0;
function advance(dt) { G.flash = Math.max(0, G.flash - dt); if (G.freeze > 0) { G.freeze -= dt; return; } const slow = G.slowmo > 0; if (slow) G.slowmo -= dt; step(slow ? dt * .25 : dt); }
function loop(t) {
  requestAnimationFrame(loop); soundFrame(); const dt = Math.min(.05, (t - last) / 1000); last = t; PAD.poll(dt);
  if (G && mode !== 'menu') { if (mode === 'play') { advance(dt); follow(Math.min(1, dt * 7)); if (mode === 'play') shopDoor(); if (mode === 'play') gateWalk(); } else if (mode === 'shop') shopTick(dt); else if (mode === 'talk') talkTick(dt); else if (mode === 'cross') crossTick(dt); veilTick(dt); if (G.shop?.in) drawShop(); else if (CROSS.on !== 2) draw(); drawVeil(); return; }
  idle += dt; const x = Math.round(clamp(700 + Math.sin(idle * .08) * 260, 0, Math.max(0, WW - W))), y = clamp(400, 0, Math.max(0, WH - H)); g.setTransform(1, 0, 0, 1, -x, -y); g.drawImage(GROUND, x, y, W, H, x, y, W, H); for (const o of VILLAGE.props) if (o.x > x - 100 && o.x < x + W + 100 && o.y > y && o.y < y + H + 110) o.p === 'cua' ? drawGate(o, 0) : A.put(g, A.prop(o.p), o.x, o.y); for (const [a, b] of VILLAGE.lamps) { g.drawImage(A.prop('long'), a - 7, b - 34); light(a, b - 24, 46, '255,190,90'); }
  if (SEASON.snow && !calm) { g.setTransform(1, 0, 0, 1, 0, 0); snowfall(g, W, H, idle, { x, y, many: 1 }); }
}
openMenu(); if (location.hash === '#sukien' && eventOn()) openEvent(); // the link on the home page
 { const back = refundPets(); if (back) { redraw(); toast(T([`Vài con vật cũ đã rời làng, trả lại bạn ${back} vỏ ốc`, `Some old companions have left the village, ${back} shells returned to you`]), 6000); } } requestAnimationFrame(loop);
if (!APP && location.protocol === 'https:') navigator.serviceWorker?.register('../sw.js').catch(() => {}); // playable offline once opened
