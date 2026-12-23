/**
 * Pure Node.js offline asset generator for IronVital.
 * Synthesizes crisp athletic WAV audio cues and flat 2D vector SVG/PNG brand icons
 * (Obsidian Slate #121619, Deep Steel Emerald #0F4C3A, Burnished Amber #D97706)
 * with zero external dependencies.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ASSETS_DIR = path.join(__dirname, '..', 'assets');
const AUDIO_DIR = path.join(ASSETS_DIR, 'audio');

fs.mkdirSync(AUDIO_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// WAV Synthesizer (16-bit PCM mono, 22050 Hz)
// ---------------------------------------------------------------------------
function writeWav(filename, durationSec, sampleFn) {
  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const raw = Math.max(-0.98, Math.min(0.98, sampleFn(t, durationSec)));
    buffer.writeInt16LE(Math.round(raw * 32767), 44 + i * 2);
  }

  fs.writeFileSync(path.join(AUDIO_DIR, filename), buffer);
}

const envPerc = (t, dur, attack = 0.015, decay = 4.2) => {
  if (t < 0 || t > dur) return 0;
  const att = Math.min(1, t / attack);
  const rel = Math.exp((-decay * Math.max(0, t - attack)) / Math.max(0.04, dur - attack));
  const tailFade = t > dur - 0.03 ? (dur - t) / 0.03 : 1;
  return att * rel * tailFade;
};

// Crisp double-strike emerald chime for completing a working set
writeWav('set_complete.wav', 0.55, (t) => {
  const a = t >= 0 ? envPerc(t, 0.28, 0.012, 5.0) * Math.sin(2 * Math.PI * 523.25 * t) : 0; // C5
  const b = t >= 0.12 ? envPerc(t - 0.12, 0.43, 0.012, 4.0) * Math.sin(2 * Math.PI * 659.25 * (t - 0.12)) : 0; // E5
  return 0.34 * (0.75 * a + b);
});

// Two-tone amber alert when 10 seconds of rest remain
writeWav('rest_warning.wav', 0.5, (t) => {
  const a = t < 0.22 ? envPerc(t, 0.22, 0.01, 4.5) * Math.sin(2 * Math.PI * 440 * t) : 0; // A4
  const b = t >= 0.22 ? envPerc(t - 0.22, 0.28, 0.01, 4.5) * Math.sin(2 * Math.PI * 440 * (t - 0.22)) : 0;
  return 0.26 * (a + b);
});

// Confident ascending triad signal when rest ends and next set begins
writeWav('rest_end.wav', 0.72, (t) => {
  const a = t >= 0 ? envPerc(t, 0.25, 0.01, 4.8) * Math.sin(2 * Math.PI * 440 * t) : 0; // A4
  const b = t >= 0.12 ? envPerc(t - 0.12, 0.28, 0.01, 4.5) * Math.sin(2 * Math.PI * 554.37 * (t - 0.12)) : 0; // C#5
  const c = t >= 0.24 ? envPerc(t - 0.24, 0.48, 0.01, 3.8) * Math.sin(2 * Math.PI * 659.25 * (t - 0.24)) : 0; // E5
  return 0.3 * (0.7 * a + 0.8 * b + c);
});

// Strong triumphant 4-note cadence for workout completion
writeWav('workout_complete.wav', 1.45, (t) => {
  const notes = [
    { start: 0.0, freq: 392.0, dur: 0.6 }, // G4
    { start: 0.16, freq: 493.88, dur: 0.65 }, // B4
    { start: 0.32, freq: 587.33, dur: 0.75 }, // D5
    { start: 0.5, freq: 783.99, dur: 0.95 }, // G5
  ];
  let sum = 0;
  for (const n of notes) {
    if (t >= n.start) {
      const lt = t - n.start;
      sum += envPerc(lt, n.dur, 0.015, 3.2) * (0.85 * Math.sin(2 * Math.PI * n.freq * lt) + 0.15 * Math.sin(4 * Math.PI * n.freq * lt));
    }
  }
  return 0.2 * sum;
});

// Tight metallic tick for 3-2-1 pre-roll & rest final seconds
writeWav('tick.wav', 0.12, (t, dur) => {
  const e = envPerc(t, dur, 0.006, 7.0);
  return e * 0.22 * (0.8 * Math.sin(2 * Math.PI * 820 * t) + 0.2 * Math.sin(2 * Math.PI * 1230 * t));
});

// ---------------------------------------------------------------------------
// Vector SVG Brand Icons (IronVital Hex-Shield Dumbbell Mark)
// ---------------------------------------------------------------------------
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" rx="220" fill="#121619"/>
  <polygon points="512,118 846,311 846,713 512,906 178,713 178,311" fill="#0F4C3A" opacity="0.95"/>
  <polygon points="512,158 810,331 810,693 512,866 214,693 214,331" fill="none" stroke="#D97706" stroke-width="18" opacity="0.9"/>
  <!-- Bold flat 2D dumbbell silhouette -->
  <rect x="330" y="476" width="364" height="72" rx="18" fill="#F6F8F7"/>
  <rect x="268" y="392" width="66" height="240" rx="18" fill="#F6F8F7"/>
  <rect x="208" y="424" width="48" height="176" rx="14" fill="#D97706"/>
  <rect x="690" y="392" width="66" height="240" rx="18" fill="#F6F8F7"/>
  <rect x="768" y="424" width="48" height="176" rx="14" fill="#D97706"/>
  <!-- Pulse / Vital chevron -->
  <path d="M432 512 L478 512 L502 454 L530 568 L554 512 L592 512" fill="none" stroke="#0F4C3A" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const adaptiveSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <polygon points="512,208 776,360 776,664 512,816 248,664 248,360" fill="#0F4C3A"/>
  <polygon points="512,240 748,376 748,648 512,784 276,648 276,376" fill="none" stroke="#D97706" stroke-width="16"/>
  <rect x="366" y="482" width="292" height="60" rx="14" fill="#F6F8F7"/>
  <rect x="316" y="416" width="52" height="192" rx="14" fill="#F6F8F7"/>
  <rect x="268" y="442" width="38" height="140" rx="12" fill="#D97706"/>
  <rect x="656" y="416" width="52" height="192" rx="14" fill="#F6F8F7"/>
  <rect x="718" y="442" width="38" height="140" rx="12" fill="#D97706"/>
  <path d="M448 512 L486 512 L506 466 L526 558 L546 512 L576 512" fill="none" stroke="#0F4C3A" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

fs.writeFileSync(path.join(ASSETS_DIR, 'icon.svg'), iconSvg);
fs.writeFileSync(path.join(ASSETS_DIR, 'adaptive-icon.svg'), adaptiveSvg);

// ---------------------------------------------------------------------------
// Minimal Pure-JS PNG Generator (RGBA, deflate)
// ---------------------------------------------------------------------------
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function createPng(size, pixelFn) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixelFn(x / size, y / size);
      const off = rowStart + 1 + x * 4;
      raw[off] = r;
      raw[off + 1] = g;
      raw[off + 2] = b;
      raw[off + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 6 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function inRoundedRect(x, y, cx, cy, hw, hh, r) {
  const dx = Math.max(Math.abs(x - cx) - (hw - r), 0);
  const dy = Math.max(Math.abs(y - cy) - (hh - r), 0);
  return dx * dx + dy * dy <= r * r;
}

function hexDist(dx, dy) {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  return Math.max(ax, ax * 0.5 + ay * 0.8660254);
}

const SLATE = [18, 22, 25, 255]; // #121619
const EMERALD = [15, 76, 58, 255]; // #0F4C3A
const AMBER = [217, 119, 6, 255]; // #D97706
const OFFWHITE = [246, 248, 247, 255]; // #F6F8F7

function renderIronVitalPixel(u, v, transparentBg = false, scale = 1.0) {
  const dx = (u - 0.5) / scale;
  const dy = (v - 0.5) / scale;
  let col = transparentBg ? [0, 0, 0, 0] : SLATE;

  // Pointy-top hexagon distance (rotate axes 90 deg)
  const hd = hexDist(dy, dx);
  if (hd < 0.36) {
    col = EMERALD;
    if (hd > 0.305 && hd < 0.325) {
      col = AMBER;
    }
  }

  // Flat 2D Dumbbell
  const bar = inRoundedRect(dx, dy, 0, 0, 0.175, 0.032, 0.012);
  const leftInner = inRoundedRect(dx, dy, -0.205, 0, 0.032, 0.118, 0.014);
  const rightInner = inRoundedRect(dx, dy, 0.205, 0, 0.032, 0.118, 0.014);
  const leftOuter = inRoundedRect(dx, dy, -0.268, 0, 0.022, 0.086, 0.01);
  const rightOuter = inRoundedRect(dx, dy, 0.268, 0, 0.022, 0.086, 0.01);

  if (bar || leftInner || rightInner) {
    col = OFFWHITE;
  }
  if (leftOuter || rightOuter) {
    col = AMBER;
  }

  // Vital pulse notch inside center bar
  const segs = [
    [-0.06, 0, -0.028, 0],
    [-0.028, 0, -0.01, -0.035],
    [-0.01, -0.035, 0.012, 0.035],
    [0.012, 0.035, 0.028, 0],
    [0.028, 0, 0.06, 0],
  ];
  for (const [x1, y1, x2, y2] of segs) {
    const vx = x2 - x1;
    const vy = y2 - y1;
    const len2 = vx * vx + vy * vy;
    const t = Math.max(0, Math.min(1, ((dx - x1) * vx + (dy - y1) * vy) / len2));
    const px = x1 + t * vx;
    const py = y1 + t * vy;
    if (Math.hypot(dx - px, dy - py) < 0.0085) {
      col = EMERALD;
      break;
    }
  }

  return col;
}

fs.writeFileSync(path.join(ASSETS_DIR, 'icon.png'), createPng(512, (u, v) => renderIronVitalPixel(u, v, false, 1.0)));
fs.writeFileSync(path.join(ASSETS_DIR, 'adaptive-icon.png'), createPng(512, (u, v) => renderIronVitalPixel(u, v, true, 0.8)));
fs.writeFileSync(path.join(ASSETS_DIR, 'splash-icon.png'), createPng(512, (u, v) => renderIronVitalPixel(u, v, true, 0.92)));
fs.writeFileSync(path.join(ASSETS_DIR, 'favicon.png'), createPng(64, (u, v) => renderIronVitalPixel(u, v, false, 1.05)));

console.log('Generated IronVital offline WAV audio cues and SVG/PNG brand assets.');
