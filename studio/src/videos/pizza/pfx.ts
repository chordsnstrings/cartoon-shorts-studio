// Effect cards for the AI-buys-nine-pizzas short (no text anywhere; plum ink, two-tone fills): a crossed-out bank card,
// top-view pizzas, thought bubbles (party + diets, flavours, nine boxes, bigger dreams), a bank, a pizza shop,
// a padlock with hidden password dots, the spending gauge with its limit line.
import { Pen, INK, P2, rrect } from "./toon";

const rad = (d: number) => (d * Math.PI) / 180;
/** a bank card (256 x 256) crossed out by a fat red ring + slash */
export const fxNoCard = (p: Pen) => {
  p.poly(rrect(36, 74, 220, 186, 16), "#3a6fd8", 9);
  p.poly([[36, 100], [220, 100], [220, 122], [36, 122]], "#1f2a44", 0);
  p.poly(rrect(56, 136, 92, 164, 6), "#f2c43a", 5);
  p.stroke([[110, 156], [196, 156]], 8, "#9fbcf2");
  p.ell(128, 128, 104, 104, null, 30); p.ell(128, 128, 104, 104, null, 0);
  p.arc(128, 128, 104, 104, 0, 360, 30, INK); p.arc(128, 128, 104, 104, 0, 360, 18, "#e8483c");
  p.stroke([[54, 54], [202, 202]], 30, INK); p.stroke([[56, 56], [200, 200]], 18, "#e8483c");
};
/** a top-view pizza (256 x 256): 0 margherita, 1 pepperoni, 2 veggie */
export const fxPizza = (p: Pen, kind: number) => {
  p.ell(128, 128, 112, 112, "#e8b45e", 9);
  p.ell(128, 128, 94, 94, "#d8452f", 0);
  for (const [x, y, r] of [[96, 92, 20], [160, 100, 18], [118, 150, 22], [170, 160, 16], [80, 150, 14], [140, 60, 12]] as [number, number, number][]) p.ell(x, y, r, r * 0.85, "#fff4d6", 0);
  if (kind === 0) for (const [x, y] of [[110, 110], [150, 140], [92, 170], [168, 82]] as P2[]) p.ell(x, y, 12, 7, "#3f9a3a", 4, 0, 360, x);
  if (kind === 1) for (const [x, y] of [[100, 112], [152, 124], [124, 172], [176, 168], [80, 160], [138, 76], [186, 112]] as P2[]) { p.ell(x, y, 15, 15, "#a8302a", 4); p.dot(x - 4, y - 3, 3, "#d8604a"); }
  if (kind === 2) {
    for (const [x, y] of [[100, 110], [158, 128], [120, 170], [176, 82]] as P2[]) p.arc(x, y, 15, 12, 200, 520, 7, "#3f9a3a");
    for (const [x, y] of [[140, 92], [86, 150], [176, 170]] as P2[]) { p.ell(x, y, 10, 10, "#2b2630", 0); p.dot(x, y, 4, "#d8452f"); }
  }
  for (let i = 0; i < 6; i++) { const a = rad(i * 60 + 15); p.stroke([[128, 128], [128 + 94 * Math.cos(a), 128 + 94 * Math.sin(a)]], 4, "rgba(80,30,20,0.45)"); }
};
/** a closed pizza box seen from above at a slant: square lid + front edge, a pizza-slice badge on the lid */
export const pizzaBox = (p: Pen, x: number, y: number, s: number) => {
  p.poly([[x - 30 * s, y + 14 * s], [x + 30 * s, y + 14 * s], [x + 30 * s, y + 24 * s], [x - 30 * s, y + 24 * s]], "#d9c194", 4);
  p.poly([[x - 24 * s, y - 22 * s], [x + 24 * s, y - 22 * s], [x + 30 * s, y + 14 * s], [x - 30 * s, y + 14 * s]], "#f2e2c0", 5);
  p.poly([[x - 11 * s, y - 12 * s], [x + 11 * s, y - 12 * s], [x, y + 9 * s]], "#ffd84a", 3);
  p.stroke([[x - 11 * s, y - 12 * s], [x + 11 * s, y - 12 * s]], 5 * s, "#d89a4a");
  p.dot(x - 3 * s, y - 5 * s, 2.6 * s, "#d8452f"); p.dot(x + 3 * s, y + 1 * s, 2.6 * s, "#d8452f");
};
const icon = (p: Pen, kind: string, x: number, y: number, s: number) => {
  const S = (v: number) => v * s;
  if (kind === "balloon") {
    for (const [dx, c] of [[-26, "#ff5a7a"], [0, "#ffd84a"], [26, "#4fd0e8"]] as [number, string][]) {
      p.stroke([[x + S(dx), y + S(-6)], [x + S(dx * 0.3), y + S(56)]], 4, INK);
      p.ell(x + S(dx), y + S(-30) - Math.abs(dx) * 0.3 * s, S(22), S(27), c, 6);
    }
  } else if (kind === "cake") {
    p.poly(rrect(x - S(44), y - S(6), x + S(44), y + S(40), 8), "#f7c2d4", 6);
    p.poly(rrect(x - S(48), y + S(34), x + S(48), y + S(46), 4), "#ffffff", 5);
    for (const dx of [-24, 0, 24]) { p.stroke([[x + S(dx), y - S(6)], [x + S(dx), y - S(30)]], 7, "#7ab0f0"); p.ell(x + S(dx), y - S(38), S(6), S(9), "#ffb03a", 0); }
  } else if (kind === "leaf") {
    p.poly([[x - S(36), y + S(30)], [x - S(30), y - S(20)], [x + S(10), y - S(40)], [x + S(40), y - S(36)], [x + S(30), y + S(6)], [x - S(4), y + S(30)]], "#5ac46a", 6);
    p.stroke([[x - S(36), y + S(30)], [x + S(26), y - S(26)]], 5, "#2f7a3a");
  } else if (kind === "chili") {
    p.poly([[x - S(40), y - S(10)], [x - S(10), y - S(22)], [x + S(30), y - S(4)], [x + S(44), y + S(30)], [x + S(16), y + S(12)], [x - S(28), y + S(8)]], "#e8483c", 6);
    p.stroke([[x - S(40), y - S(10)], [x - S(52), y - S(26)]], 7, "#3f9a3a");
  } else if (kind === "house") {
    p.poly([[x - S(40), y + S(40)], [x - S(40), y - S(4)], [x, y - S(40)], [x + S(40), y - S(4)], [x + S(40), y + S(40)]], "#f6c96a", 6);
    p.poly([[x - S(48), y], [x, y - S(46)], [x + S(48), y], [x + S(40), y + S(4)], [x, y - S(32)], [x - S(40), y + S(4)]], "#d8453a", 5);
    p.poly(rrect(x - S(10), y + S(12), x + S(10), y + S(40), 3), "#8a3a3a", 4);
  } else if (kind === "car") {
    p.poly([[x - S(50), y + S(22)], [x - S(50), y + S(2)], [x - S(26), y - S(4)], [x - S(14), y - S(26)], [x + S(22), y - S(26)], [x + S(36), y - S(2)], [x + S(50), y + S(4)], [x + S(50), y + S(22)]], "#3a7ad8", 6);
    p.poly([[x - S(8), y - S(20)], [x + S(18), y - S(20)], [x + S(28), y - S(4)], [x - S(16), y - S(4)]], "#cfe6ff", 4);
    for (const dx of [-28, 28]) { p.ell(x + S(dx), y + S(24), S(12), S(12), "#2b2630", 5); p.dot(x + S(dx), y + S(24), S(4), "#c9ccd4"); }
  } else if (kind === "cart") {
    p.stroke([[x - S(54), y - S(30)], [x - S(40), y - S(30)], [x - S(26), y + S(20)], [x + S(38), y + S(20)], [x + S(48), y - S(16)], [x - S(34), y - S(16)]], 7, INK);
    for (const [dx, c] of [[-20, "#ff5a7a"], [2, "#ffd84a"], [24, "#5ac46a"]] as [number, string][]) p.poly(rrect(x + S(dx) - S(10), y - S(34), x + S(dx) + S(10), y - S(12), 3), c, 4);
    for (const dx of [-18, 30]) p.ell(x + S(dx), y + S(32), S(7), S(7), "#2b2630", 0);
  } else if (kind === "tv") {
    p.poly(rrect(x - S(46), y - S(30), x + S(46), y + S(26), 8), "#2b2f3a", 6);
    p.poly(rrect(x - S(36), y - S(22), x + S(36), y + S(18), 4), "#7ff6ff", 0);
    p.stroke([[x - S(16), y + S(40)], [x, y + S(26)], [x + S(16), y + S(40)]], 6, INK);
  }
};
/** thought bubble (640 x 520) with trailing dots toward the lower left (mirror flips them right).
 *  kind 0: party (k: 0 balloons+cake, 1 + leaf + chili); 1: flavours (n pizzas of 3); 2: n pizza boxes of 9 (3 x 3); 3: dreams (n of pizza/house/car/cart) */
export const fxThink = (p: Pen, kind: number, n: number, right = false) => {
  const g = p.g;
  if (right) { g.save(); g.translate(640, 0); g.scale(-1, 1); }
  const lobes: [number, number, number][] = [[200, 180, 120], [330, 130, 130], [460, 175, 120], [520, 290, 105], [420, 380, 120], [270, 385, 120], [140, 300, 110]];
  for (const [x, y, r] of lobes) p.ell(x, y, r, r * 0.86, "#ffffff", 9);
  for (const [x, y, r] of lobes) p.ell(x, y, r - 8, r * 0.86 - 8, "#ffffff", 0);
  p.ell(330, 270, 230, 160, "#ffffff", 0);
  p.ell(90, 450, 30, 26, "#ffffff", 8); p.ell(40, 500, 16, 14, "#ffffff", 7);
  if (right) g.restore();
  if (kind === 0) {
    icon(p, "balloon", 225, 225, 1.75); icon(p, "cake", 420, 215, 1.7);
    if (n >= 1) { icon(p, "leaf", 245, 375, 1.6); icon(p, "chili", 420, 370, 1.6); }
  } else if (kind === 1) {
    const g2 = p.g;
    for (let i = 0; i < Math.min(3, n); i++) {
      g2.save(); g2.translate(150 + i * 120, 190 + (i % 2) * 80); g2.scale(0.62, 0.62); fxPizza(p, i); g2.restore();
    }
  } else if (kind === 2) {
    for (let i = 0; i < Math.min(9, n); i++) {
      const c = i % 3, r = Math.floor(i / 3);
      pizzaBox(p, 225 + c * 95, 180 + r * 92, 1.3);
    }
  } else {
    const ks = ["pizza", "house", "car", "cart"];
    for (let i = 0; i < Math.min(4, n); i++) {
      const x = 230 + (i % 2) * 180, y = 195 + Math.floor(i / 2) * 150;
      if (ks[i] === "pizza") { p.g.save(); p.g.translate(x - 70, y - 70); p.g.scale(0.55, 0.55); fxPizza(p, 1); p.g.restore(); }
      else icon(p, ks[i], x, y, 1.45);
    }
  }
};
/** a bank (256 x 256): pediment, four columns, steps */
export const fxBank = (p: Pen) => {
  p.poly([[24, 92], [128, 26], [232, 92]], "#e9e4d6", 8);
  p.poly(rrect(36, 92, 220, 108, 2), "#d8d2c2", 6);
  for (let i = 0; i < 4; i++) p.poly(rrect(52 + i * 44, 112, 76 + i * 44, 196, 3), "#f4f1ea", 6);
  p.poly(rrect(30, 198, 226, 214, 2), "#d8d2c2", 6); p.poly(rrect(18, 214, 238, 232, 2), "#c9c2b0", 6);
  p.ell(128, 68, 14, 14, "#f2c43a", 5);
};
/** a pizza shop (256 x 256): striped awning, window with a pizza, door */
export const fxShop = (p: Pen) => {
  p.poly(rrect(34, 96, 222, 232, 6), "#f4ead6", 8);
  for (let i = 0; i < 6; i++) p.poly([[28 + i * 34, 60], [62 + i * 34, 60], [62 + i * 34, 104], [28 + i * 34, 104]], i % 2 ? "#ffffff" : "#e8483c", 0);
  p.poly(rrect(24, 56, 232, 106, 6), null, 8);
  p.poly(rrect(52, 124, 132, 196, 6), "#cfe6ff", 6);
  p.g.save(); p.g.translate(64, 132); p.g.scale(0.22, 0.22); fxPizza(p, 1); p.g.restore();
  p.poly(rrect(152, 128, 200, 232, 4), "#8a3a3a", 6);
};
/** a padlock (256 x 300) with four hidden password dots on a strip below */
export const fxLock = (p: Pen) => {
  p.arc(128, 104, 50, 56, 180, 360, 26, INK); p.arc(128, 104, 50, 56, 180, 360, 14, "#c9ccd4");
  p.poly(rrect(62, 100, 194, 210, 18), "#f2c43a", 9);
  p.ell(128, 146, 14, 14, INK, 0); p.poly([[121, 150], [135, 150], [140, 184], [116, 184]], INK, 0);
  p.poly(rrect(36, 228, 220, 286, 14), "#ffffff", 7);
  for (let i = 0; i < 4; i++) p.ell(68 + i * 40, 257, 12, 12, INK, 0);
};
/** the spending gauge (240 x 560): rounded tube, green fill k (0..1 of the tube), a red limit line at LIMIT with a tick */
export const LIMIT = 0.74;
export const fxGauge = (p: Pen, k: number, buzz = false) => {
  const top = 60, bot = 500, h = bot - top;
  p.poly(rrect(70, top - 10, 170, bot + 10, 46), "#eef3f8", 10);
  const y = bot - h * Math.min(1, k);
  if (k > 0.01) p.poly(rrect(84, Math.max(top + 4, y), 156, bot - 4, 34), k >= LIMIT - 0.01 ? "#f2c43a" : "#5ac46a", 0);
  const ly = bot - h * LIMIT;
  p.stroke([[40, ly], [200, ly]], 18, INK); p.stroke([[42, ly], [198, ly]], 9, "#e8483c");
  p.ell(220 - 4, ly, 14, 14, "#e8483c", 6);
  p.poly(rrect(70, top - 10, 170, bot + 10, 46), null, 10);
  if (buzz) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) p.stroke([[120 + s * (70 + i * 22), ly - 40], [120 + s * (82 + i * 22), ly - 64]], 7, INK);
  p.ell(120, bot + 34, 30, 22, "#f2c43a", 7); // coin base
};
