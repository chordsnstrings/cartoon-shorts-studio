// "She unfolded her $2,000 phone. It broke": a foldable's inner screen fails as it is unfolded live on stream (viral clip, 28 Nov 2026).
// Timeline timed to pipeline/stories/duo/words.json (ElevenLabs George, 34.4 s; whisper cross-checked).
// Three places in one scene graph: the streamer's ROOM (x 800: standing desk, ring light, stream camera, chat monitor),
// the phone STORE (x 0, from the outage short: wall screen, display tables with open foldables) and the repair BENCH (x 400).
// Camera grammar from the bridge short: smootherstep glides 18-40 f, hard cuts on big jumps, every hold creeps in,
// impact kicks flip sign every frame and decay over 7 f.
export const FPS = 30;
export const TOTAL = 1040;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const STORE = 0, OFFICE = 400, ROOM = 800;

// ---------------- story beats (film seconds, ElevenLabs alignment cross-checked with whisper) ----------------
export const W = {
  she: 0.43, unfolded: 0.53, brand: 1.38, dollar: 2.29, iphone: 3.2, live: 4.23, stream: 4.73, and1: 5.24, screen: 5.79, broke: 6.18,
  drop: 7.3, bend: 8.12, just: 8.85, open: 9.2, line: 10.47, dark: 11.46, patch: 11.76, spreading: 12.41, fold: 13.56,
  apple: 14.4, first: 14.86, folding: 15.25, sale: 16.8, month: 17.9,
  and2: 19.17, notfirst: 19.92, since: 20.64, october: 20.87, owners: 21.68, reported: 22.17, cracking: 23.45, middle: 24.26,
  fix: 25.1, screen2: 26.03, hinge: 27.05, and3: 28.42, two: 28.58, batteries: 29.0,
  would: 29.96, fold2: 30.2, phone2: 31.35, send: 32.3, friend: 32.88, one: 33.62,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
export const TABLE_Y = 0.92;
/** display tables: centre x, z; 3.2 x 1.1 m */
export const T1: V3 = [STORE + 0.0, TABLE_Y, -1.4];
export const T2: V3 = [STORE - 4.2, TABLE_Y, -1.4];
/** wall screen on the back wall */
export const SCREEN = { x: STORE, y: 2.5, z: -5.9, w: 6.0, h: 3.375 };
/** checkout counter (x 3.6..5.8, z -3.0..-2.3, top 1.0), card reader + register on top */
export const COUNTER = { x0: STORE + 3.6, x1: STORE + 5.8, z0: -3.0, z1: -2.3, y: 1.0 };
export const READER: V3 = [STORE + 4.1, 1.0, -2.5];
export const REGISTER: V3 = [STORE + 5.15, 1.0, -2.65];
export const ROUTER: V3 = [STORE - 3.26, TABLE_Y, -1.5];
/** repair bench (x 400): standing bench, monitor at its right end */
export const BENCH = { x0: OFFICE - 1.1, x1: OFFICE + 1.1, z0: -2.1, z1: -1.3, y: 0.95 };
export const MONITOR = { x: OFFICE + 0.62, y: 1.32, z: -1.95, w: 0.62, h: 0.38 };
export const DESK_Y = BENCH.y;
/** streamer room (x 800): standing desk, stream camera, ring light, chat monitor */
export const DESK = { x0: ROOM - 1.1, x1: ROOM + 1.1, z0: -2.2, z1: -1.45, y: 0.95 };
export const CHAT = { x: ROOM + 0.86, y: 1.27, z: -1.98, w: 0.56, h: 0.34, ry: -0.55 };
export const STREAMCAM: V3 = [ROOM + 0.42, DESK.y, -1.58];
export const RING: V3 = [ROOM - 0.95, 1.62, -1.62];

// ---------------- shots ----------------
export type Light = "day" | "indoor" | "night";
export type Place = "store" | "office" | "room";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(3.95), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // hook: the screen fails in her hands
  { id: 2, a: F(3.95), b: F(5.5), light: "indoor", place: "room", sunAz: 130, sunEl: 55 }, // live on stream: the setup
  { id: 3, a: F(5.5), b: F(7.0), light: "indoor", place: "room", sunAz: 150, sunEl: 55 }, // she unfolds it: broke
  { id: 4, a: F(7.0), b: F(9.95), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // no drop, no bend, just open
  { id: 5, a: F(9.95), b: F(14.05), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // the line, the patch, spreading
  { id: 6, a: F(14.05), b: F(18.95), light: "indoor", place: "store", sunAz: 150, sunEl: 55 }, // first folding phone, a month on sale
  { id: 7, a: F(18.95), b: F(24.8), light: "indoor", place: "store", sunAz: 140, sunEl: 55 }, // other owners: crack, crack, crack
  { id: 8, a: F(24.8), b: F(29.45), light: "indoor", place: "office", sunAz: 140, sunEl: 55 }, // the fix: screen, hinge, two batteries
  { id: 9, a: F(29.45), b: TOTAL, light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // would you fold it?
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(3.95);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the phone in her hands ----------------
export type FoldMode = "dark" | "on" | "line";
/** the streamer's foldable for shot id at film time t: open 0 (shut) .. 1 (flat), screen mode, damage k 0..1 */
export const foldAt = (id: number, t: number): { open: number; mode: FoldMode; k: number } => {
  if (id === 1) return { open: 1, mode: "line", k: 0.1 + 0.9 * clamp01((t - 0.35) / 2.2) }; // payoff from frame 0: the line is already there, the patch spreads
  if (id === 2) return { open: 0, mode: "dark", k: 0 };
  if (id === 3) { const t0 = 5.62, o = smooth((t - t0) / 0.38); return { open: o, mode: t < t0 + 0.38 ? "dark" : at(t, W.broke) ? "line" : "on", k: at(t, W.broke) ? clamp01((t - W.broke) / 1.4) * 0.45 : 0 }; }
  if (id === 4) { const o = at(t, W.open) ? smooth((t - W.open + 0.05) / 0.6) : 0; return { open: o, mode: "line", k: 0.75 }; }
  if (id === 5) {
    // dark -> lit -> bright line on "line" -> a dark patch on "dark patch" -> spreading along the fold
    if (t < W.line - 0.05) return { open: 1, mode: t < 10.15 ? "dark" : "on", k: 0 };
    return { open: 1, mode: "line", k: t < W.dark - 0.05 ? 0.12 : 0.25 + 0.75 * smooth((t - W.spreading + 0.1) / 1.4) };
  }
  if (id === 9) { const o = at(t, W.send) ? 0.55 : 0.35 + 0.22 * smooth((t - W.fold2) / 0.8) - 0.18 * smooth((t - W.phone2) / 0.5); return { open: o, mode: "line", k: 0.9 }; }
  return { open: 1, mode: "on", k: 0 };
};
/** chat monitor: "happy" (hearts) or "shock" */
export const chatAt = (id: number, t: number) => (id === 1 && t > 0.6) || (id === 3 && at(t, W.broke)) || id === 4 || id === 5 || id === 9 ? "shock" : "happy";

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
const glide5 = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const glide = glide5;
const mixC = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixC(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** look point d metres from pos toward target (pushK creeps along pos->look: keep it near) */
export const aim = (pos: V3, target: V3, d = 6): V3 => {
  const v = [target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]], n = Math.hypot(...v) || 1;
  return [pos[0] + (v[0] / n) * d, pos[1] + (v[1] / n) * d, pos[2] + (v[2] / n) * d];
};
const S = (x: number, y: number, z: number): V3 => [STORE + x, y, z];
const O = (x: number, y: number, z: number): V3 => [OFFICE + x, y, z];
const R = (x: number, y: number, z: number): V3 => [ROOM + x, y, z];

/** cast positions (feet) */
export const ST: V3 = R(0.0, 0, -2.65); // the streamer, behind her standing desk
export const SF: V3 = S(0.55, 0, -2.3); // store staff behind table 1
export const OWN: V3[] = [S(-0.34, 0, 0.55), S(0.44, 0, -0.35), S(-0.95, 0, -2.3), S(0.95, 0, -2.45)]; // other owners
export const TECH: V3 = O(-0.3, 0, -2.5); // repair tech behind the bench

const CAMS: Record<number, Key[]> = {
  1: [
    // straight on, from beside her stream camera: the phone opens in her hands and the screen fails
    { f: 0, s: (f) => dolly(R(0.12, 1.5, 0.35), aim(R(0.12, 1.5, 0.35), R(0.0, 1.42, -2.65), 3.0), pushK(f, 0, 0.0022, 0.005, 20), { fov: 44, roll: -0.03 }) },
    { f: F(W.dollar - 0.1), dur: 18, s: (f) => dolly(R(0.08, 1.5, 0.05), aim(R(0.08, 1.5, 0.05), R(0.0, 1.44, -2.65), 2.7), pushK(f, F(W.dollar), 0.0018, 0.005, 22), { fov: 44, roll: 0.04 }) },
  ],
  2: [
    // the setup: ring light, stream camera, chat monitor full of hearts
    { f: F(3.95), s: (f) => dolly(R(1.55, 1.72, 0.45), aim(R(1.55, 1.72, 0.45), R(0.1, 1.3, -2.3), 3.5), pushK(f, F(3.95), 0.0025, 0.005, 20), { fov: 52, roll: 0.03 }) },
  ],
  3: [
    // closer: she unfolds it... broke
    { f: F(5.5), s: (f) => dolly(R(0.06, 1.5, -0.3), aim(R(0.06, 1.5, -0.3), R(0.0, 1.42, -2.65), 2.35), pushK(f, F(5.5), 0.002), { fov: 40, roll: -0.03 }) },
    { f: F(W.broke - 0.1), dur: 12, s: (f) => dolly(R(0.06, 1.48, -0.45), aim(R(0.06, 1.48, -0.45), R(0.0, 1.42, -2.65), 2.2), pushK(f, F(W.broke), 0.0018, 0.007, 22), { fov: 40, roll: 0.045 }) },
  ],
  4: [
    // deadpan medium, icons pop beside her
    { f: F(7.0), s: (f) => dolly(R(-0.15, 1.52, -0.05), aim(R(-0.15, 1.52, -0.05), R(0.0, 1.46, -2.65), 2.6), pushK(f, F(7.0), 0.002, 0.005, 20), { fov: 44, roll: 0.02 }) },
    { f: F(W.open - 0.1), dur: 20, s: (f) => dolly(R(-0.05, 1.48, -0.3), aim(R(-0.05, 1.48, -0.3), R(0.0, 1.4, -2.65), 2.35), pushK(f, F(W.open), 0.0016), { fov: 42, roll: -0.03 }) },
  ],
  5: [
    // the phone big in frame, her eyes over the top
    { f: F(9.95), s: (f) => dolly(R(0.02, 1.38, -0.65), aim(R(0.02, 1.38, -0.65), R(0.0, 1.3, -2.45), 1.8), pushK(f, F(9.95), 0.0014, 0.004, 20), { fov: 36, roll: -0.02 }) },
    { f: F(W.dark - 0.1), dur: 14, s: (f) => dolly(R(0.02, 1.36, -0.85), aim(R(0.02, 1.36, -0.85), R(0.0, 1.27, -2.45), 1.6), pushK(f, F(W.dark), 0.0012, 0.004, 22), { fov: 36, roll: 0.035 }) },
  ],
  6: [
    // the store: open foldables on the table, the big screen behind, a month on the calendar
    { f: F(14.05), s: (f) => dolly(S(-0.35, 1.5, 2.2), aim(S(-0.35, 1.5, 2.2), S(0.2, 1.8, -4.0), 6), pushK(f, F(14.05), 0.0022), { fov: 52, roll: -0.02 }) },
    { f: F(W.sale - 0.2), dur: 24, s: (f) => dolly(S(0.25, 1.55, 1.4), aim(S(0.25, 1.55, 1.4), S(0.3, 1.55, -2.3), 3.7), pushK(f, F(W.sale), 0.0018, 0.005, 22), { fov: 48, roll: 0.03 }) },
  ],
  7: [
    // other owners, staggered: crack, crack, crack
    { f: F(18.95), s: (f) => dolly(S(0.05, 2.05, 3.7), aim(S(0.05, 2.05, 3.7), S(0.05, 1.25, -2.3), 5), pushK(f, F(18.95), 0.002), { fov: 50, roll: 0.02 }) },
    { f: F(W.cracking - 0.1), dur: 16, s: (f) => dolly(S(0.05, 2.0, 3.45), aim(S(0.05, 2.0, 3.45), S(0.05, 1.25, -2.3), 5), pushK(f, F(W.cracking), 0.0018, 0.005, 22), { fov: 50, roll: -0.04 }) },
  ],
  8: [
    // the repair bench: screen, hinge, two batteries pop up
    { f: F(24.8), s: (f) => dolly(O(-0.1, 1.55, 1.15), aim(O(-0.1, 1.55, 1.15), O(-0.2, 1.3, -2.5), 3.6), pushK(f, F(24.8), 0.002), { fov: 46, roll: -0.02 }) },
    { f: F(W.and3 - 0.1), dur: 16, s: (f) => dolly(O(-0.12, 1.55, 0.85), aim(O(-0.12, 1.55, 0.85), O(-0.22, 1.32, -2.5), 3.3), pushK(f, F(W.and3), 0.0018, 0.006, 22), { fov: 46, roll: 0.04 }) },
  ],
  9: [
    // back with her: would you fold it? ... send this
    { f: F(29.45), s: (f) => dolly(R(0.1, 1.5, 0.05), aim(R(0.1, 1.5, 0.05), R(0.0, 1.44, -2.65), 2.7), pushK(f, F(29.45), 0.002), { fov: 44, roll: 0.02 }) },
    { f: F(W.send - 0.1), dur: 24, s: (f) => dolly(R(-0.05, 1.52, -0.15), aim(R(-0.05, 1.52, -0.15), R(0.0, 1.5, -2.65), 2.5), pushK(f, F(W.send), 0.0012, 0.003, 22), { fov: 44, roll: -0.03 }) },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [0.0, 0.8], [W.broke + 0.02, 1.0], [W.drop + 0.02, 0.4], [W.bend + 0.02, 0.4], [W.line + 0.02, 0.6], [W.dark + 0.02, 0.7],
  [W.month + 0.02, 0.4], [22.2, 0.35], [22.9, 0.35], [W.cracking + 0.02, 0.45], [W.middle, 0.45], [W.screen2 + 0.02, 0.35],
  [W.hinge + 0.02, 0.35], [W.batteries + 0.02, 0.5],
];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const Ld = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * Ld * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const eyes = (p: V3, dy = 1.62): (() => V3) => () => [p[0], p[1] + dy, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: eyes(ST) },
  { f: F(3.95), cInf: 0 },
  { f: F(5.5), cInf: 12, focus: eyes(ST) },
  { f: F(7.0), cInf: 11, focus: eyes(ST) },
  { f: F(9.95), cInf: 12, focus: () => [ST[0], 1.35, ST[2] + 0.2] },
  { f: F(14.05), cInf: 0 },
  { f: F(18.95), cInf: 7, focus: eyes(OWN[1]) },
  { f: F(24.8), cInf: 8, focus: eyes(TECH) },
  { f: F(29.45), cInf: 11, focus: eyes(ST) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
