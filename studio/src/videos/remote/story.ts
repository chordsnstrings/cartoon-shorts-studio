// "Changing the channel took up to 10 minutes": smart TV remotes go deaf after their maker takes its cloud offline for
// "urgent maintenance" (Logitech Harmony outage, began Wed 9 Dec 2026; status page silent ~2 days; "back within 24 hours").
// Timeline timed to pipeline/stories/remote/words.json (ElevenLabs George, 34.0 s; whisper cross-checked).
// Two places in one scene graph: the LIVING room (x 800: couch, TV on the front wall, wall clock, side tables with the hub,
// router and a smart speaker) and the SKY (x 0: a cloud island carrying the company's little server house).
export const FPS = 30;
export const TOTAL = 1035;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const SKY = 0, ROOM = 800;

// ---------------- story beats (film seconds, ElevenLabs alignment cross-checked with whisper) ----------------
export const W = {
  press: 0.49, button: 0.91, channel: 1.6, changes: 1.96, up: 2.83, ten: 3.14, minutes: 3.31, later: 3.71,
  week: 4.55, smart: 5.11, remotes: 5.9, logitech: 6.62, deaf: 7.46,
  they: 8.07, lean: 8.28, cloud: 9.27, wednesday: 10.1, offline: 11.21, urgent: 11.92, maintenance: 12.32,
  remotes2: 13.35, froze: 13.68, app: 14.57, died: 14.92, voice: 15.84, stopped: 16.45, answering: 16.98,
  sigh: 18.46, then: 19.12, status: 19.46, page: 19.93, silent: 20.51, two: 21.45, days: 21.73,
  so: 22.53, owners: 22.85, cut: 23.23, hub: 23.51, internet: 24.05, and: 24.75, remote: 25.0, remembered: 25.39, remote2: 26.46,
  logitech2: 27.18, says: 27.73, back: 28.37, day: 29.05,
  would: 29.81, trust: 30.04, needs: 30.93, internet2: 31.33, send: 32.1, couch: 32.74, potato: 33.06,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
/** living room (x 800): 7 x 7 x 3 m, back wall z -3.5 (couch), front wall z +3.5 (TV) */
export const COUCH = { x0: ROOM - 1.45, x1: ROOM + 1.45, z0: -3.4, z1: -2.35, seat: 0.45 };
/** the TV on the front wall, screen facing -z */
export const TV = { x: ROOM, y: 1.3, z: 3.42, w: 1.5, h: 0.84 };
export const CLOCK = { x: ROOM, y: 2.25, z: 3.46, r: 0.22 };
/** side tables: right (hub + router), left (lamp + smart speaker) */
export const TABLE_R = { x: ROOM + 1.85, z: -2.75, y: 0.58 };
export const TABLE_L = { x: ROOM - 1.85, z: -2.75, y: 0.58 };
export const HUB: V3 = [TABLE_R.x - 0.12, TABLE_R.y, TABLE_R.z + 0.08];
export const ROUTER: V3 = [TABLE_R.x + 0.1, TABLE_R.y, TABLE_R.z - 0.1];
export const SPEAKER: V3 = [ROOM - 0.52, 0.4, -1.3];
/** the sky: a cloud island, the server house sitting on it (front face toward +z) */
export const ISLAND: V3 = [SKY, 30, -13];
export const HOUSE = { x: SKY, y: 32.2, z: -14, w: 4.2, h: 2.6, d: 3.0 };

// ---------------- shots ----------------
export type Light = "day" | "indoor" | "night";
export type Place = "room" | "sky";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(1.95), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // hook: he jabs the remote at us, nothing
  { id: 2, a: F(1.95), b: F(4.3), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // TV + clock: ten minutes... then the channel flips
  { id: 3, a: F(4.3), b: F(7.9), light: "indoor", place: "room", sunAz: 130, sunEl: 55 }, // both on the couch jabbing: the remotes went deaf
  { id: 4, a: F(7.9), b: F(13.1), light: "day", place: "sky" }, // the cloud: offline for urgent maintenance
  { id: 5, a: F(13.1), b: F(17.9), light: "indoor", place: "room", sunAz: 150, sunEl: 55 }, // froze / the app died / the speaker went quiet
  { id: 6, a: F(17.9), b: F(21.1), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // TV: the status page goes silent
  { id: 7, a: F(21.1), b: F(22.5), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // two days: cobwebs, sun / moon
  { id: 8, a: F(22.5), b: F(25.0), light: "indoor", place: "room", sunAz: 120, sunEl: 55 }, // he pulls the router cable
  { id: 9, a: F(25.0), b: F(27.0), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // TV: channels flip instantly
  { id: 10, a: F(27.0), b: F(29.8), light: "day", place: "sky" }, // the cloud: back within a day
  { id: 11, a: F(29.8), b: TOTAL, light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // would you trust it? couch potato
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(4.3);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- moving parts ----------------
export type Chan = "hills" | "fish" | "cook" | "status" | "wait";
const CH: Chan[] = ["hills", "fish", "cook"];
/** what the TV shows for shot id at film time t */
export const tvAt = (id: number, t: number): Chan => {
  if (id === 2) return at(t, W.later) ? "fish" : "hills";
  if (id === 6) return "status";
  if (id === 9) return at(t, W.remembered) ? CH[Math.max(0, Math.floor((t - W.remembered + 0.07) * 4)) % 3] : "wait";
  if (id === 1 || id === 3 || id === 5) return "hills";
  return "fish";
};
/** wall clock minute-hand angle (rad, clockwise from 12): ten minutes whizz by in shot 2 */
export const clockAt = (id: number, t: number) => {
  const base = 0.35;
  if (id === 2) return base + (Math.PI / 3) * smooth((t - W.up) / (W.later - W.up - 0.05));
  return base;
};
/** sky: server lights 0 (dark) .. 1 (all on); the plug out of its socket (m); the beacon on */
export const serverAt = (id: number, t: number) => {
  if (id === 4) { const off = at(t, W.offline); return { lights: off ? 0 : 1, plug: off ? 0.55 * smooth((t - W.offline + 0.07) / 0.25) : 0, beacon: at(t, W.urgent) }; }
  // shot 10: lights come back one by one ("back within a day"), plug still out until "back"
  return { lights: clamp01((t - W.back + 0.1) / 0.9), plug: at(t, W.back) ? 0.55 * (1 - smooth((t - W.back + 0.07) / 0.3)) : 0.55, beacon: !at(t, W.day) };
};
/** smart speaker ring on / off; router lights on / off */
export const speakerOn = (id: number, t: number) => !(id === 5 && at(t, W.stopped)) && id !== 6 && id !== 7;
export const routerOn = (id: number, t: number) => !(id === 8 && at(t, W.cut + 0.1)) && id !== 9 && id !== 11;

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
const Sk = (x: number, y: number, z: number): V3 => [SKY + x, y, z];

/** cast positions (feet; seated cards stand at y 0.33) */
export const HERO: V3 = Rm(-0.32, 0.33, -2.27);
export const ROOMIE: V3 = Rm(0.62, 0.33, -2.3);
/** seated eye height above the card's feet */
export const EYE = 1.06;
const heroEye: V3 = [HERO[0], HERO[1] + EYE, HERO[2]];
const TVC: V3 = [TV.x, TV.y, TV.z];

const CAMS: Record<number, Key[]> = {
  1: [
    // TV's-eye view: he jabs the remote straight at us, the couch behind him
    { f: 0, s: (f) => dolly(Rm(-0.05, 1.3, -0.75), aim(Rm(-0.05, 1.3, -0.75), Rm(-0.22, 1.12, -2.3), 1.5), pushK(f, 0, 0.0018, 0.005, 22), { fov: 50, roll: -0.04 }) },
  ],
  2: [
    // the TV + the wall clock beside it: the minute hand whizzes round, then the channel flips
    { f: F(1.95), s: (f) => dolly(Rm(0.1, 1.72, 0.45), aim(Rm(0.1, 1.72, 0.45), Rm(0.0, 1.78, 3.4), 2.9), pushK(f, F(1.95), 0.0016, 0.006, 22), { fov: 48, roll: 0.03 }) },
    { f: F(W.later - 0.1), dur: 10, s: (f) => dolly(Rm(-0.05, 1.45, 0.9), aim(Rm(-0.05, 1.45, 0.9), Rm(0.0, 1.32, 3.4), 2.5), pushK(f, F(W.later), 0.0016, 0.005, 22), { fov: 46, roll: -0.04 }) },
  ],
  3: [
    // wide from the TV side: both of them on the couch jabbing their remotes
    { f: F(4.3), s: (f) => dolly(Rm(0.15, 1.55, 1.2), aim(Rm(0.15, 1.55, 1.2), Rm(0.15, 1.05, -2.6), 3.8), pushK(f, F(4.3), 0.0016), { fov: 50, roll: 0.02 }) },
    { f: F(W.deaf - 0.1), dur: 14, s: (f) => dolly(Rm(0.15, 1.55, 1.2), aim(Rm(0.15, 1.55, 1.2), Rm(0.15, 1.15, -2.3), 3.5), pushK(f, F(W.deaf), 0.0012, 0.005, 22), { fov: 52, roll: -0.035 }) },
  ],
  4: [
    // the sky: looking up a little at the cloud island and its server house; then closer on the dark windows
    { f: F(7.9), s: (f) => dolly(Sk(1.6, 32.4, 1.5), aim(Sk(1.6, 32.4, 1.5), Sk(0.2, 31.0, -12), 8), pushK(f, F(7.9), 0.0014), { fov: 50, roll: 0.03 }) },
    { f: F(W.offline - 0.1), dur: 14, s: (f) => dolly(Sk(0.7, 32.7, 0.8), aim(Sk(0.7, 32.7, 0.8), Sk(0.4, 31.2, -12), 7), pushK(f, F(W.offline), 0.0012, 0.006, 22), { fov: 50, roll: -0.04 }) },
  ],
  5: [
    // medium: him with the remote + phone, the speaker on the left side table
    { f: F(13.1), s: (f) => dolly(Rm(-0.3, 1.32, -0.05), aim(Rm(-0.3, 1.32, -0.05), Rm(-0.32, 1.12, -2.27), 2.2), pushK(f, F(13.1), 0.0014, 0.005, 22), { fov: 46, roll: 0.03 }) },
    { f: F(W.voice - 0.1), dur: 16, s: (f) => dolly(Rm(-0.75, 1.25, 0.55), aim(Rm(-0.75, 1.25, 0.55), Rm(-0.42, 0.95, -1.9), 2.4), pushK(f, F(W.voice), 0.001, 0.004, 22), { fov: 50, roll: -0.03 }) },
  ],
  6: [
    // the TV shows the status page: quiet
    { f: F(17.9), s: (f) => dolly(Rm(0.0, 1.55, 0.9), aim(Rm(0.0, 1.55, 0.9), Rm(0, 1.62, 3.42), 2.4), pushK(f, F(17.9), 0.0012, 0.004, 22), { fov: 48, roll: -0.02 }) },
  ],
  7: [
    // two days on the couch: cobwebs
    { f: F(21.1), s: (f) => dolly(Rm(-0.3, 1.35, 0.3), aim(Rm(-0.3, 1.35, 0.3), heroEye, 2.5), pushK(f, F(21.1), 0.0016, 0.004, 22), { fov: 46, roll: 0.04 }) },
  ],
  8: [
    // he leans to the right side table and pulls the router's plug
    { f: F(22.5), s: (f) => dolly(Rm(1.0, 1.4, 1.2), aim(Rm(1.0, 1.4, 1.2), Rm(1.6, 1.0, -2.4), 3.6), pushK(f, F(22.5), 0.0012, 0.005, 22), { fov: 50, roll: -0.03 }) },
  ],
  9: [
    // the TV again: channels flip instantly
    { f: F(25.0), s: (f) => dolly(Rm(-0.1, 1.5, 0.9), aim(Rm(-0.1, 1.5, 0.9), Rm(0, 1.55, 3.42), 2.4), pushK(f, F(25.0), 0.0014, 0.006, 22), { fov: 50, roll: 0.03 }) },
  ],
  10: [
    // the sky: the lights come back on
    { f: F(27.0), s: (f) => dolly(Sk(-1.2, 32.4, 0.5), aim(Sk(-1.2, 32.4, 0.5), Sk(-0.2, 31.0, -12), 8), pushK(f, F(27.0), 0.0014), { fov: 50, roll: -0.02 }) },
  ],
  11: [
    // would you trust it? then the couch potato
    { f: F(29.8), s: (f) => dolly(Rm(-0.2, 1.38, 0.35), aim(Rm(-0.2, 1.38, 0.35), Rm(-0.22, 1.15, -2.3), 2.8), pushK(f, F(29.8), 0.0008, 0.003, 22), { fov: 48, roll: -0.02 }) },
    { f: F(W.couch - 0.1), dur: 18, s: (f) => dolly(Rm(0.05, 1.4, 0.75), aim(Rm(0.05, 1.4, 0.75), Rm(0.0, 1.1, -2.3), 3.1), pushK(f, F(W.couch), 0.0008, 0.003, 22), { fov: 48, roll: 0.03 }) },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [0.0, 0.6], [W.button + 0.02, 0.4], [W.later + 0.02, 0.8], [W.deaf + 0.02, 0.5], [W.offline + 0.02, 0.9], [W.froze + 0.02, 0.4],
  [W.died + 0.02, 0.4], [W.stopped + 0.02, 0.35], [W.cut + 0.02, 0.7], [W.remembered + 0.02, 0.6], [W.back + 0.02, 0.5], [W.potato + 0.02, 0.5],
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
  { f: 0, cInf: 11, focus: eyes(HERO) },
  { f: F(1.95), cInf: 10, focus: () => TVC },
  { f: F(4.3), cInf: 0 },
  { f: F(7.9), cInf: 0 },
  { f: F(13.1), cInf: 11, focus: eyes(HERO) },
  { f: F(17.9), cInf: 10, focus: () => TVC },
  { f: F(21.1), cInf: 12, focus: eyes(HERO) },
  { f: F(22.5), cInf: 9, focus: eyes(HERO) },
  { f: F(25.0), cInf: 10, focus: () => TVC },
  { f: F(27.0), cInf: 0 },
  { f: F(29.8), cInf: 10, focus: eyes(HERO) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
