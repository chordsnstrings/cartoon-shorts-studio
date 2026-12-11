// Painted pictures for the outage short's screens (no text, no logos anywhere): the store's wall screen (calm hero
// wallpaper, glitch, dark, loading spinner, an all-green status board), the little display phones (on / off), the card
// reader (waiting / red cross), the register (on / off) and the office monitor (update arrows + progress bar / error).
import { ctex } from "./paint";

const INK = "#241726";
type G = CanvasRenderingContext2D;
const rr = (g: G, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};

/** calm hero wallpaper: soft colour waves (1024 x 576) */
export const heroTex = () => ctex("wallHero", 1024, 576, (g) => {
  const gr = g.createLinearGradient(0, 0, 1024, 576); gr.addColorStop(0, "#5ad0ff"); gr.addColorStop(0.5, "#8a6aff"); gr.addColorStop(1, "#ff7ac8");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 576);
  for (let i = 0; i < 4; i++) {
    g.fillStyle = `rgba(255,255,255,${0.12 + i * 0.05})`; g.beginPath(); g.moveTo(0, 576);
    for (let x = 0; x <= 1024; x += 16) g.lineTo(x, 330 + i * 60 + 50 * Math.sin(x / 150 + i * 1.3));
    g.lineTo(1024, 576); g.closePath(); g.fill();
  }
});
/** glitch: torn colour blocks and scan bands (k variant) */
export const glitchTex = (k: number) => ctex(`wallGlitch${k}`, 1024, 576, (g) => {
  g.fillStyle = "#1a1530"; g.fillRect(0, 0, 1024, 576);
  const cols = ["#5ad0ff", "#8a6aff", "#ff7ac8", "#ffffff", "#2a2450"];
  for (let i = 0; i < 18; i++) {
    const y = ((i * 97 + k * 131) % 560), h = 12 + ((i * 37 + k * 17) % 50), x = ((i * 173 + k * 59) % 400) - 100;
    g.fillStyle = cols[(i + k) % cols.length]; g.fillRect(x, y, 500 + ((i * 71) % 600), h);
  }
});
export const darkTex = () => ctex("darkScr", 256, 144, (g) => { g.fillStyle = "#14101e"; g.fillRect(0, 0, 256, 144); });
/** loading spinner on a pale screen, step k (0..7) of the bright dot */
export const spinTex = (k: number) => ctex(`wallSpin${k}`, 1024, 576, (g) => {
  g.fillStyle = "#eef1f8"; g.fillRect(0, 0, 1024, 576);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2, d = (i - k + 8) % 8, x = 512 + 120 * Math.cos(a), y = 288 + 120 * Math.sin(a);
    g.fillStyle = INK; g.beginPath(); g.arc(x, y, 34, 0, 6.283); g.fill();
    g.fillStyle = d === 0 ? "#3a64b8" : d === 7 ? "#7f9ad8" : d === 6 ? "#b7c4e6" : "#d6dcea"; g.beginPath(); g.arc(x, y, 26, 0, 6.283); g.fill();
  }
});
/** status board: rows of green dots + grey bars (no words), everything "fine" */
export const statusTex = () => ctex("wallStatus", 1024, 576, (g) => {
  g.fillStyle = "#f6f8fb"; g.fillRect(0, 0, 1024, 576);
  g.fillStyle = "#3a64b8"; g.fillRect(0, 0, 1024, 70);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 2; c++) {
    const x = 70 + c * 480, y = 110 + r * 76;
    g.fillStyle = INK; g.beginPath(); g.arc(x, y + 22, 28, 0, 6.283); g.fill();
    g.fillStyle = "#3fd16a"; g.beginPath(); g.arc(x, y + 22, 21, 0, 6.283); g.fill();
    g.strokeStyle = "#ffffff"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); g.moveTo(x - 10, y + 23); g.lineTo(x - 2, y + 31); g.lineTo(x + 12, y + 13); g.stroke();
    g.fillStyle = "#c9d0dc"; rr(g, x + 50, y + 10, 300 - ((r * 53 + c * 31) % 120), 24, 12); g.fill();
  }
});
/** little display phone face: on (bright wallpaper) / off */
export const phoneOnTex = () => ctex("phoneOn", 128, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 128, 256); gr.addColorStop(0, "#5ad0ff"); gr.addColorStop(0.55, "#8a6aff"); gr.addColorStop(1, "#ff7ac8");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { g.fillStyle = "rgba(255,255,255,0.75)"; rr(g, 14 + c * 38, 30 + r * 44, 26, 26, 7); g.fill(); }
});
export const phoneOffTex = () => ctex("phoneOff", 128, 256, (g) => { g.fillStyle = "#16131f"; g.fillRect(0, 0, 128, 256); });
/** card reader face: waiting (contactless waves) or a red cross */
export const readerTex = (k: "ok" | "no" | "dark") => ctex(`reader_${k}`, 256, 256, (g) => {
  g.fillStyle = k === "no" ? "#ffe2e0" : k === "dark" ? "#16131f" : "#eef7ff"; g.fillRect(0, 0, 256, 256);
  if (k === "dark") return;
  g.lineCap = "round";
  if (k === "ok") {
    for (const r of [40, 70, 100]) { g.strokeStyle = "#3a64b8"; g.lineWidth = 16; g.beginPath(); g.arc(70, 128, r, -0.7, 0.7); g.stroke(); }
  } else {
    g.fillStyle = INK; g.beginPath(); g.arc(128, 128, 96, 0, 6.283); g.fill();
    g.fillStyle = "#e8483c"; g.beginPath(); g.arc(128, 128, 84, 0, 6.283); g.fill();
    g.strokeStyle = "#ffffff"; g.lineWidth = 26; g.beginPath(); g.moveTo(88, 88); g.lineTo(168, 168); g.moveTo(168, 88); g.lineTo(88, 168); g.stroke();
  }
});
/** register screen: tiles on (a till grid) / off */
export const registerTex = (on: boolean) => ctex(`register_${on}`, 384, 256, (g) => {
  g.fillStyle = on ? "#f2f5fa" : "#16131f"; g.fillRect(0, 0, 384, 256);
  if (!on) return;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { g.fillStyle = ["#5ad0ff", "#8a6aff", "#3fd16a", "#ffd84a"][(r + c) % 4]; rr(g, 20 + c * 90, 30 + r * 72, 74, 56, 10); g.fill(); }
});
/** office monitor: two circling update arrows + a progress bar (step 0..10) or a big red error triangle */
export const monitorTex = (k: number | "err") => ctex(`monitor_${k}`, 768, 448, (g) => {
  if (k === "err") {
    g.fillStyle = "#3a1626"; g.fillRect(0, 0, 768, 448);
    g.fillStyle = INK; g.beginPath(); g.moveTo(384, 50); g.lineTo(590, 390); g.lineTo(178, 390); g.closePath(); g.fill();
    g.fillStyle = "#ffd23c"; g.beginPath(); g.moveTo(384, 82); g.lineTo(560, 372); g.lineTo(208, 372); g.closePath(); g.fill();
    g.fillStyle = INK; rr(g, 366, 170, 36, 120, 16); g.fill(); g.beginPath(); g.arc(384, 330, 22, 0, 6.283); g.fill();
    return;
  }
  g.fillStyle = "#1e2a4a"; g.fillRect(0, 0, 768, 448);
  // two circling arrows
  g.strokeStyle = "#7ff6ff"; g.lineWidth = 28; g.lineCap = "butt";
  const cx = 384, cy = 180, R = 100, rot = (k as number) * 0.5;
  for (const a0 of [0, Math.PI]) {
    g.beginPath(); g.arc(cx, cy, R, a0 + rot, a0 + rot + 2.3); g.stroke();
    const a = a0 + rot + 2.3, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a), tx = -Math.sin(a), ty = Math.cos(a);
    g.fillStyle = "#7ff6ff"; g.beginPath(); g.moveTo(x + 34 * Math.cos(a), y + 34 * Math.sin(a)); g.lineTo(x - 34 * Math.cos(a), y - 34 * Math.sin(a)); g.lineTo(x + 40 * tx, y + 40 * ty); g.closePath(); g.fill();
  }
  // progress bar
  g.fillStyle = "#0e1428"; rr(g, 104, 340, 560, 50, 25); g.fill();
  g.fillStyle = "#3fd16a"; rr(g, 110, 346, Math.max(40, 548 * (k as number) / 10), 38, 19); g.fill();
});
/** server rack front: rows of LEDs, green (blink variant) or all red */
export const rackTex = (k: "g0" | "g1" | "red" | "off") => ctex(`rack_${k}`, 256, 512, (g) => {
  g.fillStyle = "#23262f"; g.fillRect(0, 0, 256, 512);
  for (let r = 0; r < 10; r++) {
    const y = 20 + r * 49;
    g.fillStyle = "#30343f"; g.fillRect(14, y, 228, 38); g.strokeStyle = "#15171d"; g.lineWidth = 4; g.strokeRect(14, y, 228, 38);
    for (let i = 0; i < 4; i++) {
      const on = k === "off" ? false : k === "red" ? true : ((r * 3 + i + (k === "g1" ? 1 : 0)) % 3) !== 0;
      g.fillStyle = k === "off" ? "#2a2d36" : k === "red" ? "#ff4a3a" : on ? "#5aff7a" : "#2c6a3a"; g.beginPath(); g.arc(160 + i * 20, y + 19, 6, 0, 6.283); g.fill();
    }
    g.fillStyle = "#15171d"; for (let i = 0; i < 6; i++) g.fillRect(28 + i * 18, y + 10, 8, 18);
  }
});

// ======================= duo short additions =======================
/** a lit foldable's inner screen picture (w x h canvas): gradient wallpaper, an app grid, the soft crease down the middle */
export const foldScreen = (g: G, x: number, y: number, w: number, h: number) => {
  const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, "#5ad0ff"); gr.addColorStop(0.5, "#8a6aff"); gr.addColorStop(1, "#ff7ac8");
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  const n = 6, m = 5, cw = w / n, ch = h / m;
  for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) { g.fillStyle = "rgba(255,255,255,0.78)"; rr(g, x + c * cw + cw * 0.22, y + r * ch + ch * 0.2, cw * 0.56, ch * 0.56, cw * 0.14); g.fill(); }
  g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(x + w / 2 - w * 0.012, y, w * 0.024, h);
};
/** the store's wall screen: a giant open foldable floating on a soft gradient (1024 x 576) */
export const heroFoldTex = () => ctex("wallHeroFold", 1024, 576, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 576); gr.addColorStop(0, "#1d1a3a"); gr.addColorStop(1, "#3a2f6a");
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 576);
  g.fillStyle = "rgba(138,106,255,0.35)"; g.beginPath(); g.ellipse(512, 300, 420, 230, 0, 0, 6.283); g.fill();
  g.fillStyle = "#2b2f3a"; rr(g, 302, 90, 420, 380, 34); g.fill(); g.strokeStyle = INK; g.lineWidth = 10; g.stroke();
  foldScreen(g, 322, 110, 380, 340);
  g.strokeStyle = "rgba(20,16,30,0.5)"; g.lineWidth = 6; g.beginPath(); g.moveTo(512, 92); g.lineTo(512, 468); g.stroke();
  for (const [x, y, s] of [[230, 140, 22], [800, 120, 30], [860, 400, 20], [170, 420, 26]] as const) {
    g.fillStyle = "#fff6c8"; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? s * 0.35 : s; g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } g.closePath(); g.fill(); }
});
/** display foldable face (square-ish, open) */
export const foldOnTex = () => ctex("foldOn", 256, 232, (g) => { foldScreen(g, 0, 0, 256, 232); });
/** stream chat on the monitor (768 x 448): rows of message bars with little icons; happy = hearts, shock = gasping faces */
export const chatTex = (mode: "happy" | "shock", k: number) => ctex(`chat_${mode}${k}`, 768, 448, (g) => {
  g.fillStyle = "#1c1a2c"; g.fillRect(0, 0, 768, 448);
  g.fillStyle = mode === "happy" ? "#8a6aff" : "#e8483c"; g.fillRect(0, 0, 768, 40);
  g.fillStyle = "#ff4040"; g.beginPath(); g.arc(34, 20, 11, 0, 6.283); g.fill();
  const cols = ["#5ad0ff", "#ffd166", "#8ee3c8", "#ff8fb1", "#b39ddb"];
  for (let i = 0; i < 6; i++) {
    const y = 66 + i * 62, o = (i + k) % 5;
    g.fillStyle = cols[o]; g.beginPath(); g.arc(44, y + 16, 16, 0, 6.283); g.fill();
    g.fillStyle = "#3a3754"; rr(g, 76, y, 280 + ((i * 97 + k * 31) % 220), 32, 16); g.fill();
    const ix = 76 + 300 + ((i * 97 + k * 31) % 220) + 10;
    if (mode === "happy") { g.fillStyle = "#ff4f7a"; g.beginPath(); g.moveTo(ix + 16, y + 30); g.bezierCurveTo(ix - 8, y + 12, ix + 4, y - 6, ix + 16, y + 8); g.bezierCurveTo(ix + 28, y - 6, ix + 40, y + 12, ix + 16, y + 30); g.fill(); }
    else { g.fillStyle = "#ffd84a"; g.beginPath(); g.arc(ix + 16, y + 16, 17, 0, 6.283); g.fill(); g.fillStyle = INK;
      g.beginPath(); g.arc(ix + 10, y + 11, 3, 0, 6.283); g.fill(); g.beginPath(); g.arc(ix + 22, y + 11, 3, 0, 6.283); g.fill();
      g.beginPath(); g.ellipse(ix + 16, y + 23, 5, 7, 0, 0, 6.283); g.fill(); }
  }
});
/** repair bench monitor (768 x 448): an open foldable drawn as a diagram, the crease dashed red */
export const benchTex = () => ctex("benchMon", 768, 448, (g) => {
  g.fillStyle = "#eef1f8"; g.fillRect(0, 0, 768, 448);
  g.strokeStyle = "#3a64b8"; g.lineWidth = 10; rr(g, 214, 64, 340, 320, 26); g.stroke();
  g.strokeStyle = "#e8483c"; g.setLineDash([22, 16]); g.lineWidth = 10; g.beginPath(); g.moveTo(384, 70); g.lineTo(384, 378); g.stroke(); g.setLineDash([]);
  g.strokeStyle = "#9aa3b8"; g.lineWidth = 6; for (const y of [130, 200, 270, 340]) { g.beginPath(); g.moveTo(250, y); g.lineTo(350, y); g.moveTo(418, y); g.lineTo(518, y); g.stroke(); }
});

/** the fold-count monitor (768 x 432): dark panel, a long empty bar slot, a little open-foldable icon on the left and a star
 *  socket on the right (the green fill + the lit star are separate meshes in world.ts) */
export const gaugeTex = () => ctex("gaugeBg", 768, 432, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 432); gr.addColorStop(0, "#1f2140"); gr.addColorStop(1, "#2c2350");
  g.fillStyle = gr; g.fillRect(0, 0, 768, 432);
  g.fillStyle = "#0f0e1c"; rr(g, 150, 166, 480, 100, 26); g.fill();
  g.strokeStyle = "#5a5f86"; g.lineWidth = 8; rr(g, 150, 166, 480, 100, 26); g.stroke();
  // open foldable icon
  g.fillStyle = "#2b2f3a"; rr(g, 36, 150, 92, 132, 14); g.fill(); g.strokeStyle = "#0b0a0c"; g.lineWidth = 6; g.stroke();
  foldScreen(g, 44, 160, 76, 112);
  // star socket
  g.fillStyle = "#3a3760"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 22 : 52; g.lineTo(694 + r * Math.cos(a), 216 + r * Math.sin(a)); } g.closePath(); g.fill();
  // little live dots along the top
  for (let i = 0; i < 5; i++) { g.fillStyle = i === 0 ? "#ff4040" : "#4a4f7a"; g.beginPath(); g.arc(60 + i * 40, 60, 12, 0, 6.283); g.fill(); }
});
/** segment ticks over the fill bar (transparent, 512 x 64): 10 segments */
export const gaugeTicks = () => ctex("gaugeTicks", 512, 64, (g) => {
  g.clearRect(0, 0, 512, 64); g.fillStyle = "rgba(15,14,28,0.9)";
  for (let i = 1; i < 10; i++) g.fillRect((i * 512) / 10 - 3, 0, 6, 64);
});
/** a lit gold star (256 x 256, transparent) */
export const starTex = () => ctex("goldStar", 256, 256, (g) => {
  g.clearRect(0, 0, 256, 256); g.fillStyle = "#ffd84a"; g.strokeStyle = "#0b0a0c"; g.lineWidth = 8; g.lineJoin = "round";
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 46 : 110; g.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a)); } g.closePath(); g.fill(); g.stroke();
});
/** the rig phone's inner screen (512 x 544): wallpaper + icon grid across both halves */
export const rigScreenTex = () => ctex("rigScreen", 512, 544, (g) => { foldScreen(g, 0, 0, 512, 544); });
/** the back of the folding half (256 x 544): cool silver-violet */
export const rigBackTex = () => ctex("rigBack", 256, 544, (g) => {
  g.fillStyle = "#b9b4d6"; g.fillRect(0, 0, 256, 544);
  g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(20, 0, 40, 544);
});

// ======================= remote short additions =======================
/** TV channels (1024 x 576), no text: sunny hills cartoon, an aquarium, a cooking show pot */
export const chanTex = (k: "hills" | "fish" | "cook" | "status") => ctex(`chan_${k}`, 1024, 576, (g) => {
  const R = (x: number, y: number, w: number, h: number, r: number, col: string) => { g.fillStyle = col; rr(g, x, y, w, h, r); g.fill(); };
  if (k === "hills") {
    const gr = g.createLinearGradient(0, 0, 0, 576); gr.addColorStop(0, "#4aa8ff"); gr.addColorStop(1, "#bfe6ff"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 576);
    g.fillStyle = "#ffd84a"; g.beginPath(); g.arc(820, 120, 70, 0, 6.283); g.fill();
    for (const [cx, cy, col] of [[250, 560, "#5fbf4a"], [700, 600, "#4aa83c"], [980, 560, "#6fd05a"]] as const) { g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, 420, 230, 0, Math.PI, 0); g.fill(); }
    R(430, 300, 150, 110, 6, "#fff3e0"); g.fillStyle = "#e8483c"; g.beginPath(); g.moveTo(410, 305); g.lineTo(505, 230); g.lineTo(600, 305); g.closePath(); g.fill();
    R(490, 350, 34, 60, 4, "#7a4a2a");
    for (const [x, y] of [[180, 120], [430, 80]]) { g.fillStyle = "#ffffff"; for (const [dx, r] of [[0, 34], [40, 44], [84, 32]]) { g.beginPath(); g.arc(x + dx, y, r, 0, 6.283); g.fill(); } }
  } else if (k === "fish") {
    const gr = g.createLinearGradient(0, 0, 0, 576); gr.addColorStop(0, "#2fb8d8"); gr.addColorStop(1, "#1a5fa8"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 576);
    g.fillStyle = "#f2d08a"; g.beginPath(); g.ellipse(512, 610, 700, 120, 0, 0, 6.283); g.fill();
    for (let i = 0; i < 5; i++) { g.fillStyle = "#3fbf6a"; g.fillRect(90 + i * 210, 380 - (i % 2) * 60, 22, 200); }
    const fish = (x: number, y: number, s: number, col: string) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, 70 * s, 44 * s, 0, 0, 6.283); g.fill(); g.beginPath(); g.moveTo(x - 60 * s, y); g.lineTo(x - 120 * s, y - 40 * s); g.lineTo(x - 120 * s, y + 40 * s); g.closePath(); g.fill();
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(x + 34 * s, y - 10 * s, 12 * s, 0, 6.283); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(x + 37 * s, y - 10 * s, 6 * s, 0, 6.283); g.fill(); };
    fish(380, 230, 1.5, "#ff8a3a"); fish(720, 330, 1.1, "#ffd84a"); fish(620, 150, 0.8, "#ff5a8a");
    g.fillStyle = "rgba(255,255,255,0.7)"; for (const [x, y, r] of [[480, 160, 10], [500, 110, 14], [520, 60, 9], [820, 260, 10]]) { g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); }
  } else if (k === "cook") {
    g.fillStyle = "#ffe6c8"; g.fillRect(0, 0, 1024, 576);
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) { g.fillStyle = "#ffd2a8"; g.fillRect(i * 120, j * 120, 120, 120); }
    R(0, 400, 1024, 176, 0, "#b98654");
    R(330, 250, 360, 190, 40, "#9aa3b8"); R(300, 240, 420, 40, 20, "#c9d0dc");
    g.fillStyle = "#e8483c"; for (const x of [430, 520, 600]) { g.beginPath(); g.arc(x, 236, 26, Math.PI, 0); g.fill(); }
    g.strokeStyle = "rgba(255,255,255,0.9)"; g.lineWidth = 16; g.lineCap = "round"; for (const x of [420, 512, 604]) { g.beginPath(); g.moveTo(x, 200); g.bezierCurveTo(x - 30, 160, x + 30, 120, x, 70); g.stroke(); }
  } else {
    // status page: pale page + header bar; key content in the central band (portrait inserts see ~40 %): a big yellow warning
    // triangle, a frozen clock under it, service rows with orange / red dots on both sides
    g.fillStyle = "#f4f6fb"; g.fillRect(0, 0, 1024, 576);
    R(0, 0, 1024, 64, 0, "#3a3f4c");
    for (const side of [0, 1]) for (let i = 0; i < 6; i++) { const x = side ? 700 : 40, y = 100 + i * 76; R(x, y, 284, 54, 14, "#ffffff"); R(x + 20, y + 19, 120 + ((i * 97) % 100), 16, 8, "#c9d0dc");
      g.fillStyle = (i + side) % 3 === 2 ? "#e8483c" : "#f08a2c"; g.beginPath(); g.arc(x + 250, y + 27, 13, 0, 6.283); g.fill(); }
    g.fillStyle = "#f2c43a"; g.beginPath(); g.moveTo(512, 90); g.lineTo(632, 290); g.lineTo(392, 290); g.closePath(); g.fill();
    g.strokeStyle = INK; g.lineWidth = 12; g.lineJoin = "round"; g.stroke();
    R(502, 145, 20, 90, 10, INK); g.fillStyle = INK; g.beginPath(); g.arc(512, 264, 12, 0, 6.283); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(512, 420, 92, 0, 6.283); g.fill(); g.strokeStyle = "#9aa3b8"; g.lineWidth = 14; g.stroke();
    g.strokeStyle = INK; g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); g.moveTo(512, 420); g.lineTo(512, 360); g.moveTo(512, 420); g.lineTo(556, 440); g.stroke();
  }
});
/** wall clock face (512 x 512): cream, 12 ticks, no numerals */
export const clockFaceTex = () => ctex("clockFace", 512, 512, (g) => {
  g.fillStyle = "#fbf6e8"; g.beginPath(); g.arc(256, 256, 252, 0, 6.283); g.fill();
  g.strokeStyle = INK; g.lineCap = "round";
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.lineWidth = i % 3 ? 10 : 18; g.beginPath(); g.moveTo(256 + 190 * Math.cos(a), 256 + 190 * Math.sin(a)); g.lineTo(256 + 228 * Math.cos(a), 256 + 228 * Math.sin(a)); g.stroke(); }
});
