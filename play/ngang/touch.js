// Phones and tablets: the game always lies on its side, a stick under the left thumb, round buttons under the right one.

// ---------- the screen ----------
// w, h: the size the game is laid out in. turned: the phone is upright (or its rotation is locked), so the page itself is turned a quarter to the right.
const SCR = { w: 0, h: 0, turned: false }, COARSE = matchMedia('(pointer:coarse)').matches;
function fit() {
  const iw = innerWidth, ih = innerHeight, turned = COARSE && VIEW.how !== 'keys' && ih > iw, b = document.body, was = SCR.turned; Object.assign(SCR, { turned, w: turned ? ih : iw, h: turned ? iw : ih });
  b.classList.toggle('turned', turned); b.classList.toggle('short', SCR.h <= 480); b.classList.toggle('tall', SCR.h > SCR.w);
  const v = { '--vw': SCR.w / 100 + 'px', '--w': SCR.w + 'px', '--h': SCR.h + 'px', '--iw': iw + 'px', '--u': clamp(SCR.h / 390, .8, 1.3) + 'px', '--d': clamp(Math.min(SCR.h / 760, SCR.w / 1000), .55, 1.8) + 'px' }; for (const k in v) b.style.setProperty(k, v[k]);
  if (was !== turned && G) letGoAll();
}
const spot = e => SCR.turned ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]; // where a finger is, in the game's own directions
function sideways() { // Android: whole screen, held on its side. iPhone has neither, there the turned page does the work.
  const d = document.documentElement; if (VIEW.how !== 'touch' || document.fullscreenElement || !d.requestFullscreen || !screen.orientation?.lock) return;
  d.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation.lock('landscape')).catch(() => {});
}
addEventListener('orientationchange', () => setTimeout(layout, 300)); // some phones tell the new size late

// ---------- the round buttons ----------
const line = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, LINE = { jump: line('M12 21V5M5 11l7-7 7 7'), roll: line('M19 12a7 7 0 1 1-2.5-5.4M17 2v5h-5'), ulti: line('M12 2l2.6 6.6L21.5 9l-5.3 4.5L18 20.5 12 16.7 6 20.5l1.8-7L2.5 9l6.900-.4z') };
// How far from the big button (the slash, in the corner) each one lies, at what angle, and how wide it is.
const ROUND = { atk: ['bAtk', 'Chém', 0, 0, 92], jump: ['bJump', 'Nhảy', 104, 180, 76], roll: ['bRoll', 'Lăn', 104, 134, 70], fire: ['bFire', 'Bắn', 104, 90, 72], heal: ['bHeal', 'Uống', 186, 180, 58], skill: ['bSkill', 'Chiêu', 184, 157, 64], ulti: ['bUlt', 'Ulti', 184, 134, 66], bomb: ['bBomb', 'Bom', 180, 111, 58], swap: ['bSwap', 'Đổi', 178, 90, 56] };
for (const k in ROUND) { const [id, name, far, deg, wide] = ROUND[k], a = deg * Math.PI / 180, x = 60 - Math.cos(a) * far - wide / 2, y = 58 + Math.sin(a) * far - wide / 2; $(id).style.cssText = `width:calc(${wide}*var(--u));height:calc(${wide}*var(--u));right:calc(${x.toFixed(1)}*var(--u));bottom:calc(${y.toFixed(1)}*var(--u))`; $(id).setAttribute('aria-label', name); $(id).innerHTML = `<i>${LINE[k] || ''}</i><em>${name}</em><s></s>`; }
const drawn = {};
function face(k, sig, art, full, note) { // art: a picture from the game; full: 0 just used, 1 ready; note: the small number
  const b = $(ROUND[k][0]), q = drawn[k] ??= {}, v = Math.round(clamp(full, 0, 1) * 60) / 60;
  if (q.sig !== sig) { q.sig = sig; const s = art(), c = A.canvas(s.width, s.height); c.getContext('2d').drawImage(s, 0, 0); b.firstChild.replaceChildren(c); }
  if (q.v !== v) { q.v = v; b.style.setProperty('--k', v); b.classList.toggle('wait', v < 1); } if (q.note !== note) { q.note = note; b.lastChild.textContent = note; }
}
const head = id => { const s = HERO.pose(id, 'idle', 0), d = s.getContext('2d').getImageData(0, 0, s.width, s.height).data; let x0 = s.width, x1 = 0, y0 = -1; for (let i = 3; i < d.length; i += 4) if (d[i]) { const p = i >> 2, y = p / s.width | 0; if (y0 < 0) y0 = y; if (y > y0 + 23) break; x0 = Math.min(x0, p % s.width); x1 = Math.max(x1, p % s.width); } const c = A.canvas(x1 - x0 + 1, 24); c.getContext('2d').drawImage(s, -x0, -y0); return c; };
function roundTick() {
  const b = bladeNow(), g = gunNow(), d = gunStats(g), o = R.guns[1 - R.cur], uw = h.ult[g.id] || 0, sec = n => n > 0 ? String(Math.ceil(n)) : '';
  face('atk', b.id + b.rk, () => gearArt(b.id, b.rk), 1, ''); face('fire', g.id + g.rk, () => gearArt(g.id, g.rk), h.load > 0 ? 1 - h.load / (d.load * RELOAD()) : 1, h.load > 0 ? '' : String(h.ammo));
  face('skill', R.hero, () => head(R.hero), 1 - h.cd / HEROES[R.hero].cd, sec(h.cd)); face('heal', 'dua', () => A.item('dua'), h.flasks ? 1 : 0, String(h.flasks)); face('bomb', 'bom', () => A.item('no'), R.bombs ? 1 : 0, String(R.bombs));
  const q = drawn.ulti ??= {}, v = Math.round(clamp(1 - uw / ultWait(g), 0, 1) * 60) / 60, n = sec(uw); if (q.v !== v || q.n !== n) { Object.assign(q, { v, n }); const e = $('bUlt'); e.style.setProperty('--k', v); e.classList.toggle('wait', v < 1); e.lastChild.textContent = n; }
  $('bSwap').hidden = !o; if (o) face('swap', o.id + o.rk, () => gearArt(o.id, o.rk), 1, '');
}

// ---------- fingers ----------
const FINGER = {}, SLIDE = ['atk', 'jump', 'roll', 'fire']; // which button each finger is on; a thumb may slide between the four it uses all the time
function under(x, y, only) { // the nearest button, with some room around it so a near miss still counts
  let best = null, bd = only ? 1 : 1.3; for (const b of $('pads').children) { const w = b.offsetWidth / 2, z = b.offsetHeight / 2; if (!w || (only && !only.includes(b.dataset.k))) continue; const d = Math.hypot((x - b.offsetLeft - w) / w, (y - b.offsetTop - z) / z); if (d < bd) { bd = d; best = b.dataset.k; } } return best;
}
const lit = () => { const on = new Set(Object.values(FINGER)); for (const b of $('pads').children) { const k = b.dataset.k; b.classList.toggle('on', on.has(k)); held[k] = on.has(k); } read(); };
const restStick = () => { const u = clamp(SCR.h / 390, .8, 1.3); return [92 * u, SCR.h - 88 * u]; };
function putStick(on) { const [x, y] = on ? [stick.x0, stick.y0] : restStick(); nub.style.left = x + 'px'; nub.style.top = y + 'px'; nub.classList.toggle('on', !!on); nub.firstElementChild.style.transform = `translate(${stick.x * 30}px,${stick.y * 30}px)`; }
function moveStick(x, y) { let a = x - stick.x0, b = y - stick.y0; if (Math.abs(a) > 60) { stick.x0 = x - Math.sign(a) * 60; a = Math.sign(a) * 60; } if (Math.abs(b) > 70) { stick.y0 = y - Math.sign(b) * 70; b = Math.sign(b) * 70; } stick.x = clamp(a / 34, -1, 1); stick.y = clamp(b / 42, -1, 1); putStick(true); read(); } // the ring follows a thumb that wanders off
addEventListener('pointerdown', e => {
  if (mode !== 'play' || e.pointerType === 'mouse' || e.target.closest?.('#stop')) return; e.preventDefault(); wake(); setHow('touch'); const [x, y] = spot(e), k = under(x, y);
  if (k) { FINGER[e.pointerId] = k; if (k in SOON) press(k); lit(); } else if (stick.id === null && x < SCR.w * .45) { const [a, b] = restStick(), near = Math.hypot(x - a, y - b) < 64; Object.assign(stick, { id: e.pointerId, x0: near ? a : x, y0: near ? b : y }); moveStick(x, y); }
});
addEventListener('pointermove', e => { if (e.pointerId === stick.id) return moveStick(...spot(e)); const was = FINGER[e.pointerId]; if (!SLIDE.includes(was)) return; const k = under(...spot(e), SLIDE); if (k && k !== was) { FINGER[e.pointerId] = k; if (k in SOON) press(k); lit(); } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; putStick(); read(); } if (e.pointerId in FINGER) { delete FINGER[e.pointerId]; lit(); } });
addEventListener('touchstart', e => { if (mode === 'play' && e.target.closest?.('#stage,#pads')) e.preventDefault(); }, { passive: false }); // no magnifying glass, no zoom, no scrolling while playing
