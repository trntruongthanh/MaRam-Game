// Taken as they are from the top-down game, so both speak of the same things: colours of the ranks, companions, charms, villagers, kinds of night.
const RANKS = [
  { n: ['Thường', 'Common'], c: '#fffaea', l: '255,250,234', dm: 1, sell: 5 },
  { n: ['Tốt', 'Good'], c: '#7ddc6a', l: '125,220,106', dm: 1.15, sell: 8, d: ['Sát thương +15%', 'Damage +15%'] },
  { n: ['Hiếm', 'Rare'], c: '#58a8ff', l: '88,168,255', dm: 1.3, sell: 15, d: ['Sát thương +30%, băng đạn +40%', 'Damage +30%, ammo +40%'] },
  { n: ['Sử thi', 'Epic'], c: '#b983ff', l: '185,131,255', dm: 1.45, sell: 30, d: ['Sát thương +45%, băng đạn +40%', 'Damage +45%, ammo +40%'] },
  { n: ['Huyền thoại', 'Legendary'], c: '#ffc42e', l: '255,196,46', dm: 1.65, sell: 60, d: ['Sát thương +65%, băng đạn +40%, ulti mạnh hơn 40% và hồi nhanh hơn 20%', 'Damage +65%, ammo +40%, ultimate 40% stronger and ready 20% sooner'] }
];
const RARE = 2, EPIC = 3, LEGEND = 4;
const ODDS = { early: [0, 75, 22, 3, 0], mid: [0, 45, 42, 12, 1], lead: [0, 25, 48, 23, 4], late: [0, 8, 42, 38, 12], boss5: [0, 0, 70, 27, 3], boss10: [0, 0, 0, 70, 30], boss15: [0, 0, 0, 0, 100], goal: [0, 0, 100, 0, 0], goal2: [0, 0, 75, 25, 0], goal3: [0, 0, 35, 47, 18], road: [0, 0, 55, 45, 0], road2: [0, 0, 0, 80, 20] };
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
const PET_BUFF = [{ dm: 0, hp: 0 }, { dm: .03, hp: 5 }, { dm: .06, hp: 10 }, { dm: .09, hp: 15 }, { dm: .13, hp: 20 }];
const PET_DROP = { carrier: .15, leader: .2, boss: .7 };
const PET_ODDS = { early: [0, 90, 10, 0, 0], mid: [0, 80, 18, 2, 0], lead: [0, 60, 32, 8, 0], late: [0, 42, 38, 18, 2], boss5: [0, 35, 50, 15, 0], boss10: [0, 0, 55, 38, 7], boss15: [0, 0, 20, 55, 25] };
const PET_SHELLS = [0, 5, 10, 20, 40];
const CHARMS = [
  ['dm', 'bua', ['Mạnh tay', 'Heavy hand'], ['Sát thương +15%', 'Damage +15%']], ['hp', 'tim', ['Khỏe người', 'Hearty'], ['Máu tối đa +20', 'Max health +20']],
  ['sp', 'caphe', ['Nhanh chân', 'Quick feet'], ['Tốc độ +8%', 'Speed +8%']], ['rl', 'gio', ['Nhanh tay', 'Quick hands'], ['Nạp đạn nhanh hơn 20%', 'Reload 20% faster']],
  ['mg', 'keo', ['Hút đồ', 'Magnet'], ['Tầm nhặt đồ +60%', 'Pick-up range +60%']], ['lk', 'xau', ['Có lộc', 'Fortune'], ['Tiền rớt +25%', 'Coins dropped +25%']]
];
const WILD = [
  ['noxac', 'no', ['Pháo dây chuyền', 'Chain reaction'], ['Quái chết có 25% nổ tung, lan sang con bên cạnh', 'Slain monsters have a 25% chance to explode']],
  ['lua', 'nhang', ['Dấu chân lửa', 'Fire trail'], ['Dùng kỹ năng để lại lửa trên mặt đất', 'Your skill leaves fire on the ground']],
  ['cho', 'hero muc', ['Thú nổi giận', 'Angry pet'], ['Con vật đi theo lao vào cắn quái', 'Your companion charges and bites monsters']],
  ['lieu', 'tim', ['Liều mạng', 'Last stand'], ['Càng ít máu, đánh càng đau', 'The lower your health, the faster you shoot']],
  ['set', 'bua', ['Thiên lôi', 'Thunder god'], ['Vài giây một lần, sét đánh quái quanh bạn', 'Lightning strikes nearby monsters every few seconds']],
  ['hutm', 'dua', ['Hút sinh khí', 'Life drain'], ['Hạ 12 con thì hồi 5 máu', 'Every 12 kills restore 5 health']],
  ['xuyen', 'choi', ['Đạn xuyên táo', 'Piercing shots'], ['Đạn xuyên thêm 1 con', 'Shots pierce 1 more monster']],
  ['vong', 'keo', ['Pháo hoa', 'Fireworks'], ['Bắn 8 phát thì tung thêm một vòng đạn', 'Every 8th shot also fires a full ring']],
  ['bang', 'caphe', ['Đạn ướp đá', 'Iced shots'], ['Trúng đạn là quái đi chậm lại', 'Hits slow monsters down']],
  ['khien', 'mam', ['Hộ thân', 'Guardian'], ['Đầu đêm có khiên, vỡ rồi tự mọc lại', 'Start nights with a shield that grows back']]
];
const FOLK = {
  nuoc: { n: ['Bà bán nước', 'Drink seller'], d: ['Hồi 40 máu đầu mỗi đêm', 'Restores 40 health at the start of each night'], x: -120, y: 5 },
  ren: { n: ['Chú thợ rèn', 'Blacksmith'], d: ['Nâng súng rẻ hơn 40%', 'Gun upgrades cost 40% less'], x: -80, y: -5 },
  do: { n: ['Thầy đồ', 'Old scholar'], d: ['Được chọn 2 trong 4 lá bùa', 'Pick 2 of 4 charms'], x: 80, y: 0 },
  thuoc: { n: ['Bà lang', 'Herbalist'], d: ['Tim, bánh mì và dừa hồi thêm một nửa', 'Hearts and food restore half as much again'], x: -160, y: 14, from: 1 },
  trong: { n: ['Ông trùm trống', 'Drum master'], d: ['Ulti và kỹ năng hồi nhanh hơn 20%', 'The drum can be used again after 30 seconds'], x: 40, y: 10, from: 1 },
  phao: { n: ['Cô Tư làm pháo', 'Firecracker maker'], d: ['Tặng 2 dừa nổ đầu mỗi đêm', 'Gives 2 bombs at the start of each night'], x: -40, y: 10, from: 1 },
  chai: { n: ['Bác chài', 'Fisherman'], d: ['Rơi xuống nước không mất máu', 'Water no longer slows or hurts you'], x: -110, y: 34, from: 6 },
  san: { n: ['Anh thợ săn', 'Hunter'], d: ['Vài giây một lần, bắn giúp một mũi tên xuyên', 'Fires a piercing arrow for you every few seconds'], x: 105, y: 30, from: 6 },
  be: { n: ['Bé Bi', 'Little Bi'], d: ['Tặng hũ vàng, càng về sau càng nhiều', 'Gives a pot of gold, more on later maps'] }
};
const MOODS = {
  mau: { n: ['Trăng máu', 'Blood moon'], d: ['quái đông gấp rưỡi, tiền rớt gấp đôi', 'half again as many monsters, double coins'], tint: 'rgba(170,20,45,.1)', moon: 'rgba(216,40,60,.6)' },
  suong: { n: ['Đêm sương', 'Foggy night'], d: ['chỉ thấy rõ quanh mình và lồng đèn, đồ rớt nhiều hơn', 'you see only near yourself and the lanterns, more items drop'], moon: 'rgba(160,185,190,.65)' },
  mua: { n: ['Đêm mưa', 'Rainy night'], d: ['nước dâng, ma da kéo tới đông', 'water rises and more water ghosts come'], tint: 'rgba(20,50,90,.1)', moon: 'rgba(60,110,150,.6)' }
};
const PERKS = { hp: ['tim', ['Ăn khỏe', 'Hearty meals'], ['Máu tối đa +8', 'Max health +8']], dm: ['bua', ['Luyện tay', 'Practice'], ['Sát thương +4%', 'Damage +4%']], sp: ['caphe', ['Dẻo chân', 'Light feet'], ['Tốc độ +2%', 'Speed +2%']], xu: ['xau', ['Của để dành', 'Savings'], ['Vào ván có sẵn thêm 10 xu', 'Start each run with 10 more coins']] };
