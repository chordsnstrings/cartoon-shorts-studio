// "The Robot Parking Attendant": timeline timed to pipeline/stories/garage/words.json (ElevenLabs George, 32.4 s).
// Places: an underground car park (build.ts buildGarage, origin) and the street outside a skyscraper (EXT, x + 400).
// A humanoid robot in a hi-vis vest stands on a little striped platform at the aisle edge (ROBOT) and waves cars in.
// Camera grammar from the bridge short: smootherstep glides 18-40 f, hard cuts on big jumps, every hold creeps in,
// impact kicks flip sign every frame and decay over 7 f.
export const FPS = 30;
export const TOTAL = 990;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---------------- story beats (film seconds, ElevenLabs text + whisper timings) ----------------
export const W = {
  humanoid: 0.46, robot: 0.78, directing: 1.74, traffic: 2.12, parking: 3.32, garage: 3.66,
  under: 4.56, seoul: 5.1, sky: 5.2, waves: 6.48, drivers: 6.84, points: 7.92, free: 8.6, spots: 8.84,
  someone: 9.74, walks: 10.0, out: 10.26, palm: 11.2, everybody: 11.82, stops: 12.14,
  but: 13.04, twist: 13.54, its: 14.24, not: 14.48, using: 14.64, own: 15.2, eyes: 15.4,
  cameras: 16.2, ceiling: 16.78, spot: 17.1, every: 17.48, car: 17.86, person: 18.36, and: 19.08, ai: 19.46, tells: 19.76, robot2: 20.32,
  number: 21.36, free2: 21.76, spaces: 21.98, human: 23.0, types: 23.26, in2: 23.88,
  safety: 24.74, worker: 25.02, stands: 25.36, by: 25.68, with: 26.34, remote: 26.76, stop: 27.08, button: 27.42,
  would: 28.28, follow: 28.52, hand: 28.98, signals: 29.28, send: 30.28, friend: 30.88, cant: 31.36, park: 31.68,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
/** the car park: floor y 0, ceiling CEIL; the driving aisle runs along x (|z| < AISLE); bays 2.6 m wide on both sides */
export const CEIL = 3.0, AISLE = 3.0, BAYW = 2.6, BAYD = 5.2, WALLZ = AISLE + BAYD + 0.4;
/** bay centre x of bay k (k integer, bay edges on multiples of BAYW) */
export const bayX = (k: number) => (k + 0.5) * BAYW;
/** bays left free (no parked car): [k, side] side +1 = north (+z), -1 = south */
export const FREE: [number, number][] = [[3, 1], [-1, 1], [-2, -1], [-1, -1], [0, -1], [6, -1]];
/** the robot's post: a little striped platform at the south aisle edge */
export const ROBOT = { x: 1.0, z: -2.4, s: 1.4 };
export const LANE = -0.6; // cars drive +x along this line (right-hand traffic)
/** the street outside (separate place) */
export const EXT = { x: 400, z: 0 };

// ---------------- shots ----------------
export type Light = "day" | "indoor";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(4.35), light: "indoor", sunAz: 150, sunEl: 62 }, // hook: palm up, a car brakes, a shopper crosses
  { id: 2, a: F(4.35), b: F(6.15), light: "day", sunAz: 120, sunEl: 40 }, // outside: the skyscraper, tilt down to the car park ramp
  { id: 3, a: F(6.15), b: F(9.55), light: "indoor", sunAz: 150, sunEl: 62 }, // it waves a car in and points to a free spot
  { id: 4, a: F(9.55), b: F(12.85), light: "indoor", sunAz: 150, sunEl: 62 }, // someone walks out: palm up, everybody stops
  { id: 5, a: F(12.85), b: F(15.95), light: "indoor", sunAz: 150, sunEl: 62 }, // the twist: it covers its own eyes
  { id: 6, a: F(15.95), b: F(20.85), light: "indoor", sunAz: 150, sunEl: 62 }, // ceiling cameras spot every car and person -> the robot
  { id: 7, a: F(20.85), b: F(24.3), light: "indoor", sunAz: 150, sunEl: 62 }, // a human types the free spaces in
  { id: 8, a: F(24.3), b: F(27.95), light: "indoor", sunAz: 150, sunEl: 62 }, // a safety worker with a remote stop button
  { id: 9, a: F(27.95), b: TOTAL, light: "indoor", sunAz: 150, sunEl: 62 }, // would you follow it? a car parks across two bays
];
export const XFADE: Record<number, number> = { 3: 10 };
export const FLASH_AT = F(4.35);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- moving cars ----------------
/** a car pose on the ground: centre x, z, yaw (rotation.y; 0 = nose toward +x), nose dip (rad, + = nose down) */
export type CarPose = { x: number; z: number; yaw: number; dip: number; col: string };
const brake = (t: number, t0: number, a = 0.05) => { const u = t - t0; return u < 0 ? 0 : a * Math.exp(-u * 4.5) * Math.cos(u * 11); };
/** travel along the lane with a smooth stop: x(t) from x0 at speed v, stopping at xs (decelerating from t1 over d s) */
const stopAt = (t: number, x0: number, v: number, t1: number, xs: number) => {
  const d = 2 * (xs - (x0 + v * t1)) / v; // distance left at t1 covered in d s at mean speed v/2
  if (t <= t1) return x0 + v * t;
  const u = Math.min(t - t1, d);
  return x0 + v * t1 + v * u - (v / (2 * d)) * u * u;
};
/** go again after a stop: from xs at time tg with acceleration acc */
const goFrom = (t: number, xs: number, tg: number, acc = 2.2) => (t < tg ? xs : xs + 0.5 * acc * (t - tg) ** 2);
/** nose-in turn into a north bay: straight along the lane, a quarter circle radius r, then into the bay */
const intoBay = (s: number, bx: number, r: number): { x: number; z: number; yaw: number } => {
  const x0 = bx - r; // start of the arc
  const arc = (Math.PI / 2) * r;
  if (s <= x0) return { x: s, z: LANE, yaw: 0 };
  const u = s - x0;
  if (u <= arc) { const a = u / r; return { x: x0 + r * Math.sin(a), z: LANE + r * (1 - Math.cos(a)), yaw: -a }; }
  return { x: bx, z: LANE + r + (u - arc), yaw: -Math.PI / 2 };
};
export const HERO = "#e8833a", SECOND = "#3f86c8", THIRD = "#f2d24a";
export const carsAt = (id: number, t: number): CarPose[] => {
  switch (id) {
    case 1: { // brakes hard in front of the raised palm, then rolls on when waved through
      const xs = -2.9, x = t < W.garage ? stopAt(t, -9.5, 9, 0.2, xs) : goFrom(t, xs, W.garage, 2.5);
      return [{ x, z: LANE, yaw: 0, dip: brake(t, 0.62, 0.06), col: HERO }];
    }
    case 2: return [{ x: EXT.x + 14, z: 12 - 7 * (t - 4.35), yaw: Math.PI / 2, dip: 0, col: HERO }];
    case 3: { // waved in, drives past the robot and turns into the free north bay (k = 3)
      const s = -1.5 + 5.0 * (t - 6.15) - 0.5 * Math.max(0, t - 8.0) ** 2;
      const p = intoBay(Math.min(s, bayX(3) - 3.6 + (Math.PI / 2) * 3.6 + 2.4), bayX(3), 3.6);
      return [{ ...p, dip: 0, col: HERO }];
    }
    case 4: { // comes up the lane toward the camera and stops for the shopper
      const xs = -4.1, x = t < 12.45 ? stopAt(t - 9.55, -14, 6.5, 0.9, xs) : goFrom(t, xs, 12.45, 2.0);
      return [{ x, z: LANE, yaw: 0, dip: brake(t, 11.3, 0.05), col: SECOND }];
    }
    case 6: return [{ x: -12 + 2.2 * (t - 15.95), z: LANE, yaw: 0, dip: 0, col: THIRD }];
    case 9: { // the friend who can't park: swings in across two south bays (k -3, -2), crooked, bumps to a stop
      const u = clamp01((t - 30.1) / 1.5), e = u * u * (3 - 2 * u);
      const x = -12 + 9.4 * e, z = LANE - 4.4 * e * e, yaw = 0.55 * e * e;
      return [{ x, z, yaw, dip: brake(t, 31.6, 0.05), col: THIRD }];
    }
  }
  return [];
};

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
/** creep toward the look point (look kept ~3-9 m out so the creep stays small) */
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** a look point d metres out from pos toward target */
export const aim = (pos: V3, target: V3, d: number): V3 => { const v = target.map((x, i) => x - pos[i]), n = Math.hypot(...v) || 1; return pos.map((x, i) => x + (v[i] / n) * d) as V3; };

// fixed camera positions reused by cast placement
const RH: V3 = [ROBOT.x, 1.45, ROBOT.z]; // the robot's face height
export const P1: V3 = [5.0, 1.25, -1.35];
export const L1: V3 = aim(P1, [-4, 1.05, -1.75], 6);
export const P3: V3 = [-4.4, 2.05, -1.9];
export const L3: V3 = aim(P3, [ROBOT.x + 0.5, 1.2, ROBOT.z + 1.0], 6);
export const P4: V3 = [6.4, 2.3, -2.0];
export const L4: V3 = aim(P4, [-1.6, 0.9, -1.2], 6);
export const P5: V3 = [3.25, 1.5, -1.35];
export const L5: V3 = aim(P5, [ROBOT.x, 1.45, ROBOT.z], 2.5);
export const P6: V3 = [7.4, 0.95, 0.4];
export const L6: V3 = aim(P6, [-3, 2.3, -1.7], 6);
export const KIOSK = { x: -6.2, z: 2.55 };
export const P7: V3 = [-3.2, 1.6, 0.2];
export const L7: V3 = aim(P7, [KIOSK.x, 1.25, KIOSK.z + 0.35], 3.6);
export const WORKER: V3 = [ROBOT.x + 1.25, 0, ROBOT.z - 0.1];
export const P8: V3 = [5.2, 1.5, -0.6];
export const L8: V3 = aim(P8, [ROBOT.x + 0.6, 1.25, ROBOT.z], 4.6);
export const P9: V3 = [4.5, 1.45, -0.75];
export const L9: V3 = aim(P9, [ROBOT.x - 0.3, 1.3, ROBOT.z - 0.3], 4.6);
const EX = EXT.x;

const CAMS: Record<number, Key[]> = {
  1: [
    // low in the lane ahead of the car: robot screen right, palm up; the car brakes, a shopper crosses
    { f: 0, s: (f) => dolly(P1, L1, pushK(f, 0, 0.0016), { fov: 54, roll: 0.03 }) },
    { f: F(W.parking - 0.1), dur: 26, s: (f) => { const P: V3 = [4.6, 1.35, -1.45]; return dolly(P, aim(P, [-4, 1.05, -1.85], 6), pushK(f, F(W.parking), 0.0016, 0.004, 20), { fov: 52, roll: -0.03 }); } },
  ],
  2: [
    // outside: from the plaza looking up the skyscraper, tilting down to the car park ramp as a car drives in
    { f: F(4.35), s: (f) => { const P: V3 = [EX + 34, 1.7, 30]; return dolly(P, aim(P, [EX + 2, 150, -40], 8), pushK(f, F(4.35), 0.0014), { fov: 56, roll: 0.02 }); } },
    { f: F(4.55), dur: 32, s: (f) => { const P: V3 = [EX + 34, 1.7, 30]; return dolly(P, aim(P, [EX + 12, 12, -20], 8), pushK(f, F(4.55), 0.0016), { fov: 62, roll: -0.02 }); } },
  ],
  3: [
    // behind and above the lane: the car rolls in past the lens, the robot waves it on and points to the free bay
    { f: F(6.15), s: (f) => dolly(P3, L3, pushK(f, F(6.15), 0.0014), { fov: 52, roll: 0.02 }) },
    { f: F(W.points - 0.12), dur: 30, s: (f) => { const P: V3 = [-5.6, 2.3, -1.9]; return dolly(P, aim(P, [4.9, 1.0, -0.55], 6), pushK(f, F(W.points), 0.0014, 0.004, 18), { fov: 56, roll: -0.03 }); } },
  ],
  4: [
    // looking back down the aisle from the far end: a shopper steps out between parked cars
    { f: F(9.55), s: (f) => dolly(P4, L4, pushK(f, F(9.55), 0.0016), { fov: 54, roll: -0.02 }) },
    { f: F(W.palm - 0.1), dur: 16, s: (f) => { const P: V3 = [5.7, 2.1, -2.0]; return dolly(P, aim(P, [-1.4, 0.95, -1.25], 6), pushK(f, F(W.palm), 0.0016, 0.006, 18), { fov: 52, roll: 0.03 }); } },
  ],
  5: [
    // close on the robot's face screen, then it covers its eyes
    { f: F(12.85), s: (f) => dolly(P5, L5, pushK(f, F(12.85), 0.002), { fov: 44, roll: 0.03 }) },
    { f: F(W.not - 0.1), dur: 18, s: (f) => { const P: V3 = [3.0, 1.5, -1.45]; return dolly(P, aim(P, RH, 2.3), pushK(f, F(W.not), 0.0016, 0.006, 18), { fov: 44, roll: -0.04 }); } },
  ],
  6: [
    // low in the aisle looking up at the ceiling cameras; tilt down to the robot when the AI tells it
    { f: F(15.95), s: (f) => dolly(P6, L6, pushK(f, F(15.95), 0.0014), { fov: 56, roll: 0.02 }) },
    { f: F(W.and - 0.12), dur: 30, s: (f) => { const P: V3 = [5.6, 1.35, -0.2]; return dolly(P, aim(P, [ROBOT.x - 0.2, 1.6, ROBOT.z + 0.1], 4.5), pushK(f, F(W.and), 0.0016, 0.004, 18), { fov: 52, roll: -0.03 }); } },
  ],
  7: [
    // the kiosk by the pillar: a man types the free-space count, one finger at a time
    { f: F(20.85), s: (f) => dolly(P7, L7, pushK(f, F(20.85), 0.0018), { fov: 46, roll: 0.02 }) },
    { f: F(W.human - 0.1), dur: 18, s: (f) => { const P: V3 = [-3.6, 1.55, 0.45]; return dolly(P, aim(P, [KIOSK.x, 1.2, KIOSK.z + 0.35], 3.2), pushK(f, F(W.human), 0.0016, 0.006, 18), { fov: 44, roll: -0.03 }); } },
  ],
  8: [
    // the safety worker beside the robot; push in on the remote's big red button
    { f: F(24.3), s: (f) => dolly(P8, L8, pushK(f, F(24.3), 0.0016), { fov: 48, roll: -0.02 }) },
    { f: F(W.remote - 0.12), dur: 18, s: (f) => { const P: V3 = [4.3, 1.4, -0.95]; return dolly(P, aim(P, [WORKER[0] - 0.1, 1.1, WORKER[2]], 2.4), pushK(f, F(W.remote), 0.0016, 0.007, 18), { fov: 44, roll: 0.03 }); } },
  ],
  9: [
    // the robot signals to us; behind it a car parks across two bays
    { f: F(27.95), s: (f) => dolly(P9, L9, pushK(f, F(27.95), 0.0014), { fov: 50, roll: 0.02 }) },
    { f: F(W.send - 0.1), dur: 26, s: (f) => { const P: V3 = [5.0, 2.2, -2.75]; return dolly(P, aim(P, [-1.6, 0.7, -3.25], 6), pushK(f, F(W.send), 0.0012, 0.003, 22), { fov: 56, roll: -0.03 }); } },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [[0.64, 0.35], [W.palm + 0.02, 0.3], [31.62, 0.3]];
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
// ---------------- people placement (from the shot cameras) ----------------
export const SHOPPER1 = (t: number): V3 => [0.25, 0, 2.6 - 4.5 * clamp01((t - 0.55) / 3.4)];
export const SHOPPER4 = (t: number): V3 => { const t0 = 9.7, f0 = W.everybody - 0.05, f1 = W.everybody + 0.45;
  const w = t < t0 ? 0 : t < f0 ? t - t0 : t < f1 ? f0 - t0 : t - t0 - (f1 - f0); return [-0.4, 0, 1.6 - 1.1 * w]; };
export const PED6 = (t: number): V3 => [-6.5 + 1.1 * (t - 15.95), 0, 2.55];

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 8, focus: () => [ROBOT.x, 1.45, ROBOT.z] },
  { f: F(4.35), cInf: 0 },
  { f: F(6.15), cInf: 0 },
  { f: F(9.55), cInf: 0 },
  { f: F(12.85), cInf: 13, focus: () => RH },
  { f: F(15.95), cInf: 0 },
  { f: F(20.85), cInf: 11, focus: () => [KIOSK.x, 1.6, KIOSK.z + 0.6] },
  { f: F(24.3), cInf: 10, focus: () => [WORKER[0], 1.5, WORKER[2]] },
  { f: F(27.95), cInf: 9, focus: () => RH },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
