// Genera los íconos PNG de la PWA sin dependencias: anillo de calma con símbolo de pausa.
// Uso: node scripts/make-icons.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');

const BG = [0xf6, 0xe9, 0xda];
const RING = [0x3f, 0x7a, 0x5c];
const BARS = [0xb4, 0x53, 0x2f];

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgb) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 2; // RGB
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0; // filtro "none"
    rgb.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** Distancia con signo a un rectángulo redondeado centrado en (cx, cy). */
function roundedRect(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  return outside + Math.min(Math.max(qx, qy), 0) - r;
}

/** `scale` encoge el dibujo (los íconos "maskable" necesitan margen extra). */
function render(size, scale = 1) {
  const rgb = Buffer.alloc(size * size * 3);
  const SS = 4; // supermuestreo 4x4 para bordes suaves
  const c = 0.5;
  const ringR = 0.3 * scale;
  const ringT = 0.045 * scale;
  const barHW = 0.032 * scale;
  const barHH = 0.11 * scale;
  const barGap = 0.065 * scale;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let ring = 0;
      let bars = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = (x + (sx + 0.5) / SS) / size;
          const py = (y + (sy + 0.5) / SS) / size;
          const d = Math.hypot(px - c, py - c);
          if (Math.abs(d - ringR) <= ringT / 2) ring++;
          else if (
            roundedRect(px, py, c - barGap, c, barHW, barHH, barHW) <= 0 ||
            roundedRect(px, py, c + barGap, c, barHW, barHH, barHW) <= 0
          )
            bars++;
        }
      }
      const total = SS * SS;
      const a = ring / total;
      const b = bars / total;
      const i = (y * size + x) * 3;
      for (let ch = 0; ch < 3; ch++) {
        rgb[i + ch] = Math.round(BG[ch] * (1 - a - b) + RING[ch] * a + BARS[ch] * b);
      }
    }
  }
  return encodePng(size, rgb);
}

mkdirSync(OUT, { recursive: true });
const files = [
  ['icon-192.png', 192, 1],
  ['icon-512.png', 512, 1],
  ['maskable-512.png', 512, 0.8],
  ['apple-touch-icon.png', 180, 0.9],
  ['favicon-48.png', 48, 1.25],
];
for (const [name, size, scale] of files) {
  writeFileSync(join(OUT, name), render(size, scale));
  console.log(`icons/${name} (${size}x${size})`);
}
