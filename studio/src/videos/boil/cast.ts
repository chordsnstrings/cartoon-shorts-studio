// Our cast as lit flat sprites in the 3D world. Each frame every character asks for a drawing (a key + a draw call);
// the pool keeps one canvas per distinct drawing, so soldiers marching in step share canvases (7 head shapes x 4
// outfits). Characters are yaw-only billboards shaded by cardShade() (scene tint, bright floor, side gradient toward
// the sun, painted crescent in the drawing); standing ones get a soft multiply contact blob. Effects are unlit cards.
// Cards, effects and blobs live on the NOINK layer so the world ink pass never outlines their quads.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, fxShadow, fxContact, Outfit, FrontOpts, SideOpts } from "./toon";
import { FPS, SHOTS, W, smooth, clamp01, at, M, KIT, ZP, ZS, PANEL, stoveAt } from "./story";
import { fxSparkle, fxPow } from "./robot";
import { fxSweat, fxHeart } from "./duo_fx";
import { fxQ, fxRings, fxPlane } from "./emma_fx";
import { fxFinePrint, fxLens, fxDown, fxPlate, fxSensor, fxRingFlat, fxWobble, fxConf } from "./bfx";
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

// ---------------- people helpers ----------------
const MAN = 0.9;
/** our cook (original character): mustard shirt, white bib apron, dark bun */
const COOK: Outfit = { jacket: "#f2a93a", pants: "#3b4a6e", boots: "#5a3b2a", hat: "hair", hair: "#3a2a24", skin: "#c99067", bun: true, top: "apron" };
const man = (cam: CamInfo, out: Stage, p: V3, i: number, o: Outfit, okey: string, fo: FrontOpts, t: number, swaps: number[] = [], sc = MAN, dy = 0) => {
  out.places.push(person(cam, { i, o, okey }, p[0], p[1] + dy, p[2], { side: false, mirror: false }, { mode: "stand", blink: lidAt(t, i, swaps), ...fo }, {}, sc));
  blob(out, p[0], p[1], p[2], sc);
};
const cook = (cam: CamInfo, out: Stage, p: V3, fo: FrontOpts, t: number, swaps: number[] = [], dy = 0) => man(cam, out, p, 3, COOK, "cook", fo, t, swaps, MAN, dy);
/** held at the chest of a card: a fx card centred on canvas point (cx, cy) */
const held = (cam: CamInfo, out: Stage, key: string, cw: number, ch: number, draw: (p: Pen) => void, p: V3, cx: number, cy: number, sc: number, w: number, rot = 0, fwd = 0.08) => {
  const c = onCard(cam.pos, p[0], p[1], p[2], cx, cy, sc, fwd); fx1(out, key, cw, ch, draw, c[0], c[1], c[2], w, (w * ch) / cw, rot); return c;
};
const toCam = (cam: CamInfo, p: V3, d: number): V3 => { const dx = cam.pos.x - p[0], dz = cam.pos.z - p[2], n = Math.hypot(dx, dz) || 1; return [p[0] + (dx / n) * d, p[1], p[2] + (dz / n) * d]; };

// ---------------- shared bits of this story ----------------
const POTTOP = ZP[1] + 0.24;
/** wobble ticks either side of a trembling pot */
const wobble = (cam: CamInfo, out: Stage, t: number, z: V3, k: number, sz = 0.16) => {
  if (k < 0.2) return;
  const flick = Math.floor(t * 15) % 2;
  for (const s2 of [-1, 1]) { const c = beside(cam, z, s2 * 0.27, POTTOP - 0.08 + 0.01 * flick, 0.12); fx1(out, "wob", 128, 256, fxWobble, c[0], c[1], c[2], sz * 0.5 * k, sz * k, s2 < 0 ? Math.PI : 0); }
};
/** vibration rings spreading on the glass from a pot */
const glassRings = (out: Stage, t: number, z: V3, k: number, rate = 1.6) => {
  if (k < 0.05) return;
  for (let i = 0; i < 3; i++) { const u = (t * rate + i / 3) % 1, uq = Math.round(u * 12) / 12, r = 0.2 + 0.32 * uq;
    out.fx.push({ key: `rf${uq}`, cw: 256, ch: 256, draw: (p) => fxRingFlat(p, uq), x: z[0], y: z[1] + 0.004 + 0.0005 * i, z: z[2], w: 2 * r, h: 2 * r, flat: true, soft: true }); }
};
const confetti = (cam: CamInfo, out: Stage, t: number, t0: number, c: V3, n = 14) => {
  const d = t - t0; if (d < 0 || d > 1.6) return;
  const cols = ["#ff5a7a", "#ffd84a", "#5fb8ff", "#3fd16a", "#b48cff"];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, v = 0.5 + 0.35 * hh(i, 3), lat = Math.cos(a) * v * Math.min(d, 0.5) * 2 * 0.6, y = c[1] + Math.sin(a) * v * Math.min(d, 0.4) * 1.4 - 0.5 * Math.max(0, d - 0.3) ** 2 * 1.4;
    const p = beside(cam, c, lat, y, 0.2 + 0.1 * hh(i, 5)), col = cols[i % 5]; fx1(out, "cf" + col, 64, 64, (pp) => fxConf(pp, col), p[0], p[1], p[2], 0.06, 0.06, d * 9 + i); }
};

// ---------------- 1: hook: the foam is coming over... and the stove turns itself down ----------------
const hook = (cam: CamInfo, out: Stage, t: number) => {
  const st = stoveAt(1, t), sp = at(t, W.stopped), ov = at(t, W.over), al = at(t, W.all), P = M.cook;
  cook(cam, out, P, al ? { expr: "grin", look: 0.8, reach: [[200, 520], [520, 500]], headTilt: 5 * Math.sin(t * 4) }
    : ov ? { expr: "relief_open", look: 0.9, reach: [[230, 560], [380, 560]], headTilt: -4 }
    : sp ? { expr: "shock", look: 0.9, reach: [[200, 470], [430, 470]], headTilt: 3 }
    : { expr: "shock", look: 0.9, reach: [[150, 430 + 16 * Math.sin(t * 14)], [450, 430 - 16 * Math.sin(t * 14)]], headTilt: 6 * Math.sin(t * 9) }, t, [W.stopped, W.over, W.all], sp ? 0 : 0.05 * Math.abs(Math.sin(t * 9)));
  wobble(cam, out, t, ZP, st.shake);
  glassRings(out, t, ZP, st.shake);
  if (sp && t < W.over + 0.4) { const k = pop(t - W.stopped + 0.04, 1.2), c = beside(cam, ZP, 0.33, 1.2 + 0.03 * Math.sin(t * 6), 0.2); fx1(out, "down", 256, 256, fxDown, c[0], c[1], c[2], 0.24 * k, 0.24 * k); }
  if (al) sparkRing(cam, out, t, [PANEL.x, (PANEL.y0 + PANEL.y1) / 2, PANEL.z + 0.15], 0.48, 6, 0.13, W.all);
};

// ---------------- 2: the new cooktop, announced for CES, has a boil sensor ----------------
const reveal = (cam: CamInfo, out: Stage, t: number) => {
  const P = M.cook2, bs = at(t, W.boil), flap = Math.floor(t * 7) % 2;
  cook(cam, out, P, bs ? { expr: "grin", look: 0.8, reach: [[230, 560], [380, 560]], headTilt: 4 } : at(t, W.ces) ? { expr: "laugh", reach: [[160, 440], [440, 440]], headTilt: 5 * Math.sin(t * 6) } : { expr: flap ? "talk" : "smile", look: 0.7, reach: [[230, 580], [520, 540 + 12 * Math.sin(t * 5)]], headTilt: 3 * Math.sin(t * 3) }, t, [W.ces, W.boil]);
  confetti(cam, out, t, W.ces - 0.05, [PANEL.x, 1.75, PANEL.z + 0.3], 16);
  if (at(t, W.ces) && t < W.boil) sparkRing(cam, out, t, [PANEL.x, (PANEL.y0 + PANEL.y1) / 2, PANEL.z + 0.2], 0.5, 6, 0.13, W.ces);
  if (bs) { glassRings(out, t, ZP, 1, 1.2); const k = pop(t - W.sensor + 0.1, 1.15), c: V3 = [ZS[0] + 0.02, 1.13 + 0.015 * Math.sin(t * 5), ZS[2] + 0.18]; fx1(out, "sensor", 300, 300, fxSensor, c[0], c[1], c[2], 0.26 * k, 0.26 * k); }
};

// ---------------- 3: it doesn't watch the pot, it feels it ----------------
const feel = (cam: CamInfo, out: Stage, t: number) => {
  if (at(t, W.feels)) { glassRings(out, t, ZP, 1, 1.0); wobble(cam, out, t, ZP, 0.5, 0.13); }
};

// ---------------- 4: right before it boils the pot trembles; the stove senses it ----------------
const tremble = (cam: CamInfo, out: Stage, t: number) => {
  const st = stoveAt(4, t);
  wobble(cam, out, t, ZP, st.shake, 0.18);
  glassRings(out, t, ZP, st.shake, 2.0);
  if (at(t, W.senses)) sparkRing(cam, out, t, [PANEL.x, PANEL.y1 + 0.06, PANEL.z + 0.15], 0.4, 5, 0.11, W.senses);
};

// ---------------- 5: ...and turns the heat down. No foam over. No mess ----------------
const calm = (cam: CamInfo, out: Stage, t: number) => {
  const st = stoveAt(5, t), P = M.cook, tu = at(t, W.turns), ms = at(t, W.no2);
  if (cam.pos.z > 0.4) cook(cam, out, P, ms ? { expr: "laugh", look: 0.3, reach: [[170, 470], [430, 470]], headTilt: 5 * Math.sin(t * 5) } : tu ? { expr: "relief", look: 0.9, reach: [[240, 590], [370, 590]], headTilt: -4 } : { expr: "nervous", look: 0.9, reach: [[230, 540], [380, 540]] }, t, [W.turns, W.no2], ms ? 0.04 * Math.abs(Math.sin(t * 8)) : 0);
  wobble(cam, out, t, ZP, st.shake);
  glassRings(out, t, ZP, st.shake);
  if (tu && t < W.foam) { const d = t - W.turns, k = pop(d + 0.04, 1.2), c = beside(cam, ZP, 0.3, 1.3 - 0.1 * Math.min(1, d / 0.6), 0.15); fx1(out, "down", 256, 256, fxDown, c[0], c[1], c[2], 0.3 * k, 0.3 * k); }
  if (ms) sparkRing(cam, out, t, [ZP[0] + 0.12, POTTOP + 0.05, ZP[2] + 0.25], 0.32, 6, 0.12, W.no2);
};

// ---------------- 6: the fine print: boiling water only ----------------
const fine = (cam: CamInfo, out: Stage, t: number) => {
  const P = M.cook6, bw = at(t, W.boiling2), on = at(t, W.only);
  cook(cam, out, P, on ? { expr: "stern", look: 0.6, reach: [[240, 580], [370, 580]], headTilt: -5 } : bw ? { expr: "nervous", look: 0.9, reach: [[240, 580], [470, 470]], headTilt: 4 } : { expr: "neutral", look: 0.9, reach: [[240, 580], [470, 480]], headTilt: 3 }, t, [W.boiling2, W.only]);
  const k = pop(t - W.fine + 0.04, 1.12), c: V3 = [KIT + 0.26, 1.86 + 0.015 * Math.sin(t * 3), -1.62];
  fx1(out, "fineprint", 360, 480, fxFinePrint, c[0], c[1], c[2], 0.4 * k, 0.53 * k, 0.04);
  if (bw) { const u = smooth((t - W.boiling2 + 0.07) / 0.35), lk = on ? 1 : 0.4, l = toCam(cam, [c[0] + 0.3 * (1 - u), c[1] - 0.02 - 0.12 * (1 - u), c[2]], 0.08);
    const s2 = 0.36 * (on ? 1 + 0.08 * Math.max(0, 1 - (t - W.only) / 0.25) : 1); fx1(out, `lens${lk}`, 320, 400, (p) => fxLens(p, lk), l[0], l[1], l[2], s2, s2 * 1.25, -0.1); }
};

// ---------------- 7: soup is still on its own ----------------
const soupShot = (cam: CamInfo, out: Stage, t: number) => {
  const P = M.cook7, sl = at(t, W.still);
  cook(cam, out, P, sl ? { expr: "neutral", look: 0.7, reach: [[150, 520], [450, 520]], headTilt: -6 } : { expr: "shock", look: 0.9, reach: [[200, 470], [430, 470]], headTilt: 4 }, t, [W.still]);
  if (sl) for (const [i, u] of [0.36, -0.34].entries()) { const c: V3 = [PANEL.x + u, PANEL.y1 + 0.02, PANEL.z + 0.18], k = pop(t - W.still - 0.12 * i, 1.2); if (k) fx1(out, "sweat", 128, 160, fxSweat, c[0], c[1] - 0.04 * ((t * 1.3 + i * 0.5) % 1), c[2], 0.09 * k, 0.11 * k, i ? -0.5 : 0.5); }
  wobble(cam, out, t, ZS, 0.8, 0.15);
};

// ---------------- 8: would you let your stove babysit dinner? ----------------
const ending = (cam: CamInfo, out: Stage, t: number) => {
  const P = M.cook8, sd = at(t, W.send), bu = at(t, W.burns), w = Math.sin(t * 9);
  cook(cam, out, P, bu ? { expr: "laugh", look: 0.3, reach: [[250, 500], [360, 500]], headTilt: 5 * Math.sin(t * 6) } : sd ? { expr: "grin", look: 0.2, reach: [[250, 500], [360, 500]], headTilt: 4 * Math.sin(t * 5) } : { expr: Math.floor(t * 6) % 2 ? "talk" : "smile", look: 0.7, reach: [[250, 500], [360, 500]], headTilt: 3 * Math.sin(t * 3) }, t, [W.send, W.burns], bu ? 0.03 * Math.abs(w) : 0);
  held(cam, out, "plate", 420, 260, fxPlate, P, 305, 492 + 4 * Math.sin(t * 6), MAN, 0.46, 0.04 * Math.sin(t * 4));
  const k = at(t, W.would) ? pop(t - W.would + 0.04, 1.2) : 0;
  if (k && !sd) fx1(out, "q", 256, 256, fxQ, PANEL.x + 0.02, PANEL.y1 + 0.24 + 0.03 * Math.sin(t * 5), PANEL.z + 0.2, 0.3 * k, 0.3 * k, 0.1 * Math.sin(t * 4));
  if (sd) { const u = clamp01((t - W.send) / 1.6), x = -0.75 + 1.4 * u, y = 2.2 + 0.3 * Math.sin(u * 2.6); if (u < 1) fx1(out, "plane", 256, 256, fxPlane, KIT + x, y, -1.4, 0.32, 0.32, 0.1 + 0.15 * Math.sin(t * 5)); }
  if (at(t, W.send)) hearts(cam, out, t, W.send, [PANEL.x, PANEL.y1 + 0.05, PANEL.z + 0.2], 2, 0.3, 0.12);
};
const hearts = (cam: CamInfo, out: Stage, t: number, t0: number, c: V3, n: number, r: number, sz = 0.16) => {
  for (let i = 0; i < n; i++) { const u = (t - t0) * 0.7 - i * 0.22; if (u < 0) continue; const v = u % 1, lat = (i % 2 ? 1 : -1) * (r + 0.08 * Math.sin(v * 7 + i)), k = Math.min(1, v * 6) * (v > 0.85 ? (1 - v) / 0.15 : 1);
    fx1(out, "heart", 256, 256, (p) => fxHeart(p), c[0] + cam.right.x * lat, c[1] + 0.5 * v, c[2] + cam.right.z * lat, sz * k, sz * k, 0.2 * Math.sin(t * 4 + i)); }
};

export const stage = (id: number, t: number, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];
  LNAME = s.light;
  findSun(cam, SUN);
  [hook, reveal, feel, tremble, calm, fine, soupShot, ending][id - 1](cam, out, t);
  return out;
};
export { FPS, smooth };
void viewOf; void powAt; void fxRings; void fxPow; void toCam; void smooth;
