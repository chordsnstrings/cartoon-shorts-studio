// Effect cards for the stubborn short (no text anywhere): a crowd row facing the lens (phones up, cheering), hearts and
// eye icons for the live stream, a red live dot with waves, a gold medal, a tape measure, a lightning bolt, a white towel,
// finish tape halves, sweat drops. Drawn with the same Pen (plum ink).
import { Pen, INK, P2, rrect } from "./toon";

const TOPS = ["#e8483c", "#2fa39a", "#f2c43a", "#7b5ac9", "#3a8ee8", "#ff7ad9", "#f08a2c", "#6ac46a"];
const HAIR = ["#2a2020", "#5a3b2a", "#3a2a2a", "#1e1a1e", "#6a4a32"];
const SKINS = ["#f5d2b0", "#e8c09a", "#c98f6a", "#8d5a3c", "#f0c8a0"];
const hsh = (i: number) => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };

/** a row of 5 spectators facing the lens (512 x 256): tops, round heads with hair, dot eyes + open smiles; some hold a
 *  phone up high (filming), others wave (up 0..1 bounces the arms on the beat) */
export const fxCrowdF = (p: Pen, v: number, up: number) => {
  for (let i = 0; i < 5; i++) {
    const x = 56 + i * 100 + (hsh(v * 9 + i) - 0.5) * 22, s = 0.84 + 0.22 * hsh(v * 5 + i), bob = (i + v) % 2 ? up * 8 : (1 - up) * 8;
    const base = 256, sh = base - 74 * s + bob, col = TOPS[Math.floor(hsh(v * 13 + i * 3) * TOPS.length)], hair = HAIR[Math.floor(hsh(v * 7 + i) * HAIR.length)];
    const skin = SKINS[Math.floor(hsh(v * 17 + i * 5) * SKINS.length)];
    const kind = hsh(v * 3 + i * 11), hy = sh - 36 * s;
    if (kind < 0.35) { // phone held up high
      const hx = x + 30 * s, py = sh - (118 + 10 * up) * s;
      p.stroke([[x + 22 * s, sh + 10], [hx, py + 14 * s]], 15 * s, INK); p.stroke([[x + 22 * s, sh + 10], [hx, py + 14 * s]], 9 * s, col);
      p.poly(rrect(hx - 11 * s, py - 20 * s, hx + 11 * s, py + 16 * s, 4 * s), "#2b2f3a", 4);
      p.dot(hx, py + 16 * s, 9 * s, skin); p.ell(hx, py + 16 * s, 9 * s, 9 * s, null, 3);
    } else if (kind < 0.8) for (const sd of [-1, 1]) { // both arms up, waving
      const ax = x + sd * 30 * s, ay = sh + 8, k = 0.55 + 0.45 * up;
      const hx = x + sd * (46 + 12 * k) * s, hy2 = sh - (64 + 46 * k) * s;
      p.stroke([[ax, ay], [hx, hy2]], 15 * s, INK); p.stroke([[ax, ay], [hx, hy2]], 9 * s, col);
      p.dot(hx, hy2, 10 * s, skin); p.ell(hx, hy2, 10 * s, 10 * s, null, 3);
    }
    p.poly(rrect(x - 40 * s, sh, x + 40 * s, base + 30, 26 * s), col, 5);
    p.ell(x, hy, 32 * s, 35 * s, skin, 5);
    p.poly([[x - 33 * s, hy - 4 * s], [x - 30 * s, hy - 26 * s], [x - 12 * s, hy - 38 * s], [x + 14 * s, hy - 38 * s], [x + 31 * s, hy - 24 * s], [x + 33 * s, hy - 6 * s], [x + 18 * s, hy - 18 * s], [x - 16 * s, hy - 16 * s]], hair, 4);
    for (const sd of [-1, 1]) p.dot(x + sd * 10 * s, hy + 2 * s, 4 * s, INK);
    p.ell(x, hy + 16 * s, 9 * s, 7 * s, "#7a2a3a", 3);
  }
};

/** a heart (256 x 256) */
export const fxHeart = (p: Pen, col = "#ff4f7a") => {
  const pts: P2[] = [];
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); pts.push([128 + x * 6.6, 120 + y * 6.6]); }
  p.poly(pts, col, 9);
  p.ell(92, 92, 14, 9, "rgba(255,255,255,0.55)", 0);
};
/** an eye icon (viewers) on a white bubble (256 x 256) */
export const fxEye = (p: Pen) => {
  p.ell(128, 128, 104, 104, "#ffffff", 8);
  const lid: P2[] = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * (i / 24); lid.push([128 - 72 * Math.cos(a), 128 - 42 * Math.sin(a)]); }
  for (let i = 0; i <= 24; i++) { const a = Math.PI * (i / 24); lid.push([128 + 72 * Math.cos(a), 128 + 42 * Math.sin(a)]); }
  p.poly(lid, "#e8f2ff", 7); p.ell(128, 128, 28, 28, "#3a8ee8", 6); p.ell(128, 128, 12, 12, INK, 0); p.ell(120, 120, 6, 6, "#ffffff", 0);
};
/** a red live dot with broadcast waves (256 x 256) */
export const fxLive = (p: Pen, u: number) => {
  p.ell(128, 128, 34, 34, "#ff3b4a", 8);
  for (let i = 0; i < 2; i++) { const r = 62 + i * 34 + 10 * u; p.arc(128, 128, r, r, -40, 40, 10, "#ff3b4a"); p.arc(128, 128, r, r, 140, 220, 10, "#ff3b4a"); }
};
/** a gold medal on a red ribbon (200 x 300), hanging from the top centre */
export const fxMedal = (p: Pen) => {
  p.poly([[60, 0], [100, 150], [140, 0], [118, 0], [100, 110], [82, 0]], "#e8483c", 6);
  p.ell(100, 200, 72, 72, "#f2c43a", 8); p.ell(100, 200, 50, 50, "#ffd84a", 5);
  const pts: P2[] = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 14 : 32, a = (-90 + i * 36) * Math.PI / 180; pts.push([100 + r * Math.cos(a), 200 + r * Math.sin(a)]); }
  p.poly(pts, "#f7b52a", 4);
};
/** a yellow tape measure with a very short tape pulled out (320 x 200) */
export const fxTape = (p: Pen, k: number) => {
  const L = 30 + 110 * k;
  p.poly(rrect(140, 128, 150 + L, 152, 3), "#ffe07a", 5);
  for (let x = 156; x < 150 + L; x += 14) p.stroke([[x, 128], [x, 138]], 3, INK);
  p.poly(rrect(150 + L - 4, 116, 150 + L + 10, 160, 3), "#8a909c", 5);
  p.poly(rrect(20, 56, 164, 184, 28), "#f2c43a", 8);
  p.ell(92, 120, 22, 22, "#ffe07a", 5); p.ell(92, 120, 7, 7, INK, 0);
  p.poly(rrect(40, 168, 80, 190, 6), "#e8483c", 5);
};
/** a lightning bolt (200 x 300) */
export const fxBolt = (p: Pen) => p.poly([[118, 8], [36, 166], [96, 166], [70, 292], [168, 112], [106, 112], [142, 8]], "#ffd84a", 9);
/** a white towel, flying (256 x 256), flap 0..1: a floppy cloth with a wavy hem, a fold shadow and two blue stripes */
export const fxTowel = (p: Pen, flap: number) => {
  const w = 14 * Math.sin(flap * Math.PI * 2), pts: P2[] = [];
  for (let i = 0; i <= 8; i++) pts.push([30 + i * 25, 70 + w * Math.sin(i * 0.8) - 10 * Math.sin(i * 0.4)]);
  for (let i = 8; i >= 0; i--) pts.push([40 + i * 23, 190 + w * Math.cos(i * 0.9) + 8 * Math.sin(i * 1.3)]);
  p.poly(pts, "#f6f4ee", 8);
  p.stroke([[60, 100], [150, 120], [205, 112]], 10, "#dcd8ce");
  p.stroke([[40, 160 + w * 0.3], [128, 166 - w * 0.3], [220, 160 + w * 0.3]], 9, "#7fb2e6");
  p.stroke([[38, 175 + w * 0.3], [128, 181 - w * 0.3], [222, 175 + w * 0.3]], 5, "#7fb2e6");
};
/** one half of the broken finish tape, fluttering (256 x 64) */
export const fxTapeEnd = (p: Pen, flap: number) => {
  const pts: P2[] = [];
  for (let i = 0; i <= 12; i++) { const x = 8 + i * 20, y = 32 + 10 * Math.sin(i * 0.9 + flap * 6) * (i / 12); pts.push([x, y]); }
  p.stroke(pts, 20, INK); p.stroke(pts, 12, "#f4f1ea"); p.stroke(pts.map(([x, y]) => [x, y] as P2), 4, "#e8483c");
};
/** the unbroken finish tape across the lane (512 x 64) */
export const fxTapeFull = (p: Pen) => { p.stroke([[4, 32], [508, 32]], 20, INK); p.stroke([[4, 32], [508, 32]], 12, "#f4f1ea"); p.stroke([[4, 32], [508, 32]], 4, "#e8483c"); };
/** a sweat drop (128 x 160) */
export const fxSweat = (p: Pen) => p.poly([[64, 10], [96, 90], [96, 112], [64, 148], [32, 112], [32, 90]], "#9ad8ff", 6);
