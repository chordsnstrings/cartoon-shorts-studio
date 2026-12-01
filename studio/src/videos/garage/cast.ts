// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK, rrect } from "./toon";
import { FPS, SHOTS, W, clamp01, at, V3, ROBOT, LANE, SHOPPER1, SHOPPER4, PED6, KIOSK, WORKER, carsAt, bayX, CEIL } from "./story";
import { fxSparkle, fxPow, fxWaves, fxShake } from "./robot";
import { fxBurst } from "./toon";
import { fxQ, fxCheck } from "./dfx";
import { fxDrop, fxPoof, fxBag, fxTarget, fxScan, fxRemote, fxBayIcon, fxBang, fxSkid } from "./gfx";
import { drawRobot, RobotPose } from "./agent";
import { DOMES } from "./build";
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

// ================= the garage short's cast =================
const who = (i: number, o: Outfit) => ({ i, o, okey: JSON.stringify(o) });
const SHOPPER: Outfit = { jacket: "#e85d75", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#2f2228", skin: "#f5d2b0" };
const PED: Outfit = { jacket: "#5a8fc2", pants: "#4a4e60", boots: "#2b2630", hat: "hair", hair: "#5a3b2a", skin: "#e8c09a" };
const MANAGER: Outfit = { jacket: "#2f3f66", pants: "#3a3a48", boots: "#2b2630", hat: "hair", hair: "#2a2028", skin: "#f0c8a0", build: "stout" };
const WORKERO: Outfit = { jacket: "#f08a24", pants: "#3b4a6a", boots: "#2b2630", hat: "cap", cap: "#f2d23a", skin: "#c98f6a" };
const fx1 = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });
const standP = (cam: CamInfo, out: Stage, i: number, o: Outfit, p: V3, fo: FrontOpts, t: number, shadow = true) => {
  out.places.push(person(cam, who(i, o), p[0], p[1], p[2], { side: false, mirror: false }, { mode: "stand", ...fo, blink: lidAt(t, i) }, {}));
  if (shadow) blob(out, p[0], 0, p[2], 1, 0.9);
};
/** someone walking from a to b (world), phase from distance walked; front or side view by the camera angle */
const walkP = (cam: CamInfo, out: Stage, i: number, o: Outfit, p: V3, dir: [number, number], dist: number, t: number, expr: Expr = "smile", frozen = false) => {
  const v = viewOf(cam, p[0], p[2], dir[0], dir[1]), phase = (dist / 1.6) % 1;
  out.places.push(person(cam, who(i, o), p[0], p[1], p[2], v, { mode: frozen ? "stand" : "stroll", phase, expr, blink: lidAt(t, i) },
    { mode: "march", phase, expr, stride: 0.85 * v.fs, blink: lidAt(t, i) }));
  blob(out, p[0], 0, p[2], 1, 0.9);
  return v;
};
/** horizontal look (-1 left .. 1 right on screen) from a card at (x, z) toward a world point */
const lookAt = (cam: CamInfo, x: number, z: number, p: V3) => {
  const dx = p[0] - x, dz = p[2] - z, r = cam.right;
  return Math.max(-1, Math.min(1, (dx * r.x + dz * r.z) / 0.6));
};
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

// ---------------- the robot ----------------
const RPOS: V3 = [ROBOT.x, 0.07, ROBOT.z];
const robotLid = (t: number) => lidAt(t, 9);
const robotP = (cam: CamInfo, out: Stage, P: RobotPose, t: number, pos: V3 = RPOS) => {
  const d = cam.pos.distanceTo(tmp.set(pos[0], 1.3, pos[2])) / ROBOT.s;
  const [w, h, k] = tier(d), light = light2D(cam, false);
  const pose: RobotPose = { vest: true, apron: false, blink: robotLid(t), ...P, light };
  out.places.push({ key: `R|${fkey(pose)}`, x: pos[0], y: pos[1], z: pos[2], scale: ROBOT.s, size: [w, h, k], draw: (p) => drawRobot(p, pose) });
  blob(out, pos[0], 0.07, pos[2], ROBOT.s * 0.9, 0.85);
};
/** a quick raise from hanging to the target shoulder angle over 0.25 s */
const raise = (t: number, t0: number, to: number, from = 12) => from + (to - from) * clamp01((t - t0) / 0.22) ** 0.7;
const IDLE: RobotPose = { la: 14, le: 18, ra: 14, re: 18 };
/** marshalling wave of the near arm (palm open) */
const waveR = (t: number, sp = 11): RobotPose => ({ la: 14, le: 18, ra: 120, re: 40 + 30 * Math.sin(t * sp), handR: "palm" });

/** brake fx at the front wheels of a car pose: skid ticks + low dust puffs */
const brakeFx = (out: Stage, x: number, z: number, t: number, t0: number) => {
  const u = t - t0;
  if (u < 0 || u > 0.9) return;
  for (const s of [-1, 1]) {
    const wx = x + 1.45, wz = z + s * 0.85;
    if (u < 0.45) fx1(out, "shake", 256, 256, fxShake, wx + 0.3, 0.45, wz + s * 0.25, 0.55, 0.55, s * 0.6);
    const v = clamp01(u / 0.9);
    fx1(out, `pf${Math.floor(v * 24)}`, 300, 300, (p) => fxPoof(p, v), wx + 0.4 + 0.4 * v, 0.25 + 0.25 * v, wz + s * 0.3, 0.5 + 0.5 * v, 0.5 + 0.5 * v, 0, true);
    out.fx.push({ key: "skid", cw: 256, ch: 64, draw: fxSkid, x: wx - 0.9, y: 0.014, z: wz, w: 1.8, h: 0.22, flat: true });
  }
};

// ---------------- 1: the hook ----------------
const hook = (cam: CamInfo, out: Stage, t: number) => {
  const go = at(t, W.garage);
  const P: RobotPose = go ? { ...waveR(t, 12), face: "happy" } : { la: raise(t, -0.12, 96, 60), le: raise(t, -0.12, 86, 40), ra: 14, re: 18, handL: "palm", face: t < 1.4 ? "wide" : "happy" };
  robotP(cam, out, P, t);
  const car = carsAt(1, t)[0];
  brakeFx(out, car.x, car.z, t, 0.55);
  if (t > 0.6 && t < 1.15) { const s = pop(t - 0.6); fx1(out, "bang", 200, 300, fxBang, ROBOT.x - 0.45, 2.05, ROBOT.z + 0.3, 0.2 * s, 0.3 * s, 0.1); }
  const sp = SHOPPER1(t), dist = 2.6 - sp[2];
  if (t > 0.3) {
    const v = walkP(cam, out, 1, SHOPPER, sp, [0, -1], dist, t, t < 2.0 ? "nervous" : "smile");
    const bp = onCard(cam, sp, v.side ? (v.mirror ? 250 : 350) : 400, 560, 1, 0.1);
    fx1(out, "bag", 200, 260, fxBag, bp[0], bp[1], bp[2], 0.28, 0.36);
  }
  if (go) sparkles(out, [ROBOT.x, 2.3, ROBOT.z], t, 0.14, 0.25);
};
// ---------------- 3: waves a car in, points to the free bay ----------------
const waves = (cam: CamInfo, out: Stage, t: number) => {
  const pt = at(t, W.points);
  const P: RobotPose = pt ? { la: 14, le: 18, ra: raise(t, W.points - 0.06, 88, 120), re: 4, handR: "point", face: "happy", head: 6 }
    : at(t, W.waves) ? { ...waveR(t, 12), face: "happy" } : { ...IDLE, face: "dots" };
  robotP(cam, out, P, t);
  const df = t - (W.free - 0.08);
  if (df > 0) { const s = pop(df); const b: V3 = [bayX(3), CEIL - 0.75, 3.2]; fx1(out, "check", 256, 256, fxCheck, b[0], b[1] + 0.04 * Math.sin(df * 5), b[2], 0.85 * s, 0.85 * s); sparkles(out, [b[0], b[1] - 0.6, b[2] + 0.5], t, 0.3, 0.6); }
};
// ---------------- 4: someone walks out: palm up, everybody stops ----------------
const stopShot = (cam: CamInfo, out: Stage, t: number) => {
  const palm = at(t, W.palm), frozen = t >= W.everybody - 0.05 && t < W.everybody + 0.45;
  const P: RobotPose = palm ? { la: raise(t, W.palm - 0.06, 96), le: raise(t, W.palm - 0.06, 86, 20), ra: 14, re: 18, handL: "palm", face: frozen ? "squint" : "wide" }
    : { ...IDLE, face: at(t, W.out) ? "wide" : "dots", look: 10 };
  robotP(cam, out, P, t);
  const sp = SHOPPER4(t), dist = 1.6 - sp[2];
  if (t > 9.6) {
    const v = walkP(cam, out, 2, PED, sp, [0, -1], dist, t, frozen ? "shock" : palm ? "nervous" : "smile", frozen);
    if (frozen) fx1(out, "shake", 256, 256, fxShake, sp[0], 2.25, sp[2], 0.7, 0.7);
    void v;
  }
  const car = carsAt(4, t)[0];
  brakeFx(out, car.x, car.z, t, 11.25);
};
// ---------------- 5: the twist: it isn't using its own eyes ----------------
const eyes = (cam: CamInfo, out: Stage, t: number) => {
  const cover = at(t, W.not), peek = at(t, W.own);
  const P: RobotPose = cover ? { la: 14, le: 18, ra: 14, re: 18, cover: true, peek, face: peek ? "dots" : "happy" }
    : { ...IDLE, face: at(t, W.twist) ? "smug" : "happy", look: at(t, W.twist) ? 0 : -8, head: at(t, W.twist) ? -5 : 0 };
  robotP(cam, out, P, t);
  const dq = t - (W.eyes - 0.05);
  if (dq > 0) { const s = pop(dq), q = off(cam, [ROBOT.x, 2.3, ROBOT.z], 0.42, 0.05 * Math.sin(dq * 6)); fx1(out, "q", 200, 300, fxQ, q[0], q[1], q[2], 0.22 * s, 0.33 * s, -0.12); }
};
// ---------------- 6: ceiling cameras spot every car and person; the AI tells the robot ----------------
const ceilingCams = (cam: CamInfo, out: Stage, t: number) => {
  robotP(cam, out, at(t, W.tells) ? { ...IDLE, ra: 60, re: 70, face: "star", head: -6 } : { ...IDLE, face: "happy" }, t);
  const pp = PED6(t);
  walkP(cam, out, 3, SHOPPER, pp, [1, 0], pp[0] + 6.5, t, "smile");
  // scan cones under the domes (soft, camera-facing, apex at the lens)
  const sc = t - (W.cameras - 0.1);
  if (sc > 0) for (const [x, y, z] of DOMES) { const k = clamp01(sc / 0.4); if (Math.abs(x - 2) > 12) continue;
    fx1(out, "scan", 256, 512, fxScan, x, y - 1.25 * k, z, 1.9 * k, 2.5 * k, 0, true); }
  const targets: [number, V3, number, number][] = [
    [W.spot, [carsAt(6, t)[0].x, 0.95, LANE], 2.6, 1.6], [W.every, [bayX(-1), 0.95, -5.6], 2.4, 1.5], [W.every + 0.2, [bayX(0), 0.95, 5.6], 2.4, 1.5],
    [W.car, [bayX(-3), 0.95, 5.6], 2.4, 1.5], [W.car + 0.15, [bayX(1), 0.95, -5.6], 2.4, 1.5], [W.person, [pp[0], 1.1, pp[2]], 1.1, 2.2],
  ];
  if (t < W.and + 0.3) for (const [t0, p, w, h] of targets) { const d = t - (t0 - 0.06); if (d < 0) continue; const k = clamp01(d / 0.2);
    fx1(out, `tg${Math.round(k * 5)}`, 512, 384, (pp2) => fxTarget(pp2, k), p[0], p[1], p[2], w * (0.8 + 0.2 * k), h * (0.8 + 0.2 * k)); }
  // the AI tells the robot: signal arcs hop from the nearest dome down to its head
  const da = t - (W.and - 0.05);
  if (da > 0) {
    const [dx, dy, dz] = DOMES.reduce((b, d) => (Math.abs(d[0] - ROBOT.x) < Math.abs(b[0] - ROBOT.x) ? d : b));
    for (let i = 0; i < 3; i++) { const v = ((da * 1.4 + i / 3) % 1);
      const x = dx + (ROBOT.x - dx) * v, y = dy + (2.25 - dy) * v, z = dz + (ROBOT.z - dz) * v;
      fx1(out, `wv${Math.floor(((da * 2) % 1) * 12)}`, 256, 256, (p) => fxWaves(p, (da * 2) % 1), x, y, z, 0.9, 0.9, Math.PI); }
  }
  if (at(t, W.robot2)) { const s = pop(t - W.robot2 + 0.06); fx1(out, "bang", 200, 300, fxBang, ROBOT.x + 0.35, 2.55, ROBOT.z, 0.2 * s, 0.3 * s, -0.1); }
};
// ---------------- 7: a human types the free spaces in ----------------
const MAN: V3 = [KIOSK.x, 0, KIOSK.z + 0.6];
const kiosk = (cam: CamInfo, out: Stage, t: number) => {
  const taps = [W.types, W.types + 0.24, W.types + 0.47, W.in2];
  const typing = at(t, W.human);
  let tapR = false;
  for (const tt of taps) if (t > tt - 0.07 && t < tt + 0.06) tapR = true;
  standP(cam, out, 4, MANAGER, MAN, { expr: at(t, W.in2) ? "smile_closed" : "neutral", look: at(t, W.in2) ? 0 : lookAt(cam, MAN[0], MAN[2], [KIOSK.x, 1.0, KIOSK.z]), headTilt: typing ? 4 : 0,
    reach: typing ? [[255, 452], [338, tapR ? 462 : 430]] : [[250, 455], [350, 455]] }, t);
  const dq = t - (W.number - 0.05);
  if (dq > 0 && !typing) { const s = pop(dq), q = off(cam, [MAN[0], 2.45, MAN[2]], 0.5, 0); fx1(out, "q", 200, 300, fxQ, q[0], q[1], q[2], 0.26 * s, 0.39 * s, -0.12); }
  taps.forEach((tt, i) => { const d = t - (tt - 0.04); if (d < 0) return;
    const sk = clamp01(1 - d / 0.25); if (sk > 0) { const q = onCard(cam, MAN, 338, 462, 1, 0.5); fx1(out, `sp${Math.floor(sk * 10)}`, 256, 256, (pp) => fxSparkle(pp, sk), q[0], q[1], q[2], 0.16, 0.16); }
    const s = pop(d), q = off(cam, [KIOSK.x, 1.45 + 0.05 * Math.min(d, 1.2), KIOSK.z + 0.6], 0.5, 0.27 * i); fx1(out, "bayIcon", 256, 256, fxBayIcon, q[0], q[1], q[2], 0.32 * s, 0.32 * s); });
};
// ---------------- 8: a safety worker stands by with a remote stop button ----------------
const worker = (cam: CamInfo, out: Stage, t: number) => {
  const up = at(t, W.remote), lit = at(t, W.button) && Math.floor((t - W.button) * 6) % 2 === 0;
  robotP(cam, out, { ...IDLE, face: up ? "wide" : "dots", look: up ? 14 : 6, head: up ? 4 : 0 }, t);
  standP(cam, out, 5, WORKERO, WORKER, { expr: at(t, W.stop) ? "grin" : "stern", look: up ? 0 : lookAt(cam, WORKER[0], WORKER[2], [ROBOT.x, 1.3, ROBOT.z]), headTilt: -2,
    reach: [null, up ? [470, 430] : [440, 500]] }, t);
  const q = onCard(cam, WORKER, up ? 478 : 448, up ? 405 : 475, 1, 0.12);
  fx1(out, `remote${lit ? 1 : 0}`, 256, 320, (p) => fxRemote(p, lit ? 1 : 0), q[0], q[1], q[2], 0.22, 0.275);
  if (at(t, W.stop)) sparkles(out, off(cam, [q[0], q[1] + 0.05, q[2]], 0, 0), t, 0.1, 0.12);
  if (up) { const d = t - W.remote; if (d < 1.6) { const s = pop(d), r = onCard(cam, RPOS, 250, 380, ROBOT.s, 0.1); fx1(out, "drop", 128, 160, fxDrop, r[0], r[1] - 0.1 * Math.min(d, 1), r[2], 0.12 * s, 0.15 * s); } }
};
// ---------------- 9: would you follow its hand signals? ----------------
const ending = (cam: CamInfo, out: Stage, t: number) => {
  const face = at(t, W.cant) ? true : false, fp = at(t, W.park + 0.1);
  let P: RobotPose;
  if (fp) P = { la: 14, le: 18, ra: 14, re: 18, facepalm: true, face: "closed" };
  else if (at(t, W.send)) P = { la: 14, le: 18, ra: raise(t, W.send - 0.06, 84, 20), re: 6, handR: "point", face: face ? "wide" : "happy", look: face ? 12 : 6, head: 4 };
  else if (at(t, W.hand)) { const s = Math.sin(t * 10); P = { la: 110 + 20 * s, le: 50, ra: 110 - 20 * s, re: 50, handL: "palm", handR: "palm", face: "happy" }; }
  else P = { ...waveR(t, 10), face: "happy" };
  robotP(cam, out, P, t);
  const car = carsAt(9, t)[0];
  if (car) {
    const d = t - 31.6;
    if (d > -0.02 && d < 0.4) { const k = clamp01(d / 0.3), nx = car.x + Math.cos(car.yaw) * 2.35, nz = car.z - Math.sin(car.yaw) * 2.35;
      fx1(out, `pw${Math.floor(k * 8)}`, 512, 512, (p) => fxPow(p, k), nx, 0.7, nz, 0.9, 0.9); }
  }
  if (fp) { const d = t - W.park - 0.1, s = pop(d), r = onCard(cam, RPOS, 215, 470, ROBOT.s, 0.15); fx1(out, "drop", 128, 160, fxDrop, r[0], r[1] - 0.08 * Math.min(d, 1), r[2], 0.13 * s, 0.16 * s); }
};
const outside = (_cam: CamInfo, _out: Stage, _t: number) => {};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  [hook, outside, waves, stopShot, eyes, ceilingCams, kiosk, worker, ending][id - 1](cam, out, t);
  return out;
};
export { FPS };
void INK; void rrect; void bodySide; void fxBurst; void Pen;
