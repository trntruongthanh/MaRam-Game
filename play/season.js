// What time of year it is in the game. Read by the home page (site.js) and by the game (play/).
// snow: snow on the home page, the poster and the title screen. Set it to false once winter is over.
// event: which event is on. It is the name of an entry in EVENTS (play/event.js); '' takes the event off the home page and the title screen.
const SEASON = { snow: true, event: 'noel' };
// what the home page and the title screen say about each event; the picture is ART.scene(name)
const EVENT_TEXT = {
  noel: {
    n: ['Đêm Noel xóm Thông', 'Christmas in Pine hamlet'], tag: ['Sự kiện Noel', 'Christmas event'],
    d: ['Ông Ba Bị giả làm ông già Noel, trộm sạch quà của xóm. Giành lại quà, treo lên cây thông cho sáng đèn rồi đánh đuổi ông ta.', 'The Sack Man has dressed up as Santa and stolen every present in the hamlet. Win them back, hang them on the tree until it shines, then drive him out.'],
    prize: ['Thắng lần đầu được Tuần Lộc đi theo mãi mãi', 'Your first win brings a Reindeer companion for good']
  }
};

// Draws falling snow on a canvas that is w x h pixels. Every flake is worked out from its number and the time, so nothing has to be remembered.
// x, y: how far the view has moved, many: 1 is ordinary snow, wind: sideways drift, edge: a thin shade so flakes also show on a light background
function snowfall(g, w, h, t, { x = 0, y = 0, many = 1, wind = 9, edge = false } = {}) {
  const wrap = (v, m) => ((v % m) + m) % m, n = Math.min(420, Math.round(w * h / 900 * many));
  for (let i = 0; i < n; i++) {
    const near = i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0, far = [.45, .75, 1.1][near]; // three layers: the nearer, the bigger and the faster
    const a = Math.round(wrap(i * 97.31 + Math.sin(t * (.5 + i % 5 * .13) + i * 1.7) * (5 + near * 4) + t * wind * far - x * far, w + 8)) - 4;
    const b = Math.round(wrap(i * 61.73 + i * i % 53 + t * (16 + near * 13 + i % 4 * 3) - y * far, h + 8)) - 4;
    if (edge && near) { g.globalAlpha = .28; g.fillStyle = '#4f7f9c'; g.fillRect(a, b + 1, near + 1, near + 1); }
    g.globalAlpha = [.55, .85, 1][near]; g.fillStyle = near ? '#ffffff' : '#d5e8f5';
    if (near < 2) g.fillRect(a, b, 1 + near, 1 + near); else { g.fillRect(a - 1, b, 3, 1); g.fillRect(a, b - 1, 1, 3); }
  }
  g.globalAlpha = 1;
}
