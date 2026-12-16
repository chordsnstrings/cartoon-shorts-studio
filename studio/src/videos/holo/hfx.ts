// Effect cards + icons of the holo short (all text-free): cereal bowl, smart glasses, a projected hologram bust, crossed-out
// camera, face cards (the AI's guesses), robot badge, speech bubble with a question mark, caller-notice card.
import { Pen, INK, P2, rrect, bodyFront, Outfit, Expr } from "./toon";
import { SUIT, SUIT_CYAN } from "./outfits";

/** a chunky cereal bowl with a spoon (360 x 260) */
export const fxBowl = (p: Pen) => {
  p.stroke([[238, 92], [318, 18]], 26); p.stroke([[238, 92], [318, 18]], 13, "#c9d0dc");
  p.ell(180, 100, 138, 40, "#fffdf6", 10);
  ["#f2a93a", "#e8604c", "#ffd84a", "#8a6ad0", "#f2a93a", "#e8604c", "#ffd84a"].forEach((c, i) => p.ell(82 + i * 33, 96 + (i % 2 ? 10 : -8), 17, 13, c, 5));
  const b: P2[] = []; for (let a = 0; a <= 180; a += 10) b.push([180 + 140 * Math.cos((a * Math.PI) / 180), 106 + 130 * Math.sin((a * Math.PI) / 180)]);
  b.push([60, 124], [180, 142], [300, 124]); p.poly(b, "#ff9a3c", 11); p.stroke([[74, 178], [180, 198], [286, 178]], 14, "#fff3dc");
};
/** the smart glasses, front view (560 x 260); g = display glow 0..1 */
export const fxGlasses = (p: Pen, g: number) => {
  for (const sd of [-1, 1]) {
    const c = 280 + sd * 122, b = rrect(c - 102, 54, c + 102, 214, 58);
    p.poly(b, "#dff6fb", 0);
    p.poly([[c - 60, 190], [c - 8, 70], [c + 24, 70], [c - 28, 190]], "#ffffff", 0);
    p.poly(b, null, 46); const gr = p.g; gr.lineWidth = 26; gr.strokeStyle = "#3d4466"; p.path(b, true); gr.stroke();
    p.stroke([[280 + sd * 226, 92], [280 + sd * 262, 76]], 40); p.stroke([[280 + sd * 226, 92], [280 + sd * 258, 78]], 20, "#3d4466");
  }
  p.stroke([[262, 104], [298, 104]], 42); p.stroke([[256, 104], [304, 104]], 22, "#3d4466");
  p.poly(rrect(414, 92, 476, 136, 12), g > 0.5 ? "#5ff0ff" : "#9fdfe8", 6);
};
const FACES: Expr[] = ["smile", "shock", "laugh", "sad", "grin"];
/** a hologram bust in a soft cyan beam (480 x 700, soft card): k = flicker seed, mouth open or not */
export const fxHolo = (p: Pen, k: number, open: boolean) => {
  const g = p.g;
  const gr = g.createLinearGradient(0, 690, 0, 330); gr.addColorStop(0, "rgba(120,245,255,0.75)"); gr.addColorStop(1, "rgba(120,245,255,0.12)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(222, 695); g.lineTo(258, 695); g.lineTo(440, 360); g.lineTo(40, 360); g.closePath(); g.fill();
  g.save(); g.beginPath(); g.rect(0, 0, 480, 560); g.clip();
  const q = 1.12; g.transform(q, 0, 0, q, 240 - 300 * q, 40 - 192 * q);
  bodyFront(new Pen(g), SUIT_CYAN, { mode: "stand", expr: open ? "talk" : "smile_closed", light: -2.1, seed: 2 });
  g.restore();
  g.save(); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(255,255,255,0.28)"; for (let y = (k * 7) % 22; y < 560; y += 22) g.fillRect(0, y, 480, 7); g.restore();
  // fade the cut edge of the body into the beam
  g.save(); g.globalCompositeOperation = "destination-out"; const f = g.createLinearGradient(0, 430, 0, 560); f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(1, "rgba(0,0,0,0.85)"); g.fillStyle = f; g.fillRect(0, 430, 480, 130); g.restore();
};
/** a camera with a red no-entry ring (320 x 320) */
export const fxCamNo = (p: Pen) => {
  p.poly(rrect(66, 112, 206, 214, 20), "#8fa6cc", 10); p.poly([[206, 146], [258, 118], [258, 208], [206, 180]], "#8fa6cc", 10); p.ell(136, 163, 34, 34, "#2b3350", 8); p.ell(126, 153, 10, 10, "#ffffff", 0);
  p.ell(160, 162, 138, 138, null, 40); p.g.lineWidth = 24; p.g.strokeStyle = "#f0473a"; p.g.beginPath(); p.g.ellipse(160, 162, 138, 138, 0, 0, 6.283); p.g.stroke();
  p.stroke([[64, 66], [256, 258]], 40); p.stroke([[66, 68], [254, 256]], 24, "#f0473a");
};
/** one of the AI's guess cards: his face with expression n (300 x 340); on = the chosen one (gold frame) */
export const fxFaceCard = (p: Pen, n: number, on = false) => {
  const bg = ["#bfe9ff", "#ffe2a0", "#c9f2c0", "#d9cff5", "#ffd0da"][n % 5], r = rrect(12, 12, 288, 328, 26);
  p.poly(r, bg, 0);
  const g = p.g; g.save(); p.path(r, true); g.clip(); const q = 0.98; g.transform(q, 0, 0, q, 150 - 300 * q, 60 - 196 * q);
  bodyFront(new Pen(g), SUIT as Outfit, { mode: "stand", expr: FACES[n % 5], light: -2.1, seed: 2 }); g.restore();
  if (on) { p.poly(r, null, 34); p.g.lineWidth = 20; p.g.strokeStyle = "#ffd23c"; p.path(r, true); p.g.stroke(); } else { p.g.fillStyle = "rgba(40,30,60,0.28)"; p.path(r, true); p.g.fill(); p.poly(r, null, 13); }
};
/** small robot-head badge (drawn at x, y, half-width s): marks the picture as AI-made */
export const bot = (p: Pen, x: number, y: number, s: number, lw = 7) => {
  p.stroke([[x, y - 0.7 * s], [x, y - 1.15 * s]], lw + 2); p.ell(x, y - 1.2 * s, 0.2 * s, 0.2 * s, "#ffd84a", lw * 0.7);
  for (const d of [-1, 1]) p.ell(x + d * 1.02 * s, y + 0.08 * s, 0.17 * s, 0.34 * s, "#57e4dd", lw * 0.7);
  p.poly(rrect(x - s, y - 0.74 * s, x + s, y + 0.86 * s, 0.42 * s), "#ffffff", lw); p.poly(rrect(x - 0.76 * s, y - 0.48 * s, x + 0.76 * s, y + 0.6 * s, 0.3 * s), "#1d2432", 0);
  for (const d of [-0.34, 0.34]) p.ell(x + d * s, y - 0.05 * s, 0.14 * s, 0.19 * s, "#7ff6ff", 0); p.arc(x, y + 0.2 * s, 0.26 * s, 0.16 * s, 15, 165, 0.1 * s, "#7ff6ff");
};
/** speech bubble with a fat question mark (320 x 300); tail down-left */
export const fxAsk = (p: Pen) => {
  p.poly([[70, 190], [140, 210], [36, 286]], "#ffffff", 11); p.poly(rrect(14, 14, 306, 218, 60), "#ffffff", 11); p.poly([[84, 186], [140, 190], [120, 214], [78, 206]], "#ffffff", 0);
  const pts: P2[] = []; for (let a = 200; a <= 400; a += 12) pts.push([160 + 38 * Math.cos((a * Math.PI) / 180), 84 + 36 * Math.sin((a * Math.PI) / 180)]); pts.push([160, 126], [160, 140]);
  p.stroke(pts, 34); p.stroke(pts, 19, "#5ab8f0"); p.ell(160, 176, 15, 15, "#5ab8f0", 7);
};
/** outfit-change cloud: cream lobes that pop as one solid puff, then shrink away (512 x 512), u 0..1 */
export const fxPoofBig = (p: Pen, u: number) => {
  const R = 96 * (1 - 0.25 * u), r = 104 * Math.pow(1 - u, 0.55); if (r < 8) return;
  for (let i = 0; i < 7; i++) { const a = i * 0.898 + 0.3 + 0.5 * u; p.ell(256 + R * Math.cos(a), 256 + R * Math.sin(a), r, r, i % 2 ? "#fff3dc" : "#ffe7b0", 11); }
  p.ell(256, 256, 120 * (1 - u), 120 * (1 - u), "#fff3dc", 0);
};
