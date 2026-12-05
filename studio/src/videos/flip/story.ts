// "The Laundry Robot That Backflipped": timeline timed to pipeline/stories/flip/words.json (ElevenLabs George, 32.9 s).
// Places: a big white test hall with desks along the back wall (build.ts buildHall, origin) and a cosy living room
// (buildLiving, LIV.x = 400). Our soft knit home robot (neo.ts) folds laundry at home, jogged slowly once, then flips.
// Camera grammar from the bridge short: smootherstep glides 18-40 f, hard cuts on big jumps, every hold creeps in,
// impact kicks flip sign every frame and decay over 7 f.
export const FPS = 30;
export const TOTAL = 1000;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---------------- story beats (film seconds, ElevenLabs alignment) ----------------
const f2s = (f: number) => f / FPS;
export const W = {
  robot: f2s(52), fold: f2s(81), laundry: f2s(97), backflip: f2s(131), on: f2s(156), concrete: f2s(160),
  makers: f2s(197), safe: f2s(229), home: f2s(240), helper: f2s(248), kilos: f2s(288), soft: f2s(319), knit: f2s(331), suit: f2s(343),
  until: f2s(363), wildest: f2s(396), slow: f2s(428), jog: f2s(441),
  then: f2s(462), thursday: f2s(471), crouched: f2s(506), swung: f2s(534), arms: f2s(551), flipped: f2s(578),
  whole: f2s(624), office: f2s(629), grabbed: f2s(641), phones: f2s(656),
  boss: f2s(686), posted: f2s(698), safe2: f2s(713), not: f2s(739), less: f2s(756), capable: f2s(764),
  he: f2s(789), say: f2s(799), many: f2s(810), tries: f2s(818), took: f2s(833),
  would: f2s(856), fold2: f2s(871), laundry2: f2s(886), send: f2s(905), friend: f2s(933), cant: f2s(948), backflip2: f2s(960),
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
/** the test hall: floor y 0, ceiling HALL.h; back wall z HALL.z0 with a row of standing desks in front of it */
export const HALL = { x0: -10, x1: 10, z0: -7.5, z1: 7, h: 5.4 };
export const DESK_Z = -6.2, DESK_H = 1.05, DESKS = [-6.6, -4.2, -1.8, 0.6, 3.0, 5.4];
/** the flip spot (between the two blue foam pads) */
export const FLIP: V3 = [0, 0, -1.4];
export const PADS: [number, number][] = [[-1.05, -1.4], [1.05, -1.4]];
export const ROBOT = { s: 1.0 };
/** the living room */
export const LIV = { x: 400, w: 7.0, d: 6.4, h: 2.7 };
export const HOME: V3 = [LIV.x + 0.2, 0, -1.2]; // the robot behind the coffee table
export const SOFA: V3 = [LIV.x - 1.9, 0, -2.2];
export const TABLE: V3 = [LIV.x + 0.2, 0, -0.35];
export const STACK: V3 = [LIV.x + 0.55, 0.47, -0.35];

// ---------------- shots ----------------
export type Light = "day" | "indoor";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 150, light: "indoor", sunAz: 150, sunEl: 62 }, // hook: mid-flip, lands, the office cheers
  { id: 2, a: 150, b: 188, light: "indoor", sunAz: 150, sunEl: 62 }, // on concrete: low on the floor at its feet
  { id: 3, a: 188, b: 360, light: "indoor", sunAz: 130, sunEl: 55 }, // at home, folding a tee: safe, light, soft knit suit
  { id: 4, a: 360, b: 458, light: "indoor", sunAz: 150, sunEl: 62 }, // its wildest move: a slow jog (a snail keeps up)
  { id: 5, a: 458, b: 612, light: "indoor", sunAz: 150, sunEl: 62 }, // Thursday: crouch, swing, flip
  { id: 6, a: 612, b: 678, light: "indoor", sunAz: 150, sunEl: 62 }, // the office grabs its phones
  { id: 7, a: 678, b: 786, light: "indoor", sunAz: 150, sunEl: 62 }, // the boss posts
  { id: 8, a: 786, b: 852, light: "indoor", sunAz: 150, sunEl: 62 }, // how many tries? a shrug
  { id: 9, a: 852, b: TOTAL, light: "indoor", sunAz: 130, sunEl: 55 }, // home again: would you let it fold your laundry?
];
export const XFADE: Record<number, number> = { 4: 10, 9: 10 };
export const FLASH_AT = 150;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** flip clock u (s since the crouch began, neo.ts flipAt) per shot; null = not flipping */
export const flipU = (id: number, t: number): number | null => {
  if (id === 1 || id === 2) return t + 0.75; // the hook opens mid-air
  if (id === 5) {
    const c0 = W.crouched - 0.08, go = W.flipped - 0.15;
    if (t < c0) return -1;
    if (t < c0 + 0.45) return t - c0; // crouch
    if (t < go) return 0.449; // hold low (arms swing on "swung")
    return 0.45 + (t - go);
  }
  return null;
};
/** landing times (film s) for kicks: hook lands at u 1.15 */
export const LAND1 = 1.15 - 0.75, LAND5 = W.flipped - 0.15 + 0.7;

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
export const aim = (pos: V3, target: V3, d: number): V3 => { const v = target.map((x, i) => x - pos[i]), n = Math.hypot(...v) || 1; return pos.map((x, i) => x + (v[i] / n) * d) as V3; };

const FX = FLIP[0], FZ = FLIP[2];
export const P1: V3 = [0.0, 0.75, FZ + 4.6];
export const P2c: V3 = [0.4, 0.42, FZ + 3.0];
export const P3: V3 = [LIV.x + 0.9, 1.45, 2.6];
export const P4: V3 = [-0.5, 1.2, FZ + 5.2];
export const P5: V3 = [0.0, 0.8, FZ + 5.0];
export const P6: V3 = [1.975, 1.6, DESK_Z + 3.9];
export const BOSS: V3 = [2.2, 0, -3.6];
export const P7: V3 = [3.1, 1.55, -0.6];
export const P9: V3 = [LIV.x + 0.6, 1.4, 2.9];
/** jog path: the robot jogs slowly toward screen right */
export const JOG = (t: number): V3 => [-2.6 + 0.9 * (t - 12.0), 0, FZ];

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => dolly(P1, aim(P1, [FX - 0.1, 1.4, FZ], 4.8), pushK(f, 0, 0.0014), { fov: 50, roll: 0.03 }) },
    { f: 60, dur: 40, s: (f) => { const P: V3 = [0.2, 0.8, FZ + 3.6]; return dolly(P, aim(P, [FX, 1.05, FZ], 3.7), pushK(f, 60, 0.0016, 0.004, 20), { fov: 48, roll: -0.03 }); } },
  ],
  2: [{ f: 150, s: (f) => dolly(P2c, aim(P2c, [FX + 0.05, 0.62, FZ], 3.0), pushK(f, 150, 0.003), { fov: 44, roll: 0.04 }) }],
  3: [
    { f: 188, s: (f) => dolly(P3, aim(P3, [HOME[0], 1.05, HOME[2]], 4.0), pushK(f, 188, 0.0016), { fov: 46, roll: 0.02 }) },
    { f: Math.round(W.soft * FPS) - 4, dur: 28, s: (f) => { const P: V3 = [LIV.x + 0.6, 1.35, 1.2]; return dolly(P, aim(P, [HOME[0], 1.15, HOME[2]], 2.5), pushK(f, Math.round(W.soft * FPS), 0.0016, 0.004, 18), { fov: 44, roll: -0.03 }); } },
  ],
  4: [{ f: 360, s: (f) => { const t = f / FPS, j = JOG(t); const P: V3 = [j[0] + 0.3, 1.15, FZ + 4.6]; return { pos: P, look: aim(P, [j[0] + 0.45, 0.9, FZ], 4.6), fov: 48, roll: 0.02 }; } }],
  5: [
    { f: 458, s: (f) => dolly(P5, aim(P5, [FX - 0.3, 1.5, FZ - 1.0], 5.2), pushK(f, 458, 0.0012), { fov: 54, roll: -0.02 }) },
    { f: Math.round(W.crouched * FPS) - 6, dur: 30, s: (f) => { const P: V3 = [0.1, 0.75, FZ + 4.4]; return dolly(P, aim(P, [FX - 0.1, 1.4, FZ], 4.5), pushK(f, Math.round(W.crouched * FPS), 0.0014, 0.003, 18), { fov: 52, roll: 0.03 }); } },
  ],
  6: [{ f: 612, s: (f) => dolly(P6, aim(P6, [1.975, 1.5, DESK_Z + 0.75], 3.15), pushK(f, 612, 0.0016, 0.004, 20), { fov: 54, roll: 0.03 }) }],
  7: [
    { f: 678, s: (f) => dolly(P7, aim(P7, [BOSS[0] - 0.4, 1.5, BOSS[2]], 3.0), pushK(f, 678, 0.0018), { fov: 48, roll: -0.02 }) },
    { f: Math.round(W.safe2 * FPS) - 4, dur: 22, s: (f) => { const P: V3 = [2.9, 1.6, -1.2]; return dolly(P, aim(P, [BOSS[0] - 0.2, 1.65, BOSS[2]], 2.4), pushK(f, Math.round(W.safe2 * FPS), 0.0016, 0.005, 18), { fov: 46, roll: 0.03 }); } },
  ],
  8: [{ f: 786, s: (f) => { const P: V3 = [2.75, 1.5, -0.2]; return dolly(P, aim(P, [BOSS[0] - 0.25, 1.4, BOSS[2]], 3.4), pushK(f, 786, 0.0018, 0.004, 18), { fov: 50, roll: -0.03 }); } }],
  9: [
    { f: 852, s: (f) => dolly(P9, aim(P9, [HOME[0], 1.1, HOME[2]], 4.1), pushK(f, 852, 0.0014), { fov: 46, roll: 0.02 }) },
    { f: Math.round(W.send * FPS), dur: 30, s: (f) => { const P: V3 = [LIV.x + 0.4, 1.3, 2.3]; return dolly(P, aim(P, [HOME[0] + 0.15, 1.0, HOME[2]], 3.4), pushK(f, Math.round(W.send * FPS), 0.0012, 0.003, 22), { fov: 48, roll: -0.03 }); } },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [[LAND1, 0.4], [LAND5, 0.4], [W.backflip2 + 0.45, 0.2]];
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

/** a ground point at `depth` metres along the view and `nx` (-1..1) across a portrait frame of vertical fov `fov` */
export const placeAt = (pos: V3, look: V3, fov: number, depth: number, nx: number): V3 => {
  const fx = look[0] - pos[0], fz = look[2] - pos[2], n = Math.hypot(fx, fz) || 1, ux = fx / n, uz = fz / n;
  const half = Math.tan((fov * Math.PI) / 360) * (9 / 16) * depth;
  return [pos[0] + ux * depth - uz * half * nx, 0, pos[2] + uz * depth + ux * half * nx];
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 6, focus: () => [FX, 1.1, FZ] },
  { f: 150, cInf: 14, focus: () => [FX, 0.35, FZ] },
  { f: 188, cInf: 10, focus: () => [HOME[0], 1.4, HOME[2]] },
  { f: 360, cInf: 6, focus: (f) => { const j = JOG(f / FPS); return [j[0], 1.2, j[2]]; } },
  { f: 458, cInf: 5, focus: () => [FX, 1.2, FZ] },
  { f: 612, cInf: 11, focus: () => [1.975, 1.6, DESK_Z + 0.75] },
  { f: 678, cInf: 11, focus: () => [BOSS[0], 1.7, BOSS[2]] },
  { f: 786, cInf: 10, focus: () => [BOSS[0], 1.7, BOSS[2]] },
  { f: 852, cInf: 9, focus: () => [HOME[0], 1.4, HOME[2]] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
