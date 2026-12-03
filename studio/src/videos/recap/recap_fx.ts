// Effect cards for the recap short (all text-free): speech bubbles with icons (chatter dots, coffee cup, plane, palm
// island, cake, music note), the smartwatch worn on a wrist (card), the AI recap notification card, an "off" light bulb,
// a silent bell, and the watch-face canvas for the 3D insert watch.
import { Pen, INK, P2, rrect } from "./toon";

export type Icon = "dots" | "cup" | "plane" | "palm" | "cake" | "note" | "dog";
/** a small icon centred on (cx, cy), size s (~1 = 100 units across) */
export const icon = (p: Pen, k: Icon, cx: number, cy: number, s = 1) => {
  const X = (x: number) => cx + x * s, Y = (y: number) => cy + y * s;
  if (k === "dots") for (let i = -1; i <= 1; i++) p.ell(X(i * 34), Y(0), 13 * s, 13 * s, INK, 0);
  else if (k === "cup") {
    p.poly([[X(-38), Y(-22)], [X(30), Y(-22)], [X(24), Y(36)], [X(-32), Y(36)]], "#ffffff", 7 * s);
    p.arc(X(34), Y(4), 16 * s, 16 * s, -90, 90, 9 * s, INK);
    p.poly([[X(-36), Y(-22)], [X(28), Y(-22)], [X(27), Y(-10)], [X(-35), Y(-10)]], "#8a5a3c", 0);
    p.ell(X(-4), Y(44), 50 * s, 9 * s, "#e9e4dc", 6 * s);
    for (const dx of [-14, 8]) p.stroke([[X(dx), Y(-34)], [X(dx + 8), Y(-48)], [X(dx), Y(-62)]], 6 * s, "#9aa3b8");
  } else if (k === "plane") {
    p.poly([[X(-50), Y(4)], [X(44), Y(-6)], [X(56), Y(0)], [X(44), Y(8)], [X(-50), Y(10)]], "#ffffff", 7 * s);
    p.poly([[X(-4), Y(4)], [X(20), Y(-40)], [X(30), Y(-40)], [X(18), Y(5)]], "#5aa9ff", 6 * s);
    p.poly([[X(-4), Y(9)], [X(18), Y(46)], [X(28), Y(46)], [X(18), Y(9)]], "#5aa9ff", 6 * s);
    p.poly([[X(-48), Y(4)], [X(-42), Y(-20)], [X(-34), Y(-20)], [X(-32), Y(4)]], "#5aa9ff", 6 * s);
  } else if (k === "palm") {
    p.ell(X(0), Y(40), 52 * s, 14 * s, "#ffd98a", 6 * s);
    p.stroke([[X(-4), Y(38)], [X(2), Y(10)], [X(10), Y(-22)]], 9 * s, "#8a5a3c");
    for (const a of [-160, -120, -60, -20]) { const r = (a * Math.PI) / 180; p.poly([[X(10), Y(-24)], [X(10 + 46 * Math.cos(r) - 8), Y(-24 + 30 * Math.sin(r) + 14)], [X(10 + 50 * Math.cos(r)), Y(-24 + 34 * Math.sin(r) + 18)]], "#4fbf5a", 5 * s); }
    p.ell(X(38), Y(-38), 14 * s, 14 * s, "#ffcf3a", 5 * s);
  } else if (k === "cake") {
    p.poly([[X(-40), Y(36)], [X(40), Y(36)], [X(40), Y(-4)], [X(-40), Y(-4)]], "#ffd1dc", 7 * s);
    p.poly([[X(-40), Y(-4)], [X(40), Y(-4)], [X(40), Y(8)], [X(-40), Y(8)]], "#ffffff", 0);
    p.ell(X(0), Y(-16), 11 * s, 11 * s, "#e8483c", 5 * s);
  } else if (k === "note") {
    p.ell(X(-18), Y(30), 18 * s, 13 * s, INK, 0, 0, 360, -20); p.ell(X(26), Y(22), 18 * s, 13 * s, INK, 0, 0, 360, -20);
    p.stroke([[X(-4), Y(28)], [X(-4), Y(-32)], [X(40), Y(-40)], [X(40), Y(20)]], 8 * s);
  } else if (k === "dog") {
    p.ell(X(0), Y(6), 38 * s, 34 * s, "#d9a066", 6 * s);
    p.ell(X(-34), Y(-6), 12 * s, 24 * s, "#8a5a3c", 5 * s, 0, 360, 20); p.ell(X(34), Y(-6), 12 * s, 24 * s, "#8a5a3c", 5 * s, 0, 360, -20);
    p.ell(X(-13), Y(0), 5 * s, 6 * s, INK, 0); p.ell(X(13), Y(0), 5 * s, 6 * s, INK, 0); p.ell(X(0), Y(16), 9 * s, 7 * s, INK, 0);
  }
};

/** white speech bubble (320 x 256) with a tail at the bottom (side -1 left / 1 right) and up to two icons */
export const fxSpeech = (p: Pen, icons: Icon[], side = 1, col = "#ffffff") => {
  const tx = side > 0 ? 210 : 110;
  p.poly([[tx - 26, 186], [tx + side * 40, 240], [tx + 22, 186]], col, 9);
  p.poly(rrect(22, 22, 298, 196, 70), col, 10);
  if (icons.length === 1) icon(p, icons[0], 160, 110, 1.15);
  else icons.forEach((k, i) => icon(p, k, 100 + 120 * i, 110, 0.9));
};

/** the smartwatch on a wrist, seen as a card (160 x 200): dark rounded case, band stubs, crown; screen glows when on */
export const fxWatch = (p: Pen, mode: "off" | "on" | "listen" | "recap", k = 0) => {
  p.poly(rrect(52, 0, 108, 40, 10), "#3a3f4c", 7); p.poly(rrect(52, 160, 108, 200, 10), "#3a3f4c", 7);
  p.poly(rrect(118, 82, 140, 112, 6), "#9aa3b8", 6);
  p.poly(rrect(22, 30, 128, 170, 30), "#2b2f3a", 9);
  if (mode === "off") { p.poly(rrect(34, 42, 116, 158, 22), "#11131a", 0); return; }
  const g = p.g.createLinearGradient(34, 42, 116, 158); g.addColorStop(0, "#5ad0ff"); g.addColorStop(1, "#8a6aff");
  p.g.fillStyle = g; p.poly(rrect(34, 42, 116, 158, 22), null, 0); p.g.fill();
  if (mode === "listen") for (let i = 0; i < 3; i++) { const r = 12 + 14 * i + 10 * k; p.arc(75, 100, r, r, -60, 60, 5, "#ffffff"); p.arc(75, 100, r, r, 120, 240, 5, "#ffffff"); }
  if (mode === "recap" || mode === "on") sparkle(p, 75, 100, 30 * (mode === "recap" ? 1 + 0.15 * Math.sin(k * 6.28) : 0.8), "#ffffff");
};
const sparkle = (p: Pen, cx: number, cy: number, s: number, col: string) => {
  const w = s * 0.24;
  p.poly([[cx, cy - s], [cx + w, cy - w], [cx + s, cy], [cx + w, cy + w], [cx, cy + s], [cx - w, cy + w], [cx - s, cy], [cx - w, cy - w]], col, Math.max(2, s * 0.12));
};

/** the AI recap card (360 x 420): rounded notification with a sparkle badge and n rows of tiny icon bubbles */
export const fxRecap = (p: Pen, rows: Icon[][], hi = -1) => {
  p.poly(rrect(14, 14, 346, 406, 48), "#ffffff", 11);
  p.ell(70, 70, 40, 40, "#8a6aff", 7); sparkle(p, 70, 70, 26, "#ffffff");
  p.poly(rrect(126, 54, 310, 70, 8), "#d6dcea", 0); p.poly(rrect(126, 82, 250, 96, 7), "#e6e9f2", 0);
  rows.forEach((r, i) => {
    const y = 160 + i * 84;
    if (i === hi) p.poly(rrect(34, y - 38, 326, y + 38, 22), "#fff1a8", 0);
    p.poly(rrect(44, y - 30, 142 + 0 * i, y + 30, 26), "#eef1f8", 6);
    r.forEach((k, j) => icon(p, k, 72 + j * 48, y, 0.42));
    p.poly(rrect(160, y - 9, 310 - 30 * (i % 2), y + 9, 8), "#c9d0de", 0);
  });
};

/** light bulb (256 x 256): on = warm glow, off = grey glass */
export const fxBulb = (p: Pen, on: boolean) => {
  if (on) p.ell(128, 104, 96, 96, "rgba(255,230,120,0.45)", 0);
  p.ell(128, 100, 62, 66, on ? "#ffe066" : "#c9ccd6", 10);
  p.poly(rrect(98, 150, 158, 196, 10), "#9aa3b8", 9);
  p.stroke([[100, 170], [156, 170]], 6, INK);
  if (!on) p.stroke([[110, 96], [128, 120], [146, 96]], 6, "#8a8fa0");
};
/** silent bell (256 x 256): grey bell with closed little lips and a "zz" (no slash) */
export const fxBell = (p: Pen) => {
  p.poly([[64, 180], [80, 150], [84, 96], [128, 54], [172, 96], [176, 150], [192, 180]], "#c9ccd6", 10);
  p.ell(128, 194, 20, 14, "#9aa3b8", 8);
  p.ell(128, 46, 12, 12, "#9aa3b8", 7);
};

/** the 3D insert watch face (512 x 600 canvas): idle clock, listening rings, or the recap card with icons popping in */
export const drawWatchFace = (g: CanvasRenderingContext2D, mode: "clock" | "listen" | "recap", k: number, n: number) => {
  g.fillStyle = "#0b0c12"; g.fillRect(0, 0, 512, 600);
  const p = new Pen(g);
  if (mode === "clock") {
    p.ell(256, 300, 170, 170, "#141824", 8, 0, 360);
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; p.dot(256 + 150 * Math.cos(a), 300 + 150 * Math.sin(a), 9, "#ffffff"); }
    p.stroke([[256, 300], [256 + 90 * Math.cos(k), 300 + 90 * Math.sin(k)]], 14, "#ffffff");
    p.stroke([[256, 300], [256 + 130 * Math.cos(k * 12), 300 + 130 * Math.sin(k * 12)]], 9, "#ffb03a");
    return;
  }
  const gr = g.createRadialGradient(256, 300, 20, 256, 300, 330); gr.addColorStop(0, "#3d2a7a"); gr.addColorStop(1, "#0b0c12");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 600);
  if (mode === "listen") {
    for (let i = 0; i < 4; i++) { const r = 60 + 50 * i + 40 * k; g.globalAlpha = Math.max(0, 1 - (r - 60) / 240); p.ell(256, 300, r, r, null, 10); g.strokeStyle = "#7ff6ff"; g.lineWidth = 12; g.beginPath(); g.ellipse(256, 300, r, r, 0, 0, 6.283); g.stroke(); }
    g.globalAlpha = 1;
    // equalizer bars (sound coming in)
    for (let i = 0; i < 5; i++) { const h = 30 + 50 * Math.abs(Math.sin(k * 6.28 * 2 + i * 1.3)); p.poly(rrect(196 + i * 26 - 9, 300 - h, 196 + i * 26 + 9, 300 + h, 9), "#ffffff", 0); }
    return;
  }
  // recap: sparkle badge + n bubbles
  sparkle(p, 256, 110, 62 * (1 + 0.08 * Math.sin(k * 6.28)), "#ffffff");
  const rows: Icon[][] = [["cup"], ["plane", "palm"], ["cake"], ["dog"]];
  for (let i = 0; i < Math.min(n, rows.length); i++) {
    const y = 236 + i * 92, x0 = i % 2 ? 120 : 70;
    p.poly(rrect(x0, y - 38, x0 + 320, y + 38, 36), "#ffffff", 8);
    rows[i].forEach((ic, j) => icon(p, ic, x0 + 70 + j * 90, y, 0.6));
    p.poly(rrect(x0 + 70 + rows[i].length * 90 - 20, y - 8, x0 + 290, y + 8, 8), "#c9d0de", 0);
  }
};
void ((): P2 => [0, 0]);

/** the insert: a drawn forearm across the frame (1000 x 640) with the watch on top, its face showing faceAt() */
export const fxArmWatch = (p: Pen, mode: "clock" | "listen" | "recap", k: number, n: number) => {
  const g = p.g;
  // sleeve (right), forearm, fist (left)
  p.poly([[760, 230], [1000, 200], [1000, 520], [760, 500]], "#2f8f8a", 12);
  p.stroke([[790, 250], [790, 485]], 8, "#22706b");
  p.poly([[110, 300], [770, 262], [770, 478], [130, 440]], "#e8b48c", 12);
  p.ell(96, 372, 92, 82, "#e8b48c", 12);
  p.stroke([[60, 330], [118, 318]], 7, "#c98a6a"); p.stroke([[52, 372], [116, 364]], 7, "#c98a6a"); p.stroke([[60, 414], [118, 410]], 7, "#c98a6a");
  // band
  p.poly(rrect(352, 240, 528, 470, 26), "#3a3f4c", 10);
  // case + crown + screen
  p.poly(rrect(548, 300, 576, 370, 10), "#9aa3b8", 8);
  p.poly(rrect(300, 150, 580, 500, 64), "#2b2f3a", 12);
  g.save(); p.path(rrect(326, 176, 554, 474, 48), true); g.clip();
  g.translate(326, 176); g.scale(228 / 512, 298 / 600); drawWatchFace(g, mode, k, n);
  g.restore();
  p.ell(372, 206, 30, 12, "rgba(255,255,255,0.18)", 0, 0, 360, -20);
};
