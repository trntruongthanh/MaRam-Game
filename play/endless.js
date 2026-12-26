// Endless mode: the nights after the fifteenth. It opens when a run is won and lasts until the hero falls.
// Read by game.js; names such as G, T, D, LAST_NIGHT and store belong to game.js.
const beyond = n => Math.max(0, n - LAST_NIGHT); // how many nights past the last one
// each night: health (hp) and damage (dm) are multiplied by this on top of the usual growth, monsters get faster (sp) up to fast, and many more come than the `from` of night 15
const ENDLESS = { hp: 1.1, dm: 1.06, sp: .025, fast: 1.4, many: 5, from: 115, boss: .25, bossDm: .1 };
// the three lands take turns, five nights each, and every fifth night brings the boss of that land
const ROUND = ['dinh', 'cho', 'tram'], bossOf = n => G?.event ? null : BOSS[n] || (n > LAST_NIGHT && n % 5 === 0 ? BOSS[(n - 1) % LAST_NIGHT + 1] : null);
const landOf = n => G?.event ? G.event.id : ROUND[Math.floor((n - 1) / 5) % 3];
const more = () => !G.event && (G.night < LAST_NIGHT || !!G.endless); // whether another night follows this one
const crowd = n => (n > LAST_NIGHT ? ENDLESS.from + ENDLESS.many * beyond(n) : nightCount(n) * early(n).crowd) * risky('crowd');
const pace = n => Math.max(.4, 2 - n * .2) * Math.max(.6, .97 ** beyond(n)); // seconds between monsters
const swell = n => ENDLESS.hp ** beyond(n), bite = n => ENDLESS.dm ** beyond(n), haste = n => Math.min(ENDLESS.fast, 1 + ENDLESS.sp * beyond(n));
const bossPower = n => 1 + ENDLESS.bossDm * beyond(n);
// later bosses start from the ogre's health, so the first two are not pushovers when they return
const bossHp = (k, n) => n > LAST_NIGHT ? FOES.chan.hp * { babi: .8, moc: .6, chan: 1 }[k] * (1 + ENDLESS.boss * beyond(n)) : FOES[k].hp;
const leaders = n => n > LAST_NIGHT ? Math.min(4, 2 + Math.floor(beyond(n) / 6)) : 1; // pack leaders a night
function planNight(n) { // endless nights are all special; decided one night ahead so the gate can tell
  if (n > LAST_NIGHT && !bossOf(n) && !G.moods[n]) G.moods[n] = pick(Object.keys(MOODS).filter(k => k !== G.moods[n - 1]));
}

// ---------- starting, and keeping the record ----------
const endlessRun = () => ({ ...saveData(), night: LAST_NIGHT + 1, endless: 1, k0: G.kills, hp: maxHp() }); // saved on winning, so it can be picked up later
function goEndless() { // back to the last dawn, with the shop open
  G.endless = 1; G.k0 = G.kills; mode = 'play'; closePanel(); toast(T(['Chế độ vô tận! Ghé cửa hàng sắm đồ rồi đi qua cổng làng sang đêm 16', 'Endless mode! Stock up at the shop, then walk through the gate to night 16']), 3600); sfx('vao_dem');
}
const RECORDS = 5, records = () => { try { const l = JSON.parse(store.get('endless')); return Array.isArray(l) ? l.filter(r => r && HEROES[r.h] && DIFF[r.d]) : []; } catch (e) { return []; } };
function dawnRecord() { // written every dawn, so leaving the game does not lose it; true when this night beats the old best
  const old = +store.get(bestKey(G.diff)) || 0; if (!G.endless || G.night <= old) return false; store.set(bestKey(G.diff), G.night); return G.fresh = 1;
}
function addRecord() { const me = { n: G.night, k: G.kills - (G.k0 || 0), h: G.hero, d: G.diff }; store.set('endless', JSON.stringify([...records(), me].sort((a, b) => b.n - a.n || b.k - a.k).slice(0, RECORDS))); }
const recordTable = () => { const l = records(); return l.length ? `<h3>${T(['Kỷ lục vô tận', 'Endless records'])}</h3><div class="folk">${l.map((r, i) => `<div>${pic('hero ' + r.h)}<span><b>${i + 1}. ${T(['Tới đêm ', 'Night '])}${r.n}</b><br>${T(['Hạ ', ''])}${r.k}${T([' con', ' beaten'])}, ${T(DIFF[r.d].t)}</span></div>`).join('')}</div>` : ''; };
