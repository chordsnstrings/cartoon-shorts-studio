// "The Probe That Came Home for a Push" (NASA's Europa Clipper swings 2,006 miles over the Atlantic for a free gravity
// boost on its way to Jupiter, 3 Dec 2026): timeline timed to ~/day/clipper/voice/words.json (ElevenLabs George, 35.9 s).
// Places in one scene graph: SPACE at the origin (the probe card over a 240 m cartoon planet that is re-painted per shot:
// Earth, Mars or icy Europa with Jupiter behind), the night HILL (x + 3000: a stargazer + telescope) and the unused
// mission-control room (x - 1100). Camera grammar from the bridge short.
export const FPS = 30;
export const TOTAL = 1080;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const CTRL = -1100, HILL = 3000;
/** the planet (cartoon scale): radius 120, centre below the probe */
export const EARTH_R = 120, EARTH_Y = -131;
export const EARTH_C: V3 = [0, EARTH_Y, 0];

// ---------------- story beats (film seconds, from words.json) ----------------
export const W = {
  five: 0.66, spacecraft: 1.5, came: 2.59, back: 2.76, earth: 3.18, steal: 3.97, push: 4.47,
  left: 5.2, florida: 5.44, two: 5.85, years: 6.08, headed: 7.02, jupiter: 7.45,
  thursday: 8.3, buzzed: 9.18, past: 9.67, us: 9.91, thousand: 10.66, miles: 11.16, atlantic: 11.94,
  why: 13.05, earths: 13.3, gravity: 13.9, free: 14.47, fuel: 14.82, swing: 15.41, close: 16.12, borrow: 16.87, speed: 17.22, fling: 17.99, faster: 18.43,
  already: 19.37, mars: 20.28, just: 20.95, fiveB: 21.19, fifty: 21.69, up: 22.53,
  while: 23.12, here: 23.45, tested: 24.16, all: 24.59, nine: 24.89, instruments: 25.21, on: 26.26, usB: 26.63,
  next: 27.31, stop: 27.62, jupiters: 28.24, icy: 28.86, moon: 29.28, europa: 29.63, y2030: 30.66,
  would: 31.9, hitch: 32.06, ride: 32.59, send: 33.05, friend: 33.99, borrows: 34.55, everything: 34.95,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- the probe (a drawn card: gold-foil body, screen face, long solar wings) ----------------
export type SatFace = "happy" | "dots" | "closed" | "star" | "curious" | "worried" | "dazed" | "sleepy" | "proud" | "think";
export const faceAt = (id: number, t: number): SatFace => {
  if (id === 1) return at(t, W.steal) ? "star" : "proud";
  if (id === 2) return "happy";
  if (id === 4) return "happy";
  if (id === 5) return at(t, W.free) ? "star" : at(t, W.why) ? "think" : "curious";
  if (id === 6) return at(t, W.faster) ? "star" : "proud";
  if (id === 7) return at(t, W.up) ? "star" : at(t, W.just) ? "worried" : "proud";
  if (id === 8) return at(t, W.nine) ? "proud" : "curious";
  if (id === 10) return "happy";
  if (id === 11) return at(t, W.everything) ? "star" : "happy";
  return "happy";
};
export const SAT_S = 1.15; // card scale in close-ups
export const HERO_Y = 14, MARS_Y = 6; // the probe's height in the close-ups (Earth's top at y -11)
export const swarmN = (_id: number, _t: number) => 0;
export const SWARM_MAX = 1;

// ---------------- planet painting per shot ----------------
export type Planet = "earth" | "mars" | "europa";
export const planetAt = (id: number): Planet => (id === 7 ? "mars" : id === 10 ? "europa" : "earth");

// ---------------- the slingshot (shot 6): a hyperbola round Earth in a plane that contains y, opened toward the lens ----------------
export const SL_A = 0.35; // plane opened toward the lens
export const SL_RP = 150, SL_E = 1.5, SL_TH = 1.25;
/** periapsis to the right of Earth (th = 0); the probe comes up from below and leaves up and away */
export const slPt = (th: number): V3 => {
  const r = (SL_RP * (1 + SL_E)) / (1 + SL_E * Math.cos(th));
  return [EARTH_C[0] + r * Math.cos(th) * Math.cos(SL_A), EARTH_C[1] + r * Math.sin(th), EARTH_C[2] + r * Math.cos(th) * Math.sin(SL_A)];
};
export const SL_T0 = 15.2, SL_T1 = 19.1;
/** angle along the path: slow in, whip round the close pass on "close", fast out on "fling off faster" */
export const slTh = (t: number) => {
  const u = clamp01((t - SL_T0) / (SL_T1 - SL_T0));
  const e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
  return -SL_TH + 2 * SL_TH * (0.55 * e + 0.45 * u);
};
export const SL_S = 46; // probe card scale in the slingshot wide

// ---------------- the departure (shot 2): from Earth's limb up toward Jupiter ----------------
export const JUP2: V3 = [380, 330, -900];
export const depPt = (t: number): V3 => {
  const u = clamp01((t - 4.87) / 3.3), k = 0.12 + 0.55 * u;
  const a: V3 = [-30, EARTH_Y + 122, 20];
  return [a[0] + (JUP2[0] - a[0]) * k * 0.35, a[1] + (JUP2[1] - a[1]) * k * 0.35, a[2] + (JUP2[2] - a[2]) * k * 0.35];
};

// ---------------- the hill ----------------
export const ASTRO: V3 = [HILL - 0.55, 0, 0.2]; // the stargazer
export const SCOPE: V3 = [HILL + 0.5, 0, -0.1]; // the telescope tripod foot centre
export const SCOPE_ALT = 0.62, SCOPE_AZ = -0.5; // tube elevation (rad) + yaw
/** where the probe crosses the eyepiece view (shot 4) */
export const GALAXY: V3 = [HILL + 60, 120, -160];
export const REG: V3 = [CTRL, 0, -1.3];
export type Screen = "approve" | "deny";
export const screenAt = (_id: number): Screen => "approve";

// ---------------- shots ----------------
export type Light = "day" | "golden" | "indoor" | "space" | "night";
export type Place = "space" | "hill" | "ctrl";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(4.87), light: "space", place: "space", sunAz: 120, sunEl: 25 }, // hook: the probe skims Earth, grinning
  { id: 2, a: F(4.87), b: F(8.1), light: "space", place: "space", sunAz: 125, sunEl: 25 }, // left Florida two years ago, headed for Jupiter
  { id: 3, a: F(8.1), b: F(10.4), light: "night", place: "hill" }, // on Thursday it buzzed past us
  { id: 4, a: F(10.4), b: F(12.9), light: "space", place: "hill", sunAz: 120, sunEl: 25 }, // the eyepiece: the probe waves
  { id: 5, a: F(12.9), b: F(15.2), light: "space", place: "space", sunAz: 120, sunEl: 25 }, // why? free fuel
  { id: 6, a: F(15.2), b: F(19.15), light: "space", place: "space", sunAz: 115, sunEl: 25 }, // the slingshot wide
  { id: 7, a: F(19.15), b: F(23.0), light: "space", place: "space", sunAz: 125, sunEl: 22 }, // Mars, 550 miles up
  { id: 8, a: F(23.0), b: F(26.15), light: "space", place: "space", sunAz: 120, sunEl: 25 }, // tested all nine instruments
  { id: 9, a: F(26.15), b: F(27.2), light: "night", place: "hill" }, // ...on us
  { id: 10, a: F(27.2), b: F(31.75), light: "space", place: "space", sunAz: 100, sunEl: 20 }, // Europa, 2030
  { id: 11, a: F(31.75), b: TOTAL, light: "space", place: "space", sunAz: 120, sunEl: 25 }, // would you hitch that ride?
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(4.87);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

/** probe placement for shot id at time t: centre + scale + tilt (null = not in this shot) */
export const satAt = (id: number, t: number): { c: V3; s: number; tilt: number; wings: number } | null => {
  const bob = 0.06 * Math.sin(t * 1.1);
  if (id === 1) return { c: [0, HERO_Y + bob, 0], s: SAT_S, tilt: -9 + 3 * Math.sin(t * 2.2), wings: 1 }; // banking as it skims
  if (id === 2) return { c: depPt(t), s: 30, tilt: -12, wings: 1 };
  if (id === 5 || id === 8 || id === 11) return { c: [0, HERO_Y + bob, 0], s: SAT_S, tilt: 3 * Math.sin(t * 0.7), wings: 1 };
  if (id === 6) return { c: slPt(slTh(t)), s: SL_S, tilt: -14 * Math.sin(slTh(t)), wings: 1 };
  if (id === 7) return { c: [0, MARS_Y + bob, 0], s: SAT_S, tilt: -7 + 3 * Math.sin(t * 2), wings: 1 }; // skimming low over Mars
  if (id === 10) { const u = clamp01((t - 27.2) / 4.5); return { c: [95 - 22 * u, EARTH_Y + 150 - 12 * u, 200 - 30 * u], s: 34, tilt: -6, wings: 1 }; }
  return null;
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
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const Hl = (x: number, y: number, z: number): V3 => [HILL + x, y, z];
const add = (a: V3, x: number, y: number, z: number): V3 => [a[0] + x, a[1] + y, a[2] + z];

const P = (dx: number, dy: number, dz: number, y = HERO_Y): V3 => [dx, y + dy, dz];
const CAMS: Record<number, Key[]> = {
  1: [ // CU: the probe skims low over Earth's limb (the surface slides under it), grinning
    { f: 0, s: (f) => dolly(P(2.0, 3.2, 7.0), P(0, -0.6, 0), pushK(f, 0, 0.0028), { fov: 46, roll: -0.04 }) },
    { f: F(3.85), dur: 20, s: (f) => dolly(P(1.7, 2.9, 6.2), P(0, -0.6, 0), pushK(f, F(3.85), 0.002, 0.006, 25), { fov: 46, roll: 0.03 }) }, // "steal a push"
  ],
  2: [ // wide: Earth's limb below, the probe heading up and away toward a far Jupiter
    { f: F(4.87), s: (f) => dolly([-120, EARTH_Y + 140, 330], [40, EARTH_Y + 160, -120], pushK(f, F(4.87), 0.0012), { fov: 50, roll: 0.03 }) },
  ],
  3: [ // low behind-front of the stargazer at her telescope; the sky fills the upper 2/3
    { f: F(8.1), s: (f) => dolly(Hl(-0.35, 0.75, 3.6), Hl(-0.35, 3.0, -1.2), pushK(f, F(8.1), 0.0015), { fov: 52, roll: 0.03 }) },
    { f: F(9.05), dur: 22, s: (f) => dolly(Hl(-0.38, 0.8, 3.35), Hl(-0.38, 3.1, -1.2), pushK(f, F(9.05), 0.0015, 0.004, 25), { fov: 50, roll: -0.03 }) }, // "buzzed"
  ],
  4: [ // the eyepiece view: the probe drifts across and waves
    { f: F(10.4), s: (f) => dolly(Hl(0.6, 1.5, -0.4), GALAXY, 1, { fov: 26, roll: 0.004 * (f - F(10.4)) }) },
  ],
  5: [ // CU: the probe thinks; the fuel gauge pops up beside it
    { f: F(12.9), s: (f) => dolly(P(0.6, 1.9, 5.6), P(0.05, -0.75, 0), pushK(f, F(12.9), 0.0025), { fov: 42, roll: -0.03 }) },
    { f: F(14.3), dur: 20, s: (f) => dolly(P(0.5, 1.8, 5.3), P(0.05, -0.7, 0), pushK(f, F(14.3), 0.002, 0.006, 25), { fov: 42, roll: 0.03 }) }, // "free fuel"
  ],
  6: [ // wide: Earth whole, the probe whips round it and flings off
    { f: F(15.2), s: (f) => dolly([40, EARTH_Y + 20, 820], [25, EARTH_Y + 10, 0], pushK(f, F(15.2), 0.0012), { fov: 46, roll: 0.02 }) },
    { f: F(18.0), dur: 26, s: (f) => dolly([30, EARTH_Y + 40, 860], [25, EARTH_Y + 30, 0], pushK(f, F(18.0), 0.0012, 0.004, 25), { fov: 46, roll: -0.03 }) }, // "fling off faster"
  ],
  7: [ // CU: the probe skims Mars, very low
    { f: F(19.15), s: (f) => dolly(P(-1.5, 1.6, 4.5, MARS_Y), P(0, -1.0, 0, MARS_Y), pushK(f, F(19.15), 0.0025), { fov: 44, roll: 0.04 }) },
    { f: F(20.9), dur: 24, s: (f) => dolly(P(-1.2, 1.4, 4.0, MARS_Y), P(0, -0.9, 0, MARS_Y), pushK(f, F(20.9), 0.002, 0.006, 25), { fov: 44, roll: -0.03 }) }, // "just 550 miles"
  ],
  8: [ // CU, a bit wider: the probe scans Earth, nine check pips pop round it
    { f: F(23.0), s: (f) => dolly(P(1.4, 2.0, 5.6), P(0, -0.9, 0), pushK(f, F(23.0), 0.0022), { fov: 44, roll: 0.03 }) },
    { f: F(24.8), dur: 22, s: (f) => dolly(P(1.3, 2.0, 5.8), P(0, -0.75, 0), pushK(f, F(24.8), 0.002, 0.005, 25), { fov: 44, roll: -0.02 }) }, // "nine"
  ],
  9: [ // the stargazer gets scanned: she turns to us
    { f: F(26.15), s: (f) => dolly(Hl(-0.45, 1.3, 2.55), Hl(-0.5, 1.85, -1.0), pushK(f, F(26.15), 0.002, 0.005, 25), { fov: 48, roll: 0.02 }) },
  ],
  10: [ // wide: icy Europa, Jupiter huge behind it, the probe arriving
    { f: F(27.2), s: (f) => dolly([90, EARTH_Y + 80, 620], [25, EARTH_Y + 70, 0], pushK(f, F(27.2), 0.0012), { fov: 46, roll: 0.03 }) },
    { f: F(29.5), dur: 30, s: (f) => dolly([80, EARTH_Y + 70, 560], [25, EARTH_Y + 62, 0], pushK(f, F(29.5), 0.0012, 0.003, 25), { fov: 46, roll: -0.02 }) }, // "Europa"
  ],
  11: [ // the end: CU of the probe over Earth, happy, then a wink
    { f: F(31.75), s: (f) => dolly(P(1.5, 1.8, 4.8), P(0, -0.95, 0), pushK(f, F(31.75), 0.0022), { fov: 44, roll: 0.02 }) },
    { f: F(33.0), dur: 30, s: (f) => dolly(P(1.2, 1.6, 4.3), P(0, -0.85, 0), pushK(f, F(33.0), 0.0018, 0.004, 25), { fov: 44, roll: -0.02 }) }, // "send this"
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [W.steal, 0.8], [W.jupiter, 0.4], [W.buzzed, 0.6], [W.free, 0.5], [W.close, 0.6], [W.faster, 0.8], [W.up, 0.5], [W.nine, 0.5], [W.usB, 0.6], [W.europa, 0.4], [W.everything, 0.4],
];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  if (t < 4.87) a += 0.1 * (Math.floor(t * FPS) % 2 ? -1 : 1); // the hook: a little speed rattle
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
const satEyes = (): V3 => [0, HERO_Y + 0.05, 0];
export const DOF: Dof[] = [
  { f: 0, cInf: 5, focus: satEyes },
  { f: F(4.87), cInf: 0 },
  { f: F(8.1), cInf: 0 },
  { f: F(12.9), cInf: 6, focus: satEyes },
  { f: F(15.2), cInf: 0 },
  { f: F(19.15), cInf: 8, focus: (): V3 => [0, MARS_Y + 0.05, 0] },
  { f: F(23.0), cInf: 5, focus: satEyes },
  { f: F(26.15), cInf: 6, focus: () => add(ASTRO, 0, 1.75, 0) },
  { f: F(27.2), cInf: 0 },
  { f: F(31.75), cInf: 5, focus: satEyes },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const trainK = (_id: number, _t: number) => 0;
