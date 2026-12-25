// The Christmas event: Pine hamlet under snow, a big tree in the middle, stolen presents, and the Sack Man dressed up as Santa.
// It fills in what event.js asks for; names such as G, D, layoutKit, FOES, babiTick, light and dist belong to the other files.
const RINKS = [[1420, 990, 210, 120], [430, 470, 190, 105]]; // frozen ponds: x, y and the two radii
const onIce = (x, y) => RINKS.some(([a, b, c, d]) => ((x - a) / c) ** 2 + ((y - b) / d) ** 2 < 1);
EVENTS.noel = {
  item: 'qua', star: 'sao5', boss: 'noel', thief: 'tinh', prize: 'loc',
  // n: how strong monsters are, counted in ordinary nights; need: presents for this row of lights; free: presents lying around; kinds: monster and how often it comes
  stages: [
    { n: 2, need: 6, free: 3, alive: 10, gap: 1.35, kinds: { troi: 5, coc: 2 } },
    { n: 3, need: 9, free: 3, alive: 12, gap: 1.1, thief: 1, kinds: { troi: 4, coc: 2, tuyet: 3 } },
    { n: 4, need: 11, free: 3, alive: 13, gap: 1, thief: 1, kinds: { troi: 3, coc: 2, tuyet: 3, nhin: 2, den: 1 } },
    { n: 5, need: 12, free: 3, alive: 14, gap: .92, thief: 1, leader: 1, kinds: { troi: 2, coc: 3, tuyet: 3, nhin: 2, den: 2, trang: 1 } },
    { n: 6, need: 14, free: 3, alive: 16, gap: .82, thief: 2, kinds: { troi: 2, coc: 3, tuyet: 4, nhin: 1, den: 2, trang: 2, chum: 1 } }
  ].map(s => ({ ...s, task: ['Nhặt quà bị trộm, mang về treo lên cây thông', 'Collect stolen presents and hang them on the tree'] })),
  bossStage: { n: 8, alive: 8, gap: 2.4, kinds: { troi: 5, tuyet: 2 }, task: ['Đánh đuổi Ông Ba Bị giả Noel', 'Drive out the false Santa'] },
  bossName: ['Ông Ba Bị giả Noel', 'the False Santa'],
  words: {
    begin: ['Ma trộm hết quà của xóm Thông! Hạ con nào ôm hộp quà, nhặt quà mang về cây thông', 'Ghosts have stolen the presents! Beat the ones that carry a box and bring the presents back to the tree'],
    carry: ['Có quà rồi! Ôm về cây thông để treo. Trúng đòn là rơi mất một hộp', 'Got one! Carry it to the tree. A hit knocks one out of your arms'],
    thief: ['Yêu tinh ôm bao quà bỏ chạy, đuổi theo mũi tên vàng!', 'A gift thief is running off with a sack, follow the gold arrow!'], gone: ['Yêu tinh chạy thoát mất rồi', 'The gift thief got away'],
    lit: [['Hàng đèn thứ nhất sáng rồi! Súng mạnh thêm một cấp', 'The first row of lights is on! Your weapons gain a level'], ['Hai hàng đèn đã sáng! Yêu tinh trộm quà vẫn còn quanh đây', 'Two rows are shining! The thieves are still about'], ['Ba hàng đèn! Ma quỷ bắt đầu chói mắt rồi', 'Three rows! The light is starting to hurt them'], ['Bốn hàng đèn! Chỉ còn hàng trên cùng', 'Four rows! Only the top one is left'], ['Cây thông sáng rực! Ông Ba Bị giả Noel xông tới cướp cây', 'The whole tree is shining! The false Santa storms in to take it']],
    win: ['Ông Ba Bị bỏ chạy, quà về lại xóm Thông. Giáng sinh an lành!', 'The Sack Man flees and the presents are home. Merry Christmas!'],
    up: ['Ánh đèn cây thông đỡ bạn dậy!', 'The light of the tree lifts you back up!'],
    won: ['Giáng sinh an lành', 'Merry Christmas'], lost: ['Cây thông chưa kịp sáng', 'The tree is still dark'], stage: ['hàng đèn', 'rows of lights'], count: ['Số quà đã treo:', 'Presents hung:'],
    wonText: ['Cây thông sáng rực giữa xóm, đứa nhỏ nào cũng có quà.', 'The tree shines over the hamlet, and every child has a present.'], lostText: ['Bọn trẻ vẫn đang chờ quà. Đứng dậy thử lại nhé.', 'The children are still waiting for their presents. Get up and try again.'],
    how: [['item qua', ['Giành lại quà', 'Win back presents'], ['Hạ con quái có hộp quà trên đầu rồi nhặt hộp quà nó làm rơi. Quà cũng nằm rải rác quanh xóm.', 'Beat monsters with a box over their heads and pick up what they drop. Some presents lie around the hamlet.']], ['item sao5', ['Thắp sáng cây thông', 'Light the tree'], ['Mang quà về cây ở giữa xóm. Đủ quà là một hàng đèn sáng: quái bị đẩy lùi, bạn được hồi máu, bùa và súng.', 'Bring them to the tree in the middle. Enough of them lights a row: monsters are thrown back and you get health, a charm and a gun.']], ['foe noel', ['Đuổi Ba Bị giả Noel', 'Drive out the false Santa'], ['Sáng đủ năm hàng thì ông ta xông tới. Né vệt đỏ và quà nổ rơi từ trên trời.', 'He storms in when all five rows shine. Keep off the red marks and the exploding presents.']]]
  },
  foes: {
    tuyet: { hp: 70, dm: 10, sp: 36, r: 11, coin: 2.2 }, // keeps its distance and throws snowballs that slow you down
    tinh: { hp: 120, dm: 0, sp: 92, r: 9, coin: 3, flees: 1 }, // runs away with four presents
    noel: { hp: 6800, dm: 17, sp: 44, r: 24, boss: 1 }
  },
  radius: { cay: 24, thong: 8, nguoituyet: 9, keogay: 4, hopto: 14 },
  map: {
    n: ['Xóm Thông', 'Pine hamlet'], start: [960, 800], home: [960, 560], heart: [960, 700], drum: [1130, 650], shop: [-999, -999], gate: [960, 1330], ponds: [], slow: 1, snow: true, lamp: 'dsao', night: [104, 124, 186], ice: onIce,
    hats: ['troi', 'coc', 'nhin', 'trang', 'chum'], // these wear a red hat here, and so do the heroes
    frost: ['choi', 'sap', 'gieng', 'trong', 'rom', 'cua', 'lu', 'thung'], // props with snow lying on them
    build() {
      const { seeded, props, breakables, add, all, cluster } = layoutKit(2512); add('cay', 960, 700); add('trong', 1130, 650); add('cua', 960, 1330);
      all('choi', [[700, 520], [1220, 520], [620, 800], [1310, 770], [760, 1010], [1170, 1040], [330, 760], [1620, 640], [300, 1160], [1640, 1230], [960, 300], [560, 250], [1400, 260]]); all('sap', [[790, 660], [1050, 880], [860, 900]]); all('gieng', [[1180, 800]]);
      all('nguoituyet', [[860, 560], [1070, 540], [560, 930], [1390, 640], [520, 620], [1090, 1180], [820, 1190], [1560, 850], [360, 940]]); all('hopto', [[905, 640], [1022, 636], [700, 880], [1260, 640], [1700, 400], [240, 300]]);
      all('keogay', [[905, 1010], [1015, 1010], [905, 1110], [1015, 1110], [905, 1210], [1015, 1210], [850, 780], [1070, 780], [840, 620], [1085, 610]]); all('rom', [[470, 1090], [1480, 480], [1240, 1210], [240, 560]]);
      for (let i = 0, t = 0; i < 120 && t < 6000; t++) { // pines everywhere, thicker towards the edge
        const x = 30 + seeded() * (WW - 60), y = 80 + seeded() * (WH - 95), mid = Math.hypot((x - 960) / 1.3, y - 700); if (mid < 330 || seeded() > .15 + (mid - 330) / 500 || Math.abs(x - 960) < 60 && y > 700 || onIce(x, y) || onIce(x - 24, y) || onIce(x + 24, y) || onIce(x, y - 20) || !props.every(o => Math.hypot(o.x - x, o.y - y) > (o.p === 'choi' ? 66 : 46))) continue; add('thong', x, y); i++;
      }
      [[760, 760, 3], [1180, 900, 2], [680, 640, 2], [1290, 900, 3], [860, 480, 2], [1090, 440, 3], [430, 860, 3], [1540, 740, 3], [330, 1230, 2], [1560, 1240, 3], [600, 330, 3], [1330, 330, 2], [960, 390, 2], [700, 1110, 3], [1240, 1120, 2], [200, 700, 2], [1750, 700, 2], [960, 1180, 2], [1100, 1290, 3], [800, 1300, 2]].forEach(c => cluster(...c));
      return { props, breakables, lamps: [[840, 700], [1080, 700], [880, 830], [1040, 830], [880, 570], [1045, 565], [905, 960], [1015, 960], [905, 1160], [1015, 1160], [660, 560], [1260, 570], [650, 850], [1350, 820], [370, 800], [1580, 690], [600, 300], [1360, 310], [960, 350], [340, 1200], [1600, 1270], [430, 340], [1420, 1130], [1210, 1080], [720, 1050]] };
    },
    paint(h, col) { // the colour of every pixel of the ground
      const [s1, s2, s3, s4, tr, tr2, b1, b2, b3, mo, i1, i2, i3, rim] = ['#dfeaf4', '#cddcea', '#f3f9fd', '#c0d2e4', '#b4c3d0', '#a99f98', '#c98863', '#d79a70', '#b87556', '#a0674f', '#93c6de', '#aedcec', '#d8f1f8', '#a5c3d8'].map(col);
      return (x, y) => {
        const n = h(x >> 1, y), wob = 6 * Math.sin(x / 23) + 5 * Math.sin(y / 17), soft = Math.sin(x / 70 + 2 * Math.sin(y / 60)) + Math.sin(y / 48 - x / 130);
        for (const [a, b, c, d] of RINKS) { const q = ((x - a) / c) ** 2 + ((y - b) / d) ** 2; if (q < 1) return (x + y * 2 + (Math.sin(y / 9) * 14 | 0)) % 97 === 0 || (x * 2 - y + 900) % 131 === 0 ? i3 : Math.sin(x / 33 + y / 19) > .55 ? i2 : i1; if (q < 1.13 + wob / 160) return rim; }
        const ring_ = Math.hypot((x - 960) / 1.25, y - 712), yard = ring_ < 150 + wob, path = Math.abs(x - 960 + wob) < 27 && y > 800 || Math.abs(y - 712 + wob) < 20 && Math.abs(x - 960) < 640 || Math.abs(x - 960 + wob) < 20 && y < 640 && y > 330;
        if ((yard || path) && soft + n * .9 < (yard ? .75 : .1)) { if (!yard) return n < .2 ? tr2 : tr; const row = y / 6 | 0, sx = x + row % 2 * 6, k = ((sx / 12 | 0) * 7 + row * 13) % 9; return y % 6 === 0 || sx % 12 === 0 ? mo : k === 0 ? b2 : k === 4 ? b3 : b1; }
        return n < .03 ? s4 : n > .965 ? s3 : soft > 1.15 ? s3 : soft < -1.2 ? s2 : s1;
      };
    }
  },

  // ---------- how its own monsters walk: each returns the direction and the speed ----------
  moves: {
    tuyet(e, dt, d, dx, dy, mx, my, v) {
      const p = G.p, clear = canSee(e, p); if (!clear) { if (e.t > 2) e.t = 1.7; } else if (d < 80) { mx = -mx * .7; my = -my * .7; } else if (d < 140) mx = my = 0;
      if (d < 210 && e.t > 2.6) { e.t = 0; G.bad.push({ snow: 1, x: e.x, y: e.y - 20, vx: dx / d * 125, vy: (p.y - 12 - e.y + 20) / d * 125, t: 2.2 }); sfx('nem', e.x, e.y, .4); } return [mx, my, v];
    },
    tinh(e, dt, d, dx, dy, mx, my, v) { // looks around for the way that leads furthest from the hero
      if ((e.life -= dt) <= 0) { G.foes.splice(G.foes.indexOf(e), 1); burst(e.x, e.y - 12, ['#ffffff', '#cfe2f2'], 22, 110); toast(T(EVENTS.noel.words.gone)); sfx('mat'); e.dead = 1; return [0, 0, 0]; }
      if ((e.turn = (e.turn || 0) - dt) <= 0 || !e.run) {
        e.turn = rand(.25, .45); let best = -1e9; for (let i = 0; i < 14; i++) {
          const a = i / 14 * TAU + rand(-.2, .2), x = e.x + Math.cos(a) * 64, y = e.y + Math.sin(a) * 64; if (x < 60 || y < 90 || x > WW - 60 || y > WH - 50 || SOLID.some(s => Math.hypot(s.x - x, s.y - y) < s.r + 12 || Math.hypot(s.x - e.x - Math.cos(a) * 30, s.y - e.y - Math.sin(a) * 30) < s.r + 9)) continue;
          const k = Math.hypot(x - G.p.x, y - G.p.y) + (e.run ? (Math.cos(a) * e.run[0] + Math.sin(a) * e.run[1]) * 26 : 0) - Math.hypot(x - 960, y - 700) * .12; if (k > best) { best = k; e.run = [Math.cos(a), Math.sin(a)]; }
        } e.run ||= [-dx / d, -dy / d];
      } if (d > 300) v *= .35; e.left = e.run[0] < 0; return [...e.run, v];
    },
    noel(e, dt, d, dx, dy, mx, my, v) { // the sack man's own tricks, and presents that rain down and explode
      const rage = e.hp < e.max / 2; if (rage) v *= 1.2;
      if (e.wind > 0 && e.move === 'rain') { if ((e.wind -= dt) > 0) return [0, 0, 0]; e.rain = rage ? 7.5 : 10; e.bags = Math.max(e.bags || 0, 1); rest(e, 'babi_toss', .5); sfx('nem', e.x, e.y); const p = G.p, m = moveDir(), n = rage ? 9 : 6; for (let i = 0; i < n; i++) { const t = .95 + i * .16, a = rand(0, TAU), r = i ? rand(30, 120) : 0; G.warn.push({ gift: 1, x: clamp(p.x + m.x * i * 12 + Math.cos(a) * r, 24, WW - 24), y: clamp(p.y + m.y * i * 12 + Math.sin(a) * r, 40, WH - 20), r: 27, t, t0: t, dm: 16 }); } return [0, 0, 0]; }
      if (!(e.dash > 0) && !(e.wind > 0) && !(e.hold > 0) && (e.rain = (e.rain ?? 5) - dt) <= 0) { e.move = 'rain'; e.wind = e.w0 = .9; sfx('noel', e.x, e.y); return [0, 0, 0]; }
      return babiTick(e, dt, d, dx, dy, mx, my, v);
    }
  },

  start() { TRACKS.length = 0; },

  // ---------- the look ----------
  spot(n) { const l = A.BULBS.filter(b => b[2] === Math.min(4, G.event.stage)), b = l[n % l.length]; return [MAP.heart[0] - 78 + b[0], MAP.heart[1] - 196 + b[1]]; }, // where on the tree a present flies to
  prop: () => 'cay' + G.event.stage,
  lights(lit) { const [x, y] = MAP.heart, n = G.event.stage; lit(x, y - 60, 130 + n * 26, '255,214,150', .55 + n * .09); if (n > 4) lit(x, y - 180, 90, '255,235,170'); },
  over(E, cx, cy, see) {
    const [x, y] = MAP.heart, n = E.stage, t = G.t; if (!see(x, y, 160, 240)) return drawGiftRain();
    for (let i = 0; i < A.BULBS.length; i++) { const [a, b, r, c] = A.BULBS[i], on = r < n; if (!on && !(r === n && Math.sin(t * 9 + i * 2) > .96)) continue; const k = .55 + .45 * Math.sin(t * 3 + i * 1.9), X = x - 78 + a, Y = y - 196 + b; g.globalAlpha = on ? k : .5; light(X, Y, 9, ['255,90,90', '255,200,90', '120,235,225', '255,130,190'][c]); g.globalAlpha = 1; if (on && k > .7) { g.fillStyle = '#fffaea'; g.fillRect(X - 1, Y - 1, 1, 1); } }
    if (n) { g.globalAlpha = .22 + n * .05; light(x, y - 80, 100, '255,190,110'); g.globalAlpha = 1; }
    if (n > 4) { light(x, y - 182, 44 + Math.round(Math.sin(t * 2.4)) * 2, '255,224,122'); g.globalAlpha = .5; g.fillStyle = '#fff6da'; const r = 18 + Math.sin(t * 2.4) * 4; g.fillRect(x - r, y - 182, r * 2, 1); g.fillRect(x, y - 182 - r, 1, r * 2); g.globalAlpha = 1; }
    if (E.glow > 0) { g.globalAlpha = Math.min(1, E.glow) * .6; light(x, y - 80, 170, '255,235,180'); g.globalAlpha = 1; }
    drawGiftRain();
  }
};
function drawGiftRain() { for (const q of G.warn) if (q.gift && q.t > 0 && q.t < .55) { const up = q.t * 420; light(q.x, q.y - up - 8, 18, '255,120,100'); g.drawImage(A.item('qua'), Math.round(q.x) - 10, Math.round(q.y - up) - 18, 20, 20); } }

// ---------- snow underfoot ----------
// on ice the hero keeps sliding: the speed follows the keys slowly instead of at once
function glide(p, vx, vy, dt) { const k = MAP.ice?.(p.x, p.y) ? Math.min(1, dt * 2.6) : 1, f = k < 1 ? 1.3 : 1; p.gx = (p.gx || 0) + (vx * f - (p.gx || 0)) * k; p.gy = (p.gy || 0) + (vy * f - (p.gy || 0)) * k; p.x += p.gx * dt; p.y += p.gy * dt; }
const TRACKS = []; // footprints: x, y, time
function track(x, y) { if (MAP.ice?.(x, y)) return; TRACKS.push([Math.round(x), Math.round(y), G.t]); if (TRACKS.length > 160) TRACKS.shift(); }
function drawTracks() { for (const [x, y, t] of TRACKS) { const k = 1 - (G.t - t) / 14; if (k <= 0 || t > G.t) continue; g.globalAlpha = .5 * k; g.fillStyle = '#7f9dbb'; g.fillRect(x - 2, y - 1, 4, 2); g.fillStyle = '#ffffff'; g.fillRect(x - 2, y + 1, 4, 1); } g.globalAlpha = 1; }
