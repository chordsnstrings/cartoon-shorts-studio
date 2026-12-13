// Effect cards of the flip short (unlit, plum ink, no letters): safe shield with a heart, feather (light), snail
// (slow), calendar page, flexed arm, retry loop arrow, social post card, laundry basket, flying tee.
import { Pen, INK, mul, rrect, P2 } from "./toon";

const SH: [number, number, number] = [0.78, 0.78, 0.86];
/** 256 x 256: a rounded shield with a heart */
export const fxShield = (p: Pen) => {
  const s: P2[] = [[128, 18], [222, 50], [214, 140], [128, 238], [42, 140], [34, 50]];
  p.poly(s, "#5fc7a8", 12); p.poly([[128, 40], [200, 64], [194, 136], [128, 212]], mul("#5fc7a8", SH), 0);
  const h: P2[] = []; for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2, x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); h.push([128 + x * 3.6, 120 + y * 3.6]); }
  p.poly(h, "#ff6b8a", 9);
};
/** 256 x 256: a light feather drifting */
export const fxFeather = (p: Pen) => {
  const v: P2[] = [[60, 220], [90, 150], [130, 80], [190, 30], [206, 52], [180, 120], [130, 180], [80, 214]];
  p.poly(v, "#f6f2ff", 10);
  p.stroke([[52, 232], [196, 42]], 7, INK);
  for (let i = 1; i < 6; i++) { const x = 70 + i * 22, y = 210 - i * 28; p.stroke([[x, y], [x + 26, y - 4]], 4, "rgba(60,40,70,0.5)"); }
};
/** 320 x 240: a snail (slow) */
export const fxSnail = (p: Pen) => {
  p.poly([[30, 200], [250, 200], [290, 170], [300, 120], [272, 112], [262, 160], [60, 176]], "#a8d86a", 10);
  p.stroke([[282, 118], [270, 66]], 8, INK); p.stroke([[296, 120], [304, 70]], 8, INK); p.dot(270, 62, 11); p.dot(304, 66, 11);
  p.ell(150, 120, 86, 80, "#e8a04a", 12);
  p.arc(150, 120, 56, 52, 0, 300, 10, "#a8602a"); p.arc(150, 120, 26, 24, 0, 300, 9, "#a8602a");
};
/** 256 x 256: a calendar page with rings and one day circled */
export const fxCalendar = (p: Pen) => {
  p.poly(rrect(30, 50, 226, 230, 18), "#fbfaf4", 11); p.poly(rrect(30, 50, 226, 100, 18), "#e8483c", 0); p.stroke([[30, 100], [226, 100]], 8, INK);
  for (const x of [76, 180]) { p.stroke([[x, 30], [x, 70]], 18, INK); p.stroke([[x, 34], [x, 66]], 8, "#c9ccd2"); }
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) p.dot(66 + c * 42, 130 + r * 34, 8, r === 1 && c === 2 ? "#e8483c" : "rgba(60,40,70,0.45)");
  p.arc(150, 164, 26, 22, 0, 340, 7, "#e8483c");
};
/** 256 x 256: a flexed arm (strong) */
export const fxFlex = (p: Pen) => {
  // upper arm level, forearm up, a big round bicep bulge on top, fist at the top (strong)
  p.poly(rrect(30, 150, 170, 206, 26), "#e2cfae", 11);
  p.poly(rrect(130, 60, 186, 200, 26), "#e2cfae", 11);
  p.ell(96, 146, 52, 40, "#e2cfae", 11, 180, 360);
  p.ell(158, 54, 36, 32, "#77706c", 11);
  for (let i = 0; i < 3; i++) p.stroke([[210 + i * 8, 40 + i * 30], [236 + i * 6, 30 + i * 30]], 8, "#ffd84a");
};
/** 256 x 256: a loop arrow (retry / how many tries) */
export const fxRetry = (p: Pen) => {
  p.arc(128, 132, 82, 82, 40, 330, 30, INK); p.arc(128, 132, 82, 82, 40, 330, 16, "#ffd84a");
  const tip: P2[] = [[200, 60], [238, 128], [168, 118]]; p.poly(tip, "#ffd84a", 10);
};
/** 320 x 400: a social post card: avatar dot, a flexed arm next to a shield, a heart and a share arrow (no letters) */
export const fxPost = (p: Pen, likes = 0) => {
  p.poly(rrect(14, 14, 306, 386, 30), "#ffffff", 11);
  p.ell(62, 64, 26, 26, "#e2cfae", 7); p.poly(rrect(100, 52, 230, 66, 6), "rgba(60,40,70,0.25)", 0); p.poly(rrect(100, 74, 190, 86, 6), "rgba(60,40,70,0.15)", 0);
  p.poly(rrect(36, 112, 284, 300, 18), "#e8f3ff", 7);
  // shield + flexed arm inside the picture
  p.poly([[110, 140], [160, 156], [156, 222], [110, 268], [64, 222], [60, 156]], "#5fc7a8", 8);
  p.poly([[180, 270], [196, 230], [218, 214], [232, 176], [222, 158], [242, 150], [262, 168], [264, 200], [252, 222], [270, 230], [276, 262], [240, 280]], "#e2cfae", 8);
  const h: P2[] = []; for (let i = 0; i < 30; i++) { const t = (i / 30) * Math.PI * 2, x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); h.push([64 + x * 1.4, 340 + y * 1.4]); }
  p.poly(h, likes > 0 ? "#ff4a6a" : "#ffffff", 6);
  p.poly([[230, 324], [272, 340], [230, 358]], "#ffffff", 6);
};
/** 320 x 260: a wicker laundry basket full of colourful clothes (front) */
export const fxBasket = (p: Pen) => {
  for (const [x, y, c] of [[100, 70, "#3fb4a8"], [170, 56, "#f2c43a"], [230, 76, "#e85d75"], [140, 90, "#5a8fc2"]] as [number, number, string][]) p.ell(x, y, 54, 34, c, 8);
  const b: P2[] = [[20, 90], [300, 90], [272, 246], [48, 246]];
  p.poly(b, "#d9a45a", 11);
  for (let y = 120; y < 240; y += 28) p.stroke([[30 + (y - 90) * 0.18, y], [290 - (y - 90) * 0.18, y]], 5, "#a8743a");
  for (const s of [-1, 1]) p.poly(rrect(160 + s * 116 - 18, 104, 160 + s * 116 + 18, 132, 8), "#a8743a", 6);
};
/** 256 x 256: a teal tee, spread (mid-air) */
export const fxTee = (p: Pen) => {
  const t: P2[] = [[30, 80], [92, 40], [164, 40], [226, 80], [240, 136], [194, 144], [190, 226], [66, 226], [62, 144], [16, 136]];
  p.poly(t, "#3fb4a8", 11); p.arc(128, 42, 26, 16, 10, 170, 7, INK);
};
void mul;
