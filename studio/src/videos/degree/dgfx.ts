// Effect cards of the degree short (all text-free): open diploma, flying mortarboard, confetti, below-average bar chart bubble, essay
// sheet, cue card, speech bubble, halo, lemonade ("refreshing"), closed book, cobweb comes from robot.ts.
import { Pen, INK, P2, rrect } from "./toon";

const scrib = (p: Pen, x0: number, x1: number, y: number, w: number, col: string, seed = 0) => {
  let x = x0; let k = seed; while (x < x1 - 14) { const n = Math.min(x1 - x, 34 + ((k * 37) % 30)); const pts: P2[] = []; for (let i = 0; i <= 6; i++) pts.push([x + (n * i) / 6, y + 3.5 * Math.sin(i * 2.2 + k)]); p.stroke(pts, w, col); x += n + 16; k++; }
};
/** open diploma (420 x 300): cream sheet, gold double border, mortarboard, scribble lines, red wax seal with ribbon tails */
export const fxDiploma = (p: Pen) => {
  p.poly(rrect(12, 14, 408, 286, 12), "#fff6dc", 12);
  p.path(rrect(32, 34, 388, 266, 6), true); p.g.strokeStyle = "#e0aa2e"; p.g.lineWidth = 9; p.g.stroke();
  const x = 210, y = 92, s = 52, col = "#2f4a86";
  p.poly([[x - 0.55 * s, y], [x + 0.55 * s, y], [x + 0.5 * s, y + 0.46 * s], [x, y + 0.62 * s], [x - 0.5 * s, y + 0.46 * s]], col, 5);
  p.poly([[x - s, y - 0.06 * s], [x, y - 0.5 * s], [x + s, y - 0.06 * s], [x, y + 0.36 * s]], col, 5);
  p.stroke([[x + 0.74 * s, y], [x + 0.76 * s, y + 0.5 * s]], 5, "#e0aa2e");
  scrib(p, 110, 320, 162, 12, "#4a4f66", 2); scrib(p, 78, 280, 196, 8, "#8a8fa6", 5); scrib(p, 78, 250, 222, 8, "#8a8fa6", 9);
  p.poly([[316, 222], [304, 282], [324, 268], [336, 284], [342, 226]], "#c8302c", 6); p.poly([[344, 226], [352, 284], [364, 268], [382, 278], [366, 220]], "#c8302c", 6);
  const st: P2[] = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 32 : 38; st.push([342 + r * Math.cos(a), 208 + r * Math.sin(a)]); }
  p.poly(st, "#f2c43a", 6); p.ell(342, 208, 18, 18, "#e0aa2e", 4);
};
/** flying mortarboard (256 x 220) */
export const fxCap = (p: Pen, col: string) => {
  p.poly([[74, 110], [182, 110], [176, 164], [128, 182], [80, 164]], col, 9);
  p.poly([[18, 96], [128, 44], [238, 96], [128, 144]], col, 9);
  p.stroke([[128, 94], [208, 108], [212, 170]], 12); p.stroke([[128, 94], [208, 108], [212, 170]], 6, "#f2c43a"); p.ell(212, 182, 10, 17, "#f2c43a", 5);
};
export const CONF = ["#ffd34d", "#ff6f91", "#5ad1c9", "#8f7bff", "#ffffff", "#ff9a3c"];
export const fxConfetti = (p: Pen, k: number) => p.poly([[4, 4], [60, 4], [60, 28], [4, 28]], CONF[k % CONF.length], 4);
/** speech bubble (tail lower right) with a bar chart: four tall green bars, one short red one with an arrow (440 x 420); k = the short bar popping */
export const fxBars = (p: Pen, k: number) => {
  p.poly([[300, 300], [372, 270], [404, 400]], "#ffffff", 12); p.ell(232, 182, 196, 162, "#ffffff", 12); p.poly([[310, 294], [364, 268], [362, 310], [336, 316]], "#ffffff", 0);
  p.stroke([[100, 268], [368, 268]], 10);
  const H = [128, 150, 0, 138, 160];
  H.forEach((h, i) => { const x = 110 + i * 52; if (h) p.poly([[x, 268 - h], [x + 38, 268 - h], [x + 38, 268], [x, 268]], "#5cc26a", 7); });
  const x = 214, h = 14 + 34 * k; p.poly([[x, 268 - h], [x + 38, 268 - h], [x + 38, 268], [x, 268]], "#f0473a", 7);
  if (k > 0.4) { p.stroke([[233, 92], [233, 176]], 30); p.poly([[200, 160], [266, 160], [233, 208]], "#f0473a", 8); p.stroke([[233, 92], [233, 164]], 16, "#f0473a"); }
};
/** essay sheet (300 x 380) with a few red ticks and a big heart */
export const fxSheet = (p: Pen, heart: boolean) => {
  p.poly([[14, 14], [286, 14], [286, 366], [14, 366]], "#fffdf6", 11);
  scrib(p, 70, 230, 56, 13, "#3b3f52", 1);
  for (let i = 0; i < 6; i++) scrib(p, 44, 250 - (i % 3) * 26, 104 + i * 40, 9, "#6a6f86", i * 3 + 2);
  if (heart) { const pts: P2[] = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); pts.push([206 + x * 3.6, 288 + y * 3.6]); } p.poly(pts, "#f0473a", 8); }
};
/** cue card with scribbles on a stick-free white board (380 x 270) */
export const fxCue = (p: Pen, n: number) => {
  p.poly(rrect(12, 12, 368, 258, 16), "#fff3c4", 12);
  for (let i = 0; i < n; i++) scrib(p, 46, 336 - (i % 2) * 60, 70 + i * 62, 17, "#2f4a86", i * 4 + 1);
};
/** speech bubble with the SAME scribbles (380 x 320); tail at the lower side (left = tail points down-left) */
export const fxSay = (p: Pen, n: number, left: boolean) => {
  const tx = left ? 80 : 300;
  p.poly([[tx - 26, 220], [tx + 34, 220], [tx + (left ? -30 : 34), 306]], "#ffffff", 11);
  p.poly(rrect(12, 12, 368, 240, 60), "#ffffff", 11); p.poly([[tx - 18, 222], [tx + 26, 222], [tx + 20, 240], [tx - 14, 240]], "#ffffff", 0);
  for (let i = 0; i < n; i++) scrib(p, 52, 326 - (i % 2) * 60, 68 + i * 54, 16, "#2f4a86", i * 4 + 1);
};
export const fxHalo = (p: Pen) => { p.ell(128, 64, 104, 36, null, 34); p.g.lineWidth = 18; p.g.strokeStyle = "#ffe066"; p.path(Array.from({ length: 49 }, (_, i) => [128 + 104 * Math.cos((i / 48) * 6.2832), 64 + 36 * Math.sin((i / 48) * 6.2832)] as P2), true); p.g.stroke(); };
/** tall iced lemonade with a straw and a lemon slice (260 x 340) */
export const fxLemon = (p: Pen) => {
  p.stroke([[150, 120], [196, 14]], 22); p.stroke([[150, 120], [196, 14]], 11, "#f0473a");
  const gl: P2[] = [[58, 86], [202, 86], [184, 322], [76, 322]];
  p.poly(gl, "#eaf7ff", 11); p.poly([[66, 128], [194, 128], [181, 314], [79, 314]], "#ffe25a", 0);
  for (const [x, y, r] of [[96, 150, 0.3], [140, 172, -0.2], [108, 206, 0.1]] as const) { const c = Math.cos(r), s = Math.sin(r); p.poly(([[-18, -18], [18, -18], [18, 18], [-18, 18]] as P2[]).map(([a, b]) => [x + a * c - b * s, y + a * s + b * c] as P2), "#ffffff", 5); }
  p.poly(gl, null, 11); p.ell(64, 84, 42, 42, "#ffd23c", 9); p.ell(64, 84, 27, 27, "#fff3a8", 0); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 4; p.stroke([[64 - 26 * Math.cos(a), 84 - 26 * Math.sin(a)], [64 + 26 * Math.cos(a), 84 + 26 * Math.sin(a)]], 4, "#ffd23c"); }
};
/** "shhh": finger-to-lips style mute badge drawn as a wink star (kept simple): sparkle burst line (256) */
export const fxBurstLines = (p: Pen, u: number) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2, r0 = 62 + 30 * u, r1 = r0 + 40 * (1 - u) + 6; p.stroke([[128 + r0 * Math.cos(a), 128 + r0 * Math.sin(a)], [128 + r1 * Math.cos(a), 128 + r1 * Math.sin(a)]], 18); p.stroke([[128 + r0 * Math.cos(a), 128 + r0 * Math.sin(a)], [128 + r1 * Math.cos(a), 128 + r1 * Math.sin(a)]], 9, "#ffd84a"); } };
/** a graduate from behind: shoulders of the gown, hair, mortarboard (300 x 300) */
export const fxBack = (p: Pen, k: number) => {
  const gown = ["#3f56a8", "#34488f", "#3f56a8", "#4a62b8"][k], hair = ["#3a2a26", "#8a4a2a", "#e0b060", "#5a3040"][k], skin = ["#f5c9a0", "#c99067", "#ffe2c2", "#ecd0b6"][k];
  p.poly([[40, 330], [52, 236], [100, 204], [200, 204], [248, 236], [260, 330]], gown, 10);
  p.poly([[128, 180], [172, 180], [176, 216], [124, 216]], skin, 7);
  p.ell(150, 134, 64, 62, hair, 10); if (k === 1) p.poly([[90, 130], [210, 130], [218, 232], [82, 232]], hair, 9);
  p.poly([[88, 100], [212, 100], [208, 124], [150, 134], [92, 124]], "#2b3f78", 8);
  p.poly([[34, 84], [150, 40], [266, 84], [150, 118]], "#3f56a8", 10);
  p.stroke([[150, 80], [66, 94], [62, 150]], 13); p.stroke([[150, 80], [66, 94], [62, 150]], 6, "#f2c43a"); p.ell(62, 160, 9, 16, "#f2c43a", 5);
};
/** the confession: a speech bubble (tail down-left) with the robot's face under a mortarboard (380 x 320) */
export const fxTell = (p: Pen) => {
  p.poly([[62, 216], [126, 216], [40, 308]], "#ffffff", 11); p.poly(rrect(12, 12, 368, 240, 60), "#ffffff", 11); p.poly([[72, 210], [116, 210], [100, 244], [78, 240]], "#ffffff", 0);
  p.poly(rrect(124, 78, 256, 212, 44), "#f4f1ea", 9); for (const x of [120, 260]) p.ell(x, 148, 10, 24, "#3fa7a0", 6);
  p.poly(rrect(142, 106, 238, 194, 28), "#1d2432", 6); p.arc(168, 146, 12, 10, 200, 340, 8, "#7ff6ff"); p.arc(212, 146, 12, 10, 200, 340, 8, "#7ff6ff"); p.arc(190, 164, 20, 12, 15, 165, 7, "#7ff6ff");
  p.poly([[98, 70], [190, 32], [282, 70], [190, 104]], "#3f56a8", 9); p.stroke([[190, 68], [258, 78], [262, 118]], 11); p.stroke([[190, 68], [258, 78], [262, 118]], 5, "#f2c43a");
};
