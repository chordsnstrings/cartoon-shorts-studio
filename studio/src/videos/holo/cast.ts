// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, FrontOpts, SideOpts } from "./toon";
import { FPS, SHOTS, W, smooth, clamp01, at, M, ROOM, OFFICE, PH, phoneAt, guessAt, OUTFIT_T, DRESS_T } from "./story";
import { fxSparkle, fxPow } from "./robot";
import { fxSweat, fxHeart } from "./duo_fx";
import { fxQ, fxRings, fxPlane } from "./emma_fx";
import { fxBowl, fxGlasses, fxHolo, fxCamNo, fxFaceCard, fxAsk, fxPoofBig } from "./hfx";
import { drawRobot, RobotPose } from "./agent";
import { ROBE, ROBE_BARE, SUIT, PYJAMA, SWIM, SKI, BOSS } from "./outfits";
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

// ================= the degree short's cast =================
type V3 = [number, number, number];
const fx1 = (out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, x: number, y: number, z: number, w: number, h: number, rot = 0, soft = false) =>
  out.fx.push({ key, cw, ch, draw, x, y, z, w, h, rot, soft });
/** world point of a canvas point (cx, cy) on a camera-facing card of scale s standing at (x, y, z), nudged toward the camera */
export const onCard = (cam: { x: number; z: number }, x: number, y: number, z: number, cx: number, cy: number, s = 1, fwd = 0.06): V3 => {
  const dx = cam.x - x, dz = cam.z - z, n = Math.hypot(dx, dz) || 1, rx = dz / n, rz = -dx / n;
  const u = (cx - 300) * SU * s, v = (975 - cy) * SU * s;
  return [x + rx * u + (dx / n) * fwd, y + v, z + rz * u + (dz / n) * fwd];
};
/** a point beside a card: lateral metres along the camera's right, height y, nudged toward the camera */
const beside = (cam: CamInfo, p: V3, lat: number, y: number, fwd = 0.1): V3 => {
  const dx = cam.pos.x - p[0], dz = cam.pos.z - p[2], n = Math.hypot(dx, dz) || 1;
  return [p[0] + cam.right.x * lat + (dx / n) * fwd, y, p[2] + cam.right.z * lat + (dz / n) * fwd];
};
const pop = (d: number, k = 1.15) => (d < 0 ? 0 : d < 0.22 ? Math.sin((d / 0.22) * Math.PI * 0.5) * k : 1);
const q2 = (v: number, n = 24) => Math.round(v * n) / n;
const sparkRing = (cam: CamInfo, out: Stage, t: number, c: V3, r: number, n: number, sz: number, t0 = 0) => {
  for (let j = 0; j < n; j++) {
    const u = ((t - t0) * 1.3 + j / n) % 1, kk = Math.sin(u * Math.PI), a = (j / n) * Math.PI * 2 + 0.4;
    const ox = Math.cos(a) * r, oy = Math.sin(a) * r * 0.8;
    fx1(out, `sp${Math.floor(kk * 10)}`, 256, 256, (p) => fxSparkle(p, kk), c[0] + cam.right.x * ox, c[1] + oy, c[2] + cam.right.z * ox, sz, sz);
  }
};
const powAt = (out: Stage, t: number, t0: number, c: V3, s: number) => {
  const d = t - t0; if (d < 0 || d > 0.6) return;
  const u = q2(Math.min(1, d / 0.6), 20);
  fx1(out, `pow${u}`, 512, 512, (p) => fxPow(p, u), c[0], c[1], c[2], s, s);
};

// ---------------- the agent robot + people helpers ----------------
const ROBOT_S = 1.15, MAN = 0.9;
const BOT: RobotPose = { la: 12, le: 14, ra: 12, re: 14, apron: false, tint: "#57e4dd" };
const DJ: Partial<RobotPose> = { phones: "#ff6ac0" };
const robot = (cam: CamInfo, out: Stage, p: V3, dy: number, P: RobotPose, t: number, seed: number, sc = ROBOT_S) => {
  const d = cam.pos.distanceTo(tmp.set(p[0], p[1] + 0.8, p[2])) / sc, [w, h, k] = tier(d);
  const pose: RobotPose = { light: light2D(cam, false), blink: P.face === "closed" || P.face === "wink" ? 0 : lidAt(t, 70 + seed) > 0.6 ? 1 : 0, ...P };
  out.places.push({ key: "robot|" + fkey(pose), x: p[0], y: p[1] + dy, z: p[2], scale: sc, size: [w, h, k], draw: (pp) => drawRobot(pp, pose) });
  blob(out, p[0], p[1], p[2], (0.9 * sc) / ROBOT_S, 0.9);
};
const man = (cam: CamInfo, out: Stage, p: V3, i: number, o: Outfit, okey: string, fo: FrontOpts, t: number, swaps: number[] = [], sc = MAN, dy = 0) => {
  out.places.push(person(cam, { i, o, okey }, p[0], p[1] + dy, p[2], { side: false, mirror: false }, { mode: "stand", blink: lidAt(t, i, swaps), ...fo }, {}, sc));
  blob(out, p[0], p[1], p[2], sc);
};
/** held at the chest of a card: a fx card centred on canvas point (cx, cy) */
const held = (cam: CamInfo, out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, p: V3, cx: number, cy: number, sc: number, w: number, rot = 0, fwd = 0.08) => {
  const c = onCard(cam.pos, p[0], p[1], p[2], cx, cy, sc, fwd); fx1(out, key, cw, ch, draw, c[0], c[1], c[2], w, (w * ch) / cw, rot); return c;
};
const hearts = (cam: CamInfo, out: Stage, t: number, t0: number, c: V3, n: number, r: number, sz = 0.16) => {
  for (let i = 0; i < n; i++) { const u = (t - t0) * 0.7 - i * 0.22; if (u < 0) continue; const v = u % 1, lat = (i % 2 ? 1 : -1) * (r + 0.08 * Math.sin(v * 7 + i)), k = Math.min(1, v * 6) * (v > 0.85 ? (1 - v) / 0.15 : 1);
    fx1(out, "heart", 256, 256, (p) => fxHeart(p), c[0] + cam.right.x * lat, c[1] + 0.75 * v, c[2] + cam.right.z * lat, sz * k, sz * k, 0.2 * Math.sin(t * 4 + i)); }
};

// ---------------- shared bits of this story ----------------
/** world point on the giant phone's picture (u, v from its centre, fractions of its size), nudged out of the glass */
const onPhone = (id: number, u: number, v: number, out = 0.12): V3 => { const q = phoneAt(id), x = u * PH.w * q.s, c = Math.cos(q.ry), s = Math.sin(q.ry); return [q.x + x * c + out * s, q.y + v * PH.h * q.s, q.z - x * s + out * c]; };
/** voice rings flying from a to b (screen-facing arcs), n in flight */
const waves = (cam: CamInfo, out: Stage, t: number, a: V3, b: V3, n = 3, sz = 0.3, rate = 1.1) => {
  for (let i = 0; i < n; i++) { const u = (t * rate + i / n) % 1, k = Math.min(1, u * 5) * Math.min(1, (1 - u) * 5); if (k < 0.08) continue;
    fx1(out, `ring${Math.floor(u * 8)}`, 256, 256, (p) => fxRings(p, Math.floor(u * 8) / 8), a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 0.05 * Math.sin(u * 6), a[2] + (b[2] - a[2]) * u, sz * k, sz * k); }
};
const chew = (t: number): FrontOpts["expr"] => (["talk", "smile", "lick", "smile"] as const)[Math.floor(t * 6) % 4];
const bowl = (cam: CamInfo, out: Stage, p: V3, t: number) => held(cam, out, "bowl", 360, 260, fxBowl, p, 305, 590 + 6 * Math.sin(t * 9), MAN, 0.5, 0.05 * Math.sin(t * 5));

// ---------------- 1: hook: cereal in a bathrobe here, a suit on the call there ----------------
const hook = (cam: CamInfo, out: Stage, t: number) => {
  const nb = at(t, W.nobody), fc = at(t, W.face), P = M.guy1;
  const show = nb && t < W.face - 0.1; // "nobody is filming him": arms wide, look around, no camera anywhere
  man(cam, out, P, 5, ROBE, "robe", show ? { expr: "grin", reach: [[128, 500 + 14 * Math.sin(t * 8)], [472, 500 - 14 * Math.sin(t * 8)]], headTilt: 6 * Math.sin(t * 5) }
    : fc ? { expr: "shock", look: 0.9, reach: [[222, 600], [388, 600]], headTilt: 3 } : { expr: chew(t), look: 0.2, reach: [[228, 590], [382, 590]], headTilt: 4 * Math.sin(t * 6) }, t, [W.nobody, W.face], MAN, 0.03 * Math.abs(Math.sin(t * 6)));
  if (!show) bowl(cam, out, P, t);
  if (at(t, W.ai)) for (const [u, v, d] of [[-0.46, 0.44, 0], [0.5, 0.16, 0.12], [-0.5, 0.0, 0.22]] as const) { const k = pop(t - W.ai - d + 0.04, 1.2), c = onPhone(1, u, v); if (k) fx1(out, "q", 256, 256, fxQ, c[0], c[1] + 0.03 * Math.sin(t * 5 + d * 20), c[2], 0.3 * k, 0.3 * k, 0.15 * Math.sin(t * 4 + d * 9)); }
};

// ---------------- 2: the smart glasses project a hologram ----------------
const glassesShot = (cam: CamInfo, out: Stage, t: number) => {
  const P = M.guy2, ho = at(t, W.holo - 0.06), up = smooth((t - W.glasses + 0.5) / 0.35);
  man(cam, out, P, 5, ROBE_BARE, "robeb", ho ? { expr: "shock", look: 0.9, reach: [[216, 600], [384, 600]], headTilt: 4 } : { expr: at(t, W.glasses) ? "grin" : "smile", reach: [[216, 600 - 24 * up], [384, 600 - 24 * up]], headTilt: 3 * Math.sin(t * 5) }, t, [W.glasses, W.holo]);
  const gl = Math.floor(t * 5) % 2;
  const c = held(cam, out, `gls${ho ? 1 : gl}`, 560, 260, (p) => fxGlasses(p, ho ? 1 : gl), P, 300, 590 - 24 * up * (ho ? 0.4 : 1), MAN, 0.82, 0.04 * Math.sin(t * 4));
  if (at(t, W.glasses) && !ho) sparkRing(cam, out, t, c, 0.5, 6, 0.16, W.glasses);
  if (ho) { const k = pop(t - W.holo + 0.1, 1.12), fk = Math.floor(t * 12) % 4, op = Math.floor(t * 7) % 2 === 0, h = 1.22 * k;
    fx1(out, `holo${fk}${op ? 1 : 0}`, 480, 700, (p) => fxHolo(p, fk, op), c[0] + 0.5, c[1] - 0.06 + h / 2, c[2] + 0.05, 0.84 * k, h, 0, true);
    sparkRing(cam, out, t, [c[0] + 0.5, c[1] + 0.72, c[2] + 0.1], 0.5, 5, 0.14, W.holo); }
};

// ---------------- 3: the one-time scan in his best suit ----------------
const scanShot = (cam: CamInfo, out: Stage, t: number) => {
  const sm = at(t, W.smile), q = at(t, W.answer), P = M.guy1, dd = t - DRESS_T + 0.067;
  if (dd > 0 && dd < 0.27) { const u = q2(dd / 0.27, 10); fx1(out, `poof${u}`, 512, 512, (p) => fxPoofBig(p, u), P[0], 0.8, P[2] + 0.14, 1.95, 1.95); }
  if (dd > 0 && dd < 0.8) sparkRing(cam, out, t, [P[0], 1.2, P[2] - 0.1], 0.6, 6, 0.16, DRESS_T);
  if (dd < 0.067) { man(cam, out, P, 5, ROBE_BARE, "robeb", { expr: "smile", look: 0.9, reach: [[240, 590], [360, 590]] }, t); return; }
  man(cam, out, P, 2, SUIT, "suit", { expr: q ? (Math.floor(t * 7) % 2 ? "talk" : "smile") : sm ? "grin" : "smile", facing: sm ? 0 : at(t, W.head) ? 1 : at(t, W.turn) ? -1 : 0, look: sm ? 0 : at(t, W.head) ? 0.9 : at(t, W.turn) ? -0.9 : 0.5,
    headTilt: sm ? 3 * Math.sin(t * 6) : at(t, W.head) ? 7 : at(t, W.turn) ? -7 : 0, reach: q ? [[236, 560 + 14 * Math.sin(t * 9)], [392, 500 - 18 * Math.sin(t * 9)]] : [[262, 560], [338, 560]], ...(sm && !q ? { blink: 0 } : {}) }, t, [W.smile, W.answer]);
  if (sm && t < W.smile + 0.9) { const c = onCard(cam.pos, P[0], P[1], P[2], 452, 150, MAN, 0.12), k = pop(t - W.smile + 0.04); fx1(out, "sp8", 256, 256, (p) => fxSparkle(p, 0.8), c[0], c[1], c[2], 0.26 * k, 0.26 * k, t * 2); }
  if (q) { const k = pop(t - W.answer + 0.04, 1.2); fx1(out, "ask", 320, 300, fxAsk, P[0] + 0.44, 1.98 + 0.02 * Math.sin(t * 5), P[2] - 0.1, 0.5 * k, 0.47 * k); }
};

// ---------------- 4: no camera on his face; the AI listens to his voice and guesses with face cards ----------------
const guess = (cam: CamInfo, out: Stage, t: number) => {
  const P = M.guy4, B = M.bot4, ai = at(t, W.ai2 - 0.25), gs = at(t, W.guesses), flap = Math.floor(t * 7) % 2;
  man(cam, out, P, 5, ROBE, "robe", ai ? { expr: flap ? "talk" : "smile", look: 0.7, reach: [null, [402, 500 + 18 * Math.sin(t * 8)]], headTilt: 4 * Math.sin(t * 4) } : { expr: at(t, W.no) ? "grin" : "yawn", look: at(t, W.no) ? -0.6 : 0, reach: at(t, W.no) ? [[180, 500], [420, 500]] : [null, [382, 470]], headTilt: at(t, W.no) ? 5 : -8 }, t, [W.no, W.ai2]);
  if (at(t, W.no) && t < W.ai2 + 0.1) { const k = pop(t - W.no + 0.04, 1.2) * (at(t, W.ai2 - 0.1) ? Math.max(0.01, 1 - (t - W.ai2 + 0.17) / 0.2) : 1); fx1(out, "camno", 320, 320, fxCamNo, P[0] + 0.52, 1.74 + 0.02 * Math.sin(t * 5), P[2], 0.45 * k, 0.45 * k, 0.05 * Math.sin(t * 4)); }
  if (!ai) return;
  const u = smooth((t - W.ai2 + 0.25) / 0.3), n = guessAt(t), hr = at(t, W.hears);
  robot(cam, out, B, 0.35 * Math.sin(Math.PI * Math.min(1, u)) * (u < 1 ? 1 : 0), { ...BOT, ...DJ, la: 24, le: 20, ra: gs ? 112 : 30, re: gs ? 30 : 30, face: gs ? (["wide", "star", "droop"] as const)[n - 1] : hr ? "closed" : "happy", head: hr && !gs ? 8 * Math.sin(t * 8) : gs ? 8 * (n % 2 ? 1 : -1) : 0, sway: gs ? 4 * (n % 2 ? 1 : -1) : 0 }, t, 1);
  if (hr) { const a = onCard(cam.pos, P[0], P[1], P[2], 440, 290, MAN, 0.2); waves(cam, out, t, a, [B[0] - 0.36, 1.2, B[2] + 0.1], 2, 0.36, 1.5); }
  if (gs) for (let i = 0; i < 3; i++) { // three guess cards in a row above its head; the chosen one jumps up with a gold frame
    const on = n === i + 1, d = (t - W.guesses + 0.07) % 0.3, k = pop(t - W.guesses + 0.1 - 0.04 * i, 1.1) * (on ? 1.22 - 0.08 * Math.min(1, d / 0.15) : 0.84), w = 0.36 * k;
    fx1(out, `fc${i}${on ? 1 : 0}`, 300, 340, (p) => fxFaceCard(p, i + 1, on), B[0] - 0.46 + 0.39 * i, 1.86 + (on ? 0.07 : 0), B[2] - 0.2 + (on ? 0.06 : 0), w, (w * 340) / 300, 0.05 * (i - 1)); }
};

// ---------------- 5: the epic eye roll; the hologram keeps beaming ----------------
const eyeroll = (cam: CamInfo, out: Stage, t: number) => {
  const P = M.guy5, ro = at(t, W.roll), it = at(t, W.it);
  man(cam, out, P, 5, ROBE, "robe", it ? { expr: "stern", look: 0.9, reach: [[258, 560], [342, 560]] } : ro ? { expr: "roll", look: Math.sin(-1.4 + clamp01((t - W.roll) / 0.95) * 2.9), headTilt: -8 + 16 * clamp01((t - W.roll) / 0.95), blink: 0, reach: [[258, 560], [342, 560]] } : { expr: "neutral", look: 0.6, reach: [[258, 560], [342, 560]] }, t, [W.it]);
  const c = onPhone(5, 0, 0.1, 0.14);
  if (ro) for (let i = 0; i < 5; i++) { const u = ((t - W.roll) * 0.6 + i / 5) % 1, k = Math.sin(u * Math.PI), a = i * 2.4; fx1(out, `sp${Math.floor(k * 10)}`, 256, 256, (p) => fxSparkle(p, k), c[0] + 0.36 * Math.cos(a), c[1] + 0.5 * Math.sin(a), c[2], 0.16, 0.16); }
  if (it) { const d = t - W.it + 0.1, dy = -0.9 * (1 - smooth(d / 0.25)), sh = at(t, W.none) ? 1 : 0;
    robot(cam, out, [M.bot5[0], 0, M.bot5[2]], dy, { ...BOT, ...DJ, la: sh ? 60 : 20, le: sh ? 70 : 20, ra: sh ? 60 : 20, re: sh ? 70 : 20, face: sh ? "wink" : "dots", head: sh ? 10 : 0 }, t, 1, 0.74);
    if (sh) { const k = pop(t - W.none + 0.04, 1.2); fx1(out, "q", 256, 256, fxQ, M.bot5[0], 1.14 + 0.02 * Math.sin(t * 6), M.bot5[2] - 0.1, 0.28 * k, 0.28 * k, 0.1 * Math.sin(t * 5)); } }
};

// ---------------- 6: outfit parade; the hologram is frozen in the suit... until he rescans ----------------
const LOOKS = [[PYJAMA, "pyj"], [SWIM, "swim"], [SKI, "ski"], [ROBE, "robe"]] as const;
const outfits = (cam: CamInfo, out: Stage, t: number) => {
  const P = M.guy1; let n = -1; OUTFIT_T.forEach((x, i) => { if (at(t, x)) n = i; });
  const [o, key] = n < 0 ? ([ROBE, "robe"] as const) : LOOKS[n], rs = at(t, W.rescan), sm = at(t, W.same);
  const d = n < 0 ? 9 : t - OUTFIT_T[n] + 0.067, hop = 0.12 * Math.abs(Math.sin(t * 6.5)) * (sm ? 0 : 1);
  const pose: FrontOpts = rs ? { expr: "shock", look: 0.9, reach: [[196, 480], [404, 480]] } : n === 1 ? { expr: "grin", reach: [[150, 420], [450, 420]], headTilt: 5 * Math.sin(t * 8) } : n === 2 ? { expr: "laugh", reach: [[186, 540], [414, 540]], headTilt: -4 } : n === 0 ? { expr: "yawn", reach: [[160, 400], [440, 400]] } : sm ? { expr: "nervous", look: 0.9, reach: [[240, 590], [360, 590]] } : { expr: "smile", look: 0.8, reach: [[190, 520], [410, 520]] };
  man(cam, out, P, 5, o, key, { ...pose }, t, [W.rescan], MAN, hop);
  if (d < 0.27) { const u = q2(d / 0.27, 10); fx1(out, `poof${u}`, 512, 512, (p) => fxPoofBig(p, u), P[0], 0.8, P[2] + 0.14, 1.95, 1.95, n); }
  if (d < 0.8 && n >= 0) sparkRing(cam, out, t, [P[0], 1.2, P[2] - 0.1], 0.75, 6, 0.16, OUTFIT_T[n]);
  if (rs) for (const [i, u] of [-0.42, 0.46].entries()) { const c = onPhone(6, u, 0.47 + i * 0.02), k = pop(t - W.rescan - 0.1 * i, 1.2); if (k) fx1(out, "sweat", 128, 160, fxSweat, c[0], c[1] + 0.02 * Math.sin(t * 8), c[2], 0.13 * k, 0.16 * k, i ? -0.5 : 0.5); }
};

// ---------------- 7: the boss gets the notice ----------------
const bossShot = (cam: CamInfo, out: Stage, t: number) => {
  const P = M.boss, no = at(t, W.notice), ni = at(t, W.nice);
  man(cam, out, P, 4, BOSS, "boss", ni ? { expr: "stern", look: 0, reach: [[262, 570], [338, 570]], headTilt: -6 + 2 * Math.sin(t * 5), ...(t < W.nice + 0.6 ? { blink: 0 } : {}) } : no ? { expr: "shock", look: 0.9, reach: [[200, 540], [400, 500]], headTilt: 4 } : { expr: Math.floor(t * 6) % 2 ? "talk" : "smile", look: 0.8, reach: [null, [400, 500 + 14 * Math.sin(t * 8)]], headTilt: 3 * Math.sin(t * 4) }, t, [W.notice, W.nice]);
  if (no && t < W.notice + 0.7) { const c = onPhone(7, -0.5, 0.42), v = q2(clamp01((t - W.notice) / 0.5), 8); powAt(out, t, W.notice - 0.03, [c[0] + 0.02, c[1] + 0.12, c[2] - 0.1], 0.34); void v; }
};

// ---------------- 8: would you send yours? ----------------
const ending = (cam: CamInfo, out: Stage, t: number) => {
  const P = M.guy8, B = M.bot8, sd = at(t, W.send2), w = Math.sin(t * 9);
  man(cam, out, P, 5, ROBE, "robe", sd ? { expr: "grin", look: 0, reach: [[230, 590], [470, 360 + 26 * w]], headTilt: 4 * Math.sin(t * 5) } : { expr: at(t, W.holo2) ? "smile" : "neutral", look: at(t, W.holo2) ? 0.9 : 0, reach: [[228, 590], [372, 590]], headTilt: -4 }, t, [W.holo2, W.send2], MAN, sd ? 0.04 * Math.abs(w) : 0);
  if (!sd) bowl(cam, out, P, t);
  robot(cam, out, B, sd ? 0.05 * Math.abs(Math.sin(t * 8)) : 0, { ...BOT, ...DJ, la: sd ? 130 + 14 * w : 20, le: 16, ra: sd ? 130 - 14 * w : 20, re: 16, face: sd ? "star" : "dots", head: 6 * Math.sin(t * 4) }, t, 1, 0.72);
  const k = at(t, W.would) ? pop(t - W.would + 0.04, 1.2) : 0;
  if (k && !sd) fx1(out, "q", 256, 256, fxQ, B[0] - 0.02, 1.78 + 0.03 * Math.sin(t * 5), B[2] - 0.9, 0.5 * k, 0.5 * k, 0.1 * Math.sin(t * 4));
  if (sd) { const u = clamp01((t - W.send2) / 1.5), x = -0.5 + 1.3 * u, y = 2.15 + 0.35 * Math.sin(u * 2.6); if (u < 1) fx1(out, "plane", 256, 256, fxPlane, ROOM + x, y, -0.5, 0.4, 0.4, 0.1 + 0.15 * Math.sin(t * 5)); }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  [hook, glassesShot, scanShot, guess, eyeroll, outfits, bossShot, ending][id - 1](cam, out, t);
  return out;
};
export { FPS, smooth };
void viewOf; void beside; void hearts; void OFFICE;
