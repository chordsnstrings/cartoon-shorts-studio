// "The AI That Bought Nine Pizzas": timeline timed to pipeline/stories/pizza/words.json (ElevenLabs George, 29.7 s).
// One place: the suburban YARD of the delivery short (house A with its front door + lawn, a picnic table for the team).
// Day light throughout. Camera grammar from the bridge short: smootherstep glides 18-40 f, hard cuts on big jumps,
// every hold creeps in, impact kicks flip sign every frame and decay over 7 f.
export const FPS = 30;
export const TOTAL = 906;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---------------- story beats (film seconds, ElevenLabs alignment, whisper-checked) ----------------
export const W = {
  bought: 1.08, nine: 1.42, pizzas: 1.75, with: 2.81, no: 2.96, card: 3.21, britain: 4.06, team: 4.86, told: 5.17, ai: 5.65, helper: 5.98,
  occasion: 6.46, who: 7.4, eats: 7.58, what: 7.9, picked: 8.6, flavors: 8.87, suggested: 9.71, many: 10.47, settled: 11.38, nine2: 11.93,
  then: 12.64, paid: 12.95, straight: 13.24, real: 13.89, bank: 14.13, account: 14.38, never: 15.21, saw: 15.55, password: 15.86,
  could: 16.98, only: 17.16, spend: 17.43, limit: 18.22, bank2: 19.19, regulator: 19.86, watched: 20.35, whole: 20.97, test: 21.26,
  makers: 22.27, say: 22.6, pizza: 22.94, only2: 23.64, beginning: 24.05, would: 24.8, ai2: 25.4, spend2: 25.78, money: 26.32,
  send: 27.06, hungriest: 27.7, friend: 28.24,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
/** buyer's house (facade at z -4, front door centred at x DOOR_X) and the neighbour's house (facade at z -6) */
export const HOUSE_A = { x0: -9.5, x1: -1.2, zf: -4, zb: -12, h: 5.2 };
export const HOUSE_B = { x0: 9.5, x1: 17.5, zf: -6, zb: -14, h: 5.4 };
export const GARAGE = { x0: 3, x1: 8.5, zf: -2, zb: -8, zr: -5, eave: 2.7, ridge: 4.3 };
export const DOOR_X = -5.35;
/** utility poles on the sidewalk */
export const POLE1: V3 = [-0.6, 0, 8.4], POLE2: V3 = [4.6, 0, 8.4];
/** the picnic table on the lawn (long side along x), top height */
export const TABLE = { x: -3.6, z: 2.4, w: 2.0, d: 0.85, h: 0.76 };

// ---------------- shots ----------------
export type Light = "day" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(3.85), light: "day", sunAz: 125, sunEl: 36 }, // hook: nine pizzas at the door, the AI cheers, no card
  { id: 2, a: F(3.85), b: F(8.45), light: "day", sunAz: 125, sunEl: 36 }, // the team tells the AI the occasion + who eats what
  { id: 3, a: F(8.45), b: F(12.5), light: "day", sunAz: 125, sunEl: 36 }, // it picks flavours, suggests how many: nine
  { id: 4, a: F(12.5), b: F(16.75), light: "day", sunAz: 125, sunEl: 36 }, // pays straight from the bank, never sees the password
  { id: 5, a: F(16.75), b: F(19.65), light: "day", sunAz: 125, sunEl: 36 }, // only up to a limit
  { id: 6, a: F(19.65), b: F(22.05), light: "day", sunAz: 125, sunEl: 36 }, // the regulator watched
  { id: 7, a: F(22.05), b: F(24.7), light: "day", sunAz: 125, sunEl: 36 }, // pizza is only the beginning
  { id: 8, a: F(24.7), b: TOTAL, light: "day", sunAz: 125, sunEl: 36 }, // would you let an AI spend your money?
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(3.85);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
const glide5 = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const glide = glide5;

// ---------------- camera helpers ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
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
/** creep toward the look point (look kept ~4-9 m out so the creep stays small) */
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** a look point d metres out from pos toward target */
const aim = (pos: V3, target: V3, d: number): V3 => { const v = target.map((x, i) => x - pos[i]), n = Math.hypot(...v) || 1; return pos.map((x, i) => x + (v[i] / n) * d) as V3; };
/** a ground point at `depth` metres along the view and `nx` (-1..1) across a portrait frame of vertical fov `fov` */
const placeAt = (pos: V3, look: V3, fov: number, depth: number, nx: number): V3 => {
  const fx = look[0] - pos[0], fz = look[2] - pos[2], n = Math.hypot(fx, fz) || 1, ux = fx / n, uz = fz / n;
  const half = Math.tan((fov * Math.PI) / 360) * (9 / 16) * depth;
  return [pos[0] + ux * depth - uz * half * nx, 0, pos[2] + uz * depth + ux * half * nx];
};

// ---------------- the hook at the door ----------------
const P1: V3 = [-4.2, 1.3, 2.9];
const L1 = aim(P1, [DOOR_X, 1.25, -3.4], 5);
export const OWNER1: V3 = [DOOR_X, 0.18, -3.5];
export const COURIER1: V3 = placeAt(P1, L1, 52, 3.5, -0.48);
export const ROBOT1: V3 = placeAt(P1, L1, 52, 4.9, 0.5);
/** the courier's stack of nine boxes: base point in front of his hands */
export const stackAt = (id: number, t: number): { p: V3; n: number; wob: number; yaw: number } | null => {
  if (id === 1) {
    const dx = P1[0] - COURIER1[0], dz = P1[2] - COURIER1[2], n = Math.hypot(dx, dz);
    return { p: [COURIER1[0] + (dx / n) * 0.3, 0.5, COURIER1[2] + (dz / n) * 0.3], n: 9, wob: 1, yaw: 0.25 + 0.0 * t };
  }
  if (id >= 6) return { p: [TABLE.x - 0.45, TABLE.h, TABLE.z + 0.05], n: id === 8 ? 8 : 9, wob: 0, yaw: 0.15 };
  return null;
};

// ---------------- the team at the table ----------------
export const BUYER: V3 = [-4.05, 0, 1.75];
export const FRIEND: V3 = [-3.1, 0, 1.7];
export const ROBOT: V3 = [-2.2, 0, 2.15];
/** the robot steps out in front of the table for the ending */
export const ROBOT8: V3 = [-2.75, 0, 3.35];

const P2: V3 = [-3.05, 1.6, 7.9];
const P3: V3 = [-2.35, 1.45, 5.6];
const P4: V3 = [-2.05, 1.35, 5.1];
const P5: V3 = [-1.55, 1.3, 5.1];
const P6: V3 = [-1.3, 1.35, 9.5];
const L6 = aim(P6, [-3.0, 1.0, 2.2], 6);
export const INSPECT: V3 = placeAt(P6, L6, 48, 3.3, -0.6);
const P7: V3 = [-2.35, 1.5, 5.5];
const P8: V3 = [-3.05, 1.35, 6.2];

const CAMS: Record<number, Key[]> = {
  1: [
    // from the front walk: the courier with the wobbling stack in front, the owner at the door, the AI cheering
    { f: 0, s: (f) => dolly(P1, L1, pushK(f, 0, 0.0018), { fov: 52, roll: 0.03 }) },
    { f: F(W.no - 0.1), dur: 16, s: (f) => dolly(P1, L1, pushK(f, F(W.no), 0.0018, 0.006, 22), { fov: 52, roll: -0.035 }) },
  ],
  2: [
    // wide from the lawn edge: the team at the picnic table, the AI at the end, the house behind
    { f: F(3.85), s: (f) => dolly(P2, aim(P2, [-3.15, 1.45, 1.9], 6), pushK(f, F(3.85), 0.0016), { fov: 54, roll: -0.02 }) },
    { f: F(W.who - 0.1), dur: 22, s: (f) => { const P: V3 = [-2.95, 1.55, 7.4]; return dolly(P, aim(P, [-3.15, 1.5, 1.9], 6), pushK(f, F(W.who), 0.0016, 0.005, 22), { fov: 54, roll: 0.02 }); } },
  ],
  3: [
    // MS of the AI at the table end with the buyer beside it: the bubble fills with flavours, then nine boxes
    { f: F(8.45), s: (f) => dolly(P3, aim(P3, [-2.65, 1.5, 1.9], 5), pushK(f, F(8.45), 0.0022), { fov: 50, roll: 0.02 }) },
    { f: F(W.nine2 - 0.1), dur: 14, s: (f) => dolly(P3, aim(P3, [-2.65, 1.5, 1.9], 5), pushK(f, F(W.nine2), 0.0022, 0.007, 20), { fov: 50, roll: -0.03 }) },
  ],
  4: [
    // the AI with its phone: bank -> shop, no card; then it covers its eyes, a locked password pops
    { f: F(12.5), s: (f) => dolly(P4, aim(P4, [-2.2, 1.25, 2.15], 5), pushK(f, F(12.5), 0.002), { fov: 44, roll: -0.02 }) },
    { f: F(W.never - 0.1), dur: 16, s: (f) => dolly(P4, aim(P4, [-2.2, 1.3, 2.15], 5), pushK(f, F(W.never), 0.0022, 0.006, 22), { fov: 44, roll: 0.03 }) },
  ],
  5: [
    // the AI beside the spending gauge: fills to the line and stops dead
    { f: F(16.75), s: (f) => dolly(P5, aim(P5, [-2.0, 1.25, 2.15], 5), pushK(f, F(16.75), 0.002), { fov: 46, roll: 0.02 }) },
    { f: F(W.limit - 0.1), dur: 14, s: (f) => dolly(P5, aim(P5, [-2.0, 1.25, 2.15], 5), pushK(f, F(W.limit), 0.002, 0.006, 20), { fov: 46, roll: -0.03 }) },
  ],
  6: [
    // over the regulator's shoulder at the sidewalk: clipboard + magnifier, the team and the pizzas beyond
    { f: F(19.65), s: (f) => dolly(P6, L6, pushK(f, F(19.65), 0.0018), { fov: 48, roll: -0.02 }) },
    { f: F(W.watched - 0.1), dur: 20, s: (f) => dolly(P6, L6, pushK(f, F(W.watched), 0.0018, 0.005, 22), { fov: 48, roll: 0.02 }) },
  ],
  7: [
    // the AI dreams bigger: the bubble grows from a pizza to a house, a car, a full cart; the buyer worries
    { f: F(22.05), s: (f) => dolly(P7, aim(P7, [-2.65, 1.6, 1.9], 5), pushK(f, F(22.05), 0.0022), { fov: 50, roll: 0.02 }) },
    { f: F(W.beginning - 0.1), dur: 14, s: (f) => dolly(P7, aim(P7, [-2.65, 1.6, 1.9], 5), pushK(f, F(W.beginning), 0.0022, 0.007, 20), { fov: 50, roll: -0.03 }) },
  ],
  8: [
    // the AI offers the viewer a pizza box; the team laughs behind
    { f: F(24.7), s: (f) => dolly(P8, aim(P8, [-3.05, 1.3, 2.4], 5), pushK(f, F(24.7), 0.0022), { fov: 50 }) },
    { f: F(W.send - 0.1), dur: 24, s: (f) => dolly(P8, aim(P8, [-3.05, 1.3, 2.4], 5), pushK(f, F(W.send), 0.0012, 0.003, 22), { fov: 50, roll: 0.03 }) },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [[W.no + 0.02, 0.6], [W.nine2 + 0.02, 0.5], [W.limit + 0.3, 0.5], [W.beginning + 0.02, 0.4]];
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
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const eyes = (p: V3, dy = 1.55): (() => V3) => () => [p[0], p[1] + dy, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 0 }, // hook: sharp
  { f: F(3.85), cInf: 0 },
  { f: F(8.45), cInf: 10, focus: eyes(ROBOT, 1.35) },
  { f: F(12.5), cInf: 11, focus: eyes(ROBOT, 1.3) },
  { f: F(16.75), cInf: 10, focus: eyes(ROBOT, 1.3) },
  { f: F(19.65), cInf: 5, focus: eyes(INSPECT, 1.55) },
  { f: F(22.05), cInf: 11, focus: eyes(ROBOT, 1.35) },
  { f: F(24.7), cInf: 9, focus: eyes(ROBOT8, 1.3) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export { placeAt, aim };
