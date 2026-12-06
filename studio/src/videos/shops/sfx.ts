// Effect cards for the shops short (three AIs run real shops): flying banknotes, an ad billboard with a megaphone,
// toddler babble in a speech bubble (spirals, hearts, dots - no letters), a red hang-up handset, a tumbleweed, an empty
// santa throne, an empty cash box with a moth, a sale tick badge. No text anywhere. Same Pen (plum ink, two-tone fills).
import { Pen, INK, P2, rrect, ellPts } from "./toon";

const rad = (d: number) => (d * Math.PI) / 180;

/** a green banknote (256 x 160) seen at a flutter angle: k = -1..1 squashes it vertically */
export const fxBill = (p: Pen, k: number) => {
  const h = 62 * Math.max(0.18, Math.abs(k));
  p.poly(rrect(20, 80 - h, 236, 80 + h, 10), "#86d17f", 9);
  if (h > 24) {
    p.poly(rrect(40, 80 - h * 0.72, 216, 80 + h * 0.72, 6), null, 5);
    p.ell(128, 80, 30, h * 0.55, "#4f9f52", 6);
    for (const x of [62, 194]) p.dot(x, 80, Math.min(10, h * 0.18), "#4f9f52");
  }
};

/** an ad billboard on two posts with a megaphone + rays and three fake "stars" (360 x 400) */
export const fxAd = (p: Pen, wob: number) => {
  for (const x of [110, 250]) { p.stroke([[x, 250], [x, 392]], 24, INK); p.stroke([[x, 250], [x, 392]], 12, "#8a6a4a"); }
  const b: P2[] = rrect(24, 30, 336, 262, 16);
  p.poly(b, "#ffd84a", 11);
  p.poly(rrect(40, 46, 320, 246, 10), "#fff3c0", 0);
  // megaphone shouting to the right
  const cx = 120, cy = 140;
  p.poly([[cx - 50, cy - 22], [cx - 10, cy - 22], [cx + 60, cy - 66], [cx + 60, cy + 66], [cx - 10, cy + 22], [cx - 50, cy + 22]], "#e2453c", 8);
  p.poly(rrect(cx - 62, cy - 26, cx - 44, cy + 26, 6), "#f4f1ea", 6);
  for (let i = 0; i < 3; i++) { const r = 34 + i * 26 + 6 * wob; p.arc(cx + 70, cy, r, r, -40, 40, 10, INK); }
  // three little stars along the bottom
  for (let i = 0; i < 3; i++) {
    const sx = 104 + i * 76, sy = 222, st: P2[] = [];
    for (let j = 0; j < 10; j++) { const r = j % 2 ? 9 : 22, a = rad(-90 + j * 36); st.push([sx + r * Math.cos(a), sy + r * Math.sin(a)]); }
    p.poly(st, "#e2453c", 5);
  }
};

/** a speech bubble full of toddler babble: spirals, hearts, dots and a squiggle (420 x 320), tail to the lower left */
export const fxBabble = (p: Pen, u: number) => {
  const lobes: [number, number, number][] = [[130, 130, 96], [230, 100, 104], [320, 135, 92], [300, 205, 90], [180, 215, 96]];
  for (const [x, y, r] of lobes) p.ell(x, y, r, r * 0.8, "#ffffff", 9);
  p.poly([[110, 230], [70, 300], [160, 248]], "#ffffff", 9);
  for (const [x, y, r] of lobes) p.ell(x, y, r - 8, r * 0.8 - 8, "#ffffff", 0);
  p.ell(220, 160, 160, 100, "#ffffff", 0);
  p.poly([[116, 236], [86, 284], [150, 246]], "#ffffff", 0);
  const j = (i: number) => 5 * Math.sin(u * 14 + i * 2.1);
  // spiral
  const sp: P2[] = []; for (let i = 0; i < 40; i++) { const a = i * 0.42, r = 3 + i * 0.95; sp.push([118 + r * Math.cos(a), 140 + j(0) + r * Math.sin(a)]); }
  p.stroke(sp, 9, "#7b5ac9");
  // heart
  const hx = 214, hy = 120 + j(1), hp: P2[] = [];
  for (let i = 0; i <= 40; i++) { const t = (i / 40) * Math.PI * 2, x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); hp.push([hx + x * 1.9, hy + y * 1.9]); }
  const sp2: P2[] = []; for (let i = 0; i < 34; i++) { const a = -i * 0.45, r = 3 + i * 0.9; sp2.push([hx + r * Math.cos(a), hy + 6 + r * Math.sin(a)]); }
  p.stroke(sp2, 9, "#ff7aa8"); void hp;
  // dots + a wavy squiggle
  for (let i = 0; i < 3; i++) p.dot(290 + i * 22, 130 + j(2 + i), 9, "#3f7fbf");
  const sq: P2[] = []; for (let i = 0; i <= 24; i++) sq.push([150 + i * 8, 205 + 14 * Math.sin(i * 0.9 + u * 10)]);
  p.stroke(sq, 9, "#f08a2c");
  // a little star
  const st: P2[] = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 22, a = rad(-90 + i * 36 + u * 90); st.push([330 + r * Math.cos(a), 205 + r * Math.sin(a)]); }
  p.poly(st, "#ffd84a", 5);
};

/** a red phone handset going down with a jagged "cut" mark (256 x 256) */
export const fxHangUp = (p: Pen) => {
  p.ell(128, 128, 112, 112, "#e2453c", 10);
  const hs: P2[] = [[52, 150], [60, 118], [96, 104], [160, 104], [196, 118], [204, 150], [178, 158], [168, 136], [88, 136], [78, 158]];
  p.poly(hs, "#fbf8f2", 8);
  p.stroke([[128, 168], [128, 214]], 16, "#fbf8f2"); p.poly([[108, 200], [148, 200], [128, 226]], "#fbf8f2", 0);
};

/** a tumbleweed: a tangled brown ball of loops (256 x 256), a = roll angle */
export const fxTumble = (p: Pen, a: number) => {
  p.ell(128, 128, 100, 96, "rgba(176,128,78,0.35)", 0);
  for (let i = 0; i < 9; i++) {
    const b = a + i * 0.7, rx = 96 - (i % 3) * 14, ry = 40 + (i % 4) * 16;
    const pts = ellPts(128, 128, rx, ry, 0, 360, (b * 180) / Math.PI, 40);
    p.stroke(pts, 13, INK); p.stroke(pts, 6, i % 2 ? "#b4824e" : "#9a6a3a");
  }
  for (let i = 0; i < 16; i++) { // scraggly twigs poking out
    const b = a + i * 0.39 + 0.3 * Math.sin(i * 5.1), r0 = 70 + 18 * Math.sin(i * 2.3), r1 = r0 + 26 + 10 * Math.sin(i * 3.7);
    const tw: P2[] = [[128 + r0 * Math.cos(b), 128 + r0 * Math.sin(b)], [128 + r1 * Math.cos(b + 0.12), 128 + r1 * Math.sin(b + 0.12)]];
    p.stroke(tw, 11, INK); p.stroke(tw, 5, "#9a6a3a");
  }
};

/** an empty red santa throne, gold trim, a santa hat left on the seat (400 x 520), base at y 500 */
export const fxThrone = (p: Pen) => {
  const red = "#c73a33", dk = "#93261f", gold = "#f2c43a";
  for (const x of [96, 304]) p.poly(rrect(x - 14, 380, x + 14, 500, 6), gold, 7);
  p.poly([[80, 40], [200, 4], [320, 40], [320, 330], [80, 330]], red, 10);
  p.poly([[110, 70], [200, 40], [290, 70], [290, 310], [110, 310]], dk, 6);
  p.poly(rrect(56, 320, 344, 392, 14), red, 9);
  for (const x of [56, 300]) p.poly(rrect(x, 230, x + 44, 330, 14), red, 8);
  p.dot(200, 30, 14, gold); p.ell(200, 30, 14, 14, null, 5);
  // the hat on the seat
  p.poly([[150, 330], [196, 262], [250, 286], [266, 330]], "#e2453c", 7);
  p.poly(rrect(140, 318, 276, 342, 10), "#fbf8f2", 6);
  p.ell(256, 290, 16, 16, "#fbf8f2", 6);
};

/** an open, empty wooden cash box with a little moth fluttering out (300 x 300), u = flutter time */
export const fxCashBox = (p: Pen, u: number) => {
  p.poly([[50, 160], [250, 160], [236, 270], [64, 270]], "#a8743e", 9);
  p.poly([[66, 170], [234, 170], [224, 230], [76, 230]], "#5e3c1e", 0);
  p.poly([[50, 160], [250, 160], [270, 70], [70, 70]], "#c08a50", 9);
  // moth
  const mx = 150 + 26 * Math.sin(u * 3), my = 112 - 50 * ((u * 0.6) % 1), w = 0.5 + 0.5 * Math.abs(Math.sin(u * 22));
  if (my > 30) {
    for (const s of [-1, 1]) p.ell(mx + s * 18 * w, my - 4, 20 * w + 3, 14, "#e8e2d4", 5);
    p.ell(mx, my, 6, 13, "#8a7a68", 4);
  }
};

/** a round green tick badge for a sale (200 x 200) */
export const fxSale = (p: Pen) => {
  p.ell(100, 100, 84, 84, "#4fbf6a", 9);
  p.stroke([[58, 104], [88, 134], [144, 70]], 26, INK); p.stroke([[58, 104], [88, 134], [144, 70]], 14, "#ffffff");
};

/** a wrapped present with a sleigh-speed swoosh (300 x 260) */
export const fxDelivery = (p: Pen, u: number) => {
  for (let i = 0; i < 3; i++) { const y = 120 + i * 34, x0 = 20 + 18 * ((u * 4 + i * 0.3) % 1); p.stroke([[x0, y], [x0 + 70, y]], 10, "#cfe0ff"); }
  p.poly(rrect(110, 90, 270, 240, 10), "#3f7fbf", 9);
  p.poly(rrect(176, 90, 204, 240, 2), "#ffd84a", 5);
  p.poly(rrect(98, 72, 282, 112, 8), "#4f8fd9", 8);
  p.poly(rrect(176, 72, 204, 112, 2), "#ffd84a", 5);
  p.ell(170, 58, 26, 18, "#ffd84a", 6, 0, 360, -20); p.ell(210, 58, 26, 18, "#ffd84a", 6, 0, 360, 20);
};

/** a full burlap money sack with green bills peeking out (256 x 280) */
export const fxSack = (p: Pen) => {
  const sk = ellPts(128, 178, 86, 80);
  p.poly(sk, "#c8a46a", 9);
  p.poly([[104, 90], [152, 90], [162, 108], [94, 108]], "#c8a46a", 7);
  for (const [dx, rt] of [[-20, -0.35], [18, 0.3]] as [number, number][]) {
    const bc = Math.cos(rt), bs = Math.sin(rt), m = (u: number, v: number): P2 => [128 + dx + u * bc - v * bs, 96 + u * bs + v * bc];
    p.poly([m(-20, -50), m(20, -50), m(20, 4), m(-20, 4)], "#7ccf7a", 6); p.ell(m(0, -23)[0], m(0, -23)[1], 9, 9, "#4f9f52", 0);
  }
  p.band([[96, 104], [160, 104]], "#7a5a34", 9, 3);
};

/** a gold trophy cup (256 x 300) */
export const fxTrophy = (p: Pen) => {
  const gold = "#f2c43a", gd = "#c99a22";
  p.poly([[76, 286], [180, 286], [168, 252], [88, 252]], gd, 8);
  p.poly(rrect(110, 190, 146, 256, 6), gold, 7);
  for (const s of [-1, 1]) p.arc(128 + s * 82, 90, 34, 40, s < 0 ? 90 : -90, s < 0 ? 270 : 90, 14, INK);
  p.poly([[40, 30], [216, 30], [206, 110], [170, 170], [86, 170], [50, 110]], gold, 10);
  p.arc(110, 70, 30, 30, 200, 300, 9, "#fff3c0");
  const st: P2[] = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 26, a = rad(-90 + i * 36); st.push([128 + r * Math.cos(a), 100 + r * Math.sin(a)]); }
  p.poly(st, "#fff3c0", 5);
};
