// Effect cards for the grenade short (no text anywhere; plum ink, two-tone fills): the blast flash, spark streaks,
// a battery-cell icon, coolant drops, a cartoon puff cloud (cream, never dark), a lock that springs open, a power icon.
import { Pen, INK, P2, rrect } from "./toon";

const rad = (d: number) => (d * Math.PI) / 180;

/** the blast flash (512 x 512): a fat jagged yellow-white star with an orange rim, t 0..1 (grows then thins) */
export const fxBlast = (p: Pen, t: number) => {
  const k = t < 0.25 ? 0.55 + 1.8 * t : 1 - 0.55 * (t - 0.25);
  const star = (R: number, r: number, n: number, rot: number): P2[] => Array.from({ length: n * 2 }, (_, i) => {
    const a = rot + (i * Math.PI) / n, rr = i % 2 ? r : R * (0.8 + 0.2 * Math.sin(i * 5.3));
    return [256 + rr * Math.cos(a), 256 + rr * Math.sin(a)] as P2;
  });
  p.poly(star(240 * k, 140 * k, 11, 0.1), "#ff8a2a", 10);
  p.poly(star(185 * k, 105 * k, 11, 0.35), "#ffd23c", 0);
  p.poly(star(110 * k, 70 * k, 9, 0.6), "#fff8d8", 0);
};
/** a spark streak (256 x 64): bright tapered dash, head on the right */
export const fxStreak = (p: Pen) => {
  p.poly([[8, 32], [200, 22], [248, 32], [200, 42]], "#fff1a8", 5);
  p.poly([[120, 32], [210, 27], [240, 32], [210, 37]], "#ffffff", 0);
};
/** a small grey metal shard (128 x 128), ink outlined */
export const fxShard = (p: Pen) => { p.poly([[20, 70], [70, 18], [112, 52], [84, 108], [40, 100]], "#8a909c", 8); p.poly([[44, 66], [70, 38], [92, 56]], "#c9ced6", 0); };
/** a battery cell icon (200 x 320): rounded body, terminal, a green band */
export const fxCell = (p: Pen) => {
  p.poly(rrect(78, 20, 122, 52, 8), "#9aa0ac", 8);
  p.poly(rrect(40, 44, 160, 300, 26), "#f4f2ea", 10);
  p.poly(rrect(52, 170, 148, 288, 16), "#5adf6a", 0);
  p.poly([[110, 80], [78, 150], [102, 150], [90, 210], [128, 128], [104, 128], [118, 80]], "#ffd23c", 6);
};
/** a coolant drop (128 x 160), blue with a highlight */
export const fxDrop = (p: Pen) => {
  const pts: P2[] = [[64, 10]];
  for (let i = 0; i <= 16; i++) { const a = rad(-40 + (260 * i) / 16); pts.push([64 + 46 * Math.cos(a), 104 + 46 * Math.sin(a)]); }
  p.poly(pts, "#4fb4f0", 7);
  p.ell(48, 100, 9, 15, "#e6f6ff", 0);
};
/** a cream cartoon puff cloud (300 x 300), u 0..1 (grows, thins); light grey shade only */
export const fxPoof = (p: Pen, u: number) => {
  const a = 1 - u * 0.8, r = 60 + 50 * u;
  p.g.save(); p.g.globalAlpha = a;
  p.ell(150, 170, r, r * 0.8, "#efe8dc", 0);
  p.ell(150 - r * 0.7, 185, r * 0.6, r * 0.5, "#e2dcd2", 0);
  p.ell(150 + r * 0.65, 180, r * 0.62, r * 0.52, "#f6f1e8", 0);
  p.ell(150 + r * 0.1, 140 - r * 0.3, r * 0.55, r * 0.5, "#fbf8f2", 0);
  p.g.restore();
};
/** a padlock (240 x 300); open 0..1 lifts the shackle and swings it */
export const fxLock = (p: Pen, open: number) => {
  const lift = 46 * open;
  p.g.save(); p.g.translate(150, 128 - lift); p.g.rotate(-0.5 * open); p.g.translate(-150, -128 + lift);
  p.arc(120, 128 - lift, 58, 70, 180, 360, 26, INK);
  p.arc(120, 128 - lift, 58, 70, 180, 360, 14, "#c9ced6");
  p.g.restore();
  p.poly(rrect(40, 130, 200, 280, 22), "#ffd23c", 10);
  p.ell(120, 196, 16, 16, INK, 0); p.poly([[112, 200], [128, 200], [124, 244], [116, 244]], INK, 0);
};
/** a power icon (256 x 256), green ring + bar */
export const fxPower = (p: Pen) => {
  p.ell(128, 128, 112, 112, "#fbfaf4", 10);
  p.arc(128, 136, 64, 64, -60, 240, 24, "#3fbf5a");
  p.poly(rrect(116, 40, 140, 132, 10), "#3fbf5a", 0);
};
/** a crack-alert ring (300 x 300) pulsing outwards, u 0..1 */
export const fxAlert = (p: Pen, u: number) => {
  const g = p.g;
  for (let k = 0; k < 2; k++) { const v = (u + k * 0.5) % 1; g.beginPath(); g.ellipse(150, 150, 30 + 110 * v, 30 + 110 * v, 0, 0, Math.PI * 2); g.strokeStyle = `rgba(255,214,60,${(1 - v).toFixed(3)})`; g.lineWidth = 16 * (1 - v) + 4; g.stroke(); }
  p.ell(150, 150, 22, 22, "#ff5a3c", 6);
};

// ---------------- garage short ----------------
/** a paper shopping bag with two handles (200 x 260) */
export const fxBag = (p: Pen) => {
  p.arc(100, 70, 34, 40, 180, 360, 10, INK);
  p.poly([[34, 70], [166, 70], [176, 246], [24, 246]], "#e8b36a", 9);
  p.poly([[34, 70], [166, 70], [168, 96], [32, 96]], "#d0944c", 0);
  p.ell(100, 165, 26, 26, "#e8483c", 0);
};
/** green target brackets round a spotted object (512 x 384) with a small dot in the middle; k 0..1 pops in */
export const fxTarget = (p: Pen, k: number) => {
  const s = 0.75 + 0.25 * k, cx = 256, cy = 192, w = 220 * s, h = 160 * s, L = 60 * s;
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const x = cx + sx * w, y = cy + sy * h, pts: P2[] = [[x - sx * L, y], [x, y], [x, y - sy * L]];
    p.stroke(pts, 30, INK); p.stroke(pts, 16, "#4cf07e");
  }
  p.ell(cx, cy, 14, 14, "#4cf07e", 6);
};
/** a soft scan cone from a ceiling camera (256 x 512): apex at the top, fading downwards */
export const fxScan = (p: Pen) => {
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, "rgba(120,255,170,0.55)"); gr.addColorStop(1, "rgba(120,255,170,0.0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(128, 0); g.lineTo(250, 512); g.lineTo(6, 512); g.closePath(); g.fill();
};
/** a hand-held remote with one big red stop button and a stub antenna (256 x 320) */
export const fxRemote = (p: Pen, lit = 0) => {
  p.poly(rrect(176, 20, 196, 92, 8), "#3a3f4c", 6);
  p.poly(rrect(56, 70, 200, 300, 30), "#4a5060", 10);
  p.poly(rrect(74, 92, 182, 140, 10), "#2b2f3a", 0);
  p.ell(128, 214, 52, 52, lit ? "#ff5a3c" : "#e0362a", 9);
  p.ell(114, 198, 16, 11, "#ffb3a6", 0);
};
/** a bay-light icon (256 x 256): a green lamp square with a glow ring */
export const fxBayIcon = (p: Pen) => {
  p.ell(128, 128, 104, 104, "#dcffe6", 0);
  p.poly(rrect(70, 70, 186, 186, 26), "#46e07a", 10);
  p.poly(rrect(92, 88, 140, 112, 8), "#c8ffd8", 0);
};
/** a "!" pip (200 x 300) */
export const fxBang = (p: Pen) => {
  p.poly([[70, 30], [130, 30], [116, 196], [84, 196]], "#ff5a3c", 10);
  p.ell(100, 250, 24, 24, "#ff5a3c", 8);
};
/** a short tyre skid mark decal (256 x 64), dark rubber streak */
export const fxSkid = (p: Pen) => { p.g.globalAlpha = 0.55; p.poly([[6, 26], [250, 20], [250, 44], [6, 38]], "#2b2630", 0); p.g.globalAlpha = 1; };
