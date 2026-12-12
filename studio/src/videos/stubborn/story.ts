// "The Robot That Wouldn't Stay Down": timeline timed to pipeline/stories/stubborn/words.json (ElevenLabs George, 35.7 s).
// One place: a city plaza (build.ts buildPlaza) with a red running track (finish arch at TRACK.fin), a boxing ring (RING),
// a blue foam mat for the knock-over test (MAT), crowd barriers + crowd rows, palms, glass towers and a big LED screen.
// Cast (cast.ts): our streamer (an original toon, never drawn like the real person), the stubborn white robot (neo.ts),
// a runner robot (orange accents) and a red sparring robot.
// Camera grammar from the bridge short: smootherstep glides 18-40 f, hard cuts on big jumps, every hold creeps in,
// impact kicks flip sign every frame and decay over 7 f.
export const FPS = 30;
export const TOTAL = 1074;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---------------- story beats (film seconds, ElevenLabs alignment) ----------------
export const W = {he: 0.387, knocked: 0.448, this: 0.846, robot: 1.105, down: 1.534, it: 2.041, got: 2.288, back: 2.516, up: 2.815, again: 3.279, and: 3.817, again2: 4.18, shenzhen: 5.038, china: 5.745, i: 6.43, show: 6.571, speed: 6.907, live: 7.691, to: 8.0, millions: 8.169, first: 8.947, a: 9.387, sprint: 9.484, with: 9.859, chinas: 10.054, fastest: 10.537, robot2: 11.094, runner: 11.484, he2: 12.793, won: 13.126, fans: 13.277, say: 14.169, the: 14.369, track: 14.482, was: 14.789, short: 14.989, and2: 15.802, the2: 15.872, robot3: 16.059, was2: 16.432, polite: 16.621, then: 17.847, robot4: 18.167, boxing: 18.647, a2: 19.422, robot5: 19.569, copying: 19.962, his: 20.422, every: 20.595, move: 20.974, last: 21.93, test: 22.064, knock: 22.648, a3: 22.97, humanoid: 23.081, over: 23.73, down2: 24.312, it2: 24.525, went: 24.696, back2: 25.192, up2: 25.448, in: 25.608, seconds: 25.785, every2: 26.138, time: 26.901, he3: 27.751, outran: 27.842, the3: 28.362, fastest2: 28.542, robot6: 29.042, and3: 29.715, gave: 29.883, up3: 30.128, on: 30.262, the4: 30.335, most: 30.475, stubborn: 30.839, one: 31.275, would: 31.943, you: 31.99, keep: 32.098, trying: 32.359, send: 33.086, this2: 33.39, to2: 33.609, your: 33.694, most2: 33.902, stubborn2: 34.275, friend: 34.771};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
export const TRACK = { x0: -40, x1: 40, z: 0, w: 2.8, start: -10, fin: 10, lanes: [-0.65, 0.65] as [number, number] };
export const RING = { p: [-24, 0, -0.6] as V3, s: 4.6, deck: 0.55 };
export const MAT = { p: [24, 0, 0] as V3, w: 5 };
export const MATY = 0.1;
export const SCREEN = { x: 0, y: 8.5, z: -26, w: 16, h: 9 };
export const ROBOT = { s: 1.0 };
const MX = MAT.p[0], MZ = MAT.p[2];
/** the knock-over spot: streamer (facing +x) and the stubborn robot (facing -x, falls toward +x) */
export const SP_MAT: V3 = [MX - 0.7, MATY, MZ + 0.1];
export const BOT_MAT: V3 = [MX + 0.05, MATY, MZ];

// ---------------- shots ----------------
export type Light = "day" | "indoor";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 148, light: "day", sunAz: 120, sunEl: 50 },   // hook: knocked down, pops back up, again
  { id: 2, a: 148, b: 268, light: "day", sunAz: 140, sunEl: 50 },  // the plaza, live to millions
  { id: 3, a: 268, b: 384, light: "day", sunAz: 120, sunEl: 52 },  // the sprint
  { id: 4, a: 384, b: 436, light: "day", sunAz: 130, sunEl: 52 },  // he won! medal
  { id: 5, a: 436, b: 474, light: "day", sunAz: 110, sunEl: 50 },  // the track was short (look down the whole race)
  { id: 6, a: 474, b: 535, light: "day", sunAz: 130, sunEl: 52 },  // and the robot was polite (a bow)
  { id: 7, a: 535, b: 658, light: "day", sunAz: 130, sunEl: 50 },  // robot boxing: the robot copies his moves
  { id: 8, a: 658, b: 830, light: "day", sunAz: 120, sunEl: 50 },  // last test: down it went, back up, every time
  { id: 9, a: 830, b: 955, light: "day", sunAz: 130, sunEl: 50 },  // he gives up (towel)
  { id: 10, a: 955, b: TOTAL, light: "day", sunAz: 130, sunEl: 50 }, // ending: the robot beckons
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 148;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the knock-overs ----------------
/** one knock: push (hands land), fall start, rise start (film s). Fall 0.36 s, small bounce, rise 0.75 s. */
export type Knock = { push: number; fall: number; rise: number };
export const KNOCKS1: Knock[] = [{ push: -0.05, fall: -0.15, rise: 1.95 }, { push: 3.12, fall: 3.18, rise: 3.82 }];
export const KNOCKS8: Knock[] = [{ push: W.over + 0.2, fall: W.down2 - 0.2, rise: W.back2 - 0.06 }, { push: W.every2 - 0.12, fall: W.every2 - 0.06, rise: W.time - 0.25 }];
export const FALL = 0.36, RISE = 0.72;
/** robot state: tilt 0 standing .. 1 lying on its back; rise 0..1 while getting up (knees bend) */
export const knockAt = (t: number, list: Knock[]) => {
  let tilt = 0, rise = -1, push = 0, land = -99;
  for (const k of list) {
    if (t < k.push - 0.25) break;
    const dp = t - (k.push - 0.18);
    push = dp < 0 ? 0 : dp < 0.18 ? smooth(dp / 0.18) : dp < 0.45 ? 1 : Math.max(0, 1 - (dp - 0.45) / 0.25);
    if (t < k.fall) { tilt = 0; continue; }
    const f = (t - k.fall) / FALL;
    land = k.fall + FALL;
    if (f < 1) { tilt = f * f; continue; }
    if (t < k.rise) { const b = t - land; tilt = 1 - (b < 0.18 ? 0.07 * Math.sin((Math.PI * b) / 0.18) : 0); continue; }
    const r = (t - k.rise) / RISE;
    if (r < 1) { rise = r; tilt = 1 - smooth(r * 1.1); continue; }
    tilt = 0; rise = -1;
  }
  return { tilt, rise, push, land };
};

// ---------------- the sprint ----------------
export const GO = W.sprint - 0.08;
/** x of each runner along the track (film s) */
export const runX = (who: "sp" | "bot", t: number) => {
  const tau = Math.max(0, t - GO);
  if (who === "sp") { const u = tau / 3.45; return TRACK.start + 20 * (u < 1 ? u ** 1.6 : 1 + 1.6 * (u - 1)); }
  const u = tau / 3.75; return TRACK.start + 20 * (u < 1 ? u ** 1.25 : 1 + 1.25 * (u - 1));
};
export const TAPE_T = GO + 3.45; // the streamer breaks the tape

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


void SP_MAT; void BOT_MAT;
const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => { const P: V3 = [MX + 0.35, 1.5, MZ + 7.2]; return dolly(P, aim(P, [MX + 0.35, 1.38, MZ], 7.0), pushK(f, 0, 0.0012), { fov: 42, roll: 0.03 }); } },
    { f: 92, dur: 30, s: (f) => { const P: V3 = [MX + 0.25, 1.45, MZ + 6.9]; return dolly(P, aim(P, [MX + 0.35, 1.4, MZ], 6.7), pushK(f, 92, 0.0012, 0.004, 18), { fov: 43, roll: -0.03 }); } },
  ],
  2: [
    { f: 148, s: (f) => { const P: V3 = [0.6, 2.6, 15.5]; return dolly(P, aim(P, [0, 5.0, -10], 9), pushK(f, 148, 0.0012), { fov: 56, roll: -0.02 }); } },
    { f: Math.round(W.live * FPS) - 6, dur: 34, s: (f) => { const P: V3 = [0.35, 1.75, 10.6]; return dolly(P, aim(P, [0.1, 2.4, 0], 8), pushK(f, Math.round(W.live * FPS), 0.0012, 0.003, 18), { fov: 56, roll: 0.02 }); } },
  ],
  3: [
    { f: 268, s: (f) => { const t = f / FPS, m = (runX("sp", t) + runX("bot", t)) / 2; const P: V3 = [m + 3.6, 2.7, 5.6]; return { pos: P, look: aim(P, [m - 0.2, 0.95, 0], 5), fov: 48, roll: 0.025 }; } },
  ],
  4: [
    { f: 384, s: (f) => { const P: V3 = [12.2, 1.4, 5.0]; return dolly(P, aim(P, [11.75, 1.3, 0.0], 5.0), pushK(f, 384, 0.0016, 0.004, 18), { fov: 48, roll: -0.03 }); } },
  ],
  5: [
    { f: 436, s: (f) => { const P: V3 = [13.0, 1.1, 5.0]; return dolly(P, aim(P, [12.0, 1.55, 0.0], 5.0), pushK(f, 436, 0.0016, 0.004, 16), { fov: 50, roll: 0.03 }); } },
  ],
  6: [
    { f: 474, s: (f) => { const P: V3 = [11.7, 1.4, 5.7]; return dolly(P, aim(P, [11.7, 1.25, 0.1], 5.4), pushK(f, 474, 0.0014, 0.003, 18), { fov: 48, roll: 0.03 }); } },
  ],
  7: [
    { f: 535, s: (f) => { const P: V3 = [-24.25, 1.7, 8.8]; return dolly(P, aim(P, [-24.25, 1.5, 0.8], 8.0), pushK(f, 535, 0.0012), { fov: 44, roll: -0.02 }); } },
    { f: Math.round(W.copying * FPS) - 4, dur: 26, s: (f) => { const P: V3 = [-24.25, 1.65, 8.1]; return dolly(P, aim(P, [-24.25, 1.55, 0.8], 7.3), pushK(f, Math.round(W.copying * FPS), 0.0012, 0.003, 16), { fov: 44, roll: 0.02 }); } },
  ],
  8: [
    { f: 658, s: (f) => { const P: V3 = [MX + 0.35, 1.45, MZ + 7.6]; return dolly(P, aim(P, [MX + 0.35, 1.38, MZ], 7.4), pushK(f, 658, 0.0012), { fov: 46, roll: -0.02 }); } },
    { f: Math.round(W.down2 * FPS) - 10, dur: 22, s: (f) => { const P: V3 = [MX + 0.3, 1.45, MZ + 7.6]; return dolly(P, aim(P, [MX + 0.35, 1.3, MZ], 7.4), pushK(f, Math.round(W.down2 * FPS), 0.0012, 0.004, 14), { fov: 44, roll: 0.03 }); } },
  ],
  9: [
    { f: 830, s: (f) => { const P: V3 = [MX + 0.3, 1.3, MZ + 5.2]; return dolly(P, aim(P, [MX + 0.3, 1.0, MZ], 5.0), pushK(f, 830, 0.0012, 0.003, 18), { fov: 48, roll: 0.02 }); } },
  ],
  10: [
    { f: 955, s: (f) => { const P: V3 = [MX + 0.7, 0.95, MZ + 3.6]; return dolly(P, aim(P, [MX + 0.55, 1.15, MZ - 0.2], 3.7), pushK(f, 955, 0.0012), { fov: 50, roll: -0.03 }); } },
    { f: Math.round(W.send * FPS), dur: 30, s: (f) => { const P: V3 = [MX + 0.6, 1.0, MZ + 3.0]; return dolly(P, aim(P, [MX + 0.55, 1.2, MZ - 0.2], 3.2), pushK(f, Math.round(W.send * FPS), 0.0012, 0.003, 20), { fov: 50, roll: 0.02 }); } },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [[KNOCKS1[0].fall + FALL, 0.25], [KNOCKS1[1].fall + FALL, 0.3], [KNOCKS8[0].fall + FALL, 0.35], [KNOCKS8[1].fall + FALL, 0.3]];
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
  { f: 0, cInf: 7, focus: () => [MX, 1.2, MZ] },
  { f: 148, cInf: 0 },
  { f: 268, cInf: 6, focus: (f) => [runX("sp", f / FPS), 1.2, TRACK.lanes[1]] },
  { f: 384, cInf: 11, focus: () => [12.3, 1.6, 0.65] },
  { f: 436, cInf: 9, focus: () => [12.3, 1.6, 0.65] },
  { f: 474, cInf: 10, focus: () => [11.6, 1.5, 0.3] },
  { f: 535, cInf: 5, focus: () => [-24.85, 1.7, 2.3] },
  { f: 658, cInf: 7, focus: () => [MX, 1.3, MZ] },
  { f: 830, cInf: 10, focus: () => [MX, 1.1, MZ] },
  { f: 955, cInf: 12, focus: () => [MX + 0.55, 1.6, MZ - 0.2] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
