// How everyone moves: steps that follow the distance walked, leaning, squashing, hops, landings and flinches.
// Read by game.js; names such as G, A, g, FOES, puff and lookOf belong to the other files. It only changes the look, never where anyone is or what hits.
const STRIDE = { hero: 40, pet: 30, troi: 40, coc: 40, chum: 24, nhin: 24, den: 26, da: 40, ran: 34, cop: 46, trang: 22, babi: 52, moc: 40, chan: 58, noel: 52, tinh: 38, tuyet: 30 }; // px for one full cycle
const STEPPED = ['den', 'cop', 'babi', 'chan', 'noel', 'tinh']; // these have drawn walking frames
const cycle = (n, m = 8) => ((Math.floor(n) % m) + m) % m, ramp = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
let moveT = 0;

// remembers how far someone went since the last picture; returns true when a foot comes down
function tread(o, dt, stride, back = 1) {
  const dx = o.x - (o.ax ?? o.x), dy = o.y - (o.ay ?? o.y), d = Math.hypot(dx, dy); o.ax = o.x; o.ay = o.y; o.age = (o.age || 0) + dt;
  if (d > 30) return false; // carried somewhere else, not walked
  const v = dt > 0 ? d / dt : 0, was = o.st || 0; o.go = (o.go || 0) + ((v > 9 ? 1 : 0) - (o.go || 0)) * Math.min(1, dt * 14); o.vx = (o.vx || 0) + ((dt > 0 ? dx / dt : 0) - (o.vx || 0)) * Math.min(1, dt * 10);
  o.st = was + d / stride * back; return o.go > .4 && Math.floor(o.st * 2) !== Math.floor(was * 2);
}
const footDust = (x, y, r = 2, n = 1) => { for (let i = 0; i < n; i++) puff(x + rand(-3, 3) * n, y + rand(-1, 1), 'smoke', r, rand(.25, .4), rand(-10, 10) * n, -rand(4, 12), MAP.snow ? '#e6f0f8' : G.map === 'dinh' || G.map === 'cho' ? '#b9a58c' : '#9a8f86'); };
const footSplash = (x, y) => { for (let i = 0; i < 4; i++) G.fx.push({ x: x + rand(-5, 5), y, vx: rand(-35, 35), vy: rand(-55, -20), c: pick(['#7fd0d2', '#c8f0ee', '#2f86a0']), t: 0, l: .35 }); };
function animate() { // once for every picture, before anything is drawn
  const dt = Math.max(0, Math.min(.1, G.t - moveT)); moveT = G.t; const p = G.p, shop = !!G.shop?.in;
  const m = p.vx || 0, back = Math.abs(m) > 12 && m * Math.cos(p.aim) < 0 ? -1 : 1; // walking away from where the gun points: the legs run backwards
  if (tread(p, dt, STRIDE.hero, back) && !shop && !(p.roll > 0)) p.wet ? footSplash(p.x, p.y) : footDust(p.x - Math.sign(m) * 4, p.y), MAP.snow && track(p.x + (cycle((p.st || 0) * 2, 2) ? 2 : -2), p.y);
  if (p.rolled && !(p.roll > 0)) { p.land = .16; if (!shop) footDust(p.x, p.y, 3, 4); } p.rolled = p.roll > 0; p.land = Math.max(0, (p.land || 0) - dt);
  tread(G.dog, dt, STRIDE.pet); if (shop) return;
  for (const e of G.foes) {
    const foot = tread(e, dt, STRIDE[e.k] || 36), hopper = e.k === 'nhin' || e.k === 'trang'; e.land = Math.max(0, (e.land || 0) - dt);
    if (e.air && !(e.jump > 0)) { e.land = .2; wet(e.x, e.y) ? footSplash(e.x, e.y) : footDust(e.x, e.y, 3, 4); } e.air = e.jump > 0;
    if (!foot || e.sub > 0) continue; if (FOES[e.k].boss) footDust(e.x + rand(-14, 14), e.y, 5, 2); else if (hopper || e.k === 'cop') wet(e.x, e.y) ? footSplash(e.x, e.y) : footDust(e.x, e.y);
  }
}

// ---------- which drawing ----------
const heroFrame = () => MAP.hats ? A.hatted(bareHero()) : bareHero(), bareHero = () => { const p = G.p; if ((p.go || 0) > .4) return A.hero(G.hero, cycle((p.st || 0) * 8), 'run'); return A.hero(G.hero, G.t % 3.3 > 3.16 ? 2 : Math.sin(G.t * 2.6) > .2 ? 1 : 0, 'idle'); };
const petFrame = () => { // four-legged ones have a full stride, small ones hop, flying ones beat their wings
  const o = G.dog, k = pet(), a = petLook(), go = (o.go || 0) > .4, runs = ['muc', 'nghe', 'cao', 'ho', 'loc'].includes(k);
  if (PETS[k].fly) return A.hero(a, Math.floor(G.t * (go ? 9 : 6))); if (go) return runs ? A.hero(a, cycle((o.st || 0) * 8), 'run') : A.hero(a, cycle((o.st || 0) * 4, 4));
  return runs ? A.hero(a, G.t % 2.6 < 1.1 ? cycle(G.t * 9, 2) : 0, 'idle') : A.hero(a);
};
const foeStep = e => STEPPED.includes(e.k) && lookOf(e) === e.k && (e.go || 0) > .3 ? cycle((e.st || 0) * 8) : null;
const inHat = e => !!MAP.hats?.includes(e.k), foeFrame = e => { const c = A.foe(lookOf(e), Math.floor(e.t * 5), foeStep(e)); return inHat(e) ? A.hatted(c) : c; };
const foeKey = e => { const s = foeStep(e); return (inHat(e) ? 'mu_' : '') + lookOf(e) + (s == null ? Math.floor(e.t * 5) % 2 : 's' + s); };

// ---------- how it is bent ----------
// rot leans forward when positive, sx and sy squash and stretch, hop lifts off the ground, wave ripples the body (more towards the top)
function foeBend(e) {
  const go = e.go || 0, s = (e.st || 0) * Math.PI * 2, step = Math.abs(Math.sin(s / 2)), fwd = (e.vx || 0) * (e.left ? -1 : 1), b = { rot: 0, sx: 1, sy: 1, hop: 0, wave: 0, ph: 0 };
  const squash = k => { b.sy *= 1 - k; b.sx *= 1 + k * .7; };
  if (e.jump > 0) { const k = 1 - e.jump / .5; b.hop = Math.sin(k * Math.PI) * 16; }
  switch (e.k) {
    case 'troi': b.hop = 4 + Math.sin(e.t * 5) * 2; b.wave = 2; b.ph = -e.t * 7; b.sy = 1 + .06 * Math.sin(e.t * 5); b.rot = Math.max(-.2, Math.min(.2, fwd * .003)); break;
    case 'coc': if (e.jump > 0) squash(-.2 * Math.cos((1 - e.jump / .5) * Math.PI)); else { squash(.2 * ramp(e.t, .75, 1.1) + 1.2 * (e.land || 0)); b.sx *= 1 + .02 * Math.sin(G.t * 6); } break; // gathers itself, stretches, lands flat
    case 'chum': b.rot = Math.sin(s) * .11 * go; b.hop = step * 2 * go; break; // a jar rocking from side to side
    case 'nhin': b.hop = step * 6 * go; squash(.12 * (1 - step) * go); b.rot = Math.sin(s) * .06 * go; if (e.t > 1.8) b.rot -= .22 * ramp(e.t, 1.8, 2.2); else if (e.t < .25) b.rot += .28 * (1 - e.t / .25); break; // hops on its one leg, leans back before a throw
    case 'den': b.rot = Math.sin(G.t * 4 + e.x * .02) * .07; if (e.fuse > 0) { const k = 1 - e.fuse / .7; b.sx = b.sy = 1 + .22 * k + .05 * Math.sin(k * 50); } break; // swells up before it bursts
    case 'da': b.wave = 1.4; b.ph = e.t * 4; b.rot = Math.sin(e.t * 2) * .05; if (e.cyc > 2.9) b.sy = .4 + .6 * ramp(3.2 - e.cyc, 0, .3); break; // rises out of the water
    case 'ran': b.wave = 1.6; b.ph = -e.t * 8; if (e.act < .3) { b.rot = -.2 * (1 - e.act / .3); b.sy = 1.06; } else if (e.act > 2.8) b.rot = .3 * ramp(e.act, 2.8, 3.2); break;
    case 'cop': if (e.wind > 0) { squash(.2); b.rot = -.05; } else if (e.jump > 0) { const k = 1 - e.jump / .5; b.sx = 1.14; b.sy = .94; b.rot = -.2 + .45 * k; } else squash(.9 * (e.land || 0)); break;
    case 'trang': b.hop = step * 6 * go; squash(.12 * (1 - step) * go); b.rot = .05 * go; break; // stiff hops, arms out
    case 'tuyet': b.hop = step * 4 * go; squash(.09 * (1 - step) * go); if (e.t > 2.2) b.rot -= .2 * ramp(e.t, 2.2, 2.6); else if (e.t < .25) b.rot += .28 * (1 - e.t / .25); break; // hops, leans back before a snowball
    case 'tinh': b.hop = step * 3 * go; b.rot = .1 * go; break;
    case 'noel': case 'babi': if (e.dash > 0) b.hop = step * 5; else b.rot = Math.sin(s) * .045 * go; break;
    case 'chan': b.hop = hopOf(e); if (!(e.wind > 0)) b.rot = Math.sin(s) * .03 * go; break;
    case 'moc': b.wave = 1.3; b.ph = e.t * 1.6; break;
  }
  if (e.hit > 0) { const f = FOES[e.k].boss ? .35 : 1; squash(.1 * f); b.rot += Math.max(-.2, Math.min(.2, (e.kx || 0) * (e.left ? -1 : 1) * .004)) * f; } // flinches away from the shot
  if (!FOES[e.k].boss && e.age < .28 && e.k !== 'da') { const k = e.age / .28; b.sy *= .25 + .75 * k; b.sx *= 1.35 - .35 * k; } // grows out of the ground
  return b;
}
function heroBend() {
  const p = G.p, side = Math.cos(p.aim) < 0 ? -1 : 1, go = p.go || 0, k = p.land > 0 ? p.land / .16 : 0;
  return { rot: Math.max(-.11, Math.min(.11, (p.vx || 0) * side * .0011)) - (G.hurt > .2 ? .16 : 0), sx: 1 + .16 * k, sy: 1 - .18 * k, hop: 0, bob: go > .4 ? Math.round(Math.abs(Math.sin((p.st || 0) * Math.PI * 2))) : Math.sin(G.t * 2.6) > .2 ? -1 : 0 };
}
// draws a sprite standing on x, y with a bend; `sink` hides the feet under water
function bent(c, x, y, left, b, sink = 0) {
  const h = c.height - sink, w = c.width; g.save(); g.translate(Math.round(x), Math.round(y - (b.hop || 0))); if (left) g.scale(-1, 1); if (Math.abs(b.rot) > .015) g.rotate(b.rot); if (b.sx !== 1 || b.sy !== 1) g.scale(b.sx, b.sy);
  if (b.wave) for (let i = 0; i < h; i += 3) { const n = Math.min(3, h - i); g.drawImage(c, 0, i, w, n, -Math.round(w / 2) + Math.round(Math.sin(i * .28 + b.ph) * b.wave * (1 - i / h * .7)), i - h, w, n); }
  else g.drawImage(c, 0, 0, w, h, -Math.round(w / 2), -h, w, h);
  g.restore();
  if (sink) { const a = Math.round(x), q = Math.round(y), r = Math.round(Math.sin(G.t * 7) * 1.5); g.fillStyle = 'rgba(190,235,235,.7)'; g.fillRect(a - 9, q - 1, 18, 1); g.fillRect(a - 13 - r, q + 1, 7, 1); g.fillRect(a + 7 + r, q + 1, 7, 1); }
}
