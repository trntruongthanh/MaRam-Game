// Writes the avatar as PNG files into brand/. Run: node tools/avatar.js
const fs = require('fs'), path = require('path'), zlib = require('zlib'), root = path.join(__dirname, '..');
class Ctx { // just enough of a canvas for the pixel brush
  constructor(c) { this.c = c; }
  fillRect(x, y, w, h) { const { c } = this, v = [1, 3, 5].map(i => parseInt(this.fillStyle.length === 4 ? this.fillStyle[(i + 1) / 2].repeat(2) : this.fillStyle.slice(i, i + 2), 16)); for (let j = Math.max(0, y); j < Math.min(c.height, y + h); j++) for (let i = Math.max(0, x); i < Math.min(c.width, x + w); i++) c.px.set([...v, 255], (j * c.width + i) * 4); }
}
const document = { createElement: () => ({ set width(w) { this.w = w; }, get width() { return this.w; }, set height(h) { this.h = h; this.px = new Uint8Array(this.w * h * 4); }, get height() { return this.h; }, getContext() { return new Ctx(this); } }) };
const ART = new Function('document', fs.readFileSync(path.join(root, 'design/art.js'), 'utf8') + ';return ART')(document);
const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; };
function png(src, scale) { const W = src.width * scale, H = src.height * scale, raw = Buffer.alloc((W * 4 + 1) * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((y / scale | 0) * src.width + (x / scale | 0)) * 4; for (let k = 0; k < 4; k++) raw[y * (W * 4 + 1) + 1 + x * 4 + k] = src.px[i + k]; } const h = Buffer.alloc(13); h.writeUInt32BE(W); h.writeUInt32BE(H, 4); h[8] = 8; h[9] = 6; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]); }
fs.mkdirSync(path.join(root, 'brand'), { recursive: true });
for (const s of [1024, 512, 192, 64]) fs.writeFileSync(path.join(root, `brand/avatar-${s}.png`), png(ART.avatar(), s / 64));
console.log('ok');
