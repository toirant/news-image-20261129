// News image for Sunday 29 November 2026 — draws a newspaper front page in code.
// Node 22, standard library only, no network. Deterministic: same bytes every run.
// Run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { createHash } from "node:crypto";
import { join } from "node:path";

const W = 1024;
const H = 1024;

// ---------- tiny 5x7 bitmap font (uppercase A-Z, digits, punctuation) ----------
const GLYPHS: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
};

// ---------- canvas ----------
type RGB = [number, number, number];
const px = new Uint8Array(W * H * 3);

function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let yy = Math.max(0, y); yy < Math.min(H, y + h); yy++)
    for (let xx = Math.max(0, x); xx < Math.min(W, x + w); xx++) setPixel(xx, yy, c);
}
function hLine(x0: number, x1: number, y: number, c: RGB, t = 1): void {
  for (let yy = y; yy < y + t; yy++)
    for (let xx = Math.min(x0, x1); xx <= Math.max(x0, x1); xx++) setPixel(xx, yy, c);
}
function vLine(x: number, y0: number, y1: number, c: RGB, t = 1): void {
  for (let xx = x; xx < x + t; xx++)
    for (let yy = Math.min(y0, y1); yy <= Math.max(y0, y1); yy++) setPixel(xx, yy, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  for (let n = 0; n < 4000; n++) {
    fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}
function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++) {
      const dx = x - cx, dy = y - cy;
      if (dx * dx + dy * dy <= r * r) setPixel(x, y, c);
    }
}
function ring(cx: number, cy: number, r: number, c: RGB, t = 3): void {
  for (let y = cy - r - t; y <= cy + r + t; y++)
    for (let x = cx - r - t; x <= cx + r + t; x++) {
      const d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      if (Math.abs(d - r) <= t / 2) setPixel(x, y, c);
    }
}
function fillTriangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.min(x0, x1, x2), maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
  const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
  for (let y = minY; y <= maxY; y++)
    for (let x = minX; x <= maxX; x++) {
      const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d;
      const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d;
      const cc = 1 - a - b;
      if (a >= 0 && b >= 0 && cc >= 0) setPixel(x, y, c);
    }
}
// starburst: radiating spikes from a centre point
function burst(cx: number, cy: number, r: number, spikes: number, c: RGB): void {
  for (let i = 0; i < spikes; i++) {
    const a = (i / spikes) * Math.PI * 2;
    line(cx, cy, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), c, 3);
  }
  fillCircle(cx, cy, Math.max(3, Math.round(r / 4)), c);
}

// ---------- text ----------
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(x: number, y: number, s: string, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  for (let ci = 0; ci < up.length; ci++) {
    const g = GLYPHS[up[ci]] ?? GLYPHS[" "];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "1")
          fillRect(x + ci * 6 * scale + col * scale, y + r * scale, scale, scale, c);
  }
}
function drawTextCentered(cx: number, y: number, s: string, scale: number, c: RGB): void {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
}
function wrapText(s: string, maxWidth: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const trial = cur ? cur + " " + w : w;
    if (textWidth(trial, scale) <= maxWidth || !cur) cur = trial;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---------- palette ----------
const PAPER: RGB = [246, 241, 231];
const INK: RGB = [24, 24, 28];
const NAVY: RGB = [18, 32, 62];
const GOLD: RGB = [198, 154, 52];
const RED: RGB = [178, 34, 34];
const WHITE: RGB = [255, 255, 255];
const PANEL: RGB = [255, 255, 255];
const MUTED: RGB = [74, 74, 80];
const BLUE: RGB = [38, 84, 160];
const GREEN: RGB = [34, 120, 70];
const ORANGE: RGB = [214, 110, 30];

// ---------- pictograms (120x120 box at ix, iy) ----------
function iconBallot(ix: number, iy: number): void {
  // Spanish flag stripe + ballot box
  fillRect(ix + 8, iy + 6, 104, 10, RED);
  fillRect(ix + 8, iy + 16, 104, 12, GOLD);
  fillRect(ix + 8, iy + 28, 104, 10, RED);
  fillRect(ix + 28, iy + 52, 64, 48, BLUE);           // box
  fillRect(ix + 28, iy + 52, 64, 8, NAVY);            // lid
  fillRect(ix + 48, iy + 52, 24, 4, INK);             // slot
  fillRect(ix + 52, iy + 34, 16, 22, WHITE);          // ballot paper
  line(ix + 52, iy + 56, ix + 68, iy + 34, INK, 2);
  fillRect(ix + 56, iy + 40, 8, 8, RED);              // tick mark
}
function iconSchool(ix: number, iy: number): void {
  fillTriangle(ix + 10, iy + 58, ix + 60, iy + 14, ix + 110, iy + 58, RED); // roof
  fillRect(ix + 22, iy + 58, 76, 46, [232, 214, 176]); // walls
  fillRect(ix + 52, iy + 76, 16, 28, NAVY);            // door
  fillRect(ix + 30, iy + 66, 14, 12, BLUE);            // windows
  fillRect(ix + 76, iy + 66, 14, 12, BLUE);
  burst(ix + 96, iy + 26, 22, 8, GOLD);                // blast
}
function iconRings(ix: number, iy: number): void {
  ring(ix + 46, iy + 62, 26, GOLD, 6);
  ring(ix + 74, iy + 62, 26, GOLD, 6);
  burst(ix + 96, iy + 30, 20, 8, RED);
  fillRect(ix + 14, iy + 92, 92, 4, MUTED);
}
function iconMissile(ix: number, iy: number): void {
  line(ix + 22, iy + 96, ix + 88, iy + 30, [120, 120, 126], 10); // body
  fillTriangle(ix + 88, iy + 30, ix + 104, iy + 20, ix + 96, iy + 44, RED); // nose
  fillTriangle(ix + 22, iy + 96, ix + 12, iy + 104, ix + 30, iy + 106, ORANGE); // fins
  burst(ix + 96, iy + 26, 24, 10, GOLD); // interception burst
  line(ix + 16, iy + 108, ix + 60, iy + 108, MUTED, 3); // ground
}
function iconSatellite(ix: number, iy: number): void {
  ring(ix + 60, iy + 56, 46, BLUE, 2);                 // orbit
  fillRect(ix + 18, iy + 48, 26, 16, BLUE);            // left panel
  fillRect(ix + 76, iy + 48, 26, 16, BLUE);            // right panel
  fillRect(ix + 48, iy + 44, 24, 24, [200, 200, 205]); // body
  fillRect(ix + 54, iy + 50, 12, 12, GOLD);            // dish
  fillCircle(ix + 22, iy + 22, 3, GOLD);
  fillCircle(ix + 98, iy + 96, 3, GOLD);
  fillCircle(ix + 100, iy + 24, 2, GOLD);
  line(ix + 60, iy + 68, ix + 60, iy + 96, MUTED, 2);  // antenna
}
function iconPodiums(ix: number, iy: number): void {
  fillRect(ix + 16, iy + 30, 8, 26, BLUE);             // flag poles
  fillRect(ix + 96, iy + 30, 8, 26, BLUE);
  fillRect(ix + 24, iy + 30, 26, 16, [200, 220, 240]); // flags
  fillRect(ix + 76, iy + 30, 26, 16, [220, 235, 250]);
  fillRect(ix + 18, iy + 62, 34, 42, NAVY);            // left podium
  fillRect(ix + 68, iy + 62, 34, 42, RED);             // right podium
  fillRect(ix + 14, iy + 56, 42, 8, GOLD);             // tops
  fillRect(ix + 64, iy + 56, 42, 8, GOLD);
  line(ix + 52, iy + 60, ix + 68, iy + 60, INK, 3);    // handshake line
}

// ---------- stories ----------
type Story = { kicker: string; color: RGB; headline: string; detail: string; icon: (x: number, y: number) => void };
const STORIES: Story[] = [
  { kicker: "EUROPE", color: BLUE, headline: "SPAIN VOTES IN SNAP ELECTION",
    detail: "Polls favour the PP; a deal with Vox may decide the next government.",
    icon: iconBallot },
  { kicker: "ASIA", color: RED, headline: "BLAST BESIDE AFGHAN SCHOOL KILLS 10",
    detail: "110 hurt, most of them children, in Kunar province.",
    icon: iconSchool },
  { kicker: "ASIA", color: RED, headline: "MYANMAR STRIKES KILL 30 IN 3 DAYS",
    detail: "21 die at a wedding in Moe Bye, Shan state.",
    icon: iconRings },
  { kicker: "MIDDLE EAST", color: ORANGE, headline: "MISSILE AIMED AT RIYADH SHOT DOWN",
    detail: "Saudi defences intercept a Houthi cruise missile.",
    icon: iconMissile },
  { kicker: "TECH & SPACE", color: BLUE, headline: "SPACEX WINS OK FOR 1M SATELLITES",
    detail: "FCC approves Starmind, an AI data-centre network in orbit.",
    icon: iconSatellite },
  { kicker: "MIDDLE EAST", color: GREEN, headline: "NETANYAHU OFFERS RIVAL FIRST TURN AS PM",
    detail: "Unity-government talks with Eisenkot begin today.",
    icon: iconPodiums },
];

// ---------- draw the front page ----------
fillRect(0, 0, W, H, PAPER);

// masthead
fillRect(0, 0, W, 168, NAVY);
drawTextCentered(W / 2, 34, "THE WORLD IN ONE DAY", 5, WHITE);
drawTextCentered(W / 2, 104, "SUNDAY 29 NOVEMBER 2026", 4, GOLD);
fillRect(0, 168, W, 6, GOLD);

// six story panels, 2 columns x 3 rows
const MARGIN = 24, GUT = 16, PW = 480, PH = 248;
for (let i = 0; i < STORIES.length; i++) {
  const s = STORIES[i];
  const col = i % 2, row = Math.floor(i / 2);
  const x = MARGIN + col * (PW + GUT);
  const y = 190 + row * (PH + GUT);
  fillRect(x, y, PW, PH, PANEL);
  // border
  hLine(x, x + PW - 1, y, INK, 3); hLine(x, x + PW - 1, y + PH - 3, INK, 3);
  vLine(x, y, y + PH - 1, INK, 3); vLine(x + PW - 3, y, y + PH - 1, INK, 3);
  fillRect(x, y + 3, PW, 8, s.color); // accent bar
  // icon
  s.icon(x + 18, y + 34);
  // kicker + headline to the right of the icon
  drawText(x + 152, y + 34, s.kicker, 2, s.color);
  const head = wrapText(s.headline, PW - 152 - 20, 3);
  head.forEach((ln, li) => drawText(x + 152, y + 58 + li * 26, ln, 3, INK));
  // detail across the bottom
  const det = wrapText(s.detail, PW - 36, 2);
  det.forEach((ln, li) => drawText(x + 18, y + 168 + li * 18, ln, 2, MUTED));
  // thin rule above detail
  hLine(x + 18, x + PW - 18, y + 160, [200, 196, 186], 2);
}

// footer: three more stories, one line each
fillRect(0, 972, W, 52, NAVY);
drawText(24, 978, "FALKLANDS OIL: TRIBUNAL REJECTS ARGENTINA BID TO HALT SEA LION DRILLING", 2, WHITE);
drawText(24, 993, "FRANCE: GDP SHRINKS 0.2% IN Q3 - ECONOMY IN TECHNICAL RECESSION", 2, WHITE);
drawText(24, 1008, "LOS ANGELES: MAGNITUDE 5.0 QUAKE OFF THE COAST; NO MAJOR DAMAGE", 2, WHITE);

// ---------- PNG encode (RGB8, filter 0, zlib level 9) ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const png = encodePNG();
writeFileSync(join(outDir, "entry.png"), png);
console.log("wrote", join(outDir, "entry.png"), png.length, "bytes");
console.log("sha256", createHash("sha256").update(png).digest("hex"));
