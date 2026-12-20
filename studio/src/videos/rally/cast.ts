// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK, rrect } from "./toon";
import { FPS, SHOTS, W, clamp01, smooth, at, V3, ROBOT, PL, RB, COURT, shuttleAt, Flight, F1, F6, F7, rallyFlights, robotPos7, SMASH_T, DROP_T, FAKE_T, RALLY_T0, RALLY_DT } from "./story";
import { fxShuttle, fxTrail, fxBulb, fxDial, fxArrowDown, fxConfetti } from "./rfx";
import { fxSparkle, fxPow, fxWaves, fxShake, fxLoading, fxZzz } from "./robot";
import { fxBurst, fxRing } from "./toon";
import { fxQ, fxCheck, fxStar } from "./dfx";
import { fxDrop, fxPoof, fxBang, fxScan } from "./gfx";
import { fxCrowdF, fxHeart, fxEye, fxLive, fxMedal, fxTape, fxBolt, fxTowel, fxSweat } from "./sfx";
import { drawNeo, NeoPose } from "./neo";
import { LIGHTS } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { cv, tex, w, h };
};
export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];
  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }
  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216; // metres per design unit: 1000 units = 2.16 m
export const SU_SWING = 2.3 / 1830; // swing canvas: rope of 1830 units = 2.3 m
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
/** world roots that hold actors (to find the scene's sun when world.ts does not pass it) */
const ROOTS = new Set<THREE.Object3D>();

/** lit flat character: cardShade() material, receives shadows (dims to the bright floor only), casts its silhouette
 *  when world.ts says so (golden). Drawn after the contact blobs (renderOrder 1). */
export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    // rim width is in output pixels: tell the card shader the render height (1920 = 1080 x 1920 frame)
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}
/** unlit effect card: hard cut-out (ink drawings), soft see-through (dust, mist) or a multiply ground blob */
export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false; // A2C + MSAA left 1 px sky-depth seams on blurred far cards (POST)
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      // no mipmaps: at grazing views the mip chain averages the blob with its white surround and it fades out
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    }
    else { this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0; }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean };
/** sun = world direction TOWARD the sun (optional: when absent the scene's shadow-casting light is used) */
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const vOf = (i: number) => (i * 7 + (i >> 2)) % 4;
/** head-shape seed: 7 shapes, so marching soldiers in step still share canvases */
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
/** drawing resolution by distance: [canvas w, h, scale from the 600 x 1000 design]; sized for the 1440 x 2560 final */
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" | "indoor" | "space" | "night" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
/** the sun of the world that is calling: the attached root whose sun target sits on this camera's view axis */
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
/** canvas angle the sun comes FROM on an upright card facing the camera, in 45-degree steps (small texture cache) */
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

/** front / side view and mirroring for someone at (x, z) walking along (dx, dz); fs = foreshortening of the walk */
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0, fs: Math.round(Math.sqrt(Math.max(0, 1 - c * c)) * 20) / 20 };
};

// ---------------- life: blinks and reaction timing ----------------
/** reference expression and action changes land 0-3 f before the word onset */
const LEAD = 2 / FPS;
/** eyelid 0 open .. 1 shut. Reference: gaps 0.5-2.3 s, 4-frame blink half / shut / shut / half, plus a blink across
 *  every expression swap (the shut frames hide the swap) */
const LID = [0.5, 1, 1, 0.5];

const lidAt = (t: number, i: number, swaps: number[] = []) => {
  const f = Math.round(t * FPS);
  for (const ts of swaps) { const k = f - Math.round((ts - LEAD) * FPS) + 1; if (k >= 0 && k < 4) return LID[k]; }
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13)); // next blink 0.5-2.3 s later
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
/** one character drawing in the 600 x 1000 design space, sized by distance, lit from the scene's sun */
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1): Place & { tierKey: string } => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, tierKey: `${w}`,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** ground shadow under a standing / sitting card (review rounds 2-4), multiply, blue-violet: a TIGHT contact pool right under
 *  the feet (~.5 on screen at the core) so nobody floats, plus by day (cards cast no real shadow) a lighter soft tail
 *  stretched AWAY from the sun, length ~1.6 m / tan(sun elevation), capped. Golden: world.ts casts real card shadows. */
const CONTACT: Record<"day" | "golden" | "indoor" | "space" | "night", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33], indoor: [0.3, 0.26, 0.34], space: [0.3, 0.3, 0.4], night: [0.3, 0.3, 0.45] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day" || LNAME === "indoor") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h; // feet at v = .2 of the card
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c,
      w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc,
    w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

export type Stage = { places: Place[]; fx: FxPlace[] };

// ================= the rally short's cast =================
const who = (i: number, o: Outfit) => ({ i, o, okey: JSON.stringify(o) });
/** our player: an original toon (red team shirt, navy shorts, white shoes) — never drawn like the real athlete */
const PLO: Outfit = { jacket: "#d8343a", pants: "#1f2540", boots: "#f4f1ea", hat: "hair", hair: "#1e1a1e", skin: "#f0c8a0" };
const PLW = who(1, PLO);
const fx1 = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });
const pop = (d: number, k = 1.1) => (d < 0 ? 0 : d < 0.25 ? Math.sin((d / 0.25) * Math.PI * 0.5) * k : 1);
const sparkles = (out: Stage, p: V3, t: number, s = 0.16, spread = 0.3) => {
  for (let i = 0; i < 3; i++) { const u = (t * 1.2 + i * 0.33) % 1, k = Math.sin(u * Math.PI); fx1(out, `sp${Math.floor(k * 10)}`, 256, 256, (pp) => fxSparkle(pp, k), p[0] - spread + spread * i, p[1] + 0.1 * (i % 2), p[2], s, s); }
};
/** offset a world point along the camera's right vector and up */
const off = (cam: CamInfo, p: V3, r: number, up: number): V3 => [p[0] + cam.right.x * r, p[1] + up, p[2] + cam.right.z * r];
/** a point on a standing card (canvas x, y in the 600 x 1000 design) to world, nudged toward the lens */
const onCard = (cam: CamInfo, p: V3, cx: number, cy: number, scale = 1, fwd = 0.08): V3 => {
  const q = off(cam, p, (cx - 300) * SU * scale, (975 - cy) * SU * scale);
  const tx = cam.pos.x - p[0], tz = cam.pos.z - p[2], n = Math.hypot(tx, tz) || 1;
  return [q[0] + (tx / n) * fwd, q[1], q[2] + (tz / n) * fwd];
};
/** the player, front view; lift = jump height (m) */
const plF = (cam: CamInfo, out: Stage, p: V3, fo: FrontOpts, t: number, swaps: number[] = [], lift = 0) => {
  out.places.push(person(cam, PLW, p[0], p[1] + lift, p[2], { side: false, mirror: false }, { mode: "stand", ...fo, blink: lidAt(t, 1, swaps) }, {}));
  blob(out, p[0], p[1], p[2], 1 / (1 + 1.5 * lift), 0.9);
};
/** player racket poses (front view, racket in the screen-right hand) */
const PP = {
  ready: { reach: [[215, 560], [440, 470]], racket: 25 },
  overhead: { reach: [[200, 360], [430, 280]], racket: -35 },
  follow: { reach: [[210, 520], [440, 520]], racket: 165 },
  tap: { reach: [[200, 520], [470, 450]], racket: 15 },
  lungeR: { reach: [[150, 470], [520, 360]], racket: -30, tilt: 9 },
  lungeL: { reach: [[40, 400], [300, 330]], racket: -55, tilt: -9 },
  slump: { reach: [[230, 640], [420, 650]], racket: 165 },
  fist: { reach: [[215, 560], [440, 250]], racket: -45 },
  arms: { reach: [[140, 235], [450, 300]], racket: -20 },
  wave: { reach: [[215, 560], [440, 260]], racket: -35 },
  offer: { reach: [[215, 560], [470, 470]], racket: 40 },
} as const;
const pose = (k: keyof typeof PP, expr: Expr, extra: Partial<FrontOpts> = {}): FrontOpts => {
  const q = PP[k] as { reach: readonly (readonly [number, number])[]; racket: number; tilt?: number };
  return { expr, reach: [[...q.reach[0]] as [number, number], [...q.reach[1]] as [number, number]], racket: q.racket, tilt: q.tilt ?? 0, ...extra };
};

// ---------------- the robot ----------------
const RCOL = "#eef1f5", RACC = "#ff7a2f";
const neoLid = (t: number, i = 9) => lidAt(t, i);
/** a robot card; ground y = pos[1] */
const neoP = (cam: CamInfo, out: Stage, P: NeoPose, t: number, pos: V3, roll = 0, lift = 0, mirror = false, s = ROBOT.s, shadow = true) => {
  const d = cam.pos.distanceTo(tmp.set(pos[0], pos[1] + 1.1, pos[2])) / s;
  const [w, h, k] = tier(d), light = light2D(cam, mirror);
  const pose: NeoPose = { blink: neoLid(t), col: RCOL, acc: RACC, ...P, light };
  const yaw = Math.atan2(cam.pos.x - pos[0], cam.pos.z - pos[2]), hc = (975 - 560) * SU * s;
  const xw: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const C: V3 = [pos[0], pos[1] + hc + lift, pos[2]];
  const fx = C[0] + hc * Math.sin(roll) * xw[0], fy = C[1] - hc * Math.cos(roll), fz = C[2] + hc * Math.sin(roll) * xw[2];
  out.places.push({ key: `N|${fkey(pose)}`, x: fx, y: fy, z: fz, scale: s, yaw, roll, mirror, size: [w, h, k], draw: (p) => drawNeo(p, pose) });
  if (shadow) blob(out, pos[0], pos[1], pos[2], 0.85 * s / (1 + 1.2 * lift), 0.85);
};
/** robot arm poses (front view, racket in the screen-right hand) */
type RArm = { la: number; le: number; ra: number; re: number; racket: number };
const RP: Record<string, RArm> = {
  ready: { la: 18, le: 30, ra: 40, re: 70, racket: 20 },
  over: { la: 30, le: 20, ra: 130, re: 20, racket: -30 },
  follow: { la: 20, le: 30, ra: 60, re: 50, racket: 140 },
  low: { la: 6, le: 8, ra: 12, re: 14, racket: 175 },
  wide: { la: 78, le: 0, ra: 74, re: 0, racket: -25 },
  up: { la: 150, le: 10, ra: 130, re: 20, racket: -30 },
  reachF: { la: 30, le: 20, ra: 95, re: 20, racket: 60 },
};
const mixArm = (a: RArm, b: RArm, k: number): RArm => ({ la: a.la + (b.la - a.la) * k, le: a.le + (b.le - a.le) * k, ra: a.ra + (b.ra - a.ra) * k, re: a.re + (b.re - a.re) * k, racket: a.racket + (b.racket - a.racket) * k });
const q5 = (a: RArm): RArm => ({ la: Math.round(a.la / 3) * 3, le: Math.round(a.le / 3) * 3, ra: Math.round(a.ra / 3) * 3, re: Math.round(a.re / 3) * 3, racket: Math.round(a.racket / 3) * 3 });
const rb = (cam: CamInfo, out: Stage, t: number, pos: V3, arm: RArm, face: NeoPose["face"], extra: Partial<NeoPose> = {}, lift = 0) =>
  neoP(cam, out, { ...q5(arm), fl: [270, 962], fr: [330, 962], face, ...extra }, t, pos, 0, lift);
/** a swing around hit time th: wind-up -> over -> follow, for the robot */
const rSwing = (t: number, th: number, base: RArm = RP.ready) => {
  const d = t - th;
  if (d < -0.35 || d > 0.6) return base;
  if (d < -0.12) return mixArm(base, RP.over, smooth((d + 0.35) / 0.2));
  if (d < 0.06) return mixArm(RP.over, RP.follow, smooth((d + 0.12) / 0.16));
  return mixArm(RP.follow, base, smooth((d - 0.15) / 0.4));
};

// ---------------- the shuttle ----------------
const UP = new THREE.Vector3(0, 1, 0);
const shuttle = (cam: CamInfo, out: Stage, t: number, list: Flight[], size = 1) => {
  const s = shuttleAt(t, list);
  if (!s) return;
  const { p, v, u, fl } = s;
  const vx = v[0] * cam.right.x + v[2] * cam.right.z, vy = v[1];
  if (u >= 1) { // lying on the floor + a little puff + sparkles
    fx1(out, "shuttle", 128, 192, fxShuttle, p[0], 0.09 * size, p[2], 0.14 * size, 0.21 * size, 1.45);
    const d = t - fl.t1;
    if (d < 0.45) { const k = clamp01(d / 0.4); for (const sd of [-1, 1]) { const q = off(cam, p, sd * (0.18 + 0.2 * k) * size, 0); fx1(out, `pf${Math.floor(k * 24)}`, 300, 300, (pp) => fxPoof(pp, k), q[0], 0.12 + 0.1 * k, q[2], (0.25 + 0.2 * k) * size, (0.25 + 0.2 * k) * size, 0, true); } }
    if (d < 0.9) sparkles(out, [p[0], 0.3 * size, p[2]], t, 0.14 * size, 0.22 * size);
    return;
  }
  const th = Math.atan2(-vx, vy), sp = Math.hypot(vx, vy);
  fx1(out, "shuttle", 128, 192, fxShuttle, p[0], p[1], p[2], 0.16 * size, 0.24 * size, th);
  if (sp > 3) { const n = Math.hypot(vx, vy) || 1, L = Math.min(1.1, 0.06 * sp) * size, dx = -vx / n, dy = -vy / n;
    const c: V3 = [p[0] + cam.right.x * dx * (L / 2 + 0.08 * size), p[1] + dy * (L / 2 + 0.08 * size), p[2] + cam.right.z * dx * (L / 2 + 0.08 * size)];
    fx1(out, "trail", 64, 256, fxTrail, c[0], c[1], c[2], 0.1 * size, L, th, true); }
  void UP;
};

// ---------------- the crowd on the stands ----------------
const near = (cam: CamInfo, x: number, y: number, z: number) => Math.hypot(cam.pos.x - x, cam.pos.y - y, cam.pos.z - z) < 6.5;
const crowd = (cam: CamInfo, out: Stage, t: number, hype = 1) => {
  for (let k = 0; k < 5; k++) {
    const y = 0.5 + k * 0.55 + 0.8;
    for (let i = 0; i < 5; i++) { // back stand, behind the robot
      const x = -9.2 + i * 4.6 + (k % 2 ? 1.2 : 0), z = -6.6 - k * 0.95 - 0.5, v = k * 7 + i;
      const up = Math.round((0.5 + 0.5 * Math.sin(t * 7 * hype + i * 1.7 + k)) * 3) / 3;
      fx1(out, `crowd${v % 16}|${up}`, 512, 256, (p) => fxCrowdF(p, v % 16, up), x, y, z, 4.6, 2.3);
    }
    for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { // side stands
      const x = sd * (4.9 + k * 0.95 + 0.5), z = -5.2 + i * 3.6 + (k % 2 ? 1.0 : 0), v = 40 + k * 9 + i * 2 + (sd > 0 ? 1 : 0);
      const up = Math.round((0.5 + 0.5 * Math.sin(t * 7 * hype + i * 1.3 + k + sd)) * 3) / 3;
      if (!near(cam, x, y, z) && z < cam.pos.z - 5.5) fx1(out, `crowd${v % 16}|${up}`, 512, 256, (p) => fxCrowdF(p, v % 16, up), x, y, z, 4.0, 2.0);
    }
  }
};
const hearts = (out: Stage, t: number, t0: number, n: number) => {
  for (let i = 0; i < n; i++) {
    const u = ((t - t0) * 0.45 + hh(i, 3)) % 1, px = -6 + 12 * hh(i, 5), py = 2.2 + 5 * u, pz = -7.5 + 2 * hh(i, 7), s = (0.7 + 0.4 * hh(i, 2)) * Math.sin(Math.PI * Math.min(1, u * 1.4));
    fx1(out, `heart${i % 2}`, 256, 256, (p) => fxHeart(p, i % 2 ? "#ff4f7a" : "#ff8fb0"), px, py, pz, 0.8 * s, 0.8 * s, 0.2 * Math.sin(t * 3 + i));
  }
};

// ---------------- 1: hook — two smashes rocket past him ----------------
const hook = (cam: CamInfo, out: Stage, t: number) => {
  const l1 = F1[0].t1, l2 = F1[1].t1;
  let fo: FrontOpts, dx = 0;
  if (t < l1 + 0.15) { fo = pose("lungeR", "shock"); dx = 0.35; }
  else if (t < F1[1].t0 - 0.05) { fo = pose("ready", "nervous", { look: 0.6 }); dx = 0.35 * (1 - smooth((t - l1 - 0.15) / 0.4)); }
  else if (t < l2 + 0.6) { fo = pose("lungeL", "shock"); dx = -0.35 * smooth((t - F1[1].t0 + 0.05) / 0.15); }
  else if (t < W.four - 0.1) { fo = pose("ready", "dazed"); dx = -0.35; }
  else { fo = pose("slump", "dazed"); dx = -0.35; }
  plF(cam, out, [PL[0] + 0.9 + dx * 0.6, 0, PL[2]], fo, t, [l1 + 0.15, F1[1].t0 - 0.05, W.four - 0.1]);
  const arm = t < 1.0 ? rSwing(t, F1[0].t0 + 0.04) : rSwing(t, F1[1].t0 + 0.04);
  const cheer = at(t, W.four), face = cheer ? "star" : t < 2.2 ? "focus" : "happy";
  rb(cam, out, t, RB, cheer ? mixArm(RP.ready, RP.up, smooth((t - W.four + 0.07) / 0.2)) : arm, face);
  if (cheer) sparkles(out, [RB[0], 2.55, RB[2]], t, 0.3, 0.55);
  shuttle(cam, out, t, F1, 2.0);
  crowd(cam, out, t, 1.2);
};

// ---------------- 2: the hall — him vs the robot ----------------
const arena = (cam: CamInfo, out: Stage, t: number) => {
  const wave = at(t, W.shi) && t < W.versus;
  plF(cam, out, PL, wave ? pose("wave", "grin") : pose("ready", "stern"), t, [W.shi, W.versus]);
  if (wave) sparkles(out, [PL[0], 2.4, PL[2]], t, 0.25, 0.4);
  const hi = at(t, W.yulong);
  rb(cam, out, t, RB, hi ? mixArm(RP.ready, RP.over, smooth((t - W.yulong) / 0.25)) : RP.ready, hi ? "happy" : "focus");
  if (hi) { const q = off(cam, [RB[0], 2.45, RB[2]], -0.45, 0); fx1(out, "waves", 256, 256, (p) => fxWaves(p, (t * 2) % 1), q[0], q[1], q[2], 0.55, 0.55, -0.6); }
  crowd(cam, out, t, 1.3);
};

// ---------------- 3: radar eyes, two-metre reach, a world record ----------------
const record = (cam: CamInfo, out: Stage, t: number) => {
  const wide = at(t, W.two), rec = at(t, W.world2);
  const arm = wide && !rec ? mixArm(RP.ready, RP.wide, smooth((t - W.two + 0.07) / 0.3)) : rec ? mixArm(RP.wide, RP.up, smooth((t - W.world2 + 0.07) / 0.3)) : RP.ready;
  const face = rec ? "star" : at(t, W.radar) && !wide ? "wide" : "focus";
  rb(cam, out, t, RB, arm, face);
  const s = ROBOT.s;
  if (at(t, W.radar) && !wide) { const e = onCard(cam, RB, 300, 265, s, 0.3), rot = 0.55 * Math.sin((t - W.radar) * 3.2), L = 1.5 * pop(t - W.radar + 0.07);
    const c: V3 = [e[0] + cam.right.x * Math.sin(rot) * L / 2, e[1] - Math.cos(rot) * L / 2, e[2] + cam.right.z * Math.sin(rot) * L / 2];
    fx1(out, "scan", 256, 512, fxScan, c[0], c[1], c[2], 0.9 * L / 1.5, L, rot, true); }
  if (wide && !rec) { const d = t - W.reach + 0.1, k = clamp01(d / 0.45); if (d > 0) { const q = onCard(cam, RB, 150, 330, s, 0.2); fx1(out, `tape${Math.floor(k * 6)}`, 320, 200, (pp) => fxTape(pp, k), q[0], q[1], q[2], 0.8 * pop(d), 0.5 * pop(d)); } }
  if (rec) { const d = t - W.record + 0.1, q = onCard(cam, RB, 300, 470, s, 0.2); fx1(out, "medal", 200, 300, fxMedal, q[0], q[1], q[2], 0.3 * pop(d), 0.45 * pop(d)); sparkles(out, [RB[0], 2.25, RB[2]], t, 0.2, 0.4); }
  crowd(cam, out, t, 1.0);
};

// ---------------- 4: 1,400 hits in a row ----------------
const rally = (cam: CamInfo, out: Stage, t: number) => {
  const F = rallyFlights();
  const hitsRb = F.filter((f) => f.by === "rb").map((f) => f.t0 + 0.04), hitsPl = F.filter((f) => f.by === "pl").map((f) => f.t0 + 0.04);
  const nearPl = hitsPl.reduce((b, h) => (Math.abs(t - h) < Math.abs(t - b) ? h : b), -99);
  const d = t - nearPl, tired = t > W.fourteen + 0.6;
  const fo = d > -0.25 && d < 0.05 ? pose("overhead", tired ? "pained" : "stern") : d >= 0.05 && d < 0.3 ? pose("follow", tired ? "pained" : "stern") : pose("ready", tired ? "pained" : "stern");
  plF(cam, out, PL, fo, t);
  if (tired) for (let i = 0; i < 2; i++) { const u = (t * 0.9 + i * 0.5) % 1, q = onCard(cam, PL, i ? 400 : 200, 300 - 60 * u, 1, 0.14); fx1(out, "sweat", 128, 160, fxSweat, q[0], q[1], q[2], 0.12, 0.15); }
  const nearRb = hitsRb.reduce((b, h) => (Math.abs(t - h) < Math.abs(t - b) ? h : b), -99);
  rb(cam, out, t, RB, rSwing(t, nearRb), "focus");
  shuttle(cam, out, t, F, 1.5);
  void RALLY_T0; void RALLY_DT;
  crowd(cam, out, t, 1.5);
};

// ---------------- 5: he spots its weakness ----------------
const weak = (cam: CamInfo, out: Stage, t: number) => {
  const idea = at(t, W.weakness);
  plF(cam, out, PL, idea ? pose("ready", "grin", { look: 0.3 }) : pose("ready", "stern", { look: -0.4 }), t, [W.spotted, W.weakness]);
  if (idea) { const d = t - W.weakness + 0.07, q = onCard(cam, PL, 300, 40, 1, 0.12); fx1(out, "bulb" + (d > 0.12 ? 1 : 0), 256, 256, (p) => fxBulb(p, d > 0.12 ? 1 : 0), q[0], q[1], q[2], 0.48 * pop(d), 0.48 * pop(d)); }
  else if (at(t, W.spotted)) { const q = onCard(cam, PL, 470, 120, 1, 0.12); fx1(out, "q", 200, 300, fxQ, q[0], q[1], q[2], 0.22, 0.33, 0.15); }
  crowd(cam, out, t, 0.8);
};

// ---------------- 6: the arm needs a moment to get into position ----------------
const slow = (cam: CamInfo, out: Stage, t: number) => {
  const k = smooth((t - W.arm) / (W.position - W.arm + 0.05)), done = t > W.position + 0.05;
  const arm = mixArm({ ...RP.low, racket: 150 }, RP.over, k);
  rb(cam, out, t, RB, arm, done ? "dots" : "focus", { look: done ? -5 : 0 });
  if (!done && t > W.arm - 0.1) { const q = onCard(cam, RB, 470, 150, ROBOT.s, 0.3); fx1(out, `load${Math.floor(t * 10) % 8}`, 256, 256, (p) => fxLoading(p, (t * 1.25) % 1), q[0], q[1], q[2], 0.62, 0.62); }
  if (done) { const d = t - W.position - 0.05, q = onCard(cam, RB, 300, 120, ROBOT.s, 0.2); fx1(out, "q", 200, 300, fxQ, q[0], q[1], q[2], 0.26 * pop(d), 0.39 * pop(d), 0.1); }
  shuttle(cam, out, t, F6, 2.0);
  crowd(cam, out, t, 0.9);
};

// ---------------- 7: fast smashes, sudden stops, fake-outs ----------------
const comeback = (cam: CamInfo, out: Stage, t: number) => {
  let fo: FrontOpts, lift = 0, dx = 0;
  const ds = t - SMASH_T, dd = t - DROP_T, df = t - FAKE_T;
  if (ds < -0.45) fo = pose("ready", "stern");
  else if (ds < 0.02) { fo = pose("overhead", "stern"); lift = 0.32 * Math.sin(Math.PI * clamp01((ds + 0.45) / 0.6)); }
  else if (dd < -0.3) { fo = pose("follow", "grin"); lift = 0.32 * Math.sin(Math.PI * clamp01((ds + 0.45) / 0.6)); }
  else if (dd < 0.35) fo = pose("tap", "smile");
  else if (df < -0.55) fo = pose("ready", "grin");
  else if (df < 0.02) { fo = pose("lungeL", "stern", { look: -0.8 }); dx = -0.25 * smooth((df + 0.55) / 0.2); }
  else { fo = pose("lungeR", "laugh"); dx = -0.25 + 0.25 * smooth(df / 0.2); }
  plF(cam, out, [PL[0] + 0.65 + dx, 0, PL[2]], fo, t, [], Math.max(0, lift));
  const P = robotPos7(t);
  let arm = RP.ready, face: NeoPose["face"] = "focus";
  const late = (th: number, to: RArm) => { const d = t - th; return d < 0 ? null : d < 0.8 ? mixArm(RP.ready, to, smooth(d / 0.6)) : mixArm(to, RP.ready, smooth((d - 0.8) / 0.3)); };
  const a1 = late(SMASH_T + 0.2, RP.over), a2 = late(DROP_T + 0.3, RP.reachF), a3 = late(FAKE_T - 0.2, { ...RP.wide, la: 20, le: 30 });
  if (a3) { arm = a3; face = df > 0.5 ? "dots" : "wide"; } else if (a2 && dd < 1.0) { arm = a2; face = dd > 0.6 ? "dots" : "focus"; } else if (a1 && ds < 1.0) { arm = a1; face = ds > 0.4 ? "dots" : "focus"; }
  rb(cam, out, t, P, arm, face);
  // the "loading" ring follows its slow arm on each shot
  for (const [th, d] of [[SMASH_T + 0.2, ds], [DROP_T + 0.3, dd]] as const) if (t > th && t < th + 0.7 && d < 1) { const q = onCard(cam, P, 520, 230, ROBOT.s, 0.2); fx1(out, `load${Math.floor(t * 10) % 8}`, 256, 256, (p) => fxLoading(p, (t * 1.25) % 1), q[0], q[1], q[2], 0.5, 0.5); }
  shuttle(cam, out, t, F7, 1.5);
  crowd(cam, out, t, 1.6);
};

// ---------------- 8: 21-13, 23-21, the human wins ----------------
const win = (cam: CamInfo, out: Stage, t: number) => {
  const p: V3 = [0.0, 0, PL[2]];
  const big = at(t, W.human), two = at(t, W.t23);
  const lift = big ? 0.35 * Math.abs(Math.sin(Math.PI * clamp01((t - W.human + 0.07) / 0.55))) * (t < W.human + 1.6 ? 1 : 0) : 0;
  plF(cam, out, p, big ? pose("arms", "laugh") : two ? pose("arms", "grin") : at(t, W.t21) ? pose("fist", "grin") : pose("ready", "stern"), t, [W.t21, W.t23, W.human], lift);
  if (big) { sparkles(out, [p[0], 2.5, p[2]], t, 0.24, 0.5);
    for (let i = 0; i < 16; i++) { const u = clamp01((t - W.human) / 1.6 + hh(i, 4) * 0.2), x = -1.6 + 3.2 * hh(i, 1), y = 3.6 - 3.2 * u, z = 1.0 + 1.2 * hh(i, 6); if (u < 1) fx1(out, `conf${i % 5}`, 64, 64, (pp) => fxConfetti(pp, i % 5), x + 0.2 * Math.sin(t * 4 + i), y, z, 0.1, 0.1, t * 3 + i); } }
  const sag = smooth((t - W.t21) / 0.6);
  rb(cam, out, t, [RB[0] + 0.25, 0, -1.1], mixArm(RP.ready, RP.low, sag), t < W.t21 ? "focus" : t < W.human ? "dots" : "sad", { head: 12 * sag });
  if (big) hearts(out, t, W.human, 12);
  crowd(cam, out, t, big ? 2.2 : 1.4);
};

// ---------------- 9: "they might have turned it down" ----------------
const verdict = (cam: CamInfo, out: Stage, t: number) => {
  const k = 1 - 0.9 * smooth((t - W.turned + 0.05) / 0.5), sleepy = smooth((t - W.turned - 0.2) / 0.8);
  rb(cam, out, t, RB, mixArm(RP.ready, { ...RP.low, racket: 150 }, sleepy), sleepy > 0.4 ? "closed" : "focus", { head: 14 * sleepy });
  const q = onCard(cam, RB, 40, 150, ROBOT.s, 0.25), d = t - W.his + 0.07;
  if (d > 0) fx1(out, `dial${Math.round(k * 30)}`, 320, 320, (p) => fxDial(p, k), q[0], q[1], q[2], 0.62 * pop(d), 0.62 * pop(d));
  if (at(t, W.turned)) { const d2 = t - W.turned, a = onCard(cam, RB, 40, -20, ROBOT.s, 0.25); fx1(out, "arrowDown", 192, 256, fxArrowDown, a[0], a[1] - 0.15 * ((d2 * 2) % 1), a[2], 0.22 * pop(d2), 0.29 * pop(d2)); }
  if (t > W.down + 0.3) { const z = onCard(cam, RB, 470, 110, ROBOT.s, 0.25); fx1(out, `zzz${Math.floor(((t * 0.8) % 1) * 8)}`, 256, 256, (p) => fxZzz(p, (t * 0.8) % 1), z[0], z[1], z[2], 0.4, 0.4); }
  crowd(cam, out, t, 0.8);
};

// ---------------- 10: could you beat it? ----------------
const ending = (cam: CamInfo, out: Stage, t: number) => {
  const pp: V3 = [-0.3, 0, 2.7], bp: V3 = [1.05, 0, -2.0];
  plF(cam, out, pp, pose("offer", at(t, W.send) ? "grin" : "smile", { look: 0.2 }), t, [W.send]);
  const curl = 0.5 + 0.5 * Math.sin(t * 9);
  rb(cam, out, t, bp, { la: 70, le: -95 - 35 * curl, ra: 130, re: 20, racket: -30 }, at(t, W.send) ? "star" : "smug");
  if (at(t, W.send)) sparkles(out, [bp[0], 2.5, bp[2]], t, 0.24, 0.45);
  crowd(cam, out, t, 1.6);
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  [hook, arena, record, rally, weak, slow, comeback, win, verdict, ending][id - 1](cam, out, t);
  return out;
};
export { FPS };
void INK; void rrect; void bodySide; void fxBurst; void fxRing; void fxCheck; void fxDrop; void fxStar; void fxBang; void fxPow; void fxShake; void bodyFront;
void smooth; void COURT; void fxEye; void fxLive; void fxBolt; void fxTowel; void fxCrowdF;
