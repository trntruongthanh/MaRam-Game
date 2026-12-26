// Home page: the moving poster, and the lists drawn from the game's own art.
{
  const $ = id => document.getElementById(id), A = ART; let lang = 'vi';
  try { if (localStorage.getItem('lang') === 'en') lang = 'en'; } catch (e) {}
  const L = p => p[lang === 'en' ? 1 : 0];
  const LANDS = [
    ['dinh', 'babi', ['Sân Đình', 'Village Hall'], ['Đêm 1 đến 5', 'Nights 1 to 5'], ['Sân gạch rộng giữa làng, nhiều chum và thùng để đập lấy tiền.', 'A wide brick yard at the heart of the village, full of jars to break for coins.'], ['Ông Ba Bị ném những cái bị đầy ma trơi.', 'The Sack Man throws sacks full of ghost flames.']],
    ['cho', 'moc', ['Chợ Nổi', 'Floating Market'], ['Đêm 6 đến 10', 'Nights 6 to 10'], ['Sàn gỗ nối nhau bằng cầu hẹp. Rơi xuống nước là mất máu, dưới đó còn có ma da.', 'Decks joined by narrow bridges. Falling in costs health, and water ghosts are waiting.'], ['Mộc Tinh cho rễ đâm lên dưới chân bạn.', 'The Tree Demon sends roots up under your feet.']],
    ['tram', 'chan', ['Rừng Tràm', 'Cajuput Forest'], ['Đêm 11 đến 15', 'Nights 11 to 15'], ['Những cù lao giữa bèo xanh. Cứ một lúc sương lại dâng, chỉ còn thấy quanh lồng đèn.', 'Islands in green duckweed. Now and then fog rises and only the lanterns stay clear.'], ['Chằn Tinh vung rìu, dậm đất, húc đổ cả cây.', 'The Ogre King swings an axe, stomps, and knocks down trees.']]
  ];
  const TEAM = [
    ['ti', 'bap', ['Tí', 'Tí'], ['Chăn trâu, nhanh nhẹn. Lộn nhào để né đòn. Dễ chơi nhất.', 'A nimble buffalo herder. Rolls through attacks. Easiest to play.']],
    ['man', 'no', ['Mận', 'Mận'], ['Lái ghe chợ nổi. Chạy nhanh, quất khăn hất văng quái.', 'A floating market pilot. Fast, and whips monsters away with a scarf.']],
    ['tu', 'loi', ['Bác Tư', 'Uncle Tư'], ['Trưởng xóm lì đòn. Gõ mõ làm cả bầy choáng váng.', 'The sturdy hamlet chief. A knock on the gong stuns the whole crowd.']],
    ['ren', 'ot', ['Chú thợ rèn', 'Blacksmith'], ['Đập đe hất tung cả bầy. Mở bằng vỏ ốc.', 'Slams an anvil and sends a crowd flying. Unlocked with shells.']],
    ['nuoc', 'sao', ['Bà bán nước', 'Drink seller'], ['Uống trà là hồi máu. Mở bằng vỏ ốc.', 'A sip of tea restores health. Unlocked with shells.']]
  ];
  const GUNS = [
    ['bap', 'gun', 'ot', 'bap2', ['Bỏng ngô cay', 'Spicy popcorn'], ['Bắn liên thanh, trúng là cháy.', 'Rapid fire that sets monsters alight.']],
    ['no', 'item', 'bua', 'no2', ['Nỏ ba mũi', 'Triple crossbow'], ['Ba mũi tên một lần, xuyên cả hàng.', 'Three bolts at once, straight through a line.']],
    ['loi', 'item', 'no', 'loi2', ['Ống lói kép', 'Double cannon'], ['Nổ xong lại bung thêm bốn quả con.', 'Each blast scatters four more.']],
    ['ong', 'item', 'mam', 'ong2', ['Ống thụt nảy', 'Ricochet gun'], ['Đạn nảy từ con này sang con khác.', 'Shots bounce from one monster to the next.']],
    ['sao', 'item', 'nhang', 'sao2', ['Đèn kéo quân', 'Parade lantern'], ['Tia sáng nối sáu con, làm chậm cả bầy.', 'A beam that links six monsters and slows them.']]
  ];
  const KEYS = [[['Di chuyển', 'Move'], ['A D hoặc phím mũi tên, W để leo dây; hoặc kéo bên trái màn hình', 'A D or the arrows, W to climb; or drag the left side']], [['Nhảy', 'Jump'], ['Space, bấm lần nữa để nhảy đôi', 'Space, again in the air for a double jump']], [['Lăn né', 'Roll'], ['Shift hoặc X, lăn xuyên qua quái', 'Shift or X, straight through monsters']], [['Chém và bắn', 'Slash and shoot'], ['Chuột trái và chuột phải, hoặc V và C, tự ngắm', 'Left and right mouse, or V and C, with auto-aim']], [['Kỹ năng và Ulti', 'Skill and ultimate'], ['G và R', 'G and R']], [['Dừa nổ, đổi súng', 'Bomb, swap guns'], ['B và Z', 'B and Z']], [['Uống nước dừa, lấy đồ', 'Drink, pick up'], ['Q và F', 'Q and F']], [['Tay cầm', 'Gamepad'], ['Cắm vào rồi bấm một nút là chơi được', 'Plug it in, press a button and play']]];
  const TIPS = [[['Cổng làng', 'Village gate'], ['Ở cuối mỗi màn, đi qua là trời sáng', 'At the far end of every level, walk through and it is dawn']], [['Miếu làng', 'Shrine'], ['Chạm vào để hồi máu, ngã thì đứng dậy ở đó', 'Touch it to heal, and to get up there after a fall']], [['Quái canh người', 'Guards'], ['Hạ hết để cứu dân làng, mỗi người giúp lại một cách', 'Beat them to free a villager, who helps you in return']], [['Chum và thùng', 'Jars and crates'], ['Đập ra tiền, máu và vật phẩm', 'Break them for coins, health and items']], [['Buổi sáng', 'Morning'], ['Đi bộ trong làng để lấy bùa, mua, nâng và ghép súng', 'Walk the village for charms, guns, upgrades and fusing']], [['Lưu ván', 'Saving'], ['Tự lưu trên máy bạn vào đầu mỗi đêm và buổi sáng', 'Saved on your device every night and every morning']]];
  const pic = (a, c = '') => `<canvas class="${c}" data-a="${a}"></canvas>`;
  function fill(id, html) { $(id).innerHTML = html; $(id).querySelectorAll('canvas').forEach(c => { const [t, ...a] = c.dataset.a.split(' '), s = A[t](...a); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); }); }
  const gate = () => { const c = $('portal').firstElementChild, g = c.getContext('2d'); g.imageSmoothingEnabled = false; drawPortal(g, c.width, c.height, performance.now() / 1000); };
  function render() {
    document.documentElement.lang = lang; document.title = L(['Ma Rằm - Giữ làng mười lăm đêm trăng', 'Ma Rằm - Ghosts of the full moon']);
    document.querySelectorAll('[data-en]').forEach(e => { e.dataset.vi ??= e.textContent; e.textContent = e.dataset[lang]; });
    for (const i of ['vi', 'en']) $(i).setAttribute('aria-pressed', i === lang);
    if (EVENT_TEXT[SEASON.event]) { const e = EVENT_TEXT[SEASON.event]; $('event').hidden = false; fill('event', `${pic('scene ' + SEASON.event)}<div><small>${L(e.tag)}</small><h2>${L(e.n)}</h2><p>${L(e.d)}</p><p><b>${L(e.prize)}</b></p><a class="go" href="play/cu.html#sukien">${L(['Chơi sự kiện', 'Play the event'])}</a></div>`); }
    document.querySelector('.sky').textContent = L(PORTAL.n);
    $('portal').innerHTML = `<canvas width="260" height="170" aria-hidden="true"></canvas><div><small>${L(PORTAL.tag)}</small><h2>${L(PORTAL.n)}</h2><p>${L(PORTAL.d)}</p><a class="go" href="play/cu.html">${L(PORTAL.go)}</a></div>`; gate();
    document.querySelectorAll('.sky,#portal .go').forEach(a => a.addEventListener('click', passGate));
    fill('lands', LANDS.map(([m, b, n, when, d, k]) => `<article><div class="shot">${pic('map ' + m)}${pic('foe ' + b, 'boss')}</div><div><h3>${L(n)}</h3><p class="pink">${L(when)}</p><p>${L(d)}</p><p>${L(k)}</p></div></article>`).join(''));
    fill('team', TEAM.map(([h, g, n, d]) => `<article><div class="stand">${pic(`armed ${h} ${g}`)}</div><h3>${L(n)}</h3><p>${L(d)}</p></article>`).join(''));
    fill('pets', Object.entries(PETS).map(([k, q]) => `<article><div class="stand">${pic('hero ' + k)}</div><h3>${L(q.n)}</h3><p><b class="rk" style="--rk:${RANKS[q.rk].c}">${L(RANKS[q.rk].n)}</b></p><p>${L(q.d)}</p></article>`).join(''));
    fill('guns', GUNS.map(([a, t, i, to, n, d]) => `<article><div class="mix">${pic('gun ' + a)}+${pic(t + ' ' + i)}=</div>${pic('gun ' + to, 'big')}<h3>${L(n)}</h3><p>${L(d)}</p></article>`).join('') + `<article class="more"><div>${['banhmi', 'caphe', 'dua', 'toi', 'choi', 'keo', 'tim', 'vang'].map(i => pic('item ' + i)).join('')}</div><h3>${L(['Còn nhiều đồ nữa', 'And plenty more'])}</h3><p><a class="see" href="design/index.html">${L(['Xem đủ súng, quái và vật phẩm', 'See every gun, monster and item'])}</a></p></article>`);
    for (const [id, list] of [['pc', KEYS], ['tips', TIPS]]) $(id).innerHTML = list.map(([a, b]) => `<dt>${L(a)}</dt><dd>${L(b)}</dd>`).join('');
  }
  for (const i of ['vi', 'en']) $(i).onclick = () => { lang = i; try { localStorage.setItem('lang', i); } catch (e) {} render(); };
  render();

  const cv = $('poster'), g = cv.getContext('2d'), top = $('top'), title = document.querySelector('.title'); let W, H, moon, t = 0;
  function size() {
    const w = top.clientWidth, h = top.clientHeight, S = Math.max(2, Math.round(Math.min(w / 330, h / 200) * 2) / 2) * (w < 600 ? 1.12 : 1), r = Math.min(h * .33, w * .43), y = Math.max(r + 66, h * .42);
    W = Math.ceil(w / S); H = Math.ceil(h / S); cv.width = W; cv.height = H; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px'; g.imageSmoothingEnabled = false; moon = [w / 2 / S, y / S, r / S];
    title.style.setProperty('--r', r + 'px'); title.style.top = y + 'px';
  }
  const draw = () => A.poster(g, W, H, t, moon, SEASON.snow); size(); draw(); addEventListener('resize', () => { size(); draw(); });
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) setInterval(() => { if (!document.hidden && scrollY < top.clientHeight) { t++; draw(); } }, 130);

  // the Sky Gate moves only while it is on screen
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) setInterval(() => { const b = $('portal').getBoundingClientRect(); if (!document.hidden && b.top < innerHeight && b.bottom > 0) gate(); }, 80);

  // snow over the whole page: thick over the poster, light over the text below. People who asked for less motion get none.
  if (SEASON.snow && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    const sc = $('snow'), s = sc.getContext('2d'), PX = 3; let last = 0, w = 0, h = 0; sc.hidden = false;
    const fall = now => {
      requestAnimationFrame(fall); if (document.hidden || now - last < 32) return; last = now; const a = Math.ceil(innerWidth / PX), b = Math.ceil(innerHeight / PX); if (a !== w || b !== h) { w = sc.width = a; h = sc.height = b; }
      s.clearRect(0, 0, w, h); snowfall(s, w, h, now / 1000, { y: scrollY / PX, many: scrollY < top.clientHeight * .7 ? 2.4 : .5, edge: true });
    };
    requestAnimationFrame(fall);
  }
}
