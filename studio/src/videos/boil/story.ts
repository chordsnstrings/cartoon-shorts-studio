// "This stove stops pasta boiling over": a new induction cooktop (announced 17 Dec 2026 for CES 2027) has a boil sensor that
// feels the pot's vibration change as water nears a boil and turns the heat down by itself; the fine print: boiling water only.
// Timeline timed to pipeline/stories/boil/words.json (ElevenLabs George, whisper cross-checked).
// One place: KITCHEN (x 800): back counter with the cooktop + its LED face panel, the cook, the pasta pot, the soup pot.
export const FPS = 30;
export const TOTAL = 1020;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const KIT = 800;

// ---------------- story beats (film seconds) ----------------
export const W = {
  this: 0.41, stopped: 1.12, pasta: 1.48, boiling: 2.09, over: 2.5, all: 3.0, itself: 3.6,
  samsung: 4.58, induction: 5.53, cooktop: 6.17, announced: 7.01, week: 7.73, ces: 8.26, has: 9.16, boil: 9.44, sensor: 9.83,
  doesnt: 10.63, watch: 10.98, pot: 11.44, it2: 11.98, feels: 12.29, it3: 12.7,
  right: 13.11, before: 13.41, water: 13.8, boils: 14.15, pot2: 15.01, starts: 15.26, tremble: 15.81, and: 16.59, stove: 16.85, senses: 17.25, change: 17.96, vibration: 18.46,
  and2: 19.34, turns: 19.47, heat: 19.88, down: 20.06, no: 20.92, foam: 21.12, over2: 21.44, no2: 21.96, mess: 22.18,
  the: 22.75, fine: 22.83, print: 23.15, boiling2: 23.61, water2: 24.18, only: 24.6,
  soup: 25.88, still: 26.66, own: 27.27,
  would: 28.07, babysit: 29.12, dinner: 29.59, send: 30.21, someone: 30.88, burns: 31.86, pasta2: 32.36,
};
const LEADS = 2 / FPS;
export const at = (t: number, w: number) => t >= w - LEADS;
const F = (s: number) => Math.round(s * FPS);

// ---------------- layout shared with build / world / cast ----------------
/** counter along the back wall; cooktop glass top; the LED face panel (backguard) behind the cooktop */
export const CT = { y: 0.92, z0: -2.4, z1: -1.72 };
export const HOB = { x: KIT + 0.02, z: -2.02, w: 0.92, d: 0.56, y: 0.945 };
export const PANEL = { x: KIT + 0.02, y0: 1.16, y1: 1.6, w: 0.8, z: -2.33 };
/** cooking zones: pasta pot (left), soup pot (right) */
export const ZP: V3 = [KIT - 0.2, HOB.y, -1.98], ZS: V3 = [KIT + 0.25, HOB.y, -2.0];
export const POT = { r: 0.165, h: 0.22 };

// ---------------- shots ----------------
export type Light = "day" | "indoor" | "night";
export type Place = "kitchen";
export type ShotDef = { id: number; a: number; b: number; light: Light; place: Place; sunAz?: number; sunEl?: number };
const kt = { light: "indoor" as Light, place: "kitchen" as Place, sunAz: 140, sunEl: 55 };
export const CUTS = [0, 131, F(10.45), F(13.0), F(19.25), F(22.6), F(25.7), F(27.85), TOTAL];
export const SHOTS: ShotDef[] = CUTS.slice(0, -1).map((a, i) => ({ id: i + 1, a, b: CUTS[i + 1], ...kt }));
export const XFADE: Record<number, number> = {};
export const FLASH_AT = 131;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => [{ id: shotAt(f).id, alpha: 1 }];

// ---------------- the stove's state per shot ----------------
export type Face = "happy" | "shock" | "closed" | "feel" | "alert" | "wink" | "love" | "dots" | "proud" | "blink";
export type Stove = {
  face: Face; heat: number; // heat 0..1 (glow ring + level bars)
  sense: number; // 0..1 wave graph on the panel
  foam: number; // pasta pot foam 0 (flat water) .. 1 (over the rim)
  bub: number; // bubbling 0..1
  shake: number; // pot tremble amplitude 0..1
  soup: number; // soup pot foam (shot 7) 0..1.2 (over the rim), -1 = no soup pot
  soupHeat: number;
};
const r2 = (v: number, n = 20) => Math.round(v * n) / n;
const blinkAt = (t: number) => ((t + 0.7) % 2.1 < 0.12 ? true : false);
export const stoveAt = (id: number, t: number): Stove => {
  const b = blinkAt(t);
  const base: Stove = { face: b ? "blink" : "happy", heat: 0.85, sense: 0, foam: 0.1, bub: 0.4, shake: 0, soup: -1, soupHeat: 0 };
  if (id === 1) {
    const dn = smooth((t - W.stopped + 0.1) / 0.5), rec = smooth((t - W.stopped) / 1.5);
    return { ...base, face: at(t, W.all) ? (t < W.itself + 0.6 ? "wink" : b ? "blink" : "proud") : at(t, W.stopped) ? "alert" : "alert", heat: r2(1 - 0.75 * dn),
      sense: at(t, W.stopped) ? 0 : 1, foam: r2(0.98 + 0.04 * Math.sin(t * 9) - 0.68 * rec, 40), bub: r2(1 - 0.6 * rec), shake: r2(1 - dn) };
  }
  if (id === 2) return { ...base, face: at(t, W.ces) && t < W.ces + 0.9 ? "proud" : base.face, heat: 0.3, foam: 0.12, bub: 0.3 };
  if (id === 3) return { ...base, face: at(t, W.feels) ? "feel" : at(t, W.watch) ? "closed" : base.face, heat: 0.6, foam: 0.12, bub: 0.35, sense: at(t, W.feels) ? r2(0.5 + 0.5 * Math.sin(t * 6)) : 0 };
  if (id === 4) {
    const sh = smooth((t - W.starts + 0.07) / 0.4), bb = smooth((t - W.water) / 1.2);
    return { ...base, face: at(t, W.senses) ? "alert" : b ? "blink" : "feel", heat: 0.95, foam: r2(0.12 + 0.32 * bb + 0.08 * sh, 40), bub: r2(0.35 + 0.65 * bb), shake: r2(sh),
      sense: at(t, W.senses) ? 1 : 0 };
  }
  if (id === 5) {
    const dn = smooth((t - W.turns + 0.07) / 0.9);
    return { ...base, face: at(t, W.no2) ? (b ? "blink" : "proud") : at(t, W.turns) ? "happy" : "alert", heat: r2(0.95 - 0.7 * dn), foam: r2(0.44 - 0.3 * dn, 40), bub: r2(1 - 0.6 * dn), shake: r2(1 - dn), sense: r2(1 - dn) };
  }
  if (id === 6) return { ...base, face: at(t, W.only) ? "wink" : b ? "blink" : "happy", heat: 0.25, foam: 0.12, bub: 0.3 };
  if (id === 7) {
    const u = smooth((t - 25.7) / 1.3);
    return { ...base, face: at(t, W.still) ? "dots" : "shock", heat: 0.25, foam: 0.12, bub: 0.3, soup: r2(0.75 + 0.45 * u + 0.03 * Math.sin(t * 11), 40), soupHeat: 0.95 };
  }
  return { ...base, face: at(t, W.send) ? (b ? "blink" : "love") : at(t, W.babysit) ? "proud" : base.face, heat: 0.2, foam: 0.1, bub: 0.25 };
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
const K = (x: number, y: number, z: number): V3 => [KIT + x, y, z];

// ---------------- the cast's marks (feet) ----------------
export const M = {
  cook: K(-0.74, 0, -1.3), cook2: K(-0.62, 0, -1.25), cook6: K(-0.46, 0, -1.2), cook7: K(-0.5, 0, -1.25), cook8: K(-0.5, 0, -1.2),
};
export const EYE = 1.62;
const cam = (pos: V3, target: V3, d: number, f: number, f0: number, rate: number, punch: number, rest: Partial<Cam>) => dolly(pos, aim(pos, target, d), pushK(f, f0, rate, punch, 24), rest);

const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => cam(K(-0.42, 1.78, 0.95), K(-0.42, 1.2, -1.9), 2.6, f, 0, 0.0006, 0.004, { fov: 52, roll: -0.03 }) },
    { f: F(W.all - 0.15), dur: 18, s: (f) => cam(K(-0.38, 1.8, 1.05), K(-0.36, 1.22, -1.9), 2.7, f, F(W.all), 0.0006, 0.004, { fov: 52, roll: 0.025 }) },
  ],
  2: [
    { f: 131, s: (f) => cam(K(-0.1, 2.05, 2.2), K(-0.16, 1.15, -1.9), 3.6, f, 131, 0.0009, 0.003, { fov: 54, roll: 0.03 }) },
    { f: F(W.boil - 0.3), dur: 22, s: (f) => cam(K(0.12, 1.7, 0.2), K(0.0, 1.12, -2.0), 2.0, f, F(W.boil), 0.0006, 0.004, { fov: 50, roll: -0.03 }) },
  ],
  3: [
    { f: F(10.45), s: (f) => cam(K(-0.08, 1.5, -0.55), K(-0.06, 1.22, -2.2), 1.5, f, F(10.45), 0.0012, 0.004, { fov: 46, roll: 0.03 }) },
    { f: F(W.feels - 0.12), dur: 16, s: (f) => cam(K(-0.04, 1.46, -0.7), K(-0.1, 1.18, -2.15), 1.4, f, F(W.feels), 0.0008, 0.004, { fov: 46, roll: -0.025 }) },
  ],
  4: [
    { f: F(13.0), s: (f) => cam(K(0.16, 1.68, -1.12), K(-0.2, 1.08, -1.98), 1.1, f, F(13.0), 0.0012, 0.0, { fov: 46, roll: -0.04 }) },
    { f: F(W.starts - 0.1), dur: 10, s: (f) => cam(K(0.14, 1.64, -1.16), K(-0.2, 1.08, -1.98), 1.0, f, F(W.starts), 0.0008, 0.005, { fov: 46, roll: 0.035 }) },
    { f: F(W.and), dur: 26, s: (f) => cam(K(0.05, 1.62, -0.75), K(-0.08, 1.15, -2.15), 1.45, f, F(W.senses), 0.0008, 0.005, { fov: 48, roll: -0.03 }) },
  ],
  5: [
    { f: F(19.25), s: (f) => cam(K(-0.42, 1.78, 0.95), K(-0.42, 1.2, -1.9), 2.6, f, F(19.25), 0.0007, 0.003, { fov: 52, roll: 0.03 }) },
    { f: F(W.turns - 0.2), dur: 16, s: (f) => cam(K(-0.3, 1.6, -0.2), K(-0.24, 1.12, -1.98), 1.8, f, F(W.turns), 0.0008, 0.006, { fov: 50, roll: -0.03 }) },
    { f: F(W.no2 - 0.25), dur: 18, s: (f) => cam(K(-0.36, 1.82, 1.0), K(-0.38, 1.2, -1.9), 2.7, f, F(W.no2), 0.0006, 0.004, { fov: 52, roll: -0.025 }) },
  ],
  6: [
    { f: F(22.6), s: (f) => cam(K(-0.14, 1.85, 1.45), K(-0.14, 1.32, -1.9), 3.1, f, F(22.6), 0.0008, 0.003, { fov: 52, roll: -0.03 }) },
    { f: F(W.boiling2 - 0.12), dur: 16, s: (f) => cam(K(-0.08, 1.84, 1.3), K(-0.08, 1.34, -1.9), 3.0, f, F(W.only), 0.0006, 0.005, { fov: 52, roll: 0.03 }) },
  ],
  7: [
    { f: F(25.7), s: (f) => cam(K(-0.1, 1.8, 1.05), K(-0.06, 1.16, -1.95), 2.8, f, F(25.7), 0.0012, 0.004, { fov: 52, roll: 0.035 }) },
    { f: F(W.still - 0.12), dur: 14, s: (f) => cam(K(-0.06, 1.78, 0.95), K(-0.02, 1.17, -1.95), 2.7, f, F(W.own), 0.0006, 0.005, { fov: 52, roll: -0.03 }) },
  ],
  8: [
    { f: F(27.85), s: (f) => cam(K(-0.3, 1.72, 0.75), K(-0.28, 1.3, -1.9), 2.4, f, F(27.85), 0.0006, 0.003, { fov: 52, roll: 0.03 }) },
    { f: F(W.send - 0.1), dur: 18, s: (f) => cam(K(-0.32, 1.7, 0.7), K(-0.3, 1.32, -1.9), 2.4, f, F(W.burns), 0.0005, 0.004, { fov: 52, roll: -0.02 }) },
  ],
};

/** impact kicks: [t (film seconds), gain] */
const KICKS: [number, number][] = [
  [0.0, 0.5], [W.stopped + 0.02, 0.6], [W.all + 0.02, 0.5], [W.ces + 0.02, 0.5], [W.boil + 0.02, 0.5], [W.feels + 0.02, 0.3],
  [W.starts + 0.02, 0.5], [W.senses + 0.02, 0.6], [W.turns + 0.02, 0.5], [W.no2 + 0.02, 0.4], [W.boiling2 + 0.02, 0.4], [W.only + 0.02, 0.6],
  [W.still + 0.02, 0.5], [W.send + 0.02, 0.4], [W.burns + 0.02, 0.4],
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
const pt = (p: V3): (() => V3) => () => p;
export const DOF: Dof[] = [
  { f: 0, cInf: 8, focus: pt([ZP[0], 1.25, ZP[2]]) }, { f: 131, cInf: 0 }, { f: F(W.boil - 0.3), dur: 22, cInf: 9, focus: pt([ZP[0], 1.1, ZP[2]]) },
  { f: F(10.45), cInf: 11, focus: pt([KIT, 1.3, -2.25]) }, { f: F(13.0), cInf: 13, focus: pt([ZP[0], 1.05, ZP[2]]) }, { f: F(W.and), dur: 26, cInf: 11, focus: pt([KIT, 1.25, -2.2]) },
  { f: F(19.25), cInf: 8, focus: pt([ZP[0], 1.25, ZP[2]]) }, { f: F(22.6), cInf: 8, focus: eyes(M.cook6) }, { f: F(25.7), cInf: 9, focus: pt([ZS[0], 1.2, ZS[2]]) },
  { f: F(27.85), cInf: 7, focus: eyes(M.cook8) },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
