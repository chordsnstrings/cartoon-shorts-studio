// Effect cards for the remote short (no text, no logos anywhere): the long universal remote (plain / frozen in an ice block /
// glowing happy), a crossed-out ear (went deaf), a face for the cloud island (awake / asleep / waking), a sun and a moon for
// days passing, the router plug pulled out, a muted-speaker bubble, a dotted signal trail, a cute couch potato.
// Drawn with the same Pen (plum ink).
import { Pen, INK, P2, rrect } from "./toon";

/** the universal remote (256 x 640), held upright: dark grey body, a small blue screen at the top, a round pad, button grid */
export const fxRemote = (p: Pen, mode: "plain" | "ice" | "glow") => {
  p.poly(rrect(58, 30, 198, 610, 60), "#3a3f4c", 10);
  p.poly(rrect(78, 62, 178, 150, 16), mode === "glow" ? "#9af0ff" : "#5ab8ff", 6);
  p.ell(128, 230, 50, 50, "#6a7080", 7); p.ell(128, 230, 20, 20, "#c9d0dc", 5);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) p.ell(88 + c * 40, 320 + r * 52, 13, 13, r === 0 && c === 1 ? "#e8483c" : "#c9d0dc", 4);
  p.poly(rrect(90, 528, 166, 560, 14), "#3fd16a", 4);
  if (mode === "ice") {
    p.g.globalAlpha = 0.72;
    p.poly([[18, 10], [238, 0], [252, 470], [236, 636], [12, 628], [2, 300]], "#8fd8ff", 10);
    p.g.globalAlpha = 1;
    p.stroke([[40, 60], [70, 30]], 12, "#ffffff"); p.stroke([[34, 110], [96, 40]], 10, "#ffffff");
    p.stroke([[206, 560], [232, 520]], 10, "#ffffff");
    for (const [x, l] of [[40, 34], [80, 22], [150, 32], [200, 20]] as const) p.poly([[x - 12, 604], [x + 12, 604], [x, 604 + l]], "#bfefff", 5);
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; p.stroke([[200 - 30 * Math.cos(a), 250 - 30 * Math.sin(a)], [200 + 30 * Math.cos(a), 250 + 30 * Math.sin(a)]], 9, "#ffffff"); }
  }
};
/** a crossed-out ear (256 x 256): the remotes went deaf */
export const fxEarX = (p: Pen) => {
  p.poly([[150, 34], [200, 70], [210, 130], [176, 182], [150, 226], [110, 232], [92, 200], [118, 178], [138, 142], [104, 120], [100, 72]], "#ffd2b0", 10);
  p.arc(152, 112, 34, 40, 200, 380, 10, INK);
  p.ell(128, 128, 116, 116, null, 0);
  p.stroke([[34, 40], [222, 216]], 28, INK); p.stroke([[34, 40], [222, 216]], 16, "#e8483c");
};
/** the cloud island's face (512 x 256): awake (smile), asleep (closed eyes, flat mouth), waking (one eye open) */
export const fxCloudFace = (p: Pen, mode: "awake" | "asleep" | "waking") => {
  const eye = (x: number, open: boolean) => open ? p.ell(x, 110, 22, 30, INK, 0) : p.arc(x, 104, 30, 22, 20, 160, 12, INK);
  eye(170, mode === "awake"); eye(342, mode !== "asleep");
  if (mode === "awake") p.arc(256, 140, 60, 44, 20, 160, 13, INK);
  else if (mode === "asleep") p.ell(256, 188, 22, 18, INK, 0);
  else p.stroke([[226, 186], [290, 180]], 12, INK);
  p.ell(110, 160, 30, 16, "rgba(255,140,150,0.45)", 0); p.ell(402, 160, 30, 16, "rgba(255,140,150,0.45)", 0);
};
/** a sun (256 x 256) */
export const fxSun = (p: Pen) => {
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5; p.poly([[128 + 70 * Math.cos(a - 0.18), 128 + 70 * Math.sin(a - 0.18)], [128 + 118 * Math.cos(a), 128 + 118 * Math.sin(a)], [128 + 70 * Math.cos(a + 0.18), 128 + 70 * Math.sin(a + 0.18)]], "#ffb83a", 7); }
  p.ell(128, 128, 66, 66, "#ffd84a", 9);
};
/** a crescent moon with two stars (256 x 256) */
export const fxMoon = (p: Pen) => {
  const pts: P2[] = [];
  for (let i = 0; i <= 40; i++) { const a = -2.3 + (i / 40) * 4.6; pts.push([120 + 92 * Math.cos(a), 128 + 92 * Math.sin(a)]); }
  for (let i = 40; i >= 0; i--) { const a = -1.75 + (i / 40) * 3.5; pts.push([160 + 70 * Math.cos(a), 128 + 82 * Math.sin(a)]); }
  p.poly(pts, "#fff1a8", 9);
  for (const [x, y, s] of [[206, 52, 1], [222, 196, 0.7]] as const) p.poly([[x, y - 26 * s], [x + 8 * s, y - 8 * s], [x + 26 * s, y], [x + 8 * s, y + 8 * s], [x, y + 26 * s], [x - 8 * s, y + 8 * s], [x - 26 * s, y], [x - 8 * s, y - 8 * s]], "#fff6c8", 5);
};
/** a plug on a cable, prongs out (256 x 256), with little motion lines (pulled) */
export const fxPlug = (p: Pen) => {
  p.line([[128, 250], [128, 160]], "#2b2d42", 26);
  p.poly(rrect(84, 70, 172, 170, 18), "#f4f1ea", 9);
  for (const x of [106, 150]) p.poly(rrect(x - 8, 20, x + 8, 72, 4), "#c9d0dc", 6);
  for (const [a, b] of [[[40, 70], [64, 90]], [[30, 120], [62, 124]], [[216, 70], [192, 90]], [[226, 120], [194, 124]]] as [P2, P2][]) p.stroke([a, b], 10, INK);
};
/** a speech bubble with a muted speaker (256 x 256): the voice assistant stopped answering */
export const fxMute = (p: Pen) => {
  p.poly([[70, 196], [56, 240], [118, 204]], "#ffffff", 9);
  p.ell(128, 118, 112, 94, "#ffffff", 10);
  p.poly([[62, 96], [92, 96], [128, 64], [128, 172], [92, 140], [62, 140]], "#3a3f4c", 7);
  p.stroke([[150, 92], [196, 144]], 14, "#e8483c"); p.stroke([[196, 92], [150, 144]], 14, "#e8483c");
};
/** a cute potato (320 x 256) with a happy face and a tiny remote */
export const fxPotato = (p: Pen) => {
  p.poly(Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return [160 + 128 * Math.cos(a) * (1 + 0.05 * Math.sin(a * 5)), 132 + 92 * Math.sin(a) * (1 + 0.06 * Math.cos(a * 3))] as P2; }), "#c99a5e", 10);
  for (const [x, y] of [[80, 90], [232, 186], [250, 80], [96, 186]]) p.ell(x, y, 8, 6, "#9a6e3e", 0);
  p.ell(128, 118, 12, 16, INK, 0); p.ell(196, 118, 12, 16, INK, 0);
  p.arc(162, 150, 34, 24, 20, 160, 10, INK);
};
/** a red question-free "not again" stopwatch: a stopwatch with a sweeping hand (256 x 256) */
export const fxStopwatch = (p: Pen, a: number) => {
  p.poly(rrect(108, 12, 148, 40, 8), "#9aa3b8", 7);
  p.ell(128, 146, 100, 100, "#fbfaf4", 10);
  p.ell(128, 146, 84, 84, null, 6);
  p.stroke([[128, 146], [128 + 70 * Math.sin(a), 146 - 70 * Math.cos(a)]], 10, "#e8483c");
  p.dot(128, 146, 10, INK);
};
/** a round "back in a day" clock: a clock face with a circling green arrow (320 x 320), u = 0..1 progress */
export const fxClockLoop = (p: Pen, u: number) => {
  const c = 160, R = 128, a0 = -Math.PI / 2, a1 = a0 + Math.PI * 2 * Math.max(0.08, u * 0.9);
  const pts: P2[] = []; for (let i = 0; i <= 40; i++) { const a = a0 + ((a1 - a0) * i) / 40; pts.push([c + R * Math.cos(a), c + R * Math.sin(a)]); }
  p.stroke(pts, 30, INK); p.stroke(pts, 18, "#3fd16a");
  const ex = c + R * Math.cos(a1), ey = c + R * Math.sin(a1), tx = -Math.sin(a1), ty = Math.cos(a1);
  p.poly([[ex + tx * 34, ey + ty * 34], [ex - ty * 30, ey + tx * 30], [ex + ty * 30, ey - tx * 30]], "#3fd16a", 8);
  p.ell(c, c, 88, 88, "#fbfaf4", 10);
  for (let i = 0; i < 12; i++) { const b = (i * Math.PI) / 6; p.stroke([[c + 66 * Math.cos(b), c + 66 * Math.sin(b)], [c + 78 * Math.cos(b), c + 78 * Math.sin(b)]], 7, INK); }
  p.stroke([[c, c], [c, c - 56]], 10, INK); p.stroke([[c, c], [c + 40 * Math.cos(a1 - a0 - Math.PI / 2), c + 40 * Math.sin(a1 - a0 - Math.PI / 2)]], 12, INK);
  p.dot(c, c, 9, INK);
};
