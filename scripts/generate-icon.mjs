import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Pure-Node RGBA PNG + multi-size Windows ICO generator for Adobe Theme Studio v3.0
// Zero external native dependencies — creates a sharp unified red/obsidian geometric logo.

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const t = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function renderLogoRgba(size) {
  const buf = Buffer.alloc(size * size * 4);
  const s = size / 256;

  const setPx = (x, y, r, g, b, a = 255) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const i = (y * size + x) * 4;
    const sa = a / 255;
    const da = buf[i + 3] / 255;
    const oa = sa + da * (1 - sa);
    if (oa === 0) return;
    buf[i] = Math.round((r * sa + buf[i] * da * (1 - sa)) / oa);
    buf[i + 1] = Math.round((g * sa + buf[i + 1] * da * (1 - sa)) / oa);
    buf[i + 2] = Math.round((b * sa + buf[i + 2] * da * (1 - sa)) / oa);
    buf[i + 3] = Math.round(oa * 255);
  };

  // Rounded-rect distance helper
  const roundRectSdf = (px, py, cx, cy, hw, hh, rad) => {
    const dx = Math.abs(px - cx) - hw + rad;
    const dy = Math.abs(py - cy) - hh + rad;
    return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - rad;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x / s;
      const py = y / s;

      // Outer obsidian rounded square
      const d = roundRectSdf(px, py, 128, 128, 114, 114, 52);
      if (d <= 1.2) {
        const edgeA = Math.max(0, Math.min(1, 1.2 - d));
        const t = (px + py) / 512;
        const br = Math.round(28 * (1 - t) + 8 * t);
        const bg = Math.round(14 * (1 - t) + 5 * t);
        const bb = Math.round(18 * (1 - t) + 7 * t);
        // Subtle red radial glow top-left
        const gDist = Math.hypot(px - 88, py - 74);
        const glow = Math.max(0, 1 - gDist / 160) * 0.42;
        const r = Math.min(255, Math.round(br + 255 * glow));
        const g = Math.min(255, Math.round(bg + 26 * glow));
        const b = Math.min(255, Math.round(bb + 52 * glow));
        setPx(x, y, r, g, b, Math.round(edgeA * 255));

        // Crisp red border ring
        if (d > -7.5 && d <= -0.5) {
          const ringA = Math.min(1, Math.min(-0.5 - d, d + 7.5) * 0.85) * 0.88;
          setPx(x, y, 255, 36, 66, Math.round(ringA * 255));
        }
      }

      // Stylized "A" prism (two angled legs + crossbar) in crisp white
      const inLeftLeg =
        py >= 58 && py <= 174 &&
        Math.abs(px - (128 - (py - 58) * 0.46)) <= 13.5;
      const inRightLeg =
        py >= 58 && py <= 174 &&
        Math.abs(px - (128 + (py - 58) * 0.46)) <= 13.5;
      const inCross =
        py >= 129 && py <= 149 &&
        px >= 90 && px <= 166;
      if (inLeftLeg || inRightLeg || inCross) {
        setPx(x, y, 255, 255, 255, 250);
      }

      // Bottom vibrant red theme bar
      const bd = roundRectSdf(px, py, 128, 198, 66, 11.5, 11.5);
      if (bd <= 0.8) {
        const ba = Math.max(0, Math.min(1, 0.8 - bd));
        const bt = (px - 62) / 132;
        const rr = Math.round(255);
        const rg = Math.round(58 * (1 - bt) + 12 * bt);
        const rb = Math.round(88 * (1 - bt) + 46 * bt);
        setPx(x, y, rr, rg, rb, Math.round(ba * 255));
      }

      // Glowing accent swatch dot top-right
      const dotD = Math.hypot(px - 190, py - 68) - 18;
      if (dotD <= 1.0) {
        const da = Math.max(0, Math.min(1, 1.0 - dotD));
        setPx(x, y, 255, 36, 66, Math.round(da * 255));
      }
      const dotInner = Math.hypot(px - 190, py - 68) - 7;
      if (dotInner <= 0.8) {
        const ia = Math.max(0, Math.min(1, 0.8 - dotInner));
        setPx(x, y, 255, 255, 255, Math.round(ia * 240));
      }
    }
  }
  return buf;
}

function encodePng(size, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y++) {
    raw[y * (1 + size * 4)] = 0;
    rgba.copy(raw, y * (1 + size * 4) + 1, y * size * 4, (y + 1) * size * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function encodeIcoFromPngs(entries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // ICO
  header.writeUInt16LE(entries.length, 4);

  const dir = Buffer.alloc(16 * entries.length);
  let offset = 6 + dir.length;
  entries.forEach((e, idx) => {
    const o = idx * 16;
    dir[o] = e.size >= 256 ? 0 : e.size;
    dir[o + 1] = e.size >= 256 ? 0 : e.size;
    dir[o + 2] = 0;
    dir[o + 3] = 0;
    dir.writeUInt16LE(1, o + 4);
    dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(e.png.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += e.png.length;
  });

  return Buffer.concat([header, dir, ...entries.map((e) => e.png)]);
}

const outDir = path.resolve('assets/icons');
const brandDir = path.resolve('public/assets/brand');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(brandDir, { recursive: true });

const sizes = [16, 32, 48, 64, 128, 256];
const entries = sizes.map((sz) => ({ size: sz, png: encodePng(sz, renderLogoRgba(sz)) }));
const mainPng = entries[entries.length - 1].png;
const ico = encodeIcoFromPngs(entries);

fs.writeFileSync(path.join(outDir, 'icon.png'), mainPng);
fs.writeFileSync(path.join(outDir, 'app.ico'), ico);
fs.writeFileSync(path.join(brandDir, 'ats-logo.png'), mainPng);
console.log(`Generated unified Adobe Theme Studio icon.png (${mainPng.length} B) and multi-size app.ico (${ico.length} B)`);
