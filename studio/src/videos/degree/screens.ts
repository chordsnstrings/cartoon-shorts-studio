// The big monitor's picture: ONE canvas texture redrawn when the state changes (pure function of the state). No text anywhere.
// portal = the online college (mortarboard badge + 22 course tiles ticking themselves off), essay = a page of scribble lines with red
// wavy underlines and blots (typos), call = the professor on a video exam (toon Pen, self-view of the student), slider = the AI-use form
// (a student face at one end, a chip at the other, a knob).
import * as THREE from "three";
import { Pen, bodyFront, INK, rrect, P2 } from "./toon";
import type { Scr } from "./story";
import { PROF, GUY } from "./outfits";

const W = 1280, H = 960;
const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
export const screenTex = new THREE.CanvasTexture(cv);
screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 8;
let last = "";
const hh = (i: number) => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };
const cap = (p: Pen, x: number, y: number, s: number, col = "#2f4a86") => {
  p.poly([[x - 0.55 * s, y + 0.05 * s], [x + 0.55 * s, y + 0.05 * s], [x + 0.5 * s, y + 0.5 * s], [x, y + 0.66 * s], [x - 0.5 * s, y + 0.5 * s]], col, 8);
  p.poly([[x - s, y - 0.06 * s], [x, y - 0.5 * s], [x + s, y - 0.06 * s], [x, y + 0.36 * s]], col, 8);
  p.stroke([[x, y - 0.06 * s], [x + 0.74 * s, y + 0.06 * s], [x + 0.76 * s, y + 0.5 * s]], 0.09 * s, "#f2c43a"); p.ell(x + 0.76 * s, y + 0.56 * s, 0.1 * s, 0.14 * s, "#f2c43a", 5);
};
const bar = (p: Pen, col: string) => { p.poly([[0, 0], [W, 0], [W, 96], [0, 96]], col, 0); ["#ff6a5a", "#ffd23c", "#5ad06a"].forEach((c, i) => p.ell(54 + i * 52, 48, 17, 17, c, 5)); };
const wavy = (p: Pen, x: number, y: number, w: number) => { const pts: P2[] = []; for (let i = 0; i <= w / 10; i++) pts.push([x + i * 10, y + (i % 2 ? 7 : -7)]); p.stroke(pts, 9, "#f0342a"); };
const portal = (p: Pen, n: number) => {
  p.poly([[0, 0], [W, 0], [W, H], [0, H]], "#eaf1fb", 0); bar(p, "#2f4a86");
  cap(p, 170, 215, 92); p.stroke([[310, 180], [760, 180]], 34, "#8fa6cc"); p.stroke([[310, 250], [600, 250]], 24, "#c3d0e6");
  const cols = ["#ffb35a", "#7ac7e8", "#f58a8a", "#9fd27a", "#c5a2ec", "#ffd86a"];
  for (let i = 0; i < 22; i++) {
    const c = i % 6, r = Math.floor(i / 6), off = r === 3 ? 197 : 0, x = 52 + off + c * 197, y = 340 + r * 150, on = i < n;
    p.poly(rrect(x, y, x + 176, y + 128, 18), on ? "#d9f4d9" : cols[(i * 5) % 6], 6);
    if (on) { p.stroke([[x + 52, y + 66], [x + 80, y + 94], [x + 130, y + 36]], 30, INK); p.stroke([[x + 52, y + 66], [x + 80, y + 94], [x + 130, y + 36]], 18, "#2fae4e"); }
    else { p.poly(rrect(x + 22, y + 24, x + 70, y + 72, 10), "#ffffff", 4); p.stroke([[x + 92, y + 40], [x + 150, y + 40]], 11, "rgba(255,255,255,0.9)"); p.stroke([[x + 26, y + 100], [x + 150, y + 100]], 11, "rgba(255,255,255,0.75)"); }
  }
};
const essay = (p: Pen, pr: number, e: number) => {
  p.poly([[0, 0], [W, 0], [W, H], [0, H]], "#8fa3c4", 0); bar(p, "#2f4a86");
  p.poly([[330, 130], [950, 130], [950, H + 20], [330, H + 20]], "#fffdf6", 8);
  p.stroke([[480, 200], [800, 200]], 30, "#3b3f52");
  // scribbled words: short dark dashes per line, appearing as the page is typed
  const rows = 8; let k = 0; const total = rows * 5;
  const spots: [number, number, number][] = [];
  for (let r = 0; r < rows; r++) { let x = 385; for (let c = 0; c < 5; c++, k++) { const w = 62 + 46 * hh(k * 3 + 1), y = 290 + r * 82; if (x + w > 905) break; if (k < pr * total + 1) { const pts: P2[] = []; for (let i = 0; i <= 8; i++) pts.push([x + (w * i) / 8, y + 7 * Math.sin(i * 2.1 + k)]); p.stroke(pts, 15, "#4a4f66"); if ((k * 5) % 7 < 2) spots.push([x, y, w]); } x += w + 30; } }
  spots.slice(0, e).forEach(([x, y, w]) => wavy(p, x - 6, y + 30, w + 14));
  // blots + a crossed-out bit
  if (e > 3) { p.ell(820, 480, 30, 24, "#3f5fb0", 0); p.ell(856, 512, 11, 9, "#3f5fb0", 0); p.ell(792, 516, 8, 8, "#3f5fb0", 0); }
  if (e > 5) { p.stroke([[400, 690], [560, 722]], 14, "#f0342a"); p.stroke([[400, 722], [560, 690]], 14, "#f0342a"); }
};
const call = (p: Pen, g: CanvasRenderingContext2D, s: Extract<Scr, { m: "call" }>) => {
  p.poly([[0, 0], [W, 0], [W, H], [0, H]], "#a7c4b4", 0);
  // her shelves, softly
  for (let r = 0; r < 4; r++) { p.poly([[0, 170 + r * 210], [W, 170 + r * 210], [W, 190 + r * 210], [0, 190 + r * 210]], "#8a6a50", 0); const bc = ["#d98a80", "#86a6cf", "#e3cd8a", "#8abfae", "#a98fc0"]; for (let i = 0; i < 22; i++) { const h = 110 + 40 * hh(i + r * 31); p.poly([[i * 60 + 6, 170 + r * 210 - h], [i * 60 + 48, 170 + r * 210 - h], [i * 60 + 48, 170 + r * 210], [i * 60 + 6, 170 + r * 210]], bc[(i * 3 + r) % 5], 0); } }
  const k = 1.75; g.save(); g.setTransform(k, 0, 0, k, W / 2 - 300 * k, 150 - 120 * k);
  bodyFront(new Pen(g), PROF, { mode: "stand", expr: s.face === "talk" ? (s.mouth ? "grin" : "smile") : s.face === "grin" ? "grin" : s.face === "smile" ? "smile_closed" : "smile", light: -2.1, seed: 4 });
  g.restore();
  // self-view
  p.poly(rrect(W - 330, 40, W - 40, 270, 22), "#e3b98f", 10);
  g.save(); p.path(rrect(W - 325, 45, W - 45, 265, 18), true); g.clip(); const q = 0.62; g.setTransform(q, 0, 0, q, W - 185 - 300 * q, 60 - 130 * q);
  bodyFront(new Pen(g), GUY, { mode: "stand", expr: "nervous", look: 0.9, light: -2.1, seed: 2 }); g.restore();
  // call buttons
  p.poly(rrect(W / 2 - 190, H - 140, W / 2 + 190, H - 30, 55), "rgba(36,23,38,0.6)", 0);
  for (const [dx, c] of [[-110, "#f4f2ee"], [0, "#f4f2ee"], [110, "#e8483c"]] as const) p.ell(W / 2 + dx, H - 85, 38, 38, c, 6);
  p.poly(rrect(W / 2 - 122, H - 110, W / 2 - 98, H - 76, 12), INK, 0); p.stroke([[W / 2 - 110, H - 72], [W / 2 - 110, H - 60]], 6);
  p.poly(rrect(W / 2 - 20, H - 99, W / 2 + 6, H - 71, 5), INK, 0); p.poly([[W / 2 + 8, H - 85], [W / 2 + 22, H - 97], [W / 2 + 22, H - 73]], INK, 0); p.stroke([[W / 2 + 92, H - 85], [W / 2 + 128, H - 85]], 14, "#ffffff");
};
const chip = (p: Pen, x: number, y: number, s: number, on: boolean) => {
  for (const d of [-0.5, 0, 0.5]) { p.stroke([[x + d * s, y - 1.35 * s], [x + d * s, y + 1.35 * s]], 14); p.stroke([[x - 1.35 * s, y + d * s], [x + 1.35 * s, y + d * s]], 14); }
  p.poly(rrect(x - s, y - s, x + s, y + s, 16), on ? "#57c4bd" : "#b8c0cc", 9); p.ell(x - 0.4 * s, y - 0.1 * s, 9, 12, INK, 0); p.ell(x + 0.4 * s, y - 0.1 * s, 9, 12, INK, 0); p.arc(x, y + 0.2 * s, 0.35 * s, 0.25 * s, 15, 165, 8);
};
const slider = (p: Pen, v: number, ask: number) => {
  p.poly([[0, 0], [W, 0], [W, H], [0, H]], "#eaf1fb", 0); bar(p, "#2f4a86");
  p.poly(rrect(110, 170, W - 110, H - 70, 44), "#ffffff", 9);
  // big chip + question mark
  const q = Math.max(0.01, ask);
  chip(p, W / 2 - 110, 350, 82 * q, v > 0.1);
  const pts: P2[] = []; for (let a = 200; a <= 400; a += 12) pts.push([W / 2 + 130 + 58 * q * Math.cos((a * Math.PI) / 180), 310 + 56 * q * Math.sin((a * Math.PI) / 180)]); pts.push([W / 2 + 130, 310 + 66 * q], [W / 2 + 130, 310 + 84 * q]);
  p.stroke(pts, 50 * q); p.stroke(pts, 30 * q, "#ffd23c"); p.ell(W / 2 + 130, 310 + 130 * q, 21 * q, 21 * q, "#ffd23c", 9);
  // the slider: track, fill, ends, knob
  const x0 = 250, x1 = W - 250, y = 655, kx = x0 + (x1 - x0) * v;
  p.stroke([[x0, y], [x1, y]], 62); p.stroke([[x0, y], [x1, y]], 44, "#d5dce8"); if (v > 0.01) p.stroke([[x0, y], [kx, y]], 44, "#f0574a");
  p.ell(kx, y, 60, 60, v > 0.1 ? "#f0574a" : "#3fcf6a", 11);
  for (let i = 0; i <= 10; i++) p.stroke([[x0 + ((x1 - x0) * i) / 10, y + 78], [x0 + ((x1 - x0) * i) / 10, y + (i % 5 ? 96 : 112)]], 8, "#8a96ac");
};
export const drawScreen = (s: Scr) => {
  const key = JSON.stringify(s);
  if (key === last) return screenTex;
  last = key;
  const g = cv.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const p = new Pen(g);
  if (s.m === "portal") portal(p, s.n); else if (s.m === "essay") essay(p, s.p, s.e); else if (s.m === "call") call(p, g, s); else slider(p, s.v, s.ask);
  screenTex.needsUpdate = true;
  return screenTex;
};
