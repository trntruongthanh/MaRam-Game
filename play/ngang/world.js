// Levels: built from pieces put end to end, a different order every night, then painted in the colours of the land.
// Squares are 16 px. 0 empty, 1 earth, 2 a plank that can be jumped through, 3 vine, 4 spikes, 5 a gate that closes, 6 water
const TS = 16;
let LV = null;
const seeded = s => { s = s % 2147483646 + 1; return () => ((s = s * 16807 % 2147483647) - 1) / 2147483646; };
function blank(w, land) {
  const H = 64, t = new Uint8Array(w * H), l = { t, w, H, land, foes: [], jars: [], lamps: [], props: [], tips: [], guards: [], spots: [], shrines: [], stands: [], folk: [], secrets: [], picks: [], start: [6, 34], exit: null, arena: null };
  l.at = (x, y) => x < 0 || x >= w ? 1 : y < 0 ? 0 : y >= H ? 1 : t[y * w + x];
  l.set = (x, y, a, b, v) => { for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) if (i >= 0 && j >= 0 && i < w && j < H) t[j * w + i] = v; };
  l.earth = (x, y, a, b = H - y) => l.set(x, y, a, b, 1); l.plank = (x, y, a) => l.set(x, y, a, 1, 2); l.vine = (x, y, b) => l.set(x, y, 1, b, 3);
  l.pit = (x, y, a) => { l.earth(x, y + 4, a); if (land === 'dinh') { l.set(x, y + 3, a, 1, 4); } else { l.set(x, y + 1, a, 3, 6); } }; // a hollow a squares wide in ground whose top is y
  return l;
}
// Every piece gets the level, where it starts (x, y is the top of the ground), and dice. It returns [how wide, how far the ground went down].
// l.foes: places a monster may stand [x, y, 1 = high up]; l.secrets: places worth a detour
const PIECES = {
  flat: (l, x, y, r) => { const w = 16 + (r() * 5 | 0); l.earth(x, y, w); if (r() < .8) { l.plank(x + 5, y - 4, 5); l.foes.push([x + 7, y - 4, 1]); l.jars.push([x + 6, y - 4]); } l.foes.push([x + 6, y], [x + 10, y], [x + 13, y]); l.lamps.push([x + 2, y]); l.jars.push([x + w - 3, y]); return [w, 0]; },
  up: (l, x, y, r) => { l.earth(x, y, 5); l.earth(x + 5, y - 3, 6); l.earth(x + 11, y - 6, 8); l.foes.push([x + 8, y - 3], [x + 14, y - 6], [x + 17, y - 6]); l.lamps.push([x + 7, y - 3], [x + 16, y - 6]); l.jars.push([x + 10, y - 3]); return [19, -6]; },
  down: (l, x, y, r) => { l.earth(x, y, 6); l.earth(x + 6, y + 3, 7); l.earth(x + 13, y + 6, 8); l.plank(x + 14, y + 2, 4); l.foes.push([x + 9, y + 3], [x + 16, y + 6], [x + 19, y + 6], [x + 16, y + 2, 1]); l.lamps.push([x + 2, y], [x + 15, y + 6]); l.jars.push([x + 17, y + 2], [x + 11, y + 3]); return [21, 6]; },
  pit: (l, x, y, r) => { l.earth(x, y, 5); l.pit(x + 5, y, 6); l.earth(x + 11, y, 7); if (r() < .5) { l.plank(x + 6, y - 4, 4); l.picks.push([x + 8, y - 4]); } l.foes.push([x + 13, y], [x + 15, y]); l.lamps.push([x + 3, y]); return [18, 0]; },
  cliff: (l, x, y, r) => { l.earth(x, y, 13); l.vine(x + 12, y - 9, 9); l.earth(x + 13, y - 9, 12); l.plank(x + 8, y - 5, 3); l.jars.push([x + 9, y - 5], [x + 22, y - 9]); l.foes.push([x + 5, y], [x + 8, y], [x + 18, y - 9], [x + 22, y - 9]); l.lamps.push([x + 4, y], [x + 17, y - 9]); return [25, -9]; },
  drop: (l, x, y, r) => { l.earth(x, y, 6); l.earth(x + 6, y + 9, 15); l.plank(x + 7, y + 4, 4); l.plank(x + 13, y + 3, 4); l.foes.push([x + 11, y + 9], [x + 15, y + 9], [x + 18, y + 9], [x + 14, y + 3, 1]); l.jars.push([x + 7, y + 9], [x + 15, y + 3]); l.lamps.push([x + 3, y], [x + 13, y + 9]); return [21, 9]; },
  planks: (l, x, y, r) => { // over a long hollow: the high way is quick, the low one hides something
    const w = 34; l.earth(x, y, 4); l.earth(x + 4, y + 9, w - 8); l.earth(x + w - 4, y, 4); l.vine(x + w - 5, y, 9); for (let i = 0; i < 4; i++) l.plank(x + 6 + i * 6, y - 1 - (r() * 3 | 0), 4); if (l.land === 'dinh') { l.set(x + 14, y + 9, 4, 1, 4); l.earth(x + 14, y + 10, 4); } else { l.set(x + 13, y + 9, 5, 2, 6); l.earth(x + 13, y + 11, 5); }
    l.plank(x + 14, y + 5, 4); l.foes.push([x + 9, y + 9], [x + 22, y + 9], [x + 26, y + 9], [x + 13, y - 2, 2], [x + 25, y - 2, 2]); l.secrets.push([x + 11, y + 9]); l.jars.push([x + 6, y + 9], [x + 24, y + 9], [x + 15, y + 5]); l.lamps.push([x + 5, y + 9], [x + 20, y + 9], [x + 2, y]); return [w, 0]; },
  halls: (l, x, y, r) => { // two floors
    const w = 30; l.earth(x, y, w); l.earth(x + 6, y - 7, 18, 2); l.plank(x + 2, y - 4, 3); l.plank(x + 25, y - 4, 3); l.foes.push([x + 10, y], [x + 15, y], [x + 20, y], [x + 10, y - 7], [x + 16, y - 7], [x + 21, y - 7]); l.secrets.push([x + 13, y - 7]); l.jars.push([x + 7, y - 7], [x + 22, y - 7], [x + 17, y]); l.lamps.push([x + 8, y], [x + 21, y], [x + 11, y - 7], [x + 19, y - 7]); return [w, 0]; },
  tower: (l, x, y, r) => { l.earth(x, y, 14); l.plank(x + 2, y - 3, 4); l.plank(x + 8, y - 6, 4); l.plank(x + 3, y - 9, 4); l.earth(x + 14, y - 9, 10); l.vine(x + 13, y - 9, 9); l.foes.push([x + 6, y], [x + 10, y], [x + 9, y - 6, 1], [x + 18, y - 9], [x + 21, y - 9]); l.jars.push([x + 4, y - 9], [x + 11, y - 6]); l.lamps.push([x + 2, y], [x + 17, y - 9]); l.picks.push([x + 5, y - 9]); return [24, -9]; },
  isles: (l, x, y, r) => { l.earth(x, y, 4); l.pit(x + 4, y, 5); l.earth(x + 9, y - 1, 5); l.pit(x + 14, y, 5); l.earth(x + 19, y, 6); l.plank(x + 10, y - 5, 4); l.foes.push([x + 11, y - 1], [x + 12, y - 5, 1], [x + 22, y], [x + 15, y - 5, 2]); l.lamps.push([x + 2, y], [x + 21, y]); l.jars.push([x + 11, y - 5]); return [25, 0]; },
  yard: (l, x, y, r) => { l.earth(x, y, 24); l.plank(x + 4, y - 4, 4); l.plank(x + 15, y - 4, 4); l.plank(x + 9, y - 7, 5); l.foes.push([x + 6, y], [x + 10, y], [x + 14, y], [x + 18, y], [x + 11, y - 7, 1], [x + 16, y - 4, 1]); l.lamps.push([x + 3, y], [x + 12, y], [x + 21, y]); l.jars.push([x + 5, y - 4], [x + 10, y - 7], [x + 22, y]); return [24, 0]; }
};
const PLANTS = { dinh: [['tre', 5], ['chuoi', 4], ['da', 1], ['rom', 2], ['choi', 1]], cho: [['sap', 3], ['choi', 3], ['chuoi', 2], ['bao', 2], ['thung', 2], ['rao', 2]], tram: [['tram', 7], ['tre', 2], ['chuoi', 1], ['rom', 1]] };
function dress(l, x0, x1, r, dense = .13) { // things to look at, wherever there is room on the ground
  const all = PLANTS[l.land].flatMap(([k, n]) => Array(n).fill(k)); let last = -9;
  for (let x = x0; x < x1; x++) for (let y = 2; y < l.H - 1; y++) if (l.at(x, y) === 1 && !l.at(x, y - 1) && !l.at(x, y - 2) && !l.at(x, y - 4) && x - last > 3 && r() < dense && !l.lamps.some(q => Math.abs(q[0] - x) < 2)) { const k = all[r() * all.length | 0]; if (['choi', 'da', 'sap'].includes(k) && (l.at(x - 2, y) !== 1 || l.at(x + 2, y) !== 1 || l.at(x, y - 6))) continue; l.props.push([k, x, y]); last = x; }
}

function buildNight(n, seed, want) { // want: { boss, rescue, spots }
  const r = seeded(seed), land = landOf(n), l = blank(520, land), boss = want.boss, names = Object.keys(PIECES).filter(k => n > 1 || !['isles', 'tower', 'halls'].includes(k)); let x = 14, y = 34, last = '', put = 0;
  l.earth(0, 0, 3); l.earth(3, y, 11); l.start = [7, y]; l.lamps.push([11, y]); l.props.push(['cua', 7, y]);
  const count = boss ? 3 : n === 1 ? 7 : Math.min(12, 9 + Math.floor((n % 5 || 5) / 2)), mid = Math.ceil(count / 2), keep = Math.max(1, Math.floor(count * .7)); let first = n === 1 ? ['flat', 'pit', 'cliff'] : [];
  while (put < count) {
    let k = first.shift(); if (!k) { const ok = names.filter(q => q !== last && !(y < 24 && ['up', 'cliff', 'tower'].includes(q)) && !(y > 42 && ['down', 'drop'].includes(q))); k = ok[r() * ok.length | 0]; }
    const [w, dy] = PIECES[k](l, x, y, r); x += w; y += dy; last = k; put++;
    if (put === mid && !boss) { l.earth(x, y, 9); l.shrines.push([x + 4, y]); l.lamps.push([x + 1, y], [x + 7, y]); x += 9; }
    if (put === keep && want.rescue) { l.earth(x, y, 16); l.folk.push([x + 8, y, want.rescue]); l.guards.push([x + 4, y], [x + 11, y], [x + 13, y]); l.lamps.push([x + 6, y], [x + 11, y]); x += 16; }
  }
  if (boss) { // a last rest, then the yard of the boss
    l.earth(x, y, 12); l.shrines.push([x + 5, y]); l.lamps.push([x + 2, y], [x + 9, y]); x += 12; const w = 34; l.earth(x, y, w + 4); l.set(x, 0, 2, y - 7, 1); l.set(x + w + 2, 0, 2, y - 7, 1);
    l.arena = { x0: x + 2, x1: x + w + 2, y, gates: [[x, y - 7, 2, 7], [x + w + 2, y - 7, 2, 7]] }; if (boss !== 'moc') { l.plank(x + 6, y - 4, 5); l.plank(x + w - 7, y - 4, 5); } else { l.plank(x + 6, y - 4, 5); l.plank(x + 14, y - 6, 5); } for (const q of [4, 13, 24, 33]) l.lamps.push([x + q, y]); x += w + 4;
  }
  l.earth(x, y, 18); l.exit = [x + 9, y]; l.lamps.push([x + 3, y], [x + 14, y]); l.props.push(['cua', x + 9, y]); l.earth(x + 16, 0, 4); const end = x + 20;
  dress(l, 14, end - 20, r); if (want.spots) { // spread out over the whole way
    const all = [...l.foes.filter(q => q[2] !== 2), ...l.jars, ...l.secrets].filter(q => l.at(q[0], q[1]) === 1 || l.at(q[0], q[1]) === 2).sort((a, b) => a[0] - b[0]); for (let i = 0; i < want.spots; i++) { const q = all[Math.min(all.length - 1, Math.floor((i + .35 + r() * .4) / want.spots * all.length))]; if (!l.spots.some(o => o[0] === q[0] && o[1] === q[1])) l.spots.push([q[0], q[1]]); else { const z = all.find(q => !l.spots.some(o => Math.abs(o[0] - q[0]) < 3)); l.spots.push([z[0], z[1]]); } }
  }
  return trim(l, end);
}
function trim(l, w) { const s = blank(w, l.land); for (let y = 0; y < l.H; y++) for (let x = 0; x < w; x++) s.t[y * w + x] = l.t[y * l.w + x]; for (const k of Object.keys(l)) if (!['t', 'w', 'at', 'set', 'earth', 'plank', 'vine', 'pit'].includes(k)) s[k] = l[k]; return s; }

// The village at dawn: the way out of one night and into the next, with everything there is to buy along the road
const VILLAGE = { charm: 20, heal: 40, up: 50, sale: 74, folk: 34, exit: 106, red: 94 };
function buildVillage(n) {
  const l = blank(120, landOf(n)), y = 34, r = seeded(n * 77 + 5); l.earth(0, 0, 3); l.earth(3, y, 117); l.earth(117, 0, 3); l.start = [7, y]; l.exit = [VILLAGE.exit, y]; l.safe = true;
  l.props.push(['cua', 7, y], ['cua', VILLAGE.exit, y], ['choi', 14, y], ['gieng', 29, y], ['tiem', 45, y], ['lo', 61, y], ['choi', 70, y], ['dinh', 84, y], ['trong', 99, y]); for (let x = 11; x < 112; x += 8) l.lamps.push([x + (x % 16 ? 0 : 1), y]); for (const x of [11, 31, 66, 87]) if (r() < .8) l.props.unshift([l.land === 'tram' ? 'tram' : 'chuoi', x, y]);
  return l;
}

// ---------- the ground, painted in strips the first time they are seen ----------
const TONES = {
  dinh: { grass: ['#2f7d5c', '#6bb072', '#1f5a44', '#93c97f', '#4e9a69'], soil: ['#43303a', '#5b3f42', '#372833', '#6b4a45', '#553c40', '#2b2230'], stone: ['#4c5a68', '#66758a', '#8b9aa8'] },
  cho: { grass: ['#a8744a', '#dba56a', '#6b4530', '#f0c487', '#c48a55'], soil: ['#4a3330', '#644438', '#38272a', '#7a5140', '#5a3d36', '#2a1e24'], stone: ['#5b3831', '#7a5140', '#a06a48'] },
  tram: { grass: ['#1f6a63', '#54bcb0', '#174a4c', '#8fe0d2', '#2f8a80'], soil: ['#2f3338', '#444a48', '#262a31', '#4a5450', '#3a4240', '#1e222a'], stone: ['#3f5a4a', '#5b7a5c', '#86a878'] }
};
const GROUND = (() => {
  const A = ART, CH = 24, C = A.C, n = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }; let made = {}, of = null;
  const solid = (x, y) => LV.at(x, y) === 1;
  function paint(cx) {
    const c = A.canvas(CH * TS, LV.H * TS), b = A.brush(c.getContext('2d')), P = TONES[LV.land], [g0, g1, g2, g3, g4] = P.grass, [s0, s1, s2, s3, s4, s5] = P.soil, deck = LV.land === 'cho';
    for (let i = 0; i < CH; i++) for (let y = 0; y < LV.H; y++) {
      const x = cx * CH + i, v = LV.at(x, y), px = i * TS, py = y * TS; if (!v) continue;
      if (v === 1) {
        let deep = 9; for (let r = 1; r < 5 && deep > r; r++) if (!solid(x - r, y) || !solid(x + r, y) || !solid(x, y - r) || !solid(x, y + r)) deep = r;
        b.r(px, py, 16, 16, deep > 4 ? '#17202e' : deep > 2 ? '#262632' : s0);
        if (deck && deep < 5) { for (let k = 0; k < 16; k += 8) { b.r(px, py + k, 16, 1, deep > 2 ? '#1c1d28' : s2); if (n(x, y * 2 + k) > .5) b.r(px + n(x * 3, y + k) * 14, py + k, 1, 8, s2); } if (x % 4 === 0) { b.r(px + 5, py, 5, 16, deep > 2 ? '#30282e' : s1); b.r(px + 5, py, 1, 16, deep > 2 ? '#3a3036' : s3); } }
        else for (let k = 0; k < 7; k++) { const u = n(x * 9 + k, y * 7), w = n(x * 5, y * 11 + k); b.r(px + u * 13, py + w * 14, 2 + u * 3, 1 + (k & 1), deep > 4 ? '#1d2838' : deep > 2 ? (k & 1 ? '#30303c' : '#1f202b') : k & 1 ? s1 : s2); }
        if (!deck && deep < 3 && n(x, y * 3) > .82) b.ball(px + 8, py + 8, 4, 3, P.stone);
        const up = !solid(x, y - 1), dn = !solid(x, y + 1), lf = !solid(x - 1, y), rt = !solid(x + 1, y);
        if (lf) { b.r(px, py, 2, 16, s3); b.r(px + 2, py, 1, 16, s4); } if (rt) b.r(px + 14, py, 2, 16, s5); if (dn) { b.r(px, py + 13, 16, 3, s5); for (let k = 0; k < 3; k++) if (n(x * 3 + k, y) > .4) b.r(px + k * 5 + 2, py + 16, 1, 2 + n(x, k) * 7, deck ? '#7a5a3c' : '#3a5a44'); }
        if (up && deck) { b.r(px, py, 16, 7, g0); b.r(px, py, 16, 2, g1); b.r(px, py + 6, 16, 2, g2); b.r(px + 15, py, 1, 7, g2); b.r(px + 7, py + 3, 1, 1, g2); b.r(px + 2, py + 4, 4, 1, g4); }
        else if (up) { b.r(px, py, 16, 5, g0); b.r(px, py, 16, 2, g1); b.r(px, py + 5, 16, 1, g2); for (let k = 0; k < 16; k += 2) { const u = n(x * 16 + k, y); b.r(px + k, py - Math.floor(u * 3), 1, 3, u > .6 ? g3 : g4); b.r(px + k, py + 5, 1, 1 + u * 4, g0); } if (lf) b.r(px - 2, py, 3, 4, g4); if (rt) b.r(px + 15, py, 3, 4, g0); }
      }
      if (v === 2) { b.r(px, py, 16, 5, C.bamboo[1]); b.r(px, py, 16, 1, C.bamboo[2]); b.r(px, py + 4, 16, 2, C.bamboo[0]); b.r(px + 7, py, 2, 6, C.bamboo[0]); b.r(px + 9, py, 1, 4, C.bamboo[2]); const a = LV.at(x - 1, y) !== 2, z = LV.at(x + 1, y) !== 2; if (a || z) { const q = a ? px + 2 : px + 11; b.r(q, py - 1, 3, 8, C.wood[1]); b.r(q, py - 1, 1, 8, C.wood[2]); for (let k = 7; k < 15; k++) b.r(q + (a ? k - 6 : 7 - k), py + k, 2, 1, C.wood[0]); } }
      if (v === 3) { const s = q => Math.round(Math.sin((y * 16 + q) * .22) * 1.5); for (let q = 0; q < 16; q++) { b.r(px + 7 + s(q), py + q, 3, 1, '#4e8a4a'); b.r(px + 7 + s(q), py + q, 1, 1, '#8fc46f'); } if (y % 2) b.poly([[px + 10, py + 5], [px + 15, py + 3], [px + 13, py + 9]], '#6bb072'); else b.poly([[px + 7, py + 9], [px + 1, py + 7], [px + 4, py + 13]], '#4e9a69'); }
      if (v === 4) for (let k = 0; k < 4; k++) { const h = 9 + n(x * 4 + k, y) * 5; b.poly([[px + k * 4, py + 16], [px + k * 4 + 2, py + 16 - h], [px + k * 4 + 4, py + 16]], q => q % 4 < 2 ? C.bamboo[2] : C.bamboo[0]); b.r(px + k * 4 + 1, py + 16 - h, 1, 3, '#ff7a6b'); }
    }
    return c;
  }
  return { draw(g, cx, cy, W, H) { if (of !== LV) { of = LV; made = {}; } for (let i = Math.max(0, Math.floor(cx / (CH * TS))); i * CH * TS < cx + W && i * CH < LV.w; i++) g.drawImage(made[i] || (made[i] = paint(i)), 0, cy, CH * TS, H, i * CH * TS, cy, CH * TS, H); },
    ready() { of = LV; made = {}; for (let i = 0; i * CH < LV.w; i++) made[i] = paint(i); }, // all at once while the screen is dark, so nothing stutters later
    water(g, cx, cy, W, H, t) { // on top of whoever is in it
      const x0 = Math.floor(cx / TS), x1 = Math.ceil((cx + W) / TS), y0 = Math.floor(cy / TS), y1 = Math.ceil((cy + H) / TS); for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) if (LV.at(x, y) === 6) { const top = LV.at(x, y - 1) !== 6; g.globalAlpha = .78; g.fillStyle = LV.land === 'cho' ? '#1c5f7d' : '#1d5650'; const w = top ? 3 + Math.round(Math.sin(t * 2 + x) * 1) : 0; g.fillRect(x * TS, y * TS + w, 16, 16 - w); if (top) { g.globalAlpha = .9; g.fillStyle = '#8fe0d2'; g.fillRect(x * TS, y * TS + w, 16, 1); g.globalAlpha = .5; g.fillRect(x * TS + ((t * 6 + x * 5) % 12), y * TS + w + 5, 5, 1); } } g.globalAlpha = 1; } };
})();

// ---------- the sky and three rows of hills and trees, each sliding at its own speed ----------
const SKY = (() => {
  const A = ART, LW = 960, LH = 300, made = {}, rnd = s => () => ((s = s * 16807 % 2147483647) - 1) / 2147483646;
  const HUE = { dinh: ['#17404d', '#2b6470', '#123743', '#164350', '#0f2f3a', '#184552'], cho: ['#173a55', '#2c6078', '#12304a', '#173d58', '#0f2a40', '#1b4a66'], tram: ['#143f45', '#296566', '#10343a', '#154548', '#0d2c32', '#18504f'] };
  const SKIES = { night: ['#081d26', '#0c2630', '#10303b', '#143b47', '#1a4854', '#205560'], mau: ['#1c1226', '#2a1830', '#3b1f38', '#4d2a40', '#5a3348', '#6b4150'], mua: ['#0b1626', '#101f33', '#152a42', '#1a3550', '#1f405c', '#264b66'], suong: ['#16282f', '#1d343b', '#254149', '#2e4f56', '#385d63', '#426b70'], dawn: ['#3a4a78', '#6a5f8c', '#a5748f', '#d98f8c', '#f2b48c', '#ffd9a0'] };
  const flat = (id, c, k) => made[id + c + k] || (made[id + c + k] = (() => { const s = A.prop(id), q = A.canvas(s.width, s.height), g = q.getContext('2d'); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = k; g.fillStyle = c; g.fillRect(0, 0, s.width, s.height); return q; })());
  const row = (key, draw) => made[key] || (made[key] = (() => { const c = A.canvas(LW, LH); draw(A.brush(c.getContext('2d')), c.getContext('2d')); return c; })()), wrap = (g, s, x, y, W) => { x = -((x % LW) + LW) % LW; for (; x < W; x += LW) g.drawImage(s, Math.round(x), Math.round(y)); };
  const far = l => row('far' + l, b => { const [c, e] = HUE[l]; for (let x = 0; x < LW; x++) { const a = x / LW * Math.PI * 2, h = l === 'cho' ? 60 + Math.sin(a * 2) * 8 + Math.sin(a * 5) * 4 : 90 + Math.sin(a * 3) * 26 + Math.sin(a * 7 + 1) * 12 + Math.sin(a * 13) * 4; b.r(x, LH - h, 1, h, c); b.r(x, LH - h, 1, 1, e); } });
  const mid = l => row('mid' + l, (b, g) => { const q = rnd(5), [, , c, d] = HUE[l], set = { dinh: ['tre', 'tram', 'choi', 'tre', 'da'], cho: ['choi', 'ghe', 'choi', 'chuoi', 'ghe'], tram: ['tram', 'tram', 'tre', 'tram', 'da'] }[l]; for (let x = 0; x < LW; x++) { const a = x / LW * Math.PI * 2, h = l === 'cho' ? 44 : 62 + Math.sin(a * 4 + 2) * 14 + Math.sin(a * 9) * 6; b.r(x, LH - h, 1, h, c); } for (let i = 0; i < 26; i++) { const x = i * 37 + q() * 20, s = flat(set[i % 5], d, .86), y = LH - (l === 'cho' ? 40 : 48) - q() * 12; for (const o of [0, -LW]) g.drawImage(s, Math.round(x + o), Math.round(y - s.height)); } });
  const near = l => row('near' + l, (b, g) => { const q = rnd(11), [, , , , c, e] = HUE[l]; if (l === 'cho') { for (let i = 0; i < 12; i++) { const x = i * 80 + q() * 40; for (const o of [0, -LW]) { b.r(x + o, 60 + q() * 50, 5, LH, c); b.r(x + o - 1, 110, 7, 2, e); b.line(x + o, 90, x + o + 80, 104, c); g.drawImage(flat('long', c, .7), x + o + 34, 98); } } return; } for (let i = 0; i < (l === 'tram' ? 30 : 44); i++) { const x = q() * LW, w = (l === 'tram' ? 5 : 3) + q() * 4; for (const o of [0, -LW]) { b.r(x + o, 0, w, LH, c); for (let y = q() * 30; y < LH; y += 26 + w * 2) { b.r(x + o - 1, y, w + 2, l === 'tram' ? 1 : 2, e); if (q() > .55) for (let k = 0; k < 4; k++) b.line(x + o + w, y, x + o + w + 14 + k * 3, y + 4 + k * 4, c, 2); } } } });
  return { draw(g, cx, cy, W, H, t, mood, moon) {
    const cols = SKIES[mood] || SKIES.night, l = LV.land, dawn = mood === 'dawn'; for (let i = 0; i < 6; i++) { g.fillStyle = cols[i]; g.fillRect(0, Math.floor(H * i / 6), W, Math.ceil(H / 6) + 1); }
    if (!dawn) { const q = rnd(21); for (let i = 0; i < 90; i++) { const x = q() * W, y = q() * H * .7; if ((i + Math.floor(t * 2)) % 23) { g.fillStyle = i % 4 ? '#4f7a80' : '#fff1c9'; g.fillRect(x | 0, y | 0, 1, 1); } } }
    const mx = W * .72, my = dawn ? H * .52 : 62; g.globalAlpha = .13; g.fillStyle = mood === 'mau' ? '#ff9a7a' : '#fff1c9'; for (const r of [54, 40]) { g.beginPath(); g.arc(mx, my, r, 0, 7); g.fill(); } g.globalAlpha = 1; if (dawn) { g.fillStyle = '#fff1c9'; g.beginPath(); g.arc(mx, my, 26, 0, 7); g.fill(); } else g.drawImage(A.moon(Math.min(15, moon)), Math.round(mx - 27), 35, 54, 54);
    const lift = cy - (LV.H * TS - H) * .6; g.globalAlpha = dawn ? .75 : 1; wrap(g, far(l), cx * .12, H - LH + 26 - lift * .05, W); wrap(g, mid(l), cx * .28, H - LH + 14 - lift * .1, W); g.globalAlpha = dawn ? .35 : .8; wrap(g, near(l), cx * .5, H - LH, W); g.globalAlpha = 1;
  } };
})();
