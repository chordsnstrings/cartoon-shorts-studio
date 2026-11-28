// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, Expr, FrontOpts, SideOpts, INK, rrect } from "./toon";
import { FPS, SHOTS, W, clamp01, at, BUYER, FRIEND, ROBOT, ROBOT8, INSPECT, OWNER1, COURIER1, ROBOT1, TABLE, V3 } from "./story";
import { fxSparkle, fxPow, fxShake, fxCoin } from "./robot";
import { fxBurst, fxPuff } from "./toon";
import { fxClip, fxLens, fxQ } from "./dfx";
import { fxNoCard, fxThink, fxBank, fxShop, fxLock, fxGauge, LIMIT } from "./pfx";
import { drawRobot, RobotPose } from "./agent";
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


// ================= the AI-buys-nine-pizzas short's cast =================
const who = (i: number, o: Outfit) => ({ i, o, okey: JSON.stringify(o) });
const BUY: Outfit = { jacket: "#e8743a", pants: "#3b4a6a", boots: "#2b2630", hat: "hair", hair: "#3a2a22", skin: "#f5c9a0" };
const FRD: Outfit = { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", hat: "hair", hair: "#2a1e1a", skin: "#c99067", dress: "#7b5ac9" };
const CUR: Outfit = { jacket: "#d8453a", pants: "#2b2f3a", boots: "#2b2630", hat: "cap", cap: "#d8453a", skin: "#ecd0b6" };
const INSP: Outfit = { jacket: "#2a3d6a", pants: "#2b2f3a", boots: "#1e1a20", hat: "hair", hair: "#5a3b2a", skin: "#f5c9a0" };
const fx1 = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });
/** world point of a canvas point (cx, cy) on a camera-facing card of scale s standing at (x, y, z), nudged toward the camera */
export const onCard = (cam: { x: number; z: number }, x: number, y: number, z: number, cx: number, cy: number, s = 1, fwd = 0.06): [number, number, number] => {
  const dx = cam.x - x, dz = cam.z - z, n = Math.hypot(dx, dz) || 1, rx = dz / n, rz = -dx / n;
  const u = (cx - 300) * SU * s, v = (975 - cy) * SU * s;
  return [x + rx * u + (dx / n) * fwd, y + v, z + rz * u + (dz / n) * fwd];
};
/** a point beside a card: lateral metres along the camera's right, height y, nudged toward the camera */
const beside = (cam: CamInfo, x: number, z: number, lat: number, y: number, fwd = 0.1): V3 => {
  const dx = cam.pos.x - x, dz = cam.pos.z - z, n = Math.hypot(dx, dz) || 1;
  return [x + cam.right.x * lat + (dx / n) * fwd, y, z + cam.right.z * lat + (dz / n) * fwd];
};
const standP = (cam: CamInfo, out: Stage, i: number, o: Outfit, x: number, y: number, z: number, fo: FrontOpts, t: number, shadow = true) => {
  out.places.push(person(cam, who(i, o), x, y, z, { side: false, mirror: false }, { mode: "stand", ...fo, blink: lidAt(t, i) }, {}));
  if (shadow) blob(out, x, y, z, 1, 0.9);
};
const lookAt = (cam: CamInfo, x: number, z: number, p: [number, number, number]) => {
  const dx = p[0] - x, dz = p[2] - z, r = cam.right;
  return Math.max(-1, Math.min(1, (dx * r.x + dz * r.z) / 0.6));
};
const pow = (out: Stage, p: V3, t: number, t0: number, s = 1.3) => {
  const d = t - t0;
  if (d > 0 && d < 0.3) fx1(out, `pw${Math.floor(d * 30)}`, 512, 512, (pp) => fxPow(pp, d / 0.3), p[0], p[1], p[2], s, s);
};
const sparkles = (out: Stage, p: V3, t: number, s = 0.16, spread = 0.3) => {
  for (let i = 0; i < 3; i++) { const u = (t * 1.2 + i * 0.33) % 1, k = Math.sin(u * Math.PI); fx1(out, `sp${Math.floor(k * 10)}`, 256, 256, (pp) => fxSparkle(pp, k), p[0] - spread + spread * i, p[1] + 0.1 * (i % 2), p[2], s, s); }
};
const burst = (out: Stage, p: V3, t: number, t0: number, s = 1.0, col = "#fff3b0") => {
  const d = t - t0;
  if (d > 0 && d < 0.3) fx1(out, `bu${col}${Math.floor(d * 30)}`, 500, 500, (pp) => fxBurst(pp, Math.min(1, d * 3.3), col, 10, 40, 220), p[0], p[1], p[2], s, s);
};
const pop = (d: number, k = 1.1) => (d < 0 ? 0 : d < 0.25 ? Math.sin((d / 0.25) * Math.PI * 0.5) * k : 1);
const ROBOT_S = 1.15;
/** the AI helper robot card (design 600 x 1000, ~1.3 m x ROBOT_S) */
const robot = (cam: CamInfo, out: Stage, x: number, z: number, y: number, P: RobotPose, t: number, shadow = true) => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 0.8, z)) / ROBOT_S, [w, h, k] = tier(d);
  const pose: RobotPose = { apron: false, light: light2D(cam, false), blink: lidAt(t, 77) > 0.6 ? 1 : 0, ...P };
  out.places.push({ key: "robot|" + fkey(pose), x, y, z, scale: ROBOT_S, size: [w, h, k], draw: (p) => drawRobot(p, pose) });
  if (shadow) blob(out, x, Math.max(0, y), z, 0.9, 0.9);
};
const hopAt = (t: number, t0: number, a = 0.12) => { const d = t - t0; return d > 0 && d < 0.35 ? a * Math.sin((d / 0.35) * Math.PI) : 0; };
/** the thought bubble above a point (kind/n of fxThink), popping in at t0 */
const think = (cam: CamInfo, out: Stage, p: V3, kind: number, n: number, t: number, t0: number, s = 1.0, right = false) => {
  const d = t - t0;
  if (d < 0) return;
  const k = pop(d, 1.08) * s;
  fx1(out, `th${kind}_${n}_${right ? 1 : 0}`, 640, 520, (pp) => fxThink(pp, kind, n, right), p[0], p[1], p[2], 1.25 * k, 1.02 * k);
  void cam;
};
const people = (cam: CamInfo, out: Stage, t: number, b: FrontOpts, f: FrontOpts) => {
  standP(cam, out, 1, BUY, BUYER[0], 0, BUYER[2], b, t);
  standP(cam, out, 2, FRD, FRIEND[0], 0, FRIEND[2], f, t);
};

// ---------------- 1: the hook at the door ----------------
const hook = (cam: CamInfo, out: Stage, t: number) => {
  const no = at(t, W.no);
  standP(cam, out, 3, CUR, COURIER1[0], 0, COURIER1[2], { expr: "grin", look: 0.4, tilt: 3 * Math.sin(t * 5), headTilt: 4, reach: [[190, 700], [410, 700]] }, t);
  standP(cam, out, 1, BUY, OWNER1[0], OWNER1[1], OWNER1[2], { expr: no ? "laugh" : "shock", look: -0.3, headTilt: no ? 4 : -2, reach: [[150, 350], [450, 350]] }, t);
  const hop = 0.06 * Math.abs(Math.sin(t * 7));
  robot(cam, out, ROBOT1[0], ROBOT1[2], 0.01 + hop, { face: "star", la: 150 + 12 * Math.sin(t * 9), le: 25, ra: 150 - 12 * Math.sin(t * 9), re: 25, head: 6 * Math.sin(t * 5), sway: 4 * Math.sin(t * 5) }, t);
  const d = t - (W.no - 0.07);
  if (d > 0) {
    const s = pop(d, 1.15), p = beside(cam, ROBOT1[0], ROBOT1[2], 0.05, 2.05, 0.3);
    fx1(out, "nocard", 256, 256, fxNoCard, p[0], p[1], p[2], 0.55 * s, 0.55 * s, 0.08 * Math.sin(t * 6));
    burst(out, p, t, W.no - 0.07, 0.9);
  }
  const sp = beside(cam, COURIER1[0], COURIER1[2], 0.32, 1.05, 0.45);
  sparkles(out, sp, t, 0.14, 0.25);
};

// ---------------- 2: the team tells it the occasion ----------------
const team = (cam: CamInfo, out: Stage, t: number) => {
  const who2 = at(t, W.who);
  people(cam, out, t,
    { expr: at(t, W.told) ? "grin" : "smile", look: 0.8, headTilt: 3, reach: at(t, W.told) ? [[210, 560], [470, 470 + 20 * Math.sin(t * 7)]] : undefined },
    { expr: who2 ? "laugh" : "smile", look: 0.7, reach: who2 ? [[150, 470], [400, 560]] : undefined });
  robot(cam, out, ROBOT[0], ROBOT[2], 0.01, { face: at(t, W.helper) ? "happy" : "dots", la: 10, le: 20, ra: 20, re: 30, head: 5 * Math.sin(t * 6) }, t);
  think(cam, out, [(BUYER[0] + FRIEND[0]) / 2 + 0.25, 2.8, BUYER[2] + 0.05], 0, who2 ? 1 : 0, t, W.told - 0.1, 1.25);
};

// ---------------- 3: flavours, how many: nine ----------------
const flavours = (cam: CamInfo, out: Stage, t: number) => {
  const nine = at(t, W.nine2), sug = at(t, W.suggested);
  standP(cam, out, 2, FRD, FRIEND[0], 0, FRIEND[2], { expr: nine ? "laugh" : "smile", look: 0.8, headTilt: nine ? 5 : 0, reach: nine ? [[160, 380], [440, 380]] : undefined }, t);
  standP(cam, out, 1, BUY, BUYER[0], 0, BUYER[2], { expr: nine ? "grin" : "smile", look: 0.8 }, t);
  robot(cam, out, ROBOT[0], ROBOT[2], 0.01 + hopAt(t, W.nine2), { face: nine ? "star" : sug ? "dots" : "happy", la: nine ? 140 : 12, le: nine ? 20 : 25, ra: nine ? 140 : 70, re: nine ? 20 : 95, head: nine ? 0 : 6 }, t);
  const n1 = at(t, W.flavors + 0.5) ? 3 : at(t, W.flavors) ? 2 : 1;
  const n2 = clamp01((t - W.suggested + 0.05) / (W.nine2 - W.suggested)) * 9;
  const kind = sug ? 2 : 1, n = sug ? Math.max(1, Math.ceil(n2 - 1e-6)) : n1;
  const bp = beside(cam, ROBOT[0], ROBOT[2], -0.42, 2.2, 0.2);
  think(cam, out, bp, kind, n, t, W.picked - 0.15, nine ? 0.86 : 0.8, true);
  if (nine) sparkles(out, [bp[0], bp[1] + 0.42, bp[2]], t, 0.16, 0.4);
};

// ---------------- 4: pays from the bank, never sees the password ----------------
const pay = (cam: CamInfo, out: Stage, t: number) => {
  const cover = at(t, W.never);
  robot(cam, out, ROBOT[0], ROBOT[2], 0.01, cover ? { face: "happy", la: 0, le: 0, ra: 0, re: 0, cover: true, head: 3 * Math.sin(t * 9) } : { face: at(t, W.bank) ? "star" : "happy", la: 12, le: 20, ra: 38, re: 100, phone: true, head: 4 }, t);
  if (!cover) {
    const d = t - (W.paid - 0.1);
    if (d > 0) {
      const s = pop(d), a = beside(cam, ROBOT[0], ROBOT[2], -0.3, 1.78, 0.2), b = beside(cam, ROBOT[0], ROBOT[2], 0.36, 1.78, 0.2);
      fx1(out, "bank", 256, 256, fxBank, a[0], a[1], a[2], 0.4 * s, 0.4 * s);
      fx1(out, "shop", 256, 256, fxShop, b[0], b[1], b[2], 0.4 * s, 0.4 * s);
      if (at(t, W.straight)) for (let i = 1; i < 8; i++) { const u = i / 8; fx1(out, "pd", 64, 64, (pp) => pp.dot(32, 32, 20, "#ffffff"), a[0] + (b[0] - a[0]) * u, a[1] + 0.12 * Math.sin(u * Math.PI) - 0.01, a[2] + (b[2] - a[2]) * u - 0.01, 0.035, 0.035); }
      for (let i = 0; i < 3; i++) {
        const u = ((t - W.paid) * 1.1 + i / 3) % 1;
        if (t < W.straight - 0.05) continue;
        const q: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + 0.12 * Math.sin(u * Math.PI) + 0.02, a[2] + (b[2] - a[2]) * u];
        const sp = (Math.floor(t * 16) + i * 3) % 8; fx1(out, `coin${sp}`, 256, 256, (pp) => fxCoin(pp, sp / 8), q[0], q[1], q[2], 0.13, 0.13);
      }
    }
  } else {
    const s = pop(t - (W.never - 0.07)), p = beside(cam, ROBOT[0], ROBOT[2], 0.0, 1.86, 0.25);
    fx1(out, "lock", 256, 300, fxLock, p[0], p[1], p[2], 0.34 * s, 0.4 * s, 0.05 * Math.sin(t * 5));
    if (at(t, W.password)) sparkles(out, [p[0], p[1] + 0.12, p[2]], t, 0.1, 0.24);
  }
};

// ---------------- 5: only up to a limit ----------------
const limit = (cam: CamInfo, out: Stage, t: number) => {
  const k = Math.min(LIMIT, clamp01((t - W.spend) / (W.limit - W.spend)) * LIMIT), hit = at(t, W.limit);
  const push = hit ? Math.sin((t - W.limit) * 10) : 0;
  robot(cam, out, ROBOT[0], ROBOT[2], 0.01, hit ? { face: "squint", la: 15, le: 20, ra: 60 + 10 * push, re: 70, sway: -4 + 3 * push, look: 12 } : { face: "happy", la: 12, le: 20, ra: 40, re: 100, phone: true, head: 4 }, t);
  const g = beside(cam, ROBOT[0], ROBOT[2], 0.6, 1.25, 0.15), bz = false;
  fx1(out, `gauge${Math.round(k * 60)}_${bz ? 1 : 0}`, 240, 560, (pp) => fxGauge(pp, k, bz), g[0] + (hit ? 0.008 * Math.sin(t * 60) : 0), g[1], g[2], 0.38, 0.88);
  pow(out, [g[0], g[1] + 0.167, g[2] + 0.03], t, W.limit - 0.03, 0.45);
};

// ---------------- 6: the regulator watched ----------------
const regulator = (cam: CamInfo, out: Stage, t: number) => {
  people(cam, out, t, { expr: "laugh", look: 0.5, headTilt: 4 }, { expr: "grin", look: -0.4 });
  robot(cam, out, ROBOT[0], ROBOT[2], 0.01, { face: "happy", la: 12, le: 20, ra: 25, re: 40, head: 5 * Math.sin(t * 4) }, t);
  const [x, y, z] = INSPECT, w2 = at(t, W.watched);
  const lens: [number, number] = w2 ? [455, 330 + 12 * Math.sin((t - W.watched) * 4)] : [450, 380];
  standP(cam, out, 4, INSP, x, y, z, { expr: w2 ? "stern" : "neutral", look: 0.9, headTilt: 4, reach: [[175, 480], lens] }, t);
  const [cx, cy, cz] = onCard(cam.pos, x, y, z, 165, 450, 1, 0.12);
  fx1(out, "clip", 220, 300, fxClip, cx, cy, cz, 0.24, 0.33, 0.1);
  const [lx, ly, lz] = onCard(cam.pos, x, y, z, lens[0] + 10, lens[1] - 40, 1, 0.14);
  fx1(out, "lens", 300, 300, fxLens, lx, ly, lz, 0.32, 0.32, 0.6);
};

// ---------------- 7: pizza is only the beginning ----------------
const dreams = (cam: CamInfo, out: Stage, t: number) => {
  const beg = at(t, W.beginning);
  standP(cam, out, 2, FRD, FRIEND[0], 0, FRIEND[2], { expr: beg ? "shock" : at(t, W.only2) ? "nervous" : "smile", look: 0.8, headTilt: beg ? -3 : 0, reach: beg ? [[160, 380], [440, 380]] : undefined }, t);
  robot(cam, out, ROBOT[0], ROBOT[2], 0.01, { face: "smug", la: 12, le: 20, ra: 120, re: 40, head: 6 }, t);
  const n = beg ? 4 : at(t, W.only2 + 0.15) ? 3 : at(t, W.only2 - 0.3) ? 2 : 1;
  const grow = 1 + 0.06 * (n - 1);
  const bp = beside(cam, ROBOT[0], ROBOT[2], -0.4, 2.2, 0.2);
  think(cam, out, bp, 3, n, t, W.pizza - 0.25, 0.82 * grow, true);
  if (beg) sparkles(out, [bp[0], bp[1] + 0.45, bp[2]], t, 0.16, 0.42);
};

// ---------------- 8: would you let an AI spend your money? ----------------
const ending = (cam: CamInfo, out: Stage, t: number) => {
  const send = at(t, W.send);
  standP(cam, out, 2, FRD, FRIEND[0], 0, FRIEND[2], { expr: send ? "laugh" : "smile", look: 0.4, headTilt: send ? 4 : 0 }, t);
  robot(cam, out, ROBOT8[0], ROBOT8[2], 0.01 + hopAt(t, W.send, 0.08), { face: send ? "wink" : "happy", la: 40, le: 60, ra: 40, re: 60, box: true, head: 4 * Math.sin(t * 3) }, t);
  const d = t - W.would;
  if (d > 0 && !send) { const s = pop(d), q = beside(cam, ROBOT8[0], ROBOT8[2], -0.05, 1.98, 0.25); fx1(out, "q", 200, 300, fxQ, q[0], q[1], q[2], 0.22 * s, 0.33 * s, -0.15); }
  if (send) sparkles(out, beside(cam, ROBOT8[0], ROBOT8[2], 0, 1.75, 0.3), t, 0.14, 0.3);
  void TABLE; void pow;
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  [hook, team, flavours, pay, limit, regulator, dreams, ending][id - 1](cam, out, t);
  return out;
};
export { FPS };
