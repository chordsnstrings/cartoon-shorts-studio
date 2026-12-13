// Effect cards for the arcade short (all text-free): six retro-game "app" icons, the golden master key, swamp bubbles,
// a red alarm siren with rays.
import { Pen, INK, P2, rrect } from "./toon";
import type { Game } from "./story";

const px = (p: Pen, rows: string[], x0: number, y0: number, s: number, col: string) =>
  rows.forEach((row, y) => [...row].forEach((b, x) => { if (b === "1") p.poly([[x0 + x * s, y0 + y * s], [x0 + (x + 1) * s, y0 + y * s], [x0 + (x + 1) * s, y0 + (y + 1) * s], [x0 + x * s, y0 + (y + 1) * s]], col, 0); }));

/** a rounded "game cartridge" icon (256 x 256) for each of the six games */
export const fxGame = (p: Pen, g: Game) => {
  const bg: Record<Game, string> = { tetris: "#2a2f6a", pong: "#14161c", frog: "#2f6a3a", inv: "#1c1440", break: "#1a2a4a", dungeon: "#3a3450" };
  p.poly(rrect(20, 20, 236, 236, 44), bg[g], 12);
  const blk = (x: number, y: number, c: string, s = 40) => { p.poly(rrect(x, y, x + s, y + s, 6), c, 6); };
  if (g === "tetris") { blk(68, 76, "#c86aff"); blk(108, 76, "#c86aff"); blk(148, 76, "#c86aff"); blk(108, 116, "#c86aff"); blk(48, 176, "#ffd23c"); blk(88, 176, "#3fd16a"); blk(168, 176, "#4ab8ff"); }
  else if (g === "pong") { p.poly(rrect(46, 70, 66, 150, 4), "#ffffff", 0); p.poly(rrect(190, 110, 210, 190, 4), "#ffffff", 0); p.poly(rrect(118, 118, 140, 140, 2), "#ffffff", 0); for (let y = 44; y < 220; y += 28) p.poly(rrect(124, y, 132, y + 14, 1), "#8a90a0", 0); }
  else if (g === "frog") { p.ell(128, 138, 64, 52, "#5aff7a", 8); for (const s of [-1, 1]) { p.ell(128 + s * 34, 92, 22, 22, "#5aff7a", 8); p.ell(128 + s * 34, 92, 9, 9, INK, 0); } p.arc(128, 146, 34, 18, 20, 160, 8, INK); }
  else if (g === "inv") px(p, ["00100000100", "00010001000", "00111111100", "01101110110", "11111111111", "10111111101", "10100000101", "00011011000"], 40, 72, 16, "#5aff7a");
  else if (g === "break") { const c = ["#ff5a5a", "#ffd23c", "#4ab8ff"]; for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) p.poly(rrect(40 + k * 46, 50 + r * 26, 82 + k * 46, 70 + r * 26, 3), c[r], 4); p.ell(150, 160, 12, 12, "#ffffff", 0); p.poly(rrect(84, 196, 172, 212, 4), "#ffffff", 0); }
  else { p.poly([[64, 216], [64, 110], [128, 60], [192, 110], [192, 216]], "#6a6484", 8); p.poly([[96, 216], [96, 130], [128, 104], [160, 130], [160, 216]], "#14121c", 0); p.poly(rrect(56, 196, 200, 230, 6), "#3f7a34", 0); p.ell(108, 200, 8, 8, "#9ae07a", 3); p.ell(150, 206, 6, 6, "#9ae07a", 3); }
};

/** the golden master key (360 x 160), bow on the left; glint 0..1 adds a white star on the bow */
export const fxKey = (p: Pen, glint = 0, col = "#ffd23c") => {
  p.ell(78, 80, 56, 56, col, 12); p.ell(78, 80, 22, 22, "#7a5a14", 8);
  p.poly([[128, 66], [330, 66], [330, 96], [128, 96]], col, 10);
  p.poly([[262, 96], [284, 96], [284, 136], [262, 136]], col, 9); p.poly([[300, 96], [322, 96], [322, 126], [300, 126]], col, 9);
  p.poly([[140, 70], [320, 70], [320, 76], [140, 76]], "#fff2b0", 0); p.arc(70, 72, 40, 40, 200, 280, 8, "#fff2b0");
  if (glint > 0) { const s = 34 * glint; p.poly([[78, 80 - s], [84, 74], [78 + s, 80], [84, 86], [78, 80 + s], [72, 86], [78 - s, 80], [72, 74]], "#ffffff", 0); }
};

/** swamp bubbles (256 x 256), u = 0..1 rise phase: three green rings */
export const fxBub = (p: Pen, u: number) => {
  for (let i = 0; i < 3; i++) {
    const v = (u + i / 3) % 1, x = 70 + i * 60 + 12 * Math.sin(v * 9 + i), y = 220 - v * 180, r = 14 + 14 * v;
    p.ell(x, y, r, r, "rgba(154,224,122,0.55)", 6);
    p.arc(x - r * 0.3, y - r * 0.3, r * 0.45, r * 0.45, 200, 280, 4, "#ffffff");
  }
};

/** a red alarm siren with flashing rays (300 x 300), on = which ray set */
export const fxSiren = (p: Pen, on: number) => {
  for (let i = 0; i < 8; i++) {
    if ((i + on) % 2) continue;
    const a = -Math.PI + (i * Math.PI) / 7, q: P2[] = [[150 + 80 * Math.cos(a), 150 + 80 * Math.sin(a)], [150 + 138 * Math.cos(a), 150 + 138 * Math.sin(a)]];
    p.stroke(q, 26, INK); p.stroke(q, 14, "#ffd23c");
  }
  p.poly(rrect(70, 200, 230, 236, 10), "#3b4150", 9);
  p.poly([[96, 200], [96, 140], [110, 104], [150, 88], [190, 104], [204, 140], [204, 200]], "#ff3a2a", 10);
  p.poly([[116, 190], [116, 140], [128, 116], [146, 108]], "#ffb0a0", 0);
};
/** a round green check pip (256 x 256) */
export const fxCheck = (p: Pen) => {
  p.ell(128, 128, 96, 96, "#5ac46a", 10);
  p.stroke([[80, 132], [114, 166], [178, 94]], 22, "#ffffff");
};
