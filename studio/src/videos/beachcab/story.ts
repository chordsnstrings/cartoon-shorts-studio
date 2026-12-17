// "The Robotaxi on the Beach Path": timeline timed to pipeline/stories/beachcab/words.json (ElevenLabs George, 35.1 s).
// One place: a seaside promenade along x (pavers z -3..3), dune strip + sand + sea toward -z, lawn + palms + pastel deco hotels
// toward +z, an access road from the town (x -16, z 3..60) that the taxi comes down. HX = the hiding palm, BX = where it is stopped.
// Camera grammar: smootherstep glides, hard cuts on big jumps, every hold creeps in, impact kicks decay over 7 f.
export const FPS = 30;
export const TOTAL = 1062;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;

export const W = {
  driverless: 0.43, taxi: 1.03, drove: 1.47, beach: 2.11, walkway: 2.44, cyclist: 3.46, stopped: 3.99, bike: 4.75,
  wed: 5.29, miami: 6.07, cybercab: 7.23, turns: 7.93, onto: 8.32, path: 8.8, walkers: 9.2, bikes: 9.71,
  its: 10.52, fifteen: 11.15, people: 12.58, hide: 12.96, trees: 13.63,
  one: 14.39, races: 15.21, ahead: 15.61, stops: 16.27, front: 16.74, prays: 17.68, it: 18.66, stops2: 18.77,
  so: 19.7, parks: 19.92, bike2: 20.42, hood: 20.97, calls: 21.66, police: 22.08,
  nobody: 22.82, hurt: 23.38, human: 24.0, drove2: 24.38, across: 25.68, sand: 25.93,
  now: 26.61, police2: 26.83, digital: 27.54, fences: 27.97, around: 28.5, paths: 29.25,
  so2: 30.22, robotaxi: 30.49, or: 31.58, bicycle: 31.78, send: 32.52, someone: 33.18, bikes2: 33.68, everywhere: 34.07,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout ----------------
export const PZ = 3, RX = -16, RW = 2.6, HX = 22, HZ = -4.3, BX = 70;
export const CAR_HALF = 1.85;
export const SEAT: V3 = [-0.35, 0.4, -0.38];
export type Pose = { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; speed: number; vis: boolean };
const P = (x: number, z: number, yaw = 0, speed = 0, y = 0, pitch = 0, roll = 0): Pose => ({ x, y, z, yaw, pitch, roll, speed, vis: true });
const HIDE: Pose = { ...P(0, 0), vis: false };
/** distance still to go before a stop at time ts: cruising at v, braking over the last br seconds */
const togo = (t: number, ts: number, v: number, br: number) => { const d = ts - t; return d <= 0 ? 0 : d < br ? (v * d * d) / (2 * br) : (v * br) / 2 + v * (d - br); };
const nod = (t: number, ts: number, k = 0.05) => { const d = t - ts; return d < -0.5 ? 0 : d < 0 ? -k * (1 + d / 0.5) : -k * Math.exp(-d * 5) * Math.cos(d * 16); };
export const HSTOP = 1.3, HPLONK = 4.02, STOP2 = W.stops2 - 0.05, PLONK = W.hood - 0.06, BUMP = W.fences;
const XSTOP = BX - 2.55;
export const carPose = (id: number, t: number): Pose => {
  if (id === 1) return P(XSTOP - togo(t, HSTOP, 7, 0.75) + creep(t), -0.5, 0, t < HSTOP ? 6 : 0, 0, nod(t, HSTOP) + plonkDip(t, HPLONK) + creepDip(t));
  if (id === 2) {
    if (t < W.turns) return P(RX, 5 + 3.2 * (W.turns - t), Math.PI / 2, 3.2);
    const s = 2.7 * (t - W.turns), th = Math.min(Math.PI / 2, s / 5.3), ex = Math.max(0, s - 5.3 * Math.PI / 2);
    return P(RX + 5.3 - 5.3 * Math.cos(th) + ex, 5 - 5.3 * Math.sin(th), Math.PI / 2 - th, 2.7, 0, 0, th > 0.05 && th < 1.5 ? 0.04 : 0);
  }
  if (id === 3) return P(-6 + 6.7 * (t - 10.42), -0.2 + 0.35 * Math.sin(t * 2.2), -0.08 * Math.cos(t * 2.2), 6.7, 0.02 * Math.abs(Math.sin(t * 14)));
  if (id === 4) return P(HX + 7 * (t - 13.55), -0.3, 0, 7);
  if (id === 5) return P(40 + 6.7 * (t - 14.3), -0.95, 0, 6.7, 0.02 * Math.abs(Math.sin(t * 14)));
  if (id === 6) return P(XSTOP - 0.1 - togo(t, STOP2, 4.2, 1.0), -0.75, 0, t < STOP2 ? 4 : 0, 0, nod(t, STOP2, 0.07));
  if (id === 7) return P(XSTOP, -0.5, 0, 0, 0, plonkDip(t, PLONK));
  if (id === 9) { const u = (t - 23.9) / 2.65, x = -5 + 7.6 * u, b = Math.abs(Math.sin(t * 7.5)); return P(x, -20 + 4.6 * u, -0.54, 3.6, 0.1 * b, 0.07 * Math.sin(t * 7.5 + 0.8), 0.05 * Math.sin(t * 5)); }
  if (id === 10) { const r = t - BUMP; return P(RX, 5.15 + togo(t, BUMP, 3.2, 0.12) + (r > 0 ? 0.35 * smooth(r / 0.35) : 0), Math.PI / 2, t < BUMP ? 3.2 : 0, 0, r > 0 ? 0.05 * Math.exp(-r * 4) * Math.cos(r * 15) : 0); }
  if (id === 11) { const b = t - W.robotaxi; return P(BX - 2.0, -1.4, -0.12, 0, b > 0 && b < 0.9 ? 0.09 * Math.abs(Math.sin(b * 10)) : 0); }
  return HIDE;
};
/** hook: the taxi tries its luck twice (inches forward, gets waved back) */
export const TRY = [2.0, 2.85];
function creep(t: number) { return TRY.reduce((a, t0) => { const d = t - t0; return a + (d < 0 || d > 0.8 ? 0 : 0.24 * (d < 0.3 ? smooth(d / 0.3) : 1 - smooth((d - 0.42) / 0.36))); }, 0); }
function creepDip(t: number) { return TRY.reduce((a, t0) => { const d = t - t0 - 0.3; return a + (d < 0 || d > 0.6 ? 0 : -0.045 * Math.exp(-d * 5) * Math.cos(d * 18)); }, 0); }
function plonkDip(t: number, t0: number) { const d = t - t0; return d < 0 ? 0 : -0.06 * Math.exp(-d * 5) * Math.cos(d * 18); }
/** the bicycle (local +x forward, origin on the ground between the wheels) */
export type BikePose = { x: number; y: number; z: number; yaw: number; lean: number; speed: number; vis: boolean };
const onHood = (id: number, t: number, t0: number, g: BikePose): BikePose => {
  const u = smooth((t - (t0 - 0.5)) / 0.5), c = carPt(id, t, 1.22, 0.86, 0);
  const d = t - t0, bb = d > 0 ? 0.05 * Math.exp(-d * 7) * Math.abs(Math.sin(d * 18)) : 0;
  return { x: g.x + (c[0] - g.x) * u, y: c[1] * u + 0.75 * Math.sin(Math.PI * u) * (1 - 0.45 * u) + bb, z: g.z + (c[2] - g.z) * u, yaw: g.yaw, lean: (g.yaw < 0 ? -0.16 : 0.16) * u, speed: 0, vis: true };
};
export const riderX = (t: number) => carPose(5, t).x - 4.2 + 6.6 * smooth((t - 14.35) / 1.75);
export const bikePose = (id: number, t: number): BikePose => {
  const g = (x: number, z: number, yaw: number, speed = 0): BikePose => ({ x, y: 0, z, yaw, lean: 0, speed, vis: true });
  if (id === 1) return onHood(1, t, HPLONK, g(BX, 0.6, -Math.PI / 2));
  if (id === 2) return t < W.turns ? g(-30 + 4 * (t - 5), -1.6, 0, 4) : { ...g(0, 0, 0), vis: false };
  if (id === 5) return g(riderX(t), 0.95, 0, 8);
  if (id === 6) return g(BX + 0.1, 0.75, Math.PI / 2);
  if (id === 7) return onHood(7, t, PLONK, g(BX - 0.1, 0.5, Math.PI / 2));
  if (id === 11) { const b = t - W.bicycle; return { ...g(BX - 0.1, 1.15, -1.0), y: b > 0 && b < 0.9 ? 0.09 * Math.abs(Math.sin(b * 10)) : 0 }; }
  return { ...g(0, 0, 0), vis: false };
};
/** the taxi's LED face */
export type Face = "happy" | "neutral" | "shock" | "sad" | "up" | "wink" | "love" | "blink";
export const faceAt = (id: number, t: number): Face => {
  const bl = Math.floor(t * 30) % 67 < 4;
  if (id === 1) return t < 0.85 ? "happy" : t < HPLONK - 0.25 ? (t < 1.9 ? "shock" : TRY.some((t0) => t >= t0 && t < t0 + 0.32) ? "happy" : TRY.some((t0) => t >= t0 + 0.32 && t < t0 + 0.62) ? "shock" : "neutral") : t < HPLONK + 0.5 ? "shock" : "sad";
  if (id === 6) return t < STOP2 - 0.9 ? "happy" : "shock";
  if (id === 7) return t < PLONK - 0.25 ? (bl ? "blink" : "neutral") : t < PLONK + 0.45 ? "up" : "sad";
  if (id === 9) return bl ? "blink" : "sad";
  if (id === 10) return t < BUMP ? "happy" : t < BUMP + 0.6 ? "shock" : "sad";
  if (id === 11) return at(t, W.send) ? (at(t, W.everywhere) ? "wink" : "neutral") : at(t, W.bicycle) ? "sad" : at(t, W.robotaxi) ? "love" : "neutral";
  return bl ? "blink" : "happy";
};
/** the digital fence height 0..1 */
export const fenceK = (id: number, t: number) => (id === 10 ? easeOut((t - (W.digital - 0.12)) / 0.45) : 0);

// ---------------- shots ----------------
export type Light = "day" | "golden" | "indoor" | "space" | "night";
export type Place = "beach";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
const CUTS = [0, 5.22, 10.42, 12.5, 14.3, 16.24, 19.6, 22.75, 23.9, 26.55, 30.0];
const AZ = [158, -136, 135, 120, 158, 125, 158, 120, 125, 130, 160];
export const SHOTS: ShotDef[] = CUTS.map((c, i) => ({ id: i + 1, a: F(c), b: i + 1 < CUTS.length ? F(CUTS[i + 1]) : TOTAL, light: "day", place: "beach", sunAz: AZ[i], sunEl: 46 }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(5.22);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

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
/** look point d metres from pos toward target (pushK creeps along pos->look: keep it short) */
export const aim = (pos: V3, target: V3, d = 8): V3 => { const v = [target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]], L = Math.hypot(...v); return [pos[0] + (v[0] / L) * d, pos[1] + (v[1] / L) * d, pos[2] + (v[2] / L) * d]; };
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const AD = (pos: V3, target: V3, k: number, rest: Partial<Cam> = {}, d = 8) => dolly(pos, aim(pos, target, d), k, rest);
const tf = (f: number) => f / FPS;
/** a point in the car's frame (local x fwd, z right) for shot id at time t */
export const carPt = (id: number, t: number, lx: number, ly: number, lz: number): V3 => {
  const p = carPose(id, t), c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  return [p.x + lx * c + lz * s, p.y + ly, p.z - lx * s + lz * c];
};

/** ground point at `depth` along a camera's view with screen offset nx (-1 left edge .. 1 right edge) */
export const placeAt = (pos: V3, look: V3, fov: number, depth: number, nx: number, y = 0): V3 => {
  const fx = look[0] - pos[0], fz = look[2] - pos[2], n = Math.hypot(fx, fz) || 1, ux = fx / n, uz = fz / n;
  const half = Math.tan((fov * Math.PI) / 360) * (9 / 16) * depth;
  return [pos[0] + ux * depth - uz * half * nx, y, pos[2] + uz * depth + ux * half * nx];
};
/** opening camera per shot (cast.ts places people along these views) */
export const VIEW: Record<number, { pos: V3; tgt: V3; fov: number }> = {
  1: { pos: [BX + 5.4, 2.35, 1.0], tgt: [BX - 1.4, 1.2, -0.05], fov: 52 },
  6: { pos: [BX + 4.2, 1.9, 0.75], tgt: [BX - 1.4, 1.15, -0.05], fov: 50 },
  7: { pos: [BX + 4.3, 2.1, -1.5], tgt: [BX - 1.0, 1.1, 0.45], fov: 52 },
  8: { pos: [HX + 0.7, 1.75, 0.7], tgt: [HX + 0.35, 1.4, HZ], fov: 52 },
  9: { pos: [8.2, 2.2, -9.6], tgt: [0.6, 0.9, -16.6], fov: 50 },
  10: { pos: [-11.4, 2.3, -2.6], tgt: [-15.6, 1.2, 4.6], fov: 54 },
  11: { pos: [BX + 7.2, 2.15, 0.0], tgt: [BX - 0.6, 1.15, -0.1], fov: 54 },
};
const VW = (id: number, k: number, rest: Partial<Cam> = {}, d = 5, dp: V3 = [0, 0, 0], dt: V3 = [0, 0, 0]): Shot => {
  const v = VIEW[id]; return AD([v.pos[0] + dp[0], v.pos[1] + dp[1], v.pos[2] + dp[2]], [v.tgt[0] + dt[0], v.tgt[1] + dt[1], v.tgt[2] + dt[2]], k, { fov: v.fov, ...rest }, d);
};
const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => VW(1, pushK(f, 0, 0.0016, 0.006, 30), { roll: 0.03 }) },
    { f: F(3.3), dur: 26, s: (f) => VW(1, pushK(f, F(3.3), 0.0016), { roll: -0.03 }, 5, [-0.5, -0.1, 0]) },
  ],
  2: [
    // over the access road toward the sea, the taxi rolls down to the path ... then eye level at the corner sign
    { f: F(5.22), s: (f) => AD([RX + 0.8, 8.2, 26], [RX + 0.6, 0.6, 2], pushK(f, F(5.22), 0.002), { fov: 50, roll: -0.02 }, 10) },
    { f: F(6.3), dur: 40, s: (f) => AD([RX + 1.0, 6.6, 22], [RX + 0.8, 0.5, 1], pushK(f, F(6.3), 0.002), { fov: 48, roll: 0.02 }, 10) },
    { f: F(W.turns), cut: true, s: (f) => AD([-5.4, 1.5, -0.6], [-14.6, 1.3, 3.5 - 3.1 * smooth((tf(f) - 8.5) / 1.7)], pushK(f, F(W.turns), 0.0012, 0.004, 25), { fov: 56, roll: 0.03 }) },
  ],
  3: [{ f: F(10.42), s: (f) => { const c = carPose(3, tf(f)); return AD([c.x + 8.3, 1.75, 0.35], [c.x + 1.5, 1.2, 0.0], pushK(f, F(10.42), 0.0006, 0.002, 25), { fov: 50, roll: -0.035 }); } }],
  4: [{ f: F(12.5), s: (f) => AD([HX + 0.9, 1.9, 2.9], [HX + 0.3, 1.4, HZ], pushK(f, F(12.5), 0.0025, 0.007, 25), { fov: 48, roll: 0.03 }) }],
  5: [{ f: F(14.3), s: (f) => { const c = carPose(5, tf(f)); return AD([c.x + 8.8, 1.8, 0.1], [c.x + 1.5, 1.2, 0.05], pushK(f, F(14.3), 0.0008, 0.003, 25), { fov: 50, roll: 0.04 }); } }],
  6: [
    { f: F(16.24), s: (f) => VW(6, pushK(f, F(16.24), 0.0015), { roll: -0.03 }) },
    { f: F(17.5), dur: 34, s: (f) => VW(6, pushK(f, F(17.5), 0.0012), { roll: 0.02 }, 5, [-0.55, -0.1, -0.1]) },
  ],
  7: [
    { f: F(19.6), s: (f) => VW(7, pushK(f, F(19.6), 0.0016), { roll: 0.03 }) },
    { f: F(21.35), dur: 26, s: (f) => VW(7, pushK(f, F(21.35), 0.0016), { roll: -0.025 }, 5, [-0.35, 0, 0.1]) },
  ],
  8: [{ f: F(22.75), s: (f) => VW(8, pushK(f, F(22.75), 0.002, 0.004, 25), { roll: -0.03 }, 4) }],
  9: [{ f: F(23.9), s: (f) => { const c = carPose(9, tf(f)); return VW(9, pushK(f, F(23.9), 0.0014), { roll: 0.03 }, 6, [0, 0, 0], [0.12 * c.x, 0, 0.12 * (c.z + 17)]); } }],
  10: [{ f: F(26.55), s: (f) => VW(10, pushK(f, F(26.55), 0.0016, 0.005, 25), { roll: -0.03 }) }],
  11: [
    { f: F(30.0), s: (f) => VW(11, pushK(f, F(30.0), 0.0012), { roll: 0.02 }) },
    { f: F(32.4), dur: 34, s: (f) => VW(11, pushK(f, F(32.4), 0.0012), { roll: -0.02 }, 5, [-0.5, -0.05, 0]) },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [HSTOP, 0.9], [2.3, 0.5], [3.15, 0.6], [HPLONK, 0.9], [W.turns + 0.1, 0.4], [W.fifteen, 0.4], [W.trees, 0.5], [W.races, 0.4], [STOP2, 0.9], [PLONK, 0.9], [W.hurt, 0.3], [W.sand, 0.4],
  [W.digital, 0.4], [BUMP, 0.8], [W.robotaxi, 0.4], [W.bicycle, 0.4], [W.everywhere, 0.4],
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
export const DOF: Dof[] = [
  { f: 0, cInf: 4, focus: () => [BX, 1.2, 0.4] },
  { f: F(5.22), cInf: 0 },
  { f: F(W.turns), cInf: 5, focus: (f) => carPt(2, tf(f), 1.5, 1, 0) },
  { f: F(10.42), cInf: 6, focus: (f) => carPt(3, tf(f), 2.6, 1, 0) },
  { f: F(12.5), cInf: 5, focus: () => [HX, 1.5, HZ] },
  { f: F(14.3), cInf: 6, focus: (f) => [riderX(tf(f)), 1.4, 0.9] },
  { f: F(16.24), cInf: 10, focus: () => [BX + 1.0, 1.4, 0.7] },
  { f: F(19.6), cInf: 7, focus: () => [BX, 1.3, 0.8] },
  { f: F(22.75), cInf: 11, focus: () => [HX, 1.4, HZ] },
  { f: F(23.9), cInf: 1.5, focus: (f) => carPt(9, tf(f), 0, 1, 0) },
  { f: F(26.55), cInf: 5, focus: () => [RX, 1.2, 3.1] },
  { f: F(30.0), cInf: 7, focus: () => [BX + 1.0, 1.4, 0.2] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
