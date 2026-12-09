// "Please find Planet Nine" (Dec 2026: a PhD student asks an AI to find Planet Nine; in under five hours it finds a likely
// dwarf planet in old public telescope images; Subaru archive images had it right where predicted; ~700-900 km wide):
// timeline timed to ~/day/planet/voice/words.json (ElevenLabs George, 34.1 s).
// Places in one scene graph: SPACE at the origin (the dwarf planet, radius DP_R, at 0,0,0, a tiny Sun far off), the
// SUMMIT at night (x + 3000: a volcano-top observatory dome above a sea of clouds) and the LAB (x - 1100: the old
// mission-control room as the student's lab: one desk, the student, the big live wall screen with the AI on it).
// Camera grammar from the bridge short: smootherstep glides 18-40 f, hard cuts on big jumps, every hold creeps in,
// impact kicks flip sign and decay over 7 f.
export const FPS = 30;
export const TOTAL = 1035;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const CTRL = -1100, HILL = 3000;
/** the dwarf planet (cartoon scale) */
export const DP_R = 2.0;
export const DP_C: V3 = [0, 0, 0];

// ---------------- story beats (film seconds, from words.json) ----------------
export const W = {
  student: 0.415, asked: 0.902, find: 2.035, planet: 2.412, nine: 2.851, five: 3.341, hours: 3.861, later: 4.141, found: 5.075, something: 5.382,
  not: 6.631, nine2: 7.547, probably: 8.118, dwarf: 8.786, planet2: 9.176, hiding: 9.816, old: 10.299, photos: 10.959,
  built: 12.352, tool: 13.115, stacking: 13.872, faint: 14.352, pictures: 14.681, till: 15.243, tiny: 15.915, dot: 16.399, crept: 16.779, across: 17.225, stars: 17.672,
  telescope: 18.447, hawaii: 19.111, had: 19.651, right: 20.044, where: 20.338, ai3: 20.684, said: 21.031,
  about: 21.543, eight: 21.903, hundred: 22.143, km: 22.474, wide: 23.079,
  his: 24.01, instructions: 24.335, use: 24.887, under: 25.6, hundred2: 25.987, gigabytes: 26.327, and: 27.127, remember: 27.41,
  other: 28.283, people: 28.462, share: 28.803, server: 29.353,
  would: 30.29, hunt: 31.182, planets: 31.594, send: 31.816, nerd: 33.384,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- the summit ----------------
export const ASTRO: V3 = [HILL - 0.55, 0, 0.2];
export const SCOPE: V3 = [HILL + 0.5, 0, -0.1];
export const SCOPE_ALT = 0.62, SCOPE_AZ = -0.5;
/** the observatory dome (centre of its base) and the direction its telescope points (up and toward +z, the cameras) */
export const DOME: V3 = [HILL + 1.6, 0, -6.5];
export const DOME_R = 2.6;
export const AIM: V3 = (() => { const a = 0.95, az = 0.32; return [Math.sin(az) * Math.cos(a), Math.sin(a), Math.cos(az) * Math.cos(a)]; })();
/** the sky point the telescope looks at (shot 7: the eyepiece view) */
export const TARGET: V3 = [DOME[0] + AIM[0] * 300, 3.6 + AIM[1] * 300, DOME[2] + AIM[2] * 300];

// ---------------- the lab ----------------
export const REG: V3 = [CTRL, 0, -1.3]; // the student (seated at the middle seat)
export type Screen = "found" | "search" | "photos" | "stack" | "rules" | "end";
export const screenAt = (id: number): Screen =>
  id === 1 ? "found" : id === 2 ? "search" : id === 4 ? "photos" : id === 5 ? "stack" : id === 9 ? "rules" : "end";

// ---------------- shots ----------------
export type Light = "day" | "golden" | "indoor" | "space" | "night";
export type Place = "space" | "hill" | "ctrl";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(3.3), light: "indoor", place: "ctrl" }, // hook: the dot circled on the wall screen, the student jumps
  { id: 2, a: F(3.3), b: F(6.5), light: "indoor", place: "ctrl" }, // insert: the AI searches, the clock spins, a ping
  { id: 3, a: F(6.5), b: F(9.7), light: "space", place: "space", sunAz: 120, sunEl: 20 }, // not Planet Nine: the dwarf planet
  { id: 4, a: F(9.7), b: F(13.0), light: "indoor", place: "ctrl" }, // old space photos, the AI builds a tool
  { id: 5, a: F(13.0), b: F(18.2), light: "indoor", place: "ctrl" }, // insert: stacking pictures, the dot creeps
  { id: 6, a: F(18.2), b: F(19.6), light: "night", place: "hill" }, // the summit dome under the stars
  { id: 7, a: F(19.6), b: F(21.4), light: "night", place: "hill" }, // eyepiece: right where the AI said
  { id: 8, a: F(21.4), b: F(23.9), light: "space", place: "space", sunAz: 110, sunEl: 25 }, // about 800 km wide
  { id: 9, a: F(23.9), b: F(30.1), light: "indoor", place: "ctrl" }, // deadpan: the instructions
  { id: 10, a: F(30.1), b: TOTAL, light: "indoor", place: "ctrl" }, // would you let AI hunt for planets?
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(3.3);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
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
const Ct = (x: number, y: number, z: number): V3 => [CTRL + x, y, z];
const Hl = (x: number, y: number, z: number): V3 => [HILL + x, y, z];
const add = (a: V3, x: number, y: number, z: number): V3 => [a[0] + x, a[1] + y, a[2] + z];
const SCR_Y = 2.35, SCR_Z = -3.89;

const CAMS: Record<number, Key[]> = {
  1: [ // the student under the wall screen (circled dot above him), pushing in on the jump
    { f: 0, s: (f) => dolly(Ct(0.1, 1.85, 2.5), Ct(0, 1.75, -3.9), pushK(f, 0, 0.002, 0.007, 20), { fov: 50, roll: 0.03 }) },
    { f: F(2.0), dur: 26, s: (f) => dolly(Ct(-0.05, 1.85, 2.2), Ct(0, 1.8, -3.9), pushK(f, F(2.0), 0.002), { fov: 49, roll: -0.025 }) },
  ],
  2: [ // insert on the wall screen (portrait sees its central band)
    { f: F(3.3), s: (f) => dolly(Ct(0.05, SCR_Y, SCR_Z + 2.45), Ct(0, SCR_Y, SCR_Z), pushK(f, F(3.3), 0.0018, 0.005, 25), { fov: 52, roll: 0.02 }) },
    { f: F(5.0), dur: 18, s: (f) => dolly(Ct(0.0, SCR_Y - 0.05, SCR_Z + 2.3), Ct(0, SCR_Y - 0.05, SCR_Z), pushK(f, F(5.0), 0.0018, 0.006, 20), { fov: 52, roll: -0.02 }) }, // "found"
  ],
  3: [ // space: the dream of Planet Nine pops, behind it the little dwarf planet
    { f: F(6.5), s: (f) => dolly([1.2, 0.9, 16.5], [0, 0.1, 0], pushK(f, F(6.5), 0.0016), { fov: 42, roll: 0.03 }) },
    { f: F(8.0), dur: 34, s: (f) => dolly([-0.9, 0.7, 15.0], [0, 0.0, 0], pushK(f, F(8.0), 0.0016, 0.004, 25), { fov: 42, roll: -0.03 }) }, // "probably a dwarf planet"
  ],
  4: [ // MS: the student leans in under the wall of old photos
    { f: F(9.7), s: (f) => dolly(Ct(0.55, 1.95, 2.6), Ct(0.0, 1.85, -3.9), pushK(f, F(9.7), 0.0016), { fov: 50, roll: -0.025 }) },
    { f: F(12.25), dur: 24, s: (f) => dolly(Ct(0.4, 1.9, 2.3), Ct(0.0, 1.85, -3.9), pushK(f, F(12.25), 0.0015, 0.005, 22), { fov: 50, roll: 0.025 }) }, // "built"
  ],
  5: [ // insert: frames stacking, the dot creeping
    { f: F(13.0), s: (f) => dolly(Ct(-0.05, SCR_Y, SCR_Z + 2.45), Ct(0, SCR_Y, SCR_Z), pushK(f, F(13.0), 0.0012), { fov: 52, roll: -0.02 }) },
    { f: F(16.6), dur: 30, s: (f) => dolly(Ct(0.03, SCR_Y + 0.05, SCR_Z + 2.15), Ct(0, SCR_Y + 0.02, SCR_Z), pushK(f, F(16.6), 0.0012, 0.004, 22), { fov: 52, roll: 0.02 }) }, // "crept"
  ],
  6: [ // the summit: the dome low against the stars, the sea of clouds below
    { f: F(18.2), s: (f) => dolly(Hl(-2.5, 3.6, 9.5), add(DOME, 0.4, 1.4, 0), pushK(f, F(18.2), 0.0028), { fov: 58, roll: 0.03 }) },
  ],
  7: [ // the eyepiece view: the dot slides into the cross-hairs (the black ring sits in front of the lens, stage fx)
    { f: F(19.6), s: (f) => dolly(add(DOME, AIM[0] * 2, 3.6 + AIM[1] * 2, AIM[2] * 2), TARGET, 1, { fov: 24, roll: 0.003 * (f - F(19.6)) }) },
  ],
  8: [ // space: the dwarf planet whole, the span bracket under it
    { f: F(21.4), s: (f) => dolly([-1.6, 1.2, 13.5], [0, -0.3, 0], pushK(f, F(21.4), 0.0018, 0.004, 25), { fov: 44, roll: 0.03 }) },
  ],
  9: [ // the student, deadpan, under the screen with the nervous AI
    { f: F(23.9), s: (f) => dolly(Ct(-0.35, 1.9, 2.6), Ct(0, 1.8, -3.9), pushK(f, F(23.9), 0.0012), { fov: 50, roll: 0.02 }) },
    { f: F(27.3), dur: 30, s: (f) => dolly(Ct(-0.15, 1.85, 2.2), Ct(0, 1.8, -3.9), pushK(f, F(27.3), 0.001, 0.004, 22), { fov: 50, roll: -0.025 }) }, // "remember"
  ],
  10: [ // the end: he turns to us under the dwarf planet on the screen
    { f: F(30.1), s: (f) => dolly(Ct(0.35, 1.8, 2.4), Ct(0.05, 1.75, -3.9), pushK(f, F(30.1), 0.0012), { fov: 50, roll: -0.02 }) },
    { f: F(31.7), dur: 30, s: (f) => dolly(Ct(0.2, 1.75, 2.1), Ct(0.05, 1.75, -3.9), pushK(f, F(31.7), 0.0012, 0.004, 25), { fov: 50, roll: 0.02 }) }, // "send this"
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [0.05, 0.8], [W.found, 0.6], [W.not, 0.5], [W.built, 0.4], [W.stars, 0.5], [W.said, 0.6], [W.eight, 0.4], [W.other, 0.4],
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
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const stuEyes = (): V3 => add(REG, 0, 1.25, 0);
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: F(3.3), cInf: 0 },
  { f: F(6.5), cInf: 0 },
  { f: F(9.7), cInf: 0 },
  { f: F(13.0), cInf: 0 },
  { f: F(18.2), cInf: 0 },
  { f: F(21.4), cInf: 0 },
  { f: F(23.9), cInf: 0 },
  { f: F(30.1), cInf: 0 },
];
void stuEyes;
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
