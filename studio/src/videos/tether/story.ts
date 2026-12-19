// "The Drone That Delivers on a String": timeline timed to pipeline/stories/tether/words.json (ElevenLabs George, 32.85 s).
// One place: the suburban YARD of the delivery short (buyer's house + walk, the neighbour's garage + house, poles + lines).
// Two drones: the big hexacopter (the old in-house drone, drone3d.ts) and the winged TETHER drone with its pod (zip3d.ts).
// Camera grammar from the bridge short: smootherstep glides 18-40 f, hard cuts on big jumps, every hold creeps in,
// impact kicks flip sign every frame and decay over 7 f.
import type { ZipState } from "./zip3d";
export const FPS = 30;
export const TOTAL = 1020;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---------------- story beats (film seconds, ElevenLabs alignment) ----------------
export const W = {
  never: 1.23, lands: 1.52, lowers: 2.46, pkg: 2.97, string: 4.06, friday: 5.0, amazon: 5.72, hired: 6.25, it: 6.57,
  worked: 7.63, drones: 8.48, since: 9.08, y2013: 9.63, but: 10.65, first: 11.39, deal: 11.73, outside: 12.28, company: 13.15, zipline: 13.98,
  from: 14.81, next: 15.03, flies: 15.76, orders: 16.72, stays: 17.6, over: 17.98, three: 18.21, feet: 18.79, up: 19.13, and: 19.49, lowers2: 19.83,
  pod: 20.28, tether: 20.81, last: 21.76, month: 21.87, own: 23.23, crashed: 24.05, garage: 25.03, after: 25.76, shampoo: 26.72,
  snacks: 27.82, string2: 28.3, yes: 28.95, no: 29.63, send: 30.09, someone: 30.78, deliveries: 31.82,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
export const GARAGE = { x0: 3, x1: 8.5, zf: -2, zb: -8, zr: -5, eave: 2.7, ridge: 4.3 };
export const roofY = (z: number) => GARAGE.eave + (GARAGE.ridge - GARAGE.eave) * clamp01((GARAGE.zf - z) / (GARAGE.zf - GARAGE.zr));
export const HOUSE_A = { x0: -9.5, x1: -1.2, zf: -4, zb: -12, h: 5.2 };
export const HOUSE_B = { x0: 9.5, x1: 17.5, zf: -6, zb: -14, h: 5.4 };
export const POLE1: V3 = [-0.6, 0, 8.4], POLE2: V3 = [4.6, 0, 8.4];
export const FIBER_A: V3 = [-0.6, 6.2, 8.4], FIBER_B: V3 = [-1.6, 4.6, -4.05];
export const POWER_A: V3 = [4.6, 7.6, 8.4], POWER_B: V3 = [9.7, 4.9, -8.0];
/** where the pod sets the parcel down: the walk in front of the buyer's door */
export const DROP: V3 = [-5.3, 0, -1.7];
export const REST_Z = -3.25;
export const REST: V3 = [7.0, roofY(REST_Z) + 0.3, REST_Z];
export const HIT: V3 = [7.4, 5.25, -1.7];

// ---------------- shots ----------------
export type Light = "day" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(4.65), light: "day", sunAz: 120, sunEl: 40 }, // hook: the pod comes down on its string, he gapes up
  { id: 2, a: F(4.65), b: F(7.2), light: "day", sunAz: 120, sunEl: 40 }, // sky: the two drones meet, "hired": a contract + check
  { id: 3, a: F(7.2), b: F(10.55), light: "day", sunAz: 120, sunEl: 40 }, // the in-house hexacopter over the yard, calendar pages
  { id: 4, a: F(10.55), b: F(14.7), light: "day", sunAz: 120, sunEl: 40 }, // the winged drone swoops in beside it: "!"
  { id: 5, a: F(14.7), b: F(17.0), light: "day", sunAz: 120, sunEl: 40 }, // the winged drone cruising over the rooftops
  { id: 6, a: F(17.0), b: F(21.6), light: "day", sunAz: 120, sunEl: 40 }, // straight up: way up there... the pod drops on its tether
  { id: 7, a: F(21.6), b: F(25.65), light: "day", sunAz: 120, sunEl: 34 }, // last month: the hexacopter wobbles onto the garage roof
  { id: 8, a: F(25.65), b: F(27.65), light: "day", sunAz: 120, sunEl: 34 }, // ...after delivering shampoo (deadpan)
  { id: 9, a: F(27.65), b: TOTAL, light: "day", sunAz: 120, sunEl: 40 }, // snacks on a string: yes or no?
];
export const XFADE: Record<number, number> = { 7: 10, 9: 8 };
export const FLASH_AT = F(4.65);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- paths ----------------
export type DroneState = { p: V3; yaw: number; pitch: number; roll: number; fly: boolean; eye: number; scale: number; lost?: boolean; box?: boolean; wob?: number };
type K4 = [number, number, number, number]; // t, x, y, z
const glide5 = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
export const glide = glide5;
const path = (keys: K4[], t: number): V3 => {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2], keys[0][3]];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b[0]) { const u = glide5((t - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u]; }
  }
  const l = keys[keys.length - 1];
  return [l[1], l[2], l[3]];
};
const spline = (keys: K4[], t: number): V3 => {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2], keys[0][3]];
  const n = keys.length;
  for (let i = 1; i < n; i++) {
    if (t > keys[i][0]) continue;
    const p0 = keys[Math.max(0, i - 2)], p1 = keys[i - 1], p2 = keys[i], p3 = keys[Math.min(n - 1, i + 1)], u = (t - p1[0]) / (p2[0] - p1[0]);
    const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
    return [cr(p0[1], p1[1], p2[1], p3[1]), cr(p0[2], p1[2], p2[2], p3[2]), cr(p0[3], p1[3], p2[3], p3[3])];
  }
  const l = keys[n - 1];
  return [l[1], l[2], l[3]];
};
const bob = (t: number, a = 0.06) => a * Math.sin(t * 4.1);
const yawTo = (dx: number, dz: number) => Math.atan2(dx, dz);
const S0 = { pitch: 0, roll: 0, fly: true, eye: 1, scale: 1 };
const moving = (pf: (t: number) => V3, t: number, tilt = 1, face?: number): DroneState => {
  const p = pf(t), q = pf(t + 0.08), vx = (q[0] - p[0]) / 0.08, vz = (q[2] - p[2]) / 0.08, v = Math.hypot(vx, vz);
  const yaw = face ?? (v > 0.4 ? yawTo(vx, vz) : 0.5);
  const fwd = vx * Math.sin(yaw) + vz * Math.cos(yaw), side = vx * Math.cos(yaw) - vz * Math.sin(yaw);
  return { ...S0, p, yaw, pitch: Math.max(-0.35, Math.min(0.35, fwd * 0.06 * tilt)), roll: Math.max(-0.35, Math.min(0.35, -side * 0.06 * tilt)) };
};
const sick = (s: DroneState, t: number, k = 1): DroneState => ({
  ...s, p: [s.p[0] + 0.06 * k * Math.sin(t * 9), s.p[1] - 0.22 * k * Math.abs(Math.sin(t * 5.2)), s.p[2]],
  roll: s.roll + 0.42 * k * Math.sin(t * 6.3), pitch: s.pitch + 0.22 * k * Math.sin(t * 4.7 + 1), wob: k, lost: true,
});
const fall = (t: number, tHit: number, tLand: number): DroneState => {
  const u = clamp01((t - tHit) / (tLand - tHit));
  const p: V3 = [HIT[0] + (REST[0] - HIT[0]) * u, HIT[1] + (REST[1] - HIT[1]) * u * u, HIT[2] + (REST[2] - HIT[2]) * u];
  if (u < 1) return { ...S0, p, yaw: 2.2 + 0.8 * u, pitch: 0.5 * u, roll: -0.7 * Math.sin(u * 7), lost: true };
  const d = t - tLand, set = Math.exp(-d * 6) * Math.sin(d * 30) * 0.12;
  return { ...S0, p: REST, yaw: 3.0, pitch: 0.42 + set, roll: -0.25, fly: d < 0.25, lost: true, eye: Math.floor(t * 3) % 2 };
};

// ---------------- the hexacopter (the in-house drone) ----------------
/** shot 7: the wobble toward the power line, the hit, onto the roof just after "crashed" */
const CRASHP: K4[] = [[21.6, 3.2, 4.7, 1.3], [22.5, 4.4, 5.4, 0.7], [23.2, 5.2, 4.9, 0.0], [23.85, HIT[0], HIT[1], HIT[2]]];
export const HIT_T = 23.85, LAND_T = W.crashed + 0.2;
/** shot 3: proud flight across the yard with a parcel (left to right, toward the garage) */
const PROUD: K4[] = [[7.0, -9.5, 5.2, -0.5], [8.6, -4.0, 5.6, 0.6], [9.6, -0.5, 5.3, 0.9], [10.8, 3.0, 5.8, 0.4]];
export const HEX4: V3 = [-0.75, 6.4, -0.2];
export const droneAt = (id: number, t: number): DroneState | null => {
  switch (id) {
    case 2: {
      const bow = at(t, W.hired) ? Math.exp(-(t - W.hired) * 3) * Math.sin((t - W.hired) * 9) * 0.35 : 0;
      return { ...S0, p: [-1.55, 9.0 + bob(t, 0.08), -2.0], yaw: Math.PI / 2 - 0.45, pitch: 0.06 + bow, scale: 1.25 };
    }
    case 3: { const s = moving((tt) => { const p = spline(PROUD, tt); return [p[0], p[1] + bob(tt), p[2]]; }, t, 0.8); return { ...s, box: true, scale: 1.1 }; }
    case 4: {
      const jolt = at(t, W.outside) ? Math.exp(-(t - W.outside) * 4) * Math.sin((t - W.outside) * 22) * 0.25 : 0;
      return { ...S0, p: [HEX4[0], HEX4[1] + bob(t) + (at(t, W.outside) ? 0.25 * Math.exp(-(t - W.outside) * 3) : 0), HEX4[2]], yaw: 0.9, pitch: 0.05, roll: jolt, scale: 1.1, box: true };
    }
    case 7: {
      if (t < HIT_T) return { ...sick(moving((tt) => spline(CRASHP, tt), t, 0.8), t, 1), scale: 1.25 };
      return { ...fall(t, HIT_T, LAND_T), scale: 1.25 };
    }
  }
  return null;
};

// ---------------- the winged tether drone + its pod ----------------
export const POD_H = 0.6; // pod top above its bottom at scale 1
const Z0 = { pitch: 0, roll: 0, eye: 1, fly: true };
/** pod height (top) while lowering from y0 (at t0) to the ground (at t1): fast out, soft landing */
const lowerY = (t: number, t0: number, t1: number, y0: number, ground: number) => {
  const u = clamp01((t - t0) / (t1 - t0));
  return ground + (y0 - ground) * (1 - (1 - (1 - u) ** 2.2));
};
const lowerYs = (t: number, t0: number, t1: number, y0: number, ground: number) => {
  const u = clamp01((t - t0) / (t1 - t0)), e = u * u * (3 - 2 * u);
  return y0 + (ground - y0) * e;
};
export const HOOK_ZIP: V3 = [DROP[0] + 0.15, 6.7, DROP[2] + 0.2];
export const POD_LAND1 = W.string - 0.05;
export const ZIP6: V3 = [DROP[0] + 0.4, 62, DROP[2] - 0.6];
export const POD_DROP6 = W.and - 0.05, POD_LAND6 = W.tether + 0.25;
const ZIP4_IN: K4[] = [[11.8, 15, 9.0, -3.5], [12.35, 6.5, 7.6, -1.2], [12.75, 1.55, 6.8, -0.6]];
export const ZIP4: V3 = [1.55, 6.8, -0.6];
const CRUISE: K4[] = [[14.4, 18, 10.5, -9], [17.2, -6, 9.0, -1]];
export const zipAt = (id: number, t: number): ZipState | null => {
  switch (id) {
    case 1: {
      const s = 2.0, ps = 1.3;
      const py = Math.max(lowerYs(t, -1.6, POD_LAND1, HOOK_ZIP[1] - 0.6, POD_H * ps), POD_H * ps);
      const sw = Math.max(0, 1 - t / POD_LAND1);
      return { ...Z0, p: [HOOK_ZIP[0], HOOK_ZIP[1] + bob(t, 0.1), HOOK_ZIP[2]], yaw: 0.55, scale: s, pod: [DROP[0] + 0.06 * sw * Math.sin(t * 3.1), py, DROP[2] + 0.05 * sw * Math.cos(t * 2.7)], podScale: ps };
    }
    case 2: return { ...Z0, p: [1.6, 9.25 + bob(t + 1, 0.08), -2.0], yaw: -Math.PI / 2 + 0.45, pitch: 0.04, scale: 1.1, pod: null, eye: at(t, W.it) && Math.floor((t - W.it) * 6) % 2 ? 0 : 1 };
    case 4: {
      if (t < 11.8) return null;
      const p = path(ZIP4_IN, t), arrived = t > 12.75;
      const yaw = arrived ? -0.55 : -Math.PI / 2 - 0.2;
      return { ...Z0, p: [p[0], p[1] + (arrived ? bob(t + 1) : 0), p[2]], yaw, roll: arrived ? 0 : 0.25, pitch: arrived ? 0.03 : -0.08, scale: 1.05, pod: null,
        eye: at(t, W.zipline) && Math.floor((t - W.zipline) * 7) % 2 ? 0 : 1 };
    }
    case 5: { const p = path(CRUISE, t); return { ...Z0, p, yaw: -Math.PI / 2 - 0.32, roll: 0.06, pitch: 0, scale: 2.1, pod: null }; }
    case 6: {
      const ps = 1.35, ground = POD_H * ps;
      if (t < POD_DROP6) return { ...Z0, p: [ZIP6[0], ZIP6[1] + bob(t, 0.2), ZIP6[2]], yaw: 0.4, scale: 3.4, pod: null };
      const py = Math.max(ground, lowerY(t, POD_DROP6, POD_LAND6, ZIP6[1] - 1.2, ground));
      return { ...Z0, p: [ZIP6[0], ZIP6[1], ZIP6[2]], yaw: 0.4, scale: 3.4, pod: [DROP[0], py, DROP[2]], podScale: ps };
    }
    case 9: {
      // the pod winds back up into the drone hovering above the house
      const ps = 1.0, zp: V3 = [DROP[0] + 0.9, 6.5 + bob(t, 0.12), DROP[2] - 0.8];
      const py = lowerYs(t, 28.0, 31.2, POD_H * ps + 0.15, zp[1] - 0.5);
      return { ...Z0, p: zp, yaw: 0.5, scale: 1.5, pod: t < 31.2 ? [DROP[0] + 0.2, py, DROP[2] - 0.2] : null, podScale: ps };
    }
  }
  return null;
};
/** the parcel the pod set down (shot 6 after the landing) */
export const parcelAt = (id: number, t: number): V3 | null => (id === 6 && t > POD_LAND6 + 0.15 ? [DROP[0] + 0.55, 0.15, DROP[2] + 0.25] : null);

// ---------------- cables ----------------
export const cableAt = (name: "fiber" | "power", id: number, t: number): { a: V3; b: V3; sag: number; via?: V3; wob: number } => {
  if (name === "fiber") return { a: FIBER_A, b: FIBER_B, sag: 0.45, wob: 0 };
  const snag = (id === 7 && t > HIT_T) || id === 8;
  if (!snag) return { a: POWER_A, b: POWER_B, sag: 0.6, wob: 0 };
  const d = droneAt(7, Math.max(t, LAND_T + 0.5))!;
  const dd = id === 7 ? droneAt(7, t)! : d;
  return { a: POWER_A, b: POWER_B, sag: 0.25, via: [dd.p[0] + 0.15, dd.p[1] + 0.18, dd.p[2] + 0.1], wob: 0 };
};
export const powerOn = (_id: number, _t: number) => false;

// ---------------- people ----------------
/** a ground point at `depth` metres along the view and `nx` (-1..1) across a portrait frame of vertical fov `fov` */
export const placeAt = (pos: V3, look: V3, fov: number, depth: number, nx: number): V3 => {
  const fx = look[0] - pos[0], fz = look[2] - pos[2], n = Math.hypot(fx, fz) || 1, ux = fx / n, uz = fz / n;
  const half = Math.tan((fov * Math.PI) / 360) * (9 / 16) * depth;
  return [pos[0] + ux * depth - uz * half * nx, 0, pos[2] + uz * depth + ux * half * nx];
};
const mixV = (a: V3, b: V3, k: number): V3 => a.map((v, i) => v + (b[i] - v) * k) as V3;
const aim = (pos: V3, target: V3, d: number): V3 => { const v = target.map((x, i) => x - pos[i]), n = Math.hypot(...v) || 1; return pos.map((x, i) => x + (v[i] / n) * d) as V3; };

const P1: V3 = [-1.7, 1.15, 7.2];
const L1 = aim(P1, [DROP[0], 4.3, DROP[2]], 6);
const P6b: V3 = [-3.1, 1.25, 2.9];
const P7: V3 = [0.6, 1.3, 7.0], L7 = aim(P7, [6.2, 3.5, -2.6], 4);
const P9: V3 = [-2.7, 1.5, 6.9];
export const BUYER: Record<number, V3> = {
  1: placeAt(P1, L1, 60, 3.3, 0.5), 6: [-4.15, 0, -0.95], 7: placeAt(P7, L7, 52, 3.3, -0.5), 8: [1.95, 0, 4.35], 9: [-4.4, 0, 2.6],
};
export const NEIGH: Record<number, V3> = { 7: placeAt(P7, L7, 52, 5.0, 0.6) };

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
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zp = (id: number, t: number) => zipAt(id, t)?.p ?? [0, 5, 0] as V3;
const dp = (id: number, t: number) => droneAt(id, t)?.p ?? REST;

const CAMS: Record<number, Key[]> = {
  1: [
    // from the lawn: he gapes up, the pod sinks down its string onto the walk, the winged drone hovers above the house
    { f: 0, s: (f) => dolly(P1, L1, pushK(f, 0, 0.0008), { fov: 60, roll: 0.03 }) },
    { f: F(W.string - 0.1), dur: 16, s: (f) => dolly(P1, aim(P1, [DROP[0], 3.9, DROP[2]], 6), pushK(f, 0, 0.0008), { fov: 60, roll: -0.03 }) },
  ],
  2: [
    // sky two-shot over the rooftops: the old drone (left) meets the winged one (right)
    { f: F(4.65), s: (f) => { const P: V3 = [0.0, 7.2, 7.8]; return dolly(P, aim(P, [0, 9.4, -2.0], 7), pushK(f, F(4.65), 0.0016, 0, 22), { fov: 58, roll: 0.02 }); } },
    { f: F(W.hired - 0.1), dur: 14, s: (f) => { const P: V3 = [0.0, 7.3, 7.5]; return dolly(P, aim(P, [0, 9.5, -2.0], 7), pushK(f, F(W.hired), 0.0014, 0.004, 22), { fov: 58, roll: -0.03 }); } },
  ],
  3: [
    // wide from the lawn edge: the hexacopter with a parcel crosses the yard (tracking it a little)
    { f: F(7.2), s: (f) => { const P: V3 = [0.8, 3.2, 5.2], tg = mixV([-0.5, 5.2, 0.4], dp(3, f / FPS), 0.55); return { pos: P, look: aim(P, tg, 6), fov: 58, roll: 0.02 }; } },
  ],
  4: [
    { f: F(10.55), s: (f) => { const P: V3 = [1.9, 2.4, 7.6]; return dolly(P, aim(P, [0.45, 6.4, -0.4], 7), pushK(f, F(10.55), 0.0012), { fov: 60, roll: -0.02 }); } },
    { f: F(W.outside - 0.1), dur: 14, s: (f) => { const P: V3 = [1.9, 2.5, 7.4]; return dolly(P, aim(P, [0.5, 6.5, -0.4], 7), pushK(f, F(W.outside), 0.0012, 0.004, 22), { fov: 60, roll: 0.03 }); } },
  ],
  5: [
    // looking up past the neighbour's roof: the winged drone cruises over toward the buyer's house
    { f: F(14.7), s: (f) => { const P: V3 = [2.2, 1.4, 6.6], tg = mixV([4.0, 8.0, -4.0], zp(5, f / FPS), 0.65); return { pos: P, look: aim(P, tg, 8), fov: 58, roll: 0.03 }; } },
  ],
  6: [
    // straight up from the walk: the drone way up there; the pod drops on its tether, the camera follows it down
    { f: F(17.0), s: (f) => dolly(P6b, aim(P6b, [DROP[0] + 0.2, 1.9, DROP[2]], 7), pushK(f, F(17.0), 0.0015), { fov: 54, roll: 0.02 }) },
    { f: F(W.stays - 0.1), dur: 34, s: (f) => { const P: V3 = [-3.3, 1.0, 3.0]; return dolly(P, aim(P, ZIP6, 8), pushK(f, F(W.stays), 0.0015), { fov: 56, roll: -0.02 }); } },
    { f: F(W.three), dur: 30, s: (f) => { const P: V3 = [-3.3, 1.0, 3.0]; return dolly(P, aim(P, ZIP6, 8), pushK(f, F(W.three), 0.004, 0.012, 24), { fov: 56, roll: -0.02 }); } },
    { f: F(W.lowers2 + 0.05), dur: 26, s: (f) => dolly(P6b, aim(P6b, [DROP[0] + 0.2, 1.5, DROP[2]], 7), pushK(f, F(W.lowers2 + 0.9), 0.002), { fov: 54, roll: 0.03 }) },
  ],
  7: [
    { f: F(21.6), s: (f) => { const P: V3 = [0.4, 1.3, 7.3], tg = mixV([5.6, 4.0, -1.8], dp(7, f / FPS), 0.12); return dolly(P, aim(P, tg, 4), pushK(f, F(21.6), 0.0016), { fov: 56, roll: 0.03 }); } },
    { f: F(W.crashed - 0.05), dur: 16, s: (f) => { return dolly(P7, L7, pushK(f, F(W.crashed), 0.0016, 0.005, 22), { fov: 52, roll: -0.04 }); } },
  ],
  8: [
    { f: F(25.65), s: (f) => dolly([1.25, 1.6, 7.4], [1.85, 1.5, 4.35], pushK(f, F(25.65), 0.0025, 0.006, 22), { fov: 44, roll: 0.02 }) },
    { f: F(W.shampoo - 0.1), dur: 12, s: (f) => dolly([1.3, 1.6, 7.2], [1.85, 1.55, 4.35], pushK(f, F(W.shampoo), 0.002, 0.007, 22), { fov: 44, roll: -0.03 }) },
  ],
  9: [
    { f: F(27.65), s: (f) => { const look = aim(P9, [-4.5, 2.3, -0.6], 6); return dolly(P9, look, pushK(f, F(27.65), 0.0012), { fov: 56 }); } },
    { f: F(W.send - 0.1), dur: 26, s: (f) => { const P: V3 = [-2.75, 1.5, 6.6]; return dolly(P, aim(P, [-4.5, 2.15, -0.6], 6), pushK(f, F(W.send), 0.001, 0.003, 22), { fov: 56, roll: 0.03 }); } },
  ],
};

const KICKS: [number, number][] = [[POD_LAND1 + 0.02, 0.4], [W.hired + 0.02, 0.4], [W.outside + 0.02, 0.5], [POD_LAND6 + 0.02, 0.5], [HIT_T + 0.02, 0.7], [LAND_T + 0.02, 1.0]];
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
const eyes = (p: V3, dy = 1.62): (() => V3) => () => [p[0], p[1] + dy, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: F(4.65), cInf: 0 },
  { f: F(17.0), cInf: 0 },
  { f: F(W.lowers2 + 0.05), dur: 26, cInf: 7, focus: () => [DROP[0], 0.9, DROP[2]] },
  { f: F(21.6), cInf: 0 },
  { f: F(25.65), cInf: 11, focus: eyes(BUYER[8]) },
  { f: F(27.65), cInf: 6, focus: eyes(BUYER[9]) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
