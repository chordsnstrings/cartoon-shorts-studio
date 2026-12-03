// Effect cards for the Emma short (all text-free): sound rings, jagged shriek waves, a gift box, a question mark,
// a phone-call icon, the makers' "can't do yet" clipboard, a paper plane.
import { Pen, INK, P2 } from "./toon";

/** three curved sound arcs opening to the right (256 x 256), k = 0..1 spread */
export const fxRings = (p: Pen, k: number) => {
  for (let i = 0; i < 3; i++) {
    const r = 40 + 34 * i + 18 * k, pts: P2[] = [];
    for (let a = -50; a <= 50; a += 10) pts.push([60 + r * Math.cos((a * Math.PI) / 180), 128 + r * Math.sin((a * Math.PI) / 180)]);
    p.stroke(pts, 18 - 3 * i, INK); p.stroke(pts, 9 - 2 * i, "#ffd84a");
  }
};
/** jagged shriek wave bolts (256 x 256), j = jitter seed */
export const fxZig = (p: Pen, j: number) => {
  for (let i = 0; i < 3; i++) {
    const y0 = 70 + 58 * i, pts: P2[] = [];
    for (let x = 20; x <= 236; x += 27) pts.push([x, y0 + ((x / 27 + i + j) % 2 ? -22 : 22) * (0.7 + 0.3 * Math.sin(j + i + x))]);
    p.stroke(pts, 18, INK); p.stroke(pts, 9, i === 1 ? "#ff2bd6" : "#21e6ff");
  }
};
/** wrapped present (256 x 256) */
export const fxGift = (p: Pen) => {
  p.poly([[50, 110], [206, 110], [206, 226], [50, 226]], "#ff5a7a", 10);
  p.poly([[40, 84], [216, 84], [216, 116], [40, 116]], "#ff7a96", 10);
  p.poly([[114, 84], [142, 84], [142, 226], [114, 226]], "#ffd84a", 8);
  p.ell(102, 66, 28, 18, "#ffd84a", 8, 0, 360, 20); p.ell(154, 66, 28, 18, "#ffd84a", 8, 0, 360, -20);
};
/** thought bubble (320 x 300) holding whatever draws after it */
export const fxBubble = (p: Pen) => {
  p.ell(170, 130, 140, 112, "#ffffff", 10);
  p.ell(46, 262, 18, 14, "#ffffff", 8); p.ell(80, 230, 26, 20, "#ffffff", 8);
};
/** fat question mark (256 x 256) */
export const fxQ = (p: Pen) => {
  const pts: P2[] = [];
  for (let a = 200; a <= 400; a += 12) pts.push([128 + 52 * Math.cos((a * Math.PI) / 180), 92 + 50 * Math.sin((a * Math.PI) / 180)]);
  pts.push([128, 150], [128, 172]);
  p.stroke(pts, 46, INK); p.stroke(pts, 26, "#ffd84a");
  p.ell(128, 215, 22, 22, "#ffd84a", 10);
};
/** handset with call waves (256 x 256) */
export const fxCall = (p: Pen) => {
  p.ell(128, 128, 112, 112, "#3fd16a", 10);
  const g = p.g; g.save(); g.translate(128, 132); g.rotate(-0.75);
  p.poly([[-62, -14], [62, -14], [62, 14], [-62, 14]], "#ffffff", 8);
  p.poly([[-70, -16], [-40, -16], [-40, 30], [-70, 30]], "#ffffff", 8); p.poly([[40, -16], [70, -16], [70, 30], [40, 30]], "#ffffff", 8);
  g.restore();
};
/** paper plane (256 x 256) */
export const fxPlane = (p: Pen) => {
  p.poly([[24, 120], [232, 40], [150, 220], [118, 150]], "#ffffff", 10);
  p.poly([[118, 150], [232, 40], [130, 200]], "#d6e4ff", 8);
};
/** the makers' "can't do yet" clipboard (420 x 560): rows = singing (note), long pause (pause bars), counting (bead row);
 *  marks: n rows crossed, hi = counting row highlighted 0..1 */
export const fxList = (p: Pen, n: number, hi: number) => {
  p.poly([[30, 40], [390, 40], [390, 540], [30, 540]], "#c98a4a", 12);
  p.poly([[60, 80], [360, 80], [360, 515], [60, 515]], "#fffdf6", 8);
  p.poly([[150, 20], [270, 20], [270, 70], [150, 70]], "#9aa3b8", 8);
  const rowY = [150, 280, 410];
  if (hi > 0) { p.g.globalAlpha = 0.6 * hi; p.poly([[70, 350], [350, 350], [350, 470], [70, 470]], "#ffd84a", 0); p.g.globalAlpha = 1; }
  // note
  p.ell(118, 182, 34, 25, INK, 0, 0, 360, -20); p.stroke([[148, 178], [148, 98]], 13); p.poly([[148, 98], [190, 116], [190, 140], [148, 122]], INK, 0);
  // pause
  p.poly([[96, 245], [124, 245], [124, 318], [96, 318]], INK, 0); p.poly([[142, 245], [170, 245], [170, 318], [142, 318]], INK, 0);
  // counting: beads on a rod
  p.stroke([[78, 410], [196, 410]], 8);
  for (let i = 0; i < 4; i++) p.ell(92 + i * 30, 410, 15, 19, ["#e8483c", "#3fd16a", "#3a64b8", "#ffd84a"][i], 6);
  
  const X = (cx: number, cy: number, s: number) => { p.stroke([[cx - s, cy - s], [cx + s, cy + s]], s * 0.5, INK); p.stroke([[cx - s, cy + s], [cx + s, cy - s]], s * 0.5, INK);
    p.stroke([[cx - s, cy - s], [cx + s, cy + s]], s * 0.28, "#e8483c"); p.stroke([[cx - s, cy + s], [cx + s, cy - s]], s * 0.28, "#e8483c"); };
  if (n > 0) X(300, rowY[0], 30);
  if (n > 1) X(300, rowY[1], 30);
  if (n > 2) X(290, rowY[2], 48);
};
