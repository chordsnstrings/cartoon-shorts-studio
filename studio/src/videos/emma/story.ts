// "Asked an AI to say "A" 100 times": a hyper-real AI video-call avatar melts into shrieks and cackles (viral clip, 29 Nov - 2 Dec 2026).
// Timeline timed to pipeline/stories/emma/words.json (ElevenLabs George, 34.0 s; whisper cross-checked).
// One place: the user's room (x 800, from the duo short) with a big portrait video-call screen on a floor stand (EMMA_SCR).
// Emma lives INSIDE the screen: a live canvas texture (emmascreen.ts) drawn with the toon Pen, glitches drawn in 2D.
// Camera grammar from the bridge short: smootherstep glides 18-40 f, hard cuts on big jumps, every hold creeps in,
// impact kicks flip sign every frame and decay over 7 f.
export const FPS = 30;
export const TOTAL = 1035;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const ROOM = 800;

// ---------------- story beats (film seconds, ElevenLabs alignment cross-checked with whisper) ----------------
export const W = {
  someone: 0.56, ai: 1.25, letter: 2.1, a0: 2.6, hundred: 3.23, times: 3.62, bad: 4.56, idea: 4.73,
  meet: 5.63, emma: 5.77, superr: 6.52, face: 8.05, video: 8.76, launched: 9.9, month: 10.6,
  first: 11.56, bargain: 12.38, out: 13.09,
  then: 13.78, a1: 14.52, a2: 14.88, a3: 15.24, around: 15.8, forty: 16.17, voice: 17.02, sped: 17.35, warped: 18.17,
  and4: 18.93, shrieks: 19.65, cackles: 20.38,
  then2: 21.45, calmly: 21.76, did: 22.84, hundred2: 23.3, lost: 24.2, forty2: 24.96,
  her: 26.25, list: 27.11, cant: 28.07, yet: 28.57, counting: 29.32, letters: 29.6,
  would: 30.46, video2: 30.62, send: 31.9, friend: 32.42, it: 33.45,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
/** streamer room (x 800): standing desk, stream camera, ring light, chat monitor (kept from the duo short) */
export const DESK = { x0: ROOM - 1.1, x1: ROOM + 1.1, z0: -2.2, z1: -1.45, y: 0.95 };
export const CHAT = { x: ROOM + 0.86, y: 1.27, z: -1.98, w: 0.56, h: 0.34, ry: -0.55 };
export const STREAMCAM: [number, number, number] = [ROOM + 0.42, DESK.y, -1.58];
export const RING: V3 = [ROOM - 0.95, 1.62, -1.62];
/** the big portrait video-call screen on a floor stand, facing the lens side (+z), turned a little toward the user */
export const EMMA_SCR = { x: ROOM + 0.62, y: 1.52, z: -0.95, w: 0.96, h: 1.34, ry: -0.18 };
/** the user (feet), standing in front of her desk */
export const USR: V3 = [ROOM - 0.12, 0, -0.6];

// ---------------- shots ----------------
export type Light = "day" | "indoor" | "night";
export type Place = "room";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(5.45), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // hook: the screen cackles, she recoils
  { id: 2, a: F(5.45), b: F(11.35), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // meet Emma: calm, waving, launched last month
  { id: 3, a: F(11.35), b: F(13.65), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // she bargains: what do I get?
  { id: 4, a: F(13.65), b: F(17.25), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // A. A. A. ... around forty
  { id: 5, a: F(17.25), b: F(19.5), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // sped up, warped: the meltdown CU
  { id: 6, a: F(19.5), b: F(21.35), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // shrieks and cackles: two-shot, ears covered
  { id: 7, a: F(21.35), b: F(24.9), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // calm again: did I reach a hundred?
  { id: 8, a: F(24.9), b: F(26.0), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // webcam view: her deadpan, lost count at forty
  { id: 9, a: F(26.0), b: F(30.25), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // the makers' list: counting letters X
  { id: 10, a: F(30.25), b: TOTAL, light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // would you video-call her?
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(5.45);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- what the screen shows ----------------
export type EmmaExpr = "smile" | "grin" | "talk" | "sly" | "O" | "laugh" | "shriek" | "nervous" | "deadpan";
/** Emma's screen state at shot id, film time t: expr, wave (hand), glitch 0..1, count dots 0..10, pip (user self-view expr) */
export type ScreenState = { expr: EmmaExpr; wave: number; glitch: number; dots: number; drop: number; pip: "smile" | "shock" | "neutral" | "nervous" | "laugh"; shrug: number; tilt: number };
const ctr = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const screenAt = (id: number, t: number): ScreenState => {
  const s: ScreenState = { expr: "smile", wave: 0, glitch: 0, dots: 0, drop: 0, pip: "smile", shrug: 0, tilt: 0 };
  const flick = Math.floor(t * 9) % 2;
  if (id === 1) { s.glitch = 0.85 + 0.15 * Math.sin(t * 7); s.expr = flick ? "shriek" : "laugh"; s.dots = 4; s.pip = "shock"; if (at(t, W.bad)) s.glitch *= 0.8; }
  else if (id === 2) { s.expr = Math.floor(t * 4.5) % 3 === 0 && t < W.month ? "talk" : "smile"; s.wave = at(t, W.meet) && t < W.superr ? Math.sin((t - W.meet) * 9) : 0; s.tilt = 4 * Math.sin(t * 1.3); }
  else if (id === 3) { s.expr = Math.floor(t * 5) % 2 ? "sly" : "talk"; s.shrug = smooth(ctr(t, W.first, W.first + 0.35)); s.tilt = -6; }
  else if (id === 4) {
    const as = [W.a1, W.a2, W.a3], hit = as.some((a) => t >= a - LEADS && t < a + 0.2) || (t > W.around && Math.floor(t * 7) % 2 === 0);
    s.expr = hit ? "O" : "talk"; s.dots = Math.min(4, 1 + Math.floor(Math.max(0, t - W.a1) * 1.6)); if (t < W.a1 - LEADS) s.dots = 0;
    s.glitch = 0.12 * ctr(t, W.forty, W.voice); s.pip = t > W.around ? "neutral" : "smile";
  }
  else if (id === 5) { s.glitch = 0.35 + 0.65 * ctr(t, W.voice, W.warped + 0.4); s.expr = flick ? "O" : at(t, W.warped) ? "shriek" : "laugh"; s.dots = 4; s.pip = at(t, W.warped) ? "shock" : "nervous"; }
  else if (id === 6) { s.glitch = 1; s.expr = flick ? "shriek" : "laugh"; s.dots = 4; s.pip = "shock"; }
  else if (id === 7) { s.expr = at(t, W.did) ? "talk" : "smile"; if (Math.floor(t * 4) % 3) s.expr = "smile"; s.tilt = at(t, W.did) ? 9 : 2; s.dots = 4; s.pip = "neutral"; s.glitch = t < W.then2 + 0.06 ? 0.6 : 0; s.drop = ctr(t, W.lost, W.lost + 0.9); }
  else if (id === 8) { s.expr = "smile"; s.dots = 4; s.drop = 1; s.pip = "neutral"; s.tilt = 9; }
  else if (id === 9) { s.expr = at(t, W.counting) ? "nervous" : "smile"; s.tilt = at(t, W.counting) ? -5 : 3; s.pip = "neutral"; }
  else { s.expr = at(t, W.send) ? "grin" : "smile"; s.wave = at(t, W.send) ? Math.sin((t - W.send) * 8) : 0; s.pip = "laugh"; }
  return s;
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
const R = (x: number, y: number, z: number): V3 => [ROOM + x, y, z];
const SC: V3 = [EMMA_SCR.x, EMMA_SCR.y, EMMA_SCR.z];
const UH: V3 = [USR[0], 1.55, USR[2]]; // her face
const MID: V3 = [(USR[0] + EMMA_SCR.x) / 2, 1.42, (USR[2] + EMMA_SCR.z) / 2];

const CAMS: Record<number, Key[]> = {
  1: [
    // the payoff from frame 0: the screen mid-meltdown, she recoils beside it (two-shot, low and close)
    { f: 0, s: (f) => dolly(R(0.2, 1.36, 2.3), aim(R(0.2, 1.36, 2.3), MID, 3.0), pushK(f, 0, 0.0022, 0.006, 20), { fov: 50, roll: -0.04 }) },
    { f: F(W.bad - 0.1), dur: 16, s: (f) => dolly(R(0.16, 1.4, 2.1), aim(R(0.16, 1.4, 2.1), MID, 2.8), pushK(f, F(W.bad), 0.0016), { fov: 50, roll: 0.03 }) },
  ],
  2: [
    // meet Emma: the screen, straight on, creeping in
    { f: F(5.45), s: (f) => dolly(R(0.5, 1.55, 1.15), aim(R(0.5, 1.55, 1.15), SC, 2.1), pushK(f, F(5.45), 0.0022, 0.005, 20), { fov: 44, roll: 0.03 }) },
    { f: F(W.launched - 0.15), dur: 22, s: (f) => dolly(R(0.62, 1.5, 1.7), aim(R(0.62, 1.5, 1.7), R(0.6, 1.5, -0.95), 2.65), pushK(f, F(W.launched), 0.0018, 0.005, 20), { fov: 46, roll: -0.03 }) },
  ],
  3: [
    { f: F(11.35), s: (f) => dolly(R(0.6, 1.55, 1.0), aim(R(0.6, 1.55, 1.0), SC, 1.95), pushK(f, F(11.35), 0.0022, 0.006, 20), { fov: 42, roll: -0.04 }) },
  ],
  4: [
    { f: F(13.65), s: (f) => dolly(R(0.6, 1.55, 0.95), aim(R(0.6, 1.55, 0.95), SC, 1.9), pushK(f, F(13.65), 0.0032, 0.006, 20), { fov: 44, roll: 0.02 }) },
  ],
  5: [
    { f: F(17.25), s: (f) => dolly(R(0.62, 1.6, 0.55), aim(R(0.62, 1.6, 0.55), [SC[0], 1.62, SC[2]], 1.5), pushK(f, F(17.25), 0.004, 0.008, 25), { fov: 42, roll: 0.05 }) },
  ],
  6: [
    { f: F(19.5), s: (f) => dolly(R(0.2, 1.42, 2.45), aim(R(0.2, 1.42, 2.45), MID, 3.1), pushK(f, F(19.5), 0.0025, 0.006, 20), { fov: 50, roll: -0.05 }) },
  ],
  7: [
    { f: F(21.35), s: (f) => dolly(R(0.55, 1.58, 0.85), aim(R(0.55, 1.58, 0.85), SC, 1.8), pushK(f, F(21.35), 0.0015), { fov: 44, roll: 0.0 }) },
    { f: F(W.did - 0.1), dur: 20, s: (f) => dolly(R(0.58, 1.6, 0.7), aim(R(0.58, 1.6, 0.7), [SC[0], 1.6, SC[2]], 1.65), pushK(f, F(W.did), 0.0015, 0.004, 20), { fov: 43, roll: 0.03 }) },
  ],
  8: [
    // webcam view: her deadpan face, the desk + foam wall behind
    { f: F(24.9), s: (f) => dolly(R(-0.18, 1.56, 1.35), aim(R(-0.18, 1.56, 1.35), [UH[0], 1.6, UH[2]], 1.95), pushK(f, F(24.9), 0.002, 0.005, 20), { fov: 36, roll: -0.02 }) },
  ],
  9: [
    { f: F(26.0), s: (f) => dolly(R(0.5, 1.5, 1.55), aim(R(0.5, 1.5, 1.55), R(0.48, 1.45, -0.95), 2.5), pushK(f, F(26.0), 0.0018), { fov: 48, roll: 0.02 }) },
    { f: F(W.counting - 0.12), dur: 14, s: (f) => dolly(R(0.48, 1.5, 1.3), aim(R(0.48, 1.5, 1.3), R(0.45, 1.45, -0.95), 2.25), pushK(f, F(W.counting), 0.0015, 0.006, 20), { fov: 48, roll: -0.04 }) },
  ],
  10: [
    { f: F(30.25), s: (f) => dolly(R(0.2, 1.42, 2.55), aim(R(0.2, 1.42, 2.55), MID, 3.2), pushK(f, F(30.25), 0.0022), { fov: 50, roll: 0.02 }) },
    { f: F(W.send - 0.1), dur: 22, s: (f) => dolly(R(0.18, 1.45, 2.3), aim(R(0.18, 1.45, 2.3), MID, 3.0), pushK(f, F(W.send), 0.0015, 0.004, 20), { fov: 50, roll: -0.03 }) },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [0.0, 0.8], [0.9, 0.5], [1.9, 0.5], [3.0, 0.5], [W.bad, 0.3], [W.meet + 0.02, 0.3], [W.launched + 0.02, 0.3], [W.first + 0.02, 0.3],
  [W.a1, 0.25], [W.a2, 0.25], [W.a3, 0.3], [W.forty, 0.4], [W.voice, 0.5], [W.sped, 0.6], [W.warped, 0.8], [18.6, 0.6],
  [W.shrieks, 1.0], [20.0, 0.7], [W.cackles, 0.9], [20.9, 0.6], [W.lost + 0.1, 0.35], [W.counting + 0.02, 0.5], [W.send + 0.02, 0.3],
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
export const DOF: Dof[] = [
  { f: 0, cInf: 8, focus: () => UH },
  { f: F(5.45), cInf: 10, focus: () => SC },
  { f: F(11.35), cInf: 12, focus: () => SC },
  { f: F(13.65), cInf: 11, focus: () => SC },
  { f: F(17.25), cInf: 12, focus: () => SC },
  { f: F(19.5), cInf: 8, focus: () => UH },
  { f: F(21.35), cInf: 11, focus: () => SC },
  { f: F(24.9), cInf: 12, focus: () => UH },
  { f: F(26.0), cInf: 9, focus: () => SC },
  { f: F(30.25), cInf: 8, focus: () => UH },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
