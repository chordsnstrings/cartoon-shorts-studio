// "19 million at one concert, inside a video game": timeline timed to pipeline/stories/concert/words.json (ElevenLabs George, 33.9 s).
// Two places in one scene graph: the night ARENA (x 0: a floating game island, a giant stage with a GIANT performer avatar,
// LED wall, side screens, beams, a sea of player avatars) and the day BEACH (x + 400: sand, sea, palms, the rock the
// masked captain hides behind, a half-buried chest).
// Camera grammar from the bridge short: smootherstep glides 18-40 f, hard cuts on big jumps, every hold creeps in,
// impact kicks flip sign every frame and decay over 7 f.
export const FPS = 30;
export const TOTAL = 1032;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const ARENA = 0, BEACH = 400;

// ---------------- story beats (film seconds, ElevenLabs alignment cross-checked with whisper) ----------------
export const W = {
  nineteen: 0.41, concert: 2.5, inside: 3.35, game: 4.17,
  season: 5.05, players: 5.75, hunted: 6.15, masked: 6.64, villain: 7.03, captain: 7.75,
  saturday: 9.03, mask: 10.08, came: 10.65, off: 11.01,
  and: 11.57, drake: 12.01, live: 12.6, vocals: 13.13, six: 13.91, songs: 14.17, face: 15.03, motion: 15.42,
  old: 16.88, record: 17.12, fourteen: 17.68, million: 18.89,
  blew: 20.34, past: 20.92, nineteen2: 21.76, four: 22.55, all: 23.45, once: 23.81,
  thats: 24.51, two: 25.21, york: 25.43, cities: 25.94, one: 26.67, field: 26.99,
  villain2: 27.94, chasing: 29.0, was: 29.81, headliner: 30.06,
  would: 31.23, go: 31.5, send: 31.9, friend: 33.09,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
/** stage deck top y, front edge z; the giant performer stands centre stage */
export const STAGE_Y = 1.4;
export const STAGE_FRONT = -22;
export const STAR: V3 = [ARENA, STAGE_Y, -26.5];
export const STAR_S = 6.0; // giant avatar: 2.1 m card x 5.2 = ~11 m tall
export const LED = { x: ARENA, y: 9.4, z: -33.6, w: 30, h: 15 };
/** side screens (portrait), facing the crowd */
export const SIDE = { x: 19, y: 9.5, z: -24, w: 8, h: 13 };
/** island: grass disc around the crowd */
export const ISLE = { x: ARENA, z: 8, r: 78 };
/** the record gauge (shots 6): a giant meter card standing over the crowd, right of the stage */
export const GAUGE: V3 = [ARENA + 9.5, 11.0, -12];
export const GAUGE_W = 7.2, GAUGE_H = 18;
/** beach: sea starts at z -7, the captain's rock right of frame, the chest left */
export const ROCK: V3 = [BEACH + 2.8, 0, -2.6];
export const CHEST: V3 = [BEACH - 1.9, 0, -1.4];

// ---------------- shots ----------------
export type Light = "day" | "indoor" | "night";
export type Place = "arena" | "beach";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(3.3), light: "night", place: "arena", sunAz: 160, sunEl: 40 }, // hook: in the crowd, the giant masked star
  { id: 2, a: F(3.3), b: F(4.6), light: "night", place: "arena", sunAz: 150, sunEl: 45 }, // aerial: a floating game island
  { id: 3, a: F(4.6), b: F(8.85), light: "day", place: "beach", sunAz: 120, sunEl: 45 }, // the hunt for the masked captain
  { id: 4, a: F(8.85), b: F(12.45), light: "night", place: "arena", sunAz: 165, sunEl: 35 }, // the mask comes off
  { id: 5, a: F(12.45), b: F(16.6), light: "night", place: "arena", sunAz: 160, sunEl: 40 }, // live, six songs, face scan
  { id: 6, a: F(16.6), b: F(24.3), light: "night", place: "arena", sunAz: 150, sunEl: 40 }, // the record gauge
  { id: 7, a: F(24.3), b: F(27.6), light: "night", place: "arena", sunAz: 150, sunEl: 50 }, // two cities in one field
  { id: 8, a: F(27.6), b: F(30.95), light: "night", place: "arena", sunAz: 160, sunEl: 40 }, // the villain was the headliner
  { id: 9, a: F(30.95), b: TOTAL, light: "night", place: "arena", sunAz: 160, sunEl: 40 }, // would you go?
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(4.6);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- what the screens show ----------------
export type LedMode = "mask" | "star" | "scan";
export const ledAt = (id: number, t: number): LedMode => (id <= 2 || (id === 4 && !at(t, W.drake - 0.25)) ? "mask" : id === 3 ? "mask" : id === 5 && at(t, W.face) ? "scan" : "star");
/** side screens: idle equaliser, or the face-scan (motion capture) from "face" in shot 5 */
export const sideAt = (id: number, t: number): "eq" | "scan" => (id === 5 && at(t, W.face) ? "scan" : "eq");
/** the gauge fill 0..1 of the card height (14.3 M line at 0.66, 19.4 M = 0.9 + overshoot) */
export const REC_LINE = 0.66;
export const gaugeAt = (t: number) => {
  if (t < W.fourteen - 0.1) return 0.08 + 0.1 * smooth((t - W.record) / 0.5);
  if (t < W.blew - 0.05) return 0.18 + (REC_LINE - 0.18) * smooth((t - W.fourteen + 0.1) / 1.25);
  const u = (t - W.blew + 0.05) / 0.55;
  if (u < 1) return REC_LINE + (0.97 - REC_LINE) * smooth(u);
  return 0.95 + 0.012 * Math.sin((t - W.blew) * 9);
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
/** look point d metres out along pos -> target (keeps pushK creep small) */
export const aim = (pos: V3, target: V3, d: number): V3 => {
  const v = [target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]], n = Math.hypot(v[0], v[1], v[2]) || 1;
  return [pos[0] + (v[0] / n) * d, pos[1] + (v[1] / n) * d, pos[2] + (v[2] / n) * d];
};
const A = (x: number, y: number, z: number): V3 => [ARENA + x, y, z];
const Bc = (x: number, y: number, z: number): V3 => [BEACH + x, y, z];

/** feet on the ground `depth` metres out along the camera's horizontal view, `nx` metres to its right */
export const placeAt = (pos: V3, target: V3, depth: number, nx: number, y = 0): V3 => {
  let fx = target[0] - pos[0], fz = target[2] - pos[2]; const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
  return [pos[0] + fx * depth - fz * nx, y, pos[2] + fz * depth + fx * nx];
};
/** cast positions (feet) */
const H1: V3 = A(0.0, 1.2, 4.5), H1T: V3 = A(0, 8.6, -26);
export const FAN_A: V3 = placeAt(H1, H1T, 3.7, -0.62); // teal hoodie + headphones
export const FAN_B: V3 = placeAt(H1, H1T, 4.0, 0.66); // orange jacket + cap
const G6: V3 = A(-1.6, 1.2, 4.8), G6T: V3 = [GAUGE[0] - 1.6, GAUGE[1] - 2.2, GAUGE[2]];
export const GZ_A: V3 = placeAt(G6, G6T, 4.1, -0.5);
export const GZ_B: V3 = placeAt(G6, G6T, 4.5, 0.58);
const H8: V3 = A(0.05, 1.5, 3.4), H8T: V3 = A(0.0, 3.6, -20);
export const SEEK_A: V3 = placeAt(H8, H8T, 2.9, -0.5);
export const SEEK_B: V3 = placeAt(H8, H8T, 3.2, 0.55);
const H3: V3 = Bc(0.8, 1.5, 6.0), H3T: V3 = Bc(0.9, 1.25, -2);
export const HUNT_A: V3 = placeAt(H3, H3T, 4.2, -0.62);
export const HUNT_B: V3 = placeAt(H3, H3T, 4.6, 0.22);
export const CAPT: V3 = [ROCK[0] - 0.1, 0, ROCK[2] - 1.35]; // behind the rock, rises to peek over it
const H9: V3 = A(0.0, 1.55, 6.1), H9T: V3 = A(0.05, 2.6, -20);
export const END_A: V3 = placeAt(H9, H9T, 3.3, -0.44);
export const END_B: V3 = placeAt(H9, H9T, 3.5, 0.47);
const CAMS: Record<number, Key[]> = {
  1: [
    // low in the crowd: two fans jump in front, the giant masked star towers over the stage behind them
    { f: 0, s: (f) => dolly(H1, aim(H1, H1T, 6), pushK(f, 0, 0.0016), { fov: 54, roll: -0.03 }) },
    { f: F(W.concert - 0.1), dur: 22, s: (f) => dolly(A(0.1, 1.25, 4.2), aim(A(0.1, 1.25, 4.2), A(0, 9.2, -26), 6), pushK(f, F(W.concert), 0.0016, 0.006, 22), { fov: 54, roll: 0.03 }) },
  ],
  2: [
    // aerial: the whole floating island, crowd sea, stage glowing, little islands drifting
    { f: F(3.3), s: (f) => dolly(A(-48, 24, 132), A(0, -5, -6), pushK(f, F(3.3), 0.0022), { fov: 46, roll: 0.03 }) },
  ],
  3: [
    // beach: two players search with a map and a spyglass; the masked captain peeks out from behind the rock
    { f: F(4.6), s: (f) => dolly(H3, aim(H3, H3T, 6), pushK(f, F(4.6), 0.0012), { fov: 52, roll: 0.02 }) },
    { f: F(W.masked - 0.2), dur: 24, s: (f) => dolly(H3, aim(H3, [H3T[0] + 0.25, H3T[1] + 0.35, H3T[2]], 6), pushK(f, F(W.masked), 0.0012, 0.004, 22), { fov: 52, roll: -0.03 }) },
  ],
  4: [
    // the giant masked star from the front rows, looking up; on "mask" a push-in to his face
    { f: F(8.85), s: (f) => dolly(A(0.4, 1.4, -12.5), aim(A(0.4, 1.4, -12.5), A(0, 10.6, -26.5), 7), pushK(f, F(8.85), 0.0018), { fov: 52, roll: 0.03 }) },
    { f: F(W.mask - 0.12), dur: 22, s: (f) => dolly(A(0.2, 1.5, -15.0), aim(A(0.2, 1.5, -15.0), A(0, 11.6, -26.5), 7), pushK(f, F(W.mask), 0.0018, 0.006, 22), { fov: 44, roll: -0.04 }) },
  ],
  5: [
    // wide from the middle of the crowd: the unmasked giant star, arms up; then a glide to the side screen's face scan
    { f: F(12.45), s: (f) => dolly(A(-1.0, 2.8, -6.5), aim(A(-1.0, 2.8, -6.5), A(0, 8.8, -26), 8), pushK(f, F(12.45), 0.0016), { fov: 56, roll: -0.03 }) },
    { f: F(W.six - 0.1), dur: 20, s: (f) => dolly(A(-0.8, 2.9, -7.5), aim(A(-0.8, 2.9, -7.5), A(0, 12.0, -26), 8), pushK(f, F(W.six), 0.0016, 0.004, 22), { fov: 56, roll: 0.02 }) },
    { f: F(W.face - 0.15), dur: 22, s: (f) => dolly(A(-0.6, 3.0, -9.0), aim(A(-0.6, 3.0, -9.0), A(0, 11.0, -26), 8), pushK(f, F(W.face), 0.0016, 0.004, 22), { fov: 56, roll: 0.03 }) },
  ],
  6: [
    // the two fans look up at the giant record gauge over the crowd
    { f: F(16.6), s: (f) => dolly(G6, aim(G6, G6T, 7), pushK(f, F(16.6), 0.0012), { fov: 58, roll: 0.03 }) },
    { f: F(W.blew - 0.12), dur: 16, s: (f) => dolly(A(-1.4, 1.25, 4.5), aim(A(-1.4, 1.25, 4.5), [G6T[0], G6T[1] + 0.3, G6T[2]], 7), pushK(f, F(W.blew), 0.0012, 0.006, 24), { fov: 58, roll: -0.04 }) },
  ],
  7: [
    // high over the crowd sea: two city skylines rise out of it
    { f: F(24.3), s: (f) => dolly(A(0, 28, 50), A(0, 3, -6), pushK(f, F(24.3), 0.0016), { fov: 46, roll: -0.02 }) },
    { f: F(W.two - 0.15), dur: 24, s: (f) => dolly(A(0, 27, 47), A(0, 3.5, -7), pushK(f, F(W.two), 0.0016, 0.004, 22), { fov: 46, roll: 0.02 }) },
  ],
  8: [
    // the fans in the crowd: spyglass + map, still hunting... the star behind them
    { f: F(27.6), s: (f) => dolly(H8, aim(H8, H8T, 6), pushK(f, F(27.6), 0.0012), { fov: 52, roll: 0.02 }) },
    { f: F(W.headliner - 0.12), dur: 18, s: (f) => dolly(A(0.05, 1.55, 3.1), aim(A(0.05, 1.55, 3.1), A(0.0, 4.6, -20), 6), pushK(f, F(W.headliner), 0.0012, 0.005, 22), { fov: 52, roll: -0.03 }) },
  ],
  9: [
    { f: F(30.95), s: (f) => dolly(H9, aim(H9, H9T, 6), pushK(f, F(30.95), 0.0009), { fov: 48 }) },
    { f: F(W.send - 0.1), dur: 24, s: (f) => dolly(A(0.0, 1.55, 5.8), aim(A(0.0, 1.55, 5.8), A(0.05, 2.65, -20), 6), pushK(f, F(W.send), 0.0009, 0.0025, 22), { fov: 48, roll: 0.03 }) },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [W.nineteen + 0.02, 0.6], [W.villain + 0.02, 0.5], [W.drake + 0.02, 0.9], [W.six + 0.02, 0.4],
  [W.blew + 0.3, 1.0], [W.nineteen2 + 0.02, 0.5], [W.two + 0.02, 0.5], [W.cities + 0.02, 0.5], [W.headliner + 0.02, 0.7],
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
const eyes = (p: V3, dy = 1.62): (() => V3) => () => [p[0], p[1] + dy, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 5, focus: eyes(FAN_A) },
  { f: F(3.3), cInf: 0 },
  { f: F(4.6), cInf: 6, focus: eyes(HUNT_A) },
  { f: F(8.85), cInf: 0 },
  { f: F(12.45), cInf: 0 },
  { f: F(16.6), cInf: 0 },
  { f: F(24.3), cInf: 0 },
  { f: F(27.6), cInf: 7, focus: eyes(SEEK_A) },
  { f: F(30.95), cInf: 9, focus: eyes(END_A) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
