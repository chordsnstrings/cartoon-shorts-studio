// The giant phone's picture: ONE canvas redrawn when the state changes (pure function of the state). No text anywhere.
// call = the hologram on a video call: him in the suit he wore on scan day, in front of the background captured that day, with a small
// badge (the real feature keeps an icon on screen; ours is a robot head); scan = the one-time self capture (viewfinder, face dots, progress ring).
import * as THREE from "three";
import { Pen, bodyFront, INK, rrect, Expr, Outfit } from "./toon";
import type { Scr } from "./story";
import { SUIT, ROBE_BARE } from "./outfits";
import { bot } from "./hfx";

const W = 768, H = 1280;
const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
export const screenTex = new THREE.CanvasTexture(cv);
screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 8;
let last = "";
const person = (g: CanvasRenderingContext2D, o: Outfit, expr: Expr, look: number, blink: number, tilt: number, facing: -1 | 0 | 1, wave?: number, dy = 0) => {
  const k = 2.3; g.save(); g.setTransform(k, 0, 0, k, W / 2 - 300 * k, 262 + dy - 196 * k);
  bodyFront(new Pen(g), o, { mode: "stand", expr, look, blink, headTilt: tilt, facing, light: -2.1, seed: 2, ...(wave === undefined ? {} : { reach: [null, [428 + 12 * wave, 418]] }) }); g.restore();
};
const back = (p: Pen) => { // the tidy corner captured on scan day
  const g = p.g, gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#a9dcee"); gr.addColorStop(1, "#dff1ee"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  p.poly([[0, 470], [W, 470], [W, 500], [0, 500]], "#c79a6c", 0);
  const c = ["#e8a08a", "#f4efe4", "#86a6cf", "#e3cd8a", "#8abfae"]; for (let i = 0; i < 6; i++) p.poly([[24 + i * 34, 470 - 120 - (i % 3) * 18], [52 + i * 34, 470 - 120 - (i % 3) * 18], [52 + i * 34, 470], [24 + i * 34, 470]], c[i % 5], 0);
  p.poly([[640, 390], [736, 390], [724, 470], [652, 470]], "#e8846a", 0); for (let i = 0; i < 5; i++) p.ell(688 + 44 * Math.cos(i * 0.8 + 3.1), 340 - 60 * Math.abs(Math.sin(i * 0.8 + 0.2)), 26, 52, "#7fb88a", 0, 0, 360, -50 + i * 25);
};
const buttons = (p: Pen) => {
  p.poly(rrect(W / 2 - 220, H - 178, W / 2 + 220, H - 46, 66), "rgba(36,23,38,0.6)", 0);
  for (const [dx, c] of [[-130, "#f4f2ee"], [0, "#f4f2ee"], [130, "#e8483c"]] as const) p.ell(W / 2 + dx, H - 112, 48, 48, c, 7);
  p.poly(rrect(W / 2 - 145, H - 144, W / 2 - 115, H - 100, 15), INK, 0); p.stroke([[W / 2 - 130, H - 96], [W / 2 - 130, H - 82]], 7);
  p.poly(rrect(W / 2 - 26, H - 130, W / 2 + 8, H - 94, 6), INK, 0); p.poly([[W / 2 + 10, H - 112], [W / 2 + 28, H - 128], [W / 2 + 28, H - 96]], INK, 0); p.stroke([[W / 2 - 30, H - 82], [W / 2 + 30, H - 142]], 16, "#f4f2ee"); p.stroke([[W / 2 - 30, H - 82], [W / 2 + 30, H - 142]], 9, "#e8483c"); p.stroke([[W / 2 + 108, H - 112], [W / 2 + 152, H - 112]], 17, "#ffffff");
};
const call = (p: Pen, s: Extract<Scr, { m: "call" }>) => {
  const g = p.g; back(p);
  person(g, s.robe ? ROBE_BARE : SUIT, s.expr, s.look ?? 0, s.blink, s.tilt, 0, s.wave, 96 * s.notice);
  g.fillStyle = "rgba(160,245,255,0.16)"; for (let y = 0; y < H; y += 26) g.fillRect(0, y, W, 8); // faint hologram lines
  const v = g.createLinearGradient(0, 0, W, 0); v.addColorStop(0, "rgba(95,240,255,0.5)"); v.addColorStop(0.14, "rgba(95,240,255,0)"); v.addColorStop(0.86, "rgba(95,240,255,0)"); v.addColorStop(1, "rgba(95,240,255,0.5)"); g.fillStyle = v; g.fillRect(0, 0, W, H);
  p.ell(W - 96, 100, 64, 64, "#5a6fd0", 8); bot(p, W - 96, 106, 34, 5);
  buttons(p);
  if (s.notice > 0) { // the caller notice slides down: robot + sound waves -> a face
    const y = -300 + 330 * s.notice;
    p.poly(rrect(34, y - 6, W - 34, y + 262, 50), "#ffffff", 12);
    p.ell(160, y + 128, 88, 88, "#5a6fd0", 9); bot(p, 160, y + 136, 48, 6);
    [34, 70, 100, 58, 88, 44, 74].forEach((h, i) => { const x = 288 + i * 34; p.stroke([[x, y + 128 - h / 2], [x, y + 128 + h / 2]], 24); p.stroke([[x, y + 128 - h / 2], [x, y + 128 + h / 2]], 13, "#ffb02e"); });
    p.ell(622, y + 128, 62, 62, "#ffd84a", 9); p.ell(602, y + 116, 8, 12, INK, 0); p.ell(642, y + 116, 8, 12, INK, 0); p.arc(622, y + 135, 28, 20, 15, 165, 8);
  }
  if (s.flash > 0) { g.fillStyle = `rgba(255,255,255,${s.flash})`; g.fillRect(0, 0, W, H); }
};
const scan = (p: Pen, s: Extract<Scr, { m: "scan" }>) => {
  const g = p.g; back(p); person(g, s.robe ? ROBE_BARE : SUIT, s.expr, 0, s.blink, 0, s.facing);
  // mesh dots + sweeping line
  const cy = 522; for (let i = 0; i < 7; i++) for (let j = 0; j < 8; j++) { const x = W / 2 - 204 + i * 68 + s.facing * 24, y = cy - 224 + j * 64; if (((x - W / 2) / 240) ** 2 + ((y - cy) / 250) ** 2 < 1) p.ell(x, y, 6, 6, "#5ff0ff", 2); }
  const ly = 230 + 540 * s.line; g.fillStyle = "rgba(95,240,255,0.35)"; g.fillRect(90, ly - 46, W - 180, 46); p.stroke([[90, ly], [W - 90, ly]], 12, "#5ff0ff");
  for (const [x, y, a, b] of [[56, 190, 1, 1], [W - 56, 190, -1, 1], [56, 880, 1, -1], [W - 56, 880, -1, -1]] as const) { p.stroke([[x + a * 100, y], [x, y], [x, y + b * 100]], 30); p.stroke([[x + a * 100, y], [x, y], [x, y + b * 100]], 16, "#ffffff"); }
  // progress ring
  p.ell(W / 2, H - 130, 74, 74, "#ffffff", 30); g.lineWidth = 24; g.strokeStyle = "#3fcf6a"; g.beginPath(); g.arc(W / 2, H - 130, 74, -Math.PI / 2, -Math.PI / 2 + 6.283 * s.prog); g.stroke();
  if (s.prog >= 1) { p.stroke([[W / 2 - 32, H - 130], [W / 2 - 8, H - 104], [W / 2 + 36, H - 158]], 17, "#2fae4e"); }
  else p.ell(W / 2, H - 130, 24, 24, "#e8483c", 0);
  if (s.flash > 0) { g.fillStyle = `rgba(255,255,255,${s.flash})`; g.fillRect(0, 0, W, H); }
};
export const drawScreen = (s: Scr) => {
  const key = JSON.stringify(s);
  if (key === last) return screenTex;
  last = key;
  const g = cv.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const p = new Pen(g);
  if (s.m === "scan") scan(p, s); else call(p, s);
  screenTex.needsUpdate = true;
  return screenTex;
};
