// Night goals: one small task a night from the second night on, paid with a ranked gun.
// Read by game.js; names such as G, T, toast and dropGun belong to game.js and rank.js.
// need: how much for night n. at: 'boss' or 'plain' nights. dawn: judged at sunrise, and `have` counts mistakes instead of progress
const GOALS = {
  chum: { at: 'plain', need: () => 15, t: k => [`Đập ${k} chum, thùng`, `Break ${k} jars or crates`] },
  oc: { at: 'plain', need: () => 5, t: k => [`Nhặt ${k} vỏ ốc rải khắp nơi (chấm hồng)`, `Find ${k} scattered shells (pink dots)`] },
  chuoi: { at: 'plain', need: n => Math.min(30, Math.round(5 + n * 1.2)), t: k => [`Hạ liên tiếp chuỗi ${k} con`, `Reach a streak of ${k}`] },
  ulti: { at: 'plain', need: n => Math.min(25, 4 + n), t: k => [`Hạ ${k} con bằng ulti`, `Beat ${k} with ultimates`] },
  gan: { at: 'plain', need: n => Math.min(30, 6 + n), t: k => [`Hạ ${k} con khi chúng ở sát bạn`, `Beat ${k} at close range`] },
  chem: { at: 'plain', need: n => Math.min(20, 4 + n), t: k => [`Hạ ${k} con bằng vũ khí cận chiến`, `Beat ${k} with your melee weapon`] },
  no: { at: 'plain', need: () => 3, t: k => [`Một vụ nổ hạ ${k} con`, `Beat ${k} in a single blast`], can: () => G.bombs > 1 || G.guns.some(o => GUNS[o.id].boom) },
  cuu: { at: 'plain', need: () => 1, t: () => ['Cứu người khi còn 20 giây', 'Rescue with 20 seconds left'] },
  lanh: { at: 'plain', dawn: 1, need: () => 4, t: k => [`Cả đêm trúng đòn không quá ${k} lần`, `Get hit at most ${k} times`] },
  trum_lanh: { at: 'boss', dawn: 1, need: () => 5, t: k => [`Qua đêm trùm, trúng đòn không quá ${k} lần`, `Beat the boss night, hit at most ${k} times`] },
  trum_ulti: { at: 'boss', need: () => 1, t: () => ['Kết liễu trùm bằng ulti', 'Finish the boss with an ultimate'] },
  trum_nhanh: { at: 'boss', need: n => n > LAST_NIGHT ? 120 : 60, t: k => [`Hạ trùm trong ${k} giây`, `Beat the boss within ${k} seconds`] } // seconds
};
const CLOSE = 70, GOAL_FROM = 2, SPARE = 20; // px, first night with a goal, seconds left for a quick rescue
const goalOdds = n => n > LAST_NIGHT ? 'goal3' : n > 7 ? 'goal2' : 'goal';
// story mode sets its own goal for each night ('chuyen'), kept out of GOALS so it is never picked at random
const goalText = q => q.id === 'event' ? eventTask() : T(q.id === 'chuyen' ? tale(q.n).task : GOALS[q.id].t(q.need)), judged = id => !!GOALS[id]?.dawn;

function pickGoal(n) { // the same answer for the gate the evening before and for the night itself
  if (G.nextGoal?.n === n) return G.nextGoal; if (G.story) return G.nextGoal = { n, id: 'chuyen', need: tale(n).spots?.n || 1 }; if (n < GOAL_FROM) return null;
  const at = bossOf(n) ? 'boss' : 'plain', all = Object.keys(GOALS).filter(k => GOALS[k].at === at && (!GOALS[k].can || GOALS[k].can())), id = pick(all.filter(k => !G.pastGoals.includes(k))) || pick(all);
  return G.nextGoal = { n, id, need: GOALS[id].need(n) };
}
function setGoal() { // at the start of a night, before the run is saved
  const q = pickGoal(G.night); G.goal = q && { ...q, have: 0, state: 0, clock: 0 }; if (q && G.pastGoals[G.pastGoals.length - 1] !== q.id) G.pastGoals = [...G.pastGoals, q.id].slice(-4);
}
const scatterGoal = () => { if (G.goal?.id === 'oc') for (let i = 0; i < G.goal.need; i++) { let q = freeSpot(260); for (let k = 0; k < 20 && G.drops.some(d => d.id === 'oc' && dist(d, q) < 330); k++) q = freeSpot(260); drop('oc', q.x, q.y, true); } };
const doing = id => G.goal?.id === id && !G.goal.state;
function goalUp(id, by = 1, best = false) { // best: keep the highest value instead of adding up
  if (!doing(id)) return; const q = G.goal; q.have = best ? Math.max(q.have, by) : q.have + by;
  if (judged(id)) { if (q.have > q.need) goalLost(); } else if (q.have >= q.need) goalWon();
}
function goalWon() {
  const q = G.goal, p = G.p; q.state = 1; q.have = q.need; q.clock = 0; G.goalsDone++; if (q.n < GOAL_FROM) return sfx('ghep'); if (!G.story) toast(T(['Xong nhiệm vụ! Nhặt súng thưởng', 'Goal complete! Pick up your gun']), 2800); sfx('ghep'); ring(p.x, p.y - 10, 80, '#58a8ff');
  dropGun(p.x + (p.x > WW / 2 ? -34 : 34), p.y, rollGun(goalOdds(G.night))); if (Math.random() < BLADE_DROP.goal) dropGun(p.x, p.y + 30, rollBlade(goalOdds(G.night)));
}
function goalLost() { const q = G.goal; q.state = -1; q.clock = 0; sfx('mat'); }
// what happens in the night, told by game.js
function goalKill(e) {
  if (!G.goal || G.goal.state) return; if (G.byUlt) goalUp('ulti'); if (G.byBlade) goalUp('chem'); if (dist(e, G.p) < CLOSE + e.r) goalUp('gan'); goalUp('chuoi', G.combo, true);
  if (e === G.boss) { goalUp('chuyen'); if (doing('trum_ulti')) G.byUlt ? goalWon() : goalLost(); if (doing('trum_nhanh')) goalWon(); }
}
const goalHit = () => { goalUp('lanh'); goalUp('trum_lanh'); };
const goalRescue = left => { if (doing('cuu')) left >= SPARE ? goalWon() : goalLost(); };
function goalDawn() { // the sun is up: tasks about staying safe are won now, unfinished ones are lost
  if (G.goal && !G.goal.state) judged(G.goal.id) ? goalWon() : goalLost(); G.drops = G.drops.filter(d => d.id !== 'oc');
}
function goalTick(dt) {
  const q = G.goal; if (!q) return; q.clock += dt; if (q.state) return;
  if (q.id === 'trum_nhanh' && G.boss && !G.boss.dead) { q.time = (q.time || 0) + dt; if (q.time > q.need) goalLost(); }
  if (q.id === 'cuu' && (G.ev ? G.ev.t < SPARE && G.ev.guards.length : G.evDone)) goalLost();
}
let goalKey = '';
function goalHud() { // a line of text over the game, under the health bar
  const q = G.goal, el = $('goal'), bad = curseLine(), old = q?.state && q.clock > 4, on = q && mode !== 'talk' && (!old || bad), fresh = on && !q.state && q.clock < 9;
  const left = !on ? '' : q.state ? '' : q.id === 'trum_nhanh' ? Math.ceil(q.need - (q.time || 0)) + T([' giây', 's']) : q.id === 'cuu' ? (G.ev?.guards.length ? Math.max(0, Math.ceil(G.ev.t - SPARE)) + T([' giây', 's']) : '') : judged(q.id) ? T(['Đã trúng ', 'Hits: ']) + q.have : q.need > 1 ? `${Math.min(q.have, q.need)}/${q.need}` : '';
  const key = on ? [q.id, q.state, left, fresh, bad, old, lang].join() : ''; el.hidden = !on; if (key === goalKey) return; goalKey = key; if (!on) return;
  el.className = q.state > 0 ? 'won' : q.state < 0 ? 'lost' : ''; const r = RANKS[RARE];
  el.innerHTML = (old ? '' : `<b>${q.state > 0 ? T(['Xong nhiệm vụ', 'Goal complete']) : q.state < 0 ? T(['Hỏng nhiệm vụ', 'Goal missed']) : T(['Nhiệm vụ', 'Goal'])}</b> <span>${goalText(q)}</span>${left ? ` <b class="n">${left}</b>` : ''}${fresh && q.n >= GOAL_FROM ? `<br><i style="color:${r.c}">${T(['Thưởng: súng bậc Hiếm trở lên', 'Reward: a Rare gun or better'])}</i>` : ''}`) + (bad && !old ? '<br>' : '') + bad;
}
