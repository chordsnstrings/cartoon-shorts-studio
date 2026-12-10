// Effect cards for the outage short (no text, no logos anywhere): a hand-held phone with a screen icon, a cloud
// that leaves, a red error bubble, a hooded hacker pictogram, a red cross stamp, an open product box, wifi arcs,
// sweat drop, a power spark star. Drawn with the same Pen (plum ink).
import { Pen, INK, P2, rrect } from "./toon";

export type PhoneMode = "on" | "err" | "out" | "lock" | "x" | "new" | "spin";
/** a phone held up (256 x 448): dark body, screen with an icon */
export const fxPhone = (p: Pen, mode: PhoneMode, k = 0) => {
  p.poly(rrect(28, 16, 228, 432, 34), "#2b2f3a", 10);
  const scr = mode === "err" || mode === "x" ? "#ffe2e0" : mode === "lock" ? "#e9ecf3" : mode === "out" ? "#eaf2ff" : null;
  if (scr) p.poly(rrect(44, 34, 212, 414, 22), scr, 0);
  else {
    const g = p.g.createLinearGradient(44, 34, 212, 414); g.addColorStop(0, "#5ad0ff"); g.addColorStop(0.55, "#8a6aff"); g.addColorStop(1, "#ff7ac8");
    p.g.fillStyle = g; p.poly(rrect(44, 34, 212, 414, 22), null, 0); p.g.fill();
  }
  p.poly(rrect(100, 46, 156, 62, 8), INK, 0); // notch
  if (mode === "on" || mode === "new") {
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) p.poly(rrect(66 + c * 46, 96 + r * 56, 98 + c * 46, 128 + r * 56, 9), "rgba(255,255,255,0.85)", 0);
  } else if (mode === "err" || mode === "x") {
    p.ell(128, 224, 62, 62, "#e8483c", 9);
    if (mode === "err") { p.poly(rrect(118, 178, 138, 240, 9), "#ffffff", 0); p.ell(128, 262, 11, 11, "#ffffff", 0); }
    else { p.stroke([[100, 196], [156, 252]], 18, "#ffffff"); p.stroke([[156, 196], [100, 252]], 18, "#ffffff"); }
  } else if (mode === "lock") {
    p.arc(128, 200, 36, 40, 180, 360, 16, INK);
    p.poly(rrect(78, 200, 178, 282, 14), "#9aa3b8", 9);
    p.ell(128, 236, 11, 11, INK, 0); p.poly([[122, 240], [134, 240], [138, 264], [118, 264]], INK, 0);
  } else if (mode === "out") {
    // a person outline with a small red minus badge: signed out
    p.ell(128, 190, 34, 34, "#c9d3e6", 8); p.poly([[70, 300], [80, 252], [128, 236], [176, 252], [186, 300]], "#c9d3e6", 8);
    p.ell(176, 284, 26, 26, "#e8483c", 7); p.stroke([[162, 284], [190, 284]], 9, "#ffffff");
  } else if (mode === "spin") {
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, on = Math.floor(k * 8) % 8 === i; p.dot(128 + 50 * Math.cos(a), 224 + 50 * Math.sin(a), on ? 15 : 10, on ? "#ffffff" : "rgba(255,255,255,0.5)"); }
  }
};
/** a puffy cloud with a sad face (384 x 256) */
export const fxCloudSad = (p: Pen) => {
  p.poly(cloudPts(192, 140, 1), "#ffffff", 10);
  for (const x of [156, 228]) p.ell(x, 132, 9, 13, INK, 0);
  p.arc(192, 192, 26, 18, 200, 340, 8, INK);
};
const cloudPts = (cx: number, cy: number, s: number): P2[] => {
  const pts: P2[] = [];
  const bumps: [number, number, number][] = [[-110, 20, 48], [-62, -32, 60], [10, -56, 72], [80, -26, 58], [124, 22, 44]];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
    let r = 0;
    if (dy > 0.25) r = Math.min(150 / Math.max(0.3, Math.abs(dx)), 62 / dy);
    else for (const [bx, by, br] of bumps) { const t = bx * dx + by * dy, d2 = bx * bx + by * by - t * t; if (d2 < br * br) r = Math.max(r, t + Math.sqrt(br * br - d2)); }
    pts.push([cx + dx * r * s, cy + dy * r * s]);
  }
  return pts;
};
/** red error bubble with "!" made of a bar + dot (256 x 256) */
export const fxErr = (p: Pen) => {
  p.poly([[96, 196], [80, 248], [140, 204]], "#e8483c", 9);
  p.ell(128, 120, 96, 92, "#e8483c", 10);
  p.poly(rrect(114, 54, 142, 140, 12), "#ffffff", 0); p.ell(128, 172, 16, 16, "#ffffff", 0);
};
/** a hooded hacker pictogram in a white bubble (384 x 384): dark hood, no face, a little laptop */
export const fxHacker = (p: Pen) => {
  p.ell(192, 180, 160, 150, "#ffffff", 10);
  p.poly([[120, 270], [118, 170], [150, 104], [192, 88], [234, 104], [266, 170], [264, 270]], "#3a3550", 9);
  p.ell(192, 170, 46, 54, "#1a1726", 0);
  p.poly([[124, 250], [260, 250], [276, 290], [108, 290]], "#9aa3b8", 8);
  p.poly([[140, 200], [244, 200], [254, 252], [130, 252]], "#c9d0dc", 8);
};
/** big red cross stamp (384 x 384), k = scale-in 0..1 */
export const fxCross = (p: Pen, k = 1) => {
  const s = 0.6 + 0.4 * k, a = 150 * s;
  p.stroke([[192 - a, 192 - a], [192 + a, 192 + a]], 70 * s, INK); p.stroke([[192 + a, 192 - a], [192 - a, 192 + a]], 70 * s, INK);
  p.stroke([[192 - a, 192 - a], [192 + a, 192 + a]], 50 * s, "#e8483c"); p.stroke([[192 + a, 192 - a], [192 - a, 192 + a]], 50 * s, "#e8483c");
};
/** an open white product box, lid leaning behind (384 x 320) */
export const fxBoxOpen = (p: Pen) => {
  p.poly([[60, 40], [324, 40], [312, 150], [72, 150]], "#f6f6f8", 9); // lid behind
  p.poly([[40, 140], [344, 140], [344, 300], [40, 300]], "#ffffff", 10);
  p.poly([[60, 150], [324, 150], [324, 176], [60, 176]], "#d9dde6", 0);
};
/** wifi arcs (256 x 256): u animates the arcs lighting up from the dot; col = arc colour */
export const fxWifi = (p: Pen, u: number, col = "#3fd16a") => {
  for (let i = 0; i < 3; i++) {
    const r = 46 + i * 40, on = (u * 4) % 4 > i;
    p.arc(128, 210, r, r, 225, 315, 22, INK); p.arc(128, 210, r, r, 227, 313, 12, on ? col : "#c9d0dc");
  }
  p.dot(128, 210, 18, INK); p.dot(128, 210, 11, col);
};
/** a white-yellow power spark star (512 x 512), t = 0..1 */
export const fxSpark = (p: Pen, t: number) => {
  const k = t < 0.3 ? 0.6 + 1.3 * t : 1 - 0.6 * (t - 0.3);
  const star = (R: number, r: number, n: number, rot: number): P2[] => Array.from({ length: n * 2 }, (_, i) => {
    const a = rot + (i * Math.PI) / n, rr = i % 2 ? r : R * (0.8 + 0.2 * Math.sin(i * 5.1));
    return [256 + rr * Math.cos(a), 256 + rr * Math.sin(a)] as P2;
  });
  p.poly(star(220 * k, 90 * k, 7, 0.4), "#7ff6ff", 12);
  p.poly(star(130 * k, 55 * k, 7, 0.7), "#ffffff", 0);
};
export const fxSweat = (p: Pen) => p.poly([[64, 10], [100, 90], [96, 120], [64, 146], [32, 120], [28, 90]], "#9ad8ff", 7);
/** cream cartoon poof (256 x 256) */
export const fxPoof = (p: Pen, t: number) => {
  const k = 0.5 + 0.6 * t;
  for (const [x, y, r] of [[128, 140, 60], [80, 120, 44], [176, 118, 46], [110, 84, 40], [158, 80, 38]] as const) p.ell(128 + (x - 128) * k, 128 + (y - 128) * k, r * k, r * k, "#fff3dc", 8);
};

// ======================= duo short: the foldable + icons =======================
/** a foldable held open in two hands (512 x 448). open 0 (shut, back of the top half showing) .. 1 (flat).
 *  mode: dark (screen off), on (wallpaper), line (failing: bright line at the fold, k grows a dark patch along it). */
export const fxFold = (p: Pen, open: number, mode: "dark" | "on" | "line", k = 0) => {
  const g = p.g, hx = 256, y0 = 40, y1 = 412, half = 222;
  const th = Math.PI * (1 - open), cx = Math.cos(th), rx = hx + half * cx;
  // left half (always facing us)
  const scr = (x0: number, x1: number) => {
    if (mode === "dark") { p.poly(rrect(x0, y0 + 16, x1, y1 - 16, 14), "#14101e", 0); return; }
    const gr = g.createLinearGradient(x0, y0, x1 + (x1 - x0), y1); gr.addColorStop(0, "#5ad0ff"); gr.addColorStop(0.5, "#8a6aff"); gr.addColorStop(1, "#ff7ac8");
    g.fillStyle = gr; p.poly(rrect(x0, y0 + 16, x1, y1 - 16, 14), null, 0); g.fill();
    const n = Math.max(1, Math.round((x1 - x0) / 66));
    for (let r = 0; r < 5; r++) for (let c = 0; c < n; c++) { const cw = (x1 - x0) / n, x = x0 + c * cw;
      if (cw > 30) p.poly(rrect(x + cw * 0.24, y0 + 40 + r * 68, x + cw * 0.76, y0 + 40 + r * 68 + cw * 0.52, 9), "rgba(255,255,255,0.8)", 0); }
  };
  p.poly(rrect(hx - half - 14, y0, hx + 4, y1, 30), "#2b2f3a", 10);
  scr(hx - half + 2, hx - 2);
  if (cx < -0.02) {
    // top half folded over us: its back (dark body, camera bump)
    const x0 = Math.min(rx, hx), x1 = hx;
    p.poly(rrect(x0 - 14, y0, x1 + 6, y1, Math.min(30, (x1 - x0) / 2 + 6)), "#3a3f4c", 10);
    if (x1 - x0 > 80) p.poly(rrect(x0 + 18, y0 + 22, x0 + 18 + Math.min(70, (x1 - x0) * 0.4), y0 + 110, 16), "#22252e", 7);
  } else if (cx > 0.02) {
    p.poly(rrect(hx - 4, y0, rx + 14, y1, Math.min(30, (rx - hx) / 2 + 6)), "#2b2f3a", 10);
    scr(hx + 2, rx - 2);
  }
  // the crease
  p.stroke([[hx, y0 + 14], [hx, y1 - 14]], 5, "rgba(20,16,30,0.55)");
  if (mode === "line" && open > 0.85) {
    // dark patch: a soft inky violet-black stain hugging the fold, growing up and down it with k (no shards: not an impact)
    if (k > 0.18) {
      const u = Math.min(1, (k - 0.18) / 0.82), h = 60 + 290 * u, w = 22 + 46 * u, cy = (y0 + y1) / 2 + 20;
      const top = Math.max(y0 + 18, cy - h / 2), bot = Math.min(y1 - 18, cy + h / 2);
      for (const [sc, col] of [[1.7, "rgba(40,20,70,0.35)"], [1.3, "rgba(30,14,52,0.6)"], [1.0, "#160c26"]] as const) {
        const pts: P2[] = [];
        for (let i = 0; i <= 32; i++) { const a2 = (i / 32) * Math.PI * 2, j = 0.85 + 0.15 * Math.sin(i * 2.1 + 1.3);
          pts.push([hx + Math.cos(a2) * w * sc * j, Math.max(y0 + 18, Math.min(y1 - 18, (top + bot) / 2 + Math.sin(a2) * (bot - top) * 0.5 * Math.min(1.12, sc)))]); }
        p.poly(pts, col, 0);
      }
    }
    // jagged white cracks branching off the fold
    if (k > 0.25) {
      const u = Math.min(1, (k - 0.25) / 0.5);
      for (const [sx, sy, dir] of [[hx, 150, -1], [hx, 260, 1], [hx, 330, -1], [hx, 110, 1]] as const) {
        const pts: P2[] = [[sx, sy]]; let x = sx, y = sy;
        for (let i = 0; i < 4; i++) { x += dir * (26 + 10 * Math.sin(i * 3.1 + sy)) * u; y += (i % 2 ? -18 : 22) * u; pts.push([x, y]); }
        p.stroke(pts, 9, INK); p.stroke(pts, 5, "#ffffff");
      }
    }
    // the bright line: white with a cyan halo, full height
    p.stroke([[hx, y0 + 16], [hx, y1 - 16]], 22, "#7ff6ff");
    p.stroke([[hx, y0 + 16], [hx, y1 - 16]], 10, "#ffffff");
  }
};
/** a closed foldable held up (256 x 448): tall narrow outer screen lit with a wallpaper */
export const fxFoldShut = (p: Pen) => {
  p.poly(rrect(52, 16, 204, 432, 30), "#2b2f3a", 10);
  const g = p.g.createLinearGradient(66, 34, 190, 414); g.addColorStop(0, "#5ad0ff"); g.addColorStop(0.55, "#8a6aff"); g.addColorStop(1, "#ff7ac8");
  p.g.fillStyle = g; p.poly(rrect(66, 34, 190, 414, 20), null, 0); p.g.fill();
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) p.poly(rrect(84 + c * 52, 90 + r * 64, 120 + c * 52, 126 + r * 64, 9), "rgba(255,255,255,0.82)", 0);
};
/** "dropped" pictogram (256 x 256): a phone tumbling down with motion lines onto a floor line */
export const fxDrop = (p: Pen) => {
  p.ell(128, 128, 118, 118, "#ffffff", 9);
  p.poly([[96, 52], [150, 40], [172, 140], [118, 152]], "#2b2f3a", 8);
  p.poly([[104, 60], [146, 51], [163, 133], [122, 142]], "#5ad0ff", 0);
  for (const x of [70, 196]) p.stroke([[x, 50], [x, 120]], 9, "#9aa3b8");
  p.stroke([[60, 196], [196, 196]], 12, INK);
  p.stroke([[110, 172], [146, 172]], 9, "#9aa3b8");
};
/** "bent" pictogram (256 x 256): a phone bent like a banana */
export const fxBend = (p: Pen) => {
  p.ell(128, 128, 118, 118, "#ffffff", 9);
  const arcPts = (r: number): P2[] => Array.from({ length: 13 }, (_, i) => { const a = (-0.8 + (1.6 * i) / 12); return [60 + r * Math.cos(a) - 40, 128 + r * Math.sin(a)] as P2; });
  p.band(arcPts(130), "#2b2f3a", 46, 8, "round");
  p.band(arcPts(130), "#5ad0ff", 26, 0, "round");
};
/** calendar (320 x 320): red top bar with rings, a grid of days; flip k 0..1 shows a page curling away */
export const fxCal = (p: Pen, flip = 0) => {
  p.poly(rrect(40, 60, 280, 290, 22), "#ffffff", 10);
  p.poly(rrect(40, 60, 280, 120, 22), "#e8483c", 10);
  for (const x of [100, 220]) p.poly(rrect(x - 10, 34, x + 10, 86, 9), "#9aa3b8", 7);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) p.dot(78 + c * 41, 152 + r * 36, 9, r * 5 + c < 20 * (1 - flip) ? "#c9d0dc" : "#3fd16a");
  if (flip > 0 && flip < 1) p.poly([[40 + 240 * flip, 120], [280, 120], [280, 290 - 170 * flip]], "#f2f4f8", 8);
};
/** a heart (256 x 256) */
export const fxHeart = (p: Pen, col = "#ff4f7a") => {
  const pts: P2[] = [];
  for (let i = 0; i <= 48; i++) { const t = (i / 48) * Math.PI * 2, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); pts.push([128 + x * 6.4, 120 - y * 6.4]); }
  p.poly(pts, col, 10);
  p.ell(96, 92, 14, 9, "rgba(255,255,255,0.6)", 0, 0, 360, -0.6);
};
/** a gasping face bubble (256 x 256) */
export const fxGasp = (p: Pen) => {
  p.ell(128, 128, 100, 100, "#ffd84a", 10);
  p.ell(96, 104, 13, 17, INK, 0); p.ell(160, 104, 13, 17, INK, 0);
  p.ell(128, 168, 24, 30, INK, 0);
};
/** a replacement inner screen panel (320 x 280), sparkling */
export const fxPanel = (p: Pen) => {
  p.poly(rrect(30, 30, 290, 250, 22), "#2b2f3a", 10);
  const g = p.g.createLinearGradient(44, 44, 276, 236); g.addColorStop(0, "#5ad0ff"); g.addColorStop(0.5, "#8a6aff"); g.addColorStop(1, "#ff7ac8");
  p.g.fillStyle = g; p.poly(rrect(44, 44, 276, 236, 14), null, 0); p.g.fill();
  p.stroke([[160, 46], [160, 234]], 5, "rgba(255,255,255,0.4)");
  p.poly([[70, 70], [120, 70], [80, 130]], "rgba(255,255,255,0.45)", 0);
};
/** a hinge (320 x 200): two steel plates and a chunky knuckle spine */
export const fxHinge = (p: Pen) => {
  p.poly(rrect(20, 50, 150, 150, 12), "#c9d0dc", 9); p.poly(rrect(170, 50, 300, 150, 12), "#c9d0dc", 9);
  for (const x of [56, 112, 208, 264]) p.dot(x, 100, 12, "#7a8296");
  p.poly(rrect(136, 24, 184, 176, 22), "#9aa3b8", 9);
  for (const y of [62, 100, 138]) p.stroke([[138, y], [182, y]], 6, "#6a7286");
};
/** a battery (200 x 320), green charge + bolt */
export const fxBattery = (p: Pen) => {
  p.poly(rrect(70, 20, 130, 48, 8), "#7a8296", 8);
  p.poly(rrect(36, 40, 164, 296, 22), "#ffffff", 10);
  p.poly(rrect(50, 120, 150, 282, 12), "#3fd16a", 0);
  p.poly([[110, 138], [72, 214], [100, 214], [88, 268], [130, 186], [102, 186], [116, 138]], "#ffffff", 6);
};
/** a red "live" tally dot with a soft ring (128 x 128) */
export const fxRec = (p: Pen) => { p.ell(64, 64, 40, 40, "#ff3a3a", 8); p.ell(52, 52, 12, 9, "rgba(255,255,255,0.6)", 0); };

/** a worn-out cable (384 x 256): a grey power lead looping down from the hand, a plug on one end, frayed copper on the other */
export const fxWire = (p: Pen) => {
  const pts: P2[] = [[40, 70], [110, 60], [180, 90], [210, 160], [190, 215], [250, 230], [320, 190]];
  p.band(pts, "#6a7082", 22, 8, "round");
  p.poly(rrect(14, 52, 52, 92, 8), "#2b2f3a", 7);
  for (const y of [62, 82]) p.stroke([[14, y], [-2, y]], 7, "#c9d0dc");
  for (const [dx, dy] of [[44, -30], [52, -6], [44, 18], [24, -44]] as const) { p.stroke([[322, 188], [322 + dx * 0.9, 188 + dy * 0.9]], 11, INK); p.stroke([[322, 188], [322 + dx * 0.9, 188 + dy * 0.9]], 6, "#ffa640"); }
  p.ell(320, 190, 13, 13, "#3a3f4c", 6);
};

/** an opened hinge (320 x 240): two steel leaves in a V with screw holes, a fat pin knuckle at the bottom of the V */
export const fxHingeV = (p: Pen) => {
  const leaf = (pts: P2[], holes: P2[]) => {
    p.poly(pts, null, 0);
    const g = p.g.createLinearGradient(40, 30, 280, 210); g.addColorStop(0, "#eef2f8"); g.addColorStop(0.5, "#aab3c6"); g.addColorStop(1, "#e2e7ef");
    p.g.fillStyle = g; p.g.fill(); p.poly(pts, null, 9);
    for (const [x, y] of holes) { p.ell(x, y, 13, 13, "#5a6276", 6); p.stroke([[x - 7, y], [x + 7, y]], 4, "#2b2f3a"); }
  };
  leaf([[150, 196], [40, 70], [96, 34], [176, 168]], [[84, 70], [126, 122]]);
  leaf([[170, 196], [280, 70], [224, 34], [144, 168]], [[236, 70], [194, 122]]);
  p.poly(rrect(132, 150, 188, 222, 18), "#9aa3b8", 9);
  for (const y of [172, 198]) p.stroke([[134, y], [186, y]], 6, "#6a7286");
};
