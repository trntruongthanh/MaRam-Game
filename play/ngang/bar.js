// The screen furniture on a computer: what is carried and the health bar at the bottom left, the purse at the bottom right,
// pause, clock and a small map at the top right. Fingers get the round buttons of touch.js instead.
{
  // key on a keyboard, button on a gamepad; wide gaps set the weapons, the skills and the pack apart
  const SLOTS = { heal: ['Q', 'LB'], atk: ['V', 'X', 1], fire: ['C', 'Y'], skill: ['G', 'LT', 1], ulti: ['R', 'RB'], bomb: ['B', 'R3'], swap: ['Z', '⧉', 1] };
  const SKULL = ['..xxxxxx..', '.xxxxxxxx.', 'xxxxxxxxxx', 'x...xx...x', 'x.o.xx.o.x', 'x...xx...x', 'xxxx..xxxx', '.xxxxxxxx.', '..x.xx.x..', '..x.xx.x..'];
  const skull = () => { const c = A.canvas(12, 12), q = c.getContext('2d'); SKULL.forEach((r, y) => [...r].forEach((v, x) => { q.fillStyle = v === 'x' ? '#fffaea' : v === 'o' ? '#ff7a6b' : '#10212b'; if (v !== '.' || (y > 2 && y < 7)) q.fillRect(x + 1, y + 1, 1, 1); })); return c; };
  $('bar').innerHTML = `<div id="slots">${Object.entries(SLOTS).map(([k, q]) => `<span id="s_${k}" class="slot${q[2] ? ' gap' : ''}"><u></u><i>${k === 'ulti' ? LINE.ulti : ''}</i><em></em><kbd></kbd></span>`).join('')}</div><div id="life"><b id="night"></b><div id="blood"><p id="plates">${'<i></i>'.repeat(9)}</p><div><i id="hurt"></i><i id="well"></i><span id="hp"></span></div></div></div>`;
  $('purse').innerHTML = ['kill', 'oc', 'xu'].map(k => `<p><span id="n_${k}"></span></p>`).join('');
  const copy = s => { const c = A.canvas(s.width, s.height); c.getContext('2d').drawImage(s, 0, 0); return c; }; for (const [k, s] of [['kill', skull()], ['oc', A.item('oc')], ['xu', A.item('xu')]]) $('n_' + k).parentNode.append(copy(s));
  const was = {}, set = (key, v, f) => { if (was[key] !== v) { was[key] = v; f(v); } }, text = (id, v) => set(id, String(v), s => { $(id).textContent = s; }), wide = (id, v) => set(id, (clamp(v, 0, 1) * 100).toFixed(1) + '%', s => { $(id).style.width = s; });
  function slot(k, sig, art, { rk = 0, lv = 0, full = 1, note = '', side = null } = {}) { // full: 0 just used, 1 ready; side: what is left in the magazine
    const e = $('s_' + k); set(k + 'a', sig, () => { if (art) e.children[1].replaceChildren(copy(art())); e.style.setProperty('--rk', rk ? RANKS[rk].c : '#3c6a7c'); e.firstChild.textContent = ''; for (let i = 0; i < Math.min(lv, 4); i++) e.firstChild.append(document.createElement('b')); });
    set(k + 'f', Math.round(clamp(full, 0, 1) * 80) / 80, v => { e.style.setProperty('--k', v); e.classList.toggle('wait', v < 1); }); set(k + 'n', note, v => { e.children[2].textContent = v; }); if (side !== null) set(k + 's', Math.round(side * 60) / 60, v => { e.classList.add('mag'); e.style.setProperty('--m', v); });
  }

  // ---------- the small map ----------
  const MW = 78, MH = 44, mc = $('map'), mg = mc.getContext('2d'); let lv0 = null, seen, paper, pg, spotX = -9, spotY = -9; mc.width = MW; mc.height = MH;
  function look(hx, hy) { // squares come onto the map once the hero has been near them
    for (let y = Math.max(0, hy - 10); y < Math.min(LV.H, hy + 9); y++) for (let x = Math.max(0, hx - 17); x < Math.min(LV.w, hx + 18); x++) {
      const i = y * LV.w + x; if (seen[i]) continue; seen[i] = 1; const v = LV.at(x, y); let c = '#2f62a8';
      if (hard(v)) { if (![[0, -1], [0, 1], [-1, 0], [1, 0]].some(([a, b]) => { const q = LV.at(x + a, y + b); return !hard(q); })) continue; c = '#dfeaf5'; } else if (v === 2) c = '#b98b5a'; else if (v === 3) c = '#4fae6a'; else if (v === 4 || v === 6) c = '#d8434f';
      pg.fillStyle = c; pg.fillRect(x, y, 1, 1);
    }
  }
  function drawMap() {
    const hx = Math.floor(h.x / TS), hy = Math.floor((h.y - 8) / TS); if (lv0 !== LV) { lv0 = LV; seen = new Uint8Array(LV.w * LV.H); paper = A.canvas(LV.w, LV.H); pg = paper.getContext('2d'); spotX = -9; }
    if (hx !== spotX || hy !== spotY) { spotX = hx; spotY = hy; look(hx, hy); }
    const ox = Math.round(clamp(hx - MW / 2, 0, Math.max(0, LV.w - MW))), oy = Math.round(clamp(hy - MH / 2, 0, Math.max(0, LV.H - MH))); mg.clearRect(0, 0, MW, MH); mg.drawImage(paper, -ox, -oy);
    const dot = (x, y, c, n = 2) => { const a = Math.floor(x / TS), b = Math.floor((y - 8) / TS); if (!seen[b * LV.w + a]) return; mg.fillStyle = c; mg.fillRect(a - ox - (n >> 1), b - oy - (n >> 1), n, n); };
    for (const s of G.shrines) dot(s.x, s.y, s.on ? '#ffe07a' : '#ff9a5a', 3); for (const q of G.folk) if (!q.free) dot(q.x, q.y, '#7dffb0', 3); for (const q of G.chests) if (!q.open) dot(q.x, q.y, '#ffc42e'); if (LV.exit) dot(LV.exit[0] * TS + 8, LV.exit[1] * TS, '#ff86a3', 4);
    if (Math.floor(G.t * 3) % 3) dot(h.x, h.y, '#ffffff', 3);
  }

  // ---------- every picture ----------
  let n = 0;
  function barTick() {
    const pad = VIEW.how === 'pad', b = bladeNow(), g = gunNow(), d = gunStats(g), o = R.guns[1 - R.cur], uw = h.ult[g.id] || 0, full = maxHp(), sec = v => v > 0 ? String(Math.ceil(v)) : '', hp = Math.max(0, Math.ceil(h.hp));
    set('pad', pad, () => { for (const k in SLOTS) $('s_' + k).lastChild.textContent = SLOTS[k][pad ? 1 : 0].replace('⧉', 'Select'); });
    slot('heal', 'dua', () => A.item('dua'), { full: h.flasks ? 1 : 0, note: String(h.flasks) }); slot('atk', b.id + b.rk + b.lv, () => gearArt(b.id, b.rk), { rk: b.rk, lv: b.lv }); slot('fire', g.id + g.rk + g.lv, () => gearArt(g.id, g.rk), { rk: g.rk, lv: g.lv, side: h.load > 0 ? 1 - h.load / (d.load * RELOAD()) : h.ammo / d.mag }); set('load', h.load > 0, v => $('s_fire').classList.toggle('load', v));
    slot('skill', R.hero, () => head(R.hero), { full: 1 - h.cd / HEROES[R.hero].cd, note: sec(h.cd) }); slot('ulti', 'u', null, { full: 1 - uw / ultWait(g), note: sec(uw) }); slot('bomb', 'no', () => A.item('no'), { full: R.bombs ? 1 : 0, note: String(R.bombs) });
    slot('swap', o ? o.id + o.rk + o.lv : '', () => o ? gearArt(o.id, o.rk) : A.canvas(1, 1), { rk: o?.rk || 0, lv: o?.lv || 0 });
    text('night', G.shop ? 'Sáng' : `Đêm ${R.night}`); text('hp', `${hp} / ${full}`); wide('well', h.hp / full); wide('hurt', (h.hp + h.orange) / full); set('low', h.hp < full * .3, v => $('blood').classList.toggle('low', v)); set('shield', h.shield, v => [...$('plates').children].forEach((e, i) => e.classList.toggle('on', i < v)));
    text('n_kill', R.kills); text('n_oc', META.oc); text('n_xu', R.coins); const s = Math.floor(R.time + (G.shop ? 0 : G.t)), m = Math.floor(s / 60); text('clock', m ? `${m}:${String(s % 60).padStart(2, '0')}` : `${s}s`);
    if (n++ % 4 === 0 && !G.shop) drawMap();
  }
  window.barTick = barTick;
}
