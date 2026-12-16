// "A video call with no camera on you: AI guesses your face": smart glasses start making hologram calls (rollout 15-16 Dec 2026). You scan
// yourself once; after that the hologram is driven only by your voice, in the clothes and background of scan day; the other person
// gets a notice. Timeline timed to pipeline/stories/holo/words.json (ElevenLabs George, whisper cross-checked).
// Places in one scene graph: ROOM (x 800: his living room with the giant phone = what the other person sees), OFFICE (x 1600: the boss).
import type { Expr } from "./toon";
export const FPS = 30;
export const TOTAL = 1056;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const ROOM = 800, OFFICE = 1600;

// ---------------- story beats (film seconds, ElevenLabs alignment cross-checked with whisper) ----------------
export const W = {
  live: 0.95, video: 1.25, nobody: 2.42, filming: 2.97, face: 4.02, ai: 4.78, guess: 5.14,
  week: 6.0, glasses: 6.9, holo: 8.16, calls: 8.7,
  scan: 9.57, once: 10.3, turn: 10.9, head: 11.4, smile: 12.14, answer: 12.72, quest: 13.1,
  after: 14.1, no: 14.96, camera: 15.2, face2: 16.05, ai2: 16.85, hears: 17.35, voice: 17.87, guesses: 18.75, expr: 19.25,
  so: 20.22, roll: 20.62, eyes: 21.07, it: 21.78, none: 22.1, idea: 22.33,
  outfit: 23.4, frozen: 24.05, day: 25.0, same: 25.7, until: 26.6, rescan: 27.12,
  boss: 28.13, notice: 29.0, though: 29.35, nice: 29.95, tryy: 30.2,
  would: 30.93, send: 31.07, holo2: 31.5, send2: 32.45, someone: 32.96, hates: 33.5, calls2: 34.2,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
/** the giant phone (world.ts group; picture = screens.ts canvas): picture size, and where it stands per place */
export const PH = { w: 0.84, h: 1.4 };
export type PhonePose = { x: number; y: number; z: number; ry: number; s: number; desk: boolean };
export const phoneAt = (id: number): PhonePose =>
  id === 7 ? { x: OFFICE + 0.52, y: 1.55, z: -0.95, ry: -0.06, s: 0.86, desk: true }
  : id === 4 ? { x: ROOM + 0.64, y: 1.2, z: -0.75, ry: -0.16, s: 0.88, desk: false }
  : { x: ROOM + 0.53, y: 1.22, z: -0.75, ry: -0.14, s: 1, desk: false };
/** the boss's desk (office) */
export const PDESK = { y: 0.86, x0: -0.15, x1: 1.75, z0: -1.35, z1: -0.7 };

// ---------------- shots ----------------
export type Light = "day" | "indoor" | "night";
export type Place = "room" | "office";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
const rm = { light: "indoor" as Light, place: "room" as Place, sunAz: 140, sunEl: 55 };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(5.78), ...rm }, // hook: bathrobe + cereal here, a polished suit on the call
  { id: 2, a: F(5.78), b: F(9.36), ...rm }, // the glasses project a hologram
  { id: 3, a: F(9.36), b: F(13.92), ...rm }, // the one-time scan
  { id: 4, a: F(13.92), b: F(20.06), ...rm }, // no camera; the AI listens and picks a face card
  { id: 5, a: F(20.06), b: F(23.06), ...rm }, // the eye roll it can't see
  { id: 6, a: F(23.06), b: F(27.88), ...rm }, // outfit parade, frozen hologram, rescan
  { id: 7, a: F(27.88), b: F(30.8), light: "indoor", place: "office", sunAz: 130, sunEl: 50 }, // the boss gets the notice
  { id: 8, a: F(30.8), b: TOTAL, ...rm }, // would you send yours?
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(5.78);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- what the giant phone shows ----------------
export type Scr = { m: "call"; expr: Expr; blink: number; tilt: number; look?: number; robe?: boolean; notice: number; flash: number; wave?: number }
  | { m: "scan"; expr: Expr; blink: number; facing: -1 | 0 | 1; line: number; prog: number; flash: number; robe?: boolean };
const r2 = (v: number, n = 20) => Math.round(v * n) / n;
const fl = (t: number, t0: number, d = 0.3) => (t < t0 ? 0 : r2(Math.max(0, 1 - (t - t0) / d), 10));
/** the AI's current guess (index into hfx FACES: smile, shock, laugh, sad, grin) */
export const guessAt = (t: number) => (t < W.guesses - 0.07 ? 0 : 1 + (Math.floor((t - W.guesses + 0.07) / 0.3) % 3));
const FACES: Expr[] = ["smile", "shock", "laugh", "sad", "grin"];
/** which outfit he wears in shot 6: 0 pyjama, 1 swim ring, 2 ski jacket, 3 robe */
export const OUTFIT_T = [W.outfit, W.frozen, W.day - 0.1, W.same];
/** he pops from the bathrobe into his best suit for the scan */
export const DRESS_T = 9.86;
export const screenAt = (id: number, t: number): Scr => {
  const blink = (t + 1.1) % 2.3 < 0.1 ? 1 : 0, flap: Expr = Math.floor(t * 7) % 2 ? "talk" : "smile", tilt = Math.round(3 * Math.sin(t * 2.1));
  const call = (expr: Expr, x: Partial<Extract<Scr, { m: "call" }>> = {}): Scr => ({ m: "call", expr, blink, tilt, notice: 0, flash: 0, ...x });
  if (id === 1) return at(t, W.ai) ? call(FACES[1 + (Math.floor((t - W.ai) / 0.22) % 4)], { tilt: 0 }) : call(flap, { wave: t < W.nobody ? r2(Math.sin(t * 9), 8) : undefined });
  if (id === 3) { const sm = at(t, W.smile), q = at(t, W.answer);
    return { m: "scan", robe: !at(t, DRESS_T), expr: q ? flap : sm ? "grin" : "smile", blink: sm ? 0 : blink, facing: sm ? 0 : at(t, W.head) ? 1 : at(t, W.turn) ? -1 : 0, line: r2(0.5 + 0.5 * Math.sin(t * 4), 30), prog: r2(clamp01((t - W.scan) / (W.quest + 0.35 - W.scan)), 40), flash: fl(t, W.smile + 0.04) }; }
  if (id === 4) return at(t, W.guesses) ? call(FACES[guessAt(t)], { tilt: 0 }) : call(flap);
  if (id === 5) return call(at(t, W.it) ? "grin" : "smile", { tilt: Math.round(5 * Math.sin(t * 3)) });
  if (id === 6) return at(t, W.rescan) ? call("shock", { robe: true, flash: fl(t, W.rescan - 2 / FPS - 0.001), tilt: 0, blink: 0 }) : call(flap);
  if (id === 7) return call(at(t, W.nice) ? "grin" : flap, { notice: r2(smooth((t - W.notice + 0.14) / 0.28)) });
  return call(at(t, W.send2) ? "grin" : flap, { wave: r2(Math.sin(t * 8), 8) });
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
/** look point d metres from pos toward target (pushK creeps along pos->look: keep it near) */
export const aim = (pos: V3, target: V3, d = 6): V3 => {
  const v = [target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]], n = Math.hypot(...v) || 1;
  return [pos[0] + (v[0] / n) * d, pos[1] + (v[1] / n) * d, pos[2] + (v[2] / n) * d];
};
const Rm = (x: number, y: number, z: number): V3 => [ROOM + x, y, z];
const Of = (x: number, y: number, z: number): V3 => [OFFICE + x, y, z];

// ---------------- the cast's marks (feet) ----------------
export const M = {
  guy1: Rm(-0.42, 0, -0.45), guy2: Rm(-0.2, 0, -0.5), guy4: Rm(-0.66, 0, -0.45), bot4: Rm(0.0, 0, -0.3),
  guy5: Rm(-0.4, 0, -0.4), bot5: Rm(0.04, 0, 0.22), boss: Of(-0.42, 0, -0.4), guy8: Rm(-0.5, 0, -0.45), bot8: Rm(0.0, 0, 0.45),
};
export const EYE = 1.3;
const cam = (pos: V3, target: V3, d: number, f: number, f0: number, rate: number, punch: number, rest: Partial<Cam>) => dolly(pos, aim(pos, target, d), pushK(f, f0, rate, punch, 24), rest);

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => cam(Rm(0.1, 1.6, 2.5), Rm(0.13, 1.34, -0.6), 3.1, f, 0, 0.0004, 0.003, { fov: 54, roll: -0.03 }) },
    { f: F(W.face - 0.15), dur: 18, s: (f) => cam(Rm(0.16, 1.6, 2.7), Rm(0.15, 1.34, -0.6), 3.3, f, F(W.face), 0.0006, 0.004, { fov: 53, roll: 0.025 }) },
  ],
  2: [
    { f: F(5.78), s: (f) => cam(Rm(-0.15, 1.45, 1.8), Rm(-0.16, 1.1, -0.5), 2.3, f, F(5.78), 0.0012, 0.005, { fov: 50, roll: 0.03 }) },
    { f: F(W.holo - 0.2), dur: 18, s: (f) => cam(Rm(0.08, 1.5, 2.2), Rm(0.04, 1.14, -0.5), 2.7, f, F(W.holo), 0.0004, 0.005, { fov: 52, roll: -0.03 }) },
  ],
  3: [
    { f: F(9.36), s: (f) => cam(Rm(0.0, 1.6, 2.65), Rm(0.12, 1.16, -0.6), 3.2, f, F(9.36), 0.0007, 0.004, { fov: 54, roll: 0.03 }) },
    { f: F(W.turn - 0.1), dur: 16, s: (f) => cam(Rm(0.16, 1.5, 2.75), Rm(0.12, 1.2, -0.6), 3.3, f, F(W.smile), 0.0004, 0.004, { fov: 54, roll: -0.025 }) },
  ],
  4: [
    { f: F(13.92), s: (f) => cam(Rm(-0.36, 1.6, 2.1), Rm(-0.46, 1.24, -0.5), 2.6, f, F(13.92), 0.0012, 0.005, { fov: 50, roll: -0.03 }) },
    { f: F(W.ai2 - 0.2), dur: 18, s: (f) => cam(Rm(0.03, 1.65, 2.95), Rm(0.04, 1.2, -0.5), 3.5, f, F(W.guesses), 0.0005, 0.003, { fov: 56, roll: 0.025 }) },
  ],
  5: [
    { f: F(20.06), s: (f) => cam(Rm(0.06, 1.5, 2.55), Rm(0.14, 1.2, -0.6), 3.1, f, F(20.06), 0.0007, 0.005, { fov: 56, roll: 0.035 }) },
    { f: F(W.it - 0.12), dur: 14, s: (f) => cam(Rm(0.1, 1.6, 2.7), Rm(0.12, 1.14, -0.6), 3.2, f, F(W.it), 0.0006, 0.003, { fov: 54, roll: -0.025 }) },
  ],
  6: [
    { f: F(23.06), s: (f) => cam(Rm(0.05, 1.6, 2.85), Rm(0.13, 1.08, -0.6), 3.4, f, F(23.06), 0.0005, 0.002, { fov: 54, roll: 0.025 }) },
    { f: F(W.same - 0.1), dur: 20, s: (f) => cam(Rm(0.2, 1.55, 2.55), Rm(0.15, 1.2, -0.6), 3.1, f, F(W.same), 0.0005, 0.003, { fov: 54, roll: -0.03 }) },
  ],
  7: [
    { f: F(27.88), s: (f) => cam(Of(0.08, 1.65, 2.65), Of(0.1, 1.24, -0.6), 3.2, f, F(27.88), 0.0009, 0.004, { fov: 54, roll: -0.03 }) },
    { f: F(W.nice - 0.12), dur: 10, s: (f) => cam(Of(0.02, 1.55, 2.6), Of(0.05, 1.26, -0.5), 3.2, f, F(W.nice), 0.0006, 0.005, { fov: 53, roll: 0.03 }) },
  ],
  8: [
    { f: F(30.8), s: (f) => cam(Rm(0.05, 1.65, 2.95), Rm(0.06, 1.14, -0.6), 3.5, f, F(30.8), 0.0006, 0.004, { fov: 55, roll: 0.03 }) },
    { f: F(W.send2 - 0.1), dur: 18, s: (f) => cam(Rm(0.02, 1.6, 2.9), Rm(0.05, 1.16, -0.6), 3.4, f, F(W.send2), 0.0005, 0.003, { fov: 55, roll: -0.02 }) },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [0.0, 0.5], [W.nobody + 0.02, 0.5], [W.ai + 0.02, 0.6], [W.glasses + 0.02, 0.4], [W.holo + 0.02, 0.6], [DRESS_T, 0.5], [W.smile + 0.04, 0.6], [W.no + 0.02, 0.6], [W.guesses + 0.02, 0.4],
  [W.roll + 0.02, 0.4], [W.it + 0.02, 0.5], [W.outfit + 0.02, 0.6], [W.frozen + 0.02, 0.6], [W.day - 0.08, 0.6], [W.same + 0.02, 0.5], [W.rescan + 0.02, 0.9],
  [W.notice + 0.02, 0.7], [W.nice + 0.02, 0.5], [W.holo2 + 0.02, 0.4], [W.hates + 0.02, 0.4],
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
  { f: 0, cInf: 9, focus: eyes(M.guy1) }, { f: F(5.78), cInf: 11, focus: eyes(M.guy2) }, { f: F(9.36), cInf: 9, focus: eyes(M.guy1) },
  { f: F(13.92), cInf: 9, focus: eyes(M.guy4) }, { f: F(20.06), cInf: 9, focus: eyes(M.guy5) }, { f: F(23.06), cInf: 8, focus: eyes(M.guy1) },
  { f: F(27.88), cInf: 9, focus: eyes(M.boss) }, { f: F(30.8), cInf: 8, focus: eyes(M.guy8) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
