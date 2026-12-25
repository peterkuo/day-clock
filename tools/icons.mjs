// Original minimalist Muji-style desk calendar clock icon for Day Clock.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function mix(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  return Math.round(a + (b - a) * k);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (!len2) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function renderIcon(n) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const bg = [0xf5, 0xf3, 0xec];     // Muji warm paper
  const card = [0xfb, 0xfa, 0xf5];   // Crisp card face
  const topBar = [0x2e, 0x52, 0x40]; // Deep forest green calendar header
  const ring = [0x23, 0x2b, 0x26];   // Charcoal ink
  const amber = [0xc9, 0x82, 0x28];  // Warm day/night amber accent
  const border = [0xd6, 0xd0, 0xc2];

  const pad = n * 0.11;
  const left = pad;
  const right = n - pad;
  const top = pad;
  const bottom = n - pad;
  const corner = n * 0.12;
  const barH = n * 0.19;
  const cx = n * 0.5;
  const cy = n * 0.585;
  const radius = n * 0.22;
  const stroke = Math.max(1.8, n * 0.036);

  for (let y = 0; y < n; y++) {
    const rowOff = y * (n * 3 + 1) + 1;
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let r = bg[0], g = bg[1], b = bg[2];

      // Rounded rectangle SDF for the desk calendar body
      const qx = Math.max(left + corner - px, px - (right - corner), 0);
      const qy = Math.max(top + corner - py, py - (bottom - corner), 0);
      const cardDist = Math.hypot(qx, qy) - corner + Math.min(0, Math.max(
        left + corner - px, px - (right - corner),
        top + corner - py, py - (bottom - corner)
      ));

      // Inside card
      const insideAlpha = Math.max(0, Math.min(1, 0.5 - cardDist));
      if (insideAlpha > 0) {
        let cr = card[0], cg = card[1], cb = card[2];
        if (py < top + barH) {
          const barBlend = Math.max(0, Math.min(1, (top + barH - py) + 0.5));
          cr = mix(cr, topBar[0], barBlend);
          cg = mix(cg, topBar[1], barBlend);
          cb = mix(cb, topBar[2], barBlend);
        } else if (Math.abs(cardDist) < Math.max(1, n * 0.012)) {
          cr = border[0]; cg = border[1]; cb = border[2];
        }
        r = mix(r, cr, insideAlpha);
        g = mix(g, cg, insideAlpha);
        b = mix(b, cb, insideAlpha);
      }

      // Clock ring + hands (10:10 calm posture) + warm amber center dot
      const dRing = Math.abs(Math.hypot(px - cx, py - cy) - radius) - stroke * 0.52;
      const dHour = distToSegment(px, py, cx, cy, cx - radius * 0.48, cy - radius * 0.34) - stroke * 0.56;
      const dMin = distToSegment(px, py, cx, cy, cx + radius * 0.58, cy - radius * 0.42) - stroke * 0.46;
      const inkDist = Math.min(dRing, dHour, dMin);
      const inkAlpha = Math.max(0, Math.min(1, 0.5 - inkDist));
      if (inkAlpha > 0) {
        r = mix(r, ring[0], inkAlpha);
        g = mix(g, ring[1], inkAlpha);
        b = mix(b, ring[2], inkAlpha);
      }

      const dDot = Math.hypot(px - cx, py - cy) - stroke * 0.72;
      const dotAlpha = Math.max(0, Math.min(1, 0.5 - dDot));
      if (dotAlpha > 0) {
        r = mix(r, amber[0], dotAlpha);
        g = mix(g, amber[1], dotAlpha);
        b = mix(b, amber[2], dotAlpha);
      }

      const idx = rowOff + x * 3;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
    }
  }

  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  writeFileSync('icons/app-' + n + '.png', renderIcon(n));
}
