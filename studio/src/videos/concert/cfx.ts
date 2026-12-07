// Effect cards for the in-game concert short (no text anywhere): crowd rows of player avatars seen from behind, the
// flying domino mask, spyglass, treasure map, the record gauge with a crown line, city skylines, a game controller,
// sparkles, impact star, confetti. Drawn with the same Pen (plum ink).
import { Pen, INK, P2, rrect } from "./toon";

const AVA = ["#e8483c", "#2fa39a", "#f2c43a", "#7b5ac9", "#3a8ee8", "#ff7ad9", "#f08a2c", "#6ac46a"];
const HAIR = ["#2a2020", "#5a3b2a", "#e0b040", "#3a2a2a", "#c25a3a"];
const hsh = (i: number) => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };

/** a row of 5 player avatars seen from behind (512 x 256): hoodies, heads with hair, arms up on beat (up 0..1) */
export const fxCrowd = (p: Pen, v: number, up: number) => {
  for (let i = 0; i < 5; i++) {
    const x = 56 + i * 100 + (hsh(v * 9 + i) - 0.5) * 24, s = 0.86 + 0.22 * hsh(v * 5 + i), bob = (i + v) % 2 ? up * 10 : (1 - up) * 10;
    const base = 256, sh = base - 70 * s + bob, col = AVA[Math.floor(hsh(v * 13 + i * 3) * AVA.length)], hair = HAIR[Math.floor(hsh(v * 7 + i) * HAIR.length)];
    const armUp = hsh(v * 3 + i * 11) < 0.7;
    if (armUp) for (const sd of [-1, 1]) {
      const ax = x + sd * 30 * s, ay = sh + 8, k = 0.6 + 0.4 * up;
      const hx = x + sd * (44 + 10 * k) * s, hy = sh - (70 + 50 * k) * s;
      p.stroke([[ax, ay], [hx, hy]], 15 * s, INK); p.stroke([[ax, ay], [hx, hy]], 9 * s, col);
      p.dot(hx, hy, 10 * s, "#f5c9a0"); p.ell(hx, hy, 10 * s, 10 * s, null, 3);
    }
    p.poly(rrect(x - 40 * s, sh, x + 40 * s, base + 30, 26 * s), col, 5);
    p.ell(x, sh - 34 * s, 33 * s, 36 * s, hair, 5);
  }
};
/** the domino mask alone (256 x 128), flipping (spin squashes it horizontally) */
export const fxMask = (p: Pen, spin: number) => {
  const sx = Math.max(0.12, Math.abs(Math.cos(spin)));
  const X = (x: number) => 128 + (x - 128) * sx;
  const pts: P2[] = [[X(16), 60], [X(40), 30], [X(110), 34], [X(128), 50], [X(146), 34], [X(216), 30], [X(240), 60], [X(214), 98], [X(150), 96], [X(128), 78], [X(106), 96], [X(42), 98]];
  p.poly(pts, "#1c1a2a", 7);
  for (const sd of [-1, 1]) p.ell(X(128 + sd * 50), 64, 22 * sx, 15, "#f4f1ea", 4);
};
/** a brass spyglass (256 x 96), pointing right */
export const fxSpyglass = (p: Pen) => {
  p.poly([[16, 36], [96, 30], [96, 66], [16, 60]], "#8a5a34", 6);
  p.poly([[96, 26], [176, 22], [176, 74], [96, 70]], "#e0b040", 6);
  p.poly([[176, 18], [240, 14], [240, 82], [176, 78]], "#c99a30", 6);
  p.ell(240, 48, 10, 32, "#9ad8ff", 5);
};
/** a treasure map (256 x 200): parchment, dashed trail, a red star mark, a little palm */
export const fxMap = (p: Pen) => {
  p.poly([[10, 22], [246, 10], [238, 186], [18, 194]], "#f3dfae", 7);
  p.poly([[60, 120], [110, 70], [170, 80], [200, 140], [140, 170], [80, 160]], "#c9e6a0", 4);
  const tr: P2[] = [[40, 60], [70, 90], [100, 80], [130, 110], [160, 100], [178, 126]];
  for (let i = 0; i + 1 < tr.length; i++) p.stroke([tr[i], [(tr[i][0] + tr[i + 1][0]) / 2, (tr[i][1] + tr[i + 1][1]) / 2]], 6, "#8a5a34");
  const st: P2[] = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 9 : 20; st.push([186 + r * Math.cos(a), 134 + r * Math.sin(a)]); }
  p.poly(st, "#e8483c", 4);
};
/** the record gauge (384 x 960): a tall glass tube on a base, fill 0..1 of the inner height, a gold crown line at `line`;
 *  past the line the crown cracks (shards) */
export const fxGauge = (p: Pen, fill: number, line: number, broke: number) => {
  const x0 = 110, x1 = 274, y0 = 60, y1 = 860, ih = y1 - y0 - 30;
  p.poly(rrect(70, 860, 314, 930, 18), "#2a2240", 8);
  p.poly(rrect(x0, y0, x1, y1, 70), "#1d1a33", 10);
  const fy = y1 - 15 - ih * Math.min(1.02, fill);
  if (fill > 0.01) {
    p.poly(rrect(x0 + 18, Math.max(y0 + 16, fy), x1 - 18, y1 - 16, 52), "#7ff6ff", 0);
    p.poly(rrect(x0 + 18, Math.max(y0 + 16, fy), x0 + 58, y1 - 16, 20), "#e8fdff", 0);
    for (let i = 0; i < 6; i++) { const yy = y1 - 60 - i * 120; if (yy > fy + 20) p.ell(150 + (i % 2) * 70, yy, 12, 12, "#c8fbff", 0); }
  }
  for (let i = 1; i < 10; i++) { const yy = y1 - 15 - (ih * i) / 10; p.stroke([[x1 - 40, yy], [x1 - 18, yy]], 7, "#5a5a8a"); }
  const ly = y1 - 15 - ih * line;
  p.stroke([[x0 - 50, ly], [x1 + 50, ly]], 22, INK); p.stroke([[x0 - 46, ly], [x1 + 46, ly]], 13, "#f2c43a");
  if (broke < 0.05) {
    const cx = x1 + 70, cy = ly - 4;
    p.poly([[cx - 40, cy + 22], [cx - 46, cy - 26], [cx - 20, cy - 4], [cx, cy - 36], [cx + 20, cy - 4], [cx + 46, cy - 26], [cx + 40, cy + 22]], "#f2c43a", 7);
  }
  if (broke > 0) {
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (i - 3.5) * 0.42, d = 40 + 150 * broke, sx = x1 + 70 + Math.cos(a) * d * 0.9 - 60 * broke, sy = ly - 10 + Math.sin(a) * d * 0.8 + 90 * broke * broke;
      p.poly([[sx - 22, sy], [sx, sy - 18], [sx + 26, sy + 4], [sx + 2, sy + 16]], "#f2c43a", 5);
    }
  }
};
/** a city skyline silhouette (1024 x 512): towers with lit windows, one spire; v picks the layout */
export const fxSkyline = (p: Pen, v: number) => {
  const cols = ["#3a3466", "#463e78", "#2f2a58"];
  let x = 20;
  let i = 0;
  while (x < 1004) {
    const w = 70 + 70 * hsh(v * 17 + i), h = 140 + 300 * hsh(v * 31 + i * 7), y = 500 - h;
    p.poly([[x, 500], [x, y], [x + w, y], [x + w, 500]], cols[i % 3], 6);
    if (hsh(v * 5 + i) > 0.75) p.poly([[x + w / 2 - 6, y], [x + w / 2, y - 70], [x + w / 2 + 6, y]], cols[i % 3], 5);
    for (let r = y + 20; r < 480; r += 34) for (let c = x + 12; c < x + w - 16; c += 24) if (hsh(r * 0.13 + c * 0.71 + v) > 0.45) p.poly([[c, r], [c + 10, r], [c + 10, r + 16], [c, r + 16]], "#ffd84a", 0);
    x += w + 6; i++;
  }
};
/** a game controller (512 x 320): rounded body, d-pad, four buttons, two sticks */
export const fxController = (p: Pen) => {
  p.poly([[60, 120], [140, 70], [372, 70], [452, 120], [492, 250], [440, 296], [360, 240], [152, 240], [72, 296], [20, 250]], "#3a3466", 10);
  p.poly([[110, 140], [130, 140], [130, 120], [150, 120], [150, 140], [170, 140], [170, 160], [150, 160], [150, 180], [130, 180], [130, 160], [110, 160]], "#f4f1ea", 5);
  const bc = ["#7ff6ff", "#ff7ad9", "#ffd84a", "#6ac46a"];
  [[380, 120], [410, 150], [380, 180], [350, 150]].forEach(([x, y], i) => p.ell(x, y, 15, 15, bc[i], 5));
  for (const x of [205, 307]) p.ell(x, 200, 26, 26, "#22203a", 6);
};
/** confetti piece */
const CONF = ["#f2c43a", "#e8483c", "#7ff6ff", "#ff6ad5", "#6abf4a", "#ffffff"];
export const fxConf = (p: Pen, k: number) => p.poly([[4, 4], [60, 4], [60, 28], [4, 28]], CONF[k % CONF.length], 3);
/** four-point sparkle */
export const fxSparkle = (p: Pen, k: number, col = "#fff6c8") => {
  const s = 110 * k, w = 22 * k;
  p.poly([[128, 128 - s], [128 + w, 128 - w], [128 + s, 128], [128 + w, 128 + w], [128, 128 + s], [128 - w, 128 + w], [128 - s, 128], [128 - w, 128 - w]], col, Math.max(1, 8 * k));
};
/** impact star: fat jagged yellow-white burst with ink (512 x 512) */
export const fxPow = (p: Pen, t: number) => {
  const k = t < 0.3 ? 0.6 + 1.3 * t : 1 - 0.5 * (t - 0.3);
  const star = (R: number, r: number, n: number, rot: number): P2[] => Array.from({ length: n * 2 }, (_, i) => {
    const a = rot + (i * Math.PI) / n, rr = i % 2 ? r : R * (0.85 + 0.15 * Math.sin(i * 7.3));
    return [256 + rr * Math.cos(a), 256 + rr * Math.sin(a)] as P2;
  });
  p.poly(star(230 * k, 120 * k, 9, 0.2), "#ffd23c", 12);
  p.poly(star(140 * k, 72 * k, 9, 0.5), "#fff8d8", 0);
};
/** "?" free search icon: a magnifier ring (256 x 256), held upright */
export const fxLook = (p: Pen) => {
  p.ell(128, 100, 62, 62, "#bfe8ff", 12);
  p.stroke([[128, 168], [128, 240]], 22, INK); p.stroke([[128, 170], [128, 236]], 12, "#8a5a34");
};
