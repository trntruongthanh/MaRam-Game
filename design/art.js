// Pixel art of the game, drawn in code. No image files, so the game can reuse this as is.
// ART.hero(id, frame), ART.gun(id), ART.foe(id, frame), ART.item(id), ART.map(id) all return a canvas.
const ART = (() => {
  const OUT = '#10212b';
  const cache = {};
  const memo = (key, make) => cache[key] || (cache[key] = make());
  const rng = seed => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  // ---------- tiny pixel brush ----------
  function brush(g) {
    const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const b = {
      g, r,
      p: (x, y, c) => r(x, y, 1, 1, c),
      // three tone ellipse, lit from the upper left
      ball(cx, cy, rx, ry, [d, m, l]) {
        for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
          const u = (x + .5 - cx) / rx, v = (y + .5 - cy) / ry;
          if (u * u + v * v > 1) continue;
          const s = u * .6 + v * .8;
          r(x, y, 1, 1, s > .42 ? d : s < -.45 ? l : m);
        }
      },
      e(cx, cy, rx, ry, c) { b.ball(cx, cy, rx, ry, [c, c, c]); },
      box(x, y, w, h, [d, m, l]) { r(x, y, w, h, m); r(x, y, w, 1, l); r(x, y, 1, h, l); r(x + w - 1, y, 1, h, d); r(x, y + h - 1, w, 1, d); },
      line(x0, y0, x1, y1, c, t = 1) {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let i = 0; i <= n; i++) r(x0 + (x1 - x0) * i / n - (t - 1) / 2, y0 + (y1 - y0) * i / n - (t - 1) / 2, t, t, c);
      },
      poly(pts, fill) {
        const ys = pts.map(q => q[1]), xs = pts.map(q => q[0]);
        for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
          let inside = false; const px = x + .5, py = y + .5;
          for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            const [ax, ay] = pts[i], [bx, by] = pts[j];
            if ((ay > py) !== (by > py) && px < (bx - ax) * (py - ay) / (by - ay) + ax) inside = !inside;
          }
          if (inside) r(x, y, 1, 1, typeof fill === 'function' ? fill(x, y) : fill);
        }
      }
    };
    return b;
  }
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function sprite(w, h, draw, outline = true) {
    const c = canvas(w, h), g = c.getContext('2d', { willReadFrequently: true });
    draw(brush(g));
    if (outline) {
      const a = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 200;
      g.fillStyle = OUT;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
        if (a[(y * w + x) * 4 + 3] === 0 && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1);
    }
    return c;
  }

  // ---------- palettes: [shadow, base, light] ----------
  const C = {
    skin: ['#c9805a', '#eba878', '#ffcb9c'], tan: ['#a5633f', '#c98757', '#e6a873'],
    straw: ['#b98a45', '#e3bd6c', '#fbe3a0'], cream: ['#c9b796', '#f3e6c6', '#fffaea'],
    red: ['#97283c', '#d8434f', '#ff7a6b'], pink: ['#b83e68', '#f0688d', '#ffa3b5'],
    plum: ['#4e2f63', '#7b4a92', '#a873ba'], ink: ['#1b2130', '#2d3548', '#4a546b'],
    teal: ['#17585c', '#26878a', '#54bcb0'], leaf: ['#1f5a44', '#36875a', '#74b868'],
    lime: ['#5b8a35', '#93bf47', '#cfe573'], bamboo: ['#6c8a35', '#a9bf52', '#dde48a'],
    wood: ['#5b3831', '#8c5a43', '#b98157'], clay: ['#7d3f36', '#b4624a', '#dd8f66'],
    grey: ['#4c5a68', '#7d8d98', '#b4c1c3'], gold: ['#b56b26', '#f2ae3d', '#ffe07a'],
    ghost: ['#4aa5ad', '#8fe0d2', '#e2fff0'], brass: ['#8b5a2c', '#cf9440', '#f7d27a']
  };
  // walking in 8 frames: [how far the foot is ahead, how high it is lifted]; it is lifted only while it swings forward
  const swing = (n, off = 0, far = 3, up = 2.6) => { const a = (n / 8 + off) * Math.PI * 2; return [Math.round(Math.cos(a) * far), Math.max(0, Math.round(-Math.sin(a) * up))]; };
  const dip = n => Math.round(Math.abs(Math.cos(n / 4 * Math.PI))); // the body sinks when both feet are down
  let blink = false;
  const eyes = (b, x, y, gap, c = OUT) => { if (blink) { b.r(x, y + 2, 2, 1, c); b.r(x + gap, y + 2, 2, 1, c); return; } b.r(x, y, 2, 3, c); b.r(x + gap, y, 2, 3, c); b.p(x, y, '#fff'); b.p(x + gap, y, '#fff'); };

  // ---------- heroes (34 x 38) ----------
  // mode '' is the old 4-frame walk, 'run' an 8-frame stride, 'idle' 0 standing, 1 breathing out, 2 blinking
  const hero = (id, f = 0, mode = '') => id === 'ren' || id === 'nuoc' ? npc(id, f, mode || true) : memo('h' + id + (mode ? mode + f % 8 : f % 4), () => sprite(34, 38, b => {
    const run = mode === 'run', idle = mode === 'idle', up = run ? dip(f % 8) : idle ? +(f === 1) : [0, 1, 0, 1][f % 4], a = !mode && f % 4 === 1 ? 2 : 0, z = !mode && f % 4 === 3 ? 2 : 0;
    const lag = run ? dip((f + 7) % 8) - up : 0, arm = run ? swing(f % 8, .5, 2)[0] : 0; blink = idle && f === 2; // hats and hair follow a moment later, arms swing against the legs
    const paws = (list, y, h, c) => list.forEach(([x, off]) => { const [dx, lift] = swing(f % 8, off, 3, 2.4); b.box(x + dx, y - lift, 3, h, c); });
    const legs = (x1, x2, pant, shoe, w = 4) => {
      if (run) { for (const [x, off] of [[(x1 + x2 + 1) >> 1, .5], [(x1 + x2 - 1) >> 1, 0]]) { const [dx, lift] = swing(f % 8, off, 4), far = q => off ? [q[0], q[0], q[1]] : q; b.box(x + Math.round(dx / 2), 28, w, 5 - lift, far(pant)); b.box(x + dx, 33 - lift, w + 1, 3, far(shoe)); } return; } // seen from the side: both legs hang from the hip, the far one in shade
      b.box(x1, 28, w, 5 - a, pant); b.box(x1, 33 - a, w, 3, shoe);
      b.box(x2, 28, w, 5 - z, pant); b.box(x2, 33 - z, w, 3, shoe);
    };
    const y = up;
    if (id === 'ti') {
      legs(12, 18, C.red, C.wood);
      b.box(11, 20 + y, 12, 9, C.cream); b.r(14, 20 + y, 6, 2, C.skin[1]);
      b.box(8 + arm, 21 + y, 3, 7, C.skin); b.box(23 - arm, 21 + y, 3, 7, C.skin);
      b.line(12, 21 + y, 22, 28 + y, C.wood[1], 2); b.box(20, 26 + y, 6, 5, C.wood);
      b.ball(17, 15 + y, 8, 7, C.skin); eyes(b, 13, 15 + y, 6);
      b.r(11, 18 + y, 2, 1, '#f58d78'); b.r(21, 18 + y, 2, 1, '#f58d78'); b.r(16, 19 + y, 3, 1, '#8c3b3b');
      const hy = Math.max(0, y + lag); b.poly([[17, 0 + hy], [32, 12 + hy], [28, 14 + hy], [6, 14 + hy], [2, 12 + hy]], (px, py) => {
        const k = (px - 17) / Math.max(1, py - hy);
        return py > 12 + hy ? C.straw[0] : (py - hy) % 4 === 3 ? C.straw[0] : k > .55 ? C.straw[0] : k < -.25 ? C.straw[2] : C.straw[1];
      });
    }
    if (id === 'man') {
      b.ball(26 - Math.abs(arm) / 2, 14 + y - lag * 2, 4, 7, C.ink); b.r(23, 9 + y, 3, 3, C.pink[1]);
      legs(12, 18, C.ink, C.pink);
      b.box(11, 20 + y, 12, 10, C.plum); b.r(17, 22 + y, 1, 7, C.plum[0]); b.p(16, 24 + y, C.gold[2]); b.p(16, 27 + y, C.gold[2]);
      b.box(8 + arm, 21 + y, 3, 7, C.plum); b.box(23 - arm, 21 + y, 3, 7, C.plum); b.r(8 + arm, 27 + y, 3, 2, C.skin[1]); b.r(23 - arm, 27 + y, 3, 2, C.skin[1]);
      b.ball(17, 11 + y, 9, 8, C.ink); b.ball(17, 15 + y, 7.5, 6, C.skin);
      b.poly([[8, 12 + y], [12, 6 + y], [23, 6 + y], [26, 13 + y], [20, 10 + y], [14, 13 + y]], C.ink[1]); b.r(12, 7 + y, 6, 1, C.ink[2]);
      eyes(b, 13, 15 + y, 6); b.r(11, 18 + y, 2, 1, '#f58d78'); b.r(21, 18 + y, 2, 1, '#f58d78');
      b.r(16, 19 + y, 2, 1, '#8c3b3b');
      for (let x = 10; x < 24; x++) for (let k = 0; k < 3; k++) b.p(x, 21 + k + y, (x + k) % 3 === 0 ? C.ink[1] : C.cream[1]);
      for (let k = 0; k < 6; k++) for (let x = 0; x < 3; x++) b.p(11 + x, 24 + k + y, (x + k) % 3 === 0 ? C.ink[1] : C.cream[1]);
    }
    if (id === 'tu') {
      legs(10, 19, C.ink, C.wood, 5);
      b.ball(17, 25 + y, 9.5, 6.5, C.leaf); b.box(8, 20 + y, 18, 6, C.leaf); b.r(15, 20 + y, 4, 10, C.tan[1]); b.r(17, 21 + y, 1, 8, C.tan[0]);
      b.box(4 + arm, 21 + y, 4, 8, C.leaf); b.box(26 - arm, 21 + y, 4, 8, C.leaf); b.r(4 + arm, 28 + y, 4, 2, C.tan[1]); b.r(26 - arm, 28 + y, 4, 2, C.tan[1]);
      b.r(8, 28 + y, 18, 2, C.red[1]); b.r(8, 28 + y, 3, 4, C.red[0]);
      b.ball(17, 13 + y, 8.5, 7.5, C.tan); b.r(8, 12 + y, 2, 4, C.grey[2]); b.r(24, 12 + y, 2, 4, C.grey[2]);
      eyes(b, 13, 13 + y, 6); b.r(12, 11 + y, 4, 1, C.grey[2]); b.r(18, 11 + y, 4, 1, C.grey[2]);
      b.r(16, 16 + y, 3, 1, C.tan[0]);
      b.r(12, 17 + y, 10, 2, C.grey[2]); b.r(10, 18 + y, 3, 2, C.grey[2]); b.r(21, 18 + y, 3, 2, C.grey[2]); b.r(13, 18 + y, 8, 1, '#fff');
      b.ball(17, 6 + y, 9, 4.5, C.clay); b.line(9, 7 + y, 25, 5 + y, C.clay[0]); b.line(10, 9 + y, 25, 8 + y, C.clay[0]);
    }
    if (id.startsWith('muc')) {
      const o = a ? 1 : 0;
      b.line(27, 20, idle && f === 1 ? 28 : 31, 13 + (run ? y * 2 : y), C.ink[1], 2);
      if (run) paws([[11, 0], [15, .5], [21, .5], [25, 0]], 28, 7, C.ink); else b.box(10, 28 - o, 3, 7, C.ink); if (!run) { b.box(15, 28 + o - 1, 3, 7, C.ink); b.box(21, 28 - o, 3, 7, C.ink); b.box(25, 28 + o - 1, 3, 7, C.ink); }
      b.ball(19, 25, 9.5, 5.5, C.ink); b.r(8, 25, 7, 2, C.red[1]); b.r(10, 27, 2, 2, C.gold[1]);
      b.ball(10, 19 + y, 7, 6.5, C.ink); b.poly([[5, 14 + y], [4, 10 + y], [10, 12 + y], [9, 15 + y]], C.ink[2]); b.poly([[12, 12 + y], [19, 13 + y], [19, 22 + y], [15, 20 + y]], C.ink[0]);
      b.ball(5, 22 + y, 5, 2.8, C.cream); b.r(3, 20 + y, 2, 2, OUT); eyes(b, 7, 16 + y, 5, '#fff'); b.p(8, 17 + y, OUT); b.p(13, 17 + y, OUT); b.r(6, 24 + y, 2, 2, C.pink[1]);
      if (id === 'muc_non') b.poly([[11, 2 + y], [20, 11 + y], [17, 13 + y], [4, 13 + y], [1, 11 + y]], (u, v) => v > 10 + y ? C.straw[0] : u > 13 ? C.straw[0] : u < 9 ? C.straw[2] : C.straw[1]);
      if (id === 'muc_choang') { b.poly([[12, 20], [25, 19], [32, 27 + y], [28, 29], [14, 26]], (u, v) => (u + v) % 9 === 0 ? C.red[2] : u > 25 ? C.red[0] : C.red[1]); b.r(8, 24, 8, 3, C.red[2]); }
    }
    // the other companions face left too
    if (id === 'nghe') {
      const fur = ['#4b4f5e', '#747a8a', '#a4abb6'], o = a ? 1 : 0;
      b.line(29, 22, 32, 27 + y, fur[0], 1); b.r(31, 27 + y, 2, 3, fur[0]);
      if (run) paws([[11, 0], [16, .5], [22, .5], [26, 0]], 28, 7, fur); else { b.box(11, 28 - o, 4, 7, fur); b.box(16, 28 + o - 1, 4, 7, fur); b.box(22, 28 - o, 4, 7, fur); b.box(26, 28 + o - 1, 4, 7, fur); }
      b.ball(20, 24, 10.5, 6.5, fur); b.r(13, 20, 3, 9, C.red[1]); b.r(13, 29, 3, 2, C.gold[1]);
      b.line(4, 13 + y, 1, 8 + y, C.straw[1], 2); b.line(15, 13 + y, 18, 8 + y, C.straw[0], 2); b.poly([[14, 16 + y], [21, 15 + y], [17, 20 + y]], fur[0]);
      b.ball(9.5, 18 + y, 6.5, 6.5, fur); b.r(8, 11 + y, 4, 3, C.ink[2]); b.ball(6, 23 + y, 5, 3.2, C.cream); b.r(3, 22 + y, 1, 2, C.pink[0]); b.r(7, 22 + y, 1, 2, C.pink[0]); eyes(b, 5, 16 + y, 6);
    }
    if (id === 'soc') {
      const hop = f % 4 === 1 ? 3 : f % 4 === 3 ? 1 : 0, q = -hop, fur = ['#6f3d24', '#a8602c', '#dd8f4e'];
      b.ball(26, 14 + q, 6, 8, fur); b.ball(24, 24 + q, 5, 6, fur); b.ball(28, 9 + q, 4, 4.5, [fur[1], fur[2], '#ffc27a']); b.line(26, 10 + q, 26, 24 + q, fur[2], 2);
      b.box(12, 32 + q, 6, 3, fur); b.box(18, 32 + q, 5, 3, fur); b.ball(17, 27 + q, 6.5, 6, fur); b.ball(14, 28 + q, 3.5, 4, C.cream);
      b.poly([[6, 14 + q], [6, 7 + q], [11, 12 + q]], fur[1]); b.poly([[13, 12 + q], [17, 7 + q], [17, 15 + q]], fur[0]);
      b.ball(11, 18 + q, 7, 6, fur); b.ball(8, 20 + q, 4, 3, C.cream); b.r(5, 18 + q, 2, 2, OUT); eyes(b, 8, 15 + q, 5);
      b.ball(9, 27 + q, 3, 3, C.wood); b.r(7, 24 + q, 5, 2, C.wood[0]); b.r(11, 26 + q, 3, 2, fur[1]);
    }
    if (id === 'cao') {
      const fur = ['#b23a1e', '#ef6c2c', '#ffa552'], o = a ? 1 : 0, w = run ? y * 2 : y;
      b.poly([[25, 25], [26, 16 + w], [29, 9 + w], [30, 13 + w], [33, 8 + w], [33, 18 + w], [30, 28]], (u, v) => v < 13 + w ? C.gold[2] : v < 18 + w ? C.gold[1] : fur[1]);
      if (run) paws([[11, 0], [15, .5], [21, .5], [25, 0]], 29, 6, C.ink); else { b.box(11, 29 - o, 3, 6, C.ink); b.box(15, 29 + o - 1, 3, 6, C.ink); b.box(21, 29 - o, 3, 6, C.ink); b.box(25, 29 + o - 1, 3, 6, C.ink); }
      b.ball(19, 26, 9, 5, fur); b.ball(13, 27, 3.5, 3.5, C.cream);
      b.poly([[4, 17 + y], [3, 6 + y], [10, 13 + y]], fur[1]); b.poly([[12, 13 + y], [19, 6 + y], [18, 17 + y]], fur[0]); b.r(4, 9 + y, 2, 4, C.ink[1]); b.r(16, 9 + y, 2, 4, C.ink[1]);
      b.ball(11, 19 + y, 8, 6, fur); b.poly([[1, 22 + y], [7, 19 + y], [13, 22 + y], [9, 26 + y], [4, 25 + y]], C.cream[2]); b.r(1, 21 + y, 2, 2, OUT); eyes(b, 7, 17 + y, 6); b.r(9, 13 + y, 2, 3, C.gold[2]);
    }
    if (id === 'ho') {
      const fur = ['#aebccb', '#e9f0f5', '#ffffff'], o = a ? 1 : 0, k = C.ink[1];
      b.line(28, 23, 32, 17 + y, fur[1], 3); b.line(32, 17 + y, 30, 11 + y, fur[1], 3); b.r(29, 10 + y, 3, 3, k); b.r(31, 15 + y, 3, 2, k);
      if (run) paws([[10, 0], [15, .5], [22, .5], [26, 0]], 28, 7, fur); else { b.box(10, 28 - o, 4, 7, fur); b.box(15, 28 + o - 1, 4, 7, fur); b.box(22, 28 - o, 4, 7, fur); b.box(26, 28 + o - 1, 4, 7, fur); }
      b.ball(20, 25, 10.5, 6.5, fur); for (const x of [16, 20, 24, 28]) { b.r(x, 19, 2, 5, k); b.r(x + 1, 24, 1, 2, k); }
      b.ball(4, 12 + y, 3, 3, fur); b.ball(17, 12 + y, 3, 3, fur); b.r(3, 11 + y, 2, 2, C.pink[2]); b.r(16, 11 + y, 2, 2, C.pink[2]);
      b.ball(10.5, 18 + y, 9, 7.5, fur); b.r(10, 11 + y, 1, 4, k); b.r(7, 12 + y, 1, 2, k); b.r(13, 12 + y, 1, 2, k); b.r(17, 17 + y, 3, 1, k); b.r(17, 20 + y, 3, 1, k); b.r(1, 19 + y, 2, 1, k);
      b.ball(8, 22 + y, 4.5, 2.8, C.cream); b.r(7, 20 + y, 3, 2, C.pink[1]); b.r(4, 16 + y, 3, 3, '#58a8ff'); b.r(12, 16 + y, 3, 3, '#58a8ff'); b.r(5, 16 + y, 1, 3, OUT); b.r(13, 16 + y, 1, 3, OUT);
    }
    if (id === 'loc') {
      const fur = ['#7a4a2c', '#b9793f', '#dfa866'], o = a ? 1 : 0;
      b.line(13, 12 + y, 16, 4 + y, C.straw[0], 2); b.line(15, 7 + y, 20, 4 + y, C.straw[0]); b.line(16, 4 + y, 19, 0 + y, C.straw[0]); b.line(9, 12 + y, 7, 4 + y, C.straw[1], 2); b.line(7, 7 + y, 2, 4 + y, C.straw[1]); b.line(7, 4 + y, 4, 0 + y, C.straw[1]);
      if (run) paws([[11, 0], [15, .5], [22, .5], [26, 0]], 27, 8, fur); else { b.box(11, 27 - o, 3, 8, fur); b.box(15, 27 + o - 1, 3, 8, fur); b.box(22, 27 - o, 3, 8, fur); b.box(26, 27 + o - 1, 3, 8, fur); }
      b.ball(20, 23, 10, 6, fur); b.ball(29, 20 + y, 2.5, 2.5, C.cream); for (const [x, k] of [[18, 19], [22, 20], [25, 18]]) b.r(x, k, 2, 1, C.cream[1]);
      b.line(14, 21, 12, 16 + y, fur[1], 5); b.r(11, 20 + y, 7, 3, C.red[1]); b.ball(12, 24 + y, 2, 2, C.gold);
      b.poly([[14, 13 + y], [20, 11 + y], [16, 16 + y]], fur[0]); b.ball(10, 14 + y, 6, 5, fur); b.ball(6, 17 + y, 4.5, 3.2, [fur[1], fur[2], C.cream[1]]); b.ball(3, 16 + y, 2.4, 2.2, C.red); b.p(2, 15 + y, '#fff'); eyes(b, 7, 12 + y, 5);
    }
    if (id === 'rong') {
      const down = f % 2, q = down ? -1 : 0, s = ['#1f7a5c', '#35b07c', '#8fe6a8'];
      b.line(24, 27 + q, 30, 30 + q, s[1], 4); b.line(30, 30 + q, 32, 25 + q, s[1], 3); b.poly([[29, 26 + q], [33, 19 + q], [34, 26 + q]], C.gold[1]);
      b.poly(down ? [[17, 20], [22, 33], [28, 34], [31, 28], [25, 20]] : [[16, 21], [18, 6], [24, 2], [31, 5], [26, 20]], (u, v) => (u + v) % 6 === 0 ? C.gold[0] : u < 22 ? C.gold[2] : C.gold[1]);
      b.ball(18, 25 + q, 7.5, 6, s); b.ball(15, 27 + q, 4, 4, C.straw); b.box(13, 30 + q, 3, 3, C.gold); b.box(19, 30 + q, 3, 3, C.gold);
      b.line(13, 10 + q, 18, 4 + q, C.gold[1], 2); b.line(9, 10 + q, 11, 3 + q, C.gold[2], 2); b.poly([[14, 11 + q], [21, 11 + q], [19, 20 + q], [15, 20 + q]], C.red[1]);
      b.ball(10, 15 + q, 7, 6, s); b.ball(5, 18 + q, 4.5, 3, s); b.r(2, 16 + q, 1, 1, OUT); b.r(5, 16 + q, 1, 1, OUT); b.line(2, 19 + q, 8, 20 + q, s[0]); b.line(3, 20 + q, 0, 24 + q, C.gold[2]); b.r(2, 20 + q, 1, 2, '#fff'); eyes(b, 7, 12 + q, 5);
    }
    if (id === 'phuong') {
      const down = f % 2, hot = (u, v) => (u + v) % 5 === 0 ? C.gold[2] : u + v > 48 ? C.red[1] : C.gold[1];
      b.line(23, 25, 32, 31 + down, C.red[1], 3); b.line(22, 27, 29, 35, C.gold[1], 2); b.line(24, 23, 33, 24 + down, C.pink[1], 2); b.r(31, 30 + down, 3, 3, C.gold[2]); b.r(28, 34, 3, 2, C.red[2]); b.r(32, 23 + down, 2, 3, C.teal[2]);
      if (!down) b.poly([[13, 21], [16, 7], [21, 1], [30, 1], [28, 9], [24, 22]], (u, v) => v < 6 ? C.red[2] : hot(u, v));
      b.ball(18, 23, 7.5, 5.5, C.red); b.ball(14, 24, 4, 4, C.gold); b.line(15, 28, 15, 32, C.gold[0]); b.line(19, 28, 19, 32, C.gold[0]);
      b.line(12, 20, 10, 14, C.red[1], 4); b.line(10, 7, 14, 2, C.gold[2], 1); b.line(11, 8, 17, 5, C.red[2], 1); b.line(9, 7, 9, 2, C.gold[1], 1); b.ball(9, 11, 4.5, 4.2, C.red); b.poly([[5, 9], [0, 12], [5, 13]], C.gold[2]); b.r(7, 9, 2, 3, OUT); b.p(7, 9, '#fff'); b.r(7, 13, 3, 1, C.gold[1]);
      if (down) b.poly([[13, 21], [24, 20], [31, 31], [26, 36], [18, 33]], (u, v) => v > 31 ? C.red[2] : hot(u, v));
    }
    if (id === 'rua') {
      b.box(12, 30 - (a ? 1 : 0), 5, 5, C.lime); b.box(23, 30 - (z ? 1 : 0), 5, 5, C.lime); b.r(30, 28, 3, 2, C.lime[1]);
      b.ball(7, 24 + y, 5, 4.5, C.lime); b.r(9, 27, 5, 3, C.lime[0]); b.r(5, 22 + y, 2, 3, OUT); b.p(5, 22 + y, '#fff'); b.r(3, 26 + y, 3, 1, C.lime[0]);
      b.poly([[10, 31], [11, 23], [15, 17], [21, 15], [27, 18], [30, 24], [31, 31]], (u, v) => u + v < 38 ? C.gold[2] : u > 26 ? C.gold[0] : C.gold[1]);
      b.line(17, 17, 15, 24, C.gold[0]); b.line(25, 17, 26, 24, C.gold[0]); b.line(12, 24, 30, 24, C.gold[0]); b.line(20, 24, 20, 30, C.gold[0]); b.r(10, 30, 22, 2, C.brass[0]); b.r(19, 19, 3, 3, C.red[1]);
    }
    if (id === 'tho') {
      const up2 = f % 4 === 1 ? 3 : f % 4 === 3 ? 1 : 0, w = ['#b9c7d6', '#eef4f7', '#ffffff'], q = -up2;
      b.ball(29, 27 + q, 3, 3, w); b.box(20, 31 + q, 8, 4, w); b.box(10, 31 + q, 4, 4, w);
      b.ball(20, 27 + q, 8.5, 6, w); b.ball(23, 28 + q, 4.5, 4, w);
      b.poly([[7, 14 + q], [6, 2 + q], [10, 2 + q], [12, 14 + q]], w[1]); b.r(8, 5 + q, 1, 8, C.pink[2]); b.poly([[13, 14 + q], [15, 3 + q], [19, 4 + q], [17, 15 + q]], w[0]); b.r(16, 6 + q, 1, 7, C.pink[1]);
      b.ball(11, 19 + q, 7, 6, w); b.r(7, 18 + q, 2, 3, C.red[0]); b.p(7, 18 + q, '#fff'); b.r(13, 18 + q, 2, 3, C.red[0]); b.p(13, 18 + q, '#fff'); b.r(9, 22 + q, 2, 1, C.pink[1]);
      b.r(9, 25 + q, 9, 2, C.teal[1]); b.box(11, 26 + q, 4, 4, C.ghost);
    }
    blink = false;
  }));

  // ---------- villagers to rescue (34 x 38) ----------
  const npc = (id, f = 0, walk = false) => memo('n' + id + (walk ? walk === true ? 'w' + f % 4 : walk + f % 8 : f % 2), () => sprite(34, 38, b => {
    const run = walk === 'run', idle = walk === 'idle', y = run ? dip(f % 8) : idle ? +(f === 1) : f % 2, l1 = walk === true && f % 4 === 1 ? 2 : 0, l2 = walk === true && f % 4 === 3 ? 2 : 0, sw = run ? swing(f % 8, .5, 2)[0] : 0, face = (skin, cy = 14) => { b.ball(17, cy + y, 8, 7, skin); eyes(b, 13, cy + y, 6); };
    const body = (c, pant, arm) => {
      if (run) for (const [x, off] of [[15, .5], [14, 0]]) { const [dx, lift] = swing(f % 8, off, 4); b.box(x + Math.round(dx / 2), 28, 4, 6 - lift, off ? [pant[0], pant[0], pant[1]] : pant); b.r(x + dx, 33 - lift, 5, 2, C.wood[0]); }
      else { b.box(12, 28, 4, 6 - l1, pant); b.box(18, 28, 4, 6 - l2, pant); b.r(12, 33 - l1, 4, 2, C.wood[0]); b.r(18, 33 - l2, 4, 2, C.wood[0]); }
      b.box(10, 20 + y, 14, 10, c); b.box(7 + sw, 21 + y, 3, 7, c); b.box(24 - sw, 21 + y, 3, 7, c); b.r(7 + sw, 27 + y, 3, 2, arm); b.r(24 - sw, 27 + y, 3, 2, arm);
    }; blink = idle && f === 2;
    if (id === 'nuoc') { body(C.clay, C.ink, C.skin[1]); b.ball(17, 4 + y, 4, 3.5, C.grey); b.ball(17, 11 + y, 9, 7, C.grey); face(C.skin); b.poly([[9, 13 + y], [17, 7 + y], [25, 13 + y], [25, 10 + y], [17, 4 + y], [9, 10 + y]], C.grey[2]); b.r(15, 18 + y, 4, 1, '#8c3b3b'); b.ball(28, 27 + y, 4, 4, C.lime); b.r(28, 20 + y, 1, 4, C.pink[1]); }
    if (id === 'ren') { body(C.tan, C.ink, C.tan[1]); b.box(12, 20 + y, 10, 13, C.wood); face(C.tan); b.r(9, 9 + y, 16, 3, C.red[1]); b.r(24, 11 + y, 3, 4, C.red[0]); b.r(13, 18 + y, 8, 3, C.ink[1]); b.r(15, 18 + y, 4, 1, C.tan[0]); b.line(28, 29 + y, 28, 17 + y, C.wood[1], 2); b.box(24, 13 + y, 9, 5, C.grey); }
    if (id === 'do') { body(C.ink, C.cream, C.skin[1]); b.box(11, 28 + y, 12, 4, C.ink); face(C.skin); b.ball(17, 8 + y, 9, 4, C.ink); b.r(10, 8 + y, 14, 1, C.ink[2]); b.poly([[12, 18 + y], [22, 18 + y], [17, 28 + y]], C.cream[2]); b.r(14, 18 + y, 6, 1, C.cream[0]); b.box(25, 20 + y, 5, 10, C.cream); b.r(26, 22 + y, 3, 1, C.red[1]); b.r(26, 25 + y, 3, 1, C.red[1]); }
    if (id === 'thuoc') { b.ball(17, 5 + y, 4, 3.5, C.cream); body(C.leaf, C.ink, C.skin[1]); b.ball(17, 11 + y, 9, 7, C.cream); face(C.skin); b.poly([[9, 14 + y], [17, 9 + y], [25, 14 + y], [25, 10 + y], [17, 5 + y], [9, 10 + y]], C.cream[1]); b.r(9, 10 + y, 16, 2, C.lime[1]); b.r(15, 18 + y, 4, 1, '#8c3b3b'); b.line(8, 20 + y, 22, 29 + y, C.wood[1], 2); b.box(22, 25 + y, 9, 7, C.straw); b.r(23, 23 + y, 2, 3, C.leaf[2]); b.r(26, 22 + y, 2, 4, C.lime[1]); b.r(29, 23 + y, 2, 3, C.pink[1]); }
    if (id === 'trong') { body(C.red, C.cream, C.tan[1]); b.r(15, 20 + y, 4, 10, C.gold[1]); face(C.tan); b.ball(17, 8 + y, 8, 3, C.ink); b.r(9, 9 + y, 16, 3, C.red[1]); b.r(9, 9 + y, 16, 1, C.red[2]); b.poly([[24, 9 + y], [30, 6 + y], [28, 12 + y]], C.red[0]); b.r(12, 18 + y, 10, 2, C.ink[1]); b.r(15, 19 + y, 4, 1, C.tan[0]); b.ball(17, 28 + y, 7, 5, C.red); b.ball(17, 27 + y, 5.5, 3, C.cream); b.line(5, 22 + y, 13, 26 + y, C.wood[2], 2); b.line(29, 22 + y, 21, 26 + y, C.wood[2], 2); }
    if (id === 'phao') { b.ball(8, 17 + y, 3, 5, C.ink); b.ball(26, 17 + y, 3, 5, C.ink); body(C.pink, C.ink, C.skin[1]); b.ball(17, 11 + y, 9, 7, C.ink); face(C.skin); b.poly([[9, 13 + y], [17, 8 + y], [25, 13 + y], [25, 8 + y], [17, 5 + y], [9, 8 + y]], C.ink[1]); b.r(7, 13 + y, 3, 2, C.red[2]); b.r(25, 13 + y, 3, 2, C.red[2]); b.r(15, 18 + y, 4, 1, '#8c3b3b'); b.line(29, 15 + y, 29, 32 + y, C.straw[1]); for (let k = 0; k < 4; k++) { b.r(26, 17 + k * 4 + y, 3, 3, C.red[1]); b.r(30, 18 + k * 4 + y, 3, 3, C.red[2]); } b.r(28, 12 + y, 3, 3, C.gold[2]); }
    if (id === 'chai') { body(C.teal, C.ink, C.tan[1]); face(C.tan, 15); b.r(13, 20 + y, 8, 2, C.grey[2]); b.r(15, 19 + y, 4, 1, C.tan[0]); b.poly([[17, 1 + y], [30, 11 + y], [27, 13 + y], [7, 13 + y], [4, 11 + y]], (px, py) => py > 11 + y || (py - y) % 4 === 3 || px > 22 ? C.straw[0] : px < 14 ? C.straw[2] : C.straw[1]); b.line(27, 34, 30, 3 + y, C.bamboo[1], 2); b.line(30, 4 + y, 32, 18 + y, C.cream[0]); b.ball(4, 29 + y, 3.4, 2.4, C.ghost); b.poly([[1, 26 + y], [1, 32 + y], [3, 29 + y]], C.ghost[0]); }
    if (id === 'san') { body(C.wood, C.leaf, C.tan[1]); b.poly([[10, 20 + y], [24, 20 + y], [22, 26 + y], [12, 26 + y]], C.leaf[1]); face(C.tan); b.ball(17, 9 + y, 8.5, 4, C.ink); b.r(9, 10 + y, 16, 2, C.leaf[2]); b.poly([[22, 10 + y], [27, 1 + y], [26, 11 + y]], C.red[2]); b.r(15, 18 + y, 4, 1, C.tan[0]); b.line(23, 27 + y, 33, 21 + y, C.wood[2], 2); b.line(26, 17 + y, 32, 30 + y, C.brass[1], 2); b.line(6, 17 + y, 9, 27 + y, C.wood[1], 3); b.r(4, 14 + y, 1, 4, C.cream[2]); b.r(6, 13 + y, 1, 4, C.cream[2]); }
    if (id === 'chu') { body(C.plum, C.ink, C.skin[1]); b.r(15, 20 + y, 4, 10, C.gold[1]); face(C.skin); b.ball(17, 7 + y, 9, 4, C.red); b.r(8, 8 + y, 18, 2, C.gold[1]); b.ball(17, 3 + y, 2, 2, C.gold); b.r(12, 18 + y, 4, 1, C.ink[1]); b.r(18, 18 + y, 4, 1, C.ink[1]); b.r(15, 20 + y, 4, 1, '#8c3b3b'); }
    if (id === 'be') { b.box(12, 30, 4, 4, C.skin); b.box(18, 30, 4, 4, C.skin); b.box(11, 23 + y, 12, 8, C.skin); b.poly([[12, 22 + y], [22, 22 + y], [23, 31 + y], [11, 31 + y]], C.red[1]); b.r(16, 25 + y, 2, 3, C.gold[1]); b.ball(17, 16 + y, 8, 7, C.skin); eyes(b, 13, 16 + y, 6); b.ball(17, 8 + y, 4, 3, C.ink); b.r(16, 20 + y, 3, 1, '#8c3b3b'); b.r(11, 19 + y, 2, 1, '#f58d78'); b.r(21, 19 + y, 2, 1, '#f58d78'); }
    blink = false;
  }));

  // ---------- guns (46 x 22, muzzle to the right, grip near x 12) ----------
  const gun = id => memo('g' + id, () => sprite(46, 22, b => {
    // melee weapons (see play/blade.js): grip near x 8, striking end to the right
    if (id === 'gay') { b.box(1, 9, 43, 4, C.bamboo); for (const x of [12, 22, 32]) { b.r(x, 8, 2, 6, C.bamboo[0]); b.r(x, 9, 1, 4, C.bamboo[2]); } b.box(5, 8, 5, 6, C.red); b.box(41, 7, 3, 8, C.wood); b.r(39, 13, 1, 4, C.cream[1]); }
    if (id === 'liem') { b.box(2, 11, 16, 4, C.wood); b.r(16, 10, 3, 6, C.gold[1]); b.poly([[18, 15], [24, 19], [33, 19], [40, 14], [43, 7], [40, 1], [39, 8], [35, 12], [29, 14], [23, 13], [18, 11]], (x, y) => x + y > 47 && y > 8 || y > 16 ? C.grey[1] : C.grey[2]); }
    if (id === 'dinhba') { b.box(1, 9, 30, 3, C.wood); b.r(8, 9, 4, 3, C.red[1]); b.box(29, 8, 4, 5, C.gold); b.box(32, 3, 3, 15, C.grey); for (const y of [3, 10, 17]) { b.r(34, y, 8, 2, C.grey[1]); b.r(34, y, 9, 1, C.grey[2]); b.r(42, y, 2, 1, '#fff'); } }
    if (id === 'chay') { b.box(1, 9, 25, 4, C.wood); b.box(25, 4, 17, 14, C.wood); b.r(27, 6, 13, 2, C.wood[2]); for (const x of [27, 38]) b.box(x, 3, 3, 16, C.grey); b.r(42, 6, 2, 10, C.cream[1]); b.r(5, 9, 4, 4, C.red[1]); }
    if (id === 'guom') { b.box(2, 9, 10, 4, C.red); b.ball(2, 11, 2, 2, C.gold); b.box(11, 5, 4, 12, C.gold); b.poly([[15, 8], [38, 7], [45, 11], [38, 15], [15, 14]], (x, y) => y < 10 ? '#fffaea' : y > 12 ? C.ghost[1] : C.ghost[2]); b.r(16, 11, 22, 1, C.ghost[1]); b.r(12, 10, 2, 2, C.ghost[2]); }
    // fused guns: the base gun plus its ingredient
    if (id.endsWith('2')) b.g.drawImage(gun(id.slice(0, -1)), 0, 0);
    if (id === 'ong2') { b.box(38, 5, 5, 11, C.brass); b.box(10, 6, 3, 9, C.brass); b.ball(25, 10, 6, 6, C.brass); b.ball(25, 10, 3, 3, [C.brass[2], C.brass[1], C.brass[0]]); b.r(42, 8, 2, 5, OUT); }
    if (id === 'bap2') {
      for (let x = 14; x < 37; x += 3) for (let y = 5; y < 16; y += 3) if (((x - 24) / 14) ** 2 + ((y - 10) / 6) ** 2 < .8 && (x + y) % 2) b.r(x, y, 2, 2, C.red[1]);
      b.poly([[14, 3], [22, 0], [33, 1], [39, 5], [30, 5], [20, 5]], (x, y) => y < 2 ? C.red[2] : C.red[1]); b.r(12, 1, 3, 2, C.leaf[1]);
      b.poly([[41, 5], [45, 9], [41, 14]], C.gold[2]); b.r(41, 8, 2, 4, C.red[2]);
    }
    if (id === 'no2') { for (const y of [5, 16]) { b.r(20, y, 21, 1, C.ghost[2]); b.r(20, y + 1, 21, 1, C.ghost[1]); b.poly([[40, y - 2], [45, y + 1], [40, y + 4]], C.ghost[1]); } b.box(3, 6, 6, 11, C.gold); b.r(5, 8, 2, 7, C.red[1]); }
    if (id === 'loi2') { for (const x of [14, 30]) { b.ball(x, 4, 4, 4, C.wood); b.r(x - 2, 3, 1, 1, OUT); b.r(x + 1, 3, 1, 1, OUT); } b.r(4, 9, 32, 3, C.red[1]); b.r(4, 9, 32, 1, C.red[2]); b.r(41, 7, 3, 7, C.gold[1]); }
    if (id === 'sao2') { b.ball(32, 11, 9.5, 9.5, C.red); b.r(25, 2, 14, 2, C.gold[1]); b.r(25, 18, 14, 2, C.gold[1]); const q = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? 3 : 7; q.push([32 + Math.cos(a) * R, 11 + Math.sin(a) * R]); } b.poly(q, C.gold[2]); b.r(31, 10, 2, 2, '#fff'); for (const y of [6, 11, 16]) b.p(43, y, C.pink[2]); }
    if (id === 'ong') {
      b.box(3, 9, 8, 3, C.wood); b.box(1, 7, 3, 7, C.wood);
      b.box(10, 7, 30, 7, C.bamboo); for (const x of [18, 27, 36]) { b.r(x, 6, 2, 9, C.bamboo[0]); b.r(x, 7, 1, 7, C.bamboo[2]); }
      b.r(40, 8, 2, 5, OUT); b.box(13, 14, 4, 6, C.wood); b.r(20, 14, 5, 2, C.red[1]);
    }
    if (id === 'bap') {
      b.box(2, 8, 9, 6, C.wood); b.box(11, 14, 4, 6, C.wood);
      b.ball(24, 10, 15, 6, C.gold); for (let x = 12; x < 38; x += 3) for (let y = 5; y < 16; y += 3) if (((x - 24) / 15) ** 2 + ((y - 10) / 6) ** 2 < .85) { b.r(x, y, 2, 2, C.gold[2]); b.p(x + 1, y + 1, C.gold[0]); }
      b.poly([[7, 10], [13, 3], [25, 4], [17, 9]], C.leaf[2]); b.poly([[7, 10], [15, 17], [28, 17], [17, 11]], C.leaf[1]);
      b.box(36, 6, 6, 3, C.grey); b.box(36, 11, 6, 3, C.grey); b.ball(39, 3, 2, 2, C.cream);
    }
    if (id === 'ot') {
      b.box(1, 9, 10, 5, C.wood); b.box(11, 13, 4, 7, C.wood);
      b.box(9, 7, 6, 8, C.leaf); b.poly([[14, 5], [30, 5], [38, 8], [38, 13], [30, 15], [14, 15]], (x, y) => y < 8 ? C.red[2] : y > 12 ? C.red[0] : C.red[1]);
      b.r(17, 7, 9, 1, '#ffd0b8'); b.poly([[36, 8], [44, 3], [44, 18], [36, 13]], (x, y) => y < 8 ? C.brass[2] : y > 13 ? C.brass[0] : C.brass[1]); b.r(43, 5, 1, 11, OUT);
      b.line(8, 7, 4, 3, C.leaf[1], 2);
    }
    if (id === 'no') {
      b.box(2, 9, 34, 5, C.wood); b.box(1, 7, 7, 9, C.wood); b.box(13, 14, 4, 6, C.wood);
      b.line(30, 1, 36, 6, C.brass[1], 3); b.line(36, 6, 36, 16, C.brass[1], 3); b.line(36, 16, 30, 20, C.brass[0], 3);
      b.line(30, 1, 18, 10, C.cream[1]); b.line(18, 10, 30, 20, C.cream[1]);
      b.r(18, 10, 23, 1, C.ghost[2]); b.r(18, 11, 23, 1, C.ghost[1]); b.poly([[40, 7], [45, 11], [40, 15]], C.ghost[1]); b.ball(24, 11, 2, 2, C.gold);
    }
    if (id === 'loi') {
      b.box(4, 4, 34, 13, C.bamboo); for (const x of [12, 23]) { b.r(x, 3, 2, 15, C.bamboo[0]); b.r(x, 4, 1, 13, C.bamboo[2]); }
      b.r(16, 4, 3, 13, C.red[1]); b.r(28, 4, 3, 13, C.red[1]); b.box(36, 2, 6, 17, C.wood); b.r(41, 5, 2, 11, OUT);
      b.box(12, 17, 4, 4, C.wood); b.line(6, 4, 4, 1, C.cream[1]); b.r(2, 0, 3, 2, C.gold[2]);
    }
    if (id === 'sao') {
      b.box(1, 10, 24, 3, C.wood); b.box(12, 12, 4, 7, C.wood);
      const pts = []; for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? 4.6 : 10.5; pts.push([32 + Math.cos(q) * R, 11 + Math.sin(q) * R]); }
      b.poly(pts, (x, y) => x + y > 47 ? C.pink[0] : x + y < 39 ? C.pink[2] : C.pink[1]); b.ball(32, 11, 3.6, 3.6, C.gold); b.r(31, 10, 2, 2, '#fff');
    }
  }));

  // ---------- monsters ----------
  const SIZE = { troi: [26, 32], coc: [36, 28], chum: [32, 42], nhin: [40, 46], den: [30, 40], da: [34, 44], ran: [40, 36], cop: [50, 38], trang: [36, 46], babi: [72, 68], moc: [82, 78], mocz: [82, 78], chan: [88, 80],
    // bosses in the middle of an attack; wider and taller so arms and weapons fit
    babi_wind: [84, 68], babi_dash: [106, 68], babi_lift: [84, 96], babi_toss: [92, 68], moc_spit: [112, 78], mocz_gape: [82, 78], mocz_up: [112, 78], mocz_slam: [106, 78],
    chan_raise: [120, 114], chan_cut: [168, 80], chan_lift: [116, 108], chan_stomp: [136, 80],
    // the Christmas event: a haunted snowman, the gift thief, and the sack man dressed up as Santa
    tuyet: [42, 46], tinh: [44, 40], noel: [72, 68], noel_wind: [84, 68], noel_dash: [106, 68], noel_lift: [84, 96], noel_toss: [92, 68] };
  const REST = { babi: [72, 68], moc: [82, 78], chan: [88, 80] }; // the size the coordinates below are written for
  const foe = (id, f = 0, n = null) => memo('f' + id + (n === null ? f % 2 : 's' + n % 8), () => sprite(...SIZE[id], b => { // n: one of 8 walking frames, for those with drawn legs
    const y = n === null ? f % 2 : dip(n), walk = (off, far, up) => n === null ? [0, 0] : swing(n, off, far, up), glare = (x1, x2, yy, c = '#ffef8a') => { b.r(x1, yy, 3, 3, c); b.r(x2, yy, 3, 3, c); b.r(x1 + 1, yy + 1, 1, 2, OUT); b.r(x2 + 1, yy + 1, 1, 2, OUT); };
    if (id === 'troi') {
      b.poly([[13 + y, 0], [20, 10], [23, 19], [13, 30], [3, 19], [5, 12], [8, 14], [9 - y, 5]], (x, yy) => yy > 24 ? C.ghost[0] : C.ghost[1]);
      b.ball(13, 20, 9, 9, C.ghost); b.ball(13, 22, 5.5, 5.5, ['#c5fbe6', '#e2fff0', '#fff']);
      eyes(b, 9, 18, 6); b.r(11, 23, 4, 3, OUT); b.r(12, 25, 2, 1, C.pink[1]);
    }
    if (id === 'coc') {
      b.ball(7, 22, 5, 4, C.plum); b.ball(29, 22, 5, 4, C.plum); b.ball(18, 17 + y, 14, 9 - y, C.plum); b.ball(18, 21, 9, 4, C.pink);
      b.ball(10, 8 + y, 4.5, 4.5, C.plum); b.ball(26, 8 + y, 4.5, 4.5, C.plum); b.ball(10, 8 + y, 2.8, 2.8, C.gold); b.ball(26, 8 + y, 2.8, 2.8, C.gold);
      b.r(9, 8 + y, 4, 1, OUT); b.r(24, 8 + y, 4, 1, OUT); b.r(9, 16 + y, 18, 1, OUT); b.p(8, 15 + y, OUT); b.p(27, 15 + y, OUT);
      for (const [x, k] of [[15, 11], [20, 10], [6, 16], [29, 15], [18, 13]]) b.r(x, k + y, 2, 2, C.plum[2]);
      b.box(4, 24, 7, 3, C.plum); b.box(25, 24, 7, 3, C.plum);
    }
    if (id === 'chum') {
      b.ball(16, 11 + y, 8, 9, C.ghost); b.r(10, 14, 12, 8, C.ghost[1]); eyes(b, 12, 9 + y, 6); b.ball(17, 15 + y, 2, 2, [OUT, OUT, OUT]);
      b.ball(4, 16 + y, 3, 4, C.ghost); b.ball(28, 16 + y, 3, 4, C.ghost);
      b.ball(16, 30, 13, 11, C.clay); b.box(7, 18, 18, 4, C.clay); b.r(5, 27, 22, 1, C.clay[0]); b.r(6, 33, 21, 1, C.clay[0]);
      for (let x = 7; x < 25; x += 4) { b.p(x, 30, C.gold[2]); b.p(x + 1, 29, C.gold[2]); b.p(x + 2, 30, C.gold[2]); }
      b.line(20, 22, 23, 26, OUT); b.line(23, 26, 21, 29, OUT);
    }
    if (id === 'nhin') {
      b.box(18, 34, 4, 11, C.wood); b.box(3, 20 + y, 34, 3, C.wood);
      b.poly([[12, 18], [28, 18], [32, 38], [8, 38]], (x, k) => (x + k) % 9 === 0 ? C.teal[0] : x > 24 ? C.teal[0] : C.teal[1]); b.box(21, 26, 5, 5, C.red);
      b.box(5, 18 + y, 8, 7, C.teal); b.box(27, 18 + y, 8, 7, C.teal);
      for (const x of [2, 4, 34, 37]) b.line(x, 21 + y, x + (x < 9 ? -1 : 1), 27 + y, C.straw[1]); for (let x = 9; x < 32; x += 3) b.r(x, 38, 1, 3, C.straw[1]);
      b.ball(20, 13, 8, 7, C.straw); glare(14, 22, 11, '#ff7a6b'); for (let x = 14; x < 26; x += 2) { b.p(x, 17, OUT); b.p(x + 1, 16, OUT); }
      b.poly([[20, 0], [35, 10], [5, 10]], (x, k) => k === 6 ? C.wood[0] : x > 23 ? C.wood[0] : C.wood[1]); b.r(27, 7, 2, 3, OUT);
    }
    if (id === 'den') {
      if (n === null) { b.box(9, 33, 3, 6 - y, C.wood); b.box(18, 33, 3, 5 + y, C.wood); } else for (const [x, off] of [[12, 0], [15, .5]]) { const [dx, lift] = walk(off, 4, 2.5); b.line(x + 1, 33, x + 1 + dx, 38 - lift, C.wood[1], 3); }
      b.line(15, 1, 15, 6, C.wood[2]); b.box(8, 6, 14, 3, C.red); b.box(4, 9, 22, 22, C.gold); b.r(6, 12, 18, 16, C.gold[2]);
      for (const x of [4, 14, 25]) b.r(x, 9, 1, 22, C.red[1]); b.box(6, 30, 18, 4, C.red);
      eyes(b, 9, 16, 10); b.line(8, 14, 12, 15, OUT); b.line(22, 14, 18, 15, OUT); b.r(11, 22, 9, 4, OUT); for (let x = 12; x < 20; x += 2) b.p(x, 22, '#fff');
      b.r(3, 34, 1, 4, C.pink[1]); b.r(26, 34, 1, 4, C.pink[1]);
    }
    if (id === 'da') {
      b.ball(17, 39, 15, 4, ['#1c5f78', '#2f86a0', '#7fd0d2']);
      b.poly([[9, 18], [25, 18], [28, 39], [6, 39]], (x, k) => (x * 3 + k) % 11 === 0 ? C.leaf[1] : x > 21 ? C.grey[0] : C.grey[2]);
      b.line(9, 22, 3, 29 + y, C.ghost[1], 3); b.line(25, 22, 31, 29 - y, C.ghost[1], 3);
      b.ball(17, 12, 10, 10, C.leaf); b.ball(17, 14, 6, 7, C.ghost); b.r(12, 5, 11, 4, C.leaf[0]);
      for (const [x, h] of [[7, 19], [10, 13], [24, 14], [27, 20]]) b.line(x, 10, x + (y ? 1 : 0), 10 + h, C.leaf[0], 2);
      b.r(13, 12, 3, 4, OUT); b.r(19, 12, 3, 4, OUT); b.p(14, 13, C.red[2]); b.p(20, 13, C.red[2]); b.r(15, 19, 5, 1, OUT);
      b.ball(9, 7, 3, 2, C.lime); b.p(9, 6, C.pink[1]);
    }
    if (id === 'ran') { // hooded snake, facing right
      b.ball(16, 29, 14, 6, C.leaf); b.ball(15, 26, 10, 4.5, C.leaf); b.ball(15, 24, 6, 3, [C.leaf[0], C.leaf[0], C.leaf[1]]); b.line(4, 30, 1, 25 + y, C.leaf[1], 3);
      for (const [x, k] of [[5, 30], [10, 32], [17, 32], [23, 31], [9, 26], [20, 26]]) b.r(x, k, 3, 2, C.lime[1]);
      b.line(20, 25, 25, 17 + y, C.leaf[1], 7); b.poly([[17, 14 + y], [20, 5 + y], [30, 4 + y], [34, 13 + y], [29, 22 + y], [21, 22 + y]], (x) => x > 30 ? C.leaf[0] : x < 21 ? C.leaf[2] : C.leaf[1]);
      b.poly([[23, 12 + y], [30, 12 + y], [28, 24 + y], [23, 24 + y]], (x, k) => k % 3 ? C.lime[2] : C.lime[0]); b.ball(28, 9 + y, 7, 5, C.leaf); glare(24, 31, 6 + y); b.r(28, 12 + y, 6, 1, OUT); b.r(30, 13 + y, 1, 2, '#fff'); b.line(34, 13 + y, 38, 14 + y + y, C.red[2]);
    }
    if (id === 'cop') { // ghost tiger, facing right
      b.line(8, 20, 3, 12 + y, C.gold[1], 3); b.line(3, 12 + y, 6, 6 + y, C.ink[1], 3);
      if (n === null) { b.box(9 + y, 27, 5, 9, C.gold); b.box(16 - y, 28, 4, 8, [C.gold[0], C.gold[0], C.gold[1]]); b.box(26 + y, 28, 4, 8, [C.gold[0], C.gold[0], C.gold[1]]); b.box(31 - y, 27, 5, 9, C.gold); }
      else for (const [x, off, w, k] of [[16, .5, 4, 28], [26, 0, 4, 28], [9, 0, 5, 27], [31, .5, 5, 27]]) { const [dx, lift] = walk(off, 4, 3); b.box(x + dx, k - lift, w, 36 - k, w === 4 ? [C.gold[0], C.gold[0], C.gold[1]] : C.gold); }
      b.ball(20, 22, 14, 8, C.gold); for (const x of [10, 15, 20, 25]) b.line(x, 15, x - 2, 22, C.ink[1], 2); b.ball(20, 28, 9, 2, C.cream);
      b.ball(30, 7 + y, 3, 3, C.gold); b.ball(43, 7 + y, 3, 3, C.gold); b.r(29, 7 + y, 2, 2, C.pink[1]); b.r(43, 7 + y, 2, 2, C.pink[1]);
      b.ball(37, 16 + y, 10, 9, C.gold); b.ball(38, 20 + y, 6, 4.5, C.cream); b.r(35, 7 + y, 5, 1, C.ink[1]); b.r(37, 7 + y, 1, 5, C.ink[1]); b.r(35, 10 + y, 5, 1, C.ink[1]); for (const x of [28, 45]) { b.r(x, 14 + y, 2, 1, C.ink[1]); b.r(x, 18 + y, 2, 1, C.ink[1]); }
      glare(31, 41, 13 + y, '#8fe0d2'); b.r(37, 18 + y, 3, 2, C.pink[0]); b.r(34, 21 + y, 9, 2, OUT); b.r(35, 21 + y, 1, 3, '#fff'); b.r(41, 21 + y, 1, 3, '#fff');
    }
    if (id === 'trang') { // risen corpse in burial clothes, arms stretched out to the right
      b.box(12, 36, 5, 8 - y, C.ink); b.box(19, 36, 5, 7 + y, C.ink);
      b.poly([[10, 19], [25, 19], [27, 39], [8, 39]], (x, k) => x > 22 ? C.cream[0] : (x * 5 + k * 3) % 17 === 0 ? C.cream[0] : C.cream[1]); b.r(9, 28, 17, 3, C.plum[1]); b.r(20, 31, 3, 6, C.plum[0]);
      b.box(20, 20 + y, 11, 4, C.cream); b.r(31, 20 + y, 4, 3, C.ghost[0]); b.box(17, 25 - y, 12, 4, C.cream); b.r(29, 25 - y, 4, 3, C.ghost[0]);
      b.ball(17, 11, 9, 8.5, ['#5f8790', '#93b9b8', '#c9e0d8']); b.ball(16, 5, 8.5, 4, C.ink); b.line(8, 6, 7, 17 + y, C.ink[1], 2);
      b.ball(14, 11, 2.5, 2.5, [OUT, OUT, OUT]); b.ball(21, 11, 2.5, 2.5, [OUT, OUT, OUT]); b.p(14, 11, C.red[2]); b.p(21, 11, C.red[2]); b.r(14, 16, 8, 2, OUT); b.p(15, 16, '#fff'); b.p(19, 16, '#fff');
      b.r(16, 1, 5, 9, C.gold[2]); b.r(18, 2, 1, 6, C.red[1]); b.r(17, 4, 3, 1, C.red[1]);
    }
    if (id === 'tuyet') {
      const ice = ['#a9c6de', '#e3eff8', '#ffffff'];
      b.line(9, 23 + y, 2, 16 + y, C.wood[1], 2); b.line(2, 16 + y, 0, 12 + y, C.wood[1]); b.line(33, 23 + y, 40, 17 - y, C.wood[0], 2); b.line(40, 17 - y, 41, 12 - y, C.wood[0]);
      b.ball(21, 34, 14, 11, ice); b.ball(21, 20 + y, 11, 9.5, ice); b.ball(21, 10 + y, 9, 8.5, ice);
      b.r(12, 16 + y, 19, 3, C.teal[1]); b.r(12, 16 + y, 19, 1, C.teal[2]); b.box(26, 18 + y, 4, 9, C.teal); for (const k of [23, 28, 34]) b.r(20, k + (k < 30 ? y : 0), 2, 2, OUT);
      b.r(15, 7 + y, 4, 4, OUT); b.r(23, 7 + y, 4, 4, OUT); b.r(16, 8 + y, 2, 2, '#8ff0ff'); b.r(24, 8 + y, 2, 2, '#8ff0ff'); b.line(14, 5 + y, 18, 7 + y, OUT); b.line(28, 5 + y, 24, 7 + y, OUT);
      b.poly([[20, 10 + y], [29, 12 + y], [20, 13 + y]], C.gold[1]); for (let x = 16; x < 27; x += 2) b.r(x, 14 + y + (x > 18 && x < 25 ? 1 : 0), 1, 1, OUT);
    }
    if (id === 'tinh') { // facing right, bent under the sack he took
      const green = ['#3d7a3a', '#6fb04a', '#a9dc6e'];
      for (const [x, off] of [[23, 0], [20, .5]]) { const [dx, lift] = walk(off, 5, 4); b.line(22, 30, x + dx, 36 - lift, off ? C.leaf[0] : C.leaf[1], 3); b.r(x - 1 + dx, 36 - lift, 6, 3, C.red[1]); b.r(x + 4 + dx, 35 - lift, 2, 2, C.gold[1]); }
      b.ball(12, 16 + y, 11, 11, C.red); b.r(18, 7 + y, 4, 4, C.gold[1]); b.box(6, 12 + y, 7, 6, C.gold); b.r(9, 12 + y, 1, 6, C.red[0]); b.r(3, 21 + y, 5, 3, C.teal[1]); b.ball(12, 4 + y, 3, 3, C.pink);
      b.ball(24, 26 + y, 7, 6, C.leaf); b.r(18, 28 + y, 13, 2, C.wood[0]); b.r(23, 28 + y, 3, 2, C.gold[2]); b.line(26, 24 + y, 20, 12 + y, green[1], 3);
      b.poly([[27, 17 + y], [18, 12 + y], [26, 13 + y]], green[1]); b.ball(32, 17 + y, 7.5, 6.5, green); b.poly([[36, 16 + y], [43, 18 + y], [36, 20 + y]], green[2]);
      b.r(31, 14 + y, 2, 3, '#ffef8a'); b.r(36, 14 + y, 2, 3, '#ffef8a'); b.r(32, 15 + y, 1, 2, OUT); b.r(37, 15 + y, 1, 2, OUT); b.r(31, 21 + y, 7, 1, OUT); b.p(33, 22 + y, '#fff'); b.p(36, 22 + y, '#fff');
      b.poly([[25, 12 + y], [29, 3 + y], [22, 1 + y], [34, 2 + y], [40, 12 + y]], (x, k) => x > 35 ? C.leaf[0] : C.leaf[1]); b.r(25, 11 + y, 15, 2, C.red[1]); b.r(20, 0 + y, 3, 3, C.gold[2]);
    }
    const [who, pose = ''] = id.split('_'), santa = who === 'noel', kind = who === 'mocz' ? 'moc' : santa ? 'babi' : who, coat = santa ? C.red : C.plum;
    if (!REST[kind]) return;
    b.g.save(); b.g.translate((SIZE[id][0] - REST[kind][0]) / 2, SIZE[id][1] - REST[kind][1]);
    const at = (x, y, draw) => { b.g.save(); b.g.translate(x, y); draw(); b.g.restore(); };
    if (kind === 'babi') {
      const [hx, hy, bx, by] = { wind: [-5, 7, -3, 4], dash: [12, 6, 6, 3], lift: [0, 1, 0, 0], toss: [7, 4, 4, 2] }[pose] || [0, 0, 0, 0];
      const sack = (x, k) => at(x, k, () => { b.ball(0, 0, 11, 14, C.straw); b.r(-4, -14, 8, 3, santa ? C.leaf[1] : C.wood[0]); });
      at(bx, by, () => {
        if (pose === 'dash') { sack(3, 28); sack(46, 24); } else sack(13, 30);
        if (pose !== 'dash') { b.line(8, 27, 14, 27, OUT, 2); b.line(16, 28, 20, 26, OUT, 2); b.r(10, 33, 9, 2, OUT); }
        if (!pose || pose === 'wind') { sack(59, 30); b.r(55, 26, 3, 3, OUT); b.r(62, 26, 3, 3, OUT); b.r(56, 33, 8, 2, OUT); }
      });
      const legs = { wind: [21, 43], dash: [11, 50], toss: [20, 46] }[pose] || [25, 39], low = pose === 'wind' ? 3 : 0; // long strides when he runs
      for (const [i, x] of legs.entries()) { const [dx, lift] = n === null || pose ? [0, 0] : [walk(i / 2, 7, 4)[0] + (i ? -7 : 7), walk(i / 2, 7, 4)[1]], up = pose === 'dash' && !i ? 6 : lift; b.box(x + dx, 55 + low - up, 9, 10 - low, C.wood); b.box(x - (i ? 0 : 3) + dx, 63 - up, 12, 4, C.ink); }
      if (pose === 'dash') { b.line(28, 52, 16, 53, C.wood[1], 7); b.line(44, 52, 53, 56, C.wood[1], 7); }
      at(bx, by, () => {
        b.ball(36, 45, 18, 15, coat); b.poly([[18, 50], [54, 50], [57, 60], [50, 57], [44, 61], [36, 57], [28, 61], [22, 57], [15, 60]], coat[0]);
        if (santa) { b.r(17, 51, 38, 5, OUT); b.box(32, 50, 9, 7, C.gold); b.r(35, 52, 3, 3, OUT); for (let x = 16; x < 57; x += 4) b.ball(x, 60 - (x % 8 ? 2 : 0), 2.6, 2.2, C.cream); } else { b.box(38, 42, 9, 8, C.clay); b.line(38, 42, 46, 49, C.cream[1]); }
        if (pose === 'wind') { b.line(20, 39, 6, 33, C.tan[1], 6); b.line(6, 33, 9, 24, C.tan[1], 5); b.line(52, 39, 66, 33, C.tan[0], 6); b.line(66, 33, 63, 24, C.tan[0], 5); } // fists up, about to run
        else if (pose === 'dash') { b.line(48, 38, 72, 30, C.tan[1], 6); b.line(50, 44, 74, 42, C.tan[0], 6); b.ball(74, 30, 4, 4, C.tan); b.ball(76, 42, 4, 4, C.tan); }
        else if (pose === 'toss') { b.line(20, 38, 8, 48, C.tan[1], 6); b.line(52, 38, 72, 30, C.tan[0], 6); b.ball(74, 29, 4, 4, C.tan); }
        else if (pose !== 'lift') { b.line(20, 38, 9, 45 + y, C.tan[1], 6); b.line(52, 38, 63, 45 - y, C.tan[0], 6); }
      });
      at(hx, hy, () => {
        b.ball(36, 23, 14, 12, C.tan); glare(28, 41, 20); b.line(25, 16, 32, 19, OUT, 2); b.line(47, 16, 40, 19, OUT, 2);
        if (pose === 'wind' || pose === 'dash') { b.r(29, 20, 4, 3, C.red[2]); b.r(41, 20, 4, 3, C.red[2]); }
        b.ball(36, 26, 3, 3, C.clay); b.r(27, 30, 18, pose === 'dash' ? 6 : 4, OUT); for (let x = 28; x < 44; x += 4) b.r(x, 30, 2, 2, C.cream[2]);
        b.poly([[24, 33], [48, 33], [42, 45], [36, 40], [30, 46]], santa ? C.cream[2] : C.ink[1]);
        if (santa) { // a beard of cotton wool that shows the black one, and a hat too small for him
          b.r(27, 34, 18, 2, C.ink[1]); for (const [x, k] of [[26, 37], [31, 40], [37, 39], [43, 40], [46, 36]]) b.ball(x, k, 4, 3.5, C.cream); b.line(23, 34, 20, 22, C.cream[0]); b.line(49, 34, 52, 22, C.cream[0]);
          b.poly([[21, 14], [27, 4], [38, 0], [53, 4], [60, 14], [55, 13], [50, 9], [51, 15]], (x, k) => x > 46 ? C.red[0] : x < 30 ? C.red[2] : C.red[1]); b.ball(59, 16, 3.5, 3.5, C.cream); b.box(18, 12, 36, 6, ['#cfdde6', '#f4fbff', '#ffffff']);
        } else { b.poly([[36, 0], [62, 15], [56, 18], [16, 18], [10, 15]], (x, k) => k > 15 ? C.wood[0] : k % 5 === 4 ? C.wood[0] : x > 42 ? C.wood[0] : x < 30 ? C.wood[2] : C.wood[1]); b.r(46, 11, 4, 4, OUT); }
      });
      if (pose === 'lift') { b.line(19, 38, 9, 16, C.tan[1], 6); b.line(9, 16, 22, -8, C.tan[1], 5); b.line(53, 38, 63, 16, C.tan[0], 6); b.line(63, 16, 50, -8, C.tan[0], 5); at(36, -12, () => { b.ball(0, 0, 16, 13, C.straw); b.r(-4, -15, 8, 3, C.wood[0]); b.r(-7, -2, 4, 4, OUT); b.r(4, -2, 4, 4, OUT); b.r(-5, 5, 11, 2, OUT); }); }
      at(bx, by, () => { b.ball(36, 57, 7, 6, C.straw); b.r(33, 51, 7, 2, C.wood[0]); b.r(32, 56, 2, 2, OUT); b.r(38, 56, 2, 2, OUT); });
    }
    if (kind === 'moc') {
      const drop = pose === 'slam' ? 3 : 0;
      for (const [x, k] of [[20, 9], [30, 32], [50, 48], [60, 73]]) b.line(x + (40 - x) * .3, 62, k, 74, C.wood[0], 6);
      b.poly([[27, 24], [55, 24], [54, 48], [62, 72], [20, 72], [28, 48]], (x, k) => (x + (k >> 3)) % 7 === 0 ? C.wood[0] : x > 47 ? C.wood[0] : x < 32 ? C.wood[2] : C.wood[1]);
      // arms as [elbow, hand, spare finger], measured from the trunk outwards
      const [[ex, ey], [wx, wy], [qx, qy]] = { up: [[-26, -8], [-31, -34], [-38, -22]], slam: [[-24, 4], [-30, 29], [-36, 20]], spit: [[-26, -2], [-35, -12], [-36, 4]] }[pose] || [[-17, -6], [-23, 5], [-25, -11]];
      for (const [x, m, c] of [[28, 1, C.wood[1]], [54, -1, C.wood[0]]]) { const w = pose ? 0 : y * m, p = (u, v) => [x + u * m, 42 + v + w]; b.line(x, 42, ...p(ex, ey), c, 6); b.line(...p(ex, ey), ...p(wx, wy), c, pose ? 5 : 4); b.line(...p(ex, ey), ...p(qx, qy), c, 3); if (pose) for (const [u, v] of [[-4, 4], [3, 5]]) b.line(...p(wx, wy), ...p(wx + u, wy + (pose === 'up' ? -v : v)), c, 2); }
      at(0, drop, () => { for (const [x, k, q] of [[20, 20, 15], [60, 20, 15], [41, 12, 18], [31, 25, 9], [52, 25, 9]]) b.ball(x, k, q, q * .7, C.leaf); for (const [x, k] of [[15, 15], [27, 9], [40, 6], [55, 13], [66, 21], [36, 19]]) b.r(x, k, 4, 2, C.lime[1]); });
      b.ball(34, 41, 5, 5, [OUT, OUT, OUT]); b.ball(49, 41, 5, 5, [OUT, OUT, OUT]); b.ball(35, 42, 2.5, 2.5, C.red); b.ball(48, 42, 2.5, 2.5, C.red);
      const jaw = pose === 'spit' ? 4 : 0; b.poly([[30 - jaw, 52], [35, 55 - jaw], [41, 52 - jaw], [47, 55 - jaw], [53 + jaw, 52], [49 + jaw, 64 + jaw], [34 - jaw, 64 + jaw]], OUT); b.r(36, 61, 11, 2 + jaw, C.red[0]);
      for (const x of [23, 57]) { b.line(x, 28, x, 42 + y, C.lime[0]); b.ball(x, 44 + y, 3, 4, C.pink); }
      if (who === 'mocz') { // the bark closes over the mouth
        const gape = pose === 'gape' ? 5 : 0; b.r(29, 51, 25, 14, C.wood[1]); for (let x = 30; x < 54; x += 5) b.r(x, 51, 1, 14, C.wood[0]);
        if (gape) { b.r(31, 55, 21, 7, C.pink[1]); b.r(33, 57, 17, 3, C.cream[2]); } else b.line(31, 58, 52, 58, OUT, 2);
        for (const x of [34, 41, 48]) b.r(x, 57 - gape / 2, 2, 4 + gape, OUT); if (!gape) { b.r(29, 36, 11, 4, C.wood[0]); b.r(44, 36, 11, 4, C.wood[0]); }
      }
    }
    if (kind === 'chan') {
      const [ux, uy] = { raise: [-3, 1], cut: [7, 6], lift: [-3, -2], stomp: [0, 8] }[pose] || [0, 0];
      const axe = (x, k, a) => { // held at x, k with the handle pointing along angle a
        const c = Math.cos(a), s = Math.sin(a), p = (u, v) => [x + c * u - s * v, k + s * u + c * v]; b.line(...p(-17, 0), ...p(35, 0), C.wood[1], 4);
        const edge = p(44, 12.5); b.poly([p(39, 0), p(44, 12), p(19, 13), p(24, 0)], (q, w) => ((q - edge[0]) * -s + (w - edge[1]) * c) > -3.5 ? C.grey[2] : C.grey[1]);
      };
      if (pose === 'lift') { b.box(27, 62, 13, 15, C.leaf); b.box(24, 74, 17, 5, C.leaf); b.box(52, 54, 14, 11, C.leaf); b.box(56, 62, 18, 5, C.leaf); }
      else { const w = pose === 'stomp' ? 7 : pose === 'cut' ? 5 : 0, h = pose === 'stomp' ? 4 : 0; m = n === null ? 0 : 9, [p, q] = walk(0, 9, 4).map((v, i) => i ? v : v + m), [r, s] = walk(.5, 9, 4).map((v, i) => i ? v : v - m); b.box(27 - w + p, 62 + h - q, 13, 15 - h, C.leaf); b.box(46 + w + r, 62 + h - s, 13, 15 - h, C.leaf); b.box(24 - w + p, 74 - q, 17, 5, C.leaf); b.box(46 + w + r, 74 - s, 17, 5, C.leaf); }
      at(ux, uy, () => {
        b.ball(43, 51, 22, 18, C.leaf); b.ball(43, 55, 13, 12, C.lime);
        b.poly([[21, 58], [65, 58], [62, 71], [54, 66], [47, 73], [40, 66], [32, 72], [24, 67]], (x, k) => (x * 5 + k * 3) % 13 < 3 ? C.wood[0] : C.gold[1]); b.r(21, 57, 44, 3, C.wood[0]); b.ball(43, 58, 4, 4, C.cream); b.r(41, 57, 1, 2, OUT); b.r(44, 57, 1, 2, OUT);
        if (!pose) { b.line(24, 43, 11, 54 + y, C.leaf[1], 9); b.line(62, 43, 73, 51 - y, C.leaf[0], 9); b.ball(11, 57 + y, 6, 5, C.leaf); axe(74, 53 - y, -Math.PI / 2); b.ball(74, 53 - y, 6, 5, C.leaf); }
        if (pose === 'raise') { b.line(24, 43, 9, 34, C.leaf[1], 9); b.ball(8, 31, 6, 5, C.leaf); axe(74, 4, -2.5); b.line(62, 42, 74, 24, C.leaf[0], 9); b.line(74, 24, 74, 8, C.leaf[0], 8); b.ball(74, 4, 6, 5, C.leaf); }
        if (pose === 'cut') { b.line(24, 43, 8, 38, C.leaf[1], 9); b.ball(6, 37, 6, 5, C.leaf); axe(78, 50, .22); b.line(62, 43, 78, 50, C.leaf[0], 9); b.ball(79, 51, 6, 5, C.leaf); }
        if (pose === 'lift') { b.line(24, 43, 8, 26, C.leaf[1], 9); b.ball(7, 21, 6, 5, C.leaf); axe(78, 20, -1.25); b.line(62, 43, 76, 24, C.leaf[0], 9); b.ball(78, 20, 6, 5, C.leaf); }
        if (pose === 'stomp') { b.line(24, 43, 5, 52, C.leaf[1], 9); b.ball(2, 55, 6, 5, C.leaf); axe(82, 48, -.9); b.line(62, 43, 80, 48, C.leaf[0], 9); b.ball(82, 48, 6, 5, C.leaf); }
      });
      at(ux * 1.5 | 0, uy, () => {
        b.ball(43, 25, 18, 15, C.leaf); b.poly([[27, 17], [19, 2], [35, 12]], C.cream[1]); b.poly([[59, 17], [67, 2], [51, 12]], C.cream[0]);
        b.poly([[28, 13], [34, 5], [38, 10], [43, 2], [48, 10], [53, 5], [58, 13]], C.red[1]);
        b.ball(35, 23, 5, 4.5, C.gold); b.ball(51, 23, 5, 4.5, C.gold); b.r(35, 22, 2, 4, OUT); b.r(50, 22, 2, 4, OUT); b.line(28, 16, 39, 20, OUT, 3); b.line(58, 16, 47, 20, OUT, 3);
        const roar = pose === 'raise' || pose === 'lift' ? 3 : 0; b.ball(43, 28, 4, 3, C.lime); b.r(30, 32, 27, 6 + roar, OUT); b.r(33, 36, 21, 2 + roar, C.red[1]);
        b.poly([[32, 38], [35, 26], [38, 38]], C.cream[2]); b.poly([[49, 38], [52, 26], [55, 38]], C.cream[2]);
      });
    }
    b.g.restore();
  }));

  // ---------- items (24 x 24) ----------
  const item = id => memo('i' + id, () => sprite(24, 24, b => {
    if (id === 'buala') { b.poly([[6, 2], [18, 2], [19, 20], [12, 23], [5, 20]], (x, y) => x > 16 ? C.plum[0] : x < 8 ? C.plum[2] : C.plum[1]); b.r(8, 4, 8, 1, C.gold[2]); b.r(11, 6, 2, 11, C.gold[2]); b.r(8, 9, 8, 1, C.gold[2]); b.r(8, 13, 8, 1, C.gold[2]); b.p(3, 5, '#fff'); b.p(21, 9, '#fff'); b.p(2, 16, C.gold[2]); }
    if (id === 'qua') { b.box(3, 9, 18, 13, C.red); b.box(2, 6, 20, 5, C.red); b.r(10, 6, 4, 16, C.gold[1]); b.r(10, 6, 1, 16, C.gold[2]); b.r(3, 14, 18, 2, C.gold[1]); b.ball(8, 4, 3.5, 2.6, C.gold); b.ball(16, 4, 3.5, 2.6, C.gold); b.r(11, 3, 2, 3, C.gold[0]); }
    if (id === 'sao5') { const q = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? 4.6 : 11; q.push([12 + Math.cos(a) * R, 12.5 + Math.sin(a) * R]); } b.poly(q, (x, y) => x + y > 27 ? C.gold[1] : C.gold[2]); b.r(11, 9, 2, 3, '#fff'); }
    if (id === 'banhmi') { b.poly([[2, 14], [7, 7], [17, 4], [22, 8], [19, 14], [8, 19], [3, 18]], (x, y) => x + y * 2 > 40 ? C.brass[0] : x + y * 2 < 29 ? C.brass[2] : C.brass[1]); b.line(5, 16, 20, 9, C.leaf[2], 2); b.line(6, 17, 20, 11, C.red[1]); for (const x of [8, 12, 16]) b.line(x, 12 - x / 4, x + 2, 9 - x / 5 + 2, C.cream[1]); }
    if (id === 'dua') { b.ball(12, 14, 9, 8, C.lime); b.e(12, 8, 5, 2.4, C.cream[1]); b.e(12, 8, 3, 1.2, '#b8e8e0'); b.line(13, 8, 17, 1, C.pink[1], 2); }
    if (id === 'caphe') { b.poly([[5, 6], [19, 6], [17, 22], [7, 22]], (x, y) => y < 10 ? '#d8ecec' : y < 17 ? (x < 9 ? '#8c5a43' : '#5b3831') : '#f3e6c6'); b.box(8, 8, 4, 4, C.ghost); b.box(13, 10, 4, 4, C.ghost); b.box(5, 3, 14, 3, C.grey); b.line(15, 3, 17, 0, C.red[1], 2); }
    if (id === 'mam') { b.ball(12, 12, 10, 10, C.brass); b.ball(12, 12, 7, 7, [C.brass[2], C.brass[1], C.brass[0]]); b.ball(12, 12, 3, 3, C.brass); for (let i = 0; i < 8; i++) b.p(12 + Math.cos(i * .785) * 8, 12 + Math.sin(i * .785) * 8, C.brass[2]); }
    if (id === 'keo') { b.line(12, 12, 12, 22, C.brass[1], 2); b.ball(12, 9, 8, 8, C.pink); for (let i = 0; i < 28; i++) b.p(12 + Math.cos(i * .5) * i * .25, 9 + Math.sin(i * .5) * i * .25, '#fff'); }
    if (id === 'no') { b.ball(12, 14, 8.5, 8, C.wood); for (let i = 0; i < 9; i++) b.p(6 + (i * 5) % 12, 9 + (i * 7) % 11, C.wood[2]); b.r(8, 13, 2, 2, OUT); b.r(14, 13, 2, 2, OUT); b.r(11, 16, 2, 2, OUT); b.line(12, 6, 15, 2, C.cream[1]); b.r(15, 0, 3, 3, C.gold[2]); }
    if (id === 'choi') { b.line(20, 2, 11, 12, C.bamboo[1], 2); b.poly([[12, 9], [15, 13], [9, 22], [2, 15]], (x, y) => (x - y + 40) % 3 ? C.straw[1] : C.straw[0]); b.line(10, 10, 14, 14, C.red[1], 2); }
    if (id === 'nhang') { for (const [x, k] of [[8, 5], [12, 2], [16, 5]]) { b.line(x, k, 12 + (x - 12) / 2, 15, C.red[1]); b.p(x, k, C.gold[2]); b.p(x, k - 1, C.gold[1]); } b.box(5, 14, 14, 7, C.brass); b.r(4, 13, 16, 2, C.brass[2]); b.r(7, 21, 2, 2, C.brass[0]); b.r(15, 21, 2, 2, C.brass[0]); }
    if (id === 'gio') { b.poly([[3, 11], [21, 11], [18, 22], [6, 22]], (x, y) => (x + y) % 4 < 2 ? C.straw[1] : C.straw[0]); b.line(4, 11, 8, 4, C.wood[1], 2); b.line(8, 4, 16, 4, C.wood[1], 2); b.line(16, 4, 20, 11, C.wood[1], 2); b.ball(8, 10, 2.5, 2.5, C.lime); b.ball(12, 9, 2.5, 2.5, C.red); b.ball(16, 10, 2.5, 2.5, C.gold); }
    if (id === 'oc') { b.ball(12, 13, 9, 8, C.clay); for (let i = 0; i < 40; i++) { const a = i * .33, q = 1 + i * .17; b.p(12 + Math.cos(a) * q, 13 + Math.sin(a) * q * .9, i % 3 ? C.cream[1] : C.cream[2]); } b.poly([[3, 15], [9, 21], [16, 22], [3, 22]], C.cream[1]); b.r(3, 21, 14, 1, C.cream[0]); }
    if (id === 'tim') { b.ball(8, 9, 5.5, 5.5, C.red); b.ball(16, 9, 5.5, 5.5, C.red); b.poly([[3, 11], [21, 11], [12, 21]], (x, y) => x + y > 27 ? C.red[0] : C.red[1]); b.r(6, 6, 3, 2, '#ffd0c8'); b.r(6, 8, 1, 2, '#ffd0c8'); }
    if (id === 'xau') { b.line(3, 4, 21, 20, C.red[1], 2); for (const [x, y] of [[7, 8], [11, 11], [15, 15], [18, 18]]) { b.ball(x, y, 4, 4, C.gold); b.r(x - 1, y - 1, 2, 2, C.wood[0]); } b.r(1, 2, 3, 3, C.red[2]); }
    if (id === 'vang') { b.ball(12, 15, 9, 7.5, C.clay); b.r(4, 15, 17, 1, C.clay[0]); b.ball(12, 8, 7, 3, C.gold); b.ball(8, 6, 3, 3, C.gold); b.ball(14, 5, 3.4, 3.4, C.gold); b.r(13, 4, 2, 2, '#fff'); }
    if (id === 'bua') { b.box(6, 2, 12, 20, C.gold); b.r(8, 4, 8, 1, C.red[1]); b.r(11, 6, 2, 12, C.red[1]); b.r(8, 8, 8, 2, C.red[1]); b.r(8, 12, 3, 2, C.red[1]); b.r(13, 13, 3, 2, C.red[1]); b.r(8, 19, 8, 1, C.red[1]); }
    if (id === 'toi') { b.ball(12, 14, 8.5, 7.5, C.cream); b.poly([[8, 9], [12, 1], [16, 9]], C.cream[1]); b.line(9, 9, 8, 19, C.plum[2]); b.line(15, 9, 16, 19, C.plum[2]); b.line(12, 8, 12, 20, C.cream[0]); b.r(9, 21, 6, 1, C.wood[2]); }
    if (id === 'xu') { b.ball(12, 12, 9, 9, C.gold); b.box(9, 9, 6, 6, [C.gold[2], C.wood[0], C.gold[0]]); b.r(10, 10, 4, 4, OUT); b.r(11, 5, 2, 2, C.gold[0]); b.r(11, 17, 2, 2, C.wood[1]); b.r(5, 11, 2, 2, C.gold[0]); b.r(17, 11, 2, 2, C.wood[1]); }
  }));

  // ---------- scenery ----------
  const BULBS = [[172, 72, 9], [144, 60, 7], [115, 48, 6], [87, 36, 5], [60, 25, 3]].flatMap(([y, half, n], r) => Array.from({ length: n }, (_, i) => { const x = (i + .5) / n * 2 - 1; return [Math.round(78 + x * (half - 6)), Math.round(y - 10 + Math.cos(x * 1.5) * 7), r, (i + r) % 4]; })); // x, y on the big tree, row, colour
  const prop = id => memo('p' + id, () => {
    if (id === 'dinh') return sprite(190, 108, b => {
      b.box(12, 88, 166, 10, C.grey); b.box(6, 97, 178, 9, C.grey); b.box(78, 90, 34, 16, C.grey); for (let y = 93; y < 105; y += 4) b.r(79, y, 32, 1, C.grey[0]);
      b.r(20, 52, 150, 37, '#4a2430'); for (let x = 24; x < 168; x += 8) b.r(x, 58, 5, 28, '#6b3438');
      b.r(78, 56, 34, 33, '#ffcf70'); b.r(82, 60, 26, 29, '#ffe9a8'); b.box(88, 74, 14, 15, C.red); b.ball(95, 69, 4, 4, C.gold);
      for (const x of [22, 46, 72, 113, 138, 162]) { b.box(x, 50, 6, 39, C.red); b.box(x - 1, 86, 8, 4, C.grey); }
      for (let x = 2; x < 188; x++) {
        const d = Math.abs(x - 95) / 93, top = 12 + Math.max(0, d - .62) * 95 - d * d * 3, bot = 53 - d ** 5 * 21;
        for (let y = Math.round(top); y < bot; y++) { const s = (y - Math.round(-(d ** 5) * 21) + 60) % 5; b.p(x, y, s === 0 ? '#7c2f3d' : x % 4 === 0 ? '#93404a' : y - top < 14 ? '#cf6a5c' : '#b34f50'); }
        b.r(x, bot - 2, 1, 2, C.gold[0]);
      }
      b.box(38, 9, 115, 5, C.clay); for (const s of [-1, 1]) { b.line(95 + s * 57, 9, 95 + s * 66, 2, C.gold[1], 3); b.line(95 + s * 12, 8, 95 + s * 24, 3, C.leaf[2], 3); b.line(95 + s * 24, 3, 95 + s * 34, 7, C.leaf[2], 3); }
      b.ball(95, 6, 5, 5, C.gold);
    });
    // winter scenery for the Christmas event; 'cay0' to 'cay5' is the big tree with that many rows of lights on
    if (id === 'thong') return frost(sprite(50, 74, b => {
      b.box(22, 58, 6, 15, C.wood); const q = rng(12);
      for (const [y1, half, tall] of [[64, 22, 24], [47, 17, 22], [31, 12, 28]]) b.poly([[25, y1 - tall], [25 + half, y1], [25 + half * .55, y1 - 3], [25 + half * .2, y1 + 1], [25 - half * .25, y1 - 3], [25 - half * .6, y1 + 1], [25 - half, y1 - 1]], (x, y) => x > 25 + half * .35 ? C.leaf[0] : (x * 3 + y * 5) % 11 === 0 ? C.leaf[2] : C.leaf[1]);
      for (let i = 0; i < 16; i++) { const y = 14 + q() * 46, w = (y - 6) * .32; b.r(25 + (q() - .5) * 2 * w - 2, y, 3 + q() * 4, 2, '#eef7fd'); }
    }), 'thong');
    if (id.startsWith('cay')) return sprite(156, 196, b => {
      const lit = +id[3], q = rng(33), rows = [[172, 72, 48], [144, 60, 48], [115, 48, 46], [87, 36, 44], [60, 25, 44]];
      b.box(70, 168, 16, 22, C.wood); b.ball(78, 190, 34, 5, ['#b9d3e8', '#e3eff8', '#ffffff']);
      for (const [y1, half, tall] of rows) {
        const edge = [[78, y1 - tall], [78 + half, y1]]; for (let i = 1; i < 8; i++) edge.push([78 + half - half * 2 * i / 8, y1 + (i % 2 ? -5 : 2)]); edge.push([78 - half, y1]);
        b.poly(edge, (x, y) => x > 78 + half * .4 * (1 - (y1 - y) / tall) ? C.leaf[0] : (x * 3 + y * 7) % 13 < 2 ? C.leaf[2] : (x + y * 3) % 17 === 0 ? C.leaf[0] : C.leaf[1]); b.poly([[78 - half * .7, y1 - 3], [78 + half * .8, y1 - 4], [78 + half * .5, y1 + 1], [78 - half * .5, y1 + 1]], 'rgba(16,33,43,.28)');
        for (let i = 0; i < half / 3; i++) { const y = y1 - 6 - q() * (tall - 14), w = half * (1 - (y1 - y) / tall) * .85; b.r(78 + (q() - .5) * 2 * w - 3, y, 4 + q() * 7, 2, '#eef7fd'); }
      }
      rows.forEach(([y1, half, tall], r) => { const on = r < lit; for (let x = -half + 6; x < half - 4; x++) b.p(78 + x, y1 - 12 + Math.cos(x / half * 1.5) * 7, on ? C.gold[2] : C.leaf[0]); });
      for (const [x, y, r, c] of BULBS) b.ball(x, y, 2.6, 2.6, r < lit ? [C.red, C.gold, C.ghost, C.pink][c] : C.ink);
      const s = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? 5 : 12; s.push([78 + Math.cos(a) * R, 14 + Math.sin(a) * R]); } b.poly(s, (x, y) => lit < 5 ? x + y > 92 ? C.grey[0] : C.grey[1] : x + y > 94 ? C.gold[1] : C.gold[2]);
      for (let i = 0; i < lit * 3; i++) { const x = [48, 104, 62, 94, 34, 118, 76, 54, 100, 26, 126, 68, 88, 42, 112][i], y = 180 + i % 3 * 4, c = [C.red, C.teal, C.gold, C.pink, C.plum][i % 5]; b.box(x - 6, y - 4, 12, 10, c); b.r(x - 1, y - 4, 2, 10, C.cream[2]); b.r(x - 3, y - 6, 6, 2, C.cream[2]); }
    });
    if (id === 'nguoituyet') return sprite(34, 44, b => { const w = ['#b4cde2', '#eaf3fa', '#ffffff']; b.ball(17, 34, 12, 9.5, w); b.ball(17, 22, 9, 8, w); b.ball(17, 12, 7.5, 7, w); b.line(9, 22, 2, 17, C.wood[1], 2); b.line(25, 22, 32, 16, C.wood[0], 2); b.poly([[17, 0], [30, 8], [4, 8]], (x, y) => y % 3 === 0 ? C.straw[0] : x > 21 ? C.straw[0] : C.straw[1]); b.r(10, 17, 15, 3, C.red[1]); b.r(21, 19, 3, 6, C.red[0]); b.r(13, 10, 2, 2, OUT); b.r(20, 10, 2, 2, OUT); b.poly([[17, 12], [25, 13], [17, 15]], C.gold[1]); for (const y of [24, 29, 34]) b.r(16, y, 2, 2, OUT); });
    if (id === 'keogay') return sprite(20, 40, b => { const c = (x, y) => (x + y) % 8 < 4 ? C.red[1] : C.cream[2]; for (let y = 10; y < 38; y++) for (let x = 4; x < 8; x++) b.p(x, y, c(x, y)); for (let i = 0; i <= 40; i++) { const a = Math.PI + i / 40 * Math.PI; for (let r = 4; r < 8; r += .5) { const x = 10 + Math.cos(a) * (r - .5), y = 10 + Math.sin(a) * r; b.p(x, y, c(Math.round(x), Math.round(y))); } } for (let y = 10; y < 15; y++) for (let x = 13; x < 17; x++) b.p(x, y, c(x, y)); b.r(2, 20, 8, 3, C.leaf[1]); b.r(5, 19, 2, 5, C.gold[2]); });
    if (id === 'hopto') return sprite(44, 38, b => { const gift = (x, y, w, h, c, r) => { b.box(x, y, w, h, c); b.r(x + w / 2 - 1.5, y, 3, h, r); b.r(x, y + h * .45, w, 2, r); b.ball(x + w / 2 - 3, y - 1, 2.5, 2, [r, r, C.cream[2]]); b.ball(x + w / 2 + 3, y - 1, 2.5, 2, [r, r, C.cream[2]]); }; gift(12, 5, 17, 15, C.teal, C.gold[1]); gift(3, 19, 19, 17, C.red, C.gold[2]); gift(23, 17, 18, 19, C.plum, C.pink[2]); });
    if (id === 'dsao') return sprite(24, 28, b => { b.r(11, 0, 2, 4, C.wood[2]); const s = R0 => { const q = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, R = i % 2 ? R0 * .45 : R0; q.push([12 + Math.cos(a) * R, 14 + Math.sin(a) * R]); } return q; }; b.poly(s(11), (x, y) => x + y > 29 ? C.red[0] : x + y < 20 ? C.red[2] : C.red[1]); b.poly(s(6), C.gold[2]); b.r(11, 13, 2, 2, '#fff'); b.r(8, 23, 1, 5, C.pink[1]); b.r(15, 23, 1, 5, C.pink[1]); }); // the star lantern children carry
    if (id === 'chuoi') return sprite(56, 58, b => {
      b.box(25, 26, 7, 30, C.lime); for (let y = 30; y < 55; y += 6) b.r(25, y, 7, 1, C.lime[0]);
      for (const [x, y, c] of [[6, 38, 0], [50, 38, 0], [2, 20, 1], [54, 21, 1], [14, 5, 1], [42, 5, 1]]) for (let i = 0; i <= 26; i++) { const t = i / 26, px = 28 + (x - 28) * t, py = 26 + (y - 26) * t - Math.sin(t * 3.1) * 7, w = Math.sin(t * 2.9 + .15) * 5; b.r(px - 1, py - w, 2, w * 2, c ? (i % 7 === 0 ? C.leaf[1] : C.leaf[2]) : C.leaf[1]); b.p(px, py, C.lime[2]); }
      b.ball(34, 34, 4, 5, C.gold); b.ball(34, 41, 2.5, 3.5, C.plum);
    });
    if (id === 'tre') return sprite(46, 66, b => {
      for (const [x, t] of [[10, 5], [18, -3], [25, 2], [33, 5]]) { for (let y = 8; y < 64; y++) b.r(x + t * (1 - y / 64), y, 3, 1, y % 9 === 0 ? C.bamboo[0] : C.bamboo[1]); }
      const q = rng(9); for (let i = 0; i < 34; i++) { const x = 5 + q() * 34, y = 3 + q() * 34; b.line(x, y, x + (q() > .5 ? 6 : -6), y + 4, [C.leaf[1], C.leaf[2], C.lime[0]][i % 3], 2); }
    });
    if (id === 'da') return sprite(104, 104, b => {
      b.poly([[40, 40], [64, 40], [64, 78], [80, 100], [24, 100], [40, 78]], (x, y) => x % 6 === 0 ? C.wood[0] : x > 58 ? C.wood[0] : C.wood[1]);
      for (const x of [28, 34, 70, 77]) b.line(x, 45, x + 1, 97, C.wood[2], 2);
      for (const [x, y, r] of [[24, 40, 21], [80, 40, 21], [52, 45, 26], [36, 22, 20], [68, 22, 20], [52, 16, 17]]) b.ball(x, y, r, r * .72, C.leaf);
      const q = rng(5); for (let i = 0; i < 60; i++) { const x = 10 + q() * 80, y = 6 + q() * 46; b.r(x, y, 4, 2, i % 3 ? C.leaf[2] : C.leaf[0]); }
      b.r(40, 72, 24, 4, C.red[1]);
    });
    if (id === 'rom') return sprite(42, 40, b => { b.ball(21, 20, 18, 17, C.straw); b.r(3, 22, 36, 15, C.straw[1]); b.r(32, 22, 7, 15, C.straw[0]); const q = rng(4); for (let i = 0; i < 46; i++) { const x = 6 + q() * 28, y = 9 + q() * 24; b.line(x, y, x + 2, y + 4, i % 2 ? C.straw[0] : C.straw[2]); } b.box(20, 1, 3, 8, C.wood); });
    if (id === 'lu') return sprite(22, 24, b => { b.ball(11, 14, 9, 9, C.clay); b.box(5, 3, 12, 4, C.clay); b.e(11, 4, 4, 1, '#26565e'); b.r(3, 13, 16, 1, C.clay[0]); });
    if (id === 'trong') return sprite(32, 34, b => { b.line(6, 32, 11, 22, C.wood[1], 3); b.line(26, 32, 21, 22, C.wood[0], 3); b.ball(16, 15, 14, 12, C.red); b.ball(14, 15, 10, 10, C.brass); b.ball(14, 15, 8, 8, C.cream); b.ball(14, 15, 3, 3, C.red); });
    if (id === 'sap') return sprite(62, 54, b => { for (const x of [6, 53]) b.box(x, 14, 3, 38, C.wood); b.box(5, 32, 52, 16, C.wood); b.r(6, 38, 50, 1, C.wood[0]); [C.lime, C.gold, C.red, C.pink, C.lime, C.gold, C.red].forEach((c, i) => b.ball(11 + i * 6.6, 31 + i % 2, 3.6, 3.6, c)); for (let x = 2; x < 60; x++) { const k = (x >> 3) % 2; b.r(x, 5, 1, 12 + (x % 8 > 1 && x % 8 < 6 ? 3 : 1), k ? C.cream[1] : C.red[1]); b.p(x, 5, k ? C.cream[2] : C.red[2]); } b.r(4, 2, 54, 4, C.wood[1]); });
    if (id === 'tiem' || id === 'tiemd') return sprite(132, 104, b => { // the shop: open with its lights on, or shuttered for the night
      const open = id === 'tiem', wall = open ? C.wood : ['#46303a', '#6b4540', '#8a5d4c'];
      b.box(4, 97, 124, 7, C.grey); b.box(9, 44, 114, 54, wall); for (let y = 50; y < 96; y += 6) b.r(10, y, 112, 1, wall[0]);
      for (const x of [15, 88]) {
        b.box(x, 58, 30, 25, C.wood); b.r(x + 2, 60, 26, 21, open ? '#ffcf70' : '#2c2a3c'); if (!open) { for (let k = 61; k < 81; k += 4) b.r(x + 2, k, 26, 2, wall[0]); continue; }
        b.r(x + 4, 62, 22, 17, '#ffe9a8'); b.r(x + 2, 76, 26, 5, C.wood[0]); (x < 50 ? [C.lime, C.red, C.gold, C.pink] : [C.clay, C.brass, C.clay, C.teal]).forEach((c, i) => b.ball(x + 6 + i * 6, 74, 3, 4, c));
      }
      b.box(51, 54, 31, 44, C.wood); if (open) { b.r(54, 57, 25, 41, '#ffcf70'); b.r(58, 61, 17, 37, '#ffe9a8'); b.r(54, 57, 25, 6, C.red[1]); for (const x of [56, 62, 68, 74]) b.r(x, 57, 3, 11, C.red[2]); } else { b.r(54, 57, 25, 41, '#4a2430'); b.r(66, 57, 1, 41, OUT); b.box(63, 76, 7, 6, C.brass); }
      for (let x = 6; x < 126; x++) { const k = (x >> 3) % 2; b.r(x, 42, 1, 10 + (x % 8 > 1 && x % 8 < 6 ? 3 : 1), k ? C.cream[open ? 1 : 0] : C.red[open ? 1 : 0]); }
      b.poly([[22, 8], [110, 8], [131, 43], [1, 43]], (x, y) => y % 6 === 0 ? '#7c2f3d' : (x + (y / 6 | 0) * 3) % 7 === 0 ? '#93404a' : y < 20 ? '#cf6a5c' : '#b34f50'); b.box(20, 5, 92, 5, C.clay);
      b.box(42, 17, 48, 21, C.wood); b.box(44, 19, 44, 17, C.cream); b.box(49, 25, 18, 4, C.teal); b.box(52, 29, 4, 5, C.wood); b.r(66, 24, 2, 6, C.teal[0]); b.ball(78, 27, 5, 5, C.gold); b.r(77, 26, 3, 3, C.wood[0]);
    });
    // the village gate, open in the middle so the way through shows behind it; 'canh' is one of its two doors
    if (id === 'cua') return sprite(116, 100, b => {
      for (const x of [6, 78]) { b.box(x, 42, 32, 55, C.clay); for (let y = 48; y < 92; y += 6) { b.r(x + 1, y, 30, 1, C.clay[0]); for (let k = x + 5 + y % 12; k < x + 31; k += 12) b.r(k, y - 5, 1, 5, C.clay[0]); } b.box(x - 3, 91, 38, 8, C.grey); b.box(x + 9, 58, 14, 26, C.red); b.r(x + 11, 60, 10, 22, C.red[0]); for (const y of [63, 70, 77]) { b.r(x + 13, y, 6, 1, C.gold[1]); b.r(x + 15, y - 2, 2, 5, C.gold[1]); } }
      b.box(6, 34, 104, 14, C.clay); for (let x = 38; x < 78; x++) { const k = 6 - Math.sqrt(Math.max(0, 1 - ((x + .5 - 58) / 20) ** 2)) * 6; b.r(x, 48, 1, 2 + k, C.cream[0]); } // the arch
      b.box(34, 34, 48, 13, C.wood); b.r(36, 36, 44, 9, C.red[1]); b.r(36, 36, 44, 1, C.red[2]); for (const x of [41, 52, 63, 72]) { b.r(x, 38, 5, 1, C.gold[2]); b.r(x + 2, 37, 1, 7, C.gold[2]); b.r(x, 41, 5, 1, C.gold[1]); }
      const roof = (cx, half, y0, tall) => { for (let x = -half; x <= half; x++) { const d = Math.abs(x) / half, up = d ** 5 * 7, top = y0 + Math.max(0, d - .55) * tall * 1.5 - up, bot = y0 + tall - up; for (let y = Math.round(top); y < bot; y++) b.p(cx + x, y, (y - Math.round(-up) + 60) % 5 === 0 ? '#7c2f3d' : (x + 200) % 4 === 0 ? '#93404a' : y - top < tall * .4 ? '#cf6a5c' : '#b34f50'); b.r(cx + x, bot - 1, 1, 2, C.gold[0]); } };
      roof(58, 56, 20, 14); b.box(36, 13, 44, 9, C.cream); for (const x of [41, 50, 59, 68]) b.r(x, 15, 6, 5, C.wood[0]); roof(58, 32, 4, 9); b.ball(58, 4, 3.5, 3.5, C.gold); for (const s of [-1, 1]) b.line(58 + s * 8, 4, 58 + s * 17, 1, C.leaf[2], 2);
    });
    // the old shrine on its mossy step, with a red door, a lantern each side and joss sticks in front
    if (id === 'mieu') return sprite(58, 62, b => {
      b.box(3, 52, 52, 9, C.grey); b.box(8, 45, 42, 9, C.grey); for (const [x, w] of [[5, 9], [25, 6], [42, 11]]) b.r(x, 52, w, 2, C.leaf[1]);
      b.box(13, 22, 32, 25, C.clay); for (let y = 27; y < 46; y += 5) b.r(14, y, 30, 1, C.clay[0]); b.box(20, 27, 18, 20, C.red); b.r(22, 29, 14, 18, '#3a1d4e'); b.r(25, 34, 8, 13, '#8a5bd0'); b.r(27, 38, 4, 9, '#e3ccff');
      const roof = (half, y0, tall) => { for (let x = -half; x <= half; x++) { const d = Math.abs(x) / half, up = d ** 5 * 6, top = y0 + Math.max(0, d - .5) * tall * 1.4 - up; for (let y = Math.round(top); y < y0 + tall - up; y++) b.p(29 + x, y, y % 4 === 0 ? '#4a2c63' : y - top < tall * .4 ? '#9a6fc0' : '#74509b'); b.r(29 + x, y0 + tall - up - 1, 1, 2, C.gold[0]); } };
      roof(27, 13, 11); roof(17, 4, 8); b.ball(29, 4, 3, 3, C.gold);
      for (const x of [9, 47]) b.ball(x, 32, 3.5, 4, C.red); b.box(24, 48, 10, 5, C.brass); for (const x of [26, 29, 32]) { b.r(x, 42, 1, 6, C.wood[2]); b.r(x, 41, 1, 1, C.gold[2]); }
    });
    if (id === 'canh') return sprite(18, 50, b => { b.r(0, 0, 18, 50, C.wood[1]); for (let x = 0; x < 18; x += 5) b.r(x, 0, 1, 50, C.wood[0]); for (const y of [10, 38]) { b.r(0, y, 18, 4, C.wood[0]); for (let x = 2; x < 18; x += 5) b.r(x, y + 1, 2, 2, C.gold[1]); } b.ball(14, 26, 2.5, 3.5, C.brass); b.r(17, 0, 1, 50, OUT); }, false);
    if (id === 'be_') return sprite(28, 26, b => { b.box(3, 5, 22, 20, C.wood); b.box(1, 3, 26, 6, C.red); b.r(2, 8, 24, 1, C.gold[1]); b.box(9, 13, 10, 8, C.gold); });
    if (id === 'quay') return sprite(90, 32, b => { b.box(3, 8, 84, 23, C.wood); for (let x = 12; x < 84; x += 10) b.r(x, 10, 1, 20, C.wood[0]); b.box(1, 4, 88, 7, C.straw); b.r(4, 17, 82, 2, C.gold[0]); });
    if (id === 'de') return sprite(38, 30, b => { b.box(9, 18, 20, 11, C.wood); b.r(10, 23, 18, 1, C.wood[0]); b.poly([[1, 7], [36, 7], [36, 12], [25, 14], [24, 19], [14, 19], [13, 14], [6, 12]], (x, y) => y < 9 ? C.grey[2] : x > 24 || y > 15 ? C.grey[0] : C.grey[1]); });
    if (id === 'lo') return sprite(46, 52, b => { b.box(29, 1, 9, 16, C.clay); b.ball(23, 32, 20, 19, C.clay); b.box(4, 34, 38, 16, C.clay); for (let y = 24; y < 49; y += 6) b.r(6, y, 34, 1, C.clay[0]); b.ball(23, 38, 10, 9, [OUT, OUT, OUT]); b.r(13, 38, 20, 10, OUT); b.poly([[14, 48], [16, 38], [20, 43], [23, 33], [27, 42], [31, 37], [32, 48]], (x, y) => y > 44 ? C.gold[2] : y > 39 ? C.gold[1] : C.red[2]); });
    if (id === 'cong') return sprite(44, 48, b => { b.box(3, 5, 4, 42, C.red); b.box(37, 5, 4, 42, C.red); b.box(1, 3, 42, 5, C.red); b.line(17, 8, 17, 14, C.cream[0]); b.line(27, 8, 27, 14, C.cream[0]); b.ball(22, 25, 13, 13, C.brass); b.ball(22, 25, 9, 9, [C.brass[2], C.brass[1], C.brass[0]]); b.ball(22, 25, 4, 4, C.gold); });
    if (id === 'bao') return sprite(34, 28, b => { b.ball(10, 18, 9, 9, C.straw); b.ball(24, 19, 9, 8, C.cream); b.r(7, 7, 6, 4, C.straw[0]); b.ball(24, 12, 6, 3, C.lime); b.ball(10, 8, 4, 2, C.gold); });
    if (id === 'thung') return sprite(24, 24, b => { b.box(2, 7, 20, 15, C.wood); b.r(2, 12, 20, 1, C.wood[0]); b.r(2, 17, 20, 1, C.wood[0]); [C.red, C.gold, C.lime, C.pink].forEach((c, i) => b.ball(5 + i * 4.6, 6 + i % 2, 3.2, 3.2, c)); });
    if (id === 'gieng') return sprite(36, 42, b => { b.box(5, 6, 3, 24, C.wood); b.box(28, 6, 3, 24, C.wood); b.poly([[18, 0], [35, 10], [1, 10]], (x, y) => y % 4 === 0 ? C.straw[0] : C.straw[1]); b.ball(18, 30, 15, 10, C.grey); b.e(18, 26, 11, 5, '#153f4c'); b.line(18, 10, 18, 24, C.cream[0]); });
    if (id === 'long') return sprite(14, 20, b => { b.r(6, 0, 2, 3, C.wood[2]); b.ball(7, 9, 6, 6, C.red); b.r(6, 4, 2, 10, C.gold[2]); b.r(4, 3, 6, 1, C.gold[1]); b.r(4, 15, 6, 1, C.gold[1]); b.r(6, 16, 2, 4, C.pink[1]); });
    if (id === 'ghe') return sprite(104, 48, b => {
      b.poly([[2, 18], [14, 25], [90, 25], [102, 16], [92, 40], [78, 46], [24, 46], [10, 40]], (x, y) => y < 28 ? C.wood[2] : y > 39 ? C.wood[0] : (y % 5 === 0 ? C.wood[0] : C.wood[1]));
      b.r(12, 32, 80, 2, C.teal[1]); b.ball(95, 25, 2.6, 2.6, C.cream); b.p(95, 25, OUT);
      b.ball(52, 17, 20, 13, C.straw); for (let x = 36; x < 70; x += 5) b.r(x, 9, 1, 14, C.straw[0]); b.r(32, 18, 40, 8, C.straw[1]); b.r(44, 17, 16, 9, '#4a2430');
      [C.red, C.gold, C.lime, C.gold, C.red].forEach((c, i) => b.ball(16 + i * 4, 23 - i % 2 * 3, 3, 3, c)); [C.lime, C.lime, C.pink].forEach((c, i) => b.ball(78 + i * 5, 23, 3.4, 3.4, c));
    });
    if (id === 'tram') return sprite(48, 92, b => {
      for (let y = 26; y < 90; y++) { const w = 6 + Math.max(0, y - 78) / 2; b.r(24 - w / 2 + Math.sin(y / 11) * 2, y, w, 1, y % 7 < 2 ? C.cream[0] : C.cream[1]); b.r(24 + w / 2 - 2 + Math.sin(y / 11) * 2, y, 2, 1, C.grey[1]); }
      for (const [x, y, r] of [[14, 24, 13], [34, 25, 13], [24, 13, 16]]) b.ball(x, y, r, r * .75, C.teal); const q = rng(8); for (let i = 0; i < 26; i++) b.r(8 + q() * 30, 5 + q() * 26, 3, 1, i % 3 ? C.teal[2] : C.cream[2]);
    });
    if (id === 'choi') return sprite(78, 74, b => {
      for (const x of [12, 34, 60]) b.box(x, 48, 4, 24, C.wood); b.box(6, 46, 66, 6, C.wood); b.box(13, 24, 52, 23, C.wood); for (let x = 18; x < 64; x += 5) b.r(x, 25, 1, 21, C.wood[0]);
      b.r(32, 29, 14, 18, '#ffcf70'); b.r(35, 32, 8, 15, '#ffe9a8');
      b.poly([[39, 0], [77, 28], [70, 31], [8, 31], [1, 28]], (x, y) => y % 6 === 0 ? C.straw[0] : (x + y) % 5 === 0 ? C.straw[2] : x > 50 ? C.straw[0] : C.straw[1]);
    });
    if (id === 'sen') return sprite(26, 18, b => { b.ball(9, 13, 8, 4, C.lime); b.ball(20, 12, 5, 3, C.leaf); b.poly([[12, 11], [7, 4], [11, 5], [13, 1], [15, 5], [19, 4], [15, 11]], (x) => x > 14 ? C.pink[0] : x < 11 ? C.pink[2] : C.pink[1]); });
    if (id === 'rao') return sprite(40, 20, b => { for (let x = 2; x < 38; x += 6) b.box(x, 2, 3, 16, C.bamboo); b.box(1, 6, 38, 2, C.bamboo); b.box(1, 12, 38, 2, C.bamboo); });
  });

  // ---------- winter dress: snow lying on anything, and a red hat for anyone ----------
  // the same picture with snow on every edge that faces the sky
  const frost = (c, key) => memo('frost' + key, () => {
    const w = c.width, h = c.height, s = canvas(w, h), g = s.getContext('2d'), a = c.getContext('2d').getImageData(0, 0, w, h).data, on = (x, y) => y >= 0 && x >= 0 && x < w && a[(y * w + x) * 4 + 3] > 200, q = rng(w * 31 + h), wide = Math.min(4, 1 + h / 26);
    g.drawImage(c, 0, 0); let deep = wide;
    for (let x = 0; x < w; x++) { deep = Math.max(1, Math.min(wide + 1, deep + (q() - .5) * 2)); for (let y = 0, air = 99; y < h - 3; y++) { if (!on(x, y)) { air++; continue; } if (air > 6 && on(x, y + 2)) { const d = Math.round(deep), e = +(on(x - 1, y - 1) || on(x + 1, y - 1)); for (let i = 1; i <= d + e && on(x, y + i + 1); i++) { g.fillStyle = i === d + e ? '#b9d3e8' : '#f4fbff'; g.fillRect(x, y + i, 1, 1); } } air = 0; } }
    return s;
  });
  const redHat = () => memo('redhat', () => sprite(20, 15, b => { b.poly([[3, 11], [6, 4], [11, 1], [17, 4], [18, 8], [15, 7], [16, 11]], (x, y) => x > 13 ? C.red[0] : x < 7 ? C.red[2] : C.red[1]); b.ball(17.5, 9, 2, 2, C.cream); b.box(1, 10, 16, 4, ['#cfdde6', '#f4fbff', '#ffffff']); }));
  // the hat sits on the highest point of the head, wherever that is in this frame; the picture grows at the top and keeps its feet
  const HATS = new WeakMap(), hatted = c => {
    let s = HATS.get(c); if (s) return s; const w = c.width, h = c.height, a = c.getContext('2d').getImageData(0, 0, w, h).data, up = 9, at = y => { let l = w, r = -1; for (let x = 0; x < w; x++) if (a[(y * w + x) * 4 + 3] > 200) { l = Math.min(l, x); r = x; } return r < 0 ? null : [l, r]; };
    let top = 0; while (top < h - 5 && !at(top)) top++; const [l, r] = at(top + 3) || [0, w]; s = canvas(w, h + up); const g = s.getContext('2d'); g.drawImage(c, 0, up); g.drawImage(redHat(), Math.round((l + r) / 2) - 9, top + up - 9); HATS.set(c, s); return s;
  };

  // inside of the shop, 496 x 288: plank walls 66 high, brick floor, the way out at the bottom
  const shopRoom = () => memo('shopRoom', () => sprite(496, 288, b => {
    const q = rng(51); b.r(0, 0, 496, 288, C.wood[0]); b.r(6, 0, 484, 66, C.wood[1]);
    for (let x = 6; x < 490; x += 14) { b.r(x, 0, 1, 66, C.wood[0]); b.r(x + 1, 0, 1, 66, '#a06d4e'); for (let i = 0; i < 3; i++) b.r(x + 3 + q() * 8, q() * 60, 1, 5, C.wood[0]); }
    b.r(6, 0, 484, 6, C.wood[0]); b.r(6, 60, 484, 6, C.wood[0]); b.r(6, 60, 484, 1, C.wood[2]);
    for (let y = 66; y < 282; y++) for (let x = 6; x < 490; x++) { const row = y / 8 | 0, sx = x + row % 2 * 8, k = ((sx / 16 | 0) * 7 + row * 13) % 11; b.p(x, y, y % 8 === 0 || sx % 16 === 0 ? '#8d5a48' : k === 0 ? '#c98863' : k === 5 ? '#a8694f' : '#b87556'); }
    for (let i = 0; i < 12; i++) { g_(b, 66 + i, .32 * (1 - i / 12)); }
    b.box(272, 16, 212, 38, C.straw); b.r(274, 18, 208, 34, '#7a4d3c'); for (let y = 22; y < 52; y += 6) b.r(274, y, 208, 1, C.wood[0]); // board the guns hang on
    b.box(20, 12, 142, 30, C.red); b.r(23, 15, 136, 24, C.red[0]); for (let i = 0; i < 4; i++) { b.r(39 + i * 34, 18, 6, 18, C.gold[1]); b.r(41 + i * 34, 20, 2, 14, C.red[1]); }
    b.box(184, 14, 76, 5, C.straw); b.box(184, 34, 76, 5, C.straw); for (let i = 0; i < 8; i++) { b.ball(190 + i * 9, 9, 3.5, 4, [C.clay, C.teal, C.lime, C.gold][i % 4]); b.ball(190 + i * 9, 29, 3.5, 4, [C.gold, C.clay, C.red, C.teal][i % 4]); }
    b.box(292, 142, 116, 84, C.red); b.r(296, 146, 108, 76, C.red[0]); for (let x = 300; x < 400; x += 12) { b.r(x, 149, 6, 2, C.gold[1]); b.r(x, 217, 6, 2, C.gold[1]); } b.ball(350, 184, 22, 16, C.gold); b.ball(350, 184, 18, 12, C.red); // rug
    b.r(20, 160, 246, 58, 'rgba(27,33,48,.28)'); // soot around the forge
    b.r(298, 280, 44, 8, '#ffcf70'); b.r(302, 262, 36, 18, C.leaf[0]); b.r(304, 264, 32, 14, C.leaf[1]); for (let x = 306; x < 334; x += 4) b.r(x, 266, 2, 10, C.leaf[2]);
    for (const x of [6, 484]) b.r(x, 0, 6, 288, C.wood[0]);
  }, false));
  const g_ = (b, y, a) => b.r(6, y, 484, 1, `rgba(16,20,34,${a})`);

  // ---------- maps (480 x 270) ----------
  const W = 480, H = 270;
  const put = (g, c, x, y, sh = .42, dx = c.width * .1) => { // x, y is the point where it touches the ground
    if (sh) { g.save(); g.fillStyle = 'rgba(8,26,38,.38)'; g.beginPath(); g.ellipse(x + Math.min(dx, 8), y - 1, c.width * sh, Math.min(8, Math.max(3, c.width * .11)), 0, 0, 7); g.fill(); g.restore(); }
    g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height));
  };
  const glow = (g, x, y, r, c = '255,190,90', a = .42) => { g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
  const PROPS = {
    dinh: [['dinh', 240, 104], ['da', 62, 128], ['tre', 402, 72], ['tre', 438, 80], ['tre', 466, 98], ['chuoi', 420, 122], ['rom', 408, 188], ['rom', 446, 204], ['gieng', 122, 152], ['lu', 158, 120], ['lu', 176, 124], ['lu', 318, 121], ['trong', 350, 130], ['thung', 304, 170], ['thung', 326, 178], ['rao', 330, 246], ['rao', 370, 246], ['rao', 410, 246], ['chuoi', 462, 262], ['chuoi', 18, 176], ['lu', 196, 232]],
    cho: [['ghe', 76, 66], ['ghe', 410, 62], ['ghe', 60, 214], ['ghe', 424, 236], ['thung', 172, 92], ['thung', 194, 98], ['thung', 300, 88], ['lu', 322, 92], ['thung', 162, 196], ['lu', 186, 202], ['thung', 316, 190], ['choi', 240, 66], ['thung', 256, 226]],
    tram: [['tram', 30, 96], ['tram', 76, 72], ['tram', 118, 98], ['tram', 352, 80], ['tram', 398, 104], ['tram', 446, 84], ['choi', 232, 98], ['tram', 40, 226], ['tram', 88, 252], ['tram', 404, 232], ['tram', 456, 256], ['rom', 320, 186], ['lu', 178, 130], ['lu', 292, 126], ['thung', 168, 214]]
  };
  const LAMPS = { dinh: [[132, 98], [184, 92], [296, 92], [348, 98]], cho: [[146, 76], [336, 76], [146, 176], [336, 176]], tram: [[196, 100], [268, 100], [340, 160]] };
  function ground(id) {
    const c = canvas(W, H), g = c.getContext('2d'), b = brush(g), q = rng(77), pick = a => a[Math.floor(q() * a.length)];
    const water = (test, base, hi) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (test(x, y)) b.p(x, y, base); for (let i = 0; i < 420; i++) { const x = q() * W | 0, y = q() * H | 0, w = 3 + q() * 9 | 0; if (test(x, y) && test(x + w, y)) b.r(x, y, w, 1, hi); } };
    const planks = (x, y, w, h) => { b.r(x + 3, y + h, w - 2, 5, '#123b4b'); b.r(x, y, w, h, '#96664d'); for (let k = x; k < x + w; k += 7) { b.r(k, y, 1, h, '#5b3831'); if (q() > .4) b.r(k + 2, y + q() * h, 3, 1, '#b98157'); } b.r(x, y, w, 1, '#c99a6c'); b.r(x, y + h - 2, w, 2, '#5b3831'); };
    if (id === 'dinh') {
      b.r(0, 0, W, H, '#3f8a63'); for (let i = 0; i < 1500; i++) { const x = q() * W, y = q() * H; b.r(x, y, pick([1, 2, 3]), 1, pick(['#357a5a', '#4e9a69', '#357a5a', '#6bb072'])); }
      for (let y = 96; y < 222; y++) for (let x = 100; x < 392; x++) { // brick yard with ragged edge
        const edge = 5 + 4 * Math.sin(y / 7) + 3 * Math.sin(x / 9); if (x < 104 + edge || x > 388 - edge || y > 216 - edge) continue;
        const row = Math.floor(y / 6), bx = (x + (row % 2) * 6) % 12, k = (Math.floor((x + (row % 2) * 6) / 12) * 7 + row * 13) % 9;
        b.p(x, y, y % 6 === 0 || bx === 0 ? '#a0674f' : k === 0 ? '#d79a70' : k === 4 ? '#b87556' : '#c98863');
      }
      const pond = (x, y) => ((x - 74) / 84) ** 2 + ((y - 238) / 38) ** 2 < 1; for (let y = 190; y < H; y++) for (let x = 0; x < 175; x++) if (((x - 74) / 90) ** 2 + ((y - 238) / 44) ** 2 < 1) b.p(x, y, '#2a6a55');
      water(pond, '#2b7c96', '#5fb6bd'); for (const [x, y] of [[40, 226], [70, 250], [104, 230], [24, 252]]) put(g, prop('sen'), x, y, 0);
      for (let i = 0; i < 22; i++) { const x = q() * W, y = 130 + q() * 135; if ((x > 105 && x < 390 && y < 222) || pond(x, y)) continue; b.r(x, y, 2, 2, pick(['#ffa3b5', '#fbe3a0', '#fffaea'])); }
    }
    if (id === 'cho') {
      water(() => true, '#287890', '#58b0ba');
      planks(130, 74, 220, 56); planks(130, 172, 220, 56); planks(214, 130, 52, 42); planks(0, 122, 130, 22); planks(350, 122, 130, 22); planks(130, 122, 20, 52); planks(330, 122, 20, 52); planks(225, 228, 30, 42);
      for (const [x, y] of [[176, 152], [300, 154], [20, 100], [452, 104], [110, 250], [380, 172]]) put(g, prop('sen'), x, y, 0);
    }
    if (id === 'tram') {
      const land = (x, y) => ((x - 236) / 122) ** 2 + ((y - 156) / 74) ** 2 < 1 + .08 * Math.sin(x / 13) || (Math.abs(y - 164 - 6 * Math.sin(x / 30)) < 15) || (Math.abs(x - 236 - 7 * Math.sin(y / 20)) < 20 && y > 150);
      water(() => true, '#7ba83f', '#a9cf55'); for (let i = 0; i < 40; i++) b.e(q() * W, q() * H, 6 + q() * 16, 2 + q() * 4, '#2a6673');
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (land(x, y)) b.p(x, y, land(x, y + 4) ? '#8f6b56' : '#5b4240');
      for (let i = 0; i < 700; i++) { const x = q() * W, y = q() * H; if (land(x, y) && land(x, y + 6)) b.r(x, y, 3, 1, pick(['#a37d62', '#7c5a4b', '#5f8a4c'])); }
      for (const [x, y] of [[138, 60], [300, 40], [120, 210], [366, 214], [420, 146]]) put(g, prop('sen'), x, y, 0);
    }
    return c;
  }
  // people: extra sprites sorted with the scenery, as [canvas, x, y]
  function drawMap(g, id, people = []) {
    g.drawImage(memo('ground' + id, () => ground(id)), 0, 0);
    [...PROPS[id].map(([p, x, y]) => [prop(p), x, y]), ...people].sort((a, b) => a[2] - b[2]).forEach(a => put(g, ...a));
    g.fillStyle = 'rgba(24,38,92,.2)'; g.fillRect(0, 0, W, H);
    for (const [x, y] of LAMPS[id]) { g.drawImage(prop('long'), x - 7, y - 20); glow(g, x, y - 8, 46); }
    if (id !== 'cho') glow(g, id === 'dinh' ? 240 : 232, 90, 62);
  }
  const map = id => memo('m' + id, () => { const c = canvas(W, H); drawMap(c.getContext('2d'), id); return c; });

  // hero holding a gun, facing right (62 x 40)
  const armed = (id, gid, f = 0) => memo('a' + id + gid + f % 4, () => sprite(62, 40, b => {
    b.g.drawImage(hero(id, f), 0, 1); b.g.drawImage(gun(gid), 14, 15 + f % 2);
    const c = id === 'tu' ? C.tan : C.skin; b.ball(27, 32 + f % 2, 2.5, 2.5, c); b.ball(39, 31 + f % 2, 2.5, 2.5, c);
  }, false));

  const FONT = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111', '001001010100100', '000010111010000', '000000111000000', '000101010101000'];
  const num = (g, s, x, y, k = 2, c = '#fffaea') => { for (const ch of String(s)) { const m = FONT['/+-x'.includes(ch) ? 10 + '/+-x'.indexOf(ch) : +ch]; for (let i = 0; i < 15; i++) if (m[i] === '1') { g.fillStyle = OUT; g.fillRect(x + (i % 3) * k + 1, y + (i / 3 | 0) * k + 1, k, k); } for (let i = 0; i < 15; i++) if (m[i] === '1') { g.fillStyle = c; g.fillRect(x + (i % 3) * k, y + (i / 3 | 0) * k, k, k); } x += 4 * k; } return x; };
  // moon that fills from night 1 to night 15
  const moon = n => memo('moon' + n, () => sprite(36, 36, b => {
    for (let y = -15; y <= 15; y++) for (let x = -15; x <= 15; x++) { if (x * x + y * y > 236) continue; const half = Math.sqrt(236 - y * y), lit = x > half * (1 - 2 * n / 15); b.p(18 + x, 18 + y, lit ? ((x + 5) ** 2 + (y - 4) ** 2 < 14 || (x - 6) ** 2 + (y + 5) ** 2 < 8 ? '#e8cf92' : '#fff1c9') : '#28465c'); }
  }));
  // the game's avatar, 64 x 64, safe inside a circle crop
  const avatar = () => memo('avatar', () => sprite(64, 64, b => {
    for (let y = 0; y < 64; y++) b.r(0, y, 64, 1, ['#0c2630', '#0f2d39', '#143a47', '#1b4a57', '#22606a'][Math.min(4, y / 13 | 0)]);
    for (const [x, y] of [[6, 14], [12, 6], [54, 7], [59, 17], [4, 27], [60, 30]]) b.p(x, y, '#fff1c9');
    b.e(32, 26, 26, 24.5, '#4b7a78'); b.e(32, 26, 24, 22.5, '#f3d995'); b.ball(32, 26, 23, 21.5, ['#f7e6b8', '#fff6da', '#fffdf4']);
    b.e(17, 18, 3, 2.4, '#ecd08d'); b.e(47, 14, 4, 3, '#ecd08d'); b.e(50, 25, 2, 1.6, '#ecd08d');
    // ghost flames on both sides
    const wisp = (x, y, k) => {
      const pts = [[x + k, y - 13], [x + 5, y - 5], [x + 7, y + 2], [x, y + 9], [x - 7, y + 2], [x - 5, y - 4]];
      b.poly(pts.map(([u, v]) => [x + (u - x) * 1.22, y + (v - y) * 1.14]), OUT); b.poly(pts, C.ghost[1]); b.ball(x, y + 2, 6.4, 6.4, C.ghost);
      b.r(x - 4, y, 2, 3, OUT); b.r(x + 2, y, 2, 3, OUT); b.r(x - 1, y + 5, 3, 2, OUT);
    };
    wisp(11, 21, 2); wisp(53, 21, -2);
    // shoulders and shirt
    b.e(32, 64, 19, 13, OUT); b.ball(32, 65, 18, 13, C.cream); b.poly([[26, 52], [38, 52], [32, 60]], C.skin[1]);
    // corn gun over the shoulder
    const cob = (g, c) => b.poly([[40 - g, 66], [44 - g, 53 - g], [50, 45 - g], [56 + g, 43 - g], [59 + g, 47], [57 + g, 53 + g], [50 + g, 66]], c);
    cob(1.4, OUT); cob(0, (x, y) => x - y > 11 ? C.gold[0] : (x + 2 * y) % 5 === 0 || (2 * x - y + 90) % 5 === 0 ? C.gold[0] : x + y < 101 ? C.gold[2] : C.gold[1]);
    b.poly([[37, 66], [40, 53], [47, 60], [47, 66]], OUT); b.poly([[38, 66], [41, 55], [46, 61], [46, 66]], C.leaf[2]); b.poly([[46, 66], [49, 58], [57, 66]], OUT); b.poly([[47, 66], [50, 60], [55, 66]], C.leaf[1]);
    // face
    b.e(32, 42, 15, 13, OUT); b.ball(32, 42, 14, 12, C.skin); b.r(19, 34, 26, 5, C.skin[0]);
    for (const x of [23, 36]) { b.r(x, 40, 5, 6, OUT); b.r(x, 40, 2, 2, '#fff'); b.r(x + 3, 44, 1, 1, '#8fe0d2'); }
    b.line(22, 38, 27, 39, OUT, 2); b.line(41, 38, 36, 39, OUT, 2);
    b.r(19, 47, 4, 2, '#f58d78'); b.r(41, 47, 4, 2, '#f58d78'); b.r(29, 49, 6, 1, '#8c3b3b'); b.r(34, 48, 2, 1, '#8c3b3b');
    // conical hat
    b.poly([[32, 10], [58, 33], [52, 39], [12, 39], [6, 33]], OUT);
    b.poly([[32, 12], [55, 33], [50, 37], [14, 37], [9, 33]], (x, y) => { const k = (x - 32) / Math.max(1, y - 11); return y > 33 ? C.straw[0] : (y - 9) % 6 === 5 ? C.straw[0] : k > .5 ? C.straw[0] : k < -.3 ? C.straw[2] : C.straw[1]; });
    b.r(15, 36, 35, 1, '#8c5a2f');
  }, false));
  // poster for the website and the share picture: moon, village and a crowd of ghosts; moon = [x, y, radius]; snow: dressed for winter
  function poster(g, W, H, t, moonAt, snow = false) {
    const b = brush(g), floor = H - Math.round(Math.min(34, H * .16)), [mx, my, mr] = moonAt, sky = ['#081d26', '#0c2630', '#10303b', '#143b47', '#1a4854', '#205560'];
    for (let i = 0; i < 6; i++) b.r(0, Math.floor(H * i / 6), W, Math.ceil(H / 6) + 1, sky[i]);
    const q = rng(21); for (let i = 0; i < W * H / 900; i++) { const x = q() * W, y = q() * floor * .8; if ((i + t) % 23) b.p(x, y, i % 4 ? '#6f9a9b' : '#fff1c9'); }
    b.e(mx, my, mr + 7, mr + 7, '#1f5560'); b.e(mx, my, mr + 3, mr + 3, '#4b7a78'); b.ball(mx, my, mr, mr, ['#fbeec4', '#fff6da', '#fffdf4']);
    for (const [u, v, k] of [[-.62, -.42, .13], [.6, -.5, .1], [.7, .22, .14], [-.72, .3, .09], [-.2, -.84, .07]]) b.e(mx + u * mr, my + v * mr, k * mr, k * mr * .8, '#f3e2ae');
    const set = (c, x, y, flip) => { g.save?.(); if (flip && g.scale) { g.translate(Math.round(x), 0); g.scale(-1, 1); g.translate(-Math.round(x), 0); } g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height)); g.restore?.(); };
    // village far behind
    for (const [p, u] of W > 260 ? [['tre', .02], ['choi', .1], ['da', .19], ['chuoi', .3], ['tram', .69], ['choi', .79], ['tre', .9], ['tram', .97]] : [['tre', .05], ['chuoi', .27], ['tram', .82], ['tre', .98]]) set(snow ? frost(prop(p), p) : prop(p), u * W, floor + 3);
    b.r(0, floor, W, H - floor, snow ? '#d7e8f2' : '#2f7d5c'); b.r(0, floor, W, 1, snow ? '#ffffff' : '#6bb072'); const k = rng(7); for (let i = 0; i < W / 2; i++) b.r(k() * W, floor + 2 + k() * (H - floor), 3, 1, snow ? i % 2 ? '#bcd3e4' : '#f4fbff' : i % 2 ? '#357a5a' : '#4e9a69');
    b.r(0, floor + 9, W, H, '#c98863'); if (snow) for (let x = 0; x < W; x++) b.r(x, floor + 9, 1, 2 + Math.round(1.5 + 1.5 * Math.sin(x / 5) + Math.sin(x / 13)), '#f4fbff'); for (let y = floor + 9; y < H; y += 6) { b.r(0, y, W, 1, '#a0674f'); for (let x = (y % 12 ? 0 : 6) - 6; x < W; x += 12) b.r(x, y, 1, 6, '#a0674f'); } if (snow) for (let i = 0; i < W / 9; i++) { const x = k() * W, y = floor + 15 + k() * (H - floor - 14), w = 4 + k() * 14; b.r(x, y, w, 2, '#e6f1f8'); b.r(x + 2, y - 1, w - 4, 1, '#ffffff'); }
    const bob = (i, a = 3) => Math.round(Math.sin(t * .35 + i * 1.7) * a), c = W / 2, y0 = floor + 17, wide = W > 260;
    if (wide) { set(foe('babi', t >> 2), c - W * .33, y0 + 1); set(foe('chan', t >> 2), c + W * .335, y0 + 1); set(foe('nhin', t >> 2), c - W * .19, y0 + 3); set(foe('chum', t >> 2), c + W * .2, y0 + 4); set(foe('coc', t >> 2), c - W * .45, y0 + 9); set(foe('da', t >> 2), c + W * .46, y0 + 6); }
    else { set(foe('nhin', t >> 2), c - W * .39, y0 + 2); set(foe('chum', t >> 2), c + W * .4, y0 + 3); }
    [[-.46, .34], [.45, .28], [-.36, .6], [.38, .56], [-.27, .16], [.28, .12]].slice(0, wide ? 6 : 4).forEach(([u, v], i) => set(foe('troi', (t >> 1) + i), c + u * W, floor * (wide ? v : v * .5 + .62) + 20 + bob(i), u > 0));
    const who = (...a) => snow ? hatted(armed(...a)) : armed(...a); set(who('man', 'no', t >> 2 & 1), c - 37, y0 + 5, true); set(who('tu', 'loi', t >> 2 & 1), c + 47, y0 + 5); set(who('ti', 'bap2', t >> 2 & 1), c + 12, y0 + 9); set(hero('muc', t >> 2 & 1), c - 74, y0 + 11);
  }
  // the picture on the banner of an event, 300 x 170
  const scene = id => memo('scene' + id, () => { const c = canvas(300, 170), g = c.getContext('2d'), b = brush(g), q = rng(90), set = (s, x, y, flip) => { g.save(); g.translate(Math.round(x), Math.round(y - s.height)); if (flip) g.scale(-1, 1); g.drawImage(s, -Math.round(s.width / 2), 0); g.restore(); };
    if (id === 'noel') {
      ['#0f2446', '#143057', '#1b3e69', '#26507c'].forEach((k, i) => b.r(0, i * 34, 300, 34, k)); for (let i = 0; i < 50; i++) b.p(q() * 300, q() * 110, i % 3 ? '#8fb4d6' : '#fff1c9'); g.drawImage(moon(15), 244, 8);
      for (const x of [14, 52, 206, 250, 290]) set(prop('thong'), x, 132); set(frost(prop('choi'), 'choi'), 28, 138); set(frost(prop('choi'), 'choi'), 272, 138, true); b.r(0, 132, 300, 40, '#dbe8f3'); b.r(0, 132, 300, 2, '#ffffff'); for (let i = 0; i < 70; i++) b.r(q() * 300, 136 + q() * 34, 4 + q() * 10, 1, i % 2 ? '#c3d5e6' : '#f7fbfe');
      g.save(); g.translate(150, 148); g.scale(.72, .72); g.drawImage(prop('cay5'), -78, -196); g.restore(); glow(g, 150, 20, 46, '255,214,110', .55); glow(g, 150, 84, 74, '255,190,110', .3);
      set(foe('noel'), 56, 162); set(foe('tinh', 0, 1), 106, 164, true); set(hatted(armed('man', 'no')), 208, 160, true); set(hatted(armed('ti', 'bap')), 246, 166, true); set(hero('loc'), 180, 166, true); set(prop('hopto'), 282, 168);
      for (let i = 0; i < 90; i++) { const n = i % 6 ? 1 : 2; b.r(q() * 300, q() * 168, n, n, i % 4 ? '#ffffff' : '#cfe2f2'); }
    } return c; });
  return { avatar, poster, scene, BULBS, hero, npc, gun, foe, item, prop, shopRoom, map, drawMap, armed, moon, num, glow, put, frost, hatted, redHat, canvas, brush, C, W, H, OUT };
})();
