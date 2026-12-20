// "The Robot That Got Figured Out": timeline timed to pipeline/stories/rally/words.json (ElevenLabs George, 34.2 s).
// One place: an indoor badminton exhibition hall (build.ts buildHall): a green court along z (net at z = 0), the robot's
// half at -z, our player's half at +z, tiered stands with crowd rows behind and beside, an LED wall over the back stand.
// Cast (cast.ts): our player (an original toon, never drawn like the real athlete) and the white-and-orange robot (neo.ts).
// The shuttle is a camera-facing fx card flown along scripted arcs (shuttleAt).
export const FPS = 30;
export const TOTAL = 1044;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---------------- story beats (film seconds, ElevenLabs alignment) ----------------
export const W = { this: 0.44, robot: 0.54, crushed: 0.99, pro: 2.4, twenty: 3.02, four: 3.85, nanjing: 4.49, china: 5.12, world: 5.64,
  eight: 6.34, shi: 6.93, versus: 8.14, yulong: 8.56, one: 9.4, radar: 9.93, eyes: 10.42, two: 11.31, reach: 11.81, world2: 12.65,
  record: 12.99, over: 13.73, fourteen: 13.98, row: 15.61, then: 16.29, spotted: 16.55, weakness: 17.11, arm: 17.99, moment: 18.53,
  position: 19.35, so: 20.29, fast: 20.71, smashes: 21.05, sudden: 21.77, stops: 22.26, fake: 22.96, t21: 24.21, thirteen: 24.59,
  t23: 25.44, t21b: 26.16, human: 27.3, wins: 27.75, his: 28.68, they: 29.54, turned: 29.92, down: 30.28, could: 31.19, beat: 31.43,
  send: 31.92, friend: 33.4 };
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
/** the court: along z, net at z = 0; cartoon-short (half length L) so both ends fit a portrait frame */
export const COURT = { hw: 2.6, L: 4.6, netH: 1.55, netLo: 0.78 };
export const ROBOT = { s: 1.12 };
export const PL: V3 = [-0.35, 0, 3.0];   // our player's spot
export const RB: V3 = [0.35, 0, -3.0];   // the robot's spot
export const SCREEN = { x: 0, y: 7.4, z: -12.6, w: 11, h: 4.4 };

// ---------------- shots ----------------
export type Light = "day" | "indoor";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 132, light: "indoor", sunAz: 150, sunEl: 62 },   // hook: two smashes fly past him, 21-4
  { id: 2, a: 132, b: 296, light: "indoor", sunAz: 140, sunEl: 62 }, // the hall: him vs the robot
  { id: 3, a: 296, b: 412, light: "indoor", sunAz: 160, sunEl: 60 }, // radar eyes, two-metre reach, record
  { id: 4, a: 412, b: 486, light: "indoor", sunAz: 150, sunEl: 62 }, // 1,400 hits in a row (endless rally)
  { id: 5, a: 486, b: 534, light: "indoor", sunAz: 150, sunEl: 62 }, // he spots its weakness
  { id: 6, a: 534, b: 606, light: "indoor", sunAz: 160, sunEl: 60 }, // the arm needs a moment
  { id: 7, a: 606, b: 724, light: "indoor", sunAz: 150, sunEl: 62 }, // smashes, stops, fake-outs
  { id: 8, a: 724, b: 856, light: "indoor", sunAz: 150, sunEl: 62 }, // 21-13, 23-21, the human wins
  { id: 9, a: 856, b: 934, light: "indoor", sunAz: 160, sunEl: 60 }, // "they might have turned it down"
  { id: 10, a: 934, b: TOTAL, light: "indoor", sunAz: 150, sunEl: 62 }, // could you beat it?
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 132;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- the shuttle ----------------
/** one flight: from p0 at t0 to p1 at t1, arc height h above the straight line; who hit it */
export type Flight = { t0: number; t1: number; p0: V3; p1: V3; h: number; by: "pl" | "rb"; land?: boolean; hold?: number };
/** shuttle position + velocity at t from a list of flights (null = not in the air / not shown) */
export const shuttleAt = (t: number, list: Flight[]): { p: V3; v: V3; fl: Flight; u: number } | null => {
  for (const fl of list) {
    if (t < fl.t0 || t > fl.t1 + (fl.land ? fl.hold ?? 0.6 : 0)) continue;
    const u = clamp01((t - fl.t0) / (fl.t1 - fl.t0)), d = fl.t1 - fl.t0;
    const p = fl.p0.map((a, i) => a + (fl.p1[i] - a) * u) as V3; p[1] += fl.h * 4 * u * (1 - u);
    const v = fl.p0.map((a, i) => (fl.p1[i] - a) / d) as V3; v[1] += (fl.h * 4 * (1 - 2 * u)) / d;
    if (u >= 1) { p[1] = Math.max(0.04, fl.p1[1]); return { p, v: [v[0], -0.01, v[2]], fl, u: 1 }; }
    return { p, v, fl, u };
  }
  return null;
};
const RH = (s = ROBOT.s): V3 => [RB[0] + 0.55, 2.55 * s / 1.12, RB[2]]; // robot racket head, overhead
void RH;
/** hook: two smashes rocket past our player into the floor */
export const F1: Flight[] = [
  { t0: -0.5, t1: 0.36, p0: [0.85, 2.7, -3.0], p1: [1.15, 0.04, 3.2], h: 0.25, by: "rb", land: true, hold: 4.2 },
  { t0: 1.12, t1: 1.62, p0: [0.85, 2.7, -3.0], p1: [-0.55, 0.04, 2.2], h: 0.25, by: "rb", land: true, hold: 2.9 },
];
/** the endless rally: back and forth over the net */
export const RALLY_T0 = 412 / FPS, RALLY_DT = 0.52;
export const rallyFlights = (): Flight[] => {
  const out: Flight[] = [];
  for (let i = 0; i < 6; i++) {
    const t0 = RALLY_T0 - 0.2 + i * RALLY_DT, rb = i % 2 === 0;
    const pr: V3 = [0.75, 1.6, -2.85], pp: V3 = [0.05, 1.55, 2.85]; void 0;
    out.push({ t0, t1: t0 + RALLY_DT, p0: rb ? pr : pp, p1: rb ? pp : pr, h: 0.9, by: rb ? "rb" : "pl" });
  }
  return out;
};
/** shot 6: the shuttle lands behind the robot before its arm gets there */
export const F6: Flight[] = [{ t0: W.arm - 0.3, t1: W.moment + 0.05, p0: [-0.4, 3.2, 0.2], p1: [-0.95, 0.04, -3.5], h: 0.4, by: "pl", land: true, hold: 1.8 }];
/** shot 7: smash, drop shot, fake-out */
export const SMASH_T = W.fast + 0.12, DROP_T = W.sudden + 0.1, FAKE_T = W.fake + 0.35;
export const F7: Flight[] = [
  { t0: SMASH_T, t1: SMASH_T + 0.3, p0: [0.3, 2.75, 3.0], p1: [-1.65, 0.04, -2.6], h: 0.1, by: "pl", land: true },
  { t0: DROP_T, t1: DROP_T + 0.62, p0: [0.25, 1.4, 2.9], p1: [0.6, 0.04, -0.55], h: 0.75, by: "pl", land: true },
  { t0: FAKE_T, t1: FAKE_T + 0.55, p0: [0.3, 1.5, 2.9], p1: [1.85, 0.04, -2.1], h: 0.6, by: "pl", land: true },
];
/** shot 7: where the robot is (it chases each shot a beat late) */
export const robotPos7 = (t: number): V3 => {
  const k1 = smooth((t - (SMASH_T + 0.12)) / 0.5), k2 = smooth((t - (DROP_T + 0.25)) / 0.45), k3 = smooth((t - (FAKE_T - 0.25)) / 0.35), k4 = smooth((t - (FAKE_T + 0.2)) / 0.5);
  return [RB[0] - 0.9 * k1 + 0.9 * k1 * k2 - 0.9 * k3 + 0.5 * k4, 0, RB[2] + 1.0 * k2 - 1.0 * smooth((t - (FAKE_T - 0.4)) / 0.4)];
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
export const aim = (pos: V3, target: V3, d: number): V3 => { const v = target.map((x, i) => x - pos[i]), n = Math.hypot(...v) || 1; return pos.map((x, i) => x + (v[i] / n) * d) as V3; };



const PLH: V3 = [PL[0], 1.45, PL[2]], RBH: V3 = [RB[0], 1.6, RB[2]];
const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => { const P: V3 = [0.6, 2.75, 7.4]; return dolly(P, aim(P, [0.15, 1.15, -1.0], 8.0), pushK(f, 0, 0.0009), { fov: 42, roll: 0.03 }); } },
    { f: 76, dur: 30, s: (f) => { const P: V3 = [0.5, 2.65, 7.1]; return dolly(P, aim(P, [0.15, 1.15, -1.0], 7.7), pushK(f, 76, 0.0009, 0.003, 16), { fov: 41, roll: -0.03 }); } },
  ],
  2: [
    { f: 132, s: (f) => { const P: V3 = [3.7, 5.6, 10.8]; return dolly(P, aim(P, [0, 1.2, -0.5], 9), pushK(f, 132, 0.0011), { fov: 56, roll: -0.03 }); } },
    { f: Math.round(W.versus * FPS) - 6, dur: 34, s: (f) => { const P: V3 = [3.2, 2.5, 6.8]; return dolly(P, aim(P, [0.1, 1.3, -0.5], 7.5), pushK(f, Math.round(W.versus * FPS), 0.0011, 0.003, 18), { fov: 54, roll: 0.02 }); } },
  ],
  3: [
    { f: 296, s: (f) => { const P: V3 = [0.15, 1.75, -0.3]; return dolly(P, aim(P, [RB[0] + 0.2, 1.55, RB[2]], 2.7), pushK(f, 296, 0.0012, 0.003, 18), { fov: 50, roll: 0.03 }); } },
    { f: Math.round(W.two * FPS) - 6, dur: 26, s: (f) => { const P: V3 = [0.25, 1.65, -0.25]; return dolly(P, aim(P, [RB[0] + 0.15, 1.45, RB[2]], 2.7), pushK(f, Math.round(W.two * FPS), 0.0012, 0.003, 16), { fov: 60, roll: -0.02 }); } },
  ],
  4: [
    { f: 412, s: (f) => { const P: V3 = [0.4, 3.5, 6.9]; return dolly(P, aim(P, [0.2, 1.0, -1.2], 8.0), pushK(f, 412, 0.0010), { fov: 48, roll: -0.025 }); } },
  ],
  5: [
    { f: 486, s: (f) => { const P: V3 = [PL[0] + 0.15, 1.55, PL[2] + 3.0]; return dolly(P, aim(P, PLH, 3.0), pushK(f, 486, 0.0014, 0.004, 16), { fov: 48, roll: 0.03 }); } },
  ],
  6: [
    { f: 534, s: (f) => { const P: V3 = [RB[0] + 0.9, 1.6, RB[2] + 2.7]; return dolly(P, aim(P, [RB[0] - 0.15, 1.45, RB[2] - 0.4], 3.2), pushK(f, 534, 0.0011, 0.003, 16), { fov: 58, roll: -0.03 }); } },
  ],
  7: [
    { f: 606, s: (f) => { const P: V3 = [0.4, 3.5, 6.9]; return dolly(P, aim(P, [0.1, 1.0, -1.2], 8.0), pushK(f, 606, 0.0010), { fov: 48, roll: 0.025 }); } },
  ],
  8: [
    { f: 724, s: (f) => { const P: V3 = [0.8, 1.8, 8.2]; return dolly(P, aim(P, [0.15, 1.45, 0.5], 7.4), pushK(f, 724, 0.0009), { fov: 50, roll: -0.02 }); } },
    { f: Math.round(W.human * FPS) - 4, dur: 22, s: (f) => { const P: V3 = [0.7, 1.85, 7.6]; return dolly(P, aim(P, [0.2, 1.6, 0.5], 6.9), pushK(f, Math.round(W.human * FPS), 0.0009, 0.003, 16), { fov: 46, roll: 0.03 }); } },
  ],
  9: [
    { f: 856, s: (f) => { const P: V3 = [RB[0] - 0.45, 1.7, RB[2] + 2.75]; return dolly(P, aim(P, [RB[0] - 0.35, 1.6, RB[2]], 2.75), pushK(f, 856, 0.0012, 0.003, 18), { fov: 50, roll: 0.03 }); } },
  ],
  10: [
    { f: 934, s: (f) => { const P: V3 = [0.15, 1.6, 6.6]; return dolly(P, aim(P, [0.2, 1.5, 0.4], 6.0), pushK(f, 934, 0.0009), { fov: 50, roll: -0.03 }); } },
    { f: Math.round(W.send * FPS), dur: 30, s: (f) => { const P: V3 = [0.12, 1.6, 6.3]; return dolly(P, aim(P, [0.2, 1.55, 0.4], 5.8), pushK(f, Math.round(W.send * FPS), 0.0009, 0.003, 20), { fov: 50, roll: 0.02 }); } },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [[F1[0].t1, 0.3], [F1[1].t1, 0.3], [F7[0].t1, 0.35], [F7[1].t1, 0.2], [F7[2].t1, 0.25], [W.wins, 0.25]];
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

/** a ground point at `depth` metres along the view and `nx` (-1..1) across a portrait frame of vertical fov `fov` */
export const placeAt = (pos: V3, look: V3, fov: number, depth: number, nx: number): V3 => {
  const fx = look[0] - pos[0], fz = look[2] - pos[2], n = Math.hypot(fx, fz) || 1, ux = fx / n, uz = fz / n;
  const half = Math.tan((fov * Math.PI) / 360) * (9 / 16) * depth;
  return [pos[0] + ux * depth - uz * half * nx, 0, pos[2] + uz * depth + ux * half * nx];
};



// ---------------- lens ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 5, focus: () => [0, 1.3, 0.5] },
  { f: 132, cInf: 0 },
  { f: 296, cInf: 12, focus: () => [RB[0], 1.9, RB[2]] },
  { f: 412, cInf: 0 },
  { f: 486, cInf: 12, focus: () => [PL[0], 1.6, PL[2]] },
  { f: 534, cInf: 9, focus: () => [RB[0], 1.6, RB[2]] },
  { f: 606, cInf: 0 },
  { f: 724, cInf: 9, focus: () => [PL[0] - 0.1, 1.6, PL[2] - 0.2] },
  { f: 856, cInf: 12, focus: () => [RB[0], 1.9, RB[2]] },
  { f: 934, cInf: 8, focus: () => [-0.9, 1.6, 3.4] },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
