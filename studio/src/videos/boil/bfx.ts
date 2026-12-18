// Effect cards + icons of the boil short (all text-free): fine-print sheet, magnifier showing a water drop with a check,
// heat-down arrow, plate of spaghetti, boil-sensor badge, flat vibration ring for the glass, wobble lines, confetti bit.
import { Pen, INK, P2, rrect } from "./toon";

/** a long sheet of fine print (360 x 480): grey line bars only, a tiny water-drop at the top */
export const fxFinePrint = (p: Pen) => {
  p.poly(rrect(20, 20, 340, 460, 18), "#fffdf6", 10);
  for (let i = 0; i < 15; i++) { const y = 96 + i * 24, w = 230 - ((i * 37) % 5) * 22; p.poly(rrect(52, y, 52 + w, y + 9, 4), "#b9b3c4", 0); }
  p.poly(drop(180, 58, 0.22), "#4fb4f0", 4);
};
const drop = (cx: number, cy: number, s: number): P2[] => { const R = 120 * s, pts: P2[] = [[cx, cy - 1.7 * R]]; for (let a = -25; a <= 205; a += 10) { const r = (a * Math.PI) / 180; pts.push([cx + R * Math.cos(r), cy + R * Math.sin(r)]); } return pts; };
/** magnifier (320 x 400): lens shows a big water drop with a green check; handle points down-right, upright-ish */
export const fxLens = (p: Pen, k = 1) => {
  p.stroke([[220, 250], [292, 382]], 46); p.stroke([[220, 250], [292, 382]], 30, "#c98a52");
  p.ell(150, 150, 128, 128, "#eaf6ff", 14); p.ell(150, 150, 112, 112, null, 0);
  p.poly(drop(150, 140, 0.56 * k), "#3fa6ee", 8);
  p.ell(118, 112, 16, 22, "rgba(255,255,255,0.7)", 0);
  if (k > 0.5) { p.stroke([[188, 196], [214, 222], [262, 168]], 26); p.stroke([[188, 196], [214, 222], [262, 168]], 13, "#3fd16a"); }
};
/** fat blue down arrow (256 x 256) */
export const fxDown = (p: Pen) => p.poly([[94, 24], [162, 24], [162, 132], [222, 132], [128, 236], [34, 132], [94, 132]], "#5fb8ff", 12);
/** plate of spaghetti with a basil leaf (420 x 260) */
export const fxPlate = (p: Pen) => {
  p.ell(210, 150, 196, 78, "#fffdf6", 11); p.ell(210, 146, 150, 56, "#eef0f4", 0);
  for (let i = 0; i < 9; i++) { const a = i * 0.7; p.arc(210 + 26 * Math.cos(a), 128 + 12 * Math.sin(a), 70 - i * 4, 34 - i, 180 + i * 10, 360 + i * 10, 9, "#f2cf6a"); }
  p.ell(210, 112, 52, 24, "#e8604c", 7); p.ell(232, 96, 18, 10, "#4f8f3e", 5);
};
/** boil-sensor badge (300 x 300): a glowing disc with wave lines inside */
export const fxSensor = (p: Pen) => {
  p.ell(150, 150, 128, 128, "#22263a", 12); p.ell(150, 150, 98, 98, null, 0);
  for (const [r, c] of [[100, "#7ff6ff"]] as const) p.arc(150, 150, r, r, 0, 360, 9, c);
  const pts: P2[] = []; for (let x = 70; x <= 230; x += 8) pts.push([x, 150 + 34 * Math.sin((x - 70) * 0.078) * (1 - Math.abs(x - 150) / 110)]);
  p.stroke(pts, 22); p.stroke(pts, 11, "#ffd84a");
};
/** flat ring for the hob glass (256 x 256), k = 0..1 age (fades) */
export const fxRingFlat = (p: Pen, k: number) => {
  const a = Math.max(0, 1 - k); p.arc(128, 128, 110, 110, 0, 360, 10 * a + 2, `rgba(255,216,74,${0.95 * a})`);
};
/** wobble lines beside a trembling pot (128 x 256): three short curved ticks */
export const fxWobble = (p: Pen) => { for (let i = 0; i < 3; i++) { const y = 60 + i * 66; p.arc(30, y, 70, 30, -40, 40, 14); p.arc(30, y, 70, 30, -40, 40, 7, "#fff3b0"); } };
/** a confetti bit (64 x 64) */
export const fxConf = (p: Pen, c: string) => p.poly(rrect(10, 22, 54, 42, 6), c, 4);
void INK;
