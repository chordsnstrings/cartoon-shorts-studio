// "The Rocket That Took a Boat" (Starship Super Heavy Booster 24 ships to Florida by barge, 12-13 Dec 2026): timeline timed to
// ~/day/barge/voice/words.json (ElevenLabs George, 32.2 s). Places in one scene graph: OCEAN (x -800: open sea, the barge
// voyage), PORT (x 0: the turn basin with a quay, far bank with palms and the giant assembly building), LAND (x 400: the road,
// the wheeled transporter and the black hangar) and BEACH (x 1000: the launch pad seen from the sand at sunset).
// Camera grammar from the bridge short: smootherstep glides, hard cuts on big jumps, every hold creeps in, impact kicks flip
// sign every frame and decay over 7 f.
export const FPS = 30;
export const TOTAL = 1000;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const OCEAN = -800, PORT = 0, LAND = 400, PAD = 1000;

// ---------------- story beats (film seconds, from words.json) ----------------
export const W = {
  rocket: 0.56, sailed: 1.18, florida: 1.77, boat: 2.96,
  two: 3.68, booster: 5.15, barge: 6.32, thousand: 7.12, texas: 8.13,
  name: 9.4, youll: 9.63, thank: 10.31, later: 10.66,
  tug: 11.37, nudged: 11.93, banana: 12.7, river: 13.1, with: 13.78, thirty: 14.02, engines: 14.66, missing: 15.13,
  then: 15.7, robot: 16.0, cart: 16.41, wheels: 17.55, crawled: 18.14, four: 18.72, miles: 19.05, giant: 19.75, black: 20.08, hangar: 20.48,
  nasa: 21.39, posted: 21.84, make: 22.38, home: 23.34, come: 24.14, go: 24.55, often: 24.79, like: 25.37,
  first: 26.27, launch: 26.77, maybe: 27.34, january: 27.93, would: 28.54, watch: 29.14, send: 29.62, space: 30.63, friend: 31.34,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- vehicles ----------------
export const BR = 4.5, BOOST_H = 56; // booster radius / length (body 52 + hot-stage ring 4)
export const BARGE_L = 78, BARGE_W = 22, DECK_Y = 2.2; // barge deck above the water
export const SADDLE = 0.9; // cradle height under the booster
export const BOOST_AXIS_Y = DECK_Y + SADDLE + BR; // booster axis height above the water while on the barge
export const CART_H = 1.6; // transporter deck height above the road
export const CART_AXIS_Y = CART_H + SADDLE + BR;
export const HANG_X = LAND + 150; // hangar front face (door) at this x, door centre z = 0
export const ROAD_Z = 0;
/** port quay edge (the water is z < QUAY_Z) */
export const QUAY_Z = 0;
export const BASIN_Z = -30; // barge centre line in the basin
export const HERO_AT: V3 = [PORT - 31.4, 0, 9.0], BUD_AT: V3 = [PORT - 29.6, 0, 8.3];

/** barge centre (waterline) per shot; heading +x (bow at +x) */
export const bargeAt = (id: number, t: number): { p: V3; yaw: number; vis: boolean; roll: number } => {
  const bob = 0.25 * Math.sin(t * 1.6), roll = 0.012 * Math.sin(t * 1.1);
  if (id === 1) return { p: [PORT - 42 + 3.2 * t, bob, -62], yaw: 0, vis: true, roll };
  if (id === 2 || id === 3) return { p: [OCEAN + 4.0 * (t - 3.35), 0.5 * Math.sin(t * 1.3), 0], yaw: 0, vis: true, roll: 0.025 * Math.sin(t * 1.0) };
  if (id === 4) return { p: [PORT - 10 + 2.6 * (t - 11.3), bob, BASIN_Z], yaw: 0, vis: true, roll };
  if (id === 5) return { p: [PORT + 30 + 2.0 * (t - 13.7), bob, BASIN_Z], yaw: 0, vis: true, roll };
  return { p: [0, -999, 0], yaw: 0, vis: false, roll: 0 };
};
/** transporter (cart) centre on the road; booster rides on it. Shot 6 crawls along the road, shot 7 at the hangar door:
 *  rolls in on "make yourself at home", backs out on "go", rolls in again on "like" */
export const cartX = (id: number, t: number) => {
  if (id === 6) return LAND + 20 + 1.6 * (t - 15.6);
  if (id === 7) {
    const base = HANG_X - 58; // nose ~30 m short of the door: the mat shows first
    const inn = 32 * smooth((t - 21.3) / 2.6), out = -10 * smooth((t - (W.go - 0.15)) / 0.45), in2 = 12 * smooth((t - (W.like - 0.15)) / 0.6);
    return base + inn + out + in2;
  }
  return -9999;
};
export const cartSpeed = (id: number, t: number) => (cartX(id, t + 0.02) - cartX(id, t - 0.02)) / 0.04;

// ---------------- the shots ----------------
export type Light = "day" | "golden" | "indoor" | "space" | "night";
export type Place = "ocean" | "port" | "land" | "beach";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(3.35), light: "day", place: "port", sunAz: 120, sunEl: 40 }, // hook: the barge sails past the quay
  { id: 2, a: F(3.35), b: F(8.75), light: "day", place: "ocean", sunAz: 120, sunEl: 40 }, // the voyage, 1,000 miles of sea
  { id: 3, a: F(8.75), b: F(11.3), light: "day", place: "ocean", sunAz: 110, sunEl: 40 }, // the deckhand: "You'll thank me later"
  { id: 4, a: F(11.3), b: F(13.7), light: "day", place: "port", sunAz: 120, sunEl: 40 }, // tugboats nudge it up the river
  { id: 5, a: F(13.7), b: F(15.6), light: "day", place: "port", sunAz: 140, sunEl: 40 }, // the empty engine end
  { id: 6, a: F(15.6), b: F(21.2), light: "day", place: "land", sunAz: 120, sunEl: 40 }, // the wheeled cart crawls to the hangar
  { id: 7, a: F(21.2), b: F(26.1), light: "day", place: "land", sunAz: 125, sunEl: 40 }, // make yourself at home
  { id: 8, a: F(26.1), b: TOTAL, light: "golden", place: "beach", sunAz: 55, sunEl: 7 }, // first Florida launch? would you watch?
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(3.35);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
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
export const add = (a: V3, x: number, y: number, z: number): V3 => [a[0] + x, a[1] + y, a[2] + z];
/** look point d metres from pos toward a far target (pushK creeps along pos->look, so keep look points near) */
export const aim = (pos: V3, target: V3, d = 9): V3 => { const v = [target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]], L = Math.hypot(...v); return [pos[0] + (v[0] / L) * d, pos[1] + (v[1] / L) * d, pos[2] + (v[2] / L) * d]; };

// camera spots (exported so cast.ts can place people along the view)
export const C1: V3 = [PORT - 95, 3.95, 5.5]; // hook: on the quay, above the two friends, looking along the basin
export const C1T: V3 = [PORT - 34, 1.2, -62]; // hook target: the barge's middle as it passes
export const C3: V3 = [OCEAN + 26, DECK_Y + 1.7, 10.2]; // deckhand CU on the barge deck (moves with the barge)
export const C5: V3 = [PORT + 16, 2.4, 9]; // engine end from the quay
export const C7: V3 = [HANG_X - 58, 3.6, 22]; // the hangar door, 3/4
export const BEACH: V3 = [PAD - 41.1, 0, 329.9]; // the sand between the two friends, looking at the pad
export const C8: V3 = [PAD - 41.6, 1.25, 334.2];

const bargeCam = (id: number, f: number, o: V3, l: V3, fov: number, roll: number, k = 1): Shot => {
  const b = bargeAt(id, f / FPS).p;
  return dolly([b[0] + o[0], o[1], b[2] + o[2]], [b[0] + l[0], l[1], b[2] + l[2]], k, { fov, roll });
};
const cartCam = (id: number, f: number, o: V3, l: V3, fov: number, roll: number, k = 1): Shot => {
  const x = cartX(id, f / FPS);
  return dolly([x + o[0], o[1], ROAD_Z + o[2]], [x + l[0], l[1], ROAD_Z + l[2]], k, { fov, roll });
};

const CAMS: Record<number, Key[]> = {
  1: [ // low on the quay behind the two friends: the barge slides past with the booster on its back
    { f: 0, s: (f) => dolly(C1, aim(C1, C1T, 6), pushK(f, 0, 0.0015, 0.004, 25), { fov: 48, roll: 0.035 }) },
  ],
  2: [ // open sea: from beside the barge (the whole booster), craning up and back to a high wide of a tiny barge on a huge sea
    { f: F(3.35), s: (f) => bargeCam(2, f, [-30, 14, 46], [6, 5, 0], 50, -0.03, pushK(f, F(3.35), 0.002)) },
    { f: F(6.0), dur: 60, s: (f) => bargeCam(2, f, [-90, 120, 170], [10, 0, 0], 44, 0.02) },
  ],
  3: [ // on deck: the deckhand winks; the booster's side fills the background
    { f: F(8.75), s: (f) => { const b = bargeAt(3, f / FPS).p; const p: V3 = [b[0] + (C3[0] - OCEAN), C3[1], b[2] + C3[2]]; return dolly(p, [p[0] - 1.0, DECK_Y + 1.9, p[2] - 3.2], pushK(f, F(8.75), 0.0025, 0.006, 25), { fov: 44, roll: -0.03 }); } },
  ],
  4: [ // the river: tugs nudging the barge, palms on the far bank, the giant building beyond
    { f: F(11.3), s: (f) => bargeCam(4, f, [70, 26, 92], [-4, 4, -4], 48, 0.03, pushK(f, F(11.3), 0.0015)) },
  ],
  5: [ // from the quay at the stern: the open engine end with 33 empty sockets
    { f: F(13.7), s: (f) => bargeCam(5, f, [-46, 6.5, 26], [-28, BOOST_AXIS_Y, 0], 42, -0.03, pushK(f, F(13.7), 0.002, 0.006, 25)) },
  ],
  6: [ // the road: low by the rolling wheels, then up and back to the booster on the cart and the black hangar ahead
    { f: F(15.6), s: (f) => cartCam(6, f, [-8, 0.9, 7.5], [8, 0.9, 3.5], 52, 0.04) },
    { f: F(16.9), dur: 70, s: (f) => cartCam(6, f, [-62, 18, 44], [40, 10, -6], 48, -0.02) },
  ],
  7: [ // the hangar door: the cart noses in, a welcome mat and slippers
    { f: F(21.2), s: (f) => dolly(C7, aim(C7, [HANG_X - 4, 5.5, 0], 8), pushK(f, F(21.2), 0.0012), { fov: 54, roll: 0.03 }) },
  ],
  8: [ // sunset beach: the two friends in chairs, the booster standing at the pad far away
    { f: F(26.1), s: (f) => dolly(C8, aim(C8, [PAD, 30, -70], 6), pushK(f, F(26.1), 0.0012), { fov: 38, roll: 0.02 }) },
    { f: F(29.0), dur: 26, s: (f) => { const p = add(C8, 0.12, 0.05, -1.2); return dolly(p, aim(p, [PAD, 30, -70], 6), pushK(f, F(29.0), 0.002), { fov: 44, roll: -0.02 }); } },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [[W.boat, 0.6], [W.thank, 0.3], [W.missing, 0.4], [W.go, 0.4], [W.like, 0.3], [W.january, 0.3]];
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
  { f: 0, cInf: 0 },
  { f: F(3.35), cInf: 0 },
  { f: F(8.75), cInf: 12, focus: (f) => { const b = bargeAt(3, f / FPS).p; return [b[0] + (C3[0] - OCEAN) - 0.8, DECK_Y + 1.9, b[2] + C3[2] - 2.6]; } },
  { f: F(11.3), cInf: 0 },
  { f: F(15.6), cInf: 8 },
  { f: F(16.9), dur: 40, cInf: 0 },
  { f: F(21.2), cInf: 0 },
  { f: F(26.1), cInf: 6, focus: () => add(BEACH, 0, 1.6, 0) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
