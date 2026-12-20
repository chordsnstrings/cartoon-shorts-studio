// Our own soft home-helper humanoid for the flip short: human proportions (~1.68 m at scale 1), a beige knit suit with
// rib lines, grey gloves, a rounded knit head with a dark face visor (glow eyes). Front view and a right-facing
// profile (side) view with the same joint parameters, so the backflip reads from the side.
// Canvas 600 x 1000, soles at y = 975 when standing. Legs: foot targets (IK, knees bend outward in front view /
// forward in profile) or FK angles (tuck in the air).
import { Pen, INK, mul, rrect, P2, thickAngle } from "./toon";
import { drawRacket } from "./rfx";

const rad = (d: number) => (d * Math.PI) / 180;
const SH: [number, number, number] = [0.74, 0.72, 0.8];
export const KNIT = "#eef1f5";
const RIB = "rgba(150,118,80,0.35)", GLOVE = "#77706c", SOLE = "#5b5550";
const VISOR = "#2b2733", GLOW = "#bff6ff";

export type NeoFace = "happy" | "star" | "closed" | "dots" | "wide" | "smug" | "focus" | "sad";
export type NeoPose = {
  side?: boolean;
  /** shoulder angle from hanging (deg; front: + = outward/up, side: + = forward), elbow bend (deg) */
  la: number; le: number; ra: number; re: number;
  /** leg FK (deg): hip angle from hanging (side: + forward), knee bend; used when no foot targets */
  hl?: number; kl?: number; hr?: number; kr?: number;
  /** hip drop (canvas units) for crouches; foot targets (canvas) */
  drop?: number; fl?: P2; fr?: P2;
  /** upper-body lean about the hip (deg; side: + = forward), head tilt (deg) */
  lean?: number; head?: number;
  face?: NeoFace; blink?: number; light?: number; look?: number;
  /** a shirt held out in both hands (front view, folding), folded = small square */
  shirt?: 0 | 1 | 2; phone?: boolean;
  /** body colour, accent band colour, knit ribs */
  col?: string; acc?: string; ribs?: boolean;
  /** a badminton racket in the near/right hand: shaft angle in canvas degrees (0 = up) */
  racket?: number;
};

const limb = (p: Pen, pts: P2[], w: number, col: string) => { p.stroke(pts, w + 11, INK); p.stroke(pts, w, col); };
const ik = (R: P2, T: P2, a: number, b: number, pick: (k: P2) => number): P2 => {
  const dx = T[0] - R[0], dy = T[1] - R[1], d = Math.min(a + b - 2, Math.max(8, Math.hypot(dx, dy)));
  const u = Math.atan2(dy, dx), off = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
  const k1: P2 = [R[0] + a * Math.cos(u + off), R[1] + a * Math.sin(u + off)], k2: P2 = [R[0] + a * Math.cos(u - off), R[1] + a * Math.sin(u - off)];
  return pick(k1) >= pick(k2) ? k1 : k2;
};
const ribs0 = (p: Pen, a: P2, b: P2, n: number) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, vx = -dy / L, vy = dx / L;
  for (let i = 1; i < n; i++) { const t = i / n, x = a[0] + dx * t, y = a[1] + dy * t; p.stroke([[x - vx * 12, y - vy * 12], [x + vx * 12, y + vy * 12]], 3, RIB); }
};

export const drawNeo = (p: Pen, P: NeoPose) => {
  const KN = P.col ?? KNIT, ACC = P.acc ?? "#3a8ee8";
  const ribs = (p: Pen, a: P2, b: P2, n: number) => { if (P.ribs) ribs0(p, a, b, n); };
  const light = P.light ?? rad(-120), thick = thickAngle(light), side = !!P.side;
  const drop = P.drop ?? 0, hipY = 612 + drop, T1 = 178, T2 = 172, A1 = 118, A2 = 108;
  const hips: P2[] = side ? [[300, hipY], [300, hipY]] : [[272, hipY], [328, hipY]];
  // ---------------- legs (far leg first in profile) ----------------
  const leg = (i: number, far: boolean) => {
    const H = hips[i], sgn = i === 0 ? -1 : 1, tgt = i === 0 ? P.fl : P.fr;
    let K: P2, A: P2;
    if (tgt) {
      A = tgt;
      K = ik(H, A, T1, T2, (k) => (side ? k[0] : sgn * k[0]));
    } else {
      const h = rad((i === 0 ? P.hl : P.hr) ?? 0), kb = rad((i === 0 ? P.kl : P.kr) ?? 0);
      if (side) { K = [H[0] + T1 * Math.sin(h), H[1] + T1 * Math.cos(h)]; A = [K[0] + T2 * Math.sin(h - kb), K[1] + T2 * Math.cos(h - kb)]; }
      else { K = [H[0] + sgn * T1 * Math.sin(h), H[1] + T1 * Math.cos(h)]; A = [K[0] + sgn * T2 * Math.sin(h - kb), K[1] + T2 * Math.cos(h - kb)]; }
    }
    const col = far ? mul(KN, [0.82, 0.8, 0.86]) : KN;
    limb(p, [H, K], 40, col); limb(p, [K, A], 36, col);
    ribs(p, H, K, 5); ribs(p, K, A, 5);
    p.ell(K[0], K[1], 22, 22, mul(col, [0.94, 0.92, 0.96]), 6);
    // foot: profile = a long shoe pointing along the shin's perpendicular (forward); front = a rounded toe cap
    if (side) {
      const sx = A[0] - K[0], sy = A[1] - K[1], L = Math.hypot(sx, sy) || 1, fx = sy / L, fy = -sx / L; // forward = shin rotated -90 deg
      const toe: P2 = [A[0] + fx * 62, A[1] + fy * 62], heel: P2 = [A[0] - fx * 16, A[1] - fy * 16];
      p.stroke([heel, toe], 40, INK); p.stroke([heel, toe], 28, far ? "#4a4541" : SOLE);
    } else p.ell(A[0] + sgn * 6, A[1] + 4, 34, 18, SOLE, 7);
  };
  if (side) { leg(0, true); } else { leg(0, false); leg(1, false); }
  // ---------------- upper body: lean about the hip, carried down by the crouch ----------------
  p.rot = [rad(side ? P.lean ?? 0 : -(P.lean ?? 0) * 0), 300, 612, 0, drop];
  const shL: P2 = side ? [300, 388] : [240, 386], shR: P2 = side ? [300, 388] : [360, 386];
  const arm = (sh: P2, s: number, ang: number, el: number, far: boolean) => {
    const a = rad(ang), b = a + rad(el);
    const E: P2 = side ? [sh[0] + A1 * Math.sin(a), sh[1] + A1 * Math.cos(a)] : [sh[0] + s * A1 * Math.sin(a), sh[1] + A1 * Math.cos(a)];
    const Hd: P2 = side ? [E[0] + A2 * Math.sin(b), E[1] + A2 * Math.cos(b)] : [E[0] + s * A2 * Math.sin(b), E[1] + A2 * Math.cos(b)];
    const col = far ? mul(KN, [0.82, 0.8, 0.86]) : KN;
    limb(p, [sh, E], 32, col); limb(p, [E, Hd], 30, col);
    ribs(p, sh, E, 4); ribs(p, E, Hd, 4);
    p.ell(Hd[0], Hd[1], 24, 24, far ? "#5f5955" : GLOVE, 7);
    return Hd;
  };
  if (side) arm(shL, 1, P.la, P.le, true);
  else if (!P.shirt) arm(shL, -1, P.la, P.le, false);
  // torso + hips
  const tor = side ? rrect(258, 352, 344, 606, 42) : rrect(230, 352, 370, 600, 52);
  p.gradFill(tor, KN, mul(KN, SH), light); p.inkRing(tor, 9, thick);
  if (P.ribs) for (let x = side ? 272 : 250; x <= (side ? 330 : 350); x += 20) p.stroke([[x, 372], [x, 590]], 3, RIB);
  else { p.clip(tor, () => { p.poly(side ? rrect(250, 440, 352, 470, 6) : rrect(220, 440, 380, 470, 6), ACC, 0); if (!side) p.ell(300, 410, 16, 16, "#9fe8ff", 4); }); }
  const hp = side ? rrect(262, 566, 340, 636, 30) : rrect(244, 566, 356, 636, 30);
  p.gradFill(hp, mul(KN, [0.93, 0.9, 0.92]), mul(KN, SH), light); p.inkRing(hp, 8, thick, 0.3);
  if (side) leg(1, false);
  // far/near arm in front
  if (side) { const h = arm(shR, 1, P.ra, P.re, false); if (P.racket !== undefined) drawRacket(p, h[0], h[1], P.racket, 0.95); }
  else if (!P.shirt) {
    const hR = arm(shR, 1, P.ra, P.re, false);
    if (P.racket !== undefined) drawRacket(p, hR[0], hR[1], P.racket, 0.95);
    if (P.phone) { const ph = rrect(hR[0] - 24, hR[1] - 70, hR[0] + 24, hR[1] + 10, 9); p.poly(ph, "#2b2f3a", 7); p.poly(rrect(hR[0] - 16, hR[1] - 60, hR[0] + 16, hR[1] - 2, 5), "#9fe8ff", 0); p.ell(hR[0], hR[1] + 4, 22, 22, GLOVE, 7); }
  } else {
    // folding a shirt at chest height: both forearms forward, the shirt between the gloves
    for (const s of [-1, 1]) { const sh = s < 0 ? shL : shR, E: P2 = [300 + s * 92, 500], Hd: P2 = [300 + s * (P.shirt === 2 ? 58 : 104), 560]; limb(p, [sh, E], 32, KN); limb(p, [E, Hd], 30, KN); }
    if (P.shirt === 1) { // held up: a teal tee
      const t: P2[] = [[208, 520], [258, 498], [342, 498], [392, 520], [404, 572], [366, 580], [362, 650], [238, 650], [234, 580], [196, 572]];
      p.gradFill(t, "#3fb4a8", mul("#3fb4a8", SH), light); p.inkRing(t, 7, thick); p.arc(300, 500, 22, 14, 10, 170, 6, INK);
    } else { const t = rrect(234, 548, 366, 604, 8); p.gradFill(t, "#3fb4a8", mul("#3fb4a8", SH), light); p.inkRing(t, 7, thick); p.stroke([[240, 576], [360, 576]], 5, "#2a8a80"); }
    for (const s of [-1, 1]) p.ell(300 + s * (P.shirt === 2 ? 66 : 104), 560, 24, 24, GLOVE, 7);
  }
  if (!side) for (const s of [shL, shR]) p.ell(s[0], s[1], 22, 22, mul(KN, [0.95, 0.93, 0.96]), 7);
  else p.ell(shR[0], shR[1], 22, 22, mul(KN, [0.95, 0.93, 0.96]), 7);
  // ---------------- head ----------------
  const la = rad(side ? P.lean ?? 0 : 0), nx = 300 - (350 - 612) * Math.sin(la) - 300, ny = 612 + (350 - 612) * Math.cos(la) - 350;
  p.rot = [la + rad(P.head ?? 0), 300, 350, nx, ny + drop];
  if (side) {
    p.poly(rrect(286, 320, 316, 362, 8), mul(KN, [0.9, 0.88, 0.92]), 6);
    const hd = rrect(240, 196, 360, 336, 56);
    p.gradFill(hd, KN, mul(KN, SH), light); p.inkRing(hd, 9, thick);
    for (let y = 214; y < 330; y += 20) p.stroke([[250, y], [292, y]], 3, RIB);
    p.ell(282, 268, 12, 22, mul(KN, [0.84, 0.82, 0.88]), 6);
    const vs = rrect(304, 232, 356, 300, 24); p.poly(vs, VISOR, 6);
    const face = P.face ?? "happy", blink = P.blink ?? 0;
    if (blink > 0.6 || face === "closed") p.arc(334, 268, 11, 8, 200, 340, 6, GLOW);
    else if (face === "star") { const pts: P2[] = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14, a = rad(-90 + i * 36); pts.push([334 + r * Math.cos(a), 264 + r * Math.sin(a)]); } p.poly(pts, "#ffe66b", 0); }
    else if (face === "wide") { p.arc(334, 264, 11, 13, 0, 360, 5, GLOW); p.ell(336, 264, 4, 4, GLOW, 0); }
    else if (face === "focus") p.poly(rrect(322, 262, 348, 268, 2), GLOW, 0);
    else p.ell(336, 264, 7, blink > 0.2 ? 3 : 10, GLOW, 0);
    if (face === "wide") p.ell(340, 288, 6, 7, null, 4), p.arc(340, 288, 5, 6, 0, 360, 4, GLOW);
    else if (face !== "focus") p.arc(338, 284, 12, 7, 15, 165, 5, GLOW);
  } else {
    p.poly(rrect(286, 322, 314, 362, 8), mul(KN, [0.9, 0.88, 0.92]), 6);
    const hd = rrect(234, 196, 366, 336, 60);
    p.gradFill(hd, KN, mul(KN, SH), light); p.inkRing(hd, 9, thick);
    for (const s of [-1, 1]) p.ell(300 + s * 68, 268, 12, 24, mul(KN, [0.84, 0.82, 0.88]), 6);
    const vs = rrect(250, 230, 350, 304, 30); p.poly(vs, VISOR, 6);
    const face = P.face ?? "happy", blink = P.blink ?? 0, ex = 22, ey = 262, lx = P.look ?? 0;
    const arcEye = (x: number) => p.arc(x + lx, ey + 4, 10, 8, 200, 340, 6, GLOW);
    if (blink > 0.6 || face === "closed") { arcEye(300 - ex); arcEye(300 + ex); }
    else if (face === "star") for (const s of [-1, 1]) { const pts: P2[] = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14, a = rad(-90 + i * 36); pts.push([300 + s * ex + lx + r * Math.cos(a), ey + r * Math.sin(a)]); } p.poly(pts, "#ffe66b", 0); }
    else if (face === "wide") for (const s of [-1, 1]) { p.arc(300 + s * ex + lx, ey - 2, 11, 13, 0, 360, 5, GLOW); p.ell(300 + s * ex + lx, ey - 2, 4, 4, GLOW, 0); }
    else if (face === "smug") { for (const s of [-1, 1]) p.arc(300 + s * ex + lx, ey + 4, 10, 6, 200, 340, 6, GLOW); p.stroke([[300 - ex - 11, ey - 14], [300 - ex + 9, ey - 17]], 4, GLOW); p.stroke([[300 + ex - 9, ey - 19], [300 + ex + 11, ey - 13]], 4, GLOW); }
    else if (face === "focus") for (const s of [-1, 1]) p.poly(rrect(300 + s * ex + lx - 11, ey - 2, 300 + s * ex + lx + 11, ey + 4, 2), GLOW, 0);
    else if (face === "dots") for (const s of [-1, 1]) p.ell(300 + s * ex + lx, ey, 7, blink > 0.2 ? 3 : 9, GLOW, 0);
    else if (face === "sad") for (const s of [-1, 1]) { p.ell(300 + s * ex + lx, ey + 4, 6, blink > 0.2 ? 3 : 8, GLOW, 0); p.stroke([[300 + s * (ex - 12) + lx, ey - 16], [300 + s * (ex + 10) + lx, ey - 9]], 4, GLOW); }
    else { arcEye(300 - ex); arcEye(300 + ex); }
    if (face === "wide") p.arc(300 + lx, 288, 7, 8, 0, 360, 5, GLOW);
    else if (face === "smug") p.arc(306 + lx, 284, 15, 8, 20, 150, 5, GLOW);
    else if (face === "sad") p.arc(300 + lx, 296, 15, 9, 200, 340, 5, GLOW);
    else if (face !== "focus") p.arc(300 + lx, 282, 17, 10, 15, 165, 5, GLOW);
    if (face === "star") { p.ell(300 - 40, 292, 6, 4, "#ff8fb0", 0); p.ell(300 + 40, 292, 6, 4, "#ff8fb0", 0); }
  }
  p.rot = null;
};

/** the flip, as a pose + body roll + lift over time u (s since the crouch began). Profile facing screen-right.
 *  0-.45 crouch + arms swing back, .45-.55 take-off (arms up, legs extend), .55-1.15 airborne (tuck, full turn back),
 *  1.15-1.45 land in a deep squat, hands near the floor; after 1.9 slowly rise, arms up. Returns roll (rad, + = CCW on
 *  screen = backward for a right-facing body), lift (m, of the body centre above standing), pose. */
export const flipAt = (u: number): { roll: number; lift: number; pose: NeoPose; air: boolean } => {
  const sm = (x: number) => { const v = Math.max(0, Math.min(1, x)); return v * v * (3 - 2 * v); };
  const feet = (d: number): Partial<NeoPose> => ({ drop: d, fl: [296, 960], fr: [316, 960] });
  if (u < 0) return { roll: 0, lift: 0, air: false, pose: { side: true, la: 6, le: 10, ra: -4, re: 12, ...feet(0), face: "focus" } };
  if (u < 0.45) { const k = sm(u / 0.4); return { roll: 0, lift: 0, air: false, pose: { side: true, la: -60 * k, le: 10, ra: -70 * k, re: 14, lean: 26 * k, ...feet(100 * k), face: "focus" } }; }
  if (u < 0.55) { const k = sm((u - 0.45) / 0.1); return { roll: 0.25 * k, lift: 0.25 * k, air: false, pose: { side: true, la: -60 + 230 * k, le: 10, ra: -70 + 240 * k, re: 10, lean: 26 - 34 * k, ...feet(100 * (1 - k)), face: "focus" } }; }
  if (u < 1.15) {
    const v = (u - 0.55) / 0.6, tuck = Math.sin(Math.PI * Math.min(1, v * 1.15));
    return { roll: 0.25 + (2 * Math.PI - 0.25) * sm(v * 1.05) , lift: 0.25 + 4 * 0.85 * v * (1 - v) - 0.25 * v, air: true,
      pose: { side: true, la: 170 - 80 * tuck, le: 30 * tuck, ra: 170 - 70 * tuck, re: 40 * tuck, hl: 20 + 100 * tuck, kl: 20 + 120 * tuck, hr: 10 + 108 * tuck, kr: 16 + 124 * tuck, lean: 0, face: "wide" } };
  }
  if (u < 1.9) { const k = sm((u - 1.15) / 0.18); return { roll: 0, lift: 0, air: false, pose: { side: true, la: 90 + 20 * k, le: 20, ra: 80 + 30 * k, re: 16, lean: 18 * k, ...feet(40 + 90 * k), face: k > 0.5 ? "happy" : "wide" } }; }
  const k = sm((u - 1.9) / 0.4);
  return { roll: 0, lift: 0, air: false, pose: { side: true, la: 110 + 50 * k, le: 20 - 10 * k, ra: 110 + 65 * k, re: 16 - 6 * k, lean: 18 * (1 - k), ...feet(130 * (1 - k)), face: k > 0.4 ? "star" : "happy" } };
};
