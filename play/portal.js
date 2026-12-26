// The Sky Gate (Cổng Trời): the way from the main, side-view game to the older world seen from above (play/cu.html).
// Used by the home page and by the title screens of both games. Needs ART.
const PORTAL = {
  n: ['Cổng Trời', 'Sky Gate'], tag: ['Một thế giới khác', 'Another world'], go: ['Bước qua cổng', 'Step through'],
  d: ['Sau cổng vẫn là làng mình, nhưng nhìn từ trên trời xuống. Chạy khắp bản đồ, bắn ra bốn phía, giữ làng theo một cách khác.', 'Beyond the gate lies the same village, seen from high in the sky. Run all over the map, shoot in every direction, and hold the village another way.']
};

// Draws the gate on a canvas of w x h pixels, t in seconds. The ground seen through it is a real map of that world.
function drawPortal(g, w, h, t) {
  const r = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };
  const SKY = ['#241f4a', '#3a2a63', '#5c3576', '#8a4480', '#bb5c80', '#e58a7c', '#f7b980']; SKY.forEach((c, i) => r(0, h * i / SKY.length, w, h / SKY.length + 1, c));
  for (let i = 0; i < 40; i++) if ((i * 7 + (t * 2 | 0)) % 9) r(i * 83 % w, i * 37 % (h * .45), 1, 1, i % 5 ? '#c9b8e8' : '#fff1c9');
  const cloud = (x, y, s, c) => { r(x - 18 * s, y, 36 * s, 5 * s, c); r(x - 12 * s, y - 4 * s, 22 * s, 5 * s, c); r(x - 5 * s, y - 7 * s, 11 * s, 4 * s, c); };
  for (let i = 0; i < 6; i++) cloud((i * 67 + t * (2 + i % 3)) % (w + 80) - 40, h * (.2 + i * 31 % 40 / 100), 1, i % 2 ? '#a5588a' : '#cf7488');
  const cx = Math.round(w / 2), by = h - 22, ow = 74, oh = 78, x0 = cx - ow / 2, y0 = by - oh; // the opening
  for (let i = 5; i > 0; i--) { g.globalAlpha = .1 + .03 * Math.sin(t * 2 + i); r(x0 - 12 - i * 7, y0 - 14 - i * 5, ow + 24 + i * 14, oh + 20 + i * 5, '#ffe07a'); } g.globalAlpha = 1;
  const m = ART.map('dinh'); g.drawImage(m, (m.width - ow * 2) * (.5 + .42 * Math.sin(t * .17)), (m.height - oh * 2) * (.5 + .4 * Math.cos(t * .13)), ow * 2, oh * 2, x0, y0, ow, oh);
  for (let i = 0; i < 4; i++) { g.globalAlpha = .55 - i * .12; const k = i * 2 + ((t * 3 | 0) % 2); r(x0 + k, y0, 2, oh, '#fff1c9'); r(x0 + ow - 2 - k, y0, 2, oh, '#fff1c9'); r(x0, y0 + k, ow, 2, '#fff1c9'); } g.globalAlpha = 1;
  for (const s of [-1, 1]) { const px = s < 0 ? x0 - 12 : x0 + ow; r(px - 1, y0 - 8, 14, oh + 8, '#10212b'); r(px, y0 - 8, 12, oh + 6, '#c23a45'); r(px + 1, y0 - 8, 3, oh + 6, '#e95560'); r(px + 9, y0 - 8, 3, oh + 6, '#8f2836'); r(px - 3, by - 7, 18, 8, '#10212b'); r(px - 2, by - 6, 16, 6, '#d9c08a'); r(px, y0 + 6, 12, 3, '#ffe07a'); const ly = y0 + 16 + Math.round(Math.sin(t * 1.6 + s)), lx = px + 6 + s * 14; r(lx, y0 - 6, 1, ly - y0 + 6, '#10212b'); r(lx - 5, ly, 11, 11, '#10212b'); r(lx - 4, ly + 1, 9, 9, '#ff6b4a'); r(lx - 2, ly + 1, 4, 9, '#ffc45e'); r(lx - 1, ly + 11, 2, 5, '#ffe07a'); }
  const roof = (y, half) => { for (let i = 0; i < 9; i++) { const a = half - 7 + i; r(cx - a - 1, y + i, a * 2 + 2, 1, i > 6 ? '#10212b' : i % 3 === 2 ? '#1f5f63' : '#2f8a80'); } for (const s of [-1, 1]) for (let i = 0; i < 6; i++) r(cx + s * (half + i) - 1, y + 6 - i, 3, 3, i > 3 ? '#ffe07a' : '#2f8a80'); };
  r(x0 - 14, y0 - 12, ow + 28, 12, '#10212b'); r(x0 - 13, y0 - 11, ow + 26, 10, '#c23a45'); r(x0 - 13, y0 - 11, ow + 26, 2, '#e95560'); roof(y0 - 20, 58); r(cx - 32, y0 - 30, 64, 10, '#8f2836'); roof(y0 - 38, 40);
  r(cx - 5, y0 - 45, 10, 7, '#10212b'); r(cx - 4, y0 - 46, 8, 7, '#ffe07a'); r(cx - 2, y0 - 44, 4, 4, '#fff1c9'); // the moon on the ridge
  for (let i = 0; i < 16; i++) { const k = (t * .3 + i * .618) % 1, s = i % 2 ? 1 : -1; r(cx + s * (92 * (1 - k) + 6) + Math.sin(i + t) * 3, by - 6 - k * 46 - i % 5 * 5, k > .7 ? 1 : 2, k > .7 ? 1 : 2, i % 3 ? '#ffe07a' : '#fff1c9'); } // light drawn into the gate
  for (let i = 0; i < Math.ceil(w / 26) + 2; i++) { const x = i * 26 - 10 + Math.sin(t * .4 + i) * 3; cloud(x, h - 15 + i % 2 * 3, 1, '#f3c9b8'); cloud(x + 12, h - 7, 1.2, '#fff1e2'); }
  const me = ART.armed('ti', 'bap'), s = 38 / me.height, bob = Math.sin(t * 2.4) > 0 ? 1 : 0; g.drawImage(me, cx - 84, h - 50 + bob, Math.round(me.width * s), 38 - bob);
}

// Follows a link through the gate: a ring of light grows from the button, then the other world opens.
function passGate(e) {
  const a = e.currentTarget; if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  e.preventDefault(); const b = a.getBoundingClientRect(), v = document.createElement('div'), x = b.left + b.width / 2, y = b.top + b.height / 2, far = Math.hypot(innerWidth, innerHeight);
  v.style.cssText = `position:fixed;z-index:99;left:${x - far}px;top:${y - far}px;width:${far * 2}px;height:${far * 2}px;border-radius:50%;background:radial-gradient(circle,#fff1c9 55%,#ffe07a 80%,#ff86a3);pointer-events:none`; document.body.append(v);
  v.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => { location.href = a.href; }, 500);
  addEventListener('pageshow', () => v.remove(), { once: true }); // coming back with the browser's Back button
}
