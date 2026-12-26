// The old shrine: on some nights it rises half way through. Standing in its ring takes a strong charm at once, and a curse until dawn.
// Read by game.js; names such as G, T, A, WILD, lv, gainCharm and freeSpot belong to game.js, rush to road.js.
const SHRINE = { from: 3, odds: .65, r: 26, hold: 1.4, wait: 7 }; // first night, chance a night, ring in px, seconds to stand in it, seconds the dawn waits for a decision
// dm damage taken, sp own speed; pay: share of the health left that is given up at once; mute: no skill and no ultimate
const CURSES = {
  dau: { n: ['Da mỏng', 'Thin skin'], d: ['trúng đòn đau hơn 50%', 'hits hurt 50% more'], dm: 1.5 },
  cham: { n: ['Chân nặng', 'Heavy feet'], d: ['đi chậm hơn 18%', 'you walk 18% slower'], sp: .82 },
  cam: { n: ['Câm phép', 'Silence'], d: ['không dùng được kỹ năng và ulti', 'no skill and no ultimate'], mute: 1 },
  mau: { n: ['Hiến máu', 'Blood price'], d: ['mất ngay 40% máu đang có', 'lose 40% of your current health now'], pay: .4 }
};
const cursed = k => G.curse && CURSES[G.curse][k] || (k === 'mute' ? 0 : 1);
const shrinePack = () => 8 + Math.round(Math.min(G.night, 20) * .7); // monsters it calls

function planShrine() { // at the start of a night
  G.curse = ''; G.shrine = null; if (G.story || G.event || bossOf(G.night) || G.night < SHRINE.from || Math.random() > SHRINE.odds) return;
  G.shrine = { wait: Math.round(G.left * rand(.35, .6)), up: 0 };
}
function shrineTick(dt) {
  const s = G.shrine, p = G.p; if (!s || s.done) return; if (G.over) { s.done = 1; return; }
  if (!s.up) {
    if (G.left > s.wait || G.ev || G.rush) return; const wild = WILD.filter(c => lv(c[0]) < 2), all = wild.length ? wild : CHARMS;
    let q = freeSpot(190); for (let i = 0; i < 30 && dist(q, p) > 430; i++) q = freeSpot(190);
    Object.assign(s, { up: .01, x: q.x, y: q.y, k: 0, clear: 0, charm: pick(all), curse: pick(Object.keys(CURSES)) }); s.pack = shrinePack();
    burst(q.x, q.y - 10, ['#c9a2ff', '#ffe07a', '#7d5bbe'], 24, 120); toast(T(['Miếu cổ hiện lên! Chạy theo mũi tên tím', 'An old shrine rises! Follow the purple arrow']), 3000); sfx('go'); sfx('goi'); return;
  }
  s.up = Math.min(1, s.up + dt * 1.6); if (!G.left && !G.foes.length && !G.rush) s.clear += dt;
  if (dist(s, p) < SHRINE.r) { if ((s.k += dt) >= SHRINE.hold) takeShrine(); } else s.k = Math.max(0, s.k - dt * 2);
}
const shrineHolds = () => { const s = G.shrine; return !!s && !s.done && (!s.up || s.clear < SHRINE.wait); }; // the night waits for a shrine still to come, and a moment for the decision
function takeShrine() {
  const s = G.shrine, p = G.p, c = CURSES[s.curse]; s.done = 1; s.taken = 1; G.curse = s.curse; gainCharm(s.charm[0]); if (c.pay) { const n = Math.floor(p.hp * c.pay); p.hp -= n; num('-' + n, p.x, p.y - 34, '#c9a2ff'); }
  rush(s.pack); G.shake = 6; ring(s.x, s.y - 8, 90, '#c9a2ff'); burst(s.x, s.y - 20, ['#c9a2ff', '#ffe07a', '#fffaea'], 30, 150); sfx('ghep'); PAD.rumble(.5, .4, 260);
  toast(T(['Được bùa ', 'Charm: ']) + T(s.charm[2]) + T(['. Lời nguyền ', '. Curse: ']) + T(c.n) + T([' tới sáng, quái đang ùa tới!', ' until dawn, and monsters are coming!']), 3400);
}
function shrineCard() { // while the hero is near; nothing to press, so it works the same on every device
  const s = G.shrine; if (!s?.up || s.done || G.over || dist(s, G.p) > 95) return null; const c = CURSES[s.curse];
  return { id: 'shrine' + G.night, kind: 'gate shrine', art: charmPic(s.charm), name: T(['Miếu cổ: ', 'Old shrine: ']) + T(s.charm[2]), text: `${T(s.charm[3])}.<br><b class="cost">${T(['Đổi lại: ', 'In return: '])}${T(c.d)}${T([' tới sáng, thêm ', ' until dawn, and '])}${s.pack}${T([' con quái ùa tới.', ' more monsters at once.'])}</b><br>${T(['Đứng trong vòng tím để nhận', 'Stay in the purple ring to accept'])}` };
}
const curseLine = () => G.curse && !G.over ? `<u>${T(['Lời nguyền: ', 'Curse: '])}${T(CURSES[G.curse].d)}</u>` : '';
const shrineHere = () => G.shrine?.up && !G.shrine.done && !G.over ? G.shrine : null;
function drawShrineRing() { // on the ground, under everyone
  const s = shrineHere(); if (!s) return; const b = Math.sin(G.t * 3) * 1.5; g.globalAlpha = s.up; g.fillStyle = 'rgba(160,110,240,.2)'; g.beginPath(); g.ellipse(s.x, s.y, SHRINE.r + 4 + b, (SHRINE.r + 4 + b) * .7, 0, 0, TAU); g.fill();
  g.strokeStyle = '#c9a2ff'; g.lineWidth = 1.5; g.stroke(); if (s.k > 0) { g.strokeStyle = '#ffe07a'; g.lineWidth = 4; g.beginPath(); g.ellipse(s.x, s.y, SHRINE.r + 4, (SHRINE.r + 4) * .7, 0, -TAU / 4, -TAU / 4 + TAU * Math.min(1, s.k / SHRINE.hold)); g.stroke(); } g.lineWidth = 1; g.globalAlpha = 1;
}
function shrineList(list, see) { // the hero can walk behind it, so it is not solid
  const s = shrineHere(); if (!s || !see(s.x, s.y, 50, 90)) return; const y = s.y - 14;
  list.push([y, () => { const c = A.prop('mieu'), h = Math.max(1, Math.round(c.height * ease(s.up))); g.drawImage(c, 0, 0, c.width, h, Math.round(s.x - c.width / 2), Math.round(y - h), c.width, h); const z = Math.round(Math.sin(G.t * 3) * 2); if (s.up >= 1) { if (s.charm[0] === 'cho') g.drawImage(A.hero(petLook()), s.x - 9, y - 80 + z, 18, 20); else g.drawImage(A.item(s.charm[1]), s.x - 9, y - 78 + z, 18, 18); } }]);
}
function shrineGlow() { const s = shrineHere(); if (s) { light(s.x, s.y - 34, 60 + (Math.sin(G.t * 4) * 3 | 0), '170,110,255'); light(s.x, s.y - 80, 20, '255,225,150'); } }
