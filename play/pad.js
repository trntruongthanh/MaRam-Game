// Gamepad support. Read once a frame by game.js; names such as mode, G, T and panel belong to game.js.
const PAD = (() => {
  const DEAD = .25, HOLD = .4; // stick dead zone; seconds a freshly opened menu ignores buttons, so mashing never picks something
  const A_ = 0, B_ = 1, X_ = 2, Y_ = 3, LB = 4, RB = 5, LT = 6, RT = 7, START = 9, RS = 11, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;
  const NAMES = {
    xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu'],
    sony: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Create', 'Options'],
    nintendo: ['B', 'A', 'Y', 'X', 'L', 'R', 'ZL', 'ZR', '−', '+']
  };
  const me = { on: false, move: null, aim: null, fire: false, blade: false, far: 100 };
  let index = -1, kind = 'xbox', was = [], screen = null, wait = 0, spot = null, rep = 0, dir = '', slid = 0;
  const maker = id => /054c|playstation|dualsense|dualshock|^wireless controller/i.test(id) ? 'sony' : /057e|nintendo|joy-con|switch/i.test(id) ? 'nintendo' : 'xbox';
  const list = () => { try { return [...navigator.getGamepads()].filter(p => p?.connected); } catch (e) { return []; } };
  const down = (p, i) => { const b = p.buttons[i]; return !!b && (b.pressed || b.value > .35); };
  const stick = (p, i) => { const x = p.axes[i] || 0, y = p.axes[i + 1] || 0, d = Math.hypot(x, y); return d < DEAD ? null : { x: x / d, y: y / d, d }; };
  // a browser that does not know the pad may put triggers on the right stick axes, so leave aiming to the game there
  const right = p => p.mapping === 'standard' ? stick(p, 2) : null;
  const busy = p => p.buttons.some((b, i) => down(p, i)) || (stick(p, 0)?.d || 0) > .5 || (right(p)?.d || 0) > .5;

  me.name = i => NAMES[kind][i];
  me.set = (on, draw = true) => {
    if (on === me.on) return; me.on = on; document.body.classList.toggle('pad', on);
    if (on) { document.body.classList.remove('touch'); mouse.down = false; sticks.l = sticks.r = null; } else { me.move = me.aim = null; me.fire = me.blade = false; }
    labels(); if (draw && !panel.hidden) { const act = document.activeElement?.dataset?.act; redraw?.(); if (act) [...box.querySelectorAll('button')].find(b => b.dataset.act === act)?.focus(); }
  };
  me.rumble = (strong, weak, ms) => {
    if (!me.on || store.get('rung') === '0') return;
    try { list().find(p => p.index === index)?.vibrationActuator?.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak })?.catch(() => {}); } catch (e) {}
  };

  // ---------- menus ----------
  const items = () => [...box.querySelectorAll('button:not(:disabled),input,a[href]')], mid = e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + panel.scrollTop + r.height / 2, r }; };
  function focus(e) { if (!e) return; e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'center' }); const m = mid(e); spot = { x: m.x, y: m.y }; }
  function settle() { // something in the open menu always has the focus
    const now = document.activeElement; if (box.contains(now) && now !== box && !now.disabled) return now;
    const all = items(); let e;
    if (spot) e = all.map(q => { const m = mid(q); return [Math.hypot(m.x - spot.x, m.y - spot.y), q]; }).sort((a, b) => a[0] - b[0])[0]?.[1];
    else e = box.querySelector('.go:not(:disabled)');
    e = e || all[0]; focus(e); return e;
  }
  function go(from, d) { // nearest item that way; drifting sideways costs more than distance
    const a = mid(from), side = d === 'left' || d === 'right', sign = d === 'left' || d === 'up' ? -1 : 1; let best = null, low = 1e9;
    for (const e of items()) {
      if (e === from) continue; const b = mid(e), along = (side ? b.x - a.x : b.y - a.y) * sign, off = Math.abs(side ? b.y - a.y : b.x - a.x);
      if (along < 6 || side && off > (a.r.height + b.r.height) / 2) continue; const cost = along + off * (side ? 3 : .6); if (cost < low) { low = cost; best = e; }
    }
    if (best) { focus(best); sfx('bam'); }
  }
  function menu(p, hit, dt) {
    if (screen !== redraw) { screen = redraw; spot = null; wait = HOLD; } const at = settle(); if (!at) return;
    const s = stick(p, 0), v = right(p), d = down(p, UP) ? 'up' : down(p, DOWN) ? 'down' : down(p, LEFT) ? 'left' : down(p, RIGHT) ? 'right' : s && s.d > .5 ? Math.abs(s.x) > Math.abs(s.y) ? s.x < 0 ? 'left' : 'right' : s.y < 0 ? 'up' : 'down' : '';
    if (v) panel.scrollTop += v.y * v.d * 900 * dt;
    rep -= dt; if (d && (d !== dir || rep <= 0)) { rep = d === dir ? .12 : .38; if (at.type === 'range' && (d === 'left' || d === 'right')) { d === 'left' ? at.stepDown() : at.stepUp(); at.dispatchEvent(new Event('input', { bubbles: true })); } else go(at, d); } dir = d;
    if ((wait -= dt) > 0) return;
    if (hit(A_)) return at.click();
    if ((mode === 'pause' || mode === 'gate') && (hit(START) || hit(B_))) return box.querySelector('[data-act=resume]')?.click();
    if (hit(B_)) { const back = box.querySelector('.go[data-act=menu]'); if (back) back.click(); }
  }

  // ---------- once a frame ----------
  me.poll = dt => {
    const all = list(), used = all.find(busy); let p = all.find(q => q.index === index);
    if (me.on && !p) { index = -1; pause(); me.set(false); return; } // unplugged or out of battery
    if (used && (!me.on || used.index !== index && !busy(p))) { if (used.index !== index) was = []; p = used; index = p.index; kind = maker(p.id); me.set(true); labels(); wakeSound(); }
    if (!me.on) { if (p) was = p.buttons.map((b, i) => down(p, i)); return; }
    const old = was, hit = i => down(p, i) && !old[i]; was = p.buttons.map((b, i) => down(p, i)); if (was.some((b, i) => b && !old[i])) wakeSound();
    me.move = me.aim = null; me.fire = me.blade = false; if (!panel.hidden) return menu(p, hit, dt); if (mode === 'talk') { if (hit(A_)) nextLine(); else if (hit(B_) || hit(START)) endTalk(); return; } if (mode !== 'play' && mode !== 'shop') return; screen = null;
    const x = (down(p, RIGHT) ? 1 : 0) - (down(p, LEFT) ? 1 : 0), y = (down(p, DOWN) ? 1 : 0) - (down(p, UP) ? 1 : 0), d = Math.hypot(x, y);
    me.move = d ? { x: x / d, y: y / d } : stick(p, 0); me.aim = right(p); me.fire = down(p, RT); me.blade = down(p, RS);
    if (hit(START)) return pause(); if (mode === 'shop') { if (hit(A_)) useStand(); else if (hit(Y_)) openGate(); return; }
    if (hit(A_) || hit(LB)) skill(); if (hit(B_) || hit(LT)) bomb(); if (hit(X_)) reload(); if (hit(Y_)) swap(); if (hit(RB)) ultimate();
  };

  // the mouse, keyboard and touch take over again as soon as they are used
  addEventListener('keydown', () => me.set(false), true);
  addEventListener('pointerdown', e => { if (!me.on) return; me.set(false, false); if (e.pointerType !== 'mouse') document.body.classList.add('touch'); }, true);
  addEventListener('pointermove', e => { if (!me.on || e.pointerType !== 'mouse') return; slid = e.timeStamp - (me.at || 0) > 300 ? 0 : slid; me.at = e.timeStamp; slid += Math.hypot(e.movementX, e.movementY); if (slid > 24) { slid = 0; me.set(false); } }, true); // a bumped desk is not a mouse move
  return me;
})();
