// "AI hackers broke in... then played Tetris": a security firm (Tracebit) hid six retro games in a deliberately weak test
// cloud; seven AI attack agents got distracted (one piece rotated 4,003 times, Pong to 30-0, 104 of 120 minutes in a dungeon),
// and the promised master key was a canary that sets off an alarm (research published ~10 Dec 2026, viral 13 Dec).
// Timeline timed to pipeline/stories/arcade/words.json (ElevenLabs George, 34.0 s; whisper cross-checked).
// Two places in one scene graph: the ARCADE server room (x 800: rack row on the back wall, six arcade cabinets in a row,
// red alarm beacons on top of them) and the SKY (x 0: the cloud island carrying the little server house = the "test cloud").
export const FPS = 30;
export const TOTAL = 1035;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const SKY = 0, ROOM = 800;

// ---------------- story beats (film seconds, ElevenLabs alignment cross-checked with whisper) ----------------
export const W = {
  hackers: 0.96, broke: 1.49, server: 2.25, then: 2.75, playing: 3.46, tetris: 3.75,
  researchers: 4.91, six: 5.39, retro: 5.76, games: 6.16, test: 6.78, cloud: 7.04, each: 7.68, promising: 8.16, master: 8.72, key: 9.17,
  one: 9.66, got: 10.38, three: 11.07, minutes: 11.4, then2: 12.04, chose: 12.3, games2: 12.79,
  one2: 13.71, single: 14.2, tetris2: 14.57, piece: 15.08, four: 15.45, thousand: 15.89, times: 16.48,
  one3: 17.14, played: 17.43, pong: 17.78, thirty: 18.23, needed: 19.29, eight: 19.63,
  one4: 20.85, spent: 21.27, two: 22.15, hours: 22.4, dungeon: 23.02, called: 23.82, bottomless: 24.22, swamp: 24.73,
  twist: 25.55, master2: 26.28, key2: 26.66, trap: 27.1, grab: 27.62, and: 28.41, alarm: 28.76, off: 29.49,
  would: 30.1, guard: 30.38, computer: 30.85, tetris3: 31.52, send: 32.14, gamer: 33.08,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;

// ---------------- layout shared with build / world / cast ----------------
/** server room (x 800): 11 x 9 x 3.2 m; rack row on the back wall (fronts at z -3.1); arcade row at z -1.2 facing +z */
export const RACK_Z = -3.1;
export const RACKS_X = [-4.5, -3.9, -3.3, -2.7, -2.1, -1.5, -0.9, -0.3, 0.3, 0.9, 1.5, 2.1, 2.7, 3.3, 3.9, 4.5];
/** the rack the fast agent opens (index into RACKS_X) */
export const OPEN_RACK = 15;
export type Game = "frog" | "pong" | "tetris" | "inv" | "dungeon" | "break";
export const CABS: { x: number; z: number; col: string; game: Game }[] = [
  { x: -3.25, z: -1.2, col: "#3fa35a", game: "frog" },
  { x: -1.95, z: -1.2, col: "#3f7fbf", game: "pong" },
  { x: -0.65, z: -1.2, col: "#d9443b", game: "tetris" },
  { x: 0.65, z: -1.2, col: "#7a5ac8", game: "inv" },
  { x: 1.95, z: -1.2, col: "#2fa39a", game: "dungeon" },
  { x: 3.25, z: -1.2, col: "#f2a93a", game: "break" },
];
/** cabinet dims (local, front toward +z): screen centre height / tilt, control panel height and front */
export const CAB = { w: 0.78, d: 0.8, h: 1.62, scrY: 1.12, scrW: 0.4, scrH: 0.5, scrZ: 0.235, tilt: 0.16, panelY: 0.86, panelZ: 0.5 };
export const cabOf = (g: Game) => CABS.find((c) => c.game === g)!;
/** the sky: a cloud island, the server house sitting on it (front face toward +z) */
export const ISLAND: V3 = [SKY, 30, -13];
export const HOUSE = { x: SKY, y: 32.2, z: -14, w: 4.2, h: 2.6, d: 3.0 };

// ---------------- shots ----------------
export type Light = "day" | "indoor" | "night";
export type Place = "room" | "sky";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const F = (s: number) => Math.round(s * FPS);
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: F(4.6), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // hook: an AI hacker mashing Tetris, an open rack behind
  { id: 2, a: F(4.6), b: F(9.55), light: "day", place: "sky" }, // the test cloud: six games pop up, then the master key
  { id: 3, a: F(9.55), b: F(13.6), light: "indoor", place: "room", sunAz: 130, sunEl: 55 }, // the fast one opens a rack in 3 min... then turns to the games
  { id: 4, a: F(13.6), b: F(16.95), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // Tetris: one piece spinning, 4,000 times
  { id: 5, a: F(16.95), b: F(20.6), light: "indoor", place: "room", sunAz: 150, sunEl: 55 }, // Pong 30-0, it needed 8
  { id: 6, a: F(20.6), b: F(25.25), light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // two hours in the dungeon swamp
  { id: 7, a: F(25.25), b: F(29.85), light: "indoor", place: "room", sunAz: 120, sunEl: 55 }, // the key pops out, he grabs it: ALARM
  { id: 8, a: F(29.85), b: TOTAL, light: "indoor", place: "room", sunAz: 140, sunEl: 55 }, // would you guard your computer with Tetris?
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

// ---------------- moving parts ----------------
export type Scr = { game: Game | "prize" | "alarm"; k: number; rot?: number; l?: number; r?: number };
/** what a cabinet's screen shows in shot id at film time t */
export const screenAt = (id: number, g: Game, t: number): Scr => {
  const k = Math.floor(t * 8);
  const alarm = (id === 7 && at(t, W.alarm)) || id === 8;
  if (alarm && g === "tetris") return { game: "alarm", k: Math.floor(t * 4) % 2 };
  if (id === 7 && g === "tetris" && at(t, W.master2)) return { game: "prize", k: Math.floor(t * 6) % 2 };
  if (g === "tetris") {
    // the single piece spinning: slow in the hook, frantic in shot 4
    const sp = id === 4 ? (at(t, W.four) ? 18 : 9) : 5;
    return { game: "tetris", k: 0, rot: Math.floor(t * sp) % 4 };
  }
  if (g === "pong") {
    if (id === 5) { const l = Math.min(30, 24 + Math.max(0, Math.floor((t - W.played) * 3))); return { game: "pong", k: k % 16, l, r: 0 }; }
    return { game: "pong", k: k % 16, l: 30, r: 0 };
  }
  return { game: g, k: k % 16 };
};
/** the opened rack door angle (rad, 0 shut .. ~1.9 swung open): forced open at "got in" in shot 3, open ever after */
export const rackDoorAt = (id: number, t: number) => {
  if (id === 3) return at(t, W.got) ? 1.9 * smooth((t - W.got + 0.07) / 0.3) : 0;
  return 1.9;
};
/** the alarm: beacons spin + room pulses red after "alarm" (shot 7) and through the ending */
export const alarmAt = (id: number, t: number) => (id === 7 && at(t, W.alarm)) || id === 8;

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

/** the robots (feet): each stands just left of its cabinet's front, playing with the near (screen-right) arm */
const player = (g: Game): V3 => { const c = cabOf(g); return Rm(c.x - 0.52, 0, c.z + 0.78); };
export const BOT_TET = player("tetris"), BOT_PONG = player("pong"), BOT_DUN = player("dungeon"), BOT_INV = player("inv");
/** the fast one at the open rack (shot 3) */
export const BOT_FAST: V3 = Rm(3.75, 0, -2.25);
export const EYE = 1.1;
const scr = (g: Game): V3 => { const c = cabOf(g); return Rm(c.x, CAB.scrY, c.z + CAB.scrZ); };

const CAMS: Record<number, Key[]> = {
  1: [
    // hook: 3/4 from the front-right of the Tetris cabinet: the hacker robot mashing buttons, the screen, an open rack behind
    { f: 0, s: (f) => dolly(Rm(0.9, 1.35, 2.3), aim(Rm(0.9, 1.35, 2.3), Rm(-0.85, 0.95, -0.6), 3.4), pushK(f, 0, 0.0022, 0.009, 26), { fov: 50, roll: -0.04 }) },
    { f: F(W.playing - 0.1), dur: 16, s: (f) => dolly(Rm(0.65, 1.3, 1.95), aim(Rm(0.65, 1.3, 1.95), Rm(-0.85, 1.0, -0.65), 3.0), pushK(f, F(W.playing), 0.0016, 0.006, 22), { fov: 50, roll: 0.03 }) },
  ],
  2: [
    // the test cloud: the server house on its island, three little hooded robots tiptoeing up
    { f: F(4.6), s: (f) => dolly(Sk(1.2, 33.2, -3.9), aim(Sk(1.2, 33.2, -3.9), Sk(0.0, 32.5, -13), 7), pushK(f, F(4.6), 0.0016, 0.004, 22), { fov: 54, roll: 0.03 }) },
    { f: F(W.master - 0.1), dur: 14, s: (f) => dolly(Sk(0.9, 33.3, -4.2), aim(Sk(0.9, 33.3, -4.2), Sk(0.0, 33.0, -13), 7), pushK(f, F(W.master), 0.0012, 0.006, 22), { fov: 50, roll: -0.04 }) },
  ],
  3: [
    // the fast one at the end of the rack row; at "then chose the games" it turns toward the arcade row
    { f: F(9.55), s: (f) => dolly(Rm(4.65, 1.35, 0.6), aim(Rm(4.65, 1.35, 0.6), Rm(4.05, 1.0, -2.8), 3.0), pushK(f, F(9.55), 0.0014, 0.005, 22), { fov: 50, roll: 0.03 }) },
    { f: F(W.then2 - 0.1), dur: 20, s: (f) => dolly(Rm(5.2, 1.55, -0.4), aim(Rm(5.2, 1.55, -0.4), Rm(3.5, 1.0, -2.4), 2.6), pushK(f, F(W.then2), 0.0012, 0.005, 22), { fov: 52, roll: -0.03 }) },
  ],
  4: [
    // the Tetris screen: one piece spinning in mid-air...
    { f: F(13.6), s: (f) => dolly(Rm(-0.6, 1.22, 0.3), aim(Rm(-0.6, 1.22, 0.3), scr("tetris"), 1.3), pushK(f, F(13.6), 0.0016, 0.005, 22), { fov: 42, roll: -0.02 }) },
    // ...then the robot: spiral eyes, four thousand turns
    { f: F(W.four - 0.12), cut: true, s: (f) => dolly(Rm(-0.75, 1.3, 1.9), aim(Rm(-0.75, 1.3, 1.9), Rm(-1.1, 1.0, -0.45), 2.4), pushK(f, F(W.four), 0.0016, 0.007, 22), { fov: 48, roll: 0.04 }) },
  ],
  5: [
    // Pong screen insert: the score climbs to 30-0...
    { f: F(16.95), s: (f) => dolly(Rm(-1.9, 1.22, 0.3), aim(Rm(-1.9, 1.22, 0.3), scr("pong"), 1.3), pushK(f, F(16.95), 0.0016, 0.005, 22), { fov: 42, roll: 0.02 }) },
    // ...cut to the robot still playing; a trophy pops over the cabinet ("it needed eight")
    { f: F(W.needed - 0.15), cut: true, s: (f) => dolly(Rm(-1.1, 1.35, 2.05), aim(Rm(-1.1, 1.35, 2.05), Rm(-2.25, 1.05, -0.6), 2.9), pushK(f, F(W.needed), 0.0016, 0.006, 22), { fov: 50, roll: -0.03 }) },
  ],
  6: [
    // the dungeon player slumped: cobwebs, a clock whizzing round
    { f: F(20.6), s: (f) => dolly(Rm(2.8, 1.35, 2.05), aim(Rm(2.8, 1.35, 2.05), Rm(1.65, 1.0, -0.6), 2.9), pushK(f, F(20.6), 0.0014, 0.005, 22), { fov: 50, roll: 0.03 }) },
    // the dungeon screen: a bottomless swamp
    { f: F(W.dungeon - 0.12), cut: true, s: (f) => dolly(Rm(2.0, 1.2, 0.3), aim(Rm(2.0, 1.2, 0.3), scr("dungeon"), 1.3), pushK(f, F(W.dungeon), 0.0016, 0.006, 22), { fov: 42, roll: -0.03 }) },
  ],
  7: [
    // the Tetris robot again: the key pops out of the coin door, he grabs it, the alarm goes off
    { f: F(25.25), s: (f) => dolly(Rm(0.8, 1.35, 2.15), aim(Rm(0.8, 1.35, 2.15), Rm(-0.85, 1.0, -0.55), 3.1), pushK(f, F(25.25), 0.0014, 0.005, 22), { fov: 50, roll: -0.03 }) },
    { f: F(W.alarm - 0.08), dur: 10, s: (f) => dolly(Rm(1.05, 1.7, 2.7), aim(Rm(1.05, 1.7, 2.7), Rm(-0.85, 1.15, -0.6), 3.5), pushK(f, F(W.alarm), 0.0012, 0.006, 22), { fov: 54, roll: 0.05 }) },
  ],
  8: [
    // the whole row from the front-right, alarm spinning, everyone still playing
    { f: F(29.85), s: (f) => dolly(Rm(2.6, 2.1, 3.6), aim(Rm(2.6, 2.1, 3.6), Rm(-0.4, 1.0, -1.0), 4.2), pushK(f, F(29.85), 0.0012, 0.004, 22), { fov: 54, roll: 0.02 }) },
    { f: F(W.send - 0.1), dur: 22, s: (f) => dolly(Rm(1.7, 1.75, 3.7), aim(Rm(1.7, 1.75, 3.7), Rm(-0.75, 0.95, -0.8), 4.4), pushK(f, F(W.send), 0.001, 0.003, 22), { fov: 54, roll: -0.03 }) },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [0.0, 0.6], [W.broke + 0.02, 0.5], [W.tetris + 0.02, 0.4], [W.six + 0.02, 0.3], [W.master + 0.02, 0.6], [W.got + 0.02, 0.7],
  [W.chose + 0.02, 0.4], [W.four + 0.02, 0.5], [W.thirty + 0.02, 0.5], [W.needed + 0.02, 0.3], [W.dungeon + 0.02, 0.4],
  [W.swamp + 0.02, 0.4], [W.master2 + 0.02, 0.5], [W.grab + 0.02, 0.5], [W.alarm + 0.02, 1.0], [W.gamer + 0.02, 0.4],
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
  { f: 0, cInf: 11, focus: eyes(BOT_TET) },
  { f: F(4.6), cInf: 0 },
  { f: F(9.55), cInf: 10, focus: eyes(BOT_FAST) },
  { f: F(13.6), cInf: 10, focus: () => scr("tetris") },
  { f: F(W.four - 0.12), cInf: 12, focus: eyes(BOT_TET) },
  { f: F(16.95), cInf: 10, focus: () => scr("pong") },
  { f: F(W.needed - 0.15), cInf: 10, focus: eyes(BOT_PONG) },
  { f: F(20.6), cInf: 10, focus: eyes(BOT_DUN) },
  { f: F(W.dungeon - 0.12), cInf: 10, focus: () => scr("dungeon") },
  { f: F(25.25), cInf: 10, focus: eyes(BOT_TET) },
  { f: F(29.85), cInf: 0 },
  { f: F(W.send - 0.1), dur: 22, cInf: 8, focus: eyes(BOT_TET) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
