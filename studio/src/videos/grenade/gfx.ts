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
