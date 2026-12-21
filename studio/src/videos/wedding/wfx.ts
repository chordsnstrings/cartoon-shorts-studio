// Effect cards of the wedding short (our own drawings, plum ink): chat bubbles, hearts, a chip icon, poem pages, an envelope,
// a pause badge, an RSVP card, a wedding cake, bunting hearts. Canvas sizes noted per card.
import { Pen, INK, rrect, P2, ellPts } from "./toon";

const heartPts = (cx: number, cy: number, s: number): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    pts.push([cx + x * s, cy - y * s]);
  }
  return pts;
};
/** 256 x 256: a fat heart */
export const fxHeartW = (p: Pen, col = "#ff4f7a") => {
  p.poly(heartPts(128, 124, 6.4), col, 10);
  p.arc(92, 92, 22, 16, 200, 290, 9, "#ffd0dc");
};
const CHAT = ["#ffffff", "#bfe8ff", "#ffe08a", "#ffd0e0", "#c8f2c0"];
/** 256 x 220: a chat bubble with a tail; inside: 0 dots, 1 heart, 2 music note, 3 scribble lines, 4 chip */
export const fxChat = (p: Pen, kind: number, col = kind) => {
  const b = rrect(14, 14, 242, 160, 40);
  const tail: P2[] = [[60, 150], [44, 206], [108, 156]];
  p.poly(tail, CHAT[col % CHAT.length], 8);
  p.poly(b, CHAT[col % CHAT.length], 9);
  p.poly([[62, 146], [104, 150], [70, 166]], CHAT[col % CHAT.length], 0);
  const k = kind % 5;
  if (k === 0) for (const x of [86, 128, 170]) p.dot(x, 88, 15, INK);
  else if (k === 1) p.poly(heartPts(128, 86, 3.2), "#ff4f7a", 6);
  else if (k === 2) { p.ell(104, 112, 22, 16, INK, 0, 0, 360, -20); p.ell(162, 100, 22, 16, INK, 0, 0, 360, -20); p.stroke([[122, 108], [124, 46], [180, 36], [180, 96]], 9, INK); p.stroke([[124, 50], [180, 40]], 16, INK); }
  else if (k === 3) for (let i = 0; i < 3; i++) p.stroke([[56, 56 + i * 34], [200 - (i % 2) * 40, 56 + i * 34]], 12, "#6a5a7a");
  else { p.poly(rrect(96, 54, 160, 118, 8), "#3b4150", 6); for (let i = 0; i < 3; i++) { p.stroke([[106 + i * 22, 54], [106 + i * 22, 38]], 7, "#f2c43a"); p.stroke([[106 + i * 22, 118], [106 + i * 22, 134]], 7, "#f2c43a"); } p.poly(rrect(112, 70, 144, 102, 4), "#57e4dd", 0); }
};
/** 256 x 256: a computer chip (dark square, gold pins, teal core) */
export const fxChipW = (p: Pen) => {
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const o = 64 + i * 42;
    p.stroke([[o, 128 + s * 70], [o, 128 + s * 108]], 18, INK); p.stroke([[o, 128 + s * 70], [o, 128 + s * 104]], 9, "#f2c43a");
    p.stroke([[128 + s * 70, o], [128 + s * 108, o]], 18, INK); p.stroke([[128 + s * 70, o], [128 + s * 104, o]], 9, "#f2c43a");
  }
  p.poly(rrect(44, 44, 212, 212, 18), "#3b4150", 9);
  p.poly(rrect(84, 84, 172, 172, 10), "#57e4dd", 6);
  p.stroke([[100, 128], [156, 128]], 7, "#2c7f7a"); p.stroke([[128, 100], [128, 156]], 7, "#2c7f7a");
};
/** 256 x 256: a red X in a white disc (a failing test) */
export const fxFail = (p: Pen) => {
  p.ell(128, 128, 104, 104, "#ffffff", 10);
  p.stroke([[78, 78], [178, 178]], 34, "#e8483c"); p.stroke([[178, 78], [78, 178]], 34, "#e8483c");
};
/** 200 x 256: a poem page flying (cream sheet, scribble lines, a small heart) */
export const fxPoem = (p: Pen, k: number) => {
  p.poly([[20, 22], [176, 12 + (k % 3) * 6], [182, 234], [14, 244]], "#fbf3dc", 8);
  for (let i = 0; i < 5; i++) p.stroke([[40, 54 + i * 30], [150 - ((i * 13 + k * 7) % 40), 52 + i * 30]], 7, "#8a7a9a");
  p.poly(heartPts(140, 212, 1.4), "#ff4f7a", 0);
};
/** 300 x 220: an envelope with a heart seal */
export const fxEnvelope = (p: Pen, open = 0) => {
  const e = rrect(16, 30, 284, 204, 10);
  if (open > 0) p.poly([[16, 34], [150, 34 - 100 * open], [284, 34]], "#f1ede2", 8);
  p.poly(e, "#fbfaf4", 9);
  p.stroke([[22, 36], [150, 128], [278, 36]], 8, "#c9c4b8");
  p.stroke([[22, 200], [118, 112]], 6, "#dcd6c8"); p.stroke([[278, 200], [182, 112]], 6, "#dcd6c8");
  p.poly(heartPts(150, 124, 2.4), "#e8483c", 6);
};
/** 320 x 320: a big pause badge (white disc, two plum bars) */
export const fxPause = (p: Pen) => {
  p.ell(160, 160, 140, 140, "#ffffff", 12);
  p.poly(rrect(104, 88, 144, 232, 10), "#3b4150", 0); p.poly(rrect(176, 88, 216, 232, 10), "#3b4150", 0);
};
/** 300 x 360: an RSVP reply card: a heart up top, two tick boxes (one ticked green, one empty) */
export const fxRsvp = (p: Pen, ticked: number) => {
  p.poly(rrect(20, 20, 280, 340, 18), "#fbfaf4", 10);
  p.poly(rrect(36, 36, 264, 324, 12), null, 4);
  p.poly(heartPts(150, 100, 2.8), "#ff6f91", 6);
  for (const [i, y] of [[0, 196], [1, 272]] as const) {
    p.poly(rrect(66, y - 26, 118, y + 26, 8), "#ffffff", 7);
    p.stroke([[138, y], [236 - i * 30, y]], 9, "#9aa3b8");
    if (i === 0 && ticked > 0) p.stroke([[74, y - 2], [90, y + 18], [126, y - 34]].slice(0, ticked > 0.5 ? 3 : 2) as P2[], 14, "#3fbf5a");
  }
};
/** 256 x 300: a little three-tier wedding cake with two robot toppers (antenna dots) */
export const fxCake = (p: Pen) => {
  p.poly(rrect(36, 200, 220, 282, 12), "#fbf3ea", 8); p.poly(rrect(66, 136, 190, 204, 10), "#fbf3ea", 8); p.poly(rrect(92, 84, 164, 140, 8), "#fbf3ea", 8);
  for (const [y, x0, x1] of [[214, 40, 216], [150, 70, 186], [96, 96, 160]]) for (let x = x0 + 12; x < x1; x += 22) p.dot(x, y, 7, "#ff9fbf");
  p.poly(rrect(104, 40, 126, 84, 6), "#f4f1ea", 5); p.poly(rrect(132, 40, 154, 84, 6), "#2e3346", 5);
  p.dot(115, 30, 7, "#f7d24a"); p.dot(143, 30, 7, "#f7d24a");
};
/** 256 x 256: one of the falling petals / confetti hearts in a colour */
export const fxPetal = (p: Pen, k: number) => {
  const cols = ["#ff6f91", "#ffffff", "#ffd0e0", "#ffd34d", "#5ad1c9"];
  p.poly(heartPts(128, 120, 5), cols[k % cols.length], 9);
};
/** 512 x 512: a "dozens of agents" burst of tiny chat bubbles in a ring (for the wide) */
export const fxDots = (p: Pen) => { for (const [x, y] of ellPts(256, 256, 180, 180, 0, 360, 0, 10)) p.dot(x, y, 14, "#ffffff"); };
