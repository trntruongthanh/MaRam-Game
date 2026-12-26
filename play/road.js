// The red gate: from the dawn of the second night it stands beside the village gate, and leads to a harder night that pays more.
// Read by game.js; names such as G, T, A, MAP, MOODS, pick and light belong to game.js, GATE and drawGate to gate.js.
const ROAD_FROM = 3; // the first night that can be reached through it. Never a boss night, never in story mode or an event
// what makes the night harder: crowd and alive for the number of monsters, hp health, sp speed, dm damage
const RISKS = {
  dong: { t: ['quái đông hơn 40%', '40% more monsters'], crowd: 1.4, alive: 1.2 },
  hang: { t: ['quái nhanh hơn 15%, đánh đau hơn 25%', 'monsters 15% faster and hit 25% harder'], sp: 1.15, dm: 1.25 },
  li: { t: ['quái trâu hơn 45%', 'monsters have 45% more health'], hp: 1.45 }
};
const roadCoins = n => 40 + 12 * Math.min(n, 20), roadShells = n => 6 + Math.min(n, 20);
const PRIZES = { // paid when the sun rises on that night
  bua: { t: () => ['thêm 1 lá bùa miễn phí trong cửa hàng', '1 more free charm in the shop'] },
  sung: { t: n => n < 6 ? ['một khẩu súng, gần nửa phần là bậc Sử thi', 'a gun, almost half the time an Epic one'] : ['một khẩu súng bậc Sử thi trở lên', 'an Epic gun or better'] },
  loc: { t: n => [`${roadCoins(n)} xu và ${roadShells(n)} vỏ ốc`, `${roadCoins(n)} coins and ${roadShells(n)} shells`] }
};
const risky = k => G.path && RISKS[G.path.risk][k] || 1;
const shopPicks = () => (G.saved.do ? 2 : 1) + (G.over && G.path?.prize === 'bua' ? 1 : 0); // free charms in the shop this morning

function planRoad(n) { // decided once, so the card stays the same; never the same kind of night as behind the village gate
  if (G.road?.n === n) return G.road; const mood = pick(Object.keys(MOODS).filter(k => k !== G.moods[n]));
  return G.road = { n, mood, risk: pick(Object.keys(RISKS).filter(k => k !== 'dong' || mood !== 'mau')), prize: pick(Object.keys(PRIZES).filter(k => k !== G.path?.prize)) }; // a blood moon is a crowd already
}
const roadHere = () => !G.story && !G.event && !!MAP.red && more() && G.night + 1 >= ROAD_FROM && !bossOf(G.night + 1);
const roadOpen = () => gateReady() && G.gate >= 1 && roadHere();
function raiseRoad() { // its walls, once the sun is up; whoever stands there is moved out of the way
  if (!roadHere()) return; const [x, y] = MAP.red; planNight(G.night + 1); planRoad(G.night + 1); SOLID.push(...GATE_WALLS.map(([a, r]) => ({ x: x + a, y: y - 5, r, red: 1 }))); G.gridOld = 1;
  if (Math.abs(G.p.x - x) < 60 && Math.abs(G.p.y - y + 5) < 22) G.p.y = y + 24; burst(x, y - 20, ['#ff7a6b', '#ffb347', '#7d2f3a'], 30, 130);
}
const razeRoad = () => { SOLID = SOLID.filter(s => !s.red); };
function takeRoad() { const q = G.road; G.moods = [...G.moods]; G.moods[q.n] = q.mood; G.path = { n: q.n, risk: q.risk, prize: q.prize }; }
function roadCard() {
  const q = G.road, n = q.n, m = MOODS[q.mood];
  return { id: 'red' + n, kind: 'gate red', art: pic('moon ' + Math.min(LAST_NIGHT, n)), name: T(['Cổng đỏ, đêm ', 'Red gate, night ']) + n, text: `${T(m.n)}: ${T(m.d)}. <b>${T(['Khó hơn: ', 'Harder: '])}${T(RISKS[q.risk].t)}.</b><br><b class="won">${T(['Trụ được thì thưởng ', 'Survive it for '])}${T(PRIZES[q.prize].t(n))}</b>` };
}
function roadDawn() { // the reward for the night that just ended; the extra charm is counted by shopPicks
  if (!G.path) return ''; const n = G.night, k = G.path.prize, p = G.p;
  if (k === 'sung') dropGun(p.x + (p.x > WW / 2 ? -30 : 30), p.y + 14, rollGun(n < 6 ? 'road' : 'road2')); if (k === 'loc') { G.coins += roadCoins(n); shells(roadShells(n)); num('+' + roadCoins(n), p.x, p.y - 44, '#ffe07a'); }
  return T(['Thưởng cổng đỏ: ', 'Red gate reward: ']) + T(PRIZES[k].t(n)) + '. ';
}
function roadWords() { // said once, on leaving the shop the first time both gates are open
  if (!roadHere() || store.get('toldRoad')) return ''; store.set('toldRoad', '1');
  return T(['Hai cổng cùng mở: cổng làng êm hơn, cổng đỏ khó hơn nhưng thưởng lớn. Lại gần để xem', 'Two gates are open: the village gate is calmer, the red gate is harder and pays more. Walk up to read them']);
}
let redC = null;
const redGate = () => redC || (redC = (() => { const c = A.prop('cua'), s = A.canvas(c.width, c.height), q = s.getContext('2d'); q.drawImage(c, 0, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = 'rgba(96,8,44,.46)'; q.fillRect(0, 0, 200, 200); return s; })());
function roadList(list, see) { // fades in with the light
  if (!G.over || !G.gate || !roadHere()) return; const [x, y] = MAP.red; if (!see(x, y, 100, 210)) return;
  list.push([y, () => { const p = G.p, k = CROSS.on ? 1 : ease(G.gate); g.globalAlpha = !CROSS.on && p.y < y - 4 && p.y > y - 100 && Math.abs(p.x - x) < 58 ? k * .5 : k; const a = g.globalAlpha; drawGate({ x, y, p: 'cua' }, G.gate, a); g.globalAlpha = a; for (const s of [-1, 1]) g.drawImage(A.prop('long'), x + s * 30 - 7, y - 66); g.globalAlpha = 1; }]);
}
function roadGlow() { if (!G.over || !(G.gate > 0) || !roadHere()) return; const [x, y] = MAP.red, b = Math.sin(G.t * 3) * 3 | 0; g.globalAlpha = ease(G.gate); light(x, y - 24, 56 + b, '255,96,80'); light(x, y + 8, 34 + b, '255,140,90'); g.globalAlpha = 1; }

// ---------- nights 2 to 4: more monsters, and half way through a pack comes at once ----------
const EARLY = { 1: { crowd: 1.15, dm: 1, pack: 0 }, 2: { crowd: 1.5, dm: 1.25, pack: 7 }, 3: { crowd: 1.5, dm: 1.25, pack: 8 }, 4: { crowd: 1.4, dm: 1.2, pack: 9 } }; // crowd: how many monsters, dm: their damage, pack: how many come at once. DIFF.early says how much of it counts
const early = n => { const e = !G.event && EARLY[n], k = D().early; return e && k ? { crowd: 1 + (e.crowd - 1) * k, dm: 1 + (e.dm - 1) * k, pack: Math.round(e.pack * k) } : { crowd: 1, dm: 1, pack: 0 }; };
const foePool = () => Object.entries(FOES).filter(([k, f]) => f.from <= G.night || k === 'da' && (G.mood === 'mua' || G.map === 'cho')).flatMap(([k, f]) => Array(f.w).fill(k));
function rush(n) { G.rush += n; G.rushT = 0; }
function rushTick(dt) { // a pack arrives on top of the monsters still to come
  if (G.packAt && !G.over && G.left <= G.packAt) { G.packAt = 0; rush(early(G.night).pack); toast(T(['Cả bầy kéo tới!', 'A whole pack is coming!']), 2200); sfx('goi'); }
  if (G.rush > 0 && (G.rushT -= dt) <= 0) { G.rushT = .16; G.rush--; spawnRing(pick(foePool())); }
}
