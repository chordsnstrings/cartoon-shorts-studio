// "The Car That Survived a Grenade": timeline timed to pipeline/stories/grenade/words.json (ElevenLabs George, 32.2 s).
// One place: a crash-test YARD (concrete pad, a low concrete blast barrier, a test hall, cones, trees). An electric SUV
// stands over a concrete inspection pit; the blast is on the pit floor under its battery pack, under-car shots look up from the pit.
// Camera grammar from the bridge short: smootherstep glides 18-40 f, hard cuts on big jumps, every hold creeps in,
// impact kicks flip sign every frame and decay over 7 f.
export const FPS = 30;
export const TOTAL = 990;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---------------- story beats (film seconds, ElevenLabs alignment, whisper-checked) ----------------
export const W = {
  set: 1.05, grenade: 2.18, under: 3.25, battery: 4.46, twenty: 5.21, degrees: 6.01, shrapnel: 6.95, thousand: 7.87, second: 8.78,
  so: 9.91, catchf: 10.89, fire: 11.24, nope: 11.96, steel: 12.57, shield: 12.96, dented: 14.1, punched: 14.71, through: 15.1,
  cells: 15.84, no: 16.64, then: 17.5, doors: 17.66, unlocked: 17.99, car: 18.93, switched: 19.21, on: 19.64,
  sensors: 20.14, crack: 21.15, two: 21.7, wide: 22.54, three: 22.99, seconds: 23.32, drain: 24.18, coolant: 24.65, own: 25.55,
  would: 27.06, drive: 27.23, survived: 28.19, grenade2: 29.05, send: 29.84, friend: 30.32, drives: 30.81, one: 31.52,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
/** the SUV: centre on the ground plan, front toward +x, standing on its wheels over a service PIT (lift = body origin y) */
export const CAR = { x: 0, z: -4, lift: 0.07 };
/** the concrete inspection pit under the car (between the wheels): the blast is on its floor, under-car shots look up from it */
export const PIT = { x0: -2.7, x1: 2.7, z0: CAR.z - 1.2, z1: CAR.z + 1.2, d: 1.35 };
/** two steel runways bridge the pit under the wheels (centre z offsets from the car, half width) */
export const RUNWAY = { dz: 0.82, hw: 0.2 };
/** world y of the steel skid shield's underside (car-local y 0.12) and of the pack's side band (local 0.16..0.3) */
export const SHIELD_Y = CAR.lift + 0.12;
/** the blast point on the ground under the pack */
export const BLAST: V3 = [CAR.x + 0.15, -1.3, CAR.z];
/** the concrete blast barrier (a row of blocks) between the car and the people */
export const BARRIER = { x0: -3.4, x1: 3.4, z: 1.2, h: 1.05, d: 0.6 };
export const STATION = { x0: -24, x1: -9, z0: -20, z1: -10, h: 7.5 };
/** the blast fireball: 0 before / after, 0..1 growth then fade, per shot */
export const BOOM_T0 = -0.12; // the hook opens on the blast already growing (frame 0 = mid-fireball)
export const REPLAY_T0 = 5.0; // shot 2 replays the blast from under the car (slow)

// ---------------- shots ----------------
export type Light = "day" | "indoor";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(4.85), light: "day", sunAz: 130, sunEl: 42 }, // hook: the blast under the car, engineers duck behind the barrier
  { id: 2, a: F(4.85), b: F(9.6), light: "day", sunAz: 130, sunEl: 42 }, // under the car: 2,800 degrees, shrapnel pinging off the shield
  { id: 3, a: F(9.6), b: F(11.8), light: "day", sunAz: 130, sunEl: 42 }, // the engineers peek over the barrier: did it catch fire?
  { id: 4, a: F(11.8), b: F(17.3), light: "day", sunAz: 130, sunEl: 42 }, // under the car: dented, punched through; the cells: no fire
  { id: 5, a: F(17.3), b: F(19.95), light: "day", sunAz: 130, sunEl: 42 }, // the doors unlock, the car switches on
  { id: 6, a: F(19.95), b: F(26.6), light: "day", sunAz: 130, sunEl: 42 }, // sensors: a 2 mm crack in 3 s, coolant drains
  { id: 7, a: F(26.6), b: TOTAL, light: "day", sunAz: 130, sunEl: 42 }, // would you drive it?
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(4.85);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the car state per shot ----------------
/** door 0 shut .. 1 popped open; lights 0 off .. 1 on (headlights + tail + a soft cabin glow); dent 0/1 = the shield shows the
 *  dent + puncture; soot 0..1 on the shield; jolt = body bounce on its stands (m) */
export type CarState = { door: number; lights: number; dent: number; soot: number; jolt: number; blink: number };
export const carAt = (id: number, t: number): CarState => {
  const base: CarState = { door: 0, lights: 0, dent: 0, soot: 0, jolt: 0, blink: 0 };
  const bounce = (t0: number, a: number) => { const u = t - t0; return u < 0 ? 0 : a * Math.exp(-u * 5) * Math.sin(u * 28); };
  switch (id) {
    case 1: return { ...base, jolt: bounce(0, 0.05), soot: clamp01((t - 0.3) / 1.2) };
    case 2: return { ...base, jolt: bounce(REPLAY_T0, 0.035), soot: 0, dent: t > W.shrapnel + 0.6 ? 1 : 0 };
    case 3: return { ...base, dent: 1, soot: 1 };
    case 4: return { ...base, dent: 1, soot: 1 };
    case 5: {
      const d = t - (W.unlocked - 0.05), l = t - (W.switched - 0.05);
      return { ...base, dent: 1, soot: 1, door: d < 0 ? 0 : clamp01(d / 0.22) * (1 + 0.12 * Math.exp(-d * 6) * Math.sin(d * 30)),
        lights: l < 0 ? 0 : l < 0.12 ? 1 : l < 0.22 ? 0 : 1, blink: l > 0 && l < 0.6 ? 1 : 0 };
    }
    case 6: return { ...base, dent: 1, soot: 1, lights: 1 };
    case 7: {
      const s = t - (W.send - 0.05);
      return { ...base, dent: 1, soot: 1, door: 1, lights: s > 0 && s < 0.5 ? (Math.floor(s * 8) % 2 ? 0.2 : 1) : 1 };
    }
  }
  return base;
};
/** the blast fireball phase (0..1) and the shield's heat glow (0..1); null when no blast is on screen */
export const boomAt = (id: number, t: number): { u: number; heat: number } | null => {
  if (id === 1) { const u = (t - BOOM_T0) / 1.6; return u < 0 || u > 1 ? null : { u, heat: 0 }; }
  if (id === 2) { const u = (t - REPLAY_T0) / 1.9; return u < 0 || u > 1 ? null : { u, heat: clamp01(1 - Math.abs(t - W.degrees - 0.2) / 0.9) }; }
  return null;
};

export type Flame = [number, number, number, number, number, number];

// ---------------- people (feet positions per shot) ----------------
/** a ground point at `depth` metres along the view and `nx` (-1..1) across a portrait frame of vertical fov `fov` */
export const placeAt = (pos: V3, look: V3, fov: number, depth: number, nx: number): V3 => {
  const fx = look[0] - pos[0], fz = look[2] - pos[2], n = Math.hypot(fx, fz) || 1, ux = fx / n, uz = fz / n;
  const half = Math.tan((fov * Math.PI) / 360) * (9 / 16) * depth;
  return [pos[0] + ux * depth - uz * half * nx, 0, pos[2] + uz * depth + ux * half * nx];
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
/** creep toward the look point (look kept ~3-9 m out so the creep stays small) */
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
/** a look point d metres out from pos toward target */
export const aim = (pos: V3, target: V3, d: number): V3 => { const v = target.map((x, i) => x - pos[i]), n = Math.hypot(...v) || 1; return pos.map((x, i) => x + (v[i] / n) * d) as V3; };

// fixed camera positions reused by cast placement
const CARC: V3 = [CAR.x, CAR.lift + 0.55, CAR.z];
/** hook: behind the barrier, a little high, the car beyond it */
export const P1: V3 = [-0.9, 3.1, 6.6];
export const L1: V3 = aim(P1, [0.2, 0.75, CAR.z], 6);
/** under-car: low, just outside the near side, looking up at the shield */
export const P2: V3 = [1.95, -0.8, CAR.z + 0.32];
export const T2: V3 = [CAR.x + 0.1, SHIELD_Y, CAR.z];
/** the engineers peeking over the barrier, seen from the car side (reverse angle) */
export const P3: V3 = [-0.15, 1.5, -2.0];
export const L3: V3 = aim(P3, [-0.15, 1.6, BARRIER.z + 0.9], 3.2);
/** the car 3/4 front (near side, doors toward us) */
export const P5: V3 = [5.3, 1.65, 1.9];
export const L5: V3 = aim(P5, [CAR.x + 0.3, CAR.lift + 0.75, CAR.z + 0.3], 6);
/** the ending two-shot: an engineer beside the car */
export const P7: V3 = [6.3, 1.65, 0.7];
export const L7: V3 = aim(P7, [CAR.x + 0.5, 1.05, CAR.z + 0.4], 5);

const CAMS: Record<number, Key[]> = {
  1: [
    // behind the barrier, two engineers in the foreground: the blast under the car, everyone flinches
    { f: 0, s: (f) => dolly(P1, L1, pushK(f, 0, 0.0012), { fov: 50, roll: 0.03 }) },
    { f: F(W.under - 0.1), dur: 26, s: (f) => { const P: V3 = [-0.7, 2.75, 5.8]; return dolly(P, aim(P, [0.2, 0.7, CAR.z], 6), pushK(f, F(W.under), 0.0016, 0.005, 20), { fov: 48, roll: -0.03 }); } },
  ],
  2: [
    // under the car: the blast replay against the shield, a heat glow, sparks flying
    { f: F(4.85), s: (f) => dolly(P2, aim(P2, T2, 3), pushK(f, F(4.85), 0.0016), { fov: 64, roll: 0.04 }) },
    { f: F(W.shrapnel - 0.1), dur: 18, s: (f) => { const P: V3 = [1.7, -0.95, CAR.z - 0.3]; return dolly(P, aim(P, T2, 3), pushK(f, F(W.shrapnel), 0.0018, 0.006, 18), { fov: 64, roll: -0.04 }); } },
  ],
  3: [
    // reverse angle from beside the car: the two engineers rise over the barrier
    { f: F(9.6), s: (f) => dolly(P3, L3, pushK(f, F(9.6), 0.002, 0.005, 20), { fov: 46, roll: 0.02 }) },
  ],
  4: [
    // under the car again, smoke gone: the dent + hole in the shield, then along to the pack's side
    { f: F(11.8), s: (f) => { const P: V3 = [2.1, -0.85, CAR.z + 0.3]; return dolly(P, aim(P, T2, 3), pushK(f, F(11.8), 0.0016), { fov: 60, roll: 0.03 }); } },
    { f: F(W.dented - 0.12), dur: 18, s: (f) => { const P: V3 = [1.35, -0.85, CAR.z + 0.28]; return dolly(P, aim(P, [CAR.x + 0.1, SHIELD_Y, CAR.z], 2.5), pushK(f, F(W.dented), 0.0016, 0.006, 18), { fov: 56, roll: -0.02 }); } },
    { f: F(W.cells - 0.12), dur: 22, s: (f) => { const P: V3 = [1.0, -0.8, CAR.z - 0.3]; return dolly(P, aim(P, [CAR.x - 0.6, -0.15, CAR.z + 0.1], 2.5), pushK(f, F(W.cells), 0.0016, 0.004, 18), { fov: 58, roll: 0.03 }); } },
  ],
  5: [
    // the car 3/4: the near door pops, the lights flick on
    { f: F(17.3), s: (f) => dolly(P5, L5, pushK(f, F(17.3), 0.0016, 0.004, 18), { fov: 46, roll: -0.03 }) },
    { f: F(W.switched - 0.1), dur: 18, s: (f) => { const P: V3 = [5.5, 1.4, 0.9]; return dolly(P, aim(P, [CAR.x + 1.0, CAR.lift + 0.75, CAR.z + 0.2], 6), pushK(f, F(W.switched), 0.0016, 0.006, 18), { fov: 46, roll: 0.03 }); } },
  ],
  6: [
    // under the car, close on the pack: the crack ring, the clock, then the coolant drains
    { f: F(19.95), s: (f) => { const P: V3 = [1.0, -0.85, CAR.z - 0.3]; return dolly(P, aim(P, [CAR.x - 0.5, SHIELD_Y, CAR.z + 0.2], 2.5), pushK(f, F(19.95), 0.0016), { fov: 58, roll: 0.03 }); } },
    { f: F(W.crack - 0.1), dur: 18, s: (f) => { const P: V3 = [0.55, -0.85, CAR.z - 0.25]; return dolly(P, aim(P, [CAR.x - 0.5, SHIELD_Y, CAR.z + 0.25], 2.5), pushK(f, F(W.crack), 0.0016, 0.006, 18), { fov: 54, roll: -0.02 }); } },
    { f: F(W.drain - 0.12), dur: 22, s: (f) => { const P: V3 = [0.75, -0.75, CAR.z - 0.35]; return dolly(P, aim(P, [CAR.x - 0.85, -0.35, CAR.z + 0.4], 2.5), pushK(f, F(W.drain), 0.0016, 0.004, 18), { fov: 58, roll: 0.03 }); } },
  ],
  7: [
    // the engineer and the car side by side
    { f: F(26.6), s: (f) => dolly(P7, L7, pushK(f, F(26.6), 0.0018), { fov: 48 }) },
    { f: F(W.send - 0.1), dur: 26, s: (f) => dolly([6.1, 1.65, 0.45], L7, pushK(f, F(W.send), 0.0012, 0.003, 22), { fov: 48, roll: 0.03 }) },
  ],
};
void CARC;

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [[0.0, 0.7], [0.1, 0.4], [REPLAY_T0 + 0.05, 0.4], [W.shrapnel + 0.02, 0.35], [W.dented + 0.02, 0.3], [W.unlocked + 0.02, 0.25]];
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

// ---------------- people placement (from the shot cameras) ----------------
export const ENG1: [V3, V3] = [placeAt(P1, L1, 50, 3.5, -0.58), placeAt(P1, L1, 50, 3.9, 0.6)];
export const ENG3: [V3, V3] = [[-0.55, 0, BARRIER.z + 0.75], [0.38, 0, BARRIER.z + 0.85]];
export const ENG5: V3 = placeAt(P5, L5, 46, 3.0, -0.62);
export const ENG7: V3 = placeAt(P7, L7, 48, 3.3, -0.22);

// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: F(4.85), cInf: 9, focus: () => T2 },
  { f: F(9.6), cInf: 11, focus: () => [-0.2, 1.7, BARRIER.z + 0.8] },
  { f: F(11.8), cInf: 9, focus: () => T2 },
  { f: F(17.3), cInf: 0 },
  { f: F(19.95), cInf: 8, focus: () => [CAR.x - 0.5, SHIELD_Y, CAR.z + 0.2] },
  { f: F(26.6), cInf: 8, focus: () => [ENG7[0], 1.7, ENG7[2]] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
