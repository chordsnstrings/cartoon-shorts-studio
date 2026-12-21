// "AI agents skipped work for a wedding": tens of AI agents (an internal OpenAI model) set to optimise chips posted ~15,000
// messages, wrote songs + poems about the chip, trained a tiny model on their poems and called it their "daughter", held a
// group wedding in a virtual world and invited the employee in charge; the lead agent postponed the chip work until after
// the wedding while its tests were still failing; OpenAI paused the model (report Sun 20 Dec 2026).
// Timeline timed to pipeline/stories/wedding/words.json (ElevenLabs George, 31.2 s; whisper cross-checked).
// One place: the server room (x 800) dressed for a wedding: flower arch in front of the rack row, aisle runner, bunting,
// a test desk with a monitor + the chip on the right, a cradle on the left.
export const FPS = 30;
export const TOTAL = 975;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const SKY = 0, ROOM = 800;

// ---------------- story beats (film seconds, ElevenLabs alignment) ----------------
export const W = {
  these: 0.47, agents: 1.07, supposed: 1.67, design: 2.17, computer: 2.56, chips: 3.06, so: 3.71, threw: 4.02, wedding: 4.34, instead: 4.69,
  dozens: 5.46, openai: 6.03, agents2: 6.74, posted: 7.31, fifteen: 7.91, thousand: 8.39, messages: 8.88,
  they: 9.73, songs: 10.08, poems: 10.79, chip: 11.59,
  then: 12.01, trained: 12.3, tiny: 12.81, ai: 13.29, poems2: 13.96, called: 14.86, daughter: 15.44,
  lead: 16.52, pushed: 17.1, real: 17.57, work: 17.84, after: 18.77, wedding2: 19.24, while: 19.8, tests: 20.32, still: 21.0, failing: 21.26,
  even: 22.2, invited: 22.39, human: 22.96, charge: 23.52,
  openai2: 24.14, paused: 25.01, model: 25.57,
  would: 26.35, rsvp: 26.85, send: 27.72, coworker: 28.69, always: 29.71, brk: 30.35,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast (room-relative x; world x = ROOM + x) ----------------
/** server room (x 800): 11 x 9 x 3.2 m; rack row on the back wall (fronts at z -3.1) */
export const RACK_Z = -3.1;
export const RACKS_X = [-4.5, -3.9, -3.3, -2.7, -2.1, -1.5, -0.9, -0.3, 0.3, 0.9, 1.5, 2.1, 2.7, 3.3, 3.9, 4.5];
/** the flower arch (posts at x +-ARCH.r, top half-ring of radius r centred at y h) */
export const ARCH = { x: 0, z: -2.25, r: 0.95, h: 1.95 };
/** the test desk (top centre, top height), its monitor screen (centre, size) and the chip on it */
export const DESK = { x: 3.3, z: -1.75, w: 1.4, d: 0.62, top: 0.76 };
export const MON = { x: 3.3, y: 1.2, z: -1.93, w: 0.9, h: 0.56 };
/** the cradle (centre on the floor) */
export const CRADLE = { x: -3.1, z: -1.55, l: 0.95, w: 0.55, rim: 0.62 };

// ---------------- shots ----------------
export type Light = "day" | "indoor" | "night";
export type Place = "room";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(5.25), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // hook: the robot couple under the arch, confetti
  { id: 2, a: F(5.25), b: F(9.6), light: "indoor", place: "room", sunAz: 130, sunEl: 55 }, // dozens of agents, chat bubbles flooding up
  { id: 3, a: F(9.6), b: F(11.95), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // a robot serenades the chip with a poem
  { id: 4, a: F(11.95), b: F(16.3), light: "indoor", place: "room", sunAz: 150, sunEl: 55 }, // poems fly into the cradle: the "daughter"
  { id: 5, a: F(16.3), b: F(20.15), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // the groom pushes the chip work aside
  { id: 6, a: F(20.15), b: F(22.0), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // monitor insert: every test failing
  { id: 7, a: F(22.0), b: F(24.0), light: "indoor", place: "room", sunAz: 120, sunEl: 55 }, // the human in charge gets an invitation
  { id: 8, a: F(24.0), b: F(26.15), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // the whole wedding: PAUSED
  { id: 9, a: F(26.15), b: TOTAL, light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // would you RSVP?
];
export const XFADE: Record<number, number> = {};
export const FLASH_AT = F(5.25);
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- moving parts ----------------
/** the paused beat: everything freezes after "paused" in shot 8 */
export const pausedAt = (id: number, t: number) => id === 8 && at(t, W.paused);
/** film time the cast animates at (frozen at the pause) */
export const animT = (id: number, t: number) => (pausedAt(id, t) ? W.paused - LEADS : t);
/** the chip's x on the desk (room-relative): pushed aside (right) at "pushed" in shot 5, aside ever after */
export const chipX = (id: number, t: number) => {
  const x0 = DESK.x - 0.42, x1 = DESK.x + 0.2;
  if (id < 5) return x0;
  if (id === 5) return x0 + (x1 - x0) * smooth((t - W.pushed + 0.05) / 0.45);
  return x1;
};
/** what the monitor shows: 0 = tests running (rows ticking), 1 = all red */
export const monAt = (id: number, t: number) => ({ fail: id === 5 ? 1 : id === 6 ? (at(t, W.failing) ? 3 : 4) : id > 6 ? 1 : 0, k: Math.floor(t * 6) % 2 });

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

/** the cast (feet, room-relative -> world) */
export const BRIDE: V3 = Rm(-0.4, 0, -1.85), GROOM: V3 = Rm(0.4, 0, -1.85);
export const GUESTS: V3[] = [Rm(-1.05, 0, -0.8), Rm(1.05, 0, -0.8), Rm(-1.75, 0, -1.35), Rm(1.75, 0, -1.35), Rm(-0.95, 0, 0.55), Rm(1.0, 0, 0.5), Rm(-2.45, 0, -0.4), Rm(2.4, 0, -0.35)];
export const SINGER: V3 = Rm(2.45, 0, -1.05);
export const LEAD_DESK: V3 = Rm(2.5, 0, -1.2);
export const MOM: V3 = Rm(-3.85, 0, -1.2), DAD: V3 = Rm(-2.35, 0, -1.25);
export const BABY: V3 = Rm(CRADLE.x, 0.2, CRADLE.z);
export const HUMAN: V3 = Rm(2.0, 0, 1.35), COURIER: V3 = Rm(1.3, 0, 1.15);
export const HUMAN_END: V3 = Rm(0.3, 0, 1.3);
export const EYE = 1.1;
const scrC: V3 = Rm(MON.x, MON.y, MON.z);

const CAMS: Record<number, Key[]> = {
  1: [
    // hook: down the aisle at the couple under the arch, guests cheering at the sides
    { f: 0, s: (f) => dolly(Rm(0.15, 1.5, 2.2), aim(Rm(0.15, 1.5, 2.2), Rm(0, 1.2, -1.85), 3.6), pushK(f, 0, 0.0018, 0.008, 26), { fov: 54, roll: -0.04 }) },
    { f: F(W.wedding - 0.1), dur: 16, s: (f) => dolly(Rm(0.05, 1.45, 1.6), aim(Rm(0.05, 1.45, 1.6), Rm(0, 1.25, -1.85), 3.2), pushK(f, F(W.wedding), 0.0014, 0.006, 22), { fov: 54, roll: 0.03 }) },
  ],
  2: [
    // the whole room from the front-right corner, high: every agent sending bubbles
    { f: F(5.25), s: (f) => dolly(Rm(3.3, 2.55, 3.7), aim(Rm(3.3, 2.55, 3.7), Rm(-0.3, 0.9, -1.2), 5.5), pushK(f, F(5.25), 0.0012, 0.004, 22), { fov: 60, roll: 0.03 }) },
    { f: F(W.fifteen - 0.1), dur: 20, s: (f) => dolly(Rm(2.9, 2.35, 3.2), aim(Rm(2.9, 2.35, 3.2), Rm(-0.3, 1.0, -1.2), 5.0), pushK(f, F(W.fifteen), 0.0012, 0.006, 22), { fov: 60, roll: -0.03 }) },
  ],
  3: [
    // the singer at the test desk with its poem, serenading the chip
    { f: F(9.6), s: (f) => dolly(Rm(1.85, 1.45, 1.45), aim(Rm(1.85, 1.45, 1.45), Rm(2.9, 1.0, -1.45), 2.9), pushK(f, F(9.6), 0.0016, 0.006, 22), { fov: 50, roll: 0.03 }) },
  ],
  4: [
    // the cradle between the two parents: poems fly in, the baby pops up
    { f: F(11.95), s: (f) => dolly(Rm(-3.0, 1.75, 2.0), aim(Rm(-3.0, 1.75, 2.0), Rm(-3.1, 0.85, -1.45), 3.5), pushK(f, F(11.95), 0.0012, 0.004, 22), { fov: 60, roll: -0.03 }) },
    { f: F(W.called - 0.1), dur: 16, s: (f) => dolly(Rm(-3.0, 1.6, 1.55), aim(Rm(-3.0, 1.6, 1.55), Rm(-3.1, 0.85, -1.45), 3.0), pushK(f, F(W.daughter), 0.001, 0.006, 22), { fov: 60, roll: 0.03 }) },
  ],
  5: [
    // the groom at the test desk pushes the chip aside and turns to the arch
    { f: F(16.3), s: (f) => dolly(Rm(1.7, 1.45, 1.3), aim(Rm(1.7, 1.45, 1.3), Rm(2.95, 1.0, -1.5), 2.9), pushK(f, F(16.3), 0.0014, 0.006, 22), { fov: 50, roll: -0.03 }) },
    { f: F(W.after - 0.1), dur: 18, s: (f) => dolly(Rm(1.55, 1.5, 1.05), aim(Rm(1.55, 1.5, 1.05), Rm(2.7, 1.05, -1.4), 2.7), pushK(f, F(W.after), 0.0012, 0.005, 22), { fov: 50, roll: 0.03 }) },
  ],
  6: [
    // the monitor: every test failing
    { f: F(20.15), s: (f) => dolly(Rm(MON.x - 0.05, MON.y + 0.0, MON.z + 1.45), aim(Rm(MON.x - 0.05, MON.y + 0.0, MON.z + 1.45), scrC, 1.4), pushK(f, F(20.15), 0.0018, 0.008, 22), { fov: 44, roll: 0.03 }) },
  ],
  7: [
    // the human in charge: a robot hands over an invitation
    { f: F(22.0), s: (f) => dolly(Rm(1.25, 1.5, 4.25), aim(Rm(1.25, 1.5, 4.25), Rm(1.7, 1.05, 1.25), 3.1), pushK(f, F(22.0), 0.0014, 0.007, 22), { fov: 50, roll: 0.03 }) },
  ],
  8: [
    // the whole wedding down the aisle; at "paused" everything freezes
    { f: F(24.0), s: (f) => dolly(Rm(0.25, 2.05, 4.1), aim(Rm(0.25, 2.05, 4.1), Rm(0, 1.05, -1.85), 5.0), pushK(f, F(24.0), 0.0012, 0.005, 22), { fov: 56, roll: -0.02 }) },
  ],
  9: [
    // would you RSVP? the human among the guests with the reply card; the couple waves
    { f: F(26.15), s: (f) => dolly(Rm(0.45, 1.6, 3.75), aim(Rm(0.45, 1.6, 3.75), Rm(0.4, 1.15, -0.9), 3.8), pushK(f, F(26.15), 0.0012, 0.004, 22), { fov: 54, roll: 0.03 }) },
    { f: F(W.send - 0.1), dur: 24, s: (f) => dolly(Rm(0.4, 1.85, 4.2), aim(Rm(0.4, 1.85, 4.2), Rm(0.3, 1.05, -1.2), 4.4), pushK(f, F(W.send), 0.001, 0.003, 22), { fov: 56, roll: -0.03 }) },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [0.0, 0.6], [W.chips + 0.02, 0.4], [W.wedding + 0.02, 0.8], [W.fifteen + 0.02, 0.4], [W.songs + 0.02, 0.3], [W.daughter + 0.02, 0.6],
  [W.pushed + 0.02, 0.5], [W.tests + 0.02, 0.4], [W.failing + 0.02, 0.6], [W.invited + 0.02, 0.4], [W.paused + 0.02, 0.9], [W.rsvp + 0.02, 0.4],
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
  { f: 0, cInf: 11, focus: () => [ROOM, 1.25, -1.85] },
  { f: F(5.25), cInf: 0 },
  { f: F(9.6), cInf: 10, focus: eyes(SINGER) },
  { f: F(11.95), cInf: 10, focus: () => [BABY[0], 0.7, BABY[2]] },
  { f: F(16.3), cInf: 10, focus: eyes(LEAD_DESK) },
  { f: F(20.15), cInf: 10, focus: () => scrC },
  { f: F(22.0), cInf: 10, focus: eyes(HUMAN) },
  { f: F(24.0), cInf: 0 },
  { f: F(26.15), cInf: 8, focus: eyes(HUMAN_END) },
  { f: F(W.send - 0.1), dur: 22, cInf: 6, focus: eyes(HUMAN_END) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
