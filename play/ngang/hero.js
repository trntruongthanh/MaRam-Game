// The five heroes seen from the side, drawn in code like the rest of the art (art.js), facing right. They share the poses and differ in clothes.
// HERO.pose(who, name, frame) returns a 48 x 48 canvas; the feet stand at x 24, y 46.
const HERO = (() => {
  const A = ART, C = A.C, OUT = A.OUT, cache = {}, FX = 24, FY = 46;
  function sprite(w, h, draw) { // same one pixel outline as the other sprites
    const c = A.canvas(w, h), g = c.getContext('2d', { willReadFrequently: true }); draw(A.brush(g));
    const a = g.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 200; g.fillStyle = OUT;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!a[(y * w + x) * 4 + 3] && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1);
    return c;
  }
  // far, near: [foot ahead of the hip, foot off the ground]; lean: how far the chest is ahead of the hip; low: how deep the knees bend
  // back, front: where the hands are, from the shoulder; hat: how far the hat has lifted; look: eyes up or down
  const POSES = {
    idle: f => ({ far: [-4, 0], near: [3, 0], lean: 0, low: f ? 1 : 0, back: [-4, 7], front: [4, 7] }),
    run: f => { const a = f / 8 * Math.PI * 2, foot = o => [Math.round(Math.cos(a + o) * 8), Math.max(0, Math.round(-Math.sin(a + o) * 5))], s = Math.cos(a); return { far: foot(Math.PI), near: foot(0), lean: 3, low: Math.round(Math.abs(s) * 1.6), back: [Math.round(s * 6), 6], front: [Math.round(-s * 6) + 1, 6], hat: Math.abs(s) < .4 ? 1 : 0 }; },
    stop: () => ({ far: [-3, 0], near: [8, 0], lean: -3, low: 2, back: [-7, 3], front: [6, 4], hat: 0 }),
    rise: () => ({ far: [-5, 2], near: [4, 8], lean: 2, low: 0, back: [-6, 5], front: [5, -5], hat: 0, look: -1 }),
    top: () => ({ far: [-4, 6], near: [5, 7], lean: 1, low: 0, back: [-7, 1], front: [7, 0], hat: 2 }),
    fall: () => ({ far: [-6, 5], near: [4, 2], lean: 0, low: 0, back: [-7, -5], front: [7, -5], hat: 3, look: 1 }),
    land: () => ({ far: [-6, 0], near: [6, 0], lean: 2, low: 6, back: [-7, 4], front: [7, 5], hat: 1 }),
    hang: () => ({ far: [-3, 0], near: [2, 4], lean: 2, low: 0, back: [5, -10], front: [8, -10], hat: 1, look: -1 }),
    ready: () => ({ far: [-6, 0], near: [4, 0], lean: -2, low: 2, back: [-5, 4], front: [-5, -4], hat: 0 }), // weapon drawn back
    cut: () => ({ far: [-9, 0], near: [8, 0], lean: 5, low: 4, back: [-6, 3], front: [9, 3], hat: 1 }),
    cut2: () => ({ far: [-7, 0], near: [7, 0], lean: 3, low: 2, back: [-7, 5], front: [7, -6], hat: 1 }),
    thrust: () => ({ far: [-11, 0], near: [9, 0], lean: 6, low: 5, back: [-7, 1], front: [11, 1], hat: 1 }),
    heave: () => ({ far: [-5, 0], near: [5, 0], lean: -3, low: 0, back: [-1, -10], front: [1, -11], hat: 0, look: -1 }), // both arms overhead
    dive: () => ({ far: [-3, 7], near: [4, 9], lean: 2, low: 0, back: [2, 7], front: [4, 8], hat: 3, look: 1 }),
    aim: () => ({ far: [-5, 0], near: [4, 0], lean: 0, low: 1, back: [7, 2], front: [9, 2], hat: 0 }),
    drink: () => ({ far: [-4, 0], near: [3, 0], lean: -2, low: 0, back: [-4, 6], front: [5, -3], hat: 0, look: -1 }),
    hurt: () => ({ far: [-3, 2], near: [7, 3], lean: -5, low: 1, back: [-7, -3], front: [5, -4], hat: 3 })
  };
  // straw hat; ty is its tip
  const straw = (b, tx, ty, tilt) => b.poly([[tx + tilt, ty], [tx + 15, ty + 12 - tilt], [tx + 11, ty + 14], [tx - 11, ty + 14], [tx - 15, ty + 12 + tilt]], (x, y) => { const k = (x - tx) / Math.max(1, y - ty); return y > ty + 12 || (y - ty) % 4 === 3 || k < -.55 ? C.straw[0] : k > .25 ? C.straw[2] : C.straw[1]; });
  const check = (b, x, y, w, h) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) b.p(x + i, y + j, (i + j) % 3 ? C.cream[1] : C.ink[1]); };
  // shirt, trousers, shoes, skin and hair; top draws what is on the head (x, y its middle, up how far it has lifted), more goes over the shirt, chin over the face
  const LOOK = {
    ti: { shirt: C.cream, pants: C.red, shoe: C.wood, skin: C.skin, hair: C.ink, bag: 1, top: (b, x, y, up) => straw(b, x - 1, y - 15 - up, -Math.min(2, up * .5)) },
    man: { shirt: C.plum, pants: C.ink, shoe: C.pink, skin: C.skin, hair: C.ink, back: (b, x, y, up) => { b.ball(x - 9, y + 2 - up, 4, 6, C.ink); b.r(x - 9, y - 4 - up, 3, 3, C.pink[1]); }, top: (b, x, y) => { b.poly([[x - 9, y + 2], [x - 6, y - 7], [x + 4, y - 8], [x + 9, y - 2], [x + 4, y - 3], [x - 4, y - 1]], C.ink[1]); b.r(x - 4, y - 6, 6, 1, C.ink[2]); }, more: (b, x, y, p) => { check(b, x - 5, y, 11, 3); const s = Math.round((p.hat || 0) * 1.5); check(b, x - 9 - s, y + 1 - Math.round(s / 2), 5 + s, 3); } },
    tu: { shirt: C.leaf, pants: C.ink, shoe: C.wood, skin: C.tan, hair: C.grey, wide: 1, top: (b, x, y, up) => { b.ball(x, y - 6 - up * .5, 9, 4.5, C.clay); b.line(x - 7, y - 5 - up * .5, x + 7, y - 7 - up * .5, C.clay[0]); }, chin: (b, x, y) => { b.r(x - 1, y + 4, 8, 2, C.grey[2]); b.r(x + 1, y + 5, 6, 3, '#fff'); b.r(x, y - 2, 3, 1, C.grey[2]); b.r(x + 5, y - 2, 3, 1, C.grey[2]); }, more: (b, x, y) => { b.r(x - 5, y + 8, 12, 2, C.red[1]); } },
    ren: { shirt: ['#75422a', '#9a5b38', '#b9764b'], pants: C.ink, shoe: C.wood, skin: C.tan, hair: C.ink, wide: 1, top: (b, x, y, up) => { b.r(x - 8, y - 5, 16, 3, C.red[1]); b.r(x - 8, y - 5, 16, 1, C.red[2]); b.line(x - 9, y - 4, x - 13 - up, y - 2 - up, C.red[0], 2); }, chin: (b, x, y) => { b.r(x - 2, y + 3, 9, 3, C.ink[1]); b.r(x + 2, y + 4, 3, 1, C.tan[0]); }, more: (b, x, y) => { b.box(x - 2, y + 1, 8, 11, C.wood); b.r(x - 1, y + 5, 6, 3, C.wood[2]); } },
    nuoc: { shirt: C.clay, pants: C.ink, shoe: C.wood, skin: C.skin, hair: C.grey, top: (b, x, y, up) => { b.ball(x - 3, y - 9 - up, 4, 3.5, C.grey); b.poly([[x - 9, y + 1], [x - 5, y - 7], [x + 4, y - 7], [x + 8, y - 2], [x + 3, y - 3], [x - 4, y]], C.grey[2]); }, more: (b, x, y) => check(b, x - 5, y, 11, 3) }
  };
  function body(b, p, who) {
    const L = LOOK[who], hipX = FX, hipY = FY - 12 + p.low, sx = hipX + p.lean, top = hipY - 9, w = L.wide ? 1 : 0;
    const limb = (x0, y0, x1, y1, bend, c, t) => { const kx = (x0 + x1) / 2 + bend, ky = (y0 + y1) / 2; b.line(x0, y0, kx, ky, c, t); b.line(kx, ky, x1, y1, c, t); };
    const leg = ([dx, up], pant, shoe) => { const x = hipX + dx, y = FY - 3 - up; limb(hipX + Math.sign(dx), hipY, x, y - 1, 1 + p.low * .5 + up * .3, pant, 4); b.box(x - 2, y, 6, 3, shoe); };
    const sleeve = L.shirt === C.cream ? L.skin : L.shirt, arm = ([dx, dy], x, k) => { limb(x, top + 3, x + dx, top + 3 + dy, dy > 0 ? -1 : 0, sleeve[k], 3); b.r(x + dx - 1, top + 2 + dy, 3, 3, L.skin[k ? 2 : 0]); };
    arm(p.back, sx + 2, 0); leg(p.far, L.pants[0], L.shoe.map((c, i) => L.shoe[Math.max(0, i - 1)])); leg(p.near, L.pants[1], L.shoe);
    for (let y = 0; y < 11; y++) { const x = Math.round(hipX + p.lean * (1 - y / 10)); b.r(x - 5 - w, top + y, 11 + w * 2, 1, y > 9 ? L.shirt[0] : L.shirt[1]); b.r(x - 5 - w, top + y, 2, 1, L.shirt[0]); b.r(x + 4 + w, top + y, 2, 1, L.shirt[2]); }
    if (L.bag) { b.line(sx - 3, top + 1, hipX + 4, hipY, C.wood[1], 2); b.box(hipX - 7, hipY - 3, 6, 5, C.wood); }
    if (p.climb) arm(p.front, sx + 3, 1); else L.more?.(b, sx, top, p);
    const hx = sx + 2, hy = top - 5, look = p.look || 0, up = p.hat || 0; L.back?.(b, hx, hy, up); b.ball(hx - 1, hy - 1, 8, 7, L.hair); b.ball(hx, hy + 1, 8, 6, L.skin); // hair, then the head turned three quarters to the right
    if (p.climb) b.ball(hx, hy, 7.5, 6.5, L.hair); else {
      for (const x of [hx, hx + 5]) { if (p.blink) b.r(x, hy + 2 + look, 2, 1, OUT); else { b.r(x, hy + look, 2, 3, OUT); b.p(x, hy + look, '#fff'); } }
      b.r(hx - 2, hy + 3, 2, 1, '#f58d78'); b.r(hx + 2, hy + 4, 3, 1, '#8c3b3b'); b.r(hx - 7, hy, 2, 3, L.skin[0]); L.chin?.(b, hx, hy);
    }
    L.top(b, hx, hy, up); if (!p.climb) arm(p.front, sx + 3, 1);
  }
  const pose = (who, name, f = 0) => { const key = who + name + f; return cache[key] || (cache[key] = sprite(48, 48, b => {
    if (name === 'climb') { const s = f % 2 ? 1 : -1; return body(b, { climb: 1, far: [-3, 2 + s * 2], near: [2, 2 - s * 2], lean: 0, low: 0, back: [-7, -5 - s * 3], front: [4, -5 + s * 3], hat: 0 }, who); }
    if (name === 'roll') { // curled up; the game turns it round
      const L = LOOK[who]; b.ball(24, 24, 10, 10, L.shirt); b.ball(20, 28, 7, 6, L.pants); b.ball(30, 26, 6, 6, L.skin); if (who !== 'ti') { b.ball(28, 19, 8, 6, who === 'tu' ? C.clay : who === 'ren' ? C.red : L.hair); return; }
      b.box(12, 27, 5, 6, C.wood); b.poly([[24, 6], [40, 22], [37, 25], [13, 21], [12, 17]], (x, y) => (x + y) % 6 === 0 ? C.straw[0] : y < 14 ? C.straw[2] : C.straw[1]); return;
    }
    const p = POSES[name](f); if (name === 'idle' && f === 2) { p.low = 0; p.blink = 1; } body(b, p, who);
  })); };
  // the hand that holds the weapon, from the feet, facing right
  const hand = (name, f = 0) => { if (!POSES[name]) return [4, -16]; const p = POSES[name](f); return [p.lean + 3 + p.front[0], -12 + p.low - 9 + 3 + p.front[1]]; };
  return { pose, hand, sprite, FX, FY };
})();
