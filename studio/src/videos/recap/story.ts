// "His watch summarized the whole café": an Apple Watch beta (Siri Recap) summarises the talk around its wearer,
// bystanders included (404 Media hands-on, reported 2-3 Dec 2026). Timeline timed to pipeline/stories/recap/words.json
// (ElevenLabs George, 28.1 s; whisper cross-checked). One place: a café (x 800) with a counter + barista, round tables
// that are posed PER SHOT (tablesAt) so customers always sit inside the portrait frame, and a 3D insert watch on a forearm.
// Camera grammar from the bridge short: smootherstep glides 18-40 f, hard cuts on big jumps, every hold creeps in,
// impact kicks flip sign every frame and decay over 7 f.
export const FPS = 30;
export const TOTAL = 900;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const ROOM = 800;

// ---------------- story beats (film seconds) ----------------
export const W = {
  he: 0.39, coffee: 1.03, his: 1.98, watch: 1.96, summarized: 2.35, whole: 2.97, cafe: 3.3,
  its: 4.11, test: 4.4, apples: 5.2, watches: 5.93, called: 6.62, siri: 6.91, recap: 7.32,
  switch: 8.07, on: 8.5, quietly: 9.16, listens: 9.58, then: 10.43, ai: 10.84, sums: 11.24, talk: 11.87, you: 12.56,
  a: 13.03, reporter: 13.12, tried: 13.59, it: 14.14, summed: 14.49, chat: 15.21, barista: 15.77,
  and: 16.67, other: 16.77, customers: 17.03, holiday: 17.76, plans: 18.01,
  no: 18.9, light: 18.98, no2: 19.53, beep: 19.88, nobody: 20.31, knows: 21.32,
  apples2: 22.4, advice: 22.6, be: 23.14, mindful: 23.45, around: 24.32, you2: 24.72,
  would: 25.23, wear: 25.46, one: 25.72, send: 25.96, loudest: 26.98, friend: 27.4,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
export const COUNTER = { x0: ROOM - 1.5, x1: ROOM + 1.9, z0: -3.1, z1: -2.5, y: 1.05 };
export const BARISTA: V3 = [ROOM - 0.45, 0, -3.42];
export const HERO: V3 = [ROOM + 0.3, 0, -1.9];
/** where he stands per shot: at the counter for shot 4, mid-room (tables behind him) otherwise */
export const HERO_MID: V3 = [ROOM + 0.3, 0, 0.2];
export const heroAt = (id: number): V3 => (id === 4 ? HERO : HERO_MID);
/** the 3D insert watch (shot 2): case centre, worn on a forearm along x */
export const WATCH: V3 = [ROOM + 0.0, 1.15, 0.9];
export const SEAT_Y = 0.33;

// ---------------- shots ----------------
export type Light = "day" | "indoor" | "night";
export type Place = "cafe";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
const IN = { light: "indoor" as Light, place: "cafe" as Place, sunAz: 140, sunEl: 55 };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(3.95), ...IN }, // hook: bubbles from every table stream into his watch, he gapes
  { id: 2, a: F(3.95), b: F(8.0), ...IN }, // the watch insert: clock -> sparkle -> recap card
  { id: 3, a: F(8.0), b: F(12.95), ...IN }, // high wide: rings out of his wrist, the café's chatter sucked in, the card
  { id: 4, a: F(12.95), b: F(16.6), ...IN }, // at the counter: his chat with the barista goes in
  { id: 5, a: F(16.6), b: F(18.8), ...IN }, // a table's holiday plans zip off toward him
  { id: 6, a: F(18.8), b: F(22.25), ...IN }, // no light, no beep: everyone chatting, unaware
  { id: 7, a: F(22.25), b: F(25.1), ...IN }, // the advice: everyone turns and stares, he hides the watch
  { id: 8, a: F(25.1), b: TOTAL, ...IN }, // would you wear one? the loudest friend overloads it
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

/** watch face of the insert at film time t */
export const faceAt = (t: number): { mode: "clock" | "listen" | "recap"; k: number; n: number } => {
  if (t < W.test) return { mode: "clock", k: -1.2 + t * 0.4, n: 0 };
  if (t < W.siri - 0.1) return { mode: "listen", k: (t * 1.4) % 1, n: 0 };
  return { mode: "recap", k: (t * 0.8) % 1, n: Math.min(4, 1 + Math.floor((t - W.siri) * 4.5)) };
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
/** ground point at depth (m, along the view) and nx (-1 left edge .. 1 right edge) of a portrait camera */
export const placeAt = (pos: V3, look: V3, fov: number, depth: number, nx: number): V3 => {
  const fx = look[0] - pos[0], fz = look[2] - pos[2], n = Math.hypot(fx, fz) || 1, ux = fx / n, uz = fz / n;
  const half = Math.tan((fov * Math.PI) / 360) * (9 / 16) * depth;
  return [pos[0] + ux * depth - uz * half * nx, 0, pos[2] + uz * depth + ux * half * nx];
};
const HC: V3 = [HERO_MID[0], 1.35, HERO_MID[2]];
// main camera per shot (key 0): tables are placed against these
const P1 = R(0.3, 1.95, 3.45), L1 = aim(P1, HC, 3.3), FOV1 = 52;
const P3 = R(-2.5, 2.8, 3.2), L3 = aim(P3, R(0.2, 0.9, -0.9), 5.0), FOV3 = 58;
const P4 = R(2.55, 1.75, -0.6), L4 = aim(P4, [(HERO[0] + BARISTA[0]) / 2, 1.5, (HERO[2] + BARISTA[2]) / 2], 3.0), FOV4 = 50;
const P5 = R(-1.1, 1.55, 1.9), L5 = aim(P5, R(-1.1, 1.05, -0.5), 2.4), FOV5 = 48;
const P6 = R(0.3, 1.8, 2.45), L6 = aim(P6, R(0.3, 1.4, 0.2), 2.3), FOV6 = 52;
const P7 = R(0.3, 1.75, 2.3), L7 = aim(P7, R(0.3, 1.5, 0.2), 2.1), FOV7 = 50;
const P8 = R(0.45, 1.9, 3.1), L8 = aim(P8, HC, 2.9), FOV8 = 52;

/** tables of a shot: centre + the two seats behind it (away from the camera), customers by index */
export type Table = { x: number; z: number; seats: { p: V3; who: number }[] };
const tbl = (P: V3, L: V3, fov: number, depth: number, nx: number, who: number[], spread = 0.3): Table => {
  const c = placeAt(P, L, fov, depth, nx), fx = L[0] - P[0], fz = L[2] - P[2], n = Math.hypot(fx, fz) || 1, ux = fx / n, uz = fz / n;
  const seats = who.map((w, i) => { const s = who.length === 1 ? 0 : i ? spread : -spread; return { p: [c[0] + ux * 0.3 - uz * s, SEAT_Y, c[2] + uz * 0.3 + ux * s] as V3, who: w }; });
  return { x: c[0], z: c[2], seats };
};
export const TABLES: Record<number, Table[]> = {
  1: [tbl(P1, L1, FOV1, 4.3, -0.72, [2, 3], 0.3), tbl(P1, L1, FOV1, 4.6, 0.72, [4, 5], 0.3)],
  2: [],
  3: [tbl(P3, L3, FOV3, 5.0, -0.25, [2, 3]), tbl(P3, L3, FOV3, 6.1, 0.6, [4, 5]), tbl(P3, L3, FOV3, 2.3, -0.6, [6])],
  4: [],
  5: [tbl(P5, L5, FOV5, 2.25, 0.0, [2, 3], 0.33)],
  6: [tbl(P6, L6, FOV6, 3.4, -0.78, [2, 3], 0.3), tbl(P6, L6, FOV6, 3.6, 0.8, [4, 5], 0.3)],
  7: [tbl(P7, L7, FOV7, 3.0, -0.72, [2, 3], 0.28), tbl(P7, L7, FOV7, 3.1, 0.72, [4, 5], 0.28)],
  8: [tbl(P8, L8, FOV8, 3.7, 0.92, [4, 5], 0.3), tbl(P8, L8, FOV8, 4.2, -0.74, [2, 3], 0.3)],
};

const DBG = false;
const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: (f) => dolly(P1, L1, pushK(f, 0, 0.0022, 0.006, 20), { fov: FOV1, roll: -0.04 }) },
    { f: F(W.whole - 0.1), dur: 16, s: (f) => dolly(P1, L1, 0.93 * pushK(f, F(W.whole), 0.002, 0.005, 20), { fov: FOV1, roll: 0.035 }) }],
  2: [{ f: F(3.95), s: (f) => { const P = R(0.05, 1.36, 1.5); return dolly(P, aim(P, WATCH, 0.62), pushK(f, F(3.95), 0.0022, 0.005, 20), { fov: DBG ? 80 : 40, roll: 0.05 }); } },
    { f: F(W.siri - 0.12), dur: 18, s: (f) => { const P = R(0.03, 1.38, 1.38); return dolly(P, aim(P, WATCH, 0.5), pushK(f, F(W.siri), 0.0018, 0.006, 20), { fov: 40, roll: -0.03 }); } }],
  3: [{ f: F(8.0), s: (f) => dolly(P3, L3, pushK(f, F(8.0), 0.0016), { fov: FOV3, roll: 0.02 }) },
    { f: F(W.sums - 0.15), dur: 24, s: (f) => dolly(P3, L3, 0.88 * pushK(f, F(W.sums), 0.0016, 0.004, 20), { fov: FOV3, roll: -0.03 }) }],
  4: [{ f: F(12.95), s: (f) => dolly(P4, L4, pushK(f, F(12.95), 0.002, 0.005, 20), { fov: FOV4, roll: -0.03 }) },
    { f: F(W.barista - 0.1), dur: 16, s: (f) => dolly(P4, L4, 0.92 * pushK(f, F(W.barista), 0.0018, 0.005, 20), { fov: FOV4, roll: 0.03 }) }],
  5: [{ f: F(16.6), s: (f) => dolly(P5, L5, pushK(f, F(16.6), 0.003, 0.007, 20), { fov: FOV5, roll: 0.04 }) }],
  6: [{ f: F(18.8), s: (f) => dolly(P6, L6, pushK(f, F(18.8), 0.0018), { fov: FOV6, roll: 0.0 }) }],
  7: [{ f: F(22.25), s: (f) => dolly(P7, L7, pushK(f, F(22.25), 0.0015), { fov: FOV7, roll: 0.0 }) },
    { f: F(W.mindful - 0.1), dur: 20, s: (f) => dolly(P7, L7, 0.9 * pushK(f, F(W.mindful), 0.0015, 0.005, 20), { fov: FOV7, roll: 0.03 }) }],
  8: [{ f: F(25.1), s: (f) => dolly(P8, L8, pushK(f, F(25.1), 0.002), { fov: FOV8, roll: 0.02 }) },
    { f: F(W.loudest - 0.1), dur: 14, s: (f) => dolly(P8, L8, 0.92 * pushK(f, F(W.loudest), 0.0015, 0.005, 20), { fov: FOV8, roll: -0.04 }) }],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [0.0, 0.7], [W.watch, 0.5], [W.whole, 0.6], [W.recap, 0.4], [W.sums, 0.35], [W.barista, 0.3], [W.holiday, 0.45], [W.light, 0.2], [W.beep, 0.2],
  [W.mindful, 0.3], [W.send, 0.3], [W.loudest, 0.8], [27.75, 0.6],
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
  { f: 0, cInf: 6, focus: () => HC },
  { f: F(3.95), cInf: 14, focus: () => WATCH },
  { f: F(8.0), cInf: 0 },
  { f: F(12.95), cInf: 10, focus: () => [HERO[0], 1.6, HERO[2]] },
  { f: F(16.6), cInf: 11, focus: () => [TABLES[5][0].x, 1.2, TABLES[5][0].z] },
  { f: F(18.8), cInf: 8, focus: () => HC },
  { f: F(22.25), cInf: 10, focus: () => [HERO_MID[0], 1.6, HERO_MID[2]] },
  { f: F(25.1), cInf: 6, focus: () => HC },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
