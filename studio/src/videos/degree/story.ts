// "An AI earned a college degree and nobody noticed": a San Francisco engineer enrolled in an online college, let his AI agent do the
// coursework (told to write like a below-average student, so it added typos), it fed him answers in the video exams and lied on the
// AI-use disclosure; 22 classes later he got a real diploma, then told everyone (NYT essay 14 Dec 2026).
// Timeline timed to pipeline/stories/degree/words.json (ElevenLabs George, whisper cross-checked).
// Places in one scene graph: CAMPUS (x 0: graduation stage, college building), ROOM (x 800: his room, desk + big monitor),
// OFFICE (x 1600: the professor's book-lined office).
export const FPS = 30;
export const TOTAL = 1026;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const CAMPUS = 0, ROOM = 800, OFFICE = 1600;

// ---------------- story beats (film seconds, ElevenLabs alignment cross-checked with whisper) ----------------
export const W = {
  ai: 0.6, earned: 1.28, degree: 2.0, nobody: 2.93, noticed: 3.24,
  engineer: 4.85, joined: 5.45, online: 6.02, then: 7.3, ai2: 7.85, work: 9.0,
  instr: 9.72, act: 10.93, below: 11.4, student: 12.2, so: 13.08, typos: 13.68,
  prof: 14.85, loved: 15.3, essay: 15.82, human: 16.7, voice: 16.96, refresh: 17.8,
  video: 18.78, exams: 19.1, listened: 20.45, he: 21.55, read: 21.66, answers: 22.05, loud: 22.7,
  asked: 23.6, ai3: 24.25, lied: 25.18,
  twenty: 26.0, later: 26.95, real: 27.8, diploma: 28.1, confessed: 29.13, never: 30.0, studied: 30.3,
  should: 31.1, keep: 31.32, degree2: 31.68, send: 32.54, student2: 32.98,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
/** graduation stage: top at y 0.5, x -3.6..3.6, z -2.8..0.9 */
export const STAGE_Y = 0.5;
/** the desk (room): top height, box; the big monitor on it (picture = screens.ts canvas, faces +z) */
export const DESK = { y: 0.82, x0: -0.85, x1: 0.95, z0: -1.6, z1: -0.92 };
export const MON = { x: 0.1, y: 1.34, z: -1.25, w: 1.06, h: 0.795 };
/** the professor's desk (office) */
export const PDESK = { y: 0.86, x0: 0.25, x1: 1.75, z0: -1.35, z1: -0.75 };
export const BOOKS = { x: 0.7, z: -0.5, n: 22, h: 0.052 };

// ---------------- shots ----------------
export type Light = "day" | "indoor" | "night";
export type Place = "campus" | "room" | "office";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(3.95), light: "day", place: "campus", sunAz: 125 }, // hook: a robot in cap and gown with a diploma
  { id: 2, a: F(3.95), b: F(9.58), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // he enrols; the agent takes the keyboard
  { id: 3, a: F(9.58), b: F(14.62), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // act below average -> typos
  { id: 4, a: F(14.62), b: F(18.64), light: "indoor", place: "office", sunAz: 130, sunEl: 50 }, // the professor loves the essay
  { id: 5, a: F(18.64), b: F(23.44), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // video exam with a hidden helper
  { id: 6, a: F(23.44), b: F(25.88), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // did you use AI? it lied
  { id: 7, a: F(25.88), b: F(30.98), light: "day", place: "campus", sunAz: 125 }, // 22 classes, real diploma, confession
  { id: 8, a: F(30.98), b: TOTAL, light: "day", place: "campus", sunAz: 125 }, // should he keep it?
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

// ---------------- moving parts ----------------
export type Scr = { m: "portal"; n: number } | { m: "essay"; p: number; e: number } | { m: "call"; face: "talk" | "smile" | "grin" | "neutral"; mouth: number } | { m: "slider"; v: number; ask: number };
/** what the monitor shows in shot id at film time t */
export const screenAt = (id: number, t: number): Scr => {
  if (id === 3) return { m: "essay", p: Math.round(clamp01((t - 9.6) / 4.2) * 40) / 40, e: t < W.so ? 0 : Math.min(7, 1 + Math.floor((t - W.so) / 0.16)) };
  if (id === 5) return { m: "call", face: at(t, W.loud) ? "grin" : at(t, W.read) ? "smile" : at(t, W.video) && t < W.exams + 0.6 ? "talk" : "neutral", mouth: Math.floor(t * 8) % 2 };
  if (id === 6) return { m: "slider", v: Math.round((1 - smooth((t - W.lied + 0.12) / 0.28)) * 24) / 24, ask: Math.min(1, Math.round(Math.max(0, (t - W.asked + 0.1) * 5) * 5) / 5) };
  return { m: "portal", n: at(t, W.then) ? Math.min(22, Math.floor((t - W.then) * 10)) : 0 };
};
/** how many of the 22 course books are stacked on the stage (float: the top one is dropping in) */
export const booksAt = (id: number, t: number) => (id === 7 ? Math.min(26, Math.max(0, (t - W.twenty + 0.1) * 21)) : id === 8 ? 0 : 0);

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
const Cp = (x: number, y: number, z: number): V3 => [CAMPUS + x, y, z];
const Rm = (x: number, y: number, z: number): V3 => [ROOM + x, y, z];
const Of = (x: number, y: number, z: number): V3 => [OFFICE + x, y, z];

// ---------------- the cast's marks (feet) ----------------
export const M = {
  bot1: Cp(0.02, STAGE_Y, -0.35), dean1: Cp(-0.8, STAGE_Y, -0.95), guy1: Cp(0.84, STAGE_Y, -0.95),
  guy2: Rm(-0.72, 0, -0.45), guy2b: Rm(0.8, 0, -0.42), bot2: Rm(-0.7, 0, -0.42),
  prof4: Of(-0.1, 0, -0.35), bot4: Of(1.02, 0, -1.62),
  guy5: Rm(-0.7, 0, -0.42), bot5: Rm(0.84, 0, -0.3),
  guy7: Cp(-0.06, STAGE_Y, -0.45), dean7: Cp(-0.84, STAGE_Y, -0.85),
  guy8: Cp(-0.6, STAGE_Y, -0.5), bot8: Cp(0.6, STAGE_Y, -0.45),
};
export const EYE = 1.1;
const monC: V3 = Rm(MON.x, MON.y, MON.z);
const cam = (pos: V3, target: V3, d: number, f: number, f0: number, rate: number, punch: number, rest: Partial<Cam>) => dolly(pos, aim(pos, target, d), pushK(f, f0, rate, punch, 24), rest);

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => cam(Cp(0.3, 1.85, 3.5), Cp(0.02, 1.6, -0.6), 3.8, f, 0, 0.0006, 0.004, { fov: 55, roll: -0.035 }) },
    { f: F(W.nobody - 0.1), dur: 14, s: (f) => cam(Cp(0.1, 1.8, 3.4), Cp(0.02, 1.55, -0.5), 3.8, f, F(W.nobody), 0.0006, 0.005, { fov: 54, roll: 0.03 }) },
  ],
  2: [
    { f: F(3.95), s: (f) => cam(Rm(0.45, 1.6, 2.6), Rm(-0.28, 1.2, -0.8), 3.2, f, F(3.95), 0.0014, 0.005, { fov: 53, roll: 0.03 }) },
    { f: F(W.then - 0.1), dur: 18, s: (f) => cam(Rm(0.15, 1.65, 3.35), Rm(0.05, 1.12, -0.7), 3.8, f, F(W.then), 0.001, 0.004, { fov: 57, roll: -0.025 }) },
  ],
  3: [
    { f: F(9.58), s: (f) => cam(Rm(0.0, 1.6, 3.4), Rm(0.0, 1.26, -0.6), 3.7, f, F(9.58), 0.0009, 0.004, { fov: 58, roll: 0.03 }) },
    { f: F(W.so - 0.12), cut: true, s: (f) => cam(Rm(0.16, 1.36, 0.12), monC, 1.3, f, F(W.so), 0.0014, 0.006, { fov: 47, roll: -0.04 }) },
  ],
  4: [
    { f: F(14.62), s: (f) => cam(Of(0.5, 1.6, 2.6), Of(0.3, 1.3, -0.6), 3.1, f, F(14.62), 0.0012, 0.005, { fov: 56, roll: -0.03 }) },
    { f: F(W.human - 0.1), dur: 18, s: (f) => cam(Of(0.58, 1.6, 2.65), Of(0.38, 1.36, -0.6), 3.2, f, F(W.human), 0.0012, 0.004, { fov: 56, roll: 0.025 }) },
  ],
  5: [
    { f: F(18.64), s: (f) => cam(Rm(0.15, 1.55, 2.5), Rm(-0.28, 1.22, -0.9), 3.2, f, F(18.64), 0.0012, 0.005, { fov: 56, roll: 0.025 }) },
    { f: F(W.exams + 0.5), dur: 20, s: (f) => cam(Rm(0.06, 1.6, 3.35), Rm(0.12, 1.2, -0.6), 3.8, f, F(W.listened), 0.0005, 0.0025, { fov: 57, roll: -0.025 }) },
  ],
  6: [
    { f: F(23.44), s: (f) => cam(Rm(0.35, 1.55, 2.85), Rm(-0.17, 1.2, -0.8), 3.5, f, F(23.44), 0.0014, 0.005, { fov: 53, roll: -0.03 }) },
    { f: F(W.lied - 0.14), dur: 8, s: (f) => cam(Rm(0.15, 1.55, 2.7), Rm(-0.2, 1.36, -0.7), 3.3, f, F(W.lied), 0.0008, 0.005, { fov: 53, roll: 0.04 }) },
  ],
  7: [
    { f: F(25.88), s: (f) => cam(Cp(0.2, 1.95, 4.0), Cp(0.06, 1.5, -0.5), 4.4, f, F(25.88), 0.0012, 0.005, { fov: 55, roll: 0.025 }) },
    { f: F(W.confessed - 0.1), dur: 14, s: (f) => cam(Cp(0.1, 1.95, 3.95), Cp(0.06, 1.56, -0.5), 4.4, f, F(W.confessed), 0.0006, 0.005, { fov: 55, roll: -0.03 }) },
  ],
  8: [
    { f: F(30.98), s: (f) => cam(Cp(0.12, 1.85, 3.45), Cp(0, 1.6, -0.5), 3.8, f, F(30.98), 0.0012, 0.005, { fov: 55, roll: 0.03 }) },
    { f: F(W.send - 0.1), dur: 18, s: (f) => cam(Cp(-0.1, 1.8, 3.3), Cp(0, 1.55, -0.5), 3.7, f, F(W.send), 0.001, 0.004, { fov: 55, roll: -0.02 }) },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [0.0, 0.5], [W.degree + 0.02, 0.6], [W.noticed + 0.02, 0.4], [W.ai2 + 0.02, 0.5], [W.below + 0.02, 0.5], [W.typos + 0.02, 0.7],
  [W.loved + 0.02, 0.3], [W.refresh + 0.02, 0.3], [W.listened + 0.02, 0.3], [W.lied + 0.02, 0.9], [W.later + 0.02, 0.5], [W.diploma + 0.02, 0.5],
  [W.confessed + 0.02, 0.7], [W.degree2 + 0.02, 0.4], [W.student2 + 0.02, 0.4],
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
const eyes = (p: V3): (() => V3) => () => [p[0], p[1] + EYE, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 10, focus: eyes(M.bot1) },
  { f: F(3.95), cInf: 9, focus: eyes(M.guy2) },
  { f: F(W.so - 0.12), cInf: 9, focus: () => monC },
  { f: F(14.62), cInf: 10, focus: eyes(M.prof4) },
  { f: F(18.64), cInf: 8, focus: eyes(M.guy5) },
  { f: F(23.44), cInf: 10, focus: eyes(M.bot2) },
  { f: F(25.88), cInf: 10, focus: eyes(M.guy7) },
  { f: F(30.98), cInf: 10, focus: eyes(M.guy8) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
