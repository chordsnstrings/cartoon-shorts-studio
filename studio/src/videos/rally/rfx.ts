// Props + effect cards for the rally short (no text anywhere): a badminton racket drawn into a character's hand, the
// shuttlecock, a light bulb, a "power" dial (knob turned down), confetti. Drawn with the same Pen (plum ink).
import { Pen, INK, P2, ellPts, rrect } from "./toon";

const rad = (d: number) => (d * Math.PI) / 180;
/** a racket held at hand point (hx, hy): ang = canvas degrees of the shaft (0 = pointing up, + = clockwise), s = size
 *  (1 = ~250 canvas units long). Orange grip, grey shaft, white oval frame with a string grid. */
export const drawRacket = (p: Pen, hx: number, hy: number, ang: number, s = 1, grip = "#ff7a2f") => {
  const a = rad(ang), dx = Math.sin(a), dy = -Math.cos(a), nx = Math.cos(a), ny = Math.sin(a);
  const at = (d: number, n = 0): P2 => [hx + dx * d * s + nx * n * s, hy + dy * d * s + ny * n * s];
  p.stroke([at(-20), at(62)], 24 * s, INK); p.stroke([at(-20), at(62)], 14 * s, grip);
  p.stroke([at(60), at(128)], 13 * s, INK); p.stroke([at(60), at(128)], 6 * s, "#9aa3b8");
  const c = at(184), rx = 44 * s, ry = 58 * s;
  const ring = ellPts(c[0], c[1], rx, ry, 0, 360, ang);
  p.clip(ring, () => {
    p.ell(c[0], c[1], rx, ry, "rgba(220,235,245,0.35)", 0, 0, 360, ang);
    for (let i = -3; i <= 3; i++) { p.stroke([at(126, i * 13), at(242, i * 13)], 4 * s, "#3a3550"); }
    for (let j = 0; j < 8; j++) { const d = 134 + j * 14.5; p.stroke([at(d, -50), at(d, 50)], 4 * s, "#3a3550"); }
  });
  p.poly(ring, null, 15 * s); p.ell(c[0], c[1], rx - 2 * s, ry - 2 * s, null, 0, 0, 360, ang);
  p.g.lineWidth = 7 * s; p.g.strokeStyle = "#f6f4ec"; p.path(ring, true); p.g.stroke();
  p.dot(hx, hy, 12 * s, INK);
};

/** the shuttlecock (128 x 192): cork at the top, white feather skirt opening downward */
export const fxShuttle = (p: Pen) => {
  const sk: P2[] = [[44, 64], [84, 64], [118, 176], [10, 176]];
  p.poly(sk, "#fbfaf4", 7);
  for (const x of [34, 52, 76, 94]) p.stroke([[64 + (x - 64) * 0.35, 66], [x, 172]], 3, "rgba(80,74,96,0.55)");
  p.stroke([[22, 140], [106, 140]], 5, "#e8483c");
  p.ell(64, 50, 26, 24, "#f2c43a", 7);
};
/** motion trail behind a flying shuttle (soft): a fading white streak (64 x 256), head at the top */
export const fxTrail = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(255,255,255,0.85)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(14, 0); g.lineTo(50, 0); g.lineTo(38, 256); g.lineTo(26, 256); g.closePath(); g.fill();
};
/** a light bulb with rays (256 x 256), on = 0..1 */
export const fxBulb = (p: Pen, on: number) => {
  if (on > 0.3) for (let i = 0; i < 7; i++) { const a = rad(-180 + i * 30); p.stroke([[128 + 92 * Math.cos(a), 112 + 92 * Math.sin(a)], [128 + 118 * Math.cos(a), 112 + 118 * Math.sin(a)]], 10, INK); }
  p.ell(128, 108, 64, 66, on > 0.3 ? "#ffe66b" : "#e9e6da", 9);
  p.poly(rrect(96, 166, 160, 206, 8), "#9aa3b8", 8);
  p.stroke([[100, 182], [156, 182]], 5, INK);
  p.ell(128, 214, 16, 8, INK, 0);
  if (on > 0.3) p.arc(104, 92, 22, 26, 200, 260, 8, "#fff8d8");
};
/** a big "power" dial (320 x 320): coloured arc from green (low) to red (high), needle at k 0..1, knob in the middle */
export const fxDial = (p: Pen, k: number) => {
  p.ell(160, 170, 140, 140, "#2b2f3a", 10);
  const seg = ["#5fe0a0", "#a8e05f", "#f2c43a", "#f08a2c", "#e8483c"];
  for (let i = 0; i < 5; i++) p.arc(160, 170, 108, 108, 150 + i * 48 + 2, 150 + (i + 1) * 48 - 2, 22, seg[i]);
  const a = rad(150 + 240 * k);
  p.stroke([[160, 170], [160 + 92 * Math.cos(a), 170 + 92 * Math.sin(a)]], 20, INK);
  p.stroke([[160, 170], [160 + 90 * Math.cos(a), 170 + 90 * Math.sin(a)]], 10, "#fbfaf4");
  p.ell(160, 170, 34, 34, "#eef1f5", 9);
  p.dot(160 + 18 * Math.cos(a), 170 + 18 * Math.sin(a), 7, INK);
};
/** a down arrow (192 x 256) */
export const fxArrowDown = (p: Pen) => p.poly([[66, 14], [126, 14], [126, 130], [176, 130], [96, 240], [16, 130], [66, 130]], "#5fe0c0", 9);
/** a confetti piece (64 x 64), colour index */
export const fxConfetti = (p: Pen, i: number) => {
  const c = ["#e8483c", "#f2c43a", "#3a8ee8", "#5fe0c0", "#ff7ad9"][i % 5];
  if (i % 2) p.poly([[8, 22], [56, 14], [58, 40], [10, 48]], c, 4); else p.ell(32, 32, 20, 20, c, 4);
};
