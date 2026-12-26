// Everything that can be tuned: speeds in px per second, times in seconds, sizes in px. What both games share is in same.js.
const LAST = 15, LANDS = ['dinh', 'cho', 'tram'], LAND_NAME = { dinh: 'Sân Đình', cho: 'Chợ Nổi', tram: 'Rừng Tràm' }, BOSS = { 5: 'babi', 10: 'moc', 15: 'chan' };
const landOf = n => LANDS[Math.floor((n - 1) / 5) % 3], bossOf = n => n % 5 ? null : BOSS[(n - 1) % 15 + 1], beyond = n => Math.max(0, n - LAST);
const RETRY = [3, 5, 6, 10, 11, 15, 16]; // nights a lost run can be picked up from
const MOVE = { run: 158, accel: 1500, airAccel: 1050, stop: 1900, gravity: 1020, fall: 430, jump: 338, jump2: 300, cut: .45, coyote: .09, buffer: .13, climb: 105, roll: 285, rollTime: .36, rollSafe: .31, rollWait: .16, dive: 560 };
const FLASKS = 3, FLASK_HEAL = .42, DRINK = .62, RALLY = 3.2; // a drink restores this part of full health; health just lost turns orange, and hits win it back for RALLY seconds

const DIFF = {
  de: { n: 'Dễ', d: 'Quái yếu hơn. Ngã thì chơi lại đêm đó, bao nhiêu lần cũng được.', many: .8, hp: .8, dm: .65, again: 1 },
  thuong: { n: 'Thường', d: 'Mỗi đêm miếu làng dựng bạn dậy được một lần.', many: 1, hp: 1, dm: 1 },
  kho: { n: 'Khó', d: 'Quái đông và đánh đau. Từ đêm 2, đêm nào không có trùm cũng là đêm đặc biệt.', many: 1.3, hp: 1.3, dm: 1.4 }
};
// run: speed next to MOVE.run. cd: seconds between uses of the skill
const HEROES = {
  ti: { n: 'Tí', hp: 100, run: 1, cd: 5, s: 'Lộn xoáy', d: '100 máu, nhanh nhẹn. Kỹ năng: cuộn tròn lao tới, húc bay quái trên đường.' },
  man: { n: 'Mận', hp: 80, run: 1.13, cd: 6, s: 'Quất khăn', d: '80 máu, chạy nhanh nhất. Kỹ năng: quất khăn hất văng quái hai bên và gạt hết đạn.' },
  tu: { n: 'Bác Tư', hp: 140, run: .9, cd: 10, s: 'Gõ mõ', d: '140 máu, chậm. Kỹ năng: gõ mõ làm quái quanh bác choáng 2 giây.' },
  ren: { n: 'Chú thợ rèn', hp: 120, run: .95, cd: 7, s: 'Đập đe', price: 80, d: '120 máu. Kỹ năng: đập đất hất tung cả bầy. Nâng đồ luôn rẻ hơn 40%.' },
  nuoc: { n: 'Bà bán nước', hp: 90, run: 1.03, cd: 14, s: 'Uống trà', price: 120, d: '90 máu. Kỹ năng: hồi 18 máu. Đầu mỗi đêm hồi thêm 40 máu.' }
};

// Melee: a chain of blows. len whole blow, at when it lands, next when the following one may start, dm damage, rg reach, kb push, go step forward
// a0, a1: where the weapon starts and ends (0 ahead, -1.57 up). kind: sweep, stab, slam or spin (hits both sides). x: what it gains from Epic up
const BLADES = {
  gay: { n: 'Đòn gánh', cost: 30, d: 'Quét rộng, đẩy quái ra xa. Đòn thứ ba quét cả hai phía và luôn chí mạng.', c: '#fffaea', crit: (e, q, i) => i === 2, x: [{ far: 1.2 }, 'Tầm quét rộng thêm 20%'], hits: [
    { kind: 'sweep', len: .34, at: .09, next: .22, dm: 15, rg: 52, kb: 120, go: 110, a0: -2.2, a1: .8 }, { kind: 'sweep', len: .34, at: .08, next: .22, dm: 15, rg: 52, kb: 120, go: 110, a0: 1, a1: -1.9 }, { kind: 'spin', len: .52, at: .17, next: .4, dm: 20, rg: 58, kb: 300, go: 60, a0: -3.6, a1: 2.6 }] },
  liem: { n: 'Liềm gặt', cost: 40, d: 'Bốn nhát rất nhanh, tầm ngắn. Chém từ sau lưng là chí mạng.', c: '#cfe573', crit: (e, q, i) => (e.face || 1) === Math.sign(e.x - h.x || h.face), x: [{ drain: 3 }, 'Hạ một con bằng liềm hồi 3 máu'], hits: [
    { kind: 'sweep', len: .22, at: .05, next: .14, dm: 10, rg: 40, kb: 45, go: 130, a0: -1.8, a1: .7 }, { kind: 'sweep', len: .22, at: .05, next: .14, dm: 10, rg: 40, kb: 45, go: 130, a0: .9, a1: -1.6 }, { kind: 'sweep', len: .22, at: .05, next: .14, dm: 10, rg: 40, kb: 45, go: 130, a0: -1.8, a1: .7 }, { kind: 'spin', len: .4, at: .1, next: .28, dm: 18, rg: 44, kb: 170, go: 170, a0: -2.6, a1: 3 }] },
  dinhba: { n: 'Đinh ba', cost: 70, d: 'Đâm xa, xuyên cả hàng. Trúng bằng đầu mũi là chí mạng.', c: '#ffe07a', crit: (e, q) => Math.abs(e.x - h.x) > q.rg * .62, x: [{ chill: 2 }, 'Trúng là quái đi chậm 2 giây'], hits: [
    { kind: 'stab', len: .38, at: .12, next: .27, dm: 18, rg: 76, kb: 110, go: 60, a0: 0, a1: 0 }, { kind: 'stab', len: .38, at: .11, next: .27, dm: 18, rg: 76, kb: 110, go: 60, a0: 0, a1: 0 }, { kind: 'stab', len: .56, at: .18, next: .44, dm: 30, rg: 84, kb: 260, go: 330, a0: 0, a1: 0 }] },
  chay: { n: 'Chày giã gạo', cost: 80, d: 'Chậm mà nặng, nện choáng cả đám. Quái đang choáng thì ăn chí mạng.', c: '#dd8f66', crit: e => e.stun > 0, x: [{ quake: 1 }, 'Nện xong đất rung thêm một vòng rộng'], hits: [
    { kind: 'slam', len: .6, at: .27, next: .44, dm: 38, rg: 56, kb: 120, go: 70, stun: .9, a0: -2.3, a1: .55 }, { kind: 'slam', len: .78, at: .36, next: .6, dm: 58, rg: 66, kb: 280, go: 120, stun: 1.2, a0: -2.6, a1: .55 }] },
  guom: { n: 'Gươm thần', cost: 120, d: 'Gươm rùa vàng trao. Nhát thứ ba phóng ra một luồng sáng chí mạng.', c: '#8fe0d2', crit: (e, q, i) => i === 2, x: [{ waves: 1 }, 'Nhát nào cũng phóng ra luồng sáng'], hits: [
    { kind: 'sweep', len: .3, at: .07, next: .2, dm: 16, rg: 54, kb: 80, go: 130, a0: -2.1, a1: .8 }, { kind: 'sweep', len: .3, at: .07, next: .2, dm: 16, rg: 54, kb: 80, go: 130, a0: 1, a1: -1.8 }, { kind: 'sweep', len: .46, at: .12, next: .34, dm: 25, rg: 60, kb: 220, go: 200, a0: -2.8, a1: 1.1, wave: 1 }] }
};
// Guns: wait between shots, mag shots before reloading, load seconds to reload, v speed, rg range. pel pellets, fan spreads them evenly, pierce, burn, chain (a beam that jumps), boom blast size, cluster small bombs, bounce
// x: what it gains from Epic up. fuse: [what it becomes, from which gun it needs]
const GUNS = {
  ong: { n: 'Ống thụt', cost: 0, d: 'Bắn đều tay, nạp nhanh', dm: 9, wait: .2, mag: 8, load: .85, v: 440, rg: 270, kb: 40, x: [{ bounce: 1 }, 'Đạn nảy sang 1 con nữa'], fuse: 'ong2' },
  ot: { n: 'Súng ớt', cost: 40, d: 'Sáu mảnh ớt cay, càng gần càng đau', dm: 7, wait: .62, mag: 4, load: 1.1, v: 400, rg: 105, pel: 6, spread: .3, kb: 90, kick: 130, burn: 2, x: [{ pierce: 2 }, 'Mảnh ớt xuyên 2 con'], fuse: 'bap2' },
  bap: { n: 'Súng bắp', cost: 60, d: 'Bắn liên thanh', dm: 4.5, wait: .09, mag: 36, load: 1.5, v: 430, rg: 230, spread: .08, kb: 18, x: [{ burn: 2 }, 'Đạn đốt cháy quái'], fuse: 'bap2' },
  no: { n: 'Nỏ thần', cost: 90, d: 'Mũi tên rất đau, xuyên cả hàng', dm: 38, wait: .6, mag: 3, load: 1.25, v: 660, rg: 420, pierce: 6, kb: 160, kick: 60, x: [{ chill: 1.5 }, 'Mũi tên làm quái chậm lại'], fuse: 'no2' },
  sao: { n: 'Đèn ông sao', cost: 110, d: 'Tia sáng nảy qua 3 con', dm: 9, wait: .2, mag: 24, load: 1.3, v: 0, rg: 175, chain: 3, kb: 10, chill: .4, x: [{ chain: 5 }, 'Tia nảy qua 5 con'], fuse: 'sao2' },
  loi: { n: 'Ống lói', cost: 140, d: 'Nổ một vùng rộng', dm: 62, wait: .85, mag: 2, load: 1.7, v: 330, rg: 330, boom: 46, kb: 200, kick: 170, x: [{ cluster: 3 }, 'Nổ xong bung thêm 3 quả con'], fuse: 'loi2' },
  ong2: { n: 'Ống thụt nảy', d: 'Đạn nảy sang 3 con nữa', dm: 11, wait: .17, mag: 14, load: .8, v: 460, rg: 280, kb: 40, bounce: 3, look: 'ong', x: [{ bounce: 5 }, 'Đạn nảy sang 5 con'] },
  bap2: { n: 'Bỏng ngô cay', d: 'Liên thanh, đốt cháy quái', dm: 6, wait: .08, mag: 54, load: 1.5, v: 440, rg: 230, spread: .1, kb: 20, burn: 2, look: 'ot', x: [{ pierce: 2 }, 'Đạn xuyên 2 con'] },
  no2: { n: 'Nỏ ba mũi', d: 'Ba mũi một lần, đều xuyên', dm: 26, wait: .55, mag: 4, load: 1.2, v: 660, rg: 420, pierce: 6, pel: 3, spread: .14, kb: 140, kick: 70, look: 'no', x: [{ chill: 1.5 }, 'Mũi tên làm quái chậm lại'] },
  sao2: { n: 'Đèn kéo quân', d: 'Tia nảy qua 6 con, làm chậm lâu', dm: 12, wait: .19, mag: 36, load: 1.2, v: 0, rg: 190, chain: 6, kb: 10, chill: 1.2, look: 'sao', x: [{ chain: 9 }, 'Tia nảy qua 9 con'] },
  loi2: { n: 'Ống lói kép', d: 'Nổ xong bung thêm 4 quả con', dm: 66, wait: .75, mag: 3, load: 1.6, v: 340, rg: 340, boom: 50, cluster: 4, kb: 200, kick: 170, look: 'loi', x: [{ cluster: 6 }, 'Nổ xong bung thêm 6 quả con'] }
};
const FAMILY = { ong2: ['ong'], bap2: ['bap', 'ot'], no2: ['no'], sao2: ['sao'], loi2: ['loi'] }, RACK = ['ot', 'bap', 'no', 'sao', 'loi'], FUSE_COST = 70;
// Ultimates: cd seconds until ready again
const ULTS = {
  ong: { cd: 14, n: 'Đạn đuổi ma', d: '20 viên tự tìm quái' }, ong2: { cd: 18, n: 'Bão đạn nảy', d: '28 viên tự tìm quái rồi còn nảy tiếp' }, ot: { cd: 20, n: 'Rồng phun lửa', d: 'phun lửa phía trước, thiêu cháy cả đám' },
  bap: { cd: 20, n: 'Nồi bắp nổ', d: 'tung 14 hạt bắp nổ tung cả vùng' }, no: { cd: 24, n: 'Tên thần Kim Quy', d: 'mũi tên khổng lồ xuyên qua mọi thứ' }, sao: { cd: 24, n: 'Mưa sao băng', d: '9 ngôi sao rơi trúng quái, làm choáng' },
  bap2: { cd: 26, n: 'Mưa bỏng lửa', d: '22 hạt bỏng nổ và đốt cháy cả vùng' }, no2: { cd: 28, n: 'Vạn tiễn', d: '40 mũi tên trút xuống một vùng' }, sao2: { cd: 30, n: 'Vòng đèn kéo quân', d: '4 tia sáng quay quanh bạn trong 4 giây' },
  loi: { cd: 30, n: 'Đại pháo', d: 'một quả pháo khổng lồ rơi từ trên trời' }, loi2: { cd: 36, n: 'Pháo liên hoàn', d: '7 tiếng nổ nối nhau thành hàng' }
};
// Monsters: w half as wide as they are, h how tall, w8 how common, from the first night they come, coin what they drop
const FOES = {
  coc: { n: 'Cóc tía', hp: 52, w: 13, h: 22, dm: 14, sight: 190, from: 1, w8: 5, coin: 2, blood: ['#7b4a92', '#a873ba', '#f0688d'] },
  troi: { n: 'Ma trơi', hp: 30, w: 9, h: 26, dm: 11, sight: 210, from: 1, w8: 4, fly: 1, coin: 1.5, blood: ['#8fe0d2', '#e2fff0', '#4aa5ad'] },
  nhin: { n: 'Bù nhìn', hp: 44, w: 10, h: 38, dm: 12, sight: 205, from: 1, w8: 3, coin: 2, blood: ['#e3bd6c', '#fbe3a0', '#26878a'] },
  chum: { n: 'Ma chum', hp: 88, w: 13, h: 36, dm: 16, sight: 150, from: 3, w8: 3, coin: 3, blood: ['#b4624a', '#dd8f66', '#8fe0d2'] },
  den: { n: 'Đèn lồng quỷ', hp: 34, w: 11, h: 34, dm: 24, sight: 220, from: 4, w8: 3, fly: 1, coin: 2, blood: ['#f2ae3d', '#d8434f', '#ffe07a'] },
  da: { n: 'Ma da', hp: 76, w: 12, h: 38, dm: 16, sight: 200, from: 6, w8: 3, coin: 3, blood: ['#17585c', '#54bcb0', '#e2fff0'] },
  ran: { n: 'Rắn hổ mây', hp: 60, w: 13, h: 30, dm: 12, sight: 230, from: 7, w8: 3, coin: 3, blood: ['#36875a', '#cfe573', '#d8434f'] },
  cop: { n: 'Cọp tinh', hp: 92, w: 18, h: 30, dm: 20, sight: 230, from: 9, w8: 3, coin: 4, blood: ['#f2ae3d', '#fffaea', '#2d3548'] },
  trang: { n: 'Quỷ nhập tràng', hp: 84, w: 11, h: 40, dm: 18, sight: 190, from: 11, w8: 4, coin: 3, blood: ['#c9b796', '#8fa0b8', '#d8434f'] },
  babi: { n: 'Ông Ba Bị', hp: 1500, w: 22, h: 58, dm: 20, sight: 999, boss: 1, daze: 260, blood: ['#7b4a92', '#e3bd6c', '#8c5a43'] },
  moc: { n: 'Mộc Tinh', hp: 2100, w: 40, h: 120, dm: 20, sight: 999, boss: 1, daze: 9999, blood: ['#8c5a43', '#36875a', '#74b868'] },
  chan: { n: 'Chằn Tinh', hp: 2700, w: 24, h: 66, dm: 22, sight: 999, boss: 1, daze: 420, blood: ['#36875a', '#74b868', '#93bf47'] }
};
const ELITE = { from: 4, kinds: ['coc', 'chum', 'nhin', 'ran', 'cop', 'trang'], hp: 3.6, dm: 1.25, size: 1.35 }; // one pack leader a night
// how monsters grow with the nights: health and damage; might is the same for what charms and companions do
const tough = n => (1 + .13 * (n - 1) + .023 * (n - 1) ** 2) * 1.1 ** beyond(n), sting = n => (1 + .1 * (n - 1)) * 1.06 ** beyond(n), might = n => 1 + .11 * (n - 1);
const bossTough = n => n > LAST ? 1.6 * (1 + .25 * beyond(n)) : { 5: 1.35, 10: 1.8, 15: 4.2 }[n] || 1;
const crowd = n => Math.min(48, 14 + 1.7 * n);
// What lies about: w8 how common
const ITEMS = {
  tim: { t: 'Tim: hồi 15 máu' }, banhmi: { w8: 5, t: 'Bánh mì: hồi 30 máu' }, dua: { w8: 3, t: 'Nước dừa: thêm một lần hồi máu' }, gio: { w8: 3, t: 'Giỏ đạn: ulti và kỹ năng hồi ngay' }, no: { w8: 4, t: 'Dừa nổ: thêm 1 quả' },
  caphe: { w8: 3, t: 'Cà phê sữa đá: chạy nhanh 10 giây' }, mam: { w8: 3, t: 'Mâm đồng: chặn 2 đòn' }, bua: { w8: 3, t: 'Bùa vàng: sát thương gấp đôi 8 giây' }, toi: { w8: 3, t: 'Tỏi: đốt quái lại gần 8 giây' },
  nhang: { w8: 2, t: 'Lư hương: quái quanh bạn chậm 8 giây' }, choi: { w8: 2, t: 'Chổi chà: quét văng cả đám' }
};
// The harder road: what makes that night worse, and what it pays
const RISKS = { dong: { t: 'quái đông hơn 40%', many: 1.4 }, hang: { t: 'quái đánh đau hơn 25%', dm: 1.25 }, li: { t: 'quái trâu hơn 45%', hp: 1.45 } };
const PRIZES = { bua: { t: () => 'thêm 1 lá bùa miễn phí' }, sung: { t: n => n < 6 ? 'một khẩu súng, gần nửa phần là bậc Sử thi' : 'một khẩu súng bậc Sử thi trở lên' }, loc: { t: n => `${40 + 12 * Math.min(n, 20)} xu và ${6 + Math.min(n, 20)} vỏ ốc` } };
