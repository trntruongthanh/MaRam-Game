// How each rank looks in play: the aura round a weapon, the shots, the hits and the trail of a swing. Looks only, nothing here changes a fight.
// Good: green, drifting leaves. Rare: blue, ice shards. Epic: purple, twin spirals and orbs. Legendary: gold, fire and stars. Common stays plain.
// Names such as G, g, light, disk and starPath belong to game.js and rank.js. Motion comes from G.t and never from Math.random.
// for each rank: nearly white, the rank's colour, a deeper one
const HUE = [null, ['#e2ffd0', '#7ddc6a', '#2f9a52'], ['#e4f5ff', '#58a8ff', '#2b62d9'], ['#f6e4ff', '#b983ff', '#7a3fe0'], ['#fff8d0', '#ffc42e', '#ff7a1f']];
const chance = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }; // the same n always gives the same number from 0 to 1
const dot = (x, y, z, c) => { g.fillStyle = c; g.fillRect(Math.round(x - z / 2), Math.round(y - z / 2), z, z); };
const star = (x, y, r, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; starPath(0, 0, r); g.fill(); g.restore(); };
const twinkle = (x, y, r, c) => { x = Math.round(x); y = Math.round(y); r = Math.round(r); if (r < 1) return; g.fillStyle = c; g.fillRect(x - r, y, r * 2 + 1, 1); g.fillRect(x, y - r, 1, r * 2 + 1); };
const wedge = (x, y, a, len, w, c, o) => { const ca = Math.cos(a), sa = Math.sin(a); g.globalAlpha = o; g.fillStyle = c; g.beginPath(); g.moveTo(x - sa * w, y + ca * w); g.lineTo(x + ca * len, y + sa * len); g.lineTo(x + sa * w, y - ca * w); g.fill(); g.globalAlpha = 1; }; // wide at x, y and sharp at the far end

// ---------- the aura round a weapon ----------
const AURAS = {}, AURA_PAD = [0, 4, 5, 7, 8];
function auraArt(id, rk, w, h) { // a soft edge that follows the shape of the weapon, brightest next to it; the weapon itself stays clear
  const key = [id, rk, w, h].join(); if (AURAS[key]) return AURAS[key];
  const src = ART.gun(id), pad = AURA_PAD[rk], c = ART.canvas(w + pad * 2, h + pad * 2), q = c.getContext('2d'); q.imageSmoothingEnabled = false;
  for (let r = pad; r > 0; r--) {
    const s = ART.canvas(c.width, c.height), z = s.getContext('2d'); z.imageSmoothingEnabled = false; for (let i = 0; i < 16; i++) z.drawImage(src, pad + Math.round(Math.cos(i / 16 * TAU) * r), pad + Math.round(Math.sin(i / 16 * TAU) * r), w, h);
    z.globalCompositeOperation = 'source-in'; z.fillStyle = HUE[rk][r > pad * .5 ? 2 : 1]; z.fillRect(0, 0, c.width, c.height); q.globalAlpha = .16 + .3 * (1 - r / pad); q.drawImage(s, 0, 0);
  }
  q.globalAlpha = 1; q.globalCompositeOperation = 'destination-out'; q.drawImage(src, pad, pad, w, h); return AURAS[key] = c;
}
const auras = []; // noted while the weapons are drawn, shown later so the night does not dim them
const aura = (o, x, y, w, h, k = 1, calmly = false) => { if (o.rk) auras.push({ id: o.id, rk: o.rk, x, y, w, h, k, calmly, m: g.getTransform() }); };
function drawAuras() {
  for (const q of auras) {
    const { rk, m } = q, pad = AURA_PAD[rk], t = G.t, beat = calm ? .9 : .82 + .18 * Math.sin(t * (1.5 + rk)); g.save(); g.setTransform(m); g.globalCompositeOperation = 'lighter'; g.globalAlpha = q.k * beat * [0, .75, .8, .85, .8][rk];
    g.drawImage(auraArt(q.id, rk, q.w, q.h), q.x - pad, q.y - pad); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0);
    if (!q.calmly && !calm) auraBits(rk, u => { const x = q.x + q.w * u, y = q.y + q.h / 2; return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; }, t);
    g.restore();
  }
  auras.length = 0;
}
function auraBits(rk, at, t) { // at(0) is the back end of the weapon on the screen, at(1) its tip
  const [pale, main, deep] = HUE[rk], n = [0, 4, 5, 6, 9][rk], fast = [0, .7, .9, 1.1, 2][rk];
  for (let i = 0; i < n; i++) {
    const s = t * fast + i / n, life = s % 1, seed = Math.floor(s) * 7 + i, [x, y] = at(.1 + .9 * chance(seed)), side = chance(seed + .5) - .5; g.globalAlpha = Math.min(1, (1 - life) * 1.8);
    if (rk === 1) { const lx = x + side * 14 + Math.sin(life * 7 + i) * 3, ly = y + 4 - life * 14; g.fillStyle = i % 2 ? main : pale; g.fillRect(Math.round(lx), Math.round(ly), 2, 1); g.fillRect(Math.round(lx) + 1, Math.round(ly) - 1, 1, 1); } // leaves
    if (rk === 2) twinkle(x + side * 18, y + side * 12 - 3, Math.sin(life * Math.PI) * 3, i % 2 ? pale : main); // glints of ice
    if (rk === 3) dot(x + side * 8 + Math.sin(life * 9 + i) * 2, y - life * 16, life < .5 ? 2 : 1, i % 2 ? main : deep); // wisps
    if (rk === 4) dot(x + side * 7, y + 2 - life * 15, life < .6 ? 2 : 1, life < .3 ? pale : life < .6 ? main : deep); // flames
  }
  g.globalAlpha = 1; if (rk < 3) return; const [x, y] = at(.55);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { // two orbs, or two stars, going round with a short tail
    const a = t * (rk === 4 ? 4.2 : 3.4) + i * Math.PI - j * .22, ox = x + Math.cos(a) * 19, oy = y + Math.sin(a) * 9; g.globalAlpha = 1 - j * .24; if (j) dot(ox, oy, j < 3 ? 2 : 1, main); else if (rk === 4) star(ox, oy, 4, a, pale); else { disk(ox, oy, 2, main); dot(ox, oy, 2, pale); }
  }
  g.globalAlpha = 1;
}

// ---------- shots ----------
function drawShot(s) { // a shot from a ranked gun: the tail tells the rank, the head tells the gun
  const { rk, k } = s, [pale, main, deep] = HUE[rk], a = Math.atan2(s.vy, s.vx), ca = Math.cos(a), sa = Math.sin(a), t = G.t; if (!(s.left <= s.was)) s.from = s.left; s.was = s.left;
  const big = k === 'loi' ? 1.6 : k === 'no' ? 1.35 : k === 'bap' ? .8 : 1, len = Math.min([0, 18, 25, 28, 38][rk] * (k === 'bap' ? .8 : 1) * (k === 'no' ? 1.3 : 1), s.from - s.left + 6), back = d => [s.x - ca * d, s.y - sa * d], w = [0, 2, 2.6, 3, 4][rk] * big;
  g.globalAlpha = k === 'ot' ? .35 : k === 'bap' ? .6 : 1; light(s.x, s.y, [0, 11, 14, 18, 22][rk], RANKS[rk].l); wedge(s.x, s.y, a + Math.PI, len, w, rk === 4 ? deep : main, .55); wedge(s.x, s.y, a + Math.PI, len * .6, w * .5, rk === 4 ? main : pale, .85);
  if (rk === 1) for (const d of [.5, .85]) { const [x, y] = back(len * d), o = Math.sin(t * 20 + d * 9) * 3; g.fillStyle = main; g.fillRect(Math.round(x - sa * o), Math.round(y + ca * o), 2, 1); }
  if (rk === 2) for (const o of [-1, 1]) wedge(s.x - ca * 3 - sa * o * 3 * big, s.y - sa * 3 + ca * o * 3 * big, a + Math.PI - o * .28, len * .5, 1.2, pale, .8);
  if (rk === 3) for (let d = 3; d < len; d += 3) { const [x, y] = back(d), o = Math.sin(d * .38 + t * 26) * (2 + d * .13) * Math.min(1.2, big); g.globalAlpha = 1 - d / len * .7; dot(x - sa * o, y + ca * o, 2, main); dot(x + sa * o, y - ca * o, 2, '#ff9df0'); }
  if (rk === 4) { for (let i = 0; i < 5; i++) { const f = (t * 5 + i / 5) % 1, [x, y] = back(len * f), o = (chance(i + Math.floor(t * 5 + i / 5) * 3) - .5) * 11 * f; g.globalAlpha = 1 - f; dot(x - sa * o, y + ca * o, f < .5 ? 2 : 1, f < .4 ? pale : main); } g.globalAlpha = 1; if (k !== 'no') star(s.x, s.y, 10.5 * big, t * 9, main); }
  g.globalAlpha = 1; shotHead(s, k, a, rk, pale, main, deep);
}
function shotHead(s, k, a, rk, pale, main, deep) {
  const x = Math.round(s.x), y = Math.round(s.y);
  if (k === 'loi') { const r = 6 + (rk > 2); disk(x, y, r + 1, ART.OUT); disk(x, y, r, main); disk(x, y, r - 2, '#5b3831'); disk(x - 2, y - 2, 2, pale); return; }
  if (k === 'ong') { disk(x, y, 4, ART.OUT); disk(x, y, 3, main); dot(x, y, 3, pale); return; }
  if (k === 'bap') { dot(x, y, 5, ART.OUT); dot(x, y, 3, pale); return; }
  g.save(); g.translate(s.x, s.y); g.rotate(a);
  if (k === 'ot') { for (const [z, c] of [[1, ART.OUT], [0, '#ff5a4d']]) { g.fillStyle = c; g.beginPath(); g.moveTo(6 + z, 0); g.lineTo(-3 - z, -3 - z); g.lineTo(-4 - z, 2 + z); g.fill(); } g.fillStyle = main; g.fillRect(-4, -2, 3, 3); g.fillStyle = pale; g.fillRect(0, -1, 2, 1); }
  else { const z = rk > 2 ? 1.3 : 1; g.fillStyle = main; g.fillRect(-15, -1, 17, 2); g.fillStyle = pale; g.fillRect(-13, 0, 14, 1); g.fillStyle = main; g.beginPath(); g.moveTo(8 * z, 0); g.lineTo(-1, -4 * z); g.lineTo(1, 0); g.lineTo(-1, 4 * z); g.fill(); for (const f of rk > 2 ? [-15, -11] : [-15]) { g.fillStyle = deep; g.beginPath(); g.moveTo(f + 4, 0); g.lineTo(f - 2, -4); g.lineTo(f, 0); g.lineTo(f - 2, 4); g.fill(); } } // the bolt
  g.restore();
}
function drawBeam(b) { // the lantern's beam from a ranked gun
  const [pale, main, deep] = HUE[b.rk], dx = b.x2 - b.x, dy = b.y2 - b.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, o = 1 - b.t / b.l, rk = b.rk;
  const line = (w, c, z, bend) => { g.globalAlpha = o * z; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(b.x, b.y); if (bend) for (let d = 5; d < len; d += 5) { const v = bend(d) * Math.min(1, (len - d) / 12, d / 12); g.lineTo(b.x + dx * d / len + nx * v, b.y + dy * d / len + ny * v); } g.lineTo(b.x2, b.y2); g.stroke(); };
  line([0, 5, 6, 7, 10][rk], rk === 4 ? deep : main, .35); if (rk === 2) for (const z of [0, 9]) line(1, pale, .9, d => (chance(Math.round(d / 5) + z + Math.floor(G.t * 20)) - .5) * 13);
  if (rk === 3) { line(2, main, 1, d => Math.sin(d * .16 - G.t * 30) * 6); line(2, '#ff9df0', 1, d => -Math.sin(d * .16 - G.t * 30) * 6); }
  line(rk === 4 ? 5 : 3, main, .8); line(1 + (rk === 4), pale, 1); g.globalAlpha = o; g.lineWidth = 1; light(b.x2, b.y2, 12 + rk * 4, RANKS[rk].l);
  if (rk === 4) { for (let d = G.t * 160 % 26; d < len; d += 26) star(b.x + dx * d / len, b.y + dy * d / len, 5, G.t * 8 + d, pale); star(b.x2, b.y2, 9, G.t * 6, main); } g.globalAlpha = 1;
}

// ---------- hits ----------
const flare = (x, y, rk, r = 0, a = 0) => { if (!rk) return; G.flares.push({ x, y, rk, r, a, t: G.t }); if (G.flares.length > 60) G.flares.shift(); }; // r is only given for a blast
function drawFlares() {
  G.flares = G.flares.filter(q => G.t >= q.t && G.t - q.t < (q.r ? .45 : .24));
  for (const q of G.flares) {
    const { rk, x, y } = q, [pale, main, deep] = HUE[rk], k = (G.t - q.t) / (q.r ? .45 : .24), e = Math.sqrt(k), r = q.r || 7 + rk * 2.5, flat = q.r ? .72 : 1, n = [0, 4, 6, 8, 10][rk]; if (!q.r || !calm) light(x, y, q.r ? 60 : 10 + rk * 4, RANKS[rk].l);
    const loop = (z, w, c) => { g.globalAlpha = 1 - k; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, r * z * e, r * z * e * flat, 0, 0, TAU); g.stroke(); g.lineWidth = 1; }; if (rk > 1 || q.r) loop(1, q.r ? 3 : 1, main); if (rk > 2 && q.r) loop(1.25, 2, deep);
    for (let i = 0; i < n; i++) { const a = q.a + i / n * TAU + (rk === 3 ? k * 1.6 : 0), d = r * (.35 + .8 * e), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * flat; if (rk === 2 || rk === 4) wedge(px, py, a, r * .5 * (1 - k), 1.5 + (q.r ? 1.5 : 0), i % 2 ? pale : main, 1 - k); else { g.globalAlpha = 1 - k; dot(px, py, q.r ? 3 : 2, i % 2 ? pale : main); } }
    g.globalAlpha = 1 - k; if (rk === 4) star(x, y, (q.r ? 20 : 9) * (1 - k * .6), k * 2, pale); g.globalAlpha = 1;
  }
}

// ---------- swings ----------
function drawTrail(q) { // on top of the plain crescent or thrust that every melee weapon has
  const { rk } = q.o, [pale, main, deep] = HUE[rk], k = Math.min(1, q.t / q.show), o = 1 - k * .85, x = G.p.x, y = G.p.y - 10, now = swingAngle(q), rg = q.d.rg, at = (a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
  if (q.d.how === 'sweep') {
    const start = q.a - q.dir * swingArc(q), span = Math.max(-2.2, Math.min(2.2, now - start)), a0 = now - span; // from the oldest part of the trail to the blade
    if (rk > 1) crescent(x, y, a0, now, rg + 3 + rk, 2 + rk * 1.5, rk === 4 ? deep : main, .6 * o);
    if (rk === 3) for (let i = 1; i < 4; i++) { g.save(); g.translate(x, y); g.rotate(now - span * i * .22); if (Math.cos(q.a) < 0) g.scale(1, -1); g.globalAlpha = o * (.5 - i * .12); g.drawImage(gunArt(q.o.id, rk), -5, -12); g.restore(); } // copies of the blade left behind
    const n = [0, 6, 7, 9, 13][rk];
    for (let i = 0; i < n; i++) {
      const f = (i + .5) / n, a = a0 + span * f, [px, py] = at(a, rg + k * 7); g.globalAlpha = o * (.3 + .7 * f);
      if (rk === 1) { const [lx, ly] = at(a, rg + 2 + Math.sin(i * 2.4) * 4 + k * 8); g.fillStyle = i % 2 ? pale : main; g.fillRect(Math.round(lx), Math.round(ly), 3, 2); g.fillRect(Math.round(lx) + 1, Math.round(ly) - 1, 2, 1); }
      if (rk === 2) wedge(px, py, a - q.dir * .5, 5 + i % 3 * 3, 2, i % 2 ? pale : main, o * f);
      if (rk === 3) dot(...at(a, rg + 4 + Math.sin(i * 1.9 + q.t * 40) * 5), 2, i % 2 ? '#ff9df0' : main);
      if (rk === 4) { const long = 7 + chance(i + Math.floor(q.t * 30)) * 9; wedge(px, py, a - q.dir * .45, long, 3.5, deep, o * f); wedge(px, py, a - q.dir * .45, long * .6, 2, main, o * f); }
    }
    g.globalAlpha = o; if (rk === 4) for (const [f, r] of [[1, 8], [.72, 5], [.45, 4]]) star(...at(a0 + span * f, rg + 2), r, q.t * 14, pale);
  }
  if (q.d.how === 'stab') {
    const far = rg * (.5 + .5 * Math.min(1, k * 3)), [tx, ty] = at(q.a, far), nx = -Math.sin(q.a), ny = Math.cos(q.a);
    for (let i = 0; i < 4 + rk; i++) {
      const f = (i + 1) / (5 + rk), [px, py] = at(q.a, 20 + (far - 20) * f), v = i % 2 ? 1 : -1; g.globalAlpha = o * (.4 + .6 * f);
      if (rk === 1) { g.fillStyle = i % 2 ? pale : main; g.fillRect(Math.round(px + nx * v * (4 + k * 6)), Math.round(py + ny * v * (4 + k * 6)), 3, 2); }
      if (rk === 2) wedge(px + nx * v * 5, py + ny * v * 5, q.a + v * .35, 9, 1.6, i % 2 ? pale : main, o);
      if (rk === 3 && i % 2) { g.strokeStyle = i % 4 === 1 ? main : '#ff9df0'; g.lineWidth = 2; g.beginPath(); g.ellipse(px, py, 3, 7 + k * 6 - f * 3, q.a, 0, TAU); g.stroke(); g.lineWidth = 1; }
      if (rk === 4) { wedge(px + nx * v * 4, py + ny * v * 4, q.a + Math.PI - v * .5, 12, 3, deep, o); wedge(px + nx * v * 4, py + ny * v * 4, q.a + Math.PI - v * .5, 7, 1.6, main, o); }
    }
    g.globalAlpha = o; if (rk === 4) { star(tx, ty, 11, q.t * 10, main); star(tx, ty, 6, q.t * 10, pale); } else if (rk > 1) twinkle(tx, ty, 6, pale);
  }
  g.globalAlpha = 1;
}
function drawShock(s, k, r) { // where a pestle lands
  const { rk } = s, [pale, main, deep] = HUE[rk], o = 1 - k, n = [0, 7, 8, 7, 9][rk], at = (a, d) => [s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * .7]; light(s.x, s.y - 4, 24 + rk * 8, RANKS[rk].l);
  if (rk > 1) { g.globalAlpha = o * .7; g.strokeStyle = rk === 4 ? deep : main; g.lineWidth = 2; g.beginPath(); g.ellipse(s.x, s.y, r * .62, r * .43, 0, 0, TAU); g.stroke(); g.lineWidth = 1; }
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + .3, [x, y] = at(a, r); g.globalAlpha = o;
    if (rk === 1) { g.fillStyle = i % 2 ? pale : main; g.fillRect(Math.round(x), Math.round(y - Math.sin(k * Math.PI) * 10), 3, 2); }
    if (rk === 2) { wedge(x, y, -Math.PI / 2, 13 * Math.sin(Math.min(1, k * 1.6) * Math.PI * .6), 3, main, o); wedge(x, y, -Math.PI / 2, 8 * Math.sin(Math.min(1, k * 1.6) * Math.PI * .6), 1.5, pale, o); } // ice rising from the ground
    if (rk > 2) { const [x1, y1] = at(a + .22 * (chance(i) - .5), r * .5), [x2, y2] = at(a + .5 * (chance(i + 9) - .5), r * .95); for (const [w, c] of [[4, deep], [2, main], [1, pale]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(x1, y1); g.lineTo(x2, y2); g.stroke(); } g.lineWidth = 1; } // glowing cracks
    if (rk === 4) wedge(x, y, -Math.PI / 2, 8 + 10 * chance(i + 4), 3, main, o);
  }
  g.globalAlpha = o; if (rk === 4) star(s.x, s.y - 4, 13 * (1 - k * .5), k * 2, pale); g.globalAlpha = 1;
}
