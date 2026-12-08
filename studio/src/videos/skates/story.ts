// "A Robot Dog on Roller Skates": timeline timed to pipeline/stories/skates/words.json (ElevenLabs George, 31.9 s voice, 33.0 s picture).
// One place: a suburban street (Austin-ish): a white delivery van parked at the kerb with its back doors open, the buyer's house
// (stoop with three steps, a real 3D front door), a lawn with an old tree whose root crosses the robot's route, a driveway, the
// neighbour's garage + house. Day light throughout.
// Camera grammar from the bridge short: smootherstep glides 18-40 f, hard cuts on big jumps, every hold creeps in,
// impact kicks flip sign every frame and decay over 7 f.
export const FPS = 30;
export const TOTAL = 990;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---------------- story beats (film seconds, ElevenLabs alignment, whisper-checked) ----------------
export const W = {
  robot: 0.42, skates: 1.62, climbed: 2.39, van: 3.58, austin: 4.27, four: 5.45, wheeled: 6.39, legs: 6.83, climb: 7.76, stairs: 8.11,
  rolled: 9.07, driveway: 9.59, then: 10.5, met: 10.75, root: 11.31, second: 12.15, made: 12.92, it2: 13.22, idea: 14.23,
  robots: 14.84, walk: 15.55, parcel: 16.03, door: 16.75, so: 17.41, drivers: 17.63, have: 18.33, small: 19.25, catch: 19.37,
  human: 20.16, right: 20.77, there: 21.04, steering: 21.76, remote: 22.57, one: 23.37, viewer: 23.58, driver: 24.15, faster: 24.81,
  reply: 25.7, will: 26.62, only: 26.81, better: 27.28, would: 28.12, open: 28.28, door2: 28.6, send: 29.23, someone: 30.08,
  hates: 30.65, stairs2: 30.99,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
/** lawn / sidewalk level north of the kerb (road = 0) */
export const LAWN = 0.15;
/** the neighbour's detached garage: door facing +z at zf, gable ridge along x at zr */
export const GARAGE = { x0: 3, x1: 8.5, zf: -2, zb: -8, zr: -5, eave: 2.7, ridge: 4.3 };
/** buyer's house (facade at z -4, front door centred at x -5.35) and the neighbour's house */
export const HOUSE_A = { x0: -9.5, x1: -1.2, zf: -4, zb: -12, h: 5.2 };
export const HOUSE_B = { x0: 9.5, x1: 17.5, zf: -6, zb: -14, h: 5.4 };
export const DOOR = { x: -5.35, w: 1.1, h: 2.1 };
/** the stoop: landing + two steps (rise 0.15 each above the landing's foot), x range shared */
export const STOOP = { x0: -6.3, x1: -4.3, landing: [-4.0, -2.7] as [number, number], steps: [[-2.7, -2.4, 0.3], [-2.4, -2.1, 0.15]] as [number, number, number][], top: 0.45 };
/** the buyer's driveway (beside the house) */
export const DRIVE = { x0: -0.9, x1: 1.9 };
/** the white delivery van at the kerb: cargo box x xr..xc, cab xc..xf, rear doors at xr facing -x */
export const VAN = { xr: 2.3, xc: 6.6, xf: 8.4, z0: 10.3, z1: 12.3, floor: 0.5, roof: 2.55 };
/** the old tree + its root crossing the lawn route (polyline, half-buried tube) */
export const TREE: [number, number] = [-1.95, 2.75];
export const ROOT: [number, number][] = [[-1.95, 2.85], [-1.72, 3.5], [-1.6, 4.2], [-1.55, 4.9], [-1.4, 5.6]];
export const ROOT_H = 0.15, ROOT_R = 0.09;
const segD = (x: number, z: number, a: [number, number], b: [number, number]) => {
  const vx = b[0] - a[0], vz = b[1] - a[1], u = clamp01(((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz));
  return Math.hypot(x - a[0] - vx * u, z - a[1] - vz * u);
};
/** ground height at (x, z): road, kerb, lawn, van floor, stoop steps, the root bump */
export const groundAt = (x: number, z: number) => {
  if (x > VAN.xr && x < VAN.xc && z > VAN.z0 + 0.12 && z < VAN.z1 - 0.12) return VAN.floor;
  if (z > 9.25) return 0;
  if (z > 9.0) return LAWN + 0.02;
  if (x > STOOP.x0 && x < STOOP.x1) {
    if (z > STOOP.landing[0] && z <= STOOP.landing[1]) return LAWN + STOOP.top;
    for (const [z0, z1, h] of STOOP.steps) if (z > z0 && z <= z1) return LAWN + h;
  }
  let d = 9;
  for (let i = 1; i < ROOT.length; i++) d = Math.min(d, segD(x, z, ROOT[i - 1], ROOT[i]));
  if (d < ROOT_R) return LAWN + ROOT_H * Math.sqrt(1 - (d / ROOT_R) ** 2);
  return LAWN;
};

// ---------------- shots ----------------
export type Light = "day" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(4.15), light: "day", sunAz: 115, sunEl: 40 }, // hook: the robot climbs down out of the van, a passer-by gapes
  { id: 2, a: F(4.15), b: F(5.43), light: "day", sunAz: 115, sunEl: 40 }, // wide street: Austin, Texas, this week
  { id: 3, a: F(5.43), b: F(8.9), light: "day", sunAz: 115, sunEl: 40 }, // low CU: four wheeled legs, steps up the kerb
  { id: 4, a: F(8.9), b: F(12.05), light: "day", sunAz: 115, sunEl: 40 }, // up the driveway... BONK, the tree root
  { id: 5, a: F(12.05), b: F(13.95), light: "day", sunAz: 115, sunEl: 40 }, // second try: steps over it. Made it.
  { id: 6, a: F(13.95), b: F(17.35), light: "day", sunAz: 115, sunEl: 40 }, // wide lawn: walks the parcel to the door
  { id: 7, a: F(17.35), b: F(19.1), light: "day", sunAz: 115, sunEl: 40 }, // the driver relaxes by the van
  { id: 8, a: F(19.1), b: F(23.3), light: "day", sunAz: 115, sunEl: 40 }, // reveal: a human right behind it with a remote
  { id: 9, a: F(23.3), b: F(25.55), light: "day", sunAz: 115, sunEl: 40 }, // a driver jogs past it, faster
  { id: 10, a: F(25.55), b: F(27.95), light: "day", sunAz: 115, sunEl: 40 }, // "it will only get better": climbs the stoop
  { id: 11, a: F(27.95), b: TOTAL, light: "day", sunAz: 115, sunEl: 40 }, // the door opens: would you open the door to it?
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(4.15);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the robot ----------------
/** p = ground point (x, z) of the robot's centre; mv = +1 driving forward, -1 reversing, 0 parked; step = legs lift over edges ahead;
 *  eye: 0 off, 1 open, 2 happy arcs, 3 wide (surprised); jolt = bump recoil 0..1 (nose up, shake); wag = antenna wiggle */
export type RivrState = { p: [number, number]; yaw: number; scale: number; mv: number; step: boolean; eye: number; spin: number; jolt?: number; parcel?: boolean; wag?: number; look?: number };
type K3 = [number, number, number]; // t, x, z
const glide5 = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const glide = glide5;
/** Catmull-Rom through keys (eased in/out at the ends via duplicated end keys) */
const spline = (keys: K3[], t: number): [number, number] => {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
  const n = keys.length;
  for (let i = 1; i < n; i++) {
    if (t > keys[i][0]) continue;
    const p0 = keys[Math.max(0, i - 2)], p1 = keys[i - 1], p2 = keys[i], p3 = keys[Math.min(n - 1, i + 1)];
    const u = (t - p1[0]) / (p2[0] - p1[0]);
    const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
    return [cr(p0[1], p1[1], p2[1], p3[1]), cr(p0[2], p1[2], p2[2], p3[2])];
  }
  return [keys[n - 1][1], keys[n - 1][2]];
};
/** smootherstep per segment (stops at every key) */
const path = (keys: K3[], t: number): [number, number] => {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2]];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b[0]) { const u = glide5((t - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; }
  }
  const l = keys[keys.length - 1];
  return [l[1], l[2]];
};
const yawTo = (dx: number, dz: number) => Math.atan2(dx, dz);
export const RS = 1.5; // robot scale (1.1 m long box, ~1 m to the top of the box)
const R0 = { scale: RS, step: true, eye: 1, parcel: true };
/** a moving state from a path: faces its velocity (or `face`), wheels spin with the distance travelled since t0 */
const moving = (pf: (t: number) => [number, number], t: number, t0: number, face?: number, extra: Partial<RivrState> = {}): RivrState => {
  const p = pf(t), q = pf(t + 0.05), vx = (q[0] - p[0]) / 0.05, vz = (q[1] - p[1]) / 0.05, v = Math.hypot(vx, vz);
  let yaw = face ?? (v > 0.05 ? yawTo(vx, vz) : yawTo(...dirAt(pf, t)));
  let dist = 0, prev = pf(t0);
  for (let i = 1; i <= 30; i++) { const c = pf(t0 + ((t - t0) * i) / 30); const dx = c[0] - prev[0], dz = c[1] - prev[1]; dist += (dx * Math.sin(yaw) + dz * Math.cos(yaw)) >= 0 ? Math.hypot(dx, dz) : -Math.hypot(dx, dz); prev = c; }
  const fwd = vx * Math.sin(yaw) + vz * Math.cos(yaw);
  if (face === undefined) yaw = yaw; // keep
  return { ...R0, p, yaw, mv: v < 0.03 ? 0 : fwd >= 0 ? 1 : -1, spin: dist / (0.085 * RS), ...extra };
};
/** last non-zero direction of a path at or before t */
const dirAt = (pf: (t: number) => [number, number], t: number): [number, number] => {
  for (let k = 1; k < 60; k++) { const a = pf(t - k * 0.05), b = pf(t - (k - 1) * 0.05); const dx = b[0] - a[0], dz = b[1] - a[1]; if (Math.hypot(dx, dz) > 1e-3) return [dx, dz]; }
  return [-1, 0];
};

const HOOK: K3[] = [[-0.6, 3.4, 11.3], [0, 2.95, 11.3], [2.4, 1.3, 11.3], [4.15, 0.62, 10.55], [5.45, 0.55, 10.0]];
const KERB: K3[] = [[5.0, 0.55, 10.85], [5.43, 0.55, 10.62], [7.5, 0.55, 9.84], [8.7, 0.55, 8.72], [9.3, 0.55, 8.3]];
const DRIVEP: K3[] = [[8.4, 0.5, 6.8], [8.9, 0.5, 6.25], [9.95, 0.45, 4.95], [10.55, 0.05, 4.3], [11.3, -0.95, 4.2]];
export const BONK = W.root - 0.02;
const OVER: K3[] = [[12.05, -0.95, 4.2], [12.45, -0.6, 4.2], [13.75, -2.4, 4.2], [14.0, -2.6, 4.17]];
const LAWNP: K3[] = [[13.6, -2.2, 4.18], [13.95, -2.55, 4.15], [15.3, -4.55, 3.45], [16.3, -5.3, 2.3], [17.35, -5.35, 1.1], [17.8, -5.35, 0.7]];
const WALK8: K3[] = [[19.1, -5.35, 1.55], [23.3, -5.35, -0.55]];
const WALK9: K3[] = [[23.3, -5.35, 0.15], [25.55, -5.35, -0.6]];
const CLIMB: K3[] = [[25.4, -5.35, -0.95], [25.55, -5.35, -1.05], [27.45, -5.35, -3.15], [27.95, -5.35, -3.22]];

export const rivrAt = (id: number, t: number): RivrState | null => {
  switch (id) {
    case 1: return moving((tt) => spline(HOOK, tt), t, 0, undefined, { eye: t > W.van - 0.05 ? 2 : 1 });
    case 2: return moving((tt) => spline(HOOK, tt), t, 0, undefined, { eye: 1 });
    case 3: return moving((tt) => spline(KERB, tt), t, 5.43, undefined, { eye: at(t, W.stairs) ? 2 : 1 });
    case 4: {
      if (t < BONK) return moving((tt) => spline(DRIVEP, tt), t, 8.9, undefined, { eye: 1 });
      const d = t - BONK, s = moving((tt) => spline(DRIVEP, tt), BONK, 8.9, -Math.PI / 2, { mv: 0 });
      const rec = 0.07 * Math.exp(-d * 5) * Math.sin(Math.min(d, 0.3) / 0.3 * Math.PI);
      return { ...s, p: [s.p[0] + rec, s.p[1]], mv: 0, jolt: Math.exp(-d * 3.2) * (d < 0.05 ? d / 0.05 : 1), eye: 3, step: false, look: d > 0.5 ? Math.sin(d * 3) * 0.6 : 0 };
    }
    case 5: return moving((tt) => path(OVER, tt), t, 12.05, -Math.PI / 2, { eye: at(t, W.made) ? 2 : 1, wag: at(t, W.made) ? 1 : 0 });
    case 6: return moving((tt) => spline(LAWNP, tt), t, 13.95, undefined, { eye: 1 });
    case 7: return null;
    case 8: return moving((tt) => spline(WALK8, tt), t, 19.1, Math.PI, { eye: at(t, W.human) ? 1 : 2 });
    case 9: return moving((tt) => spline(WALK9, tt), t, 23.3, Math.PI, { eye: at(t, W.faster) ? 3 : 1 });
    case 10: return moving((tt) => spline(CLIMB, tt), t, 25.55, Math.PI, { eye: at(t, W.better) ? 2 : 1, wag: at(t, W.better) ? 1 : 0 });
    case 11: return { ...R0, p: [-4.95, -3.38], yaw: Math.PI + 0.45, mv: 0, spin: 0, eye: at(t, W.open) ? 2 : 1, wag: at(t, W.send) ? 1 : 0.3, look: at(t, W.send) ? -0.5 : 0 };
  }
  return null;
};

/** the front door swing (0 shut .. 1 open) */
export const doorAt = (id: number, t: number) => (id === 11 ? glide5((t - (W.would + 0.1)) / 0.7) : 0);

// ---------------- people (feet positions per shot) ----------------
/** a ground point at `depth` metres along the view and `nx` (-1..1) across a portrait frame of vertical fov `fov` */
export const placeAt = (pos: V3, look: V3, fov: number, depth: number, nx: number, y = LAWN): V3 => {
  const fx = look[0] - pos[0], fz = look[2] - pos[2], n = Math.hypot(fx, fz) || 1, ux = fx / n, uz = fz / n;
  const half = Math.tan((fov * Math.PI) / 360) * (9 / 16) * depth;
  return [pos[0] + ux * depth - uz * half * nx, y, pos[2] + uz * depth + ux * half * nx];
};
const P1: V3 = [-2.2, 1.25, 7.6], L1: V3 = [2.4, 0.75, 11.05];
export const PASSER: V3 = [-0.02, LAWN, 8.7];
export const DRIVER7: V3 = [1.55, 0, 10.85];
/** the operator walks ~1.4 m behind the robot (behind = +z on the walk) */
export const operAt = (id: number, t: number): V3 | null => {
  const r = rivrAt(id, t);
  if (id === 8 && r) return [r.p[0] + 1.3 - 0.85 * smooth((t - W.human + 0.3) / 0.9), LAWN, r.p[1] + 1.35];
  if (id === 10 && r) return null;
  return null;
};
/** the driver jogging up the walk past the robot (shot 9), carrying a parcel */
export const JOG = { x: -4.15, z0: 3.4, z1: -1.9, t0: 23.35, t1: 25.4 };
export const jogAt = (t: number): V3 => { const u = clamp01((t - JOG.t0) / (JOG.t1 - JOG.t0)); return [JOG.x, LAWN, JOG.z0 + (JOG.z1 - JOG.z0) * u]; };
export const HOME: V3 = [-5.82, LAWN + STOOP.top, -3.78];

// ---------------- camera ----------------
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
export const aim = (pos: V3, target: V3, d: number): V3 => { const v = target.map((x, i) => x - pos[i]), n = Math.hypot(...v) || 1; return pos.map((x, i) => x + (v[i] / n) * d) as V3; };
const mixV = (a: V3, b: V3, k: number): V3 => a.map((v, i) => v + (b[i] - v) * k) as V3;
/** robot box centre (world) for camera targets */
export const rp = (id: number, t: number, dy = 0.6): V3 => { const r = rivrAt(id, t); return r ? [r.p[0], groundAt(r.p[0], r.p[1]) + dy, r.p[1]] : [0, 0, 0]; };
/** same with the ground height averaged over +-0.6 m (no camera jump when the robot's centre crosses a step edge) */
const rpS = (id: number, t: number, dy = 0.6): V3 => { const r = rivrAt(id, t); if (!r) return [0, 0, 0]; let g = 0; for (let i = -6; i <= 6; i++) g += groundAt(r.p[0] + i * 0.1, r.p[1]); return [r.p[0], g / 13 + dy, r.p[1]]; };

const CAMS: Record<number, Key[]> = {
  1: [
    // low from the driveway mouth: the van's open back, the robot climbing down out of it, the passer-by gaping in front
    { f: 0, s: (f) => { const tg = mixV(L1, rpS(1, f / FPS, 0.5), 0.55); return dolly(P1, aim(P1, tg, 4), pushK(f, 0, 0.0016), { fov: 55, roll: 0.03 }); } },
    { f: F(W.van - 0.1), dur: 18, s: (f) => { const P: V3 = [-2.4, 1.35, 7.5]; return dolly(P, aim(P, rpS(1, f / FPS, 0.45), 4), pushK(f, F(W.van), 0.0016, 0.005, 22), { fov: 52, roll: -0.03 }); } },
  ],
  2: [
    // high wide over the road: the street, the houses, the van, the little robot rolling to the kerb
    { f: F(4.15), s: (f) => { const P: V3 = [-4.6, 4.4, 18.8]; return dolly(P, aim(P, [1.0, 0.5, 9.0], 8), pushK(f, F(4.15), 0.0022), { fov: 50, roll: 0.02 }); } },
  ],
  3: [
    // low close side-front of the legs: wheels rolling, then each leg steps up the kerb
    { f: F(5.43), s: (f) => { const P: V3 = [-5.0, 0.95, 9.7], tg = rp(3, f / FPS, 0.35); return { pos: P, look: aim(P, mixV([0.55, 0.35, 9.5], tg, 0.6), 4), fov: 40, roll: -0.03 }; } },
    { f: F(W.climb - 0.4), dur: 26, s: (f) => { const P: V3 = [-4.8, 1.0, 9.3], tg = rp(3, f / FPS, 0.4); return { pos: P, look: aim(P, mixV([0.55, 0.45, 9.1], tg, 0.65), 4), fov: 40, roll: 0.03 }; } },
  ],
  4: [
    // on the lawn ahead of it: it comes up the driveway, turns toward us... BONK on the root
    { f: F(8.9), s: (f) => { const P: V3 = [-3.9, 1.3, 7.0], tg = mixV([-0.6, 0.6, 4.6], rp(4, f / FPS, 0.55), 0.45); return { pos: P, look: aim(P, tg, 5), fov: 50, roll: 0.02 }; } },
    { f: F(W.root - 0.6), dur: 18, s: (f) => { const P: V3 = [-3.7, 1.05, 6.5]; return dolly(P, aim(P, [-1.2, 0.6, 4.2], 5), pushK(f, F(W.root), 0.0015, 0.008, 18), { fov: 46, roll: -0.04 }); } },
  ],
  5: [
    // low side view along the root: backs up, then lifts each leg over it
    { f: F(12.05), s: (f) => { const P: V3 = [-1.85, 1.0, 9.3], tg = mixV([-1.6, 0.45, 4.2], rp(5, f / FPS, 0.45), 0.5); return dolly(P, aim(P, tg, 5), pushK(f, F(12.05), 0.0015), { fov: 46, roll: 0.03 }); } },
  ],
  6: [
    // high wide of the lawn: it trundles across to the walk and up toward the door with the parcel
    { f: F(13.95), s: (f) => { const P: V3 = [-8.3, 3.2, 8.2], tg = mixV([-4.2, 0.5, 2.4], rp(6, f / FPS, 0.5), 0.35); return { pos: P, look: aim(P, tg, 8), fov: 50, roll: -0.02 }; } },
  ],
  7: [
    // MS of the driver leaning by the van's open back, arms folded, very relaxed
    { f: F(17.35), s: (f) => dolly([-0.85, 1.5, 7.9], [1.55, 1.25, 10.85], pushK(f, F(17.35), 0.0025, 0.006, 22), { fov: 44, roll: 0.03 }) },
  ],
  8: [
    // from the stoop: tight on the robot coming up the walk... pull back + up: the operator right behind it with a remote
    { f: F(19.1), s: (f) => { const P: V3 = [-5.1, 1.45, -1.7]; return { pos: P, look: aim(P, rp(8, f / FPS, 0.62), 4), fov: 37, roll: 0.02 }; } },
    { f: F(W.human - 0.25), dur: 30, s: (f) => { const P: V3 = [-4.95, 2.1, -3.3], o = operAt(8, f / FPS)!, tg = mixV(rp(8, f / FPS, 0.6), [o[0], 1.2, o[2]], 0.5); return dolly(P, aim(P, tg, 5), pushK(f, F(W.human + 0.8), 0.0015), { fov: 56, roll: -0.03 }); } },
    { f: F(W.remote - 0.2), dur: 18, s: (f) => { const o = operAt(8, f / FPS)!, P: V3 = [-4.85, 1.95, -2.35]; return dolly(P, aim(P, [o[0], 1.55, o[2]], 4), pushK(f, F(W.remote), 0.0015, 0.006, 18), { fov: 40, roll: 0.03 }); } },
  ],
  9: [
    // side view across the walk: the robot trundles, the driver jogs past it with a parcel
    { f: F(23.3), s: (f) => { const P: V3 = [-1.0, 1.35, 1.5]; return dolly(P, aim(P, [-5.6, 0.75, 0.0], 5), pushK(f, F(23.3), 0.0018), { fov: 52, roll: 0.02 }); } },
  ],
  10: [
    // low 3/4 from the lawn: it climbs the stoop steps one leg at a time
    { f: F(25.55), s: (f) => { const P: V3 = [-2.5, 1.25, 0.5], tg = mixV([-5.35, 0.85, -2.6], rp(10, f / FPS, 0.6), 0.45); return { pos: P, look: aim(P, tg, 4), fov: 46, roll: -0.02 }; } },
  ],
  11: [
    // the door opens: the homeowner looks down at the robot on the landing
    { f: F(27.95), s: (f) => dolly([-7.4, 2.4, 0.2], [-5.25, 1.5, -3.5], pushK(f, F(27.95), 0.0016), { fov: 50, roll: 0.02 }) },
    { f: F(W.send - 0.1), dur: 26, s: (f) => dolly([-7.3, 2.35, 0.0], [-5.25, 1.55, -3.5], pushK(f, F(W.send), 0.0012, 0.003, 22), { fov: 50, roll: -0.02 }) },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [[BONK + 0.02, 1.0], [W.made + 0.05, 0.3]];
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
export const DOF: Dof[] = [
  { f: 0, cInf: 6, focus: (f) => rpS(1, f / FPS, 0.5) },
  { f: F(4.15), cInf: 0 },
  { f: F(5.43), cInf: 12, focus: (f) => rp(3, f / FPS, 0.3) },
  { f: F(8.9), cInf: 7, focus: (f) => rp(4, f / FPS, 0.5) },
  { f: F(12.05), cInf: 11, focus: (f) => rp(5, f / FPS, 0.45) },
  { f: F(13.95), cInf: 0 },
  { f: F(17.35), cInf: 11, focus: () => [DRIVER7[0], 1.7, DRIVER7[2]] },
  { f: F(19.1), cInf: 13, focus: (f) => rp(8, f / FPS, 0.5) },
  { f: F(W.human - 0.25), dur: 30, cInf: 6, focus: (f) => { const o = operAt(8, f / FPS)!; return [o[0], 1.6, o[2]]; } },
  { f: F(23.3), cInf: 0 },
  { f: F(25.55), cInf: 9, focus: (f) => rp(10, f / FPS, 0.6) },
  { f: F(27.95), cInf: 9, focus: () => [-5.35, 1.6, -3.5] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
