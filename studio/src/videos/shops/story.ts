// "Three AIs Ran Real Shops": timeline timed to pipeline/stories/shops/words.json (ElevenLabs George, 35.3 s incl. tail).
// One place: the snowy twilight Christmas market (market short's DREAM set: glowing huts, fairy lights, the big tree).
// Three robot shopkeepers: BUSY (orange apron), LOUD (red, megaphone), LAZY (blue, deckchair + night cap).
// Camera grammar from the bridge short: smootherstep glides 18-40 f, hard cuts on big jumps, every hold creeps in,
// impact kicks flip sign every frame and decay over 7 f.
export const FPS = 30;
export const TOTAL = 1050;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };

// ---------------- story beats (film seconds, ElevenLabs alignment, whisper-checked) ----------------
export const W = {
  three: 0.53, ran: 1.27, fifteen: 1.53, real: 2.14, all: 3.78, lost: 4.53, money: 4.84, each: 5.37, thousand: 6.69, dollars: 7.12,
  busy: 7.92, made: 8.53, every: 9.09, sale: 9.39, then: 10.41, blew: 10.61, ads: 11.48, its: 12.85, santa: 13.67, hotline: 14.06,
  hung: 14.53, toddler: 15.09, understand: 15.99, loud: 17.1, yelled: 17.59, were: 18.08, crushing: 18.51, it: 19.05, with: 19.59,
  zero: 19.76, orders: 20.26, promised: 21.13, twentyfour: 21.54, santa2: 22.51, delivery: 22.9, before: 23.62, hiring: 23.95,
  single: 24.42, santa3: 24.78, and: 25.75, winner: 25.9, lazy: 26.66, zero2: 27.39, sales: 27.98, lost2: 29.14, least: 29.57,
  would: 30.56, shop: 32.05, send: 32.61, boss: 33.44,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
/** legacy hall layout of the market set (build.ts still exports buildHall; not built in this short) */
export const HALL = { x0: -14, x1: 14, z0: -24, z1: 8, eave: 6.2, ridge: 8.6 };
export type Hut = { x: number; z: number; ry: number };
export const HUTS: Hut[] = [];
export const BUCKETS: { x: number; z: number; col: string; puddle?: number; period: number; hit: number }[] = [];
/** the market */
export const DREAM_X = 400;
export const DREAM_HUTS: Hut[] = (() => {
  const out: Hut[] = [];
  for (let i = 0; i < 5; i++) { out.push({ x: DREAM_X - 5.2, z: -2 - i * 3.4, ry: Math.PI / 2 }); out.push({ x: DREAM_X + 5.2, z: -2 - i * 3.4, ry: -Math.PI / 2 }); }
  return out;
})();
export const TREE: V3 = [DREAM_X, 0, -21];
const X = DREAM_X;
/** the trophy lands in the lazy robot's lap */
export const TROPHY_LAND = W.winner + 0.32;

// ---------------- shots ----------------
export type Light = "indoor" | "night";
export type ShotDef = { id: number; a: number; b: number; light: Light; sunAz?: number; sunEl?: number };
export const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(5.3), light: "night" },        // hook: money flies out of all three shops; busy + loud grab, lazy sleeps
  { id: 2, a: F(5.3), b: F(7.7), light: "night" },   // a money sack drops to each: a thousand dollars
  { id: 3, a: F(7.7), b: F(12.6), light: "night" },  // busy: sale after sale ... then throws it all at an ad billboard
  { id: 4, a: F(12.6), b: F(16.9), light: "night" }, // busy as AI Santa on the phone; toddler babble; hangs up
  { id: 5, a: F(16.9), b: F(20.9), light: "night" }, // loud with the megaphone: we're crushing it ... tumbleweed
  { id: 6, a: F(20.9), b: F(25.5), light: "night" }, // loud promises fast Santa delivery: the Santa throne is empty
  { id: 7, a: F(25.5), b: F(30.3), light: "night" }, // lazy asleep in a deckchair: a trophy lands in its lap
  { id: 8, a: F(30.3), b: TOTAL, light: "night" },   // the three in a row: would you let an AI run your shop?
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(5.3);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
/** legacy (market hall shutters): never down in this short */
export const shutterAt = (_id: number, _hut: number, _t: number) => 0;

// ---------------- placement ----------------
/** a ground point at `depth` metres along the view and `nx` (-1..1) across a portrait frame of vertical fov `fov` */
export const placeAt = (pos: V3, look: V3, fov: number, depth: number, nx: number): V3 => {
  const fx = look[0] - pos[0], fz = look[2] - pos[2], n = Math.hypot(fx, fz) || 1, ux = fx / n, uz = fz / n;
  const half = Math.tan((fov * Math.PI) / 360) * (9 / 16) * depth;
  return [pos[0] + ux * depth - uz * half * nx, 0, pos[2] + uz * depth + ux * half * nx];
};
/** a look point d metres out from pos toward target */
export const aim = (pos: V3, target: V3, d: number): V3 => { const v = target.map((x, i) => x - pos[i]), n = Math.hypot(...v) || 1; return pos.map((x, i) => x + (v[i] / n) * d) as V3; };

// cameras + who stands where (cast positions derive from the shot cameras so they always sit in frame)
// hut fronts: left row faces +x at x = X - 4.25, right row faces -x at x = X + 4.25; huts at z = -2 - 3.4 i
const P1: V3 = [X + 0.15, 1.4, 2.9], L1 = aim(P1, [X, 1.2, -2.0], 5), FOV1 = 46;
/** the group in the aisle (hook, sacks, ending) */
export const G_BUSY = placeAt(P1, L1, FOV1, 4.6, -0.56), G_LAZY = placeAt(P1, L1, FOV1, 5.3, 0.03), G_LOUD = placeAt(P1, L1, FOV1, 4.6, 0.56);
const P2: V3 = [X + 0.3, 1.25, 3.3], L2 = aim(P2, [X, 1.25, -2.0], 5), FOV2 = 52;
const P3: V3 = [X - 0.4, 1.5, -3.3], L3 = aim(P3, [X - 4.25, 1.15, -5.5], 5), FOV3 = 48;
export const BUSY3 = placeAt(P3, L3, FOV3, 3.25, -0.22), AD3 = placeAt(P3, L3, FOV3, 4.3, 0.56);
const P4: V3 = [X - 0.3, 1.4, -7.5], L4 = aim(P4, [X - 4.25, 1.1, -5.5], 5), FOV4 = 52;
export const BUSY4 = placeAt(P4, L4, FOV4, 3.35, 0.24), KID4 = placeAt(P4, L4, FOV4, 3.0, -0.42);
const P5: V3 = [X + 0.4, 1.5, -3.3], L5 = aim(P5, [X + 4.25, 1.15, -5.5], 5), FOV5 = 50;
export const LOUD5 = placeAt(P5, L5, FOV5, 3.35, -0.3);
const P5b: V3 = [X + 0.9, 0.62, -2.2], L5b = aim(P5b, [LOUD5[0], 0.95, LOUD5[2]], 5), FOV5b = 56;
/** tumbleweed path (ground, across the low wide) */
export const TUMBLE_A = placeAt(P5b, L5b, FOV5b, 2.0, -1.35), TUMBLE_B = placeAt(P5b, L5b, FOV5b, 2.0, 1.35);
const P6: V3 = [X + 0.5, 1.5, -7.6], L6 = aim(P6, [X + 4.25, 1.15, -5.6], 5), FOV6 = 52;
export const LOUD6 = placeAt(P6, L6, FOV6, 3.0, -0.24), THRONE6 = placeAt(P6, L6, FOV6, 3.3, 0.45);
const P7: V3 = [X - 0.45, 1.35, -7.0], L7 = aim(P7, [X - 4.25, 1.0, -8.8], 5), FOV7 = 50;
export const LAZY7 = placeAt(P7, L7, FOV7, 3.0, 0.06), BOX7 = placeAt(P7, L7, FOV7, 3.45, 0.55);
const P8: V3 = [X - 0.1, 1.4, 3.6], L8 = aim(P8, [X, 1.0, -2.2], 5), FOV8 = 41;

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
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
/** creep toward the look point (look kept ~4-9 m out so the creep stays small) */
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });

const CAMS: Record<number, Key[]> = {
  1: [
    // the payoff first: bills fly out of the market, busy + loud grab at them, lazy snoozes in the middle
    { f: 0, s: (f) => dolly(P1, L1, pushK(f, 0, 0.0018), { fov: FOV1, roll: 0.03 }) },
    { f: F(W.lost - 0.1), dur: 14, s: (f) => dolly(P1, L1, pushK(f, F(W.lost), 0.0018, 0.007, 22), { fov: FOV1, roll: -0.04 }) },
  ],
  2: [
    { f: F(5.3), s: (f) => dolly(P2, L2, pushK(f, F(5.3), 0.0022), { fov: FOV2, roll: -0.02 }) },
    { f: F(W.thousand - 0.1), dur: 14, s: (f) => dolly(P2, L2, pushK(f, F(W.thousand), 0.0022, 0.006, 20), { fov: FOV2, roll: 0.03 }) },
  ],
  3: [
    { f: F(7.7), s: (f) => dolly(P3, L3, pushK(f, F(7.7), 0.0011), { fov: FOV3, roll: 0.02 }) },
    { f: F(W.blew - 0.1), dur: 18, s: (f) => { const L = aim(P3, [AD3[0], 1.2, AD3[2]], 5); const Lm = L3.map((v, i) => v + (L[i] - v) * 0.3) as V3; return dolly(P3, Lm, pushK(f, F(W.blew), 0.0011, 0.004, 22), { fov: FOV3, roll: -0.03 }); } },
  ],
  4: [
    { f: F(12.6), s: (f) => dolly(P4, L4, pushK(f, F(12.6), 0.0011), { fov: FOV4, roll: -0.02 }) },
    { f: F(W.hung - 0.1), dur: 12, s: (f) => dolly(P4, L4, pushK(f, F(W.hung), 0.0011, 0.005, 20), { fov: FOV4, roll: 0.03 }) },
  ],
  5: [
    { f: F(16.9), s: (f) => dolly(P5, L5, pushK(f, F(16.9), 0.0011), { fov: FOV5, roll: 0.02 }) },
    { f: F(W.crushing - 0.1), dur: 12, s: (f) => dolly(P5, L5, pushK(f, F(W.crushing), 0.0011, 0.005, 20), { fov: FOV5, roll: -0.04 }) },
    // "with zero orders": cut low and wide - an empty counter, a tumbleweed rolls past
    { f: F(W.with - 0.08), cut: true, s: (f) => dolly(P5b, L5b, pushK(f, F(W.with), 0.0018), { fov: FOV5b, roll: 0.0 }) },
  ],
  6: [
    { f: F(20.9), s: (f) => dolly(P6, L6, pushK(f, F(20.9), 0.0011), { fov: FOV6, roll: -0.02 }) },
    { f: F(W.before - 0.1), dur: 26, s: (f) => { const L = aim(P6, [THRONE6[0], 1.15, THRONE6[2]], 5); const Lm = L6.map((v, i) => v + (L[i] - v) * 0.35) as V3; return dolly(P6, Lm, pushK(f, F(W.before), 0.0011, 0.003, 22), { fov: FOV6, roll: 0.03 }); } },
  ],
  7: [
    { f: F(25.5), s: (f) => dolly(P7, L7, pushK(f, F(25.5), 0.0011), { fov: FOV7, roll: 0.02 }) },
    { f: F(TROPHY_LAND - 0.12), dur: 12, s: (f) => dolly(P7, L7, pushK(f, F(TROPHY_LAND), 0.0011, 0.004, 18), { fov: FOV7, roll: -0.03 }) },
  ],
  8: [
    { f: F(30.3), s: (f) => dolly(P8, L8, pushK(f, F(30.3), 0.002), { fov: FOV8, roll: 0.02 }) },
    { f: F(W.send - 0.1), dur: 24, s: (f) => dolly(P8, L8, pushK(f, F(W.send), 0.0014, 0.004, 22), { fov: FOV8, roll: -0.02 }) },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [W.lost + 0.02, 0.6], [W.thousand + 0.05, 0.35], [W.ads + 0.02, 0.45], [W.hung + 0.02, 0.5], [W.crushing + 0.02, 0.4], [W.zero + 0.02, 0.35], [TROPHY_LAND, 0.7],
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
const eyes = (p: V3, dy = 1.3): (() => V3) => () => [p[0], p[1] + dy, p[2]];
export const DOF: Dof[] = [
  { f: 0, cInf: 0 },
  { f: F(5.3), cInf: 5, focus: eyes(G_LAZY) },
  { f: F(7.7), cInf: 10, focus: eyes(BUSY3) },
  { f: F(12.6), cInf: 9, focus: eyes(BUSY4) },
  { f: F(16.9), cInf: 10, focus: eyes(LOUD5) },
  { f: F(W.with - 0.08), cInf: 4, focus: eyes(LOUD5, 0.6) },
  { f: F(20.9), cInf: 8, focus: eyes(LOUD6) },
  { f: F(25.5), cInf: 10, focus: eyes(LAZY7, 1.0) },
  { f: F(30.3), cInf: 4, focus: eyes(G_LAZY) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
