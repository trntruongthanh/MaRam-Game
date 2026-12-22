// Writes the avatar and the share picture as PNG files into brand/. Run: node tools/avatar.js
const fs = require('fs'), path = require('path'), zlib = require('zlib'), root = path.join(__dirname, '..');
class Ctx { // just enough of a canvas for the pixel brush
  constructor(c) { this.c = c; }
  fillRect(x, y, w, h) { const { c } = this, v = [1, 3, 5].map(i => parseInt(this.fillStyle.length === 4 ? this.fillStyle[(i + 1) / 2].repeat(2) : this.fillStyle.slice(i, i + 2), 16)); for (let j = Math.max(0, y); j < Math.min(c.height, y + h); j++) for (let i = Math.max(0, x); i < Math.min(c.width, x + w); i++) c.px.set([...v, 255], (j * c.width + i) * 4); }
  getImageData() { return { data: this.c.px.slice() }; }
  drawImage(s, dx, dy) { const { c } = this; for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) { const i = (y * s.width + x) * 4, u = x + dx, v = y + dy; if (s.px[i + 3] && u >= 0 && v >= 0 && u < c.width && v < c.height) c.px.set(s.px.subarray(i, i + 4), (v * c.width + u) * 4); } }
}
const document = { createElement: () => ({ set width(w) { this.w = w; }, get width() { return this.w; }, set height(h) { this.h = h; this.px = new Uint8Array(this.w * h * 4); }, get height() { return this.h; }, getContext() { return new Ctx(this); } }) };
const ART = new Function('document', fs.readFileSync(path.join(root, 'design/art.js'), 'utf8') + ';return ART')(document);
const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; };
function png(src, scale) { const W = src.width * scale, H = src.height * scale, raw = Buffer.alloc((W * 4 + 1) * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((y / scale | 0) * src.width + (x / scale | 0)) * 4; for (let k = 0; k < 4; k++) raw[y * (W * 4 + 1) + 1 + x * 4 + k] = src.px[i + k]; } const h = Buffer.alloc(13); h.writeUInt32BE(W); h.writeUInt32BE(H, 4); h[8] = 8; h[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]); }
fs.mkdirSync(path.join(root, 'brand'), { recursive: true });
for (const s of [1024, 512, 192, 64]) fs.writeFileSync(path.join(root, `brand/avatar-${s}.png`), png(ART.avatar(), s / 64));
// share picture, 300 x 158 pixels drawn four times larger
const share = document.createElement('canvas'); share.width = 300; share.height = 158; const g = share.getContext('2d'); ART.poster(g, 300, 158, 3, [150, 58, 54]);
const L = { M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'] };
const word = (w, x, y, k) => { for (const ch of w) { L[ch].forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') { g.fillStyle = ART.OUT; g.fillRect(x + i * k, y + j * k, k + 1, k); } })); x += 6 * k; } };
word('MA', 128, 17, 4); word('RAM', 116, 62, 4); g.fillStyle = ART.OUT; // then the breve and grave of Ằ
for (const [x, y, w, h] of [[142, 53, 3, 3], [144, 56, 12, 3], [155, 53, 3, 3], [147, 47, 3, 2], [150, 49, 3, 2]]) g.fillRect(x, y, w, h);
fs.writeFileSync(path.join(root, 'brand/share.png'), png(share, 4));
console.log('ok');
