// Emma's video-call screen: ONE live canvas texture redrawn whenever the screen state changes (pure function of the state).
// Layers: soft lilac call background (window + plant silhouettes) -> Emma (toon Pen, head-and-shoulders crop) ->
// glitch (RGB-split ghost copies, torn horizontal slices, pixel blocks, scan bands) -> call UI (self-view PiP of the user,
// mic + red hang-up buttons, a 10-dot "count" bar). No text anywhere.
import * as THREE from "three";
import { Pen, bodyFront, Outfit, Expr, INK } from "./toon";
import type { ScreenState, EmmaExpr } from "./story";

export const SW = 768, SH = 1072;
const EMMA: Outfit = { jacket: "#2fa39a", pants: "#3b3f52", boots: "#2b2630", hat: "hair", hair: "#9a4a2a", skin: "#f5d2b0", dress: "#2fa39a" };
const USER: Outfit = { jacket: "#ff8a3d", pants: "#3b3f52", boots: "#2b2630", hat: "hair", hair: "#2a2020", skin: "#e8b48c" };
const EX: Record<EmmaExpr, Expr> = { smile: "smile", grin: "grin", talk: "talk", sly: "smile", O: "ah", laugh: "cackle", shriek: "shriek", nervous: "nervous", deadpan: "neutral" };
const hh = (i: number) => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };

const mk = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const base = mk(SW, SH), out = mk(SW, SH), tint = mk(SW, SH);
export const screenTex = new THREE.CanvasTexture(out);
screenTex.colorSpace = THREE.SRGBColorSpace; screenTex.anisotropy = 8;
let lastKey = "";

const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
const bg = (g: CanvasRenderingContext2D) => {
  const gr = g.createLinearGradient(0, 0, 0, SH); gr.addColorStop(0, "#d9cff5"); gr.addColorStop(1, "#f3d9e8"); g.fillStyle = gr; g.fillRect(0, 0, SW, SH);
  // a window with soft daylight + a plant: her "room" behind her, out of focus (flat soft shapes)
  g.fillStyle = "#eef6ff"; rr(g, 470, 120, 240, 330, 18); g.fill(); g.fillStyle = "#cfe3f7"; g.fillRect(586, 120, 8, 330); g.fillRect(470, 280, 240, 8);
  g.fillStyle = "#9fc79a"; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(110 + 30 * Math.cos(i), 520 - 46 * i, 60, 34, 0.6 * Math.sin(i * 2), 0, 6.283); g.fill(); }
  g.fillStyle = "#c9b2e8"; g.fillRect(0, 760, SW, SH - 760);
};
const drawEmma = (g: CanvasRenderingContext2D, s: ScreenState, blink: number) => {
  const k = 1.72;
  g.save(); g.setTransform(k, 0, 0, k, SW / 2 - 300 * k, 60 - 105 * k);
  const reach: [[number, number] | null, [number, number] | null] | undefined = s.shrug > 0
    ? [[210 - 40 * s.shrug, 560 - 120 * s.shrug], [390 + 40 * s.shrug, 560 - 120 * s.shrug]] : undefined;
  bodyFront(new Pen(g), EMMA, { mode: "stand", expr: EX[s.expr], look: s.expr === "sly" ? 0.6 : 0, blink, headTilt: s.tilt, light: -2.1, seed: 4,
    ...(reach ? { reach } : {}), ...(s.wave ? { wave: s.wave } : {}) });
  g.restore();
};
const pip = (g: CanvasRenderingContext2D, s: ScreenState) => {
  const x = 36, y = 36, w = 168, h = 230;
  g.fillStyle = INK; rr(g, x - 8, y - 8, w + 16, h + 16, 26); g.fill();
  g.save(); rr(g, x, y, w, h, 20); g.clip();
  g.fillStyle = "#9cc3c8"; g.fillRect(x, y, w, h); g.fillStyle = "#5b4a8a"; g.fillRect(x, y + h * 0.55, w, h * 0.45);
  const k = 0.5; g.setTransform(k, 0, 0, k, x + w / 2 - 300 * k, y + 14 - 110 * k);
  const ex: Record<ScreenState["pip"], Expr> = { smile: "smile", shock: "shock", neutral: "neutral", nervous: "nervous", laugh: "laugh" };
  bodyFront(new Pen(g), USER, { mode: "stand", expr: ex[s.pip], phones: "#ff6ac0", light: -2.1, seed: 2, ...(s.pip === "shock" ? { reach: [[215, 250], [385, 250]] } : {}) });
  g.restore();
};
const ui = (g: CanvasRenderingContext2D, s: ScreenState) => {
  // count bar: 10 dots (filled = counted, the 40 % mark)
  const y0 = SH - 205;
  g.fillStyle = "rgba(36,23,38,0.55)"; rr(g, 104, y0 - 34, SW - 208, 68, 34); g.fill();
  for (let i = 0; i < 10; i++) {
    const dx = 150 + i * 52, fall = s.drop > 0 && i < s.dots ? Math.max(0, s.drop * 1.6 - i * 0.12) : 0;
    const y = y0 + 230 * fall * fall, on = i < s.dots;
    g.fillStyle = on ? "#ffd84a" : "rgba(255,255,255,0.35)"; g.beginPath(); g.arc(dx, y, 17, 0, 6.283); g.fill();
    if (on) { g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); }
  }
  // mic (white) + hang-up (red) buttons
  const by = SH - 92;
  g.fillStyle = "#f4f2ee"; g.beginPath(); g.arc(SW / 2 - 90, by, 46, 0, 6.283); g.fill(); g.lineWidth = 6; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; rr(g, SW / 2 - 102, by - 28, 24, 40, 12); g.fill(); g.fillRect(SW / 2 - 92, by + 14, 4, 14);
  g.fillStyle = "#e8483c"; g.beginPath(); g.arc(SW / 2 + 90, by, 46, 0, 6.283); g.fill(); g.stroke();
  g.fillStyle = "#ffffff"; g.save(); g.translate(SW / 2 + 90, by); g.rotate(2.36); rr(g, -26, -9, 52, 18, 9); g.fill(); g.restore();
  // live dot
  g.fillStyle = "#3fd16a"; g.beginPath(); g.arc(SW - 60, 62, 14, 0, 6.283); g.fill();
};
const glitch = (g: CanvasRenderingContext2D, k: number, seed: number) => {
  // RGB split: magenta + cyan ghost copies of the picture, offset sideways
  const off = 10 + 34 * k;
  for (const [col, dx, dy] of [["#ff2bd6", -off, -off * 0.25], ["#21e6ff", off, off * 0.2]] as const) {
    const t = tint.getContext("2d")!;
    t.globalCompositeOperation = "source-over"; t.clearRect(0, 0, SW, SH); t.drawImage(base, 0, 0);
    t.globalCompositeOperation = "multiply"; t.fillStyle = col; t.fillRect(0, 0, SW, SH);
    t.globalCompositeOperation = "destination-in"; t.drawImage(base, 0, 0);
    g.globalAlpha = 0.55 * k; g.globalCompositeOperation = "screen"; g.drawImage(tint, dx, dy); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  }
  // torn slices
  const n = Math.round(4 + 10 * k);
  for (let i = 0; i < n; i++) {
    const y = Math.floor(hh(seed * 13 + i) * SH), h = 14 + Math.floor(70 * hh(seed * 7 + i * 3) * k), dx = (hh(seed * 5 + i * 11) - 0.5) * 180 * k;
    g.drawImage(base, 0, y, SW, h, dx, y, SW, h);
  }
  // pixel blocks + scan bands
  const cols = ["#ff2bd6", "#21e6ff", "#ffffff", "#241726", "#ffd84a"];
  for (let i = 0; i < Math.round(18 * k); i++) {
    const s = 20 + Math.floor(50 * hh(seed * 3 + i)), x = Math.floor(hh(seed * 17 + i * 5) * SW), y = Math.floor(hh(seed * 23 + i * 7) * SH);
    g.fillStyle = cols[i % cols.length]; g.globalAlpha = 0.85; g.fillRect(x, y, s * 2.2, s); g.globalAlpha = 1;
  }
  g.fillStyle = `rgba(255,255,255,${0.08 + 0.1 * k})`; for (let y = (seed * 37) % 24; y < SH; y += 24) g.fillRect(0, y, SW, 6);
};
/** redraw the screen for state s (seed = frame, for glitch randomness); returns the shared texture */
export const drawScreen = (s: ScreenState, seed: number, blink: number) => {
  const gk = Math.round(s.glitch * 20) / 20;
  const key = JSON.stringify([s.expr, Math.round(s.wave * 20), gk, s.dots, Math.round(s.drop * 30), s.pip, Math.round(s.shrug * 20), Math.round(s.tilt), blink, gk > 0 ? seed : 0]);
  if (key === lastKey) return screenTex;
  lastKey = key;
  const b = base.getContext("2d")!;
  b.setTransform(1, 0, 0, 1, 0, 0); bg(b); drawEmma(b, s, blink);
  const g = out.getContext("2d")!;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, SW, SH);
  if (gk > 0) {
    // the whole picture jitters sideways / up-down with the glitch
    const jx = (hh(seed * 29) - 0.5) * 50 * gk, jy = (hh(seed * 31) - 0.5) * 24 * gk;
    g.fillStyle = "#1a1530"; g.fillRect(0, 0, SW, SH); g.drawImage(base, jx, jy);
    glitch(g, gk, seed);
  } else g.drawImage(base, 0, 0);
  pip(g, s); ui(g, s);
  screenTex.needsUpdate = true;
  return screenTex;
};
