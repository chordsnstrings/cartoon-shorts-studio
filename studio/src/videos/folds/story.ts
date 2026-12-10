// "A machine folded this phone 1,000,000 times": a tech site's folding robot opens and shuts a $2,000 foldable a million
// times on a livestream (passed 1M on 10 Dec 2026; hinge lost its snap at ~400k; the machine needed a worn wire replaced on 9 Dec).
// Timeline timed to pipeline/stories/folds/words.json (ElevenLabs George, 31.0 s; whisper cross-checked).
// Two places in one scene graph: the test studio (x 800: standing desk, the 3D folding rig, stream camera, a wall monitor with a
// fold-count gauge) and the phone STORE (x 0, from the duo short: wall screen, display tables, owners).
export const FPS = 30;
export const TOTAL = 945;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const STORE = 0, OFFICE = 400, ROOM = 800;

// ---------------- story beats (film seconds, ElevenLabs alignment cross-checked with whisper) ----------------
export const W = {
  machine: 0.79, folded: 1.09, dollar: 1.61, iphone: 2.55, one: 3.4, million: 3.57, times: 4.01,
  its: 4.92, apple: 5.07, first: 5.41, folding: 5.81, phone: 6.31, cracking: 7.56, screens: 8.07,
  so: 9.02, cnet: 9.3, built: 9.7, machine2: 10.04, open: 10.61, shut: 11.09, twenty: 11.82, thousand: 12.13, day: 13.07,
  at: 13.67, four: 13.74, folds: 14.89, hinge: 15.78, lost: 16.11, snap: 16.6,
  then: 17.16, machine3: 17.45, needed: 17.84, repair: 18.2, worn: 19.56, wire: 20.07,
  week: 21.02, hit: 21.57, million2: 22.05, screen: 22.95, still: 23.44, working: 23.89,
  thats: 24.6, twentyseven: 25.12, years: 25.77, normal: 26.18, folding2: 26.59,
  would: 27.41, trust: 27.64, fold: 28.15, send: 28.5, friend: 29.52, foldable: 30.09,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
export const TABLE_Y = 0.92;
/** display tables: centre x, z; 3.2 x 1.1 m */
export const T1: V3 = [STORE + 0.0, TABLE_Y, -1.4];
export const T2: V3 = [STORE - 4.2, TABLE_Y, -1.4];
/** wall screen on the back wall */
export const SCREEN = { x: STORE, y: 2.5, z: -5.9, w: 6.0, h: 3.375 };
/** checkout counter (x 3.6..5.8, z -3.0..-2.3, top 1.0), card reader + register on top */
export const COUNTER = { x0: STORE + 3.6, x1: STORE + 5.8, z0: -3.0, z1: -2.3, y: 1.0 };
export const READER: V3 = [STORE + 4.1, 1.0, -2.5];
export const REGISTER: V3 = [STORE + 5.15, 1.0, -2.65];
export const ROUTER: V3 = [STORE - 3.26, TABLE_Y, -1.5];
/** repair bench (x 400, unused in this short) */
export const BENCH = { x0: OFFICE - 1.1, x1: OFFICE + 1.1, z0: -2.1, z1: -1.3, y: 0.95 };
export const MONITOR = { x: OFFICE + 0.62, y: 1.32, z: -1.95, w: 0.62, h: 0.38 };
export const DESK_Y = BENCH.y;
/** test studio (x 800): standing desk, stream camera, ring light */
export const DESK = { x0: ROOM - 1.1, x1: ROOM + 1.1, z0: -2.2, z1: -1.45, y: 0.95 };
export const CHAT = { x: ROOM + 0.86, y: 1.27, z: -1.98, w: 0.56, h: 0.34, ry: -0.55 };
export const STREAMCAM: V3 = [ROOM + 0.55, DESK.y, -1.58];
export const RING: V3 = [ROOM - 0.95, 1.62, -1.62];
/** the fold-count gauge: a wall monitor on the back wall, behind the host's right shoulder */
export const GAUGE = { x: ROOM + 0.5, y: 1.72, z: -3.36, w: 0.8, h: 0.45 };
/** the folding rig: base on the desk; hinge axis vertical at (RIG.x, RIG.z); phone halves HW wide, PH tall, bottom at PY */
export const RIG = { x: ROOM - 0.2, y: DESK.y, z: -1.8 };
export const HW = 0.16, PH = 0.34, PY = DESK.y + 0.085;

// ---------------- shots ----------------
export type Light = "day" | "indoor" | "night";
export type Place = "store" | "office" | "room";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(4.7), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // hook: the rig flaps, the gauge hits the top
  { id: 2, a: F(4.7), b: F(8.95), light: "indoor", place: "store", sunAz: 140, sunEl: 55 }, // first folding phone: cracking screens
  { id: 3, a: F(8.95), b: F(13.55), light: "indoor", place: "room", sunAz: 130, sunEl: 55 }, // the machine: 20,000 a day
  { id: 4, a: F(13.55), b: F(17.05), light: "indoor", place: "room", sunAz: 150, sunEl: 55 }, // 400k: the hinge loses its snap
  { id: 5, a: F(17.05), b: F(20.8), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // the machine needs a repair: worn wire
  { id: 6, a: F(20.8), b: F(24.5), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // one million: still working
  { id: 7, a: F(24.5), b: F(27.3), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // 27 years of folding
  { id: 8, a: F(27.3), b: TOTAL, light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // would you trust the fold?
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(4.7);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the rig + the gauge ----------------
/** fold cycle: 0 shut .. 1 flat, one fold per period P (s) */
const cyc = (t: number, P: number, ph = 0) => 0.5 - 0.5 * Math.cos(((t + ph) / P) * Math.PI * 2);
/** the rig's phone for shot id at film time t: open 0 (shut) .. 1 (flat), running (motor on), spark (the wire) */
export const rigAt = (id: number, t: number): { open: number; run: boolean } => {
  if (id === 1) return { open: 0.04 + 0.96 * cyc(t, 0.62, 0.31), run: true };
  if (id === 3) { const P = at(t, W.twenty) ? 0.42 : 0.9; return { open: 0.04 + 0.96 * cyc(t, P, 0.45), run: true }; }
  if (id === 4) {
    // tired hinge: opens slowly, stops short of flat and sags back with a wobble
    const P = 1.5, u = ((t + 0.2) / P) % 1, o = u < 0.55 ? smooth(u / 0.55) : 1 - smooth((u - 0.55) / 0.45);
    const snap = at(t, W.snap), top = snap ? 0.8 : 0.93;
    const wob = snap ? 0.05 * Math.sin((t - W.snap) * 22) * Math.exp(-Math.max(0, t - W.snap) * 2.5) : 0;
    return { open: 0.06 + (top - 0.06) * o + wob, run: true };
  }
  if (id === 5) {
    // flaps until "the machine needed a repair", then jams half-open
    const stop = W.machine3 + 0.1;
    if (t < stop) return { open: 0.04 + 0.96 * cyc(t, 0.62), run: true };
    return { open: 0.55 + 0.03 * Math.sin((t - stop) * 30) * Math.exp(-(t - stop) * 4), run: false };
  }
  if (id === 6) return at(t, W.screen) ? { open: 1, run: false } : { open: 0.04 + 0.96 * cyc(t, 0.62), run: true };
  return { open: 0.04 + 0.96 * cyc(t, 0.7), run: true };
};
/** fold-count gauge 0..1 (1 = one million) */
export const gaugeAt = (id: number, t: number) => {
  if (id === 1) return Math.min(1, 0.9 + 0.1 * smooth((t - 0.2) / (W.million - 0.25)));
  if (id === 3) return 0.06 + 0.12 * smooth((t - 9.0) / 4.4);
  if (id === 4) return 0.4 + 0.004 * (t - 13.6);
  if (id === 5) return 0.95;
  if (id === 6) return Math.min(1, 0.95 + 0.05 * smooth((t - 20.9) / (W.million2 - 20.95)));
  return 1;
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
const S = (x: number, y: number, z: number): V3 => [STORE + x, y, z];
const R = (x: number, y: number, z: number): V3 => [ROOM + x, y, z];

/** cast positions (feet) */
export const ST: V3 = R(0.32, 0, -2.6); // the test host, behind the desk, right of the rig
export const SF: V3 = S(0.55, 0, -2.3);
export const OWN: V3[] = [S(-0.34, 0, 0.55), S(0.44, 0, -0.35), S(-0.95, 0, -2.3), S(0.95, 0, -2.45)]; // owners with cracked foldables
export const TECH: V3 = [OFFICE - 0.3, 0, -2.5];
const PHN: V3 = [RIG.x - HW / 2, PY + PH / 2, RIG.z]; // the rig's phone centre (open)

const CAMS: Record<number, Key[]> = {
  1: [
    // front, a little above the desk: the rig flapping in the lower middle, the host's shocked face above, the gauge behind
    { f: 0, s: (f) => dolly(R(0.08, 1.55, 0.95), aim(R(0.08, 1.55, 0.95), R(0.14, 1.35, -2.4), 3.4), pushK(f, 0, 0.0022, 0.006, 22), { fov: 38, roll: -0.03 }) },
    { f: F(W.million - 0.12), dur: 14, s: (f) => dolly(R(0.08, 1.5, 0.7), aim(R(0.08, 1.5, 0.7), R(0.14, 1.35, -2.4), 3.1), pushK(f, F(W.million), 0.0016, 0.006, 22), { fov: 41, roll: 0.045 }) },
  ],
  2: [
    // the store: owners holding their open foldables; the wall screen sparkles, then crack, crack, crack
    { f: F(4.7), s: (f) => dolly(S(0.05, 2.05, 3.7), aim(S(0.05, 2.05, 3.7), S(0.05, 1.35, -2.3), 5), pushK(f, F(4.7), 0.0018), { fov: 52, roll: 0.02 }) },
    { f: F(W.cracking - 0.1), dur: 16, s: (f) => dolly(S(0.05, 2.0, 3.4), aim(S(0.05, 2.0, 3.4), S(0.05, 1.3, -2.3), 5), pushK(f, F(W.cracking), 0.0016, 0.005, 22), { fov: 50, roll: -0.04 }) },
  ],
  3: [
    // wide 3/4: the host presents the machine, stream camera + ring light, the gauge on the wall
    { f: F(8.95), s: (f) => dolly(R(-1.35, 1.75, 0.55), aim(R(-1.35, 1.75, 0.55), R(0.1, 1.25, -2.2), 3.4), pushK(f, F(8.95), 0.0016), { fov: 52, roll: 0.03 }) },
    { f: F(W.twenty - 0.1), dur: 18, s: (f) => dolly(R(-0.95, 1.6, 0.15), aim(R(-0.95, 1.6, 0.15), R(-0.1, 1.2, -1.9), 2.4), pushK(f, F(W.twenty), 0.0016, 0.006, 22), { fov: 50, roll: -0.035 }) },
  ],
  4: [
    // close on the rig: the tired hinge, the host deadpan and soft behind
    { f: F(13.55), s: (f) => dolly(R(-0.38, 1.38, -0.7), aim(R(-0.38, 1.38, -0.7), [PHN[0] + 0.12, PHN[1] + 0.12, PHN[2]], 1.15), pushK(f, F(13.55), 0.0014, 0.0045, 22), { fov: 44, roll: -0.02 }) },
    { f: F(W.snap - 0.1), dur: 10, s: (f) => dolly(R(-0.36, 1.36, -0.82), aim(R(-0.36, 1.36, -0.82), [PHN[0] + 0.12, PHN[1] + 0.1, PHN[2]], 1.02), pushK(f, F(W.snap), 0.0012, 0.005, 22), { fov: 44, roll: 0.04 }) },
  ],
  5: [
    // medium: the rig jams with sparks, the host holds up the worn wire
    { f: F(17.05), s: (f) => dolly(R(-0.05, 1.6, 0.65), aim(R(-0.05, 1.6, 0.65), R(0.05, 1.4, -2.3), 2.95), pushK(f, F(17.05), 0.0018, 0.006, 22), { fov: 42, roll: 0.03 }) },
    { f: F(W.worn - 0.15), dur: 16, s: (f) => dolly(R(0.38, 1.66, 0.3), aim(R(0.38, 1.66, 0.3), R(0.5, 1.6, -2.6), 2.9), pushK(f, F(W.worn), 0.0014, 0.005, 22), { fov: 47, roll: -0.04 }) },
  ],
  6: [
    // the gauge tops out: the host celebrates; then close on the screen, still working
    { f: F(20.8), s: (f) => dolly(R(-0.05, 1.62, 0.9), aim(R(-0.05, 1.62, 0.9), R(0.35, 1.5, -2.6), 3.5), pushK(f, F(20.8), 0.0018, 0.006, 22), { fov: 44, roll: -0.03 }) },
    { f: F(W.screen - 0.12), dur: 18, s: (f) => dolly(R(-0.24, 1.3, -0.95), aim(R(-0.24, 1.3, -0.95), [PHN[0], PHN[1] + 0.02, PHN[2]], 0.85), pushK(f, F(W.screen), 0.0012, 0.004, 22), { fov: 44, roll: 0.03 }) },
  ],
  7: [
    // the host with the phone in her hands: a calendar flips, a clock spins - 27 years
    { f: F(24.5), s: (f) => dolly(R(0.45, 1.62, -0.05), aim(R(0.45, 1.62, -0.05), R(0.36, 1.55, -2.6), 2.55), pushK(f, F(24.5), 0.0016, 0.005, 22), { fov: 46, roll: 0.02 }) },
  ],
  8: [
    // would you trust the fold? the rig flapping beside her, then she points at us
    { f: F(27.3), s: (f) => dolly(R(0.0, 1.55, 0.85), aim(R(0.0, 1.55, 0.85), R(0.05, 1.38, -2.4), 3.25), pushK(f, F(27.3), 0.0016), { fov: 42, roll: -0.02 }) },
    { f: F(W.send - 0.1), dur: 22, s: (f) => dolly(R(0.08, 1.6, 0.5), aim(R(0.08, 1.6, 0.5), R(0.12, 1.5, -2.6), 3.1), pushK(f, F(W.send), 0.0012, 0.003, 22), { fov: 43, roll: 0.03 }) },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [0.0, 0.7], [W.million + 0.02, 1.0], [W.cracking + 0.02, 0.45], [7.85, 0.35], [8.15, 0.35], [W.twenty + 0.02, 0.4],
  [W.snap + 0.02, 0.6], [W.machine3 + 0.12, 0.9], [W.worn + 0.02, 0.4], [W.million2 + 0.02, 0.9], [W.still + 0.02, 0.4],
  [W.twentyseven + 0.02, 0.4], [W.send + 0.02, 0.3],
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
  { f: 0, cInf: 9, focus: () => PHN },
  { f: F(4.7), cInf: 7, focus: eyes(OWN[1]) },
  { f: F(8.95), cInf: 0 },
  { f: F(13.55), cInf: 13, focus: () => PHN },
  { f: F(17.05), cInf: 10, focus: eyes(ST) },
  { f: F(20.8), cInf: 9, focus: eyes(ST) },
  { f: F(W.screen - 0.12), dur: 18, cInf: 13, focus: () => PHN },
  { f: F(24.5), cInf: 11, focus: eyes(ST) },
  { f: F(27.3), cInf: 10, focus: eyes(ST) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
